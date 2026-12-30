// Campanha: missões ligadas. O que aconteceu na sessão decide quem volta, quem morreu e o que o grupo encontra depois.
import { sorte, hash, norm } from './sorte.js';
import { h, avisar } from './tela.js';
import { criarMissao, lerIdeia, acervo, NIVEIS } from './missao.js';
import { escrever } from './documentos.js';

// o destino de cada pessoa decide o papel dela na missão seguinte
export const DESTINOS = [['segue', 'Continua por perto'], ['aliado', 'Ficou do lado do grupo'], ['inimigo', 'Virou inimigo ou fugiu'], ['sumiu', 'Sumiu'], ['morreu', 'Morreu'], ['fora', 'Saiu da história']];
export const FINS = [['solta', 'Escapou e pode voltar'], ['derrotada', 'Foi derrotada']];
const primeiro = (n) => norm(n).split(/\s+/)[0], frase = (t) => String(t || '').trim().replace(/[.\s]+$/, ''), maius = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// lê o resumo do jeito que o Mestre escreve e adivinha o destino de quem foi citado
export function lerSessao(M, texto) {
  const partes = norm(texto).split(/[.!?;\n]+|,\s*(?:e|mas|entao|enquanto|depois)\s|\s(?:mas|enquanto)\s/), out = {}, RX = [['morreu', /\b(morr\w+|mort[oa]s?|mata\w*|matou|assassin\w+|sacrificad\w+)\b/], ['inimigo', /\b(fugi\w*|escap\w+|trai\w*|enganou|atacou|jurou vinganca)\b/], ['sumiu', /\b(sumi\w*|desaparec\w+|levad[oa]|sequestrad[oa])\b/], ['aliado', /\b(ajud\w+|aliad[oa]|salv\w+|uni\w+|protegeu|confi\w+)\b/]];
  const ache = (nomes) => { for (const p of partes) if (nomes.some((n) => new RegExp(`\\b${n.replace(/[^a-z0-9 ]/g, '.')}\\b`).test(p))) for (const [d, rx] of RX) if (rx.test(p)) return d; return ''; };
  for (const p of M.pessoas) { const d = ache([norm(p.n), primeiro(p.n)].filter((n) => n.length > 2 && !['dr', 'dra', 'padre', 'irma', 'dona'].includes(n))); out[p.id] = d || { cul: 'inimigo', ali: 'aliado', vit: 'segue', tes: 'segue', sus: 'segue' }[p.papel] || 'segue'; }
  const a = M.ameacas[0], d = a && ache([norm(a.n), ...norm(a.n).split(/\s+/).filter((w) => w.length > 5), 'criatura', 'monstro', 'ameaca']); return { pessoas: out, ameaca: d === 'morreu' || /\b(derrot|destru|venc|baniu|banid|exorciz)\w*/.test(norm(texto)) ? 'derrotada' : 'solta' };
}

// o lugar para onde a sessão apontou: o último citado que não seja o da missão que acabou
function rumo(D, M, texto) {
  const lista = acervo(D)[M.sis]; for (const f of String(texto).split(/(?<=[.!?\n])\s*/).reverse()) { const li = lerIdeia(f, M.sis, lista); if (li.lugar && li.lugar.id !== M.lugar.id) return f.trim(); } return '';
}
// op: { texto (o que aconteceu), ideia (para a próxima), destinos: { p1: 'aliado' }, ameaca: 'solta', nivel, cenas }
export function proxima(D, M, op, semente, banco) {
  const r = sorte('prox' + semente), de = (d) => M.pessoas.filter((p) => op.destinos[p.id] === d), a = M.ameacas[0], solta = op.ameaca === 'solta', sumido = de('sumiu')[0], mau = de('inimigo')[0], eL = frase(M.lugar.em), pista = rumo(D, M, op.texto);
  const auto = frase(pista) || r.um([sumido && `${sumido.n} sumiu depois do que aconteceu ${eL}`, mau && `${mau.n} continua o que começou ${eL}, agora em outro lugar`, solta && `O que o grupo enfrentou ${eL} apareceu de novo, em outro lugar`, `Alguém quer terminar o que começou ${eL}`].filter(Boolean).slice(0, 2)), ideia = frase(op.ideia) || auto;
  const saga = (M.saga ||= { id: 's' + M.id, nome: M.titulo, cap: 1 });
  const m = criarMissao(D, { ...M.op, ideia, elemento: op.elemento ?? '', nivel: op.nivel || M.nivel, cenas: op.cenas || M.cenas.length, antes: { auto: !frase(op.ideia) && !pista, titulo: M.titulo, lugar: M.lugar.id, eL, elemento: M.elemento, tema: M.tema, pessoas: M.pessoas.map((p) => ({ ...p, destino: op.destinos[p.id] || 'segue' })), ameaca: solta ? a?.id : '', nomeAmeaca: a?.n || '', itens: [...(M.antes?.itens || []), ...(M.itens || []).map((i) => i.n)], usadas: M.antes?.usadas || [] } }, semente, banco);
  m.id = 'm' + semente; m.saga = { ...saga, cap: saga.cap + 1 }; m.antes = { ...m.antes, id: M.id, titulo: M.titulo, texto: frase(op.texto).slice(0, 3000), itens: [...(M.antes?.itens || []), ...(M.itens || []).map((i) => i.n)].slice(-40), usadas: [...(M.antes?.usadas || []), M.lugar.id].slice(-8) };
  // quem volta traz junto a arte, o token e o nome
  for (const q of m.ameacas) { const v = M.ameacas.find((x) => x.id === q.id); if (v?.foto) q.foto = v.foto; if (v?.tk) q.tk = v.tk; }
  if (M.narrador) m.narrador = { ...M.narrador, a: undefined, md: undefined }; // a mesma descrição e a mesma semente dão a mesma voz
  // no Ordem 2, os agentes são os mesmos do começo ao fim, com o nível da missão nova
  if (M.agentes && m.o2) m.agentes = M.agentes.map((p) => ({ ...p, origem: p.origem.replace(/\d+$/, m.o2.nivel), o2: { ...p.o2, nivel: m.o2.nivel } }));
  for (const p of m.pessoas) if (p.volta) { delete p.falas; if (p.voz) p.voz = { ...p.voz, a: undefined, md: undefined }; }
  for (const k of m.pistas) if (!k.img) k.doc = escrever(m, k);
  return m;
}
// uma campanha pronta para começar: cada missão supõe que o responsável escapou; o resumo da sessão pode refazer a seguinte
export function campanhaInteira(D, primeira, quantas, semente, banco) {
  const l = [primeira], n0 = NIVEIS.findIndex((n) => n[0] === primeira.nivel); primeira.saga = { id: 's' + primeira.id, nome: primeira.titulo, cap: 1 };
  while (l.length < quantas) { const M = l.at(-1), fim = l.length === quantas - 1, d = Object.fromEntries(M.pessoas.map((p) => [p.id, { cul: 'inimigo', ali: 'aliado', tes: 'segue', vit: 'segue', sus: l.length % 2 ? 'sumiu' : 'segue' }[p.papel]])); l.push(proxima(D, M, { texto: '', ideia: '', destinos: d, ameaca: fim || l.length % 2 === 0 ? 'solta' : 'derrotada', elemento: primeira.elemento, nivel: NIVEIS[Math.min(3, n0 + Math.floor(l.length / 2))][0] }, `${semente}c${l.length}`, banco)); }
  return l;
}
export const daSaga = (M, todas) => (M.saga ? [...todas.filter((m) => m.id !== M.id), M].filter((m) => m.saga?.id === M.saga.id).sort((a, b) => a.saga.cap - b.saga.cap) : [M]);

// uma campanha só no arquivo do RPGzitos: as cenas de todas as missões, em ordem
export function juntarCampanhas(partes, nome) {
  const [p0, ...resto] = partes.map((c, i) => { const q = (id) => `m${i + 1}-${id}`, im = (k) => (k ? q(k) : k), mapa = (m) => ({ ...m, img: im(m.img) }); return { ...c, state: { ...c.state, map: mapa(c.state.map) }, scenes: c.scenes.map((s) => ({ ...s, id: q(s.id), map: mapa(s.map) })), tokens: c.tokens.map((t) => ({ ...t, sc: t.sc === 'main' && !i ? 'main' : q(t.sc), ...(t.img ? { img: q(t.img) } : {}) })), diary: c.diary.map((d) => ({ ...d, id: q(d.id), ...(d.n ? { n: i + 1 } : {}), title: `${i + 1}. ${d.title}`.slice(0, 80), ...(d.img ? { img: q(d.img) } : {}) })), hb: (c.hb || []).map((e) => ({ ...e, d: { ...e.d, ...(e.d.imf ? { imf: q(e.d.imf) } : {}) } })), images: Object.fromEntries(Object.entries(c.images).map(([k, v]) => [q(k), v])) }; });
  const out = { ...p0, campaign: { name: nome.slice(0, 60), desc: p0.campaign.desc }, state: { ...p0.state, sceneName: `1. ${p0.state.sceneName}`.slice(0, 60) }, scenes: p0.scenes.map((s) => ({ ...s, name: `1. ${s.name}`.slice(0, 60) })) };
  resto.forEach((c, i) => { const { sceneName, sc, map, ...clima } = c.state; out.scenes.push({ id: `m${i + 2}-main`, name: `${i + 2}. ${sceneName}`.slice(0, 60), map, ...clima }, ...c.scenes.map((s) => ({ ...s, name: `${i + 2}. ${s.name}`.slice(0, 60) }))); for (const k of ['tokens', 'diary']) out[k] = [...out[k], ...c[k]]; for (const e of c.hb) if (!out.hb.some((x) => x.d.n === e.d.n)) out.hb.push(e); Object.assign(out.images, c.images); if (c.assim) out.assim = { cs: [...(out.assim?.cs || []), ...c.assim.cs.filter((x) => !(out.assim?.cs || []).some((y) => y.n === x.n))] }; });
  out.scenes = out.scenes.slice(0, 40).map((s, i) => ({ ...s, ord: i })); const tem = new Set(['main', ...out.scenes.map((s) => s.id)]); out.tokens = out.tokens.filter((t) => tem.has(t.sc)).slice(0, 400); return out;
}

// ------------------------------------------------------------ tela
// ctx: { D, banco(), todas(), abrir(m), entrar(m, trocar), salvar(), levarTudo }
export function faixaCampanha(M, ctx) {
  const l = daSaga(M, ctx.todas()), i = l.indexOf(M), prox = l[i + 1];
  if (!M.saga) return null;
  return h('section', { class: 'saga', 'aria-label': 'Campanha' }, h('div', {}, h('b', {}, M.saga.nome), h('p', {}, `Missão ${i + 1} de ${l.length}`)), h('ol', {}, l.map((m) => h('li', {}, h('button', { type: 'button', 'aria-current': String(m === M), onclick: () => m !== M && ctx.abrir(m) }, `${m.saga.cap}. ${m.titulo}`)))), l.length > 1 && h('button', { type: 'button', onclick: (e) => ctx.levarTudo(e, l) }, 'Levar a campanha'), !prox && h('button', { type: 'button', onclick: () => abrirSessao(M, ctx) }, 'Próxima missão'));
}
export function blocoSessao(M, ctx) {
  const prox = daSaga(M, ctx.todas()).find((m) => m.antes?.id === M.id);
  return h('section', { class: 'bloco', id: 'sessao' }, h('h2', {}, 'Depois da sessão'), h('div', { class: 'segredo' }, M.antes?.titulo && h('div', {}, h('h3', {}, `Antes: ${M.antes.titulo}`), h('p', {}, M.antes.texto || 'Esta missão continua a anterior. Conte lá o que aconteceu na sessão para refazer esta.')), h('div', {}, h('h3', {}, prox ? `Depois: ${prox.titulo}` : 'A história continua'), h('p', {}, prox ? 'Se a sessão mudou o rumo, conte o que aconteceu e a próxima missão é refeita.' : 'Conte o que aconteceu na mesa. Quem sobreviveu volta com o mesmo rosto, e o que ficou em aberto vira a próxima missão.'), h('div', { class: 'linha' }, h('button', { type: 'button', class: prox ? '' : 'primary', onclick: () => abrirSessao(M, ctx) }, prox ? 'Refazer a próxima' : 'Criar a próxima missão'), prox && h('button', { type: 'button', onclick: () => ctx.abrir(prox) }, 'Abrir a próxima')))));
}
export function abrirSessao(M, ctx) {
  const dlg = document.getElementById('sessaoD'), S = (M.sessao ||= { texto: '', ideia: '' }), seguintes = daSaga(M, ctx.todas()).filter((m) => m.saga?.cap > (M.saga?.cap || 1)); let mexeu = new Set(Object.keys(S.destinos || {}));
  const tx = h('textarea', { id: 'ssTexto', rows: 7, maxlength: 3000, placeholder: `Ex.: O grupo salvou ${M.pessoas[0].n.split(' ')[0]}, mas ${M.pessoas[1].n.split(' ')[0]} fugiu. No bolso do casaco havia a chave de um farol.` }), id = h('input', { id: 'ssIdeia', type: 'text', maxlength: 400, placeholder: 'Em branco, o Studio decide pelo resumo' }); tx.value = S.texto; id.value = S.ideia;
  const sel = (i, l, v) => { const s = h('select', { id: i }, l.map(([a, b]) => h('option', { value: a }, b))); s.value = v; s.addEventListener('change', () => mexeu.add(i.slice(3))); return s; }, li = lerSessao(M, S.texto);
  const quem = M.pessoas.map((p) => [p, sel('ss_' + p.id, DESTINOS, S.destinos?.[p.id] || li.pessoas[p.id])]), am = sel('ss_ameaca', FINS, S.ameaca || li.ameaca), nv = sel('ss_nivel', NIVEIS, M.nivel);
  tx.oninput = () => { const q = lerSessao(M, tx.value); for (const [p, s] of quem) if (!mexeu.has(p.id)) s.value = q.pessoas[p.id]; if (!mexeu.has('ameaca')) am.value = q.ameaca; };
  const guarda = () => { Object.assign(S, { texto: tx.value.trim(), ideia: id.value.trim(), ameaca: am.value, destinos: Object.fromEntries(quem.map(([p, s]) => [p.id, s.value])) }); ctx.salvar(); };
  const cria = () => { guarda(); const m = proxima(ctx.D, M, { ...S, nivel: nv.value }, hash(M.id + Date.now()).toString(36), ctx.banco()); m.criada = Date.now(); dlg.close(); ctx.entrar(m, seguintes); };
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'ssTit' }, 'O que aconteceu na sessão'), h('button', { type: 'button', onclick: () => { guarda(); dlg.close(); } }, 'Fechar')), h('div', { class: 'doccorpo' }, h('div', { class: 'ambla' }, h('div', { class: 'campo' }, h('label', { for: 'ssTexto' }, 'Resumo'), tx, h('p', { class: 'dica' }, 'Cite as pessoas pelo nome e o lugar para onde o grupo quer ir.')), h('div', { class: 'campo' }, h('label', { for: 'ssIdeia' }, 'Ideia para a próxima missão'), id), h('div', { class: 'campo' }, h('label', { for: 'ss_nivel' }, 'Nível da próxima'), nv)),
    h('div', { class: 'ambla' }, h('h3', {}, 'Como cada um terminou'), ...quem.map(([p, s]) => h('div', { class: 'destino' }, h('label', { for: s.id }, p.n, h('small', {}, p.rotulo)), s)), M.ameacas[0] && h('div', { class: 'destino' }, h('label', { for: 'ss_ameaca' }, M.ameacas[0].n, h('small', {}, 'Ameaça principal')), am), seguintes.length ? h('p', { class: 'dica' }, seguintes.length > 1 ? `As ${seguintes.length} missões seguintes dão lugar à nova.` : `“${seguintes[0].titulo}” dá lugar à nova.`) : '', h('div', { class: 'linha' }, h('button', { type: 'button', class: 'primary', onclick: cria }, seguintes.length ? 'Refazer a próxima missão' : 'Criar a próxima missão')))));
  dlg.showModal();
}
