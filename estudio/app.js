// Tela do Studio. As missões são só texto e sementes (cabem no localStorage); artes, música e sons são refeitos na hora.
import { criarMissao, missaoTexto, lerCampanha, NIVEIS } from './missao.js';
import { linhasJornada } from './jornada.js';
import { SISTEMAS, sistema, trocarSistema, aoTrocarSistema, nomeSistema, seletorSistema, ehOrdem, valido } from './sistema.js';
import { elementoAtual, atualizarMissao } from './lexico.js';
import { elementosDe, semElemento, ehComum, rotuloEl, SOBRE, uniao } from './elementos.js';
import { textoTeste, linhasFichaA, custo, CATALOGO, LUGARES_A, TEMAS_A } from './assim.js';
import { pintarCena, pintarRetrato, pintarPista, pintarAmeaca, pintarFoto, corDe } from './arte.js';
import { pintarMapa, pintarFotoMapa } from './mapa.js';
import { wav } from './som.js';
import { campanha } from './exportar.js';
import { lerIdeias, juntar, indexar, buscar, TIPOS } from './banco.js';
import { CLASSES, nomeDeArquivo, vestir, novoItem } from './imagens.js';
import { zip } from './zip.js';
import { hash } from './sorte.js';
import { ligarEstilos, abrirEstilo, meusEstilos, juntarEstilos } from './estilos.js';
import { abrirToken, tokenDe, fichaDe, baixarForma, justa, zipDe, tokensDaMissao } from './tokens.js';
import { faixaProducao, produzir, cancelarProducao } from './producao.js';
import { apresentar } from './apresentar.js';
import { abrirVoz, botaoOuvir, narrador, calar, temFala } from './vozes.js';
import { faixaCampanha, blocoSessao, campanhaInteira, juntarCampanhas } from './campanha.js';
import { abrirAmeaca, levarFicha } from './ameacas.js';
import { gente } from './ordem2.js';
import { pacote } from './ordem2-mesa.js';
import { pacoteO1 } from './missao-pronta.js';
import { pacoteA } from './assim-pronta.js';
import { fichaTela, pistaMudou, secaoInvestigacao, secaoCacada, secaoAgentes } from './ordem2-tela.js';
import { abrirItem, rotuloItem, quaisDe } from './itens.js';
import { pintarDoc, abrirDoc, escrever, docTexto } from './documentos.js';
import { abrirAmbiente, abrir as ambienteDe, resumo as resumoAmb, temPlanta } from './ambiente.js';
import { $, h, svg, IC, avisar, limpo, baixar } from './tela.js';
import { abaMusicas, opMusica, comporIA } from './aba-musicas.js';
import { ligarTemas } from './aba-temas.js';
import { abaCriar, abaTreinar, motor } from './aba-ia.js';
import { abaAnimar } from './aba-animar.js';
import { ligarVisual, cabeca, tingir, criatura, cor } from './visual.js';

const D = JSON.parse(document.getElementById('dados').textContent);
ligarVisual(D);
// ------------------------------------------------------------ guardar
const CH = 'rpgzitos-estudio';
const ler = () => { try { const l = JSON.parse(localStorage.getItem(CH) || '[]'); return Array.isArray(l) ? l.map(atualizarMissao) : []; } catch { return []; } };
let guardadas = ler(), M = null, camp = null;
const gravar = () => { try { localStorage.setItem(CH, JSON.stringify(guardadas.slice(0, 40))); } catch { avisar('Não deu para guardar a missão neste navegador. Baixe os arquivos antes de fechar.'); } };
// as missões de uma campanha ficam juntas e em ordem, na posição da mais recente
const juntas = (l) => { const vi = new Set(); return l.flatMap((m) => { if (!m.saga) return [m]; if (vi.has(m.saga.id)) return []; vi.add(m.saga.id); return l.filter((x) => x.saga?.id === m.saga.id).sort((a, b) => a.saga.cap - b.saga.cap); }); };
const salvar = () => { if (!M) return; guardadas = juntas([M, ...guardadas.filter((x) => x.id !== M.id)]); gravar(); listar(); };
function listar() {
  $('#salvas').replaceChildren(...(guardadas.length ? [h('h2', {}, 'Missões guardadas'), ...guardadas.map((m) => h('div', m.saga ? { class: 'cap' } : {}, h('button', { class: 'ir', 'aria-current': String(m.id === M?.id), onclick: () => abrir(m) }, m.saga && h('small', {}, `Campanha, missão ${m.saga.cap}`), m.titulo), h('button', { class: 'texto', 'aria-label': `Apagar ${m.titulo}`, onclick: () => { const i = guardadas.indexOf(m); guardadas.splice(i, 1); gravar(); cancelarProducao(m); if (M?.id === m.id) { M = null; vazio(); } listar(); avisar('Missão apagada.', ['Desfazer', () => { guardadas.splice(i, 0, m); gravar(); listar(); }]); } }, 'Apagar')))] : []));
}

// ------------------------------------------------------------ artes
const figs = new Map();
// 'foto:' + id: imagem do grupo já sem fundo (a que tem fundo não serve para entrar numa cena)
const figura = (c) => { if (c.startsWith('foto:')) { const i = imagem(c.slice(5)); return i && (i.rec || i.alfa) ? createImageBitmap(i.rec || i.b).catch(() => null) : Promise.resolve(null); } if (!D.img[c]) return Promise.resolve(null); if (!figs.has(c)) figs.set(c, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = D.img[c]; })); return figs.get(c); };
let imagens = []; // as do grupo, guardadas no IndexedDB
let artes = new Map(); // chave -> Promise<Blob>
const base = () => ({ elemento: M.elemento, sis: M.sis, lugar: M.lugar.id });
const foto = async (id) => { const i = id && imagens.find((x) => x.id === id); if (!i) return null; try { const b = (i.c === 'item' && i.rec) || i.b; return { im: await createImageBitmap(b), alfa: i.alfa || b !== i.b }; } catch { return null; } };
const PINTA = {
  momento: async (id) => pintarCena({ ...base(), foto: (await foto(M.cenas.find((x) => x.id === id).momento)).im, limpo: true }, figura),
  token: async (id) => tokenDe({ pessoa: gente(M).find((x) => x.id === id) }, base(), CTX),
  capa: async () => { const c = M.cenas.at(-1), a = M.ameacas[0]; return pintarCena({ ...base(), foto: (await foto(c.foto))?.im, tipo: c.arte.tipo, s: M.capa || hash(M.id), hora: 'noite', local: c.n, ameacas: [a], qtd: 1, vultos: 3, capa: true, simbolo: true }, figura); },
  fundo: async (id) => { const c = M.cenas.find((x) => x.id === id); return pintarCena({ ...base(), foto: (await foto(c.foto))?.im, limpo: true, tipo: c.arte.tipo, s: c.arte.s, hora: c.hora, local: c.n }, figura); },
  item: async (id) => {
    const i = M.itens.find((x) => x.id === id), f = await foto(i.foto), b = { ...base(), elemento: i.el || M.elemento }; if (f) return pintarFoto(f, b, figura, true);
    // sem arte ainda: o símbolo do elemento no item paranormal, uma ficha de papel no normal, e o nome
    const s = i.el && M.sis !== 'd2t' && await figura(`simbolo:${i.el}`), c = await pintarFoto({ im: s || await figura('rpg-op/tex/paper.jpg'), alfa: true }, b, figura, true), g = c.getContext('2d'); await document.fonts?.load("600 64px 'Grenze'").catch(() => {});
    let t = 64; do g.font = `600 ${t}px 'Grenze', serif`; while (g.measureText(i.n).width > c.width - 100 && (t -= 4) > 24);
    g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = s ? 16 : 0; g.fillStyle = s ? '#f2ede4' : '#2a211b'; g.fillText(i.n, c.width / 2, s ? c.height - 70 : c.height / 2, c.width - 80); return c;
  },
  cena: async (id) => { const c = M.cenas.find((x) => x.id === id); return pintarCena({ ...base(), foto: (await foto(c.foto))?.im, tipo: c.arte.tipo, s: c.arte.s, hora: c.hora, local: c.n, ameacas: c.ameacas.map((a) => M.ameacas.find((x) => x.id === a)).filter(Boolean), qtd: c.qtd, simbolo: ['revelacao', 'confronto'].includes(c.ato) }, figura); },
  mapa: async (id) => { const c = M.cenas.find((x) => x.id === id), f = await foto(c.fotoMapa); return f ? pintarFotoMapa(f.im) : desenharMapa(c, M, ehOrdem(M.sis) && c.ato === 'confronto' ? await figura(`simbolo:${M.elemento}`) : null); },
  rosto: async (id) => { const p = gente(M).find((x) => x.id === id), c = await fichaDe({ pessoa: p }, base(), CTX); if (c) { c.furada = true; return c; } const f = await foto(p.foto); return f ? pintarFoto(f, base(), figura) : pintarRetrato(p, base(), figura); },
  ameaca: async (id) => { const a = M.ameacas.find((x) => x.id === id), i = imagem(a.foto); return i && !i.rec && !i.alfa ? pintarFoto(await foto(a.foto), base(), figura) : pintarAmeaca(a, base(), figura); },
  pista: (id) => papel(M.pistas.find((x) => x.id === id)),
};
const desenharMapa = (c, m = M, simbolo = null) => pintarMapa({ elemento: m.elemento, lugar: m.lugar.id, tipo: c.mapa.tipo, s: c.mapa.s, simbolo });
// casas que o desenho do mapa ocupa, para virar parede e objeto na mesa
const ocupadas = new Map(), ocupa = (c, m = M) => { if (!temPlanta(c)) return null; const k = c.mapa.tipo + c.mapa.s; if (!ocupadas.has(k)) ocupadas.set(k, desenharMapa(c, m).ocupa); return ocupadas.get(k); };
// a pista vira documento; o símbolo de ritual continua sendo o desenho
const papel = async (k) => (k.doc ? pintarDoc(k, { ...base(), cidade: M.lugar.cidade }, figura, k.doc.tipo === 'jornal' ? await PINTA.fundo(k.cena) : null) : pintarPista(k, base(), figura));
let fila = Promise.resolve();
function arte(ch) {
  if (!artes.has(ch)) {
    const dono = M, [t, id] = ch.split(/:(.*)/s);
    // uma por vez, com respiro: a tela continua respondendo
    const p = fila.then(() => new Promise((ok) => setTimeout(ok))).then(async () => { if (M !== dono) return null; const c = await PINTA[t](id); return new Promise((ok) => c.toBlob(ok, c.furada ? 'image/png' : 'image/jpeg', 0.9)); }); // o hexágono da ficha tem transparência
    fila = p.catch(() => {});
    artes.set(ch, p);
  }
  return artes.get(ch);
}
let urls = [], naTela = new Map();
function quadro(ch, cls, alt, nome, outra, minha, ...mais) {
  const img = h('img', { alt }), f = h('figure', { class: cls }, img);
  const por = () => arte(ch).then((b) => { if (!b || !f.isConnected) return; const u = URL.createObjectURL(b); urls.push(u); img.src = u; f.classList.toggle('furada', b.type === 'image/png'); }).catch(() => avisar('Uma das artes não pôde ser desenhada. Tente “Outra versão”.'));
  naTela.set(ch, por);
  if (minha) minha.pintar = () => { artes.delete(ch); por(); };
  f.append(h('div', { class: 'f' }, minha && h('button', { type: 'button', onclick: () => verImagens(minha.c, { atual: minha.o[minha.k || 'foto'], pegar: (id) => { if (id) minha.o[minha.k || 'foto'] = id; else delete minha.o[minha.k || 'foto']; minha.mudou?.(); salvar(); minha.pintar(); } }) }, 'Trocar'), outra && h('button', { type: 'button', onclick: () => { outra(); artes.delete(ch); salvar(); por(); } }, 'Outra versão'), ...mais, h('button', { type: 'button', onclick: async () => { const b = await arte(ch); if (b) baixar(`${limpo(nome)}.${b.type === 'image/png' ? 'png' : 'jpg'}`, b); } }, 'Baixar')));
  setTimeout(por);
  return f;
}

// ------------------------------------------------------------ som
const oficina = new Worker(URL.createObjectURL(new Blob([$('#oficina').textContent], { type: 'text/javascript' })));
const espera = new Map(), prontos = new Map();
let nPed = 0, ctx, mestre = {}, tocando = new Map();
oficina.onmessage = ({ data }) => { const e = espera.get(data.id); espera.delete(data.id); data.err ? e[1](new Error(data.err)) : e[0](data.a); };
// guarda só os últimos: cada música ocupa uns 13 MB
const daIA = async (id) => { const a = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await (await idb('readonly', (s) => s.get(id))).arrayBuffer()); return { e: a.getChannelData(0), d: a.getChannelData(1), taxa: a.sampleRate }; };
const compor = (tipo, op) => { if (op.som?.e) return Promise.resolve(op.som); if (op.arquivo) return daIA(op.arquivo); const ch = tipo + JSON.stringify(op); if (!prontos.has(ch)) { const p = new Promise((ok, no) => { espera.set(++nPed, [ok, no]); oficina.postMessage({ id: nPed, tipo, op }); }); p.catch(() => prontos.delete(ch)); prontos.set(ch, p); if (prontos.size > 24) prontos.delete(prontos.keys().next().value); } return prontos.get(ch); };
const pedidoTrilha = (t, m = M) => ['musica', t.arquivo ? { arquivo: t.arquivo } : opMusica({ humor: t.humor, elemento: m.elemento, s: t.s })];
const guardarMusica = async (blob) => { const id = 'mus:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await idb('readwrite', (s) => s.put(blob, id)); return id; }, apagarMusica = (id) => idb('readwrite', (s) => s.delete(id)).catch(() => {});
async function comporTrilha(dona, t, passo, parou) {
  const f = await comporIA({ elemento: dona.elemento, clima: t.humor, sis: dona.sis }, passo, parou); if (!f) return false;
  const velha = t.arquivo; t.arquivo = await guardarMusica(f); if (velha) apagarMusica(velha);
  gravar(); return true;
}
async function trilhaIA(t, b) {
  if (b.cancelar) return b.cancelar();
  const dona = M; let parou = false; b.cancelar = () => { parou = true; b.textContent = 'Cancelando'; };
  try {
    if (!(await comporTrilha(dona, t, (x, v) => { if (!parou) b.textContent = `Cancelar (${Math.round(v * 100)}%)`; b.title = x; }, () => parou || !guardadas.some((m) => m.id === dona.id)))) return;
    if (M === dona) { parar('t:' + t.id); tocar('t:' + t.id, 'musica', t.n, pedidoTrilha(t), true); }
  } catch (e) { avisar(e?.message || 'Não deu para compor. Tente de novo.'); } finally { delete b.cancelar; b.textContent = 'Compor com IA'; b.title = ''; }
}
function audio() {
  if (!ctx) { ctx = new AudioContext(); mestre.musica = ctx.createGain(); mestre.musica.gain.value = 0.7; mestre.musica.connect(ctx.destination); }
  ctx.resume();
  return ctx;
}
function parar(ch, t = 0.6) { const n = tocando.get(ch); if (!n) return; tocando.delete(ch); if (n.src) { n.g.gain.setTargetAtTime(0, ctx.currentTime, t / 3); n.src.stop(ctx.currentTime + t); } pintarBotoes(); }
async function tocar(ch, grupo, nome, pedido, repete) {
  if (tocando.has(ch)) return parar(ch);
  audio();
  if (grupo === 'musica') for (const [k, n] of [...tocando]) if (n.grupo === 'musica') parar(k, 1.2);
  const n = { grupo, nome }; tocando.set(ch, n); pintarBotoes();
  try {
    const a = await compor(...pedido);
    if (tocando.get(ch) !== n) return;
    const b = ctx.createBuffer(2, a.e.length, a.taxa); b.copyToChannel(a.e, 0); b.copyToChannel(a.d, 1);
    n.src = ctx.createBufferSource(); n.src.buffer = b; n.src.loop = repete; n.g = ctx.createGain(); n.g.gain.value = repete ? 0 : 1; if (repete) n.g.gain.setTargetAtTime(1, ctx.currentTime, 0.25);
    n.src.connect(n.g).connect(mestre[grupo]); n.src.onended = () => { if (tocando.get(ch) === n) { tocando.delete(ch); pintarBotoes(); } }; n.src.start(); pintarBotoes();
  } catch { if (tocando.get(ch) === n) tocando.delete(ch); pintarBotoes(); avisar('Não deu para compor esse som. Tente de novo.'); }
}
const pararTudo = () => { calar(); for (const k of [...tocando.keys()]) parar(k); };
function botaoSom(ch, grupo, nome, pedido, repete, so) {
  return h('button', { type: 'button', class: 'som', 'data-som': ch, 'data-nome': nome, 'aria-label': so ? `Tocar ${nome}` : null, onclick: () => tocar(ch, grupo, nome, pedido(), repete) }, svg(IC.toca), so ? null : nome);
}
function pintarBotoes() {
  for (const b of document.querySelectorAll('[data-som]')) { const n = tocando.get(b.dataset.som); b.setAttribute('aria-pressed', String(!!n)); b.classList.toggle('carrega', !!n && !n.src); b.querySelector('path').setAttribute('d', !n ? IC.toca : n.src ? IC.para : IC.roda); }
  const t = $('#tocador'), l = [...tocando.values()]; t.hidden = !l.length; if (!l.length) return;
  const vol = (g, rot) => { const x = l.filter((n) => n.grupo === g); return x.length ? h('label', {}, h('span', {}, x.map((n) => n.nome + (n.src ? '' : ' (compondo)')).join(', ')), h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: mestre[g].gain.value, 'aria-label': rot, oninput: (e) => mestre[g].gain.setTargetAtTime(+e.target.value, ctx.currentTime, 0.03) })) : null; };
  if (!t.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') t.replaceChildren(...[vol('musica', 'Volume da música'), h('button', { type: 'button', onclick: pararTudo }, 'Parar tudo')].filter(Boolean));
}

// ------------------------------------------------------------ missão na tela
const texto = (tag, cls, obj, campo, mudou) => h(tag, { class: cls, contenteditable: 'plaintext-only', spellcheck: 'false', role: 'textbox', 'aria-label': 'Editar texto', onkeydown: (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); } }, onblur: (e) => { const v = e.target.textContent.trim(), antes = obj[campo]; if (!v) return void (e.target.textContent = antes); if (v === antes) return; obj[campo] = v; mudou?.(antes, v); salvar(); } }, obj[campo]);
// trocar o nome de alguém troca em todos os textos da missão
function renomear(antes, novo) { const troca = (o) => { for (const k of Object.keys(o)) { if (k === 'op' || k === 'ideia') continue; if (typeof o[k] === 'string') o[k] = o[k].split(antes).join(novo); else if (o[k] && typeof o[k] === 'object') troca(o[k]); } }; troca(M); const y = scrollY; for (const k of [...artes.keys()]) if (k.startsWith('pista:')) artes.delete(k); mostrar(); scrollTo({ top: y, behavior: 'instant' }); }
const novaSemente = () => Math.floor(Math.random() * 4e9);

function mostrar() {
  urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; naTela = new Map();
  document.body.style.setProperty('--el', corDe(M.elemento)); $('#aba-missao').classList.add('aberta');
  const nome = (id) => M.pessoas.find((p) => p.id === id)?.n || M.ameacas.find((a) => a.id === id)?.n;
  const info = (t, k) => h('div', {}, h('h3', {}, t), texto('p', '', M, k));
  const retrato = (p) => [quadro('rosto:' + p.id, 'r45', `Retrato de ${p.n}`, p.n, () => { p.arte = novaSemente(); delete p.foto; delete p.tk; }, { c: 'npc', o: p, mudou: () => delete p.tk }), h('div', { class: 'linha acaoF' }, h('button', { type: 'button', onclick: () => abrirToken({ pessoa: p }, base(), CTX, motor, () => { for (const x of ['token:', 'rosto:']) artes.delete(x + p.id); naTela.get('rosto:' + p.id)?.(); salvar(); }) }, 'Token'), h('button', { type: 'button', onclick: () => abrirVoz(M, p, CTX, motor) }, 'Voz'), h('button', { type: 'button', onclick: () => artesDe(p) }, imagem(p.foto) ? 'Nova arte, mesmo rosto' : 'Criar arte'), recortada(p.foto) && formas({ pessoa: p }, base))];
  const o2 = M.o2 && { texto, salvar, remontar, renomear, retrato };
  $('#palco').replaceChildren(
    h('section', { class: 'capa' }, (() => { const i = h('img', { alt: '' }); const por = () => arte('capa').then((b) => { if (b && i.isConnected) { const u = URL.createObjectURL(b); urls.push(u); i.src = u; } }).catch(() => {}); naTela.set('capa', por); por(); return i; })(), h('div', {}, texto('h1', '', M, 'titulo'), texto('p', '', M, 'resumo'))),
    h('div', { class: 'acoes' }, h('nav', { 'aria-label': 'Partes da missão', class: M.o2 ? 'duas' : null }, [['cenas', 'Cenas'], ...(M.o2 ? [['investigacao', 'Investigação'], ['cacada', 'Caçada'], ['agentes', 'Agentes']] : []), ...(M.jornada ? [['jornada', 'Jornada']] : []), ['pessoas', 'Personagens'], ['ameacas', 'Ameaças'], ['itens', 'Itens'], ['pistas', 'Pistas'], ['trilha', 'Trilha'], ['sessao', 'Sessão']].map(([i, n]) => h('a', { href: '#' + i }, n))),
      h('button', { type: 'button', onclick: () => gerar({ ...M.op, uma: true }) }, 'Sortear outra'), h('button', { type: 'button', onclick: tudoZip }, 'Baixar tudo'), h('button', { type: 'button', onclick: () => apresentar(M, CTX) }, 'Apresentar'), ['op', 'assim'].includes(M.sis) && h('button', { type: 'button', onclick: levarPronta }, 'Missão pronta'), h('button', { type: 'button', class: 'primary', onclick: levar }, 'Levar para a mesa')),
    faixaCampanha(M, SAGA) || '', faixaProducao(M, CTX, motor),
    h('section', { class: 'bloco' }, h('h2', {}, 'Só para o Mestre'), h('div', { class: 'segredo' }, info('O que está acontecendo', 'verdade'), info('Como o grupo entra', 'gancho'), info('Se demorarem', 'prazo'), info('Reviravolta', 'virada'), M.regra && info(`Como ${ehComum(M.elemento) ? 'o caso' : M.sis === 'assim' ? 'a mutação' : M.elNome} muda o confronto`, 'regra'), M.fim && info('Se o grupo vencer', 'fim'), M.ruim && info('Se o grupo falhar', 'ruim'))),
    h('section', { class: 'bloco', id: 'cenas' }, h('h2', {}, 'Cenas'), M.cenas.map((c, i) => h('article', { class: 'cena' },
      h('div', { class: 'lado2' }, quadro('cena:' + c.id, 'r169', `Arte da cena ${c.n}`, `Cena ${i + 1} ${c.n}`, () => (c.arte.s = novaSemente()), { c: 'fundo', o: c, mudou: () => { artes.delete('fundo:' + c.id); artes.delete('capa'); } }), c.momento && imagem(c.momento) && quadro('momento:' + c.id, 'r169', `Personagens em ${c.n}`, `Personagens ${i + 1} ${c.n}`, null, { c: 'momento', k: 'momento', o: c, mudou: () => c.momento || setTimeout(remontar) }), mapaDe(c, i)),
      h('div', {}, h('h3', {}, `${i + 1}. `, texto('span', '', c, 'n')), h('p', { class: 'quando' }, `${c.atoNome}, ${c.hora}. ${M.elNome}.`), texto('p', 'leitura', c, 'leitura'), h('div', { class: 'linha acaoF' }, botaoOuvir(narrador(M), () => ({ ...c.narra, x: c.leitura }), CTX, 'Narrar'), h('button', { type: 'button', onclick: () => abrirVoz(M, null, CTX, motor) }, 'Voz do narrador')), h('h4', {}, 'Para o Mestre'), texto('p', 'mestre', c, 'mestre'),
        c.banco?.length ? [h('h4', {}, 'Das suas ideias'), h('div', { class: 'suas' }, c.banco.map((b) => h('p', {}, b.n && h('b', {}, b.n + '. '), b.x)))] : null,
        h('h4', {}, 'Testes'), h('p', { class: 'mestre' }, c.testes.map((t) => textoTeste(t, M.sis)).join(', ')), (c.pessoas.length || c.ameacas.length) ? [h('h4', {}, 'Quem está aqui'), h('p', { class: 'gente' }, [...c.pessoas.map(nome), ...c.ameacas.map((a) => (c.qtd > 1 ? `${c.qtd}x ` : '') + nome(a))].map((x) => h('span', {}, x)))] : null,
        h('p', { class: 'mestre' }, h('label', { class: 'mesa' }, 'Na mesa, a cena abre com', (() => { const s = h('select', { id: 'tela-' + c.id, onchange: (e) => { c.tela = e.target.value; salvar(); } }, h('option', { value: 'mapa' }, 'o mapa visto de cima'), h('option', { value: 'arte' }, 'a cena vista de frente')); s.value = c.tela || 'mapa'; return s; })())))))),
    ...(o2 ? [secaoInvestigacao(M, o2), secaoCacada(M, o2), secaoAgentes(M, o2)] : []),
    M.jornada && h('section', { class: 'bloco', id: 'jornada' }, h('div', { class: 'tituloB' }, h('h2', {}, 'Jornada e confrontos')), h('ul', { class: 'lista' }, linhasJornada(M.jornada).map((l) => h('li', {}, l))), M.entendeu?.length ? h('p', { class: 'dica' }, `O que o Studio entendeu do seu texto: ${M.entendeu.join('; ')}.`) : null, M.adaptacao?.estrangeiro ? h('div', {}, h('h3', {}, 'Adaptação para o Assimilação'), h('ul', { class: 'lista' }, [...M.adaptacao.notas, ...M.adaptacao.testes.map(([de, para]) => `Teste de ${de}: ${para}.`)].map((l) => h('li', {}, l)))) : null),
    h('section', { class: 'bloco', id: 'pessoas' }, h('div', { class: 'tituloB' }, h('h2', {}, 'Personagens'), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: baixarTokens }, 'Baixar todos os tokens'), M.pessoas.some((p) => recortada(p.foto)) && h('button', { type: 'button', onclick: baixarFichas }, 'Baixar todas as fichas'))), h('div', { class: 'grade' }, M.pessoas.map((p) => h('article', { class: 'ficha' }, retrato(p), texto('h3', '', p, 'n', renomear), h('p', { class: 'papel' }, `${p.rotulo}, ${p.oficio}. ${p.origem}.`), h('p', {}, `Tem ${p.aparencia}. ${p.jeito[0].toUpperCase() + p.jeito.slice(1)}.`), texto('p', 'seg', p, 'segredo'), p.nota && h('p', { class: 'suas' }, p.nota))))),
    h('section', { class: 'bloco', id: 'ameacas' }, h('div', { class: 'tituloB' }, h('h2', {}, 'Ameaças'), valido(M.sis) === M.sis && h('button', { type: 'button', onclick: () => abrirAmeaca(CRIA) }, 'Criar ameaça sua')), h('div', { class: 'grade' }, M.ameacas.map((a) => h('article', { class: 'ficha' }, quadro('ameaca:' + a.id, 'r45', `Imagem de ${a.n}`, a.n, null, a.ficha && { c: 'criatura', o: a, mudou: () => arteDaAmeaca(a) }), h('div', { class: 'linha acaoF' }, h('button', { type: 'button', onclick: () => abrirToken({ ameaca: a }, base(), CTX, motor, () => { artes.delete('ameaca:' + a.id); salvar(); }) }, 'Token'), a.ficha && [h('button', { type: 'button', onclick: () => { irAba('criar'); feitas.get('criar')?.ameaca(a); } }, 'Criar arte'), semFundoB(a), M.sis === 'op' && h('button', { type: 'button', onclick: () => levarFicha([a.ficha]) }, 'Levar ficha')]), h('h3', {}, a.n), h('p', { class: 'papel' }, `${a.papel}. ${a.porque}`), h('dl', {}, (a.o2 ? fichaTela(a) : a.ficha?.sis === 'assim' ? [...linhasFichaA(a.ficha), ['Saúde', a.pv], ['Fraqueza', a.vul], ...a.ficha.at.map((q) => [q.n, `${custo(q.c)}. ${q.x}`])] : [a.nd ? ['VD', a.nd] : null, ['PV', a.pv], ['Defesa', a.def], a.vul ? ['Fraqueza', a.vul] : null, ['Ataques', a.atk.join('; ') || 'nenhum'], a.hab.length ? ['Habilidades', a.hab.join(', ')] : null]).filter(Boolean).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, String(v))])), a.x && h('p', {}, a.x))))),
    h('section', { class: 'bloco', id: 'itens' }, h('div', { class: 'tituloB' }, h('h2', {}, 'Itens'), h('button', { type: 'button', onclick: () => abrirItem(CRIA_ITEM) }, 'Criar item')), h('div', { class: 'grade' }, (M.itens ||= []).map((i) => h('article', { class: 'ficha' }, quadro('item:' + i.id, 'r45', `Imagem de ${i.n}`, i.n, null, { c: 'item', o: i }), h('div', { class: 'linha acaoF' }, h('button', { type: 'button', onclick: () => abrirItem(CRIA_ITEM, i) }, 'Mudar'), h('button', { type: 'button', onclick: () => arteDoItem(i) }, 'Criar arte'), semFundoB(i)), texto('h3', '', i, 'n'), rotuloItem(i, M) && h('p', { class: 'papel' }, `${rotuloItem(i, M)}.`), texto('p', '', i, 'x'), h('button', { type: 'button', class: 'texto', onclick: () => { M.itens = M.itens.filter((x) => x !== i); salvar(); remontar(); } }, 'Tirar da missão')))),
      h('button', { type: 'button', onclick: () => verImagens('item', { pegar: (id) => { const im = imagens.find((x) => x.id === id); if (!im) return; const n = novoItem(im, banco?.ideias); M.itens = [...M.itens.filter((x) => x.id !== n.id), n]; salvar(); remontar(); } }) }, 'Adicionar item das suas imagens')),
    h('section', { class: 'bloco', id: 'pistas' }, h('h2', {}, 'Pistas para mostrar aos jogadores'), h('div', { class: 'grade' }, M.pistas.map((k) => h('article', { class: 'ficha' }, quadro('pista:' + k.id, 'rp', `Pista: ${k.n}`, 'Pista ' + k.n), h('div', { class: 'linha acaoF' }, h('button', { type: 'button', onclick: () => abrirDoc(k, M, papel, () => { artes.delete('pista:' + k.id); mostrarQuadro('pista:' + k.id); salvar(); }) }, k.doc ? 'Editar documento' : 'Virar documento')), h('h3', {}, k.n), h('p', { class: 'papel' }, `Em: ${M.cenas.find((c) => c.id === k.cena)?.n}`), texto('p', '', k, 'x', () => { pistaMudou(M, k); artes.delete('pista:' + k.id); mostrarQuadro('pista:' + k.id); }), k.mais && h('p', { class: 'papel' }, `${textoTeste(k.mais, M.sis)} revela: `, texto('span', '', k.mais, 'x', (antes, novo) => pistaMudou(M, k, antes, novo))))))),
    h('section', { class: 'bloco', id: 'trilha' }, h('h2', {}, 'Trilha'), M.trilha.map((t) => h('div', { class: 'faixa' }, botaoSom('t:' + t.id, 'musica', t.n, () => pedidoTrilha(t), true, true), h('div', {}, h('b', {}, t.n), h('p', {}, t.uso)), h('div', { class: 'f' }, h('button', { type: 'button', onclick: () => { parar('t:' + t.id); if (t.arquivo) { apagarMusica(t.arquivo); delete t.arquivo; } t.s = novaSemente(); salvar(); tocar('t:' + t.id, 'musica', t.n, pedidoTrilha(t), true); } }, 'Outra versão'), !motor.demo && h('button', { type: 'button', onclick: (e) => trilhaIA(t, e.currentTarget) }, 'Compor com IA'), h('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { baixar(`${limpo(M.titulo)} - ${limpo(t.n)}.wav`, new Blob([wav(await compor(...pedidoTrilha(t)))], { type: 'audio/wav' })); } catch { avisar('Não deu para compor essa música. Tente de novo.'); } b.disabled = false; } }, 'Baixar'))))),
    blocoSessao(M, SAGA),
  );
  pintarBotoes();
}
// o mapa e, embaixo dele, o que a mesa vai receber pronto
function mapaDe(c, i) {
  const [linha, por] = linhaAmb(c); por();
  return h('div', { class: 'mapaM' }, quadro('mapa:' + c.id, 'r32', `Mapa da cena ${c.n}`, `Mapa ${i + 1} ${c.n}`, () => { delete c.fotoMapa; delete c.amb; c.mapa.s = novaSemente(); por(); }, { c: 'mapa', k: 'fotoMapa', o: c, mudou: () => { delete c.amb; por(); } }), linha);
}
function linhaAmb(c) {
  const t = h('span', { class: 'dica' }), por = () => setTimeout(() => (t.textContent = `Na mesa: ${resumoAmb(ambienteDe(c, M.sis, ocupa(c)))}.`));
  return [h('div', { class: 'linha acaoF' }, h('button', { type: 'button', onclick: () => abrirAmbiente(c, M.sis, CTX, () => { por(); salvar(); }).catch(() => avisar('Não consegui abrir este mapa. Tente de novo.')) }, 'Paredes e luz'), t), por];
}
const arteDaAmeaca = (a) => { delete a.tk; if (a.foto) a.ficha.foto = a.foto; else delete a.ficha.foto; const q = (D.minhas || []).find((x) => x.n === a.n && x.sis === a.ficha.sis); if (q) { q.foto = a.foto; guardarMinhas(D.minhas); } for (const c of M.cenas) if (c.ameacas.includes(a.id)) artes.delete('cena:' + c.id); artes.delete('capa'); };
const guardarMinhas = async (l) => { D.minhas = l; try { await idb('readwrite', (s) => s.put(l, 'ameacas')); } catch { avisar('A ameaça vale só até fechar: este navegador não deixou guardar.'); } };
const arteDoItem = (i) => { irAba('criar'); feitas.get('criar')?.item(i); };
const guardarItens = async (l) => { D.meusItens = l; try { await idb('readwrite', (s) => s.put(l, 'itens')); } catch { avisar('O item vale só até fechar: este navegador não deixou guardar.'); } };
const CRIA_ITEM = { D, missao: () => M, meus: () => D.meusItens || [], guardar: guardarItens, arte: arteDoItem, entrou: (i, novo) => { artes.delete('item:' + i.id); salvar(); remontar(); avisar(novo ? `${i.n} entrou na missão.` : `${i.n} foi salvo.`); } };
const CRIA = { D, missao: () => M, minhas: () => D.minhas || [], guardar: guardarMinhas, entrou: (a) => { artes = new Map([...artes].filter(([k]) => !/^(capa|cena:|ameaca:|pista:)/.test(k))); salvar(); remontar(); avisar(`${a.n} entrou na missão.`); } };
const imagem = (id) => (id && imagens.find((x) => x.id === id)) || null;
const baixarTokens = ((f) => (...a) => comEspera(f)(...a))(async () => { await zipDe(M, 'tokens', base(), CTX); });
const baixarFichas = ((f) => (...a) => comEspera(f)(...a))(async () => { await zipDe(M, 'fichas', base(), CTX); });
const recortada = (id) => { const i = id && imagem(id); return !!i && !!(i.rec || i.alfa); };
const semFundoB = (o) => recortada(o.foto) && h('button', { type: 'button', onclick: async () => { const i = imagem(o.foto); await baixar(`${limpo(o.n)}.png`, await justa(i.rec || i.b)); } }, 'Baixar sem fundo');
// um botão para o corpo inteiro e outro para o hexágono da ficha
const formas = (q, b) => [['corpo', 'Baixar corpo'], ['ficha', 'Baixar ficha']].map(([f, n]) => h('button', { type: 'button', onclick: async (e) => { const bt = e.currentTarget; bt.disabled = true; try { await baixarForma(q, f, b(), CTX); } catch { avisar('Não consegui baixar essa imagem.'); } bt.disabled = false; } }, n));
function artesDe(p) { irAba('criar'); feitas.get('criar')?.pessoa(p); }
const remontar = () => { const y = scrollY; mostrar(); scrollTo({ top: y, behavior: 'instant' }); };
const mostrarQuadro = (ch) => arte(ch).then((b) => { const i = [...document.querySelectorAll('figure img')].find((x) => x.alt === `Pista: ${M.pistas.find((k) => 'pista:' + k.id === ch)?.n}`); if (b && i) { const u = URL.createObjectURL(b); urls.push(u); i.src = u; } });

function abrir(m) { pararTudo(); artes = new Map(); M = m; preencher(m.op); mostrar(); listar(); scrollTo({ top: 0, behavior: 'instant' }); if (innerWidth < 821) $('#palco').scrollIntoView(); }
// a seguinte entra no lugar das que vinham depois; as artes de quem volta são as mesmas
const SAGA = {
  D, banco: () => banco, todas: () => guardadas, abrir: (m) => abrir(m), salvar: () => gravar(), levarTudo: (e, l) => levarCampanha(e, l),
  entrar: (m, seguintes) => { const antigas = guardadas; guardadas = guardadas.filter((x) => !seguintes.includes(x)); seguintes.forEach(cancelarProducao); abrir(vestirNova(m)); guardarInventada(m); salvar(); if (seguintes.length) avisar(seguintes.length > 1 ? 'A nova missão entrou no lugar das seguintes.' : 'A próxima missão foi refeita.', ['Desfazer', () => { guardadas = antigas; gravar(); abrir(antigas.find((x) => x.id === m.antes.id)); }]); },
};
// imagens do grupo só para quem ainda não tem rosto nem arte
const vestirNova = (m) => { const q = m.pessoas.map((p) => p.foto); vestir(m, imagens, banco?.ideias); m.pessoas.forEach((p, i) => { if (q[i]) p.foto = q[i]; }); return m; };
const guardarInventada = (m) => { const f = m.op.criatura === 'nova' && m.ameacas.find((a) => a.papel === 'Ameaça principal')?.ficha; if (f && !(D.minhas || []).some((q) => q.n === f.n && q.sis === f.sis)) guardarMinhas([f, ...(D.minhas || [])].slice(0, 300)); };
function gerar(op) { const s = novaSemente().toString(36); const m = vestir(criarMissao(D, op, s, banco), imagens, banco?.ideias); m.id = 'm' + s; m.criada = Date.now(); guardarInventada(m); for (const k of m.pistas) if (!k.img) k.doc = escrever(m, k); const l = +$('#fMissoes').value; if (l > 1 && !op.uma) { const todas = campanhaInteira(D, m, l, s, banco); todas.slice(1).forEach((x) => { vestirNova(x); guardarInventada(x); x.criada = Date.now(); }); guardadas = [...todas.slice(1), ...guardadas]; } abrir(m); salvar(); }

// ------------------------------------------------------------ levar embora
const b64 = async (b) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
let ocupado = false;
const comEspera = (f) => async (e) => { if (ocupado) return; ocupado = true; const b = e.currentTarget, t = b.textContent, dono = M; b.disabled = true; try { await f((x) => (b.textContent = x), () => { if (M !== dono) throw new Error('troca'); }); } catch (x) { avisar(x.message === 'troca' ? 'Parei: você abriu outra missão.' : 'Não deu para montar o arquivo. Tente de novo.'); } b.disabled = false; b.textContent = t; ocupado = false; };
// o token vai quadrado: o RPGzitos corta em círculo e põe o próprio aro
const tokenMesa = async (q) => { const i = await tokenDe(q, base(), CTX, { cheio: true, estilo: 'redondo' }), c = h('canvas', { width: 256, height: 256 }); c.getContext('2d').drawImage(i, 0, 0, 256, 256); return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88)); };
async function artesDaMesa(confere) {
  const L = {}, por = (ch, blob) => { confere(); if (blob) L[ch] = blob; };
  for (const c of M.cenas) { const t = c.tela === 'arte' ? 'fundo:' : 'mapa:'; por(t + c.id, await arte(t + c.id)); por('cena:' + c.id, await arte('cena:' + c.id)); }
  for (const k of M.pistas) por('pista:' + k.id, await arte('pista:' + k.id));
  for (const i of M.itens || []) por('item:' + i.id, await arte('item:' + i.id));
  for (const p of M.pessoas) por('token:' + p.id, await tokenMesa({ pessoa: p }));
  // criatura com arte sua leva o token junto; no Ordem 2, a do livro também, porque o token já vai com a ficha
  for (const a of M.ameacas) if (M.o2 || imagem(a.foto)) por('token:' + a.id, await tokenMesa({ ameaca: a }));
  return L;
}
async function montarArquivo(diz, confere) {
  const L = await artesDaMesa(confere), img = {}; for (const [k, b] of Object.entries(L)) img[k] = { type: 'image/jpeg', data: await b64(b) };
  return campanha(M, img, (c) => ocupa(c));
}
// Ordem 2: vai como missão pronta, com roteiro, pontos de interesse, fichas, arsenal e o que a IA já fez de som
async function montarPacote(diz, confere) {
  const L = await artesDaMesa(confere), por = (ch, b) => { confere(); if (b) L[ch] = b; }, som = async (ch, id) => { try { por(ch, await CTX.lerSom(id)); } catch (e) { if (e.message === 'troca') throw e; /* o áudio sumiu: vai sem ele */ } };
  por('capa', await arte('capa')); por('ameaca:' + M.ameacas[0].id, await arte('ameaca:' + M.ameacas[0].id));
  for (const p of gente(M)) por('rosto:' + p.id, await arte('rosto:' + p.id));
  for (const p of M.agentes) if (recortada(p.foto)) { const c = await tokenDe({ pessoa: p }, base(), CTX, { estilo: 'recorte', z: 1, x: 0, y: 0 }); por('corpo:' + p.id, await new Promise((ok) => c.toBlob(ok, 'image/png'))); }
  for (const c of M.cenas) { if (imagem(c.momento)) por('momento:' + c.id, await arte('momento:' + c.id)); if (c.narra && temFala(narrador(M), { ...c.narra, x: c.leitura })) await som('narra:' + c.id, c.narra.a); }
  for (const p of M.pessoas) for (const [i, f] of (p.falas || []).entries()) if (temFala(p.voz, f)) await som(`fala:${p.id}:${i}`, f.a);
  for (const t of M.trilha) if (t.arquivo) await som('tri:' + t.id, t.arquivo);
  return pacote(M, Object.fromEntries(Object.entries(L).map(([k, b]) => [k, { type: b.type, name: k, data: b }])), (c) => ocupa(c));
}
// Ordem 1: a mesma campanha, como missão pronta com roteiro do Mestre
const levarPronta = comEspera(async (diz, confere) => {
  diz('Preparando…'); const L = await artesDaMesa(confere), img = {}; for (const [k, b] of Object.entries(L)) img[k] = { type: 'image/jpeg', data: await b64(b) };
  if (M.sis === 'assim') { M.verA = (M.verA || 0) + 1; const p = pacoteA(M, campanha(M, img, (c) => ocupa(c)), img); salvar(); if (await baixar(`${limpo(M.titulo)}.rpgmissao`, p)) avisar(`Missão pronta${M.verA > 1 ? `, versão ${M.verA}` : ''}. No RPGzitos, ao mestrar Assimilação, abra Missões prontas e adicione o arquivo.`); return; }
  M.verO2 = (M.verO2 || 0) + 1; const p = pacoteO1(M, img, (c) => ocupa(c)); salvar();
  if (await baixar(`${limpo(M.titulo)}.rpgmissao`, p)) avisar('Missão pronta. No RPGzitos, ao mestrar Ordem, abra Missões prontas e adicione o arquivo.');
});
const levar = comEspera(async (diz, confere) => {
  diz('Preparando…');
  if (M.o2) { const n = M.verO2 = (M.verO2 || 0) + 1, p = await montarPacote(diz, confere); salvar(); if (await baixar(`${limpo(M.titulo)}.rpgmissao`, p)) avisar(`Missão pronta${n > 1 ? `, versão ${n}` : ''}. No RPGzitos, ao mestrar Ordem 2, abra Missões prontas e adicione o arquivo.`); return; }
  const q = await montarArquivo(diz, confere);
  const foi = await baixar(`RPGzitos ${limpo(M.titulo)}.json`, new Blob([JSON.stringify(q)], { type: 'application/json' }));
  if (foi) avisar('Arquivo pronto. No RPGzitos, abra a mesa e use Importar campanha.');
});
// monta uma missão por vez, com as artes dela, e junta tudo num arquivo só; no fim volta para a que estava aberta
async function levarCampanha(e, l) {
  const dona = M, velhas = artes, o2 = l.every((m) => m.o2);
  await comEspera(async (diz) => {
    const partes = [];
    try { for (const [i, m] of l.entries()) { diz(`Missão ${i + 1} de ${l.length}`); M = m; artes = new Map(); if (o2) m.verO2 = (m.verO2 || 0) + 1; partes.push(await (o2 ? montarPacote : montarArquivo)(diz, () => { if (M !== m) throw new Error('troca'); })); } } finally { if (l.includes(M)) { M = dona; artes = velhas; } }
    if (o2) { // cada missão do Ordem 2 é um pacote: vão todas numa pasta, em ordem
      gravar(); const z = []; for (const [i, p] of partes.entries()) z.push([`${i + 1} ${limpo(l[i].titulo)}.rpgmissao`, new Uint8Array(await p.arrayBuffer())]);
      if (await baixar(`RPGzitos campanha ${limpo(dona.saga.nome)}.zip`, zip(z))) avisar(`Campanha pronta, com ${l.length} missões. Abra a pasta e adicione cada uma em Missões prontas, no RPGzitos.`); return;
    }
    const txt = JSON.stringify(juntarCampanhas(partes, dona.saga.nome)); if (txt.length > 60 * 1024 * 1024) return avisar('A campanha ficou grande demais para um arquivo. Leve uma missão por vez.');
    if (await baixar(`RPGzitos campanha ${limpo(dona.saga.nome)}.json`, new Blob([txt], { type: 'application/json' }))) avisar(`Campanha pronta, com ${l.length} missões. No RPGzitos, use Importar campanha.`);
  })(e);
}
const tudoZip = comEspera(async (diz, confere) => {
  const L = [['missao.md', new TextEncoder().encode(missaoTexto(M))]], bytes = async (b) => new Uint8Array(await b.arrayBuffer());
  const im = [['capa', 'capa'], ...M.cenas.flatMap((c, i) => [['cena:' + c.id, `cenas/${i + 1} ${limpo(c.n)}`], ['fundo:' + c.id, `fundos/${i + 1} ${limpo(c.n)}`], ['mapa:' + c.id, `mapas/${i + 1} ${limpo(c.n)}`]]), ...gente(M).map((p) => ['rosto:' + p.id, `personagens/${limpo(p.n)}`]), ...M.ameacas.map((a) => ['ameaca:' + a.id, `ameacas/${limpo(a.n)}`]), ...(M.itens || []).map((i) => ['item:' + i.id, `itens/${i.id} ${limpo(i.n)}`]), ...M.cenas.filter((c) => imagem(c.momento)).map((c) => ['momento:' + c.id, `cenas/${limpo(c.n)} com personagens`]), ...M.pistas.map((k) => ['pista:' + k.id, `pistas/${k.id} ${limpo(k.n)}`])];
  const so = [...M.trilha.map((t) => [pedidoTrilha(t), `musicas/${limpo(t.n)}`])], n = im.length + so.length;
  for (const [i, [ch, nome]] of im.entries()) { diz(`${i + 1} de ${n}`); const b = await arte(ch); confere(); L.push([`${nome}.${b.type === 'image/png' ? 'png' : 'jpg'}`, await bytes(b)]); }
  for (const [i, [p, nome]] of so.entries()) { diz(`${im.length + i + 1} de ${n}`); const a = await compor(...p); confere(); L.push([nome + '.wav', wav(a)]); }
  L.push(...(await tokensDaMissao(M, base(), CTX))); confere();
  for (const i of M.itens || []) if (recortada(i.foto)) { const f = imagem(i.foto); L.push([`itens/${i.id} ${limpo(i.n)} sem fundo.png`, await bytes(await justa(f.rec || f.b))]); }
  await baixar(`${limpo(M.titulo)}.zip`, zip(L));
});

// ------------------------------------------------------------ formulário
const opcoes = (sel, l) => $(sel).replaceChildren(...l.map(([v, t]) => h('option', { value: v }, t)));
const elementos = () => { const v = $('#fElem').value; opcoes('#fElem', [['', 'Pela ideia'], semElemento(sistema()), ...elementosDe(sistema())]); $('[for=fElem]').textContent = rotuloEl(sistema()); $('#fElem').value = v; if ($('#fElem').selectedIndex < 0) $('#fElem').value = ''; };
const sobreEl = () => { const v = $('#fElem').value, u = uniao(v); $('#fSobre').hidden = !v; $('#fSobre').textContent = v ? `${u && u + '. '}${SOBRE[v]}` : ''; }; $('#fElem').addEventListener('change', sobreEl);
opcoes('#fNivel', NIVEIS); $('#fNivel').value = 'medio'; elementos();
const IDEIA = { assim: 'Ex.: um refúgio na antiga estação de metrô perdeu contato, e uma onça de pelo vermelho ronda os trilhos. Ou cole a história inteira, até de outro sistema', op: $('#fTexto').placeholder, op2: 'Ex.: três pessoas morrem à meia-noite na mesma rua, e o relógio da igreja parou na hora da primeira morte' }, dica = () => ($('#fTexto').placeholder = IDEIA[sistema()]);
const vesteAbre = () => (sistema() === 'assim' ? tingir($('#abre'), 'adaptativa', 'capa') : tingir($('#abre'), 'sangue', 'aniquilacao'));
aoTrocarSistema(() => { vesteAbre(); dica(); elementos(); sobreEl(); dizCria(); encherItens(); if (!M) vazio(); }); dica();
$('#abas').before(seletorSistema((v) => { if (M && M.sis !== v) avisar(`O que você criar agora sai em ${nomeSistema(v)}. A missão aberta continua em ${nomeSistema(M.sis)}.`); }));
function mostrarCamp() { $('#camp').replaceChildren(...(camp ? [h('span', { title: camp.nome }, `${camp.nome || 'Campanha'} (${camp.herois.length} personagens, ${camp.diario.length} registros)`), h('button', { type: 'button', class: 'texto', onclick: () => { camp = null; mostrarCamp(); } }, 'Tirar')] : [h('button', { type: 'button', onclick: () => $('#fCamp').click() }, 'Escolher arquivo exportado')])); }
$('#fCamp').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 90 * 1024 * 1024) return avisar('O arquivo é grande demais.'); const r = lerCampanha(await f.text()); if (r.err) return avisar(r.err); camp = r; trocarSistema(r.sis); mostrarCamp(); };
const dizCria = () => ($('#fCriaD').textContent = $('#fCria').value ? sistema() === 'assim' ? 'Ela nasce com a ficha de conflito pronta e fica guardada nas suas ameaças. A arte é feita em Criar tudo com IA.' : sistema() === 'op2' ? 'Ela nasce com dados, resistência e três fases de luta, e fica guardada nas suas ameaças. A arte é feita em Criar tudo com IA.' : 'Ela nasce com ficha da mesma força, no estilo das criaturas do livro, e fica guardada nas suas ameaças. A arte é feita em Criar tudo com IA.' : sistema() === 'assim' ? `Sorteia entre as ${CATALOGO.length} do Studio e as que você criou.` : 'Sorteia entre as do livro e as que você criou.'); $('#fCria').onchange = dizCria; dizCria();
const encherItens = () => { const s = $('#fItens'), v = s.length ? s.value : null; opcoes('#fItens', quaisDe(sistema())); if (v != null) s.value = v; dizItens(); }; const dizItens = () => ($('#fItensD').textContent = { ambos: `Dois normais e dois ${sistema() === 'assim' ? 'assimilados' : 'paranormais'}, com o que cada um faz e a cena em que aparece.`, normais: 'Dois objetos comuns, do equipamento do RPGzitos.', paranormais: 'Dois objetos com poder e preço, ligados à escolha da missão.' }[$('#fItens').value] || 'Você ainda pode criar itens depois, na própria missão.'); $('#fItens').onchange = dizItens; encherItens();
function preencher(op) { $('#fTexto').value = op.ideia || ''; trocarSistema(op.sis); $('#fElem').value = op.elemento || ''; sobreEl(); $('#fNivel').value = op.nivel || 'medio'; $('#fCenas').value = op.cenas || 4; $('#fCria').value = op.criatura || ''; dizCria(); $('#fItens').value = op.itens || ''; dizItens(); camp = op.campanha || null; mostrarCamp(); }
$('#ideia').onsubmit = (e) => { e.preventDefault(); gerar({ ideia: $('#fTexto').value, sis: sistema(), elemento: $('#fElem').value, nivel: $('#fNivel').value, cenas: +$('#fCenas').value, criatura: $('#fCria').value, itens: $('#fItens').value, campanha: camp }); if ($('#fTudo').checked) produzir(M, CTX, motor); };
// na prévia por link, uma missão pronta mostra o que a IA do PC faz de verdade
async function abrirExemplo() {
  const { m, arquivos: A } = JSON.parse($('#exemplo').textContent), blob = (k) => { const [t, d] = A[k].split(','); return new Blob([Uint8Array.from(atob(d), (x) => x.charCodeAt(0))], { type: t.slice(5, t.indexOf(';')) }); };
  const novas = [], por = (k, c, n, o, campo) => { if (!A[k]) return; const id = 'ex-' + k; o[campo] = id; if (!imagem(id)) novas.push({ id, c, n, alfa: false, b: blob(k), ...(c === 'npc' && A['rec_' + o.id] ? { rec: blob('rec_' + o.id) } : {}) }); };
  for (const p of m.pessoas) por('rosto_' + p.id, 'npc', p.n, p, 'foto');
  for (const c of m.cenas) { por('fundo_' + c.id, 'fundo', c.n, c, 'foto'); por('mapa_' + c.id, 'mapa', c.n, c, 'fotoMapa'); por('momento_' + c.id, 'momento', c.n, c, 'momento'); if (c.fotoMapa) c.plantaDe = c.fotoMapa; por('livre_' + c.id, 'mapa', `${c.n}, desenho livre`, c, 'mapaLivre'); }
  const som = async (k, o) => { if (A[k]) { o.a = 'mus:ex-' + k; await idb('readwrite', (s) => s.put(blob(k), o.a)); } };
  for (const c of m.cenas) if (c.narra) await som('narra_' + c.id, c.narra);
  for (const p of m.pessoas) for (const [i, f] of (p.falas || []).entries()) await som(`fala_${p.id}_${i}`, f);
  for (const t of m.trilha) if (A[t.id]) { t.arquivo = 'mus:ex-' + t.id; await idb('readwrite', (s) => s.put(blob(t.id), t.arquivo)); }
  imagens.push(...novas); await guardarImagens(novas); mostrarImagens(); abrir(m); salvar();
}
const botaoExemplo = () => h('button', { type: 'button', class: 'primary', onclick: (e) => { const b = e.currentTarget; b.disabled = true; abrirExemplo().catch(() => avisar('Não consegui abrir o exemplo neste navegador.')).finally(() => (b.disabled = false)); } }, 'Ver uma missão feita pela IA');
function vazio() {
  const ex = [['sangue', 'dama-de-sangue', 'op', 'Crianças somem num hospital abandonado em Curitiba. O Dr. Augusto Reis fazia rituais de sangue no porão.', 5], ['energia', 'telopsia', 'op', 'Um navio sem tripulação aparece no porto, com o rádio repetindo o nome dos agentes.', 4], ['conhecimento', 'espreitador', 'op', 'Uma biblioteca fechada há anos acende as luzes à noite, e quem entra esquece o próprio nome.', 4], ['morte', 'esqueleto-de-lodo', 'op2', 'Três pessoas morrem à meia-noite na mesma rua, e o relógio da igreja parou na hora da primeira morte.', 4], ['sangue', 'minotauro', 'op2', 'O touro premiado da feira fugiu para as minas, e quem apostou contra ele aparece morto, um por noite.', 5], ['adaptativa', 'adaptativa', 'assim', 'Um shopping alagado virou mercado, e quem mergulha até a garagem volta falando com a voz de outra pessoa.', 4], ['evolutiva', 'evolutiva', 'assim', 'Uma onça de couro vermelho ronda os trilhos, e o refúgio da estação de metrô parou de responder pelo rádio.', 5], ['singular', 'singular', 'assim', 'As sementes guardadas numa estufa brotaram todas na mesma noite, e o jardineiro sumiu dentro delas.', 4], ['conhecimento', 'espreitador', 'op2', 'Quem lê o último capítulo de um livro sem autor esquece o próprio nome, e depois some da biblioteca.', 4]].filter((e) => e[2] === sistema());
  const as = sistema() === 'assim', bicho0 = criatura(as ? 'capa' : 'aniquilacao'); document.body.style.setProperty('--el', corDe(as ? 'adaptativa' : 'sangue')); $('#aba-missao').classList.remove('aberta');
  $('#palco').replaceChildren(h('div', { class: 'vazio' }, bicho0 && h('img', { class: 'criatura', src: bicho0, alt: '' }), h('h1', {}, 'Escreva a ideia e receba a missão pronta para a mesa'), h('p', {}, as ? `Cenas, personagens, mapas, pistas e música para o Brasil depois do Colapso, com ${CATALOGO.length} ameaças, ${LUGARES_A.length} lugares e ${TEMAS_A.length} tramas próprias do Studio. Tudo é feito neste aparelho, sem internet e sem custo.` : sistema() === 'op2' ? `Uma investigação com perícias e pistas, uma criatura em três fases e cinco agentes prontos, a partir das ${D.op.ameacas.length + D.hb.ameacas.length} ameaças do RPGzitos. Vai para a mesa como missão pronta, com o roteiro do Mestre.` : `Cenas, personagens, mapas, pistas e música saem das ${D.op.ameacas.length + D.hb.ameacas.length} ameaças e dos ${D.op.rituais.length} rituais do RPGzitos. Tudo é feito neste aparelho, sem internet e sem custo.`), $('#exemplo') && botaoExemplo(), h('div', { class: 'exemplos' }, h('h2', {}, 'Ou comece por uma destas'), ex.map(([el, bicho, sis, ideia, cenas]) => h('button', { type: 'button', class: 'tinge', style: cor(el), onclick: () => gerar({ sis, ideia, cenas, nivel: 'medio', elemento: '', campanha: null }) }, criatura(bicho) && h('img', { src: criatura(bicho), alt: '' }), h('span', {}, ideia))))));
}

// ------------------------------------------------------------ banco de ideias (IndexedDB: cabe muito mais que o localStorage)
let banco = null;
const idb = (modo, f, loja = 'b') => new Promise((ok, no) => { const a = indexedDB.open(CH, 2); a.onupgradeneeded = () => { for (const n of ['b', 'i']) if (!a.result.objectStoreNames.contains(n)) a.result.createObjectStore(n, n === 'i' ? { keyPath: 'id' } : undefined); }; a.onerror = () => no(a.error); a.onsuccess = () => { const t = a.result.transaction(loja, modo), q = f(t.objectStore(loja)); t.oncomplete = () => { a.result.close(); ok(q?.result); }; t.onerror = t.onabort = () => { a.result.close(); no(t.error); }; }; });
async function trocarBanco(l) { banco = l.length ? indexar(l) : null; mostrarBanco(); try { await idb('readwrite', (s) => s.put(l, 'ideias')); return true; } catch { avisar('As ideias valem só até fechar: este navegador não deixou guardar.'); return false; } }
const conta = (n) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'ideia' : 'ideias'}`;
function mostrarBanco() { arrumarEstante(); const n = banco?.ideias.length; $('#banco').replaceChildren(...(n ? [h('span', {}, conta(n)), h('button', { type: 'button', onclick: verBanco }, 'Ver')] : []), h('button', { type: 'button', onclick: () => $('#fBanco').click() }, n ? 'Importar mais' : 'Importar suas ideias')); }
$('#fBanco').onchange = async (e) => {
  const fs = [...e.target.files]; e.target.value = '';
  let l = banco?.ideias || [], novas = 0, erro = '';
  for (const f of fs) {
    if (f.size > 60 * 1024 * 1024) { erro = `“${f.name}” é grande demais (passa de 60 MB).`; continue; }
    const b = await f.arrayBuffer(); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } // CSV salvo pelo Excel
    const r = lerIdeias(f.name, t); if (r.err) { erro = r.err; continue; }
    const j = juntar(l, r.ideias); l = j.ideias; novas += j.novas;
  }
  if (novas && !(await trocarBanco(l))) return;
  avisar(erro ? `${erro}${novas ? ` Das outras, entraram ${conta(novas)}.` : ''}` : novas ? `${conta(novas)} no banco. As que combinarem entram nas próximas missões.` : 'Todas essas ideias já estavam no banco.');
};
function verBanco() {
  const dlg = $('#ideias'), ul = h('ul'), busca = h('input', { type: 'search', placeholder: 'Procurar no banco', 'aria-label': 'Procurar no banco' }), tipo = h('select', { 'aria-label': 'Tipo' }, h('option', { value: '' }, 'Todos os tipos'), TIPOS.map(([v, t]) => h('option', { value: v }, t))), tit = h('h2', { id: 'iTit' });
  const usar = (i) => { $('#fTexto').value = `${i.n ? i.n.replace(/\.$/, '') + '. ' : ''}${i.x}`.slice(0, 1500); dlg.close(); $('#fTexto').focus(); };
  const serve = (i) => !tipo.value || i.t === tipo.value;
  const pintar = () => {
    if (!banco) { dlg.close(); return; }
    tit.textContent = conta(banco.ideias.length);
    const q = busca.value.trim(), l = q ? buscar(banco, q, 100, serve).map((x) => x[0]) : banco.ideias.filter(serve).slice(0, 100);
    ul.replaceChildren(...(l.length ? l.map((i) => h('li', {}, i.n && h('b', {}, i.n), h('p', {}, i.x), h('div', {}, h('small', {}, TIPOS.find((t) => t[0] === i.t)?.[1]), h('button', { type: 'button', class: 'texto', onclick: () => trocarBanco(banco.ideias.filter((x) => x !== i)).then(pintar) }, 'Apagar'), h('button', { type: 'button', onclick: () => usar(i) }, 'Usar na missão')))) : [h('li', { class: 'nada' }, 'Nenhuma ideia com essas palavras.')]));
  };
  busca.oninput = pintar; tipo.onchange = pintar;
  dlg.replaceChildren(h('header', {}, tit, h('button', { type: 'button', onclick: () => { const l = banco.ideias.filter(serve); if (l.length) usar(l[Math.floor(Math.random() * l.length)]); } }, 'Sortear uma'), h('button', { type: 'button', class: 'texto', onclick: () => { const l = banco.ideias; dlg.close(); trocarBanco([]); avisar('Banco esvaziado.', ['Desfazer', () => trocarBanco(l)]); } }, 'Esvaziar'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar'), h('div', { class: 'quebra' }), busca, tipo), ul);
  pintar(); dlg.showModal();
}
mostrarBanco(); idb('readonly', (s) => s.get('itens')).then((l) => { if (l?.length) D.meusItens = l; }).catch(() => {}); idb('readonly', (s) => s.get('ameacas')).then((l) => { if (l?.length) D.minhas = l.map((a) => ({ ...a, el: elementoAtual(a.el) })); }).catch(() => {}); idb('readonly', (s) => s.get('ideias')).then((l) => { if (l?.length && !banco) { banco = indexar(l); mostrarBanco(); } }).catch(() => {});

// ------------------------------------------------------------ imagens do grupo: NPCs, itens, mapas e cenas
const guardarImagens = async (l) => { try { await idb('readwrite', (s) => { l.forEach((i) => s.put(i)); }, 'i'); } catch { avisar('As imagens valem só até fechar: não há espaço ou este navegador não deixou guardar.'); } };
const mostrarImagens = () => { arrumarEstante(); $('#imagens').replaceChildren(...CLASSES.map(([c, n]) => h('button', { type: 'button', onclick: () => verImagens(c) }, `${n} (${imagens.filter((i) => i.c === c).length})`))); };
async function lerImagem(f, c) {
  const im = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = h('canvas', { width: Math.max(1, Math.round(im.width * k)), height: Math.max(1, Math.round(im.height * k)) }), g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, cv.width, cv.height); im.close();
  let alfa = false;
  if (!/jpe?g/.test(f.type)) { const d = g.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 40) if (d[i] < 200) n++; alfa = n > d.length / 40 / 50; }
  const b = await new Promise((ok) => cv.toBlob(ok, alfa ? 'image/webp' : 'image/jpeg', 0.9)); if (!b) throw new Error('imagem');
  return { id: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), c, n: nomeDeArquivo(f.name), alfa, b };
}
const AJUDA = { criatura: 'As ameaças criadas por você. PNG sem fundo entra direto nas cenas e nos tokens.', momento: 'Cenas de frente com os personagens dentro. Elas só entram nas missões quando você escolhe.', npc: 'Dê ao arquivo o nome ou o ofício da pessoa, como “Irmã Celeste” ou “padre”.', item: 'Dê ao arquivo o nome do item, como “adaga de osso”.', mapa: 'Imagens vistas de cima, onde os personagens andam. Cada uma preenche 30 x 20 casas, e a sobra é cortada. Dê ao arquivo o nome do lugar, como “hospital corredor”.', fundo: 'Imagens vistas de frente, para mostrar aos jogadores. Dê ao arquivo o nome do lugar, como “hospital corredor” ou “floresta”.' };
let urlsG = [];
// personagem, criatura e item recortados aparecem e são baixados sem o fundo
const semFundo = (i) => (['npc', 'criatura', 'item'].includes(i.c) && i.rec) || i.b;
// PNG e JPG abrem em qualquer programa; o WEBP que o Studio guarda, não
async function arquivoDe(i) {
  if (semFundo(i) !== i.b) return ['png', await justa(i.rec)];
  if (i.b.type !== 'image/webp') return [i.b.type === 'image/png' ? 'png' : 'jpg', i.b];
  const im = await createImageBitmap(i.b), cv = h('canvas', { width: im.width, height: im.height }); cv.getContext('2d').drawImage(im, 0, 0); im.close();
  return ['png', await new Promise((ok) => cv.toBlob(ok, 'image/png'))];
}
async function baixarImagem(i) { const [t, b] = await arquivoDe(i); await baixar(`${limpo(i.n || 'imagem')}.${t}`, b); }
const baixarTodas = (c, l) => comEspera(async (diz) => {
  const L = [], vistos = {};
  for (const [k, i] of l.entries()) { diz(`${k + 1} de ${l.length}`); const [t, b] = await arquivoDe(i), n = limpo(i.n || 'imagem'); vistos[n] = (vistos[n] || 0) + 1; L.push([`${n}${vistos[n] > 1 ? ` ${vistos[n]}` : ''}.${t}`, new Uint8Array(await b.arrayBuffer())]); }
  await baixar(`${limpo(CLASSES.find((x) => x[0] === c)[1])}.zip`, zip(L));
});
// a mesma imagem serve de novo: como base ou estilo de outra arte, ou em alguém da missão aberta
function usarEm(i, dlg) {
  const alvo = !M ? [] : { npc: gente(M).map((p) => ['rosto:' + p.id, p.n]), criatura: M.ameacas.filter((a) => a.ficha).map((a) => ['ameaca:' + a.id, a.n]), item: [['item', 'Itens da missão']], mapa: M.cenas.map((x) => ['mapa:' + x.id, `Mapa de ${x.n}`]), fundo: M.cenas.map((x) => ['fundo:' + x.id, `Vista de ${x.n}`]), momento: M.cenas.map((x) => ['momento:' + x.id, x.n]) }[i.c];
  const faz = async (v) => {
    dlg.close();
    if (v === 'base') { irAba('criar'); return feitas.get('criar').imagem(i); }
    if (v === 'animar') return CTX.animar(i.b, i.n);
    if (v === 'estilo') { irAba('criar'); feitas.get('criar').tipo(i.c === 'momento' ? 'fundo' : i.c); return abrirEstilo(CTX, i.c, null, [i.b]); }
    if (v === 'item') { const n = novoItem(i, banco?.ideias); M.itens = [...(M.itens || []).filter((x) => x.id !== n.id), n]; } else porNaMissao(M, v, i, false);
    salvar(); remontar(); irAba('missao'); avisar(`${i.n || 'A imagem'} entrou na missão.`);
  };
  return h('select', { 'aria-label': `Usar ${i.n || 'esta imagem'} em`, onchange: (e) => faz(e.target.value) }, h('option', { value: '' }, 'Usar em…'), h('optgroup', { label: 'Criar arte' }, i.c !== 'momento' && h('option', { value: 'base' }, 'Outra arte a partir desta'), h('option', { value: 'estilo' }, 'Um estilo de arte igual ao dela'), i.c !== 'mapa' && h('option', { value: 'animar' }, 'Uma animação')), alvo.length && h('optgroup', { label: 'Missão aberta' }, alvo.map(([v, n]) => h('option', { value: v }, n))));
}
// escolha: { atual, pegar(id) } quando é para trocar uma imagem da missão; sem ela, só organiza
function verImagens(c, escolha) {
  const dlg = $('#galeria'), l = imagens.filter((i) => i.c === c), arq = h('input', { type: 'file', multiple: true, accept: 'image/*', hidden: true });
  urlsG.forEach((u) => URL.revokeObjectURL(u)); urlsG = [];
  const pegar = (id) => { dlg.close(); escolha.pegar(id); };
  arq.onchange = async () => {
    const novas = []; let ruim = 0; const fs = [...arq.files];
    for (const [k, f] of fs.entries()) { bt.textContent = `${k + 1} de ${fs.length}`; bt.disabled = true; try { novas.push(await lerImagem(f, c)); } catch { ruim++; } }
    imagens.push(...novas); await guardarImagens(novas); mostrarImagens(); if (dlg.open) verImagens(c, escolha);
    if (ruim) avisar(`Não consegui ler ${ruim} ${ruim === 1 ? 'arquivo' : 'arquivos'}. Use PNG, JPG ou WEBP.`);
  };
  const bt = h('button', { type: 'button', class: 'primary', onclick: () => arq.click() }, 'Adicionar imagens');
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'gTit' }, escolha ? 'Escolher imagem' : CLASSES.find((x) => x[0] === c)[1]), bt, !escolha && l.length > 1 && h('button', { type: 'button', onclick: baixarTodas(c, l) }, 'Baixar todas'), escolha?.atual && c !== 'item' && h('button', { type: 'button', onclick: () => pegar('') }, 'Voltar ao desenho'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar'), arq),
    h('div', { class: 'fotos' }, h('p', { class: 'ajuda nada' }, `${AJUDA[c]} É pelo nome que o RPGzitos Studio sabe onde usar cada imagem sozinho.`), l.map((i) => { const u = URL.createObjectURL(semFundo(i)); urlsG.push(u); return h('div', {}, h('img', { src: u, alt: i.n || 'Imagem sem nome', loading: 'lazy' }), h('input', { value: i.n, maxlength: 80, placeholder: 'Sem nome', 'aria-label': 'Nome da imagem', onchange: (e) => { i.n = e.target.value.trim(); guardarImagens([i]); } }), escolha ? h('button', { type: 'button', onclick: () => pegar(i.id) }, 'Usar') : h('div', { class: 'linha' }, i.c === 'npc' && (i.rec || i.alfa) ? formas({ imagem: i }, () => ({ elemento: M?.elemento || 'conhecimento', sis: M?.sis || 'op' })) : h('button', { type: 'button', onclick: () => baixarImagem(i) }, 'Baixar'), usarEm(i, dlg), ['npc', 'criatura', 'item'].includes(c) && h('button', { type: 'button', onclick: () => abrirToken({ imagem: i }, { elemento: M?.elemento || 'conhecimento', sis: M?.sis || 'op' }, CTX, motor, () => guardarImagens([i])) }, 'Token'), h('button', { type: 'button', class: 'texto', onclick: () => { imagens = imagens.filter((x) => x !== i); idb('readwrite', (s) => s.delete(i.id), 'i').catch(() => {}); mostrarImagens(); verImagens(c); avisar('Imagem apagada.', ['Desfazer', () => { imagens.push(i); guardarImagens([i]); mostrarImagens(); if (dlg.open) verImagens(c); }]); } }, 'Apagar'))); })));
  if (!dlg.open) dlg.showModal();
}

// ------------------------------------------------------------ cópia de tudo, para levar a outro aparelho
const salvarCopia = comEspera(async (diz) => {
  diz('Preparando…'); const im = []; for (const i of imagens) im.push({ ...i, b: undefined, rec: undefined, busto: undefined, bruto: undefined, tipo: i.b.type, data: await b64(i.b), ...(i.rec ? { corte: await b64(i.rec), rosto: i.busto && await b64(i.busto) } : {}) });
  const estilos = []; for (const m of meusEstilos()) { const fotos = []; for (const b of m.fotos) fotos.push({ tipo: b.type, data: await b64(b) }); estilos.push({ ...m, fotos }); }
  if (await baixar('RPGzitos Studio - copia.json', new Blob([JSON.stringify({ app: 'rpgzitos-estudio', v: 1, missoes: guardadas, ameacas: D.minhas || [], itens: D.meusItens || [], ideias: banco?.ideias || [], imagens: im, estilos })], { type: 'application/json' }))) avisar('Cópia salva. No outro aparelho, use Abrir cópia.');
});
async function abrirCopia(f) {
  const abre = (d, type) => new Blob([Uint8Array.from(atob(d), (x) => x.charCodeAt(0))], { type });
  let v; try { v = JSON.parse(await f.text()); } catch { v = null; }
  if (v?.app !== 'rpgzitos-estudio') return avisar('Esse arquivo não é uma cópia do RPGzitos Studio.');
  const tem = new Set(imagens.map((i) => i.id)), novas = [];
  for (const i of Array.isArray(v.imagens) ? v.imagens : []) { if (tem.has(i?.id) || typeof i?.id !== 'string' || !CLASSES.some((c) => c[0] === i.c) || !/^image\/(png|jpeg|webp)$/.test(i.tipo)) continue; try { novas.push({ id: i.id, c: i.c, n: String(i.n || '').slice(0, 80), alfa: !!i.alfa, ...(i.cena === true ? { cena: true } : {}), b: abre(i.data, i.tipo), ...(i.corte ? { rec: abre(i.corte, 'image/png') } : {}), ...(i.rosto ? { busto: abre(i.rosto, 'image/png') } : {}) }); } catch { /* imagem estragada: fica de fora */ } }
  imagens.push(...novas); await guardarImagens(novas); mostrarImagens();
  const ms = (Array.isArray(v.missoes) ? v.missoes : []).filter((m) => m?.id && Array.isArray(m.cenas) && Array.isArray(m.pessoas) && !guardadas.some((g) => g.id === m.id)); guardadas.push(...ms.map(atualizarMissao)); gravar(); listar();
  const am = (Array.isArray(v.ameacas) ? v.ameacas : []).filter((a) => typeof a?.n === 'string' && SISTEMAS.some(([s]) => s === a.sis) && Array.isArray(a.sis === 'assim' ? a.at : a.atk) && !(D.minhas || []).some((q) => q.n === a.n && q.sis === a.sis)); if (am.length) await guardarMinhas([...(D.minhas || []), ...am]);
  const it = (Array.isArray(v.itens) ? v.itens : []).filter((i) => typeof i?.n === 'string' && typeof i.x === 'string' && SISTEMAS.some(([s]) => s === i.sis) && !(D.meusItens || []).some((q) => q.n === i.n && q.sis === i.sis)); if (it.length) await guardarItens([...(D.meusItens || []), ...it]);
  const j = juntar(banco?.ideias || [], (Array.isArray(v.ideias) ? v.ideias : []).filter((i) => typeof i?.x === 'string' && typeof i?.n === 'string')); if (j.novas) await trocarBanco(j.ideias);
  const deB64 = (q) => new Blob([Uint8Array.from(atob(q.data), (x) => x.charCodeAt(0))], { type: q.tipo });
  try { await juntarEstilos((Array.isArray(v.estilos) ? v.estilos : []).filter((m) => typeof m?.id === 'string' && typeof m.n === 'string').map((m) => ({ id: m.id, n: m.n.slice(0, 40), x: String(m.x || '').slice(0, 600), fotos: (Array.isArray(m.fotos) ? m.fotos : []).filter((q) => /^image\/(png|jpeg|webp)$/.test(q?.tipo)).slice(0, 2).map(deB64) }))); } catch { /* estilo estragado: fica de fora */ }
  avisar(`Cópia aberta: ${ms.length} missões, ${conta(j.novas)} e ${novas.length} imagens novas.`);
}
const arqCopia = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) abrirCopia(f); } });
// ------------------------------------------------------------ abas
const ABAS = [['missao', 'Missão', 'M3 2.5h7l3 3v8H3zM5 8h6M5 10.5h6'], ['criar', 'Criar arte', 'M2.5 3h11v10h-11zM2.5 11l3.5-3.5 3 3 1.5-1.5 3 3M10 6h.01'], ['animar', 'Animar', 'M2.5 3.5h11v9h-11zM5 3.5v9M11 3.5v9M2.5 6.5H5M2.5 9.5H5M11 6.5h2.5M11 9.5h2.5'], ['treinar', 'Treinar IA', 'M8 2.2v2M8 11.8v2M2.2 8h2M11.8 8h2M4.7 4.7h6.6v6.6H4.7zM7 7h2v2H7z'], ['musicas', 'Músicas', 'M6 12V3.5l7-1.3v8.3M6 12a1.7 1.7 0 1 1-3.4 0A1.7 1.7 0 0 1 6 12zM13 10.5a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0z'], ['biblioteca', 'Biblioteca', 'M3 2.5v11M6 2.5v11M8.5 3l3.8 10.2']];
// uma arte da criação automática entra na missão, mesmo que o Mestre tenha aberto outra
const ONDE = { item: ['item', 'itens', 'foto'], ameaca: ['criatura', 'ameacas', 'foto'], rosto: ['npc', 'pessoas', 'foto'], fundo: ['fundo', 'cenas', 'foto'], mapa: ['mapa', 'cenas', 'fotoMapa'], momento: ['momento', 'cenas', 'momento'] };
async function entrou(dona, chave, nome, blob, comPlanta, cena) {
  // o busto não é uma imagem à parte: fica guardado junto do corpo inteiro da mesma pessoa
  if (chave.startsWith('busto:')) { const i = imagem(gente(dona).find((p) => 'busto:' + p.id === chave)?.foto); if (i) { i.bruto = blob; delete i.busto; await guardarImagens([i]); } return; }
  const i = await CTX.guardar(ONDE[chave.split(':')[0]][0], nome, blob); if (cena) { i.cena = true; await guardarImagens([i]); } if (porNaMissao(dona, chave, i, comPlanta)) gravar();
}
function porNaMissao(dona, chave, i, comPlanta) {
  const [t, id] = chave.split(':'), [, lista, campo] = ONDE[t], o = (lista === 'pessoas' ? gente(dona) : dona[lista]).find((x) => x.id === id); if (!o) return false;
  o[campo] = i.id; if (t === 'rosto') delete o.tk; if (t === 'ameaca') { if (M === dona) arteDaAmeaca(o); else delete o.tk; } if (t === 'mapa') { if (comPlanta) o.plantaDe = i.id; else delete o.amb; }
  const mudam = M !== dona ? [] : t === 'fundo' ? [chave, 'cena:' + id, 'capa'] : t === 'rosto' ? [chave, 'token:' + id] : [chave]; for (const x of mudam) { artes.delete(x); naTela.get(x)?.(); }
  return true;
}
const CTX = {
  irAba: (a) => irAba(a), animar: (b, n) => { irAba('animar'); feitas.get('animar').imagem(b, n); }, arte: (ch) => arte(ch), imagem: (id) => imagem(id), guardarImagens: (l) => guardarImagens(l), entrou, recortadas: (m, ids) => { if (M === m) for (const id of ids) for (const x of ['rosto:' + id, 'token:' + id, 'ameaca:' + id, 'item:' + id]) { artes.delete(x); naTela.get(x)?.(); } }, ocupa, comporTrilha, pedidoTrilha,
  // a planta limpa, para a IA pintar por cima sem mudar as paredes de lugar
  plantaDe: (m, c) => new Promise((ok) => desenharMapa(c, m).toBlob(ok, 'image/png')), remontar: (m) => { if (M === m) remontar(); },
  garantir: (m, t) => { if (!tocando.has('t:' + t.id)) tocar('t:' + t.id, 'musica', t.n, pedidoTrilha(t, m), true); },
  lerSom: async (id) => { const b = await idb('readonly', (s) => s.get(id)); if (!b) throw new Error('som'); return b; }, gravar: () => gravar(),
  // a fala passa por cima da música, que abaixa enquanto ela toca
  tocarFala: async (id, fim) => { audio(); const a = await ctx.decodeAudioData(await (await CTX.lerSom(id)).arrayBuffer()), n = ctx.createBufferSource(), v = mestre.musica.gain; n.buffer = a; n.connect(ctx.destination); v.setTargetAtTime(0.25, ctx.currentTime, 0.2); let foi = false; const volta = () => { if (foi) return; foi = true; v.setTargetAtTime(0.7, ctx.currentTime, 0.4); }; n.onended = () => { volta(); fim(); }; n.start(); return () => { volta(); n.onended = null; try { n.stop(); } catch { /* já tinha acabado */ } }; },
  guardarMusica, apagarMusica, tocar, parar, pararTudo, compor, botaoSom, pintarBotoes, D, figura, novaSemente, idb: (...a) => idb(...a), base64: (b) => b64(b), missao: () => M, imagens: () => imagens, lerImagem: (f, c) => lerImagem(f, c),
  guardar: async (c, nome, blob) => { const i = await lerImagem(new File([blob], `${nome}.png`, { type: blob.type }), c); i.n = nome; imagens.push(i); await guardarImagens([i]); mostrarImagens(); return i; },
};
ligarTemas(CTX);
ligarEstilos({ ler: () => idb('readonly', (s) => s.get('estilos')), gravar: (l) => idb('readwrite', (s) => s.put(l, 'estilos')) });
$('#abre').append(cabeca('Criar missão', 'Conte a ideia. O Studio devolve cenas, mapas, personagens, pistas e trilha.', $('#exemplo') && botaoExemplo())); vesteAbre();
const feitas = new Map(), MONTA = { criar: (e) => abaCriar(e, CTX), animar: (e) => abaAnimar(e, CTX), treinar: (e) => abaTreinar(e, CTX), musicas: (e) => abaMusicas(e, CTX), biblioteca: abaBiblioteca };
function irAba(id) {
  if (!ABAS.some((a) => a[0] === id)) id = 'missao';
  for (const [a] of ABAS) { $('#aba-' + a).hidden = a !== id; document.querySelector(`[data-aba=${a}]`).setAttribute('aria-current', a === id ? 'page' : 'false'); }
  if (MONTA[id] && !feitas.has(id)) feitas.set(id, MONTA[id]($('#aba-' + id)));
  scrollTo({ top: 0, behavior: 'instant' });
}
$('#abas').append(...ABAS.map(([id, n, d]) => { const i = svg(d); i.classList.add('traco'); return h('button', { type: 'button', 'data-aba': id, onclick: () => { irAba(id); history.replaceState(null, '', id === 'missao' ? '#' : '#' + id); } }, i, h('span', {}, n)); }));
let urlsE = [];
const b0 = { elemento: 'conhecimento', sis: 'op', lugar: 'mansao' };
const VITRINE = { criatura: () => pintarAmeaca({ n: 'Aracnasita', art: 'rpg-op/ameacas/aracnasita-arte.webp', img: 'rpg-op/ameacas/aracnasita.webp' }, b0, figura), momento: () => pintarCena({ ...b0, tipo: 'corredor', s: 9, hora: 'noite', local: '', vultos: 3 }, figura), npc: () => pintarRetrato({ arte: 11, g: 'm', oficio: 'padre' }, b0, figura), item: async () => pintarFoto({ im: await figura('rpg-op/rituais/' + D.op.rituais.find((x) => x.img?.[0] && x.el?.includes('conhecimento')).img[0]), alfa: true }, b0, figura, true), mapa: () => pintarMapa({ ...b0, tipo: 'interno', s: 3 }), fundo: () => pintarCena({ ...b0, tipo: 'nave', s: 5, hora: 'noite', local: '', vultos: 0 }, figura) };
const amostras = {}, amostra = (c) => (amostras[c] ||= Promise.resolve(VITRINE[c]()).then((x) => x.toDataURL('image/jpeg', 0.8)));
// as prateleiras mostram as últimas imagens do grupo
function arrumarEstante() {
  const e = $('#prateleiras'); if (!e) return; urlsE.forEach((u) => URL.revokeObjectURL(u)); urlsE = [];
  e.replaceChildren(...CLASSES.map(([c, n]) => { const l = imagens.filter((i) => i.c === c), us = l.slice(-3).reverse().map((i) => URL.createObjectURL(semFundo(i))); urlsE.push(...us); const v = h('img', { alt: '' }); if (!us.length) amostra(c).then((u) => (v.src = u)).catch(() => {}); return h('button', { type: 'button', class: 'prateleira', onclick: () => verImagens(c) }, h('span', { class: 'fotos3' + (us.length ? '' : ' exemplo') }, us.length ? us.map((u) => h('img', { src: u, alt: '' })) : v), h('b', {}, n), h('small', {}, l.length ? `${l.length} ${l.length === 1 ? 'imagem' : 'imagens'}` : 'Vazia. Toque para adicionar')); }));
  $('#quantasIdeias').textContent = banco ? `${conta(banco.ideias.length)} no banco. As que combinam entram sozinhas nas missões.` : 'Ainda não há ideias suas. Importe TXT, CSV ou JSON.';
}
function abaBiblioteca(e) {
  e.append(cabeca('Biblioteca', 'Tudo o que é seu e entra nas missões: imagens, ideias e uma cópia de segurança.'), h('div', { class: 'pagina' },
    h('section', {}, h('h2', {}, 'Imagens'), h('div', { id: 'prateleiras' })),
    h('div', { class: 'metades' }, h('section', { class: 'bancada' }, h('h2', {}, 'Banco de ideias'), h('p', { id: 'quantasIdeias' }), h('div', { class: 'linha' }, h('button', { type: 'button', class: 'primary', onclick: () => (banco ? verBanco() : $('#fBanco').click()) }, 'Ver ou importar ideias'))),
      h('section', { class: 'bancada' }, h('h2', {}, 'Cópia de tudo'), $('#copia')))));
  tingir(e, 'conhecimento'); arrumarEstante();
}
if (motor.demo) $('#demo').hidden = false; else $('#lTudo').hidden = false;
addEventListener('hashchange', () => { const a = location.hash.slice(1); if (ABAS.some((x) => x[0] === a)) irAba(a); });
irAba(location.hash.slice(1));

$('#copia').append(h('p', {}, 'Missões, ideias e imagens ficam só neste aparelho. Salve uma cópia para não perder ou para usar em outro.'), h('button', { type: 'button', onclick: salvarCopia }, 'Salvar cópia'), h('button', { type: 'button', onclick: () => arqCopia.click() }, 'Abrir cópia'), arqCopia);
mostrarImagens(); idb('readonly', (s) => s.getAll(), 'i').then((l) => { imagens = [...l, ...imagens]; mostrarImagens(); }).catch(() => {});
// uma versão nova da página recarrega quem está com ela aberta: devolve o que estava escrito
window.claude?.hot?.snapshot?.(() => ({ t: $('#fTexto').value })); window.claude?.hot?.ready?.((d) => { if (d?.t && !$('#fTexto').value) $('#fTexto').value = d.t; });
mostrarCamp(); vazio(); listar();
