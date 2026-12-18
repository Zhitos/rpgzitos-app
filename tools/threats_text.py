# Extrai dos PDFs (com fontes e posições) a descrição, as habilidades com texto e o Enigma de Medo de cada ameaça
# e grava em renderer/rpg-op.json (campos x, hab[].x, enig). Uso: python3 threats_text.py [--dry]
import json, re, sys, unicodedata
import pdfplumber
import os
ROOT = os.environ.get('OP_JSON') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'renderer', 'rpg-op.json')
BOOKS = {
  None: (os.environ.get('OP_PDF', 'ordem-paranormal-rpg-v1-3.pdf'), 185, 302, 10),
  'sh': (os.environ.get('SH_PDF', 'sobrevivendo-ao-horror-v1_2.pdf'), 125, 170, 0),  # no suplemento a página guardada é a do PDF
}
ACTS = ('PADRÃO', 'MOVIMENTO', 'REAÇÃO', 'LIVRE', 'COMPLETA', 'PASSIVA')
STATS = ('PRESENÇA PERTURBADORA', 'SENTIDOS', 'DEFESA', 'PONTOS DE VIDA', 'RESISTÊNCIAS', 'VULNERABILIDADES', 'IMUNIDADES', 'ATRIBUTOS', 'AÇÕES', 'DESLOCAMENTO', 'PERÍCIAS', 'PERCEPÇÃO', 'INICIATIVA', 'FORTITUDE', 'REFLEXOS', 'VONTADE', 'TESTE', 'AGI', 'FOR', 'INT', 'PRE', 'VIG', 'VD', 'CRIATURA', 'PESSOA', 'ANIMAL', 'NEX', 'DT', 'ENIGMA DE MEDO')
def norm(s): return ''.join(c for c in unicodedata.normalize('NFD', s.upper()) if unicodedata.category(c) != 'Mn').replace('’', "'").strip()
def low(s): return bool(re.search(r'[a-zà-ÿ]', s))
def black(f): return 'Black' in f or 'ExtraBlack' in f or 'Bold' in f
def skipfont(f): return 'BadAH' in f or 'abriele' in f or 'Helvetica' in f
def wtext(w):
  f = w['fontname']
  if 'd20' in f: return 'd20'
  if 'ings-Regular' in f or 'Dingbat' in f: return ''
  return w['text']

def page_lines(page):
  ws = [w for w in page.extract_words(extra_attrs=['size', 'fontname'], keep_blank_chars=False) if not skipfont(w['fontname'])]
  mid = page.width / 2 - 6
  cols = [[w for w in ws if w['x0'] < mid], [w for w in ws if w['x0'] >= mid]]
  out = []
  for col in cols:
    col.sort(key=lambda w: (w['top'], w['x0']))
    lines = []
    for w in col:
      if lines and abs(lines[-1][0]['top'] - w['top']) < 3: lines[-1].append(w)
      else: lines.append([w])
    for ln in lines:
      ln.sort(key=lambda w: w['x0'])
      parts = [(wtext(w), w) for w in ln]
      parts = [(t, w) for t, w in parts if t]
      if not parts: continue
      text = ' '.join(t for t, _ in parts)
      text = re.sub(r'(\d|^|\s)\s*d20\s*([+–-])\s*', lambda m: m.group(1) + 'd20' + ('+' if m.group(2) == '+' else '–'), text)
      text = re.sub(r'(\d) d20', r'\1d20', text)
      text = re.sub(r'\bd20\b(?=\s|$|,|\))', 'd20', text)
      size = max(w['size'] for _, w in parts)
      out.append({'t': text.strip(), 'size': size, 'black': [black(w['fontname']) for _, w in parts], 'words': [t for t, _ in parts], 'fonts': [w['fontname'] for _, w in parts]})
  return out

def join(lines):
  out = ''
  for l in lines:
    l = l.strip()
    if not l: continue
    if out.endswith('-') and l[:1].islower(): out = out[:-1] + l
    elif out: out += ' ' + l
    else: out = l
  return re.sub(r'\s+', ' ', out).strip()
def title_case(s):
  s = re.sub(r'\s+', ' ', s).strip().lower()
  small = {'de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'em', 'com'}
  w = s.split(' ')
  out = ' '.join(x if (i and x in small) else (x[:1].upper() + x[1:]) for i, x in enumerate(w))
  return re.sub(r'\((\w)', lambda m: '(' + m.group(1).upper(), out)

def stream(book):
  pdf, a, b, off = BOOKS[book]
  P = pdfplumber.open(pdf)
  L = []
  for pn in range(a, b + 1):
    for ln in page_lines(P.pages[pn - 1]):
      ln['pg'] = pn - off
      L.append(ln)
  return L

def is_stat(t):
  n = norm(t)
  return any(n == norm(s) or n.startswith(norm(s) + ' ') for s in STATS)

def parse(seg):
  desc, habs, enig = [], [], []
  cur = None  # ('desc'|'hab'|'enig', obj)
  para = []
  def flush_para():
    nonlocal para
    if para: desc.append(join(para)); para = []
  for ln in seg:
    t = ln['t']; sz = ln['size']
    first = ln['words'][0] if ln['words'] else ''
    allblack = all(ln['black'])
    # cabeçalho de ação: PADRÃO/MOVIMENTO/... + nome em negrito
    if first in ACTS and len(ln['words']) > 1 and any(ln['black'][1:]):
      flush_para()
      name = ' '.join(w for w, bl in zip(ln['words'][1:], ln['black'][1:]))
      if 'AGREDIR' in name: cur = ('skip', None); continue
      cur = ('hab', {'t': first.lower(), 'n': title_case(name), 'x': []}); habs.append(cur[1]); continue
    if norm(t) == 'ENIGMA DE MEDO':
      flush_para(); cur = ('enig', enig); continue
    # habilidade sem ação (passiva): nome em negrito sozinho na linha, ou nome em negrito seguido do texto
    if 7.8 <= sz < 9.6 and ln['black'][0] and not is_stat(t) and norm(ln['words'][0]) not in ('SANGUE', 'MORTE', 'CONHECIMENTO', 'ENERGIA', 'MEDO', 'CRIATURA', 'PESSOA', 'ANIMAL') and not re.search(r'(Corpo a corpo|Distância|distância)', t):
      nb = 0
      while nb < len(ln['words']) and ln['black'][nb]: nb += 1
      name = ' '.join(ln['words'][:nb])
      if len(name) >= 3 and not low(name) and not re.search(r'\d', name):
        flush_para()
        rest = ' '.join(ln['words'][nb:])
        cur = ('hab', {'t': '', 'n': title_case(name), 'x': [rest] if rest else []}); habs.append(cur[1]); continue
    # linha que parece de estatística ("DT 15 reduz…", "Vontade DT 30 evita)") mas continua uma frase cortada
    if cur and cur[0] in ('hab', 'enig') and re.search(r'[a-zà-ÿ]{2,}', t) and not allblack and not re.match(r'(DESLOCAMENTO|TESTE|PERÍCIAS|ATRIBUTOS)\b', t):
      prev = (cur[1]['x'] if cur[0] == 'hab' else enig)
      if prev and not re.search(r'[.!?…)”]$', prev[-1].strip()):
        prev.append(t); continue
    if is_stat(t) or (allblack and not low(t)):
      if cur and cur[0] != 'desc': cur = ('skip', None)
      continue
    if sz >= 9.6 and low(t):  # texto corrido da descrição
      if cur and cur[0] in ('hab', 'enig') and sz < 9.6: pass
      para.append(t); cur = ('desc', None); continue
    if cur and cur[0] == 'hab' and low(t): cur[1]['x'].append(t); continue
    if cur and cur[0] == 'enig' and low(t): enig.append(t); continue
    if para and not low(t): flush_para()
  flush_para()
  uniq = []
  for d in desc:
    if len(d) > 40 and not any(d in u for u in uniq): uniq = [u for u in uniq if u not in d] + [d]
  hs, seen = [], set()
  for h in habs:
    x = join(h['x'])
    if not x or norm(h['n']) in seen: continue
    seen.add(norm(h['n'])); hs.append(dict(h, x=x))
  return '\n\n'.join(uniq), hs, join(enig)

def tidy(x, name):
  # nome da criatura com letra estilizada no PDF ("EstrangEiro") e legendas de imagem coladas no fim do texto
  for w in name.split(' '):
    if len(w) > 3: x = re.sub(r'\b' + re.escape(w) + r'\b', lambda q: w if q.group(0)[1:] != q.group(0)[1:].lower() else q.group(0), x, flags=re.I)
  x = re.sub(r'\s+([,.;:)])', r'\1', x)
  x = re.sub(r'\(\s+', '(', x)
  while True:
    q = re.search(r'([.!?…)”])\s+((?:[A-ZÀ-Ý][\wÀ-ÿ-]*\s*){1,6})$', x)
    if not q or re.search(r'[a-zà-ÿ]{2,}\s+[a-zà-ÿ]', q.group(2)): break
    x = x[:q.start(2)].rstrip()
  return x

def run(dry):
  data = json.load(open(ROOT))
  rep = []
  for book in BOOKS:
    L = stream(book)
    ths = sorted([m for m in data['ameacas'] if m.get('src') == book], key=lambda m: m['pg'])
    names = {norm(m['n']): m for m in ths}
    # título: linhas grandes em maiúsculas (até 4 seguidas, sem números) que dão o nome de uma ameaça;
    # se não achar, aceita uma linha menor em maiúsculas com o nome exato
    def clean_big(t): return re.sub(r'\s+', ' ', re.sub(r'[\d|]', ' ', norm(t))).strip()
    big = [i for i, ln in enumerate(L) if ln['size'] >= 11.5 and not low(ln['t']) and clean_big(ln['t']) not in ('', 'VD')]
    marks = []
    for bi, i in enumerate(big):
      acc = ''; best = None
      for k in range(4):
        if bi + k >= len(big): break
        acc = (acc + ' ' + clean_big(L[big[bi + k]]['t'])).strip()
        m = names.get(acc)
        if m and abs(m['pg'] - L[i]['pg']) <= 3: best = m
        if not any(n.startswith(acc) for n in names): break
      # título em duas linhas na ordem trocada (ex.: "TOCANDIRAS" acima de "ENXAME DE")
      if not best and bi + 1 < len(big):
        m = names.get(clean_big(L[big[bi + 1]]['t']) + ' ' + clean_big(L[i]['t']))
        if m and abs(m['pg'] - L[i]['pg']) <= 3: best = m
      if best and not (marks and marks[-1][1] is best and marks[-1][0] >= i - 6): marks.append((i, best))
    got = {m['n'] for _, m in marks}
    for m in ths:
      if m['n'] in got: continue
      for i, ln in enumerate(L):
        if abs(ln['pg'] - m['pg']) <= 2 and not low(ln['t']) and clean_big(ln['t']) == norm(m['n']): marks.append((i, m)); break
      else:
        # sem título no texto (é imagem): começa na página da ficha
        i = next((i for i, ln in enumerate(L) if ln['pg'] == m['pg']), None)
        if i is not None: marks.append((i, m))
    marks.sort(key=lambda x: x[0])
    order = sorted(ths, key=lambda m: m['pg'])
    nextpg = {m['n']: (order[k + 1]['pg'] if k + 1 < len(order) else m['pg'] + 1) for k, m in enumerate(order)}
    segs = {}
    for k, (i, m) in enumerate(marks):
      end = next((j for j, mm in marks[k + 1:] if mm is not m), len(L))
      hi = max(m['pg'] + 1, nextpg[m['n']])
      seg = [ln for ln in L[i:end] if m['pg'] - 2 <= ln['pg'] <= hi]
      segs.setdefault(m['n'], []).extend(seg)
    # Enigma de Medo pelo texto simples (o título fica girado no PDF e o texto vem melhor assim)
    import subprocess
    pdf, a0, b0, off = BOOKS[book]
    raw = subprocess.run(['pdftotext', '-f', str(a0), '-l', str(b0), pdf, '-'], capture_output=True, text=True).stdout.split('\f')
    def enigma_of(m):
      for pg in range(m['pg'] - 1, nextpg[m['n']] + 1):
        idx = pg + off - a0
        if not (0 <= idx < len(raw)): continue
        lines = [l.strip() for l in raw[idx].split('\n')]
        for j, l in enumerate(lines):
          if l == 'ENIGMA DE MEDO':
            body = []
            for l2 in lines[j + 1:]:
              if not l2:
                if body: break
                continue
              if '@' in l2 or re.fullmatch(r'\d{1,3}', l2) or (not low(l2) and len(l2) > 2): break
              body.append(l2)
            t = join(body)
            if len(t) > 30 and norm(m['n'].split(' ')[0]) in norm(t): return t
            if len(t) > 30: cand = t
      return ''
    for m in ths:
      if m['n'] not in segs: rep.append('SEM TÍTULO: ' + m['n']); continue
      x, habs, enig = parse(segs[m['n']])
      enig = enig or enigma_of(m)
      old = {norm(h['n']): h for h in m.get('hab', [])}
      newh = []
      for hh in habs:
        o = old.pop(norm(hh['n']), None) or old.pop(re.sub(r'\s*\(.*$', '', norm(hh['n'])).strip(), None)
        newh.append({'t': hh['t'] or (o or {}).get('t', ''), 'n': (o or {}).get('n') or hh['n'], 'x': hh['x'][:1500]})
      base = lambda n: re.sub(r'\s*\(.*$', '', norm(n)).strip()
      newn = [base(h['n']) for h in newh]
      newh += [dict(v) for v in old.values() if not any(base(v['n']).startswith(b) or b.startswith(base(v['n'])) for b in newn)]
      if len(x) > 5000: x = x[:5000].rsplit('.', 1)[0] + '.'
      m['x'] = x
      if enig: m['enig'] = enig[:1500]
      for hh in newh: hh['n'] = re.sub(r' (De|Da|Do|Das|Dos|E|Em|Com|A|O) ', lambda q: ' ' + q.group(1).lower() + ' ', hh['n'])
      # perícias lidas como habilidade ("Ocultismo" com texto "5 d20 +20") vão para m['per']
      # linhas de ataque lidas como habilidade (o ataque já está em m['atk'])
      newh = [hh for hh in newh if not re.match(r'(Corpo a corpo|Distância|À distância)\b', hh.get('x', '')) and not (norm(hh['n']) == 'DANO')]
      per = []
      for hh in list(newh):
        q = re.fullmatch(r'\s*(\d*)\s*d20\s*\+\s*(\d+)\s*', hh.get('x', ''))
        if q: per.append({'n': hh['n'], 'a': [int(q.group(1) or 1), int(q.group(2))]}); newh.remove(hh)
      if per: m['per'] = per
      for hh in newh:
        if hh.get('x'): hh['x'] = tidy(hh['x'], m['n'])
      m['x'] = tidy(m['x'], m['n']) if m['x'] else ''
      if m.get('enig'): m['enig'] = tidy(m['enig'], m['n'])
      m['hab'] = newh
      rep.append(f"{m['n']}: desc {len(x)} · hab {len(habs)} (+{len(old)} só nome) · enigma {'sim' if enig else '—'}")
  if not dry: json.dump(data, open(ROOT, 'w'), ensure_ascii=False, separators=(',', ':'))
  print('\n'.join(rep))
run('--dry' in sys.argv)
