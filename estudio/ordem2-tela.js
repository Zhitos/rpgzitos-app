// A parte da missão que só o Ordem 2 tem, na tela: pontos de interesse, a caçada e os agentes prontos. Tudo pode ser mudado aqui.
import { h } from './tela.js';
import { PERICIAS, FRACOS } from './ordem2-textos.js';
import { linhasO2, fraquezaDe, PERFIL_NOME } from './ordem2.js';
import { TOOLS } from '../renderer/rpg/op2/compendio.js';

const minus = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export const fichaTela = (a) => [...linhasO2(a.o2), fraquezaDe(a.o2) && ['Fraqueza', fraquezaDe(a.o2)], ...a.o2.hab.map((q) => [q.n, q.x])].filter(Boolean);
// a pista mudou na parte de Pistas: a linha dela no ponto de interesse muda junto
export function pistaMudou(m, k, antes, novo) { for (const p of m.o2?.pontos || []) for (const q of p.rows) if (q.pista === k.id) q.x = `${k.n}. ${k.x}`; else if (antes && q.x.startsWith(`${k.n}: `)) q.x = q.x.split(minus(antes)).join(minus(novo)); }

// ctx: { texto, salvar, remontar, retrato(p) -> [quadro, botões], renomear }
export function secaoInvestigacao(M, { texto, salvar, remontar }) {
  const linha = (p, q, i) => h('li', {}, h('div', { class: 'teste' },
    h('select', { 'aria-label': `Perícia da pista ${i + 1} de ${p.n}`, onchange: (e) => { q.sk = e.target.value; salvar(); } }, Object.entries(PERICIAS).map(([n, id]) => h('option', { value: id, selected: id === q.sk }, n))),
    h('label', {}, 'DT', h('input', { type: 'number', min: 1, max: 30, value: q.dt, 'aria-label': `Dificuldade da pista ${i + 1} de ${p.n}`, onchange: (e) => { q.dt = Math.min(30, Math.max(1, Math.round(+e.target.value) || 8)); e.target.value = q.dt; salvar(); } })),
    p.rows.length > 1 && h('button', { type: 'button', class: 'texto', 'aria-label': `Tirar a pista ${i + 1} de ${p.n}`, onclick: () => { p.rows.splice(i, 1); salvar(); remontar(); } }, 'Tirar')), texto('p', '', q, 'x'));
  const ponto = (p) => h('article', { class: 'ponto' + (p.so ? ' oculto' : '') }, h('header', {}, h('b', { class: 'num' }, p.num), texto('h4', '', p, 'n')), p.so && h('p', { class: 'papel' }, 'Escondido até alguém descobrir'), texto('p', 'leituraP', p, 'x'),
    h('ul', { class: 'linhasP' }, p.rows.map((q, i) => linha(p, q, i))), p.rows.length < 12 && h('button', { type: 'button', onclick: () => { p.rows.push({ sk: 'percepcao', dt: p.rows[0]?.dt || 8, x: 'Escreva aqui o que o grupo descobre.' }); salvar(); remontar(); } }, 'Adicionar pista'),
    p.tools.length > 0 && h('dl', { class: 'ferramentas' }, p.tools.flatMap((t) => [h('dt', {}, TOOLS.find((k) => k.id === t.t)?.n || t.t), h('dd', {}, texto('span', '', t, 'x'))])), h('p', { class: 'papel' }, 'Só o Mestre'), texto('p', 'seg', p, 'oq'));
  return h('section', { class: 'bloco', id: 'investigacao' }, h('h2', {}, 'Investigação'), h('p', { class: 'dica' }, 'Na mesa, os jogadores veem as perícias de cada ponto. As dificuldades e o que cada teste revela ficam só com você.'),
    M.cenas.map((c, i) => { const l = M.o2.pontos.filter((p) => p.cena === c.id); return l.length > 0 && h('div', { class: 'cenaP' }, h('h3', {}, `${i + 1}. ${c.n}`), h('div', { class: 'pontos' }, l.map(ponto))); }));
}
export function secaoCacada(M, { texto }) {
  const o = M.o2, faixa = Object.assign({}, o.preparo.faixas), guarda = (i) => () => (o.preparo.faixas[i] = faixa[i]), par = (t, ...c) => h('div', {}, h('h3', {}, t), ...c);
  return h('section', { class: 'bloco', id: 'cacada' }, h('h2', {}, 'Caçada'), h('div', { class: 'segredo' },
    par('Quem ela procura', texto('p', '', o.alvo, 'regra')), par('O aviso', texto('p', '', o.alvo, 'sinal')), par('Como sair da mira', texto('p', '', o.alvo, 'evita')), par('Pergunte a cada jogador', texto('p', '', o.alvo, 'conta')),
    par('O que a fere', h('p', {}, `Dano de ${FRACOS[o.fraco].n}: ${FRACOS[o.fraco].com}.`)), par('O que a prende aqui', texto('p', '', o.ancora, 'n'), texto('p', '', o.ancora, 'liga')), par('Como destruir', texto('p', '', o.ancora, 'quebra')), par('As três vítimas', ...o.vitimas.map((v) => h('p', {}, `${v.n}, ${v.idade} anos: `, texto('span', '', v, 'ato'))))),
  h('div', { class: 'fases' },
    h('article', { class: 'faseO' }, h('p', { class: 'papel' }, 'Para abrir a missão'), h('h3', {}, 'Introdução'), texto('p', 'leitura abre', o, 'abre')),
    h('article', { class: 'faseO' }, h('p', { class: 'papel' }, 'Antes do confronto, DT 7'), texto('h3', '', o.preparo, 'n'), texto('p', '', o.preparo, 'x'), h('dl', { class: 'ferramentas' }, ['Menos de 20', 'De 20 a 34', 'De 35 a 49', '50 ou mais'].flatMap((t, i) => [h('dt', {}, t), h('dd', {}, texto('span', '', faixa, i, guarda(i)))]))),
    o.fases.map((f, i) => h('article', { class: 'faseO' }, h('p', { class: 'papel' }, `Fase ${i + 1}, bônus de d${f.d}`), texto('h3', '', f, 'n'), texto('p', 'leitura abre', f, 'ler'), f.x && texto('p', '', f, 'x'), texto('p', 'seg abre', f, 'como')))));
}
export function secaoAgentes(M, { texto, renomear, retrato }) {
  return h('section', { class: 'bloco', id: 'agentes' }, h('h2', {}, 'Agentes prontos'), h('p', { class: 'dica' }, `Um de cada tipo, no nível ${M.o2.nivel}. As fichas vão completas para a mesa, com atributos e perícias. Falta escolher os poderes, que cada jogador põe na própria ficha.`),
    h('div', { class: 'grade' }, M.agentes.map((p) => h('article', { class: 'ficha' }, retrato(p), texto('h3', '', p, 'n', renomear), h('p', { class: 'papel' }, `${PERFIL_NOME[p.o2.perfil]}, ${p.oficio}.`), h('p', {}, `Tem ${p.aparencia}. No grupo, ${p.faz}.`), texto('p', 'seg', p, 'segredo')))));
}
