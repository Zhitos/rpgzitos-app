// Imagens do grupo, em cinco tipos: escolhe, pelo nome do arquivo e pelas etiquetas, quais entram em cada missão.
// Uma imagem: { id, c: 'npc'|'item'|'fundo' (vista de frente)|'mapa' (vista de cima)|'momento' (gente na cena), n: nome, alfa: tem transparência, b: Blob }
import { norm, hash } from './sorte.js';
import { indexar, buscar } from './banco.js';

export const CLASSES = [['npc', 'NPCs'], ['criatura', 'Criaturas'], ['item', 'Itens'], ['mapa', 'Mapas (de cima)'], ['fundo', 'Cenas (de frente)'], ['momento', 'Cenas com personagens']];
// "padre_velho-02.png" vira "padre velho"; nomes de câmera e de captura não dizem nada e ficam vazios
export function nomeDeArquivo(f) {
  const s = f.normalize('NFC').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_\-.+]+/g, ' ').replace(/\b(whatsapp|image|img|imagem|foto|photo|screenshot|captura de tela|dsc|pxl|download|untitled|sem titulo|at|am|pm|[0-9a-f]{12,}|\d+)\b/gi, ' ').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  return /\p{L}{3}/u.test(s) ? s.slice(0, 80) : '';
}
const indice = (l) => indexar(l.map((i) => ({ n: i.n, x: '', g: '', i })));

// põe na missão as imagens que combinam; o que não combina fica para o Mestre escolher na tela
export function vestir(m, imagens, ideias = []) {
  const de = (c) => imagens.filter((i) => i.c === c && i.n), usadas = new Set();
  const melhor = (idx, texto) => buscar(idx, texto, 1, (x) => !usadas.has(x.i.id))[0]?.[0].i;
  const usar = (i) => { if (i) usadas.add(i.id); return i?.id; };
  const npc = de('npc'), iNpc = indice(npc);
  for (const p of m.pessoas) { const i = npc.find((x) => !usadas.has(x.id) && norm(x.n) === norm(p.n)); if (i) p.foto = usar(i); }
  for (const p of m.pessoas) if (!p.foto) { const i = melhor(iNpc, p.oficio); if (i) p.foto = usar(i); }
  // a de cima é onde os personagens andam; a de frente é para mostrar aos jogadores
  for (const [classe, campo] of [['mapa', 'fotoMapa'], ['fundo', 'foto']]) { const idx = indice(de(classe)); for (const c of m.cenas) { const i = melhor(idx, c.n) || melhor(idx, `${m.lugar.n} ${m.lugar.id}`); if (i) c[campo] = usar(i); } }
  const it = buscar(indice(de('item')), [m.ideia, m.verdade, ...m.pistas.map((k) => k.n + ' ' + k.x), ...m.cenas.flatMap((c) => (c.banco || []).map((b) => b.n + ' ' + b.x))].join(' '), 2);
  for (const i of m.itens || []) { const q = de('item').find((x) => !usadas.has(x.id) && norm(x.n) === norm(i.n)); if (q && !i.foto) i.foto = usar(q); }
  m.itens = [...(m.itens || []), ...it.filter(([x]) => !usadas.has(x.i.id)).map(([x]) => novoItem(x.i, ideias))];
  return m;
}
export function novoItem(i, ideias = []) {
  const q = i.n && ideias.find((d) => d.n && norm(d.n) === norm(i.n));
  return { id: 'i' + hash(i.id).toString(36), n: i.n ? i.n[0].toUpperCase() + i.n.slice(1) : 'Item sem nome', x: q ? q.x : 'Escreva aqui o que ele é e o que faz.', foto: i.id };
}
