// Missões prontas, sem tela: o formato do pacote (.rpgmissao), o roteiro do Mestre e o arsenal. Tudo o que vem de um
// arquivo passa por aqui campo a campo, com limites.
//
// O pacote é um arquivo só: 8 letras de marca, o tamanho do índice (4 bytes), o índice em JSON e os arquivos em seguida.
//   { app, type: 'mission', v, id, ver, sys, name, desc, info, cover, campaign, files: { chave: { type, name, off, len } } }
//     campaign  um backup de campanha (backup.js) cujas imagens e sons são chaves de "files"
//     cover     chave da capa     info  linha curta (jogadores, duração)
// O conteúdo das missões não vem com o app: cada grupo traz os pacotes que tem.
//
// No diário da campanha (rpgd):
//   t 'rot'  um passo do roteiro: { ord, ep, title, bl: [blocos] }   (só a tela do Mestre mostra)
//   t 'ars'  uma parte do arsenal: { ord, title, x, rev, items: [...] }
export const MAGIC = 'RPGZMIS1';
export const MISSAO_V = 1;
const MB = 1024 * 1024;
const LIMITS = [[/^image\/(png|jpeg|webp|gif)$/, 8 * MB], [/^audio\/(mpeg|ogg|wav|mp4|webm)$/, 25 * MB], [/^video\/(mp4|webm)$/, 60 * MB]];
const MAX_HEAD = 6 * MB;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const int = (v, a, b, d = 0) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(b, Math.max(a, Math.trunc(+v))) : d);
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);

// ------------------------------------------------------------ roteiro
// blocos: ler (narração), gm (nota do Mestre), img, vid e aud (mostrar na tela), tri (trilha), inv (investigação),
// des (desafio), npc (vida de uma criatura por fase), sc (abrir uma cena do mapa), fichas, ars (arsenal), aba, cnt (contador)
const KEY = /^[\w:.-]{1,60}$/;
const DES = ['furt', 'tranca', 'arromb', 'escalar', 'equil', 'alcan', 'sust', 'pers', 'esc', 'ext', 'hack', 'lab', 'soc', 'radio'];
const plain = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).slice(0, 20).filter(([k, v]) => /^[a-z]{1,8}$/.test(k) && (typeof v === 'boolean' || Number.isFinite(v) || typeof v === 'string')).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 300) : v]));
export function cleanBlock(b, { file = (x) => x, scene = (x) => x } = {}) {
  if (!b || typeof b !== 'object') return null;
  const h = str(b.h, 80), x = str(b.x, 4000);
  const f = typeof b.f === 'string' && KEY.test(b.f) ? file(b.f) || '' : '';
  switch (b.t) {
    case 'ler': case 'gm': return x ? { t: b.t, h, x } : null;
    case 'img': case 'vid': case 'aud': return { t: b.t, h, x: x.slice(0, 600), f, ...(b.hd ? { hd: 1 } : {}), ...(b.lp ? { lp: 1 } : {}) };
    case 'tri': return { t: 'tri', h, f };
    case 'inv': return str(b.gp, 60) ? { t: 'inv', h, x, gp: str(b.gp, 60), amb: /^[a-z]{1,10}$/.test(b.amb || '') ? b.amb : '' } : null;
    case 'des': return DES.includes(b.ty) ? { t: 'des', h, x, ty: b.ty, p: plain(b.p) } : null;
    case 'npc': return str(b.n, 60) ? { t: 'npc', h, x, n: str(b.n, 60), pv: list(b.pv, 3).map((v) => int(v, 1, 9999, 1)) } : null;
    case 'sc': { const sc = b.sc === 'main' ? 'main' : typeof b.sc === 'string' && KEY.test(b.sc) ? scene(b.sc) : ''; return sc ? { t: 'sc', h, x, sc } : null; }
    case 'fichas': case 'ars': return { t: b.t, h, x };
    case 'aba': return /^(invest|compendio|desafio|diario|mestre|mesa|ficha|livro)$/.test(b.tab) ? { t: 'aba', h, x, tab: b.tab } : null;
    case 'cnt': return { t: 'cnt', h, x, n: int(b.n, 1, 12, 3) };
    default: return null;
  }
}
export function cleanStep(e, maps) {
  const title = str(e?.title, 80).trim();
  if (!title) return null;
  return { t: 'rot', text: '', ord: int(e.ord, 0, 999), ep: str(e.ep, 60), title, bl: list(e.bl, 40).map((b) => cleanBlock(b, maps)).filter(Boolean) };
}
export const stepFiles = (e) => [...new Set(list(e?.bl, 40).map((b) => b?.f).filter((f) => typeof f === 'string' && f))];

// ------------------------------------------------------------ arsenal
// item: os mesmos campos de um item da ficha do Ordem 2, mais: q (quantos existem; 0 = à vontade) e off (não disponível)
export function cleanArs(e) {
  const title = str(e?.title, 60).trim();
  if (!title) return null;
  const items = list(e.items, 60).map((i) => (str(i?.n, 60).trim() ? {
    n: str(i.n, 60).trim(), x: str(i.x, 300), esp: Number.isFinite(+i.esp) ? Math.min(20, Math.max(0, Math.round(+i.esp * 2) / 2)) : 1, pr: int(i.pr, 0, 6),
    ...(i.w ? { w: true, m: int(i.m, -5, 30), rg: i.rg === 'dist' ? 'dist' : 'cac', tp: /^[a-z]{1,16}$/.test(i.tp || '') ? i.tp : '', ab: list(i.ab, 12).filter((a) => /^[a-z]{1,16}$/.test(a)) } : {}),
    ...(i.fg ? { fg: true } : {}), ...(i.mu != null ? { mu: int(i.mu, 0, 999) } : {}), ...(int(i.q, 0, 99) ? { q: int(i.q, 0, 99) } : {}), ...(i.off ? { off: true } : {}),
  } : null)).filter(Boolean);
  return { t: 'ars', text: '', ord: int(e.ord, 0, 999), title, x: str(e.x, 400), rev: e.rev !== false, items };
}

// ------------------------------------------------------------ pacote
const limitOf = (type) => LIMITS.find(([re]) => re.test(type))?.[1] || 0;
// confere o índice; size = tamanho da parte dos arquivos
export function cleanMission(m, size = Infinity) {
  if (!m || typeof m !== 'object' || m.app !== 'rpgzitos' || m.type !== 'mission') return { err: 'Isso não é um pacote de missão do RPGzitos.' };
  if (!Number.isFinite(m.v) || m.v > MISSAO_V) return { err: 'Esta missão é de uma versão mais nova do app. Atualize o RPGzitos e tente de novo.' };
  if (!/^[a-z0-9-]{3,60}$/.test(m.id || '') || !str(m.name, 60).trim() || !m.campaign || typeof m.campaign !== 'object') return { err: 'Este pacote de missão está incompleto.' };
  const files = {};
  for (const [k, f] of Object.entries(m.files && typeof m.files === 'object' ? m.files : {}).slice(0, 200)) {
    if (!KEY.test(k) || !Number.isSafeInteger(f?.off) || !Number.isSafeInteger(f?.len) || f.off < 0 || f.len <= 0 || f.off + f.len > size || f.len > limitOf(f.type)) return { err: 'Este pacote de missão está estragado. Baixe o arquivo de novo.' };
    files[k] = { type: f.type, name: str(f.name, 80), off: f.off, len: f.len };
  }
  return { man: { app: 'rpgzitos', type: 'mission', v: MISSAO_V, id: m.id, ver: int(m.ver, 1, 9999, 1), sys: str(m.sys, 30), name: str(m.name, 60).trim(), desc: str(m.desc, 600), info: str(m.info, 120), cover: Object.hasOwn(files, m.cover) ? m.cover : '', campaign: m.campaign, files } };
}
// monta o arquivo. blobs: chave -> { type, name, data } (data: Blob, ArrayBuffer ou Uint8Array)
export function packMission(man, blobs) {
  const files = {}, parts = [];
  let off = 0;
  for (const [k, b] of Object.entries(blobs)) {
    const len = b.data.size ?? b.data.byteLength;
    files[k] = { type: b.type, name: b.name || k, off, len };
    parts.push(b.data);
    off += len;
  }
  const head = new TextEncoder().encode(JSON.stringify({ ...man, app: 'rpgzitos', type: 'mission', v: MISSAO_V, files }));
  const n = new DataView(new ArrayBuffer(4));
  n.setUint32(0, head.length, true);
  return new Blob([MAGIC, n.buffer, head, ...parts], { type: 'application/octet-stream' });
}
// lê o índice sem carregar os arquivos; base = onde começa a parte dos arquivos
export async function readMission(blob) {
  const bad = { err: 'Isso não é um pacote de missão do RPGzitos (arquivo .rpgmissao).' };
  if (!blob || blob.size < 14) return bad;
  const top = await blob.slice(0, 12).arrayBuffer();
  if (new TextDecoder().decode(top.slice(0, 8)) !== MAGIC) return bad;
  const len = new DataView(top).getUint32(8, true), base = 12 + len;
  if (len > MAX_HEAD || base > blob.size) return { err: 'Este pacote de missão está estragado. Baixe o arquivo de novo.' };
  let raw;
  try { raw = JSON.parse(await blob.slice(12, base).text()); } catch { return { err: 'Este pacote de missão está estragado. Baixe o arquivo de novo.' }; }
  const res = cleanMission(raw, blob.size - base);
  return res.err ? res : { ...res, base };
}
export const missionFile = (blob, base, f) => blob.slice(base + f.off, base + f.off + f.len, f.type);

// vida da criatura conforme o número de jogadores: [até 3, 4, 5 ou mais]
export const pvFor = (pv, players) => pv?.[Math.min(pv.length - 1, players <= 3 ? 0 : players === 4 ? 1 : 2)] || 1;
