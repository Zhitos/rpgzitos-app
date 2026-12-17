// Testa as regras de quem pode escrever o quê na mesa de RPG (co-mestres), tiradas direto do renderer/app.js.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
const cut = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  assert(i >= 0 && j > i, 'não achei o trecho: ' + a);
  return src.slice(i, j);
};
const helpers = cut('// co-mestres: o Mestre (dono) declara', 'function permitted(r, cur) {');
const cases = cut("    case 'rpgx':", "  }\n  return true;\n}\n\nfunction merge(");
const make = (recs, owner) => new Function('recs', 'groupOwner', `${helpers}\nreturn (r, cur) => { const by = r.by; switch (r.k) {\n${cases}\n} return true; };`)(recs, () => owner);

let n = 0;
const ok = (c, msg) => { assert(c, msg); n++; console.log('ok  ', msg); };
const recs = new Map();
const perm = make(recs, 'gm1');
const set = (r) => recs.set(r.id, r);
const can = (r) => perm(r, recs.get(r.id));

set({ k: 'rpgx', id: 'rpgx:co', cm: ['co1'], by: 'gm1' });
set({ k: 'rpgm', id: 'rpgm:A', name: 'Do Mestre', by: 'gm1' });                        // criada pelo dono, sem co-mestre
set({ k: 'rpgm', id: 'rpgm:B', name: 'Convidado', co: ['co1'], by: 'gm1' });            // dono convidou o co1
set({ k: 'rpgm', id: 'rpgm:C', name: 'Da Carla', gm: 'co1', co: ['co2'], by: 'co1' });  // criada pela co1
set({ k: 'rpgx', id: 'rpgx:co', cm: ['co1', 'co2'], by: 'gm1' });

ok(can({ k: 'rpgx', id: 'rpgx:co', cm: ['p1'], by: 'gm1' }), 'o dono declara co-mestres');
ok(!can({ k: 'rpgx', id: 'rpgx:co', cm: ['co1', 'p1'], by: 'co1' }), 'co-mestre não declara outros co-mestres');
ok(!can({ k: 'rpgx', id: 'rpgx:co', cm: ['p1'], by: 'p1' }), 'jogador não se declara co-mestre');

ok(can({ k: 'rpgm', id: 'rpgm:N', name: 'x', gm: 'co1', by: 'co1' }), 'co-mestre cria a própria campanha');
ok(!can({ k: 'rpgm', id: 'rpgm:N', name: 'x', gm: 'gm1', by: 'co1' }), 'co-mestre não cria campanha em nome do dono');
ok(!can({ k: 'rpgm', id: 'rpgm:N', name: 'x', by: 'co1' }), 'campanha sem "gm" criada por co-mestre é recusada');
ok(!can({ k: 'rpgm', id: 'rpgm:N', name: 'x', gm: 'p1', by: 'p1' }), 'jogador comum não cria campanha');
ok(can({ k: 'rpgm', id: 'rpgm:N2', name: 'x', by: 'gm1' }), 'o dono cria campanha');

ok(can({ k: 'rpgm', id: 'rpgm:C', name: 'Da Carla', gm: 'co1', ac: 2, by: 'co1' }), 'o criador abre/fecha a própria campanha');
ok(can({ k: 'rpgm', id: 'rpgm:C', del: true, by: 'co1' }), 'o criador apaga a própria campanha');
ok(!can({ k: 'rpgm', id: 'rpgm:C', name: 'Da Carla', gm: 'co1', ac: 2, by: 'p1' }), 'jogador não mexe na campanha');
ok(can({ k: 'rpgm', id: 'rpgm:C', name: 'Da Carla', gm: 'co1', ac: 0, by: 'gm1' }), 'o dono mexe em qualquer campanha');
ok(!can({ k: 'rpgm', id: 'rpgm:C', name: 'Da Carla', gm: 'co1', ac: 2, by: 'co2' }), 'co-mestre convidado não muda o que é do outro além do acesso (co mudou: recusado)');

ok(can({ k: 'rpgm', id: 'rpgm:B', name: 'Convidado', co: ['co1'], ac: 2, by: 'co1' }), 'co-mestre convidado abre a campanha do dono');
ok(!can({ k: 'rpgm', id: 'rpgm:B', name: 'Convidado', co: ['co1', 'co2'], by: 'co1' }), 'convidado não convida outro');
ok(!can({ k: 'rpgm', id: 'rpgm:B', del: true, by: 'co1' }), 'convidado não apaga a campanha do dono');
ok(!can({ k: 'rpgm', id: 'rpgm:B', name: 'Convidado', co: ['co1'], gm: 'co1', by: 'co1' }), 'convidado não toma a campanha para si');
ok(!can({ k: 'rpgm', id: 'rpgm:A', name: 'Do Mestre', ac: 2, by: 'co1' }), 'co-mestre não convidado não mexe na campanha do dono');

// o que acontece dentro da campanha
const inA = (k, extra = {}) => ({ k, id: k === 'rpgs' ? 'rpgs:rpgm:A' : k + ':1', cp: 'rpgm:A', ...extra });
const inB = (k, extra = {}) => ({ k, id: k === 'rpgs' ? 'rpgs:rpgm:B' : k + ':1', cp: 'rpgm:B', ...extra });
const inC = (k, extra = {}) => ({ k, id: k === 'rpgs' ? 'rpgs:rpgm:C' : k + ':1', cp: 'rpgm:C', ...extra });
for (const k of ['rpgn', 'rpgd', 'rpgs']) {
  ok(can(inB(k, { by: 'co1' })), `co-mestre convidado escreve ${k} na campanha em que foi posto`);
  ok(!can(inA(k, { by: 'co1' })), `co-mestre não escreve ${k} na campanha do dono em que não foi posto`);
  ok(can(inC(k, { by: 'co1' })), `criador escreve ${k} na própria campanha`);
  ok(can(inA(k, { by: 'gm1' })), `dono escreve ${k} em qualquer campanha`);
  ok(!can(inB(k, { by: 'p1' })), `jogador não escreve ${k}`);
}
ok(can({ k: 'rpgs', id: 'rpgs:rpgm:B', by: 'co1', cp: 'rpgm:B' }), 'estado da mesa da campanha convidada');
ok(!can({ k: 'rpgs', id: 'rpgs', by: 'co1' }), 'a mesa antiga (sem campanha) só o dono mexe');
ok(!can({ k: 'rpgs', id: 'rpgs:rpgm:A', by: 'co1', cp: 'rpgm:A' }), 'mesa de campanha alheia: recusado');
ok(!can({ k: 'rpgs', id: 'rpgs:rpgm:A', by: 'co1', cp: 'rpgm:B' }), 'não vale declarar outra campanha no registro para burlar');

// apagar sem "cp" no registro: vale o cp do que já existe
set(inA('rpgn', { by: 'gm1' })); set({ ...inB('rpgn', { by: 'gm1' }), id: 'rpgn:b' });
ok(!can({ k: 'rpgn', id: 'rpgn:1', del: true, by: 'co1' }), 'apagar cena da campanha alheia: recusado');
ok(can({ k: 'rpgn', id: 'rpgn:b', del: true, by: 'co1' }), 'apagar cena da campanha dele sem "cp" no registro: ok');

// fichas, tokens, rolagens
set(inB('rpgc', { uid: 'p1', by: 'p1' }));
ok(can(inB('rpgc', { uid: 'p1', by: 'co1' })), 'co-mestre edita a ficha de um jogador na campanha dele');
ok(can(inB('rpgc', { uid: 'p1', by: 'p1' })), 'o jogador edita a própria ficha');
ok(!can(inB('rpgc', { uid: 'p1', by: 'p2' })), 'outro jogador não edita a ficha');
ok(!can(inA('rpgc', { uid: 'p1', by: 'co1' })), 'co-mestre não edita ficha em campanha alheia');
ok(can(inB('rpgk', { npc: { n: 'Orc' }, by: 'co1' })), 'co-mestre põe criatura no mapa');
ok(!can(inB('rpgk', { npc: { n: 'Orc' }, uid: 'p1', by: 'p1' })), 'jogador não cria criatura');
ok(can(inB('rpgk', { uid: 'p1', cid: 'x', by: 'p1' })), 'jogador move o próprio token');
set(inB('rpgr', { uid: 'p1', by: 'p1' }));
ok(can(inB('rpgr', { del: true, uid: 'p1', by: 'co1' })), 'co-mestre limpa o registro de rolagens da campanha');
ok(!can(inB('rpgr', { del: true, uid: 'p1', by: 'p2' })), 'jogador não apaga rolagem de outro');

// tirar o co-mestre da lista tira o poder
set({ k: 'rpgx', id: 'rpgx:co', cm: [], by: 'gm1' });
ok(!can(inB('rpgn', { by: 'co1' })), 'co-mestre revogado perde o poder na campanha em que foi posto');
ok(!can(inC('rpgn', { id: 'rpgn:c', by: 'co1' })), 'co-mestre revogado perde o poder na campanha que criou');
ok(can(inC('rpgn', { id: 'rpgn:c', by: 'gm1' })), 'o dono continua mandando na campanha do ex-co-mestre');
set({ k: 'rpgx', id: 'rpgx:co', cm: ['co1'], by: 'gm1' });
ok(can(inC('rpgn', { id: 'rpgn:c', by: 'co1' })), 'declarado de novo, o poder volta');

console.log(`\nTUDO CERTO (${n} verificações)`);
