// Mapa de batalha visto de cima: 30 x 20 casas, sem a grade (a mesa do RPGzitos desenha a dela).
import { sorte } from './sorte.js';
import { corDe } from './arte.js';

export const COLS = 30, ROWS = 20, PX = 40;
const COR = { piso: ['#4d4740', '#46403a'], madeira: ['#5a412c', '#523a27'], pedra: ['#4b4d50', '#434548'], parede: '#17161a', grama: '#2c3a28', terra: '#4a3c2c', agua: '#1d3a4a', rua: '#3b3a3c' };

export function planta(tipo, s) {
  const r = sorte('mapa' + s), M = Array.from({ length: ROWS }, () => Array(COLS).fill(0)), salas = [], portas = [];
  const livre = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
  if (tipo === 'interno') {
    // corta o prédio em salas e abre uma porta em cada corte; assim toda sala alcança as outras
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) M[y][x] = 1;
    const cortar = (x0, y0, x1, y1, n) => {
      const l = x1 - x0 + 1, a = y1 - y0 + 1;
      if (n <= 0 || (l < 11 && a < 9)) return void salas.push([x0, y0, x1, y1]);
      const v = l >= 11 && (a < 9 || l > a * 1.25);
      // a parede nova não pode tampar uma porta que já existe na borda
      const lim = v ? [x0 + 4, x1 - 4] : [y0 + 3, y1 - 3], ok = [];
      for (let k = lim[0]; k <= lim[1]; k++) if (!portas.some(([px, py]) => (v ? px === k && (py === y0 - 1 || py === y1 + 1) : py === k && (px === x0 - 1 || px === x1 + 1)))) ok.push(k);
      if (!ok.length) return void salas.push([x0, y0, x1, y1]);
      const k = r.um(ok);
      if (v) { for (let y = y0; y <= y1; y++) M[y][k] = 0; const p = r.int(y0 + 1, y1 - 1); M[p][k] = 2; portas.push([k, p, 1]); cortar(x0, y0, k - 1, y1, n - 1); cortar(k + 1, y0, x1, y1, n - 1); }
      else { for (let x = x0; x <= x1; x++) M[k][x] = 0; const p = r.int(x0 + 1, x1 - 1); M[k][p] = 2; portas.push([p, k, 0]); cortar(x0, y0, x1, k - 1, n - 1); cortar(x0, k + 1, x1, y1, n - 1); }
    };
    cortar(1, 1, COLS - 2, ROWS - 2, 3);
    const e = r.int(3, COLS - 4); let q = e; while (q < COLS - 2 && !M[ROWS - 2][q]) q++; M[ROWS - 1][q] = 2; portas.push([q, ROWS - 1, 0]);
  } else if (tipo === 'caverna') {
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) M[y][x] = r.chance(0.58) ? 1 : 0;
    for (let k = 0; k < 4; k++) { const C = M.map((l) => [...l]); for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) { let n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) n += C[y + j][x + i]; M[y][x] = n >= 5 ? 1 : 0; } }
    // garante o salão do meio, a entrada e um caminho entre as duas partes
    for (let y = 5; y < 15; y++) for (let x = 9; x < 21; x++) if (((x - 14.5) / 6) ** 2 + ((y - 9.5) / 5) ** 2 < 1) M[y][x] = 1;
    let x = r.int(6, 23), y = ROWS - 1; while (y > 9) { M[y][x] = 1; if (livre(x + 1, y)) M[y][x + 1] = 1; if (r.chance(0.6)) y--; else x += x < 14 ? 1 : -1; }
    // tampa os bolsões que não se ligam ao salão
    const vis = new Set(['14,9']), f = [[14, 9]]; while (f.length) { const [a, b] = f.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${a + i},${b + j}`; if (livre(a + i, b + j) && M[b + j][a + i] && !vis.has(k)) { vis.add(k); f.push([a + i, b + j]); } } }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) if (M[j][i] && !vis.has(`${i},${j}`)) M[j][i] = 0;
  } else for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) M[y][x] = 1;
  return { M, salas, portas, r };
}

// imagem do grupo como mapa: preenche as 30 x 20 casas, cortando a sobra
export function pintarFotoMapa(im) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = COLS * PX; c.height = ROWS * PX;
  const k = Math.max(c.width / im.width, c.height / im.height); g.imageSmoothingQuality = 'high';
  g.drawImage(im, (c.width - im.width * k) / 2, (c.height - im.height * k) / 2, im.width * k, im.height * k); return c;
}
export function pintarMapa({ tipo, s, elemento, lugar, simbolo }) {
  const W = COLS * PX, H = ROWS * PX, c = document.createElement('canvas'); c.width = W; c.height = H;
  // casas que o desenho ocupa: viram paredes e objetos na mesa
  const ocupa = (c.ocupa = { w: [], o: [] }), marca = (k, x, y) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < COLS && y < ROWS) ocupa[k].push(y * COLS + x); };
  const g = c.getContext('2d'), { M, salas, portas, r } = planta(tipo, s), cor = corDe(elemento), q = (x, y, l, a, k) => { g.fillStyle = k; g.fillRect(x, y, l, a); };
  const sombra = (f, b = 10) => { g.save(); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = b; g.shadowOffsetX = 4; g.shadowOffsetY = 5; f(); g.restore(); };
  const manchas = (n, k, a) => { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, R = r.entre(30, 150), d = g.createRadialGradient(x, y, 0, x, y, R); d.addColorStop(0, k); d.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = d; g.fillRect(x - R, y - R, R * 2, R * 2); } g.globalAlpha = 1; };
  const pedra = (x, y, R, k = '#5a5b5e') => { marca('o', x / PX, y / PX); sombra(() => { g.fillStyle = k; g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.284, d = R * r.entre(0.78, 1.1); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); }); };
  const copa = (x, y, R) => { for (let j = Math.floor((y - R) / PX); j <= (y + R) / PX; j++) for (let i = Math.floor((x - R) / PX); i <= (x + R) / PX; i++) if (Math.hypot((i + 0.5) * PX - x, (j + 0.5) * PX - y) < R * 0.72) marca('o', i, j); sombra(() => { g.fillStyle = r.um(['#1d2f1c', '#23361f', '#1a2a1e']); g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.284, d = R * (i % 2 ? 0.86 : 1.06); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); }, 16); for (let i = 0; i < 10; i++) { const a = r() * 7, d = r() * R * 0.65; g.fillStyle = 'rgba(120,160,90,.13)'; g.beginPath(); g.arc(x - R * 0.12 + Math.cos(a) * d, y - R * 0.14 + Math.sin(a) * d, R * 0.24, 0, 7); g.fill(); } };
  const tumulo = (x, y) => { marca('o', x / PX, y / PX); q(x + 5, y + 22, 30, 46, '#3a3226'); sombra(() => { g.fillStyle = r.um(['#7c7d80', '#6b6c70', '#86847e']); g.beginPath(); g.roundRect(x + 6, y + 6, 28, 15, [8, 8, 2, 2]); g.fill(); }); };
  const casa = (x, y, l, a) => { for (let j = 0; j < a / PX; j++) for (let i = 0; i < l / PX; i++) marca('w', x / PX + i, y / PX + j); sombra(() => { const k = r.um(['#5b3a2c', '#4b3b34', '#3f4146']); q(x, y, l, a, k); g.fillStyle = 'rgba(0,0,0,.25)'; if (l > a) g.fillRect(x, y + a / 2, l, a / 2); else g.fillRect(x + l / 2, y, l / 2, a); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; for (let i = 10; i < (l > a ? a : l); i += 10) { g.beginPath(); if (l > a) { g.moveTo(x, y + i); g.lineTo(x + l, y + i); } else { g.moveTo(x + i, y); g.lineTo(x + i, y + a); } g.stroke(); } q(x + l * 0.7, y + a * 0.2, 18, 18, '#2a2426'); }, 18); };

  if (tipo === 'interno' || tipo === 'caverna') {
    q(0, 0, W, H, tipo === 'caverna' ? '#121214' : COR.parede); const antigo = ['castelo', 'igreja', 'mina', 'cemiterio'].includes(lugar) || tipo === 'caverna';
    const pisoDe = (x, y) => { if (antigo) return COR.pedra; const i = salas.findIndex(([a, b, d, e]) => x >= a && x <= d && y >= b && y <= e); return i % 2 ? COR.madeira : COR.piso; };
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (M[y][x]) { const [a, b] = pisoDe(x, y), X = x * PX, Y = y * PX; q(X - 0.5, Y - 0.5, PX + 1, PX + 1, (x + y) % 2 ? a : b); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1; if (a === COR.madeira[0]) for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(X, Y + i * 10); g.lineTo(X + PX, Y + i * 10); g.stroke(); } else if (tipo !== 'caverna') g.strokeRect(X + 0.5, Y + 0.5, PX - 1, PX - 1); else if (r.chance(0.3)) { g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(X + r() * PX, Y + r() * PX, r.entre(2, 7), 0, 7); g.fill(); } }
    if (tipo === 'caverna') { g.fillStyle = '#121214'; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!M[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => M[y + j]?.[x + i])) sombra(() => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.284, d = PX * r.entre(0.56, 0.74); g.lineTo((x + 0.5) * PX + Math.cos(a) * d, (y + 0.5) * PX + Math.sin(a) * d); } g.closePath(); g.fill(); }, 14); }
    else for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (M[y][x] && !M[y - 1]?.[x]) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x * PX, y * PX, PX, 11); q(x * PX, y * PX - 7, PX, 7, '#2f2d33'); }
    manchas(26, '#000', 0.3); manchas(5, cor, 0.2);
    for (const [x, y, v] of portas) { const X = x * PX, Y = y * PX; sombra(() => (v ? q(X + 12, Y, 16, PX, '#7a5431') : q(X, Y + 12, PX, 16, '#7a5431'))); g.fillStyle = '#d3a55a'; g.beginPath(); g.arc(v ? X + 20 : X + 31, v ? Y + 31 : Y + 20, 3, 0, 7); g.fill(); }
    // móveis encostados nas paredes, sem tampar portas
    const perto = (x, y) => portas.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 3);
    for (const [x0, y0, x1, y1] of salas) { const usado = new Set(); for (let i = 0; i < 6; i++) { const cima = r.chance(0.6), x = r.int(x0, x1 - 1), y = cima ? y0 : r.int(y0, y1 - 1), k = [x, y, x + 1, y].join(); if (perto(x, y) || perto(x + 1, y) || [...usado].some((u) => Math.abs(u[0] - x) < 2 && Math.abs(u[1] - y) < 2)) continue; usado.add([x, y, k]); const X = x * PX, Y = y * PX; sombra(() => { const t = r.int(0, 4); for (const [i, j] of [[[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [1, 0], [0, 1]], [[0, 0]]][t]) marca('o', x + i, y + j); if (t === 0) { q(X + 4, Y + 5, 72, 26, '#3a2819'); for (let j = 0; j < 9; j++) q(X + 8 + j * 7, Y + 9, 5, 18, r.um(['#7a3b32', '#3d5a6b', '#7a6a3a', '#4a5a3d'])); } else if (t === 1) { q(X + 6, Y + 6, 34, 66, '#33251b'); q(X + 9, Y + 9, 28, 60, '#8c8a84'); q(X + 11, Y + 11, 24, 15, '#c7c4bb'); } else if (t === 2) { q(X + 6, Y + 6, 68, 34, '#5e4128'); q(X + 20, Y + 13, 20, 14, '#cfc6ae'); } else if (t === 3) { for (const [a, b] of [[8, 8], [38, 12], [20, 36]]) { q(X + a, Y + b, 25, 25, '#6a4c2e'); g.strokeStyle = '#3f2c1a'; g.strokeRect(X + a + 3, Y + b + 3, 19, 19); } } else { g.fillStyle = '#5a4028'; g.beginPath(); g.arc(X + 32, Y + 32, 25, 0, 7); g.fill(); g.fillStyle = '#6d5033'; g.beginPath(); g.arc(X + 32, Y + 32, 20, 0, 7); g.fill(); } }); } }
    if (tipo === 'caverna') for (let i = 0; i < 16; i++) { const x = r.int(2, COLS - 3), y = r.int(2, ROWS - 3); if (M[y][x] && Math.hypot(x - 14.5, y - 9.5) > 4) pedra((x + 0.5) * PX, (y + 0.5) * PX, r.entre(9, 19)); }
  } else {
    q(0, 0, W, H, tipo === 'rua' ? COR.terra : COR.grama); manchas(60, '#000', 0.22); manchas(46, '#7f9a5c', 0.09); for (let i = 0; i < 900; i++) { g.strokeStyle = r.chance(0.5) ? 'rgba(150,170,110,.16)' : 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r.entre(-4, 4), y - r.entre(4, 10)); g.stroke(); }
    const A = r.entre(0.35, 0.65) * H, amp = r.entre(40, 120), via = (x) => A + Math.sin(x / 190 + s % 7) * (tipo === 'rua' ? 14 : amp); const trilho = (l, k) => { g.strokeStyle = k; g.lineWidth = l; g.lineJoin = 'round'; g.beginPath(); for (let x = -40; x <= W + 40; x += 20) g.lineTo(x, via(x)); g.stroke(); };
    if (tipo === 'mar') { const m = (y) => W * 0.42 + Math.sin(y / 120) * 34; for (const [d, k] of [[26, '#7a6a4a'], [8, '#93c0c8'], [0, COR.agua]]) { g.fillStyle = k; g.beginPath(); g.moveTo(W, 0); for (let y = 0; y <= H; y += 20) g.lineTo(m(y) - d, y); g.lineTo(W, H); g.fill(); } for (let i = 0; i < 130; i++) { const y = r() * H, x = m(y) + 30 + r() * W * 0.55; g.strokeStyle = 'rgba(170,215,225,.13)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y - 6, x + 36, y); g.stroke(); } sombra(() => { q(W * 0.36, 9 * PX, 13 * PX, 3 * PX, '#5c452e'); q(W * 0.36 + 10 * PX, 6 * PX, 3 * PX, 9 * PX, '#5c452e'); }, 16); g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = 0; x < 13 * PX; x += 13) g.fillRect(W * 0.36 + x, 9 * PX, 2, 3 * PX); for (const y of [3, 13]) sombra(() => { g.fillStyle = '#4a3322'; g.beginPath(); g.ellipse(W * 0.66, (y + 2) * PX, 90, 34, 0, 0, 7); g.fill(); g.fillStyle = '#6e4f33'; g.beginPath(); g.ellipse(W * 0.66, (y + 2) * PX, 74, 23, 0, 0, 7); g.fill(); q(W * 0.66 - 8, (y + 2) * PX - 22, 14, 44, '#4a3322'); }); for (let i = 0; i < 9; i++) pedra(r.entre(20, W * 0.34), r() * H, r.entre(10, 24)); casa(2 * PX, 3 * PX, 6 * PX, 4 * PX); copa(80, H - 90, 56); copa(230, H - 60, 44); }
    else if (tipo === 'cemiterio') { trilho(PX * 1.9, '#574a38'); q(14 * PX, 0, PX * 1.9, H, '#574a38'); for (let y = 1; y < ROWS - 2; y += 3) for (let x = 1; x < COLS - 1; x += 2) if (Math.abs((y + 1) * PX - via(x * PX)) > 85 && Math.abs(x - 14.4) > 1.7 && r.chance(0.8)) tumulo(x * PX, y * PX); for (const [x, y] of [[40, 40], [W - 50, H - 60], [W - 60, 60]]) copa(x, y, 62); }
    else if (tipo === 'rua') { trilho(PX * 4, COR.rua); trilho(3, 'rgba(220,200,140,.25)'); for (let x = 1; x < COLS - 5;) { const l = r.int(5, 7); const ac = via((x + l / 2) * PX); const a = Math.min(5, Math.floor((ac - 110) / PX) - 1), b = Math.ceil((ac + 110) / PX) + 1; if (a >= 3) casa(x * PX, (Math.floor((ac - 110) / PX) - a) * PX, l * PX, a * PX); if (ROWS - b >= 4) casa(x * PX, b * PX, (l - 1) * PX, Math.min(5, ROWS - b - 1) * PX); x += l + r.int(1, 3); } for (let i = 0; i < 4; i++) copa(r() * W, r.um([24, H - 24]), 40); }
    else { trilho(PX * 1.8, COR.terra); const X = W * r.entre(0.4, 0.6); g.fillStyle = COR.terra; g.beginPath(); g.ellipse(X, via(X), 190, 140, 0, 0, 7); g.fill(); for (let i = 0; i < 7; i++) pedra(X + Math.cos(i * 0.9) * 160, via(X) + Math.sin(i * 0.9) * 112, 16); for (let i = 0; i < 95; i++) { const x = r() * W, y = r() * H, R = r.entre(34, 68); if (Math.abs(y - via(x)) < 44 + R || Math.hypot(x - X, (y - via(X)) * 1.3) < 205 + R) continue; copa(x, y, R); } }
  }
  if (simbolo) { const m = [...salas].sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0]; const x = m ? ((m[0] + m[2] + 1) / 2) * PX : W / 2, y = m ? ((m[1] + m[3] + 1) / 2) * PX : H / 2, R = 76; g.save(); g.shadowColor = cor; g.shadowBlur = 24; g.strokeStyle = cor; g.lineWidth = 4; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, R * 0.84, 0, 7); g.stroke(); const L = R * 1.15, A = (simbolo.height / simbolo.width) * L; g.drawImage(simbolo, x - L / 2, y - A / 2, L, A); g.restore(); }
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.66); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}
