// Ficha de criatura do Ordem 2, sem tela: habilidades com botões de rolagem, fases da luta e tipos de dano que passam pela RD.
// Fica dentro do token (rpgk.npc), junto dos números de sempre:
//   hab  [{ n, f, x, r }]   f: quando usa (ver QUANDO)   r: botões [{ t:'teste', sk, vs } | { t:'dano', d, emo, l } | { t:'atk', n }]
//   fs   [{ n, d }]         fases da luta: d é o dado extra em todo teste dela     fi: fase atual
//   rdx  [tipos]            contra estes tipos de dano a RD não vale (menos arma de fogo)
export const QUANDO = [['pas', 'Sempre valem'], ['ger', 'Fase geral'], ['dist', 'Ataques à distância'], ['cac', 'Corpo a corpo'], ['tat', 'Como o Mestre joga com ela']];
export const DADO = /^([1-9]?\d?)d(4|6|8|10|12|20)$/;
const TIPOS = ['corte', 'impacto', 'perfuracao', 'absorcao', 'eletricidade', 'fogo', 'frio', 'hemorragia', 'quimico', 'radiacao'];
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);

const cleanBtn = (b) => {
  if (b?.t === 'teste') return /^[a-z]+(:[a-z]+)?$/.test(b.sk || '') ? { t: 'teste', sk: b.sk, vs: str(b.vs, 160) } : null;
  if (b?.t === 'dano') return DADO.test(b.d || '') ? { t: 'dano', d: b.d, l: str(b.l, 40), ...(b.emo ? { emo: 1 } : {}) } : null;
  if (b?.t === 'atk') return str(b.n, 40) ? { t: 'atk', n: str(b.n, 40) } : null;
  return null;
};
export const cleanHab = (l) => list(l, 30).map((a) => (str(a?.n, 60).trim() ? {
  n: str(a.n, 60).trim(), f: QUANDO.some(([id]) => id === a.f) ? a.f : 'pas', x: str(a.x, 1500), r: list(a.r, 5).map(cleanBtn).filter(Boolean),
} : null)).filter(Boolean);
export const cleanFases = (l) => list(l, 6).map((x) => (str(x?.n, 40).trim() ? { n: str(x.n, 40).trim(), d: [4, 6, 8, 10, 12].includes(x.d) ? x.d : 0 } : null)).filter(Boolean);
// só os campos que existem: criatura simples continua como era
export function cleanFicha(n) {
  const hab = cleanHab(n?.hab), fs = cleanFases(n?.fs), rdx = [...new Set(list(n?.rdx, 10).filter((t) => TIPOS.includes(t)))];
  return { ...(hab.length ? { hab } : {}), ...(fs.length ? { fs, fi: Math.min(fs.length - 1, Math.max(0, Math.trunc(+n.fi) || 0)) } : {}), ...(rdx.length ? { rdx } : {}) };
}
export const faseDe = (n) => n?.fs?.[Math.min(n.fs.length - 1, n.fi || 0)] || null;
export const dadoFase = (n) => { const d = faseDe(n)?.d; return d ? [d] : []; };
// rola "2d8" e devolve os dados
export const rolarDano = (d, die) => { const m = DADO.exec(d); return m ? Array.from({ length: +m[1] || 1 }, () => ({ s: +m[2], v: die(+m[2]) })) : []; };
