# Junta às ameaças do rpg-op.json a imagem da criatura (perfil e arte) e o banner especial, a partir do pacote
# "ameacas-cris" (ameacas.json + img/). Copia as imagens para renderer/rpg-op/ameacas/.
# Uso: python3 tools/threats_art.py <pasta do pacote>
import json, os, re, sys, unicodedata
from PIL import Image
SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', 'renderer')
OUT = os.path.join(ROOT, 'rpg-op', 'ameacas')
os.makedirs(os.path.join(OUT, 'banner'), exist_ok=True)
def n(s): return re.sub(r'[^a-z0-9 ]', '', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')).strip()
ALIAS = {'carnical preto da morte': 'carnical preto', 'mascara do desespero': 'desespero', 'anarquico descontrolado': 'descontrolado', 'succuri': 'sucuri', 'lider do culto': 'lider de culto'}
src = json.load(open(os.path.join(SRC, 'ameacas.json')))
data_p = os.path.join(ROOT, 'rpg-op.json')
data = json.load(open(data_p))
ours = {n(m['n']): m for m in data['ameacas']}
# banners: os 5 dos elementos + realidade + os especiais (relíquias e Degolificada)
for key, b in src['banners'].items():
  im = Image.open(os.path.join(SRC, b['arquivo'].lstrip('/'))).convert('RGB')
  im.thumbnail((800, 324))
  im.save(os.path.join(OUT, 'banner', key + '.webp'), 'WEBP', quality=78)
def save(path, dst, box):
  im = Image.open(path)
  im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
  im.thumbnail(box)
  im.save(dst, 'WEBP', quality=80, method=6)
got = 0
for x in src['ameacas']:
  k = ALIAS.get(n(x['nome']), n(x['nome']))
  m = ours.get(k)
  if not m: continue
  c = x['card']
  slug = re.sub(r'[^a-z0-9]+', '-', k).strip('-')
  if c.get('imagemPerfil') and os.path.exists(os.path.join(SRC, c['imagemPerfil'].lstrip('/'))):
    save(os.path.join(SRC, c['imagemPerfil'].lstrip('/')), os.path.join(OUT, slug + '.webp'), (320, 320))
    m['img'] = f'rpg-op/ameacas/{slug}.webp'; got += 1
  if c.get('imagemCompleta') and os.path.exists(os.path.join(SRC, c['imagemCompleta'].lstrip('/'))):
    save(os.path.join(SRC, c['imagemCompleta'].lstrip('/')), os.path.join(OUT, slug + '-arte.webp'), (640, 760))
    m['art'] = f'rpg-op/ameacas/{slug}-arte.webp'
  if c.get('chaveBanner') in ('diabo', 'deus', 'magistrada', 'anfitriao', 'degolificada'): m['bn'] = c['chaveBanner']
  if x.get('categoria') == 'relíquia': m['rel'] = 1
json.dump(data, open(data_p, 'w'), ensure_ascii=False, separators=(',', ':'))
print('imagens:', got, 'banners:', len(src['banners']))
