// As artes da missão, pintadas em canvas: cenários feitos por regras, com as ilustrações, os símbolos e as texturas que
// já existem no RPGzitos recortados e iluminados dentro deles. "figura(caminho)" devolve a imagem do pacote (ou null).
import { sorte, norm } from './sorte.js';
import { spriteUrl } from '../renderer/rpg/sprites.js';
import { CORES } from './assim.js';

export const TELA = { cena: [1280, 720], retrato: [640, 800], pista: [800, 1080] };
const folha = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const [x, y] = [hex(a), hex(b)]; return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const carregar = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

// cor: tom do elemento; céu e sombra puxam para ele, a luz é o oposto morno ou frio
const PALETA = {
  ...CORES,
  sangue: ['#c3202a', '#1b0a10', '#f0a070'], morte: ['#8fa38c', '#0f1513', '#dfe6c4'], conhecimento: ['#d8a823', '#17120a', '#ffe2a0'], energia: ['#a63fd0', '#120a20', '#8fe6ff'], medo: ['#aebbd2', '#0d1017', '#f2f5ff'],
  transmissao: ['#3aa832', '#07140a', '#e8e58a'], intencao: ['#dc4a26', '#1c0b08', '#ffb27a'], assombracao: ['#1e9fd2', '#07121a', '#b8ecff'], contemplacao: ['#a5503a', '#150c09', '#e3b48a'], realidade: ['#c9b79a', '#12120f', '#ffd9a0'],
};
export const corDe = (el) => (PALETA[el] || PALETA.morte)[0];
function paleta(el, hora) {
  const [cor, fundo, luz] = PALETA[el] || PALETA.morte;
  const claro = { 'fim de tarde': 0.42, noite: 0.2, madrugada: 0.14, amanhecer: 0.36 }[hora] ?? 0.2;
  return { cor, fundo, luz, ceu: mix(fundo, cor, claro), ceuAlto: mix(fundo, cor, claro * 0.25), meio: mix(fundo, cor, 0.17), perto: mix('#050506', fundo, 0.75), preto: mix('#030304', fundo, 0.3) };
}

// nuvem de ruído suave, usada em névoa, céu, manchas e pedra
function nuvem(r, w, h, esc = 5) {
  const [c, g] = folha(w, h);
  for (let o = 0, a = 0.55, n = esc; o < 4; o++, a *= 0.55, n *= 2) {
    const [q, k] = folha(n + 1, Math.ceil((n * h) / w) + 1), d = k.createImageData(q.width, q.height);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = r() * 255; }
    k.putImageData(d, 0, 0);
    g.globalAlpha = a;
    g.drawImage(q, 0, 0, w * (1 + 1 / n), h * (1 + 1 / n));
  }
  // contraste no alfa: o que é ralo some, o que é denso fica
  const d = g.getImageData(0, 0, w, h);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.max(0, Math.min(255, (d.data[i] - 118) * 2.1));
  g.putImageData(d, 0, 0);
  return c;
}
function tingir(img, cor, w = img.width, h = img.height) {
  const [c, g] = folha(w, h);
  g.drawImage(img, 0, 0, w, h);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = cor;
  g.fillRect(0, 0, w, h);
  return c;
}
const luz = (g, x, y, raio, cor, a = 0.8, modo = 'screen') => { const q = g.createRadialGradient(x, y, 0, x, y, raio); q.addColorStop(0, rgba(cor, a)); q.addColorStop(0.35, rgba(cor, a * 0.38)); q.addColorStop(1, rgba(cor, 0)); g.save(); g.globalCompositeOperation = modo; g.fillStyle = q; g.fillRect(x - raio, y - raio, raio * 2, raio * 2); g.restore(); };
const poli = (g, pts, cor) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = cor; g.fill(); };
const degrade = (g, x0, y0, x1, y1, ...cs) => { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
const nevoa = (g, r, w, h, cor, a, y0 = 0, alt = h) => { 
  const c = tingir(nuvem(r, 320, 120, 4), cor);
  if (alt < h) { // faixa: some em cima e embaixo, para não aparecer a borda
    const k = c.getContext('2d'); k.globalCompositeOperation = 'destination-in'; k.fillStyle = degrade(k, 0, 0, 0, 120, 'rgba(0,0,0,0)', '#000', '#000', 'rgba(0,0,0,0)'); k.fillRect(0, 0, 320, 120);
  }
  g.save(); g.globalAlpha = a; g.drawImage(c, 0, y0, w, alt); g.restore();
};

function arvore(g, r, x, y, alt, cor, larg = alt * 0.06) {
  g.strokeStyle = cor; g.lineCap = 'round';
  const ramo = (x0, y0, a, t, l, n) => {
    const x1 = x0 + Math.cos(a) * t, y1 = y0 + Math.sin(a) * t;
    g.lineWidth = Math.max(0.8, l); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + r.entre(-t, t) * 0.12, (y0 + y1) / 2, x1, y1); g.stroke();
    if (n) for (let i = 0, k = r.int(2, 3); i < k; i++) ramo(x1, y1, a + r.entre(-0.75, 0.75), t * r.entre(0.58, 0.8), l * 0.62, n - 1);
  };
  ramo(x, y, -Math.PI / 2 + r.entre(-0.12, 0.12), alt * 0.36, larg, 6);
}
const lua = (g, x, y, raio, p) => { luz(g, x, y, raio * 6, p.luz, 0.34); g.fillStyle = mix(p.luz, p.cor, 0.18); g.beginPath(); g.arc(x, y, raio, 0, 7); g.fill(); g.fillStyle = rgba(p.ceu, 0.28); for (const [a, b, c] of [[-0.3, -0.2, 0.28], [0.25, 0.3, 0.2], [0.35, -0.35, 0.13]]) { g.beginPath(); g.arc(x + a * raio, y + b * raio, c * raio, 0, 7); g.fill(); } };
function ceu(g, r, w, h, p) {
  g.fillStyle = degrade(g, 0, 0, 0, h, p.ceuAlto, p.ceu, mix(p.ceu, p.luz, 0.25)); g.fillRect(0, 0, w, h);
  nevoa(g, r, w, h, mix(p.cor, p.luz, 0.3), 0.3, -40, h * 0.8); nevoa(g, r, w, h, p.preto, 0.6, -60, h * 0.75);
}
const morros = (g, r, w, y, amp, cor) => { const pts = [[0, 2000]]; const a = r() * 9, b = r.entre(0.6, 1.4); for (let x = 0; x <= w; x += 16) pts.push([x, y - amp * (Math.sin(x / 210 * b + a) * 0.5 + Math.sin(x / 83 + a * 2) * 0.22 + Math.sin(x / 37 + a) * 0.08)]); pts.push([w, 2000]); poli(g, pts, cor); };

// ------------------------------------------------------------ cenários. Cada um devolve onde fica o chão e a luz.
const PINTOR = {
  fachada(g, r, w, h, p, o) {
    ceu(g, r, w, h, p); lua(g, r.entre(0.12, 0.3) * w, h * 0.2, r.entre(34, 54), p);
    morros(g, r, w, h * 0.62, 70, mix(p.ceu, p.preto, 0.45));
    nevoa(g, r, w, h, mix(p.ceu, p.luz, 0.3), 0.5, h * 0.35, h * 0.4);
    const base = h * 0.76, cx = w * r.entre(0.54, 0.64), cor = p.perto, tipo = o.lugar;
    const janela = (x, y, a, b, arco) => { const acesa = r.chance(0.16); g.fillStyle = acesa ? p.luz : mix(p.perto, p.cor, 0.2); g.beginPath(); if (arco) { g.moveTo(x, y + b); g.lineTo(x, y + a / 2); g.arc(x + a / 2, y + a / 2, a / 2, Math.PI, 0); g.lineTo(x + a, y + b); } else g.rect(x, y, a, b); g.fill(); g.fillStyle = cor; g.fillRect(x + a / 2 - 1.5, y, 3, b); g.fillRect(x, y + b * 0.5, a, 3); if (acesa) luz(g, x + a / 2, y + b / 2, 90, p.luz, 0.6); };
    const bloco = (x, l, a, nx, ny, arco) => { g.fillStyle = degrade(g, x, 0, x + l, 0, mix(cor, p.cor, 0.12), cor); g.fillRect(x, base - a, l, a + 60); const jx = l / nx, jy = (a - 60) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) janela(x + jx * (i + 0.28), base - a + 26 + jy * j, jx * 0.44, jy * 0.6, arco); };
    const telha = (x, l, y, a) => poli(g, [[x - 14, y + 2], [x + l / 2, y - a], [x + l + 14, y + 2]], p.preto);
    const porta = (a = 34, b = 78) => { g.fillStyle = p.preto; g.fillRect(cx - a, base - b, a * 2, b); g.fillStyle = rgba(p.luz, 0.75); g.fillRect(cx - 1, base - b, 3, b); luz(g, cx, base - 20, 130, p.luz, 0.35); };
    if (tipo === 'igreja') { bloco(cx - 150, 300, 220, 4, 1, true); telha(cx - 150, 300, base - 220, 120); bloco(cx - 48, 96, 330, 1, 2, true); telha(cx - 48, 96, base - 330, 130); g.fillStyle = p.preto; g.fillRect(cx - 3, base - 510, 6, 56); g.fillRect(cx - 17, base - 495, 34, 6); porta(); }
    else if (tipo === 'castelo') { for (const [x, l, a] of [[-300, 90, 260], [-215, 430, 190], [210, 90, 300], [-60, 120, 350]]) { bloco(cx + x, l, a, Math.max(1, Math.round(l / 90)), 2, true); g.fillStyle = cor; for (let i = 0; i < l; i += 26) g.fillRect(cx + x + i, base - a - 16, 15, 18); } porta(44, 100); }
    else if (tipo === 'mansao' || tipo === 'taverna' || tipo === 'vila' || tipo === 'floresta') {
      if (tipo !== 'mansao') for (const k of [-430, 260]) { const a = r.int(100, 150); bloco(cx + k, 170, a, 2, 1); telha(cx + k, 170, base - a, 70); }
      bloco(cx - 190, 380, 210, 5, 2); telha(cx - 190, 380, base - 210, 105); bloco(cx + 70, 100, 270, 1, 3); telha(cx + 70, 100, base - 270, 86); g.fillStyle = cor; g.fillRect(cx - 130, base - 330, 28, 90); porta();
    } else { bloco(cx - 330, 660, 250, 11, 4); bloco(cx - 90, 180, 330, 3, 5); g.fillStyle = p.preto; g.fillRect(cx - 338, base - 258, 676, 12); g.fillRect(cx - 98, base - 340, 196, 14); if (tipo === 'hospital') { g.fillStyle = p.cor; g.fillRect(cx - 5, base - 326, 10, 34); g.fillRect(cx - 17, base - 314, 34, 10); luz(g, cx, base - 310, 90, p.cor, 0.7); } porta(46, 84); }
    morros(g, r, w, base + 26, 10, p.preto);
    poli(g, [[cx - 26, base + 6], [cx + 26, base + 6], [w * 0.47, h], [w * 0.2, h]], mix(p.preto, p.cor, 0.16));
    for (let x = 0; x < w; x += 30) { if (Math.abs(x - w * 0.38) < 130) continue; g.fillStyle = p.preto; g.fillRect(x, h * 0.8, 4, 80); poli(g, [[x - 4, h * 0.8], [x + 2, h * 0.78], [x + 8, h * 0.8]], p.preto); } g.fillRect(0, h * 0.83, w * 0.27, 4); g.fillRect(w * 0.49, h * 0.83, w, 4);
    arvore(g, r, w * 0.06, h * 0.95, 520, p.preto, 26); arvore(g, r, w * 0.95, h * 0.92, 430, p.preto, 20);
    return { chao: h * 0.93, x: 0.33, fundo: [cx, base - 60] };
  },
  corredor(g, r, w, h, p, o) {
    const vx = w * r.entre(0.44, 0.56), vy = h * 0.46, k = 0.13, antigo = ['castelo', 'igreja', 'mina', 'cemiterio'].includes(o.lugar);
    const q = [[vx - w * k, vy - h * k], [vx + w * k, vy - h * k], [vx + w * k, vy + h * k * 1.15], [vx - w * k, vy + h * k * 1.15]];
    const F = [[-60, -60], [w + 60, -60], [w + 60, h + 60], [-60, h + 60]];
    poli(g, [F[0], F[1], q[1], q[0]], degrade(g, 0, 0, 0, vy, p.preto, p.meio)); poli(g, [F[3], F[2], q[2], q[3]], degrade(g, 0, h, 0, vy, p.perto, mix(p.meio, p.luz, 0.2)));
    poli(g, [F[0], q[0], q[3], F[3]], degrade(g, 0, 0, vx, 0, p.preto, mix(p.meio, p.cor, 0.16))); poli(g, [F[1], q[1], q[2], F[2]], degrade(g, w, 0, vx, 0, p.perto, mix(p.meio, p.cor, 0.1)));
    // t de 0 (perto) a 1 (fundo); a perspectiva encurta o que está longe
    const L = (t) => 1 - 1 / (1 + t * 6.7), pt = (a, b, t) => [a[0] + (b[0] - a[0]) * (L(t) / L(1)), a[1] + (b[1] - a[1]) * (L(t) / L(1))];
    g.strokeStyle = rgba(p.preto, 0.75); g.lineWidth = 2;
    for (let i = 0; i <= 14; i++) { const t = i / 14, a = pt(F[3], q[3], t), b = pt(F[2], q[2], t); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
    for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(F[3][0] + ((F[2][0] - F[3][0]) * i) / 9, h + 60); g.lineTo(q[3][0] + ((q[2][0] - q[3][0]) * i) / 9, q[3][1]); g.stroke(); }
    const parede = (lado, t0, t1, y0, y1, cor) => { const [c0, c1, b0, b1] = lado ? [F[1], q[1], F[2], q[2]] : [F[0], q[0], F[3], q[3]]; const m = (t, y) => { const a = pt(c0, c1, t), b = pt(b0, b1, t); return [a[0], a[1] + (b[1] - a[1]) * y]; }; const v = [m(t0, y0), m(t1, y0), m(t1, y1), m(t0, y1)]; poli(g, v, cor); return v; };
    for (const lado of [0, 1]) for (let i = 0; i < 4; i++) {
      const t = 0.09 + i * 0.22 + (lado ? 0.06 : 0), aberta = r.chance(0.28);
      parede(lado, t - 0.012, t + 0.112, 0.27, 1, mix(p.preto, p.cor, 0.22)); const v = parede(lado, t, t + 0.1, 0.3, 1, aberta ? p.preto : mix(p.perto, p.cor, 0.12));
      if (aberta) { const cor = mix(p.luz, p.cor, 0.25), x = (v[0][0] + v[1][0]) / 2, y = (v[0][1] + v[2][1]) / 2; poli(g, v, degrade(g, x, v[0][1], x, v[3][1], rgba(cor, 0.35), rgba(cor, 0.8))); luz(g, x, y, 250 * (1 - i * 0.18), p.luz, 0.42); }
      else if (antigo) { const x = (v[0][0] + v[1][0]) / 2; luz(g, x, v[0][1] - 10, 130 * (1 - i * 0.15), p.luz, 0.5); g.fillStyle = p.luz; g.beginPath(); g.ellipse(x, v[0][1] - 12, 5 - i, 13 - i * 2, 0, 0, 7); g.fill(); }
      parede(lado, t + 0.11, t + 0.2, 0.62, 0.64, rgba(p.preto, 0.6));
    }
    for (let i = 0; i < 5 && !antigo; i++) { const t = 0.06 + i * 0.2, a = pt([w * 0.4, -60], [vx - 34, q[0][1]], t), b = pt([w * 0.6, -60], [vx + 34, q[0][1]], t), c = pt([w * 0.6, -60], [vx + 34, q[0][1]], t + 0.05), d = pt([w * 0.4, -60], [vx - 34, q[0][1]], t + 0.05), on = r.chance(0.6); poli(g, [a, b, c, d], on ? p.luz : p.preto); if (on) luz(g, (a[0] + b[0]) / 2, a[1] + 10, 260 * (1 - t * 0.7), p.luz, 0.4); }
    poli(g, q, degrade(g, 0, q[0][1], 0, q[2][1], p.meio, mix(p.meio, p.luz, 0.35))); const dw = w * k * 0.42; g.fillStyle = p.luz; g.fillRect(vx - dw, vy - h * k * 0.55, dw * 2, h * k * 1.7); luz(g, vx, vy, 420, p.luz, 0.7); luz(g, vx, vy, 640, p.cor, 0.35);
    g.save(); g.globalCompositeOperation = 'screen'; poli(g, [[vx - dw, q[2][1]], [vx + dw, q[2][1]], [vx + w * 0.2, h], [vx - w * 0.2, h]], degrade(g, 0, q[2][1], 0, h, rgba(p.luz, 0.5), rgba(p.luz, 0))); g.restore();
    return { chao: h * 0.95, x: vx / w, fundo: [vx, vy] };
  },
  sala(g, r, w, h, p, o) {
    const ch = h * 0.72; g.fillStyle = degrade(g, 0, 0, 0, ch, p.perto, p.meio); g.fillRect(0, 0, w, ch);
    g.save(); g.globalAlpha = 0.35; g.drawImage(tingir(nuvem(r, 320, 180, 9), p.preto), 0, 0, w, ch); g.restore();
    g.fillStyle = degrade(g, 0, ch, 0, h, mix(p.meio, p.luz, 0.1), p.preto); g.fillRect(0, ch, w, h); g.strokeStyle = rgba(p.preto, 0.7); g.lineWidth = 2; for (let i = -14; i < 15; i++) { g.beginPath(); g.moveTo(w / 2 + i * 60, ch); g.lineTo(w / 2 + i * 190, h); g.stroke(); }
    g.fillStyle = p.preto; g.fillRect(0, ch - 14, w, 14);
    const jx = w * r.entre(0.3, 0.6), jw = 170, jh = 250, jy = h * 0.14; g.fillStyle = p.preto; g.fillRect(jx - 14, jy - 14, jw + 28, jh + 28); g.fillStyle = degrade(g, 0, jy, 0, jy + jh, mix(p.ceu, p.luz, 0.25), mix(p.cor, p.luz, 0.6)); g.fillRect(jx, jy, jw, jh);
    g.save(); g.beginPath(); g.rect(jx, jy, jw, jh); g.clip(); lua(g, jx + jw * 0.7, jy + 70, 26, p); arvore(g, r, jx + 30, jy + jh + 30, 270, p.preto, 9); g.restore(); g.fillStyle = p.preto; g.fillRect(jx + jw / 2 - 4, jy, 8, jh); g.fillRect(jx, jy + jh * 0.38, jw, 8);
    const t = r.entre(-140, 140); g.save(); g.globalCompositeOperation = 'screen'; poli(g, [[jx, jy], [jx + jw, jy], [jx + jw + t + 160, h], [jx + t - 120, h]], degrade(g, 0, jy, 0, h, rgba(p.luz, 0.34), rgba(p.luz, 0.02))); g.restore(); luz(g, jx + jw / 2, jy + jh / 2, 460, p.luz, 0.35);
    // móveis em silhueta: livros, mesa, cama, relógio, quadros, lareira
    const cor = p.perto, bor = mix(p.perto, p.cor, 0.28), M = {
      estante(x) { g.fillStyle = cor; g.fillRect(x, h * 0.16, 210, ch - h * 0.16); for (let j = 0; j < 6; j++) { const y = h * 0.16 + 14 + j * 64; g.fillStyle = p.preto; g.fillRect(x + 10, y, 190, 54); for (let q = x + 12; q < x + 186;) { const l = r.int(6, 14), a = r.int(30, 50); if (r.chance(0.86)) { g.fillStyle = mix(p.perto, r.um([p.cor, p.luz, '#6a4a3a']), r.entre(0.12, 0.5)); g.fillRect(q, y + 54 - a, l, a); } q += l + 1; } } },
      quadros(x) { for (let i = 0; i < 3; i++) { const l = r.int(52, 78), a = l * 1.3, X = x + i * 86, Y = h * r.entre(0.18, 0.28); g.fillStyle = mix(p.preto, p.luz, 0.3); g.fillRect(X - 5, Y - 5, l + 10, a + 10); g.fillStyle = p.meio; g.fillRect(X, Y, l, a); g.fillStyle = p.preto; g.beginPath(); g.arc(X + l / 2, Y + a * 0.38, l * 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(X + l / 2, Y + a, l * 0.4, a * 0.38, 0, Math.PI, 0); g.fill(); } },
      mesa(x) { const y = ch + 10; g.fillStyle = cor; g.fillRect(x, y - 96, 290, 16); for (const q of [10, 264]) g.fillRect(x + q, y - 80, 16, 104); g.fillRect(x + 180, y - 80, 84, 70); g.fillStyle = bor; g.fillRect(x, y - 98, 290, 3); g.fillStyle = mix(p.luz, p.cor, 0.3); for (let i = 0; i < 4; i++) { g.save(); g.translate(x + 60 + i * 32, y - 100 - i); g.rotate(r.entre(-0.1, 0.1)); g.fillRect(-20, -3, 44, 4); g.restore(); } g.fillStyle = cor; g.fillRect(x + 222, y - 146, 6, 50); poli(g, [[x + 200, y - 140], [x + 212, y - 166], [x + 238, y - 166], [x + 250, y - 140]], mix(p.luz, p.cor, 0.2)); luz(g, x + 225, y - 130, 210, p.luz, 0.65); },
      cama(x) { const y = ch + 14; g.fillStyle = cor; g.fillRect(x, y - 130, 14, 160); g.fillRect(x + 300, y - 84, 12, 114); g.fillStyle = mix(p.meio, p.luz, 0.28); g.beginPath(); g.moveTo(x + 14, y - 66); g.quadraticCurveTo(x + 150, y - 92, x + 300, y - 58); g.lineTo(x + 300, y - 10); g.lineTo(x + 14, y - 10); g.fill(); g.fillStyle = mix(p.meio, p.luz, 0.5); g.beginPath(); g.ellipse(x + 58, y - 78, 42, 15, -0.08, 0, 7); g.fill(); },
      relogio(x) { g.fillStyle = cor; g.fillRect(x, h * 0.24, 80, ch - h * 0.24); poli(g, [[x - 10, h * 0.24], [x + 40, h * 0.18], [x + 90, h * 0.24]], cor); g.fillStyle = mix(p.luz, p.cor, 0.3); g.beginPath(); g.arc(x + 40, h * 0.32, 27, 0, 7); g.fill(); g.strokeStyle = p.preto; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 40, h * 0.32 - 18); g.lineTo(x + 40, h * 0.32); g.lineTo(x + 54, h * 0.32 + 5); g.stroke(); g.fillStyle = p.preto; g.fillRect(x + 20, h * 0.42, 40, 130); g.fillStyle = mix(p.luz, p.cor, 0.4); g.beginPath(); g.arc(x + 44, h * 0.56, 10, 0, 7); g.fill(); },
      lareira(x) { g.fillStyle = cor; g.fillRect(x, ch - 210, 270, 210); g.fillStyle = bor; g.fillRect(x - 14, ch - 222, 298, 14); g.fillStyle = p.preto; g.fillRect(x + 44, ch - 150, 182, 150); for (let i = 0; i < 16; i++) { const X = x + r.entre(80, 190), a = r.entre(30, 92); g.fillStyle = rgba(r.um([p.luz, '#ff9a3c', '#ff6a2a']), 0.6); g.beginPath(); g.moveTo(X - 14, ch - 6); g.quadraticCurveTo(X - 8, ch - a * 0.6, X + r.entre(-8, 8), ch - a); g.quadraticCurveTo(X + 12, ch - a * 0.5, X + 14, ch - 6); g.fill(); } luz(g, x + 135, ch - 60, 400, '#ff8a3a', 0.55); },
    };
    const n = norm(o.local || ''), quer = /bibliot|arquiv|livro|escrit/.test(n) ? ['estante', 'mesa', 'estante'] : /quarto|dormit|312|cirurg/.test(n) ? ['cama', 'relogio', 'quadros'] : /visitas|taverna|jantar|cabana|recep/.test(n) ? ['lareira', 'quadros', 'mesa'] : r.varios(['estante', 'mesa', 'quadros', 'relogio', 'lareira', 'cama'], 3);
    const vagas = r.varios([[20, 1], [w * 0.74, 1], [jx > w * 0.45 ? w * 0.2 : w * 0.55, 0]], 3); quer.forEach((m, i) => M[m](vagas[i][0]));
    return { chao: h * 0.95, x: 0.5, fundo: [jx + jw / 2, jy + jh / 2] };
  },
  floresta(g, r, w, h, p) {
    ceu(g, r, w, h, p); const lx = w * r.entre(0.38, 0.62); lua(g, lx, h * 0.3, 46, p); luz(g, lx, h * 0.55, 560, mix(p.luz, p.cor, 0.35), 0.5);
    for (let c = 0; c < 5; c++) { const t = c / 4, cor = mix(mix(p.ceu, p.luz, 0.15), p.preto, 0.25 + t * 0.75), n = 17 - c * 3; for (let i = 0; i < n; i++) { let x = ((i + r.entre(0.1, 0.9)) / n) * w; if (c > 2 && Math.abs(x - lx) < 190) x += x < lx ? -210 : 210; const l = 7 + t * t * 58, y = h * (0.66 + t * 0.26); if (c > 0 && r.chance(0.5)) arvore(g, r, x, y + 20, h * (0.7 + t * 0.6), cor, l); else { poli(g, [[x - l * 0.75, y + 30], [x - l * 0.35, -20], [x + l * 0.4, -20], [x + l * 0.8, y + 30]], cor); g.strokeStyle = cor; g.lineCap = 'round'; for (let k = 0; k < 5; k++) { const Y = r.entre(0, y * 0.7), s = r.um([-1, 1]), e = r.entre(40, 130) * (0.5 + t); g.lineWidth = l * 0.18; g.beginPath(); g.moveTo(x, Y); g.quadraticCurveTo(x + s * e * 0.6, Y - 6, x + s * e, Y - e * 0.45); g.stroke(); } } } morros(g, r, w, h * (0.69 + t * 0.2), 16, cor); if (c < 4) nevoa(g, r, w, h, mix(p.cor, p.luz, 0.45), 0.42 - t * 0.2, h * 0.3, h * 0.55); }
    poli(g, [[lx - 34, h * 0.74], [lx + 34, h * 0.74], [lx + 210, h], [lx - 250, h]], rgba(mix(p.cor, p.luz, 0.3), 0.13));
    return { chao: h * 0.95, x: lx / w, fundo: [lx, h * 0.45] };
  },
  cemiterio(g, r, w, h, p) {
    ceu(g, r, w, h, p); lua(g, w * r.entre(0.55, 0.8), h * 0.24, r.entre(50, 78), p); morros(g, r, w, h * 0.6, 60, mix(p.ceu, p.preto, 0.5)); arvore(g, r, w * r.entre(0.12, 0.24), h * 0.74, 560, mix(p.preto, p.ceu, 0.12), 30);
    for (let c = 0; c < 4; c++) { const t = c / 3, y = h * (0.62 + t * 0.27), e = 0.5 + t * 1.2, cor = mix(mix(p.ceu, p.preto, 0.5), p.preto, t); morros(g, r, w, y, 22, cor); for (let i = 0, n = 13 - c * 3; i < n; i++) { const x = ((i + r.entre(0.15, 0.85)) / n) * w, a = r.entre(46, 84) * e, l = a * 0.55; if (c > 1 && Math.abs(x - w * 0.5) < 150) continue; g.save(); g.translate(x, y + 8); g.rotate(r.entre(-0.13, 0.13)); g.fillStyle = degrade(g, -l / 2, 0, l / 2, 0, cor, mix(cor, p.luz, 0.14)); const k = r.int(0, 3); if (k === 0) { g.fillRect(-l * 0.12, -a * 1.25, l * 0.24, a * 1.35); g.fillRect(-l * 0.5, -a * 0.95, l, l * 0.22); } else if (k === 1) { poli(g, [[-l / 2, 10], [-l / 2, -a * 0.8], [0, -a * 1.1], [l / 2, -a * 0.8], [l / 2, 10]], g.fillStyle); } else { g.beginPath(); g.moveTo(-l / 2, 10); g.lineTo(-l / 2, -a * 0.65); g.arc(0, -a * 0.65, l / 2, Math.PI, 0); g.lineTo(l / 2, 10); g.fill(); } g.restore(); } nevoa(g, r, w, h, mix(p.cor, p.luz, 0.5), 0.36 - t * 0.12, y - 90, 190); }
    return { chao: h * 0.94, x: 0.5, fundo: [w * 0.5, h * 0.45] };
  },
  caverna(g, r, w, h, p) {
    const cx = w * r.entre(0.44, 0.56), cy = h * 0.5; g.fillStyle = mix(p.cor, p.fundo, 0.35); g.fillRect(0, 0, w, h); luz(g, cx, cy, 520, p.luz, 0.75); nevoa(g, r, w, h, p.preto, 0.5);
    for (let c = 0; c < 5; c++) { const t = c / 4, R = 0.2 + t * 0.42, cor = mix(mix(p.cor, p.fundo, 0.55), p.preto, 0.2 + t * 0.8), n = 60, pts = [], f1 = r() * 7, f2 = r() * 7; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, baixo = Math.sin(a) > 0.35, d = R * (1 + 0.1 * Math.sin(a * 3 + f1) + 0.07 * Math.sin(a * 7 + f2) + r.entre(-0.025, 0.025) - (Math.sin(a) < -0.35 && r.chance(0.17) ? r.entre(0.1, 0.24) : 0)); pts.push([cx + Math.cos(a) * d * w * 0.95, baixo ? Math.min(cy + Math.sin(a) * d * h * 1.15, h * (0.6 + t * 0.32) + r.entre(-5, 5)) : cy + Math.sin(a) * d * h * 1.15]); } g.fillStyle = cor; g.beginPath(); g.rect(-9, -9, w + 18, h + 18); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill('evenodd'); g.strokeStyle = rgba(p.luz, 0.16 * (1 - t)); g.lineWidth = 3; g.stroke(); nevoa(g, r, w, h, mix(p.cor, p.luz, 0.3), 0.16 * (1 - t), h * 0.35, h * 0.5); }
    for (let i = 0; i < 7; i++) { const x = cx + r.um([-1, 1]) * r.entre(190, 480), y = h * r.entre(0.8, 0.93), a = r.int(14, 34); g.fillStyle = mix(p.luz, '#ffffff', 0.1); g.fillRect(x - 5, y - a, 10, a); g.fillStyle = '#fff2c8'; g.beginPath(); g.ellipse(x, y - a - 9, 4, 10, 0, 0, 7); g.fill(); luz(g, x, y - a - 8, 110, '#ffb35c', 0.6); }
    return { chao: h * 0.93, x: cx / w, fundo: [cx, cy], simbolo: [cx, h * 0.87, 430, 110] };
  },
  nave(g, r, w, h, p, o) {
    const cx = w / 2, ch = h * 0.66; g.fillStyle = degrade(g, 0, 0, 0, h, p.preto, p.meio, p.perto); g.fillRect(0, 0, w, h); const R = 108, ry = h * 0.27;
    luz(g, cx, ry, 520, p.cor, 0.7); luz(g, cx, ry, 300, p.luz, 0.6); g.save(); g.beginPath(); g.arc(cx, ry, R, 0, 7); g.clip(); for (let a = 0; a < 3; a++) for (let i = 0; i < 12; i++) { const t0 = (i / 12) * 6.284 + a * 0.26; g.fillStyle = mix(r.um([p.cor, p.luz, '#3a6ea8', '#b8542c']), p.luz, r.entre(0, 0.45)); g.beginPath(); g.moveTo(cx, ry); g.arc(cx, ry, R * (1 - a * 0.31), t0, t0 + 0.524); g.fill(); } g.strokeStyle = p.preto; g.lineWidth = 5; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(cx, ry); g.lineTo(cx + Math.cos(i * 0.5236) * R, ry + Math.sin(i * 0.5236) * R); g.stroke(); } for (const q of [1, 0.69, 0.38]) { g.beginPath(); g.arc(cx, ry, R * q, 0, 7); g.stroke(); } g.restore();
    g.fillStyle = degrade(g, 0, ch, 0, h, mix(p.meio, p.luz, 0.18), p.preto); poli(g, [[cx - 170, ch], [cx + 170, ch], [w + 200, h], [-200, h]], g.fillStyle); g.save(); g.globalCompositeOperation = 'screen'; poli(g, [[cx - 60, ry], [cx + 60, ry], [cx + 300, h], [cx - 300, h]], degrade(g, 0, ry, 0, h, rgba(p.luz, 0.3), rgba(p.cor, 0.05))); g.restore();
    g.fillStyle = p.perto; g.fillRect(cx - 70, ch - 58, 140, 66); g.fillStyle = mix(p.luz, p.cor, 0.35); g.fillRect(cx - 78, ch - 64, 156, 8); for (const x of [-56, -36, 36, 56]) { g.fillStyle = p.luz; g.fillRect(cx + x - 2, ch - 88, 5, 24); luz(g, cx + x, ch - 94, 60, '#ffb35c', 0.8); }
    for (let i = 4; i >= 0; i--) { const e = 1 - i * 0.165, X = 190 + 430 * e * e, l = 20 + 58 * e * e, b = ch + (h * 1.02 - ch) * e * e * e, cor = mix(mix(p.meio, p.cor, 0.1), p.preto, e * e), topo = h * (0.16 - e * 0.28); for (const s of [-1, 1]) { const x = cx + s * X; g.fillStyle = degrade(g, x - (s * l) / 2, 0, x + (s * l) / 2, 0, mix(cor, p.luz, 0.2), cor); g.fillRect(x - l / 2, topo, l, b - topo); g.fillStyle = cor; g.fillRect(x - l * 0.7, b - l * 0.35, l * 1.4, l * 0.4); g.fillRect(x - l * 0.65, topo + h * 0.2, l * 1.3, l * 0.22); } g.strokeStyle = cor; g.lineWidth = l * 0.55; g.beginPath(); g.ellipse(cx, topo + h * 0.21, X, h * 0.3 * e + 40, 0, Math.PI, 0); g.stroke(); }
    for (let i = 0; i < 5; i++) { const e = 0.35 + i * 0.17, y = ch + (h - ch) * e * e * 1.15, l = 210 * e * 1.7, a = 54 * e * e * 1.7; for (const s of [-1, 1]) { g.fillStyle = mix(p.preto, p.cor, 0.12 * (1 - e)); g.fillRect(s < 0 ? cx - 70 * e * 1.9 - l : cx + 70 * e * 1.9, y - a, l, a * 1.3); g.fillStyle = rgba(p.luz, 0.16); g.fillRect(s < 0 ? cx - 70 * e * 1.9 - l : cx + 70 * e * 1.9, y - a, l, 3); } }
    return { chao: h * 0.93, x: 0.5, fundo: [cx, ry], simbolo: [cx, h * 0.86, 360, 80] };
  },
  mar(g, r, w, h, p, o) {
    ceu(g, r, w, h, p); const lx = w * r.entre(0.25, 0.42), y = h * 0.6; lua(g, lx, h * 0.24, 58, p); g.fillStyle = degrade(g, 0, y, 0, h, mix(p.ceu, p.preto, 0.35), p.preto); g.fillRect(0, y, w, h); for (let i = 0; i < 260; i++) { const t = r() ** 1.5, Y = y + t * (h - y), l = 14 + t * 130, perto = r.chance(0.5); g.fillStyle = rgba(perto ? p.luz : p.cor, perto ? 0.34 * (1 - t * 0.5) : 0.12); g.fillRect((perto ? lx + r.entre(-1, 1) * (24 + t * 130) : r() * w) - l / 2, Y, l, 1.5 + t * 3); }
    morros(g, r, w * 0.3, y + 4, 40, mix(p.ceu, p.preto, 0.6)); const b = w * 0.68; if (o.lugar === 'navio') { poli(g, [[b - 260, y - 60], [b + 330, y - 84], [b + 290, y + 34], [b - 200, y + 34]], p.perto); g.fillStyle = p.perto; g.fillRect(b + 80, y - 190, 170, 120); g.fillRect(b + 120, y - 250, 40, 70); for (const x of [-150, -20]) { g.fillRect(b + x, y - 260, 7, 200); g.fillRect(b + x - 50, y - 220, 107, 4); } for (let i = 0; i < 6; i++) { const on = r.chance(0.5); g.fillStyle = on ? p.luz : p.meio; g.fillRect(b + 94 + i * 25, y - 160, 14, 16); if (on) luz(g, b + 101 + i * 25, y - 152, 70, p.luz, 0.6); } } else { poli(g, [[b - 60, y + 16], [b + 120, y + 16], [b + 96, y + 44], [b - 36, y + 44]], p.preto); g.fillStyle = p.preto; g.fillRect(b + 20, y - 100, 5, 120); poli(g, [[b + 27, y - 96], [b + 27, y + 4], [b + 86, y + 4]], mix(p.preto, p.cor, 0.25)); }
    nevoa(g, r, w, h, mix(p.cor, p.luz, 0.5), 0.4, y - 80, 170); poli(g, [[w * 0.4, h * 0.77], [w * 0.52, h * 0.77], [w * 0.8, h], [w * 0.2, h]], mix(p.preto, p.cor, 0.12)); g.strokeStyle = p.preto; g.lineWidth = 4; for (let i = 0; i < 10; i++) { const t = (i / 10) ** 1.6, Y = h * (0.77 + 0.23 * t); g.beginPath(); g.moveTo(w * (0.4 - 0.2 * t), Y); g.lineTo(w * (0.52 + 0.28 * t), Y); g.stroke(); } for (const [x, Y, a] of [[0.39, 0.79, 60], [0.53, 0.79, 60], [0.3, 0.9, 130], [0.68, 0.9, 130]]) { g.fillStyle = p.preto; g.fillRect(w * x - a / 14, h * Y - a, a / 7, a * 2); }
    return { chao: h * 0.95, x: 0.46, fundo: [lx, h * 0.3] };
  },
};

// gente vista de costas, em silhueta: dá escala à cena
function vulto(g, r, x, y, a, cor, sis, lanterna, p) {
  g.save(); g.translate(x, y); g.fillStyle = cor; const l = a * 0.13;
  g.beginPath(); g.ellipse(0, -a * 0.91, a * 0.062, a * 0.078, 0, 0, 7); g.fill();
  if (sis === 'd2t' || r.chance(0.4)) poli(g, [[-l * 0.95, -a * 0.79], [0, -a * 0.86], [l * 0.95, -a * 0.79], [l * 1.35, -a * 0.12], [-l * 1.35, -a * 0.12]], cor);
  else { poli(g, [[-l, -a * 0.77], [-l * 0.4, -a * 0.84], [l * 0.4, -a * 0.84], [l, -a * 0.77], [l * 0.82, -a * 0.42], [-l * 0.82, -a * 0.42]], cor); for (const s of [-1, 1]) poli(g, [[s * l, -a * 0.78], [s * l * 1.35, -a * 0.44], [s * l * 1.05, -a * 0.43], [s * l * 0.7, -a * 0.72]], cor); }
  for (const s of [-1, 1]) poli(g, [[s * l * 0.1, -a * 0.46], [s * l * 0.85, -a * 0.46], [s * l * 0.78, 0], [s * l * 0.28, 0]], cor);
  if (sis === 'd2t') { g.save(); g.rotate(0.12); g.fillRect(l * 0.9, -a * 1.02, a * 0.018, a * 0.75); g.fillRect(l * 0.7, -a * 0.42, a * 0.08, a * 0.016); g.restore(); }
  g.restore();
  if (lanterna) { const lx = x + l * 1.2, ly = y - a * 0.44; const dx = lanterna[0] - lx, dy = lanterna[1] - ly, d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * d * 0.2, ny = (dx / d) * d * 0.2;
    g.save(); g.globalCompositeOperation = 'screen'; g.filter = 'blur(5px)'; poli(g, [[lx, ly], [lanterna[0] + nx, lanterna[1] + ny], [lanterna[0] - nx, lanterna[1] - ny]], degrade(g, lx, ly, lanterna[0], lanterna[1], rgba(p.luz, 0.36), rgba(p.luz, 0))); g.restore(); luz(g, lx, ly, 34, p.luz, 0.9); }
}

// criatura sem ilustração: o desenho de 12x12 do token vira uma silhueta lisa com os olhos acesos
async function silhueta(nome, p) {
  const s = await carregar(spriteUrl(nome)); if (!s) return null;
  const T = 480, [c, g] = folha(T, T), [k, q] = folha(12, 12); q.drawImage(s, 0, 0); const px = q.getImageData(0, 0, 12, 12).data;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.filter = 'blur(13px)'; g.drawImage(s, 0, 0, T, T); g.filter = 'none';
  const d = g.getImageData(0, 0, T, T), [cr, cg, cb] = hex(p.preto);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = cr; d.data[i + 1] = cg; d.data[i + 2] = cb; d.data[i + 3] = Math.max(0, Math.min(255, (d.data[i + 3] - 104) * 9)); }
  g.putImageData(d, 0, 0);
  for (let y = 0; y < 7; y++) for (let x = 0; x < 12; x++) { const i = (y * 12 + x) * 4; if (px[i + 3] && px[i] > 245 && px[i + 1] > 245) { const X = (x + 0.5) * 40, Y = (y + 0.5) * 40; luz(g, X, Y, 46, p.cor, 1); g.fillStyle = p.luz; g.beginPath(); g.ellipse(X, Y, 11, 8, 0, 0, 7); g.fill(); } }
  return c;
}
export const recorte = async (a, figura, p) => (a.foto && (await figura('foto:' + a.foto))) || (a.art && (await figura(a.art))) || (a.img && (await figura(a.img))) || silhueta(a.n, p);

export { paleta };
const acabamento = async (g, r, w, h, p, figura, sis) => {
  nevoa(g, r, w, h, mix(p.cor, p.luz, 0.4), 0.3, h * 0.66, h * 0.4);
  const tex = sis === 'op' && (await figura('rpg-op/tex/sangue_bg.jpg')); if (tex) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.34; g.filter = 'grayscale(1) contrast(1.5)'; g.drawImage(tex, 0, 0, w, h); g.restore(); }
  const v = g.createRadialGradient(w / 2, h * 0.5, h * 0.35, w / 2, h * 0.5, w * 0.68); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  const [c, q] = folha(320, 200), d = q.createImageData(320, 200); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = r() * 255; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.13; g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
};

// o: { tipo, s, elemento, hora, lugar, local, sis, ameacas: [], qtd, vultos, capa }
// imagem do grupo cobrindo o quadro; "foco" 0 mostra o topo, 0.5 o meio
const cobrir = (g, im, w, h, foco = 0.5) => { const k = Math.max(w / im.width, h / im.height), W = im.width * k, H = im.height * k; g.imageSmoothingQuality = 'high'; g.drawImage(im, (w - W) / 2, (h - H) * foco, W, H); };
const caber = (g, im, x, y, w, h, base = 1) => { const k = Math.min(w / im.width, h / im.height), W = im.width * k, H = im.height * k; g.imageSmoothingQuality = 'high'; g.drawImage(im, x + (w - W) / 2, y + (h - H) * base, W, H); };

// o.foto: fundo do grupo no lugar do cenário pintado; o.limpo: só o fundo, para a mesa
export async function pintarCena(o, figura) {
  const [w, h] = TELA.cena, [cv, g] = folha(w, h), r = sorte('cena' + o.s), p = paleta(o.elemento, o.hora);
  let e;
  if (o.foto) {
    cobrir(g, o.foto, w, h); if (o.limpo) return cv;
    g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = rgba(p.cor, 0.45); g.fillRect(0, 0, w, h); g.restore();
    g.fillStyle = degrade(g, 0, 0, 0, h, rgba(p.preto, 0.05), rgba(p.preto, 0.1), rgba(p.preto, 0.5)); g.fillRect(0, 0, w, h); e = { x: 0.62, chao: h * 0.94 };
  } else e = (PINTOR[o.tipo] || PINTOR.sala)(g, r, w, h, p, o);
  const simb = o.sis === 'op' && o.simbolo && !o.foto && !o.limpo && (await figura(`simbolo:${o.elemento}`));
  if (simb) { const [x, y, l, a] = e.simbolo || [e.x * w, h * 0.88, 380, 90]; g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.85; g.translate(x, y); g.shadowColor = p.cor; g.shadowBlur = 26; g.strokeStyle = p.cor; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, l / 1.7, a / 1.5, 0, 0, 7); g.stroke(); g.drawImage(tingir(simb, mix(p.cor, p.luz, 0.3)), -l / 2, -a / 2, l, a); g.restore(); luz(g, x, y, l * 0.8, p.cor, 0.45); }
  for (const a of o.ameacas || []) {
    const im = await recorte(a, figura, p); if (!im) continue;
    const alt = h * ({ Minúsculo: 0.3, Pequeno: 0.4, Médio: 0.6, Grande: 0.72, Enorme: 0.84, Colossal: 0.92 }[a.tam] || 0.6) * (o.capa ? 1.12 : 1) * (o.qtd > 1 ? 0.8 : 1), n = Math.min(4, o.qtd || 1);
    for (let i = n - 1; i >= 0; i--) {
      const k = Math.min(1, (w * (n > 1 ? 0.24 : 0.62)) / ((im.width / im.height) * alt)), H = alt * k * (1 - i * 0.13), W = (im.width / im.height) * H, x = w * (o.capa ? 0.69 : e.x) + (n > 1 ? (i - (n - 1) / 2) * 235 : 0), y = e.chao - i * 13;
      const [c, q] = folha(Math.ceil(W), Math.ceil(H)); if (i % 2) { q.translate(W, 0); q.scale(-1, 1); } q.drawImage(im, 0, 0, W, H); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = degrade(q, 0, 0, 0, H, rgba(p.cor, 0.1), rgba(p.preto, 0.2 + i * 0.12), rgba(p.preto, 0.82)); q.fillRect(0, 0, W, H);
      luz(g, x, y - H * 0.55, Math.max(W, H) * 0.75, mix(p.cor, p.luz, 0.3), 0.42); g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.ellipse(x, y, W * 0.42, 17, 0, 0, 7); g.fill(); g.save(); g.shadowColor = rgba(mix(p.cor, p.luz, 0.4), 0.85); g.shadowBlur = 20; g.drawImage(c, x - W / 2, y - H); g.restore();
    }
  }
  const nv = o.foto || o.limpo ? 0 : o.vultos ?? 2; for (let i = 0; i < nv; i++) { const tem = o.ameacas?.length, x = tem || o.capa ? w * (0.1 + i * 0.085) + r.entre(-8, 8) : w * e.x + (i - (nv - 1) / 2) * 105 + r.entre(-14, 14), a = h * (tem ? 0.4 : 0.33) * r.entre(0.94, 1.05); vulto(g, r, x, h * (tem ? 1.0 : 0.965), a, mix('#020203', p.fundo, 0.35), o.sis, i === nv - 1 && o.sis === 'op' ? [x + (tem ? 330 : 360), h * (tem ? 0.66 : 0.8)] : null, p); }
  await acabamento(g, r, w, h, p, figura, o.sis);
  return cv;
}

// ------------------------------------------------------------ retratos: rosto em duas luzes, meio na sombra
export async function pintarRetrato(q, o, figura) {
  // o.semFundo: só a pessoa, com transparência, para o token
  const [w, h] = TELA.retrato, [cv, g] = folha(w, h), r = sorte('rosto' + q.arte), p = paleta(o.elemento, 'noite'), fem = q.g === 'f', of = norm(q.oficio);
  g.fillStyle = degrade(g, 0, 0, w, h, mix(p.meio, p.cor, 0.35), p.fundo); g.fillRect(0, 0, w, h); g.save(); g.globalAlpha = 0.6; g.drawImage(tingir(nuvem(r, 240, 300, 5), p.preto), 0, 0, w, h); g.restore();
  const simb = o.sis === 'op' && (await figura(`simbolo:${o.elemento}`)); if (simb) { 
    const t = tingir(simb, p.luz, 540, 505), k = t.getContext('2d'), m = k.createRadialGradient(270, 252, 120, 270, 252, 262);
    m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); k.globalCompositeOperation = 'destination-in'; k.fillStyle = m; k.fillRect(0, 0, 540, 505);
    g.save(); g.globalAlpha = 0.24; g.drawImage(t, w / 2 - 270, 40); g.restore();
  } luz(g, w * 0.2, h * 0.3, 420, p.luz, 0.35);
  if (o.semFundo) g.clearRect(0, 0, w, h);
  const velho = /aposentad|vi[uú]v|coveiro|benzedeira|veterano|eremita|padre|abade|mordomo|faroleiro/.test(of) || r.chance(0.22), pele = r.um(['#e0b08c', '#c98e66', '#a86c48', '#7d4d33', '#5b3828', '#d9a57c', '#b97a55']), cab = velho ? r.um(['#a8a7a5', '#8b8885', '#c6c2bb']) : r.um(['#1c1614', '#2d1d15', '#4a2c1b', '#6d4526', '#15151a', '#7a3520', '#8c6a3c']), S = mix(pele, p.fundo, 0.72), Lz = mix(pele, p.luz, 0.34), cx = w / 2 + r.entre(-8, 8), y0 = 330, L = r.entre(108, 122) - (fem ? 8 : 0), A = r.entre(142, 156), queixo = fem ? r.entre(0.34, 0.44) : r.entre(0.46, 0.62), lado = 1;
  const roupa = r.um(o.sis === 'd2t' ? ['#4a3a2c', '#3a4438', '#4a2f34', '#33394a'] : ['#2c3038', '#3b332c', '#33403c', '#45303a', '#262a30']), R2 = mix(roupa, p.fundo, 0.65);
  const cabeca = () => { g.beginPath(); g.moveTo(cx - L, y0 - 20); g.bezierCurveTo(cx - L * 1.04, y0 - A * 1.12, cx + L * 1.04, y0 - A * 1.12, cx + L, y0 - 20); g.bezierCurveTo(cx + L * 0.99, y0 + A * 0.5, cx + L * (queixo + 0.24), y0 + A * 0.82, cx + L * queixo * 0.62, y0 + A); g.quadraticCurveTo(cx, y0 + A * 1.07, cx - L * queixo * 0.62, y0 + A); g.bezierCurveTo(cx - L * (queixo + 0.24), y0 + A * 0.82, cx - L * 0.99, y0 + A * 0.5, cx - L, y0 - 20); g.closePath(); };
  const veu = /freira|devota|benzedeira/.test(of), estilo = veu ? 'lateral' : fem ? r.um(['longo', 'coque', 'chanel', 'longo', 'cacheado', 'curto']) : r.um(['curto', 'curto', 'lateral', 'careca', 'cacheado', 'medio']);
  // cabelo de trás
  g.fillStyle = degrade(g, cx - L * 1.4, 0, cx + L * 1.3, 0, cab, mix(cab, p.preto, 0.75)); if (estilo === 'longo') { g.beginPath(); g.moveTo(cx - L * 1.1, y0 - 40); g.bezierCurveTo(cx - L * 1.2, y0 - A * 1.4, cx + L * 1.2, y0 - A * 1.4, cx + L * 1.1, y0 - 40); g.bezierCurveTo(cx + L * 1.3, y0 + 130, cx + L * 1.45, y0 + 250, cx + L * 1.2, y0 + 330); g.lineTo(cx - L * 1.2, y0 + 330); g.bezierCurveTo(cx - L * 1.45, y0 + 250, cx - L * 1.3, y0 + 130, cx - L * 1.1, y0 - 40); g.fill(); } else if (estilo === 'chanel' || estilo === 'medio') { g.beginPath(); g.ellipse(cx, y0 - 10, L * 1.22, A * 1.06, 0, 0, 7); g.fill(); } else if (estilo === 'coque') { g.beginPath(); g.arc(cx + 16, y0 - A * 1.16, 52, 0, 7); g.fill(); } else if (estilo === 'cacheado') for (let i = 0; i < 46; i++) { const a = r.entre(Math.PI * 0.86, Math.PI * 2.14); g.beginPath(); g.arc(cx + Math.cos(a) * L * 1.12, y0 - 30 + Math.sin(a) * A * 0.98, r.entre(24, 42), 0, 7); g.fill(); }
  // ombros, pescoço e gola
  g.fillStyle = degrade(g, cx - 150, 0, cx + 170, 0, mix(roupa, p.luz, 0.22), roupa, R2); g.beginPath(); const om = fem ? 212 : 258; g.moveTo(cx - om - 30, h); g.bezierCurveTo(cx - om, y0 + 270, cx - 130, y0 + 236, cx - 60, y0 + 200); g.lineTo(cx + 60, y0 + 200); g.bezierCurveTo(cx + 130, y0 + 236, cx + om, y0 + 270, cx + om + 30, h); g.fill();
  const pc = fem ? 46 : 60; poli(g, [[cx - pc, y0 + 80], [cx + pc, y0 + 80], [cx + pc + 12, y0 + 222], [cx, y0 + 284], [cx - pc - 12, y0 + 222]], degrade(g, cx - pc, 0, cx + pc, 0, mix(pele, S, 0.25), S, S)); poli(g, [[cx - pc, y0 + 116], [cx + pc, y0 + 116], [cx + pc, y0 + 196], [cx - 6, y0 + 206]], rgba(p.preto, 0.55));
  const religioso = /padre|capel|sacrist|frei|dev/.test(of); if (religioso) { g.fillStyle = p.preto; g.fillRect(cx - pc - 16, y0 + 192, pc * 2 + 32, 40); g.fillStyle = '#e8e6df'; g.fillRect(cx - 22, y0 + 192, 44, 34); } else if (o.sis === 'd2t') { poli(g, [[cx - pc - 60, y0 + 210], [cx, y0 + 330], [cx + pc + 60, y0 + 210], [cx + pc + 90, y0 + 280], [cx, y0 + 400], [cx - pc - 90, y0 + 280]], mix(R2, p.cor, 0.22)); g.fillStyle = mix(p.luz, p.cor, 0.4); g.beginPath(); g.arc(cx, y0 + 352, 15, 0, 7); g.fill(); } else for (const s of [-1, 1]) poli(g, [[cx + s * (pc + 4), y0 + 178], [cx + s * 6, y0 + 292], [cx + s * 74, y0 + 334], [cx + s * (pc + 58), y0 + 222]], s < 0 ? mix(roupa, p.luz, 0.3) : mix(R2, p.preto, 0.3));
  for (const s of [-1, 1]) { g.fillStyle = s < 0 ? pele : S; g.beginPath(); g.ellipse(cx + s * L * 1.0, y0 + 6, 17, 32, s * 0.12, 0, 7); g.fill(); }
  cabeca(); g.fillStyle = degrade(g, cx - L, 0, cx + L * 0.4, 0, Lz, pele, mix(pele, S, 0.3)); g.fill();
  g.save(); cabeca(); g.clip();
  // sombra: desce da testa, contorna o nariz e fecha no queixo; sobra um triângulo de luz na bochecha
  g.fillStyle = S; g.beginPath(); g.moveTo(cx + 22, y0 - A * 1.2); g.bezierCurveTo(cx + 40, y0 - 90, cx + 6, y0 - 50, cx + 9, y0 - 22); g.lineTo(cx + 24, y0 + 44); g.quadraticCurveTo(cx + 26, y0 + 58, cx + 6, y0 + 62); g.lineTo(cx + 8, y0 + 84); g.quadraticCurveTo(cx + 22, y0 + 110, cx + 2, y0 + A * 1.2); g.lineTo(cx + 260, y0 + 300); g.lineTo(cx + 260, y0 - 300); g.fill(); poli(g, [[cx + 32, y0 + 8], [cx + 68, y0 + 10], [cx + 42, y0 + 52]], mix(S, pele, 0.5));
  g.fillStyle = rgba(S, 0.45); g.beginPath(); g.moveTo(cx - L, y0 + 26); g.quadraticCurveTo(cx - L * 0.55, y0 + 62, cx - L * 0.42, y0 + A); g.lineTo(cx - L - 20, y0 + A); g.fill();
  // olhos
  const oy = y0 - 8, ox = L * 0.43, cansado = /olheira|dormiu/.test(q.aparencia), iris = r.um(['#4a2f1c', '#2f2a24', '#54683f', '#4c6d86', '#6b4a26']); for (const s of [-1, 1]) { const X = cx + s * ox, esc = s > 0; g.fillStyle = rgba(S, esc ? 0 : 0.55); g.beginPath(); g.ellipse(X, oy - 2, 33, 21, 0, 0, 7); g.fill(); g.fillStyle = esc ? mix('#d8d4cc', S, 0.55) : '#e9e4da'; g.beginPath(); g.moveTo(X - 23, oy + 2); g.quadraticCurveTo(X, oy - 14, X + 23, oy); g.quadraticCurveTo(X, oy + 12, X - 23, oy + 2); g.fill(); g.fillStyle = esc ? mix(iris, S, 0.4) : iris; g.beginPath(); g.arc(X + 2, oy - 1, 8.5, 0, 7); g.fill(); g.fillStyle = '#0a0908'; g.beginPath(); g.arc(X + 2, oy - 1, 4.2, 0, 7); g.fill(); g.fillStyle = esc ? p.cor : '#fff'; g.beginPath(); g.arc(X - 1, oy - 4, 2, 0, 7); g.fill(); g.strokeStyle = mix(S, p.preto, 0.7); g.lineCap = 'round'; g.lineWidth = fem ? 5 : 4; g.beginPath(); g.moveTo(X - 25, oy + 2); g.quadraticCurveTo(X, oy - 17, X + 25, oy - 1); g.stroke(); g.lineWidth = 1.8; g.strokeStyle = rgba(S, 0.9); g.beginPath(); g.moveTo(X - 19, oy + (cansado ? 17 : 13)); g.quadraticCurveTo(X, oy + (cansado ? 27 : 19), X + 20, oy + 12); g.stroke(); const tr = q.papel === 'cul' ? 9 : q.papel === 'vit' || q.papel === 'tes' ? -6 : 2; g.strokeStyle = mix(cab, p.preto, esc ? 0.6 : 0.25); g.lineWidth = fem ? 6 : 10; g.beginPath(); g.moveTo(X - s * 22, oy - 25 + tr); g.quadraticCurveTo(X + s * 6, oy - 38, X + s * 30, oy - 25); g.stroke(); }
  // nariz, boca, marcas
  g.strokeStyle = rgba(mix(S, p.preto, 0.4), 0.8); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 16, y0 + 50); g.quadraticCurveTo(cx - 6, y0 + 62, cx + 12, y0 + 58); g.stroke(); const by = y0 + 92, bl = fem ? 32 : 37; g.fillStyle = mix(pele, fem ? '#8c2f36' : '#7a3a32', fem ? 0.55 : 0.35); g.beginPath(); g.moveTo(cx - bl, by); g.quadraticCurveTo(cx - 12, by - 11, cx, by - 5); g.quadraticCurveTo(cx + 12, by - 11, cx + bl, by); g.quadraticCurveTo(cx, by + (fem ? 20 : 15), cx - bl, by); g.fill(); g.strokeStyle = mix(S, p.preto, 0.6); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - bl - 3, by + 1); g.quadraticCurveTo(cx, by + (q.papel === 'cul' ? -1 : 4), cx + bl + 3, by + (q.papel === 'cul' ? -4 : 2)); g.stroke();
  if (velho) { g.strokeStyle = rgba(S, 0.65); g.lineWidth = 2.5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 27, y0 + 48); g.quadraticCurveTo(cx + s * 52, y0 + 76, cx + s * 50, y0 + 104); g.stroke(); } for (const k of [66, 82]) { g.beginPath(); g.moveTo(cx - 52, y0 - k); g.quadraticCurveTo(cx, y0 - k - 9, cx + 48, y0 - k); g.stroke(); } } if (/cicatriz/.test(q.aparencia)) { g.strokeStyle = mix(pele, '#ffd9cf', 0.6); g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 40, y0 + 108); g.lineTo(cx - 16, y0 + 136); g.stroke(); }
  const barba = !fem && r.um(['', '', 'cheia', 'rala', 'cavanhaque', 'bigode']); if (barba === 'cheia' || barba === 'rala') { g.fillStyle = degrade(g, cx - L, 0, cx + L * 0.5, 0, rgba(cab, barba === 'rala' ? 0.42 : 0.95), rgba(mix(cab, p.preto, 0.7), barba === 'rala' ? 0.5 : 0.96)); g.beginPath(); g.moveTo(cx - L - 4, y0 + 20); g.quadraticCurveTo(cx - L * 0.7, y0 + 74, cx - 44, y0 + 72); g.quadraticCurveTo(cx, y0 + 60, cx + 44, y0 + 72); g.quadraticCurveTo(cx + L * 0.7, y0 + 74, cx + L + 4, y0 + 20); g.lineTo(cx + L, y0 + 260); g.lineTo(cx - L, y0 + 260); g.closePath(); g.moveTo(cx - bl, by); g.quadraticCurveTo(cx, by + 22, cx + bl, by); g.quadraticCurveTo(cx, by - 14, cx - bl, by); g.fill('evenodd'); } else if (barba) { g.fillStyle = mix(cab, p.preto, 0.25); g.beginPath(); g.moveTo(cx - 42, y0 + 86); g.quadraticCurveTo(cx - 20, y0 + 64, cx, y0 + 72); g.quadraticCurveTo(cx + 20, y0 + 64, cx + 42, y0 + 86); g.quadraticCurveTo(cx, y0 + 80, cx - 42, y0 + 86); g.fill(); if (barba === 'cavanhaque') { g.beginPath(); g.ellipse(cx, y0 + A * 0.88, 25, 28, 0, 0, 7); g.fill(); } }
  g.restore();
  // cabelo da frente
  g.fillStyle = degrade(g, cx - L, 0, cx + L, 0, mix(cab, p.luz, 0.22), cab, mix(cab, p.preto, 0.78)); const topo = y0 - A * 0.98; if (estilo !== 'careca') { g.beginPath(); g.moveTo(cx - L * 1.07, y0 - 6); g.bezierCurveTo(cx - L * 1.2, topo - 52, cx + L * 1.2, topo - 52, cx + L * 1.07, y0 - 6); if (estilo === 'lateral' || estilo === 'chanel' || estilo === 'longo') { g.quadraticCurveTo(cx + L * 0.98, y0 - 66, cx + L * 0.5, y0 - 92); g.quadraticCurveTo(cx - L * 0.1, y0 - 86, cx - L * 0.5, y0 - 104); g.quadraticCurveTo(cx - L * 0.92, y0 - 72, cx - L * 1.07, y0 - 6); } else { g.quadraticCurveTo(cx + L * 0.97, y0 - 78, cx + L * 0.62, y0 - 84); for (let i = 4; i >= -4; i--) g.lineTo(cx + i * L * 0.14, y0 - 88 - (i % 2 ? r.entre(6, 18) : 0)); g.quadraticCurveTo(cx - L * 0.97, y0 - 78, cx - L * 1.07, y0 - 6); } g.fill(); g.strokeStyle = rgba(mix(cab, p.luz, 0.5), 0.2); g.lineWidth = 2; for (let i = 0; i < 9; i++) { const X = cx - L * 0.9 + i * 13; g.beginPath(); g.moveTo(X, y0 - 74 - i * 3); g.quadraticCurveTo(X + 4, topo + 14, X + 42, topo - 14); g.stroke(); } if (estilo === 'chanel') for (const s of [-1, 1]) { g.fillStyle = s < 0 ? cab : mix(cab, p.preto, 0.75); g.beginPath(); g.moveTo(cx + s * L * 0.84, y0 - 80); g.quadraticCurveTo(cx + s * L * 1.34, y0 + 20, cx + s * L * 1.04, y0 + 96); g.quadraticCurveTo(cx + s * L * 0.82, y0 + 60, cx + s * L * 0.92, y0 - 10); g.fill(); } }
  if (/oculos/.test(norm(q.aparencia))) { g.strokeStyle = '#0c0b0c'; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(cx + s * ox - 34, oy - 23, 68, 48, 17); g.stroke(); g.fillStyle = rgba(p.luz, s < 0 ? 0.2 : 0.07); g.fill(); g.beginPath(); g.moveTo(cx + s * (ox + 34), oy - 4); g.lineTo(cx + s * L, oy - 8); g.stroke(); } g.beginPath(); g.moveTo(cx - ox + 34, oy - 4); g.quadraticCurveTo(cx, oy - 12, cx + ox - 34, oy - 4); g.stroke(); }
  if (/lenco/.test(norm(q.aparencia))) { g.fillStyle = degrade(g, cx - 90, 0, cx + 90, 0, mix(p.cor, p.luz, 0.2), mix(p.cor, p.preto, 0.7)); g.beginPath(); g.moveTo(cx - 92, y0 + 176); g.quadraticCurveTo(cx, y0 + 236, cx + 92, y0 + 176); g.quadraticCurveTo(cx + 112, y0 + 250, cx, y0 + 268); g.quadraticCurveTo(cx - 112, y0 + 250, cx - 92, y0 + 176); g.fill(); poli(g, [[cx - 30, y0 + 254], [cx + 12, y0 + 258], [cx - 8, y0 + 380], [cx - 58, y0 + 366]], mix(p.cor, p.preto, 0.35)); }
  if (/vigia|seguranca|guarda|capita($| )|marin|imediato|motorista/.test(of)) { g.fillStyle = degrade(g, cx - L, 0, cx + L, 0, mix(p.perto, p.luz, 0.2), p.preto); g.beginPath(); g.moveTo(cx - L * 1.2, y0 - 82); g.bezierCurveTo(cx - L * 1.34, y0 - A * 1.36, cx + L * 1.34, y0 - A * 1.36, cx + L * 1.2, y0 - 82); g.quadraticCurveTo(cx, y0 - 116, cx - L * 1.2, y0 - 82); g.fill(); g.fillStyle = p.preto; g.beginPath(); g.moveTo(cx - L * 1.1, y0 - 86); g.quadraticCurveTo(cx, y0 - 122, cx + L * 1.1, y0 - 86); g.quadraticCurveTo(cx, y0 - 48, cx - L * 1.1, y0 - 86); g.fill(); g.fillStyle = mix(p.luz, p.cor, 0.3); g.beginPath(); g.arc(cx, y0 - 126, 12, 0, 7); g.fill(); }
  if (veu) { g.fillStyle = degrade(g, cx - L * 1.4, 0, cx + L * 1.4, 0, mix(p.perto, p.luz, 0.14), p.preto); g.beginPath(); g.moveTo(cx - L * 1.5, y0 + 330); g.bezierCurveTo(cx - L * 1.6, y0 - A * 1.6, cx + L * 1.6, y0 - A * 1.6, cx + L * 1.5, y0 + 330); g.lineTo(cx + L * 0.72, y0 + 250); g.bezierCurveTo(cx + L * 1.12, y0 + 60, cx + L * 1.12, y0 - A * 0.86, cx, y0 - A * 0.84); g.bezierCurveTo(cx - L * 1.12, y0 - A * 0.86, cx - L * 1.12, y0 + 60, cx - L * 0.72, y0 + 250); g.fill(); }
  // contraluz do elemento no lado escuro
  g.save(); g.globalCompositeOperation = 'screen'; g.strokeStyle = rgba(p.cor, 0.75); g.lineWidth = 5; g.filter = 'blur(2px)'; g.beginPath(); g.moveTo(cx + L * 0.99, y0 - 60); g.bezierCurveTo(cx + L * 1.02, y0 + A * 0.4, cx + L * (queixo + 0.26), y0 + A * 0.8, cx + L * queixo * 0.7, y0 + A * 0.98); g.stroke(); g.restore();
  if (!o.semFundo) await acabamento(g, r, w, h, p, figura, o.sis);
  return cv;
}

// retrato da ameaça: a ilustração do livro com luz de cena, ou o desenho do token ampliado
// retrato ou item a partir de uma imagem do grupo; a recortada (com transparência) ganha o fundo do elemento
export async function pintarFoto(foto, o, figura, item = false) {
  const [w, h] = TELA.retrato, [cv, g] = folha(w, h), r = sorte('foto' + o.elemento), p = paleta(o.elemento, 'noite');
  if (!foto.alfa && !item) { cobrir(g, foto.im, w, h, 0.15); return cv; }
  g.fillStyle = degrade(g, 0, 0, 0, h, p.fundo, mix(p.meio, p.cor, 0.3), p.preto); g.fillRect(0, 0, w, h); nevoa(g, r, w, h, p.cor, 0.3); luz(g, w / 2, h * 0.45, 420, p.cor, 0.55); luz(g, w / 2, h * 0.42, 260, p.luz, 0.35);
  await acabamento(g, r, w, h, p, figura, o.sis);
  g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 30; g.shadowOffsetY = 12;
  if (item) caber(g, foto.im, 60, 70, w - 120, h - 140, 0.5); else caber(g, foto.im, 0, 40, w, h - 40);
  g.restore();
  return cv;
}

export async function pintarAmeaca(a, o, figura) {
  const [w, h] = TELA.retrato, [cv, g] = folha(w, h), r = sorte('ameaca' + a.n), p = paleta(o.elemento, 'noite'); g.fillStyle = degrade(g, 0, 0, 0, h, p.fundo, mix(p.meio, p.cor, 0.25), p.preto); g.fillRect(0, 0, w, h); nevoa(g, r, w, h, p.cor, 0.35); luz(g, w / 2, h * 0.46, 430, p.cor, 0.6); luz(g, w / 2, h * 0.4, 250, p.luz, 0.35);
  const im = await recorte(a, figura, p); if (im) { const k = Math.min((w * 0.94) / im.width, (h * 0.84) / im.height), W = im.width * k, H = im.height * k; g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(w / 2, h * 0.92, W * 0.4, 20, 0, 0, 7); g.fill(); g.save(); g.shadowColor = p.cor; g.shadowBlur = 24; g.imageSmoothingQuality = 'high'; g.drawImage(im, (w - W) / 2, h * 0.93 - H, W, H); g.restore(); }
  await acabamento(g, r, w, h, p, figura, o.sis);
  return cv;
}

// ------------------------------------------------------------ pista em papel, com o símbolo do ritual quando houver
export async function pintarPista(k, o, figura) {
  const [w, h] = TELA.pista, [cv, g] = folha(w, h), r = sorte('pista' + k.x), p = paleta(o.elemento, 'noite'); g.fillStyle = p.perto; g.fillRect(0, 0, w, h); luz(g, w * 0.3, h * 0.2, 700, p.luz, 0.3); g.save(); g.translate(w / 2, h / 2); g.rotate(r.entre(-0.035, 0.035)); g.translate(-w / 2, -h / 2); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 40; g.shadowOffsetY = 14; const pap = await figura('rpg-op/tex/paper.jpg'); g.fillStyle = '#d9cfb8'; g.fillRect(50, 50, w - 100, h - 100); g.shadowColor = 'transparent'; if (pap) { g.globalCompositeOperation = 'multiply'; g.drawImage(pap, 50, 50, w - 100, h - 100); g.globalCompositeOperation = 'source-over'; } g.save(); g.beginPath(); g.rect(50, 50, w - 100, h - 100); g.clip(); g.globalAlpha = 0.28; g.drawImage(tingir(nuvem(r, 200, 270, 3), '#6b4a22'), 50, 50, w - 100, h - 100); if (o.sis === 'op' && o.elemento === 'sangue') { g.globalAlpha = 0.75; for (let i = 0; i < 26; i++) { const a = r() * 7, d = r() ** 2 * 190; g.fillStyle = '#6d0d12'; g.beginPath(); g.arc(w - 130 + Math.cos(a) * d, h - 150 + Math.sin(a) * d, r.entre(2, 24) * (1 - d / 220), 0, 7); g.fill(); } } g.restore();
  g.fillStyle = '#2a1f18'; g.textBaseline = 'top'; const corpo = (txt, x, y, l, tam, alt) => { g.font = `${tam}px "Segoe Print","Bradley Hand","Noteworthy","Comic Neue",cursive`; let lin = ''; for (const pal of txt.split(/\s+/)) { if (g.measureText(lin + ' ' + pal).width > l && lin) { g.fillText(lin, x, y); y += alt; lin = pal; } else lin = lin ? lin + ' ' + pal : pal; } g.fillText(lin, x, y); return y + alt; };
  let y = 120; const sim = k.img && (await figura(k.img)); if (sim) { const L = 430, A = (sim.height / sim.width) * L; g.save(); g.globalAlpha = 0.9; g.drawImage(tingir(sim, o.elemento === 'sangue' ? '#6d0d12' : '#241a14', L, A), w / 2 - L / 2, y + 10); g.restore(); y += A + 56; } else y = 250; const tam = sim ? 31 : k.x.length < 110 ? 50 : 40; y = corpo(k.x, 110, y, w - 220, tam, tam * 1.6); g.strokeStyle = 'rgba(42,31,24,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(110, y + 14); for (let x = 110; x < 420; x += 18) g.quadraticCurveTo(x + 9, y + 14 + r.entre(-9, 9), x + 18, y + 14); g.stroke(); g.restore();
  return cv;
}
