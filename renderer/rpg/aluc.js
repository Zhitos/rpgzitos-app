// Alucinação individual: só os jogadores escolhidos veem ou ouvem. Para os outros nada muda, e a tela de quem é
// afetado nunca diz que é alucinação. Só o Mestre vê o que está acontecendo com quem. Vale em qualquer sistema.
//
// Criatura que não existe: é um token comum (rpgk) com  al = [uids que veem].  Vai junto com hid, então uma versão antiga
//   do app a esconde de todos. Não ocupa quadrado, não flanqueia, não ouve ninguém e as rolagens dela só vão para quem a vê.
// Imagem, vídeo, frase ou som: ficam no registro da mesa (rpgs):
//   aluc = { l: [{ id, to, ts, by, f, vd, x, m, d, s, v, lp }], pre: [{ f, by }] }
//     to  uids (nunca vazio)     f   arquivo do grupo; vd: é vídeo     x  frase
//     m   'susto' (tela cheia, de repente) ou 'vulto' (transparente, aparece devagar e não atrapalha o jogo)
//     d   segundos na tela (0 = até o Mestre tirar, só no vulto)
//     s   som do soundboard, v volume, lp repetindo até o Mestre tirar
//   pre: arquivos guardados para depois; o app dos jogadores já vai baixando, para o susto ser na hora.
const MAX_IMG = 8, MAX_VID = 30; // MB
const FRESCO = 10 * 60e3; // o que dura segundos só aparece se chegou agora
const VELHO = 12 * 3600e3; // sobra de outra sessão
const MAX = 8;
const FILE = /^f:[a-z0-9]{6,40}$/i;
const str = (v, n) => String(v ?? '').slice(0, n);
const uids = (l) => [...new Set((Array.isArray(l) ? l : []).filter((u) => typeof u === 'string' && u))].slice(0, 30);
export const DUR = [[1, '1 s'], [3, '3 s'], [6, '6 s'], [15, '15 s']];

// quem vê este token, se ele for uma alucinação; null = token de verdade
export function alOf(t) {
  const l = uids(t?.al);
  return l.length ? l : null;
}
export function cleanAluc(e) {
  if (!e || typeof e !== 'object' || !/^[a-z0-9]{4,40}$/i.test(e.id || '')) return null;
  const o = { id: e.id, to: uids(e.to), ts: Number.isFinite(e.ts) ? e.ts : 0, by: str(e.by, 80), f: FILE.test(e.f || '') ? e.f : '', vd: !!e.vd, x: str(e.x, 200).trim(), m: e.m === 'vulto' ? 'vulto' : 'susto', d: 0, s: str(e.s, 80), v: Number.isFinite(e.v) ? Math.min(1, Math.max(0, e.v)) : 0.8, lp: false };
  o.d = o.m === 'vulto' && e.d === 0 ? 0 : DUR.some(([d]) => d === e.d) ? e.d : 3;
  o.lp = !!o.s && e.lp === true;
  return o.to.length && (o.f || o.x || o.s) ? o : null;
}
const temImagem = (e) => !!(e.f || e.x);
export const fica = (e) => e.lp || (temImagem(e) && e.d === 0); // só acaba quando o Mestre tirar
const vale = (e, now) => (fica(e) ? now - e.ts < VELHO : Math.abs(now - e.ts) < FRESCO);
export const alucAtivas = (list, now = Date.now()) => (Array.isArray(list) ? list : []).map(cleanAluc).filter((e) => e && vale(e, now));
export const alucDe = (list, uid, now) => alucAtivas(list, now).filter((e) => e.to.includes(uid));
// sons que ficam repetindo para esta pessoa (o app toca: ver VOZ.sync)
export const alucLoops = (list, uid, now) => alucDe(list, uid, now).filter((e) => e.lp);

export function installAluc(T) {
  const { h, R, api, S, ic, btn, me, fill } = T;
  const gm = () => T.isGm();
  const note = (t) => h('small', 'muted', t);
  const list = () => (S.cp ? T.state().aluc?.l : null) || [];
  const put = (patch) => T.putState({ aluc: { ...(T.state().aluc || {}), ...patch } });
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento: vale só até fechar */ } };
  const curto = (uid) => (T.playerList().find((p) => p.uid === uid)?.label || T.userName(uid)).split(' · ')[0];
  const quem = (to) => to.map(curto).join(', ');
  T.alQuem = (t) => { const l = alOf(t); return l ? quem(l) : ''; };
  const titulo = (e) => e.x || (e.f ? (e.vd ? 'Vídeo' : 'Imagem') : api.voz?.sons().find((s) => s.id === e.s)?.name || 'Som');

  // ------------------------------------------------------------ o que aparece
  // e = { f, by, vd, x, m, d, s, v }. Não bloqueia cliques: a mesa continua embaixo. Só surge quando o arquivo já chegou.
  const naTela = new Map(); // id -> { el, stop }
  async function mostrar(e, { onShow } = {}) {
    const it = { el: null, stop: null };
    naTela.set(e.id, it);
    let media = null;
    if (e.f) {
      const url = await api.fileUrl(e.f, e.by);
      if (naTela.get(e.id) !== it) return false; // o Mestre tirou enquanto baixava
      if (!url && !e.x) return naTela.delete(e.id), false;
      if (url) {
        media = e.vd ? h('video', { src: url, playsInline: true, loop: true }) : h('img', { src: url, alt: '', draggable: false });
        if (e.vd) media.volume = e.v ?? 0.8;
        else await media.decode?.().catch(() => {});
      }
    }
    if (naTela.get(e.id) !== it) return false;
    it.el = h('div', { class: `rt-aluc ${e.m}${media ? '' : ' so-texto'}`, 'aria-live': 'polite' }, media, e.x && h('p', null, e.x));
    if (e.d) it.el.style.setProperty('--d', e.d + 's');
    T.root.append(it.el);
    if (e.vd) media?.play().catch(() => { media.muted = true; return media.play(); }).catch(() => {});
    if (e.s && !e.lp) api.voz?.ouvir(e.s, e.v);
    let t = 0;
    it.stop = (now) => {
      clearTimeout(t);
      naTela.delete(e.id);
      const end = () => { media?.pause?.(); it.el.remove(); };
      if (now || e.m === 'susto') return end();
      it.el.classList.add('sai');
      setTimeout(end, 900);
    };
    if (e.d) t = setTimeout(() => it.stop(), e.d * 1000);
    onShow?.();
    return true;
  }
  T.efeito = mostrar;
  const tirarDaTela = (id, now) => { const it = naTela.get(id); it?.stop ? it.stop(now) : naTela.delete(id); };
  T.dropAluc = () => [...naTela.keys()].forEach((id) => tirarDaTela(id, true));

  // cada efeito que dura segundos acontece uma vez só, mesmo se a pessoa sair e voltar
  const vistoKey = () => 'rpgz.aluc.' + S.cp;
  const vistos = {};
  T.jaViu = (id) => (vistos[S.cp] ??= new Set(read(vistoKey(), []))).has(id);
  T.marcaVisto = (id) => {
    T.jaViu(id);
    vistos[S.cp].add(id);
    write(vistoKey(), [...vistos[S.cp]].slice(-60));
  };
  const avisei = new Set();
  const avisa = (e) => {
    if (avisei.has(e.id)) return;
    avisei.add(e.id);
    api.send({ t: 'aluc', cp: S.cp, id: e.id }); // para o Mestre saber que chegou
  };
  const baixados = new Set();
  let fila = Promise.resolve();
  T.syncAluc = () => {
    if (!S.cp || S.lobby || T.sheetsOnly(T.cp())) return T.dropAluc();
    T.syncTelaTag();
    if (gm()) return;
    const minhas = alucDe(list(), me.id);
    // só o que "fica" sai quando o Mestre tira; o que dura segundos termina sozinho
    for (const id of naTela.keys()) if (ficam.has(id) && !minhas.some((e) => e.id === id)) { ficam.delete(id); tirarDaTela(id); }
    for (const e of minhas) {
      if (temImagem(e)) {
        if (naTela.has(e.id) || (e.d && T.jaViu(e.id))) continue;
        if (e.d) T.marcaVisto(e.id);
        else ficam.add(e.id);
        mostrar(e, { onShow: () => avisa(e) });
      } else if (e.lp) avisa(e);
      else if (!T.jaViu(e.id)) {
        T.marcaVisto(e.id);
        Promise.resolve(api.voz?.ouvir(e.s, e.v)).then((ok) => ok && avisa(e));
      }
    }
    for (const p of (Array.isArray(T.state().aluc?.pre) ? T.state().aluc.pre : []).slice(0, 12)) {
      if (!FILE.test(p?.f || '') || baixados.has(p.f)) continue;
      baixados.add(p.f);
      fila = fila.then(() => api.getBlob(p.f, str(p.by, 80))).then((b) => b || baixados.delete(p.f), () => baixados.delete(p.f));
    }
  };
  const ficam = new Set();

  // ------------------------------------------------------------ o lado do Mestre
  const chegou = {}; // id do efeito -> uids que já perceberam
  T.onAluc = (id, uid) => {
    const e = gm() && list().map(cleanAluc).find((x) => x?.id === id);
    if (!e || !e.to.includes(uid) || chegou[id]?.has(uid)) return;
    (chegou[id] ||= new Set()).add(uid);
    api.toast(`${curto(uid)} percebeu: ${titulo(e)}`);
    T.syncTelaTag();
  };
  T.clearAluc = () => gm() && list().length && put({ l: [] });
  const tirar = (id) => put({ l: list().filter((x) => x.id !== id) });
  // no aviso do mapa ("na tela de..."): o que continua até o Mestre tirar
  T.alucRows = () => (gm() ? alucAtivas(list()).filter(fica).map((e) => h('div', 'rt-telarow', ic('brain'), h('span', null, h('b', null, titulo(e)), ` só para ${quem(e.to)}${e.to.every((u) => chegou[e.id]?.has(u)) ? '' : ' (chegando)'}`), btn('rt-link', null, 'Tirar', () => tirar(e.id)))) : []);
  T.alucTake = (id) => gm() && tirar(id);
  T.alucLive = () => (gm() ? alucAtivas(list()).filter(fica).map((e) => ({ id: e.id, t: titulo(e), quem: quem(e.to) })) : []);
  const disparar = (e) => put({ l: [...alucAtivas(list()).filter((o) => fica(o) || Date.now() - o.ts < 3 * 60e3), e].slice(-MAX) });

  const kept = () => (read('rpgz.alucKept.' + S.cp, []) || []).map(cleanGuardado).filter(Boolean);
  // o guardado pode não ter ninguém escolhido ainda
  const cleanGuardado = (e) => { const o = cleanAluc({ ...e, to: uids(e?.to).length ? e.to : ['-'] }); return o && { ...o, to: o.to.filter((u) => u !== '-') }; };
  function setKept(l) {
    l = l.slice(0, 20);
    write('rpgz.alucKept.' + S.cp, l);
    put({ pre: l.filter((e) => e.f && e.by === me.id).slice(0, 12).map((e) => ({ f: e.f, by: e.by })) });
  }

  // ---- criatura que não existe
  T.setAl = (id, to) => {
    const t = api.get(id);
    if (t && !t.cid) T.putTok(t, { al: to, hid: true });
  };
  // o que era alucinação passa a existir para todos
  const tornarReal = (id) => {
    const t = api.get(id);
    if (!t) return;
    const at = T.isFree(t.x, t.y, t.sz || 1, t.id, t.sc || 'main') ? {} : T.findFree(t.x, t.y, t.sz || 1, t.id, t.sc || 'main') || {};
    T.putTok(t, { ...at, al: null, hid: false });
  };
  const some = (id) => api.put({ k: 'rpgk', id, del: true });
  // botão "Visível / Escondido" das ações da criatura, que vira o da alucinação quando ela é uma
  T.visBtn = (inf) => (alOf(inf.tok)
    ? btn('rt-chip on', 'brain', 'Só ' + T.alQuem(inf.tok) + ' vê', () => T.alucDialog({ tok: inf.id }), 'Alucinação: mudar quem vê, ou tornar real')
    : [btn('rt-chip', inf.hid ? 'eye-off' : 'eye', inf.hid ? 'Escondido' : 'Visível', () => T.putTok(inf.tok, { hid: !inf.hid }), 'Jogadores só veem tokens visíveis'),
      btn('rt-chip', 'brain', 'Alucinação', () => T.alucDialog({ tok: inf.id }), 'Só os jogadores que você escolher veem esta criatura')]);
  // perto de quem vai ver, para a névoa não esconder
  const pertoDe = (to, sz) => {
    const p = T.tokensIn().find((t) => t.cid && to.includes(T.tokOwner(t)));
    const m = T.map();
    return p ? T.findFree(p.x + 2, p.y, sz) : T.findFree((m.cols || 30) / 2, (m.rows || 20) / 2, sz);
  };
  function criar(st, to) {
    const src = st.base ? T.info(api.get(st.base)) : null;
    const sz = src ? src.sz : st.sz;
    const at = pertoDe(to, sz);
    if (!at) return api.toast('Não há espaço livre no mapa');
    const nome = (st.n.trim() || src?.name || 'Vulto').slice(0, 60);
    const look = src ? (src.char ? { img: src.char.d.img || '' } : { img: src.tok.img || '', ...(src.tok.simg ? { simg: src.tok.simg } : {}), ...(src.tok.tkf ? { tkf: src.tok.tkf } : {}) }) : { img: st.f };
    const npc = src?.mon ? { ...src.mon, n: nome } : { n: nome, pv: 10, pvMax: 10, at: {}, atk: [], ab: [] };
    api.put({ k: 'rpgk', id: 'rpgk:' + R.rid(12), cp: S.cp, sc: T.scId(), uid: '', ...at, sz, side: src?.side || 'e', cond: [], npc, ...look, hid: true, al: to });
    return true;
  }

  T.alucDialog = ({ tok = '' } = {}) => {
    if (!gm()) return;
    const cur0 = tok && api.get(tok);
    const app = !!T.sys?.app; // o Tenebra tem o próprio tabuleiro: aqui ficam só imagem, frase e som
    const st = { tab: app ? 'efe' : 'cri', to: new Set(cur0 ? alOf(cur0) || [] : T.playerList().length === 1 ? [T.playerList()[0].uid] : []), base: '', n: '', sz: 1, f: '', fname: '', vd: false, x: '', m: 'susto', d: 3, s: '', v: 0.8, lp: false };
    const box = h('div', 'rt-wiz rt-teladlg rt-alucdlg');
    let m = null, busy = false;
    const field = (l, el) => h('label', 'rt-f', h('span', null, l), el);
    const seg = (items, v, pick) => h('div', 'rt-seg', items.map(([id, l, t]) => h('button', { class: v === id ? 'on' : '', title: t, onclick: () => pick(id) }, l)));
    const set = (patch) => { Object.assign(st, patch); draw(); };
    const alvo = () => (st.to.size ? [...st.to] : (api.toast('Escolha quem percebe'), null));
    const takeFile = async (f, vid) => {
      if (!f || busy) return;
      const isVid = /^video\//.test(f.type);
      if (!/^image\/(png|jpe?g|webp|gif)$/i.test(f.type) && !(vid && isVid)) return api.toast(vid ? 'Use uma imagem (PNG, JPG, WEBP, GIF) ou um vídeo (MP4, WebM)' : 'Use uma imagem PNG, JPG, WEBP ou GIF');
      const max = isVid ? MAX_VID : MAX_IMG;
      if (f.size > max * 1024 * 1024) return api.toast(`O arquivo passa de ${max} MB`);
      busy = true;
      try { Object.assign(st, { f: await api.addFile(f), fname: f.name, vd: isVid }); } catch { api.toast('Não consegui abrir este arquivo'); } finally { busy = false; }
      draw();
    };
    const fileBox = (what, vid) => {
      const over = (on) => (e) => { e.preventDefault(); e.stopPropagation(); el.classList.toggle('over', on); };
      const pick = () => {
        const inp = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif' + (vid ? ',video/mp4,video/webm' : '') });
        inp.onchange = () => takeFile(inp.files[0], vid);
        inp.click();
      };
      const el = h('button', { class: 'rt-tela-file', onclick: pick, ondragover: over(true), ondragleave: over(false), ondrop: (e) => { over(false)(e); takeFile(e.dataTransfer?.files?.[0], vid); } },
        ic('upload', ''), h('b', null, st.f ? st.fname || 'Arquivo escolhido' : what), h('small', null, st.f ? 'Clique para trocar' : 'Clique ou arraste o arquivo para cá'));
      return [el, st.f && btn('rt-link', null, 'Tirar o arquivo', () => set({ f: '', fname: '', vd: false }))];
    };
    const quemVe = () => {
      const pl = T.playerList();
      return h('div', 'rt-f', h('span', null, 'Quem percebe'),
        h('div', 'rt-chips', app && pl.length > 1 && btn('rt-chip', 'users', 'Todos', () => set({ to: new Set(pl.map((p) => p.uid)) })), pl.length ? pl.map((p) => h('label', { class: 'rt-chip' + (st.to.has(p.uid) ? ' on' : '') }, h('input', { type: 'checkbox', checked: st.to.has(p.uid), onchange: (e) => { e.target.checked ? st.to.add(p.uid) : st.to.delete(p.uid); draw(); } }), p.label)) : note('Nenhum jogador tem ficha nesta campanha ainda.')));
    };
    // uma criatura já escolhida (veio do botão dela)
    const umaCriatura = () => {
      const t = api.get(tok);
      if (!t) return m.close();
      const eh = alOf(t);
      fill(box, quemVe(),
        note(`${T.info(t).name} some do mapa para os outros. Quem a vê não recebe nenhum aviso.`),
        h('div', 'rt-row',
          btn('rt-btn primary', 'brain', eh ? 'Salvar' : 'Virar alucinação', () => { const to = alvo(); if (to) { T.setAl(tok, to); m.close(); } }),
          eh && btn('rt-btn ghost', 'eye', 'Tornar real', () => { tornarReal(tok); m.close(); }, 'Todos passam a ver'),
          eh && btn('rt-btn ghost danger', 'x', 'Tirar do mapa', () => { some(tok); m.close(); })));
    };
    const criatura = () => {
      const infos = T.tokensIn().map(T.info);
      const mons = infos.filter((i) => !i.char && !alOf(i.tok)), chars = infos.filter((i) => i.char), al = infos.filter((i) => alOf(i.tok));
      const opts = (l, items) => items.length > 0 && h('optgroup', { label: l }, items.map((i) => h('option', { value: i.id, selected: st.base === i.id }, i.name)));
      return [
        field('Aparência', h('select', { class: 'rt-sel', onchange: (e) => set({ base: e.target.value }) }, h('option', { value: '' }, 'Uma imagem minha'), opts('Igual a uma criatura da cena', mons), opts('Igual a um personagem', chars))),
        !st.base && fileBox('Escolher a imagem (opcional)', false),
        field('Nome que aparece', h('input', { class: 'rt-in', value: st.n, maxLength: 60, placeholder: (st.base && T.info(api.get(st.base))?.name) || 'Vulto', oninput: (e) => (st.n = e.target.value) })),
        !st.base && h('div', 'rt-f', h('span', null, 'Tamanho'), seg([1, 2, 3, 4].map((v) => [v, `${v}x${v}`]), st.sz, (sz) => set({ sz }))),
        h('div', 'rt-row', btn('rt-btn primary', 'brain', 'Pôr no mapa', () => { const to = alvo(); if (to && criar(st, to)) { api.toast(`Só ${quem(to)} vê`); m.close(); } })),
        note('Aparece perto do personagem escolhido e você move como qualquer criatura. Não ocupa quadrado: quem não vê passa por cima. As rolagens e o som dela também só chegam a quem vê.'),
        al.length > 0 && h('div', 'rt-telalist', h('h4', null, 'Alucinações nesta cena'), al.map((i) => h('div', 'rt-telarow', ic('brain'), h('span', null, h('b', null, i.name), ` · ${T.alQuem(i.tok)}`),
          btn('rt-chip', 'eye', 'Tornar real', () => { tornarReal(i.id); draw(); }, 'Todos passam a ver'), btn('rt-chip danger', 'x', 'Tirar', () => { some(i.id); draw(); }))))];
    };
    const montar = (to) => {
      if (!st.f && !st.x.trim() && !st.s) return void api.toast('Escolha uma imagem, escreva uma frase ou escolha um som');
      return { id: R.rid(10), to, ts: Date.now(), by: me.id, f: st.f, vd: st.vd, x: st.x, m: st.m, d: st.d, s: st.s, v: st.v, lp: st.lp };
    };
    const efeito = () => {
      const sons = api.voz?.sons() || [], saved = kept(), vis = !!st.f;
      const on = alucAtivas(list()).filter(fica);
      const aparece = h('div', 'rt-aluc-como',
        h('div', 'rt-f', h('span', null, 'Como aparece'), seg([['susto', 'Susto', 'Tela cheia, de repente'], ['vulto', 'Vulto', 'Transparente, surge e some devagar']], st.m, (v) => set({ m: v, d: v === 'susto' && !st.d ? 3 : st.d }))),
        h('div', 'rt-f', h('span', null, 'Por quanto tempo'), seg([...DUR, ...(st.m === 'vulto' ? [[0, 'Até eu tirar']] : [])], st.d, (d) => set({ d }))));
      return [
        fileBox('Escolher uma imagem ou um vídeo (opcional)', true),
        field('Frase (opcional)', h('input', { class: 'rt-in', value: st.x, maxLength: 200, placeholder: 'Ex.: Eles não são quem você pensa', oninput: (e) => { const had = !!st.x.trim(); st.x = e.target.value; if (had !== !!st.x.trim()) aparece.hidden = !vis && !st.x.trim(); } })),
        ((aparece.hidden = !vis && !st.x.trim()), aparece),
        field('Som (opcional)', h('select', { class: 'rt-sel', onchange: (e) => set({ s: e.target.value }) }, h('option', { value: '' }, sons.length ? 'Nenhum' : 'O soundboard do servidor está vazio'), sons.map((x) => h('option', { value: x.id, selected: st.s === x.id }, x.name)))),
        st.s && h('div', 'rt-row', h('input', { type: 'range', class: 'rt-range grow', 'aria-label': 'Volume', min: 0, max: 100, step: 5, value: Math.round(st.v * 100), onchange: (e) => (st.v = e.target.value / 100) }), btn('rt-chip', 'play', 'Ouvir', () => api.voz?.ouvir(st.s, st.v), 'Toca só para você')),
        st.s && h('label', 'rt-check', h('input', { type: 'checkbox', checked: st.lp, onchange: (e) => (st.lp = e.target.checked) }), 'Repetir até eu tirar'),
        h('div', 'rt-row',
          btn('rt-btn primary', 'brain', 'Fazer acontecer', () => { const to = alvo(), e = to && montar(to); if (!e) return; disparar(e); api.toast(`Só para ${quem(to)}`); draw(); }),
          btn('rt-btn ghost', 'eye', 'Ver prévia', () => { const e = montar([me.id]); if (e) mostrar({ ...e, m: st.m, d: e.d || 4, lp: false }); }, 'Acontece só na sua tela'),
          btn('rt-btn ghost', 'bookmark', 'Guardar', () => { const e = montar([...st.to]); if (!e) return; setKept([e, ...kept()]); set({ f: '', fname: '', vd: false, x: '', s: '', lp: false }); api.toast('Guardado para depois'); }, 'Deixa pronto; os jogadores já vão baixando o arquivo, sem saber')),
        note(app ? 'Só acontece para quem você marcou, sem nenhum aviso. Você é avisado quando chega na pessoa. Para tocar um arquivo do computador, use "Áudio" em Mostrar na tela.' : 'Quem percebe não recebe nenhum aviso de que é alucinação. Você é avisado quando chega na tela da pessoa.'),
        on.length > 0 && h('div', 'rt-telalist', h('h4', null, 'Acontecendo agora'), on.map((e) => h('div', 'rt-telarow', ic('brain'), h('span', null, h('b', null, titulo(e)), ` · ${quem(e.to)}`), btn('rt-chip danger', 'x', 'Tirar', () => { tirar(e.id); draw(); })))),
        saved.length > 0 && h('div', 'rt-telalist', h('h4', null, 'Guardadas'), saved.map((e) => h('div', 'rt-telarow', ic(e.f ? (e.vd ? 'video' : 'image') : e.x ? 'scroll' : 'volume-2'), h('span', null, h('b', null, titulo(e))),
          btn('rt-chip', 'play', 'Usar', () => { st.to = new Set(e.to.length ? e.to : st.to); set({ f: e.f, fname: '', vd: e.vd, x: e.x, m: e.m, d: e.d, s: e.s, v: e.v, lp: e.lp }); box.scrollTop = 0; }, 'Traz para cima, para você conferir e fazer acontecer'),
          btn('rt-chip danger', 'x', null, () => { setKept(kept().filter((x) => x.id !== e.id)); draw(); }, 'Apagar')))),
      ];
    };
    function draw() {
      if (tok) return umaCriatura();
      const top = box.scrollTop;
      fill(box, !app && seg([['cri', 'Criatura no mapa'], ['efe', 'Imagem, frase ou som']], st.tab, (tab) => set({ tab, f: '', fname: '', vd: false })), quemVe(), st.tab === 'cri' ? criatura() : efeito());
      box.scrollTop = top;
    }
    m = T.modal(app ? 'Som, frase ou susto' : 'Alucinação', box);
    draw();
  };
}
