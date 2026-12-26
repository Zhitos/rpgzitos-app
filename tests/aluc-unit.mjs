// Testes da alucinação individual e do relógio de tensão. Rode com: npm run test:aluc
import { fileURLToPath } from 'node:url';
const P = fileURLToPath(new URL('../renderer/rpg/', import.meta.url));
const { alOf, cleanAluc, alucDe, alucLoops, fica } = await import(P + 'aluc.js');
const { cleanRel, relogios, andar, fatias, FATIAS } = await import(P + 'relogio.js');
const { vozClean, vozMesa, vozPessoa, vozToken, vozOuvintes } = await import(P + 'voz.js');
const { flankers } = await import(P + 'rules.js');
const { packCampaign, buildImport } = await import(P + 'backup.js');
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FALHOU:', msg); } else console.log('ok  ', msg); };
const now = Date.now();
const ef = (o) => ({ id: 'abcdef', to: ['ana'], ts: now, by: 'gm', x: 'oi', ...o });

ok(alOf({ al: ['ana'] })?.[0] === 'ana' && alOf({ al: [] }) === null && alOf({}) === null && alOf({ al: 'ana' }) === null, 'token de verdade não é alucinação');
ok(cleanAluc(ef({ to: [] })) === null && cleanAluc(ef({ x: '' })) === null && cleanAluc(ef({ x: '', f: 'http://mal' })) === null, 'sem ninguém ou sem conteúdo não vale');
ok(cleanAluc(ef({ d: 0 })).d === 3 && cleanAluc(ef({ d: 0, m: 'vulto' })).d === 0 && cleanAluc(ef({ d: 999 })).d === 3, 'susto nunca fica preso na tela');
ok(cleanAluc(ef({ lp: true })).lp === false && cleanAluc(ef({ s: 'snd:1', lp: true, v: 9 })).v === 1, 'só repete se tiver som; volume no limite');
ok(alucDe([ef()], 'ana', now).length === 1 && alucDe([ef()], 'bia', now).length === 0, 'só quem foi escolhido recebe');
ok(alucDe([ef()], 'ana', now + 11 * 60e3).length === 0 && alucDe([ef({ m: 'vulto', d: 0 })], 'ana', now + 11 * 60e3).length === 1, 'o que dura segundos vence; o que fica, continua');
ok(alucLoops([ef({ s: 'snd:1', lp: true }), ef({ id: 'zzzzzz', s: 'snd:1' })], 'ana', now).length === 1 && alucLoops([ef({ s: 'snd:1', lp: true })], 'bia', now).length === 0, 'som repetindo só para quem foi escolhido');
ok(fica(cleanAluc(ef({ s: 'snd:1', lp: true }))) && !fica(cleanAluc(ef())), 'sabe o que fica até o Mestre tirar');

// som e voz
const recs = { 'rpgs:c': { voz: { on: true } }, ca: { uid: 'ana' }, cb: { uid: 'bia' } };
const toks = [{ id: 'a', cp: 'c', cid: 'ca', x: 5, y: 5 }, { id: 'b', cp: 'c', cid: 'cb', x: 6, y: 5 }, { id: 'v', cp: 'c', x: 5, y: 6, side: 'e', npc: {}, al: ['ana'], hid: true }];
const mesa = vozMesa('c', { get: (id) => recs[id], all: () => toks });
const gm = (u) => u === 'gm';
const como = (uid) => ({ uid, cp: 'c' });
ok(vozToken(mesa, 'c', gm, como('ana'), toks[2]).g === 1 && vozToken(mesa, 'c', gm, como('bia'), toks[2]).g === 0 && vozToken(mesa, 'c', gm, como('gm'), toks[2]).g === 1, 'som da criatura falsa: só quem a vê e o Mestre');
mesa.voz = vozClean({ on: false });
ok(vozToken(mesa, 'c', gm, como('bia'), toks[2]).g === 0, 'mesmo com a voz por proximidade desligada');
mesa.voz = vozClean({ on: true, fala: { t: 'v', u: 'gm' } });
ok(vozPessoa(mesa, 'c', gm, como('ana'), como('gm')).g === 1 && vozPessoa(mesa, 'c', gm, como('bia'), como('gm')).g === 0, 'o Mestre falando por ela: só quem a vê ouve');
ok(vozOuvintes(mesa, { uid: 'ana' }).length === 0, 'criatura falsa não ouve ninguém');

// flanco
const alvo = { id: 't', x: 5, y: 5, side: 'a' }, att = { id: 'm', x: 4, y: 5, side: 'e' }, par = { id: 'n', x: 6, y: 5, side: 'e' };
ok(flankers(att, alvo, [att, alvo, par]).length === 1 && flankers(att, alvo, [att, alvo, { ...par, tok: { al: ['ana'] } }]).length === 0, 'criatura falsa não ajuda a flanquear');

// relógio
const r = cleanRel({ id: 'abcd', n: ' Ritual ', t: 7, v: 99, on: 'sim' });
ok(r.t === 6 && r.v === 6 && r.on === false && r.n === 'Ritual', 'relógio torto vira um válido, e nasce escondido');
ok(andar({ ...r, v: 5 }, 1).encheu && !andar({ ...r, v: 6 }, 1).encheu && andar({ ...r, v: 0 }, -1).r.v === 0, 'enche uma vez só e não passa dos limites');
ok(FATIAS.every((t) => fatias(t).length === t) && fatias(4)[0].startsWith('M50 50L50.00 6.00A'), 'as fatias começam no alto');
ok(relogios({ l: Array.from({ length: 20 }, () => r) }).length === 6 && relogios(null).length === 0, 'até seis relógios');

// backup
const pack = packCampaign({ cp: { name: 'C' }, sys: 'op', state: { rel: { l: [{ ...r, x: 'segredo', on: true }] } }, scenes: [], chars: [], tokens: [{ id: 'v', x: 1, y: 1, npc: { n: 'Vulto' }, al: ['ana'] }], diary: [] });
const back = buildImport(JSON.parse(JSON.stringify(pack)), { rid: (n) => 'x'.repeat(n), cleanChar: (d) => d, sysOk: () => true, uidOk: () => true, me: 'gm' });
const st = back.recs.find((x) => x.k === 'rpgs'), tk = back.recs.find((x) => x.k === 'rpgk');
ok(st.rel.l[0].x === 'segredo' && st.rel.l[0].on && tk.hid === true && !tk.al, 'backup leva os relógios; a alucinação volta escondida, nunca visível a todos');

console.log(fails ? `${fails} falha(s)` : 'tudo certo');
process.exit(fails ? 1 : 0);
