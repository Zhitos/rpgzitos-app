"""Prova o motor de IA do Studio (estudio/desktop/motor.py) sem placa de vídeo: cria modelos FLUX.2, ACE-Step e Wan 2.2 minúsculos e aleatórios,
treina, gera e cancela pela mesma conversa de linhas JSON que o aplicativo usa. Não mede qualidade nem velocidade.
Com STUDIO_LEVE=1, prova os pesos em 8 bits das placas pequenas. Uso: python tests/studio-motor.py (no ambiente com os pacotes de estudio/desktop/versao.json)"""
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
import wave
from pathlib import Path

import av
import numpy as np
import torch
from diffusers import AceStepConditionEncoder, AceStepTransformer1DModel, AutoencoderKLFlux2, AutoencoderKLWan, AutoencoderOobleck, FlowMatchEulerDiscreteScheduler, Flux2Transformer2DModel, WanTransformer3DModel
from diffusers.pipelines.ace_step.modeling_ace_step import AceStepAudioTokenDetokenizer, AceStepAudioTokenizer
from PIL import Image, ImageDraw
from safetensors.torch import save_file
from tokenizers import Tokenizer, decoders, models, pre_tokenizers
from transformers import PreTrainedTokenizerFast, Qwen3Config, Qwen3ForCausalLM, Qwen3Model, UMT5Config, UMT5EncoderModel

MOTOR = Path(__file__).parent.parent / "estudio/desktop/motor.py"
# os nomes dos pesos nos arquivos do LightX2V (à direita) e no diffusers: escritos aqui de novo, para o teste não copiar um erro do motor
WAN = [("condition_embedder.time_embedder.linear_1.", "time_embedding.0."), ("condition_embedder.time_embedder.linear_2.", "time_embedding.2."), ("condition_embedder.text_embedder.linear_1.", "text_embedding.0."), ("condition_embedder.text_embedder.linear_2.", "text_embedding.2."), ("condition_embedder.time_proj.", "time_projection.1."), ("proj_out.", "head.head."),
       (".attn1.", ".self_attn."), (".attn2.", ".cross_attn."), (".to_q.", ".q."), (".to_k.", ".k."), (".to_v.", ".v."), (".to_out.0.", ".o."), ("ffn.net.0.proj.", "ffn.0."), ("ffn.net.2.", "ffn.2."), (".norm2.", ".norm3."), (".scale_shift_table", ".modulation")]


def recortador(pasta):
    """Um ONNX mínimo, escrito à mão (sem o pacote onnx): média das três cores, no formato de entrada e saída do BiRefNet."""
    def n(v):
        s = b""
        while v > 127:
            s, v = s + bytes([v & 127 | 128]), v >> 7
        return s + bytes([v])

    c = lambda campo, d: n(campo << 3 | 2) + n(len(d := d.encode() if isinstance(d, str) else d)) + d
    i = lambda campo, v: n(campo << 3) + n(v)
    valor = lambda nome, canais: c(1, nome) + c(2, c(1, i(1, 1) + c(2, b"".join(c(1, i(1, x)) for x in (1, canais, 1024, 1024)))))
    no = c(1, "entra") + c(2, "sai") + c(4, "ReduceMean") + c(5, c(1, "axes") + i(8, 1) + i(20, 7))
    f = pasta / "BiRefNet_lite-ONNX/onnx/model.onnx"
    f.parent.mkdir(parents=True)
    f.write_bytes(i(1, 8) + c(7, c(1, no) + c(2, "g") + c(11, valor("entra", 3)) + c(12, valor("sai", 1))) + c(8, i(2, 13)))
    (pasta / "BiRefNet_lite-ONNX/completo").write_text("1")


def modelos(pasta):
    recortador(pasta)
    r, b = pasta / "FLUX.2-klein-4B", pasta / "FLUX.2-klein-base-4B"
    torch.manual_seed(0)
    for d in (r, b):
        Flux2Transformer2DModel(patch_size=1, in_channels=16, num_layers=2, num_single_layers=3, attention_head_dim=16, num_attention_heads=2, joint_attention_dim=48, timestep_guidance_channels=256, axes_dims_rope=[4, 4, 4, 4], guidance_embeds=False).save_pretrained(d / "transformer")
        (d / "completo").write_text("1")
    t = Tokenizer(models.BPE(vocab={c: i for i, c in enumerate(sorted(pre_tokenizers.ByteLevel.alphabet()))}, merges=[]))
    t.pre_tokenizer, t.decoder = pre_tokenizers.ByteLevel(add_prefix_space=False), decoders.ByteLevel()
    t.add_special_tokens(["<|endoftext|>", "<|im_start|>", "<|im_end|>"])
    tk = PreTrainedTokenizerFast(tokenizer_object=t, pad_token="<|endoftext|>", eos_token="<|im_end|>")
    tk.chat_template = "{% for m in messages %}<|im_start|>{{m.role}}\n{{m.content}}<|im_end|>\n{% endfor %}"
    tk.save_pretrained(r / "tokenizer")
    Qwen3ForCausalLM(Qwen3Config(intermediate_size=16, hidden_size=16, num_hidden_layers=30, num_attention_heads=2, num_key_value_heads=2, vocab_size=300, max_position_embeddings=512)).save_pretrained(r / "text_encoder")
    AutoencoderKLFlux2(sample_size=32, down_block_types=("DownEncoderBlock2D",) * 4, up_block_types=("UpDecoderBlock2D",) * 4, block_out_channels=(4,) * 4, layers_per_block=1, latent_channels=4, norm_num_groups=1).save_pretrained(r / "vae")
    FlowMatchEulerDiscreteScheduler(use_dynamic_shifting=True).save_pretrained(r / "scheduler")
    # ACE-Step no formato do repositório oficial, para provar também a conversão
    a, c = pasta / "Ace-Step1.5", dict(hidden_size=32, intermediate_size=64, num_hidden_layers=2, num_attention_heads=4, num_key_value_heads=2, head_dim=8, in_channels=24, audio_acoustic_hidden_dim=8, patch_size=2, rope_theta=10000.0, attention_bias=False, attention_dropout=0.0, rms_norm_eps=1e-6, sliding_window=16, layer_types=["sliding_attention", "full_attention"], text_hidden_dim=16, timbre_hidden_dim=8, num_lyric_encoder_hidden_layers=1, num_timbre_encoder_hidden_layers=1, pool_window_size=5, num_attention_pooler_hidden_layers=2, fsq_dim=32, fsq_input_levels=[8, 8, 8, 5, 5, 5], fsq_input_num_quantizers=1)
    (a / "acestep-v15-turbo").mkdir(parents=True)
    (a / "acestep-v15-turbo/config.json").write_text(json.dumps(c))
    so = lambda ks: {k: c[k] for k in ks.split()}
    comuns = "hidden_size intermediate_size num_attention_heads num_key_value_heads head_dim rope_theta sliding_window layer_types "
    tr = AceStepTransformer1DModel(**so(comuns + "num_hidden_layers in_channels audio_acoustic_hidden_dim patch_size"))
    ce = AceStepConditionEncoder(**so(comuns.replace("layer_types ", "") + "text_hidden_dim timbre_hidden_dim num_lyric_encoder_hidden_layers num_timbre_encoder_hidden_layers"))
    ouve = comuns.replace("layer_types ", "") + "audio_acoustic_hidden_dim pool_window_size num_attention_pooler_hidden_layers"
    at, ad = AceStepAudioTokenizer(**so(ouve + " fsq_dim fsq_input_levels fsq_input_num_quantizers")), AceStepAudioTokenDetokenizer(**so(ouve))
    pesos = {("null_condition_emb" if k == "null_condition_emb" else pre + k): v for pre, m in (("decoder.", tr), ("encoder.", ce), ("tokenizer.", at), ("detokenizer.", ad)) for k, v in m.state_dict().items() if k != "silence_latent"}
    for novo, velho in (("proj_in_conv.", "proj_in.1."), ("proj_out_conv.", "proj_out.1."), (".to_q.", ".q_proj."), (".to_k.", ".k_proj."), (".to_v.", ".v_proj."), (".to_out.0.", ".o_proj."), (".norm_q.", ".q_norm."), (".norm_k.", ".k_norm.")):
        pesos = {k.replace(novo, velho): v for k, v in pesos.items()}
    save_file({k: v.contiguous().clone() for k, v in pesos.items()}, a / "acestep-v15-turbo/model.safetensors")
    torch.save(torch.randn(1, 8, 15000), a / "acestep-v15-turbo/silence_latent.pt")
    AutoencoderOobleck(encoder_hidden_size=16, downsampling_ratios=[8, 8, 30], channel_multiples=[1, 1, 1], decoder_channels=8, decoder_input_channels=8, sampling_rate=48000).save_pretrained(a / "vae")
    tk.save_pretrained(a / "Qwen3-Embedding-0.6B")
    Qwen3Model(Qwen3Config(intermediate_size=16, hidden_size=16, num_hidden_layers=2, num_attention_heads=2, num_key_value_heads=2, vocab_size=300, max_position_embeddings=4096)).save_pretrained(a / "Qwen3-Embedding-0.6B")
    (a / "completo").write_text("1")
    modelos_video(pasta, tk)


def modelos_video(pasta, tk):
    w, d = pasta / "Wan2.2-I2V-A14B-Diffusers", pasta / "Wan2.2-Distill-Models"
    tk.save_pretrained(w / "tokenizer")
    UMT5EncoderModel(UMT5Config(vocab_size=300, d_model=16, d_kv=8, d_ff=32, num_layers=2, num_heads=2)).save_pretrained(w / "text_encoder")
    AutoencoderKLWan(base_dim=4, z_dim=16, dim_mult=[1, 1, 1, 1], num_res_blocks=1).save_pretrained(w / "vae")
    for modelo in ("wan2.2_i2v_A14b_high_noise_int8_lightx2v_4step_1030_split", "wan2.2_i2v_A14b_low_noise_int8_lightx2v_4step_split"):
        tr = WanTransformer3DModel(num_attention_heads=2, attention_head_dim=12, in_channels=36, out_channels=16, text_dim=16, freq_dim=32, ffn_dim=48, num_layers=3, cross_attn_norm=True)
        tr.save_config(w / "transformer")
        arquivos = {}
        for nome, t in tr.state_dict().items():
            for novo, velho in WAN:
                nome = nome.replace(novo, velho)
            nome = "head.modulation" if nome == "scale_shift_table" else nome
            bloco = nome.startswith("blocks.")
            parte = arquivos.setdefault("block_" + nome.split(".")[1] if bloco else "non_block", {})
            if bloco and nome.endswith(".weight") and t.dim() == 2:
                escala = t.abs().amax(1, keepdim=True) / 127
                parte[nome], parte[nome + "_scale"] = (t / escala).round().to(torch.int8), escala.to(torch.bfloat16)
            else:
                parte[nome] = t.contiguous().clone()
        (d / modelo).mkdir(parents=True)
        for arquivo, pesos in arquivos.items():
            save_file(pesos, d / modelo / f"{arquivo}.safetensors")
    for x in (w, d):
        (x / "completo").write_text("1")


with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
    tmp = Path(tmp)
    modelos(tmp / "ia/modelos")
    fotos = []
    for i in range(5):
        im = Image.new("RGBA" if i == 0 else "RGB", (300 + 90 * i, 400), (200, 30 * i, 40))
        ImageDraw.Draw(im).ellipse((50, 50, 200, 250), fill=(20, 20, 20))
        im.save(tmp / f"{i}.png")
        fotos.append({"arquivo": str(tmp / f"{i}.png"), "legenda": "freira idosa, hábito preto"})
    p = subprocess.Popen([sys.executable, "-I", "-u", str(MOTOR), str(tmp / "ia")], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding="utf-8", env={**os.environ, "STUDIO_DISPOSITIVO": "cpu", "PYTHONUTF8": "1", "HF_HUB_OFFLINE": "1"})
    # motor travado não pode segurar o teste
    relogio = threading.Timer(480, p.kill)
    relogio.daemon = True
    relogio.start()
    n, feitas = 0, []

    def manda(o):
        p.stdin.write(json.dumps(o) + "\n")
        p.stdin.flush()

    def pede(parar_em=None, **o):
        global n
        n += 1
        manda({"id": n, **o})
        passos = []
        for linha in p.stdout:
            r = json.loads(linha)
            if "passo" in r:
                passos.append(r["v"])
                if r.get("feita"):
                    feitas.append(r["feita"])
                if parar_em and re.search(parar_em, r["passo"]):
                    manda({"acao": "parar"})
                    parar_em = None
            elif r.get("id") == n:
                assert passos == sorted(passos), f"a barra andou para trás: {passos}"
                return r
        raise SystemExit("o motor fechou no meio")

    assert pede(acao="estado")["ok"] == {"placa": {"nome": "cpu", "gb": 0}, "rapido": True, "base": True, "leve": os.environ.get("STUDIO_LEVE") == "1"}
    treino = {"acao": "treinar", "nome": "Freiras ção", "tipo": "npc", "ritmo": "rapido", "lado": 128, "fotos": fotos}
    assert pede(parar_em="passo 5 ", passos=5000, **treino).get("parado"), "não parou"
    r = pede(passos=30, **treino)
    assert r["ok"]["passos"] == 30 and r["ok"]["nome"] == "Freiras ção", r
    id_ = r["ok"]["id"]
    for qualidade, usar in (("rapida", None), ("rapida", id_), ("caprichada", id_)):
        r = pede(acao="gerar", tipo="npc", texto="freira", elemento="sangue", qualidade=qualidade, quantas=2, treino=usar, tamanho=[96, 128])
        assert [Image.open(f).size for f in r["ok"]["imagens"]] == [(96, 128)] * 2, r
    # lote: cada imagem é avisada assim que sai, e a segunda usa o rosto da primeira
    lote = [{"chave": "a", "tipo": "npc", "texto": "freira", "elemento": "sangue", "tamanho": [96, 128]}, {"chave": "b", "tipo": "momento", "texto": "freira na capela", "treino": id_, "referencias": [{"de": "a"}, fotos[0]["arquivo"]], "tamanho": [128, 96]}, {"chave": "c", "tipo": "criatura", "texto": "lobo", "elemento": "sangue", "estilo": "Gravura antiga.", "exemplos": 1, "referencias": [{"de": "a"}, fotos[0]["arquivo"]], "tamanho": [96, 96]}, {"chave": "d", "tipo": "mapa", "texto": "enfermaria", "elemento": "sangue", "guia": True, "estilo": "Nanquim.", "referencias": [fotos[0]["arquivo"]], "tamanho": [96, 64]}, {"chave": "e", "tipo": "item", "texto": "ampulheta", "elemento": "morte", "tamanho": [64, 64]}, {"chave": "f", "tipo": "busto", "texto": "freira", "elemento": "sangue", "referencias": [{"de": "a"}], "tamanho": [64, 64]}]
    for qualidade in ("rapida", "caprichada"):
        feitas.clear()
        r = pede(acao="gerar", lote=lote, qualidade=qualidade)
        assert [f["chave"] for f in feitas] == ["a", "b", "c", "d", "e", "f"] and [Image.open(f["arquivo"]).size for f in feitas] == [(96, 128), (128, 96), (96, 96), (96, 64), (64, 64), (64, 64)], (r, feitas)
    clara = Image.new("RGB", (300, 400), "black")
    ImageDraw.Draw(clara).rectangle((100, 100, 200, 300), fill="white")
    clara.save(tmp / "clara.png")
    r = pede(acao="recortar", arquivos=[str(tmp / "clara.png")])
    im = Image.open(r["ok"]["imagens"][0])
    assert im.mode == "RGBA" and im.size == (300, 400) and im.getpixel((150, 200))[3] > 200 > 60 > im.getpixel((10, 10))[3], (r, im.getpixel((150, 200)), im.getpixel((10, 10)))
    Image.new("RGB", (300, 400), "black").save(tmp / "vazia.png")
    assert "Não encontrei uma figura" in pede(acao="recortar", arquivos=[str(tmp / "vazia.png")])["erro"]
    assert pede(acao="recortar", arquivos=[str(tmp / "9.txt")])["erro"]
    # Assimilação: os três desenhos de uma pessoa ou lugar saem com o elemento novo (a mutação) e a pintura do sistema
    r = pede(acao="gerar", qualidade="rapida", lote=[{"chave": k, "tipo": t, "texto": "catadora com galhada", "elemento": e, "sis": "assim", "tamanho": [64, 64], **m} for k, t, e, m in (("a", "npc", "singular", {}), ("b", "busto", "singular", {"referencias": [{"de": "a"}]}), ("c", "criatura", "evolutiva", {"cenario": ""}), ("d", "mapa", "humana", {}))])
    assert len(r["ok"]["imagens"]) == 4, r
    assert "não está mais aqui" in pede(acao="gerar", tipo="npc", texto="x", treino="../x")["erro"]
    assert pede(acao="treinar", nome="x", tipo="npc", ritmo="rapido", fotos=[])["erro"]
    (tmp / "9.png").write_text("isto não é imagem")
    assert pede(**{**treino, "fotos": [*fotos, {"arquivo": str(tmp / "9.png")}]})["erro"]
    assert pede(acao="estado")["ok"], "não voltou depois de um erro"

    musicas = []
    for i, el in enumerate(["sangue", "sangue", "morte"]):
        s = (np.sin(np.arange(48000 * (12 + i)) * (0.02 + 0.01 * i)) * 9000).astype("<i2")
        np.stack([s, s], 1).tofile(tmp / f"{i}.pcm")
        musicas.append({"arquivo": str(tmp / f"{i}.pcm"), "elemento": el, "nomeElemento": el.title(), "texto": "dark cinematic horror score", "bpm": 120, "tom": "A minor", "contexto": "medieval" if i else ""})
    r = pede(acao="treinar_musica", nome="Mesa", ritmo="rapido", passos=12, trecho=10, musicas=musicas)
    ts = r["ok"]["treinos"]
    assert [(t["elemento"], t["imagens"]) for t in ts] == [("sangue", 2), ("morte", 1)], r
    assert pede(parar_em="passo 5 ", acao="treinar_musica", nome="Mesa", ritmo="rapido", passos=5000, trecho=10, musicas=musicas).get("parado"), "não parou"
    assert ts[0]["contextos"] == ["medieval"], ts
    tema, musica = {"arquivo": str(tmp / "0.pcm"), "modo": "tema", "forca": 0.6}, {"arquivo": str(tmp / "1.pcm"), "modo": "musica", "forca": 1}
    for usar, base in ((None, None), (ts[0]["id"], tema), (ts[1]["id"], musica), (None, musica)):
        r = pede(acao="criar_musica", texto="slow dark drone", bpm=70, tom="D minor", duracao=12, treino=usar, base=base)
        with wave.open(r["ok"]["musicas"][0]) as w:
            assert (w.getnchannels(), w.getframerate()) == (2, 48000) and 5 < w.getnframes() / 48000 <= 16, w.getparams()
    (tmp / "mudo.pcm").write_bytes(bytes(48000 * 4 * 5))
    assert "não serve de base" in pede(acao="criar_musica", texto="x", duracao=12, base={"arquivo": str(tmp / "mudo.pcm"), "modo": "tema"})["erro"]
    cena = {"acao": "animar", "arquivo": fotos[1]["arquivo"], "texto": "O bicho anda.", "qualidade": "rapida", "segundos": 0.6, "area": 64 * 96}
    assert pede(parar_em="passo 3 ", **cena).get("parado"), "a animação não parou"
    r = pede(**cena)
    with av.open(r["ok"]["video"]) as v:
        q = [x.to_ndarray(format="rgb24") for x in v.decode(video=0)]
        assert (len(q), v.streams.video[0].average_rate, v.streams.video[0].codec_context.name) == (9, 16, "h264") and q[0].shape == (r["ok"]["altura"], r["ok"]["largura"], 3), (r, len(q))
    assert pede(**{**cena, "arquivo": str(tmp / "9.png")})["erro"]
    assert pede(acao="gerar", tipo="item", texto="adaga", quantas=1, tamanho=[96, 96])["ok"], "não voltou para as imagens"
    p.stdin.close()
    assert p.wait(20) == 0, "não fechou junto com o aplicativo"
print("motor do Studio: treinar, parar, gerar com e sem treino, músicas, animação e erros: ok")
