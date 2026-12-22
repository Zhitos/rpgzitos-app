"""Prova o ambiente da voz do Studio (estudio/desktop/motor_voz.py) sem baixar os modelos: a biblioteca abre sem o programa sox
e sem torchaudio, e os textos longos são divididos nas frases. Uso: python tests/studio-voz.py (com os pacotes "voz" de versao.json)"""
import os
import sys
from pathlib import Path

resposta = os.fdopen(os.dup(1), "w", encoding="utf-8")  # o motor desvia a saída padrão
sys.path.insert(0, str(Path(__file__).parent.parent / "estudio/desktop"))
import motor_voz as V  # noqa: E402

classe = V.carregar_biblioteca()
assert all(hasattr(classe, n) for n in ("from_pretrained", "generate_voice_design", "generate_voice_clone", "create_voice_clone_prompt"))
texto = "Uma frase curta. " * 30 + "Outra, sem ponto, com vírgulas, " * 20 + "palavra" * 60
l = V.pedacos(texto)
assert all(0 < len(x) <= V.PEDACO for x in l) and "".join(l).replace(" ", "") == texto.replace(" ", ""), [len(x) for x in l]
assert V.pedacos("  ") == []
resposta.write("voz: tudo certo\n")
