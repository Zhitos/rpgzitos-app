// Testes do gerador de sons do soundboard. Rode com: npm run test:som
import { readFileSync } from 'node:fs';
import { SONS, efeito } from '../estudio/som.js';

let bad = 0;
const ok = (c, n) => {
  if (!c) bad++;
  console.log((c ? 'ok   ' : 'ERRO ') + n);
};
const same = (a, b) => a.e.length === b.e.length && a.e.every((v, i) => v === b.e[i]);
const audible = (a) => [a.e, a.d].every((c) => c.every((v) => Number.isFinite(v) && Math.abs(v) <= 1)) && a.e.some((v) => Math.abs(v) > 0.1);

for (const id of Object.keys(SONS)) {
  const a = efeito(id, { s: 'a' });
  ok(audible(a) && a.seg <= 15, `${SONS[id][0]}: tem som, não estoura e cabe em 15 s`);
}
ok(same(efeito('chuva', { s: 'a' }), efeito('chuva', { s: 'a' })), 'a mesma semente repete o som');
ok(!same(efeito('chuva', { s: 'a' }), efeito('chuva', { s: 'b' })), 'outra semente dá outra versão');

const load = (f) => JSON.parse(readFileSync(new URL('../renderer/' + f, import.meta.url), 'utf8'));
const beasts = [...load('rpg-op.json').ameacas, ...load('rpg-op-homebrew.json').ameacas].filter((m) => m.tipo !== 'Pessoa');
const voice = (m) => efeito('criatura', { s: 'a', tam: m.tam, elemento: m.el });
ok(beasts.length > 0 && beasts.every((m) => audible(voice(m))), `as ${beasts.length} criaturas têm voz`);
ok(!same(voice({ tam: 'Pequeno', el: 'morte' }), voice({ tam: 'Enorme', el: 'morte' })), 'o tamanho muda a voz');
ok(!same(voice({ tam: 'Médio', el: 'morte' }), voice({ tam: 'Médio', el: 'energia' })), 'o elemento muda a voz');

console.log(bad ? `\n${bad} ERRO(S)` : '\nTUDO CERTO');
process.exit(bad ? 1 : 0);
