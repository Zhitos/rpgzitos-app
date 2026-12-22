# Converte criaturas no formato do pacote "ameacas-cris" (ameacas.json + img/) para o homebrew do RPGzitos
# (renderer/rpg-op-homebrew.json) e copia as imagens para renderer/rpg-op/homebrew/.
# Só entram as criaturas que NÃO estão nos livros (rpg-op.json). Rodar de novo atualiza as que já existem.
# Uso: python3 tools/homebrew_import.py <pasta do pacote>
import html, json, os, re, sys, unicodedata
from PIL import Image
SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', 'renderer')
OUT = os.path.join(ROOT, 'rpg-op', 'homebrew')
os.makedirs(OUT, exist_ok=True)
HB_P = os.path.join(ROOT, 'rpg-op-homebrew.json')
def n(s): return re.sub(r'[^a-z0-9 ]', '', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')).strip()
ALIAS = {'carnical preto da morte', 'mascara do desespero', 'anarquico descontrolado', 'succuri', 'lider do culto'}
FONTES = {'comunidade': 'Comunidade', 'culto_da_criacao': 'Culto da Criação', 'toca_dos_monstros': 'Toca dos Monstros', 'marcas_fragmentadas': 'Marcas Fragmentadas', 'ordem_paranormal': 'Ordem Paranormal (extra)'}
ELS = {'sangue', 'morte', 'conhecimento', 'energia', 'medo', 'transmissao', 'intencao', 'assombracao', 'contemplacao'}
TAM = {'minusculo': 'Minúsculo', 'pequeno': 'Pequeno', 'medio': 'Médio', 'grande': 'Grande', 'enorme': 'Enorme', 'colossal': 'Colossal'}
DMG = {'balistico': 'Balístico', 'corte': 'Corte', 'impacto': 'Impacto', 'perfuracao': 'Perfuração', 'fogo': 'Fogo', 'eletricidade': 'Eletricidade', 'frio': 'Frio', 'quimico': 'Químico', 'mental': 'Mental', 'sangue': 'Sangue', 'morte': 'Morte', 'conhecimento': 'Conhecimento', 'energia': 'Energia', 'medo': 'Medo'}
def text(s):
  s = re.sub(r'<\s*br\s*/?>', '\n', s or '')
  s = re.sub(r'</p\s*>|</p<', '\n\n', s)
  s = re.sub(r'<li[^>]*>', '\n• ', s)
  s = re.sub(r'<[^>]+>', '', s)
  s = html.unescape(s)
  s = re.sub(r'[ \t]+', ' ', s)
  return re.sub(r'\n{3,}', '\n\n', s).strip()
def title(s):
  s = s.strip()
  if s.isupper(): s = s.capitalize()
  return s[:1].upper() + s[1:]
def dmgname(t): return DMG.get(n(t or '').replace(' ', ''), title(t or ''))
def pair(sk): return [int(sk.get('rollNumber') or 1), int(sk.get('rollBonus') or 0)]
def save(path, dst, box):
  im = Image.open(path)
  im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
  im.thumbnail(box)
  im.save(dst, 'WEBP', quality=80, method=6)

book = {n(m['n']) for m in json.load(open(os.path.join(ROOT, 'rpg-op.json')))['ameacas']}
src = json.load(open(os.path.join(SRC, 'ameacas.json')))
hb = json.load(open(HB_P)) if os.path.exists(HB_P) else {}
hb.setdefault('_sobre', 'Conteúdo homebrew (feito pela comunidade) para Ordem Paranormal. Cada item traz "fonte" e, quando houver, "autor". Formato descrito no README.')
hb.setdefault('fontes', {})
old = {n(m['n']): m for m in hb.get('ameacas', [])}
out = []
for x in src['ameacas']:
  k = n(x['nome'])
  if k in book or k in ALIAS: continue
  f, c = x['ficha'], x['card']
  slug = re.sub(r'[^a-z0-9]+', '-', k).strip('-')
  el = (f.get('element') or x.get('elemento') or '').lower()
  sk = f.get('skills', {})
  at = f.get('attributes', {})
  m = {
    'id': 'hw-' + slug[:30], 'n': x['nome'].strip(), 'el': el if el in ELS else '', 'vd': int(f.get('vd') or x.get('vd') or 10),
    'tipo': title(f.get('creatureType') or x.get('categoria') or 'Criatura'), 'tam': TAM.get(n(f.get('creatureSize') or ''), 'Médio'),
    'def': int(f.get('defense') or 10), 'pv': int(f.get('pvMax') or 10),
    'desl': f"{int(f.get('movement') or 9)}m" + ''.join(f", {a['title']} {a['value']}m" for a in f.get('altMovements', [])),
    'at': {'agi': at.get('dex', 1), 'for': at.get('str', 1), 'int': at.get('int', 1), 'pre': at.get('pre', 1), 'vig': at.get('con', 1)},
    'perc': pair(sk.get('perception', {})), 'ini': pair(sk.get('initiative', {})), 'fort': pair(sk.get('fortitude', {})), 'ref': pair(sk.get('reflex', {})), 'von': pair(sk.get('will', {})),
    'res': ', '.join(f"{dmgname(t)} {v}" for t, v in (f.get('resistencias') or {}).items() if v),
    'vul': ', '.join(dmgname(t) for t in f.get('vulnerabilidades') or []),
    'imu': ', '.join([dmgname(t) for t in f.get('imunidades') or []] + ([f['imunidadesAditional']] if isinstance(f.get('imunidadesAditional'), str) else [])),
    'atk': [], 'hab': [],
    'fonte': FONTES.get(x.get('aba'), title(x.get('aba') or 'Comunidade').replace('_', ' ')),
  }
  m['mach'] = m['pv'] // 2
  pp = f.get('presencaPerturbadora') or {}
  m['pp'] = [int(pp.get('dt') or 0), str(pp.get('dice') or '')]
  if pp.get('nex'): m['ppnex'] = int(pp['nex'])
  if f.get('perceptionType'): m['sent'] = f['perceptionType']
  if f.get('secondaryElements'): m['el2'] = [e for e in f['secondaryElements'] if e in ELS]
  m['per'] = [{'n': s['name'], 'a': pair(s)} for s in f.get('extraSkills', [])]
  for a in f.get('actions', []):
    for atk in a.get('attacks') or []:
      dm = atk.get('damage') or []
      m['atk'].append({'n': title(atk.get('name') or a.get('name') or 'Ataque') + (f" (x{atk['numberOfAttacks']})" if (atk.get('numberOfAttacks') or 1) > 1 else ''),
                       't': 'dist' if 'dist' in n(atk.get('range') or '') else 'cc', 'm': int(atk.get('criticalMult') or 2), 'cm': int(atk.get('criticalRange') or 20),
                       'a': [int(atk.get('rollNumber') or 1), int(atk.get('rollBonus') or 0)], 'd': ' + '.join(d.get('value', '') for d in dm if d.get('value')) or '1d6',
                       'tp': ' + '.join(dmgname(d.get('damageType')) for d in dm if d.get('damageType'))})
    if a.get('description') and not a.get('attacks'):
      m['hab'].append({'t': (a.get('type') or '').replace('padrão', 'padrão'), 'n': title(a.get('name') or ''), 'x': text(a['description'])})
  for p in f.get('powers', []):
    m['hab'].append({'t': '', 'n': title(p.get('name') or ''), 'x': text(p.get('description'))})
  m['x'] = text(f.get('description'))
  if f.get('enigmaDoMedo'): m['enig'] = text(f['enigmaDoMedo'])
  s = f.get('source') or {}
  if s.get('label'): m['autor'] = {'n': s['label'], **({'link': s['link']} if s.get('link', '').startswith('https://') else {}), **({'extra': s['extra']} if s.get('extra') else {})}
  bn = c.get('chaveBanner')
  if bn in ('diabo', 'deus', 'magistrada', 'anfitriao', 'degolificada') and bn != m['el']: m['bn'] = bn
  if c.get('imagemPerfil') and os.path.exists(os.path.join(SRC, c['imagemPerfil'].lstrip('/'))):
    save(os.path.join(SRC, c['imagemPerfil'].lstrip('/')), os.path.join(OUT, slug + '.webp'), (320, 320)); m['img'] = f'rpg-op/homebrew/{slug}.webp'
  if c.get('imagemCompleta') and os.path.exists(os.path.join(SRC, c['imagemCompleta'].lstrip('/'))):
    save(os.path.join(SRC, c['imagemCompleta'].lstrip('/')), os.path.join(OUT, slug + '-arte.webp'), (640, 760)); m['art'] = f'rpg-op/homebrew/{slug}-arte.webp'
  old.pop(k, None)
  hb['fontes'].setdefault(m['fonte'], {})
  out.append(m)
hb['ameacas'] = sorted(list(old.values()) + out, key=lambda m: n(m['n']))
for key in ('rituais', 'poderes', 'itens'): hb.setdefault(key, [])
json.dump(hb, open(HB_P, 'w'), ensure_ascii=False, indent=1)
print('ameaças homebrew:', len(hb['ameacas']), '· com imagem:', sum(1 for m in hb['ameacas'] if m.get('img')))
