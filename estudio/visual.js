// A cara do Studio: cada página veste a cor, o símbolo e uma criatura do elemento escolhido nela.
import { h } from './tela.js';
import { corDe } from './arte.js';

const CRIATURA = { sangue: 'kerberos', morte: 'ceifador-espiral', conhecimento: 'anjo', energia: 'tempestuoso', medo: 'vulto', transmissao: 'estrangeiro', intencao: 'desespero', assombracao: 'viajante', contemplacao: 'sempiternal', realidade: 'vulto' };
let D = { img: {} };
export function ligarVisual(d) { D = d; const t = D.img['rpg-op/tex/sangue_bg.jpg']; if (t) document.documentElement.style.setProperty('--tex', `url(${t})`); }
export const criatura = (nome) => D.img[`rpg-op/ameacas/${nome}-arte.webp`] || '';
export function selo(el) {
  return D.img[`rpg-op/elementos/${el}.webp`] && h('img', { class: 'selo', src: D.img[`rpg-op/elementos/${el}.webp`], alt: '', 'data-el': el });
}
export const cor = (el) => `--el:${corDe(el)}`;
export function tingir(raiz, el, nome) {
  if (raiz.dataset.veste === el + (nome || '')) return; raiz.dataset.veste = el + (nome || ''); raiz.style.setProperty('--el', corDe(el));
  const v = raiz.querySelector('.cabeca .vulto'); if (v) v.replaceChildren(selo(el) || '', h('img', { class: 'criatura', src: criatura(nome || CRIATURA[el]), alt: '' }));
}
export const cabeca = (titulo, intro, ...mais) => h('header', { class: 'cabeca' }, h('div', { class: 'vulto', 'aria-hidden': 'true' }), h('div', { class: 'dizeres' }, h('h1', {}, titulo), h('p', { class: 'intro' }, intro), ...mais));
// escolha de uma opção; quando a lista é de elementos (nome terminado em El), cada um aparece com o seu símbolo
export function escolha(nome, titulo, l, v, muda) {
  const el = nome.endsWith('El');
  return h('fieldset', { class: 'escolha' + (el ? ' elementos' : '') }, h('legend', {}, titulo), l.map(([id, n, nota]) => h('label', el ? { style: cor(id) } : {}, h('input', { type: 'radio', name: nome, value: id, checked: id === v, onchange: () => muda(id) }), h('span', {}, el && selo(id), n, nota && nota[0] !== '#' && h('small', {}, nota)))));
}
