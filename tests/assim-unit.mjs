// Testes do sistema Assimilação (contas, dados, ficha, conflito, refúgio, temas e backup). Rode com: npm run test:assim
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as A from '../renderer/rpg/assim/rules.js';
import * as B from '../renderer/rpg/backup.js';
import { SYSTEMS, systemOf } from '../renderer/rpg/systems.js';
import { TEMAS_ASSIM, temaDoSistema } from '../renderer/rpg/op/temas.js';
import { TEMAS_ASSIM_APP } from '../renderer/temas-app.js';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const D = JSON.parse(fs.readFileSync(ROOT + 'renderer/rpg-assim.json', 'utf8'));
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FALHOU:', m); } else console.log('ok  ', m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m} (${JSON.stringify(a)})`);

// --- dados
eq([6, 10, 12].map((s) => A.FACES[s].length), [6, 10, 12], 'cada dado tem o número certo de faces');
eq(A.count(['ABBC', 'CC', '', 'AA']), { A: 3, B: 2, C: 3 }, 'conta os símbolos');
eq(A.symbols(['ABBC', '', 'C']), 5, 'dano: cada símbolo vale 1');
eq([D.cartas.length, D.cartas.reduce((s, c) => s + c.m.length, 0), D.carac.length, D.eventos.length, D.conflitos.length], [52, 273, 49, 52, 7], 'conteúdo completo');
const efs = [...D.cartas.flatMap((c) => c.m), ...D.carac].flatMap((m) => A.parseFx(m.fx));
ok(efs.every((e) => e.st ? Number.isInteger(e.n) : e.on.every((w) => w === '*' || w === 'con' || A.APT_BY[w]) && A.fxLabel(e.ef)), `todos os efeitos são entendidos (${efs.length})`);
ok(D.carac.every((c) => !c.r || !/undefined|NaN/.test(A.reqText(c.r))), 'todos os requisitos são entendidos');
ok(new Set(D.carac.map((c) => c.id)).size === 49 && new Set(D.cartas.map((c) => c.id)).size === 52, 'ids sem repetição');
ok(!/@|Costa Brava/.test(JSON.stringify(D)), 'nenhum e-mail nem cenário do livro nos dados');

// --- ficha e saúde
const d = A.newChar('Teste');
eq([A.perLevel(D, d), A.hpMax(D, d), A.hpLevel(D, d), A.detOf(d)], [3, 18, 6, 9], 'ficha nova: 3 pontos por nível, saudável, Determinação 9');
eq([18, 15, 12, 9, 6, 3, 1, 0].map((sp) => A.hpLevel(D, { ...d, sp })), [6, 5, 4, 3, 2, 1, 1, 0], 'níveis de Saúde');
eq([12, 9, 6].map((sp) => A.hpPenalty(D, { ...d, sp })), [1, 1, 2], 'penalidade da Saúde');
eq(A.hpMax(D, { ...d, mut: [{ c: 'evo-8', i: 2 }] }), 24, 'mutação que dá um ponto por nível de Saúde');
eq(A.hpPenalty(D, { ...d, sp: 12, mut: [{ c: 'evo-8', i: 0 }] }), 0, 'mutação que ignora Laceração');

// --- teste
let t = A.buildTest(D, { ...d, inst: { ...d.inst, per: 3 }, apt: { ...d.apt, sob: 2 } }, { inst: 'per', apt: 'sob', fx: [] });
eq([t.pool, t.keep], [[6, 6, 6, 10, 10], 1], 'Instinto rola d6, Prática rola d10, mantém 1');
t = A.buildTest(D, { ...d, apt: { ...d.apt, sob: 2 } }, { inst: 'per', apt: 'sob', oc: true, ev: true, det: true, kx: 2, fx: [] });
eq([t.keep, t.cost], [3, { d: 1, e: 0 }], 'nunca mantém mais dados do que rolou');
t = A.buildTest(D, { ...d, ap: 1 }, { inst: 'per', inst2: 'res', instinto: true, fx: [] });
eq([t.pool, t.keep, t.cost], [[12, 12], 2, { d: 0, e: 1 }], 'agir por instinto: tudo d12, mantém 2, gasta Assimilação');
eq(A.buildTest(D, { ...d, ap: 0 }, { inst: 'per', inst2: 'res', instinto: true, fx: [] }).cost, { d: 2, e: 0 }, 'sem Assimilação, o instinto custa 2 de Determinação');
eq(A.finish(['AA', 'BC'], [0, 1], {}, { bc: 5 }), { A: 2, B: 0, C: 0, ba: 0, bc: 1 }, 'Adaptação anula Pressão');
eq(A.finish(['AA', 'BC'], [0, 1], { instinto: true }, { bc: 1 }).C, 1, 'por instinto a Adaptação não anula');
eq(A.finish(['BC'], [0], { conv: 1 }, { ba: 1 }), { A: 1, B: 0, C: 1, ba: 1, bc: 0 }, 'Adaptação vira Sucesso com a característica certa');
eq(A.finish(['A'], [0], { mods: { A: -2 } }).A, 0, 'penalidade não deixa Sucessos negativos');
const ada = { ...d, mut: [{ c: 'ada-k', i: 1 }] };
eq(A.effectsFor(D, ada, ['rea', 'bio']).map((e) => [e.ef, e.auto]), [['k+1', false], ['+C', true]], 'efeitos: um depende da situação, o outro é automático');
eq(A.bestKeep([{ s: 6, f: 'C' }, { s: 10, f: 'AAC' }, { s: 10, f: 'A' }], 1), [1], 'sugere o dado com mais Sucessos');

// --- Cabo de Guerra
let g = A.loseDet({ ...d, dp: 1 }, 1);
eq([g.d.dp, g.d.ass, g.up], [0, 1, 0], 'perder o último ponto deixa Suscetível');
g = A.loseDet(g.d, 1);
eq([g.d.ass, g.d.dp, A.detOf(g.d), g.d.pend], [2, 8, 8, { st: 'teste' }], 'perder de novo sobe a Assimilação e começa a mutação');
eq([A.canSpendDet(g.d), A.assRoll(g.d).map((x) => x.s)], [false, [10, 12, 12]], 'pontos bloqueados; teste com 1d10 e 2d12');
eq(A.loseDet({ ...d, ass: 9, dp: 0 }, 1).d.lost, true, 'Determinação zerada de vez: fim da personagem');
let a = A.assTest(D, g.d, [{ s: 10, f: 'AAC' }, { s: 12, f: 'ABBC' }, { s: 12, f: 'CC' }]);
eq([a.pend.A, a.pend.B, a.pend.C, a.pend.hand.length, a.total], [3, 2, 4, 9, 4], 'saldo e cartas do teste');
ok(new Set(a.pend.hand).size === 9 && a.pend.hand.filter((x) => x.startsWith('ino-')).length === 4, 'uma carta por símbolo, sem repetir');
const ino = D.cartas.find((c) => c.id === 'ino-k'), im = ino.m[0];
eq(A.inopC(D, { ...d, mut: [{ c: 'ino-k', i: 0 }] }), A.pressOf(im.c), 'Inoportunas contam Pressões');
eq(A.inopC(D, { ...d, mut: [{ c: 'ino-k', i: 0, k: 9 }] }), 0, 'Clareza de Propósito tira as Pressões');
eq(A.assTest(D, g.d, [{ s: 12, f: 'CC' }], { clear: true }).r.C, 0, 'Clareza anula as Pressões do teste');
const cheia = { ...d, ass: 2, pend: { st: 'cartas', A: 9, B: 9, C: 9, hand: ['evo-8'] } };
const comp = A.buyMut(D, cheia, 'evo-8', 2);
ok(comp.mut.length === 1 && comp.pend.A < 9 && comp.sp === 24, 'comprar mutação gasta o saldo e enche a Saúde nova');
ok(D.cartas.flatMap((c) => c.m.map((m, i) => [c.id, i, m])).filter(([, , m]) => m.e).every(([id, i]) => A.canBuyMut(D, cheia, id, i)), 'mutações fortes pedem Assimilação alta');
eq(A.rest(D, { ...d, dp: 2, ap: 0, sp: 15 }).dp, 4, 'repouso devolve 1 + Resolução');
eq([A.rest(D, { ...d, sp: 15 }).sp, A.rest(D, { ...d, sp: 9 }).sp, A.rest(D, { ...d, sp: 9 }, 'semana').sp, A.rest(D, { ...d, sp: 3 }, 'trat').sp], [17, 9, 11, 5], 'cada nível de Saúde se recupera no seu ritmo');

// --- experiência e equipamento
eq([A.costUp({ ...d, apt: { ...d.apt, med: 2 } }, 'med'), A.costUp(d, 'per')], [6, 6], 'custo: 2 vezes o nível novo, ou 3 vezes no Instinto');
eq([A.reqOk(D, d, 'inf2'), A.reqOk(D, { ...d, inst: { ...d.inst, inf: 2 }, apt: { ...d.apt, fur: 1 } }, 'inf2 exp1/fur1')], [false, true], 'requisitos com "e" e "ou"');
let it = A.toItem('Faca');
it = A.wear(it, 3);
eq([it.ql, it.pr], [2, 0], 'item Padrão cai um nível com três Pressões');
eq(A.loadOf({ inv: [{ n: 'a', on: 1, tr: ['pesado'] }, { n: 'b', tr: ['espacoso'] }, { n: 'c', tr: ['discreto'] }] }), { corpo: 2, mochila: 1, corpoMax: 3, mochilaMax: 8 }, 'espaços do corpo e da mochila');
ok(D.pacotes.every((p) => p.i.length >= 3), 'pacotes de equipamento');

// --- limpeza da ficha
const sujo = A.cleanChar({ name: 'x'.repeat(99), inst: { per: 99, zzz: 4 }, apt: { sob: -3 }, ass: 40, dp: 99, sp: 'oi', car: [{ id: '<b>' }, { id: 'construtor' }], mut: [{ c: 'evo-8', i: 2 }, { c: 'zzz-1', i: 0 }, { c: 'evo-8', i: 77 }], inv: [{ n: 'Faca', ql: 99, tr: ['<x>', 'letal'] }, null], pend: { st: 'cartas', A: 999, hand: ['evo-a', 'x'] }, img: 'javascript:alert(1)', conds: ['caido', 'x'] });
eq([sujo.name.length, sujo.inst.per, sujo.apt.sob, sujo.ass, sujo.dp, sujo.car, sujo.mut, sujo.inv[0].ql, sujo.inv[0].tr, sujo.inv.length, sujo.pend.A, sujo.pend.hand, sujo.img, sujo.conds], [60, 6, 0, 10, 0, [{ id: 'construtor' }], [{ c: 'evo-8', i: 2 }], 6, ['letal'], 1, 40, ['evo-a'], undefined, ['caido']], 'ficha de fora é limpa campo a campo');
eq(A.cleanChar(A.cleanChar(comp)), A.cleanChar(comp), 'limpar duas vezes não muda nada');

// --- conflito
const cf = A.newConflict(D.conflitos[1], 3);
const o0 = cf.ob[0];
eq(A.goalCost(o0, 3), o0.b + 2 * o0.i, 'custo do objetivo cresce por pessoa além da primeira');
let r = A.applyInvest(cf, 'r1', [{ k: 'ob', o: o0.id, n: 4 }]);
eq([r.cf.ob[0].v, r.done.length, A.applyInvest(r.cf, 'r1', [{ k: 'ob', o: o0.id, n: 4 }]).cf.ob[0].v], [4, 0, 4], 'cada rolagem entra uma vez só');
r = A.applyInvest(r.cf, 'r2', [{ k: 'mv', o: o0.id, o2: cf.ob[1].id, n: 1 }]);
eq([r.cf.ob[0].v, r.cf.ob[1].v], [3, 1], 'mover um Sucesso entre objetivos');
eq(A.applyInvest(r.cf, 'r3', [{ k: 'ob', o: o0.id, n: 30 }]).done.map((x) => x.n), [o0.n], 'avisa o objetivo cumprido');
const am = A.newConflict(D.conflitos.find((c) => c.am?.length), 2);
ok(A.applyInvest(am, 'x', [{ k: 'ob', o: am.am[0].id, n: 30 }]).cf.am[0].off === 1, 'ameaça neutralizada sai da cena');
eq([A.atReady({ c: 'CC', g: { C: 1 } }), A.atReady({ c: 'CC', g: { C: 3 } }), A.atPay({ c: 'CC', g: { C: 3 } }).g.C, A.atReady({ c: '' })], [false, true, 1, false], 'ativação acumula símbolos e devolve a sobra');

// --- refúgio
let w = A.week({ ...A.newRefuge(), pop: [2, 4], res: { ...A.newRefuge().res, agua: 5, alim: 1, made: 0, biom: 1 } });
eq([w.r.res.agua, w.falta, w.r.res.made, w.r.res.biom], [3, ['Alimento'], 3, 0], 'semana: consome, usa Biomassa como lenha e diz o que faltou');
eq(A.week({ ...A.newRefuge(), obras: [{ n: 'Fonte de água', po: 10, tot: 10 }], res: { ...A.newRefuge().res, alim: 9, made: 9 } }).falta, [], 'fonte de água dispensa estoque');
eq([0, 1, 2, 5, 6, 12].map(A.band), [0, 0, 1, 4, 5, 5], 'faixas da crise');

// --- sistema, temas e backup
ok(systemOf('assim').name === 'Assimilação' && fs.existsSync(ROOT + 'renderer/' + SYSTEMS.assim.data), 'sistema registrado');
const css = fs.readFileSync(ROOT + 'renderer/assim.css', 'utf8');
ok(Object.keys(TEMAS_ASSIM).every((id) => css.includes(`[data-el="${id}"] { --el:`)), 'cada tema da campanha tem cores');
ok([...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]).filter((u) => !u.includes('/fonts/')).every((u) => fs.existsSync(ROOT + 'renderer/' + u)), 'artes dos temas existem');
eq([temaDoSistema('assim', 'asm-ada'), temaDoSistema('assim', 'sangue'), temaDoSistema('op', 'asm-ada')], ['asm-ada', '', ''], 'temas só valem no sistema deles');
const luz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const con = (x, y) => { const [p, q] = [luz(x), luz(y)].sort((m, n) => n - m); return (p + 0.05) / (q + 0.05); };
for (const [id, x] of Object.entries(TEMAS_ASSIM_APP)) ok(con(x.text, x.panel2) >= 7 && con(x.muted, x.panel2) >= 4.5 && con(x.accent, x.panel) >= 4, `${id}: texto legível no app`);
const pk = B.packCampaign({ cp: { name: 'X', el: 'asm-mata' }, sys: 'assim', state: { ascf: { ...cf, x: 'cena' }, ascs: [cf], asrf: { ...A.newRefuge(), n: 'Abrigo' }, asdj: 2 }, scenes: [], chars: [{ id: 'c', uid: 'eu', d: { ...comp, inv: [A.toItem('Corda')] } }], tokens: [{ id: 't', x: 1, y: 1, npc: { n: 'Cão', pv: 4, pvMax: 9, lixo: '<b>' } }], diary: [] });
const im2 = B.buildImport(JSON.parse(JSON.stringify(pk)), { rid: A.rid, cleanChar: A.cleanChar, sysOk: () => true, uidOk: () => true, me: 'eu' });
const st = im2.recs.find((x) => x.k === 'rpgs');
eq([im2.recs.find((x) => x.k === 'rpgm').el, st.ascf.n, st.ascf.ob.length, st.ascs.length, st.asrf.n, st.asdj, im2.recs.find((x) => x.k === 'rpgc').d.inv[0].n, im2.recs.find((x) => x.k === 'rpgk').npc], ['asm-mata', cf.n, cf.ob.length, 1, 'Abrigo', 2, 'Corda', { n: 'Cão', src: '', pv: 4, pvMax: 9 }], 'exportar e importar leva tema, conflito, refúgio, ficha e criaturas');
ok(!B.packCampaign({ cp: { name: 'X' }, sys: 'op', state: {}, scenes: [], chars: [], tokens: [], diary: [] }).assim, 'outros sistemas não levam nada do Assimilação');
const pkg = JSON.parse(fs.readFileSync(ROOT + 'package.json', 'utf8')).build.files, mob = fs.readFileSync(ROOT + 'scripts/build-mobile.mjs', 'utf8');
ok(['rpg-assim.json', 'assim.css', 'rpg-assim'].every((x) => pkg.some((y) => y.startsWith('renderer/' + x)) && mob.includes(`'${x}'`)), 'arquivos entram no instalador e no Android');

// a mesa tem as mesmas peças do Ordem 1 e 2
const { regrasAssim } = await import('../renderer/rpg/assim/investigar.js');
const { cleanBlock } = await import('../renderer/rpg/missao-dados.js');
const { cleanPi } = await import('../renderer/rpg/op/pontos-dados.js');
ok(SYSTEMS.assim.mission && SYSTEMS.op.mission && SYSTEMS.op2.mission && SYSTEMS.assim.tabs.includes('invest'), 'aba Missão e Investigação');
const RG = regrasAssim({ D, S: {} }, {});
ok(RG.pick.length === 18 && RG.pick.every((id) => RG.nome(id) && RG.look[id] && cleanPi({ rows: [{ sk: id, df: 1, x: 'a' }] }).rows[0].sk === id && B.cleanClue({ st: 'lock', sk: id, df: 1 }).sk === id), 'toda perícia serve numa pista e num ponto');
eq(cleanBlock({ t: 'des', ty: 'conf', p: { c: D.conflitos[0].n } })?.p.c, D.conflitos[0].n, 'a missão guarda qual conflito abrir');

console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO CERTO');
process.exit(fails ? 1 : 0);
