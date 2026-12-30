// Testes do RPGzitos Studio (missões, sons, mapas e arquivo para a mesa). Rode com: npm run test:estudio
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const json = (f) => JSON.parse(fs.readFileSync(ROOT + 'renderer/' + f, 'utf8'));
const { criarMissao, missaoTexto, lerCampanha } = await import('../estudio/missao.js');
const { musica, wav } = await import('../estudio/som.js');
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
  const motivo = /undefined|null|NaN|\[object/.test(t) ? 'valor vazio no texto' : !ideia.includes('{') && /[{}]/.test(t) ? 'marca {…} sobrando' : m.cenas.length !== cenas ? 'número de cenas' : !m.ameacas.length ? 'sem ameaça' : m.cenas.some((c) => !c.sons.length || [...c.pessoas, ...c.ameacas].some((i) => !ids.has(i))) ? 'cena com som ou presença que não existe' : m.pistas.some((k) => !m.cenas.some((c) => c.id === k.cena)) ? 'pista sem cena' : '';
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
{
  const { FAIXAS, faixasDe, reconhecer } = await import('../estudio/faixas.js'), { ELEMENTOS } = await import('../estudio/elementos.js'), ids = ELEMENTOS.map((e) => e[0]);
  ok(ids.every((e) => faixasDe(e, 'confronto').length > 2) && FAIXAS.every((f) => f.climas.length && f.els.every((e) => ids.includes(e)) && /track\/\w{22}$/.test(f.url)), `faixas do Ordem: ${FAIXAS.length}, todas com elemento, clima e link`);
  igual(['01 - JuVi - Spiralis.mp3', 'Músicas/Alheios.wav', 'Sangue frio.mp3', 'minha trilha.ogg'].map((n) => reconhecer(n)?.els[0] || ''), ['morte', 'transmissao', '', ''], 'faixas do Ordem: o nome do arquivo diz o elemento, sem confundir');
  ok(frase('sangue', 'confronto').includes('heavy metal') && frase('medo', 'calmaria', undefined, '', '', 'abertura').includes('opening title') && new Set(ids.map((e) => frase(e, 'tensao'))).size === 9, 'IA de música: cada elemento e cada momento pede um som próprio');
}
{
  const de = (clima, perfil) => pedidoMusica({ elemento: 'sangue', clima, perfil, s: 1 });
  igual([de('confronto').bpm, de('confronto').tom], [123, 'D minor'], 'IA de música: Sangue usa o ritmo e o tom medidos nas músicas do Ordem');
  ok(/half-step/.test(de('confronto').texto) && !/heavy percussion|fast driving/.test(de('exploracao').texto) && /heavy percussion/.test(de('exploracao', { percussao: 0.9 }).texto), 'IA de música: Sangue só fica cheio e rápido fora do combate quando a pessoa pede');
}
{ const p = pedidoMusica({ elemento: 'medo', clima: 'tensao', ref: { bpm: 90 }, tom: 'E minor' }), t = pedidoTema('sangue', 1); igual([p.bpm, p.tom, t.quantas, t.duracao], [90, 'E minor', 3, 15], 'IA de música: a trilha usa o ritmo e o tom da base'); }
{
  const { conferirTreino, copiarTreino } = await import('../estudio/desktop/treinos.js'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-')), a = path.join(d, 'a'), b = path.join(d, 'b'), dados = new Uint8Array([1, 2, 3, 250]);
  const j = Buffer.from(JSON.stringify({ __metadata__: { rpgzitos: JSON.stringify({ nome: 'Mesa (Sangue)', tipo: 'musica', sis: 'd2t', elemento: 'sangue', imagens: 4, contextos: ['medieval'] }) }, 'transformer.x.lora_A.weight': { dtype: 'F16', shape: [2], data_offsets: [0, 4] } })), n = Buffer.alloc(8); n.writeBigUInt64LE(BigInt(j.length));
  fs.writeFileSync(a, Buffer.concat([n, j, Buffer.from([9, 8, 7, 6])])); await copiarTreino(a, b, { nome: 'Tema ção', dados });
  const t = await conferirTreino(b, true), f = fs.readFileSync(b);
  igual([t.sis, t.elemento, t.contextos, t.tema.nome, [...t.tema.dados], [...f.subarray(-4)], (Number(f.readBigUInt64LE()) + 8) % 8], ['d2t', 'sangue', ['medieval'], 'Tema ção', [1, 2, 3, 250], [9, 8, 7, 6], 0], 'treino exportado leva o sistema, o elemento, o contexto e o tema');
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
  const { planejar, PARTES } = await import('../estudio/producao.js'), { marca } = await import('../estudio/vozes.js'), { quadros, trilhaDa } = await import('../estudio/apresentar.js'), { limites, enquadrar } = await import('../estudio/tokens.js');
  const m = structuredClone(missoes[0]), tudo = Object.fromEntries(PARTES.map(([p]) => [p, true])), fotos = new Map(), tem = (id) => fotos.get(id) || null, l = planejar(m, tudo, false, tem);
  const conta = (p, x = l) => x.filter((i) => i.parte === p).length;
  ok(conta('npc') === m.pessoas.length && conta('busto') === m.pessoas.length && conta('fundo') === m.cenas.length && conta('mapa') === m.cenas.length && conta('token') === m.pessoas.length + (m.itens || []).length && conta('musica') === 3, 'criar tudo: a missão nova pede cada parte uma vez');
  ok(new Set(l.map((x) => x.chave)).size === l.length && l.filter((x) => x.tipo).every((x) => x.texto.length > 20 && !/undefined|null/.test(x.texto)), 'criar tudo: chaves únicas e descrições completas');
  ok(l.filter((x) => x.parte === 'momento').every((x) => x.rostos.length && x.rostos.length < 3 && x.rostos.every((r) => l.findIndex((y) => y.chave === r.de) < l.indexOf(x))), 'criar tudo: o retrato vem antes da cena que repete o rosto');
  ok(l.filter((x) => x.parte === 'npc').every((x) => !m.pessoas.some((p) => x.texto.includes(p.n))), 'criar tudo: o nome não vai para a descrição do retrato');
  for (const p of m.pessoas) { p.foto = 'f' + p.id; fotos.set(p.foto, { id: p.foto, rec: 1, busto: 1 }); } for (const c of m.cenas) { c.foto = 'a' + c.id; c.fotoMapa = 'b' + c.id; c.momento = 'c' + c.id; for (const k of [c.foto, c.fotoMapa, c.momento]) fotos.set(k, {}); } m.trilha[0].arquivo = 'x';
  for (const p of m.pessoas) for (const f of p.falas) Object.assign(f, { a: 'x', m: marca(p.voz, f.x) }); for (const c of m.cenas) Object.assign(c.narra, { a: 'x', m: marca(m.narrador, c.leitura) });
  ok(planejar(m, tudo, false, tem).map((x) => x.chave).join() === 't:t2,t:t3', 'criar tudo: continua só do que falta');
  ok(planejar(m, { mapa: true }, true, tem).every((x) => x.planta) && planejar(m, { mapa: true }, true, tem, true).length === m.cenas.length && !planejar(m, { mapa: true }, true, tem, true).some((x) => x.planta), 'criar tudo: mapa com paredes leva a planta; mapa livre, não');
  m.cenas[0].leitura += ' E chove.'; ok(planejar(m, { voz: true }, false, tem).length === 1, 'voz: mudar o texto da cena pede só aquela narração de novo');
  fotos.delete(m.pessoas[0].foto); ok(planejar(m, { npc: true }, false, tem).map((x) => x.chave).join() === `rosto:${m.pessoas[0].id},token:${m.pessoas[0].id}`, 'criar tudo: imagem apagada da Biblioteca volta para a lista, e o corpo inteiro é sempre recortado');
  { const p = m.pessoas[1], f = fotos.get(p.foto); delete f.busto; const [b, t] = planejar(m, { busto: true }, false, tem); ok(b.tipo === 'busto' && b.rostos[0].foto === p.foto && t.chave === 'token:' + p.id, 'criar tudo: quem já tem o corpo inteiro ganha só o rosto da ficha'); f.bruto = 1; ok(!planejar(m, { busto: true }, false, tem).length && planejar(m, { token: true }, false, tem).length === 1, 'criar tudo: rosto pronto e sem recorte pede só o recorte'); delete f.bruto; f.busto = 1; }
  { const c = structuredClone(m), a = c.ameacas[0]; a.ficha = { n: a.n }; delete a.foto; const sem = planejar(c, { criatura: true }, false, tem), com = planejar(c, { criatura: true }, false, tem, false, true), x = com.find((y) => y.parte === 'criatura');
    ok(sem.some((y) => y.chave === 'token:' + a.id) && !sem.some((y) => 'cenario' in y) && x?.cenario === c.lugar.n && com.length === 1, 'criar tudo: ameaça com fundo leva o lugar da missão e não é recortada');
    a.foto = 'cena1'; fotos.set('cena1', { cena: true }); ok(!planejar(c, { criatura: true, token: true }, false, tem).some((y) => y.chave.endsWith(':' + a.id)), 'criar tudo: ameaça pronta com fundo não volta para a lista do recorte'); fotos.delete('cena1'); }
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

// ------------------------------------------------------------ pistas, ameaças, campanha, vozes e cena viva
{
  const { DOCS, escrever, docTexto, tipoDe } = await import('../estudio/documentos.js'), A = await import('../estudio/ameacas.js'), C = await import('../estudio/campanha.js'), V = await import('../estudio/vozes.js'), { efeitosDe, EFEITOS } = await import('../estudio/vivo.js'), H = await import('../renderer/rpg/op/homebrew.js');
  const ruim = (t) => /undefined|null|NaN|\[object|[{}]|\s\./.test(t), maus = [];
  for (const m of missoes.filter((q, i) => i % 7 === 0 && !q.ideia.includes('{'))) for (const k of m.pistas) { if (!DOCS[m.sis].some(([t]) => t === tipoDe(k, m.sis))) maus.push('tipo'); for (const [t] of DOCS[m.sis]) { const d = docTexto(escrever({ ...m, id: 'x' }, k, t)); if (d.length < 40 || ruim(d)) maus.push(`${t}: ${d.slice(0, 200)}`); } }
  ok(!maus.length, `documentos: todos os tipos saem completos ${maus[0] || ''}`);
  ok(docTexto({ corpo: 'Viu [riscado] o Mestre [/riscado] sair.', topo: '', titulo: '', assina: '' }) === 'Viu █ ██████ sair.', 'documentos: o trecho riscado não vaza no texto dos jogadores');
  { const d = { corpo: 'Vá até [sigilo]o porão da capela[/sigilo] hoje.', topo: '', titulo: '', assina: '' }; igual([docTexto(d), docTexto(d, '(símbolos)'), docTexto(d, '$&')], ['Vá até o porão da capela hoje.', 'Vá até (símbolos) hoje.', d.corpo], 'documentos: o trecho em sigilos só aparece traduzido para o Mestre'); }
  const x = 'criatura alta de braços compridos que anda pelo teto, com a boca costurada, e imita a voz de quem já morreu', f = (vd) => A.criarFicha(D, { n: 'O Coveiro Calado', x, el: 'morte', vd }, 'op'), [f1, f2, f3] = [20, 120, 400].map(f);
  ok(f1.pv < f2.pv && f2.pv < f3.pv && f1.def < f3.def && f1.hab.length < f3.hab.length && A.mediaDano(f1.atk[0].d) < A.mediaDano(f3.atk[0].d), 'ameaças: VD maior, ficha mais forte');
  ok(!/Mordida/.test(JSON.stringify(f3)) && f3.hab.some((h) => h.n === 'Voz Emprestada'), 'ameaças: as habilidades seguem a descrição');
  const pl = H.planImport(H.mergeHomebrew({}, []), A.paraHomebrew([f1, { ...f2, n: 'Outra' }])); ok(pl.add.length === 2 && pl.add.every((q) => q.d.hab.length), 'ameaças: a aba Homebrew aceita o arquivo');
  for (const sis of ['op', 'd2t']) {
    const m = criarMissao(D, { ideia: 'Lobos cercam uma vila', sis, cenas: 4 }, 'am'), velha = m.ameacas[0], q = A.criarFicha(D, { n: 'Bicho Papão', x, el: '', vd: 80, forca: 2 }, sis); q.foto = 'f'; const n = A.colocar(m, q, 'Ameaça principal');
    ok(m.ameacas[0] === n && !missaoTexto({ ...m, ideia: '' }).includes(velha.n) && m.cenas.at(-1).ameacas.includes(n.id), `ameaças: ${sis}: troca a principal em toda a missão`);
    const p = B.parseBackup(JSON.stringify(campanha(m, { ['token:' + n.id]: { type: 'image/jpeg', data: 'AAAA' } }, { [n.id]: A.paraMonstro(q) }))), i = B.buildImport(p.data, { me: 'eu', sysOk: () => true, uidOk: () => true, rid: (k) => Math.random().toString(36).slice(2, 2 + k), cleanChar: (c) => c, imgId: (k) => 'img-' + k });
    ok(!p.err && (sis === 'op' ? i.recs.some((r) => r.t === 'ameaca' && r.d.n === 'Bicho Papão' && r.d.imf) : i.recs.some((r) => r.npc?.n === 'Bicho Papão' && r.img && r.npc.ab.length)), `ameaças: ${sis}: ficha e arte entram na campanha do RPGzitos`);
    ok(criarMissao({ ...D, minhas: [q] }, { ideia: 'O bicho papão voltou', sis }, 'z').ameacas[0].foto === 'f', `ameaças: ${sis}: citar pelo nome traz de volta com a arte`);
  }
  const m = criarMissao(D, { ideia: ideias[1], sis: 'op', cenas: 5 }, 'saga'); m.id = 'm0'; m.pessoas.forEach((p, i) => { p.foto = 'f' + i; });
  const [vit, cul, tes, sus] = m.pessoas, texto = `O grupo salvou ${vit.n.split(' ')[0]}. ${cul.n} fugiu pela janela. ${tes.n} morreu. ${sus.n} desapareceu. O próximo passo é uma mina abandonada.`, li = C.lerSessao(m, texto);
  ok(li.pessoas[vit.id] === 'aliado' && li.pessoas[cul.id] === 'inimigo' && li.pessoas[tes.id] === 'morreu' && li.pessoas[sus.id] === 'sumiu', 'campanha: o resumo diz como cada um terminou');
  const n = C.proxima(D, m, { texto, ideia: '', destinos: li.pessoas, ameaca: 'solta' }, 'n1'), quem = (p) => n.pessoas.find((q) => q.papel === p);
  ok(n.lugar.id === 'mina' && quem('cul').n === cul.n && quem('cul').foto === cul.foto && quem('vit').n === sus.n && !n.pessoas.some((p) => p.n === tes.n) && n.pistas.some((k) => k.x.includes(tes.n)), 'campanha: a próxima missão usa o lugar, os rostos e os mortos da sessão');
  ok(n.ameacas[0].id === m.ameacas[0].id && n.saga.cap === 2 && n.saga.id === m.saga.id && !ruim(missaoTexto({ ...n, ideia: '' })), 'campanha: o que escapou volta');
  const l = C.campanhaInteira(D, Object.assign(criarMissao(D, { ideia: ideias[1], sis: 'op', cenas: 4 }, 'c5'), { id: 'c5' }), 5, 'c5'), locais = new Set(l.map((q) => q.lugar.id));
  ok(l.length === 5 && locais.size === 5 && new Set(l.map((q) => q.id)).size === 5 && l.slice(1).every((q) => q.pessoas.some((p) => p.volta) && !ruim(missaoTexto({ ...q, ideia: '' }))), 'campanha: cinco missões ligadas, em cinco lugares');
  const j = B.parseBackup(JSON.stringify(C.juntarCampanhas(l.map((q) => campanha(q, { ['mapa:' + q.cenas[0].id]: { type: 'image/jpeg', data: 'AAAA' } })), 'Tudo'))).data, cs = new Set(['main', ...j.scenes.map((s) => s.id)]);
  ok(j.scenes.length === 19 && j.tokens.length && j.tokens.every((t) => cs.has(t.sc)) && new Set(j.diary.map((d) => d.id)).size === j.diary.length && j.scenes.filter((s) => s.map.img).every((s) => j.images[s.map.img]), 'campanha: o RPGzitos recebe as cinco missões num arquivo só');
  ok(missoes.filter((q) => !q.ideia.includes('{')).every((q) => q.pessoas.every((p) => V.falasDe(q, p).length === 3 && V.falasDe(q, p).every((y) => y.x.length > 20 && !ruim(y.x)) && /^(Homem|Mulher|Menin[oa]) de \d+ anos, .*fala/.test(V.descreverVoz(p)))), 'voz: toda pessoa tem voz e três falas');
  const v = { d: 'Homem' }, y = { x: 'Oi', a: 'k' }; y.m = V.marca(v, y.x); ok(V.temFala(v, y) && !V.temFala({ d: 'Mulher' }, y) && !V.temFala(v, { ...y, x: 'Tchau' }), 'voz: a gravação só vale para a mesma voz e o mesmo texto');
  ok(missoes.every((q) => q.cenas.every((c) => [...efeitosDe(q, c)].every((e) => EFEITOS.some(([id]) => id === e)))), 'cena viva: só efeitos que existem');
}

// ------------------------------------------------------------ elementos: só os que existem no RPGzitos
{
  const { norm, sorte } = await import('../estudio/sorte.js'), { criarFicha } = await import('../estudio/ameacas.js');
  const { elementoAtual, atualizarMissao } = await import('../estudio/lexico.js'), { ELEMENTOS, PARTES, PUROS, SOBRE, CLIMA, CLIMA_D2T, RASTRO, FORCA, PODER, BICHO, ELEM_RX, sugerirBicho, elementoDaIdeia } = await import('../estudio/elementos.js'), { ELEM } = await import('../renderer/rpg/op/rules.js'), ids = ELEMENTOS.map(([id]) => id);
  ok(PUROS.join() === Object.keys(ELEM).filter((k) => ELEM[k].base && !PARTES[k]).join() && ELEMENTOS.every(([id, n]) => !ELEM[id] || ELEM[id].n === n), 'elementos: os cinco do livro são os mesmos do RPGzitos');
  ok(ids.length === 9 && Object.entries(PARTES).every(([u, p]) => ids.includes(u) && p.every((e) => PUROS.includes(e))), 'elementos: as quatro uniões vêm de dois elementos do livro');
  ok(ids.every((id) => [SOBRE, RASTRO, FORCA, PODER, BICHO, ELEM_RX, PERFIS].every((t) => t[id])), 'elementos: nenhum ficou sem descrição, som, força ou criatura');
  // o estudo das músicas: cada descrição é de uma faixa que existe, e ela muda o pedido sem passar por cima do tema
  const { ESTUDO } = await import('../estudio/estudo-musicas.js'), { FAIXAS } = await import('../estudio/faixas.js'), { pedidoMusica: PM } = await import('../estudio/pedido-musica.js');
  ok(Object.keys(ESTUDO.sangue.faixas).length === 41 && Object.keys(ESTUDO.sangue.faixas).every((n) => FAIXAS.some((f) => (f.n || f[0]) === n)), 'estudo: 41 descrições de Sangue, todas de faixas da lista');
  { const g = { elemento: 'sangue', clima: 'confronto', duracao: 60 }, a = PM({ ...g, como: 'Cangaceiro' }), b = PM({ ...g, como: 'Cangaceiro', ref: { bpm: 100 }, tom: 'E minor' }), c = PM({ ...g, elemento: 'morte', como: 'Cangaceiro' }); ok(/accordion/.test(a.texto) && a.bpm === 123 && a.tom === 'A minor' && b.bpm === 100 && b.tom === 'E minor' && !/accordion/.test(c.texto), 'estudo: "parecida com" entra no pedido, e o tema manda no ritmo e no tom'); }
  // a missão carrega o elemento: pistas com teste próprio, regra no confronto e desfecho; "sem elemento" funciona igual e nunca é sorteada
  const { JEITO_MISSAO } = await import('../estudio/jeito.js'), falhas = [], ruim = (t) => /undefined|null|NaN|\[object|[{}]|\s\./.test(t);
  for (const sis of ['op', 'd2t']) for (const el of [...ids, 'realidade']) for (let cenas = 3; cenas <= 6; cenas++) {
    const m = criarMissao(D, { ideia: '', sis, elemento: el, cenas }, `jeito${el}${cenas}`), t = missaoTexto(m), c = m.cenas.at(-1), fora = /.{30}(telefone|câmera|celular|televis|elétric|internet|computador|polícia).{20}/i.exec(t.split('\n').filter((l) => !l.includes('Ataques: ')).join('\n')); // elétrico é tipo de dano no d2Trinities
    if (ruim(t) || m.elemento !== el || m.pistas.filter((k) => k.mais).length !== 2 || !m.regra || !m.fim || !m.ruim || !c.mestre.includes(m.regra) || !campanha(m, {}, {})) falhas.push(`${sis} ${el} ${cenas}`);
    if (sis === 'd2t' && fora) falhas.push(`${sis} ${el} ${cenas}: ${fora[0]}`);
  }
  ok(!falhas.length && JEITO_MISSAO.realidade && missoes.every((q) => q.elemento !== 'realidade'), `elementos: cada um muda a missão inteira ${falhas.slice(0, 12).join(' | ')}`);
  igual(['A Transmissão tomou o rádio da cidade', 'Um pintor viciado na tinta', 'O vulcão acordou e a vila sonha', 'Cada estigma cobra um desejo', 'Um rádio toca sozinho'].map((t) => elementoDaIdeia(norm(t), 'op')), ['transmissao', 'contemplacao', 'assombracao', 'intencao', 'energia'], 'elementos: a ideia chama as uniões');
  for (const id of Object.keys(PARTES)) for (const sis of ['op', 'd2t']) { const m = criarMissao(D, { ideia: 'Um casarão vazio', sis, elemento: id, nivel: 'medio' }, 'u' + id); ok(m.elemento === id && m.elNome === ELEMENTOS.find((e) => e[0] === id)[1] && m.pistas.length > 2 && !/undefined|null/.test(JSON.stringify([m.cenas, m.pistas, m.resumo])), `elementos: missão de ${id} em ${sis}`); }
  for (const id of ids) { const x = sugerirBicho(id, sorte('b' + id)), f = criarFicha(D, { n: 'Teste', x, el: id, vd: 80 }, 'op'); ok(x.length > 40 && f.hab.length >= 2 && f.hab.some((q) => q.n === PODER[id][1]) && f.hab.every((q) => !/[{}]/.test(q.x)), `elementos: criatura de ${id} tem a habilidade dele`); }
  ok(missoes.every((m) => ids.includes(m.elemento)) && ids.every((id) => CLIMA[id] && CLIMA_D2T[id]), 'elementos: toda missão usa um deles, nos dois sistemas');
  ok(criarMissao(D, { ideia: 'Neve e frio cercam a vila', sis: 'd2t' }, 'e').elemento === 'morte' && criarMissao(D, { ideia: 'Um mago perdeu as runas', sis: 'd2t' }, 'e').elemento === 'conhecimento', 'elementos: a ideia medieval também escolhe');
  const v = atualizarMissao({ elemento: 'gelo', elNome: 'Gelo', op: { elemento: 'gelo' }, ameacas: [{ ficha: { el: 'fogo' } }] }); ok(v.elemento === 'morte' && v.elNome === 'Morte' && v.op.elemento === 'morte' && v.ameacas[0].ficha.el === 'sangue' && elementoAtual('medo') === 'medo', 'elementos: missão antiga passa para um elemento que existe');
}

// ---- o sistema escolhido no menu
{
  const { sistema, trocarSistema, aoTrocarSistema, treinoServe, contextoDo } = await import('../estudio/sistema.js'), vistos = [];
  igual(sistema(), 'op', 'sistema: começa no Ordem'); aoTrocarSistema((v) => vistos.push(v));
  trocarSistema('d2t'); trocarSistema('d2t'); trocarSistema('qualquer');
  igual(vistos.join(), 'd2t,op', 'sistema: avisa só quando muda, e o desconhecido vira Ordem');
  ok(treinoServe({ sis: 'd2t' }, 'd2t') && !treinoServe({ sis: 'd2t' }, 'op') && treinoServe({}, 'op') && treinoServe({ sis: '' }, 'd2t'), 'sistema: treino de um não entra no outro, e o antigo vale nos dois');
  ok(/medieval/.test(frase('morte', 'tensao', undefined, '', contextoDo('d2t'))) && !/medieval/.test(frase('morte', 'tensao', undefined, '', contextoDo('op'))), 'sistema: a trilha de d2Trinities sai medieval');
}

{ // criatura inventada para a missão e base do livro
  const { APARENCIA, amostrasDe } = await import('../estudio/bestiario.js'), arte = D.op.ameacas.filter((a) => a.art); let ruim = '';
  ok(arte.every((a) => APARENCIA[a.n]?.length > 40 && APARENCIA[a.n].length < 200) && Object.keys(APARENCIA).length === arte.length, 'bestiário: toda ameaça do livro com arte tem a aparência descrita');
  for (const sis of ['op', 'd2t']) for (const elemento of ['sangue', 'energia', 'intencao', 'realidade']) for (const nivel of ['iniciante', 'epico']) {
    const op = { ideia: '', sis, elemento, nivel, cenas: 4 }, a = criarMissao(D, op, 'nova1'), b = criarMissao(D, { ...op, criatura: 'nova' }, 'nova1'), v = a.ameacas[0], n = b.ameacas.find((x) => x.papel === 'Ameaça principal');
    if (!n?.ficha || n.n === v.n || D.op.ameacas.some((x) => x.n === n.n)) ruim ||= `${sis} ${elemento} ${nivel}: não inventou`;
    if (JSON.stringify({ ...b, ameacas: [] }).includes(v.n)) ruim ||= `${sis} ${elemento} ${nivel}: sobrou o nome ${v.n}`;
    if (sis === 'op' && Math.abs(n.ficha.vd - v.nd) > 5) ruim ||= `${elemento} ${nivel}: VD ${n.ficha.vd} no lugar de ${v.nd}`;
  }
  igual(ruim, '', 'missão: a criatura nova toma o lugar da principal, com a mesma força');
  ok(!criarMissao(D, { ideia: 'Um kerberos no metrô', sis: 'op', elemento: 'sangue', nivel: 'medio', cenas: 4, criatura: 'nova' }, 'k').ameacas[0].ficha, 'missão: quem cita uma ameaça pelo nome recebe ela');
  D.img ||= {}; for (const a of arte) D.img[a.art] ||= 'x'; ok(amostrasDe(D, 'morte').filter((a) => a.el === 'morte').length === 9 && amostrasDe(D, 'medo').length === 9, 'estilo: a folha de traço vem das criaturas do elemento');
}
{ // itens da missão
  const { campanhaInteira } = await import('../estudio/campanha.js'), { planejar } = await import('../estudio/producao.js');
  const { itensDaMissao, sortearItem, itensHomebrew, rotuloItem, comuns } = await import('../estudio/itens.js'), { ELEMENTOS } = await import('../estudio/elementos.js'), { sorte } = await import('../estudio/sorte.js'), { cleanHb } = await import('../renderer/rpg/op/homebrew.js').catch(() => ({})); let ruim = '';
  for (const sis of ['op', 'd2t']) for (const elemento of [...ELEMENTOS.map((e) => e[0]), 'realidade']) for (const [itens, n, p] of [['ambos', 2, 2], ['normais', 2, 0], ['paranormais', 0, 2], ['', 0, 0]]) {
    const m = criarMissao(D, { ideia: '', sis, elemento, nivel: 'medio', cenas: 3, itens }, 'it' + elemento), l = m.itens, q = (t) => l.filter((i) => i.tipo === t).length;
    if (q('normal') !== n || q('paranormal') !== p || new Set(l.map((i) => i.id)).size !== l.length || new Set(l.map((i) => i.n)).size !== l.length) ruim ||= `${sis} ${elemento} ${itens}: ${JSON.stringify(l.map((i) => i.n))}`;
    if (l.some((i) => /[{}]|undefined/.test(i.x + i.vis) || !m.cenas.some((c) => c.id === i.cena) || (i.tipo === 'normal') !== !i.el || (sis === 'd2t' && /Sanidade|PE\b|cassete|telefone|pilha/i.test(i.x)))) ruim ||= `${sis} ${elemento}: ${JSON.stringify(l)}`;
  }
  igual(ruim, '', 'itens: dois de cada tipo pedido, com cena, na medida do sistema');
  const m = criarMissao(D, { ideia: '', sis: 'op', elemento: 'medo', nivel: 'medio', cenas: 4, itens: 'ambos' }, 'x'), hb = itensHomebrew(m.itens);
  ok(rotuloItem(m.itens[2], m).startsWith('Item paranormal de Medo. Em: ') && missaoTexto(m).includes(m.itens[2].n) && hb.itens.every((i) => /^[a-z0-9-]+$/.test(i.id) && (!cleanHb || cleanHb('itens', i)?.x)), 'itens: aparecem no texto da missão e no arquivo da aba Homebrew');
  vestir(m, [{ id: 'f1', c: 'item', n: m.itens[2].n }, { id: 'f2', c: 'item', n: 'coisa sem relação' }]); ok(m.itens.length === 4 && m.itens[2].foto === 'f1', 'itens: a imagem com o mesmo nome entra no item, e nenhum item some');
  const c2 = campanhaInteira(D, m, 3, 'x', null); ok(c2.every((q) => q.itens.length === 4) && new Set(c2.flatMap((q) => q.itens.filter((i) => i.tipo === 'paranormal').slice(0, 2).map((i) => i.n))).size >= 4, 'itens: a campanha leva a opção para as próximas e evita repetir');
  ok(comuns(D, 'op').length > 40 && comuns(D, 'd2t').length > 40 && sortearItem(D, { tipo: 'normal', sis: 'op' }, sorte('a')).el === '', 'itens: os normais vêm do equipamento do RPGzitos');
  const todos = planejar(m, { item: true }, false, (id) => id === 'f1'), l = todos.filter((x) => x.tipo); ok(l.length === 3 && todos.filter((x) => x.parte === 'token').map((x) => x.chave.slice(6)).join() === l.map((x) => x.chave.slice(5)).join() && l.every((x) => x.tipo === 'item' && x.texto.length > 8) && l.filter((x) => x.elemento === 'medo').length === 1, 'itens: Criar tudo desenha e recorta os que não têm arte; o normal vai sem elemento');
}
{ // o estilo de arte: padrão de cada tipo, escolha da pessoa e quem manda quando há treino
  const { estiloDe, escolher, padrao, TRACO, TRACO_GERAL, TRACO_MAPA, TRACO_PERSONAGEM, PRONTOS } = await import('../estudio/estilos.js');
  ok(estiloDe('criatura', 'op').texto === TRACO && !estiloDe('criatura', 'op', 't1').texto && ['fundo', 'mapa', 'momento', 'item'].every((t) => estiloDe(t, 'op').texto === (t === 'mapa' ? TRACO_MAPA : TRACO_GERAL) && !estiloDe(t, 'op').fotos.length) && TRACO_GERAL !== TRACO && !padrao('criatura', 'd2t') && ['npc', 'busto'].every((t) => ['op', 'd2t'].every((s) => estiloDe(t, s).texto === TRACO_PERSONAGEM)) && !estiloDe('busto', 'op', 't1').texto, 'estilo: em Ordem sai com o traço do livro, os personagens têm o deles, e o treino manda quando ninguém escolheu');
  escolher('fundo', 'gravura', 'op'); ok(['fundo', 'mapa', 'momento'].every((t) => /Gravura/.test(estiloDe(t, 'op', 't1').texto)) && !estiloDe('fundo', 'd2t').texto, 'estilo: o do local vale para mapa e cena, só no sistema em que foi escolhido'); escolher('fundo', '', 'op');
  ok(PRONTOS.every((p) => p[2].length <= 400), 'estilo: os prontos cabem no pedido');
}
{ // animação: o texto que vai para a IA de vídeo e o que o Studio de PC leva
  const { ESTILOS, CAMERAS, MOVIMENTOS, fraseVideo, fraseCena } = await import('../estudio/animar.js');
  const t = fraseVideo({ acao: ' O bicho anda ', camera: 'tremida', estilo: 'quadrinhos' });
  ok(Object.keys(ESTILOS).join() === 'semi,quadrinhos,guache' && t.startsWith('O bicho anda. Handheld') && /comic/.test(t) && /oil painting/.test(fraseVideo({ acao: 'x' })) && !/undefined/.test(fraseVideo({})), 'animar: ação, câmera e estilo entram no pedido; sem escolha, câmera parada e semi-realista');
  ok(MOVIMENTOS.every((m) => m[0] && m[1].length > 30) && Object.values(CAMERAS).every((c) => c.length === 2) && Object.values(ESTILOS).every((e) => e.cena.length <= 600) && fraseCena({ pessoa: 'Freira', criatura: '', onde: 'Capela.' }) === 'Freira. Capela.', 'animar: cenas prontas completas e estilo dentro do limite do desenhista');
  ok(/motor_video\.py/.test(fs.readFileSync(ROOT + 'scripts/build-studio-pc.mjs', 'utf8')) && json('../estudio/desktop/versao.json').video.pacotes.every((p) => /==/.test(p)), 'animar: o motor de vídeo vai no aplicativo, com a versão do pacote fixa');
}
console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo');
process.exit(fails ? 1 : 0);
