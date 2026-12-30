// Música feita por síntese, sem arquivos nem serviços: contas puras que devolvem Float32Array.
// Tudo é escrito num buffer circular, então músicas e ambientes repetem sem emenda.
import { sorte } from './sorte.js';
import { PERFIS_A, JEITO_SOM_A } from './assim.js';

export const TAXA = 32000;
const TAU = Math.PI * 2;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

class Pista {
  constructor(seg, circular = true) {
    this.n = Math.round(seg * TAXA);
    this.e = new Float32Array(this.n);
    this.d = new Float32Array(this.n);
    this.circular = circular;
  }
  // f(t, i) devolve a amostra; pan de -1 (esquerda) a 1 (direita)
  nota(ini, dur, f, vol = 1, pan = 0) {
    const a = Math.round(ini * TAXA), k = Math.round(dur * TAXA);
    const ve = vol * Math.cos(((pan + 1) * Math.PI) / 4), vd = vol * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < k; i++) {
      let p = a + i;
      if (p >= this.n) { if (!this.circular) return; p %= this.n; }
      const v = f(i / TAXA, i);
      this.e[p] += v * ve;
      this.d[p] += v * vd;
    }
  }
  // eco em rede (Schroeder): duas voltas no buffer circular para a cauda do fim cair no começo
  sala(tam = 1, mistura = 0.3) {
    const canal = (x, off) => {
      const y = new Float32Array(this.n);
      for (const ms of [29.7, 37.1, 41.1, 43.7]) {
        const D = Math.round(((ms + off) * tam * TAXA) / 1000), b = new Float32Array(D), g = 0.72 + Math.min(0.2, tam * 0.07);
        let q = 0, lp = 0;
        for (let v = this.circular ? 0 : 1; v < 2; v++) for (let i = 0; i < this.n; i++) {
          const o = b[q];
          lp += (o - lp) * 0.35;
          b[q] = x[i] + lp * g;
          q = (q + 1) % D;
          if (v) y[i] += o * 0.25;
        }
      }
      return y;
    };
    const e = canal(this.e, 0), d = canal(this.d, 1.3);
    for (let i = 0; i < this.n; i++) { this.e[i] += e[i] * mistura; this.d[i] += d[i] * mistura; }
    return this;
  }
  fechar(pico = 0.86) {
    let m = 1e-6;
    // satura de leve antes de medir, para as percussões não achatarem o resto
    for (const c of [this.e, this.d]) for (let i = 0; i < this.n; i++) { c[i] = Math.tanh(c[i]); m = Math.max(m, Math.abs(c[i])); }
    for (const c of [this.e, this.d]) for (let i = 0; i < this.n; i++) c[i] *= pico / m;
    if (!this.circular) for (let i = 0, k = Math.min(this.n, 1200); i < k; i++) { this.e[this.n - 1 - i] *= i / k; this.d[this.n - 1 - i] *= i / k; }
    return { e: this.e, d: this.d, taxa: TAXA, seg: this.n / TAXA };
  }
}

// ------------------------------------------------------------ timbres
const env = (t, dur, a, r) => Math.min(1, t / a) * Math.min(1, Math.max(0, (dur - t) / r));
const colchao = (f, dur, r, brilho = 0.5) => {
  const fs = [f * 0.997, f, f * 1.004].map((x) => [x, r() * TAU]);
  return (t) => {
    let v = 0;
    for (const [x, p] of fs) { const w = TAU * x * t + p; v += Math.sin(w) + brilho * 0.5 * Math.sin(2 * w) + brilho * 0.28 * Math.sin(3 * w + 1) + brilho * 0.12 * Math.sin(5 * w); }
    return v * 0.2 * env(t, dur, dur * 0.3, dur * 0.35) * (0.88 + 0.12 * Math.sin(TAU * 0.21 * t + fs[0][1]));
  };
};
const cordas = (f, dur, r) => {
  const v0 = r() * TAU;
  return (t) => {
    const w = TAU * f * t + 0.05 * f * 0.02 * Math.sin(TAU * 5.3 * t + v0);
    let v = 0;
    for (let k = 1; k < 8; k++) v += Math.sin(k * w + k) / k ** 1.25;
    return v * 0.3 * env(t, dur, 0.18, 0.4);
  };
};
const piano = (f, dur) => (t) => {
  let v = 0;
  for (let k = 1; k < 7; k++) v += (Math.sin(TAU * f * k * (1 + 0.0004 * k * k) * t) / k ** 1.3) * Math.exp(-t * (1.1 + k * 0.7));
  return v * 0.55 * Math.min(1, t / 0.004) * Math.min(1, (dur - t) / 0.05);
};
const sino = (f, dur) => (t) => {
  let v = 0;
  for (const [k, a, q] of [[0.5, 0.5, 0.5], [1, 1, 0.8], [1.19, 0.6, 1.1], [1.56, 0.4, 1.5], [2, 0.5, 1.4], [2.74, 0.3, 2.4], [3.76, 0.2, 3.4]]) v += a * Math.sin(TAU * f * k * t) * Math.exp(-t * q);
  return v * 0.34 * Math.min(1, t / 0.003) * Math.min(1, (dur - t) / 0.1);
};
const caixinha = (f, dur) => (t) => (Math.sin(TAU * f * t) * Math.exp(-3.2 * t) + 0.35 * Math.sin(TAU * f * 4.02 * t) * Math.exp(-9 * t)) * 0.6 * Math.min(1, (dur - t) / 0.04);
const serra = (f, dur, corte = 0.25) => { let lp = 0; return (t) => { const w = (f * t) % 1; lp += (2 * w - 1 - lp) * corte; return lp * 0.5 * env(t, dur, 0.006, 0.08); }; };
const baixo = (f, dur) => (t) => (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t) + 0.12 * Math.sin(TAU * 3 * f * t)) * 0.7 * env(t, dur, 0.012, 0.12) * Math.exp(-t * 0.8);
const tambor = (f = 58) => (t) => Math.sin(TAU * (f * t + 3.2 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 6.5);
const ruido = (r, dur, corte, passa = 'baixa') => { let lp = 0; return (t) => { const n = r() * 2 - 1; lp += (n - lp) * corte; return (passa === 'baixa' ? lp : n - lp) * Math.exp((-t * 7) / dur); }; };

// ------------------------------------------------------------ música
const ESCALAS = { menor: [0, 2, 3, 5, 7, 8, 10], frigio: [0, 1, 3, 5, 7, 8, 10], harmonica: [0, 2, 3, 5, 7, 8, 11], dorico: [0, 2, 3, 5, 7, 9, 10], locrio: [0, 1, 3, 5, 6, 8, 10] };
const JEITO_EL = {
  ...JEITO_SOM_A,
  sangue: { esc: 'frigio', solo: 'cordas', pulso: 'coracao' }, morte: { esc: 'menor', solo: 'sino', pulso: 'relogio' }, conhecimento: { esc: 'harmonica', solo: 'caixinha', pulso: 'relogio' }, energia: { esc: 'dorico', solo: 'serra', pulso: 'arpejo' }, medo: { esc: 'locrio', solo: 'caixinha', pulso: 'coracao' },
  transmissao: { esc: 'dorico', solo: 'serra', pulso: 'relogio' }, intencao: { esc: 'harmonica', solo: 'cordas', pulso: 'tambor' }, assombracao: { esc: 'menor', solo: 'cordas', pulso: 'coracao' }, contemplacao: { esc: 'frigio', solo: 'piano', pulso: 'relogio' }, realidade: { esc: 'menor', solo: 'piano', pulso: 'relogio' },
  sombra: { esc: 'frigio', solo: 'cordas', pulso: 'coracao' }, fogo: { esc: 'harmonica', solo: 'cordas', pulso: 'tambor' }, gelo: { esc: 'menor', solo: 'caixinha', pulso: 'relogio' }, natureza: { esc: 'dorico', solo: 'piano', pulso: 'tambor' }, arcano: { esc: 'harmonica', solo: 'sino', pulso: 'arpejo' },
};
const PROG = { exploracao: [[0, 5, 3, 4], [0, 3, 5, 6], [0, 2, 5, 4]], tensao: [[0, 0, 1, 0], [0, 1, 0, 4], [0, 5, 1, 0]], confronto: [[0, 0, 5, 6], [0, 3, 1, 4], [0, 5, 6, 4]] };
const TOCAR = { cordas: (f, d, r) => cordas(f, d, r), sino: (f, d) => sino(f, Math.max(d, 3)), caixinha: (f, d) => caixinha(f, Math.max(d, 1.4)), serra: (f, d) => serra(f, d, 0.2), piano: (f, d) => piano(f, Math.max(d, 2)) };

// o som de cada elemento, de 0 a 1 em cada controle; dá para mudar na aba Músicas
export const CONTROLES = [['ritmo', 'Ritmo', 'lento', 'acelerado'], ['percussao', 'Percussão', 'nenhuma', 'forte'], ['distorcao', 'Distorção', 'limpa', 'suja'], ['sussurros', 'Sussurros', 'nenhum', 'muitos'], ['sinos', 'Sinos', 'nenhum', 'muitos'], ['eletrico', 'Eletricidade e falhas', 'nenhuma', 'muita'], ['vazio', 'Silêncio', 'cheia', 'quase vazia'], ['grave', 'Graves', 'leves', 'profundos']];
const pf = (ritmo, percussao, distorcao, sussurros, sinos, eletrico, vazio, grave) => ({ ritmo, percussao, distorcao, sussurros, sinos, eletrico, vazio, grave });
export const PERFIS = {
  ...PERFIS_A,
  morte: pf(0.15, 0.15, 0.55, 0, 0.1, 0, 0.35, 0.5), sangue: pf(0.85, 1, 0.2, 0, 0, 0, 0, 0.6), conhecimento: pf(0.35, 0.05, 0, 0.8, 0.9, 0, 0.2, 0.3), energia: pf(0.65, 0.35, 0.25, 0, 0, 1, 0.1, 0.3), medo: pf(0.1, 0.1, 0.05, 0.15, 0, 0, 0.9, 1),
  transmissao: pf(0.4, 0.15, 0.1, 0.45, 0.1, 0.75, 0.3, 0.35), intencao: pf(0.7, 0.8, 0.3, 0.1, 0.6, 0, 0, 0.5), assombracao: pf(0.15, 0.45, 0.35, 0.3, 0.7, 0.3, 0.45, 0.75), contemplacao: pf(0.2, 0.05, 0.1, 0.1, 0.75, 0, 0.72, 0.35), realidade: pf(0.45, 0.2, 0.05, 0, 0, 0, 0.45, 0.45),
  sombra: pf(0.3, 0.2, 0.15, 0.4, 0.1, 0, 0.5, 0.7), fogo: pf(0.75, 0.8, 0.2, 0, 0, 0, 0, 0.5), gelo: pf(0.3, 0.05, 0, 0.1, 0.6, 0, 0.5, 0.2), natureza: pf(0.5, 0.5, 0, 0, 0.1, 0, 0.1, 0.3), arcano: pf(0.55, 0.2, 0, 0.3, 0.7, 0.3, 0.1, 0.3),
};

// ref: { bpm, maior }, medidas das músicas de referência do grupo (medir.js); curta: metade do tamanho
export function musica({ humor: pedido = 'exploracao', elemento = 'morte', s = 1, perfil = null, ref = null, curta = false }) {
  const calma = pedido === 'calmaria', humor = calma ? 'exploracao' : pedido;
  const F = { ...(PERFIS[elemento] || PERFIS.morte), ...perfil };
  if (calma) { F.percussao *= 0.2; F.ritmo *= 0.6; F.distorcao *= 0.5; F.eletrico *= 0.4; }
  const r = sorte(`musica|${pedido}|${elemento}|${s}`);
  const J = JEITO_EL[elemento] || JEITO_EL.morte;
  const esc = ref?.maior && humor !== 'tensao' ? [0, 2, 4, 5, 7, 9, 11] : ESCALAS[humor === 'exploracao' && J.esc === 'locrio' ? 'menor' : J.esc];
  // a medida de ritmo pode sair na metade ou no dobro: ajusta para o que o clima pede
  const rb = ref?.bpm && (humor === 'confronto' ? (ref.bpm < 95 ? ref.bpm * 2 : ref.bpm) : ref.bpm > 110 ? ref.bpm / 2 : ref.bpm);
  const bpm = Math.round(rb ? Math.max(45, Math.min(170, rb)) * r.entre(0.96, 1.04) : (humor === 'confronto' ? r.int(124, 142) : humor === 'tensao' ? r.int(66, 78) : r.int(72, 88)) * (0.74 + 0.52 * F.ritmo));
  const b = 60 / bpm, comp = b * 4;
  const voltas = Math.max(2, Math.round((humor === 'confronto' ? 7 : 4) * (curta ? 0.5 : 1) * Math.min(1, bpm / (humor === 'confronto' ? 120 : 62)))); // 4 compassos cada
  const total = comp * 4 * voltas;
  const P = new Pista(total), bat = new Pista(total);
  const tom = r.int(38, 45);
  const g = (grau, oit = 0) => tom + 12 * (oit + Math.floor(grau / 7)) + esc[((grau % 7) + 7) % 7];
  const prog = r.um(PROG[humor]);
  // motivo: frase curta que volta transposta para o acorde, para a música ter assunto
  const passos = humor === 'confronto' ? 8 : 4;
  const motivo = [];
  let grau = r.um([0, 2, 4]);
  for (let i = 0; i < passos; i++) {
    if (i === 0 || r.chance(0.72)) motivo.push([(i * 4) / passos, grau, r.um(humor === 'confronto' ? [0.5, 0.5, 1] : [1, 1.5, 2])]);
    grau = Math.max(-2, Math.min(7, grau + r.um([-2, -1, -1, 1, 1, 2, 3])));
  }
  const resposta = motivo.map(([q, x, d]) => [q, x + r.um([-1, 0, 0, 1]), d]);

  for (let v = 0; v < voltas; v++) {
    // a intensidade sobe até a penúltima volta e cai, para a repetição não cansar
    const forca = v === voltas - 1 ? (curta ? 0.8 : 0.35) : (v + 1) / (voltas - 1);
    for (let c = 0; c < 4; c++) {
      const t0 = (v * 4 + c) * comp, ac = prog[c];
      const some = r() < F.vazio * 0.6, cheio = 1 - F.vazio * 0.65; // compassos que se calam
      // cama de acordes
      if (humor !== 'confronto') {
        for (const [k, x] of [ac, ac + 2, ac + 4].entries()) P.nota(t0 - (t0 ? 0.4 : 0), comp + 0.9, colchao(hz(g(x, 1)), comp + 0.9, r, humor === 'tensao' ? 0.35 : 0.55), 0.3 * cheio * (some ? 0.25 : 1), (k - 1) * 0.5);
        P.nota(t0, comp + 0.3, colchao(hz(g(ac, 0)), comp + 0.3, r, 0.2), 0.5 * cheio);
      } else for (const [k, x] of [ac, ac + 4].entries()) P.nota(t0, comp, cordas(hz(g(x, 1)), comp, r), (0.12 + 0.1 * forca) * cheio, k ? 0.5 : -0.5);
      if (humor === 'tensao') {
        // nota aguda parada, com o semitom ao lado encostando de vez em quando
        P.nota(t0, comp, colchao(hz(g(4, 3)), comp, r, 0.1), 0.07 + 0.06 * forca, 0.6);
        if (c % 2) P.nota(t0 + b * 2, b * 2, colchao(hz(g(4, 3) + 1), b * 2, r, 0.1), 0.09 * (0.5 + forca), -0.6);
      }
      // melodia
      const canta = humor === 'exploracao' ? v > 0 || c > 1 : humor === 'tensao' ? c === 0 || (v > 1 && c === 2) : v > 0 && (curta || v < voltas - 1);
      if (canta && !some) for (const [q, x, d] of c % 2 ? resposta : motivo) {
        const som = humor === 'exploracao' && v % 2 === 0 ? 'piano' : J.solo;
        const oit = som === 'cordas' ? 2 : som === 'serra' ? 2 : 3;
        P.nota(t0 + q * b + r() * 0.012, Math.max(d * b, som === 'sino' ? 3 : 0), TOCAR[som](hz(g(ac + x, oit - (humor === 'confronto' ? 0 : 0))), d * b + 0.1, r), (som === 'serra' ? 0.12 : som === 'cordas' ? 0.17 : 0.27) * (0.7 + 0.3 * r()), r.entre(-0.35, 0.35));
      }
      // o que cada elemento tem de próprio
      if (F.grave) P.nota(t0, comp, ((f, a) => (t) => { const w = TAU * f * t, m = Math.sin((Math.PI * t) / comp); return (Math.sin(w) + 0.5 * Math.sin(2 * w + 1) + 0.3 * Math.sin(3 * w)) * m * (0.75 + 0.25 * Math.sin(TAU * 0.37 * t + a)); })(hz(g(ac, -1)), r() * TAU), 0.34 * F.grave);
      if (F.sinos) for (const q of [0, 2, 3]) if (r() < F.sinos * (q ? 0.5 : 0.95)) P.nota(t0 + q * b, 4.5, sino(hz(g(ac + r.um([0, 2, 4]), q ? 3 : 2)), 4.5), 0.26 * (0.6 + 0.4 * r()), r.entre(-0.6, 0.6));
      if (F.sussurros) for (let k = 0; k < 3; k++) if (r() < F.sussurros) { const d = r.entre(0.9, 1.9), bq = filtro(), v0 = r.entre(3.5, 6), f0 = r.entre(1500, 2600), a0 = r() * TAU; P.nota(t0 + r() * comp, d, (t) => bq(r() * 2 - 1, f0 + 900 * Math.sin(TAU * v0 * 0.5 * t + a0), 0.35)[1] * Math.max(0, Math.sin(TAU * v0 * t)) ** 1.5 * Math.sin((Math.PI * t) / d), 0.34, r.entre(-0.9, 0.9)); }
      if (F.eletrico) for (let k = 0; k < 4; k++) if (r() < F.eletrico * 0.7) { const d = r.um([0.08, 0.14, 0.3, 0.5]), f = r.um([60, 90, 120, 180]), z = r.entre(9, 31); bat.nota(t0 + (r.int(0, 15) / 4) * b + r.entre(-0.03, 0.03), d, (t) => (Math.sign(Math.sin(TAU * f * t)) * 0.4 + (r() * 2 - 1) * 0.6) * (Math.sin(TAU * z * t) > 0 ? 1 : 0.1) * Math.exp((-t * 3) / d), 0.2, r.entre(-0.9, 0.9)); }
      if (F.percussao > 0.4 && humor !== 'confronto') { for (const q of [0, 1, 1.5, 2, 3, 3.5]) bat.nota(t0 + q * b, 0.5, tambor(q % 1 ? 84 : 50), 0.6 * F.percussao * (0.5 + forca / 2), q % 1 ? 0.4 : 0); }
      if (F.percussao > 0.7 && humor === 'confronto') for (const q of [0.75, 1.25, 2.5, 2.75, 3.25]) bat.nota(t0 + q * b, 0.4, tambor(r.um([78, 92, 104])), 0.42 * F.percussao, r.entre(-0.7, 0.7));
      const bate = Math.min(1, 0.35 + F.percussao * 1.3) * (1 - F.vazio * 0.5);
      // pulso
      if (humor === 'confronto' && F.vazio > 0.6) { // quase silêncio: só o coração
        for (const q of [0, 2]) { bat.nota(t0 + q * b, 0.5, tambor(44), 0.6 * forca); bat.nota(t0 + q * b + 0.24, 0.4, tambor(38), 0.4 * forca); }
      } else if (humor === 'confronto') {
        for (let i = 0; i < 8; i++) P.nota(t0 + (i * b) / 2, b * 0.45, baixo(hz(g(ac + (i % 8 === 6 ? 4 : 0), 0)), b * 0.45), 0.42);
        if (v > 0) for (let i = 0; i < 16; i++) P.nota(t0 + (i * b) / 4, b * 0.22, serra(hz(g(ac + [0, 2, 4, 2][i % 4], 2)), b * 0.22, 0.12 + 0.12 * forca), 0.09 * forca, i % 2 ? 0.4 : -0.4);
        for (const q of [0, 1.5, 2, 3.5].slice(0, v ? 4 : 2)) bat.nota(t0 + q * b, 0.6, tambor(52), 0.85 * bate);
        if (v > 0) for (const q of [1, 3]) { bat.nota(t0 + q * b, 0.25, ruido(r, 0.25, 0.4, 'alta'), 0.3 * bate); bat.nota(t0 + q * b, 0.3, tambor(110), 0.35); }
        if (v > 1) for (let i = 0; i < 8; i++) bat.nota(t0 + (i * b) / 2, 0.06, ruido(r, 0.06, 0.6, 'alta'), 0.12, 0.3);
        if (c === 3) for (let i = 0; i < 4; i++) bat.nota(t0 + (3 + i / 4) * b, 0.4, tambor(74 + i * 10), 0.5, i / 3 - 0.5);
      } else if (J.pulso === 'coracao' && (humor === 'tensao' || v > 1)) {
        for (const q of [0, 2]) { bat.nota(t0 + q * b, 0.4, tambor(46), 0.5 * (0.5 + forca / 2)); bat.nota(t0 + q * b + 0.26, 0.35, tambor(40), 0.34 * (0.5 + forca / 2)); }
      } else if (J.pulso === 'relogio') {
        for (let q = 0; q < 4; q++) bat.nota(t0 + q * b, 0.05, (t) => Math.sin(TAU * (q % 2 ? 1900 : 2500) * t) * Math.exp(-t * 130), 0.1, q % 2 ? 0.4 : -0.4);
        if (humor === 'tensao') bat.nota(t0, 1.2, tambor(42), 0.4 * forca);
      } else if (J.pulso === 'arpejo') {
        for (let i = 0; i < 8; i++) P.nota(t0 + (i * b) / 2, b * 0.4, serra(hz(g(ac + [0, 2, 4, 7, 4, 2, 7, 4][i], 1)), b * 0.4, 0.08 + 0.1 * forca), 0.12 * (0.4 + forca), i % 2 ? 0.5 : -0.5);
      } else if (J.pulso === 'tambor') for (const q of v ? [0, 1.5, 3] : [0]) bat.nota(t0 + q * b, 0.7, tambor(q ? 72 : 54), 0.45);
    }
  }
  // falhas: um pedacinho que trava e repete
  if (F.eletrico) for (let k = 0; k < voltas * 4 * F.eletrico; k++) { const a = Math.round((r.int(0, voltas * 16 - 2) + 0.5) * b * TAXA), z = Math.round((b / r.um([4, 6, 8])) * TAXA); for (const c of [P.e, P.d]) for (let j = z; j < z * 4 && a + j < P.n; j++) { const q = j % z, borda = Math.min(1, q / 60, (z - q) / 60); c[a + j] = c[a + q] * borda; } }
  // distorção de fita: satura e deixa a afinação bambear um pouco
  if (F.distorcao) { const D = F.distorcao, voltasFita = Math.max(1, Math.round(total * 0.6)); for (const c of [P.e, P.d]) { const x = c.slice(); let lp = 0; for (let j = -400; j < P.n; j++) { const i = (j + P.n) % P.n, q = i + 40 * D * (1 + Math.sin((TAU * voltasFita * i) / P.n)), k = Math.floor(q), f = q - k, y = x[k % P.n] * (1 - f) + x[(k + 1) % P.n] * f; const w = Math.tanh(y * (1 + 9 * D) + 0.12 * D) - Math.tanh(0.12 * D); lp += (w - lp) * 0.4; c[i] = y * (1 - D * 0.75) + lp * D * 0.5; } } }
  P.sala(humor === 'confronto' ? 1 : 2.1, humor === 'confronto' ? 0.16 : 0.42);
  bat.sala(1.2, 0.12);
  for (let i = 0; i < P.n; i++) { P.e[i] += bat.e[i]; P.d[i] += bat.d[i]; }
  return { ...P.fechar(), bpm };
}

// filtro ressonante de duas ordens (estado variável), para ruídos com cor
const filtro = () => { let lo = 0, ba = 0; return (x, f, q = 0.5) => { const k = 2 * Math.sin((Math.PI * Math.min(f, TAXA / 7)) / TAXA); lo += k * ba; const hi = x - lo - q * ba; ba += k * hi; return [lo, ba, hi]; }; };

export function wav({ e, d, taxa }) {
  const n = e.length, b = new DataView(new ArrayBuffer(44 + n * 4));
  const s = (p, t) => [...t].forEach((c, i) => b.setUint8(p + i, c.charCodeAt(0)));
  s(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true);
  b.setUint32(24, taxa, true); b.setUint32(28, taxa * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { b.setInt16(44 + i * 4, e[i] * 32767, true); b.setInt16(46 + i * 4, d[i] * 32767, true); }
  return new Uint8Array(b.buffer);
}
