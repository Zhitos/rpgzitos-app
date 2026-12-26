// Som na mesa: o painel do Mestre para a voz por proximidade e para o som das criaturas.
// As contas ficam em voz.js; quem mexe no áudio é o app (api.voz), porque a call continua mesmo com a mesa fechada.
import { vozClean, somClean, ambClean, SOM_ALC, TONS, VOZ_MIN, VOZ_MAX } from './voz.js';
import { CELL_M } from './rules.js';

export function installSom(T) {
  const { h, api, S, ic, btn, me } = T;
  const note = (t) => h('small', 'muted', t);
  const seg = (items, cur, pick) => h('div', 'rt-seg', items.map(([v, l]) => h('button', { class: cur === v ? 'on' : '', onclick: () => pick(v) }, l)));
  const metros = (r) => `${r.toLocaleString('pt-BR')} m (${Math.round(r / CELL_M)} quadrados)`;
  T.voz = () => vozClean(T.state().voz);
  const put = (patch) => {
    const was = T.voz(), now = vozClean({ ...was, ...patch });
    T.putState({ voz: now });
    if (was.on !== now.on) T.note(now.on ? `Voz por proximidade ligada: quem está na mesa só se ouve a até ${now.r.toLocaleString('pt-BR')} m.` : 'Voz por proximidade desligada: todos se ouvem normalmente.', 'sys');
  };
  const criaturas = () => T.tokensIn().filter((t) => !t.cid);
  const nome = (t) => T.info(t)?.name || 'Criatura';
  const comSom = (t) => { const s = somClean(t.som); return s && api.voz?.sons().some((x) => x.id === s.s) ? s : null; };
  // o token de agora: outro aviso pode ter chegado enquanto o painel estava aberto
  const setSom = (id, patch) => {
    const t = api.get(id);
    if (!t) return;
    const som = somClean({ ...(somClean(t.som) || {}), ...patch });
    T.putTok(t, { som });
  };
  const ESTADO = { ok: ['Na mesa', 'ok'], fora: ['Fora da mesa: fala e ouve normalmente', ''], mapa: ['Sem personagem no mapa: ouve todos', ''], call: ['Fora da call', ''] };

  T.somControls = () => {
    const tab = S.somTab || 'voz';
    return h('div', 'rt-fogctl rt-somctl',
      seg([['voz', 'Voz'], ['cri', 'Criaturas'], ['amb', 'Ambiente']], tab, (id) => { S.somTab = id; T.renderFogPanel(); }),
      tab === 'voz' ? vozAjustes() : tab === 'cri' ? criaturaSom() : ambiente());
  };
  function vozAjustes() {
    const v = T.voz();
    const lab = h('b', null, metros(v.r));
    const pl = T.playerList();
    return h('div', 'rt-fogctl',
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.on, onchange: (e) => put({ on: e.target.checked }) }), 'Voz por proximidade ligada'),
      note('Na call, os jogadores que estão na mesa só se ouvem quando os personagens estão perto. Você é ouvido e ouve todos normalmente, e quem está fora da mesa também.'),
      v.on && h('div', 'rt-fld', h('label', null, 'Até onde a voz chega: ', lab),
        h('input', { type: 'range', class: 'rt-range', 'aria-label': 'Alcance da voz em metros', min: VOZ_MIN, max: VOZ_MAX, step: CELL_M, value: v.r, oninput: (e) => (lab.textContent = metros(+e.target.value)), onchange: (e) => put({ r: +e.target.value }) })),
      v.on && h('div', 'rt-fld', h('label', null, 'Atrás de uma parede'), seg([['abafa', 'Ouve abafado'], ['bloqueia', 'Não ouve']], v.w, (w) => put({ w }))),
      v.on && note('O círculo no mapa mostra o alcance. Só as paredes contam; os objetos não mudam nada. Personagens em cenas diferentes não se ouvem.'),
      v.on && h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.gr, onchange: (e) => put({ gr: e.target.checked }) }), 'Jogadores podem sussurrar e gritar'),
      v.on && v.gr && note(`Os botões aparecem na barra da call deles. Sussurro chega a ${(v.r * TONS.sus).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m e grito a ${(v.r * TONS.gri).toLocaleString('pt-BR')} m.`),
      v.on && h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.esc, onchange: (e) => put({ esc: e.target.checked }) }), 'Avisar quando uma criatura ouve alguém falar'),
      v.on && v.esc && note('A criatura mostra "ouviu" e o nome de quem falou, só na sua tela. O que ela faz com isso é decisão sua.'),
      v.on && !api.voz?.inCall() && h('p', 'rt-env-note', 'Entre na call para a mecânica valer: ela só funciona com o Mestre na call e na mesa.'),
      v.on && pl.length > 0 && h('div', 'rt-telalist', h('h4', null, 'Jogadores'), pl.map((p) => {
        const [txt, cls] = ESTADO[api.voz?.estado(p.uid) || 'call'];
        return h('div', 'rt-telarow', h('span', null, p.label), h('span', { class: 'rt-tag ' + cls }, txt));
      })),
      v.on && radio(v));
  }

  // rádio: as fichas marcadas se ouvem de qualquer lugar
  function radio(v) {
    const list = T.chars().filter((c) => c.uid && !T.isGmUid(c.uid));
    return list.length > 0 && h('div', 'rt-telalist', h('h4', null, 'Quem tem rádio'),
      h('div', 'rt-chips', list.map((c) => {
        const on = v.rad.includes(c.id);
        return h('label', { class: 'rt-chip' + (on ? ' on' : '') }, h('input', { type: 'checkbox', checked: on, onchange: (e) => put({ rad: e.target.checked ? [...T.voz().rad, c.id] : T.voz().rad.filter((x) => x !== c.id) }) }), c.d.name || T.userName(c.uid));
      })),
      note('Quem tem rádio se ouve a qualquer distância, com chiado, até em outra cena. Desmarque quando perderem o sinal.'));
  }
  // som ambiente da cena que o Mestre está vendo
  function ambiente() {
    const sons = api.voz?.sons() || [];
    const a = ambClean((T.scene() || T.state()).amb);
    const set = (amb) => { const sc = T.scene(); sc ? api.put({ ...sc, amb }) : T.putState({ amb }); };
    return h('div', 'rt-telalist', h('h4', null, 'Som ambiente da cena'),
      !sons.length ? note('O soundboard do servidor está vazio.') : [
        h('select', { class: 'rt-sel', 'aria-label': 'Som ambiente', onchange: (e) => set(e.target.value ? { s: e.target.value, v: a?.v ?? 0.5 } : null) }, h('option', { value: '' }, 'Nenhum'), sons.map((x) => h('option', { value: x.id, selected: a?.s === x.id }, x.name))),
        a && h('div', 'rt-fld', h('label', null, 'Volume'), h('input', { type: 'range', class: 'rt-range', 'aria-label': 'Volume do ambiente', min: 0, max: 100, step: 5, value: Math.round(a.v * 100), onchange: (e) => set({ ...a, v: e.target.value / 100 }) })),
        note(`Fica repetindo para quem está em ${T.sceneNameOf(T.scId())}. Quem muda de cena passa a ouvir o da outra.`)]);
  }
  // a voz do Mestre sai da criatura (só com a voz por proximidade ligada)
  const falando = (id) => { const f = T.voz().fala; return !!f && f.t === id && f.u === me.id; };
  const falaBtn = (t) => T.voz().on && btn('rt-chip' + (falando(t.id) ? ' on' : ''), 'mic', falando(t.id) ? 'Voltar à sua voz' : 'Falar por ela', () => {
    if (!falando(t.id) && !api.voz?.inCall()) return api.toast('Entre na call para falar pela criatura');
    put({ fala: falando(t.id) ? null : { t: t.id, u: me.id } });
  }, 'A sua voz passa a sair da criatura: só ouve quem está perto dela');
  // aviso no mapa do Mestre enquanto a voz dele sai de uma criatura
  T.syncFala = (el) => {
    const f = T.isGm() ? T.voz() : null;
    const t = f?.on && f.fala?.u === me.id ? api.get(f.fala.t) : null;
    el.hidden = !t;
    if (t) T.fill(el, ic('mic'), h('span', null, 'Você está falando por ', h('b', null, nome(t))), btn('rt-link', null, 'Voltar à sua voz', () => put({ fala: null })));
  };

  function criaturaSom() {
    const list = criaturas(), sons = api.voz?.sons() || [];
    const box = h('div', 'rt-telalist', h('h4', null, 'Criaturas'));
    if (!list.length) return box.append(note('Nenhuma criatura nesta cena.')), box;
    const t = list.find((x) => x.id === S.actor) || list.find((x) => x.id === S.somTok) || list[0];
    S.somTok = t.id;
    const s = comSom(t);
    const pickTok = (id) => { S.somTok = id; S.actor = id; T.refreshSel(); };
    T.fill(box, h('h4', null, 'Criaturas'),
      h('div', 'rt-row',
        h('select', { class: 'rt-sel grow', 'aria-label': 'Criatura', onchange: (e) => pickTok(e.target.value) }, list.map((x) => h('option', { value: x.id, selected: x.id === t.id }, nome(x) + (somClean(x.som)?.lp ? ' (tocando)' : '')))),
        sons.length > 0 && h('select', { class: 'rt-sel grow', 'aria-label': 'Som', onchange: (e) => (e.target.value ? setSom(t.id, { s: e.target.value }) : T.putTok(api.get(t.id), { som: null })) }, h('option', { value: '' }, 'Sem som'), sons.map((x) => h('option', { value: x.id, selected: s?.s === x.id }, x.name)))),
      s && h('div', 'rt-fld', h('label', null, 'Até onde o som chega'), seg(SOM_ALC, s.a, (a) => setSom(t.id, { a }))),
      s && h('div', 'rt-fld', h('label', null, 'Volume'), h('input', { type: 'range', class: 'rt-range', 'aria-label': 'Volume do som', min: 0, max: 100, step: 5, value: Math.round(s.v * 100), onchange: (e) => setSom(t.id, { v: e.target.value / 100 }) })),
      h('div', 'rt-row', ...(s ? somBtns(t, s) : []), falaBtn(t)),
      !sons.length && note('Para dar um som a ela, adicione um no soundboard do servidor e volte aqui.'),
      note('Segue as mesmas regras de distância e parede, mesmo com a criatura escondida. Com a voz por proximidade desligada, quem está na cena ouve por igual. Os sons são os do soundboard do servidor.'));
    const on = list.filter((x) => x.id !== t.id && comSom(x)?.lp);
    if (on.length) T.add(box, on.map((x) => h('div', 'rt-telarow', ic('volume-2'), h('span', null, `${nome(x)} está tocando`), btn('rt-chip', 'square', 'Parar', () => setSom(x.id, { lp: false })))));
    return box;
  }
  const somBtns = (t, s) => [
    btn('rt-chip', 'play', 'Tocar uma vez', () => api.voz?.tocar(t.id)),
    s.lp ? btn('rt-chip danger', 'square', 'Parar de repetir', () => setSom(t.id, { lp: false })) : btn('rt-chip', 'infinity', 'Repetir sem parar', () => {
      if (!api.voz?.inCall()) return api.toast('Entre na call para o som tocar');
      setSom(t.id, { lp: true });
    }),
  ];
  // linha nas ações rápidas da criatura (clique nela no mapa)
  T.somQuick = (t) => {
    if (!api.voz) return null;
    const s = comSom(t);
    return h('div', 'rt-row rt-somquick', s ? somBtns(t, s) : btn('rt-chip', 'volume-2', 'Dar um som', () => { S.somTok = S.actor = t.id; S.somTab = 'cri'; T.hideQuick(); T.openSom(); }), falaBtn(t));
  };
  // raio do círculo de alcance em quadrados, a partir do centro do token (0 = sem círculo)
  T.somRaio = (inf) => {
    if (S.gmPanel !== 'voz' || !T.isGm()) return 0;
    const v = T.voz();
    if (!v.on || !(inf.char || inf.id === S.actor)) return 0;
    if (inf.char && T.isGmUid(inf.char.uid)) return 0;
    return (v.r * (inf.char ? 1 : comSom(inf.tok)?.a || 1)) / CELL_M + (inf.sz - 1) / 2;
  };
}
