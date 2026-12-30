// Testes do Assimilação no RPGzitos Studio. Rode com: npm run test:estudio
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), json = (f) => JSON.parse(fs.readFileSync(ROOT + 'renderer/' + f, 'utf8'));
const { criarMissao, missaoTexto, lerCampanha, acervo } = await import('../estudio/missao.js'), A = await import('../estudio/assim.js'), E = await import('../estudio/elementos.js'), AM = await import('../estudio/ameacas.js'), I = await import('../estudio/itens.js');
const { campanha } = await import('../estudio/exportar.js'), B = await import('../renderer/rpg/backup.js'), R = await import('../renderer/rpg/assim/rules.js'), SONS = new Set((await import('../estudio/lexico.js')).LUGARES.flatMap((l) => l.comodos.flatMap((c) => c.som)).concat(['criatura', 'passos', 'portabate']));
const D = { op: json('rpg-op.json'), hb: json('rpg-op-homebrew.json'), assim: json('rpg-assim.json') }, ids = [...A.TIPOS.map((t) => t[0]), 'humana'];
let fails = 0; const ok = (c, msg) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FALHOU:', msg); };
const ruim = (t) => /undefined|null|NaN|\[object|[{}]|\s\.|\bpor a \b|\bde o \b|\bem o \b|\.\.(?!\.)/.exec(t)?.[0];

{ // missões de todos os jeitos: nada vazio, nada do Ordem, tudo no lugar certo
  const falhas = [], lugares = new Set(), temas = new Set(), chefes = new Set(), els = new Set(); let total = 0;
  for (const elemento of ['', ...ids]) for (const nivel of ['iniciante', 'medio', 'avancado', 'epico']) for (const cenas of [3, 4, 5, 6]) for (let s = 0; s < 6; s++) {
    total++; const m = criarMissao(D, { ideia: '', sis: 'assim', elemento, nivel, cenas, itens: 'ambos', criatura: s === 5 ? 'nova' : '' }, `a${elemento}${nivel}${cenas}${s}`), t = missaoTexto(m), x = ruim(t);
    lugares.add(m.lugar.id); temas.add(m.tema); chefes.add(m.ameacas[0].n); els.add(m.elemento);
    const outro = /.{20}(\bDT\b|Sanidade|\bVD\b|Ordem Paranormal|paranormal|ritual|celular|internet|polícia|Elemento).{0,15}/i.exec(t)?.[0];
    const erro = x ? `vazio "${x}"` : outro ? `de outro sistema: ${outro}` : (elemento && m.elemento !== elemento) || !ids.includes(m.elemento) ? 'mutação errada' : m.cenas.length !== cenas ? 'cenas' : m.cenas.some((c) => c.testes.some((q) => q.dt < 1 || q.dt > 3 || !A.APTIDAO[q.n.split(' com ')[1]]) || c.sons.some((q) => !SONS.has(q))) ? 'teste ou som' : m.ameacas.some((a) => a.ficha?.sis !== 'assim' || !a.vul) ? 'ameaça sem ficha' : m.itens.length !== 4 ? 'itens' : elemento === 'humana' && m.tema !== 'criatura' && m.ameacas[0].tipo !== 'Pessoa' ? 'conflito humano com bicho' : '';
    if (erro) falhas.push(`${elemento} ${nivel} ${cenas} ${s}: ${erro}`);
  }
  ok(!falhas.length, `${total} missões completas ${falhas.length} ${falhas.slice(0, 5).join(' | ')}`);
  ok(lugares.size === A.LUGARES_A.length && temas.size === A.TEMAS_A.length && els.size === 5 && chefes.size > 15, `variedade: ${lugares.size} lugares, ${temas.size} tramas, ${chefes.size} ameaças principais`);
}
{ // a ideia escolhe lugar, trama, mutação e ameaça
  const c = (ideia) => criarMissao(D, { ideia, sis: 'assim', nivel: 'medio', cenas: 4 }, 'i');
  ok(c('Gente some numa estação de metrô').lugar.id === 'metro' && c('Gente some numa estação de metrô').tema === 'desaparecimento', 'ideia: lugar e trama');
  ok(c('Uma onça mata gente na represa').lugar.id === 'represa' && c('Sumiram na mata atrás do refúgio').lugar.id === 'mata', 'ideia: "mata" só é lugar quando não é verbo');
  ok(c('O Guará-Rei voltou ao viaduto').ameacas[0].n === 'Guará-Rei' && c('O Guará-Rei voltou ao viaduto').elemento === 'evolutiva', 'ideia: citar a ameaça traz ela e a mutação dela');
  ok(c('Uma milícia cobra pedágio na estrada').elemento === 'humana' && c('Cristais nascem na pele de quem tem febre').elemento === 'inoportuna', 'ideia: escolhe a mutação');
  ok(criarMissao(D, { ideia: '', sis: 'assim', elemento: 'sangue' }, 'x').elemento !== 'sangue' && criarMissao(D, { ideia: '', sis: 'op', elemento: 'evolutiva' }, 'x').elemento !== 'evolutiva', 'um elemento de outro sistema não entra');
}
{ // catálogo e fichas: mais força, conflito mais caro
  const l = acervo(D).assim; ok(l.length === A.CATALOGO.length && new Set(l.map((a) => a.id)).size === l.length && ids.every((e) => l.filter((a) => a.el === e).length > 3), `catálogo: ${l.length} ameaças, de toda mutação`);
  ok(A.CATALOGO.every((a) => a.x.length > 60 && a.x.length < 280 && a.fraco), 'catálogo: toda ameaça tem aparência e fraqueza');
  const f = [0, 1, 2, 3, 4].map((forca) => AM.criarFicha(D, { n: 'Teste', x: 'Bicho grande de garras longas que imita vozes e nada na lama', el: 'adaptativa', forca }, 'assim')), soma = (q) => q.d[0] * 3.5 + q.d[1] * 5.5 + q.d[2] * 6.5;
  ok(f.every((q, i) => !i || (soma(q) > soma(f[i - 1]) && q.neutralizar[0] > f[i - 1].neutralizar[0] && q.pv > f[i - 1].pv)), 'fichas: a força aumenta dados, custo e Saúde');
  ok(f.every((q) => q.at.length > 2 && q.at.every((k) => /^[ABC]+$/.test(k.c) && !ruim(k.x))) && f[3].at.some((k) => k.n === 'Outro Jeito'), 'fichas: ativações com custo, e a da mutação sempre entra');
  ok(A.custo('BCC') === '1 Adaptação e 2 Pressões' && A.custo('AAA') === '3 Sucessos' && A.textoTeste({ n: 'Percepção com Biologia', dt: 1 }, 'assim') === 'Percepção com Biologia (1 Sucesso)' && A.textoTeste({ n: 'Vontade', dt: 20 }, 'op') === 'Vontade DT 20', 'testes e custos por extenso');
  ok(Object.entries(A.APTIDAO).every(([n, id]) => R.APT_BY[id]?.n === n), 'as Aptidões são as da mesa do RPGzitos');
}
{ // a mesa recebe a campanha: pistas, tokens e conflitos prontos
  const m = criarMissao(D, { ideia: 'Uma onça ronda a estação de metrô', sis: 'assim', nivel: 'medio', cenas: 5, itens: 'ambos' }, 'mesa'), img = Object.fromEntries(m.cenas.map((c) => ['mapa:' + c.id, { type: 'image/jpeg', data: 'AA==' }])); let n = 0;
  const p = B.parseBackup(JSON.stringify(campanha(m, img))), r = !p.err && B.buildImport(p.data, { rid: () => String(++n), cleanChar: (c) => c, sysOk: () => true, uidOk: () => false, me: 'eu', imgId: (k) => 'a-' + k }), mesa = r?.recs?.find((x) => x.k === 'rpgs'), cs = JSON.stringify(mesa), pistas = r.recs.filter((x) => x.k === 'rpgd' && x.t === 'pista');
  ok(r && !r.err && r.counts.scenes === 4, 'mesa: importa');
  ok(m.ameacas.every((a) => cs.includes(a.n)) && cs.includes('Neutralizar'), 'mesa: as ameaças chegam como conflitos prontos');
  ok(pistas.length === m.pistas.length && pistas.every((k) => R.APT_BY[k.cl.sk] && k.cl.df >= 1 && k.cl.df <= 3) && pistas.some((k) => R.APT_BY[k.cl.layer?.sk]), 'mesa: pistas pedem uma Aptidão e de 1 a 3 Sucessos');
  ok(r.recs.some((x) => x.k === 'rpgk' && x.npc.n.startsWith(m.ameacas[0].n) && x.npc.pvMax === m.ameacas[0].pv && x.hid), 'mesa: a ameaça tem token escondido com Saúde');
  ok(lerCampanha(JSON.stringify(p.data)).sis === 'assim', 'mesa: a campanha volta como Assimilação');
  const C = await import('../estudio/campanha.js'), l = C.campanhaInteira(D, Object.assign(criarMissao(D, { ideia: '', sis: 'assim', cenas: 4 }, 'c'), { id: 'c' }), 4, 'c'), j = B.parseBackup(JSON.stringify(C.juntarCampanhas(l.map((q) => campanha(q, {})), 'Tudo'))).data;
  ok(l.every((q) => q.sis === 'assim' && !ruim(missaoTexto(q))) && new Set(l.map((q) => q.lugar.id)).size === 4 && j.assim.cs.length === new Set(l.flatMap((q) => q.ameacas.map((a) => a.n))).size, 'campanha: quatro missões ligadas, com todos os conflitos num arquivo');
}
{ // jornada, confrontos, texto de outro sistema e missão pronta (.rpgmissao)
  const { adaptar } = await import('../estudio/adaptar.js'), { pacoteA } = await import('../estudio/assim-pronta.js'), MD = await import('../renderer/rpg/missao-dados.js');
  const ms = Array.from({ length: 40 }, (_, i) => criarMissao(D, { ideia: '', sis: 'assim', cenas: 3 + (i % 4), nivel: ['iniciante', 'medio', 'avancado', 'epico'][i % 4] }, 'jor' + i));
  ok(ms.every((m) => m.jornada.trechos.length === m.cenas.length - 1 && m.jornada.regiao.length === 6 && m.jornada.trechos.every((t) => t.dt >= 1 && t.dt <= 3 && t.evento && !ruim(`${t.de} ${t.para} ${t.des} ${t.evento.n} ${t.evento.x} ${t.evento.por || ''}`)) && missaoTexto(m).includes('## Jornada') && missaoTexto(m).includes('## Confrontos')), 'jornada: região, um trecho entre cada cena e um evento em cada um');
  ok(ms.filter((m) => m.cenas.length >= 5).every((m) => m.cenas.filter((c) => c.ameacas.length).length >= 2 || !m.ameacas[1]), 'confrontos: a partir de cinco cenas há mais de um conflito quando a missão tem capangas');
  const a = adaptar('Os agentes da Ordem entram no hospital. Teste de Investigação DT 20, Percepção DT 15 e Vontade DT 25. Quem perde Sanidade vê o ritual de Sangue.');
  ok(a.estrangeiro && a.elemento === 'evolutiva' && a.testes.length === 3 && a.notas.some((n) => /DT 15 é 1 Sucesso, DT 20 é 2 Sucessos, DT 25 é 3 Sucessos/.test(n)) && a.notas.some((n) => /Sanidade vira Determinação/.test(n)) && !adaptar('Uma onça de couro vermelho ronda os trilhos.').estrangeiro, 'adaptar: elemento, DT, sanidade e perícias de outro sistema; texto daqui passa direto');
  const mt = criarMissao(D, { ideia: 'Os agentes entram no hospital abandonado onde o Dr. Augusto fazia rituais de sangue. Teste de Investigação DT 20.', sis: 'assim', cenas: 5 }, 'adap'), tt = missaoTexto(mt);
  ok(mt.elemento === 'evolutiva' && mt.entendeu.length >= 3 && /## Adaptação para o Assimilação/.test(tt) && /Teste de Investigação: Sagacidade com Erudição/.test(tt) && !ruim(tt), 'adaptar: a missão usa o texto e mostra o que entendeu e como traduziu');
  ok(/regiao: assim\.regiao/.test(fs.readFileSync(`${ROOT}scripts/build-estudio.mjs`, 'utf8')) && /eventos: assim\.eventos/.test(fs.readFileSync(`${ROOT}scripts/build-estudio.mjs`, 'utf8')), 'jornada: o aplicativo leva a região e os eventos da mesa');
  mt.id = 'm-adap'; const pk = pacoteA(mt, campanha(mt, {})), lido = await MD.readMission(pk), rot = lido.man?.campaign.diary.filter((e) => e.t === 'rot') || [];
  ok(!lido.err && lido.man.sys === 'assim' && rot.length === 1 + mt.cenas.length + mt.jornada.trechos.length && rot.filter((e) => e.ep === 'Jornada' || /^Jornada/.test(e.ep)).length === mt.cenas.length - 1 && rot.flatMap((e) => e.bl).filter((b) => b.t === 'aba' && b.tab === 'desafio').length === mt.cenas.filter((c) => c.ameacas.length).length && rot.every((e) => e.bl.length) && !ruim(rot.flatMap((e) => e.bl.map((b) => b.x || '')).join(' ')), 'missão pronta: o pacote abre, tem roteiro com jornada e o botão do conflito em cada confronto');
  const imp = B.buildImport({ ...lido.man.campaign, sys: 'assim' }, { rid: () => String(Math.random()), cleanChar: (c) => c, sysOk: () => true, uidOk: () => false, me: 'eu', imgId: () => '' });
  ok(!imp.err && imp.recs.filter((x) => x.k === 'rpgd' && x.t === 'rot').length === rot.length && imp.recs.some((x) => x.k === 'rpgs' && JSON.stringify(x).includes(mt.ameacas[0].n)), 'missão pronta: o importador do RPGzitos aceita e leva os conflitos');
}
{ // o corpo mudado: toda pessoa da missão tem uma mutação visível, sem repetir na mesma missão, e a roupa abre a frase
  const { sorte } = await import('../estudio/sorte.js'), todas = Object.values(A.MUTACOES_A).flat(2), ms = Array.from({ length: 60 }, (_, i) => criarMissao(D, { ideia: '', sis: 'assim', cenas: 5 }, 'corpo' + i));
  const tem = (p) => todas.filter((m) => p.aparencia.includes(m)); ok(ms.every((m) => m.pessoas.every((p) => tem(p).length && A.APARENCIA_A.some((a) => p.aparencia.startsWith(a + ', '))) && new Set(m.pessoas.flatMap(tem)).size === m.pessoas.flatMap(tem).length), 'mutações: todas as pessoas mudaram, cada uma do seu jeito');
  ok(todas.every((m) => A.MUDOU.test(m) && !/,| e /.test(m)) && !A.APARENCIA_A.some((a) => A.MUDOU.test(a)) && Object.keys(A.MUTACOES_A).every((e) => A.MUTACOES_A[e].flat().some((x) => A.mudancaDe(sorte(e), e, true).includes(x))), 'mutações: a tela reconhece quem já contou a mudança e sorteia na que foi escolhida');
}
{ // itens, documentos, voz, música e estilo
  const { sorte } = await import('../estudio/sorte.js'), c = I.comuns(D, 'assim'); ok(c.length === D.assim.itens.length + D.assim.artefatos.length && c.every((i) => i.x.length > 12 && !ruim(i.x)) && c.filter((i) => i.x === 'Um objeto útil para quem vive na estrada.').length < 8, 'itens: os comuns são os da mesa, com uso descrito');
  ok(ids.every((el) => { const i = I.sortearItem(D, { tipo: 'paranormal', el, sis: 'assim' }, sorte(el)); return !ruim(i.x) && /^Item (assimilado|raro)/.test(I.rotuloItem(i)); }) && I.quaisDe('assim')[2][1] === 'Só assimilados' && I.quaisDe('op')[2][1] === 'Só paranormais', 'itens: assimilados no lugar de paranormais');
  const Dc = await import('../estudio/documentos.js'), m = criarMissao(D, { ideia: '', sis: 'assim', cenas: 5 }, 'doc'); m.id = 'd';
  ok(A.DOCS_A.every(([t]) => { const x = Dc.docTexto(Dc.escrever(m, m.pistas[0], t)); return x.length > 60 && !ruim(x) && !/polícia|ouro|laudo/i.test(x); }) && m.pistas.every((k) => A.DOCS_A.some(([t]) => t === Dc.tipoDe(k, 'assim'))), 'documentos: todos os tipos, sem polícia nem dinheiro');
  const V = await import('../estudio/vozes.js'); ok(m.pessoas.every((p) => V.falasDe(m, p).length === 3 && !/polícia|carro/.test(JSON.stringify(V.falasDe(m, p)))) && ids.every((e) => V.NARRADOR[e]), 'vozes: narrador por mutação e falas deste mundo');
  const P = await import('../estudio/pedido-musica.js'), fr = ids.flatMap((e) => ['exploracao', 'tensao', 'confronto', 'calmaria'].map((q) => P.frase(e, q))); ok(new Set(fr).size === 20 && fr.every((q) => q.length < 900 && /no vocals/.test(q) && !/horror/.test(q)), 'músicas: um pedido por mutação e clima, sem terror');
  const S = await import('../estudio/estilos.js'), tipos = ['npc', 'busto', 'criatura', 'item', 'fundo', 'mapa', 'momento']; ok(tipos.every((t) => /guache/i.test(S.estiloDe(t, 'assim').texto) && S.estiloDe(t, 'assim').texto.length <= 400 && !/\bfundo\b/.test(S.estiloDe(t, 'assim').texto)) && !/guache/i.test(S.estiloDe('npc', 'op').texto), 'estilo: tudo sai em guache no Assimilação, e só nele');
  ok(ids.every((e) => fs.existsSync(`${ROOT}estudio/assim/${e}.svg`) && E.SOBRE[e] && E.CLIMA[e] && E.nomeEl(e)) && E.elementoEm('sangue', 'assim') === 'evolutiva' && E.elementoEm('realidade', 'assim') === 'humana' && E.elementoEm('humana', 'op') === 'realidade' && E.elementoEm('medo', 'd2t') === 'medo', 'mutações: selo, texto e troca de sistema');
}
console.log(fails ? `\n${fails} falha(s)` : '\ntudo certo'); process.exit(fails ? 1 : 0);
