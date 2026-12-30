// A aparência das ameaças do livro que têm arte, descrita com palavras próprias a partir da imagem de cada uma.
// Serve de base para as criaturas: legenda no treino, ponto de partida em Criar arte e traços das que são inventadas.
import { PARTES } from './elementos.js';
import { TRACOS_A } from './assim.js';

export const APARENCIA = {
  'Aberração de Carne': 'dois corpos inchados costurados num só, quatro braços, duas cabeças sem pele e uma boca redonda cheia de dentes no meio da barriga',
  'Aniquilação': 'colosso vermelho de asas rasgadas, braços que nascem de outros braços, espinhos por todo o corpo e cauda grossa de serpente',
  'Carente': 'inseto gigante de carne vermelha, patas em forma de foice, rosto de demônio com um ferrão e uma criança pendurada no alto como isca',
  'Dama de Sangue': 'emaranhado de tentáculos marrons com uma flor colorida em cada ponta e uma flor dentada no centro',
  'Enpap-X': 'gigante sem cabeça visível, pele roxa coberta de escrita gravada, quatro braços enormes e um olho branco aceso',
  'Kerberos': 'fera de seis patas e carne vermelha à mostra, três cabeças diferentes com bocas abertas, espinhos nas costas e cauda longa',
  'Minotauro': 'homem-touro curvado, metade pelo e metade carne viva, olho vermelho e um machado de osso preso ao braço',
  'Mulher Afogada': 'mulher inchada e pálida, cabelo de vísceras cobrindo o rosto, dentes finos e o corpo derretendo numa poça vermelha',
  'Titã de Sangue': 'brutamontes de carne vermelha e pele grossa, sem olhos, boca de presas no peito e um braço muito maior que o outro',
  'Zumbi de Sangue': 'corpo sem pele, músculos vermelhos brilhantes, olhos vazios e boca enorme de dentes compridos',
  'Zumbi de Sangue Bestial': 'corpo sem pele que anda de quatro, costas largas, cabeça baixa que é só uma fileira de dentes',
  'O Diabo': 'homem de terno preto sentado num trono de carne, com chifres, tentáculos vermelhos no chão e uma boca de espinhos acima dele',
  'Aracnasita': 'aranha enorme e escura com mãos humanas no fim das patas, espirais na casca e um símbolo vermelho aceso no abdome',
  'Carniçal Preto': 'corpo alto de músculos secos e cinzentos, caveira no lugar do rosto e veias claras nos braços abertos',
  'Ceifador Espiral': 'ceifador encapuzado de ossos finos, várias pernas de aranha sob o manto e uma foice com espiral no cabo',
  'Enraizado': 'corpo feito de raízes e galhos torcidos, cabeça em espiral e lodo escorrendo entre a madeira',
  'Escutado': 'corpo magro e cinzento virado ao contrário, andando de costas sobre braços e pernas longos demais, com a boca aberta',
  'Esqueleto de Lodo': 'esqueleto curvado coberto de lodo cinza que escorre, costelas abertas e braços que quase tocam o chão',
  'Marionete': 'boneca quebrada de vestido azul rasgado, membros de madeira e osso presos por fios, cabelo preto caído e uma lâmina curva no braço',
  'Múmia Xipófaga': 'dois corpos enfaixados e grudados, cabeças enroladas em espiral, várias mãos com garras e lodo saindo das faixas',
  'Nidere': 'lobo magro que anda em pé, pelo escuro, costelas e espinhos furando as costas, carne aberta e cauda comprida',
  'Sempiternal': 'esqueleto coroado de galhos, pele de casca seca, mãos de dedos enormes e raízes em volta das pernas',
  'Succ': 'verme cinzento e comprido com pernas de aranha, uma cabeça de sanguessuga cheia de dentes e outra aberta em pétalas',
  'O Deus da Morte': 'gigante de músculos pretos feitos de cordas, máscara de caveira com barba e contorno verde aceso',
  'Anjo': 'coluna de anéis dourados com um olho no centro, muitas asas brancas cobertas de olhos e luz de ouro em volta',
  'Bicho-Papão': 'criatura comprida coberta por um véu cinza rasgado, muitas pernas humanas e dedos dourados, andando sobre telhados à noite',
  'Espreitador': 'massa cinzenta e enrugada cheia de olhos amarelos, cérebro exposto e mãos de dedos longuíssimos',
  'Estrangeiro': 'figura muito alta e magra de manto verde-escuro até o chão, máscara lisa de olhos estreitos e mãos de raiz',
  'Existido': 'pessoa magra de olhos brancos acesos, pele toda coberta de letras pequenas e o pescoço torto',
  'Lembrado': 'homem com a pele coberta de letras, curvado de dor, em chamas douradas da cabeça aos pés',
  'Ocioso': 'figura altíssima e fina como galho, peito oco trançado, cabeça pequena e braços que se arrastam no chão',
  'Parasita de Culpa': 'tentáculos de raiz pendurados do alto, com um véu que cobre o rosto da vítima e a prende pelos braços',
  'Rastejador Sombrio': 'figura de manto roxo e chapéu pontudo, sorriso cheio de dentes, braço e perna de bambu e tentáculos vermelhos em volta',
  'Silhueta': 'sombra preta em forma de gente, sem rosto, com rachaduras laranja no peito e uma aura amarela borrada',
  'Vulto': 'fantasma branco feito de fios de fumaça, com forma de gente e sem rosto',
  'Desespero': 'figura de pé com máscara clara alongada, gola dourada em arco, capa escura de franjas e uma corda na mão',
  'Anárquico': 'velho magro e curvado, cabelo em pé, olhos e boca brilhando em roxo, raios claros sob a pele e roupa rasgada',
  'Descontrolado': 'corpo magro tomado por chamas rosa e laranja, sorriso fixo e costelas brilhando por dentro',
  'Anomalia': 'porta de elevador escura com uma massa brilhante roxa e rosa se formando dentro',
  'Anomiático': 'silhueta fina feita só de labaredas cor-de-rosa e roxas, com dedos longos e cabeça de fogo',
  'Ciborgue': 'corpo de carne vermelha preso em máquinas velhas, canos no lugar do pescoço, garra de metal num braço e bobina elétrica no outro',
  'Infecticídio': 'parede de corpos verdes e deformados amontoados, com dezenas de bocas, braços e luzes coloridas entre eles',
  'Perturbado de Energia': 'fantasma azul e roxo de corpo líquido, cabeça alongada com buracos no lugar dos olhos e garras enormes',
  'Sukkalgir': 'corpo ágil coberto de letras, cabeça de chama clara e caudas de fogo branco esverdeado',
  'Telopsia': 'esqueleto de casaco escuro e longo com uma televisão velha no lugar da cabeça',
  'Tempestuoso': 'espírito de raios azuis e verdes com braços de caranguejo, sorriso no alto e uma carcaça de máquina no meio',
  'Viajante': 'criatura pálida e nua, agachada, braços e pernas longos demais e um rosto com várias bocas e olhos repetidos',
  'Anfitrião': 'figura baixa de armadura de cabos, máscara redonda com símbolos roxos acesos e chamas azuis em volta',
  'Degolificada': 'mulher pálida e muito magra, suspensa no ar, com cabelos escuros e compridos que viram raízes no chão',
};
// D.op.ameacas com arte, na ordem do livro: { n, el, art, img, x }
export const doLivro = (D) => (D.op?.ameacas || []).filter((a) => a.art && APARENCIA[a.n] && D.img?.[a.art]).map((a) => ({ n: a.n, el: a.el, vd: a.vd, tam: a.tam, art: a.art, img: a.img, x: APARENCIA[a.n] }));

// detalhes que se repetem nas criaturas de cada elemento: entram nas inventadas para elas parecerem do mesmo mundo
const TRACOS = {
  ...TRACOS_A,
  sangue: ['dentes finos onde não devia haver boca', 'músculos vermelhos sem pele', 'espinhos de osso saindo das costas', 'um braço muito maior que o outro', 'costuras abertas na carne'],
  morte: ['espirais marcadas na pele', 'costelas abertas de onde sai lodo', 'dedos de osso compridos demais', 'galhos secos furando os ombros', 'patas de aranha escondidas sob o corpo'],
  conhecimento: ['letras pequenas cobrindo a pele inteira', 'olhos amarelos onde não devia haver olhos', 'uma máscara lisa no lugar do rosto', 'braços finos que se arrastam no chão', 'detalhes de ouro velho'],
  energia: ['chamas roxas saindo da boca e dos olhos', 'cabos e canos presos na carne', 'raios correndo sob a pele', 'partes do corpo que viram labareda', 'um aparelho velho no lugar da cabeça'],
  medo: ['um contorno que se desfaz em névoa', 'cabelos que viram raízes', 'o rosto sempre fora de foco', 'mãos que aparecem antes do corpo'],
};
export function traco(el, r) { const l = (PARTES[el] || [el]).flatMap((e) => TRACOS[e] || []); return l.length ? r.um(l) : ''; }

// os recortes que ensinam o traço: primeiro os do elemento pedido, depois os outros
export const amostrasDe = (D, el, n = 9) => { const l = doLivro(D).filter((a) => a.img && !['Anomalia', 'Silhueta', 'Bicho-Papão'].includes(a.n)), els = PARTES[el] || [el], seus = l.filter((a) => els.includes(a.el)); return [...seus, ...l.filter((a) => !seus.includes(a)).filter((_, i) => i % 5 === 0)].slice(0, n); };
