// O vocabulário do Assimilação no Studio: um Brasil depois do Colapso, em que a natureza tomou as cidades e mudou bichos e gente.
// Tudo aqui são frases próprias; do livro ficam só os nomes das regras. Os outros arquivos juntam estas tabelas às deles.
// Marcas nos textos, iguais às de lexico.js: {L} lugar, {eL} "no lugar", {dL} "do lugar", {V} ameaça, {vit} {tes} {sus} {cul} pessoas.

// no lugar dos elementos do Ordem, a missão gira em torno de um tipo de mutação ou só de gente
export const TIPOS = [['evolutiva', 'Evolutiva', '#c4402f'], ['adaptativa', 'Adaptativa', '#1f9aa0'], ['inoportuna', 'Inoportuna', '#4a78b8'], ['singular', 'Singular', '#9355c8']];
export const HUMANA = ['humana', 'Conflito humano', '#a8a35f'], SEM_TIPO = ['humana', 'Sem mutação'];
export const CORES = { evolutiva: ['#c4402f', '#1a0d09', '#f3b27a'], adaptativa: ['#1f9aa0', '#08161a', '#f0c39a'], inoportuna: ['#4a78b8', '#0a1120', '#cfe3f5'], singular: ['#9355c8', '#150c1f', '#f4c6e6'], humana: ['#a8a35f', '#15140c', '#f2e6c4'] };

// ------------------------------------------------------------ testes: Instinto com Aptidão, em Sucessos
export const APTIDAO = { Biologia: 'bio', Erudição: 'eru', Engenharia: 'eng', Geografia: 'geo', Medicina: 'med', Segurança: 'seg', Armas: 'arm', Atletismo: 'atl', Expressão: 'exp', Furtividade: 'fur', Manufaturas: 'man', Sobrevivência: 'sob' };
export const aptidaoDe = (teste) => APTIDAO[String(teste).split(' com ')[1]] || 'sob';
// "Vontade DT 20" no Ordem e no d2Trinities, "Percepção com Biologia (2 Sucessos)" aqui
export const textoTeste = (t, sis) => (sis === 'assim' ? `${t.n} (${t.dt} ${t.dt > 1 ? 'Sucessos' : 'Sucesso'})` : `${t.n} DT ${t.dt}`);
export const TESTES_A = {
  chegada: ['Percepção com Sobrevivência', 'Sagacidade com Geografia'], testemunha: ['Influência com Expressão', 'Percepção com Medicina'], investigacao: ['Sagacidade com Biologia', 'Percepção com Segurança'],
  perseguicao: ['Reação com Atletismo', 'Reação com Furtividade'], revelacao: ['Sagacidade com Erudição', 'Resolução com Segurança'], confronto: ['Resolução com Sobrevivência', 'Reação com Armas'],
};
// "CCB" vira "2 Pressões e 1 Adaptação"
export const custo = (c) => [['A', 'Sucesso', 'Sucessos'], ['B', 'Adaptação', 'Adaptações'], ['C', 'Pressão', 'Pressões']].map(([k, um, n]) => [String(c).split(k).length - 1, um, n]).filter((x) => x[0]).map(([q, um, n]) => `${q} ${q > 1 ? n : um}`).join(' e ');
const maisPor = ([b, i]) => `${b}${i ? ` + ${i} por pessoa` : ''}`;

export const SOBRE_A = {
  evolutiva: 'O corpo que muda para vencer: músculo, faro, garras, sentidos a mais. Aparece em vermelho vivo, em bichos fortes e em gente que virou outra coisa sem perder quem é.',
  adaptativa: 'A mudança que resolve de um jeito estranho: guelras, casca, membros trocados. Aparece em azul e verde-água, como coral e galho crescendo onde não havia.',
  inoportuna: 'A mudança que atrapalha e dói: crosta mineral, cristal na pele, parte do corpo que não obedece. Aparece em azul frio e em tudo que endurece.',
  singular: 'O que só existe naquele lugar: a mata, o rio ou a serra que criaram uma forma própria de vida. Aparece em roxo e rosa, em flores enormes e luz no mato.',
  humana: 'Um problema de gente: comida, água, posse, medo do vizinho. A mutação existe em volta, mas quem aperta o gatilho é uma pessoa.',
};
export const CLIMA_A = {
  evolutiva: ['Há marcas de garra na altura do peito, e elas são de hoje.', 'Raízes vermelhas atravessam o asfalto e pulsam devagar.', 'Os pássaros voam todos na mesma direção, para longe daqui.', 'O cheiro é de bicho grande e de terra revirada.'],
  adaptativa: ['Galhos azuis como coral saem da parede e se dobram para a luz.', 'Um peixe atravessa a poça e sobe pela calçada sem pressa.', 'O musgo guarda a forma de uma mão com dedos a mais.', 'Tudo que deveria estar morto aqui achou outro jeito de viver.'],
  inoportuna: ['Uma crosta azulada cobre metade das coisas e range quando o vento passa.', 'O chão estala como vidro fino.', 'Um cão de costas de pedra segue o grupo com os olhos e não consegue levantar.', 'O ar tem gosto de moeda.'],
  singular: ['Flores do tamanho de gente se viram quando alguém fala.', 'O pólen brilha no ar e gruda na roupa.', 'O mato zumbe numa nota só e para quando o grupo para.', 'Tudo aqui parece ter crescido em volta de uma única ideia.'],
  humana: ['Alguém observa do alto e não se dá ao trabalho de esconder.', 'As pegadas são de bota, muitas, e carregavam peso.', 'Há uma panela no fogo e nenhuma pessoa por perto.', 'Um sino feito de latas avisa que o grupo chegou.'],
};
// o que alguém escreveria num bilhete sem saber o nome da coisa
export const RASTRO_A = { evolutiva: ['as marcas de garra na porta', 'o bicho que aprendeu a abrir o trinco'], adaptativa: ['o galho azul dentro de casa', 'a coceira que virou escama'], inoportuna: ['a pedra que cresce na pele', 'o estalo no chão à noite'], singular: ['a flor que segue a gente', 'a luz roxa no fundo do mato'], humana: ['a fumaça do outro lado do rio', 'os sacos que somem do depósito'] };
export const ELEM_RX_A = {
  evolutiva: /evolutiv|garra|presa|predador|fera|matilha|lobo|onca|cac[ao]|sangue|ataque|devora|gigant/, adaptativa: /adaptativ|peixe|guelra|escama|coral|agua|rio\b|mangue|alag|enchente|casca|galhada|chifre/,
  inoportuna: /inoportun|cristal|mineral|pedra|crosta|doen|febre|peste|praga|contamin|carnic|dor\b|ferid/, singular: /singular|flor|polen|jardim|estufa|cogumelo|fungo|semente|santuario|luz|canto/,
  humana: /milicia|bando|saque|roub|pedagio|refem|traic|traid|guerra|vizinh|conselho|racao|estoque|fanatic|seita|culto|escrav|deserto[r]|politic/,
};
export const NOMES_A = { evolutiva: ['Rasga-Lona', 'Cabeça-d’Água', 'Vermelhão', 'Presa-Longa'], adaptativa: ['Coralina', 'Trepa-Ferro', 'Guelra-Seca', 'Meia-Casca'], inoportuna: ['Quebradiço', 'Costa-de-Pedra', 'Vidraça', 'Manco Azul'], singular: ['Lume', 'Mãe-do-Pólen', 'Raiz-que-Canta', 'Flor-de-Boca'], humana: ['Bando', 'Escolta', 'Comboio', 'Irmandade'] };
export const DONDE_A = ['do Viaduto', 'da Várzea', 'de Três Olhos', 'da Linha Velha', 'do Telhado', 'que não Dorme', 'da Beira', 'do Quilômetro Nove'];
export const TRACOS_A = {
  evolutiva: ['músculos fortes sob o couro avermelhado', 'uma crina de espinhos vermelhos', 'garras compridas e gastas', 'orelhas enormes que giram sozinhas', 'cicatrizes de brigas antigas'],
  adaptativa: ['galhos de coral azul nas costas', 'escamas verde-água nos flancos', 'uma galhada torta com folhas novas', 'guelras abertas no pescoço', 'penas azuis onde deveria haver pelo'],
  inoportuna: ['crostas de cristal azulado na pele', 'uma pata presa em pedra', 'rachaduras azuis acesas no corpo', 'placas minerais tortas nas costas'],
  singular: ['flores roxas crescendo no dorso', 'musgo no lugar do pelo', 'antenas finas que brilham na ponta', 'pólen dourado caindo a cada passo'],
  humana: ['jaquetas remendadas com lona', 'máscaras feitas de placa de trânsito', 'faixas da mesma cor no braço', 'armas montadas com sucata'],
};
// corpo, como se move e o que faz: três partes que montam a descrição de uma criatura
export const BICHO_A = {
  evolutiva: [['Onça enorme de quatro patas no chão, de couro vermelho-escuro sem manchas, com dois pares de olhos e uma crina de espinhos', 'Lobo-guará do tamanho de um cavalo, de pernas muito compridas, pelo ruivo e mandíbula larga demais', 'Cavalo de seis patas, musculoso, de pelo castanho e dentes de carnívoro', 'Gavião gigante de asas abertas, com penas marrons e vermelhas e quatro garras em cada pata'], ['avança em silêncio e só ruge depois', 'corre em linha reta e derruba o que estiver na frente', 'salta de telhado em telhado'], ['escolhe o mais forte do grupo para medir forças', 'protege um ninho que ninguém viu ainda', 'aprende com cada armadilha e não cai na mesma duas vezes']],
  adaptativa: [['Jacaré comprido de quatro patas no chão, com corais azuis nas costas e uma galhada pequena na cabeça', 'Garça muito alta, de pernas finas como cano, bico serrilhado e plumas azul-cobalto', 'Capivara do tamanho de um carro, de casca de árvore no dorso e guelras abertas no pescoço', 'Macaco de quatro braços, de pelo verde-água e cauda que termina em mão'], ['nada na lama como se fosse água', 'escala o concreto com ventosas nos dedos', 'fica imóvel e parece parte da parede'], ['imita vozes para atrair companhia', 'troca o que rouba por outra coisa, sempre pior', 'só ataca quem bloqueia o caminho da água']],
  inoportuna: [['Porco-do-mato de quatro patas no chão, coberto por crostas de pedra azulada, com um cristal furando o ombro', 'Pessoa que perdeu a si mesma, de pele rachada com veias azuis acesas e metade do rosto coberta por mineral', 'Cachorro magro de três cabeças que não se entendem, com placas de cristal nas costas', 'Tatu do tamanho de um carro, com a carapaça rachada e luz azul saindo das frestas'], ['arrasta uma parte do corpo e faz faíscas no chão', 'anda em círculos e investe de repente', 'treme, para e avança outra vez'], ['ataca por dor, não por fome', 'quebra pedaços de si mesmo que continuam cortando', 'segue o calor de quem está por perto']],
  singular: [['Cervo altíssimo, de pernas finas, com uma galhada em flor maior que o corpo e musgo no peito', 'Mariposa gigante de asas abertas, com desenhos de olhos roxos nas asas e pólen dourado no corpo', 'Serpente muito comprida feita de cipós trançados, com uma flor roxa aberta no lugar da cabeça', 'Tamanduá enorme de quatro patas no chão, com um jardim inteiro crescendo nas costas'], ['caminha devagar, e o mato abre passagem', 'aparece só ao entardecer', 'dança em volta do que a deixa curiosa'], ['faz brotar plantas onde pisa', 'adormece quem respira perto demais', 'guarda o lugar e conhece cada pessoa que entrou']],
  humana: [['Grupo de cinco saqueadores de roupas remendadas, com óculos de proteção e lanças de vergalhão', 'Capataz alto de casaco comprido de lona, com um rifle velho e dois cães', 'Pregadora de manto branco sujo de barro, com um colar de placas de carro', 'Mercenária de armadura feita de pneu, com um machado de guerra nas costas'], ['fecha as saídas antes de falar', 'conversa sorrindo e nunca solta a arma', 'manda os outros na frente'], ['cobra pela passagem o que não dá para pagar', 'quer levar alguém, não alguma coisa', 'obedece a uma pessoa que não está ali']],
};
// a ativação que só faz sentido naquele tipo: { custo, nome, efeito }
export const PODER_A = {
  evolutiva: ['BB', 'Medir Forças', 'Escolhe quem mais causou estrago. Até o próximo turno, essa pessoa precisa de um Sucesso a mais para atingir a criatura.'],
  adaptativa: ['BBB', 'Outro Jeito', 'Muda de tática: um objetivo à escolha do Assimilador custa 2 Sucessos a mais até o fim do próximo turno.'],
  inoportuna: ['BC', 'Crosta', 'Endurece: o próximo golpe contra ela perde 2 Sucessos, e quem encostar nela sofre 1d10 de dano.'],
  singular: ['BBB', 'O Lugar Responde', 'O mato em volta entra na briga: some 1d6 aos dados do conflito até o fim da cena.'],
  humana: ['BB', 'Reféns de Ocasião', 'Alguém fraco fica na linha de tiro: o próximo ataque contra a ameaça precisa também de uma Adaptação.'],
};
// o que a descrição diz -> ativação. {d} é o dano da criatura em d10
export const HAB_A = [
  [/teto|parede|telhado|escala|salta|voa|asa/, 'BB', 'Fora de Alcance', 'Sobe para onde ninguém chega. Até o próximo turno, só quem usar uma arma à distância ou uma Adaptação consegue atingi-la.'],
  [/voz|imita|canta|fala|sorri/, 'BBB', 'Voz Conhecida', 'Uma pessoa segue a voz e perde a próxima ação, a menos que gaste 1 de Determinação.'],
  [/boca|bico|morde|mord|dente|mandibul|devor/, 'CCCC', 'Não Larga', 'Morde e segura: {d} de dano agora e metade disso no fim de cada turno, até alguém investir 2 Sucessos para soltar.'],
  [/garra|braco|cauda|cipo|raiz/, 'CCC', 'Puxão', 'Arrasta uma pessoa para longe do grupo e causa 1d10 de dano.'],
  [/agua|lama|nada|rio|guelra/, 'BCC', 'Puxado para o Fundo', 'Derruba alguém na água. A pessoa gasta a próxima ação para respirar ou sofre 2d10 de dano.'],
  [/polen|flor|esporo|adormec|cogumelo/, 'CCC', 'Nuvem de Pólen', 'Todos por perto testam Resolução com Biologia. Quem falhar age com um dado a menos até o fim da cena.'],
  [/pedra|cristal|mineral|faisca/, 'CCC', 'Estilhaços', 'Pedaços voam: 1d10 de dano em todos por perto.'],
  [/grupo|bando|matilha|manada|enxame|cinco|caes/, 'CC', 'Cercar', 'A Fuga custa 2 Sucessos a mais até o fim do próximo turno.'],
  [/rifle|arma|lanca|tiro|machado|pistola/, 'CCCC', 'Tiro Certeiro', '{d} de dano em um alvo que esteja sem cobertura. Gasta munição.'],
  [/corre|avanca|investe|derruba|enorme|gigant/, 'CCC', 'Atropelar', 'Passa por cima: {d} de dano em um alvo, e quem estiver do lado cai.'],
];
const ATQ_A = [[/boca|bico|morde|mandibul|dente|presa/, 'Mordida'], [/garra/, 'Garras'], [/chifre|galhada|espinho/, 'Chifrada'], [/lanca|machado|faca|lamin/, 'Lâmina'], [/rifle|pistola|tiro/, 'Tiro'], [/cauda|cipo|raiz/, 'Chicotada'], [/pedra|cristal/, 'Pancada de Pedra']];
export const FORCAS_A = ['Fraca', 'Média', 'Forte', 'Muito forte', 'Chefe'];
// dados do conflito (d6, d10, d12), custo para neutralizar e para fugir [base, por pessoa], Saúde do token e d10 de dano
const MEDIDA_A = [[[2, 1, 0], [4, 1], [2, 1], 6, 1], [[3, 0, 1], [6, 2], [2, 2], 12, 2], [[2, 2, 1], [9, 2], [3, 2], 20, 2], [[2, 2, 2], [12, 3], [5, 3], 32, 3], [[2, 2, 4], [15, 4], [8, 4], 48, 4]];
// p: { n, x, el, forca 0 a 4, tam, tipo, fraco }; t: a descrição já sem acento; r: sorteio
export function fichaA(p, t, r) {
  const k = Math.min(4, Math.max(0, p.forca ?? 1)), [d, ob, fuga, pv, dano] = MEDIDA_A[k], nome = ATQ_A.find(([q]) => q.test(t))?.[1] || (p.tipo === 'Pessoa' ? 'Golpe' : 'Investida'), rola = (n) => `${n}d10`;
  const acha = HAB_A.filter(([q]) => q.test(t)).slice(0, k > 2 ? 3 : k > 0 ? 2 : 1).map(([, c, n, x]) => ({ c, n, x: x.replace(/\{d\}/g, rola(dano + 1)) })), [pc, pn, px] = PODER_A[p.el] || PODER_A.evolutiva;
  const abre = r.um([{ c: 'AAA', n: 'Brecha', x: 'Ela se distrai: tire 1d6 dos dados do conflito.' }, { c: 'AAA', n: 'Cansaço', x: 'Ela perde o fôlego: a Fuga custa 2 Sucessos a menos.' }, { c: 'AAAA', n: 'Hesitação', x: 'Ela recua um passo: cancele a próxima ativação com Pressão.' }]);
  return { d: [...d], at: [{ c: 'CC', n: nome, x: `${rola(dano)} de dano em um alvo.` }, ...acha, { c: pc, n: pn, x: px }, abre], neutralizar: [...ob], fuga: [...fuga], pv, vul: p.fraco || r.um(p.tipo === 'Pessoa' ? ['a fome: um bom acordo de comida divide o grupo', 'a pessoa que manda, e que ninguém respeita de verdade', 'pouca munição', 'o medo da mata depois do anoitecer'] : ['fogo e barulho', 'luz forte nos olhos', 'comida deixada como isca', 'um lugar apertado, onde não consegue virar', 'o filhote, que ela não abandona']) };
}
export const linhasFichaA = (f) => [['Dados', ['d6', 'd10', 'd12'].map((n, i) => (f.d[i] ? `${f.d[i]}${n}` : '')).filter(Boolean).join(', ')], ['Neutralizar', `${maisPor(f.neutralizar)} Sucessos`], ['Fuga', `${maisPor(f.fuga)} Sucessos`]];
// a ameaça como conflito pronto, no formato da mesa do RPGzitos
export const conflitoDe = (m, a) => {
  const f = a.ficha, cul = m.pessoas.find((p) => p.papel === 'cul')?.n;
  return { n: a.n.slice(0, 80), x: `${a.x} ${m.regra}`.slice(0, 600), d: f.d, cond: [], at: f.at, ob: [{ p: 1, n: a.tipo === 'Pessoa' ? 'Render ou vencer' : 'Neutralizar', b: f.neutralizar[0], i: f.neutralizar[1], x: f.vul ? `Fica 3 mais barato para quem usar ${f.vul}.` : '' }, { p: 1, n: 'Fuga', b: f.fuga[0], i: f.fuga[1], x: '' }, ...(cul ? [{ p: 0, n: `Convencer ${cul} a parar`.slice(0, 80), b: 4, i: 1, x: 'Vale o dobro com uma das provas da missão na mão.' }] : [])], am: [] };
};

// ------------------------------------------------------------ catálogo: [nome, tipo de mutação, força, tamanho, como é, fraqueza]
const C = (n, el, forca, tam, x, fraco, tipo = 'Criatura') => ({ n, el, forca, tam, x, fraco, tipo });
export const CATALOGO = [
  C('Guará-Rei', 'evolutiva', 3, 'Enorme', 'Lobo-guará do tamanho de um caminhão, de pernas muito compridas, pelo ruivo e crina de espinhos vermelhos. Corre pelos viadutos e lidera os cães da cidade', 'o território: fora dos viadutos ele não persegue'),
  C('Matilha do Asfalto', 'evolutiva', 1, 'Médio', 'Matilha de cães magros de couro avermelhado, com espinhos na coluna, seis patas e mandíbula aberta até o pescoço. Cercam em silêncio e atacam quem fica para trás', 'comida jogada longe, que divide a matilha'),
  C('Onça-Brasa', 'evolutiva', 4, 'Enorme', 'Onça gigante de couro vermelho-escuro, com dois pares de olhos amarelos, crina de espinhos, uma placa de osso na testa e duas caudas. Salta de telhado em telhado', 'chuva forte, que apaga o faro dela'),
  C('Gavião de Quatro Garras', 'evolutiva', 2, 'Grande', 'Gavião maior que uma pessoa, com quatro asas marrons e vermelhas abertas, dois pares de olhos e chifres curvos na cabeça. Voa contra o sol e leva o que consegue erguer', 'lugares cobertos, onde ele não abre as asas'),
  C('Ratazana de Porão', 'evolutiva', 0, 'Pequeno', 'Ratazana do tamanho de um cachorro, de couro vermelho sem pelo, com quatro olhos, dentes compridos para fora e espinhos nas costas. Vem em grupo e rói corda, porta e bota', 'luz forte'),
  C('Jacaré-Coral', 'adaptativa', 3, 'Enorme', 'Jacaré muito comprido de seis patas, com corais azuis crescendo nas costas, guelras abertas no pescoço e uma galhada na cabeça. Nada na lama e parece parte do fundo', 'terra seca, onde fica lento'),
  C('Garça Chamadeira', 'adaptativa', 2, 'Grande', 'Garça altíssima de plumas azul-cobalto, com quatro pernas finas, bico serrilhado e tentáculos azuis no lugar da cauda. Imita a voz de quem ouviu e chama as pessoas para a água', 'a própria voz gravada ou imitada'),
  C('Macaco Ferragista', 'adaptativa', 0, 'Pequeno', 'Macaco de quatro braços e pelo verde-água, com uma cauda que termina em mão. Escala qualquer parede e rouba ferramentas', 'uma troca justa, que ele sempre aceita'),
  C('Capivara de Casca', 'adaptativa', 1, 'Grande', 'Capivara do tamanho de um carro, com casca de caranguejo no dorso, guelras azuis no pescoço e pés de pato. É mansa até alguém fechar o caminho da água', 'passagem livre até o rio'),
  C('Quebrados', 'inoportuna', 1, 'Médio', 'Bando de pessoas que perderam a si mesmas, de pele rachada com veias azuis acesas e crostas de mineral. Andam em círculos e avançam no calor', 'o frio, que endurece as juntas deles'),
  C('Javali de Pedra', 'inoportuna', 2, 'Grande', 'Javali de corpo torto coberto por crostas de pedra azulada, com um cristal enorme furando o ombro, presas de mineral e uma pata inteira de pedra. Investe de cabeça baixa e solta faíscas no chão', 'o cristal do ombro'),
  C('Tatu-Trovão', 'inoportuna', 3, 'Enorme', 'Tatu do tamanho de um carro, com a carapaça de mineral rachada e luz azul nas frestas. Rola pelas ruas e derruba parede', 'a barriga, quando ele se abre para respirar'),
  C('Cão de Três Vontades', 'inoportuna', 0, 'Médio', 'Cachorro magro de três cabeças que não se entendem, com placas de cristal nas costas. Morde por dor, não por fome', 'fazer as cabeças discordarem'),
  C('Cervo do Ipê', 'singular', 4, 'Enorme', 'Cervo altíssimo de pernas feitas de raiz, com uma galhada em flor maior que o corpo, casca de árvore no peito e três olhos roxos. Faz raiz brotar onde pisa e conhece quem entrou na mata', 'respeito: devolver o que foi tirado da mata'),
  C('Mariposa das Quatro Horas', 'singular', 2, 'Grande', 'Mariposa gigante de asas abertas com desenhos de olhos roxos, soltando pólen dourado. Aparece ao entardecer e adormece quem respira perto', 'fumaça'),
  C('Cobra-Cipó', 'singular', 3, 'Enorme', 'Serpente muito comprida feita de cipós trançados, com uma flor roxa aberta no lugar da cabeça. Se confunde com o mato e aperta devagar', 'a raiz por onde ela bebe água'),
  C('Tamanduá-Jardim', 'singular', 1, 'Enorme', 'Tamanduá enorme e calmo, de pele de casca de árvore, com um jardim inteiro crescendo nas costas e uma cauda de samambaias. Só usa as garras se alguém arrancar uma flor', 'silêncio e passos lentos'),
  C('Vaga-Lumes de Boca', 'singular', 0, 'Minúsculo', 'Enxame de insetos de luz roxa que voa junto e forma rostos no ar. Canta com vozes finas e segue o fogo', 'escuro completo'),
  C('Milícia do Pedágio', 'humana', 2, 'Médio', 'Grupo de homens e mulheres com armadura feita de pneu e máscaras de placa de trânsito, armados com rifles velhos. Fecham a estrada e cobram de quem passa', 'o chefe, que paga mal e todos sabem', 'Pessoa'),
  C('Saqueadores da Linha Velha', 'humana', 0, 'Médio', 'Bando de jovens de roupas remendadas e óculos de proteção, com lanças de vergalhão. Andam pelos trilhos e levam o que dá para correr carregando', 'fome: aceitam negociar por comida', 'Pessoa'),
  C('Filhos da Semente', 'humana', 1, 'Médio', 'Grupo de fé de mantos claros sujos de barro e colares de sementes, com facas de osso. Sorriem muito e oferecem gente para a mata', 'a dúvida de quem entrou há pouco', 'Pessoa'),
  C('Caçadores de Mutados', 'humana', 3, 'Médio', 'Tropa treinada de casacos de lona escura, com rifles, redes e dois cães. Caça quem tem mutação e vende para quem pagar', 'os próprios cães, que já começaram a mudar', 'Pessoa'),
  C('O Condomínio', 'humana', 4, 'Médio', 'Guarda particular de um refúgio rico, com escudos de tropa antiga, uniforme limpo e armas do mundo de antes. Avança em linha e não conversa', 'a energia do muro, que depende de um só gerador', 'Pessoa'),
];

// ------------------------------------------------------------ lugares
const c = (n, arte, d, som) => ({ n, arte, d, som });
export const LUGARES_A = [
  {
    id: 'refugio', sis: 'assim', mapa: 'externo', padrao: ['refúgio murado', 'm'],
    pal: { refugio: 'm', comunidade: 'f', vila: 'f', vilarejo: 'm', povoado: 'm', aldeia: 'f', condominio: 'm', acampamento: 'm', muralha: 'f', mercado: 'm', feira: 'f' },
    nomes: ['Novo Horizonte', 'Boa Sombra', 'da Caixa-d’Água', 'Três Portões'],
    comodos: [
      c('Portão de lata', 'fachada', 'O portão é feito de portas de geladeira. Alguém pergunta o nome de vocês lá de cima, e outra pessoa anota.', ['metal', 'vento']),
      c('Pátio da feira', 'fachada', 'As barracas trocam remédio por parafuso. A conversa baixa quando o grupo passa.', ['multidao', 'fogo']),
      c('Casa do conselho', 'sala', 'A mesa de reunião é uma porta deitada. Há seis cadeiras e cinco copos.', ['papel', 'passos']),
      c('Depósito de comida', 'sala', 'As prateleiras têm marcas de giz para cada família. Uma das marcas foi apagada com o dedo molhado.', ['porta', 'passos']),
      c('Horta no telhado', 'floresta', 'Os canteiros foram feitos em banheiras. No canto, uma muda azul cresceu mais que as outras desde ontem.', ['vento', 'grilos']),
      c('Túnel de fuga', 'caverna', 'O túnel é escorado com placas de rua. No fim dele, a terra foi mexida pelo lado de fora.', ['goteira', 'batimento']),
    ],
    gente: ['conselheira do refúgio', 'vigia do portão', 'parteira', 'cozinheiro da comunidade', 'almoxarife', 'professora do refúgio'],
  },
  {
    id: 'cidade', sis: 'assim', mapa: 'externo', padrao: ['centro da cidade tomado pela mata', 'm'],
    pal: { cidade: 'f', centro: 'm', avenida: 'f', rua: 'f', predio: 'm', edificio: 'm', arranha: 'm', bairro: 'm', praca: 'f', metropole: 'f' },
    nomes: ['da Avenida Verde', 'Sete Torres', 'do Viaduto Partido', 'da Praça Funda'],
    comodos: [
      c('Avenida das raízes', 'fachada', 'As raízes levantaram o asfalto em ondas. Um ônibus ficou pendurado entre dois galhos, com cortinas novas nas janelas.', ['vento', 'passos']),
      c('Saguão do prédio', 'corredor', 'A portaria virou um lago raso. O interfone chama de um andar que caiu.', ['agua', 'eletricidade']),
      c('Escritório no décimo andar', 'sala', 'As mesas estão cobertas de ninhos. Um deles foi feito só com crachás.', ['vento', 'papel']),
      c('Garagem subterrânea', 'caverna', 'Os carros foram arrumados em círculo, com os faróis para dentro. No meio, a terra está fofa.', ['goteira', 'metal']),
      c('Ponte entre os prédios', 'fachada', 'A ponte é de escadas amarradas. Quem passou por último tirou uma das cordas.', ['vento', 'metal']),
      c('Praça afundada', 'floresta', 'A praça desceu dez metros e virou um jardim. As árvores nasceram já grandes.', ['grilos', 'agua']),
    ],
    gente: ['catadora de sucata', 'escalador', 'cartógrafa', 'menino mensageiro', 'relojoeiro', 'guia de travessia'],
  },
  {
    id: 'metro', sis: 'assim', mapa: 'interno', padrao: ['estação de metrô habitada', 'f'],
    pal: { metro: 'm', estacao: 'f', tunel: 'm', trem: 'm', vagao: 'm', trilho: 'm', ferrovia: 'f', subsolo: 'm', bunker: 'm' },
    nomes: ['Linha Azul', 'Consolo', 'Terminal Norte', 'Santa Luz'],
    comodos: [
      c('Escadaria', 'corredor', 'As escadas rolantes viraram canteiro. A luz lá embaixo está acesa, e a cidade não tem luz há décadas.', ['eletricidade', 'passos']),
      c('Plataforma', 'nave', 'Famílias moram atrás das cortinas. O relógio da estação ainda anuncia um trem.', ['multidao', 'relogio']),
      c('Vagão das flores', 'corredor', 'O vagão está cheio de terra e de flores que se fecham quando alguém entra. Há um colchão no último banco.', ['metal', 'grilos']),
      c('Sala de controle', 'sala', 'Um painel mostra pontos se movendo nos trilhos. Os trens pararam há muito tempo.', ['radio', 'eletricidade']),
      c('Túnel alagado', 'mar', 'A água bate na cintura e é morna. Algo passa rente às pernas e não volta.', ['agua', 'goteira']),
      c('Oficina', 'caverna', 'Peças de trem viraram arado, panela e lança. Uma das bancadas foi virada de propósito.', ['metal', 'fogo']),
    ],
    gente: ['maquinista sem trem', 'eletricista', 'vendedora de água', 'pregador da plataforma', 'costureira', 'mecânico'],
  },
  {
    id: 'hospital-a', sis: 'assim', mapa: 'interno', padrao: ['hospital sem o último andar', 'm'],
    pal: { hospital: 'm', clinica: 'f', enfermaria: 'f', laboratorio: 'm', instituto: 'm', faculdade: 'f', universidade: 'f', escola: 'f' },
    nomes: ['das Clínicas Velhas', 'São Camilo', 'da Mata', 'do Povo'],
    comodos: [
      c('Entrada de emergência', 'fachada', 'A porta automática abre pela metade e tenta fechar, sem parar. Alguém pintou setas novas no chão.', ['eletricidade', 'vento']),
      c('Ala dos leitos', 'corredor', 'Cada cama virou um canteiro de ervas, com nome e data. Três foram arrancadas pela raiz.', ['passos', 'goteira']),
      c('Farmácia', 'sala', 'As prateleiras estão quase vazias. O que sobrou foi arrumado por alguém com muita paciência.', ['papel', 'porta']),
      c('Sala de cirurgia', 'sala', 'O chão foi lavado hoje. Na bandeja há uma lasca azul do tamanho de um dedo.', ['metal', 'batimento']),
      c('Necrotério', 'caverna', 'As gavetas estão geladas sem energia nenhuma. Uma raiz fina entra em todas elas.', ['goteira', 'metal']),
      c('Terraço aberto', 'floresta', 'O último andar caiu e virou clareira. As árvores crescem em volta de uma maca.', ['vento', 'corvo']),
    ],
    gente: ['médica sem diploma', 'enfermeiro', 'pesquisadora', 'paciente que não vai embora', 'boticário', 'aprendiz de cirurgia'],
  },
  {
    id: 'mata', sis: 'assim', mapa: 'externo', padrao: ['mata que cresceu em um ano', 'f'],
    pal: { 'mata(?! (?:gente|pessoas?|quem|todos|tod[oa]|os?|as?|um|uma|cada|e)(?: |$))': 'f', floresta: 'f', selva: 'f', bosque: 'm', trilha: 'f', serra: 'f', cerrado: 'm', caatinga: 'f', sertao: 'm', montanha: 'f', morro: 'm', caverna: 'f', gruta: 'f', santuario: 'm' },
    nomes: ['do Ipê Velho', 'da Névoa', 'dos Antigos', 'da Onça'],
    comodos: [
      c('Beira da mata', 'floresta', 'A mata acaba numa linha reta, como se alguém tivesse traçado. Do lado de lá, o som é outro.', ['grilos', 'vento']),
      c('Clareira dos ossos', 'cemiterio', 'Os ossos estão limpos e separados por tamanho. Entre eles nasceram flores roxas.', ['corvo', 'vento']),
      c('Casa engolida', 'sala', 'A árvore cresceu por dentro da casa e levantou os móveis. A mesa está posta a três metros do chão.', ['passos', 'vento']),
      c('Rio de duas cores', 'mar', 'Metade da água é escura, metade é azul, e elas não se misturam. Os peixes atravessam a linha e mudam.', ['agua', 'grilos']),
      c('Gruta morna', 'caverna', 'As paredes da gruta são macias. Um ar quente sai de dentro em intervalos iguais.', ['batimento', 'goteira']),
      c('Ninho', 'floresta', 'O ninho foi feito com roupas, placas e cordas de escalada. Está vazio e ainda guarda calor.', ['vento', 'batimento']),
    ],
    gente: ['caçadora', 'erveira', 'eremita', 'batedor', 'criança perdida', 'guardiã da mata'],
  },
  {
    id: 'mangue', sis: 'assim', mapa: 'externo', padrao: ['mangue sobre a cidade alagada', 'm'],
    pal: { mangue: 'm', manguezal: 'm', praia: 'f', porto: 'm', cais: 'm', navio: 'm', barco: 'm', ilha: 'f', litoral: 'm', mar: 'm', rio: 'm', pantano: 'm', shopping: 'm', enchente: 'f' },
    nomes: ['da Maré Funda', 'do Farol Caído', 'dos Caranguejos', 'da Boca do Rio'],
    comodos: [
      c('Cais de portas', 'mar', 'O cais foi feito com portas de casas afundadas. Algumas ainda têm número.', ['mar', 'metal']),
      c('Shopping alagado', 'nave', 'A luz entra pelo teto de vidro e desce até a água. Os barcos passam entre as vitrines.', ['agua', 'multidao']),
      c('Raízes altas', 'floresta', 'As raízes formam corredores acima da lama. As marcas da maré estão mais altas que uma pessoa.', ['agua', 'grilos']),
      c('Palafita da parteira', 'sala', 'A casa balança com a maré. Há doze berços, e só um está ocupado.', ['agua', 'vento']),
      c('Navio encalhado', 'corredor', 'O navio virou de lado, e as pessoas andam pelas paredes. Corais azuis cresceram para dentro das cabines.', ['metal', 'goteira']),
      c('Garagem submersa', 'caverna', 'A água sobe e desce aqui dentro, mesmo com a maré parada.', ['goteira', 'batimento']),
    ],
    gente: ['pescadora', 'barqueiro', 'catador de caranguejo', 'mergulhadora', 'mercador de sal', 'faroleira'],
  },
  {
    id: 'represa', sis: 'assim', mapa: 'interno', padrao: ['represa antiga', 'f'],
    pal: { represa: 'f', barragem: 'f', usina: 'f', fabrica: 'f', galpao: 'm', silo: 'm', mina: 'f', pedreira: 'f', armazem: 'm', torre: 'f', antena: 'f' },
    nomes: ['Santa Rita', 'do Vale Fundo', 'Marechal', 'da Pedra Lisa'],
    comodos: [
      c('Topo da represa', 'fachada', 'De um lado, a água vai até onde a vista alcança. Do outro, dá para ver o telhado de cada casa.', ['agua', 'vento']),
      c('Casa de máquinas', 'corredor', 'Uma das turbinas ainda gira. Alguém coloca graxa nela toda semana.', ['metal', 'eletricidade']),
      c('Sala de comando', 'sala', 'Os botões têm rótulos escritos à mão. O último diz apenas: não.', ['eletricidade', 'papel']),
      c('Galeria da rachadura', 'caverna', 'A água corre por uma fenda que foi tapada com roupa, cera e reza.', ['goteira', 'batimento']),
      c('Alojamento', 'sala', 'As camas estão feitas e as botas sumiram. Na parede, um calendário risca os dias que faltam.', ['relogio', 'passos']),
      c('Vertedouro', 'mar', 'A água cai com tanto barulho que é preciso falar com as mãos. As pedras lá embaixo têm brilho azul.', ['agua', 'metal']),
    ],
    gente: ['engenheira da represa', 'operador de turbina', 'moradora do vale', 'vigia da comporta', 'soldadora', 'pescador do lago'],
  },
  {
    id: 'estufa', sis: 'assim', mapa: 'interno', padrao: ['estufa que respira', 'f'],
    pal: { estufa: 'f', jardim: 'm', horta: 'f', fazenda: 'f', sitio: 'm', plantacao: 'f', parque: 'm', museu: 'm', biblioteca: 'f', igreja: 'f', cemiterio: 'm', teatro: 'm', estadio: 'm' },
    nomes: ['do Jardim Botânico', 'das Irmãs', 'da Colheita', 'do Vidro Verde'],
    comodos: [
      c('Entrada de vidro', 'fachada', 'O vidro embaça e desembaça no mesmo ritmo. A maçaneta tem folhas.', ['vento', 'batimento']),
      c('Corredor de mudas', 'corredor', 'As mudas estão em potes, latas e capacetes. Todas se viram na direção do grupo.', ['agua', 'grilos']),
      c('Sala das sementes', 'sala', 'Há centenas de vidros com etiquetas. Os que faltam deixaram marcas redondas na poeira.', ['papel', 'relogio']),
      c('Salão das flores altas', 'nave', 'As flores passam do teto e saem pelo vidro quebrado. A luz que atravessa as pétalas é roxa.', ['grilos', 'vento']),
      c('Jardim dos nomes', 'cemiterio', 'Cada árvore tem um nome pendurado. A mais nova tem o nome de alguém vivo.', ['vento', 'sino']),
      c('Raiz central', 'caverna', 'Embaixo da estufa existe uma raiz do tamanho de um trem. Ela é quente e bate como peito.', ['batimento', 'goteira']),
    ],
    gente: ['botânica', 'jardineiro', 'colhedora', 'ex-soldado', 'bibliotecária das sementes', 'aprendiz de botânica'],
  },
  {
    id: 'estrada', sis: 'assim', mapa: 'externo', padrao: ['posto de gasolina engolido por raízes', 'm'],
    pal: { estrada: 'f', rodovia: 'f', posto: 'm', gasolina: 'f', ponte: 'f', viaduto: 'm', pedagio: 'm', comboio: 'm', caravana: 'f', parada: 'f', aeroporto: 'm', rodoviaria: 'f' },
    nomes: ['do Quilômetro Nove', 'Bandeira Azul', 'da Última Curva', 'Irmãos Rocha'],
    comodos: [
      c('Pista rachada', 'fachada', 'As raízes entraram por baixo da pista e saíram segurando carros. Um deles tem marcas de mão no vidro, por dentro.', ['vento', 'corvo']),
      c('Loja do posto', 'sala', 'As prateleiras foram trocadas por camas. O sino da porta ainda avisa quem entra.', ['porta', 'passos']),
      c('Barreira', 'fachada', 'A estrada foi fechada com catracas de ônibus. Há fogo aceso e ninguém à vista.', ['fogo', 'metal']),
      c('Ponte pela metade', 'mar', 'A ponte acaba no ar. Do outro lado, alguém estendeu um varal com roupas pequenas.', ['agua', 'vento']),
      c('Tanque vazio', 'caverna', 'O tanque de combustível virou abrigo. Nas paredes, contagens de dias em três letras diferentes.', ['goteira', 'metal']),
      c('Cemitério de caminhões', 'cemiterio', 'Os caminhões estão enfileirados, com flores no para-brisa. As placas foram arrancadas de todos.', ['vento', 'metal']),
    ],
    gente: ['caravaneira', 'mecânico de estrada', 'carteiro a cavalo', 'cobrador de pedágio', 'andarilha', 'vendedor de placas'],
  },
];
// numa missão só de gente, a história começa onde há gente
export const COMUNS_A = ['refugio', 'metro', 'estrada', 'represa', 'mangue', 'hospital-a', 'cidade'];
export const FEM_A = /^(conselheira|parteira|professora|catadora|cartógrafa|vendedora|costureira|médica|pesquisadora|caçadora|erveira|guardiã|pescadora|mergulhadora|faroleira|engenheira|moradora|soldadora|botânica|colhedora|bibliotecária|caravaneira|andarilha)/i, NEUTRO_A = /^(vigia|guia|paciente|aprendiz|almoxarife|eletricista|maquinista|eremita|criança)/i;

// ------------------------------------------------------------ o que está acontecendo
export const TEMAS_A = [
  {
    id: 'desaparecimento', rx: /desaparec|sumi|some|sequestr|perdid|raptad|refem/, tab: 'Gente que some',
    titulos: ['Um Prato a Menos', 'Ninguém Voltou da Mata', 'A Cama Ainda Quente'],
    crime: 'Pessoas somem {eL}, uma por noite, sem deixar a mochila para trás. {vit} foi {vit.o} últim{vit.o}.',
    verdade: '{cul} entrega gente para {V} e recebe em troca noites tranquilas. {vit} percebeu a conta e foi escolhid{vit.o} antes da hora.',
    prazo: 'A cada repouso do grupo, mais uma pessoa some.',
    pistas: ['Uma lista de nomes riscada a carvão, com uma cruz ao lado de cada um. O último nome é o de {vit}.', 'A mochila de {vit}, escondida sob o assoalho, pronta para uma viagem.', 'Uma corda cortada por dentro, com o nó que só {cul} sabe fazer.'],
  },
  {
    id: 'escassez', rx: /fome|comida|agua|remedio|racao|estoque|semente|colheita|inverno|seca/, tab: 'O que falta para todos',
    titulos: ['Metade para Cada Um', 'O Último Saco', 'Água de Quem?'],
    crime: 'O que sustenta todos {eL} está acabando mais depressa do que deveria. {vit} fazia as contas e parou de aparecer.',
    verdade: '{cul} desvia uma parte para manter {V} longe. Contou a {vit}, que não aceitou.',
    prazo: 'A comida acaba em três repousos. Depois do segundo, começam as brigas.',
    pistas: ['Um caderno de contas com a letra de {vit}. Falta sempre a mesma quantidade, no mesmo dia da semana.', 'Marcas de carrinho que saem do depósito e entram no mato.', 'Um saco vazio com o nó de {cul}, longe demais de casa.'],
  },
  {
    id: 'criatura', rx: /monstro|criatura|fera|besta|bicho|ataque|devora|cac[ao]|matou|morto por|matilha|ninho/, tab: 'Um bicho que não deveria estar aqui',
    titulos: ['Rastro Fresco', 'O Dono da Várzea', 'Longe do Ninho'],
    crime: 'Algo ataca {eL} e volta sempre ao mesmo ponto. {vit} foi ver de perto e voltou ferid{vit.o}, sem falar.',
    verdade: '{V} só chegou até aqui porque {cul} levou embora algo que era dela. Enquanto não for devolvido, os ataques continuam.',
    prazo: 'Cada noite traz um ataque, sempre um pouco mais perto de onde o grupo dorme.',
    pistas: ['Um mapa riscado com os lugares dos ataques. Juntos, eles apontam para a casa de {cul}.', 'Um pedaço de ninho entre as coisas de {vit}, embrulhado com cuidado.', 'Uma gaiola nova, grande demais para galinha, encomendada por {cul}.'],
  },
  {
    id: 'doenca', rx: /doen|febre|peste|praga|contamin|infec|cura|remedi|mutac|mutad|assimil/, tab: 'Uma mudança que se espalha',
    titulos: ['A Pele do Vizinho', 'Quarentena', 'Primeiro a Mão'],
    crime: 'As pessoas {eL} estão mudando depressa, e nem todas aguentam. {vit} foi {vit.o} primeir{vit.o}.',
    verdade: 'A mudança vem da água onde vive {V}. {cul} sabe a origem e escondeu, porque a própria família depende dela para viver.',
    prazo: 'A cada cena, mais uma pessoa começa a mudar. Pode ser alguém do grupo.',
    pistas: ['Um desenho feito por {vit} do próprio braço, um por dia. O último é quase uma árvore.', 'Uma garrafa de água escondida por {cul}, com a tampa lacrada em cera.', 'A lista de quem adoeceu, com um risco ao lado de todos que beberam do mesmo poço.'],
  },
  {
    id: 'cerco', rx: /guerra|cerco|invas|milicia|bando|saque|roub|pedagio|ataca|muro|portao|politic|crime|trai|assassin/, tab: 'Dois refúgios à beira da briga',
    titulos: ['Do Outro Lado do Muro', 'Trégua de Três Dias', 'Quem Abriu o Portão'],
    crime: 'Dois grupos se acusam pelo que houve {eL}. {vit} levava a proposta de paz e não chegou.',
    verdade: '{cul} quer a guerra e deixou {V} fazer o serviço. A proposta de paz ainda existe, escondida por {vit}.',
    prazo: 'A trégua acaba ao fim da penúltima cena.',
    pistas: ['A bandeira branca de {vit}, dobrada e limpa, jogada num poço.', 'Uma arma do outro grupo, deixada num lugar onde seria fácil achar.', 'Um acordo escrito com a letra de {cul}, com a data de antes do ataque.'],
  },
  {
    id: 'reliquia', rx: /objeto|artefato|reliquia|livro|radio|maquina|bomba|vacina|mapa|tesouro|cofre|antigo|laborator/, tab: 'Uma coisa do mundo de antes',
    titulos: ['Ainda Funciona', 'O que Eles Deixaram', 'Pilha para Uma Vez'],
    crime: 'Uma máquina do mundo antigo voltou a funcionar {eL}. {vit} foi {vit.o} últim{vit.o} a mexer nela.',
    verdade: 'O barulho da máquina atrai {V}. {cul} sabe disso e a mantém ligada, porque ela é a única voz que ainda conhece.',
    prazo: 'A máquina tem energia para mais três cenas. Quando apagar, o que ela atraiu continua ali.',
    pistas: ['Um manual com as páginas de segurança arrancadas e coladas na parede de {cul}.', 'Uma lista de peças pedidas por {vit}, todas para desligar, nenhuma para consertar.', 'Uma gravação antiga que repete um aviso. A última frase foi coberta por outra voz, a de {cul}.'],
  },
  {
    id: 'fe', rx: /culto|seita|fe\b|ritual|profeta|oferenda|sacrific|deus|santo|pregador|canto/, tab: 'Uma fé nascida depois do Colapso',
    titulos: ['A Mata Escolhe', 'Canto para a Semente', 'Oferenda de Domingo'],
    crime: 'Um grupo de fé se instalou {eL} e promete que ninguém mais vai sofrer. {vit} entrou e deixou de responder pelo próprio nome.',
    verdade: '{cul} descobriu que {V} fica calma depois de cada oferenda e chamou isso de milagre. Agora é a vez de {vit}.',
    prazo: 'A cerimônia acontece no próximo amanhecer.',
    pistas: ['Um colar de sementes com o nome de {vit} gravado em uma delas.', 'A letra de um canto, com a mesma frase riscada em todas as cópias: “e quem não quiser?”.', 'O horário das oferendas, anotado por {cul} semanas antes do primeiro milagre.'],
  },
  {
    id: 'travessia', rx: /viagem|travess|caravana|comboio|carta|escolta|estrada|caminho|entrega|busca|encontrar|irma[o]?\b|filh/, tab: 'Uma travessia que deu errado',
    titulos: ['Antes da Chuva', 'O Caminho de Volta', 'Carga Viva'],
    crime: 'Uma caravana parou {eL} e não seguiu viagem. {vit} era {vit.o} guia.',
    verdade: 'A carga era viva, e {cul} mentiu sobre isso. {V} veio atrás do que estava nas caixas.',
    prazo: 'A chuva chega em duas cenas e fecha a única saída.',
    pistas: ['O mapa de {vit}, com um desvio marcado em outra tinta.', 'Uma caixa quebrada de dentro para fora, com furos para respirar.', 'O recibo da carga, com a palavra “sementes” na letra de {cul}. As caixas pesavam demais para isso.'],
  },
];
export const PESSOAS_A = {
  f: ['Jaciara', 'Marlene', 'Iara', 'Nair', 'Tainá', 'Dandara', 'Rute', 'Luzia', 'Moema', 'Zuleide', 'Ayla', 'Cida', 'Rosa', 'Kaori', 'Benedita', 'Lua'],
  m: ['Tião', 'Ubiratan', 'Josué', 'Cauã', 'Nestor', 'Raoni', 'Damião', 'Vicente', 'Kenji', 'Abel', 'Zé Luís', 'Moacir', 'Bento', 'Ravi', 'Severino', 'Joca'],
  s: ['da Ponte', 'Ferro-Velho', 'Sete-Vidas', 'do Poço', 'Andrade', 'Nogueira', 'Sem-Muro', 'da Várzea', 'Tanaka', 'Pé-de-Ipê', 'Baptista', 'do Farol', 'Caldeira', 'Rocha', 'Meia-Noite', 'Quilombola'],
};
// a roupa diz o mundo, e quase toda pessoa carrega um sinal da mudança; é isto que vai para a arte
// a roupa vem primeiro (a peça de cima abre a frase: é ela que vai para o hexágono); as mutações entram depois, em mudancaDe
export const APARENCIA_A = [
  'uma jaqueta remendada com lona azul', 'um poncho de retalhos com óculos de proteção na testa', 'um colete de couro por cima de uma camisa de manga comprida', 'um casaco militar desbotado com lenço vermelho no pescoço',
  'um macacão de mecânico manchado com cinto de ferramentas', 'uma capa de chuva amarela cortada com botas de borracha', 'uma camisa larga de algodão com colar de placas de metal', 'uma armadura leve feita de pneu com calça remendada',
  'um vestido grosso por cima da calça com avental de bolsos', 'um casaco de pele de bicho com luvas sem dedos', 'uma jaqueta jeans coberta de remendos coloridos', 'uma túnica clara amarrada com corda', 'um colete refletivo de obra com máscara de pano no pescoço', 'um manto de lona verde preso com arame',
];
// o corpo mudado, que é o centro do jogo: [no rosto ou na cabeça, no resto do corpo]. Só o que se vê, sem a letra "e" solta, que o motor usa para separar
export const MUTACOES_A = {
  evolutiva: [
    ['orelhas compridas de lobo no alto da cabeça', 'olhos amarelos de felino com pelo ruivo descendo pelas bochechas', 'dois chifres curvos de carneiro saindo da testa', 'presas de javali saindo da boca', 'crina de espinhos vermelhos no lugar do cabelo'],
    ['um braço muito maior que o outro coberto de couro vermelho com garras', 'pernas de lobo dobradas para trás com patas no lugar dos pés', 'uma cauda comprida de onça', 'quatro braços fortes de pelo ruivo', 'os dois antebraços cobertos de pelo vermelho com garras pretas'],
  ],
  adaptativa: [
    ['guelras azuis abertas no pescoço com escamas nas bochechas', 'corais azuis crescendo na cabeça no lugar do cabelo', 'antenas compridas azul-cobalto na testa', 'penas azul-cobalto no lugar do cabelo', 'olhos grandes de sapo com pele verde-água no rosto'],
    ['um braço que virou tentáculo azul com ventosas', 'asas curtas de garça nas costas', 'as duas mãos com membranas de sapo em pele verde-água', 'uma carapaça de caranguejo cobrindo o ombro com uma pinça enorme no lugar da mão', 'uma cauda grossa de jacaré com corais azuis'],
  ],
  inoportuna: [
    ['metade do rosto coberta por cristal azul', 'cristais azuis crescendo na cabeça como uma coroa torta', 'um olho que virou pedra azul acesa', 'crosta de mineral cobrindo a mandíbula'],
    ['um braço inteiro de pedra azulada rachada com luz nas frestas', 'cristais grandes furando as costas pela roupa', 'uma perna que virou coluna de mineral cinza', 'o peito rachado com veias azuis acesas'],
  ],
  singular: [
    ['uma galhada grande florida na cabeça', 'flores roxas no lugar do cabelo', 'casca de árvore cobrindo metade do rosto', 'uma flor enorme aberta no lugar de um dos olhos', 'cabelo de cipó com folhas compridas'],
    ['um braço de madeira viva com galhos no lugar dos dedos', 'raízes grossas no lugar de uma das pernas', 'asas de mariposa roxas nas costas', 'um jardim de musgo com cogumelos crescendo nas costas', 'os dois braços cobertos de casca de árvore com brotos'],
  ],
};
// a pessoa já contou como o corpo mudou?
export const MUDOU = /muta[cçdn]|galhada|chifre|garra|guelra|crista[li]|cora[li]|escama|penas|pelo |ra[ií]z|flor|casca|tent[aá]cul|\basas?\b|cauda|musgo|cip[oó]|espinho|mineral|presas|antenas|carapa[cç]a|patas?\b|membrana|sapo|felino|pedra|rachad|orelhas|galhos|madeira viva/i;
// quem muda mais e quem muda menos: r é o sorteio da missão, el é a mutação dela (no conflito humano, qualquer uma)
export function mudancaDe(r, el, certo = false, usadas = new Set()) {
  const t = MUTACOES_A[MUTACOES_A[el] && (certo || r() < 0.7) ? el : r.um(Object.keys(MUTACOES_A))], n = r(), livres = (l) => l.filter((x) => !usadas.has(x));
  // acabaram as da mutação: vale a de outra, para ninguém sair igual
  const uma = (l) => { const k = t.indexOf(l), m = r.um(livres(l).length ? livres(l) : livres(Object.values(MUTACOES_A).flatMap((x) => x[k]))); usadas.add(m); return m; };
  return n < 0.55 ? `${uma(t[0])} e ${uma(t[1])}` : n < 0.78 ? uma(t[1]) : uma(t[0]);
}
export const PAPEIS_A = {
  vit: ['Deixou uma cópia do que descobriu com alguém que não sabe ler.', 'Já estava mudando e escondeu isso de todos.'], tes: ['Viu tudo e mentiu ao conselho, por medo de ser expuls{o}.', 'Reconheceu quem estava lá e trocou o silêncio por comida.'],
  sus: ['É inocente. Esconde uma mutação que o conselho não perdoaria.', 'Tentou impedir o que aconteceu e falhou. Não confia em mais ninguém.'], cul: ['Acredita que está mantendo todos vivos.', 'Já tentou parar uma vez. O preço foi alguém que amava.'], ali: ['Trabalha para outro refúgio e tem ordem de voltar com um relatório.', 'Perdeu alguém aqui e vai atrás de vingança, mesmo que estrague o plano.'],
};
export const GERACOES = ['Lembra do mundo antes do Colapso', 'Cresceu durante o Colapso', 'Nasceu depois do Colapso'];
export const GANCHOS_A = ['Um carteiro a cavalo que entrega uma carta sem remetente', 'Uma troca de remédios que depende de um favor', 'Um sinal de fumaça na cor combinada para emergência', 'Uma criança que chega sozinha ao portão', 'Um rádio que repete o nome do lugar', 'Um corpo na estrada com um mapa costurado na roupa', 'Um conselho que paga bem e responde pouco', 'O caminho mais curto antes da chuva'];
export const VIRADAS_A = ['A criatura protege alguém', 'Quem pediu ajuda mentiu', 'A mudança salva quem a aceita', 'O remédio é a causa', 'O inimigo quer a mesma coisa que o grupo', 'Alguém do refúgio já não é humano, e ajuda', 'A solução exige deixar algo para trás', 'O mundo antigo não caiu por acaso ali'];

// como cada tipo conduz a missão: mesmas partes de jeito.js. A perícia dos dois outros sistemas dá lugar ao teste daqui
const p = (n, x, teste, revela) => [n, x, teste, teste, revela];
export const JEITO_A = {
  evolutiva: {
    causa: ['{cul} acreditou que só os fortes sobreviveriam e ajudou {V} a crescer.', 'Alguém abateu o rival de {V}, e {cul} foi quem mandou. Sem ele, ela ficou sozinha no alto.'],
    viu: ['{tes} viu {vit} levantar uma porta de carro com uma mão e chorar em seguida.', '{tes} conta que o bicho esperou todos correrem e só então escolheu.'],
    pistas: [p('Marcas em degraus', 'Riscos de garra na parede, cada um mais alto que o anterior.', 'Percepção com Sobrevivência', 'a criatura cresceu tudo isso em poucas semanas'), p('Resto da caça', 'Só faltam as partes mais fortes: coração, coxas e ombros.', 'Sagacidade com Biologia', 'ela procura força, não comida, e vai atrás de quem parecer mais forte'), p('Armadilha vazia', 'Uma armadilha desarmada com cuidado, sem isca e sem ferrugem.', 'Percepção com Manufaturas', 'ela aprendeu como funciona, e {cul} ensinou')],
    regra: '{V} mede forças: vai sempre em quem causou mais dano na rodada anterior. Quem baixa a arma e recua deixa de ser alvo, e ela não persegue quem foge.',
    fim: ['Vencida, {V} abaixa a cabeça e vai embora. O território agora é do grupo, e outros bichos vão saber.', 'Se {V} vencer, ela toma o lugar. Quem quiser morar {eL} terá de aprender a viver com ela.'],
  },
  adaptativa: {
    causa: ['{cul} fechou a passagem da água, e tudo que dependia dela encontrou outro caminho.', '{cul} levou {V} para perto das pessoas porque precisava do que ela produz.'],
    viu: ['{tes} jura que {vit} ficou meia hora embaixo d’água e voltou calm{vit.o}.', '{tes} viu {V} abrir uma porta trancada, olhar em volta e fechar de novo.'],
    pistas: [p('Coral na parede', 'Um galho azul cresceu para dentro do quarto de {vit}, na direção da cama.', 'Sagacidade com Biologia', 'ele procura calor, e já esteve em todos os quartos ocupados'), p('Troca estranha', 'No lugar de cada ferramenta que sumiu, alguém deixou uma concha.', 'Percepção com Expressão', 'é um pagamento: ela acha que está comprando'), p('Passagem tampada', 'Pedras empilhadas num canal, com as marcas das mãos de {cul}.', 'Potência com Engenharia', 'reabrir a água leva uma cena e muda tudo o que vem depois')],
    regra: 'A força bruta funciona mal: contra {V}, cada ação precisa também de uma Adaptação para valer inteira. Repetir a mesma ideia duas vezes seguidas custa um Sucesso a mais.',
    fim: ['Com o caminho aberto, {V} segue viagem. O que ela deixou para trás ainda serve para muita coisa.', '{L} muda de forma. As pessoas ficam, mas já não respiram do mesmo jeito.'],
  },
  inoportuna: {
    causa: ['{cul} tentou curar alguém e só espalhou a crosta.', '{cul} escondeu o primeiro caso. Depois do quinto, já era tarde para contar.'],
    viu: ['{tes} ouviu {vit} estalar ao subir a escada, como quem pisa em vidro.', '{tes} diz que {vit} pedia desculpas enquanto atacava.'],
    pistas: [p('Lasca azul', 'Uma lasca de cristal com um fio de cabelo preso dentro.', 'Sagacidade com Medicina', 'a pessoa estava viva quando a crosta fechou, e pode estar ainda'), p('Unguento inútil', 'Potes de remédio caseiro, todos quase cheios e com a mesma receita.', 'Sagacidade com Biologia', 'um dos ingredientes alimenta a crosta'), p('Cama amarrada', 'Tiras de lençol presas na cama, com nós frouxos.', 'Percepção com Medicina', 'quem estava ali pediu para ser amarrado')],
    regra: '{V} sente dor o tempo todo. Aliviar essa dor conta como atacar: Medicina ou Biologia investem Sucessos em Neutralizar. Já o dano a deixa pior, e cada golpe forte soma uma Pressão ao conflito.',
    fim: ['A crosta para de crescer. Quem sobrou leva a marca e uma chance.', 'Se {V} se espalhar, a próxima chuva leva o mineral para o rio, e o rio passa por todos os refúgios.'],
  },
  singular: {
    causa: ['{cul} arrancou uma parte de {V} para vender como remédio, e o lugar inteiro sentiu.', '{V} acordou porque alguém morreu {eL} sem ser enterrado. {cul} sabe quem.'],
    viu: ['{tes} seguiu {vit} e viu o mato abrir caminho para {vit}, só para {vit}.', '{tes} perdeu dois dias {eL} e acha que foi uma tarde.'],
    pistas: [p('Flor com nome', 'Uma flor roxa que se abre só quando alguém diz o nome de {vit}.', 'Influência com Expressão', 'o lugar guarda a voz de quem passou, e dá para perguntar'), p('Toco recente', 'Um corte limpo numa raiz enorme, com seiva quente ainda correndo.', 'Percepção com Sobrevivência', 'o pedaço que falta está com {cul}, e continua vivo'), p('Trilha que muda', 'As marcas do grupo na trilha terminam antes de onde o grupo está.', 'Sagacidade com Geografia', 'o caminho responde a pedidos, não a mapas')],
    regra: '{V} é parte do lugar. Estragar o lugar a enfraquece e fecha a Fuga; cuidar dele a acalma. Devolver o que foi tirado encerra o conflito na hora.',
    fim: ['O lugar aceita o grupo. Da próxima vez, o caminho estará aberto.', '{L} se fecha. Quem ficou lá dentro vira parte da mata, sem dor e sem volta.'],
  },
  humana: {
    causa: ['{cul} fez um acordo com {V} para proteger os seus e agora não consegue sair dele.', '{cul} acha que só existe comida para metade, e já escolheu a metade.'],
    viu: ['{tes} viu {vit} discutir com {sus} por causa de uma chave. No dia seguinte, a chave estava com {cul}.', '{tes} contou os homens no portão: eram nove na entrada e oito na saída.'],
    pistas: [p('Conta que não fecha', 'As rações marcadas não batem com as pessoas que comem.', 'Sagacidade com Erudição', 'alguém alimenta mais oito bocas fora dali'), p('Nó de fora', 'Uma corda amarrada com um nó que ninguém do lugar usa.', 'Percepção com Segurança', 'é o nó de quem vigia, e foi feito pelo lado de dentro'), p('Recado de fogueira', 'Pedras dispostas em volta do fogo, sempre na mesma ordem.', 'Percepção com Sobrevivência', 'é um código: hoje, depois que a lua subir')],
    regra: 'Ninguém aqui quer morrer. Quando metade de {V} cair ou se render, o resto negocia. Mostrar uma das provas a {cul} vale 3 Sucessos em qualquer objetivo de conversa.',
    fim: ['O acordo muda de mãos. Alguém precisa ficar e garantir que ele seja cumprido.', '{cul} passa a mandar {eL}, e a primeira ordem é fechar o portão.'],
  },
};

// ------------------------------------------------------------ itens
// assimilados: [nome, como é, o que faz]. {b} bônus, {pe} custo, {san} preço, {dn} dano
export const OBJETOS_A = {
  evolutiva: [
    ['Luva de Tendão', 'Luva grossa feita de fibras vermelhas como músculo, com unhas curtas nas pontas dos dedos', 'Dá {b} em testes com Potência. Depois de cada uso forte, demora uma cena para soltar a mão.'],
    ['Facão que Cresce', 'Facão de cabo de osso com raízes vermelhas finas correndo por dentro da lâmina', 'Causa {dn} a mais em alvos maiores que uma pessoa. Precisa ser enterrado por uma noite a cada semana.'],
    ['Tambor de Couro Vivo', 'Tambor pequeno de couro avermelhado, com veias visíveis e baquetas de osso', 'Batido, afasta bichos pequenos por uma cena. Os grandes ouvem e vêm conferir.'],
    ['Colar de Faro', 'Colar de cordão vermelho trançado com um focinho seco de lobo pendurado', 'Quem usa segue qualquer cheiro por um dia. Tirar o colar custa {san}.'],
  ],
  adaptativa: [
    ['Máscara de Guelras', 'Máscara de mergulho remendada, com guelras azuis abertas nas laterais e tiras de borracha', 'Permite respirar embaixo d’água por uma cena. Fora dela, resseca e morde.'],
    ['Lanterna de Coral', 'Lanterna de mão velha, com um galho de coral azul aceso no lugar da lâmpada', 'Ilumina sem pilha e brilha mais forte perto de água. Precisa de um banho por dia.'],
    ['Corda-Cipó', 'Rolo de cipó verde-água trançado, com folhas pequenas e um gancho de metal na ponta', 'Agarra sozinha onde é jogada e solta quando alguém puxa duas vezes. Dá {b} para escalar.'],
    ['Bota de Ventosa', 'Par de botas de borracha com ventosas azuis na sola e escamas no cano', 'Anda em parede e teto por {pe}. Faz um barulho que todo mundo escuta.'],
  ],
  inoportuna: [
    ['Escudo de Crosta', 'Tampa de barril coberta por uma placa grossa de cristal azulado, com alça de cinto', 'Evita {dn} uma vez por cena. A cada uso, a crosta avança um dedo no braço de quem segura.'],
    ['Agulha Fria', 'Agulha comprida de cristal azul com cabo enrolado em pano', 'Para qualquer sangramento na hora. A ferida fecha dura, e a pessoa sofre {san}.'],
    ['Pedra que Avisa', 'Pedra redonda rachada, com luz azul nas frestas, presa em uma rede de barbante', 'Esquenta quando alguém por perto está mudando. Não diz quem.'],
    ['Chave de Mineral', 'Chave torta crescida de cristal cinza e azul, com anel de ferro', 'Entra em qualquer fechadura e quebra dentro dela. Cresce de novo em sete dias.'],
  ],
  singular: [
    ['Semente de Casa', 'Semente do tamanho de um punho, roxa, com uma porta minúscula desenhada pela própria casca', 'Plantada, vira um abrigo para seis pessoas até o amanhecer. Só funciona em terra que ninguém brigou para ter.'],
    ['Frasco de Pólen', 'Vidro de remédio com pólen dourado que gira sozinho, fechado com cera roxa', 'Aberto, adormece todos por perto, inclusive quem abriu, se não prender a respiração.'],
    ['Flauta de Bambu Vivo', 'Flauta de bambu com brotos nascendo nos furos e uma flor roxa na ponta', 'O mato repete a melodia. Quem conhece a resposta sabe o que há adiante. Cada pergunta custa {pe}.'],
    ['Manto do Lugar', 'Capa comprida feita de musgo, folhas largas e flores roxas pequenas', 'Quem usa não é visto por bichos daquela região. Em qualquer outra, chama atenção.'],
  ],
  humana: [
    ['Rádio de Manivela', 'Rádio velho com manivela de bicicleta, antena de guarda-chuva e um adesivo gasto', 'Fala com outro rádio a um dia de viagem. Qualquer um na mesma faixa escuta.'],
    ['Livro das Trocas', 'Caderno grosso amarrado com barbante, com colunas de nomes e pequenos objetos colados', 'Diz quem deve o quê em cada refúgio da região. Muita gente gostaria que ele sumisse.'],
    ['Placa do Conselho', 'Placa de rua recortada em forma de escudo, com furos para pendurar no pescoço', 'Abre portões de refúgios amigos e fecha os dos outros. Dá {b} para falar em nome de alguém.'],
    ['Perna de Bicicleta', 'Perna mecânica feita com peças de bicicleta, couro e mola de caminhão', 'Substitui uma perna perdida e corre mais que a original. Range quando chove.'],
  ],
};
export const MEDIDA_ITEM_A = [['{b}', 'um Sucesso a mais'], ['{pe}', '1 de Determinação'], ['{san}', '1 de Determinação'], ['{dn}', '1d10 de dano']];
// o que cada item comum faz, em palavras próprias
const USO_A = {
  'Pedaço de pau': 'Serve de bengala, de alavanca e de arma na falta de outra.', Tijolo: 'Pesa, quebra vidro e segura porta.', Pedra: 'Sempre há uma por perto. Afia, quebra e distrai.', Osso: 'Vira anzol, agulha ou cabo de faca.', Amuleto: 'Não faz nada, e ninguém aceita sair sem ele.', Faca: 'Corta, fura e prepara a comida.', Lança: 'Mantém a ameaça a dois passos de distância.',
  'Cano metálico': 'Pancada firme e conserto de encanamento.', 'Corda (15 m)': 'Desce, amarra, puxa e segura.', 'Rede de dormir': 'Uma noite inteira longe do chão.', 'Rede de pesca': 'Pega peixe, e às vezes coisa maior.', 'Faca de osso': 'Leve e silenciosa. Quebra se forçar.', Facão: 'Abre caminho no mato fechado.', Aljava: 'Guarda flechas à mão, sem fazer barulho.', 'Caderno de notas': 'O que foi visto não se perde.', 'Pé de cabra': 'Abre porta, tampa e caixa.', Machado: 'Derruba árvore e porta.',
  'Caixa de velas': 'Luz para várias noites.', Bebida: 'Aquece, limpa ferida e solta conversa.', Curativos: 'Fecha um corte antes que piore.', Balança: 'Toda troca justa começa por ela.', Ferramentas: 'Conserta quase tudo que ainda tem conserto.', Gazuas: 'Abre fechaduras sem avisar o dono.', 'Kit de escrita': 'Tinta, pena e papel para acordos e mapas.', 'Kit de costura': 'Fecha roupa, lona e gente.', Pederneira: 'Fogo mesmo com vento.', 'Saco de dormir': 'Descanso melhor em noite fria.', Arco: 'Caça de longe e em silêncio.', Álcool: 'Limpa ferida e acende fogueira.', Serrote: 'Madeira, metal fino e coisas piores.',
  Espelho: 'Manda sinal de luz e olha a esquina.', Bússola: 'Aponta o norte, se nada em volta interferir.', Livro: 'Uma coisa que alguém sabia e fez questão de guardar.', Ábaco: 'Faz as contas de um refúgio inteiro.', 'Revólver rudimentar': 'Feito em oficina. Um tiro certo e outro duvidoso.', Espada: 'Lâmina longa, refeita de mola de caminhão.', 'Mapas úteis': 'Caminhos, água e lugares a evitar.', Sinalizador: 'Um pedido de ajuda que todos enxergam.', 'Tenda desmontável': 'Abrigo para três, montado em minutos.', Canivete: 'Várias ferramentas pequenas em uma só.', 'Laptop rudimentar': 'Lê o que restou de alguns discos antigos.', 'Manto camuflado': 'Some no mato para quem fica parado.', 'Equipamento militar': 'Do mundo de antes, inteiro e cobiçado.', 'Kit completo de cirurgia': 'Salva quem já estava perdido, em mãos certas.',
};
export const comunsA = (D) => { const t = Object.fromEntries((D?.tracos || []).map((x) => [x.id, x])); return [...(D?.itens || []).map((i) => ({ n: i.n, x: USO_A[i.n] || 'Um objeto útil para quem vive na estrada.' })), ...(D?.artefatos || []).map((i) => ({ n: i.n, x: `Do mundo de antes. ${[...new Set(i.t || [])].map((k) => t[k] && `${t[k].n}: ${t[k].x}`).filter(Boolean).join(' ')}`.trim() }))]; };
// o que o modelo de imagem precisa saber para não errar o objeto
export const VISTO_A = [
  [/^Pedaço de pau/, 'galho grosso e liso de madeira'], [/^Amuleto/, 'pingente de osso e semente num cordão'], [/^Aljava/, 'tubo de couro com alça, cheio de flechas'], [/^Gazuas/, 'molho de arames tortos para abrir fechadura, preso em argola'], [/^Pederneira/, 'pedra escura e peça de aço curva, amarradas com cordão'], [/^Ábaco/, 'moldura de madeira com fileiras de contas coloridas'], [/^Balança/, 'balança antiga de dois pratos de latão'],
  [/^Rede de dormir/, 'rede de pano enrolada e amarrada'], [/^Rede de pesca/, 'rede de barbante com pesos de chumbo, dobrada'], [/^Kit de costura/, 'estojo de pano aberto com agulhas, linha e tesoura'], [/^Kit de escrita/, 'caixa de madeira com pena, tinteiro e papel'], [/^Kit completo de cirurgia/, 'rolo de couro aberto com bisturis e pinças'], [/^Taco com pregos/, 'taco de beisebol de madeira com pregos atravessados na ponta'], [/^Escudo de tampa/, 'tampa redonda de barril de metal com alça de cinto'],
  [/^Coquetel molotov/, 'garrafa de vidro com pano enfiado no gargalo'], [/^Caneta de adrenalina/, 'injetor plástico amarelo em forma de caneta'], [/^Revólver rudimentar/, 'revólver artesanal feito de cano e madeira'], [/^Laptop rudimentar/, 'notebook velho remendado com fios e fita'], [/^Sinalizador/, 'tubo vermelho de sinal luminoso, apagado'], [/^Escudo/, 'escudo retangular alto e transparente, riscado'], [/^Equipamento militar/, 'colete verde-oliva com bolsos e capacete em cima'], [/^Mapas/, 'mapas dobrados e anotados à mão, presos com elástico'],
];

// ------------------------------------------------------------ som, música e voz
const pf = (ritmo, percussao, distorcao, sussurros, sinos, eletrico, vazio, grave) => ({ ritmo, percussao, distorcao, sussurros, sinos, eletrico, vazio, grave });
export const PERFIS_A = { evolutiva: pf(0.7, 0.9, 0.1, 0, 0, 0, 0.05, 0.55), adaptativa: pf(0.5, 0.45, 0, 0.1, 0.3, 0.15, 0.25, 0.35), inoportuna: pf(0.25, 0.2, 0.4, 0.2, 0.45, 0.2, 0.5, 0.6), singular: pf(0.35, 0.25, 0, 0.35, 0.6, 0, 0.35, 0.3), humana: pf(0.45, 0.35, 0.1, 0, 0, 0.1, 0.35, 0.4) };
export const JEITO_SOM_A = { evolutiva: { esc: 'dorico', solo: 'cordas', pulso: 'tambor' }, adaptativa: { esc: 'dorico', solo: 'caixinha', pulso: 'arpejo' }, inoportuna: { esc: 'frigio', solo: 'sino', pulso: 'coracao' }, singular: { esc: 'dorico', solo: 'sino', pulso: 'arpejo' }, humana: { esc: 'menor', solo: 'piano', pulso: 'tambor' } };
export const FALA_SOM_A = { evolutiva: 'Tambores de mão, cordas ásperas e fôlego de caçada.', adaptativa: 'Marimba, água e ritmos que mudam de lugar.', inoportuna: 'Vidro, metal arrastado e notas que não se resolvem.', singular: 'Flautas, vozes sem palavra e brilho de mata viva.', humana: 'Violão gasto, percussão de sucata e estrada.' };
export const SOM_A = {
  evolutiva: 'primal hand drums and berimbau, rough cello ostinato, breathing woodwinds, raw animal energy, hunting pulse', adaptativa: 'marimba and kalimba patterns that shift their accents, water percussion, muted strings, curious and strange, always finding another way',
  inoportuna: 'bowed glass and scraped metal, aching low strings, cracked prepared piano, brittle crystalline tones, pain and mercy', singular: 'wooden flutes and wordless female voices, shimmering bells, lush strings, awe before an immense living forest', humana: 'worn nylon guitar, junk percussion made of cans and pipes, harmonica, dusty road mood, tired people holding on',
};
export const CENA_SOM_A = {
  evolutiva: { exploracao: 'distant drums across the rooftops, watchful strings', tensao: 'low growling cello, footsteps rhythm stopping and starting', confronto: 'full drum ensemble, stomping rhythm, berimbau and brass calls', calmaria: 'soft flute over a resting heartbeat drum' },
  adaptativa: { exploracao: 'playful kalimba over dripping water', tensao: 'marimba pattern slowly falling out of phase', confronto: 'interlocking percussion, sudden rhythm changes, plucked bass', calmaria: 'slow kalimba and river ambience' },
  inoportuna: { exploracao: 'single glass notes in an empty street', tensao: 'creaking metal, slow rising string cluster', confronto: 'grinding metal percussion, broken piano hits, desperate strings', calmaria: 'fragile piano with cracked bells' },
  singular: { exploracao: 'wooden flute answered by the forest, sparkling bells', tensao: 'humming voices on one note, rustling percussion', confronto: 'sweeping choir and strings, thunderous low drums, majestic not evil', calmaria: 'harp and soft voices at dusk' },
  humana: { exploracao: 'lone guitar and slow can percussion', tensao: 'ticking junk percussion, held harmonica note', confronto: 'driving junk drums, strummed viola caipira, shouted rhythm without words', calmaria: 'nylon guitar by the campfire' },
};
export const ABERTURA_A = 'post-apocalyptic survival role-playing game soundtrack, nature reclaiming Brazilian cities, organic and cinematic, instrumental, no vocals';
export const NARRADOR_A = { evolutiva: 'Homem de 45 anos, voz grave e firme, narra com fôlego, como quem segue um rastro', adaptativa: 'Mulher de 35 anos, voz clara e curiosa, narra em ritmo de conversa', inoportuna: 'Mulher de 55 anos, voz rouca e cuidadosa, narra devagar', singular: 'Mulher de 65 anos, voz suave e funda, narra devagar, como quem conta uma lenda', humana: 'Homem de 60 anos, voz gasta e próxima, narra como quem fala perto do fogo' };
export const DOCS_A = [['carta', 'Carta'], ['bilhete', 'Bilhete'], ['diario', 'Página de diário'], ['cartaz', 'Cartaz'], ['recibo', 'Nota de troca'], ['prova', 'Registro de achado']];

// ------------------------------------------------------------ arte
// A pintura do livro contada em palavras nossas: tinta opaca, manchas angulosas, sem linha preta. Um texto por tipo de criação.
const TINTA = 'Pintura digital com cara de guache: manchas de tinta grandes, opacas e angulosas, planos duros de luz e sombra, formas separadas só pela cor, marcas de pincel seco, sombras em marrom escuro, base de oliva, ocre e terra com poucas cores muito vivas em azul-cobalto, carmim e verde-água.';
export const ESTILO_A = {
  npc: `${TINTA} Arte conceitual de personagem, rosto expressivo. Roupa prática e gasta de sobrevivente, em camadas.`, criatura: `${TINTA} Anatomia convincente e estranha, com as mutações bem visíveis.`, item: `${TINTA} Objeto usado e consertado.`,
  fundo: `${TINTA} Céu em pinceladas largas creme e verde-água, natureza tomando as construções.`, mapa: 'Mapa pintado em guache, com manchas de tinta opacas e angulosas, musgo, raízes e poças pelo piso, base de oliva, ocre e terra com toques de azul-cobalto e carmim.',
};
