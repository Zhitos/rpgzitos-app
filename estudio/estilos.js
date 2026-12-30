// O estilo de arte de cada tipo de criação: um dos prontos ou um feito pela pessoa, com texto e até duas imagens de exemplo.
// A escolha fica guardada por sistema e por tipo, e vale em Criar arte e em Criar tudo com IA.
import { h, avisar } from './tela.js';
import { sistema } from './sistema.js';
import { amostrasDe } from './bestiario.js';
import { ESTILO_A } from './assim.js';

const CH = 'rpgzitos-studio-estilos';
export const TRACO = 'Ilustração em quadrinhos de terror, desenhada à mão com nanquim: contorno preto grosso, muitos riscos e hachuras, sombras pretas chapadas, cores escuras e sujas pintadas em camadas, textura de pele e osso desenhada a pincel.';
// fora das criaturas, o mesmo traço sem falar de pele e osso, que a IA desenharia nas paredes e nos rostos
export const TRACO_GERAL = TRACO.replace('textura de pele e osso desenhada a pincel', 'texturas desenhadas a pincel');
// o traço de quadrinhos puxa para cenas em perspectiva; no mapa ele vai nas linhas e nas tintas
export const TRACO_MAPA = 'Mapa ilustrado com contornos pretos de nanquim, hachuras e manchas de tinta, cores escuras e sujas.';
// personagens: corpo inteiro pintado sobre fundo liso, que vira o token e a imagem da ficha
export const TRACO_PERSONAGEM = 'Arte conceitual de personagem, pintura a óleo digital semirrealista: pele e roupas modeladas com pinceladas largas e angulosas, sombras quentes e suaves na pele, linhas finas e irregulares de nanquim nas bordas e nas dobras, cores terrosas e dessaturadas, rosto expressivo e cheio de personalidade.';
export const PRONTOS = [
  ['personagem', 'Personagem pintado, com contorno fino', TRACO_PERSONAGEM],
  ['assim', 'Guache do Assimilação', ESTILO_A.npc],
  ['traco', 'Traço de quadrinhos, como no livro', TRACO],
  ['pintura', 'Pintura realista', 'Pintura digital realista e detalhada, luz dramática.'],
  ['gravura', 'Gravura antiga', 'Gravura antiga em preto e branco sobre papel envelhecido, feita só de linhas finas e hachuras, como em um livro do século XIX.'],
  ['aquarela', 'Aquarela escura', 'Aquarela escura sobre papel, manchas de tinta, pinceladas soltas, bordas que escorrem e poucas cores.'],
  ['filme', 'Foto de filme de terror', 'Fotografia de filme de terror, câmera analógica, granulação, luz real e textura real.'],
];
// nas criaturas, o traço do livro vai com uma folha de detalhes das ameaças dele. Recortes de várias criaturas ensinam o traço; uma criatura
// inteira faria a IA copiar o corpo e a pose dela
const folhas = new Map();
export async function carregarFolha({ D, figura }, el) {
  if (folhas.has(el)) return;
  const c = h('canvas', { width: 768, height: 768 }), g = c.getContext('2d'); g.fillStyle = '#26262a'; g.fillRect(0, 0, 768, 768);
  for (const [i, a] of amostrasDe(D, el).entries()) { const im = await figura(a.img); if (im) g.drawImage(im, (i % 3) * 256, Math.floor(i / 3) * 256, 256, 256); }
  folhas.set(el, await new Promise((ok) => c.toBlob(ok, 'image/png')));
}
let meus = [], guarda = async () => {}, escolhas = {};
try { escolhas = JSON.parse(localStorage.getItem(CH)) || {}; } catch { /* começa no padrão */ }
const ouvintes = [];
export const aoMudarEstilos = (f) => ouvintes.push(f);
const mudou = () => ouvintes.forEach((f) => f());
// ler() devolve a lista guardada; gravar(lista) guarda
export function ligarEstilos({ ler, gravar }) { guarda = gravar; ler().then((l) => { if (l?.length) { meus = l; mudou(); } }).catch(() => {}); }
// para a cópia de tudo: juntar põe os que ainda não existem aqui
export const meusEstilos = () => meus;
export async function juntarEstilos(l) { const n = l.filter((x) => !meus.some((m) => m.id === x.id)); if (n.length) { meus = [...meus, ...n]; await guarda(meus); mudou(); } }

// um local tem um estilo só, visto de cima, de frente ou com gente dentro; o busto segue o do personagem
const chave = (tipo) => (['momento', 'mapa'].includes(tipo) ? 'fundo' : tipo === 'busto' ? 'npc' : tipo);
// no Assimilação tudo sai na pintura dele. Nos outros dois, os personagens têm um estilo só deles. O resto, em Ordem, sai com o traço do livro; no d2Trinities, com a pintura que o motor usa quando nada é pedido
export const padrao = (tipo, sis = sistema()) => (sis === 'assim' ? 'assim' : chave(tipo) === 'npc' ? 'personagem' : sis !== 'd2t' ? 'traco' : '');
const existe = (id) => PRONTOS.some((p) => p[0] === id) || meus.some((m) => m.id === id);
export const escolhido = (tipo, sis = sistema()) => { const v = escolhas[sis]?.[chave(tipo)]; return v && existe(v) ? v : ''; };
export function escolher(tipo, id, sis = sistema()) {
  (escolhas[sis] ||= {})[chave(tipo)] = id;
  try { localStorage.setItem(CH, JSON.stringify(escolhas)); } catch { /* vale só até fechar */ }
}
// o que vai no pedido: { texto, fotos }. Com um treino e sem escolha da pessoa, quem manda no estilo é o treino.
export function estiloDe(tipo, sis = sistema(), treino = '', el = '') {
  const id = escolhido(tipo, sis) || (treino ? '' : padrao(tipo, sis)), m = meus.find((x) => x.id === id), p = PRONTOS.find((x) => x[0] === id);
  return m ? { texto: m.x, fotos: m.fotos } : p ? { texto: id === 'assim' ? ESTILO_A[tipo === 'busto' ? 'npc' : tipo === 'momento' ? 'fundo' : tipo] || p[2] : id !== 'traco' || tipo === 'criatura' ? p[2] : tipo === 'mapa' ? TRACO_MAPA : TRACO_GERAL, folha: id === 'traco', fotos: id === 'traco' && tipo === 'criatura' && folhas.has(el) ? [folhas.get(el)] : [] } : { texto: '', fotos: [] };
}

// o campo de escolha de Criar arte; tipo() diz o que está sendo criado
export function campoEstilo(tipo, ctx) {
  const s = h('select', { id: 'cArte', onchange: () => { escolher(tipo(), s.value); pintar(); } }), nota = h('p', { class: 'dica' });
  const edita = h('button', { type: 'button', onclick: () => abrirEstilo(ctx, tipo(), meus.find((m) => m.id === s.value)) }, 'Mudar este estilo');
  const op = (v, n) => h('option', { value: v }, n);
  function pintar() {
    const p = padrao(tipo());
    s.replaceChildren(op('', `Padrão: ${PRONTOS.find((x) => x[0] === (p || 'pintura'))[1].toLowerCase()}`), h('optgroup', { label: 'Prontos' }, PRONTOS.filter((x) => x[0] !== (p || 'pintura')).map(([v, n]) => op(v, n))), ...(meus.length ? [h('optgroup', { label: 'Seus estilos' }, meus.map((m) => op(m.id, m.n)))] : []));
    s.value = escolhido(tipo()); if (s.selectedIndex < 0) s.value = '';
    edita.hidden = !meus.some((m) => m.id === s.value);
    nota.textContent = `Vale para ${{ npc: 'todos os personagens', criatura: 'todas as criaturas', item: 'todos os itens', fundo: 'todos os locais' }[tipo()]} que você criar, também em Criar tudo com IA.`;
  }
  aoMudarEstilos(pintar); pintar();
  return { e: h('div', { class: 'campo' }, h('label', { for: 'cArte' }, 'Estilo da arte'), s, nota, h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => abrirEstilo(ctx, tipo()) }, 'Criar um estilo'), edita)), pintar };
}

// criar ou mudar um estilo; fotos: imagens que já entram como exemplo
export function abrirEstilo(ctx, tipo, velho = null, fotos = []) {
  const dlg = document.getElementById('estiloD'), nome = h('input', { id: 'esNome', type: 'text', maxlength: 40, placeholder: 'Ex.: Nanquim da nossa mesa' }), tx = h('textarea', { id: 'esTexto', rows: 4, maxlength: 600, placeholder: 'Ex.: desenho a lápis borrado, papel velho, só preto, branco e vermelho' });
  let l = [...(velho?.fotos || fotos)].slice(0, 2); const urls = [], ver = h('div', { class: 'exEstilo' });
  nome.value = velho?.n || ''; tx.value = velho?.x || '';
  const arq = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async () => { for (const f of [...arq.files]) { if (l.length > 1) break; try { l.push((await ctx.lerImagem(f, tipo)).b); } catch { avisar('Não consegui ler essa imagem. Use PNG, JPG ou WEBP.'); } } arq.value = ''; pintar(); } });
  const mais = h('button', { type: 'button', onclick: () => arq.click() }, 'Adicionar imagem');
  const pintar = () => { ver.replaceChildren(...l.map((b) => { const u = URL.createObjectURL(b); urls.push(u); return h('div', {}, h('img', { src: u, alt: 'Exemplo do estilo' }), h('button', { type: 'button', class: 'texto', onclick: () => { l = l.filter((x) => x !== b); pintar(); } }, 'Tirar')); })); mais.hidden = l.length > 1; };
  const grava = async (lista, diz) => { meus = lista; try { await guarda(lista); } catch { avisar('Este aparelho não deixou guardar. O estilo vale só até fechar.'); diz = ''; } mudou(); dlg.close(); if (diz) avisar(diz); };
  const salvar = () => {
    if (!nome.value.trim()) { nome.focus(); return avisar('Dê um nome ao estilo.'); }
    if (!tx.value.trim() && !l.length) { tx.focus(); return avisar('Descreva o estilo ou coloque uma imagem de exemplo.'); }
    const m = { id: velho?.id || 'e' + Date.now().toString(36), n: nome.value.trim(), x: tx.value.trim(), fotos: l };
    if (!velho) escolher(tipo, m.id);
    grava(velho ? meus.map((x) => (x.id === m.id ? m : x)) : [...meus, m], `${m.n} guardado. As próximas artes já saem assim.`);
  };
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'esTit' }, velho ? 'Mudar estilo' : 'Criar um estilo'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')), h('div', { class: 'corpo' },
    h('div', { class: 'campo' }, h('label', { for: 'esNome' }, 'Nome'), nome),
    h('div', { class: 'campo' }, h('label', { for: 'esTexto' }, 'Como é a arte'), tx, h('p', { class: 'dica' }, 'Fale da técnica, do traço e das cores. O que aparece na arte você escreve na descrição de cada criação.')),
    h('div', { class: 'campo' }, h('b', {}, 'Imagens de exemplo'), h('p', { class: 'dica' }, 'Até duas. A IA imita o traço e as cores delas, não o que está desenhado.'), ver, mais, arq),
    h('div', { class: 'linha' }, h('button', { type: 'button', class: 'primary', onclick: salvar }, 'Guardar estilo'), velho && h('button', { type: 'button', class: 'texto', onclick: () => { const antes = meus; grava(meus.filter((x) => x.id !== velho.id), '').then(() => avisar(`${velho.n} apagado.`, ['Desfazer', () => grava(antes, '')])); } }, 'Apagar estilo'))));
  dlg.onclose = () => urls.forEach((u) => URL.revokeObjectURL(u)); pintar(); dlg.showModal();
}
