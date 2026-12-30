// Ordem 2 (Ordem Paranormal RPG II, playtests alpha, beta e gamma): regras puras, sem tela.
// Teste = dado do atributo + dado da perícia (d4 a d12), soma contra a DT (10 por padrão). Crítico, falha crítica, passos,
// dados extras (rola até 4, soma os 3 maiores), dado de pavor, rolagem alta (RA) e baixa (RB).
// Os textos de descrição são resumos com palavras nossas; as regras completas estão nos playtests da Jambô.
export const STEPS = [4, 6, 8, 10, 12];
export const DT = 10; // DT padrão de um teste (playtest gamma)
export const DT_ATK = 7; // DT para acertar um ataque
export const DTS = [[7, 'Fácil'], [10, 'Médio'], [13, 'Difícil'], [16, 'Muito difícil'], [20, 'Extraordinária'], [25, 'Lendária'], [30, 'Sobrenatural']];
export const MAX_UP = 2; // aumentos de passo por teste (reduções não têm limite)
export const MAX_MOD = 2; // bônus numérico por teste (penalidades não têm limite)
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
// patamar pelo nível: iniciante 1 e 2, veterano 3 a 5, elite 6 a 8, lenda 9 e 10
export const tierOf = (lv) => (lv >= 9 ? 3 : lv >= 6 ? 2 : lv >= 3 ? 1 : 0);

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

// Condições do playtest gamma. As que mexem em dados já entram sozinhas nas rolagens (condSteps, atDie).
export const CONDS = [
  { id: 'agarrado', n: 'Agarrado', x: 'Não se movimenta, um passo a menos nos ataques, só ataca com arma pequena ou desarmado.' },
  { id: 'alquebrado', n: 'Alquebrado', x: 'Toda perda de PD (custo ou dano) aumenta em 1.' },
  { id: 'atordoado', n: 'Atordoado', x: 'Não pode fazer ações.' },
  { id: 'caido', n: 'Caído', x: 'Um passo a menos em ataques corpo a corpo. Corpo a corpo contra ele: um passo a mais.' },
  { id: 'cego', n: 'Cego', x: 'Dois passos a menos em ataques, Acrobacia, Atletismo e Percepção.' },
  { id: 'confuso', n: 'Confuso', x: 'No início da rodada, d6: 1 murmura parado; 2 ajuda um inimigo ou atrapalha um aliado; 3 derruba um objeto; 4 anda sem rumo; 5 ataca alguém ao acaso; 6 a confusão passa.' },
  { id: 'deb-fis', n: 'Debilitado (Físico)', x: 'Físico dois passos abaixo.' },
  { id: 'deb-men', n: 'Debilitado (Mente)', x: 'Mente dois passos abaixo.' },
  { id: 'deb-emo', n: 'Debilitado (Emoção)', x: 'Emoção dois passos abaixo.' },
  { id: 'distraido', n: 'Distraído', x: 'Sem ações e dois passos a menos em Percepção. Passa com qualquer ação hostil ou se alguém gastar uma ação para acordá-lo.' },
  { id: 'doente', n: 'Doente', x: 'O efeito depende da doença.' },
  { id: 'dominado', n: 'Dominado', x: 'Quem causou a condição decide as ações.' },
  { id: 'enf-fis', n: 'Enfraquecido (Físico)', x: 'Físico um passo abaixo. De novo: debilitado.' },
  { id: 'enf-men', n: 'Enfraquecido (Mente)', x: 'Mente um passo abaixo. De novo: debilitada.' },
  { id: 'enf-emo', n: 'Enfraquecido (Emoção)', x: 'Emoção um passo abaixo. De novo: debilitada.' },
  { id: 'envenenado', n: 'Envenenado', x: 'O efeito depende do veneno.' },
  { id: 'exausto', n: 'Exausto', x: 'Físico debilitado e nenhum dado de fôlego. De novo: inconsciente.' },
  { id: 'fatigado', n: 'Fatigado', x: 'Físico enfraquecido e dois dados de fôlego a menos. De novo: exausto.' },
  { id: 'fustigado', n: 'Fustigado', x: 'No fim de cada rodada sofre d6 de dano (ou o que o efeito disser).' },
  { id: 'inconsciente', n: 'Inconsciente', x: 'Caído, indefeso e sem ações. Acorda ao recuperar 1 PV, se caiu por chegar a 0.' },
  { id: 'indefeso', n: 'Indefeso', x: 'Ataques contra ele recebem +d10.' },
  { id: 'influenciado', n: 'Influenciado', x: 'Vê com bons olhos quem causou a condição.' },
  { id: 'invisivel', n: 'Invisível', x: 'Os outros têm dois passos a menos para atacá-lo e percebê-lo.' },
  { id: 'lento', n: 'Lento', x: 'Dois passos a menos em Acrobacia, Atletismo e Luta.' },
  { id: 'moribundo', n: 'Moribundo', x: 'Sem ações; no fim de cada rodada, novo teste de lesão.' },
  { id: 'ofuscado', n: 'Ofuscado', x: 'Um passo a menos em ataques e Percepção.' },
  { id: 'paralisado', n: 'Paralisado', x: 'Indefeso; só faz ações puramente mentais.' },
  { id: 'surdo', n: 'Surdo', x: 'Dois passos a menos em Percepção.' },
  // situações de combate, marcadas do mesmo jeito
  { id: 'cobertura', n: 'Cobertura leve', x: 'Ataques contra ele: DT +3.' },
  { id: 'cobertura-total', n: 'Cobertura total', x: 'Não pode ser atacado.' },
  { id: 'ocultacao', n: 'Ocultação leve', x: 'Quem o ataca sofre um passo a menos.' },
  { id: 'ocultacao-total', n: 'Ocultação total', x: 'Quem o ataca sofre dois passos a menos.' },
  { id: 'defendendo', n: 'Defendendo-se', x: 'Nesta rodada pode se defender de um ataque: Acrobacia + d6 (ou Luta + d6, contra corpo a corpo) oposto ao ataque.' },
  { id: 'mirando', n: 'Mirando', x: 'Na próxima rodada, +d6 no ataque à distância contra o alvo. O app soma e tira a marca ao atirar.' },
];
// ação de quem está confuso no início da rodada (d6)
export const CONFUSO = ['murmura parado', 'ajuda um inimigo (ou atrapalha um aliado)', 'derruba um objeto', 'anda sem rumo', 'ataca alguém ao acaso', 'a confusão passa'];
const OLD_COND = { sobrecarregado: 'lento' };
// passos que as condições de quem rola mudam: { n, why }. kind 'atk' = ataque; rg = 'cac' | 'dist'
export function condSteps(conds, { key = '', kind = 'test', rg = '' } = {}) {
  const has = (id) => (conds || []).includes(id);
  const base = String(key).split(':')[0];
  const atk = kind === 'atk';
  const why = [];
  let n = 0;
  const cut = (id, v, on) => { if (on && has(id)) { n -= v; why.push(`${CONDS.find((c) => c.id === id).n.toLowerCase()}: −${v} passo${v > 1 ? 's' : ''}`); } };
  cut('agarrado', 1, atk);
  cut('caido', 1, atk && rg === 'cac');
  cut('cego', 2, atk || ['acrobacia', 'atletismo', 'percepcao'].includes(base));
  cut('lento', 2, ['acrobacia', 'atletismo', 'luta'].includes(base));
  cut('ofuscado', 1, atk || base === 'percepcao');
  cut('surdo', 2, base === 'percepcao');
  cut('distraido', 2, base === 'percepcao');
  return { n, why };
}
// as condições de um alvo que ajudam ou atrapalham quem o ataca
export function targetMods(conds, ranged) {
  const has = (id) => (conds || []).includes(id);
  const out = { block: has('cobertura-total'), dt: 0, steps: 0, dice: [], notes: [] };
  if (has('cobertura')) { out.dt += 3; out.notes.push('cobertura leve: DT +3'); }
  if ((has('caido') || has('inconsciente')) && !ranged) { out.steps++; out.notes.push('alvo caído: +1 passo'); }
  if (has('ocultacao-total') || has('invisivel')) { out.steps -= 2; out.notes.push('não dá para ver o alvo: −2 passos'); } else if (has('ocultacao')) { out.steps--; out.notes.push('ocultação leve: −1 passo'); }
  if (['indefeso', 'inconsciente', 'paralisado'].some(has)) { out.dice.push(10); out.notes.push('alvo indefeso: +d10'); }
  return out;
}
// quantos passos um atributo perdeu por condição
export const atDrop = (conds, id) => {
  const has = (x) => (conds || []).includes(x);
  return has('deb-' + id) || (id === 'fis' && has('exausto')) ? 2 : has('enf-' + id) || (id === 'fis' && has('fatigado')) ? 1 : 0;
};
// enfraquecer de novo o mesmo atributo debilita
export const weaken = (conds, id) => (conds.includes('enf-' + id) ? [...conds.filter((x) => x !== 'enf-' + id), 'deb-' + id] : conds.includes('deb-' + id) ? conds : [...conds, 'enf-' + id]);

// tabelas (resumos com nossas palavras)
export const FALHAS = [
  'Vexame: descreva a falha do jeito mais constrangedor possível (sem efeito de regra).',
  'Contusão: Físico enfraquecido (um passo abaixo).',
  'Desatenção: Mente enfraquecida (um passo abaixo).',
  'Irritação: Emoção enfraquecida (um passo abaixo).',
  'Acidente: perde d4 PV.',
  'Frustração: perde d4 PD.',
  'Perda: um item ou espaço de compra se perde.',
  'Nada além da falha.',
];
export const LESOES = [
  [4, 'Morte súbita: o personagem morre.'],
  [10, 'Morte lenta: recupera 1 PV, acorda e age na próxima rodada (último ato); depois morre, sem salvação.'],
  [11, 'Laceração profunda: perde 2 PV máximos (acumula).'],
  [12, 'Olho comprometido: −1 em Percepção e Pontaria.'],
  [13, 'Mão comprometida: só empunha um item; tarefas de duas mãos ficam piores ou impossíveis.'],
  [14, 'Perna comprometida: dois passos a menos para se movimentar e em perseguições a pé.'],
  [15, 'Tendão comprometido: −2 em Acrobacia.'],
  [16, 'Músculo comprometido: −2 em Atletismo.'],
  [17, 'Órgão interno comprometido: −2 em Vigor.'],
  [18, 'Órgão sensorial comprometido: −2 em Percepção.'],
  [19, 'Cicatriz assustadora: −2 em Carisma (Persuasão no medieval), +1 em Intimidar.'],
  [99, 'Surto de adrenalina: sem sequelas e recupera 1 PV!'],
];
export const TRAUMAS = [
  [5, 'Colapso total: a mente se apaga; o personagem está perdido.'],
  [6, 'Estresse pós-traumático: todo dano emocional sofrido aumenta em +1.'],
  [7, 'Degradação cognitiva: −1 em Mente.'],
  [8, 'Mácula psíquica: −1 em Emoção.'],
  [9, 'Chaga da alma: perde 2 PD máximos.'],
  [10, 'Retração defensiva: −2 em Carisma (Persuasão no medieval) e Intuição.'],
  [13, 'Onda de medo: recebe um dado de pavor (d6, ou um passo acima se já tem) até o fim da cena.'],
  [15, 'Surto psicótico: a próxima ação é atacar alguém da cena ao acaso (sozinho, perde a ação).'],
  [17, 'Confusão: fica confuso.'],
  [19, 'Estupor: perde a próxima ação.'],
  [99, 'Injeção de ânimo: sem sequelas e recupera 1 PD!'],
];
export const tableOf = (tbl, n) => tbl.find(([max]) => n <= max)[1];

// Relações: os pontos (0 a 3) e os nomes de cada cenário. Os dados de invocar vêm dos playtests anteriores.
export const REL_DIE = [0, 6, 8, 12];
export const REL_NAMES = { mod: ['Neutro', 'Respeito', 'Amizade', 'Grande afeição'], vig: ['Neutro', 'Afinidade', 'Vínculo', 'Devoção'] };
export const relName = (d, g) => REL_NAMES[d.novo || d.set === 'vig' ? 'vig' : 'mod'][g] || ''; // fichas novas usam os nomes da edição Agente de Elite
// Riqueza: quantos itens de cada preço (I a VI) a pessoa tem no começo da missão. Começa em Humilde.
const INF = 99;
export const WEALTH = [['Pé-rapado', 2], ['Humilde', 4, 2], ['Classe média', 6, 3, 1], ['Confortável', 8, 3, 2, 1], ['Abastado', 10, 3, 3, 2, 1], ['Rico', INF, 3, 3, 3, 2, 1], ['Magnata', INF, 3, 3, 3, 3, 2]];
export const PRICES = ['Nulo', 'I · Acessível', 'II · Elevado', 'III · Luxo', 'IV · Prestígio', 'V · Ultraexclusivo', 'VI · Inestimável'];
export const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI'];
// espaços de compra que sobram: cada item usa um espaço do seu preço ou, sem ele, um mais caro. miss = itens que não couberam
export function buyOf(d) {
  const left = Array.from({ length: 7 }, (_, i) => (i ? WEALTH[d.riq - 1][i] || 0 : INF));
  let miss = 0;
  for (const p of d.inv.map((i) => i.pr).filter(Boolean).sort((a, b) => b - a)) {
    const k = left.findIndex((n, i) => i >= p && n > 0);
    if (k < 0) miss++; else if (left[k] < INF) left[k]--;
  }
  return { left, miss };
}
// Armas: treino, tipo de dano e habilidades. auto = o app já faz a conta
export const TRAINS = [['sim', 'Simples'], ['his', 'Histórica'], ['tat', 'Tática'], ['pes', 'Pesada']];
export const DMG_TYPES = [['', 'Tipo…'], ['corte', 'Corte'], ['impacto', 'Impacto'], ['perfuracao', 'Perfuração'], ['absorcao', 'Absorção'], ['eletricidade', 'Eletricidade'], ['fogo', 'Fogo'], ['frio', 'Frio'], ['hemorragia', 'Hemorragia'], ['quimico', 'Químico'], ['radiacao', 'Radiação']];
export const WEAPON_AB = [
  { id: 'adaptavel', n: 'Adaptável', x: 'Com as duas mãos, +1 de dano.' },
  { id: 'agil', n: 'Ágil', x: 'Sem efeito sozinha; ativa outros efeitos.' },
  { id: 'alongada', n: 'Alongada', x: '+1 passo no primeiro ataque contra quem ainda não atacou você corpo a corpo na cena.' },
  { id: 'arremessavel', n: 'Arremessável', x: 'Pode ser arremessada (ataque à distância).' },
  { id: 'certeira', n: 'Certeira', auto: 1, x: 'Crítico com dois dados iguais de 5 ou mais.' },
  { id: 'cruel', n: 'Cruel', auto: 1, x: 'No crítico, +d6 de dano.' },
  { id: 'desbalanceada', n: 'Desbalanceada', auto: 1, x: 'Um passo a menos no ataque.' },
  { id: 'dupla', n: 'Dupla', x: 'Sem efeito sozinha; ativa outros efeitos.' },
  { id: 'funcional', n: 'Funcional', x: '+1 passo em manobras.' },
  { id: 'pequena', n: 'Pequena', x: '+d6 para esconder a arma e vale mesmo agarrado.' },
  { id: 'pungente', n: 'Pungente', auto: 1, x: 'Ignora 5 pontos da RD.' },
  { id: 'rajada', n: 'Rajada', x: 'Gaste 10 munições: ao acertar, role quantos d4 quiser e some; qualquer 1 faz errar.' },
  { id: 'recarga', n: 'Recarga livre', x: 'Recarregar é ação livre.' },
];
// objetos: DT para acertar, RD e PV
export const OBJECTS = [['Minúsculo (celular, livro)', 10, 0, 2], ['Minúsculo resistente (panela, revólver)', 10, 5, 5], ['Pequeno (cadeira, computador)', 10, 0, 10], ['Pequeno resistente (cofre, corrente)', 10, 5, 10], ['Médio (porta de madeira)', 7, 5, 20], ['Médio resistente (porta de ferro)', 7, 10, 20], ['Grande (portão de madeira)', 7, 5, 50], ['Grande resistente (portão de ferro, carro)', 7, 10, 50], ['Enorme (casebre)', 7, 5, 100], ['Enorme resistente (van)', 7, 10, 100], ['Colossal (celeiro)', 7, 5, 200], ['Colossal resistente (ônibus)', 7, 10, 200]];
// sobrecarga mental: dano emocional no fim da 1ª, 2ª, 3ª, 4ª e 5ª rodada em diante, por ambiente
export const OVERLOAD = [
  { id: 'normal', n: 'Normal', x: 'escritório, laboratório', d: ['', '', '', '1', 'd4'] },
  { id: 'desag', n: 'Desagradável', x: 'beco, açougue', d: ['', '', '1', 'd4', 'd6'] },
  { id: 'pert', n: 'Perturbador', x: 'esgoto, necrotério', d: ['', '1', 'd4', 'd6', '2d4'] },
  { id: 'abom', n: 'Abominável', x: 'massacre, Membrana enfraquecida', d: ['d4', 'd6', 'd10', '2d4', '2d8'] },
];
export const overloadAt = (id, rd) => (OVERLOAD.find((o) => o.id === id)?.d || [])[clamp(int(rd, 1), 1, 5) - 1] || '';
export const rollStr = (t) => { const m = /^(\d*)d(\d+)$/.exec(t); return m ? Array.from({ length: int(m[1]) || 1 }, () => die(+m[2])).reduce((x, y) => x + y, 0) : int(t); };
// quem oprime quem entre as entidades (tem vantagem sobre)
export const OPPRESS = [['Sangue', 'Conhecimento'], ['Conhecimento', 'Energia'], ['Energia', 'Morte'], ['Morte', 'Sangue']];
// Carga: até o dado de Físico em espaços sem penalidade; até o dobro, lento; mais que isso, não dá para carregar.
export function loadOf(d) {
  const used = d.inv.reduce((t, i) => t + i.esp, 0);
  const free = d.at.fis;
  return { used, free, max: free * 2, st: used > free * 2 ? 'over' : used > free ? 'slow' : '' };
}

// perder PD com a condição alquebrado custa 1 a mais
export const pdLoss = (d, n) => (n > 0 && d?.conds?.includes('alquebrado') ? n + 1 : n);
// condições que valem agora: as marcadas e o lento da carga
export const condsOf = (d) => (d.set === 'mod' && loadOf(d).st && !d.conds.includes('lento') ? [...d.conds, 'lento'] : d.conds);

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
// No máximo 2 aumentos e +2 por teste. Até 4 dados; soma 3 (os maiores, ou o par do crítico). Crítico: dois ou mais iguais e ≥ 6.
// Falha crítica: todos 1 (ou o pavor anulou todos).
export function rollTest({ at = 6, sk = 4, extra = [], steps = 0, pavor = 0, dt = DT, mod = 0, over = 0, critMin = 6, forced } = {}) {
  let a = dieOk(at, 6), s = dieOk(sk, 4);
  steps = Math.min(int(steps), MAX_UP);
  mod = Math.min(int(mod), MAX_MOD) + int(over); // over: bônus que não conta para o limite (Perito)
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
  return tally({ dice: sides.map((sd, i) => ({ s: sd, v: vals[i] })), at: a, sk: s, pavor: pv, pavorS: pavor ? dieOk(pavor, 6) : 0, dt: dt || 0, steps, mod, critMin });
}
// a conta de um teste a partir dos dados já rolados (também depois de um poder mudar um dado)
export function tally({ dice, at, sk, pavor: pv = 0, pavorS = 0, dt = 0, steps = 0, mod = 0, critMin = 6 }) {
  const all = dice.map((d) => ({ s: d.s, v: d.v }));
  // com 4 dados, o menor sai; somam os 3 maiores
  const order = all.map((d, i) => i).sort((i, j) => all[j].v - all[i].v);
  const kept = new Set(order.slice(0, 3));
  // quem rola escolhe o dado que sai: se há um par que dá crítico, ele fica
  if (all.length > 3) {
    const pair = order.find((i) => all[i].v >= critMin && all.some((d, j) => j !== i && d.v === all[i].v));
    if (pair !== undefined) {
      const two = order.filter((i) => all[i].v === all[pair].v).slice(0, 2);
      kept.clear();
      for (const i of [...two, ...order.filter((i) => !two.includes(i))].slice(0, 3)) kept.add(i);
    }
  }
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
  const critVal = Math.max(0, ...Object.entries(counts).filter(([v, c]) => c >= 2 && +v >= critMin).map(([v]) => +v));
  const allOnes = keptVals.every((v) => v === 1);
  const pavorAll = !!pv && keptVals.length > 0 && sumDice.length === 0;
  const crit = critVal ? 'crit' : allOnes || pavorAll ? 'fumble' : '';
  const second = [...keptVals].sort((x, y) => y - x)[1] ?? 0;
  const ok = crit === 'crit' ? true : crit === 'fumble' ? false : dt ? total >= dt : undefined;
  return { dice: all, at, sk, total, ra, rb, second, crit, pavor: pv, pavorS, dt, ok, steps, ...(mod ? { mod } : {}), ...(critMin !== 6 ? { critMin } : {}) };
}
// troca o valor de um dado e refaz a conta
export const setDie = (r, i, v, free = false) => tally({ ...r, dice: r.dice.map((d, j) => (j === i ? { ...d, v: clamp(int(v, d.v), 1, free ? 20 : d.s) } : d)) });
// dano de um ataque que acertou: RA (+ a segunda maior no crítico) + bônus da arma
export const damageOf = (r, mod = 0) => Math.max(0, r.ra + (r.crit === 'crit' ? r.second : 0) + int(mod));

// ---------------------------------------------------------- ficha
export function newChar(name = '', set = 'mod') {
  return cleanChar({ name, set, novo: 1 });
}
const half = (v) => { const n = v == null || v === '' ? 1 : +v; return Number.isFinite(n) ? clamp(Math.round(n * 2) / 2, 0, 20) : 1; }; // espaços: de meio em meio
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
    // novo: ficha criada com as regras da edição Agente de Elite. As de antes e as prontas (sem a marca) ficam como estavam:
    // patamar escolhido à mão e vocação com os valores do nível 6
    novo: !!r.novo,
    pat: r.novo ? PATAMARES[tierOf(clamp(int(r.lv, 1), 1, 10))][0] : PATAMARES.some((p) => p[0] === r.pat) ? r.pat : 'ini',
    oc: /^[a-z]{1,20}$/.test(r.oc || '') ? r.oc : '', // ocupação (criacao.js)
    nat: ['fis', 'emo', 'equ'].includes(r.nat) ? r.nat : '', // natureza: PV e PD por nível
    at,
    atb: AT.some((a) => a.id === r.atb) ? r.atb : '', // atributo um passo acima até o fim da cena (Ímpeto)
    idade: str(r.idade, 20),
    pecado: str(r.pecado, 600),
    sk,
    pv: clamp(int(r.pv, pvMax), 0, pvMax),
    pvMax,
    pd: clamp(int(r.pd, pdMax), 0, pdMax),
    pdMax,
    riq: clamp(int(r.riq, 2), 1, 7), // categoria de riqueza (gamma: começa em Humilde)
    arm: clamp(int(r.arm, 0), 0, 20),
    pavor: [0, 4, 6, 8, 10, 12].includes(+r.pavor) ? +r.pavor : 0,
    les: clamp(int(r.les, 0), 0, 20), // testes de lesão já feitos nesta cena
    tra: clamp(int(r.tra, 0), 0, 20), // testes de trauma já feitos nesta cena
    hab: list(r.hab, 30, (x) => x && x.n ? { n: str(x.n, 60), x: str(x.x, 800), sp: clamp(int(x.sp, 0), 0, 10), u: clamp(int(x.u, 0), 0, clamp(int(x.sp, 0), 0, 10)),
      ...(/^[a-z]{1,20}$/.test(x.p || '') ? { p: x.p } : {}), // poder que o app conhece (poderes.js): os botões e bônus funcionam sozinhos
      ...(/^[a-z:]{1,40}$/.test(x.o || '') ? { o: x.o } : {}), // a escolha do poder (Focado: atributo; Perito: perícia; Marcial: armas)
      ...(x.q ? { q: str(x.q, 40) } : {}), // já usado nesta cena (ou rodada)
      ...(x.b ? { b: 1 } : {}), // bônus guardado para usar até o fim da cena (Sexto Sentido)
      ...(Array.isArray(x.tg) && x.tg.length ? { tg: x.tg.slice(0, 20).map((y) => str(y, 40)) } : {}), // em quem já usou nesta cena (Socorrista)
    } : null), // sp: espaços para marcar (ex.: Ímpeto), u: quantos marcados
    rel: list(r.rel, 12, (x) => x && x.n ? { n: str(x.n, 60), g: clamp(int(x.g, 1), 0, 3), x: str(x.x, 300), used: !!x.used } : null),
    inv: list(r.inv, 40, (x) => x && x.n ? { n: str(x.n, 60), m: clamp(int(x.m, 0), -5, 30), x: str(x.x, 300), w: !!x.w, rg: x.rg === 'dist' ? 'dist' : 'cac', esp: half(x.esp), fg: !!x.fg,
      pr: clamp(int(x.pr, 0), 0, 6), ...(DMG_TYPES.some((t) => t[0] && t[0] === x.tp) ? { tp: x.tp } : {}), ...(Array.isArray(x.ab) && x.ab.length ? { ab: WEAPON_AB.map((y) => y.id).filter((y) => x.ab.includes(y)) } : {}),
      ...(x.ns ? { ns: 1 } : {}), ...(x.mu != null ? { mu: clamp(int(x.mu), 0, 999) } : {}), ...(/^f:[a-z0-9]{6,40}$/i.test(x.img || '') ? { img: x.img } : {}) } // ns: não sabe usar; mu: munição (sem isso, não conta)
    : null),
    marks: list(r.marks, 20, (x) => (typeof x === 'string' && x ? str(x, 200) : null)), // lesões e traumas permanentes
    conds: [...new Set(list(r.conds, 40, (x) => (CONDS.some((c) => c.id === (OLD_COND[x] || x)) ? OLD_COND[x] || x : null)))],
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
// o dado do atributo agora (com o passo do Ímpeto e as condições)
export const atDie = (d, id) => { const n = (d.atb === id ? 1 : 0) - atDrop(d.conds, id); return n ? stepDie(d.at[id], n) : d.at[id]; };
export const atNow = (d) => Object.fromEntries(AT.map((a) => [a.id, atDie(d, a.id)]));
// fim da cena: condições somem, quem ficou com 0 PV volta a 1, DTs de lesão e trauma voltam, a barra de Ímpeto e os marcadores esvaziam, poderes de uma vez por cena liberam
export const endScene = (d) => ({ ...d, les: 0, tra: 0, atb: '', conds: [], pv: Math.max(1, d.pv), hab: d.hab.map(({ q, b, tg, ...x }) => (x.p === 'impeto' || x.p === 'analise' ? { ...x, u: 0 } : x)) });
// passos de atributo acima de d4 (cada ficha pronta de nível 6 tem 6)
export const atSteps = (d) => AT.reduce((t, a) => t + Math.max(0, STEPS.indexOf(d.at[a.id])), 0);
