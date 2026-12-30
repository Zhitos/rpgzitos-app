// O sistema de RPG da vez vale para o Studio inteiro: missão, artes, músicas e treinos.
import { h } from './tela.js';

const CH = 'rpgzitos-studio-sistema', ouvintes = [];
export const SISTEMAS = [['op', 'Ordem Paranormal', 'Ordem'], ['op2', 'Ordem Paranormal 2', 'Ordem 2'], ['assim', 'Assimilação', 'Assimilação']];
// o Ordem 2 divide com o Ordem 1 o mundo, as criaturas, o traço e os treinos; só as regras mudam
export const mundo = (v) => (v === 'op2' ? 'op' : v), ehOrdem = (v) => mundo(v) === 'op';
export const valido = (v) => (SISTEMAS.some(([id]) => id === v) ? v : 'op');
let atual = 'op'; try { atual = valido(localStorage.getItem(CH)); } catch { /* começa no Ordem */ }

export const sistema = () => atual, nomeSistema = (v) => SISTEMAS.find(([id]) => id === valido(v))[1];
export const aoTrocarSistema = (f) => ouvintes.push(f);
export function trocarSistema(v) {
  v = valido(v); if (v === atual) return; atual = v;
  try { localStorage.setItem(CH, v); } catch { /* vale só até fechar */ }
  ouvintes.forEach((f) => f(v));
}
// um texto que muda com o sistema: no Assimilação não se fala em elemento
export const conforme = (tag, f, p = {}) => { const e = h(tag, p), por = () => (e.textContent = f(atual === 'assim')); aoTrocarSistema(por); por(); return e; };
// treinos feitos antes desta escolha não dizem o sistema, e servem para todos. Os do d2Trinities, que saiu do Studio, ficam guardados sem aparecer
export const treinoServe = (t, sis = atual) => !t.sis || mundo(t.sis) === mundo(sis);

export function seletorSistema(aoEscolher) {
  const e = h('fieldset', { id: 'sistema' }, h('legend', {}, 'Sistema'), SISTEMAS.map(([id, nome, curto]) => h('label', { title: nome }, h('input', { type: 'radio', name: 'sistema', value: id, 'aria-label': nome, onchange: () => { trocarSistema(id); aoEscolher(id); } }), h('span', {}, curto))));
  const marcar = () => { for (const i of e.querySelectorAll('input')) i.checked = i.value === atual; };
  aoTrocarSistema(marcar); marcar(); return e;
}
