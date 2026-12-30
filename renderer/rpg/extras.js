// Telas novas da mesa: lobby de campanhas, cenas, névoa de guerra, gerador de encontros e tesouro, diário e
// handouts, e backup (exportar e importar). Tudo se pendura em "T" (o mesmo objeto que table.js e panels.js usam).
import * as R from './rules.js';
import * as B from './backup.js';
import * as G from './gen.js';
import { MEMB } from './fog.js';
import { temasDoSistema, temaDoSistema, temaDe, SEM_TEMA } from './op/temas.js';
import { SYSTEMS, DEFAULT_SYSTEM, systemList, systemOf, systemTitle } from './systems.js';

const MAX_IMG = 8 * 1024 * 1024;
const IMG_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']; // SVG fica de fora de propósito
const BAG_TYPES = [...IMG_TYPES, 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/webm']; // áudios: do roteiro de uma missão

export function installExtras(T) {
  const { h, api, S, ic, btn, me, add } = T;
  const gm = () => T.isGm();
  const stateIdOf = (cpId) => (cpId === T.MAIN ? 'rpgs' : 'rpgs:' + cpId);
  const inCp = (k, cpId) => api.recs(k).filter((r) => T.cpOf(r) === cpId);
  const userName = (uid) => api.user(uid)?.name || 'Alguém';
  const slug = (s) =>
    String(s || 'sem nome')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9 ._-]+/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 50) || 'sem nome';
  const field = (label, node) => h('label', 'rt-f', h('span', null, label), node);
  const note = (text) => h('p', 'muted rt-note-s', text);

  // ------------------------------------------------------------ arquivos
  const pickFile = (accept) =>
    new Promise((resolve) => {
      const f = h('input', { type: 'file', accept });
      f.onchange = () => resolve(f.files[0] || null);
      f.oncancel = () => resolve(null);
      f.click();
    });
  const blobToB64 = (blob) =>
    new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result).split(',')[1] || '');
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
  const b64ToBlob = (b64, type) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
  };
  // guarda as imagens do arquivo importado e devolve chave -> id novo
  async function importImages(images) {
    const map = new Map();
    if (!images || typeof images !== 'object') return map;
    for (const [key, v] of Object.entries(images).slice(0, 200)) {
      if (!v || typeof v.data !== 'string' || !BAG_TYPES.includes(v.type) || v.data.length > MAX_IMG * 1.4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(v.data)) continue;
      try {
        const blob = b64ToBlob(v.data, v.type);
        if (blob.size > MAX_IMG) continue;
        map.set(key, await api.addFile(new File([blob], 'img', { type: v.type })));
      } catch {
        /* imagem estragada: fica sem imagem */
      }
    }
    return map;
  }
  // chaves "img:N" -> arquivo; devolve { key(id), collect() } para embutir as imagens no backup
  function imageBag(include) {
    const ids = new Map();
    return {
      key(id) {
        if (!include || typeof id !== 'string' || !id) return '';
        if (!ids.has(id)) ids.set(id, 'img:' + (ids.size + 1));
        return ids.get(id);
      },
      async collect() {
        const out = {};
        let missing = 0;
        for (const [id, key] of ids) {
          let blob = null;
          try {
            blob = await api.getBlob(id, api.gm());
          } catch {
            /* sem a imagem */
          }
          if (!blob || !BAG_TYPES.includes(blob.type) || blob.size > MAX_IMG) {
            missing++;
            continue;
          }
          out[key] = { type: blob.type, data: await blobToB64(blob) };
        }
        return { images: out, missing };
      },
    };
  }

  // ------------------------------------------------------------ exportar
  async function exportCampaign(cp, withImages) {
    const bag = imageBag(withImages);
    const sys = systemOf(cp.sys);
    const chars = inCp('rpgc', cp.id).map((r) => ({ id: r.id, uid: r.uid, ownerName: userName(r.uid), d: sys.cleanChar(r.d) }));
    const pack = B.packCampaign({ cp, sys: cp.sys, state: api.get(stateIdOf(cp.id)), scenes: inCp('rpgn', cp.id), chars, tokens: inCp('rpgk', cp.id), diary: inCp('rpgd', cp.id).filter((e) => e.t !== 'pn'), hb: inCp('rpgh', cp.id).filter((r) => !r.del && r.d), tnb: inCp('rpgt', cp.id) }, bag.key);
    const { images, missing } = await bag.collect();
    pack.images = images;
    const text = JSON.stringify(pack);
    if (text.length > B.MAX_BACKUP_CHARS) return api.toast('O arquivo passou de 60 MB: exporte sem as imagens');
    api.download(`RPGzitos ${slug(cp.name)}.json`, new Blob([text], { type: 'application/json' }));
    api.toast(`Campanha exportada${missing ? ` (${missing} imagem(ns) não estavam disponíveis neste PC)` : ''}`);
  }
  T.exportCampaignDialog = (cp) => {
    let withImages = true;
    const m = T.modal('Exportar campanha', h('div', 'rt-wiz',
      h('p', null, `Salva "${cp.name}" num arquivo: fichas, cenas, mapas, tokens, névoa e diário. Para restaurar, use "Importar campanha" na lista de campanhas.`),
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: true, onchange: (e) => (withImages = e.target.checked) }), 'Incluir as imagens (mapas, sprites, handouts): o arquivo fica maior'),
      btn('rt-btn primary', 'download', 'Exportar', async () => { m.close(); await exportCampaign(cp, withImages); }),
      h('hr'), h('p', null, 'Quer dar esta campanha para um amigo mestrar? Exporte como missão pronta: vai com imagens, sons e roteiro, e começa do zero.'),
      btn('rt-btn ghost', 'bookmark', 'Exportar como missão pronta', () => { m.close(); T.exportMissionDialog(cp); })));
  };
  T.exportChar = async (c) => {
    const bag = imageBag(true);
    const pack = B.packCharacter({ sys: T.sys.id, d: c.d, imgKey: bag.key(c.d.img), bodyKey: c.d.body ? bag.key(c.d.body) : '', key: bag.key });
    pack.images = (await bag.collect()).images;
    api.download(`Ficha ${slug(c.d.name)}.json`, new Blob([JSON.stringify(pack)], { type: 'application/json' }));
    api.toast('Ficha exportada');
  };

  // ------------------------------------------------------------ importar
  async function readBackup() {
    const f = await pickFile('.json,application/json');
    if (!f) return null;
    if (f.size > B.MAX_BACKUP_CHARS) return void api.toast('O arquivo é grande demais (passa de 60 MB)');
    const res = B.parseBackup(await f.text());
    if (res.err) return void api.toast(res.err);
    return res.data;
  }
  T.importCharFile = async () => {
    if (!T.mayNewChar()) return;
    const data = await readBackup();
    if (!data || !T.mayNewChar()) return;
    if (data.type !== 'character') return api.toast('Esse arquivo é de uma campanha. Importe pela lista de campanhas.');
    if (data.sys !== T.sys.id) return api.toast(`Essa ficha é do sistema "${String(data.sys).slice(0, 30)}", e esta campanha usa ${T.sys.name}`);
    const imgs = await importImages(data.images);
    const d = B.buildCharacterImport(data, { cleanChar: T.sys.cleanChar, imgId: (k) => imgs.get(k) || '' });
    d.player = d.player || me.name;
    d.on = !T.myChars().some((x) => x.d.on);
    const id = 'rpgc:' + R.rid(12);
    api.put({ k: 'rpgc', id, cp: S.cp, uid: me.id, d: T.sys.cleanChar(d) });
    S.cid = id;
    api.toast(`${d.name || 'Personagem'} importado`);
    T.go('ficha');
  };
  async function importCampaignFile() {
    if (!T.canCreate()) return;
    const data = await readBackup();
    if (!data) return;
    if (data.type !== 'campaign') return api.toast('Esse arquivo é de uma ficha. Importe pela aba Ficha de uma campanha.');
    const sys = systemOf(data.sys);
    const users = api.users();
    const dry = B.buildImport(data, { rid: R.rid, cleanChar: sys.cleanChar, sysOk: (id) => typeof id === 'string' && Object.hasOwn(SYSTEMS, id), uidOk: (u) => users.some((x) => x.id === u), me: me.id });
    if (dry.err) return api.toast(dry.err);
    const nImg = Object.keys(data.images || {}).length;
    const m = T.modal('Importar campanha', h('div', 'rt-wiz',
      h('p', null, h('b', null, dry.cp.name), ` · ${systemTitle(sys)}`),
      h('p', 'muted', `${dry.counts.chars} personagem(ns), ${dry.counts.scenes + 1} cena(s), ${dry.counts.tokens} token(s), ${dry.counts.diary} entrada(s) do diário, ${nImg} imagem(ns).`),
      note('Vira uma campanha nova: nada do que já existe é trocado. Fichas de quem não está neste servidor passam a ser suas (do Mestre).'),
      btn('rt-btn primary', 'upload', 'Importar', async () => {
        m.close();
        const imgs = await importImages(data.images);
        const fin = B.buildImport(data, { rid: R.rid, cleanChar: sys.cleanChar, sysOk: (id) => typeof id === 'string' && Object.hasOwn(SYSTEMS, id), uidOk: (u) => users.some((x) => x.id === u), me: me.id, imgId: (k) => imgs.get(k) || '' });
        if (fin.err) return api.toast(fin.err);
        for (const r of fin.recs) api.put(r.k === 'rpgm' && !api.isGm() ? { ...r, gm: me.id } : r); // co-mestre: a campanha importada é dele
        api.toast(`Campanha "${fin.cp.name}" importada`);
        T.renderTab();
      })));
  }

  // ------------------------------------------------------------ lobby de campanhas
  function campaignCard(c) {
    const sys = systemOf(c.sys);
    const chars = inCp('rpgc', c.id).length + inCp('rpgt', c.id).filter((r) => r.d?.disp).length; // no Tenebra a ficha é um documento
    const sessions = inCp('rpgd', c.id).filter((e) => e.t === 'sessao').length;
    const scenes = inCp('rpgn', c.id).length + 1;
    const who = c.pl?.length ? c.pl.map(userName).join(', ') : 'Todos do servidor';
    const mine = T.isGm(c); // sou Mestre (ou co-mestre) desta campanha
    const gms = T.gmUids(c).map(userName);
    const ac = T.access(c);
    const only = T.sheetsOnly(c);
    return h('div', { class: 'rt-cpcard sys-' + sys.id, 'data-el': temaDoSistema(sys.id, c.el) || null },
      h('div', 'rt-cpcard-h', h('b', null, c.name), h('span', 'rt-tag', systemTitle(sys))),
      c.desc && h('p', 'muted', c.desc),
      h('div', 'rt-cpmeta', h('span', null, ic('crown'), 'Mestre' + (gms.length > 1 ? 's' : '') + ': ' + gms.join(', ')), h('span', null, ic('users'), who), h('span', null, sys.app ? `${chars} ficha(s)` : `${chars} personagem(ns) · ${scenes} cena(s) · ${sessions} sessão(ões)`)),
      mine && h('div', 'rt-opline' + (ac ? ' open' : ''), ic(ac ? 'eye' : 'eye-off'),
        h('span', null, ac === 2 ? 'Aberta: os jogadores podem entrar (se algum Mestre estiver online)' : ac === 1 ? 'Só fichas: os jogadores entram apenas para criar o personagem' : 'Fechada: só quem mestra entra, para organizar cenas e sessões', c.lk ? ' · fichas travadas' : '', c.nf ? ' · sem criar fichas' : '', c.np && sys.ready ? ' · sem fichas prontas' : ''),
        btn('rt-chip', 'pencil', 'Acesso…', () => T.accessDialog(c))),
      h('div', 'rt-row',
        T.canEnter(c)
          ? btn('rt-btn primary', only ? 'scroll' : 'swords', only ? (c.nf && (c.np || !sys.ready) ? 'Ver minha ficha' : 'Criar minha ficha') : 'Entrar', () => T.enter(c.id))
          : h('button', { class: 'rt-btn ghost', disabled: true, title: T.cpWhyNot(c) }, ic('x'), T.cpWhyNot(c) || 'Indisponível'),
        mine && (T.coCan(c, 'ed') || T.coCan(c, 'co')) && btn('rt-btn ghost', 'pencil', 'Editar', () => T.campaignDialog(c)),
        mine && btn('rt-btn ghost', 'download', 'Exportar', () => T.exportCampaignDialog(c)),
        (api.isGm() || c.gm === me.id || T.coCan(c, 'del')) && btn('rt-btn ghost danger', 'trash-2', 'Apagar', () => deleteCampaign(c))));
  }
  T.renderLobby = (body) => {
    const list = T.campaigns().filter(T.canSeeCp).sort((a, b) => (a.ts || 0) - (b.ts || 0));
    const make = T.canCreate();
    const owner = api.isGm();
    body.replaceChildren(h('div', 'rt-lobby',
      h('div', 'rt-lobby-h',
        h('div', null, h('h2', null, 'Suas mesas'), h('p', 'muted', owner ? 'Cada campanha tem o próprio sistema, jogadores, mapas, fichas e diário. Você pode mestrar quantas quiser e declarar co-mestres para dividir o trabalho.' : make ? 'Você é co-mestre: pode criar campanhas suas e mestrar as que o Mestre colocou você. Nas outras, você joga.' : (list.some((c) => T.gmOnline(c)) || (!list.length && api.gmOnline()) ? 'Escolha a campanha em que você vai jogar. Só dá para entrar nas que o Mestre liberou.' : 'O Mestre não está online agora: ninguém entra nas campanhas até ele chegar e liberar a mesa.'))),
        make && h('div', 'rt-row', btn('rt-btn primary', 'plus', 'Nova campanha', () => T.campaignDialog()), btn('rt-btn ghost', 'bookmark', 'Missões prontas', () => T.missoesDialog(), 'Aventuras já montadas: escolha uma e comece a mestrar'), btn('rt-btn ghost', 'upload', 'Importar campanha', importCampaignFile), api.studio && btn('rt-btn ghost', 'sparkles', 'Abrir Studio', api.studio, 'Criar missões, artes e músicas no RPGzitos Studio'), owner && btn('rt-btn ghost', 'crown', 'Co-mestres', () => T.coDialog(), 'Escolher quem pode ser co-mestre neste servidor'))),
      list.length
        ? h('div', 'rt-cards', list.map(campaignCard))
        : h('div', 'rt-empty big', h('b', null, make ? 'Nenhuma campanha ainda.' : 'O Mestre ainda não te colocou em nenhuma campanha.'), h('span', null, make ? 'Crie a primeira: você escolhe o sistema de RPG, quem joga e a história do mundo.' : `Você está no servidor "${api.serverName()}" e o Mestre aqui é ${api.gm() ? userName(api.gm()) : 'ninguém ainda'}. Se não é a mesa que você procura, peça os dados de novo.`), !make && h('div', 'rt-row', btn('rt-btn ghost', 'refresh', 'Procurar de novo', () => api.resync())), make && h('div', 'rt-row', btn('rt-btn primary', 'plus', 'Criar campanha', () => T.campaignDialog()), btn('rt-btn ghost', 'bookmark', 'Missões prontas', () => T.missoesDialog())))));
  };
  // as duas escolhas do Mestre sobre fichas novas (nesta janela e na de exportar a missão); st: { nf, np }
  T.sheetRules = (sysId, st, draw = () => {}) => {
    const chk = (k, label) => h('label', 'rt-check', h('input', { type: 'checkbox', checked: !st[k], onchange: (e) => { st[k] = !e.target.checked; draw(); } }), label);
    return [chk('nf', 'Os jogadores podem criar e importar fichas'), systemOf(sysId).ready ? chk('np', 'Os jogadores podem escolher as fichas prontas') : null].filter(Boolean);
  };
  // ---- acesso dos jogadores a uma campanha
  T.accessDialog = (c) => {
    if (!c || !T.isGm(c)) return;
    const st = { ac: T.access(c), lk: c.lk === true, nf: c.nf === true, np: c.np === true };
    const box = h('div', 'rt-wiz');
    const m = T.modal('Acesso dos jogadores', box);
    const opt = (v, title, sub) =>
      h('label', 'rt-acopt' + (st.ac === v ? ' on' : ''), h('input', { type: 'radio', name: 'acmode', checked: st.ac === v, onchange: () => { st.ac = v; draw(); } }), h('span', null, h('b', null, title), h('small', 'muted', sub)));
    const draw = () =>
      box.replaceChildren(
        h('p', 'muted', `Campanha "${c.name}". Vale na hora para quem já está nela.`),
        opt(0, 'Fechada', 'Só quem mestra entra. Use para organizar cenas, sessões e fichas sem ninguém na sala.'),
        opt(1, 'Só fichas', 'Os jogadores entram só na ficha do personagem. Não veem mapa, livro de regras nem diário.'),
        opt(2, 'Mesa aberta', 'Os jogadores entram e jogam (o Mestre ou um co-mestre precisa estar online).'),
        h('b', null, 'Fichas'),
        ...T.sheetRules(c.sys, st, draw),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: !st.lk, onchange: (e) => { st.lk = !e.target.checked; draw(); } }), 'Os jogadores podem alterar a ficha deles'),
        note(st.lk ? 'Travadas: depois de pronta, quem altera a ficha é o Mestre. Vida, mana e condições continuam mudando nas rolagens e no combate.' : 'Liberadas: cada jogador edita a própria ficha quando quiser.'),
        btn('rt-btn primary', 'check', 'Salvar', () => {
          m.close();
          T.setAccess(c, st.ac, { lk: st.lk, nf: st.nf, np: st.np });
        }),
      );
    draw();
  };
  // ---- o Mestre declara quem é co-mestre do servidor
  T.coDialog = () => {
    if (!api.isGm()) return;
    const cur = new Set(api.get('rpgx:co')?.cm || []);
    const users = api.users().filter((u) => u.id !== me.id);
    const box = h('div', 'rt-wiz');
    const m = T.modal('Co-mestres', box);
    const draw = () =>
      box.replaceChildren(
        h('p', null, 'Um co-mestre pode criar campanhas dele neste mesmo servidor e mestrar as suas campanhas que você permitir (em "Editar" da campanha). Você continua sendo o Mestre de tudo.'),
        users.length
          ? h('div', 'rt-chips', users.map((u) => h('label', { class: 'rt-chip' + (cur.has(u.id) ? ' on' : '') }, h('input', { type: 'checkbox', checked: cur.has(u.id), onchange: (e) => { e.target.checked ? cur.add(u.id) : cur.delete(u.id); draw(); } }), u.name)))
          : h('div', 'muted', 'Ninguém além de você apareceu neste servidor ainda.'),
        note('Tirar alguém da lista tira também o poder dele sobre as campanhas. O que ele criou continua guardado e volta a valer se você o declarar de novo.'),
        btn('rt-btn primary', 'check', 'Salvar', () => {
          api.put({ k: 'rpgx', id: 'rpgx:co', cm: [...cur].slice(0, 60) });
          m.close();
          api.toast(cur.size ? `${cur.size} co-mestre(s) declarado(s)` : 'Nenhum co-mestre');
          T.renderTab();
        }),
      );
    draw();
  };
  // os cartões de tema (na edição da campanha e no botão "Tema" da mesa)
  const temaCards = (sys, on, disabled, pick, TEMAS = temasDoSistema(sys)) =>
    h('div', 'op-temas', ['', ...Object.keys(TEMAS)].map((id) => h('button', { type: 'button', class: 'op-tema' + (on === id ? ' on' : ''), 'data-el': id || null, disabled, 'aria-pressed': String(on === id), title: TEMAS[id]?.d || SEM_TEMA[sys][2], onclick: () => pick(id) },
      h('b', null, TEMAS[id]?.n || SEM_TEMA[sys][0]), h('small', null, id ? TEMAS[id].c || (id === 'papel' ? 'Papel e sangue' : id === 'ordem2' ? 'Escuro e dourado' : temaDe(id)) : SEM_TEMA[sys][1]))));
  // troca o tema sem sair da mesa: vale na hora para todos, e a janela fica aberta para comparar
  T.canTema = (cp) => !!temasDoSistema(cp?.sys) && T.isGm(cp) && T.coCan(cp, 'ed') && (!cp.synthetic || api.isGm());
  T.temaDialog = () => {
    const id = T.cp()?.id;
    if (!T.canTema(T.cp())) return;
    const box = h('div', 'rt-wiz');
    const m = T.modal('Tema da campanha', box);
    const draw = () => {
      const cp = T.campaigns().find((c) => c.id === id);
      const on = temaDoSistema(cp?.sys, cp?.el);
      m.el.dataset.sys = cp?.sys || 'op';
      if (on) m.el.dataset.el = on; else delete m.el.dataset.el;
      box.replaceChildren(
        temaCards(cp?.sys, on, false, (el) => {
          const now = T.campaigns().find((c) => c.id === id); // o registro de agora: outra pessoa pode ter mudado algo
          if (!T.canTema(now)) return m.close();
          if (temaDoSistema(now.sys, now.el) !== el) api.put(T.cpRec(now, { el }));
          T.renderTop();
          draw();
          [...box.querySelectorAll('.op-tema')].find((b) => (b.dataset.el || '') === el)?.focus();
        }),
        note('Muda na hora para todos da campanha: fundo, cores, símbolo e letra dos títulos.'),
      );
    };
    draw();
  };
  T.campaignDialog = (cp) => {
    if (cp ? !T.isGm(cp) : !T.canCreate()) return;
    const st = { name: cp?.name || '', desc: cp?.desc || '', sys: cp?.sys || DEFAULT_SYSTEM, el: temaDoSistema(cp?.sys, cp?.el), all: !cp?.pl?.length, pl: new Set(cp?.pl || []), co: new Set(cp?.co || []), perm: { ...(cp?.perm || {}) } };
    const users = api.users().filter((u) => u.id !== me.id && u.id !== api.gm());
    const cos = api.users().filter((u) => u.id !== me.id && api.isCo(u.id)); // co-mestres que o Mestre declarou
    const mayInvite = !cp || api.isGm() || cp.gm === me.id || T.coCan(cp, 'co'); // quem criou (ou o Mestre, ou quem ele liberou) escolhe quem mais mestra
    const mayPerm = !cp || api.isGm() || cp.gm === me.id; // só quem criou (ou o Mestre) decide o que os co-mestres podem
    const mayEdit = !cp || T.coCan(cp, 'ed');
    const permOn = (k) => (k === 'ed' ? st.perm.ed !== false : st.perm[k] === true);
    const box = h('div', 'rt-wiz');
    const m = T.modal(cp ? 'Editar campanha' : 'Nova campanha', box);
    const draw = () => {
      const sys = systemOf(st.sys);
      m.el.dataset.sys = sys.id; // a janela já mostra o visual da mesa do sistema escolhido
      const TEMAS = temasDoSistema(sys.id);
      if (!temaDoSistema(sys.id, st.el)) st.el = '';
      if (st.el) m.el.dataset.el = st.el; else delete m.el.dataset.el;
      box.replaceChildren(...[ // sem o filtro, um item desligado (false) viraria o texto "false" na janela
        sys.id === 'tenebra' && h('div', 'tnb-prev', h('small', null, 'Baía-Estilhaço, 2326'), h('b', null, 'Tene', h('i', null, 'b'), 'ra'), h('span', null, 'Rebele-se no fim do mundo: ficha, tabuleiro 3D, mapa e trilha próprios.')),
        sys.id === 'assim' && h('div', 'as-prev', h('small', null, 'A natureza tomou de volta'), h('b', null, 'Assimilação'), h('span', null, st.el ? TEMAS[st.el].d : 'Sobreviva, mude e tente continuar sendo você.')),
        TEMAS && sys.id !== 'assim' && (st.el || sys.id === 'op') ? h('div', 'op-prev', h('small', null, 'Visual da mesa'), h('b', null, st.el ? TEMAS[st.el].n : 'Ordem Paranormal'), h('span', null, st.el ? TEMAS[st.el].d : 'Papel, tinta e sangue: assim ficam a ficha, o grimório e a mesa desta campanha.')) : null,
        !mayEdit ? note('Quem criou a campanha não liberou para você mudar o nome, a descrição e quem joga.') : null,
        !cp && !sys.app && h('button', { type: 'button', class: 'rt-misopt', onclick: () => { m.close(); T.missoesDialog(st.sys); } }, ic('bookmark'), h('span', null, h('b', null, 'Usar uma missão pronta'), h('small', null, 'Cenas, mapas, fichas, pistas e músicas já no lugar: é só entrar e mestrar.')), ic('chevron-right')),
        field('Nome da campanha', h('input', { class: 'rt-in', value: st.name, maxLength: 60, disabled: !mayEdit, placeholder: 'Ex.: A Queda de Valdoria', oninput: (e) => (st.name = e.target.value) })),
        field('Sistema de RPG', cp
          ? h('div', null, h('b', null, systemTitle(sys)), h('small', 'muted', '  (não dá para trocar o sistema depois de criada)'))
          : h('select', { class: 'rt-sel', onchange: (e) => { st.sys = e.target.value; draw(); } }, systemList().map((x) => h('option', { value: x.id, selected: x.id === st.sys }, systemTitle(x))))),
        h('p', 'muted', sys.desc),
        TEMAS ? h('div', 'rt-f', h('span', null, 'Tema da campanha'),
          temaCards(sys.id, st.el, !mayEdit, (id) => { st.el = id; draw(); }),
          note('Muda o fundo, as cores, o símbolo e a letra dos títulos para todos da campanha. Dá para trocar quando quiser.')) : null,
        field('Sobre o mundo (opcional)', h('textarea', { class: 'rt-in', rows: 3, maxLength: 400, disabled: !mayEdit, value: st.desc, placeholder: 'Uma ou duas linhas sobre a história e o tom da campanha', oninput: (e) => (st.desc = e.target.value) })),
        h('div', 'rt-f', h('span', null, 'Quem joga'),
          h('label', 'rt-check', h('input', { type: 'radio', name: 'cpwho', disabled: !mayEdit, checked: st.all, onchange: () => { st.all = true; draw(); } }), 'Todos do servidor'),
          h('label', 'rt-check', h('input', { type: 'radio', name: 'cpwho', disabled: !mayEdit, checked: !st.all, onchange: () => { st.all = false; draw(); } }), 'Só estas pessoas'),
          !st.all && (users.length
            ? h('div', 'rt-chips', users.map((u) => h('label', { class: 'rt-chip' + (st.pl.has(u.id) ? ' on' : '') }, h('input', { type: 'checkbox', disabled: !mayEdit, checked: st.pl.has(u.id), onchange: (e) => { e.target.checked ? st.pl.add(u.id) : st.pl.delete(u.id); draw(); } }), u.name)))
            : h('div', 'muted', 'Ninguém além de você apareceu neste servidor ainda.')),
          !st.all && note('Quem não está na lista não vê esta campanha. Outras pessoas podem ser incluídas depois.')),
        mayInvite && h('div', 'rt-f', h('span', null, 'Co-mestres desta campanha'),
          cos.length
            ? h('div', 'rt-chips', cos.map((u) => h('label', { class: 'rt-chip' + (st.co.has(u.id) ? ' on' : '') }, h('input', { type: 'checkbox', checked: st.co.has(u.id), onchange: (e) => { e.target.checked ? st.co.add(u.id) : st.co.delete(u.id); draw(); } }), u.name)))
            : h('div', 'muted', api.isGm() ? 'Você ainda não declarou nenhum co-mestre (botão "Co-mestres" na lista de campanhas).' : 'Nenhum outro co-mestre foi declarado neste servidor.'),
          note('Quem estiver marcado pode mestrar esta campanha com você: mapa, cenas, fichas, diário, combate, pedir testes e aprovar criações.'),
          mayPerm && st.co.size > 0 && h('div', 'rt-coperm',
            h('b', null, 'O que só o Mestre faz e você libera para eles'),
            T.CO_PERMS.filter(([k]) => k !== 'hb' || api.isGm()).map(([k, l, sub]) => h('label', 'rt-check rt-coperm-i', h('input', { type: 'checkbox', checked: permOn(k), onchange: (e) => { st.perm[k] = e.target.checked; } }), h('span', null, h('b', null, l), h('small', 'muted', sub)))),
            api.isGm() && note('"Mudar o homebrew" vale para o grupo inteiro, não só para esta campanha. Declarar quem é co-mestre do servidor continua só com você.'))),
        btn('rt-btn primary', 'check', cp ? 'Salvar' : 'Criar campanha', () => {
          const name = st.name.trim().slice(0, 60);
          if (!name) return api.toast('Dê um nome à campanha');
          const pl = st.all ? [] : [...st.pl].slice(0, 60);
          if (!st.all && !pl.length) return api.toast('Escolha quem joga, ou marque "Todos do servidor"');
          const id = cp?.id || 'rpgm:' + R.rid(10);
          const base = cp || { gm: api.isGm() ? undefined : me.id }; // o co-mestre que cria fica registrado como o Mestre dela
          const keep = mayEdit ? { name, desc: st.desc.trim().slice(0, 400), pl, el: st.el } : { name: cp.name, desc: cp.desc || '', pl: cp.pl || [] };
          api.put(T.cpRec({ ...base, id, ts: cp?.ts || Date.now() }, { ...keep, sys: st.sys, co: mayInvite ? [...st.co] : cp.co, perm: mayPerm ? st.perm : cp?.perm }));
          m.close();
          api.toast(cp ? 'Campanha salva' : `Campanha "${name}" criada`);
          T.renderTab();
        }),
      ].filter(Boolean));
    };
    draw();
  };
  async function deleteCampaign(c) {
    const n = ['rpgc', 'rpgk', 'rpgn', 'rpgd', 'rpgr', 'rpgh', 'rpgt'].reduce((s, k) => s + inCp(k, c.id).length, 0);
    if (!(await window.askConfirm(`Apagar a campanha "${c.name}"?\n\nSomem para todos: ${n} registro(s) entre fichas, tokens, cenas, diário e rolagens. Não dá para desfazer: exporte antes se quiser guardar.`, { ok: 'Apagar tudo', danger: true }))) return;
    for (const k of ['rpgc', 'rpgk', 'rpgn', 'rpgd', 'rpgr', 'rpgh', 'rpgt']) for (const r of inCp(k, c.id)) api.put({ k, id: r.id, del: true });
    if (api.get(stateIdOf(c.id))) api.put({ k: 'rpgs', id: stateIdOf(c.id), del: true });
    if (!c.synthetic) api.put({ k: 'rpgm', id: c.id, del: true });
    if (api.cp() === c.id) api.setCp('');
    api.toast(`Campanha "${c.name}" apagada`);
    T.renderTab();
  }

  // ------------------------------------------------------------ cenas
  // leva um personagem (token) para a cena "dest": se o personagem já está lá, só tira o duplicado
  const moveTok = (t, dest) => {
    const m = (dest === 'main' ? T.state().map : api.get(dest)?.map) || {};
    const cols = m.cols || 30, rows = m.rows || 20;
    if (T.recs('rpgk').some((x) => (x.sc || 'main') === dest && x.cid === t.cid)) return api.put({ k: 'rpgk', id: t.id, cp: t.cp, sc: t.sc, uid: t.uid, del: true });
    const sz = t.sz || 1;
    const spot = T.findFree(R.clamp(t.x, 0, cols - sz), R.clamp(t.y, 0, rows - sz), sz, t.id, dest) || { x: 0, y: 0 };
    api.put({ ...t, sc: dest, ...spot });
  };
  // o jogador não pode ficar com o personagem numa cena que ele não vê: vai para a primeira que ele vê
  T.fixTokens = (uid) => {
    const vis = T.visibleScenes(uid);
    const go = vis.filter((id) => !T.sceneFree(id)); // cena "sem token" mostra o mapa, mas não puxa ninguém para dentro
    if (!go.length) return;
    const a = T.activeId();
    const dest = go.includes(a) ? a : go[0];
    for (const t of T.recs('rpgk').filter((x) => x.uid === uid && x.cid && !vis.includes(x.sc || 'main'))) moveTok(t, dest);
  };
  // abrir ou fechar uma cena para os jogadores
  T.openScene = (id, on) => {
    if (!gm()) return;
    if (id === 'main') T.putState({ mopen: !!on });
    else { const sc = api.get(id); if (!sc) return; api.put({ ...sc, open: !!on }); }
    setTimeout(() => { for (const p of T.playerList()) T.fixTokens(p.uid); T.refreshScene?.(); T.renderTab?.(); }, 80);
  };
  // deixar (ou não) que vejam a cena sem o token estar nela
  T.setFree = (id, on) => {
    if (!gm()) return;
    if (id === 'main') T.putState({ mfree: !!on });
    else { const sc = api.get(id); if (!sc) return; api.put({ ...sc, free: !!on }); }
    setTimeout(() => { for (const p of T.playerList()) T.fixTokens(p.uid); T.refreshScene?.(); T.renderTab?.(); }, 80);
  };
  // "Só mostrar": abre a cena sem mexer nos tokens e leva a tela de quem pode vê-la até ela
  T.showScene = (id) => {
    if (!gm()) return;
    const to = T.sceneTo(id)[0] === '-' ? [] : T.sceneTo(id);
    if (id === 'main') T.putState({ mopen: true, mfree: true, mto: to });
    else { const sc = api.get(id); if (!sc) return; api.put({ ...sc, open: true, free: true, to }); }
    api.send?.({ t: 'goto', tab: 'mesa', sc: id });
    api.toast('Os jogadores estão vendo: ' + T.sceneNameOf(id));
    setTimeout(() => { T.refreshScene?.(); T.renderTab?.(); }, 80);
  };
  // abre ou fecha e escolhe quem vê (uids; todos os jogadores marcados = todos, inclusive quem entrar depois)
  T.setScene = (id, { open, uids, free = T.sceneFree(id) }) => {
    if (!gm()) return;
    const pl = T.playerList().map((p) => p.uid);
    const all = pl.every((u) => uids.includes(u));
    const to = all ? [] : uids.length ? uids.filter((u) => pl.includes(u)) : ['-'];
    const before = new Set(T.isOpen(id) ? (T.sceneTo(id).length ? T.sceneTo(id) : pl) : []);
    if (id === 'main') T.putState({ mopen: !!open, mto: to, mfree: !!free });
    else { const sc = api.get(id); if (!sc) return; api.put({ ...sc, open: !!open, to, free: !!free }); }
    setTimeout(() => {
      // quem foi posto de propósito nesta cena (e antes não via) leva o personagem junto
      if (open && !all && !free && S.bring !== false) for (const u of uids) if (!before.has(u)) for (const t of T.recs('rpgk').filter((x) => x.uid === u && x.cid && (x.sc || 'main') !== id)) moveTok(t, id);
      for (const p of T.playerList()) T.fixTokens(p.uid);
      T.refreshScene?.();
      T.renderTab?.();
    }, 80);
  };
  // "Só esta": abre a cena para todos, fecha as outras e leva os personagens para ela
  T.switchScene = (id) => {
    if (!gm()) return;
    const target = id === 'main' ? null : api.get(id);
    if (id !== 'main' && !(target && target.k === 'rpgn' && T.cpOf(target) === S.cp)) return;
    const from = T.activeId();
    if (id === from && T.isOpen(id) && !T.sceneTo(id).length && !T.scenes().some((x) => x.id !== id && T.isOpen(x.id)) && (id === 'main' || !T.isOpen('main'))) {
      if (S.gmSc) { S.gmSc = ''; T.refreshScene?.(); }
      return;
    }
    if (T.state().combat?.on && id !== from) {
      api.toast('Encerre o combate antes de trocar de cena');
      return T.renderTab();
    }
    if (S.bring !== false) for (const t of T.recs('rpgk').filter((x) => x.cid && (x.sc || 'main') !== id)) moveTok(t, id);
    // as outras fecham
    for (const sc of T.scenes()) if (sc.id !== id && (T.isOpen(sc.id) || sc.open != null)) api.put({ ...sc, open: false });
    if (target) api.put({ ...target, open: true, to: [] });
    S.gmSc = '';
    T.putState({ sc: id, mopen: id === 'main', mto: id === 'main' ? [] : T.state().mto || [], sees: {} });
    T.refreshScene?.();
    api.toast('Só esta cena está aberta: ' + (target?.name || T.state().sceneName || 'Cena inicial'));
  };
  // jogadores da campanha (um por usuário, com o nome do personagem)
  T.playerList = () => {
    if (T.sys?.app) return T.tenebraJogadores();
    const seen = new Map();
    for (const c of T.chars()) if (c.uid && !T.isGmUid(c.uid) && !seen.has(c.uid)) seen.set(c.uid, `${c.d.name || 'Agente'} · ${T.userName(c.uid)}`);
    return [...seen].map(([uid, label]) => ({ uid, label }));
  };
  T.viewersDialog = (id) => {
    const name = T.sceneNameOf(id);
    const pl = T.playerList();
    const cur = T.sceneTo(id);
    const pick = new Set(pl.filter((p) => !cur.length || cur.includes(p.uid)).map((p) => p.uid));
    let open = T.isOpen(id), free = T.sceneFree(id);
    const box = h('div', 'rt-wiz rt-viewers',
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: open, onchange: (e) => (open = e.target.checked) }), h('b', null, 'Cena aberta'), h('small', 'muted', ' (fechada, ninguém além de você a vê)')),
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: free, onchange: (e) => (free = e.target.checked) }), h('b', null, 'Veem mesmo sem o token aqui'), h('small', 'muted', ' (os tokens ficam onde estão)')),
      note('Marque quais jogadores veem esta cena. Dá para deixar várias cenas abertas ao mesmo tempo, cada uma para um grupo. Quem foi posto nesta cena agora leva o personagem junto.'),
      pl.length ? h('div', 'rt-viewlist', pl.map((p) => h('label', 'rt-check', h('input', { type: 'checkbox', checked: pick.has(p.uid), onchange: (e) => (e.target.checked ? pick.add(p.uid) : pick.delete(p.uid)) }), h('span', null, p.label)))) : h('div', 'muted', 'Ainda não há jogadores com personagem nesta campanha.'),
      h('div', 'rt-row', btn('rt-btn primary', 'check', 'Salvar', () => { T.setScene(id, { open, free, uids: [...pick] }); m.close(); }), btn('rt-btn ghost', 'x', 'Cancelar', () => m.close())));
    const m = T.modal(`Quem vê: ${name}`, box);
  };
  async function deleteScene(sc) {
    if (!(await window.askConfirm(`Apagar a cena "${sc.name}"?\n\nOs monstros e tokens dela também somem.`, { ok: 'Apagar', danger: true }))) return;
    if (S.gmSc === sc.id) S.gmSc = '';
    if (T.activeId() === sc.id) T.putState({ sc: 'main', mopen: true, sees: {} });
    for (const t of T.recs('rpgk')) if (t.sc === sc.id) api.put({ k: 'rpgk', id: t.id, del: true });
    api.put({ k: 'rpgn', id: sc.id, del: true });
    T.renderTab();
  }
  // ------------------------------------------------------------ ordem da iniciativa (Mestre)
  T.orderDialog = () => {
    if (!gm() || !T.state().combat?.on) return;
    const m = T.modal('Ordem da iniciativa', h('div', 'rt-wiz'));
    const box = m.el.querySelector('.rt-wiz');
    const load = () => {
      const c = T.state().combat;
      const ord = c.order.filter((o) => api.get(o.t));
      return { c, ord, cur: ord[c.turn]?.t };
    };
    const save = (ord, curTok, extra = {}) => {
      const c = T.state().combat;
      const turn = Math.max(0, ord.findIndex((o) => o.t === curTok));
      T.putState({ combat: { ...c, ...extra, order: ord, turn } });
      draw();
    };
    const nameOf = (id) => T.info(api.get(id))?.name || 'Criatura';
    const draw = () => {
      const { ord, cur } = load();
      const inOrd = new Set(ord.map((o) => o.t));
      const addable = T.tokRaw().map((t) => T.info(t)).filter((i) => i && !inOrd.has(i.id));
      let addSel, addIni;
      box.replaceChildren(
        h('p', 'muted', 'A vez passa de cima para baixo. Os jogadores só movem o personagem na vez dele; você pode mover qualquer um. Use as setas para mudar a ordem, clique no nome para dar a vez a alguém.'),
        ord.length ? h('div', 'rt-ordlist', ord.map((o, i) => h('div', 'rt-ordrow' + (o.t === cur ? ' cur' : ''),
          h('button', { class: 'rt-ordname', title: 'Dar a vez a este', onclick: () => save(ord, o.t) }, o.t === cur && ic('play'), h('b', null, nameOf(o.t))),
          h('input', { class: 'rt-in sm', type: 'number', title: 'Iniciativa', value: o.i, onchange: (e) => { o.i = R.clamp(R.int(e.target.value, o.i), -99, 99); save(ord, cur); } }),
          btn('rt-chip', null, '↑', () => { if (i > 0) { [ord[i - 1], ord[i]] = [ord[i], ord[i - 1]]; save(ord, cur); } }, 'Subir'),
          btn('rt-chip', null, '↓', () => { if (i < ord.length - 1) { [ord[i + 1], ord[i]] = [ord[i], ord[i + 1]]; save(ord, cur); } }, 'Descer'),
          btn('rt-chip danger', 'x', null, () => { const rest = ord.filter((x) => x !== o); save(rest, o.t === cur ? rest[Math.min(i, rest.length - 1)]?.t : cur); }, 'Tirar da ordem')))) : h('div', 'rt-empty', 'Ninguém na ordem.'),
        addable.length ? h('div', 'rt-row',
          (addSel = h('select', { class: 'rt-sel' }, addable.map((i) => h('option', { value: i.id }, i.name)))),
          (addIni = h('input', { class: 'rt-in sm', type: 'number', value: 10, title: 'Iniciativa' })),
          btn('rt-btn primary', 'plus', 'Incluir na ordem', () => {
            const id = addSel.value;
            if (!id) return;
            const ini = R.clamp(R.int(addIni.value, 10), -99, 99);
            const at = ord.findIndex((o) => o.i < ini);
            ord.splice(at < 0 ? ord.length : at, 0, { t: id, i: ini });
            save(ord, cur || id);
          })) : note('Todos os personagens e criaturas do mapa já estão na ordem.'),
        btn('rt-btn ghost', 'check', 'Fechar', () => m.close()));
    };
    draw();
  };

  // ------------------------------------------------------------ imagem do personagem
  // O mesmo ajuste (zoom e ponto de foco) vale para o retrato da ficha, a lista do Mestre e o token no mapa.
  const MAX_CHAR_IMG = 3 * 1024 * 1024;
  T.adjOf = (d) => ({ iz: R.clamp(R.int(d?.iz, 100), 100, 300), ix: R.clamp(R.int(d?.ix, 50), 0, 100), iy: R.clamp(R.int(d?.iy, 50), 0, 100) });
  T.applyAdj = (img, adj) => {
    img.style.objectPosition = `${adj.ix}% ${adj.iy}%`;
    img.style.transformOrigin = `${adj.ix}% ${adj.iy}%`;
    img.style.transform = adj.iz > 100 ? `scale(${adj.iz / 100})` : '';
  };
  // retrato de um personagem (c = registro rpgc); sem imagem mostra a inicial do nome
  T.portrait = (c, cls = '') => {
    const d = c.d || {};
    const box = h('div', 'rt-por ' + cls);
    if (!d.img) {
      box.classList.add('empty');
      box.append(h('span', null, (d.name || '?').trim().slice(0, 1).toUpperCase() || '?'));
      return box;
    }
    const img = h('img', { alt: d.name || '', draggable: false });
    T.applyAdj(img, T.adjOf(d));
    box.append(img);
    api.fileUrl(d.img, c.uid).then((u) => u && (img.src = u));
    return box;
  };
  // janela de prévia e ajuste. onSave recebe { file, remove, iz, ix, iy }; nada vai para o grupo antes de salvar
  T.imageEditor = ({ title, src, adj, canRemove, onSave }) => {
    const st = { ...T.adjOf(adj), file: null, remove: false };
    const imgs = [h('img', { alt: '', draggable: false }), h('img', { alt: '', draggable: false })];
    const round = h('div', 'rt-por big round', imgs[0]);
    const square = h('div', 'rt-por big', imgs[1]);
    const empty = h('div', { class: 'rt-empty', hidden: true }, 'Sem imagem. Escolha uma para ver a prévia.');
    let hasImg = false;
    const paint = () => {
      for (const i of imgs) T.applyAdj(i, st);
      round.hidden = square.hidden = !hasImg;
      empty.hidden = hasImg;
    };
    const setSrc = (u) => {
      hasImg = !!u;
      for (const i of imgs) u ? (i.src = u) : i.removeAttribute('src');
      paint();
    };
    Promise.resolve(src).then((u) => setSrc(u || ''));
    const slider = (key, label, min, max) => h('label', 'rt-f', h('span', null, label), h('input', { type: 'range', min, max, value: st[key], oninput: (e) => { st[key] = R.int(e.target.value, st[key]); paint(); } }));
    const sliders = [slider('iz', 'Zoom', 100, 300), slider('ix', 'Posição na horizontal', 0, 100), slider('iy', 'Posição na vertical', 0, 100)];
    const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true });
    file.onchange = () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      if (!/^image\/(png|jpe?g|webp|gif)$/i.test(f.type)) return api.toast('Use uma imagem PNG, JPG, WEBP ou GIF');
      if (f.size > MAX_CHAR_IMG) return api.toast('A imagem passa de 3 MB');
      const rd = new FileReader();
      rd.onload = () => {
        st.file = f;
        st.remove = false;
        Object.assign(st, { iz: 100, ix: 50, iy: 50 });
        sliders.forEach((l, i) => (l.querySelector('input').value = [100, 50, 50][i]));
        setSrc(rd.result);
      };
      rd.readAsDataURL(f);
    };
    let busy = false;
    const save = btn('rt-btn primary', 'check', 'Salvar', async () => {
      if (busy) return;
      if (!hasImg && !st.remove) return m.close();
      busy = true;
      save.disabled = true;
      try {
        await onSave({ file: st.file, remove: st.remove, iz: st.iz, ix: st.ix, iy: st.iy });
        m.close();
      } catch {
        busy = false;
        save.disabled = false;
        api.toast('Não consegui salvar a imagem');
      }
    });
    const m = T.modal(title, h('div', 'rt-wiz',
      h('div', 'rt-pv-row', h('div', 'rt-pv-col', round, h('small', 'muted', 'No mapa')), h('div', 'rt-pv-col', square, h('small', 'muted', 'Na ficha')), empty),
      sliders,
      h('div', 'rt-row', file, btn('rt-btn ghost', 'image', 'Escolher imagem', () => file.click()),
        btn('rt-btn ghost', 'refresh-ccw', 'Centralizar', () => { Object.assign(st, { iz: 100, ix: 50, iy: 50 }); sliders.forEach((l, i) => (l.querySelector('input').value = [100, 50, 50][i])); paint(); }),
        canRemove && btn('rt-btn ghost danger', 'x', 'Tirar imagem', () => { st.remove = true; st.file = null; setSrc(''); })),
      note('Arraste os controles até o rosto ficar bom nas duas formas. Só os outros jogadores veem depois que você salvar.'),
      h('div', 'rt-row', save, btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()))));
    return m;
  };
  T.charImageDialog = (c) => {
    if (!c || c.uid !== me.id) return; // o arquivo fica com quem enviou: só o dono da ficha troca a imagem
    T.imageEditor({
      title: 'Imagem de ' + (c.d.name || 'personagem'),
      src: c.d.img ? api.fileUrl(c.d.img, c.uid) : null,
      adj: c.d,
      canRemove: !!c.d.img,
      onSave: async (r) => {
        const cur = T.charById(c.id) || c;
        const d = { ...cur.d };
        if (r.remove) {
          delete d.img;
          delete d.iz; delete d.ix; delete d.iy;
        } else {
          if (r.file) d.img = await api.addFile(r.file);
          Object.assign(d, { iz: r.iz, ix: r.ix, iy: r.iy });
        }
        T.putChar(cur, d);
        api.toast('Imagem do personagem salva');
        T.renderTab();
      },
    });
  };

  // escolher a imagem do mapa: o Mestre vê uma prévia (com a grade) e só depois a imagem vai para o grupo
  T.pickMapImage = () => {
    if (!gm()) return;
    const f = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif' });
    f.onchange = () => f.files[0] && T.mapPreview(f.files[0]);
    f.click();
  };
  T.mapPreview = (file) => {
    if (!gm()) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) return api.toast('Use uma imagem PNG, JPG, WEBP ou GIF');
    if (file.size > MAX_IMG) return api.toast('A imagem passa de 8 MB');
    // a imagem vai para a cena escolhida no topo da prévia (não só para a que o Mestre está vendo)
    const mapOf = (id) => (id === 'main' ? T.state().map : api.get(id)?.map) || {};
    let target = T.scId();
    const cur = mapOf(target);
    const st = { cols: R.clamp(R.int(cur.cols, 30), 5, 80), rows: R.clamp(R.int(cur.rows, 20), 5, 80), grid: !cur.nogrid };
    const putMapOf = (id, patch) => {
      if (id === 'main') return T.putState({ map: { ...(T.state().map || {}), ...patch } });
      const sc = api.get(id);
      if (sc) api.put({ ...sc, map: { ...(sc.map || {}), ...patch } });
    };
    const pickScene = h('select', { class: 'rt-sel', title: 'Em qual cena a imagem vai ficar', onchange: (e) => {
      target = e.target.value;
      const m = mapOf(target);
      st.cols = R.clamp(R.int(m.cols, 30), 5, 80); st.rows = R.clamp(R.int(m.rows, 20), 5, 80); st.grid = !m.nogrid;
      paint();
    } }, ['main', ...T.scenes().map((x) => x.id)].map((id) => h('option', { value: id, selected: id === target }, T.sceneLabel(id))));
    const img = h('img', { class: 'rt-pv-img', draggable: false, alt: 'Prévia do mapa' });
    const grid = h('div', 'rt-pv-grid');
    const stage = h('div', 'rt-pv-stage', img, grid);
    const info = h('small', 'muted');
    const paint = () => {
      stage.style.aspectRatio = `${st.cols} / ${st.rows}`;
      stage.style.width = `min(100%, ${(52 * st.cols / st.rows).toFixed(1)}vh)`;
      grid.style.backgroundSize = `${100 / st.cols}% ${100 / st.rows}%`;
      grid.hidden = !st.grid;
      info.textContent = `${st.cols} × ${st.rows} quadrados · ${st.cols * 1.5} m × ${st.rows * 1.5} m` + (img.naturalWidth ? ` · imagem ${img.naturalWidth}×${img.naturalHeight}` : '');
    };
    const rd = new FileReader();
    rd.onload = () => { img.onload = paint; img.src = rd.result; };
    rd.readAsDataURL(file);
    const num = (key, label) => h('label', 'rt-f inline', h('span', null, label), h('input', { class: 'rt-in sm', type: 'number', min: 5, max: 80, value: st[key], oninput: (e) => { st[key] = R.clamp(R.int(e.target.value, st[key]), 5, 80); paint(); } }));
    let busy = false;
    const go = btn('rt-btn primary', 'check', 'Mostrar para os jogadores', () => {
      if (busy) return;
      busy = true;
      go.disabled = true;
      api.addFile(file).then((id) => {
        putMapOf(target, { img: id, cols: st.cols, rows: st.rows, nogrid: !st.grid });
        api.toast('Mapa trocado: ' + (target === 'main' ? (T.state().sceneName || 'Cena inicial') : (api.get(target)?.name || 'cena')));
        m.close();
        T.renderTab();
      }, () => { busy = false; go.disabled = false; api.toast('Não consegui enviar a imagem'); });
    });
    const m = T.modal('Prévia do mapa', h('div', 'rt-wiz',
      h('label', 'rt-f', h('span', null, 'Cena que recebe a imagem'), pickScene),
      stage,
      h('div', 'rt-row', num('cols', 'Colunas'), num('rows', 'Linhas'),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: st.grid, onchange: (e) => { st.grid = e.target.checked; paint(); } }), 'Mostrar a grade')),
      info,
      note('Os jogadores ainda não veem esta imagem. Confira como ficou, ajuste a grade e só então mostre. Cada quadrado vale 1,5 m.'),
      h('div', 'rt-row', go, btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()))), { wide: false });
    paint();
  };
  T.sceneSection = () => {
    const cur = T.activeId();
    const st = T.state();
    const map = T.map();
    const scenes = T.scenes();
    let newName = '';
    const rename = (cur0, apply) => {
      const input = h('input', { class: 'rt-in', value: cur0, maxLength: 60 });
      const go = () => {
        const v = input.value.trim().slice(0, 60);
        if (!v) return;
        apply(v);
        mm.close();
        T.renderTab();
      };
      const mm = T.modal('Renomear cena', h('div', 'rt-wiz', input, btn('rt-btn primary', 'check', 'Salvar', go)));
      input.onkeydown = (e) => { if (e.key === 'Enter') go(); };
      input.focus();
    };
    const row = (id, name, onRename, onDelete) => {
      const open = T.isOpen(id);
      return h('div', 'rt-scrow' + (open ? ' on' : ''),
        h('b', null, name), h('span', 'rt-tag' + (open ? ' ok' : ''), open ? 'aberta' : 'fechada'), id === T.scId() && h('span', 'rt-tag', 'você vê'),
        open ? h('span', 'muted', 'vê: ' + T.viewersText(id)) : null,
        h('span', 'grow'),
        btn('rt-chip', open ? 'eye-off' : 'eye', open ? 'Fechar' : 'Abrir', () => T.openScene(id, !open), open ? 'Fechar a cena: os jogadores deixam de vê-la' : 'Abrir a cena para os jogadores que podem vê-la'),
        btn('rt-chip', 'users', 'Quem vê', () => T.viewersDialog(id), 'Abrir ou fechar e escolher quais jogadores veem esta cena'),
        id !== T.scId() && btn('rt-chip', 'eye', 'Ver', () => { T.viewScene(id); T.renderTab(); }, 'Olhar e editar esta cena sem mudar o que os jogadores veem'),
        btn('rt-chip', 'screen-share', 'Só mostrar', () => T.showScene(id), 'Abre a cena e leva a tela dos jogadores até ela, sem mexer nos tokens'),
        btn('rt-chip' + (T.sceneFree(id) ? ' on' : ''), T.sceneFree(id) ? 'check' : 'user-minus', 'Ver sem token', () => T.setFree(id, !T.sceneFree(id)), T.sceneFree(id) ? 'Ligado: os jogadores veem esta cena mesmo sem o token deles aqui. Clique para desligar' : 'Deixar os jogadores verem esta cena mesmo sem o token deles aqui'),
        btn('rt-chip', 'play', 'Só esta', () => T.switchScene(id), 'Abrir só esta cena para todos, fechar as outras e levar os personagens para cá'),
        btn('rt-chip', 'pencil', null, onRename, 'Renomear'),
        onDelete && btn('rt-chip danger', 'x', null, onDelete, 'Apagar a cena'));
    };
    const create = (view) => {
      const name = newName.trim().slice(0, 60) || `Cena ${scenes.length + 2}`;
      const id = 'rpgn:' + R.rid(10);
      api.put({ k: 'rpgn', id, cp: S.cp, name, ord: (scenes.at(-1)?.ord || 0) + 1, map: { cols: 30, rows: 20 }, fog: {}, open: false, to: [] });
      if (view) setTimeout(() => { T.viewScene(id); T.renderTab(); }, 60);
      else T.renderTab();
    };
    return h('section', 'rt-sec', h('h3', null, 'Cenas e mapa'),
      h('div', 'rt-sclist',
        row('main', st.sceneName || 'Cena inicial', () => rename(st.sceneName || 'Cena inicial', (v) => T.putState({ sceneName: v }))),
        scenes.map((sc) => row(sc.id, sc.name, () => rename(sc.name, (v) => api.put({ ...sc, name: v })), () => deleteScene(sc)))),
      h('div', 'rt-row',
        h('input', { class: 'rt-in grow', placeholder: 'Nova cena (ex.: Taverna, Masmorra)', maxLength: 60, oninput: (e) => (newName = e.target.value), onkeydown: (e) => e.key === 'Enter' && create(true) }),
        btn('rt-btn primary', 'plus', 'Criar e ver', () => create(true)), btn('rt-btn ghost', 'plus', 'Só criar', () => create(false))),
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: S.bring !== false, onchange: (e) => (S.bring = e.target.checked) }), 'Ao usar "Só esta" ou pôr jogadores numa cena, levar os personagens junto'),
      note('Várias cenas podem ficar abertas ao mesmo tempo. Em "Quem vê" você escolhe os jogadores de cada uma (por exemplo, quando o grupo se divide); quem vê mais de uma troca entre elas no seletor da mesa. Cena fechada só você vê. "Só mostrar" exibe a cena sem levar os tokens; com "Ver sem token" ligado, quem não tem personagem na cena vê o que os personagens de lá enxergam, ou o mapa todo se não houver ninguém nela. "Ver" muda o que você olha e edita, sem mudar nada para os jogadores.'),
      h('h4', null, 'Mapa da cena que você está vendo'),
      h('div', 'rt-row', btn('rt-btn primary', 'image', map.img ? 'Trocar imagem do mapa' : 'Escolher imagem do mapa', () => T.pickMapImage()), map.img && btn('rt-btn ghost', 'x', 'Tirar imagem', () => { T.putMap({ img: '' }); T.renderTab(); })),
      h('div', 'rt-row',
        h('label', 'rt-f inline', h('span', null, 'Colunas'), h('input', { class: 'rt-in sm', type: 'number', min: 5, max: 80, value: map.cols || 30, onchange: (e) => T.putMap({ cols: R.clamp(R.int(e.target.value, 30), 5, 80) }) })),
        h('label', 'rt-f inline', h('span', null, 'Linhas'), h('input', { class: 'rt-in sm', type: 'number', min: 5, max: 80, value: map.rows || 20, onchange: (e) => T.putMap({ rows: R.clamp(R.int(e.target.value, 20), 5, 80) }) })),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: !map.nogrid, onchange: (e) => T.putMap({ nogrid: !e.target.checked }) }), 'Mostrar a grade')),
      note('Cada quadrado vale 1,5 m. A imagem é esticada para caber na grade: ajuste colunas e linhas até os quadrados baterem com o desenho.'),
      h('div', 'rt-row',
        btn('rt-btn ghost', 'users', 'Colocar todos os personagens no mapa', () => { for (const c of T.chars()) if (c.d.on || T.chars().filter((x) => x.uid === c.uid).length === 1) T.placeChar(c); api.toast('Personagens no mapa'); }),
        btn('rt-btn ghost danger', 'x', 'Tirar todos os monstros', async () => { if (await window.askConfirm('Tirar todas as criaturas desta cena?', { ok: 'Tirar todas', danger: true })) for (const t of T.tokRaw()) if (t.npc) api.put({ k: 'rpgk', id: t.id, del: true }); })));
  };

  // ------------------------------------------------------------ névoa de guerra
  T.fogControls = (compact) => {
    const f = T.fogRaw();
    const fc = T.fogCtx();
    const set = (patch) => T.putFog({ ...T.fogRaw(), ...patch });
    const all = (v) => new Uint8Array(fc.cols * fc.rows).fill(v);
    const seg = (items, cur, pick) => h('div', 'rt-seg', items.map(([v, l]) => h('button', { class: cur === v ? 'on' : '', onclick: () => pick(v) }, l)));
    return h('div', 'rt-fogctl',
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!f.on, onchange: (e) => { if (compact) S.tool = e.target.checked ? 'fog' : S.tool === 'fog' ? '' : S.tool; set({ on: e.target.checked }); if (compact) T.renderFogPanel(); } }), 'Névoa ligada nesta cena'),
      f.on && h('div', 'rt-fld', h('label', null, 'Onde fica a névoa'), seg([['all', 'Mapa todo'], ['paint', 'Só onde eu pintar']], fc.area, (v) => { set({ area: v }); if (compact) { S.tool = 'fog'; if (v === 'paint') S.fogMode = 'cover'; } })),
      f.on && h('div', 'rt-row', h('label', null, 'Visão dos personagens (quadrados)'), T.stepper(fc.radius, (v) => set({ vis: R.clamp(v, 0, 12) }), '0 = só enxergam o que você revelar')),
      f.on && h('label', 'rt-check', h('input', { type: 'checkbox', checked: !fc.sh, onchange: (e) => T.setFogShared(!e.target.checked) }), 'Visão individual: cada jogador vê só o que o personagem dele enxerga'),
      f.on && fc.sh && note('Desligada: a visão dos personagens é somada, e todos veem o que qualquer um do grupo enxerga.'),
      f.on && h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!f.mem, onchange: (e) => set({ mem: e.target.checked }) }), 'Lembrar o que já foi visto (fica escurecido)'),
      f.on && compact && h('div', 'rt-fld', h('label', null, 'Pincel'), seg([['fog', 'Pintar a névoa'], ['', 'Só mover o mapa']], S.tool === 'fog' ? 'fog' : '', (v) => T.setEnvTool(v))),
      f.on && compact && S.tool === 'fog' && h('div', 'rt-row', seg([['reveal', 'Revelar'], ['cover', 'Cobrir']], S.fogMode, (v) => { S.fogMode = v; T.renderFogPanel(); }), seg([[1, '1'], [3, '3'], [5, '5']], S.fogBrush, (v) => { S.fogBrush = v; T.renderFogPanel(); })),
      f.on && compact && S.tool === 'fog' && note('Arraste no mapa para escolher onde a névoa fica: Cobrir põe névoa, Revelar tira. O pincel é em quadrados.'),
      f.on && compact && S.tool === 'fog' && fc.area === 'paint' && note('A névoa só existe onde você pintar com "Cobrir"; "Revelar" apaga o que pintou.'),
      f.on && h('div', 'rt-row',
        btn('rt-chip', 'eye', fc.area === 'paint' ? 'Limpar toda a névoa' : 'Revelar tudo', () => (fc.area === 'paint' ? T.putMasks(fc.b, fc.m, all(0)) : T.putMasks(all(1), fc.m))),
        btn('rt-chip', 'eye-off', fc.area === 'paint' ? 'Cobrir o mapa todo' : 'Cobrir tudo', () => (fc.area === 'paint' ? T.putMasks(fc.b, all(0), all(1), {}) : T.putMasks(all(0), all(0), null, {}))),
        f.mem && btn('rt-chip', 'refresh', 'Esquecer o visto', () => T.putMasks(fc.b, all(0), null, {}))));
  };
  // ------------------------------------------------------------ escuridão e luz
  T.darkControls = (compact) => {
    const raw = T.darkRaw();
    const dc = T.darkCtx();
    const set = (patch) => T.putDark({ ...T.darkRaw(), ...patch });
    const all = (v) => new Uint8Array(dc.cols * dc.rows).fill(v);
    const seg = (items, cur, pick) => h('div', 'rt-seg', items.map(([v, l]) => h('button', { class: cur === v ? 'on' : '', onclick: () => pick(v) }, l)));
    return h('div', 'rt-fogctl rt-darkctl',
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!raw.on, onchange: (e) => { if (compact) S.tool = e.target.checked ? 'dark' : S.tool === 'dark' ? '' : S.tool; set({ on: e.target.checked }); if (compact) T.renderFogPanel(); } }), 'Escuridão ligada nesta cena'),
      raw.on && h('div', 'rt-fld', h('label', null, 'Onde fica escuro'), seg([['all', 'Mapa todo'], ['paint', 'Só onde eu pintar']], dc.area, (v) => { set({ area: v }); if (compact) { S.tool = 'dark'; if (v === 'paint') S.darkMode = 'cover'; } })),
      raw.on && h('div', 'rt-row', h('label', null, 'Luz em volta dos personagens (quadrados)'), T.stepper(dc.light, (v) => set({ light: R.clamp(v, 0, 20) }), '0 = os personagens não iluminam; só o que você iluminar')),
      raw.on && dc.light > 0 && h('label', 'rt-check', h('input', { type: 'checkbox', checked: !dc.sh, onchange: (e) => set({ sh: !e.target.checked }) }), 'Luz individual: cada jogador vê só a luz do personagem dele'),
      raw.on && compact && h('div', 'rt-fld', h('label', null, 'Pincel'), seg([['dark', 'Pintar a escuridão'], ['', 'Só mover o mapa']], S.tool === 'dark' ? 'dark' : '', (v) => T.setEnvTool(v))),
      raw.on && compact && S.tool === 'dark' && h('div', 'rt-row', seg([['reveal', 'Iluminar'], ['cover', 'Escurecer']], S.darkMode || 'reveal', (v) => { S.darkMode = v; T.renderFogPanel(); }), seg([[1, '1'], [3, '3'], [5, '5']], S.fogBrush, (v) => { S.fogBrush = v; T.renderFogPanel(); })),
      raw.on && compact && S.tool === 'dark' && note('Arraste no mapa: Escurecer põe escuridão, Iluminar tira. O pincel é em quadrados.'),
      raw.on && h('div', 'rt-row',
        btn('rt-chip', 'eye', dc.area === 'paint' ? 'Limpar toda a escuridão' : 'Iluminar tudo', () => (dc.area === 'paint' ? T.putDarkMasks(dc.b, all(0)) : T.putDarkMasks(all(1), null))),
        btn('rt-chip', 'moon', dc.area === 'paint' ? 'Escurecer o mapa todo' : 'Escurecer tudo', () => (dc.area === 'paint' ? T.putDarkMasks(dc.b, all(1)) : T.putDarkMasks(all(0), null)))),
      note('A escuridão deixa o mapa e os tokens escuros, mas ainda dá para ver, com dificuldade. A luz dos personagens clareia por onde eles passam e, quando se afastam, o lugar volta a ficar escuro. Paredes bloqueiam a luz; objetos não.'));
  };
  // ------------------------------------------------------------ paredes e objetos
  T.buildControls = (compact) => {
    const bc = T.blkCtx();
    const seg = (items, cur, pick) => h('div', 'rt-seg', items.map(([v, l]) => h('button', { class: cur === v ? 'on' : '', onclick: () => pick(v) }, l)));
    const count = (m) => m.reduce((n, v) => n + (v ? 1 : 0), 0);
    return h('div', 'rt-fogctl rt-buildctl',
      h('div', 'rt-fld', h('label', null, 'Pincel'), seg([['wall', 'Ligado'], ['', 'Desligado (só mover o mapa)']], S.tool === 'wall' ? 'wall' : '', (v) => { S.tool = v; T.renderFogPanel(); })),
      S.tool !== 'wall' && note('Pincel desligado: o mapa não recebe mais paredes nem objetos. Escolha "Parede", "Objeto" ou "Apagar" (ou "Ligado") para voltar a pôr.'),
      h('div', 'rt-fld', h('label', null, 'O que pôr'), seg([['w', 'Parede'], ['o', 'Objeto'], ['d', 'Porta'], ['erase', 'Apagar']], S.blkMode || 'w', (v) => { S.blkMode = v; S.tool = 'wall'; T.renderFogPanel(); })),
      S.blkMode !== 'd' && h('div', 'rt-row', h('label', null, 'Pincel (quadrados)'), seg([[1, '1'], [3, '3'], [5, '5']], S.fogBrush, (v) => { S.fogBrush = v; T.renderFogPanel(); })),
      S.tool === 'wall' && S.blkMode !== 'd' && note('Arraste no mapa para pôr. Cada quadrado ocupa o espaço como uma criatura: os jogadores não passam nem param nele.'),
      note({ w: 'Parede: bloqueia a passagem, a visão e a luz. Quando é revelada ou iluminada, ela aparece, mas não mostra o que tem atrás, mesmo dentro do raio de visão dos personagens.', d: 'Porta: clique num quadrado para pôr. Fechada, funciona como parede para a passagem, a visão, a luz e o som. Com o pincel desligado, clique na porta para abrir ou fechar e use o botão direito para trancar. O jogador ao lado dela também abre e fecha, se não estiver trancada.', o: 'Objeto: bloqueia a passagem, mas a visão e a luz passam por cima dele.', erase: 'Apagar: tira a parede ou o objeto dos quadrados que você pintar.' }[S.blkMode || 'w']),
      h('div', 'rt-fld', h('label', null, 'O que os jogadores veem nesta cena'),
        h('div', 'rt-row', [['w', 'Paredes'], ['o', 'Objetos'], ['d', 'Portas']].map(([t, l]) => h('label', 'rt-check', h('input', { type: 'checkbox', checked: !bc.h.includes(t), onchange: (e) => T.setBlkHid(t, !e.target.checked) }), l)))),
      note(bc.h ? 'O que está desmarcado some só do desenho dos jogadores e continua bloqueando como antes. Para você, fica transparente.' + (bc.h.includes('d') ? ' Porta escondida só você abre e fecha.' : '') : 'Desmarque quando o fundo da cena já mostra a parede ou o objeto. Continua bloqueando igual, só o desenho some para os jogadores.'),
      h('div', 'rt-row', h('span', 'muted', `${count(bc.w) - bc.d.filter((p) => p[2] !== 1).length} parede(s) · ${count(bc.o)} objeto(s) · ${bc.d.length} porta(s) nesta cena`),
        (bc.any || bc.d.length > 0) && btn('rt-chip danger', 'trash-2', 'Apagar tudo', async () => { if (await window.askConfirm('Apagar todas as paredes, portas e objetos desta cena?', { ok: 'Apagar tudo', danger: true })) T.putBlk(new Uint8Array(bc.cols * bc.rows), new Uint8Array(bc.cols * bc.rows), []); })));
  };
  // ------------------------------------------------------------ neblina paranormal = estado da membrana
  const DENS = [['Nenhuma', 'O ar está limpo.'], ['Fina', 'Um véu leve.'], ['Média', 'O fundo some.'], ['Densa', 'Só vultos.'], ['Fechada', 'Quase nada aparece.']]; // neblina comum (Assimilação)
  T.mistControls = (compact) => {
    const mc = T.mistCtx(), clima = T.mistClima();
    const set = (patch) => T.putMist({ ...T.mistRaw(), ...patch });
    const seg = (items, cur, pick) => h('div', 'rt-seg', items.map(([v, l]) => h('button', { class: cur === v ? 'on' : '', onclick: () => pick(v) }, l)));
    const all = (v) => new Uint8Array(mc.cols * mc.rows).fill(v);
    return h('div', 'rt-fogctl rt-mistctl',
      h('label', 'rt-check', h('input', { type: 'checkbox', checked: mc.on, onchange: (e) => set({ on: e.target.checked }) }), clima ? 'Neblina ligada nesta cena' : 'Estado da membrana ligado nesta cena'),
      mc.on && h('div', 'rt-fld', h('label', null, clima ? 'Quanto dá para ver' : 'Estado da membrana'),
        h('div', 'rt-memb', MEMB.map((m, i) => h('button', { type: 'button', class: 'rt-memb-b' + (mc.lvl === i ? ' on' : ''), onclick: () => set({ lvl: i }) },
          h('i', { class: 'rt-memb-sw', style: { '--o': m.mo } }), h('b', null, clima ? DENS[i][0] : m.n), h('small', null, clima ? DENS[i][1] : m.short))))),
      mc.on && h('div', 'rt-fld', h('label', null, 'Onde fica'), seg([['all', 'Cena toda'], ['paint', 'Só onde eu pintar']], mc.area, (v) => { set({ area: v }); if (v === 'paint') T.openEnv?.('mist'); })),
      mc.on && mc.area === 'paint' && compact && h('div', 'rt-fld', h('label', null, 'Pincel'), seg([['mist', clima ? 'Pintar a neblina' : 'Pintar a membrana'], ['', 'Só mover o mapa']], S.tool === 'mist' ? 'mist' : '', (v) => T.setEnvTool(v))),
      mc.on && mc.area === 'paint' && compact && S.tool === 'mist' && h('div', 'rt-row', seg([['add', 'Adicionar'], ['erase', 'Apagar']], S.mistMode || 'add', (v) => { S.mistMode = v; T.renderFogPanel(); }), seg([[1, '1'], [3, '3'], [5, '5']], S.fogBrush, (v) => { S.fogBrush = v; T.renderFogPanel(); })),
      mc.on && mc.area === 'paint' && compact && S.tool === 'mist' && note(clima ? 'Arraste no mapa para pintar onde há neblina.' : 'Arraste no mapa para pintar onde o estado vale.'),
      mc.on && mc.area === 'paint' && h('div', 'rt-row', btn('rt-chip', 'cloud-fog', 'Cobrir o mapa todo', () => T.putMistMask(all(1))), btn('rt-chip', 'x', 'Limpar tudo', () => T.putMistMask(all(0)))),
      mc.on && !clima && T.sysx && h('div', 'rt-fld', h('label', null, 'O que o estado muda'), seg([['rit', 'Rituais'], ['cri', 'Outros efeitos'], ['both', 'Os dois'], ['none', 'Nada']], mc.aff, (v) => set({ aff: v, rules: v !== 'none' }))),
      mc.on && !clima && T.sysx && note({
        rit: 'Só os rituais mudam (o que o estado permite conjurar, formas e PE). Criaturas e outros efeitos não mudam.',
        cri: 'Só os outros efeitos mudam (como o reforço das criaturas em Arruinada). Os rituais seguem as regras normais.',
        both: 'Rituais e outros efeitos mudam conforme o estado.',
        none: 'A neblina é só clima: nada muda nos rituais nem nas criaturas.',
      }[mc.aff] + (mc.aff === 'none' ? '' : ` ${MEMB[mc.lvl].n}: ${MEMB[mc.lvl].short}`)),
      note(clima ? 'Todos veem a neblina. Ela é só clima: não muda os testes.' : 'Todos veem a neblina cinza: quanto pior o estado da membrana, mais densa ela fica.'));
  };
  // ------------------------------------------------------------ pedir um teste (a todos, a um jogador ou a vários)
  // Aparece na aba Mestre e no menu flutuante da mesa. "to" vazio = todos os jogadores.
  T.reqControls = (compact) => {
    const D = T.D;
    const rq = (S.reqUi ||= { sk: 'percepcao', df: T.sysx?.df0 || (T.sysx ? 15 : 12), hide: false, to: [], opp: '', oppK: 'perc', atk: 'pl' });
    const opts = T.sysx?.reqOptions?.() || [['Perícias', D.skills.map((s) => [s.id, s.n])], ['Atributos', R.AT.map((a) => [a.id, a.n])]];
    const box = h('div', 'rt-reqctl' + (compact ? ' compact' : ''));
    const seg = (items, cur, pick) => h('div', 'rt-seg', items.map(([v, l]) => h('button', { class: cur === v ? 'on' : '', onclick: () => pick(v) }, l)));
    const fillBox = (...kids) => box.replaceChildren(...kids.flat().filter((x) => x != null && x !== false));
    const players = () => {
      const seen = new Map();
      for (const c of T.chars()) if (c.uid && !T.isGmUid(c.uid) && !seen.has(c.uid)) seen.set(c.uid, `${c.d.name || 'Agente'} · ${T.userName(c.uid)}`);
      return [...seen].map(([uid, label]) => ({ uid, label }));
    };
    const draw = () => {
      const st = T.state();
      const q = st.req && Date.now() - st.req.ts < 15 * 60e3 ? st.req : null;
      const pl = players();
      rq.to = rq.to.filter((u) => pl.some((p) => p.uid === u));
      const rolled = q ? T.recs('rpgr').filter((r) => r.d?.req === q.id) : [];
      const label = (id) => opts.flatMap((g) => g[1]).find((o) => o[0] === id)?.[1] || 'Teste';
      // teste oposto (Ordem Paranormal): uma ameaça do mapa rola na hora e o total dela vira a DT
      const npcs = T.sysx?.oppRoll ? T.infos().filter((i) => !i.char && i.tok?.npc) : [];
      if (rq.opp && !npcs.some((i) => i.id === rq.opp)) rq.opp = '';
      const oppInf = npcs.find((i) => i.id === rq.opp);
      const oppOpts = oppInf ? T.sysx.oppChoices(oppInf) : [];
      if (oppInf && !oppOpts.some(([k]) => k === rq.oppK)) rq.oppK = oppOpts[0][0];
      // fila: quem já rolou (com o resultado) e quem falta
      const want = q ? (q.to?.length ? q.to : pl.map((p) => p.uid)) : [];
      const lastOf = (uid) => rolled.filter((r) => r.uid === uid).sort((a, b) => b.ts - a.ts)[0];
      const resTag = (r) => (r.d.ok === true ? h('em', 'ok', 'passou') : r.d.ok === false ? h('em', 'bad', 'falhou') : null);
      const queue = q && h('div', 'rt-reqq',
        want.map((uid) => {
          const r = lastOf(uid);
          return h('div', 'rt-reqq-i' + (r ? ' done' : ''), h('b', null, pl.find((p) => p.uid === uid)?.label || T.userName(uid)), r ? h('span', null, ic('check'), `rolou ${r.d.total}`, resTag(r)) : h('span', 'muted', 'falta rolar'));
        }),
        rolled.filter((r) => !want.includes(r.uid)).map((r) => h('div', 'rt-reqq-i done', h('b', null, r.d.who || T.userName(r.uid)), h('span', null, ic('check'), `rolou ${r.d.total}`, resTag(r)))),
        !want.length && !rolled.length ? h('div', 'muted', 'Ninguém rolou ainda.') : null);
      fillBox(
        h('div', 'rt-row', h('select', { class: 'rt-sel grow', onchange: (e) => (rq.sk = e.target.value) }, opts.map(([g, list]) => h('optgroup', { label: g }, list.map(([id, n]) => h('option', { value: id, selected: id === rq.sk }, n))))),
          h('label', 'rt-f inline', h('span', null, T.sysx?.dfName || (T.sysx ? 'DT' : 'Dificuldade')), h('input', { class: 'rt-in sm', type: 'number', value: rq.df, disabled: !!oppInf, title: oppInf ? 'No teste oposto a DT é o resultado da ameaça' : '', oninput: (e) => (rq.df = R.int(e.target.value)) }))),
        npcs.length ? h('div', 'rt-fld', h('label', null, 'Teste oposto (opcional)'),
          h('div', 'rt-row',
            h('select', { class: 'rt-sel grow', onchange: (e) => { rq.opp = e.target.value; draw(); } }, h('option', { value: '' }, 'Sem oposição: DT fixa'), npcs.map((i) => h('option', { value: i.id, selected: rq.opp === i.id }, `Contra ${i.name}`))),
            oppInf && h('select', { class: 'rt-sel', onchange: (e) => (rq.oppK = e.target.value) }, oppOpts.map(([k, l]) => h('option', { value: k, selected: rq.oppK === k }, l)))),
          oppInf && h('div', 'rt-row', h('span', 'muted', 'Quem age:'), seg([['pl', 'Os agentes'], ['npc', oppInf.name]], rq.atk, (v) => { rq.atk = v; draw(); })),
          oppInf && note(`${oppInf.name} rola ao enviar o pedido e o total vira a DT. Não há empate: quem age (ataca) vence o empate${rq.atk === 'npc' ? `, então os agentes precisam passar do total de ${oppInf.name}` : ', então os agentes passam se igualarem o total'}.`)) : null,
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: rq.hide, onchange: (e) => (rq.hide = e.target.checked) }), T.sysx && !T.sysx.dfName ? 'Esconder a DT' : 'Esconder a dificuldade'),
        h('div', 'rt-fld', h('label', null, 'Quem rola'),
          h('div', 'rt-chips', btn('rt-chip' + (!rq.to.length ? ' on' : ''), 'users', 'Todos', () => { rq.to = []; draw(); }),
            pl.map((p) => btn('rt-chip' + (rq.to.includes(p.uid) ? ' on' : ''), null, p.label, () => { rq.to = rq.to.includes(p.uid) ? rq.to.filter((u) => u !== p.uid) : [...rq.to, p.uid]; draw(); }))),
          !pl.length ? note('Nenhum jogador com agente ainda: o pedido vai para todos.') : null),
        h('div', 'rt-row', btn('rt-btn primary', 'dices', 'Pedir o teste', () => {
          const req = { id: R.rid(8), sk: rq.sk, df: rq.df, hide: rq.hide, to: [...rq.to].slice(0, 30), ts: Date.now() };
          if (oppInf) {
            const o = T.sysx.oppRoll(oppInf, rq.oppK, rq.hide);
            req.df = o.total;
            req.opp = { n: String(oppInf.name).slice(0, 40), k: String(o.label).slice(0, 30), atk: rq.atk === 'npc' ? 'npc' : 'pl' };
          }
          T.putState({ req });
          api.toast(rq.to.length ? `Pedido enviado a ${rq.to.length} jogador(es)` : 'Pedido enviado: cada jogador vê um botão para rolar');
          setTimeout(draw, 50);
        }), !!q && btn('rt-btn ghost', 'x', 'Cancelar pedido', () => { T.putState({ req: null }); setTimeout(draw, 50); })),
        q && h('div', 'rt-reqstat', h('b', null, `Pedido: ${label(q.sk)}${q.opp ? ` contra ${q.opp.n} (${q.opp.k})` : ''}${q.df ? ` · ${T.sysx?.dfName || (T.sysx ? 'DT' : 'Dificuldade')} ${q.df}` : ''}`), h('span', 'muted', ` para ${q.to?.length ? q.to.map(T.userName).join(', ') : 'todos'}`),
          want.length ? h('div', 'muted', `${want.filter((u) => lastOf(u)).length} de ${want.length} já rolaram`) : null, queue));
    };
    draw();
    return box;
  };
  T.fogSection = () =>
    h('div', 'rt-envsecs',
      T.sceneSelect(),
      h('section', 'rt-sec', h('h3', null, 'Névoa de guerra'),
        note('Cobre o mapa da cena ativa. Você enxerga tudo (a névoa aparece fraca para você). Os jogadores só veem o que você revelar ou o que os personagens enxergam. Monstros em área coberta ficam fora da tela dos jogadores.'),
        T.fogControls(false),
        btn('rt-btn ghost', 'brush', 'Pintar a névoa no mapa', () => { T.openEnv?.('fog'); S.tool = 'fog'; T.go('mesa'); }),
        note('Escondido é só na tela: o RPGzitos não tem servidor, então os dados passam entre os apps. Serve para a mesa de amigos, não para impedir quem queira fuçar.')),
      h('section', 'rt-sec', h('h3', null, 'Escuridão e luz'),
        note('Escurece a cena (toda ou só onde você pintar), mas ainda dá para ver o mapa com dificuldade. A luz em volta dos personagens clareia onde eles passam. Pode ficar junto com a névoa de guerra.'),
        T.darkControls(false),
        btn('rt-btn ghost', 'brush', 'Pintar a escuridão no mapa', () => { T.openEnv?.('dark'); S.tool = 'dark'; T.go('mesa'); })),
      h('section', 'rt-sec', h('h3', null, 'Paredes e objetos'),
        note('Peças da cena: parede bloqueia passagem, visão e luz; objeto bloqueia só a passagem.'),
        T.buildControls(false),
        btn('rt-btn ghost', 'brick-wall', 'Pôr no mapa', () => { S.gmPanel = 'build'; S.env = false; S.tool = 'wall'; T.go('mesa'); })),
      T.mistOk() && h('section', 'rt-sec', h('h3', null, T.mistClima() ? 'Neblina' : 'Neblina paranormal (membrana)'),
        note('O estado da membrana da cena aparece como neblina cinza sobre o mapa: Intacta (sem neblina), Estável, Danificada, Arruinada e Rompida, cada vez mais densa. Pode ficar junto com a névoa de guerra.'),
        T.mistControls(false),
        btn('rt-btn ghost', 'cloud-fog', 'Abrir o menu do mapa', () => { T.openEnv?.(T.mistCtx().on && T.mistCtx().area === 'paint' ? 'mist' : ''); T.go('mesa'); })));

  // ------------------------------------------------------------ gerador de encontros e tesouro
  T.genSection = () => {
    const D = T.D;
    const party = T.chars().map((c) => c.d);
    const g = (S.gen ||= { n: Math.max(1, party.length || 4), lv: party.length ? Math.round(party.reduce((s, c) => s + c.lv, 0) / party.length) : 1, diff: 'medio', group: '', q: '', rich: 'normal', enc: [], hidden: false, tre: null, who: '' });
    const sec = h('section', 'rt-sec');
    const groups = [...new Set(D.monsters.map((m) => m.g))];
    const draw = () => {
      const budget = G.budgetFor(g);
      const cost = G.encounterCost(g.enc);
      const roll = () => {
        g.enc = G.buildEncounter(D.monsters, { budget, group: g.group, q: g.q });
        if (!g.enc.length) api.toast('Nenhuma criatura cabe nesse filtro e dificuldade');
        draw();
      };
      const encRows = g.enc.map((x, i) => h('div', 'rt-encrow',
        h('b', null, x.m.n), h('small', null, `PV ${x.m.pv} · Def ${x.m.df} · poder ${G.monsterPower(x.m)}`),
        h('span', 'grow'),
        T.stepper(x.q, (v) => { if (v <= 0) g.enc.splice(i, 1); else x.q = R.clamp(v, 1, 20); draw(); }, 'Quantidade')));
      const charOpts = T.chars();
      sec.replaceChildren(
        h('h3', null, 'Gerador de encontros e tesouro'),
        note('O "poder" é uma estimativa do app (vida, defesa, dano e habilidades), não uma regra do livro: serve para começar de um encontro razoável e ajustar à mão.'),
        h('div', 'rt-row', h('label', null, 'Jogadores'), T.stepper(g.n, (v) => { g.n = R.clamp(v, 1, 12); draw(); }), h('label', null, 'Nível'), T.stepper(g.lv, (v) => { g.lv = R.clamp(v, 1, 20); draw(); })),
        h('div', 'rt-row',
          h('select', { class: 'rt-sel', onchange: (e) => { g.diff = e.target.value; draw(); } }, G.DIFFS.map(([id, l]) => h('option', { value: id, selected: g.diff === id }, l))),
          h('select', { class: 'rt-sel', onchange: (e) => { g.group = e.target.value; } }, h('option', { value: '' }, 'Qualquer tipo'), groups.map((x) => h('option', { value: x, selected: g.group === x }, x))),
          h('input', { class: 'rt-in grow', placeholder: 'Filtrar (ex.: lobo, golem)', value: g.q, oninput: (e) => (g.q = e.target.value) })),
        h('div', 'rt-row', btn('rt-btn primary', 'dices', g.enc.length ? 'Sortear de novo' : 'Sortear encontro', roll), h('span', 'muted', `Orçamento de poder: ${budget}`)),
        g.enc.length ? h('div', 'rt-enc', encRows, h('div', 'rt-row', h('span', cost > budget ? 'rt-tag bad' : 'rt-tag ok', `Poder ${cost} de ${budget}`),
          h('label', 'rt-check', h('input', { type: 'checkbox', checked: g.hidden, onchange: (e) => (g.hidden = e.target.checked) }), 'Entrar escondidos'),
          btn('rt-btn primary', 'plus', 'Colocar no mapa', () => { for (const x of g.enc) T.addMonster(x.m, x.q, g.hidden); api.toast(G.encounterText(g.enc) + ' no mapa'); }))) : null,
        h('h4', null, 'Tesouro'),
        h('div', 'rt-row',
          h('select', { class: 'rt-sel', onchange: (e) => (g.rich = e.target.value) }, G.RICHNESS.map(([id, l]) => h('option', { value: id, selected: g.rich === id }, l))),
          btn('rt-btn primary', 'sparkles', g.tre ? 'Sortear de novo' : 'Sortear tesouro', () => { g.tre = G.buildTreasure(D, { lv: g.lv, rich: g.rich }); draw(); })),
        g.tre && h('div', 'rt-enc',
          h('div', 'rt-treasure', G.treasureText(g.tre)),
          h('div', 'rt-row',
            btn('rt-btn ghost', 'scroll', 'Anunciar na mesa', () => T.note('Tesouro encontrado: ' + G.treasureText(g.tre), 'narr')),
            charOpts.length && h('select', { class: 'rt-sel', onchange: (e) => (g.who = e.target.value) }, h('option', { value: '' }, 'Dar a…'), charOpts.map((c) => h('option', { value: c.id, selected: g.who === c.id }, c.d.name || 'Sem nome'))),
            charOpts.length && btn('rt-btn primary', 'check', 'Dar', () => {
              const c = T.charById(g.who);
              if (!c) return api.toast('Escolha um personagem');
              const d = c.d;
              const inv = d.inv.map((x) => ({ ...x }));
              for (const it of g.tre.items) {
                const have = inv.find((x) => R.norm(x.n) === R.norm(it.n));
                if (have) have.q += it.q;
                else inv.push({ n: it.n, q: it.q, eq: 0 });
              }
              T.putChar(c, { ...d, money: d.money + g.tre.coins, inv });
              T.note(`${d.name || 'Personagem'} recebeu: ${G.treasureText(g.tre)}.`, 'sys');
              api.toast('Entregue na ficha');
            }))),
      );
    };
    draw();
    return sec;
  };

  // ------------------------------------------------------------ diário e handouts
  const myEntries = () =>
    T.recs('rpgd')
      .filter((e) => e.t !== 'pn' && !['o2poi', 'o2ent', 'rot', 'ars'].includes(e.t) && (gm() || (e.rev && (!e.to?.length || e.to.includes(me.id)))))
      .sort((a, b) => (b.t === 'sessao' ? (b.n || 0) - (a.n || 0) : 0) || (b.ts || 0) - (a.ts || 0));
  function viewEntry(e) {
    const img = h('img', { class: 'rt-handimg', hidden: true, alt: '' });
    if (e.img) api.fileUrl(e.img, api.gm()).then((u) => u && ((img.src = u), (img.hidden = false)));
    return T.modal(e.title, h('div', 'rt-wiz', h('div', 'rt-row', h('span', 'rt-tag', e.t === 'sessao' ? `Sessão${e.n ? ' ' + e.n : ''}` : e.t === 'pista' ? 'Pista' + (e.cl?.cat ? ' · ' + e.cl.cat : '') : 'Handout')), img, e.text ? T.prose(e.text) : h('div', 'muted', 'Sem texto.'), ...(e.t === 'pista' ? T.sysx?.clueExtra?.(e) || [] : [])), { wide: !!e.img });
  }
  T.showHandout = (id, fromNet) => {
    const e = api.get(id);
    if (!e || e.k !== 'rpgd' || T.cpOf(e) !== S.cp || S.lobby) return;
    if (!gm() && !(e.rev && (!e.to?.length || e.to.includes(me.id)))) return;
    if (fromNet) api.toast('O Mestre mostrou: ' + e.title);
    viewEntry(e);
  };
  function editEntry(kind, e) {
    const st = { title: e?.title || '', text: e?.text || '', n: e?.n || inCp('rpgd', S.cp).filter((x) => x.t === 'sessao').length + 1, img: e?.img || '', mode: e ? (e.rev ? (e.to?.length ? 'some' : 'all') : 'draft') : 'draft', to: new Set(e?.to || []) };
    const users = api.users().filter((u) => u.id !== me.id);
    const box = h('div', 'rt-wiz');
    const m = T.modal((e ? 'Editar ' : 'Novo(a) ') + (kind === 'sessao' ? 'registro de sessão' : 'handout'), box, { wide: true });
    const caixa = (ta) => (T.sys?.id === 'op' ? T.comMarcas(ta) : ta); // sigilos e estilos de elemento: só em Ordem Paranormal
    const draw = () => box.replaceChildren(
      h('div', 'rt-row', field('Título', h('input', { class: 'rt-in grow', value: st.title, maxLength: 80, oninput: (ev) => (st.title = ev.target.value) })),
        kind === 'sessao' && field('Nº', h('input', { class: 'rt-in sm', type: 'number', min: 0, value: st.n, oninput: (ev) => (st.n = R.clamp(R.int(ev.target.value), 0, 9999)) }))),
      field(kind === 'sessao' ? 'O que aconteceu' : 'Texto do handout', caixa(h('textarea', { class: 'rt-in', rows: 9, maxLength: 6000, value: st.text, placeholder: kind === 'sessao' ? 'Resumo da sessão, pistas, decisões, PNJs que apareceram…' : 'Carta, rumor, pergunta do enigma, notícia do mural…', oninput: (ev) => (st.text = ev.target.value) }))),
      h('div', 'rt-row', btn('rt-btn ghost', 'image', st.img ? 'Trocar imagem' : 'Anexar imagem', () => T.pickImage((id) => { st.img = id; draw(); }, 8)), st.img && btn('rt-btn ghost', 'x', 'Tirar imagem', () => { st.img = ''; draw(); })),
      h('div', 'rt-f', h('span', null, 'Quem vê'),
        [['draft', 'Rascunho: só eu'], ['all', 'Todos da campanha'], ['some', 'Só algumas pessoas']].map(([v, l]) => h('label', 'rt-check', h('input', { type: 'radio', name: 'dmode', checked: st.mode === v, onchange: () => { st.mode = v; draw(); } }), l)),
        st.mode === 'some' && h('div', 'rt-chips', users.length ? users.map((u) => h('label', { class: 'rt-chip' + (st.to.has(u.id) ? ' on' : '') }, h('input', { type: 'checkbox', checked: st.to.has(u.id), onchange: (ev) => { ev.target.checked ? st.to.add(u.id) : st.to.delete(u.id); draw(); } }), u.name)) : h('span', 'muted', 'Ninguém além de você neste servidor.'))),
      note('Escondido é só na tela dos jogadores: o RPGzitos não tem servidor, então os dados passam entre os apps.'),
      btn('rt-btn primary', 'check', 'Salvar', () => {
        const title = st.title.trim().slice(0, 80);
        if (!title) return api.toast('Dê um título');
        if (st.mode === 'some' && !st.to.size) return api.toast('Escolha quem vê, ou use "Todos da campanha"');
        const rec = { k: 'rpgd', id: e?.id || 'rpgd:' + R.rid(10), cp: S.cp, t: kind, n: kind === 'sessao' ? st.n : 0, title, text: st.text.slice(0, 6000), rev: st.mode !== 'draft', to: st.mode === 'some' ? [...st.to].slice(0, 60) : [], ts: e?.ts || Date.now() };
        if (st.img) rec.img = st.img;
        api.put(rec);
        m.close();
        T.renderTab();
      }));
    draw();
  }
  function entryCard(e) {
    const who = e.to?.length ? 'Para: ' + e.to.map(userName).join(', ') : 'Todos';
    return h('div', 'rt-entrycard',
      h('div', 'rt-entry-h', h('b', null, e.title), e.t === 'sessao' && e.n ? h('span', 'rt-tag', 'Sessão ' + e.n) : null, e.t === 'pista' && e.cl?.cat ? h('span', 'rt-tag', e.cl.cat) : null, gm() && h('span', 'rt-tag ' + (e.rev ? 'ok' : 'mid'), e.t === 'pista' ? ({ hid: 'Oculta', lock: 'Trancada', rev: 'Revelada' }[e.cl?.st] || 'Oculta') : e.rev ? who : 'Rascunho'), e.img && ic('image')),
      e.text && h('p', 'muted', T.ricoCurto(e.text, 170)),
      h('div', 'rt-row',
        btn('rt-chip', 'book', 'Abrir', () => viewEntry(e)),
        gm() && btn('rt-chip', 'pencil', 'Editar', () => (e.t === 'pista' ? T.sysx?.editClue?.(e) : editEntry(e.t, e))),
        gm() && e.t !== 'pista' && btn('rt-chip', e.rev ? 'eye-off' : 'eye', e.rev ? 'Esconder' : 'Revelar', () => { api.put({ ...e, rev: !e.rev, to: e.rev ? e.to : [] }); T.renderTab(); }, e.rev ? 'Voltar a rascunho' : 'Mostrar para todos da campanha'),
        gm() && e.t === 'handout' && btn('rt-chip', 'screen-share', 'Mostrar à mesa', () => { if (!e.rev) api.put({ ...e, rev: true, to: [] }); api.send({ t: 'handout', id: e.id }); viewEntry(e); }, 'Abre agora na tela de quem pode ver'),
        gm() && btn('rt-chip danger', 'x', null, async () => { if (await window.askConfirm(`Apagar "${e.title}"?`, { ok: 'Apagar', danger: true })) { api.put({ k: 'rpgd', id: e.id, del: true }); T.renderTab(); } }, 'Apagar')));
  }
  T.renderDiario = (body) => {
    const list = myEntries();
    const sessions = list.filter((e) => e.t === 'sessao');
    const hands = list.filter((e) => e.t === 'handout');
    const clues = list.filter((e) => e.t === 'pista' && (gm() || e.rev));
    body.replaceChildren(h('div', 'rt-diario',
      h('div', 'rt-lobby-h', h('div', null, h('h2', null, 'Diário · ' + T.cpName()), h('p', 'muted', gm() ? 'Registre as sessões e entregue cartas, mapas e pistas aos jogadores quando fizer sentido.' : 'O que o Mestre registrou e entregou até agora.'))),
      h('div', 'rt-fcols',
        h('section', 'rt-sec', h('h3', null, 'Sessões', gm() && btn('rt-btn ghost sm', 'plus', 'Nova sessão', () => editEntry('sessao'))), sessions.length ? sessions.map(entryCard) : h('div', 'rt-empty', gm() ? 'Nenhuma sessão registrada.' : 'O Mestre ainda não revelou nenhuma sessão.')),
        h('section', 'rt-sec', h('h3', null, 'Handouts', gm() && btn('rt-btn ghost sm', 'plus', 'Novo handout', () => editEntry('handout'))), hands.length ? hands.map(entryCard) : h('div', 'rt-empty', gm() ? 'Nenhum handout criado.' : 'Nada entregue ainda.')),
        T.sysx?.editClue && (clues.length || gm()) ? h('section', 'rt-sec', h('h3', null, 'Pistas', gm() && btn('rt-btn ghost sm', 'search', 'Quadro', () => T.go('invest'), 'Abrir o quadro de investigação')), clues.length ? clues.map(entryCard) : h('div', 'rt-empty', 'Nenhuma pista ainda.')) : null)));
  };

  // ------------------------------------------------------------ encerrar a mesa (aba Mestre): só o dono do servidor
  T.sessionSection = () =>
    api.isGm()
      ? h('section', 'rt-sec', h('h3', null, 'Sessão'),
          note('Encerrar fecha a mesa para todos os jogadores. As campanhas, as fichas, o mapa e as rolagens ficam guardados, e você abre de novo quando quiser.'),
          h('div', 'rt-row', btn('rt-btn ghost danger', 'power', 'Encerrar a mesa', () => api.endSession())))
      : null;

  // ------------------------------------------------------------ backup (aba Mestre)
  T.backupSection = () =>
    h('section', 'rt-sec', h('h3', null, 'Backup'),
      note('Salva esta campanha inteira (fichas, cenas, mapas, tokens, névoa e diário) num arquivo. Para restaurar ou levar para outro servidor, use "Importar campanha" na lista de campanhas. Cada jogador também exporta a própria ficha na aba Ficha.'),
      h('div', 'rt-row', btn('rt-btn ghost', 'download', 'Exportar esta campanha', () => T.exportCampaignDialog(T.cp())), T.missaoBtn()));
}
