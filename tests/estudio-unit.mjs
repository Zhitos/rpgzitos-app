// Testes do RPGzitos Studio (missões, sons, mapas e arquivo para a mesa). Rode com: npm run test:estudio
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const json = (f) => JSON.parse(fs.readFileSync(ROOT + 'renderer/' + f, 'utf8'));
const { criarMissao, missaoTexto, lerCampanha } = await import('../estudio/missao.js');
const { musica, efeito, SONS, wav } = await import('../estudio/som.js');
const { planta, COLS, ROWS } = await import('../estudio/mapa.js');
const { campanha } = await import('../estudio/exportar.js');
const { crc } = await import('../estudio/zip.js');
const B = await import('../renderer/rpg/backup.js');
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

// --- banco de ideias
const { lerIdeias, juntar, indexar, buscar } = await import('../estudio/banco.js');
const le = (n, t) => lerIdeias(n, t).ideias?.map((i) => [i.t, i.n, i.x].join('/'));
const igual = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), msg + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' ' + JSON.stringify(a)));
igual(le('a.csv', '\ufefftipo;nome;texto\r\nPista;Bilhete;"Diz ""fuja""; e só"\r\nNPC;Ana;Medo de água'), ['pista/Bilhete/Diz "fuja"; e só', 'personagem/Ana/Medo de água'], 'CSV do Excel, com aspas');
igual(le('a.csv', 'Um poço que responde\nUm trem vazio'), ['ideia//Um poço que responde', 'ideia//Um trem vazio'], 'CSV de uma coluna');
igual(le('a.txt', '# Pistas\n- Um anel\n- Um mapa\n- Uma carta\n\nPersonagens:\n- Bento: coveiro mudo'), ['pista//Um anel', 'pista//Um mapa', 'pista//Uma carta', 'personagem/Bento/coveiro mudo'], 'TXT com títulos e listas');
igual(le('a.txt', 'Um poço que responde\nLugar: capela sem porta'), ['ideia//Um poço que responde', 'lugar//capela sem porta'], 'TXT com uma ideia por linha');
igual(le('a.md', '## O Poço\n\nEle responde.\nSempre mente.\n\n## O Trem\n\nChega vazio.\nSai cheio.'), ['ideia/O Poço/Ele responde.\nSempre mente.', 'ideia/O Trem/Chega vazio.\nSai cheio.'], 'MD com um título por ideia');
igual(le('a.json', JSON.stringify({ monstros: [{ nome: 'Rastejo', descricao: 'Anda no teto' }], ganchos: ['Uma carta sem selo'] })), ['ameaca/Rastejo/Anda no teto', 'gancho//Uma carta sem selo'], 'JSON por categoria');
ok(lerIdeias('a.xlsx', 'PK').err && lerIdeias('a.json', '{').err && lerIdeias('a.txt', ' ').err, 'arquivo que não dá para ler avisa');
const mil = [];
const [q1, q2, q3] = [['farol', 'escola', 'mina', 'trem', 'mercado', 'teatro', 'ponte', 'fazenda'], ['some', 'canta', 'sangra', 'acorda', 'espera', 'mente'], ['padre', 'relojoeiro', 'menina', 'soldado', 'viúva', 'carteiro', 'médico']];
for (let i = 0; i < 12000; i++) mil.push({ n: '', x: `No ${q1[i % 8]} ${i}, alguém ${q2[i % 6]} por causa do ${q3[i % 7]}`, t: ['ideia', 'pista', 'cena', 'lugar'][i % 4], g: '' });
mil.push({ n: 'Irmã Celeste', x: 'Freira do hospital que esconde rituais de sangue', t: 'personagem', g: '' }, { n: '', x: 'Uma maca de hospital com sangue ainda quente', t: 'pista', g: '' }, { n: '', x: 'O hospital liga para o grupo, mas a linha foi cortada há anos', t: 'gancho', g: '' });
const t0 = Date.now(), bk = indexar(juntar([], [...mil, ...mil]).ideias), t1 = Date.now();
const mb = criarMissao(D, { ideia: ideias[1], sis: 'op', nivel: 'medio', cenas: 5, elemento: '' }, 'b', bk), t2 = Date.now();
ok(bk.ideias.length === mil.length, 'repetidas não entram duas vezes');
ok(t1 - t0 < 5000 && t2 - t1 < 1500, `banco de ${mil.length} ideias: indexa em ${t1 - t0} ms, missão em ${t2 - t1} ms`);
ok(mb.pessoas.some((p) => p.n === 'Irmã Celeste' && p.g === 'f') && mb.pistas.some((p) => /maca/.test(p.x)) && /linha foi cortada/.test(mb.gancho), 'as ideias que combinam entram na missão');
ok(!('banco' in mb.op) && JSON.stringify(mb).length < 30000, 'a missão guardada não carrega o banco inteiro');
ok(criarMissao(D, { ideia: '', sis: 'op', nivel: 'medio', cenas: 4 }, 'b', bk).ideia.length > 10, 'sem ideia escrita, parte do banco');
ok(buscar(bk, 'relojoeiro farol', 5).every(([i]) => /relojoeiro|farol/.test(i.x)), 'a busca acha pelas palavras');

// --- imagens do grupo
const { vestir, nomeDeArquivo, novoItem } = await import('../estudio/imagens.js');
igual(['padre_velho-02.png', 'IMG_20261222_101010.jpg', 'WhatsApp Image 2026-12-22 at 10.10.10.jpeg', 'Irmã Celeste.webp'].map(nomeDeArquivo), ['padre velho', '', '', 'Irmã Celeste'], 'nome da imagem vem do arquivo');
const fotos = [['npc', 'Irmã Celeste'], ['npc', 'astronauta'], ['fundo', 'hospital corredor'], ['fundo', 'praia'], ['item', 'maca'], ['item', 'violão'], ['npc', ''], ['mapa', 'hospital corredor'], ['mapa', 'navio']].map(([c, n], i) => ({ id: 'f' + i, c, n }));
const mv = vestir(structuredClone(mb), fotos, [{ n: 'Maca', x: 'Range sozinha', t: 'item', g: '' }]);
ok(mv.pessoas.find((p) => p.n === 'Irmã Celeste').foto === 'f0' && !mv.pessoas.some((p) => p.foto === 'f1' || p.foto === 'f6'), 'NPC usa a imagem com o nome dele');
ok(mv.cenas.filter((c) => c.foto).length === 1 && mv.cenas.find((c) => c.foto).foto === 'f2' && mv.cenas.filter((c) => c.fotoMapa).map((c) => c.fotoMapa).join() === 'f7' && mv.cenas.every((c) => c.tela !== 'arte'), 'mapa e cena entram só onde combinam, e a mesa abre no mapa');
igual(mv.itens.map((i) => [i.n, i.x]), [['Maca', 'Range sozinha']], 'item citado entra, com o texto do banco');
mv.cenas.find((c) => c.foto).tela = 'arte';
const cf = campanha(mv, Object.fromEntries([...mv.cenas.flatMap((c) => ['mapa:' + c.id, 'fundo:' + c.id]), 'item:' + novoItem(fotos[4]).id].map((k) => [k, { type: 'image/jpeg', data: 'AA==' }])));
const mapas = [cf.state.map, ...cf.scenes.map((s) => s.map)];
ok(mapas.filter((x) => x.nogrid && x.img.startsWith('fundo:')).length === 1 && cf.diary.some((e) => e.title === 'Item: Maca' && e.img), 'na mesa, a cena abre com o fundo e o item vira arte para mostrar');
ok(cf.tokens.every((t) => t.x >= 0 && t.x < 30 && t.y > 0 && t.y < 18), 'tokens dentro do fundo');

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

// --- som dos elementos e músicas de referência
const { PERFIS } = await import('../estudio/som.js');
const { medir, resumir, lugarDaPasta } = await import('../estudio/medir.js');
const { frase, pedidoMusica, pedidoTema, tomIngles, CONTEXTOS } = await import('../estudio/pedido-musica.js');
const frases = Object.keys(PERFIS).flatMap((e) => ['exploracao', 'tensao', 'confronto', 'calmaria'].map((c) => frase(e, c)));
ok(new Set(frases).size === frases.length && frases.every((f) => f.length < 900 && f.includes('no vocals') && !/undefined|false/.test(f)), 'IA de música: cada elemento e clima tem um pedido próprio');
ok(pedidoMusica({ elemento: 'sangue', clima: 'confronto' }).bpm > pedidoMusica({ elemento: 'morte', clima: 'tensao' }).bpm + 40, 'IA de música: Sangue é bem mais rápida que Morte');
igual(['Ré# menor', 'Dó maior', 'x'].map(tomIngles), ['D# minor', 'C major', ''], 'IA de música: tom traduzido');
igual(new Set(CONTEXTOS.map(([c]) => frase('morte', 'tensao', undefined, '', c))).size, CONTEXTOS.length, 'IA de música: cada contexto muda o pedido');
ok(CONTEXTOS.every(([c]) => frase('morte', 'tensao', undefined, '', c).includes('detuned old piano')), 'IA de música: o contexto não tira a marca do elemento');
{ const p = pedidoMusica({ elemento: 'medo', clima: 'tensao', ref: { bpm: 90 }, tom: 'E minor' }), t = pedidoTema('sangue', 1); igual([p.bpm, p.tom, t.quantas, t.duracao], [90, 'E minor', 3, 15], 'IA de música: a trilha usa o ritmo e o tom da base'); }
{
  const { conferirTreino, copiarTreino } = await import('../estudio/desktop/treinos.js'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-')), a = path.join(d, 'a'), b = path.join(d, 'b'), dados = new Uint8Array([1, 2, 3, 250]);
  const j = Buffer.from(JSON.stringify({ __metadata__: { rpgzitos: JSON.stringify({ nome: 'Mesa (Sangue)', tipo: 'musica', elemento: 'sangue', imagens: 4, contextos: ['medieval'] }) }, 'transformer.x.lora_A.weight': { dtype: 'F16', shape: [2], data_offsets: [0, 4] } })), n = Buffer.alloc(8); n.writeBigUInt64LE(BigInt(j.length));
  fs.writeFileSync(a, Buffer.concat([n, j, Buffer.from([9, 8, 7, 6])])); await copiarTreino(a, b, { nome: 'Tema ção', dados });
  const t = await conferirTreino(b, true), f = fs.readFileSync(b);
  igual([t.elemento, t.contextos, t.tema.nome, [...t.tema.dados], [...f.subarray(-4)], (Number(f.readBigUInt64LE()) + 8) % 8], ['sangue', ['medieval'], 'Tema ção', [1, 2, 3, 250], [9, 8, 7, 6], 0], 'treino exportado leva o elemento, o contexto e o tema');
  igual((await conferirTreino(a, true)).tema, undefined, 'treino sem tema continua valendo'); fs.rmSync(d, { recursive: true });
}
const curtas = Object.fromEntries(['morte', 'sangue', 'conhecimento', 'energia', 'medo'].map((e) => [e, musica({ humor: 'tensao', elemento: e, s: 7, curta: true })]));
ok(Object.values(curtas).every((a) => !mau(a) && a.seg < 45) && curtas.sangue.bpm > curtas.morte.bpm, 'cada elemento tem amostra curta, e Sangue é mais rápida que Morte');
ok(Object.values(PERFIS).every((p) => Object.values(p).every((x) => x >= 0 && x <= 1)), 'controles de som entre 0 e 1');
const bate = new Float32Array(32000 * 24); for (let b = 0; b < 48; b++) for (let i = 0; i < 4000; i++) bate[b * 16000 + i] += 0.5 * Math.exp(-i / 800) * Math.sin((i * 2 * Math.PI * [261.6, 329.6, 392, 523.2][b % 4]) / 32000);
const md = medir(bate, 32000);
ok(Math.abs(md.bpm - 120) <= 2 && md.tom === 'Dó maior', `mede ritmo e tom (${md.bpm}, ${md.tom})`);
ok(medir(new Float32Array(1000), 32000) === null && resumir([]) === null, 'música curta demais não é medida');
igual(lugarDaPasta('Músicas/Sangue/Combate/a.mp3', ['sangue', 'medo']), { elemento: 'sangue', clima: 'confronto' }, 'a pasta diz elemento e clima');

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
// --- criar tudo, apresentação e tokens
{
  const { planejar, PARTES } = await import('../estudio/producao.js'), { quadros, trilhaDa } = await import('../estudio/apresentar.js'), { limites, enquadrar } = await import('../estudio/tokens.js');
  const m = structuredClone(missoes[0]), tudo = Object.fromEntries(PARTES.map(([p]) => [p, true])), fotos = new Map(), tem = (id) => fotos.get(id) || null, l = planejar(m, tudo, false, tem);
  const conta = (p, x = l) => x.filter((i) => i.parte === p).length;
  ok(conta('npc') === m.pessoas.length && conta('fundo') === m.cenas.length && conta('mapa') === m.cenas.length && conta('token') === m.pessoas.length && conta('musica') === 3, 'criar tudo: a missão nova pede cada parte uma vez');
  ok(new Set(l.map((x) => x.chave)).size === l.length && l.filter((x) => x.tipo).every((x) => x.texto.length > 20 && !/undefined|null/.test(x.texto)), 'criar tudo: chaves únicas e descrições completas');
  ok(l.filter((x) => x.parte === 'momento').every((x) => x.rostos.length && x.rostos.length < 3 && x.rostos.every((r) => l.findIndex((y) => y.chave === r.de) < l.indexOf(x))), 'criar tudo: o retrato vem antes da cena que repete o rosto');
  ok(l.filter((x) => x.parte === 'npc').every((x) => !m.pessoas.some((p) => x.texto.includes(p.n))), 'criar tudo: o nome não vai para a descrição do retrato');
  for (const p of m.pessoas) { p.foto = 'f' + p.id; fotos.set(p.foto, { id: p.foto, rec: 1 }); } for (const c of m.cenas) { c.foto = 'a' + c.id; c.fotoMapa = 'b' + c.id; c.momento = 'c' + c.id; for (const k of [c.foto, c.fotoMapa, c.momento]) fotos.set(k, {}); } m.trilha[0].arquivo = 'x';
  ok(planejar(m, tudo, false, tem).map((x) => x.chave).join() === 't:t2,t:t3', 'criar tudo: continua só do que falta');
  fotos.delete(m.pessoas[0].foto); ok(planejar(m, { npc: true }, false, tem).length === 1, 'criar tudo: imagem apagada da Biblioteca volta para a lista');
  ok(planejar(m, { momento: true }, true, tem).every((x) => x.rostos.every((r) => r.foto && tem(r.foto))), 'criar tudo: rosto pronto é reaproveitado');
  const q = quadros(m), nomes = m.ameacas.map((a) => a.n);
  ok(q[0].ch === 'capa' && new Set(q.map((x) => x.ch)).size === q.length && m.pistas.every((k) => q.some((x) => x.ch === 'pista:' + k.id)), 'apresentar: tudo aparece uma vez');
  ok(q.every((x) => !nomes.includes(x.legenda)) && q.filter((x) => /^(ameaca|cena):/.test(x.ch)).every((x) => x.aviso), 'apresentar: ameaça é surpresa e não mostra o nome');
  ok(trilhaDa(m, m.cenas.at(-1)).humor === 'confronto' && trilhaDa(m, m.cenas[0]).humor === 'exploracao', 'apresentar: música certa para a cena');
  const d = new Uint8Array(20 * 10 * 4); for (let y = 3; y < 8; y++) for (let x = 6; x < 15; x++) d[(y * 20 + x) * 4 + 3] = 255;
  ok(JSON.stringify(limites(d, 20, 10)) === '{"x":6,"y":3,"w":9,"a":5}' && limites(new Uint8Array(800), 20, 10).w === 20, 'token: acha a figura no meio da transparência');
  const e = enquadrar({ w: 300, a: 600 }, false, 512); ok(e.x >= 0 && e.y >= 0 && e.x + e.w <= 512 && e.y + e.a <= 512, 'token: criatura cabe inteira');
  const quem = m.cenas.flatMap((c) => c.pessoas)[0], p = B.parseBackup(JSON.stringify(campanha(m, { ['token:' + quem]: { type: 'image/jpeg', data: 'AAAA' } }))); ok(!p.err && p.data.tokens.some((t) => t.img === 'token:' + quem), 'token: vai com a missão para o RPGzitos');
}

// ------------------------------------------------------------ mapa pronto para jogar
{
  const { abrir, fechar, paraMesa, visto, livre, temPlanta } = await import('../estudio/ambiente.js'), { fogLoad } = await import('../renderer/rpg/fog.js');
  const m = criarMissao(D, { ideia: 'Crianças somem num hospital abandonado', sis: 'op', cenas: 6 }, 'amb'), c = m.cenas.find((x) => x.mapa.tipo === 'interno'), a = abrir(c, 'op', { w: [], o: [35] });
  ok(a.w[0] && a.w.some((v) => !v) && a.nevoa, 'mapa pronto: prédio ganha paredes e é descoberto aos poucos');
  const [x, y] = Array.from({ length: 600 }, (_, i) => [i % 30, Math.floor(i / 30)]).find(([i, j]) => livre(a, i, j)), v = visto(a, x, y);
  ok(v[y * 30 + x] && v.filter(Boolean).length < a.w.filter((q) => !q).length, 'mapa pronto: a parede tampa a visão');
  const g = abrir({ ...c, amb: JSON.parse(JSON.stringify(fechar(a))) }, 'op'); ok(g.w.join() === a.w.join() && g.o.join() === a.o.join(), 'mapa pronto: guardar e abrir não muda nada');
  ok(!abrir({ ...c, fotoMapa: 'minha' }, 'op').w.some(Boolean) && temPlanta({ fotoMapa: 'ia', plantaDe: 'ia' }), 'mapa pronto: imagem do grupo começa sem parede; arte da IA por cima da planta mantém');
  const p = B.parseBackup(JSON.stringify(campanha(m, {}))), r = p.data, cs = [r.state, ...r.scenes];
  ok(!p.err && cs.every((s, i) => fogLoad(s.blk, 30, 20, 'w').join() === abrir(m.cenas[i], 'op').w.join() && s.fog.on === abrir(m.cenas[i], 'op').nevoa), 'mapa pronto: o RPGzitos recebe as paredes e a névoa de cada cena');
  ok(r.tokens.every((t) => { const i = t.sc === 'main' ? 0 : m.cenas.findIndex((q) => q.id === t.sc); return livre(abrir(m.cenas[i], 'op'), t.x, t.y); }), 'mapa pronto: ninguém nasce dentro da parede');
  ok(paraMesa(abrir(m.cenas.at(-1), 'op')).mist.lvl === 2 && paraMesa(abrir(m.cenas.at(-1), 'd2t')).mist.on === false, 'mapa pronto: membrana só em Ordem Paranormal');
}

console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo');
process.exit(fails ? 1 : 0);
