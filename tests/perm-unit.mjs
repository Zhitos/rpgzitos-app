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

// rituais e habilidades criados pelos jogadores (rpgh): entram como pendentes; só o Mestre aprova
const hb = (extra = {}) => ({ k: 'rpgh', id: 'rpgh:1', cp: 'rpgm:B', uid: 'p1', st: 'pend', t: 'ritual', ...extra });
ok(can(hb({ by: 'p1' })), 'jogador cria um ritual pendente');
ok(!can(hb({ by: 'p1', st: 'ok' })), 'jogador não aprova o próprio ritual');
ok(!can(hb({ by: 'p1', st: 'no' })), 'jogador não marca o próprio ritual como recusado');
ok(!can(hb({ by: 'p2', uid: 'p1' })), 'jogador não cria em nome de outro');
ok(can(hb({ by: 'gm1', st: 'ok' })), 'o dono aprova');
ok(can(hb({ by: 'co1', st: 'ok' })), 'co-mestre aprova na campanha em que foi posto');
ok(!can({ ...hb({ by: 'co1', st: 'ok' }), cp: 'rpgm:A', id: 'rpgh:2' }), 'co-mestre não aprova em campanha alheia');
set(hb({ by: 'gm1', st: 'ok' }));
ok(!can(hb({ by: 'p1', st: 'ok', t: 'ritual' })), 'depois de aprovado, o jogador não mantém "aprovado" ao editar');
ok(can(hb({ by: 'p1', st: 'pend' })), 'ao editar, volta a pendente');
ok(can({ k: 'rpgh', id: 'rpgh:1', del: true, uid: 'p1', by: 'p1' }), 'o autor apaga o que criou');
ok(!can({ k: 'rpgh', id: 'rpgh:1', del: true, uid: 'p1', by: 'p2' }), 'outro jogador não apaga');
ok(can({ k: 'rpgh', id: 'rpgh:1', del: true, uid: 'p1', by: 'gm1' }), 'o Mestre apaga');

// fichas, tokens, rolagens
set(inB('rpgc', { uid: 'p1', by: 'p1' }));
ok(can(inB('rpgc', { uid: 'p1', by: 'co1' })), 'co-mestre edita a ficha de um jogador na campanha dele');
ok(can(inB('rpgc', { uid: 'p1', by: 'p1' })), 'o jogador edita a própria ficha');
ok(!can(inB('rpgc', { uid: 'p1', by: 'p2' })), 'outro jogador não edita a ficha');
ok(!can(inA('rpgc', { uid: 'p1', by: 'co1' })), 'co-mestre não edita ficha em campanha alheia');
set(inB('rpgc', { uid: 'p1', by: 'p1', d: { nex: 10, name: 'A' } }));
ok(can(inB('rpgc', { uid: 'p1', by: 'p1', d: { nex: 10, name: 'B' } })), 'o jogador muda o nome sem mexer no NEX');
ok(!can(inB('rpgc', { uid: 'p1', by: 'p1', d: { nex: 15, name: 'A' } })), 'o jogador não sobe o próprio NEX');
ok(can(inB('rpgc', { uid: 'p1', by: 'gm1', d: { nex: 15, name: 'A' } })), 'o Mestre sobe o NEX da ficha');
ok(can({ ...inB('rpgc', { uid: 'p1', by: 'p1' }), del: true }), 'o jogador ainda apaga a própria ficha');
ok(can({ ...inB('rpgc', { uid: 'p2', by: 'p2', d: { nex: 99 } }), id: 'rpgc:nova' }), 'na criação o jogador escolhe o NEX inicial');
ok(can(inB('rpgk', { npc: { n: 'Orc' }, by: 'co1' })), 'co-mestre põe criatura no mapa');
ok(!can(inB('rpgk', { npc: { n: 'Orc' }, uid: 'p1', by: 'p1' })), 'jogador não cria criatura');
ok(can(inB('rpgk', { uid: 'p1', cid: 'x', by: 'p1' })), 'jogador move o próprio token');
set(inB('rpgk', { id: 'rpgk:t1', uid: 'p1', cid: 'x', by: 'p1' }));
ok(can({ ...inB('rpgk', { id: 'rpgk:t1', uid: 'p1', by: 'p1' }), del: true }), 'o jogador tira o próprio token do mapa');
ok(!can({ ...inB('rpgk', { id: 'rpgk:t1', uid: 'p1', by: 'p2' }), del: true }), 'outro jogador não tira o token alheio');
ok(can({ ...inB('rpgk', { id: 'rpgk:t1', uid: 'p1', by: 'gm1' }), del: true }), 'o Mestre tira qualquer token do mapa');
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

// o que o Mestre libera para os co-mestres convidados (perm) e o homebrew do grupo
set({ k: 'rpgx', id: 'rpgx:co', cm: ['co1', 'co2'], by: 'gm1' });
set({ k: 'rpgm', id: 'rpgm:P', name: 'Liberada', co: ['co1'], perm: { co: true, del: true, ed: false, hb: true }, by: 'gm1' });
ok(can({ k: 'rpgm', id: 'rpgm:P', name: 'Liberada', co: ['co1', 'co2'], perm: { co: true, del: true, ed: false, hb: true }, by: 'co1' }), 'com "co" liberado, o convidado escolhe co-mestres');
ok(can({ k: 'rpgm', id: 'rpgm:P', del: true, by: 'co1' }), 'com "del" liberado, o convidado apaga');
ok(!can({ k: 'rpgm', id: 'rpgm:P', name: 'Outro nome', co: ['co1'], perm: { co: true, del: true, ed: false, hb: true }, by: 'co1' }), 'com "ed" desligado, não muda o nome');
ok(!can({ k: 'rpgm', id: 'rpgm:P', name: 'Liberada', co: ['co1'], perm: { co: true, del: true, ed: true, hb: true }, by: 'co1' }), 'o convidado não muda o que foi liberado');
ok(can({ k: 'rpgm', id: 'rpgm:B', name: 'Outro nome', co: ['co1'], by: 'co1' }), 'sem dizer nada, editar o nome continua liberado');
ok(can({ k: 'rpgx', id: 'rpgx:hb:ameacas:hw-x', cat: 'ameacas', d: { n: 'X' }, by: 'co1' }), 'homebrew liberado numa campanha do Mestre: o co-mestre escreve');
ok(!can({ k: 'rpgx', id: 'rpgx:hb:ameacas:hw-x', cat: 'ameacas', d: { n: 'X' }, by: 'co2' }), 'quem não foi liberado não escreve homebrew');
ok(!can({ k: 'rpgx', id: 'rpgx:co', cm: ['co1', 'p1'], by: 'co1' }), 'homebrew liberado não dá poder de declarar co-mestres');
set({ k: 'rpgm', id: 'rpgm:Q', name: 'Da co2', gm: 'co2', co: ['co1'], perm: { hb: true }, by: 'co2' });
set({ k: 'rpgm', id: 'rpgm:P', name: 'Liberada', co: ['co1'], perm: { co: true }, by: 'gm1' });
ok(!can({ k: 'rpgx', id: 'rpgx:hb:ameacas:hw-x', cat: 'ameacas', d: { n: 'X' }, by: 'co1' }), 'só vale homebrew liberado pelo Mestre (não pela campanha de outro co-mestre)');
ok(can({ k: 'rpgm', id: 'rpgm:Q', name: 'Da co2', gm: 'co2', co: ['co1'], perm: { del: true }, by: 'co2' }), 'quem criou decide o que libera');

// anotações do jogador no quadro de investigação (rpgd tipo "pn"): só o dono escreve; não vira pista nem handout
recs.delete('rpgd:pn1');
const pn = (extra = {}) => ({ k: 'rpgd', id: 'rpgd:pn1', cp: 'rpgm:A', t: 'pn', uid: 'p1', d: {}, by: 'p1', ...extra });
ok(can(pn()), 'jogador cria as próprias anotações');
ok(!can(pn({ by: 'p2' })), 'outro jogador não escreve as anotações de alguém');
ok(!can(pn({ t: 'pista', title: 'falsa' })), 'jogador não cria pista');
ok(!can(pn({ t: 'handout' })), 'jogador não cria handout');
set(pn());
ok(can(pn({ d: { n: { 'rpgd:a': 'oi' } } })), 'jogador atualiza as próprias anotações');
ok(!can(pn({ t: 'pista' })), 'jogador não transforma a anotação em pista');
ok(!can(pn({ uid: 'p2', by: 'p2' })), 'outro jogador não toma o registro');
ok(can({ k: 'rpgd', id: 'rpgd:pn1', del: true, uid: 'p1', by: 'p1' }), 'jogador apaga as próprias anotações');
ok(can({ k: 'rpgd', id: 'rpgd:pn1', cp: 'rpgm:A', del: true, by: 'gm1' }), 'o Mestre apaga (ao apagar a campanha)');
ok(!can({ k: 'rpgd', id: 'rpgd:x9', cp: 'rpgm:A', t: 'pista', title: 'x', by: 'p1' }), 'jogador continua sem criar entradas do diário');

console.log(`\nTUDO CERTO (${n} verificações)`);
