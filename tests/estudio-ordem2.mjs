// Testes do Ordem 2 no RPGzitos Studio: a missão, as fichas e o pacote que a mesa abre. Rode com: npm run test:estudio
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), json = (f) => JSON.parse(fs.readFileSync(ROOT + 'renderer/' + f, 'utf8'));
const { criarMissao, missaoTexto } = await import('../estudio/missao.js'), O = await import('../estudio/ordem2.js'), T = await import('../estudio/ordem2-textos.js'), AM = await import('../estudio/ameacas.js'), { SISTEMAS } = await import('../estudio/sistema.js');
const { manifesto, pacote } = await import('../estudio/ordem2-mesa.js'), { readMission, toMission } = await import('../renderer/rpg/missao-dados.js'), { buildImport } = await import('../renderer/rpg/backup.js'), CR = await import('../renderer/rpg/op2/criacao.js'), { cleanEnt } = await import('../renderer/rpg/op2/compendio.js');
const { ELEMENTOS } = await import('../estudio/elementos.js');
const D = { op: json('rpg-op.json'), hb: json('rpg-op-homebrew.json'), assim: json('rpg-assim.json') };
let fails = 0; const ok = (c, msg) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FALHOU:', msg); };
const ruim = (t) => /undefined|\bnull\b|NaN|\[object|[{}]|\s\.|\bde o \b|\bem o \b|…\.|(?:^|[^.])\.\.(?!\.)|\b(ela|vítima|que \S+ \S+) (Cobra|Escolhe|Pediu)\b/.exec(t)?.[0];
const outro = (t) => /.{0,20}(\bPE\b|Sanidade|\bNEX\b|\bVD\b|Fortitude|Reflexos|\bd20\b|\bDefesa\b|\d[ºo]? círculo|desvantagem|\bvantagem|teste de Vontade|Trinities).{0,15}/.exec(t)?.[0];
const imp = (camp) => { let n = 0; return buildImport(camp, { rid: () => String(++n), cleanChar: (c) => c, sysOk: () => true, uidOk: () => false, me: 'eu', imgId: (k) => 'a-' + k }); };

ok(SISTEMAS.map((s) => s[0]).join() === 'op,op2,assim', 'menu: Ordem 1, Ordem 2 e Assimilação; D2 Trinities saiu');
{ // missões de todos os jeitos, no texto e no pacote
  const falhas = [], padroes = new Set(), ancoras = new Set(), els = ['', ...ELEMENTOS.map((e) => e[0]), 'realidade']; let total = 0;
  for (const elemento of els) for (const nivel of ['iniciante', 'medio', 'avancado', 'epico']) for (const cenas of [3, 4, 5, 6]) {
    total++; const m = criarMissao(D, { ideia: '', sis: 'op2', elemento, nivel, cenas, itens: 'ambos', criatura: cenas === 5 ? 'nova' : '' }, `o${elemento}${nivel}${cenas}`), o = m.o2, t = missaoTexto(m), man = manifesto(m), falas = JSON.stringify(man.campaign.diary, (k, v) => (['read', 'p'].includes(k) ? undefined : v)).replace(/[{}]|\\n/g, ' ').replace(/null/g, '');
    const todas = o.pontos.flatMap((p) => p.rows.map((q) => q.x)).join('\n'), fr = T.FRACOS[o.fraco]; padroes.add(o.alvo.regra.split(' ').slice(0, 4).join(' ')); ancoras.add(o.ancora.n);
    const erro = ruim(t) || outro(t) || outro(falas) || (/undefined|\[object/.test(falas) && 'vazio no pacote') || (o.pontos.some((p) => !p.rows.length || p.rows.length > 12 || p.rows.some((q) => !Object.values(T.PERICIAS).includes(q.sk) || !(q.dt >= 5 && q.dt <= 16))) && 'linhas do ponto')
      || (!m.cenas.slice(0, -1).every((c) => o.pontos.some((p) => p.cena === c.id)) && 'cena sem ponto') || (!(todas.includes(o.alvo.regra) && todas.includes(o.alvo.evita) && fr.prova.every((x) => todas.includes(x)) && todas.includes(o.ancora.quebra)) && 'falta pista essencial') || (!m.pistas.filter((k) => k.cena !== m.cenas.at(-1).id).every((k) => o.pontos.some((p) => p.rows.some((q) => q.pista === k.id))) && 'pista fora dos pontos')
      || (m.agentes.length !== 5 && 'agentes') || (o.fases.length !== 3 && 'fases') || (man.campaign.diary.some((e) => e.t === 'rot' && JSON.stringify(e).length > 11000) && 'passo grande demais');
    if (erro) falhas.push(`${elemento} ${nivel} ${cenas}: ${erro}`);
  }
  ok(!falhas.length, `${total} missões completas ${falhas.length} ${falhas.slice(0, 6).join(' | ')}`);
  ok(padroes.size > 6 && ancoras.size === T.ANCORAS.length, `variedade: ${padroes.size} jeitos de escolher vítimas, ${ancoras.size} objetos`);
}
{ // fichas: a força aumenta tudo, e os agentes gastam exatamente o que têm
  const f = [0, 1, 2, 3, 4].map((forca) => O.fichaO2({ n: 'Teste', x: 'Bicho grande de garras longas que imita vozes', el: 'sangue', forca })), sobe = (g) => f.every((q, i) => !i || g(q) >= g(f[i - 1])) && g(f[4]) > g(f[0]);
  ok(sobe((q) => q.pv[1]) && sobe((q) => q.rd) && sobe((q) => q.dt) && sobe((q) => q.atk[0].m) && sobe((q) => q.hab.length), 'criatura: a força aumenta PV, RD, dificuldade, dano e habilidades');
  ok(f[3].hab.some((h) => h.n === 'Voz de Alguém') && f[3].fs.length === 3 && !f[0].fs.length && f[3].hab.every((h) => !ruim(h.x)), 'criatura: as habilidades seguem a descrição, e só as fortes têm fases');
  const q = AM.criarFicha(D, { n: 'Bicho Papão', x: 'Sombra de unhas longas', el: 'medo', forca: 2 }, 'op2'); ok(q.sis === 'op2' && criarMissao({ ...D, minhas: [q] }, { ideia: 'O bicho papão voltou', sis: 'op2' }, 'z').ameacas[0].n === 'Bicho Papão' && !criarMissao({ ...D, minhas: [q] }, { ideia: 'O bicho papão voltou', sis: 'op' }, 'z').ameacas.some((a) => a.n === 'Bicho Papão'), 'criatura: a sua volta pelo nome, só no Ordem 2');
  const m = criarMissao(D, { ideia: '', sis: 'op2', nivel: 'epico', cenas: 4 }, 'ag'); ok(new Set(m.agentes.map((p) => p.n)).size === 5 && [1, 3, 6, 9].every((nivel) => m.agentes.every((p) => { const d = O.fichaAgente({ ...p, o2: { ...p.o2, nivel } }), z = CR.treino(d); return d.name === p.n && z.left >= 0 && z.left < 2 && !z.over.length; })), 'agentes: ficha completa em cada nível, sem passar do limite de treino');
}
{ // a mesa recebe a missão pronta, com imagem, som e tudo escondido
  const m = criarMissao(D, { ideia: 'Três pessoas morrem à meia-noite na mesma rua', sis: 'op2', nivel: 'medio', cenas: 5, itens: 'ambos' }, 'mesa'); m.id = 'mesa'; const b = (type) => ({ type, data: new Uint8Array(9) }), arq = { capa: b('image/jpeg'), ['tri:' + m.trilha[0].id]: b('audio/wav'), 'narra:c1': b('audio/wav'), 'rosto:g1': b('image/png'), 'token:p1': b('image/jpeg'), estranho: b('text/html') };
  for (const c of m.cenas) arq['mapa:' + c.id] = arq['cena:' + c.id] = b('image/jpeg'); for (const k of m.pistas) arq['pista:' + k.id] = b('image/jpeg');
  const p = await readMission(pacote(m, arq)); ok(!p.err && p.man.sys === 'op2' && p.man.cover === 'capa' && !p.man.files.estranho, 'pacote: o RPGzitos lê, e o que não é imagem nem som fica fora');
  const r = imp(toMission(p.man.campaign)), l = r.recs, de = (t) => l.filter((x) => x.t === t), blocos = de('rot').flatMap((x) => x.bl), antes = p.man.campaign.diary.filter((x) => x.t === 'rot').flatMap((x) => x.bl);
  ok(!r.err && r.counts.scenes === 5 && r.counts.chars === 5 && blocos.length === antes.length, `mesa: cenas, agentes e os ${blocos.length} blocos do roteiro chegam inteiros`);
  ok(de('o2poi').length === m.o2.pontos.length && de('o2poi').every((x) => x.hid && x.rows.length) && de('o2poi').some((x) => x.rows.some((q) => q.fs?.[0]?.f.startsWith('a-pista:'))), 'mesa: pontos de interesse escondidos, com a imagem na linha da pista');
  ok(de('o2ent').length && de('o2ent').every((x) => x.hid && JSON.stringify(cleanEnt(x).read) === JSON.stringify(x.read)) && de('ars').length === T.ARSENAL.length && de('ars').every((x) => x.items.length), 'mesa: sinais das ferramentas e arsenal');
  const gps = new Set(de('o2poi').map((x) => x.gp)); ok(blocos.filter((x) => x.t === 'inv').every((x) => gps.has(x.gp)) && blocos.filter((x) => x.t === 'inv').length === gps.size, 'mesa: cada investigação do roteiro abre os pontos da cena dela');
  const tk = l.filter((x) => x.k === 'rpgk'), v = m.ameacas[0], ch = tk.find((x) => x.npc.n === v.n); ok(tk.every((x) => x.hid && x.sc !== 'main') && ch.npc.fs.length === 3 && ch.npc.rdx[0] === m.o2.fraco && ch.npc.hab.length === v.o2.hab.length && ch.npc.atk.length === v.o2.atk.length, 'mesa: a abertura não tem token, e a criatura chega com fases, fraqueza e habilidades');
  ok(blocos.filter((x) => x.t === 'npc').map((x) => x.fa).join() === '1,2,3' && blocos.filter((x) => x.t === 'npc').every((x) => tk.some((q) => q.npc.n === x.n)), 'mesa: as três fases mudam a vida do token certo');
  ok(blocos.some((x) => x.t === 'tri' && x.f) && blocos.some((x) => x.t === 'aud' && x.f) && !l.some((x) => x.rev === true && x.t !== 'ars'), 'mesa: música e narração prontas entram no roteiro, e nada aparece antes da hora');
}
{ // campanha em sequência: os agentes são os mesmos
  const C = await import('../estudio/campanha.js'), l = C.campanhaInteira(D, Object.assign(criarMissao(D, { ideia: '', sis: 'op2', cenas: 4, nivel: 'iniciante' }, 'c'), { id: 'c' }), 4, 'c'); ok(l.every((q) => q.o2 && !ruim(missaoTexto(q)) && q.agentes.map((p) => p.n).join() === l[0].agentes.map((p) => p.n).join()) && l[3].agentes[0].o2.nivel > l[0].agentes[0].o2.nivel && l[3].agentes[0].origem.endsWith(` ${l[3].o2.nivel}`), 'campanha: quatro missões ligadas, com os mesmos agentes subindo de nível');
}
{ // Ordem 1 também sai como missão pronta
  const { pacoteO1 } = await import('../estudio/missao-pronta.js'), m = criarMissao(D, { ideia: 'Crianças somem num hospital abandonado', sis: 'op', nivel: 'medio', cenas: 4, itens: 'ambos' }, 'o1'); m.id = 'o1';
  const img = { ['mapa:' + m.cenas[0].id]: { type: 'image/jpeg', data: 'AAAA' }, ['cena:' + m.cenas[1].id]: { type: 'image/jpeg', data: 'AAAA' } }, p = await readMission(pacoteO1(m, img));
  ok(!p.err && p.man.sys === 'op' && Object.keys(p.man.files).length === 2, 'Ordem 1: o pacote da missão pronta é lido');
  const r = imp(toMission(p.man.campaign)), rot = r.recs.filter((x) => x.t === 'rot');
  ok(!r.err && rot.length === 1 + m.cenas.length && rot.some((x) => x.bl.some((b) => b.t === 'ler')) && r.recs.some((x) => x.t === 'pista') && r.recs.filter((x) => x.k === 'rpgk').every((x) => x.hid), 'Ordem 1: roteiro por cena, pistas e tokens escondidos na mesa');
}
console.log(fails ? `\n${fails} falha(s)` : '\ntudo certo'); process.exit(fails ? 1 : 0);
