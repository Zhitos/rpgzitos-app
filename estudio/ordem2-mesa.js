// A missão do Ordem 2 como pacote de "Missões prontas" (.rpgmissao, renderer/rpg/missao-dados.js): roteiro do Mestre passo a
// passo, pontos de interesse com perícias, criatura com fases, arsenal, agentes prontos, mapas e artes. Sem tela.
import { COLS, ROWS } from './mapa.js';
import { docTexto } from './documentos.js';
import { rotuloItem } from './itens.js';
import { abrir, paraMesa, livre } from './ambiente.js';
import { hash } from './sorte.js';
import { packMission, limitOf } from '../renderer/rpg/missao-dados.js';
import { ARSENAL, FRACOS, PERGUNTAS } from './ordem2-textos.js';
import { fichaAgente, linhasO2, fraquezaDe, gente } from './ordem2.js';

const corta = (t, n) => (String(t).length > n ? String(t).slice(0, n - 1) + '…' : String(t)), maius = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const grupoO2 = (m, c) => corta(`${m.cenas.indexOf(c) + 1}. ${c.n}`, 60);
// arq: { chave: { type, data } }, com as chaves da exportação comum (cena:, mapa:, fundo:, token:, rosto:, pista:, item:, capa) e os áudios
// (narra:cena, fala:pessoa:n, tri:trilha). O que faltar fica de fora do roteiro.
export function manifesto(m, arq = {}, ocupa = () => null) {
  const tem = (k) => (arq[k] ? k : ''), o = m.o2, inv = m.cenas.slice(0, -1), fim = m.cenas.at(-1), V = m.ameacas.find((a) => a.papel === 'Ameaça principal') || m.ameacas[0], f = V.o2, nome = (id) => gente(m).find((p) => p.id === id);
  const mapa = (c) => (c.tela === 'arte' && tem('fundo:' + c.id) ? { cols: 32, rows: 18, img: 'fundo:' + c.id, nogrid: true } : { cols: COLS, rows: ROWS, img: tem('mapa:' + c.id) });
  const ambs = new Map(m.cenas.map((c) => [c.id, abrir(c, m.sis, ocupa(c))])), clima = (c) => (c.tela === 'arte' && tem('fundo:' + c.id) ? {} : paraMesa(ambs.get(c.id)));

  // ------------------------------ tokens, sempre escondidos
  const tokens = [];
  for (const c of m.cenas) {
    const a = ambs.get(c.id), vagas = []; let fila = 0;
    for (let y = 5; y < ROWS - 3; y += 2) for (let x = 7; x < COLS - 6; x += 2) if (livre(a, x, y)) vagas.push([x, y]);
    const lugar = () => { const [x, y] = c.tela === 'arte' ? [3 + ((fila * 3) % 27), 15 - 2 * Math.floor(fila++ / 9)] : vagas.splice(Math.floor(vagas.length / 2), 1)[0] || [15, 10]; return { x, y, sz: 1, hid: true, sc: c.id }; }, img = (id) => (tem('token:' + id) || tem('rosto:' + id) ? { img: tem('token:' + id) || tem('rosto:' + id) } : {});
    for (const id of c.pessoas) { const p = nome(id); if (p) tokens.push({ ...lugar(), side: 'n', ...img(id), npc: { n: p.n, src: p.rotulo, at: { fis: 6, men: 6, emo: 6 }, sk: {}, pv: 10, pvMax: 10, pd: 10, pdMax: 10, rd: 0, atk: [], ab: corta(`${p.oficio}. ${p.segredo}`, 600) } }); }
    for (const id of c.ameacas) { const q = m.ameacas.find((x) => x.id === id), w = q?.o2; if (w) for (let k = 0; k < c.qtd; k++) tokens.push({ ...lugar(), side: 'e', ...img(id), npc: npcDe(q, m, q === V, c.qtd > 1 ? ` ${k + 1}` : '') }); }
  }

  // ------------------------------ pontos de interesse e o que as ferramentas mostram
  const comImg = (q) => { const k = q.pista && tem('pista:' + q.pista); return k ? { fs: [{ f: k, k: 'img', n: corta(m.pistas.find((x) => x.id === q.pista)?.n || 'Pista', 60) }] } : {}; };
  // o documento inteiro vai junto da linha quando não há imagem
  const textoRow = (q) => { const k = m.pistas.find((x) => x.id === q.pista); return corta(k?.doc && !tem('pista:' + k.id) ? `${q.x}\n\n${docTexto(k.doc, '$&')}` : q.x, 800); };
  const pois = o.pontos.map((p) => ({ id: p.id, t: 'o2poi', num: p.num, title: corta(p.n, 60), gp: grupoO2(m, m.cenas.find((c) => c.id === p.cena)), x: corta(p.x, 600), gx: corta(p.oq, 3000), hid: true, ...(p.so ? { so: 1 } : {}), rows: p.rows.slice(0, 12).map((q) => ({ sk: q.sk, dt: q.dt, x: textoRow(q), ...comImg(q) })), tools: p.tools.map((t) => ({ t: t.t, x: t.x })) }));
  const ents = inv.map((c) => { const p = o.pontos.find((q) => q.cena === c.id && q.tools.length); return p && { id: 'e' + c.id, t: 'o2ent', title: corta(`Sinais em ${c.n}`, 60), gp: grupoO2(m, c), x: '', gx: `Rastro de ${V.n}. O que cada ferramenta mostra já está marcado.`, hid: true, el: o.els[0], read: p.read }; }).filter(Boolean);

  // ------------------------------ roteiro
  const passos = [], passo = (ep, title, bl) => passos.push({ id: 'r' + (passos.length + 1), t: 'rot', ord: passos.length + 1, ep: corta(ep, 60), title: corta(title, 80), bl: bl.filter((b) => b && (!['ler', 'gm'].includes(b.t) || b.x)).slice(0, 40).map((b) => ({ ...b, ...(b.h ? { h: corta(b.h, 80) } : {}), ...(b.x ? { x: corta(b.x, 4000) } : {}) })) });
  const gm = (h, x) => ({ t: 'gm', h, x }), ler = (x, h = 'Leia em voz alta') => ({ t: 'ler', h, x }), img = (k, h) => tem(k) && { t: 'img', h, f: k }, som = (k, h) => tem(k) && { t: 'aud', h, f: k }, tri = (t) => t && tem('tri:' + t.id) && { t: 'tri', h: t.n, f: 'tri:' + t.id }, musica = (i, total = m.cenas.length) => m.trilha[Math.min(m.trilha.length - 1, Math.floor((i * m.trilha.length) / total))];
  passo('Preparação', 'Antes de começar', [
    gm('Como usar', 'Siga os passos na ordem. Cada um tem o que ler, o que mostrar e o que só você sabe. Nada aparece para os jogadores antes de você mostrar. Tudo pode ser mudado em “Editar a missão”.'),
    { t: 'fichas', h: 'Quem joga com quem', x: `Há cinco agentes prontos de nível ${o.nivel}, um de cada tipo. Quem preferir pode usar a própria ficha.` },
    gm('Combine com cada jogador', `Pergunte em particular e guarde a resposta: ${o.alvo.conta}.\n\nIsso decide quem a criatura procura no confronto. Se ninguém se encaixar, ela procura as pessoas em perigo primeiro.`),
    { t: 'ars', h: 'Equipamento', x: 'Mostre o que há para levar. Combine com o grupo quanto cada um pode gastar.' },
    ...(m.itens?.length ? [gm('Itens que aparecem na missão', m.itens.map((i) => `${i.n}${rotuloItem(i) ? ` (${rotuloItem(i).toLowerCase()})` : ''}: ${i.x}`).join('\n\n'))] : []),
  ]);
  passo('Preparação', 'A história por trás', [
    gm('O que está acontecendo', m.verdade), gm('Quem a criatura procura', `Ela ${o.alvo.regra}. Antes, a vítima ${o.alvo.sinal}.\n\n${o.alvo.evita}`), gm('O que a fere e o que a prende', `Dano de ${FRACOS[o.fraco].n}: ${FRACOS[o.fraco].com}.\n\n${maius(o.ancora.n)}. ${o.ancora.liga} Para destruir: ${o.ancora.quebra}.`),
    gm('As três vítimas', o.vitimas.map((v) => `${v.n}, ${v.idade} anos${v.dias ? `, há ${v.dias} dias` : ', esta madrugada'}: ${v.ato}.`).join('\n')), gm('Quem é quem', m.pessoas.map((p) => `${p.n} (${p.rotulo.toLowerCase()}, ${p.oficio}): ${p.jeito}. Segredo: ${p.segredo}${p.nota ? ` Das suas ideias: ${corta(p.nota, 200)}` : ''}`).join('\n\n')), gm('Se demorarem', maius(m.prazo)), gm('Reviravolta', maius(m.virada)),
  ]);
  passo('Introdução', 'A abertura', [{ t: 'sc', h: 'Abrir a tela inicial', sc: 'main' }, tri(m.trilha[0]), img('capa', 'Capa da missão'), ler(o.abre), gm('Como o grupo entra', `${m.gancho}\n\nDeixe cada agente se apresentar e dizer por que aceitou o caso.`)]);
  inv.forEach((c, i) => {
    const gp = grupoO2(m, c), ps = c.pessoas.map(nome).filter(Boolean), so = o.pontos.filter((p) => p.cena === c.id && p.so), its = (m.itens || []).filter((x) => x.cena === c.id);
    passo(`Cena ${i + 1}`, c.n, [
      { t: 'sc', h: `Abrir ${c.n}`, sc: c.id }, i ? tri(musica(i)) : null, img('cena:' + c.id, c.n), img('momento:' + c.id, `Quem está em ${c.n}`), som('narra:' + c.id, 'Narração pronta'), ler(c.leitura), gm('O que acontece aqui', c.mestre),
      ...(c.banco?.length ? [gm('Das suas ideias', c.banco.map((b) => `${b.n ? b.n + '. ' : ''}${corta(b.x, 500)}`).join('\n\n'))] : []),
      { t: 'inv', h: 'Pontos de interesse', x: 'Mostre cada ponto quando o grupo chegar nele. Os jogadores veem as perícias, e só você vê as dificuldades.', gp, amb: i ? 'normal' : 'desag' },
      { t: 'aba', h: 'Ferramentas da Ordem', x: `Quem usar uma ferramenta lê os sinais em “Sinais em ${c.n}”.`, tab: 'compendio' },
      ...(so.length ? [gm('Escondido até alguém descobrir', so.map((p) => `${p.n}. ${p.oq}`).join('\n\n'))] : []),
      ...ps.flatMap((p) => [img('rosto:' + p.id, p.n), gm(`Conversar com ${p.n}`, `${maius(p.oficio)}. Tem ${p.aparencia}. ${maius(p.jeito)}.\n\nUma boa pergunta: “${PERGUNTAS[p.papel] || 'O que você sabe?'}”\n\nO que esconde: ${p.segredo}`), ...(p.falas || []).map((q, n) => som(`fala:${p.id}:${n}`, `${p.n}: “${corta(q.x, 50)}”`))]),
      ...(its.length ? [gm('Item para entregar', its.map((x) => `${x.n}: ${x.x}`).join('\n\n'))] : []), ...its.map((x) => img('item:' + x.id, x.n)),
      gm('Para seguir', i < inv.length - 1 ? `O grupo pode ir para ${inv[i + 1].n} quando quiser. Diga que horas são: o que acontece à ${o.hora === 'meia-noite' ? 'meia-noite' : `hora marcada (${o.hora})`} está mais perto.` : `Falta juntar tudo: quem ela procura, o que a fere e o que a prende aqui. Se algo faltar, faça uma pessoa da cena ligar com a informação.`),
    ]);
  });
  passo('Preparar a caçada', o.preparo.n, [
    { t: 'cnt', h: 'Horas que faltam', x: 'Gaste uma a cada parte do plano. Quando acabar, o confronto começa.', n: 3 }, gm('O plano do grupo', `Deixe o grupo planejar sozinho por alguns minutos. ${o.preparo.x}\n\nIdeias: ${o.preparo.idea}.`),
    { t: 'des', h: 'Teste em grupo', x: 'Cada um ajuda do seu jeito. Some os resultados e pare quando as horas acabarem.', ty: 'ext', p: { dt: 7, mp: 50, fail: 3, open: true } }, gm('O que o total decide', `Menos de 20: ${o.preparo.faixas[0]}.\nDe 20 a 34: ${o.preparo.faixas[1]}.\nDe 35 a 49: ${o.preparo.faixas[2]}.\n50 ou mais: ${o.preparo.faixas[3]}.`), gm('Respirar antes', 'Quem usar uma hora para descansar, ou conversar com alguém de quem gosta, recupera PD conforme o próprio dado de Emoção.'), { t: 'ars', h: 'Última olhada no equipamento', x: `Dano de ${FRACOS[o.fraco].n} é o que atravessa a pele dela. Se o grupo descobriu, deixe trocar o que for preciso.` },
  ]);
  o.fases.forEach((q, i) => passo('Confronto', `Fase ${i + 1}: ${q.n}`, [
    i ? null : { t: 'sc', h: `Abrir ${fim.n}`, sc: fim.id }, i ? null : tri(m.trilha.at(-1)), i ? null : img('cena:' + fim.id, fim.n), i ? null : img('ameaca:' + V.id, V.n), i ? null : som('narra:' + fim.id, 'Narração pronta'), ler(q.ler),
    { t: 'npc', h: `${V.n}, fase ${i + 1}`, x: `Nesta fase, todo teste dela ganha d${q.d}.`, n: corta(V.n, 60), pv: f.pv, fa: i + 1 }, gm('Como jogar esta fase', q.como), q.ty ? { t: 'des', h: q.n, x: q.x, ty: q.ty, p: q.p } : null, q.cnt ? { t: 'cnt', h: q.cnt, x: '', n: 3 } : null,
    i ? null : { t: 'cnt', h: 'Pessoas em perigo', x: 'Um marcador por grupo que ficou no lugar. Enquanto houver algum, o grupo escolhe entre atacar e proteger.', n: 3 }, i ? null : gm('Quem ficou no lugar', 'No fim de cada rodada, role um d4 para cada grupo de pessoas que ninguém protegeu. Com 1, a criatura alcança o grupo: tire o marcador e conte o que aconteceu. Carisma, Intimidar ou Atletismo tiram um grupo dali.'),
    i ? null : gm('A mudança deste elemento', m.regra), i ? null : gm('Ficha da criatura', [...linhasO2(f).map((l) => l.join(': ')), fraquezaDe(f) && `Fraqueza: ${fraquezaDe(f)}`, ...f.hab.map((h) => `${h.n}: ${h.x}`)].filter(Boolean).join('\n\n')),
    i ? null : gm('Destruir o que a prende', `${maius(o.ancora.n)}: ${o.ancora.quebra}. Feito na frente dela, a RD some por uma rodada.`),
    ...(i || m.ameacas.length < 2 ? [] : [gm('Quem vem junto', m.ameacas.filter((a) => a !== V).map((a) => `${a.n}: ${linhasO2(a.o2).map((l) => l.join(' ')).join('. ')}.`).join('\n\n'))]),
  ]));
  passo('Final', 'Depois', [tri(m.trilha[0]), gm('Se o grupo vencer', m.fim), gm('Se o grupo falhar', m.ruim), gm('Para fechar', 'Pergunte a cada jogador o que o agente faz na manhã seguinte. Quem deu alguma coisa de si para vencer deve dizer o que mudou.')]);

  // ------------------------------ arsenal, itens e pistas à parte
  const ars = ARSENAL.map(([title, x, l], i) => ({ id: 'a' + i, t: 'ars', ord: i, title, x, rev: true, items: l.map(([n, pr, esp, tx, w, q]) => ({ n, pr, esp, x: tx, ...(w ? { w: true, m: w[0], tp: w[1], rg: w[2], ...(w[3] || {}) } : {}), ...(q ? { q } : {}) })) }));
  const hand = (id, title, text, k) => ({ id, t: 'handout', title: corta(title, 80), text, img: tem(k), rev: false });
  const chars = (m.agentes || []).map((p) => { const d = fichaAgente(p, o.alvo.conta), r = tem('rosto:' + p.id), b = tem('corpo:' + p.id); return { id: p.id, d: { ...d, ...(r ? { img: r } : {}), ...(b ? { body: b } : {}) } }; });
  const capa = tem('capa') || tem('cena:' + m.cenas[0].id);
  return {
    id: `studio-${hash(m.id || m.semente || m.titulo).toString(36)}`, ver: Math.max(1, m.verO2 || 1), sys: 'op2', name: corta(m.titulo, 60), desc: corta(m.resumo, 600), info: `3 a 5 jogadores, nível ${o.nivel}, ${m.elNome}`, cover: capa,
    campaign: {
      app: 'rpgzitos', type: 'campaign', v: 1, exported: new Date().toISOString(), sys: 'op2', campaign: { name: corta(m.titulo, 60), desc: corta(m.resumo, 400) }, state: { map: { cols: 32, rows: 18, img: capa, nogrid: true }, sceneName: 'Abertura', sc: 'main', mfree: true },
      scenes: m.cenas.map((c, i) => ({ id: c.id, name: corta(c.n, 60), ord: i, map: mapa(c), ...clima(c) })), chars, tokens,
      diary: [...passos, ...pois, ...ents, ...ars, ...(m.itens || []).map((i) => hand('h' + i.id, 'Item: ' + i.n, [rotuloItem(i), i.x].filter(Boolean).join('. '), 'item:' + i.id)), ...m.pistas.map((k) => hand('h' + k.id, 'Pista: ' + k.n, k.doc ? docTexto(k.doc, tem('pista:' + k.id) ? '(trecho em símbolos, veja a imagem)' : '$&') : k.x, 'pista:' + k.id))],
    },
  };
}
const npcDe = (q, m, chefe, sufixo) => { const w = q.o2; return { n: corta(q.n + sufixo, 60), src: corta(q.n, 60), at: w.at, sk: w.sk, pv: w.pv[1], pvMax: w.pv[1], pd: 0, pdMax: 0, rd: w.rd, atk: w.atk, ab: corta([q.x, fraquezaDe(w) && `Fraqueza: ${fraquezaDe(w)}.`].filter(Boolean).join('\n'), 3000), hab: w.hab.map(({ n, f, x, r }) => ({ n, f, x, r })), ...(w.fs.length ? { fs: chefe && m.o2.fases.length ? m.o2.fases.map((s) => ({ n: corta(s.n, 40), d: s.d })) : w.fs, fi: 0 } : {}), rdx: w.rd ? [w.fraco] : [] }; };
// só entra no pacote o que a mesa aceita
export function pacote(m, arq, ocupa) {
  const ok = Object.fromEntries(Object.entries(arq).filter(([k, b]) => b?.data && /^[\w:.-]{1,60}$/.test(k) && (b.data.size ?? b.data.byteLength) <= limitOf(b.type)));
  return packMission(manifesto(m, ok, ocupa), ok);
}
