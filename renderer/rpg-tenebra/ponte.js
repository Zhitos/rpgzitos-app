// Ponte entre a página do Tenebra e a mesa do RPGzitos. A página foi feita para guardar tudo por window.claude (banco de
// documentos, usuário e downloads); aqui essas três peças usam os registros do grupo. A outra ponta: renderer/rpg/tenebra/index.js.
(() => {
  const H = window.frameElement && window.frameElement.__tnb;
  if (!H) { // aberta sozinha: funciona só neste aparelho
    window.tnbAdiar = (p, dados, fn, ms) => setTimeout(fn, ms);
    window.tnbJogadores = (ids) => ids;
    window.tnbNome = () => '';
    window.tnbPodeCriar = () => true;
    window.tnbMestreHTML = window.tnbTrilhaHTML = () => '';
    window.tnbCalar = () => {};
    return;
  }
  const html = document.documentElement;
  html.classList.add('na-mesa');
  html.classList.toggle('so-ficha', H.soFicha);
  html.classList.toggle('sem-criar', H.semCriar);
  html.classList.toggle('travada', H.travada);

  // Preferências ficam separadas por campanha. O que já está guardado no grupo não vai para o localStorage, que é
  // dividido com o resto do app e tem pouco espaço: nesta tela fica só na memória.
  const GRUPO = /^tenebra\.(fichas|camps|vtt|achados|monstros|cid|veic|som|segs|mnomes)(\.|$)/;
  const mem = new Map(), ls = window.localStorage, pre = `tnb:${H.cp}:`;
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => (GRUPO.test(k) ? mem.get(k) ?? null : ls.getItem(pre + k) ?? (k === 'tenebra.prefs' && H.tema() ? JSON.stringify({ tema: H.tema() }) : null)),
      setItem: (k, v) => void (GRUPO.test(k) ? mem.set(k, String(v)) : ls.setItem(pre + k, v)),
      removeItem: (k) => void (GRUPO.test(k) ? mem.delete(k) : ls.removeItem(pre + k)),
    },
  });

  const doc = (id, d) => ({ id, exists: !!d, data: () => (d ? JSON.parse(d.txt) : undefined) });
  const lista = (l, mud) => ({ docs: l.map((d) => doc(d.id, d)), docChanges: () => mud.map((m) => ({ type: m.type, doc: doc(m.id, m) })), metadata: { fromCache: false } });
  const fim = (p) => p.slice(p.lastIndexOf('/') + 1);
  const db = {
    doc: (p) => ({
      get: async () => doc(fim(p), await H.get(p)),
      set: (d) => H.set(p, JSON.stringify(d)),
      delete: () => H.del(p),
      onSnapshot: (fn) => H.ouvir(p, false, (d) => fn(doc(fim(p), d))),
    }),
    collection: (p) => ({
      get: async () => { const l = await H.lista(p); return lista(l, l.map((d) => ({ type: 'added', ...d }))); },
      onSnapshot: (fn) => H.ouvir(p, true, (l, mud) => fn(lista(l, mud))),
    }),
  };
  const user = {
    id: async () => H.me.id,
    isOwner: async () => H.gm,
    email: async () => '',
    search: async () => [],
    profiles: async (ids) => Object.fromEntries(ids.map((i) => [i, { name: H.nome(i) }])),
  };
  const downloads = { save: async ({ filename, data }) => H.baixar(filename, data) };
  window.claude = { use: async (n) => ({ db, user, downloads })[n] };

  // o que a página ia salvar daqui a pouco: se a mesa fechar antes, é gravado na hora
  const pend = new Map();
  window.tnbAdiar = (p, dados, fn, ms) => { pend.set(p, dados); return setTimeout(() => { pend.delete(p); fn(); }, ms); };
  window.__tnbSalvar = () => { for (const [p, dados] of pend) H.set(p, JSON.stringify(dados())); pend.clear(); };

  window.tnbJogadores = (ids) => [...new Set([...ids, ...H.jogadores()])];
  window.tnbNome = (i) => H.nome(i);
  window.tnbPodeCriar = () => { if (H.semCriar) H.toast('O Mestre não liberou a criação de fichas nesta campanha'); return !H.semCriar; };

  // "Mostrar para os jogadores" na Mesa do Mestre: as mesmas janelas do Ordem, abertas pelo RPGzitos por cima da página
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const agora = () => H.mostrando().map((e) => `<li><span><b>${esc(e.t)}</b> · ${esc(e.quem)}</span><button data-tnb="tirar" data-tipo="${e.tipo}" data-id="${esc(e.id)}">Tirar</button></li>`).join('') || '<li class="nada">Nada na tela dos jogadores agora.</li>';
  window.tnbMestreHTML = () => (H.gm ? `<div class="card mbox tnbmostra"><h3>Mostrar para os jogadores</h3>
   <p class="small" style="margin-top:0">Aparece por cima de tudo, para todos ou só para quem você escolher.</p>
   <div class="row">${[['img', 'Imagem'], ['vid', 'Vídeo'], ['item', 'Item'], ['aud', 'Áudio'], ['som', 'Som, frase ou susto']].map(([k, n]) => `<button class="${k === 'img' ? 'solid' : ''}" data-tnb="${k}">${n}</button>`).join('')}</div>
   <ul id="tnbagora">${agora()}</ul></div>${window.tnbTrilhaHTML('card mbox tnbmostra')}` : '');
  // músicas do computador do Mestre: na Mesa do Mestre e junto da trilha do tabuleiro
  const trilha = () => {
    const l = H.trilha.lista();
    return `<ul>${l.map((m) => `<li class="${m.on ? 'on' : ''}"><span><b>${esc(m.t)}</b>${m.on ? ' · tocando para todos' : ''}</span><button data-tnb="${m.on ? 'calar' : 'tocar'}" data-id="${esc(m.id)}">${m.on ? 'Parar' : 'Tocar'}</button><button class="ghost" data-tnb="delmus" data-id="${esc(m.id)}" aria-label="Tirar ${esc(m.t)} da lista" title="Tirar da lista">×</button></li>`).join('') || '<li class="nada">Nenhuma música ainda.</li>'}</ul>
   <div class="row"><button class="${l.length ? '' : 'solid'}" data-tnb="addmus">Adicionar músicas</button>${l.some((m) => m.on) ? '<button class="ghost" data-tnb="ouvindo">Quem está ouvindo</button>' : ''}</div>`;
  };
  window.tnbTrilhaHTML = (cls = 'tnbmostra') => (H.gm ? `<div class="${cls} tnbtrilha"><h3>Suas músicas</h3>
   <p class="small" style="margin-top:0">Arquivos do seu computador. Toca para todos e repete até você parar ou trocar.</p><div class="tnblista">${trilha()}</div></div>` : '');
  window.tnbCalar = () => H.trilha.parar();
  addEventListener('pointerdown', () => H.toque(), true);
  const naTrilha = { tocar: (id) => H.trilha.tocar(id), calar: () => H.trilha.parar(), delmus: (id) => H.trilha.tirar(id), addmus: () => H.trilha.juntar(), ouvindo: () => H.trilha.abrir() };
  H.semMusica = () => window.tnbSemMusica?.();
  let trAntes = '';
  H.aoMostrar = () => {
    const t = H.gm ? trilha() : '';
    if (t !== trAntes) { trAntes = t; for (const e of document.querySelectorAll('.tnblista')) e.innerHTML = t; }
    const u = document.getElementById('tnbagora'); if (u) u.innerHTML = agora(); };
  addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-tnb]');
    if (!b) return;
    e.stopPropagation();
    if (naTrilha[b.dataset.tnb]) return naTrilha[b.dataset.tnb](b.dataset.id);
    b.dataset.tnb === 'tirar' ? H.tirar(b.dataset.tipo, b.dataset.id) : H.mostrar(b.dataset.tnb);
  }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && H.fechar()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  const sons = new Set();
  const AC = window.AudioContext;
  if (AC) window.AudioContext = class extends AC {
    constructor(o) { super(o); H.saida(this); sons.add(this); if (H.pausado) super.suspend(); }
    resume() { return H.pausado ? Promise.resolve() : super.resume(); }
  };
  H.pausar = () => { for (const c of sons) if (c.state !== 'closed') (H.pausado ? c.suspend() : c.resume()).catch(() => {}); };

  // atalhos do RPGzitos continuam valendo com o foco aqui dentro
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!(e.ctrlKey || e.metaKey) || !(['k', '/', ';', ','].includes(k) || (e.shiftKey && 'md'.includes(k)))) return;
    e.preventDefault();
    parent.document.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, code: e.code, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, bubbles: true }));
  }, true);

  // fichas travadas pelo Mestre: o jogador lê tudo, rola os testes e joga pela aba Sessão, mas não muda atributos nem habilidades
  if (H.travada) {
    const fixo = '#app section[data-tab=sobrevivente], #app section[data-tab=habilidades], #del';
    let aviso = 0;
    const barra = (e) => {
      if (!e.target.closest?.(fixo) || e.target.closest('summary') || /^Rolar teste/.test(e.target.closest('.card')?.querySelector('h2')?.textContent || '') || (e.type === 'keydown' && ['Tab', 'Escape'].includes(e.key))) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type !== 'pointerdown' && Date.now() - aviso > 4000) { aviso = Date.now(); H.toast('O Mestre travou as fichas. Use a aba Sessão para jogar.'); }
    };
    for (const t of ['pointerdown', 'mousedown', 'click', 'keydown', 'beforeinput', 'input', 'change']) addEventListener(t, barra, true);
  }
})();
