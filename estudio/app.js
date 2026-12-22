// Tela do Estúdio. As missões são só texto e sementes (cabem no localStorage); artes, música e sons são refeitos na hora.
import { criarMissao, missaoTexto, lerCampanha, NIVEIS, SISTEMAS } from './missao.js';
import { ELEMENTOS } from './lexico.js';
import { pintarCena, pintarRetrato, pintarPista, pintarAmeaca, corDe } from './arte.js';
import { pintarMapa } from './mapa.js';
import { SONS, somNome, somRepete, wav } from './som.js';
import { campanha } from './exportar.js';
import { lerIdeias, juntar, indexar, buscar, TIPOS } from './banco.js';
import { zip } from './zip.js';
import { hash } from './sorte.js';

const D = JSON.parse(document.getElementById('dados').textContent);
const $ = (s) => document.querySelector(s);
function h(tag, at = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...filhos.flat().filter((x) => x != null && x !== false));
  return e;
}
const svg = (d) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', '0 0 16 16'); e.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(e.namespaceURI, 'path'); p.setAttribute('d', d); e.append(p); return e; };
const IC = { toca: 'M4 2.5v11l9-5.5z', para: 'M3.5 3.5h9v9h-9z', roda: 'M8 1a7 7 0 1 1-6.6 4.7l1.9.6A5 5 0 1 0 8 3z' };
let sumir;
const avisar = (t, acao) => { clearTimeout(sumir); $('#aviso').replaceChildren(t, ...(acao ? [h('button', { class: 'texto', onclick: () => { acao[1](); $('#aviso').replaceChildren(); } }, acao[0])] : [])); sumir = setTimeout(() => $('#aviso').replaceChildren(), acao ? 8000 : 4000); };
const limpo = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, '-').trim().slice(0, 60) || 'arquivo';
const baixar = (nome, blob) => { const u = URL.createObjectURL(blob); h('a', { href: u, download: nome }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };

// ------------------------------------------------------------ guardar
const CH = 'rpgzitos-estudio';
const ler = () => { try { const l = JSON.parse(localStorage.getItem(CH) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
let guardadas = ler(), M = null, camp = null;
const gravar = () => { try { localStorage.setItem(CH, JSON.stringify(guardadas.slice(0, 40))); } catch { avisar('Não deu para guardar a missão neste navegador. Baixe os arquivos antes de fechar.'); } };
const salvar = () => { if (!M) return; guardadas = [M, ...guardadas.filter((x) => x.id !== M.id)]; gravar(); listar(); };
function listar() {
  $('#salvas').replaceChildren(...(guardadas.length ? [h('h2', {}, 'Missões guardadas'), ...guardadas.map((m) => h('div', {}, h('button', { class: 'ir', 'aria-current': String(m.id === M?.id), onclick: () => abrir(m) }, m.titulo), h('button', { class: 'texto', 'aria-label': `Apagar ${m.titulo}`, onclick: () => { const i = guardadas.indexOf(m); guardadas.splice(i, 1); gravar(); if (M?.id === m.id) { M = null; vazio(); } listar(); avisar('Missão apagada.', ['Desfazer', () => { guardadas.splice(i, 0, m); gravar(); listar(); }]); } }, 'Apagar')))] : []));
}

// ------------------------------------------------------------ artes
const figs = new Map();
const figura = (c) => { if (!D.img[c]) return Promise.resolve(null); if (!figs.has(c)) figs.set(c, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = D.img[c]; })); return figs.get(c); };
let artes = new Map(); // chave -> Promise<Blob>
const base = () => ({ elemento: M.elemento, sis: M.sis, lugar: M.lugar.id });
const PINTA = {
  capa: () => { const c = M.cenas.at(-1), a = M.ameacas[0]; return pintarCena({ ...base(), tipo: c.arte.tipo, s: M.capa || hash(M.id), hora: 'noite', local: c.n, ameacas: [a], qtd: 1, vultos: 3, capa: true, simbolo: true }, figura); },
  cena: (id) => { const c = M.cenas.find((x) => x.id === id); return pintarCena({ ...base(), tipo: c.arte.tipo, s: c.arte.s, hora: c.hora, local: c.n, ameacas: c.ameacas.map((a) => M.ameacas.find((x) => x.id === a)).filter(Boolean), qtd: c.qtd, simbolo: ['revelacao', 'confronto'].includes(c.ato) }, figura); },
  mapa: async (id) => { const c = M.cenas.find((x) => x.id === id); return pintarMapa({ ...base(), tipo: c.mapa.tipo, s: c.mapa.s, simbolo: M.sis === 'op' && c.ato === 'confronto' ? await figura(`rpg-op/elementos/${M.elemento}.webp`) : null }); },
  rosto: (id) => pintarRetrato(M.pessoas.find((x) => x.id === id), base(), figura),
  ameaca: (id) => pintarAmeaca(M.ameacas.find((x) => x.id === id), base(), figura),
  pista: (id) => pintarPista(M.pistas.find((x) => x.id === id), base(), figura),
};
let fila = Promise.resolve();
function arte(ch) {
  if (!artes.has(ch)) {
    const dono = M, [t, id] = ch.split(/:(.*)/s);
    // uma por vez, com respiro: a tela continua respondendo
    const p = fila.then(() => new Promise((ok) => setTimeout(ok))).then(async () => { if (M !== dono) return null; const c = await PINTA[t](id); return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9)); });
    fila = p.catch(() => {});
    artes.set(ch, p);
  }
  return artes.get(ch);
}
let urls = [];
function quadro(ch, cls, alt, nome, outra) {
  const img = h('img', { alt }), f = h('figure', { class: cls }, img);
  const por = () => arte(ch).then((b) => { if (!b || !f.isConnected) return; const u = URL.createObjectURL(b); urls.push(u); img.src = u; }).catch(() => avisar('Uma das artes não pôde ser desenhada. Tente “Outra versão”.'));
  f.append(h('div', { class: 'f' }, outra && h('button', { type: 'button', onclick: () => { outra(); artes.delete(ch); salvar(); por(); } }, 'Outra versão'), h('button', { type: 'button', onclick: async () => { const b = await arte(ch); if (b) baixar(`${limpo(nome)}.jpg`, b); } }, 'Baixar')));
  setTimeout(por);
  return f;
}

// ------------------------------------------------------------ som
const oficina = new Worker(URL.createObjectURL(new Blob([$('#oficina').textContent], { type: 'text/javascript' })));
const espera = new Map(), prontos = new Map();
let nPed = 0, ctx, mestre = {}, tocando = new Map();
oficina.onmessage = ({ data }) => { const e = espera.get(data.id); espera.delete(data.id); data.err ? e[1](new Error(data.err)) : e[0](data.a); };
// guarda só os últimos: cada música ocupa uns 13 MB
const compor = (tipo, op) => { const ch = tipo + JSON.stringify(op); if (!prontos.has(ch)) { const p = new Promise((ok, no) => { espera.set(++nPed, [ok, no]); oficina.postMessage({ id: nPed, tipo, op }); }); p.catch(() => prontos.delete(ch)); prontos.set(ch, p); if (prontos.size > 24) prontos.delete(prontos.keys().next().value); } return prontos.get(ch); };
const pedidoTrilha = (t) => ['musica', { humor: t.humor, elemento: M.elemento, s: t.s }];
const pedidoSom = (id, c) => ['som', { som: id, s: hash(M.id + c.id + id + (c.versao || '')), elemento: M.elemento, tam: M.ameacas[0]?.tam }];
function audio() {
  if (!ctx) { ctx = new AudioContext(); for (const [k, v] of [['musica', 0.7], ['som', 0.6]]) { mestre[k] = ctx.createGain(); mestre[k].gain.value = v; mestre[k].connect(ctx.destination); } }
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
const pararTudo = () => { for (const k of [...tocando.keys()]) parar(k); };
function botaoSom(ch, grupo, nome, pedido, repete, so) {
  return h('button', { type: 'button', class: 'som', 'data-som': ch, 'data-nome': nome, 'aria-label': so ? `Tocar ${nome}` : null, onclick: () => tocar(ch, grupo, nome, pedido(), repete) }, svg(IC.toca), so ? null : nome);
}
function pintarBotoes() {
  for (const b of document.querySelectorAll('[data-som]')) { const n = tocando.get(b.dataset.som); b.setAttribute('aria-pressed', String(!!n)); b.classList.toggle('carrega', !!n && !n.src); b.querySelector('path').setAttribute('d', !n ? IC.toca : n.src ? IC.para : IC.roda); }
  const t = $('#tocador'), l = [...tocando.values()]; t.hidden = !l.length; if (!l.length) return;
  const vol = (g, rot) => { const x = l.filter((n) => n.grupo === g); return x.length ? h('label', {}, h('span', {}, x.map((n) => n.nome + (n.src ? '' : ' (compondo)')).join(', ')), h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: mestre[g].gain.value, 'aria-label': rot, oninput: (e) => mestre[g].gain.setTargetAtTime(+e.target.value, ctx.currentTime, 0.03) })) : null; };
  if (!t.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') t.replaceChildren(...[vol('musica', 'Volume da música'), vol('som', 'Volume dos sons'), h('button', { type: 'button', onclick: pararTudo }, 'Parar tudo')].filter(Boolean));
}

// ------------------------------------------------------------ missão na tela
const texto = (tag, cls, obj, campo, mudou) => h(tag, { class: cls, contenteditable: 'plaintext-only', spellcheck: 'false', role: 'textbox', 'aria-label': 'Editar texto', onkeydown: (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); } }, onblur: (e) => { const v = e.target.textContent.trim(), antes = obj[campo]; if (!v) return void (e.target.textContent = antes); if (v === antes) return; obj[campo] = v; mudou?.(antes, v); salvar(); } }, obj[campo]);
// trocar o nome de alguém troca em todos os textos da missão
function renomear(antes, novo) { const troca = (o) => { for (const k of Object.keys(o)) { if (k === 'op' || k === 'ideia') continue; if (typeof o[k] === 'string') o[k] = o[k].split(antes).join(novo); else if (o[k] && typeof o[k] === 'object') troca(o[k]); } }; troca(M); const y = scrollY; for (const k of [...artes.keys()]) if (k.startsWith('pista:')) artes.delete(k); mostrar(); scrollTo({ top: y, behavior: 'instant' }); }
const novaSemente = () => Math.floor(Math.random() * 4e9);

function mostrar() {
  urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
  document.body.style.setProperty('--el', corDe(M.elemento));
  const nome = (id) => M.pessoas.find((p) => p.id === id)?.n || M.ameacas.find((a) => a.id === id)?.n;
  const info = (t, k) => h('div', {}, h('h3', {}, t), texto('p', '', M, k));
  $('#palco').replaceChildren(
    h('section', { class: 'capa' }, (() => { const i = h('img', { alt: '' }); arte('capa').then((b) => { if (b && i.isConnected) { const u = URL.createObjectURL(b); urls.push(u); i.src = u; } }).catch(() => {}); return i; })(), h('div', {}, texto('h1', '', M, 'titulo'), texto('p', '', M, 'resumo'))),
    h('div', { class: 'acoes' }, h('nav', { 'aria-label': 'Partes da missão' }, [['cenas', 'Cenas'], ['pessoas', 'Personagens'], ['ameacas', 'Ameaças'], ['pistas', 'Pistas'], ['trilha', 'Trilha']].map(([i, n]) => h('a', { href: '#' + i }, n))),
      h('button', { type: 'button', onclick: () => gerar(M.op) }, 'Sortear outra'), h('button', { type: 'button', onclick: tudoZip }, 'Baixar tudo'), h('button', { type: 'button', class: 'primary', onclick: levar }, 'Levar para a mesa')),
    h('section', { class: 'bloco' }, h('h2', {}, 'Só para o Mestre'), h('div', { class: 'segredo' }, info('O que está acontecendo', 'verdade'), info('Como o grupo entra', 'gancho'), info('Se demorarem', 'prazo'), info('Reviravolta', 'virada'))),
    h('section', { class: 'bloco', id: 'cenas' }, h('h2', {}, 'Cenas'), M.cenas.map((c, i) => h('article', { class: 'cena' },
      h('div', { class: 'lado2' }, quadro('cena:' + c.id, 'r169', `Arte da cena ${c.n}`, `Cena ${i + 1} ${c.n}`, () => (c.arte.s = novaSemente())), quadro('mapa:' + c.id, 'r32', `Mapa da cena ${c.n}`, `Mapa ${i + 1} ${c.n}`, () => (c.mapa.s = novaSemente()))),
      h('div', {}, h('h3', {}, `${i + 1}. `, texto('span', '', c, 'n')), h('p', { class: 'quando' }, `${c.atoNome}, ${c.hora}. ${M.elNome}.`), texto('p', 'leitura', c, 'leitura'), h('h4', {}, 'Para o Mestre'), texto('p', 'mestre', c, 'mestre'),
        c.banco?.length ? [h('h4', {}, 'Das suas ideias'), h('div', { class: 'suas' }, c.banco.map((b) => h('p', {}, b.n && h('b', {}, b.n + '. '), b.x)))] : null,
        h('h4', {}, 'Testes'), h('p', { class: 'mestre' }, c.testes.map((t) => `${t.n} DT ${t.dt}`).join(', ')), (c.pessoas.length || c.ameacas.length) ? [h('h4', {}, 'Quem está aqui'), h('p', { class: 'gente' }, [...c.pessoas.map(nome), ...c.ameacas.map((a) => (c.qtd > 1 ? `${c.qtd}x ` : '') + nome(a))].map((x) => h('span', {}, x)))] : null,
        h('h4', {}, 'Sons do lugar'), h('div', { class: 'sons' }, c.sons.map((s) => botaoSom(`${c.id}:${s}`, 'som', somNome(s), () => pedidoSom(s, c), somRepete(s)))))))),
    h('section', { class: 'bloco', id: 'pessoas' }, h('h2', {}, 'Personagens'), h('div', { class: 'grade' }, M.pessoas.map((p) => h('article', { class: 'ficha' }, quadro('rosto:' + p.id, 'r45', `Retrato de ${p.n}`, p.n, () => (p.arte = novaSemente())), texto('h3', '', p, 'n', renomear), h('p', { class: 'papel' }, `${p.rotulo}, ${p.oficio}. ${p.origem}.`), h('p', {}, `Tem ${p.aparencia}. ${p.jeito[0].toUpperCase() + p.jeito.slice(1)}.`), texto('p', 'seg', p, 'segredo'), p.nota && h('p', { class: 'suas' }, p.nota))))),
    h('section', { class: 'bloco', id: 'ameacas' }, h('h2', {}, 'Ameaças do RPGzitos'), h('div', { class: 'grade' }, M.ameacas.map((a) => h('article', { class: 'ficha' }, quadro('ameaca:' + a.id, 'r45', `Imagem de ${a.n}`, a.n), h('h3', {}, a.n), h('p', { class: 'papel' }, `${a.papel}. ${a.porque}`), h('dl', {}, [a.nd ? ['VD', a.nd] : null, ['PV', a.pv], ['Defesa', a.def], a.vul ? ['Fraqueza', a.vul] : null, ['Ataques', a.atk.join('; ') || 'nenhum'], a.hab.length ? ['Habilidades', a.hab.join(', ')] : null].filter(Boolean).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, String(v))])), a.x && h('p', {}, a.x))))),
    h('section', { class: 'bloco', id: 'pistas' }, h('h2', {}, 'Pistas para mostrar aos jogadores'), h('div', { class: 'grade' }, M.pistas.map((k) => h('article', { class: 'ficha' }, quadro('pista:' + k.id, 'rp', `Pista: ${k.n}`, 'Pista ' + k.n), h('h3', {}, k.n), h('p', { class: 'papel' }, `Em: ${M.cenas.find((c) => c.id === k.cena)?.n}`), texto('p', '', k, 'x', () => { artes.delete('pista:' + k.id); mostrarQuadro('pista:' + k.id); }))))),
    h('section', { class: 'bloco', id: 'trilha' }, h('h2', {}, 'Trilha'), M.trilha.map((t) => h('div', { class: 'faixa' }, botaoSom('t:' + t.id, 'musica', t.n, () => pedidoTrilha(t), true, true), h('div', {}, h('b', {}, t.n), h('p', {}, t.uso)), h('div', { class: 'f' }, h('button', { type: 'button', onclick: () => { parar('t:' + t.id); t.s = novaSemente(); salvar(); tocar('t:' + t.id, 'musica', t.n, pedidoTrilha(t), true); } }, 'Outra versão'), h('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { baixar(`${limpo(M.titulo)} - ${limpo(t.n)}.wav`, new Blob([wav(await compor(...pedidoTrilha(t)))], { type: 'audio/wav' })); } catch { avisar('Não deu para compor essa música. Tente de novo.'); } b.disabled = false; } }, 'Baixar'))))),
  );
  pintarBotoes();
}
const mostrarQuadro = (ch) => arte(ch).then((b) => { const i = [...document.querySelectorAll('figure img')].find((x) => x.alt === `Pista: ${M.pistas.find((k) => 'pista:' + k.id === ch)?.n}`); if (b && i) { const u = URL.createObjectURL(b); urls.push(u); i.src = u; } });

function abrir(m) { pararTudo(); artes = new Map(); M = m; preencher(m.op); mostrar(); listar(); scrollTo({ top: 0, behavior: 'instant' }); if (innerWidth < 821) $('#palco').scrollIntoView(); }
function gerar(op) { const s = novaSemente().toString(36); const m = criarMissao(D, op, s, banco); m.id = 'm' + s; m.criada = Date.now(); abrir(m); salvar(); }

// ------------------------------------------------------------ levar embora
const b64 = async (b) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
let ocupado = false;
const comEspera = (f) => async (e) => { if (ocupado) return; ocupado = true; const b = e.currentTarget, t = b.textContent, dono = M; b.disabled = true; try { await f((x) => (b.textContent = x), () => { if (M !== dono) throw new Error('troca'); }); } catch (x) { avisar(x.message === 'troca' ? 'Parei: você abriu outra missão.' : 'Não deu para montar o arquivo. Tente de novo.'); } b.disabled = false; b.textContent = t; ocupado = false; };
const levar = comEspera(async (diz, confere) => {
  diz('Preparando…');
  const img = {}, por = async (ch, blob) => { confere(); if (blob) img[ch] = { type: 'image/jpeg', data: await b64(blob) }; };
  for (const c of M.cenas) { await por('mapa:' + c.id, await arte('mapa:' + c.id)); await por('cena:' + c.id, await arte('cena:' + c.id)); }
  for (const k of M.pistas) await por('pista:' + k.id, await arte('pista:' + k.id));
  for (const p of M.pessoas) { const i = await createImageBitmap(await arte('rosto:' + p.id)), c = h('canvas', { width: 256, height: 256 }); c.getContext('2d').drawImage(i, 110, 110, 420, 420, 0, 0, 256, 256); await por('rosto:' + p.id, await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88))); }
  const brutos = M.sis === 'd2t' ? Object.fromEntries(M.ameacas.map((a) => [a.id, D.d2t.monsters.find((x) => x.n === a.n)])) : {};
  baixar(`RPGzitos ${limpo(M.titulo)}.json`, new Blob([JSON.stringify(campanha(M, img, brutos))], { type: 'application/json' }));
  avisar('Arquivo pronto. No RPGzitos, abra a mesa e use Importar campanha.');
});
const tudoZip = comEspera(async (diz, confere) => {
  const L = [['missao.md', new TextEncoder().encode(missaoTexto(M))]], bytes = async (b) => new Uint8Array(await b.arrayBuffer());
  const im = [['capa', 'capa'], ...M.cenas.flatMap((c, i) => [['cena:' + c.id, `cenas/${i + 1} ${limpo(c.n)}`], ['mapa:' + c.id, `mapas/${i + 1} ${limpo(c.n)}`]]), ...M.pessoas.map((p) => ['rosto:' + p.id, `personagens/${limpo(p.n)}`]), ...M.ameacas.map((a) => ['ameaca:' + a.id, `ameacas/${limpo(a.n)}`]), ...M.pistas.map((k) => ['pista:' + k.id, `pistas/${k.id} ${limpo(k.n)}`])];
  const so = [...M.trilha.map((t) => [pedidoTrilha(t), `musicas/${limpo(t.n)}`]), ...M.cenas.flatMap((c, i) => c.sons.map((s) => [pedidoSom(s, c), `sons/${i + 1} ${limpo(somNome(s))}`]))], n = im.length + so.length;
  for (const [i, [ch, nome]] of im.entries()) { diz(`${i + 1} de ${n}`); const b = await arte(ch); confere(); L.push([nome + '.jpg', await bytes(b)]); }
  for (const [i, [p, nome]] of so.entries()) { diz(`${im.length + i + 1} de ${n}`); const a = await compor(...p); confere(); L.push([nome + '.wav', wav(a)]); }
  baixar(`${limpo(M.titulo)}.zip`, zip(L));
});

// ------------------------------------------------------------ formulário
const opcoes = (sel, l) => $(sel).replaceChildren(...l.map(([v, t]) => h('option', { value: v }, t)));
const elementos = () => { const v = $('#fElem').value; opcoes('#fElem', [['', 'Pela ideia'], ...ELEMENTOS[$('#fSis').value]]); $('#fElem').value = v; if ($('#fElem').selectedIndex < 0) $('#fElem').value = ''; };
opcoes('#fSis', SISTEMAS); opcoes('#fNivel', NIVEIS); $('#fNivel').value = 'medio'; elementos(); $('#fSis').onchange = elementos;
function mostrarCamp() { $('#camp').replaceChildren(...(camp ? [h('span', { title: camp.nome }, `${camp.nome || 'Campanha'} (${camp.herois.length} personagens, ${camp.diario.length} registros)`), h('button', { type: 'button', class: 'texto', onclick: () => { camp = null; mostrarCamp(); } }, 'Tirar')] : [h('button', { type: 'button', onclick: () => $('#fCamp').click() }, 'Escolher arquivo exportado')])); }
$('#fCamp').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 90 * 1024 * 1024) return avisar('O arquivo é grande demais.'); const r = lerCampanha(await f.text()); if (r.err) return avisar(r.err); camp = r; $('#fSis').value = r.sis; elementos(); mostrarCamp(); };
function preencher(op) { $('#fTexto').value = op.ideia || ''; $('#fSis').value = op.sis || 'op'; elementos(); $('#fElem').value = op.elemento || ''; $('#fNivel').value = op.nivel || 'medio'; $('#fCenas').value = op.cenas || 4; camp = op.campanha || null; mostrarCamp(); }
$('#ideia').onsubmit = (e) => { e.preventDefault(); gerar({ ideia: $('#fTexto').value, sis: $('#fSis').value, elemento: $('#fElem').value, nivel: $('#fNivel').value, cenas: +$('#fCenas').value, campanha: camp }); };
function vazio() {
  const ex = [['op', 'Crianças somem num hospital abandonado em Curitiba. O Dr. Augusto Reis fazia rituais de sangue no porão.', 5], ['op', 'Um navio sem tripulação aparece no porto, com o rádio repetindo o nome dos agentes.', 4], ['d2t', 'Lobos cercam uma vila no inverno, e as pegadas levam às ruínas de um castelo.', 4]];
  $('#palco').replaceChildren(h('div', { class: 'vazio' }, h('h1', {}, 'Escreva a ideia e receba a missão pronta para a mesa'), h('p', {}, `Cenas, personagens, mapas, pistas, música e sons saem das ${D.op.ameacas.length + D.hb.ameacas.length} ameaças, ${D.op.rituais.length} rituais e ${D.d2t.monsters.length} criaturas do RPGzitos. Tudo é feito neste computador, sem internet e sem custo.`), h('div', { class: 'exemplos' }, ex.map(([sis, ideia, cenas]) => h('button', { type: 'button', onclick: () => gerar({ sis, ideia, cenas, nivel: 'medio', elemento: '', campanha: null }) }, ideia)))));
}

// ------------------------------------------------------------ banco de ideias (IndexedDB: cabe muito mais que o localStorage)
let banco = null;
const idb = (modo, f) => new Promise((ok, no) => { const a = indexedDB.open(CH, 1); a.onupgradeneeded = () => a.result.createObjectStore('b'); a.onerror = () => no(a.error); a.onsuccess = () => { const t = a.result.transaction('b', modo), q = f(t.objectStore('b')); t.oncomplete = () => { a.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { a.result.close(); no(t.error); }; }; });
async function trocarBanco(l) { banco = l.length ? indexar(l) : null; mostrarBanco(); try { await idb('readwrite', (s) => s.put(l, 'ideias')); return true; } catch { avisar('As ideias valem só até fechar: este navegador não deixou guardar.'); return false; } }
const conta = (n) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'ideia' : 'ideias'}`;
function mostrarBanco() { const n = banco?.ideias.length; $('#banco').replaceChildren(...(n ? [h('span', {}, conta(n)), h('button', { type: 'button', onclick: verBanco }, 'Ver')] : []), h('button', { type: 'button', onclick: () => $('#fBanco').click() }, n ? 'Importar mais' : 'Importar suas ideias')); }
$('#fBanco').onchange = async (e) => {
  const fs = [...e.target.files]; e.target.value = '';
  let l = banco?.ideias || [], novas = 0, erro = '';
  for (const f of fs) {
    if (f.size > 60 * 1024 * 1024) { erro = `“${f.name}” é grande demais (passa de 60 MB).`; continue; }
    const b = await f.arrayBuffer(); let t = new TextDecoder().decode(b); if (t.includes('\ufffd')) t = new TextDecoder('windows-1252').decode(b); // CSV salvo pelo Excel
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
mostrarBanco(); idb('readonly', (s) => s.get('ideias')).then((l) => { if (l?.length && !banco) { banco = indexar(l); mostrarBanco(); } }).catch(() => {});
mostrarCamp(); vazio(); listar();
