"""Voz do RPGzitos Studio: cria uma voz a partir de uma descrição e fala com ela, na placa de vídeo, sem serviço pago.

Roda num Python separado (python-voz), porque a biblioteca pede outra versão do transformers. Conversa como o motor.py.

A voz é inventada: o VoiceDesign lê a descrição ("homem de 70 anos, voz rouca") e grava uma frase de amostra. As falas
seguintes repetem o timbre dessa amostra, para a pessoa ter sempre a mesma voz. Amostra vinda de fora não é aceita.
Modelos: Qwen3-TTS, licença Apache 2.0.
"""
import os
import sys
import types

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import motor as M  # noqa: E402

CRIA = "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"
REPETE = "Qwen/Qwen3-TTS-12Hz-0.6B-Base"
ARQUIVOS = ["*.json", "*.txt", "*.safetensors", "speech_tokenizer/*"]
PEDACO = 260  # letras por vez: textos longos perdem o ritmo


def carregar_biblioteca():
    # o leitor de voz antigo (25 Hz), que não usamos, pede estes três na abertura; o sox ainda pediria um programa à parte
    import importlib.machinery

    import transformers  # noqa: F401  (confere o que está instalado antes de os falsos entrarem)

    for nome in ("sox", "onnxruntime", "torchaudio", "torchaudio.compliance", "torchaudio.compliance.kaldi"):
        if nome not in sys.modules:
            sys.modules[nome] = types.ModuleType(nome)
            sys.modules[nome].__spec__ = importlib.machinery.ModuleSpec(nome, None)
    sys.modules["torchaudio"].compliance = sys.modules["torchaudio.compliance"]
    sys.modules["torchaudio.compliance"].kaldi = sys.modules["torchaudio.compliance.kaldi"]
    from qwen_tts import Qwen3TTSModel

    return Qwen3TTSModel


def pedacos(texto):
    """Divide em frases e junta até o limite, para respirar no lugar certo."""
    import re

    out = []
    for f in re.split(r"(?<=[.!?…])\s+", " ".join(texto.split())):
        while len(f) > PEDACO:
            k = max(f.rfind(", ", 0, PEDACO), f.rfind("; ", 0, PEDACO))
            k = k + 1 if k > 40 else f.rfind(" ", 0, PEDACO) if " " in f[:PEDACO] else PEDACO
            out.append(f[:k].strip())
            f = f[k:].strip()
        if out and len(out[-1]) + len(f) < PEDACO:
            out[-1] += " " + f
        elif f:
            out.append(f)
    return [x for x in out if x]


class Voz(M.Motor):
    def __init__(self, dados, dispositivo=None):
        super().__init__(dados, dispositivo)
        self.modelo = self.nome = None

    def limpar(self):
        self.modelo = self.nome = None
        self.folga()

    def abrir(self, repo, passo):
        if self.nome == repo:
            return self.modelo
        import torch

        self.dev()
        self.baixar(repo, passo, "Baixando a voz", ARQUIVOS)
        self.limpar()  # um de cada vez na placa
        passo("Carregando a voz", 0.02)
        self.modelo = carregar_biblioteca().from_pretrained(str(self.pasta(repo)), device_map=self.dev(), dtype=torch.bfloat16)
        self.nome = repo
        return self.modelo

    def gravar(self, onda, taxa, arquivo):
        import numpy as np
        import soundfile as sf

        onda = np.asarray(onda, dtype="float32")
        forte = np.flatnonzero(np.abs(onda) > 0.008)
        if len(forte):  # tira o silêncio das pontas e deixa todas as falas no mesmo volume
            onda = onda[max(0, forte[0] - taxa // 20) : forte[-1] + taxa // 5]
        onda = onda * min(8.0, 0.86 / max(1e-4, float(np.abs(onda).max())))
        sf.write(arquivo, onda, taxa, subtype="PCM_16")

    def teto(self, texto):
        # 12 quadros por segundo; a fala lenta chega a 9 letras por segundo. Sem teto, uma falha viraria minutos de ruído
        return min(2000, 60 + int(len(texto) / 7 * 12.5))

    def falar(self, p, passo):
        """vozes: {id: {instrucao, amostra, texto, nova, semente}}; falas: [{chave, voz, texto, arquivo}]. amostra é o arquivo da voz."""
        import numpy as np
        import torch

        vozes, falas = p["vozes"], p["falas"]
        novas = [v for v in vozes.values() if v.get("nova")]
        total, n = len(novas) + sum(len(pedacos(f["texto"])) for f in falas), 0
        if novas:
            m = self.abrir(CRIA, passo)
            for v in novas:
                M.conferir()
                passo("Criando a voz", 0.05 + 0.9 * n / total)
                torch.manual_seed(int(v.get("semente") or 0) % 2**31)
                w, taxa = m.generate_voice_design(text=v["texto"], instruct=v["instrucao"], language="Portuguese", max_new_tokens=self.teto(v["texto"]))
                self.gravar(w[0], taxa, v["amostra"])
                n += 1
        for i, v in vozes.items():
            if v.get("nova"):
                passo("Voz criada", 0.05 + 0.9 * n / total, feita={"chave": f"voz:{i}", "arquivo": v["amostra"]})
        if falas:
            m, prontas = self.abrir(REPETE, passo), {}
            for f in falas:
                v = vozes[f["voz"]]
                if f["voz"] not in prontas:
                    prontas[f["voz"]] = m.create_voice_clone_prompt(ref_audio=v["amostra"], ref_text=v["texto"])
                partes = []
                for x in pedacos(f["texto"]):
                    M.conferir()
                    passo("Gravando a fala", 0.05 + 0.9 * n / total)
                    torch.manual_seed(int(v.get("semente") or 0) % 2**31)
                    w, taxa = m.generate_voice_clone(text=x, language="Portuguese", voice_clone_prompt=prontas[f["voz"]], max_new_tokens=self.teto(x))
                    partes += [np.asarray(w[0], dtype="float32"), np.zeros(int(taxa * 0.35), dtype="float32")]
                    n += 1
                self.gravar(np.concatenate(partes[:-1]), taxa, f["arquivo"])
                passo("Fala pronta", 0.05 + 0.9 * n / total, feita={"chave": f["chave"], "arquivo": f["arquivo"]})
        return {"falas": len(falas)}


if __name__ == "__main__":
    M.main(Voz(sys.argv[1], os.environ.get("STUDIO_DISPOSITIVO")), ("estado", "falar"))
