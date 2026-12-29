// A ficha de Ordem Paranormal (aba Ficha): dossiê do agente, atributos no pentágono, perícias, combate,
// habilidades, rituais, inventário e progressão de NEX.
import * as O from './rules.js';

export function installSheet(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const TABS = [
    ['pericias', 'target', 'Perícias'],
    ['combate', 'swords', 'Combate'],
    ['habil', 'wand', 'Habilidades'],
    ['rituais', 'sparkles', 'Rituais'],
    ['inv', 'shirt', 'Inventário'],
    ['pessoal', 'scroll', 'Pessoal'],
  ];

  // o Mestre passa uma ficha para um jogador (ele passa a jogar com ela) ou a guarda como NPC; os tokens dela vão junto
  function setOwner(c, uid) {
    if (!c || uid === c.uid || (T.isGmUid(uid) && T.isGmUid(c.uid))) return;
    const on = !T.isGmUid(uid) && !T.chars().some((x) => x.uid === uid && x.id !== c.id && x.d.on);
    api.put({ k: 'rpgc', id: c.id, cp: S.cp, uid, d: O.cleanChar({ ...c.d, on, player: T.isGmUid(uid) ? '' : T.userName(uid) }) });
    for (const t of T.recs('rpgk')) if (t.cid === c.id) api.put({ ...t, uid });
    T.note(T.isGmUid(uid) ? `${c.d.name || 'Agente'} agora é um NPC do Mestre` : `${c.d.name || 'Agente'} agora é de ${T.userName(uid)}`, 'sys');
    T.renderTab();
  }

  hooks.renderFicha = (body) => {
    const D = T.D;
    const gm = T.isGm();
    const mine = T.myChars();
    const list = gm ? T.chars() : mine;
    let c = T.charById(S.cid);
    if (!c || !(gm || c.uid === me.id)) c = T.myChar() || list[0] || null;
    S.cid = c?.id || '';
    const head = h('div', 'rt-fhead',
      c && h('button', { class: 'rt-porbtn', title: c.uid === me.id && T.canEditChar(c) ? 'Trocar ou ajustar a imagem' : '', disabled: !(c.uid === me.id && T.canEditChar(c)), onclick: () => T.charImageDialog(c) }, T.portrait(c, 'md')),
      h('select', { class: 'rt-sel', onchange: (e) => { S.cid = e.target.value; T.renderTab(); } }, list.length ? list.map((x) => h('option', { value: x.id, selected: x.id === S.cid }, `${x.d.name || 'Sem nome'}${gm ? ' — ' + (T.isGmUid(x.uid) ? 'NPC' : T.userName(x.uid)) : ''}${x.d.on ? ' ★' : ''}`)) : [h('option', null, '(nenhum agente)')]),
      T.canNewChar() && btn('rt-btn primary', 'plus', 'Novo agente', () => hooks.wizard()),
      T.canNewChar() && btn('rt-btn ghost', 'dices', 'Aleatório', () => hooks.wizard(null, { random: true }), 'Sortear um agente completo pelas regras; você confere antes de criar'),
      gm && c && h('label', 'op-owner', h('span', null, 'Joga com'), h('select', { class: 'rt-sel', title: 'Passar a ficha para um jogador ou manter como NPC', onchange: (e) => setOwner(c, e.target.value) },
        h('option', { value: me.id, selected: T.isGmUid(c.uid) }, 'Mestre (NPC)'),
        api.users().filter((u) => !T.isGmUid(u.id)).map((u) => h('option', { value: u.id, selected: c.uid === u.id }, u.name)))),
      c && c.uid === me.id && T.canEditChar(c) && btn('rt-btn ghost', 'image', c.d.img ? 'Imagem do agente' : 'Adicionar imagem', () => T.charImageDialog(c), 'Escolher a imagem, ver a prévia e ajustar zoom e posição'),
      c && btn('rt-btn ghost', 'download', 'Exportar', () => T.exportChar(c), 'Salvar esta ficha num arquivo (backup)'),
      T.canNewChar() && btn('rt-btn ghost', 'upload', 'Importar', () => T.importCharFile(), 'Criar um agente a partir de um arquivo de backup'),
      c && c.uid === me.id && !c.d.on && btn('rt-btn ghost', 'check', 'Jogar com este', () => { for (const o of mine) if (o.d.on && o.id !== c.id) T.putChar(o, { ...o.d, on: false }); T.putChar(c, { ...c.d, on: true }); T.renderTab(); }),
      c && T.canEditChar(c) && btn('rt-btn ghost danger', 'x', 'Apagar', async () => {
        if (!(await window.askConfirm(`Apagar a ficha de ${c.d.name || 'sem nome'}?\n\nNão dá para desfazer.`, { ok: 'Apagar', danger: true }))) return;
        for (const t of T.recs('rpgk')) if (t.cid === c.id) api.put({ k: 'rpgk', id: t.id, del: true });
        api.put({ k: 'rpgc', id: c.id, cp: S.cp, uid: c.uid, del: true });
        S.cid = '';
        T.renderTab();
      }),
    );
    if (!c) {
      return fill(body, h('div', 'rt-ficha op-ficha', head, h('div', 'op-empty-big',
        h('div', 'op-seal', ic('sparkles', 'md')), h('b', null, 'Você ainda não tem um agente.'),
        ...(T.canNewChar() ? [h('span', null, 'Crie o seu em poucos passos: conceito, origem, classe, atributos, perícias e equipamento. Tudo guiado, no estilo do livro.'),
          btn('rt-btn primary big', 'plus', 'Criar agente', () => hooks.wizard()),
          btn('rt-btn ghost', 'dices', 'Sortear um agente', () => hooks.wizard(null, { random: true })),
          btn('rt-btn ghost', 'upload', 'Importar uma ficha', () => T.importCharFile())] : [T.noCharBox()]))));
    }

    const can = T.canEditChar(c);
    const cur = () => T.charById(c.id)?.d || c.d;
    const save = (patch) => T.putChar(c, { ...cur(), ...patch });
    const full = (patch) => {
      save(patch);
      T.renderTab();
    };
    // quando um poder muda o máximo (PV, PE, SAN), o valor atual sobe junto, como ao subir de NEX
    const withRise = (patch) => {
      const s0 = cur();
      const a = O.maxima(s0);
      const b = O.maxima({ ...s0, ...patch });
      return { ...patch, pv: s0.pv + Math.max(0, b.pv - a.pv), pm: s0.pm + Math.max(0, b.pe - a.pe), san: s0.san + Math.max(0, b.san - a.san) };
    };
    const d = c.d;
    const der = O.derive(d);
    const allFx = O.effectsOf(d);
    const cls = D.classes.find((k) => O.norm(k.n) === O.norm(d.cls)) || D.classes[0];
    const surv = cls.id === 'sobrevivente';
    const pend = surv ? { at: 0, gr: 0, pod: 0 } : O.pending(d, cls);
    const pendN = Math.max(0, pend.at) + Math.max(0, pend.gr) + Math.max(0, pend.pod);
    const infOf = () => T.infos().find((i) => i.char?.id === c.id) || null;
    const srcOf = () => infOf() || { char: c, at: d.at, der, id: '', name: d.name, conds: d.conds, x: 0, y: 0, npc: false };
    const field = (label, node) => h('label', 'rt-f', h('span', null, label), node);
    const inp = (key, props = {}) => h('input', { class: 'rt-in', value: d[key], disabled: !can, onchange: (e) => save({ [key]: props.type === 'number' ? O.int(e.target.value) : e.target.value }), ...props });

    // ---------------------------------------------------------- dossiê (cabeçalho)
    // quem deu o quê: "Calejado +7" para o tipo de bônus pedido
    const via = (k) => der.fx.list.flatMap((e) => e.mods.filter((m) => m.k === k).map((m) => `${e.n} ${m.v > 0 ? '+' : ''}${m.v}`)).join(', ');
    const trilhas = cls.trilhas || [];
    const trilha = trilhas.find((t) => t.id === d.trilha || O.norm(t.n) === O.norm(d.trilha));
    const trilhaOpen = surv ? d.est >= 2 : d.nex >= 10;
    const dossie = h('section', 'op-dossie',
      h('div', 'op-dos-top',
        h('div', { class: 'op-stamp', title: gm ? '' : 'Quem sobe o NEX é o Mestre' }, surv ? h('small', null, 'ESTÁGIO') : h('small', null, 'NEX'), h('b', null, surv ? d.est : d.nex + '%')),
        h('div', 'op-dos-id',
          h('input', { class: 'op-name', value: d.name, maxLength: 60, placeholder: 'Nome do agente', disabled: !can, onchange: (e) => save({ name: e.target.value }) }),
          h('div', 'op-dos-sub',
            h('select', { class: 'rt-sel', title: 'Origem', disabled: !can, onchange: (e) => full({ race: e.target.value }) }, h('option', { value: '' }, 'Origem…'), D.origens.map((o) => h('option', { value: o.n, selected: o.n === d.race }, o.n)), d.race && !D.origens.some((o) => o.n === d.race) && h('option', { value: d.race, selected: true }, d.race)),
            h('select', { class: 'rt-sel', title: 'Classe', disabled: !can, onchange: (e) => full({ cls: e.target.value, trilha: '' }) }, D.classes.map((k) => h('option', { value: k.n, selected: k.id === cls.id }, k.n))),
            h('select', { class: 'rt-sel', title: trilhaOpen ? 'Trilha' : surv ? 'A trilha é escolhida no 2º estágio' : 'A trilha é escolhida em NEX 10%', disabled: !can || !trilhaOpen, onchange: (e) => full({ trilha: e.target.value }) }, h('option', { value: '' }, trilhaOpen ? 'Trilha…' : 'Trilha (NEX 10%)'), trilhas.map((t) => h('option', { value: t.id || O.norm(t.n), selected: t.id === d.trilha || O.norm(t.n) === O.norm(d.trilha) }, t.n))),
            // depois de criada a ficha, só o Mestre sobe ou desce o NEX (ou o estágio)
            gm && h('span', 'op-nex',
              h('label', null, surv ? 'Estágio' : 'NEX'),
              btn('rt-ib', 'minus', null, () => bump(-1), 'Descer um passo'),
              btn('rt-ib', 'plus', null, () => bump(1), surv ? 'Subir um estágio' : 'Subir 5% de NEX'),
            ))),
        pendN > 0 && btn('rt-btn primary pulse', 'sparkles', `Escolhas de NEX (${pendN})`, () => levelDialog(), 'Há aumentos de atributo, graus de treinamento ou poderes para escolher'),
        (!surv && can) && btn('rt-btn ghost', 'sparkles', 'Progressão', () => levelDialog()),
      ),
      h('div', 'op-dos-grid',
        h('div', 'op-pentwrap', U.pentagon({ at: d.at, edit: can, onChange: (id, v) => full({ at: { ...d.at, [id]: O.clamp(v, 0, O.MAX_ATTR) } }), onRoll: (id) => hooks.testAttr(srcOf(), id) })),
        h('div', 'op-vitals',
          ['pv', 'pm', 'san'].map((k) => {
            const vc = U.vital(k, d[k], d[k + 'Max'], (v) => { hooks.setVital({ char: c }, k, v); T.renderTab(); }, { edit: gm || c.uid === me.id });
            const why = via(k === 'pm' ? 'pe' : k);
            if (why) { vc.title = `O máximo inclui: ${why}`; vc.classList.add('fx'); }
            return vc;
          }),
          h('div', 'op-conds', d.conds.map((id) => h('span', { class: 'op-cond' + (can ? ' rm' : ''), title: (D.condicoes.find((x) => x.id === id)?.x || '').slice(0, 300) }, D.condicoes.find((x) => x.id === id)?.n || id,
            can && h('button', { type: 'button', class: 'op-cond-x', title: 'Tirar esta condição', 'aria-label': 'Tirar a condição', onclick: () => full({ conds: cur().conds.filter((x) => x !== id) }) }, '×'))))),
        h('div', 'op-stats',
          stat('Defesa', der.def, `10 + Agi ${d.at.a}${der.dfProt ? ' + proteção ' + der.dfProt : ''}${d.bon.def ? ' + ' + d.bon.def + ' (manual)' : ''}${via('def') ? ' + ' + via('def') : ''}${der.carga.over ? ' − 5 (carga)' : ''}`),
          stat('Deslocamento', der.desl + ' m', `${der.cells} quadrados${via('desl') ? ' · inclui ' + via('desl') : ''}${der.carga.over ? ' (carga: −3 m)' : ''}`),
          stat('Limite de PE', der.lim, `PE que cabem em uma ação por turno${via('lim') ? ' · inclui ' + via('lim') : ''}`),
          stat('DT dos rituais', der.dt, `10 + limite de PE (${der.lim}) + Presença (${d.at.p})`),
          stat('Carga', `${der.carga.used}/${der.carga.max}`, der.carga.over ? 'Sobrecarregado: −5 Defesa e em perícias com carga, −3 m' : '5 x Força (Força 0: 2)', der.carga.over),
          stat('Patente', der.patente.n, `${d.pp} PP · crédito ${d.cred || der.patente.cred}`),
          der.rd ? stat('RD', der.rd, `Redução de dano${via('rd') ? ' · inclui ' + via('rd') : ' física da proteção'}`) : null),
      ),
    );
    function stat(label, val, tip, bad) {
      return U.statTile(label, val, tip, bad);
    }

    // subir / descer NEX (ou estágio): o que sobe de máximo também entra no valor atual
    function bump(dir) {
      const s = cur();
      const k = O.CLS[O.clsId(s)];
      const next = k.surv ? { est: O.clamp(s.est + dir, 1, 5) } : { nex: O.NEX_STEPS[O.clamp(O.nexIndex(s.nex) + dir, 0, 19)] };
      if ((k.surv && next.est === s.est) || (!k.surv && next.nex === s.nex)) return;
      const before = O.maxima(s);
      const after = O.maxima({ ...s, ...next });
      full({ ...next, pv: s.pv + Math.max(0, after.pv - before.pv), pm: s.pm + Math.max(0, after.pe - before.pe), san: s.san + Math.max(0, after.san - before.san) });
      if (dir > 0) T.note(`${s.name || 'Agente'} avançou para ${k.surv ? 'o estágio ' + next.est : 'NEX ' + next.nex + '%'}!`, 'sys');
    }

    // ---------------------------------------------------------- perícias
    function tabPericias() {
      const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
      const row = ([id, n, at, tr]) => {
        const s = der.sk[id];
        const extra = s.fx - s.pen; // efeitos automáticos e carga entram no bônus, mas não no "Outros"
        return h('div', { class: 'op-skr' + (s.grau ? ' trained' : '') + (!s.can ? ' locked' : ''), style: { '--c': O.AT_BY[at].c } },
          h('button', { class: 'op-skr-roll', title: s.can ? `Rolar ${n}` : 'Só pode ser usada por quem é treinado', disabled: !s.can && !gm, onclick: () => hooks.testSkill(c, id, infOf()) }, ic('dices')),
          h('span', 'op-skr-n', n, tr ? h('sup', { title: 'Só treinados' }, '★') : null, s.ca ? h('sup', { title: 'Sofre penalidade de carga' }, '▾') : null, h('small', 'op-skr-at2', O.AT_BY[at].s)),
          h('span', 'op-skr-at', O.AT_BY[at].s),
          h('span', 'op-skr-d', `${s.dice < 1 ? '2' : s.dice}d20${s.dice < 1 ? '↓' : ''}`),
          h('span', { class: 'op-skr-b', title: extra ? `Treino ${sign(5 * s.grau || 0)} · outros ${sign(s.ot)} · ${s.fx ? 'efeitos ' + sign(s.fx) : ''}${s.pen ? ' carga −' + s.pen : ''}` : '' }, sign(s.bonus) || '0'),
          h('select', { class: 'op-skr-tr', title: 'Treino: 0 destreinado, +5 treinado, +10 veterano, +15 expert', disabled: !can, onchange: (e) => full({ sk: { ...cur().sk, [id]: O.int(e.target.value) } }) }, [0, 1, 2, 3].map((g) => h('option', { value: g, selected: s.grau === g }, g ? '+' + 5 * g : '0'))),
          h('input', { class: 'op-skr-ot', type: 'number', min: -30, max: 60, value: s.ot || 0, disabled: !can, title: 'Outros: bônus de itens, poderes ou do Mestre', onchange: (e) => full({ skb: { ...(cur().skb || {}), [id]: O.clamp(O.int(e.target.value), -30, 60) } }) }));
      };
      const head = () => h('div', 'op-skr op-skr-h', h('span'), h('span', null, 'Perícia'), h('span', null, 'Atrib.'), h('span', null, 'Dados'), h('span', null, 'Bônus'), h('span', null, 'Treino'), h('span', null, 'Outros'));
      const half = Math.ceil(O.SK.length / 2);
      return h('div', 'op-skills2',
        h('div', 'op-skcol', head(), O.SK.slice(0, half).map(row)),
        h('div', 'op-skcol', head(), O.SK.slice(half).map(row)),
        h('p', 'muted op-sknote', '★ só treinados · ▾ sofre penalidade de carga · ↓ atributo 0: rola dois d20 e fica com o pior · Treino: 0, +5 (treinado), +10 (veterano), +15 (expert) · Outros: bônus que você anota à mão'));
    }

    // ---------------------------------------------------------- combate
    function tabCombate() {
      const target = T.infos().find((i) => i.id === S.target);
      const ws = O.weaponsOf(d, der);
      const weaponCards = ws.map((w) => {
        const sk = der.sk[w.skill];
        return h('div', 'op-weapon',
          h('div', 'op-w-h', h('b', null, w.n), h('span', 'rt-tag', O.SK_BY[w.skill].n), !w.prof && h('span', 'rt-tag bad', 'sem proficiência')),
          h('div', 'op-w-v', h('span', null, h('small', null, 'Ataque'), h('b', null, `${Math.max(1, w.dice)}d20${w.atk ? (w.atk > 0 ? '+' : '') + w.atk : ''}`)), h('span', null, h('small', null, 'Dano'), h('b', null, `${w.dmgText}${w.dd ? '+' + w.dd + ' dado' : ''}${w.dmgFlat ? (w.dmgFlat > 0 ? '+' : '') + w.dmgFlat : ''}`)), h('span', null, h('small', null, 'Crítico'), h('b', null, `${w.mg < 20 ? w.mg + '–20' : '20'} x${w.mult}`)), h('span', null, h('small', null, 'Tipo'), h('b', null, w.type || '—'))),
          btn('rt-btn primary sm', 'dices', target ? `Atacar ${target.name}` : 'Rolar ataque', () => hooks.attack(srcOf(), w, target), sk.can ? '' : 'Sem treino'));
      });
      const conds = h('div', 'op-condgrid', D.condicoes.map((cd) => {
        const on = d.conds.includes(cd.id);
        return h('button', { class: 'rt-chip' + (on ? ' on' : ''), title: cd.x, disabled: !can, onclick: () => full({ conds: on ? d.conds.filter((x) => x !== cd.id) : [...d.conds, cd.id] }) }, cd.n);
      }));
      return h('div', 'op-combate',
        h('div', 'op-row', btn('rt-btn primary', 'dices', 'Rolar iniciativa', () => hooks.rollInit(srcOf())), h('span', 'muted', `Defesa ${der.def} · Reflexos ${der.sk.reflexos.bonus >= 0 ? '+' : ''}${der.sk.reflexos.bonus} · Fortitude ${der.sk.fortitude.bonus >= 0 ? '+' : ''}${der.sk.fortitude.bonus}`)),
        h('h4', null, 'Armas equipadas'), h('div', 'op-weapons', weaponCards),
        h('p', 'muted', 'Equipe ou desequipe armas no Inventário. O alvo é o token que você marcou com o botão direito no mapa.'),
        h('h4', null, 'Condições'), conds);
    }

    // ---------------------------------------------------------- habilidades e poderes
    // painel dos efeitos automáticos: chave geral, uma chave por efeito e o que cada um muda
    function fxPanel() {
      const toggleAll = (on) => full(withRise({ auto: on ? 1 : 0 }));
      const toggleOne = (key, on) => {
        const off = new Set(cur().fxOff || []);
        on ? off.delete(key) : off.add(key);
        full(withRise({ fxOff: [...off] }));
      };
      const manual = Object.values(d.bon).some((v) => v);
      const total = {};
      for (const e of der.fx.list) for (const m of e.mods) total[m.k] = (total[m.k] || 0) + m.v;
      const ck = (on, disabled, fn, title) => h('button', { type: 'button', class: 'op-ck' + (on ? ' on' : ''), role: 'checkbox', 'aria-checked': on ? 'true' : 'false', disabled, title, onclick: fn }, on ? ic('check') : null);
      return h('section', { class: 'op-fx' + (d.auto === 0 ? ' off' : '') },
        h('div', 'op-fx-h',
          h('div', 'op-fx-t', h('b', null, ic('sparkles'), 'Efeitos automáticos'), h('small', null, 'Origem, poderes e trilha que mudam números da ficha')),
          h('div', { class: 'op-seg op-fx-sw', role: 'group', 'aria-label': 'Cálculo automático' },
            h('button', { type: 'button', class: 'op-segb' + (d.auto !== 0 ? ' on' : ''), disabled: !can, onclick: () => d.auto === 0 && toggleAll(true) }, 'Ligado'),
            h('button', { type: 'button', class: 'op-segb' + (d.auto === 0 ? ' on off' : ''), disabled: !can, onclick: () => d.auto !== 0 && toggleAll(false) }, 'Desligado'))),
        allFx.length
          ? h('div', 'op-fx-list', allFx.map((e) => {
            const dead = e.off || d.auto === 0;
            return h('div', { class: 'op-fxr' + (dead ? ' off' : '') + (e.cond ? ' cond' : '') },
              ck(!e.off, !can || d.auto === 0, () => toggleOne(e.key, e.off), e.off ? 'Aplicar este efeito' : 'Não aplicar este efeito'),
              h('div', 'op-fxr-t', h('b', null, e.n), h('small', null, e.src + (e.count > 1 ? ` · x${e.count}` : ''))),
              h('div', 'op-fxr-m', e.mods.length ? e.mods.map((m) => h('span', { class: 'op-fx-chip', title: m.why }, O.modText(m))) : null, e.cond ? h('em', null, e.cond) : null));
          }))
          : h('p', 'muted', 'Nenhum poder ou origem desta ficha muda números sozinho.'),
        d.auto !== 0 && Object.keys(total).length
          ? h('div', 'op-fx-sum', h('span', null, 'Soma aplicada'), Object.entries(total).map(([k, v]) => h('b', null, O.modText({ k, v }))))
          : null,
        h('details', 'op-fx-how',
          h('summary', null, 'Como funciona'),
          h('p', null, 'A ficha soma sozinha o que esses poderes dão. Desligue um efeito (ou tudo) se a mesa decidiu outra coisa ou se você já somou o bônus à mão.'),
          manual && allFx.length ? h('p', 'op-note', 'Você tem ajustes manuais na aba Pessoal: se algum deles já é um destes bônus, zere o ajuste ou desligue o efeito para não contar duas vezes.') : null,
          h('p', null, 'Ficam de fora os efeitos que dependem de escolha, de uma ação ou do momento (Ataque Especial, dados extras, bônus temporários).')));
    }
    function tabHabil() {
      const parts = [fxPanel()];
      const origin = d.pod.find((p) => p.k === 'origem');
      if (origin) parts.push(abil('Origem', origin.n, origin.x, fxTag(origin.n)));
      const have = (nex) => (surv ? nex <= d.est : nex <= d.nex);
      if (surv) {
        for (const [st, n, x] of cls.hab) if (have(+st)) parts.push(abil(`Estágio ${st}`, n, x));
        if (trilha) for (const [st, n, x] of trilha.p) if (have(+st)) parts.push(abil(`Trilha ${trilha.n} · estágio ${st}`, n, x));
      } else {
        for (const a of cls.hab) if (have(a.nex)) parts.push(abil(`${cls.n} · NEX ${a.nex}%`, a.n, a.x));
        for (const g of cls.gen || []) parts.push(abil(cls.n, g.n, g.x));
        if (trilha) for (const p of trilha.p) if (have(p.nex)) parts.push(abil(`Trilha ${trilha.n} · NEX ${p.nex}%`, p.n, p.x));
        const next = Object.keys(cls.nex).map(Number).find((n) => n > d.nex);
        if (next) parts.push(h('p', 'muted', `Próximo ganho em NEX ${next}%: ${cls.nex[next].join(', ')}`));
      }
      const chosen = d.pod.filter((p) => p.k !== 'origem');
      parts.push(h('h4', null, 'Poderes escolhidos'));
      if (chosen.length) for (const p of chosen) parts.push(h('div', 'op-ab own', h('div', null, h('b', null, p.n), p.k && h('span', 'rt-tag', p.k), fxTag(p.n)), h('span', null, p.x), can && btn('rt-ib', 'x', null, () => full({ pod: d.pod.filter((x) => x !== d.pod.find((y) => y.n === p.n && y.k === p.k)) }))));
      else parts.push(h('p', 'muted', 'Nenhum poder escolhido ainda.'));
      if (can) parts.push(h('div', 'op-row',
        btn('rt-btn primary', 'plus', 'Adicionar poder', () => addPower()),
        btn('rt-btn ghost', 'pencil', 'Poder livre', () => customPower())));
      return h('div', 'op-habil', parts);
    }
    const abil = (src, name, text, tag) => h('div', 'op-ab', h('div', null, h('b', null, name), h('small', null, src), tag), h('span', null, text));
    // selo "muda a ficha" nos poderes que têm efeito automático
    const fxTag = (name) => {
      const e = allFx.find((x) => x.key === O.fxKey(name));
      if (!e) return null;
      const live = d.auto !== 0 && !e.off && e.mods.length;
      return h('span', { class: 'op-fx-tag' + (live ? '' : ' off'), title: live ? e.mods.map((m) => m.why).join(' · ') : 'Efeito automático desligado ou sem condição' }, ic('sparkles'), live ? e.mods.map(O.modText).join(', ') : 'sem efeito agora');
    };
    // avisa o que o poder recém-adicionado mudou na ficha (ou por que não mudou)
    function fxToast(e) {
      if (!e) return;
      if (d.auto === 0) return api.toast(`${e.n} muda a ficha, mas o cálculo automático está desligado`);
      if (e.off) return;
      if (e.cond && !e.mods.length) return api.toast(`${e.n}: ${e.cond}`);
      api.toast(`${e.n} (${e.src}) aplicado: ${e.mods.map(O.modText).join(', ')}`);
    }
    function addPower() {
      const items = [
        ...(cls.pod || []).map((p) => ({ ...p, _k: 'classe', _g: `Poder de ${cls.n.toLowerCase()}` })),
        ...D.poderesGerais.map((p) => ({ ...p, _k: 'geral', _g: 'Poder geral' })),
        ...D.poderesParanormais.map((p) => ({ ...p, _k: 'paranormal', _g: `Paranormal · ${O.ELEM[p.el]?.n || 'Geral'}` })),
      ];
      U.picker({
        title: 'Adicionar poder', items, label: (p) => p.n, sub: (p) => `${p._g}${p.req ? ' · ' + p.req : ''}${O.reqUnmet(cur(), p, D).length ? ' · ⚠ requisito' : ''}`, view: (p) => { const um = O.reqUnmet(cur(), p, D); return h('div', null, V.poder({ ...p, el: p._k === 'paranormal' ? p.el : '' }), um.length ? h('p', 'rt-tag bad', 'Falta para cumprir o requisito: ' + um.join(', ') + '. O Mestre decide se vale.') : null); },
        filters: [['', 'Todos', null], ['classe', `De ${cls.n}`, (p) => p._k === 'classe'], ['geral', 'Gerais', (p) => p._k === 'geral'], ['paranormal', 'Paranormais', (p) => p._k === 'paranormal']],
        onPick: (p) => {
          const patch = { pod: [...cur().pod, { n: p.n, k: p._k, x: p.x || '' }] };
          if (p._k === 'classe' && pend.pod > 0) patch.up = { ...cur().up, pod: cur().up.pod + 1 };
          full(withRise(patch));
          fxToast(O.effectsOf({ ...cur(), ...patch }).find((e) => e.key === O.fxKey(p.n)));
          if (p._k === 'paranormal') T.note(`${d.name || 'Agente'} recebeu o poder paranormal ${p.n}: perde SAN conforme o Mestre decidir.`, 'sys');
        },
      });
    }
    function customPower() {
      const v = { n: '', x: '' };
      const m = T.modal('Poder livre', h('div', 'rt-wiz',
        h('p', 'muted', 'Anote um poder que não está na lista (de item, ritual ou decisão da mesa).'),
        h('input', { class: 'rt-in', placeholder: 'Nome', maxLength: 60, oninput: (e) => (v.n = e.target.value) }),
        h('textarea', { class: 'rt-in', rows: 4, maxLength: 400, placeholder: 'O que ele faz', oninput: (e) => (v.x = e.target.value) }),
        btn('rt-btn primary', 'check', 'Adicionar', () => { if (!v.n.trim()) return api.toast('Dê um nome ao poder'); m.close(); full({ pod: [...cur().pod, { n: v.n.trim(), k: 'livre', x: v.x.trim() }] }); })));
    }

    // ---------------------------------------------------------- rituais
    function tabRituais() {
      const known = d.rit.map((n) => D.rituais.find((r) => r.n === n)).filter(Boolean);
      const entitle = O.ritualEntitle(d);
      const maxC = O.maxCircle(d);
      const cards = known.map((r) => {
        const dt = O.ritualDt(d, der, r);
        const warn = r.ci > maxC;
        return h('div', { class: 'op-ritual', style: { '--c': O.ELEM[r.el[0]]?.c } },
          h('div', 'op-r-h', O.ritualImgs(r)[0] ? h('img', { class: 'op-card-sym', src: O.ritualImgs(r)[0], alt: '', loading: 'lazy' }) : r.symf ? V.fileImg(r.symf, r.symu, 'op-card-sym', r.n) : null, h('b', null, r.n), h('span', 'rt-tag', `${r.ci}º círculo`), V.elems(r.el), V.srcTag(r), warn && h('span', 'rt-tag bad', 'acima do seu círculo')),
          h('div', 'op-r-m', [`${O.ritualCost(r)} PE`, `DT ${dt}`, r.ex, r.al, r.du, r.re && `Resistência: ${r.re}`].filter(Boolean).map((x) => h('span', null, x))),
          h('p', null, r.x),
          h('div', 'op-row',
            btn('rt-btn primary sm', 'sparkles', `Conjurar (${O.ritualCost(r)} PE)`, () => hooks.castDialog(c, infOf(), r), 'Abre a janela de conjurar: forma, custo, DT e o que sobra de PE'),
            (r.dis || r.ver) && h('small', 'muted', [r.dis && `discente +${r.dis} PE`, r.ver && `verdadeiro +${r.ver} PE`].filter(Boolean).join(' · ')),
            can && btn('rt-chip danger', 'x', 'Esquecer', () => full({ rit: d.rit.filter((n) => n !== r.n) }))));
      });
      return h('div', 'op-rituais',
        h('div', 'op-row', h('span', 'muted', `${known.length} ritual(is) · você lança até o ${maxC}º círculo · limite de ${der.lim} PE por turno${entitle ? ` · Escolhido pelo Outro Lado: ${Math.min(known.length, entitle)}/${entitle} da classe` : ''}`),
          can && btn('rt-btn primary', 'plus', 'Aprender ritual', () => learnRitual())),
        cards.length ? cards : h('div', 'rt-empty', 'Nenhum ritual conhecido. Ocultistas começam com 3; outras classes aprendem com poderes.'));
    }
    function learnRitual() {
      U.picker({
        title: 'Aprender ritual', items: D.rituais, label: (r) => r.n, sub: (r) => `${r.ci}º círculo · ${O.ritualElems(r)}`, view: (r) => V.ritual(r), pickLabel: 'Aprender',
        filters: [['', 'Todos os círculos', null], ...[1, 2, 3, 4].map((n) => [String(n), `${n}º círculo`, (r) => r.ci === n]), ...Object.entries(O.ELEM).map(([k, v]) => [k, v.n, (r) => r.el.includes(k)])],
        onPick: (r) => {
          if (cur().rit.includes(r.n)) return api.toast('Você já conhece esse ritual');
          const maxC = O.maxCircle(cur());
          if (r.ci > maxC && !gm) return api.toast(`Você ainda não lança rituais de ${r.ci}º círculo`);
          full({ rit: [...cur().rit, r.n] });
        }, keep: true,
      });
    }

    // ---------------------------------------------------------- inventário
    function tabInv() {
      const cnt = U.catCount(d.inv);
      const lim = der.patente.it;
      const bar = h('div', 'op-carga' + (der.carga.over ? ' over' : ''), h('i', { style: { width: Math.min(100, (100 * der.carga.used) / Math.max(1, der.carga.max)) + '%' } }), h('em', null, `Carga ${der.carga.used}/${der.carga.max} espaços`));
      const rows = d.inv.map((it, i) => {
        const set = (patch) => full({ inv: d.inv.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
        const mods = it.k === 'a' ? O.MOD_WEAPON : it.k === 'p' ? O.MOD_PROT : null;
        return h('div', 'op-item' + (it.eq ? ' eq' : ''),
          it.k !== 'i' ? h('label', { class: 'op-eq', title: it.k === 'a' ? 'Empunhando' : 'Vestindo' }, h('input', { type: 'checkbox', checked: !!it.eq, disabled: !can, onchange: (e) => set({ eq: e.target.checked ? 1 : 0 }) }), it.k === 'a' ? 'Empunha' : 'Veste') : h('span', 'op-eq'),
          it.img && h('button', { type: 'button', class: 'o2-itpic', title: 'Ver a imagem', onclick: () => T.modal(it.n, h('div', 'rt-wiz o2-itview', V.fileImg(it.img, api.gm(), '', it.n), it.x ? h('p', null, it.x) : null)) }, V.fileImg(it.img, api.gm(), '', '')),
          h('div', 'op-item-n', h('b', null, it.n), h('small', null, [it.cat && it.cat !== '—' && `Cat. ${it.cat}`, it.k === 'a' && `${it.d} · crít. ${it.c}${it.t ? ' · ' + it.t : ''}`, it.k === 'p' && `Defesa +${it.df}`, ...(it.mods || [])].filter(Boolean).join(' · ')), it.x && h('em', null, it.x)),
          T.stepper(it.q, (v) => set({ q: O.clamp(v, 1, 999) }), 'Quantidade'),
          h('span', 'op-item-e', h('input', { class: 'rt-in sm', type: 'number', min: 0, step: 1, value: it.e, disabled: !can, title: 'Espaços', onchange: (e) => set({ e: O.clamp(+e.target.value || 0, 0, 20) }) }), h('small', null, 'esp.')),
          mods && can && btn('rt-chip', 'wand', 'Modificar', () => modsDialog(i, mods)),
          can && btn('rt-ib', 'x', null, () => full({ inv: d.inv.filter((_, j) => j !== i) }), 'Remover'));
      });
      return h('div', 'op-inv-tab',
        h('div', 'op-lims', ['I', 'II', 'III', 'IV'].map((cc, i) => h('span', { class: 'op-lim' + (cnt[i] > lim[i] ? ' bad' : ''), title: 'Itens dessa categoria que a patente permite' }, `Cat. ${cc}: ${cnt[i]}/${lim[i]}`))),
        bar,
        h('div', 'op-row', can && btn('rt-btn primary', 'plus', 'Adicionar do livro', () => addItem()), can && btn('rt-btn ghost', 'pencil', 'Item livre', () => customItem()), can && T.arsenalBtn?.(c)),
        d.inv.length ? rows : h('div', 'rt-empty', 'Mochila vazia.'));
    }
    function addItem() {
      const cat = U.catalog();
      const groups = [...new Set(cat.map((x) => x.group))];
      U.picker({
        title: 'Adicionar item', items: cat, label: (x) => x.n, sub: (x) => `${x.group} · Cat. ${x.cat ?? '—'} · ${x.sub}`,
        view: (x) => (x.kind === 'a' ? V.arma(x) : V.item(x)), keep: true,
        filters: [['', 'Tudo', null], ...groups.map((g) => [g, g, (x) => x.group === g])],
        onPick: (x) => {
          const inv = cur().inv;
          const ex = inv.find((i) => i.n === x.n && i.k === 'i');
          full({ inv: ex ? inv.map((i) => (i === ex ? { ...i, q: i.q + 1 } : i)) : [...inv, U.toItem(x)] });
          api.toast(`${x.n} na mochila`);
        },
      });
    }
    function customItem() {
      const v = { n: '', e: 1, cat: '0' };
      const m = T.modal('Item livre', h('div', 'rt-wiz',
        h('input', { class: 'rt-in', placeholder: 'Nome do item', maxLength: 60, oninput: (e) => (v.n = e.target.value) }),
        h('div', 'op-row', h('label', 'rt-f inline', h('span', null, 'Espaços'), h('input', { class: 'rt-in sm', type: 'number', min: 0, value: 1, oninput: (e) => (v.e = +e.target.value || 0) })),
          h('select', { class: 'rt-sel', onchange: (e) => (v.cat = e.target.value) }, ['0', 'I', 'II', 'III', 'IV'].map((x) => h('option', { value: x }, `Categoria ${x}`)))),
        btn('rt-btn primary', 'check', 'Adicionar', () => { if (!v.n.trim()) return api.toast('Dê um nome ao item'); m.close(); full({ inv: [...cur().inv, { n: v.n.trim(), q: 1, e: v.e, cat: v.cat, eq: 0, k: 'i' }] }); })));
    }
    function modsDialog(i, all) {
      const it = cur().inv[i];
      const have = new Set(it.mods || []);
      const info = it.k === 'a' ? D.equip.modArmas : D.equip.modProt;
      const m = T.modal(`Modificações de ${it.n}`, h('div', 'rt-wiz',
        h('p', 'muted', 'Marque as modificações que o item recebeu (máximo de 6). Certeira, cruel, perigosa e outras já entram nas contas.'),
        h('div', 'op-chips big', all.map((n) => h('button', { class: 'op-chip' + (have.has(n) ? ' on' : ''), title: info.find((x) => x.n === n)?.x || '', onclick: () => { have.has(n) ? have.delete(n) : have.size < 6 && have.add(n); m.close(); full({ inv: cur().inv.map((x, j) => (j === i ? { ...x, mods: [...have] } : x)) }); modsDialog(i, all); } }, n)))));
    }

    // ---------------------------------------------------------- pessoal
    function tabPessoal() {
      const ta = (key, label) => field(label, h('textarea', { class: 'rt-in', rows: 4, maxLength: 4000, value: d[key], disabled: !can, onchange: (e) => save({ [key]: e.target.value }) }));
      const bon = (key, label) => h('label', 'rt-f inline', h('span', null, label), T.stepper(d.bon[key], (v) => full({ bon: { ...d.bon, [key]: O.clamp(v, -30, 60) } })));
      return h('div', 'op-pessoal',
        h('div', 'op-grid2', field('Jogador', inp('player', { maxLength: 60, placeholder: T.userName(c.uid) })), field('Crédito', inp('cred', { maxLength: 20, placeholder: der.patente.cred }))),
        h('div', 'op-grid2', ta('apar', 'Aparência'), ta('pers', 'Personalidade'), ta('hist', 'Histórico'), ta('obj', 'Objetivo')),
        ta('notes', 'Anotações'),
        h('h4', null, 'Patente'),
        h('div', 'op-row', h('label', 'rt-f inline', h('span', null, 'Pontos de prestígio (PP)'), T.stepper(d.pp, (v) => full({ pp: O.clamp(v, 0, 9999) }))), h('span', 'muted', `${der.patente.n}: ${der.patente.it.map((n, i) => `cat. ${['I', 'II', 'III', 'IV'][i]} ${n}`).join(' · ')}. Próxima: ${O.PATENTES.find((p) => p.pp > d.pp)?.n || '—'} (${O.PATENTES.find((p) => p.pp > d.pp)?.pp ?? ''} PP)`)),
        h('h4', null, 'Ajustes manuais'),
        h('p', 'muted', 'Para bônus de poderes e itens que a ficha não calcula sozinha.'),
        h('div', 'op-row', bon('def', 'Defesa'), bon('pv', 'PV máx.'), bon('pe', 'PE máx.'), bon('san', 'SAN máx.'), bon('desl', 'Desloc. (m)')));
    }

    // ---------------------------------------------------------- progressão (NEX)
    function levelDialog() {
      const s = cur();
      const k = D.classes.find((x) => O.norm(x.n) === O.norm(s.cls)) || cls;
      const e = O.entitled(k, s.nex);
      const pd = { at: e.at - s.up.at, gr: e.gr - s.up.gr, pod: e.pod - s.up.pod };
      const next = Object.keys(k.nex).map(Number).find((n) => n > s.nex);
      const box = h('div', 'rt-wiz op-level');
      const m = T.modal('Progressão de NEX', box, { wide: true });
      const redraw = () => { m.close(); levelDialog(); };
      const parts = [];
      parts.push(h('p', null, h('b', null, `NEX ${s.nex}%`), ` · limite de ${der.lim} PE por turno · ${s.nex < 99 ? 'cada missão bem-sucedida costuma render +5% de NEX' : 'NEX máximo'}`));
      if (next) parts.push(h('p', 'muted', `Em NEX ${next}%: ${k.nex[next].join(', ')}.`));
      // aumento de atributo
      if (pd.at > 0) parts.push(h('div', 'op-lv', h('h4', null, `Aumento de atributo (${pd.at})`), h('div', 'op-chips big', O.AT.map((a) => h('button', { class: 'op-chip', style: { '--c': a.c }, disabled: s.at[a.id] >= O.MAX_ATTR, onclick: () => { full({ at: { ...cur().at, [a.id]: cur().at[a.id] + 1 }, up: { ...cur().up, at: cur().up.at + 1 } }); redraw(); } }, `${a.n} ${s.at[a.id]} → ${Math.min(5, s.at[a.id] + 1)}`)))));
      // grau de treinamento
      if (pd.gr > 0) {
        const target = s.up.gr + 2; // 1º evento: treinado -> veterano; 2º: veterano -> expert
        const qty = O.int(/escolha (\d+) \+ Int/i.exec((k.gen || []).find((g) => /Grau de Treinamento/i.test(g.n))?.x || '')?.[1], 2) + s.at.i;
        const eligible = O.SK.filter(([id]) => (s.sk[id] || 0) === target - 1);
        const pick = new Set();
        parts.push(h('div', 'op-lv', h('h4', null, `Grau de treinamento: escolha até ${qty} perícia(s) para subir para ${O.GRAUS[target]}`),
          eligible.length ? h('div', 'op-chips big', eligible.map(([id, n, at]) => h('button', { class: 'op-chip', style: { '--c': O.AT_BY[at].c }, onclick: (ev) => { pick.has(id) ? pick.delete(id) : pick.size < qty && pick.add(id); ev.currentTarget.classList.toggle('on', pick.has(id)); } }, n))) : h('p', 'muted', 'Nenhuma perícia no grau anterior.'),
          btn('rt-btn primary', 'check', 'Aplicar', () => { const sk = { ...cur().sk }; for (const id of pick) sk[id] = target; full({ sk, up: { ...cur().up, gr: cur().up.gr + 1 } }); redraw(); })));
      }
      if (pd.pod > 0) parts.push(h('div', 'op-lv', h('h4', null, `Poder de ${k.n.toLowerCase()} (${pd.pod})`), btn('rt-btn primary', 'plus', 'Escolher poder', () => { m.close(); addPower(); })));
      if (!(pd.at > 0 || pd.gr > 0 || pd.pod > 0)) parts.push(h('p', 'rt-empty', 'Nada a escolher agora. Os ganhos automáticos aparecem na aba Habilidades.'));
      parts.push(h('div', 'op-row', gm ? btn('rt-btn ghost', 'plus', 'Subir 5% de NEX', () => { m.close(); bump(1); setTimeout(levelDialog, 50); }) : h('small', 'muted', 'Quem sobe o NEX é o Mestre.'), btn('rt-btn ghost', 'x', 'Fechar', () => m.close())));
      box.append(...parts);
    }
    hooks.levelDialog = levelDialog;

    // ---------------------------------------------------------- montagem
    const tabs = { pericias: tabPericias, combate: tabCombate, habil: tabHabil, rituais: tabRituais, inv: tabInv, pessoal: tabPessoal };
    const cur2 = tabs[S.opTab] ? S.opTab : 'pericias';
    const tabBar = h('div', 'op-tabs', TABS.map(([id, icn, label]) => h('button', { class: 'op-tab' + (id === cur2 ? ' on' : ''), onclick: () => { S.opTab = id; T.renderTab(); } }, ic(icn), label)));
    const fxLine = allFx.length
      ? h('button', { type: 'button', class: 'op-fxline' + (d.auto === 0 ? ' off' : ''), title: 'Ver e ajustar os efeitos automáticos', onclick: () => { S.opTab = 'habil'; T.renderTab(); } },
        ic('sparkles'),
        d.auto === 0
          ? h('span', null, 'Cálculo automático de poderes desligado')
          : [h('b', null, 'Aplicado na ficha:'), ...(der.fx.list.length ? der.fx.list.map((e) => h('span', 'op-fx-chip', `${e.n}: ${e.mods.filter((m) => !m.k.startsWith('sk:') || true).map(O.modText).join(', ')}`)) : [h('span', null, 'nenhum efeito ligado')])])
      : null;
    fill(body, h('div', 'rt-ficha op-ficha', head, dossie, fxLine, tabBar, h('div', 'op-pane', tabs[cur2]())));
    if (!can) body.querySelector('.op-ficha')?.classList.add('readonly');
  };
}
