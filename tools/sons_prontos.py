# Monta renderer/sfx/prontos/ (os "Sons prontos" do soundboard) com gravações do FSD50K, que vêm do Freesound.
# Só aceita gravação em CC0 (domínio público): a licença de cada uma é conferida nos metadados do FSD50K.
# Uso: python3 tools/sons_prontos.py <pasta de trabalho>   (precisa de ffmpeg e numpy; baixa uns 200 MB na primeira vez)
import json, os, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np

TMP = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'renderer', 'sfx', 'prontos')
SRC = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/'
SR = 48000
A, E = 'Ambientes', 'Efeitos'
# id: (nome, grupo, duração máxima em segundos, gravações).
SONS = {
  'eletricidade': ('Eletricidade', A, 10, [341612]),
  'fogo': ('Fogo', A, 14, [400900]),
  'interferencia': ('Interferência', A, 10, [161347, 50700]),
  'relogio': ('Relógio', A, 14, [204003]),
  'sussurros': ('Sussurros', A, 14, [193808]),
  'vento': ('Vento', A, 14, [344887, 407012]),
  'vozes': ('Vozes ao longe', A, 14, [23640]),
  'corvos': ('Corvos', E, 8, [264449]),
  'impacto': ('Impacto', E, 5, [430977, 113747]),
  'papeis': ('Papéis', E, 5, [108449]),
  'passos': ('Passos', E, 8, [119132]),
  'porta-batendo': ('Porta batendo', E, 4, [330395, 217787]),
  'porta-rangendo': ('Porta rangendo', E, 6, [273466, 104096]),
  'sino': ('Sino', E, 12, [159166, 341866]),
  'trovao': ('Trovão', E, 12, [17059, 125634]),
}

def fetch(url, path):
  if not os.path.exists(path):
    data = urllib.request.urlopen(url, timeout=120).read()
    with open(path, 'wb') as f: f.write(data)
  return path

def load(k):
  raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(TMP, f'{k}.wav'), '-ac', '1', '-ar', str(SR), '-af', 'highpass=f=35', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
  x = np.frombuffer(raw, np.float32)
  # tira o silêncio das pontas
  h = SR // 50
  e = np.sqrt(np.array([(x[i:i + h] ** 2).mean() for i in range(0, len(x), h)]))
  on = np.where(e > e.max() * 0.025)[0]
  return x[max(0, (on[0] - 1) * h):(on[-1] + 4) * h].copy()

def fade(x, a, b):
  a, b = min(int(a * SR), len(x) // 3), min(int(b * SR), len(x) // 3)
  x[:a] *= np.linspace(0, 1, a)
  x[len(x) - b:] *= np.linspace(1, 0, b)
  return x

def render(take, group, top):
  x = load(take)
  n = int(top * SR)
  if len(x) > n: # ambiente: o trecho de volume mediano; efeito: o começo
    i = 0
    if group == A:
      w = sorted((float((x[j:j + n] ** 2).mean()), j) for j in range(0, len(x) - n, SR))
      i = w[len(w) // 2][1] if w else 0
    x = x[i:i + n].copy()
  x = fade(x, 0.3 if group == A else 0.008, 0.6 if group == A or len(x) >= top * SR else 0.05)
  rms = float(np.sqrt((x ** 2).mean()))
  return x * min(0.89 / abs(x).max(), 0.16 / rms if group == A else 99)

os.makedirs(TMP, exist_ok=True)
info = {}
for s in ('dev', 'eval'):
  with open(fetch(f'{SRC}metadata/{s}_clips_info_FSD50K.json', os.path.join(TMP, f'{s}.json'))) as f:
    info.update({int(k): {**v, 'set': s} for k, v in json.load(f).items()})
used = sorted({k for s in SONS.values() for k in s[3]})
for k in used:
  if 'publicdomain/zero' not in info[k]['license']: sys.exit(f'{k} não é CC0: {info[k]["license"]}')
with ThreadPoolExecutor(8) as ex: list(ex.map(lambda k: fetch(f'{SRC}clips/{info[k]["set"]}/{k}.wav', os.path.join(TMP, f'{k}.wav')), used))

os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
lista, credits = [], []
for id, (name, group, top, takes) in SONS.items():
  files = []
  for i, k in enumerate(takes, 1):
    f = f'{id}-{i}.ogg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '64k', os.path.join(OUT, f)], input=render(k, group, top).astype('<f4').tobytes(), check=True)
    files.append(f)
    credits.append(f'| {f} | {info[k]["title"].replace("|", "/")} | {info[k]["uploader"]} | https://freesound.org/s/{k}/ |')
  lista.append({'name': name, 'group': group, 'files': files})
with open(os.path.join(OUT, 'lista.json'), 'w') as f: json.dump(lista, f, ensure_ascii=False, indent=1); f.write('\n')
with open(os.path.join(OUT, 'CREDITOS.md'), 'w') as f:
  f.write('# Sons prontos\n\nGravações do Freesound, publicadas pelos autores em CC0 1.0 (domínio público) e reunidas no conjunto FSD50K\n(Fonseca et al., CC BY 4.0). Foram cortadas, niveladas e convertidas por `tools/sons_prontos.py`.\n\n| Arquivo | Gravação | Autor | Origem |\n|---|---|---|---|\n' + '\n'.join(credits) + '\n')
print(len(lista), 'sons,', sum(len(x['files']) for x in lista), 'gravações')
