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
import re
import sys
import threading
import time
import traceback
from pathlib import Path

RAPIDO = "black-forest-labs/FLUX.2-klein-4B"
BASE = "black-forest-labs/FLUX.2-klein-base-4B"
RECORTE = "onnx-community/BiRefNet_lite-ONNX"  # separa a figura do fundo; licença MIT
PASTAS = ["transformer/*", "text_encoder/*", "tokenizer/*", "vae/*", "scheduler/*", "model_index.json"]
TAMANHO = {"npc": (768, 1536), "busto": (896, 896), "criatura": (1024, 1024), "item": (1024, 1024), "fundo": (1344, 768), "mapa": (1344, 896), "momento": (1344, 768)}
QUADRO = {
    # personagem: o corpo inteiro vira o token, e o busto, feito a partir dele, vira a imagem da ficha. O fundo liso é para recortar
    "npc": "Um único personagem de RPG de corpo inteiro, da cabeça aos pés, em pé, com o corpo virado de leve para o lado, braços soltos, olhar sério para fora da imagem, fundo branco liso.",
    "busto": "Close do rosto e dos ombros, com o rosto grande e nítido no alto da imagem, os ombros cortados pelas bordas, olhar sério para fora da imagem, fundo branco liso.",
    "criatura": "Uma única criatura de RPG de terror, com o corpo exatamente como descrito, inteira no quadro, com espaço em volta, fundo liso cinza-escuro, sem moldura, sem texto.",
    "item": "Um único objeto de RPG, centralizado, inteiro no quadro, fundo simples e escuro.",
    "fundo": "Cenário de RPG visto de frente, na altura dos olhos, em plano aberto, sem pessoas em destaque, a arte ocupa a imagem inteira, de borda a borda, sem texto.",
    "momento": "Cena de RPG em plano aberto, com os personagens dentro do lugar, a arte ocupa a imagem inteira, de borda a borda, sem texto.",
    # nomear o que não pode sair (margem branca, perspectiva) atrai justamente isso
    "mapa": "Mapa de RPG de mesa visto de cima, como uma planta baixa pintada: só o piso e o topo das coisas. Móveis, objetos e entulho aparecem como formas planas vistas pelo topo. Paredes em faixas pretas grossas e retas. O piso preenche a imagem de borda a borda. Sem pessoas, sem grade, sem texto.",
}
CLIMA = {
    "sangue": "Luz vermelha, sombras densas, tensão e violência.", "morte": "Tons cinza esverdeados, poeira, decadência e lodo preto.",
    "conhecimento": "Luz dourada, símbolos antigos, velas e mistério.", "energia": "Luz roxa e azul elétrica, faíscas e distorções.",
    "medo": "Quase sem luz, névoa branca, vazio e silêncio.",
    "transmissao": "Luz verde fria e amarelo pálido, chiado e interferência.", "intencao": "Luz vermelha e laranja, sombras duras, traços vermelhos rabiscados no ar.",
    "assombracao": "Luz azul ciano sobre preto, fumaça azul fantasmagórica, cinza no ar.", "contemplacao": "Tons marrons e pretos, luz fraca e quente, tinta marrom escorrendo.",
    "realidade": "Luz natural ou de lâmpada comum, cores sóbrias, clima de filme policial, algo fora do lugar.",
    # Assimilação: os quatro tipos do livro e o mundo sem mutação
    "evolutiva": "Luz quente de fim de tarde, vermelho e marrom escuro, força e movimento.", "adaptativa": "Sombras verde-azuladas cortadas por luz avermelhada, estranheza e curiosidade.",
    "inoportuna": "Luz fria e azulada, sombras quase pretas, desconforto e melancolia.", "singular": "Céu roxo e rosado, luz difusa, natureza imensa e bela.",
    "humana": "Luz do dia, céu aberto creme e verde-água, cores terrosas, esperança no meio da ruína.",
}
# do que o elemento é feito: entra nos lugares, nas criaturas e nos itens paranormais, não nos retratos
LUGAR = {
    "sangue": "Metal enferrujado e poças de um líquido vermelho e grosso.", "morte": "Lodo preto nas frestas, madeira apodrecida e marcas em espiral.",
    "conhecimento": "Inscrições de símbolos desconhecidos nas paredes, papéis e ouro velho.", "energia": "Uma chama líquida roxa e azul e faíscas no ar.",
    "medo": "Névoa rente ao chão e o ar distorcido como vidro torto.", "transmissao": "Cabos grossos pelas paredes, telas com chiado verde e ácido verde brilhante no chão.",
    "intencao": "Rasgos vermelhos no ar como rabiscos e pequenos glifos vermelhos nas paredes.", "assombracao": "Cinza de vulcão no chão, fumaça azul rasteira e raios azuis ao longe.",
    "contemplacao": "Tinta marrom viscosa escorrendo das paredes, que parecem derreter.",
    "realidade": "Lugar comum e vivido, com objetos do dia a dia e sinais discretos de abandono.",
}
LUGAR |= {
    "evolutiva": "Raízes e folhas de um vermelho vivo crescendo por cima das construções.", "adaptativa": "Galhos azuis como coral saindo das paredes, musgo e cogumelos largos.",
    "inoportuna": "Cristais e crostas minerais azuladas tomando o chão e as paredes.", "singular": "Flores roxas e azuis enormes por toda parte e árvores que mudaram de forma.",
    "humana": "Trepadeiras nas paredes, remendos de madeira e lona, coisas antigas com uso novo.",
}
LUGAR_D2T = {"energia": "Uma chama líquida roxa e azul e pequenos raios no ar.", "transmissao": "Raízes grossas pelas paredes, símbolos verdes brilhantes e ácido verde no chão."}
# item paranormal: o que o elemento deixa em um objeto. O item normal vem sem elemento
OBJETO = {
    "sangue": "Ferrugem, manchas de um líquido vermelho e grosso e veias finas na superfície.", "morte": "Rachado e envelhecido, com cinzas, lodo preto escorrendo e marcas em espiral.",
    "conhecimento": "Símbolos desconhecidos gravados, detalhes de ouro velho e um leve brilho dourado.", "energia": "Partes derretidas, chama líquida roxa e azul e faíscas em volta.",
    "medo": "Pálido, com névoa branca em volta e um pedaço transparente que entorta o que está atrás.", "transmissao": "Veias verdes brilhantes e gotas de ácido verde.",
    "intencao": "Rabiscos vermelhos no ar em volta, pequenos símbolos vermelhos e pontas de metal dourado.", "assombracao": "Fumaça azul em volta, cinza fina e um brilho azul ciano.",
    "contemplacao": "Tinta marrom quase preta escorrendo e corroendo as bordas.", "realidade": "Um objeto comum com um único detalhe errado.",
    "evolutiva": "Partes orgânicas vermelhas, fibras como músculo e raízes finas crescendo no material.", "adaptativa": "Pedaços de coral azul, escamas e folhas crescendo no material.",
    "inoportuna": "Crostas de cristal azulado e mineral cinzento tomando metade da peça.", "singular": "Pequenas flores roxas e musgo crescendo na peça.", "humana": "Feito à mão com sucata, corda e fita.",
}
# só matéria e cor: a forma vem da descrição (com "quase humana" aqui, toda criatura virava gente)
CORPO = {
    "sangue": "Carne exposta em vermelho escuro, tendões à mostra, pele rasgada e garras.", "morte": "Seco e escuro, ossos à mostra, cinzas e lodo preto escorrendo.",
    "conhecimento": "Símbolos gravados no corpo, ouro velho e brilho dourado nos olhos.", "energia": "Chama líquida roxa e azul e faíscas.",
    "medo": "Pálida, com o contorno que se desfaz em névoa.", "transmissao": "Pele cinzenta, veias verdes brilhantes e ácido verde escorrendo.",
    "intencao": "Contorno de rabiscos vermelhos como um desenho inacabado e espinhos de metal dourado.", "assombracao": "Azul e translúcida, envolta em fumaça azul e cinzas.",
    "contemplacao": "Derretendo em tinta marrom quase preta, com veias saltadas.",
    "realidade": "Quase igual a algo comum, com um único detalhe errado e perturbador.",
    # no Assimilação a criatura é um bicho de verdade que mudou, não um monstro de terror
    "evolutiva": "Corpo refeito pela mutação: músculos fortes, couro avermelhado, membros, olhos, chifres ou espinhos a mais.", "adaptativa": "Corpo refeito pela mutação: partes de outro bicho encaixadas no corpo, guelras, tentáculos ou carapaça, com detalhes azuis como coral.",
    "inoportuna": "Corpo torto refeito pela mutação: crostas minerais azuladas, cristais grandes furando a pele e partes inteiras viradas em pedra.", "singular": "Corpo refeito pela mutação: partes viradas em madeira, raiz e casca de árvore, com flores roxas crescendo.",
    "humana": "Roupas remendadas e equipamento de sucata.",
}
# sem treino, todas as artes de uma missão precisam parecer do mesmo livro
ESTILO = {
    "op": "Pintura digital realista e detalhada, estilo de livro de RPG de terror, luz dramática.",
    "d2t": "Pintura digital realista e detalhada, estilo de livro de RPG de fantasia medieval sombria, com roupas, objetos e construções medievais, luz dramática.",
    "assim": "Pintura digital com cara de guache, em manchas de tinta grandes e angulosas, sem contorno, sombras largas em marrom escuro.",
}
# o que troca no enquadramento e a frase que situa o mundo quando o estilo é escolhido pela pessoa
MUNDO = {
    "d2t": ("RPG de fantasia medieval", "Mundo de fantasia medieval."),
    "assim": ("RPG de sobrevivência", "Mundo pós-apocalíptico no Brasil, onde a natureza tomou as cidades de volta."),
}
# quando a pessoa parte de uma imagem pronta que não é de gente
MESMO = {
    "criatura": "A mesma criatura {}, com o mesmo número de patas e de cabeças, o mesmo corpo, as mesmas cores e os mesmos detalhes.",
    "item": "O mesmo objeto {}, com a mesma forma, os mesmos materiais e os mesmos detalhes.",
    "fundo": "O mesmo lugar {}, com a mesma arquitetura e os mesmos objetos nos mesmos lugares.",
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
        self.leitor = None  # o leitor de textos, guardado na memória do computador entre um pedido e outro
        self.textos = {}  # descrições já lidas: repetir um pedido não liga o leitor de novo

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

    def animar(self, p, passo):
        from motor_video import Video

        return Video(self).animar(p, passo)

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

    # com menos de 15 GB, os modelos inteiros mais o que eles calculam não cabem na placa
    def leve(self):
        if self.dispositivo:
            return os.environ.get("STUDIO_LEVE") == "1"
        return self.placa()["gb"] < 15

    def na_placa(self, modelo):
        if not self.leve():
            return modelo.to(self.dev())
        from leve import aliviar

        return aliviar(modelo, self.dev())

    def pasta(self, repo):
        return self.modelos / repo.split("/")[-1]

    def tem(self, repo):
        return (self.pasta(repo) / "completo").exists()

    def estado(self, p, passo):
        return {"placa": self.placa(), "rapido": self.tem(RAPIDO), "base": self.tem(BASE), "leve": bool(self.placa()) and self.leve()}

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
        self.pipe = self.qual = self.leitor = None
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

    # o texto passa pela placa sozinho e sai antes de o desenhista entrar: os dois juntos não cabem
    def ler_textos(self, textos):
        novos = [t for t in dict.fromkeys(textos) if t not in self.textos]
        if novos:
            if self.pipe:
                self.pipe.to("cpu")
                self.folga()
            lidos = dict(zip(novos, self._ler_textos(novos)))
            self.textos = {**dict(list(self.textos.items())[-40:]), **{t: self.textos[t] for t in textos if t in self.textos}, **lidos}
        return [self.textos[t] for t in textos]

    def abrir_leitor(self, p):
        from transformers import AutoConfig, Qwen3ForCausalLM

        if self.leitor:
            te, self.leitor = self.leitor, None
            return te.to(self.dev())
        # o desenhista só usa o que sai até a camada 27: as seguintes nem são carregadas
        c = AutoConfig.from_pretrained(p / "text_encoder")
        c.num_hidden_layers = min(c.num_hidden_layers, max(self.camadas) + 1)
        if getattr(c, "layer_types", None):
            c.layer_types = c.layer_types[: c.num_hidden_layers]
        return self.na_placa(Qwen3ForCausalLM.from_pretrained(p / "text_encoder", config=c, dtype=self.tipo()))

    def _ler_textos(self, textos):
        import torch
        from diffusers import Flux2KleinPipeline
        from transformers import AutoTokenizer

        p = self.pasta(RAPIDO)
        te = self.abrir_leitor(p)
        fichas = AutoTokenizer.from_pretrained(p / "tokenizer")
        pipe = Flux2KleinPipeline(scheduler=None, vae=None, transformer=None, text_encoder=te, tokenizer=fichas)
        out = []
        with torch.no_grad():
            for t in textos:
                conferir()
                # o que passa do limite é cortado sem aviso, e a descrição vem depois do estilo; as 20 a mais são do formato de conversa
                tamanho = 256 if len(fichas(t)["input_ids"]) + 20 <= 256 else 512
                e, _ = pipe.encode_prompt(prompt=t, device=self.dev(), max_sequence_length=tamanho, text_encoder_out_layers=self.camadas)
                out.append(e.cpu())
        import psutil

        if psutil.virtual_memory().available > 12 * 1024**3:
            self.leitor = te.to("cpu")
        del te, pipe
        self.folga()
        return out

    # ------------------------------------------------------------ gerar
    def frase(self, q, treino):
        # as últimas referências podem ser só exemplos do estilo; as primeiras mostram o que deve se repetir
        refs, exemplos, sis = q.get("referencias") or [], int(q.get("exemplos") or 0), q.get("sis") if q.get("sis") in ESTILO else "op"
        repete, tipo = len(refs) - exemplos, q["tipo"]
        quadro = QUADRO[tipo].replace("RPG de terror", MUNDO[sis][0]) if sis in MUNDO else QUADRO[tipo]
        if "fundo" in (q.get("estilo") or "").lower() and not isinstance(q.get("cenario"), str):  # o estilo da pessoa já diz como é o fundo
            quadro = quadro.replace(", fundo liso cinza-escuro", "").replace(", fundo simples e escuro", "").replace(", fundo branco liso", "")
        # criatura com fundo: "cenario" diz onde ela está; vazio, o lugar sai do elemento
        cena = tipo == "criatura" and isinstance(q.get("cenario"), str)
        if cena:
            quadro = quadro.replace(", com espaço em volta", ", dentro de um cenário pintado com o mesmo cuidado").replace(", fundo liso cinza-escuro", ", a arte ocupa a imagem inteira, de borda a borda")
        qual = "da primeira imagem" if exemplos else "da imagem de referência"
        rosto = ""
        if repete and tipo == "mapa":  # a referência é a planta desenhada: as paredes marcadas na mesa precisam cair em cima do desenho
            rosto = f"Repinte a planta {qual}{'' if q.get('estilo') else ' com acabamento realista'}. Mantenha exatamente o mesmo enquadramento visto de cima e, no mesmo lugar e tamanho, todas as paredes, portas, salas{' e caminhos. Troque os móveis e o piso pelos da descrição, sempre vistos pelo topo' if q.get('guia') else ', caminhos e móveis'}."
        elif repete and tipo in MESMO:
            rosto = MESMO[tipo].format(qual)
        elif repete and q.get("bicho"):  # na cena da animação, a última referência que se repete é a criatura
            pessoa, bicho = ("da primeira imagem", "da segunda imagem") if repete > 1 else (None, qual)
            rosto = (f"A mesma pessoa {pessoa}, com exatamente o mesmo rosto, cabelo, idade e tom de pele e a mesma roupa. " if pessoa else "") + f"A mesma criatura {bicho}, com o mesmo corpo, as mesmas cores e os mesmos detalhes, inteira dentro da cena."
        elif repete:
            rosto = f"A mesma pessoa {qual}, com exatamente o mesmo rosto, cabelo, idade e tom de pele{' e a mesma roupa' if tipo == 'busto' else ''}." if repete == 1 else f"As mesmas pessoas das {'duas primeiras imagens' if exemplos else 'imagens de referência'}, cada uma com exatamente o mesmo rosto, cabelo, idade e tom de pele."
        if exemplos:
            rosto += f" {'As últimas imagens servem' if repete and exemplos > 1 else 'A última imagem serve' if repete else 'As imagens de referência servem' if exemplos > 1 else 'A imagem de referência serve'} só como exemplo da técnica: mesmo traço, mesma pintura, mesmas sombras. Não copie o que está desenhado ali, nem a pose. Desenhe o que está descrito a seguir."
        # um estilo que pede fundo liso não pode apagar o cenário
        if cena and q.get("estilo"):
            q = {**q, "estilo": re.sub(r",?\s*(isolad[ao]s?\s+)?\b(sobre|em|com|no|num)?\s*(um\s+)?fundo\s+(branco|liso|simples|preto|cinza|neutro|transparente|escuro|claro)[^,.;:]*", "", q["estilo"], flags=re.I)}
        # a roupa e as cores do busto são as da imagem: as que o estilo sugere fariam a pessoa trocar de roupa entre o token e a ficha
        if tipo == "busto" and repete and q.get("estilo"):
            q = {**q, "estilo": re.sub(r", base de [^.]*", ", com as mesmas cores da imagem de referência, também na roupa", re.sub(r"\s*\bRoupas?\b[^.]*\.", "", q["estilo"]))}
        estilo = [q["estilo"].strip()] if q.get("estilo") else [] if treino or exemplos else [ESTILO[sis]]
        if sis in MUNDO and (sis != "d2t" or estilo != [ESTILO[sis]]):
            estilo.append(MUNDO[sis][1])
        el, marca = q.get("elemento"), ""
        if q["tipo"] in ("fundo", "momento", "mapa"):
            marca = (LUGAR_D2T.get(el) if sis == "d2t" else None) or LUGAR.get(el, "")
        elif tipo == "item":
            marca = OBJETO.get(el, "")
        elif q["tipo"] == "criatura" and not repete:  # com a imagem na frente, falar de carne e garras só faz a IA trocar de corpo
            marca = CORPO.get(el, "")
        if cena:
            onde = q["cenario"].strip().rstrip(".")
            quadro += f" O cenário atrás dela: {onde}." if onde else f" O cenário atrás dela: {LUGAR.get(el) or 'um lugar abandonado, à noite.'}"
        # no busto, só a primeira frase: idade e feições se perdem sem ela, e a roupa inteira faz a IA voltar ao corpo inteiro
        texto = q["texto"].strip()
        if tipo == "busto" and repete:
            # no Assimilação vão junto a primeira peça de roupa, a da cintura para cima (o estilo puxa tudo para o oliva), e as mutações da cabeça
            tem = re.search(r"\. Tem ([^.]*)", texto) if sis == "assim" else None
            partes = re.split(r",\s*| e ", tem[1]) if tem else []
            partes = [x for n, x in enumerate(partes) if (n == 0 and re.match("uma? ", x)) or (n and re.search("cabeça|testa|rosto|olho|cabelo|pescoço|boca|bochecha|mandíbula|orelha|chifre|galhada|nuca", x))]
            texto = ", com ".join([texto.split(". ")[0], *([" e ".join(partes)] if partes else [])])
        texto = texto.rstrip(".") + "."
        # no monstro, a descrição vem antes: no fim, a IA cai sempre no mesmo corpo de homem forte
        meio = [texto, quadro] if tipo == "criatura" else [quadro, texto]
        return " ".join(x for x in [f"{treino['gatilho']}." if treino else "", *estilo, rosto.strip(), *meio, marca, "" if tipo in ("npc", "busto") else CLIMA.get(q.get("elemento"), "")] if x)

    def cabeca(self, im):
        """Do corpo inteiro sobre fundo liso, um quadrado com a cabeça e os ombros. Outra imagem volta como veio."""
        import numpy as np
        from PIL import Image

        cor = np.asarray(im, np.int16)
        figura = np.abs(cor - np.median(np.concatenate([cor[:8].reshape(-1, 3), cor[:, :8].reshape(-1, 3)]), 0)).max(2) > 40
        linhas, colunas = (np.flatnonzero(figura.mean(e) > 0.01) for e in (1, 0))
        if not len(linhas) or not len(colunas) or linhas[-1] - linhas[0] < 1.6 * (colunas[-1] - colunas[0]):
            return im
        topo, lado = linhas[0], (linhas[-1] - linhas[0]) * 0.27
        x = np.flatnonzero(figura[topo : topo + int(lado * 0.5)].any(0)).mean()
        y = max(0, topo - lado * 0.08)
        return im.crop((round(x - lado * 0.55), round(y), round(x + lado * 0.55), round(y + lado * 1.1))).resize((768, 768), Image.LANCZOS)

    def referencia(self, f, busto=False):
        from PIL import Image, ImageOps

        im = ImageOps.exif_transpose(Image.open(f))
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            im = Image.alpha_composite(Image.new("RGBA", im.size, (24, 24, 26, 255)), im)
        im = im.convert("RGB")
        if busto:
            im = self.cabeca(im)
        im.thumbnail((768, 768), Image.LANCZOS)  # maior que isso só gasta memória da placa
        return im

    # No Windows, o driver não avisa quando a memória da placa acaba: passa a usar a memória do computador, dezenas de vezes
    # mais lenta. Com um teto no que está livre de verdade, a falta vira erro, e a arte é refeita gastando menos.
    def teto(self, ligado=True):
        import torch

        if self.dev() != "cuda":
            return
        livre, total = torch.cuda.mem_get_info()
        torch.cuda.set_per_process_memory_fraction(max(0.1, min(1.0, (livre + torch.cuda.memory_reserved()) / total)) if ligado else 1.0)

    def revelar_em_partes(self, sim=True):
        vae = self.pipe.vae
        if sim:
            vae.enable_tiling()
            vae.tile_sample_min_size, vae.tile_latent_min_size = 512, 64
        else:
            vae.disable_tiling()

    def desenhar(self, **k):
        import torch

        semente = k.pop("semente")
        def uma():
            return self.pipe(generator=torch.Generator("cpu").manual_seed(semente), **k).images[0]

        for tentativa in (0, 1, 2):
            try:
                self.teto(tentativa < 2)
                return uma()
            except torch.cuda.OutOfMemoryError:
                if tentativa == 2:
                    raise
                print(f"memória da placa cheia, tentativa {tentativa + 1}", file=sys.stderr, flush=True)
            finally:
                self.teto(False)
            self.revelar_em_partes()
            self.folga()

    def uso(self, segundos, preparo):
        """Quanto a última arte demorou, e quanta memória da placa ela usou: vai para a tela e para o registro."""
        import torch

        u = {"placa": self.placa(), "segundos": round(segundos, 1), "preparo": round(preparo, 1)}
        if self.dev() == "cuda":
            livre, total = torch.cuda.mem_get_info()
            u |= {"pico": round(torch.cuda.max_memory_reserved() / 1024**3, 1), "livre": round(livre / 1024**3, 1), "torch": torch.__version__}
            torch.cuda.reset_peak_memory_stats()
        print("uso", json.dumps(u, ensure_ascii=False), file=sys.stderr, flush=True)
        return u

    # p é um pedido, ou traz vários em "lote": os textos são lidos de uma vez, e cada imagem é avisada assim que fica pronta.
    # As referências são arquivos ou {"de": chave} de uma imagem feita antes no mesmo lote.
    def gerar(self, p, passo):
        import torch
        from diffusers import AutoencoderKLFlux2, FlowMatchEulerDiscreteScheduler, Flux2KleinPipeline, Flux2Transformer2DModel

        self.dev()
        if self.som:
            self.som.limpar()
        lote = p.get("lote") or [p]
        fino = p.get("qualidade") == "caprichada"
        self.baixar(RAPIDO, passo, "Baixando o modelo de imagem")
        if fino:
            self.baixar(BASE, passo, "Baixando o modelo caprichado")
        repo = BASE if fino else RAPIDO
        treinos = [self.ler_treino(q["treino"]) if q.get("treino") else None for q in lote]
        passo("Lendo a descrição" if len(lote) == 1 else "Lendo as descrições", 0.02)
        if self.qual and self.qual[0] != repo:
            self.limpar()
        inicio = time.time()
        textos = self.ler_textos([self.frase(q, t) for q, t in zip(lote, treinos)] + ([""] if fino else []))
        if not self.pipe:
            passo("Carregando o modelo", 0.08)
            tr = Flux2Transformer2DModel.from_pretrained(self.pasta(repo) / "transformer", torch_dtype=self.tipo())
            tr = self.na_placa(tr)
            vae = AutoencoderKLFlux2.from_pretrained(self.pasta(RAPIDO) / "vae", torch_dtype=self.tipo())
            self.pipe = Flux2KleinPipeline(scheduler=FlowMatchEulerDiscreteScheduler.from_pretrained(self.pasta(RAPIDO) / "scheduler"), vae=vae, text_encoder=None, tokenizer=None, transformer=tr, is_distilled=not fino)
            self.pipe.set_progress_bar_config(disable=True)
            self.qual = (repo, None)
        self.pipe.to(self.dev())
        if self.dev() == "cuda":
            import torch

            self.folga()
            self.revelar_em_partes(torch.cuda.mem_get_info()[0] < 5 * 1024**3)
        preparo = time.time() - inicio
        pasta = self.dados / "criadas"
        pasta.mkdir(parents=True, exist_ok=True)
        quantas = [max(1, min(4, int(q.get("quantas", 1)))) for q in lote]
        total, q_passos, saidas, por_chave = sum(quantas), 28 if fino else 4, [], {}
        for k, q in enumerate(lote):
            treino = treinos[k]
            chave = treino["id"] if treino else None
            if self.qual[1] != chave:
                if self.qual[1]:
                    self.pipe.unload_lora_weights()
                if treino:
                    from safetensors.torch import load_file

                    self.pipe.load_lora_weights(load_file(str(treino["arquivo"])))
                self.qual = (repo, chave)
            w, h = q.get("tamanho") or p.get("tamanho") or TAMANHO[q["tipo"]]
            refs = [self.referencia(por_chave[f["de"]] if isinstance(f, dict) else f, q["tipo"] == "busto" and n == 0) for n, f in enumerate(q.get("referencias") or [])]
            for _ in range(quantas[k]):
                semente, i = random.randrange(2**31), len(saidas)

                def conta(pipe, n, t, kw, i=i):
                    conferir()
                    passo(f"Desenhando {i + 1} de {total}", 0.12 + 0.86 * (i + (n + 1) / q_passos) / total)
                    return kw

                conferir()
                comeco = time.time()
                extra = {"negative_prompt_embeds": textos[-1].to(self.dev())} if fino else {}
                im = self.desenhar(semente=semente, image=refs or None, prompt_embeds=textos[k].to(self.dev()), width=w, height=h, num_inference_steps=q_passos, guidance_scale=4.0 if fino else 1.0, callback_on_step_end=conta, **extra)
                f = pasta / f"{int(time.time() * 1000)}-{semente}.png"
                im.save(f)
                saidas.append(str(f))
                passo(f"Desenhando {i + 1} de {total}", 0.12 + 0.86 * (i + 1) / total, uso=self.uso(time.time() - comeco, preparo))
                if q.get("chave"):
                    por_chave[q["chave"]] = str(f)
                    passo(f"Desenhando {i + 1} de {total}", 0.12 + 0.86 * (i + 1) / total, feita={"chave": q["chave"], "arquivo": str(f)})
        return {"imagens": saidas}

    # ------------------------------------------------------------ recortar
    def recortar(self, p, passo):
        """Tira o fundo de cada arquivo e devolve PNGs com transparência. Roda no processador: leva poucos segundos e não disputa a placa."""
        import numpy as np
        import onnxruntime
        from PIL import Image, ImageOps

        self.baixar(RECORTE, passo, "Baixando o recortador", ["onnx/model.onnx", "config.json"])
        passo("Recortando", 0.02)
        modelo = onnxruntime.InferenceSession(str(self.pasta(RECORTE) / "onnx/model.onnx"), providers=["CPUExecutionProvider"])
        pasta, saidas = self.dados / "criadas", []
        pasta.mkdir(parents=True, exist_ok=True)
        media, desvio = np.array([0.485, 0.456, 0.406], np.float32), np.array([0.229, 0.224, 0.225], np.float32)
        for i, f in enumerate(p["arquivos"]):
            conferir()
            im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
            x = (np.asarray(im.resize((1024, 1024), Image.BILINEAR), np.float32) / 255 - media) / desvio
            m = modelo.run(None, {modelo.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[-1].reshape(1024, 1024)
            if m.min() < 0 or m.max() > 1:
                m = 1 / (1 + np.exp(-m))
            if (m > 0.5).mean() < 0.01:
                raise Aviso("Não encontrei uma figura para recortar nesta imagem. Use uma com a pessoa ou o objeto em destaque.")
            alfa = Image.fromarray((m * 255).astype("uint8")).resize(im.size, Image.BICUBIC)
            # num fundo liso, a beira da figura vem misturada com a cor dele e vira um contorno claro: aqui essa cor é descontada
            cor, a = np.asarray(im, np.float32), np.asarray(alfa, np.float32)[..., None] / 255
            fora = cor[a[..., 0] < 0.02]
            if len(fora) and fora.std(0).max() < 14:
                beira = (a > 0.02) & (a < 0.98)
                cor = np.where(beira, (cor - (1 - a) * np.median(fora, 0)) / np.maximum(a, 0.15), cor)
                im = Image.fromarray(cor.clip(0, 255).astype("uint8"))
            im.putalpha(alfa)
            g = pasta / f"{int(time.time() * 1000)}-{i}-recorte.png"
            im.save(g)
            saidas.append(str(g))
            passo(f"Recortando {i + 1} de {len(p['arquivos'])}", 0.05 + 0.95 * (i + 1) / len(p["arquivos"]))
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
                self.teto()  # um treino transbordado levaria dias: melhor diminuir as imagens
                return self._treinar(p, passo, lado)
            except torch.cuda.OutOfMemoryError:
                lado = int(lado * 0.75) // 64 * 64
            finally:
                self.teto(False)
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
        tr = Flux2Transformer2DModel.from_pretrained(self.pasta(BASE) / "transformer", torch_dtype=dt)
        tr = self.na_placa(tr)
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
        info = {"nome": p["nome"][:60], "sis": p.get("sis", ""), "tipo": p["tipo"], "gatilho": gatilho, "imagens": len(p["fotos"]), "passos": feito, "lado": lado, "criado": int(time.time() * 1000), "modelo": "FLUX.2-klein-4B"}
        id_ = self.guardar_treino({f"transformer.{n}": t for n, t in get_peft_model_state_dict(tr).items()}, info)
        del tr, otim, treinaveis
        self.folga()
        return {"id": id_, **info, "perda": sum(perdas[-50:]) / len(perdas[-50:])}


def main(motor, acoes):
    fila = queue.Queue()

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
        passo = lambda t, v, i=p["id"], **k: dizer(id=i, passo=t, v=round(v, 4), **k)
        try:
            if p["acao"] not in acoes:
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
    main(Motor(sys.argv[1], os.environ.get("STUDIO_DISPOSITIVO")), ("estado", "gerar", "recortar", "treinar", "criar_musica", "treinar_musica", "animar"))
