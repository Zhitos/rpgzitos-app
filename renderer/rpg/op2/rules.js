// Ordem 2 (Ordem Paranormal RPG II, playtests alpha, beta e gamma): regras puras, sem tela.
// Teste = dado do atributo + dado da perícia (d4 a d12), soma contra DT 7. Crítico, falha crítica, passos,
// dados extras (rola até 4, soma os 3 maiores), dado de pavor, rolagem alta (RA) e baixa (RB).
// Os textos de descrição são resumos com palavras nossas; as regras completas estão nos playtests da Jambô.
export const STEPS = [4, 6, 8, 10, 12];
export const DT = 7;
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const int = (v, def = 0) => (Number.isFinite(+v) ? Math.trunc(+v) : def);
export const rid = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
export const die = (s) => {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return 1 + (a[0] % s);
};
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const AT = [
  { id: 'fis', n: 'Físico', s: 'FIS', c: '#c0533a', x: 'Força, coordenação, velocidade e fôlego.' },
  { id: 'men', n: 'Mente', s: 'MEN', c: '#3f7fbf', x: 'Raciocínio, estudo e percepção.' },
  { id: 'emo', n: 'Emoção', s: 'EMO', c: '#a35bbf', x: 'Força de vontade, presença social e instinto.' },
];
export const AT_BY = Object.fromEntries(AT.map((a) => [a.id, a]));
export const AT_SCALE = { 4: 'abaixo da média', 6: 'média humana', 8: 'acima da média', 10: 'entre os melhores da região', 12: 'ápice humano', 20: 'sobre-humano (paranormal)' };
export const SK_SCALE = { 4: 'destreinado', 6: 'treinado', 8: 'especialista', 10: 'mestre', 12: 'grão-mestre', 20: 'sobre-humano (paranormal)' };

export const PERFIS = [
  { id: 'executor', n: 'Executor', x: 'Age primeiro e pensa depois; insiste até conseguir.' },
  { id: 'analista', n: 'Analista', x: 'Observa e se prepara antes de agir, e então age com precisão.' },
  { id: 'vigilante', n: 'Vigilante', x: 'Sempre atento: aproveita brechas, reage rápido e decide sob pressão.' },
];
export const PATAMARES = [['ini', 'Iniciante', 0], ['vet', 'Veterano', 1], ['eli', 'Elite', 2], ['len', 'Lenda', 3]];

// Perícias. "sp" = perícia com especialidades (cada uma tem o seu dado).
// Cenário moderno (lista do playtest gamma) e medieval, "Contos da Vigília" (playtest beta).
const S = (id, n, at, x, sp) => ({ id, n, at, x, ...(sp ? { sp } : {}) });
export const SETTINGS = {
  mod: {
    id: 'mod',
    n: 'Moderno',
    skills: [
      S('acrobacia', 'Acrobacia', 'fis', 'Ginástica, parkour, equilíbrio, esquivar.'),
      S('aptidao', 'Aptidão', 'men', 'Conhecimento de um campo.', [['artes', 'Artes'], ['atualidades', 'Atualidades'], ['burocracia', 'Burocracia'], ['exatas', 'Exatas'], ['humanas', 'Humanas'], ['tatica', 'Tática']]),
      S('atletismo', 'Atletismo', 'fis', 'Correr, saltar, escalar, nadar.'),
      S('carisma', 'Carisma', 'emo', 'Convencer com argumentos, lábia e simpatia.'),
      S('crime', 'Crime', 'fis', 'Furtar, abrir fechaduras, falsificar.'),
      S('disciplina', 'Disciplina', 'emo', 'Estudar, meditar, aguentar sustos e traumas.'),
      S('enganacao', 'Enganação', 'emo', 'Mentir, disfarçar-se, seduzir.'),
      S('furtividade', 'Furtividade', 'fis', 'Esconder-se, andar sem ser notado.'),
      S('inspecionar', 'Inspecionar', 'men', 'Documentos, vestígios, evidências.'),
      S('intimidar', 'Intimidar', 'emo', 'Assustar e coagir.'),
      S('intuicao', 'Intuição', 'emo', 'Sexto sentido sobre pessoas e lugares.'),
      S('luta', 'Luta', 'fis', 'Ataques corpo a corpo.'),
      S('maquinas', 'Máquinas', 'men', 'Operar e consertar máquinas, dirigir.'),
      S('medicina', 'Medicina', 'men', 'Primeiros socorros, tratamentos, necropsia.'),
      S('ocultismo', 'Ocultismo', 'men', 'Saber sobre o paranormal.'),
      S('percepcao', 'Percepção', 'men', 'Ver, ouvir, farejar, revistar.'),
      S('pontaria', 'Pontaria', 'fis', 'Armas de disparo e de arremesso.'),
      S('sobrevivencia', 'Sobrevivência', 'men', 'Acampar, rastrear, lidar com animais.'),
      S('tecnologia', 'Tecnologia', 'men', 'Dispositivos e redes; hackear.'),
      S('vigor', 'Vigor', 'fis', 'Fôlego, venenos, aguentar ferimentos.'),
    ],
  },
  vig: {
    id: 'vig',
    n: 'Medieval (Contos da Vigília)',
    skills: [
      S('acrobacia', 'Acrobacia', 'fis', 'Movimentos ágeis, equilíbrio, esquivar.'),
      S('animais', 'Animais', 'emo', 'Manejar e acalmar animais, cavalgar.'),
      S('aptidao', 'Aptidão', 'men', 'Conhecimento de um campo. Erudição d6+ = sabe ler.', [['artes', 'Artes'], ['erudicao', 'Erudição'], ['folclore', 'Folclore'], ['guerra', 'Guerra'], ['nobreza', 'Nobreza'], ['religiao', 'Religião']]),
      S('atletismo', 'Atletismo', 'fis', 'Correr, escalar, nadar, remar, saltar.'),
      S('bruxaria', 'Bruxaria', 'men', 'Saber sobre magia e o paranormal.'),
      S('crime', 'Crime', 'fis', 'Furtar, abrir fechaduras, falsificar pergaminhos.'),
      S('disciplina', 'Disciplina', 'emo', 'Estudar, meditar, aguentar sustos e traumas.'),
      S('enganacao', 'Enganação', 'emo', 'Mentir, disfarçar-se, espalhar boatos.'),
      S('furtividade', 'Furtividade', 'fis', 'Esconder-se, emboscar.'),
      S('inspecionar', 'Inspecionar', 'men', 'Selos, pergaminhos, evidências.'),
      S('intimidar', 'Intimidar', 'emo', 'Assustar e coagir.'),
      S('intuicao', 'Intuição', 'emo', 'Sexto sentido sobre pessoas e lugares.'),
      S('luta', 'Luta', 'fis', 'Ataques corpo a corpo.'),
      S('medicina', 'Medicina', 'men', 'Primeiros socorros, ervas, tratamentos.'),
      S('oficio', 'Ofício', 'men', 'Fabricar e consertar.', [['alquimia', 'Alquimia'], ['carpintaria', 'Carpintaria'], ['metalurgia', 'Metalurgia']]),
      S('percepcao', 'Percepção', 'men', 'Ver, ouvir, farejar, revistar.'),
      S('persuasao', 'Persuasão', 'emo', 'Convencer com retórica.'),
      S('pontaria', 'Pontaria', 'fis', 'Arcos, bestas e arremessos.'),
      S('sobrevivencia', 'Sobrevivência', 'men', 'Acampar, rastrear, guiar-se pelas estrelas.'),
      S('vigor', 'Vigor', 'fis', 'Fôlego, venenos, aguentar ferimentos.'),
    ],
  },
};
// O playtest gamma mudou o nome de três perícias do cenário moderno. Fichas, pontos de interesse e criaturas
// guardados com o nome antigo (ou vindos do outro cenário) continuam valendo pelo par equivalente.
const EQUIV = { persuasao: 'carisma', carisma: 'persuasao', pesquisa: 'inspecionar', intimidacao: 'intimidar' };
export const settingOf = (id) => SETTINGS[id] || SETTINGS.mod;
// lista plana de "chaves" de perícia de uma ficha: 'luta', 'aptidao:artes'…
export function skillRows(set) {
  const out = [];
  for (const s of settingOf(set).skills) {
    if (s.sp) for (const [k, n] of s.sp) out.push({ key: `${s.id}:${k}`, base: s, n: `${s.n} (${n})`, sp: n, at: s.at });
    else out.push({ key: s.id, base: s, n: s.n, at: s.at });
  }
  return out;
}
// a chave da perícia como ela se chama neste cenário
export function canonKey(set, key) {
  const has = (k) => settingOf(set).skills.some((s) => s.id === k);
  return !has(String(key).split(':')[0]) && has(EQUIV[key]) ? EQUIV[key] : key;
}
export const sameSkill = (a, b) => a === b || EQUIV[a] === b || EQUIV[b] === a;
export const skillRow = (set, key) => skillRows(set).find((r) => r.key === key) || null;
// atributo da perícia, mesmo quando a chave é de outro cenário
export const skillAt = (key) => {
  const raw = String(key).split(':')[0];
  const id = raw === 'persuasao' ? raw : EQUIV[raw] || raw;
  for (const s of Object.values(SETTINGS)) {
    const f = s.skills.find((x) => x.id === id);
    if (f) return f.at;
  }
  return 'men';
};
export const skillName = (key) => {
  const [raw, sp] = String(key).split(':');
  const id = raw === 'persuasao' || raw === 'carisma' ? raw : EQUIV[raw] || raw;
  for (const s of Object.values(SETTINGS)) {
    const f = s.skills.find((x) => x.id === id);
    if (f) return sp ? `${f.n} (${f.sp?.find((p) => p[0] === sp)?.[1] || sp})` : f.n;
  }
  return key;
};

export const CONDS = [
  { id: 'caido', n: 'Caído', x: 'Um passo a menos em testes físicos. Corpo a corpo contra ele: um passo a mais. À distância contra ele: DT +3.' },
  { id: 'atordoado', n: 'Atordoado', x: 'Consciente, mas sem ação (só reflexos, como jogar-se no chão).' },
  { id: 'agarrado', n: 'Agarrado', x: 'Imóvel, um passo a menos nos ataques, só ataca desarmado ou com arma pequena.' },
  { id: 'imovel', n: 'Imóvel', x: 'Não se move, nem dentro da zona.' },
  { id: 'sobrecarregado', n: 'Sobrecarregado', x: 'Gasta ação para se mover dentro da zona; não troca de zona.' },
  { id: 'inconsciente', n: 'Inconsciente', x: 'Desacordado, sem agir.' },
  { id: 'moribundo', n: 'Moribundo', x: 'No fim de cada rodada faz teste de lesão. Primeiros socorros (Mente + Medicina) tira desta condição.' },
  { id: 'cobertura', n: 'Cobertura leve', x: 'Ataques contra ele: DT +3.' },
  { id: 'cobertura-total', n: 'Cobertura total', x: 'Não pode ser atacado.' },
  { id: 'ocultacao', n: 'Ocultação leve', x: 'Quem o ataca sofre um passo a menos.' },
  { id: 'ocultacao-total', n: 'Ocultação total', x: 'Quem o ataca sofre dois passos a menos.' },
  { id: 'defendendo', n: 'Defendendo-se', x: 'Na fase geral escolheu se defender: Acrobacia + d6 (ou Luta, contra corpo a corpo) oposto a um ataque.' },
  { id: 'mirando', n: 'Mirando', x: 'Na próxima rodada, +d6 no ataque à distância contra o alvo.' },
];

// tabelas (resumos com nossas palavras)
export const FALHAS = [
  'Vexame: descreva a falha do jeito mais constrangedor possível (sem efeito de regra).',
  'Machucado: Físico um passo abaixo até o fim da cena.',
  'Desatenção: Mente um passo abaixo até o fim da cena.',
  'Irritação: Emoção um passo abaixo até o fim da cena.',
  'Acidente: perde d4 PV.',
  'Frustração: perde d4 PD.',
  'Perda: um item ou espaço de compra se perde.',
  'Nada além da falha.',
];
export const LESOES = [
  [4, 'Morte súbita: o personagem morre.'],
  [9, 'Morte lenta: recupera 1 PV e age mais uma rodada (último ato); depois morre, sem salvação.'],
  [10, 'Laceração profunda: perde 2 PV máximos (acumula).'],
  [11, 'Sem olho: −1 em Percepção e Pontaria.'],
  [12, 'Sem mão: só empunha um item; tarefas de duas mãos ficam piores ou impossíveis.'],
  [13, 'Sem pé: dois passos a menos para se movimentar e em perseguições a pé.'],
  [14, 'Tendão comprometido: −2 em Acrobacia.'],
  [15, 'Músculo comprometido: −2 em Atletismo.'],
  [16, 'Órgão interno comprometido: −2 em Vigor.'],
  [17, 'Órgão sensorial comprometido: −2 em Percepção.'],
  [18, 'Cicatriz assustadora: −2 em Carisma (Persuasão no medieval), +1 em Intimidar.'],
  [19, 'Contusão: Físico um passo abaixo até o fim da cena.'],
  [99, 'Surto de adrenalina: sem sequelas e recupera 1 PV!'],
];
export const TRAUMAS = [
  [4, 'Colapso total: a mente se apaga; o personagem está perdido.'],
  [6, 'Estresse pós-traumático: todo dano emocional sofrido aumenta em +1.'],
  [8, 'Degradação cognitiva: −1 em Mente.'],
  [10, 'Mácula psíquica: −1 em Emoção.'],
  [12, 'Chaga da alma: perde 2 PD máximos.'],
  [14, 'Retração: −2 em Carisma (Persuasão no medieval) e Intuição.'],
  [17, 'Pânico: recebe um dado de pavor (d6, ou um passo acima se já tem).'],
  [19, 'Estupor: perde a ação na próxima rodada.'],
  [99, 'Injeção de ânimo: sem sequelas e recupera 1 PD!'],
];
export const tableOf = (tbl, n) => tbl.find(([max]) => n <= max)[1];

// Relações: os pontos (0 a 3) e os nomes de cada cenário. Os dados de invocar vêm dos playtests anteriores.
export const REL_DIE = [0, 6, 8, 12];
export const REL_NAMES = { mod: ['Neutro', 'Respeito', 'Amizade', 'Grande afeição'], vig: ['Neutro', 'Afinidade', 'Vínculo', 'Devoção'] };
export const relName = (set, g) => (REL_NAMES[set] || REL_NAMES.mod)[g] || '';
// Carga: até o dado de Físico em espaços sem penalidade; até o dobro, lento (nas cinco fichas prontas do gamma é assim).
export function loadOf(d) {
  const used = d.inv.reduce((t, i) => t + i.esp, 0);
  const free = d.at.fis;
  return { used, free, max: free * 2, st: used > free * 2 ? 'over' : used > free ? 'slow' : '' };
}

export const PHASES = [
  ['geral', 'Fase geral', 'Tudo que não é ataque: defender-se, mirar, fintar, atrapalhar, preparar, sacar, usar habilidade ou item, mover-se.'],
  ['dist', 'Ataques à distância', 'Disparos e arremessos. Acontecem ao mesmo tempo dentro da fase.'],
  ['cac', 'Corpo a corpo', 'Ataques corpo a corpo e manobras (agarrar, derrubar, desarmar, empurrar, quebrar).'],
];

// ---------------------------------------------------------- dados
export const stepDie = (s, n) => {
  if (s === 20) return n >= 0 ? 20 : STEPS[clamp(STEPS.length - 1 + n + 1, 0, 4)];
  const i = STEPS.indexOf(s);
  return STEPS[clamp((i < 0 ? 0 : i) + n, 0, STEPS.length - 1)];
};
export const dieOk = (v, def = 4) => ([4, 6, 8, 10, 12, 20].includes(+v) ? +v : def);

// Rola um teste. pool: dados (lados) na ordem [atributo, perícia, extras…]. steps: aumentos (+) ou reduções (−) de passo,
// aplicados no dado da perícia (e no do atributo quando a perícia já está no limite). pavor: lados do dado de pavor (0 = não tem).
// Até 4 dados; soma os 3 maiores. Crítico: dois ou mais dados iguais e ≥ 6 (depois de tirar o menor, com 4 dados).
// Falha crítica: todos 1 (ou o pavor anulou todos).
export function rollTest({ at = 6, sk = 4, extra = [], steps = 0, pavor = 0, dt = DT, mod = 0, forced } = {}) {
  let a = dieOk(at, 6), s = dieOk(sk, 4);
  let left = steps;
  while (left > 0) {
    if (s < 12) s = stepDie(s, 1);
    else if (a < 12) a = stepDie(a, 1);
    left--;
  }
  while (left < 0) {
    if (s > 4) s = stepDie(s, -1);
    else if (a > 4) a = stepDie(a, -1);
    left++;
  }
  const sides = [a, s, ...extra.map((x) => dieOk(x, 6))].slice(0, 4);
  const vals = forced?.vals || sides.map(die);
  const pv = pavor ? forced?.pavor ?? die(dieOk(pavor, 6)) : 0;
  return tally({ dice: sides.map((sd, i) => ({ s: sd, v: vals[i] })), at: a, sk: s, pavor: pv, pavorS: pavor ? dieOk(pavor, 6) : 0, dt: dt || 0, steps, mod: int(mod) });
}
// a conta de um teste a partir dos dados já rolados (também depois de um poder mudar um dado)
export function tally({ dice, at, sk, pavor: pv = 0, pavorS = 0, dt = 0, steps = 0, mod = 0 }) {
  const all = dice.map((d) => ({ s: d.s, v: d.v }));
  // com 4 dados, o menor sai; somam os 3 maiores
  const order = all.map((d, i) => i).sort((i, j) => all[j].v - all[i].v);
  const kept = new Set(order.slice(0, 3));
  all.forEach((d, i) => (d.keep = kept.has(i)));
  const keptVals = all.filter((d) => d.keep).map((d) => d.v);
  // pavor anula (na soma) os dados menores que ele
  for (const d of all) d.cancel = !!pv && d.keep && d.v < pv;
  const sumDice = all.filter((d) => d.keep && !d.cancel);
  const total = sumDice.reduce((t, d) => t + d.v, 0) + mod;
  const ra = Math.max(...keptVals);
  const rb = Math.min(...keptVals);
  const counts = {};
  for (const v of keptVals) counts[v] = (counts[v] || 0) + 1;
  const critVal = Math.max(0, ...Object.entries(counts).filter(([v, c]) => c >= 2 && +v >= 6).map(([v]) => +v));
  const allOnes = keptVals.every((v) => v === 1);
  const pavorAll = !!pv && keptVals.length > 0 && sumDice.length === 0;
  const crit = critVal ? 'crit' : allOnes || pavorAll ? 'fumble' : '';
  const second = [...keptVals].sort((x, y) => y - x)[1] ?? 0;
  const ok = crit === 'crit' ? true : crit === 'fumble' ? false : dt ? total >= dt : undefined;
  return { dice: all, at, sk, total, ra, rb, second, crit, pavor: pv, pavorS, dt, ok, steps, ...(mod ? { mod } : {}) };
}
// troca o valor de um dado e refaz a conta
export const setDie = (r, i, v, free = false) => tally({ ...r, dice: r.dice.map((d, j) => (j === i ? { ...d, v: clamp(int(v, d.v), 1, free ? 20 : d.s) } : d)) });
// dano de um ataque que acertou: RA (+ a segunda maior no crítico) + bônus da arma
export const damageOf = (r, mod = 0) => Math.max(0, r.ra + (r.crit === 'crit' ? r.second : 0) + int(mod));

// ---------------------------------------------------------- ficha
export function newChar(name = '', set = 'mod') {
  return cleanChar({ name, set });
}
const str = (v, max = 200) => String(v ?? '').slice(0, max);
export function cleanChar(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const set = SETTINGS[r.set] ? r.set : 'mod';
  const at = {};
  for (const a of AT) at[a.id] = dieOk(r.at?.[a.id], 6);
  const sk = {};
  for (const [k0, v] of Object.entries(r.sk || {})) {
    if (!/^[a-z]+(:[a-z]+)?$/.test(k0) || !dieOk(v, 0)) continue;
    const k = canonKey(set, k0);
    sk[k] = Math.max(sk[k] || 0, dieOk(v, 4));
  }
  const pvMax = clamp(int(r.pvMax, 12), 1, 99);
  const pdMax = clamp(int(r.pdMax, 12), 1, 99);
  const list = (a, n, f) => (Array.isArray(a) ? a.slice(0, n).map(f).filter(Boolean) : []);
  return {
    sys: 'op2',
    name: str(r.name, 60),
    player: str(r.player, 60),
    set,
    perfil: PERFIS.some((p) => p.id === r.perfil) ? r.perfil : 'executor',
    voc: str(r.voc, 60),
    lv: clamp(int(r.lv, 1), 1, 10),
    nex: clamp(int(r.nex, 0), 0, 99),
    pat: PATAMARES.some((p) => p[0] === r.pat) ? r.pat : 'ini',
    at,
    atb: AT.some((a) => a.id === r.atb) ? r.atb : '', // atributo um passo acima até o fim da cena (Ímpeto)
    idade: str(r.idade, 20),
    pecado: str(r.pecado, 600),
    sk,
    pv: clamp(int(r.pv, pvMax), 0, pvMax),
    pvMax,
    pd: clamp(int(r.pd, pdMax), 0, pdMax),
    pdMax,
    arm: clamp(int(r.arm, 0), 0, 20),
    pavor: [0, 4, 6, 8, 10, 12].includes(+r.pavor) ? +r.pavor : 0,
    les: clamp(int(r.les, 0), 0, 20), // testes de lesão já feitos nesta cena
    tra: clamp(int(r.tra, 0), 0, 20), // testes de trauma já feitos nesta cena
    hab: list(r.hab, 30, (x) => x && x.n ? { n: str(x.n, 60), x: str(x.x, 800), sp: clamp(int(x.sp, 0), 0, 10), u: clamp(int(x.u, 0), 0, clamp(int(x.sp, 0), 0, 10)),
      ...(/^[a-z]{1,20}$/.test(x.p || '') ? { p: x.p } : {}), // poder que o app conhece (poderes.js): os botões e bônus funcionam sozinhos
      ...(x.q ? { q: str(x.q, 40) } : {}), // já usado nesta cena (ou rodada)
      ...(x.b ? { b: 1 } : {}), // bônus guardado para usar até o fim da cena (Sexto Sentido)
      ...(Array.isArray(x.tg) && x.tg.length ? { tg: x.tg.slice(0, 20).map((y) => str(y, 40)) } : {}), // em quem já usou nesta cena (Socorrista)
    } : null), // sp: espaços para marcar (ex.: Ímpeto), u: quantos marcados
    rel: list(r.rel, 12, (x) => x && x.n ? { n: str(x.n, 60), g: clamp(int(x.g, 1), 0, 3), x: str(x.x, 300), used: !!x.used } : null),
    inv: list(r.inv, 40, (x) => x && x.n ? { n: str(x.n, 60), m: clamp(int(x.m, 0), -5, 30), x: str(x.x, 300), w: !!x.w, rg: x.rg === 'dist' ? 'dist' : 'cac', esp: clamp(int(x.esp, 1), 0, 20), fg: !!x.fg } : null),
    marks: list(r.marks, 20, (x) => (typeof x === 'string' && x ? str(x, 200) : null)), // lesões e traumas permanentes
    conds: list(r.conds, 20, (x) => (CONDS.some((c) => c.id === x) ? x : null)),
    notes: str(r.notes, 4000),
    hist: str(r.hist, 4000),
    look: str(r.look, 600),
    img: typeof r.img === 'string' ? r.img.slice(0, 80) : '', // token da mesa
    body: typeof r.body === 'string' ? r.body.slice(0, 80) : '', // arte de corpo inteiro (fundo da ficha)
    tkf: !!r.tkf, // o token já tem moldura própria (hexágono): a mesa não corta em círculo
    iz: clamp(int(r.iz, 100), 100, 300),
    ix: clamp(int(r.ix, 50), 0, 100),
    iy: clamp(int(r.iy, 50), 0, 100),
    on: !!r.on,
  };
}
export const skDie = (c, key) => c.sk?.[key] || c.sk?.[EQUIV[key]] || 4;
// o dado do atributo agora (com o passo do Ímpeto, se houver)
export const atDie = (d, id) => (d.atb === id ? stepDie(d.at[id], 1) : d.at[id]);
export const atNow = (d) => Object.fromEntries(AT.map((a) => [a.id, atDie(d, a.id)]));
// fim da cena: DTs de lesão e trauma voltam, a barra de Ímpeto e os marcadores esvaziam, poderes de uma vez por cena liberam
export const endScene = (d) => ({ ...d, les: 0, tra: 0, atb: '', hab: d.hab.map(({ q, b, tg, ...x }) => (x.p === 'impeto' || x.p === 'analise' ? { ...x, u: 0 } : x)) });
// passos de atributo acima de d4 (cada ficha pronta de nível 6 tem 6)
export const atSteps = (d) => AT.reduce((t, a) => t + Math.max(0, STEPS.indexOf(d.at[a.id])), 0);
