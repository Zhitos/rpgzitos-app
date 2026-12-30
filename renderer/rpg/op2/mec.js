// Ordem 2: as mecânicas de dados como coisas que se veem na tela, iguais para o Mestre e para os jogadores.
// Desafios (os do gamma que têm segredo ou sequência ficam em desafios.js; aqui, fechaduras, arrombar, escalar, equilíbrio, alcançar, sustentar, perseguição) e a
// investigação por pontos de interesse (investigar, observar, examinar, interagir, recapitular, compartilhar).
// Cada desafio é uma linha no estado da mesa (o Mestre cria); o que cada um faz vai no registro de rolagens
// (d.ch = { id, v, rd, act, cid }). Tudo o que aparece na tela é recalculado a partir desses registros,
// então todos veem o mesmo quadro sem ninguém precisar escrever no estado. As regras resumidas aqui são palavras
// nossas. A "furtividade simples" (furt) é a adaptação antiga do RPGzitos; a oficial é a 'esc', em desafios.js.
import * as O from './rules.js';
import * as P from './poderes.js';
import { installOutra, OUT_ACTS } from './outra.js';
import { dieSvg } from './dados.js';
import { installVisual } from './visual.js';
import { installDobras } from './dobras.js';
import { cleanPoi, clueOf, installQuadro, skillsOf, skLook } from './quadro.js';
import { TOOLS } from './compendio.js';
import { TYPES2, gainOf, installDesafios } from './desafios.js';

export const TYPES = [
  ...TYPES2.slice(0, 2),
  { id: 'tranca', n: 'Destrancar', ic: 'lock', x: 'O Mestre rola a senha em segredo (cada dado pode ter o seu tamanho, e dá para exigir uma ordem). Você monta os dados com os números que quiser e o Mestre diz, dado a dado, se a senha é mais alta, mais baixa ou exata.' },
  { id: 'arromb', n: 'Arrombar', ic: 'brick-wall', x: 'Força bruta: cada tentativa custa 1 PV e é um teste de Atletismo. Quem passa soma a rolagem alta (no crítico, as duas mais altas) até a meta.' },
  { id: 'escalar', n: 'Escalar', ic: 'activity', x: 'Junte pontos com Atletismo até a meta. Cautelosa: DT da superfície, soma a rolagem baixa. Rápida: DT +3, soma a alta. Falhar só faz perder a ação; falhar por 3 ou mais é queda, com dano igual à altura em pontos.' },
  { id: 'equil', n: 'Equilíbrio', ic: 'ruler', x: 'Role 2d10 sem somar: iguais ou com 1 de diferença, você se equilibra. Começou a cair? Some um dado de equilíbrio (d4) a um dos lados.' },
  { id: 'alcan', n: 'Alcançar', ic: 'target', x: 'Segura: uma ação para se preparar e outra para o teste de Acrobacia (falhou, dano = rolagem baixa e começa de novo). Arriscada: uma ação só, com DT +3 (falhou, dano = rolagem alta).' },
  { id: 'sust', n: 'Sustentar', ic: 'shield', x: 'Erguer algo pesado custa 1 PV e um teste de Atletismo. Para manter, um novo teste a cada rodada, com um passo a menos por rodada.' },
  { id: 'pers', n: 'Perseguição', ic: 'arrow-right', x: 'Junte pontos de avanço (PA). Cada rodada tem uma meta: no fim dela, quem estiver atrás sofre a consequência.' },
  ...TYPES2.slice(2),
  { id: 'furt', n: 'Furtividade simples', ic: 'eye', x: 'Versão rápida do RPGzitos, fora do livro. Cada um rola Físico + Furtividade; o Mestre rola os dados de atenção e tira todo dado de jogador com o mesmo número.' },
];
export const TYPE_BY = Object.fromEntries(TYPES.map((t) => [t.id, t]));
const DIE_TABLE = { 4: 2, 6: 3, 8: 4, 10: 5, 12: 6, 20: 6 };
export const balPool = (acro) => DIE_TABLE[acro] || 2; // dados de equilíbrio (d4) = metade da Acrobacia
export const foPool = (vig) => DIE_TABLE[vig] || 2; // dados de fôlego (d6) = metade do Vigor
export const triesPerRound = (crime) => ({ 4: 1, 6: 2, 8: 3, 10: 4, 12: 5, 20: 5 })[crime] || 1;
// resposta da fechadura, dado a dado: -1 = a senha é mais baixa, 0 = exato, 1 = a senha é mais alta
export const lockAnswer = (code, g) => g.map((v, i) => (code[i] < v ? -1 : code[i] > v ? 1 : 0));
// cada dado da fechadura pode ter o seu tamanho (ch.ds); sem isso, todos usam ch.d
export const LOCK_DICE = [4, 6, 8, 10, 12, 20];
export const lockSizes = (ch) => Array.from({ length: O.int(ch.n) }, (_, i) => (LOCK_DICE.includes(ch.ds?.[i]) ? ch.ds[i] : LOCK_DICE.includes(ch.d) ? ch.d : 6));
// ordem opcional (ch.ord): ch.os[k] = qual dado é o k-ésimo a abrir. Sem ordem: null. Ordem inválida: da esquerda para a direita
export function lockSeq(ch) {
  if (!ch.ord) return null;
  const n = O.int(ch.n);
  const os = Array.isArray(ch.os) ? ch.os : [];
  const okp = os.length === n && new Set(os).size === n && os.every((i) => Number.isInteger(i) && i >= 0 && i < n);
  return okp ? os : Array.from({ length: n }, (_, i) => i);
}
export const lockStart = (ch) => ({ solved: Array(O.int(ch.n)).fill(false), vals: Array(O.int(ch.n)).fill(null) });
// com ordem: o dado da vez (o primeiro da ordem que ainda não foi acertado); -1 = sem ordem ou tudo acertado
export function lockCur(ch, st) {
  const seq = lockSeq(ch);
  if (!seq) return -1;
  const i = seq.find((j) => !st.solved[j]);
  return i === undefined ? -1 : i;
}
// resposta do Mestre a uma tentativa. Com ordem, só o dado da vez é testado: os já acertados ficam fixos (0)
// e os que ainda estão trancados não dizem nada (null)
export function lockReply(ch, code, g, st) {
  const base = lockAnswer(code, g);
  if (!lockSeq(ch)) return base;
  const cur = lockCur(ch, st);
  return base.map((v, i) => (st.solved[i] ? 0 : i === cur ? v : null));
}
// registra uma tentativa já respondida no estado (só importa quando há ordem)
export function lockApply(ch, st, g, a) {
  if (!a || !lockSeq(ch)) return;
  const cur = lockCur(ch, st);
  if (cur >= 0 && a[cur] === 0) { st.solved[cur] = true; st.vals[cur] = g[cur]; }
}
// marcas da perseguição: no fim da rodada r, quem tiver menos PA que th[r] é alcançado (25 PA: 5, 15, 25)
export const persMarks = (goal = 25) => [0, 0, Math.round(goal / 5), Math.round((goal * 3) / 5), goal];
// marcas escritas pelo Mestre: "0, 5, 15, 25" → [0, 0, 5, 15, 25] (a posição é a rodada)
export const parseMarks = (t) => { const l = String(t).split(/[^0-9]+/).filter(Boolean).map((x) => O.clamp(+x, 0, 300)).slice(0, 10); return l.length > 1 ? [0, ...l] : null; };
const sorted = (recs) => [...recs].sort((a, b) => (a.ts || 0) - (b.ts || 0) || String(a.id).localeCompare(String(b.id)));

// ---------------------------------------------------------- cálculos (puros: registros → quadro)
export function calcFurt(ch, recs) {
  const goal = ch.goal || 3;
  const P = {};
  for (const cid of ch.cids || []) P[cid] = { p: 0, st: '', log: {}, wait: {} };
  const gmd = {};
  const att = {};
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    if (c.act === 'gm') {
      if (!gmd[c.rd]) gmd[c.rd] = (r.d.dice || []).map((x) => x.v);
      continue;
    }
    const p = P[c.cid];
    if (p && c.act === 'wait') { p.wait[c.rd] = true; continue; }
    if (OUT_ACTS.includes(c.act)) { if (p && c.pass && !p.log[c.rd]?.act) p.log[c.rd] = { act: 'skip', out: 1, dice: [] }; continue; } // outra ação: só passa o turno
    // depois que o Mestre rolou, a rodada está fechada, menos para o Vigilante (late), que escolhe quando agir
    if (!p || (gmd[c.rd] && !(c.late && c.act !== 'att'))) continue;
    const L = (p.log[c.rd] ||= { act: '', dice: [] });
    if (c.act === 'roll' && !L.act) {
      L.act = 'roll';
      L.dice = (r.d.r?.dice || []).filter((x) => !x.cancel).map((x) => ({ s: x.s, v: x.v }));
    } else if (c.act === 'add' && L.act === 'roll' && !L.add) {
      L.add = true;
      const x = r.d.dice?.[0] || { s: 4, v: 1 };
      L.dice.push({ s: x.s, v: x.v, add: true });
    } else if ((c.act === 'skip' || c.act === 'att') && !L.act) {
      L.act = c.act;
      if (c.act === 'att') att[c.rd] = (att[c.rd] || 0) + 1;
    }
  }
  for (const rd of Object.keys(gmd).map(Number).sort((a, b) => a - b)) {
    for (const p of Object.values(P)) {
      const L = p.log[rd];
      if (p.st || !L) continue;
      if (L.act === 'att') { L.res = 'dist'; p.st = 'notado'; p.dist = true; continue; }
      if (L.act === 'skip') { L.res = 'skip'; continue; }
      for (const d of L.dice) d.out = gmd[rd].includes(d.v);
      if (!L.dice.length || L.dice.every((d) => d.out)) { L.res = 'notado'; p.st = 'notado'; }
      else { L.res = 'ok'; p.p++; if (p.p >= goal) p.st = 'passou'; }
    }
  }
  return { P, gm: gmd, att };
}

export function calcLock(ch, recs) {
  const ans = {};
  for (const r of recs) if (r.d.ch.act === 'ans' && r.d.ch.to && Array.isArray(r.d.a)) ans[r.d.ch.to] ||= r.d.a;
  const gs = [];
  const st = lockStart(ch);
  const seq = lockSeq(ch);
  let open = false;
  for (const r of sorted(recs)) {
    if (r.d.ch.act !== 'guess' || !Array.isArray(r.d.g)) continue;
    if (open || (ch.max && gs.length >= ch.max)) break;
    const x = { id: r.id, cid: r.d.ch.cid, rd: r.d.ch.rd, g: r.d.g, a: ans[r.id] || null, who: r.d.who, cur: lockCur(ch, st), fixed: [...st.solved] };
    gs.push(x);
    if (!x.a) continue;
    if (seq) { lockApply(ch, st, x.g, x.a); open = st.solved.every(Boolean); }
    else open = x.a.every((v) => v === 0);
  }
  const broken = !open && !!ch.max && gs.length >= ch.max && gs.every((x) => x.a);
  const last = gs.at(-1);
  const vals = seq ? st.vals : open && last ? last.g : null;
  return { gs, open, broken, used: gs.length, st, cur: lockCur(ch, st), vals };
}

// desafios de pontos: arrombar, escalar, alcançar e sustentar (cada um no seu ritmo)
export function calcSteps(ch, recs) {
  const P = {};
  const top = ch.goal || 10;
  for (const cid of ch.cids || []) P[cid] = { p: ch.ty === 'escalar' && ch.down ? top : 0, st: '', falls: 0, held: 0, hist: [] };
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    const p = P[c.cid];
    const t = r.d.r;
    if (!p || p.st === 'done') continue;
    // forma segura de alcançar: a primeira ação só prepara, sem teste
    if (ch.ty === 'alcan' && c.act === 'prep') { p.p = 1; continue; }
    if (!t) continue;
    const ok = !!t.ok;
    if (ch.ty === 'arromb') {
      const v = ok ? gainOf(t) : 0;
      p.p += v;
      p.hist.push({ ok, v });
      if (p.p >= (ch.pa || 20)) p.st = 'done';
    } else if (ch.ty === 'escalar') {
      if (ok) {
        const v = c.act === 'rap' ? t.ra : t.rb;
        p.p = ch.down ? Math.max(0, p.p - v) : p.p + v;
        p.hist.push({ ok, v, act: c.act });
        if (ch.down ? p.p <= 0 : p.p >= top) p.st = 'done';
      } else if (climbFall(t) && p.p > 0) {
        p.hist.push({ ok, v: 0, fall: p.p, act: c.act });
        p.p = 0;
        p.falls++;
        if (ch.down) p.st = 'done'; // caiu: chegou ao chão do pior jeito
      } else p.hist.push({ ok, v: 0, act: c.act });
    } else if (ch.ty === 'alcan') {
      if (c.act === 'seg' && p.p !== 1) continue;
      p.p = ok ? 2 : 0;
      if (ok) p.st = 'done';
      p.hist.push({ ok, act: c.act, dmg: ok ? 0 : c.act === 'arr' ? t.ra : t.rb });
    } else if (ch.ty === 'sust') {
      if (c.act === 'lift') { p.held = ok ? 1 : 0; p.st = ok ? 'up' : ''; }
      else if (p.st === 'up') { if (ok) p.held++; else p.st = 'drop'; }
      p.hist.push({ ok, act: c.act });
      if (p.st === 'up' && p.held >= (ch.goal || 3)) p.st = 'done';
    }
  }
  return { P };
}
// escalar: só cai quem falha por 3 ou mais (ou tem falha crítica)
export const climbFall = (t) => !t.ok && (t.crit === 'fumble' || (t.dt || 7) - t.total >= 3);

export function calcBal(ch, recs, poolOf = () => 2) {
  const goal = ch.goal || 3;
  const P = {};
  for (const cid of ch.cids || []) P[cid] = { ok: 0, st: '', pool: poolOf(cid), spent: 0, cur: null, tries: 0 };
  const resolve = (p) => {
    const x = p.cur;
    if (Math.abs(x.a - x.b) <= 1) { x.done = true; x.ok = true; p.ok++; if (p.ok >= goal) p.st = 'done'; }
    else if (p.spent >= p.pool) { x.done = true; x.fell = true; p.st = 'caiu'; }
  };
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    const p = P[c.cid];
    if (!p || p.st) continue;
    if (c.act === 'bal') {
      if (p.cur && !p.cur.done) continue;
      p.tries++;
      p.cur = { a: O.int(r.d.a), b: O.int(r.d.b), a0: O.int(r.d.a), b0: O.int(r.d.b), adds: [], done: false };
      resolve(p);
    } else if (c.act === 'bd' && p.cur && !p.cur.done && p.spent < p.pool) {
      p.spent++;
      const v = O.int(r.d.v);
      p.cur.adds.push({ side: c.side === 'b' ? 'b' : 'a', v });
      if (c.side === 'b') p.cur.b += v; else p.cur.a += v;
      resolve(p);
    } else if (c.act === 'fall' && p.cur && !p.cur.done) {
      p.cur.done = true;
      p.cur.fell = true;
      p.st = 'caiu';
    }
  }
  return { P };
}

// perseguição. red: quanto as metas baixaram (atrapalhar); sab: quem foi sabotado na rodada; bad: rodada desde a qual o veículo está ruim
export function calcPers(ch, recs, poolOf = () => 2) {
  const th = ch.th || persMarks(ch.goal || 25);
  const goal = Math.max(...th);
  const P = {};
  for (const cid of ch.cids || []) P[cid] = { pa: 0, st: '', ef: 0, fo: poolOf(cid), foUsed: 0, acted: {}, at: 0, dmg: 0, last: null, sab: {}, bad: 0, wait: {} };
  const ended = new Set();
  let red = 0, atr = false;
  const need = (rd) => Math.max(0, (th[rd] || 0) - red);
  const safe = (p) => p.pa >= Math.max(1, goal - red);
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    if (c.act === 'end') {
      if (ended.has(c.rd)) continue;
      ended.add(c.rd);
      const m = need(c.rd);
      for (const p of Object.values(P)) if (!p.st && p.pa < m) { p.st = 'pego'; p.at = c.rd; }
      for (const [cid, v] of Object.entries(r.d.dm || {})) if (P[cid]) P[cid].dmg += O.int(v);
      continue;
    }
    const p = P[c.cid];
    if (p && c.act === 'wait') { p.wait[c.rd] = true; continue; }
    if (!p || p.st || ended.has(c.rd) || p.acted[c.rd]) continue;
    const t = r.d.r;
    if (['adv', 'cut', 'sab'].includes(c.act) && t) {
      p.acted[c.rd] = c.act;
      if (c.ef) { p.ef++; if (ch.vei && t.dice?.some((x) => x.v <= 2)) p.bad ||= c.rd + 1; }
      p.foUsed += O.clamp(O.int(c.fo), 0, 2);
      if (c.act === 'sab' && c.win && P[c.to]) P[c.to].sab[c.rd] = true;
      const gain = !t.ok ? t.rb : c.act === 'cut' ? t.ra + (t.second || 0) : t.ra;
      const q = c.car && c.car !== c.cid ? P[c.car] : null;
      const carry = q && !q.st && !q.acted[c.rd] && q.pa <= p.pa;
      if (carry && q.pa < p.pa) p.pa = q.pa;
      p.pa += gain;
      p.last = { gain, ok: !!t.ok, rd: c.rd };
      if (carry) { q.acted[c.rd] = 'car'; if (p.pa > q.pa) q.pa = p.pa; if (safe(q)) q.st = 'salvo'; }
      if (safe(p)) p.st = 'salvo';
    } else if (c.act === 'atr' && t) {
      p.acted[c.rd] = 'atr';
      p.foUsed += O.clamp(O.int(c.fo), 0, 2);
      if (t.ok && !atr) { atr = true; red += t.rb; for (const q of Object.values(P)) if (!q.st && safe(q)) q.st = 'salvo'; }
    } else if (c.act === 'fol') { p.acted[c.rd] = 'fol'; p.foUsed = Math.max(0, p.foUsed - 2); }
    else if (c.act === 'fix') { p.acted[c.rd] = 'fix'; p.bad = 0; }
    else if (c.act === 'out' || (c.act === 'dec' && c.pass)) p.acted[c.rd] = 'out';
  }
  return { P, ended, th, goal, red, atr, need };
}

// investigação: o que cada personagem já descobriu. found: cid → Set('poi#linha'); by: 'poi#linha' → [cid]
// Rodada da investigação. Cada um tem uma ação por rodada: escolhe ponto e perícia, e as pistas sem teste só saem quando
// todos escolheram (ou o Mestre soltou). O Vigilante age quando quiser: não espera nem segura ninguém. O Mestre age por último.
// scene = { k, rd, rel }; pcs = [{ id, vig }]. st: livre (não agiu), pronto (escolheu, espera), aprof (falta o passo 2), fim
export function invRound(recs, scene, pcs) {
  const k = scene?.k || '';
  const rd = O.int(scene?.rd, 1) || 1;
  const now = recs.filter((r) => r.d?.i && (r.d.i.k || '') === k && r.d.i.rd === rd && r.d.i.cid);
  const vig = new Set(pcs.filter((p) => p.vig).map((p) => p.id));
  const did = (cid, acts) => now.some((r) => r.d.i.cid === cid && acts.includes(r.d.i.act));
  const LAST = ['obs', 'exa', 'fim', 'int', 'rec', 'sha'];
  const normal = pcs.filter((p) => !p.vig);
  const open = scene?.rel === rd || (normal.length > 0 && normal.every((p) => did(p.id, ['inv', ...LAST]))) || now.some((r) => !vig.has(r.d.i.cid) && ['obs', 'exa', 'fim'].includes(r.d.i.act));
  const st = {};
  for (const p of pcs) st[p.id] = did(p.id, LAST) ? 'fim' : !did(p.id, ['inv']) ? 'livre' : open || p.vig ? 'aprof' : 'pronto';
  const held = (r) => !open && now.includes(r) && r.d.i.act === 'inv' && !vig.has(r.d.i.cid);
  const pick = (cid) => { const l = now.filter((r) => r.d.i.cid === cid && r.d.i.act === 'inv'); return l.length ? { poi: l[0].d.i.poi, sks: [...new Set(l.map((r) => r.d.i.sk))], recs: l } : null; };
  return { rd, open, st, held, pick, wait: normal.filter((p) => st[p.id] === 'livre').map((p) => p.id), busy: normal.filter((p) => st[p.id] !== 'fim').map((p) => p.id) };
}
// found: o que cada um já viu; all: o que todos já viram; got: o que cada um alcançou (teste ou ferramenta), mostrado ou não.
// Registro com i.m: a pista só aparece quando o Mestre mostra ('rev', para todos ou para i.to). Sem i.m (campanhas de antes
// desta regra) ela já tinha saído sozinha e continua à vista. 'hid' esconde de novo; 'seg' é o Mestre segurando o resultado.
export function calcFound(pois, recs) {
  const byId = new Map(pois.map((p) => [p.id, p]));
  const found = {};
  const by = {};
  const got = {};
  const kept = new Set(); // 'personagem|pista' que o Mestre segurou
  const all = new Set();
  const add = (cid, key) => {
    (found[cid] ||= new Set()).add(key);
    (by[key] ||= []).includes(cid) || by[key].push(cid);
  };
  const earn = (i, key) => {
    (got[i.cid] ||= new Set()).add(key);
    if (!i.m) add(i.cid, key);
  };
  const okScene = {}; // k da cena → { rec: true, sha: true }
  for (const r of sorted(recs)) {
    const i = r.d?.i;
    if (!i) continue;
    if (i.act === 'rec' || i.act === 'shr') {
      if (r.d.r?.ok) (okScene[i.k || ''] ||= {})[i.act] = true;
      continue;
    }
    if (i.act === 'rev' || i.act === 'hid') {
      const key = i.key || `${i.poi}#${O.int(i.ri)}`;
      if (!byId.has(i.poi)) continue;
      if (i.act === 'rev') { if (i.to) add(i.to, key); else all.add(key); continue; }
      all.delete(key);
      for (const cid of by[key] || []) { found[cid].delete(key); kept.add(`${cid}|${key}`); }
      delete by[key];
      continue;
    }
    if (i.act === 'seg') { kept.add(`${i.who}|${i.key}`); continue; }
    if (i.act === 'sha') { if (i.to && i.key) add(i.to, i.key); continue; }
    const poi = byId.get(i.poi);
    if (!poi || !i.cid) continue;
    if (i.act === 'tool') { if (i.tool) { earn(i, `${poi.id}#t:${i.tool}`); kept.delete(`${i.cid}|${poi.id}#t:${i.tool}`); } continue; }
    const v = i.act === 'exa' ? O.int(r.d.r?.total) : O.int(i.v);
    (poi.rows || []).forEach((row, ri) => { if (O.sameSkill(row.sk, i.sk) && O.int(row.dt) <= v) earn(i, `${poi.id}#${ri}`); });
  }
  // o que espera a decisão do Mestre
  const pend = [];
  for (const [cid, keys] of Object.entries(got)) for (const key of keys) if (!all.has(key) && !found[cid]?.has(key) && !kept.has(`${cid}|${key}`)) pend.push({ cid, key });
  return { found, by, all, okScene, got, pend };
}
// as linhas que um teste revelaria (para saber se houve algo novo no "examinar")
export const rowsFor = (poi, sk, v) => (poi.rows || []).map((row, ri) => [row, ri]).filter(([row]) => O.sameSkill(row.sk, sk) && O.int(row.dt) <= v).map(([, ri]) => `${poi.id}#${ri}`);

// ---------------------------------------------------------- tela
export function installMec(T, hooks, ctx) {
  const { h, api, S, ic, btn, me, fill } = T;
  const { test, gm, note, setOf } = ctx;
  const QD = installQuadro(T, { gm, btn });
  const DB = (T.o2dobras = installDobras(T, { btn }));
  const cur = (c) => T.charById(c.id) || c;
  const addTo = (n, ...k) => n.append(...k.flat(Infinity).filter((x) => x != null && x !== false));
  const hurt = (c, n, why, k = 'pv') => {
    if (!c || n <= 0) return;
    const d = cur(c).d;
    if (k === 'pd') n = O.pdLoss(d, n);
    T.putChar(c, { ...d, [k]: Math.max(0, d[k] - n) });
    if (why) T.note(`${d.name || 'Alguém'} perde ${n} ${k.toUpperCase()} (${why}).`, 'sys');
    if (d[k] - n <= 0) hooks.afterDamage({ char: cur(c), name: d.name || 'Alguém', pv: d.pv, pd: d.pd }, n, k === 'pd');
  };
  const payPd = (c, n) => {
    const d = cur(c).d;
    n = O.pdLoss(d, n);
    if (d.pd < n) return api.toast(`Precisa de ${n} PD`), false;
    T.putChar(c, { ...d, pd: d.pd - n });
    return true;
  };

  // ------------------------------------------------ desafios no estado da mesa
  const chSt = () => T.state().o2ch || { list: [] };
  const chList = () => (Array.isArray(chSt().list) ? chSt().list : []).filter((x) => x && x.id && TYPE_BY[x.ty]).map((x) => ({ ...x, nm: String(x.nm || TYPE_BY[x.ty].n) }));
  const putList = (list) => T.putState({ o2ch: { list: list.slice(-8) } });
  const updCh = (id, patch) => putList(chList().map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const recsOf = (ch) => T.recs('rpgr').filter((r) => !r.del && r.d?.ch?.id === ch.id && O.int(r.d.ch.v) === O.int(ch.v));
  const chars = (ch) => (ch.cids || []).map((id) => T.charById(id)).filter(Boolean);
  const canAct = (c) => gm() || c.uid === me.id;
  const chx = (ch, c, act, more = {}) => ({ id: ch.id, v: O.int(ch.v), rd: O.int(ch.rd, 1) || 1, act, cid: c?.id || '', ...more });
  const logX = (ch, c, act, text, more = {}, chMore = {}) => T.log({ t: 'o2x', who: c ? c.d.name || 'Sem nome' : 'Mestre', text, ch: chx(ch, c, act, chMore), ...more });
  const chTest = (ch, c, act, key, dt, { steps = 0, dice = [], chMore = {}, label, after } = {}) => {
    const d0 = cur(c).d;
    const at = O.skillAt(key);
    const inf = T.infos().find((i) => i.char?.id === c.id);
    const oa = OA.outOf(ch, c.id);
    const bon = oa?.st === 'mod' ? oa.n : 0;
    const d = test({ label: label || `${ch.nm}: ${O.skillName(key)}`, sub: `${O.AT_BY[at].n} d${O.atDie(d0, at)} + ${O.skillName(key)} d${O.skDie(d0, key)}`, at: O.atDie(d0, at), sk: O.skDie(d0, key), inf, c: cur(c), dt, key, extra: { steps: steps + bon, dice } });
    if (bon) d.notes = [`Outra ação (${oa.text}): ${bon > 0 ? 'vantagem' : 'penalidade'} do Mestre, ${OA.passos(bon)}`];
    d.ch = chx(ch, c, act, chMore);
    after?.(d);
    T.log(d);
    return d;
  };
  hooks.desafioVisible = () => gm() || chList().some((x) => x.on);
  hooks.desafioBadge = () => (gm() ? chList().reduce((t, x) => t + OA.pendentes(x), 0) : chList().filter((x) => x.on && !x.done).length);

  // senha da fechadura: só no aparelho do Mestre que criou (e em quem ele mandar "nova senha")
  const codeKey = (ch) => `rpgz.o2code.${S.cp}.${ch.id}.${O.int(ch.v)}`;
  const getCode = (ch) => { try { const v = JSON.parse(localStorage.getItem(codeKey(ch)) || 'null'); return Array.isArray(v) && v.length === ch.n ? v : null; } catch { return null; } };
  const newCode = (ch) => lockSizes(ch).map((sz) => O.die(sz));
  const setCode = (ch, code) => { try { localStorage.setItem(codeKey(ch), JSON.stringify(code)); } catch { /* sem armazenamento: o Mestre responde à mão */ } };
  const answered = (S.o2ans ||= new Set());
  const ARW = { '-1': ['↓', 'mais baixo'], 0: ['✓', 'exato'], 1: ['↑', 'mais alto'], null: ['🔒', 'trancado'] };
  hooks.onRecs = (kinds) => {
    if (!kinds.has('rpgr') || !gm()) return;
    for (const ch of chList()) {
      extra.answer(ch);
      if (ch.ty !== 'tranca') continue;
      const code = getCode(ch);
      if (!code) continue;
      const st = lockStart(ch);
      for (const x of calcLock(ch, recsOf(ch)).gs) {
        const a = x.a || lockReply(ch, code, x.g, st); // com ordem, cada resposta depende das anteriores
        lockApply(ch, st, x.g, a);
        if (x.a || answered.has(x.id)) continue;
        answered.add(x.id);
        T.log({ t: 'o2x', who: 'Mestre', text: `${x.who}: ${x.g.join('-')} → ${a.map((v) => ARW[v][1]).join(', ')}`, a, ch: { id: ch.id, v: O.int(ch.v), rd: O.int(ch.rd, 1), act: 'ans', to: x.id, cid: x.cid } });
      }
    }
  };

  // ------------------------------------------------ peças visuais
  const bigDie = (v, s, cls = '', title = '') => h('span', { class: 'o2-bd ' + cls, title: title || (s ? 'd' + s : '') }, dieSvg(s, v ?? '?'), s ? h('small', null, 'd' + s) : null);
  // botão com o dado que vai ser rolado (ou usado) desenhado no lugar do ícone
  const dieBtn = (cls, s, text, on, title) => { const b = btn(cls, null, text, on, title); b.prepend(dieSvg(s, null, 'mini')); return b; };
  const pips = (n, of, cls = '') => h('span', 'o2-pips ' + cls, Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
  const bar = (v, of, cls = '') => h('div', 'o2-bar ' + cls, h('i', { style: { width: `${Math.min(100, (100 * v) / Math.max(1, of))}%` } }), h('span', null, `${Math.min(v, of)} / ${of}`));
  const stTag = (txt, cls) => h('span', 'rt-tag ' + cls, txt);
  const lane = (c, status, ...kids) => h('div', { class: 'o2-lane' + (c.uid === me.id ? ' me' : ''), 'data-cid': c.id }, h('div', 'o2-lane-h', T.portrait(c, 'sm'), h('b', null, c.d.name || 'Sem nome'), h('small', 'muted', T.isGmUid(c.uid) ? 'NPC' : T.userName(c.uid)), status || null), ...kids);
  const acts = (...b) => h('div', 'o2-acts', ...b.filter(Boolean));

  // Vigilante: escolhe quando agir. Pode aguardar o Mestre, ver o que acontece e só então usar a ação da rodada.
  const isVig = (c) => cur(c).d.perfil === 'vigilante';
  const waitBtn = (ch, c, text = 'Aguardar o Mestre') => btn('rt-btn ghost sm', 'eye', text, () => logX(ch, c, 'wait', 'aguarda o momento certo para agir'), 'Vigilante: você escolhe quando agir. Espere para ver o que acontece e aja depois, ou mude de ideia a qualquer momento');
  const markVig = (el, v) => { if (v) el.dataset.vig = v; return el; }; // wait: aguardando; late: o Mestre já agiu e ele ainda pode agir
  const nextRound = async (late, go) => {
    const nm = late.map((c) => c.d.name || 'Sem nome').join(', ');
    if (late.length && !(await window.askConfirm(`${nm} ainda pode${late.length > 1 ? 'm' : ''} agir nesta rodada (Vigilante). Seguir mesmo assim?`, { ok: 'Seguir' }))) return;
    go();
  };

  const VIG_RULE = {
    esc: ' O Vigilante escolhe quando agir: pode aguardar, ver o que o algoz faz e só então usar a ação da rodada.',
    furt: ' O Vigilante escolhe quando agir: pode aguardar, ver os dados do Mestre e só então rolar ou ficar parado.',
    pers: ' O Vigilante escolhe quando agir: pode aguardar os outros e agir por último, antes do fim da rodada.',
  };

  const turn = (...b) => { const e = acts(...b); e.dataset.turn = '1'; return e; }; // botões da vez: aqui entra também "Outra ação"
  const OA = installOutra(T, { gm, btn, stTag, recsOf, canAct, logX });
  const V = installVisual(T, { gm, btn, acts });
  const roundBtn = (ch) => btn('rt-btn ghost sm', 'arrow-right', 'Próxima rodada', () => updCh(ch.id, { rd: (O.int(ch.rd, 1) || 1) + 1 }));
  const extra = installDesafios(T, { gm, note, setOf, chars, canAct, chTest, logX, updCh, recsOf, hurt, cur, bigDie, dieBtn, pips, bar, stTag, lane, acts, roundBtn, isVig, waitBtn, markVig, nextRound, turn, escolha: OA.escolha });

  // ------------------------------------------------ cada desafio
  function boardFurt(ch) {
    const R = calcFurt(ch, recsOf(ch));
    const rd = O.int(ch.rd, 1) || 1;
    const g = R.gm[rd];
    const n = Math.max(0, (ch.n || 2) - (R.att[rd] || 0));
    const late = g && !ch.done ? chars(ch).filter((c) => isVig(c) && !R.P[c.id]?.st && !R.P[c.id]?.log[rd]) : [];
    const eye = h('div', 'o2-eye',
      h('div', 'o2-eye-h', ic('eye'), h('b', null, 'Atenção do Mestre'), h('span', 'muted', `Rodada ${rd} · ${g ? g.length : n}d${ch.d || 6}${R.att[rd] ? ` (−${R.att[rd]} por quem chamou atenção)` : ''}`)),
      h('div', 'o2-eye-d', g ? (g.length ? g.map((v) => bigDie(v, ch.d || 6, 'gm')) : h('span', 'muted', 'Nenhum dado: ninguém está olhando.')) : Array.from({ length: n }, () => bigDie('?', ch.d || 6, 'gm wait'))),
      gm() && acts(
        !g && btn('rt-btn danger', 'dices', `Rolar atenção (${n}d${ch.d || 6})`, () => {
          const dice = Array.from({ length: n }, () => ({ s: ch.d || 6, v: O.die(ch.d || 6) }));
          logX(ch, null, 'gm', `rola a atenção: ${dice.map((x) => x.v).join(', ') || 'nada'}`, { dice });
        }),
        g && !ch.done && btn('rt-btn primary', 'arrow-right', 'Próxima rodada', () => nextRound(late, () => updCh(ch.id, { rd: rd + 1 })))));
    const lanes = chars(ch).map((c) => {
      const p = R.P[c.id] || { p: 0, st: '', log: {} };
      const L = p.log[rd];
      const last = L || p.log[Math.max(0, ...Object.keys(p.log).map(Number))];
      const vig = isVig(c);
      const lt = g ? { late: 1 } : {};
      const waits = vig && !g && !L && !p.st && !ch.done && !!p.wait?.[rd];
      const status = waits ? stTag('Aguardando o Mestre', '') : p.st === 'passou' ? stTag('Passou', 'ok') : p.st === 'notado' ? stTag(p.dist ? 'Chamou atenção' : 'Notado!', 'bad') : L?.act === 'skip' ? stTag(L.out ? 'Fez outra ação' : 'Parado', '') : null;
      const dice = last?.dice?.length ? last.dice.map((d) => bigDie(d.v, d.s, (d.out ? 'out' : '') + (d.add ? ' add' : ''), d.out ? 'tirado: o Mestre rolou o mesmo número' : '')) : [h('span', 'muted', last?.act === 'skip' ? (last.out ? 'fez outra ação' : 'pulou o teste') : last?.act === 'att' ? 'chamou atenção' : 'ainda não rolou')];
      const mine = canAct(c) && !p.st && !ch.done && (!g || (vig && !L));
      const sk = O.skDie(cur(c).d, 'furtividade');
      return markVig(lane(c, status,
        h('div', 'o2-lane-b', h('div', 'o2-dicerow', dice), h('div', 'o2-prog', pips(p.p, ch.goal || 3), h('small', 'muted', `avanços ${p.p}/${ch.goal || 3}`))),
        mine && !L && turn(
          btn('rt-btn primary sm', 'dices', `Rolar Furtividade (d${O.atDie(cur(c).d, 'fis')}+d${sk})`, () => chTest(ch, c, 'roll', 'furtividade', 0, { chMore: lt })),
          btn('rt-btn ghost sm', 'pause', 'Pular o teste', () => logX(ch, c, 'skip', 'fica parado, escondido (não avança)', {}, lt), 'Fica parado: não corre risco nesta rodada, mas também não avança'),
          !g && btn('rt-btn ghost sm', 'bell-ring', 'Chamar atenção', () => logX(ch, c, 'att', 'chama a atenção para si'), 'Faz barulho de propósito: o Mestre rola um dado de atenção a menos nesta rodada, mas você é notado'),
          vig && !g && !waits && waitBtn(ch, c)),
        mine && L?.act === 'roll' && !L.add && acts(btn('rt-btn ghost sm', 'plus', `Adicionar um dado (1 PD · d${sk})`, () => {
          if (!payPd(c, 1)) return;
          const v = O.die(sk);
          logX(ch, c, 'add', `gasta 1 PD e rola mais um dado: ${v}`, { dice: [{ s: sk, v }] });
        }, 'Gaste 1 PD para rolar mais um dado da perícia: mais chances de sobrar um dado'))),
      waits ? 'wait' : late.some((x) => x.id === c.id) ? 'late' : '');
    });
    return [eye, h('div', 'o2-lanes', lanes)];
  }

  function boardLock(ch) {
    const R = calcLock(ch, recsOf(ch));
    const code = gm() ? getCode(ch) : null;
    const rd = O.int(ch.rd, 1) || 1;
    const sizes = lockSizes(ch);
    const seq = lockSeq(ch);
    const shown = (i) => (R.open && R.vals ? R.vals[i] : seq && R.st.solved[i] ? R.st.vals[i] : null);
    const lockDie = (i) => {
      const v = shown(i);
      const st = !seq ? '' : R.open || R.st.solved[i] ? ' solved' : R.cur === i ? ' cur' : ' wait';
      return h('span', { class: 'o2-lk-p' + st }, seq ? h('em', 'o2-ord', `${seq.indexOf(i) + 1}º`) : null, bigDie(v ?? (code ? code[i] : '?'), sizes[i], v == null && code ? 'secret' : ''));
    };
    const lock = h('div', 'o2-lock' + (R.open ? ' open' : R.broken ? ' broken' : ''),
      h('div', 'o2-lock-ic', ic('lock')),
      h('div', 'o2-lock-d', sizes.map((_, i) => lockDie(i))),
      h('div', 'o2-lock-s', R.open ? stTag('Aberta!', 'ok') : R.broken ? stTag('Danificada: só arrombando ou com a chave', 'bad') : h('span', 'muted', `${ch.max ? `Tentativas: ${R.used} de ${ch.max}` : `${R.used} tentativa${R.used === 1 ? '' : 's'}`} · rodada ${rd}`, seq ? ` · os dados abrem na ordem marcada: agora é o ${seq.indexOf(R.cur) + 1}º dado` : '')),
      gm() && acts(
        code ? h('small', 'muted', 'Só você vê a senha. O app responde sozinho às tentativas.') : h('small', 'muted', 'A senha não está neste aparelho: responda às tentativas abaixo.'),
        !R.open && btn('rt-btn ghost sm', 'arrow-right', 'Próxima rodada', () => updCh(ch.id, { rd: rd + 1 }), 'Libera de novo as tentativas por rodada (pelo Crime de cada um)'),
        btn('rt-btn ghost sm', 'dices', 'Nova senha', () => { const v = O.int(ch.v) + 1; setCode({ ...ch, v }, newCode(ch)); updCh(ch.id, { v, rd: 1 }); }, 'Rola outra senha e zera as tentativas')));
    const hist = h('div', 'o2-guesses', R.gs.length ? R.gs.slice().reverse().map((x) => h('div', 'o2-guess',
      h('b', null, x.who),
      h('div', 'o2-dicerow', x.g.map((v, i) => {
        const k = !seq ? 'free' : x.fixed[i] ? 'fixed' : x.cur === i ? 'cur' : 'lock';
        return h('span', 'o2-gd', bigDie(k === 'lock' ? '–' : v, sizes[i], k === 'lock' ? 'wait' : ''),
          k === 'fixed' ? h('em', 'a0', '✓ fixo') : k === 'lock' ? h('em', 'wait', '🔒 trancado') : x.a ? h('em', { class: 'a' + x.a[i], title: ARW[x.a[i]][1] }, ARW[x.a[i]][0], ' ', ARW[x.a[i]][1]) : h('em', 'wait', '…'));
      })),
      gm() && !x.a && !code && manualAnswer(ch, x))) : note('Nenhuma tentativa ainda.'));
    const lanes = chars(ch).map((c) => {
      const crime = O.skDie(cur(c).d, 'crime');
      const per = triesPerRound(crime);
      const used = R.gs.filter((x) => x.cid === c.id && x.rd === rd).length;
      const g = ((S.o2g ||= {})[ch.id + c.id] ||= sizes.map((sz) => Math.ceil(sz / 2)));
      sizes.forEach((sz, i) => { if (!(g[i] >= 1 && g[i] <= sz)) g[i] = Math.ceil(sz / 2); });
      const can = canAct(c) && !R.open && !R.broken && used < per && !(ch.max && R.used >= ch.max);
      const pick = h('div', 'o2-dicerow', g.map((v, i) => {
        if (seq && R.st.solved[i]) return h('div', 'o2-dial fixed', bigDie(R.st.vals[i], sizes[i]), h('em', 'a0', '✓ fixo'));
        if (seq && R.cur !== i) return h('div', 'o2-dial lockd', bigDie('🔒', sizes[i], 'wait'), h('em', 'wait', `${seq.indexOf(i) + 1}º`));
        return h('div', 'o2-dial',
          h('button', { class: 'rt-ib', title: 'Mais', disabled: !can, onclick: () => { g[i] = v >= sizes[i] ? 1 : v + 1; T.renderTab(); } }, '▲'),
          bigDie(v, sizes[i], 'pick'),
          h('button', { class: 'rt-ib', title: 'Menos', disabled: !can, onclick: () => { g[i] = v <= 1 ? sizes[i] : v - 1; T.renderTab(); } }, '▼'));
      }));
      // com ordem, só o dado da vez vai na tentativa (os acertados seguem fixos, os trancados vão zerados)
      const sent = () => g.map((v, i) => (!seq ? v : R.st.solved[i] ? R.st.vals[i] : R.cur === i ? v : 0));
      return lane(c, h('small', 'muted', `Crime d${crime}: ${per} tentativa${per > 1 ? 's' : ''} por rodada (${used} usada${used === 1 ? '' : 's'})`),
        canAct(c) && !R.open && !R.broken ? h('div', 'o2-lane-b', pick, acts(btn('rt-btn primary sm', 'lock', seq ? `Tentar o ${seq.indexOf(R.cur) + 1}º dado` : 'Tentar esta senha', () => {
          const gv = sent();
          logX(ch, c, 'guess', seq ? `tenta o ${seq.indexOf(R.cur) + 1}º dado: ${gv[R.cur]}` : `tenta a senha ${gv.join('-')}`, { g: gv });
        }, seq ? 'Só o dado da vez é testado: o Mestre diz se é mais alto, mais baixo ou exato' : 'O Mestre diz, dado a dado, se a senha é mais alta, mais baixa ou exata'))) : null,
        canAct(c) && !can && !R.open && !R.broken ? note('Sem tentativas nesta rodada: espere o Mestre passar a rodada.') : null);
    });
    return [lock, h('div', 'o2-lanes', lanes), h('section', 'o2-card', h('h3', null, 'Tentativas'), hist)];
  }
  function manualAnswer(ch, x) {
    const seq = lockSeq(ch);
    const a = (S.o2ma ||= {})[x.id] ||= Array.from({ length: O.int(ch.n) }, (_, i) => (!seq || x.fixed[i] || x.cur === i ? 0 : null));
    return h('div', 'o2-acts', a.map((v, i) => (seq && x.cur !== i
      ? h('span', { class: 'rt-chip', style: { opacity: '.55' } }, `${i + 1}: ${ARW[v][0]} ${x.fixed[i] ? 'fixo' : 'trancado'}`)
      : h('button', { class: 'rt-chip', title: 'Clique para trocar: mais alto, exato, mais baixo', onclick: () => { a[i] = v === 0 ? 1 : v === 1 ? -1 : 0; T.renderTab(); } }, `${i + 1}: ${ARW[v][0]} ${ARW[v][1]}`))),
      btn('rt-btn primary sm', 'check', 'Responder', () => T.log({ t: 'o2x', who: 'Mestre', text: `${x.who}: ${x.g.join('-')} → ${a.map((v) => ARW[v][1]).join(', ')}`, a: [...a], ch: { id: ch.id, v: O.int(ch.v), rd: O.int(ch.rd, 1), act: 'ans', to: x.id, cid: x.cid } })));
  }

  function boardSteps(ch) {
    const R = calcSteps(ch, recsOf(ch));
    const lanes = chars(ch).map((c) => {
      const p = R.P[c.id] || { p: 0, st: '', hist: [], held: 0 };
      const can = canAct(c) && !ch.done && p.st !== 'done';
      const last = p.hist.at(-1);
      const hist = h('div', 'o2-hits', p.hist.slice(-8).map((x) => h('span', { class: 'o2-hit ' + (x.ok ? 'ok' : 'bad') }, x.ok ? (x.v != null ? (ch.down ? '−' : '+') + x.v : '✓') : x.fall != null ? `caiu (−${x.fall} PV)` : x.dmg ? `−${x.dmg} PV` : '✗')));
      if (ch.ty === 'arromb') {
        return lane(c, p.st === 'done' ? stTag('Arrombou!', 'ok') : null,
          h('div', 'o2-lane-b', bar(p.p, ch.pa || 20, 'force'), hist),
          can && OA.escolha({ main: 1, k: 'RA', t: 'Forçar', dt: `Atletismo DT ${ch.dt || 10} · custa 1 PV`, ok: 'soma a RA (crítico: as duas maiores)', no: 'não soma nada', on: () => { hurt(c, 1); chTest(ch, c, 'try', 'atletismo', ch.dt || 10); } }), can && turn());
      }
      if (ch.ty === 'escalar') {
        const goal = ch.goal || 10;
        const wall = h('div', 'o2-wall', h('i', { style: { bottom: `${Math.min(100, (100 * p.p) / goal)}%` } }, T.portrait(c, 'sm')), h('span', 'top', 'topo'), h('span', 'pts', `${Math.min(p.p, goal)}/${goal}`));
        const dt = ch.dt || 7;
        const fall = (d) => { if (d.r && climbFall(d.r) && p.p > 0) hurt(c, p.p, 'queda'); };
        return lane(c, p.st === 'done' ? (last?.fall ? stTag('Caiu até o chão', 'bad') : stTag(ch.down ? 'No chão!' : 'No topo!', 'ok')) : last?.fall ? stTag('Caiu', 'bad') : last && !last.ok ? stTag('Não avançou', '') : null,
          h('div', 'o2-lane-b row', wall, h('div', null, hist, note(p.p ? `Se cair agora: ${p.p} de dano.` : 'No chão.'))),
          can && OA.escolha(
            { main: 1, k: 'RB', t: ch.down ? 'Descer com cautela' : 'Escalada cautelosa', dt: `Atletismo DT ${dt}`, ok: `${ch.down ? 'desce' : 'sobe'} a RB, o menor dado`, no: 'fica parado; por 3 ou mais, cai', on: () => fall(chTest(ch, c, 'cau', 'atletismo', dt)) },
            { k: 'RA', t: ch.down ? 'Descer rápido' : 'Escalada rápida', dt: `Atletismo DT ${dt + 3} (+3)`, ok: `${ch.down ? 'desce' : 'sobe'} a RA, o maior dado`, no: 'fica parado; por 3 ou mais, cai', on: () => fall(chTest(ch, c, 'rap', 'atletismo', dt + 3)) }), can && turn());
      }
      if (ch.ty === 'alcan') {
        const dt = ch.dt || 10;
        const after = (d, arr) => { if (d.r && !d.r.ok) hurt(c, arr ? d.r.ra : d.r.rb, arr ? 'forma arriscada' : 'forma segura'); };
        return lane(c, p.st === 'done' ? stTag('Alcançou!', 'ok') : null,
          h('div', 'o2-lane-b', h('div', 'o2-prog', pips(p.p, 2), h('small', 'muted', p.p === 1 ? 'preparado: falta o teste' : '')), hist),
          can && OA.escolha(
            p.p === 1 ? { main: 1, k: 'RB', t: 'Forma segura: alcançar', dt: `Acrobacia DT ${dt}`, ok: 'alcança', no: 'sofre a RB de dano e recomeça', on: () => after(chTest(ch, c, 'seg', 'acrobacia', dt)) }
              : { main: 1, k: 'RB', t: 'Forma segura: preparar', dt: `2 ações · depois, Acrobacia DT ${dt}`, ok: 'alcança', no: 'sofre a RB de dano', tip: 'Gasta esta ação se preparando. O teste vem na próxima', on: () => logX(ch, c, 'prep', 'se prepara com calma (forma segura)') },
            p.p === 0 && { k: 'RA', t: 'Forma arriscada', dt: `1 ação · Acrobacia DT ${dt + 3} (+3)`, ok: 'alcança já', no: 'sofre a RA de dano', on: () => after(chTest(ch, c, 'arr', 'acrobacia', dt + 3), true) }), can && turn());
      }
      // sustentar
      const goal = ch.goal || 3;
      return lane(c, p.st === 'done' ? stTag('Aguentou!', 'ok') : p.st === 'up' ? stTag('Segurando', 'ok') : p.st === 'drop' ? stTag('Soltou', 'bad') : null,
        h('div', 'o2-lane-b', h('div', 'o2-prog', pips(p.st === 'drop' ? 0 : p.held, goal), h('small', 'muted', `rodadas ${p.st === 'drop' ? 0 : p.held}/${goal}`)), hist),
        can && turn(
          p.st !== 'up' && btn('rt-btn primary sm', 'shield', `Erguer (Atletismo DT ${ch.dt || 10} · −1 PV)`, () => { hurt(c, 1); chTest(ch, c, 'lift', 'atletismo', ch.dt || 10); }),
          p.st === 'up' && btn('rt-btn primary sm', 'shield', `Manter (−${p.held} passo${p.held > 1 ? 's' : ''})`, () => chTest(ch, c, 'hold', 'atletismo', ch.dt || 10, { steps: -p.held }), 'Cada rodada segurando tira um passo do teste')));
    });
    return [h('div', 'o2-lanes', lanes)];
  }

  function boardBal(ch) {
    const R = calcBal(ch, recsOf(ch), (cid) => balPool(O.skDie(T.charById(cid)?.d || {}, 'acrobacia')));
    const goal = ch.goal || 3;
    const lanes = chars(ch).map((c) => {
      const p = R.P[c.id];
      const x = p.cur;
      const can = canAct(c) && !p.st && !ch.done;
      const diff = x ? x.a - x.b : 0;
      const beam = h('div', 'o2-beam' + (x && !x.ok && !x.done ? ' fall' : x?.fell ? ' down' : ''),
        h('div', { class: 'o2-beam-bar', style: { transform: `rotate(${O.clamp(diff * 4, -28, 28)}deg)` } },
          x ? bigDie(x.a, 10, 'l') : bigDie('?', 10, 'l wait'), h('span', 'o2-beam-mid', T.portrait(c, 'sm')), x ? bigDie(x.b, 10, 'r') : bigDie('?', 10, 'r wait')),
        h('div', 'o2-beam-foot'));
      const adds = x?.adds?.length ? h('small', 'muted', x.adds.map((a) => `+${a.v} no ${a.side === 'a' ? 'esquerdo' : 'direito'}`).join(' · ')) : null;
      const pending = x && !x.done;
      return lane(c, p.st === 'done' ? stTag('Atravessou!', 'ok') : p.st === 'caiu' ? stTag('Caiu', 'bad') : pending ? stTag(`Caindo (diferença ${Math.abs(diff)})`, 'bad') : x?.ok ? stTag('Equilibrado', 'ok') : null,
        h('div', 'o2-lane-b row', beam, h('div', null, h('div', 'o2-prog', pips(p.ok, goal), h('small', 'muted', `passos ${p.ok}/${goal}`)), h('div', 'o2-prog', pips(p.pool - p.spent, p.pool, 'd4'), h('small', 'muted', `dados de equilíbrio (d4): ${p.pool - p.spent}`)), adds)),
        can && !pending && acts(btn('rt-btn primary sm', 'dices', 'Dar um passo (2d10)', () => {
          const a = O.die(10), b = O.die(10);
          logX(ch, c, 'bal', `rola ${a} e ${b}${Math.abs(a - b) <= 1 ? ': se equilibra' : ': começa a cair'}`, { a, b, dice: [{ s: 10, v: a }, { s: 10, v: b }] });
        })),
        can && pending && acts(
          p.spent < p.pool && btn('rt-btn primary sm', 'plus', 'Somar d4 no esquerdo', () => { const v = O.die(4); logX(ch, c, 'bd', `gasta um dado de equilíbrio: +${v} no esquerdo`, { v, dice: [{ s: 4, v }] }, { side: 'a' }); }),
          p.spent < p.pool && btn('rt-btn primary sm', 'plus', 'Somar d4 no direito', () => { const v = O.die(4); logX(ch, c, 'bd', `gasta um dado de equilíbrio: +${v} no direito`, { v, dice: [{ s: 4, v }] }, { side: 'b' }); }),
          btn('rt-btn ghost sm', 'x', 'Cair', () => logX(ch, c, 'fall', 'perde o equilíbrio e cai'))));
    });
    return [h('div', 'o2-lanes', lanes)];
  }

  function boardPers(ch) {
    const vei = !!ch.vei;
    const poolOf = (cid) => (vei ? 0 : (() => { const d = T.charById(cid)?.d; return Math.max(0, foPool(O.skDie(d || {}, 'vigor')) - (d?.conds.includes('exausto') ? 9 : d?.conds.includes('fatigado') ? 2 : 0)); })());
    const R = calcPers(ch, recsOf(ch), poolOf);
    const hunt = ch.role === 'cac';
    const goal = R.goal;
    const rd = O.int(ch.rd, 1) || 1;
    const rounds = R.th.length - 1;
    const mark = R.need(rd);
    const sk = ch.sk || 'atletismo';
    const dt = ch.dt || 10;
    const pct = (v) => `${Math.min(100, (100 * v) / goal)}%`;
    const list = chars(ch);
    const waits = (c) => { const p = R.P[c.id]; return isVig(c) && !ch.done && !p.st && !p.acted[rd] && !!p.wait[rd]; };
    const lostTxt = hunt ? 'perde a presa de vista' : 'é alcançado';
    const track = h('div', 'o2-track',
      h('div', 'o2-track-h', h('b', null, `Rodada ${Math.min(rd, rounds)} de ${rounds}`), mark ? h('span', 'muted', `no fim desta rodada, quem tiver menos de ${mark} PA ${lostTxt}`) : h('span', 'muted', 'nesta rodada não há meta'), R.red ? stTag(`Atrapalhados: metas −${R.red}`, 'ok') : null),
      h('div', { class: 'o2-road', style: { '--n': String(Math.max(1, list.length)) } },
        mark ? h('div', { class: 'o2-water', style: { width: pct(mark) } }, h('span', null, `${mark}`)) : null,
        [...new Set(R.th.slice(1).map((v) => v - R.red))].filter((v) => v > 0 && v !== mark && v < goal).map((v) => h('i', { class: 'o2-tick', style: { left: pct(v) } })),
        h('div', 'o2-flag', ic('crown'), goal - R.red),
        list.map((c, i) => { const p = R.P[c.id]; return h('div', { class: 'o2-runner' + (p.st ? ' ' + p.st : ''), style: { left: pct(p.pa), top: `${12 + i * 36}px` }, title: `${c.d.name}: ${p.pa} PA` }, T.portrait(c, 'sm'), h('b', null, p.pa)); })),
      gm() && acts(
        !ch.done && btn('rt-btn primary', 'arrow-right', `Fim da rodada ${rd}`, () => nextRound(list.filter((c) => waits(c)), () => {
          const swept = [];
          const dm = {};
          if (ch.dano !== false && !hunt) for (const c of list) {
            const p = R.P[c.id];
            if (p.st === 'salvo') continue;
            if (p.st === 'pego' || p.pa < mark) { swept.push(c); dm[c.id] = O.die(6); }
          }
          logX(ch, null, 'end', `fim da rodada ${rd}${swept.length ? ': ' + swept.map((c) => `${c.d.name} sofre ${dm[c.id]}`).join(', ') : ''}`, { dm });
          for (const c of swept) hurt(c, dm[c.id]);
          updCh(ch.id, rd >= rounds ? { done: true } : { rd: rd + 1 });
        }), ch.dano !== false && !hunt ? 'Quem estiver atrás da meta é alcançado. Quem já foi alcançado sofre d6 por rodada até o fim' : 'Quem estiver atrás da meta fica para trás')));
    const ACT = { adv: 'avançar', cut: 'cortar caminho', sab: 'sabotar', atr: 'atrapalhar', fol: 'recuperar fôlego', fix: 'recuperar o veículo', out: 'outra ação', car: 'carregado' };
    const lanes = list.map((c) => {
      const p = R.P[c.id];
      const d0 = cur(c).d;
      const o = ((S.o2po ||= {})[ch.id + c.id] ||= { ef: false, fo: 0, car: '', to: '', ask: 'atletismo' });
      const can = canAct(c) && !p.st && !ch.done && !p.acted[rd];
      const left = Math.max(0, p.fo - p.foUsed);
      const alive = list.filter((x) => x.id !== c.id && !R.P[x.id].st && !R.P[x.id].acted[rd]);
      const others = alive.filter((x) => R.P[x.id].pa <= p.pa);
      if (!others.some((x) => x.id === o.car)) o.car = '';
      if (!alive.some((x) => x.id === o.to)) o.to = '';
      const base = O.int(ch.esc) + (p.sab[rd] ? -2 : 0) + (p.bad && rd >= p.bad ? -2 : 0);
      const run = (act, key, d, steps, more = {}, after) => {
        const fo = Math.min(o.fo, left);
        const ups = act !== 'atr' && o.ef;
        const car = act === 'atr' ? '' : o.car;
        if (ups && !vei) { let n = 0; for (let i = 0; i <= p.ef; i++) n += O.die(4); hurt(c, n, 'esforço extra'); }
        chTest(ch, c, act, key, d, { label: `${ch.nm}: ${ACT[act]}`, steps: base + steps + (ups ? 1 : 0) - (car ? 1 : 0), dice: Array(fo).fill(6), chMore: { ef: ups ? 1 : 0, fo, car, ...more }, after });
        Object.assign(o, { ef: false, fo: 0, car: '' });
      };
      const sab = () => {
        if (!o.to) return api.toast('Escolha quem você sabota');
        const v = T.charById(o.to).d;
        const k = O.skDie(v, 'acrobacia') > O.skDie(v, 'luta') ? 'acrobacia' : 'luta';
        const me1 = O.rollTest({ at: O.atDie(d0, 'fis'), sk: O.skDie(d0, 'luta'), steps: O.condSteps(O.condsOf(d0), { key: 'luta' }).n, dt: 0 });
        const him = O.rollTest({ at: O.atDie(v, 'fis'), sk: O.skDie(v, k), steps: O.condSteps(O.condsOf(v), { key: k }).n, dt: 0 });
        const win = me1.total > him.total || (me1.total === him.total && me1.ra > him.ra);
        run('sab', sk, dt, -1, { to: o.to, win: win ? 1 : 0 }, (d) => { d.notes = [...(d.notes || []), `Luta ${me1.total} contra ${O.skillName(k)} ${him.total} de ${v.name}: ${win ? 'dois passos a menos para a vítima nesta rodada' : 'não atrapalhou'}`]; });
      };
      const atr = () => {
        const op = O.rollTest({ at: ch.oa || 8, sk: ch.os || 6, dt: 0 });
        run('atr', o.ask, op.total, 0, {}, (d) => { d.notes = [...(d.notes || []), `Adversário: ${op.total}`, d.r.ok ? `metas baixam ${d.r.rb}` : 'não atrapalhou']; });
      };
      const chk = (k, l, t) => h('label', { class: 'rt-check', title: t }, h('input', { type: 'checkbox', checked: o[k], onchange: (e) => (o[k] = e.target.checked) }), l);
      const pick = (k, l, first, opts) => h('label', 'rt-f inline', h('span', null, l), h('select', { class: 'rt-sel', onchange: (e) => (o[k] = e.target.value) }, first ? h('option', { value: '' }, first) : null, opts.map(([v, n]) => h('option', { value: v, selected: o[k] === v }, n))));
      const names = (l) => l.map((x) => [x.id, x.d.name || 'Sem nome']);
      return markVig(lane(c, p.st === 'salvo' ? stTag(hunt ? 'Alcançou!' : 'Escapou!', 'ok') : p.st === 'pego' ? stTag(hunt ? `Ficou para trás na rodada ${p.at}` : `Alcançado na rodada ${p.at}`, 'bad') : p.acted[rd] ? stTag(`Já agiu: ${ACT[p.acted[rd]]}`, '') : p.sab[rd] ? stTag('Sabotado: −2 passos', 'bad') : waits(c) ? stTag('Aguardando para agir', '') : null,
        h('div', 'o2-lane-b', bar(p.pa, goal - R.red, 'run'), h('div', 'o2-prog', vei ? null : pips(left, p.fo, 'd6'), h('small', 'muted', [vei ? '' : `fôlego: ${left}d6`, p.ef ? `esforço extra usado ${p.ef}×` : '', p.dmg ? `dano sofrido ${p.dmg}` : '', p.bad ? 'veículo ruim: −2 passos' : ''].filter(Boolean).join(' · ')))),
        can && h('div', 'o2-opts',
          chk('ef', vei ? 'Esforço extra (risco de estragar)' : `Esforço extra (−${p.ef + 1}d4 PV)`, vei ? '+1 passo; se um dado for 1 ou 2, dois passos a menos a partir da próxima rodada até recuperar o veículo' : `+1 passo, mas perde ${p.ef + 1}d4 PV`),
          left > 0 && h('label', 'rt-f inline', h('span', null, 'Fôlego'), h('select', { class: 'rt-sel', onchange: (e) => (o.fo = +e.target.value) }, [0, 1, 2].filter((n) => n <= left).map((n) => h('option', { value: n, selected: o.fo === n }, n ? `+${n}d6` : 'nenhum')))),
          others.length ? pick('car', 'Carregar', 'ninguém', names(others)) : null),
        can && OA.escolha(
          { main: 1, k: 'RA', t: 'Avançar', dt: `${O.skillName(sk)} DT ${dt}`, ok: 'avança a RA', no: 'avança só a RB', on: () => run('adv', sk, dt, 0) },
          ch.corta !== false && { k: '2×', t: 'Cortar caminho', dt: `${O.skillName(sk)} DT ${dt} · −2 passos`, ok: 'avança a RA + a segunda maior', no: 'avança só a RB', on: () => run('cut', sk, dt, -2) }),
        can && turn(
          !vei && p.foUsed > 0 && btn('rt-btn ghost sm', 'heart', 'Recuperar fôlego', () => logX(ch, c, 'fol', 'recupera dois dados de fôlego'), 'Usa a rodada para recuperar 2d6 de fôlego'),
          p.bad && btn('rt-btn ghost sm', 'rotate-ccw', 'Recuperar o veículo', () => logX(ch, c, 'fix', 'conserta o veículo (ou deixa a montaria descansar)')),
          isVig(c) && !waits(c) && waitBtn(ch, c, 'Aguardar os outros')),
        can && (!R.atr || (!hunt && alive.length)) ? h('details', 'o2-more', h('summary', null, 'Atrapalhar', !hunt && alive.length ? ' ou sabotar' : ''),
          !R.atr ? h('div', 'o2-acts', pick('ask', 'Com', '', [['atletismo', 'Atletismo'], ['pontaria', 'Pontaria'], ['enganacao', 'Enganação'], ['intimidar', 'Intimidar']]), btn('rt-btn ghost sm', 'brick-wall', 'Atrapalhar os adversários (metas −RB)', atr, 'Oposto a Acrobacia ou Atletismo do adversário. Venceu: as metas desta rodada e das próximas baixam a sua RB (rolagem baixa). Só dá certo uma vez na cena')) : null,
          !hunt && alive.length ? h('div', 'o2-acts', pick('to', 'Vítima', 'escolha…', names(alive)), btn('rt-btn ghost sm danger', 'x', 'Sabotar outra presa', sab, 'Avança com um passo a menos e testa Luta contra a vítima. Venceu: ela tem dois passos a menos nesta rodada')) : null) : null), waits(c) ? 'wait' : '');
    });
    return [track, h('div', 'o2-lanes', lanes)];
  }

  // ------------------------------------------------ criar um desafio
  const DEF = { furt: { n: 2, d: 6, goal: 3 }, tranca: { n: 3, d: 6, max: 6, ds: [6, 6, 6], ord: false, os: [0, 1, 2] }, arromb: { dt: 10, pa: 20 }, escalar: { dt: 7, goal: 10, down: false }, equil: { goal: 3 }, alcan: { dt: 10 }, sust: { dt: 10, goal: 3 }, pers: { marks: '0, 5, 15, 25', dt: 10, sk: 'atletismo', role: 'pre', vei: false, dano: true, corta: true, esc: 0, oa: 8, os: 6 }, ...extra.DEF };
  function start({ ty, n = '', cids, p }, th) {
    let ch = { id: O.rid(8), ty, nm: (n.trim() || TYPE_BY[ty].n).slice(0, 60), cids: cids.slice(0, 12), v: 0, rd: 1, on: true, done: false, ts: Date.now(), ...p };
    if (th) { ch.th = th; ch.esc = O.int(ch.esc); delete ch.marks; }
    ch = extra.prepare(ch);
    if (!ch) return null;
    if (ch.ty === 'tranca') setCode(ch, newCode(ch));
    putList([...chList(), ch]);
    S.o2chCur = ch.id;
    S.o2chNew = false;
    S.o2cf = null;
    api.send?.({ t: 'goto', tab: 'desafio' });
    return ch;
  }
  // desafio já montado (missão pronta), com todos os jogadores. O mesmo desafio ainda aberto só é mostrado de novo
  hooks.abrirDesafio = ({ ty, n, p }) => {
    if (!gm() || !TYPE_BY[ty]) return;
    const old = chList().find((x) => x.ty === ty && x.nm === n && !x.done);
    if (old) {
      if (!old.on) updCh(old.id, { on: true });
      Object.assign(S, { o2chCur: old.id, o2chNew: false });
      api.send?.({ t: 'goto', tab: 'desafio' });
      return T.go('desafio');
    }
    const cids = invPcs().map((c) => c.id);
    if (!cids.length) return api.toast('Nenhum jogador escolheu personagem ainda');
    const pp = { ...JSON.parse(JSON.stringify(DEF[ty])), ...p };
    if (ty === 'tranca' && pp.ds?.length !== pp.n) { pp.ds = Array(pp.n).fill(pp.d || 6); pp.os = pp.ds.map((_, i) => i); }
    if (start({ ty, n, cids, p: pp }, ty === 'pers' ? parseMarks(pp.marks) : null)) T.go('desafio');
  };
  // as opções de cada tipo de desafio (o formulário daqui e o bloco "Desafio" da aba Missão)
  function desafioFields(f) {
    const num = (k, label, lo, hi, title) => h('label', 'rt-f', h('span', null, label), T.stepper(f.p[k], (v) => { f.p[k] = O.clamp(v, lo, hi); T.renderTab(); }, title));
    const dsel = (k, label, opts) => h('label', 'rt-f', h('span', null, label), h('select', { class: 'rt-sel', onchange: (e) => (f.p[k] = +e.target.value) }, opts.map((v) => h('option', { value: v, selected: f.p[k] === v }, 'd' + v))));
    const dtSel = (k, label, opts = O.DTS) => h('label', 'rt-f', h('span', null, label), h('select', { class: 'rt-sel', onchange: (e) => (f.p[k] = +e.target.value) }, opts.map(([v, l]) => h('option', { value: v, selected: f.p[k] === v }, `${l} (${v})`))));
    const pick = (k, label, opts, on) => h('label', 'rt-f', h('span', null, label), h('select', { class: 'rt-sel', onchange: (e) => { f.p[k] = e.target.value; on?.(); T.renderTab(); } }, opts.map(([v, l]) => h('option', { value: v, selected: String(f.p[k]) === String(v) }, l))));
    const chk = (k, label) => h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!f.p[k], onchange: (e) => { f.p[k] = e.target.checked; T.renderTab(); } }), label);
    return extra.DEF[f.ty] ? extra.form(f, { num, dsel, dtSel }) : {
      furt: [num('n', 'Dados de atenção do Mestre', 1, 6), dsel('d', 'Tamanho do dado', [4, 6, 8, 10, 12]), num('goal', 'Avanços para passar', 1, 8)],
      tranca: [num('n', 'Dados da senha', 2, 5), num('max', 'Tentativas até quebrar (0 = sem limite)', 0, 30)],
      arromb: [dtSel('dt', 'DT do objeto'), num('pa', 'Meta de pontos', 4, 100)],
      escalar: [dtSel('dt', 'DT da superfície'), num('goal', 'Pontos até o topo', 4, 60), chk('down', 'Descer em vez de subir')],
      equil: [num('goal', 'Passos da travessia', 1, 8)],
      alcan: [dtSel('dt', 'DT do ambiente')],
      sust: [dtSel('dt', 'DT do objeto'), num('goal', 'Rodadas que precisa aguentar', 1, 10)],
      pers: [
        pick('role', 'Os personagens são', [['pre', 'A presa (fogem)'], ['cac', 'Os caçadores (perseguem)']]),
        pick('sk', 'Como se movem', [['atletismo', 'A pé (Atletismo)'], ['acrobacia', 'Skate, patins (Acrobacia)'], ...(setOf() === 'vig' ? [['animais', 'Montados (Animais)']] : [['maquinas', 'Dirigindo (Máquinas)']])], () => { f.p.vei = ['maquinas', 'animais'].includes(f.p.sk); }),
        dtSel('dt', 'Terreno', [[7, 'Propício'], [10, 'Comum'], [13, 'Adverso'], [16, 'Muito adverso']]),
        h('label', 'rt-f', h('span', null, 'Meta de PA no fim de cada rodada'), h('input', { class: 'rt-in', value: f.p.marks, maxLength: 60, title: 'Uma por rodada, separadas por vírgula. A última é a distância para terminar', oninput: (e) => (f.p.marks = e.target.value) })),
        pick('esc', 'Velocidade', [[0, 'Igual à dos adversários'], [2, 'Bem mais rápidos (+2 passos)'], [-2, 'Bem mais lentos (−2 passos)']]),
        dsel('oa', 'Físico do adversário', O.STEPS), dsel('os', 'Acrobacia ou Atletismo dele', O.STEPS),
        chk('corta', 'Dá para cortar caminho'), f.p.role === 'pre' ? chk('dano', 'Quem fica para trás sofre d6 por rodada') : null],
    }[f.ty];
  }
  hooks.desafioTipos = TYPES;
  hooks.desafioCampos = (f) => { f.p = { ...JSON.parse(JSON.stringify(DEF[f.ty])), ...f.p }; return desafioFields(f); };
  function newForm() {
    const defOf = (t) => JSON.parse(JSON.stringify(DEF[t]));
    const f = (S.o2cf ||= { ty: 'esc', n: '', cids: null, p: defOf('esc') });
    const pcs = T.chars().filter((c) => !T.isGmUid(c.uid));
    const npcs = T.chars().filter((c) => T.isGmUid(c.uid));
    if (!f.cids) f.cids = pcs.filter((c) => c.d.on).map((c) => c.id);
    const P = desafioFields(f);
    // fechadura: o tamanho de cada dado e, se quiser, a ordem em que eles têm que ser abertos
    const lockForm = () => {
      const p = f.p;
      const n = O.int(p.n, 3);
      if (!Array.isArray(p.ds) || p.ds.length !== n) p.ds = Array.from({ length: n }, (_, i) => (LOCK_DICE.includes(p.ds?.[i]) ? p.ds[i] : p.d || 6));
      if (!lockSeq({ ord: true, n, os: p.os })?.every((v, i) => v === p.os?.[i])) p.os = Array.from({ length: n }, (_, i) => i);
      const setPos = (pin, k) => { const j = p.os.indexOf(pin); [p.os[j], p.os[k]] = [p.os[k], p.os[j]]; T.renderTab(); };
      return h('div', 'o2-lkform',
        h('div', 'o2-lkrow', p.ds.map((sz, i) => h('div', 'o2-lkcol',
          h('b', null, `Dado ${i + 1}`),
          h('select', { class: 'rt-sel', title: 'Tamanho deste dado da senha', onchange: (e) => { p.ds[i] = +e.target.value; p.d = p.ds[0]; } }, LOCK_DICE.map((v) => h('option', { value: v, selected: sz === v }, 'd' + v))),
          p.ord ? h('select', { class: 'rt-sel', title: 'Em que ordem este dado precisa ser aberto', onchange: (e) => setPos(i, +e.target.value) }, p.os.map((_, k) => h('option', { value: k, selected: p.os.indexOf(i) === k }, `${k + 1}º`))) : null))),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!p.ord, onchange: (e) => { p.ord = e.target.checked; T.renderTab(); } }), 'Exigir uma ordem para abrir os dados'),
        p.ord ? h('small', 'muted', 'Só o dado da vez é testado (mais alto, mais baixo ou exato). Acertou, ele fica fixo e o próximo destranca. Os outros ficam trancados.') : h('small', 'muted', 'Sem ordem, cada tentativa testa todos os dados ao mesmo tempo.'));
    };
    const who = (c) => h('label', 'rt-check', h('input', { type: 'checkbox', checked: f.cids.includes(c.id), onchange: (e) => { f.cids = e.target.checked ? [...f.cids, c.id] : f.cids.filter((x) => x !== c.id); } }), c.d.name || 'Sem nome', h('small', 'muted', ' ' + (T.isGmUid(c.uid) ? 'NPC' : T.userName(c.uid))));
    return h('section', 'o2-card o2-newch', h('h3', null, 'Novo desafio'),
      h('div', 'o2-types', TYPES.map((t) => h('button', { class: 'o2-type' + (f.ty === t.id ? ' on' : ''), onclick: () => { f.ty = t.id; f.p = defOf(t.id); T.renderTab(); } }, ic(t.ic), h('b', null, t.n)))),
      h('p', 'muted', TYPE_BY[f.ty].x),
      h('div', 'o2-grid3', h('label', 'rt-f', h('span', null, 'Nome (aparece para todos)'), h('input', { class: 'rt-in', value: f.n, placeholder: TYPE_BY[f.ty].n, maxLength: 60, oninput: (e) => (f.n = e.target.value) })), ...P),
      f.ty === 'tranca' ? lockForm() : null,
      h('div', 'rt-fld', h('label', null, 'Quem participa'), h('div', 'o2-who', pcs.map(who), npcs.map(who), !pcs.length && !npcs.length ? note('Ninguém tem ficha ainda.') : null)),
      h('div', 'rt-row', btn('rt-btn primary', 'play', 'Começar e mostrar para todos', () => {
        if (!f.cids.length) return api.toast('Escolha quem participa');
        const th = f.ty === 'pers' ? parseMarks(f.p.marks) : null;
        if (f.ty === 'pers' && !th) return api.toast('Escreva pelo menos duas metas, como 0, 5, 15, 25');
        if (start(f, th)) setTimeout(() => T.renderTab(), 40);
      }), chList().length ? btn('rt-btn ghost', 'x', 'Cancelar', () => { S.o2chNew = false; T.renderTab(); }) : null));
  }

  hooks.renderDesafio = (body) => {
    const all = chList();
    const vis = gm() ? all : all.filter((x) => x.on);
    const ch = vis.find((x) => x.id === S.o2chCur) || vis.filter((x) => !x.done).at(-1) || vis.at(-1) || null;
    const pills = h('div', 'o2-chpills', vis.map((x) => h('button', { class: 'o2-chpill' + (x === ch ? ' on' : '') + (x.done ? ' done' : '') + (!x.on ? ' hid' : ''), onclick: () => { S.o2chCur = x.id; S.o2chNew = false; T.renderTab(); } }, ic(TYPE_BY[x.ty].ic), x.nm)),
      gm() && btn('rt-btn ghost sm', 'plus', 'Novo desafio', () => { S.o2chNew = true; T.renderTab(); }));
    if (gm() && (S.o2chNew || !all.length)) return fill(body, h('div', 'o2-desafio', pills, newForm()));
    if (!ch) return fill(body, h('div', 'o2-desafio', pills, h('div', 'o2-empty', h('div', 'o2-seal', ic('dices', 'md')), h('b', null, 'Nenhum desafio agora.'), h('span', null, 'Quando o Mestre abrir uma furtividade, uma fechadura ou uma perseguição, os dados aparecem aqui.'))));
    const t = TYPE_BY[ch.ty];
    const head = h('div', 'o2-chhead',
      h('div', 'o2-seal sm', ic(t.ic)),
      h('div', 'o2-chtitle', h('b', null, ch.nm), h('small', null, [ch.nm !== t.n && t.n, ch.done && 'encerrado'].filter(Boolean).join(' · '))),
      V.button(),
      gm() && acts(
        btn('rt-btn ghost sm', ch.on ? 'eye' : 'eye-off', ch.on ? 'Visível' : 'Escondido', () => updCh(ch.id, { on: !ch.on }), 'Mostrar ou esconder dos jogadores'),
        btn('rt-btn ghost sm', 'screen-share', 'Chamar todos', () => { if (!ch.on) updCh(ch.id, { on: true }); api.send?.({ t: 'goto', tab: 'desafio' }); api.toast('Os jogadores foram levados para os desafios'); }),
        btn('rt-btn ghost sm', 'rotate-ccw', 'Recomeçar', () => { const v = O.int(ch.v) + 1; if (ch.ty === 'tranca') setCode({ ...ch, v }, newCode(ch)); updCh(ch.id, { v, rd: 1, done: false }); }, 'Zera o desafio (as rolagens ficam no registro)'),
        btn('rt-btn ghost sm', 'check', ch.done ? 'Reabrir' : 'Encerrar', () => updCh(ch.id, { done: !ch.done })),
        btn('rt-btn ghost sm danger', 'x', 'Apagar', async () => { if (!(await window.askConfirm(`Apagar o desafio "${ch.nm}"?`, { ok: 'Apagar', danger: true }))) return; putList(chList().filter((x) => x.id !== ch.id)); S.o2chCur = ''; setTimeout(() => T.renderTab(), 40); })));
    const parts = extra.BOARDS[ch.ty] ? extra.BOARDS[ch.ty](ch) : ch.ty === 'furt' ? boardFurt(ch) : ch.ty === 'tranca' ? boardLock(ch) : ch.ty === 'equil' ? boardBal(ch) : ch.ty === 'pers' ? boardPers(ch) : boardSteps(ch);
    const root = h('div', 'o2-desafio o2-ch-' + ch.ty, pills, head, h('p', 'o2-chrule', t.x, VIG_RULE[ch.ty] || '', ch.ty === 'furt' ? ' Pular o teste: fica parado, sem risco e sem avançar. Chamar atenção: o Mestre rola um dado a menos, mas quem chamou é notado. Adicionar um dado: gaste 1 PD.' : ''), ...parts);
    OA.aplicar(root, ch, chars(ch));
    V.desafio(root, ch);
    fill(body, root);
  };

  // ------------------------------------------------ investigação: pontos de interesse
  const inv = () => T.state().o2inv || { k: '', title: '' };
  const pois = () => T.recs('rpgd').filter((e) => !e.del && e.t === 'o2poi').sort((a, b) => (parseInt(a.num, 10) || 0) - (parseInt(b.num, 10) || 0) || String(a.num || '').length - String(b.num || '').length || (a.ts || 0) - (b.ts || 0));
  // examinar rendeu algo novo? Cuida do PD perdido ou recuperado, também quando um poder troca um dado depois
  // (rec: a rolagem já registrada; was: o que valia antes da troca)
  hooks.exaResult = (c, d, others, was = null) => {
    const poi = pois().find((p) => p.id === d.i.poi);
    if (!poi) return;
    const R = calcFound(pois(), others);
    const got = rowsFor(poi, d.i.sk, d.r.total).some((k) => !R.all.has(k) && !R.found[c.id]?.has(k) && !R.got[c.id]?.has(k));
    const d0 = cur(c).d;
    const gain = P.hasPw(d0, 'descoberta') ? 1 + P.curaMais(d0) : 0;
    const eff = (x) => (x == null ? 0 : x ? gain : -1);
    d.i.novo = got;
    const diff = eff(got) - eff(was);
    if (!diff) return;
    T.putChar(c, { ...d0, pd: O.clamp(d0.pd + diff, 0, d0.pdMax) });
    T.note(`${d0.name || 'Alguém'} ${got ? 'examina e descobre algo novo' : 'examina e não acha nada novo'}: ${diff > 0 ? 'recupera' : 'perde'} ${Math.abs(diff)} PD.`, 'sys');
  };
  hooks.iRecs = () => iRecs();
  // quem joga: o personagem marcado de cada jogador (ou o primeiro dele)
  const invPcs = () => {
    const by = new Map();
    for (const c of T.chars()) if (!T.isGmUid(c.uid) && (!by.has(c.uid) || (c.d.on && !by.get(c.uid).d.on))) by.set(c.uid, c);
    return [...by.values()];
  };
  const roundNow = (recs = iRecs()) => invRound(recs, inv(), invPcs().map((c) => ({ id: c.id, vig: c.d.perfil === 'vigilante' })));
  // pontos de interesse por local (gp): só aparece o grupo aberto na cena; ponto sem grupo aparece sempre
  // o Mestre pode preparar um local só na tela dele (S.o2prep), sem mudar o que está aberto para os jogadores
  const off = () => !!inv().off;
  const prep = () => (gm() && S.o2prep?.cp === S.cp ? S.o2prep : null);
  const viewGp = () => (prep() ? prep().gp : inv().gp || '');
  const inGp = (p) => !viewGp() || !p.gp || p.gp === viewGp();
  const visPois = () => pois().filter((p) => inGp(p) && (gm() || (!p.hid && !off())));
  const groups = () => [...new Set(pois().map((p) => p.gp).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }));
  // abre um grupo de pontos já pronto (missão pronta). Reabrir o mesmo não zera a rodada
  hooks.abrirInvest = ({ gp, title = '', amb = '' }) => {
    if (!gm()) return;
    S.o2prep = null;
    if (!title) { // aberto pelo seletor: o título e o ambiente vêm do roteiro da missão, se houver
      const b = T.recs('rpgd').filter((e) => !e.del && e.t === 'rot').flatMap((e) => e.bl || []).find((x) => x.t === 'inv' && x.gp === gp);
      title = b?.h || gp;
      amb ||= b?.amb || '';
    }
    if (inv().gp === gp && inv().k) { if (off()) T.putState({ o2inv: { ...inv(), off: 0 } }); }
    else {
      T.putState({ o2inv: { k: O.rid(6), title: String(title).slice(0, 80), amb, gp, rd: 1, rel: 0 } });
      // so: só aparece quando o Mestre mostrar (algo que precisa ser achado antes)
      for (const p of T.recs('rpgd')) if (!p.del && (p.t === 'o2poi' || p.t === 'o2ent') && p.gp === gp && p.hid && !p.so && !p.pin) api.put({ ...p, hid: false });
    }
    api.send?.({ t: 'goto', tab: 'invest' });
    T.go('invest');
  };
  const iRecs = () => T.recs('rpgr').filter((r) => !r.del && r.d?.i);
  // encerrada, a aba continua para o jogador que tem pistas, só com elas
  const temPista = () => { const c = T.myChar(); const F = calcFound(pois(), iRecs()); return F.all.size > 0 || !!(c && F.found[c.id]?.size); };
  hooks.investVisible = () => gm() || visPois().length > 0 || (off() && temPista());
  hooks.investGrupos = groups;
  hooks.sobrecargas = O.OVERLOAD;
  hooks.prepararInvest = (gp) => { S.o2prep = { cp: S.cp, gp }; S.o2pf = null; T.go('invest'); };
  const encerrar = () => {
    S.o2prep = S.o2pf = S.o2iSel = null;
    T.putState({ o2inv: { ...inv(), off: 1 } });
    T.note('A investigação foi encerrada.', 'sys');
    api.send?.({ t: 'goto', fim: 'invest' });
    api.toast('Investigação encerrada: o quadro fechou para os jogadores');
    T.renderTab();
  };
  const myC = () => T.myChar();
  const iLog = (c, poi, act, text, more = {}) => T.log({ t: 'o2i', who: c ? c.d.name || 'Sem nome' : 'Mestre', text, i: { poi: poi?.id || '', act, cid: c?.id || '', k: inv().k || '', rd: O.int(inv().rd, 1) || 1, ...(c ? { m: 1 } : {}), ...more } });
  const iTest = (c, key, dt, i, label) => {
    const d0 = cur(c).d;
    const at = O.skillAt(key);
    const inf = T.infos().find((x) => x.char?.id === c.id);
    const d = test({ label, sub: `${O.AT_BY[at].n} d${O.atDie(d0, at)} + ${O.skillName(key)} d${O.skDie(d0, key)}`, at: O.atDie(d0, at), sk: O.skDie(d0, key), inf, c: cur(c), dt, key, exa: i.act === 'exa' });
    d.i = { cid: c.id, k: inv().k || '', rd: O.int(inv().rd, 1) || 1, m: 1, ...i };
    if (i.act === 'exa') hooks.exaResult(cur(c), d, iRecs());
    T.log(d);
    return d;
  };
  const shareSkill = () => 'inspecionar';

  const clone = (l) => JSON.parse(JSON.stringify(l || []));
  function poiForm() {
    const f = S.o2pf;
    const rows = O.skillRows(setOf());
    const draw = () => T.renderTab();
    f.gp ??= f.id ? api.get(f.id)?.gp || '' : viewGp();
    const salvar = () => {
    if (!f.title.trim()) return api.toast('Dê um nome');
    if (f.pin && !f.imgs.length) return api.toast('Escolha a imagem');
    const old = f.id ? api.get(f.id) : null;
    const rec = { k: 'rpgd', id: f.id || 'rpgd:' + O.rid(10), cp: S.cp, t: 'o2poi', title: f.title.trim().slice(0, 60), text: '', num: String(f.num || '').slice(0, 6), x: String(f.x || '').slice(0, 600), gx: String(f.gx || '').slice(0, 3000), hid: !!f.hid, ...(f.gp.trim() ? { gp: f.gp.trim() } : {}), ...(old?.so ? { so: 1 } : {}), ...cleanPoi(f), ts: old?.ts || Date.now() };
    if (JSON.stringify(rec).length > 11500) return api.toast('Texto demais para um ponto só: divida em dois');
    api.put(rec);
    S.o2pf = null;
    setTimeout(() => T.renderTab(), 40);
  };
    const fim = () => h('div', 'rt-row', btn('rt-btn primary', 'check', 'Salvar', salvar), btn('rt-btn ghost', 'x', 'Fechar sem salvar', () => { S.o2pf = null; draw(); }));
    return h('section', 'o2-card o2-poif', h('h3', null, f.pin ? 'Imagem no quadro' : f.id ? 'Editar ponto de interesse' : 'Novo ponto de interesse'), fim(),
      h('div', 'o2-grid3',
        f.pin ? null : h('label', 'rt-f', h('span', null, 'Número no mapa'), h('input', { class: 'rt-in', value: f.num, maxLength: 6, oninput: (e) => (f.num = e.target.value) })),
        h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: f.title, placeholder: f.pin ? 'Ex.: Foto da praça' : 'Ex.: Potes de argila', maxLength: 60, oninput: (e) => (f.title = e.target.value) })),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: f.hid, onchange: (e) => (f.hid = e.target.checked) }), 'Escondido dos jogadores'),
        h('label', 'rt-f', h('span', null, 'Local (vazio: aparece em todos)'), h('input', { class: 'rt-in', value: f.gp, maxLength: 60, list: 'o2-gps', placeholder: 'Ex.: Farol', oninput: (e) => (f.gp = e.target.value) })), h('datalist', { id: 'o2-gps' }, groups().map((g) => h('option', { value: g })))),
      QD.imgsForm(f, draw),
      f.pin ? null : h('label', 'rt-f', h('span', null, 'Descrição básica (o que todos veem)'), h('textarea', { class: 'rt-in', rows: 2, maxLength: 600, oninput: (e) => (f.x = e.target.value) }, f.x)),
      f.pin ? null : h('div', 'rt-fld', h('label', null, 'Quadro de informações: perícia, DT (só você vê) e o que se descobre'),
        f.rows.map((r, i) => h('div', 'o2-poirow',
          h('select', { class: 'rt-sel', onchange: (e) => (r.sk = e.target.value) }, rows.map((x) => h('option', { value: x.key, selected: r.sk === x.key }, x.n))),
          h('input', { class: 'rt-in sm', type: 'number', min: 1, max: 30, value: r.dt, title: 'DT: com o dado da perícia (investigar/observar) ou com o resultado do teste (examinar)', oninput: (e) => (r.dt = O.clamp(O.int(e.target.value, 6), 1, 30)) }),
          h('textarea', { class: 'rt-in', rows: 2, maxLength: 800, placeholder: 'A informação', oninput: (e) => (r.x = e.target.value) }, r.x),
          btn('rt-ib', 'x', null, () => { f.rows.splice(i, 1); draw(); }, 'Tirar a linha'),
          h('label', 'o2-qctx', ic('lock'), h('input', { class: 'rt-in', value: r.ctx || '', maxLength: 120, placeholder: 'Só depois de… (opcional)', title: 'Contexto que precisa vir antes. A perícia só aparece para os jogadores quando você abrir o cadeado', oninput: (e) => (r.ctx = e.target.value) })), QD.filesForm(r, draw))),
        btn('rt-btn ghost sm', 'plus', 'Linha', () => { f.rows.push({ sk: f.rows.at(-1)?.sk || 'percepcao', dt: 6, x: '' }); draw(); })),
      f.pin ? null : QD.toolsForm(f, draw),
      h('label', 'rt-f', h('span', null, 'Descrição contextual (só o Mestre vê)'), h('textarea', { class: 'rt-in', rows: 3, maxLength: 3000, placeholder: 'O que é de verdade, perigos, itens, como interagir', oninput: (e) => (f.gx = e.target.value) }, f.gx)),
      fim());
  }

  hooks.renderInvest = (body) => {
    const list = visPois();
    const recs = iRecs();
    const Q = roundNow(recs);
    const R = calcFound(pois(), gm() ? recs : recs.filter((r) => !Q.held(r)));
    QD.preload(list);
    const byId = new Map(pois().map((p) => [p.id, p]));
    const nmOf = (cid) => T.charById(cid)?.d.name || '?';
    // mostrar uma pista ou imagem de um cartão escondido também põe o cartão no quadro dos jogadores
    const showPoi = (poi) => { if (poi.hid) api.put({ ...api.get(poi.id), hid: false }); };
    const reveal = (key, to = '') => { const x = clueOf(byId, key); if (!x) return; showPoi(x.poi); iLog(null, x.poi, 'rev', `mostra${to ? ` a ${nmOf(to)}` : ''}: ${x.poi.title}`, { key, ...(to ? { to } : {}) }); };
    const oculto = list.filter((p) => p.hid && !p.so && !p.pin);
    const scene = inv();
    const okS = R.okScene[scene.k || ''] || {};
    const c = gm() ? null : myC();
    const mine = c ? R.found[c.id] || new Set() : null;
    const mySt = c ? Q.st[c.id] || 'livre' : '';
    const myPick = c ? Q.pick(c.id) : null;
    const nms = (ids) => ids.map((id) => T.charById(id)?.d.name || 'Sem nome').join(', ');
    const has = (key) => R.all.has(key) || !!mine?.has(key);
    const pcs = T.chars().filter((x) => !T.isGmUid(x.uid));
    const soEu = () => { if (off() && !prep()) S.o2prep = { cp: S.cp, gp: inv().gp || '' }; }; // com a investigação encerrada, criar um ponto abre o quadro só para o Mestre
    const top = h('div', 'o2-invhead',
      h('div', 'o2-seal sm', ic('search')),
      prep() ? h('b', 'o2-invtitle', viewGp() || 'Investigação') : gm() ? h('input', { class: 'rt-in o2-invtitle', value: scene.title || '', placeholder: 'Nome da cena de investigação', maxLength: 80, onchange: (e) => T.putState({ o2inv: { ...inv(), title: e.target.value } }) }) : h('b', 'o2-invtitle', scene.title || 'Investigação'),
      gm() && groups().length ? h('select', { class: 'rt-sel', title: prep() ? 'O local que você está preparando' : 'Escolher um local abre a investigação dele para todos', onchange: (e) => { const g = e.target.value; if (prep()) { S.o2prep = { cp: S.cp, gp: g }; T.renderTab(); } else if (g === '-') e.target.value = '-'; else if (g) hooks.abrirInvest({ gp: g }); else T.putState({ o2inv: { ...inv(), gp: '', off: 0 } }); } }, off() && !prep() ? h('option', { value: '-', selected: true }, 'Encerrada: escolha para abrir') : null, h('option', { value: '', selected: !viewGp() && !(off() && !prep()) }, 'Todos os locais'), groups().map((g) => h('option', { value: g, selected: viewGp() === g && !(off() && !prep()) }, g))) : null,
      V.button(),
      off() && !prep() ? null : DB.all(list.map((p) => p.id)),
      gm() && acts(
        !off() && !prep() ? btn('rt-btn ghost sm', 'x', 'Encerrar investigação', encerrar, 'Fecha o quadro para os jogadores. O que foi descoberto fica, e dá para reabrir') : null,
        oculto.length && !off() && !prep() ? btn('rt-btn primary sm', 'eye', oculto.length === 1 ? 'Mostrar o cartão escondido' : `Mostrar os ${oculto.length} cartões escondidos`, () => oculto.forEach(showPoi), 'Os jogadores passam a ver estes pontos. Imagens presas e pontos que precisam ser achados continuam escondidos') : null,
        btn('rt-btn ghost sm', 'plus', 'Ponto de interesse', () => { soEu(); S.o2pf = { id: '', num: String(pois().filter((p) => !p.pin).length + 1), title: '', x: '', gx: '', hid: true, rows: [{ sk: 'percepcao', dt: 6, x: '' }], tools: [], imgs: [] }; T.renderTab(); }),
        btn('rt-btn ghost sm', 'image', 'Imagem', () => T.o2pickImg((id) => { soEu(); S.o2pf = { id: '', pin: 1, num: '', title: '', x: '', gx: '', hid: true, rows: [], tools: [], imgs: [{ f: id, x: '' }] }; T.renderTab(); }), 'Prende uma imagem no quadro. Você escolhe quando os jogadores veem'),
        off() || prep() ? null : btn('rt-btn ghost sm', 'rotate-ccw', 'Nova cena', () => T.putState({ o2inv: { ...inv(), k: O.rid(6), rd: 1, rel: 0 } }), 'Volta para a rodada 1 e libera de novo Recapitular e Compartilhar (uma vez por cena). O que já foi descoberto fica'),
        btn('rt-btn ghost sm', 'book', 'Compêndio', () => T.go('compendio'), 'Manifestações, ferramentas e sinais'),
        off() || prep() ? null : btn('rt-btn ghost sm', 'screen-share', 'Chamar todos', () => { api.send?.({ t: 'goto', tab: 'invest' }); api.toast('Os jogadores foram levados para a investigação'); })));
    // sobrecarga mental: cada rodada de investigação cansa mais, conforme o ambiente
    const amb = O.OVERLOAD.find((o) => o.id === scene.amb);
    const ird = Q.rd;
    const dmgNow = amb ? O.overloadAt(amb.id, ird) : '';
    const ready = !Q.busy.length;
    const endRound = async () => {
      if (!ready && !(await window.askConfirm(`Ainda não terminaram: ${nms(Q.busy)}. Encerrar a rodada mesmo assim?`, { ok: 'Encerrar a rodada' }))) return;
      const got = [];
      if (dmgNow) for (const x of pcs.filter((y) => y.d.on)) { const n = O.rollStr(dmgNow); hurt(x, n, '', 'pd'); got.push(`${x.d.name || 'Sem nome'} −${O.pdLoss(x.d, n)} PD`); }
      T.note(`Investigação, fim da rodada ${ird}${got.length ? `: sobrecarga mental (${dmgNow}). ${got.join(', ')}.` : '.'}`, 'sys');
      T.putState({ o2inv: { ...inv(), rd: ird + 1, rel: 0 } });
    };
    const load = h('div', 'o2-overload' + (dmgNow ? ' hot' : ''),
      h('b', null, `Rodada ${ird}`),
      gm() ? h('select', { class: 'rt-sel', title: 'Ambiente da investigação', onchange: (e) => T.putState({ o2inv: { ...inv(), amb: e.target.value } }) }, h('option', { value: '' }, 'Sem sobrecarga'), O.OVERLOAD.map((o) => h('option', { value: o.id, selected: o.id === scene.amb }, `${o.n} (${o.x})`))) : amb ? h('span', 'muted', `Ambiente ${amb.n.toLowerCase()}`) : null,
      amb ? h('span', null, dmgNow ? `no fim desta rodada: ${dmgNow} de dano emocional` : 'nesta rodada, sem dano emocional') : null,
      gm() && !Q.open && invPcs().some((x) => Q.st[x.id] === 'pronto') ? btn('rt-btn ghost sm', 'eye', 'Seguir sem esperar', () => T.putState({ o2inv: { ...inv(), rel: ird } }), 'Quem já escolheu pode observar ou examinar') : null,
      gm() ? btn('rt-btn sm ' + (ready ? 'primary' : 'ghost'), 'arrow-right', 'Fim da rodada', endRound, 'Depois da sua vez: aplica a sobrecarga mental, se houver, e abre a próxima rodada') : null,
      h('div', 'o2-round', invPcs().map((x) => {
        const v = x.d.perfil === 'vigilante';
        const st = Q.st[x.id];
        return h('span', { class: 'o2-rst ' + st, title: v ? 'Vigilante: escolhe quando agir' : '' }, h('b', null, x.d.name || 'Sem nome'), st === 'livre' ? (v ? 'age quando quiser' : 'escolhendo') : { pronto: 'escolheu', aprof: 'aprofundando', fim: 'já agiu' }[st]);
      })),
      h('small', 'o2-roundx', ready && pcs.length ? (gm() ? 'Todos agiram: é a sua vez. Conte o que acontece e encerre a rodada.' : 'Todos agiram: é a vez do Mestre.')
        : Q.open ? 'Falta cada um observar, examinar ou terminar.' : 'Cada um escolhe um ponto e uma perícia. O Mestre conta o que cada um percebe.'));
    const help = h('details', 'o2-invhelp', h('summary', null, 'Como investigar'),
      h('p', null, h('b', null, 'Investigar: '), 'escolha um ponto e uma das perícias listadas. Não precisa rolar: quanto maior o seu dado na perícia, mais você percebe. Quando todos tiverem escolhido, escolha: ',
        h('b', null, 'observar'), ' (outra perícia da lista, também sem rolar) ou ', h('b', null, 'examinar'), ' (rola a mesma perícia para ir além; se não houver nada novo, perde 1 PD). O Mestre decide o que mostrar no quadro.'),
      h('p', null, h('b', null, 'Rodada: '), 'cada um tem uma ação. Todos agem juntos e o Mestre age por último. O Vigilante é a exceção: escolhe quando agir.'), h('p', null, h('b', null, 'Ferramentas: '), 'use uma ferramenta do Compêndio em um ponto. O Mestre mostra o que ela revela. Não gasta a ação da rodada.'),
      h('p', null, h('b', null, 'Interagir: '), 'descreva uma ação simples no ponto; o Mestre responde ou pede um teste. ', h('b', null, 'Recapitular: '), 'interprete o que o grupo já sabe e teste Intuição. ',
        h('b', null, 'Compartilhar: '), `conte uma pista a um aliado, que testa ${O.skillName(shareSkill())}. Recapitular e compartilhar valem uma vez por cena.`));
    const pickSks = (poi, l) => {
      S.o2iSel = null;
      for (const sk of l) { const v = O.skDie(cur(c).d, sk); iLog(c, poi, 'inv', `investiga ${poi.title} com ${O.skillName(sk)} d${v}`, { sk, v }); }
      T.renderTab();
    };
    const cards = list.map((poi) => {
      const sks = skillsOf(poi);
      const naMesa = !off() && (!inv().gp || !poi.gp || poi.gp === inv().gp); // este local está aberto para os jogadores
      const put = (patch) => api.put({ ...api.get(poi.id), ...patch });
      // o que já foi escolhido nesta rodada vale mais que o clique local
      const sel = mySt === 'pronto' || mySt === 'aprof' ? (myPick.poi === poi.id ? { poi: poi.id, step: mySt === 'pronto' ? 'wait' : 3, sks: myPick.sks } : null) : mySt === 'livre' && S.o2iSel?.poi === poi.id ? S.o2iSel : null;
      const seen = (key) => R.all.has(key) || R.by[key]?.length > 0;
      const rowKeys = (poi.rows || []).map((_, ri) => `${poi.id}#${ri}`);
      const toolKeys = gm() ? [...new Set([...(poi.tools || []).map((t) => `${poi.id}#t:${t.t}`), ...R.pend.map((x) => x.key), ...Object.keys(R.by), ...R.all].filter((k) => k.startsWith(`${poi.id}#t:`)))] : TOOLS.map((t) => `${poi.id}#t:${t.id}`).filter(has);
      const keys = gm() ? rowKeys : rowKeys.filter(has);
      // o Mestre decide cada pista: mostrar a todos, só a alguém, segurar o que alguém alcançou, ou esconder de novo
      const ctl = (key) => {
        const pend = R.pend.filter((x) => x.key === key), by = R.by[key] || [];
        const rest = R.all.has(key) ? [] : pcs.filter((x) => !by.includes(x.id) && !pend.some((y) => y.cid === x.id));
        return h('div', 'o2-qctl',
          poi.hid && (R.all.has(key) || by.length) ? h('span', 'rt-tag', 'Escondida com o cartão') : R.all.has(key) ? stTag('Todos veem', 'ok') : by.map((cid) => h('span', 'rt-tag', `${nmOf(cid)} vê`)),
          pend.map((x) => h('span', 'o2-qpend', h('b', null, key.includes('#t:') ? `${nmOf(x.cid)} usou` : `${nmOf(x.cid)} alcançou`), btn('rt-chip on', 'eye', 'Mostrar', () => reveal(key, x.cid), `Só ${nmOf(x.cid)} passa a ver`), btn('rt-chip', 'eye-off', 'Segurar', () => iLog(null, poi, 'seg', `anota algo sobre ${poi.title}`, { key, who: x.cid, sec: 1 }), 'Não mostra. Você pode mostrar depois'))),
          !R.all.has(key) || poi.hid ? btn('rt-chip', 'users', 'A todos', () => reveal(key), 'Mostra para todos, com ou sem teste') : null,
          rest.length > 1 || (rest.length && by.length + pend.length) ? h('select', { class: 'rt-sel', 'aria-label': 'Mostrar só para um jogador', onchange: (e) => e.target.value && reveal(key, e.target.value) }, h('option', { value: '' }, 'Só para…'), rest.map((x) => h('option', { value: x.id }, x.d.name || 'Sem nome'))) : null,
          seen(key) ? btn('rt-chip', 'eye-off', 'Esconder', () => iLog(null, poi, 'hid', `recolhe uma pista de ${poi.title}`, { key, sec: 1 }), 'Tira do quadro de quem via') : null);
      };
      const line = (key, prev) => {
        const x = clueOf(byId, key);
        if (!x) return null;
        const [color, icon] = x.tool ? ['', x.tool.ic] : skLook(x.row.sk);
        const ri = x.tool ? -1 : +key.slice(key.lastIndexOf('#') + 1);
        const same = !x.tool && prev && prev.sk === x.row.sk && !x.row.ctx && !prev.ctx;
        return h('div', { class: 'o2-info' + (x.tool ? ' tool' : '') + (same ? ' same' : '') + (gm() ? (!poi.hid && seen(key) ? ' shown' : ' hidden') : '') + (gm() && R.pend.some((y) => y.key === key) ? ' pend' : ''), style: color ? { '--k': color } : null },
          h('span', 'o2-info-k', h('span', null, ic(icon), x.tool ? x.tool.n : O.skillName(x.row.sk)),
            gm() && x.row.ctx ? h('button', { type: 'button', class: 'o2-qlock' + (x.row.un ? ' un' : ''), title: x.row.un ? 'Aberto: os jogadores podem usar esta perícia aqui. Clique para trancar' : 'Trancado: falta o contexto. Clique para abrir e a perícia aparecer para os jogadores', onclick: () => put({ rows: poi.rows.map((y, k) => { if (k !== ri) return y; const { un, ...z } = y; return un ? z : { ...z, un: 1 }; }) }) }, ic(x.row.un ? 'check' : 'lock'), x.row.ctx) : null),
          gm() && !x.tool ? h('b', { class: 'o2-info-dt', title: 'DT: só você vê' }, x.row.dt) : null,
          h('div', 'o2-info-x', x.row.x ? h('span', null, x.row.x) : null, QD.files(x.row.fs), gm() ? ctl(key) : null));
      };
      const got = keys.length + (gm() ? 0 : toolKeys.length);
      const card = h('article', { 'data-n': gm() ? rowKeys.filter(seen).length : got, 'data-of': gm() ? rowKeys.length : '', class: 'o2-poi' + (poi.hid ? ' hid' : '') + (sel ? ' sel' : '') + (poi.pin ? ' pin' : '') },
        gm() ? h('button', { type: 'button', class: 'o2-poivis' + (naMesa || poi.hid ? '' : ' espera'), title: poi.hid ? 'Clique para mostrar este cartão aos jogadores' : 'Clique para esconder este cartão dos jogadores', onclick: () => api.put({ ...api.get(poi.id), hid: !poi.hid }) }, ic(poi.hid ? 'eye-off' : 'eye'), h('b', null, poi.hid ? 'Escondido dos jogadores' : naMesa ? 'Os jogadores veem' : 'Aparece quando você abrir'), h('span', null, poi.hid ? 'Mostrar' : 'Esconder')) : null,
        h('header', null, h('span', 'o2-poinum', poi.pin ? ic('image') : poi.num || '•'), h('div', null, h('b', null, poi.title), poi.x ? h('p', null, poi.x) : null)),
        QD.imgs(poi, put),
        c && !poi.pin ? h('div', 'o2-poisks', sks.map((sk) => { const [color, icon] = skLook(sk); return h('span', { class: 'o2-skchip', style: { '--k': color } }, ic(icon), O.skillName(sk), dieSvg(O.skDie(cur(c).d, sk), null, 'mini'), h('em', null, 'd' + O.skDie(cur(c).d, sk))); })) : null,
        keys.length ? h('div', 'o2-poirows', keys.map((k, n) => line(k, n ? clueOf(byId, keys[n - 1])?.row : null))) : poi.pin ? null : gm() ? note('Sem linhas no quadro.') : toolKeys.length ? null : note('Você ainda não descobriu nada aqui.'),
        toolKeys.length ? h('div', 'o2-poirows tools', h('h4', null, 'Ferramentas'), toolKeys.map((k) => line(k))) : null,
        gm() && poi.gx ? h('div', 'o2-poigx', ic('book'), h('div', null, h('small', null, 'Só o Mestre vê'), poi.gx)) : null);
      if (gm()) card.append(acts(
        btn('rt-chip', 'pencil', 'Editar', () => { S.o2pf = { id: poi.id, num: poi.num || '', title: poi.title, x: poi.x || '', gx: poi.gx || '', hid: !!poi.hid, rows: clone(poi.rows), tools: clone(poi.tools), imgs: clone(poi.imgs), pin: poi.pin || 0 }; T.renderTab(); }),
        btn('rt-chip danger', 'x', 'Apagar', async () => { if (await window.askConfirm(`Apagar o ponto "${poi.title}"?`, { ok: 'Apagar', danger: true })) api.put({ k: 'rpgd', id: poi.id, cp: S.cp, del: true }); })));
      else if (c && !poi.pin) {
        if (!sel && mySt !== 'livre') { /* a ação da rodada já foi usada */ }
        else if (sel?.step === 'wait') card.append(h('div', 'o2-istep', h('b', null, `Você escolheu ${sel.sks.map((x) => O.skillName(x)).join(' e ')}`), h('small', 'muted', `Dá para continuar quando todos escolherem.${Q.wait.length ? ` Falta: ${nms(Q.wait)}.` : ''}`),
          acts(btn('rt-btn ghost sm', 'rotate-ccw', 'Trocar a escolha', () => { for (const x of myPick.recs) api.put({ k: 'rpgr', id: x.id, cp: S.cp, uid: x.uid, ts: x.ts, del: true }); S.o2iSel = { poi: poi.id, step: 2 }; T.renderTab(); }))));
        else if (!sel) card.append(acts(sks.length > 0 && btn('rt-btn primary sm', 'search', 'Investigar', () => { S.o2iSel = { poi: poi.id, step: 2 }; T.renderTab(); }), btn('rt-btn ghost sm', 'sparkles', 'Interagir', () => { S.o2iSel = { poi: poi.id, step: 'int' }; T.renderTab(); })));
        else if (sel.step === 2) card.append(h('div', 'o2-istep', h('b', null, 'Com qual perícia?'), h('small', 'muted', c.d.perfil === 'vigilante' ? 'Vigilante: você age quando quiser.' : 'Sem rolar. O Mestre mostra o que você percebe.'),
          sel.sks?.length ? h('small', null, `Observador: escolha mais uma perícia. Você já escolheu ${O.skillName(sel.sks[0])}.`) : null,
          acts(...sks.filter((sk) => !sel.sks?.includes(sk)).map((sk) => dieBtn('rt-btn primary sm', O.skDie(cur(c).d, sk), `${O.skillName(sk)} d${O.skDie(cur(c).d, sk)}`, () => {
              // Observador: duas perícias na mesma ação de investigar
              const done = [...(sel.sks || []), sk];
              if (P.hasPw(cur(c).d, 'observador') && done.length < 2 && sks.length > 1) { S.o2iSel = { poi: poi.id, step: 2, sks: done }; T.renderTab(); } else pickSks(poi, done);
            })),
            sel.sks?.length ? btn('rt-btn ghost sm', 'arrow-right', 'Só esta', () => pickSks(poi, sel.sks)) : btn('rt-btn ghost sm', 'x', 'Voltar', () => { S.o2iSel = null; T.renderTab(); }))));
        else if (sel.step === 3) card.append(h('div', 'o2-istep', h('b', null, 'Aprofundar'), h('small', 'muted', 'Observar: outra perícia, sem rolar. Examinar: rola a mesma; nada novo custa 1 PD.'),
          acts(...sks.filter((sk) => !(sel.sks || [sel.sk]).includes(sk)).map((sk) => dieBtn('rt-btn ghost sm', O.skDie(cur(c).d, sk), `Observar: ${O.skillName(sk)} d${O.skDie(cur(c).d, sk)}`, () => { const v = O.skDie(cur(c).d, sk); iLog(c, poi, 'obs', `observa ${poi.title} com ${O.skillName(sk)} d${v}`, { sk, v }); S.o2iSel = null; T.renderTab(); })),
            (sel.sks || [sel.sk]).map((sk) => btn('rt-btn primary sm', 'dices', `Examinar: rolar ${O.skillName(sk)}`, () => {
              iTest(c, sk, 0, { poi: poi.id, act: 'exa', sk }, `Examinar ${poi.title}: ${O.skillName(sk)}`);
              S.o2iSel = null;
              T.renderTab();
            })),
            btn('rt-btn ghost sm', 'x', 'Terminar', () => { iLog(c, poi, 'fim', `termina de olhar ${poi.title}`); S.o2iSel = null; T.renderTab(); }))));
        else if (sel.step === 'int') {
          const i = h('input', { class: 'rt-in', placeholder: 'Ex.: abro a tampa do pote e olho dentro', maxLength: 200 });
          card.append(h('div', 'o2-istep', h('b', null, 'O que você faz?'), h('div', 'rt-row', i, btn('rt-btn primary sm', 'check', 'Fazer', () => { if (!i.value.trim()) return; iLog(c, poi, 'int', `interage com ${poi.title}: ${i.value.trim()}`); S.o2iSel = null; T.renderTab(); }), btn('rt-btn ghost sm', 'x', 'Voltar', () => { S.o2iSel = null; T.renderTab(); }))));
        }
      }
      // ferramentas do Compêndio: não gastam a ação da rodada
      if (c && !poi.pin) {
        const mineT = TOOLS.filter((t) => R.got[c.id]?.has(`${poi.id}#t:${t.id}`));
        const wait = mineT.filter((t) => !has(`${poi.id}#t:${t.id}`));
        card.append(S.o2tl === poi.id ? h('div', 'o2-istep', h('b', null, 'Qual ferramenta?'), h('small', 'muted', 'O Mestre mostra o que ela revela aqui.'),
          acts(...TOOLS.filter((t) => !mineT.includes(t) && !has(`${poi.id}#t:${t.id}`)).map((t) => btn('rt-btn ghost sm o2-qtool', t.ic, t.n, () => { S.o2tl = ''; iLog(c, poi, 'tool', `usa ${t.n} em ${poi.title}`, { tool: t.id }); T.renderTab(); }, t.x)), btn('rt-btn ghost sm', 'x', 'Voltar', () => { S.o2tl = ''; T.renderTab(); })))
          : acts(btn('rt-btn ghost sm o2-qtool', 'crosshair', 'Usar ferramenta', () => { S.o2tl = poi.id; T.renderTab(); })));
        if (wait.length) card.append(h('small', 'muted', `Com o Mestre: ${wait.map((t) => t.n).join(', ')}.`));
      }
      DB.arm(card, card.querySelector('header'), poi.id, poi.title || 'o cartão');
      return card;
    });
    // quadro de informações de cada personagem
    const clueList = (cid) => {
      const keys = [...new Set([...(R.found[cid] || []), ...R.all])];
      return keys.map((key) => { const x = clueOf(byId, key); return x && (gm() || !x.poi.hid || R.found[cid]?.has(key)) ? x : null; }).filter(Boolean);
    };
    const side = h('aside', 'o2-invside');
    if (c) {
      const clues = clueList(c.id);
      const shares = iRecs().filter((r) => r.d.i.act === 'sha' && r.d.i.to === c.id && (r.d.i.k || '') === (scene.k || ''));
      const tried = new Set(iRecs().filter((r) => r.d.i.act === 'shr' && r.d.i.cid === c.id).map((r) => r.d.i.sid));
      const pend = shares.filter((r) => !tried.has(r.id));
      const S2 = (S.o2sh ||= { key: '', to: '' });
      const allies = pcs.filter((x) => x.id !== c.id);
      addTo(side, h('section', 'o2-card', h('h3', null, 'Minhas pistas ', h('small', 'muted', `${clues.length}`)),
        clues.length ? h('div', 'o2-clues', clues.map((x) => h('div', { class: 'o2-clue', 'data-key': x.key }, h('small', null, `${x.poi.num ? x.poi.num + ' · ' : ''}${x.poi.title}${x.tool ? ` · ${x.tool.n}` : ''}`), x.row.x || 'Veja no quadro.'))) : note('Investigue os pontos de interesse para juntar pistas.')),
        pend.length ? h('section', 'o2-card hot', h('h3', null, 'Contaram uma pista para você'), pend.map((r) => h('div', 'o2-istep', h('span', null, `${r.d.who} explicou: `, h('i', null, clues.find((x) => x.key === r.d.i.key)?.row.x || 'uma pista')),
          okS.sha ? note('Alguém já deduziu algo com isso nesta cena.') : btn('rt-btn primary sm', 'dices', `Testar ${O.skillName(shareSkill())}`, () => { iTest(c, shareSkill(), 10, { act: 'shr', sid: r.id }, 'Compartilhar: deduzir'); T.renderTab(); })))) : null,
        h('section', 'o2-card', h('h3', null, 'Ações de investigação'),
          h('div', 'o2-istep', h('b', null, 'Recapitular'), h('small', 'muted', 'Interprete tudo o que o grupo sabe e teste Intuição. Passou: o Mestre dá uma nova pista.'),
            okS.rec ? stTag('Já deu certo nesta cena', 'ok') : mySt !== 'livre' ? note('Você já usou a ação desta rodada.') : btn('rt-btn primary sm', 'brain', 'Recapitular (Intuição)', () => iTest(c, 'intuicao', 10, { act: 'rec' }, 'Recapitular'))),
          h('div', 'o2-istep', h('b', null, 'Compartilhar'), h('small', 'muted', `Explique uma pista a um aliado; ele testa ${O.skillName(shareSkill())} para deduzir algo novo.`),
            okS.sha ? stTag('Já deu certo nesta cena', 'ok') : mySt !== 'livre' ? note('Você já usou a ação desta rodada.') : clues.length && allies.length ? h('div', 'o2-acts',
              h('select', { class: 'rt-sel', onchange: (e) => (S2.key = e.target.value) }, h('option', { value: '' }, 'Pista…'), clues.map((x) => h('option', { value: x.key, selected: S2.key === x.key }, `${x.poi.title}: ${(x.row.x || 'arquivo').slice(0, 50)}`))),
              h('select', { class: 'rt-sel', onchange: (e) => (S2.to = e.target.value) }, h('option', { value: '' }, 'Para…'), allies.map((x) => h('option', { value: x.id, selected: S2.to === x.id }, x.d.name || 'Sem nome'))),
              btn('rt-btn ghost sm', 'users', 'Contar', () => { if (!S2.key || !S2.to) return api.toast('Escolha a pista e o aliado'); const x = clues.find((y) => y.key === S2.key); iLog(c, x.poi, 'sha', `conta para ${T.charById(S2.to)?.d.name || 'um aliado'}: ${(x.row.x || 'arquivo').slice(0, 80)}`, { key: S2.key, to: S2.to }); S.o2sh = null; T.renderTab(); })) : note('Precisa de uma pista e de um aliado.'))));
    } else if (gm()) {
      const pend = R.pend.filter((x) => clueOf(byId, x.key));
      if (pend.length) addTo(side, h('section', 'o2-card hot o2-qwait', h('h3', null, 'Esperando você ', h('small', 'muted', `${pend.length}`)),
        pend.map((x) => { const y = clueOf(byId, x.key); return h('div', 'o2-istep', h('small', null, h('b', null, nmOf(x.cid)), ` · ${y.poi.title} · ${y.tool ? y.tool.n : `${O.skillName(y.row.sk)} ${y.row.dt}`}`, y.row.ctx && !y.row.un ? h('em', null, ic('lock'), y.row.ctx) : null), h('span', null, (y.row.x || 'Imagem ou áudio').slice(0, 140) + (y.row.x?.length > 140 ? '…' : '')),
          acts(btn('rt-chip on', 'eye', 'Mostrar', () => reveal(x.key, x.cid)), btn('rt-chip', 'users', 'A todos', () => reveal(x.key)), btn('rt-chip', 'eye-off', 'Segurar', () => iLog(null, y.poi, 'seg', `anota algo sobre ${y.poi.title}`, { key: x.key, who: x.cid, sec: 1 })))); }),
        pend.length > 1 ? btn('rt-btn ghost sm', 'eye', 'Mostrar tudo a quem alcançou', () => { for (const x of pend) reveal(x.key, x.cid); }) : null));
      addTo(side, h('section', 'o2-card', h('h3', null, 'Quadro de cada um'),
        pcs.length ? pcs.map((x) => { const cl = clueList(x.id); return h('details', 'o2-pcclues', h('summary', null, h('b', null, x.d.name || 'Sem nome'), h('small', 'muted', ` ${cl.length} pista${cl.length === 1 ? '' : 's'}`)), cl.map((y) => h('div', 'o2-clue', h('small', null, y.poi.title), y.row.x || 'Imagem ou áudio'))); }) : note('Ninguém tem ficha ainda.'),
        h('div', 'o2-istep', h('small', 'muted', `Recapitular: ${okS.rec ? 'já usado nesta cena' : 'livre'} · Compartilhar: ${okS.sha ? 'já usado nesta cena' : 'livre'}`))));
    } else side.append(note('Crie seu personagem na aba Ficha para investigar.'));
    side.querySelectorAll(':scope > .o2-card:not(.hot)').forEach((el, i) => DB.sec(el, `lado${gm() ? 'm' : 'j'}${i}`));
    // encerrada: o Mestre escolhe o que abrir ou preparar; o jogador fica só com as pistas que já tem
    const fechada = off() && !prep();
    if (fechada) { load.hidden = true; help.hidden = true; }
    if (fechada && c) side.replaceChildren(...[...side.children].filter((x) => x.querySelector('.o2-clues')));
    const aviso = prep() ? h('div', 'o2-prep', ic('pencil'), h('span', null, h('b', null, viewGp() ? `Preparando: ${viewGp()}. ` : 'Preparando. '), 'Só você está vendo este quadro.'), viewGp() ? btn('rt-btn primary sm', 'eye', 'Abrir para os jogadores', () => hooks.abrirInvest({ gp: viewGp() })) : null, btn('rt-btn ghost sm', 'x', 'Sair', () => { S.o2prep = S.o2pf = null; T.renderTab(); })) : null;
    if (prep()) load.hidden = true;
    const fim = () => h('section', 'o2-card o2-fim', h('h3', null, 'A investigação está encerrada'),
      note(gm() ? 'Os jogadores não veem mais o quadro. Quem já tem pistas continua podendo ler.' : 'O quadro está fechado. As pistas que você já tem continuam aqui.'),
      gm() ? [h('div', 'rt-row', btn('rt-btn primary sm', 'rotate-ccw', `Reabrir${inv().title ? `: ${inv().title}` : ''}`, () => T.putState({ o2inv: { ...inv(), off: 0 } }), 'Volta na mesma rodada'), btn('rt-btn ghost sm', 'pencil', 'Ver o quadro só eu', () => hooks.prepararInvest(inv().gp || ''))),
        groups().map((g) => h('div', 'o2-local', h('b', null, g), btn('rt-btn ghost sm', 'eye', 'Abrir para todos', () => hooks.abrirInvest({ gp: g })), btn('rt-btn ghost sm', 'pencil', 'Preparar', () => hooks.prepararInvest(g), 'Só você vê')))] : null);
    const root = h('div', 'o2-invest', top, aviso, load, help, gm() && S.o2pf ? poiForm() : null,
      h('div', 'o2-invgrid', fechada ? h('div', null, fim()) : h('div', 'o2-pois', cards.length ? cards : h('div', 'o2-empty', h('div', 'o2-seal', ic('search', 'md')), h('b', null, gm() ? 'Monte a cena' : 'Nada para investigar ainda.'), h('span', null, gm() ? 'Crie os pontos de interesse: lugares, objetos ou pessoas, cada um com as linhas de informação por perícia e DT.' : 'Quando o Mestre mostrar os pontos de interesse, eles aparecem aqui.'))), side));
    V.invest(root, { ird: amb ? ird : 0, hot: !!dmgNow, step: { pronto: 'wait', aprof: 3, fim: 'fim' }[mySt] || S.o2iSel?.step, mine: !!c && !fechada });
    fill(body, root);
  };

  // registro: cartões curtos das ações
  hooks.logMec = (rec) => {
    const d = rec.d;
    if (d.t !== 'o2x' && d.t !== 'o2i') return null;
    if (d.i?.sec && !gm()) return h('i', { hidden: true }); // decisão do Mestre: não aparece para os jogadores
    const card = h('div', 'rt-roll o2-roll o2x', h('div', 'o2-rh', h('b', null, d.who), h('span', null, d.text || '')));
    if (Array.isArray(d.dice) && d.dice.length) card.append(h('div', 'o2-dice', d.dice.map((x) => h('span', 'o2-d' + (['gm', 'alg'].includes(d.ch?.act) ? ' gm' : ''), dieSvg(x.s, x.v), h('small', null, 'd' + x.s)))));
    const ch = d.ch && chList().find((x) => x.id === d.ch.id);
    if (ch) card.append(btn('rt-chip', TYPE_BY[ch.ty].ic, ch.nm, () => { S.o2chCur = ch.id; T.go('desafio'); }));
    return card;
  };
  return { chList };
}
