// Testes do RPGzitos Estúdio (missões, sons, mapas e arquivo para a mesa). Rode com: npm run test:estudio
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const json = (f) => JSON.parse(fs.readFileSync(ROOT + 'renderer/' + f, 'utf8'));
const { criarMissao, missaoTexto, lerCampanha } = await import(ROOT + 'estudio/missao.js');
const { musica, efeito, SONS, wav } = await import(ROOT + 'estudio/som.js');
const { planta, COLS, ROWS } = await import(ROOT + 'estudio/mapa.js');
const { campanha } = await import(ROOT + 'estudio/exportar.js');
const { crc } = await import(ROOT + 'estudio/zip.js');
const B = await import(ROOT + 'renderer/rpg/backup.js');
const D = { op: json('rpg-op.json'), hb: json('rpg-op-homebrew.json'), d2t: json('rpg-data.json') };
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FALHOU:', msg); } else console.log('ok  ', msg); };

// --- missões
const ideias = ['', 'Crianças somem num hospital abandonado em Curitiba. O Dr. Augusto Reis fazia rituais de sangue no porão.', 'Um navio sem tripulação aparece no porto', 'Lobos cercam uma vila no inverno', 'escola, internet caiu e a energia não volta', 'cemitério', 'Maria sumiu na floresta <b>ontem</b> {x}', '???'];
const ruins = [];
let total = 0;
const missoes = [];
for (const sis of ['op', 'd2t']) for (const ideia of ideias) for (const cenas of [3, 6]) for (const nivel of ['iniciante', 'epico']) for (let s = 0; s < 6; s++) {
  total++;
  const m = criarMissao(D, { ideia, sis, nivel, cenas, elemento: '' }, 's' + s);
  missoes.push(m);
  const t = missaoTexto({ ...m, ideia: '' }), ids = new Set([...m.pessoas, ...m.ameacas].map((x) => x.id));
  const motivo = /undefined|null|NaN|\[object/.test(t) ? 'valor vazio no texto' : !ideia.includes('{') && /[{}]/.test(t) ? 'marca {…} sobrando' : m.cenas.length !== cenas ? 'número de cenas' : !m.ameacas.length ? 'sem ameaça' : m.cenas.some((c) => !c.sons.length || c.sons.some((x) => !SONS[x]) || [...c.pessoas, ...c.ameacas].some((i) => !ids.has(i))) ? 'cena com som ou presença que não existe' : m.pistas.some((k) => !m.cenas.some((c) => c.id === k.cena)) ? 'pista sem cena' : '';
  if (motivo) ruins.push(`${motivo} (${sis}, "${ideia}", ${cenas}, ${nivel}, s${s})`);
}
ok(!ruins.length, `${total} missões completas ${ruins.slice(0, 3).join(' | ')}`);
const par = () => JSON.stringify(criarMissao(D, { ideia: ideias[1], sis: 'op', nivel: 'medio', cenas: 4, elemento: '' }, 'igual'));
ok(par() === par(), 'a mesma semente gera a mesma missão');
ok(criarMissao(D, { ideia: ideias[1], sis: 'op', nivel: 'medio', cenas: 4, elemento: '' }, 'z').elemento === 'sangue', 'o elemento vem da ideia');
ok(/Augusto Reis/.test(par()), 'a pessoa citada na ideia entra na missão');

// --- mapas: dá para andar por todas as casas livres
const partido = [];
for (const tipo of ['interno', 'caverna', 'floresta', 'mar', 'cemiterio', 'rua']) for (let s = 0; s < 40; s++) {
  const { M } = planta(tipo, s), livres = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (M[y][x] === 1) livres.push(x + y * COLS);
  const vistos = new Set([livres[0]]), f = [livres[0]];
  while (f.length) { const c = f.pop(), x = c % COLS, y = (c / COLS) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = X + Y * COLS; if (X >= 0 && Y >= 0 && X < COLS && Y < ROWS && M[Y][X] && !vistos.has(k)) { vistos.add(k); f.push(k); } } }
  if (livres.length < 60 || livres.some((k) => !vistos.has(k))) partido.push(tipo + s);
}
ok(!partido.length, `240 mapas sem área isolada ${partido.slice(0, 5)}`);

// --- som
const mau = (a) => a.e.length !== a.d.length || a.e.some((v) => !(Math.abs(v) <= 1)) || !a.e.some((v) => Math.abs(v) > 0.05);
ok(!Object.keys(SONS).filter((k) => { const a = efeito(k, { s: 3, elemento: 'sangue', tam: 'Grande' }); return mau(a) || a.e.length / a.taxa > 15; }).length, `${Object.keys(SONS).length} efeitos audíveis e com até 15 s`);
const mus = musica({ humor: 'tensao', elemento: 'medo', s: 5 });
ok(!mau(mus) && mus.seg > 30, 'música sem estouro e com mais de 30 s');
const w = wav(mus), v = new DataView(w.buffer, w.byteOffset);
ok(String.fromCharCode(...w.slice(0, 4)) === 'RIFF' && v.getUint32(4, true) === w.length - 8, 'cabeçalho do WAV');
ok(crc(new TextEncoder().encode('123456789')) === 0xcbf43926, 'CRC do zip');

// --- arquivo para a mesa: passa pelo importador de verdade do RPGzitos
let n = 0;
const ctx = { rid: () => String(++n), cleanChar: (c) => c, sysOk: () => true, uidOk: () => false, me: 'eu', imgId: (k) => 'arq-' + k };
for (const sis of ['op', 'd2t']) {
  const m = missoes.find((x) => x.sis === sis && x.ideia && x.cenas.length === 6);
  const img = {};
  for (const [p, l] of [['mapa:', m.cenas], ['cena:', m.cenas], ['pista:', m.pistas], ['rosto:', m.pessoas]]) for (const x of l) img[p + x.id] = { type: 'image/jpeg', data: 'AA==' };
  const brutos = sis === 'd2t' ? Object.fromEntries(m.ameacas.map((a) => [a.id, D.d2t.monsters.find((x) => x.n === a.n)])) : {};
  const lido = B.parseBackup(JSON.stringify(campanha(m, img, brutos))), r = lido.data && B.buildImport(lido.data, ctx);
  ok(r && !r.err && r.counts.scenes === 5 && r.counts.diary === 1 + m.cenas.length + m.pistas.length, `${sis}: a mesa importa cenas e diário`);
  const tk = r.recs.filter((x) => x.k === 'rpgk'), dia = r.recs.filter((x) => x.k === 'rpgd');
  ok(tk.length && tk.every((t) => t.hid && t.npc.n), `${sis}: ${tk.length} tokens, todos escondidos`);
  ok(dia.every((e) => !e.rev), `${sis}: nada do diário aparece antes da hora`);
  ok(r.recs.filter((x) => ['rpgn', 'rpgs'].includes(x.k)).every((x) => x.map?.img), `${sis}: toda cena tem mapa`);
  if (sis === 'd2t') ok(tk.some((t) => t.side === 'e' && t.npc.pvMax > 1), 'd2t: criaturas com ficha');
  const volta = lerCampanha(JSON.stringify(lido.data));
  ok(!volta.err && volta.cenas.length && !/undefined|\[object/.test(missaoTexto(criarMissao(D, { ideia: '', sis, nivel: 'medio', cenas: 4, campanha: volta }, 'c'))), `${sis}: a campanha serve de contexto`);
}
ok(!!lerCampanha('oi').err, 'arquivo errado dá aviso');
console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo');
process.exit(fails ? 1 : 0);
