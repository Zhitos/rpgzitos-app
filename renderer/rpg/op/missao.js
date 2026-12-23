// Gerador de missões de Ordem Paranormal: contas puras (sem tela). O elemento escolhido guia a missão inteira: enredo
// (enredos.js), clima, rastros e criatura (estudio/elementos.js, a mesma base do Studio) e as ameaças e rituais da mesa.
import { ENREDOS, CONDUZIR } from './enredos.js';
import { CLIMA, RASTRO, BICHO, PARTES } from '../../../estudio/elementos.js';
import { ELEM, SK_BY, balance, clamp } from './rules.js';

export const REALIDADE = 'realidade';
export const SEM_ELEMENTO = 'Sem elemento (mundo real)';
const maius = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const media = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);

// as ameaças que combinam: as do elemento e, nas uniões, também as dos dois que a formam. Sem elemento, só pessoas
// que dão um confronto (quem está ali para conversar fica de fora).
const CIVIS = ['Bêbado Local', 'Burocrata', 'Médico'];
export function ameacasDe(el, lista) {
  if (el === REALIDADE) return lista.filter((m) => m.tipo === 'Pessoa' && !CIVIS.includes(m.n) && (!m.el || m.el === REALIDADE));
  const els = [el, ...(PARTES[el] || [])];
  return lista.filter((m) => els.includes(m.el) || (m.el2 || []).includes(el) || (el === 'medo' && m.bn === 'degolificada'));
}

export function rituaisDe(el, lista, circulo) {
  // no mundo real não há ritual sorteado: o que existe de paranormal está no elo do enredo
  const els = [el, ...(PARTES[el] || [])];
  return lista.filter((r) => r.ci <= circulo && (r.el || []).some((e) => els.includes(e)));
}

// D: dados da mesa (ameacas, rituais) · nex: NEX de cada agente · el: elemento, 'realidade' ou '' (sorteia entre os do cadastro)
// antes: a missão anterior, para não repetir o enredo · r: sorteio de 0 a 1
export function sortearMissao({ D, el = '', nex = [], antes = null, r = Math.random }) {
  const um = (a) => a[Math.floor(r() * a.length)];
  const varios = (a, n) => { const c = [...a], o = []; while (c.length && o.length < n) o.push(c.splice(Math.floor(r() * c.length), 1)[0]); return o; };
  const id = el === REALIDADE || ELEM[el] ? el : um(Object.keys(ELEM));
  // elemento criado na mesa ainda não tem enredo próprio: a história parte do mundo real e as ameaças são as dele
  const base = ENREDOS[id] ? id : REALIDADE;
  const E = um(ENREDOS[base].filter((e) => ENREDOS[base].length < 2 || e.t !== antes?.titulo));
  const soma = nex.reduce((s, x) => s + x, 0) || 20;
  const nivel = nex.length ? media(nex) : 5;
  const dt = nivel <= 20 ? 15 : nivel <= 50 ? 20 : 25;
  const circulo = nivel < 25 ? 1 : nivel < 55 ? 2 : nivel < 85 ? 3 : 4;
  const vd = clamp(Math.round(soma * (0.8 + r() * 0.4)), 10, 400);

  // confronto: uma ameaça principal que o grupo aguenta e, com o VD que sobra, alguns acompanhantes
  const todas = ameacasDe(id, D.ameacas || []).filter((m) => m.vd > 0 && m.vd <= vd);
  const porVd = todas.sort((a, b) => b.vd - a.vd);
  const fortes = porVd.filter((m) => m.vd >= vd * 0.45);
  const chefe = fortes.length ? um(fortes) : porVd[0] || null;
  const grupo = chefe ? [{ n: chefe.n, id: chefe.id, vd: chefe.vd, q: 1 }] : [];
  const resta = chefe ? vd - chefe.vd : 0;
  const menor = um(porVd.filter((m) => m !== chefe && m.vd <= resta && m.vd < chefe.vd).slice(0, 5)) || null;
  if (menor) grupo.push({ n: menor.n, id: menor.id, vd: menor.vd, q: clamp(Math.floor(resta / menor.vd), 1, 4) });

  const bicho = BICHO[id] && id !== REALIDADE ? BICHO[id].map(um) : null;
  const clima = varios(CLIMA[base] || [], 2);
  return {
    el: id, titulo: E.t, lugar: um(E.lug), fato: E.fato, gancho: E.gancho, quem: um(E.quem), elo: E.elo || '',
    clima, rastro: um(RASTRO[base] || ['']) || '', vira: um(E.vira),
    pistas: E.pis.map(([sk, x], i) => ({ sk, n: SK_BY[sk]?.n || sk, dt: dt + (i === 2 ? 5 : 0), x })),
    ameacas: grupo, vd: grupo.reduce((s, x) => s + x.vd * x.q, 0) || vd, equilibrio: balance(soma, grupo.reduce((s, x) => s + x.vd * x.q, 0) || vd).label,
    forma: bicho ? `${bicho[0]}. ${maius(bicho[1])} e ${bicho[2]}.` : '',
    rituais: varios(rituaisDe(id, D.rituais || [], circulo), 2).map((x) => ({ n: x.n, ci: x.ci })),
    conf: E.conf, fim: E.fim, dil: E.dil, conduzir: CONDUZIR[base],
  };
}

export const nomeDoElemento = (el) => (el === REALIDADE ? SEM_ELEMENTO : ELEM[el]?.n || el);
export const listaAmeacas = (x) => x.ameacas.map((a) => `${a.q > 1 ? a.q + 'x ' : ''}${a.n} (VD ${a.vd})`).join(', ');

// as partes da missão na ordem em que o Mestre usa: [rótulo, texto]
export function partesDaMissao(x) {
  return [
    ['Elemento', nomeDoElemento(x.el)], ['Lugar', x.lugar + '.'], ['Como o caso chega', x.gancho], ['O que está acontecendo', x.fato], ['Quem está por trás', x.quem + '.'], ['O elo com o paranormal', x.elo],
    ['Chegada', x.clima.join(' ')], ['O que as testemunhas contam', x.rastro && maius(x.rastro) + '.'],
    ...x.pistas.map((p, i) => [`Pista ${i + 1} (${p.n} DT ${p.dt})`, p.x]),
    ['Reviravolta', x.vira], ['Confronto', x.conf],
    ['Ameaças', x.ameacas.length ? `${listaAmeacas(x)}. VD total ${x.vd}: ${x.equilibrio.toLowerCase()}.` : `Nenhuma ameaça da mesa combina com este grupo. Crie uma com VD perto de ${x.vd}.`],
    ['Ideia para uma criatura própria', x.forma], ['Rituais em jogo', x.rituais.map((r) => `${r.n} (${r.ci}º círculo)`).join(', ')],
    ['Como encerrar', x.fim], ['Escolha difícil', x.dil], ['Para conduzir', x.conduzir],
  ].filter(([, t]) => t);
}
export const textoDaMissao = (x) => partesDaMissao(x).map(([a, b]) => `${a}: ${b}`).join('\n\n');
