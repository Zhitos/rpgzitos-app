// Testa quem pode silenciar quem na call (registro 'vm'), com as regras tiradas direto do renderer/app.js.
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
   const vm = (r) => { const by = r.by; switch (r.k) { ${cut("    case 'vm':", "    case 'q':")} } };
   return { P, hushOf, canHush, vm };`,
].join('\n');
const { P, hushOf, vm } = new Function('recs', code)(recs);

let n = 0;
const ok = (c, msg) => { assert(c, msg); n++; console.log('ok  ', msg); };
const set = (r) => recs.set(r.id, r);
const hush = (by, uid, x = {}) => vm({ k: 'vm', id: 'vm:' + uid, uid, m: 'mic', by, ...x });

set({ k: 'vm', id: 'vm:ana', uid: 'ana', m: 'all' });
ok(hushOf('ana') === '', 'grupo sem dono: silêncio não vale');
set({ k: 'grp', id: 'grp', owner: 'dono' });
set({ k: 'role', id: 'r:mod', order: 1, perms: P.MuteMembers });
set({ k: 'role', id: 'r:vip', order: 0, perms: 0 });
set({ k: 'mem', id: 'mem:mod', uid: 'mod', roles: ['r:mod'] });
set({ k: 'mem', id: 'mem:vip', uid: 'vip', roles: ['r:vip'] });
ok(hush('dono', 'ana') && hush('dono', 'mod') && hush('dono', 'vip'), 'o dono silencia qualquer um');
ok(hush('mod', 'ana'), 'quem tem o cargo silencia quem está abaixo');
ok(!hush('mod', 'vip') && !hush('mod', 'dono'), 'ninguém silencia quem está acima, nem o dono');
ok(!hush('ana', 'bia'), 'sem a permissão, não silencia');
ok(!hush('mod', 'mod', { del: true }) && !hush('ana', 'ana', { del: true }), 'ninguém desfaz o próprio silêncio');
ok(!vm({ k: 'vm', id: 'vm:dono', uid: 'ana', by: 'mod' }), 'o registro só vale com o id da própria pessoa');
ok(hushOf('ana') === 'all', "'all': não fala nem ouve");
set({ k: 'vm', id: 'vm:ana', uid: 'ana', m: 'mic' });
ok(hushOf('ana') === 'mic', "'mic': só não fala");
set({ k: 'vm', id: 'vm:ana', uid: 'ana', del: true });
ok(hushOf('ana') === '', 'desfeito: volta ao normal');
set({ k: 'vm', id: 'vm:dono', uid: 'dono', m: 'all' });
ok(hushOf('dono') === '', 'o dono nunca fica silenciado (nem se virou dono depois)');
set({ k: 'grp', id: 'grp', owner: 'dono', perms: P.MuteMembers });
ok(hush('ana', 'bia') && !hush('ana', 'mod'), 'liberado para todos: vale entre iguais, não contra cargos');
console.log(`\nTUDO CERTO (${n} verificações)`);
