// Relógio de tensão: um contador em fatias que o Mestre avança; quando enche, algo acontece. Cada relógio começa
// escondido, e o Mestre mostra ou esconde quando quiser. Vale em qualquer sistema.
//
// Fica no registro da mesa (rpgs):
//   rel = { l: [{ id, n, t, v, on, x, s, au }], av: { id, ts, x, s } }
//     n nome     t fatias     v quantas cheias     on os jogadores veem?
//     x o que acontece ao encher (só o Mestre lê, até anunciar)     s som do soundboard     au anunciar sozinho ao encher
//   av: o último anúncio, que aparece na tela de todos por alguns segundos
export const FATIAS = [4, 6, 8, 10, 12];
const MAX = 6;
const str = (v, n) => String(v ?? '').slice(0, n);
export function cleanRel(r) {
  if (!r || typeof r !== 'object' || !/^[a-z0-9]{4,40}$/i.test(r.id || '')) return null;
  const t = FATIAS.includes(r.t) ? r.t : 6;
  return { id: r.id, n: str(r.n, 40).trim() || 'Relógio', t, v: Number.isFinite(r.v) ? Math.min(t, Math.max(0, Math.trunc(r.v))) : 0, on: r.on === true, x: str(r.x, 200).trim(), s: str(r.s, 80), au: r.au === true };
}
export const relogios = (rel) => (Array.isArray(rel?.l) ? rel.l : []).map(cleanRel).filter(Boolean).slice(0, MAX);
// avança (ou volta) e diz se encheu agora
export function andar(r, n) {
  const v = Math.min(r.t, Math.max(0, r.v + n));
  return { r: { ...r, v }, encheu: v === r.t && r.v < r.t };
}
// o desenho de cada fatia, num círculo de raio 44 com centro em 50,50
export function fatias(t) {
  const p = (a) => `${(50 + 44 * Math.sin(a)).toFixed(2)} ${(50 - 44 * Math.cos(a)).toFixed(2)}`;
  return Array.from({ length: t }, (_, i) => `M50 50L${p((i * 2 * Math.PI) / t)}A44 44 0 0 1 ${p(((i + 1) * 2 * Math.PI) / t)}Z`);
}

export function installRelogio(T) {
  const { h, R, api, S, ic, btn, fill } = T;
  const gm = () => T.isGm();
  const list = () => relogios(S.cp ? T.state().rel : null);
  const put = (patch) => T.putState({ rel: { ...(T.state().rel || {}), ...patch } });
  const mudar = (id, patch) => put({ l: list().map((r) => (r.id === id ? cleanRel({ ...r, ...patch }) : r)) });
  const NS = 'http://www.w3.org/2000/svg';
  const antes = new Map(); // id -> v que esta tela já mostrou, para animar só a fatia nova
  function pizza(r) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${r.n}: ${r.v} de ${r.t}`);
    fatias(r.t).forEach((d, i) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      if (i < r.v) p.setAttribute('class', 'c' + (antes.has(r.id) && i >= antes.get(r.id) ? ' nova' : ''));
      svg.append(p);
    });
    return svg;
  }
  const anunciar = (r) => {
    const texto = r.x || `${r.n}: o tempo acabou.`;
    put({ av: { id: R.rid(10), ts: Date.now(), x: texto, s: r.s } });
    T.note(texto, 'narr');
  };
  const passo = (id, n) => {
    const r = list().find((x) => x.id === id);
    if (!r) return;
    const a = andar(r, n);
    if (a.r.v === r.v) return;
    mudar(id, { v: a.r.v });
    if (!a.encheu) return;
    if (r.au) anunciar(r);
    else api.toast(`${r.n} encheu${r.x ? ': ' + r.x : ''}`);
  };
  const cheio = (r) => r.v === r.t;
  const olho = (r) => btn('rt-chip' + (r.on ? ' on' : ''), r.on ? 'eye' : 'eye-off', r.on ? 'Jogadores veem' : 'Mostrar', () => mudar(r.id, { on: !r.on }), r.on ? 'Clique para esconder dos jogadores' : 'Só você vê. Clique para mostrar aos jogadores');
  const passos = (r) => [btn('rt-ib', 'minus', null, () => passo(r.id, -1), 'Voltar uma fatia'), btn('rt-ib', 'plus', null, () => passo(r.id, 1), 'Avançar uma fatia')];

  // os relógios no canto do mapa: o jogador só vê os que o Mestre mostrou
  T.syncRelogio = (el) => {
    if (!el) return;
    const mestre = gm() && !T.viewAsPlayer();
    const l = list().filter((r) => mestre || r.on);
    el.hidden = !l.length;
    el.classList.toggle('gm', mestre);
    const sig = JSON.stringify([mestre, l]);
    if (el.dataset.sig === sig) return; // nada mudou: não repete a animação
    el.dataset.sig = sig;
    fill(el, l.map((r) => h('div', { class: 'rt-rel' + (cheio(r) ? ' cheio' : r.v / r.t >= 0.5 ? ' meio' : '') + (r.on ? '' : ' so-gm') },
      pizza(r), h('div', 'rt-rel-t', h('b', null, r.n), h('small', null, `${r.v} de ${r.t}`),
        mestre && h('div', 'rt-row', passos(r), cheio(r) ? btn('rt-chip', 'bell-ring', 'Anunciar', () => anunciar(r), r.x || 'Avisa todos que o tempo acabou') : olho(r))))));
    for (const r of l) antes.set(r.id, r.v);
  };
  // o anúncio aparece uma vez na tela de cada um
  T.syncAnuncio = () => {
    const a = S.cp && !S.lobby && !T.sheetsOnly(T.cp()) ? T.state().rel?.av : null;
    if (!a || !/^[a-z0-9]{4,40}$/i.test(a.id || '') || Math.abs(Date.now() - a.ts) > 10 * 60e3 || T.jaViu(a.id)) return;
    T.marcaVisto(a.id);
    T.efeito({ id: a.id, x: str(a.x, 200), m: 'aviso', d: 6, s: str(a.s, 80), v: 0.8 });
  };

  // ---- painel do Mestre
  const novo = () => ({ id: '', n: '', t: 6, x: '', s: '', au: false, on: false });
  T.relControls = () => {
    const f = (S.relF ||= novo());
    const sons = api.voz?.sons() || [];
    const l = list();
    const seg = h('div', 'rt-seg', FATIAS.map((t) => h('button', { class: f.t === t ? 'on' : '', onclick: () => { f.t = t; T.renderFogPanel(); } }, t)));
    const salvar = () => {
      if (!f.n.trim()) return api.toast('Dê um nome ao relógio');
      if (f.id) mudar(f.id, { n: f.n, t: f.t, x: f.x, s: f.s, au: f.au });
      else if (l.length >= MAX) return api.toast(`Dá para ter até ${MAX} relógios`);
      else put({ l: [...l, cleanRel({ ...f, id: R.rid(8), v: 0 })] });
      S.relF = novo();
      T.renderFogPanel();
    };
    return h('div', 'rt-fogctl rt-relctl',
      l.map((r) => h('div', { class: 'rt-telalist rt-relitem' },
        h('div', 'rt-telarow', h('span', null, h('b', null, r.n), ` · ${r.v} de ${r.t}`), passos(r)),
        r.x && h('small', 'muted', 'Ao encher: ' + r.x),
        h('div', 'rt-row', olho(r),
          btn('rt-chip', 'bell-ring', 'Anunciar', () => anunciar(r), 'Mostra o evento na tela de todos agora'),
          r.v > 0 && btn('rt-chip', 'rotate-ccw', 'Zerar', () => mudar(r.id, { v: 0 })),
          btn('rt-chip', 'pencil', null, () => { S.relF = { ...r }; T.renderFogPanel(); }, 'Editar'),
          btn('rt-chip danger', 'x', null, () => { put({ l: list().filter((x) => x.id !== r.id) }); if (S.relF?.id === r.id) S.relF = novo(); }, 'Apagar')))),
      h('h4', null, f.id ? 'Editar relógio' : 'Novo relógio'),
      h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: f.n, maxLength: 40, placeholder: 'Ex.: O ritual se completa', oninput: (e) => (f.n = e.target.value) })),
      h('div', 'rt-f', h('span', null, 'Fatias'), seg),
      h('label', 'rt-f', h('span', null, 'O que acontece ao encher (só você lê)'), h('textarea', { class: 'rt-in', rows: 2, maxLength: 200, value: f.x, placeholder: 'Ex.: As luzes se apagam e algo arromba a porta', oninput: (e) => (f.x = e.target.value) })),
      sons.length > 0 && h('label', 'rt-f', h('span', null, 'Som do anúncio (opcional)'), h('select', { class: 'rt-sel', onchange: (e) => (f.s = e.target.value) }, h('option', { value: '' }, 'Nenhum'), sons.map((x) => h('option', { value: x.id, selected: f.s === x.id }, x.name)))),
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: f.au, onchange: (e) => (f.au = e.target.checked) }), 'Anunciar sozinho quando encher'),
      h('div', 'rt-row', btn('rt-btn primary', f.id ? 'check' : 'plus', f.id ? 'Salvar' : 'Criar', salvar), f.id && btn('rt-btn ghost', null, 'Cancelar', () => { S.relF = novo(); T.renderFogPanel(); })),
      h('small', 'muted', 'O relógio nasce escondido: só você vê, até clicar em Mostrar.'));
  };
}
