// Tokens para o mapa: redondo (com aro da cor do elemento) ou recortado (só a figura, com transparência).
import { h, avisar, limpo, baixar } from './tela.js';
import { corDe, recorte, pintarRetrato, paleta } from './arte.js';
import { zip } from './zip.js';

export const LADO = 512;
const folha = (w, a) => { const c = h('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(a)) }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
// onde a figura começa e termina, para o enquadramento não contar o vazio em volta
export function limites(d, w, a, passo = 1) {
  let x0 = w, y0 = a, x1 = -1, y1 = -1;
  for (let y = 0; y < a; y += passo) for (let x = 0; x < w; x += passo) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? { x: 0, y: 0, w, a } : { x: x0, y: y0, w: x1 - x0 + 1, a: y1 - y0 + 1 };
}
// centro e escala: gente mostra o rosto grande; criatura aparece inteira. z, x e y são o ajuste do Mestre
export function enquadrar(b, gente, lado, aj = {}) {
  const util = lado * 0.92, k = (gente ? Math.max((util * 1.12) / b.w, (util * 0.98) / b.a) : Math.min((util * 0.94) / b.w, (util * 0.94) / b.a)) * (aj.z || 1), w = b.w * k, a = b.a * k;
  return { k, x: (lado - w) / 2 + (aj.x || 0) * lado, y: (gente ? lado * 0.1 : (lado - a) / 2) + (aj.y || 0) * lado - (gente ? (a * ((aj.z || 1) - 1)) / (aj.z || 1) * 0.35 : 0), w, a };
}

export async function pintarToken(f, o, figura) {
  const [cv, g] = folha(LADO, LADO), c = corDe(o.elemento), R = LADO / 2, [t, q] = folha(f.im.width, f.im.height); q.drawImage(f.im, 0, 0);
  const b = f.alfa ? limites(q.getImageData(0, 0, t.width, t.height).data, t.width, t.height, 2) : { x: 0, y: 0, w: t.width, a: t.height };
  g.imageSmoothingQuality = 'high';
  if (o.estilo === 'recorte') {
    const m = Math.min((LADO * 0.94) / b.w, (LADO * 0.94) / b.a) * (o.z || 1), w = b.w * m, a = b.a * m;
    g.save(); g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.drawImage(t, b.x, b.y, b.w, b.a, (LADO - w) / 2 + (o.x || 0) * LADO, (LADO - a) / 2 + (o.y || 0) * LADO, w, a); g.restore(); return cv;
  }
  g.save(); if (!o.cheio) { g.beginPath(); g.arc(R, R, R - 14, 0, 7); g.clip(); }
  const fundo = g.createRadialGradient(R, R * 0.8, 20, R, R, R * 1.15); fundo.addColorStop(0, c); fundo.addColorStop(1, '#08080a'); g.fillStyle = '#101013'; g.fillRect(0, 0, LADO, LADO); g.globalAlpha = 0.85; g.fillStyle = fundo; g.fillRect(0, 0, LADO, LADO);
  const tex = await figura('rpg-op/tex/sangue_bg.jpg'); if (tex) { g.globalCompositeOperation = 'soft-light'; g.filter = 'grayscale(1) contrast(1.6)'; g.drawImage(tex, 0, 0, LADO, LADO); g.filter = 'none'; g.globalCompositeOperation = 'source-over'; } g.globalAlpha = 1;
  if (f.alfa) { const e = enquadrar(b, f.gente, LADO, o); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 22; g.shadowOffsetY = 8; g.drawImage(t, b.x, b.y, b.w, b.a, e.x, e.y, e.w, e.a); } else {
    // imagem com fundo: um quadrado perto do alto, onde costuma estar o rosto
    const l = Math.min(b.w, b.a) / (o.z || 1), sx = (b.w - l) / 2 - (o.x || 0) * l, sy = (b.a > b.w ? (b.a - l) * 0.12 : (b.a - l) / 2) - (o.y || 0) * l; g.drawImage(t, sx, sy, l, l, 0, 0, LADO, LADO);
  }
  g.restore(); if (o.cheio) return cv;
  g.lineWidth = 22; g.strokeStyle = '#0b0b0d'; g.beginPath(); g.arc(R, R, R - 14, 0, 7); g.stroke();
  g.lineWidth = 9; g.strokeStyle = c; g.beginPath(); g.arc(R, R, R - 14, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(R, R, R - 20, 3.5, 5.6); g.stroke();
  return cv;
}

// de onde sai a figura: a imagem do grupo (de preferência já sem fundo), o desenho do Studio ou a arte do livro
export async function figuraDe(q, base, ctx) {
  if (q.ameaca?.foto) { const i = ctx.imagem(q.ameaca.foto); if (i) return { im: await createImageBitmap(i.rec || i.b), alfa: !!i.rec || i.alfa, gente: false, i }; }
  if (q.ameaca) return { im: await recorte(q.ameaca, ctx.figura, paleta(base.elemento, 'noite')), alfa: true, gente: false };
  const i = q.imagem || (q.pessoa?.foto && ctx.imagens().find((x) => x.id === q.pessoa.foto));
  if (i) return { im: await createImageBitmap(i.rec || i.b), alfa: !!i.rec || i.alfa, gente: true, i };
  return { im: await pintarRetrato(q.pessoa, { ...base, semFundo: true }, ctx.figura), alfa: true, gente: true };
}
export const tokenDe = async (q, base, ctx, mais) => { const f = await figuraDe(q, base, ctx), aj = (q.pessoa || q.ameaca || q.imagem).tk || {}; return pintarToken(f, { ...base, ...aj, ...(aj.estilo === 'recorte' && !f.alfa ? { estilo: 'redondo' } : {}), ...mais }, ctx.figura); };
export const png = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));

// ------------------------------------------------------------ janela de ajuste
export async function abrirToken(q, base, ctx, motor, salvou) {
  const dlg = document.getElementById('token'), alvo = q.pessoa || q.ameaca || q.imagem, nome = alvo.n || 'token', aj = { estilo: 'redondo', z: 1, x: 0, y: 0, ...alvo.tk };
  let f; try { f = await figuraDe(q, base, ctx); } catch { return avisar('Não consegui abrir essa imagem.'); }
  const vista = h('div', { class: 'tokvista' }), estado = h('p', { role: 'status', class: 'dica' });
  let vez = 0; const pintar = async () => { const v = ++vez, c = await pintarToken(f, { ...base, ...aj }, ctx.figura); if (v === vez) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Token de ${nome}`); vista.replaceChildren(c); } };
  const mudou = () => { alvo.tk = { ...aj }; pintar(); salvou?.(q); };
  const estilos = h('fieldset', { class: 'escolha' }, h('legend', {}, 'Formato'), [['redondo', 'Redondo com aro'], ['recorte', 'Só a figura']].map(([v, n]) => h('label', {}, h('input', { type: 'radio', name: 'tkEstilo', value: v, checked: aj.estilo === v, onchange: (e) => { if (v === 'recorte' && !f.alfa) { estilos.querySelector('[value=redondo]').checked = true; estado.textContent = motor.demo ? 'Esta imagem tem fundo. No PC, a IA recorta a figura. Imagens PNG já recortadas funcionam aqui.' : 'Esta imagem tem fundo. Use “Recortar com IA” primeiro.'; return; } estado.textContent = ''; aj.estilo = v; mudou(); } }), h('span', {}, n))));
  const desliza = (k, n, min, max, passo) => { const i = h('input', { type: 'range', id: 'tk-' + k, min, max, step: passo, value: aj[k], oninput: (e) => { aj[k] = +e.target.value; pintar(); }, onchange: mudou }); return h('div', { class: 'controle' }, h('label', { for: 'tk-' + k }, n), i); };
  const cortar = f.i && !f.alfa && !motor.demo && h('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { const ok = await recortarImagens([f.i], ctx, motor, (t) => (estado.textContent = t)); if (ok) { f = await figuraDe(q, base, ctx); aj.estilo = 'recorte'; estilos.querySelector('[value=recorte]').checked = true; b.remove(); estado.textContent = ''; mudou(); } } catch (x) { estado.textContent = x.message; b.disabled = false; } } }, 'Recortar com IA');
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'tkTit' }, `Token de ${nome}`), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')),
    h('div', { class: 'tokcorpo' }, vista, h('div', {}, estilos, desliza('z', 'Tamanho', 0.5, 2.5, 0.02), desliza('x', 'Para os lados', -0.5, 0.5, 0.01), desliza('y', 'Para cima e para baixo', -0.5, 0.5, 0.01), estado,
      h('div', { class: 'linha' }, h('button', { type: 'button', class: 'primary', onclick: async () => baixar(`Token ${limpo(nome)}.png`, await png(await pintarToken(f, { ...base, ...aj }, ctx.figura))) }, 'Baixar token'), cortar))));
  await pintar(); if (!dlg.open) dlg.showModal();
}
// guarda o recorte junto da imagem: a original continua inteira
export async function recortarImagens(l, ctx, motor, passo, parou) {
  const r = await motor.recortar(l.map((i) => i.b), passo, parou); if (!r) return false;
  for (const [k, i] of l.entries()) i.rec = r[k];
  await ctx.guardarImagens(l); return true;
}
export async function tokensDaMissao(M, base, ctx) {
  const l = [], nomes = new Set();
  for (const q of [...M.pessoas.map((pessoa) => ({ pessoa })), ...M.ameacas.map((ameaca) => ({ ameaca }))]) { let n = limpo((q.pessoa || q.ameaca).n); while (nomes.has(n)) n += ' 2'; nomes.add(n); l.push([`tokens/${n}.png`, new Uint8Array(await (await png(await tokenDe(q, base, ctx))).arrayBuffer())]); }
  return l;
}
export const zipTokens = async (M, base, ctx) => baixar(`${limpo(M.titulo)} - tokens.zip`, zip(await tokensDaMissao(M, base, ctx)));
