// Ordem 2: cada dado desenhado no formato dele (d4, d6, d8, d10, d12 e d20), com as faces em SVG.
// As cores vêm das variáveis --d1 (face da frente), --d2 e --d3 (faces de lado), --dl (linhas) e --dk (número) no CSS.
const NS = 'http://www.w3.org/2000/svg';
// faces: [pontos, tom]. A face do número é a de tom 1. n = [x, y, tamanho] do número
export const DICE = {
  4: { f: [['46,4 97,72 76,96', 3], ['46,4 76,96 3,86', 1]], n: [44, 66, 38] },
  6: { f: [['5,27 24,6 95,6 76,27', 2], ['76,27 95,6 95,75 76,96', 3], ['5,27 76,27 76,96 5,96', 1]], n: [40.5, 62, 48] },
  8: { f: [['50,2 97,58 50,98 3,58', 3], ['3,58 50,98 50,70', 3], ['97,58 50,98 50,70', 2], ['50,2 91,65 9,65', 1]], n: [50, 47, 36] },
  10: { f: [['50,2 97,42 97,58 50,98 3,58 3,42', 3], ['50,2 97,42 97,58 77,60', 2], ['50,2 3,42 3,58 23,60', 2], ['50,74 23,60 3,58 50,98', 3], ['50,2 77,60 50,74 23,60', 1]], n: [50, 48, 34] },
  12: { f: [['50,2 79,11 97,35 97,65 79,89 50,98 21,89 3,65 3,35 21,11', 3], ['50,2 79,11 97,35 78,41 50,21', 2], ['50,2 21,11 3,35 22,41 50,21', 2], ['3,35 22,41 33,74 21,89 3,65', 3], ['97,35 78,41 67,74 79,89 97,65', 3], ['50,21 78,41 67,74 33,74 22,41', 1]], n: [50, 51, 34] },
  20: { f: [['50,2 93,26 93,74 50,98 7,74 7,26', 3], ['50,2 93,26 77,66 50,20', 2], ['50,2 7,26 23,66 50,20', 2], ['7,26 23,66 7,74', 3], ['93,26 77,66 93,74', 3], ['7,74 23,66 50,98', 3], ['93,74 77,66 50,98', 3], ['23,66 77,66 50,98', 2], ['50,20 77,66 23,66', 1]], n: [50, 52, 30] },
};
const el = (tag, at) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };
// aparência escolhida em "Aparência" (visual.js): flat = quadrado simples; cor = uma cor por tipo de dado
export const look = { flat: false, cor: true };
// v = null: só o formato. s desconhecido (número falado, dado ainda sem tamanho): uma ficha lisa
export function dieSvg(s, v = null, cls = '') {
  const D = look.flat ? null : DICE[s];
  const svg = el('svg', { viewBox: '0 0 100 100', class: `o2-dsvg d${DICE[s] ? s : 0}${look.cor && DICE[s] ? ' cor' : ''} ${cls}`.trim(), 'aria-hidden': 'true' });
  if (D) {
    for (const [points, t] of D.f) svg.append(el('polygon', { points, class: 't' + t }));
  } else svg.append(el('rect', { x: 8, y: 8, width: 84, height: 84, rx: 18, class: 't1' }));
  if (v != null) {
    const [x, y, z] = D ? D.n : [50, 50, 46];
    const t = el('text', { x, y, style: `font-size:${String(v).length > 1 ? z * 0.84 : z}px`, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    t.textContent = v;
    svg.append(t);
  }
  return svg;
}
