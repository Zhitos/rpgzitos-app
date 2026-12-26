// Testes das contas da voz por proximidade. Rode com: npm run test:voz
import { fileURLToPath } from 'node:url';
const P = fileURLToPath(new URL('../renderer/rpg/', import.meta.url));
const { vozClean, somClean, vozDist, vozParedes, vozNivel, vozMesa, vozPessoa, vozToken, vozOuvintes, ambClean } = await import(P + 'voz.js');
const { blkPack, blkLoad, portas } = await import(P + 'fog.js');
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FALHOU:', msg); } else console.log('ok  ', msg); };

const cols = 30, rows = 20;
const mask = (...cells) => { const m = new Uint8Array(cols * rows); for (const [x, y] of cells) m[y * cols + x] = 1; return m; };
const col = (x) => Array.from({ length: rows }, (_, y) => [x, y]);
const at = (x, y, sz = 1) => ({ x, y, sz });
const voz = vozClean({ on: true });

ok(voz.r === 12 && voz.w === 'abafa' && !vozClean(null).on && vozClean({ r: 9999 }).r === 60, 'ajuste vazio ou absurdo vira um válido');
ok(somClean({ s: 'snd:1', v: 7, a: 99 }).v === 1 && somClean({ s: 'snd:1', a: 99 }).a === 1 && somClean({}) === null, 'som de criatura é conferido');
ok(vozDist(at(0, 0), at(4, 0)) === 6 && vozDist(at(0, 0), at(1, 0, 3)) < vozDist(at(0, 0), at(3, 0)) + 0.01, 'distância em metros; criatura grande conta da beira');

const open = { cols, rows, w: null };
const g = (d) => vozNivel(voz, open, at(0, 5), at(d, 5)).g;
ok(g(1) === 1 && g(2) === 1, 'perto: volume cheio');
ok(g(4) < 1 && g(6) < g(4) && g(7) < g(6) && g(7) > 0, 'mais longe: mais baixo');
ok(g(8) === 0 && g(20) === 0, 'além do alcance: silêncio');
ok(vozNivel(voz, open, at(0, 5), at(4, 5)).lp === 0, 'sem parede o som é limpo');

const wall = { cols, rows, w: mask(...col(3)) };
const a = vozNivel(voz, wall, at(2, 5), at(4, 5));
ok(a.lp > 0 && a.g > 0 && a.g < 1, 'atrás da parede: abafado e mais baixo');
ok(vozNivel({ ...voz, w: 'bloqueia' }, wall, at(2, 5), at(4, 5)).g === 0, 'parede que bloqueia: silêncio');
ok(vozNivel(voz, wall, at(1, 5), at(2, 5)).lp === 0, 'mesmo lado da parede: limpo');
ok(vozParedes(mask(...col(3), ...col(4)), cols, rows, at(1, 5), at(7, 5)) === 1, 'parede grossa conta como uma');
ok(vozParedes(mask(...col(3), ...col(5)), cols, rows, at(1, 5), at(7, 5)) === 2, 'duas paredes separadas contam como duas');
ok(vozParedes(mask([3, 5], [4, 4]), cols, rows, at(3, 4), at(4, 5)) === 1, 'canto fechado entre duas paredes também abafa');
ok(vozParedes(mask([3, 5]), cols, rows, at(3, 4), at(4, 5)) === 0, 'uma quina só não abafa');
let sim = true;
const rnd = (n) => Math.floor(Math.random() * n);
for (let i = 0; i < 3000; i++) {
  const w = new Uint8Array(cols * rows).map(() => (Math.random() < 0.2 ? 1 : 0));
  const p = at(rnd(cols), rnd(rows)), q = at(rnd(cols), rnd(rows));
  if (vozParedes(w, cols, rows, p, q) !== vozParedes(w, cols, rows, q, p)) sim = false;
}
ok(sim, 'os dois lados ouvem igual (3000 mapas sorteados)');

// --- quem participa
const cp = 'rpgm:A';
const recs = [
  { k: 'rpgs', id: 'rpgs:' + cp, cp, map: { cols, rows }, blk: blkPack({}, cols, mask(...col(3)), mask(...col(10))), voz: { on: true, r: 12 } },
  { k: 'rpgn', id: 'rpgn:2', cp, map: { cols, rows } },
  ...['ana', 'beto', 'caio', 'dora'].map((u) => ({ k: 'rpgc', id: 'c:' + u, cp, uid: u, d: {} })),
  { k: 'rpgk', id: 't:ana', cp, cid: 'c:ana', uid: 'ana', x: 9, y: 5 },
  { k: 'rpgk', id: 't:beto', cp, cid: 'c:beto', uid: 'beto', x: 11, y: 5 },
  { k: 'rpgk', id: 't:caio', cp, cid: 'c:caio', uid: 'caio', sc: 'rpgn:2', x: 9, y: 5 },
  { k: 'rpgk', id: 't:bicho', cp, npc: { n: 'Zumbi' }, x: 1, y: 5, som: { s: 'snd:1', lp: true } },
];
const src = { get: (id) => recs.find((r) => r.id === id) || null, all: (k) => recs.filter((r) => r.k === k) };
const mesa = vozMesa(cp, src);
const gm = (u) => u === 'mestre';
const ouve = (eu, p, euCp = cp, pCp = cp) => vozPessoa(mesa, cp, gm, { uid: eu, cp: euCp }, { uid: p, cp: pCp });
ok(ouve('ana', 'beto').g > 0.5 && ouve('ana', 'beto').lp === 0, 'perto, com um objeto no meio: ouve limpo');
ok(ouve('ana', 'caio').g === 0, 'em outra cena: não ouve');
ok(ouve('ana', 'mestre') === null && ouve('mestre', 'ana') === null, 'o Mestre é ouvido e ouve normalmente');
ok(ouve('ana', 'beto', cp, '') === null && ouve('ana', 'beto', '', cp) === null, 'quem está fora da mesa fala e ouve normalmente');
ok(ouve('ana', 'dora') === null, 'sem personagem no mapa: normal');
const off = vozMesa(cp, { ...src, get: (id) => (id === 'rpgs:' + cp ? { ...recs[0], voz: { on: false } } : src.get(id)) });
ok(vozPessoa(off, cp, gm, { uid: 'ana', cp }, { uid: 'caio', cp }) === null, 'desligada: todos normais');
const bicho = mesa.toks.find((t) => t.id === 't:bicho');
const n1 = vozToken(mesa, cp, gm, { uid: 'ana', cp }, bicho, 2);
ok(n1.g > 0 && n1.lp > 0, 'som da criatura chega abafado do outro lado da parede');
ok(vozToken(mesa, cp, gm, { uid: 'ana', cp }, bicho, 0.5).g === 0, 'som baixo não chega tão longe');
ok(vozToken(mesa, cp, gm, { uid: 'mestre', cp }, bicho).g === 1, 'o Mestre ouve a criatura inteira');

// --- sussurro, grito, rádio, Mestre falando pela criatura, criaturas que ouvem, portas
const com = (patch) => vozMesa(cp, { ...src, get: (id) => (id === 'rpgs:' + cp ? { ...recs[0], voz: { on: true, r: 12, ...patch } } : src.get(id)) });
const fala = (m, eu, p, tom = '') => vozPessoa(m, cp, gm, { uid: eu, cp }, { uid: p, cp, tom });
recs.push({ k: 'rpgc', id: 'c:eli', cp, uid: 'eli', d: {} }, { k: 'rpgk', id: 't:eli', cp, cid: 'c:eli', uid: 'eli', x: 20, y: 5 });
ok(fala(com({}), 'ana', 'eli').g === 0 && fala(com({}), 'ana', 'eli', 'gri').g > 0, 'o grito chega aonde a voz normal não chega');
ok(fala(com({ gr: false }), 'ana', 'eli', 'gri').g === 0, 'sem a permissão do Mestre, gritar não muda nada');
recs.find((r) => r.id === 't:beto').x = 13;
ok(fala(com({}), 'ana', 'beto').g > 0 && fala(com({}), 'ana', 'beto', 'sus').g === 0, 'o sussurro só chega a quem está bem perto');
recs.find((r) => r.id === 't:beto').x = 11;
const rad = com({ rad: ['c:ana', 'c:caio', 'c:beto'] });
ok(fala(rad, 'ana', 'caio').rd && fala(rad, 'ana', 'caio').hp > 0, 'com rádio se ouve até em outra cena');
ok(!fala(rad, 'ana', 'beto').rd && fala(rad, 'ana', 'eli').g === 0, 'de perto ouve a pessoa, e quem não tem rádio fica de fora');
const f = com({ r: 15, fala: { t: 't:bicho', u: 'mestre' } });
ok(fala(f, 'ana', 'mestre').lp > 0 && fala(f, 'eli', 'mestre').g === 0, 'a voz do Mestre sai da criatura, com distância e parede');
ok(fala(com({ fala: { t: 't:sumiu', u: 'mestre' } }), 'eli', 'mestre') === null && fala(com({ fala: { t: 't:bicho', u: 'outro' } }), 'eli', 'mestre') === null, 'criatura apagada, ou outro Mestre falando por ela: voz normal');
const ids = (m, uid, tom) => vozOuvintes(m, { uid, tom }).map((x) => x.t.id).join();
ok(ids(com({ r: 15 }), 'ana', '') === 't:bicho' && ids(com({ r: 15 }), 'ana', 'sus') === '' && ids(com({ r: 15 }), 'eli', '') === '', 'a criatura ouve quem fala perto, e não quem sussurra ou está longe');
ok(portas({ d: [[3, 5, 0], [1, 1, 9], 'x', [2, -1, 0], [4, 4, 1, 'extra']] }).length === 2 && portas(null).length === 0, 'portas inválidas são descartadas');
const aberta = blkLoad(blkPack({ d: [[3, 5, 1]] }, cols, (() => { const m = mask(...col(3)); m[5 * cols + 3] = 0; return m; })(), mask()), cols, rows);
ok(vozNivel(voz, aberta, at(2, 5), at(4, 5)).lp === 0 && vozNivel(voz, aberta, at(2, 9), at(4, 9)).lp > 0, 'porta aberta deixa o som passar limpo; a parede ao lado continua abafando');
ok(ambClean({ s: 'snd:1' }).v === 0.5 && ambClean({ v: 1 }) === null, 'som ambiente é conferido');

console.log(fails ? `\n${fails} falha(s)` : '\ntudo certo');
process.exit(fails ? 1 : 0);
