// Assimilação: o que a mesa do Ordem tem e aqui segue as regras daqui: menu rápido da criatura, descanso na barra do mapa,
// ataque pelo painel, itens à mão, investigação e o arsenal da missão.
import * as A from './rules.js';
import { installInvest } from '../op/invest.js';
import { regrasAssim } from './investigar.js';

const metros = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) * 1.5;
const ATAQUES = [['swords', 'Com arma', 'pot', 'arm', 'Potência e Armas. Com um item Ágil, pode ser Reação'], ['flame', 'Sem arma', 'pot', 'atl', 'Potência e Atletismo'], ['crosshair', 'De longe', 'per', 'arm', 'Percepção e Armas']];

export function installMesaAssim(T, hooks) {
  const { h, api, S, ic, btn } = T;
  const gm = () => T.isGm();
  const fileImg = (id, uid, cls, alt) => { const i = h('img', { class: cls, alt: alt || '', hidden: true }); api.fileUrl(id, uid).then((u) => u && ((i.src = u), (i.hidden = false))); return i; };
  installInvest(T, hooks, { fileImg }, regrasAssim(T, hooks));

  // ------------------------------------------------------------ painel da mesa
  // escolhe a combinação do ataque; o Instinto pode mudar conforme a pessoa descreve a ação
  hooks.atacar = (c, target) => {
    const o = hooks.asT(), me = T.infos().find((i) => i.char?.id === c.id);
    return h('div', 'as-bl', h('label', null, 'Atacar'), h('div', 'rt-chips',
      ATAQUES.map(([icon, n, inst, apt, x]) => btn('rt-chip' + (!o.instinto && o.inst === inst && o.apt === apt ? ' on' : ''), icon, n, () => { Object.assign(o, { inst, apt, instinto: false }); T.renderDock(); }, `${x}. É uma sugestão: mude abaixo se a ação pedir`)),
      target ? h('span', 'rt-tgt', ic('target'), target.name, me && me.id !== target.id ? ` · ${metros(me, target).toLocaleString('pt-BR')} m` : '') : h('span', 'muted', gm() ? 'botão direito num token para mirar' : 'clique num inimigo para mirar')));
  };
  hooks.maos = (c) => {
    const l = c.d.inv.map((it, i) => [it, i]).filter(([it]) => it.on);
    return h('div', 'rt-chips as-maos', l.length ? l.map(([it, i]) => btn('rt-chip', 'shirt', it.n, () => hooks.itemDialog(c, i, T.canEditChar(c)), `${A.QUAL[it.ql]}. Abrir o item`)) : h('small', 'muted', 'Nada à mão.'));
  };

  // ------------------------------------------------------------ menu rápido de uma criatura (Mestre)
  hooks.tokQuick = (inf, close) => {
    const q = (S.asQuick ||= { n: '', d: [0, 2, 0] });
    const again = () => T.refreshSel();
    const foes = T.infos().filter((i) => i.id !== inf.id && T.tokVisible(i.tok) && !i.down && (inf.side === 'e' ? i.side !== 'e' : i.side === 'e')).sort((a, b) => metros(inf, a) - metros(inf, b)).slice(0, 8);
    const tgt = T.infos().find((i) => i.id === S.target && i.id !== inf.id) || null;
    const num = h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 999, value: q.n, placeholder: '0', 'aria-label': 'Quantos pontos', oninput: (e) => (q.n = e.target.value) });
    const hit = (s) => {
      const v = A.clamp(A.int(num.value), 0, 999), cur = T.info(api.get(inf.id));
      if (!v) return api.toast('Escreva quantos pontos');
      if (!cur) return close();
      hooks.setVital(cur, 'pv', cur.pv - s * v);
      T.note(s > 0 ? `${cur.name} perdeu ${v} de resistência.` : `${cur.name} recuperou ${v} de resistência.`, 'sys', cur.id);
      q.n = '';
      again();
    };
    num.onkeydown = (e) => { if (e.key === 'Enter') hit(1); };
    return [
      h('div', 'rt-quick-h', h('b', null, inf.name), h('span', 'muted', `${inf.mon?.am ? 'Falta' : 'Resistência'} ${inf.pv}/${inf.pvMax}`), btn('rt-ib', 'x', null, close, 'Fechar')),
      h('div', 'rt-quick-bar', h('i', { style: { width: A.clamp((100 * inf.pv) / Math.max(1, inf.pvMax), 0, 100) + '%' } })),
      h('div', 'rt-quick-row', num, btn('rt-btn primary sm', 'heart', 'Tirar', () => hit(1), 'Tira estes pontos (Enter também)'), btn('rt-btn ghost sm', 'plus', 'Devolver', () => hit(-1))),
      h('div', 'rt-quick-s', 'Causar dano', tgt ? h('span', 'rt-tgt', ic('target'), tgt.name) : h('span', 'muted', ' escolha o alvo')),
      foes.length ? h('div', 'rt-quick-chips', foes.map((i) => btn('rt-chip' + (i.id === S.target ? ' on' : ''), null, i.name, () => { S.target = S.target === i.id ? '' : i.id; again(); }, `${metros(inf, i).toLocaleString('pt-BR')} m`))) : null,
      h('div', 'rt-quick-row as-qd', [6, 10, 12].map((s, i) => h('label', 'rt-f inline', h('span', null, 'd' + s), h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 20, value: q.d[i], 'aria-label': `Quantos d${s}`, oninput: (e) => (q.d[i] = A.clamp(A.int(e.target.value), 0, 20)) }))), btn('rt-btn primary sm', 'dices', 'Rolar', () => hooks.damage(...q.d, tgt))),
      h('div', 'rt-quick-s', 'Condições'),
      h('div', 'rt-quick-chips', A.CONDS.map((c) => { const on = inf.conds.includes(c.id); return btn('rt-chip' + (on ? ' on' : ''), null, c.n, () => { const cur = T.info(api.get(inf.id)); if (cur) T.setConds(cur, on ? cur.conds.filter((x) => x !== c.id) : [...cur.conds, c.id]); }, c.x); })),
      inf.mon?.am ? h('div', 'rt-quick-row', btn('rt-btn ghost sm', 'swords', 'Ativações no conflito', () => { close(); T.go('desafio'); })) : null,
    ].filter(Boolean);
  };

  // ------------------------------------------------------------ descanso e cena, na barra do mapa
  hooks.restName = ['Descanso e cena', 'Descanso e cena: fim da cena, repouso, tratamento, nova sessão e experiência'];
  hooks.restControls = () => {
    const box = h('div', 'as-restctl');
    const u = (S.asRest ||= { sel: [], xp: 1 });
    const draw = () => {
      const pcs = T.chars().filter((c) => c.uid && !T.isGmUid(c.uid));
      u.sel = u.sel.filter((id) => pcs.some((c) => c.id === id));
      const who = () => (u.sel.length ? pcs.filter((c) => u.sel.includes(c.id)) : pcs);
      const nome = () => (u.sel.length ? who().map((c) => c.d.name || 'Personagem').join(', ') : 'O grupo');
      const all = (fn, msg) => { for (const c of who()) T.putChar(c, fn(T.charById(c.id).d)); T.note(`${nome()}: ${msg}`, 'sys'); setTimeout(draw, 60); };
      box.replaceChildren(...(pcs.length ? [
        h('p', 'muted', 'Sem ninguém marcado, vale para todos.'),
        h('div', 'rt-chips', pcs.map((c) => h('button', { class: 'rt-chip' + (u.sel.includes(c.id) ? ' on' : ''), 'aria-pressed': String(u.sel.includes(c.id)), title: `Saúde ${c.d.sp} · Determinação ${c.d.dp} · Assimilação ${c.d.ap}`, onclick: () => { u.sel = u.sel.includes(c.id) ? u.sel.filter((x) => x !== c.id) : [...u.sel, c.id]; draw(); } }, c.d.name || 'Sem nome'))),
        h('div', 'rt-row', btn('rt-btn ghost sm', 'rotate-ccw', 'Fim da cena', () => all((d) => A.endScene(T.D, d), 'fim da cena, a Assimilação volta.')),
          btn('rt-btn ghost sm', 'moon', 'Repouso completo', () => all((d) => A.rest(T.D, d), 'um repouso completo.')),
          btn('rt-btn ghost sm', 'tent', 'Uma semana', () => all((d) => A.rest(T.D, d, 'semana'), 'uma semana de descanso.')),
          btn('rt-btn ghost sm', 'heart', 'Tratamento', () => all((d) => A.rest(T.D, d, 'trat'), 'tratamento médico.')),
          btn('rt-btn ghost sm', 'bookmark', 'Nova sessão', () => all((d) => ({ ...d, us: { oc: 0, ev: 0 } }), 'nova sessão, Ocupação e Evento marcante voltam.'))),
        h('div', 'rt-row', T.stepper(u.xp, (v) => { u.xp = A.clamp(v, 1, 20); draw(); }), btn('rt-btn ghost sm', 'plus', 'Dar experiência', () => all((d) => ({ ...d, xp: d.xp + u.xp, xpt: (d.xpt || 0) + u.xp }), `ganhou ${u.xp} de experiência.`))),
      ] : [h('p', 'muted', 'Nenhum jogador tem ficha nesta campanha ainda.')]));
    };
    draw();
    return box;
  };

  // ------------------------------------------------------------ arsenal da missão (missoes.js)
  const doLivro = (n) => T.D.itens.find((i) => i.n === n) || T.D.artefatos.find((i) => i.n === n);
  const espDe = (tr = []) => (tr.includes('discreto') ? 0 : tr.includes('pesado') ? 2 : 1);
  hooks.arsenal = {
    semCat: true, max: 60,
    item: (it) => {
      const b = doLivro(it.n), tr = [...(b?.t || [])];
      if (espDe(tr) !== it.esp && it.esp !== 1) tr.push(it.esp > 1 ? 'pesado' : 'discreto');
      return A.cleanItem({ ...A.toItem(it.n, b?.e ?? 2, tr, it.x || ''), ...(it.img ? { img: it.img } : {}) });
    },
    carga: (d) => { const l = A.loadOf(d); return { used: l.corpo + l.mochila, free: l.corpoMax + l.mochilaMax, over: l.corpo > l.corpoMax || l.mochila > l.mochilaMax }; },
    tags: () => [],
    livro: (cb) => {
      const list = h('div', 'rt-chips'), all = [...T.D.itens, ...T.D.artefatos];
      const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const draw = (q = '') => list.replaceChildren(...all.filter((i) => norm(i.n).includes(norm(q))).map((i) => btn('rt-chip', null, i.n, () => { m.close(); cb({ n: i.n, x: (i.t || []).map((t) => T.D.tracos.find((x) => x.id === t)?.n).filter(Boolean).join(', '), esp: espDe(i.t) }); }, A.ESC[i.e])));
      const m = T.modal('Escolher do livro', h('div', 'rt-wiz', h('input', { class: 'rt-in', type: 'search', placeholder: 'Procurar item', oninput: (e) => draw(e.target.value) }), list));
      draw();
    },
  };
}
