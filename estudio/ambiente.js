// O mapa pronto para jogar: paredes, objetos, escuridão, névoa de guerra e membrana, no formato que as cenas do RPGzitos usam.
// As contas de visão são as mesmas da mesa (renderer/rpg/fog.js), para "Ver como jogador" mostrar o que vai acontecer lá.
import { ehOrdem } from './sistema.js';
import { fogEncode, fogLoad, fogVisible, MEMB } from '../renderer/rpg/fog.js';
import { planta, COLS, ROWS } from './mapa.js';
import { h, avisar } from './tela.js';

const N = COLS * ROWS, mascara = (l = []) => { const m = new Uint8Array(N); for (const i of l) if (i >= 0 && i < N) m[i] = 1; return m; };
const CAMADAS = ['w', 'o', 'k', 'n'];

// a planta vale enquanto o mapa for o desenhado, ou uma arte da IA feita por cima dele
export const temPlanta = (c) => !c.fotoMapa || c.plantaDe === c.fotoMapa;

// o que a missão sugere. ocupa: casas de parede e de objeto que o desenho do mapa marcou (mapa.js)
export function sugerido(c, sis, ocupa) {
  const fechado = ['interno', 'caverna'].includes(c.mapa.tipo), noite = c.hora !== 'fim de tarde', w = mascara(), o = mascara();
  if (temPlanta(c)) {
    if (fechado) planta(c.mapa.tipo, c.mapa.s).M.forEach((l, y) => l.forEach((v, x) => { if (!v) w[y * COLS + x] = 1; }));
    for (const i of ocupa?.w || []) w[i] = 1;
    for (const i of ocupa?.o || []) if (!w[i]) o[i] = 1;
  }
  return { w, o, k: mascara(), n: mascara(), nevoa: fechado, vis: 8, escuro: c.mapa.tipo === 'caverna' || (fechado && noite) || c.hora === 'madrugada' ? 'tudo' : 'nao', luz: fechado ? 4 : 6, memb: !ehOrdem(sis) ? 0 : { confronto: 2, revelacao: 1 }[c.ato] || 0, onde: 'tudo' };
}
export const abrir = (c, sis, ocupa) => (c.amb ? { ...c.amb, ...Object.fromEntries(CAMADAS.map((k) => [k, fogLoad({ c: COLS, b: c.amb[k] }, COLS, ROWS)])) } : sugerido(c, sis, ocupa));
export const fechar = (a) => ({ ...a, ...Object.fromEntries(CAMADAS.map((k) => [k, fogEncode(a[k])])) });
// do jeito que o arquivo de campanha guarda cada cena
export const paraMesa = (a) => ({
  blk: { c: COLS, w: fogEncode(a.w), o: fogEncode(a.o) },
  fog: { on: a.nevoa, area: 'all', vis: a.vis, mem: true, c: COLS, b: '', m: '' },
  dark: { on: a.escuro !== 'nao', area: a.escuro === 'pintado' ? 'paint' : 'all', light: a.luz, c: COLS, b: '', k: fogEncode(a.k) },
  // só o clima: quem decide se a membrana muda as regras é o Mestre, na mesa
  mist: { on: a.memb > 0, lvl: a.memb, area: a.onde === 'pintado' ? 'paint' : 'all', aff: 'none', c: COLS, n: fogEncode(a.n) },
});
export const livre = (a, x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !a.w[y * COLS + x] && !a.o[y * COLS + x];
// o que um personagem parado ali enxerga
export function visto(a, x, y) {
  const de = [{ x, y, sz: 1 }], v = a.nevoa ? fogVisible(de, COLS, ROWS, a.vis, a.w) : new Uint8Array(N).fill(1), luz = a.escuro === 'nao' ? null : fogVisible(de, COLS, ROWS, a.luz, a.w);
  return v.map((on, i) => (on && (!luz || luz[i] || (a.escuro === 'pintado' && !a.k[i])) ? 1 : 0));
}
export const resumo = (a) => [a.w.some(Boolean) && 'paredes', a.o.some(Boolean) && 'objetos', a.nevoa && 'mapa descoberto aos poucos', a.escuro === 'tudo' ? 'escuro' : a.escuro === 'pintado' && 'partes escuras', a.memb > 0 && `membrana ${MEMB[a.memb].n.toLowerCase()}`].filter(Boolean).join(', ') || 'mapa aberto e claro';

const PINCEIS = [['w', 'Parede', 'Ninguém passa nem vê através.'], ['o', 'Objeto', 'Ninguém passa, mas dá para ver por cima.'], ['k', 'Escuridão', 'Só se vê com luz.'], ['n', 'Névoa', 'A membrana fraca aparece aqui.'], ['x', 'Apagar', 'Limpa a casa.'], ['v', 'Ver como jogador', 'Toque onde o personagem está.']];
const TINTA = { w: 'rgba(255,122,48,.62)', o: 'rgba(90,190,255,.5)', k: 'rgba(0,0,0,.62)', n: 'rgba(215,220,230,.42)' };

export async function abrirAmbiente(c, sis, ctx, mudou) {
  const dlg = document.getElementById('ambiente'), im = await createImageBitmap(await ctx.arte('mapa:' + c.id)), PX = 40;
  let a = abrir(c, sis, ctx.ocupa(c)), pincel = 'w', tam = 1, volta = [], heroi = null, ultimo = null, sujo = false;
  const cv = h('canvas', { width: COLS * PX, height: ROWS * PX, tabindex: 0, 'aria-label': `Mapa de ${c.n}, com paredes e luz` }), g = cv.getContext('2d'), dica = h('p', { class: 'dica', role: 'status' });
  function pintar() {
    g.drawImage(im, 0, 0, cv.width, cv.height);
    if (pincel === 'v') {
      const v = heroi && visto(a, ...heroi); g.fillStyle = 'rgba(0,0,0,.93)'; for (let i = 0; i < N; i++) if (!v?.[i]) g.fillRect((i % COLS) * PX, Math.floor(i / COLS) * PX, PX + 0.5, PX + 0.5);
      if (heroi) { g.fillStyle = '#ff7a30'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc((heroi[0] + 0.5) * PX, (heroi[1] + 0.5) * PX, PX * 0.38, 0, 7); g.fill(); g.stroke(); }
      return;
    }
    if (a.escuro === 'tudo') { g.fillStyle = 'rgba(0,0,10,.35)'; g.fillRect(0, 0, cv.width, cv.height); } if (a.memb && a.onde === 'tudo') { g.fillStyle = `rgba(200,205,215,${0.07 * a.memb})`; g.fillRect(0, 0, cv.width, cv.height); }
    for (const k of ['k', 'n', 'o', 'w']) { if ((k === 'k' && a.escuro !== 'pintado') || (k === 'n' && (a.onde !== 'pintado' || !a.memb))) continue; g.fillStyle = TINTA[k]; for (let i = 0; i < N; i++) if (a[k][i]) g.fillRect((i % COLS) * PX, Math.floor(i / COLS) * PX, PX, PX); }
    g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; g.beginPath(); for (let x = 1; x < COLS; x++) { g.moveTo(x * PX, 0); g.lineTo(x * PX, cv.height); } for (let y = 1; y < ROWS; y++) { g.moveTo(0, y * PX); g.lineTo(cv.width, y * PX); } g.stroke();
  }
  const guardar = () => { sujo = true; bVolta.disabled = !volta.length; }, lembrar = () => { volta.push(fechar(a)); if (volta.length > 40) volta.shift(); };
  function casa(x, y) {
    for (let j = 0; j < tam; j++) for (let i = 0; i < tam; i++) {
      const X = x + i - (tam >> 1), Y = y + j - (tam >> 1); if (X < 0 || Y < 0 || X >= COLS || Y >= ROWS) continue; const p = Y * COLS + X;
      if (pincel === 'x') for (const k of CAMADAS) a[k][p] = 0; else { a[pincel][p] = 1; if (pincel === 'w') a.o[p] = 0; if (pincel === 'o') a.w[p] = 0; }
    }
  }
  const onde = (e) => { const r = cv.getBoundingClientRect(); return [Math.floor(((e.clientX - r.left) / r.width) * COLS), Math.floor(((e.clientY - r.top) / r.height) * ROWS)]; };
  function traco(e) {
    const [x, y] = onde(e); if (pincel === 'v') { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) { heroi = [x, y]; pintar(); } return; }
    // liga os pontos: num gesto rápido, o navegador pula casas
    const [X, Y] = ultimo || [x, y], n = Math.max(Math.abs(x - X), Math.abs(y - Y), 1); for (let k = 0; k <= n; k++) casa(Math.round(X + ((x - X) * k) / n), Math.round(Y + ((y - Y) * k) / n)); ultimo = [x, y]; pintar();
  }
  cv.onpointerdown = (e) => {
    if (e.button) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); ultimo = null;
    if (pincel !== 'v') { lembrar(); if (pincel === 'k' && a.escuro !== 'pintado') a.escuro = 'pintado'; if (pincel === 'n') { a.memb ||= 2; a.onde = 'pintado'; } guardar(); ajustes(); } traco(e);
  };
  cv.onpointermove = (e) => { if (cv.hasPointerCapture(e.pointerId)) traco(e); };

  const paineis = h('div', { class: 'ajustesA' });
  const sel = (id, rot, v, l, f) => { const s = h('select', { id, onchange: (e) => { lembrar(); f(e.target.value); guardar(); ajustes(); pintar(); } }, l.map(([k, t]) => h('option', { value: k }, t))); s.value = String(v); return h('div', { class: 'campo' }, h('label', { for: id }, rot), s); };
  const casas = (l) => l.map((n) => [n, `${n} casas (${(n * 1.5).toLocaleString('pt-BR')} m)`]);
  function ajustes() {
    paineis.replaceChildren(...[
      h('label', { class: 'marcar' }, h('input', { type: 'checkbox', checked: a.nevoa, onchange: (e) => { lembrar(); a.nevoa = e.target.checked; guardar(); ajustes(); pintar(); } }), 'Os jogadores descobrem o mapa aos poucos'),
      a.nevoa && sel('amVis', 'Até onde eles enxergam', a.vis, casas([4, 6, 8, 10, 12]), (v) => (a.vis = +v)),
      sel('amEsc', 'Escuridão', a.escuro, [['nao', 'Sem escuridão'], ['tudo', 'No mapa todo'], ['pintado', 'Só onde eu pintar']], (v) => (a.escuro = v)),
      a.escuro !== 'nao' && sel('amLuz', 'Luz de cada personagem', a.luz, [[0, 'Sem luz'], ...casas([2, 4, 6, 8])], (v) => (a.luz = +v)),
      ehOrdem(sis) && sel('amMemb', 'Membrana', a.memb, MEMB.map((m, i) => [i, i ? `${m.n}, com neblina` : `${m.n}, sem neblina`]), (v) => (a.memb = +v)),
      ehOrdem(sis) && a.memb > 0 && sel('amOnde', 'Onde fica a neblina', a.onde, [['tudo', 'No mapa todo'], ['pintado', 'Só onde eu pintar']], (v) => (a.onde = v))].filter(Boolean));
  }
  const escolher = (k) => { pincel = k; const p = PINCEIS.find((x) => x[0] === k); dica.textContent = p[2]; if (k === 'v' && !heroi) { const l = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (livre(a, x, y)) l.push([x, y]); heroi = l[Math.floor(l.length / 2)] || [15, 10]; } pintar(); };
  const bVolta = h('button', { type: 'button', disabled: true, onclick: () => { const v = volta.pop(); if (!v) return; a = abrir({ amb: v }); bVolta.disabled = !volta.length; ajustes(); pintar(); } }, 'Desfazer');
  const radio = (nome, l, v, f) => h('fieldset', { class: 'escolha' }, h('legend', {}, nome), l.map(([k, t]) => h('label', {}, h('input', { type: 'radio', name: nome, checked: k === v, onchange: () => f(k) }), h('span', {}, t))));
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'amTit' }, c.n), h('button', { type: 'button', class: 'primary', onclick: () => { if (sujo) { c.amb = fechar(a); mudou(); avisar('Mapa guardado. Ele vai assim em Levar para a mesa.'); } dlg.close(); } }, 'Guardar'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')),
    h('div', { class: 'ambcorpo' }, h('div', {}, cv, dica), h('div', { class: 'ambla' }, radio('Pincel', PINCEIS.filter(([k]) => k !== 'n' || ehOrdem(sis)), pincel, escolher), radio('Tamanho do pincel', [[1, 'Fino'], [3, 'Grosso']], tam, (v) => (tam = v)),
      h('div', { class: 'linha' }, bVolta, h('button', { type: 'button', onclick: () => { lembrar(); a = sugerido(c, sis, ctx.ocupa(c)); guardar(); ajustes(); pintar(); } }, 'Voltar à sugestão')), !temPlanta(c) && !c.amb && h('p', { class: 'dica' }, 'Este mapa não segue uma planta. Pinte as paredes por cima do desenho.'), paineis)));
  ajustes(); escolher('w'); dlg.showModal();
}
