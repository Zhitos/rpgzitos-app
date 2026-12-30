// "Mostrar na tela": o Mestre põe uma imagem, um vídeo ou um item no meio da tela dos jogadores, por cima da mesa,
// sem mexer na cena. Vale para todos ou só para quem ele escolher, em qualquer sistema.
//
// Fica no registro da mesa (rpgs), então quem entra depois também vê, e o Mestre tira quando quiser:
//   tela = { l: [{ id, k, t, x, f, yt, lp, a, z, to, ts, by }], pre: [{ f, by }] }
//     k   'img' | 'vid' | 'item' | 'aud'   t, x  título e descrição
//     f   arquivo do grupo (imagem ou vídeo)    yt  id de um vídeo do YouTube     lp  repetir o vídeo
//     a, z  trecho do vídeo em segundos: onde começa e onde termina (0 = começo / até o fim)
//     to  uids que veem ([] = todos)      ts  hora em que foi mostrado            by  quem mostrou (tem o arquivo)
//   pre: arquivos guardados para depois. O app dos jogadores já vai baixando, para o vídeo abrir na hora.
const MAX_IMG = 8, MAX_VID = 60, MAX_AUD = 20; // MB
const OLD = 12 * 3600e3; // o que sobrou de outra sessão não aparece mais
const FILE = /^f:[a-z0-9]{6,40}$/i;
const YT = /^[\w-]{11}$/;
const str = (v, n) => String(v ?? '').slice(0, n);

export function ytId(text) {
  const s = String(text || '').trim();
  const m = s.match(/(?:youtube\.com|music\.youtube\.com|youtube-nocookie\.com)\/(?:watch\?(?:\S*&)?v=|shorts\/|embed\/|live\/)([\w-]{11})(?![\w-])/i) || s.match(/youtu\.be\/([\w-]{11})(?![\w-])/i);
  return m ? m[1] : '';
}
// o tempo que já vem no link (t=90, t=1m30s, start=90)
export function ytStart(text) {
  const m = String(text || '').match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?(?=&|#|$|\s)/i);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
}
// "1:23,5" -> 83.5; "83" -> 83; vazio -> 0; texto que não é tempo -> null
export function parseTempo(text) {
  const s = String(text ?? '').trim().replace(',', '.');
  if (!s) return 0;
  if (!/^(\d+:){0,2}\d+(\.\d+)?$/.test(s)) return null;
  return Math.round(s.split(':').reduce((t, x) => t * 60 + +x, 0) * 10) / 10;
}
export function fmtTempo(sec) {
  const d = Math.max(0, Math.round((sec || 0) * 10)); // décimos
  const h = Math.floor(d / 36000), m = Math.floor(d / 600) % 60, s = Math.floor(d / 10) % 60;
  return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s).padStart(2, '0')}${d % 10 ? ',' + (d % 10) : ''}`;
}
const tempo = (v) => (Number.isFinite(v) && v > 0 && v < 86400 ? Math.round(v * 10) / 10 : 0);
// só o que dá para mostrar com segurança passa daqui (o registro vem pela rede)
export function cleanShow(e) {
  if (!e || typeof e !== 'object' || !['img', 'vid', 'item', 'aud'].includes(e.k) || !/^[a-z0-9]{4,40}$/i.test(e.id || '')) return null;
  const o = { id: e.id, k: e.k, t: str(e.t, 80).trim(), x: str(e.x, 600).trim(), f: FILE.test(e.f || '') ? e.f : '', yt: e.k === 'vid' && YT.test(e.yt || '') ? e.yt : '', lp: !!e.lp, to: (Array.isArray(e.to) ? e.to : []).filter((u) => typeof u === 'string' && u).slice(0, 30), ts: Number.isFinite(e.ts) ? e.ts : 0, by: str(e.by, 80) };
  if (o.k === 'vid') {
    o.a = tempo(e.a);
    o.z = tempo(e.z) > o.a ? tempo(e.z) : 0;
  }
  if ((o.k === 'img' || o.k === 'aud') && !o.f) return null;
  if (o.k === 'vid' && !o.f && !o.yt) return null;
  if (o.k === 'item' && !o.t) return null;
  return o;
}
// o que uid deve ver agora: o mais novo que é para ele. "after": hora do último que ele já viu e que saiu da tela
export function showFor(list, uid, { after = 0, now = Date.now() } = {}) {
  let best = null;
  for (const raw of Array.isArray(list) ? list : []) {
    const e = cleanShow(raw);
    if (!e || (e.to.length && !e.to.includes(uid)) || e.ts <= after || now - e.ts > OLD) continue;
    if (!best || e.ts > best.ts) best = e;
  }
  return best;
}
// põe um novo na lista: quem recebe o novo deixa de ver o anterior
export function addShow(list, e) {
  const keep = !e.to.length ? [] : (Array.isArray(list) ? list : []).map(cleanShow).filter(Boolean).map((o) => (o.to.length ? { ...o, to: o.to.filter((u) => !e.to.includes(u)), had: true } : o)).filter((o) => o.to.length || !o.had);
  return [...keep.map(({ had, ...o }) => o), e].slice(-8);
}

export function installTela(T) {
  const { h, R, api, S, ic, btn, me, fill } = T;
  const gm = () => T.isGm();
  const note = (t) => h('small', 'muted', t);
  const list = () => (S.cp ? T.state().tela?.l : null) || [];
  const live = () => list().map(cleanShow).filter((e) => e && Date.now() - e.ts < OLD);
  const put = (patch) => T.putState({ tela: { ...(T.state().tela || {}), ...patch } });
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento: vale só até fechar */ } };
  const doneKey = () => 'rpgz.tela.' + S.cp;
  const keptKey = () => 'rpgz.telaKept.' + S.cp;
  const whoText = (to) => (to.length ? to.map((u) => T.userName(u)).join(', ') : 'todos');
  const KIND = { img: ['image', 'Imagem'], vid: ['video', 'Vídeo'], item: ['sparkles', 'Item'], aud: ['volume-2', 'Áudio'] };

  // ------------------------------------------------------------ o que aparece
  let cur = null; // { e, el } na tela deste jogador
  const done = {}; // por campanha: hora do último que saiu da tela (o que é mais antigo não volta)
  const doneOf = () => (done[S.cp] ??= Number(read(doneKey(), 0)) || 0);
  function setDone(ts) {
    if (!(ts > doneOf())) return;
    done[S.cp] = ts;
    write(doneKey(), ts);
  }
  const abaixa = (e) => e.k === 'aud' || (e.k === 'vid' && !!T.sys?.app);
  const drop = () => {
    if (!cur) return;
    stop(cur.el);
    if (abaixa(cur.e)) T.duckTrilha(false);
    T.tenebraPausa(false);
    document.removeEventListener('keydown', onEsc, true);
    cur = null;
  };
  // Esc fecha, esteja o foco onde estiver
  const onEsc = (ev) => {
    if (ev.key !== 'Escape' || !(cur || pv)) return;
    ev.preventDefault();
    ev.stopPropagation();
    pv ? closePv() : cur.close();
  };
  // imagem ou vídeo com o aviso de carregando; e.by = quem tem o arquivo. edit: o player pequeno da janela do Mestre, que não
  // toca sozinho e mostra o vídeo inteiro, para ele achar o ponto. box.player = { time, seek, pause } quando é vídeo
  function media(e, { edit = false } = {}) {
    const box = h('div', 'rt-tela-m');
    if (e.yt) {
      const q = new URLSearchParams({ autoplay: edit ? 0 : 1, playsinline: 1, rel: 0, rpgtela: 1, enablejsapi: 1, origin: location.origin, ...(e.a ? { start: Math.floor(e.a) } : {}), ...(!edit && e.z ? { end: Math.ceil(e.z) } : {}) });
      const fr = h('iframe', { src: `https://www.youtube-nocookie.com/embed/${e.yt}?${q}`, allow: 'autoplay; encrypted-media; fullscreen', title: e.t || 'Vídeo do YouTube' });
      box.classList.add('yt');
      box.append(fr);
      // o player do YouTube conta por mensagem em que ponto está e aceita "vá para" e "pause"
      let now = null;
      const say = (o) => fr.contentWindow?.postMessage(JSON.stringify(o), 'https://www.youtube-nocookie.com');
      const cmd = (func, ...args) => say({ event: 'command', func, args });
      const again = () => { cmd('seekTo', e.a || 0, true); cmd('playVideo'); };
      const hear = (ev) => {
        if (!fr.isConnected) return window.removeEventListener('message', hear);
        if (ev.source !== fr.contentWindow || typeof ev.data !== 'string') return;
        let d;
        try { d = JSON.parse(ev.data); } catch { return; }
        const t = d?.info?.currentTime;
        const last = now;
        if (Number.isFinite(t)) now = t;
        if (edit) return;
        const ended = d?.info?.playerState === 0 || (d?.event === 'onStateChange' && d.info === 0);
        const cut = e.z && Number.isFinite(t) && last != null && last < e.z && t >= e.z && t - last < 2;
        if (ended || cut) e.lp ? again() : cut && cmd('pauseVideo');
      };
      window.addEventListener('message', hear);
      fr.addEventListener('load', () => say({ event: 'listening', id: 'rpgtela', channel: 'widget' }));
      box.player = { time: () => now, seek: (t) => cmd('seekTo', t, true), pause: () => cmd('pauseVideo') };
      return box;
    }
    if (!e.f) {
      box.append(h('div', 'rt-tela-none', ic('sparkles', '')));
      return box;
    }
    const wait = h('div', { class: 'rt-tela-wait', dataset: { wait: e.f } }, h('span', null, 'Carregando… '), h('b', 'pct'));
    box.append(wait);
    const fail = (msg) => fill(box, h('div', 'rt-tela-wait', msg));
    const load = () => api.fileUrl(e.f, e.by).then((url) => {
      if (!url) return fill(box, h('div', 'rt-tela-wait', h('span', null, 'O arquivo não chegou. '), btn('rt-btn ghost sm', 'refresh', 'Tentar de novo', () => { fill(box, wait); load(); })));
      if (e.k === 'aud') {
        const a = h('audio', { src: url, controls: true, loop: !!e.lp, onerror: () => a.getAttribute('src') && fail('Não consegui tocar este áudio.') });
        const tocar = btn('rt-btn primary', 'play', 'Ouvir', () => a.play().catch(() => {}));
        tocar.hidden = true;
        a.addEventListener('play', () => (tocar.hidden = true));
        fill(box, h('div', 'rt-tela-aud', ic('audio-lines', ''), a, tocar));
        box.player = { time: () => a.currentTime, seek: (t) => (a.currentTime = t), pause: () => a.pause() };
        if (edit) return;
        a.play().catch(() => (tocar.hidden = false)); // sem um toque antes, alguns celulares não deixam tocar sozinho
        return;
      }
      if (e.k !== 'vid') return fill(box, h('img', { src: url, alt: e.t || '', draggable: false, onerror: () => fail('Não consegui abrir esta imagem.') }));
      const v = h('video', { src: url, controls: true, loop: !edit && e.lp && !e.a && !e.z, playsInline: true, onerror: () => v.getAttribute('src') && fail('Este vídeo está num formato que o app não toca. Use MP4 (H.264) ou WebM.') });
      if (e.a) v.addEventListener('loadedmetadata', () => (v.currentTime = e.a), { once: true });
      fill(box, v);
      box.player = { time: () => v.currentTime, seek: (t) => (v.currentTime = t), pause: () => v.pause() };
      if (edit) return;
      if (e.a || e.z) segment(v, e);
      // sem um toque antes, alguns celulares só deixam tocar sem som
      v.play().catch(() => { v.muted = true; return v.play(); }).catch(() => {});
    });
    load();
    return box;
  }
  // toca só o trecho escolhido: no fim dele, volta ao começo do trecho ou para. Quem arrastar a barra além do fim continua vendo
  function segment(v, e) {
    let last = e.a, stopped = false;
    const again = () => { last = v.currentTime = e.a; v.play().catch(() => {}); };
    v.addEventListener('ended', () => e.lp && again());
    v.addEventListener('play', () => { if (stopped) { stopped = false; last = v.currentTime = e.a; } });
    const tick = () => {
      if (!v.isConnected) return;
      const t = v.currentTime;
      if (e.z && !v.seeking && !v.paused && last < e.z && t >= e.z && t - last < 1) {
        if (e.lp) again();
        else { v.pause(); stopped = true; }
      }
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const stop = (el) => {
    el.querySelectorAll('video, audio').forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); });
    el.remove();
  };
  // a tela que o jogador vê; a prévia do Mestre usa a mesma, para ser igual de verdade
  function view(e, label, buttons, onOut) {
    return h('div', { class: 'rt-telaov k-' + e.k, role: 'dialog', 'aria-label': e.t || label, onclick: (ev) => ev.target.classList.contains('rt-telaov') && onOut() },
      h('div', 'rt-tela-top', h('span', null, ic('tv'), label), h('div', 'rt-row', buttons)),
      media(e),
      (e.t || e.x) && h('div', 'rt-tela-txt', e.t && h('b', null, e.t), e.x && h('p', null, e.x)));
  }
  function open(e) {
    drop();
    const close = () => { setDone(e.ts); drop(); };
    const el = view(e, e.to.length === 1 ? 'O Mestre mostrou só para você' : 'O Mestre está mostrando', btn('rt-btn', 'x', 'Fechar', close), close);
    T.root.append(el);
    cur = { e, el, close };
    if (e.k === 'aud' || e.k === 'vid') T.tenebraPausa(true); // a trilha própria do Tenebra para enquanto isso
    if (abaixa(e)) T.duckTrilha(true); // a música abaixa enquanto o áudio toca
    document.addEventListener('keydown', onEsc, true);
  }
  // prévia: só na tela do Mestre, nada é enviado
  let pv = null;
  const closePv = () => {
    if (!pv) return;
    stop(pv);
    pv = null;
    if (!cur) document.removeEventListener('keydown', onEsc, true);
  };
  function openPv(e, onShow) {
    closePv();
    pv = view(e, `Prévia: só você está vendo. Vai para ${e.to.length ? whoText(e.to) : 'todos'}`, [btn('rt-btn primary', 'tv', 'Mostrar agora', () => { closePv(); onShow(); }), btn('rt-btn', 'x', 'Voltar e ajustar', closePv)], closePv);
    pv.classList.add('previa');
    T.root.append(pv);
    document.addEventListener('keydown', onEsc, true);
  }
  const fetched = new Set();
  T.syncTela = () => {
    const on = S.cp && !S.lobby && !T.sheetsOnly(T.cp());
    if (!on) return drop();
    syncTag();
    if (gm()) return drop();
    const e = showFor(list(), me.id, { after: doneOf() });
    if (cur && (!e || e.id !== cur.e.id)) {
      setDone(cur.e.ts);
      drop();
    }
    if (e && !cur) open(e);
    // o que o Mestre deixou pronto vai baixando sem aparecer; um de cada vez, para não pesar na call
    for (const p of (Array.isArray(T.state().tela?.pre) ? T.state().tela.pre : []).slice(0, 12)) {
      if (!FILE.test(p?.f || '') || fetched.has(p.f)) continue;
      fetched.add(p.f);
      queue = queue.then(() => api.getBlob(p.f, str(p.by, 80))).then((b) => b || fetched.delete(p.f), () => fetched.delete(p.f));
    }
  };
  let queue = Promise.resolve();
  T.closeTela = () => (pv ? (closePv(), true) : cur ? (cur.close(), true) : false);
  T.dropTela = () => { closePv(); drop(); }; // saiu da mesa: para o vídeo, sem contar como visto

  // ------------------------------------------------------------ o lado do Mestre
  T.clearTela = () => gm() && list().length && put({ l: [] });
  const take = (id) => put({ l: list().filter((x) => x.id !== id) });
  // aviso no mapa: o que está na tela de quem, com o botão de tirar
  function syncTag() {
    T.tenebraTela();
    const tag = T.telaTag()?.tela;
    if (!tag) return;
    const l = gm() ? live() : [], al = T.alucRows();
    tag.hidden = !l.length && !al.length;
    if (!tag.hidden) fill(tag, h('div', null, al, l.map((e) => h('div', 'rt-telarow', ic('tv'), h('span', null, h('b', null, e.t || KIND[e.k][1]), ` na tela de ${whoText(e.to)}`), btn('rt-link', null, 'Tirar', () => take(e.id))))));
  }
  T.syncTelaTag = syncTag;
  T.telaLive = () => (gm() ? live() : []).map((e) => ({ id: e.id, t: e.t || KIND[e.k][1], quem: whoText(e.to) }));
  const kept = () => (read(keptKey(), []) || []).map(cleanShow).filter(Boolean);
  function setKept(l) {
    write(keptKey(), l.slice(0, 30));
    put({ pre: l.filter((e) => e.f && e.by === me.id).slice(0, 12).map((e) => ({ f: e.f, by: e.by })) });
  }
  // itens que o app conhece: do livro (quando o sistema tem lista) e os que já estão nas fichas
  function itemBook() {
    const out = new Map();
    for (const i of T.sysx?.U?.catalog?.() || (!T.sysx && T.D?.gear) || []) if (i.n && !out.has(R.norm(i.n))) out.set(R.norm(i.n), { n: i.n, x: i.x || '', src: i });
    for (const c of T.chars()) for (const i of c.d.inv || []) if (i.n && !out.has(R.norm(i.n))) out.set(R.norm(i.n), { n: i.n, x: i.x || '' });
    return out;
  }
  function give(cid, name, text, img = '') {
    const c = T.charById(cid);
    if (!c) return;
    const inv = (c.d.inv || []).map((x) => ({ ...x }));
    const hit = itemBook().get(R.norm(name));
    if (T.sys.id === 'op2') inv.push({ n: name.slice(0, 60), m: 0, x: text.slice(0, 300), w: false, rg: 'cac', esp: 1, ...(img ? { img } : {}) });
    else if (T.sys.id === 'assim') inv.push({ ...T.sysx.U.toItem({ ...(hit?.src || {}), n: name.slice(0, 60), x: text.slice(0, 300) }), ...(img ? { img } : {}) });
    else if (T.sys.id === 'op') {
      const same = inv.find((x) => R.norm(x.n) === R.norm(name) && x.k === 'i');
      if (same) same.q = (same.q || 1) + 1;
      else inv.push({ ...(hit?.src ? T.sysx.U.toItem(hit.src) : { n: name.slice(0, 60), q: 1, e: 1, cat: '0', k: 'i', x: text.slice(0, 160) }), eq: 0, ...(img ? { img } : {}) });
    } else {
      const same = inv.find((x) => R.norm(x.n) === R.norm(name));
      if (same) same.q += 1;
      else inv.push({ n: name, q: 1, eq: 0 });
    }
    T.putChar(c, { ...c.d, inv });
    T.note(`${c.d.name || 'Personagem'} recebeu: ${name}.`, 'sys');
  }

  // põe algo pronto na tela (usado pelo roteiro das missões)
  T.telaShow = ({ k, t = '', x = '', f = '', lp = false, to = [] }) => {
    if (!gm()) return null;
    const e = cleanShow({ id: R.rid(10), k, t, x, f, lp, to, ts: Math.max(Date.now(), ...list().map((o) => (o.ts || 0) + 1)), by: me.id });
    if (!e) return null;
    put({ l: addShow(list(), e) });
    api.toast(`Na tela de ${whoText(e.to)}`);
    return e;
  };
  T.telaTake = (id) => gm() && take(id);
  T.telaDialog = ({ k = 'img' } = {}) => {
    if (!gm()) return;
    const app = !!T.sys?.app; // no Tenebra dá para mandar também um áudio do computador (nos outros isso fica no roteiro da missão)
    const st = { k, t: '', x: '', f: '', yt: '', link: '', lp: false, a: 0, z: 0, src: 'file', all: true, to: new Set(), give: '' };
    const box = h('div', 'rt-wiz rt-teladlg');
    let m = null;
    let busy = false;
    const takeFile = async (f) => {
      if (!f || busy) return;
      const vid = st.k === 'vid', isVid = /^video\//.test(f.type), aud = st.k === 'aud';
      if (aud && !/^audio\//.test(f.type)) return api.toast('Use um áudio MP3, OGG, WAV ou M4A');
      if (!aud && (vid ? !isVid && f.type !== 'image/gif' : !/^image\/(png|jpe?g|webp|gif)$/i.test(f.type))) return api.toast(vid ? 'Use um vídeo MP4 ou WebM, ou um GIF' : 'Use uma imagem PNG, JPG, WEBP ou GIF');
      const max = aud ? MAX_AUD : isVid ? MAX_VID : MAX_IMG;
      if (f.size > max * 1024 * 1024) return api.toast(isVid ? `O vídeo passa de ${max} MB. Corte um trecho ou use um link do YouTube` : `${aud ? 'O áudio' : 'A imagem'} passa de ${max} MB`);
      busy = true;
      try {
        Object.assign(st, { f: await api.addFile(f), fname: f.name, gif: !isVid && vid, yt: '', link: '', a: 0, z: 0 }); // GIF animado é tratado como imagem
      } catch {
        api.toast('Não consegui abrir este arquivo');
      } finally {
        busy = false;
      }
      draw();
    };
    const pickFile = () => {
      const inp = h('input', { type: 'file', accept: st.k === 'aud' ? 'audio/*' : st.k === 'vid' ? 'video/mp4,video/webm,image/gif' : 'image/png,image/jpeg,image/webp,image/gif' });
      inp.onchange = () => takeFile(inp.files[0]);
      inp.click();
    };
    // área grande para clicar ou soltar um arquivo do computador
    const fileBox = () => {
      const what = st.k === 'aud' ? 'um áudio' : st.k === 'vid' ? 'um vídeo' : st.k === 'item' ? 'a imagem do item (opcional)' : 'uma imagem';
      const over = (on) => (e) => { e.preventDefault(); e.stopPropagation(); el.classList.toggle('over', on); };
      const el = h('button', { class: 'rt-tela-file', onclick: pickFile, ondragover: over(true), ondragleave: over(false), ondrop: (e) => { over(false)(e); takeFile(e.dataTransfer?.files?.[0]); } },
        ic('upload', ''), h('b', null, st.f ? st.fname || 'Arquivo escolhido' : `Escolher ${what} do computador`), h('small', null, st.f ? 'Clique para trocar' : st.k === 'aud' ? `MP3, OGG, WAV ou M4A, até ${MAX_AUD} MB. Clique ou arraste o arquivo para cá` : st.k === 'vid' ? `MP4, WebM ou GIF, até ${MAX_VID} MB. Clique ou arraste o arquivo para cá` : `PNG, JPG, WEBP ou GIF, até ${MAX_IMG} MB. Clique ou arraste o arquivo para cá`));
      return el;
    };
    // monta o que vai para a tela, ou avisa o que falta
    const build = () => {
      const k = st.k === 'vid' && st.gif ? 'img' : st.k;
      if (k === 'vid' && !st.f && st.link && !st.yt) return void api.toast('Este link não é de um vídeo do YouTube');
      if (k !== 'item' && !st.f && !st.yt) return void api.toast(k === 'aud' ? 'Escolha um áudio' : k === 'vid' ? 'Escolha um vídeo ou cole um link do YouTube' : 'Escolha uma imagem');
      if (k === 'item' && !st.t.trim()) return void api.toast('Escreva o nome do item');
      if (k === 'vid' && st.z && st.z <= st.a) return void api.toast('O fim do trecho precisa vir depois do começo');
      if (!st.all && !st.to.size) return void api.toast('Escolha quem vê, ou use "Todos"');
      return cleanShow({ id: R.rid(10), k, t: st.t, x: st.x, f: st.f, yt: st.yt, lp: st.lp, a: st.a, z: st.z, to: st.all ? [] : [...st.to], ts: Math.max(Date.now(), ...list().map((x) => (x.ts || 0) + 1)), by: me.id });
    };
    const show = () => {
      const e = build();
      if (!e) return;
      put({ l: addShow(list(), e) });
      if (st.k === 'item' && st.give) give(st.give, st.t.trim(), st.x.trim(), st.f);
      api.toast(`Na tela de ${whoText(e.to)}`);
      m.close();
    };
    const preview = () => {
      const e = build();
      if (!e) return;
      prev.firstChild?.player?.pause();
      openPv(e, show);
    };
    const keep = () => {
      const e = build();
      if (!e) return;
      setKept([e, ...kept()]);
      api.toast('Guardado para depois');
      Object.assign(st, { t: '', x: '', f: '', yt: '', link: '', a: 0, z: 0, gif: false, give: '' });
      draw();
    };
    const field = (l, el) => h('label', 'rt-f', h('span', null, l), el);
    const seg = (items, v, pick) => h('div', 'rt-seg', items.map(([id, l]) => h('button', { class: v === id ? 'on' : '', onclick: () => pick(id) }, l)));
    const prev = h('div', 'rt-tela-prev');
    let prevKey = '';
    const drawPrev = () => {
      const k = [st.f, st.yt].join('|');
      prev.hidden = !st.f && !st.yt;
      if (k === prevKey) return;
      prevKey = k;
      fill(prev, !prev.hidden && media({ k: st.k === 'aud' ? 'aud' : st.k === 'vid' && !st.gif ? 'vid' : 'img', f: st.f, yt: st.yt, a: st.a, by: me.id }, { edit: true }));
    };
    // começo e fim do trecho: digita o tempo ou toca o vídeo até o ponto e marca
    const timeRow = (key, label, empty) => {
      const show = () => (st[key] ? fmtTempo(st[key]) : '');
      const inp = h('input', { class: 'rt-in', value: show(), placeholder: empty, inputMode: 'text', onchange: () => {
        const v = parseTempo(inp.value);
        if (v == null) api.toast('Escreva o tempo como 1:23 ou 1:23,5');
        else { st[key] = v; if (v) prev.firstChild?.player?.seek(v); }
        inp.value = show();
      } });
      return h('div', 'rt-row rt-tela-time', h('label', 'rt-f inline', h('span', null, label), inp), btn('rt-btn ghost sm', 'target', 'Usar o ponto atual', () => {
        const t = prev.firstChild?.player?.time();
        if (t == null) return api.toast('Dê play no vídeo primeiro, ou escreva o tempo');
        st[key] = Math.round(t * 10) / 10;
        inp.value = show();
      }, 'Marca o ponto em que o vídeo acima está'));
    };
    let text = null;
    const head = h('div', 'rt-tela-part'), tail = h('div', 'rt-tela-part');
    fill(box, head, prev, tail); // a prévia fica parada no lugar: redesenhar o resto não reinicia o vídeo
    function draw() {
      const book = st.k === 'item' ? itemBook() : null;
      text = h('textarea', { class: 'rt-in', rows: 3, maxLength: 600, value: st.x, placeholder: 'O que os jogadores leem embaixo (opcional)', oninput: (e) => (st.x = e.target.value) });
      const name = st.k === 'item' && h('input', { class: 'rt-in', value: st.t, maxLength: 80, placeholder: 'Escreva ou escolha da lista', oninput: (e) => {
        st.t = e.target.value;
        const hit = book.get(R.norm(st.t));
        if (hit?.x && !st.x.trim()) text.value = st.x = str(hit.x, 600);
      } });
      if (name) name.setAttribute('list', 'rtTelaItens'); // "list" é só leitura como propriedade
      drawPrev();
      fill(head,
        seg([['img', 'Imagem'], ['vid', 'Vídeo'], ['item', 'Item'], ...(app ? [['aud', 'Áudio']] : [])], st.k, (v) => { if (v !== st.k) { Object.assign(st, { k: v, f: '', yt: '', link: '', a: 0, z: 0, gif: false }); draw(); } }),
        name && field('Item', name),
        st.k === 'item' && h('datalist', { id: 'rtTelaItens' }, [...book.values()].map((i) => h('option', { value: i.n }))),
        st.k === 'vid' && seg([['file', 'Arquivo do computador'], ['yt', 'Link do YouTube']], st.src, (v) => { if (v !== st.src) { Object.assign(st, { src: v, f: '', yt: '', link: '', a: 0, z: 0, gif: false }); draw(); } }),
        st.k === 'vid' && st.src === 'yt'
          ? field('Link do YouTube', h('input', { class: 'rt-in', value: st.link, placeholder: 'https://youtu.be/…', oninput: (e) => { st.link = e.target.value; const y = ytId(st.link); if (y !== st.yt) { const had = !!st.yt; Object.assign(st, { yt: y, a: y ? ytStart(st.link) : 0, z: 0 }); drawPrev(); if (y || had) drawTail(); } } }))
          : fileBox(),
        st.f && btn('rt-link', null, 'Tirar o arquivo', () => { Object.assign(st, { f: '', gif: false, a: 0, z: 0 }); draw(); }));
      drawTail();
    }
    function drawTail() {
      const pl = T.playerList();
      const now = live(), saved = kept();
      fill(tail,
        st.k === 'vid' && !st.gif && (st.f || st.yt) && h('div', 'rt-tela-cut', timeRow('a', 'Começa em', '0:00'), timeRow('z', 'Termina em', 'até o fim'), note('Toque o vídeo acima até o ponto certo e marque, ou escreva o tempo. Dá para usar décimos: 1:23,5.')),
        st.k === 'vid' && !st.gif && h('label', 'rt-check', h('input', { type: 'checkbox', checked: st.lp, onchange: (e) => (st.lp = e.target.checked) }), 'Repetir sem parar (bom para animações curtas)'),
        st.k === 'vid' && st.src === 'file' && note('O arquivo vai direto do seu PC para o de cada jogador, então um vídeo grande demora um pouco: use "Guardar para depois" antes da sessão e ele abre mais rápido na hora.'),
        st.k === 'aud' && h('label', 'rt-check', h('input', { type: 'checkbox', checked: st.lp, onchange: (e) => (st.lp = e.target.checked) }), 'Repetir sem parar'),
        st.k !== 'item' && field('Título (opcional)', h('input', { class: 'rt-in', value: st.t, maxLength: 80, oninput: (e) => (st.t = e.target.value) })),
        field(st.k === 'item' ? 'Descrição' : 'Texto', text),
        h('div', 'rt-f', h('span', null, st.k === 'aud' ? 'Quem ouve' : 'Quem vê'),
          seg([[true, 'Todos'], [false, 'Só alguns']], st.all, (v) => { st.all = v; draw(); }),
          !st.all && h('div', 'rt-chips', pl.length ? pl.map((p) => h('label', { class: 'rt-chip' + (st.to.has(p.uid) ? ' on' : '') }, h('input', { type: 'checkbox', checked: st.to.has(p.uid), onchange: (e) => { e.target.checked ? st.to.add(p.uid) : st.to.delete(p.uid); draw(); } }), p.label)) : note('Nenhum jogador tem ficha nesta campanha ainda.'))),
        st.k === 'item' && T.chars().length > 0 && field('Entregar também na ficha de', h('select', { class: 'rt-sel', onchange: (e) => (st.give = e.target.value) }, h('option', { value: '' }, 'Ninguém, só mostrar'), T.chars().map((c) => h('option', { value: c.id, selected: st.give === c.id }, c.d.name || 'Sem nome')))),
        h('div', 'rt-row', btn('rt-btn primary', 'tv', 'Mostrar agora', show), btn('rt-btn ghost', 'eye', 'Ver prévia', preview, 'Abre só para você, igual ao que o jogador vai ver'), btn('rt-btn ghost', 'bookmark', 'Guardar para depois', keep)),
        now.length > 0 && h('div', 'rt-telalist', h('h4', null, 'Na tela agora'), now.map((e) => h('div', 'rt-telarow', ic(KIND[e.k][0]), h('span', null, h('b', null, e.t || KIND[e.k][1]), ` · ${whoText(e.to)}`), btn('rt-chip danger', 'x', 'Tirar', () => { take(e.id); draw(); })))),
        saved.length > 0 && h('div', 'rt-telalist', h('h4', null, 'Guardados'), saved.map((e) => h('div', 'rt-telarow', ic(KIND[e.k][0]), h('span', null, h('b', null, e.t || KIND[e.k][1])),
          btn('rt-chip', 'play', 'Usar', () => { Object.assign(st, { k: e.k, t: e.t, x: e.x, f: e.f, yt: e.yt, link: e.yt ? 'https://youtu.be/' + e.yt : '', lp: e.lp, a: e.a || 0, z: e.z || 0, src: e.yt ? 'yt' : 'file', fname: '', gif: false, all: !e.to.length, to: new Set(e.to), give: '' }); draw(); box.scrollTop = 0; }, 'Traz para cima, para você escolher quem vê e mostrar'),
          btn('rt-chip danger', 'x', null, () => { setKept(kept().filter((x) => x.id !== e.id)); draw(); }, 'Apagar dos guardados')))));
    }
    m = T.modal('Mostrar na tela', box);
    draw();
  };
}
