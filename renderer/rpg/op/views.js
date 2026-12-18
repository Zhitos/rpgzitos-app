// Como cada coisa do compêndio de Ordem Paranormal aparece na tela (origem, classe, ritual, item, ameaça…).
// Textos, símbolos e elementos vêm do pacote Ordem Paranormal fornecido pelo dono da mesa; a página do livro aparece como referência quando existe.
import * as O from './rules.js';

export function makeViews(T) {
  const { h, api } = T;
  const meta = (list) => {
    const a = list.filter(Boolean);
    return a.length ? h('div', 'rt-meta', a.map((m) => h('span', null, m))) : null;
  };
  const text = (s) => (s ? T.prose(s) : null);
  const elems = (els) =>
    h('span', 'op-els', (Array.isArray(els) ? els : [els]).filter(Boolean).map((e) => h('span', { class: 'op-el' + (e === 'medo' ? ' medo' : ''), style: { background: O.ELEM[e]?.c || '#777', color: O.ELEM[e]?.tx || '#fff' } }, O.ELEM[e]?.img ? h('img', { src: O.ELEM[e].img, alt: '' }) : null, O.ELEM[e]?.n || e)));
  const skName = (id) => (id === '?' ? 'à escolha' : O.SK_BY[id]?.n || id);
  const pgRef = (pg, src) => (pg ? h('small', 'muted', ` ${src === 'sh' ? 'Sobrevivendo ao Horror' : 'Livro de Regras'} p. ${pg}`) : null);
  const V = {};

  V.origem = (o) =>
    h('div', 'rt-entry op-entry',
      h('div', 'rt-entry-h', h('b', null, o.n), h('span', 'rt-tag', o.src === 'sh' ? 'Sobrevivendo ao Horror' : 'Origem')),
      meta([`Perícias treinadas: ${o.sk.map(skName).join(' e ')}`, o.p && `Poder: ${o.p}`]),
      o.d && h('p', 'op-lead', o.d),
      o.x && h('div', 'op-power', h('b', null, o.p || 'Poder'), h('span', null, o.x)),
    );

  V.classe = (c) =>
    h('div', 'rt-entry op-entry',
      h('div', 'rt-entry-h', h('b', null, c.n), h('span', 'rt-tag', c.src === 'sh' ? 'Sobrevivendo ao Horror' : 'Classe')),
      c.d && h('p', 'op-lead', c.d),
      meta([`PV ${c.pv[0]} + Vig (+${c.pv[1]}${c.id === 'sobrevivente' ? '' : ' + Vig'} por avanço)`, `PE ${c.pe[0]} + Pre (+${c.pe[1]}${c.id === 'sobrevivente' ? '' : ' + Pre'} por avanço)`, `SAN ${c.san[0]} (+${c.san[1]} por avanço)`]),
      c.prof && meta([`Proficiências: ${Array.isArray(c.prof) ? c.prof.join(', ') : c.prof}`]),
      c.pl?.x && h('p', null, c.pl.x),
      (c.hab || []).length ? h('div', 'op-abs', c.hab.map((a) => (Array.isArray(a) ? h('div', 'op-ab', h('b', null, `${a[0]}º estágio · ${a[1]}`), h('span', null, a[2])) : h('div', 'op-ab', h('b', null, `${a.n} · NEX ${a.nex}%`), h('span', null, a.x))))) : null,
      c.treino && h('div', 'op-abs', h('h4', null, 'Ao se tornar combatente, especialista ou ocultista'), Object.entries(c.treino).map(([k, v]) => h('div', 'op-ab', h('b', null, k[0].toUpperCase() + k.slice(1)), h('span', null, v)))),
      (c.gen || []).length ? h('div', 'op-abs', c.gen.map((a) => h('div', 'op-ab', h('b', null, a.n), h('span', null, a.x)))) : null,
      (c.trilhas || []).length ? h('div', 'op-abs', h('h4', null, 'Trilhas'), c.trilhas.map((t) => V.trilha(t))) : null,
    );

  V.trilha = (t) =>
    h('div', 'op-trilha',
      h('b', null, t.n),
      t.d && h('p', 'muted', t.d),
      h('div', 'op-abs', (t.p || []).map((p) => (Array.isArray(p) ? h('div', 'op-ab', h('b', null, `${p[0]}º estágio · ${p[1]}`), h('span', null, p[2])) : h('div', 'op-ab', h('b', null, `NEX ${p.nex}% · ${p.n}`), h('span', null, p.x))))),
    );

  // símbolos do ritual (o livro mostra a imagem de cada um; "Amaldiçoar Arma" tem 4 variações)
  // imagem guardada no grupo (símbolo enviado por quem criou o ritual): o endereço chega depois
  const fileImg = (id, uid, cls, alt) => {
    const img = h('img', { class: cls, alt: alt || '', hidden: true });
    api.fileUrl(id, uid).then((u) => u && ((img.src = u), (img.hidden = false)));
    return img;
  };
  const syms = (r) => (r.img?.length ? h('div', 'op-syms', r.img.map((f) => h('img', { class: 'op-rsym', src: 'rpg-op/rituais/' + f, alt: 'Símbolo de ' + r.n, loading: 'lazy' })))
    : r.symf ? h('div', 'op-syms', fileImg(r.symf, r.symu, 'op-rsym', 'Símbolo de ' + r.n)) : null);
  const srcTag = (x) => (x.hb ? h('span', 'rt-tag hb', 'Criado na mesa') : x.hbw ? h('span', 'rt-tag hbw', 'Homebrew') : x.src === 'sh' ? h('span', 'rt-tag', 'Sobrevivendo ao Horror') : null);
  // quem criou e de onde veio (homebrew)
  const credit = (x) => (x.hbw && (x.fonte || x.autor?.n) ? h('p', 'op-credit', x.fonte ? h('span', null, x.fonte) : null, x.fonte && x.autor?.n ? ' · ' : '', x.autor?.n ? ['Criado por ', /^https:\/\//.test(x.autor.link || '') ? h('a', { href: x.autor.link, target: '_blank', rel: 'noopener noreferrer' }, x.autor.n) : h('b', null, x.autor.n), x.autor.extra ? ` · ${x.autor.extra}` : ''] : null) : null);
  V.ritual = (r) =>
    h('div', 'rt-entry op-entry op-ritual-v',
      h('div', 'rt-entry-h', h('b', null, r.n), h('span', 'rt-tag', `${r.ci}º círculo`), elems(r.el), srcTag(r), pgRef(r.pg)),
      credit(r),
      h('div', 'op-ritual-body', syms(r), h('div', 'op-ritual-info',
        meta([`Custo: ${O.CIRCLE_PE[r.ci]} PE`, r.dis && `Discente: +${r.dis} PE`, r.ver && `Verdadeiro: +${r.ver} PE`, r.ex && `Execução: ${r.ex}`, r.al && `Alcance: ${r.al}`, r.tg, r.du && `Duração: ${r.du}`, r.re && `Resistência: ${r.re}`]),
        text(r.x))),
    );

  V.poder = (p) =>
    h('div', 'rt-entry op-entry',
      h('div', 'rt-entry-h', h('b', null, p.n), p.el && p.el !== 'geral' && elems(p.el), srcTag(p), p.req && h('span', 'rt-tag', p.req)),
      credit(p),
      text(p.x),
      p.af && h('p', 'muted', `Afinidade: ${p.af}`),
    );

  V.arma = (w) =>
    h('div', 'rt-entry op-entry',
      h('div', 'rt-entry-h', h('b', null, w.n), h('span', 'rt-tag', `Cat. ${w.cat}`), srcTag(w), h('span', 'muted', { cc: 'Corpo a corpo', disp: 'Disparo', fogo: 'Arma de fogo' }[w.g])),
      meta([`Dano ${w.d}`, `Crítico ${w.c}`, w.a && w.a !== '—' && `Alcance ${w.a}`, `Tipo ${w.t}`, `${w.e} espaço(s)`, { s: 'Arma simples', t: 'Arma tática', p: 'Arma pesada' }[w.p], { L: 'Leve', 1: 'Uma mão', 2: 'Duas mãos' }[w.h]]),
      text(w.x),
    );

  V.item = (it) =>
    h('div', 'rt-entry op-entry',
      h('div', 'rt-entry-h', h('b', null, it.n), it.cat != null && it.cat !== '' && h('span', 'rt-tag', `Cat. ${it.cat}`), it.tipo && h('span', 'rt-tag', it.tipo), srcTag(it)),
      credit(it),
      meta([it.e != null && `${it.e} espaço(s)`, it.df != null && `Defesa +${it.df}`]),
      text(it.x),
    );

  V.cond = (c) => h('div', 'rt-entry op-entry', h('div', 'rt-entry-h', h('b', null, c.n), c.k && h('span', 'rt-tag', c.k)), text(c.x));

  const tc = (a) => `${a[0]}d20${a[1] >= 0 ? '+' : ''}${a[1]}`;
  // imagem da criatura (do pacote ou a que o Mestre escolheu); sem imagem, um quadro vazio com o ícone
  V.threatPic = (m, cls = 'op-thpic', big = false) => {
    const pic = V.hooks?.threatImg?.(m);
    const src = big && O.assetImg(m.art) && !m.imf ? m.art : pic?.src;
    if (src) return h('img', { class: cls, src, alt: '', loading: 'lazy', draggable: false });
    if (pic?.file) {
      const im = h('img', { class: cls, alt: '', draggable: false });
      api.fileUrl(pic.file, pic.uid).then((u) => u && (im.src = u));
      return im;
    }
    return h('span', { class: cls + ' none', title: 'Sem imagem' }, T.ic('image'));
  };
  // faixa com o banner do elemento (ou o especial das relíquias e da Degolificada), a imagem e o nome
  V.threatBanner = (m) => {
    const b = O.threatBanner(m);
    return h('div', { class: 'op-thbanner', style: { '--bc': b.c, backgroundImage: `url(${b.img})` } },
      V.threatPic(m, 'op-thbanner-pic', true),
      h('div', 'op-thbanner-t', h('b', null, m.n), h('span', null, [`VD ${m.vd}`, [m.el, ...(m.el2 || [])].map((e) => O.ELEM[e]?.n).filter(Boolean).join(' / '), m.rel ? 'Relíquia' : m.tipo, m.tam].filter(Boolean).join(' · '))));
  };
  V.ameaca = (m, { full = true } = {}) =>
    h('div', 'rt-entry op-entry op-threat',
      full ? V.threatBanner(m) : null,
      h('div', 'rt-entry-h', h('b', null, m.n), h('span', 'rt-tag', `VD ${m.vd}`), m.el && elems(m.el), m.el2?.length ? elems(m.el2) : null, m.hb && h('span', 'rt-tag hb', 'Criada na mesa'), m.hbw && h('span', 'rt-tag hbw', 'Homebrew'), h('span', 'muted', [m.tam, m.pg && `p. ${m.pg}`, m.src === 'sh' && 'Sobrevivendo ao Horror', m.hbw && m.fonte].filter(Boolean).join(' · '))),
      full && m.hbw && m.autor?.n ? h('p', 'op-credit', 'Criada por ', /^https:\/\//.test(m.autor.link || '') ? h('a', { href: m.autor.link, target: '_blank', rel: 'noopener noreferrer' }, m.autor.n) : h('b', null, m.autor.n), m.autor.extra ? ` · ${m.autor.extra}` : '') : null,
      full && m.x ? h('div', 'op-threat-x', T.prose(m.x)) : null,
      h('div', 'op-statrow',
        ...O.AT.map((a) => h('span', { class: 'op-st', style: { '--c': a.c } }, h('small', null, a.s), h('b', null, m.at?.[{ a: 'agi', f: 'for', i: 'int', p: 'pre', v: 'vig' }[a.id]] ?? '—')))),
      meta([`Defesa ${m.def}`, `PV ${m.pv}`, m.mach && `Machucado ${m.mach}`, m.desl && `Desloc. ${m.desl}`, m.ini && `Iniciativa ${tc(m.ini)}`, m.perc && `Percepção ${tc(m.perc)}`, m.fort && `Fortitude ${tc(m.fort)}`, m.ref && `Reflexos ${tc(m.ref)}`, m.von && `Vontade ${tc(m.von)}`]),
      meta([m.sent && `Sentidos: ${m.sent}`, ...(m.per || []).map((p) => `${p.n} ${tc(p.a)}`)]),
      meta([m.res && `Resistência: ${m.res}`, m.vul && `Vulnerabilidade: ${m.vul}`, m.imu && `Imunidade: ${m.imu}`, m.pp?.[0] && `Presença Perturbadora: DT ${m.pp[0]}, ${m.pp[1]} de dano mental`]),
      m.atk?.length ? h('div', 'op-atks', m.atk.map((a) => h('div', 'op-atk', h('b', null, a.n), h('span', null, `${a.t === 'dist' ? 'Distância' : 'Corpo a corpo'} · ${tc(a.a)} · dano ${a.d}${a.tp ? ' ' + a.tp : ''} · margem ${a.cm}${a.cm < 20 ? '–20' : ''} x${a.m}`)))) : h('p', 'muted', 'Sem ataques diretos.'),
      full && m.hab?.length ? h('div', 'op-habs' + (m.hab.some((a) => a.x) ? ' col' : ''), h('h4', null, 'Habilidades'), m.hab.some((a) => a.x) ? m.hab.map((a) => h('div', 'op-ab', h('b', null, a.n, a.t && h('small', null, ' · ' + a.t)), a.x && h('span', null, a.x))) : m.hab.map((a) => h('span', 'rt-chip', a.n, a.t && h('small', null, ' ' + a.t)))) : null,
      full && m.enig ? h('div', 'op-habs op-enig', h('h4', null, 'Enigma de Medo'), T.prose(m.enig)) : null,
      full && !m.hb && !m.hbw && !m.hab?.some((x) => x.x) ? h('p', 'muted', 'As regras completas das habilidades estão no livro (' + (m.pg ? `p. ${m.pg}` : 'bestiário') + ').') : null,
    );

  V.elems = elems;
  V.syms = syms;
  V.fileImg = fileImg;
  V.srcTag = srcTag;
  V.meta = meta;
  V.skName = skName;
  return V;
}
