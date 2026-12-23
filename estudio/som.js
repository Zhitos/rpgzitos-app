// Música e efeitos sonoros feitos por síntese, sem arquivos nem serviços: contas puras que devolvem Float32Array.
// Tudo é escrito num buffer circular, então músicas e ambientes repetem sem emenda.
import { sorte } from './sorte.js';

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

// ------------------------------------------------------------ efeitos
// filtro ressonante de duas ordens (estado variável), para ruídos com cor
const filtro = () => { let lo = 0, ba = 0; return (x, f, q = 0.5) => { const k = 2 * Math.sin((Math.PI * Math.min(f, TAXA / 7)) / TAXA); lo += k * ba; const hi = x - lo - q * ba; ba += k * hi; return [lo, ba, hi]; }; };
// ruído que fecha a volta: a mesma sequência de graves no fim e no começo, com uma passagem curta entre as duas
function leito(P, r, f, vol, pan = 0) {
  const X = Math.round(TAXA * 0.8), N = P.n + X, v = new Float32Array(N);
  for (let i = 0; i < N; i++) v[i] = f(i / TAXA, i, r() * 2 - 1);
  P.nota(0, P.n / TAXA, (_, i) => (i < X ? v[i] * Math.sqrt(i / X) + v[P.n + i] * Math.sqrt(1 - i / X) : v[i]), vol, pan);
}
const volta = (t, seg, n, p = 0) => Math.sin((TAU * n * t) / seg + p); // oscilação com número inteiro de ciclos

const A = 14; // ambientes: 14 s (cabem no soundboard do RPGzitos, que corta em 15)
export const SONS = {
  chuva: ['Chuva', A, (P, r) => { for (const pan of [-0.7, 0.7]) { const f = filtro(); leito(P, r, (t, i, x) => f(x, 2600 + 500 * volta(t, A, 1, pan), 1.2)[1], 0.35, pan); } for (let i = 0; i < 260; i++) { const f0 = r.entre(900, 3800); P.nota(r() * A, 0.05, (t) => Math.sin(TAU * f0 * t) * Math.exp(-t * 110), r.entre(0.02, 0.11), r.entre(-1, 1)); } }],
  vento: ['Vento', A, (P, r) => { for (const pan of [-0.5, 0.5]) { const f = filtro(), p = r() * TAU; leito(P, r, (t, i, x) => { const m = 0.5 + 0.3 * volta(t, A, 2, p) + 0.2 * volta(t, A, 3, p * 2); return f(x, 240 + 620 * m, 0.16)[1] * (0.25 + m); }, 0.4, pan); } P.sala(2, 0.2); }],
  mar: ['Mar', A, (P, r) => { for (const pan of [-0.6, 0.6]) { const f = filtro(); leito(P, r, (t, i, x) => { const m = Math.max(0, volta(t, A, 2, pan)) ** 1.6; return f(x, 260 + 1500 * m, 1)[0] * (0.25 + m); }, 0.8, pan); } }],
  agua: ['Água corrente', A, (P, r) => { const f = filtro(); leito(P, r, (t, i, x) => f(x, 900, 0.9)[1], 0.35); for (let i = 0; i < 170; i++) { const f0 = r.entre(300, 1100); P.nota(r() * A, 0.12, (t) => Math.sin(TAU * (f0 * t + f0 * 1.8 * t * t)) * Math.exp(-t * 38), r.entre(0.05, 0.16), r.entre(-0.8, 0.8)); } }],
  goteira: ['Goteira', A, (P, r) => { leito(P, r, (() => { const f = filtro(); return (t, i, x) => f(x, 160, 0.8)[0]; })(), 0.12); for (let i = 0; i < 9; i++) { const f0 = r.entre(700, 1500); P.nota((i * A) / 9 + r() * 0.7, 0.3, (t) => Math.sin(TAU * (f0 * t + 500 * t * t)) * Math.exp(-t * 26), r.entre(0.35, 0.7), r.entre(-0.8, 0.8)); } P.sala(2.6, 0.6); }],
  grilos: ['Noite na mata', A, (P, r) => { for (let g = 0; g < 5; g++) { const f0 = r.entre(3600, 5200), n = r.int(9, 16), pan = r.entre(-1, 1), v = r.entre(0.05, 0.13); for (let i = 0; i < n; i++) P.nota((i * A) / n + g * 0.17, 0.42, (t) => Math.sin(TAU * f0 * t) * Math.max(0, Math.sin(TAU * 26 * t)) * env(t, 0.42, 0.05, 0.1), v, pan); } const f = filtro(); leito(P, r, (t, i, x) => f(x, 420, 0.4)[1], 0.07); }],
  fogo: ['Fogo', A, (P, r) => { const f = filtro(); leito(P, r, (t, i, x) => f(x, 320 + 90 * volta(t, A, 5), 0.8)[0] * (0.8 + 0.2 * volta(t, A, 17)), 0.55); for (let i = 0; i < 150; i++) P.nota(r() * A, 0.04, ruido(r, r.entre(0.01, 0.04), 0.5, 'alta'), r.entre(0.08, 0.5) * r(), r.entre(-0.7, 0.7)); }],
  multidao: ['Vozes ao longe', A, (P, r) => { for (let i = 0; i < 90; i++) { const f0 = r.entre(95, 230), d = r.entre(0.18, 0.5), a = filtro(), b1 = r.entre(420, 800), b2 = r.entre(900, 1900), pan = r.entre(-0.9, 0.9); P.nota(r() * A, d, (t) => { const s = ((f0 * (1 + 0.06 * Math.sin(9 * t)) * t) % 1) * 2 - 1; return (a(s, b1 + (b2 - b1) * (t / d) * 0.4, 0.25)[1]) * env(t, d, 0.05, 0.1); }, 0.14, pan); } P.sala(1.8, 0.5); }],
  sussurros: ['Sussurros', A, (P, r) => { for (let i = 0; i < 44; i++) { const d = r.entre(0.12, 0.42), f = filtro(), a = r.entre(1100, 2600), z = r.entre(1100, 3800); P.nota(r() * A, d, (t) => f(r() * 2 - 1, a + (z - a) * (t / d), 0.18)[1] * env(t, d, 0.05, 0.1), r.entre(0.1, 0.3), r.entre(-1, 1)); } P.sala(2.2, 0.55); }],
  radio: ['Rádio fora de sintonia', A, (P, r) => { const f = filtro(); leito(P, r, (t, i, x) => f(x, 1700 + 700 * volta(t, A, 3), 0.7)[1] * (0.6 + 0.4 * volta(t, A, 7)), 0.3); for (let i = 0; i < 7; i++) { const f0 = r.entre(500, 1600), d = r.entre(0.3, 1.1), q = r.um([0, 7, 11]); P.nota(r() * A, d, (t) => Math.sin(TAU * (f0 * t + r.entre(-0.001, 0.001)) + 3 * Math.sin(TAU * q * t)) * env(t, d, 0.05, 0.05), 0.12, r.entre(-0.4, 0.4)); } }],
  relogio: ['Relógio', 12, (P) => { for (let i = 0; i < 12; i++) for (const [q, f0] of [[0, 2300], [0.5, 1750]]) P.nota(i + q, 0.09, (t) => (Math.sin(TAU * f0 * t) + 0.6 * Math.sin(TAU * f0 * 1.52 * t)) * Math.exp(-t * 85), 0.4, q ? 0.2 : -0.2); P.sala(0.9, 0.35); }],
  batimento: ['Batimento cardíaco', 12, (P, r) => { const n = r.int(11, 15); for (let i = 0; i < n; i++) { P.nota((i * 12) / n, 0.4, tambor(48), 0.9); P.nota((i * 12) / n + 0.24, 0.35, tambor(41), 0.6); } P.sala(0.7, 0.15); }],
  passos: ['Passos', 7, (P, r) => { for (let i = 0; i < 9; i++) { const v = 0.35 + i * 0.05; P.nota(0.3 + i * 0.68 + r() * 0.05, 0.2, tambor(88), v, i % 2 ? 0.25 : -0.25); P.nota(0.33 + i * 0.68, 0.12, ruido(r, 0.1, 0.25), v * 0.9, i % 2 ? 0.25 : -0.25); } P.sala(1.7, 0.4); }, 1],
  porta: ['Porta rangendo', 4.5, (P, r) => { const f0 = r.entre(170, 260), a = filtro(); let fase = 0; P.nota(0.2, 3.2, (t) => { const vel = f0 * (0.4 + 0.9 * Math.sin((Math.PI * t) / 3.2) + 0.25 * Math.sin(TAU * 1.7 * t)) * 0.25; fase += vel / TAXA; const p = fase % 1; return a(p < 0.12 ? 1 - p / 0.12 : 0, 900 + 700 * Math.sin((Math.PI * t) / 3.2), 0.09)[1] * env(t, 3.2, 0.2, 0.4); }, 0.7); P.sala(1.5, 0.45); }, 1],
  portabate: ['Porta batendo', 3, (P, r) => { P.nota(0.05, 0.9, tambor(62), 1); P.nota(0.05, 0.25, ruido(r, 0.2, 0.3), 1); P.nota(0.19, 0.12, ruido(r, 0.08, 0.5, 'alta'), 0.3); P.sala(2.4, 0.5); }, 1],
  papel: ['Papéis', 4, (P, r) => { for (let i = 0; i < 7; i++) { const d = r.entre(0.12, 0.4), f = filtro(); P.nota(i * 0.5 + r() * 0.25, d, (t) => f(r() * 2 - 1, 3200, 0.8)[2] * (r() < 0.3 ? 1 : 0.35) * env(t, d, 0.03, 0.08), r.entre(0.15, 0.4), r.entre(-0.4, 0.4)); } P.sala(0.6, 0.15); }, 1],
  sino: ['Sino', 10, (P, r) => { const f0 = hz(r.int(48, 55)); for (let i = 0; i < 3; i++) P.nota(0.1 + i * 2.7, 6, sino(f0, 6), 0.7); P.sala(2.6, 0.4); }, 1],
  metal: ['Metal arrastado', 6, (P, r) => { const ms = Array.from({ length: 7 }, () => [r.entre(180, 2200), r() * TAU, r.entre(0.3, 1)]), f = filtro(); P.nota(0.2, 4.6, (t) => { let v = 0; const j = 1 + 0.012 * Math.sin(TAU * 7 * t); for (const [q, p, a] of ms) v += a * Math.sin(TAU * q * j * t + p); return (v * 0.12 * (0.5 + 0.5 * Math.sin(TAU * 13 * t) ** 2) + f(r() * 2 - 1, 1900, 0.3)[1] * 0.25) * env(t, 4.6, 0.8, 1.2); }, 0.8); P.sala(2.4, 0.5); }, 1],
  eletricidade: ['Eletricidade', 8, (P, r) => { P.nota(0, 8, (t) => (((60 * t) % 1) * 2 - 1) * 0.12 + 0.1 * Math.sin(TAU * 120 * t), 0.7); for (let i = 0; i < 9; i++) { const d = r.entre(0.05, 0.35); P.nota(r() * 7.4, d, (t) => (r() * 2 - 1) * (Math.sin(TAU * 60 * t) > 0.3 ? 1 : 0.1) * env(t, d, 0.003, 0.03), r.entre(0.25, 0.7), r.entre(-0.7, 0.7)); } P.sala(1, 0.15); }],
  corvo: ['Corvos', 7, (P, r) => { for (let i = 0; i < 6; i++) { const f0 = r.entre(430, 580), d = 0.34, f = filtro(); P.nota(0.3 + i * 0.95 + r() * 0.3, d, (t) => f((((f0 * (1 - 0.3 * t) * t) % 1) * 2 - 1) * (0.6 + 0.4 * r()), 1500, 0.3)[1] * env(t, d, 0.03, 0.12), 0.5, r.entre(-0.9, 0.9)); } P.sala(2.6, 0.5); }, 1],
  trovao: ['Trovão', 9, (P, r) => { const f = filtro(); P.nota(0.1, 8, (t) => f(r() * 2 - 1, 60 + 700 * Math.exp(-t * 1.6), 0.7)[0] * (Math.exp(-t * 0.6) + 0.5 * Math.exp(-((t - 1.6) ** 2) * 3)), 1.4); P.sala(2.8, 0.4); }, 1],
  espadas: ['Espadas', 4, (P, r) => { for (let i = 0; i < 6; i++) { const f0 = r.entre(900, 1700); P.nota(0.1 + i * 0.5 + r() * 0.15, 0.9, (t) => [1, 2.76, 4.1, 5.4].reduce((s, k, j) => s + Math.sin(TAU * f0 * k * t) * Math.exp(-t * (6 + j * 4)), 0) * 0.3, 0.6, r.entre(-0.5, 0.5)); } P.sala(1.4, 0.3); }, 1],
  impacto: ['Impacto', 4, (P, r) => { P.nota(0.05, 2.5, (t) => Math.sin(TAU * (34 * t + 4 * (1 - Math.exp(-t * 14)))) * Math.exp(-t * 1.8), 1.2); P.nota(0.05, 0.5, ruido(r, 0.5, 0.15), 1.2); P.sala(2.8, 0.4); }, 1],
  // a voz da criatura muda com o tamanho (grave se for grande) e com o elemento
  criatura: ['Criatura', 5, (P, r, o) => {
    const base = { Minúsculo: 260, Pequeno: 200, Médio: 120, Grande: 78, Enorme: 55, Colossal: 40 }[o.tam] || 110;
    const el = o.elemento, f1 = filtro(), f2 = filtro(), D = 3.4;
    let fase = 0;
    P.nota(0.15, D, (t) => {
      const q = t / D, f = base * (0.8 + 0.9 * Math.sin(Math.PI * q ** 0.6) + 0.06 * Math.sin(TAU * 23 * t) + (['medo', 'assombracao', 'sombra'].includes(el) ? 0.8 * q : 0));
      fase += f / TAXA;
      let s = (fase % 1) * 2 - 1 + 0.7 * (((fase * 0.503) % 1) * 2 - 1) + (r() * 2 - 1) * (['morte', 'contemplacao', 'gelo'].includes(el) ? 1.5 : 0.6);
      if (['energia', 'transmissao', 'arcano'].includes(el)) s *= Math.sin(TAU * 31 * t) > 0 ? 1.3 : 0.2;
      const ab = Math.sin(Math.PI * q);
      return (f1(s, 260 + 700 * ab, 0.22)[1] + 0.6 * f2(s, 900 + 1500 * ab, 0.2)[1]) * env(t, D, 0.12, 1.1);
    }, 0.6);
    P.nota(0.1, 3, (t) => Math.sin(TAU * base * 0.5 * t) * env(t, 3, 0.4, 1.4), 0.45);
    P.sala(2.6, 0.5);
  }, 1],
};
export const somNome = (id) => SONS[id]?.[0] || id;
export const somRepete = (id) => !SONS[id]?.[3];

export function efeito(id, op = {}) {
  const [, seg, f, unico] = SONS[id] || SONS.vento;
  const r = sorte(`som|${id}|${op.s || 1}`);
  const P = new Pista(seg, !unico);
  f(P, r, op);
  return P.fechar(0.8);
}

export function wav({ e, d, taxa }) {
  const n = e.length, b = new DataView(new ArrayBuffer(44 + n * 4));
  const s = (p, t) => [...t].forEach((c, i) => b.setUint8(p + i, c.charCodeAt(0)));
  s(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true);
  b.setUint32(24, taxa, true); b.setUint32(28, taxa * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { b.setInt16(44 + i * 4, e[i] * 32767, true); b.setInt16(46 + i * 4, d[i] * 32767, true); }
  return new Uint8Array(b.buffer);
}
