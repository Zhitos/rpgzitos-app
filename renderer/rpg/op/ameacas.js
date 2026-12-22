// Ameaças da mesa: o Mestre copia uma ameaça do livro (ou parte do zero), ajusta Defesa, PV, testes, ataques e habilidades
// e guarda como criatura da mesa. Elas entram na lista de ameaças ao lado das do livro, valem em encontros e no mapa.
// São registros "rpgh" do tipo "ameaca", sempre aprovados: só o Mestre (e os co-mestres) escreve registros aprovados.
import * as O from './rules.js';

const DMG_TYPES = ['Balístico', 'Corte', 'Impacto', 'Perfuração', 'Fogo', 'Eletricidade', 'Frio', 'Químico', 'Mental', 'Sangue', 'Morte', 'Conhecimento', 'Energia', ...Object.values(O.UNIOES).map((e) => e.n)];
const TAMS = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'];
const cut = (v, n) => String(v ?? '').slice(0, n);
const pair = (a, d = [1, 0]) => [O.clamp(O.int(a?.[0], d[0]), 0, 12), O.clamp(O.int(a?.[1], d[1]), -30, 99)];

// uma ameaça qualquer (do livro, do criador ou do formulário) na forma que a mesa guarda
export function cleanThreat(m) {
  const at = m?.at || {};
  const a = (k, alt) => O.clamp(O.int(at[k] ?? at[alt], 1), 0, 9);
  const o = {
    n: cut(m?.n, 40).trim(), el: O.ELEM[m?.el] || /^[a-z0-9-]{1,24}$/.test(m?.el || '') ? cut(m.el, 24) : '', vd: O.clamp(O.int(m?.vd, 10), 1, 999), tam: TAMS.includes(m?.tam) ? m.tam : 'Médio',
    def: O.clamp(O.int(m?.def, 10), 0, 99), pv: O.clamp(O.int(m?.pv, 10), 1, 9999), desl: `${O.clamp(O.int(/\d+/.exec(m?.desl)?.[0], 9), 0, 60)}m`,
    at: { agi: a('agi', 'a'), for: a('for', 'f'), int: a('int', 'i'), pre: a('pre', 'p'), vig: a('vig', 'v') },
    ini: pair(m?.ini), perc: pair(m?.perc), fort: pair(m?.fort), ref: pair(m?.ref), von: pair(m?.von),
    pp: [O.clamp(O.int(m?.pp?.[0], 0), 0, 99), cut(m?.pp?.[1], 12)],
    res: cut(m?.res, 80), vul: cut(m?.vul, 60), imu: cut(m?.imu, 60),
    atk: (m?.atk || []).slice(0, 5).map((x) => ({ n: cut(x?.n, 40) || 'Ataque', t: x?.t === 'dist' ? 'dist' : 'cc', m: O.clamp(O.int(x?.m, 2), 2, 6), cm: O.clamp(O.int(x?.cm, 20), 10, 20), a: pair(x?.a), d: cut(x?.d, 24) || '1d6', tp: cut(x?.tp, 20) })).filter((x) => O.parseDice(x.d)),
    hab: (m?.hab || []).slice(0, 10).map((x) => ({ n: cut(x?.n, 40), t: cut(x?.t, 14), x: cut(x?.x, 500) })).filter((x) => x.n),
  };
  o.mach = Math.floor(o.pv / 2);
  const el2 = (Array.isArray(m?.el2) ? m.el2 : []).filter((e, i, ar) => O.ELEM[e] && e !== o.el && ar.indexOf(e) === i).slice(0, 4);
  if (el2.length) o.el2 = el2;
  if (m?.from) o.from = cut(m.from, 40);
  // a cópia de uma ameaça do livro mantém a imagem e o banner especial
  if (O.assetImg(m?.img)) o.img = m.img;
  if (O.assetImg(m?.art)) o.art = m.art;
  if (O.BANNERS[m?.bn]) o.bn = m.bn;
  // imagem enviada por quem criou a criatura (arquivo do grupo): vale no lugar da do livro
  if (/^f:[a-z0-9]{6,40}$/i.test(m?.imf || '')) { o.imf = m.imf; o.imu = cut(m.imu, 40); }
  if (m?.rel) o.rel = 1;
  return o;
}

export function installAmeacas(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const recs = () => T.recs('rpgh').filter((r) => !r.del && r.t === 'ameaca' && r.st === 'ok' && r.d && T.isGmUid(r.uid));
  hooks.tableThreats = () => recs();

  // soma as ameaças da mesa às do livro (os mesmos objetos enquanto nada muda: o encontro em montagem continua valendo)
  const cache = new Map();
  const prevSync = hooks.sync;
  hooks.sync = () => {
    prevSync?.();
    const D = T.D;
    if (!D) return;
    // livros + homebrew do grupo (refeito só quando o homebrew muda: os objetos continuam os mesmos)
    const hb = hooks.homebrew?.();
    if (D._abHb !== hb || !D._ab) {
      D._abHb = hb;
      D._ab = [...(D._book || D.ameacas.filter((m) => !m.hb)), ...(hb?.ameacas || []).map((m) => ({ ...m, hbw: 1, src: 'hbw' }))];
    }
    const base = D._ab;
    const mine = recs().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const list = mine.map((r) => {
      const key = r.id + ':' + (r.v ?? r.ts ?? 0);
      let m = cache.get(r.id);
      if (!m || m._k !== key) {
        m = { ...cleanThreat(r.d), id: r.id, hb: 1, by: T.userName(r.uid), _k: key, _rec: r };
        cache.set(r.id, m);
      }
      return m;
    });
    D.ameacas = [...base, ...list];
    // imagem que o Mestre escolheu para uma ameaça sem imagem (vale para o cartão e para o token)
    const imgs = new Map(T.recs('rpgh').filter((r) => !r.del && r.t === 'amimg' && r.d?.id && r.d?.img && T.isGmUid(r.uid)).sort((a, b) => (a.ts || 0) - (b.ts || 0)).map((r) => [r.d.id, r]));
    for (const m of D.ameacas) {
      const r = imgs.get(threatKey(m));
      m._img = r?.d.img || '';
      m._imgBy = r?.uid || '';
    }
  };
  const threatKey = (m) => (m.hb ? 'hb-' + m.id : String(m.id || O.norm(m.n))).replace(/[^a-z0-9-]/gi, '').slice(0, 40);
  // onde está a imagem da ameaça: do pacote (src direto) ou enviada pelo Mestre (arquivo)
  hooks.threatImg = (m) => (m.imf ? { file: m.imf, uid: m.imu || api.gm() } : O.assetImg(m.img) ? { src: m.img } : m._img ? { file: m._img, uid: m._imgBy || api.gm() } : null);
  hooks.setThreatImg = (m, after) => T.pickImage((id) => {
    const key = threatKey(m);
    api.put({ k: 'rpgh', id: `rpgh:img-${S.cp.replace(/[^a-z0-9]/gi, '').slice(-12)}-${key}`.slice(0, 80), cp: S.cp, uid: me.id, t: 'amimg', st: 'ok', d: { id: key, img: id }, ts: Date.now() });
    api.toast(`Imagem de ${m.n} guardada: vira o token quando ela entrar no mapa`);
    setTimeout(() => after?.(), 60);
  }, 2);
  hooks.clearThreatImg = (m, after) => {
    const key = threatKey(m);
    for (const r of T.recs('rpgh').filter((r) => !r.del && r.t === 'amimg' && r.d?.id === key)) api.put({ k: 'rpgh', id: r.id, cp: S.cp, uid: r.uid, del: true, ts: Date.now() });
    setTimeout(() => after?.(), 60);
  };

  const delRec = (r) => {
    const m = T.modal('Apagar ameaça', h('div', 'rt-wiz', h('p', null, `Apagar "${r.d.n}" das ameaças da mesa? Os tokens que já estão no mapa continuam.`), btn('rt-btn primary', 'check', 'Apagar', () => { m.close(); api.put({ k: 'rpgh', id: r.id, cp: S.cp, uid: r.uid, del: true, ts: Date.now() }); T.renderTab(); })));
  };
  hooks.saveThreat = (m, rec = null) => {
    const d = cleanThreat(m);
    if (d.n.length < 2) return api.toast('Dê um nome à ameaça');
    if (!d.atk.length && !d.hab.length) return api.toast('Ponha ao menos um ataque ou uma habilidade');
    const taken = (T.D._ab || T.D.ameacas).some((x) => O.norm(x.n) === O.norm(d.n)) || recs().some((r) => r.id !== rec?.id && O.norm(r.d.n) === O.norm(d.n));
    if (taken) return api.toast('Já existe uma ameaça com esse nome. Troque o nome da cópia.');
    api.put({ k: 'rpgh', id: rec?.id || 'rpgh:' + O.rid(12), cp: S.cp, uid: rec?.uid || me.id, t: 'ameaca', st: 'ok', d, ts: rec?.ts || Date.now() });
    if (rec && (m.imf || m._clr)) hooks.clearThreatImg({ hb: 1, id: rec.id }); // a imagem do formulário substitui a escolhida pelo atalho do cartão
    return true;
  };

  // ---------------------------------------------------------- ficha de ameaça (formulário)
  // m: ameaça de partida (do livro, da mesa ou nula); rec: o registro, se já é da mesa (editar); senão cria uma cópia nova
  hooks.editThreat = (m, rec = null) => {
    const base = m ? JSON.parse(JSON.stringify(cleanThreat(m))) : cleanThreat({ n: '', vd: 20, el: '', def: 15, pv: 40, atk: [{ n: 'Ataque', t: 'cc', a: [2, 8], d: '2d6+4', tp: 'Impacto' }], at: { agi: 2, for: 2, int: 1, pre: 1, vig: 2 }, fort: [2, 5], ref: [2, 5], von: [1, 0] });
    const v = base;
    if (!rec && m) {
      v.from = m.n;
      v.n = `${m.n} (mesa)`.slice(0, 40);
      if (!v.img && m._img) { v.imf = m._img; v.imu = m._imgBy || api.gm(); } // a imagem que o Mestre escolheu para a ameaça vai junto na cópia
    }
    const box = h('div', 'op-hbform op-thform');
    const mm = T.modal(rec ? 'Editar ameaça da mesa' : m ? 'Copiar ameaça do livro' : 'Nova ameaça', box, { wide: true });
    mm.el.classList.add('op-hbov');
    const fld = (label, node, cls = '') => h('label', 'op-fld ' + cls, h('span', null, label), node);
    const txt = (obj, key, ph = '', max = 60) => h('input', { class: 'rt-in', value: obj[key] ?? '', maxLength: max, placeholder: ph, oninput: (e) => (obj[key] = e.target.value) });
    const numb = (obj, key, { min = 0, max = 999, on } = {}) => h('input', { class: 'rt-in', type: 'number', min, max, value: obj[key], oninput: (e) => { obj[key] = O.clamp(+e.target.value || 0, min, max); on?.(); } });
    const pr = (key, label, min2 = -30) => h('div', 'op-pair', h('small', null, label),
      h('input', { class: 'rt-in', type: 'number', min: 0, max: 12, value: v[key][0], title: 'Quantos d20', oninput: (e) => (v[key][0] = O.clamp(+e.target.value || 0, 0, 12)) }), h('span', null, 'd20 +'),
      h('input', { class: 'rt-in', type: 'number', min: min2, max: 99, value: v[key][1], title: 'Bônus', oninput: (e) => (v[key][1] = O.clamp(+e.target.value || 0, min2, 99)) }));
    // imagem da criatura: a do livro (se veio de uma cópia) ou uma enviada por você; vira o token no mapa
    const picSrc = () => (v._clr ? {} : v.imf || v.img ? v : { ...v, _img: m?._img, _imgBy: m?._imgBy });
    const imgBox = () => {
      const has = !!hooks.threatImg(picSrc());
      return h('div', 'op-fld op-symbox',
        h('span', null, 'Imagem da criatura (opcional)'),
        h('div', 'op-symrow',
          h('div', 'op-symprev', has ? V.threatPic(picSrc(), 'op-rsym') : h('span', 'op-symnone', 'sem imagem')),
          h('div', 'op-symact',
            btn('rt-btn primary sm', 'image', has ? 'Trocar imagem' : 'Adicionar imagem', () => T.pickImage((id) => { v.imf = id; v.imu = me.id; v.img = ''; v.art = ''; v._clr = false; draw(); }, 2), 'PNG, JPG ou WebP de até 2 MB; fundo transparente fica melhor'),
            has && btn('rt-chip', 'x', 'Tirar', () => { v.imf = ''; v.imu = ''; v.img = ''; v.art = ''; v._clr = true; draw(); }),
            h('small', 'muted', 'Aparece no cartão e é o token da criatura no mapa.'))));
    };
    const draw = () => {
      const machEl = h('b', { class: 'op-mach' }, v.mach);
      const atkRows = v.atk.map((a, i) => h('div', 'op-thatk',
        h('div', 'op-thatk-h', txt(a, 'n', 'Nome do ataque', 40), h('div', 'op-seg', [['cc', 'Corpo a corpo'], ['dist', 'Distância']].map(([id, l]) => h('button', { type: 'button', class: 'op-segb' + (a.t === id ? ' on' : ''), onclick: () => { a.t = id; draw(); } }, l))),
          btn('rt-ib', 'x', null, () => { v.atk.splice(i, 1); draw(); }, 'Tirar este ataque')),
        h('div', 'op-grid3',
          fld('Teste de ataque', h('div', 'op-pair', h('input', { class: 'rt-in', type: 'number', min: 1, max: 12, value: a.a[0], oninput: (e) => (a.a[0] = O.clamp(+e.target.value || 1, 1, 12)) }), h('span', null, 'd20 +'), h('input', { class: 'rt-in', type: 'number', min: -30, max: 99, value: a.a[1], oninput: (e) => (a.a[1] = O.clamp(+e.target.value || 0, -30, 99)) }))),
          fld('Dano', txt(a, 'd', '2d6+4', 24)),
          fld('Tipo de dano', h('select', { class: 'rt-sel', onchange: (e) => (a.tp = e.target.value) }, h('option', { value: '' }, '—'), DMG_TYPES.map((x) => h('option', { value: x, selected: O.norm(a.tp) === O.norm(x) }, x)))),
          fld('Margem de ameaça', numb(a, 'cm', { min: 10, max: 20 })),
          fld('Multiplicador do crítico', numb(a, 'm', { min: 2, max: 6 })))));
      const habRows = v.hab.map((a, i) => h('div', 'op-thhab', h('div', 'op-thatk-h', txt(a, 'n', 'Nome da habilidade', 40), h('select', { class: 'rt-sel', onchange: (e) => (a.t = e.target.value) }, [['', 'Tipo'], ['padrão', 'Ação padrão'], ['movimento', 'Movimento'], ['completa', 'Completa'], ['livre', 'Livre'], ['reação', 'Reação'], ['passiva', 'Passiva']].map(([id, l]) => h('option', { value: id, selected: (a.t || '') === id }, l))), btn('rt-ib', 'x', null, () => { v.hab.splice(i, 1); draw(); }, 'Tirar')),
        h('textarea', { class: 'rt-in', rows: 2, maxLength: 500, placeholder: 'O que ela faz (como você quer lembrar na hora)', oninput: (e) => (a.x = e.target.value) }, a.x || '')));
      fill(box,
        h('div', 'op-hbscroll',
          h('p', 'op-intro', rec ? 'Mudar aqui muda a lista da mesa. Tokens que já estão no mapa continuam como estão.' : m ? `Cópia de ${m.n}: o original do livro não muda. Ajuste o que quiser e salve como criatura da mesa.` : 'Monte uma criatura do zero. Para ter uma base, use "Partir de uma ameaça do livro".'),
          !rec && h('select', { class: 'rt-sel', onchange: (e) => { const b = (T.D._ab || T.D.ameacas).find((x) => x.id === e.target.value); if (b) { const keep = v.n; Object.assign(v, JSON.parse(JSON.stringify(cleanThreat(b))), { from: b.n, n: keep || `${b.n} (mesa)`.slice(0, 40) }); draw(); } } },
            h('option', { value: '' }, 'Partir de uma ameaça do livro…'), (T.D._ab || T.D.ameacas).map((x) => h('option', { value: x.id }, `${x.n} (VD ${x.vd})`))),
          imgBox(),
          h('div', 'op-row2', fld('Nome', txt(v, 'n', 'Ex.: Zumbi de Sangue', 40), 'grow'), fld('VD', numb(v, 'vd', { min: 1, max: 999 })), fld('Tamanho', h('select', { class: 'rt-sel', onchange: (e) => (v.tam = e.target.value) }, TAMS.map((x) => h('option', { value: x, selected: v.tam === x }, x))))),
          fld('Elementos (o primeiro marcado é o principal e define o banner)', h('div', 'op-chips', Object.entries(O.ELEM).map(([id, e]) => {
            const all = [v.el, ...(v.el2 || [])].filter((x) => O.ELEM[x]), at = all.indexOf(id);
            return h('button', { type: 'button', class: 'rt-chip' + (at >= 0 ? ' on' : ''), title: at === 0 ? 'Elemento principal' : at > 0 ? 'Elemento secundário' : 'Adicionar', onclick: () => {
              const old = v.el, nx = at >= 0 ? all.filter((x) => x !== id) : [...all, id].slice(0, 5);
              v.el = nx[0] || ''; v.el2 = nx.slice(1);
              if (v.el !== old) delete v.bn;
              draw();
            } }, (at === 0 ? '★ ' : '') + e.n);
          }))),
          h('div', 'op-grid4', fld('Defesa', numb(v, 'def', { max: 99 })), fld('PV', numb(v, 'pv', { min: 1, max: 9999, on: () => { v.mach = Math.floor(v.pv / 2); machEl.textContent = v.mach; } })), fld('Machucado (metade)', machEl), fld('Deslocamento (m)', h('input', { class: 'rt-in', type: 'number', min: 0, max: 60, value: O.int(/\d+/.exec(v.desl)?.[0], 9), oninput: (e) => (v.desl = `${O.clamp(+e.target.value || 0, 0, 60)}m`) }))),
          h('span', 'op-sub', 'Atributos'),
          h('div', 'op-grid5', O.AT.map((a) => { const k = { a: 'agi', f: 'for', i: 'int', p: 'pre', v: 'vig' }[a.id]; return fld(a.s, numb(v.at, k, { min: 0, max: 9 })); })),
          h('span', 'op-sub', 'Testes'),
          h('div', 'op-grid3', pr('ini', 'Iniciativa'), pr('perc', 'Percepção'), pr('fort', 'Fortitude'), pr('ref', 'Reflexos'), pr('von', 'Vontade')),
          h('div', 'op-grid3', fld('Resistências', txt(v, 'res', 'Balístico 5, Morte 10', 80)), fld('Vulnerabilidades', txt(v, 'vul', 'Fogo', 60)), fld('Imunidades', txt(v, 'imu', 'Mental', 60))),
          h('span', 'op-sub', 'Ataques'),
          atkRows,
          v.atk.length < 5 && btn('rt-chip', 'plus', 'Adicionar ataque', () => { v.atk.push({ n: '', t: 'cc', m: 2, cm: 20, a: [2, 8], d: '2d6', tp: 'Impacto' }); draw(); }),
          h('span', 'op-sub', 'Habilidades'),
          habRows,
          v.hab.length < 10 && btn('rt-chip', 'plus', 'Adicionar habilidade', () => { v.hab.push({ n: '', t: '', x: '' }); draw(); })),
        h('div', 'op-hbfoot',
          rec && btn('rt-btn ghost danger', 'trash-2', 'Apagar', () => { mm.close(); delRec(rec); }),
          h('span', 'grow'),
          btn('rt-btn ghost', 'x', 'Cancelar', () => mm.close()),
          btn('rt-btn primary', 'check', rec ? 'Salvar' : 'Guardar na mesa', () => { if (hooks.saveThreat(v, rec)) { mm.close(); api.toast(`${v.n} está nas ameaças da mesa`); T.renderTab(); } })));
    };
    draw();
  };
  return hooks;
}
