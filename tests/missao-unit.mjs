// Gerador de missões de Ordem: cada elemento gera uma missão completa e coerente, e a missão sem elemento também. Rode com: npm run test:missao
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ENREDOS, CONDUZIR } from '../renderer/rpg/op/enredos.js';
import { ELEM, SK_BY } from '../renderer/rpg/op/rules.js';
import { sortearMissao, partesDaMissao, textoDaMissao, ameacasDe, REALIDADE, SEM_ELEMENTO } from '../renderer/rpg/op/missao.js';
import { PARTES } from '../estudio/elementos.js';

const ler = (f) => JSON.parse(readFileSync(new URL('../renderer/' + f, import.meta.url)));
const L = ler('rpg-op.json'), H = ler('rpg-op-homebrew.json');
const D = { ameacas: [...L.ameacas, ...H.ameacas], rituais: [...L.rituais, ...H.rituais] };
let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;

const ids = [...Object.keys(ELEM), REALIDADE];
for (const el of ids) {
  assert.ok(ENREDOS[el]?.length >= 3 && CONDUZIR[el], 'enredos de ' + el);
  for (const e of ENREDOS[el]) {
    for (const k of ['t', 'fato', 'gancho', 'conf', 'fim', 'dil']) assert.ok(e[k], `${e.t}: ${k}`);
    assert.ok(e.lug.length === 3 && e.quem.length === 2 && e.vira.length === 2 && e.pis.length === 3, e.t);
    e.pis.forEach(([sk]) => assert.ok(SK_BY[sk], `${e.t}: perícia ${sk}`));
    assert.ok(el !== REALIDADE || e.elo, e.t + ': elo');
  }
  let antes = null;
  for (const nex of [[], [5, 5, 5, 5], [35, 35, 40], [99, 99, 99, 99, 99]]) for (let i = 0; i < 60; i++) {
    const x = sortearMissao({ D, el, nex, antes, r });
    assert.equal(x.el, el);
    assert.notEqual(x.titulo, antes?.titulo, 'não repete o enredo seguido');
    antes = x;
    const ok = new Set(ameacasDe(el, D.ameacas).map((m) => m.n));
    x.ameacas.forEach((a) => assert.ok(ok.has(a.n) && a.q >= 1, `${el}: ${a.n}`));
    const els = [el, ...(PARTES[el] || [])];
    x.rituais.forEach((q) => assert.ok(D.rituais.find((y) => y.n === q.n && y.el.some((z) => els.includes(z))), `${el}: ${q.n}`));
    const soma = nex.reduce((a, b) => a + b, 0) || 20;
    assert.ok(!x.ameacas.length || x.vd <= soma * 1.2 + 1, `${el}: VD ${x.vd} para ${soma}`);
    const t = textoDaMissao(x);
    assert.ok(t.length < 6000 && !/undefined|null|NaN|\[object/.test(t), t);
  }
}
const real = sortearMissao({ D, el: REALIDADE, nex: [20, 20, 20], r });
assert.equal(partesDaMissao(real)[0][1], SEM_ELEMENTO);
assert.equal(real.forma, '');
assert.deepEqual(real.rituais, []);
assert.ok(real.ameacas.every((a) => D.ameacas.find((m) => m.n === a.n).tipo === 'Pessoa'));
assert.ok(ids.includes(sortearMissao({ D, r }).el));
// mesa sem ameaça nenhuma e elemento criado na mesa: ainda sai uma missão inteira
assert.match(textoDaMissao(sortearMissao({ D: {}, el: 'medo', r })), /Crie uma com VD/);
ELEM.cinza = { n: 'Cinza' };
assert.match(textoDaMissao(sortearMissao({ D, el: 'cinza', r })), /^Elemento: Cinza/);
delete ELEM.cinza;
console.log('missao-unit ok');
