// Os três símbolos dos dados do Assimilação, desenhados por nós (não são a arte do livro):
// besouro = Sucesso, galhada = Adaptação, lobo = Pressão. E as faces dos dados com eles dentro.
import { SYM } from './rules.js';

const NS = 'http://www.w3.org/2000/svg';
const P = {
  A: ['M12 6.6c1.7 0 2.9 1 2.9 2.3H9.1c0-1.3 1.2-2.3 2.9-2.3Zm-.7 3.4v10.6C8.300 20.200 6.800 17.800 6.800 14.700c0-1.900.6-3.500 1.600-4.700Zm1.400 0h2.900c1 1.200 1.600 2.800 1.600 4.700 0 3.100-1.500 5.500-4.500 5.900Z', 'M9.900 6.400 8 3.400M14.100 6.400 16 3.400M6.900 11.700 3.700 9.600M17.100 11.700l3.200-2.100M6.600 14.800H3.200M17.400 14.800h3.400M7.500 17.800l-2.900 2.500M16.500 17.800l2.900 2.500'],
  B: ['M9.700 14.600h4.600l-.8 4.700c-.2 1-.7 1.600-1.500 1.600s-1.300-.6-1.500-1.600Z', 'M10.400 14.600C10 11.300 6.200 11.600 5.200 8.400 4.700 6.800 5 5 5.400 3.200M13.600 14.600c.4-3.300 4.200-3 5.200-6.200.5-1.600.2-3.400-.2-5.200M6.200 10C4.700 9.800 3.500 9 2.700 7.600M17.800 10c1.500-.2 2.700-1 3.500-2.400M8.300 11.400c.8-1.700.7-3.900.1-6M15.700 11.400c-.8-1.700-.7-3.900-.1-6'],
  C: ['M4.200 3.300 9 6.700h6l4.800-3.400.4 8.200-2.900 3.300-2.500 5.300L12 21.300l-2.800-1.200-2.500-5.300-2.900-3.300Zm3.600 7.300.6 2.200 2.600.5Zm8.400 0L13 13.300l2.600-.5Zm-5.400 7L12 18.900l1.200-1.300Z', ''],
};
const el = (tag, at, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) n.setAttribute(k, v); n.append(...kids); return n; };
const draw = (k) => [P[k][0] && el('path', { d: P[k][0], fill: 'currentColor', 'fill-rule': 'evenodd' }), P[k][1] && el('path', { d: P[k][1], fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })].filter(Boolean);
export const sym = (k, cls = '') => el('svg', { viewBox: '0 0 24 24', class: `as-sym s${k} ${cls}`.trim(), role: 'img', 'aria-label': SYM[k][0] }, ...draw(k));
const SHAPE = { 6: 'M8 8h48v48H8Z', 10: 'M32 3 60 25 32 61 4 25Z', 12: 'M32 3 61 24 50 58H14L3 24Z' };
const POS = { 0: [], 1: [[32, 32, 27]], 2: [[21.500, 32, 19], [42.500, 32, 19]], 3: [[32, 20.500, 16], [22.500, 38, 16], [41.500, 38, 16]], 4: [[22.500, 24, 15], [41.500, 24, 15], [24, 42, 15], [40, 42, 15]] };
// uma face de dado; vazia = nenhum símbolo
export function face({ s, f }, cls = '') {
  const shape = el('path', { d: SHAPE[s], class: 'as-die-b' });
  const kids = [...f].map((k, i) => {
    const [x, y, z] = POS[f.length][i];
    const dy = s === 10 ? -3 : s === 12 ? 1 : 0;
    return el('svg', { x: x - z / 2, y: y - z / 2 + dy, width: z, height: z, viewBox: '0 0 24 24', class: 's' + k }, ...draw(k));
  });
  const t = el('title', {});
  t.textContent = `d${s}: ${f ? [...f].map((k) => SYM[k][0]).join(', ') : 'sem símbolo'}`;
  return el('svg', { viewBox: '0 0 64 64', class: `as-die d${s} ${f ? '' : 'nada'} ${cls}`.trim() }, t, shape, ...kids);
}
// "AABC" vira símbolos em linha; texto comum com [A], [B] e [C] também
export const syms = (h, c) => h('span', { class: 'as-syms', title: [...c].map((k) => SYM[k][0]).join(', ') }, [...c].map((k) => sym(k)));
export const rich = (s) => String(s).split(/(\[[ABC]\])/).filter(Boolean).map((p) => (/^\[[ABC]\]$/.test(p) ? sym(p[1], 'in') : p));
