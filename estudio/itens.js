// Itens da missão: normais, tirados do equipamento do próprio RPGzitos, e paranormais, inventados a partir de cada elemento.
// Um item: { id, n, x: o que é e o que faz, vis: só o que se vê (vai para a arte), tipo: 'normal' | 'paranormal', el, cat, e, cena, foto }
import { sorte, norm, hash } from './sorte.js';
import { h, avisar, baixar, limpo } from './tela.js';
import { elementosDe, semElemento, rotuloEl, PARTES, nomeEl } from './elementos.js';
import { OBJETOS_A, MEDIDA_ITEM_A, VISTO_A, TIPOS, comunsA } from './assim.js';

// [nome, como ele é, o que ele faz, só existe no mundo de hoje]
// {b} bônus, {pe} custo, {san} preço na mente, {dn} dano: cada sistema tem a sua medida
const OBJETOS = {
  ...OBJETOS_A,
  sangue: [
    ['Anel de Dentes', 'Anel de ferro enferrujado com pequenos dentes humanos presos em volta', 'Quem usa causa {dn} a mais enquanto estiver ferido, mas não consegue sair de uma briga por vontade própria.'],
    ['Cutelo que Pulsa', 'Cutelo de açougueiro enferrujado, com veias vermelhas correndo pela lâmina e o cabo coberto de carne viva', 'Depois de ferir alguém, devolve {dn} de vida a quem o segura. Se passar um dia sem ferir ninguém, tira essa vida do dono.'],
    ['Coração em Conserva', 'Pote de vidro fechado com arame, com um órgão humano dentro de um líquido vermelho e grosso: um coração de anatomia, carnudo, com artérias cortadas em cima', 'Bate mais rápido perto de criaturas. Quebrar o pote atrai para ali tudo que tem fome.'],
    ['Gancho da Dívida', 'Gancho de açougue com corrente curta, coberto de ferrugem e de manchas vermelhas que não secam', 'Preso a uma porta, impede qualquer criatura de Sangue de passar até o amanhecer. Quem o pendura paga com {san}.'],
  ],
  morte: [
    ['Ampulheta de Cinzas', 'Ampulheta de madeira rachada, com cinzas escuras subindo em vez de cair', 'Virada, faz os últimos segundos voltarem: uma pessoa repete um teste. Quem vira envelhece um ano e perde {san}.'],
    ['Relógio que Anda para Trás', 'Relógio de bolso de prata escurecida, com o vidro trincado, ponteiros em espiral e lodo preto entre as engrenagens', 'Mostra quanto falta para a próxima morte naquele lugar. Olhar a hora uma segunda vez custa {san}.'],
    ['Vela de Sebo Preto', 'Vela torta de sebo preto com um fio de cabelo no lugar do pavio e chama cinza', 'Acesa, mostra por alguns minutos os mortos do lugar, que respondem a uma pergunta. A chama apaga com qualquer barulho alto.'],
    ['Máscara de Barro Seco', 'Máscara funerária de barro rachado, uma peça rasa e quebrada na borda, com dois buracos pretos no lugar dos olhos, lodo escorrendo deles e espirais marcadas nas bochechas', 'Quem veste não é notado por criaturas de Morte, desde que fique parado. A cada cena com ela, perde {san}.'],
  ],
  conhecimento: [
    ['Máscara Muda', 'Máscara lisa de ouro velho, sem boca, com letras pequenas gravadas em toda a borda', 'Quem veste entende qualquer língua escrita e ganha {b} para decifrar símbolos, mas não consegue falar.'],
    ['Livro Costurado', 'Livro grosso de capa de couro costurada com fio dourado, com um olho amarelo no meio da capa', 'Responde por escrito a uma pergunta por dia. Em troca, apaga da memória do leitor o nome de alguém.'],
    ['Pena que Lembra', 'Pena preta comprida com ponta de ouro, pingando tinta dourada', 'Escreve sozinha a última conversa que houve naquele cômodo. Quem a segura perde {san}.'],
    ['Moeda de Quem Sabe', 'Moeda grossa de ouro gasto, com um rosto sem boca de um lado e símbolos do outro', 'Entregue a alguém, obriga a pessoa a contar um segredo. Quem recebe a moeda também fica sabendo um segredo do dono.'],
  ],
  energia: [
    ['Rádio sem Pilha', 'Rádio de pilha dos anos 80, derretido de um lado, com chama roxa saindo do alto-falante', 'Liga sozinho perto do paranormal e toca o que vai acontecer dali a um minuto, com a ordem trocada.', 1],
    ['Lâmpada que Não Apaga', 'Lâmpada antiga de vidro com um raio roxo e azul preso dentro, sem fio nenhum', 'Ilumina sem precisar de energia e faz piscar tudo que é elétrico em volta. Quebrada, causa {dn} em quem estiver perto.', 1],
    ['Luva de Cobre', 'Luva de couro queimado com fios de cobre costurados nos dedos e faíscas azuis entre eles', 'Por {pe}, liga, desliga ou faz falhar qualquer mecanismo tocado. Quem usa escolhe o que quer, e um dado decide se é isso que acontece.'],
    ['Bússola do Acaso', 'Bússola de latão com a agulha em chamas roxas, girando sem parar', 'Aponta para a coisa mais perigosa ou para a mais útil do lugar, e nunca diz qual das duas.'],
    ['Pedra de Raio', 'Pedra escura rachada, com uma chama líquida roxa e azul brilhando dentro das rachaduras', 'Jogada no chão, solta uma descarga de {dn} em volta. Volta a carregar na próxima tempestade.'],
  ],
  medo: [
    ['Espelho Vazio', 'Espelho de mão com moldura branca descascada, que reflete só uma névoa pálida', 'Mostra o lugar como ele era antes do paranormal chegar. Quem procura o próprio reflexo perde {san}.'],
    ['Chave sem Porta', 'Chave antiga e comprida feita de vidro transparente e torto, com o cabo em forma de anel, soltando névoa branca fina pelos dentes', 'Abre qualquer porta uma única vez. O outro lado pode não ser o cômodo de sempre.'],
    ['Véu de Névoa', 'Véu branco e rasgado que se desfaz em névoa nas pontas', 'Quem se cobre com ele não é visto nem ouvido enquanto prender a respiração. Ao sair, ninguém lembra do seu nome por uma hora.'],
    ['Caixinha sem Música', 'Caixinha de música de porcelana branca rachada, com uma bailarina sem rosto', 'Aberta, cala todos os sons em volta, inclusive gritos. Cada minuto de silêncio custa {san} a quem a segura.'],
  ],
  transmissao: [
    ['Telefone de Carne', 'Telefone de disco cinzento, com veias verdes no gancho e o fio cortado pingando ácido verde', 'Liga para a mente de qualquer pessoa cujo nome se saiba. Quem atende também ouve tudo que você pensa.', 1],
    ['Antena de Osso', 'Antena feita de ossos finos amarrados com cabos, com uma luz verde na ponta', 'Por {pe}, capta a conversa de um grupo próximo, mesmo atrás de paredes. As vozes continuam na cabeça até a pessoa dormir.'],
    ['Medalhão do Coro', 'Medalhão cinzento aberto, com vários olhos verdes iguais no lugar do retrato', 'Dois que usem medalhões iguais dividem {b} em qualquer teste, e também dividem os ferimentos.'],
    ['Frasco Verde', 'Frasco de vidro grosso com um ácido verde brilhante que se mexe sozinho', 'Corrói metal e pedra em segundos e causa {dn} por rodada em quem toca. O líquido sempre escorre na direção da criatura mais próxima.'],
  ],
  intencao: [
    ['Giz do Desejo', 'Pedaço de giz vermelho com pequenos símbolos riscados, soltando rabiscos vermelhos no ar', 'O que for desenhado com ele existe por uma cena. Depois some, junto com algo parecido que pertencia a quem desenhou.'],
    ['Contrato em Branco', 'Folha de papel velho com rabiscos vermelhos que se mexem e um espinho de metal dourado preso no canto', 'Quem assina ganha {b} para alcançar um único objetivo. Se desistir dele, perde {san}.'],
    ['Coroa de Espinhos Dourados', 'Coroa de rei vazia, um aro aberto de galhos trançados com espinhos de metal dourado apontando para cima, com riscos vermelhos em volta', 'Quem usa sabe o que cada pessoa em volta mais deseja. Tirar a coroa causa {dn}.'],
    ['Boneco de Arame', 'Boneco de arame dourado torto, amarrado com linha vermelha e um símbolo riscado no peito', 'Repete o gesto da última pessoa que o segurou, por mais longe que ela esteja.'],
  ],
  assombracao: [
    ['Lanterna de Fumaça', 'Lanterna antiga de ferro com fumaça azul brilhante no lugar da chama e cinza na base', 'Sua luz mostra o que aconteceu naquele lugar na mesma hora de ontem. Quem fica muito tempo na luz esquece que dia é hoje.'],
    ['Urna de Cinza Morna', 'Urna de pedra azulada, rachada, com cinza saindo pelas frestas e pequenos raios azuis', 'Um punhado jogado no ar torna visíveis os espíritos. A urna nunca esvazia, e quem a carrega sonha com o dono da cinza.'],
    ['Retrato Repetido', 'Retrato antigo em moldura de ferro, com o mesmo rosto azul e translúcido repetido três vezes', 'O rosto muda de expressão quando alguém mente por perto. À noite, um dos três some da moldura.'],
    ['Travesseiro de Ontem', 'Almofada velha de tecido azul desbotado, coberta de cinza fina e soltando fumaça azul', 'Quem dorme nela revive o dia anterior e pode notar um detalhe que perdeu. Acorda com {san} a menos.'],
  ],
  contemplacao: [
    ['Quadro que Escorre', 'Quadro pequeno de moldura dourada quebrada, com tinta marrom escorrendo para fora da tela', 'Mostra a lembrança mais feliz de quem olha. Para desviar o olhar é preciso um teste difícil, e cada falha custa {san}.'],
    ['Pincel do Viciado', 'Pincel velho de cabo mordido, com tinta marrom quase preta que nunca seca', 'O que for pintado engana os olhos de todos por uma cena. Quem pinta fica com vontade de pintar de novo.'],
    ['Olho de Vidro', 'Olho de vidro com a pupila enorme e tinta marrom escorrendo em volta', 'Na mão fechada, deixa ver o que está atrás de qualquer superfície pintada. Ele também vê quem o segura.'],
    ['Sino Manchado', 'Sino (bell) de igreja feito de bronze, pendurado por uma argola em cima, estreito no topo e largo na borda de baixo, com o badalo aparecendo e tinta marrom pingando', 'Quem ouve para o que está fazendo e escuta até o som acabar. Quem toca precisa ouvir também.'],
  ],
  realidade: [
    ['Chave do Quarto Errado', 'Chave de metal gasta com uma plaquinha de madeira sem número', 'Abre um quarto que não aparece na planta do prédio. Ninguém da recepção lembra de ter feito essa chave.'],
    ['Fita do Dia Seguinte', 'Fita cassete com etiqueta escrita à mão e a data de amanhã', 'Tem gravada uma conversa do grupo que ainda não aconteceu. Falta o último minuto.', 1],
    ['Boneca com Nome', 'Boneca de pano remendada, com botões diferentes nos olhos e um nome bordado na barriga', 'O nome bordado é sempre o da próxima pessoa a desaparecer.'],
    ['Diário Adiantado', 'Caderno de capa preta com elástico, cheio até a metade com letra apertada', 'A última página escrita conta o que o grupo fez hoje. As outras estão em branco, por enquanto.'],
  ],
};
const MEDIDA = {
  assim: MEDIDA_ITEM_A,
  op: [['{b}', '+5'], ['{pe}', '2 PE'], ['{san}', '1d6 de Sanidade'], ['{dn}', '1d8 de dano'], ['1d8 de dano de vida', '1d8 PV']],
  d2t: [['{b}', '+2'], ['{pe}', '2 PM'], ['{san}', '1d6 PV'], ['{dn}', '1d8 de dano'], ['1d8 de dano de vida', '1d8 PV']],
};
const medir = (t, sis) => (MEDIDA[sis] || MEDIDA.op).reduce((x, [a, b]) => x.split(a).join(b), t);
const doElemento = (el, sis) => [...(OBJETOS[el] || []), ...(PARTES[el] || []).filter((e) => e !== el).flatMap((e) => OBJETOS[e] || [])].filter((o) => sis !== 'd2t' || !o[3]);

// no Assimilação, o que não é comum foi mudado pela mutação
export const raroDe = (sis) => (sis === 'assim' ? 'assimilado' : 'paranormal'), quaisDe = (sis) => QUAIS.map(([v, n]) => [v, n.replace('paranormais', `${raroDe(sis).replace(/l$|$/, (x) => (x ? 'is' : 's'))}`)]);
export const QUAIS = [['ambos', 'Normais e paranormais'], ['normais', 'Só normais'], ['paranormais', 'Só paranormais'], ['', 'Sem itens']];
const curto = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const c = s.slice(0, n), p = c.lastIndexOf('. '); return p > 60 ? c.slice(0, p + 1) : `${c.replace(/\s+\S*$/, '')}…`; };
// o equipamento comum que o próprio RPGzitos já tem
export function comuns(D, sis) {
  if (sis === 'assim') return comunsA(D.assim);
  if (sis === 'd2t') return (D.d2t?.gear || []).filter((g) => g.n && (g.k === 'arma' || g.k === 'armadura' || /Kits|Equipamento Geral|Alquimia/.test(g.g)) && !/Armas Naturais/.test(g.g)).map((g) => ({ n: g.n, x: curto(g.x, 240) || g.g, arma: g.k === 'arma' }));
  const q = D.op?.equip || {};
  return [...(q.armas || []).filter((a) => a.n !== 'Coronhada').map((a) => ({ n: a.n, x: `${a.x ? `${curto(a.x, 200)} ` : ''}Dano ${a.d}.`, cat: a.cat, e: a.e, arma: true })), ...(q.geral || []).filter((g) => g.g !== 'Paranormais').flatMap((g) => g.it).map((i) => ({ n: i.n, x: curto(i.x, 240), cat: i.cat, e: i.e }))];
}
export const pedidoItem = (i) => String(i.vis || `${i.n}. ${i.x}`).trim().replace(/[.\s]+$/, '');
const novo = (o) => ({ id: 'i' + hash(`${o.n}${o.x}${o.el}`).toString(36), ...o });
// nomes que o modelo de imagem confunde (a machadinha saía como faca, a besta como bicho): vai junto o que o objeto é
const VISTO = [
  ...VISTO_A,
  [/^Besta|^Balestra/, 'arma que atira flechas, com arco preso numa coronha de madeira'], [/^Machadinha/, 'machado pequeno de cabo curto de madeira, com lâmina larga de um lado só'],
  [/^Acha/, 'machado grande de cabo longo, com lâmina larga'], [/^Maça/, 'arma medieval de cabo de metal com uma cabeça pesada de ferro na ponta'], [/^Mangual|^Flagelo/, 'bola de ferro com pontas presa por corrente a um cabo de madeira'],
  [/^Gadanho|^Foice/, 'foice de cabo longo e lâmina curva'], [/^Montante|^Claymore/, 'espada muito longa, de duas mãos'], [/^Marreta/, 'martelo grande de cabo longo, com cabeça de ferro'], [/^Machete|^Cutelo/, 'lâmina larga de cortar mato'],
  [/^Florete|^Rapiera/, 'espada fina e comprida, com proteção de metal na mão'], [/^Soqueira/, 'peça de metal com quatro furos para os dedos'], [/^Arpéu|^Garat[eé]ia/, 'gancho de metal com três pontas preso a uma corda'],
  [/^Bandoleira/, 'cinto de couro atravessado no peito, com munição e bolsos'], [/^Pé de cabra/, 'barra de ferro curva para arrombar'], [/^Bloqueador de sinal/, 'caixa eletrônica preta com várias antenas curtas'], [/^Mina antipessoal/, 'disco de metal verde-oliva com um botão no meio'],
  [/^Lança-chamas/, 'tanque de metal com mangueira e um cano que solta fogo'], [/^Taser/, 'pistola elétrica amarela e preta'], [/^Traje hazmat/, 'roupa amarela de proteção química, com capuz e visor'], [/^Cicatrizante/, 'frasco de spray de primeiros socorros'],
  [/^Kit de perícia/, 'maleta aberta com ferramentas'], [/^Utensílio/, 'canivete com várias ferramentas'], [/^Vestimenta/, 'casaco pendurado num cabide'], [/^Pistola sinalizadora/, 'pistola laranja de cano largo'],
];
const aparencia = (c) => `${c.n}, ${VISTO.find(([q]) => q.test(c.n))?.[1] || (c.arma ? 'arma comum' : 'objeto comum')}`;
// um item sorteado. fora: nomes que já saíram
export function sortearItem(D, { tipo, el, sis }, r, fora = new Set()) {
  if (tipo === 'normal') {
    const l = comuns(D, sis).filter((i) => !fora.has(norm(i.n))), c = r.um(l.length ? l : comuns(D, sis)) || { n: 'Lanterna', x: 'Ilumina o caminho.' };
    const uso = r.um(['gasto pelo uso', 'com marcas de queda', 'velho e bem cuidado', 'sujo de terra', 'remendado com fita ou couro']);
    return novo({ n: c.n, x: c.x, vis: `${aparencia(c)}, ${uso}`, tipo, el: '', cat: c.cat || '0', e: c.e ?? 1 });
  }
  const todos = doElemento(el, sis), l = todos.filter((o) => !fora.has(norm(o[0]))), proprios = l.filter((o) => (OBJETOS[el] || []).includes(o)), [n, vis, x] = r.um(proprios.length ? proprios : l.length ? l : todos);
  return novo({ n, x: `${medir(vis, sis).replace(/ \(bell\)/, '')}. ${medir(x, sis)}`, vis: medir(vis, sis), tipo: 'paranormal', el, cat: 'II', e: 1 });
}
// dois de cada tipo pedido. Os normais aparecem cedo; os paranormais, perto do fim
export function itensDaMissao(D, m, quais, usados = []) {
  if (!QUAIS.some(([q]) => q && q === quais)) return [];
  const r = sorte(m.semente + 'itens'), fora = new Set(usados.map(norm)), out = [], ult = m.cenas.length - 1;
  for (const [tipo, sim, cenas] of [['normal', quais !== 'paranormais', [0, 1]], ['paranormal', quais !== 'normais', [Math.max(1, ult - 1), 1]]]) if (sim) for (const c of cenas) { const i = sortearItem(D, { tipo, el: m.elemento, sis: m.sis }, r, fora); fora.add(norm(i.n)); i.cena = m.cenas[c].id; out.push(i); }
  return out;
}
export const rotuloItem = (i, m) => { const c = m?.cenas.find((x) => x.id === i.cena); return [i.tipo === 'paranormal' && i.el === 'humana' ? 'Item raro' : i.tipo === 'paranormal' && TIPOS.some(([t]) => t === i.el) ? `Item assimilado, mutação ${nomeEl(i.el).toLowerCase()}` : i.tipo === 'paranormal' ? `Item paranormal${i.el && i.el !== 'realidade' ? ` de ${nomeEl(i.el)}` : ''}` : i.tipo === 'normal' ? 'Item normal' : '', c && `Em: ${c.n}`].filter(Boolean).join('. '); };

// ------------------------------------------------------------ RPGzitos
const slug = (n) => norm(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
export const itensHomebrew = (l) => ({ _sobre: 'Itens criados no RPGzitos Studio. Importe pela aba Homebrew.', fontes: { 'RPGzitos Studio': {} }, ameacas: [], rituais: [], poderes: [], itens: l.map((i) => ({ id: slug(i.n), n: i.n, tipo: i.tipo === 'paranormal' ? 'Item paranormal' : 'Item', cat: i.cat || '0', e: i.e ?? 1, x: i.x, fonte: 'RPGzitos Studio' })) });

// ------------------------------------------------------------ tela
// ctx: { D, missao(), meus(), guardar(lista), entrou(item), arte(item) }
export function abrirItem(ctx, velho = null) {
  const dlg = document.getElementById('itemD'), M = ctx.missao(), sis = M.sis; let tipo = velho ? velho.tipo || 'normal' : 'paranormal', vez = 0;
  const cp = (id, rot, e, dica) => h('div', { class: 'campo' }, h('label', { for: id }, rot), e, dica && h('p', { class: 'dica' }, dica));
  const nome = h('input', { id: 'itNome', type: 'text', maxlength: 60, placeholder: 'Ex.: Lanterna do Vigia' }), vis = h('textarea', { id: 'itVis', rows: 3, maxlength: 400, placeholder: 'Ex.: lanterna de ferro com fumaça azul no lugar da chama' }), faz = h('textarea', { id: 'itFaz', rows: 4, maxlength: 900, placeholder: 'Ex.: mostra o que aconteceu ali na noite anterior' });
  const el = h('select', { id: 'itEl' }, [...elementosDe(sis), semElemento(sis)].map(([v, n]) => h('option', { value: v }, n))), cena = h('select', { id: 'itCena' }, h('option', { value: '' }, 'Nenhuma em especial'), M.cenas.map((c) => h('option', { value: c.id }, c.n)));
  el.value = velho?.el || M.elemento; if (el.selectedIndex < 0) el.selectedIndex = 0; cena.value = velho?.cena || ''; if (cena.selectedIndex < 0) cena.value = '';
  const por = (i) => { nome.value = i.n; vis.value = i.vis || curto(i.x, 300); faz.value = i.vis && i.x.startsWith(`${i.vis}. `) ? i.x.slice(i.vis.length + 2) : i.x; }; if (velho) por(velho);
  const cEl = cp('itEl', rotuloEl(sis), el), escolha = h('fieldset', { class: 'escolha' }, h('legend', {}, 'Tipo de item'), [['paranormal', raroDe(sis).replace(/^./, (c) => c.toUpperCase())], ['normal', 'Normal']].map(([v, n]) => h('label', {}, h('input', { type: 'radio', name: 'itTipo', value: v, checked: v === tipo, onchange: () => { tipo = v; cEl.hidden = v === 'normal'; } }), h('span', {}, n)))); cEl.hidden = tipo === 'normal';
  const sugerir = () => { const a = [nome.value, vis.value, faz.value]; por(sortearItem(ctx.D, { tipo, el: el.value, sis }, sorte(`item${M.semente}${tipo}${el.value}${Date.now()}`), new Set([norm(nome.value), ...(M.itens || []).map((i) => norm(i.n))]))); if (a.some((t) => t.trim()) && !vez++) avisar('Troquei o que estava escrito.', ['Desfazer', () => ([nome.value, vis.value, faz.value] = a)]); };
  const ler = () => {
    if (nome.value.trim().length < 2) { nome.focus(); avisar('Dê um nome ao item.'); return null; } if (vis.value.trim().length < 5) { vis.focus(); avisar('Diga como o item é.'); return null; }
    const v = vis.value.trim().replace(/[.\s]+$/, ''), f = faz.value.trim(), o = { n: nome.value.trim(), x: tipo === 'normal' && f ? f : [v + '.', f].filter(Boolean).join(' '), vis: v, tipo, el: tipo === 'normal' ? '' : el.value, cat: velho?.cat || (tipo === 'normal' ? '0' : 'II'), e: velho?.e ?? 1, sis };
    return { ...novo(o), ...(velho ? { id: velho.id } : {}), ...(velho?.foto ? { foto: velho.foto } : {}), ...(cena.value ? { cena: cena.value } : {}) };
  };
  async function fim(faz2) {
    const i = ler(); if (!i) return; const { cena: c, ...limpoI } = i;
    await ctx.guardar([limpoI, ...ctx.meus().filter((q) => !(q.sis === sis && norm(q.n) === norm(i.n)))].slice(0, 300)); dlg.close();
    if (faz2 === 'guardar') return avisar(`${i.n} está guardado para as próximas missões.`);
    while (!velho && (M.itens || []).some((q) => q.id === i.id)) i.id += '-2';
    M.itens = velho && (M.itens || []).some((q) => q.id === i.id) ? M.itens.map((q) => (q.id === i.id ? i : q)) : [...(M.itens || []), i];
    ctx.entrou(i, !velho); if (faz2 === 'arte') ctx.arte(i);
  }
  const meus = ctx.meus().filter((q) => q.sis === sis), b = (t, f, p) => h('button', { type: 'button', class: p ? 'primary' : '', onclick: f }, t);
  const levar = async (l) => { const ok = await baixar(`RPGzitos itens ${limpo(l.length > 1 ? 'do Studio' : l[0].n)}.json`, new Blob([JSON.stringify(itensHomebrew(l))], { type: 'application/json' })); if (ok) avisar('Arquivo pronto. No RPGzitos, abra a aba Homebrew e use Importar.'); };
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'itTit' }, velho ? velho.n : 'Criar item'), b('Fechar', () => dlg.close())), h('div', { class: 'corpo' }, h('div', { class: 'campo' }, escolha), cEl, h('div', { class: 'campo' }, b('Sugerir um item', sugerir)), cp('itNome', 'Nome', nome), cp('itVis', 'Como ele é', vis, 'É isto que a IA desenha.'), cp('itFaz', 'O que ele faz', faz), cp('itCena', 'Onde ele aparece', cena),
    h('div', { class: 'linha' }, b(velho ? 'Salvar' : 'Colocar na missão', () => fim('missao'), true), b(velho ? 'Salvar e criar a arte' : 'Colocar e criar a arte', () => fim('arte')), !velho && b('Só guardar', () => fim('guardar'))),
    sis === 'op' && h('div', { class: 'linha' }, b('Baixar para a aba Homebrew', () => { const i = ler(); if (i) levar([i]); })),
    ...(meus.length && !velho ? [h('h3', {}, 'Seus itens'), h('div', { class: 'linha' }, meus.slice(0, 40).map((q) => b(q.n, () => { tipo = q.tipo; dlg.querySelector(`[name=itTipo][value=${tipo}]`).checked = true; cEl.hidden = tipo === 'normal'; if (q.el) el.value = q.el; por(q); }))), sis === 'op' && meus.length > 1 && b(`Baixar os ${meus.length} para a aba Homebrew`, () => levar(meus))] : [])));
  if (!dlg.open) dlg.showModal();
}
