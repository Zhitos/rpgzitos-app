// Texto de outro sistema (Ordem Paranormal, d20 e parecidos) lido para o Assimilação: o que o Studio reconhece no texto e como cada
// coisa vira regra daqui. São sugestões do Studio, nunca regras do livro: quem mestra troca o que quiser na missão pronta.
import { norm } from './sorte.js';

// elemento de lá, mutação daqui: Sangue é fome e fúria (o corpo que muda para vencer); Morte, a doença e a crosta; Conhecimento, o estranho
// que floresce; Energia, o que se ajusta ao lugar. Medo não é um corpo: é o clima da cena
const MUT = { sangue: 'evolutiva', morte: 'inoportuna', conhecimento: 'singular', energia: 'adaptativa' };
const NOME = { evolutiva: 'Evolutiva', inoportuna: 'Inoportuna', singular: 'Singular', adaptativa: 'Adaptativa' };
// perícia de lá, teste daqui (atributo com aptidão)
export const PERICIAS = [
  ['investiga', 'Investigação', 'Sagacidade com Erudição'], ['ocultismo', 'Ocultismo', 'Sagacidade com Erudição'], ['ciencias', 'Ciências', 'Sagacidade com Biologia'], ['medicina', 'Medicina', 'Sagacidade com Medicina'],
  ['tecnologia', 'Tecnologia', 'Sagacidade com Engenharia'], ['atualidades', 'Atualidades', 'Sagacidade com Geografia'], ['percepcao', 'Percepção', 'Percepção com Sobrevivência'], ['intuicao', 'Intuição', 'Percepção com Medicina'],
  ['sobreviv', 'Sobrevivência', 'Resolução com Sobrevivência'], ['vontade', 'Vontade', 'Resolução com Segurança'], ['atletismo', 'Atletismo', 'Potência com Atletismo'], ['luta', 'Luta', 'Potência com Armas'],
  ['pontaria', 'Pontaria', 'Reação com Armas'], ['furtividade', 'Furtividade', 'Reação com Furtividade'], ['diplomacia', 'Diplomacia', 'Influência com Expressão'], ['enganacao', 'Enganação', 'Influência com Expressão'],
  ['intimidacao', 'Intimidação', 'Influência com Expressão'], ['pilotagem', 'Pilotagem', 'Reação com Manufaturas'], ['crime', 'Crime', 'Reação com Furtividade'],
];
const REGRAS = [
  [/\bsanidade\b|\bsan\b/, 'Sanidade vira Determinação: quem se abala gasta Determinação, e no zero entra a Tragédia.'],
  [/pontos? de esfor[cç]o|\bpe\b/, 'Pontos de Esforço viram Determinação.'],
  [/pontos? de vida|\bpv\b|\bhp\b/, 'Pontos de vida não existem em conflito: criaturas e adversários têm objetivos em Sucessos. A Saúde da ficha serve só para o token na mesa.'],
  [/\bnex\b|exposi[cç]ao paranormal/, 'NEX não existe: o corpo muda pelo Teste de Assimilação, e cada mudança é uma mutação.'],
  [/iniciativa/, 'Iniciativa não existe: o conflito corre em rodadas, e o Assimilador ativa o que a ameaça tem.'],
  [/\brituais?\b/, 'Ritual vira ativação da ameaça ou item assimilado, conforme quem usa.'],
  [/\bd20\b/, 'Os testes daqui não usam d20: contam Sucessos.'],
  [/agentes?|ordem paranormal|\bordem\b.*\bagentes?\b/, 'Agentes da Ordem viram sobreviventes comuns: ninguém tem treinamento oficial, e quem investiga o faz por necessidade.'],
];
const sucessos = (dt) => Math.min(3, Math.max(1, Math.round((dt - 10) / 5)));

export function adaptar(texto) {
  const t = norm(String(texto || '')), notas = [], testes = [];
  let elemento = '';
  const els = Object.keys(MUT).map((e) => [e, (t.match(new RegExp(`\\b${e}\\b`, 'g')) || []).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  for (const [e] of els) notas.push(`${e[0].toUpperCase() + e.slice(1)} vira a mutação ${NOME[MUT[e]]}, que fica com o que o texto atribui a esse elemento.`);
  if (els.length) elemento = MUT[els[0][0]];
  if (/\bmedo\b/.test(t)) notas.push('Medo não é uma mutação: vira o clima das cenas e a Determinação de quem enfrenta.');
  const dts = [...new Set([...t.matchAll(/\bdt\s*(\d{1,2})\b/g)].map((x) => +x[1]))].sort((a, b) => a - b);
  if (dts.length) notas.push(`DT vira Sucessos: ${dts.map((d) => `DT ${d} é ${sucessos(d)} ${sucessos(d) > 1 ? 'Sucessos' : 'Sucesso'}`).join(', ')}.`);
  for (const [rx, nota] of REGRAS) if (rx.test(t)) notas.push(nota);
  for (const [k, de, para] of PERICIAS) if (new RegExp(`\\b${k}`).test(t) && !(k === 'vontade' && !/teste|vontade \d|dt/.test(t))) testes.push([de, para]);
  return { estrangeiro: notas.length > 0 || testes.length > 0, notas, testes, elemento };
}
