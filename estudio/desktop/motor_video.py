"""Animações do RPGzitos Studio: dá movimento a uma imagem pronta, na placa de vídeo da pessoa.

Modelo: Wan 2.2 I2V A14B na versão de 4 passos do LightX2V, em 8 bits, licença Apache 2.0. São dois modelos de 15 GB: o primeiro
decide o movimento e o segundo, os detalhes. Nenhum cabe numa placa de 8 GB, então cada um fica no disco, em 40 blocos, e passa
pela placa um bloco de cada vez. O sistema guarda na memória livre do computador o que já foi lido, e as voltas seguintes são rápidas.
"""
import gc
import json
import math
import os
import random
import re
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor

import torch
from torch import nn

from leve import aliviar
from motor import Aviso, conferir

PESOS = "lightx2v/Wan2.2-Distill-Models"
MODELO = "Wan-AI/Wan2.2-I2V-A14B-Diffusers"  # daqui vêm só o leitor de textos, o VAE e as configurações
MOVIMENTO, DETALHE = "wan2.2_i2v_A14b_high_noise_int8_lightx2v_4step_1030_split", "wan2.2_i2v_A14b_low_noise_int8_lightx2v_4step_split"
SIGMAS = [1.0, 0.9375, 5 / 6, 0.625, 0.0]  # os quatro passos com que a versão rápida foi treinada: 1000, 750, 500 e 250, com deslocamento 5
QUADROS = 16  # por segundo: o ritmo em que o modelo aprendeu
AREA = {"rapida": 640 * 352, "caprichada": 832 * 480}
NOMES = [(".self_attn.", ".attn1."), (".cross_attn.", ".attn2."), (".q.", ".to_q."), (".k.", ".to_k."), (".v.", ".to_v."), (".o.", ".to_out.0."), ("ffn.0.", "ffn.net.0.proj."), ("ffn.2.", "ffn.net.2."), ("norm3.", "norm2."), ("head.modulation", "scale_shift_table"), (".modulation", ".scale_shift_table"),
         ("head.head.", "proj_out."), ("time_embedding.0.", "condition_embedder.time_embedder.linear_1."), ("time_embedding.2.", "condition_embedder.time_embedder.linear_2."), ("text_embedding.0.", "condition_embedder.text_embedder.linear_1."), ("text_embedding.2.", "condition_embedder.text_embedder.linear_2."), ("time_projection.1.", "condition_embedder.time_proj.")]
INTEIROS = ("scale_shift_table", "time_embedder", ".norm2.")  # o próprio modelo faz estas contas em 32 bits


def ler_pesos(arquivo, dev, tipo):
    """Um arquivo do LightX2V, já com os nomes do diffusers e no formato de 8 bits de leve.py."""
    from safetensors import safe_open

    pesos = {}
    with safe_open(str(arquivo), "pt") as s:
        for nome in s.keys():
            t, novo = s.get_tensor(nome), nome
            for velho, troca in NOMES:
                novo = novo.replace(velho, troca)
            if t.dtype == torch.int8:
                novo = novo.removesuffix("weight") + "w8"
            novo = novo.replace("weight_scale", "escala")
            t = t.to(dev)
            pesos[novo] = t if t.dtype == torch.int8 else t.to(torch.float32 if any(x in novo for x in INTEIROS) else tipo)
    return pesos


class Vez(nn.Module):
    """O lugar de um bloco na fila: ao ser chamado, põe os pesos dele no único bloco que fica na placa."""

    def __init__(self, fila, n):
        super().__init__()
        self.fila, self.n = [fila], n  # dentro de uma lista, para o torch não contar a fila como parte do modelo

    def forward(self, *a, **k):
        return self.fila[0].passar(self.n, *a, **k)


class Fila:
    def __init__(self, pasta, bloco, quantos, dev, tipo, avisar):
        self.pasta, self.bloco, self.quantos, self.dev, self.tipo, self.avisar = pasta, bloco, quantos, dev, tipo, avisar
        self.leitor, self.proximo = ThreadPoolExecutor(1), None

    def ler(self, n):
        return ler_pesos(self.pasta / f"block_{n}.safetensors", self.dev, self.tipo)

    def passar(self, n, *a, **k):
        conferir()
        pesos = self.proximo[1].result() if self.proximo and self.proximo[0] == n else self.ler(n)
        self.bloco.load_state_dict({nome.split(".", 2)[2]: t for nome, t in pesos.items()}, assign=True)
        del pesos
        # enquanto a placa trabalha neste bloco, o seguinte já vem do disco
        self.proximo = (n + 1, self.leitor.submit(self.ler, n + 1)) if n + 1 < self.quantos else None
        r = self.bloco(*a, **k)
        self.avisar()
        return r

    def fechar(self):
        self.proximo = None
        self.leitor.shutdown(wait=True, cancel_futures=True)


class Video:
    def __init__(self, motor):
        self.m = motor

    def abrir(self, nome, avisar):
        from diffusers import WanTransformer3DModel
        from diffusers.models.transformers.transformer_wan import WanRotaryPosEmbed

        m, pasta = self.m, self.m.pasta(PESOS) / nome
        c = {k: v for k, v in json.loads((m.pasta(MODELO) / "transformer/config.json").read_text()).items() if k[0] != "_"}
        quantos = c["num_layers"]
        with torch.device("meta"):
            tr = WanTransformer3DModel(**{**c, "num_layers": 1})
        tr.rope = WanRotaryPosEmbed(c["attention_head_dim"], c["patch_size"], c["rope_max_seq_len"]).to(m.dev())  # é uma tabela calculada, não vem do arquivo
        bloco = aliviar(tr.blocks[0], "meta")
        fila = Fila(pasta, bloco, quantos, m.dev(), m.tipo(), avisar)
        tr.blocks = nn.ModuleList(Vez(fila, n) for n in range(quantos))
        tr.load_state_dict(ler_pesos(pasta / "non_block.safetensors", m.dev(), m.tipo()), assign=True)
        return tr.eval().requires_grad_(False), fila

    def ler_texto(self, texto):
        """O leitor de textos tem 11 GB: a parte que não cabe na placa espera na memória do computador, ou no disco."""
        from transformers import AutoTokenizer, UMT5EncoderModel

        m, p, dev = self.m, self.m.pasta(MODELO), self.m.dev()
        extra = {}
        with tempfile.TemporaryDirectory(prefix="studio-texto-", ignore_cleanup_errors=True) as sobra:
            if dev == "cuda":
                import psutil

                livre = torch.cuda.mem_get_info()[0] / 1024**3
                extra = {"device_map": "auto", "offload_folder": sobra, "max_memory": {0: f"{max(1, livre - 2.5):.1f}GiB", "cpu": f"{max(1, psutil.virtual_memory().available / 1024**3 - 4):.0f}GiB"}}
            leitor = UMT5EncoderModel.from_pretrained(p / "text_encoder", dtype=torch.bfloat16, **extra).eval()
            e = AutoTokenizer.from_pretrained(p / "tokenizer")(re.sub(r"\s+", " ", texto).strip(), max_length=512, truncation=True, return_tensors="pt").to(dev)
            with torch.no_grad():
                r = leitor(e.input_ids, attention_mask=e.attention_mask).last_hidden_state.cpu()
            del leitor
            m.folga()
        return nn.functional.pad(r, (0, 0, 0, 512 - r.shape[1]))  # o modelo espera sempre 512 posições, com zeros no fim

    def medidas(self, vae):
        c = vae.config
        return (torch.tensor(x, device=self.m.dev(), dtype=torch.float32).view(1, -1, 1, 1, 1) for x in (c.latents_mean, c.latents_std))

    def abrir_vae(self):
        from diffusers import AutoencoderKLWan

        vae = AutoencoderKLWan.from_pretrained(self.m.pasta(MODELO) / "vae", torch_dtype=self.m.tipo()).to(self.m.dev()).eval()
        vae.enable_tiling()
        return vae

    def condicao(self, im, n):
        """O que o modelo recebe da imagem: o primeiro quadro, os outros vazios, e a marca de qual deles já está pronto."""
        import numpy as np

        vae = self.abrir_vae()
        media, desvio = self.medidas(vae)
        q = torch.zeros(1, 3, n, im.height, im.width, device=self.m.dev(), dtype=vae.dtype)
        q[:, :, 0] = torch.from_numpy(np.asarray(im).copy()).permute(2, 0, 1).to(q) / 127.5 - 1
        with torch.no_grad():
            z = (vae.encode(q).latent_dist.mode().float() - media) / desvio
        marca = torch.zeros(1, 4, *z.shape[2:], device=z.device)
        marca[:, :, 0] = 1
        del vae, q
        self.m.folga()
        return torch.cat([marca, z], 1)

    def quadros(self, z):
        vae = self.abrir_vae()
        media, desvio = self.medidas(vae)
        with torch.no_grad():
            v = vae.decode((z * desvio + media).to(vae.dtype), return_dict=False)[0][0]
            v = ((v.float().clamp(-1, 1) + 1) * 127.5).round().to(torch.uint8).permute(1, 2, 3, 0).cpu().numpy()
        del vae
        self.m.folga()
        return v

    def gravar(self, quadros, arquivo):
        import av

        # H.264 em MP4: abre no RPGzitos, no Windows, no celular e no Discord
        with av.open(str(arquivo), "w", options={"movflags": "+faststart"}) as s:
            f = s.add_stream("libx264", rate=QUADROS, options={"crf": "16", "preset": "slow"})
            f.width, f.height, f.pix_fmt = quadros.shape[2], quadros.shape[1], "yuv420p"
            for q in quadros:
                for pacote in f.encode(av.VideoFrame.from_ndarray(q, format="rgb24")):
                    s.mux(pacote)
            for pacote in f.encode():
                s.mux(pacote)

    def imagem(self, arquivo, area):
        from PIL import Image, ImageOps

        im = ImageOps.exif_transpose(Image.open(arquivo))
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            im = Image.alpha_composite(Image.new("RGBA", im.size, (24, 24, 26, 255)), im)
        razao = max(0.5, min(2.0, im.width / im.height))
        w, h = (max(32, round(x / 16) * 16) for x in (math.sqrt(area * razao), math.sqrt(area / razao)))
        return ImageOps.fit(im.convert("RGB"), (w, h), Image.LANCZOS)

    def desenhar(self, im, texto, n, semente, passo):
        m, inicio, contas = self.m, time.time(), [0, None]
        passo("Preparando a imagem", 0.06)
        cond = self.condicao(im, n)
        z = torch.randn((1, 16, *cond.shape[2:]), generator=torch.Generator("cpu").manual_seed(semente)).to(m.dev())
        total = 0

        def avisar():
            contas[0] += 1
            if contas[0] == 5:
                contas[1] = time.time()  # os primeiros blocos vêm frios do disco e atrapalham a conta do tempo
            falta = (time.time() - contas[1]) / (contas[0] - 5) * (total - contas[0]) if contas[0] > 12 else None
            resta = "" if falta is None else f", falta{'m' if falta >= 90 else ''} cerca de {max(1, round(falta / 60))} min"
            passo(f"Animando: passo {min(4, (contas[0] - 1) * 4 // total + 1)} de 4{resta}", 0.1 + 0.8 * contas[0] / total)

        for nome, passos in ((MOVIMENTO, (0, 1)), (DETALHE, (2, 3))):
            tr, fila = self.abrir(nome, avisar)
            total = 4 * fila.quantos
            try:
                with torch.no_grad():
                    for i in passos:
                        previsto = tr(hidden_states=torch.cat([z, cond], 1).to(m.tipo()), timestep=torch.tensor([SIGMAS[i] * 1000], device=z.device), encoder_hidden_states=texto.to(m.dev(), m.tipo()), return_dict=False)[0]
                        z = z + previsto.float() * (SIGMAS[i + 1] - SIGMAS[i])
            finally:
                fila.fechar()
                del tr, fila
                m.folga()
        passo("Montando o vídeo", 0.92)
        conferir()
        v = self.quadros(z)
        return v, time.time() - inicio

    def animar(self, p, passo):
        m = self.m
        m.dev()
        m.limpar()
        m.baixar(MODELO, passo, "Baixando o leitor e o montador de vídeo", ["text_encoder/*", "tokenizer/*", "vae/*", "transformer/config.json"])
        m.baixar(PESOS, passo, "Baixando o modelo de animação", [f"{MOVIMENTO}/*", f"{DETALHE}/*"])
        area = p.get("area") or AREA["caprichada" if p.get("qualidade") == "caprichada" else "rapida"]
        n = max(5, min(81, int(p.get("segundos", 3) * QUADROS) // 4 * 4 + 1))
        passo("Lendo o que acontece na cena", 0.02)
        inicio = time.time()
        texto = self.ler_texto(p["texto"])
        preparo, semente = time.time() - inicio, random.randrange(2**31)
        for tentativa in (0, 1, 2):
            im = self.imagem(p["arquivo"], area)
            try:
                m.teto()  # sem o teto, o Windows usaria a memória do computador e a animação levaria horas
                # numa segunda tentativa, a barra recomeça de onde estava
                v, segundos = self.desenhar(im, texto, n, semente, passo if not tentativa else lambda t, x: passo(t, max(x, 0.9)))
                break
            except torch.cuda.OutOfMemoryError:
                if tentativa == 2:
                    raise Aviso("Faltou memória na placa de vídeo. Feche jogos e outros programas e tente de novo, com 3 segundos e qualidade Rápida.")
                print(f"animação: memória da placa cheia em {im.size}, tentativa {tentativa + 1}", file=sys.stderr, flush=True)
            finally:
                m.teto(False)
            area = int(area * 0.7)
            gc.collect()
            m.folga()
        pasta = m.dados / "criadas"
        pasta.mkdir(parents=True, exist_ok=True)
        f = pasta / f"{int(time.time() * 1000)}-{semente}.mp4"
        self.gravar(v, f.with_suffix(".tmp.mp4"))
        os.replace(f.with_suffix(".tmp.mp4"), f)
        passo("Pronto", 1, uso={**m.uso(segundos, preparo), "tipo": "animação", "tamanho": f"{im.width}x{im.height}", "quadros": n})
        return {"video": str(f), "largura": im.width, "altura": im.height}
