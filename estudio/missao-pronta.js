// Ordem 1 como missão pronta (.rpgmissao): a mesma campanha de "Levar para a mesa", com o roteiro do Mestre por cena,
// para o RPGzitos abrir em "Missões prontas" e a pessoa ajustar pelo próprio app. Sem tela.
import { campanha } from './exportar.js';
import { hash } from './sorte.js';
import { packMission, limitOf, toMission } from '../renderer/rpg/missao-dados.js';

const corta = (t, n) => (String(t).length > n ? String(t).slice(0, n - 1) + '…' : String(t));
const bin = (d) => Uint8Array.from(atob(d), (x) => x.charCodeAt(0));
// img: { chave: { type, data (base64) } }, como em campanha()
export function pacoteO1(m, img = {}, ocupa) {
  const c = campanha(m, img, ocupa), arq = {}, tem = (k) => (img[k] ? k : '');
  for (const [k, v] of Object.entries(c.images || {})) if (/^[\w:.-]{1,60}$/.test(k) && v?.data && bin(v.data).length <= limitOf(v.type)) arq[k] = { type: v.type, name: k, data: bin(v.data) };
  delete c.images;
  const nome = (id) => m.pessoas.find((p) => p.id === id)?.n || m.ameacas.find((a) => a.id === id)?.n || '', passos = [], passo = (ep, title, bl) => passos.push({ id: 'r' + (passos.length + 1), t: 'rot', ord: passos.length + 1, ep, title: corta(title, 80), bl: bl.filter(Boolean).map((b) => ({ ...b, ...(b.x ? { x: corta(b.x, 4000) } : {}) })) });
  const gm = (h, x) => x && { t: 'gm', h, x };
  passo('Preparação', 'Antes de começar', [gm('Como usar', 'Siga os passos na ordem. Nada aparece para os jogadores antes de você mostrar.'), { t: 'fichas', h: 'Quem joga com quem' }, gm('O que está acontecendo', m.verdade), gm('Gancho e prazo', `${m.gancho}\n\n${m.prazo}`), gm('Reviravolta', m.virada), gm('Quem é quem', m.pessoas.map((p) => `${p.n} (${p.rotulo.toLowerCase()}, ${p.oficio}): ${p.jeito}. Segredo: ${p.segredo}`).join('\n\n'))]);
  m.cenas.forEach((s, i) => passo(`Cena ${i + 1}`, s.n, [{ t: 'sc', h: `Abrir ${s.n}`, sc: i ? s.id : 'main' }, tem('cena:' + s.id) && { t: 'img', h: s.n, f: 'cena:' + s.id, hd: 1 }, { t: 'ler', h: 'Leia em voz alta', x: s.leitura }, gm('Para o Mestre', s.mestre), gm('Testes', s.testes.map((t) => `${t.n} DT ${t.dt}`).join(', ')), gm('Quem está aqui', [...s.pessoas.map(nome), ...s.ameacas.map((a) => `${s.qtd}x ${nome(a)}`)].join(', ')),
    i === m.cenas.length - 1 && gm('No confronto', [m.regra, m.fim && `Se vencerem: ${m.fim}`, m.ruim && `Se falharem: ${m.ruim}`].filter(Boolean).join('\n\n'))]));
  c.diary = c.diary.filter((e) => e.t !== 'handout' || !passos.some((p) => p.bl.some((b) => b.hd && b.f === e.img)));
  c.diary.push(...passos.slice(0, 40));
  const camp = toMission(c);
  return packMission({ id: `studio-${hash(m.id || m.titulo).toString(36)}`, ver: Math.max(1, m.verO2 || 1), sys: m.sis, name: corta(m.titulo, 60), desc: corta(m.resumo, 600), info: `3 a 5 jogadores, ${m.elNome}`, cover: tem('cena:' + m.cenas.at(-1).id) ? 'cena:' + m.cenas.at(-1).id : '', campaign: camp }, arq);
}
