// Testes das contas de Ordem Paranormal (ficha, d20, ataque, dano, ameaças, dados do compêndio). Rode com: npm run test:op
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const O = await import(ROOT + 'renderer/rpg/op/rules.js');
const D = JSON.parse(fs.readFileSync(ROOT + 'renderer/rpg-op.json', 'utf8'));
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FALHOU:', msg); } else console.log('ok  ', msg); };
const mk = (o = {}) => O.cleanChar({ ...O.newChar('Teste'), ...o });

// --- máximos por classe (NEX 5%)
let c = mk({ cls: 'Combatente', at: { a: 2, f: 3, i: 1, p: 1, v: 3 } });
ok(c.pvMax === 23 && c.pmMax === 3 && c.sanMax === 12, `combatente NEX 5: PV 20+Vig, PE 2+Pre, SAN 12 (${c.pvMax}/${c.pmMax}/${c.sanMax})`);
c = mk({ cls: 'Especialista', at: { a: 1, f: 1, i: 3, p: 2, v: 1 } });
ok(c.pvMax === 17 && c.pmMax === 5 && c.sanMax === 16, 'especialista NEX 5: 16+Vig, 3+Pre, 16');
c = mk({ cls: 'Ocultista', at: { a: 1, f: 1, i: 2, p: 3, v: 1 } });
ok(c.pvMax === 13 && c.pmMax === 7 && c.sanMax === 20, 'ocultista NEX 5: 12+Vig, 4+Pre, 20');
// --- subir de NEX: soma classe + atributo por passo
c = mk({ cls: 'Combatente', nex: 50, at: { a: 2, f: 3, i: 1, p: 1, v: 3 } });
ok(c.pvMax === 20 + 3 + 9 * (4 + 3) && c.pmMax === 2 + 1 + 9 * (2 + 1) && c.sanMax === 12 + 9 * 3, `combatente NEX 50: 9 avanços (${c.pvMax}/${c.pmMax}/${c.sanMax})`);
c = mk({ cls: 'Ocultista', nex: 99, at: { a: 1, f: 1, i: 1, p: 5, v: 2 } });
ok(O.derive(c).lim === 20 && O.derive(c).dt === 10 + 20 + 5, 'NEX 99: limite de PE 20, DT 35');
c = mk({ cls: 'Ocultista', nex: 5, at: { a: 1, f: 1, i: 1, p: 3, v: 1 } });
ok(O.derive(c).dt === 14, 'DT de ritual NEX 5 Pre 3 = 14 (exemplo do livro)');
// --- sobrevivente
c = mk({ cls: 'Sobrevivente', est: 1, at: { a: 1, f: 1, i: 1, p: 1, v: 2 } });
ok(c.pvMax === 10 && c.pmMax === 3 && c.sanMax === 8 && O.derive(c).lim === 1, 'sobrevivente estágio 1: PV 8+Vig, PE 2+Pre, SAN 8, limite 1');
c = mk({ cls: 'Sobrevivente', est: 3, at: { a: 1, f: 1, i: 1, p: 1, v: 1 } });
ok(c.pvMax === 9 + 4 && c.sanMax === 12, 'sobrevivente estágio 3: +2 por estágio');
// --- defesa, carga, deslocamento
c = mk({ at: { a: 3, f: 2, i: 1, p: 1, v: 1 }, inv: [{ n: 'Proteção leve', k: 'p', df: 5, e: 2, eq: 1 }, { n: 'Escudo', k: 'p', df: 2, esc: 1, e: 2, eq: 1 }] });
let der = O.derive(c);
ok(der.def === 10 + 3 + 5 + 2, 'Defesa = 10 + Agi + proteções');
ok(der.carga.max === 10 && !der.carga.over, 'carga máxima = 5 x Força');
c = mk({ at: { a: 1, f: 0, i: 1, p: 1, v: 1 }, inv: [{ n: 'Pedra', e: 3, q: 1 }] });
der = O.derive(c);
ok(der.carga.max === 2 && der.carga.over && der.def === 10 + 1 - 5 && der.desl === 6, 'Força 0: carga 2; sobrecarga tira 5 de Defesa e 3 m');
c = mk({ at: { a: 1, f: 1, i: 1, p: 1, v: 1 }, inv: [{ n: 'Reforçada', k: 'p', df: 5, e: 2, eq: 1, mods: ['Reforçada'] }] });
ok(O.derive(c).def === 10 + 1 + 5 + 2, 'proteção reforçada +2');
// --- perícias
c = mk({ at: { a: 2, f: 3, i: 1, p: 1, v: 1 }, sk: { luta: 2, acrobacia: 1 } });
der = O.derive(c);
ok(der.sk.luta.dice === 3 && der.sk.luta.bonus === 10, 'Luta veterano: 3 dados (For) e +10');
ok(der.sk.acrobacia.bonus === 5 && der.sk.ciencias.can === false && der.sk.atletismo.can, 'treinado +5; só treinados bloqueia destreinado');
c = mk({ at: { a: 2, f: 1, i: 1, p: 1, v: 1 }, sk: { acrobacia: 1 }, inv: [{ n: 'Pesada', k: 'p', df: 10, pesada: 1, e: 5, eq: 1 }] });
ok(O.derive(c).sk.acrobacia.bonus === 0 && O.derive(c).rd >= 2, 'proteção pesada: −5 em perícia com carga e RD 2');
// --- d20
for (let i = 0; i < 300; i++) {
  for (const n of [1, 2, 3, 5]) { const p = O.pool(n); if (p.dice.length !== n || p.keep !== Math.max(...p.dice)) { ok(false, `pool(${n}) fica com o maior`); break; } }
  for (const n of [0, -1]) { const p = O.pool(n); if (p.dice.length !== 2 - n || p.keep !== Math.min(...p.dice)) { ok(false, `pool(${n}) fica com o menor`); break; } }
}
ok(true, 'pool: atributo 1+ fica com o maior; 0 rola 2 e fica com o menor; menos dados rolam mais');
const all = new Set(); for (let i = 0; i < 2000; i++) for (const v of O.pool(3).dice) all.add(v);
ok(Math.min(...all) === 1 && Math.max(...all) === 20, 'd20 cobre 1 a 20');
// --- dano e crítico
ok(JSON.stringify(O.parseDice('2d6+3')) === JSON.stringify({ n: 2, s: 6, flat: 3 }) && O.parseDice('lixo') === null, 'parseDice');
const dm = O.rollDamage('1d8', { mult: 2, flat: 3 });
ok(dm.rolls.length === 2 && dm.flat === 3 && dm.total >= 5 && dm.total <= 19, 'crítico multiplica só os dados (1d8+3 -> 2d8+3)');
ok(O.rollDamage('1d6', { mult: 3, plusDice: 1 }).rolls.length === 6, 'calibre grosso soma um dado antes do multiplicador');
ok(O.parseCrit('19/x3').mg === 19 && O.parseCrit('19/x3').mult === 3 && O.parseCrit('x2').mg === 20 && O.parseCrit('18').mg === 18 && O.parseCrit('19').mult === 2, 'parseCrit');
// --- armas
c = mk({ cls: 'Combatente', at: { a: 2, f: 3, i: 1, p: 1, v: 1 }, sk: { luta: 1, pontaria: 1 }, inv: [
  { n: 'Espada', k: 'a', g: 'cc', d: '1d8/1d10', c: '19', t: 'C', pf: 't', e: 1, eq: 1, mods: ['Cruel', 'Perigosa'] },
  { n: 'Pistola', k: 'a', g: 'fogo', d: '1d12', c: '18', t: 'B', pf: 's', e: 1, eq: 1, mods: ['Certeira', 'Calibre grosso'] },
  { n: 'Bazuca', k: 'a', g: 'fogo', d: '10d8', c: 'x2', t: 'I', pf: 'p', e: 2, eq: 1 }] });
der = O.derive(c);
const ws = O.weaponsOf(c, der);
const esp = ws.find((w) => w.n === 'Espada'), pis = ws.find((w) => w.n === 'Pistola'), baz = ws.find((w) => w.n === 'Bazuca');
ok(esp.skill === 'luta' && esp.dice === 3 && esp.atk === 5 && esp.dmgFlat === 3 + 2 && esp.mg === 17 && esp.mult === 2, 'espada: Luta, +For ao dano, cruel +2, perigosa +2 na margem');
ok(pis.skill === 'pontaria' && pis.dice === 2 && pis.atk === 5 + 2 && pis.dd === 1 && pis.dmgFlat === 0, 'pistola: Pontaria, certeira +2, calibre grosso +1 dado, sem Força no dano');
ok(baz.dice === 2 - 2 && baz.notes.length === 1, 'arma pesada sem proficiência: −2 dados');
ok(ws[0].n === 'Desarmado' && ws[0].dmgText === '1d3', 'sempre existe o ataque desarmado');
c = mk({ cls: 'Ocultista', inv: [{ n: 'Espada', k: 'a', g: 'cc', d: '1d8', c: '19', pf: 't', e: 1, eq: 1 }] });
ok(!O.weaponsOf(c, O.derive(c)).find((w) => w.n === 'Espada').prof, 'ocultista não usa arma tática');
const rr = O.resolveAttack({ keep: 19 }, 18, 15, 19);
ok(rr.hit && rr.crit && !O.resolveAttack({ keep: 19 }, 10, 15, 19).crit && O.resolveAttack({ keep: 20 }, 15, 15, 20).hit, 'crítico só quando acerta e o dado bate na margem; empate acerta');
// --- progressão
const cls = D.classes.find((x) => x.id === 'combatente');
let e = O.entitled(cls, 99);
ok(e.at === 4 && e.gr === 2 && e.pod === 6, `combatente NEX 99: 4 aumentos de atributo, 2 graus (${JSON.stringify(e)})`);
ok(O.entitled(cls, 5).at === 0 && O.entitled(cls, 20).at === 1, 'primeiro aumento de atributo em NEX 20%');
ok(O.patenteOf(0).n === 'Recruta' && O.patenteOf(55).n === 'Agente especial' && O.patenteOf(250).n === 'Agente de elite', 'patente por PP');
// --- limpeza de ficha de fora
const dirty = O.cleanChar({ name: 'x'.repeat(200), cls: 'mago', nex: 7, at: { a: 99, f: -3, zzz: 1 }, sk: { luta: 9, inventado: 3 }, pv: 9999, img: 'javascript:1', inv: [{ n: '' }, { n: 'Faca', k: 'a', d: 'd'.repeat(80) }], conds: 'x' });
ok(dirty.name.length === 60 && dirty.cls === 'Combatente' && dirty.nex === 5 && dirty.at.a === 5 && dirty.at.f === 0 && dirty.at.zzz === undefined, 'cleanChar corta e corrige campos');
ok(dirty.sk.luta === 3 && !('inventado' in dirty.sk) && dirty.pv === dirty.pvMax && !dirty.img && dirty.inv.length === 1 && dirty.inv[0].d.length === 30 && Array.isArray(dirty.conds), 'cleanChar: perícias, vida, imagem e itens');
ok(JSON.stringify(O.cleanChar(O.cleanChar(c))) === JSON.stringify(O.cleanChar(c)), 'cleanChar é idempotente');
ok(JSON.stringify(O.cleanChar(null)) === JSON.stringify(O.cleanChar({})), 'cleanChar(null) funciona');
// --- pontos de atributo
const b0 = O.attrBudget(mk({ at: { a: 1, f: 1, i: 1, p: 1, v: 1 } }));
ok(b0.left === 4, 'ficha nova: 4 pontos para distribuir');
ok(O.attrBudget({ cls: 'Combatente', at: { a: 3, f: 3, i: 0, p: 1, v: 2 } }).left === 0, 'um atributo em 0 dá 1 ponto extra (total 5)');
ok(O.attrBudget({ cls: 'Sobrevivente', at: { a: 1, f: 1, i: 1, p: 1, v: 1 } }).left === 3, 'sobrevivente: 3 pontos');
// --- condições automáticas
let cs = O.autoConds([], { pv: 4, pvMax: 10, san: 10, sanMax: 10 });
ok(cs.includes('machucado') && !cs.includes('morrendo'), 'metade ou menos de PV: machucado');
cs = O.autoConds(cs, { pv: 0, pvMax: 10, san: 3, sanMax: 10 });
ok(cs.includes('morrendo') && cs.includes('perturbado'), 'PV 0 morrendo; SAN pela metade perturbado');
cs = O.autoConds(cs, { pv: 8, pvMax: 10, san: 0, sanMax: 10 });
ok(!cs.includes('morrendo') && cs.includes('enlouquecendo') && !cs.includes('perturbado'), 'recuperou PV; SAN 0 enlouquecendo');
ok(O.dtMassivo(25) === 19 && O.dtMassivo(5) === 15, 'dano massivo: DT 15 +2 por 10 de dano');
// --- ameaças e equilíbrio
const dama = D.ameacas.find((m) => m.n === 'Dama de Sangue');
const npc = O.threatToNpc(dama, 'Dama de Sangue 1');
ok(npc.pv === 105 && npc.df === 20 && npc.atk[0].a[0] === 3 && npc.ds === 12 && npc.at.f === 3 && JSON.stringify(npc).length < 5000, 'ameaça vira "npc" de token (deslocamento em metros)');
ok(O.tokenSize({ tam: 'Enorme' }) === 3 && O.tokenSize({ tam: 'Médio' }) === 1 && O.tokenSize({}) === 1, 'tamanho do token');
const sg = O.suggestThreat(D.ameacas, 60);
ok(sg && sg.pv > 20 && sg.def >= 10 && /d6/.test(sg.dmg), `sugestão de ameaça para VD 60: ${JSON.stringify(sg)}`);
ok(O.suggestThreat(D.ameacas, 10).pv < O.suggestThreat(D.ameacas, 100).pv, 'VD maior, ameaça mais forte');
ok(O.balance(100, 50).label === 'Fácil' && O.balance(100, 100).label === 'Equilibrado' && O.balance(100, 150).label === 'Difícil' && O.balance(100, 300).label === 'Mortal' && O.balance(100, 190, true).label === 'Difícil', 'equilíbrio de VD');
// --- dados do compêndio
ok(D.sys === 'op' && D.skills.length === 28 && O.SK.length === 28 && D.skills.every((s, i) => s.id === O.SK[i][0] && s.at === ({ a: 'agi', f: 'for', i: 'int', p: 'pre', v: 'vig' })[O.SK[i][2]]), 'perícias do compêndio batem com as da regra');
ok(D.classes.length === 4 && D.classes.every((k) => O.CLS[k.id]), 'classes');
ok(D.classes.every((k) => (k.pv?.[0] ?? 0) === O.CLS[k.id].pv[0] && k.pe[0] === O.CLS[k.id].pe[0] && k.san[0] === O.CLS[k.id].san[0] && k.pv[1] === O.CLS[k.id].pv[1] && k.san[1] === O.CLS[k.id].san[1]), 'valores de PV/PE/SAN do compêndio batem com a regra');
ok(D.origens.length >= 40 && D.origens.every((o) => o.n && o.sk?.length === 2), `origens (${D.origens.length})`);
ok(D.rituais.length >= 80 && D.rituais.every((r) => r.n && r.ci >= 1 && r.ci <= 4 && r.el.length), `rituais (${D.rituais.length})`);
ok(new Set(D.rituais.map((r) => r.id)).size === D.rituais.length, 'ids de ritual únicos');
ok(new Set(D.ameacas.map((m) => m.id)).size === D.ameacas.length && D.ameacas.length >= 90, `ameaças (${D.ameacas.length}) com ids únicos`);
ok(D.ameacas.every((m) => m.n && m.vd >= 0 && m.pv > 0 && m.def >= 0 && m.at), 'toda ameaça tem VD, PV, Defesa e atributos');
ok(D.equip.armas.length >= 30 && D.equip.armas.every((w) => ['cc', 'disp', 'fogo'].includes(w.g) && ['s', 't', 'p'].includes(w.p)), 'armas');
ok(D.condicoes.some((x) => x.id === 'morrendo') && D.condicoes.some((x) => x.id === 'machucado') && D.condicoes.some((x) => x.id === 'perturbado'), 'condições usadas pela mesa existem no compêndio');
ok(D.insanidade.length === 20 && D.regras.nex.length === 20, 'tabela de insanidade e de NEX');
ok(D.rituais.length === 98 && D.rituais.every((r) => r.x && r.img?.length), 'os 98 rituais do pacote, todos com texto e símbolo');
ok(D.elementos.length === 5 && D.elementos.every((e) => e.img && e.c), 'cinco elementos com imagem e cor');
// elementos novos aprovados pelo Mestre e requisitos de poder
O.registerElements([{ n: 'Natureza', c: '#2f8f6b' }, { n: 'Sangue', c: '#000000' }]);
ok(O.ELEM.natureza?.n === 'Natureza' && O.ELEM.natureza.c === '#2f8f6b' && O.ELEM.sangue.c === '#b5121b', 'elemento novo entra e os do livro não são trocados');
ok(O.ritualElems({ el: ['energia', 'natureza'] }) === 'Energia / Natureza', 'ritual mostra o nome do elemento novo');
// banner da ameaça: elemento da mesa usa o banner enviado (e a cor dele); sem banner, o neutro com a cor; os do livro não mudam
O.registerElements([{ n: 'Natureza', c: '#2f8f6b', ban: 'blob:x/1' }, { n: 'Raiz', c: '#123456' }]);
ok(O.threatBanner({ el: 'natureza' }).img === 'blob:x/1' && O.threatBanner({ el: 'natureza' }).c === '#2f8f6b', 'banner enviado do elemento da mesa');
ok(O.threatBanner({ el: 'raiz' }).img.endsWith('realidade.webp') && O.threatBanner({ el: 'raiz' }).c === '#123456', 'sem banner: neutro com a cor do elemento');
ok(O.threatBanner({ el: 'sangue' }).img.endsWith('banner/sangue.webp') && O.threatBanner({ el: 'natureza', bn: 'diabo' }).img.endsWith('banner/diabo.webp'), 'banner do livro e o especial continuam');
O.registerElements([{ n: 'Natureza', c: '#2f8f6b', ban: 'https://x/y.png' }]);
ok(O.ELEM.natureza.ban === '', 'só blob: ou caminho do pacote vale como banner');
O.registerElements([]);
ok(!O.ELEM.natureza && Object.keys(O.ELEM).length === 9, 'sem aprovados: os cinco do livro e as quatro uniões');
ok(Object.values(O.UNIOES).every((e) => [e.img, e.ban].every((p) => fs.existsSync(ROOT + 'renderer/' + p)) && e.de.every((x) => O.ELEM[x].base)), 'as uniões têm símbolo, banner e os dois elementos');
ok(O.threatBanner({ el: 'intencao' }).img.endsWith('banner/intencao.webp') && O.threatBanner({ el: 'intencao', bn: 'deus' }).key === 'deus' && O.threatBanner({ el: 'medo' }).key === 'degolificada' && O.threatBanner({}).key === 'realidade', 'banner das uniões; os outros não mudam');
O.registerElements([{ n: 'Intenção', c: '#123456', img: 'blob:x/2' }]);
ok(O.ELEM.intencao.c === '#123456' && O.ELEM.intencao.img === 'blob:x/2' && O.ELEM.intencao.ban === O.UNIOES.intencao.ban, 'elemento da mesa com o nome de uma união vale no lugar dela');
O.registerElements([]);
ok(O.ELEM.intencao === O.UNIOES.intencao, 'apagado o da mesa, volta o de fábrica');
ok(O.textOn('#f1f1f1') === '#1a1414' && O.textOn('#9b2fc4') === '#fff', 'cor do texto sobre a etiqueta');
const pw = D.poderesGerais.find((p) => p.pr?.atr?.AGI) || {};
ok(O.reqUnmet({ at: { a: 1, f: 1, i: 1, p: 1, v: 1 }, sk: {}, nex: 5, pod: [] }, pw, D).length >= 1 && O.reqUnmet({ at: { a: 5, f: 1, i: 1, p: 1, v: 1 }, sk: { Acrobacia: 1 }, nex: 99, pod: [] }, { pr: { atr: { AGI: 2 } } }, D).length === 0, 'requisito de atributo');
ok(O.reqUnmet({ at: {}, sk: { Luta: 1 }, nex: 5, pod: [] }, { pr: { trOu: ['Luta', 'Pontaria'], nex: 30 } }, D).join() === 'NEX 30%', 'treinado em uma das duas + NEX');

// --- efeitos automáticos de origem, poderes e trilha
{
  const base = { cls: 'Combatente', nex: 35, at: { a: 2, f: 3, i: 1, p: 2, v: 3 } };
  const plain = mk(base);
  const pod = (n, k = 'geral') => ({ n, k, x: '' });
  let f = mk({ ...base, pod: [pod('Calejado', 'origem'), pod('Vitalidade Reforçada')] });
  ok(f.pvMax === plain.pvMax + 7 + 7, `NEX 35: Calejado +7 e Vitalidade Reforçada +7 PV (${plain.pvMax} → ${f.pvMax})`);
  ok(O.derive(f).sk.fortitude.bonus === O.derive(plain).sk.fortitude.bonus + 2, 'Vitalidade Reforçada: +2 em Fortitude');
  f = mk({ ...base, pod: [pod('Vitalidade Reforçada')], auto: 0 });
  ok(f.pvMax === plain.pvMax && f.auto === 0 && O.fxSum(f).list.length === 0, 'cálculo automático desligado não muda nada');
  f = mk({ ...base, pod: [pod('Vitalidade Reforçada'), pod('Personalidade Esotérica')], fxOff: ['vitalidadereforcada'] });
  ok(f.pvMax === plain.pvMax && f.pmMax === plain.pmMax + 3, 'desligar um efeito só tira ele; os outros seguem (+3 PE)');
  ok(O.effectsOf(f).find((e) => e.key === 'vitalidadereforcada').off && O.effectsOf(f).length === 2, 'a lista mostra o efeito desligado e o de quem vem');
  f = mk({ ...base, pod: [pod('Vontade Inabalável')] });
  ok(f.pmMax === plain.pmMax + 3 && O.derive(f).sk.vontade.bonus === 2, 'Vontade Inabalável: +1 PE por 10% de NEX (3) e +2 Vontade');
  f = mk({ ...base, nex: 35, pod: [pod('Dedicação', 'origem')] });
  ok(f.pmMax === mk({ ...base, nex: 35 }).pmMax + 4 && O.derive(f).lim === O.derive(plain).lim + 1, 'Dedicação NEX 35: +1 +1 a cada NEX ímpar = +4 PE, limite +1');
  f = mk({ ...base, pod: [pod('Cicatrizes Psicológicas', 'origem'), pod('Patrulha', 'origem'), pod('Atlético')] });
  ok(f.sanMax === plain.sanMax + 7 && O.derive(f).def === O.derive(plain).def + 2 && O.derive(f).desl === O.derive(plain).desl + 3, 'SAN +7, Defesa +2, deslocamento +3');
  f = mk({ ...base, pod: [pod('Reflexos Defensivos', 'classe'), pod('Tanque de Guerra', 'classe')] });
  ok(O.derive(f).def === O.derive(plain).def + 2 && O.derive(f).sk.reflexos.bonus === 2 && O.effectsOf(f).find((e) => e.key === 'tanquedeguerra').cond, 'Tanque de Guerra sem proteção pesada não vale (e diz por quê)');
  f = mk({ ...base, pod: [pod('Tanque de Guerra', 'classe')], inv: [{ n: 'Proteção pesada', k: 'p', df: 5, pesada: 1, eq: 1, e: 5 }] });
  ok(O.derive(f).rd === 4 && O.derive(f).def === O.derive(mk({ ...base, inv: f.inv })).def + 2, 'Tanque de Guerra com proteção pesada: +2 Defesa e +2 RD');
  f = mk({ ...base, pod: [pod('Mão Pesada', 'origem'), pod('Para Bellum', 'origem'), pod('Golpe de Sorte', 'paranormal')] });
  const cc = O.weaponInfo(f, O.derive(f), { n: 'Faca', k: 'a', g: 'cc', d: '1d4', c: '19', pf: 's', eq: 1 });
  const pl = O.weaponInfo(plain, O.derive(plain), { n: 'Faca', k: 'a', g: 'cc', d: '1d4', c: '19', pf: 's', eq: 1 });
  const fo = O.weaponInfo(f, O.derive(f), { n: 'Pistola', k: 'a', g: 'fogo', d: '1d12', c: '18', pf: 's', eq: 1 });
  const fo0 = O.weaponInfo(plain, O.derive(plain), { n: 'Pistola', k: 'a', g: 'fogo', d: '1d12', c: '18', pf: 's', eq: 1 });
  ok(cc.dmgFlat === pl.dmgFlat + 2 && cc.mg === pl.mg - 1 && cc.notes.some((n) => /Mão Pesada/.test(n)), 'Mão Pesada +2 no corpo a corpo, Golpe de Sorte +1 na margem, e a rolagem diz quem deu');
  ok(fo.dmgFlat === fo0.dmgFlat + 2 && !fo.notes.some((n) => /Mão Pesada/.test(n)), 'Para Bellum só em arma de fogo');
  f = mk({ ...base, pod: [pod('Sangue de Ferro', 'paranormal'), pod('Sangue de Ferro', 'paranormal')] });
  ok(f.pvMax === plain.pvMax + 2 * 7 * 2 && O.effectsOf(f)[0].count === 2, 'poder repetido soma duas vezes (Sangue de Ferro x2)');
  f = mk({ cls: 'Sobrevivente', est: 3, trilha: 'durao', at: { a: 1, f: 1, i: 1, p: 1, v: 1 } });
  ok(f.pvMax === mk({ cls: 'Sobrevivente', est: 3, at: { a: 1, f: 1, i: 1, p: 1, v: 1 } }).pvMax + 6, 'Durão: +6 PV no 3º estágio (agora pela lista de efeitos)');
  f = mk({ ...base, trilha: 'tropa-de-choque', pod: [] });
  ok(f.pvMax === plain.pvMax + 7 && O.effectsOf(f)[0].src.includes('Tropa de Choque'), 'Casca Grossa da trilha Tropa de Choque: +7 PV');
  ok(mk({ ...base, auto: 0 }).auto === 0 && mk(base).auto === 1 && mk({ ...base, fxOff: ['a', 'a'] }).fxOff.length === 1, 'auto e fxOff são guardados e limpos');
}
console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo.');
process.exit(fails ? 1 : 0);
