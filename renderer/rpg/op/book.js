// Aba Livro de Ordem Paranormal: consulta rápida (origens, classes, rituais, equipamento, condições…) e um resumo
// das regras. Os textos são resumos próprios do app; para o texto completo use o livro.
import * as O from './rules.js';

export function installBook(T, hooks, V) {
  const { h, S, ic, fill } = T;
  const norm = O.norm;

  const table = (head, rows) => h('table', 'op-table', h('tr', null, head.map((x) => h('th', null, x))), rows.map((r) => h('tr', null, r.map((x) => h('td', null, x)))));
  const sec = (title, ...kids) => h('section', 'op-rsec', h('h3', null, title), ...kids);
  const ul = (items) => h('ul', 'op-ul', items.map((x) => h('li', null, x)));

  function rulesView() {
    const R = T.D.regras;
    return h('div', 'rt-entry op-entry op-rules',
      h('div', 'rt-entry-h', h('b', null, 'Resumo das regras'), h('span', 'rt-tag', 'Livro de Regras v1.3')),
      h('p', 'op-lead', 'Um guia de bolso com os números que a mesa usa. É um resumo escrito para o app: nos casos de dúvida, vale o livro.'),
      sec('Testes e perícias', ul([
        'Você rola tantos d20 quanto o valor do atributo e fica com o MAIOR resultado, soma o bônus de treinamento e compara com a dificuldade (DT).',
        'Atributo 0: rola 2d20 e fica com o MENOR. Cada dado a menos a partir daí acrescenta mais um d20 à rolagem (sempre o pior).',
        'Dados extras (de poderes, ajuda ou situação) somam d20 à rolagem; dados a menos tiram.',
        'Treinamento soma +0 (destreinado), +5 (treinado), +10 (veterano) ou +15 (expert).',
        'Algumas perícias só podem ser usadas por quem é treinado (marcadas com ★ na ficha).',
      ])),
      sec('Rodada e ações', table(['Ação', 'O que dá para fazer'], R.acoes.map((a) => [a.n, a.x])), h('p', 'muted', `Manobras: ${R.manobras.join(', ')}.`)),
      sec('Ataque e dano', ul([
        'Ataque corpo a corpo: Luta (Força) contra a Defesa do alvo; à distância: Pontaria (Agilidade). Acertou se o total for igual ou maior que a Defesa.',
        'Corpo a corpo e arremesso somam a Força ao dano.',
        'Crítico: o d20 escolhido cai dentro da margem de ameaça da arma e o ataque acerta. Os DADOS de dano são multiplicados pelo multiplicador (bônus fixos e dados extras não).',
        'Atacar com arma sem proficiência: −2 dados. Atacar à distância um alvo adjacente: −1 dado. Flanquear: +1 dado.',
        'Defesa = 10 + Agilidade + proteção + bônus. Cobertura leve soma 5 de Defesa. Camuflagem leve falha 20% dos ataques; total, 50%.',
      ])),
      sec('Reações', table(['Reação', 'Requisito', 'Efeito'], R.defesa.map((a) => [a.n, a.req, a.x]))),
      sec('Situações', h('div', 'op-grid2', h('div', null, h('h4', null, 'Ao atacar'), table(['Situação', 'Efeito'], R.situ.atq)), h('div', null, h('h4', null, 'Defesa do alvo'), table(['Situação', 'Efeito'], R.situ.def)))),
      sec('Vida, morte e sanidade', ul([
        'Machucado: PV pela metade ou menos. Perturbado: SAN pela metade ou menos (efeito de insanidade na primeira vez na cena).',
        `Dano massivo: ${R.dt.massivo}.`,
        `Morrendo (0 PV): ${R.dt.morrendo}.`,
        `Enlouquecendo (0 SAN): ${R.dt.enlouquecendo}.`,
        'Sangrando: no início do turno, teste de Fortitude DT 20 ou perde 1d6 PV.',
      ])),
      sec('NEX, limite de PE e patentes', h('div', 'op-grid2',
        table(['NEX', 'Limite de PE'], R.nex.map(([n, l]) => [n + '%', l])),
        h('div', null, table(['Patente', 'PP', 'Cat. I', 'II', 'III', 'IV'], O.PATENTES.map((p) => [p.n, p.pp, ...p.it])),
          h('h4', null, 'Pontos de prestígio por missão'), table(['Fato', 'PP'], T.D.equip.pp.map(([a, b]) => [a, (b > 0 ? '+' : '') + b]))))),
      sec('Interlúdio', table(['Ação', 'Efeito'], R.interludio.map((a) => [a.n, a.x]))),
      sec('Elementos', ul(['Sangue oprime Conhecimento, que oprime Energia, que oprime Morte, que oprime Sangue. Medo não tem relação.', ...Object.values(O.UNIOES).map((e) => `${e.n}: união de ${e.de.map((x) => O.ELEM[x].n).join(' e ')}. Não está no livro; o Mestre decide como ela se relaciona com os outros.`), 'Contra uma criatura do elemento que oprime o seu: −2 dados em resistência; do mesmo elemento: +2 dados.'])),
      sec('Equilíbrio de encontros (VD)', h('p', null, R.vd)),
      sec('Efeitos de insanidade (d20)', table(['d20', 'Efeito'], T.D.insanidade.map((x, i) => [i + 1, x]))),
      sec('Regras opcionais', T.D.opcionais.map((o) => h('div', 'op-ab', h('b', null, o.n), h('span', null, o.x)))),
    );
  }

  const CATS = () => {
    const D = T.D;
    const E = D.equip;
    return [
      ['regras', 'Regras', () => [{ n: 'Resumo das regras', _rules: 1 }], (x) => x.n, () => 'Guia rápido', () => rulesView()],
      ['origens', 'Origens', () => D.origens, (o) => o.n, (o) => `${o.sk.map(V.skName).join(' · ')}${o.src === 'sh' ? ' · Sobrevivendo' : ''}`, V.origem],
      ['classes', 'Classes', () => D.classes, (c) => c.n, (c) => (c.src === 'sh' ? 'Sobrevivendo ao Horror' : 'Livro de Regras'), V.classe],
      ['pericias', 'Perícias', () => D.skills, (s) => s.n, (s) => `${O.AT_BY[O.SK_BY[s.id].at].n}${s.tr ? ' · só treinados' : ''}`, (s) => h('div', 'rt-entry op-entry', h('div', 'rt-entry-h', h('b', null, s.n), h('span', 'rt-tag', O.AT_BY[O.SK_BY[s.id].at].s), s.tr ? h('span', 'rt-tag', 'só treinados') : null, s.ca ? h('span', 'rt-tag', 'penalidade de carga') : null), T.prose(s.x))],
      ['poderes', 'Poderes', () => [...D.poderesGerais.filter((p) => !p.hbw).map((p) => ({ ...p, _g: 'Geral' })), ...D.poderesParanormais.filter((p) => !p.hbw).map((p) => ({ ...p, _g: `Paranormal · ${O.ELEM[p.el]?.n || ''}` })), ...D.classes.flatMap((c) => (c.pod || []).map((p) => ({ ...p, _g: `Poder de ${c.n.toLowerCase()}` })))], (p) => p.n, (p) => p._g + (p.req ? ' · ' + p.req : ''), (p) => V.poder({ ...p, el: p._g.startsWith('Parano') ? p.el : '' })],
      ['rituais', 'Rituais', () => D.rituais.filter((r) => !r.hbw), (r) => r.n, (r) => `${r.ci}º círculo · ${O.ritualElems(r)}`, V.ritual],
      ['armas', 'Armas', () => E.armas.filter((w) => !w.hbw), (w) => w.n, (w) => `${w.d} · crít. ${w.c} · cat. ${w.cat}`, V.arma],
      ['protecoes', 'Proteções', () => [...E.protecoes.filter((p) => !p.hbw), ...E.modProt.map((m) => ({ ...m, _mod: 1 }))], (p) => (p._mod ? 'Mod.: ' + p.n : p.n), (p) => (p._mod ? 'Modificação de proteção' : `Defesa +${p.df} · cat. ${p.cat}`), (p) => V.item(p)],
      ['itens', 'Equipamento', () => [...E.geral.flatMap((g) => g.it.filter((i) => !i.hbw).map((i) => ({ ...i, _g: g.g }))), ...E.municao.map((m) => ({ ...m, _g: 'Munição' })), ...E.modAcc.map((m) => ({ ...m, _g: 'Mod. de acessório' })), ...E.modArmas.map((m) => ({ ...m, _g: 'Mod. de arma' }))], (i) => i.n, (i) => i._g + (i.cat != null ? ' · cat. ' + i.cat : ''), V.item],
      ['condicoes', 'Condições', () => D.condicoes, (c) => c.n, (c) => c.k || 'condição', V.cond],
      ['ameacas', 'Ameaças', () => D.ameacas.filter((m) => !m.hbw).sort((a, b) => a.n.localeCompare(b.n)), (m) => m.n, (m) => `VD ${m.vd}${O.ELEM[m.el] ? ' · ' + O.ELEM[m.el].n : ''}${m.tipo ? ' · ' + m.tipo : ''}${m.hb ? ' · da mesa' : m.src === 'sh' ? ' · Sobrevivendo' : ''}`, (m) => V.ameaca(m)],
    ].map(([id, label, get, title, sub, view]) => ({ id, label, get, title, sub, view }));
  };

  // lista com busca + detalhe; serve ao Livro e à aba Homebrew (cada uma com o seu estado e as suas categorias)
  function compendium(body, L, cats, { cls, ph, first, empty, tools, actions }) {
    if (!cats.some((c) => c.id === L.cat)) L.cat = cats[0].id;
    const list = h('div', 'rt-pick-list');
    const detail = h('div', 'rt-pick-detail');
    // várias listas (poderes, proteções, equipamento) são remontadas a cada chamada: o item escolhido é achado pela chave, não pela identidade do objeto
    const keyOf = (c, it) => `${c.id}|${c.title(it)}|${c.sub(it)}`;
    const draw = () => {
      // item recém-salvo: escolhido pelo id
      if (L.selId) {
        const c0 = cats.find((x) => x.id === L.selCat);
        const it0 = c0?.get().find((it) => it.id === L.selId);
        if (it0) L.selKey = keyOf(c0, it0);
        L.selId = '';
      }
      const nq = norm(L.q);
      const use = nq.length >= 2 ? cats.filter((c) => c.id !== first) : cats.filter((c) => c.id === L.cat);
      const res = [];
      for (const c of use) for (const it of c.get()) {
        if (nq.length >= 2 && !norm(c.title(it)).includes(nq) && !(nq.length > 3 && norm(it.x || '').includes(nq))) continue;
        res.push([it, c]);
      }
      fill(list, ...res.slice(0, 300).map(([it, c]) => h('button', { class: 'rt-pick-i' + (L.selKey === keyOf(c, it) ? ' on' : ''), onclick: () => { L.selKey = keyOf(c, it); L.selCat = c.id; draw(); } }, h('b', null, c.title(it)), h('small', null, `${nq.length >= 2 ? c.label + ' · ' : ''}${c.sub(it)}`))), res.length > 300 ? h('div', 'muted', `Mais ${res.length - 300} resultados: refine a busca`) : null, !res.length ? h('div', 'muted', 'Nada encontrado.') : null);
      const c = cats.find((x) => x.id === L.selCat);
      const cur = L.selKey && c ? c.get().find((it) => keyOf(c, it) === L.selKey) : null;
      if (cur) fill(detail, actions?.(c.id, cur), c.view(cur));
      else if (L.cat === first && nq.length < 2) fill(detail, cats.find((x) => x.id === first).view());
      else fill(detail, h('div', 'rt-empty', empty));
    };
    fill(body, h('div', 'rt-livro op-livro ' + cls,
      h('div', 'rt-cats', cats.map((c) => h('button', { class: 'rt-cat' + (L.cat === c.id ? ' on' : ''), onclick: () => { L.cat = c.id; L.q = ''; L.selKey = ''; L.selCat = ''; T.renderTab(); } }, c.label, c.id !== first && h('em', null, c.get().length)))),
      h('div', 'rt-pick',
        h('div', 'rt-pick-top', h('input', { class: 'rt-in grow', placeholder: ph, value: L.q, oninput: (e) => { L.q = e.target.value; draw(); } }), tools?.()),
        h('div', 'rt-pick-body', list, detail))));
    draw();
  }

  hooks.renderLivro = (body) => compendium(body, S.livro, CATS(), { cls: '', ph: 'Buscar no livro…', first: 'regras', empty: 'Ordem Paranormal RPG. Escolha um assunto ao lado ou busque por qualquer palavra.' });

  // ---------------------------------------------------------- Homebrew: conteúdo feito pela comunidade
  // Vem de rpg-op-homebrew.json. Ameaças também aparecem na aba Mestre com a marca "Homebrew".
  // Outras listas do arquivo (rituais, poderes, itens) aparecem aqui sozinhas quando tiverem algo.
  const hbSub = (x) => [x.fonte, x.autor?.n && 'por ' + x.autor.n].filter(Boolean).join(' · ');
  const HB_CATS = () => {
    const D = T.D;
    const H = hooks.homebrew?.() || {};
    const own = T.canHomebrew();
    const arr = (k) => (Array.isArray(H[k]) ? H[k].filter((x) => x && x.n) : []);
    const about = () => h('div', 'rt-entry op-entry op-hbabout',
      h('div', 'rt-entry-h', h('b', null, 'Homebrew'), h('span', 'rt-tag hbw', 'Comunidade')),
      h('p', null, 'Criaturas e regras feitas pela comunidade de Ordem Paranormal. Não fazem parte dos livros oficiais: use se a mesa gostar. Cada item mostra de onde veio e, quando há, quem criou.'),
      h('p', null, 'As ameaças daqui também ficam na aba Mestre, com a marca "Homebrew", prontas para pôr no mapa ou somar a um encontro.'),
      own ? h('p', null, (T.isOwner() ? 'Você é o Mestre' : 'O Mestre liberou o homebrew para você') + ': pode editar qualquer item (inclusive a fonte e o autor), criar novos, esconder os que a mesa não usa, exportar tudo num arquivo e importar o arquivo de outra mesa. As mudanças valem para o grupo inteiro.') : h('p', 'muted', 'Só o Mestre (ou um co-mestre a quem ele liberou) muda o homebrew. Você pode exportar tudo num arquivo.'),
      Object.keys(H.fontes || {}).length ? h('div', 'op-hbfontes', h('h4', null, 'Fontes'), Object.keys(H.fontes).map((f) => h('span', 'rt-chip', f, h('em', null, String(['ameacas', 'rituais', 'poderes', 'itens'].reduce((n, k) => n + arr(k).filter((m) => m.fonte === f).length, 0)))))) : null,
      own && hooks.hiddenHomebrew?.().length ? h('div', 'op-hbfontes', h('h4', null, 'Escondidos pelo Mestre'), hooks.hiddenHomebrew().map((x) => h('span', 'rt-chip', x.it.n, T.btn('rt-link', null, 'trazer de volta', () => hooks.unhideHomebrew(x.rec))))) : null);
    return [
      ['sobre', 'Sobre', () => [], () => '', () => '', about],
      ['ameacas', 'Ameaças', () => D.ameacas.filter((m) => m.hbw).sort((a, b) => a.n.localeCompare(b.n)), (m) => m.n, (m) => `VD ${m.vd}${O.ELEM[m.el] ? ' · ' + O.ELEM[m.el].n : ''} · ${hbSub(m)}`, (m) => V.ameaca(m)],
      (own || arr('rituais').length) && ['rituais', 'Rituais', () => arr('rituais').sort((a, b) => a.n.localeCompare(b.n)), (r) => r.n, (r) => `${r.ci || '?'}º círculo · ${hbSub(r)}`, (r) => V.ritual({ ...r, hbw: 1, img: [] })],
      (own || arr('poderes').length) && ['poderes', 'Poderes', () => arr('poderes').sort((a, b) => a.n.localeCompare(b.n)), (p) => p.n, (p) => [p.el && p.el !== 'geral' ? 'Paranormal' : 'Geral', hbSub(p)].filter(Boolean).join(' · '), (p) => V.poder({ ...p, hbw: 1 })],
      (own || arr('itens').length) && ['itens', 'Itens', () => arr('itens').sort((a, b) => a.n.localeCompare(b.n)), (i) => i.n, (i) => [i.tipo, hbSub(i)].filter(Boolean).join(' · '), (i) => V.item({ ...i, hbw: 1 })],
    ].filter(Boolean).map(([id, label, get, title, sub, view]) => ({ id, label, get, title, sub, view }));
  };
  S.homebrew ||= { cat: 'ameacas', q: '', selKey: '', selCat: '' };
  hooks.renderHomebrew = (body) => compendium(body, S.homebrew, HB_CATS(), { cls: 'op-homebrew', ph: 'Buscar no homebrew…', first: 'sobre', empty: 'Escolha um item ao lado ou busque pelo nome.', tools: hooks.homebrewTools, actions: hooks.homebrewActions });
}
