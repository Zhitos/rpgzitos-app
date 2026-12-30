// Tenebra: um sistema que vem como uma página própria (renderer/rpg-tenebra), aberta dentro da mesa. A página pede um banco de
// documentos (get, set, onSnapshot); aqui ele é feito com os registros do grupo, então fichas, tabuleiro, mapa, trilha e
// rolagens passam direto entre os amigos, como no resto da mesa. A outra ponta fica em renderer/rpg-tenebra/ponte.js.
import { MAX_DOC, caminhoOk, podeLer, idDoc, REFS, lerRef, provisoria, deProvisoria, trocar } from './dados.js';

const K = 'rpgt';
const ESPERA = 2500; // quanto a tela espera por uma imagem antes de mostrar o desenho provisório

export function installTenebra(T) {
  const { api, S, h, me } = T;
  let pausa = false;
  let app = null; // { cp, sig, frame, host }

  function mkHost(cp, { gm, soFicha, semCriar, travada }) {
    const docs = new Map(); // caminho -> { v, raw, txt, n }: raw com as referências, txt com as imagens; n = quantas vezes chegou imagem atrasada
    const subs = new Set();
    const urls = new Map(); // referência -> data URL
    const refs = new Map(); // data URL -> referência
    const filas = new Map(); // caminho -> gravação em andamento
    const indo = new Map(); // caminho -> montagem em andamento
    const buscas = new Map();
    let vivo = true, camT = 0, camUlt = null;
    // as anotações, campanhas e fichas do Mestre ficam numa gaveta só, para os co-mestres da campanha abrirem as mesmas
    const real = (p) => (p.startsWith('data/users/' + me.id) ? (gm ? 'mestre' : 'priv/' + me.id) + p.slice(11 + me.id.length) : p);
    const leio = (p) => gm || podeLer(p, me.id, soFicha);
    const pai = (p) => p.slice(0, p.lastIndexOf('/'));
    const dado = (p) => { const d = docs.get(p); return d?.txt ? { id: p.slice(p.lastIndexOf('/') + 1), txt: d.txt } : null; };

    // ---- imagens
    const lembrar = (ref, url) => { urls.set(ref, url); refs.set(url, ref); };
    function buscar(ref) {
      if (urls.has(ref)) return Promise.resolve();
      if (!buscas.has(ref)) buscas.set(ref, (async () => {
        const { id, uid } = lerRef(ref);
        for (let i = 0; vivo && i < 40; i++) {
          const b = await api.getBlob(id, uid).catch(() => null);
          if (b && /^image\//.test(b.type)) {
            lembrar(ref, await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }));
            break;
          }
          await new Promise((ok) => setTimeout(ok, 30000)); // o dono do arquivo não está aqui: tenta de novo mais tarde
        }
        buscas.delete(ref);
      })().catch(() => buscas.delete(ref)));
      return buscas.get(ref);
    }
    const preencher = (d) => {
      let falta = false;
      let txt = d.raw.replace(REFS, (m, ref) => { const u = urls.get(ref); if (!u) falta = true; return JSON.stringify(u || provisoria(ref)); });
      if (d.n) { const o = JSON.parse(txt); if (Number.isFinite(o.upd)) { o.upd += Math.min(0.9, d.n / 100); txt = JSON.stringify(o); } } // a página só aceita o que é mais novo
      d.txt = txt;
      return falta;
    };
    async function montar(p, d) {
      const l = [...new Set([...d.raw.matchAll(REFS)].map((m) => m[1]))].filter((r) => !urls.has(r));
      if (l.length) {
        const todas = Promise.all(l.map(buscar));
        await Promise.race([todas, new Promise((ok) => setTimeout(ok, ESPERA))]);
        if (docs.get(p) !== d) return;
        if (preencher(d)) for (const r of l) buscar(r).then(() => { if (!vivo || docs.get(p) !== d || !urls.has(r)) return; d.n++; preencher(d); avisar(p); });
      } else preencher(d);
      avisar(p);
    }

    // ---- avisos para a página
    function entregar(s) {
      if (!vivo || !subs.has(s)) return;
      if (!s.col) return s.fn(dado(s.p));
      const now = new Map([...docs.keys()].filter((p) => pai(p) === s.p).map((p) => [p, dado(p)]).filter(([, d]) => d));
      const mud = [];
      for (const [p, d] of now) if (s.old?.get(p)?.txt !== d.txt) mud.push({ type: s.old?.has(p) ? 'modified' : 'added', ...d });
      for (const [p, d] of s.old || []) if (!now.has(p)) mud.push({ type: 'removed', ...d });
      if (s.old && !mud.length) return;
      s.old = now;
      s.fn([...now.values()], mud);
    }
    const avisar = (p) => { for (const s of [...subs]) if (s.on && (s.col ? s.p === pai(p) : s.p === p)) entregar(s); };

    function sync() {
      const vivos = new Set();
      for (const r of T.recs(K)) {
        if (r.del || !caminhoOk(r.p) || !r.d || typeof r.d !== 'object' || !leio(r.p) || r.id !== idDoc(cp, r.p)) continue;
        vivos.add(r.p);
        const old = docs.get(r.p);
        if (old && old.v === r.v) continue;
        const d = { v: r.v, raw: JSON.stringify(r.d), txt: old?.txt || '', n: 0 };
        docs.set(r.p, d);
        const m = montar(r.p, d).catch((e) => console.warn('tenebra', e)).finally(() => indo.get(r.p) === m && indo.delete(r.p));
        indo.set(r.p, m);
      }
      for (const p of [...docs.keys()]) if (!vivos.has(p) && !docs.get(p).solto) { docs.delete(p); avisar(p); }
    }
    const pronto = (ok) => Promise.all([...indo].filter(([p]) => ok(p)).map(([, m]) => m));

    // ---- gravar
    const gravar = (p, d) => api.put({ k: K, id: idDoc(cp, p), cp, uid: me.id, p, d });
    async function guardar(p, json) {
      const d = await trocar(JSON.parse(json), async (s) => {
        if (!s.startsWith('data:image/')) return s.startsWith('img@') ? ' ' + s : s;
        const ref = refs.get(s) || deProvisoria(s);
        if (ref) return ref;
        if (s.length < 400) return s;
        const m = /^data:(image\/[\w.+-]+);base64,/.exec(s);
        if (!m) return s;
        const bytes = Uint8Array.from(atob(s.slice(m[0].length)), (c) => c.charCodeAt(0));
        const novo = `img@${await api.addFile(new File([bytes], 'tenebra', { type: m[1] }))}@${me.id}`;
        lembrar(novo, s);
        return novo;
      });
      const raw = JSON.stringify(d);
      if (raw.length > MAX_DOC) throw new Error('documento grande demais');
      if (docs.get(p)?.raw !== raw) gravar(p, d);
    }
    const host = {
      me: { id: me.id, name: me.name }, gm, soFicha, semCriar, travada, cp,
      nome: (uid) => T.userName(uid),
      jogadores: () => { const c = T.cp(); return api.users().filter((u) => !T.isGmUid(u.id) && (!c?.pl?.length || c.pl.includes(u.id))).map((u) => u.id); },
      toast: api.toast,
      tema: () => api.tema?.() || '', // tema do Tenebra escolhido na tela Aparência
      // o que o Mestre está mostrando ou tocando agora, e os botões da Mesa do Mestre (tela.js e aluc.js)
      mostrando: () => [...T.telaLive().map((e) => ({ ...e, tipo: 'tela' })), ...T.alucLive().map((e) => ({ ...e, tipo: 'som' }))],
      mostrar: (k) => (k === 'som' ? T.alucDialog() : T.telaDialog({ k })),
      tirar: (tipo, id) => (tipo === 'som' ? T.alucTake(id) : T.telaTake(id)),
      fechar: () => T.closeTela(),
      // as músicas do computador do Mestre (missoes.js)
      trilha: { lista: T.trilhaLista, tocar: T.trilhaTocar, parar: T.clearTrilha, tirar: T.trilhaTirar, juntar: T.trilhaJuntar, abrir: T.trilhaDialog },
      toque: () => T.trilhaToque(),
      pausado: false,
      saida: (ctx) => api.toOut?.(ctx), // o som sai no aparelho escolhido nas configurações do RPGzitos
      baixar: (nome, data) => api.download(nome, new Blob([data], { type: /\.html$/.test(nome) ? 'text/html' : 'application/json' })),
      async get(p) { p = real(p); await pronto((x) => x === p); return dado(p); },
      async lista(p) { p = real(p); await pronto((x) => pai(x) === p); return [...docs.keys()].filter((x) => pai(x) === p).map(dado).filter(Boolean); },
      set(p, json) {
        p = real(p);
        if (!caminhoOk(p)) return Promise.reject(new Error('caminho inválido'));
        if (p === 'vtt/cam') { // a câmera do Mestre muda várias vezes por segundo: vai pela rede e só é guardada quando para
          camUlt = JSON.parse(json);
          api.send({ t: 'tnbcam', cp, d: camUlt });
          clearTimeout(camT);
          camT = setTimeout(() => gm && gravar(p, camUlt), 4000);
          return Promise.resolve();
        }
        const q = (filas.get(p) || Promise.resolve()).catch(() => {}).then(() => guardar(p, json));
        filas.set(p, q);
        q.catch(() => {}).finally(() => filas.get(p) === q && filas.delete(p));
        return q;
      },
      async del(p) { p = real(p); await filas.get(p)?.catch(() => {}); if (docs.has(p)) api.put({ k: K, id: idDoc(cp, p), cp, uid: me.id, p, del: true }); },
      ouvir(p, col, fn) {
        const s = { p: real(p), col, fn, on: false };
        subs.add(s);
        pronto((x) => (col ? pai(x) === s.p : x === s.p)).then(() => { s.on = true; entregar(s); });
        return () => subs.delete(s);
      },
    };
    return {
      host, sync,
      // quem joga: os que estão no servidor e os que já têm ficha, com o nome dela
      jogadores() {
        const nomes = new Map(host.jogadores().map((u) => [u, '']));
        for (const [p, d] of docs) {
          const m = /^jog\/([^/]+)(\/fichas\/[^/]+)?$/.exec(p);
          if (!m || T.isGmUid(m[1])) continue;
          let f = null;
          try { f = m[2] && JSON.parse(d.raw); } catch { /* ficha ainda chegando */ }
          if (!nomes.get(m[1])) nomes.set(m[1], (f && !f.npc && String(f.nome || '').slice(0, 60)) || '');
        }
        return [...nomes].map(([uid, n]) => ({ uid, label: n ? `${n} · ${T.userName(uid)}` : T.userName(uid) }));
      },
      cam(d) { docs.set('vtt/cam', { v: 0, raw: '', txt: JSON.stringify(d), n: 0, solto: true }); avisar('vtt/cam'); },
      fim() { if (camT && gm && camUlt) { clearTimeout(camT); gravar('vtt/cam', camUlt); } vivo = false; subs.clear(); },
    };
  }

  // fecha a página, gravando antes o que ela ainda ia salvar
  T.dropTenebra = () => {
    if (!app) return;
    const a = app;
    app = null;
    try { a.frame.contentWindow?.__tnbSalvar?.(); } catch (e) { console.warn('tenebra', e); }
    a.h.fim();
    a.frame.remove();
  };
  T.renderTenebra = (body) => {
    const cp = T.cp();
    const o = { gm: T.isGm(), soFicha: T.sheetsOnly(cp), semCriar: !T.isGm() && cp?.nf === true, travada: !T.isGm() && cp?.lk === true };
    const sig = S.cp + JSON.stringify(o);
    if (app && app.sig === sig && app.frame.parentNode === body) return;
    T.dropTenebra();
    const hd = mkHost(S.cp, o);
    const frame = h('iframe', { class: 'rt-tenebra', title: 'Tenebra', allow: 'autoplay; clipboard-write; clipboard-read; fullscreen' });
    hd.host.pausado = pausa;
    frame.__tnb = hd.host;
    app = { cp: S.cp, sig, frame, h: hd };
    hd.sync();
    frame.src = 'rpg-tenebra/index.html';
    body.replaceChildren(frame);
  };
  T.tenebraJogadores = () => app?.h.jogadores() || [];
  T.tenebraTela = () => {
    if (!app) return;
    app.h.host.aoMostrar?.();
    T.root.querySelector('.tnb-tela')?.classList.toggle('on', T.telaLive().length + T.alucLive().length > 0);
  };
  T.tenebraSemMusica = () => app?.h.host.semMusica?.();
  // um vídeo ou áudio do Mestre está tocando: a trilha da página espera
  T.tenebraPausa = (on) => {
    pausa = on;
    if (!app) return;
    app.h.host.pausado = on;
    app.h.host.pausar?.();
  };
  T.tenebraRecs = (kinds) => { if (app && kinds.has(K)) app.h.sync(); };
  T.tenebraCam = (d, uid) => {
    const c = d?.d;
    if (!app || d.cp !== app.cp || !T.isGmUid(uid) || !c || ['pol', 'az', 'dist', 'tx', 'tz'].some((k) => !Number.isFinite(c[k]))) return;
    app.h.cam(c);
  };
}
