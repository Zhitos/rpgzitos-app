// O sistema de RPG da vez vale para o Studio inteiro: missão, artes, músicas e treinos.
import { h } from './tela.js';

const CH = 'rpgzitos-studio-sistema', ouvintes = [];
export const SISTEMAS = [['op', 'Ordem Paranormal', 'Ordem'], ['d2t', 'd2Trinities', 'd2Trinities'], ['assim', 'Assimilação', 'Assimilação']];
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
// treinos feitos antes desta escolha não dizem o sistema, e servem para os dois
export const treinoServe = (t, sis = atual) => !t.sis || t.sis === sis;
export const contextoDo = (sis) => (sis === 'd2t' ? 'medieval' : '');

export function seletorSistema(aoEscolher) {
  const e = h('fieldset', { id: 'sistema' }, h('legend', {}, 'Sistema'), SISTEMAS.map(([id, nome, curto]) => h('label', { title: nome }, h('input', { type: 'radio', name: 'sistema', value: id, 'aria-label': nome, onchange: () => { trocarSistema(id); aoEscolher(id); } }), h('span', {}, curto))));
  const marcar = () => { for (const i of e.querySelectorAll('input')) i.checked = i.value === atual; };
  aoTrocarSistema(marcar); marcar(); return e;
}
