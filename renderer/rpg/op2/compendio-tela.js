// Ordem 2: a aba Compêndio. O Mestre cria a manifestação e define o que cada ferramenta mostra; os agentes usam as
// ferramentas, anotam os sinais, comparam com os de cada elemento e escrevem o relatório.
// Manifestação: rpgd t 'o2ent' (só o Mestre). Usar uma ferramenta: registro com d.i = { act: 'med', ent, tool }.
// Caderno: rpgd t 'pn', um por pessoa e manifestação; só o dono escreve, a equipe toda lê.
import * as O from './rules.js';
import * as C from './compendio.js';

const SVG = 'http://www.w3.org/2000/svg';
// ondas do medidor EMF, desenhadas por código: [posição, largura] de cada pulso, de 0 a 100
const WAVES = {
  verde: ['#3fae3a', Array.from({ length: 10 }, (_, i) => [3 + i * 10, 3.2])],
  azul: ['#5563d8', [0, 33, 66].flatMap((b) => [[b + 2, 4], [b + 11, 7], [b + 22, 1.4], [b + 24.6, 1.4], [b + 27.4, 2]])],
  vermelha: ['#d8332c', [0, 33, 66].flatMap((b) => [[b + 2, 3.4], [b + 10, 3.4], [b + 18, 3.4], [b + 26, 1.5], [b + 28.6, 1.8]])],
};
function wave(id) {
  const [c, pulses] = WAVES[id];
  let d = 'M0 20', seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let x = 0; x <= 400; x += 1.2) {
    const on = pulses.some(([p, w]) => x / 4 >= p && x / 4 <= p + w);
    d += `L${x.toFixed(1)} ${(20 + (rnd() - 0.5) * (on ? 26 : 4)).toFixed(1)}`;
  }
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 400 40');
  svg.setAttribute('class', 'o2-wave');
  svg.setAttribute('preserveAspectRatio', 'none');
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', d);
  p.setAttribute('stroke', c);
  svg.append(p);
  return svg;
}

export function installCompendio(T, hooks, { gm, note }) {
  const { h, api, S, ic, btn, me, fill } = T;
  const short = (x, n) => String(x).replace(/[^a-z0-9]/gi, '').slice(-n);
  const ents = () => T.recs('rpgd').filter((e) => !e.del && e.t === 'o2ent').map((e) => ({ ...C.cleanEnt(e), id: e.id, ts: e.ts || 0 })).sort((a, b) => a.ts - b.ts);
  const vis = () => ents().filter((e) => gm() || !e.hid);
  const nbId = (uid, ent) => `rpgd:o2c${short(S.cp, 14)}-${String(uid).replace(/[^a-z0-9]/gi, '').slice(0, 24)}-${short(ent || 'geral', 12)}`;
  const books = (ent) => T.recs('rpgd').filter((r) => !r.del && r.t === 'pn' && r.uid && (r.d?.ent || '') === ent && r.id === nbId(r.uid, ent)).map((r) => ({ uid: r.uid, d: C.cleanNote(r.d) }));
  const myBook = (ent) => books(ent).find((b) => b.uid === me.id)?.d || C.cleanNote({ ent });
  const saveBook = (ent, patch) => { api.put({ k: 'rpgd', id: nbId(me.id, ent), cp: S.cp, t: 'pn', uid: me.id, d: C.cleanNote({ ...myBook(ent), ...patch, ent }), ts: Date.now() }); };
  const nameOf = (uid) => T.chars().find((c) => c.uid === uid && c.d.on)?.d.name || (T.isGmUid(uid) ? 'Mestre' : T.userName(uid));
  const redraw = () => setTimeout(() => T.renderTab(), 30);
  const uses = (ent, tool) => T.recs('rpgr').filter((r) => !r.del && r.d?.i?.act === 'med' && r.d.i.ent === ent && r.d.i.tool === tool).sort((a, b) => a.ts - b.ts || String(a.id).localeCompare(b.id));
  const elChip = (id, on, onclick) => h(onclick ? 'button' : 'span', { class: 'o2-elc' + (on ? ' on' : ''), style: { '--c': C.EL_BY[id].c }, onclick }, h('img', { src: `rpg-op/elementos/${id}.webp`, alt: '' }), C.EL_BY[id].n);

  // ------------------------------------------------ Mestre: criar e editar a manifestação
  function entForm() {
    const f = S.o2ef;
    const re = () => T.renderTab();
    const fim = () => h('div', 'rt-row', btn('rt-btn primary', 'check', 'Salvar', () => {
      if (!f.title.trim()) return api.toast('Dê um nome');
      const id = f.id || 'rpgd:' + O.rid(10);
      const old = api.get(id);
      api.put({ k: 'rpgd', id, cp: S.cp, t: 'o2ent', text: '', ts: f.ts || Date.now(), ...C.cleanEnt({ ...f, title: f.title.trim() }), ...(old?.gp ? { gp: old.gp } : {}), ...(old?.so ? { so: 1 } : {}) });
      S.o2ef = null;
      S.o2ent = id;
      redraw();
    }), btn('rt-btn ghost', 'x', 'Fechar sem salvar', () => { S.o2ef = null; re(); }));
    return h('section', 'o2-card', h('h3', null, f.id ? 'Editar a manifestação' : 'Nova manifestação'), fim(),
      h('div', 'o2-grid3', h('label', 'rt-f', h('span', null, 'Nome (os jogadores veem)'), h('input', { class: 'rt-in', value: f.title, maxLength: 60, placeholder: 'Ex.: A coisa no porão', oninput: (e) => (f.title = e.target.value) })),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: f.hid, onchange: (e) => (f.hid = e.target.checked) }), 'Escondida dos jogadores')),
      h('label', 'rt-f', h('span', null, 'O que se percebe sem ferramentas'), h('textarea', { class: 'rt-in', rows: 2, maxLength: 600, oninput: (e) => (f.x = e.target.value) }, f.x)),
      h('div', 'rt-fld', h('label', null, 'Elemento de verdade (só você vê)'), h('div', 'o2-els', C.ELS.map((e) => elChip(e.id, f.el.includes(e.id), () => { f.el = f.el.includes(e.id) ? f.el.filter((x) => x !== e.id) : [...f.el, e.id]; f.read = C.rollReads(f.el); re(); })))),
      h('div', 'rt-fld', h('label', null, 'O que cada ferramenta mostra'),
        note('Vem sorteado pelo elemento. Clique nos sinais para trocar: um sinal de outro elemento é uma anomalia, uma pista falsa. Sem nenhum marcado, a ferramenta não pode ser usada aqui.'),
        C.TOOLS.map((t) => h('div', 'o2-entrow', h('b', null, t.n), h('div', 'rt-chips', [...t.sg.map((x) => x.id), 'none'].map((x) => {
          const g = C.SIGNS.get(`${t.id}:${x}`);
          const on = f.read[t.id].includes(x);
          const odd = on && f.el.length && !f.el.includes('medo') && !g.el.some((e) => f.el.includes(e));
          return h('button', { class: 'rt-chip' + (on ? ' on' : '') + (odd ? ' odd' : ''), title: odd ? 'Anomalia: não é sinal deste elemento' : g.el.map((e) => C.EL_BY[e].n).join(', '), onclick: () => {
            const l = f.read[t.id];
            f.read[t.id] = on ? l.filter((y) => y !== x) : x === 'none' ? ['none'] : [...l.filter((y) => y !== 'none'), x];
            re();
          } }, g.x, odd ? ' (anomalia)' : '');
        })))),
        h('div', 'rt-row', btn('rt-btn ghost sm', 'dices', 'Sortear de novo', () => { f.read = C.rollReads(f.el); re(); }))),
      h('label', 'rt-f', h('span', null, 'Notas do Mestre (só você vê)'), h('textarea', { class: 'rt-in', rows: 2, maxLength: 2000, placeholder: 'O que é, o que faz, a vulnerabilidade', oninput: (e) => (f.gx = e.target.value) }, f.gx)),
      fim());
  }

  // ------------------------------------------------ ferramentas
  function toolGrid(ent, marked) {
    const c = T.myChar();
    return h('div', 'o2-tools', C.TOOLS.map((t) => {
      const l = uses(ent.id, t.id);
      const has = ent.read[t.id].length > 0;
      const shown = l.map((r, n) => ({ r, keys: C.readingAt(ent.read, t.id, n).map((x) => `${t.id}:${x}`) }));
      const seen = [...new Set(shown.flatMap((x) => x.keys))];
      const last = shown.at(-1);
      const emf = seen.map((k) => k.split(':')[1]).filter((x) => t.id === 'emf' && WAVES[x]);
      return h('article', 'o2-tool' + (l.length ? ' used' : ''),
        h('header', null, ic(t.ic), h('div', null, h('b', null, t.n), h('small', null, t.x))),
        last ? h('div', 'o2-tool-r',
          emf.map(wave),
          seen.map((k) => h('button', { class: 'o2-sign' + (marked.has(k) ? ' on' : ''), title: marked.has(k) ? 'Tirar do seu caderno' : 'Anotar no caderno', onclick: () => toggle(ent.id, k) }, h('i', null, marked.has(k) ? '✓' : ''), C.SIGNS.get(k).x)),
          h('small', 'muted', `${t.id === 'temp' && l.length > 1 ? `${l.length} medições; a última: ${C.SIGNS.get(last.keys[0])?.x}. ` : ''}Por ${[...new Set(l.map((r) => r.d.who))].join(', ')}`)) : null,
        gm() ? h('div', 'o2-tool-gm', h('small', null, has ? 'Mostra: ' + ent.read[t.id].map((x) => C.SIGNS.get(`${t.id}:${x}`).x).join('; ') : 'Não pode ser usada aqui')) : null,
        !has ? (gm() ? null : note('Não dá para usar aqui.')) : !l.length || t.id === 'temp' ? btn('rt-btn sm ' + (l.length ? 'ghost' : 'primary'), t.ic, l.length ? 'Medir de novo' : gm() ? 'Mostrar a todos' : 'Usar', () => {
          if (gm() && ent.hid) api.put({ ...api.get(ent.id), hid: false }); // mostrar uma leitura também mostra a manifestação
          T.log({ t: 'o2i', who: gm() ? 'Mestre' : c?.d.name || me.name, text: `usa ${t.n} em ${ent.title}: ${C.readingAt(ent.read, t.id, l.length).map((x) => C.SIGNS.get(`${t.id}:${x}`).x).join('; ')}`, i: { act: 'med', ent: ent.id, tool: t.id, cid: c?.id || '' } });
          redraw();
        }) : null);
    }));
  }
  function toggle(ent, k) {
    const m = myBook(ent).m;
    saveBook(ent, { m: m.includes(k) ? m.filter((x) => x !== k) : [...m, k] });
    redraw();
  }

  // ------------------------------------------------ páginas do compêndio
  function pages(entId, marked, team) {
    const el = C.EL_BY[S.o2cel] ? S.o2cel : 'sangue';
    return h('section', 'o2-card o2-comp',
      h('h3', null, 'Sinais de uma entidade'),
      note('Marque os sinais que vocês já detectaram. Alguns servem a mais de um elemento: cuidado com conclusões rápidas.'),
      h('div', 'o2-els', C.ELS.map((e) => elChip(e.id, e.id === el, () => { S.o2cel = e.id; T.renderTab(); }))),
      el === 'medo' ? h('div', 'o2-medo', h('b', null, 'Qualquer reação.'), ' Manifestações de Medo podem dar sinais de qualquer outro elemento, em qualquer ferramenta. Se os sinais não fecham com nenhum outro, desconfie dele.')
        : h('div', { class: 'o2-pages', style: { '--c': C.EL_BY[el].c } }, C.TOOLS.map((t) => {
          const l = C.signsOf(el, t.id);
          return h('div', 'o2-page', h('h4', null, t.n),
            l.map((g) => h('button', { class: 'o2-sign' + (marked.has(g.key) ? ' on' : ''), onclick: () => toggle(entId, g.key) }, h('i', null, marked.has(g.key) ? '✓' : ''), h('span', null, g.x, g.el.length > 1 && !g.key.endsWith(':none') ? h('small', null, ` também ${g.el.filter((x) => x !== el).map((x) => C.EL_BY[x].n).join(', ')}`) : null),
              team.has(g.key) ? h('em', null, team.get(g.key).join(', ')) : null)),
            t.id === 'emf' ? l.map((g) => g.key.split(':')[1]).filter((x) => WAVES[x]).map(wave) : null,
            t.note?.[el] ? h('small', 'muted', t.note[el]) : null);
        })));
  }

  hooks.renderCompendio = (body) => {
    const list = vis();
    const ent = list.find((e) => e.id === S.o2ent) || list.at(-1) || null;
    const eid = ent?.id || '';
    const all = books(eid);
    const mine = myBook(eid);
    const marked = new Set(mine.m);
    const team = new Map();
    for (const b of all) if (b.uid !== me.id) for (const k of b.d.m) team.set(k, [...(team.get(k) || []), nameOf(b.uid)]);
    const union = [...new Set([...mine.m, ...team.keys()])];
    const top = h('div', 'o2-invhead', h('div', 'o2-seal sm', ic('book')),
      h('div', 'o2-chtitle', h('b', null, 'Compêndio da Ordem'), h('small', null, 'investigar, comparar, deduzir')),
      gm() && h('div', 'o2-acts',
        S.o2ef ? btn('rt-btn ghost sm', 'x', 'Fechar sem salvar', () => { S.o2ef = null; T.renderTab(); }) : btn('rt-btn ghost sm', 'plus', 'Manifestação', () => { S.o2ef = { id: '', title: '', x: '', gx: '', hid: true, el: [], read: C.cleanReads(null), ts: 0 }; T.renderTab(); }),
        btn('rt-btn ghost sm', 'screen-share', 'Chamar todos', () => { api.send?.({ t: 'goto', tab: 'compendio' }); api.toast('Os jogadores foram levados para o Compêndio'); })));
    const pills = list.length ? h('div', 'o2-chpills', list.map((e) => h('button', { class: 'o2-chpill' + (e === ent ? ' on' : '') + (e.hid ? ' hid' : ''), onclick: () => { S.o2ent = e.id; T.renderTab(); } }, ic('fingerprint'), e.title))) : null;
    const cmp = C.compare(union);
    const best = Math.max(0, ...cmp.filter((x) => x.el !== 'medo').map((x) => x.ok.length - x.no.length));
    const compare = h('section', 'o2-card', h('h3', null, 'Comparar ', h('small', 'muted', `${union.length} ${union.length === 1 ? 'sinal anotado' : 'sinais anotados'} pela equipe`)),
      union.length ? cmp.map((x) => h('div', { class: 'o2-cmp' + (x.el !== 'medo' && best > 0 && x.ok.length - x.no.length === best ? ' best' : ''), style: { '--c': C.EL_BY[x.el].c } }, h('b', null, C.EL_BY[x.el].n),
        h('span', null, x.el === 'medo' ? 'pode imitar qualquer sinal' : `${x.ok.length} ${x.ok.length === 1 ? 'bate' : 'batem'}${x.no.length ? `, ${x.no.length} não` : ''}`),
        x.no.length && x.ok.length ? h('small', 'muted', 'Não é dele: ' + x.no.map((k) => `${C.TOOL_BY[C.SIGNS.get(k).t].n}, ${C.SIGNS.get(k).x.toLowerCase()}`).join('; ')) : null)) : note('Use as ferramentas e marque os sinais para comparar.'),
      union.length ? note('É só uma conta. Uma anomalia pode ser pista falsa: quem conclui são vocês.') : null);
    const report = h('section', 'o2-card o2-report', h('h3', null, 'Relatório de manifestação'),
      C.NOTE_FIELDS.map(([k, n]) => h('label', 'rt-f', h('span', null, n), h('textarea', { class: 'rt-in', rows: k === 'anot' || k === 'comp' ? 3 : 2, maxLength: 1200, onchange: (e) => saveBook(eid, { r: { ...myBook(eid).r, [k]: e.target.value } }) }, mine.r[k]))),
      h('div', 'rt-fld', h('label', null, 'Elementos identificados'), h('div', 'o2-els', C.ELS.map((e) => elChip(e.id, mine.el.includes(e.id), () => { const el = myBook(eid).el; saveBook(eid, { el: el.includes(e.id) ? el.filter((x) => x !== e.id) : [...el, e.id] }); redraw(); })))),
      all.filter((b) => b.uid !== me.id && (b.d.el.length || Object.values(b.d.r).some(Boolean))).map((b) => h('details', 'o2-pcclues', h('summary', null, h('b', null, `Relatório de ${nameOf(b.uid)}`)),
        C.NOTE_FIELDS.filter(([k]) => b.d.r[k]).map(([k, n]) => h('div', 'o2-clue', h('small', null, n), b.d.r[k])), b.d.el.length ? h('div', 'o2-clue', h('small', null, 'Elementos identificados'), b.d.el.map((x) => C.EL_BY[x].n).join(', ')) : null)));
    const caseBox = ent ? h('section', 'o2-card', h('h3', null, ent.title), ent.x ? h('p', null, ent.x) : null,
      ent.rev ? h('div', 'o2-medo', h('b', null, 'Elemento confirmado: '), ent.el.map((x) => C.EL_BY[x].n).join(' e ') || 'nenhum') : null,
      gm() ? h('div', 'o2-poigx', h('small', null, 'Só o Mestre vê'), `Elemento: ${ent.el.map((x) => C.EL_BY[x].n).join(' e ') || 'não definido'}${ent.gx ? '. ' + ent.gx : ''}`) : null,
      gm() ? h('div', 'o2-acts',
        btn('rt-chip' + (ent.hid ? '' : ' on'), ent.hid ? 'eye-off' : 'eye', ent.hid ? 'Escondida dos jogadores' : 'Os jogadores veem', () => { api.put({ ...api.get(ent.id), hid: !ent.hid }); redraw(); }),
        btn('rt-chip', 'badge-check', ent.rev ? 'Esconder o elemento' : 'Confirmar o elemento', () => { api.put({ ...api.get(ent.id), rev: !ent.rev }); redraw(); }, 'Mostra aos jogadores qual era o elemento'),
        btn('rt-chip', 'pencil', 'Editar', () => { S.o2ef = JSON.parse(JSON.stringify(ent)); T.renderTab(); }),
        btn('rt-chip danger', 'x', 'Apagar', async () => { if (await window.askConfirm(`Apagar a manifestação "${ent.title}"?`, { ok: 'Apagar', danger: true })) { api.put({ k: 'rpgd', id: ent.id, cp: S.cp, del: true }); redraw(); } })) : null,
      toolGrid(ent, marked)) : note(gm() ? 'Crie uma manifestação para os agentes investigarem com as ferramentas. Sem ela, o Compêndio funciona como consulta e caderno.' : 'O Mestre ainda não abriu uma manifestação. Você já pode consultar os sinais e fazer anotações.');
    const dob = (el, id) => T.o2dobras?.sec(el, 'comp-' + id) || el;
    dob(compare, 'cmp'); dob(report, 'rel');
    fill(body, h('div', 'o2-invest o2-compendio', top,
      h('details', 'o2-invhelp', h('summary', null, 'Como usar o Compêndio'), h('p', null, 'Investigue o lugar com as ferramentas, leia o que elas mostram, compare com os sinais de cada elemento e deduza qual entidade está ali. Leituras estranhas são raras, mas acontecem, e podem ser pistas falsas.'), h('p', null, 'Os sinais que você marca aparecem para a equipe com o seu nome. O relatório é seu; os outros podem ler.')),
      gm() && S.o2ef ? entForm() : null, pills,
      h('div', 'o2-invgrid', h('div', 'o2-pois', ent ? dob(caseBox, 'caso') : caseBox, dob(pages(eid, marked, team), 'sinais')), h('aside', 'o2-invside', compare, report))));
  };
}
