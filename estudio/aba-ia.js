// Abas Criar arte e Treinar IA. No aplicativo de PC, motor-pc.js fala com a IA local; fora dele (celular, navegador), a tela
// funciona como demonstração: mostra desenhos feitos por regras e diz isso.
import { h, avisar, limpo, baixar } from './tela.js';
import { pintarRetrato, pintarCena, pintarFoto, pintarAmeaca } from './arte.js';
import { pintarMapa } from './mapa.js';
import { PARTES, SOBRE, uniao } from './elementos.js';
import { temaParaExportar, temaDe, guardarTema } from './aba-temas.js';
import { painelMusicas } from './aba-treino-musica.js';
import { CONTEXTOS } from './pedido-musica.js';
import { escolha, escolhaEl, cabeca, tingir, selo } from './visual.js';
import { motorPC } from './motor-pc.js';
import { pedidoArte } from './ameacas.js';
import { textoUso, FUNDOS } from './producao.js';
import { doLivro } from './bestiario.js';
import { sortearItem, pedidoItem, raroDe } from './itens.js';
import { sorte } from './sorte.js';
import { MUDOU, mudancaDe } from './assim.js';
import { recortarImagens, fichaDe, justa, png } from './tokens.js';
import { campoEstilo, estiloDe, carregarFolha } from './estilos.js';
import { sistema, aoTrocarSistema, conforme, nomeSistema, treinoServe } from './sistema.js';

const PALAVRAS = [['mar', /\b(mar|oceano|navios?|barcos?|porto|cais|p[ií]er|praias?|ilhas?)\b/], ['floresta', /\b(florestas?|matas?|bosques?|trilhas?|selva|pântano|clareira)\b/], ['cemiterio', /\b(cemit|t[úu]mul)/], ['nave', /\b(igrejas?|capelas?|templos?|catedral)\b/], ['caverna', /\b(cavernas?|gruta|t[úu]ne(l|is)|minas?)\b/], ['corredor', /\b(corredor|escola|hotel)/], ['sala', /\b(salas?|quartos?|biblioteca|casas?|por[ãa]o)(?![a-zà-ú])/], ['fachada', /\b(ruas?|pra[çc]as?|vilas?|estradas?|fachadas?|becos?|entrada)\b/]];
const tipoDoLugar = (t) => PALAVRAS.find(([, rx]) => rx.test(t))?.[0];
const tipoDaPlanta = (t) => ({ fachada: 'rua', corredor: 'interno', sala: 'interno', nave: 'interno' }[t] || t || 'interno');
// um local tem duas vistas, que são tipos separados na IA, nos treinos e na Biblioteca: 'mapa' (de cima) e 'fundo' (de frente)
const CRIAR = [['npc', 'Personagem'], ['criatura', 'Criatura'], ['item', 'Item'], ['local', 'Local']], VISTAS = [['duas', 'As duas'], ['mapa', 'De cima'], ['fundo', 'De frente']];
const PLURAL = { npc: 'Personagens', criatura: 'Criaturas', item: 'Itens', mapa: 'Mapas de cima', fundo: 'Cenas de frente' }, LARGOS = ['mapa', 'fundo'];
const RITMOS = [['rapido', 'Rápido'], ['normal', 'Normal'], ['caprichado', 'Caprichado']];
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ------------------------------------------------------------ demonstração
const demo = {
  demo: true,
  estado: async () => ({ pronto: true }),
  treinos: async () => [{ id: 'exemplo', nome: 'Exemplo: retratos sombrios', tipo: 'npc', imagens: 32, quando: 'exemplo da prévia' }],
  async gerar(op, ctx, passo) {
    const out = [], tipos = ['fachada', 'corredor', 'sala', 'floresta', 'cemiterio', 'caverna', 'nave', 'mar'];
    const t = op.texto.toLowerCase(), tipo = tipoDoLugar(t);
    for (let i = 0; i < op.quantas; i++) {
      passo(`Desenhando ${i + 1} de ${op.quantas}`, (i + 0.5) / op.quantas); await espera(350);
      const s = ctx.novaSemente(), b = { elemento: op.elemento, sis: op.sis };
      let c;
      if (op.tipo === 'npc') c = await pintarRetrato({ arte: s, g: /\b(ela|mulher|freira|menina|velha|bruxa|irm[ãa]|enfermeira|m[ãa]e)\b/.test(t) ? 'f' : 'm', oficio: op.texto }, b, ctx.figura);
      else if (op.tipo === 'criatura') c = await pintarAmeaca({ n: op.texto + s }, b, ctx.figura);
      else if (op.tipo === 'mapa') c = pintarMapa({ ...b, tipo: tipoDaPlanta(tipo), s, lugar: '' });
      else if (op.tipo === 'fundo') c = await pintarCena({ ...b, tipo: tipo || tipos[s % tipos.length], s, hora: 'noite', lugar: 'mansao', local: op.texto, vultos: 0 }, ctx.figura);
      else if (op.sis === 'assim') c = await pintarFoto({ im: await ctx.figura(`simbolo:${op.elemento || 'humana'}`), alfa: true }, b, ctx.figura, true);
      else { const r = ctx.D.op.rituais.filter((x) => x.img?.[0] && (PARTES[op.elemento] || [op.elemento]).some((e) => x.el?.includes(e))), q = r[s % (r.length || 1)]; c = await pintarFoto({ im: await ctx.figura(q ? 'rpg-op/rituais/' + q.img[0] : 'rpg-op/tex/paper.jpg'), alfa: true }, b, ctx.figura, true); }
      out.push(await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9)));
    }
    return out;
  },
  async treinar(op, passo, parou) {
    for (const [ate, t] of [[0.08, 'Preparando as imagens'], [0.92, 'Aprendendo o estilo'], [1, 'Guardando o treino']]) for (let p = ate === 0.08 ? 0 : ate === 1 ? 0.92 : 0.08; p < ate; p += 0.02) { if (parou()) return null; passo(t, p); await espera(110); }
    return null;
  },
};
export const motor = motorPC || demo;

// ------------------------------------------------------------ peças
const campo = (id, n, ...c) => h('div', { class: 'campo' }, h('label', { for: id }, n), ...c);
export const andamento = () => { const t = h('p', { role: 'status' }), b = h('progress', { max: 1, value: 0, 'aria-label': 'Andamento' }), e = h('div', { class: 'campo', hidden: true }, t, b); return { e, passo: (x, v) => { e.hidden = false; t.textContent = x; b.value = v; }, fim: () => { e.hidden = true; } }; };
let treinos = [], ouvintes = [];
// no PC, antes do primeiro uso: a IA é baixada por aqui mesmo
const portoes = [];
export function portao(corpo) {
  if (motor.demo) return corpo;
  const e = h('section', { hidden: true }), A = andamento(); let parar = false; corpo.hidden = true;
  const onde = h('p', {}), bi = h('button', { type: 'button', class: 'primary', onclick: async () => { parar = false; bi.disabled = bo.disabled = true; bp.hidden = false; try { await motor.instalar(A.passo, () => parar); } catch (x) { avisar(x.message); onde.textContent = x.message; } bi.disabled = bo.disabled = false; bp.hidden = true; A.fim(); portoes.forEach((f) => f()); } }, 'Instalar a IA');
  const bo = h('button', { type: 'button', onclick: async () => { try { if (await motor.pasta()) portoes.forEach((f) => f()); } catch (x) { avisar(x.message); } } }, 'Escolher outra pasta'), bp = h('button', { type: 'button', hidden: true, onclick: () => (parar = true) }, 'Parar');
  e.append(h('h2', {}, 'Instale a IA para começar'), h('p', {}, 'Ela roda no seu computador e não cobra nada. Precisa de internet e de uma placa NVIDIA com 8 GB de memória de vídeo. No disco, ela ocupa 45 GB. Os modelos de imagem são baixados na primeira arte e no primeiro treino.'), onde, h('div', { class: 'linha' }, bi, bo, bp), A.e);
  const ver = async () => { const s = await motor.estado(); e.hidden = s.instalado; corpo.hidden = !s.instalado; if (!s.instalado) onde.textContent = `${s.livre < 45 ? `Falta espaço: o disco desta pasta só tem ${s.livre} GB livres.` : `Cabe no seu disco, que tem ${s.livre} GB livres.`} Vai ficar em ${s.pasta}`; };
  portoes.push(ver); ver(); return h('div', {}, e, corpo);
}
export const treinosDe = (tipo, elemento, sis) => treinos.filter((t) => t.tipo === tipo && t.elemento === elemento && treinoServe(t, sis)), aoMudarTreinos = (f) => ouvintes.push(f);
export const recarregar = async () => { try { treinos = await motor.treinos(); } catch { treinos = []; } ouvintes.forEach((f) => f()); };

// a placa em uso e o tempo da última arte; o relatório serve para descobrir por que está lento
function painelUso() {
  const t = h('span', {}), e = h('div', { class: 'linha uso', hidden: !!motor.demo }, t, h('button', { type: 'button', class: 'texto', onclick: () => motor.relatorio().then(() => avisar('Relatório copiado. Cole ele na conversa.'), (x) => avisar(x.message)) }, 'Copiar relatório da IA'));
  const ver = async () => { if (!motor.demo) t.textContent = textoUso((await motor.estado()).uso); }; ver().catch(() => {}); return { e, ver };
}
// a arte do livro não tem fundo: sem um, a transparência vira preto e some com o contorno
export const emFundo = (im) => { const c = h('canvas', { width: im.width, height: im.height }), g = c.getContext('2d'); g.fillStyle = '#26262a'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0); return new Promise((ok) => c.toBlob(ok, 'image/png')); };
// ------------------------------------------------------------ criar
const BASE = {
  npc: ['Manter o rosto de', 'Ninguém, criar um rosto novo', 'Descreva só a roupa, a pose e o lugar. A IA repete o rosto da imagem escolhida.'],
  criatura: ['Partir de uma criatura pronta', 'Nenhuma, criar do zero', 'Descreva só o que muda, como a pose ou uma ferida nova. A IA repete a criatura da imagem escolhida.'],
  item: ['Partir de um item pronto', 'Nenhum, criar do zero', 'Descreva só o que muda. A IA repete o item da imagem escolhida.'],
  local: ['Partir de um local pronto', 'Nenhum, criar do zero', 'Descreva só o que muda, como a hora ou um estrago. A imagem vale para a vista em que ela foi feita.'],
};
export function abaCriar(raiz, ctx) {
  let rosto = null, tipo = 'npc', vista = 'duas', tipoItem = 'paranormal', cena = false, el = 'sangue', quantas = 2, ocupado = false, parar = false; const obras = [];
  const texto = h('textarea', { id: 'cTexto', rows: 5, maxlength: 800 }), estilo = h('select', { id: 'cEstilo' }), estilo2 = h('select', { id: 'cEstilo2' }), campo2 = campo('cEstilo2', 'Treino, de frente', estilo2), vistas = h('div', {}), qual = h('select', { id: 'cQual' }, h('option', { value: 'rapida' }, 'Rápida'), h('option', { value: 'caprichada' }, 'Caprichada')), qt = h('select', { id: 'cQt', onchange: (e) => (quantas = +e.target.value) }, [1, 2, 3, 4].map((n) => h('option', { value: n, selected: n === quantas }, String(n))));
  const missao = h('select', { id: 'cMissao', onchange: (e) => { if (e.target.value) texto.value = e.target.value; e.target.value = ''; } }), A = andamento(), saida = h('div'), usoP = painelUso(), bt = h('button', { type: 'button', class: 'primary', onclick: gerar }, 'Criar arte'), bp = h('button', { type: 'button', hidden: true, onclick: () => (parar = true) }, 'Parar');
  const EX = { assim: { criatura: 'Ex.: capivara do tamanho de um carro, com casca de árvore no dorso e guelras no pescoço', npc: 'Ex.: catadora de 40 anos, poncho de retalhos, óculos de proteção na testa e uma pequena galhada nascendo na cabeça', item: 'Ex.: lanterna velha com um galho de coral azul aceso no lugar da lâmpada', local: 'Ex.: avenida tomada por raízes, com um ônibus pendurado entre as árvores e torres cobertas de mata' }, op: { criatura: 'Ex.: criatura alta de braços compridos que anda pelo teto, com a boca costurada', npc: 'Ex.: freira idosa de olhar cansado, hábito preto, segurando um rosário partido', item: 'Ex.: adaga de osso com símbolos gravados no cabo', local: 'Ex.: corredor de hospital abandonado, com macas viradas e luz vermelha no fim' }, d2t: { criatura: 'Ex.: lobo do tamanho de um cavalo, com galhos secos crescendo nas costas', npc: 'Ex.: ferreira de braços queimados, avental de couro, segurando um martelo rachado', item: 'Ex.: espada curta com runas acesas na lâmina e cabo de chifre', local: 'Ex.: salão de um castelo em ruínas, com tochas acesas e um trono quebrado no fim' } };
  const classes = () => (tipo === 'local' ? alvos() : [tipo]);
  const alvos = () => (tipo !== 'local' ? [tipo] : vista === 'duas' ? ['mapa', 'fundo'] : [vista]);
  const encher = (s, qual) => { const v = s.dataset.tipo === qual ? s.value : null; s.onchange = () => (s.dataset.tipo = qual); // só o que a pessoa escolheu para este tipo fica
    s.replaceChildren(h('option', { value: '' }, 'Sem treino'), ...treinos.filter((t) => (t.tipo === qual || (qual === 'criatura' && t.tipo === 'npc')) && treinoServe(t)).map((t) => h('option', { value: t.id }, t.nome))); s.value = v ?? ''; if (s.selectedIndex < 0 || v == null) s.value = treinos.find((t) => t.tipo === qual && treinoServe(t))?.id || ''; };
  const estilos = () => { const a = alvos(); encher(estilo, a[0]); campo2.hidden = a.length < 2; if (a[1]) encher(estilo2, a[1]); raiz.querySelector('[for=cEstilo]').textContent = a[1] ? 'Treino, de cima' : 'Treino da IA'; raiz.querySelector('[for=cQt]').textContent = a[1] ? 'Quantas de cada' : 'Quantas'; };
  const daMissao = () => { const M = ctx.missao(), l = !M ? [] : tipo === 'npc' ? M.pessoas.map((p) => [p.n, `${p.n}, ${p.oficio}. Tem ${p.aparencia}.`]) : tipo === 'criatura' ? M.ameacas.filter((a) => a.ficha).map((a) => [a.n, pedidoArte(a)]) : tipo === 'local' ? M.cenas.map((c) => [c.n, `${c.n}, ${M.lugar.n}. ${c.leitura}`]) : (M.itens || []).map((i) => [i.n, pedidoItem(i)]); missao.replaceChildren(h('option', { value: '' }, l.length ? 'Escolher da missão aberta' : 'Nenhuma missão com isso aberta'), ...l.map(([n, v]) => h('option', { value: v }, n))); missao.disabled = !l.length; };
  // o item normal não tem elemento: é um objeto do mundo, sem nada de paranormal
  const semEl = () => { const n = tipo === 'item' && tipoItem === 'normal'; for (const e of [raiz.querySelector('.elementos'), sobre]) if (e) e.hidden = n; };
  const itensE = h('div', { hidden: true }), fundoE = h('div', { hidden: true }), onde = h('input', { id: 'cOnde', type: 'text', maxlength: 200, placeholder: 'Ex.: pântano à noite, com neblina e árvores mortas' }), ondeE = h('div', { class: 'campo', hidden: true }, h('label', { for: 'cOnde' }, 'Onde ela está'), onde, h('p', { class: 'dica' }, 'Se deixar vazio, o lugar combina com a escolha acima.')); let vezes = 0;
  const sugerirItem = () => { const antes = texto.value; texto.value = sortearItem(ctx.D, { tipo: tipoItem, el, sis: sistema() }, sorte(`arte${tipoItem}${el}${Date.now()}`)).vis; if (antes.trim() && !vezes++) avisar('Troquei a descrição.', ['Desfazer', () => (texto.value = antes)]); };
  const troca = () => { arteE.pintar(); vistas.hidden = tipo !== 'local'; itensE.hidden = tipo !== 'item'; fundoE.hidden = tipo !== 'criatura'; semEl(); texto.placeholder = EX[sistema()][tipo]; estilos(); daMissao(); encherRostos(); };
  const arteE = campoEstilo(() => (tipo === 'local' ? 'fundo' : tipo), ctx);
  // uma imagem pronta guia as artes novas: o mesmo rosto, a mesma criatura, o mesmo objeto ou o mesmo lugar
  const rostos = h('select', { id: 'cRosto', onchange: async (e) => { const v = e.target.value; rosto = v.startsWith('livro:') ? await doBestiario(v.slice(6)) : ctx.imagem(v); if (e.target.value === v) verRosto(); } }), cara = h('img', { class: 'cara', alt: '', hidden: true }), campoR = campo('cRosto', 'Manter o rosto de', h('div', { class: 'comcara' }, cara, rostos), h('p', { class: 'dica' }));
  let urlCara; const verRosto = () => { if (urlCara) URL.revokeObjectURL(urlCara); urlCara = rosto && URL.createObjectURL(rosto.b); cara.hidden = !rosto; if (rosto) cara.src = urlCara; const d = campoR.querySelector('.dica'); d.hidden = !rosto; d.textContent = BASE[tipo][2]; };
  // uma criatura do livro como ponto de partida: a arte dela é a referência, e a descrição vai junto no pedido
  const doBestiario = async (n) => { const a = doLivro(ctx.D).find((q) => q.n === n), im = a && await ctx.figura(a.art); return im ? { id: 'livro:' + n, c: 'criatura', livro: a.x, b: await emFundo(im) } : null; };
  const encherRostos = () => {
    const M = ctx.missao(), cl = classes(), op = (v, n) => h('option', { value: v }, n);
    const da = !M ? [] : (tipo === 'npc' ? M.pessoas.map((p) => [p.foto, p.n]) : tipo === 'criatura' ? M.ameacas.map((a) => [a.foto, a.n]) : tipo === 'item' ? (M.itens || []).map((i) => [i.foto, i.n]) : M.cenas.flatMap((c) => [[c.fotoMapa, `${c.n}, de cima`], [c.foto, `${c.n}, de frente`]])).filter(([id]) => cl.includes(ctx.imagem(id)?.c));
    const ids = new Set(da.map(([id]) => id)), outras = ctx.imagens().filter((i) => cl.includes(i.c) && !ids.has(i.id)), livro = tipo === 'criatura' && sistema() === 'op' ? doLivro(ctx.D) : [], tem = da.length || outras.length || livro.length;
    rostos.replaceChildren(op('', tem ? BASE[tipo][1] : 'Guarde uma imagem para usar aqui'), ...(da.length ? [h('optgroup', { label: 'Da missão aberta' }, da.map(([id, n]) => op(id, n)))] : []), ...(outras.length ? [h('optgroup', { label: 'Da Biblioteca' }, outras.map((i) => op(i.id, i.n || 'Sem nome')))] : []), ...(livro.length ? [h('optgroup', { label: 'Do livro' }, livro.map((a) => op('livro:' + a.n, a.n)))] : []));
    rosto = rosto?.livro ? (tipo === 'criatura' && sistema() === 'op' ? rosto : null) : rosto && ctx.imagem(rosto.id); if (rosto && !cl.includes(rosto.c)) rosto = null; rostos.value = rosto?.id || ''; rostos.disabled = !tem; campoR.querySelector('label').textContent = BASE[tipo][0]; verRosto();
  };
  function pintar() {
    saida.replaceChildren(obras.length ? h('div', { class: 'obras' + (obras.every((o) => LARGOS.includes(o.tipo) || o.ficha) ? ' largas' : '') }, obras.map((o) => h('div', { class: 'obra' }, o.ficha ? h('div', { class: 'par2' }, h('img', { src: o.url, alt: `${o.texto}, de corpo inteiro` }), h('img', { src: o.urlFicha, alt: `${o.texto}, para a ficha` })) : h('img', { src: o.url, alt: o.texto || PLURAL[o.tipo] }), LARGOS.includes(o.tipo) && h('b', {}, o.tipo === 'mapa' ? 'De cima, para a mesa' : 'De frente, para mostrar'), motor.demo && h('small', {}, o.tipo === 'item' ? 'Exemplo com um símbolo. No PC, a IA desenha o item que você descreveu.' : 'Exemplo desenhado por regras. No PC, a IA segue a sua descrição.'), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; await guardarObra(o); b.textContent = 'Guardada'; encherRostos(); } }, 'Guardar'), h('button', { type: 'button', onclick: async () => baixar(`${limpo(o.texto || 'arte')}.${o.rec || o.blob.type === 'image/png' ? 'png' : 'jpg'}`, o.rec ? await justa(o.rec) : o.blob) }, o.ficha ? 'Baixar corpo' : 'Baixar'), o.ficha && h('button', { type: 'button', onclick: () => baixar(`Ficha ${limpo(o.texto)}.png`, o.ficha) }, 'Baixar ficha'), o.tipo !== 'mapa' && h('button', { type: 'button', onclick: () => ctx.animar(o.blob, o.texto.split(/[,.]/)[0].slice(0, 60)) }, 'Animar'))))) : h('div', { class: 'nadinha' }, selo(el), h('b', {}, 'As artes aparecem aqui'), 'Guarde as que gostar: elas vão para a Biblioteca e entram nas próximas missões.'));
  }
  // o personagem sai de corpo inteiro, para o token, e do peito para cima, para a ficha; os dois sem fundo
  async function personagens(op, treino, base, passo) {
    const e = comEstilo('npc', treino, base), feitas = new Map(), n = [...Array(quantas).keys()], comum = { sis: op.sis, elemento: op.elemento, texto: op.texto, treino, estilo: e.estilo };
    const lote = n.flatMap((k) => [{ ...comum, chave: `corpo${k}`, tipo: 'npc', exemplos: e.exemplos, referencias: e.referencias }, { ...comum, chave: `rosto${k}`, tipo: 'busto', exemplos: e.exemplos, referencias: [{ de: `corpo${k}` }, ...e.referencias.slice(base.length)] }]);
    await motor.gerarLote({ qualidade: op.qualidade, lote }, (t, v) => passo(t, v * 0.9), () => parar, async (chave, b) => feitas.set(chave, b));
    const l = n.filter((k) => feitas.has(`corpo${k}`)).map((k) => ({ b: feitas.get(`corpo${k}`), bruto: feitas.get(`rosto${k}`) }));
    // se o recorte falhar, a arte já desenhada não se perde
    let erro = ''; if (l.length && !parar) try { await recortarImagens(l, { guardarImagens: async () => {} }, motor, (t, v) => passo(t, 0.9 + v * 0.1), () => parar); } catch (x) { erro = x.message; }
    for (const i of l) { const o = { tipo: 'npc', texto: texto.value.trim(), blob: i.b, url: URL.createObjectURL(i.rec || i.b), rec: i.rec, busto: i.busto, bruto: i.bruto }; if (i.rec) { o.ficha = await png(await fichaDe({ imagem: { ...i, c: 'npc' } }, { elemento: el, sis: op.sis }, ctx)); o.urlFicha = URL.createObjectURL(o.ficha); } obras.unshift(o); }
    if (erro) avisar(erro);
  }
  // item e criatura também chegam sem fundo; se o recorte falhar, a arte fica como a IA pintou
  async function figuras(op, passo) {
    const l = (await motor.gerar(op, ctx, (t, v) => passo(t, v * 0.9), () => parar)).map((b) => ({ b })); let erro = '';
    if (l.length && !parar) try { await recortarImagens(l, { guardarImagens: async () => {} }, motor, (t, v) => passo(t, 0.9 + v * 0.1), () => parar); } catch (x) { erro = x.message; }
    for (const i of l) obras.unshift({ tipo: op.tipo, texto: texto.value.trim(), blob: i.b, rec: i.rec, url: URL.createObjectURL(i.rec || i.b) });
    if (erro) avisar(erro);
  }
  const guardarObra = async (o) => { const i = await ctx.guardar(o.tipo, (o.texto.split(/[,.]/)[0] || 'arte').slice(0, 60), o.blob); if (o.cena) { i.cena = true; await ctx.guardarImagens([i]); } if (o.rec || o.bruto) { Object.assign(i, Object.fromEntries(['rec', 'busto', 'bruto'].filter((k) => o[k]).map((k) => [k, o[k]]))); await ctx.guardarImagens([i]); } };
  const comEstilo = (t, treino, base) => { const e = estiloDe(t, sistema(), treino, el); if (base.length && e.folha) e.fotos = []; return { estilo: e.texto, exemplos: e.fotos.length, referencias: [...base, ...e.fotos] }; };
  // no Assimilação, quem escolhe uma mutação e não conta como o corpo mudou recebe uma sorteada
  const comMudanca = (t) => (sistema() === 'assim' && tipo === 'npc' && el !== 'humana' && !rosto && !MUDOU.test(t) ? `${t.replace(/[.\s]+$/, '')}. Tem ${mudancaDe(sorte(`corpo${ctx.novaSemente()}`), el, true)}` : t);
  async function gerar() {
    if (ocupado) return; if (!texto.value.trim()) { texto.focus(); return avisar('Descreva a arte primeiro.'); }
    ocupado = true; parar = false; bt.disabled = true; bp.hidden = !!motor.demo; const op = { sis: sistema(), elemento: tipo === 'item' && tipoItem === 'normal' ? '' : el, texto: `${rosto?.livro ? `${rosto.livro}. ` : ''}${comMudanca(texto.value.trim())}`, qualidade: qual.value, quantas }, a = alvos(), tr = [estilo.value, estilo2.value];
    try {
      if (sistema() !== 'assim') await carregarFolha(ctx, el);
      for (const [i, t] of a.entries()) {
        if (parar) break;
        const passo = (x, v) => A.passo(a.length < 2 ? x : `${t === 'mapa' ? 'De cima' : 'De frente'}: ${x[0].toLowerCase()}${x.slice(1)}`, (i + v) / a.length);
        // só com o texto a IA inclina a vista: o mapa novo é pintado por cima de uma planta sorteada para aquele tipo de lugar
        const guia = t === 'mapa' && rosto?.c !== t && !motor.demo, base = rosto?.c === t ? [rosto.busto || rosto.b] : guia ? [await new Promise((ok) => pintarMapa({ elemento: el, sis: sistema(), tipo: tipoDaPlanta(tipoDoLugar(op.texto.toLowerCase())), s: ctx.novaSemente(), lugar: '' }).toBlob(ok, 'image/png'))] : [];
        if (t === 'npc' && !motor.demo) await personagens(op, tr[i], base, passo);
        else if ((t === 'item' || (t === 'criatura' && !cena)) && !motor.demo) await figuras({ ...op, tipo: t, treino: tr[i], ...comEstilo(t, tr[i], base) }, passo);
        else for (const b of await motor.gerar({ ...op, tipo: t, guia, ...(t === 'criatura' && cena ? { cenario: onde.value.trim() } : {}), treino: tr[i], ...comEstilo(t, tr[i], base) }, ctx, passo, () => parar)) obras.unshift({ tipo: t, cena: t === 'criatura' && cena, texto: texto.value.trim(), blob: b, url: URL.createObjectURL(b) });
        pintar(); usoP.ver().catch(() => {});
      }
    } catch (e) { avisar(e?.message || 'Não deu para criar a arte. Tente de novo.'); }
    ocupado = false; bt.disabled = false; bp.hidden = true; A.fim();
  }
  const sobreEl = () => `${uniao(el) && uniao(el) + '. '}${SOBRE[el]}${sistema() === 'assim' && tipo === 'npc' && el !== 'humana' ? ' Conte como o corpo mudou, ou deixe o Studio sortear uma mudança.' : ''}`, sobre = h('p', { class: 'dica', id: 'cSobre', role: 'status' }, sobreEl());
  raiz.append(cabeca('Criar arte', 'Diga o que você quer ver e em que estilo. A IA desenha no seu computador.'), h('div', { class: 'pagina' }, portao(h('div', { class: 'duas' },
    h('div', { class: 'bancada' }, escolha('cTipo', 'O que criar', CRIAR, tipo, (v) => { tipo = v; troca(); sobre.textContent = sobreEl(); }), vistas, itensE, fundoE, campo('cMissao', 'Usar alguém ou algo da missão', missao), campoR, campo('cTexto', 'Descrição', texto), escolhaEl('cEl', () => el, (v) => { el = v; sobre.textContent = sobreEl(); tingir(raiz, el); if (!obras.length) pintar(); }), sobre, arteE.e, campo('cEstilo', 'Treino da IA', estilo), campo2, h('div', { class: 'par' }, h('div', {}, h('label', { for: 'cQual' }, 'Qualidade'), qual), h('div', {}, h('label', { for: 'cQt' }, 'Quantas'), qt)), h('div', { class: 'linha' }, bt, bp), A.e, usoP.e), h('div', { class: 'parede' }, saida)))));
  tingir(raiz, el);
  fundoE.append(escolha('cFundo', 'Fundo', FUNDOS.map(([f, n]) => [f ? 'com' : 'sem', n]), 'sem', (v) => { cena = v === 'com'; ondeE.hidden = !cena; }), ondeE);
  itensE.append(escolha('cItem', 'Tipo de item', [['paranormal', conforme('span', (a) => (a ? 'Assimilado' : 'Paranormal'), { class: 'nu' })], ['normal', 'Normal']], tipoItem, (v) => { tipoItem = v; semEl(); }), h('div', { class: 'campo' }, h('button', { type: 'button', onclick: sugerirItem }, 'Sugerir um item')));
  vistas.append(escolha('cVista', 'Vista do local', VISTAS, vista, (v) => { vista = v; estilos(); encherRostos(); }), h('p', { class: 'dica' }, 'De cima é o mapa onde os personagens andam. De frente é a cena para mostrar aos jogadores.'));
  ouvintes.push(estilos); aoTrocarSistema(troca); troca(); pintar(); recarregar();
  document.querySelector('[data-aba=criar]').addEventListener('click', () => { daMissao(); encherRostos(); });
  return { // outra arte a partir de uma imagem da Biblioteca
    item(i) { const e = i.tipo === 'paranormal' && raiz.querySelector(`[name=cEl][value=${i.el}]`); raiz.querySelector('[name=cTipo][value=item]').checked = true; tipo = 'item'; tipoItem = i.tipo === 'normal' ? 'normal' : 'paranormal'; raiz.querySelector(`[name=cItem][value=${tipoItem}]`).checked = true; if (e && !e.checked) e.click(); troca(); texto.value = pedidoItem(i); texto.focus(); },
    imagem(i) { const t = LARGOS.includes(i.c) || i.c === 'momento' ? 'local' : i.c; raiz.querySelector(`[name=cTipo][value=${t}]`).checked = true; tipo = t; if (t === 'local' && LARGOS.includes(i.c)) { vista = i.c; raiz.querySelector(`[name=cVista][value=${vista}]`).checked = true; } rosto = i; troca(); texto.value = ''; texto.focus(); }, tipo(t) { const r = raiz.querySelector(`[name=cTipo][value=${LARGOS.includes(t) ? 'local' : t}]`); r.checked = true; tipo = r.value; troca(); }, ameaca(a) { const M = ctx.missao(), e = M && raiz.querySelector(`[name=cEl][value=${M.elemento}]`); raiz.querySelector('[name=cTipo][value=criatura]').checked = true; tipo = 'criatura'; if (e && !e.checked) e.click(); troca(); texto.value = pedidoArte(a); texto.focus(); }, pessoa(p) { const r = raiz.querySelector('[name=cTipo][value=npc]'); r.checked = true; tipo = 'npc'; rosto = ctx.imagem(p.foto); const M = ctx.missao(), e = M && raiz.querySelector(`[name=cEl][value=${M.elemento}]`); if (e && !e.checked) e.click(); troca(); texto.value = rosto ? '' : `${p.n}, ${p.oficio}. Tem ${p.aparencia}.`; texto.placeholder = rosto ? `Ex.: ${p.n.split(' ')[0]} correndo na chuva, casaco molhado, lanterna na mão` : EX[sistema()].npc; texto.focus(); } };
}

// ------------------------------------------------------------ treinar
// cada treino pertence ao sistema escolhido na hora: o estilo de um não vaza para o outro
export const doSistema = () => { const p = h('p', { class: 'dica' }), por = () => (p.textContent = `Este treino vai valer para ${nomeSistema(sistema())}. Para mudar, troque o sistema no menu.`); aoTrocarSistema(por); por(); return p; };
export function abaTreinar(raiz, ctx) {
  let tipo = 'npc', ritmo = 'normal', oque = 'imagens', fotos = [], parar = false, ocupado = false;
  const nome = h('input', { type: 'text', id: 'tNome', maxlength: 60, placeholder: 'Ex.: Retratos da nossa mesa' }), dono = h('input', { type: 'checkbox', id: 'tDono' }), arq = h('input', { type: 'file', multiple: true, accept: 'image/*', hidden: true }), imp = h('input', { type: 'file', accept: '.rpgtreino', hidden: true });
  const conta = h('p', {}), grade = h('div', { class: 'legendas' }), A = andamento(), btLivro = h('button', { type: 'button', hidden: true, onclick: () => porLivro() }, 'Usar as criaturas do livro'), lista = h('ul', { class: 'treinos' }), bt = h('button', { type: 'button', class: 'primary', onclick: treinar }, 'Treinar'), bp = h('button', { type: 'button', hidden: true, onclick: () => (parar = true) }, 'Parar');
  const AJUDA = { criatura: 'Uma criatura por imagem, de corpo inteiro e com fundo simples.', npc: 'Retratos e corpos inteiros, com poses e luzes variadas.', item: 'Um objeto por imagem, de preferência com fundo simples.', mapa: 'Só mapas vistos de cima, de preferência sem grade nem texto.', fundo: 'Lugares vistos de frente, sem personagens em destaque.' }, dica = h('p', {});
  function pintar() {
    btLivro.hidden = tipo !== 'criatura' || sistema() !== 'op'; dica.textContent = `${AJUDA[tipo]} De 20 a 50 imagens boas ensinam mais que centenas parecidas.`;
    conta.textContent = fotos.length ? `${fotos.length} ${fotos.length === 1 ? 'imagem' : 'imagens'}.${fotos.length < 10 ? ' Com menos de 10, o estilo quase não aparece.' : ''} Descreva em poucas palavras o que há em cada uma.` : '';
    grade.replaceChildren(...fotos.map((f) => h('div', {}, h('img', { src: f.url, alt: f.legenda || 'Imagem sem descrição' }), (() => { const t = h('textarea', { 'aria-label': 'Descrição da imagem', maxlength: 300, placeholder: 'ocultista de capuz, luz vermelha', oninput: (e) => (f.legenda = e.target.value) }); t.value = f.legenda; return t; })(), h('button', { type: 'button', class: 'texto', onclick: () => { URL.revokeObjectURL(f.url); fotos = fotos.filter((x) => x !== f); pintar(); } }, 'Tirar'))));
  }
  const pintarTreinos = () => lista.replaceChildren(...(treinos.length ? treinos.map((t) => h('li', {}, h('div', {}, h('b', {}, t.nome), h('p', {}, t.sis && `${nomeSistema(t.sis)}. `, t.tipo === 'musica' ? `Som para as trilhas, ${t.imagens} ${t.imagens === 1 ? 'música' : 'músicas'}${t.contextos?.length ? `, ${t.contextos.map((c) => CONTEXTOS.find((x) => x[0] === c)?.[1].toLowerCase() || c).join(' e ')}` : ''}, ${t.quando}` : `${PLURAL[t.tipo]}, ${t.imagens} imagens, ${t.quando}`)), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => (motor.demo ? avisar('No PC, isto salva um arquivo para você mandar aos seus colegas.') : temaParaExportar(t.tipo === 'musica' ? t.elemento : '').then((tema) => motor.exportar(t.id, tema)).then((ok) => ok && avisar('Treino exportado.'), (e) => avisar(e.message))) }, 'Exportar'), !motor.demo && h('button', { type: 'button', class: 'texto', onclick: async () => { try { await motor.apagarTreino(t.id); avisar(`${t.nome} foi para a Lixeira do Windows.`); } catch (e) { avisar(e.message); } recarregar(); } }, 'Apagar')))) : [h('div', { class: 'nadinha' }, h('b', {}, 'Nenhum treino ainda'), 'Treine com as suas imagens ou importe o treino de um colega.')]));
  // as do livro entram com a descrição pronta; as que já estão na lista não se repetem
  async function porLivro() {
    btLivro.disabled = true; const l = doLivro(ctx.D).filter((a) => !fotos.some((f) => f.livro === a.n));
    for (const a of l) { const im = await ctx.figura(a.art); if (!im) continue; const blob = await emFundo(im); fotos.push({ blob, livro: a.n, url: URL.createObjectURL(blob), legenda: `Monstro, ${a.x}` }); }
    if (!nome.value.trim()) nome.value = 'Criaturas do livro'; btLivro.disabled = false; pintar(); avisar(l.length ? `${l.length} criaturas do livro entraram, já descritas.` : 'As criaturas do livro já estão na lista.');
  }
  aoTrocarSistema(() => pintar());
  arq.onchange = async () => { const fs = [...arq.files]; arq.value = ''; let ruim = 0; for (const f of fs) { try { const i = await ctx.lerImagem(f, tipo); fotos.push({ blob: i.b, url: URL.createObjectURL(i.b), legenda: i.n }); } catch { ruim++; } } pintar(); if (ruim) avisar(`Não consegui ler ${ruim} ${ruim === 1 ? 'arquivo' : 'arquivos'}. Use PNG, JPG ou WEBP.`); };
  imp.onchange = async () => { const f = imp.files[0]; imp.value = ''; if (!f) return; if (motor.demo) return avisar('No PC, isto instala o treino que um colega mandou.'); try { const t = await motor.importar(f); await recarregar(); const nome = t.tema && ELEMENTOS.find((e) => e[0] === t.elemento)?.[1]; if (!nome) return avisar('Treino importado. Ele já aparece em Criar arte ou em Músicas.'); const usa = () => guardarTema(t.elemento, new Blob([t.tema.dados], { type: 'audio/wav' }), t.tema.nome); if (!temaDe(t.elemento)) { await usa(); avisar(`Treino importado, com o tema de ${nome}.`); } else avisar(`Treino importado. Ele trouxe um tema de ${nome}, mas você já tem um.`, ['Trocar', () => usa().catch((e) => avisar(e.message))]); } catch (e) { avisar(e.message); } };
  async function treinar() {
    if (ocupado) return;
    if (!motor.demo) { if (fotos.length < 5) return avisar('Adicione pelo menos 5 imagens.'); if (!nome.value.trim()) { nome.focus(); return avisar('Dê um nome ao treino.'); } if (!dono.checked) { dono.focus(); return avisar('Confirme que você pode usar essas imagens.'); } }
    ocupado = true; parar = false; bt.disabled = true; bp.hidden = false;
    try { const r = await motor.treinar({ tipo, ritmo, sis: sistema(), nome: nome.value.trim(), fotos }, (t, v) => A.passo((motor.demo ? 'Demonstração: ' : '') + t, v), () => parar); if (r) { await recarregar(); avisar('Treino pronto. Escolha ele em Criar arte.'); } else avisar(parar ? 'Treino parado.' : 'É assim que o treino aparece. No PC, leva algumas horas e o estilo fica guardado.'); } catch (e) { avisar(e?.message || 'O treino parou com um erro. Tente de novo.'); }
    ocupado = false; bt.disabled = false; bp.hidden = true; A.fim();
  }
  const veste = () => { const m = oque === 'musicas'; if (sistema() === 'assim') tingir(raiz, m ? 'singular' : 'inoportuna'); else tingir(raiz, m ? 'conhecimento' : 'energia', m ? 'desespero' : 'anfitriao'); };
  const imgs = h('div', { class: 'passos' },
    h('section', {}, h('h2', {}, 'O que você vai ensinar'), h('p', {}, 'Faça um treino para cada tipo: misturar atrapalha.'), escolha('tTipo', 'As imagens são', Object.entries(PLURAL), tipo, (v) => { tipo = v; pintar(); })),
    h('section', {}, h('h2', {}, 'Imagens'), dica, h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => arq.click() }, 'Adicionar imagens'), btLivro, arq), conta, grade),
    h('section', {}, h('h2', {}, 'Treino'), h('p', {}, 'O Rápido serve para testar. O Caprichado demora mais e costuma ficar mais fiel.'), h('div', { style: 'max-width:480px' }, campo('tNome', 'Nome do treino', nome), doSistema(), escolha('tRitmo', 'Tempo de treino', RITMOS, ritmo, (v) => (ritmo = v)), h('label', { class: 'marcar' }, dono, 'As imagens são minhas ou tenho permissão do autor'), h('div', { class: 'linha' }, bt, bp), A.e)));
  const mus = painelMusicas({ motor, doSistema, andamento, escolha, campo, ritmos: RITMOS, recarregar }); mus.hidden = true;
  raiz.append(cabeca('Treinar IA', 'Ensine o estilo das suas artes e o som das suas trilhas. Os arquivos e o treino ficam no seu computador; nada é enviado se você não exportar.'), h('div', { class: 'pagina' }, portao(h('div', { class: 'oficina' },
    h('div', {}, escolha('tOque', 'O que treinar', [['imagens', 'Imagens'], ['musicas', 'Músicas']], oque, (v) => { oque = v; imgs.hidden = v !== 'imagens'; mus.hidden = v !== 'musicas'; veste(); }), imgs, mus),
    h('section', { class: 'estante' }, h('h2', {}, 'Seus treinos'), h('p', {}, 'Exporte para um colega usar o mesmo estilo no computador dele. Ele abre em Importar treino.'), h('div', { class: 'linha', style: 'margin-bottom:16px' }, h('button', { type: 'button', onclick: () => imp.click() }, 'Importar treino'), imp), lista)))));
  veste(); aoTrocarSistema(veste); ouvintes.push(pintarTreinos); pintar(); recarregar();
}
