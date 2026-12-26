// Ordem 2: o quadro da investigação. Cores e ícones de cada perícia, as linhas de ferramenta e as imagens presas no
// quadro. As regras (quem descobriu o quê) ficam em mec.js; aqui só o que um ponto guarda e como ele aparece.
//
// Ponto de interesse (rpgd t 'o2poi'), além de título, descrição, notas e grupo:
//   rows  [{ sk, dt, x, ctx, un, fs }]   ctx: contexto que precisa vir antes (cadeado); un: o Mestre já abriu o cadeado
//   tools [{ t, x, fs }]                 o que cada ferramenta do Compêndio mostra ali
//   imgs  [{ f, x, hid }]                imagens no cartão; hid: só o Mestre vê
//   pin   1                              cartão que é só imagem, sem investigação
//   fs    [{ f, k, n }]                  imagem ('img') ou áudio ('aud') entregue junto com a pista
// Chave de uma pista: 'ponto#linha' ou 'ponto#t:ferramenta'.
import { TOOLS, TOOL_BY } from './compendio.js';

const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const SK = /^[a-z]+(:[a-z]+)?$/;
const dtOf = (v) => (Number.isFinite(+v) && +v ? Math.min(30, Math.max(1, Math.trunc(+v))) : 6);

// file: troca a chave do arquivo (exportar e importar); sem arquivo, o item sai
const cleanFiles = (l, file) => list(l, 3).map((a) => { const f = typeof a?.f === 'string' && a.f ? file(a.f) || '' : ''; return f ? { f, k: a.k === 'aud' ? 'aud' : 'img', n: str(a.n, 60) } : null; }).filter(Boolean);
export function cleanPoi(e, file = (x) => x) {
  const more = (r) => { const fs = cleanFiles(r?.fs, file); return fs.length ? { fs } : {}; };
  const rows = list(e?.rows, 12).map((r) => ({ sk: SK.test(r?.sk) ? r.sk : 'percepcao', dt: dtOf(r?.dt), x: str(r?.x, 800), ...(str(r?.ctx, 120).trim() ? { ctx: str(r.ctx, 120).trim(), ...(r.un ? { un: 1 } : {}) } : {}), ...more(r) })).filter((r) => r.x.trim());
  const seen = new Set();
  const tools = list(e?.tools, 8).filter((t) => Object.hasOwn(TOOL_BY, t?.t) && !seen.has(t.t) && seen.add(t.t)).map((t) => ({ t: t.t, x: str(t.x, 800), ...more(t) })).filter((t) => t.x.trim() || t.fs);
  const imgs = list(e?.imgs, 6).map((i) => { const f = typeof i?.f === 'string' && i.f ? file(i.f) || '' : ''; return f ? { f, x: str(i.x, 120), ...(i.hid ? { hid: 1 } : {}) } : null; }).filter(Boolean);
  return { rows, ...(tools.length ? { tools } : {}), ...(imgs.length ? { imgs } : {}), ...(e?.pin ? { pin: 1 } : {}) };
}
// todos os arquivos de um ponto (para os jogadores já irem baixando)
export const poiFiles = (e) => [...new Set([...(e?.imgs || []), ...[...(e?.rows || []), ...(e?.tools || [])].flatMap((r) => r.fs || [])].map((x) => x?.f).filter(Boolean))];

// uma pista pela chave: { poi, tool, row } ou null. Ferramenta sem linha no ponto: não reage
export function clueOf(byId, key) {
  const at = String(key).lastIndexOf('#');
  const poi = byId.get(key.slice(0, at)), k = key.slice(at + 1);
  if (!poi) return null;
  if (k.startsWith('t:')) {
    const tool = TOOL_BY[k.slice(2)];
    return tool ? { key, poi, tool, row: (poi.tools || []).find((t) => t.t === tool.id) || { t: tool.id, x: 'Sem reação.' } } : null;
  }
  const row = /^\d+$/.test(k) ? poi.rows?.[+k] : null;
  return row ? { key, poi, row } : null;
}
// perícias que o jogador pode usar no ponto: o que ainda espera um contexto não aparece
export const skillsOf = (poi) => [...new Set((poi.rows || []).filter((r) => !r.ctx || r.un).map((r) => r.sk))];

// cor e ícone de cada perícia no quadro
const LOOK = {
  percepcao: ['#a9e8ae', 'eye'], medicina: ['#b5b0cf', 'activity'], inspecionar: ['#ecdf9f', 'search'], ocultismo: ['#d5abca', 'moon'], aptidao: ['#a2d8d2', 'book'], tecnologia: ['#a0c8e2', 'server'],
  intuicao: ['#f5cba9', 'brain'], carisma: ['#efb4ad', 'message-square'], enganacao: ['#e2b3c4', 'user'], crime: ['#c9c2a6', 'lock'], sobrevivencia: ['#c3d89c', 'tent'], maquinas: ['#bcc6cf', 'settings'], disciplina: ['#cfc4ea', 'shield'],
};
export const skLook = (sk) => LOOK[String(sk).split(':')[0]] || ['#d9d0bd', 'search'];

export function installQuadro(T, { gm, btn }) {
  const { h, api, ic, me } = T;
  const owner = () => api.gm();
  const thumb = (f, alt = '') => { const i = h('img', { alt, loading: 'lazy', draggable: false }); api.fileUrl(f, owner()).then((u) => u && (i.src = u)); return i; };
  const open = (f, t = '') => T.modal(t || 'Imagem', h('div', 'o2-qbig', thumb(f, t)), { wide: true });
  const show = (k, f, t) => T.telaShow?.({ k, t, x: '', f, to: [] });
  // arquivos de uma pista: imagem abre grande; áudio toca só para quem apertou
  const files = (fs) => (fs?.length ? h('div', 'o2-qfs', fs.map((a) => (a.k === 'aud' ? (() => {
    const p = h('audio', { controls: true, preload: 'none', 'aria-label': a.n || 'Áudio' });
    api.fileUrl(a.f, owner()).then((u) => u && (p.src = u));
    return h('div', 'o2-qaud', a.n ? h('small', null, a.n) : null, p, gm() ? btn('rt-chip', 'tv', 'Tocar para todos', () => show('aud', a.f, a.n || 'Áudio')) : null);
  })() : h('div', 'o2-qimg', h('button', { type: 'button', title: 'Ver maior', onclick: () => open(a.f, a.n) }, thumb(a.f, a.n || 'Imagem da pista')), a.n ? h('small', null, a.n) : null, gm() ? btn('rt-chip', 'tv', 'Mostrar na tela', () => show('img', a.f, a.n)) : null)))) : null);
  // imagens presas no cartão
  // imagem de cartão escondido também está escondida: mostrar a imagem mostra o cartão
  const mostrarImg = (poi, i, put) => { const hid = !poi.imgs[i].hid && !poi.hid; put({ ...(hid ? {} : { hid: false }), imgs: poi.imgs.map((y, j) => (j === i ? { f: y.f, x: y.x, ...(hid ? { hid: 1 } : {}) } : y)) }); };
  const imgs = (poi, put) => {
    const l = (poi.imgs || []).map((x, i) => [x, i]).filter(([x]) => gm() || !x.hid);
    return l.length ? h('div', 'o2-qimgs', l.map(([x, i]) => h('figure', { class: x.hid || poi.hid ? 'hid' : '' }, h('button', { type: 'button', title: 'Ver maior', onclick: () => open(x.f, x.x || poi.title) }, thumb(x.f, x.x || poi.title)), x.x ? h('figcaption', null, x.x) : null,
      gm() ? h('div', 'o2-qacts', btn('rt-chip' + (x.hid || poi.hid ? '' : ' on'), x.hid || poi.hid ? 'eye-off' : 'eye', x.hid || poi.hid ? 'Só você vê' : 'Todos veem', () => mostrarImg(poi, i, put), x.hid || poi.hid ? 'Clique para mostrar aos jogadores' : 'Clique para esconder dos jogadores'), btn('rt-chip', 'tv', 'Na tela', () => show('img', x.f, x.x || poi.title), 'Abrir grande na tela de todos')) : null))) : null;
  };

  // ---------- formulário
  const pickFile = (accept, cb) => {
    const i = h('input', { type: 'file', accept });
    i.onchange = async () => {
      const f = i.files[0];
      if (!f) return;
      const aud = /^audio\/(mpeg|ogg|wav|mp4|webm)$/.test(f.type), img = /^image\/(png|jpeg|webp|gif)$/.test(f.type);
      if (!img && !(aud && accept.includes('audio'))) return api.toast(accept.includes('audio') ? 'Use uma imagem (PNG, JPG, WEBP, GIF) ou um áudio (MP3, OGG, WAV)' : 'Use uma imagem PNG, JPG, WEBP ou GIF');
      if (f.size > (aud ? 25 : 8) * 1048576) return api.toast(aud ? 'O áudio passa de 25 MB' : 'A imagem passa de 8 MB');
      cb(await api.addFile(f), aud ? 'aud' : 'img', f.name.replace(/\.[^.]+$/, '').slice(0, 60));
    };
    i.click();
  };
  T.o2pickImg = (cb) => pickFile('image/*', cb);
  const filesForm = (r, draw) => h('div', 'o2-qff', (r.fs || []).map((a, i) => h('span', 'rt-chip', ic(a.k === 'aud' ? 'volume-2' : 'image'), h('input', { class: 'rt-in', value: a.n || '', maxLength: 60, placeholder: 'Nome', 'aria-label': 'Nome do arquivo', oninput: (e) => (a.n = e.target.value) }), btn('rt-ib', 'x', null, () => { r.fs.splice(i, 1); draw(); }, 'Tirar o arquivo'))),
    (r.fs || []).length < 3 ? btn('rt-chip', 'paperclip', 'Imagem ou áudio', () => pickFile('image/*,audio/*', (f, k, n) => { (r.fs ||= []).push({ f, k, n }); draw(); }), 'Aparece para o jogador junto com esta pista') : null);
  const toolsForm = (f, draw) => {
    const free = TOOLS.filter((t) => !f.tools.some((x) => x.t === t.id));
    return h('div', 'rt-fld', h('label', null, 'Ferramentas: o que cada uma mostra aqui'),
      h('small', 'muted', 'Ferramenta que não está na lista não reage.'),
      f.tools.map((r, i) => h('div', 'o2-poirow tl', h('b', null, ic(TOOL_BY[r.t].ic), TOOL_BY[r.t].n), h('textarea', { class: 'rt-in', rows: 2, maxLength: 800, placeholder: 'O que ela revela', oninput: (e) => (r.x = e.target.value) }, r.x), btn('rt-ib', 'x', null, () => { f.tools.splice(i, 1); draw(); }, 'Tirar a ferramenta'), filesForm(r, draw))),
      free.length ? h('div', 'rt-chips', free.map((t) => btn('rt-chip', t.ic, t.n, () => { f.tools.push({ t: t.id, x: '' }); draw(); }))) : null);
  };
  const imgsForm = (f, draw) => h('div', 'rt-fld', h('label', null, 'Imagens no quadro'),
    f.imgs.map((x, i) => h('div', 'o2-qif', thumb(x.f), h('input', { class: 'rt-in', value: x.x || '', maxLength: 120, placeholder: 'Legenda (opcional)', oninput: (e) => (x.x = e.target.value) }), h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!x.hid, onchange: (e) => (x.hid = e.target.checked ? 1 : 0) }), 'Só eu vejo'), btn('rt-ib', 'x', null, () => { f.imgs.splice(i, 1); draw(); }, 'Tirar a imagem'))),
    f.imgs.length < (f.pin ? 1 : 6) ? btn('rt-btn ghost sm', 'image', 'Imagem', () => T.o2pickImg((id) => { f.imgs.push({ f: id, x: '', ...(f.pin ? {} : { hid: 1 }) }); draw(); })) : null);

  // os aparelhos dos jogadores já buscam os arquivos do que está visível
  const got = new Set();
  let queue = Promise.resolve();
  const preload = (pois) => { if (me.id === owner()) return; for (const f of pois.flatMap(poiFiles)) if (!got.has(f)) { got.add(f); queue = queue.then(() => api.getBlob(f, owner())).then((b) => b || got.delete(f), () => got.delete(f)); } };
  return { files, imgs, filesForm, toolsForm, imgsForm, preload };
}
