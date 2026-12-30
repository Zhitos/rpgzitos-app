// A cara do Studio: cada página veste a cor, o símbolo e uma criatura do elemento escolhido nela.
import { h } from './tela.js';
import { corDe } from './arte.js';
import { sistema, aoTrocarSistema } from './sistema.js';
import { elementosDe, semElemento, elementoEm, rotuloEl } from './elementos.js';

const CRIATURA = { sangue: 'kerberos', morte: 'ceifador-espiral', conhecimento: 'anjo', energia: 'tempestuoso', medo: 'vulto', transmissao: 'estrangeiro', intencao: 'desespero', assombracao: 'viajante', contemplacao: 'sempiternal', realidade: 'vulto' };
let D = { img: {} };
export function ligarVisual(d) { D = d; const t = D.img['rpg-op/tex/sangue_bg.jpg']; if (t) document.documentElement.style.setProperty('--tex', `url(${t})`); }
// as do Assimilação são pinturas do próprio Studio, uma por tipo de mutação
export const criatura = (nome) => D.img[`rpg-op/ameacas/${nome}-arte.webp`] || D.img[`assim/${nome}.webp`] || '';
export function selo(el) {
  const src = D.img[`rpg-op/elementos/${el}.webp`] || D.img[`assim/${el}.svg`]; return src && h('img', { class: 'selo', src, alt: '', 'data-el': el });
}
export const cor = (el) => `--el:${corDe(el)}`;
export function tingir(raiz, el, nome) {
  const v = raiz.querySelector('.cabeca .vulto'); raiz.style.setProperty('--el', corDe(el));
  // antes de a página ter cabeçalho, só a cor: ele se veste na próxima chamada
  if (!v || raiz.dataset.veste === el + (nome || '')) return; raiz.dataset.veste = el + (nome || ''); const c = criatura(nome || CRIATURA[el] || el); v.replaceChildren(selo(el) || '', c ? h('img', { class: 'criatura', src: c, alt: '' }) : '');
}
export const cabeca = (titulo, intro, ...mais) => h('header', { class: 'cabeca' }, h('div', { class: 'vulto', 'aria-hidden': 'true' }), h('div', { class: 'dizeres' }, h('h1', {}, titulo), h('p', { class: 'intro' }, intro), ...mais));
// escolha de uma opção; quando a lista é de elementos (nome terminado em El), cada um aparece com o seu símbolo
export function escolha(nome, titulo, l, v, muda) {
  const el = nome.endsWith('El');
  return h('fieldset', { class: 'escolha' + (el ? ' elementos' : '') }, h('legend', {}, titulo), l.map(([id, n, nota]) => h('label', el ? { style: cor(id) } : {}, h('input', { type: 'radio', name: nome, value: id, checked: id === v, onchange: () => muda(id) }), h('span', {}, el && selo(id), n, nota && nota[0] !== '#' && h('small', {}, nota)))));
}
// a escolha de elemento (ou de mutação, no Assimilação), que se refaz quando o sistema muda. muda(v) também é chamada se o
// escolhido não existir no sistema novo
export function escolhaEl(nome, qual, muda, comum = true) {
  const e = h('div', { class: 'troca' }), por = () => { const s = sistema(), v = elementoEm(qual(), s); if (v !== qual()) muda(v); e.replaceChildren(escolha(nome, rotuloEl(s), [...elementosDe(s), ...(comum ? [semElemento(s)] : [])], v, muda)); };
  aoTrocarSistema(por); por(); return e;
}
