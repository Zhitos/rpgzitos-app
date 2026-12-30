// Ordem 2: criação rápida e progressão de personagem (playtest gamma, edição Agente de Elite). Só dados e contas; a tela
// fica em criacao-tela.js. Os textos são resumos com palavras nossas. Poderes gerais e especializações não estão no playtest.
import * as O from './rules.js';
import * as P from './poderes.js';

// natureza: quanto PV e PD entram a cada nível
export const NATS = [
  { id: 'fis', n: 'Física', pv: 4, pd: 2 },
  { id: 'emo', n: 'Emocional', pv: 2, pd: 4 },
  { id: 'equ', n: 'Equilibrada', pv: 3, pd: 3 },
];
export const natOf = (id) => NATS.find((x) => x.id === id) || null;

// ocupação: atributos (Físico, Mente, Emoção), natureza e perícias que começam em d6 (o bônus de Mente já está contado)
const oc = (id, n, at, nat, sk, x) => ({ id, n, at: { fis: at[0], men: at[1], emo: at[2] }, nat, sk: sk.split(' '), x });
export const OCUPS = [
  oc('artista', 'Artista', [6, 6, 10], 'equ', 'aptidao:artes carisma enganacao intuicao ocultismo percepcao', 'Músicos, atores, escritores e quem vive de criar.'),
  oc('atleta', 'Atleta', [8, 6, 8], 'fis', 'acrobacia atletismo disciplina luta percepcao vigor', 'Quem compete ou treina o corpo todos os dias.'),
  oc('cientista', 'Cientista', [6, 10, 6], 'emo', 'aptidao:exatas aptidao:humanas aptidao:burocracia disciplina inspecionar intimidar intuicao medicina', 'Pesquisadores e professores.'),
  oc('criminoso', 'Criminoso', [8, 8, 6], 'equ', 'atletismo crime enganacao furtividade intimidar maquinas tecnologia', 'Quem vive, ou viveu, fora da lei.'),
  oc('desgarrado', 'Desgarrado', [8, 6, 8], 'equ', 'atletismo disciplina inspecionar percepcao sobrevivencia vigor', 'Quem aprendeu a se virar longe de casa e das regras.'),
  oc('espiritualista', 'Espiritualista', [6, 6, 10], 'emo', 'carisma disciplina enganacao intuicao medicina ocultismo', 'Gente de fé, de rituais ou de cuidado com a alma.'),
  oc('estudante', 'Estudante', [6, 8, 8], 'equ', 'acrobacia aptidao:atualidades carisma disciplina inspecionar intuicao vigor', 'Da escola à faculdade, curioso sobre tudo.'),
  oc('lutador', 'Lutador', [10, 6, 6], 'equ', 'atletismo disciplina intimidar luta percepcao vigor', 'Boxe, artes marciais ou briga de rua.'),
  oc('medico', 'Médico', [6, 10, 6], 'equ', 'aptidao:burocracia aptidao:exatas carisma disciplina inspecionar intuicao medicina tecnologia', 'Profissionais da saúde em geral.'),
  oc('militar', 'Militar', [8, 8, 6], 'fis', 'aptidao:tatica atletismo intimidar maquinas percepcao pontaria vigor', 'Soldados, policiais e seguranças treinados.'),
  oc('operario', 'Operário', [10, 6, 6], 'fis', 'atletismo inspecionar intimidar luta maquinas vigor', 'Construção, fábrica, campo: trabalho pesado.'),
  oc('escritorio', 'Profissional de escritório', [6, 8, 8], 'emo', 'aptidao:atualidades aptidao:burocracia carisma disciplina inspecionar maquinas tecnologia', 'Advogados, jornalistas, programadores, administradores.'),
];
export const ocupOf = (id) => OCUPS.find((x) => x.id === id) || null;

// o que cada nível dá. poder = poder geral, treino = passos de perícia, esp = especialização
export const NIVEIS = [null,
  ['perfil', 'Habilidade do perfil e da vocação'], ['poder', 'Poder geral'], ['treino', 'Treinamento em perícia'], ['esp', 'Especialização: 1ª habilidade'], ['poder', 'Poder geral'],
  ['treino', 'Treinamento em perícia'], ['esp', 'Especialização: 2ª habilidade'], ['poder', 'Poder geral'], ['treino', 'Treinamento em perícia'], ['esp', 'Especialização: 3ª habilidade']];
const TIER = O.tierOf;
export const SK_MAX = [6, 8, 10, 12]; // maior dado de perícia por patamar
export const AT_MAX = [10, 10, 12, 12];
const idx = (v) => Math.max(0, O.STEPS.indexOf(v === 20 ? 12 : v));

// passos de perícia: na criação e a cada Treinamento, 6 (+1, +2 ou +3 com Mente d8, d10 ou d12). Vale também para trás.
export function treino(d) {
  const times = 1 + [3, 6, 9].filter((n) => d.lv >= n).length;
  const each = 6 + Math.max(0, idx(d.at.men) - 1);
  const max = SK_MAX[TIER(d.lv)];
  const per = d.hab.find((x) => x.p === 'perito' && x.o)?.o;
  let used = 0;
  const over = [];
  for (const [k, v] of Object.entries(d.sk)) {
    if (k === per) { used += ocupOf(d.oc)?.sk.includes(k) ? 1 : 0; continue; } // a perícia do Perito sobe sozinha; só o treino da ocupação conta
    used += idx(v);
    if (v > max) over.push(k);
  }
  return { total: times * each, used, left: times * each - used, max, each, over };
}
// pontos de relação: metade do dado de Emoção, mais os do Cativante
export function pontosRel(d) {
  const total = Math.floor(d.at.emo / 2) + (P.hasPw(d, 'cativante') ? TIER(d.lv) + 1 : 0);
  const used = d.rel.reduce((t, x) => t + x.g, 0);
  return { total, used, left: total - used };
}
// PV e PD que o nível lv acrescenta (natureza e, na troca de patamar, Robusto e Resoluto)
export function ganhoDoNivel(d, lv) {
  const n = natOf(d.nat) || natOf('equ');
  const up = lv === 1 || [3, 6, 9].includes(lv);
  return { pv: n.pv + (up && P.hasPw(d, 'robusto') ? 3 : 0), pd: n.pd + (up && P.hasPw(d, 'resoluto') ? 3 : 0) };
}
// sobe (ou desce) um nível: PV e PD, e a perícia do Perito
export function mudaNivel(d, dir) {
  const lv = O.clamp(d.lv + dir, 1, 10);
  if (lv === d.lv) return d;
  const g = ganhoDoNivel(d, dir > 0 ? lv : d.lv);
  const pvMax = O.clamp(d.pvMax + dir * g.pv, 1, 99), pdMax = O.clamp(d.pdMax + dir * g.pd, 1, 99);
  const n = { ...d, lv, pvMax, pdMax, pv: O.clamp(d.pv + dir * g.pv, 0, pvMax), pd: O.clamp(d.pd + dir * g.pd, 0, pdMax) };
  return perito(n, d);
}
// a perícia do Perito segue o patamar: d8, d10, d12
function perito(d, was) {
  const k = d.hab.find((x) => x.p === 'perito' && x.o)?.o;
  if (!k) return d;
  const die = P.peritoDie(d.lv);
  const cur = O.skDie(d, k);
  return cur === die || (cur > die && cur !== P.peritoDie(was?.lv ?? d.lv)) ? d : { ...d, sk: { ...d.sk, [k]: die } };
}
// ficha de 1º nível pelo modo rápido: perfil, vocação (com a escolha dela, o) e ocupação
export function criar({ perfil, voc, o = '', ocup, name = '' }) {
  const c = ocupOf(ocup) || OCUPS[0];
  const n = natOf(c.nat);
  const d = O.newChar(name, 'mod');
  const pfAb = { executor: 'impeto', analista: 'analise', vigilante: 'prontidao' }[perfil] || 'impeto';
  const v = P.VOC_BY[voc] || P.VOC_BY.robusto;
  Object.assign(d, { perfil, voc: v.n, oc: c.id, nat: c.nat, lv: 1, at: { ...c.at }, sk: Object.fromEntries(c.sk.map((k) => [k, 6])), hab: [P.habOf(pfAb), P.habOf(v.id, o ? { o } : {})] });
  d.pvMax = c.at.fis + n.pv + (v.id === 'robusto' ? 3 : 0);
  d.pdMax = c.at.emo + n.pd + (v.id === 'resoluto' ? 3 : 0);
  d.pv = d.pvMax;
  d.pd = d.pdMax;
  return O.cleanChar(perito(d));
}
// troca a escolha de uma vocação. No Perito, a perícia antiga volta ao que a ocupação dava
export function trocaEscolha(d, id, o) {
  const was = d.hab.find((x) => x.p === id)?.o;
  const n = { ...d, hab: d.hab.map((x) => { if (x.p !== id) return x; const { o: _, ...y } = x; return o ? { ...y, o } : y; }) };
  if (id !== 'perito' || was === o) return n;
  const sk = { ...d.sk };
  if (was && sk[was] === P.peritoDie(d.lv)) { if (ocupOf(d.oc)?.sk.includes(was)) sk[was] = 6; else delete sk[was]; }
  return perito({ ...n, sk });
}
