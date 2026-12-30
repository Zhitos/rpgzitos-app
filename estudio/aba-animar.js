// Aba Animar: uma imagem ganha movimento. A cena pode ser criada aqui, com um personagem e uma criatura, ou ser uma imagem pronta.
import { h, avisar, limpo, baixar } from './tela.js';
import { escolha, escolhaEl, cabeca, tingir, selo } from './visual.js';
import { ESTILOS, CAMERAS, MOVIMENTOS, fraseVideo, fraseCena } from './animar.js';
import { motor, portao, andamento, emFundo } from './aba-ia.js';
import { textoUso } from './producao.js';
import { doLivro } from './bestiario.js';
import { pedidoArte } from './ameacas.js';
import { CLASSES } from './imagens.js';
import { sistema, aoTrocarSistema, ehOrdem } from './sistema.js';

const CH = 'rpgzitos-studio-animar', op = (v, n) => h('option', { value: v }, n), grupo = (n, l) => (l.length ? [h('optgroup', { label: n }, l)] : []);
const campo = (id, n, ...c) => h('div', { class: 'campo' }, h('label', { for: id }, n), ...c), lista = (id, l, v) => { const s = h('select', { id }, l.map(([k, n]) => op(k, n))); s.value = v; return s; };

export function abaAnimar(raiz, ctx) {
  let feitas = [], quadro = null, ocupado = false, parar = false, el = 'sangue', urls = [];
  // o estilo escolhido fica guardado por sistema; o Assimilação começa no dele
  const chE = () => CH + (sistema() === 'assim' ? '-assim' : ''), lerE = () => { let v; try { v = localStorage.getItem(chE()); } catch { /* fica no padrão */ } return ESTILOS[v] ? v : sistema() === 'assim' ? 'guache' : 'semi'; };
  let estilo = lerE();
  const pessoa = h('select', { id: 'nPessoa' }), criatura = h('select', { id: 'nCriatura' }), pronta = h('select', { id: 'nPronta', onchange: () => { const i = ctx.imagem(pronta.value); if (i) usar(i.b, i.n); } });
  const onde = h('textarea', { id: 'nOnde', rows: 3, maxlength: 500, placeholder: 'Ex.: pântano à noite, com neblina. O personagem de costas, com uma lanterna, e a criatura atrás de uma árvore' });
  const acao = h('textarea', { id: 'nAcao', rows: 4, maxlength: 600, placeholder: 'Ex.: a criatura vira a cabeça devagar e corre até o personagem, que tropeça e cai' });
  const camera = lista('nCamera', Object.entries(CAMERAS).map(([k, [n]]) => [k, n]), 'parada'), tempo = lista('nTempo', [['3', '3 segundos'], ['5', '5 segundos']], '3'), qual = lista('nQual', [['rapida', 'Rápida'], ['caprichada', 'Caprichada']], 'rapida');
  const A = andamento(), saida = h('div'), peso = h('p', { class: 'dica', hidden: true }), usoE = h('p', { class: 'dica' });
  const bc = h('button', { type: 'button', onclick: criarCena }, 'Criar a cena'), bt = h('button', { type: 'button', class: 'primary', onclick: animar }, 'Animar'), bp = h('button', { type: 'button', hidden: true, onclick: () => (parar = true) }, 'Parar');
  const arq = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, onchange: async () => { const f = arq.files[0]; arq.value = ''; if (!f) return; try { usar((await ctx.lerImagem(f, 'momento')).b, f.name.replace(/\.\w+$/, '')); pronta.value = ''; } catch { avisar('Não consegui ler essa imagem. Use PNG, JPG ou WEBP.'); } } });
  const criarE = h('div', {}, h('div', { class: 'par' }, campo('nPessoa', 'Personagem', pessoa), campo('nCriatura', 'Criatura', criatura)), campo('nOnde', 'Como a cena começa', onde), escolhaEl('nEl', () => el, (v) => { el = v; tingir(raiz, el); if (!quadro && !feitas.length) pintar(); }), h('div', { class: 'campo' }, h('div', { class: 'linha' }, bc), h('p', { class: 'dica' }, 'A cena sai parada primeiro. Se não gostar, crie outra antes de animar.')));
  const prontaE = h('div', { hidden: true }, campo('nPronta', 'Imagem da Biblioteca', pronta), h('div', { class: 'campo' }, h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => arq.click() }, 'Abrir do computador')), arq, h('p', { class: 'dica' }, 'O vídeo segue o desenho da imagem. Escolha acima o estilo que ela já tem.')));

  const usar = (b, n) => { quadro = { b, n: n || 'Animação' }; pintar(); };
  // quem pode entrar na cena: da missão aberta, da Biblioteca e, em Ordem, do livro
  function encher() {
    const M = ctx.missao(), im = ctx.imagens(), tem = (c) => im.filter((i) => i.c === c).map((i) => op(i.id, i.n || 'Sem nome')), antes = [pessoa.value, criatura.value, pronta.value];
    pessoa.replaceChildren(op('', 'Ninguém'), ...grupo('Da missão aberta', (M?.pessoas || []).map((p) => op('missao:' + p.id, p.n))), ...grupo('Da Biblioteca', tem('npc')));
    criatura.replaceChildren(op('', 'Nenhuma'), ...grupo('Da missão aberta', (M?.ameacas || []).filter((a) => a.ficha).map((a) => op('missao:' + a.id, a.n))), ...grupo('Da Biblioteca', tem('criatura')), ...grupo('Do livro', ehOrdem(sistema()) ? doLivro(ctx.D).map((a) => op('livro:' + a.n, a.n)) : []));
    const l = CLASSES.filter(([c]) => c !== 'mapa').flatMap(([c, n]) => grupo(n, tem(c))); pronta.replaceChildren(op('', l.length ? 'Escolher imagem' : 'A Biblioteca ainda está vazia'), ...l);
    [pessoa, criatura, pronta].forEach((s, i) => { s.value = antes[i]; if (s.selectedIndex < 0) s.value = ''; });
  }
  // { x: descrição, b: imagem de referência, se houver }
  async function quem(v, tipo) {
    if (!v) return null; const M = ctx.missao();
    if (v.startsWith('livro:')) { const a = doLivro(ctx.D).find((q) => q.n === v.slice(6)), im = a && await ctx.figura(a.art); return { x: a?.x, b: im ? await emFundo(im) : null }; }
    if (v.startsWith('missao:')) { const o = (tipo === 'npc' ? M?.pessoas : M?.ameacas)?.find((q) => q.id === v.slice(7)); return o ? { x: tipo === 'npc' ? `${o.oficio}. Tem ${o.aparencia}` : pedidoArte(o), b: ctx.imagem(o.foto)?.b } : null; }
    return { x: '', b: ctx.imagem(v)?.b };
  }
  async function trabalhar(fn) {
    if (ocupado) return; ocupado = true; parar = false; bc.disabled = bt.disabled = true; bp.hidden = !!motor.demo;
    try { await fn(); } catch (e) { avisar(e?.message || 'Não deu certo. Tente de novo.'); }
    ocupado = false; bc.disabled = bt.disabled = false; bp.hidden = true; A.fim(); ver().catch(() => {});
  }
  function criarCena() {
    if (!onde.value.trim() && !pessoa.value && !criatura.value) { onde.focus(); return avisar('Escolha quem aparece ou descreva a cena.'); }
    return trabalhar(async () => {
      const [p, c] = [await quem(pessoa.value, 'npc'), await quem(criatura.value, 'criatura')], refs = [p?.b, c?.b].filter(Boolean);
      const l = await motor.gerar({ sis: sistema(), tipo: motor.demo ? 'fundo' : 'momento', elemento: el, texto: fraseCena({ pessoa: p?.x, criatura: c?.x, onde: onde.value }), estilo: ESTILOS[estilo].cena, treino: '', exemplos: 0, referencias: refs, bicho: !!c?.b, qualidade: 'rapida', quantas: 1 }, ctx, A.passo, () => parar);
      if (l?.[0]) usar(l[0], onde.value.split(/[,.]/)[0].trim().slice(0, 60));
    });
  }
  function animar() {
    if (!quadro) return avisar('Crie a cena ou escolha uma imagem primeiro.');
    if (!acao.value.trim()) { acao.focus(); return avisar('Conte o que acontece na cena.'); }
    if (motor.demo) return avisar('No PC, a IA anima esta cena. A prévia só mostra a tela.');
    const q = quadro, texto = acao.value.trim(), qe = estilo;
    return trabalhar(async () => {
      const b = await motor.animar({ imagem: q.b, texto: fraseVideo({ acao: texto, camera: camera.value, estilo: qe }), segundos: +tempo.value, qualidade: qual.value }, A.passo, () => parar);
      if (!b) return;
      feitas = [{ id: 'v' + Date.now().toString(36), n: q.n, x: texto, estilo: qe, quando: Date.now(), b }, ...feitas]; pintar(); await guardar();
    });
  }
  const guardar = async () => { try { await ctx.idb('readwrite', (s) => s.put(feitas, 'animacoes')); } catch { avisar('A animação vale só até fechar: não há espaço para guardar. Baixe o arquivo.'); } };
  const url = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  function pintar() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    const nada = !quadro && !feitas.length;
    saida.replaceChildren(...(nada ? [h('div', { class: 'nadinha' }, selo(el), h('b', {}, 'As animações aparecem aqui'), 'Crie a cena ou escolha uma imagem, conte o que acontece e toque em Animar.')] : []),
      ...(quadro ? [h('div', { class: 'obra quadro' }, h('img', { src: url(quadro.b), alt: 'Como a animação começa' }), h('b', {}, 'Como a animação começa'), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; await ctx.guardar('momento', quadro.n, quadro.b); b.textContent = 'Guardada'; encher(); } }, 'Guardar na Biblioteca'), h('button', { type: 'button', class: 'texto', onclick: () => { quadro = null; pronta.value = ''; pintar(); } }, 'Tirar')))] : []),
      ...(feitas.length ? [h('div', { class: 'obras largas' }, feitas.map((f) => h('div', { class: 'obra' }, h('video', { src: url(f.b), controls: true, loop: true, playsinline: true, preload: 'metadata', 'aria-label': f.x }), h('b', {}, f.n), h('small', {}, `${ESTILOS[f.estilo]?.n || ''}. ${f.x}`), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => baixar(`${limpo(f.n)}.mp4`, f.b) }, 'Baixar'), h('button', { type: 'button', class: 'texto', onclick: () => { const antes = feitas; feitas = feitas.filter((x) => x !== f); pintar(); guardar(); avisar('Animação apagada.', ['Desfazer', () => { feitas = antes; pintar(); guardar(); }]); } }, 'Apagar'))))), h('p', { class: 'dica' }, 'Para usar na mesa, baixe o vídeo e abra ele em Mostrar na tela, no RPGzitos.')] : []));
  }
  async function ver() { if (motor.demo) return; const s = await motor.estado(); peso.hidden = !!s.animacao; peso.textContent = `Na primeira animação, o Studio baixa mais 42 GB. ${s.livre < 42 ? `Seu disco só tem ${s.livre} GB livres.` : `Seu disco tem ${s.livre} GB livres.`}`; usoE.textContent = textoUso(s.uso); }

  let modo = 'criar'; const trocaModo = (v) => { modo = v; criarE.hidden = v !== 'criar'; prontaE.hidden = v === 'criar'; };
  raiz.append(cabeca('Animar', 'Dê movimento a uma cena. A IA faz um vídeo curto, sem som, no seu computador.'), h('div', { class: 'pagina' }, portao(h('div', { class: 'duas' }, h('div', { class: 'bancada' },
    escolha('nEstilo', 'Estilo', Object.entries(ESTILOS).map(([k, e]) => [k, e.n]), estilo, (v) => { estilo = v; try { localStorage.setItem(chE(), v); } catch { /* vale só até fechar */ } }),
    escolha('nModo', 'Começar de', [['criar', 'Criar a cena'], ['pronta', 'Imagem pronta']], modo, trocaModo), criarE, prontaE,
    h('div', { class: 'campo' }, h('label', { for: 'nAcao' }, 'O que acontece'), h('div', { class: 'linha ideias' }, MOVIMENTOS.map(([n, t]) => h('button', { type: 'button', onclick: () => { const antes = acao.value; acao.value = t; if (antes.trim() && !MOVIMENTOS.some((m) => m[1] === antes)) avisar('Troquei o texto.', ['Desfazer', () => (acao.value = antes)]); } }, n))), acao, h('p', { class: 'dica' }, 'Um movimento por vez funciona melhor. Para uma cena longa, faça vários vídeos.')),
    campo('nCamera', 'Câmera', camera), h('div', { class: 'par' }, campo('nTempo', 'Duração', tempo), campo('nQual', 'Qualidade', qual)), h('div', { class: 'linha' }, bt, bp), A.e, peso, usoE), h('div', { class: 'parede' }, saida)))));
  tingir(raiz, el); encher(); pintar(); ver().catch(() => {}); aoTrocarSistema(() => { estilo = lerE(); raiz.querySelector(`[name=nEstilo][value=${estilo}]`).checked = true; encher(); });
  ctx.idb('readonly', (s) => s.get('animacoes')).then((l) => { if (l?.length) { feitas = [...feitas, ...l]; pintar(); } }).catch(() => {});
  document.querySelector('[data-aba=animar]').addEventListener('click', encher);
  return { imagem(b, n) { raiz.querySelector('[name=nModo][value=pronta]').checked = true; trocaModo('pronta'); encher(); usar(b, n); acao.focus(); } };
}
