// Bolão de premiação (The Game Awards 2026), na aba "TGA" do painel da direita.
// Tudo vai pelos registros do grupo (tipo "bol"):
//   voto      bol:v:<uid>:<categoria>  { t:'v', cat, pick, uid, name, color }   só o próprio dono muda (assinado)
//   vencedor  bol:w:<categoria>        { t:'w', cat, pick, name }                qualquer um do grupo marca na hora
// Sem trava por horário (quem chega atrasado ainda vota): cada categoria trava quando marcam o vencedor, e
// um voto só vale se foi feito antes disso (versão do registro menor que a do vencedor). Jogo do Ano vale 3 pontos; o resto, 1.
import { TGA } from './tga2026.js';
import { imgOf } from './tga2026-img.js';

export const BOL_LOCK = TGA.lock;
export function bolVoteOk(r) {
  return r.v < TGA.lock;
}

export function initBolao({ $, el, icon, avatar, all, put, me, toast, askConfirm, showTab }) {
  const EV = TGA.id;
  const catById = new Map(TGA.cats.map((c) => [c.id, c]));
  const split = (s) => {
    const i = s.indexOf(' – ');
    return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 3)];
  };
  const shortOf = (cat, pick) => split(cat.nominees[pick] || '?')[0];
  let mode = 'vote';
  const locked = () => Date.now() >= TGA.lock;
  const vid = (cat) => `bol:v:${me.id.slice(0, 40)}:${cat}`.slice(0, 80);

  const valid = (r) => r.ev === EV && catById.has(r.cat) && Number.isInteger(r.pick) && r.pick >= 0 && r.pick < catById.get(r.cat).nominees.length;
  function state() {
    const wins = new Map(); // cat -> registro do vencedor
    const votes = new Map(); // cat -> [votos]
    for (const r of all('bol')) {
      if (!valid(r)) continue;
      if (r.t === 'w') wins.set(r.cat, r);
      else if (r.t === 'v' && r.uid && r.v < TGA.lock) (votes.get(r.cat) || votes.set(r.cat, []).get(r.cat)).push(r);
    }
    return { wins, votes };
  }
  const counts = (v, w) => !w || v.v < w.v;
  function ranking({ wins, votes }) {
    const people = new Map();
    for (const [cat, list] of votes)
      for (const v of list) {
        const p = people.get(v.uid) || people.set(v.uid, { uid: v.uid, name: v.name || 'Amigo', color: v.color, pts: 0, hits: 0, voted: 0 }).get(v.uid);
        p.name = v.name || p.name;
        p.color = v.color || p.color;
        p.voted++;
        const w = wins.get(cat);
        if (w && counts(v, w) && v.pick === w.pick) {
          p.pts += catById.get(cat).pts;
          p.hits++;
        }
      }
    return [...people.values()].sort((a, b) => b.pts - a.pts || b.hits - a.hits || a.name.localeCompare(b.name));
  }
  const myVotes = () => new Map([...state().votes.values()].flat().filter((v) => v.uid === me.id).map((v) => [v.cat, v]));

  function cover(title) {
    const box = el('span', 'bol-cover');
    const src = imgOf(title);
    if (src) {
      const img = el('img');
      img.loading = 'lazy';
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.src = src;
      img.onerror = () => img.replaceWith(el('b', '', title[0]));
      box.append(img);
    } else box.append(el('b', '', title[0]));
    return box;
  }
  function timeLeft() {
    const ms = TGA.lock - Date.now();
    if (ms <= 0) return 'Bolão encerrado';
    return 'Cada categoria trava quando marcam o vencedor';
  }

  // ---------- aba
  const pane = $('#paneBolao');
  function render() {
    if (!pane || pane.hidden) return;
    const st = state();
    const rank = ranking(st);
    const mine = myVotes();

    $('#bolClock').textContent = timeLeft();
    const rk = $('#bolRank');
    rk.replaceChildren();
    if (!rank.length) rk.append(el('p', 'muted small', 'Ninguém votou ainda. Seja o primeiro!'));
    rank.forEach((p, i) => {
      const row = el('div', 'bol-rk' + (p.uid === me.id ? ' me' : ''));
      row.append(el('b', 'bol-pos', `${i + 1}º`), avatar(p.name, p.color, 'xs', p.uid), el('span', 'bol-rk-name', p.name), el('span', 'bol-pts', `${p.pts}`));
      row.title = `${p.pts} pontos · ${p.hits} acerto(s) · votou em ${p.voted} de ${TGA.cats.length}`;
      rk.append(row);
    });

    $('#bolInfo').textContent = `${st.wins.size}/${TGA.cats.length} anunciadas · você votou em ${mine.size}/${TGA.cats.length}`;
    for (const b of pane.querySelectorAll('.bol-mode button')) b.classList.toggle('on', b.dataset.mode === mode);
    $('#bolHint').textContent =
      mode === 'mark' ? 'Toque em quem ganhou assim que anunciarem. Marcou errado? Toque de novo para desmarcar.' : 'Um por categoria. Jogo do Ano vale 3 pontos; o resto, 1. Vale até marcarem o vencedor.';

    const list = $('#bolList');
    const keep = list.scrollTop;
    list.replaceChildren();
    for (const cat of TGA.cats) {
      const w = st.wins.get(cat.id);
      const votes = st.votes.get(cat.id) || [];
      const card = el('section', 'bol-cat' + (w ? ' done' : ''));
      const head = el('header', 'bol-cat-head');
      head.append(el('h3', '', cat.name));
      if (cat.pts > 1) head.append(el('span', 'bol-badge', `${cat.pts} pts`));
      if (!mine.has(cat.id) && !w && !locked()) head.append(el('span', 'bol-todo', 'falta votar'));
      card.append(head);
      if (w) {
        const ok = votes.filter((v) => counts(v, w) && v.pick === w.pick).map((v) => v.name);
        card.append(el('p', 'bol-cat-sub', ok.length ? `Acertaram: ${ok.join(', ')}` : 'Ninguém acertou'));
      }
      const noms = el('div', 'bol-noms');
      cat.nominees.forEach((full, i) => {
        const [title, sub] = split(full);
        const isWin = w?.pick === i;
        const my = mine.get(cat.id)?.pick === i;
        const b = el('button', 'bol-nom' + (my ? ' mine' : '') + (isWin ? ' win' : '') + (w && !isWin ? ' lose' : ''));
        b.type = 'button';
        const txt = el('span', 'bol-nom-txt');
        txt.append(el('b', '', title));
        if (sub) txt.append(el('small', '', sub));
        b.append(cover(title), txt);
        if (isWin) b.append(icon('trophy', 'sm bol-mark'));
        else if (my) b.append(icon('check', 'sm bol-mark'));
        // bolinhas com a foto de quem votou nele
        const who = votes.filter((v) => v.pick === i);
        if (who.length) {
          const faces = el('span', 'bol-faces');
          for (const v of who.slice(0, 5)) faces.append(avatar(v.name, v.color, 'xs', v.uid));
          if (who.length > 5) faces.append(el('span', 'bol-more', `+${who.length - 5}`));
          faces.title = who.map((v) => v.name).join(', ');
          txt.append(faces);
        }
        b.onclick = () => (mode === 'mark' ? markWinner(cat, i, w) : vote(cat, i, w, mine.get(cat.id)));
        noms.append(b);
      });
      card.append(noms);
      list.append(card);
    }
    list.scrollTop = keep;
  }

  function vote(cat, pick, w, cur) {
    if (locked()) return toast('O bolão já encerrou');
    if (w) return toast(`${cat.name} já foi anunciada: o voto travou`);
    if (cur && cur.pick === pick) return put({ ...cur, del: true }); // tocar de novo tira o voto
    put({ k: 'bol', id: vid(cat.id), ev: EV, t: 'v', cat: cat.id, pick, uid: me.id, name: me.name, color: me.color });
  }
  async function markWinner(cat, pick, w) {
    const name = shortOf(cat, pick);
    if (w?.pick === pick) {
      if (await askConfirm(`Desmarcar ${name} como vencedor de ${cat.name}?`, { title: 'Desmarcar vencedor', ok: 'Desmarcar', danger: true })) put({ ...w, del: true });
      return;
    }
    const ok = await askConfirm(`${name} ganhou ${cat.name}?\n\nTodo mundo do grupo vê na hora.`, { title: 'Marcar vencedor', ok: 'Ganhou' });
    if (ok) put({ k: 'bol', id: `bol:w:${cat.id}`, ev: EV, t: 'w', cat: cat.id, pick, name: me.name });
  }

  for (const b of pane?.querySelectorAll('.bol-mode button') || [])
    b.onclick = () => {
      mode = b.dataset.mode;
      render();
    };

  // vencedor novo chegando (de quem marcou ou de mim): aviso para todo mundo
  function onRecs(list) {
    for (const r of list) {
      if (r.k !== 'bol' || r.t !== 'w' || r.del || !valid(r) || Date.now() - r.v > 5 * 60e3) continue;
      const cat = catById.get(r.cat);
      const ok = (state().votes.get(r.cat) || []).filter((v) => counts(v, r) && v.pick === r.pick).map((v) => v.name);
      toast(`🏆 ${cat.name}: ${shortOf(cat, r.pick)}${ok.length ? ` · acertaram: ${ok.join(', ')}` : ' · ninguém acertou'}`);
    }
    render();
  }
  setInterval(() => pane && !pane.hidden && ($('#bolClock').textContent = timeLeft()), 30e3);
  // vira a trava: redesenha (cartões "falta votar" somem, aviso muda)
  if (!locked()) setTimeout(render, TGA.lock - Date.now() + 500);

  // chamada "VOTE NO TGA" ao abrir o app, enquanto dá para votar e faltam categorias
  function callToVote() {
    if (locked() || Date.now() > TGA.until) return;
    if (myVotes().size >= TGA.cats.length) return;
    const dlg = $('#bolCall');
    $('#bolCallSub').textContent = `Bolão do grupo com as ${TGA.cats.length} categorias. Cada uma trava quando anunciarem o vencedor.`;
    dlg.querySelector('[data-go]').onclick = () => {
      dlg.close();
      showTab();
    };
    dlg.querySelector('[data-later]').onclick = () => dlg.close();
    dlg.showModal();
  }

  return {
    render,
    onRecs,
    callToVote,
    active: () => Date.now() < TGA.until,
  };
}
