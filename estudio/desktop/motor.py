"""Motor de IA do RPGzitos Studio: gera imagens e treina estilos (LoRA) na placa de vídeo, sem serviço pago.

Conversa com o aplicativo por linhas de JSON: recebe pedidos na entrada padrão e responde na saída padrão.
Pedido:   {"id": 1, "acao": "gerar", ...}      Cancelar: {"acao": "parar"}
Resposta: {"id": 1, "passo": "texto", "v": 0.4}, depois {"id": 1, "ok": {...}} ou {"id": 1, "erro": "texto"}

Modelos: FLUX.2 [klein] 4B, licença Apache 2.0. O treino usa a versão Base; o resultado vale nas duas.
"""
import gc
import json
import math
import os
import queue
import random
import sys
import threading
import time
import traceback
from pathlib import Path

RAPIDO = "black-forest-labs/FLUX.2-klein-4B"
BASE = "black-forest-labs/FLUX.2-klein-base-4B"
PASTAS = ["transformer/*", "text_encoder/*", "tokenizer/*", "vae/*", "scheduler/*", "model_index.json"]
TAMANHO = {"npc": (832, 1216), "item": (1024, 1024), "fundo": (1344, 768), "mapa": (1344, 896)}
QUADRO = {
    "npc": "Retrato de personagem de RPG, uma única pessoa, enquadramento da cintura para cima.",
    "item": "Um único objeto de RPG, centralizado, inteiro no quadro, fundo simples e escuro.",
    "fundo": "Cenário de RPG visto de frente, na altura dos olhos, em plano aberto, sem pessoas em destaque, sem texto.",
    "mapa": "Mapa de batalha de RPG visto exatamente de cima, câmera reta apontada para o chão, planta do lugar sem teto, chão livre para andar, sem horizonte, sem pessoas, sem grade, sem texto.",
}
CLIMA = {
    "sangue": "Luz vermelha, sombras densas, tensão e violência.", "morte": "Tons cinza esverdeados, poeira, decadência e lodo preto.",
    "conhecimento": "Luz dourada, símbolos antigos, velas e mistério.", "energia": "Luz roxa e azul elétrica, faíscas e distorções.",
    "medo": "Quase sem luz, névoa branca, vazio e silêncio.", "sombra": "Penumbra violeta.", "fogo": "Luz de brasas, laranja e quente.",
    "gelo": "Luz azul fria, geada e neve.", "natureza": "Luz verde filtrada por folhas.", "arcano": "Brilho azul mágico, runas.",
}
PASSOS = {"rapido": 500, "normal": 1250, "caprichado": 2000}
LADO = {"rapido": 768, "normal": 768, "caprichado": 1024}
CAMADAS_TEXTO = (9, 18, 27)
PASSOS_AO_PARAR = 250  # parado depois disso, o treino é guardado como está

# o Python isolado não procura módulos na pasta do programa
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.modules.setdefault("motor", sys.modules[__name__])
saida = os.fdopen(os.dup(1), "w", encoding="utf-8", buffering=1)
# no Windows, uma leitura parada na entrada padrão trava quem consultar essa entrada (o torch consulta ao carregar):
# a conversa passa para um descritor próprio e a entrada padrão vira vazia
entrada = os.fdopen(os.dup(0), "r", encoding="utf-8")
_nada = os.open(os.devnull, os.O_RDONLY)
os.dup2(_nada, 0)
os.close(_nada)
os.dup2(2, 1)  # o que as bibliotecas imprimirem vai para o registro, não para o aplicativo
trava = threading.Lock()
parar = threading.Event()


class Aviso(Exception):
    """Erro com texto pronto para a tela."""


class Parado(Exception):
    sair = False


def dizer(**k):
    with trava:
        saida.write(json.dumps(k, ensure_ascii=False) + "\n")


def conferir():
    if parar.is_set():
        raise Parado()


class Motor:
    def __init__(self, dados, dispositivo=None, camadas=CAMADAS_TEXTO):
        self.dados = Path(dados)
        self.modelos = self.dados / "modelos"
        self.dispositivo = dispositivo
        self.camadas = camadas
        self.pipe = None
        self.qual = None  # (modelo, treino) carregados na placa
        self.som = None

    @property
    def musica(self):
        if not self.som:
            from motor_musica import Musica

            self.som = Musica(self)
        return self.som

    def criar_musica(self, p, passo):
        return self.musica.gerar(p, passo)

    def treinar_musica(self, p, passo):
        return self.musica.treinar(p, passo)

    # ------------------------------------------------------------ placa e modelos
    def placa(self):
        import torch

        if self.dispositivo:
            return {"nome": self.dispositivo, "gb": 0}
        if not torch.cuda.is_available():
            return None
        p = torch.cuda.get_device_properties(0)
        return {"nome": p.name, "gb": round(p.total_memory / 1024**3, 1)}

    def dev(self):
        if self.dispositivo:
            return self.dispositivo
        if not self.placa():
            raise Aviso("Não encontrei uma placa NVIDIA pronta para uso. Atualize o driver da placa e abra o Studio de novo.")
        return "cuda"

    def tipo(self):
        import torch

        return torch.float32 if self.dev() == "cpu" else torch.bfloat16

    def pasta(self, repo):
        return self.modelos / repo.split("/")[-1]

    def tem(self, repo):
        return (self.pasta(repo) / "completo").exists()

    def estado(self, p, passo):
        return {"placa": self.placa(), "rapido": self.tem(RAPIDO), "base": self.tem(BASE)}

    def baixar(self, repo, passo, titulo, filtro=None):
        if self.tem(repo):
            return
        from huggingface_hub import HfApi, snapshot_download

        # o texto e o decodificador são iguais nas duas versões: da Base só falta o transformer
        filtro = filtro or PASTAS if repo != BASE else ["transformer/*", "scheduler/*", "model_index.json"]
        destino, total, fim, erro = self.pasta(repo), 0, threading.Event(), []
        try:
            from fnmatch import fnmatch

            total = sum(a.size or 0 for a in HfApi().model_info(repo, files_metadata=True).siblings if any(fnmatch(a.rfilename, f) for f in filtro))
            snap = lambda: snapshot_download(repo, local_dir=destino, allow_patterns=filtro)
        except Exception as e:
            raise Aviso("Não consegui falar com o site dos modelos (huggingface.co). Confira a internet e tente de novo.") from e
        import shutil

        self.modelos.mkdir(parents=True, exist_ok=True)
        ja = sum(a.stat().st_size for a in destino.rglob("*") if a.is_file()) if destino.exists() else 0
        if shutil.disk_usage(self.modelos).free < total - ja + 2 * 1024**3:
            raise Aviso(f"Falta espaço no disco: este modelo precisa de {total / 1024**3:.0f} GB livres.")

        def corre():
            try:
                snap()
            except Exception as e:
                erro.append(e)
            fim.set()

        threading.Thread(target=corre, daemon=True).start()
        while not fim.wait(1):
            if parar.is_set():  # o que já baixou fica guardado; só fechando o processo a internet para de ser usada
                p = Parado()
                p.sair = True
                raise p
            feito = sum(a.stat().st_size for a in destino.rglob("*") if a.is_file()) if destino.exists() else 0
            passo(f"{titulo}: {feito / 1024**3:.1f} de {total / 1024**3:.1f} GB", min(0.99, feito / total) if total else 0)
        if erro:
            traceback.print_exception(erro[0])
            raise Aviso("O download do modelo parou. Tente de novo: ele continua de onde estava.")
        (destino / "completo").write_text("1")

    def limpar_imagem(self):
        self.pipe = self.qual = None
        self.folga()

    def limpar(self):
        self.limpar_imagem()
        if self.som:
            self.som.limpar()

    def folga(self):
        import torch

        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    # o texto passa pela placa sozinho e sai antes de o desenhista entrar: os dois juntos não cabem em 12 GB
    def ler_textos(self, textos):
        import torch
        from diffusers import Flux2KleinPipeline
        from transformers import AutoTokenizer, Qwen3ForCausalLM

        p = self.pasta(RAPIDO)
        te = Qwen3ForCausalLM.from_pretrained(p / "text_encoder", dtype=self.tipo()).to(self.dev())
        pipe = Flux2KleinPipeline(scheduler=None, vae=None, transformer=None, text_encoder=te, tokenizer=AutoTokenizer.from_pretrained(p / "tokenizer"))
        out = []
        with torch.no_grad():
            for t in textos:
                conferir()
                e, _ = pipe.encode_prompt(prompt=t, device=self.dev(), max_sequence_length=256, text_encoder_out_layers=self.camadas)
                out.append(e.cpu())
        del te, pipe
        self.folga()
        return out

    # ------------------------------------------------------------ gerar
    def gerar(self, p, passo):
        import torch
        from diffusers import AutoencoderKLFlux2, FlowMatchEulerDiscreteScheduler, Flux2KleinPipeline, Flux2Transformer2DModel

        self.dev()
        if self.som:
            self.som.limpar()
        fino = p.get("qualidade") == "caprichada"
        self.baixar(RAPIDO, passo, "Baixando o modelo de imagem")
        if fino:
            self.baixar(BASE, passo, "Baixando o modelo caprichado")
        tipo, repo = p["tipo"], BASE if fino else RAPIDO
        treino = self.ler_treino(p["treino"]) if p.get("treino") else None
        frase = " ".join(x for x in [f"{treino['gatilho']}." if treino else "", QUADRO[tipo], p["texto"].strip().rstrip(".") + ".", CLIMA.get(p.get("elemento"), "")] if x)
        passo("Lendo a descrição", 0.02)
        if self.qual and self.qual[0] != repo:
            self.limpar()
        elif self.pipe:
            self.pipe.to("cpu")
            self.folga()
        textos = self.ler_textos([frase, ""] if fino else [frase])
        if not self.pipe:
            passo("Carregando o modelo", 0.08)
            tr = Flux2Transformer2DModel.from_pretrained(self.pasta(repo) / "transformer", torch_dtype=self.tipo())
            vae = AutoencoderKLFlux2.from_pretrained(self.pasta(RAPIDO) / "vae", torch_dtype=self.tipo())
            self.pipe = Flux2KleinPipeline(scheduler=FlowMatchEulerDiscreteScheduler.from_pretrained(self.pasta(RAPIDO) / "scheduler"), vae=vae, text_encoder=None, tokenizer=None, transformer=tr, is_distilled=not fino)
            self.pipe.set_progress_bar_config(disable=True)
            self.qual = (repo, None)
        chave = treino["id"] if treino else None
        if self.qual[1] != chave:
            if self.qual[1]:
                self.pipe.unload_lora_weights()
            if treino:
                from safetensors.torch import load_file

                self.pipe.load_lora_weights(load_file(str(treino["arquivo"])))
            self.qual = (repo, chave)
        self.pipe.to(self.dev())
        w, h = p.get("tamanho") or TAMANHO[tipo]
        n, q, saidas = int(p.get("quantas", 1)), 28 if fino else 4, []
        pasta = self.dados / "criadas"
        pasta.mkdir(parents=True, exist_ok=True)
        for i in range(max(1, min(4, n))):
            semente = random.randrange(2**31)

            def conta(pipe, k, t, kw, i=i):
                conferir()
                passo(f"Desenhando {i + 1} de {n}", 0.12 + 0.86 * (i + (k + 1) / q) / n)
                return kw

            conferir()
            extra = {"negative_prompt_embeds": textos[1].to(self.dev())} if fino else {}
            im = self.pipe(prompt_embeds=textos[0].to(self.dev()), width=w, height=h, num_inference_steps=q, guidance_scale=4.0 if fino else 1.0, generator=torch.Generator("cpu").manual_seed(semente), callback_on_step_end=conta, **extra).images[0]
            f = pasta / f"{int(time.time() * 1000)}-{semente}.png"
            im.save(f)
            saidas.append(str(f))
        return {"imagens": saidas}

    # ------------------------------------------------------------ treinos guardados
    def ler_treino(self, id_):
        f = self.dados / "treinos" / f"{Path(str(id_)).name}.safetensors"
        if not f.exists():
            raise Aviso("Esse treino não está mais aqui. Escolha outro.")
        from safetensors import safe_open

        with safe_open(str(f), "pt") as s:
            info = json.loads((s.metadata() or {}).get("rpgzitos", "{}"))
        return {**info, "id": id_, "arquivo": f, "gatilho": info.get("gatilho", "")}

    def guardar_treino(self, pesos, info):
        import torch
        from safetensors.torch import save_file

        id_, pasta = f"t{int(time.time() * 1000)}", self.dados / "treinos"
        pasta.mkdir(parents=True, exist_ok=True)
        save_file({n: t.detach().to(torch.float16).cpu().contiguous() for n, t in pesos.items()}, str(pasta / f"{id_}.tmp"), metadata={"rpgzitos": json.dumps(info, ensure_ascii=False)})
        os.replace(pasta / f"{id_}.tmp", pasta / f"{id_}.safetensors")
        return id_

    # ------------------------------------------------------------ treinar
    def treinar(self, p, passo):
        if len(p["fotos"]) < 3:
            raise Aviso("Adicione mais imagens antes de treinar.")
        self.dev()
        self.baixar(RAPIDO, passo, "Baixando o modelo de imagem")
        self.baixar(BASE, passo, "Baixando o modelo de treino")
        self.limpar()
        import torch

        lado = p.get("lado") or LADO[p["ritmo"]]
        while True:
            try:
                return self._treinar(p, passo, lado)
            except torch.cuda.OutOfMemoryError:
                lado = int(lado * 0.75) // 64 * 64
            # fora do except, para o erro não segurar a memória
            self.folga()
            if lado < 448:
                raise Aviso("Faltou memória na placa de vídeo. Feche jogos e outros programas e tente de novo.")

    def _treinar(self, p, passo, lado):
        import numpy as np
        import torch
        from diffusers import AutoencoderKLFlux2, Flux2KleinPipeline, Flux2Transformer2DModel
        from peft import LoraConfig
        from peft.utils import get_peft_model_state_dict
        from PIL import Image, ImageOps

        dev, dt = self.dev(), self.tipo()
        passo("Preparando as imagens", 0.01)
        gatilho = "estilo rpgz" + "".join(random.choices("bcdfghjklmnpqrstvwxz", k=4))
        vae = AutoencoderKLFlux2.from_pretrained(self.pasta(RAPIDO) / "vae", torch_dtype=torch.float32).to(dev)
        media = vae.bn.running_mean.view(1, -1, 1, 1).to(dev)
        desvio = torch.sqrt(vae.bn.running_var.view(1, -1, 1, 1) + vae.config.batch_norm_eps).to(dev)
        passo_px = 2 ** (len(vae.config.block_out_channels) - 1) * 2
        latentes, legendas = [], []
        with torch.no_grad():
            for i, f in enumerate(p["fotos"]):
                conferir()
                im = ImageOps.exif_transpose(Image.open(f["arquivo"]))
                if im.mode in ("RGBA", "LA", "P"):
                    im = im.convert("RGBA")
                    im = Image.alpha_composite(Image.new("RGBA", im.size, (24, 24, 26, 255)), im)
                im = im.convert("RGB")
                # mesma área para todas, com a proporção de cada uma: nada é cortado além do arredondamento
                razao = max(0.5, min(2.0, im.width / im.height))
                w = max(passo_px, round(lado * math.sqrt(razao) / passo_px) * passo_px)
                h = max(passo_px, round(lado / math.sqrt(razao) / passo_px) * passo_px)
                im = ImageOps.fit(im, (w, h), Image.LANCZOS)
                versoes = []
                for x in (im, ImageOps.mirror(im)):
                    t = torch.from_numpy(np.asarray(x).copy()).permute(2, 0, 1)[None].float().to(dev) / 127.5 - 1
                    z = Flux2KleinPipeline._patchify_latents(vae.encode(t).latent_dist.mode())
                    versoes.append(((z - media) / desvio).cpu())
                latentes.append(versoes)
                legendas.append(f"{gatilho}. {f.get('legenda', '').strip()}".strip())
                passo("Preparando as imagens", 0.01 + 0.03 * (i + 1) / len(p["fotos"]))
        del vae
        self.folga()
        textos = self.ler_textos(legendas + [""])
        passo("Carregando o modelo", 0.06)
        tr = Flux2Transformer2DModel.from_pretrained(self.pasta(BASE) / "transformer", torch_dtype=dt).to(dev)
        tr.requires_grad_(False)
        tr.enable_gradient_checkpointing()
        alvo = ["to_k", "to_q", "to_v", "to_out.0", "to_qkv_mlp_proj"] + [f"single_transformer_blocks.{i}.attn.to_out" for i in range(len(tr.single_transformer_blocks))]
        tr.add_adapter(LoraConfig(r=16, lora_alpha=16, init_lora_weights="gaussian", target_modules=alvo))
        treinaveis = [x for x in tr.parameters() if x.requires_grad]
        for x in treinaveis:
            x.data = x.data.float()
        total = p.get("passos") or PASSOS[p["ritmo"]]
        otim = torch.optim.AdamW(treinaveis, lr=1e-4, weight_decay=1e-4, eps=1e-8)
        aquece = max(1, total // 20)
        ritmo = torch.optim.lr_scheduler.LambdaLR(otim, lambda k: min(1.0, (k + 1) / aquece) * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * k / total))))
        tr.train()
        ordem, t0, feito, perdas = [], time.time(), 0, []
        interrompido = False
        for k in range(total):
            if parar.is_set():
                interrompido = True
                break
            if not ordem:
                ordem = random.sample(range(len(latentes)), len(latentes))
            i = ordem.pop()
            x = random.choice(latentes[i]).to(dev)
            e = (textos[-1] if random.random() < 0.05 else textos[i]).to(dev)
            ruido = torch.randn_like(x)
            # sorteio com mais peso no meio do caminho entre ruído e imagem, deslocado para o começo, onde o estilo se decide
            s = torch.sigmoid(torch.randn(1, device=dev) + 0.4).view(1, 1, 1, 1)
            entrada = (1 - s) * x + s * ruido
            ids = Flux2KleinPipeline._prepare_latent_ids(entrada).to(dev)
            with torch.autocast(dev, dtype=torch.bfloat16, enabled=dev == "cuda"):
                previsto = tr(hidden_states=Flux2KleinPipeline._pack_latents(entrada).to(dt), timestep=s.view(1).to(dt), guidance=None, encoder_hidden_states=e.to(dt), txt_ids=Flux2KleinPipeline._prepare_text_ids(e).to(dev), img_ids=ids, return_dict=False)[0]
            previsto = Flux2KleinPipeline._unpack_latents_with_ids(previsto, ids)
            perda = ((previsto.float() - (ruido - x).float()) ** 2).mean()
            if not torch.isfinite(perda):
                raise Aviso("O treino se perdeu no caminho. Tente de novo; se repetir, tire imagens com defeito.")
            perda.backward()
            torch.nn.utils.clip_grad_norm_(treinaveis, 1.0)
            otim.step()
            ritmo.step()
            otim.zero_grad(set_to_none=True)
            feito = k + 1
            perdas.append(perda.item())
            if feito == 3:
                t0 = time.time()  # os primeiros passos são mais lentos e atrapalham a conta do tempo
            if feito % 5 == 0 or feito == total:
                falta = (time.time() - t0) / max(1, feito - 3) * (total - feito) if feito > 9 else None
                resta = "" if falta is None else f", falta{'m' if falta >= 90 else ''} cerca de {max(1, round(falta / 60))} min" if falta < 5400 else f", faltam cerca de {falta / 3600:.1f} h".replace(".", ",")
                passo(f"Aprendendo o estilo: passo {feito} de {total}{resta}", 0.08 + 0.9 * feito / total)
        if interrompido and feito < PASSOS_AO_PARAR:
            del tr, otim
            self.folga()
            raise Parado()
        passo("Guardando o treino", 0.99)
        info = {"nome": p["nome"][:60], "tipo": p["tipo"], "gatilho": gatilho, "imagens": len(p["fotos"]), "passos": feito, "lado": lado, "criado": int(time.time() * 1000), "modelo": "FLUX.2-klein-4B"}
        id_ = self.guardar_treino({f"transformer.{n}": t for n, t in get_peft_model_state_dict(tr).items()}, info)
        del tr, otim, treinaveis
        self.folga()
        return {"id": id_, **info, "perda": sum(perdas[-50:]) / len(perdas[-50:])}


def main():
    motor, fila = Motor(sys.argv[1], os.environ.get("STUDIO_DISPOSITIVO")), queue.Queue()

    def ouvir():
        for linha in entrada:
            try:
                p = json.loads(linha)
            except ValueError:
                continue
            if p.get("acao") == "parar":
                parar.set()
            else:
                fila.put(p)
        parar.set()
        fila.put(None)  # o aplicativo fechou

    threading.Thread(target=ouvir, daemon=True).start()
    dizer(pronto=True)
    while (p := fila.get()) is not None:
        parar.clear()
        passo = lambda t, v, i=p["id"]: dizer(id=i, passo=t, v=round(v, 4))
        try:
            if p["acao"] not in ("estado", "gerar", "treinar", "criar_musica", "treinar_musica"):
                raise Aviso("Pedido desconhecido.")
            dizer(id=p["id"], ok=getattr(motor, p["acao"])(p, passo))
        except Parado as e:
            if not e.sair:
                motor.limpar()
            dizer(id=p["id"], parado=True)
            if e.sair:
                os._exit(0)
        except Aviso as e:
            dizer(id=p["id"], erro=str(e))
        except Exception as e:
            traceback.print_exc()
            motor.limpar()
            falta = "out of memory" in str(e).lower()
            dizer(id=p["id"], erro="Faltou memória na placa de vídeo. Feche jogos e outros programas e tente de novo." if falta else f"A IA parou com um erro: {str(e).splitlines()[0][:200] if str(e) else type(e).__name__}")


if __name__ == "__main__":
    main()
