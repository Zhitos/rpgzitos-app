// Assimilação como missão pronta (.rpgmissao): a campanha de "Levar para a mesa" (já com os conflitos de cada ameaça) mais um roteiro do
// Mestre que segue o que importa neste sistema: a jornada entre as cenas e os confrontos, com objetivos e ativações à mão. Sem tela.
import { packMission, limitOf, toMission } from '../renderer/rpg/missao-dados.js';
import { hash } from './sorte.js';
import { conflitoDe, textoTeste, custo } from './assim.js';
import { linhasJornada } from './jornada.js';

const corta = (t, n) => (String(t).length > n ? String(t).slice(0, n - 1) + '…' : String(t));
const bin = (d) => Uint8Array.from(atob(d), (x) => x.charCodeAt(0));
const soma = (o) => `${o.b}${o.i ? ` + ${o.i} por pessoa` : ''}`;
// c: a campanha que exportar.campanha devolveu para esta missão; img: as mesmas imagens, chave -> { type, data (base64) }
export function pacoteA(m, c, img = {}) {
  c = JSON.parse(JSON.stringify(c));
  const arq = {}, tem = (k) => (img[k] ? k : '');
  for (const [k, v] of Object.entries(c.images || {})) if (/^[\w:.-]{1,60}$/.test(k) && v?.data && bin(v.data).length <= limitOf(v.type)) arq[k] = { type: v.type, name: k, data: bin(v.data) };
  delete c.images;
  const nome = (id) => m.pessoas.find((p) => p.id === id)?.n || m.ameacas.find((a) => a.id === id)?.n || '';
  const passos = [], passo = (ep, title, bl) => passos.push({ id: 'r' + (passos.length + 1), t: 'rot', ord: passos.length + 1, ep, title: corta(title, 80), bl: bl.filter(Boolean).map((b) => ({ ...b, ...(b.x ? { x: corta(b.x, 4000) } : {}) })) });
  const gm = (h, x) => x && { t: 'gm', h, x };
  const J = m.jornada;
  passo('Preparação', 'Antes de começar', [
    gm('Como usar', 'Siga os passos na ordem. Cada cena é seguida do trecho da jornada até a próxima, e os confrontos trazem os objetivos e as ativações. Nada aparece para os jogadores antes de você mostrar.'),
    { t: 'fichas', h: 'Quem joga com quem' }, gm('O que está acontecendo', m.verdade), gm('Gancho e prazo', `${m.gancho}\n\n${m.prazo}`), gm('Reviravolta', m.virada),
    gm('Quem é quem', m.pessoas.map((p) => `${p.n} (${p.rotulo.toLowerCase()}, ${p.oficio}): ${p.jeito}. Segredo: ${p.segredo}`).join('\n\n')),
    J && gm('A região', linhasJornada({ ...J, trechos: [] })[0]),
    m.entendeu?.length && gm('O que o Studio entendeu do texto', m.entendeu.join('\n')),
    m.adaptacao?.estrangeiro && gm('Adaptação para o Assimilação', [...m.adaptacao.notas, ...m.adaptacao.testes.map(([de, para]) => `Teste de ${de}: ${para}.`)].join('\n')),
  ]);
  m.cenas.forEach((s, i) => {
    const lutas = s.ameacas.map((id) => m.ameacas.find((a) => a.id === id)).filter((a) => a?.ficha);
    passo(`Cena ${i + 1}`, s.n, [
      { t: 'sc', h: `Abrir ${s.n}`, sc: i ? s.id : 'main' }, tem('cena:' + s.id) && { t: 'img', h: s.n, f: 'cena:' + s.id, hd: 1 }, { t: 'ler', h: 'Leia em voz alta', x: s.leitura },
      gm('Para o Mestre', s.mestre), gm('Testes', s.testes.map((t) => textoTeste(t, m.sis)).join(', ')),
      gm('Quem está aqui', [...s.pessoas.map(nome), ...s.ameacas.map((id) => `${s.qtd}x ${nome(id)}`)].join(', ') || 'ninguém'),
      ...lutas.flatMap((a) => { const cf = conflitoDe(m, a); return [
        gm(`Confronto: ${a.n}`, [`Dados do Assimilador: ${cf.d.map((n, k) => (n ? `${n}d${[6, 10, 12][k]}` : '')).filter(Boolean).join(', ')}.`, ...cf.ob.map((o) => `${o.n}: ${soma(o)} Sucessos.${o.x ? ` ${o.x}` : ''}`)].join('\n')),
        gm('Ativações', cf.at.map((q) => `${q.n} (${custo(q.c)}): ${q.x}`).join('\n')), { t: 'aba', h: 'Abrir o conflito', tab: 'desafio' }]; }),
      i === m.cenas.length - 1 && gm('No fim', [m.regra, m.fim && `Se o grupo vencer: ${m.fim}`, m.ruim && `Se o grupo falhar: ${m.ruim}`].filter(Boolean).join('\n\n')),
    ]);
    const t = J?.trechos[i];
    if (t) passo(`Jornada ${i + 1}`, `Rumo a ${t.para}`, [
      gm('O caminho', `Saindo de ${t.de}, o grupo vai para ${t.para}. ${t.teste} (${t.dt} ${t.dt > 1 ? 'Sucessos' : 'Sucesso'}), deslocamento ${t.des.toLowerCase()}: quem falha demora, gasta mantimento ou chega separado.`),
      t.evento && gm(`${t.tipo}: ${t.evento.n}`, `${t.evento.x}${t.evento.por ? `\n${t.evento.por}` : ''}`),
    ]);
  });
  c.diary = c.diary.filter((e) => e.t !== 'handout' || !passos.some((p) => p.bl.some((b) => b.hd && b.f === e.img)));
  c.diary.push(...passos.slice(0, 40));
  return packMission({ id: `studio-${hash(m.id || m.titulo).toString(36)}`, ver: Math.max(1, m.verA || 1), sys: 'assim', name: corta(m.titulo, 60), desc: corta(m.resumo, 600), info: `3 a 5 jogadores, ${m.elNome}`, cover: tem('cena:' + m.cenas.at(-1).id) ? 'cena:' + m.cenas.at(-1).id : '', campaign: toMission(c) }, arq);
}
