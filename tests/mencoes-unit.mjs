// Testa as @menções do chat (renderer/mencoes.js): nome com várias palavras, quem é avisado e o completar.
import assert from 'node:assert/strict';
import { findMentions, atOf, atPeople, mentions, mentionQuery } from '../renderer/mencoes.js';
let n = 0;
const eq = (a, b, msg) => { assert.deepEqual(a, b, msg); n++; console.log('ok  ', msg); };
const P = [
  { id: 'v', name: 'ventilador panasonic' },
  { id: 'd', name: 'duud total aura' },
  { id: 'a', name: 'Ana' },
  { id: 'ap', name: 'Ana Paula' },
  { id: 'x', name: 'zé (dj) *rei*' },
];
const tags = (t) => findMentions(t, P).map((m) => t.slice(m.start, m.end));
eq(tags('@ventilador panasonic entra na principal ai'), ['@ventilador panasonic'], 'nome de duas palavras inteiro');
eq(tags('@duud total aura man'), ['@duud total aura'], 'nome de três palavras inteiro');
eq(tags('oi @ANA PAULA, e @ana!'), ['@ANA PAULA', '@ana'], 'o nome mais comprido vence; maiúsculas não importam');
eq(tags('@anabela @ventilador a@ana.com'), [], 'pedaço de nome e e-mail não marcam');
eq(tags('fala @zé (dj) *rei*!'), ['@zé (dj) *rei*'], 'nome com símbolos');
const by = (id) => P.find((p) => p.id === id);
eq(atOf('@ana paula vem', P), [['ap', 'Ana Paula']], 'a mensagem leva quem foi marcado');
eq([mentions({ text: '@ana paula vem', at: [['ap', 'Ana Paula']] }, by('ap')), mentions({ text: '@ana paula vem', at: [['ap', 'Ana Paula']] }, by('a'))], [true, false], 'avisa a Ana Paula, não a Ana');
eq(mentions({ text: '@nome velho oi', at: [['v', 'nome velho']] }, by('v')), true, 'trocou de nome: ainda é avisado');
eq(mentions({ text: '@Duud Total Aura oi' }, by('d')), true, 'mensagem de versão antiga (sem at) também avisa');
eq(atPeople([['a', 1], null, 'x', ['b', ' '], ['c', 'Caio']]), [{ id: 'c', name: 'Caio' }], 'at estragado é ignorado');
const plain = (s) => String(s).toLowerCase();
const q = (t) => mentionQuery(t, P, plain)?.list.map((u) => u.id) ?? null;
eq(q('oi @vent'), ['v'], 'completa com o começo');
eq(q('@duud total'), ['d'], 'continua completando depois do espaço');
eq(q('@ana'), ['a', 'ap', 'v'], 'quem começa com o que foi digitado vem antes (panasonic tem "ana" no meio)');
eq([q('@ana '), q('@ventilador panasonic '), q('@ana vem cá')], [null, null, null], 'nome completo e espaço: Enter envia');
console.log(n + ' testes');
