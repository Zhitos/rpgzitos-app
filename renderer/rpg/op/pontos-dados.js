// Ordem Paranormal: ponto de investigação, sem tela. É um cartão do quadro (pista com cl.pi) com um quadro de informações:
//   pi  { gx, rows, imgs }
//   rows [{ sk, df, x, ctx, un, fs, all, to, sg }]
//     sk: perícia ('' = sem teste, o Mestre mostra)   df: DT, que só o Mestre vê   x: o que se descobre
//     ctx: contexto que precisa vir antes (cadeado)    un: o Mestre abriu o cadeado
//     all: todos veem   to: quem vê   sg: quem alcançou e o Mestre segurou   fs: imagens e áudios entregues junto
//   imgs [{ f, x, hid }]   gx: notas do Mestre
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const uids = (l, ok) => [...new Set(list(l, 40).filter((u) => typeof u === 'string' && u && u.length <= 120 && ok(u)))].slice(0, 12);

// file: troca a chave do arquivo (exportar e importar); sem arquivo, o item sai
export function cleanPi(p, file = (x) => x, uidOk = () => true) {
  const src = (a) => (typeof a?.f === 'string' && /^[\w:.-]{1,100}$/.test(a.f) ? file(a.f) || '' : '');
  const rows = list(p?.rows, 12).map((r) => {
    const fs = list(r?.fs, 3).map((a) => { const f = src(a); return f ? { f, k: a.k === 'aud' ? 'aud' : 'img', n: str(a.n, 60) } : null; }).filter(Boolean);
    const ctx = str(r?.ctx, 120).trim(), to = uids(r?.to, uidOk), sg = uids(r?.sg, uidOk);
    const df = Math.min(99, Math.max(0, Math.trunc(+r?.df) || 0));
    return { sk: /^[a-z]{3,20}$/.test(r?.sk || '') ? r.sk : '', df, x: str(r?.x, 800), ...(ctx ? { ctx, ...(r.un ? { un: 1 } : {}) } : {}), ...(fs.length ? { fs } : {}), ...(r?.all ? { all: 1 } : {}), ...(to.length ? { to } : {}), ...(sg.length ? { sg } : {}) };
  }).filter((r) => r.x.trim() || r.fs);
  const imgs = list(p?.imgs, 6).map((a) => { const f = src(a); return f ? { f, x: str(a.x, 120), ...(a.hid ? { hid: 1 } : {}) } : null; }).filter(Boolean);
  return { gx: str(p?.gx, 3000), rows, imgs };
}
// volta ao começo: ninguém descobriu nada ainda
export const piZero = (p) => ({ ...p, rows: list(p?.rows, 12).map(({ all, to, sg, un, ...r }) => r) });
// perícias que os jogadores podem usar: o que ainda espera um contexto não aparece
export const piSkills = (p) => [...new Set(p.rows.filter((r) => r.sk && (!r.ctx || r.un)).map((r) => r.sk))];
export const rowSeen = (r, uid) => !!r.all || !!r.to?.includes(uid);
// quem alcançou uma informação e espera o Mestre. rolls: [{ uid, sk, total }] deste ponto
export function piPend(p, rolls) {
  const out = [];
  p.rows.forEach((r, i) => {
    if (!r.sk) return;
    for (const uid of new Set(rolls.filter((x) => x.sk === r.sk && x.total >= r.df).map((x) => x.uid))) if (!rowSeen(r, uid) && !r.sg?.includes(uid)) out.push({ i, uid });
  });
  return out;
}
// mostrar a uma pessoa (uid) ou a todos (''), segurar, esconder
const without = ({ all, to, sg, ...r }) => r;
const mark = (r, to, sg, all = r.all) => ({ ...without(r), ...(all ? { all: 1 } : {}), ...(to.length ? { to } : {}), ...(sg.length ? { sg } : {}) });
export const rowShow = (r, uid = '') => (uid ? mark(r, [...new Set([...(r.to || []), uid])], (r.sg || []).filter((u) => u !== uid)) : mark(r, r.to || [], [], 1));
export const rowHold = (r, uid) => mark(r, r.to || [], [...new Set([...(r.sg || []), uid])]);
// quem já via ou já tinha alcançado não volta para a fila de espera
export const rowHide = (r, reached = []) => mark(r, [], [...new Set([...(r.sg || []), ...(r.to || []), ...reached])], 0);
