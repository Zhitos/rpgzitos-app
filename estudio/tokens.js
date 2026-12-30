// Tokens para o mapa: redondo (com aro da cor do elemento) ou recortado (só a figura, com transparência).
import { gente } from './ordem2.js';
import { h, avisar, limpo, baixar } from './tela.js';
import { sorte } from './sorte.js';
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

// quem aparece da cabeça aos pés é bem mais alto que largo
export const corpoInteiro = (b) => b.a > b.w * 1.6;
export async function pintarToken(f, o, figura) {
  const im = (o.estilo !== 'recorte' && f.busto) || f.im, [cv, g] = folha(LADO, LADO), c = corDe(o.elemento), R = LADO / 2, [t, q] = folha(im.width, im.height); q.drawImage(im, 0, 0);
  let b = f.alfa ? limites(q.getImageData(0, 0, t.width, t.height).data, t.width, t.height, 2) : { x: 0, y: 0, w: t.width, a: t.height };
  if (f.nativo && o.estilo === 'recorte') { const [e, k] = folha(b.w + 8, b.a + 8); k.drawImage(t, b.x, b.y, b.w, b.a, 4, 4, b.w, b.a); return e; } // no tamanho em que foi pintado, sem sombra
  // no círculo, do corpo inteiro só entram cabeça e ombros
  if (f.corpo && im === f.im) { const a = Math.round(b.a * 0.3), d = limites(q.getImageData(0, b.y, t.width, a).data, t.width, a, 2); b = { x: d.x, y: b.y + d.y, w: d.w, a: d.a }; }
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

// a imagem da ficha: a pessoa do peito para cima dentro de um hexágono de papel rasgado. f: { im, corpo }, sempre sem fundo
export const FICHA = 900;
const HEX = [[450, 10], [856, 218], [856, 680], [450, 892], [44, 680], [44, 218]], DENTRO = [[450, 58], [798, 240], [798, 652], [450, 834], [102, 652], [102, 240]];
// lascas compridas ao longo dos lados, como pincel seco: juntas, elas desfazem a borda reta
function lascas(g, pontos, r, { n, larga, dentro, fora, cor, lados }) {
  g.fillStyle = cor;
  for (const [i, [x, y]] of pontos.entries()) {
    if (lados && !lados.includes(i)) continue; const [X, Y] = pontos[(i + 1) % pontos.length], c = Math.hypot(X - x, Y - y), ux = (X - x) / c, uy = (Y - y) / c;
    for (let k = 0; k < n; k++) {
      const a = r() * c * 0.96, l = Math.min(c - a, r.entre(14, 95)), d = r.entre(-fora, dentro), e = r.entre(larga * 0.25, larga), giro = r.entre(-0.05, 0.05); g.beginPath();
      for (const [t, z] of [[0, 0], [0.18, e * 0.7], [0.4, e * r.entre(0.5, 1)], [0.7, e * r.entre(0.4, 1)], [1, 0], [0.75, -e * 0.3], [0.45, -e * r.entre(0, 0.5)], [0.2, -e * 0.25]]) { const p = a + l * t, q = d + z + (t - 0.5) * l * giro; g.lineTo(x + ux * p - uy * q, y + uy * p + ux * q); }
      g.closePath(); g.fill();
    }
  }
}
const poligono = (g, pontos) => { g.beginPath(); for (const [x, y] of pontos) g.lineTo(x, y); g.closePath(); };
export async function pintarFicha(f, figura) {
  const [cv, g] = folha(FICHA, FICHA), r = sorte('ficha'), [t, q] = folha(f.im.width, f.im.height); q.drawImage(f.im, 0, 0); g.imageSmoothingQuality = 'high';
  const papel = await figura('rpg-op/tex/paper.jpg'), textura = (modo, forca, k = 1) => { if (!papel) return; g.save(); g.globalCompositeOperation = modo; g.globalAlpha = forca; g.filter = `grayscale(1) contrast(${k})`; g.drawImage(papel, 0, 0, FICHA, FICHA); g.restore(); };
  // moldura de papel, com sujeira de tinta nas beiras
  g.save(); poligono(g, HEX); g.clip(); g.fillStyle = '#7f6f5c'; g.fillRect(0, 0, FICHA, FICHA); textura('multiply', 0.45, 1.5);
  g.strokeStyle = 'rgba(30,22,16,.35)'; for (let i = 0; i < 26; i++) { const y = r() * FICHA, x = r() * FICHA; g.lineWidth = r.entre(0.6, 1.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + r.entre(40, 170), y + r.entre(-3, 3)); g.stroke(); } g.restore();
  // o fundo e a pessoa ficam numa folha à parte, para as lascas comerem a beira dela sem furar o papel
  const [mc, m2] = folha(FICHA, FICHA); m2.imageSmoothingQuality = 'high'; poligono(m2, DENTRO); m2.fillStyle = '#312c20'; m2.fill(); m2.globalCompositeOperation = 'source-atop';
  if (papel) { m2.filter = 'grayscale(1) contrast(2.2) blur(2px)'; m2.globalAlpha = 0.16; m2.drawImage(papel, -300, -300, 1500, 1500); m2.filter = 'none'; m2.globalAlpha = 1; }
  m2.filter = 'blur(13px)'; for (let i = 0; i < 300; i++) { m2.fillStyle = r.um(['rgba(108,98,66,.2)', 'rgba(14,11,7,.3)', 'rgba(92,56,40,.14)', 'rgba(74,82,56,.16)']); m2.beginPath(); m2.ellipse(r() * FICHA, r() * FICHA, r.entre(14, 60), r.entre(24, 90), r.entre(-0.7, 0.7), 0, 7); m2.fill(); } m2.filter = 'none';
  const sombra = m2.createRadialGradient(450, 400, 200, 450, 440, 500); sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(1, 'rgba(8,6,5,.6)'); m2.fillStyle = sombra; m2.fillRect(0, 0, FICHA, FICHA);
  // do corpo inteiro, só cabeça e ombros; do busto, tudo
  const d = q.getImageData(0, 0, t.width, t.height).data, b = limites(d, t.width, t.height, 2), alt = f.corpo ? b.a * 0.27 : b.a, faixa = q.getImageData(0, b.y, t.width, Math.max(1, Math.round(alt))).data, c = limites(faixa, t.width, Math.max(1, Math.round(alt)), 2);
  // o centro é o da cabeça, e não o dos ombros, que variam com a pose
  const topo = Math.max(1, Math.round(alt * 0.35)), m = limites(q.getImageData(0, b.y, t.width, topo).data, t.width, topo, 2), meio = m.x + m.w / 2, k = f.corpo ? 720 / alt : Math.max(720 / alt, 700 / c.w);
  m2.shadowColor = 'rgba(0,0,0,.55)'; m2.shadowBlur = 26; m2.shadowOffsetX = 8; m2.drawImage(t, 0, b.y, t.width, alt, 450 - (meio * 0.6 + (c.x + c.w / 2) * 0.4) * k, 122, t.width * k, alt * k); m2.shadowColor = 'transparent';
  m2.globalCompositeOperation = 'destination-out'; lascas(m2, DENTRO, r, { n: 34, larga: 9, dentro: 9, fora: 8, cor: '#000' });
  g.fillStyle = '#17110d'; poligono(g, DENTRO.map(([x, y]) => [450 + (x - 450) * 1.012, 446 + (y - 446) * 1.012])); g.fill();
  lascas(g, DENTRO, r, { n: 26, larga: 11, dentro: 8, fora: 13, cor: '#17110d', lados: [0, 1, 4, 5] }); g.drawImage(mc, 0, 0);
  // beira de fora: falhas no papel e, embaixo, tinta preta
  g.globalCompositeOperation = 'destination-out'; lascas(g, HEX, r, { n: 20, larga: 8, dentro: 6, fora: 9, cor: '#000' });
  g.globalCompositeOperation = 'destination-over'; lascas(g, HEX, r, { n: 12, larga: 10, dentro: 3, fora: 9, cor: '#17110d', lados: [2, 3] }); g.globalCompositeOperation = 'source-over';
  return cv;
}

// de onde sai a figura: a imagem do grupo (de preferência já sem fundo), o desenho do Studio ou a arte do livro
export async function figuraDe(q, base, ctx) {
  if (q.ameaca?.foto) { const i = ctx.imagem(q.ameaca.foto); if (i) return { im: await createImageBitmap(i.rec || i.b), alfa: !!i.rec || i.alfa, gente: false, nativo: !!i.rec || i.alfa, i }; }
  if (q.ameaca) return { im: await recorte(q.ameaca, ctx.figura, paleta(base.elemento, 'noite')), alfa: true, gente: false };
  const i = q.imagem || (q.pessoa?.foto && ctx.imagens().find((x) => x.id === q.pessoa.foto));
  if (i) {
    const im = await createImageBitmap(i.rec || i.b), alfa = !!i.rec || i.alfa, [t, g] = folha(im.width, im.height); if (alfa) g.drawImage(im, 0, 0);
    const gente = !!q.pessoa || i.c === 'npc', corpo = gente && alfa && corpoInteiro(limites(g.getImageData(0, 0, t.width, t.height).data, t.width, t.height, 4));
    return { im, alfa, gente, i, corpo, nativo: corpo || (alfa && !gente), busto: alfa && i.busto ? await createImageBitmap(i.busto) : null };
  }
  return { im: await pintarRetrato(q.pessoa, { ...base, semFundo: true }, ctx.figura), alfa: true, gente: true };
}
// a imagem da ficha, ou null quando a pessoa ainda não tem arte sem fundo
export async function fichaDe(q, base, ctx) {
  const i = q.imagem || (q.pessoa.foto && ctx.imagem(q.pessoa.foto)); if (!i || !(i.rec || i.alfa)) return null;
  const f = await figuraDe(q, base, ctx); return pintarFicha(f.busto ? { im: f.busto, corpo: false } : f, ctx.figura);
}
const inicial = (f) => (f.nativo ? 'recorte' : 'redondo');
export const tokenDe = async (q, base, ctx, mais) => { const f = await figuraDe(q, base, ctx), aj = { estilo: inicial(f), ...(q.pessoa || q.ameaca || q.imagem).tk }; return pintarToken(f, { ...base, ...aj, ...(aj.estilo === 'recorte' && !f.alfa ? { estilo: 'redondo' } : {}), ...mais }, ctx.figura); };
export const png = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));

// ------------------------------------------------------------ janela de ajuste
export async function abrirToken(q, base, ctx, motor, salvou) {
  const dlg = document.getElementById('token'), alvo = q.pessoa || q.ameaca || q.imagem, nome = alvo.n || 'token', aj = { z: 1, x: 0, y: 0 };
  let f; try { f = await figuraDe(q, base, ctx); } catch { return avisar('Não consegui abrir essa imagem.'); }
  Object.assign(aj, { estilo: inicial(f) }, alvo.tk);
  const vista = h('div', { class: 'tokvista' }), estado = h('p', { role: 'status', class: 'dica' });
  let vez = 0; const pintar = async () => { const v = ++vez, c = await pintarToken(f, { ...base, ...aj }, ctx.figura); if (v === vez) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Token de ${nome}`); vista.replaceChildren(c); } ajustes.hidden = !!f.nativo && aj.estilo === 'recorte'; btFicha.hidden = !f.i || !f.alfa || !f.gente; };
  const mudou = () => { alvo.tk = { ...aj }; pintar(); salvou?.(q); };
  const estilos = h('fieldset', { class: 'escolha' }, h('legend', {}, 'Formato'), [['redondo', 'Redondo com aro'], ['recorte', 'Só a figura']].map(([v, n]) => h('label', {}, h('input', { type: 'radio', name: 'tkEstilo', value: v, checked: aj.estilo === v, onchange: (e) => { if (v === 'recorte' && !f.alfa) { estilos.querySelector('[value=redondo]').checked = true; estado.textContent = motor.demo ? 'Esta imagem tem fundo. No PC, a IA recorta a figura. Imagens PNG já recortadas funcionam aqui.' : 'Esta imagem tem fundo. Use “Recortar com IA” primeiro.'; return; } estado.textContent = ''; aj.estilo = v; mudou(); } }), h('span', {}, n))));
  const desliza = (k, n, min, max, passo) => { const i = h('input', { type: 'range', id: 'tk-' + k, min, max, step: passo, value: aj[k], oninput: (e) => { aj[k] = +e.target.value; pintar(); }, onchange: mudou }); return h('div', { class: 'controle' }, h('label', { for: 'tk-' + k }, n), i); };
  const cortar = f.i && !f.alfa && !motor.demo && h('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { const ok = await recortarImagens([f.i], ctx, motor, (t) => (estado.textContent = t)); if (ok) { f = await figuraDe(q, base, ctx); aj.estilo = 'recorte'; estilos.querySelector('[value=recorte]').checked = true; b.remove(); estado.textContent = ''; mudou(); } } catch (x) { estado.textContent = x.message; b.disabled = false; } } }, 'Recortar com IA');
  const ajustes = h('div', {}, desliza('z', 'Tamanho', 0.5, 2.5, 0.02), desliza('x', 'Para os lados', -0.5, 0.5, 0.01), desliza('y', 'Para cima e para baixo', -0.5, 0.5, 0.01));
  const btFicha = h('button', { type: 'button', onclick: async () => { const c = await fichaDe(q, base, ctx); if (c) baixar(`Ficha ${limpo(nome)}.png`, await png(c)); } }, 'Baixar imagem da ficha');
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'tkTit' }, `Token de ${nome}`), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')),
    h('div', { class: 'tokcorpo' }, vista, h('div', {}, estilos, ajustes, estado,
      h('div', { class: 'linha' }, h('button', { type: 'button', class: 'primary', onclick: async () => baixar(`Token ${limpo(nome)}.png`, await png(await pintarToken(f, { ...base, ...aj }, ctx.figura))) }, 'Baixar token'), btFicha, cortar))));
  await pintar(); if (!dlg.open) dlg.showModal();
}
// guarda o recorte junto da imagem: a original continua inteira. O busto chega com fundo em i.bruto e fica recortado em i.busto
export async function recortarImagens(l, ctx, motor, passo, parou) {
  const f = l.flatMap((i) => [...(i.alfa ? [] : [[i, 'rec', i.b]]), ...(i.bruto ? [[i, 'busto', i.bruto]] : [])]); let r;
  try { r = await motor.recortar(f.map((x) => x[2]), passo, parou); } catch (e) {
    // uma arte sem figura clara não pode deixar as outras com fundo
    if (f.length < 2 || !/Não encontrei uma figura/.test(e.message)) throw e;
    r = []; for (const x of f) { let b = null; if (!parou?.()) try { b = (await motor.recortar([x[2]], passo, parou))?.[0]; } catch (y) { if (!/Não encontrei uma figura/.test(y.message)) throw y; } r.push(b); }
  }
  if (!r) return false;
  for (const [k, [i, onde]] of f.entries()) { if (!r[k]) continue; i[onde] = r[k]; if (onde === 'busto') delete i.bruto; }
  await ctx.guardarImagens(l); return true;
}
// corpo e ficha de uma pessoa, cada um no seu arquivo; null quando ela ainda não tem arte sem fundo
export async function baixarForma(q, forma, base, ctx) {
  const nome = limpo((q.pessoa || q.imagem).n || 'personagem'), c = forma === 'ficha' ? await fichaDe(q, base, ctx) : await tokenDe(q, base, ctx, { estilo: 'recorte', z: 1, x: 0, y: 0 });
  if (c) await baixar(`${forma === 'ficha' ? 'Ficha' : 'Corpo'} ${nome}.png`, await png(c));
}
// a figura recortada, sem a sobra vazia em volta, pronta para usar em qualquer programa
export async function justa(b) {
  const im = await createImageBitmap(b), [t, g] = folha(im.width, im.height); g.drawImage(im, 0, 0); im.close();
  const q = limites(g.getImageData(0, 0, t.width, t.height).data, t.width, t.height), [c, k] = folha(q.w + 8, q.a + 8); k.drawImage(t, q.x, q.y, q.w, q.a, 4, 4, q.w, q.a); return png(c);
}
export async function tokensDaMissao(M, base, ctx, qual = '') {
  const l = [], nomes = new Set();
  for (const q of [...gente(M).map((pessoa) => ({ pessoa })), ...M.ameacas.map((ameaca) => ({ ameaca }))]) { let n = limpo((q.pessoa || q.ameaca).n); while (nomes.has(n)) n += ' 2'; nomes.add(n); if (qual !== 'fichas') l.push([`tokens/${n}.png`, new Uint8Array(await (await png(await tokenDe(q, base, ctx))).arrayBuffer())]); const c = qual !== 'tokens' && q.pessoa && await fichaDe(q, base, ctx); if (c) l.push([`fichas/${n}.png`, new Uint8Array(await (await png(c)).arrayBuffer())]); }
  return l;
}
// tokens e fichas em arquivos separados: qual é 'tokens' ou 'fichas'
export async function zipDe(M, qual, base, ctx) {
  const l = (await tokensDaMissao(M, base, ctx, qual)).map(([n, b]) => [n.slice(qual.length + 1), b]); if (!l.length) return false;
  await baixar(`${limpo(M.titulo)} - ${qual}.zip`, zip(l)); return true;
}
