// "Criar tudo com IA": faz de uma vez os retratos, cenas, mapas, momentos, recortes e músicas da missão aberta.
// Cada coisa entra na missão assim que fica pronta; se parar no meio, a próxima vez continua do que falta.
import { gente } from './ordem2.js';
import { h, avisar } from './tela.js';
import { recortarImagens } from './tokens.js';
import { pedidoArte } from './ameacas.js';
import { pedidoItem } from './itens.js';
import { treinoServe } from './sistema.js';
import { estiloDe, carregarFolha } from './estilos.js';
import { vozesFaltando, gravarFalas } from './vozes.js';

export const PARTES = [
  ['npc', 'Personagens de corpo inteiro'], ['busto', 'Rosto dos personagens, para a ficha'], ['criatura', 'Arte das ameaças criadas por você'], ['item', 'Arte dos itens'], ['fundo', 'Cenas vistas de frente'], ['mapa', 'Mapas vistos de cima'], ['momento', 'Personagens dentro das cenas, com o mesmo rosto'], ['token', 'Recorte de personagens, criaturas e itens, sem fundo'], ['musica', 'Músicas da trilha'], ['voz', 'Narração das cenas e falas dos personagens'],
];
const frase = (t) => String(t || '').trim().replace(/[.\s]+$/, '');
// o nome fica de fora: a IA costuma escrever nomes na roupa
// e a IA repete sempre a mesma cara se ninguém disser idade, pele e cabelo: eles saem da semente do personagem
const PELE = ['pele clara', 'pele negra', 'pele morena', 'pele negra retinta', 'traços indígenas', 'pele clara com sardas', 'traços asiáticos', 'pele parda'];
const CABELO = { f: ['cabelo crespo curto', 'cabelo liso preto comprido', 'cabelo cacheado castanho', 'cabelo castanho ondulado', 'cabelo raspado', 'tranças longas', 'cabelo escuro na altura do queixo'], m: ['cabelo crespo curto e sem barba', 'cabeça raspada e barba cheia', 'cabelo cacheado e bigode', 'cabelo comprido preso', 'cabelo liso penteado para o lado, sem barba', 'cabelo curto e barba curta', 'careca, sem barba'] };
export const idade = (p, n) => (/criança|menin/i.test(p.oficio) ? 10 : /estagi|estudante|jovem/i.test(p.oficio) ? 20 : /aposentad|viúv|benzedeira|coveiro|abade/i.test(p.oficio) ? 70 : [28, 35, 42, 51, 60, 68][n % 6]);
const genero = (p, i) => (i < 14 ? (p.g === 'f' ? 'uma menina' : 'um menino') : p.g === 'f' ? 'uma mulher' : 'um homem');
const quem = (p) => { const n = p.arte >>> 0, g = p.g === 'f' ? 'f' : 'm', i = idade(p, n); return `${genero(p, i)} de ${i} anos, ${p.oficio}, ${PELE[(n >>> 5) % PELE.length]}${i < 14 || /cabelo/.test(p.aparencia) ? '' : `, ${CABELO[g][(n >>> 10) % 7]}${i > 58 ? ', fios grisalhos' : ''}`}`; };
// no busto, sapato no pedido faz a IA desenhar o corpo inteiro, com o rosto pequeno
export const retrato = (p, busto = false) => { const q = quem(p); return `${q[0].toUpperCase()}${q.slice(1)}${busto && /sapatos/.test(p.aparencia) ? '' : `. Tem ${frase(p.aparencia)}`}`; };
export const lugar = (M, c) => `${c.n}, ${M.lugar.n}, ${c.hora}. ${frase(c.leitura)}`;

// a lista do que falta fazer. quer: { npc: true, ... }; tem(id): a imagem ainda existe
export function planejar(M, quer, refazer, tem, mapaLivre = false, criaturaCena = false) {
  const l = [], falta = (id) => refazer || !id || !tem(id), novas = new Set(), bustos = new Set(), emCena = new Set();
  if (quer.npc) for (const p of gente(M)) if (falta(p.foto)) { novas.add(p.id); l.push({ parte: 'npc', tipo: 'npc', chave: 'rosto:' + p.id, nome: p.n, texto: retrato(p) }); }
  // o rosto da ficha sai do corpo inteiro: do que está sendo feito agora ou do que já existe
  if (quer.busto) for (const p of gente(M)) { const i = !novas.has(p.id) && p.foto && tem(p.foto); if (novas.has(p.id) || (i && (refazer || !(i.busto || i.bruto)))) { bustos.add(p.id); l.push({ parte: 'busto', tipo: 'busto', chave: 'busto:' + p.id, nome: p.n, rostos: [i ? { foto: p.foto } : { de: 'rosto:' + p.id }], texto: retrato(p, true) }); } }
  if (quer.criatura) for (const a of M.ameacas) if (a.ficha && falta(a.foto)) { (criaturaCena ? emCena : novas).add(a.id); l.push({ parte: 'criatura', tipo: 'criatura', chave: 'ameaca:' + a.id, nome: a.n, texto: pedidoArte(a), ...(criaturaCena ? { cenario: M.lugar.n } : {}) }); }
  if (quer.item) for (const i of M.itens || []) if (falta(i.foto)) { novas.add(i.id); l.push({ parte: 'item', tipo: 'item', chave: 'item:' + i.id, nome: i.n, texto: pedidoItem(i), elemento: i.tipo === 'paranormal' ? i.el : '' }); }
  if (quer.fundo) for (const c of M.cenas) if (falta(c.foto)) l.push({ parte: 'fundo', tipo: 'fundo', chave: 'fundo:' + c.id, nome: c.n, texto: lugar(M, c) });
  if (quer.mapa) for (const c of M.cenas) if (falta(c.fotoMapa)) l.push({ parte: 'mapa', tipo: 'mapa', chave: 'mapa:' + c.id, nome: c.n, texto: lugar(M, c), ...(mapaLivre ? {} : { planta: c.id }) });
  if (quer.momento) for (const c of M.cenas) if (falta(c.momento)) {
    // o rosto vem do retrato pronto ou do que está sendo feito agora; sem nenhum dos dois, não há o que repetir
    const g = c.pessoas.map((id) => M.pessoas.find((p) => p.id === id)).filter((p) => p && (novas.has(p.id) || (p.foto && tem(p.foto)))).slice(0, 2);
    if (g.length) l.push({ parte: 'momento', tipo: 'momento', chave: 'momento:' + c.id, nome: c.n, rostos: g.map((p) => (bustos.has(p.id) ? { de: 'busto:' + p.id } : novas.has(p.id) ? { de: 'rosto:' + p.id } : { foto: p.foto })), texto: `${lugar(M, c)}. ${g.map((p, i) => `${g.length > 1 ? (i ? 'À direita está ' : 'À esquerda está ') : 'Ali está '}${novas.has(p.id) ? quem(p) : `${genero(p, idade(p, p.arte >>> 0))}, ${p.oficio}`}, a pessoa da ${g.length > 1 ? (i ? 'segunda ' : 'primeira ') : ''}imagem`).join('. ')}` });
  }
  // o que é criado agora é sempre recortado: personagem, criatura e item já saem sem fundo. A criatura feita com cenário fica como foi pintada
  for (const p of [...gente(M), ...M.ameacas.filter((a) => a.ficha), ...(M.itens || [])]) { if (emCena.has(p.id)) continue; const i = p.foto && tem(p.foto); if (novas.has(p.id) || bustos.has(p.id) || (quer.token && i && (i.bruto || (!i.alfa && !i.cena && (refazer || !i.rec))))) l.push({ parte: 'token', chave: 'token:' + p.id, nome: p.n }); }
  if (quer.musica) for (const t of M.trilha) if (refazer || !t.arquivo) l.push({ parte: 'musica', chave: 't:' + t.id, nome: t.n });
  if (quer.voz) vozesFaltando(M, refazer).forEach((q, i) => l.push({ parte: 'voz', chave: 'fala:' + i, nome: q.nome, q }));
  return l;
}
const tempo = (s) => (s < 90 ? 'falta cerca de 1 min' : s < 5400 ? `faltam cerca de ${Math.round(s / 60)} min` : `faltam cerca de ${(s / 3600).toFixed(1).replace('.', ',')} h`);
const dorme = (ms) => new Promise((ok) => setTimeout(ok, ms));

let rodando = null; // { M, e, cancelar }: a faixa de andamento sobrevive a qualquer redesenho da tela
let quer = Object.fromEntries(PARTES.map(([p]) => [p, true])), refazer = false, qualidade = 'rapida', modoMapa = 'paredes', criaturaCena = false;
// livre: a IA desenha o mapa como quiser, e o Mestre marca as paredes. paredes: ela pinta por cima da planta, e as paredes já vão certas
const MODOS = [['paredes', 'Paredes prontas', 'A IA pinta por cima da planta. Na mesa, paredes, portas e luz já funcionam.'], ['livre', 'Desenho livre', 'A IA desenha o lugar do jeito dela, e a vista pode sair um pouco inclinada. Depois, marque as paredes em Paredes e luz.']];

export const FUNDOS = [[false, 'Sem fundo', 'Só a figura, em PNG transparente, pronta para o token.'], [true, 'Com fundo', 'A criatura aparece dentro do lugar da missão. Para o token, você ainda pode recortar depois.']];

// o mesmo andamento em miniatura, para cancelar de qualquer tela
let mini = null;
function mostrarMini() {
  if (!mini) document.body.append(mini = h('section', { id: 'fazendo', 'aria-label': 'Criação em andamento' }));
  mini.hidden = !rodando || rodando.e.offsetParent !== null; if (mini.hidden) return;
  if (mini.dono !== rodando) { mini.dono = rodando; const r = rodando; mini.replaceChildren(h('p', {}), h('button', { type: 'button', onclick: () => r.cancelar() }, 'Cancelar')); }
  mini.firstChild.textContent = `${rodando.M.titulo}. ${rodando.e.querySelector('p').textContent}`; mini.lastChild.disabled = rodando.e.querySelector('button').disabled;
}
// apagada: a missão não existe mais, então nem o que estava pela metade é guardado
export function cancelarProducao(M) { if (rodando?.M.id === M.id) rodando.cancelar(true); }
const seg = (s) => (s < 90 ? `${Math.max(1, Math.round(s))} s` : `${Math.round(s / 60)} min`);
export const textoUso = (u) => (!u ? '' : !u.placa?.gb ? 'A IA está no processador, sem placa de vídeo.' : `${u.placa.nome.replace('NVIDIA GeForce ', '')}: ${seg(u.segundos)} ${u.tipo ? 'na última animação' : 'na última arte'}.`);

export function faixaProducao(M, ctx, motor) {
  if (rodando?.M.id === M.id) return rodando.e;
  const falta = planejar(M, Object.fromEntries(PARTES.map(([p]) => [p, true])), false, ctx.imagem).length, comecou = M.pessoas.some((p) => p.foto) || M.trilha.some((t) => t.arquivo) || M.cenas.some((c) => c.foto || c.momento);
  return h('section', { class: 'producao' }, h('div', {}, h('h2', {}, falta ? 'Criar tudo com IA' : 'Tudo desta missão já tem arte e música'), h('p', {}, falta ? 'Personagens, itens, cenas, mapas, tokens, músicas e vozes, de uma vez, no estilo que você escolheu em Criar arte.' : 'Você ainda pode refazer as partes que quiser.')), h('button', { type: 'button', class: 'primary', onclick: () => abrirProducao(M, ctx, motor) }, !falta ? 'Refazer partes' : comecou ? `Criar o que falta (${falta})` : 'Escolher e criar'));
}
// a voz baixa mais 18 GB na primeira vez: até lá, só entra se for marcada
let vozVista = false;
const conferirVoz = (s) => { if (!vozVista && s.voz === false) quer.voz = false; vozVista = true; return s; };
export function abrirProducao(M, ctx, motor) {
  if (rodando) return avisar(`A IA está criando ${rodando.M.titulo}. Cancele ou espere terminar.`);
  if (!planejar(M, quer, refazer, ctx.imagem).length) quer = Object.fromEntries(PARTES.map(([p]) => [p, true])); // a escolha da vez passada já acabou
  const dlg = document.getElementById('producao'), bt = h('button', { type: 'button', class: 'primary', onclick: () => { dlg.close(); produzir(M, ctx, motor); } }), lista = h('div', { class: 'partes' });
  const pintar = () => {
    const cheio = planejar(M, Object.fromEntries(PARTES.map(([p]) => [p, ['npc', 'busto', 'criatura'].includes(p) ? quer[p] : true])), refazer, ctx.imagem, false, criaturaCena), n = (p) => cheio.filter((x) => x.parte === p).length, total = planejar(M, quer, refazer, ctx.imagem, false, criaturaCena).length;
    lista.replaceChildren(...PARTES.map(([p, nome]) => h('label', { class: 'marcar' }, h('input', { type: 'checkbox', 'data-parte': p, checked: quer[p], onchange: (e) => { quer[p] = e.target.checked; pintar(); dlg.querySelector(`[data-parte=${p}]`).focus(); } }), h('span', {}, nome), h('small', {}, n(p) ? `${n(p)}` : p === 'criatura' && !M.ameacas.some((a) => a.ficha) ? 'nenhuma' : p === 'item' && !M.itens?.length ? 'nenhum' : 'pronto'))));
    bt.textContent = total ? `Criar tudo isto (${total})` : 'Nada para criar'; bt.disabled = !total; modos.hidden = !quer.mapa || !n('mapa'); fundos.hidden = !quer.criatura || !n('criatura'); notaF.textContent = FUNDOS.find(([f]) => f === criaturaCena)[2]; nota.textContent = MODOS.find(([m]) => m === modoMapa)[2];
  };
  const notaVoz = h('p', { class: 'dica', hidden: true }, 'A narração e as falas baixam mais 18 GB na primeira vez.');
  const nota = h('p', { class: 'dica' }), modos = h('div', { class: 'campo' }, h('fieldset', { class: 'escolha' }, h('legend', {}, 'Como fazer os mapas'), MODOS.map(([m, nome]) => h('label', {}, h('input', { type: 'radio', name: 'modoMapa', value: m, checked: m === modoMapa, onchange: () => { modoMapa = m; pintar(); } }), h('span', {}, nome)))), nota);
  const notaF = h('p', { class: 'dica' }), fundos = h('div', { class: 'campo' }, h('fieldset', { class: 'escolha' }, h('legend', {}, 'Fundo das ameaças'), FUNDOS.map(([f, nome]) => h('label', {}, h('input', { type: 'radio', name: 'fundoAmeaca', value: f ? 'com' : 'sem', checked: f === criaturaCena, onchange: () => { criaturaCena = f; pintar(); } }), h('span', {}, nome)))), notaF);
  const q = h('select', { id: 'pQual', onchange: (e) => (qualidade = e.target.value) }, h('option', { value: 'rapida' }, 'Rápida'), h('option', { value: 'caprichada' }, 'Caprichada, demora umas 14 vezes mais')); q.value = qualidade;
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'pTit' }, 'Criar tudo com IA'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')), h('div', { class: 'corpo' }, h('p', {}, 'As ameaças do livro continuam com a arte do RPG. Cada parte entra na missão assim que fica pronta, e você pode cancelar e continuar depois.'), lista, notaVoz, h('label', { class: 'marcar' }, h('input', { type: 'checkbox', checked: refazer, onchange: (e) => { refazer = e.target.checked; pintar(); } }), h('span', {}, 'Refazer também o que já está pronto')), fundos, modos, h('div', { class: 'campo' }, h('label', { for: 'pQual' }, 'Qualidade das artes'), q), motor.demo && h('p', { class: 'dica' }, 'Nesta prévia, você vê só o andamento: as artes e as músicas da missão não mudam.'), h('div', { class: 'linha' }, bt)));
  pintar(); if (!dlg.open) dlg.showModal();
  if (!motor.demo) motor.estado().then((s) => { const x = quer.voz; conferirVoz(s); notaVoz.hidden = s.voz !== false; if (x !== quer.voz) pintar(); }, () => {});
}

export async function produzir(M, ctx, motor) {
  if (rodando) return;
  if (!motor.demo && !conferirVoz(await motor.estado()).instalado) { avisar('Instale a IA primeiro.'); return ctx.irAba('criar'); }
  const lista = planejar(M, quer, refazer, ctx.imagem, modoMapa === 'livre', criaturaCena); if (!lista.length) return avisar('Esta missão já está completa.');
  let parar = false, apagada = false, feitos = 0, uso = ''; const t0 = Date.now(), total = lista.length, parou = () => parar;
  const tx = h('p', { role: 'status' }), bar = h('progress', { max: 1, value: 0, 'aria-label': 'Andamento da missão' }), bp = h('button', { type: 'button', onclick: () => cancelar() }, 'Cancelar');
  const cancelar = (some) => { apagada ||= !!some; parar = true; bp.disabled = true; bp.textContent = 'Cancelando'; tx.textContent = 'Cancelando'; mostrarMini(); };
  const e = h('section', { class: 'producao andando' }, h('div', {}, h('h2', {}, `Criando ${M.titulo}`), tx, bar), bp); rodando = { M, e, cancelar }; const vigia = setInterval(mostrarMini, 400);
  const mostra = (x, v = 0) => { if (parar) return; bar.value = (feitos + v) / total; tx.textContent = `${Math.min(feitos + 1, total)} de ${total}: ${x}${feitos > 1 ? `. ${tempo(((Date.now() - t0) / 1000 / feitos) * (total - feitos))[0].toUpperCase()}${tempo(((Date.now() - t0) / 1000 / feitos) * (total - feitos)).slice(1)}` : ''}${uso ? `. ${uso}` : ''}`.replace('..', '.'); };
  const NOME = { npc: 'corpo inteiro de', busto: 'rosto de', criatura: 'criatura', fundo: 'cena', mapa: 'mapa de', momento: 'personagens em', token: 'recorte de', musica: 'música', voz: '' }, diz = (x) => (x ? `${NOME[x.parte]} ${x.nome}`.trim() : 'terminando');
  mostra(diz(lista[0])); ctx.remontar(M);
  let erro = '';
  try {
    if (motor.demo) for (const x of lista) { if (parar) break; mostra(diz(x), 0.5); await dorme(260); feitos++; }
    else {
      const artes = lista.filter((x) => x.tipo), treinos = await motor.treinos(), treino = (t) => treinos.find((x) => x.tipo === ({ momento: 'fundo', busto: 'npc' }[t] || t) && treinoServe(x, M.sis))?.id || '';
      if (M.sis !== 'assim') await carregarFolha(ctx, M.elemento);
      const plantas = new Map(); for (const x of artes) if (x.planta) plantas.set(x.planta, await ctx.plantaDe(M, M.cenas.find((c) => c.id === x.planta)));
      if (artes.length) await motor.gerarLote({ qualidade, lote: artes.map((x) => { const tr = treino(x.tipo), e = estiloDe(x.tipo, M.sis, tr, M.elemento); return { sis: M.sis, chave: x.chave, tipo: x.tipo, texto: x.texto, elemento: x.elemento ?? M.elemento, treino: tr, estilo: e.texto, ...(x.cenario === undefined ? {} : { cenario: x.cenario }), exemplos: e.fotos.length, referencias: [...(x.planta ? [plantas.get(x.planta)] : (x.rostos || []).map((r) => { if (r.de) return r; const i = ctx.imagem(r.foto); return (x.tipo !== 'busto' && i.busto) || i.b; })), ...e.fotos] }; }) },
        (t) => mostra(feitos || /Desenhando/.test(t) ? diz(artes[feitos]) : t[0].toLowerCase() + t.slice(1)), parou, async (chave, blob) => { if (apagada) return; const x = artes.find((a) => a.chave === chave); feitos++; if (artes[feitos]) mostra(diz(artes[feitos])); motor.estado().then((s) => { uso = textoUso(s.uso); }, () => {}); await ctx.entrou(M, chave, x.nome, blob, !!x.planta, x.cenario !== undefined); });
      const cortes = lista.filter((x) => x.parte === 'token');
      if (cortes.length && !parar) { const l = cortes.map((x) => ctx.imagem([...gente(M), ...M.ameacas, ...(M.itens || [])].find((p) => 'token:' + p.id === x.chave)?.foto)).filter((i) => i && (!i.alfa || i.bruto)); mostra(diz(cortes[0])); if (l.length && await recortarImagens(l, ctx, motor, (t) => mostra(t[0].toLowerCase() + t.slice(1)), parou)) ctx.recortadas(M, cortes.map((x) => x.chave.slice(6))); if (!parar) feitos += cortes.length; }
      for (const x of lista.filter((y) => y.parte === 'musica')) { if (parar) break; if (await ctx.comporTrilha(M, M.trilha.find((t) => 't:' + t.id === x.chave), (t, v) => mostra(diz(x), v), parou)) feitos++; }
      const falas = lista.filter((y) => y.parte === 'voz').map((y) => y.q);
      if (falas.length && !parar) { mostra(falas[0].nome); await gravarFalas(falas, ctx, motor, (t) => mostra(/Gravando/.test(t) ? lista[Math.min(feitos, total - 1)].nome : t[0].toLowerCase() + t.slice(1)), parou, () => feitos++); }
    }
  } catch (x) { erro = x?.message || 'A criação parou com um erro.'; }
  clearInterval(vigia); rodando = null; mostrarMini(); if (apagada) return; ctx.remontar(M);
  if (parar) avisar(`Cancelado. ${feitos} de ${total} ficaram prontos e estão na missão.`); else if (erro) avisar(`${erro} O que ficou pronto está guardado.`); else avisar(motor.demo ? 'É assim que a missão é criada. No PC, as artes e as músicas entram uma a uma.' : planejar(M, Object.fromEntries(PARTES.map(([p]) => [p, true])), false, ctx.imagem).length ? `Pronto: ${total} ${total === 1 ? 'item entrou' : 'itens entraram'} na missão.` : 'Missão completa: artes, tokens e músicas prontos.');
}
