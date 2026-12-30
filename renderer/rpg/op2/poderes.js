// Ordem 2: poderes e fichas prontas do playtest gamma. As descrições são resumos com palavras nossas.
// Um item de "hab" da ficha com p = id daqui ganha os botões e os bônus automáticos; sem p, é só uma anotação.

import { tierOf, SETTINGS, skillRows, AT_BY } from './rules.js';

// boost: gasta PD antes de rolar para somar um dado (when: em que teste vale)
// kind: act = botão próprio · aj = aparece no cartão da rolagem · pas = age sozinho
export const POWERS = [
  { id: 'impeto', n: 'Ímpeto', pf: 'executor', sp: 3, kind: 'act', x: 'Cada teste que falha enche um espaço da barra. Como ação livre, gaste 1 espaço para +d4 num teste, ou 3 para subir um atributo em um passo até o fim da cena. A barra esvazia no fim da cena. Com 5 espaços, também dá para gastar 2 e receber +d10.' },
  { id: 'estoico', n: 'Estoico', pf: 'executor', kind: 'pas', x: '+d6 em testes de trauma. No primeiro teste de trauma da cena, recupera 9 PD.' },
  { id: 'parabellum', n: 'Para Bellum', pf: 'executor', kind: 'pas', x: '+2 de dano com armas de fogo.' },
  { id: 'focado', n: 'Focado', voc: 1, kind: 'boost', boost: { when: 'fis' }, x: 'Escolha um atributo. Num teste dele, gaste PD para um dado a mais, que cresce com o patamar.' },
  { id: 'incansavel', n: 'Incansável', pf: 'executor', kind: 'act', x: 'Uma vez por cena de conflito, gaste 5 PV para uma ação extra.' },
  { id: 'linhadetiro', n: 'Linha de Tiro', pf: 'executor', kind: 'boost', boost: { when: 'fogo', pd: 2, die: 10 }, x: 'Num ataque com arma de fogo, gaste 2 PD para +d10.' },
  { id: 'marcial', n: 'Marcial', voc: 1, kind: 'boost', boost: { when: 'atk' }, x: 'Num teste de ataque, gaste PD para um dado a mais, que cresce com o patamar. Também sabe usar armas históricas ou táticas, à escolha.' },
  { id: 'analise', n: 'Análise', pf: 'analista', sp: 4, kind: 'act', x: 'Gaste uma ação para receber 2 marcadores (máximo 4). Depois de rolar um teste, cada marcador muda um dado em +1 ou −1, sem passar do máximo dele. Os marcadores somem no fim da cena.' },
  { id: 'focomental', n: 'Foco Mental', pf: 'analista', kind: 'boost', boost: { when: 'men', pd: 4, die: 8 }, x: 'Num teste de Mente, gaste 4 PD para +d8.' },
  { id: 'olhar', n: 'Olhar Infalível', pf: 'analista', kind: 'aj', x: 'Num teste para examinar, gaste 2 PD para rolar de novo um dos dados.' },
  { id: 'observador', n: 'Observador', voc: 1, kind: 'pas', x: 'Ao investigar, escolhe duas perícias do ponto de interesse. Se for examinar, recebe um dado a mais, que cresce com o patamar.' },
  { id: 'descoberta', n: 'Amor pela Descoberta', pf: 'analista', kind: 'pas', x: 'Quando examina um ponto de interesse e descobre algo novo, recupera 1 PD.' },
  { id: 'obcecado', n: 'Obcecado por Detalhes', pf: 'analista', kind: 'pas', x: '+1 em testes para examinar e um passo a mais em testes de Inspecionar.' },
  { id: 'mentor', n: 'Mentor', voc: 1, kind: 'act', x: 'Ao ajudar alguém, teste a perícia usada (DT 7). Se passar, a pessoa pode trocar um dado que rolou pela sua rolagem alta. A partir do veterano, quando quem você ajudou passa no teste, você recupera PD.' },
  { id: 'prontidao', n: 'Prontidão', pf: 'vigilante', kind: 'aj', x: 'Uma vez por rodada, quando você ou alguém em alcance curto faz um teste, gaste 2 PD para rolar de novo um dado que não tenha saído 1.' },
  { id: 'sextosentido', n: 'Sexto Sentido', pf: 'vigilante', kind: 'act', x: 'Uma vez por cena, gaste 3 PD e teste Intuição (DT 10). Se passar, o Mestre escolhe: uma dica sobre a cena ou um d10 para usar até o fim dela.' },
  { id: 'socorrista', n: 'Socorrista', pf: 'vigilante', kind: 'act', x: 'Gaste uma ação e 2 PD para curar um aliado em alcance curto: teste Medicina (DT 10) e, se passar, ele recupera a sua rolagem alta em PV. Uma vez por cena em cada pessoa, que não age nessa rodada.' },
  { id: 'curandeiro', n: 'Curandeiro', voc: 1, kind: 'pas', x: 'Seus efeitos que recuperam PV ou PD recuperam mais, conforme o patamar.' },
  { id: 'cativante', n: 'Cativante', voc: 1, kind: 'pas', x: 'Você tem mais pontos de relação, um por patamar. Pode começar com um deles já gasto.' },
  { id: 'perito', n: 'Perito', voc: 1, kind: 'pas', x: 'Escolha uma perícia. Ela sobe além do limite do patamar.' },
  { id: 'resoluto', n: 'Resoluto', voc: 1, kind: 'pas', x: '+3 PD máximos por patamar.' },
  { id: 'robusto', n: 'Robusto', voc: 1, kind: 'pas', x: '+3 PV máximos por patamar.' },
  { id: 'talentoso', n: 'Talentoso', voc: 1, kind: 'pas', x: 'Recebe um poder geral à escolha, e um segundo no patamar elite. A lista de poderes gerais ainda não saiu no playtest: combine com o Mestre e anote.' },
];
export const POWER_BY = Object.fromEntries(POWERS.map((p) => [p.id, p]));
export const habOf = (id, over = {}) => { const p = POWER_BY[id]; return { n: p.n, x: p.x, p: id, sp: p.sp || 0, u: 0, ...over }; };
// fichas de antes traziam no texto os valores fixos do nível 6: mostra o texto novo (os valores de agora vêm de valeAgora)
export const habText = (x) => (POWER_BY[x.p]?.voc && /gaste 4 PD para \+d|recebe \+d8\.|recuperam 4 a mais/.test(x.x) && x.x.length < 130 ? POWER_BY[x.p].x : x.x);
export const hasPw = (d, id) => !!d?.hab?.some((x) => x.p === id);
// na ordem do d10 do livro; qualquer perfil pode ter qualquer uma
export const VOCS = ['cativante', 'curandeiro', 'focado', 'marcial', 'mentor', 'observador', 'perito', 'resoluto', 'robusto', 'talentoso'].map((id) => POWER_BY[id]);
export const VOC_BY = Object.fromEntries(VOCS.map((p) => [p.id, p]));

// ---- valores por patamar (iniciante, veterano, elite, lenda)
const T4 = (d) => tierOf(d?.lv || 1);
export const peritoDie = (lv) => [8, 10, 12, 12][tierOf(lv)];
export const curaMais = (d) => (hasPw(d, 'curandeiro') ? 2 + T4(d) : 0);
export const mentorPd = (d) => (hasPw(d, 'mentor') ? T4(d) : 0);
// o gasto e o dado de um poder nesta ficha: { when, pd, die }
export function boostOf(d, id) {
  const b = POWER_BY[id]?.boost;
  if (!b || b.pd) return b || null;
  const t = T4(d);
  if (id === 'focado') { const o = d.hab?.find((x) => x.p === id)?.o; return { when: AT_BY[o] ? o : 'fis', pd: 2 + t, die: [4, 6, 8, 10][t] }; }
  return { ...b, pd: 2 + t, die: [6, 8, 10, 12][t] };
}
// a escolha que uma vocação pede: [valor, nome]
export function escolhas(id) {
  if (id === 'focado') return ['Atributo', Object.values(AT_BY).map((a) => [a.id, a.n])];
  if (id === 'perito') return ['Perícia', skillRows(SETTINGS.mod.id).map((r) => [r.key, r.n])];
  if (id === 'marcial') return ['Sabe usar armas', [['his', 'Históricas'], ['tat', 'Táticas']]];
  return null;
}
// quanto a vocação vale agora, em uma linha
export function valeAgora(d, id) {
  const t = T4(d);
  if (id === 'focado' || id === 'marcial') { const b = boostOf(d, id); return `${b.pd} PD para +d${b.die} em ${id === 'marcial' ? 'ataques' : 'testes de ' + AT_BY[b.when].n}`; }
  return { cativante: `+${t + 1} ponto${t ? 's' : ''} de relação`, curandeiro: `+${t + 2} PV ou PD nas curas`, observador: `+d${[4, 6, 8, 10][t]} ao examinar`, mentor: t ? `recupera ${t} PD quando quem ajudou passa` : 'sem recuperar PD ainda (a partir do nível 3)', perito: `d${peritoDie(d.lv)}${t > 2 ? ' e +1 no teste' : ''}`, resoluto: `+${3 * (t + 1)} PD`, robusto: `+${3 * (t + 1)} PV`, talentoso: t > 1 ? 'dois poderes gerais' : 'um poder geral' }[id] || '';
}

// o teste combina com o poder? tg = { at, key, kind, fogo, exa }
export const boostFits = (when, tg) => (when === 'atk' ? tg.kind === 'atk' : when === 'fogo' ? tg.kind === 'atk' && !!tg.fogo : tg.at === when);
// o que os poderes acrescentam a um teste. armed: ids que a pessoa ligou; room: quantos dados ainda cabem.
// Devolve { dice, steps, mod, pd (gasto), heal (PD recuperado), used (ids ligados que valeram), notes }
export function powersFor(d, tg, armed = [], room = 2) {
  const out = { dice: [], steps: 0, mod: 0, over: 0, pd: 0, heal: 0, used: [], notes: [] };
  if (!d) return out;
  const add = (die, note) => { if (out.dice.length >= room) { out.notes.push(`${note}: não coube (máximo de 4 dados)`); return false; } out.dice.push(die); out.notes.push(`${note}: +d${die}`); return true; };
  if (tg.kind === 'tra' && hasPw(d, 'estoico')) {
    add(6, 'Estoico');
    if (!d.tra) { out.heal = Math.min(9 + curaMais(d), d.pdMax - d.pd); out.notes.push(`Estoico: recupera ${out.heal} PD`); }
  }
  if (tg.exa && hasPw(d, 'observador')) add([4, 6, 8, 10][T4(d)], 'Observador');
  if (tg.key && hasPw(d, 'perito') && T4(d) > 2 && d.hab.find((x) => x.p === 'perito').o === tg.key) { out.over += 1; out.notes.push('Perito: +1'); }
  if (tg.exa && hasPw(d, 'obcecado')) { out.mod += 1; out.notes.push('Obcecado por Detalhes: +1'); }
  if (tg.key === 'inspecionar' && hasPw(d, 'obcecado')) { out.steps += 1; out.notes.push('Obcecado por Detalhes: +1 passo'); }
  for (const id of armed) {
    const p = POWER_BY[id];
    const b = p?.boost && hasPw(d, id) ? boostOf(d, id) : null;
    if (!b || !boostFits(b.when, tg)) continue;
    if (d.pd + out.heal - out.pd < b.pd) { out.notes.push(`${p.n}: faltou PD`); continue; }
    if (add(b.die, p.n)) { out.pd += b.pd; out.used.push(id); out.notes.push(`${p.n}: −${b.pd} PD`); }
  }
  return out;
}

// ---------------------------------------------------------- fichas prontas (A Noite do Krampus, playtest gamma)
const at = (fis, men, emo) => ({ fis, men, emo });
export const READY = [
  {
    id: 'raven', name: 'Raven', perfil: 'executor', voc: 'Focado', idade: '29', at: at(10, 8, 6), nat: 'equ', pvMax: 28, pdMax: 24,
    sk: { atletismo: 8, luta: 6, pontaria: 10, vigor: 10, 'aptidao:tatica': 10, maquinas: 10, percepcao: 8, sobrevivencia: 8, disciplina: 6, intimidar: 6 },
    hab: [habOf('impeto'), habOf('estoico'), habOf('parabellum'), habOf('focado')],
    hist: 'Ex-piloto militar. Uma missão de paz a marcou, e ela não fala do assunto. Hoje voa na aviação civil e serve à Ordo Realitas.',
    rel: [['Heitor', 3, 'Confia nela sem pedir explicações.'], ['Antônio', 2, 'Um mentor discreto, bom com segredos pesados.'], ['Val', 1, 'Escolheu curar em vez de ferir.'], ['Amanda', 0, 'Parece fechada demais para o campo.']],
  },
  {
    id: 'heitor', name: 'Heitor', perfil: 'executor', voc: 'Marcial', idade: '31', at: at(10, 6, 8), nat: 'fis', pvMax: 34, pdMax: 20,
    sk: { atletismo: 10, luta: 10, pontaria: 8, vigor: 8, 'aptidao:tatica': 8, inspecionar: 6, percepcao: 10, disciplina: 6, intimidar: 6 },
    hab: [habOf('impeto', { sp: 5 }), habOf('incansavel'), habOf('linhadetiro'), habOf('marcial')],
    hist: 'Ex-policial, grande e com uma cicatriz no pescoço. Protege a equipe na linha de frente e ajuda nas investigações.',
    rel: [['Raven', 3, 'Confia nela de olhos fechados.'], ['Val', 2, 'Sorri mais quando Val cuida do time.'], ['Amanda', 1, 'Lê uma cena como ninguém.'], ['Antônio', 0, 'Respeita o veterano, mas prefere ação.']],
  },
  {
    id: 'amanda', name: 'Amanda', perfil: 'analista', voc: 'Observador', idade: '25', at: at(8, 8, 8), nat: 'equ', pvMax: 26, pdMax: 26,
    sk: { crime: 6, 'aptidao:burocracia': 8, 'aptidao:exatas': 8, inspecionar: 10, maquinas: 6, medicina: 6, percepcao: 10, tecnologia: 10, disciplina: 6, enganacao: 6, intuicao: 8 },
    hab: [habOf('analise'), habOf('focomental'), habOf('olhar'), habOf('observador')],
    hist: 'Perita criminal desconfiada. Entrou para a Ordem depois de achar num caso um elemento químico que a ciência não explica.',
    rel: [['Val', 3, 'A calma de Val a faz baixar a guarda.'], ['Antônio', 2, 'Dividem o rigor com os fatos.'], ['Heitor', 1, 'Desconfia de gente armada, mas vê a disciplina dele.'], ['Raven', 0, 'Não sabe lidar com o jeito direto dela.']],
  },
  {
    id: 'antonio', name: 'Antônio', perfil: 'analista', voc: 'Mentor', idade: '60', at: at(6, 12, 6), nat: 'equ', pvMax: 24, pdMax: 24,
    sk: { crime: 8, furtividade: 6, pontaria: 6, 'aptidao:burocracia': 8, 'aptidao:humanas': 10, inspecionar: 8, ocultismo: 10, percepcao: 8, tecnologia: 6, disciplina: 10, enganacao: 8, intuicao: 8 },
    hab: [habOf('analise'), habOf('descoberta'), habOf('obcecado'), habOf('mentor')],
    hist: 'Pesquisador universitário que finge estudos sem futuro. Por trás da fachada, usa os laboratórios para estudar o Outro Lado para a Ordem.',
    rel: [['Raven', 3, 'Vê nela uma força rara.'], ['Amanda', 2, 'O ceticismo dela equilibra as hipóteses dele.'], ['Val', 1, 'Admira quem rompeu com o passado da família.'], ['Heitor', 0, 'Pouca paciência um com o outro.']],
  },
  {
    id: 'val', name: 'Val', perfil: 'vigilante', voc: 'Curandeiro', idade: '28', at: at(6, 10, 8), nat: 'emo', pvMax: 18, pdMax: 32,
    sk: { pontaria: 10, 'aptidao:exatas': 10, inspecionar: 6, medicina: 10, ocultismo: 8, percepcao: 6, tecnologia: 10, carisma: 8, disciplina: 10, enganacao: 6, intuicao: 8 },
    hab: [habOf('prontidao'), habOf('sextosentido'), habOf('socorrista'), habOf('curandeiro')],
    hist: 'De uma família de caçadores. Sobreviveu a um encontro com o paranormal e foi estudar medicina para salvar vidas.',
    rel: [['Amanda', 3, 'Sente que ela precisa de companhia.'], ['Heitor', 2, 'Cuidam um do outro no perigo.'], ['Antônio', 1, 'Gosta da curiosidade dele.'], ['Raven', 0, 'Observa de longe as cicatrizes dela.']],
  },
];
export const readyChar = (id) => {
  const r = READY.find((x) => x.id === id);
  if (!r) return null;
  const { id: _, rel, ...d } = r;
  return JSON.parse(JSON.stringify({ ...d, set: 'mod', lv: 6, pv: d.pvMax, pd: d.pdMax, rel: rel.map(([n, g, x]) => ({ n, g, x })) }));
};
export const READY_STEPS = 6; // passos de atributo de cada ficha pronta de nível 6
