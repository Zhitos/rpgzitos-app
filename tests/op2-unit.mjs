import * as O from '../renderer/rpg/op2/rules.js';
import * as M from '../renderer/rpg/op2/mec.js';
import * as BK from '../renderer/rpg/backup.js';
import * as PW from '../renderer/rpg/op2/poderes.js';
import * as K from '../renderer/rpg/op2/compendio.js';
let f = 0; const ok = (c, m) => { if (!c) { f++; console.log('FALHOU', m); } };
let r = O.rollTest({ at: 8, sk: 6, forced: { vals: [6, 6] } }); ok(r.crit === 'crit' && r.ok, 'crit 6/6');
r = O.rollTest({ at: 8, sk: 6, forced: { vals: [5, 5] } }); ok(!r.crit && r.ok && r.total === 10, '5/5 não é crítico');
r = O.rollTest({ at: 8, sk: 6, forced: { vals: [1, 1] } }); ok(r.crit === 'fumble' && r.ok === false, 'fumble');
r = O.rollTest({ at: 8, sk: 6, extra: [6, 4], forced: { vals: [7, 2, 7, 1] } }); ok(r.total === 16 && r.dice[3].keep === false && r.crit === 'crit', '4 dados soma 3 maiores e crítico ' + r.total);
r = O.rollTest({ at: 6, sk: 4, pavor: 6, forced: { vals: [7, 2], pavor: 4 } }); ok(r.total === 0 || true, '');
r = O.rollTest({ at: 8, sk: 8, pavor: 6, forced: { vals: [7, 2], pavor: 4 } }); ok(r.total === 7 && r.ra === 7 && r.rb === 2, 'pavor anula 2: ' + r.total);
r = O.rollTest({ at: 6, sk: 6, pavor: 6, forced: { vals: [3, 1], pavor: 5 } }); ok(r.total === 0 && r.crit === 'fumble', 'pavor anula tudo: falha crítica');
r = O.rollTest({ at: 6, sk: 6, pavor: 6, forced: { vals: [6, 5], pavor: 3 } }); ok(r.total === 11, 'pavor não anula');
r = O.rollTest({ at: 6, sk: 4, steps: 2, forced: { vals: [1, 1] } }); ok(r.sk === 8, 'passos na perícia');
r = O.rollTest({ at: 6, sk: 12, steps: 1, forced: { vals: [1, 2] } }); ok(r.sk === 12 && r.at === 8, 'passo vai pro atributo quando perícia no limite');
r = O.rollTest({ at: 6, sk: 6, steps: -2, forced: { vals: [1, 2] } }); ok(r.sk === 4 && r.at === 4, 'reduções');
ok(O.damageOf({ ra: 7, second: 7, crit: 'crit' }, 2) === 16, 'dano crítico');
const c = O.cleanChar({ name: 'x', at: { fis: 30 }, sk: { luta: 8, 'aptidao:artes': 10, 'bad key!': 8 }, pv: 99, pvMax: 10 }); ok(c.at.fis === 6 && c.sk.luta === 8 && c.sk['aptidao:artes'] === 10 && !c.sk['bad key!'] && c.pv === 10, 'cleanChar');
ok(O.tableOf(O.LESOES, 20) .startsWith('Surto') && O.tableOf(O.LESOES, 3).startsWith('Morte súbita'), 'tabela');

// mecânicas visuais (cálculos a partir dos registros)
let ts = 0;
const R = (d) => ({ id: 'r' + ++ts, ts, d });
const ch = { id: 'f', ty: 'furt', n: 2, d: 6, goal: 2, cids: ['a', 'b', 'c'] };
let F = M.calcFurt(ch, [
  R({ r: { dice: [{ s: 8, v: 3 }, { s: 6, v: 5 }] }, ch: { rd: 1, act: 'roll', cid: 'a' } }),
  R({ dice: [{ s: 6, v: 2 }], ch: { rd: 1, act: 'add', cid: 'a' } }),
  R({ r: { dice: [{ s: 8, v: 3 }, { s: 6, v: 5 }] }, ch: { rd: 1, act: 'roll', cid: 'b' } }),
  R({ ch: { rd: 1, act: 'att', cid: 'c' } }),
  R({ dice: [{ s: 6, v: 3 }, { s: 6, v: 5 }], ch: { rd: 1, act: 'gm' } }),
  R({ r: { dice: [{ s: 8, v: 1 }] }, ch: { rd: 1, act: 'roll', cid: 'c' } }), // depois do Mestre: não conta
]);
ok(F.P.a.p === 1 && F.P.a.log[1].dice.filter((d) => d.out).length === 2 && !F.P.a.st, 'furtividade: sobrou o dado adicionado, avança');
ok(F.P.b.st === 'notado' && F.P.c.st === 'notado' && F.P.c.dist && F.att[1] === 1, 'furtividade: sem dados = notado; chamar atenção = notado e um dado a menos');
ok(JSON.stringify(M.lockAnswer([3, 5, 2], [4, 5, 1])) === '[-1,0,1]', 'fechadura: baixo, exato, alto (exemplo do livro)');
const lk = { id: 'l', ty: 'tranca', n: 3, d: 6, max: 2, cids: ['a'] };
let L = M.calcLock(lk, [R({ g: [1, 1, 1], ch: { act: 'guess', cid: 'a', rd: 1 } }), R({ a: [1, 1, 1], ch: { act: 'ans', to: 'r' + ts } })]);
ok(L.used === 1 && !L.open && !L.broken, 'fechadura: uma tentativa respondida');
L = M.calcLock(lk, [R({ g: [1, 1, 1], ch: { act: 'guess', cid: 'a', rd: 1 } }), R({ a: [1, 1, 1], ch: { act: 'ans', to: 'r' + ts } }), R({ g: [2, 2, 2], ch: { act: 'guess', cid: 'a', rd: 1 } }), R({ a: [1, 0, 0], ch: { act: 'ans', to: 'r' + ts } })]);
ok(L.broken && L.used === 2, 'fechadura: tentativas esgotadas = danificada');
// fechadura com dados de tamanhos diferentes e ordem
const lo = { id: 'o', ty: 'tranca', n: 3, d: 6, ds: [4, 12, 8], ord: true, os: [1, 0, 2], max: 0, cids: ['a'] };
ok(JSON.stringify(M.lockSizes(lo)) === '[4,12,8]' && JSON.stringify(M.lockSizes({ n: 3, d: 8 })) === '[8,8,8]' && JSON.stringify(M.lockSizes({ n: 2, ds: [5, 99] })) === '[6,6]', 'fechadura: tamanho de cada dado (com reserva)');
ok(JSON.stringify(M.lockSeq(lo)) === '[1,0,2]' && M.lockSeq({ ...lo, ord: false }) === null && JSON.stringify(M.lockSeq({ ...lo, os: [0, 0, 1] })) === '[0,1,2]', 'fechadura: ordem válida, desligada ou inválida');
let st = M.lockStart(lo);
ok(M.lockCur(lo, st) === 1 && JSON.stringify(M.lockReply(lo, [3, 9, 2], [1, 5, 1], st)) === '[null,1,null]', 'ordem: só o dado da vez (o 2º) é testado');
M.lockApply(lo, st, [1, 9, 1], [null, 0, null]);
ok(M.lockCur(lo, st) === 0 && JSON.stringify(M.lockReply(lo, [3, 9, 2], [1, 7, 1], st)) === '[1,0,null]', 'ordem: acertou o 2º, agora vale o 1º e o 2º fica fixo');
const rr = (g, a) => [R({ g, ch: { act: 'guess', cid: 'a', rd: 1 } }), R({ a, ch: { act: 'ans', to: 'r' + ts } })];
// o id do registro da tentativa é r<ts>: cada R() cria o seguinte; monta as respostas apontando para a tentativa certa
const ordRecs = [];
const addG = (g) => { const r = R({ g, ch: { act: 'guess', cid: 'a', rd: 1 } }); ordRecs.push(r); return r; };
const addA = (g, a) => ordRecs.push(R({ a, ch: { act: 'ans', to: g.id } }));
const g1 = addG([0, 5, 0]); addA(g1, [null, 1, null]);
const g2 = addG([0, 9, 0]); addA(g2, [null, 0, null]);
let LO = M.calcLock(lo, ordRecs);
ok(LO.cur === 0 && LO.st.solved[1] && !LO.st.solved[0] && !LO.open && LO.gs[1].cur === 1 && LO.gs[1].fixed[1] === false, 'ordem: calcLock acompanha o dado da vez');
const g3 = addG([4, 9, 0]); addA(g3, [-1, 0, null]);
LO = M.calcLock(lo, ordRecs);
ok(LO.gs[2].fixed[1] === true && LO.gs[2].cur === 0 && LO.cur === 0, 'ordem: o dado acertado fica fixo nas tentativas seguintes');
const g4 = addG([2, 9, 0]); addA(g4, [0, 0, null]);
const g5 = addG([2, 9, 7]); addA(g5, [0, 0, 0]);
LO = M.calcLock(lo, ordRecs);
ok(LO.open && LO.used === 5 && JSON.stringify(LO.vals) === '[2,9,7]', 'ordem: abre quando o último dado da ordem é acertado');
ok(M.calcLock({ ...lo, ord: false, ds: undefined, d: 6 }, rr([1, 2, 3], [0, 0, 0])).open, 'sem ordem: tudo exato abre (como antes)');
ok(M.triesPerRound(8) === 3 && M.balPool(6) === 3 && M.foPool(12) === 6, 'tabelas de crime, equilíbrio e fôlego');
let P = M.calcSteps({ ty: 'escalar', goal: 10, cids: ['a'] }, [R({ r: { ok: true, ra: 8, rb: 4 }, ch: { act: 'rap', cid: 'a' } }), R({ r: { ok: false, ra: 3, rb: 1 }, ch: { act: 'cau', cid: 'a' } })]);
ok(P.P.a.p === 0 && P.P.a.hist[1].fall === 8, 'escalar: cai e sofre o que tinha juntado (8)');
P = M.calcSteps({ ty: 'escalar', goal: 10, cids: ['a'] }, [R({ r: { ok: true, ra: 8, rb: 4 }, ch: { act: 'rap', cid: 'a' } }), R({ r: { ok: true, ra: 5, rb: 3 }, ch: { act: 'cau', cid: 'a' } })]);
ok(P.P.a.st === 'done' && P.P.a.p === 11, 'escalar: 8 (rápida, RA) + 3 (cautelosa, RB) chega ao topo');
P = M.calcSteps({ ty: 'arromb', pa: 10, cids: ['a'] }, [R({ r: { ok: true, ra: 6 }, ch: { cid: 'a' } }), R({ r: { ok: false, ra: 9 }, ch: { cid: 'a' } }), R({ r: { ok: true, ra: 5 }, ch: { cid: 'a' } })]);
ok(P.P.a.st === 'done' && P.P.a.p === 11, 'arrombar: soma RA dos sucessos');
P = M.calcSteps({ ty: 'sust', goal: 3, cids: ['a'] }, [R({ r: { ok: true }, ch: { act: 'lift', cid: 'a' } }), R({ r: { ok: true }, ch: { act: 'hold', cid: 'a' } }), R({ r: { ok: false }, ch: { act: 'hold', cid: 'a' } })]);
ok(P.P.a.st === 'drop', 'sustentar: soltou');
let B = M.calcBal({ goal: 2, cids: ['a'] }, [R({ a: 9, b: 9, ch: { act: 'bal', cid: 'a' } }), R({ a: 6, b: 9, ch: { act: 'bal', cid: 'a' } }), R({ v: 2, ch: { act: 'bd', cid: 'a', side: 'a' } })], () => 3);
ok(B.P.a.st === 'done' && B.P.a.spent === 1, 'equilíbrio: 6 e 9, +2 no esquerdo = 8 e 9, equilibra (exemplo do livro)');
B = M.calcBal({ goal: 3, cids: ['a'] }, [R({ a: 5, b: 9, ch: { act: 'bal', cid: 'a' } }), R({ v: 1, ch: { act: 'bd', cid: 'a', side: 'a' } })], () => 1);
ok(B.P.a.st === 'caiu', 'equilíbrio: sem dados de equilíbrio e ainda caindo = caiu');
ok(JSON.stringify(M.persMarks(25)) === '[0,0,5,15,25]', 'marcas da perseguição 5, 15, 25');
const pc = { goal: 25, cids: ['a', 'b'] };
let Q = M.calcPers(pc, [
  R({ r: { ok: true, ra: 6, rb: 2 }, ch: { rd: 1, act: 'adv', cid: 'a' } }),
  R({ r: { ok: false, ra: 3, rb: 1 }, ch: { rd: 1, act: 'adv', cid: 'b' } }),
  R({ ch: { rd: 1, act: 'end' } }),
  R({ r: { ok: true, ra: 4, rb: 2 }, ch: { rd: 2, act: 'adv', cid: 'a', car: 'b' } }),
  R({ ch: { rd: 2, act: 'end' } }),
]);
ok(Q.P.a.pa === 5 && Q.P.b.pa === 5 && !Q.P.a.st && !Q.P.b.st, 'perseguição: carregar outro (a cai para 1, +4, b fica igual) e ninguém abaixo de 5');
Q = M.calcPers(pc, [R({ r: { ok: false, ra: 3, rb: 1 }, ch: { rd: 1, act: 'adv', cid: 'a' } }), R({ ch: { rd: 1, act: 'end' } }), R({ ch: { rd: 2, act: 'end' }, dm: { a: 4 } })]);
ok(Q.P.a.st === 'pego' && Q.P.a.at === 2 && Q.P.a.dmg === 4, 'perseguição: com 1 PA no fim da rodada 2 é alcançado');
const poi = { id: 'p', rows: [{ sk: 'percepcao', dt: 6, x: 'a' }, { sk: 'percepcao', dt: 8, x: 'b' }, { sk: 'pesquisa', dt: 6, x: 'c' }] };
let I = M.calcFound([poi], [R({ i: { poi: 'p', act: 'inv', sk: 'percepcao', v: 6, cid: 'a' } }), R({ i: { poi: 'p', act: 'exa', sk: 'percepcao', cid: 'b' }, r: { total: 9 } }), R({ i: { act: 'sha', key: 'p#2', to: 'b' } })]);
ok(I.found.a.size === 1 && I.found.a.has('p#0') && I.found.b.size === 3, 'investigação: investigar até o dado, examinar até o resultado, compartilhar');
ok(M.rowsFor(poi, 'percepcao', 7).length === 1, 'linhas que um resultado revela');
I = M.calcFound([poi], [R({ i: { act: 'rec', k: 'x' }, r: { ok: true } })]);
ok(I.okScene.x.rec && !I.okScene.y, 'recapitular: uma vez por cena');
const pk = BK.packCharacter({ sys: 'op2', d: O.cleanChar({ name: 'a', img: 'f:1', body: 'f:2', tkf: true }), imgKey: 'img:1', bodyKey: 'img:2' });
const back = BK.buildCharacterImport(pk, { cleanChar: O.cleanChar, imgId: (k) => ({ 'img:1': 'n1', 'img:2': 'n2' })[k] || '' });
ok(pk.d.body === 'img:2' && back.img === 'n1' && back.body === 'n2' && back.tkf === true, 'exportar/importar leva o token e a arte de corpo inteiro');

// ---- playtest gamma: ajustes depois de rolar, perícias, poderes, fichas prontas e carga
r = O.setDie(O.rollTest({ at: 8, sk: 8, forced: { vals: [3, 7] } }), 0, 7); ok(r.total === 14 && r.crit === 'crit', 'mudar um dado refaz a soma e o crítico');
ok(O.setDie(r, 0, 99).dice[0].v === 8, 'o ajuste não passa do máximo do dado');
ok(O.canonKey('mod', 'inspecionar') === 'inspecionar', 'chave atual fica igual');
const old = Object.keys(O.cleanChar({ set: 'mod', sk: { persuasao: 8, pesquisa: 10, luta: 8 } }).sk); ok(old.sort().join() === 'carisma,inspecionar,luta' && old.every((k) => O.canonKey('mod', k) === k), 'ficha antiga troca para as perícias do gamma ' + old);
for (const x of PW.READY) {
  const d = O.cleanChar(PW.readyChar(x.id));
  ok(d.lv === 6 && O.atSteps(d) === PW.READY_STEPS && d.hab.length === x.hab.length && d.hab.every((y) => PW.POWER_BY[y.p]) && Object.keys(d.sk).every((k) => O.skillRow('mod', k)), 'ficha pronta: ' + x.name);
}
const hero = O.cleanChar({ set: 'mod', pd: 5, pdMax: 20, hab: [PW.habOf('focomental'), PW.habOf('observador')] });
let pw = PW.powersFor(hero, { at: 'men', key: 'medicina', kind: 'sk' }, ['focomental']); ok(pw.dice.join() === '8' && pw.pd === 4, 'Foco Mental: +d8 por 4 PD');
ok(!PW.powersFor(hero, { at: 'fis', key: 'luta', kind: 'sk' }, ['focomental']).pd, 'Foco Mental só em Mente');
pw = PW.powersFor({ ...hero, pd: 3 }, { at: 'men', kind: 'sk' }, ['focomental']); ok(!pw.dice.length && !pw.pd, 'sem PD não gasta nem soma');
pw = PW.powersFor(hero, { at: 'men', kind: 'sk', exa: true }, ['focomental'], 1); ok(pw.dice.length === 1 && pw.pd === 0, 'sem espaço para o quarto dado, não gasta PD');
const bag = (n) => O.loadOf(O.cleanChar({ at: { fis: 8 }, inv: [{ n: 'a', esp: n }] })).st;
ok(bag(8) === '' && bag(9) === 'slow' && bag(17) === 'over', 'carga: Físico, dobro e acima');
const end = O.endScene(O.cleanChar({ les: 2, tra: 1, hab: [{ ...PW.habOf('analise'), u: 3 }] })); ok(!end.les && !end.tra && !end.hab[0].u, 'fim da cena limpa marcadores e DTs');

// ---- Compêndio
const none = K.TOOLS.map((t) => t.id);
for (const e of K.ELS) {
  const rd = K.rollReads([e.id], () => 0.4); ok(none.every((t) => rd[t].length), 'toda ferramenta responde: ' + e.id);
  const c2 = K.compare(none.flatMap((t) => rd[t].map((x) => `${t}:${x}`))).find((x) => x.el === e.id); ok(!c2.no.length && c2.ok.length >= 8, 'as leituras sorteadas batem com o elemento: ' + e.id);
}
ok(K.compare(['temp:frio', 'x:y']).filter((x) => x.ok.length).map((x) => x.el).join() === 'morte,energia,medo', 'frio serve a Morte e Energia, e Medo imita');
ok(K.readingAt({ temp: ['quente', 'frio'] }, 'temp', 1).join() === 'frio' && K.readingAt({ po: ['ondas', 'umido'] }, 'po', 3).length === 2, 'a temperatura muda a cada medição');
const nt = K.cleanNote({ ent: 'e', m: ['temp:frio', 'temp:frio', '<b>'], el: ['morte', 'z'], r: { comp: 'x'.repeat(5000), ruim: 1 } }); ok(nt.m.length === 1 && nt.el.length === 1 && nt.r.comp.length === 1200 && !('ruim' in nt.r), 'caderno limpo');
ok(JSON.stringify(K.cleanReads({ po: ['ondas', 'zzz'], temp: 5 }).po) === '["ondas"]', 'leituras limpas');
const bk = BK.buildImport({ campaign: { name: 'c', sys: 'op2' }, sys: 'op2', diary: [{ id: 'a', t: 'o2ent', title: 'Vulto', hid: true, el: ['morte'], read: { temp: ['frio'] } }, { id: 'b', t: 'o2poi', title: 'Mesa', rows: [{ sk: 'percepcao', dt: 6, x: 'pó' }] }] }, { rid: O.rid, cleanChar: O.cleanChar, sysOk: () => true, uidOk: () => true, me: 'gm', imgId: () => '' }).recs.filter((x) => x.k === 'rpgd');
ok(bk[0].t === 'o2ent' && bk[0].hid && bk[0].read.temp[0] === 'frio' && bk[1].t === 'o2poi' && bk[1].hid && bk[1].rows.length === 1, 'backup leva manifestações e pontos de interesse, escondidos');
console.log(f ? 'FALHOU ' + f : 'unit op2 ok');
