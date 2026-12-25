// Ordem 2: as mecânicas de dados como coisas que se veem na tela, iguais para o Mestre e para os jogadores.
// Desafios (furtividade, fechaduras, arrombar, escalar, equilíbrio, alcançar, sustentar, perseguição) e a
// investigação por pontos de interesse (investigar, observar, examinar, interagir, recapitular, compartilhar).
// Cada desafio é uma linha no estado da mesa (o Mestre cria); o que cada um faz vai no registro de rolagens
// (d.ch = { id, v, rd, act, cid }). Tudo o que aparece na tela é recalculado a partir desses registros,
// então todos veem o mesmo quadro sem ninguém precisar escrever no estado. As regras resumidas aqui são palavras
// nossas; a furtividade é uma adaptação do RPGzitos (os playtests não trazem uma regra de dados para ela).
import * as O from './rules.js';
import * as P from './poderes.js';

export const TYPES = [
  { id: 'furt', n: 'Furtividade', ic: 'eye', x: 'Passar sem ser notado. Cada um rola Físico + Furtividade; o Mestre rola os dados de atenção e tira todo dado de jogador com o mesmo número.' },
  { id: 'tranca', n: 'Destrancar', ic: 'lock', x: 'O Mestre rola a senha em segredo (cada dado pode ter o seu tamanho, e dá para exigir uma ordem). Você monta os dados com os números que quiser e o Mestre diz, dado a dado, se a senha é mais alta, mais baixa ou exata.' },
  { id: 'arromb', n: 'Arrombar', ic: 'brick-wall', x: 'Força bruta: cada tentativa custa 1 PV e é um teste de Atletismo. Quem passa soma a rolagem alta até chegar à pontuação alvo.' },
  { id: 'escalar', n: 'Escalar', ic: 'activity', x: 'Junte pontos com Atletismo até o topo. Rápida (DT 8) soma a rolagem alta; cautelosa (DT 6) soma a baixa. Falhou: cai e sofre dano igual aos pontos que tinha.' },
  { id: 'equil', n: 'Equilíbrio', ic: 'ruler', x: 'Role 2d10 sem somar: iguais ou com 1 de diferença, você se equilibra. Começou a cair? Some um dado de equilíbrio (d4) a um dos lados.' },
  { id: 'alcan', n: 'Alcançar', ic: 'target', x: 'Segura: dois testes de Acrobacia seguidos (falhou, dano = rolagem baixa e começa de novo). Arriscada: um teste com DT +3 (falhou, dano = rolagem alta).' },
  { id: 'sust', n: 'Sustentar', ic: 'shield', x: 'Erguer algo pesado custa 1 PV e um teste de Atletismo. Para manter, um novo teste a cada rodada, com um passo a menos por rodada.' },
  { id: 'pers', n: 'Perseguição', ic: 'arrow-right', x: 'Quatro rodadas para juntar pontos de avanço (PA). No fim das rodadas 2, 3 e 4, quem estiver atrás da marca é alcançado.' },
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
const sorted = (recs) => [...recs].sort((a, b) => (a.ts || 0) - (b.ts || 0) || String(a.id).localeCompare(String(b.id)));

// ---------------------------------------------------------- cálculos (puros: registros → quadro)
export function calcFurt(ch, recs) {
  const goal = ch.goal || 3;
  const P = {};
  for (const cid of ch.cids || []) P[cid] = { p: 0, st: '', log: {} };
  const gmd = {};
  const att = {};
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    if (c.act === 'gm') {
      if (!gmd[c.rd]) gmd[c.rd] = (r.d.dice || []).map((x) => x.v);
      continue;
    }
    const p = P[c.cid];
    if (!p || gmd[c.rd]) continue; // depois que o Mestre rolou, a rodada está fechada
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
  for (const cid of ch.cids || []) P[cid] = { p: 0, st: '', falls: 0, held: 0, hist: [] };
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    const p = P[c.cid];
    const t = r.d.r;
    if (!p || !t || p.st === 'done') continue;
    const ok = !!t.ok;
    if (ch.ty === 'arromb') {
      if (ok) p.p += t.ra;
      p.hist.push({ ok, v: ok ? t.ra : 0 });
      if (p.p >= (ch.pa || 10)) p.st = 'done';
    } else if (ch.ty === 'escalar') {
      if (ok) {
        const v = c.act === 'rap' ? t.ra : t.rb;
        p.p += v;
        p.hist.push({ ok, v, act: c.act });
        if (p.p >= (ch.goal || 10)) p.st = 'done';
      } else {
        p.hist.push({ ok, v: 0, fall: p.p, act: c.act });
        p.p = 0;
        p.falls++;
      }
    } else if (ch.ty === 'alcan') {
      if (c.act === 'arr') { if (ok) { p.p = 2; p.st = 'done'; } else p.p = 0; }
      else if (ok) { p.p++; if (p.p >= 2) p.st = 'done'; }
      else p.p = 0;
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

export function calcPers(ch, recs, poolOf = () => 2) {
  const goal = ch.goal || 25;
  const th = ch.th || persMarks(goal);
  const P = {};
  for (const cid of ch.cids || []) P[cid] = { pa: 0, st: '', ef: 0, fo: poolOf(cid), foUsed: 0, acted: {}, at: 0, dmg: 0, last: null };
  const ended = new Set();
  for (const r of sorted(recs)) {
    const c = r.d.ch;
    if (c.act === 'end') {
      if (ended.has(c.rd)) continue;
      ended.add(c.rd);
      const m = th[c.rd] || 0;
      for (const p of Object.values(P)) if (!p.st && p.pa < m) { p.st = 'pego'; p.at = c.rd; }
      for (const [cid, v] of Object.entries(r.d.dm || {})) if (P[cid]) P[cid].dmg += O.int(v);
      continue;
    }
    const p = P[c.cid];
    if (!p || p.st || ended.has(c.rd) || p.acted[c.rd]) continue;
    if (c.act === 'adv' && r.d.r) {
      p.acted[c.rd] = 'adv';
      if (c.ef) p.ef++;
      p.foUsed += O.clamp(O.int(c.fo), 0, 2);
      const t = r.d.r;
      const gain = t.ok ? t.ra : t.rb;
      const q = c.car && c.car !== c.cid ? P[c.car] : null;
      const carry = q && !q.st && !q.acted[c.rd] && q.pa <= p.pa;
      if (carry && q.pa < p.pa) p.pa = q.pa;
      p.pa += gain;
      p.last = { gain, ok: !!t.ok, rd: c.rd };
      if (carry) { q.acted[c.rd] = 'car'; if (p.pa > q.pa) q.pa = p.pa; if (q.pa >= goal) q.st = 'salvo'; }
      if (p.pa >= goal) p.st = 'salvo';
    } else if (c.act === 'out') p.acted[c.rd] = 'out';
  }
  return { P, ended, th };
}

// investigação: o que cada personagem já descobriu. found: cid → Set('poi#linha'); by: 'poi#linha' → [cid]
export function calcFound(pois, recs) {
  const byId = new Map(pois.map((p) => [p.id, p]));
  const found = {};
  const by = {};
  const all = new Set();
  const add = (cid, key) => {
    (found[cid] ||= new Set()).add(key);
    (by[key] ||= []).includes(cid) || by[key].push(cid);
  };
  const okScene = {}; // k da cena → { rec: true, sha: true }
  for (const r of sorted(recs)) {
    const i = r.d?.i;
    if (!i) continue;
    if (i.act === 'rec' || i.act === 'shr') {
      if (r.d.r?.ok) (okScene[i.k || ''] ||= {})[i.act] = true;
      continue;
    }
    if (i.act === 'rev') { if (byId.has(i.poi)) all.add(`${i.poi}#${O.int(i.ri)}`); continue; }
    if (i.act === 'sha') { if (i.to && i.key) add(i.to, i.key); continue; }
    const poi = byId.get(i.poi);
    if (!poi || !i.cid) continue;
    const v = i.act === 'exa' ? O.int(r.d.r?.total) : O.int(i.v);
    (poi.rows || []).forEach((row, ri) => { if (O.sameSkill(row.sk, i.sk) && O.int(row.dt) <= v) add(i.cid, `${poi.id}#${ri}`); });
  }
  return { found, by, all, okScene };
}
// as linhas que um teste revelaria (para saber se houve algo novo no "examinar")
export const rowsFor = (poi, sk, v) => (poi.rows || []).map((row, ri) => [row, ri]).filter(([row]) => O.sameSkill(row.sk, sk) && O.int(row.dt) <= v).map(([, ri]) => `${poi.id}#${ri}`);

// ---------------------------------------------------------- tela
export function installMec(T, hooks, ctx) {
  const { h, api, S, ic, btn, me, fill } = T;
  const { test, gm, note, setOf } = ctx;
  const cur = (c) => T.charById(c.id) || c;
  const addTo = (n, ...k) => n.append(...k.flat(Infinity).filter((x) => x != null && x !== false));
  const hurt = (c, n, why) => {
    if (!c || n <= 0) return;
    const d = cur(c).d;
    T.putChar(c, { ...d, pv: Math.max(0, d.pv - n) });
    if (why) T.note(`${d.name || 'Alguém'} perde ${n} PV (${why}).`, 'sys');
  };
  const payPd = (c, n) => {
    const d = cur(c).d;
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
  const chTest = (ch, c, act, key, dt, { steps = 0, dice = [], chMore = {}, label } = {}) => {
    const d0 = cur(c).d;
    const at = O.skillAt(key);
    const inf = T.infos().find((i) => i.char?.id === c.id);
    const d = test({ label: label || `${ch.nm}: ${O.skillName(key)}`, sub: `${O.AT_BY[at].n} d${O.atDie(d0, at)} + ${O.skillName(key)} d${O.skDie(d0, key)}`, at: O.atDie(d0, at), sk: O.skDie(d0, key), inf, c: cur(c), dt, key, extra: { steps, dice } });
    d.ch = chx(ch, c, act, chMore);
    T.log(d);
    return d;
  };
  hooks.desafioVisible = () => gm() || chList().some((x) => x.on);
  hooks.desafioBadge = () => (gm() ? 0 : chList().filter((x) => x.on && !x.done).length);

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
  const bigDie = (v, s, cls = '', title = '') => h('span', { class: 'o2-bd ' + cls, title }, h('small', null, s ? 'd' + s : ''), h('b', null, v ?? '?'));
  const pips = (n, of, cls = '') => h('span', 'o2-pips ' + cls, Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
  const bar = (v, of, cls = '') => h('div', 'o2-bar ' + cls, h('i', { style: { width: `${Math.min(100, (100 * v) / Math.max(1, of))}%` } }), h('span', null, `${Math.min(v, of)} / ${of}`));
  const stTag = (txt, cls) => h('span', 'rt-tag ' + cls, txt);
  const lane = (c, status, ...kids) => h('div', 'o2-lane' + (c.uid === me.id ? ' me' : ''), h('div', 'o2-lane-h', T.portrait(c, 'sm'), h('b', null, c.d.name || 'Sem nome'), h('small', 'muted', T.isGmUid(c.uid) ? 'NPC' : T.userName(c.uid)), status || null), ...kids);
  const acts = (...b) => h('div', 'o2-acts', ...b.filter(Boolean));

  // ------------------------------------------------ cada desafio
  function boardFurt(ch) {
    const R = calcFurt(ch, recsOf(ch));
    const rd = O.int(ch.rd, 1) || 1;
    const g = R.gm[rd];
    const n = Math.max(0, (ch.n || 2) - (R.att[rd] || 0));
    const eye = h('div', 'o2-eye',
      h('div', 'o2-eye-h', ic('eye'), h('b', null, 'Atenção do Mestre'), h('span', 'muted', `Rodada ${rd} · ${g ? g.length : n}d${ch.d || 6}${R.att[rd] ? ` (−${R.att[rd]} por quem chamou atenção)` : ''}`)),
      h('div', 'o2-eye-d', g ? (g.length ? g.map((v) => bigDie(v, ch.d || 6, 'gm')) : h('span', 'muted', 'Nenhum dado: ninguém está olhando.')) : Array.from({ length: n }, () => bigDie('?', ch.d || 6, 'gm wait'))),
      gm() && acts(
        !g && btn('rt-btn danger', 'dices', `Rolar atenção (${n}d${ch.d || 6})`, () => {
          const dice = Array.from({ length: n }, () => ({ s: ch.d || 6, v: O.die(ch.d || 6) }));
          logX(ch, null, 'gm', `rola a atenção: ${dice.map((x) => x.v).join(', ') || 'nada'}`, { dice });
        }),
        g && !ch.done && btn('rt-btn primary', 'arrow-right', 'Próxima rodada', () => updCh(ch.id, { rd: rd + 1 }))));
    const lanes = chars(ch).map((c) => {
      const p = R.P[c.id] || { p: 0, st: '', log: {} };
      const L = p.log[rd];
      const last = L || p.log[Math.max(0, ...Object.keys(p.log).map(Number))];
      const status = p.st === 'passou' ? stTag('Passou', 'ok') : p.st === 'notado' ? stTag(p.dist ? 'Chamou atenção' : 'Notado!', 'bad') : L?.act === 'skip' ? stTag('Parado', '') : null;
      const dice = last?.dice?.length ? last.dice.map((d) => bigDie(d.v, d.s, (d.out ? 'out' : '') + (d.add ? ' add' : ''), d.out ? 'tirado: o Mestre rolou o mesmo número' : '')) : [h('span', 'muted', last?.act === 'skip' ? 'pulou o teste' : last?.act === 'att' ? 'chamou atenção' : 'ainda não rolou')];
      const mine = canAct(c) && !p.st && !g && !ch.done;
      const sk = O.skDie(cur(c).d, 'furtividade');
      return lane(c, status,
        h('div', 'o2-lane-b', h('div', 'o2-dicerow', dice), h('div', 'o2-prog', pips(p.p, ch.goal || 3), h('small', 'muted', `avanços ${p.p}/${ch.goal || 3}`))),
        mine && !L && acts(
          btn('rt-btn primary sm', 'dices', `Rolar Furtividade (d${O.atDie(cur(c).d, 'fis')}+d${sk})`, () => chTest(ch, c, 'roll', 'furtividade', 0)),
          btn('rt-btn ghost sm', 'pause', 'Pular o teste', () => logX(ch, c, 'skip', 'fica parado, escondido (não avança)'), 'Fica parado: não corre risco nesta rodada, mas também não avança'),
          btn('rt-btn ghost sm', 'bell-ring', 'Chamar atenção', () => logX(ch, c, 'att', 'chama a atenção para si'), 'Faz barulho de propósito: o Mestre rola um dado de atenção a menos nesta rodada, mas você é notado')),
        mine && L?.act === 'roll' && !L.add && acts(btn('rt-btn ghost sm', 'plus', `Adicionar um dado (1 PD · d${sk})`, () => {
          if (!payPd(c, 1)) return;
          const v = O.die(sk);
          logX(ch, c, 'add', `gasta 1 PD e rola mais um dado: ${v}`, { dice: [{ s: sk, v }] });
        }, 'Gaste 1 PD para rolar mais um dado da perícia: mais chances de sobrar um dado')));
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
      const hist = h('div', 'o2-hits', p.hist.slice(-8).map((x) => h('span', { class: 'o2-hit ' + (x.ok ? 'ok' : 'bad') }, x.ok ? (x.v != null ? '+' + x.v : '✓') : x.fall != null ? `caiu (−${x.fall} PV)` : x.dmg ? `−${x.dmg} PV` : '✗')));
      if (ch.ty === 'arromb') {
        return lane(c, p.st === 'done' ? stTag('Arrombou!', 'ok') : null,
          h('div', 'o2-lane-b', bar(p.p, ch.pa || 10, 'force'), hist),
          can && acts(btn('rt-btn primary sm', 'brick-wall', `Forçar (Atletismo DT ${ch.dt || 10} · −1 PV)`, () => { hurt(c, 1); chTest(ch, c, 'try', 'atletismo', ch.dt || 10); }, 'Cada tentativa custa 1 PV. Passou: soma a rolagem alta')));
      }
      if (ch.ty === 'escalar') {
        const goal = ch.goal || 10;
        const wall = h('div', 'o2-wall', h('i', { style: { bottom: `${Math.min(100, (100 * p.p) / goal)}%` } }, T.portrait(c, 'sm')), h('span', 'top', 'topo'), h('span', 'pts', `${Math.min(p.p, goal)}/${goal}`));
        const fall = (d) => { if (d.r && !d.r.ok && p.p > 0) hurt(c, p.p, 'queda'); };
        return lane(c, p.st === 'done' ? stTag('No topo!', 'ok') : last && !last.ok ? stTag('Caiu', 'bad') : null,
          h('div', 'o2-lane-b row', wall, h('div', null, hist, note(p.p ? `Se cair agora: ${p.p} de dano.` : 'No chão.'))),
          can && acts(
            btn('rt-btn primary sm', 'activity', 'Rápida (DT 8 · soma RA)', () => fall(chTest(ch, c, 'rap', 'atletismo', 8))),
            btn('rt-btn ghost sm', 'activity', 'Cautelosa (DT 6 · soma RB)', () => fall(chTest(ch, c, 'cau', 'atletismo', 6)))));
      }
      if (ch.ty === 'alcan') {
        const dt = ch.dt || 8;
        const after = (d, arr) => { if (d.r && !d.r.ok) hurt(c, arr ? d.r.ra : d.r.rb, arr ? 'forma arriscada' : 'forma segura'); };
        return lane(c, p.st === 'done' ? stTag('Alcançou!', 'ok') : null,
          h('div', 'o2-lane-b', h('div', 'o2-prog', pips(p.p, 2), h('small', 'muted', p.p === 1 ? 'meio caminho (forma segura)' : '')), hist),
          can && acts(
            btn('rt-btn primary sm', 'target', `${p.p === 1 ? 'Continuar' : 'Forma segura'} (Acrobacia DT ${dt})`, () => after(chTest(ch, c, 'seg', 'acrobacia', dt)), 'Dois testes seguidos. Falhou: dano igual à rolagem baixa e começa de novo'),
            p.p === 0 && btn('rt-btn ghost sm', 'flame', `Forma arriscada (DT ${dt + 3})`, () => after(chTest(ch, c, 'arr', 'acrobacia', dt + 3), true), 'Um teste só. Falhou: dano igual à rolagem alta')));
      }
      // sustentar
      const goal = ch.goal || 3;
      return lane(c, p.st === 'done' ? stTag('Aguentou!', 'ok') : p.st === 'up' ? stTag('Segurando', 'ok') : p.st === 'drop' ? stTag('Soltou', 'bad') : null,
        h('div', 'o2-lane-b', h('div', 'o2-prog', pips(p.st === 'drop' ? 0 : p.held, goal), h('small', 'muted', `rodadas ${p.st === 'drop' ? 0 : p.held}/${goal}`)), hist),
        can && acts(
          p.st !== 'up' && btn('rt-btn primary sm', 'shield', `Erguer (Atletismo DT ${ch.dt || 7} · −1 PV)`, () => { hurt(c, 1); chTest(ch, c, 'lift', 'atletismo', ch.dt || 7); }),
          p.st === 'up' && btn('rt-btn primary sm', 'shield', `Manter (−${p.held} passo${p.held > 1 ? 's' : ''})`, () => chTest(ch, c, 'hold', 'atletismo', ch.dt || 7, { steps: -p.held }), 'Cada rodada segurando tira um passo do teste')));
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
    const poolOf = (cid) => foPool(O.skDie(T.charById(cid)?.d || {}, 'vigor'));
    const R = calcPers(ch, recsOf(ch), poolOf);
    const goal = ch.goal || 25;
    const rd = O.int(ch.rd, 1) || 1;
    const rounds = 4;
    const mark = R.th[rd] || 0;
    const pct = (v) => `${Math.min(100, (100 * v) / goal)}%`;
    const list = chars(ch);
    const track = h('div', 'o2-track',
      h('div', 'o2-track-h', h('b', null, `Rodada ${Math.min(rd, rounds)} de ${rounds}`), mark ? h('span', 'muted', `no fim desta rodada, quem tiver menos de ${mark} PA é alcançado`) : h('span', 'muted', 'nesta rodada ninguém é alcançado')),
      h('div', { class: 'o2-road', style: { '--n': String(Math.max(1, list.length)) } },
        mark ? h('div', { class: 'o2-water', style: { width: pct(mark) } }, h('span', null, `${mark}`)) : null,
        [R.th[2], R.th[3]].filter((v) => v && v !== mark).map((v) => h('i', { class: 'o2-tick', style: { left: pct(v) } })),
        h('div', 'o2-flag', ic('crown'), goal),
        list.map((c, i) => { const p = R.P[c.id]; return h('div', { class: 'o2-runner' + (p.st ? ' ' + p.st : ''), style: { left: pct(p.pa), top: `${12 + i * 36}px` }, title: `${c.d.name}: ${p.pa} PA` }, T.portrait(c, 'sm'), h('b', null, p.pa)); })),
      gm() && acts(
        !ch.done && btn('rt-btn primary', 'arrow-right', `Fim da rodada ${rd}`, () => {
          const swept = [];
          const dm = {};
          for (const c of list) {
            const p = R.P[c.id];
            if (p.st === 'salvo') continue;
            if (p.st === 'pego' || p.pa < mark) { swept.push(c); dm[c.id] = O.die(6); }
          }
          logX(ch, null, 'end', `fim da rodada ${rd}${swept.length ? ': ' + swept.map((c) => `${c.d.name} sofre ${dm[c.id]}`).join(', ') : ''}`, { dm });
          for (const c of swept) hurt(c, dm[c.id]);
          updCh(ch.id, rd >= rounds ? { done: true } : { rd: rd + 1 });
        }, 'Quem estiver atrás da marca é alcançado. Quem já foi alcançado sofre d6 por rodada até o fim')));
    const lanes = list.map((c) => {
      const p = R.P[c.id];
      const o = ((S.o2po ||= {})[ch.id + c.id] ||= { ef: false, fo: 0, car: '' });
      const can = canAct(c) && !p.st && !ch.done && !p.acted[rd];
      const left = p.fo - p.foUsed;
      const others = list.filter((x) => x.id !== c.id && !R.P[x.id].st && !R.P[x.id].acted[rd] && R.P[x.id].pa <= p.pa);
      return lane(c, p.st === 'salvo' ? stTag('Escapou!', 'ok') : p.st === 'pego' ? stTag(`Alcançado na rodada ${p.at}`, 'bad') : p.acted[rd] === 'car' ? stTag('Carregado', '') : p.acted[rd] ? stTag('Já agiu', '') : null,
        h('div', 'o2-lane-b', bar(p.pa, goal, 'run'), h('div', 'o2-prog', pips(left, p.fo, 'd6'), h('small', 'muted', `fôlego: ${left}d6${p.ef ? ` · esforço extra usado ${p.ef}×` : ''}${p.dmg ? ` · dano sofrido ${p.dmg}` : ''}`))),
        can && h('div', 'o2-opts',
          h('label', { class: 'rt-check', title: `+1 passo, mas perde ${p.ef + 1}d4 PV` }, h('input', { type: 'checkbox', checked: o.ef, onchange: (e) => (o.ef = e.target.checked) }), `Esforço extra (−${p.ef + 1}d4 PV)`),
          left > 0 && h('label', 'rt-f inline', h('span', null, 'Fôlego'), h('select', { class: 'rt-sel', onchange: (e) => (o.fo = +e.target.value) }, [0, 1, 2].filter((n) => n <= left).map((n) => h('option', { value: n, selected: o.fo === n }, n ? `+${n}d6` : 'nenhum')))),
          others.length ? h('label', 'rt-f inline', h('span', null, 'Carregar'), h('select', { class: 'rt-sel', onchange: (e) => (o.car = e.target.value) }, h('option', { value: '' }, 'ninguém'), others.map((x) => h('option', { value: x.id, selected: o.car === x.id }, x.d.name)))) : null),
        can && acts(
          btn('rt-btn primary sm', 'arrow-right', `Avançar (Atletismo DT ${ch.dt || 10})`, () => {
            const fo = Math.min(o.fo, left);
            const steps = (o.ef ? 1 : 0) - (o.car ? 1 : 0);
            if (o.ef) { let n = 0; for (let i = 0; i <= p.ef; i++) n += O.die(4); hurt(c, n, 'esforço extra'); }
            chTest(ch, c, 'adv', 'atletismo', ch.dt || 10, { steps, dice: Array(fo).fill(6), chMore: { ef: o.ef ? 1 : 0, fo, car: o.car || '' } });
            Object.assign(o, { ef: false, fo: 0, car: '' });
          }, 'Passou: ganha a rolagem alta em PA. Falhou: a baixa'),
          btn('rt-btn ghost sm', 'sparkles', 'Outra ação', () => logX(ch, c, 'out', 'faz outra coisa nesta rodada (não avança)'))));
    });
    return [track, h('div', 'o2-lanes', lanes)];
  }

  // ------------------------------------------------ criar um desafio
  const DEF = { furt: { n: 2, d: 6, goal: 3 }, tranca: { n: 3, d: 6, max: 6, ds: [6, 6, 6], ord: false, os: [0, 1, 2] }, arromb: { dt: 10, pa: 10 }, escalar: { goal: 10 }, equil: { goal: 3 }, alcan: { dt: 8 }, sust: { dt: 7, goal: 3 }, pers: { goal: 25, dt: 10 } };
  function newForm() {
    const defOf = (t) => JSON.parse(JSON.stringify(DEF[t]));
    const f = (S.o2cf ||= { ty: 'furt', n: '', cids: null, p: defOf('furt') });
    const pcs = T.chars().filter((c) => !T.isGmUid(c.uid));
    const npcs = T.chars().filter((c) => T.isGmUid(c.uid));
    if (!f.cids) f.cids = pcs.filter((c) => c.d.on).map((c) => c.id);
    const num = (k, label, lo, hi, title) => h('label', 'rt-f', h('span', null, label), T.stepper(f.p[k], (v) => { f.p[k] = O.clamp(v, lo, hi); T.renderTab(); }, title));
    const dsel = (k, label, opts) => h('label', 'rt-f', h('span', null, label), h('select', { class: 'rt-sel', onchange: (e) => (f.p[k] = +e.target.value) }, opts.map((v) => h('option', { value: v, selected: f.p[k] === v }, 'd' + v))));
    const P = {
      furt: [num('n', 'Dados de atenção do Mestre', 1, 6), dsel('d', 'Tamanho do dado', [4, 6, 8, 10, 12]), num('goal', 'Avanços para passar', 1, 8)],
      tranca: [num('n', 'Dados da senha', 2, 5), num('max', 'Tentativas até quebrar (0 = sem limite)', 0, 30)],
      arromb: [num('dt', 'DT', 4, 20), num('pa', 'Pontuação alvo (PA)', 4, 60)],
      escalar: [num('goal', 'Pontos até o topo', 4, 40)],
      equil: [num('goal', 'Passos da travessia', 1, 8)],
      alcan: [num('dt', 'DT do ambiente', 4, 20)],
      sust: [num('dt', 'DT', 4, 20), num('goal', 'Rodadas que precisa aguentar', 1, 10)],
      pers: [num('goal', 'PA para escapar', 10, 60), num('dt', 'DT de avançar', 4, 20)],
    }[f.ty];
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
        const ch = { id: O.rid(8), ty: f.ty, nm: (f.n.trim() || TYPE_BY[f.ty].n).slice(0, 60), cids: f.cids.slice(0, 12), v: 0, rd: 1, on: true, done: false, ts: Date.now(), ...f.p };
        if (ch.ty === 'tranca') setCode(ch, newCode(ch));
        putList([...chList(), ch]);
        S.o2chCur = ch.id;
        S.o2chNew = false;
        S.o2cf = null;
        api.send?.({ t: 'goto', tab: 'desafio' });
        setTimeout(() => T.renderTab(), 40);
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
      h('div', 'o2-chtitle', h('b', null, ch.nm), h('small', null, t.n + (ch.done ? ' · encerrado' : ''))),
      gm() && acts(
        btn('rt-btn ghost sm', ch.on ? 'eye' : 'eye-off', ch.on ? 'Visível' : 'Escondido', () => updCh(ch.id, { on: !ch.on }), 'Mostrar ou esconder dos jogadores'),
        btn('rt-btn ghost sm', 'screen-share', 'Chamar todos', () => { if (!ch.on) updCh(ch.id, { on: true }); api.send?.({ t: 'goto', tab: 'desafio' }); api.toast('Os jogadores foram levados para os desafios'); }),
        btn('rt-btn ghost sm', 'rotate-ccw', 'Recomeçar', () => { const v = O.int(ch.v) + 1; if (ch.ty === 'tranca') setCode({ ...ch, v }, newCode(ch)); updCh(ch.id, { v, rd: 1, done: false }); }, 'Zera o desafio (as rolagens ficam no registro)'),
        btn('rt-btn ghost sm', 'check', ch.done ? 'Reabrir' : 'Encerrar', () => updCh(ch.id, { done: !ch.done })),
        btn('rt-btn ghost sm danger', 'x', 'Apagar', async () => { if (!(await window.askConfirm(`Apagar o desafio "${ch.nm}"?`, { ok: 'Apagar', danger: true }))) return; putList(chList().filter((x) => x.id !== ch.id)); S.o2chCur = ''; setTimeout(() => T.renderTab(), 40); })));
    const parts = ch.ty === 'furt' ? boardFurt(ch) : ch.ty === 'tranca' ? boardLock(ch) : ch.ty === 'equil' ? boardBal(ch) : ch.ty === 'pers' ? boardPers(ch) : boardSteps(ch);
    fill(body, h('div', 'o2-desafio o2-ch-' + ch.ty, pills, head, h('p', 'o2-chrule', t.x, ch.ty === 'furt' ? ' Pular o teste: fica parado, sem risco e sem avançar. Chamar atenção: o Mestre rola um dado a menos, mas quem chamou é notado. Adicionar um dado: gaste 1 PD.' : ''), ...parts));
  };

  // ------------------------------------------------ investigação: pontos de interesse
  const inv = () => T.state().o2inv || { k: '', title: '' };
  const pois = () => T.recs('rpgd').filter((e) => !e.del && e.t === 'o2poi').sort((a, b) => O.int(a.num) - O.int(b.num) || (a.ts || 0) - (b.ts || 0));
  // examinar rendeu algo novo? Cuida do PD perdido ou recuperado, também quando um poder troca um dado depois
  // (rec: a rolagem já registrada; was: o que valia antes da troca)
  hooks.exaResult = (c, d, others, was = null) => {
    const poi = pois().find((p) => p.id === d.i.poi);
    if (!poi) return;
    const R = calcFound(pois(), others);
    const got = rowsFor(poi, d.i.sk, d.r.total).some((k) => !R.all.has(k) && !R.found[c.id]?.has(k));
    const d0 = cur(c).d;
    const gain = P.hasPw(d0, 'descoberta') ? 1 + (P.hasPw(d0, 'curandeiro') ? 4 : 0) : 0;
    const eff = (x) => (x == null ? 0 : x ? gain : -1);
    d.i.novo = got;
    const diff = eff(got) - eff(was);
    if (!diff) return;
    T.putChar(c, { ...d0, pd: O.clamp(d0.pd + diff, 0, d0.pdMax) });
    T.note(`${d0.name || 'Alguém'} ${got ? 'examina e descobre algo novo' : 'examina e não acha nada novo'}: ${diff > 0 ? 'recupera' : 'perde'} ${Math.abs(diff)} PD.`, 'sys');
  };
  hooks.iRecs = () => iRecs();
  const visPois = () => pois().filter((p) => gm() || !p.hid);
  const iRecs = () => T.recs('rpgr').filter((r) => !r.del && r.d?.i);
  hooks.investVisible = () => gm() || visPois().length > 0;
  const myC = () => T.myChar();
  const iLog = (c, poi, act, text, more = {}) => T.log({ t: 'o2i', who: c ? c.d.name || 'Sem nome' : 'Mestre', text, i: { poi: poi?.id || '', act, cid: c?.id || '', k: inv().k || '', ...more } });
  const iTest = (c, key, dt, i, label) => {
    const d0 = cur(c).d;
    const at = O.skillAt(key);
    const inf = T.infos().find((x) => x.char?.id === c.id);
    const d = test({ label, sub: `${O.AT_BY[at].n} d${O.atDie(d0, at)} + ${O.skillName(key)} d${O.skDie(d0, key)}`, at: O.atDie(d0, at), sk: O.skDie(d0, key), inf, c: cur(c), dt, key, exa: i.act === 'exa' });
    d.i = { cid: c.id, k: inv().k || '', ...i };
    if (i.act === 'exa') hooks.exaResult(cur(c), d, iRecs());
    T.log(d);
    return d;
  };
  const shareSkill = () => 'inspecionar';

  function poiForm() {
    const f = S.o2pf;
    const rows = O.skillRows(setOf());
    const draw = () => T.renderTab();
    return h('section', 'o2-card o2-poif', h('h3', null, f.id ? 'Editar ponto de interesse' : 'Novo ponto de interesse'),
      h('div', 'o2-grid3',
        h('label', 'rt-f', h('span', null, 'Número no mapa'), h('input', { class: 'rt-in', value: f.num, maxLength: 6, oninput: (e) => (f.num = e.target.value) })),
        h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: f.title, placeholder: 'Ex.: Potes de argila', maxLength: 60, oninput: (e) => (f.title = e.target.value) })),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: f.hid, onchange: (e) => (f.hid = e.target.checked) }), 'Escondido dos jogadores')),
      h('label', 'rt-f', h('span', null, 'Descrição básica (o que todos veem)'), h('textarea', { class: 'rt-in', rows: 2, maxLength: 600, oninput: (e) => (f.x = e.target.value) }, f.x)),
      h('div', 'rt-fld', h('label', null, 'Quadro de informações: perícia, DT e o que se descobre'),
        f.rows.map((r, i) => h('div', 'o2-poirow',
          h('select', { class: 'rt-sel', onchange: (e) => (r.sk = e.target.value) }, rows.map((x) => h('option', { value: x.key, selected: r.sk === x.key }, x.n))),
          h('input', { class: 'rt-in sm', type: 'number', min: 1, max: 30, value: r.dt, title: 'DT: com o dado da perícia (investigar/observar) ou com o resultado do teste (examinar)', oninput: (e) => (r.dt = O.clamp(O.int(e.target.value, 6), 1, 30)) }),
          h('textarea', { class: 'rt-in', rows: 2, maxLength: 800, placeholder: 'A informação', oninput: (e) => (r.x = e.target.value) }, r.x),
          btn('rt-ib', 'x', null, () => { f.rows.splice(i, 1); draw(); }, 'Tirar a linha'))),
        btn('rt-btn ghost sm', 'plus', 'Linha', () => { f.rows.push({ sk: f.rows.at(-1)?.sk || 'percepcao', dt: 6, x: '' }); draw(); })),
      h('label', 'rt-f', h('span', null, 'Descrição contextual (só o Mestre vê)'), h('textarea', { class: 'rt-in', rows: 3, maxLength: 3000, placeholder: 'O que é de verdade, perigos, itens, como interagir', oninput: (e) => (f.gx = e.target.value) }, f.gx)),
      h('div', 'rt-row', btn('rt-btn primary', 'check', 'Salvar', () => {
        if (!f.title.trim()) return api.toast('Dê um nome');
        const old = f.id ? api.get(f.id) : null;
        api.put({ k: 'rpgd', id: f.id || 'rpgd:' + O.rid(10), cp: S.cp, t: 'o2poi', title: f.title.trim().slice(0, 60), text: '', num: String(f.num || '').slice(0, 6), x: String(f.x || '').slice(0, 600), gx: String(f.gx || '').slice(0, 3000), hid: !!f.hid, rows: f.rows.filter((r) => r.x.trim()).slice(0, 12).map((r) => ({ sk: r.sk, dt: O.clamp(O.int(r.dt, 6), 1, 30), x: r.x.slice(0, 800) })), ts: old?.ts || Date.now() });
        S.o2pf = null;
        setTimeout(() => T.renderTab(), 40);
      }), btn('rt-btn ghost', 'x', 'Cancelar', () => { S.o2pf = null; draw(); })));
  }

  hooks.renderInvest = (body) => {
    const list = visPois();
    const R = calcFound(pois(), iRecs());
    const scene = inv();
    const okS = R.okScene[scene.k || ''] || {};
    const c = gm() ? null : myC();
    const mine = c ? R.found[c.id] || new Set() : null;
    const has = (key) => R.all.has(key) || !!mine?.has(key);
    const pcs = T.chars().filter((x) => !T.isGmUid(x.uid));
    const top = h('div', 'o2-invhead',
      h('div', 'o2-seal sm', ic('search')),
      gm() ? h('input', { class: 'rt-in o2-invtitle', value: scene.title || '', placeholder: 'Nome da cena de investigação', maxLength: 80, onchange: (e) => T.putState({ o2inv: { ...inv(), title: e.target.value } }) }) : h('b', 'o2-invtitle', scene.title || 'Investigação'),
      gm() && acts(
        btn('rt-btn ghost sm', 'plus', 'Ponto de interesse', () => { S.o2pf = { id: '', num: String(pois().length + 1), title: '', x: '', gx: '', hid: true, rows: [{ sk: 'percepcao', dt: 6, x: '' }] }; T.renderTab(); }),
        btn('rt-btn ghost sm', 'rotate-ccw', 'Nova cena', () => T.putState({ o2inv: { ...inv(), k: O.rid(6) } }), 'Libera de novo Recapitular e Compartilhar (uma vez por cena). O que já foi descoberto fica'),
        btn('rt-btn ghost sm', 'book', 'Compêndio', () => T.go('compendio'), 'Manifestações, ferramentas e sinais'),
        btn('rt-btn ghost sm', 'screen-share', 'Chamar todos', () => { api.send?.({ t: 'goto', tab: 'invest' }); api.toast('Os jogadores foram levados para a investigação'); })));
    const help = h('details', 'o2-invhelp', h('summary', null, 'Como investigar'),
      h('p', null, h('b', null, 'Investigar: '), 'escolha um ponto e uma das perícias listadas. Você recebe, sem rolar, toda linha daquela perícia com DT até o seu dado nela. Depois escolha: ',
        h('b', null, 'observar'), ' (outra perícia da lista, também sem rolar) ou ', h('b', null, 'examinar'), ' (rola a mesma perícia; recebe as linhas com DT até o resultado — se não vier nada novo, perde 1 PD).'),
      h('p', null, h('b', null, 'Interagir: '), 'descreva uma ação simples no ponto; o Mestre responde ou pede um teste. ', h('b', null, 'Recapitular: '), 'interprete o que o grupo já sabe e teste Intuição (DT 10). ',
        h('b', null, 'Compartilhar: '), `conte uma pista a um aliado, que testa ${O.skillName(shareSkill())} (DT 10). Recapitular e compartilhar valem uma vez por cena.`));
    const cards = list.map((poi) => {
      const sks = [...new Set((poi.rows || []).map((r) => r.sk))];
      const sel = S.o2iSel?.poi === poi.id ? S.o2iSel : null;
      const foundRows = (poi.rows || []).map((row, ri) => [row, ri, `${poi.id}#${ri}`]).filter(([, , key]) => gm() || has(key));
      const card = h('article', 'o2-poi' + (poi.hid ? ' hid' : '') + (sel ? ' sel' : ''),
        h('header', null, h('span', 'o2-poinum', poi.num || '•'), h('div', null, h('b', null, poi.title), poi.x ? h('p', null, poi.x) : null)),
        h('div', 'o2-poisks', sks.map((sk) => h('span', 'o2-skchip', O.skillName(sk), c ? h('em', null, 'd' + O.skDie(cur(c).d, sk)) : null))),
        foundRows.length ? h('div', 'o2-poirows', foundRows.map(([row, , key]) => h('div', 'o2-info' + (gm() && !(R.by[key]?.length || R.all.has(key)) ? ' hidden' : ''),
          h('span', 'o2-info-k', O.skillName(row.sk), h('b', null, row.dt)),
          h('span', 'o2-info-x', row.x),
          gm() ? h('span', 'o2-info-by', R.all.has(key) ? stTag('todos', 'ok') : (R.by[key] || []).map((cid) => h('span', 'rt-tag', T.charById(cid)?.d.name || '?')),
            !R.all.has(key) && btn('rt-chip', 'eye', 'Revelar a todos', () => iLog(null, poi, 'rev', `revela: ${poi.title}`, { ri: O.int(key.split('#')[1]) }))) : null))) : !gm() ? note('Você ainda não descobriu nada aqui.') : note('Sem linhas no quadro.'),
        gm() && poi.gx ? h('div', 'o2-poigx', h('small', null, 'Só o Mestre vê'), poi.gx) : null);
      if (gm()) card.append(acts(
        btn('rt-chip', poi.hid ? 'eye-off' : 'eye', poi.hid ? 'Escondido' : 'Visível', () => api.put({ ...poi, hid: !poi.hid })),
        btn('rt-chip', 'pencil', 'Editar', () => { S.o2pf = { id: poi.id, num: poi.num || '', title: poi.title, x: poi.x || '', gx: poi.gx || '', hid: !!poi.hid, rows: (poi.rows || []).map((r) => ({ ...r })) }; T.renderTab(); }),
        btn('rt-chip danger', 'x', 'Apagar', async () => { if (await window.askConfirm(`Apagar o ponto "${poi.title}"?`, { ok: 'Apagar', danger: true })) api.put({ k: 'rpgd', id: poi.id, cp: S.cp, del: true }); })));
      else if (c) {
        if (!sel) card.append(acts(btn('rt-btn primary sm', 'search', 'Investigar', () => { S.o2iSel = { poi: poi.id, step: 2 }; T.renderTab(); }), btn('rt-btn ghost sm', 'sparkles', 'Interagir', () => { S.o2iSel = { poi: poi.id, step: 'int' }; T.renderTab(); })));
        else if (sel.step === 2) card.append(h('div', 'o2-istep', h('b', null, 'Com qual perícia?'), h('small', 'muted', 'Você recebe as linhas com DT até o seu dado, sem rolar.'),
          sel.sks?.length ? h('small', null, `Observador: escolha mais uma perícia. Já usou ${O.skillName(sel.sks[0])}.`) : null,
          acts(...sks.filter((sk) => !sel.sks?.includes(sk)).map((sk) => btn('rt-btn primary sm', null, `${O.skillName(sk)} d${O.skDie(cur(c).d, sk)}`, () => { const v = O.skDie(cur(c).d, sk); iLog(c, poi, 'inv', `investiga ${poi.title} com ${O.skillName(sk)} d${v}`, { sk, v });
            // Observador: duas perícias na mesma ação de investigar
            const done = [...(sel.sks || []), sk];
            S.o2iSel = { poi: poi.id, step: P.hasPw(cur(c).d, 'observador') && done.length < 2 && sks.length > 1 ? 2 : 3, sk, sks: done };
            T.renderTab(); })),
            sel.sks?.length ? btn('rt-btn ghost sm', 'arrow-right', 'Só esta', () => { S.o2iSel = { ...sel, step: 3 }; T.renderTab(); }) : btn('rt-btn ghost sm', 'x', 'Voltar', () => { S.o2iSel = null; T.renderTab(); }))));
        else if (sel.step === 3) card.append(h('div', 'o2-istep', h('b', null, 'Aprofundar'), h('small', 'muted', 'Observar: outra perícia, sem rolar. Examinar: rola a mesma; nada novo custa 1 PD.'),
          acts(...sks.filter((sk) => !(sel.sks || [sel.sk]).includes(sk)).map((sk) => btn('rt-btn ghost sm', 'eye', `Observar: ${O.skillName(sk)} d${O.skDie(cur(c).d, sk)}`, () => { const v = O.skDie(cur(c).d, sk); iLog(c, poi, 'obs', `observa ${poi.title} com ${O.skillName(sk)} d${v}`, { sk, v }); S.o2iSel = null; T.renderTab(); })),
            (sel.sks || [sel.sk]).map((sk) => btn('rt-btn primary sm', 'dices', `Examinar: rolar ${O.skillName(sk)}`, () => {
              iTest(c, sk, 0, { poi: poi.id, act: 'exa', sk }, `Examinar ${poi.title}: ${O.skillName(sk)}`);
              S.o2iSel = null;
              T.renderTab();
            })),
            btn('rt-btn ghost sm', 'x', 'Terminar', () => { S.o2iSel = null; T.renderTab(); }))));
        else if (sel.step === 'int') {
          const i = h('input', { class: 'rt-in', placeholder: 'Ex.: abro a tampa do pote e olho dentro', maxLength: 200 });
          card.append(h('div', 'o2-istep', h('b', null, 'O que você faz?'), h('div', 'rt-row', i, btn('rt-btn primary sm', 'check', 'Fazer', () => { if (!i.value.trim()) return; iLog(c, poi, 'int', `interage com ${poi.title}: ${i.value.trim()}`); S.o2iSel = null; T.renderTab(); }), btn('rt-btn ghost sm', 'x', 'Voltar', () => { S.o2iSel = null; T.renderTab(); }))));
        }
      }
      return card;
    });
    // quadro de informações de cada personagem
    const clueList = (cid) => {
      const keys = [...new Set([...(R.found[cid] || []), ...R.all])];
      return keys.map((key) => { const [pid, ri] = key.split('#'); const poi = pois().find((p) => p.id === pid); const row = poi?.rows?.[O.int(ri)]; return row && (gm() || !poi.hid || R.found[cid]?.has(key)) ? { key, poi, row } : null; }).filter(Boolean);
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
        clues.length ? h('div', 'o2-clues', clues.map((x) => h('div', 'o2-clue', h('small', null, `${x.poi.num ? x.poi.num + ' · ' : ''}${x.poi.title}`), x.row.x))) : note('Investigue os pontos de interesse para juntar pistas.')),
        pend.length ? h('section', 'o2-card hot', h('h3', null, 'Contaram uma pista para você'), pend.map((r) => h('div', 'o2-istep', h('span', null, `${r.d.who} explicou: `, h('i', null, clues.find((x) => x.key === r.d.i.key)?.row.x || 'uma pista')),
          okS.sha ? note('Alguém já deduziu algo com isso nesta cena.') : btn('rt-btn primary sm', 'dices', `Testar ${O.skillName(shareSkill())} (DT 10)`, () => { iTest(c, shareSkill(), 10, { act: 'shr', sid: r.id }, 'Compartilhar: deduzir'); T.renderTab(); })))) : null,
        h('section', 'o2-card', h('h3', null, 'Ações de investigação'),
          h('div', 'o2-istep', h('b', null, 'Recapitular'), h('small', 'muted', 'Interprete tudo o que o grupo sabe e teste Intuição (DT 10). Passou: o Mestre dá uma nova pista.'),
            okS.rec ? stTag('Já deu certo nesta cena', 'ok') : btn('rt-btn primary sm', 'brain', 'Recapitular (Intuição DT 10)', () => iTest(c, 'intuicao', 10, { act: 'rec' }, 'Recapitular'))),
          h('div', 'o2-istep', h('b', null, 'Compartilhar'), h('small', 'muted', `Explique uma pista a um aliado; ele testa ${O.skillName(shareSkill())} (DT 10) para deduzir algo novo.`),
            okS.sha ? stTag('Já deu certo nesta cena', 'ok') : clues.length && allies.length ? h('div', 'o2-acts',
              h('select', { class: 'rt-sel', onchange: (e) => (S2.key = e.target.value) }, h('option', { value: '' }, 'Pista…'), clues.map((x) => h('option', { value: x.key, selected: S2.key === x.key }, `${x.poi.title}: ${x.row.x.slice(0, 50)}`))),
              h('select', { class: 'rt-sel', onchange: (e) => (S2.to = e.target.value) }, h('option', { value: '' }, 'Para…'), allies.map((x) => h('option', { value: x.id, selected: S2.to === x.id }, x.d.name || 'Sem nome'))),
              btn('rt-btn ghost sm', 'users', 'Contar', () => { if (!S2.key || !S2.to) return api.toast('Escolha a pista e o aliado'); const x = clues.find((y) => y.key === S2.key); iLog(c, x.poi, 'sha', `conta para ${T.charById(S2.to)?.d.name || 'um aliado'}: ${x.row.x.slice(0, 80)}`, { key: S2.key, to: S2.to }); S.o2sh = null; T.renderTab(); })) : note('Precisa de uma pista e de um aliado.'))));
    } else if (gm()) {
      addTo(side, h('section', 'o2-card', h('h3', null, 'Quadro de cada um'),
        pcs.length ? pcs.map((x) => { const cl = clueList(x.id); return h('details', 'o2-pcclues', h('summary', null, h('b', null, x.d.name || 'Sem nome'), h('small', 'muted', ` ${cl.length} pista${cl.length === 1 ? '' : 's'}`)), cl.map((y) => h('div', 'o2-clue', h('small', null, y.poi.title), y.row.x))); }) : note('Ninguém tem ficha ainda.'),
        h('div', 'o2-istep', h('small', 'muted', `Recapitular: ${okS.rec ? 'já usado nesta cena' : 'livre'} · Compartilhar: ${okS.sha ? 'já usado nesta cena' : 'livre'}`))));
    } else side.append(note('Crie seu personagem na aba Ficha para investigar.'));
    fill(body, h('div', 'o2-invest', top, help, gm() && S.o2pf ? poiForm() : null,
      h('div', 'o2-invgrid', h('div', 'o2-pois', cards.length ? cards : h('div', 'o2-empty', h('div', 'o2-seal', ic('search', 'md')), h('b', null, gm() ? 'Monte a cena' : 'Nada para investigar ainda.'), h('span', null, gm() ? 'Crie os pontos de interesse: lugares, objetos ou pessoas, cada um com as linhas de informação por perícia e DT.' : 'Quando o Mestre mostrar os pontos de interesse, eles aparecem aqui.'))), side)));
  };

  // registro: cartões curtos das ações
  hooks.logMec = (rec) => {
    const d = rec.d;
    if (d.t !== 'o2x' && d.t !== 'o2i') return null;
    const card = h('div', 'rt-roll o2-roll o2x', h('div', 'o2-rh', h('b', null, d.who), h('span', null, d.text || '')));
    if (Array.isArray(d.dice) && d.dice.length) card.append(h('div', 'o2-dice', d.dice.map((x) => h('span', 'o2-d' + (d.ch?.act === 'gm' ? ' gm' : ''), h('small', null, 'd' + x.s), h('b', null, x.v)))));
    const ch = d.ch && chList().find((x) => x.id === d.ch.id);
    if (ch) card.append(btn('rt-chip', TYPE_BY[ch.ty].ic, ch.nm, () => { S.o2chCur = ch.id; T.go('desafio'); }));
    return card;
  };
  return { chList };
}
