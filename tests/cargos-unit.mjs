// Testa quem pode dar e tirar cargos (cartão do perfil e configurações do servidor), com as regras tiradas direto do renderer/app.js.
// O que o cartão libera (canGiveRole) tem de ser igual ao que os outros PCs aceitam (registro 'mem' em permitted).
import fs from 'node:fs';
import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
const cut = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  assert(i >= 0 && j > i, 'não achei o trecho: ' + a);
  return src.slice(i, j);
};
const recs = new Map();
const code = [
  cut('const P = {', 'const PERM_LABELS'),
  cut('const ALL_PERMS', 'const roleColorOf'),
  `const all = (k) => [...recs.values()].filter((r) => r.k === k && !r.del);
   const me = { id: 'eu' }, C = {};
   const put = (r) => recs.set(r.id, r);
   const mem = (r, cur) => { const by = r.by; switch (r.k) { ${cut("    case 'mem': {", "    case 'ban':")} } };
   return { P, canGiveRole, setRole, mem, rolesOf };`,
].join('\n');
const { P, canGiveRole, setRole, mem, rolesOf } = new Function('recs', code)(recs);

let n = 0;
const ok = (c, msg) => { assert(c, msg); n++; console.log('ok  ', msg); };
const set = (r) => (recs.set(r.id, r), r);
const alto = set({ k: 'role', id: 'r:alto', order: 0, perms: 0 });
const mod = set({ k: 'role', id: 'r:mod', order: 1, perms: P.ManageRole });
const kick = set({ k: 'role', id: 'r:kick', order: 2, perms: P.KickMembers | P.BanMembers });
const baixo = set({ k: 'role', id: 'r:baixo', order: 3, perms: 0 });
ok(!canGiveRole('dono', 'ana', baixo), 'servidor sem dono: não há cargos para dar');
set({ k: 'grp', id: 'grp', owner: 'dono' });
for (const [u, r] of [['vip', alto], ['mod', mod], ['mod2', mod], ['kick', kick]]) set({ k: 'mem', id: 'mem:' + u, uid: u, roles: [r.id] });

ok([alto, mod, kick, baixo].every((r) => canGiveRole('dono', 'ana', r) && canGiveRole('dono', 'dono', r)), 'o dono dá qualquer cargo, até para si');
ok(canGiveRole('mod', 'ana', baixo) && canGiveRole('mod', 'kick', kick), 'com "Gerenciar cargos": dá e tira os cargos abaixo do seu');
ok(!canGiveRole('mod', 'ana', mod) && !canGiveRole('mod', 'ana', alto), 'ninguém dá o próprio cargo nem um acima');
ok(!canGiveRole('mod', 'vip', baixo) && !canGiveRole('mod', 'mod2', baixo) && !canGiveRole('mod', 'dono', baixo), 'nem mexe em quem está acima ou no mesmo nível');
ok(!canGiveRole('kick', 'ana', baixo), 'Expulsar e Banir não bastam: precisa de "Gerenciar cargos"');

// o cartão e a regra que os outros PCs conferem concordam em todos os casos
const users = ['dono', 'vip', 'mod', 'mod2', 'kick', 'ana'];
for (const by of users) for (const uid of users) for (const r of [alto, mod, kick, baixo]) {
  const cur = recs.get('mem:' + uid);
  const s = new Set(cur?.roles || []);
  s.has(r.id) ? s.delete(r.id) : s.add(r.id);
  assert.equal(canGiveRole(by, uid, r), mem({ k: 'mem', id: 'mem:' + uid, uid, roles: [...s], by }, cur), `${by} -> ${uid}: ${r.id}`);
}
ok(true, 'o que o cartão libera é o que os outros PCs aceitam');

setRole('ana', 'r:baixo', true);
set({ k: 'mem', id: 'mem:ana', uid: 'ana', roles: ['r:baixo', 'r:kick'] }); // outra pessoa deu mais um
setRole('ana', 'r:baixo', false);
ok(rolesOf('ana').map((r) => r.id).join() === 'r:kick', 'tirar um cargo não desfaz o que outra pessoa deu no meio tempo');
console.log(`\n${n} testes ok`);
