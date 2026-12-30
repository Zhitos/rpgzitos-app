// Editar a missão: a aba "Missão" vira formulário (passos, blocos, textos, arquivos e botões). Serve para mudar uma missão
// pronta e para montar uma do zero. O que se escreve fica num rascunho na tela e é gravado sozinho; um bloco só entra no
// roteiro quando tem o mínimo (o texto, a cena, o local), e até lá avisa o que falta.
import * as M from './missao-dados.js';

const KINDS = {
  ler: ['book', 'Ler em voz alta', 'Texto para ler aos jogadores'],
  gm: ['eye-off', 'Nota do Mestre', 'Só você vê'],
  img: ['image', 'Imagem', 'Mostra na tela dos jogadores'],
  vid: ['video', 'Vídeo', 'Mostra na tela dos jogadores'],
  aud: ['volume-2', 'Áudio', 'Toca para os jogadores uma vez'],
  tri: ['list-music', 'Música', 'Toca para todos, sem parar'],
  sc: ['map', 'Cena do mapa', 'Leva todos para uma cena'],
  inv: ['search', 'Investigação', 'Abre o quadro ou os pontos de um local'],
  des: ['dices', 'Desafio', 'Abre um desafio já configurado'],
  npc: ['crosshair', 'Criatura', 'Faz aparecer e ajusta a vida'],
  fichas: ['users', 'Personagens', 'Quem joga com quem'],
  ars: ['shield', 'Arsenal', 'Equipamentos da missão'],
  cnt: ['timer', 'Contador', 'De 1 a 12, para prazos e tentativas'],
  aba: ['arrow-right', 'Ir para uma aba', 'Um atalho para você'],
};
const TABS = [['mesa', 'Mesa'], ['invest', 'Investigação'], ['compendio', 'Compêndio'], ['desafio', 'Desafios'], ['ficha', 'Ficha'], ['diario', 'Diário'], ['livro', 'Livro'], ['grimorio', 'Grimório'], ['homebrew', 'Homebrew'], ['mestre', 'Mestre']];
const FILES = { img: ['image/png,image/jpeg,image/webp,image/gif', 'uma imagem'], vid: ['video/mp4,video/webm', 'um vídeo'], aud: ['audio/*', 'um áudio'], tri: ['audio/*', 'uma música'] };
const LIMITE = 11500; // o registro inteiro cabe na sincronização
const copy = (x) => JSON.parse(JSON.stringify(x));

export function installMissaoEditor(T, { steps, thumb, openStep, castList }) {
  const { h, R, api, S, ic, btn } = T;
  const note = (t) => h('p', 'muted rt-note-s', t);
  const field = (label, node) => h('label', 'rt-f', h('span', null, label), node);
  let timer = 0;

  // grava sem redesenhar a tela (quem está escrevendo não perde o cursor)
  const quiet = (rec) => { const was = S.selfPut; S.selfPut = true; try { api.put(rec); } finally { S.selfPut = was; } };
  const recOf = (d) => ({ k: 'rpgd', id: d.id, cp: d.cp, ts: d.ts, ...M.cleanStep({ ...d, title: d.title.trim() || 'Passo sem nome' }) });
  function flush() {
    clearTimeout(timer);
    timer = 0;
    const d = S.misDraft;
    if (!d?.dirty) return true;
    if (d.cp !== S.cp || !api.get(d.id)) return true; // trocou de campanha ou o passo foi apagado
    const rec = recOf(d);
    if (JSON.stringify(rec).length > LIMITE) { api.toast('Este passo ficou grande demais e não foi salvo. Divida em dois passos.'); return false; }
    d.dirty = false;
    quiet(rec);
    return true;
  }
  const touch = () => { S.misDraft.dirty = true; clearTimeout(timer); timer = setTimeout(flush, 500); };
  const change = () => { S.misDraft.dirty = true; flush(); T.renderTab(); };
  T.misFlush = flush;
  const draftOf = (s) => {
    if (S.misDraft?.id !== s.id || S.misDraft.cp !== S.cp) { flush(); S.misDraft = { ...copy(s), cp: S.cp, ts: api.get(s.id)?.ts || Date.now() }; }
    return S.misDraft;
  };

  // ------------------------------------------------------------ passos
  // todos os passos com a ordem 1, 2, 3…
  const renumber = (ids) => ids.forEach((id, i) => { const r = api.get(id); if (r && r.ord !== i + 1) quiet({ ...r, ord: i + 1 }); if (S.misDraft?.id === id) S.misDraft.ord = i + 1; });
  function addStep(after, from = {}) {
    if (steps().length >= 60) return api.toast('A missão já tem 60 passos');
    flush();
    const id = 'rpgd:' + R.rid(10);
    const l = steps().map((x) => x.id);
    l.splice(after ? l.indexOf(after.id) + 1 : l.length, 0, id);
    quiet({ k: 'rpgd', id, cp: S.cp, ts: Date.now(), ...M.cleanStep({ ord: 999, ep: after?.ep || '', title: 'Passo novo', bl: [], ...from }) });
    renumber(l);
    S.misEd = true;
    S.misDraft = null;
    const all = steps();
    openStep(all, all.find((x) => x.id === id));
  }
  function moveStep(s, dir) {
    flush();
    const l = steps().map((x) => x.id), i = l.indexOf(s.id), j = i + dir;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    renumber(l);
    T.renderTab();
  }
  async function dropStep(s) {
    if (!(await window.askConfirm(`Apagar o passo "${s.title}" e tudo o que está nele?`, { ok: 'Apagar', danger: true }))) return;
    const l = steps(), i = l.findIndex((x) => x.id === s.id);
    S.misDraft = null;
    quiet({ k: 'rpgd', id: s.id, cp: S.cp, del: true });
    const rest = l.filter((x) => x.id !== s.id);
    renumber(rest.map((x) => x.id));
    rest.length ? openStep(rest, rest[Math.max(0, i - 1)]) : T.renderTab();
  }

  // ------------------------------------------------------------ blocos
  const scenes = () => [['main', T.state().sceneName || 'Cena inicial'], ...T.scenes().map((x) => [x.id, x.name])];
  const beasts = () => [...new Set(T.recs('rpgk').filter((t) => !t.del && t.npc).map((t) => t.npc.src || t.npc.n).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  const blank = (t) => ({ t, h: '', x: '', ...({ sc: { sc: 'main' }, inv: { gp: '', amb: '', ...(T.sysx?.investModos ? { md: '' } : {}) }, des: { ty: T.sysx?.desafioTipos?.[0]?.id || 'ext', p: {} }, npc: { n: beasts()[0] || '', pv: [] }, cnt: { n: 3 }, aba: { tab: 'mesa' } }[t]) });
  const missing = (b) => (['img', 'vid', 'aud', 'tri'].includes(b.t) && !b.f ? 'Falta escolher o arquivo.' : M.cleanBlock(b) ? '' : { ler: 'Falta o texto.', gm: 'Falta o texto.', inv: T.sysx?.investModos ? 'Falta escolher o quadro.' : 'Falta o nome do local.', npc: 'Falta a criatura.', sc: 'Falta a cena.' }[b.t] || 'Falta completar.') || (b.t === 'sc' && !scenes().some(([id]) => id === b.sc) ? 'Esta cena foi apagada. Escolha outra.' : '');
  function pickFile(b) {
    const inp = h('input', { type: 'file', accept: FILES[b.t][0] });
    inp.onchange = async () => {
      const f = inp.files[0];
      if (!f) return;
      const max = M.limitOf(f.type);
      if (!max || !f.type.startsWith(FILES[b.t][0].slice(0, 5))) return api.toast(`Este arquivo não serve aqui. Escolha ${FILES[b.t][1]} em formato comum.`);
      if (f.size > max) return api.toast(`O arquivo passa de ${max / 1048576} MB`);
      b.f = await api.addFile(f);
      if (!b.h && b.t !== 'img') b.h = f.name.replace(/\.\w+$/, '').slice(0, 80);
      change();
    };
    inp.click();
  }
  function fields(b) {
    const inp = (k, max, ph = '') => h('input', { class: 'rt-in', value: b[k] || '', maxLength: max, placeholder: ph, oninput: (e) => { b[k] = e.target.value; touch(); } });
    const area = (k, max, rows, ph = '') => h('textarea', { class: 'rt-in', rows, maxLength: max, placeholder: ph, oninput: (e) => { b[k] = e.target.value; touch(); } }, b[k] || '');
    const sel = (k, opts, on) => h('select', { class: 'rt-sel', onchange: (e) => { b[k] = e.target.value; on?.(); change(); } }, opts.some(([v]) => v === b[k]) ? null : h('option', { value: '', selected: true }, 'Escolha…'), opts.map(([v, l]) => h('option', { value: v, selected: b[k] === v }, l)));
    const chk = (k, label) => h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!b[k], onchange: (e) => { if (e.target.checked) b[k] = 1; else delete b[k]; touch(); } }), label);
    const title = field('Título (opcional)', inp('h', 80, KINDS[b.t][1]));
    const about = field('Texto para você (opcional)', area('x', 4000, 2));
    if (b.t === 'ler' || b.t === 'gm') return [title, field('Texto', area('x', 4000, 6, b.t === 'ler' ? 'O que você lê em voz alta. Uma linha em branco separa os parágrafos.' : 'O que só você precisa saber.'))];
    if (FILES[b.t]) {
      return [b.t === 'img' && b.f ? thumb(b.f) : null,
        h('div', 'rt-row', btn('rt-btn ghost sm', 'upload', b.f ? 'Trocar o arquivo' : `Escolher ${FILES[b.t][1]}`, () => pickFile(b)), b.f && b.t !== 'img' ? h('span', 'rt-tag ok', 'Arquivo escolhido') : null),
        title, b.t === 'tri' ? null : field(b.t === 'aud' ? 'Texto para você (opcional)' : 'Legenda, que os jogadores veem (opcional)', area('x', 600, 2)),
        b.t === 'img' ? chk('hd', 'Guardar no Diário de quem viu') : b.t === 'vid' ? chk('lp', 'Repetir sem parar') : null];
    }
    if (b.t === 'sc') return [field('Cena', sel('sc', scenes())), title, about, note('Cenas novas e mapas: aba Mestre, em Cenas e mapa.')];
    if (b.t === 'inv') {
      const gs = T.sysx?.investGrupos?.() || [];
      if (T.sysx?.investModos) { // Ordem 1: um quadro, aberto nas pistas ou na investigação detalhada
        const novo = h('input', { class: 'rt-in grow', maxLength: 40, placeholder: 'Nome de um quadro novo', 'aria-label': 'Nome de um quadro novo' });
        return [field('Quadro', sel('gp', gs.map((g) => [g, g]))), field('Abre em', sel('md', T.sysx.investModos)), title, about,
          h('div', 'rt-row', b.gp && gs.includes(b.gp) ? btn('rt-btn ghost sm', 'pencil', 'Editar este quadro', () => { flush(); T.sysx.prepararInvest(b.gp, b.md); }, 'Abre o quadro para você montar as pistas e os pontos de investigação') : null),
          h('div', 'rt-row', novo, btn('rt-btn ghost sm', 'plus', 'Criar quadro', () => { const n = novo.value.trim(); if (!n) return api.toast('Dê um nome ao quadro'); if (T.sysx.investGrupos().includes(n)) return api.toast('Já existe um quadro com este nome'); b.gp = n; S.misDraft.dirty = true; flush(); T.sysx.prepararInvest(n, b.md); }, 'Nasce escondido dos jogadores'))];
      }
      return [field('Local (o nome do grupo de pontos de interesse)', h('input', { class: 'rt-in', value: b.gp || '', maxLength: 60, list: 'rt-misgps', placeholder: 'Ex.: Farol', oninput: (e) => { b.gp = e.target.value; touch(); }, onchange: () => change() })), h('datalist', { id: 'rt-misgps' }, gs.map((g) => h('option', { value: g }))),
        T.sysx?.sobrecargas ? field('Ambiente', sel('amb', [['', 'Sem sobrecarga'], ...T.sysx.sobrecargas.map((o) => [o.id, `${o.n} (${o.x})`])])) : null, title, about,
        b.gp?.trim() && T.sysx?.prepararInvest ? h('div', 'rt-row', btn('rt-btn ghost sm', 'pencil', gs.includes(b.gp.trim()) ? 'Editar os pontos deste local' : 'Criar os pontos deste local', () => { flush(); T.sysx.prepararInvest(b.gp.trim()); }, 'Abre o quadro só para você')) : null];
    }
    if (b.t === 'des') {
      const tipos = T.sysx?.desafioTipos || [];
      const box = T.sysx?.desafioCampos ? h('div', 'o2-grid3', T.sysx.desafioCampos(b)) : null;
      box?.addEventListener('input', touch);
      box?.addEventListener('click', () => { if (S.misDraft) touch(); });
      return [field(T.sysx?.desafioNome || 'Desafio', sel('ty', tipos.map((t) => [t.id, t.n]), () => (b.p = {}))), title, box, about];
    }
    if (b.t === 'npc') {
      const pv = (i, l) => field(l, h('input', { class: 'rt-in', type: 'number', min: 1, max: 9999, value: b.pv?.[i] ?? '', oninput: (e) => { const v = [0, 1, 2].map((j) => (j === i ? R.int(e.target.value, 0) : b.pv?.[j] || 0)); const base = v.find(Boolean); b.pv = base ? v.map((x) => x || base) : []; touch(); } }));
      const l = beasts();
      const bicho = T.recs('rpgk').find((t) => !t.del && t.npc && (t.npc.src === b.n || t.npc.n === b.n)), fases = bicho?.npc.fs || [];
      return [l.length ? field('Criatura', sel('n', l.map((n) => [n, n]))) : note('Ponha a criatura em uma cena primeiro, na aba Mestre ou na Mesa. Pode ficar escondida.'), title, h('div', 'o2-grid3 rt-mispv', pv(0, 'PV com até 3 jogadores'), pv(1, 'PV com 4'), pv(2, 'PV com 5 ou mais')),
        h('div', 'rt-row', fases.length ? field('Ao começar, vai para', h('select', { class: 'rt-sel', onchange: (e) => { if (+e.target.value) b.fa = +e.target.value; else delete b.fa; touch(); } }, h('option', { value: 0 }, 'a fase em que estiver'), fases.map((x, i) => h('option', { value: i + 1, selected: b.fa === i + 1 }, x.n)))) : null,
          bicho && T.fichaCriatura && T.sys?.id === 'op2' ? btn('rt-btn ghost sm', 'pencil', 'Editar a ficha da criatura', () => T.fichaCriatura(bicho.id, { edit: true })) : null), about];
    }
    if (b.t === 'cnt') return [title, field('Começa em', h('input', { class: 'rt-in sm', type: 'number', min: 1, max: 12, value: b.n, oninput: (e) => { b.n = R.clamp(R.int(e.target.value, 3), 1, 12); touch(); } })), about];
    if (b.t === 'aba') return [field('Aba', sel('tab', TABS.filter(([id]) => (T.sys?.tabs || []).includes(id)).map(([id, n]) => [id, T.sys.tabNames?.[id]?.[1] || n]))), title, about];
    if (b.t === 'ars') return [title, about, h('div', 'rt-row', btn('rt-btn ghost sm', 'pencil', 'Editar o arsenal', () => T.arsenalDialog(), 'Criar, mudar e apagar partes e itens'))];
    return [title, about, b.t === 'fichas' ? castList() : null, note('Fichas novas: aba Ficha.')];
  }
  function blockForm(d, b, i) {
    const [icon, name] = KINDS[b.t] || ['pencil', b.t];
    const move = (dir) => { const j = i + dir; [d.bl[i], d.bl[j]] = [d.bl[j], d.bl[i]]; change(); };
    const falta = missing(b);
    return h('section', 'rt-misb ed', h('h4', null, ic(icon), name, h('span', 'rt-misbtns',
      i > 0 && btn('rt-ib', 'arrow-up', null, () => move(-1), 'Subir'), i < d.bl.length - 1 && btn('rt-ib', 'arrow-down', null, () => move(1), 'Descer'),
      btn('rt-ib', 'trash-2', null, async () => { if (missing(b) || (await window.askConfirm(`Apagar "${b.h || name}"?`, { ok: 'Apagar', danger: true }))) { d.bl.splice(d.bl.indexOf(b), 1); change(); } }, 'Apagar'))),
      falta ? h('p', 'rt-misfalta', falta) : null, ...fields(b).flat());
  }

  // ------------------------------------------------------------ telas
  T.misEditor = (s, l) => {
    const d = draftOf(s), i = l.indexOf(s);
    const kinds = Object.entries(KINDS).filter(([t]) => (t !== 'inv' || T.sysx?.abrirInvest) && (t !== 'des' || T.sysx?.desafioTipos));
    return [h('section', 'rt-misb ed',
      h('div', 'o2-grid3 rt-mispv', field('Nome do passo', h('input', { class: 'rt-in', value: d.title, maxLength: 80, oninput: (e) => { d.title = e.target.value; touch(); } })), field('Parte da missão (junta passos na lista)', h('input', { class: 'rt-in', value: d.ep, maxLength: 60, placeholder: 'Ex.: Cena 1', oninput: (e) => { d.ep = e.target.value; touch(); } }))),
      h('div', 'rt-row', i > 0 && btn('rt-btn ghost sm', 'arrow-up', 'Subir o passo', () => moveStep(s, -1)), i < l.length - 1 && btn('rt-btn ghost sm', 'arrow-down', 'Descer o passo', () => moveStep(s, 1)),
        btn('rt-btn ghost sm', 'plus', 'Passo novo aqui', () => addStep(s)), btn('rt-btn ghost sm', 'copy', 'Duplicar', () => { flush(); addStep(s, { ep: d.ep, title: d.title.slice(0, 72) + ' (cópia)', bl: d.bl }); }), btn('rt-btn ghost sm danger', 'trash-2', 'Apagar passo', () => dropStep(s)))),
    ...d.bl.map((b, j) => blockForm(d, b, j)),
    h('section', 'rt-misb ed', h('h4', null, ic('plus'), 'Acrescentar a este passo'), h('div', 'rt-miskinds', kinds.map(([t, [icon, n, x]]) => h('button', { type: 'button', onclick: () => { if (d.bl.length >= 40) return api.toast('Este passo já tem 40 blocos. Crie outro passo.'); d.bl.push(blank(t)); S.misNew = true; change(); } }, ic(icon), h('span', null, h('b', null, n), h('small', null, x))))))];
  };
  T.misAddStep = addStep;
  // campanha sem roteiro
  T.misEmpty = () => h('div', 'rt-mismain', h('section', 'rt-misb', h('h4', null, ic('bookmark'), 'Monte a sua missão'),
    h('p', null, 'O roteiro é uma lista de passos. Em cada passo você põe textos, imagens, músicas e botões que abrem cenas' + (T.sysx?.desafioTipos ? `, investigações e ${(T.sysx.desafioNome || 'desafio').toLowerCase()}s` : ' e investigações') + '. Só você vê esta aba.'),
    h('div', 'rt-row', btn('rt-btn primary', 'plus', 'Começar do zero', () => addStep(null, { ep: 'Preparação', title: 'Antes de começar' })),
      btn('rt-btn ghost', 'map', 'Usar o que já está na campanha', () => { const auto = M.autoSteps({ state: T.state(), scenes: T.scenes(), chars: T.chars(), diary: T.recs('rpgd').filter((e) => !e.del), o2inv: T.state().o2inv }); for (const { id: _, ...e } of auto) quiet({ k: 'rpgd', id: 'rpgd:' + R.rid(10), cp: S.cp, ts: Date.now(), ...M.cleanStep(e) }); S.misEd = true; T.renderTab(); }, 'Um passo para cada cena e para cada local de investigação'))));
}
