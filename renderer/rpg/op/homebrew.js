// Homebrew de Ordem Paranormal: conteúdo feito pela comunidade (ameaças, rituais, poderes e itens).
// A base vem do arquivo rpg-op-homebrew.json que acompanha o app. O Mestre (dono do grupo) pode editar qualquer
// item, criar novos, esconder os que a mesa não usa, exportar tudo num arquivo e importar o arquivo de outra mesa.
// As mudanças são registros "rpgx" com id "rpgx:hb:<lista>:<item>" (só o dono escreve rpgx): valem para o grupo
// inteiro, em todas as campanhas, e chegam a todo mundo pela rede como o resto da mesa.
import * as O from './rules.js';

export const HB_KEYS = ['ameacas', 'rituais', 'poderes', 'itens'];
const ID_RE = /^[a-z0-9][a-z0-9-]{1,38}$/;
const cut = (v, n) => String(v ?? '').slice(0, n).trim();
const num = (v, d, a, b) => O.clamp(O.int(v, d), a, b);
const pair = (p, d = [1, 0]) => [num(p?.[0], d[0], 0, 12), num(p?.[1], d[1], -30, 99)];
const elemOk = (e) => typeof e === 'string' && /^[a-z0-9-]{1,24}$/.test(e) ? e : '';
const FILE_RE = /^f:[a-z0-9]{6,40}$/i;
// símbolo que viaja dentro do arquivo de homebrew (o app guarda a imagem no grupo ao importar)
const SYM_RE = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/;
export const symData = (v) => (typeof v === 'string' && v.length <= 400_000 && SYM_RE.test(v) ? v : '');
const TAMS = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'];
export const slugId = (n, pre = 'hl') => `${pre}-${O.norm(String(n || '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || O.rid(6).toLowerCase()}`;

// autor (nome, link só https, observação) e fonte valem para todas as listas
function common(d) {
  const o = { n: cut(d?.n, 60), fonte: cut(d?.fonte, 60) };
  const a = d?.autor;
  if (a && cut(a.n, 40)) {
    o.autor = { n: cut(a.n, 40) };
    if (/^https:\/\/\S{3,300}$/.test(a.link || '')) o.autor.link = a.link;
    if (cut(a.extra, 80)) o.autor.extra = cut(a.extra, 80);
  }
  if (ID_RE.test(d?.id || '')) o.id = d.id;
  return o;
}

// um item de uma das listas na forma que a mesa guarda (o que vem do arquivo, de outra mesa ou do formulário)
export function cleanHb(cat, d) {
  if (!d || typeof d !== 'object') return null;
  const o = common(d);
  if (o.n.length < 2) return null;
  if (cat === 'ameacas') {
    const at = d.at || {};
    Object.assign(o, {
      el: elemOk(d.el), vd: num(d.vd, 20, 0, 999), tipo: cut(d.tipo, 30), tam: TAMS.includes(d.tam) ? d.tam : 'Médio',
      def: num(d.def, 10, 0, 99), pv: num(d.pv, 10, 1, 99999), desl: cut(d.desl, 60) || '9m',
      at: Object.fromEntries(['agi', 'for', 'int', 'pre', 'vig'].map((k) => [k, num(at[k], 1, 0, 9)])),
      perc: pair(d.perc), ini: pair(d.ini), fort: pair(d.fort), ref: pair(d.ref), von: pair(d.von),
      res: cut(d.res, 200), vul: cut(d.vul, 120), imu: cut(d.imu, 160), sent: cut(d.sent, 120),
      atk: (Array.isArray(d.atk) ? d.atk : []).slice(0, 12).map((a) => ({ n: cut(a?.n, 60) || 'Ataque', t: a?.t === 'dist' ? 'dist' : 'cc', m: num(a?.m, 2, 2, 6), cm: num(a?.cm, 20, 10, 20), a: pair(a?.a), d: cut(a?.d, 40) || '1d6', tp: cut(a?.tp, 40) })),
      hab: (Array.isArray(d.hab) ? d.hab : []).slice(0, 24).map((a) => ({ t: cut(a?.t, 14), n: cut(a?.n, 60), x: cut(a?.x, 2500) })).filter((a) => a.n),
      per: (Array.isArray(d.per) ? d.per : []).slice(0, 20).map((p) => ({ n: cut(p?.n, 30), a: pair(p?.a) })).filter((p) => p.n),
      x: cut(d.x, 6000), enig: cut(d.enig, 2500),
    });
    o.mach = num(d.mach, Math.floor(o.pv / 2), 0, 99999);
    const pp = d.pp;
    o.pp = Array.isArray(pp) && O.int(pp[0]) ? [num(pp[0], 0, 0, 99), cut(pp[1], 16)] : null;
    if (d.ppnex) o.ppnex = num(d.ppnex, 0, 0, 99);
    const el2 = (Array.isArray(d.el2) ? d.el2 : []).map(elemOk).filter((e) => e && e !== o.el).slice(0, 4);
    if (el2.length) o.el2 = el2;
    if (O.assetImg(d.img)) o.img = d.img;
    if (O.assetImg(d.art)) o.art = d.art;
    if (O.BANNERS[d.bn]) o.bn = d.bn;
  } else if (cat === 'rituais') {
    Object.assign(o, {
      el: (Array.isArray(d.el) ? d.el : [d.el]).map(elemOk).filter(Boolean).slice(0, 5), ci: num(d.ci, 1, 1, 4),
      ex: cut(d.ex, 40), al: cut(d.al, 60), tg: cut(d.tg, 120), du: cut(d.du, 60), re: cut(d.re, 80),
      dis: num(d.dis, 0, 0, 20), ver: num(d.ver, 0, 0, 30), x: cut(d.x, 4000),
    });
    const img = (Array.isArray(d.img) ? d.img : [d.img]).filter(O.assetImg).slice(0, 5);
    if (img.length) o.img = img;
    if (FILE_RE.test(d.symf || '')) { o.symf = d.symf; o.symu = cut(d.symu, 80); }
  } else if (cat === 'poderes') {
    Object.assign(o, { el: elemOk(d.el) || 'geral', req: cut(d.req, 120), x: cut(d.x, 3000) });
  } else if (cat === 'itens') {
    Object.assign(o, { tipo: cut(d.tipo, 40), cat: cut(d.cat, 4), e: num(d.e, 1, 0, 20), x: cut(d.x, 3000) });
    if (d.df != null && d.df !== '') o.df = num(d.df, 0, 0, 20);
  } else return null;
  return o;
}

// base do arquivo + registros do grupo. Cada registro troca o item de mesmo id, cria um novo ou esconde (hide).
export function mergeHomebrew(base, list) {
  const out = { _sobre: base?._sobre || '', fontes: {} };
  const recs = (list || []).filter((r) => r && !r.del && HB_KEYS.includes(r.cat)).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  for (const k of HB_KEYS) {
    const m = new Map();
    for (const x of Array.isArray(base?.[k]) ? base[k] : []) if (x && x.n && ID_RE.test(x.id || '')) m.set(x.id, { ...x, _orig: 1 });
    for (const r of recs) {
      if (r.cat !== k) continue;
      const id = r.id.split(':').pop();
      if (r.hide) { m.delete(id); continue; }
      const d = cleanHb(k, r.d);
      if (!d) continue;
      const was = m.get(id);
      m.set(id, { ...d, id, _rec: r, _edited: !!was?._orig || !!was?._edited });
    }
    out[k] = [...m.values()];
  }
  for (const f of Object.keys(base?.fontes || {})) out.fontes[f] = 1;
  for (const k of HB_KEYS) for (const x of out[k]) if (x.fonte) out.fontes[x.fonte] = 1;
  return out;
}
// o arquivo que vai para outra mesa (mesmo formato do rpg-op-homebrew.json)
export function exportHomebrew(hb) {
  const strip = (x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith('_')));
  return { _sobre: 'Homebrew de Ordem Paranormal exportado do RPGzitos. Importe pela aba Homebrew.', fontes: Object.fromEntries(Object.keys(hb.fontes || {}).map((f) => [f, {}])), ...Object.fromEntries(HB_KEYS.map((k) => [k, (hb[k] || []).map(strip)])) };
}

const toDataUrl = (blob) => new Promise((res) => {
  const fr = new FileReader();
  fr.onload = () => res(String(fr.result));
  fr.onerror = () => res('');
  fr.readAsDataURL(blob);
});

export function installHomebrew(T, hooks, V) {
  const { h, api, S, btn, ic, fill } = T;
  const LABEL = { ameacas: 'Ameaça', rituais: 'Ritual', poderes: 'Poder', itens: 'Item' };
  const hbRecs = () => api.recs('rpgx').filter((r) => typeof r.id === 'string' && r.id.startsWith('rpgx:hb:'));
  let memo = { sig: '', hb: null, base: null };
  // o homebrew em uso agora (refeito só quando chega mudança)
  hooks.homebrew = () => {
    const D = T.D;
    const base = D?._hbBase || null;
    const list = hbRecs();
    const sig = list.map((r) => r.id + ':' + r.v + (r.del ? 'x' : '')).join('|');
    if (memo.hb && memo.sig === sig && memo.base === base) return memo.hb;
    memo = { sig, base, hb: mergeHomebrew(base, list) };
    return memo.hb;
  };
  const canEdit = () => T.canHomebrew(); // o Mestre, ou o co-mestre a quem ele liberou numa campanha dele
  const recId = (cat, id) => `rpgx:hb:${cat}:${id}`;
  const putItem = (cat, d) => api.put({ k: 'rpgx', id: recId(cat, d.id), cat, d, ts: Date.now() });

  const askBox = (title, text, ok, onOk) => {
    const m = T.modal(title, h('div', 'rt-wiz', h('p', null, text), btn('rt-btn primary', 'check', ok, () => { m.close(); onOk(); })));
  };
  const after = () => setTimeout(() => T.renderTab(), 60);

  // ---------------------------------------------------------- formulário (um para cada lista)
  hooks.editHomebrew = (cat, item = null) => {
    if (!canEdit()) return api.toast('Só o Mestre (ou quem ele liberou) muda o homebrew');
    const hb = hooks.homebrew();
    const v = JSON.parse(JSON.stringify(item ? cleanHb(cat, item) || {} : starter(cat)));
    if (!v.autor) v.autor = { n: '' };
    const box = h('div', 'op-hbform op-thform op-hbedit');
    const mm = T.modal(item ? `Editar ${LABEL[cat].toLowerCase()}: ${item.n}` : `Homebrew novo: ${LABEL[cat].toLowerCase()}`, box, { wide: true });
    mm.el.classList.add('op-hbov');
    const fld = (label, node, cls = '') => h('label', 'op-fld ' + cls, h('span', null, label), node);
    const txt = (obj, key, ph = '', max = 60) => h('input', { class: 'rt-in', value: obj[key] ?? '', maxLength: max, placeholder: ph, oninput: (e) => (obj[key] = e.target.value) });
    const area = (obj, key, ph = '', max = 2000, rows = 3) => h('textarea', { class: 'rt-in', rows, maxLength: max, placeholder: ph, oninput: (e) => (obj[key] = e.target.value) }, obj[key] || '');
    const numb = (obj, key, min = 0, max = 999) => h('input', { class: 'rt-in', type: 'number', min, max, value: obj[key] ?? '', oninput: (e) => (obj[key] = e.target.value === '' ? '' : O.clamp(+e.target.value || 0, min, max)) });
    const pr = (obj, key, label) => { obj[key] ||= [1, 0]; return h('div', 'op-pair', label && h('small', null, label),
      h('input', { class: 'rt-in', type: 'number', min: 0, max: 12, value: obj[key][0], title: 'Quantos d20', oninput: (e) => (obj[key][0] = O.clamp(+e.target.value || 0, 0, 12)) }), h('span', null, 'd20 +'),
      h('input', { class: 'rt-in', type: 'number', min: -30, max: 99, value: obj[key][1], title: 'Bônus', oninput: (e) => (obj[key][1] = O.clamp(+e.target.value || 0, -30, 99)) })); };
    const elSel = (obj, key, none = 'Nenhum') => h('select', { class: 'rt-sel', onchange: (e) => (obj[key] = e.target.value) }, h('option', { value: '' }, none), Object.entries(O.ELEM).map(([id, e]) => h('option', { value: id, selected: obj[key] === id }, e.n)));
    const fontes = Object.keys(hb.fontes || {});
    const fonteList = h('datalist', { id: 'op-hbfontes' }, fontes.map((f) => h('option', { value: f })));
    const fonteIn = () => {
      const i = h('input', { class: 'rt-in op-hbfonte', value: v.fonte || '', maxLength: 60, placeholder: 'Ex.: Comunidade, Toca dos Monstros', oninput: (e) => (v.fonte = e.target.value) });
      i.setAttribute('list', 'op-hbfontes'); // a lista de sugestões (as fontes que já existem)
      return i;
    };
    const origin = () => [
      h('span', 'op-sub', 'De onde veio'),
      h('div', 'op-grid3',
        fld('Fonte', fonteIn()),
        fld('Autor', txt(v.autor, 'n', 'Quem criou (opcional)', 40)),
        fld('Link do autor', txt(v.autor, 'link', 'https://…', 300))),
      fld('Observação sobre o autor', txt(v.autor, 'extra', 'Ex.: Durante o evento #BotaNoCRIS', 80)),
      fonteList,
    ];
    const listRows = (arr, row, add, max, label) => [...arr.map((a, i) => row(a, () => { arr.splice(i, 1); draw(); })), arr.length < max && btn('rt-chip', 'plus', label, () => { arr.push(add()); draw(); })];
    const draw = () => {
      let body;
      if (cat === 'ameacas') {
        v.atk ||= []; v.hab ||= []; v.per ||= []; v.at ||= { agi: 1, for: 1, int: 1, pre: 1, vig: 1 };
        v.pp ||= ['', ''];
        body = [
          h('div', 'op-row2', fld('Nome', txt(v, 'n', 'Nome da criatura', 60), 'grow'), fld('VD', numb(v, 'vd', 0, 999)), fld('Tamanho', h('select', { class: 'rt-sel', onchange: (e) => (v.tam = e.target.value) }, TAMS.map((x) => h('option', { value: x, selected: v.tam === x }, x))))),
          fld('Elementos (o primeiro marcado é o principal e define o banner)', h('div', 'op-chips', Object.entries(O.ELEM).map(([id, e]) => {
            const all = [v.el, ...(v.el2 || [])].filter((x) => O.ELEM[x]), at = all.indexOf(id);
            return h('button', { type: 'button', class: 'rt-chip' + (at >= 0 ? ' on' : ''), title: at === 0 ? 'Elemento principal' : at > 0 ? 'Elemento secundário' : 'Adicionar', onclick: () => {
              const old = v.el, nx = at >= 0 ? all.filter((x) => x !== id) : [...all, id].slice(0, 5);
              v.el = nx[0] || ''; v.el2 = nx.slice(1);
              if (v.el !== old) delete v.bn;
              draw();
            } }, (at === 0 ? '★ ' : '') + e.n);
          }))),
          h('div', 'op-grid3', fld('Tipo', txt(v, 'tipo', 'Criatura, Pessoa, Animal…', 30)), fld('Sentidos', txt(v, 'sent', 'Visão no escuro', 120))),
          ...origin(),
          h('span', 'op-sub', 'Descrição'),
          area(v, 'x', 'Quem é, como age, de onde vem…', 6000, 5),
          h('span', 'op-sub', 'Números'),
          h('div', 'op-grid4', fld('Defesa', numb(v, 'def', 0, 99)), fld('PV', numb(v, 'pv', 1, 99999)), fld('Machucado', numb(v, 'mach', 0, 99999)), fld('Deslocamento', txt(v, 'desl', '9m, Voo 12m', 60))),
          h('div', 'op-grid5', O.AT.map((a) => { const k = { a: 'agi', f: 'for', i: 'int', p: 'pre', v: 'vig' }[a.id]; return fld(a.s, numb(v.at, k, 0, 9)); })),
          h('div', 'op-grid3', fld('Iniciativa', pr(v, 'ini')), fld('Percepção', pr(v, 'perc')), fld('Fortitude', pr(v, 'fort')), fld('Reflexos', pr(v, 'ref')), fld('Vontade', pr(v, 'von')),
            fld('Presença perturbadora', h('div', 'op-pair', h('small', null, 'DT'), numb(v.pp, 0, 0, 99), h('span', null, 'dano'), txt(v.pp, 1, '2d6', 16)))),
          h('div', 'op-grid3', fld('Resistências', txt(v, 'res', 'Balístico 5, Morte 10', 200)), fld('Vulnerabilidades', txt(v, 'vul', 'Fogo', 120)), fld('Imunidades', txt(v, 'imu', 'Mental', 160))),
          h('span', 'op-sub', 'Perícias'),
          ...listRows(v.per, (p, rm) => h('div', 'op-thatk-h', txt(p, 'n', 'Perícia', 30), pr(p, 'a'), btn('rt-ib', 'x', null, rm, 'Tirar')), () => ({ n: '', a: [1, 5] }), 20, 'Adicionar perícia'),
          h('span', 'op-sub', 'Ataques'),
          ...listRows(v.atk, (a, rm) => h('div', 'op-thatk',
            h('div', 'op-thatk-h', txt(a, 'n', 'Nome do ataque', 60), h('div', 'op-seg', [['cc', 'Corpo a corpo'], ['dist', 'Distância']].map(([id, l]) => h('button', { type: 'button', class: 'op-segb' + (a.t === id ? ' on' : ''), onclick: () => { a.t = id; draw(); } }, l))), btn('rt-ib', 'x', null, rm, 'Tirar este ataque')),
            h('div', 'op-grid3', fld('Teste', pr(a, 'a')), fld('Dano', txt(a, 'd', '2d6+4', 40)), fld('Tipo de dano', txt(a, 'tp', 'Corte', 40)), fld('Margem de ameaça', numb(a, 'cm', 10, 20)), fld('Multiplicador', numb(a, 'm', 2, 6)))),
          () => ({ n: '', t: 'cc', m: 2, cm: 20, a: [2, 10], d: '2d6', tp: 'Impacto' }), 12, 'Adicionar ataque'),
          h('span', 'op-sub', 'Habilidades'),
          ...listRows(v.hab, (a, rm) => h('div', 'op-thhab', h('div', 'op-thatk-h', txt(a, 'n', 'Nome da habilidade', 60), h('select', { class: 'rt-sel', onchange: (e) => (a.t = e.target.value) }, [['', 'Sem ação'], ['padrão', 'Padrão'], ['movimento', 'Movimento'], ['completa', 'Completa'], ['livre', 'Livre'], ['reação', 'Reação']].map(([id, l]) => h('option', { value: id, selected: (a.t || '') === id }, l))), btn('rt-ib', 'x', null, rm, 'Tirar')),
            area(a, 'x', 'O que ela faz', 2500, 3)), () => ({ n: '', t: '', x: '' }), 24, 'Adicionar habilidade'),
          h('span', 'op-sub', 'Enigma de Medo'),
          area(v, 'enig', 'Só se a criatura tiver (opcional)', 2500, 2),
        ];
      } else if (cat === 'rituais') {
        v.el ||= [];
        body = [
          h('div', 'op-row2', fld('Nome', txt(v, 'n', 'Nome do ritual', 60), 'grow'), fld('Círculo', h('select', { class: 'rt-sel', onchange: (e) => (v.ci = +e.target.value) }, [1, 2, 3, 4].map((c) => h('option', { value: c, selected: +v.ci === c }, `${c}º`))))),
          fld('Elementos', h('div', 'op-chips', Object.entries(O.ELEM).map(([id, e]) => btn('rt-chip' + (v.el.includes(id) ? ' on' : ''), null, e.n, () => { v.el = v.el.includes(id) ? v.el.filter((x) => x !== id) : [...v.el, id]; draw(); })))),
          ...origin(),
          h('div', 'op-grid3', fld('Execução', txt(v, 'ex', 'padrão', 40)), fld('Alcance', txt(v, 'al', 'curto', 60)), fld('Alvo / área', txt(v, 'tg', 'Alvo: 1 ser', 120)), fld('Duração', txt(v, 'du', 'cena', 60)), fld('Resistência', txt(v, 're', 'Vontade anula', 80))),
          h('div', 'op-grid3', fld('Discente (+PE)', numb(v, 'dis', 0, 20)), fld('Verdadeiro (+PE)', numb(v, 'ver', 0, 30))),
          h('span', 'op-sub', 'Símbolo'),
          h('div', 'op-symrow',
            h('div', 'op-symprev', v.symf ? V.fileImg(v.symf, v.symu, 'op-rsym', 'Símbolo') : O.ritualImgs({ ...v, hbw: 1 })[0] ? h('img', { class: 'op-rsym', src: O.ritualImgs({ ...v, hbw: 1 })[0], alt: 'Símbolo' }) : h('span', 'op-symnone', 'sem imagem')),
            h('div', 'op-symact',
              btn('rt-btn primary sm', 'image', v.symf ? 'Trocar imagem' : 'Adicionar imagem', () => T.pickImage((fid) => { v.symf = fid; v.symu = T.me.id; draw(); }, 2), 'PNG, JPG ou WebP de até 2 MB; traço preto com fundo transparente fica melhor'),
              v.symf && btn('rt-chip', 'x', 'Tirar', () => { delete v.symf; delete v.symu; draw(); }))),
          h('span', 'op-sub', 'Efeito'),
          area(v, 'x', 'O que o ritual faz, e as versões discente e verdadeira', 4000, 6),
        ];
      } else if (cat === 'poderes') {
        body = [
          h('div', 'op-row2', fld('Nome', txt(v, 'n', 'Nome do poder', 60), 'grow'), fld('Elemento', h('select', { class: 'rt-sel', onchange: (e) => (v.el = e.target.value || 'geral') }, h('option', { value: 'geral' }, 'Geral (sem elemento)'), Object.entries(O.ELEM).map(([id, e]) => h('option', { value: id, selected: v.el === id }, `Paranormal · ${e.n}`))))),
          fld('Pré-requisito', txt(v, 'req', 'Ex.: For 2, treinado em Luta', 120)),
          ...origin(),
          h('span', 'op-sub', 'Efeito'),
          area(v, 'x', 'O que o poder dá', 3000, 5),
        ];
      } else {
        body = [
          h('div', 'op-row2', fld('Nome', txt(v, 'n', 'Nome do item', 60), 'grow'), fld('Tipo', txt(v, 'tipo', 'Arma, Proteção, Item paranormal…', 40)), fld('Categoria', txt(v, 'cat', '0, I, II…', 4)), fld('Espaços', numb(v, 'e', 0, 20)), fld('Defesa (proteção)', numb(v, 'df', 0, 20))),
          ...origin(),
          h('span', 'op-sub', 'Descrição'),
          area(v, 'x', 'O que é e o que faz', 3000, 5),
        ];
      }
      fill(box,
        h('div', 'op-hbscroll', h('p', 'op-intro', item?._orig || item?._edited ? 'Mudar aqui vale para o grupo inteiro, em todas as campanhas. O original do arquivo fica guardado: dá para voltar a ele depois.' : 'O item novo entra no homebrew do grupo e aparece para todos.'), ...body),
        h('div', 'op-hbfoot', h('span', 'grow'), btn('rt-btn ghost', 'x', 'Cancelar', () => mm.close()), btn('rt-btn primary', 'check', 'Salvar', save)));
    };
    const save = () => {
      const raw = { ...v };
      if (raw.pp && !O.int(raw.pp[0])) raw.pp = null;
      const d = cleanHb(cat, raw);
      if (!d) return api.toast('Dê um nome com pelo menos 2 letras');
      const list = hb[cat] || [];
      const id = item?.id || uniqueId(list, slugId(d.n));
      if (list.some((x) => x.id !== id && O.norm(x.n) === O.norm(d.n))) return api.toast(`Já existe ${LABEL[cat].toLowerCase()} homebrew com esse nome`);
      d.id = id;
      putItem(cat, d);
      mm.close();
      api.toast(`${d.n} guardado no homebrew`);
      S.homebrew.cat = cat;
      S.homebrew.selCat = cat;
      S.homebrew.selKey = '';
      S.homebrew.selId = id;
      after();
    };
    draw();
  };
  const uniqueId = (list, id) => {
    let k = id, i = 2;
    while (list.some((x) => x.id === k)) k = `${id.slice(0, 34)}-${i++}`;
    return k;
  };
  function starter(cat) {
    if (cat === 'ameacas') return { n: '', vd: 20, el: '', tam: 'Médio', tipo: 'Criatura', def: 15, pv: 40, desl: '9m', at: { agi: 1, for: 1, int: 1, pre: 1, vig: 1 }, ini: [1, 5], perc: [1, 5], fort: [1, 5], ref: [1, 5], von: [1, 5], atk: [], hab: [], per: [], fonte: 'Comunidade' };
    if (cat === 'rituais') return { n: '', ci: 1, el: [], ex: 'padrão', al: 'curto', fonte: 'Comunidade' };
    if (cat === 'poderes') return { n: '', el: 'geral', fonte: 'Comunidade' };
    return { n: '', e: 1, cat: '0', fonte: 'Comunidade' };
  }

  // ---------------------------------------------------------- excluir, esconder e voltar ao original
  hooks.removeHomebrew = (cat, it) => {
    if (!canEdit()) return;
    if (it._orig) return askBox('Esconder do homebrew', `Esconder "${it.n}"? Ele sai da aba Homebrew e da lista de ameaças do grupo. Exportar não leva ele junto.`, 'Esconder', () => { api.put({ k: 'rpgx', id: recId(cat, it.id), cat, hide: 1, ts: Date.now() }); after(); });
    if (it._edited) return askBox('Apagar do homebrew', `Apagar "${it.n}"? O item sai da aba Homebrew para todos (o original do arquivo também fica escondido).`, 'Apagar', () => { api.put({ k: 'rpgx', id: recId(cat, it.id), cat, hide: 1, ts: Date.now() }); after(); });
    askBox('Apagar do homebrew', `Apagar "${it.n}" do homebrew do grupo?`, 'Apagar', () => { api.put({ k: 'rpgx', id: recId(cat, it.id), cat, del: true, ts: Date.now() }); after(); });
  };
  hooks.restoreHomebrew = (cat, it) => {
    if (!canEdit() || !it._rec) return;
    askBox('Voltar ao original', `Desfazer as mudanças em "${it.n}" e voltar ao que veio no arquivo?`, 'Voltar ao original', () => { api.put({ k: 'rpgx', id: it._rec.id, cat, del: true, ts: Date.now() }); after(); });
  };
  // itens do arquivo que o Mestre escondeu: dá para trazer de volta
  hooks.hiddenHomebrew = () => {
    const base = T.D?._hbBase || {};
    const hid = hbRecs().filter((r) => r.hide && !r.del);
    return hid.map((r) => {
      const cat = r.cat, id = r.id.split(':').pop();
      const it = (base[cat] || []).find((x) => x.id === id);
      return it ? { cat, it, rec: r } : null;
    }).filter(Boolean);
  };
  hooks.unhideHomebrew = (r) => { api.put({ k: 'rpgx', id: r.id, cat: r.cat, del: true, ts: Date.now() }); after(); };

  // ---------------------------------------------------------- exportar e importar
  hooks.exportHomebrew = async () => {
    const data = exportHomebrew(hooks.homebrew());
    // o símbolo enviado pelo grupo vai dentro do arquivo, para a outra mesa também ver
    for (const r of data.rituais) {
      if (!r.symf) continue;
      const blob = await Promise.resolve(api.getBlob(r.symf, r.symu)).catch(() => null);
      const url = blob ? symData(await toDataUrl(blob)) : '';
      if (url) r.simbolo = url;
      delete r.symf; delete r.symu;
    }
    const n = HB_KEYS.reduce((s, k) => s + data[k].length, 0);
    api.download('homebrew-ordem-paranormal.json', new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    api.toast(`Homebrew exportado: ${n} itens`);
  };
  async function saveImport(list) {
    for (const x of list) {
      if (x.simb) {
        const [head, b64] = x.simb.split(',');
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        x.d.symf = await api.addFile(new File([bytes], 'simbolo', { type: head.slice(5, head.indexOf(';')) }));
        x.d.symu = T.me.id;
      }
      putItem(x.cat, x.d);
    }
  }
  // lê o arquivo de outra mesa e mostra o que muda antes de gravar
  hooks.importHomebrew = () => {
    if (!canEdit()) return api.toast('Só o Mestre (ou quem ele liberou) importa homebrew');
    const inp = h('input', { type: 'file', accept: '.json,application/json' });
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return;
      if (f.size > 4_000_000) return api.toast('Arquivo grande demais (até 4 MB)');
      let data;
      try { data = JSON.parse(await f.text()); } catch { return api.toast('Esse arquivo não é um homebrew válido (JSON)'); }
      const plan = planImport(hooks.homebrew(), data);
      if (!plan) return api.toast('Não achei ameaças, rituais, poderes nem itens nesse arquivo');
      const total = plan.add.length + plan.upd.length;
      const nSym = [...plan.add, ...plan.upd].filter((x) => x.simb).length;
      const m = T.modal('Importar homebrew', h('div', 'rt-wiz op-hbimport',
        h('p', null, total ? `O arquivo "${f.name}" traz:` : `Tudo o que "${f.name}" traz já está no homebrew do grupo.`),
        HB_KEYS.map((k) => {
          const a = plan.add.filter((x) => x.cat === k).length, u = plan.upd.filter((x) => x.cat === k).length;
          return a || u ? h('div', 'op-ab', h('b', null, { ameacas: 'Ameaças', rituais: 'Rituais', poderes: 'Poderes', itens: 'Itens' }[k]), h('span', null, [a && `${a} nova(s)`, u && `${u} com mudanças (substitui a versão do grupo)`].filter(Boolean).join(' · '))) : null;
        }),
        nSym ? h('p', 'muted', `${nSym} símbolo(s) de ritual vêm junto e ficam guardados no grupo.`) : null,
        plan.bad ? h('p', 'muted', `${plan.bad} item(ns) sem nome ou com dados quebrados ficaram de fora.`) : null,
        total ? btn('rt-btn primary', 'check', `Importar ${total} item(ns)`, () => {
          m.close();
          saveImport([...plan.add, ...plan.upd]).then(() => {
            api.toast(`Homebrew importado: ${total} item(ns)`);
            after();
          }).catch(() => api.toast('Não consegui guardar todas as imagens. Importe o arquivo de novo.'));
        }) : btn('rt-btn', 'x', 'Fechar', () => m.close())));
    };
    inp.click();
  };

  // ---------------------------------------------------------- na aba Homebrew: barra e ações do item
  hooks.homebrewTools = () => h('div', 'op-hbtools',
    canEdit() && h('select', { class: 'rt-sel', title: 'Criar um item homebrew', onchange: (e) => { const c = e.target.value; e.target.value = ''; if (c) hooks.editHomebrew(c); } },
      h('option', { value: '' }, '+ Novo…'), HB_KEYS.map((k) => h('option', { value: k }, LABEL[k]))),
    canEdit() && btn('rt-btn ghost sm', 'upload', 'Importar', hooks.importHomebrew, 'Importar o arquivo de homebrew de outra mesa'),
    btn('rt-btn ghost sm', 'download', 'Exportar', hooks.exportHomebrew, 'Baixar todo o homebrew do grupo num arquivo para levar a outra mesa'));
  hooks.homebrewActions = (cat, it) => {
    if (!canEdit() || !HB_KEYS.includes(cat) || !it?.id) return it?._edited ? h('div', 'op-hbact', h('span', 'rt-tag', 'Editado pela mesa')) : null;
    return h('div', 'op-hbact',
      it._edited ? h('span', 'rt-tag', 'Editado pela mesa') : !it._orig ? h('span', 'rt-tag', 'Criado pela mesa') : null,
      h('span', 'grow'),
      btn('rt-btn ghost sm', 'pencil', 'Editar', () => hooks.editHomebrew(cat, it)),
      it._edited && btn('rt-btn ghost sm', 'refresh', 'Voltar ao original', () => hooks.restoreHomebrew(cat, it)),
      btn('rt-btn ghost sm danger', 'trash-2', it._orig || it._edited ? 'Esconder' : 'Apagar', () => hooks.removeHomebrew(cat, it)));
  };
  return hooks;
}

// o que um arquivo de outra mesa muda no homebrew atual: novos (id que não existe) e com mudanças (mesmo id ou nome)
export function planImport(hb, data) {
  if (!data || typeof data !== 'object') return null;
  const add = [], upd = [];
  let bad = 0, seen = 0;
  const strip = (x) => JSON.stringify(Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith('_') && k !== 'id')));
  for (const k of HB_KEYS) {
    const arr = Array.isArray(data[k]) ? data[k].slice(0, 500) : [];
    seen += arr.length;
    const cur = [...(hb?.[k] || [])];
    for (const raw of arr) {
      const d = cleanHb(k, raw);
      if (!d) { bad++; continue; }
      // o símbolo enviado num grupo não existe no outro: só vale o que veio dentro do arquivo
      const simb = k === 'rituais' ? symData(raw.simbolo) : '';
      delete d.symf; delete d.symu;
      const same = cur.find((x) => (d.id && x.id === d.id) || O.norm(x.n) === O.norm(d.n));
      if (same) {
        d.id = same.id;
        const was = cleanHb(k, same) || {};
        const sym = was.symf ? { symf: was.symf, symu: was.symu } : null;
        delete was.symf; delete was.symu;
        const addSym = simb && !sym && !was.img; // quem já tem símbolo fica com o seu
        if (addSym || strip(was) !== strip(d)) upd.push({ cat: k, d: { ...d, ...sym }, ...(addSym ? { simb } : {}) });
        continue;
      }
      if (!d.id) d.id = slugId(d.n, 'hi');
      while (cur.some((x) => x.id === d.id)) d.id = slugId(d.n, 'hi') + '-' + O.rid(3).toLowerCase();
      cur.push(d);
      add.push({ cat: k, d, ...(simb ? { simb } : {}) });
    }
  }
  return seen ? { add, upd, bad } : null;
}
