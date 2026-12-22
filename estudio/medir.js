// Mede uma música de referência (ritmo, tom, intensidade, brilho) para guiar as trilhas novas. Guarda só números: a melodia
// não é copiada, e o arquivo não sai do aparelho. Entrada: Float32Array mono.
const NOTAS = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'];
const MAIOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MENOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]; // perfis de Krumhansl

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= n; l <<= 1) {
    const a = (-2 * Math.PI) / l, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += l) { let r = 1, q = 0; for (let k = 0; k < l / 2; k++) { const x = i + k, y = x + l / 2, tr = re[y] * r - im[y] * q, ti = re[y] * q + im[y] * r; re[y] = re[x] - tr; im[y] = im[x] - ti; re[x] += tr; im[x] += ti; [r, q] = [r * wr - q * wi, r * wi + q * wr]; } }
  }
}

export function medir(x, taxa) {
  const pula = Math.max(1, Math.round(taxa / 11025)), sr = taxa / pula;
  // 60 s do meio bastam e deixam de fora a introdução
  const ini = Math.max(0, Math.floor((x.length - 60 * taxa) / 2)), n = Math.min(Math.floor((x.length - ini) / pula), Math.floor(60 * sr));
  const y = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < pula; k++) s += x[ini + i * pula + k]; y[i] = s / pula; }
  const N = 2048, H = 256, fps = sr / H, qs = Math.floor((n - N) / H); if (qs < fps * 4) return null;
  const ant = new Float32Array(N / 2), fluxo = new Float32Array(qs), croma = new Float64Array(12); let e2 = 0, soma = 0, peso = 0;
  const jan = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  for (let i = 0; i < n; i++) e2 += y[i] * y[i];
  for (let q = 0; q < qs; q++) {
    const re = new Float32Array(N), im = new Float32Array(N); for (let i = 0; i < N; i++) re[i] = y[q * H + i] * jan[i];
    fft(re, im);
    for (let k = 1; k < N / 2; k++) { const m = Math.hypot(re[k], im[k]), l = Math.log1p(m), f = (k * sr) / N; fluxo[q] += Math.max(0, l - ant[k]); ant[k] = l; soma += m * f; peso += m; if (f > 60 && f < 2000) croma[((Math.round(12 * Math.log2(f / 440)) + 69) % 12 + 12) % 12] += m; }
  }
  fluxo[0] = 0; const med = fluxo.reduce((a, b) => a + b, 0) / qs, z = fluxo.map((v) => v - med);
  const ac = (l) => { let s = 0; for (let i = 0; i + l < qs; i++) s += z[i] * z[i + l]; return s / (qs - l); };
  let bpm = 0, melhor = -Infinity; for (let b = 50; b <= 180; b += 0.5) { const l = (60 / b) * fps, a = Math.floor(l), v = (ac(a) * (a + 1 - l) + ac(a + 1) * (l - a) + 0.5 * ac(Math.round(2 * l))) * Math.exp(-0.5 * (Math.log2(b / 105) / 0.9) ** 2); if (v > melhor) [melhor, bpm] = [v, b]; }
  const nota = (p, t) => { const m = p.reduce((a, b) => a + b) / 12, c = croma.reduce((a, b) => a + b) / 12; let s = 0, u = 0, w = 0; for (let i = 0; i < 12; i++) { const a = p[i] - m, b = croma[(i + t) % 12] - c; s += a * b; u += a * a; w += b * b; } return s / Math.sqrt(u * w || 1); };
  let tom = 0, maior = false, qt = -2; for (let t = 0; t < 12; t++) for (const [p, M] of [[MAIOR, true], [MENOR, false]]) { const v = nota(p, t); if (v > qt) [qt, tom, maior] = [v, t, M]; }
  const lim = med * 1.8; let at = 0; for (let i = 1; i < qs - 1; i++) if (fluxo[i] > lim && fluxo[i] >= fluxo[i - 1] && fluxo[i] > fluxo[i + 1]) at++;
  return { bpm: Math.round(bpm), tom: `${NOTAS[tom]} ${maior ? 'maior' : 'menor'}`, maior, forca: Math.min(1, Math.sqrt(e2 / n) / 0.25), brilho: Math.min(1, soma / (peso || 1) / 2500), ataques: +(at / (qs / fps)).toFixed(2) };
}

// várias músicas viram uma referência só: a mediana de cada medida, e quanto isso puxa os controles do elemento
export function resumir(l) {
  if (!l.length) return null;
  const md = (f) => { const s = l.map(f).sort((a, b) => a - b); return s[s.length >> 1]; }, forca = md((m) => m.forca), ataques = md((m) => m.ataques);
  return { n: l.length, bpm: md((m) => m.bpm), maior: l.filter((m) => m.maior).length > l.length / 2, forca, brilho: md((m) => m.brilho), percussao: Math.round(Math.min(1, (forca * 0.5 + Math.min(1, ataques / 5) * 0.5)) * 100) / 100 };
}

// "Sangue/Combate/faixa.mp3": a pasta diz o elemento e o clima
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const CLIMAS_RX = [['confronto', /combate|confronto|batalha|luta|chefe|boss|battle/], ['tensao', /suspense|tensao|terror|perseg/], ['calmaria', /calm|descanso|paz|triste|taverna/], ['exploracao', /investig|explora|ambien|misterio/]];
export function lugarDaPasta(caminho, elementos) {
  const p = semAcento(caminho).split(/[\\/]/).slice(0, -1), acha = (l, f) => { for (const d of [...p].reverse()) { const a = l.find((x) => f(x, d)); if (a) return Array.isArray(a) ? a[0] : a; } return ''; };
  return { elemento: acha(elementos, (e, d) => new RegExp(`(^|[^a-z])${e}([^a-z]|$)`).test(d)), clima: acha(CLIMAS_RX, ([, rx], d) => rx.test(d)) };
}
