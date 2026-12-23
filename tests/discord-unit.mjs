// Importação do Discord: quem vê e quem escreve em cada canal tem que dar igual ao Discord. As funções saem direto do
// renderer/app.js e são comparadas com a regra oficial de permissões do Discord em servidores sorteados.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
const cut = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  assert(i >= 0 && j > i, 'não achei o trecho: ' + a);
  return src.slice(i, j);
};
const code = [
  cut('const P = {', 'const PERM_LABELS'),
  cut('const ALL_PERMS', 'let deniedRecs'),
  cut('const groupOwner', '// modo lento'),
  cut('const grpRec', '\n'),
  cut('const fixName', '\n'),
  cut('const DC_TEXT', 'async function readDiscordTemplate'),
  cut('// permissões do Discord (bits)', "$('#btnDcAccess').onclick"),
].join('\n');
function app() {
  const recs = new Map();
  let n = 0;
  const env = {
    recs,
    me: { id: 'dono' },
    all: (k) => [...recs.values()].filter((r) => r.k === k && !r.del),
    put: (r) => recs.set(r.id, JSON.parse(JSON.stringify(r))),
    randId: () => 'x' + ++n,
    store: { del() {} },
    R: { hash: 'h' },
    toast() {},
    cleanHex: (x) => x,
  };
  recs.set('grp', { k: 'grp', id: 'grp', name: 'S', owner: 'dono' });
  recs.set('c:geral', { k: 'ch', id: 'c:geral', type: 'text', name: 'geral', order: 0 });
  recs.set('c:sala', { k: 'ch', id: 'c:sala', type: 'voice', name: 'Sala', order: 0 });
  const api = new Function(...Object.keys(env), `${code}\nreturn { P, ALL_PERMS, chCan, canSeeChannel, isPrivate, applyDiscordTemplate, applyDiscordAccess };`)(...Object.values(env));
  return { ...api, ...env };
}
const bit = (...l) => String(l.reduce((s, b) => s | (1n << BigInt(b)), 0n));
const ADMIN = 3, VIEW = 10, SEND = 11;
// regra oficial: base (@everyone + cargos) -> @everyone do canal -> cargos do canal (negar, depois permitir)
function discordCan(g, c, roleIds, b) {
  const B = 1n << BigInt(b);
  let p = 0n;
  for (const r of g.roles) if (r.id === 0 || roleIds.includes(r.id)) p |= BigInt(r.permissions);
  if (p & (1n << 3n)) return true;
  const of = (id) => c.permission_overwrites.find((o) => o.id === id && o.type === 0);
  const ev = of(0);
  if (ev) p = (p & ~BigInt(ev.deny)) | BigInt(ev.allow);
  let a = 0n, d = 0n;
  for (const id of roleIds) if (of(id)) (a |= BigInt(of(id).allow)), (d |= BigInt(of(id).deny));
  p = (p & ~d) | a;
  return !!(p & (1n << 10n)) && !!(p & B);
}
const check = (A, g, roleSets) => {
  let n = 0;
  for (const roleIds of roleSets) {
    const ids = roleIds.map((i) => A.all('role').find((r) => r.name === 'cargo' + i).id);
    A.put({ k: 'mem', id: 'mem:u', uid: 'u', roles: ids });
    for (const c of g.channels.filter((x) => x.type !== 4)) {
      const mine = A.all('ch').find((x) => x.name === c.name);
      const where = `${c.name} com cargos [${roleIds}]\n` + JSON.stringify(g);
      assert.equal(A.canSeeChannel('u', mine), discordCan(g, c, roleIds, VIEW), 'ver ' + where);
      assert.equal(A.chCan('u', mine, A.P.SendMessage), discordCan(g, c, roleIds, SEND), 'escrever ' + where);
      n += 2;
    }
  }
  return n;
};
const ow = (id, allow, deny, type = 0) => ({ id, type, allow: bit(...allow), deny: bit(...deny) });
const sample = {
  name: 'Mesa', description: '',
  roles: [
    { id: 0, name: '@everyone', permissions: bit(VIEW, SEND) },
    { id: 1, name: 'cargo1', permissions: '0' },
    { id: 2, name: 'cargo2', permissions: bit(ADMIN) },
    { id: 3, name: 'cargo3', permissions: bit(28, 4) },
  ],
  channels: [
    { id: 1, type: 4, name: 'Mestre', position: 0, parent_id: null, permission_overwrites: [ow(0, [], [VIEW]), ow(1, [VIEW], [])] },
    { id: 2, type: 0, name: 'segredos', position: 0, parent_id: 1, permission_overwrites: [ow(0, [], [VIEW]), ow(1, [VIEW], [])] },
    { id: 3, type: 0, name: 'aberto-na-categoria', position: 1, parent_id: 1, permission_overwrites: [] },
    { id: 4, type: 0, name: 'avisos', position: 2, parent_id: null, permission_overwrites: [ow(0, [], [SEND])] },
    { id: 5, type: 0, name: 'so-uma-pessoa', position: 3, parent_id: null, permission_overwrites: [ow(0, [], [VIEW]), ow(9, [VIEW], [], 1)] },
    { id: 6, type: 2, name: 'Call do mestre', position: 0, parent_id: 1, permission_overwrites: [ow(0, [], [VIEW]), ow(1, [VIEW], [])] },
  ],
};
let total = 0;
{
  const A = app();
  A.applyDiscordTemplate(sample);
  const ch = (n) => A.all('ch').find((c) => c.name === n);
  total += check(A, sample, [[], [1], [2], [3], [1, 3]]);
  assert(A.isPrivate(ch('segredos')) && A.isPrivate(ch('Call do mestre')) && !A.isPrivate(ch('aberto-na-categoria')));
  assert.equal(ch('segredos').ow, undefined, 'canal sincronizado herda da categoria');
  assert(A.canSeeChannel('dono', ch('so-uma-pessoa')));

  // servidor importado pela versão antiga: sem permissões nos canais e com mensagens e membros
  const B = app();
  B.applyDiscordTemplate(sample);
  for (const c of [...B.all('ch'), ...B.all('cat')]) { const { ow: _, ...r } = c; B.put(r); }
  B.put({ ...B.all('role').find((r) => r.name === 'cargo3'), perms: B.P.ManageRole | B.P.ManagePermissions | B.P.ManageChannel });
  B.put({ k: 'ch', id: 'c:meu', type: 'text', name: 'criado-aqui', order: 99, ow: { '@all': { a: 0, d: 256 } } });
  const meu = JSON.stringify(B.recs.get('c:meu'));
  const r = B.applyDiscordAccess(sample);
  assert.deepEqual([r.done, r.priv, r.lost, r.missing], [5, 3, [], []]);
  assert.equal(JSON.stringify(B.recs.get('c:meu')), meu, 'canal que não está no modelo não muda');
  total += check(B, sample, [[], [1], [2], [3], [1, 3]]);
}
// servidores sorteados (com semente fixa)
let seed = 7;
const rnd = (n) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8) % n;
const some = () => [VIEW, SEND].filter(() => rnd(3) === 0);
for (let t = 0; t < 400; t++) {
  const hidden = rnd(2) === 0; // @everyone não vê canais no servidor inteiro
  const roles = [{ id: 0, name: '@everyone', permissions: bit(...(hidden ? [] : [VIEW]), ...(rnd(2) ? [SEND] : [])) }];
  for (let i = 1; i <= 3; i++) roles.push({ id: i, name: 'cargo' + i, permissions: bit(...some(), ...(rnd(12) ? [] : [ADMIN]), ...(rnd(6) ? [] : [28])) });
  const list = () => [0, 1, 2, 3].filter(() => rnd(2)).map((id) => { const a = some(); return ow(id, a, some().filter((b) => !a.includes(b))); });
  const channels = [{ id: 1, type: 4, name: 'Cat', position: 0, parent_id: null, permission_overwrites: list() }];
  for (let i = 2; i < 7; i++) channels.push({ id: i, type: i % 2 ? 0 : 2, name: 'canal' + i, position: i, parent_id: rnd(3) ? 1 : null, permission_overwrites: rnd(3) ? list() : channels[0].permission_overwrites });
  const g = { name: 'S', roles, channels };
  const A = app();
  A.applyDiscordTemplate(g);
  // com o @everyone sem ver canais, só um cargo por vez: com dois, "um libera no servidor e o outro nega no canal"
  // não tem como ser dito canal por canal
  total += check(A, g, hidden ? [[], [1], [2], [3]] : [[], [1], [2], [3], [1, 2], [2, 3], [1, 2, 3]]);
}
console.log(`ok   ${total} comparações com a regra do Discord`);
