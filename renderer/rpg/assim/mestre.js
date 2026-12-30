// Assimilação: a aba do Assimilador (dificuldade, descanso, experiência, dano, eventos, ideias e oráculo) e o Livro.
import * as A from './rules.js';
import { rich } from './simbolos.js';

const EVT = { nat: 'Natureza', ame: 'Ameaça', ass: 'Assimilação', rec: 'Recurso' };

export function installMestre(T, hooks) {
  const { h, api, S, btn, fill } = T;
  const note = hooks.note;
  const redraw = () => setTimeout(() => S.tab === 'mestre' && T.renderTab(), 40);

  hooks.placeNpc = (n, hidden = false) => {
    const sc = T.scId();
    const cols = (sc === 'main' ? T.state().map : api.get(sc)?.map)?.cols || 30;
    const spot = T.findFree(Math.floor(cols / 2), 2, 1, '', sc) || { x: 0, y: 0 };
    api.put({ k: 'rpgk', id: 'rpgk:' + A.rid(12), cp: S.cp, sc, uid: '', ...spot, sz: 1, side: 'e', hid: !!hidden, cond: [], npc: { n: n.n.slice(0, 40), src: n.n.slice(0, 40), pv: n.pv ?? 10, pvMax: n.pv ?? 10, ...(n.am ? { am: n.am } : {}) } });
    api.toast('No mapa da cena aberta');
  };
  // sim ou não, com nuance: ideia do RPGzitos, não vem do livro
  hooks.oracle = (chance) => {
    const r = A.count([A.rollDie(chance)]);
    const t = r.A ? (r.C ? 'Sim, mas isso cobra um preço.' : r.A > 1 || r.B ? 'Sim, e ainda vem algo bom junto.' : 'Sim.') : r.B ? 'Não, mas aparece outra saída.' : r.C ? 'Não, e a situação piora.' : 'Não.';
    return t;
  };

  hooks.renderMestre = (body) => {
    S.reqUi = { sk: 'sob', df: 1, hide: false, to: [], opp: '', oppK: '', atk: 'pl', ...(S.reqUi && A.APT_BY[S.reqUi.sk] ? S.reqUi : {}) };
    const f = (S.asG ||= { d: [0, 2, 0], n: '', xp: 1, ev: [], idea: '', orc: '' });
    const pcs = T.chars().filter((c) => c.uid && !T.isGmUid(c.uid));
    const all = (fn, msg) => { for (const c of pcs) T.putChar(c, fn(T.charById(c.id).d)); T.note(msg, 'sys'); redraw(); };
    const tgt = T.info(api.get(S.target));
    const dj = A.int(T.state().asdj);
    const evBox = f.ev.length ? h('div', 'as-evs', f.ev.map((e) => {
      const r = e.r && h('ol', null, e.r.map((x, i) => h('li', null, h('b', null, ['0 a 1 símbolo', '2 símbolos', '3 ou mais'][i]), ' ', x)));
      return h('article', 'as-ev ' + e.t, h('small', null, `${EVT[e.t]} · ${e.v}`), h('b', null, e.n), h('p', null, e.x), r, h('div', 'rt-row', btn('rt-chip', 'eye', 'Contar à mesa', () => T.note(`${e.n}. ${e.x}`, 'narr')), e.r && btn('rt-chip', 'dices', 'Rolar 1d12', () => { const d = [A.rollDie(12)], n = A.symbols(d); hooks.rollLoose(e.n, d, { notes: [e.r[n <= 1 ? 0 : n === 2 ? 1 : 2]] }, true); api.toast('Resultado no registro, só para você'); })));
    })) : note('Tire de uma a três cartas quando a cena pedir uma novidade.');
    fill(body, h('div', 'rt-mestre as-page',
      h('div', 'as-cols', h('div', 'as-col',
        h('section', 'as-card', h('h3', null, 'Pedir um teste'), T.reqControls()),
        h('section', 'as-card', h('h3', null, 'O grupo'),
          pcs.length ? h('div', 'as-party', pcs.map((c) => { const d = c.d, l = A.hpLevel(T.D, d); return h('div', null, h('button', { class: 'rt-inv-n', onclick: () => { S.cid = c.id; T.go('ficha'); } }, h('b', null, d.name || 'Sem nome'), h('small', null, `${A.HP.find((x) => x[0] === l)[1]} · Determinação ${A.detOf(d)} (${d.dp}) · Assimilação ${d.ass} (${d.ap})`)), d.pend ? h('span', 'rt-tag bad', 'mutação') : null, btn('rt-chip', 'minus', 'Determinação', () => { hooks.loseDet(c, 1); redraw(); }, 'Tira 1 de Determinação')); })) : note('Nenhum personagem de jogador ainda.'),
          h('div', 'rt-row', btn('rt-btn ghost', 'rotate-ccw', 'Fim da cena', () => all((d) => A.endScene(T.D, d), 'Fim da cena: a Assimilação de todos volta.')), btn('rt-btn ghost', 'moon', 'Repouso completo', () => all((d) => A.rest(T.D, d), 'O grupo teve um repouso completo.')), btn('rt-btn ghost', 'bookmark', 'Nova sessão', () => all((d) => ({ ...d, us: { oc: 0, ev: 0 } }), 'Nova sessão: Ocupação e Evento marcante liberados.'))),
          h('div', 'rt-row', T.stepper(f.xp, (v) => { f.xp = A.clamp(v, 1, 20); redraw(); }), btn('rt-btn ghost', 'plus', 'Dar experiência a todos', () => all((d) => ({ ...d, xp: d.xp + f.xp, xpt: (d.xpt || 0) + f.xp }), `Todos ganharam ${f.xp} de experiência.`)))),
        h('section', 'as-card', h('h3', null, 'Dano'), note('Cada símbolo que sair, de qualquer tipo, vale 1 de dano.'), h('div', 'rt-row', [6, 10, 12].map((s, i) => h('label', 'rt-f inline', h('span', null, 'd' + s), T.stepper(f.d[i], (v) => { f.d[i] = A.clamp(v, 0, 20); redraw(); })))),
          h('div', 'rt-row', h('select', { class: 'rt-sel grow', 'aria-label': 'Quem sofre o dano', onchange: (e) => { S.target = e.target.value; } }, h('option', { value: '' }, 'Sem alvo'), T.infos().map((i) => h('option', { value: i.id, selected: tgt?.id === i.id }, i.name))), btn('rt-btn primary', 'dices', 'Rolar o dano', () => { hooks.damage(...f.d, T.info(api.get(S.target))); T.go('mesa'); }))),
        h('section', 'as-card', h('h3', null, 'Dificuldade do jogo'), note('Em conflito, você rola dados d12 a mais e escolhe com quais ficar.'), h('div', 'rt-seg', A.DIFJOGO.map(([n, v]) => h('button', { class: dj === v ? 'on' : '', title: v ? `+${v}d12` : 'Sem dados a mais', onclick: () => { T.putState({ asdj: v }); redraw(); } }, n)))),
        h('section', 'as-card', h('h3', null, 'Pôr uma criatura no mapa'), note('Criaturas não têm atributos: elas caem quando o objetivo de neutralizar é cumprido. Monte as que importam em Conflito.'), h('div', 'rt-row', h('input', { class: 'rt-in grow', value: f.n, maxLength: 40, placeholder: 'Ex.: Cão assimilado', oninput: (e) => (f.n = e.target.value) }), btn('rt-btn ghost', 'plus', 'Pôr', () => { if (!f.n.trim()) return api.toast('Dê um nome'); hooks.placeNpc({ n: f.n.trim() }); }), btn('rt-btn ghost', 'eye-off', 'Pôr escondida', () => { if (!f.n.trim()) return api.toast('Dê um nome'); hooks.placeNpc({ n: f.n.trim() }, true); })))),
      h('div', 'as-col',
        h('section', 'as-card', h('h3', null, 'Cartas de evento'), h('div', 'rt-row', [1, 2, 3].map((n) => btn('rt-btn ghost', 'shuffle', `Tirar ${n}`, () => { f.ev = A.drawEvents(T.D, n); redraw(); }))), evBox),
        h('section', 'as-card', h('h3', null, 'Ideias rápidas', h('small', null, 'criadas pelo RPGzitos')), h('div', 'rt-chips', T.D.ideias.map((l) => btn('rt-chip', 'sparkles', l.n, () => { f.idea = `${l.n}: ${A.pick(l.l)}`; redraw(); }))), f.idea && h('p', 'as-out', f.idea),
          h('h4', null, 'Perguntar ao acaso'), h('div', 'rt-row', [[6, 'Difícil'], [10, 'Talvez'], [12, 'Provável']].map(([s, n]) => btn('rt-btn ghost sm', 'dices', n, () => { f.orc = hooks.oracle(s); redraw(); }))), f.orc && h('p', 'as-out', f.orc)),
        T.sceneSection(), T.backupSection?.(), T.sessionSection()))));
  };

  // ------------------------------------------------------------ livro
  hooks.renderLivro = (body) => {
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const list = h('div', 'as-book');
    const L = [...T.D.livro.map((s) => ({ c: s.c, t: s.t, x: s.x })),
      { c: 'Consulta', t: 'Características', x: T.D.carac.map((q) => `${q.n} (${q.c}${q.r ? `, pede ${A.reqText(q.r)}` : ''}): ${q.x}`) },
      { c: 'Consulta', t: 'Traços de equipamento', x: T.D.tracos.map((q) => `${q.n}: ${q.x}`) },
      { c: 'Consulta', t: 'Artefatos assimilados', x: T.D.artefatos.map((a) => `${a.n} (${A.ESC[a.e].toLowerCase()}): ${a.t.map((t) => T.D.tracos.find((q) => q.id === t)?.n || t).join(', ')}`) },
      { c: 'Consulta', t: 'Obras de refúgio', x: T.D.refugio.obras.map((q) => `${q.n}: ${q.x}`) },
      { c: 'Consulta', t: 'Instintos, Conhecimentos e Práticas', x: [...A.INST, ...A.APT].map((q) => `${q.n}: ${q.x}`) }];
    const caps = [...new Set(L.map((s) => s.c))];
    const para = (s) => { const m = /^([^:.]{2,60}):\s+(.+)$/s.exec(s); return h('p', null, m ? [h('b', null, rich(m[1]), ': '), rich(m[2])] : rich(s)); };
    const draw = () => {
      const ws = norm(S.asQ || '').split(/\s+/).filter(Boolean);
      const hit = L.map((s) => ({ ...s, x: ws.length ? s.x.filter((p) => ws.every((w) => norm(`${s.t} ${p}`).includes(w))) : s.x })).filter((s) => s.x.length);
      list.replaceChildren(...(hit.length ? caps.map((c) => { const l = hit.filter((s) => s.c === c); return l.length ? h('section', { class: 'as-cap', id: 'as-cap-' + caps.indexOf(c) }, h('h2', null, c), l.map((s) => h('article', null, h('h3', null, s.t), s.x.map(para)))) : null; }).filter(Boolean) : [note('Nada encontrado.')]));
    };
    draw();
    fill(body, h('div', 'as-page as-livro', h('aside', 'as-toc', h('input', { class: 'rt-in', type: 'search', placeholder: 'Procurar nas regras', value: S.asQ || '', oninput: (e) => { S.asQ = e.target.value; draw(); } }), h('nav', { 'aria-label': 'Capítulos' }, caps.map((c, i) => h('button', { onclick: () => list.querySelector('#as-cap-' + i)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, c))), note('Resumo com palavras nossas. O texto completo está no livro Assimilação RPG.')), list));
  };
}
