// Ordem 2: a arte do personagem no meio da ficha. Muitos PNGs vêm com uma margem transparente grande, que deixava a
// figura pequena: aqui a margem sai da conta, e quem edita a ficha ajusta o tamanho e a posição.
const NS = 'http://www.w3.org/2000/svg';
const CUT = 32; // alfa mínimo para contar como desenho

// limites do desenho numa imagem RGBA: [x, y, largura, altura] em frações de 0 a 1. Sem nada visível, a imagem inteira
export function boundsOf(data, w, h) {
  let l = w, t = h, r = -1, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > CUT) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  return r < 0 ? [0, 0, 1, 1] : [l / w, t / h, (r - l + 1) / w, (b - t + 1) / h];
}
export const figStyle = ({ bz = 100, bx = 0, by = 0 } = {}) => `translate(${bx}%, ${-by}%) scale(${bz / 100})`;

const cache = new Map(); // endereço → { w, h, box }
function measure(url) {
  if (cache.has(url)) return cache.get(url);
  const p = new Promise((done) => {
    const i = new Image();
    i.onload = () => {
      const w = i.naturalWidth || 1, h = i.naturalHeight || 1;
      let box = [0, 0, 1, 1];
      try {
        const k = Math.min(1, 256 / Math.max(w, h)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
        const g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(i, 0, 0, cv.width, cv.height);
        box = boundsOf(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height);
      } catch {}
      done({ w, h, box });
    };
    i.onerror = () => done(null);
    i.src = url;
  });
  cache.set(url, p);
  if (cache.size > 60) cache.delete(cache.keys().next().value);
  return p;
}

// a figura, sem a margem transparente, encostada embaixo (token: no centro)
export async function drawFig(box, url, { name = '', token = false } = {}) {
  const m = await measure(url);
  if (!m) return;
  const [x, y, w, h] = m.box;
  const s = document.createElementNS(NS, 'svg'), i = document.createElementNS(NS, 'image');
  s.setAttribute('viewBox', [x * m.w, y * m.h, w * m.w, h * m.h].join(' '));
  s.setAttribute('preserveAspectRatio', token ? 'xMidYMid meet' : 'xMidYMax meet');
  s.setAttribute('role', 'img');
  s.setAttribute('aria-label', name || 'Arte do personagem');
  i.setAttribute('width', m.w);
  i.setAttribute('height', m.h);
  i.setAttribute('href', url);
  s.append(i);
  box.replaceChildren(s);
}

// painel de ajuste: tamanho, lado e altura. A arte também anda ao arrastar no meio da ficha
export function artTools(T, { d, fig, mid, save, close }) {
  const { h, btn } = T;
  const v = { bz: d.bz ?? 100, bx: d.bx ?? 0, by: d.by ?? 0 };
  const ins = {}, outs = {};
  const show = () => { fig.style.transform = figStyle(v); for (const k in ins) { ins[k].value = v[k]; outs[k].textContent = v[k] + '%'; } };
  const row = (k, label, min, max) => h('label', 'o2-artrow', h('span', null, label), (ins[k] = h('input', { type: 'range', min, max, step: 1, value: v[k], oninput: (e) => { v[k] = +e.target.value; show(); }, onchange: () => save({ ...v }) })), (outs[k] = h('small', null, v[k] + '%')));
  let from = null;
  const lim = (n) => Math.max(-60, Math.min(60, Math.round(n)));
  mid.classList.add('adj');
  mid.title = 'Arraste para mover a arte';
  mid.addEventListener('pointerdown', (e) => {
    if (e.target !== mid) return;
    const r = fig.parentElement.getBoundingClientRect();
    from = { x: e.clientX, y: e.clientY, bx: v.bx, by: v.by, w: r.width || 1, h: r.height || 1 };
    mid.setPointerCapture(e.pointerId);
  });
  mid.addEventListener('pointermove', (e) => { if (from) { v.bx = lim(from.bx + ((e.clientX - from.x) / from.w) * 100); v.by = lim(from.by - ((e.clientY - from.y) / from.h) * 100); show(); } });
  const drop = () => { if (from) { from = null; save({ ...v }); } };
  mid.addEventListener('pointerup', drop);
  mid.addEventListener('pointercancel', drop);
  return h('div', 'o2-artadj', row('bz', 'Tamanho', 50, 300), row('bx', 'Lado', -60, 60), row('by', 'Altura', -60, 60),
    h('div', 'rt-row',
      d.body && d.img ? btn('rt-chip', 'image', d.bt ? 'Usar o corpo inteiro' : 'Usar o token', () => { save({ bt: d.bt ? 0 : 1 }); T.renderTab(); }, 'Qual imagem fica no meio da ficha') : null,
      btn('rt-chip', 'rotate-ccw', 'Voltar ao padrão', () => { Object.assign(v, { bz: 100, bx: 0, by: 0 }); show(); save({ ...v }); }),
      btn('rt-chip on', 'check', 'Pronto', close)));
}
