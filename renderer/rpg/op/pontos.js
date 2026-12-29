// Ordem Paranormal: a investigação detalhada, dentro do quadro. Um ponto de investigação é um cartão do quadro de pistas;
// a tela "Investigação" mostra os pontos do quadro aberto com o quadro de informações de cada um. O jogador escolhe a
// perícia e rola; a DT só aparece para o Mestre, que decide o que cada um passa a ver.
import * as O from './rules.js';
import { installQuadro } from '../op2/quadro.js';
import { cleanPi, piSkills, piPend, rowSeen, rowShow, rowHold, rowHide } from './pontos-dados.js';

export const PONTO = 'Investigação';
const LOOK = {
  percepcao: ['#a9e8ae', 'eye'], investigacao: ['#ecdf9f', 'search'], medicina: ['#b5b0cf', 'activity'], ocultismo: ['#d5abca', 'moon'], tecnologia: ['#a0c8e2', 'server'], ciencias: ['#a2d8d2', 'book'],
  atualidades: ['#bcc6cf', 'scroll'], intuicao: ['#f5cba9', 'brain'], diplomacia: ['#efb4ad', 'message-square'], enganacao: ['#e2b3c4', 'user'], intimidacao: ['#e0a59a', 'flame'], crime: ['#c9c2a6', 'lock'],
  sobrevivencia: ['#c3d89c', 'tent'], religiao: ['#e6d3a3', 'sparkles'], tatica: ['#b9c7a0', 'crosshair'], vontade: ['#cfc4ea', 'shield'],
};
const look = (sk) => (sk ? LOOK[sk] || ['#d9d0bd', 'dices'] : ['#e4ddcc', 'eye']);
const nm = (sk) => (sk ? O.SK_BY[sk]?.n || sk : 'Sem teste');

export function installPontos(T, hooks, B) {
  const { h, api, S, ic, btn, me, fill } = T;
  const gm = () => T.isGm();
  const QD = installQuadro(T, { gm, btn });
  const fld = (label, node, cls = '') => h('label', 'op-fld ' + cls, h('span', null, label), node);
  const piOf = (e) => B.clean(e.cl).pi;
  const pontos = () => B.visible().filter((e) => piOf(e));
  const daqui = () => pontos().filter((e) => B.bdOf(e) === B.curBd());
  const rolls = (e) => T.recs('rpgr').filter((r) => !r.del && r.d?.pt === e.id && r.uid && Number.isFinite(r.d.total)).map((r) => ({ uid: r.uid, sk: r.d.sk, total: r.d.total, ts: r.ts || 0 }));
  const pend = (e) => piPend(piOf(e), rolls(e));
  const nome = (uid) => T.chars().find((c) => c.uid === uid && c.d.on)?.d.name || T.chars().find((c) => c.uid === uid)?.d.name || T.userName(uid);
  const uidsDaMesa = () => T.playerList().map((p) => p.uid);

  // muda uma informação do ponto, sempre a partir do que está gravado agora
  const setRow = (id, i, fn, patch = {}) => {
    const e = api.get(id), p = e && !e.del && piOf(e);
    if (!p?.rows[i]) return;
    B.put(e, {}, { ...patch, pi: { ...p, rows: p.rows.map((r, j) => (j === i ? fn(r) : r)) } });
  };
  const mostrar = (e, i, uid = '') => {
    setRow(e.id, i, (r) => rowShow(r, uid), { st: 'rev' }); // mostrar uma pista de um ponto escondido mostra o ponto
    T.note(uid ? `${nome(uid)} descobriu algo em "${e.title}".` : `Todos descobriram algo em "${e.title}".`, 'sys');
  };
  const segurar = (e, i, uid) => setRow(e.id, i, (r) => rowHold(r, uid));
  const esconder = (e, i) => { const p = piOf(e).rows[i]; setRow(e.id, i, (r) => rowHide(r, rolls(e).filter((x) => x.sk === p.sk && x.total >= p.df).map((x) => x.uid))); };
  const visivel = (e, on) => B.put(api.get(e.id), {}, { st: on ? 'rev' : 'hid' });

  // ------------------------------------------------------------ o teste do jogador
  const usadas = (e) => { const lt = B.clean(e.cl).lt || 0; return new Set(rolls(e).filter((r) => r.uid === me.id && r.ts > lt).map((r) => r.sk)); };
  function testar(e, sk) {
    const c = T.myChar();
    if (!c) return api.toast('Crie ou escolha o seu agente na aba Ficha');
    if (usadas(e).has(sk)) return api.toast('Você já usou esta perícia aqui');
    const s = O.derive(c.d).sk[sk];
    if (!s) return;
    if (!s.can) return api.toast(`${s.n} só pode ser usada por quem é treinado`);
    const parts = [];
    if (s.grau) parts.push({ l: O.GRAUS[s.grau], v: O.grauBonus(s.grau) });
    const resto = s.bonus - (s.grau ? O.grauBonus(s.grau) : 0);
    if (resto) parts.push({ l: 'Outros', v: resto });
    S.mod.df = '';
    const d = hooks.roll20({ label: `${e.title} · ${s.n}`, sub: (p) => `${O.AT_BY[s.at].s} ${p.dice.length}d20${p.worst ? ' (pior)' : ''}`, n: s.dice, parts, tok: T.infos().find((i) => i.char?.id === c.id) || null });
    Object.assign(d, { pt: e.id, sk });
    T.log(d, false);
    T.renderDock?.();
    T.renderTab();
  }
  function interagir(e) {
    const i = h('input', { class: 'rt-in', maxLength: 200, placeholder: 'Ex.: abro a gaveta e procuro um fundo falso' });
    const go = () => { const x = i.value.trim(); if (!x) return; m.close(); T.log({ t: 'note', who: nome(me.id), text: `em "${e.title}": ${x}` }, false); api.toast('O Mestre recebeu a sua ação no registro da mesa'); };
    i.onkeydown = (ev) => { if (ev.key === 'Enter') go(); };
    const m = T.modal('O que você faz?', h('div', 'rt-wiz', i, h('div', 'rt-row', btn('rt-btn primary', 'check', 'Fazer', go))));
    i.focus();
  }

  // ------------------------------------------------------------ montar o ponto (Mestre)
  function edit(e = null) {
    const cl0 = B.clean(e?.cl), p0 = JSON.parse(JSON.stringify(cl0.pi || { gx: '', rows: [{ sk: 'investigacao', df: 15, x: '' }], imgs: [] }));
    const v = { title: e?.title || '', text: e?.text || '', bd: e ? cl0.bd || 'main' : B.curBd(), gp: cl0.gp, st: e ? cl0.st : 'hid', ...p0 };
    const box = h('div', 'op-hbform op-clform');
    const m = T.modal(e ? 'Editar ponto de investigação' : 'Novo ponto de investigação', box, { wide: true });
    m.el.classList.add('op-hbov');
    const draw = () => {
      const top = box.querySelector('.op-hbscroll')?.scrollTop || 0;
      fill(box, h('div', 'op-hbscroll o2-poif',
        h('div', 'op-row2', fld('Nome', h('input', { class: 'rt-in', value: v.title, maxLength: 80, placeholder: 'Ex.: Escrivaninha do diretor', oninput: (ev) => (v.title = ev.target.value) }), 'grow'),
          fld('Quadro', h('select', { class: 'rt-sel', onchange: (ev) => (v.bd = ev.target.value) }, B.boardsOf().map((b) => h('option', { value: b.id, selected: v.bd === b.id }, b.name)))),
          fld('Grupo (opcional)', h('input', { class: 'rt-in', maxLength: 30, value: v.gp, placeholder: 'Ex.: Escritório', oninput: (ev) => (v.gp = ev.target.value) }))),
        fld('Descrição (o que todos veem)', h('textarea', { class: 'rt-in', rows: 2, maxLength: 600, oninput: (ev) => (v.text = ev.target.value) }, v.text)),
        h('div', 'op-fld', h('span', null, 'Informações: a perícia, a dificuldade (só você vê) e o que se descobre'),
          v.rows.map((r, i) => h('div', 'o2-poirow',
            h('select', { class: 'rt-sel', 'aria-label': 'Perícia', onchange: (ev) => { r.sk = ev.target.value; draw(); } }, h('option', { value: '', selected: !r.sk }, 'Sem teste: eu mostro'), O.SK.map(([id, n]) => h('option', { value: id, selected: r.sk === id }, n))),
            h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 99, value: r.sk ? r.df : '', disabled: !r.sk, title: 'DT do teste', 'aria-label': 'DT', placeholder: 'DT', oninput: (ev) => (r.df = O.clamp(O.int(ev.target.value), 0, 99)) }),
            h('textarea', { class: 'rt-in', rows: 2, maxLength: 800, placeholder: 'O que se descobre', oninput: (ev) => (r.x = ev.target.value) }, r.x),
            btn('rt-ib', 'x', null, () => { v.rows.splice(i, 1); draw(); }, 'Tirar esta informação'),
            h('label', 'o2-qctx', ic('lock'), h('input', { class: 'rt-in', value: r.ctx || '', maxLength: 120, placeholder: 'Só depois de… (opcional)', title: 'A perícia só aparece para os jogadores quando você abrir o cadeado', oninput: (ev) => (r.ctx = ev.target.value) })), QD.filesForm(r, draw))),
          v.rows.length < 12 ? h('div', null, btn('rt-btn ghost sm', 'plus', 'Informação', () => { v.rows.push({ sk: v.rows.at(-1)?.sk ?? 'investigacao', df: v.rows.at(-1)?.df || 15, x: '' }); draw(); })) : null),
        QD.imgsForm(v, draw),
        fld('Notas do Mestre (só você vê)', h('textarea', { class: 'rt-in', rows: 3, maxLength: 3000, placeholder: 'O que é de verdade, perigos, itens escondidos', oninput: (ev) => (v.gx = ev.target.value) }, v.gx)),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.st === 'rev', onchange: (ev) => (v.st = ev.target.checked ? 'rev' : 'hid') }), 'Os jogadores veem este ponto (sem as informações, que você mostra depois)')),
      h('div', 'op-hbfoot',
        e && btn('rt-btn ghost danger', 'trash-2', 'Apagar', async () => { if (await window.askConfirm(`Apagar o ponto "${e.title}"?`, { ok: 'Apagar', danger: true })) { m.close(); api.put({ k: 'rpgd', id: e.id, cp: S.cp, del: true }); T.renderTab(); } }),
        h('span', 'grow'), btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()), btn('rt-btn primary', 'check', 'Salvar', salvar)));
      box.querySelector('.op-hbscroll').scrollTop = top;
    };
    function salvar() {
      const title = v.title.trim().slice(0, 80);
      if (!title) return api.toast('Dê um nome ao ponto');
      const now = e && api.get(e.id), was = B.clean(now?.cl), wasRows = was.pi?.rows || [];
      // o que foi mostrado enquanto a janela estava aberta continua valendo (mesma perícia e mesmo texto)
      const rows = v.rows.map((r) => { const o = wasRows.find((y) => y.sk === r.sk && y.x === r.x); if (!o) return r; const { all, to, sg, ...x } = r; return { ...x, ...(o.all ? { all: 1 } : {}), ...(o.to ? { to: o.to } : {}), ...(o.sg ? { sg: o.sg } : {}) }; });
      const cl = B.clean({ ...(now ? was : { x: -1, y: -1 }), cat: PONTO, st: v.st, bd: v.bd, gp: v.gp, pi: { gx: v.gx, rows, imgs: v.imgs } });
      const rec = { k: 'rpgd', id: e?.id || 'rpgd:' + O.rid(10), cp: S.cp, t: 'pista', n: 0, title, text: v.text.slice(0, 600), rev: cl.st === 'rev', to: [], ts: e?.ts || Date.now(), cl };
      if (JSON.stringify(rec).length > 11500) return api.toast('Texto demais para um ponto só: divida em dois');
      api.put(rec);
      m.close();
      T.renderTab();
    }
    draw();
  }

  // ------------------------------------------------------------ peças
  const chip = (sk) => { const [k, icon] = look(sk); return h('span', { class: 'o2-skchip', style: { '--k': k } }, ic(icon), nm(sk)); };
  const vistas = (e) => piOf(e).rows.filter((r) => rowSeen(r, me.id));
  // o que entra no cartão do quadro de pistas
  const resumo = (e) => {
    const p = piOf(e), sks = gm() ? [...new Set(p.rows.map((r) => r.sk).filter(Boolean))] : piSkills(p), n = gm() ? pend(e).length : 0;
    return [sks.length ? h('div', 'o2-poisks v-livro', sks.slice(0, 6).map(chip), sks.length > 6 ? h('small', null, `+${sks.length - 6}`) : null) : null,
      h('small', 'op-pt-n', gm() ? `${p.rows.filter((r) => r.all || r.to?.length).length} de ${p.rows.length} informações mostradas` : vistas(e).length ? `Você descobriu ${vistas(e).length}` : 'Nada descoberto ainda'),
      n ? h('b', 'op-pt-w', `${n} esperando você`) : null];
  };
  const abrir = (e) => { S.invModo = 'pts'; S.invPt = e?.id || ''; T.invFull?.(false); T.renderTab(); };
  // Quadro | Investigação
  const troca = () => (gm() || pontos().length ? h('div', { class: 'op-seg op-invmodo', role: 'group', 'aria-label': 'O que ver' }, [['', 'Quadro de pistas', 'link'], ['pts', PONTO, 'search']].map(([id, l, icon]) => h('button', { type: 'button', class: 'op-segb' + ((S.invModo || '') === id ? ' on' : ''), 'aria-pressed': String((S.invModo || '') === id), onclick: () => { S.invModo = id; S.invPt = ''; if (id) T.invFull?.(false); T.renderTab(); } }, ic(icon), l, id && gm() && total() ? h('em', null, String(total())) : null))) : null);
  const total = () => pontos().reduce((n, e) => n + pend(e).length, 0);

  const decide = (e, x) => [btn('rt-chip on', 'eye', 'Mostrar', () => mostrar(e, x.i, x.uid), `Só ${nome(x.uid)} passa a ver`), btn('rt-chip', 'eye-off', 'Segurar', () => segurar(e, x.i, x.uid), 'Não mostra. Você pode mostrar depois')];
  function linha(e, p, i, pd) {
    const r = p.rows[i], [k, icon] = look(r.sk), on = r.all || r.to?.length;
    const mine = pd.filter((x) => x.i === i), rest = r.all ? [] : uidsDaMesa().filter((u) => !r.to?.includes(u) && !mine.some((x) => x.uid === u));
    return h('div', { class: 'o2-info' + (gm() ? (on && B.st(e) === 'rev' ? ' shown' : ' hidden') + (mine.length ? ' pend' : '') : ''), style: { '--k': k } },
      h('span', 'o2-info-k', h('span', null, ic(icon), nm(r.sk)),
        gm() && r.ctx ? h('button', { type: 'button', class: 'o2-qlock' + (r.un ? ' un' : ''), title: r.un ? 'Aberto: os jogadores podem usar esta perícia aqui. Clique para trancar' : 'Trancado: falta o contexto. Clique para abrir', onclick: () => setRow(e.id, i, ({ un, ...y }) => (un ? y : { ...y, un: 1 })) }, ic(r.un ? 'check' : 'lock'), r.ctx) : null),
      gm() ? h('b', { class: 'o2-info-dt', title: 'DT: só você vê' }, r.sk ? r.df : '') : null,
      h('div', 'o2-info-x', r.x ? h('span', null, T.rico ? T.rico(r.x) : r.x) : null, QD.files(r.fs),
        gm() ? h('div', 'o2-qctl',
          r.all ? h('span', 'rt-tag ok', 'Todos veem') : (r.to || []).map((u) => h('span', 'rt-tag', `${nome(u)} vê`)),
          mine.map((x) => h('span', 'o2-qpend', h('b', null, `${nome(x.uid)} alcançou`), decide(e, x))),
          !r.all ? btn('rt-chip', 'users', 'A todos', () => mostrar(e, i), 'Mostra para todos, com ou sem teste') : null,
          rest.length ? h('select', { class: 'rt-sel', 'aria-label': 'Mostrar só para um jogador', onchange: (ev) => ev.target.value && mostrar(e, i, ev.target.value) }, h('option', { value: '' }, 'Só para…'), rest.map((u) => h('option', { value: u }, nome(u)))) : null,
          on ? btn('rt-chip', 'eye-off', 'Esconder', () => esconder(e, i), 'Tira do quadro de quem via') : null) : null));
  }
  function cartao(e) {
    const p = piOf(e), pd = gm() ? pend(e) : [], hid = B.st(e) !== 'rev', bdHid = B.bdHidden(B.bdOf(e));
    const c = gm() ? null : T.myChar(), der = c && O.derive(c.d), ja = gm() ? null : usadas(e);
    const rows = p.rows.map((r, i) => i).filter((i) => gm() || rowSeen(p.rows[i], me.id));
    const put = (patch) => { const e2 = api.get(e.id); if ('hid' in patch && !patch.hid) patch = { ...patch, st: 'rev' }; const { hid: _, st, ...x } = patch; B.put(e2, {}, { ...(st ? { st } : {}), pi: { ...piOf(e2), ...x } }); };
    return h('article', { class: 'o2-poi' + (hid ? ' hid' : '') + (S.invPt === e.id ? ' sel' : ''), 'data-id': e.id },
      gm() ? h('button', { type: 'button', class: 'o2-poivis' + (!hid && bdHid ? ' espera' : ''), title: hid ? 'Clique para mostrar este ponto aos jogadores' : 'Clique para esconder este ponto dos jogadores', onclick: () => visivel(e, hid) }, ic(hid ? 'eye-off' : 'eye'), h('b', null, hid ? 'Escondido dos jogadores' : bdHid ? 'Aparece quando você abrir o quadro' : 'Os jogadores veem'), h('span', null, hid ? 'Mostrar' : 'Esconder')) : null,
      h('header', null, h('div', null, h('b', null, e.title), e.text ? h('p', null, e.text) : null)),
      QD.imgs({ title: e.title, hid: gm() && hid, imgs: p.imgs }, put),
      c && piSkills(p).length ? h('div', 'op-pt-sks', h('small', null, 'Escolha uma perícia e role. O Mestre conta o que você descobre.'), h('div', 'o2-poisks', piSkills(p).map((sk) => {
        const s = der.sk[sk], [k, icon] = look(sk);
        if (!s) return null;
        return h('button', { type: 'button', class: 'o2-skchip op-pt-sk', style: { '--k': k }, disabled: ja.has(sk) || !s.can, title: ja.has(sk) ? 'Você já usou esta perícia aqui' : s.can ? `Rolar ${s.n}` : 'Só para quem é treinado', onclick: () => testar(e, sk) }, ic(ja.has(sk) ? 'check' : icon), s.n, h('em', null, `${Math.max(1, s.dice)}d20${s.bonus ? (s.bonus > 0 ? '+' : '') + s.bonus : ''}`));
      }))) : null,
      !gm() && !c ? h('p', 'muted', 'Crie ou escolha o seu agente na aba Ficha para investigar.') : null,
      rows.length ? h('div', 'o2-poirows', rows.map((i) => linha(e, p, i, pd))) : h('p', 'muted', gm() ? 'Sem informações ainda. Use Editar.' : 'Você ainda não descobriu nada aqui.'),
      gm() && p.gx ? h('div', 'o2-poigx', ic('book'), h('div', null, h('small', null, 'Só o Mestre vê'), p.gx)) : null,
      h('div', 'o2-acts', gm() ? [btn('rt-chip', 'pencil', 'Editar', () => edit(api.get(e.id))),
        rolls(e).some((r) => r.ts > (B.clean(e.cl).lt || 0)) ? btn('rt-chip', 'rotate-ccw', 'Liberar novas tentativas', () => { B.put(api.get(e.id), {}, { lt: Date.now() }); api.toast('Todos podem tentar de novo neste ponto'); }, 'Cada agente usa cada perícia uma vez por ponto, até você liberar') : null]
        : btn('rt-chip', 'sparkles', 'Interagir', () => interagir(e), 'Descreva uma ação neste ponto')));
  }

  // ------------------------------------------------------------ a tela
  function render(body, { bar, title }) {
    const l = daqui();
    const pd = gm() ? l.flatMap((e) => pend(e).map((x) => ({ e, ...x }))) : [];
    QD.preload(l.map((e) => { const p = piOf(e); return { imgs: p.imgs.filter((x) => !x.hid), rows: p.rows.filter((r) => rowSeen(r, me.id)) }; }));
    const esc = l.filter((e) => B.st(e) !== 'rev');
    const side = h('aside', 'o2-invside',
      pd.length ? h('section', 'o2-card hot o2-qwait', h('h3', null, 'Esperando você ', h('small', 'muted', String(pd.length))), pd.map((x) => { const r = piOf(x.e).rows[x.i]; return h('div', 'o2-istep', h('small', null, h('b', null, nome(x.uid)), ` · ${x.e.title} · ${nm(r.sk)} DT ${r.df}`, r.ctx && !r.un ? h('em', null, ic('lock'), r.ctx) : null), h('span', null, (r.x || 'Imagem ou áudio').slice(0, 140) + (r.x.length > 140 ? '…' : '')), h('div', 'o2-acts', decide(x.e, x), btn('rt-chip', 'users', 'A todos', () => mostrar(x.e, x.i)))); })) : null,
      gm() ? h('section', 'o2-card', h('h3', null, 'O que cada um sabe'), T.playerList().length ? T.playerList().map(({ uid }) => { const sabe = l.flatMap((e) => piOf(e).rows.filter((r) => rowSeen(r, uid)).map((r) => [e, r])); return h('details', 'o2-pcclues', h('summary', null, h('b', null, nome(uid)), h('small', 'muted', ` ${sabe.length}`)), sabe.map(([e, r]) => h('div', 'o2-clue', h('small', null, e.title), r.x || 'Imagem ou áudio'))); }) : h('p', 'muted', 'Ninguém tem ficha ainda.'))
        : h('section', 'o2-card', h('h3', null, 'Minhas descobertas'), (() => { const s = l.flatMap((e) => vistas(e).map((r) => [e, r])); return s.length ? h('div', 'o2-clues', s.map(([e, r]) => h('div', 'o2-clue', h('small', null, e.title), r.x || 'Veja no cartão.'))) : h('p', 'muted', 'Investigue os pontos para juntar descobertas.'); })()));
    const old = body.querySelector('.op-pts')?.scrollTop || 0;
    const root = h('div', 'op-pts v-livro',
      h('div', 'o2-invhead', h('b', 'op-inv-title ro', title || 'Investigação'), troca(),
        gm() ? h('div', 'o2-acts', btn('rt-btn primary sm', 'plus', 'Ponto de investigação', () => edit()),
          esc.length ? btn('rt-btn ghost sm', 'eye', esc.length === 1 ? 'Mostrar o ponto escondido' : `Mostrar os ${esc.length} escondidos`, () => esc.forEach((e) => visivel(e, true)), 'Os jogadores veem os pontos, sem as informações') : null,
          btn('rt-btn ghost sm', 'screen-share', 'Chamar todos', () => { if (B.bdHidden(B.curBd())) return api.toast('Este quadro está escondido dos jogadores. Mostre o quadro antes'); api.send({ t: 'goto', tab: 'invest', bd: B.curBd(), pt: 1 }); api.toast('Os jogadores foram levados para a investigação'); })) : null),
      bar || null,
      h('div', 'o2-invgrid', h('div', 'o2-pois' + (l.length ? '' : ' vazio'), l.length ? l.map(cartao) : h('div', 'op-pts-vazio', ic('search'), h('b', null, gm() ? 'Monte a investigação deste quadro' : 'Nada para investigar ainda'), h('span', null, gm() ? 'Cada ponto é um lugar, objeto ou pessoa, com as perícias, as dificuldades e o que se descobre. Ele também aparece como cartão no quadro de pistas.' : 'Quando o Mestre mostrar um ponto, ele aparece aqui.'))), side));
    fill(body, root);
    root.scrollTop = old;
    if (S.invPt && S.invPtFoi !== S.invPt) { S.invPtFoi = S.invPt; const el = [...root.querySelectorAll('.o2-poi')].find((x) => x.dataset.id === S.invPt); if (el) root.scrollTop += el.getBoundingClientRect().top - root.getBoundingClientRect().top - 12; }
    if (!S.invPt) S.invPtFoi = '';
  }
  // na janela da pista (Diário): o que já foi descoberto
  const extra = (e) => { const p = piOf(e), l = p.rows.filter((r) => (gm() ? r.all || r.to?.length : rowSeen(r, me.id))); return [l.length ? h('div', 'op-clue-fs op-hand-fs', l.map((r) => h('div', 'op-clue-f', h('b', null, nm(r.sk) + ': '), r.x, QD.files(r.fs)))) : h('small', 'muted', 'Nada descoberto ainda.')]; };
  return { edit, render, resumo, abrir, troca, total, visivel, extra };
}
