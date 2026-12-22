// Banco de ideias do grupo: lê listas em TXT, MD, CSV ou JSON e acha, entre milhares, as que combinam com uma missão.
// Uma ideia: { n: título (pode ser vazio), x: texto, t: tipo, g: etiquetas }
import { norm } from './sorte.js';

export const TIPOS = [['missao', 'Missão'], ['gancho', 'Gancho'], ['personagem', 'Personagem'], ['lugar', 'Lugar'], ['cena', 'Cena'], ['ameaca', 'Ameaça'], ['pista', 'Pista'], ['item', 'Item'], ['ideia', 'Ideia']];
const TIPO_RX = [
  ['missao', /^(miss(ao|oes)|aventuras?|quests?|campanhas?|historias?|enredos?|plots?)$/], ['gancho', /^(ganchos?|hooks?|rumor(es)?|boatos?)$/], ['personagem', /^(personage(m|ns)|npcs?|pessoas?|viloes|vilao|aliados?|chars?|characters?)$/],
  ['lugar', /^(lugar(es)?|loca(l|is)|cenarios?|cidades?|locations?|places?)$/], ['cena', /^(cenas?|encontros?|eventos?|scenes?|encounters?)$/], ['ameaca', /^(ameacas?|monstros?|criaturas?|inimigos?|bosses|boss|monsters?)$/],
  ['pista', /^(pistas?|provas?|clues?|handouts?|documentos?)$/], ['item', /^(ite(m|ns)|objetos?|reliquias?|armas?|equipamentos?|items)$/], ['ideia', /^(ideias?|ideas?|outr[ao]s?|geral|notas?)$/],
];
const tipoDe = (s) => { const k = norm(String(s ?? '')).trim(); return TIPO_RX.find(([, rx]) => rx.test(k))?.[0] || ''; };
export const MAX_IDEIAS = 50000;
const limpa = (s, n) => String(s ?? '').replace(/[ \t\r]+/g, ' ').trim().slice(0, n);

function ideia(n, x, t = '', g = '') {
  n = limpa(n, 120); x = limpa(x, 6000);
  if (!x) [n, x] = ['', n];
  // "Pista: um bilhete" diz o tipo; "Capela do Sino: ninguém toca o sino" diz o nome
  const m = !n && /^([^:\n.!?]{2,60}):\s+(\S[\s\S]*)$/.exec(x);
  if (m) { const k = tipoDe(m[1]); if (k) return ideia('', m[2], k, g); n = m[1].trim(); x = m[2]; }
  return /[\p{L}\p{N}]/u.test(x) ? { n, x, t: tipoDe(t) || 'ideia', g: limpa([tipoDe(t) ? '' : t, g].filter(Boolean).join(' '), 200) } : null;
}

// ------------------------------------------------------------ formatos
const CAMPOS = { n: /^(nome|titulo|name|title|n)$/, x: /^(texto|descricao|ideia|conteudo|detalhes?|resumo|text|description|desc|idea|content|x)$/, t: /^(tipo|categoria|type|category|classe|t)$/, g: /^(tags?|etiquetas?|elementos?|temas?|genero|sistema|g)$/ };
const campo = (k) => { const s = norm(String(k)).trim(); return Object.keys(CAMPOS).find((c) => CAMPOS[c].test(s)) || ''; };
const solto = (v) => (Array.isArray(v) ? v.filter((x) => typeof x !== 'object').join(', ') : typeof v === 'object' ? '' : v);

function deJson(v, tipo, out, fundo = 0) {
  if (out.length >= MAX_IDEIAS || v == null || fundo > 8) return;
  if (typeof v === 'string') { const i = ideia('', v, tipo); if (i) out.push(i); return; }
  if (Array.isArray(v)) { for (const x of v) deJson(x, tipo, out, fundo + 1); return; }
  if (typeof v !== 'object') return;
  const c = { n: '', x: '', t: '', g: '' }, resto = [];
  for (const [k, y] of Object.entries(v)) { const f = campo(k); if (f && !c[f] && solto(y) !== '') c[f] = solto(y); else if (typeof y === 'string' || typeof y === 'number') resto.push(`${k}: ${y}`); }
  if (c.n || c.x) { const i = ideia(c.n, [c.x, ...resto.filter((s) => s.length < 1500 && !/^_?id: /i.test(s))].filter(Boolean).join('\n'), c.t || tipo, c.g); if (i) out.push(i); return; }
  for (const [k, y] of Object.entries(v)) if (typeof y === 'object' || typeof y === 'string') deJson(y, tipoDe(k) || (typeof y === 'object' ? tipo || k : tipo), out, fundo + 1);
}

function linhasCsv(t, sep) {
  const L = [[]]; let c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const a = t[i];
    if (q) { if (a !== '"') c += a; else if (t[i + 1] === '"') { c += a; i++; } else q = false; } else if (a === '"' && !c.trim()) { q = true; c = ''; } else if (a === sep) { L.at(-1).push(c); c = ''; } else if (a === '\n') { L.at(-1).push(c); c = ''; L.push([]); } else c += a;
  }
  L.at(-1).push(c);
  return L.filter((l) => l.some((x) => x.trim()));
}
function deCsv(t, out) {
  const topo = t.slice(0, t.indexOf('\n') < 0 ? undefined : t.indexOf('\n'));
  const sep = ['\t', ';', ','].map((s) => [s, topo.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const L = linhasCsv(t, sep), cab = L[0].map(campo);
  const temCab = cab.includes('x') || cab.includes('n'), nomes = L[0].map((x) => x.trim());
  for (const l of temCab ? L.slice(1) : L) {
    if (!temCab) { const i = l.length > 1 ? ideia(l[0], l.slice(1).filter((x) => x.trim()).join('. ')) : ideia('', l[0]); if (i) out.push(i); continue; }
    const v = (f) => l.filter((x, k) => cab[k] === f && x.trim()).join('. '), extra = l.map((x, k) => (!cab[k] && x.trim() && nomes[k] && !/^id$/i.test(nomes[k]) ? `${nomes[k]}: ${x.trim()}` : '')).filter(Boolean);
    const i = ideia(v('n'), [v('x'), ...extra].filter(Boolean).join('\n'), v('t'), v('g')); if (i) out.push(i);
  }
}

function deTexto(t, out) {
  const MARCA = /^\s*(?:[-*•–]|\d{1,5}[.)-])\s+/;
  const linhas = t.split('\n'), blocos = [[]];
  let tipo = '';
  const marcadas = linhas.filter((l) => MARCA.test(l)).length > 2;
  const solta = !marcadas && t.split(/\n\s*\n/).every((b) => b.trim().split('\n').length < 2) ? 'linha' : /\n\s*\n/.test(t.trim()) ? 'bloco' : 'linha';
  const fecha = () => { const b = blocos.pop(); blocos.push([]); blocos.titulo = false; if (!b.length) return; const nome = b.length > 1 && b[0].length < 70 && !/[.!?:;,]$/.test(b[0]) ? b[0] : ''; const i = ideia(nome, (nome ? b.slice(1) : b).join('\n'), tipo); if (i) out.push(i); };
  for (const l of linhas) {
    const s = l.trim(), tit = /^#{1,6}\s+(.+)$/.exec(s)?.[1] || (/^[^:]{3,40}:$/.test(s) ? s.slice(0, -1) : ''), so = tit || s;
    if (tit || (s.length < 30 && tipoDe(s))) { fecha(); const k = tipoDe(so); if (k) tipo = k; else if (tit) { blocos.at(-1).push(tit); blocos.titulo = true; } continue; }
    if (!s || /^([-=_*])\1{2,}$/.test(s)) { if (!(blocos.at(-1).length === 1 && blocos.titulo)) fecha(); continue; }
    if (marcadas ? MARCA.test(l) && !/^\s{2,}/.test(l) : solta === 'linha') fecha();
    blocos.at(-1).push(s.replace(MARCA, ''));
  }
  fecha();
}

export function lerIdeias(nome, texto) {
  const t = String(texto || '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'), out = [];
  if (/^(PK\u0003\u0004|%PDF)/.test(t) || /\.(xlsx?|docx?|pdf|odt|ods|zip)$/i.test(nome)) return { err: `Não consigo ler “${nome}”. Salve a planilha como CSV, ou o documento como TXT, e importe de novo.` };
  if (/\.json$/i.test(nome) || /^\s*[[{]/.test(t)) {
    let v; try { v = JSON.parse(t); } catch { if (/\.json$/i.test(nome)) return { err: `“${nome}” não é um JSON válido.` }; }
    if (v?.app === 'rpgzitos' && v.type === 'campaign') v = (v.diary || []).map((e) => ({ titulo: e.title, texto: e.text, tipo: e.t === 'sessao' ? 'cena' : 'pista' }));
    if (v !== undefined) { deJson(v, '', out); return out.length ? { ideias: out } : { err: `Não achei nenhuma ideia em “${nome}”.` }; }
  }
  if (/\.(csv|tsv)$/i.test(nome)) deCsv(t, out); else deTexto(t, out);
  return out.length ? { ideias: out.slice(0, MAX_IDEIAS) } : { err: `Não achei nenhuma ideia em “${nome}”.` };
}

// junta sem repetir (mesmo título e mesmo texto)
export function juntar(atuais, novas) {
  const ch = (i) => norm(i.n + '|' + i.x), vistas = new Set(atuais.map(ch)), out = [...atuais];
  let n = 0;
  for (const i of novas) { const c = ch(i); if (vistas.has(c) || out.length >= MAX_IDEIAS) continue; vistas.add(c); out.push(i); n++; }
  return { ideias: out, novas: n };
}

// ------------------------------------------------------------ achar as que combinam (TF-IDF com índice invertido)
const VAZIAS = new Set('que com para por uma uns umas dos das nos nas ele ela eles elas seu sua seus suas mas foi sao tem ter esta este isso esse essa como mais muito onde quando quem todo toda todos todas sobre entre pelo pela sem ate depois antes ser era cada outro outra algo alguem ninguem grupo jogadores mestre missao aparece aparecem'.split(' '));
const raizes = (s) => (norm(s).match(/[a-z0-9]{3,}/g) || []).filter((p) => !VAZIAS.has(p)).map((p) => p.replace(/(oes|aes)$/, 'ao').replace(/s$/, '').slice(0, 7));
export function indexar(ideias) {
  const idx = new Map(), tam = new Float64Array(ideias.length);
  ideias.forEach((it, i) => {
    const f = new Map();
    for (const [txt, p] of [[it.n, 2], [it.g, 1.5], [it.x, 1]]) for (const w of raizes(txt || '')) f.set(w, (f.get(w) || 0) + p);
    for (const [w, q] of f) { if (!idx.has(w)) idx.set(w, []); idx.get(w).push([i, 1 + Math.log(q)]); }
    tam[i] = Math.sqrt(8 + f.size);
  });
  return { ideias, idx, tam };
}
// [[ideia, nota]], da melhor para a pior; só as que têm alguma palavra em comum
export function buscar(b, texto, max = 50, serve = null) {
  const nota = new Map(), N = b.ideias.length;
  for (const w of new Set(raizes(texto))) { const l = b.idx.get(w); if (l) { const idf = Math.log(1 + N / l.length); for (const [i, q] of l) nota.set(i, (nota.get(i) || 0) + (q * idf * idf) / b.tam[i]); } }
  return [...nota].filter(([i]) => !serve || serve(b.ideias[i])).sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, max).map(([i, n]) => [b.ideias[i], n]);
}
