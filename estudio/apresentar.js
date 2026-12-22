// Modo apresentação: o Mestre escolhe o que aparece, e os jogadores veem só a imagem, sem segredos nem botões.
// A tela dos jogadores pode ser uma segunda janela (TV, monitor, transmissão) ou esta mesma tela, cheia.
import { h } from './tela.js';
import { botaoOuvir, narrador, calar, falasDe, descreverVoz } from './vozes.js';
import { EFEITOS, efeitosDe, animar } from './vivo.js';

const CLIMA = { chegada: 'exploracao', testemunha: 'exploracao', investigacao: 'exploracao', perseguicao: 'confronto', revelacao: 'tensao', confronto: 'confronto' };
export const trilhaDa = (M, c) => M.trilha.find((t) => t.humor === (CLIMA[c.ato] || 'tensao')) || M.trilha[0];

// tudo o que pode ser mostrado, na ordem da missão. aviso: contém surpresa, o nome não vai para a tela
export function quadros(M) {
  const l = [{ g: 'Abertura', ch: 'capa', n: 'Capa', legenda: M.titulo }];
  for (const [i, c] of M.cenas.entries()) {
    const g = `${i + 1}. ${c.n}`;
    if (c.momento) l.push({ g, c, ch: 'momento:' + c.id, n: 'Personagens na cena', legenda: c.n });
    l.push({ g, c, ch: 'fundo:' + c.id, n: 'O lugar', legenda: c.n }, { g, c, ch: 'mapa:' + c.id, n: 'O mapa', legenda: c.n, inteira: true });
    if (c.ameacas.length) l.push({ g, c, ch: 'cena:' + c.id, n: 'Com a ameaça', legenda: '', aviso: true });
    for (const k of M.pistas.filter((x) => x.cena === c.id)) l.push({ g, c, ch: 'pista:' + k.id, n: `Pista: ${k.n}`, legenda: '', inteira: true });
  }
  for (const p of M.pessoas) l.push({ g: 'Personagens', ch: 'rosto:' + p.id, n: p.n, legenda: p.n, inteira: true });
  for (const i of M.itens || []) l.push({ g: 'Itens', ch: 'item:' + i.id, n: i.n, legenda: i.n, inteira: true });
  for (const a of M.ameacas) l.push({ g: 'Ameaças', ch: 'ameaca:' + a.id, n: a.n, legenda: '', inteira: true, aviso: true });
  return l;
}

// onde a imagem aparece; serve para a prévia do Mestre e para a janela dos jogadores
function palco(doc, ligados, elemento) {
  const mk = (cls) => { const e = doc.createElement('div'); e.className = cls; return e; }, e = mk('projecao'), leg = mk('legenda'), ar = doc.createElement('canvas'); ar.className = 'ar'; ar.setAttribute('aria-hidden', 'true'); e.append(ar, leg); let atual = null, lugar = false;
  const parar = animar(ar, () => (lugar ? ligados() : new Set()), elemento, doc.defaultView);
  const zoom = () => atual?.classList.toggle('zoom', lugar && ligados().has('zoom'));
  return { e, parar, zoom, por(url, inteira, texto) {
    lugar = !!url && !inteira; // pista, mapa e retrato ficam parados, para dar para ler
    leg.textContent = texto || ''; leg.hidden = !texto; const velho = atual; atual = null;
    if (url) { const q = mk('quadroP' + (inteira ? ' inteira' : '')), i = doc.createElement('img'); i.alt = texto || ''; i.src = url; if (inteira) { const f = doc.createElement('img'); f.className = 'borrao'; f.alt = ''; f.src = url; q.append(f); } q.append(i); e.insertBefore(q, ar); atual = q; zoom(); i.decode().catch(() => {}).then(() => q.classList.add('chegou')); }
    if (velho) { velho.classList.add('saiu'); setTimeout(() => velho.remove(), 700); }
  } };
}
const CSS_JOGADORES = 'html,body{margin:0;height:100%;background:#000;overflow:hidden}body>.projecao{position:fixed;inset:0;border-radius:0}';

let janela = null;
export function apresentar(M, ctx) {
  const dlg = document.getElementById('apresentar'), L = quadros(M), urls = new Map(), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, porCena = new Map(); let vivos = new Set();
  const ligados = () => vivos, previa = palco(document, ligados, M.elemento); let k = -1, preto = false, nomes = true, musica = true, fora = null, conta = 0, luz = null;
  const url = async (q) => { if (!urls.has(q.ch)) urls.set(q.ch, ctx.arte(q.ch).then((b) => b && URL.createObjectURL(b))); return urls.get(q.ch); };
  const alvos = () => [previa, ...(fora && janela && !janela.closed ? [fora] : [])];
  // cada cena lembra os efeitos que o Mestre deixou
  const efeitos = h('div', { class: 'sons', role: 'group', 'aria-label': 'Cena viva' });
  function ares(c) {
    const ch = c?.id || ''; if (!porCena.has(ch)) porCena.set(ch, new Set(calmo ? [] : efeitosDe(M, c))); vivos = porCena.get(ch);
    efeitos.replaceChildren(...EFEITOS.map(([id, n]) => h('button', { type: 'button', 'aria-pressed': String(vivos.has(id)), onclick: (e) => { vivos.has(id) ? vivos.delete(id) : vivos.add(id); e.currentTarget.setAttribute('aria-pressed', String(vivos.has(id))); alvos().forEach((a) => a.zoom()); } }, n)));
  }
  async function atualizar() {
    const n = ++conta, q = L[k], u = q && !preto ? await url(q).catch(() => null) : null; if (n !== conta) return;
    for (const a of alvos()) a.por(u, q?.inteira, u && nomes ? q.legenda : '');
    botoes.forEach((b, i) => b.setAttribute('aria-current', String(i === k))); bPreto.setAttribute('aria-pressed', String(preto)); agora.textContent = preto ? 'Tela preta' : q ? `Mostrando: ${q.n}` : 'Nada na tela';
    if (L[k + 1]) url(L[k + 1]).catch(() => {});
  }
  function mostrar(i) {
    if (i < 0 || i >= L.length) return; const antes = L[k]?.c; k = i; preto = false; const c = L[k].c; ares(c); atualizar(); notas(c);
    if (c && c !== antes && musica) { const t = trilhaDa(M, c); ctx.garantir(M, t); }
    if (!cheia.contains(previa.e)) botoes[k].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  // o próximo passo pula o que é surpresa: a ameaça só aparece quando o Mestre toca nela
  const anda = (d) => { let i = k + d; while (L[i]?.aviso) i += d; mostrar(i); }, trocaPreto = () => { preto = !preto; atualizar(); };
  // quem está na cena fala com um toque; o texto fica só com o Mestre
  const falasDaqui = (c) => c.pessoas.map((id) => M.pessoas.find((p) => p.id === id)).filter(Boolean).flatMap((p) => { p.voz ||= { d: descreverVoz(p) }; p.falas ||= falasDe(M, p); return [h('h3', {}, p.n), ...p.falas.filter((f) => f.x.trim()).map((f) => h('div', { class: 'falaA' }, botaoOuvir(p.voz, () => f, ctx), h('p', {}, f.x)))]; });
  const painel = h('div', { class: 'notas' }), sons = h('div', { class: 'sons' });
  function notas(c) {
    painel.replaceChildren(...(c ? [h('h3', {}, 'Leia para o grupo'), h('p', { class: 'leitura' }, c.leitura), h('div', { class: 'linha' }, botaoOuvir(narrador(M), () => ({ ...c.narra, x: c.leitura }), ctx, 'Narrar')), ...falasDaqui(c), h('h3', {}, 'Só você vê'), h('p', {}, c.mestre)] : [h('p', {}, 'Escolha uma cena para ver o texto de leitura e as suas anotações.')]));
    sons.replaceChildren(...M.trilha.map((t) => ctx.botaoSom('t:' + t.id, 'musica', t.n, () => ctx.pedidoTrilha(t, M), true)), ...(c ? c.sons.map((s) => ctx.botaoDoLugar(s, c)) : [])); ctx.pintarBotoes();
  }
  const botoes = L.map((q, i) => { const im = h('img', { alt: '', loading: 'lazy' }), b = h('button', { type: 'button', class: 'mini' + (q.aviso ? ' surpresa' : ''), onclick: () => mostrar(i) }, im, h('span', {}, q.n)); b.dataset.i = i; return b; });
  const olho = new IntersectionObserver((es) => es.forEach((x) => { if (!x.isIntersecting) return; olho.unobserve(x.target); url(L[+x.target.dataset.i]).then((u) => u && (x.target.querySelector('img').src = u)).catch(() => {}); }), { rootMargin: '200px' });
  const grupos = [...new Set(L.map((q) => q.g))].map((g) => h('section', {}, h('h3', {}, g), h('div', { class: 'minis' }, L.flatMap((q, i) => (q.g === g ? [botoes[i]] : [])))));

  const agora = h('p', { role: 'status', class: 'dica' }), bPreto = h('button', { type: 'button', onclick: trocaPreto }, 'Tela preta');
  const marca = (t, v, f) => h('label', { class: 'marcar' }, h('input', { type: 'checkbox', checked: v, onchange: (e) => f(e.target.checked) }), t);
  const bFora = h('button', { type: 'button', class: 'primary', onclick: () => {
    if (janela && !janela.closed) return janela.focus();
    try { janela = window.open('', 'jogadores', 'width=1280,height=720'); } catch { janela = null; }
    if (!janela) { avisa.textContent = 'Aqui não dá para abrir outra janela. Use a tela cheia.'; return; }
    const d = janela.document; d.title = 'RPGzitos Studio: jogadores'; d.head.replaceChildren(); for (const s of [document.querySelector('style').textContent, CSS_JOGADORES]) { const e = d.createElement('style'); e.textContent = s; d.head.append(e); }
    d.body.replaceChildren(); d.body.className = 'jogadores'; fora = palco(d, ligados, M.elemento); d.body.append(fora.e); d.addEventListener('keydown', teclas); d.addEventListener('dblclick', () => (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => {}));
    avisa.textContent = 'Leve a janela nova para a TV ou transmita só ela. Dois cliques nela deixam a tela cheia.'; atualizar();
  } }, 'Abrir a tela dos jogadores'), avisa = h('p', { class: 'dica', role: 'status' });

  // esta tela, cheia: a imagem ocupa tudo e os botões aparecem só quando alguém toca
  const cheia = h('div', { class: 'cheia', hidden: true }), casa = h('div', { class: 'casa' }, previa.e); let some;
  const cmd = h('div', { class: 'cmd' }, h('button', { type: 'button', onclick: () => anda(-1) }, 'Anterior'), h('button', { type: 'button', onclick: trocaPreto }, 'Tela preta'), h('button', { type: 'button', onclick: () => sairCheia() }, 'Voltar ao painel'), h('button', { type: 'button', onclick: () => anda(1) }, 'Próxima'));
  const revelar = () => { cmd.classList.add('a'); clearTimeout(some); some = setTimeout(() => cmd.classList.remove('a'), 2600); };
  cheia.addEventListener('click', (e) => { if (!cmd.contains(e.target) && cmd.classList.contains('a')) return cmd.classList.remove('a'); revelar(); }); cheia.addEventListener('mousemove', revelar); cheia.append(cmd);
  const entrarCheia = async () => { if (k < 0) mostrar(0); cheia.prepend(previa.e); cheia.hidden = false; revelar(); try { await dlg.requestFullscreen(); } catch { /* sem permissão: a imagem cobre a página do mesmo jeito */ } try { luz = await navigator.wakeLock?.request('screen'); } catch { /* o aparelho decide */ } };
  const sairCheia = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); luz?.release?.().catch(() => {}); luz = null; cheia.hidden = true; casa.append(previa.e); };
  const teclas = (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); anda(1); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); anda(-1); } else if (e.key === 'b' || e.key === 'B') trocaPreto();
  };
  const aoSair = () => { if (!document.fullscreenElement && !cheia.hidden) sairCheia(); };
  dlg.onkeydown = teclas; dlg.oncancel = (e) => { if (!cheia.hidden) { e.preventDefault(); sairCheia(); } }; document.addEventListener('fullscreenchange', aoSair);
  dlg.onclose = () => { conta++; calar(); previa.parar(); fora?.parar(); if (!cheia.hidden) sairCheia(); document.removeEventListener('fullscreenchange', aoSair); olho.disconnect(); if (janela && !janela.closed) janela.close(); janela = null; fora = null; for (const p of urls.values()) p.then((u) => u && URL.revokeObjectURL(u)).catch(() => {}); dlg.replaceChildren(); };
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'aTit' }, 'Apresentar'), bFora, h('button', { type: 'button', onclick: entrarCheia }, 'Tela cheia aqui'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')),
    h('div', { class: 'mestre2' }, h('div', { class: 'agora' }, casa, h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => anda(-1) }, 'Anterior'), h('button', { type: 'button', onclick: () => anda(1) }, 'Próxima'), bPreto, agora), avisa, h('div', { class: 'opcoesA' }, marca('Mostrar o nome do lugar e das pessoas', nomes, (v) => { nomes = v; atualizar(); }), marca('Tocar a música de cada cena', musica, (v) => (musica = v))), h('h3', { class: 'viva' }, 'Cena viva'), efeitos, h('h3', { class: 'viva' }, 'Música e sons'), sons, painel), h('div', { class: 'roteiro' }, grupos)), cheia);
  ares(null); notas(null); atualizar(); dlg.showModal(); botoes.forEach((b) => olho.observe(b));
}
