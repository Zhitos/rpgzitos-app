"""Músicas do RPGzitos Studio: gera trilhas instrumentais e aprende o som de cada elemento (LoRA) na placa de vídeo.

Modelo: ACE-Step 1.5 turbo, licença MIT (https://github.com/ACE-Step/ACE-Step-1.5). O texto chega pronto da tela
(estudio/pedido-musica.js), igual no treino e na criação. A criação pode seguir um áudio: uma música de base, do começo
ao fim, ou o tema curto de um elemento, que volta em alguns momentos da trilha.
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
LIMITE_TEMA = 30  # segundos
VAO = 1.0  # espaço livre entre uma volta do tema e outra, em tamanhos do tema
# por "quanto seguir": de que passo a IA refaz a trilha com o tema já tocando nela (quanto mais tarde, mais fiel a melodia)
REFAZER = ((0.5, 3), (0.75, 4), (1, 5))
TRECHO = 60  # segundos de música em cada passo do treino


def converter(origem):
    """O repositório oficial guarda tudo num arquivo só; separa no formato do diffusers, uma vez."""
    import torch
    from diffusers import AceStepConditionEncoder, AceStepTransformer1DModel
    from diffusers.pipelines.ace_step.modeling_ace_step import AceStepAudioTokenDetokenizer, AceStepAudioTokenizer
    from safetensors import safe_open

    c = json.loads((origem / DIT / "config.json").read_text(encoding="utf-8"))
    comuns = {k: c[k] for k in ("head_dim", "rope_theta", "attention_bias", "attention_dropout", "rms_norm_eps", "sliding_window")}
    larg = c.get("encoder_hidden_size", c["hidden_size"])
    partes = {"decoder.": {}, "encoder.": {}, "tokenizer.": {}, "detokenizer.": {}}
    with safe_open(str(origem / DIT / "model.safetensors"), "pt") as f:
        for k in f.keys():
            pre = next((p for p in partes if k.startswith(p)), None)
            if not pre and k != "null_condition_emb":
                continue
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
    # as duas peças que leem uma música de base ou o tema de um elemento
    ouve = {**comuns, "hidden_size": larg, **{k: c[k] for k in ("intermediate_size", "num_attention_heads", "num_key_value_heads", "audio_acoustic_hidden_dim", "pool_window_size", "num_attention_pooler_hidden_layers")}}
    for classe, pre, nome in ((AceStepAudioTokenizer, "tokenizer.", "audio_tokenizer"), (AceStepAudioTokenDetokenizer, "detokenizer.", "audio_token_detokenizer")):
        x = classe(**ouve, **({k: c[k] for k in ("fsq_dim", "fsq_input_levels", "fsq_input_num_quantizers")} if pre == "tokenizer." else {})).to(torch.bfloat16)
        x.load_state_dict(partes[pre])
        x.save_pretrained(origem / nome)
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
        from diffusers.pipelines.ace_step.modeling_ace_step import AceStepAudioTokenDetokenizer, AceStepAudioTokenizer
        from transformers import AutoModel, AutoTokenizer

        p, dt = self.preparar(passo), self.m.tipo()
        if self.pipe:
            return
        self.m.limpar_imagem()
        passo("Carregando o modelo de música", 0.03)
        te = p / "Qwen3-Embedding-0.6B"
        vae = AutoencoderOobleck.from_pretrained(p / "vae", torch_dtype=torch.float32)
        vae.enable_tiling()
        if self.m.leve():  # em pedaços de 30 s, só ouvir uma música já passa da placa de 8 GB
            vae.tile_sample_min_length, vae.tile_latent_min_length, vae.tile_latent_overlap = vae.tile_sample_min_length // 3, 192, 32
        self.pipe = AceStepPipeline(
            vae=vae, text_encoder=AutoModel.from_pretrained(te, dtype=dt), tokenizer=AutoTokenizer.from_pretrained(te),
            transformer=self.m.na_placa(AceStepTransformer1DModel.from_pretrained(p / "transformer", torch_dtype=dt)), condition_encoder=AceStepConditionEncoder.from_pretrained(p / "condition_encoder", torch_dtype=dt),
            audio_tokenizer=AceStepAudioTokenizer.from_pretrained(p / "audio_tokenizer", torch_dtype=dt), audio_token_detokenizer=AceStepAudioTokenDetokenizer.from_pretrained(p / "audio_token_detokenizer", torch_dtype=dt),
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
        pipe, dev, dt = self.pipe, self.m.dev(), self.m.tipo()
        quadros = math.ceil(dur * pipe.latents_per_second)
        base = p.get("base")
        molde, tema, voltas = self.molde(base, quadros, emenda, passo) if base else (None, None, [])
        refaz = next(i for teto, i in REFAZER if float(base.get("forca", 0.5)) <= teto) if voltas else len(TEMPOS)
        total = len(TEMPOS) * 2 - refaz
        # nos primeiros passos a IA segue o molde; nos outros, fica livre para arranjar
        guiados = max(1, min(len(TEMPOS), round(len(TEMPOS) * float(base.get("forca", 0.5))))) if base else 0
        comum = dict(prompt=self.com_gatilho(p["texto"], treino), lyrics="[Instrumental]", audio_duration=dur, bpm=p.get("bpm"), keyscale=p.get("tom"), guidance_scale=1.0, output_type="latent")
        for i in range(n):
            semente = random.randrange(2**31) if p.get("semente") is None else int(p["semente"]) + i
            sorte = torch.Generator("cpu").manual_seed(semente)
            ruido = lambda: torch.randn((1, quadros, pipe.transformer.config.audio_acoustic_hidden_dim), generator=sorte).to(dev, dt)

            def conta(antes, i=i):
                def f(pipe, k, t, kw):
                    conferir()
                    passo(f"Compondo {i + 1} de {n}", 0.08 + 0.84 * (i + (antes + k + 1) / total) / n)
                    return kw

                return f

            conferir()
            z = ruido()
            if guiados:
                z = self.seguindo(molde, **comum, timesteps=TEMPOS[:guiados], latents=z, callback_on_step_end=conta(0))
                if guiados < len(TEMPOS):
                    z = TEMPOS[guiados] * ruido() + (1 - TEMPOS[guiados]) * z
            if guiados < len(TEMPOS):
                z = pipe(**comum, timesteps=TEMPOS[guiados:], latents=z, callback_on_step_end=conta(guiados)).audios
            if voltas:
                # só o molde não segura a melodia: o tema entra tocando por cima desta primeira versão, e a IA refaz os
                # últimos passos para vestir tudo com os mesmos instrumentos
                z = self.ouvir(self.com_tema(self.som(z), tema, voltas, np), quadros)
                desenho = self.desenho(z, quadros)
                z = TEMPOS[refaz] * ruido() + (1 - TEMPOS[refaz]) * z
                z = self.seguindo(desenho, **comum, timesteps=TEMPOS[refaz:], latents=z, callback_on_step_end=conta(len(TEMPOS)))
            x = self.som(z)
            f = pasta / f"{int(time.time() * 1000)}-{semente}.wav"
            self.gravar(f, self.volta(x, pipe.sample_rate, emenda, np), pipe.sample_rate, np)
            saidas.append(str(f))
        return {"musicas": saidas}

    def seguindo(self, molde, **k):
        """Uma chamada em que o molde ocupa o lugar do silêncio que a IA recebe quando compõe do zero."""
        pipe = self.pipe
        original, pipe.prepare_src_latents = pipe.prepare_src_latents, lambda **_: (molde, molde.shape[1])
        try:
            return pipe(**k, task_type="cover").audios
        finally:
            pipe.prepare_src_latents = original

    def som(self, z):
        import torch

        with torch.no_grad():
            return self.pipe.vae.decode(z.transpose(1, 2).float()).sample[0].cpu().numpy()

    def ouvir(self, x, quadros=None):
        import torch

        with torch.no_grad():
            z = self.pipe.vae.encode(torch.from_numpy(x)[None].to(self.m.dev())).latent_dist.mode().transpose(1, 2).to(self.m.tipo())
        return self.ajustar(z, quadros) if quadros else z

    def desenho(self, z, quadros=None):
        """Melodia, ritmo e harmonia de um som, sem o timbre dele."""
        import torch

        pipe, dt = self.pipe, self.m.tipo()
        with torch.no_grad():
            silencio = pipe.condition_encoder.silence_latent.to(self.m.dev(), dt)
            d = pipe.audio_token_detokenizer(pipe.audio_tokenizer.tokenize(z, silencio)[0].to(dt))[:, : z.shape[1]]
        return self.ajustar(d, quadros) if quadros else d

    @staticmethod
    def ajustar(z, quadros):
        import torch

        falta = quadros - z.shape[1]
        return torch.cat([z, z[:, -1:].repeat(1, falta, 1)], 1) if falta > 0 else z[:, :quadros]

    def com_tema(self, x, tema, voltas, np):
        """O tema por cima da trilha, que fica mais baixa enquanto ele toca."""
        x = x * (0.89 / max(1e-6, float(np.abs(x).max())))
        borda = int(0.3 * self.pipe.sample_rate)
        for de in voltas:
            k = min(tema.shape[1], x.shape[1] - de)
            if k < borda * 4:
                continue
            onda = np.ones(k, dtype=np.float32)
            onda[:borda] = np.linspace(0, 1, borda)
            onda[-borda:] = np.linspace(1, 0, borda)
            x[:, de : de + k] = x[:, de : de + k] * (1 - 0.6 * onda) + 0.6 * tema[:, :k] * onda
        return x.astype(np.float32)

    def molde(self, base, quadros, emenda, passo):
        """Lê o áudio e devolve o desenho dele no tamanho da trilha. No tema, devolve também o som e onde cada volta começa."""
        import numpy as np
        import torch

        passo("Ouvindo o tema" if base["modo"] == "tema" else "Ouvindo a música de base", 0.05)
        pipe, dev, dt = self.pipe, self.m.dev(), self.m.tipo()
        taxa, fps = pipe.sample_rate, pipe.latents_per_second
        s = np.fromfile(base["arquivo"], dtype="<i2").reshape(-1, 2).T.astype(np.float32) / 32768
        pico = float(np.abs(s).max()) if s.size else 0
        if pico < 0.01 or s.shape[1] < taxa * 3:
            raise Aviso("Esse áudio não serve de base: ele precisa ter som e mais de 3 segundos.")
        s = s[:, : int(taxa * (LIMITE_TEMA if base["modo"] == "tema" else quadros / fps))] * (0.89 / pico)
        d = self.desenho(self.ouvir(s))
        if base["modo"] != "tema":
            return d.repeat(1, math.ceil(quadros / d.shape[1]), 1)[:, :quadros], None, []
        with torch.no_grad():
            m, _ = pipe.prepare_src_latents(device=dev, dtype=dt, latent_length=quadros)
        t = d.shape[1]
        vao, voltas = int(t * base.get("vao", VAO)), []
        for de in range(int(emenda * fps), quadros - t // 2, t + vao):
            m[:, de : de + t] = d[:, : quadros - de]
            voltas.append(int(de / fps * taxa))
        return m, s, voltas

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
        musicas, t0 = [], time.time()
        pipe.transformer.to("cpu")  # o compositor não ouve nada: espera fora da placa
        self.m.folga()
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
        self.m.uso(time.time() - t0, 0)
        tr.to(dev)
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
        info = {"nome": f"{p['nome'][:45]} ({lista[0]['nomeElemento']})", "tipo": "musica", "sis": p.get("sis", ""), "elemento": el, "gatilho": gatilho, "contextos": sorted({x["contexto"] for x in lista if x.get("contexto")}), "imagens": len(musicas), "passos": feito, "criado": int(time.time() * 1000), "modelo": "ACE-Step-1.5-turbo"}
        id_ = self.m.guardar_treino({f"transformer.{n}": t for n, t in get_peft_model_state_dict(tr).items()}, info)
        del tr, otim, pesos
        self.m.folga()
        self.m.uso(time.time() - t0, 0)
        return {"id": id_, **info}
