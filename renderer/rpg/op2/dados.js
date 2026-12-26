// Ordem 2: cada dado com o símbolo que o livro usa: d4 triângulo, d6 quadrado, d8 losango, d10 hexágono deitado (mais
// largo que alto, com os lados retos), d12 pentágono e d20 hexágono em pé. Desenho próprio, em SVG.
// As cores vêm das variáveis --d1 (fundo), --dl (contorno) e --dk (número) no CSS.
const NS = 'http://www.w3.org/2000/svg';
// p: contorno, já com folga para os cantos redondos. n = [x, y, tamanho] do número
export const DICE = {
  4: { p: '50,12 93,88 7,88', n: [50, 66, 40] },
  6: { p: '14,14 86,14 86,86 14,86', n: [50, 51, 52] },
  8: { p: '50,7 93,50 50,93 7,50', n: [50, 51, 46] },
  10: { p: '50,12 94,38 94,62 50,88 6,62 6,38', n: [50, 51, 46] },
  12: { p: '50,9 93,41 77,90 23,90 7,41', n: [50, 55, 44] },
  20: { p: '50,6 89,28 89,72 50,94 11,72 11,28', n: [50, 51, 46] },
};
const el = (tag, at) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };
// aparência escolhida em "Aparência" (visual.js): flat = quadrado simples; cor = uma cor por tipo de dado
export const look = { flat: false, cor: true };
// v = null: só o formato. s desconhecido (número falado, dado ainda sem tamanho): uma ficha lisa
// flat: false = sempre com o símbolo (a ficha), mesmo com os quadrados simples ligados
export function dieSvg(s, v = null, cls = '', flat = look.flat) {
  const D = flat ? null : DICE[s];
  const svg = el('svg', { viewBox: '0 0 100 100', class: `o2-dsvg d${DICE[s] ? s : 0}${look.cor && DICE[s] ? ' cor' : ''} ${cls}`.trim(), 'aria-hidden': 'true' });
  const shape = (c) => (D ? el('polygon', { points: D.p, class: c }) : el('rect', { x: 14, y: 14, width: 72, height: 72, class: c }));
  svg.append(shape('o'), shape('t1'));
  if (v != null) {
    const [x, y, z] = D ? D.n : [50, 50, 46];
    const t = el('text', { x, y, style: `font-size:${String(v).length > 1 ? z * 0.84 : z}px`, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    t.textContent = v;
    svg.append(t);
  }
  return svg;
}
