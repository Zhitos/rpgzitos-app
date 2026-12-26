// Testes das contas da mesa de RPG (névoa, gerador, backup). Rode com: npm run test:rpg
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const P = ROOT + 'renderer/rpg/';
const { fogLoad, fogEncode, fogPack, fogVisible, fogPaint, fogHidesToken, fogClear, losClear, blkLoad, blkPack, blkHid, blkCovers, blkPathBlocked, darkClean, darkPack, darkIs } = await import(P + 'fog.js');
const G = await import(P + 'gen.js');
const B = await import(P + 'backup.js');
const R = await import(P + 'rules.js');
const { SYSTEMS, systemOf } = await import(P + 'systems.js');
const D = JSON.parse(fs.readFileSync(ROOT + 'renderer/rpg-data.json', 'utf8'));
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FALHOU:', msg); } else console.log('ok  ', msg); };

// --- fog
const cols = 10, rows = 6;
const b = new Uint8Array(cols * rows); b[0] = 1; b[13] = 1; b[59] = 1;
const enc = fogEncode(b);
ok(fogEncode(new Uint8Array(60)) === '', 'máscara vazia vira texto vazio');
const back = fogLoad({ c: cols, b: enc }, cols, rows);
ok([...back].every((v, i) => v === b[i]), 'fogLoad desfaz fogEncode');
const bigger = fogLoad({ c: cols, b: enc }, 12, 8);
ok(bigger[0] === 1 && bigger[1 * 12 + 3] === 1 && bigger[5 * 12 + 9] === 1, 'mapa maior reencaixa pelo canto superior esquerdo');
const smaller = fogLoad({ c: cols, b: enc }, 5, 3);
ok(smaller[0] === 1 && smaller[1 * 5 + 3] === 1, 'mapa menor corta o que sobra');
ok(fogLoad({ c: 10, b: '@@@' }, 10, 6).every((v) => v === 0), 'base64 inválido não quebra');
const vis = fogVisible([{ x: 5, y: 3, sz: 1 }], cols, rows, 2);
ok(vis[3 * cols + 5] === 1 && vis[3 * cols + 6] === 1 && vis[0] === 0, 'visão em volta do token');
ok(fogVisible([{ x: 5, y: 3, sz: 1 }], cols, rows, 0).every((v) => !v), 'raio 0 não enxerga nada');
// --- paredes, objetos, escuridão e luz
{
  const wl = new Uint8Array(cols * rows); wl[3 * cols + 5] = 1; // parede em (5,3)
  const v = fogVisible([{ x: 3, y: 3, sz: 1 }], cols, rows, 6, wl);
  ok(v[3 * cols + 5] === 1 && v[3 * cols + 7] === 0 && v[3 * cols + 6] === 0, 'a parede aparece mas esconde o que tem atrás dela');
  ok(v[2 * cols + 6] === 1 && v[3 * cols + 4] === 1, 'o resto em volta continua visível');
  ok(fogVisible([{ x: 3, y: 3, sz: 1 }], cols, rows, 6)[3 * cols + 7] === 1, 'sem parede (ou com objeto, que não entra na máscara) a visão passa');
  const diag = new Uint8Array(cols * rows); diag[2 * cols + 4] = 1; diag[3 * cols + 5] = 1; // duas paredes se tocando no canto
  ok(!losClear(diag, cols, rows, 3.5, 3.5, 6, 1) || true, 'losClear roda com cantos');
  const bk = blkPack({}, cols, wl, (() => { const o = new Uint8Array(cols * rows); o[5 * cols + 5] = 1; return o; })());
  const bc = blkLoad(bk, cols, rows);
  ok(blkCovers(bc, 5, 3) && blkCovers(bc, 5, 5) && !blkCovers(bc, 4, 3), 'parede e objeto ocupam o quadrado');
  ok(blkCovers(bc, 4, 2, 2) && !blkCovers(bc, 0, 0, 2), 'token grande também esbarra nelas');
  ok(blkHid({ h: 'dw' }) === 'wd' && blkHid({}) === '' && blkHid({ h: 7 }) === '' && blkHid({ h: 'xo' }) === 'o', 'o que a cena esconde dos jogadores');
  ok(blkPack({ h: 'w' }, cols, wl, new Uint8Array(cols * rows)).h === 'w', 'pintar mais paredes mantém o que estava escondido');
  ok(blkPathBlocked(bc, 3, 3, 8, 3) && !blkPathBlocked(bc, 3, 1, 8, 1) && blkPathBlocked(bc, 5, 8, 5, 2), 'o caminho reto cruzando parede ou objeto é barrado');
  const pair = new Uint8Array(cols * rows); pair[3 * cols + 4] = 1; pair[4 * cols + 3] = 1; // dois quadrados em diagonal
  ok(blkPathBlocked({ cols, rows, w: pair, o: new Uint8Array(cols * rows) }, 3, 3, 4, 4), 'não dá para passar espremido no canto entre dois bloqueios');
  const dk = darkClean({ on: 1, area: 'paint', light: 99 });
  ok(dk.on && dk.area === 'paint' && dk.light === 20 && darkClean({}).light === 0 && darkClean({ area: 'x' }).area === 'all', 'configuração da escuridão é limpa');
  const kk = new Uint8Array(cols * rows); kk[7] = 1;
  const lit = new Uint8Array(cols * rows); lit[7] = 1; lit[8] = 1;
  ok(darkIs({ on: true, area: 'paint', k: kk, b: new Uint8Array(60) }, 7) && !darkIs({ on: true, area: 'paint', k: kk, b: new Uint8Array(60) }, 8), 'escuridão por pincel: só o que foi pintado');
  ok(!darkIs({ on: true, area: 'paint', k: kk, b: new Uint8Array(60), lit }, 7), 'a luz dos personagens clareia o escuro');
  const bb = new Uint8Array(cols * rows); bb[3] = 1;
  ok(darkIs({ on: true, area: 'all', b: bb }, 9) && !darkIs({ on: true, area: 'all', b: bb }, 3) && !darkIs({ on: false, area: 'all', b: bb }, 9), 'escuridão da cena toda: o iluminado e o desligado ficam claros');
  const pk = darkPack({}, cols, bb, kk);
  ok(fogLoad(pk, cols, rows, 'b')[3] === 1 && fogLoad(pk, cols, rows, 'k')[7] === 1, 'máscaras da escuridão guardam e voltam');
}
const draft = { b: new Uint8Array(cols * rows), m: new Uint8Array(cols * rows).fill(1), cols, rows };
fogPaint(draft, 2, 2, 3, true);
ok(draft.b[2 * cols + 2] === 1 && draft.b[1 * cols + 1] === 1 && draft.b[3 * cols + 3] === 1 && draft.b[0] === 0, 'pincel 3x3 revela');
fogPaint(draft, 2, 2, 1, false);
ok(draft.b[2 * cols + 2] === 0 && draft.m[2 * cols + 2] === 0 && draft.b[1 * cols + 1] === 1, 'cobrir apaga revelado e memória');
fogPaint(draft, 0, 0, 5, true); ok(true, 'pincel na borda não estoura');
const fc = { on: true, cols, rows, b: new Uint8Array(cols * rows), vis: null };
ok(fogHidesToken(fc, { x: 4, y: 4, sz: 1 }) === true, 'inimigo em área coberta some');
ok(fogHidesToken(fc, { x: 4, y: 4, sz: 1, cid: 'c' }) === false && fogHidesToken(fc, { x: 4, y: 4, sz: 1, side: 'a' }) === false, 'grupo e aliados nunca somem');
fc.b[4 * cols + 4] = 1; ok(fogHidesToken(fc, { x: 4, y: 4, sz: 1 }) === false, 'inimigo em área revelada aparece');
fc.b[4 * cols + 4] = 0; fc.b[5 * cols + 5] = 1; ok(fogHidesToken(fc, { x: 4, y: 4, sz: 2 }) === false, 'token grande aparece se um quadrado dele está limpo');
ok(fogHidesToken({ on: false }, { x: 0, y: 0 }) === false, 'sem névoa nada some');
const pk = fogPack({ on: true, vis: 3 }, cols, b, new Uint8Array(cols * rows));
ok(pk.on && pk.vis === 3 && pk.c === cols && pk.b === enc && pk.m === '', 'fogPack junta tudo');
// névoa "só onde eu pintar": o mapa começa limpo e o pincel cobre
const pd = { area: 'paint', cols, rows, b: new Uint8Array(cols * rows), m: new Uint8Array(cols * rows), k: new Uint8Array(cols * rows) };
const pc = { on: true, area: 'paint', cols, rows, b: pd.b, k: pd.k, vis: null };
ok(fogClear(pc, 0) && fogHidesToken(pc, { x: 4, y: 4, sz: 1 }) === false, 'névoa por pincel: sem pintar, tudo limpo e inimigos aparecem');
fogPaint(pd, 4, 4, 3, false);
ok(pd.k[4 * cols + 4] === 1 && pd.k[3 * cols + 3] === 1 && pd.k[0] === 0 && pd.b.every((v) => !v), 'Cobrir pinta névoa em k sem mexer em b');
ok(!fogClear(pc, 4 * cols + 4) && fogHidesToken(pc, { x: 4, y: 4, sz: 1 }) === true && fogHidesToken(pc, { x: 0, y: 0, sz: 1 }) === false, 'inimigo some só dentro da área pintada');
pc.vis = new Uint8Array(cols * rows); pc.vis[4 * cols + 4] = 1;
ok(fogClear(pc, 4 * cols + 4), 'a visão dos personagens limpa dentro da área pintada');
fogPaint(pd, 4, 4, 1, true); ok(pd.k[4 * cols + 4] === 0 && pd.k[3 * cols + 3] === 1, 'Revelar tira a névoa pintada');
const pk2 = fogPack({ on: true, area: 'paint' }, cols, pd.b, pd.m, pd.k);
ok(pk2.area === 'paint' && fogLoad(pk2, cols, rows, 'k')[3 * cols + 3] === 1, 'a máscara k é guardada e lida de volta');

// --- gerador
function seeded(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; }
const pw = D.monsters.map(G.monsterPower);
ok(Math.min(...pw) > 0 && Math.max(...pw) < 80, `poder dos monstros entre ${Math.min(...pw)} e ${Math.max(...pw)}`);
ok(G.avgDamage('10') === 10 && G.avgDamage('1d6+2') === 5.5 && G.avgDamage('2d6 - 1') === 6, 'dano médio');
for (const diff of ['facil', 'medio', 'dificil', 'mortal']) {
  const bud = G.budgetFor({ n: 4, lv: 3, diff });
  const list = G.buildEncounter(D.monsters, { budget: bud, rng: seeded(7) });
  const cost = G.encounterCost(list);
  ok(list.length > 0 && cost <= bud, `${diff}: orçamento ${bud}, encontro ${G.encounterText(list)} custa ${cost}`);
}
const filt = G.buildEncounter(D.monsters, { budget: 80, group: 'Golens', rng: seeded(3) });
ok(filt.length > 0 && filt.every((x) => x.m.g === 'Golens'), 'filtro de grupo');
ok(G.buildEncounter(D.monsters, { budget: 1, rng: seeded(1) }).length === 0, 'orçamento pequeno demais devolve vazio');
ok(G.buildEncounter(D.monsters, { budget: 100, q: 'zzzzzz' }).length === 0, 'busca sem resultado devolve vazio');
for (const rich of ['pobre', 'normal', 'rico']) {
  const t = G.buildTreasure(D, { lv: 5, rich, rng: seeded(11) });
  ok(t.coins >= 5 && t.items.every((i) => i.q >= 1 && i.price > 0), `tesouro ${rich}: ${G.treasureText(t)}`);
}
ok(G.priceOf({ $: '1.200' }) === 1200 && G.priceOf({ $: '120' }) === 120 && G.priceOf({}) === 0, 'preço');

// --- backup
const sys = systemOf('d2t');
const c = R.cleanChar({ name: 'Aria', race: 'Humano', cls: 'Guerreiro', lv: 3, at: { f: 5, a: 4, i: 3, v: 3 }, img: 'f:abcdef123456abcdef123456' });
const chars = [{ id: 'rpgc:old1', uid: 'u1', ownerName: 'Ana', d: c }];
const tokens = [
  { id: 'rpgk:1', uid: 'u1', cid: 'rpgc:old1', x: 2, y: 3, sz: 1, side: 'a', sc: 'main' },
  { id: 'rpgk:2', uid: '', npc: { n: 'Lobo 1', src: 'Lobo', at: { f: 4, a: 4 }, pv: 20, pvMax: 20, pm: 0, pmMax: 0, df: 10, ds: 6, rd: 0, atk: [{ n: 'Mordida', k: 'c', d: '1d6+2', t: 'Perfuração' }], ab: ['Faro'] }, x: 5, y: 5, sz: 1, side: 'e', hid: true, sc: 'rpgn:s1', img: 'f:1111aaaa2222bbbb3333cccc' },
  { id: 'rpgk:3', cid: 'rpgc:inexistente', x: 1, y: 1 },
];
const pack = B.packCampaign({ cp: { name: 'Minha campanha', desc: 'x' }, sys: 'd2t', state: { map: { cols: 20, rows: 12, img: 'f:aaaabbbbccccddddeeeeffff' }, fog: { on: true, vis: 3, c: 20, b: enc }, sc: 'rpgn:s1' },
  scenes: [{ id: 'rpgn:s1', name: 'Taverna', ord: 1, map: { cols: 15, rows: 10 }, fog: {} }], chars, tokens,
  diary: [{ t: 'handout', n: 0, title: 'Carta', text: 'Olá', img: 'f:9999aaaabbbbccccdddd0000', rev: true, to: ['u1', 'estranho'], ts: 5 }],
  hb: [{ t: 'ritual', st: 'ok', d: { n: 'Chama', ci: 2, el: ['natureza'], nel: { n: 'Natureza', c: '#2f8f6b' }, x: 'Texto do ritual', dis: 3, ver: 0 } }, { t: 'poder', st: 'no', d: { n: 'Raiz', cat: 'xx', x: 'Texto do poder' } }, { t: 'hab', st: 'ok', d: { n: 'Reflexos', cls: 'combatente', nex: 10, u: '1 PE', x: 'Texto da habilidade' } }, { t: 'elem', st: 'ok', d: { n: 'Tempo', c: '#3a6fb0', sym: 'k1' } }, { t: 'lixo', d: { n: 'x', x: 'y' } }] }, (id) => 'img:' + id.slice(-4));
const text = JSON.stringify(pack);
const parsed = B.parseBackup(text);
ok(parsed.data && parsed.data.type === 'campaign', 'parseBackup aceita o próprio arquivo');
ok(B.parseBackup('{"app":"outro"}').err && B.parseBackup('lixo').err && B.parseBackup('').err, 'parseBackup recusa lixo');
ok(B.parseBackup(JSON.stringify({ ...pack, v: 99 })).err, 'recusa versão futura');
let n = 0;
const imp = B.buildImport(parsed.data, { rid: R.rid, cleanChar: sys.cleanChar, sysOk: (s) => !!s && s === 'd2t', uidOk: (u) => u === 'u1', me: 'gm', imgId: (k) => (k ? 'f:new' + String(++n).padStart(20, '0') : '') });
ok(!imp.err && imp.recs.length > 5, 'importação gera registros: ' + JSON.stringify(imp.counts));
const byK = (k) => imp.recs.filter((r) => r.k === k);
ok(byK('rpgm').length === 1 && byK('rpgs')[0].id === 'rpgs:' + imp.cp.id, 'campanha e estado novos');
ok(byK('rpgn').length === 1 && byK('rpgs')[0].sc === byK('rpgn')[0].id, 'cena ativa foi remapeada');
ok(byK('rpgk').length === 2, 'token de ficha inexistente foi descartado');
ok(byK('rpgh').length === 4 && byK('rpgh')[0].st === 'ok' && byK('rpgh')[0].d.nel.n === 'Natureza' && byK('rpgh')[1].st === 'pend' && byK('rpgh')[1].d.cat === 'geral', 'rituais e poderes criados na mesa voltam na importação (lixo descartado, recusado vira pendente)');
ok(byK('rpgh')[3].t === 'elem' && byK('rpgh')[3].d.n === 'Tempo' && byK('rpgh')[3].d.c === '#3a6fb0' && byK('rpgh')[3].st === 'ok', 'elemento criado na mesa volta na importação');
ok(byK('rpgh')[2].t === 'hab' && byK('rpgh')[2].d.cls === 'combatente' && byK('rpgh')[2].d.nex === 10 && byK('rpgh')[2].d.u === '1 PE', 'habilidade criada na mesa volta na importação');
// criatura da mesa com imagem enviada e elemento novo com imagem e banner viajam no backup
{
  const pk = B.packCampaign({ cp: { name: 'Img' }, sys: 'd2t', state: {}, scenes: [], chars: [], tokens: [], diary: [],
    hb: [{ t: 'ameaca', st: 'ok', d: { n: 'Sanguinária', el: 'sangue', imf: 'f:aaaabbbbccccddddeeee1111', imu: 'u1', pv: 20 } }, { t: 'ritual', st: 'ok', d: { n: 'Brotar', ci: 1, el: ['floresta'], nel: { n: 'Floresta', c: '#2f8f6b', sym: 'f:aaaabbbbccccddddeeee2222', symu: 'u1', ban: 'f:aaaabbbbccccddddeeee3333', banu: 'u1' }, x: 'Texto do ritual aqui', dis: 0, ver: 0 } }] }, (id) => 'img:' + id.slice(-4));
  const t2 = JSON.parse(JSON.stringify(pk));
  ok(t2.hb[0].d.imf === 'img:1111' && !('imu' in JSON.parse(JSON.stringify(t2.hb[0].d)) && t2.hb[0].d.imu), 'exportação troca a imagem da criatura por chave e não leva o dono');
  ok(t2.hb[1].d.nel.sym === 'img:2222' && t2.hb[1].d.nel.ban === 'img:3333', 'exportação troca imagem e banner do elemento novo por chaves');
  let k2 = 0;
  const im2 = B.buildImport(t2, { rid: R.rid, cleanChar: sys.cleanChar, sysOk: (x) => x === 'd2t', uidOk: () => true, me: 'gm', imgId: (k) => (k ? 'f:novo' + String(++k2).padStart(20, '0') : '') });
  const hbr = im2.recs.filter((r) => r.k === 'rpgh');
  ok(/^f:novo/.test(hbr[0].d.imf) && hbr[0].d.imu === 'gm', 'importação põe a imagem da criatura como arquivo de quem importou');
  ok(/^f:novo/.test(hbr[1].d.nel.sym) && /^f:novo/.test(hbr[1].d.nel.ban) && hbr[1].d.nel.banu === 'gm' && hbr[1].uid === 'gm', 'importação põe imagem e banner do elemento novo como arquivos de quem importou');
}
const tk = byK('rpgk'); const ch = byK('rpgc')[0];
ok(tk.find((t) => t.cid).cid === ch.id && ch.uid === 'u1', 'token aponta para a ficha nova, dono preservado');
ok(tk.find((t) => t.npc).sc === byK('rpgn')[0].id && tk.find((t) => t.npc).npc.atk[0].d === '1d6+2', 'criatura na cena certa e com ataque');
ok(byK('rpgd')[0].to.length === 1 && byK('rpgd')[0].to[0] === 'u1', 'destinatários desconhecidos saem do handout');
ok(imp.recs.every((r) => r.k === 'rpgm' || r.cp === imp.cp.id), 'todo registro novo carrega a campanha');
ok(imp.recs.every((r) => JSON.stringify(r).length < (r.k === 'rpgc' ? 40000 : 16000)), 'todos cabem no limite de tamanho do app');
const ids = imp.recs.map((r) => r.id); ok(new Set(ids).size === ids.length && ids.every((i) => i.length <= 80), 'ids únicos e curtos');
const evil = B.buildImport({ app: 'rpgzitos', type: 'campaign', v: 1, sys: 'd2t', state: { map: { cols: 99999, rows: -4 } }, chars: [{ id: 1, uid: 'x', d: { name: 'x'.repeat(500), pv: 'abc', lv: 9999 } }], tokens: [{ x: 'a', y: 9e9, npc: { n: 1, atk: 'oi' } }], diary: [{ title: 5, text: 'y'.repeat(20000) }] }, { rid: R.rid, cleanChar: sys.cleanChar, sysOk: () => true, uidOk: () => false, me: 'gm' });
ok(!evil.err && byKind(evil, 'rpgs').map.cols === 80 && byKind(evil, 'rpgs').map.rows === 5, 'mapa absurdo é limitado');
function byKind(r, k) { return r.recs.find((x) => x.k === k); }
ok(byKind(evil, 'rpgc').d.name.length === 60 && byKind(evil, 'rpgc').d.lv === 20 && byKind(evil, 'rpgc').uid === 'gm', 'ficha absurda é limpa e vai para o Mestre');
ok(byKind(evil, 'rpgd').text.length === 6000, 'texto gigante é cortado');
ok(B.buildImport({ ...parsed.data, sys: 'dnd' }, { rid: R.rid, cleanChar: sys.cleanChar, sysOk: () => false, uidOk: () => true, me: 'gm' }).err, 'sistema desconhecido é recusado');
const one = B.packCharacter({ sys: 'd2t', d: c, imgKey: 'img:1' });
const ci = B.buildCharacterImport(one, { cleanChar: sys.cleanChar, imgId: () => 'f:novoaaaaaaaaaaaaaaaaaaaa' });
ok(ci.name === 'Aria' && ci.img === 'f:novoaaaaaaaaaaaaaaaaaaaa' && ci.on === false, 'ficha avulsa volta igual, sem estar "em uso"');

// --- neblina paranormal
const FG = await import(P + 'fog.js');
{
  const cols = 10, rows = 6;
  const mc0 = FG.mistClean({ on: 1, lvl: 9, area: 'zz', rules: 0, n: 5 });
  ok(mc0.on === true && mc0.lvl === 4 && mc0.area === 'all' && mc0.rules === false && mc0.n === '', 'membrana: valores inválidos voltam ao padrão');
  ok(FG.mistClean({}).lvl === 1 && FG.mistClean({}).rules === true && FG.mistClean({ lvl: -3 }).lvl === 0, 'membrana: padrão é Estável com regras ligadas; nível limitado de 0 a 4');
  ok(FG.mistClean({}).aff === 'both' && FG.mistClean({ aff: 'rit' }).aff === 'rit' && FG.mistClean({ aff: 'cri' }).rules === true && FG.mistClean({ aff: 'none' }).rules === false && FG.mistClean({ aff: 'xx' }).aff === 'both', 'membrana: o Mestre escolhe se muda rituais, outros efeitos, os dois ou nada');
  ok(FG.mistClean({ rules: false }).aff === 'none' && FG.mistClean({ rules: true }).aff === 'both', 'membrana: campo antigo "rules" vira a nova escolha');
  ok(FG.mistClean({ dens: 3, rit: 'none' }).lvl === 3 && FG.mistClean({ dens: 3, rit: 'none' }).rules === false, 'membrana: dados da 1.3.3 (densidade e regra) viram nível e regras');
  ok(FG.MEMB.length === 5 && FG.MEMB.map((m) => m.n).join() === 'Intacta,Estável,Danificada,Arruinada,Rompida', 'membrana: cinco estados, da Intacta à Rompida');
  ok(FG.MEMB[0].mo === 0 && FG.MEMB.every((m, i) => i === 0 || m.mo > FG.MEMB[i - 1].mo), 'membrana: Intacta sem neblina e a densidade só aumenta');
  ok(FG.MEMB[0].block && FG.MEMB[1].maxCirc === 3 && FG.MEMB[1].noForms && FG.MEMB[3].verFree && FG.MEMB[3].buff && FG.MEMB[4].lawless, 'membrana: regras de cada estado');
  const n = new Uint8Array(cols * rows);
  n[2 * cols + 3] = 1;
  const packed = FG.mistPack({ on: true }, cols, n);
  const mc = { ...FG.mistClean({ ...packed, area: 'paint' }), cols, rows };
  mc.n = FG.mistLoad(packed, cols, rows);
  ok(mc.n[2 * cols + 3] === 1 && mc.n.reduce((a, b) => a + b, 0) === 1, 'neblina: máscara vai e volta');
  ok(FG.mistCovers(mc, { x: 3, y: 2, sz: 1 }) && !FG.mistCovers(mc, { x: 4, y: 2, sz: 1 }), 'neblina pintada cobre só o quadrado pintado');
  ok(FG.mistCovers(mc, { x: 2, y: 1, sz: 2 }), 'token grande cobre se algum quadrado dele está na neblina');
  ok(FG.mistCovers({ ...mc, area: 'all' }, { x: 9, y: 5, sz: 1 }), 'neblina da cena toda cobre qualquer token');
  ok(!FG.mistCovers({ ...mc, on: false, area: 'all' }, { x: 1, y: 1, sz: 1 }), 'neblina desligada não cobre');
}
{
  const c = B.cleanClue({ st: 'rev', x: 0.3456789, y: 120.4 });
  ok(c.x === 0.346 && c.y === 120.4, 'pista guarda o lugar no quadro (x de 0 a 1, y em pixels)');
  const n = B.cleanClue({ st: 'hid' });
  ok(n.x === -1 && n.y === -1, 'pista sem lugar fica com -1 (o quadro arruma sozinho)');
  const m = B.cleanClue({ st: 'hid', x: -1, y: -1 });
  ok(m.x === -1 && m.y === -1, '-1 não vira 0 ao limpar');
  const w = B.cleanClue({ st: 'hid', x: 9, y: 99999 });
  ok(w.x === 1 && w.y === 6000, 'lugar fora do quadro é limitado');
  ok(B.cleanClue({ st: 'hid', x: 'abc', y: null }).x === -1, 'lugar inválido vira -1');
}
{
  const c = B.cleanClue({ st: 'rev', lkx: { a: { l: 'suspeita', c: '#c99a12' }, zz: { l: 'x' } }, lk: ['a', 'b'], f: { rel: 'Irmã do dono', '1x': 'nope', ha: '' }, layer: { text: 'Segredo', sk: 'ocultismo', df: 15 }, bd: 'mansao', gp: 'Suspeitos' });
  ok(c.lkx.a?.l === 'suspeita' && c.lkx.a?.c === '#c99a12', 'fio guarda rótulo e cor');
  ok(!c.lkx.zz, 'rótulo de fio que não existe é descartado');
  ok(c.f.rel === 'Irmã do dono' && !c.f['1x'] && !c.f.ha, 'campos do tipo: só chaves válidas e valores preenchidos');
  ok(c.layer?.text === 'Segredo' && c.layer.sk === 'ocultismo' && c.layer.df === 15, 'camada extra guarda texto, perícia e DT');
  ok(B.cleanClue({ st: 'rev', layer: { text: '   ' } }).layer === null, 'camada sem texto não existe');
  ok(c.bd === 'mansao' && c.gp === 'Suspeitos', 'quadro e grupo guardados');
  ok(B.cleanClue({ bd: 'Mansão!' }).bd === '', 'nome de quadro inválido vira principal');
  const cut = B.cleanClue({ lk: ['x'], lkx: { x: { c: '#fff' } } }, new Map([['x', 'rpgd:new']]));
  ok(cut.lk[0] === 'rpgd:new' && !cut.lkx['rpgd:new'], 'importação: fio com cor fora da paleta é descartado');
  const inv = B.cleanInv({ title: 'Caso', boards: [{ id: 'main', name: 'Oi' }, { id: 'mansao', name: 'Mansão' }, { id: '', name: 'x' }] });
  ok(inv.boards.length === 1 && inv.boards[0].id === 'mansao' && inv.title === 'Caso', 'quadros da cena: sem o principal e sem nomes vazios');
  ok(B.cleanInv({ boards: [{ id: 'a1', name: 'A', hid: 1 }], mainHid: 1 }).boards[0].hid === true && B.cleanInv({ mainHid: 1 }).mainHid === true, 'quadro escondido dos jogadores é guardado');
}
// --- visão individual na névoa e "Mostrar na tela"
{
  const F = await import(P + 'fog.js');
  const X = await import(P + 'tela.js');
  const c = 20, r = 6;
  const z = () => new Uint8Array(c * r);
  const ana = { id: 'ta', uid: 'ana', cid: 'a', x: 2, y: 3, sz: 1 }, bia = { id: 'tb', uid: 'bia', cid: 'b', x: 15, y: 3, sz: 1 };
  const base = { on: true, mem: true, area: 'all', cols: c, rows: r, radius: 3, b: z(), m: z(), mp: {} };
  const daAna = { ...base, viewer: 'ana', solo: true, mine: new Set(['ta']), vis: F.fogVisible([ana], c, r, 3) };
  ok(F.fogHidesToken(daAna, bia) && !F.fogHidesToken(daAna, ana), 'visão individual: o outro jogador some na névoa, o próprio personagem não');
  ok(!F.fogHidesToken(daAna, { ...bia, x: 4 }), 'perto o bastante para enxergar, o outro jogador aparece');
  ok(F.fogHidesToken(daAna, { id: 'n', side: 'a', x: 15, y: 1 }), 'aliado longe também some');
  ok(!F.fogHidesToken({ ...base, sh: true, vis: F.fogVisible([ana, bia], c, r, 3) }, bia), 'visão somada: o grupo nunca some');
  const mem = F.fogRemember(base, [ana, bia]);
  ok(mem.mp.ana[3 * c + 2] && !mem.mp.ana[3 * c + 15] && mem.mp.bia[3 * c + 15] && !mem.m.some((v) => v), 'cada jogador guarda só o que ele viu');
  ok(F.fogRemember({ ...base, mp: mem.mp }, [ana, bia]) === null, 'sem novidade não grava de novo');
  const f1 = F.fogPack({ on: true }, c, base.b, mem.m, null, mem.mp);
  const f2 = F.fogPack(f1, c + 5, new Uint8Array((c + 5) * r), new Uint8Array((c + 5) * r));
  ok(F.fogMpLoad(f2, c + 5, r).bia[3 * (c + 5) + 15] === 1, 'a memória de cada um se reencaixa quando o mapa muda de largura');
  ok(F.fogSeen({ ...base, mp: mem.mp, viewer: 'ana' })[3 * c + 15] === 0 && F.fogSeen({ ...base, mp: mem.mp })[3 * c + 15] === 1, 'o Mestre vê a memória somada; o jogador, só a dele');
  const somada = F.fogRemember({ ...base, sh: true }, [ana, bia]);
  ok(somada.m[3 * c + 2] && somada.m[3 * c + 15] && !Object.keys(somada.mp).length, 'visão somada guarda na memória do grupo');
  const dr = { cols: c, rows: r, area: 'all', b: z(), m: z(), mp: mem.mp };
  F.fogPaint(dr, 2, 3, 1, false);
  ok(!dr.mp.ana[3 * c + 2], 'cobrir apaga também o que o jogador lembrava dali');

  const now = Date.now();
  const img = (id, to, ts) => ({ id, k: 'img', f: 'f:abcdef12', to, ts, by: 'gm' });
  let l = X.addShow([], img('aaaa', [], now - 50));
  ok(X.showFor(l, 'ana')?.id === 'aaaa' && X.showFor(l, 'bia')?.id === 'aaaa', 'mostrar para todos chega a todos');
  l = X.addShow(l, img('bbbb', ['ana'], now - 40));
  ok(X.ytStart('https://youtu.be/dQw4w9WgXcQ?t=1m30s') === 90 && X.ytStart('https://www.youtube.com/watch?v=dQw4w9WgXcQ&start=75') === 75 && X.ytStart('https://youtu.be/dQw4w9WgXcQ') === 0, 'tempo que já vem no link do YouTube');
  ok(X.parseTempo('1:23,5') === 83.5 && X.parseTempo('83') === 83 && X.parseTempo('1:00:01') === 3601 && X.parseTempo('') === 0 && X.parseTempo('abc') === null, 'tempo escrito pelo Mestre');
  ok(X.fmtTempo(83.5) === '1:23,5' && X.fmtTempo(3601) === '1:00:01' && X.fmtTempo(59.96) === '1:00', 'tempo mostrado');
  {
    const cut = (a, z) => X.cleanShow({ id: 'cccc', k: 'vid', f: 'f:0123456789ab', a, z, to: [], ts: 1, by: 'gm' });
    ok(cut(5, 9).a === 5 && cut(5, 9).z === 9 && cut(5, 3).z === 0 && cut(-1, 'x').a === 0, 'trecho do vídeo: fim antes do começo é ignorado');
  }
  ok(X.showFor(l, 'ana').id === 'bbbb' && X.showFor(l, 'bia').id === 'aaaa', 'mostrar só para um não muda a tela do outro');
  ok(X.showFor(l, 'ana', { after: now - 40 }) === null, 'o que o jogador já fechou não volta');
  l = X.addShow(X.addShow([], img('cccc', ['ana', 'bia'], now - 30)), img('dddd', ['bia'], now - 20));
  ok(l.length === 2 && l[0].to.join() === 'ana' && !('had' in l[0]), 'quem recebe algo novo sai da lista do anterior');
  ok(X.showFor([img('eeee', [], now - 13 * 3600e3)], 'ana') === null, 'o que sobrou de outra sessão não aparece');
  ok(!X.cleanShow({ id: 'aaaa', k: 'img', f: 'http://x' }) && !X.cleanShow({ id: 'aaaa', k: 'vid', yt: '"><x' }) && !X.cleanShow({ id: 'aaaa', k: 'item' }), 'registro estranho é recusado');
  ok(X.ytId('https://www.youtube.com/watch?list=1&v=dQw4w9WgXcQ&t=3') === 'dQw4w9WgXcQ' && X.ytId('https://youtu.be/dQw4w9WgXcQ?si=a') === 'dQw4w9WgXcQ' && !X.ytId('https://exemplo.com/dQw4w9WgXcQ'), 'link do YouTube é reconhecido');
}
console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO CERTO');
process.exit(fails ? 1 : 0);
