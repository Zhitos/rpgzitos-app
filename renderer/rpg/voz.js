// Voz por proximidade: contas puras, sem tela nem áudio. O app (app.js) usa isto para o volume de cada pessoa na call
// e a mesa (som.js) para o painel do Mestre.
//
// Fica no registro da mesa (rpgs):  voz = { on, r, w, gr, esc, rad, fala }
//   on  ligada?       r  alcance em metros       w  parede: 'abafa' (o normal) ou 'bloqueia'
//   gr  os jogadores podem sussurrar e gritar?   esc  avisar o Mestre quando uma criatura ouve alguém falar?
//   rad fichas (cid) com rádio: se ouvem a qualquer distância, até em cenas diferentes
//   fala { t: token, u: uid }: a voz desse Mestre sai da criatura
// Som ambiente fica na cena (rpgn, ou rpgs na cena inicial):  amb = { s, v }  (som do soundboard e volume)
// Som de criatura fica no token (rpgk):  som = { s, v, a, lp }
//   s   id do som do soundboard      v  volume 0..1      a  alcance: multiplica o da voz      lp  tocando sem parar
import { blkLoad } from './fog.js';
import { CELL_M } from './rules.js';
import { alOf } from './aluc.js';

export const VOZ_MIN = 3, VOZ_MAX = 60;
export const SOM_ALC = [[0.5, 'Baixo'], [1, 'Igual à voz'], [2, 'Alto'], [4, 'Muito alto']];
const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
export const vozClean = (v) => ({
  on: v?.on === true,
  r: num(v?.r, VOZ_MIN, VOZ_MAX, 12),
  w: v?.w === 'bloqueia' ? 'bloqueia' : 'abafa',
  gr: v?.gr !== false,
  esc: v?.esc !== false,
  rad: (Array.isArray(v?.rad) ? v.rad : []).filter((c) => typeof c === 'string').slice(0, 30),
  fala: typeof v?.fala?.t === 'string' && typeof v.fala.u === 'string' ? { t: v.fala.t, u: v.fala.u } : null,
});
export const ambClean = (a) => (typeof a?.s === 'string' && a.s ? { s: a.s.slice(0, 80), v: num(a.v, 0, 1, 0.5) } : null);
// o tom de quem fala muda até onde a voz chega
export const TONS = { sus: 0.35, gri: 2 };
const RADIO = { g: 0.75, lp: 3200, hp: 450, rd: true };
export function somClean(s) {
  if (!s || typeof s.s !== 'string' || !s.s) return null;
  return { s: s.s.slice(0, 80), v: num(s.v, 0, 1, 0.8), a: SOM_ALC.some(([a]) => a === s.a) ? s.a : 1, lp: s.lp === true };
}

const mid = (t) => [t.x + (t.sz || 1) / 2, t.y + (t.sz || 1) / 2];
// distância em metros; um token grande ocupa mais quadrados, então conta a partir da beira dele
export function vozDist(a, b) {
  const [ax, ay] = mid(a), [bx, by] = mid(b);
  return Math.max(0, Math.hypot(ax - bx, ay - by) - ((a.sz || 1) - 1) / 2 - ((b.sz || 1) - 1) / 2) * CELL_M;
}
// quantas paredes separadas a linha reta entre os dois cruza (quadrados de parede colados contam como uma só)
export function vozParedes(w, cols, rows, a, b) {
  let p = mid(a), q = mid(b);
  if (p[0] > q[0] || (p[0] === q[0] && p[1] > q[1])) [p, q] = [q, p]; // mesma ordem sempre: os dois lados ouvem igual
  const solid = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && !!w[y * cols + x];
  const [ax, ay] = p, dx = q[0] - ax, dy = q[1] - ay;
  // todos os pontos em que a linha troca de quadrado, em ordem
  const ts = [0, 1];
  for (const [s, d] of [[ax, dx], [ay, dy]]) {
    if (!d) continue;
    for (let g = Math.ceil(Math.min(s, s + d)); g <= Math.max(s, s + d); g++) ts.push((g - s) / d);
  }
  ts.sort((m, n) => m - n);
  let n = 0, inside = false, px = null, py = null;
  for (let i = 1; i < ts.length; i++) {
    if (ts[i] - ts[i - 1] < 1e-9) continue;
    const t = (ts[i] + ts[i - 1]) / 2;
    const x = Math.floor(ax + dx * t), y = Math.floor(ay + dy * t);
    const now = solid(x, y);
    // passou bem no canto entre duas paredes encostadas: também está fechado
    if (!now && !inside && px !== null && x !== px && y !== py && solid(x, py) && solid(px, y)) n++;
    if (now && !inside) n++;
    inside = now;
    px = x;
    py = y;
  }
  return n;
}
// o que chega de "from" em "to", no mesmo mapa: { g: volume 0..1, lp: corte dos agudos em Hz (0 = limpo) }
// Perto (até um quarto do alcance) é volume cheio; depois cai até sumir no alcance.
export function vozNivel(voz, map, from, to, alc = 1) {
  const r = voz.r * alc, d = vozDist(from, to);
  if (d >= r) return { g: 0, lp: 0 };
  const near = Math.max(CELL_M * 1.5, r / 4);
  let g = d <= near ? 1 : Math.pow(1 - (d - near) / (r - near), 1.5);
  const n = map?.w ? vozParedes(map.w, map.cols, map.rows, from, to) : 0;
  if (n && (voz.w === 'bloqueia' || n > 2)) return { g: 0, lp: 0 };
  if (n) g *= n === 1 ? 0.6 : 0.3;
  if (g < 0.015) return { g: 0, lp: 0 };
  return { g, lp: n === 1 ? 600 : n ? 320 : 0 };
}
const best = (list) => list.reduce((m, x) => (!m || x.g > m.g ? x : m), null);

// Junta os registros de uma campanha. get(id) e all(k) leem os registros do grupo.
export function vozMesa(cp, { get, all }) {
  const main = 'rpgm:main';
  const st = get(cp === main ? 'rpgs' : 'rpgs:' + cp) || {};
  const toks = all('rpgk').filter((t) => (t.cp || main) === cp && Number.isFinite(t.x) && Number.isFinite(t.y));
  const maps = new Map();
  const mapa = (sc) => {
    if (!maps.has(sc)) {
      const r = sc === 'main' ? st : get(sc) || {};
      const cols = r.map?.cols || 30, rows = r.map?.rows || 20;
      maps.set(sc, r.blk?.w ? blkLoad(r.blk, cols, rows) : { cols, rows, w: null });
    }
    return maps.get(sc);
  };
  // os personagens de cada jogador que estão em algum mapa (ficha apagada não conta)
  const de = (uid) => toks.filter((t) => t.cid && get(t.cid) && (get(t.cid).uid || t.uid) === uid);
  return { voz: vozClean(st.voz), toks, mapa, de };
}
// uma alucinação só faz som para quem a vê
const naoPercebe = (t, uid) => { const al = alOf(t); return !!al && !al.includes(uid); };
const alcTom = (voz, tom) => (voz.gr && TONS[tom]) || 1;
// como "eu" ouço uma pessoa: null = normal, fora da mecânica. p = { uid, cp: a mesa em que está sentada, tom }
// Fora dela ficam: o Mestre (a não ser falando por uma criatura), quem não está na mesa e quem não tem personagem no mapa.
export function vozPessoa(mesa, cp, gm, eu, p) {
  if (!mesa?.voz.on || eu.cp !== cp || p.cp !== cp || gm(eu.uid)) return null;
  const voz = mesa.voz, b = mesa.de(eu.uid);
  const fala = gm(p.uid) && voz.fala?.u === p.uid && mesa.toks.find((x) => x.id === voz.fala.t);
  if (fala && naoPercebe(fala, eu.uid)) return { g: 0, lp: 0 }; // fala por uma alucinação que só outra pessoa vê
  if (!b.length) return null;
  if (gm(p.uid)) {
    const t = fala;
    return t ? best(b.map((y) => entre(mesa, t, y))) : null;
  }
  const a = mesa.de(p.uid);
  if (!a.length) return null;
  const n = best(a.flatMap((x) => b.map((y) => entre(mesa, x, y, alcTom(voz, p.tom)))));
  const radio = a.some((x) => voz.rad.includes(x.cid)) && b.some((y) => voz.rad.includes(y.cid));
  return radio && (n.lp || n.g < 0.5) ? RADIO : n; // de perto ouve a pessoa, não o rádio
}
// quais criaturas ouvem esta pessoa falando agora: [{ t: token, lp }]
export function vozOuvintes(mesa, p) {
  const alc = alcTom(mesa.voz, p.tom), a = mesa.de(p.uid);
  return mesa.toks
    .filter((t) => !t.cid && t.side !== 'a' && !alOf(t))
    .map((t) => ({ t, ...(best(a.map((x) => entre(mesa, x, t, alc))) || { g: 0, lp: 0 }) }))
    .filter((x) => x.g > 0.05);
}
// como "eu" ouço um token que faz som
export function vozToken(mesa, cp, gm, eu, tok, alc = 1) {
  if (naoPercebe(tok, eu.uid) && !gm(eu.uid)) return { g: 0, lp: 0 };
  if (!mesa?.voz.on || eu.cp !== cp || gm(eu.uid)) return { g: 1, lp: 0 };
  const b = mesa.de(eu.uid);
  return b.length ? best(b.map((y) => entre(mesa, tok, y, alc))) : { g: 1, lp: 0 };
}
function entre(mesa, x, y, alc) {
  const sc = x.sc || 'main';
  return sc === (y.sc || 'main') ? vozNivel(mesa.voz, mesa.mapa(sc), x, y, alc) : { g: 0, lp: 0 }; // cenas diferentes não se ouvem
}
