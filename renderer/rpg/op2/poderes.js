// Ordem 2: poderes e fichas prontas do playtest gamma. As descrições são resumos com palavras nossas.
// Um item de "hab" da ficha com p = id daqui ganha os botões e os bônus automáticos; sem p, é só uma anotação.


// boost: gasta PD antes de rolar para somar um dado (when: em que teste vale)
// kind: act = botão próprio · aj = aparece no cartão da rolagem · pas = age sozinho
export const POWERS = [
  { id: 'impeto', n: 'Ímpeto', pf: 'executor', sp: 3, kind: 'act', x: 'Cada teste que falha enche um espaço da barra. Como ação livre, gaste 1 espaço para +d4 num teste, ou 3 para subir um atributo em um passo até o fim da cena. A barra esvazia no fim da cena. Com 5 espaços, também dá para gastar 2 e receber +d10.' },
  { id: 'estoico', n: 'Estoico', pf: 'executor', kind: 'pas', x: '+d6 em testes de trauma. No primeiro teste de trauma da cena, recupera 9 PD.' },
  { id: 'parabellum', n: 'Para Bellum', pf: 'executor', kind: 'pas', x: '+2 de dano com armas de fogo.' },
  { id: 'focado', n: 'Focado', pf: 'executor', voc: 1, kind: 'boost', boost: { when: 'fis', pd: 4, die: 8 }, x: 'Num teste de Físico, gaste 4 PD para +d8.' },
  { id: 'incansavel', n: 'Incansável', pf: 'executor', kind: 'act', x: 'Uma vez por cena de conflito, gaste 5 PV para uma ação extra.' },
  { id: 'linhadetiro', n: 'Linha de Tiro', pf: 'executor', kind: 'boost', boost: { when: 'fogo', pd: 2, die: 10 }, x: 'Num ataque com arma de fogo, gaste 2 PD para +d10.' },
  { id: 'marcial', n: 'Marcial', pf: 'executor', voc: 1, kind: 'boost', boost: { when: 'atk', pd: 4, die: 10 }, x: 'Num teste de ataque, gaste 4 PD para +d10.' },
  { id: 'analise', n: 'Análise', pf: 'analista', sp: 4, kind: 'act', x: 'Gaste uma ação para receber 2 marcadores (máximo 4). Depois de rolar um teste, cada marcador muda um dado em +1 ou −1, sem passar do máximo dele. Os marcadores somem no fim da cena.' },
  { id: 'focomental', n: 'Foco Mental', pf: 'analista', kind: 'boost', boost: { when: 'men', pd: 4, die: 8 }, x: 'Num teste de Mente, gaste 4 PD para +d8.' },
  { id: 'olhar', n: 'Olhar Infalível', pf: 'analista', kind: 'aj', x: 'Num teste para examinar, gaste 2 PD para rolar de novo um dos dados.' },
  { id: 'observador', n: 'Observador', pf: 'analista', voc: 1, kind: 'pas', x: 'Ao investigar, escolhe duas perícias do ponto de interesse. Se for examinar, recebe +d8.' },
  { id: 'descoberta', n: 'Amor pela Descoberta', pf: 'analista', kind: 'pas', x: 'Quando examina um ponto de interesse e descobre algo novo, recupera 1 PD.' },
  { id: 'obcecado', n: 'Obcecado por Detalhes', pf: 'analista', kind: 'pas', x: '+1 em testes para examinar e um passo a mais em testes de Inspecionar.' },
  { id: 'mentor', n: 'Mentor', pf: 'analista', voc: 1, kind: 'act', x: 'Ao ajudar alguém, teste a perícia usada (DT 7). Se passar, a pessoa pode trocar um dado que rolou pela sua rolagem alta.' },
  { id: 'prontidao', n: 'Prontidão', pf: 'vigilante', kind: 'aj', x: 'Uma vez por rodada, quando você ou alguém em alcance curto faz um teste, gaste 2 PD para rolar de novo um dado que não tenha saído 1.' },
  { id: 'sextosentido', n: 'Sexto Sentido', pf: 'vigilante', kind: 'act', x: 'Uma vez por cena, gaste 3 PD e teste Intuição (DT 10). Se passar, o Mestre escolhe: uma dica sobre a cena ou um d10 para usar até o fim dela.' },
  { id: 'socorrista', n: 'Socorrista', pf: 'vigilante', kind: 'act', x: 'Gaste uma ação e 2 PD para curar um aliado em alcance curto: teste Medicina (DT 10) e, se passar, ele recupera a sua rolagem alta em PV. Uma vez por cena em cada pessoa, que não age nessa rodada.' },
  { id: 'curandeiro', n: 'Curandeiro', pf: 'vigilante', voc: 1, kind: 'pas', x: 'Seus efeitos que recuperam PV ou PD recuperam 4 a mais.' },
];
export const POWER_BY = Object.fromEntries(POWERS.map((p) => [p.id, p]));
export const habOf = (id, over = {}) => { const p = POWER_BY[id]; return { n: p.n, x: p.x, p: id, sp: p.sp || 0, u: 0, ...over }; };
export const hasPw = (d, id) => !!d?.hab?.some((x) => x.p === id);
export const VOCS = POWERS.filter((p) => p.voc).map((p) => ({ n: p.n, pf: p.pf }));

// o teste combina com o poder? tg = { at, key, kind, fogo, exa }
export const boostFits = (when, tg) => (when === 'atk' ? tg.kind === 'atk' : when === 'fogo' ? tg.kind === 'atk' && !!tg.fogo : tg.at === when);
// o que os poderes acrescentam a um teste. armed: ids que a pessoa ligou; room: quantos dados ainda cabem.
// Devolve { dice, steps, mod, pd (gasto), heal (PD recuperado), used (ids ligados que valeram), notes }
export function powersFor(d, tg, armed = [], room = 2) {
  const out = { dice: [], steps: 0, mod: 0, pd: 0, heal: 0, used: [], notes: [] };
  if (!d) return out;
  const add = (die, note) => { if (out.dice.length >= room) { out.notes.push(`${note}: não coube (máximo de 4 dados)`); return false; } out.dice.push(die); out.notes.push(`${note}: +d${die}`); return true; };
  if (tg.kind === 'tra' && hasPw(d, 'estoico')) {
    add(6, 'Estoico');
    if (!d.tra) { out.heal = Math.min(9 + (hasPw(d, 'curandeiro') ? 4 : 0), d.pdMax - d.pd); out.notes.push(`Estoico: recupera ${out.heal} PD`); }
  }
  if (tg.exa && hasPw(d, 'observador')) add(8, 'Observador');
  if (tg.exa && hasPw(d, 'obcecado')) { out.mod += 1; out.notes.push('Obcecado por Detalhes: +1'); }
  if (tg.key === 'inspecionar' && hasPw(d, 'obcecado')) { out.steps += 1; out.notes.push('Obcecado por Detalhes: +1 passo'); }
  for (const id of armed) {
    const p = POWER_BY[id];
    if (!p?.boost || !hasPw(d, id) || !boostFits(p.boost.when, tg)) continue;
    if (d.pd + out.heal - out.pd < p.boost.pd) { out.notes.push(`${p.n}: faltou PD`); continue; }
    if (add(p.boost.die, p.n)) { out.pd += p.boost.pd; out.used.push(id); out.notes.push(`${p.n}: −${p.boost.pd} PD`); }
  }
  return out;
}

// ---------------------------------------------------------- fichas prontas (A Noite do Krampus, playtest gamma)
const at = (fis, men, emo) => ({ fis, men, emo });
export const READY = [
  {
    id: 'raven', name: 'Raven', perfil: 'executor', voc: 'Focado', idade: '29', at: at(10, 8, 6), pvMax: 28, pdMax: 24,
    sk: { atletismo: 8, luta: 6, pontaria: 10, vigor: 10, 'aptidao:tatica': 10, maquinas: 10, percepcao: 8, sobrevivencia: 8, disciplina: 6, intimidar: 6 },
    hab: [habOf('impeto'), habOf('estoico'), habOf('parabellum'), habOf('focado')],
    hist: 'Ex-piloto militar. Uma missão de paz a marcou, e ela não fala do assunto. Hoje voa na aviação civil e serve à Ordo Realitas.',
    rel: [['Heitor', 3, 'Confia nela sem pedir explicações.'], ['Antônio', 2, 'Um mentor discreto, bom com segredos pesados.'], ['Val', 1, 'Escolheu curar em vez de ferir.'], ['Amanda', 0, 'Parece fechada demais para o campo.']],
  },
  {
    id: 'heitor', name: 'Heitor', perfil: 'executor', voc: 'Marcial', idade: '31', at: at(10, 6, 8), pvMax: 34, pdMax: 20,
    sk: { atletismo: 10, luta: 10, pontaria: 8, vigor: 8, 'aptidao:tatica': 8, inspecionar: 6, percepcao: 10, disciplina: 6, intimidar: 6 },
    hab: [habOf('impeto', { sp: 5 }), habOf('incansavel'), habOf('linhadetiro'), habOf('marcial')],
    hist: 'Ex-policial, grande e com uma cicatriz no pescoço. Protege a equipe na linha de frente e ajuda nas investigações.',
    rel: [['Raven', 3, 'Confia nela de olhos fechados.'], ['Val', 2, 'Sorri mais quando Val cuida do time.'], ['Amanda', 1, 'Lê uma cena como ninguém.'], ['Antônio', 0, 'Respeita o veterano, mas prefere ação.']],
  },
  {
    id: 'amanda', name: 'Amanda', perfil: 'analista', voc: 'Observador', idade: '25', at: at(8, 8, 8), pvMax: 26, pdMax: 26,
    sk: { crime: 6, 'aptidao:burocracia': 8, 'aptidao:exatas': 8, inspecionar: 10, maquinas: 6, medicina: 6, percepcao: 10, tecnologia: 10, disciplina: 6, enganacao: 6, intuicao: 8 },
    hab: [habOf('analise'), habOf('focomental'), habOf('olhar'), habOf('observador')],
    hist: 'Perita criminal desconfiada. Entrou para a Ordem depois de achar num caso um elemento químico que a ciência não explica.',
    rel: [['Val', 3, 'A calma de Val a faz baixar a guarda.'], ['Antônio', 2, 'Dividem o rigor com os fatos.'], ['Heitor', 1, 'Desconfia de gente armada, mas vê a disciplina dele.'], ['Raven', 0, 'Não sabe lidar com o jeito direto dela.']],
  },
  {
    id: 'antonio', name: 'Antônio', perfil: 'analista', voc: 'Mentor', idade: '60', at: at(6, 12, 6), pvMax: 24, pdMax: 24,
    sk: { crime: 8, furtividade: 6, pontaria: 6, 'aptidao:burocracia': 8, 'aptidao:humanas': 10, inspecionar: 8, ocultismo: 10, percepcao: 8, tecnologia: 6, disciplina: 10, enganacao: 8, intuicao: 8 },
    hab: [habOf('analise'), habOf('descoberta'), habOf('obcecado'), habOf('mentor')],
    hist: 'Pesquisador universitário que finge estudos sem futuro. Por trás da fachada, usa os laboratórios para estudar o Outro Lado para a Ordem.',
    rel: [['Raven', 3, 'Vê nela uma força rara.'], ['Amanda', 2, 'O ceticismo dela equilibra as hipóteses dele.'], ['Val', 1, 'Admira quem rompeu com o passado da família.'], ['Heitor', 0, 'Pouca paciência um com o outro.']],
  },
  {
    id: 'val', name: 'Val', perfil: 'vigilante', voc: 'Curandeiro', idade: '28', at: at(6, 10, 8), pvMax: 18, pdMax: 32,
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
