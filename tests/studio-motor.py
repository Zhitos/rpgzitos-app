"""Prova o motor de IA do Studio (estudio/desktop/motor.py) sem placa de vídeo: cria modelos FLUX.2 minúsculos e aleatórios,
treina, gera e cancela pela mesma conversa de linhas JSON que o aplicativo usa. Não mede qualidade nem velocidade.
Uso: python tests/studio-motor.py (no ambiente com os pacotes de estudio/desktop/versao.json)"""
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

import torch
from diffusers import AutoencoderKLFlux2, FlowMatchEulerDiscreteScheduler, Flux2Transformer2DModel
from PIL import Image, ImageDraw
from tokenizers import Tokenizer, decoders, models, pre_tokenizers
from transformers import PreTrainedTokenizerFast, Qwen3Config, Qwen3ForCausalLM

MOTOR = Path(__file__).parent.parent / "estudio/desktop/motor.py"


def modelos(pasta):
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
    relogio = threading.Timer(300, p.kill)
    relogio.daemon = True
    relogio.start()
    n = 0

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
                if parar_em and re.search(parar_em, r["passo"]):
                    manda({"acao": "parar"})
                    parar_em = None
            elif r.get("id") == n:
                assert passos == sorted(passos), f"a barra andou para trás: {passos}"
                return r
        raise SystemExit("o motor fechou no meio")

    assert pede(acao="estado")["ok"] == {"placa": {"nome": "cpu", "gb": 0}, "rapido": True, "base": True}
    treino = {"acao": "treinar", "nome": "Freiras ção", "tipo": "npc", "ritmo": "rapido", "lado": 128, "fotos": fotos}
    assert pede(parar_em="passo 5 ", passos=5000, **treino).get("parado"), "não parou"
    r = pede(passos=30, **treino)
    assert r["ok"]["passos"] == 30 and r["ok"]["nome"] == "Freiras ção", r
    id_ = r["ok"]["id"]
    for qualidade, usar in (("rapida", None), ("rapida", id_), ("caprichada", id_)):
        r = pede(acao="gerar", tipo="npc", texto="freira", elemento="sangue", qualidade=qualidade, quantas=2, treino=usar, tamanho=[96, 128])
        assert [Image.open(f).size for f in r["ok"]["imagens"]] == [(96, 128)] * 2, r
    assert "não está mais aqui" in pede(acao="gerar", tipo="npc", texto="x", treino="../x")["erro"]
    assert pede(acao="treinar", nome="x", tipo="npc", ritmo="rapido", fotos=[])["erro"]
    (tmp / "9.png").write_text("isto não é imagem")
    assert pede(**{**treino, "fotos": [*fotos, {"arquivo": str(tmp / "9.png")}]})["erro"]
    assert pede(acao="estado")["ok"], "não voltou depois de um erro"
    p.stdin.close()
    assert p.wait(20) == 0, "não fechou junto com o aplicativo"
print("motor do Studio: treinar, parar, gerar com e sem treino e erros: ok")
