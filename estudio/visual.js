// A cara do Studio: cada página veste a cor, o símbolo e uma criatura do elemento escolhido nela.
import { h } from './tela.js';
import { corDe } from './arte.js';

const NS = 'http://www.w3.org/2000/svg';
// símbolos dos elementos que não têm desenho no livro
const TRACO = {
  sombra: 'M21 4a12 12 0 1 0 7 17A10 10 0 0 1 21 4zM8 27l-3 3M26 26l2 3', fogo: 'M16 3c1 6 8 9 8 17a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 2 5 2-4 1-9 2-14zM16 28c-3-2-3-6 0-9 3 3 3 7 0 9z',
  gelo: 'M16 2v28M4 9l24 14M28 9L4 23M12 4l4 4 4-4M12 28l4-4 4 4M4 14l5-2-1-5M28 18l-5 2 1 5M28 14l-5-2 1-5M4 18l5 2-1 5', natureza: 'M27 4C12 4 5 11 5 19c0 5 4 8 8 8 9 0 14-9 14-23zM4 29c4-9 9-14 17-19M12 19v-6M15 16h6', arcano: 'M16 2l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM16 12a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
};
const CRIATURA = { sangue: 'kerberos', morte: 'ceifador-espiral', conhecimento: 'anjo', energia: 'tempestuoso', medo: 'vulto', sombra: 'telopsia', fogo: 'lembrado', gelo: 'sukkalgir', natureza: 'enraizado', arcano: 'perturbado-de-energia' };
let D = { img: {} };
export function ligarVisual(d) { D = d; const t = D.img['rpg-op/tex/sangue_bg.jpg']; if (t) document.documentElement.style.setProperty('--tex', `url(${t})`); }
export const criatura = (nome) => D.img[`rpg-op/ameacas/${nome}-arte.webp`] || '';
export function selo(el) {
  const u = D.img[`rpg-op/elementos/${el}.webp`]; if (u) return h('img', { class: 'selo', src: u, alt: '', 'data-el': el });
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 32 32'); s.setAttribute('class', 'selo'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', TRACO[el] || TRACO.arcano); s.append(p); return s;
}
export const cor = (el) => `--el:${corDe(el)}`;
export function tingir(raiz, el, nome) {
  if (raiz.dataset.veste === el + (nome || '')) return; raiz.dataset.veste = el + (nome || ''); raiz.style.setProperty('--el', corDe(el));
  const v = raiz.querySelector('.cabeca .vulto'); if (v) v.replaceChildren(selo(el), h('img', { class: 'criatura', src: criatura(nome || CRIATURA[el]), alt: '' }));
}
export const cabeca = (titulo, intro, ...mais) => h('header', { class: 'cabeca' }, h('div', { class: 'vulto', 'aria-hidden': 'true' }), h('div', { class: 'dizeres' }, h('h1', {}, titulo), h('p', { class: 'intro' }, intro), ...mais));
// escolha de uma opção; quando a lista é de elementos (nome terminado em El), cada um aparece com o seu símbolo
export function escolha(nome, titulo, l, v, muda) {
  const el = nome.endsWith('El');
  return h('fieldset', { class: 'escolha' + (el ? ' elementos' : '') }, h('legend', {}, titulo), l.map(([id, n, nota]) => h('label', el ? { style: cor(id) } : {}, h('input', { type: 'radio', name: nome, value: id, checked: id === v, onchange: () => muda(id) }), h('span', {}, el && selo(id), n, nota && nota[0] !== '#' && h('small', {}, nota)))));
}
