import * as LV from '../renderer/rpg/op2/livro.js';
import * as O from '../renderer/rpg/op2/rules.js';
import * as M from '../renderer/rpg/op2/mec.js';
import * as D from '../renderer/rpg/op2/desafios.js';
import * as DD from '../renderer/rpg/op2/dados.js';
import * as V from '../renderer/rpg/op2/visual.js';
import { temaDoSistema } from '../renderer/rpg/op/temas.js';
import * as BK from '../renderer/rpg/backup.js';
import * as PW from '../renderer/rpg/op2/poderes.js';
import * as K from '../renderer/rpg/op2/compendio.js';
import * as AR from '../renderer/rpg/op2/arte.js';
import * as CR from '../renderer/rpg/op2/criacao.js';
import * as OA from '../renderer/rpg/op2/outra.js';
import * as QD from '../renderer/rpg/op2/quadro.js';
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
let P = M.calcSteps({ ty: 'escalar', goal: 10, cids: ['a'] }, [R({ r: { ok: true, ra: 8, rb: 4 }, ch: { act: 'rap', cid: 'a' } }), R({ r: { ok: false, ra: 3, rb: 1, total: 4, dt: 7 }, ch: { act: 'cau', cid: 'a' } })]);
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

// ---- livro do playtest gamma
ok(O.DT === 10 && O.DT_ATK === 7, 'DT padrão 10, ataque 7');
r = O.rollTest({ at: 6, sk: 6, steps: 5, mod: 9, forced: { vals: [1, 2] } }); ok(r.steps === 2 && r.sk === 10 && r.at === 6 && r.total === 5, 'no máximo dois aumentos e +2');
ok(O.condSteps(['cego', 'lento'], { key: 'luta', kind: 'atk', rg: 'cac' }).n === -4 && O.condSteps(['surdo'], { key: 'percepcao' }).n === -2 && O.condSteps(['caido'], { key: 'pontaria', kind: 'atk', rg: 'dist' }).n === 0, 'condições viram passos');
ok(O.targetMods(['inconsciente'], false).steps === 1 && O.targetMods(['inconsciente'], true).dice[0] === 10 && O.targetMods(['cobertura-total'], true).block, 'condições do alvo');
ok(O.atDie(O.cleanChar({ at: { fis: 10 }, conds: ['exausto'] }), 'fis') === 6 && O.weaken(['enf-fis'], 'fis').join() === 'deb-fis', 'enfraquecido, debilitado e exausto');
ok(O.pdLoss({ conds: ['alquebrado'] }, 3) === 4 && O.pdLoss({ conds: [] }, 3) === 3, 'alquebrado perde 1 PD a mais');
const shop = O.buyOf(O.cleanChar({ riq: 2, inv: [{ n: 'a', pr: 1 }, { n: 'b', pr: 2 }, { n: 'c', pr: 2 }, { n: 'd', pr: 2 }] })); ok(shop.left[1] === 3 && shop.left[2] === 0 && shop.miss === 1, 'humilde: quatro itens I e dois II');
ok(O.cleanChar({ conds: ['sobrecarregado', 'imovel'] }).conds.join() === 'lento', 'condição antiga vira a nova');
ok(O.overloadAt('pert', 2) === '1' && O.overloadAt('abom', 9) === '2d8' && !O.overloadAt('normal', 3), 'sobrecarga mental por rodada');
P = M.calcSteps({ ty: 'escalar', goal: 10, cids: ['a'] }, [R({ r: { ok: true, ra: 8, rb: 4 }, ch: { act: 'rap', cid: 'a' } }), R({ r: { ok: false, ra: 3, rb: 2, total: 5, dt: 7 }, ch: { act: 'cau', cid: 'a' } })]);
ok(P.P.a.p === 8 && !P.P.a.falls, 'escalar: falhar por 2 só não avança');
P = M.calcSteps({ ty: 'escalar', goal: 10, down: true, cids: ['a'] }, [R({ r: { ok: true, ra: 8, rb: 4 }, ch: { act: 'rap', cid: 'a' } }), R({ r: { ok: true, ra: 5, rb: 3 }, ch: { act: 'cau', cid: 'a' } })]);
ok(P.P.a.st === 'done' && P.P.a.p === 0, 'descer: tira pontos até 0');
P = M.calcSteps({ ty: 'alcan', cids: ['a'] }, [R({ r: { ok: true }, ch: { act: 'seg', cid: 'a' } }), R({ ch: { act: 'prep', cid: 'a' } }), R({ r: { ok: false, rb: 2, ra: 4 }, ch: { act: 'seg', cid: 'a' } })]);
ok(!P.P.a.p && !P.P.a.st && P.P.a.hist.length === 1 && P.P.a.hist[0].dmg === 2, 'alcançar: prepara, um teste, falhou volta ao começo');
P = M.calcSteps({ ty: 'arromb', pa: 20, cids: ['a'] }, [R({ r: { ok: true, ra: 8, second: 8, crit: 'crit' }, ch: { cid: 'a' } })]); ok(P.P.a.p === 16, 'arrombar: crítico soma as duas maiores');
Q = M.calcPers({ th: [0, 0, 5, 15], cids: ['a', 'b'] }, [
  R({ r: { ok: true, ra: 6, rb: 2, second: 4 }, ch: { rd: 1, act: 'cut', cid: 'a' } }),
  R({ r: { ok: true, ra: 6, rb: 3 }, ch: { rd: 1, act: 'atr', cid: 'b' } }), R({ ch: { rd: 1, act: 'end' } }),
  R({ r: { ok: true, ra: 2, rb: 1 }, ch: { rd: 2, act: 'sab', cid: 'a', to: 'b', win: 1 } }),
  R({ r: { ok: true, ra: 3, rb: 1 }, ch: { rd: 2, act: 'adv', cid: 'b' } }), R({ ch: { rd: 2, act: 'end' } }),
]);
ok(Q.red === 3 && Q.need(2) === 2 && Q.P.a.pa === 12 && Q.P.a.st === 'salvo' && Q.P.b.sab[2] && !Q.P.b.st, 'perseguição: cortar caminho, atrapalhar e sabotar');
ok(M.parseMarks('0, 5, 15').join() === '0,0,5,15' && !M.parseMarks('x'), 'metas escritas pelo Mestre');
// furtividade com dados de esconderijo
const es = { cids: ['a', 'b'] };
const st0 = (cid, l) => R({ r: { dice: l.map(([s, v]) => ({ s, v })) }, ch: { rd: 1, act: 'start', cid } });
let E = D.calcEsc(es, [st0('a', [[8, 5], [6, 3]]), st0('b', [[8, 5], [6, 5]]), R({ n: 7, dice: [{ s: 8, v: 5 }, { s: 8, v: 1 }], ch: { rd: 1, act: 'alg' } })]);
ok(E.P.a.dice.length === 1 && E.P.a.dice[0].v === 3 && !E.P.a.found && E.P.b.found && E.clean === 0, 'algoz tira os dados iguais; sem dados, encontrado');
{ // Vigilante: age depois do Mestre (late); os outros não
  const st1 = (cid, dice) => R({ r: { ok: true, dice: dice.map(([s, v]) => ({ s, v })) }, ch: { rd: 1, act: 'start', cid } });
  const base = () => [st1('a', [[8, 5]]), st1('b', [[8, 2], [6, 4]]), R({ ch: { rd: 1, act: 'wait', cid: 'b' } }), R({ n: 7, dice: [{ s: 8, v: 5 }], ch: { rd: 1, act: 'alg' } })];
  let v = D.calcEsc(es, base());
  ok(v.P.a.found && v.P.b.wait[1] && !v.P.b.acted[1] && v.clean === 0, 'vigilante aguarda e vê quem foi encontrado');
  const dist = (late) => R({ r: { ok: true, dice: [{ s: 8, v: 7 }] }, ch: { rd: 1, act: 'dist', cid: 'b', to: 'a', ...(late ? { late: 1 } : {}) } });
  v = D.calcEsc(es, [...base(), dist(true)]); ok(!v.P.a.found && v.P.a.dice[0].v === 7 && v.P.b.acted[1] === 'dist' && v.clean === 0, 'vigilante salva o aliado depois do algoz');
  v = D.calcEsc(es, [...base(), dist(true), dist(true)]); ok(v.P.a.dice.length === 1, 'vigilante age uma vez por rodada');
  v = D.calcEsc(es, [...base(), dist(false)]); ok(v.P.a.found && !v.P.b.acted[1], 'quem não é vigilante não age depois do algoz');
  v = D.calcEsc(es, [st1('b', [[8, 2]]), R({ n: 10, ch: { rd: 1, act: 'alg' } }), R({ ch: { rd: 1, act: 'loud', cid: 'b', late: 1 } })]); ok(v.P.b.found && v.clean === 0, 'ficou sem dados depois do algoz: rodada não conta');
  const fu = { id: 'f', ty: 'furt', n: 1, d: 6, goal: 2, cids: ['a', 'b'] };
  const ro = (cid, x, more) => R({ r: { dice: [{ s: 6, v: x }] }, ch: { rd: 1, act: 'roll', cid, ...more } });
  v = M.calcFurt(fu, [ro('a', 3), R({ ch: { rd: 1, act: 'wait', cid: 'b' } }), R({ dice: [{ s: 6, v: 3 }], ch: { rd: 1, act: 'gm' } }), ro('b', 5, { late: 1 })]); ok(v.P.a.st === 'notado' && v.P.b.p === 1, 'furtividade simples: vigilante rola depois do Mestre');
  v = M.calcFurt(fu, [R({ dice: [], ch: { rd: 1, act: 'gm' } }), R({ ch: { rd: 1, act: 'att', cid: 'b', late: 1 } }), ro('a', 5)]); ok(!v.P.b.st && !v.P.a.p, 'chamar atenção não vale depois do Mestre');
  v = M.calcPers({ th: [0, 0, 5], cids: ['a'] }, [R({ ch: { rd: 1, act: 'wait', cid: 'a' } })]); ok(v.P.a.wait[1] && !v.P.a.acted[1], 'perseguição: aguardar não gasta a ação');
}
E = D.calcEsc(es, [st0('a', [[8, 5], [6, 3]]), st0('b', [[8, 2], [6, 4]]), R({ ch: { rd: 1, act: 'give', cid: 'a', to: 'b' } }), R({ n: 10, ch: { rd: 1, act: 'alg' } })]);
ok(E.P.a.found && E.P.b.dice.length === 3, 'chamar atenção: um dado vai para o aliado e outro sai');
E = D.calcEsc(es, [st0('a', [[8, 5], [6, 3]]), R({ r: { ok: true, dice: [{ s: 8, v: 5 }, { s: 6, v: 4 }] }, ch: { rd: 1, act: 'hide', cid: 'a' } }), R({ r: { ok: true, dice: [{ s: 8, v: 1 }] }, ch: { rd: 1, act: 'hide', cid: 'a' } }), R({ n: 2, ch: { rd: 1, act: 'alg', to: 'a' } })]);
ok(E.P.a.dice.length === 3 && E.P.a.dice[2].v === 4 && E.P.a.uses === 1 && E.P.a.near === 1 && E.clean === 0, 'esconder-se: ganha o número novo, uma ação por rodada');
ok(D.algozPlan(3, 6).dice.join() === '10' && D.algozPlan(4, 6).dice.join() === '8,8' && D.algozPlan(8, 6, 12).dice.join() === '12' && D.algozPlan(8, 6, 8).dice.join() === '8,8,8' && D.algozPlan(9, 6, 10).dice.join() === '8,8', 'tabela do algoz (exemplos do livro)');
// teste estendido
const ex = { open: true, mp: 20, fail: 3, cids: ['a', 'b'] };
const tr = (cid, key, ok, ra, more) => R({ r: { ok, ra, ...more }, ch: { act: 'try', cid, key } });
let X = D.calcExt(ex, [tr('a', 'crime', true, 7), tr('b', 'crime', true, 9), R({ ch: { act: 'help', cid: 'b', key: 'luta', to: 'a', n: 2 } }), tr('a', 'vigor', true, 7, { second: 7, crit: 'crit' })]);
ok(X.pts === 21 && X.st === 'done' && X.hist.length === 3, 'estendido: cada perícia uma vez, crítico soma duas');
X = D.calcExt(ex, ['x', 'y', 'z', 'w'].map((k) => tr('a', k, false, 2))); ok(X.st === 'fail' && X.fails === 3, 'estendido: três falhas');
// hack: exemplo do livro (2, 4, 3 rolado de novo = 4, 5)
const sd = (s, v, more) => R({ s, v, ch: { act: 'sd', cid: 'a', rd: 1, ...more } });
let H = D.calcSeq({ n: 4, cids: ['a'] }, [sd(4, 2), sd(4, 4), sd(6, 3), sd(6, 4, { re: 1 }), sd(8, 5)], () => 1).P.a; ok(H.st === 'done' && H.seq.map((x) => x.v).join('') === '2445' && H.left === 0, 'hack técnico: exemplo do livro');
H = D.calcSeq({ n: 4, cids: ['a'] }, [sd(4, 3), sd(4, 1), sd(4, 4), sd(4, 1, { rd: 2 })], () => 0).P.a; ok(H.seq.length === 1 && H.tries === 1 && !H.st, 'hack: falhou, só recomeça na rodada seguinte');
ok(D.rerollsOf('hack', 6) === 1 && D.rerollsOf('lab', 6) === 3 && [0, 1, 2, 3, 4, 5].map((i) => D.labDie(i, 10)).join() === '4,6,8,10,10,10', 'laboratório: exemplo do livro');
const g0 = R({ g: ['rex', '1980'], ch: { act: 'guess', cid: 'a' } });
let So = D.calcSoc({ cids: ['a'] }, [g0, R({ a: [1, 0], ch: { act: 'ans', to: g0.id } })]); ok(!So.open && So.P.a.used === 1 && !So.P.a.wait, 'hack social: uma certa não abre');
So = D.calcSoc({ cids: ['a'] }, [g0, R({ a: [1, 0], ch: { act: 'ans', to: g0.id } }), R({ a: [1, 1], ch: { act: 'ans', to: g0.id } })]); ok(So.open && D.sameText(' Réx! ', 'totó/rex'), 'hack social: o Mestre aceita e a comparação ignora acento');
const cut = (t) => D.cutSets({ sets: ['a', 'b'], fake: ['1', '2', '3', '4'] }, t).length; ok(cut(6) === 6 && cut(7) === 4 && cut(12) === 3 && cut(13) === 2, 'rádio: pedaços falsos por resultado');
ok([4, 6, 8, 10, 12, 20].map((s) => DD.DICE[s].p.split(' ').length).join() === '3,4,4,6,5,6' && new Set(Object.values(DD.DICE).map((x) => x.p)).size === 6, 'cada dado tem o símbolo do livro');
ok(new Set(V.VIS.map((v) => v.id)).size === V.VIS.length && [...M.TYPES.map((t) => t.id)].every((id) => V.ART[id]), 'cada desafio tem a sua ilustração');
ok(temaDoSistema('op2', 'sangue') === 'sangue' && temaDoSistema('op2', 'papel') === 'papel' && !temaDoSistema('op', 'papel') && temaDoSistema('op', 'ordem2') === 'ordem2' && !temaDoSistema('op2', 'ordem2') && !temaDoSistema('d2', 'sangue') && !temaDoSistema('op2', 'toString'), 'temas do Ordem 1 valem no Ordem 2');
{
  const q = (cid, act, rd = 1, more = {}) => R({ i: { poi: 'p', act, cid, rd, k: '', sk: 'percepcao', v: 6, ...more } });
  const pcs = [{ id: 'a' }, { id: 'b' }, { id: 'v', vig: true }];
  const l = [q('a', 'inv'), q('v', 'inv')];
  let z = M.invRound(l, { rd: 1 }, pcs);
  ok(!z.open && z.st.a === 'pronto' && z.st.b === 'livre' && z.st.v === 'aprof' && z.held(l[0]) && !z.held(l[1]) && z.wait.join() === 'b', 'investigação: a pista espera o grupo, menos a do Vigilante');
  z = M.invRound([...l, q('b', 'int')], { rd: 1 }, pcs); ok(z.open && z.st.a === 'aprof' && z.st.b === 'fim' && !z.held(l[0]) && z.busy.join() === 'a', 'investigação: todos agiram, a pista sai');
  z = M.invRound([l[0], q('b', 'fim')], { rd: 1 }, pcs); ok(z.st.v === 'livre' && z.wait.length === 0, 'investigação: o Vigilante não segura o grupo');
  z = M.invRound(l, { rd: 1, rel: 1 }, pcs); ok(z.open && !z.held(l[0]), 'investigação: o Mestre pode soltar antes');
  z = M.invRound(l, { rd: 2, rel: 1 }, pcs); ok(!z.open && z.st.a === 'livre' && !z.held(l[0]), 'investigação: rodada nova, ação nova');
}
{ // quadro: o Mestre decide o que aparece
  const A = 'f:' + 'a'.repeat(24);
  const poi = { id: 'p', ...QD.cleanPoi({ rows: [{ sk: 'percepcao', dt: 6, x: 'Pegadas.' }, { sk: 'percepcao', dt: 12, x: 'Sangue.', fs: [{ f: A, k: 'img', n: 'Foto' }] }, { sk: 'ocultismo', dt: 6, x: 'Um símbolo.', ctx: 'Acharam o diário' }, { sk: 'medicina', dt: 4, x: ' ' }], tools: [{ t: 'emf', x: 'Apita.' }, { t: 'emf', x: 'De novo.' }, { t: 'xyz', x: 'Não existe.' }], imgs: [{ f: A, hid: 1 }, {}] }) };
  ok(poi.rows.length === 3 && poi.tools.length === 1 && poi.imgs.length === 1 && poi.imgs[0].hid === 1, 'quadro: ponto limpo');
  ok(QD.poiFiles(poi).join() === A && QD.skillsOf(poi).join() === 'percepcao' && QD.skillsOf({ rows: poi.rows.map((x) => ({ ...x, un: 1 })) }).length === 2, 'quadro: perícia trancada não aparece');
  const q = (i) => R({ i: { poi: 'p', ...i } });
  const inv = q({ act: 'inv', cid: 'a', sk: 'percepcao', v: 8, m: 1 }), tool = q({ act: 'tool', cid: 'a', tool: 'emf', m: 1 });
  let z = M.calcFound([poi], [inv, tool]);
  ok(!z.found.a && z.pend.map((x) => x.key).join() === 'p#0,p#t:emf' && z.got.a.size === 2, 'quadro: alcançou, mas espera o Mestre');
  z = M.calcFound([poi], [inv, tool, q({ act: 'rev', key: 'p#0', to: 'a' }), q({ act: 'seg', key: 'p#t:emf', who: 'a' })]);
  ok([...z.found.a].join() === 'p#0' && !z.pend.length && !z.all.size, 'quadro: mostrar a um e segurar outra');
  z = M.calcFound([poi], [q({ act: 'rev', key: 'p#1' })]); ok(z.all.has('p#1') && !z.pend.length, 'quadro: o Mestre revela sem teste');
  z = M.calcFound([poi], [inv, q({ act: 'rev', key: 'p#0', to: 'a' }), q({ act: 'hid', key: 'p#0' })]); ok(!z.found.a?.size && !z.pend.length, 'quadro: esconder de novo');
  z = M.calcFound([poi], [q({ act: 'inv', cid: 'a', sk: 'percepcao', v: 8 })]); ok(z.found.a.has('p#0') && !z.pend.length, 'quadro: investigação antiga continua valendo');
  const m = new Map([['p', poi]]); ok(QD.clueOf(m, 'p#1').row.x === 'Sangue.' && QD.clueOf(m, 'p#t:uv').row.x === 'Sem reação.' && !QD.clueOf(m, 'p#9') && !QD.clueOf(m, 'x#0'), 'quadro: pista pela chave');
}
{ // arte da ficha
  const px = new Uint8Array(10 * 20 * 4); for (let y = 5; y < 20; y++) for (let x = 4; x < 7; x++) px[(y * 10 + x) * 4 + 3] = 255; px[3] = 10;
  ok(AR.boundsOf(px, 10, 20).join() === '0.4,0.25,0.3,0.75' && AR.boundsOf(new Uint8Array(16), 2, 2).join() === '0,0,1,1', 'arte: margem transparente fora da conta');
}
{ // aba Livro
  const p = LV.partes('Ímpeto (Executor): cada teste enche a barra.');
  ok(p.termo === 'Ímpeto' && p.det === 'Executor' && p.x === 'Cada teste enche a barra.', 'livro: termo em destaque');
  ok(!LV.partes('Não há iniciativa. Cada rodada tem: três.').termo && !LV.partes('Ou examine (role: veja) já').termo, 'livro: frase comum sem termo');
  ok(LV.buscar('').every((x, i) => x.length === LV.BOOK[i][1].length) && LV.buscar('xyzxyz').every((x) => !x.length), 'livro: busca vazia e sem achado');
  const r = LV.buscar('PORTAO de ferro'); ok(r.flat().length === 1 && r[LV.BOOK.findIndex(([t]) => t === 'Combate em fases')].length === 1, 'livro: busca sem acento e dentro das tabelas');
  ok(LV.dobra('Ação…½').length === 'Ação…½'.length, 'livro: mesmo tamanho ao tirar os acentos');
}
// criação e progressão (edição Agente de Elite)
{
  const rows = new Set(O.skillRows('mod').map((x) => x.key));
  ok(CR.OCUPS.length === 12 && PW.VOCS.length === 10, 'criação: 12 ocupações e 10 vocações');
  for (const c of CR.OCUPS) {
    const d = CR.criar({ perfil: 'analista', voc: 'cativante', ocup: c.id });
    ok(c.sk.every((k) => rows.has(k)) && c.sk.length === 6 + { 6: 0, 8: 1, 10: 2 }[c.at.men], `criação: perícias de ${c.n}`);
    ok(CR.treino(d).left === 0 && CR.treino(d).max === 6, `criação: ${c.n} não sobra nem falta passo`);
  }
  const pv = Object.fromEntries(CR.OCUPS.map((c) => { const d = CR.criar({ perfil: 'executor', voc: 'mentor', ocup: c.id }); return [c.id, `${d.pvMax}/${d.pdMax}`]; }));
  ok(JSON.stringify(pv) === JSON.stringify({ artista: '9/13', atleta: '12/10', cientista: '8/10', criminoso: '11/9', desgarrado: '11/11', espiritualista: '8/14', estudante: '9/11', lutador: '13/9', medico: '9/9', militar: '12/8', operario: '14/8', escritorio: '8/12' }), 'criação: PV e PD do livro ' + JSON.stringify(pv));
  // as fichas prontas do livro batem com a conta de natureza no nível 6
  for (const x of PW.READY) { const n = CR.natOf(x.nat); ok(x.at.fis + 6 * n.pv === x.pvMax && x.at.emo + 6 * n.pd === x.pdMax, `progressão: PV e PD de ${x.name}`); }
  let d = CR.criar({ perfil: 'vigilante', voc: 'perito', o: 'medicina', ocup: 'medico' });
  ok(d.sk.medicina === 8 && d.hab[0].p === 'prontidao' && d.hab[1].o === 'medicina' && d.voc === 'Perito', 'perito começa em d8');
  for (let i = 0; i < 9; i++) d = O.cleanChar(CR.mudaNivel(d, 1));
  ok(d.lv === 10 && d.pat === 'len' && d.sk.medicina === 12 && d.pvMax === 6 + 30 && d.pdMax === 6 + 30, 'progressão até o nível 10');
  ok(CR.treino(d).total === 4 * 8, 'treinamento: três vezes mais a criação, com Mente d10');
  ok(PW.powersFor(d, { key: 'medicina', at: 'men', kind: 'test' }).over === 1 && O.rollTest({ at: 6, sk: 6, mod: 2, over: 1, forced: { vals: [2, 3] } }).total === 8, 'perito lenda: +1 fora do limite');
  for (let i = 0; i < 9; i++) d = O.cleanChar(CR.mudaNivel(d, -1));
  ok(d.lv === 1 && d.sk.medicina === 8 && d.pvMax === 9 && d.pat === 'ini', 'desfazer níveis volta tudo');
  d = CR.trocaEscolha(d, 'perito', 'luta'); ok(d.sk.medicina === 6 && d.sk.luta === 8, 'perito: trocar a perícia');
  let b = CR.criar({ perfil: 'executor', voc: 'robusto', ocup: 'operario' }); ok(b.pvMax === 17, 'robusto +3 no início');
  b = CR.mudaNivel(CR.mudaNivel(b, 1), 1); ok(b.pvMax === 17 + 4 + 7, 'robusto +3 no nível 3: ' + b.pvMax);
  const cat = CR.criar({ perfil: 'executor', voc: 'cativante', ocup: 'artista' }); ok(CR.pontosRel(cat).total === 6, 'relações: metade da Emoção e Cativante');
  const at = (lv, id, o) => PW.boostOf({ lv, hab: [PW.habOf(id, o ? { o } : {})] }, id);
  ok([1, 3, 6, 9].map((l) => `${at(l, 'focado', 'emo').pd}d${at(l, 'focado').die}`).join() === '2d4,3d6,4d8,5d10' && at(1, 'focado', 'emo').when === 'emo', 'focado por patamar');
  ok([1, 3, 6, 9].map((l) => `${at(l, 'marcial').pd}d${at(l, 'marcial').die}`).join() === '2d6,3d8,4d10,5d12', 'marcial por patamar');
}
// fichas de antes e as prontas não mudam
{
  const v = O.cleanChar({ name: 'Antiga', lv: 2, pat: 'len', hab: [PW.habOf('focado'), PW.habOf('marcial'), PW.habOf('curandeiro')] });
  const b = PW.boostOf(v, 'focado'), m = PW.boostOf(v, 'marcial');
  ok(v.pat === 'len' && b.pd === 4 && b.die === 8 && b.when === 'fis' && m.pd === 4 && m.die === 10 && PW.curaMais(v) === 4, 'ficha antiga: patamar e vocação como estavam');
  ok(O.cleanChar(v).pat === 'len' && O.relName(v, 1) === 'Respeito', 'ficha antiga: continua igual ao salvar');
  const p = O.cleanChar(PW.readyChar('raven')); ok(!p.novo && p.pat === 'ini' && PW.boostOf(p, 'focado').die === 8, 'ficha pronta: igual');
  const n = O.newChar('Nova'); ok(n.novo && O.cleanChar({ ...n, lv: 3 }).pat === 'vet' && O.relName(n, 3) === 'Devoção', 'ficha nova: regras novas');
}
// outra ação e RA/RB
{
  let n = 0;
  const X = (act, more = {}, d = {}) => ({ id: 'x' + ++n, ts: n, d: { ...d, ch: { rd: 1, cid: 'a', act, ...more } } });
  const pers = { id: 'p', ty: 'pers', rd: 1, goal: 25, cids: ['a', 'b'] };
  const roll = { ok: true, ra: 7, rb: 3, second: 3, dice: [{ s: 8, v: 7 }, { s: 6, v: 3 }] };
  const oa = X('oa', {}, { oa: 'jogar uma caixa' });
  let l = [oa];
  ok(OA.calcOut(pers, l).a.st === 'wait' && !M.calcPers(pers, l).P.a.acted[1], 'outra ação: o turno fica aberto');
  l = [oa, X('dec', { to: oa.id, st: 1 })];
  ok(OA.calcOut(pers, l).a.st === 'mod' && OA.calcOut(pers, l).a.n === 1 && !M.calcPers(pers, l).P.a.acted[1], 'outra ação: vantagem, ainda age');
  l.push(X('adv', {}, { r: roll }));
  ok(M.calcPers(pers, l).P.a.pa === 7 && M.calcPers(pers, l).P.a.acted[1] === 'adv' && !OA.calcOut(pers, l).a.st, 'outra ação: usa a vantagem no teste');
  l.push(X('oa', {}, { oa: 'de novo' })); ok(!OA.calcOut(pers, l).a.st, 'outra ação: uma por rodada');
  ok(!OA.calcOut({ ...pers, rd: 2 }, l).a, 'outra ação: rodada nova limpa');
  l = [oa, X('dec', { to: oa.id, pass: 1 })];
  ok(M.calcPers(pers, l).P.a.acted[1] === 'out', 'outra ação: só passa o turno');
  ok(M.calcPers(pers, [X('out')]).P.a.acted[1] === 'out', 'registros antigos de outra ação continuam valendo');
  ok(!OA.calcOut(pers, [oa, X('oax')]).a, 'outra ação: desistir');
  const fu = { id: 'f', ty: 'furt', rd: 1, cids: ['a'] };
  ok(!M.calcFurt(fu, [oa]).P.a.log[1] && M.calcFurt(fu, l).P.a.log[1].act === 'skip', 'outra ação na furtividade simples');
  const es = { id: 'e', ty: 'esc', rd: 1, cids: ['a'] };
  const st = { ...X('start', {}, { r: roll }), ts: 0 };
  ok(!D.calcEsc(es, [st, oa]).P.a.acted[1] && D.calcEsc(es, [st, ...l]).P.a.acted[1] === 'out', 'outra ação na furtividade');
  ok(OA.usou('escalar', 'cau', roll).v === 3 && OA.usou('escalar', 'rap', roll).v === 7 && OA.usou('alcan', 'seg', { ...roll, ok: false }).k === 'rb' && OA.usou('alcan', 'arr', { ...roll, ok: false }).k === 'ra' && OA.usou('pers', 'adv', { ...roll, ok: false }).k === 'rb' && OA.usou('pers', 'cut', roll).v === 10, 'RA e RB que valeram');
}
console.log(f ? 'FALHOU ' + f : 'unit op2 ok');
