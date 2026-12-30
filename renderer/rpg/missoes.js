// Missões prontas: a estante de pacotes deste aparelho, a aba "Missão" (o roteiro do Mestre, com botões que põem cada
// coisa na mesa), o arsenal da missão e a trilha que toca para todos. O formato e os limites ficam em missao-dados.js.
//
// Na mesa (rpgs):
//   trilha = { f, by, t, v, at }        música em repetição para todos (v 0 a 1; at: quando começou)
//   mus = [{ id, f, by, t, n }]         no Tenebra: as músicas que o Mestre trouxe do computador (n: tamanho em bytes)
//   mis = { cur, ok: [ids], cnt: { 'passo:bloco': n }, pre: [arquivos do passo atual e do próximo, para já ir baixando] }
import * as B from './backup.js';
import * as M from './missao-dados.js';
import { SYSTEMS, systemList, systemOf, systemTitle } from './systems.js';
import { installMissaoEditor } from './missao-editor.js';

const FILE = /^f:[a-z0-9]{6,40}$/i;

// ------------------------------------------------------------ estante (IndexedDB deste aparelho)
const mem = new Map(); // sem armazenamento: vale até fechar
let dbp;
const db = () => (dbp ||= new Promise((ok, no) => {
  const q = indexedDB.open('rpgz-missoes', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('m', { keyPath: 'id' });
  q.onsuccess = () => ok(q.result);
  q.onerror = () => no(q.error);
}));
const store = async (mode, fn) => {
  const t = (await db()).transaction('m', mode), q = fn(t.objectStore('m'));
  return new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
};
const shelf = {
  all: () => store('readonly', (s) => s.getAll()).catch(() => [...mem.values()]),
  put: (x) => store('readwrite', (s) => s.put(x)).then(() => true, () => { mem.set(x.id, x); return false; }),
  del: (id) => store('readwrite', (s) => s.delete(id)).catch(() => mem.delete(id)),
};

export function installMissoes(T) {
  const { h, R, api, S, ic, btn, me, fill } = T;
  const gm = () => T.isGm();
  const note = (t) => h('p', 'muted rt-note-s', t);
  const mis = () => T.state().mis || {};
  const putMis = (patch) => T.putState({ mis: { ...mis(), ...patch } });

  // ------------------------------------------------------------ estante
  async function addPackage(file) {
    const res = await M.readMission(file);
    if (res.err) return void api.toast(res.err);
    const { man, base } = res;
    if (!Object.hasOwn(SYSTEMS, man.sys)) return void api.toast('Esta missão é de um sistema que esta versão do app não tem.');
    const dry = B.buildImport({ ...man.campaign, sys: man.sys }, importCtx(man, () => 'x'));
    if (dry.err) return void api.toast(dry.err);
    const kept = await shelf.put({ id: man.id, man, base, blob: file, ts: Date.now() });
    api.toast(kept ? `"${man.name}" está nas suas missões prontas` : 'Sem espaço para guardar: a missão vale só até fechar o app');
    return man.id;
  }
  const importCtx = (man, imgId) => ({ rid: R.rid, cleanChar: systemOf(man.sys).cleanChar, sysOk: (id) => Object.hasOwn(SYSTEMS, id), uidOk: () => false, me: me.id, imgId });

  // guarda no app os arquivos do pacote e devolve chave -> id
  async function packFiles(x, say) {
    const { man, base, blob } = x;
    const ids = { ...x.ids };
    const keys = Object.keys(man.files);
    let n = 0;
    for (const k of keys) {
      say(`Preparando os arquivos: ${++n} de ${keys.length}`);
      if (ids[k] && (await api.getBlob(ids[k], me.id).catch(() => null))) continue; // já usados numa campanha anterior: não duplica
      const f = man.files[k];
      const data = await M.missionFile(blob, base, f).arrayBuffer();
      ids[k] = await api.addFile(new File([data], f.name || k, { type: f.type }));
    }
    shelf.put({ ...x, ids });
    return ids;
  }
  // cria a campanha com tudo no lugar e entra nela pelo roteiro
  async function startMission(x, say) {
    const { man } = x;
    const ids = await packFiles(x, say);
    const out = B.buildImport({ ...man.campaign, sys: man.sys, campaign: { name: man.name, desc: man.desc.slice(0, 400), ...man.campaign.campaign } }, importCtx(man, (k) => (Object.hasOwn(ids, k) ? ids[k] : '')));
    if (out.err) return void api.toast(out.err);
    // co-mestre: a campanha é dele. A mesa lembra de qual pacote veio, para poder atualizar depois
    for (const r of out.recs) api.put(r.k === 'rpgm' && !api.isGm() ? { ...r, gm: me.id } : r.k === 'rpgs' ? { ...r, mis: { src: { id: man.id, ver: man.ver } } } : r);
    return out.cp.id;
  }

  // leva a versão nova do pacote para a campanha já começada, sem mexer no que o grupo já fez
  async function updateMission(x, { cena0 }, say) {
    const ids = await packFiles(x, say);
    const out = B.buildImport({ ...x.man.campaign, sys: x.man.sys }, importCtx(x.man, (k) => (Object.hasOwn(ids, k) ? ids[k] : '')));
    if (out.err) return void api.toast(out.err);
    const of = (k) => T.recs(k).filter((r) => !r.del);
    const plan = M.planUpdate(out.recs, { cp: S.cp, scenes: of('rpgn'), tokens: of('rpgk'), diary: of('rpgd') }, { cena0 });
    for (const r of plan.recs) api.put(r);
    const st = out.recs.find((r) => r.k === 'rpgs');
    T.putState({ mis: { ...mis(), src: { id: x.man.id, ver: x.man.ver } }, ...(cena0 && st?.mfree ? { mfree: true } : {}) });
    return plan;
  }
  T.misUpdateDialog = () => {
    if (!gm()) return;
    const box = h('div', 'rt-wiz');
    const m = T.modal('Atualizar por um pacote', box);
    let busy = false, cur = '', cena0 = true;
    const draw = async () => {
      const l = (await shelf.all()).filter((x) => x?.man && x.blob && x.man.sys === T.sys?.id);
      const guess = l.find((x) => x.man.id === mis().src?.id) || l.find((x) => x.man.name === T.cp()?.name);
      if (!l.some((x) => x.id === cur)) cur = (guess || l[0])?.id || '';
      const x = l.find((y) => y.id === cur);
      const st = h('small', { class: 'muted', role: 'status' });
      const add = btn('rt-btn ghost', 'upload', l.length ? 'Adicionar o pacote novo' : 'Adicionar o pacote', () => {
        const inp = h('input', { type: 'file' });
        inp.onchange = async () => { if (!inp.files[0] || busy) return; busy = true; try { cur = (await addPackage(inp.files[0])) || cur; } catch { api.toast('Não consegui abrir este arquivo'); } finally { busy = false; } draw(); };
        inp.click();
      });
      const vazia = x && B.buildImport({ ...x.man.campaign, sys: x.man.sys }, importCtx(x.man, () => 'x')).recs?.every((r) => r.k !== 'rpgk' || !r.cid || r.sc !== 'main');
      const go = x && btn('rt-btn primary', 'check', 'Atualizar esta campanha', async () => {
        if (busy) return;
        busy = true; go.disabled = true;
        try {
          const p = await updateMission(x, { cena0: !!(vazia && cena0) }, (t) => (st.textContent = t));
          if (p) { m.close(); api.toast(`Campanha atualizada: ${p.steps} passo(s) e ${p.beasts} criatura(s)`); S.misDraft = null; setTimeout(redraw, 60); }
        } catch (err) { console.warn('atualizar missão', err); api.toast('Não consegui atualizar. Tente adicionar o pacote de novo.'); } finally { busy = false; go.disabled = false; st.textContent = ''; }
      });
      fill(box,
        x ? h('label', 'rt-f', h('span', null, 'Pacote'), h('select', { class: 'rt-sel', onchange: (e) => { cur = e.target.value; draw(); } }, l.map((y) => h('option', { value: y.id, selected: y.id === cur }, `${y.man.name} (versão ${y.man.ver})`)))) : h('p', null, 'Nenhuma missão deste sistema está guardada neste aparelho. Adicione o arquivo .rpgmissao.'),
        h('p', null, 'Muda: os passos do roteiro com o mesmo título voltam ao texto do pacote, e as criaturas ganham a ficha nova. Cenas e criaturas que faltarem entram escondidas.'),
        h('p', null, 'Não muda: personagens, itens, pistas já mostradas, PV das criaturas, o passo em que você está e os passos que você criou.'),
        vazia ? h('label', 'rt-check', h('input', { type: 'checkbox', checked: cena0, onchange: (e) => (cena0 = e.target.checked) }), 'Tirar os tokens dos personagens da cena inicial (as fichas ficam)') : null,
        h('div', 'rt-row', go, add), st);
    };
    draw();
  };

  T.missoesDialog = (sys = '') => {
    if (!T.canCreate()) return;
    const box = h('div', 'rt-wiz rt-mislib');
    const m = T.modal('Missões prontas', box, { wide: true });
    const urls = [];
    let busy = false;
    const pick = () => {
      const inp = h('input', { type: 'file' }); // sem filtro: alguns celulares escondem extensões que não conhecem
      inp.onchange = async () => { if (inp.files[0] && !busy) { busy = true; try { await addPackage(inp.files[0]); } catch { api.toast('Não consegui abrir este arquivo'); } finally { busy = false; } draw(); } };
      inp.click();
    };
    const card = (x) => {
      const cover = h('div', 'rt-miscover', ic('bookmark', ''));
      const f = x.man.files[x.man.cover];
      if (f) { const u = URL.createObjectURL(M.missionFile(x.blob, x.base, f)); urls.push(u); cover.replaceChildren(h('img', { src: u, alt: '' })); }
      const st = h('small', 'muted');
      const go = btn('rt-btn primary', 'crown', 'Mestrar esta missão', async () => {
        if (busy) return;
        busy = true;
        go.disabled = true;
        try {
          const id = await startMission(x, (t) => (st.textContent = t));
          if (id) { m.close(); urls.forEach((u) => URL.revokeObjectURL(u)); T.enter(id, 'missao'); }
        } catch (err) {
          console.warn('missão pronta', err);
          api.toast('Não consegui montar a missão. Tente adicionar o pacote de novo.');
        } finally { busy = false; go.disabled = false; st.textContent = ''; }
      });
      return h('article', 'rt-miscard', cover, h('div', 'rt-miscard-b',
        h('h3', null, x.man.name), h('div', 'rt-row', h('span', 'rt-tag', systemOf(x.man.sys).name), x.man.info && h('small', 'muted', x.man.info)),
        x.man.desc && h('p', null, x.man.desc), h('div', 'rt-row', go,
          btn('rt-btn ghost', 'download', 'Salvar arquivo', () => api.download(fileName(x.man.name), x.blob), 'Para mandar a um amigo: ele adiciona em Missões prontas'),
          btn('rt-btn ghost danger', 'trash-2', 'Tirar', async () => { if (await window.askConfirm(`Tirar "${x.man.name}" das missões prontas deste aparelho?\n\nAs campanhas que você já começou com ela continuam como estão.`, { ok: 'Tirar', danger: true })) { await shelf.del(x.id); draw(); } })), st));
    };
    // missão própria: uma campanha nova, com o primeiro passo do roteiro aberto para editar
    const nova = h('input', { class: 'rt-in grow', maxLength: 60, placeholder: 'Nome da missão', 'aria-label': 'Nome da missão' });
    const novaSys = h('select', { class: 'rt-sel', 'aria-label': 'Sistema' }, systemList().filter((y) => !y.app).map((y) => h('option', { value: y.id, selected: y.id === (sys && !systemOf(sys).app ? sys : 'op2') }, systemTitle(y))));
    const criar = () => {
      const name = nova.value.trim();
      if (!name) return api.toast('Dê um nome à missão');
      const id = novaSys.value;
      const out = B.buildImport({ app: 'rpgzitos', type: 'campaign', v: 1, sys: id, campaign: { name, desc: '' }, state: {}, diary: [{ id: 'p1', t: 'rot', ord: 1, ep: 'Preparação', title: 'Antes de começar', bl: [{ t: 'fichas', h: 'Quem joga com quem' }] }] }, importCtx({ sys: id }, () => ''));
      if (out.err) return api.toast(out.err);
      for (const r of out.recs) api.put(r.k === 'rpgm' && !api.isGm() ? { ...r, gm: me.id } : r);
      m.close();
      S.misEd = true;
      T.enter(out.cp.id, 'missao');
    };
    const draw = async () => {
      const l = (await shelf.all()).filter((x) => x?.man && x.blob && Object.hasOwn(SYSTEMS, x.man.sys)).sort((a, b) => (b.man.sys === sys) - (a.man.sys === sys) || (b.ts || 0) - (a.ts || 0));
      fill(box,
        h('p', 'muted', 'Escolha uma missão e o RPGzitos cria a campanha com cenas, mapas, fichas, pistas, músicas e o roteiro do Mestre.'),
        l.length ? h('div', 'rt-miscards', l.map(card)) : h('div', 'rt-empty big', h('b', null, 'Nenhuma missão neste aparelho ainda.'), h('span', null, 'As missões chegam em um arquivo .rpgmissao. Adicione o arquivo uma vez e ela fica guardada aqui.')),
        h('div', 'rt-row', btn(l.length ? 'rt-btn ghost' : 'rt-btn primary', 'upload', 'Adicionar pacote de missão', pick)),
        h('section', 'rt-sec', h('h3', null, 'Montar a minha missão'), h('div', 'rt-row', nova, novaSys, btn('rt-btn ghost', 'pencil', 'Começar', criar)), note('Cria uma campanha com a aba Missão aberta para editar. Quando estiver pronta, exporte como missão para jogar de novo ou passar a um amigo.')),
        note('O pacote fica só neste aparelho. Para outro colega mestrar a mesma missão, mande o arquivo para ele.'));
    };
    draw();
  };

  // ------------------------------------------------------------ exportar uma campanha como missão pronta
  const fileName = (n) => `${String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, '-').trim().slice(0, 50) || 'missao'}.rpgmissao`;
  const inCp = (k, cpId) => api.recs(k).filter((x) => !x.del && T.cpOf(x) === cpId);
  T.exportMissionDialog = (cp) => {
    const sys = systemOf(cp.sys);
    const chars = inCp('rpgc', cp.id);
    const pcs = chars.filter((c) => !T.isGmUid(c.uid));
    const state = api.get(cp.id === T.MAIN ? 'rpgs' : 'rpgs:' + cp.id) || {};
    const pistasRev = ['op', 'assim'].includes(cp.sys) ? inCp('rpgd', cp.id).filter((e) => e.t === 'pista' && !e.cl?.pi && e.cl?.st === 'rev').length : 0;
    const st = { rev: false, name: String(cp.name || '').slice(0, 60), desc: String(cp.desc || '').slice(0, 600), info: '', sheets: true, nf: cp.nf === true, np: cp.np === true, cover: state.map?.img || inCp('rpgn', cp.id).find((s) => s.map?.img)?.map.img || '' };
    const cover = h('div', 'rt-miscover');
    const drawCover = () => { fill(cover, ic('bookmark')); if (st.cover) api.fileUrl(st.cover, api.gm()).then((u) => u && cover.replaceChildren(h('img', { src: u, alt: 'Capa' }))); };
    const status = h('small', { class: 'muted', role: 'status' });
    const field = (label, node) => h('label', 'rt-f', h('span', null, label), node);
    const run = async () => {
      if (!st.name.trim()) return api.toast('Dê um nome à missão');
      go.disabled = true;
      try {
        const keys = new Map();
        const key = (id) => { if (typeof id !== 'string' || !id) return ''; if (!keys.has(id)) keys.set(id, 'a' + (keys.size + 1)); return keys.get(id); };
        const pack = B.packCampaign({ cp: { ...cp, nf: st.nf, np: st.np }, sys: cp.sys, state, scenes: inCp('rpgn', cp.id), chars: chars.map((r) => ({ id: r.id, uid: r.uid, d: sys.cleanChar(r.d) })), tokens: inCp('rpgk', cp.id), diary: inCp('rpgd', cp.id).filter((e) => e.t !== 'pn'), hb: inCp('rpgh', cp.id).filter((r) => r.d), tnb: inCp('rpgt', cp.id), tnbOp: { missao: true, fichas: st.sheets } }, key);
        const campaign = M.toMission(pack, { sheets: st.sheets, players: pcs.map((c) => c.uid), rev: st.rev });
        const capa = st.cover ? key(st.cover) : '';
        const used = JSON.stringify(campaign);
        const blobs = {};
        let n = 0, miss = 0;
        for (const [id, k] of keys) {
          status.textContent = `Juntando os arquivos: ${++n} de ${keys.size}`;
          if (k !== capa && !used.includes(`"${k}"`)) continue; // só de quem ficou de fora
          const b = await api.getBlob(id, api.gm()).catch(() => null);
          if (!b || b.size > M.limitOf(b.type)) { miss++; continue; }
          blobs[k] = { type: b.type, name: k, data: b };
        }
        const tail = cp.id.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(-24);
        const file = M.packMission({ id: 'm-' + tail, ver: 1, sys: cp.sys, name: st.name.trim(), desc: st.desc, info: st.info, cover: capa, campaign }, blobs);
        const back = await M.readMission(file);
        if (back.err) throw new Error(back.err);
        api.download(fileName(st.name), file);
        m.close();
        api.toast(`Missão exportada${miss ? `. ${miss} arquivo(s) não estavam neste aparelho e ficaram de fora` : ''}`);
      } catch (err) {
        console.warn('exportar missão', err);
        api.toast('Não consegui exportar a missão');
      } finally { go.disabled = false; status.textContent = ''; }
    };
    const go = btn('rt-btn primary', 'download', 'Exportar missão', run);
    const m = T.modal('Exportar como missão pronta', h('div', 'rt-wiz',
      h('p', null, 'Seu amigo adiciona o arquivo em "Missões prontas" e mestra com tudo no lugar: cenas, mapas, criaturas, fichas, pistas e imagens. A missão volta ao começo, com as pistas escondidas.'),
      field('Nome', h('input', { class: 'rt-in', value: st.name, maxLength: 60, oninput: (e) => (st.name = e.target.value) })),
      field('Resumo', h('textarea', { class: 'rt-in', rows: 3, maxLength: 600, oninput: (e) => (st.desc = e.target.value) }, st.desc)),
      field('Linha curta (opcional)', h('input', { class: 'rt-in', placeholder: 'Ex.: 3 a 5 jogadores, nível 6', maxLength: 120, oninput: (e) => (st.info = e.target.value) })),
      h('div', 'rt-f', h('span', null, 'Capa'), cover, h('div', 'rt-row', btn('rt-btn ghost sm', 'image', 'Trocar a capa', () => T.pickImage((id) => { st.cover = id; drawCover(); }, 8)))),
      pcs.length ? h('label', 'rt-check', h('input', { type: 'checkbox', checked: true, onchange: (e) => (st.sheets = e.target.checked) }), `Levar as fichas dos jogadores como personagens prontos (${pcs.length})`) : null,
      pistasRev ? h('label', 'rt-check', h('input', { type: 'checkbox', onchange: (e) => (st.rev = e.target.checked) }), `As ${pistasRev} pista(s) já reveladas continuam à vista quando o quadro delas abrir`) : null,
      h('div', 'rt-f', h('span', null, 'Fichas, para quem jogar esta missão'), ...T.sheetRules(cp.sys, st)),
      h('div', 'rt-row', go, status)));
    drawCover();
  };

  // ------------------------------------------------------------ roteiro (aba Missão)
  const steps = () => T.recs('rpgd').filter((e) => !e.del && e.t === 'rot').map((e) => ({ ...M.cleanStep(e), id: e.id })).filter((e) => e.title).sort((a, b) => a.ord - b.ord);
  // só o Mestre tem esta aba. No Ordem 1, no Ordem 2 e no Assimilação ela aparece sempre; nos outros sistemas, quando há roteiro ou o Mestre pediu para montar um
  T.missaoOn = () => !!S.cp && !S.lobby && gm() && (T.sys?.mission || S.misOn === S.cp || T.recs('rpgd').some((e) => !e.del && e.t === 'rot'));
  T.missaoBtn = () => btn('rt-btn ghost', 'bookmark', steps().length ? 'Editar a missão' : 'Montar uma missão', () => { S.misOn = S.cp; S.misEd = steps().length > 0; T.go('missao'); }, 'O roteiro do Mestre, passo a passo');
  const curStep = (l) => l.find((s) => s.id === mis().cur) || l[0];
  // o passo aberto e o próximo já vão baixando nos aparelhos dos jogadores
  function openStep(l, s) {
    const i = l.findIndex((x) => x.id === s.id);
    S.misTop = true;
    putMis({ cur: s.id, pre: [...new Set([s, l[i + 1]].flatMap((x) => M.stepFiles(x)))].slice(0, 24) });
    T.renderTab();
  }
  const players = () => new Set(T.chars().filter((c) => c.uid && !T.isGmUid(c.uid)).map((c) => c.uid)).size;

  // som que só o Mestre ouve (conferir antes, ou acompanhar o que está tocando para os jogadores)
  let ear = null; // { f, a }
  const earStop = () => { if (ear) { ear.a.pause(); ear = null; T.duckTrilha(false); } };
  async function earPlay(f) {
    earStop();
    const url = await api.fileUrl(f, me.id);
    if (!url) return api.toast('O arquivo não está neste aparelho');
    const a = new Audio(url);
    api.toOut?.(a);
    ear = { f, a };
    T.duckTrilha(true);
    a.onended = () => { if (ear?.a === a) { earStop(); redraw(); } };
    a.play().catch(() => {});
  }
  const redraw = () => S.tab === 'missao' && !S.lobby && T.renderTab();

  const paras = (x) => x.split(/\n{2,}/).map((p) => h('p', null, p));
  const thumb = (f, cls = '') => { const i = h('img', { class: 'rt-misimg ' + cls, alt: '', loading: 'lazy', draggable: false }); api.fileUrl(f, me.id).then((u) => u && (i.src = u)); return i; };
  // quem vê: todos ou um jogador
  const who = (key) => {
    const pl = T.playerList();
    const v = (S.misTo ||= {});
    if (v[key] && !pl.some((p) => p.uid === v[key])) v[key] = '';
    return pl.length > 1 ? h('select', { class: 'rt-sel', title: 'Quem recebe', onchange: (e) => (v[key] = e.target.value) }, h('option', { value: '' }, 'Todos'), pl.map((p) => h('option', { value: p.uid, selected: v[key] === p.uid }, p.label))) : null;
  };
  const toOf = (key) => (S.misTo?.[key] ? [S.misTo[key]] : []);
  // o handout que já foi mostrado fica no diário de quem viu
  function keepHandout(s, i, b, to) {
    // o mesmo handout continua sendo o mesmo se o bloco mudar de lugar
    const same = T.recs('rpgd').find((e) => !e.del && e.t === 'handout' && e.img === b.f && e.id.startsWith(s.id + 'h'));
    const id = same?.id || (api.get(`${s.id}h${i}`) ? `${s.id}h${R.rid(6)}` : `${s.id}h${i}`), old = api.get(id);
    api.put({ k: 'rpgd', id, cp: S.cp, t: 'handout', n: 0, title: b.h || 'Handout', text: b.x || '', img: b.f, rev: true, to: !to.length || (old && !old.to?.length) ? [] : [...new Set([...(old?.to || []), ...to])], ts: old?.ts || Date.now() });
  }
  const live = (f) => (T.state().tela?.l || []).filter((e) => e.f === f);

  function block(s, b, i) {
    const key = `${s.id}:${i}`;
    const card = (cls, icon, title, ...kids) => h('section', 'rt-misb ' + cls, h('h4', null, ic(icon), title), ...kids);
    if (b.t === 'ler') return card('ler', 'book', b.h || 'Leia em voz alta', paras(b.x), h('div', 'rt-row', btn('rt-btn ghost sm', 'message-square', 'Mandar no registro da mesa', () => { T.note(b.x, 'narr'); api.toast('Os jogadores já podem ler na aba Mesa'); }, 'Para quem quiser reler: aparece no registro da mesa, para todos')));
    if (b.t === 'gm') return card('gm', 'eye-off', b.h || 'Só você vê', paras(b.x));
    if (b.t === 'img' || b.t === 'vid' || b.t === 'aud') {
      const on = b.f ? live(b.f) : [];
      const aud = b.t === 'aud';
      return card('mid', { img: 'image', vid: 'video', aud: 'volume-2' }[b.t], b.h || { img: 'Imagem', vid: 'Vídeo', aud: 'Áudio' }[b.t],
        b.t === 'img' && b.f ? thumb(b.f) : null, b.x ? paras(b.x) : null,
        b.f ? h('div', 'rt-row', who(key),
          btn('rt-btn primary sm', 'tv', aud ? 'Tocar para eles' : 'Mostrar na tela', () => { const to = toOf(key); if (!T.telaShow({ k: b.t, t: b.h, x: aud ? '' : b.x, f: b.f, lp: !!b.lp, to })) return; if (b.hd) keepHandout(s, i, b, to); if (aud) earPlay(b.f); redraw(); }),
          aud && btn('rt-btn ghost sm', ear?.f === b.f ? 'square' : 'headphones', ear?.f === b.f ? 'Parar' : 'Ouvir só eu', async () => { ear?.f === b.f ? earStop() : await earPlay(b.f); redraw(); }),
          on.length ? btn('rt-btn ghost sm danger', 'x', 'Tirar da tela', () => { for (const e of on) T.telaTake(e.id); if (aud) earStop(); redraw(); }) : null) : note('Este arquivo não veio no pacote.'));
    }
    if (b.t === 'tri') {
      const on = trilhaOf()?.f === b.f;
      return card('tri', 'list-music', b.h || 'Trilha', b.f ? h('div', 'rt-row', on ? btn('rt-btn ghost sm', 'square', 'Parar a música', () => { T.clearTrilha(); redraw(); }) : btn('rt-btn primary sm', 'play', 'Tocar para todos', () => { T.putState({ trilha: { f: b.f, by: me.id, t: b.h, v: 0.5, at: Date.now() } }); redraw(); }), on && h('span', 'rt-tag ok', 'Tocando, sem parar')) : note('Esta música não veio no pacote.'), on ? ouvintes() : null);
    }
    const go = (icon, text, fn) => h('div', 'rt-row', btn('rt-btn primary sm', icon, text, fn));
    if (b.t === 'inv' && T.sysx?.fecharInvest) { const on = T.sysx.investAberta(b.gp); return card('go', 'search', b.h || b.gp, b.x ? paras(b.x) : null, h('div', 'rt-row', btn('rt-btn primary sm', 'search', on ? 'Voltar para a investigação' : 'Abrir a investigação para todos', () => T.sysx.abrirInvest(b.h ? { ...b, title: b.h } : b)), on ? btn('rt-btn ghost sm', 'x', 'Fechar para os jogadores', () => { T.sysx.fecharInvest(b.gp); redraw(); }, 'O quadro some para eles. O que foi descoberto fica guardado') : btn('rt-btn ghost sm', 'eye-off', 'Ver só eu', () => T.sysx.prepararInvest(b.gp, b.md)))); }
    if (b.t === 'inv') return card('go', 'search', b.h || 'Investigação', b.x ? paras(b.x) : null, T.sysx?.abrirInvest ? go('search', T.state().o2inv?.gp === b.gp && !T.state().o2inv.off ? 'Voltar para a investigação' : 'Abrir a investigação para todos', () => T.sysx.abrirInvest({ gp: b.gp, title: b.h, amb: b.amb })) : null);
    if (b.t === 'des') return card('go', 'dices', b.h || T.sysx?.desafioNome || 'Desafio', b.x ? paras(b.x) : null, T.sysx?.abrirDesafio ? go('dices', `Abrir o ${(T.sysx.desafioNome || 'Desafio').toLowerCase()} para todos`, () => T.sysx.abrirDesafio({ ty: b.ty, n: b.h, p: b.p })) : null);
    if (b.t === 'sc') { const here = T.activeId() === b.sc && T.isOpen(b.sc); return card('go', 'map', b.h || 'Cena', b.x ? paras(b.x) : null, h('div', 'rt-row', here ? h('span', 'rt-tag ok', 'Esta cena está aberta') : btn('rt-btn primary sm', 'map', 'Levar todos para esta cena', () => { T.switchScene(b.sc); setTimeout(() => { if (T.activeId() === b.sc) enterAll(b.sc); redraw(); }, 60); }, 'Os personagens que ainda não estão no mapa entram aqui'), here ? null : btn('rt-btn ghost sm', 'eye', 'Só mostrar', () => { T.showScene(b.sc); setTimeout(redraw, 60); }, 'Os jogadores veem a cena, mas os tokens ficam onde estão'), btn('rt-btn ghost sm', 'swords', 'Ver na mesa', () => T.go('mesa')))); }
    if (b.t === 'aba') return card('go', 'arrow-right', b.h || 'Abrir', b.x ? paras(b.x) : null, go('arrow-right', b.h || 'Abrir', () => T.go(b.tab)));
    if (b.t === 'cnt') { const v = Math.min(b.n, R.int(mis().cnt?.[key], b.n)); const set = (n) => { putMis({ cnt: { ...mis().cnt, [key]: Math.max(0, Math.min(b.n, n)) } }); redraw(); }; return card('cnt', 'timer', b.h || 'Contador', b.x ? paras(b.x) : null, h('div', 'rt-row', h('span', { class: 'rt-mispips', role: 'img', 'aria-label': `${v} de ${b.n}` }, Array.from({ length: b.n }, (_, j) => h('i', { class: j < v ? 'on' : '' }))), btn('rt-btn primary sm', 'minus', 'Tirar um', () => set(v - 1)), btn('rt-btn ghost sm', 'plus', 'Pôr um', () => set(v + 1)))); }
    if (b.t === 'npc') {
      const toks = T.recs('rpgk').filter((t) => !t.del && t.npc && (t.npc.src === b.n || t.npc.n === b.n));
      const pv = b.pv.length ? M.pvFor(b.pv, players()) : 0;
      const same = pv && toks.length && toks.every((t) => t.npc.pvMax === pv);
      return card('go', 'crosshair', b.h || b.n, b.x ? paras(b.x) : null, toks.length ? h('div', 'rt-row',
        pv ? btn('rt-btn primary sm', 'heart', same ? `Encher os PV (${pv})` : `Começar com ${pv} PV`, () => { for (const t of toks) T.putTok(t, { npc: { ...t.npc, pv, pvMax: pv, ...(b.fa && t.npc.fs ? { fi: Math.min(t.npc.fs.length, b.fa) - 1 } : {}) } }); api.toast(`${b.n}: ${pv} PV`); redraw(); }, `Para ${players()} jogador(es) com personagem`) : null,
        h('span', 'rt-tag', `PV ${toks[0].npc.pv}/${toks[0].npc.pvMax}`),
        T.sysx?.verAmeaca?.(b.n) ? btn('rt-btn ghost sm', 'scroll', 'Ver a ficha', () => T.sysx.verAmeaca(b.n)(), 'Só você abre') : null,
        T.fichaCriatura && T.sys?.id === 'op2' ? btn('rt-btn ghost sm', 'scroll', 'Ficha e habilidades', () => T.fichaCriatura(toks[0].id), 'Só você abre') : null,
        btn('rt-btn ghost sm', toks[0].hid ? 'eye' : 'eye-off', toks[0].hid ? 'Fazer aparecer no mapa' : 'Esconder do mapa', () => { const hid = !toks[0].hid; for (const t of toks) T.putTok(t, { hid }); redraw(); })) : note('A criatura não está em nenhuma cena.'));
    }
    if (b.t === 'fichas') return card('go', 'users', b.h || 'Personagens', b.x ? paras(b.x) : null, castList());
    if (b.t === 'ars') { const on = arsAll().some((a) => a.rev); return card('go', 'shield', b.h || 'Arsenal', b.x ? paras(b.x) : null, h('div', 'rt-row', btn('rt-btn primary sm', 'eye', 'Ver o arsenal', () => T.arsenalDialog()), btn('rt-btn ghost sm', on ? 'lock' : 'eye', on ? 'Fechar para os jogadores' : 'Liberar para os jogadores', () => { for (const a of arsAll()) api.put({ ...api.get(a.id), rev: !on }); redraw(); }, 'O botão "Arsenal" fica na aba Ficha de cada um'))); }
    return null;
  }

  // personagem de jogador que ainda não tem token entra na cena (perto dos outros, ou no meio da parte de baixo)
  function enterAll(sc) {
    const l = T.chars().filter((c) => c.uid && !T.isGmUid(c.uid));
    for (const c of l) if ((c.d.on || l.filter((x) => x.uid === c.uid).length === 1) && !T.recs('rpgk').some((t) => !t.del && t.cid === c.id)) enter(c.id, c.uid, sc);
  }
  function enter(cid, uid, sc) {
    const map = (sc === 'main' ? T.state().map : api.get(sc)?.map) || {};
    const near = T.recs('rpgk').find((t) => !t.del && t.cid && (t.sc || 'main') === sc) || { x: Math.floor((map.cols || 30) / 2), y: Math.floor((map.rows || 20) * 0.75) };
    api.put({ k: 'rpgk', id: 'rpgk:' + R.rid(12), cp: S.cp, sc, uid, cid, sz: 1, ...(T.findFree(near.x, near.y, 1, '', sc) || { x: 0, y: 0 }) });
  }
  // quem joga com quem; personagem de jogador sem token entra na cena aberta, menos quando ela é só para olhar
  function giveChar(c, uid) {
    if (T.sysx?.setOwner) T.sysx.setOwner(c, uid);
    else {
      api.put({ k: 'rpgc', id: c.id, cp: S.cp, uid, d: T.sys.cleanChar({ ...c.d, player: T.isGmUid(uid) ? '' : T.userName(uid), on: !T.isGmUid(uid) && !T.chars().some((x) => x.uid === uid && x.id !== c.id && x.d.on) }) });
      for (const t of T.recs('rpgk')) if (t.cid === c.id) api.put({ ...t, uid });
    }
    const sc = T.activeId();
    if (!T.isGmUid(uid) && !T.sceneFree(sc) && !T.recs('rpgk').some((t) => t.cid === c.id)) enter(c.id, uid, sc);
    redraw();
  }
  function castList() {
    const sub = (d) => d.voc || (T.sys?.id === 'op' ? (d.cls === 'Sobrevivente' ? `Sobrevivente, estágio ${d.est}` : `${d.cls}, NEX ${d.nex}%`) : '');
    const users = api.users().filter((u) => !T.isGmUid(u.id));
    const chars = T.chars();
    const extra = T.recs('rpgk').filter((t) => t.cid && T.isGmUid(T.charById(t.cid)?.uid));
    return [h('div', 'rt-miscast', chars.map((c) => h('label', 'rt-miscast-i', T.portrait(c, 'md'), h('span', null, h('b', null, c.d.name || 'Sem nome'), h('small', 'muted', sub(c.d))),
      h('select', { class: 'rt-sel', 'aria-label': `Quem joga com ${c.d.name}`, onchange: (e) => giveChar(c, e.target.value) }, h('option', { value: me.id, selected: T.isGmUid(c.uid) }, 'Ninguém ainda'), users.map((u) => h('option', { value: u.id, selected: c.uid === u.id }, u.name)))))),
      h('div', 'rt-row', btn('rt-btn ghost sm', 'lock', 'O que os jogadores podem fazer com fichas', () => T.accessDialog(T.cp()), 'Permitir ou não que eles criem fichas ou escolham as prontas')),
      !users.length ? note('Quando seus jogadores entrarem no servidor, os nomes deles aparecem aqui.') : null,
      players() && extra.length ? h('div', 'rt-row', btn('rt-btn ghost sm', 'user-minus', `Tirar do mapa quem ficou sem jogador (${extra.length})`, () => { for (const t of extra) api.put({ k: 'rpgk', id: t.id, cp: t.cp, sc: t.sc, uid: t.uid, del: true }); redraw(); }, 'A ficha continua: se alguém escolher o personagem depois, ele volta para a cena aberta')) : null];
  }

  T.renderMissao = (body) => {
    const l = steps();
    if (!l.length) return fill(body, h('div', 'rt-missao so', T.misEmpty()));
    const ed = !!S.misEd;
    const s = curStep(l), i = l.indexOf(s), ok = new Set(mis().ok || []);
    const cp = T.cp();
    let ep = '';
    const nav = h('nav', { class: 'rt-misnav', 'aria-label': 'Passos da missão' }, l.map((x) => {
      const head = x.ep !== ep && x.ep ? h('h5', null, (ep = x.ep)) : null;
      return [head, h('button', { class: (x === s ? 'on ' : '') + (ok.has(x.id) ? 'ok' : ''), 'aria-current': x === s ? 'step' : null, onclick: () => { T.misFlush(); openStep(steps(), x); } }, ok.has(x.id) ? ic('check') : h('i', null, l.indexOf(x) + 1), h('span', null, x.title))];
    }), ed ? btn('rt-btn ghost sm', 'plus', 'Passo novo', () => T.misAddStep()) : null);
    const pickStep = h('select', { class: 'rt-sel rt-mispick', 'aria-label': 'Passo da missão', onchange: (e) => { T.misFlush(); openStep(steps(), l.find((x) => x.id === e.target.value)); } }, l.map((x) => h('option', { value: x.id, selected: x === s }, `${ok.has(x.id) ? '✓ ' : ''}${x.title}`)));
    const next = l[i + 1];
    const main = h('div', 'rt-mismain',
      cp && T.access(cp) !== 2 && !cp.synthetic ? h('div', 'rt-misopen', ic('eye-off'), h('span', null, 'A mesa está fechada: os jogadores ainda não conseguem entrar.'), btn('rt-btn primary sm', 'eye', 'Abrir a mesa', () => { T.setAccess(cp, 2); T.renderTab(); })) : null,
      pickStep, h('header', 'rt-mishead', h('div', null, s.ep && h('small', null, s.ep), h('h2', null, s.title)),
        btn(ed ? 'rt-btn primary sm' : 'rt-btn ghost sm', ed ? 'check' : 'pencil', ed ? 'Pronto' : 'Editar a missão', () => { if (!T.misFlush()) return; S.misDraft = null; S.misEd = !ed; T.renderTab(); }, ed ? 'Voltar ao roteiro. O que você mudou já está salvo' : 'Mudar passos, textos, imagens e botões')),
      ed ? h('p', 'muted rt-note-s', 'Editando. Tudo é salvo sozinho, e só você vê esta aba.') : null,
      ed ? T.misEditor(s, l) : s.bl.length ? s.bl.map((b, j) => block(s, b, j)) : note('Este passo está vazio. Use "Editar a missão" para montar.'),
      ed && h('div', 'rt-row', btn('rt-btn ghost', 'plus', 'Passo novo no fim', () => T.misAddStep()), btn('rt-btn ghost', 'download', 'Exportar como missão pronta', () => { if (T.misFlush()) T.exportMissionDialog(cp); }), btn('rt-btn ghost', 'upload', 'Atualizar por um pacote', () => { if (T.misFlush()) T.misUpdateDialog(); }, 'Traz a versão nova da missão para esta campanha, sem perder o andamento')),
      ed ? null : h('div', 'rt-row rt-misend', i > 0 && btn('rt-btn ghost', 'corner-up-left', 'Voltar', () => openStep(l, l[i - 1])),
        next ? btn('rt-btn primary', 'arrow-right', `Seguir: ${next.title}`, () => { putMis({ ok: [...ok, s.id].slice(-60) }); openStep(l, next); }) : btn('rt-btn primary', 'check', ok.has(s.id) ? 'Missão concluída' : 'Concluir a missão', () => { putMis({ ok: [...new Set([...ok, s.id])] }); T.renderTab(); })));
    const top = body.querySelector('.rt-mismain')?.scrollTop || 0;
    const navTop = body.querySelector('.rt-misnav')?.scrollTop || 0;
    fill(body, h('div', 'rt-missao', nav, main));
    main.scrollTop = S.misTop ? 0 : top;
    if (S.misNew) { // o bloco que acabou de entrar
      const l2 = main.querySelectorAll('.rt-misb.ed'), el = l2[l2.length - 2];
      el?.scrollIntoView({ block: 'center' });
      el?.querySelector('textarea, input')?.focus({ preventScroll: true });
      S.misNew = false;
    }
    nav.scrollTop = navTop;
    if (S.misTop) nav.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    S.misTop = false;
  };

  installMissaoEditor(T, { steps, thumb, openStep, castList });

  // ------------------------------------------------------------ arsenal da missão
  const arsAll = () => T.recs('rpgd').filter((e) => !e.del && e.t === 'ars').map((e) => ({ ...M.cleanArs(e), id: e.id })).filter((e) => e.title).sort((a, b) => a.ord - b.ord);
  const arsSee = () => arsAll().filter((e) => gm() || e.rev);
  T.arsenalBtn = (c) => (arsSee().length || (gm() && T.sys?.mission) ? btn('rt-btn ghost', 'shield', 'Arsenal', () => T.arsenalDialog(c?.id), 'Pegar os equipamentos da missão') : null);
  const taken = (n) => T.chars().reduce((t, c) => t + (c.d.inv || []).filter((x) => R.norm(x.n) === R.norm(n)).length, 0);
  // Ordem 1: o item do arsenal vira um item da ficha dele, a carga é a da ficha e o livro serve de lista
  const O1 = () => T.sysx?.arsenal;
  const paraFicha = (it) => (O1() ? O1().item(it) : { m: 0, w: false, rg: 'cac', ...it });
  const catSel = (f) => h('label', 'rt-f', h('span', null, 'Categoria'), h('select', { class: 'rt-sel', onchange: (e) => (f.o1 = { ...f.o1, cat: e.target.value }) }, ['0', 'I', 'II', 'III', 'IV'].map((c) => h('option', { value: c, selected: (f.o1?.cat || '0') === c }, c))));
  // o Mestre entrega um item seu, com imagem, na ficha de alguém ou no arsenal
  const OWN = 'Itens do Mestre';
  function newItem(cid, done, part = '') {
    const f = { n: '', x: '', esp: 1, img: '', to: cid || '', show: !part };
    const pic = h('div', 'o2-itview');
    const inN = h('input', { class: 'rt-in', maxLength: 60, oninput: (e) => (f.n = e.target.value) }), inX = h('textarea', { class: 'rt-in', rows: 2, maxLength: 300, oninput: (e) => (f.x = e.target.value) }), inE = h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 20, step: 0.5, value: 1, oninput: (e) => (f.esp = Math.min(20, Math.max(0, +e.target.value || 0))) });
    const cat = h('div');
    const comCat = O1() && !O1().semCat;
    if (comCat) { f.o1 = { k: 'i', cat: '0' }; fill(cat, catSel(f)); }
    const doLivro = () => O1().livro((it) => { Object.assign(f, it); inN.value = it.n; inX.value = it.x; inE.value = it.esp; if (comCat) fill(cat, catSel(f)); });
    const dlg = T.modal('Item novo', h('div', 'rt-wiz', pic,
      h('div', 'rt-row', btn('rt-btn ghost', 'image', 'Escolher imagem', () => T.pickImage((id) => { f.img = id; pic.replaceChildren(thumb(id)); }, 8)), O1() ? btn('rt-btn ghost', 'book', 'Escolher do livro', doLivro, comCat ? 'Traz dano, categoria e espaços. Depois você pode mudar o nome e a descrição' : 'Traz o nome, os traços e os espaços. Depois você pode mudar o nome e a descrição') : null),
      h('label', 'rt-f', h('span', null, 'Nome'), inN),
      h('label', 'rt-f', h('span', null, 'Descrição (opcional)'), inX),
      h('label', 'rt-f', h('span', null, 'Espaços'), inE), cat,
      h('label', 'rt-f', h('span', null, 'Para'), h('select', { class: 'rt-sel', onchange: (e) => (f.to = e.target.value) }, h('option', { value: '' }, 'O arsenal: quem quiser pega'), T.chars().map((c) => h('option', { value: c.id, selected: c.id === f.to }, `A ficha de ${c.d.name || 'Sem nome'}`)))),
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: f.show, onchange: (e) => (f.show = e.target.checked) }), 'Mostrar na tela de todos'),
      h('div', 'rt-row', btn('rt-btn primary', 'check', 'Entregar', () => {
        if (!f.n.trim()) return api.toast('Dê um nome ao item');
        const it = { n: f.n.trim(), x: f.x.trim(), esp: f.esp, pr: 0, ...(f.o1 ? { o1: f.o1 } : {}), ...(f.img ? { img: f.img } : {}) };
        const c = f.to && T.charById(f.to);
        if (c) {
          const max = O1() ? O1().max || 90 : 40;
          if ((c.d.inv || []).length >= max) return api.toast(`Esta ficha já tem ${max} itens`);
          T.putChar(c, { ...c.d, inv: [...(c.d.inv || []), paraFicha(it)] });
          T.note(`${c.d.name || 'Personagem'} recebeu: ${it.n}.`, 'sys');
        } else {
          const box = arsAll().find((a) => (part ? a.id === part : a.title === OWN) && a.items.length < 60);
          if (box?.items.some((y) => y.n === it.n)) return api.toast('Já existe um item com este nome nesta parte');
          const all = arsAll();
          api.put({ k: 'rpgd', id: box?.id || 'rpgd:' + R.rid(10), cp: S.cp, ts: box ? api.get(box.id).ts : Date.now(), ...M.cleanArs({ title: OWN, x: '', ord: Math.min(999, (all.at(-1)?.ord || 0) + 1), rev: true, ...box, items: [...(box?.items || []), it] }) });
          api.toast('O item está no arsenal');
        }
        if (f.show) T.telaShow({ k: 'item', t: it.n, x: it.x, f: it.img || '' });
        dlg.close();
        done();
      }))));
  }
  // mudar um item que já está no arsenal
  function editItem(aid, name, done) {
    const e = api.get(aid), it = e?.items.find((y) => y.n === name);
    if (!it) return;
    const f = { ...it };
    const pic = h('div', 'o2-itview', f.img ? thumb(f.img) : null);
    const num = (k, l, max, step = 1) => h('label', 'rt-f', h('span', null, l), h('input', { class: 'rt-in', type: 'number', min: 0, max, step, value: f[k] || 0, oninput: (ev) => (f[k] = Math.min(max, Math.max(0, +ev.target.value || 0))) }));
    const save = (items) => { const now = api.get(aid); api.put({ ...now, ...M.cleanArs({ ...now, items }) }); dlg.close(); done(); };
    const dlg = T.modal('Editar item', h('div', 'rt-wiz', pic,
      h('div', 'rt-row', btn('rt-btn ghost', 'image', f.img ? 'Trocar a imagem' : 'Escolher imagem', () => T.pickImage((id) => { f.img = id; pic.replaceChildren(thumb(id)); }, 8)), f.img ? btn('rt-btn ghost', 'x', 'Tirar a imagem', () => { delete f.img; pic.replaceChildren(); }) : null),
      h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: f.n, maxLength: 60, oninput: (ev) => (f.n = ev.target.value) })),
      h('label', 'rt-f', h('span', null, 'Descrição'), h('textarea', { class: 'rt-in', rows: 3, maxLength: 300, oninput: (ev) => (f.x = ev.target.value) }, f.x || '')),
      h('div', 'o2-grid3 rt-mispv', num('esp', 'Espaços', 20, 0.5), O1() ? (O1().semCat ? null : catSel(f)) : num('pr', 'Preço (0 a 6)', 6), num('q', 'Quantos existem (0 = à vontade)', 99), f.w ? num('m', 'Bônus de ataque', 30) : null),
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!f.off, onchange: (ev) => (f.off = ev.target.checked) }), 'Não disponível por enquanto'),
      h('div', 'rt-row', btn('rt-btn primary', 'check', 'Salvar', () => {
        f.n = f.n.trim();
        const l = api.get(aid).items;
        if (!f.n) return api.toast('Dê um nome ao item');
        if (f.n !== name && l.some((y) => y.n === f.n)) return api.toast('Já existe um item com este nome nesta parte');
        save(l.map((y) => (y.n === name ? f : y)));
      }), btn('rt-btn ghost danger', 'trash-2', 'Apagar item', () => save(api.get(aid).items.filter((y) => y.n !== name))))));
  }
  function editPart(aid, done) {
    const e = aid ? api.get(aid) : null, f = { title: e?.title || '', x: e?.x || '' };
    const dlg = T.modal(e ? 'Editar parte do arsenal' : 'Nova parte do arsenal', h('div', 'rt-wiz',
      h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: f.title, maxLength: 60, placeholder: 'Ex.: Armas', oninput: (ev) => (f.title = ev.target.value) })),
      h('label', 'rt-f', h('span', null, 'Explicação (opcional)'), h('textarea', { class: 'rt-in', rows: 2, maxLength: 400, oninput: (ev) => (f.x = ev.target.value) }, f.x)),
      h('div', 'rt-row', btn('rt-btn primary', 'check', 'Salvar', () => {
        if (!f.title.trim()) return api.toast('Dê um nome');
        const all = arsAll(), id = aid || 'rpgd:' + R.rid(10);
        api.put({ k: 'rpgd', id, cp: S.cp, ts: e?.ts || Date.now(), ...M.cleanArs({ rev: all.some((a) => a.rev), items: [], ord: Math.min(999, (all.at(-1)?.ord || 0) + 1), ...e, ...f }) });
        S.arsOpen?.add(id);
        dlg.close();
        done();
      }), e ? btn('rt-btn ghost danger', 'trash-2', 'Apagar parte', async () => { if (await window.askConfirm(`Apagar "${e.title}" e os ${e.items.length} itens dela?`, { ok: 'Apagar', danger: true })) { api.put({ k: 'rpgd', id: aid, cp: S.cp, del: true }); dlg.close(); done(); } }) : null)));
  }
  T.arsenalDialog = (cid = '') => {
    const box = h('div', 'rt-wiz rt-ars');
    T.modal('Arsenal da missão', box, { wide: true });
    const list = () => (gm() ? T.chars() : T.myChars()).filter((c) => T.canEditChar(c));
    let who = list().some((c) => c.id === cid) ? cid : (gm() ? list().find((c) => !T.isGmUid(c.uid)) || list()[0] : T.myChar())?.id || '';
    let q = '';
    const cats = h('div', 'rt-arscats'), bag = h('div', 'rt-arsbag');
    const price = (n) => ['', 'I', 'II', 'III', 'IV', 'V', 'VI'][n];
    const num = (v) => String(v).replace('.', ',');
    const load = (d) => {
      if (O1()) return O1().carga(d);
      const used = (d.inv || []).reduce((t, i) => t + (i.esp || 0), 0), free = d.at?.fis || 0; return { used, free }; };
    const take = (it) => {
      const c = T.charById(who);
      if (!c || !T.canEditChar(c)) return api.toast('Escolha um personagem');
      if (it.q && taken(it.n) >= it.q) return api.toast('Alguém já pegou este item');
      const { q: _, off, ...item } = it;
      T.putChar(c, { ...c.d, inv: [...(c.d.inv || []), paraFicha(item)] });
      draw();
    };
    const drop = (i) => { const c = T.charById(who); if (c && T.canEditChar(c)) { T.putChar(c, { ...c.d, inv: O1() && c.d.inv[i]?.q > 1 ? c.d.inv.map((x, j) => (j === i ? { ...x, q: x.q - 1 } : x)) : c.d.inv.filter((_, j) => j !== i) }); draw(); } };
    function draw() {
      const c = T.charById(who);
      const L = c ? load(c.d) : null;
      fill(bag, c ? [h('div', 'rt-row', h('b', null, `${c.d.name || 'Personagem'} carrega`), h('span', 'rt-tag ' + (L.used > L.free * 2 || L.over ? 'bad' : L.used > L.free ? 'mid' : 'ok'), `${num(L.used)} de ${L.free} espaços`), O1() ? (L.over ? h('small', null, 'Sobrecarregado.') : null) : L.used > L.free * 2 ? h('small', null, 'Peso demais: não consegue carregar tudo.') : L.used > L.free ? h('small', null, 'Vai ficar lento.') : null),
        h('div', 'rt-chips', (c.d.inv || []).length ? c.d.inv.map((x, i) => h('button', { class: 'rt-chip', title: 'Devolver', onclick: () => drop(i) }, x.q > 1 ? `${x.q}x ${x.n}` : x.n, ic('x'))) : h('small', 'muted', 'Nada ainda.'))] : h('small', 'muted', 'Crie ou receba um personagem para pegar equipamentos.'));
      const nq = R.norm(q);
      fill(cats, arsSee().map((a) => {
        const its = a.items.filter((x) => !nq || R.norm(`${x.n} ${x.x}`).includes(nq));
        return its.length || (gm() && !nq) ? h('details', { class: 'rt-arscat', open: !!nq || S.arsOpen?.has(a.id), ontoggle: (e) => { (S.arsOpen ||= new Set())[e.target.open ? 'add' : 'delete'](a.id); } }, h('summary', null, a.title, h('small', 'muted', ` ${its.length}`)), a.x ? note(a.x) : null,
          gm() ? h('div', 'rt-row', btn('rt-chip', 'plus', 'Item nesta parte', () => newItem('', draw, a.id)), btn('rt-chip', 'pencil', 'Editar parte', () => editPart(a.id, draw))) : null,
          its.map((it) => {
            const gone = it.off || (it.q && taken(it.n) >= it.q);
            return h('div', 'rt-arsit' + (gone ? ' gone' : '') + (it.img ? ' pic' : ''), it.img ? h('button', { type: 'button', class: 'o2-itpic', title: 'Ver a imagem', onclick: () => T.modal(it.n, h('div', 'rt-wiz o2-itview', thumb(it.img), it.x ? h('p', null, it.x) : null)) }, thumb(it.img)) : null, h('div', null, h('b', null, it.n), it.o1 ? O1()?.tags(it).map((t) => h('span', 'rt-tag', t)) : null, it.pr ? h('span', 'rt-tag', `Preço ${price(it.pr)}`) : null, h('span', 'rt-tag', it.esp ? `${num(it.esp)} esp.` : 'sem espaço'), it.w ? h('span', 'rt-tag', it.m || it.tp ? `RA +${it.m}` : 'arma', it.rg === 'dist' ? ' à distância' : '') : null, it.x ? h('p', null, it.x) : null),
              gm() ? h('span', 'rt-arsgm', btn('rt-ib', 'image', null, () => T.pickImage((id) => { const e = api.get(a.id); api.put({ ...e, items: e.items.map((y) => (y.n === it.n ? { ...y, img: id } : y)) }); draw(); }, 8), it.img ? 'Trocar a imagem do item' : 'Pôr imagem no item'), btn('rt-ib', 'pencil', null, () => editItem(a.id, it.n, draw), 'Editar ou apagar este item')) : null,
              gone ? h('small', 'muted', it.off ? 'Não disponível' : 'Já pegaram') : c ? btn('rt-btn ghost sm', 'plus', 'Pegar', () => take(it)) : null);
          })) : null;
      }));
    }
    if (!S.arsOpen) S.arsOpen = new Set(arsSee().slice(0, 1).map((a) => a.id));
    const l = list();
    fill(box, l.length > 1 ? h('label', 'rt-f', h('span', null, 'Para quem'), h('select', { class: 'rt-sel', onchange: (e) => { who = e.target.value; draw(); } }, l.map((c) => h('option', { value: c.id, selected: c.id === who }, `${c.d.name || 'Sem nome'}${gm() && !T.isGmUid(c.uid) ? ' · ' + T.userName(c.uid) : ''}`)))) : null,
      gm() ? h('div', 'rt-row', btn('rt-btn ghost', 'plus', 'Item novo', () => newItem(who, draw), 'Com imagem do computador: vai para a ficha de alguém ou para o arsenal'), btn('rt-btn ghost', 'plus', 'Nova parte', () => editPart('', draw), 'Um grupo de itens, como Armas ou Proteções')) : null,
      bag, h('input', { class: 'rt-in', type: 'search', placeholder: 'Procurar no arsenal', oninput: (e) => { q = e.target.value; draw(); } }), cats);
    draw();
  };

  // ------------------------------------------------------------ trilha para todos
  const trilhaOf = () => { const t = S.cp && !S.lobby ? T.state().trilha : null; return t && FILE.test(t.f || '') ? t : null; };
  const pref = () => { try { return { v: 0.6, m: false, ...JSON.parse(localStorage.getItem('rpgz.trilha') || '{}') }; } catch { return { v: 0.6, m: false }; } };
  const savePref = (p) => { try { localStorage.setItem('rpgz.trilha', JSON.stringify(p)); } catch { /* vale só agora */ } };
  let tri = null; // { sig, a, vol, off }
  let duck = false;
  T.duckTrilha = (on) => { duck = on; tri?.vol(); };
  // cada jogador conta ao Mestre como a música está no aparelho dele: { t:'trilha', cp, at, st }
  const COMO = { ok: 'ouvindo', load: 'recebendo a música', tap: 'precisa clicar na tela', mudo: 'deixou mudo', erro: 'não conseguiu tocar' };
  const heard = new Map(); // uid -> { at, st }
  T.onTrilha = (d, uid) => {
    if (!gm() || d.cp !== S.cp || !Object.hasOwn(COMO, d.st) || !Number.isFinite(d.at)) return;
    heard.set(uid, { at: d.at, st: d.st });
    const el = T.root.querySelector('.rt-ouvintes');
    if (el) el.replaceWith(ouvintes());
  };
  function ouvintes() {
    const at = trilhaOf()?.at;
    return h('div', { class: 'rt-row rt-ouvintes', role: 'status' }, T.playerList().map(({ uid }) => {
      const x = heard.get(uid), st = x?.at === at ? x.st : '';
      return h('span', 'rt-tag ' + (st === 'ok' ? 'ok' : st === 'load' ? '' : 'mid'), `${T.userName(uid)}: ${!api.online(uid) ? 'fora do servidor' : COMO[st] || 'sem resposta (fora da mesa ou app antigo)'}`);
    }));
  }
  const got = new Set();
  let queue = Promise.resolve();
  T.dropTrilha = () => { tri?.off(); tri = null; earStop(); };
  T.trilhaBar = () => tri?.bar || null;
  T.clearTrilha = () => gm() && T.state().trilha && T.putState({ trilha: null });
  T.trilhaToque = () => tri?.toque(); // o toque dentro da página do Tenebra não chega a este documento

  // ---- as músicas do Mestre no Tenebra: ele junta arquivos do computador e toca, troca ou para quando quiser
  const MAX_MUS = 20, MAX_MB = 25, PRE_MB = 60;
  const musicas = () => (S.cp && !S.lobby && Array.isArray(T.state().mus) ? T.state().mus : []).filter((m) => m && typeof m.id === 'string' && FILE.test(m.f || '')).slice(0, MAX_MUS);
  T.trilhaLista = () => (gm() ? musicas() : []).map((m) => ({ id: m.id, t: String(m.t || 'Música').slice(0, 80), on: trilhaOf()?.f === m.f }));
  T.trilhaTocar = (id) => {
    const m = gm() && musicas().find((x) => x.id === id);
    if (!m) return;
    T.putState({ trilha: { f: m.f, by: m.by, t: m.t, v: 0.5, at: Date.now() } });
    T.tenebraSemMusica(); // a música gerada pela página dá lugar a esta
  };
  T.trilhaTirar = (id) => {
    const m = gm() && musicas().find((x) => x.id === id);
    if (m) T.putState({ mus: musicas().filter((x) => x.id !== id), ...(trilhaOf()?.f === m.f ? { trilha: null } : {}) });
  };
  async function juntar(files) {
    const cp = S.cp, novas = [];
    for (const f of files) {
      if (musicas().length + novas.length >= MAX_MUS) { api.toast(`Cabem ${MAX_MUS} músicas. Tire alguma para pôr outra`); break; }
      if (!/^audio\//.test(f.type)) { api.toast(`"${f.name}" não é uma música. Use MP3, OGG, WAV ou M4A`); continue; }
      if (f.size > MAX_MB * 1024 * 1024) { api.toast(`"${f.name}" passa de ${MAX_MB} MB`); continue; }
      try { novas.push({ id: T.R.rid(10), f: await api.addFile(f), by: me.id, t: f.name.replace(/\.\w{2,4}$/, '').replace(/_+/g, ' ').trim().slice(0, 80) || 'Música', n: f.size }); } catch { api.toast(`Não consegui abrir "${f.name}"`); }
    }
    if (novas.length && gm() && S.cp === cp) T.putState({ mus: [...musicas(), ...novas].slice(0, MAX_MUS) });
  }
  T.trilhaJuntar = () => {
    if (!gm()) return;
    const inp = h('input', { type: 'file', accept: 'audio/*', multiple: true });
    inp.onchange = () => juntar([...inp.files]);
    inp.click();
  };
  let janela = null; // a lista aberta por cima da mesa
  T.trilhaDialog = () => {
    if (!gm()) return;
    const box = h('div', 'rt-wiz rt-trilhadlg');
    janela = () => {
      const l = T.trilhaLista();
      box.replaceChildren(
        h('p', 'muted rt-note-s', 'Toca para todos na mesa e repete até você parar ou trocar. Cada um ajusta o próprio volume no alto da mesa.'),
        l.length ? h('div', 'rt-telalist', l.map((m) => h('div', 'rt-telarow', ic('list-music'), h('span', null, h('b', null, m.t), m.on ? ' · tocando' : ''),
          m.on ? btn('rt-chip on', 'square', 'Parar', () => T.clearTrilha()) : btn('rt-chip', 'play', 'Tocar', () => T.trilhaTocar(m.id)),
          btn('rt-chip danger', 'x', null, () => T.trilhaTirar(m.id), 'Tirar da lista')))) : '',
        h('div', 'rt-row', btn('rt-btn primary', 'upload', 'Adicionar músicas', T.trilhaJuntar)),
        h('p', 'muted rt-note-s', `MP3, OGG, WAV ou M4A do seu aparelho, até ${MAX_MB} MB cada e ${MAX_MUS} no total.`),
        ...(trilhaOf() ? [h('h4', null, 'Quem está ouvindo'), ouvintes()] : []));
      janela.box = box;
    };
    T.modal('Trilha da mesa', box);
    janela();
  };
  T.syncTrilha = () => {
    if (janela) janela.box?.isConnected ? janela() : (janela = null);
    if (!S.cp || S.lobby || T.sheetsOnly(T.cp())) return tri || ear ? T.dropTrilha() : undefined;
    for (const f of (Array.isArray(mis().pre) ? mis().pre : []).slice(0, 24)) {
      if (!FILE.test(f || '') || got.has(f)) continue;
      got.add(f);
      queue = queue.then(() => api.getBlob(f, api.gm())).then((b) => b || got.delete(f), () => got.delete(f));
    }
    // as músicas do Tenebra também vão chegando antes, para a troca ser na hora; o que passar do limite vem ao tocar
    let mb = 0;
    if (T.sys?.app) for (const m of musicas()) {
      mb += (Number(m.n) || 0) / 1048576;
      if (mb > PRE_MB) break;
      if (got.has(m.f)) continue;
      got.add(m.f);
      queue = queue.then(() => api.getBlob(m.f, String(m.by || ''))).then((b) => b || got.delete(m.f), () => got.delete(m.f));
    }
    const t = trilhaOf(), sig = t ? `${S.cp}|${t.f}|${t.at}` : '';
    if (tri && tri.sig !== sig) { tri.off(); tri = null; }
    if (!t || tri) return;
    const p = pref();
    const a = new Audio();
    api.toOut?.(a);
    a.loop = true;
    let state = 'load';
    const tell = (s = state) => { state = s; if (!gm()) api.send({ t: 'trilha', cp: S.cp, at: t.at, st: s === 'ok' && (p.m || !p.v) ? 'mudo' : s }); };
    const vol = () => { a.volume = Math.min(1, Math.max(0, p.v * (duck ? 0.2 : 1))); a.muted = p.m; };
    vol();
    const mute = btn('rt-ib', p.m ? 'volume-x' : 'volume-2', null, () => { p.m = !p.m; savePref(p); vol(); tell(); mute.replaceChildren(ic(p.m ? 'volume-x' : 'volume-2')); mute.setAttribute('aria-pressed', p.m); }, 'Tirar ou pôr o som, só para você');
    const st = h('small', 'muted', 'carregando…');
    const bar = h('div', { class: 'rt-trilha', role: 'group', 'aria-label': 'Música da mesa' }, ic('list-music'), h('span', null, h('b', null, String(t.t || 'Música').slice(0, 80)), st), mute,
      h('input', { type: 'range', min: 0, max: 100, value: Math.round(p.v * 100), 'aria-label': 'Volume da música, só para você', oninput: (e) => { p.v = e.target.value / 100; savePref(p); vol(); }, onchange: () => tell() }),
      gm() && btn('rt-ib', 'x', null, () => T.clearTrilha(), 'Parar a música para todos'));
    T.root.querySelector('.rt-me')?.prepend(bar); // o topo é redesenhado e pede a barra de volta por T.trilhaBar
    // o navegador pode pedir um toque antes de deixar tocar
    const play = () => a.play().then(() => { st.textContent = ''; document.removeEventListener('pointerdown', play); tell('ok'); }, (err) => {
      if (tri !== mine || err?.name === 'AbortError') return;
      const tap = err?.name === 'NotAllowedError';
      if (!tap) console.warn('trilha', err);
      st.textContent = tap ? 'clique na tela para ouvir' : 'não consegui tocar esta música';
      tell(tap ? 'tap' : 'erro');
      if (tap) document.addEventListener('pointerdown', play, { once: true });
    });
    tri = { sig, a, vol, bar, toque: () => state === 'tap' && play(), off() { a.pause(); a.removeAttribute('src'); bar.remove(); clearTimeout(again); document.removeEventListener('pointerdown', play); } };
    const mine = tri;
    let again = 0;
    tell();
    // sem desistir: numa conexão lenta a música pode levar minutos para chegar
    const load = (n) => api.fileUrl(t.f, t.by).catch(() => null).then((u) => {
      if (tri !== mine) return;
      if (u) { a.src = u; return play(); }
      st.textContent = 'a música ainda não chegou';
      again = setTimeout(() => tri === mine && load(n + 1), Math.min(30, 5 + 5 * n) * 1000);
    });
    load(0);
  };
}
