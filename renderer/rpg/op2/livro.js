// Ordem 2: a aba Livro. Resumo das regras com palavras nossas, com índice por capítulo e busca.
import * as O from './rules.js';
import * as P from './poderes.js';
import * as C from './criacao.js';

const skN = (k) => O.skillRows('mod').find((r) => r.key === k)?.n || k;
const natN = (id) => C.natOf(id).n;

// tabela de d20: [máximo, texto] vira [faixa, texto]
const faixas = (rows) => {
  let lo = 1;
  return rows.map(([max, x]) => {
    const f = max >= 99 ? `${lo}+` : lo === max ? String(lo) : `${lo}–${max}`;
    lo = max + 1;
    return [f, x];
  });
};

// Cada capítulo é [título, itens]. Um item é um texto ("Termo: explicação" destaca o termo) ou { t, tb, semTopo }, com uma tabela
// embaixo do texto; a primeira linha é o cabeçalho, a não ser com semTopo.
export const BOOK = [
  ['Testes', [
    'Role o dado do atributo e o dado da perícia juntos e some. Igual ou maior que a DT, passou. A DT padrão é 10; para acertar um ataque, 7.',
    { t: 'Dificuldades: a DT que o Mestre costuma pedir.', tb: [O.DTS.map(([, n]) => n), O.DTS.map(([v]) => v)] },
    'Atributos (Físico, Mente, Emoção) e perícias vão de d4 a d12. d20 só com ajuda do paranormal.',
    'Rolagem alta (RA) e rolagem baixa (RB): o maior e o menor resultado entre os dados, não o maior dado.',
    'Passos: d4 < d6 < d8 < d10 < d12. No máximo dois aumentos por teste; reduções não têm limite. No RPGzitos o passo vai no dado da perícia (e no do atributo quando a perícia já está no limite).',
    'Bônus numérico: no máximo +2 por teste.',
    'Dados bônus: no máximo dois; com quatro dados, somam só três.',
    'Crítico: dois ou mais dados iguais, de valor 6 ou mais, passam sempre. Em ataque e teste estendido, soma também a segunda maior rolagem.',
    'Falha crítica: todos os dados em 1. Falha sempre e traz uma consequência (o Mestre escolhe ou rola d8).',
    'Ajudar: gaste sua ação com uma perícia d6 ou maior. d6/d8 dão um passo a mais no teste do outro; d10/d12, dois.',
    'Teste oposto: cada lado rola; o maior vence. Empate, vence a maior RA.',
    'Teste estendido: some a RA de cada sucesso até a meta (20 curta, 35 média, 50 longa) antes de três falhas. Aberto: cada perícia vale uma vez, para testar ou ajudar. Em grupo, pontos e falhas somam juntos.',
  ]],
  ['Investigação', [
    'O Mestre apresenta os pontos de interesse. Na sua vez, escolha um e investigue ou interaja.',
    'Investigar: diga a perícia e o seu dado nela (ex.: "Intuição d6"). Você recebe, sem rolar, as informações cuja DT é igual ou menor que o seu dado.',
    'Depois, observe (diga outra perícia e receba do mesmo jeito) ou examine (role a perícia: recebe as linhas com DT até o resultado; se nada novo vier, perde 1 PD).',
    'Interagir: uma ação simples (abrir gaveta, tirar o quadro da parede). O Mestre responde ou pede um teste.',
    'Recapitular: conte o que o grupo já sabe e role Intuição (DT 10) para um palpite. Uma vez por cena.',
    'Compartilhar: explique uma pista a um aliado, que rola Inspecionar (DT 10) para deduzir algo novo. Uma vez por cena.',
    { t: 'Sobrecarga mental: no fim de cada rodada, dano emocional conforme o ambiente.', tb: [['Rodada', '1', '2', '3', '4', '5 em diante'], ...O.OVERLOAD.map((o) => [o.n, ...o.d.map((x) => x || '0')])] },
    'Compêndio: use as ferramentas na manifestação, compare os sinais com os de cada elemento e escreva o relatório. Alguns sinais servem a mais de um elemento, e anomalias podem enganar.',
    'Rádio modificado: Tecnologia tira os pedaços falsos (6 ou menos, nenhum; 7 a 9, dois; 10 a 12, três; 13 ou mais, todos) e você ordena a frase. Fica na aba Desafios.',
    'Laboratório portátil: 4 a 6 dados em sequência, de d4 até a sua Aptidão (Exatas), com novas rolagens iguais a metade da Mente. Fica na aba Desafios.',
    `Opressão entre elementos: ${O.OPPRESS.map(([a, b]) => `${a} oprime ${b}`).join(', ')}.`,
  ]],
  ['Criar personagem', [
    'Modo rápido, em três escolhas: perfil, vocação e ocupação. Dá para escolher ou sortear (vocação d10, ocupação d12). O app faz tudo em "Novo personagem".',
    'Perfil: como você age. Dá a primeira habilidade: Ímpeto (executor), Análise (analista) ou Prontidão (vigilante).',
    'Vocação: no que você é melhor. Combina com qualquer perfil e melhora nos níveis 3, 6 e 9.',
    'Ocupação: define atributos, perícias, PV, PD e a natureza.',
    'PV e PD no 1º nível: PV é o dado de Físico mais o PV da natureza; PD é o dado de Emoção mais o PD da natureza.',
    { t: 'Natureza: quanto entra a cada nível.', tb: [['Natureza', 'PV', 'PD'], ...C.NATS.map((n) => [n.n, `+${n.pv}`, `+${n.pd}`])] },
    { t: 'Ocupações: atributos, PV e PD no 1º nível.', tb: [['Ocupação', 'Físico', 'Mente', 'Emoção', 'PV', 'PD', 'Natureza'], ...C.OCUPS.map((c) => [c.n, 'd' + c.at.fis, 'd' + c.at.men, 'd' + c.at.emo, String(c.at.fis + C.natOf(c.nat).pv), String(c.at.emo + C.natOf(c.nat).pd), natN(c.nat)])] },
    ...C.OCUPS.map((c) => `${c.n}: ${c.sk.map(skN).join(', ')}, todas em d6.`),
  ]],
  ['Subir de nível', [
    'No fim de cada missão completada, você sobe um nível: ganha PV e PD da sua natureza e a habilidade do nível.',
    { t: 'O que cada nível dá.', tb: [['Nível', 'Habilidade', 'Patamar'], ...C.NIVEIS.slice(1).map((x, i) => [String(i + 1), x[1], O.PATAMARES[O.tierOf(i + 1)][1]])] },
    'Treinamento em perícia: 6 passos para distribuir, ou 7, 8 e 9 com Mente d8, d10 e d12. Se a Mente subir depois, os passos que faltavam entram também.',
    { t: 'Limites: maior dado e bônus nas tabelas de lesão e trauma, por patamar.', tb: [['Patamar', 'Atributos', 'Perícias', 'Lesão e trauma'], ...O.PATAMARES.map((p, i) => [p[1], 'd' + C.AT_MAX[i], 'd' + C.SK_MAX[i], '+' + p[2]])] },
    'Poderes gerais e especializações ainda não saíram no playtest: combine com o Mestre e anote na ficha.',
  ]],
  ['Perfis, vocações e relações', [
    'Perícias do cenário moderno: Carisma no lugar de Persuasão, Inspecionar no lugar de Pesquisa e Intimidar. Fichas antigas são convertidas sozinhas.',
    'Relações de 0 a 3 pontos: neutro, afinidade, vínculo e devoção. Você tem para distribuir metade do seu dado de Emoção (Emoção d6 dá 3 pontos).',
    'O pecado: algo ruim que o seu personagem fez e que ainda pesa. Só quem tem 3 pontos na sua lista de relações sabe.',
    ...P.POWERS.map((p) => `${p.n} (${p.voc ? 'vocação' : O.PERFIS.find((x) => x.id === p.pf).n}): ${p.x}`),
    { t: 'Vocações por patamar.', tb: [['Vocação', ...O.PATAMARES.map((p) => p[1])], ...P.VOCS.map((v) => [v.n, ...[1, 3, 6, 9].map((lv) => P.valeAgora({ lv, hab: [] }, v.id).replace(' em testes de Físico', ' no atributo escolhido'))])] },
  ]],
  ['Usos das perícias', [
    'Treinado: alguns usos exigem a perícia em d6 ou mais.',
    'Crime: furtar, ocultar um objeto e falsificar (documento complexo, dois passos a menos). Quem revista você tem dois passos a mais para achar o que está oculto.',
    'Enganação: mentir, fintar e se disfarçar (sem material, dois passos a menos).',
    'Medicina: primeiros socorros DT 7, +3 por uso na mesma pessoa (sem maleta, dois passos a menos); cuidados prolongados DT 10.',
    'Ocultismo: identificar um item amaldiçoado DT 13; um ritual, DT 10 +5 por círculo.',
    'Percepção: ler lábios DT 13; notar algo invisível DT 13; dormindo, dois passos a menos.',
    'Sobrevivência: montar acampamento DT 10; acalmar um animal DT 13.',
    'Tecnologia: desabilitar alarme, câmera ou fechadura eletrônica (sem decodificador, dois passos a menos) e falsificar documento eletrônico.',
    'Vigor: manter o fôlego DT 7, +3 a cada novo teste.',
  ]],
  ['Desafios de acesso', [
    'Outra ação: em qualquer desafio com teste, o jogador pode dizer outra coisa que quer fazer. O turno fica aberto e o Mestre decide: vantagem no teste, penalidade, ou a ação só gasta o turno.',
    'Destrancar: o Mestre rola uma senha em dados escondidos; você arruma dados com os números que quiser e ele diz "alto", "baixo" ou "exato" para cada um. Tentativas por ação pelo seu Crime (d4 = 1 … d12 = 5). Acabaram as tentativas da fechadura, só na força ou com a chave.',
    'Arrombar: gaste 1 PV, role Atletismo contra a DT do objeto e acumule a RA até a meta.',
    'Alcançar: seguro (duas ações, um teste de Acrobacia no fim; falhou, sofre a RB) ou arriscado (uma ação, DT +3; falhou, sofre a RA).',
    'Escalar: acumule pontos até a meta. Cauteloso: DT da superfície, soma a RB. Rápido: DT +3, soma a RA. Falhou: não avança. Falhou por 3 ou mais: cai e sofre os pontos acumulados. Descer é o mesmo, tirando pontos até 0.',
    'Equilíbrio: role 2d10; diferença de 0 ou 1 mantém o equilíbrio. Seus dados de equilíbrio (d4, metade da Acrobacia) somam a um dos d10 para corrigir.',
    'Sustentar: gaste 1 PV e role Atletismo; a cada rodada que segurar, rola de novo com um passo a menos.',
    'Hack técnico: 4 a 7 dados pela segurança, um por vez, começando no d4 e subindo até a sua Mente se quiser. Cada resultado igual ou maior que o anterior. Tecnologia d6 a d12 deixa rolar de novo 1 a 4 dados. Falhou, tenta na próxima rodada.',
    'Hack social: responda às perguntas sobre o dono da senha. Tentativas pela Intuição (d4 = 1 … d12 = 5).',
    'Na aba Desafios o Mestre abre cada um deles: os dados aparecem para todos e o app faz as contas.',
  ]],
  ['Furtividade', [
    'No começo, cada um faz um teste de esconderijo (Furtividade) e guarda os dados sem somar: são os dados de esconderijo. Crítico dá mais um. Dois no mesmo lugar: um passo a menos para ambos.',
    'Na sua fase, uma ação. Discreta: um passo a menos nos testes. Chamativa: descarta um dado.',
    'Esconder-se: Furtividade DT 10 (+3 por uso seu). Passou, ganha um dos dados rolados; falhou, perde um.',
    'Distrair: Enganação contra a Intuição do algoz (+3 por uso na cena), com o mesmo efeito de esconder-se, para você ou um aliado.',
    'Chamar atenção: passa um dado a um aliado e descarta outro.',
    'Fase do algoz (d10): 1 fala dois números; 2 chega perto de alguém (ficar parado custa 2d6 PD, sair deixa um dado só); 3 a 7 procura todos; 8 e 9 procura um; 10 não procura. Ao procurar, todo dado de esconderijo igual ao que ele rolou sai. Sem dados: encontrado.',
    'Para se esconder de uma criatura, 2d4 rodadas sem ser encontrado costumam bastar.',
  ]],
  ['Perseguição', [
    'Cada rodada tem uma meta de pontos de avanço. Avançar: Atletismo a pé, Acrobacia de skate, Máquinas dirigindo. Passou, ganha a RA; falhou, a RB. DT 7 em terreno propício, 10 comum, 13 adverso, 16 muito adverso.',
    'Cortar caminho: dois passos a menos; se passar, soma as duas maiores.',
    'Esforço extra: +1 passo, mas perde d4 PV (2d4 na segunda vez, e assim por diante). Em veículo, um dado 1 ou 2 o deixa ruim.',
    'Fôlego (a pé): dados d6 iguais à metade do Vigor para somar nos testes. Recuperar fôlego: gasta a rodada e volta dois.',
    'Atrapalhar: teste oposto; venceu, as metas desta rodada e das próximas baixam a sua RB (uma vez por cena).',
    'Sabotar: avança com um passo a menos e, se vencer a vítima em Luta, ela perde dois passos na rodada.',
    'Carregar outro: um passo a menos, e quem é carregado fica com os seus pontos.',
  ]],
  ['Combate em fases', [
    'Não há iniciativa. Cada rodada tem três fases, e cada um age em uma só (uma ação por rodada).',
    { t: 'Ordem das fases:', tb: [['1', 'Fase geral: tudo menos atacar'], ['2', 'Ataques à distância'], ['3', 'Ataques corpo a corpo e manobras']], semTopo: true },
    'Dentro de uma fase, as ações acontecem ao mesmo tempo: quem cai na fase ainda resolve a sua ação da mesma fase.',
    'Ações gerais: atrapalhar (oposto a Percepção: o alvo perde um passo até o fim da rodada), defender-se (Acrobacia + d6 oposto a um ataque; contra corpo a corpo pode usar Luta), fintar (Enganação contra Intuição: dois passos no próximo ataque), mirar (+d6 no próximo disparo), preparar, sacar ou guardar, erguer-se, usar habilidade ou item.',
    'Erguer-se e sacar também podem ser ação livre, com um passo a menos no resto da rodada. Trocar de zona acontece no fim da rodada.',
    'Ataque: Físico + Luta (corpo a corpo) ou Pontaria (à distância) contra DT 7. Alcance longo: +3. Cobertura leve: +3.',
    'Dois que se atacam corpo a corpo fazem um teste oposto: o maior acerta.',
    'Dano: RA + bônus da arma. A RD do alvo reduz. Ponto de armadura: gaste 1 para reduzir um dano em 10.',
    'Manobras (contra Acrobacia ou Luta do alvo): agarrar, derrubar, desarmar, empurrar, quebrar. Vencer por 5 ou mais dá um efeito extra. Os botões ficam junto dos ataques, na mesa.',
    { t: 'Atacar objetos: a DT para acertar, a RD e os PV de cada tamanho.', tb: [['Objeto', 'DT', 'RD', 'PV'], ...O.OBJECTS] },
  ]],
  ['Condições', O.CONDS.map((c) => `${c.n}: ${c.x}`)],
  ['Equipamento e riqueza', [
    'Carga: você carrega sem penalidade até o seu dado de Físico em espaços. Até o dobro, fica lento. Mais que isso, não dá para carregar.',
    'Item comum ocupa 1 espaço; leve ou consumível, meio; arma de duas mãos ou volumoso, 2; uma pessoa, 5. No máximo dois itens vestidos e dois empunhados.',
    { t: 'Riqueza: quantos itens de cada preço você tem no começo da missão. Um espaço de compra serve para um item do mesmo preço ou mais barato. Todos começam em Humilde.', tb: [['Riqueza', 'I', 'II', 'III', 'IV', 'V', 'VI'], ...O.WEALTH.map(([n, ...q]) => [n, ...Array.from({ length: 6 }, (_, i) => (q[i] >= 99 ? 'à vontade' : q[i] || '–'))])] },
    'Arma que você não sabe usar: dois passos a menos.',
    ...O.WEAPON_AB.map((a) => `Arma ${a.n.toLowerCase()}: ${a.x}`),
  ]],
  ['Ferimentos, lesões e traumas', [
    'Chegou a 0 PV (ou sofreu dano com 0 PV): teste de lesão, Físico + Vigor, DT 7 +3 por teste já feito na cena. Crítico: recupera 1 PV. Passou: inconsciente e moribundo. Falhou: lesão (d20 na tabela); quem sobrevive deixa de estar moribundo. Falha crítica: morte.',
    'Moribundo: no fim de cada rodada, novo teste de lesão. Primeiros socorros (Mente + Medicina, DT 7 +3 por uso) estabiliza com 1 PV. No fim da cena, quem está com 0 PV volta a 1.',
    'Chegou a 0 PD: teste de trauma, Emoção + Disciplina, DT 7 +3 por teste na cena. Falhou: trauma (d20 na tabela).',
    'Nas tabelas de lesão e trauma some +1 por patamar acima de iniciante (veterano +1, elite +2, lenda +3).',
    'Dano não letal: se cair por ele, +d6 no teste de lesão e, na tabela, role 2d20 e fique com o melhor.',
  ]],
  ['Medo e relações', [
    'Dado de pavor (d6, sobe um passo a cada novo efeito): role junto em todo teste. Ele não soma: anula, na soma, os dados menores que ele. Se anular todos, falha crítica. Se rolar 1, o medo passa.',
    'Controlar o pavor: 1 PD para baixar um passo. Abraçar o pavor: 5 PD para virar um dado bônus.',
    'Relações: invoque cada uma, uma vez por missão, descrevendo o sentimento. 1 ponto +d6, 2 pontos +d8, 3 pontos +d12 num teste ligado à pessoa (ou no teste dela, ao ajudá-la). Com 2 ou 3 pontos também dá para motivar (ação: a pessoa recupera 2d4 ou 2d8 PD); com 3, uma ação extra em favor da pessoa em perigo.',
  ]],
  ['Falha crítica (d8)', [{ t: 'Todos os dados em 1: o Mestre escolhe ou rola.', tb: O.FALHAS.map((x, i) => [String(i + 1), x]), semTopo: true }]],
  ['Lesões (d20)', [{ t: 'Quando falha no teste de lesão.', tb: faixas(O.LESOES), semTopo: true }]],
  ['Traumas (d20)', [{ t: 'Quando falha no teste de trauma.', tb: faixas(O.TRAUMAS), semTopo: true }]],
];

// "Termo (detalhe): explicação" separado em partes; frase comum fica sem termo
export function partes(s) {
  const m = /^([^:.]{2,48}):(?:\s+|$)([^]*)$/.exec(s);
  if (!m || m[1].split('(').length !== m[1].split(')').length) return { termo: '', det: '', x: s };
  const d = /^([^(]+) \(([^)]*)\)$/.exec(m[1]);
  return { termo: d ? d[1] : m[1], det: d ? d[2] : '', x: /^d\d/.test(m[2]) ? m[2] : m[2] && m[2][0].toUpperCase() + m[2].slice(1) };
}
// sem acento e em minúsculas, com o mesmo tamanho do texto original (as posições servem para marcar o achado)
export const dobra = (s) => String(s).split('').map((c) => O.norm(c)[0] || c).join('');
const texto = (it) => (typeof it === 'string' ? it : [it.t, ...it.tb.flat()].join(' '));
// itens de cada capítulo que têm todas as palavras da busca; o título do capítulo também conta
export function buscar(q) {
  const ws = dobra(q).split(/\s+/).filter(Boolean);
  return BOOK.map(([t, its]) => its.filter((it) => { const x = dobra(t + ' ' + texto(it)); return ws.every((w) => x.includes(w)); }));
}

const DADO = /\b\d*d(?:4|6|8|10|12|20)\b|\bDT \+?\d+/g;

export function installLivro(T, hooks) {
  const { h, S, ic, fill } = T;
  let solta = null; // desliga a escuta da rolagem do desenho anterior
  // texto com os dados em destaque e, na busca, as palavras achadas marcadas
  const rico = (s, ws, dados = true) => {
    s = String(s);
    const f = dobra(s);
    const cor = new Array(s.length).fill(0);
    if (dados) for (const m of s.matchAll(DADO)) cor.fill(1, m.index, m.index + m[0].length);
    for (const w of ws) for (let i = f.indexOf(w); i >= 0; i = f.indexOf(w, i + w.length)) cor.fill(2, i, i + w.length);
    const out = [];
    for (let i = 0; i < s.length;) {
      let j = i + 1;
      while (j < s.length && cor[j] === cor[i]) j++;
      const p = s.slice(i, j);
      out.push(cor[i] === 2 ? h('mark', null, p) : cor[i] ? h('b', 'o2-lv-d', p) : p);
      i = j;
    }
    return out;
  };
  const tabela = (it, ws) => {
    const cel = (tag) => (x) => h(tag, null, rico(x, ws));
    const [topo, ...resto] = it.semTopo ? [null, ...it.tb] : it.tb;
    return h('div', 'o2-lv-tw', h('table', 'o2-lv-t' + (it.semTopo ? ' lista' : ''), topo && h('thead', null, h('tr', null, topo.map(cel('th')))), h('tbody', null, resto.map((r) => h('tr', null, r.map(cel('td')))))));
  };
  const item = (it, ws) => {
    const p = partes(typeof it === 'string' ? it : it.t);
    return h('div', 'o2-lv-i' + (p.termo ? '' : ' solto'),
      p.termo && h('h4', null, rico(p.termo, ws), p.det && h('small', null, rico(p.det, ws))),
      h('div', 'o2-lv-x', p.x && h('p', null, rico(p.x, ws)), typeof it !== 'string' && tabela(it, ws)));
  };
  hooks.renderLivro = (body) => {
    solta?.();
    S.o2q ||= '';
    let caps = []; // [botão do índice, capítulo] dos que estão à vista
    const pags = h('div', 'o2-lv-pags');
    const ind = h('nav', { class: 'o2-lv-ind', 'aria-label': 'Capítulos' });
    const lado = h('div', 'o2-lv-lado');
    const alto = () => (getComputedStyle(lado).getPropertyValue('--faixa').trim() ? lado.offsetHeight : 0) + 16; // no estreito, o índice é uma faixa que cobre o alto
    const marca = (bt) => {
      for (const [b] of caps) if (b === bt) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      if (bt && ind.scrollWidth > ind.clientWidth) ind.scrollLeft = bt.offsetLeft - ind.offsetLeft - (ind.clientWidth - bt.offsetWidth) / 2;
      if (bt && ind.scrollHeight > ind.clientHeight) ind.scrollTop = bt.offsetTop - ind.offsetTop - (ind.clientHeight - bt.offsetHeight) / 2;
    };
    let ido = 0; // o capítulo clicado fica marcado mesmo quando a página acaba antes de ele chegar ao alto
    const aoRolar = () => {
      if (!caps.length || Date.now() - ido < 200) return;
      const y = body.getBoundingClientRect().top + alto() + 40;
      const fim = body.scrollTop > 0 && body.scrollTop + body.clientHeight >= body.scrollHeight - 4;
      marca((fim ? caps[caps.length - 1] : caps.filter(([, c]) => c.getBoundingClientRect().top <= y).pop() || caps[0])[0]);
    };
    const ir = (bt, cap) => {
      ido = Date.now();
      body.scrollTop += cap.getBoundingClientRect().top - body.getBoundingClientRect().top - alto();
      marca(bt);
    };
    const draw = () => {
      const ws = dobra(S.o2q).split(/\s+/).filter(Boolean);
      const res = buscar(S.o2q);
      caps = [];
      BOOK.forEach(([t], i) => {
        if (!res[i].length) return;
        const cap = h('section', 'o2-lv-cap', h('h3', null, rico(t, ws, false)), res[i].map((it) => item(it, ws)));
        const bt = h('button', { type: 'button', onclick: () => ir(bt, cap) }, h('span', null, t), ws.length ? h('small', null, String(res[i].length)) : null);
        caps.push([bt, cap]);
      });
      fill(ind, ...caps.map(([b]) => b));
      fill(pags, ...caps.map(([, c]) => c), caps.length ? null : h('div', 'o2-lv-nada', h('b', null, 'Nada encontrado'), h('p', null, `Nenhuma regra fala de "${S.o2q.trim()}". Tente uma palavra só, como "ataque" ou "medo".`)),
        h('p', 'o2-lv-fonte', 'Resumo do RPGzitos com palavras nossas, a partir do playtest gamma (v1.0, edição Sobrevivente, com as fichas e o Compêndio) de Ordem Paranormal RPG II e, onde ele não cobre, dos playtests alpha (v1.1) e beta (v1.2). As regras completas e as missões estão nos Arquivos Secretos da Jambô.'));
      aoRolar();
    };
    fill(lado, h('label', 'o2-lv-busca', ic('search'), h('input', { class: 'rt-in', type: 'search', value: S.o2q, placeholder: 'Buscar nas regras…', 'aria-label': 'Buscar nas regras', oninput: (e) => { S.o2q = e.target.value; body.scrollTop = 0; draw(); } })), ind);
    fill(body, h('div', 'o2-lv', h('div', 'o2-lv-g', lado, pags)));
    draw();
    body.addEventListener('scroll', aoRolar, { passive: true });
    solta = () => body.removeEventListener('scroll', aoRolar);
  };
}
