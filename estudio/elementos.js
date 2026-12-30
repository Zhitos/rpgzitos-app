// O que faz cada elemento ser ele mesmo: do que é feito, como soa, como são as criaturas e o que deixa numa cena.
// Missão, arte, música, ameaças e documentos leem daqui. Os cinco primeiros são os do livro; os outros quatro são uniões
// de dois deles e só entram quando a ideia ou o Mestre pede.
import { TIPOS, HUMANA, SEM_TIPO, SOBRE_A, CLIMA_A, RASTRO_A, ELEM_RX_A, BICHO_A } from './assim.js';

export const ELEMENTOS = [
  ['sangue', 'Sangue', '#c3202a'], ['morte', 'Morte', '#8d9a8c'], ['conhecimento', 'Conhecimento', '#d8a823'], ['energia', 'Energia', '#a63fd0'], ['medo', 'Medo', '#d5dbe6'],
  ['transmissao', 'Transmissão', '#3aa832'], ['intencao', 'Intenção', '#dc4a26'], ['assombracao', 'Assombração', '#1e9fd2'], ['contemplacao', 'Contemplação', '#a5503a'],
];
export const PARTES = { transmissao: ['conhecimento', 'energia'], intencao: ['sangue', 'conhecimento'], assombracao: ['morte', 'energia'], contemplacao: ['sangue', 'morte'] };
export const PUROS = ELEMENTOS.map((e) => e[0]).filter((e) => !PARTES[e]);
// missão que parte do cotidiano (crime, seita, boato de bairro) e só depois mostra o paranormal. Não é um elemento: fica fora
// de ELEMENTOS e nunca é sorteada, só escolhida
export const REALIDADE = ['realidade', 'Realidade', '#c9b79a'], SEM_ELEMENTO = ['realidade', 'Sem elemento'];
export const nomeEl = (el) => [...ELEMENTOS, REALIDADE, ...TIPOS, HUMANA].find((e) => e[0] === el)?.[1] || '';
// o Assimilação não tem elementos: no lugar deles, a missão gira em torno de um tipo de mutação, ou só de gente
export const elementosDe = (sis) => (sis === 'assim' ? TIPOS : ELEMENTOS), semElemento = (sis) => (sis === 'assim' ? SEM_TIPO : SEM_ELEMENTO);
export const todosDe = (sis) => [...elementosDe(sis), sis === 'assim' ? HUMANA : REALIDADE], purosDe = (sis) => (sis === 'assim' ? TIPOS.map((e) => e[0]) : PUROS);
export const rotuloEl = (sis) => (sis === 'assim' ? 'Mutação' : 'Elemento'), ehComum = (el) => el === 'realidade' || el === 'humana';
export const HUMANO = ['humana', 'Gente'], TODOS = [...ELEMENTOS, REALIDADE, ...TIPOS, HUMANA];
// ao trocar de sistema, um elemento que não existe no novo dá lugar ao primeiro dele
export const elementoEm = (el, sis) => (todosDe(sis).some((e) => e[0] === el) ? el : ehComum(el) ? semElemento(sis)[0] : elementosDe(sis)[0][0]);
// "Conhecimento + Energia" para as uniões, vazio para os do livro
export const uniao = (el) => (PARTES[el] || []).map(nomeEl).join(' + ');

export const SOBRE = {
  ...SOBRE_A,
  sangue: 'Emoção levada ao extremo: fome, dor e fúria. Aparece como líquido vermelho e grosso, carne exposta e metal enferrujado.',
  morte: 'O tempo que apodrece as coisas e apaga a vontade. Aparece como lodo preto que se mexe, cinzas, frio e espirais. Barulho alto machuca suas criaturas.',
  conhecimento: 'Tudo o que foi registrado, e o preço de saber. Aparece como símbolos escritos, ouro, máscaras e sussurros.',
  energia: 'Caos que não obedece a regra nenhuma. Aparece como chama líquida roxa e azul, aparelhos com falha e eletricidade.',
  medo: 'O impossível, sem explicação. Aparece como névoa e como um ar transparente que entorta o que está atrás.',
  transmissao: 'Uma conexão que quer juntar todos numa mente só. Aparece como luz verde, ácido, cabos, interferência e sinais em código.',
  intencao: 'Desejos que ganharam forma e cobram ser cumpridos. Aparece como rabiscos vermelhos que rasgam o ar e pequenos glifos nas paredes.',
  assombracao: 'Momentos fora de ordem, vividos em sonho. Aparece como cinza de vulcão, fumaça azul e tempestades que não deveriam existir.',
  contemplacao: 'O instante de emoção que vicia e nunca volta igual. Aparece como tinta marrom que escorre, corrói e faz ver o que não está ali.',
  realidade: 'Um caso do mundo real: crime, seita, golpe, desaparecimento ou boato de bairro. O paranormal existe, mas demora a aparecer.',
};

// como cada elemento contamina a descrição de uma cena
export const CLIMA = {
  ...CLIMA_A,
  sangue: ['Há um gosto de ferro no ar.', 'O calor é de corpo, não de clima.', 'As manchas na parede parecem mais frescas a cada olhada.', 'A ferrugem das grades está úmida e solta no dedo como crosta.'],
  morte: ['A poeira cai devagar demais.', 'Tudo que é de madeira envelheceu mais do que deveria.', 'Os relógios marcam horas diferentes, todas no passado.', 'Um lodo preto brota das frestas e seca em espiral.', 'O frio traz uma calma ruim, a vontade de sentar e não fazer mais nada.', 'Os passos do grupo soam ora lentos demais, ora depressa demais.'],
  conhecimento: ['Quem lê qualquer coisa aqui sente que já leu antes.', 'Há letras gravadas onde ninguém alcançaria.', 'O silêncio parece esperar uma resposta.', 'As sombras se viram um pouco antes de a luz mudar.'],
  energia: ['Os pelos do braço se levantam.', 'As cores tremem nas bordas.', 'Os aparelhos ligam e desligam no ritmo de uma respiração.', 'Uma chama roxa escorre pela parede como água e não queima o papel.'],
  medo: ['Ninguém consegue dizer o que há de errado, e todos sentem.', 'As sombras estão no lugar certo, mas no tamanho errado.', 'Cada um do grupo ouve o próprio nome.', 'O ar no fim do corredor ondula, como se houvesse vidro onde não há nada.'],
  transmissao: ['Todas as telas mostram o mesmo chiado verde, até as desligadas da tomada.', 'Várias vozes sustentam a mesma sílaba atrás da parede, sem parar para respirar.', 'A lâmpada pisca em grupos de três, como quem soletra.', 'Cheira a mofo e plástico quente, e cabos grossos somem por um buraco que não está na planta.'],
  intencao: ['Riscos vermelhos cortam o ar por um instante, como rascunho em papel.', 'Pequenos glifos se espalham pelo reboco e são mais do que na última olhada.', 'Um sino bate uma vez, longe, e cada um lembra do que mais quer.', 'Os objetos têm o contorno repetido, como se alguém os tivesse desenhado duas vezes.'],
  assombracao: ['Uma fumaça azul corre rente ao chão contra o vento.', 'Trovões chegam antes dos relâmpagos.', 'Alguém repete, palavra por palavra, uma frase que o grupo só vai dizer depois.', 'Cinza fina cai do teto e é fria ao toque.'],
  contemplacao: ['Tinta marrom escorre da parede sem deixar o quadro de onde saiu.', 'Um sino toca abafado, sempre no meio de uma frase.', 'As paredes parecem derreter no canto do olho.', 'Alguém chora diante de uma tela em branco e não quer sair de perto dela.'],
  realidade: ['Uma televisão ligada em outro cômodo fala para ninguém.', 'O vizinho fecha a cortina no instante em que o grupo olha.', 'Há uma conta atrasada embaixo da porta, com o nome de alguém que já morreu.', 'Tudo parece normal. É a terceira pessoa que diz exatamente essa frase.', 'O cachorro da rua para de latir e fica olhando para o mesmo ponto que vocês.'],
};
// o mesmo, para mesas sem aparelhos nem luz elétrica
export const CLIMA_D2T = {
  sangue: ['Há um gosto de ferro no ar.', 'O calor é de corpo, não de clima.', 'As feras da região se calaram todas ao mesmo tempo.'],
  morte: ['A poeira cai devagar demais.', 'O frio gruda o metal na pele.', 'Tudo que é de madeira envelheceu mais do que deveria.'],
  conhecimento: ['As runas acendem quando alguém mente.', 'Há letras gravadas onde ninguém alcançaria.', 'Quem lê qualquer coisa aqui sente que já leu antes.'],
  energia: ['Os pelos do braço se levantam.', 'O ar tem gosto de tempestade.', 'Pequenos objetos flutuam a um dedo do chão.'],
  medo: ['As tochas iluminam menos do que deveriam.', 'As sombras chegam um passo antes de seus donos.', 'Cada um do grupo ouve o próprio nome.'],
  transmissao: ['As tochas queimam verdes e piscam juntas.', 'Várias vozes sustentam a mesma sílaba atrás da pedra.', 'Dois estranhos terminam a frase um do outro.'],
  intencao: ['Riscos vermelhos cortam o ar por um instante, como carvão em pergaminho.', 'Pequenos glifos se espalham pela pedra e são mais do que na última olhada.', 'Um sino bate uma vez, longe, e cada um lembra do que mais quer.'],
  assombracao: ['Uma fumaça azul corre rente ao chão contra o vento.', 'Trovões chegam antes dos relâmpagos.', 'Cinza fina cai do teto e é fria ao toque.'],
  contemplacao: ['Tinta marrom escorre do afresco sem apagar o desenho.', 'Um sino toca abafado, sempre no meio de uma frase.', 'Alguém chora diante de uma parede vazia e não quer sair de perto dela.'],
  realidade: ['Uma janela se fecha no instante em que o grupo olha.', 'Todos contam a mesma história, com as mesmas palavras.', 'O cão da casa para de latir e fica olhando para um canto vazio.'],
};
// o que uma testemunha escreveria sem saber o nome da coisa (documentos)
export const RASTRO = {
  ...RASTRO_A,
  sangue: ['um cheiro de ferro que não sai da roupa', 'o calor nas paredes'], morte: ['a poeira que volta toda manhã', 'o relógio que anda para trás'], conhecimento: ['a frase que todos sabem e ninguém ensinou', 'as páginas que mudam de lugar'],
  energia: ['a luz que pisca no ritmo de uma respiração', 'o rádio desligado que responde'], medo: ['o silêncio que chega antes', 'a porta que não existia ontem'],
  transmissao: ['o chiado que fala com a voz de todos', 'a luz verde atrás da parede'], intencao: ['os riscos vermelhos que ninguém fez', 'o desejo que não é meu'], assombracao: ['a fumaça azul nos sonhos', 'o dia que já aconteceu'], contemplacao: ['a mancha marrom que escorre do quadro', 'o sino que só eu escuto'],
  realidade: ['o carro parado na esquina toda noite', 'a conta que alguém paga em nome de um morto'],
};
// a palavra na ideia que chama cada elemento
export const ELEM_RX = {
  ...ELEM_RX_A,
  sangue: /sangue|carne|fome|dor\b|furia|obsess|violen/, morte: /morte|morto|tempo|cadaver|podre|velh|cinza|lodo|enterr/, conhecimento: /conhecimento|livro|segredo|sigilo|biblioteca|palavra|simbolo|pesquisa/,
  energia: /energia|eletric|caos|luz|radio|tecnolog|raio|sinal|computador|celular/, medo: /medo|pesadelo|pavor|terror|sonho/,
  transmissao: /transmiss|interferencia|estatica|alienig|extraterrest|frequencia|antena|codigo|mente coletiva/, intencao: /intencao|intencoes|desejo|estigma|pictograma|glifo|rabisco|sacrificio/, assombracao: /assombra|vulcao|erupcao|fumaca azul|dia que se repete|preso no tempo/, contemplacao: /contempla|tinta|pintor|pintura|quadros?\b|vicio|abstinencia/,
};
export const ELEM_RX_D2T = {
  ...ELEM_RX,
  sangue: /sangue|carne|fome|furia|violen|fogo|chama|queim|dragao|fera|animal|lobo/, morte: /morte|morto|cadaver|podre|velh|cinza|enterr|gelo|neve|inverno|frio|esquelet|espectro/, conhecimento: /conhecimento|livro|segredo|biblioteca|simbolo|magi|mago|runa|golem|homunculo|feitic|arcan/,
  energia: /energia|caos|luz|raio|tempestade|cristal|magma/, medo: /medo|pesadelo|pavor|terror|sonho|sombra|treva|escur|demonio|imp\b|fantasma/,
};
// quanto o nome do próprio elemento escrito na ideia pesa: "elemento de Transmissão" não pode virar Energia
const NOME = { transmissao: /transmissao/, intencao: /elemento d[ae] intencao|\bintencoes\b/, assombracao: /assombracao/, contemplacao: /contemplacao/ };
export function elementoDaIdeia(t, sis) {
  const [el, n] = (sis === 'assim' ? todosDe(sis) : ELEMENTOS).map(([id]) => [id, (t.match(new RegExp((sis === 'd2t' ? ELEM_RX_D2T : ELEM_RX)[id].source, 'g'))?.length || 0) + (NOME[id]?.test(t) ? 3 : 0)]).sort((a, b) => b[1] - a[1])[0];
  return n ? el : '';
}

// [dano, fraqueza]. Nas uniões, a fraqueza é o elemento que oprime uma das partes e não faz parte dela
export const FORCA = {
  sangue: ['Sangue', 'Morte'], morte: ['Morte', 'Energia'], conhecimento: ['Conhecimento', 'Sangue'], energia: ['Energia', 'Conhecimento'], medo: ['Medo', ''],
  transmissao: ['Transmissão', 'Sangue'], intencao: ['Intenção', 'Morte'], assombracao: ['Assombração', 'Conhecimento'], contemplacao: ['Contemplação', 'Energia'], realidade: ['', ''],
};
// a habilidade que só faz sentido naquele elemento: [ação, nome, o que faz]
export const PODER = {
  sangue: ['livre', 'Faro de Carne', 'Sabe onde está qualquer ser ferido em alcance longo, mesmo sem enxergar. Contra quem está machucado, soma +{b} no dano.', 0],
  morte: ['padrão', 'Tempo Pesado', 'Um ser em alcance curto vive um segundo como se fosse um ano: sofre {d} de dano de {el} e fica lento até o fim do próximo turno (Fortitude DT {dt} reduz à metade e evita a condição).', 1],
  conhecimento: ['padrão', 'Ler a Pessoa', 'Diz em voz alta um segredo de um ser em alcance médio. Ele sofre {d} de dano mental e fica abalado até o fim da cena (Vontade DT {dt} reduz à metade e evita a condição).', 1],
  energia: ['reação', 'Sorte Quebrada', 'Uma vez por rodada, quando é atingida, obriga o atacante a rolar de novo e usar o pior resultado.', 0],
  medo: ['livre', 'Regra Dobrada', 'Uma vez por cena, ignora um efeito que a atingiria. O ar em volta dela ondula quando isso acontece.', 0],
  transmissao: ['padrão', 'Somos Todos Um', 'Liga as mentes de dois seres em alcance médio até o fim da cena. Quando um sofre dano, o outro sofre {d} de dano de {el} (Vontade DT {dt} evita a ligação).', 1],
  intencao: ['reação', 'Desejo Cobrado', 'Escolhe um ser em alcance médio e diz o que ele mais quer. Até o fim do próximo turno, qualquer ação dele que não busque esse desejo causa a ele {d} de dano de {el} (Vontade DT {dt} evita).', 1],
  assombracao: ['livre', 'Dor Adiada', 'Todo dano que ela causa pode ser guardado. A vítima só sofre o total quando dormir ou desmaiar, somado a {d} de dano de {el} (Fortitude DT {dt} evita o dano extra).', 1],
  contemplacao: ['padrão', 'Tinta Viva', 'Espirra tinta em um cone de 6m. Quem é atingido sofre {d} de dano de {el} e fica fascinado pela criatura até o fim do próximo turno (Fortitude DT {dt} reduz à metade e evita a condição).', 1],
};
// corpo, como se move e o que faz: três partes que montam a descrição de uma criatura do elemento
export const BICHO = {
  ...BICHO_A,
  sangue: [['Centopeia gigante, com o corpo muito comprido e baixo, rente ao chão, feito de anéis de carne vermelha, dezenas de patas finas de inseto em fila, pregos enferrujados nas costas e cabeça de inseto com mandíbulas abertas', 'Lagarto do tamanho de um cavalo, de quatro patas no chão, sem pele e sem olhos, com os músculos vermelhos à mostra', 'Aranha de carne inchada sobre seis pernas finas de inseto, com a mandíbula aberta em quatro', 'Lobo enorme e sem pele, de quatro patas no chão, com três cabeças de lobo no mesmo pescoço'], ['fareja o chão e corre de quatro', 'escala as paredes com as garras', 'anda pesado, pingando um líquido grosso'], ['devora tudo que sangra', 'persegue quem sente mais raiva', 'mastiga devagar para a vítima não morrer logo']],
  morte: [['Cervo esquelético e enorme, de quatro patas finas, coberto de lodo preto que escorre, costelas abertas cheias de cinza e chifres de galho seco enrolados em espiral', 'Esqueleto coberto de lodo preto, com o rosto torcido em espiral', 'Velho alto e seco, com a pele rachada como barro', 'Cadáver de costelas abertas, cheio de poeira que não cai', 'Corpo magro de cinzas, com tentáculos de lodo preto saindo das costas'], ['anda em câmera lenta, mas chega antes', 'para, treme e avança vários metros de uma vez', 'recua e se contorce quando ouve um barulho alto', 'se arrasta deixando a madeira podre por onde passa', 'fica imóvel até ninguém estar olhando'], ['envelhece o que segura com as mãos', 'repete o último minuto de quem matou', 'espera ao lado da cama de quem está para morrer']],
  conhecimento: [['Coruja gigante de asas abertas, com as penas feitas de páginas de livro escritas, uma máscara de ouro velho no rosto, olhos amarelos espalhados pelas asas e garras douradas', 'Pessoa magra demais, de dedos longos e sem boca, com letras gravadas na pele', 'Figura de roupa branca comprida e máscara dourada', 'Sombra em forma de gente, com olhos amarelos'], ['fica parada observando e só age quando é notada', 'caminha pelas sombras das outras pessoas', 'anda devagar, de costas, sem errar o caminho'], ['sussurra segredos de quem está perto', 'apaga nomes da memória', 'fala como gente e pergunta antes de atacar']],
  energia: [['Água-viva gigante flutuando no ar, feita de chama líquida roxa e azul, com uma televisão velha acesa dentro da cúpula e tentáculos de fios elétricos soltando faíscas', 'Vulto de chama roxa e azul que muda de forma o tempo todo', 'Corpo queimado com fios e telas presos na carne', 'Espírito luminoso que treme como imagem com defeito'], ['salta de um aparelho para outro', 'flutua em zigue-zague, sem padrão', 'aparece e some a cada piscada da luz'], ['ri alto na hora errada', 'faz os telefones ligarem para quem já morreu', 'troca de lugar com quem tenta fugir']],
  medo: [['Porta velha de madeira solta no ar, aberta para uma névoa branca, de onde saem muitos braços pálidos e compridos demais, com as mãos apoiadas no batente e no chão', 'Vulto muito alto e fino, coberto por um manto escuro e rasgado até o chão, de mãos compridas e rosto pálido e borrado', 'Vestido de noiva encharcado que anda sozinho, sem cabeça, com mãos finas saindo das mangas', 'Manto de névoa branca flutuando, vazio por dentro, com dedos compridos na barra'], ['nunca é vista andando, só mais perto', 'flutua dentro da névoa', 'entra por portas que não existiam'], ['só pode ser vencida por quem descobrir o que ela esconde', 'imita a voz de alguém querido', 'ignora as regras que valem para as outras']],
  transmissao: [['Caranguejo enorme de casca cinzenta, com uma antena parabólica nas costas, cabos grossos no lugar das pinças, telas com chiado verde na casca e ácido verde pingando', 'Pessoa quase igual a alguém conhecido, com o sorriso um segundo atrasado', 'Parasita de carne e cabos grossos, com ácido verde no lugar do sangue', 'Corpo alongado e cinzento com antenas de osso e olhos sem pálpebra'], ['se disfarça no meio dos outros, esperando', 'rasteja por dentro das paredes seguindo os fios', 'anda com passos iguais aos de quem está por perto'], ['fala com muitas vozes ao mesmo tempo', 'copia o rosto de quem toca', 'apaga a memória e deixa a vítima sem vontade de nada']],
  intencao: [['Serpente gigante enrolada em si mesma, de corpo comprido e sem patas, desenhada com rabiscos vermelhos soltos, com uma coroa de espinhos de metal dourado na cabeça e pequenos símbolos vermelhos nas escamas', 'Figura humana feita de rabiscos vermelhos, como um desenho inacabado', 'Corpo magro com uma coroa de espinhos de metal dourado nascendo do crânio', 'Figura elegante de terno com costelas à mostra e glifos brilhando na pele'], ['surge por um rasgo vermelho no ar', 'caminha sem pressa até quem mais deseja algo', 'imita o gesto da vítima antes de ela fazer'], ['oferece um desejo e cobra em dobro', 'não consegue atacar quem abriu mão do que queria', 'marca a pele de cada um com um símbolo diferente']],
  assombracao: [['Esqueleto de baleia voando no ar, azul e translúcido, com fumaça azul saindo entre as costelas, raios azuis dentro do peito e cinza caindo do corpo', 'Morador de roupa antiga, azul e translúcido, com partes do rosto repetidas', 'Procissão de vultos azulados envoltos em fumaça', 'Corpo coberto de cinza fria, com raios correndo sob a pele'], ['caminha em círculos ao redor do fogo', 'repete o mesmo trajeto toda noite', 'aparece primeiro nos sonhos e depois no quarto'], ['gela e transforma quem toca em outra igual', 'faz a ferida só doer quando a vítima dorme', 'não sabe que já morreu']],
  contemplacao: [['Mariposa gigante de asas abertas, com as asas feitas de tela de pintura que derrete em tinta marrom, uma pupila enorme pintada em cada asa e pedaços de moldura dourada quebrada presos nas pontas', 'Figura sem rosto, com um vazio de onde escorre tinta marrom, garras e tentáculos', 'Pintor de veias saltadas e uma pupila enorme que treme', 'Corpo que derrete e se refaz como tinta a óleo'], ['fica calmo por minutos, até entrar em frenesi', 'escorre por baixo das portas', 'anda atrás do som de um sino'], ['prende o olhar de quem encara', 'corrói o que a tinta alcança', 'ataca para tentar sentir alguma coisa de novo']],
  realidade: [['Pessoa comum, bem vestida, com um detalhe errado que demora a ser notado', 'Vulto que só aparece em reflexos e no canto do olho', 'Animal de rua grande demais, com olhar de gente'], ['anda sem pressa e cumprimenta quem passa', 'some quando há mais de uma testemunha', 'segue de longe, sempre à mesma distância'], ['usa o crime de alguém como esconderijo', 'só ataca quem está a ponto de contar a verdade', 'imita a lenda que contam sobre ela']],
};
export function sugerirBicho(el, r, sis = 'op') {
  const [a, b, c] = BICHO[el] || BICHO.medo, x = `${r.um(a)}. ${maius(r.um(b))} e ${r.um(c)}.`;
  return sis !== 'd2t' ? x : x.replace('com fios e telas presos na carne', 'com cristais acesos presos na carne').replace('de carne e cabos grossos', 'de carne e raízes grossas').replace('uma televisão velha acesa dentro da cúpula e tentáculos de fios elétricos soltando faíscas', 'um lampião aceso dentro da cúpula e tentáculos soltando faíscas').replace('com uma antena parabólica nas costas, cabos grossos no lugar das pinças, telas com chiado verde na casca', 'com antenas de osso nas costas, raízes grossas no lugar das pinças, olhos verdes acesos na casca').replace('salta de um aparelho para outro', 'salta de uma tocha para outra').replace('Salta de um aparelho para outro', 'Salta de uma tocha para outra').replace('faz os telefones ligarem para quem já morreu', 'faz os mortos responderem do outro lado da porta').replace('seguindo os fios', 'seguindo as raízes').replace('como imagem com defeito', 'como reflexo na água').replace('a cada piscada da luz', 'a cada tremor das velas');
}
const maius = (s) => s.charAt(0).toUpperCase() + s.slice(1);
