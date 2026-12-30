// Assimilação: a aba Refúgio (abrigo do grupo, reservas, obras, semana e a região em volta).
import * as A from './rules.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

export function installRefugio(T, hooks) {
  const { h, S, ic, btn, fill } = T;
  const note = hooks.note;
  const gm = () => T.isGm();
  const cur = () => T.state().asrf || null;
  const redraw = () => setTimeout(() => S.tab === 'compendio' && T.renderTab(), 30);
  const edit = (fn) => { const r = clone(cur()); if (!r) return; fn(r); T.putState({ asrf: r }); redraw(); };

  // uma pilha de 4d10: cada jogador tira um dado; o que sobra em símbolos escolhe o resultado
  const pile = (title, tell) => {
    let dice = A.rollD(0, 4, 0);
    const box = h('div', 'rt-wiz');
    const m = T.modal(title, box);
    const draw = () => {
      const n = A.symbols(dice);
      box.replaceChildren(h('p', null, 'Cada jogador pode tirar um dado antes de você ler o resultado. Toque num dado para tirar.'),
        h('div', 'as-dice', dice.map((x, i) => h('button', { class: 'as-db kept', 'aria-label': 'Tirar este dado', onclick: () => { dice = dice.filter((_, j) => j !== i); draw(); } }, hooks.face(x)))),
        h('p', null, h('b', null, `${n} símbolo${n === 1 ? '' : 's'}: `), tell(dice, n).t),
        h('div', 'rt-row', btn('rt-btn primary', 'check', 'Aconteceu', () => { const r = tell(dice, n); m.close(); hooks.rollLoose(title, dice, { notes: [r.t] }); r.go?.(); }), btn('rt-btn ghost', 'dices', 'Rolar de novo', () => { dice = A.rollD(0, 4, 0); draw(); })));
    };
    draw();
  };
  hooks.crise = () => pile('Crise', (_, n) => ({ t: T.D.refugio.crises[A.band(n)] }));
  hooks.tragedia = () => pile('Tragédia', (_, n) => ({ t: T.D.refugio.tragedias[A.band(n)] }));
  hooks.doenca = () => pile('Doença', (dice) => { const s = A.sickness(dice); const d = T.D.refugio.doencas[s.i], k = A.SICK[s.f]; return { t: `${d[0]}, ${k[0].toLowerCase()}. Dificuldade ${k[1]} para tratar; mantém ${k[2]} dado${k[2] > 1 ? 's' : ''} a menos em testes com ${d[1]}.` }; });

  const meter = (v, set, label) => h('span', { class: 'as-meter', role: 'group', 'aria-label': label }, Array.from({ length: 6 }, (_, i) => h('button', { class: i < v ? 'on' : '', disabled: !set, 'aria-label': `${label} ${i + 1}`, onclick: () => set(v === i + 1 ? i : i + 1) })));

  hooks.renderCompendio = (body) => {
    const r = cur();
    if (!r || (r.hid && !gm())) return fill(body, h('div', 'as-page', h('div', 'as-empty', ic('tent', 'md'), h('b', null, gm() ? 'Nenhum refúgio ainda.' : 'O grupo ainda não tem um refúgio.'), h('span', null, 'O refúgio guarda reservas, obras e gente. A cada semana ele consome recursos, e o que falta vira crise.'), gm() && btn('rt-btn primary', 'plus', 'Fundar um refúgio', () => { T.putState({ asrf: A.newRefuge() }); redraw(); }))));
    const D = T.D, g = gm(), rf = D.refugio;
    const full = A.RES.reduce((s, k) => s + r.res[k], 0);
    const stat = (list, o, set) => list.map((c) => h('div', { class: 'as-stat', title: c.x }, h('div', null, h('b', null, c.n), h('small', null, c.l[o[c.id]])), meter(o[c.id], g ? (v) => set(c.id, v) : null, c.n)));
    const txt = (o, k, ph, max, set, rows) => (g ? h(rows ? 'textarea' : 'input', { class: 'rt-in', ...(rows ? { rows } : {}), value: o[k], maxLength: max, placeholder: ph, 'aria-label': ph, onchange: (e) => set(e.target.value) }) : o[k] ? h('p', null, o[k]) : null);
    const lvl = rf.nivel[r.niv] || rf.nivel[3];
    fill(body, h('div', 'as-page',
      h('header', 'as-ph', h('div', null, h('small', 'as-kick', `Semana ${r.sem + 1}`), g ? h('input', { class: 'rt-in as-title', value: r.n, maxLength: 60, 'aria-label': 'Nome do refúgio', onchange: (e) => edit((x) => { x.n = e.target.value.trim() || x.n; }) }) : h('h2', null, r.n)),
        g && h('div', 'rt-row', btn('rt-btn primary', 'skip-forward', 'Passar uma semana', () => {
          const w = A.week(r);
          T.putState({ asrf: w.r });
          T.note(`${r.n}, fim da semana ${w.r.sem}. ${w.crise.length ? `Perigo de crise: ${w.crise.join(', ')}.` : 'Nada faltou.'}`, 'narr');
          if (w.crise.length) hooks.crise();
          redraw();
        }, 'Consome água, alimento e madeira de acordo com a População'), btn('rt-btn ghost' + (r.hid ? ' on' : ''), r.hid ? 'eye-off' : 'eye', r.hid ? 'Escondido' : 'Visível', () => edit((x) => { if (x.hid) delete x.hid; else x.hid = 1; }), 'Se os jogadores veem esta página'), btn('rt-btn ghost danger', 'trash-2', 'Apagar', async () => { if (await window.askConfirm(`Apagar "${r.n}" e a região?\n\nNão dá para desfazer.`, { ok: 'Apagar', danger: true })) { T.putState({ asrf: null }); redraw(); } }))),
      h('div', 'as-cols',
        h('div', 'as-col',
          h('section', 'as-card', h('h3', null, 'O refúgio', h('small', null, `${lvl[0]}: ${A.refugePts(r)} pontos (referência ${lvl[1]})`)),
            g && h('label', 'rt-f inline', h('span', null, 'Nível'), h('select', { class: 'rt-sel', onchange: (e) => edit((x) => { x.niv = +e.target.value; }) }, rf.nivel.map(([n, p], i) => h('option', { value: i, selected: i === r.niv }, `${n} (${p} pontos)`)))),
            stat(rf.c, r, (k, v) => edit((x) => { x[k] = v; })),
            h('div', 'as-g2', h('div', 'as-num', h('b', null, 'População'), g ? h('span', null, T.stepper(r.pop[0], (v) => edit((x) => { x.pop[0] = A.clamp(v, 0, 999); })), ' de ', T.stepper(r.pop[1], (v) => edit((x) => { x.pop[1] = A.clamp(v, 0, 999); }))) : h('span', null, `${r.pop[0]} de ${r.pop[1]}`)), h('div', 'as-num', h('b', null, 'Mobilidade'), g ? T.stepper(r.mob, (v) => edit((x) => { x.mob = A.clamp(v, 0, 99); })) : h('span', null, r.mob))),
            txt(r, 'x', 'Como é o lugar, quem manda, o que falta', 2000, (v) => edit((x) => { x.x = v; }), 4)),
          h('section', 'as-card', h('h3', null, 'Obras'), r.obras.map((o, i) => h('div', 'as-obra' + (o.po >= o.tot ? ' ok' : ''), h('div', null, h('b', null, o.n), h('small', null, o.po >= o.tot ? 'Pronta' : `${o.po} de ${o.tot} pontos de obra`), h('p', null, rf.obras.find((q) => q.n === o.n)?.x || '')), g && h('div', 'rt-row', T.stepper(o.po, (v) => edit((x) => { x.obras[i].po = A.clamp(v, 0, 999); }), 'Pontos feitos'), h('small', 'muted', 'de'), T.stepper(o.tot, (v) => edit((x) => { x.obras[i].tot = A.clamp(v, 1, 999); }), 'Pontos necessários'), btn('rt-ib', 'x', null, () => edit((x) => x.obras.splice(i, 1)), 'Tirar')))),
            !r.obras.length ? note('Nada construído ainda.') : null,
            g && h('select', { class: 'rt-sel', 'aria-label': 'Começar uma obra', onchange: (e) => e.target.value && edit((x) => x.obras.push({ n: e.target.value, po: 0, tot: 10 })) }, h('option', { value: '' }, 'Começar uma obra…'), rf.obras.map((o) => h('option', { value: o.n, title: o.x }, o.n))))),
        h('div', 'as-col',
          h('section', 'as-card', h('h3', null, 'Reservas', h('small', r.rmax < full ? 'bad' : '', `${full} de ${r.rmax}`)), g && h('label', 'rt-f inline', h('span', null, 'Espaço total'), T.stepper(r.rmax, (v) => edit((x) => { x.rmax = A.clamp(v, 0, 9999); }))),
            h('div', 'as-resg', rf.rec.map(([k, n]) => h('div', { class: 'as-rc' + (r.res[k] ? '' : ' zero') + (['agua', 'alim', 'made'].includes(k) && r.res[k] < r.pop[0] ? ' low' : '') }, h('span', null, n), g ? T.stepper(r.res[k], (v) => edit((x) => { x.res[k] = A.clamp(v, 0, 9999); })) : h('b', null, r.res[k])))),
            note(`Por semana gasta ${r.pop[0]} de Água, Alimento e Madeira. Em destaque, o que não chega até a próxima.`)),
          h('section', 'as-card', h('h3', null, 'Região'), txt(r.rg, 'n', 'Nome da região', 60, (v) => edit((x) => { x.rg.n = v; })),
            g ? h('label', 'rt-f inline', h('span', null, 'Bioma'), h('select', { class: 'rt-sel', onchange: (e) => edit((x) => { x.rg.bio = e.target.value; }) }, D.regiao.biomas.map((b) => h('option', { value: b, selected: b === r.rg.bio }, b)))) : h('p', 'muted', r.rg.bio),
            stat(D.regiao.c, r.rg, (k, v) => edit((x) => { x.rg[k] = v; })), txt(r.rg, 'x', 'Ruínas, perigos e boatos', 2000, (v) => edit((x) => { x.rg.x = v; }), 4),
            r.def < r.rg.per ? h('p', 'as-warn', 'A Defesa está abaixo do Perigo da região: há risco de crise toda semana.') : null),
          g && h('section', 'as-card', h('h3', null, 'Sorteios'), h('div', 'rt-row', btn('rt-btn ghost', 'flame', 'Crise', hooks.crise), btn('rt-btn ghost', 'heart-crack', 'Tragédia', hooks.tragedia), btn('rt-btn ghost', 'activity', 'Doença', hooks.doenca)))))));
  };
}
