// O vocabulário do Studio: lugares, temas e gente. O que é do RPG (ameaças, rituais, origens, raças, tabelas do
// gerador) vem dos arquivos do RPGzitos; aqui ficam só as frases que costuram tudo.
//
// Lugar: pal = palavras que o identificam na ideia (m/f = gênero), nomes = nome próprio possível, comodos = onde as cenas
// acontecem (arte = pintor em arte.js, som = receitas em som.js), gente = quem se encontra lá.

const c = (n, arte, d, som) => ({ n, arte, d, som });

export const LUGARES = [
  {
    id: 'hospital', sis: 'op', mapa: 'interno', padrao: ['hospital psiquiátrico desativado', 'm'],
    pal: { hospital: 'm', clinica: 'f', manicomio: 'm', sanatorio: 'm', hospicio: 'm', enfermaria: 'f' },
    nomes: ['São Lázaro', 'Santa Dimpna', 'Bom Repouso', 'Nossa Senhora da Boa Hora'],
    comodos: [
      c('Entrada de ambulâncias', 'fachada', 'A rampa das ambulâncias está coberta de folhas e papel molhado. Só uma janela do terceiro andar tem luz, e o gerador está desligado há anos.', ['chuva', 'vento']),
      c('Corredor da ala norte', 'corredor', 'O corredor é comprido demais para o prédio visto de fora. As macas estão encostadas na parede, todas viradas para o mesmo lado.', ['goteira', 'passos']),
      c('Arquivo de prontuários', 'sala', 'Gavetas de ferro forram a sala até o teto. Alguém tirou do lugar só as fichas de uma mesma semana e as empilhou com cuidado.', ['relogio', 'papel']),
      c('Quarto 312', 'sala', 'As marcas de unha na parede formam linhas retas, como se alguém contasse algo que não eram dias.', ['sussurros', 'batimento']),
      c('Porão das caldeiras', 'caverna', 'O calor chega antes da luz. Entre os canos há colchões, velas gastas e um círculo limpo no meio da fuligem.', ['metal', 'fogo']),
      c('Centro cirúrgico', 'sala', 'O foco cirúrgico balança sozinho. A mesa está limpa, e os instrumentos, ainda mornos.', ['eletricidade', 'batimento']),
    ],
    gente: ['enfermeira aposentada', 'vigia noturno', 'psiquiatra', 'ex-paciente', 'técnica de manutenção', 'capelão'],
  },
  {
    id: 'escola', sis: 'op', mapa: 'interno', padrao: ['colégio interno abandonado', 'm'],
    pal: { colegio: 'm', escola: 'f', internato: 'm', faculdade: 'f', universidade: 'f', orfanato: 'm', creche: 'f' },
    nomes: ['Dom Aurélio', 'Santa Edwiges', 'Imaculada', 'Professor Teles'],
    comodos: [
      c('Portão principal', 'fachada', 'O sino toca na hora certa, embora a corda tenha sido cortada. Do pátio dá para ver carteiras empilhadas contra as janelas, por dentro.', ['sino', 'vento']),
      c('Corredor das salas', 'corredor', 'Os armários estão abertos, menos um. Há desenhos de criança colados na altura de um adulto.', ['passos', 'sussurros']),
      c('Biblioteca', 'sala', 'As estantes foram afastadas para abrir um espaço redondo no chão. Todos os livros da letra M sumiram.', ['relogio', 'papel']),
      c('Dormitório', 'corredor', 'Vinte camas arrumadas. Uma delas está quente.', ['vento', 'sussurros']),
      c('Capela do colégio', 'nave', 'Os bancos estão virados de costas para o altar. A cera das velas ainda está mole.', ['sino', 'sussurros']),
      c('Subsolo da cozinha', 'caverna', 'Atrás da despensa, a parede de azulejo tem uma porta sem maçaneta. O ar que sai por baixo dela é frio.', ['goteira', 'metal']),
    ],
    gente: ['diretora', 'zelador', 'professor de história', 'ex-aluna', 'inspetora', 'padre confessor'],
  },
  {
    id: 'pousada', sis: 'op', mapa: 'interno', padrao: ['pousada isolada na serra', 'f'],
    pal: { pousada: 'f', hotel: 'm', hospedaria: 'f', motel: 'm', chale: 'm', resort: 'm' },
    nomes: ['Serra Velha', 'Recanto das Brumas', 'Boa Vista', 'Sete Pinheiros'],
    comodos: [
      c('Estrada de chegada', 'floresta', 'A neblina desce até a altura do farol. A placa da estrada aponta para os dois lados.', ['vento', 'grilos']),
      c('Recepção', 'sala', 'O livro de hóspedes está aberto na página de hoje. Os nomes de vocês já estão escritos, com letra firme.', ['relogio', 'chuva']),
      c('Corredor do segundo andar', 'corredor', 'O carpete abafa tudo, menos os passos de alguém que anda junto e para um instante depois.', ['passos', 'porta']),
      c('Quarto sem número', 'sala', 'A janela dá para um jardim que não existe do lado de fora. A cama foi feita para três.', ['sussurros', 'batimento']),
      c('Salão de jantar', 'sala', 'A mesa está posta para treze. Doze pratos foram usados.', ['fogo', 'relogio']),
      c('Trilha atrás da casa', 'floresta', 'As árvores têm fitas amarradas, uma por hóspede. As mais altas são antigas demais.', ['grilos', 'vento']),
    ],
    gente: ['dono da pousada', 'cozinheira', 'hóspede que não vai embora', 'guia de trilha', 'camareira', 'motorista da van'],
  },
  {
    id: 'vila', sis: 'op', mapa: 'externo', padrao: ['vila de pescadores sem sinal de celular', 'f'],
    pal: { vila: 'f', vilarejo: 'm', aldeia: 'f', cidade: 'f', cidadezinha: 'f', povoado: 'm', praia: 'f', ilha: 'f', litoral: 'm', bairro: 'm' },
    nomes: ['Barra Funda do Sul', 'Ponta do Enforcado', 'Praia da Viúva', 'São Pedro das Pedras'],
    comodos: [
      c('Cais', 'mar', 'Os barcos voltaram sozinhos, amarrados uns aos outros. As redes estão cheias de roupa.', ['mar', 'vento']),
      c('Rua principal', 'fachada', 'Todas as casas têm sal na soleira. As cortinas se mexem em ordem, uma janela por vez.', ['vento', 'passos']),
      c('Bar do porto', 'sala', 'A conversa para quando a porta abre. O rádio continua, lendo uma lista de nomes.', ['multidao', 'radio']),
      c('Igrejinha da ladeira', 'nave', 'As imagens dos santos foram viradas para a parede. O chão está molhado de água do mar, a trinta metros de altura.', ['sino', 'goteira']),
      c('Gruta da maré baixa', 'caverna', 'A gruta só abre por uma hora. Nas paredes, conchas formam um desenho que continua para dentro da pedra.', ['goteira', 'mar']),
      c('Farol', 'fachada', 'A luz do farol gira para o lado de terra. Cada volta demora um pouco menos que a anterior.', ['mar', 'metal']),
    ],
    gente: ['pescador', 'dona do bar', 'faroleiro', 'benzedeira', 'agente de saúde', 'padre da vila'],
  },
  {
    id: 'mansao', sis: '*', mapa: 'interno', padrao: ['casarão antigo de família', 'm'],
    pal: { casarao: 'm', mansao: 'f', casa: 'f', fazenda: 'f', sitio: 'm', solar: 'm', apartamento: 'm', condominio: 'm', predio: 'm', edificio: 'm' },
    nomes: ['dos Alvarenga', 'dos Monte Real', 'da Viúva Prado', 'dos Vasconcelos'],
    comodos: [
      c('Entrada', 'fachada', 'A casa parece maior a cada olhada. No alto, uma cortina foi puxada depressa.', ['vento', 'portabate']),
      c('Sala de visitas', 'sala', 'Os retratos da família cobrem a parede. Em todos eles, a mesma pessoa aparece ao fundo, sem envelhecer.', ['relogio', 'fogo']),
      c('Corredor dos quartos', 'corredor', 'As portas estão trancadas pelo lado de fora. Uma delas treme de leve, no ritmo de uma respiração.', ['porta', 'batimento']),
      c('Escritório', 'sala', 'A escrivaninha guarda cartas nunca enviadas, todas para o mesmo endereço: este.', ['papel', 'chuva']),
      c('Adega', 'caverna', 'As garrafas têm datas que ainda não chegaram. No fundo, tijolos novos fecham uma passagem antiga.', ['goteira', 'metal']),
      c('Jardim dos fundos', 'cemiterio', 'Entre as roseiras há pedras com nomes. A terra de uma delas foi mexida por baixo.', ['grilos', 'vento']),
    ],
    gente: ['herdeira', 'mordomo', 'advogado da família', 'jardineiro', 'vizinha', 'médico da família'],
  },
  {
    id: 'floresta', sis: '*', mapa: 'externo', padrao: ['mata fechada', 'f'],
    pal: { floresta: 'f', mata: 'f', bosque: 'm', selva: 'f', serra: 'f', trilha: 'f', acampamento: 'm', pantano: 'm', montanha: 'f' },
    nomes: ['do Silêncio', 'da Velha Ordem', 'dos Enforcados', 'do Corvo'],
    comodos: [
      c('Começo da trilha', 'floresta', 'Os pássaros param de cantar na mesma hora. As marcas no tronco indicam o caminho de volta, mas mudam de lugar.', ['grilos', 'vento']),
      c('Acampamento abandonado', 'floresta', 'A fogueira ainda solta fumaça. As barracas foram abertas por dentro, com pressa.', ['fogo', 'vento']),
      c('Clareira das pedras', 'cemiterio', 'As pedras formam um anel. Nada cresce dentro dele, e o vento para na borda.', ['vento', 'sussurros']),
      c('Cabana do caçador', 'sala', 'Os troféus na parede são de bichos que não existem. O último suporte está vazio, com uma etiqueta de hoje.', ['porta', 'relogio']),
      c('Leito do rio', 'mar', 'A água corre sem som. Na margem, pegadas entram e não saem.', ['agua', 'grilos']),
      c('Gruta', 'caverna', 'O ar dentro da gruta entra e sai, devagar. A pedra é morna.', ['goteira', 'batimento']),
    ],
    gente: ['guarda florestal', 'caçadora', 'eremita', 'criança perdida', 'lenhador', 'curandeira'],
  },
  {
    id: 'igreja', sis: '*', mapa: 'interno', padrao: ['igreja fechada para reforma', 'f'],
    pal: { igreja: 'f', catedral: 'f', mosteiro: 'm', convento: 'm', templo: 'm', capela: 'f', abadia: 'f', santuario: 'm' },
    nomes: ['de Santa Quitéria', 'das Dores', 'de São Bento', 'do Último Sinal'],
    comodos: [
      c('Adro', 'fachada', 'As portas estão acorrentadas por fora. Lá dentro, alguém canta em voz baixa e erra sempre a mesma palavra.', ['sino', 'vento']),
      c('Nave', 'nave', 'A luz colorida do vitral cai no chão num desenho que não é o do vitral.', ['sussurros', 'sino']),
      c('Sacristia', 'sala', 'As vestes foram costuradas umas às outras. Na gaveta, o livro de batismos tem uma folha arrancada.', ['papel', 'relogio']),
      c('Claustro', 'corredor', 'Os arcos se repetem mais vezes do que o pátio permite. As velas se apagam conforme vocês passam.', ['passos', 'vento']),
      c('Cripta', 'caverna', 'As lápides estão no teto. A escada continua descendo depois do último túmulo.', ['goteira', 'batimento']),
      c('Cemitério dos monges', 'cemiterio', 'Há mais cruzes do que nomes no registro. A mais nova ainda não tem data de morte.', ['vento', 'corvo']),
    ],
    gente: ['padre', 'freira', 'sacristão', 'restauradora', 'coveiro', 'devota'],
  },
  {
    id: 'cemiterio', sis: '*', mapa: 'externo', padrao: ['cemitério histórico', 'm'],
    pal: { cemiterio: 'm', necroterio: 'm', funeraria: 'f', mausoleu: 'm', catacumba: 'f', tumulo: 'm', cripta: 'f' },
    nomes: ['da Saudade', 'das Almas', 'da Consolação Velha', 'dos Esquecidos'],
    comodos: [
      c('Portão do cemitério', 'cemiterio', 'O portão está trancado, mas há fila do lado de dentro: flores, uma atrás da outra, viradas para a saída.', ['vento', 'corvo']),
      c('Alameda principal', 'cemiterio', 'As estátuas dos anjos olham para o chão. A última, para vocês.', ['passos', 'vento']),
      c('Sala do administrador', 'sala', 'O livro de sepultamentos tem uma linha escrita a lápis, com o dia de amanhã.', ['papel', 'relogio']),
      c('Capela de velórios', 'nave', 'O caixão no centro está fechado por dentro. As coroas não têm nome.', ['sussurros', 'sino']),
      c('Mausoléu', 'corredor', 'As gavetas estão numeradas de trás para a frente. A de número um está aberta.', ['goteira', 'metal']),
      c('Ossário', 'caverna', 'Os ossos foram separados por tamanho e encaixados como uma parede. Falta uma peça no centro.', ['metal', 'batimento']),
    ],
    gente: ['coveiro', 'viúva', 'administradora', 'florista', 'legista', 'ladrão de túmulos'],
  },
  {
    id: 'mina', sis: '*', mapa: 'caverna', padrao: ['mina desativada', 'f'],
    pal: { mina: 'f', caverna: 'f', gruta: 'f', tunel: 'm', metro: 'm', esgoto: 'm', pedreira: 'f', bunker: 'm' },
    nomes: ['Santa Bárbara', 'do Morro Oco', 'Boca Preta', 'da Companhia Velha'],
    comodos: [
      c('Boca da mina', 'caverna', 'As tábuas que fechavam a entrada foram quebradas de dentro para fora. Os trilhos brilham, sem ferrugem.', ['vento', 'metal']),
      c('Alojamento', 'sala', 'As marmitas ainda estão nas mesas. O quadro de turnos continua sendo preenchido.', ['relogio', 'papel']),
      c('Galeria principal', 'corredor', 'As escoras gemem. Cada lâmpada acende um pouco antes de vocês chegarem nela.', ['goteira', 'passos']),
      c('Elevador', 'caverna', 'O elevador desce mais níveis do que o painel mostra. No último, a porta abre devagar.', ['metal', 'eletricidade']),
      c('Salão de cristal', 'caverna', 'Os veios na pedra pulsam. O eco devolve as frases com uma palavra trocada.', ['batimento', 'sussurros']),
      c('Lago subterrâneo', 'mar', 'A água não reflete o teto. Reflete um céu.', ['agua', 'goteira']),
    ],
    gente: ['mineiro veterano', 'engenheira', 'capataz', 'geóloga', 'viúva de mineiro', 'explorador'],
  },
  {
    id: 'navio', sis: '*', mapa: 'interno', padrao: ['navio atracado há anos', 'm'],
    pal: { navio: 'm', barco: 'm', porto: 'm', cargueiro: 'm', cruzeiro: 'm', submarino: 'm', plataforma: 'f' },
    nomes: ['Estrela do Norte', 'Santa Iria', 'Bom Regresso', 'Leviatã'],
    comodos: [
      c('Cais de embarque', 'mar', 'O casco está seco acima da linha d’água, e molhado por dentro. A escada foi baixada para vocês.', ['mar', 'metal']),
      c('Convés', 'mar', 'As cordas estão esticadas, segurando algo pesado que não aparece.', ['mar', 'vento']),
      c('Corredor das cabines', 'corredor', 'O chão inclina, mas a água nos copos continua reta. Uma cabine tem a luz acesa.', ['metal', 'passos']),
      c('Cabine do capitão', 'sala', 'O diário de bordo registra esta noite, com letra calma, até a hora seguinte.', ['radio', 'relogio']),
      c('Porão de carga', 'caverna', 'Os caixotes têm furos para respirar. O maior está vazio.', ['goteira', 'metal']),
      c('Casa de máquinas', 'caverna', 'Os motores estão desligados e quentes. O barulho vem de trás deles.', ['batimento', 'eletricidade']),
    ],
    gente: ['capitã', 'imediato', 'passageiro clandestino', 'mecânica de bordo', 'estivador', 'cozinheiro de bordo'],
  },
  {
    id: 'teatro', sis: 'op', mapa: 'interno', padrao: ['teatro municipal em reforma', 'm'],
    pal: { teatro: 'm', cinema: 'm', circo: 'm', museu: 'm', shopping: 'm', parque: 'm', estudio: 'm', boate: 'f', galeria: 'f' },
    nomes: ['Carlos Medeiros', 'Aurora', 'Municipal', 'Ipê Roxo'],
    comodos: [
      c('Fachada', 'fachada', 'O letreiro anuncia a sessão desta noite. Falta uma letra, e ela está no chão, ainda acesa.', ['eletricidade', 'chuva']),
      c('Plateia', 'nave', 'As poltronas estão cobertas por lençóis. Alguns têm o volume de uma pessoa sentada.', ['sussurros', 'multidao']),
      c('Corredor dos camarins', 'corredor', 'Os nomes nas portas são de artistas que nunca se apresentaram aqui. Atrás de uma delas, alguém ensaia.', ['passos', 'porta']),
      c('Camarim principal', 'sala', 'O espelho está coberto. As fotos em volta dele foram todas cortadas no mesmo lugar.', ['relogio', 'sussurros']),
      c('Sala técnica', 'sala', 'As fitas estão etiquetadas com nomes de gente viva. Uma delas está rodando.', ['radio', 'eletricidade']),
      c('Fosso', 'caverna', 'Embaixo do palco há outro palco, voltado para baixo.', ['metal', 'batimento']),
    ],
    gente: ['atriz', 'produtor', 'iluminadora', 'bilheteiro', 'crítica de arte', 'segurança'],
  },
  {
    id: 'laboratorio', sis: 'op', mapa: 'interno', padrao: ['laboratório clandestino', 'm'],
    pal: { laboratorio: 'm', fabrica: 'f', usina: 'f', galpao: 'm', armazem: 'm', delegacia: 'f', prisao: 'f', presidio: 'm', escritorio: 'm', empresa: 'f', instituto: 'm' },
    nomes: ['Hélio-9', 'Verne', 'Santa Clara', 'Marca Azul'],
    comodos: [
      c('Portaria', 'fachada', 'As câmeras acompanham vocês, mas os monitores mostram o pátio vazio.', ['eletricidade', 'vento']),
      c('Corredor de acesso', 'corredor', 'A luz vermelha gira sem alarme. As portas têm travas do lado de fora.', ['eletricidade', 'passos']),
      c('Sala de observação', 'sala', 'O vidro é espelhado para o lado errado: quem estava preso podia ver.', ['radio', 'batimento']),
      c('Arquivo de amostras', 'sala', 'Os frascos têm data, hora e um primeiro nome. O último ainda está enchendo.', ['goteira', 'relogio']),
      c('Câmara de contenção', 'caverna', 'As marcas de contenção no chão foram apagadas com a mão.', ['metal', 'eletricidade']),
      c('Doca de carga', 'caverna', 'O caminhão está com o motor ligado e sem motorista. A carga bate, com educação, três vezes.', ['portabate', 'metal']),
    ],
    gente: ['pesquisadora', 'segurança do turno da noite', 'estagiário', 'diretor', 'faxineira', 'investigador particular'],
  },
  {
    id: 'castelo', sis: 'd2t', mapa: 'interno', padrao: ['castelo em ruínas', 'm'],
    pal: { castelo: 'm', fortaleza: 'f', torre: 'f', palacio: 'm', reino: 'm', ruina: 'f', ruinas: 'f', forte: 'm', muralha: 'f' },
    nomes: ['de Pedranegra', 'do Rei Cego', 'de Alvorada', 'da Rainha Muda'],
    comodos: [
      c('Ponte levadiça', 'fachada', 'A ponte está baixada e as correntes, partidas. O brasão no portão foi raspado até a pedra.', ['vento', 'metal']),
      c('Salão do trono', 'nave', 'O trono está virado para a parede. As bandeiras balançam sem vento.', ['fogo', 'sussurros']),
      c('Corredor das armaduras', 'corredor', 'Uma das armaduras está empoeirada em todos os lugares, menos na mão da espada.', ['passos', 'metal']),
      c('Biblioteca do mago', 'sala', 'Os livros estão acorrentados às estantes. Um deles puxa a corrente.', ['papel', 'fogo']),
      c('Masmorra', 'caverna', 'As celas estão abertas. Os prisioneiros preferiram ficar.', ['goteira', 'metal']),
      c('Cemitério dos reis', 'cemiterio', 'As coroas de pedra foram retiradas dos túmulos e postas em fila, por tamanho.', ['vento', 'corvo']),
    ],
    gente: ['capitã da guarda', 'bobo da corte', 'mago exilado', 'princesa herdeira', 'carcereiro', 'cavaleiro sem senhor'],
  },
  {
    id: 'taverna', sis: 'd2t', mapa: 'externo', padrao: ['vila de fronteira', 'f'],
    pal: { taverna: 'f', estalagem: 'f', vila: 'f', vilarejo: 'm', aldeia: 'f', cidade: 'f', povoado: 'm', feira: 'f', mercado: 'm', fazenda: 'f' },
    nomes: ['do Javali Manco', 'de Riacho Fundo', 'da Última Vela', 'de Pedra Torta'],
    comodos: [
      c('Estrada da vila', 'floresta', 'Os espantalhos foram virados para a estrada. Um deles usa um anel de verdade.', ['vento', 'corvo']),
      c('Salão da taverna', 'sala', 'O fogo está alto e ninguém fica perto dele. O bardo toca de olhos fechados e não aceita pedidos.', ['multidao', 'fogo']),
      c('Praça do poço', 'fachada', 'O poço foi coberto com uma porta. A porta tem tranca, do lado de baixo.', ['sino', 'vento']),
      c('Templo pequeno', 'nave', 'As oferendas são de comida estragada. A sacerdotisa pede que falem baixo.', ['sino', 'sussurros']),
      c('Celeiro', 'sala', 'O feno está arrumado em ninhos. Os animais se espremem no canto oposto.', ['portabate', 'passos']),
      c('Túneis sob a vila', 'caverna', 'Os túneis são mais novos que a vila e passam embaixo de cada cama.', ['goteira', 'batimento']),
    ],
    gente: ['taverneira', 'ferreiro', 'barda viajante', 'chefe da vila', 'mercador', 'caçador de recompensas'],
  },
];

// Tema: o que está acontecendo. {L} lugar com artigo, {eL} "no lugar", {V} ameaça, {vit} {tes} {sus} {cul} pessoas.
export const TEMAS = [
  {
    id: 'desaparecimento', rx: /desaparec|sumi|some|sequestr|perdid|raptad/, tab: 'Desaparecimentos em série',
    titulos: ['A Última Chamada', 'Ninguém Saiu de Lá', 'Os que Faltam'],
    crime: 'Pessoas somem {eL}, sempre no mesmo horário. {vit} foi {vit.o} últim{vit.o}.',
    verdade: '{cul} entrega as vítimas a {V} em troca de não ser {cul.o} próxim{cul.o}. {vit} descobriu o acordo e por isso foi escolhid{vit.o} antes da hora.',
    prazo: 'A próxima vítima some ao fim da cena seguinte a cada descanso do grupo.',
    pistas: ['Uma lista de nomes com horários ao lado. O último nome é de alguém do grupo.', 'O pertence de {vit}, limpo e dobrado, num lugar onde ninguém o perderia.', 'Um recibo assinado por {cul} na noite de cada desaparecimento.'],
  },
  {
    id: 'culto', rx: /culto|seita|ritual|cerimonia|sacrific|invoca|adorador/, tab: 'Um culto que prepara um ritual',
    titulos: ['A Décima Terceira Voz', 'Vigília', 'O Círculo Aberto'],
    crime: 'Um grupo se reúne {eL} e {vit} foi vist{vit.o} entre eles, já sem responder ao próprio nome.',
    verdade: 'O culto liderado por {cul} quer dar um corpo a {V}. Falta uma peça, e {vit} a escondeu antes de ser levad{vit.o}.',
    prazo: 'O ritual termina quando o grupo falhar em três testes importantes ou descansar duas vezes.',
    pistas: ['Um cântico copiado à mão, com uma palavra riscada em todas as cópias.', 'Uma vela com cabelo de {vit} misturado na cera.', 'Um anel igual ao de {cul}, encontrado onde o círculo foi riscado.'],
  },
  {
    id: 'objeto', rx: /objeto|artefato|amaldicoad|reliquia|livro|espelho|boneca|joia|espada|fita|quadro/, tab: 'Um objeto amaldiçoado que muda de mãos',
    titulos: ['Quem Guarda Não Dorme', 'O Preço da Relíquia', 'De Mão em Mão'],
    crime: 'Um objeto apareceu {eL} e todos os donos acabaram mal. {vit} foi {vit.o} mais recente.',
    verdade: 'O objeto é a âncora de {V}. {cul} sabe disso e o passa adiante para que a dívida nunca seja cobrada.',
    prazo: 'Quem carrega o objeto perde um pouco da própria vontade a cada cena.',
    pistas: ['Uma sequência de donos, de próprio punho, com {vit} no fim.', 'Uma foto antiga em que o objeto já aparece ao lado de {cul}.', 'Uma instrução incompleta de como quebrar a âncora.'],
  },
  {
    id: 'criatura', rx: /monstro|criatura|fera|besta|bicho|ataque|devora|cac[ao]|matou|morto por/, tab: 'Uma criatura que segue um padrão',
    titulos: ['Rastro', 'O que Caça Aqui', 'Fome Antiga'],
    crime: 'Algo ataca {eL} e deixa sempre o mesmo sinal. {vit} foi encontrad{vit.o} com ele.',
    verdade: '{V} não ataca ao acaso: segue um caminho traçado por {cul}, que quer se livrar de alguém sem sujar as mãos.',
    prazo: 'O próximo ponto do padrão é o lugar onde o grupo está dormindo.',
    pistas: ['Um mapa com os ataques marcados. As linhas entre eles formam um símbolo.', 'Uma marca no corpo de {vit} feita antes do ataque.', 'Isca guardada no armário de {cul}.'],
  },
  {
    id: 'pesadelo', rx: /pesadelo|sonho|dorm|alucina|loucura|insoni/, tab: 'Uma epidemia de pesadelos iguais',
    titulos: ['Todos Sonham o Mesmo', 'Sono Raso', 'Não Feche os Olhos'],
    crime: 'Todos {eL} têm o mesmo pesadelo. {vit} não acordou dele.',
    verdade: 'O pesadelo é a porta por onde {V} aprende a forma deste lado. {cul} foi {cul.o} primeir{cul.o} a sonhar e abriu passagem para os outros.',
    prazo: 'Quem dormir durante a missão sonha também e acorda com um detalhe trocado.',
    pistas: ['Desenhos feitos por pessoas diferentes, do mesmo quarto.', 'O remédio que {vit} tomava para não dormir.', 'Uma gravação de {cul} falando durante o sono, em resposta a perguntas.'],
  },
  {
    id: 'morto', rx: /fantasma|assombr|espirito|morto|alma|zumbi|voltou|vinganca|enterrad/, tab: 'Um morto que não aceita ter morrido',
    titulos: ['Ainda Estou Aqui', 'O Lugar à Mesa', 'Depois do Enterro'],
    crime: 'Alguém que morreu continua cumprindo a rotina {eL}. {vit} falou com ele e adoeceu.',
    verdade: 'A morte não foi acidente: {cul} a causou. A culpa e o segredo alimentaram {V}, que agora usa o rosto do morto.',
    prazo: 'A cada noite o morto ocupa o lugar de mais uma pessoa viva.',
    pistas: ['Uma certidão de óbito com a causa corrigida a caneta.', 'Uma carta do morto para {vit}, escrita depois do enterro.', 'A chave que só {cul} poderia ter, no bolso do morto.'],
  },
  {
    id: 'fenda', rx: /membrana|portal|fenda|dimens|outro lado|realidade|passagem/, tab: 'Uma Membrana que enfraquece em um ponto',
    titulos: ['Ponto Fraco', 'A Parede Fina', 'Do Lado de Lá'],
    crime: 'O espaço {eL} não bate com a planta. {vit} mediu a diferença e não voltou.',
    verdade: 'A passagem foi aberta por {cul} para trazer alguém de volta. Quem atravessou foi {V}.',
    prazo: 'A cada cena, um cômodo a mais deixa de obedecer às distâncias.',
    pistas: ['As medições de {vit}, com um número que cresce todo dia.', 'Uma foto do mesmo corredor com uma porta a mais.', 'O nome da pessoa que {cul} tentou trazer de volta.'],
  },
  {
    id: 'segredo', rx: /segredo|conspira|sociedade|politic|governo|assassin|crime|roub|trai|investig/, tab: 'Uma sociedade secreta escondendo o caso',
    titulos: ['Assunto Encerrado', 'O Nome Apagado', 'Quem Paga pelo Silêncio'],
    crime: 'O caso {eL} foi encerrado depressa demais. {vit} reuniu provas do contrário.',
    verdade: '{cul} trabalha para quem lucra com {V} mantida em segredo. O grupo foi chamado para confirmar a versão oficial.',
    prazo: 'A equipe de limpeza chega depois da penúltima cena e apaga tudo o que não foi recolhido.',
    pistas: ['Um relatório com dois parágrafos cobertos de tinta.', 'Um envelope de dinheiro com o nome de {vit} e a palavra “devolvido”.', 'Um número de telefone que {cul} atende em outra voz.'],
  },
];

export const PESSOAS = {
  op: {
    f: ['Helena', 'Marina', 'Dalva', 'Ivone', 'Beatriz', 'Lúcia', 'Rosana', 'Tereza', 'Camila', 'Noêmia', 'Jussara', 'Elisa', 'Conceição', 'Yara', 'Solange', 'Raquel'],
    m: ['Otávio', 'Rubens', 'Caetano', 'Davi', 'Anselmo', 'Murilo', 'Jonas', 'Valdir', 'Heitor', 'Ícaro', 'Benedito', 'Samuel', 'Tales', 'Aurélio', 'Francisco', 'Nilo'],
    s: ['Prado', 'Farias', 'Alvarenga', 'Queiroz', 'Teles', 'Moura', 'Brandão', 'Siqueira', 'Lacerda', 'Vilela', 'Nakamura', 'Barreto', 'Assunção', 'Peixoto', 'Rezende', 'Fontoura'],
  },
  d2t: {
    f: ['Isolda', 'Maeve', 'Runa', 'Sigrid', 'Ysolt', 'Nerina', 'Talia', 'Brenna', 'Odalys', 'Freda', 'Kaira', 'Elowen'],
    m: ['Aldric', 'Borin', 'Cedric', 'Dorvan', 'Eamon', 'Garrick', 'Hrolf', 'Lothar', 'Osric', 'Torvin', 'Ulric', 'Wendell'],
    s: ['Pedranegra', 'Mãofria', 'do Vau', 'Corvalto', 'Cinzamor', 'Barbarruiva', 'de Riofundo', 'Lança-Curta', 'Folhamansa', 'Meia-Noite', 'Quebra-Gelo', 'da Colina'],
  },
};
export const JEITO = ['fala baixo e olha sempre para a porta', 'responde antes de a pergunta terminar', 'ri nos momentos errados', 'não solta o objeto que tem na mão', 'corrige detalhes sem importância', 'trata todos como velhos conhecidos', 'evita dizer o nome do lugar', 'conta a mesma história duas vezes, com finais diferentes', 'nunca se senta', 'oferece café e não bebe'];
export const APARENCIA = ['olheiras fundas e roupa bem passada', 'mãos manchadas de tinta', 'um casaco grande demais', 'uma cicatriz fina no queixo', 'cabelo preso às pressas', 'os sapatos cobertos de barro seco', 'óculos remendados com fita', 'um relógio parado no pulso', 'a voz rouca de quem não dormiu', 'um lenço que não tira do pescoço'];

export const PAPEIS = {
  vit: { nome: 'Vítima', segredo: ['Deixou uma cópia do que descobriu escondida no próprio quarto.', 'Sabia que seria {o} próxim{o} e se despediu sem que ninguém notasse.'] },
  tes: { nome: 'Testemunha', segredo: ['Viu tudo e mentiu à autoridade local, por medo.', 'Reconheceu a voz que chamava, mas não quer dizer de quem era.'] },
  sus: { nome: 'Suspeito', segredo: ['É inocente. Esconde uma dívida que {o} faz parecer culpad{o}.', 'Tentou impedir o que aconteceu e falhou. Não confia em mais ninguém.'] },
  cul: { nome: 'Responsável', segredo: ['Acredita que está protegendo a todos.', 'Já tentou parar uma vez. O preço foi alguém que amava.'] },
  ali: { nome: 'Aliado', segredo: ['Trabalha para quem mandou o grupo e tem ordem de voltar com um relatório.', 'Perdeu alguém aqui e vai atrás de vingança, mesmo que estrague o plano.'] },
};

// como cada elemento contamina a descrição de uma cena
export const CLIMA = {
  sangue: ['Há um gosto de ferro no ar.', 'O calor é de corpo, não de clima.', 'As manchas na parede parecem mais frescas a cada olhada.'],
  morte: ['A poeira cai devagar demais.', 'Tudo que é de madeira envelheceu mais do que deveria.', 'Os relógios marcam horas diferentes, todas no passado.'],
  conhecimento: ['Quem lê qualquer coisa aqui sente que já leu antes.', 'Há letras gravadas onde ninguém alcançaria.', 'O silêncio parece esperar uma resposta.'],
  energia: ['Os pelos do braço se levantam.', 'As cores tremem nas bordas.', 'Os aparelhos ligam e desligam no ritmo de uma respiração.'],
  medo: ['Ninguém consegue dizer o que há de errado, e todos sentem.', 'As sombras estão no lugar certo, mas no tamanho errado.', 'Cada um do grupo ouve o próprio nome.'],
};
// o mesmo, para mesas sem aparelhos nem luz elétrica
export const CLIMA_D2T = {
  sangue: ['Há um gosto de ferro no ar.', 'O calor é de corpo, não de clima.', 'As feras da região se calaram todas ao mesmo tempo.'],
  morte: ['A poeira cai devagar demais.', 'O frio gruda o metal na pele.', 'Tudo que é de madeira envelheceu mais do que deveria.'],
  conhecimento: ['As runas acendem quando alguém mente.', 'Há letras gravadas onde ninguém alcançaria.', 'Quem lê qualquer coisa aqui sente que já leu antes.'],
  energia: ['Os pelos do braço se levantam.', 'O ar tem gosto de tempestade.', 'Pequenos objetos flutuam a um dedo do chão.'],
  medo: ['As tochas iluminam menos do que deveriam.', 'As sombras chegam um passo antes de seus donos.', 'Cada um do grupo ouve o próprio nome.'],
};
// só os elementos que existem no RPGzitos (renderer/rpg/op/rules.js); valem para os dois sistemas
export const ELEMENTOS = [['sangue', 'Sangue', '#c3202a'], ['morte', 'Morte', '#8d9a8c'], ['conhecimento', 'Conhecimento', '#d8a823'], ['energia', 'Energia', '#a63fd0'], ['medo', 'Medo', '#d5dbe6']];
// até a 0.3 o Studio tinha cinco elementos próprios: o que foi salvo com eles passa para o mais parecido
const ANTIGOS = { sombra: 'medo', fogo: 'sangue', gelo: 'morte', natureza: 'sangue', arcano: 'conhecimento' };
export const elementoAtual = (el) => ANTIGOS[el] || el;
export function atualizarMissao(m) {
  if (m.op?.elemento) m.op.elemento = elementoAtual(m.op.elemento);
  if (ANTIGOS[m.elemento]) { m.elemento = ANTIGOS[m.elemento]; m.elNome = ELEMENTOS.find(([id]) => id === m.elemento)[1]; }
  for (const a of m.ameacas || []) if (a.ficha?.el) a.ficha.el = elementoAtual(a.ficha.el);
  return m;
}
export const ELEM_RX = {
  sangue: /sangue|carne|fome|dor\b|furia|obsess|violen/, morte: /morte|morto|tempo|cadaver|podre|velh|cinza|lodo|enterr/, conhecimento: /conhecimento|livro|segredo|sigilo|biblioteca|palavra|simbolo|pesquisa/,
  energia: /energia|eletric|caos|luz|radio|tecnolog|raio|sinal|computador|celular/, medo: /medo|pesadelo|pavor|terror|sonho/,
};
export const ELEM_RX_D2T = {
  sangue: /sangue|carne|fome|furia|violen|fogo|chama|queim|dragao|fera|animal|lobo/, morte: /morte|morto|cadaver|podre|velh|cinza|enterr|gelo|neve|inverno|frio|esquelet|espectro/, conhecimento: /conhecimento|livro|segredo|biblioteca|simbolo|magi|mago|runa|golem|homunculo|feitic|arcan/,
  energia: /energia|caos|luz|raio|tempestade|cristal|vulc|magma/, medo: /medo|pesadelo|pavor|terror|sonho|sombra|treva|escur|demonio|imp\b|fantasma/,
};
