"""Músicas do RPGzitos Studio: gera trilhas instrumentais e aprende o som de cada elemento (LoRA) na placa de vídeo.

Modelo: ACE-Step 1.5 turbo, licença MIT (https://github.com/ACE-Step/ACE-Step-1.5). O texto chega pronto da tela
(estudio/pedido-musica.js), igual no treino e na criação. Nenhum áudio serve de referência direta na criação.
"""
import json
import math
import os
import random
import time
import wave

from motor import PASSOS_AO_PARAR, Aviso, Parado, conferir, parar

REPO = "ACE-Step/Ace-Step1.5"
DIT = "acestep-v15-turbo"
FILTRO = [f"{DIT}/config.json", f"{DIT}/model.safetensors", f"{DIT}/silence_latent.pt", "vae/*", "Qwen3-Embedding-0.6B/*"]
PASSOS = {"rapido": 300, "normal": 800, "caprichado": 1500}
# os oito pontos que o modelo turbo usa para gerar (shift 3); ele só deve treinar neles
TEMPOS = [1.0, 0.95454545, 0.9, 0.83333333, 0.75, 0.64285714, 0.5, 0.3]
TROCAS = [(".q_proj.", ".to_q."), (".k_proj.", ".to_k."), (".v_proj.", ".to_v."), (".o_proj.", ".to_out.0."), (".q_norm.", ".norm_q."), (".k_norm.", ".norm_k.")]
TRECHO = 60  # segundos de música em cada passo do treino


def converter(origem):
    """O repositório oficial guarda tudo num arquivo só; separa no formato do diffusers, uma vez."""
    import torch
    from diffusers import AceStepConditionEncoder, AceStepTransformer1DModel
    from safetensors import safe_open

    c = json.loads((origem / DIT / "config.json").read_text(encoding="utf-8"))
    comuns = {k: c[k] for k in ("head_dim", "rope_theta", "attention_bias", "attention_dropout", "rms_norm_eps", "sliding_window")}
    larg = c.get("encoder_hidden_size", c["hidden_size"])
    partes = {"decoder.": {}, "encoder.": {}}
    with safe_open(str(origem / DIT / "model.safetensors"), "pt") as f:
        for k in f.keys():
            pre = next((p for p in partes if k.startswith(p)), None)
            if not pre and k != "null_condition_emb":
                continue  # peças que só servem para refazer uma música existente
            n = k[len(pre):] if pre else k
            for a, b in [("proj_in.1.", "proj_in_conv."), ("proj_out.1.", "proj_out_conv."), *TROCAS]:
                n = n.replace(a, b)
            partes[pre or "encoder."][n] = f.get_tensor(k).to(torch.bfloat16)
    partes["encoder."]["silence_latent"] = torch.load(origem / DIT / "silence_latent.pt", weights_only=True, map_location="cpu").transpose(1, 2).to(torch.bfloat16).contiguous()
    tr = AceStepTransformer1DModel(**comuns, **{k: c[k] for k in ("hidden_size", "intermediate_size", "num_hidden_layers", "num_attention_heads", "num_key_value_heads", "in_channels", "audio_acoustic_hidden_dim", "patch_size", "layer_types")}, encoder_hidden_size=larg, is_turbo=True, model_version="turbo").to(torch.bfloat16)
    tr.load_state_dict(partes["decoder."])
    tr.save_pretrained(origem / "transformer")
    ce = AceStepConditionEncoder(**comuns, hidden_size=larg, intermediate_size=c.get("encoder_intermediate_size", c["intermediate_size"]), num_attention_heads=c.get("encoder_num_attention_heads", c["num_attention_heads"]), num_key_value_heads=c.get("encoder_num_key_value_heads", c["num_key_value_heads"]), **{k: c[k] for k in ("text_hidden_dim", "timbre_hidden_dim", "num_lyric_encoder_hidden_layers", "num_timbre_encoder_hidden_layers")}).to(torch.bfloat16)
    ce.load_state_dict(partes["encoder."])
    ce.save_pretrained(origem / "condition_encoder")


class Musica:
    def __init__(self, motor):
        self.m = motor
        self.pipe = None
        self.treino = None

    def limpar(self):
        self.pipe = self.treino = None
        self.m.folga()

    def preparar(self, passo):
        p = self.m.pasta(REPO)
        self.m.baixar(REPO, passo, "Baixando o modelo de música", FILTRO)
        if not (p / "condition_encoder" / "config.json").exists():
            passo("Preparando o modelo de música", 0.02)
            converter(p)
            (p / DIT / "model.safetensors").unlink()
        return p

    def carregar(self, passo):
        import torch
        from diffusers import AceStepConditionEncoder, AceStepPipeline, AceStepTransformer1DModel, AutoencoderOobleck, FlowMatchEulerDiscreteScheduler
        from transformers import AutoModel, AutoTokenizer

        p, dt = self.preparar(passo), self.m.tipo()
        if self.pipe:
            return
        self.m.limpar_imagem()
        passo("Carregando o modelo de música", 0.03)
        te = p / "Qwen3-Embedding-0.6B"
        vae = AutoencoderOobleck.from_pretrained(p / "vae", torch_dtype=torch.float32)
        vae.enable_tiling()
        self.pipe = AceStepPipeline(
            vae=vae, text_encoder=AutoModel.from_pretrained(te, dtype=dt), tokenizer=AutoTokenizer.from_pretrained(te),
            transformer=AceStepTransformer1DModel.from_pretrained(p / "transformer", torch_dtype=dt), condition_encoder=AceStepConditionEncoder.from_pretrained(p / "condition_encoder", torch_dtype=dt),
            scheduler=FlowMatchEulerDiscreteScheduler(num_train_timesteps=1, shift=1.0),
        ).to(self.m.dev())
        self.pipe.set_progress_bar_config(disable=True)

    # ------------------------------------------------------------ criar
    def gerar(self, p, passo):
        import numpy as np
        import torch

        self.m.dev()
        treino = self.m.ler_treino(p["treino"]) if p.get("treino") else None
        self.carregar(passo)
        chave = treino["id"] if treino else None
        if chave != self.treino:
            if self.treino:
                self.pipe.unload_lora_weights()
            if treino:
                from safetensors.torch import load_file

                self.pipe.load_lora_weights(load_file(str(treino["arquivo"])))
            self.treino = chave
        emenda = 4
        dur, n, saidas = max(10, min(240, int(p.get("duracao", 60)))) + emenda, max(1, min(4, int(p.get("quantas", 1)))), []
        pasta = self.m.dados / "criadas"
        pasta.mkdir(parents=True, exist_ok=True)
        for i in range(n):
            semente = random.randrange(2**31)

            def conta(pipe, k, t, kw, i=i):
                conferir()
                passo(f"Compondo {i + 1} de {n}", 0.08 + 0.84 * (i + (k + 1) / 8) / n)
                return kw

            conferir()
            z = self.pipe(prompt=self.com_gatilho(p["texto"], treino), lyrics="[Instrumental]", audio_duration=dur, bpm=p.get("bpm"), keyscale=p.get("tom"), num_inference_steps=8, guidance_scale=1.0, shift=3.0, generator=torch.Generator("cpu").manual_seed(semente), callback_on_step_end=conta, output_type="latent").audios
            with torch.no_grad():
                x = self.pipe.vae.decode(z.transpose(1, 2).float()).sample[0].cpu().numpy()
            f = pasta / f"{int(time.time() * 1000)}-{semente}.wav"
            self.gravar(f, self.volta(x, self.pipe.sample_rate, emenda, np), self.pipe.sample_rate, np)
            saidas.append(str(f))
        return {"musicas": saidas}

    @staticmethod
    def com_gatilho(texto, treino):
        return f"{treino['gatilho']}, {texto}" if treino and treino["gatilho"] else texto

    @staticmethod
    def volta(x, taxa, segundos, np):
        """Tira o silêncio das pontas e emenda o fim no começo: a trilha repete na mesa sem corte."""
        forte = np.flatnonzero(np.abs(x).max(0) > 0.003)
        if len(forte) > taxa * 8:
            x = x[:, forte[0] : forte[-1] + 1]
        k = min(int(segundos * taxa), x.shape[1] // 4)
        a = np.linspace(0, np.pi / 2, k, dtype=np.float32)
        y = x[:, :-k].copy()
        y[:, :k] = y[:, :k] * np.sin(a) + x[:, -k:] * np.cos(a)
        return y * (0.89 / max(1e-6, float(np.abs(y).max())))

    @staticmethod
    def gravar(f, x, taxa, np):
        with wave.open(str(f), "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(taxa)
            w.writeframes((np.clip(x, -1, 1).T * 32767).astype("<i2").tobytes())

    # ------------------------------------------------------------ treinar: um treino para cada elemento
    def treinar(self, p, passo):
        self.m.dev()
        grupos = {}
        for x in p["musicas"]:
            grupos.setdefault(x["elemento"], []).append(x)
        if not grupos:
            raise Aviso("Adicione músicas antes de treinar.")
        self.limpar()
        feitos = []
        for i, (el, l) in enumerate(grupos.items()):
            um = lambda t, v, i=i, l=l: passo(f"{l[0]['nomeElemento']}: {t[0].lower()}{t[1:]}" if len(grupos) > 1 else t, (i + v) / len(grupos))
            try:
                feitos.append(self._treinar(p, el, l, um))
            except Parado as e:
                if e.sair or not feitos:
                    raise
            if parar.is_set():
                break
        self.limpar()
        return {"treinos": feitos}

    def _treinar(self, p, el, lista, passo):
        import numpy as np
        import torch
        from peft import LoraConfig
        from peft.utils import get_peft_model_state_dict

        self.limpar()
        self.carregar(passo)
        pipe, dev, dt = self.pipe, self.m.dev(), self.m.tipo()
        gatilho = "rpgz" + "".join(random.choices("bcdfghjklmnpqrstvwxz", k=4))
        musicas = []
        with torch.no_grad():
            for i, x in enumerate(lista):
                conferir()
                passo(f"Ouvindo {i + 1} de {len(lista)}", 0.03 + 0.05 * i / len(lista))
                s = np.fromfile(x["arquivo"], dtype="<i2").reshape(-1, 2).T.astype(np.float32) / 32768
                pico = float(np.abs(s).max()) if s.size else 0
                if pico < 0.01 or s.shape[1] < pipe.sample_rate * 8:
                    continue
                z = pipe.vae.encode(torch.from_numpy(s * (0.89 / pico))[None].to(dev)).latent_dist.mode().transpose(1, 2).cpu()
                seg = min(p.get("trecho") or TRECHO, z.shape[1] / pipe.latents_per_second)
                th, tm, lh, lm = pipe.encode_prompt(prompt=f"{gatilho}, {x['texto']}", lyrics="[Instrumental]", device=dev, audio_duration=seg, bpm=x.get("bpm"), keyscale=x.get("tom"))
                sil = pipe.condition_encoder.silence_latent[:, : math.ceil(30 * pipe.latents_per_second)].to(dev, dt)
                cond, _ = pipe.condition_encoder(text_hidden_states=th, text_attention_mask=tm, lyric_hidden_states=lh, lyric_attention_mask=lm, refer_audio_acoustic_hidden_states_packed=sil, refer_audio_order_mask=torch.zeros(1, device=dev, dtype=torch.long))
                musicas.append((z, cond.cpu(), int(seg * pipe.latents_per_second)))
            maior = max((n for _, _, n in musicas), default=1)
            fundo, _ = pipe.prepare_src_latents(device=dev, dtype=dt, latent_length=maior)
        if not musicas:
            raise Aviso("Nenhuma das músicas pôde ser usada: elas precisam ter som e mais de 8 segundos.")
        tr = pipe.transformer
        self.pipe = pipe = None  # só o compositor fica na placa durante o treino
        self.m.folga()
        tr.requires_grad_(False)
        tr.enable_gradient_checkpointing()
        tr.add_adapter(LoraConfig(r=16, lora_alpha=16, init_lora_weights="gaussian", target_modules=["to_q", "to_k", "to_v", "to_out.0"]))
        pesos = [x for x in tr.parameters() if x.requires_grad]
        for x in pesos:
            x.data = x.data.float()
        total = p.get("passos") or PASSOS[p["ritmo"]]
        otim = torch.optim.AdamW(pesos, lr=1e-4, weight_decay=0.01)
        aquece = max(1, total // 20)
        ritmo = torch.optim.lr_scheduler.LambdaLR(otim, lambda k: min(1.0, (k + 1) / aquece) * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * k / total))))
        tr.train()
        ordem, feito, t0, parou = [], 0, time.time(), False
        for k in range(total):
            if parar.is_set():
                parou = True
                break
            if not ordem:
                ordem = random.sample(range(len(musicas)), len(musicas))
            z, cond, n = musicas[ordem.pop()]
            de = random.randint(0, z.shape[1] - n)
            x = z[:, de : de + n].to(dev, dt)
            ruido = torch.randn_like(x)
            t = torch.full((1,), random.choice(TEMPOS), device=dev, dtype=dt)
            with torch.autocast(dev, dtype=torch.bfloat16, enabled=dev == "cuda"):
                v = tr(hidden_states=t * ruido + (1 - t) * x, timestep=t, timestep_r=t, encoder_hidden_states=cond.to(dev, dt), context_latents=torch.cat([fundo[:, :n], torch.ones_like(x)], -1), return_dict=False)[0]
            perda = ((v.float() - (ruido - x).float()) ** 2).mean()
            if not torch.isfinite(perda):
                raise Aviso("O treino se perdeu no caminho. Tente de novo; se repetir, tire as músicas com defeito.")
            perda.backward()
            torch.nn.utils.clip_grad_norm_(pesos, 1.0)
            otim.step()
            ritmo.step()
            otim.zero_grad(set_to_none=True)
            feito = k + 1
            if feito == 3:
                t0 = time.time()
            if feito % 5 == 0 or feito == total:
                falta = (time.time() - t0) / max(1, feito - 3) * (total - feito) / 60 if feito > 9 else None
                passo(f"Aprendendo o som: passo {feito} de {total}" + ("" if falta is None else f", {'falta' if falta < 1.5 else 'faltam'} cerca de {max(1, round(falta))} min"), 0.08 + 0.9 * feito / total)
        if parou and feito < PASSOS_AO_PARAR:
            raise Parado()
        info = {"nome": f"{p['nome'][:45]} ({lista[0]['nomeElemento']})", "tipo": "musica", "elemento": el, "gatilho": gatilho, "imagens": len(musicas), "passos": feito, "criado": int(time.time() * 1000), "modelo": "ACE-Step-1.5-turbo"}
        id_ = self.m.guardar_treino({f"transformer.{n}": t for n, t in get_peft_model_state_dict(tr).items()}, info)
        del tr, otim, pesos
        self.m.folga()
        return {"id": id_, **info}
