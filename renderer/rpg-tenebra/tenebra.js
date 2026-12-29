{
/* ================== DADOS DO SISTEMA ================== */
const DISP=[['f','Fôlego','correr · pular · brigar'],['e','Equilíbrio','atirar · dirigir · desviar'],['r','Raciocínio','pensar · investigar · construir'],['l','Lucidez','convencer · lembrar · enganar']];
const DN=Object.fromEntries(DISP.map(d=>[d[0],d[1]]));
const MAXG=5;
const CERNES={
 imperador:{n:'O Imperador',g:7,itens:'2 Contatos · 1 Treco · 1 Arma'},
 torre:{n:'A Torre',g:2,itens:'5 Contatos · 1 Tralha Orgânica · 1 Arma'},
 tolo:{n:'O Tolo',g:5,itens:'1 Contato · 5 Tralhas variadas · 1 Treco · 1 Arma'},
 eremita:{n:'O Eremita',g:2,itens:'1 Contato · 6 Trecos · 1 Mochila de Antes do Fim do Mundo · 1 Arma'},
 diabo:{n:'O Diabo',g:4,itens:'2 Contatos · 1 Tesouro · 1 Treco · 1 Arma'},
 mundo:{n:'O Mundo',g:3,itens:'1 Contato · 3 Tralhas Mecânicas · 1 Biosucata · 1 Arma'}
};
const ESTIRPES={
 pele:{n:'Pele Lisa',fixos:['Nenhum traço fixo.'],dpos:6,
  pos:[['Ceticismo Seletivo','Vantagem para descobrir se alguém está mentindo.'],['Desenrola Carretel','1 Vantagem para se orientar pelo sol, estrelas ou referências; 2 Vantagens em ambientes urbanos.'],['Punk o Diabo Amassou','Vantagem (ou impõe Desvantagem) contra qualquer tentativa de intimidação contra você.'],['O Que Ninguém Sabe, Ninguém Estraga','Vantagem para lembrar como era o passado e ao estudar documentos antigos.'],['A Esperança é a Última que Morde','Quando for o último personagem consciente, recupera 1 Gota numa Disposição à escolha.'],['O Conto do Camelô Meliante','Vantagem em Testes de Lucidez para negociar.']],
  neg:[['Demasiadamente Humano','Desvantagem para entender intenções de Amortais, Robotas e Mutados.'],['Aquele Mal do Passado','Distrai-se fácil: Desvantagem em Testes de Busca.'],['Bate-queixo','Diante de um horror inédito, Teste de Lucidez ou Desvantagem em tudo até ser confortado.'],['Rivotreta','Prazo não cumprido: Teste de Lucidez; se falhar, fracassos em Raciocínio e Lucidez custam 2 Gotas até o dia seguinte.'],['Mimadinho','Descanso Sossegado em lugar desconfortável exige Teste de Lucidez; se falhar, perde 1 Gota e recupera só metade.'],['De Ruim a Pior','Barra de Feridas com 5 caixas em vez de 6.']]},
 mutado:{n:'Mutado',fixos:['Não recebe bolhas de Intoxicação por contato com áreas intoxicadas.'],dpos:3,
  pos:[{n:'Festa Estranha com Gente Esquisita',d:'Sua mutação é bizarra até para outros mutados. Role mais 1d3 para definir o quão estranho você é.',k:1,sub:[['Carai, Borracha!','Gastando 1 Gota de Fôlego, você pode realizar uma ação se esticando, encolhendo ou alterando seu formato geral. Os limites são resolvidos pelo mestre.'],['Mitose','Ao ficar parado por 1 hora e gastar 1 Gota em cada Disposição (ou receber Fadiga numa Disposição sem Gotas), você se divide em dois corpos idênticos, ambos sob seu controle. Depois de 1 hora, o corpo original derrete e o novo permanece como você. Gastando 1 Gota de Fôlego, o efeito dura mais 1 hora (máximo de 3 Gotas de Fôlego).'],['Metamorfose Ambulante de Kafka','Concentrando-se por 1 minuto e gastando 1 Gota em qualquer Disposição, você muda sua aparência por 1 hora. Gastando 1 Gota de Lucidez, a transformação dura mais 1 hora (máximo de 3 Gotas de Lucidez). O mestre pode pedir Testes Livres se você quiser imitar alguém.']]},
   {n:'O Que Otário Tem Mais',d:'Você tem membros funcionais adicionais. Role mais 1d3 para definir o que você tem de sobra.',k:1,sub:[['Mais dedos','Vantagem em Testes de Equilíbrio que envolvam trabalhos delicados. Você também pode usar mais anéis.'],['Um braço a mais','Você pode fazer 1 ataque adicional com o terceiro braço, mas aí todos os ataques do seu turno têm Desvantagem. Também segura mais coisas, escala com mais facilidade, faz malabares com várias bolinhas…'],['Dois joelhos em cada perna','Você pula bem mais alto e cai de alturas bem maiores.']]},
   {n:'O Moreau Só é Doutor se Tiver Doutorado',d:'Você tem características animalescas. Role mais 1d3 para definir o que você tem de muito certo.',k:1,sub:[['Lagartixa','Escala paredes como se estivesse andando normalmente. Se tentar alguma insanidade, o mestre decide se precisa de Teste.'],['Mosca','Enxerga em 360 graus: 2 Vantagens para perceber qualquer emboscada, e pode agir a qualquer momento do combate, ignorando a regra de Iniciativa.'],['Traça','Atravessa qualquer matéria sólida na dentada. O mestre decide se precisa de Teste, conforme o material, a pressa e a distância a cavar.']]}],
  neg:[['Duas Cabeças Pensam Melhor Do Que Uma','Uma segunda face com mentalidade própria, interpretada por outro jogador.'],['Entranhas Largas','Ao acordar de Descanso Sossegado, Desvantagem em tudo até consumir algo que recupere Gotas.'],['Colírio Aos Olhos','Desvantagem em Lucidez para boa impressão; 2 Desvantagens para seduzir.'],['Exoanemia','Não pode instalar Biosucatas: se tentar, recebe 5 bolhas de Intoxicação.'],{n:'Todo Errado',d:'Role 2d6 na tabela e anote as duas peculiaridades. Se tirar o mesmo resultado, role de novo.',k:2,sub:[['Pungente','Você tem um cheiro… peculiar. É bem fácil te perceber, perseguir ou achar: quem tenta tem uma ou mais Vantagens no Teste.'],['Parrudo','Ataques de Curta ou Longa Distância contra você têm Vantagem.'],['Nanico','Desvantagem ao atacar alvos fora da sua Casa de Distância.'],['Desajeitado','Desvantagem para correr, pular ou escalar; Iniciativa sempre 1.'],['Levinho','Desvantagem em Ataques Desarmados, Corpo a Corpo e em Testes de Fôlego para evitar ser movido contra a vontade.'],['Instável','Ao fracassar, perde Gotas em outra Disposição (1d6: 1–3 a de cima, 4–6 a de baixo).']]},['Estrangeiro da Cogulândia','Fungo: Desvantagem em frio ou seco extremo e em Raciocínio com Gotas de Raciocínio ímpares.']]},
 amortal:{n:'Amortal',fixos:['Não recebe bolhas de Intoxicação por contato com a Tenebra.','Não desmaia: não rola Chance de Desmaio ao receber Traumas.'],dpos:6,
  pos:[['Quem Não É Visto Não É Lembrado','Vantagem para se esconder no escuro ou na penumbra.'],['O Olho Que Quase Tudo Vê','Nenhuma Desvantagem para enxergar no escuro ou na penumbra.'],['O Amigo do Meu Inimigo','Fantoches só te atacam se você atacar primeiro.'],['Manda Quem Pode','Teste de Lucidez para controlar uma ação de um Fantoche visível; se falhar, nunca mais nele.'],['Mau Presságio','Sente calafrios quando a Tenebra ou um Fantoche está perto.'],['Carcaça','O primeiro ataque de cada oponente contra você tem Desvantagem.']],
  neg:[['Capenga','Ao tomar 5+ Feridas na mesma rodada, Teste de Fôlego ou perde uma parte do corpo.'],['O Pesadelo do Boticário','Fede a carniça: Desvantagem social com Peles Lisas e Mutados a menos de 5 m.'],['Miooooolos','Recupera metade das Gotas com comida comum; cérebros frescos dão 3 Gotas. Perde 1 Gota por dia sem cérebro.'],['Amigo do George André','Lento: não corre, trocar de Casa de Distância toma a ação toda, sem Pernadas.'],['Cliente Favorito','Sem uma dose de droga da Tenebra por dia, não recupera Gotas naquele dia.'],['Nada Mudou','Em contato com a Tenebra, Teste de Raciocínio ou ataca a criatura mais próxima por 1d6 rodadas.']]},
 robota:{n:'Robota',fixos:['Não recebe Traumas nem Intoxicação por superaquecimento de Biosucatas (mas recebe Murphys).','Cura 1 bolha de Intoxicação ao consumir uma Garrafa de Óleo.','Pode fazer atividades leves durante o Descanso Sossegado.'],dpos:6,
  pos:[['Quem Tem Peito de Aço Não Usa Colete','Proteção de 2 caixas que pode quebrar e ser reparada, mas não sai do corpo.'],{n:'O Que Os Olhos Não Veem',d:'Você tem sensores embutidos. Além das utilidades óbvias, tem Vantagem em Testes em que eles sejam relevantes. Role 1d2 (ímpar ou par) para definir seus sensores.',k:1,sub:[['Sensores 1','Visão Térmica, Microfone de Longa Distância, Visão Microscópica e Radar (movimento a grandes distâncias).'],['Sensores 2','Visão Infravermelho, Visão Telescópica, Sensor Químico e Raio-X.']]},{n:'Traquitana',d:'Você tem equipamentos embutidos. Além das utilidades óbvias, tem Vantagem em Testes em que eles sejam relevantes. Role 1d2 (ímpar ou par) para definir seus equipamentos.',k:1,sub:[['Equipamentos 1','Ventosas de Escalada, Pé de Cabra, Lanterna Bioluminescente e Gerador de Cortina de Fumaça.'],['Equipamentos 2','Lançador de Rede, Maçarico, Soldador e Reboque com cabo e gancho.']]},['Doido É Quem Fica','O que te mantém vivo fica numa cápsula móvel encaixada no corpo. Com uma ação, você se destaca e foge; voltar custa outra ação. Se o corpo for destruído, um novo custa 30 Tralhas Mecânicas, 15 Sintéticas, 5 Orgânicas e 1 semana de um profissional. Até lá: Barra de Feridas com 1 caixa, no máximo 2 Gotas por Disposição e, em combate, só move ou age por rodada.'],['Mini Me','Uma parte do corpo é destacável, móvel, tem todos os seus sentidos e serve de drone de exploração (precisa estar ligada a você de alguma forma). Se for destruída, sua Barra de Feridas fica com 4 caixas até alguém construir outra: 10 Tralhas Mecânicas, 5 Sintéticas, 5 Orgânicas e 3 dias de trabalho.'],['Turbo','Gastando 1 Gota em cada Disposição (ou recebendo Fadiga numa Disposição sem Gotas), você ganha uma ação extra num combate.']],
  neg:[['O Percussionista Involuntário','Barulhento: impossível se esconder a menos de 20 m de alguém.'],['Insensível','O mestre marca suas Feridas, Traumas e Intoxicação em segredo; tocar algo frágil exige Teste de Lucidez.'],['Calhambeque','Precisa de ajuste diário com 1 Tralha Mecânica, ou não ganha Vantagens.'],['Ergonomia Experimental','Corpo grande e não humanoide: terreno ruim custa 1 Gota de Fôlego ou a ação toda.'],['Azimute de Asimov','Teste de Lucidez antes de atacar Peles Lisas, Mutados ou Amortais.'],['Tic Tic Tic Tic','Ao receber o Trauma fatal, explode causando 3 Feridas a todos na mesma Casa.']]}
};
const INTOX={
 pele:['Cansaço, lábios pálidos, olheiras, febre, calafrios, sudorese.','Fadiga e pequenas bolhas de pus pelo corpo.','Vômito, diarreia, olhos e pele amarelados, cabelo caindo.','Olhos e pele muito amarelados ou esverdeados, cabelo caindo, gengivas sangrando.'],
 mutado:['Sintomas de Pele Lisa, com palidez na pele.','Sintomas de Pele Lisa, pele ainda mais pálida e veias escuras aparentes.','Vômito, diarreia, olhos e pele amarelados, cabelo caindo.','Olhos e pele muito amarelados ou esverdeados, cabelo caindo, gengivas sangrando.'],
 amortal:['Indetectável.','Indetectável.','Pele frágil descolando dos músculos; todos os pelos caem.','Líquido escuro e fedorento escorre por todos os orifícios.'],
 robota:['Como Pele Lisa, só visível em partes orgânicas aparentes.','Como Pele Lisa nas partes orgânicas; rangidos baixos e constantes.','Como Pele Lisa nas partes orgânicas; ferrugem se espalhando.','Como Pele Lisa nas partes orgânicas; vazamento de óleo e outros fluidos.']
};
const SINAS={
 '':['Sem Sina',''],
 arriscadio:['Arriscádio','Tirou 6: +2 Feridas no oponente. Tirou 1: você recebe 1 Ferida.'],
 jumbo:['Jumbo','Ataque com 1, 2 ou 3 Desvantagens causa +1, +2 ou +3 Feridas.'],
 fogareu:['Fogaréu','Tirou 6: o oponente pega fogo e recebe 1 Ferida ao fim de cada turno até gastar uma ação para apagar.'],
 livreleve:['Livreleve','Tirou 6: pode fazer um segundo ataque com Desvantagem.'],
 gancho:['Gancho','Tirou 6: desarma o oponente.'],
 salinizada:['Salinizada','Tirou 6: o alvo não pode atacar no próximo turno dele.'],
 gruds:['Gruds','Tirou 6: o alvo não pode se mover no próximo turno dele.'],
 plantayoneta:['Plantayoneta','Se não usar seu movimento no turno, Vantagem no primeiro ataque do turno seguinte.'],
 iradologia:['Iradologia','Tirou 6: Vantagem no próximo ataque contra o mesmo oponente.'],
 modularas:['Modularás','Use o movimento para trocar o Módulo de Distância até o fim do seu próximo turno.']
};
const DIST={corpo:['Corpo a Corpo','f'],curta:['Curta Distância','e'],longa:['Longa Distância','e']};
const BIOS=[['B3r$3rk','+1 num Teste de ataque com arma Corpo a Corpo.'],['Bl4$t','+1 num Teste de ataque com arma de Curta Distância.'],['Gh0$t','+1 num Teste de ataque com arma de Longa Distância.'],['Long Shanks','Se não fizer ação no turno, ganha um movimento adicional.'],['Finishing Rod','Com uma ação, puxa um oponente de Casa adjacente e golpeia Corpo a Corpo.'],['Tendinitium','Se não usar o movimento no turno, ganha uma ação extra para construir um item.'],['Kite','Reflete ao atacante um ataque malsucedido de Curta ou Longa Distância feito contra você.'],['Steel Jaw 333','+1 em Testes de Lucidez para intimidar no próximo minuto.'],['Xst Xght [X=fi]','Seu próximo Ataque Desarmado causa +1 Ferida.'],['Saxofone de Ouro','+1 em Raciocínio para tocar instrumentos no próximo minuto.'],['Earqualizador','+1 em Raciocínio para ouvir algo no próximo minuto.'],['Eye Calica','+1 em Raciocínio para ver algo no próximo minuto.'],['Hellfire','Põe em chamas uma Casa de Distância adjacente por 5 rodadas.'],['Polaródio','Registra e imprime tudo o que você vê no momento em que aciona.']];
const MURPHY={3:['Maldito Atrito','Implante em contato com terra ou areia: 1 Ferida.'],4:['Hidrofobia','Contato com água: 1 Ferida.'],5:['Samba-canção','Falhou num Teste com o implante: fica inutilizável até reajustar (Raciocínio ou Equilíbrio).'],6:['Sonho do A.A.','Ingerir álcool: 1 Ferida.'],7:['Pesadelo do A.A.','O implante só funciona alcoolizado; mais de 24 h sóbrio, perde as propriedades.'],8:['Rói-Rói','Range: Desvantagem em Equilíbrio para não ser ouvido.'],9:['Vendo Bicho','Após qualquer Teste de Fôlego: alucinações e Desvantagem em Raciocínio por 1 h.'],10:['Girassol','Todos os seus cabelos crescem incolores.'],11:['Larica','Mais de 6 h sem comer: Teste de Lucidez ou desmaia.'],12:['Continue a Nadar','Golpeado com sucesso: perde as memórias da última hora.'],13:['Flocos de Arroz','Golpeado com sucesso: Teste de Equilíbrio ou +1 Ferida.'],14:['Temperamental','Emoções fortes: Teste de Fôlego ou desmaia.'],15:['Canário','Assobia ao falar e não consegue mentir.'],16:['Retinopatia','O implante infeccionou: você fica cego.'],17:['Infernalha','Falhou em Fôlego: o implante explode, 3 Feridas em você e em quem estiver perto.'],18:['Terminal','Toxina letal: você tem 24 horas de vida.']};
const ESTILOS=[
 ['Brigadeiro',[['Batedeira','Ao acertar um Ataque Desarmado, role um segundo ataque sem gastar Gotas se fracassar; acertando, pode tentar um terceiro e último. Três acertos seguidos: +1 Gota de Fôlego.'],['Cobertura Especial','Se o primeiro ataque contra você num combate falhar, +1 Gota de Fôlego. Se acertar, você pode gastar 1 Gota de Fôlego para fazê-lo falhar.'],['Prestígio','Ao deixar um oponente desmaiado com Ataque Desarmado, os outros oponentes na sua Casa de Distância têm Desvantagem para te atacar até o fim do combate.']]],
 ['Chef Gourmet',[['Sauce','Sabe montar +3 Trecos das listas Gororobas e Comidas e Garrafadas. Trecos que recuperam Gotas montados por você são "Gourmet": +1 Gota.'],['Hmmm Vidro','Uma vez por Descanso Sossegado, come uma Tralha e recupera 1 Gota. Mordidas causam +1 Ferida em Ataques Desarmados. Suprimento Podre, Vitamina F e Batida de Blackout não te dão Intoxicação.'],['Pesadelo na Cozinha','Trecos que curam Feridas montados por você são "Gourmet": além do efeito normal, curam 1 Ferida na hora.']]],
 ['Cheiro de Graxa',[['Tapa na Lataria','1 minuto e Teste de Raciocínio: o próximo Teste da Máquina com Diesel tem Vantagem (fracasso não gasta Gota de Suor); só revisa de novo após um Tranco. Vantagem ao Atacar por Dentro e por Fora.'],['Eles Implicam com Qualquer Parada','Teste de Raciocínio recupera 1 Tranco de uma Máquina. Instala Espancachoque, Espeto de Barbeiro e Exochassi sem gastar Raciocínio. Dentro da Máquina, o piloto tem Vantagem nos Testes com Diesel.'],['Lágrimas Negras','Em 1 hora, transforma 1 Gota de Diesel do tanque em Diesel Estrangeiro.']]],
 ['Mártir de Sarjeta',[['Escudo de Fé','No início do combate, sem gastar ação, usa uma Tralha como escudo: 1 caixa de Proteção que quebra quando preenchida (soma com Proteções). Aliados na sua Casa têm Vantagem na Chance de Desmaio.'],['O Irmão que Eles Nunca Tiveram','Teste de Equilíbrio para tomar por um aliado da sua Casa um golpe (sem perder Gotas se falhar). Aliado desmaiado ou morto na sua Casa: Vantagem nos seus ataques. Vantagem nas suas Chances de Desmaio.'],['Sobrevivendo no Inferno','Uma vez por Descanso Sossegado, anula um ataque que lotaria sua Barra e causaria Trauma: nada de Feridas, Traumas ou Intoxicação dele.']]],
 ['Nerd Tático',[['Conhecimento Teórico','Errou com arma de Longa Distância: gaste 1 Gota de Raciocínio para a arma não levar estrago por isso. Acerto com 6: +1 Gota de Raciocínio.'],['Memória Muscular','Sem Gotas de Equilíbrio, ataca com Longa Distância usando Raciocínio. +1 Gota de Raciocínio extra após Descanso Sossegado.'],['Instrutor de Tiro','Aliados na sua Casa atacam com Longa Distância com Vantagem; se acertarem, você recupera 1 Gota de Raciocínio.']]],
 ['Nômade Sucateiro',[['Rei das Migalhas','Sabe montar +3 Trecos à escolha. Vantagem em Raciocínio para vasculhar.'],['Os Monstros que Espreitam na Estrada','Vantagem (sem perder Gotas se falhar) para rastrear Mutantes, Constructos, Fantoches ou Bestas. Vantagem nos ataques contra quem você rastreou.'],['Tirar Leite de Pedra','Vasculhou com sucesso mas não gostou do achado: gaste 1 Gota de Raciocínio para rerrolar, quantas vezes puder.']]],
 ['Pistoleiro',[['Solo','Vantagem com Curta Distância contra oponente desarmado ou de Corpo a Corpo; 3 Vantagens se vocês dois forem os únicos de pé.'],['Três Homens em Conflito','Derrubou um oponente com Curta Distância: ataca outro. Derrubou também: +2 Gotas de Equilíbrio.'],['Sopra Fumaça','Se atacou com Curta Distância no combate, +1 Gota de Equilíbrio quando ele acabar.']]],
 ['Punkstar',[['Punk Nasce Torto Nunca se Endireita','Com uma ação, grita: até seu próximo turno, aliados que te ouvem podem rerrolar um resultado 1 (o novo fica, mesmo se for 1).'],['O Punk Nunca Morre','Uma vez por Descanso Sossegado, quando um ataque lota a Barra e dá Trauma, faz 1 ação no fim do turno do oponente (com Vantagem, sem perder Gotas) antes do Teste de Desmaio.'],['Antes Mal Acompanhado do Que Só','Ao sair de um show, leva até 3 Groupies que obedecem ordens que não os firam diretamente.']]],
 ['Ronin de Rua',[['Criatura de Hábito','Com uma rotina de 3+ afazeres diários: Vantagem em Raciocínio para se localizar e detectar ameaças, e em Fôlego ou Equilíbrio para superar o terreno. Quebrou a rotina: 1 semana para voltar.'],['A Alma por Trás da Lâmina','Uma vez por Descanso Sossegado, medita 1 h e escolhe uma Disposição: 1 sucesso automático nela até o fim do dia, sem rolar nem gastar Gotas.'],['Andarilho Intransponível','Com arma Corpo a Corpo, ao finalizar um oponente ataca outro com Vantagem; finalizando, ataca um terceiro com 2 Vantagens.']]],
 ['Trecocânico',[['Destruição Produtiva','Sabe montar +6 Trecos de Conveniências do Sobrevivente. Desmonta Trecos sem gastar Gota.'],['Quem Sabe Faz ao Vivo','Trecos de 2 tipos de Tralha podem ser feitos com só um dos tipos da receita. Vantagem para inventar Trecos.'],['Bugiganga','Cria Bugigangas (3 Tralhas Mecânicas, uso único): sucesso automático num Teste. Em combate, monta qualquer Treco que conhece em 1 ação.']]]
];
/* receita: M mecânica, S sintética, O orgânica, X qualquer · dur: número ou 0 = uso único */
const TRECOS=[
 ['Armadilha de Urso','Conveniências',0,'MMM','Plantada numa Casa de Distância: quem entrar faz Teste de Equilíbrio ou recebe 3 Feridas e fica preso até passar em Fôlego ou Equilíbrio.'],
 ['Bomba','Conveniências',0,'MMSSO','Arremessada em qualquer Casa de Distância: 1 Ferida em todos que estiverem lá.'],
 ['Compartimento Secreto','Conveniências',1,'MOOO','Recipiente disfarçado: notar exige Raciocínio com Desvantagem; abrir, Equilíbrio com Desvantagem.'],
 ['Coquetel Molotov','Conveniências',0,'SSO','Arremessado numa Casa adjacente: ela fica Em Chamas por 3 rodadas.'],
 ['Corda','Conveniências',1,'OO','5 metros, aguenta uma pessoa.'],
 ['Encaixe Para Baioneta','Conveniências',0,'MMSS','Une duas armas (uma Corpo a Corpo): soma os Módulos, fica com uma das Sinas e a menor durabilidade.'],
 ['Escada Dobrável','Conveniências',3,'MOOO','Escada portátil de 6 metros.'],
 ['Furadeira','Conveniências',2,'MMMSO','Fura superfícies.'],
 ['Gazuas','Conveniências',3,'MMM','Abre um ponto trancado com Teste de Equilíbrio.'],
 ['Lançador de Gancho de Escalada','Conveniências',3,'MMMSS','Dispara 30 m de corda com gancho para escalar.'],
 ['Lançador de Rapel','Conveniências',3,'MMSSO','Rapel para descer ou escalar grandes alturas.'],
 ['Lançador de Rede','Conveniências',1,'MSSOO','Prende um alvo numa Casa adjacente até ele passar em Fôlego.'],
 ['Lanterna Bioluminescente','Conveniências',0,'MSOOOO','Ilumina escuridão ou penumbra por 1 hora.'],
 ['Maçarico','Conveniências',3,'MSOO','Acende chamas e corta metais.'],
 ['Marreta','Conveniências',5,'MMMMSS','Quebra objetos. Como Arma Improvisada causa 2 Feridas.'],
 ['Mochila Grande','Conveniências',3,'MSSSSS','+8 bolsos. 1 estrago quando o inventário lota. Fadiga em Fôlego ou Equilíbrio carregando ela: 2 Feridas.'],
 ['Mochila Pequena','Conveniências',3,'MSSSS','+4 bolsos. 1 estrago quando o inventário lota. Fadiga em Fôlego ou Equilíbrio carregando ela: 1 Ferida.'],
 ['Pé de Cabra','Conveniências',5,'MMMMMS','Alavanca para forçar objetos. Como Arma Improvisada causa 2 Feridas.'],
 ['Pedra de Amolar','Conveniências',3,'MMMOOO','Vantagem no próximo ataque de uma arma Corpo a Corpo.'],
 ['Proteçãozinha','Conveniências',2,'MSS','+1 caixa de Proteção; inútil quando preenchida, até usar Fita Reparadora. Uma Proteção por vez.'],
 ['Proteção','Conveniências',4,'MMSSSS','+2 caixas de Proteção; quando as duas enchem, perde 1 uso até a Fita Reparadora. Uma Proteção por vez.'],
 ['Ventosas de Escalada','Conveniências',3,'MSOOO','Vantagem em Fôlego para escalar.'],
 ['Conjunto de Costura','Conjuntos de Construção',4,'SSO','Ao montar um Treco, substitui 1 Tralha Sintética (o conjunto leva 1 estrago).'],
 ['Conjunto de Ferramentas','Conjuntos de Construção',4,'MMS','Ao montar um Treco, substitui 1 Tralha Mecânica (o conjunto leva 1 estrago).'],
 ['Conjunto Herbalista','Conjuntos de Construção',4,'SOO','Ao montar um Treco, substitui 1 Tralha Orgânica (o conjunto leva 1 estrago).'],
 ['Fita Reparadora','Manutenção de Equipamentos',0,'SSSS','Tira todos os estragos de um item (não serve em Uso Único nem em itens De Antes do Fim do Mundo).'],
 ['Garrafa de Óleo','Manutenção de Equipamentos',0,'MOO','+1 Gota de Óleo numa Biosucata.',{oleo:1}],
 ['Remendinho','Manutenção de Equipamentos',0,'SS','Tira 2 estragos de um item (não serve em Uso Único nem em itens De Antes do Fim do Mundo).'],
 ['Suprimento Podre','Gororobas',0,'XX','+2 Gotas e 1 bolha de Intoxicação. Fora de combate.',{g:2,intox:1}],
 ['Vitamina F','Gororobas',0,'XXX','Cura 1 Ferida e dá 2 bolhas de Intoxicação. Fora de combate.',{fer:-1,intox:2}],
 ['Batida de Blackout','Gororobas',0,'XXXXX','3 Vantagens no próximo Teste; depois, Teste de Fôlego ou 1 bolha de Intoxicação e desmaia até um Descanso Sossegado.'],
 ['Bagana','Comidas e Garrafadas',0,'OO','+1 Gota. Fora de combate.',{g:1}],
 ['Refeição','Comidas e Garrafadas',0,'OOOO','+3 Gotas. Fora de combate.',{g:3}],
 ['Biotônico','Comidas e Garrafadas',0,'SSOOOO','3 Vantagens no próximo Teste. Mais de um por dia: 2 bolhas de Intoxicação. Fora de combate.'],
 ['Xarope de Ervas','Comidas e Garrafadas',0,'SSOO','Cura 1 Ferida depois de um Descanso Sossegado.',{fer:-1}],
 ['Remédio Caseiro','Comidas e Garrafadas',0,'SSSOOO','Cura 2 Feridas depois de um Descanso Sossegado.',{fer:-2}]
];
/* d66 do livro: ordem das tabelas de vasculhar */
const D66T=['Armadilha de Urso','Bomba','Compartimento Secreto','Coquetel Molotov','Corda','Encaixe Para Baioneta','Escada Dobrável','Furadeira','Gazuas','Lançador de Gancho de Escalada','Lançador de Rapel','Lançador de Rede','Lanterna Bioluminescente','Maçarico','Marreta','Mochila Grande','Mochila Pequena','Pé de Cabra','Pedra de Amolar','Proteçãozinha','Proteção','Ventosas de Escalada','Conjunto de Costura','Conjunto de Ferramentas','Conjunto Herbalista','Fita Reparadora','Garrafa de Óleo','Remendinho','Suprimento Podre','Vitamina F','Batida de Blackout','Bagana','Refeição','Biotônico','Xarope de Ervas','Remédio Caseiro'];
const TESOUROS=[
 ['Arma de Antes do Fim do Mundo','De Antes do Fim do Mundo',5,'Como a sua arma, mas causa 3 Feridas. Não se repara com Fita Reparadora.'],
 ['Proteção de Antes do Fim do Mundo','De Antes do Fim do Mundo',3,'+3 caixas de Proteção; perde 1 durabilidade quando as três enchem. Uma Proteção por vez.'],
 ['Mochila de Antes do Fim do Mundo','De Antes do Fim do Mundo',3,'+12 bolsos. 1 estrago quando o inventário lota.'],
 ['Cigarro de Antes do Fim do Mundo','De Antes do Fim do Mundo',0,'Tira 1 Gota de Fôlego ou Equilíbrio e dá 2 Gotas de Lucidez ou Raciocínio.'],
 ['Energético de Antes do Fim do Mundo','De Antes do Fim do Mundo',0,'Não perde Gotas nos próximos 3 Testes, nem por Fadiga.'],
 ['Caixa de Ferramentas de Biosucata','Caixas de Ferramentas',0,'Repara uma Biosucata ou, com 6 Tralhas Mecânicas, constrói uma.'],
 ['Caixa de Ferramentas de Material Bélico','Caixas de Ferramentas',0,'Repara uma arma ou, com 6 Tralhas Mecânicas, constrói uma (não as De Antes do Fim do Mundo).'],
 ['Antígeno Amortal','Segundas Chances',0,'Salva da transformação em Fantoche: vira Amortal e rola um traço novo.'],
 ['Drive de Biosucata','Segundas Chances',0,'Transforma um ser de carne em Robota: rola um traço novo.'],
 ['Vacina Tesseract','Segundas Chances',0,'Salva de contaminação letal: vira Mutado e rola um traço novo.'],
 ['Manual de Trecos','Segundas Chances',3,'Ensina a montar 1d3+1 Trecos, sorteados na tabela.'],
 ['Ouro e Brilhantes','Fichas de Poker',0,'Pedras e coisinhas brilhantes para trocar com mercadores.'],
 ['Ficha Vermelha','Fichas de Poker',0,'Compra algo do valor de uma Tralha. Fichas não ocupam bolso.'],
 ['Ficha Amarela','Fichas de Poker',0,'Compra algo do valor de um Treco. Fichas não ocupam bolso.'],
 ['Ficha Preta','Fichas de Poker',0,'Compra algo do valor de um Tesouro. Fichas não ocupam bolso.'],
 ['Esmerilhadeira','Manufatura Complexa',3,'Com 1 Gota de Óleo, corta pedra, metal e madeira. Na primeira vez, Teste de Raciocínio ou 1 Ferida.'],
 ['Extintor de Incêndio','Manufatura Complexa',5,'Apaga o fogo de todas as Casas da Arena. Como Arma Improvisada causa 2 Feridas.'],
 ['Gerador de Cortina de Fumaça','Manufatura Complexa',0,'Fumaça numa Casa por 5 rodadas: atacar de dentro, 1 Desvantagem; de fora para dentro, 2; atravessando, 3.'],
 ['Jaula Portátil','Manufatura Complexa',1,'Jaula de costas para levar uma pessoa. Não vai num inventário com Mochila.'],
 ['Soldador','Manufatura Complexa',3,'Com 1 Gota de Óleo, une metais. Na primeira vez, Teste de Raciocínio ou 1 Ferida.'],
 ['Antídoto','Consumíveis de Manufatura Complexa',0,'Cura 3 bolhas de Intoxicação após Descanso Sossegado e para o Veneno.',{intox:-3}],
 ['Bandagem Engrenada','Consumíveis de Manufatura Complexa',0,'Usada num Descanso, cura 2 Feridas.',{fer:-2}],
 ['Bandagem Remediada','Consumíveis de Manufatura Complexa',0,'Usada num Descanso, cura 4 Feridas.',{fer:-4}],
 ['Banquete','Consumíveis de Manufatura Complexa',0,'+6 Gotas. Fora de combate.',{g:6}],
 ['Galão de Óleo','Consumíveis de Manufatura Complexa',0,'10 Gotas de Óleo para distribuir entre as Biosucatas.',{oleo:10}],
 ['Kit FIK-VIVO','Consumíveis de Manufatura Complexa',0,'Cura até 2 Traumas após uma Folga.',{tr:-2}],
 ['Purgante Pocado','Consumíveis de Manufatura Complexa',0,'Num Descanso Sossegado, tira 1 Fadiga de uma Disposição.',{fad:-1}],
 ['Químico Forte','Consumíveis de Manufatura Complexa',0,'Num Descanso Sossegado, cura 1 bolha de Intoxicação.',{intox:-1}],
 ['Remédios Estimulantes','Consumíveis de Manufatura Complexa',0,'+4 Gotas e 1 bolha de Intoxicação.',{g:4,intox:1}],
 ['Veneno','Consumíveis de Manufatura Complexa',0,'1 bolha de Intoxicação agora e mais 1 a cada 24 h, até tomar o Antídoto.',{intox:1}],
 ['Drogas Depressoras com Tenebra Destilada','Tenebrices Recreativas',0,'+1 Gota de Lucidez e Vantagem em Lucidez por 1 h. Na primeira vez: 1 bolha e desmaia 1 minuto.',{disp:{l:1}}],
 ['Drogas Estimulantes com Tenebra Destilada','Tenebrices Recreativas',0,'+1 Gota de Raciocínio e Vantagem em Raciocínio por 1 h. Na primeira vez: 1 bolha e desmaia 1 minuto.',{disp:{r:1}}],
 ['Tenebra Destilada Pura','Tenebrices Recreativas',0,'+1 Gota de Raciocínio e de Lucidez, Vantagem nos dois por 1 h. Na primeira vez: 2 bolhas e desmaia 1 minuto.',{disp:{r:1,l:1}}],
 ['Chave de Garagem','Automotivos',0,'Garante a Máquina da sua preferência.'],
 ['Galão de Diesel','Automotivos',0,'Enche todas as Gotas de Diesel de uma Máquina.'],
 ['Galão de Diesel Estrangeiro','Automotivos',0,'Enche o Diesel; Testes com Diesel Estrangeiro têm Vantagem.'],
 ['Espancachoque','Automotivos',3,'Grade de espinhos na frente da Máquina: ao causar um Tranco batendo, +1 Ferida em todos os tripulantes do alvo.'],
 ['Exochassi','Automotivos',3,'Reforço de lataria: o primeiro ataque bem-sucedido contra a Máquina no combate não causa Trancos nem Feridas.'],
 ['Espeto de Barbeiro','Automotivos',3,'Arpão operado por dois: sucesso em Equilíbrio causa 3 Trancos (fracasso, 1); contra alvo sem motor, 5 Feridas.'],
 ['Reboque com Cabo e Gancho','Automotivos',3,'Reboca objetos pesados; em cada transtorno no caminho, Teste com Diesel ou o reboque leva 1 estrago.']
];
const CAT=TRECOS.map(t=>({n:t[0],g:t[1],dur:t[2],rec:t[3],d:t[4],fx:t[5],k:'treco'})).concat(TESOUROS.map(t=>({n:t[0],g:t[1],dur:t[2],d:t[3],fx:t[4],k:'tesouro'})));
const findCat=n=>{const s=String(n||'').trim().toLowerCase();return s?CAT.find(c=>c.n.toLowerCase()===s):null};
const ESTILOS_V1=[['Brigadeiro',['Batedeira','Cobertura Especial','Prestígio']],['Chef Gourmet',['Sauce','Hmmm Vidro','Pesadelo na Cozinha']],['Cheiro de Graxa',['Tapa na Lataria','Eles Implicam com Qualquer Parada','Lágrimas Negras']],['Mártir de Sarjeta',['Escudo de Fé','O Irmão que Eles Nunca Tiveram','Sobrevivendo no Inferno']],['Nerd Tático',['Conhecimento Teórico','Memória Muscular','Instrutor de Tiro']],['Nômade Sucateiro',['Rei das Migalhas','Os Monstros que Espreitam na Estrada','Tirar Leite de Pedra']],['Pistoleiro',['Solo','Três Homens em Conflito','Sopra Fumaça']],['Punkstar',['Punk Nasce Torto Nunca se Endireita','O Punk Nunca Morre','Antes Mal Acompanhado do Que Só']],['Ronin de Rua',['Criatura de Hábito','A Alma por Trás da Lâmina','Andarilho Intransponível']],['Trecocânico',['Destruição Produtiva','Quem Sabe Faz ao Vivo','Bugiganga']]];
const XPC=[10,15,20];

/* ================== UTIL ================== */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const d6=()=>1+Math.floor(Math.random()*6);
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const now=()=>new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const DROP='<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 3C14 14 6 22 6 31a14 14 0 0 0 28 0C34 22 26 14 20 3Z"/></svg>';
const CLOUD='<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M16 40c-8 0-12-6-10-12 1-5 6-7 9-6 1-7 8-12 15-9 4-5 13-5 17 1 6-1 12 4 11 10 5 2 6 9 1 13-2 3-6 3-9 3Z"/></svg>';
let toastT;
function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.append(t)}t.textContent=m;t.classList.remove('hidden');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.add('hidden'),3800)}

function blank(){
 return {id:rid(),v:1,criado:Date.now(),nome:'',titulo:'',tituloDisp:'f',estirpe:'',nivel:1,xp:0,cerne:'',
  disp:{f:{g:0,fad:false},e:{g:0,fad:false},r:{g:0,fad:false},l:{g:0,fad:false}},pend:0,
  fer:[0,0,0,0,0,0],ferMod:0,protMax:0,prot:[],intox:0,desmaiado:false,curtos:0,
  bios:[],bolsos:Array.from({length:16},()=>({nome:'',estr:0})),mochila:'',tralhas:{m:0,s:0,o:0},trecos:'',sabe:[],foto:'',maquina:null,
  contatos:Array.from({length:6},()=>({nome:'',util:''})),armas:[{nome:'',dist:'corpo',sina:'',img:'',estr:0,errou:false}],
  habs:[],notas:'',log:[]};
}
function normalize(f){
 const b=blank();const o=Object.assign(b,f||{});
 for(const k of ['f','e','r','l'])o.disp[k]=Object.assign({g:0,fad:false},(f&&f.disp&&f.disp[k])||{});
 while(o.bolsos.length<16)o.bolsos.push({nome:'',estr:0});
 o.tralhas=Object.assign({m:0,s:0,o:0},o.tralhas);
 if(!Array.isArray(o.diario))o.diario=[];
 if(!Array.isArray(o.log))o.log=[];
 if(!f||!Array.isArray(f.sabe)){o.sabe=[];const rest=[];String(o.trecos||'').split('\n').forEach(l=>{const c=findCat(l);if(c&&c.k==='treco'){if(!o.sabe.includes(c.n))o.sabe.push(c.n)}else if(l.trim())rest.push(l)});o.trecos=rest.join('\n')}
 o.habs.forEach(h=>{if(h.desc)return;for(const [n,ps] of ESTILOS)for(const [pn,pd] of ps)if(h.nome===n+' — '+pn)h.desc=pd});
 return o;
}

/* ================== ESTADO ================== */
let fichas=[];let cur=null;let undo=[];
const S=()=>fichas.find(f=>f.id===cur);
const ferMax=f=>clamp(((f.habs||[]).some(h=>/^De Ruim a Pior/.test(h.nome))?5:6)+(+f.ferMod||0),1,10);
function syncFer(f){const m=ferMax(f);while(f.fer.length<m)f.fer.push(0);if(f.fer.length>m)f.fer.length=m;const p=clamp(+f.protMax||0,0,4);while(f.prot.length<p)f.prot.push(false);if(f.prot.length>p)f.prot.length=p}
function snap(){const f=S();if(!f)return;undo.push(JSON.stringify(f));if(undo.length>60)undo.shift()}
function log(f,m){f.log.unshift(now()+' · '+m);if(f.log.length>40)f.log.length=40}
const traumas=f=>f.fer.filter(x=>x===2).length;
const total=f=>DISP.reduce((s,[k])=>s+f.disp[k].g,0);

/* ================== REGRAS ================== */
function fadigaMaior(f,motivo){
 const ord=DISP.map(d=>d[0]).filter(k=>!f.disp[k].fad).sort((a,b)=>f.disp[b].g-f.disp[a].g);
 if(!ord.length)return;const k=ord[0];f.disp[k].fad=true;log(f,'Fadiga em '+DN[k]+' ('+motivo+')');toast('Fadiga em '+DN[k]+': '+motivo);
}
function rollDesmaio(f){
 if(f.estirpe==='amortal')return;const t=traumas(f);if(!t)return;const r=d6();
 if(r<=t){f.desmaiado=true;log(f,'Chance de desmaio: tirou '+r+' (≤'+t+') — DESMAIOU');toast('Desmaiou! (tirou '+r+'). Acorda após um Descanso Curto.')}
 else log(f,'Chance de desmaio: tirou '+r+' (precisava >'+t+') — segue de pé');
}
function addTrauma(f,n,motivo){
 let got=0;for(let i=0;i<n;i++){let j=f.fer.indexOf(0);if(j<0)j=f.fer.indexOf(1);if(j<0)break;f.fer[j]=2;got++}
 if(got){log(f,got+' Trauma(s) ('+motivo+')');rollDesmaio(f)}
}
function addFerida(f,n,motivo){
 let tr=0;
 for(let i=0;i<n;i++){
  const p=f.prot.indexOf(false);if(p>=0){f.prot[p]=true;log(f,'Proteção absorveu 1 Ferida');continue}
  const j=f.fer.indexOf(0);
  if(j>=0){f.fer[j]=1;if(!f.fer.includes(0))fadigaMaior(f,'Barra de Feridas cheia');continue}
  const k=f.fer.indexOf(1);if(k>=0){f.fer[k]=2;tr++}
 }
 log(f,n+' Ferida(s)'+(motivo?' — '+motivo:''));
 if(tr){log(f,tr+' virou(aram) Trauma');rollDesmaio(f)}
}
function curar(f){const j=f.fer.lastIndexOf(1);if(j>=0){f.fer[j]=0;log(f,'Curou 1 Ferida')}else toast('Nenhuma Ferida simples para curar. Traumas só com itens como o Kit FIK-VIVO.')}
function tirarTrauma(f){const j=f.fer.lastIndexOf(2);if(j>=0){f.fer[j]=1;log(f,'Recuperou 1 Trauma');limparMurphy(f)}}
function limparMurphy(f){if(traumas(f)===0&&f.habs.some(h=>h.tag==='murphy')){f.habs=f.habs.filter(h=>h.tag!=='murphy');log(f,'Sem Traumas: Murphys removidas');toast('Todos os Traumas curados: Murphys removidas.')}}
function perderGota(f,k,n=1,motivo){const d=f.disp[k];const p=Math.min(d.g,n);d.g-=p;if(p)log(f,'−'+p+' Gota de '+DN[k]+(motivo?' ('+motivo+')':''));return p}
function ganhar(f,n,motivo){f.pend+=n;log(f,'+'+n+' Gota(s) para distribuir'+(motivo?' ('+motivo+')':''))}
function alerts(f){
 const a=[];const t=traumas(f);
 if(DISP.every(([k])=>f.disp[k].fad))a.push(['dead','Morto: Fadiga em todas as Disposições.']);
 if(t>=f.fer.length)a.push(['dead','Morto: Barra de Feridas cheia de Traumas.']);
 if(f.intox>=5)a.push(['dead','5 bolhas de Intoxicação: fim da linha (ou, com sorte e as ferramentas certas, uma nova Estirpe).']);
 if(f.desmaiado)a.push(['','Desmaiado: acorda ao completar um Descanso Curto.']);
 if(!f.fer.includes(0)&&t<f.fer.length)a.push(['','Barra cheia: cada nova Ferida vira Trauma.']);
 if(t&&f.estirpe!=='amortal')a.push(['','Chance de desmaio ao receber Trauma: 1 a '+Math.min(t,6)+' no d6.']);
 DISP.forEach(([k,n])=>{const d=f.disp[k];if(d.fad&&!a.some(x=>x[0]==='dead'))a.push(['',n+' com Fadiga: todo Teste com ela custa 1 Gota; Sem Freio fracassado dá Ferida.']);if(!d.g)a.push(['',n+' sem Gotas: só Teste Sem Freio.'])});
 if(f.bios.length&&(f.habs||[]).some(h=>/^Exoanemia/.test(h.nome)))a.push(['','Exoanemia: Biosucata instalada dá 5 bolhas de Intoxicação.']);
 return a;
}

/* ================== ROLADOR ================== */
let roll={k:'f',tipo:'teste',vant:0,bonus:0,res:null,arma:null};
function doRoll(f,opt={}){
 const k=opt.k||roll.k,tipo=opt.tipo||roll.tipo,v=opt.vant??roll.vant,b=opt.bonus??roll.bonus;const d=f.disp[k];
 if((tipo==='teste'||tipo==='ignicao')&&d.g<=0){toast('Sem Gotas em '+DN[k]+'. Use um Teste Sem Freio.');return}
 snap();
 const n=1+Math.abs(v);const dice=Array.from({length:n},d6);
 const keep=v>0?Math.max(...dice):v<0?Math.min(...dice):dice[0];
 const val=keep+(+b||0);const ok=val>=4;
 let fx=[];
 if(d.fad&&tipo!=='semfreio'&&tipo!=='livre'){perderGota(f,k,1,'Fadiga');fx.push('−1 Gota pela Fadiga')}
 if(!ok){
  if(tipo==='teste'||tipo==='ignicao'){const p=perderGota(f,k,1,'fracasso');if(p){fx.push('−1 Gota de '+DN[k]);f.xp++;fx.push('+1 XP')}}
  if(tipo==='semfreio'){if(d.fad){addFerida(f,1,'Sem Freio com Fadiga');fx.push('+1 Ferida')}else{d.fad=true;log(f,'Fadiga em '+DN[k]+' (Sem Freio)');fx.push('Fadiga em '+DN[k])}}
 }
 const nm={teste:'Teste',livre:'Teste Livre',semfreio:'Teste Sem Freio',ignicao:'Teste de Ignição'}[tipo];
 let extra='';
 if(opt.arma){const A=opt.arma;const s=SINAS[A.sina||''];
  if(ok){extra='Acertou: 2 Feridas no oponente.';if(A.sina==='arriscadio'&&keep===6)extra='Acertou com 6: 4 Feridas (Arriscádio).'}
  else{A.errou=true;extra='Errou. A arma leva 1 estrago no fim do combate.'}
  if(keep===6&&s[1]&&A.sina!=='arriscadio'&&A.sina!=='plantayoneta'&&A.sina!=='jumbo'&&A.sina!=='modularas')extra+=' Sina '+s[0]+': '+s[1].replace(/^Tirou 6: /,'');
  if(A.sina==='arriscadio'&&keep===1){addFerida(f,1,'Arriscádio tirou 1');fx.push('você recebe 1 Ferida')}
 }
 const txt=(opt.label||nm+' de '+DN[k])+': '+dice.join(', ')+(b?(' '+(b>0?'+':'')+b):'')+' → '+(ok?'SUCESSO':'FRACASSO')+(fx.length?' ('+fx.join(', ')+')':'');
 log(f,txt);
 roll.res={dice,keep,val,ok,v,nm:opt.label||nm+' de '+DN[k],fx,extra,tipo};roll.fresh=true;pushRoll(f.nome||'Sem nome',txt,ok,{d:dice,k:keep,lb:opt.label||nm+' de '+DN[k]});sDice(dice.length);
 save(f);render();
}

/* ================== RENDER ================== */
function drops(f,k){const d=f.disp[k];return Array.from({length:MAXG},(_,i)=>{const on=i<d.g;const hint=(f.pend>0&&!on)||(f.pend<0&&on);return `<button class="drop${on?' on':''}${hint?' hint':''}" data-a="gota" data-k="${k}" data-i="${i}" aria-label="${DN[k]} gota ${i+1}${on?' cheia':' vazia'}">${DROP}</button>`}).join('')}
function circles(path,val,max=5,bad=5){return `<span class="circ">${Array.from({length:max},(_,i)=>`<button class="est${i<val?' on':''}${val>=bad?' bad':''}" data-a="est" data-p="${path}" data-i="${i}" aria-label="estrago ${i+1}"></button>`).join('')}</span>`}
function sel(id,opts,val,attr=''){return `<select id="${id}" ${attr}>${opts.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(val)?' selected':''}>${esc(t)}</option>`).join('')}</select>`}
function traitOpts(list){return list.map((t,i)=>[i,Array.isArray(t)?t[0]:t.n])}

const ICON={M:'<svg class="M" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2h4l.6 2.6 2.3 1 2.3-1.4 2.8 2.8-1.4 2.3 1 2.3L24 12v0l-2.4.6-1 2.3 1.4 2.3-2.8 2.8-2.3-1.4-2.3 1L14 22h-4l-.6-2.4-2.3-1-2.3 1.4-2.8-2.8 1.4-2.3-1-2.3L0 12l2.4-.6 1-2.3L2 6.8 4.8 4l2.3 1.4 2.3-1Zm2 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/></svg>',
 S:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3 7 21M17 3l-2 18M3 8h18M3 16h18"/></svg>',
 O:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V11M12 12C12 7 8 5 3 6c0 4 4 7 9 6ZM12 12c0-5 4-7 9-6 0 4-4 7-9 6Z"/></svg>',
 X:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14-5L4 8M4 13a8 8 0 0 0 14 5l2-2M4 3v5h5M20 21v-5h-5"/></svg>'};
const recHTML=r=>`<span class="rec" aria-label="${recTxt(r)}">${[...r].map(c=>ICON[c]).join('')}</span>`;
const recTxt=r=>{const n={M:0,S:0,O:0,X:0};[...r].forEach(c=>n[c]++);return [['M','mecânica'],['S','sintética'],['O','orgânica'],['X','qualquer']].filter(([k])=>n[k]).map(([k,t])=>n[k]+' '+t+(n[k]>1?'s':'')).join(', ')};
let catQ='',catF='treco';
function catHTML(f){
 const q=catQ.trim().toLowerCase();
 const L=CAT.filter(c=>(catF==='todos'||c.k===catF||(catF==='sabe'&&f.sabe.includes(c.n)))&&(!q||(c.n+' '+c.g+' '+c.d).toLowerCase().includes(q)));
 if(!L.length)return '<p class="small">Nada encontrado.</p>';
 return L.map(c=>{const know=f.sabe.includes(c.n);return `<div class="ci${know?' know':''}"><h3>${esc(c.n)}</h3><div class="meta"><span class="tag">${c.k==='treco'?'Treco':'Tesouro'}</span><span>${c.dur?'durabilidade '+c.dur:'uso único'}</span>${c.rec?recHTML(c.rec):''}</div><p class="small">${esc(c.g)}</p><p>${esc(c.d)}</p><div class="row">${c.k==='treco'?`<button data-a="saber" data-n="${esc(c.n)}" aria-pressed="${know}">${know?'Sei montar ✓':'Aprender'}</button><button class="solid" data-a="montar" data-n="${esc(c.n)}" ${know?'':'disabled'}>Montar</button>`:''}<button data-a="pegar" data-n="${esc(c.n)}">Pôr no bolso</button></div></div>`}).join('');
}
const MAQT={carrancudo:['Carrancudo',6,3,'Tanque de guerra sobre rodas: aguenta muito, bebe muito.'],balanceado:['Balanceado',4,5,'O meio-termo entre lataria e autonomia.'],pequenino:['Pequenino',3,6,'Leve e econômico, mas amassa à toa.']};
const ACES=['Espancachoque','Exochassi','Espeto de Barbeiro','Reboque com Cabo e Gancho'];
const ACOES_P=[['Acelerar','Gasta 1 Gota de Diesel para mover a Máquina 1 Casa (para o Epicentro ou uma Retaguarda).','acelerar'],['Cantar Pneu','Gasta 2 Gotas de Diesel para ir a uma Beirada adjacente.','cantar'],['Rodar','Gasta a ação para se deslocar 2 Casas; +1 Gota de Diesel para 1 Casa a mais.','rodar'],['Atropelar','Teste com a Máquina contra alguém na mesma Casa: sucesso causa 3 Feridas.','atropelar'],['Despirocar','Teste com a Máquina: sucesso dá 1 Tranco na sua e 2 Trancos na Máquina inimiga da mesma Casa.','despirocar'],['Ralar','Teste com a Máquina: sucesso dá 1 Tranco na Máquina inimiga da mesma Casa.','ralar']];
const ACOES_X=[['Ajustar as Engrenagens','Ação + 1 Gota de Raciocínio + 5 Tralhas Mecânicas: repara 1 Tranco da Máquina em que você está.','ajustar'],['Atacar por Fora','Ataque com Desvantagem, com arma de Curta ou Longa Distância, contra alguém na Máquina inimiga.','fora'],['Atacar por Dentro','Ataque normal contra alguém na mesma Máquina (armas Corpo a Corpo só funcionam aqui).',''],['Estourar o Tanque','Ataque com Desvantagem (Curta ou Longa): no sucesso, a Máquina alvo perde 1 Gota de Diesel no início de cada turno do piloto.','fora'],['Ir pra Cima','Gasta o movimento num Teste de Fôlego para pular na Máquina inimiga da mesma Casa.','irpracima'],['Pegar o Volante','Teste de Fôlego contra o piloto: no sucesso, você faz 1 ação como piloto.','volante'],['Cair Fora','Teste de Equilíbrio para saltar da Máquina; se falhar, 1 Ferida.','cairfora']];
function maqHTML(f){
 const m=f.maquina;
 if(!m)return `<section class="band" data-tab="maquina"><div class="wrap"><h2>Máquina de Guerra</h2>
  <p style="max-width:68ch">Carros, motos, caminhões: aqui tudo é Máquina. Para ter uma, você precisa do Tesouro <b>Chave de Garagem</b> (ou o bando encontra ou conserta uma durante a aventura). Escolha o tipo que mais combina com o seu possante:</p>
  <div class="tipos">${Object.entries(MAQT).map(([k,[n,t,d,txt]])=>`<button class="tipo" data-a="novamaq" data-k="${k}"><b>${n}</b><span>Aguenta ${t} Trancos · ${d} Gotas de Diesel</span><span class="small">${txt}</span></button>`).join('')}</div></div></section>`;
 const T=MAQT[m.tipo]||MAQT.balanceado;const tr=m.trancos.filter(Boolean).length;
 const al=[];if(tr>=T[1])al.push(['dead','Barra de Trancos cheia: a Máquina está destruída.']);if(!m.diesel)al.push(['','Sem Diesel: a Máquina parou. Só volta com Galão de Diesel.']);if(m.rompido)al.push(['','Tanque rompido: perde 1 Gota de Diesel no início de cada turno do piloto.']);if(m.estrangeiro)al.push(['','Diesel Estrangeiro no tanque: Testes com Diesel têm Vantagem.']);
 return `<section class="band" data-tab="maquina"><div class="wrap grid">
 <div class="c7 card">
  <label class="carimg">${m.img?`<img src="${esc(m.img)}" alt="Imagem da Máquina">`:'Desenhe ou envie uma foto da sua Máquina'}<input type="file" accept="image/*" data-a="carimg" aria-label="Imagem da Máquina"></label>
  <div class="ident" style="margin-top:14px">
   <div class="sig" style="grid-column:1/-1"><label class="l" for="mnome">Nome da Máquina</label><input id="mnome" data-k="maquina.nome" value="${esc(m.nome)}" placeholder="Ex.: Caveirão Roxo"></div>
   <div><label class="l" for="mtipo">Tipo</label>${sel('mtipo',Object.entries(MAQT).map(([k,v])=>[k,v[0]+' ('+v[1]+' Trancos, '+v[2]+' Diesel)']),m.tipo,'data-k="maquina.tipo" data-r="1"')}</div>
   <div><label class="l" for="mpil">Piloto</label><input id="mpil" data-k="maquina.piloto" value="${esc(m.piloto)}" placeholder="Quem dirige"></div>
   <div style="grid-column:1/-1"><label class="l" for="mtrip">Tripulação e passageiros</label><input id="mtrip" data-k="maquina.trip" value="${esc(m.trip)}" placeholder="Quem vai junto"></div>
  </div>
  <label class="l" for="mdesc" style="margin-top:12px">Aparência e gambiarras</label>
  <textarea id="mdesc" data-k="maquina.desc" placeholder="Lataria, pintura, armas acopladas, cheiro do banco…">${esc(m.desc)}</textarea>
  <h3 style="margin-top:18px">Acessórios instalados</h3>
  <div class="items">${ACES.map(n=>{const a=m.aces[n]||{on:false,estr:0};const c=findCat(n);return `<div><label class="toggle"><input type="checkbox" data-a="ace" data-n="${esc(n)}" ${a.on?'checked':''}>${esc(n)}</label>${a.on?`<div class="row" style="padding-left:34px"><span class="small">Estragos</span>${circles('maquina.aces.'+n,a.estr,3,3)}<span class="small">${esc(c.d)}</span></div>`:''}</div>`}).join('')}</div>
  <div class="row" style="margin-top:18px"><button class="red" data-a="semmaq">Remover Máquina</button></div>
 </div>
 <div class="c5 card dark">
  <h2>Painel</h2>
  <span class="l">Gotas de Diesel (${m.diesel} de ${T[2]})</span>
  <div class="drops diesel">${Array.from({length:T[2]},(_,i)=>`<button class="drop${i<m.diesel?' on':''}" data-a="diesel" data-i="${i}" aria-label="Diesel ${i+1}">${DROP}</button>`).join('')}</div>
  <span class="l" style="margin-top:14px">Barra de Trancos (${tr} de ${T[1]})</span>
  <div class="boxes">${Array.from({length:T[1]},(_,i)=>`<button class="box t" data-a="tranco" data-i="${i}" aria-label="Tranco ${i+1}">${m.trancos[i]?'<svg viewBox="0 0 40 40"><line x1="6" y1="34" x2="34" y2="6"/><line x1="6" y1="6" x2="34" y2="34"/></svg>':''}</button>`).join('')}</div>
  <label class="toggle"><input type="checkbox" data-a="mflag" data-k="dentro" ${m.dentro?'checked':''}>Estou dentro da Máquina (cada Tranco me dá 1 Ferida)</label>
  <label class="toggle"><input type="checkbox" data-a="mflag" data-k="estrangeiro" ${m.estrangeiro?'checked':''}>Diesel Estrangeiro no tanque</label>
  <label class="toggle"><input type="checkbox" data-a="mflag" data-k="rompido" ${m.rompido?'checked':''}>Tanque rompido</label>
  <label class="toggle"><input type="checkbox" data-a="mflag" data-k="revisada" ${m.revisada?'checked':''}>Revisada (Tapa na Lataria: Vantagem no próximo Teste)</label>
  <div class="row" style="margin-top:8px"><button class="red" data-a="mtranco">+1 Tranco</button><button data-a="mreparo">Reparar 1 Tranco</button><button data-a="galao">Galão de Diesel</button><button data-a="turno">Início do turno</button></div>
  <p class="small" style="margin:6px 0 0">Reparar usa 1 Kit de Ferramentas e 1 Tralha Mecânica por Tranco (a ficha desconta a Tralha).</p>
  ${al.length?`<div class="alerts">${al.map(([c,t])=>`<div class="alert ${c}">${esc(t)}</div>`).join('')}</div>`:''}
  <h3 style="margin-top:18px">Teste com a Máquina</h3>
  <p class="small" style="margin:4px 0 8px">Usa Gotas de Diesel, nunca de Suor. Fracasso: −1 Diesel. Use as vantagens do rolador da aba Sobrevivente (${roll.vant>0?'+'+roll.vant:roll.vant}).</p>
  <button class="neon" style="width:100%" data-a="mteste" data-k="">Rolar teste com Diesel</button>
 </div>
</div></section>
<section class="band sec" data-tab="maquina"><div class="wrap">
 <h2>Combate rodoviário</h2>
 <p style="max-width:75ch">Embarcados não têm movimento. A Arena passa a ter só as Retaguardas e o Epicentro (as Beiradas existem, mas quem está a pé fica para trás). Armas Corpo a Corpo só atacam alvos na mesma Máquina; armas de Curta e Longa só atacam outras Máquinas. Cada Tranco dá 1 Ferida em todos dentro da Máquina, e só Máquina causa Tranco em Máquina. O piloto pode virar passageiro a qualquer momento, sem gastar ação.</p>
 <h3 style="margin-top:14px">Ações do piloto</h3>
 <div class="acoes" style="margin-top:8px">${ACOES_P.map(([n,d,a])=>`<div class="acao"><b>${n}</b><p>${d}</p>${a?`<button data-a="macao" data-k="${a}">${n}</button>`:''}</div>`).join('')}</div>
 <h3 style="margin-top:20px">Ações dos passageiros</h3>
 <div class="acoes" style="margin-top:8px">${ACOES_X.map(([n,d,a])=>`<div class="acao"><b>${n}</b><p>${d}</p>${a?`<button data-a="macao" data-k="${a}">${a==='fora'?'Preparar ataque com Desvantagem':n}</button>`:''}</div>`).join('')}</div>
</div></section>`;
}
function maqTeste(f,label,onOk){
 const m=f.maquina;if(!m)return;if(!m.diesel){toast('Sem Diesel: a Máquina não faz Testes.');return}
 snap();let v=roll.vant+(m.estrangeiro?1:0)+(m.revisada?1:0);const rev=m.revisada;m.revisada=false;
 const n=1+Math.abs(v);const dice=Array.from({length:n},d6);const keep=v>0?Math.max(...dice):v<0?Math.min(...dice):dice[0];const ok=keep>=4;const fx=[];let extra='';
 if(!ok){m.diesel--;fx.push('−1 Diesel')}
 if(ok&&onOk)extra=onOk()||'';
 log(f,label+' (Máquina): '+dice.join(', ')+' → '+(ok?'SUCESSO':'FRACASSO')+(fx.length?' ('+fx.join(', ')+')':''));
 roll.res={dice,keep,val:keep,ok,v,nm:label+' com a Máquina',fx,extra,tipo:'maq'};save(f);render();
}
function maqTranco(f,n,motivo){const m=f.maquina;const T=MAQT[m.tipo];let c=0;for(let i=0;i<n;i++){const j=m.trancos.indexOf(false);if(j<0||j>=T[1])break;m.trancos[j]=true;c++}
 log(f,c+' Tranco(s) na Máquina'+(motivo?' ('+motivo+')':''));if(c&&m.dentro)addFerida(f,c,'Tranco na Máquina')}
/* ================== ABA HABILIDADES ================== */
function passoIdx(f,n,pn){return f.habs.findIndex(h=>h.nome===n+' — '+pn)}
function isPasso(h){return ESTILOS.some(([n,ps])=>ps.some(([pn])=>h.nome===n+' — '+pn))}
function habCard(h,i,cls){return `<div class="hcard ${cls}"><div class="row" style="flex-wrap:nowrap;gap:6px"><input aria-label="Nome da habilidade" data-k="habs.${i}.nome" data-r="1" value="${esc(h.nome)}" placeholder="Nome da habilidade">${h.tag?`<span class="tag ${h.tag==='traço +'?'g':'r'}">${esc(h.tag)}</span>`:''}<button class="ico" data-a="rm" data-p="habs" data-i="${i}" aria-label="Remover ${esc(h.nome||'habilidade')}">✕</button></div><textarea rows="2" aria-label="O que faz: ${esc(h.nome||'habilidade')}" data-k="habs.${i}.desc" placeholder="O que ela faz">${esc(h.desc)}</textarea></div>`}
function habTabHTML(f,prog){
 const E=ESTIRPES[f.estirpe];
 const tr=f.habs.map((h,i)=>[h,i]).filter(([h])=>h.tag);
 const outras=f.habs.map((h,i)=>[h,i]).filter(([h])=>!h.tag&&!isPasso(h));
 const pips=p=>`<span class="pips" aria-label="${p} de 3 passos">${[0,1,2].map(j=>`<i class="${j<p?'on':''}"></i>`).join('')}</span>`;
 const xpBtn=(i,p)=>f.xp>=XPC[p]?`<button data-a="passo" data-i="${i}" data-xp="1">Gastar ${XPC[p]} XP</button>`:'';
 const meus=prog.map((x,i)=>[...x,i]).filter(([,p])=>p>0);
 const novos=prog.map((x,i)=>[...x,i]).filter(([,p])=>p===0);
 return `<section class="band" data-tab="habilidades"><div class="wrap">
 <div class="hhead"><div><h2>Estilos</h2><p class="small" style="margin:0">Cada Estilo tem 3 passos, aprendidos em ordem. Por XP: passo 1 custa 10, passo 2 custa 15, passo 3 custa 20. Você tem <b style="color:var(--g)">${f.xp} XP</b>.</p></div></div>
 ${meus.length?`<div class="estgrid">${meus.map(([n,p,ps,i])=>`<article class="estc mine"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h3>${esc(n)}</h3>${pips(p)}</div>
  ${ps.map(([pn,pd],j)=>{const k=passoIdx(f,n,pn);
   if(k>=0)return `<div class="pstep done"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>${j+1}. ${esc(pn)}</b><button class="ico sm" data-a="rm" data-p="habs" data-i="${k}" aria-label="Esquecer o passo ${esc(pn)}">✕</button></div><p>${esc(f.habs[k].desc||pd)}</p></div>`;
   if(j===p)return `<div class="pstep next"><b>${j+1}. ${esc(pn)}</b><p>${esc(pd)}</p><div class="row"><button class="solid" data-a="passo" data-i="${i}">Aprender passo ${j+1}</button>${xpBtn(i,p)}</div></div>`;
   return `<div class="pstep lock"><b>${j+1}. ${esc(pn)}</b><p>${esc(pd)}</p></div>`}).join('')}
 </article>`).join('')}</div>`:`<p class="vazio-msg">Nenhum Estilo aprendido ainda. Todo sobrevivente começa com o passo 1 de um Estilo: escolha abaixo.</p>`}
 ${novos.length?`<details class="estnovo"${estOpen??!meus.length?' open':''}><summary><span>Aprender um Estilo novo</span><span class="small">${novos.length} disponíveis</span></summary><div class="estcat">${novos.map(([n,,ps,i])=>`<article class="estc"><h3>${esc(n)}</h3><p class="small"><b style="color:var(--ink)">1. ${esc(ps[0][0])}:</b> ${esc(ps[0][1])}</p><details class="passos"><summary class="small">Ver passos 2 e 3</summary>${ps.slice(1).map(([pn,pd],j)=>`<p class="small"><b style="color:var(--ink)">${j+2}. ${esc(pn)}:</b> ${esc(pd)}</p>`).join('')}</details><div class="row" style="margin-top:auto;padding-top:10px"><button data-a="passo" data-i="${i}">Aprender</button>${xpBtn(i,0)}</div></article>`).join('')}</div></details>`:''}
</div></section>
<section class="band sec" data-tab="habilidades"><div class="wrap grid">
 <div class="c6">
  <h2>Traços da Estirpe</h2>
  ${E?`<p class="small" style="margin-top:0"><span class="tag">${esc(E.n)}</span>${E.fixos.map(esc).join(' ')}</p>`:'<p class="small" style="margin-top:0">Escolha uma Estirpe na aba Sobrevivente para sortear os traços.</p>'}
  <div class="hlist">${tr.length?tr.map(([h,i])=>habCard(h,i,h.tag==='traço +'?'pos':'neg')).join(''):'<p class="vazio-msg">Nenhum traço ainda. Escolha ou role os traços na aba Sobrevivente.</p>'}</div>
 </div>
 <div class="c6">
  <h2>Outras habilidades</h2>
  <p class="small" style="margin-top:0">Coisas que o mestre deu, ganhos de campanha, regras da casa.</p>
  <div class="hlist">${outras.map(([h,i])=>habCard(h,i,'')).join('')}</div>
  <button data-a="addhab" style="margin-top:10px">+ Nova habilidade</button>
 </div>
 <div class="c12">
  <label class="l" for="notas" style="margin-top:6px">Descrição, aparência e anotações</label>
  <textarea id="notas" data-k="notas" rows="4" placeholder="Como você se desenha no esqueleto, objetivo, segredos…">${esc(f.notas)}</textarea>
  ${prefs.mestre?`<label class="l segl" for="segredo">Segredos do mestre (só aparecem no Modo mestre)</label><textarea id="segredo" class="segredo" data-k="segredo" rows="3" placeholder="O que os jogadores não sabem: dívidas, traições, para quem trabalha…">${esc(f._dono?(mseg[f.id]||''):(f.segredo||''))}</textarea>${f._dono?'<p class="small" style="margin:4px 0 0">Ficha de jogador: este segredo fica só na sua conta, o jogador não vê.</p>':''}`:''}
 </div>
 <div class="c12 diario"><div class="row" style="justify-content:space-between;align-items:center;margin-top:18px"><h2 style="margin:0">Diário de sessões</h2><button class="solid" data-a="di_add">+ Nova sessão</button></div>
  ${f.diario.length?f.diario.map((d0,i)=>`<article class="dcard"><div class="drow"><input type="date" aria-label="Data da sessão" data-k="diario.${i}.data" value="${esc(d0.data||'')}"><input aria-label="Título da sessão" data-k="diario.${i}.titulo" value="${esc(d0.titulo||'')}" placeholder="Título da sessão"><span class="tag g dxp">+${d0.xp||0} XP</span><button class="ico" data-a="rm" data-p="diario" data-i="${i}" aria-label="Apagar sessão">✕</button></div>
   <textarea rows="3" aria-label="O que aconteceu na sessão" data-k="diario.${i}.texto" placeholder="O que aconteceu, quem apareceu, o que ficou pendente…">${esc(d0.texto||'')}</textarea>
   <div class="row" style="margin-top:6px;align-items:center"><span class="small">XP ganho nesta sessão:</span>${[1,3,5,10].map(n=>`<button class="dxpb" data-a="di_xp" data-i="${i}" data-n="${n}">+${n}</button>`).join('')}</div></article>`).join(''):'<p class="vazio-msg">Nenhuma sessão registrada. Use "+ Nova sessão" no fim de cada jogo para guardar a história do personagem e o XP ganho.</p>'}
 </div>
</div></section>`}
/* ================== DESCANSO GUIADO ================== */
let dg=null;
const DGT={curto:['Descanso Curto','2 horas parado, comendo algo ou cuidando do equipamento. Até 2 por dia.',{hostil:1,favoravel:2}],
 sossegado:['Descanso Sossegado','6 horas de sono. Zera os Descansos Curtos do dia e dá +1 Gota na Disposição do Título.',{hostil:3,favoravel:4}],
 folga:['Folga','Uma semana inteira longe do perigo. Tira todas as Fadigas, cura um Trauma (ou todas as Feridas) e dá +8 Gotas.',null]};
function dgLembretes(f){const t=dg.tipo;const L=[];
 const kw=t==='sossegado'?/Descanso Sossegado/i:t==='curto'?/Descanso Curto/i:/Folga|Descanso/i;
 f.habs.forEach(h=>{if(kw.test(h.desc||''))L.push(['Habilidade',h.nome,h.desc])});
 f.bolsos.forEach(b=>{const c=findCat(b.nome);if(c&&kw.test(c.d||''))L.push(['Item no bolso',c.n,c.d])});
 if(t==='sossegado'&&f.habs.some(h=>/^Entranhas Largas/.test(h.nome)))L.push(['Atenção','Entranhas Largas','Ao acordar, Desvantagem em tudo até consumir algo que recupere Gotas.']);
 if(t==='sossegado'&&f.estirpe==='robota')L.push(['Estirpe','Robota','Pode fazer atividades leves durante o Descanso Sossegado.']);
 if(t==='curto'&&f.curtos>=2)L.push(['Atenção','Limite do dia','Você já fez 2 Descansos Curtos hoje. Só um Sossegado zera esse limite.']);
 if(f.desmaiado)L.push(['Estado','Desmaiado','O descanso acorda o sobrevivente.']);
 if(traumas(f)&&t!=='folga')L.push(['Atenção','Trauma','Descansos comuns não curam Traumas. Só a Folga ou itens específicos.']);
 return L}
function dgHTML(f){const T=DGT[dg.tipo];const n=T&&T[2]?T[2][dg.amb]:8;
 let body='';
 if(dg.step===1)body=`<h3>1. Que descanso vai ser?</h3><div class="dgopts">${Object.entries(DGT).map(([k,v])=>`<button class="dgo${dg.tipo===k?' on':''}" data-a="dg_tipo" data-t="${k}" aria-pressed="${dg.tipo===k}"><b>${v[0]}</b><small>${v[1]}</small></button>`).join('')}</div>
  ${dg.tipo!=='folga'?`<h3>Onde?</h3><div class="dgopts two">${[['hostil','Lugar hostil','Barulho, frio, perigo por perto.'],['favoravel','Lugar favorável','Abrigo seguro, comida, alguém de vigia.']].map(([k,t,x])=>`<button class="dgo${dg.amb===k?' on':''}" data-a="dg_amb" data-m="${k}" aria-pressed="${dg.amb===k}"><b>${t}</b><small>${x}</small></button>`).join('')}</div>`:''}
  <div class="row dgnav"><button data-a="dg_close">Cancelar</button><button class="solid" data-a="dg_next">Continuar ›</button></div>`;
 if(dg.step===2){const L=dgLembretes(f);body=`<h3>2. O que vai acontecer</h3><ul class="dgfx"><li><b>+${n} Gotas</b> para distribuir entre as Disposições.</li>${dg.tipo==='sossegado'&&f.titulo?`<li><b>+1 Gota em ${DN[f.tituloDisp]}</b> pelo Título “${esc(f.titulo)}”.</li>`:''}${dg.tipo==='sossegado'?'<li>Os Descansos Curtos do dia voltam a zero.</li>':''}${dg.tipo==='folga'?`<li>Todas as Fadigas somem.</li><li>${traumas(f)?'Um Trauma é curado.':'Todas as Feridas são curadas.'}</li>`:''}${f.desmaiado?'<li>O sobrevivente acorda.</li>':''}</ul>
  ${L.length?`<h3>Lembretes</h3><ul class="dglemb">${L.map(([a,b,c])=>`<li><span class="tag">${esc(a)}</span> <b>${esc(b)}:</b> ${esc(c)}</li>`).join('')}</ul>`:''}
  <div class="row dgnav"><button data-a="dg_back">‹ Voltar</button><button class="solid" data-a="dg_apply">Descansar</button></div>`}
 if(dg.step===3)body=`<h3>3. Distribua as gotas</h3><p class="small" style="margin-top:0">${f.pend>0?`Faltam <b style="color:var(--g)">${f.pend}</b> gota(s). Toque em + na Disposição que quiser.`:'Tudo distribuído.'}</p>
  <div class="dgdist">${DISP.map(([k,nm])=>`<div class="dgd"><span>${nm}</span><span class="mg">${'●'.repeat(f.disp[k].g)}<i>${'○'.repeat(Math.max(0,MAXG-f.disp[k].g))}</i></span><button class="mb" data-a="dg_g" data-k="${k}" aria-label="Mais uma gota em ${nm}"${f.pend>0&&f.disp[k].g<MAXG?'':' disabled'}>+</button></div>`).join('')}</div>
  <div class="row dgnav">${f.pend>0?'<button data-a="dg_auto">Distribuir automático</button>':''}<button class="solid" data-a="dg_close">Concluir</button></div>`;
 return `<div class="dgmodal" role="dialog" aria-modal="true" aria-label="Descanso guiado"><div class="dgbox"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Descanso guiado</h2><button class="ico" data-a="dg_close" aria-label="Fechar">✕</button></div><div class="dgsteps">${[1,2,3].map(i=>`<i class="${dg.step>=i?'on':''}"></i>`).join('')}</div>${body}</div></div>`}

/* ================== FILTROS DO RETRATO ================== */
function cssRGB(v){const h=getComputedStyle(document.body).getPropertyValue(v).trim().replace('#','');const x=h.length===3?h.split('').map(c=>c+c).join(''):h;return [0,2,4].map(i=>parseInt(x.substr(i,2),16)||0)}
function fotoFx(src,fx){return new Promise((res,rej)=>{if(!fx)return res(src);const im=new Image();im.onload=()=>{const c=document.createElement('canvas');const W=c.width=im.naturalWidth,H=c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);const D=x.getImageData(0,0,W,H),a=D.data;
 const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];const P2=cssRGB('--p2'),P=cssRGB('--p'),G=cssRGB('--g'),K=cssRGB('--pink');
 const mix=(c1,c2,t)=>[0,1,2].map(i=>c1[i]+(c2[i]-c1[i])*t);
 for(let y=0;y<H;y++)for(let X=0;X<W;X++){const i=(y*W+X)*4;let L=.299*a[i]+.587*a[i+1]+.114*a[i+2];let o;
  if(fx==='xerox'){L=(L-128)*1.6+128+(Math.random()*24-12);const th=(B[((y>>1)%4)*4+((X>>1)%4)]+.5)*16;o=L>th?[238,232,216]:[20,18,22]}
  else if(fx==='neon'){let t=Math.min(1,Math.max(0,(L-20)/215));t=Math.pow(t,.9);o=t<.45?mix([10,4,20],P2,t/.45):t<.75?mix(P2,P,(t-.45)/.3):mix(P,G,(t-.75)/.25)}
  else{L=L+(Math.random()*50-25);o=L<85?[18,10,18]:L<165?K:[245,236,220]}
  a[i]=o[0];a[i+1]=o[1];a[i+2]=o[2]}
 x.putImageData(D,0,0);
 if(fx==='lambe'){x.globalAlpha=.25;x.fillStyle='#000';for(let k=0;k<14;k++){const yy=Math.random()*H;x.fillRect(0,yy,W,Math.random()*2+.5)}x.globalAlpha=1;x.fillStyle='rgba(245,236,220,.9)';const e=Math.max(6,W*.03);x.beginPath();x.moveTo(0,0);for(let X=0;X<=W;X+=e)x.lineTo(X,Math.random()*e);x.lineTo(W,0);x.closePath();x.fill();x.beginPath();x.moveTo(0,H);for(let X=0;X<=W;X+=e)x.lineTo(X,H-Math.random()*e);x.lineTo(W,H);x.closePath();x.fill()}
 if(fx==='neon'){x.globalCompositeOperation='screen';x.globalAlpha=.18;x.drawImage(c,3,0);x.globalCompositeOperation='source-over';x.globalAlpha=1}
 res(c.toDataURL('image/jpeg',.86))};im.onerror=rej;im.src=src})}

/* ================== IMPRESSÃO ================== */
function printHTML(f){syncFer(f);const E=ESTIRPES[f.estirpe],C=CERNES[f.cerne];const gotas=k=>'●'.repeat(f.disp[k].g)+'○'.repeat(Math.max(0,MAXG-f.disp[k].g));
 const li=(arr,fn)=>arr.length?`<ul>${arr.map(fn).join('')}</ul>`:'<p class="v">—</p>';
 const bols=f.bolsos.filter(b=>b.nome.trim());const cont=f.contatos.filter(c=>c.nome.trim());
 return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(f.nome||'Sobrevivente')} · Tenebra</title><link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;800&family=Permanent+Marker&display=swap" rel="stylesheet"><style>
 @page{size:A4;margin:12mm}*{box-sizing:border-box}body{font:11pt/1.4 Archivo,Arial,sans-serif;color:#111;background:#fff;margin:0}
 h1,h2{font-family:"Permanent Marker",cursive;font-weight:400;margin:0}h1{font-size:30pt;transform:rotate(-1deg)}h2{font-size:14pt;border-bottom:2px solid #111;margin:10px 0 6px}
 .top{display:flex;gap:16px;align-items:flex-start}.foto{width:34mm;height:40mm;border:2px solid #111;padding:2mm 2mm 6mm;transform:rotate(-2deg);flex:none}.foto img{width:100%;height:100%;object-fit:cover}
 .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 12px;margin-top:6px}.meta div b{display:block;font-size:8pt;text-transform:uppercase;letter-spacing:.08em;color:#555}
 .cols{display:grid;grid-template-columns:1fr 1fr;gap:0 18px}.disp{display:flex;justify-content:space-between;border-bottom:1px dashed #999;padding:3px 0;font-size:12pt}.g{letter-spacing:2px}
 .box{display:inline-block;width:5mm;height:5mm;border:1.5px solid #111;margin-right:2px;text-align:center;line-height:4.5mm;font-size:9pt}
 ul{margin:0;padding-left:16px}li{margin:2px 0}.v{color:#777;margin:0}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:3px 4px;text-align:left;font-size:10pt}
 .habs li b{display:block}.small{font-size:9pt;color:#444}.foot{margin-top:14px;font-size:8pt;color:#666;text-align:right}
 @media screen{body{max-width:960px;margin:0 auto;padding:20px}}.box{vertical-align:middle}
 </style></head><body>
 <div class="top">${f.foto?`<div class="foto"><img src="${f.foto}" alt=""></div>`:''}<div style="flex:1"><h1>${esc(f.nome||'Sobrevivente')}</h1>${f.titulo?`<div><i>${esc(f.titulo)}</i> (${DN[f.tituloDisp]})</div>`:''}
  <div class="meta"><div><b>Estirpe</b>${E?esc(E.n):'—'}</div><div><b>Cerne</b>${C?esc(C.n):'—'}</div><div><b>Nível · XP</b>${f.nivel} · ${f.xp} XP</div>${f.grupo?`<div><b>Grupo</b>${esc(f.grupo)}</div>`:''}<div><b>Mochila</b>${esc(f.mochila||'nenhuma')}</div><div><b>Tralhas</b>M ${f.tralhas.m} · S ${f.tralhas.s} · O ${f.tralhas.o}</div></div></div></div>
 <div class="cols"><div><h2>Disposições</h2>${DISP.map(([k,n])=>`<div class="disp"><span>${n}${f.disp[k].fad?' (Fadiga)':''}</span><span class="g">${gotas(k)}</span></div>`).join('')}
  <h2>Feridas e estado</h2><div>${f.fer.map(v=>`<span class="box">${v===2?'T':v===1?'X':''}</span>`).join('')}</div>
  <p class="small">X = Ferida · T = Trauma${f.protMax?` · Proteção: ${f.prot.filter(Boolean).length}/${f.protMax} quebrada`:''} · Intoxicação ${f.intox}/5</p>
  <h2>Armas</h2><table>${f.armas.map(a=>`<tr><td><b>${esc(a.nome||'—')}</b></td><td>${esc(DIST[a.dist]?DIST[a.dist][0]:'')}</td><td>${a.sina?esc(SINAS[a.sina][0]):''}</td><td>estrago ${a.estr}/5</td></tr>`).join('')}</table>
  <h2>Biosucatas</h2>${li(f.bios.filter(b=>b.nome),b=>`<li><b>${esc(b.nome)}</b> ${esc(b.desc||'')} <span class="small">(óleo ${b.oleo}/5)</span></li>`)}
  <h2>Bolsos</h2>${li(bols,b=>`<li>${esc(b.nome)}${b.estr?` <span class="small">(estrago ${b.estr})</span>`:''}</li>`)}
  <h2>Trecos que sabe montar</h2><p style="margin:0">${f.sabe.map(esc).join(', ')||'—'}</p></div>
 <div><h2>Habilidades, traços e Estilos</h2><ul class="habs">${f.habs.map(h=>`<li><b>${esc(h.nome)}${h.tag?' ('+esc(h.tag)+')':''}</b><span class="small">${esc(h.desc||'')}</span></li>`).join('')||'<li>—</li>'}</ul>
  <h2>Contatos</h2>${li(cont,c=>`<li><b>${esc(c.nome)}</b> ${esc(c.util)}</li>`)}
  ${f.maquina?`<h2>Máquina: ${esc(f.maquina.nome||MAQT[f.maquina.tipo][0])}</h2><p style="margin:0">${esc(MAQT[f.maquina.tipo][0])} · Diesel ${f.maquina.diesel} · Trancos ${f.maquina.trancos.filter(Boolean).length}/${MAQT[f.maquina.tipo][1]}</p>`:''}
  <h2>Anotações</h2><p style="margin:0;white-space:pre-wrap">${esc(f.notas||'—')}</p>
  ${f.diario.length?`<h2>Diário</h2>${li(f.diario.slice(0,6),d0=>`<li><b>${esc(d0.data||'')} ${esc(d0.titulo||'')}</b> <span class="small">+${d0.xp||0} XP</span><br><span class="small">${esc((d0.texto||'').slice(0,220))}</span></li>`)}`:''}
 </div></div><p class="foot">Tenebra · ficha de sobrevivente</p></body></html>`}
/* ================== FADIGA E CONSERTOS ================== */
const temItem=(f,n)=>f.bolsos.findIndex(b=>b.nome.trim().toLowerCase()===n.toLowerCase());
function curaLi(f,n,txt,acao){const i=temItem(f,n);const c=findCat(n);const sabe=f.sabe.includes(n);
 return `<li class="${i>=0?'tem':''}"><span><b>${esc(n)}</b>: ${esc(txt)} ${i>=0?'<span class="tag g">na mochila</span>':sabe?'<span class="tag">sabe montar</span>':''}</span><span class="acts">${i>=0&&acao?acao(i):''}${i<0&&sabe&&c&&c.rec?`<button data-a="montar" data-n="${esc(n)}">Montar</button>`:''}${i<0&&!sabe?`<button data-a="l_ir" data-n="${esc(n)}">No mercador</button>`:''}</span></li>`}
function fadBoxHTML(f){const ks=DISP.filter(([k])=>f.disp[k].fad);if(!ks.length)return '';
 const itens=CAT.filter(c=>(c.fx&&c.fx.fad)||/(tira|retira|remove)[^.]{0,30}Fadiga/i.test(c.d||''));
 return `<div class="fadbox" role="note"><h4>Com Fadiga em ${ks.map(k=>k[1]).join(', ')}</h4>
  <p class="small" style="margin:0 0 8px">Enquanto durar, todo Teste com ${ks.length>1?'essas Disposições':'essa Disposição'} custa 1 Gota, dê certo ou não. Fadiga não sai com descanso comum: só com itens ou com uma Folga.</p>
  <ul class="cura">
   <li><span><b>Folga</b>: uma semana longe do perigo tira todas as Fadigas.</span><span class="acts"><button data-a="dg_open" data-t="folga">Tirar uma Folga</button></span></li>
   ${itens.map(c=>curaLi(f,c.n,c.d,i=>`<button class="solid" data-a="usar" data-i="${i}">Usar</button>`)).join('')}
   ${curaLi(f,'Energético de Antes do Fim do Mundo','não tira a Fadiga, mas nos próximos 3 Testes você não perde Gotas por ela.',null)}
  </ul></div>`}
const CONSERTO={
 arma:[['Caixa de Ferramentas de Material Bélico','tira os 5 estragos da arma (não serve nas De Antes do Fim do Mundo).'],['Fita Reparadora','tira todos os estragos.'],['Remendinho','tira 2 estragos.']],
 armaAntes:[['Caixa de Ferramentas de Material Bélico','não serve: armas De Antes do Fim do Mundo não têm conserto com ferramentas comuns. Combine com o mestre.']],
 bio:[['Caixa de Ferramentas de Biosucata','tira os 5 estragos de uma Biosucata ineficaz.']],
 oleo:[['Garrafa de Óleo','+1 Gota de Óleo numa Biosucata.'],['Galão de Óleo','10 Gotas de Óleo para dividir entre as Biosucatas.']],
 item:[['Fita Reparadora','tira todos os estragos (não serve em Uso Único nem em itens De Antes do Fim do Mundo).'],['Remendinho','tira 2 estragos (mesmas exceções).']],
 prot:[['Fita Reparadora','esvazia as caixas de Proteção (não serve na Proteção De Antes do Fim do Mundo).']]};
function fixHTML(f,tipo,alvo,idx,urg,intro){const L=CONSERTO[tipo];
 return `<details class="fix${urg?' urg':''}"${urg?' open':''}><summary>${urg?'Precisa de conserto':'Como consertar'}</summary>${intro?`<p>${intro}</p>`:''}<ul class="cura">${L.map(([n,t])=>curaLi(f,n,t,i=>tipo==='oleo'?`<button class="solid" data-a="usar" data-i="${i}">Usar</button>`:`<button class="solid" data-a="reparar" data-alvo="${alvo}" data-t="${idx}" data-i="${i}">Usar agora</button>`)).join('')}</ul></details>`}
function bolsoFixHTML(f){const L=f.bolsos.map((b,i)=>[b,i,findCat(b.nome)]).filter(([b,i,c])=>b.nome.trim()&&b.estr>0);if(!L.length)return '';
 return `<div style="margin-top:14px"><h3 style="margin:0 0 6px">Itens com estrago</h3>${L.map(([b,i,c])=>{const dur=c?(c.dur||1):5;const q=b.estr>=dur;const antes=/De Antes do Fim do Mundo/i.test(b.nome);const uso=c&&!c.dur;
  return `<div class="sitem" style="margin-bottom:6px;flex-wrap:wrap"><span><b>${esc(b.nome)}</b> <span class="small">estrago ${b.estr}/${dur}</span> ${q?'<span class="tag r">quebrado</span>':''}</span></div>${q?`<p class="small" style="margin:0 0 8px;color:var(--pink)">Item quebrado não tem conserto, a não ser que a descrição dele diga o contrário. ${c&&c.k==='treco'?'Dá para desmontar e recuperar Tralhas.':''}</p>`:antes||uso?`<p class="small" style="margin:0 0 8px">${antes?'Itens De Antes do Fim do Mundo':'Itens de Uso Único'} não se consertam com Fita Reparadora nem Remendinho.</p>`:fixHTML(f,'item','bolso',i,false)}`}).join('')}</div>`}
/* ================== ÍCONES ================== */
const SKULL='M16 3C9.4 3 5 7.6 5 13.5c0 3.6 1.7 6.3 4 7.9V26a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4.6c2.3-1.6 4-4.3 4-7.9C27 7.6 22.6 3 16 3Z M8.5 14a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0Z M17.1 14a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0Z M16 17.6l-1.9 3.2h3.8Z M12.4 24.2h1.7v3.8h-1.7Z M15.15 24.2h1.7v3.8h-1.7Z M17.9 24.2h1.7v3.8h-1.7Z';
const TKI={
caveira:['Caveira',`<path fill-rule="evenodd" d="${SKULL}"/>`],
chefe:['Chefão',`<path d="M6 10 7.5 2.5 12 7 16 1.5 20 7l4.5-4.5L26 10Z"/><g transform="translate(5 10.5) scale(.69)"><path fill-rule="evenodd" d="${SKULL}"/></g>`],
monstro:['Monstro',`<path fill-rule="evenodd" d="M6 13c0-5 4.5-8 10-8s10 3 10 8v5c0 5.5-4.5 10-10 10S6 23.5 6 18Z M10 13.5l5 1.8-.8 2.2-4.4-1.2Z M22 13.5l-5 1.8.8 2.2 4.4-1.2Z M10 21h12l-2.4 3.6h-7.2Z M12.5 21l1.1 2 1.1-2Z M17.3 21l1.1 2 1.1-2Z"/><path d="M8 10 2.5 2.5 11 6.5Z M24 10l5.5-7.5L21 6.5Z"/>`],
aberracao:['Aberração',`<path fill-rule="evenodd" d="M2 15C6 8.5 11 5.5 16 5.5S26 8.5 30 15c-4 6.5-9 9.5-14 9.5S6 21.5 2 15Z M9.5 15a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0Z"/><path d="M16 10.2c1.3 1.6 1.3 8 0 9.6-1.3-1.6-1.3-8 0-9.6Z M8 24.5c-1 2.2-2.6 3.8-4.6 4.6 1-1.6 1.6-3.4 1.7-5.6Z M16 25.5c0 2.2-.4 3.6-1.2 5 1.8-.6 3-2.2 3.3-4.9Z M24 24.5c1 2.2 2.6 3.8 4.6 4.6-1-1.6-1.6-3.4-1.7-5.6Z"/>`],
tenebroso:['Tenebroso',`<path fill-rule="evenodd" d="M16 2.5c-6.2 0-10.5 4.6-10.5 10.5v16l3.4-3 3.4 3 3.7-3 3.7 3 3.4-3 3.4 3V13c0-5.9-4.3-10.5-10.5-10.5Z M10 12.5c0-1.6 1.2-2.6 2.6-2.6s2.4 1.4 2.4 3.4-1 3-2.4 3-2.6-1.6-2.6-3.8Z M17 13.3c0-2 1-3.4 2.4-3.4s2.6 1 2.6 2.6c0 2.2-1.2 3.8-2.6 3.8S17 15.3 17 13.3Z M13 20c1-1.4 2-2 3-2s2 .6 3 2c-1 1-2 1.4-3 1.4s-2-.4-3-1.4Z"/>`],
fera:['Fera',`<path fill-rule="evenodd" d="M4 3l7.5 6.5h9L28 3l-1.2 13-4.6 6.4L19 29h-6l-3.2-6.6L5.2 16Z M9.6 14.2l4.6 1.4-1 2.2-3.4-1.4Z M22.4 14.2l-4.6 1.4 1 2.2 3.4-1.4Z M14 24h4l-2 2.4Z"/>`],
aranha:['Aranha',`<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 13 7 7.5 3 10M12.5 16 5 15.5 2.5 19.5M12.5 19 6 22l-1.5 5M13.5 21.5 10 26.5l.5 3.5M19.5 13 25 7.5 29 10M19.5 16l7.5-.5 2.5 4M19.5 19l6.5 3 1.5 5M18.5 21.5l3.5 5-.5 3.5"/></g><circle cx="16" cy="10.5" r="4"/><ellipse cx="16" cy="19.5" rx="5" ry="6.5"/>`],
saqueador:['Saqueador',`<path fill-rule="evenodd" d="M8 14.5a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z M9.5 12.5h13v3.6h-13Z M4 31c0-5.6 5-8.6 12-8.6s12 3 12 8.6Z"/><path d="M11 13.5h3.4l-.4 1.6h-3Z M21 13.5h-3.4l.4 1.6h3Z M12.5 7.5 13.6 1l1.6 4.2L16.6.4 18 5.2 19.6 1l.9 6.5Z"/>`],
viajante:['Viajante',`<path fill-rule="evenodd" d="M15 3c-5 0-8 4-8 9v4.5L4 29h22l-3-12.5V12c0-5-3-9-8-9Z M11 13.2c0-3 1.8-5.2 4-5.2s4 2.2 4 5.2v2.6c0 2.2-1.8 3.4-4 3.4s-4-1.2-4-3.4Z"/><circle cx="13.4" cy="14" r="1.1"/><circle cx="16.6" cy="14" r="1.1"/><path d="M26.2 3h1.8v26h-1.8Z M24.5 4.5l5.2-1.5v2.2l-5.2 1.3Z"/>`],
pessoa:['Pessoa',`<circle cx="16" cy="10" r="6"/><path d="M4 30c0-7 5-11 12-11s12 4 12 11Z"/>`],
drone:['Drone',`<path fill-rule="evenodd" d="M2.5 7.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0Z M4.5 7.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0Z M20.5 7.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0Z M22.5 7.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0Z M2.5 24.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0Z M4.5 24.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0Z M20.5 24.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0Z M22.5 24.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0Z M11 11h10v10H11Z M13.6 16a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0Z"/><path d="M9.2 9.8l2.6 2.6-1.4 1.4-2.6-2.6Z M22.8 9.8l-2.6 2.6 1.4 1.4 2.6-2.6Z M9.2 22.2l2.6-2.6-1.4-1.4-2.6 2.6Z M22.8 22.2l-2.6-2.6 1.4-1.4 2.6 2.6Z"/>`],
maquina:['Máquina',`<path fill-rule="evenodd" d="M2 21l3.4-7.4C6 12.3 7.2 11.5 8.6 11.5h12.2c1.4 0 2.6.8 3.2 2.1l2.8 6 3.2 1.4V25h-3.2a3.4 3.4 0 0 0-6.8 0h-8.4a3.4 3.4 0 0 0-6.8 0H2Z M8.2 14l-2 5h7.6v-5Z M15.6 14v5h8.2l-2.2-5Z"/><circle cx="8.4" cy="25.4" r="2.6"/><circle cx="20.6" cy="25.4" r="2.6"/><path d="M27 17.5 31 16v3.4ZM9 11.5 11 7h2l-1 4.5ZM2 21l-1.5-1v3Z"/>`],
explosivo:['Explosivo',`<path fill-rule="evenodd" d="M4 19a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z M8 17.5a3 3 0 0 1 4-3.3c-2 .6-3.2 1.8-3.4 3.6Z"/><path d="M17.5 8.5h4.5V12h-4.5Z"/><path d="M20 8.5c0-3 2-5 4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M26.5 1l.9 2.2 2.3-.4-1.6 1.7 1.3 2-2.3-.7-1.1 2.1-.3-2.4-2.3-.5 2.1-1.1Z"/>`],
fogo:['Fogo',`<path fill-rule="evenodd" d="M16 1.5c1.6 6.4 9.5 9 9.5 17.6a9.5 9.5 0 0 1-19 0c0-4.4 2.2-7.6 4.4-9.4-.2 3.2 1 5.4 3 6.6-1-5.2.2-10.4 2.1-14.8Z M16 30c-3 0-5-2-5-4.8 0-2.6 1.6-4.2 3-5.2 0 1.6.6 2.6 1.6 3.2-.3-2.8.6-5 1.8-6.6.8 3.2 3.6 4.6 3.6 8.4 0 3-2 5-5 5Z"/>`],
bau:['Saque',`<path fill-rule="evenodd" d="M3 12.5A6.5 6.5 0 0 1 9.5 6h13A6.5 6.5 0 0 1 29 12.5V27H3Z M3 13.5h26v2.4H3Z M13.4 13h5.2v6.4h-5.2Z"/><path d="M14.8 14.4h2.4v3.6h-2.4Z"/>`],
barricada:['Barricada',`<path fill-rule="evenodd" d="M2 9h28v8H2Z M6 9h4l-4 8H2v-1Z M14 9h4l-4 8h-4Z M22 9h4l-4 8h-4Z"/><path d="M5 17h3v12H5Z M24 17h3v12h-3Z M2 27h28v2H2Z"/>`],
objetivo:['Objetivo',`<g fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="5.5"/><path d="M16 1v7M16 24v7M1 16h7M24 16h7"/></g><circle cx="16" cy="16" r="2"/>`]};

/* dado 3D punk */
const PIPS={1:[5],2:[3,7],3:[3,5,7],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
const DFACE=[[1,'f1'],[6,'f6'],[3,'f3'],[4,'f4'],[2,'f2'],[5,'f5']];
const DROT={1:'rotateX(0deg) rotateY(0deg)',6:'rotateY(180deg)',3:'rotateY(-90deg)',4:'rotateY(90deg)',2:'rotateX(-90deg)',5:'rotateX(90deg)'};
const DTILT='rotateX(-16deg) rotateY(20deg) ';
const SKULLD=`<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${SKULL}"/></svg>`;
function dieHTML(v,cls=''){v=+v||1;return `<span class="die d3${cls?' '+cls:''}" data-v="${v}" role="img" aria-label="${v}"><span class="cube" style="transform:${DTILT}${DROT[v]}">${DFACE.map(([n,c])=>`<span class="dfc ${c}">${n===1?`<i class="sk">${SKULLD}</i>`:PIPS[n].map(p=>`<i style="grid-area:p${p}"></i>`).join('')}</span>`).join('')}</span></span>`}
function rolarDados(sel){const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce)return;
 document.querySelectorAll(sel).forEach((d,i)=>{const cube=d.querySelector('.cube');if(!cube||!cube.animate)return;const v=+d.dataset.v;const fim=DTILT+DROT[v];
  const sx=(Math.random()<.5?-1:1)*(2+Math.floor(Math.random()*2))*360,sy=(Math.random()<.5?-1:1)*(1+Math.floor(Math.random()*2))*360,sz=(Math.random()*2-1)*360;
  const dur=780+i*90;d.classList.add('rolling');
  cube.animate([{transform:`translate3d(-90px,-70px,60px) rotateX(${sx}deg) rotateY(${sy}deg) rotateZ(${sz}deg)`},{transform:`translate3d(-20px,6px,0) rotateX(${sx/3}deg) rotateY(${sy/3}deg) rotateZ(${sz/4}deg)`,offset:.55},{transform:`translate3d(4px,-8px,0) ${DTILT}${DROT[v]} rotateZ(14deg)`,offset:.8},{transform:fim}],{duration:dur,easing:'cubic-bezier(.25,.7,.35,1)',delay:i*70,fill:'backwards'});
  setTimeout(()=>{d.classList.remove('rolling');d.classList.add('landed')},dur+i*70)})}
/* ================== MAPA DA BAÍA ================== */
function baiaSVG(px='m',aqui=''){
 const trees=(pts)=>pts.map(([x,y,s])=>`<path d="M${x} ${y-14*s}l${8*s} ${15*s}h${-5*s}l${6*s} ${11*s}h${-18*s}l${6*s} ${-11*s}h${-5*s}z" />`).join('');
 const rnd=(()=>{let a=7;return()=>{a=(a*16807)%2147483647;return a/2147483647}})();
 const forest=[];for(let i=0;i<70;i++){const t=i/70;const x=820+t*380+(rnd()-.5)*60;const y=520+Math.sin(t*3.2)*70+(rnd()-.5)*70;forest.push([Math.round(x),Math.round(y),.7+rnd()*.5])}
 for(let i=0;i<26;i++)forest.push([Math.round(800+rnd()*90),Math.round(440+rnd()*200),.6+rnd()*.5]);
 const cracks=Array.from({length:22},(_,i)=>{const a=-.2+i*(1.75/21);const r1=300,r2=330+rnd()*70;const cx=150,cy=120;return `M${(cx+Math.cos(a)*r1).toFixed(0)} ${(cy+Math.sin(a)*r1).toFixed(0)}L${(cx+Math.cos(a+.03)*r2).toFixed(0)} ${(cy+Math.sin(a+.03)*r2).toFixed(0)}`}).join('');
 const wall=Array.from({length:20},(_,i)=>{const a=i/20*Math.PI*2;const x=1180+Math.cos(a)*118,y=215+Math.sin(a)*118;return `<rect x="${(x-11).toFixed(1)}" y="${(y-11).toFixed(1)}" width="22" height="22" transform="rotate(${(a*180/Math.PI).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}).join('');
 const C={
  sotero:{x:1180,y:215,lx:1180,ly:72},zona:{x:150,y:150,lx:190,ly:300},floresta:{x:930,y:410,lx:930,ly:350},fornalha:{x:1305,y:470,lx:1300,ly:392},
  praga:{x:1215,y:640,lx:1215,ly:712},purgatorio:{x:905,y:790,lx:905,ly:900},beira:{x:575,y:870,lx:570,ly:945}};
 const pin=aqui&&C[aqui]?`<g class="aqui" transform="translate(${C[aqui].x} ${C[aqui].y-58})"><circle r="26" class="aquiring"/><path d="M0 22-14 -2a16 16 0 1 1 28 0Z" fill="#3dff7a" stroke="#000" stroke-width="3"/><circle cy="-8" r="6" fill="#000"/></g>`:'';
 const lab=(k,t,sz=30)=>`<text class="lb" x="${C[k].lx}" y="${C[k].ly}" font-size="${sz}">${t}</text>`;
 return `<svg class="baia" viewBox="0 0 1400 1000" role="img" aria-label="Mapa da Baía Estilhaço">
 <defs>
  <pattern id="${px}wv" width="46" height="26" patternUnits="userSpaceOnUse"><path d="M3 15q8-8 16 0M26 6q7-6 14 0" fill="none" stroke="#2bd8ff" stroke-opacity=".22" stroke-width="2"/></pattern>
  <pattern id="${px}ln" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v9" stroke="#b54dff" stroke-opacity=".07" stroke-width="3"/></pattern>
  <pattern id="${px}dn" width="60" height="22" patternUnits="userSpaceOnUse"><path d="M2 16q14-10 28 0t28 0" fill="none" stroke="#ffb35a" stroke-opacity=".18" stroke-width="2"/></pattern>
  <radialGradient id="${px}cr"><stop offset="0" stop-color="#4a2a17"/><stop offset=".8" stop-color="#2a170e"/><stop offset="1" stop-color="#120a08"/></radialGradient>
  <radialGradient id="${px}gs"><stop offset="0" stop-color="#ffcf5a" stop-opacity=".55"/><stop offset=".7" stop-color="#ff3d8b" stop-opacity=".12"/><stop offset="1" stop-color="#ff3d8b" stop-opacity="0"/></radialGradient>
  <radialGradient id="${px}tb"><stop offset="0" stop-color="#d07bff" stop-opacity=".9"/><stop offset=".5" stop-color="#8a1fff" stop-opacity=".5"/><stop offset="1" stop-color="#5a00b0" stop-opacity="0"/></radialGradient>
  <filter id="${px}gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="${px}rf"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
 </defs>
 <rect width="1400" height="1000" fill="#150e1d"/><rect width="1400" height="1000" fill="url(#${px}ln)"/>
 <g filter="url(#${px}rf)">
  <circle cx="150" cy="120" r="300" fill="url(#${px}cr)" stroke="#ff9a3d" stroke-opacity=".55" stroke-width="5"/>
  <circle cx="150" cy="120" r="300" fill="url(#${px}dn)"/>
  <path d="${cracks}" stroke="#ff9a3d" stroke-opacity=".4" stroke-width="3"/>
  <g fill="#221830" stroke="#6b4a8f" stroke-width="3" stroke-linejoin="round"><path d="M1290 -5l45 70 30-36 45 60V-5Z"/><path d="M960 -5l40 52 32-30 36 40V-5Z"/></g><g stroke="#6b4a8f" stroke-width="2" fill="none" opacity=".7"><path d="M1335 65l-12 18M1000 47l-8 14"/></g>
 </g>
 <g class="agua" filter="url(#${px}rf)">
  <path d="M690 -10C655 80 705 140 672 215C640 292 598 330 640 405C682 478 765 522 724 604C694 662 628 676 612 724" fill="none" stroke="#2bd8ff" stroke-opacity=".55" stroke-width="44" stroke-linecap="round"/>
  <path d="M0 468C62 452 122 500 192 484C262 468 302 428 362 448C422 468 432 520 482 546C542 576 562 640 602 700C626 740 652 760 640 790C610 820 560 802 520 832C480 862 498 932 438 952C378 972 300 902 220 882C150 864 80 902 0 882Z M700 1010C742 962 802 952 862 966C932 986 980 940 1042 930C1112 918 1130 870 1182 850C1242 826 1262 760 1312 730C1352 706 1382 690 1410 690V1010Z" fill="none" stroke="#2bd8ff" stroke-opacity=".75" stroke-width="10" />
  <path d="M690 -10C655 80 705 140 672 215C640 292 598 330 640 405C682 478 765 522 724 604C694 662 628 676 612 724" fill="none" stroke="#071822" stroke-width="32" stroke-linecap="round"/>
  <path d="M0 468C62 452 122 500 192 484C262 468 302 428 362 448C422 468 432 520 482 546C542 576 562 640 602 700C626 740 652 760 640 790C610 820 560 802 520 832C480 862 498 932 438 952C378 972 300 902 220 882C150 864 80 902 0 882Z M700 1010C742 962 802 952 862 966C932 986 980 940 1042 930C1112 918 1130 870 1182 850C1242 826 1262 760 1312 730C1352 706 1382 690 1410 690V1010Z" fill="#071822"/>
  <path d="M0 468C62 452 122 500 192 484C262 468 302 428 362 448C422 468 432 520 482 546C542 576 562 640 602 700C626 740 652 760 640 790C610 820 560 802 520 832C480 862 498 932 438 952C378 972 300 902 220 882C150 864 80 902 0 882Z M700 1010C742 962 802 952 862 966C932 986 980 940 1042 930C1112 918 1130 870 1182 850C1242 826 1262 760 1312 730C1352 706 1382 690 1410 690V1010Z" fill="url(#${px}wv)"/>
  <g fill="#1d1426" stroke="#2bd8ff" stroke-opacity=".6" stroke-width="3"><path d="M282 548l30-12 26 14-6 26-34 6-20-16Z"/><path d="M372 612l24-6 18 18-10 22-26-4Z"/><path d="M232 688l38-8 14 20-22 20-30-8Z"/><path d="M410 712l20-4 10 16-16 12-16-8Z"/></g>
 </g>
 <g class="ruinas" fill="#1f1629" stroke="#8a6fae" stroke-width="2" stroke-linejoin="round">
  <path d="M520 300v-70l10-8v20l12-6v64Z"/><path d="M548 300v-46h18v14l6-4v36Z"/><path d="M780 210v-40l12-10 6 12v38Z"/><path d="M430 420v-38l14-8v46Z"/><path d="M1040 470v-30h14l4 8v22Z"/><path d="M700 820v-34l10-6 8 10v30Z"/><path d="M1120 400v-26l10-6v32Z"/>
 </g>
 <g class="contorno" fill="none" stroke="#b54dff" stroke-opacity=".12" stroke-width="2"><ellipse cx="560" cy="200" rx="90" ry="50"/><ellipse cx="560" cy="200" rx="140" ry="80"/><ellipse cx="1050" cy="520" rx="70" ry="40"/><ellipse cx="1050" cy="520" rx="120" ry="70"/><ellipse cx="760" cy="300" rx="60" ry="34"/></g>
 <text class="agl" x="250" y="760">B A Í A</text>
 <g class="tenebra">${[[420,200,40],[1010,250,34],[1300,600,38],[760,930,30],[300,960,26],[1110,560,28],[560,340,30]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${px}tb)"/>`).join('')}</g>
 <g class="estr" fill="none" stroke="#efe6ff" stroke-opacity=".45" stroke-width="3" stroke-dasharray="10 9">
  <path d="M1110 310C1060 350 1000 360 950 395"/><path d="M915 455C900 540 920 640 905 730"/><path d="M860 830C780 880 700 860 625 868"/><path d="M1260 290C1300 340 1320 380 1320 425"/><path d="M965 785C1060 760 1120 700 1170 660"/><path d="M1300 520C1280 570 1260 590 1250 610"/>
 </g>
 <g class="floresta" fill="#1e6b3a" stroke="#3dff7a" stroke-opacity=".75" stroke-width="1.5">${trees(forest)}</g>
 <g class="cid" data-cid="zona" tabindex="0" role="button" aria-label="Zona Morta">
  <circle cx="150" cy="120" r="120" fill="transparent"/>
  <g transform="translate(150 140)" fill="#ff9a3d" filter="url(#${px}gl)"><path fill-rule="evenodd" d="M0-40C-22-40-36-24-36-6c0 12 6 20 13 25v13c0 4 3 7 7 7h32c4 0 7-3 7-7V19C30 14 36 6 36-6 36-24 22-40 0-40Z M-21-4a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z M1-4a10 10 0 1 0 20 0a10 10 0 1 0-20 0Z M0 8l-6 10h12Z"/></g>
  ${lab('zona','ZONA MORTA',36)}</g>
 <g class="cid" data-cid="sotero" tabindex="0" role="button" aria-label="Grande Sotero">
  <circle cx="1180" cy="215" r="108" fill="url(#${px}gs)"/><circle cx="1180" cy="215" r="100" fill="#1a1222"/>
  <g stroke="#ffcf5a" stroke-opacity=".55" stroke-width="2" fill="none"><circle cx="1180" cy="215" r="70"/><circle cx="1180" cy="215" r="38"/><path d="M1080 215h200M1180 115v200M1110 145l140 140M1250 145l-140 140"/></g>
  <g fill="#ffcf5a">${Array.from({length:40},()=>{const a=rnd()*6.283,r=15+rnd()*80;return `<rect x="${(1180+Math.cos(a)*r).toFixed(0)}" y="${(215+Math.sin(a)*r).toFixed(0)}" width="5" height="5" opacity="${(.4+rnd()*.6).toFixed(2)}"/>`}).join('')}</g>
  <path d="M1172 238v-50l8-18 8 18v50Z" fill="#ff3d8b" filter="url(#${px}gl)"/>
  <g fill="#3a2d4a" stroke="#ffcf5a" stroke-width="2.5">${wall}</g>
  ${lab('sotero','GRANDE SOTERO',38)}</g>
 <g class="cid" data-cid="floresta" tabindex="0" role="button" aria-label="Floresta Armada">
  <circle cx="930" cy="410" r="70" fill="transparent"/>
  <g transform="translate(930 410)" filter="url(#${px}gl)"><path d="M-34-26h68v40l-34 22-34-22Z" fill="#14381f" stroke="#3dff7a" stroke-width="4"/><path d="M0-14l5 11h12l-10 7 4 12-11-7-11 7 4-12-10-7h12Z" fill="#3dff7a"/></g>
  ${lab('floresta','FLORESTA ARMADA',30)}</g>
 <g class="cid" data-cid="fornalha" tabindex="0" role="button" aria-label="Fornalha">
  <circle cx="1305" cy="470" r="70" fill="transparent"/>
  <g transform="translate(1305 470)"><path d="M-56 30l14-26 18 8 12-22 20 14 14-10 22 36Z" fill="#3b2a1c" stroke="#ffb020" stroke-width="3"/><rect x="-30" y="-44" width="14" height="50" fill="#2a1d14" stroke="#ffb020" stroke-width="3"/><rect x="10" y="-58" width="14" height="62" fill="#2a1d14" stroke="#ffb020" stroke-width="3"/>
   <g fill="#8d7a9c" opacity=".5"><circle cx="-23" cy="-60" r="10"/><circle cx="-14" cy="-78" r="13"/><circle cx="17" cy="-74" r="11"/><circle cx="28" cy="-94" r="15"/></g>
   <circle cx="-23" cy="-40" r="4" fill="#ff5a1f" filter="url(#${px}gl)"/><circle cx="17" cy="-54" r="4" fill="#ff5a1f" filter="url(#${px}gl)"/></g>
  ${lab('fornalha','FORNALHA',32)}</g>
 <g class="cid" data-cid="praga" tabindex="0" role="button" aria-label="Praga">
  <circle cx="1215" cy="640" r="70" fill="transparent"/>
  <g fill="#0c1f10" stroke="#7dff3d" stroke-opacity=".7" stroke-width="2"><ellipse cx="1160" cy="690" rx="34" ry="12"/><ellipse cx="1268" cy="676" rx="26" ry="10"/></g>
  <g transform="translate(1215 640)" filter="url(#${px}gl)"><path fill-rule="evenodd" d="M-46 0C-32-22-16-30 0-30S32-22 46 0C32 22 16 30 0 30S-32 22-46 0Z M-18 0a18 18 0 1 0 36 0a18 18 0 1 0-36 0Z" fill="#7dff3d"/><path d="M0-14c4 5 4 23 0 28-4-5-4-23 0-28Z" fill="#7dff3d"/></g>
  ${lab('praga','PRAGA',34)}</g>
 <g class="cid" data-cid="purgatorio" tabindex="0" role="button" aria-label="Purgatório">
  <circle cx="905" cy="790" r="80" fill="transparent"/>
  <g transform="translate(905 790)"><path d="M-62 60h124l-10-34h-104Z" fill="#2a0f22" stroke="#ff3d8b" stroke-width="3"/><path d="M-46 26h92l-10-34h-72Z" fill="#2a0f22" stroke="#ff3d8b" stroke-width="3"/><path d="M-30-8h60l-10-34h-40Z" fill="#2a0f22" stroke="#ff3d8b" stroke-width="3"/>
   <g filter="url(#${px}gl)">${['#3dff7a','#29a8ff','#ffffff','#111111','#b026ff'].map((c,i)=>`<rect x="${-50+i*20}" y="40" width="10" height="10" fill="${c}" stroke="#ff3d8b" stroke-width="1"/>`).join('')}<path d="M-14-30h28M-30 6h60" stroke="#ffcf5a" stroke-width="3"/></g></g>
  ${lab('purgatorio','PURGATÓRIO',36)}</g>
 <g class="cid" data-cid="beira" tabindex="0" role="button" aria-label="Beira Mar">
  <circle cx="575" cy="870" r="70" fill="transparent"/>
  <g transform="translate(575 880)"><path d="M-70 30C-50-10-30-30 0-34S40-10 70 30Z" fill="#2a1f33" stroke="#29d8ff" stroke-width="3"/>
   <g fill="#140d1c" stroke="#29d8ff" stroke-width="2"><path d="M-34 4h16v-14l8-8 8 8v14"/><path d="M2-6h14v-12l7-7 7 7v12"/><path d="M-14 20h14v-10h-14Z"/></g>
   <path d="M-40 -46l8 14 6-10 6 12" fill="none" stroke="#ff5a1f" stroke-width="3" filter="url(#${px}gl)"/></g>
  ${lab('beira','BEIRA MAR',32)}</g>
 <g class="rosa" transform="translate(70 900)"><circle r="44" fill="#120b19" stroke="#b54dff" stroke-width="3"/><path d="M0-40 9 0 0 40-9 0Z" fill="#b54dff"/><path d="M-40 0 0 9 40 0 0-9Z" fill="#3a2d4a"/><path d="M0-40 9 0H-9Z" fill="#3dff7a"/><text y="-50" text-anchor="middle" fill="#3dff7a" font-size="18" font-weight="900">N</text></g>
 <g transform="translate(470 40) rotate(-3)"><rect x="-10" y="-34" width="330" height="56" fill="#efe6ff"/><text x="155" y="6" text-anchor="middle" class="tit">BAÍA ESTILHAÇO</text><text x="300" y="38" text-anchor="end" class="ano">ANO 2326</text></g>
 ${pin}
 </svg>`}


const CIDADES={
 sotero:{n:'Grande Sotero',ant:'antiga Nova Paulista',quem:'Elite, três famílias e trabalhadores',papel:'Cidade murada, a mais desenvolvida da Baía.',frase:'Quanto maior a cidade, menor você fica.',cor:'#ffcf5a',som:{cidade:70},
  it:[['Ensino','Tem o único sistema de ensino do mundo: escola e faculdade de Arquitetura, Física, Matemática, Engenharia, Enfermagem, Medicina, Biologia e Educação Física.'],['Camadas sociais','A elite da elite (as três famílias), a elite (famílias com nome, mas sem influência) e quem quer ser da elite (trabalhadores do Subúrbio, bairro afastado do centro).'],['O que vale é o nome','Dentro da cidade, um sobrenome vale mais do que qualquer moeda.'],['Pele Lisa','Todos são Amortais, mas cobrem as manchas roxas do corpo. Mostrá-las é exibicionismo; cada um tem seu estilo de cobrir.'],['Amortalização','A vacina foi aplicada entre 2250 e 2297. Quem recusou é tratado como desertor, caçado e expulso.'],['Muro do Recôncavo','O muro que cerca a cidade.'],['Unificação','O discurso é unir e proteger a Baía. Quem vira mão de obra ganha fichas, vaga no Subúrbio e um sobrenome de valor.']],
  tab:['As três famílias',[['Kane','Força policial da Baía inteira, inclusive fora de Grande Sotero. Generais, ferreiros e projetistas militares.'],['Krueger','Medicina. Criaram a versão atual do Antígeno Amortal; cuidam de Enfermagem, Medicina, Biologia e Educação Física.'],['Sacarose','Criaram e mantêm o muro. Engenheiros, matemáticos, arquitetos e artistas; cuidam de Arquitetura, Física, Matemática e Engenharia.']]]},
 purgatorio:{n:'Purgatório',ant:'a cidade das torres e das pontes',quem:'Gangues (Cadarços) e população comum',papel:'Cidade do crime, em três andares.',cor:'#ff3d8b',som:{boteco:60,radio:25},
  it:[['Três andares','Regras próprias de duelos, banimentos e punições. Andar de baixo: perigoso e caótico. Andar do meio: neutro. Andar de cima: os chefões do crime.'],['Fome de Resistência','Bar da Condessa, Vanessa Valentini, a mulher mais respeitada da cidade. Único lugar onde todos os Cadarços convivem sem disputa.']],
  tab:['Cadarços (gangues)',[['Verde','Tráfico de drogas misturadas com Tenebra para dentro de Grande Sotero.'],['Azul','Tráfico de pessoas e ringues de apostas.'],['Branco','Neutros, donos de estabelecimentos.'],['Preto','Mercenários e assassinos com código de conduta.'],['Roxo','Arruaceiros sem causa.']]]},
 fornalha:{n:'Fornalha',ant:'antiga Terra Metal',quem:'Robotas',papel:'Ferro-velho que recebe o lixo industrial de Grande Sotero.',cor:'#ffb020',som:{fabrica:70,fogueira:35},
  it:[['Implantes','Fabrica implantes e Drives de Biossucata. Quem usa um Drive se torna Robota.'],['Perigo','Os Constructos.'],['Cultura','Os Robotas gostam de montar peças e incorporá-las ao próprio corpo.']]},
 floresta:{n:'Floresta Armada',ant:'antigas Terras de Madalena',quem:'Militares',papel:'Cidade militar patrocinada por Grande Sotero.',cor:'#3dff7a',som:{vento:55,coracao:30},
  it:[['Guardas Kane','É onde se treinam os Guardas Kane.'],['Doutrina','O treinamento inclui doutrinação a favor de Grande Sotero.'],['Quem vem de lá','Filhos de famílias da elite de Grande Sotero são enviados para se tornar militares.']]},
 zona:{n:'Zona Morta',ant:'antigos Restos',quem:'Ninguém, só lendas',papel:'O deserto mais perigoso da Baía.',cor:'#ff9a3d',som:{vento:70,tenebra:35},
  it:[['Deserto','No estilo Mad Max. Ninguém vive lá e só se ouvem lendas sobre ela.']]},
 beira:{n:'Beira Mar',ant:'',quem:'Abandonada',papel:'Campo de batalha das gangues do Purgatório.',cor:'#29d8ff',som:{mar:65,chuva:30},
  it:[['Morros na costa','Cidade abandonada em morros, na costa. Hoje é dominada pelas gangues do Purgatório e é onde acontecem as guerras entre elas.']]},
 praga:{n:'Praga',ant:'',quem:'Amortais rejeitados',papel:'Irmandade pobre e fechada.',cor:'#7dff3d',som:{tenebra:55,caverna:40},
  it:[['Irmandade','Abriga só Amortais rejeitados. É hostil a quem não é Amortal.']]}};
const CIDORD=['sotero','purgatorio','fornalha','floresta','zona','beira','praga'];
let mapaSel='sotero';
/* ================== COLINHA DO MESTRE (mapa) ================== */
let cidNotas={},mrep={v:{},p:false},mpins=[],mnov=[],msess='',pubMapa={c:{},rep:null,pins:[],nov:[]},cidCarr=false,mapaEd=false,mapaPrev=false,mapaOrig=false,cidSeq=0,locEd='',locRm='',pinSel='',pinModo='',pinRm=false,escAberto=false;
try{const o=JSON.parse(localStorage.getItem('tenebra.cid')||'null');if(o){cidNotas=o.c||{};if(o.rep)mrep=Object.assign({v:{},p:false},o.rep);mpins=Array.isArray(o.pins)?o.pins:[];mnov=Array.isArray(o.nov)?o.nov:[];msess=o.sess||''}}catch(e){}
const cidPronto=()=>papel==='local'||cidCarr;
const CIDF=[['ant','Nome antigo'],['frase','Frase'],['quem','Quem vive lá'],['papel','Papel na Baía']];
function cidBase(k){const c=CIDADES[k]||CIDADES.sotero;return {ant:{v:c.ant||'',p:false},frase:{v:c.frase||'',p:false},quem:{v:c.quem||'',p:false},papel:{v:c.papel||'',p:false},it:(c.it||[]).map(([t,d],i)=>({id:'o'+i,t,d,p:false})),tabT:c.tab?c.tab[0]:'',tab:c.tab?c.tab[1].map(([t,d],i)=>({id:'t'+i,t,d,p:false})):[],loc:[],nota:''}}
function cidNt(k,mk){let n=cidNotas[k];if(!n){n=cidBase(k);if(mk)cidNotas[k]=n}if(!n.loc)n.loc=[];return n}
const cidX=()=>JSON.parse(JSON.stringify({c:cidNotas,rep:mrep,pins:mpins,nov:mnov,sess:msess}));
function cidLocal(){try{localStorage.setItem('tenebra.cid',JSON.stringify(cidX()))}catch(e){}}
function cidPubDoc(){const c={};CIDORD.forEach(k=>{const n=cidNt(k),o={};CIDF.forEach(([f])=>{if(n[f].p&&n[f].v.trim())o[f]=n[f].v});const it=n.it.filter(x=>x.p&&(x.t||x.d)).map(x=>[x.t,x.d]);if(it.length)o.it=it;const tb=n.tab.filter(x=>x.p&&(x.t||x.d)).map(x=>[x.t,x.d]);if(tb.length){o.tab=tb;o.tabT=n.tabT||''}const lc=n.loc.filter(x=>x.p&&x.n).map(x=>({n:x.n,tipo:x.tipo||'',d:x.d||''}));if(lc.length)o.loc=lc;if(Object.keys(o).length)c[k]=o});return {c,rep:repPub(),pins:mpins.filter(x=>x.p).map(x=>({id:x.id,x:x.x,y:x.y,n:x.n||'',ic:x.ic||'ponto',d:x.d||''})),nov:mnov.slice(0,8),upd:Date.now()}}
function cidPublicar(){if(papel==='mestre'&&cidPronto())wdoc('pub/mapa',cidPubDoc,700)}
function cidSalvar(){cidLocal();if(papel==='mestre'&&cidPronto())wdoc('data/users/'+uid+'/x_cid',()=>({kind:'cid',...cidX()}),800);cidPublicar()}
function cidCarregar(priv){const cx=priv.find(d=>d&&d.kind==='cid');
 if(cx){cidNotas=JSON.parse(JSON.stringify(cx.c||{}));mrep=Object.assign({v:{},p:false},JSON.parse(JSON.stringify(cx.rep||{})));mpins=Array.isArray(cx.pins)?JSON.parse(JSON.stringify(cx.pins)):[];mnov=Array.isArray(cx.nov)?cx.nov.slice():[];msess=cx.sess||'';cidLocal()}
 cidCarr=true;if(!cx&&(Object.keys(cidNotas).length||Object.keys(mrep.v).length||mpins.length))cidSalvar();else cidPublicar();repMigrar()}
function repMigrar(){if(!souMestreVtt()||!cidPronto())return;const r=vtt.rep;if(!r||typeof r!=='object')return;
 if(Object.keys(r).length&&!Object.keys(mrep.v).length)mrep.v={...r};delete vtt.rep;vttUpd=Date.now();vttSalvar();cidSalvar()}
function cidSet(path,v){const n=cidNt(mapaSel,true);const [a,id,campo]=path.split('.');v=String(v).slice(0,3000);
 if(CIDF.some(([f])=>f===a))n[a].v=v;else if(a==='tabT'||a==='nota')n[a]=v;else if((a==='it'||a==='tab')&&id){const x=n[a].find(x=>x.id===id);if(x&&(campo==='t'||campo==='d'))x[campo]=v}
 cidSalvar()}
const olhoSVG='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>';
const olhoXSVG='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2" opacity=".55"/><path d="M4 20 20 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
function olhoBtn(on,f,i,rot,txt){return `<button class="olho${on?' on':''}${txt?' tx':''}" data-a="mp_ver" data-f="${f}"${i?` data-i="${esc(i)}"`:''} aria-pressed="${on}" title="${on?'Visível para os jogadores. Toque para esconder.':'Escondido dos jogadores. Toque para mostrar.'}" aria-label="${on?'Esconder dos jogadores':'Mostrar aos jogadores'}: ${esc(rot)}">${on?olhoSVG:olhoXSVG}${txt?`<span>${on?'Visível':'Oculto'}</span>`:''}</button>`}
function cidContagem(n){const L=CIDF.filter(([f])=>n[f].v.trim()).map(([f])=>n[f].p).concat(n.it.map(x=>x.p),n.tab.map(x=>x.p),(n.loc||[]).map(x=>!!x.p));return [L.filter(Boolean).length,L.length]}
function colinhaHTML(k){const c=CIDADES[k];const n=cidNt(k);const aqui=vtt.aqui||'';const [np,nt]=cidContagem(n);
 const acoes=`<div class="colacts"><button class="${aqui===k?'solid':''}" data-a="mp_aqui" aria-pressed="${aqui===k}">${aqui===k?'O bando está aqui':'Marcar o bando aqui'}</button><button data-a="mp_som">Tocar o clima</button><button data-a="mp_anuncia">Anunciar chegada</button>${JCID[k]?`<button class="solid" data-a="mp_viajar">Viajar para cá</button>`:''}</div>`;
 const topo=(sub)=>`<div class="coltopo"><p class="kicker colk">${sub}</p><div class="colh"><h3>${esc(c.n)}</h3>${mapaEd?'':`<span class="colct${np?' on':''}" title="Partes visíveis para os jogadores"><b>${np}</b>/${nt} visíveis</span>`}</div></div>`;
 if(mapaEd){const itEd=(l,ph)=>n[l].map(x=>`<div class="cfit"><input data-cf="${l}.${x.id}.t" value="${esc(x.t)}" placeholder="${ph}" aria-label="Título"><button class="ghost" data-a="mp_rm" data-l="${l}" data-i="${esc(x.id)}" aria-label="Remover ${esc(x.t||'item')}">Remover</button><textarea data-cf="${l}.${x.id}.d" rows="2" placeholder="Descrição" aria-label="Descrição de ${esc(x.t||'item')}">${esc(x.d)}</textarea></div>`).join('');
  return `<div class="card mcard colinha ed" style="--c:${c.cor}">${topo('Colinha do mestre · editando')}
  <div class="colsec"><h4>Identidade</h4>${CIDF.map(([f,r])=>`<label class="cf">${r}${f==='papel'||f==='quem'?`<textarea data-cf="${f}" rows="2">${esc(n[f].v)}</textarea>`:`<input data-cf="${f}" value="${esc(n[f].v)}">`}</label>`).join('')}</div>
  <div class="colsec"><h4>Detalhes</h4>${itEd('it','Título (ex.: Perigo)')}<button class="coladd" data-a="mp_add" data-l="it">+ Adicionar detalhe</button></div>
  <div class="colsec"><h4>Lista extra</h4><label class="cf">Título da lista<input data-cf="tabT" value="${esc(n.tabT||'')}" placeholder="Ex.: Quem manda aqui"></label>${itEd('tab','Nome')}<button class="coladd" data-a="mp_add" data-l="tab">+ Adicionar à lista</button></div>
  ${locHTML(n)}
  <div class="colsec"><h4>Anotações secretas</h4><label class="cf"><span class="small">Nunca aparecem para os jogadores.</span><textarea data-cf="nota" rows="4" placeholder="Ganchos, NPCs, segredos, o que acontece quando o bando chegar…">${esc(n.nota||'')}</textarea></label></div>
  <div class="colfim"><button class="solid" data-a="mp_ed">Pronto</button>${mapaOrig?`<span class="small" style="color:var(--pink)">Voltar ao texto original e esconder tudo desta cidade?</span><button class="red" data-a="mp_orig">Sim, restaurar</button><button class="ghost" data-a="mp_orig0">Cancelar</button>`:`<button class="ghost" data-a="mp_orig">Restaurar texto original</button>`}</div></div>`}
 const row=(on,body,f,i,rot)=>`<li class="cl${on?' on':''}">${olhoBtn(on,f,i,rot)}<div class="clt">${body}</div></li>`;
 const ident=CIDF.filter(([f])=>n[f].v.trim()).map(([f,r])=>row(n[f].p,`<span class="cll">${r}</span>${f==='frase'?`<i>“${esc(n[f].v)}”</i>`:esc(n[f].v)}`,f,'',r)).join('');
 const itl=l=>n[l].map(x=>row(x.p,`<b>${esc(x.t)}</b>${x.t&&x.d?(l==='it'?': ':' — '):''}${esc(x.d)}`,l,x.id,x.t||'item')).join('');
 const sec=(t,arr,html)=>html?`<div class="colsec"><h4>${t}<span>${arr.filter(Boolean).length}/${arr.length}</span></h4><ul class="colist">${html}</ul></div>`:'';
 return `<div class="card mcard colinha" style="--c:${c.cor}">${topo('Colinha do mestre · só você vê')}
 <div class="colbar" role="group" aria-label="Ações da colinha"><button data-a="mp_ed">✎ Editar</button><button data-a="mp_prev">Ver como jogador</button><button data-a="mp_tudo" data-v="1">${olhoSVG} Mostrar tudo</button><button data-a="mp_tudo" data-v="0">${olhoXSVG} Esconder tudo</button></div>
 ${(n.nota||'').trim()?`<div class="colnota"><b>Para você narrar</b><p>${esc(n.nota).replace(/\n/g,'<br>')}</p></div>`:''}
 ${sec('Identidade',CIDF.filter(([f])=>n[f].v.trim()).map(([f])=>n[f].p),ident)}
 ${sec('Detalhes',n.it.map(x=>x.p),itl('it'))}
 ${sec(esc(n.tabT||'Lista'),n.tab.map(x=>x.p),itl('tab'))}
 ${locHTML(n)}
 <p class="colhint">${olhoSVG} visível para a mesa · ${olhoXSVG} só você vê</p>
 ${acoes}</div>`}
/* ---- lugares, marcadores, avisos e escudo ---- */
const LOCT=['Bar','Oficina','Mercado','Esconderijo','Clínica','Base','Ruína','Templo','Covil','Casa de alguém','Outro'];
function locFormHTML(x){return `<li class="locf"><label class="cf">Nome<input data-cl="${esc(x.id)}.n" value="${esc(x.n||'')}" placeholder="Ex.: Bar da Condessa"></label><label class="cf">Tipo<input data-cl="${esc(x.id)}.tipo" value="${esc(x.tipo||'')}" list="loctipos" placeholder="Bar, oficina, esconderijo…"></label><label class="cf">Descrição <span class="small">(o que os jogadores veem quando você revelar)</span><textarea data-cl="${esc(x.id)}.d" rows="3">${esc(x.d||'')}</textarea></label><label class="cf">Segredo <span class="small">(só você vê)</span><textarea data-cl="${esc(x.id)}.nota" rows="2" placeholder="Quem manda, o que esconde, o que acontece lá…">${esc(x.nota||'')}</textarea></label><div class="colfim"><button class="solid" data-a="mp_led" data-i="">Pronto</button>${locRm===x.id?`<button class="red" data-a="mp_lrm" data-i="${esc(x.id)}">Confirmar remoção</button><button class="ghost" data-a="mp_lrm0">Cancelar</button>`:`<button class="ghost" data-a="mp_lrm" data-i="${esc(x.id)}">Remover lugar</button>`}</div></li>`}
function locHTML(n){const L=n.loc||[];
 const rows=L.map(x=>locEd===x.id?locFormHTML(x):`<li class="cl loc${x.p?' on':''}">${olhoBtn(!!x.p,'loc',x.id,x.n||'lugar')}<div class="clt"><div class="loch"><b>${esc(x.n||'Lugar sem nome')}</b>${x.tipo?`<span class="loct">${esc(x.tipo)}</span>`:''}</div>${x.d?`<p>${esc(x.d)}</p>`:''}${x.nota?`<p class="locs"><b>Segredo:</b> ${esc(x.nota)}</p>`:''}</div><button class="ico sm loced" data-a="mp_led" data-i="${esc(x.id)}" aria-label="Editar ${esc(x.n||'lugar')}">✎</button></li>`).join('');
 return `<div class="colsec"><h4>Lugares<span>${L.filter(x=>x.p).length}/${L.length}</span></h4>${L.length?`<ul class="colist">${rows}</ul>`:'<p class="small" style="margin:0 0 6px">Bares, oficinas, esconderijos, casas de NPCs… crie os lugares desta cidade.</p>'}<button class="coladd" data-a="mp_ladd">+ Novo lugar</button><datalist id="loctipos">${LOCT.map(t=>`<option value="${t}">`).join('')}</datalist></div>`}
function locSet(path,v){const [id,c]=path.split('.');const n=cidNt(mapaSel,true);const x=(n.loc||[]).find(y=>y.id===id);if(!x||!['n','tipo','d','nota'].includes(c))return;x[c]=String(v).slice(0,c==='n'||c==='tipo'?80:3000);cidSalvar()}
const PINT=[['perigo','Perigo','!','#ff3d4f'],['misterio','Mistério','?','#c77dff'],['tesouro','Tesouro','✕','#ffcf5a'],['abrigo','Abrigo','⌂','#3dff7a'],['acampamento','Acampamento','▲','#ff9a3d'],['morte','Morte','☠','#ff6a8b'],['ponto','Ponto','●','#29d8ff']];
const pinT=ic=>PINT.find(t=>t[0]===ic)||PINT[6];
function pinsSVG(L,M){return `<g class="mpins">${L.map(p=>{const t=pinT(p.ic);return `<g class="mpin${p.id===pinSel?' on':''}${M&&!p.p?' oc':''}" data-pin="${esc(p.id)}" transform="translate(${+p.x||0} ${+p.y||0})" tabindex="0" role="button" aria-label="Marcador: ${esc(p.n||t[1])}${M?(p.p?' (visível)':' (oculto)'):''}" style="--pc:${t[3]}"><circle class="ph" cy="-34" r="30"/><path class="pb" d="M0 0-17-26a21 21 0 1 1 34 0Z"/><text class="pg" y="-30" text-anchor="middle" font-size="22">${t[2]}</text>${p.n?`<text class="pl" y="24" text-anchor="middle" font-size="22">${esc(p.n)}</text>`:''}</g>`}).join('')}</g>`}
function pinListHTML(L,M){if(!L.length&&!M)return '';
 return `<div class="pinlist"><span class="small">Marcadores:</span>${L.map(p=>{const t=pinT(p.ic);return `<button class="pinchip${p.id===pinSel?' on':''}${M&&!p.p?' oc':''}" style="--pc:${t[3]}" data-a="mp_pin" data-i="${esc(p.id)}" aria-pressed="${p.id===pinSel}"><b>${t[2]}</b>${esc(p.n||t[1])}</button>`}).join('')}${M?(L.length?'':'<span class="small">nenhum ainda. Use “+ Marcador” e toque no mapa.</span>'):''}</div>`}
function pinEdHTML(p){const t=pinT(p.ic);
 return `<div class="card mcard colinha pined" style="--c:${t[3]}"><div class="coltopo"><p class="kicker colk">Marcador no mapa · ${p.p?'a mesa vê':'só você vê'}</p><div class="colh"><h3>${esc(p.n||'Marcador sem nome')}</h3>${olhoBtn(!!p.p,'pin',p.id,p.n||'marcador',true)}</div></div>
 <label class="cf">Nome<input data-pf="${esc(p.id)}.n" value="${esc(p.n||'')}" placeholder="Ex.: Ponte caída"></label>
 <div class="cf"><span>Tipo</span><div class="pintipos" role="group" aria-label="Tipo do marcador">${PINT.map(([k,r,g,c])=>`<button class="${p.ic===k?'on':''}" style="--pc:${c}" data-a="mp_pinic" data-k="${k}" aria-pressed="${p.ic===k}"><b>${g}</b>${r}</button>`).join('')}</div></div>
 <label class="cf">Descrição <span class="small">(os jogadores veem quando você revelar)</span><textarea data-pf="${esc(p.id)}.d" rows="3">${esc(p.d||'')}</textarea></label>
 <label class="cf">Segredo <span class="small">(só você vê)</span><textarea data-pf="${esc(p.id)}.nota" rows="2">${esc(p.nota||'')}</textarea></label>
 <div class="colfim"><button class="solid" data-a="mp_pinx">Pronto</button><button data-a="mp_pinmov">Mover no mapa</button>${pinRm?`<button class="red" data-a="mp_pinrm">Confirmar remoção</button><button class="ghost" data-a="mp_pinrm0">Cancelar</button>`:`<button class="ghost" data-a="mp_pinrm">Remover</button>`}</div></div>`}
function pinPubHTML(p){const t=pinT(p.ic);return `<div class="card mcard" style="--c:${t[3]}"><p class="kicker">Marcador no mapa · ${t[1]}</p><h3>${esc(p.n||t[1])}</h3>${p.d?`<p style="margin:6px 0 10px">${esc(p.d)}</p>`:'<p class="small">O mestre marcou este ponto.</p>'}<button class="ghost" data-a="mp_pinx">Voltar à cidade</button></div>`}
function pinSet(path,v){const [id,c]=path.split('.');const p=mpins.find(x=>x.id===id);if(!p||!['n','d','nota'].includes(c))return;p[c]=String(v).slice(0,c==='n'?60:3000);cidSalvar()}
function mapaClique(e){if(!e.target.closest)return false;const svg=e.target.closest('section[data-tab=mapa] .mframe svg.baia');
 if(pinModo&&svg&&souMestreVtt()){const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse());const x=Math.round(Math.max(24,Math.min(1376,q.x))),y=Math.round(Math.max(70,Math.min(980,q.y)));
  if(pinModo==='mover'){const p=mpins.find(p=>p.id===pinSel);if(p){p.x=x;p.y=y}toast('Marcador movido.')}else{const id='p'+Date.now().toString(36)+(cidSeq++);mpins.push({id,x,y,n:'',ic:'perigo',d:'',nota:'',p:false});pinSel=id;pinRm=false}
  pinModo='';cidSalvar();render();setTimeout(()=>{const i=document.querySelector(`section[data-tab=mapa] [data-pf="${pinSel}.n"]`);if(i&&!i.value)i.focus()},40);return true}
 const pg=e.target.closest('section[data-tab=mapa] .mpin');if(pg){pinSel=pg.dataset.pin===pinSel?'':pg.dataset.pin;pinRm=false;render();return true}
 return false}
/* avisos de revelação */
function novAdd(txt,k){mnov.unshift({t:Date.now(),txt:String(txt).slice(0,140),k:k||''});if(mnov.length>8)mnov.length=8}
let novVisto=null,novPend=[],mapaNovo=false;try{const v=localStorage.getItem('tenebra.novvisto');novVisto=v?+v:null}catch(e){}
function novChecar(){const L=pubMapa.nov||[];const max=L.reduce((a,x)=>Math.max(a,+x.t||0),0);
 if(novVisto===null){novVisto=max||1;try{localStorage.setItem('tenebra.novvisto',String(novVisto))}catch(e){}return}
 const nv=L.filter(x=>+x.t>novVisto);if(!nv.length)return;novVisto=max;try{localStorage.setItem('tenebra.novvisto',String(novVisto))}catch(e){}
 novPend=nv.concat(novPend).slice(0,6);if(tab!=='mapa')mapaNovo=true;novMostrar();novBadge();try{if(typeof sDice==='function'&&!prefs.mudo)sDice(1)}catch(e){}}
function novBadge(){const b=document.querySelector('nav.hnav button[data-tab=mapa]');if(b)b.classList.toggle('novo',mapaNovo)}
function novMostrar(){let el=document.getElementById('novbox');if(!novPend.length){if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.id='novbox';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.append(el)}
 el.innerHTML=`<div class="novh"><span class="novi" aria-hidden="true">${olhoSVG}</span><b>O mestre revelou</b></div><ul>${novPend.map(x=>`<li>${esc(x.txt)}</li>`).join('')}</ul><div class="row" style="gap:6px;flex-wrap:wrap"><button class="solid" data-a="mp_novver">Ver no mapa</button><button class="ghost" data-a="mp_novok">Ok</button></div>`}
/* escudo do mestre */
let escFech=new Set();
function repMiniHTML(){const L=repLista();if(!L.length)return '<p class="small">Nenhum grupo. Crie na aba Mapa.</p>';
 return `<ul class="repmini">${L.map(x=>{const v=Math.max(-3,Math.min(3,+mrep.v[x.k]||0));return `<li class="${x.p?'on':''}" style="--fc:${esc(x.cor||'#b54dff')};--c:${REPC[v+3]}"><span class="repdot" aria-hidden="true"></span><b>${esc(x.n||'Sem nome')}</b><span class="rml">${REPN[v+3]} <small>${v>0?'+':''}${v}</small></span><span class="rmb"><button data-a="mp_rep" data-k="${esc(x.k)}" data-d="-1" aria-label="Piorar com ${esc(x.n)}">−</button><button data-a="mp_rep" data-k="${esc(x.k)}" data-d="1" aria-label="Melhorar com ${esc(x.n)}">+</button></span>${olhoBtn(!!x.p,'repf',x.k,x.n||'grupo')}</li>`}).join('')}</ul>`}
function escHTML(){const k=mapaSel;const c=CIDADES[k]||CIDADES.sotero;const aqui=vtt.aqui||'';
 const sec=(id,t,h)=>`<details class="escsec" data-es="${id}"${escFech.has(id)?'':' open'}><summary>${t}</summary><div class="escb">${h}</div></details>`;
 return `<div class="eschd"><div><p class="kicker colk">Só você vê</p><h3>Escudo do mestre</h3></div><button class="ico sm" data-a="mp_escx" aria-label="Fechar escudo">✕</button></div>
 ${sec('cid',`Cidade${aqui===k?' atual':''}: <b style="color:${c.cor}">${esc(c.n)}</b>`,`<div class="chips escchips" role="group" aria-label="Cidades">${CIDORD.map(x=>`<button class="chip${x===k?' on':''}" data-a="mp_sel" data-k="${x}" style="--c:${CIDADES[x].cor}" aria-pressed="${x===k}">${esc(CIDADES[x].n)}${x===aqui?' ●':''}</button>`).join('')}</div>${colinhaHTML(k)}`)}
 ${sec('ini','Combate e iniciativa',turnoBarHTML(true))}
 ${sec('rep','Reputação do bando',repMiniHTML())}
 ${sec('dad','Dados',`${secTogHTML()}<div class="tdice">${['d3','d6','d66','nd6'].map(x=>`<button data-a="mp_escd" data-x="${x}">${x==='nd6'?tools.n+'d6':x}</button>`).join('')}</div>${tools.res?`<div class="tres escres diceres">${tools.res.dice.map(x=>dieHTML(x)).join('')}<span class="tot">${esc(tools.res.tot)}</span></div>`:''}${allRolls().length?rollsHTML(4,true):''}`)}
 ${sec('not','Anotações da sessão',`<textarea data-esn="1" rows="5" aria-label="Anotações da sessão" placeholder="Nomes inventados na hora, pendências, quem deve o quê…">${esc(msess)}</textarea>`)}`}
function escRender(){let el=document.getElementById('escudo');const fb=document.querySelector('.fabesc');const on=escAberto&&souMestreVtt();
 if(!on){if(el)el.remove();if(fb)fb.classList.remove('on');return}
 if(!el){el=document.createElement('aside');el.id='escudo';el.setAttribute('aria-label','Escudo do mestre');document.body.append(el)}
 const sc=el.scrollTop;el.innerHTML=escHTML();el.scrollTop=sc;if(fb)fb.classList.add('on');
 const r=tools.res;if(r&&r.fresh){r.fresh=false;rolarDados('#escudo .escres .die')}}
document.addEventListener('toggle',ev=>{const d=ev.target;if(d&&d.dataset&&d.dataset.es){d.open?escFech.delete(d.dataset.es):escFech.add(d.dataset.es)}},true);
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&escAberto&&!tools.aba&&!$('#cartao')){escAberto=false;escRender()}});
function cidPubHTML(k,o,prev){const c=CIDADES[k];
 const ban=prev?`<div class="colprev"><span>Prévia: é isso que os jogadores veem.</span><button data-a="mp_prev">Voltar à colinha</button></div>`:'';
 if(!o)return `<div class="card mcard" style="--c:${c.cor}">${ban}<p class="kicker">O que vocês sabem</p><h3>${esc(c.n)}</h3><p class="small" style="margin:8px 0 0">Vocês ainda não sabem nada sobre este lugar. Quando o bando chegar, o mestre conta.</p></div>`;
 return `<div class="card mcard" style="--c:${c.cor}">${ban}<p class="kicker">O que vocês sabem</p><h3>${esc(c.n)}</h3>${o.ant?`<p class="small" style="margin:0 0 6px">${esc(o.ant)}</p>`:''}${o.frase?`<p class="mfrase">“${esc(o.frase)}”</p>`:''}
 ${o.quem||o.papel?`<dl class="mdl">${o.quem?`<dt>Quem vive lá</dt><dd>${esc(o.quem)}</dd>`:''}${o.papel?`<dt>Papel na Baía</dt><dd>${esc(o.papel)}</dd>`:''}</dl>`:''}
 ${o.it?`<ul class="mit">${o.it.map(([t,d])=>`<li>${t?`<b>${esc(t)}${d?':':''}</b> `:''}${esc(d)}</li>`).join('')}</ul>`:''}
 ${o.tab?`<h4 class="sfxh">${esc(o.tabT||'Lista')}</h4><ul class="mit mtab">${o.tab.map(([t,d])=>`<li><b>${esc(t)}</b> ${esc(d)}</li>`).join('')}</ul>`:''}
 ${o.loc?`<h4 class="sfxh">Lugares conhecidos</h4><ul class="mit">${o.loc.map(l=>`<li><b>${esc(l.n)}</b>${l.tipo?` <span class="loct">${esc(l.tipo)}</span>`:''}${l.d?` — ${esc(l.d)}`:''}</li>`).join('')}</ul>`:''}</div>`}
function mapaHTML(){const c=CIDADES[mapaSel]||CIDADES.sotero;const M=souMestreVtt();const aqui=vtt.aqui||'';
 if(M&&cidPronto()&&vtt.rep)setTimeout(repMigrar,0);
 const prev=M&&mapaPrev;const PD=prev?cidPubDoc():pubMapa;const PL=M&&!prev?mpins:(PD.pins||[]);
 const psel=pinSel&&PL.find(p=>p.id===pinSel);
 const card=psel?(M&&!prev?pinEdHTML(psel):pinPubHTML(psel)):M&&!prev?colinhaHTML(mapaSel):cidPubHTML(mapaSel,(PD.c||{})[mapaSel],prev);
 return `<section class="band" data-tab="mapa"><div class="wrap">
 <div class="hero"><div><p class="kicker">O mundo de 2326</p><h2 class="hbig">Mapa da Baía</h2><p class="small" style="margin:6px 0 0">Sete cidades: o único lugar onde se sabe que existem humanos. A moeda é ficha de pôquer e escambo.${aqui&&CIDADES[aqui]?` <b style="color:var(--g)">O bando está em ${esc(CIDADES[aqui].n)}.</b>`:''}</p></div>
 ${M?`<div class="row heroact"><button class="solid" data-a="v_baia">Usar no tabuleiro</button></div>`:''}</div>
 <div class="mgrid"><div class="mframe vboard${pinModo?' pinmodo':''}"><div class="vbh"><span class="vbt">Baía Estilhaço</span><span class="vbc">${pinModo?(pinModo==='mover'?'Toque no novo lugar do marcador.':'Toque no mapa onde quer o marcador.'):M&&!prev?'Toque numa cidade para abrir a colinha dela.':'Toque numa cidade para ver o que vocês sabem.'}</span>${M&&!prev?`<button class="vbpin${pinModo?' on':''}" data-a="mp_pinmodo" aria-pressed="${!!pinModo}">${pinModo?'Cancelar':'+ Marcador'}</button>`:''}</div>${baiaSVG('m',aqui).replace('class="cid" data-cid="'+mapaSel+'"','class="cid on" data-cid="'+mapaSel+'"').replace(/<\/svg>\s*$/,pinsSVG(PL,M&&!prev)+'</svg>')}${pinListHTML(PL,M&&!prev)}</div>
 <div class="mside"><div class="chips" role="group" aria-label="Cidades">${CIDORD.map(k=>`<button class="chip${k===mapaSel?' on':''}" data-a="mp_sel" data-k="${k}" style="--c:${CIDADES[k].cor}" aria-pressed="${k===mapaSel}">${esc(CIDADES[k].n)}</button>`).join('')}</div>
  ${card}
 </div></div>${repHTML(prev)}</div></section>`}

/* ================== FACÇÕES (oponentes prontos) ================== */
const FACOES={
 verde:{n:'Cadarço Verde',tipo:'Traficante do Purgatório',est:'mutado',ic:'saqueador',cor:'#3dff7a',pn:'Durão',disp:{f:2,e:3,r:2,l:1},barra:6,arma:{nome:'Faca de seringa',dist:'corpo'},desc:'Leva drogas misturadas com Tenebra para dentro de Grande Sotero.',tat:'Evita briga aberta. Oferece amostra grátis, foge e volta com reforço.',saque:'Frasco de droga com Tenebra e 1d6 fichas de pôquer.'},
 azul:{n:'Cadarço Azul',tipo:'Capanga de ringue',est:'pele',ic:'saqueador',cor:'#29a8ff',pn:'Durão',disp:{f:3,e:2,r:1,l:2},barra:6,arma:{nome:'Soco-inglês de corrente',dist:'corpo'},desc:'Tráfico de pessoas e ringues de apostas.',tat:'Cerca o alvo em dupla, tenta derrubar e amarrar para vender depois.',saque:'Corrente, bilhete de aposta e 1d6 fichas.'},
 branco:{n:'Cadarço Branco',tipo:'Dono de estabelecimento',est:'pele',ic:'pessoa',cor:'#f3edff',pn:'Fraco',disp:{f:1,e:1,r:1,l:1},barra:4,arma:{nome:'Escopeta de balcão',dist:'curta'},desc:'Neutros, donos de bares, oficinas e pensões.',tat:'Só luta para defender o próprio negócio. Aceita pagamento para parar.',saque:'O caixa do dia: 2d6 fichas.'},
 preto:{n:'Cadarço Preto',tipo:'Mercenário de aluguel',est:'amortal',ic:'caveira',cor:'#a7a7b3',pn:'Chefe',disp:{f:3,e:5,r:3,l:2},barra:8,arma:{nome:'Rifle de mira remendado',dist:'longa'},desc:'Mercenários e assassinos com código de conduta.',tat:'Cumpre o contrato e nada mais. Aceita rendição e não ataca quem está desarmado.',saque:'Contrato assinado, munição e 2d6 fichas.'},
 roxo:{n:'Cadarço Roxo',tipo:'Arruaceiro',est:'mutado',ic:'saqueador',cor:'#b026ff',pn:'Fraco',disp:{f:2,e:1,r:0,l:1},barra:4,arma:{nome:'Taco com pregos',dist:'corpo'},desc:'Arruaceiros sem causa.',tat:'Avança gritando, quebra tudo e foge quando o primeiro cai.',saque:'Lata de spray roxo e 1d3 fichas.'},
 kane:{n:'Guarda Kane',tipo:'Polícia da Baía',est:'amortal',ic:'pessoa',cor:'#29d8ff',pn:'Durão',disp:{f:2,e:3,r:2,l:1},barra:6,arma:{nome:'Pistola de serviço',dist:'curta'},desc:'Força policial da Família Kane, treinada na Floresta Armada.',tat:'Pede documento, chama reforço pelo rádio e atira se houver resistência.',saque:'Distintivo Kane, rádio e munição.'},
 constructo:{n:'Constructo',tipo:'Perigo da Fornalha',est:'robota',ic:'drone',cor:'#ffb020',pn:'Chefe',disp:{f:5,e:3,r:2,l:3},barra:8,arma:{nome:'Garra hidráulica',dist:'corpo'},desc:'Amontoado de sucata que se move sozinho pelos ferros-velhos da Fornalha.',tat:'Ataca o que faz mais barulho e ignora quem fica parado.',saque:'Muitas Tralhas Mecânicas e um Drive queimado.'},
 praga:{n:'Rejeitado de Praga',tipo:'Irmão de Praga',est:'amortal',ic:'tenebroso',cor:'#7dff3d',pn:'Durão',disp:{f:2,e:2,r:1,l:3},barra:6,arma:{nome:'Lança de cano',dist:'corpo'},desc:'Amortal rejeitado da irmandade de Praga. Hostil a quem não é Amortal.',tat:'Testa se o alvo é Amortal. Se não for, chama os irmãos.',saque:'Amuleto de Praga e Tralhas Orgânicas.'}};
let facSel='verde';
function facHTML(){const chip=([k,F])=>`<button class="chip${facSel===k?' on':''}" data-a="v_facsel" data-k="${esc(k)}" style="--c:${esc(F.cor)}" aria-pressed="${facSel===k}">${esc(F.n)}</button>`;
 if(!facGet(facSel))facSel='verde';const F=facGet(facSel);
 return `<details class="best" id="vfac"${vttFacOpen?' open':''}><summary>Facções e monstros: oponentes prontos</summary>
 <div class="small" style="margin:8px 0 4px">Facções da Baía</div>
 <div class="chips facchips" role="group" aria-label="Facção">${Object.entries(FACOES).map(chip).join('')}</div>
 <div class="small" style="margin:10px 0 4px">Seu bestiário</div>
 <div class="chips facchips" role="group" aria-label="Seus monstros">${Object.entries(meusMon).map(chip).join('')}<button class="chip monadd" data-a="v_monnovo">+ Novo monstro</button></div>
 ${monEd?monFormHTML():`<div class="faccard" style="--c:${F.cor}"><div class="fachd"><span class="tav ic" style="--c:${F.cor}"><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${TKI[F.ic][1]}</svg></span><div><b>${esc(F.n)}</b><p class="small" style="margin:0">${F.tipo?esc(F.tipo)+' · ':''}${esc(ESTIRPES[F.est].n)} · ${esc(F.pn)}</p></div></div>
  <p class="small" style="margin:6px 0">${esc(F.desc)}</p>
  <p class="gstat">${['f','e','r','l'].map(k=>`<span><b>${DN[k]}</b> ${F.disp[k]}</span>`).join('')}<span><b>Feridas</b> ${F.barra}</span></p>
  <p class="small" style="margin:4px 0"><b style="color:var(--ink)">Ataque:</b> ${esc(F.arma.nome)} (${esc(DIST[F.arma.dist][0])}) · <b style="color:var(--ink)">Tática:</b> ${esc(F.tat)} · <b style="color:var(--ink)">Saque:</b> ${esc(F.saque)}</p>
  <div class="vbar" style="margin-top:8px"><select id="vfq" aria-label="Quantidade" style="width:auto">${[1,2,3,4,5,6].map(n=>`<option value="${n}">${n}×</option>`).join('')}</select><button class="solid" data-a="v_facadd">Pôr no tabuleiro</button><button data-a="v_facficha">Criar ficha editável</button>${F.custom?'<button data-a="v_monedit">Editar</button><button class="ghost" data-a="v_mondel">Excluir</button>':''}</div></div>`}</details>`}
let vttFacOpen=false;
function opDe(t){return t&&t.fac&&facGet(t.fac)}
/* ================== INICIATIVA NO TABULEIRO ================== */
function turnoAtual(){const T=vtt.turno;if(!T||!T.ordem||!T.ordem.length)return null;return T.ordem[T.atual||0]||null}
function ehVez(t){const o=turnoAtual();if(!o)return false;if(o.tok)return o.tok===t.id;if(o.id)return t.fid===o.id;return false}
function turnoBarHTML(M){const T=vtt.turno;const on=T&&T.ordem&&T.ordem.length;
 if(!on&&!M)return '';
 return `<div class="vturno">${on?`<b>Rodada ${T.rodada||1}</b>${T.ordem.map((o,i)=>`<span class="tchip${i===(T.atual||0)?' on':''}${o.ko?' ko':''}" style="--c:${esc(o.cor||'#b54dff')}"><i>${esc(o.ini)}</i>${esc(o.nome)}</span>`).join('')}`:'<b>Combate</b><span class="small">Ninguém na vez. Role a iniciativa de todos que estão no tabuleiro.</span>'}
  ${M?`<span class="tctl">${on?`<button class="solid" data-a="v_prox">Próxima vez</button><button class="ghost" data-a="v_fim">Encerrar combate</button>`:`<button class="solid" data-a="v_ini">Rolar iniciativa</button>`}</span>`:''}</div>`}
/* ================== NEBLINA ================== */
const NC=20,NR=14;let vttPincel='',nevPint=null;
function nevStr(){const n=vtt.nev;return n&&n.c&&n.c.length===NC*NR?n.c:'1'.repeat(NC*NR)}
function nevOn(){return !!(vtt.nev&&vtt.nev.on)}
function celulaDe(x,y){return Math.min(NR-1,Math.max(0,Math.floor(y/100*NR)))*NC+Math.min(NC-1,Math.max(0,Math.floor(x/100*NC)))}
function nevHTML(M){if(!nevOn())return '';const c=nevStr();return `<div class="nevoa${M?' mestre':''}" aria-hidden="true">${[...c].map(v=>`<i${v==='1'?' class="h"':''}></i>`).join('')}</div>`}
function escondido(t){if(!nevOn()||vtt.modo!=='mapa'||souMestreVtt())return false;if(t.src!=='m')return false;if(t.tipo!=='npc')return false;return nevStr()[celulaDe(+t.x||50,+t.y||50)]==='1'}
function nevPintar(e){const m=$('#vmapa');if(!m)return;const r=m.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;if(x<0||y<0||x>100||y>100)return;
 const i=celulaDe(x,y);const v=vttPincel==='esc'?'1':'0';let c=nevStr();if(c[i]===v)return;c=c.slice(0,i)+v+c.slice(i+1);vtt.nev={on:true,c};const cell=m.querySelectorAll('.nevoa i')[i];if(cell)cell.classList.toggle('h',v==='1')}
document.addEventListener('pointerdown',e=>{if(!vttPincel||!souMestreVtt())return;const m=e.target.closest&&e.target.closest('#vmapa');if(!m)return;e.preventDefault();nevPint=true;nevPintar(e)},true);
document.addEventListener('pointermove',e=>{if(nevPint)nevPintar(e)});
document.addEventListener('pointerup',()=>{if(nevPint){nevPint=null;vttUpd=Date.now();vttSalvar()}});
/* ================== MOMENTO DE CENA ================== */
const MESTILO={chegada:['Chegada','#b54dff',''],perigo:['Perigo','#ff3d4f','trovao'],tenebra:['Tenebra','#7dff3d','sussurro'],memoria:['Memória','#ffcf5a',''],revelacao:['Revelação','#29d8ff','alarme']};
let momento=null,momFechado='',momRasc={tit:'',sub:'',estilo:'chegada',img:'',som:''},momPrim=true;
function momentoCardHTML(){const R=momRasc;const ativo=momento&&momento.ativo;
 return `<div class="card momcard"><h3>Momento de cena</h3><p class="small" style="margin:0 0 8px">Mostra um título grande na tela de todos, com imagem e trilha.</p>
  <input id="momt" placeholder="Título (ex.: Vocês chegaram ao Purgatório)" value="${esc(R.tit)}" aria-label="Título do momento">
  <textarea id="moms" rows="2" placeholder="Subtítulo ou fala curta" aria-label="Subtítulo do momento" style="margin-top:6px">${esc(R.sub)}</textarea>
  <div class="vbar" style="margin-top:6px"><select id="mome" aria-label="Estilo" style="width:auto">${Object.entries(MESTILO).map(([k,v])=>`<option value="${k}"${R.estilo===k?' selected':''}>${v[0]}</option>`).join('')}</select>
   <select id="momsom" aria-label="Trilha ao mostrar" style="width:auto;flex:1"><option value="">Manter a trilha</option>${SONS.map(([k,n])=>`<option value="${k}"${R.som===k?' selected':''}>${n}</option>`).join('')}</select></div>
  <div class="vbar" style="margin-top:6px"><label class="btnlike">${R.img?'Trocar imagem':'Pôr imagem'}<input type="file" id="momimg" accept="image/*" hidden></label>${R.img?`<img class="momth" src="${R.img}" alt="Imagem do momento"><button class="ghost" data-a="mo_semimg">Tirar</button>`:''}</div>
  <div class="vbar" style="margin-top:8px"><button class="solid" data-a="mo_ir">Mostrar para todos</button>${ativo?`<button class="red" data-a="mo_fim">Encerrar para todos</button>`:''}</div></div>`}
function momentoRender(){let el=$('#momento');if(!el){el=document.createElement('div');el.id='momento';document.body.append(el)}
 const m=momento;const show=m&&m.ativo&&m.id!==momFechado;
 if(!show){el.className='';el.innerHTML='';return}
 if(el.dataset.id===m.id&&el.className)return;el.dataset.id=m.id;const E=MESTILO[m.estilo]||MESTILO.chegada;
 el.className='on est-'+(m.estilo||'chegada');el.style.setProperty('--c',E[1]);
 el.innerHTML=`<div class="mombg"${m.img?` style="background-image:url('${m.img}')"`:''}></div><div class="momscan"></div>
  <div class="momtx" role="dialog" aria-modal="true" aria-labelledby="momtit"><p class="momk">${esc(E[0])}</p><h2 id="momtit" class="momh" data-t="${esc(m.tit||'')}">${esc(m.tit||'')}</h2>${m.sub?`<p class="momsub">${esc(m.sub)}</p>`:''}
  <div class="vbar" style="justify-content:center;margin-top:18px"><button class="solid" id="momok">Continuar</button>${souMestreVtt()&&papel!=='local'?`<button class="red" data-a="mo_fim">Encerrar para todos</button>`:''}</div></div>`;
 const ok=$('#momok');ok.addEventListener('click',()=>{momFechado=m.id;momentoRender()});setTimeout(()=>ok.focus(),50);
 if(E[2]&&prefs.som&&(souMestreVtt()||prefs.seguir!==false))setTimeout(()=>tocarSfx(E[2]),250)}
function momSalvar(){if(papel==='mestre')wdoc('vtt/momento',()=>JSON.parse(JSON.stringify(momento)),100)}
function subMomento(){db.doc('vtt/momento').onSnapshot(sn=>{if(!sn.exists){momPrim=false;return}const d=JSON.parse(JSON.stringify(sn.data()||{}));
 if(papel==='mestre'&&momento&&(d.upd||0)<(momento.upd||0))return;momento=d;momPrim=false;momentoRender();agendarRender()},()=>{})}
function anunciar(o){momento={id:rid(),ativo:true,tit:o.tit,sub:o.sub||'',estilo:o.estilo||'chegada',img:o.img||'',upd:Date.now()};momFechado='';
 if(o.som&&typeof o.som==='object'){somMesa.amb=Object.assign({},o.som);somSalvar();ambSync();somSel()}else if(o.som){somMesa.amb={[o.som]:70};somSalvar();ambSync();somSel()}
 momSalvar();momentoRender();render()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&momento&&momento.ativo&&momento.id!==momFechado){momFechado=momento.id;momentoRender()}});
/* ================== REPUTAÇÃO ================== */
const REPF=[['kane','Família Kane','Polícia e militares'],['krueger','Família Krueger','Medicina e o Antígeno'],['sacarose','Família Sacarose','O muro e as ciências'],['verde','Cadarço Verde','Tráfico com Tenebra'],['azul','Cadarço Azul','Ringues e tráfico de pessoas'],['branco','Cadarço Branco','Donos de estabelecimentos'],['preto','Cadarço Preto','Mercenários'],['roxo','Cadarço Roxo','Arruaceiros'],['robotas','Robotas da Fornalha','Ferro-velho e implantes'],['praga','Irmandade de Praga','Amortais rejeitados']];
const REPCOR={kane:'#29d8ff',krueger:'#ff6a8b',sacarose:'#ffcf5a',verde:'#3dff7a',azul:'#29a8ff',branco:'#f3edff',preto:'#a7a7b3',roxo:'#b026ff',robotas:'#ffb020',praga:'#7dff3d'};
const REPN=['Jurados de morte','Hostis','Desconfiados','Neutros','Simpáticos','Aliados','Leais'];
const REPC=['#ff3d4f','#ff6a8b','#ffb020','#b4a7cb','#7dd3ff','#3dff7a','#3dff7a'];
let repEd=false,repOrig=false;
function repLista(){return mrep.f||REPF.map(([k,n,d])=>({k,n,d,cor:REPCOR[k]||'#b54dff',p:!!mrep.p}))}
function repMk(){if(!mrep.f){mrep.f=repLista();delete mrep.p}return mrep.f}
function repPub(){const L=repLista().filter(x=>x.p).map(x=>({n:x.n,d:x.d||'',cor:x.cor||'#b54dff',v:Math.max(-3,Math.min(3,+mrep.v[x.k]||0))}));return L.length?L:null}
function repPubLista(r){if(!r)return [];if(Array.isArray(r))return r;return REPF.map(([k,n,d])=>({n,d,cor:REPCOR[k],v:+r[k]||0}))}
function repTile(x,v,M){v=Math.max(-3,Math.min(3,+v||0));const lv=REPC[v+3];
 return `<li class="rept${M?(x.p?' on':' off'):''}" style="--fc:${esc(x.cor||'#b54dff')};--c:${lv}">
 <div class="repth"><span class="repdot" aria-hidden="true"></span><div class="repn"><b>${esc(x.n||'Sem nome')}</b>${x.d?`<span class="small">${esc(x.d)}</span>`:''}</div>${M?olhoBtn(!!x.p,'repf',x.k,x.n||'facção'):''}</div>
 <div class="repmeter">${M?`<button class="repb" data-a="mp_rep" data-k="${esc(x.k)}" data-d="-1" aria-label="Piorar com ${esc(x.n)}">−</button>`:''}
 <div class="repbar" role="meter" aria-valuemin="-3" aria-valuemax="3" aria-valuenow="${v}" aria-label="Reputação com ${esc(x.n)}: ${REPN[v+3]}">${[-3,-2,-1,0,1,2,3].map(i=>`<i class="${i===0?'z ':''}${(v<0&&i>=v&&i<0)||(v>0&&i<=v&&i>0)||(v===0&&i===0)?'on':''}"></i>`).join('')}</div>
 ${M?`<button class="repb" data-a="mp_rep" data-k="${esc(x.k)}" data-d="1" aria-label="Melhorar com ${esc(x.n)}">+</button>`:''}</div>
 <div class="repl"><span>${REPN[v+3]}</span><small>${v>0?'+':''}${v}</small></div></li>`}
function repHTML(prev){const M=souMestreVtt()&&!prev;
 if(!M){const L=prev?(repPub()||[]):repPubLista(pubMapa.rep);if(!L.length)return '';
  return `<div class="card repcard"><h3>Reputação do bando</h3><p class="small" style="margin:0 0 12px">Como estes grupos da Baía enxergam o bando.</p><ul class="replist">${L.map(x=>repTile(x,x.v,false)).join('')}</ul></div>`}
 const L=repLista();const np=L.filter(x=>x.p).length;
 if(repEd)return `<div class="card repcard colinha ed"><p class="kicker colk">Colinha do mestre · editando</p><h3>Reputação do bando</h3><p class="small" style="margin:0 0 12px">Renomeie, troque a cor, crie gangues, famílias, pessoas ou qualquer grupo.</p>
  <div class="repedl">${L.map(x=>`<div class="reped" style="--fc:${esc(x.cor||'#b54dff')}"><input type="color" data-rf="${esc(x.k)}.cor" value="${esc(x.cor||'#b54dff')}" aria-label="Cor de ${esc(x.n)}"><input data-rf="${esc(x.k)}.n" value="${esc(x.n)}" placeholder="Nome do grupo" aria-label="Nome"><input data-rf="${esc(x.k)}.d" value="${esc(x.d||'')}" placeholder="Quem são (aparece para os jogadores)" aria-label="Descrição de ${esc(x.n)}"><button class="ghost" data-a="mp_rfrm" data-k="${esc(x.k)}" aria-label="Remover ${esc(x.n)}">Remover</button></div>`).join('')}</div>
  <button class="coladd" data-a="mp_rfadd">+ Novo grupo</button>
  <div class="colfim"><button class="solid" data-a="mp_rfed">Pronto</button>${repOrig?`<span class="small" style="color:var(--pink)">Voltar para as 10 facções originais? Grupos criados por você serão apagados.</span><button class="red" data-a="mp_rforig">Sim, restaurar</button><button class="ghost" data-a="mp_rforig0">Cancelar</button>`:`<button class="ghost" data-a="mp_rforig">Restaurar lista original</button>`}</div></div>`;
 return `<div class="card repcard colinha"><div class="colh"><div><p class="kicker colk">Colinha do mestre · só você vê</p><h3>Reputação do bando</h3></div><span class="colct${np?' on':''}"><b>${np}</b>/${L.length} visíveis</span></div>
 <p class="small" style="margin:4px 0 10px">Toque no olho de cada grupo para mostrar aos jogadores só a relação que você quiser.</p>
 <div class="colbar rbar" role="group" aria-label="Ações da reputação"><button data-a="mp_rfed">✎ Editar grupos</button><button data-a="mp_rfadd">+ Novo grupo</button><button data-a="mp_reptudo" data-v="1">${olhoSVG} Mostrar todos</button><button data-a="mp_reptudo" data-v="0">${olhoXSVG} Esconder todos</button></div>
 ${L.length?`<ul class="replist">${L.map(x=>repTile(x,mrep.v[x.k],true)).join('')}</ul>`:'<p class="small">Nenhum grupo. Toque em “Novo grupo”.</p>'}</div>`}
/* ================== CÓPIA DE SEGURANÇA ================== */
function backupHTML(){return `<div class="card bkcard"><div><b>Cópia de segurança da mesa</b><p class="small" style="margin:2px 0 0">Baixa tudo num arquivo: fichas (inclusive as dos jogadores), campanhas, tabuleiro, mapa, trilha, reputação e segredos.</p></div>
 ${bkPend?`<div class="row" style="gap:6px;flex-wrap:wrap;width:100%"><span class="small" style="color:var(--pink)">Restaurar a cópia de ${esc(String(bkPend.quando||'').slice(0,10))} (${(bkPend.fichas||[]).length} fichas)? Fichas com o mesmo id serão substituídas.</span><button class="red" data-a="bk_ok">Restaurar</button><button class="ghost" data-a="bk_no">Cancelar</button></div>`:''}<div class="row" style="gap:6px;flex-wrap:wrap"><button data-a="bk_baixar">Baixar cópia</button><label class="btnlike">Restaurar cópia<input type="file" id="bkin" accept=".json,application/json" hidden></label></div></div>`}
let bkPend=null;
async function bkBaixar(){const data=JSON.stringify({app:'tenebra-backup',v:1,quando:new Date().toISOString(),fichas:fichas.map(f=>{const d=limpa(f);if(f._dono)d._dono=f._dono;return d}),camps,vtt,fundo:vttFundo,som:somMesa.amb,segs:mseg,cid:cidX(),rolls:rolls.slice(0,30),momento,monstros:meusMon,veic});
 const filename='tenebra-mesa-'+new Date().toISOString().slice(0,10)+'.json';
 try{const dl=await window.claude?.use?.('downloads');if(dl){await dl.save({filename,data});toast('Cópia de segurança baixada.');return}}catch(e){}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click();toast('Cópia de segurança baixada.')}catch(e){toast('Não consegui baixar o arquivo.')}}
function bkRestaurar(b){let nf=0,nj=0;
 (b.fichas||[]).forEach(o=>{if(!o||!o.disp)return;const x=normalize(JSON.parse(JSON.stringify(o)));if(o._dono){if(papel!=='mestre')return;x._dono=o._dono;nj++}else{delete x._dono;nf++}
  const i=fichas.findIndex(f=>f.id===x.id);if(i>=0)fichas[i]=x;else fichas.push(x);save(x)});
 (b.camps||[]).forEach(c=>{const x=campNorm(JSON.parse(JSON.stringify(c)));const i=camps.findIndex(y=>y.id===x.id);if(i>=0)camps[i]=x;else camps.push(x);saveCamp(x)});
 if(b.vtt){vtt=Object.assign(vttBase(),JSON.parse(JSON.stringify(b.vtt)));vttUpd=Date.now();vttSalvar()}
 if(typeof b.fundo==='string'&&b.fundo){vttFundo=b.fundo;vttSalvarFundo()}
 if(b.som){somMesa.amb=b.som;somSalvar();ambSync();somSel()}
 if(b.cid&&typeof b.cid==='object'){cidNotas=b.cid.c||{};mrep=Object.assign({v:{},p:false},b.cid.rep||{});if(Array.isArray(b.cid.pins))mpins=b.cid.pins;if(typeof b.cid.sess==='string')msess=b.cid.sess;cidSalvar()}
 if(b.segs&&typeof b.segs==='object'){mseg=Object.assign(mseg,b.segs);if(papel==='mestre')saveSegs()}
 if(b.monstros&&typeof b.monstros==='object'){Object.entries(b.monstros).forEach(([k,m])=>{if(m&&m.n&&m.disp)meusMon[k]=m});monSalvarTudo()}
 if(b.veic&&b.veic.tipo&&MAQT[b.veic.tipo]){veic=Object.assign(veicBase(),b.veic);veicSalvar()}
 persistLocal();render();toast('Cópia restaurada: '+nf+' ficha(s) suas'+(nj?' e '+nj+' de jogadores':'')+'.')}

/* ================== ENTREGAR FICHA ================== */
let entEmail='',entPend=[],entBusy=false,entOpen=false,meuEmail='',emailConta='',entSubs={};try{meuEmail=localStorage.getItem('tenebra.email')||''}catch(e){}
let recebidas=[];try{recebidas=JSON.parse(localStorage.getItem('tenebra.recebidas')||'[]')}catch(e){}
const emailOk=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s||'');
async function emHash(em){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('tenebra-entrega:'+String(em).trim().toLowerCase()));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,40)}
function entSalvar(){if(papel==='mestre')wdoc('data/users/'+uid+'/x_ent',()=>({kind:'ent',l:entPend}),300)}
function tirarDaLista(f){const i=fichas.indexOf(f);if(i>=0)fichas.splice(i,1);clearTimeout(timers[f.id]);removeDoc(f.id);if(cur===f.id)cur=fichas[0]?.id||null;persistLocal()}
function entregarHTML(f){if(papel!=='mestre'||!f||f._dono)return '';const ids=tnbJogadores(Object.keys(jogDocs));
 return `<details class="entbox" id="entd"${entOpen?' open':''}><summary>Entregar esta ficha a um jogador</summary>
  <p class="small">Toque em quem vai jogar com ela. A ficha sai da sua lista e passa a ser dessa pessoa, e você continua vendo e editando pela Mesa.</p>
  ${ids.length?`<div class="entchips">${ids.map(pid=>`<button data-a="en_pid" data-pid="${esc(pid)}"><span class="av">${esc(iniciais(jnome(pid)))}</span>${esc(jnome(pid))}</button>`).join('')}</div>`:'<p class="small">Ninguém além de você apareceu neste servidor ainda.</p>'}
 </details>`}
function entPendHTML(){if(!entPend.length||papel!=='mestre')return '';const ids=Object.keys(jogDocs);
 return `<div class="entpend" role="region" aria-label="Fichas entregues esperando o jogador"><div class="entph"><b>📦 ${entPend.length===1?'1 ficha esperando o jogador':entPend.length+' fichas esperando os jogadores'}</b><span class="small">A ficha só chega quando o jogador abrir a página com a conta do Claude <b>desse mesmo e-mail</b>. Se ele já entrou na mesa, passe direto para ele.</span></div>
 ${entPend.map(p=>`<div class="entprow"><div class="entpn"><b>${esc(p.nome)}</b><span class="small">para ${esc(p.em)}${p.t?' · '+new Date(p.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):''}</span></div>
  ${ids.length?`<div class="entpj"><span class="small">Passar direto para:</span>${ids.map(pid=>`<button data-a="en_pmove" data-fid="${esc(p.fid)}" data-pid="${esc(pid)}"><span class="av">${esc(iniciais(jnome(pid)))}</span>${esc(jnome(pid))}</button>`).join('')}</div>`:''}
  <button class="ghost" data-a="en_cancel" data-fid="${esc(p.fid)}">Voltar para mim</button></div>`).join('')}</div>`}
async function entregar(f,em){if(!f||f._dono||entBusy||!canDb())return;entBusy=true;render();
 try{let pid=null;
  try{const hits=await uref.search(em);const h=(hits||[]).find(h=>h&&h.email&&h.email.toLowerCase()===em&&!h.isMe);if(h)pid=h.id}catch(e){}
  if(pid){entBusy=false;await entregarPara(f,pid,em);return}
  const h=await emHash(em);const d=limpa(f);d.upd=Date.now();
  await db.doc('ent/'+h+'/f/'+f.id).set(d);
  entPend=entPend.filter(p=>p.fid!==f.id).concat([{h,fid:f.id,nome:f.nome||'Sobrevivente',em,t:Date.now()}]);entSalvar();
  tirarDaLista(f);entEmail='';entOpen=false;toast('Ficha guardada para '+em+'. Ela entra na conta do jogador assim que ele abrir a página.');go('inicio')
 }catch(e){toast('Não consegui entregar agora. Tente de novo.')}finally{entBusy=false;render()}}
async function entregarPara(f,pid,em){if(!f||f._dono||!canDb())return;entBusy=true;render();
 try{if(!jogDocs[pid])await db.doc('jog/'+pid).set({upd:Date.now(),apelido:''});
  const d=limpa(f);d.upd=Date.now();await db.doc('jog/'+pid+'/fichas/'+f.id).set(d);
  tirarDaLista(f);const x=normalize(JSON.parse(JSON.stringify(d)));x._dono=pid;fichas.unshift(x);cur=x.id;remember();entEmail='';entOpen=false;
  toast('Ficha entregue a '+(jogDocs[pid]?jnome(pid):em||'o jogador')+'. Ela já aparece para essa pessoa.')
 }catch(e){toast('Não consegui entregar agora. Tente de novo.')}finally{entBusy=false;render()}}
async function cancelarEnt(fid){const p=entPend.find(x=>x.fid===fid);if(!p)return;
 try{const s=await db.doc('ent/'+p.h+'/f/'+fid).get();
  if(s.exists&&!fichas.some(f=>f.id===fid)){const x=normalize(JSON.parse(JSON.stringify(s.data())));fichas.unshift(x);cur=x.id;remember();save(x)}
  await db.doc('ent/'+p.h+'/f/'+fid).delete();entPend=entPend.filter(x=>x.fid!==fid);entSalvar();toast('Entrega cancelada. A ficha voltou para a sua lista.');render()
 }catch(e){toast('Não consegui cancelar agora.')}}
async function entMover(fid,pid){const p=entPend.find(x=>x.fid===fid);if(!p||!pid||!canDb()||entBusy)return;entBusy=true;
 try{const s=await db.doc('ent/'+p.h+'/f/'+fid).get();if(!s.exists){toast('Essa entrega não existe mais. Talvez o jogador já tenha recebido.');entPend=entPend.filter(x=>x.fid!==fid);entSalvar();return}
  const d=JSON.parse(JSON.stringify(s.data()));d.upd=Date.now();if(!jogDocs[pid])await db.doc('jog/'+pid).set({upd:Date.now(),apelido:''});
  await db.doc('jog/'+pid+'/fichas/'+fid).set(d);await db.doc('ent/'+p.h+'/f/'+fid).delete().catch(()=>{});
  entPend=entPend.filter(x=>x.fid!==fid);entSalvar();const x=normalize(JSON.parse(JSON.stringify(d)));x._dono=pid;fichas=fichas.filter(f=>f.id!==fid);fichas.unshift(x);
  toast((p.nome||'A ficha')+' agora é de '+jnome(pid)+'. Já está na conta dele.')
 }catch(e){toast('Não consegui passar agora. Tente de novo.')}finally{entBusy=false;render()}}
function entConferir(){if(papel!=='mestre'||!entPend.length)return;let mud=false;
 entPend.slice().forEach(p=>{if(fichas.some(f=>f.id===p.fid&&f._dono)){db.doc('ent/'+p.h+'/f/'+p.fid).delete().catch(()=>{});entPend=entPend.filter(x=>x!==p);mud=true;toast(p.nome+' chegou na conta do jogador.')}});
 if(mud){entSalvar();agendarRender()}}
async function buscarEntregas(manual){if(papel!=='jogador'||!db)return;
 const ems=[...new Set([meuEmail,emailConta].map(x=>(x||'').trim().toLowerCase()).filter(emailOk))];
 if(!ems.length){if(manual)toast('Digite o seu e-mail.');return}
 let tot=0;for(const em of ems){try{tot+=await buscarEm(em)}catch(e){if(manual)toast('Não consegui buscar agora. Tente de novo.');return}}
 if(!tot&&manual)toast('Pronto. Quando o mestre entregar uma ficha para esse e-mail, ela aparece aqui.')}
async function buscarEm(em){
 {const h=await emHash(em);
  const aplicar=async s=>{let n=0,nome='';
   for(const d of s.docs){const x=d.data();if(!x||!x.disp||recebidas.includes(x.id)||fichas.some(f=>f.id===x.id))continue;
    const c=normalize(JSON.parse(JSON.stringify(x)));c.upd=Date.now();await db.doc('jog/'+uid+'/fichas/'+c.id).set(limpa(c));
    if(!fichas.some(f=>f.id===c.id))fichas.unshift(c);recebidas.push(c.id);n++;nome=c.nome||'Sobrevivente'}
   if(n){try{localStorage.setItem('tenebra.recebidas',JSON.stringify(recebidas.slice(-200)))}catch(e){}persistLocal();cur=fichas[0].id;remember();render();toast(n===1?'O mestre te entregou uma ficha: '+nome:`O mestre te entregou ${n} fichas.`)}
   return n};
  const s=await db.collection('ent/'+h+'/f').get();const n=await aplicar(s);
  if(!entSubs[h])entSubs[h]=db.collection('ent/'+h+'/f').onSnapshot(s2=>{aplicar(s2).catch(()=>{})},()=>{});
  return n}}
/* ================== CARTÃO DE PERSONAGEM ================== */
const KEST={
 neon:{lb:'Neon',head:'SOBREVIVENTE DA BAÍA',a:'#3dff7a',b:'#b026ff',bg:'#0b0510',tx:'#f4ecff',sub:'#cdb6ea'},
 procurado:{lb:'Procurado',head:'PROCURADO',a:'#ffd23f',b:'#ff3b5c',bg:'#120806',tx:'#fff3d6',sub:'#f2c9a0'},
 memorial:{lb:'Memorial',head:'DESCANSE EM PAZ',a:'#e9e4f2',b:'#8a5cff',bg:'#08070b',tx:'#f2eff7',sub:'#b9b2c9'}};
let kEst='neon',kFid=null;
function kRng(seed){let s=0;for(const c of String(seed))s=(s*31+c.charCodeAt(0))>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function kImg(src){return new Promise(res=>{if(!src)return res(null);const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src})}
function kFit(x,txt,max,size,font){let s=size;do{x.font=font.replace('#',s);if(x.measureText(txt).width<=max)break;s-=2}while(s>18);return s}
function kWrap(x,txt,max){const w=String(txt).split(/\s+/);const L=[];let l='';w.forEach(p=>{const t=l?l+' '+p:p;if(x.measureText(t).width>max&&l){L.push(l);l=p}else l=t});if(l)L.push(l);return L}
async function cartaoCanvas(f,est){
 const K=KEST[est]||KEST.neon,W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const R=kRng(f.id+est);
 try{await Promise.all([document.fonts.load('64px "Permanent Marker"'),document.fonts.load('800 40px Archivo'),document.fonts.load('600 30px Archivo')])}catch(e){}
 const MK='#px "Permanent Marker", cursive',AR8='800 #px Archivo, sans-serif',AR6='600 #px Archivo, sans-serif';
 // fundo
 x.fillStyle=K.bg;x.fillRect(0,0,W,H);
 let g=x.createRadialGradient(140,160,20,140,160,760);g.addColorStop(0,K.b+'66');g.addColorStop(1,K.b+'00');x.fillStyle=g;x.fillRect(0,0,W,H);
 g=x.createRadialGradient(W-120,H-140,20,W-120,H-140,720);g.addColorStop(0,K.a+'44');g.addColorStop(1,K.a+'00');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.save();x.globalAlpha=.07;x.strokeStyle=K.a;x.lineWidth=2;for(let i=-H;i<W;i+=26){x.beginPath();x.moveTo(i,0);x.lineTo(i+H,H);x.stroke()}x.restore();
 x.save();for(let i=0;i<2600;i++){x.fillStyle=R()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.25)';x.fillRect(R()*W,R()*H,1+R()*2,1+R()*2)}x.restore();
 // moldura
 x.strokeStyle=K.a;x.lineWidth=6;x.strokeRect(30,30,W-60,H-60);x.strokeStyle=K.b;x.lineWidth=2;x.strokeRect(44,44,W-88,H-88);
 // cabeçalho
 x.fillStyle=K.a;x.font=MK.replace('#',58);x.textBaseline='alphabetic';x.shadowColor=K.b;x.shadowOffsetX=4;x.shadowOffsetY=4;x.fillText('TENEBRA',76,124);x.shadowColor='transparent';x.shadowOffsetX=0;x.shadowOffsetY=0;
 x.font=AR8.replace('#',20);x.fillStyle=K.sub;x.textAlign='right';x.fillText('B A Í A   E S T I L H A Ç O',W-76,90);x.fillText(f.npc?'N P C':'J O G A D O R',W-76,120);x.textAlign='left';
 // faixa
 x.save();x.translate(W/2,180);x.rotate(-.025);const hs=kFit(x,K.head,880,est==='procurado'?66:46,AR8);const hw=x.measureText(K.head).width+60;
 x.fillStyle=K.b;x.fillRect(-hw/2,-hs*.85,hw,hs*1.3);x.fillStyle=est==='procurado'?'#140606':'#fff';x.textAlign='center';x.fillText(K.head,0,hs*.25);x.restore();
 // retrato
 const PX=76,PY=250,PW=560,PH=660;const im=await kImg(f.foto);
 x.save();x.translate(PX+PW/2,PY+PH/2);x.rotate(-.02);
 x.fillStyle=K.b;x.fillRect(-PW/2+14,-PH/2+14,PW,PH);x.fillStyle='#000';x.fillRect(-PW/2,-PH/2,PW,PH);
 x.save();x.beginPath();x.rect(-PW/2+12,-PH/2+12,PW-24,PH-24);x.clip();
 if(im){const s=Math.max((PW-24)/im.naturalWidth,(PH-24)/im.naturalHeight);const iw=im.naturalWidth*s,ih=im.naturalHeight*s;if(est==='memorial')x.filter='grayscale(1) contrast(1.15) brightness(.9)';if(est==='procurado')x.filter='sepia(.55) contrast(1.15)';x.drawImage(im,-iw/2,-ih/2,iw,ih);x.filter='none'}
 else{const gg=x.createLinearGradient(0,-PH/2,0,PH/2);gg.addColorStop(0,'#1d0f2b');gg.addColorStop(1,'#06030a');x.fillStyle=gg;x.fillRect(-PW/2,-PH/2,PW,PH);
  x.fillStyle=K.b+'55';x.beginPath();x.arc(0,-60,120,0,7);x.fill();x.beginPath();x.ellipse(0,250,230,190,0,Math.PI,0);x.fill();
  x.font=MK.replace('#',150);x.textAlign='center';x.fillStyle=K.a;x.fillText(iniciais(f.nome||'?'),0,-10);x.font=AR8.replace('#',26);x.fillStyle=K.sub;x.fillText('SEM RETRATO',0,180)}
 x.restore();
 x.strokeStyle=K.a;x.lineWidth=8;x.strokeRect(-PW/2+4,-PH/2+4,PW-8,PH-8);
 if(est==='memorial'){x.strokeStyle='rgba(255,59,92,.85)';x.lineWidth=14;x.lineCap='round';x.beginPath();x.moveTo(-PW/2+60,-PH/2+60);x.lineTo(PW/2-60,PH/2-60);x.moveTo(PW/2-60,-PH/2+60);x.lineTo(-PW/2+60,PH/2-60);x.globalAlpha=.55;x.stroke();x.globalAlpha=1}
 x.restore();
 // fitas
 const fita=(cx,cy,r)=>{x.save();x.translate(cx,cy);x.rotate(r);x.fillStyle='rgba(230,220,200,.55)';x.fillRect(-70,-20,140,40);x.restore()};fita(PX+30,PY+6,-.6);fita(PX+PW-20,PY+PH-6,-.5);
 // coluna direita
 const CX=680,CW=W-76-CX;let y=262;
 x.fillStyle=K.sub;x.font=AR8.replace('#',22);x.fillText('NÍVEL',CX,y+20);x.fillStyle=K.a;x.font=AR8.replace('#',92);x.fillText(String(f.nivel||1),CX,y+112);
 const E=ESTIRPES[f.estirpe],C=CERNES[f.cerne];
 x.font=AR8.replace('#',24);x.fillStyle=K.tx;kWrap(x,(E?E.n:'Estirpe ?'),CW-110).forEach((l,i)=>x.fillText(l,CX+110,y+62+i*28));
 x.font=AR6.replace('#',22);x.fillStyle=K.sub;if(C)kWrap(x,C.n,CW-110).forEach((l,i)=>x.fillText(l,CX+110,y+122+i*26));
 y+=170;
 DISP.forEach(([k,n])=>{const d=f.disp[k]||{g:0};x.fillStyle=K.tx;x.font=AR8.replace('#',26);x.fillText(n.toUpperCase(),CX,y);
  if(d.fad){x.font=AR8.replace('#',16);const tw=x.measureText('FADIGA').width+14;x.fillStyle=K.b;x.fillRect(CX+CW-tw,y-20,tw,26);x.fillStyle='#fff';x.fillText('FADIGA',CX+CW-tw+7,y-1)}
  for(let i=0;i<MAXG;i++){const gx=CX+22+i*58,gy=y+38;x.beginPath();x.moveTo(gx,gy-22);x.bezierCurveTo(gx+18,gy-2,gx+18,gy+18,gx,gy+18);x.bezierCurveTo(gx-18,gy+18,gx-18,gy-2,gx,gy-22);
   if(i<d.g){x.save();x.fillStyle=K.a;x.shadowColor=K.a;x.shadowBlur=14;x.fill();x.restore()}else{x.strokeStyle=K.sub+'88';x.lineWidth=3;x.stroke()}}
  y+=104});
 // nome e título
 y=PY+PH+118;const nm=(f.nome||'Sem nome').toUpperCase();const ns=kFit(x,nm,W-152,104,MK);
 x.fillStyle=K.b;x.fillText(nm,80,y+5);x.fillStyle=K.tx;x.fillText(nm,76,y);
 y+=22;if(f.titulo){x.font='italic '+AR6.replace('#',36);x.fillStyle=K.a;const L=kWrap(x,'“'+f.titulo+'”',W-152).slice(0,2);L.forEach((l,i)=>x.fillText(l,76,y+40+i*42));y+=40+L.length*42}
 else y+=20;
 // habilidades
 const hb=(f.habs||[]).map(h=>String(h.nome||'').split(' — ').pop()).filter(Boolean).slice(0,3);
 if(hb.length){x.font=AR8.replace('#',22);let hx=76;y+=14;hb.forEach(h=>{let t=h.toUpperCase();while(x.measureText(t).width>W-200&&t.length>4)t=t.slice(0,-2);const w=x.measureText(t).width+32;if(hx+w>W-76)return;x.strokeStyle=K.a;x.lineWidth=3;x.strokeRect(hx,y,w,40);x.fillStyle=K.tx;x.fillText(t,hx+16,y+28);hx+=w+12});y+=40}
 // rodapé
 x.font=AR8.replace('#',22);x.fillStyle=K.sub;
 if(est==='procurado'){x.save();x.translate(W-84,H-116);x.rotate(-.04);x.textAlign='right';x.fillStyle=K.b;x.font=AR8.replace('#',26);x.fillText('VIVO OU MORTO',0,0);const rt='Recompensa: '+((f.nivel||1)*100)+' Tralhas';kFit(x,rt,620,38,MK);x.fillStyle=K.a;x.fillText(rt,0,46);x.restore()}
 else if(est==='memorial'){x.textAlign='right';x.font=MK.replace('#',40);x.fillStyle=K.a;x.fillText('A Baía não esquece.',W-80,H-80);x.textAlign='left'}
 else{x.textAlign='right';x.font=MK.replace('#',38);x.fillStyle=K.a;x.fillText('Sobreviver é resistir.',W-80,H-80);x.textAlign='left'}
 return c}
function cartaoNome(f){return 'cartao-'+((f.nome||'sobrevivente').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w-]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'sobrevivente')+'.png'}
function cartaoFechar(){const o=$('#cartao');if(o)o.remove();kFid=null}
async function cartaoDesenhar(){const o=$('#cartao');const f=fichas.find(y=>y.id===kFid);if(!o||!f)return;o.querySelectorAll('[data-kest]').forEach(b=>b.classList.toggle('on',b.dataset.kest===kEst));
 const img=o.querySelector('.kprev img');img.style.opacity=.4;const c=await cartaoCanvas(f,kEst);if(!$('#cartao'))return;img.src=c.toDataURL('image/png');img.style.opacity=1}
function cartaoAbrir(f){if(!f)return;cartaoFechar();kFid=f.id;const o=document.createElement('div');o.id='cartao';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Cartão de personagem');
 o.innerHTML=`<div class="kbox"><div class="khead"><h2>Cartão do personagem</h2><button class="ghost" data-k="x" aria-label="Fechar">✕</button></div>
  <div class="kest" role="group" aria-label="Estilo do cartão">${Object.entries(KEST).map(([k,v])=>`<button data-kest="${k}" style="--c:${v.a}">${v.lb}</button>`).join('')}</div>
  <div class="kprev"><img alt="Prévia do cartão"></div>
  <div class="kact"><button class="solid" data-k="baixar">Baixar imagem</button>${navigator.canShare?'<button data-k="share">Compartilhar</button>':''}</div>
  <p class="small">Imagem de 1080 × 1350, no formato de post. Mande no grupo da campanha.</p></div>`;
 o.addEventListener('click',async e=>{const b=e.target.closest('button');if(e.target===o){cartaoFechar();return}if(!b)return;
  if(b.dataset.kest){kEst=b.dataset.kest;cartaoDesenhar();return}
  const k=b.dataset.k;if(k==='x'){cartaoFechar();return}
  const f=fichas.find(y=>y.id===kFid);if(!f)return;const c=await cartaoCanvas(f,kEst);const blob=await new Promise(r=>c.toBlob(r,'image/png'));const filename=cartaoNome(f);
  if(k==='share'){try{const file=new File([blob],filename,{type:'image/png'});if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:f.nome||'Tenebra'});return}}catch(err){if(err&&err.name==='AbortError')return}toast('Não deu para compartilhar daqui. Use Baixar imagem.');return}
  if(k==='baixar'){try{const dl=await window.claude?.use?.('downloads');if(dl){await dl.save({filename,data:blob});toast('Cartão baixado.');return}}catch(err){if(err&&err.code==='declined')return}
   try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();toast('Cartão baixado.')}catch(err){toast('Não consegui baixar a imagem.')}}});
 document.body.append(o);o.querySelector('[data-kest]').focus();cartaoDesenhar()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#cartao'))cartaoFechar()});
/* ================== ROLAGEM SECRETA ================== */
let rSec=false;try{rSec=localStorage.getItem('tenebra.rsec')==='1'}catch(e){}
const podeSec=()=>papel==='mestre'||papel==='local';
function secTogHTML(){if(!podeSec())return '';return `<label class="rsectog${rSec?' on':''}"><input type="checkbox" class="rsecin"${rSec?' checked':''}><span class="rsece" aria-hidden="true"></span><span>${rSec?'Rolagem secreta ligada: só você vê':'Rolagem secreta'}</span></label>`}
/* ================== BESTIÁRIO PRÓPRIO ================== */
let meusMon={};try{meusMon=JSON.parse(localStorage.getItem('tenebra.monstros')||'{}')||{}}catch(e){meusMon={}}
let monEd=null;
const PNB={Fraco:[{f:1,e:1,r:1,l:1},4],'Durão':[{f:2,e:2,r:2,l:2},6],Chefe:[{f:4,e:3,r:3,l:3},8]};
const facGet=k=>FACOES[k]||meusMon[k];
function monSalvarTudo(){try{localStorage.setItem('tenebra.monstros',JSON.stringify(meusMon))}catch(e){}if(papel==='mestre')wdoc('data/users/'+uid+'/x_mon',()=>({kind:'mon',m:meusMon}),500)}
function monNovo(){return {n:'',tipo:'',est:'pele',ic:'monstro',cor:'#ff3d8b',pn:'Durão',disp:{...PNB['Durão'][0]},barra:6,arma:{nome:'',dist:'corpo'},desc:'',tat:'',saque:'',custom:true,_k:null}}
function monSet(k,v){const m=monEd;if(!m)return false;if(k.startsWith('d_'))m.disp[k[2]]=clamp(Math.round(+v)||0,0,9);else if(k==='barra')m.barra=clamp(Math.round(+v)||1,1,20);else if(k==='arma')m.arma.nome=v;else if(k==='dist')m.arma.dist=v;else if(k==='pn'){m.pn=v;m.disp={...PNB[v][0]};m.barra=PNB[v][1];return true}else m[k]=v;return k==='cor'||k==='est'}
const MONIC=['caveira','chefe','monstro','aberracao','tenebroso','fera','aranha','saqueador','viajante','pessoa','drone','maquina'];
function monFormHTML(){const m=monEd;return `<div class="faccard monform" style="--c:${esc(m.cor)}"><b class="mft">${m._k?'Editar monstro':'Novo monstro'}</b>
 <div class="mfg"><label>Nome<input data-mon="n" value="${esc(m.n)}" placeholder="Ex.: Rato-Pistão" maxlength="40"></label><label>Tipo<input data-mon="tipo" value="${esc(m.tipo)}" placeholder="Ex.: Fera da Fornalha" maxlength="50"></label>
  <label>Estirpe<select data-mon="est">${Object.entries(ESTIRPES).map(([k,E])=>`<option value="${k}"${m.est===k?' selected':''}>${esc(E.n)}</option>`).join('')}</select></label>
  <label>Patente<select data-mon="pn">${Object.keys(PNB).map(p=>`<option${m.pn===p?' selected':''}>${p}</option>`).join('')}</select></label>
  <label>Cor<input type="color" data-mon="cor" value="${esc(m.cor)}"></label></div>
 <div class="small" style="margin:8px 0 4px">Ícone no tabuleiro</div>
 <div class="monics" role="group" aria-label="Ícone">${MONIC.filter(k=>TKI[k]).map(k=>`<button class="${m.ic===k?'on':''}" data-a="v_monic" data-k="${k}" title="${esc(TKI[k][0])}" aria-label="${esc(TKI[k][0])}" aria-pressed="${m.ic===k}"><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${TKI[k][1]}</svg></button>`).join('')}</div>
 <div class="mfg mf5">${['f','e','r','l'].map(k=>`<label>${DN[k]}<input type="number" inputmode="numeric" min="0" max="9" data-mon="d_${k}" value="${m.disp[k]}"></label>`).join('')}<label>Feridas<input type="number" inputmode="numeric" min="1" max="20" data-mon="barra" value="${m.barra}"></label></div>
 <div class="mfg"><label>Ataque<input data-mon="arma" value="${esc(m.arma.nome)}" placeholder="Ex.: Mordida enferrujada" maxlength="50"></label><label>Distância<select data-mon="dist">${Object.entries(DIST).map(([k,v])=>`<option value="${k}"${m.arma.dist===k?' selected':''}>${v[0]}</option>`).join('')}</select></label></div>
 <label class="mfl">Descrição<textarea data-mon="desc" rows="2" placeholder="Como é, de onde vem">${esc(m.desc)}</textarea></label>
 <label class="mfl">Tática<textarea data-mon="tat" rows="2" placeholder="Como luta, quando foge">${esc(m.tat)}</textarea></label>
 <label class="mfl">Saque<input data-mon="saque" value="${esc(m.saque)}" placeholder="O que deixa para trás"></label>
 <div class="vbar" style="margin-top:8px"><button class="solid" data-a="v_monsalvar">Salvar monstro</button><button data-a="v_moncancel">Cancelar</button></div></div>`}
/* ================== ACHADOS ================== */
let achs={},achRasc={tit:'',txt:'',img:'',para:'todos'},achSubs={},achVisto=[],achLocal=[];
try{achVisto=JSON.parse(localStorage.getItem('tenebra.achvisto')||'[]')}catch(e){}
try{achLocal=JSON.parse(localStorage.getItem('tenebra.achados')||'[]')}catch(e){}
const achImg=a=>/^data:image\/(jpeg|png|webp|gif);base64,/.test(a&&a.img||'')?a.img:'';
function achLista(){return (papel==='local'?achLocal.slice():Object.values(achs)).sort((a,b)=>(b.t||0)-(a.t||0))}
function achBadge(){const b=document.querySelector('nav.hnav button[data-tab=gangue]');if(!b)return;const n=podeSec()?0:achLista().filter(a=>!achVisto.includes(a.id)).length;b.dataset.n=n?String(n):''}
function achAplicar(s,pid,vivo){const novos=[];
 s.docChanges().forEach(ch=>{const id=ch.doc.id,key=(pid||'*')+':'+id;if(ch.type==='removed'){delete achs[key];return}const d=ch.doc.data();if(!d||(!d.tit&&!d.txt&&!d.img)){delete achs[key];return}
  const x=JSON.parse(JSON.stringify(d));x.id=id;x._k=key;x._pid=pid||'';if(ch.type==='added'&&!achVisto.includes(id)&&!podeSec())novos.push(x);achs[key]=x});
 achBadge();agendarRender();
 if(vivo&&novos.length){const n=novos[novos.length-1];toast('O mestre te mostrou: '+(n.tit||'um achado'));setTimeout(()=>achAbrir(n._k),300)}}
function achSub(path,pid){if(!db||achSubs[path])return;let first=true;achSubs[path]=db.collection(path).onSnapshot(s=>{achAplicar(s,pid,!first);first=false},()=>{})}
function achLocalSalvar(){try{localStorage.setItem('tenebra.achados',JSON.stringify(achLocal.slice(0,40)))}catch(e){toast('Sem espaço neste navegador para mais imagens.')}}
async function achEnviar(){const r=achRasc;if(!r.tit.trim()&&!r.txt.trim()&&!r.img){toast('Escreva um título, um texto ou envie uma imagem.');return}
 const id=rid();const d={id,tit:r.tit.trim().slice(0,120),txt:r.txt.trim().slice(0,4000),img:r.img||'',t:Date.now()};
 if(papel==='local'){achLocal.unshift({...d,_k:'*:'+id,_pid:''});achLocalSalvar()}
 else if(papel==='mestre'){const para=r.para!=='todos'&&jogDocs[r.para]?r.para:'todos';try{await db.doc(para==='todos'?'ach/'+id:'jog/'+para+'/ach/'+id).set(d)}catch(e){toast('Não consegui enviar agora. Tente de novo.');return}
  toast(para==='todos'?'Achado mostrado para todo o bando.':'Achado entregue só para '+jnome(para)+'.')}
 else return;
 achRasc={tit:'',txt:'',img:'',para:r.para};render()}
async function achApagar(k){const a=achLista().find(x=>x._k===k);if(!a)return;
 if(papel==='local'){achLocal=achLocal.filter(x=>x._k!==k);achLocalSalvar();render();return}
 if(papel!=='mestre')return;try{await db.doc(a._pid?'jog/'+a._pid+'/ach/'+a.id:'ach/'+a.id).delete();delete achs[k];render()}catch(e){toast('Não consegui apagar agora.')}}
function achAbrir(k){const a=achLista().find(x=>x._k===k);if(!a)return;
 if(!achVisto.includes(a.id)){achVisto.push(a.id);try{localStorage.setItem('tenebra.achvisto',JSON.stringify(achVisto.slice(-300)))}catch(e){}}
 const old=$('#achov');if(old)old.remove();const im=achImg(a);const o=document.createElement('div');o.id='achov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',a.tit||'Achado');
 o.innerHTML=`<div class="achpap"><button class="ghost achx" aria-label="Fechar">✕</button>${im?`<img src="${esc(im)}" alt="${esc(a.tit||'Imagem do achado')}">`:''}${a.tit?`<h2>${esc(a.tit)}</h2>`:''}${a.txt?`<p class="achtx">${esc(a.txt)}</p>`:''}<p class="achq">${a._pid?(podeSec()?'Só para '+esc(jnome(a._pid)):'Só para você'):'Para todo o bando'} · ${hhmm(a.t||Date.now())}</p></div>`;
 o.addEventListener('click',e=>{if(e.target===o||e.target.closest('.achx'))o.remove()});document.body.append(o);o.querySelector('.achx').focus();achBadge();agendarRender()}
function achadosHTML(){const M=podeSec();const L=achLista();const ids=Object.keys(jogDocs);
 return `<div class="card achcard"><h3 style="margin:0 0 4px">Achados e documentos</h3>
 ${M?`<p class="small" style="margin:0 0 8px">Bilhetes, fotos, mapas rasgados, cartas. ${papel==='mestre'?'Quem recebe vê na hora, em destaque, e guarda aqui.':'Quando a mesa estiver online, os jogadores recebem na hora.'}</p>
 <div class="achform"><input id="acht" value="${esc(achRasc.tit)}" placeholder="Título (ex.: Bilhete amassado no bolso do morto)" maxlength="120" aria-label="Título do achado">
  <textarea id="achx" rows="3" placeholder="O que está escrito, desenhado ou fotografado" aria-label="Texto do achado">${esc(achRasc.txt)}</textarea>
  <div class="achbar"><label class="achfile">${achRasc.img?'Trocar imagem':'Pôr imagem'}<input type="file" id="achimg" accept="image/*"></label>${achRasc.img?`<img class="achmini" src="${esc(achRasc.img)}" alt="Prévia"><button class="ghost" data-a="ach_semimg">Tirar</button>`:''}
  ${papel==='mestre'?`<select id="achp" aria-label="Para quem"><option value="todos">Para todo o bando</option>${ids.map(pid=>`<option value="${esc(pid)}"${achRasc.para===pid?' selected':''}>Só para ${esc(jnome(pid))}</option>`).join('')}</select>`:''}
  <button class="solid" data-a="ach_env">Mostrar</button></div></div>`
 :`<p class="small" style="margin:0 0 8px">O que o mestre te mostrar (bilhetes, fotos, mapas) fica guardado aqui.</p>`}
 ${L.length?`<div class="achgrid">${L.map((a,i)=>{const im=achImg(a);const novo=!M&&!achVisto.includes(a.id);return `<div class="achw" style="--r:${((i*37)%7-3)*.7}deg"><button class="achit${novo?' novo':''}" data-a="ach_ver" data-k="${esc(a._k)}">${im?`<img src="${esc(im)}" alt="">`:'<span class="achpp" aria-hidden="true">✉</span>'}<b>${esc(a.tit||'Sem título')}</b><span class="achd">${a._pid?(M?'só '+esc(jnome(a._pid)):'só para você'):'todo o bando'}</span>${novo?'<i>novo</i>':''}</button>${M?`<button class="ghost achdel" data-a="ach_del" data-k="${esc(a._k)}" aria-label="Apagar ${esc(a.tit||'achado')}">Apagar</button>`:''}</div>`}).join('')}</div>`:`<p class="vazio-msg">Nenhum achado ainda.</p>`}</div>`}
/* ================== VEÍCULO DA GANGUE ================== */
const veicBase=()=>({nome:'',tipo:'balanceado',img:'',piloto:'',diesel:5,trancos:[false,false,false,false,false,false],rompido:false,estrangeiro:false,carga:'',notas:'',upd:0});
let veic=null;try{const v=JSON.parse(localStorage.getItem('tenebra.veic')||'null');if(v&&v.tipo)veic=Object.assign(veicBase(),v)}catch(e){}
const veicPode=()=>papel!=='visitante';
function veicGuardar(){try{localStorage.setItem('tenebra.veic',JSON.stringify(veic))}catch(e){}}
function veicSalvar(){if(veic)veic.upd=Date.now();veicGuardar();if(db&&(papel==='mestre'||papel==='jogador'))wdoc('grupo/veiculo',()=>veic?JSON.parse(JSON.stringify(veic)):{apagado:true,upd:Date.now()},600)}
function subVeic(){db.doc('grupo/veiculo').onSnapshot(s=>{if(!s.exists)return;const d=JSON.parse(JSON.stringify(s.data()||{}));const lu=veic?(veic.upd||0):(veicApagadoEm||0);if(lu>=(d.upd||0))return;
 if(d.apagado){veic=null;veicApagadoEm=d.upd||0}else veic=Object.assign(veicBase(),d);veicGuardar();agendarRender()},()=>{})}
let veicApagadoEm=0;
function veicHTML(){const P=veicPode(),dis=P?'':' disabled';
 if(!veic)return `<div class="card veic"><h3 style="margin:0 0 4px">Veículo da gangue</h3><p class="small" style="margin:0 0 10px">A Máquina que o bando inteiro usa. Todo mundo vê e marca: combustível, avarias e carga.</p>
  ${P?`<div class="veinovo">${Object.entries(MAQT).map(([k,T])=>`<button data-a="vei_novo" data-k="${k}"><b>${esc(T[0])}</b><span class="small">${T[1]} Trancos · ${T[2]} de Diesel</span><span class="small">${esc(T[3])}</span></button>`).join('')}</div>`:'<p class="vazio-msg">O bando ainda não tem veículo.</p>'}</div>`;
 const T=MAQT[veic.tipo]||MAQT.balanceado;const tr=veic.trancos.slice(0,T[1]).filter(Boolean).length;const im=/^data:image\//.test(veic.img||'')?veic.img:'';
 return `<div class="card veic${veic.rompido?' romp':''}"><div class="veihd"><h3 style="margin:0">Veículo da gangue</h3><span class="tagx">${esc(T[0])}</span></div>
 <div class="vegrid"><label class="veimg">${im?`<img src="${esc(im)}" alt="Foto do veículo">`:`<span><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${TKI.maquina[1]}</svg>${P?'Toque para pôr uma foto':''}</span>`}${P?'<input type="file" id="veimg" accept="image/*" aria-label="Foto do veículo">':''}</label>
 <div class="vecol"><input class="veinome" data-ve="nome" value="${esc(veic.nome)}" placeholder="Nome do veículo" aria-label="Nome do veículo"${dis} maxlength="40">
  <label class="small">Quem está no volante<input data-ve="piloto" value="${esc(veic.piloto)}" placeholder="Ninguém dirigindo"${dis} maxlength="40"></label>
  <div class="vetrack"><span class="vlab">Diesel <b>${veic.diesel}/${T[2]}</b></span><div class="vepips">${Array.from({length:T[2]},(_,i)=>`<button class="vdz${i<veic.diesel?' on':''}" data-a="vei_diesel" data-i="${i}" aria-label="Diesel ${i+1}"${dis}></button>`).join('')}</div></div>
  <div class="vetrack"><span class="vlab">Trancos <b>${tr}/${T[1]}</b></span><div class="vepips">${Array.from({length:T[1]},(_,i)=>`<button class="vtr${veic.trancos[i]?' on':''}" data-a="vei_tranco" data-i="${i}" aria-label="Tranco ${i+1}"${dis}></button>`).join('')}</div></div>
  ${tr>=T[1]?'<p class="vealert">Destruída: o veículo não anda mais.</p>':''}
  <div class="veflags"><label><input type="checkbox" data-vf="rompido"${veic.rompido?' checked':''}${dis}> Tanque rompido</label><label><input type="checkbox" data-vf="estrangeiro"${veic.estrangeiro?' checked':''}${dis}> Diesel estrangeiro</label></div>
 </div></div>
 <div class="vetxt"><label>Carga<textarea data-ve="carga" rows="4" placeholder="Um item por linha: galões, caixas, prisioneiros…"${dis}>${esc(veic.carga)}</textarea></label><label>Avarias e notas<textarea data-ve="notas" rows="4" placeholder="Para-brisa trincado, buzina que não para…"${dis}>${esc(veic.notas)}</textarea></label></div>
 ${P?`<div class="vbar" style="margin-top:10px"><button data-a="vei_galao">Encher o tanque</button>${veic.rompido?'<button data-a="vei_turno">Início do turno: −1 Diesel</button>':''}<button data-a="vei_conserta"${tr?'':' disabled'}>Consertar 1 Tranco</button><button class="ghost" data-a="vei_rm">Trocar de veículo</button></div>`:''}</div>`}
function gangueHTML(){return `<section class="band" data-tab="gangue"><div class="wrap">
 <div class="hero"><div><p class="kicker">O bando</p><h2 class="hbig">Gangue</h2><p class="small" style="margin:6px 0 0">O veículo que todo mundo usa e os achados que o mestre mostrou.</p></div></div>
 <div class="gangrid">${veicHTML()}${achadosHTML()}</div></div></section>`}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#achov'))$('#achov').remove()});
/* ================== TABULEIRO ================== */
const CASAS0=['Retaguarda II','Retaguarda I','Epicentro','Retaguarda I','Retaguarda II'];
const TAGS={obstruida:['Obstruída','Sair daqui custa 2 movimentos seguidos.'],protegida:['Protegida','Ataques contra quem está aqui: Corpo a Corpo com 1 Desvantagem; Curta e Longa com 2.'],chamas:['Em chamas','Começar a rodada aqui causa 1 Ferida. Uma ação apaga o fogo.'],alagada:['Alagada','Sair daqui exige Teste de Fôlego.'],instavel:['Instável','Sair daqui exige Teste de Equilíbrio.'],intoxicada:['Intoxicada','Terminar a rodada aqui dá 1 bolha de Intoxicação.'],tenebrosa:['Tenebrosa','Terminar a rodada aqui dá 1 bolha e pede Teste de Equilíbrio ou Fôlego: falhou, encosta na Tenebra.'],penhasco:['Penhasco','Quem ocupa esta casa faz Teste de Fôlego para não cair.']};
const VCOR=['#b026ff','#3dff7a','#ff3d8b','#29d8ff','#ffb020','#ff5a1f'];
const vttBase=()=>({modo:'arena',grade:true,casas:CASAS0.map(n=>({nome:n,tags:[]})),tokens:{},cena:'',turno:null});
let vtt=vttBase(),vttFundo='',vttJ={},vttSel=null,vttDrag=null,vttUpd=0,vttFUpd=0,vttJUpd=0,vttLimpar=0;
try{const L=JSON.parse(localStorage.getItem('tenebra.vtt')||'null');if(L){vtt=Object.assign(vttBase(),L.vtt||{});vttFundo=L.fundo||''}}catch(e){}
const souMestreVtt=()=>papel==='mestre'||papel==='local';
function vttLocal(){try{localStorage.setItem('tenebra.vtt',JSON.stringify({vtt,fundo:vttFundo}))}catch(e){}}
function vttSalvar(){if(papel==='mestre')wdoc('vtt/mesa',()=>({...JSON.parse(JSON.stringify(vtt)),upd:vttUpd||Date.now()}),300);else if(papel==='local')vttLocal()}
function vttSalvarFundo(){vttFUpd=Date.now();if(papel==='mestre')wdoc('vtt/fundo',()=>({img:vttFundo,upd:vttFUpd}),200);else vttLocal()}
function vttSalvarJ(pid){if(!db)return;const d=vttJ[pid]||{toks:{}};wdoc('vttj/'+pid,()=>({toks:JSON.parse(JSON.stringify(d.toks||{})),upd:Date.now()}),300)}
function subVtt(){
 db.doc('vtt/mesa').onSnapshot(sn=>{if(!sn.exists)return;const d=JSON.parse(JSON.stringify(sn.data()||{}));if((d.upd||0)<vttUpd)return;vttUpd=d.upd||0;delete d.upd;vtt=Object.assign(vttBase(),d);agendarRender();cineAviso()},()=>{});
 db.doc('vtt/fundo').onSnapshot(sn=>{if(!sn.exists)return;const d=sn.data()||{};if((d.upd||0)<vttFUpd)return;vttFUpd=d.upd||0;vttFundo=d.img||'';agendarRender()},()=>{});
 subSom();subMomento();db.doc('vtt/cam').onSnapshot(sn=>{if(!sn.exists)return;const d=sn.data()||{};if(typeof d.dist!=='number')return;d.rx=performance.now();camMestre=d},()=>{});
 db.collection('vttj').onSnapshot(sn=>{sn.docs.forEach(x=>{const d=JSON.parse(JSON.stringify(x.data()||{}));const old=vttJ[x.id];if(old&&(old.upd||0)>(d.upd||0))return;vttJ[x.id]=d});agendarRender()},()=>{})}
function todosToks(){const L=Object.entries(vtt.tokens||{}).map(([id,t])=>({...t,id,src:'m',lid:id}));Object.entries(vttJ).forEach(([pid,d])=>Object.entries((d&&d.toks)||{}).forEach(([id,t])=>L.push({...t,id:pid+'~'+id,src:pid,lid:id})));return L}
const vttTrancado=()=>vtt.trava!==false;
const podeMover=t=>souMestreVtt()||(papel==='jogador'&&t.src===uid&&!vttTrancado());
/* ---------- tabuleiro trancado: os jogadores veem pela câmera do mestre, como um drone ---------- */
let camMestre=null,camEnvT=0,camEnvTo=0,camUlt='';
const jogadorPreso=()=>vttTrancado()&&!souMestreVtt();
function camEnviar(){if(!db||!V3.cam||papel!=='mestre')return;const t=V3.ctl.target,s=new THREE.Spherical().setFromVector3(V3.cam.position.clone().sub(t));
 const D=V3.drag,g=D&&D.moved&&V3.toks[D.id];
 const o={pol:+s.phi.toFixed(3),az:+s.theta.toFixed(3),dist:+s.radius.toFixed(2),tx:+t.x.toFixed(2),tz:+t.z.toFixed(2),asp:+(V3.cam.aspect||1.6).toFixed(2),vert:!!V3.vert,modo:vtt.modo,dr:g?{id:D.id,x:+g.position.x.toFixed(2),z:+g.position.z.toFixed(2)}:null};
 const k=JSON.stringify(o);if(k===camUlt)return;const now=performance.now();
 if(now-camEnvT<220){if(!camEnvTo)camEnvTo=setTimeout(()=>{camEnvTo=0;camUlt='';camEnviar()},240);return}
 camEnvT=now;camUlt=k;o.t=Date.now();db.doc('vtt/cam').set(o).catch(()=>{})}
function camSegueQuadro(dt){const c=camMestre;V3.anim=null;let {pol,az,dist,tx,tz}=c;
 if(c.modo==='arena'&&vtt.modo==='arena'&&!!c.vert!==!!V3.vert){const th=V3.vert?-Math.PI/2:Math.PI/2;const x=tx*Math.cos(th)+tz*Math.sin(th),z=-tx*Math.sin(th)+tz*Math.cos(th);tx=x;tz=z;az+=th}
 const a=V3.cam.aspect||1.6;if(a<c.asp)dist*=Math.min(2,Math.pow(c.asp/a,.85));
 const t=V3.ctl.target,s=new THREE.Spherical().setFromVector3(V3.cam.position.clone().sub(t));const k=Math.min(1,dt*4.5);let da=az-s.theta;da=Math.atan2(Math.sin(da),Math.cos(da));
 v3Aplica({pol:s.phi+(pol-s.phi)*k,az:s.theta+da*k,dist:s.radius+(dist-s.radius)*k,tx:t.x+(tx-t.x)*k,tz:t.z+(tz-t.z)*k});
 if(c.dr&&performance.now()-c.rx<1500){const g=V3.toks[c.dr.id];if(g)g.userData.alvo=[c.dr.x,c.dr.z]}}
function setTok(t,patch){if(t.src==='m'){if(!vtt.tokens[t.lid])return;if(patch===null)delete vtt.tokens[t.lid];else Object.assign(vtt.tokens[t.lid],patch);vttUpd=Date.now();vttSalvar()}
 else{const d=vttJ[t.src];if(!d||!d.toks||!d.toks[t.lid])return;if(patch===null)delete d.toks[t.lid];else Object.assign(d.toks[t.lid],patch);d.upd=Date.now();vttSalvarJ(t.src)}}
function thumb(src){return new Promise(ok=>{if(!src)return ok('');const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=72;const x=c.getContext('2d');const m=Math.min(im.width,im.height);x.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,72,72);ok(c.toDataURL('image/jpeg',.7))};im.onerror=()=>ok('');im.src=src})}
function fundoResize(file){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{let max=1400,q=.74,out='';for(let k=0;k<5;k++){const sc=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<230000)break;max*=.8;q-=.06}ok(out)};im.src=r.result};r.readAsDataURL(file)})}
const FAC=[['hostil','Hostil','#ff3d4f'],['tenebra','Tenebra','#b026ff'],['neutro','Neutro','#ffb020'],['aliado','Aliado','#3dff7a'],['maquina','Máquina','#29d8ff']];
const FACC=Object.fromEntries(FAC.map(x=>[x[0],x[2]]));
let vttIc='caveira',vttCor='hostil',vttBest=false;
const TAGI={obstruida:'▦',protegida:'⛨',chamas:'▲',alagada:'≈',instavel:'⚡',intoxicada:'☣',tenebrosa:'◉',penhasco:'▼'};
function tokHTML(t,style=''){const npc=t.tipo==='npc';const ic=!t.foto&&t.ic&&TKI[t.ic];
 return `<button class="tok${vttSel===t.id?' sel':''}${ehVez(t)?' vez':''}${npc?' npc':''}${t.tam==='g'?' big':''}${t.ko?' ko':''}" data-tok="${esc(t.id)}" style="--c:${esc(t.cor||'#b026ff')};${style}" aria-label="${esc(t.nome||'Token')}${t.fer?', '+t.fer+' feridas':''}${t.ko?', abatido':''}${podeMover(t)?', arraste para mover':''}"><span class="tav${ic?' ic':''}">${t.foto?`<img src="${esc(t.foto)}" alt="">`:ic?`<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${ic[1]}</svg>`:esc(iniciais(t.nome))}</span>${t.fer?`<span class="tfer" aria-hidden="true">${t.fer}</span>`:''}<span class="tnm">${esc(t.nome||'?')}</span></button>`}
const DLAB=['Corpo a Corpo','Curta Distância','Longa Distância'];
const eqHTML=on=>`<span class="eq${on?' on':''}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
function wxClasses(){return Object.keys(somMesa.amb||{}).filter(k=>['chuva','tempestade','tenebra','fogueira','cidade','mar','caverna','fabrica','vento'].includes(k)).map(k=>' wx-'+k).join('')}
/* ---------- música gerada e som 3D do cenário (Audiorective) ---------- */
let AUDE=null;
function aud(){if(AUDE)return AUDE;const c=ambOut();if(!c||!window.TNBAUD)return null;try{AUDE=TNBAUD.iniciar(c,AMB.master);AUDE.cena.params.volume.value=1.8;AUDE.musica.params.volume.value=.5}catch(e){console.warn('som',e);AUDE=null}return AUDE}
const MUS=[['estrada','Fúria na estrada','Tambores de guerra e guitarra galopante, para perseguição e viagem'],['neon','Ferrugem e neon','Hard rock com groove, para cidade e bar'],['ruinas','Ruínas (doom)','Riffs lentos e enormes, para lugares mortos'],['combate','Pancadaria (metal)','Metal rápido com bumbo duplo, para luta'],['misterio','Ritual','Dedilhado tenso que explode em distorção, para o paranormal'],['fogueira','Balada da fogueira','Rock lento que começa limpo, para descanso']];
const MUSN=Object.fromEntries(MUS.map(x=>[x[0],x[1]]));
const MUSI=[[.2,'Calma'],[.55,'Tensa'],[.9,'No talo']];
function musAlvo(){if(!prefs.som)return null;if(ouvinte())return prefs.seguir!==false?somMesa.mus:null;return somMesa.mus}
function musSync(){const m=musAlvo();if(!(m&&m.k)&&!AUDE)return;const E=aud();if(!E)return;if(m&&m.k&&MUSN[m.k]){E.musica.params.intensidade.value=m.i==null?.55:m.i;E.musica.tocar(m.k);E.musica.abafar(!!m.ab)}else if(E.musica.params.faixa.value)E.musica.parar()}
function cenaSom(){const h=V3.host;const quer=!!(V3.R&&prefs.som&&prefs.somCena!==false&&vtt.modo!=='jornada'&&cenAtual()!=='nada'&&h&&h.isConnected&&h.offsetParent&&!document.hidden&&V3.somLista);const key=quer?V3.csig+'|'+V3.somLista.length:'';if(key===V3.somAtual)return;
 if(key&&(!SND.ctx||SND.ctx.state!=='running'))return;const E=key?aud():AUDE;if(!E)return;V3.somAtual=key;V3.somKey=key;if(key)E.cena.montar(cenAtual(),V3.somLista);else E.cena.desmontar()}
setInterval(()=>{try{cenaSom()}catch(e){}},800);
window.__som={get e(){return AUDE},get ctx(){return SND.ctx},get amb(){return AMB},get v3(){return V3},get prefs(){return prefs}};
function musCardHTML(M){const m=somMesa.mus||{};const tocando=m.k&&MUSN[m.k];
 if(!M)return `<p class="small" style="margin:8px 0 0">${tocando?'Música: <b>'+esc(MUSN[m.k])+'</b> · '+esc((MUSI.find(x=>x[0]===m.i)||MUSI[1])[1]):'Sem música agora.'}</p>`;
 return `<h4 class="sfxh">Música (rock gerado na hora, nunca repete igual)</h4><div class="musgrid">${MUS.map(([k,n,d])=>`<button class="${m.k===k?'on':''}" data-a="v_mus" data-k="${k}" aria-pressed="${m.k===k}" title="${esc(d)}">${eqHTML(m.k===k&&prefs.som)}${esc(n)}</button>`).join('')}</div>
 ${tocando?`<div class="seg musint" role="group" aria-label="Intensidade da música">${MUSI.map(([v,n])=>`<button class="${(m.i==null?.55:m.i)===v?'on':''}" data-a="v_musi" data-k="${v}">${n}</button>`).join('')}<button class="${m.ab?'on':''}" data-a="v_musab" title="Som abafado, como se viesse de outra sala ou de dentro d'água">Abafar</button></div>
 <button class="ghost" data-a="v_musx" style="width:100%;margin-top:6px">Parar a música</button>`:''}`}
function somCardHTML(M){const amb=somMesa.amb||{};const on=Object.keys(amb);const ouv=ouvinte();
 if(!M){const seg=prefs.seguir!==false;return `<div class="card somcard"><h3>Trilha da mesa ${eqHTML(seg&&on.length&&prefs.som)}</h3>
  <p class="small" style="margin:0 0 8px">${on.length?'Tocando agora: <b>'+on.map(k=>esc(SONN[k]||k)).join(', ')+'</b>':'O mestre não ligou nenhum som.'}</p>
  <label class="toggle"><input type="checkbox" id="seguir"${seg?' checked':''}> Ouvir o som do mestre</label>
  <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:8px">Meu volume<input type="range" id="vol2" min="0" max="100" value="${+prefs.vol||0}" style="flex:1;accent-color:var(--g)"></label>
  ${musCardHTML(false)}
  ${prefs.som?'':'<p class="small" style="margin:6px 0 0;color:var(--pink)">Seu som está desligado (botão Som, no topo).</p>'}</div>`}
 return `<div class="card somcard"><h3>Trilha da mesa ${eqHTML((on.length||(somMesa.mus&&somMesa.mus.k))&&prefs.som)}</h3>
  <p class="small" style="margin:0 0 8px">${papel==='mestre'?'O que você ligar aqui toca para todos os jogadores. Cada um ajusta o próprio volume.':'Sem conta conectada: toca só neste aparelho.'} Dá para misturar vários.</p>
  <div class="sgrid">${SONS.map(([k,n])=>`<div class="snd${k in amb?' on':''}"><button data-a="v_som" data-k="${k}" aria-pressed="${k in amb}">${eqHTML(k in amb)}${esc(n)}</button>${k in amb?`<input type="range" data-snd="${k}" min="5" max="100" value="${amb[k]}" aria-label="Volume de ${esc(n)}">`:''}</div>`).join('')}</div>
  ${musCardHTML(true)}${tnbTrilhaHTML()}
  <h4 class="sfxh">Efeitos na hora</h4><div class="sfxrow">${SFX.map(([k,n])=>`<button data-a="v_sfx" data-k="${k}">${esc(n)}</button>`).join('')}</div>
  ${on.length||(somMesa.mus&&somMesa.mus.k)?`<button class="ghost" data-a="v_mudo" style="margin-top:8px;width:100%">Silenciar tudo</button>`:''}
  ${prefs.som?'':'<p class="small" style="margin:6px 0 0;color:var(--pink)">Seu som está desligado (botão Som, no topo). Os jogadores ainda ouvem.</p>'}</div>`}
function bestHTML(){return `<details class="best"${vttBest?' open':''} id="vbest"><summary>Bestiário: pôr oponentes e marcadores</summary>
 <div class="icgrid" role="group" aria-label="Ícone do token">${Object.entries(TKI).map(([k,[n,s]])=>`<button class="icb${vttIc===k?' on':''}" data-a="v_ic" data-k="${k}" aria-pressed="${vttIc===k}" style="--c:${FACC[vttCor]}"><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${s}</svg><span>${esc(n)}</span></button>`).join('')}</div>
 <div class="seg cores" role="group" aria-label="Lado">${FAC.map(([k,n,c])=>`<button class="${vttCor===k?'on':''}" data-a="v_cor" data-k="${k}" style="--c:${c}" aria-pressed="${vttCor===k}"><i></i>${n}</button>`).join('')}</div>
 <div class="vbar" style="margin-top:8px"><input id="vtn" placeholder="Nome (padrão: ${esc(TKI[vttIc][0])})" aria-label="Nome do token" style="width:auto;flex:1 1 160px">
  <select id="vtq" aria-label="Quantidade" style="width:auto">${[1,2,3,4,5,6].map(n=>`<option value="${n}">${n}×</option>`).join('')}</select>
  <label class="toggle small"><input type="checkbox" id="vtg"> Grande</label>
  <button class="solid" data-a="v_addn">Pôr no tabuleiro</button></div></details>`}
/* ================== TABULEIRO 3D ================== */
const V3={on:true,lib:0,R:null,sc:null,cam:null,ctl:null,world:null,toks:{},tokG:null,casas:[],fog:null,fx:[],drag:null,tap:null,pint:false,sig:'',vert:false,ro:null,host:null,t0:0,anim:null,mapW:22.4,mapH:14,ground:null,hitPlane:null,tex:{},loopOn:false};
try{V3.on=localStorage.getItem('tenebra.v3d')!=='0'}catch(e){}
window.__t3={get V3(){return V3},glb:()=>V3.glb&&Object.keys(V3.glb),todos:()=>todosToks(),casas:()=>v3Casas(),nev:()=>nevStr(),sel:()=>vttSel,jor:()=>JSON.parse(JSON.stringify(jorG())),prog:()=>jorProg(),setJ:o=>{Object.assign(jorG(),o);render()},modo:()=>vtt.modo,cen:()=>vtt.cen};
const v3Pronto=()=>V3.lib===2&&window.THREE&&THREE.OrbitControls;
function v3Carregar(){if(V3.lib)return;V3.lib=1;const add=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
 add('../vendor/three128/three.min.js').then(()=>add('../vendor/three128/OrbitControls.js')).then(()=>{V3.lib=2;agendarRender()}).catch(()=>{V3.lib=-1;toast('Não consegui carregar o 3D. Mostrando o tabuleiro normal.');agendarRender()})}
function v3HTML(M){const tg=vtt.modo==='arena',jor=vtt.modo==='jornada',preso=jogadorPreso();return `<div class="v3d${vttPincel&&vtt.modo==='mapa'?' pint':''}${jor?' jor':''}${preso?' preso':''}" id="v3d">${preso?`<div class="v3drone" role="status"><span class="v3rec" aria-hidden="true"></span>Câmera do mestre</div>`:''}<div class="v3hud" role="group" aria-label="Câmera"${preso?' hidden':''}>
 <button data-a="v_cam" data-k="esq" aria-label="Girar para a esquerda" title="Girar">⟲</button><button data-a="v_cam" data-k="dir" aria-label="Girar para a direita" title="Girar">⟳</button>
 <button data-a="v_cam" data-k="cima">De cima</button><button data-a="v_cam" data-k="incl">Inclinada</button><button data-a="v_cam" data-k="baixo">Rasante</button></div>
 ${jor?jorHudHTML(true):preso?'':`<div class="v3dica">${tg?'Arraste um token até outra casa. Arraste o fundo para girar; pinça ou roda do mouse para aproximar.':'Arraste os tokens pelo mapa. Arraste o fundo para girar; pinça ou roda do mouse para aproximar.'}</div>`}</div>${jor?'':cenBarHTML(M)}
 ${tg?`<div class="v3casas">${vtt.casas.map((c,i)=>{const t2=c.tags||[];return `<div class="v3casa${i===2?' epi':''}"><b>${esc(c.nome)}</b><div class="tags">${t2.map(x=>M?`<button class="tag tg-${x}" data-a="v_tagrm" data-i="${i}" data-t="${x}" title="${esc(TAGS[x][1])} (toque para tirar)"><i>${TAGI[x]}</i>${esc(TAGS[x][0])} ✕</button>`:`<span class="tag tg-${x}" title="${esc(TAGS[x][1])}"><i>${TAGI[x]}</i>${esc(TAGS[x][0])}</span>`).join('')}</div>${M?`<select data-vtag="${i}" aria-label="Pôr efeito na casa ${esc(c.nome)}"><option value="">+ efeito</option>${Object.entries(TAGS).filter(([k])=>!t2.includes(k)).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select>`:''}</div>`}).join('')}</div>`:''}`}
/* ---------- texturas ---------- */
function v3Canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function v3Rng(seed){let s=0;for(const ch of String(seed))s=(s*31+ch.charCodeAt(0))>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function v3Soft(){if(V3.tex.soft)return V3.tex.soft;const [c,x]=v3Canvas(64,64);const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return V3.tex.soft=new THREE.CanvasTexture(c)}
function v3Concreto(seed,w,h,base){const [c,x]=v3Canvas(w,h);const R=v3Rng(seed);x.fillStyle=base;x.fillRect(0,0,w,h);
 for(let i=0;i<w*h/60;i++){const v=R();x.fillStyle=v<.5?`rgba(255,255,255,${R()*.05})`:`rgba(0,0,0,${R()*.25})`;x.fillRect(R()*w,R()*h,1+R()*3,1+R()*3)}
 x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=2;for(let i=0;i<5;i++){x.beginPath();let px=R()*w,py=R()*h;x.moveTo(px,py);for(let k=0;k<6;k++){px+=(R()-.5)*w*.25;py+=(R()-.5)*h*.25;x.lineTo(px,py)}x.stroke()}
 return [c,x]}
function v3TopoCasa(c,i,W,D){const PX=110;const w=Math.round(W*PX),h=Math.round(D*PX);const epi=i===2;const [cv,x]=v3Concreto('casa'+i,w,h,epi?'#22132e':'#1a1024');
 if(epi){x.save();x.globalAlpha=.16;x.strokeStyle='#ffb020';x.lineWidth=28;for(let k=-h;k<w+h;k+=70){x.beginPath();x.moveTo(k,0);x.lineTo(k-h,h);x.stroke()}x.restore()}
 x.strokeStyle='rgba(176,38,255,.35)';x.lineWidth=3;x.setLineDash([14,10]);x.strokeRect(14,14,w-28,h-28);x.setLineDash([]);
 x.fillStyle='rgba(243,237,255,.92)';x.textAlign='center';x.font=`${Math.round(w*.11)}px "Permanent Marker", cursive`;x.save();x.translate(w/2,h*.16);x.rotate(-.03);x.fillText(c.nome,0,0);x.restore();
 const tg=c.tags||[];x.font=`800 ${Math.round(w*.055)}px Archivo, sans-serif`;tg.forEach((t,k)=>{const y=h-28-k*Math.round(w*.08);const s=(TAGI[t]+' '+TAGS[t][0]).toUpperCase();const tw=x.measureText(s).width+24;x.fillStyle='rgba(0,0,0,.6)';x.fillRect(w/2-tw/2,y-w*.055,tw,w*.075);x.fillStyle=V3CORTAG[t]||'#fff';x.fillText(s,w/2,y)});
 const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
const V3CORTAG={chamas:'#ff7a1f',intoxicada:'#7dff3d',alagada:'#29a8ff',tenebrosa:'#b026ff',instavel:'#ffd23f',obstruida:'#c9b79a',protegida:'#29d8ff',penhasco:'#ff3d4f'};
function v3Rotulo(txt,cor,sub){const [c,x]=v3Canvas(512,128);x.font='800 46px Archivo, sans-serif';const w=Math.min(500,x.measureText(txt).width+44);x.fillStyle='rgba(10,5,16,.82)';x.fillRect(256-w/2,18,w,62);x.fillStyle=cor;x.fillRect(256-w/2,18,8,62);x.fillStyle='#f3edff';x.textAlign='center';x.fillText(txt,256+4,66,480);
 if(sub){x.font='800 30px Archivo, sans-serif';const sw=x.measureText(sub).width+24;x.fillStyle=cor;x.fillRect(256-sw/2,86,sw,38);x.fillStyle='#0d0614';x.fillText(sub,256,116)}
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
function v3SvgImg(svg){return new Promise(ok=>{const im=new Image();const u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));im.onload=()=>{ok(im);setTimeout(()=>URL.revokeObjectURL(u),2000)};im.onerror=()=>ok(null);im.src=u})}
function v3Img(src){return new Promise(ok=>{if(!src)return ok(null);const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=src})}
const V3IMG={};
function v3ImgCache(key,make){if(V3IMG[key]!==undefined)return V3IMG[key];V3IMG[key]=null;make().then(im=>{V3IMG[key]=im||false;Object.values(V3.toks).forEach(g=>{if(g.userData.ik===key)g.userData.key=''});v3SyncToks()});return null}
function v3Badge(t){const [c,x]=v3Canvas(256,256);const cor=t.cor||'#b026ff';const ko=!!t.ko;
 x.save();x.beginPath();x.arc(128,128,112,0,7);x.closePath();x.fillStyle='#0d0614';x.fill();x.clip();
 const ic=!t.foto&&t.ic&&TKI[t.ic];let im=null;
 if(t.foto)im=v3ImgCache('f:'+t.foto.length+':'+t.foto.slice(-40),()=>v3Img(t.foto));
 else if(ic)im=v3ImgCache('i:'+t.ic+cor,()=>v3SvgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="256" height="256" fill="${cor}" color="${cor}" style="color:${cor}">${ic[1]}</svg>`));
 if(ko)x.filter='grayscale(1) brightness(.6)';
 if(im){if(t.foto){const m=Math.min(im.width,im.height);x.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,16,16,224,224)}else{const g=x.createRadialGradient(128,128,10,128,128,120);g.addColorStop(0,cor+'55');g.addColorStop(1,'#0d0614');x.fillStyle=g;x.fillRect(0,0,256,256);x.drawImage(im,48,48,160,160)}}
 else{x.fillStyle=cor+'33';x.fillRect(0,0,256,256);x.fillStyle=cor;x.font='800 100px Archivo, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(iniciais(t.nome||'?'),128,136)}
 x.filter='none';x.restore();
 x.lineWidth=14;x.strokeStyle=ko?'#555':cor;x.beginPath();x.arc(128,128,114,0,7);x.stroke();x.lineWidth=3;x.strokeStyle='rgba(255,255,255,.5)';x.beginPath();x.arc(128,128,104,0,7);x.stroke();
 if(ko){x.strokeStyle='#ff3d4f';x.lineWidth=18;x.lineCap='round';x.beginPath();x.moveTo(60,60);x.lineTo(196,196);x.moveTo(196,60);x.lineTo(60,196);x.stroke()}
 if(t.fer){x.fillStyle='#ff3d4f';x.beginPath();x.arc(206,50,40,0,7);x.fill();x.lineWidth=5;x.strokeStyle='#0d0614';x.stroke();x.fillStyle='#fff';x.font='800 46px Archivo, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(t.fer),206,53)}
 const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=4;return [tx,t.foto?'f:'+t.foto.length+':'+t.foto.slice(-40):ic?'i:'+t.ic+cor:'']}
/* ---------- montagem ---------- */
function v3Init(){const T=THREE;let R;try{R=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){V3.lib=-1;toast('Este aparelho não conseguiu abrir o 3D.');return false}
 const fraco=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<820;V3.fraco=fraco;R.setPixelRatio(Math.min(window.devicePixelRatio||1,fraco?1.5:2));R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.shadowMap.enabled=true;R.shadowMap.type=fraco?T.PCFShadowMap:T.PCFSoftShadowMap;R.setClearColor(0x000000,0);
 const sc=new T.Scene();sc.fog=new T.FogExp2('#0a0412',.028);
 const cam=new T.PerspectiveCamera(42,1.6,.1,220);cam.position.set(0,13,15);
 const ctl=new T.OrbitControls(cam,R.domElement);ctl.enableDamping=true;ctl.dampingFactor=.09;ctl.maxPolarAngle=1.42;ctl.minPolarAngle=.05;ctl.minDistance=5;ctl.maxDistance=42;ctl.screenSpacePanning=false;ctl.rotateSpeed=.7;
 V3.hemi=new T.HemisphereLight('#9d84ff','#140a1c',.6);sc.add(V3.hemi);
 const key=new T.DirectionalLight('#fff1e0',1.05);key.position.set(10,24,12);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:80});key.shadow.bias=-.0005;sc.add(key);V3.key=key;
 const p1=new T.PointLight('#b026ff',1.6,46,1.6);p1.position.set(-12,7,-8);sc.add(p1);V3.p1=p1;const p2=new T.PointLight('#3dff7a',1.1,40,1.6);p2.position.set(12,6,8);sc.add(p2);V3.p2=p2;
 const gtx=(()=>{const [c,x]=v3Concreto('chao',512,512,'#0e0816');x.strokeStyle='rgba(176,38,255,.09)';x.lineWidth=2;for(let i=0;i<=512;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i,512);x.moveTo(0,i);x.lineTo(512,i);x.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(14,14);t.encoding=T.sRGBEncoding;return t})();
 V3.chaoMat=new T.MeshStandardMaterial({map:gtx,roughness:.95,metalness:.05});const ground=new T.Mesh(new T.PlaneGeometry(160,160),V3.chaoMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;sc.add(ground);
 // poeira flutuando
 const n=260,pos=new Float32Array(n*3),R2=v3Rng('poeira');for(let i=0;i<n;i++){pos[i*3]=(R2()-.5)*44;pos[i*3+1]=R2()*9+.5;pos[i*3+2]=(R2()-.5)*34}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));const dust=new T.Points(pg,new T.PointsMaterial({size:.09,color:'#cdb6ff',transparent:true,opacity:.55,map:v3Soft(),depthWrite:false,blending:T.AdditiveBlending}));sc.add(dust);V3.dust=dust;
 V3.world=new T.Group();sc.add(V3.world);V3.tokG=new T.Group();sc.add(V3.tokG);
 V3.R=R;V3.sc=sc;V3.cam=cam;V3.ctl=ctl;V3.hitPlane=new T.Plane(new T.Vector3(0,1,0),-.5);V3.ray=new T.Raycaster();
 const el=R.domElement;el.className='v3c';el.setAttribute('aria-label','Tabuleiro 3D');el.setAttribute('role','img');el.style.touchAction='none';
 el.addEventListener('pointerdown',v3Down,true);el.addEventListener('pointermove',v3Move);el.addEventListener('pointerup',v3Up);el.addEventListener('pointercancel',v3Up);
 V3.ro=new ResizeObserver(()=>v3Tamanho());
 document.fonts&&document.fonts.ready.then(()=>{V3.sig='';if(V3.host)v3Sync()});
 return true}
function v3Montar(){if(V3.cine){v3Sync();return}const host=document.getElementById('v3d');
 if(!host){if(V3.R&&V3.loopOn){V3.R.setAnimationLoop(null);V3.loopOn=false}if(V3.host&&V3.ro)V3.ro.unobserve(V3.host);V3.host=null;return}
 if(!V3.R&&!v3Init())return;
 if(V3.R.domElement.parentNode!==host)host.prepend(V3.R.domElement);
 if(V3.host!==host){if(V3.host)V3.ro.unobserve(V3.host);V3.host=host;V3.ro.observe(host);v3Tamanho()}
 v3Sync();if(!V3.loopOn){V3.loopOn=true;V3.R.setAnimationLoop(v3Quadro)}}
function v3Tamanho(){const h=V3.host;if(!h||!V3.R)return;const w=h.clientWidth,hh=h.clientHeight;if(!w||!hh)return;V3.R.setSize(w,hh,false);V3.cam.aspect=w/hh;V3.cam.updateProjectionMatrix();const vert=w/hh<.9;if(vert!==V3.vert){V3.vert=vert;V3.sig='';v3Sync();v3Enquadrar(true)}}
function v3Limpar(g){g.traverse(o=>{if(o.userData&&o.userData.shared)return;if(o.geometry)o.geometry.dispose();const m=o.material;(Array.isArray(m)?m:m?[m]:[]).forEach(mm=>{if(mm.map&&mm.map!==V3.tex.soft)mm.map.dispose();if(mm.emissiveMap&&mm.emissiveMap!==mm.map)mm.emissiveMap.dispose();mm.dispose()})});while(g.children.length)g.remove(g.children[0])}
function v3Casas(){const n=vtt.casas.length,W=4.2,D=5.8,G=.6;return vtt.casas.map((c,i)=>{const o=(i-(n-1)/2)*(W+G);return V3.vert?{x:0,z:o,w:D,d:W}:{x:o,z:0,w:W,d:D}})}
function v3Sync(){if(!V3.R)return;const T=THREE;const arena=vtt.modo==='arena';V3.R.domElement.style.touchAction=vtt.modo==='jornada'?'pan-y':'none';
 const fundo=arena?'':vtt.fundoBaia?'baia:'+(vtt.aqui||''):'f:'+(vttFundo?vttFundo.length+vttFundo.slice(-30):'');
 const sig=JSON.stringify([vtt.modo,V3.vert,arena?vtt.casas.map(c=>[c.nome,c.tags]):0,vtt.modo==='mapa'?fundo:'',vtt.modo==='mapa'&&vtt.grade,vtt.modo==='mapa'&&vtt.cid3d||'']);
 const jor=vtt.modo==='jornada';
 if(sig!==V3.sig){const novoModo=!V3.sig||JSON.parse(V3.sig)[0]!==vtt.modo;V3.sig=sig;v3Limpar(V3.world);V3.fx=[];V3.casas=[];V3.fog=null;V3.mapa=null;if(arena)v3Arena();else if(!jor){v3Mapa();try{cid3dMontar()}catch(e){console.warn('cid3d',e)}}if(novoModo)v3Enquadrar(true)}
 if(jor)v3JorMontar();else if(V3.jorG)V3.jorG.visible=false;
 v3Cenario();v3Cores();if(vtt.modo==='mapa')v3Nevoa();else if(V3.fog){V3.fog.visible=false}try{if(vtt.modo==='mapa'&&vtt.cid3d)cid3dRotulosMontar()}catch(e){console.warn('rot',e)}v3SyncToks()}
function v3Frame(w,h,cor){const T=THREE;const g=new T.Group();const m=new T.MeshBasicMaterial({color:cor,toneMapped:false});const t=.09;
 [[w,t,0,-h/2],[w,t,0,h/2],[t,h,-w/2,0],[t,h,w/2,0]].forEach(([a,b,x,z])=>{const s=new T.Mesh(new T.BoxGeometry(a+t,.07,b+t),m);s.position.set(x,0,z);g.add(s)});g.userData.mat=m;return g}
function v3Arena(){const T=THREE;const L=v3Casas();
 L.forEach((p,i)=>{const c=vtt.casas[i];const g=new T.Group();g.position.set(p.x,0,p.z);
  const slab=new T.Mesh(new T.BoxGeometry(p.w,.5,p.d),new T.MeshStandardMaterial({color:i===2?'#21122d':'#170e21',roughness:.85,metalness:.25}));slab.position.y=.25;slab.castShadow=true;slab.receiveShadow=true;g.add(slab);
  const top=new T.Mesh(new T.PlaneGeometry(p.w-.12,p.d-.12),new T.MeshStandardMaterial({map:v3TopoCasa(c,i,p.w,p.d),roughness:.9,metalness:.1}));top.rotation.x=-Math.PI/2;top.position.y=.505;top.receiveShadow=true;g.add(top);
  const fr=v3Frame(p.w,p.d,'#b026ff');fr.position.y=.52;g.add(fr);
  const glow=new T.Mesh(new T.PlaneGeometry(p.w*1.6,p.d*1.5),new T.MeshBasicMaterial({map:v3Soft(),color:'#b026ff',transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending}));glow.rotation.x=-Math.PI/2;glow.position.y=.02;g.add(glow);
  const lab=new T.Sprite(new T.SpriteMaterial({map:v3Rotulo(c.nome,'#b026ff'),depthTest:false,transparent:true}));lab.scale.set(3.6,.9,1);lab.position.set(0,V3.vert?1.9:3.2,-p.d/2+.2);lab.renderOrder=5;lab.visible=false;g.add(lab);
  g.userData={i,fr,glow,lab,slab,p};(c.tags||[]).forEach(t=>v3Efeito(g,t,p));V3.world.add(g);V3.casas.push(g)});
}
function v3Pts(n,cor,size,area,upd,op=.9,add=true,lista=V3.fx){const T=THREE;const pos=new Float32Array(n*3),seed=new Float32Array(n);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*area[0];pos[i*3+1]=Math.random()*area[1];pos[i*3+2]=(Math.random()-.5)*area[2];seed[i]=Math.random()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));const p=new T.Points(g,new T.PointsMaterial({size,color:cor,map:v3Soft(),transparent:true,opacity:op,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}));p.userData={seed,area,upd};lista.push(p);return p}
function v3Efeito(g,t,p){const T=THREE;const A=[p.w*.9,1,p.d*.9];
 if(t==='chamas'){const f=v3Pts(140,'#ff8a2a',.55,[A[0],2.4,A[2]],(a,s,i,dt,area)=>{a[i*3+1]+=dt*(1.2+s[i]*1.6);a[i*3]+=Math.sin(V3.t0*3+s[i]*9)*dt*.3;if(a[i*3+1]>area[1])a[i*3+1]=0});f.position.y=.55;g.add(f);
  const l=new T.PointLight('#ff6a1f',1.8,7,2);l.position.y=1.4;l.userData.flick=1;g.add(l);V3.fx.push(l)}
 if(t==='intoxicada'){const f=v3Pts(70,'#7dff3d',1.5,[A[0],1.6,A[2]],(a,s,i,dt,area)=>{a[i*3+1]+=dt*.25;a[i*3]+=Math.sin(V3.t0*.6+s[i]*7)*dt*.2;if(a[i*3+1]>area[1])a[i*3+1]=0},.32);f.position.y=.6;g.add(f);const l=new T.PointLight('#7dff3d',1,6,2);l.position.y=1;g.add(l)}
 if(t==='tenebrosa'){const f=v3Pts(110,'#b026ff',.8,[A[0],2.2,A[2]],(a,s,i,dt,area)=>{const r=Math.hypot(a[i*3],a[i*3+2])||1;const ang=Math.atan2(a[i*3+2],a[i*3])+dt*.8;a[i*3]=Math.cos(ang)*r;a[i*3+2]=Math.sin(ang)*r;a[i*3+1]+=dt*.4;if(a[i*3+1]>area[1])a[i*3+1]=0},.7);f.position.y=.55;g.add(f);
  const dark=new T.Mesh(new T.PlaneGeometry(p.w*.92,p.d*.92),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.45,depthWrite:false}));dark.rotation.x=-Math.PI/2;dark.position.y=.53;g.add(dark);const l=new T.PointLight('#8a2bff',1.4,7,2);l.position.y=1.2;g.add(l)}
 if(t==='alagada'){const [c,x]=v3Canvas(256,256);for(let i=0;i<60;i++){x.strokeStyle=`rgba(160,220,255,${Math.random()*.35})`;x.lineWidth=2;x.beginPath();const yy=Math.random()*256;x.moveTo(0,yy);for(let k=0;k<=256;k+=16)x.lineTo(k,yy+Math.sin(k*.08+i)*4);x.stroke()}
  const tx=new T.CanvasTexture(c);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(2,2);const w=new T.Mesh(new T.PlaneGeometry(p.w*.94,p.d*.94),new T.MeshStandardMaterial({color:'#1f6fff',map:tx,transparent:true,opacity:.55,roughness:.15,metalness:.6,emissive:'#0a3a8a',emissiveIntensity:.5}));w.rotation.x=-Math.PI/2;w.position.y=.62;w.userData.agua=tx;g.add(w);V3.fx.push(w)}
 if(t==='instavel'){g.userData.treme=1;const f=v3Pts(40,'#ffd23f',.25,[A[0],.6,A[2]],(a,s,i,dt,area)=>{a[i*3+1]+=dt*(2+s[i]*3);if(a[i*3+1]>area[1])a[i*3+1]=0},1);f.position.y=.55;g.add(f)}
 if(t==='obstruida'){const R=v3Rng('obs'+p.x+p.z),m1=new T.MeshStandardMaterial({color:'#6b4a2a',roughness:.8}),m2=new T.MeshStandardMaterial({color:'#3a3f46',roughness:.5,metalness:.6});
  for(let k=0;k<5;k++){const cx=(R()-.5)*p.w*.7,cz=(R()-.5)*p.d*.7;const b=R()<.5?new T.Mesh(new T.BoxGeometry(.7,.7,.7),m1):new T.Mesh(new T.CylinderGeometry(.32,.32,.9,12),m2);b.position.set(cx,.5+(b.geometry.parameters.height||.7)/2,cz);b.rotation.y=R()*3;b.castShadow=true;g.add(b)}}
 if(t==='protegida'){const m=new T.MeshStandardMaterial({color:'#4a4e3a',roughness:.95});for(let k=0;k<6;k++){const s=new T.Mesh(new T.BoxGeometry(.62,.32,.4),m);const fz=V3.vert?(p.d/2-.35):(p.d/2-.35);s.position.set((k%3-1)*.66,.66+Math.floor(k/3)*.3,fz);s.castShadow=true;g.add(s)}
  const sh=new T.Mesh(new T.CircleGeometry(Math.min(p.w,p.d)*.48,40),new T.MeshBasicMaterial({color:'#29d8ff',transparent:true,opacity:.1,depthWrite:false,blending:T.AdditiveBlending}));sh.rotation.x=-Math.PI/2;sh.position.y=.53;g.add(sh)}
 if(t==='penhasco'){const r=new T.Mesh(new T.PlaneGeometry(p.w*1.2,1.6),new T.MeshBasicMaterial({map:v3Soft(),color:'#ff3d4f',transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));r.position.set(0,.2,p.d/2+.3);r.rotation.x=-Math.PI/2;g.add(r);
  const f=v3Pts(30,'#8a7a90',.2,[p.w,.1,.4],(a,s,i,dt)=>{a[i*3+1]-=dt*(1.5+s[i]*2);if(a[i*3+1]<-3)a[i*3+1]=.4},.9,false);f.position.set(0,.4,p.d/2+.1);g.add(f)}}
function v3Cores(){if(vtt.modo!=='arena')return;const T=todosToks();const sel=T.find(t=>t.id===vttSel);const sc=sel&&sel.casa!=null?(+sel.casa||0):null;
 V3.casas.forEach(g=>{const i=g.userData.i;const d=sc==null?null:Math.abs(i-sc);const cor=d==null?(i===2?'#ffb020':'#b026ff'):d===0?'#ff3d8b':d===1?'#3dff7a':d===2?'#ffc23d':'#3a2a4a';
  g.userData.fr.userData.mat.color.set(cor);g.userData.glow.material.color.set(cor);g.userData.glow.material.opacity=d==null?.3:d<=2?.55:.08;
  const lab=g.userData.lab;if(d!=null&&d<=2){const k='d'+d+vtt.casas[i].nome;if(lab.userData.k!==k){lab.material.map&&lab.material.map.dispose();lab.material.map=v3Rotulo(vtt.casas[i].nome,cor,DLAB[d]);lab.material.needsUpdate=true;lab.userData.k=k}lab.visible=true}else lab.visible=false})}
function v3Mapa(){const T=THREE;const W=V3.mapW,H=V3.mapH;
 const slab=new T.Mesh(new T.BoxGeometry(W+.8,.5,H+.8),new T.MeshStandardMaterial({color:'#160d20',roughness:.8,metalness:.3}));slab.position.y=.25;slab.castShadow=true;slab.receiveShadow=true;V3.world.add(slab);
 const fr=v3Frame(W+.5,H+.5,'#b026ff');fr.position.y=.53;V3.world.add(fr);
 const [cv,x]=v3Canvas(2048,1280);x.fillStyle='#0c0712';x.fillRect(0,0,2048,1280);const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;tx.anisotropy=8;
 const plane=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map:tx,roughness:.85,metalness:.05}));plane.rotation.x=-Math.PI/2;plane.position.y=.505;plane.receiveShadow=true;V3.world.add(plane);V3.mapa=plane;
 const desenha=im=>{x.fillStyle='#0c0712';x.fillRect(0,0,2048,1280);if(im){const s=Math.min(2048/im.width,1280/im.height);const w=im.width*s,h=im.height*s;x.drawImage(im,(2048-w)/2,(1280-h)/2,w,h)}
  else{x.fillStyle='rgba(243,237,255,.5)';x.font='800 64px Archivo, sans-serif';x.textAlign='center';x.fillText(souMestreVtt()?'Envie a imagem do mapa (botão acima)':'O mestre ainda não colocou um mapa',1024,660)}
  if(vtt.grade){x.strokeStyle='rgba(176,38,255,.35)';x.lineWidth=2;for(let i=0;i<=NC;i++){x.beginPath();x.moveTo(i*2048/NC,0);x.lineTo(i*2048/NC,1280);x.stroke()}for(let j=0;j<=NR;j++){x.beginPath();x.moveTo(0,j*1280/NR);x.lineTo(2048,j*1280/NR);x.stroke()}}
  tx.needsUpdate=true};
 desenha(null);
 if(vtt.fundoBaia){const aq=vtt.aqui||'';let svg=baiaSVG('t',aq).replace(/ tabindex="0" role="button"/g,'');if(aq)svg=svg.replace('class="cid" data-cid="'+aq+'"','class="cid on" data-cid="'+aq+'"');
  svg=svg.replace(/(<svg[^>]*>)/,'$1<style>.lb{font-family:"Permanent Marker","Arial Black",Archivo,sans-serif;font-weight:900;font-size:42px;fill:#fff;stroke:#0c0911;stroke-width:10px;stroke-linejoin:round;paint-order:stroke;text-anchor:middle;letter-spacing:.04em}.cid.on .lb{fill:#3dff7a}.tit{font-family:"Permanent Marker","Arial Black",sans-serif;font-size:32px;fill:#120b19}.ano{font:900 16px Archivo,Arial,sans-serif;fill:#8a1fff;letter-spacing:.1em}.agl{font:italic 900 34px Archivo,Arial,sans-serif;fill:#2bd8ff;opacity:.45;letter-spacing:.3em}</style>');if(!/xmlns=/.test(svg))svg=svg.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');svg=svg.replace(/<svg([^>]*)>/,(m,a)=>/width=/.test(a)?m:`<svg${a} width="2048" height="1280">`);v3SvgImg(svg).then(im=>{if(V3.mapa===plane)desenha(im)})}
 else if(vttFundo)v3Img(vttFundo).then(im=>{if(V3.mapa===plane)desenha(im)})}
function v3Nevoa(){const T=THREE;const on=nevOn();if(!on){if(V3.fog){V3.world.remove(V3.fog);V3.fog.geometry.dispose();V3.fog.material.dispose();V3.fog=null}return}
 const M=souMestreVtt();const W=V3.mapW,H=V3.mapH,cw=W/NC,ch=H/NR;
 if(!V3.fog||V3.fog.userData.M!==M){if(V3.fog){V3.world.remove(V3.fog);V3.fog.geometry.dispose();V3.fog.material.dispose()}
  const m=new T.MeshStandardMaterial({color:'#0c0712',emissive:'#1c0a2e',emissiveIntensity:.35,roughness:1,transparent:true,opacity:M?.34:.97,depthWrite:!M});
  V3.fog=new T.InstancedMesh(new T.BoxGeometry(cw*1.01,1,ch*1.01),m,NC*NR);V3.fog.userData.M=M;V3.fog.castShadow=!M;V3.world.add(V3.fog)}
 const c=nevStr(),o=new T.Object3D();for(let i=0;i<NC*NR;i++){const r=Math.floor(i/NC),q=i%NC;const h=c[i]==='1';o.scale.set(1,1,1);o.position.set((q+.5)*cw-W/2,h?.85:-5,(r+.5)*ch-H/2);o.scale.set(1,h?1:.001,1);o.updateMatrix();V3.fog.setMatrixAt(i,o.matrix)}V3.fog.instanceMatrix.needsUpdate=true}
function v3PosTok(t,lista){if(vtt.modo==='jornada'){const k=Math.max(0,lista.findIndex(x=>x.id===t.id));const n=lista.length;const solo=n%2===1&&k===n-1;return [solo?0:(k%2?.8:-.8),-2.2+Math.floor(k/2)*1.7]}
 if(vtt.modo==='arena'){const L=v3Casas();const i=Math.min(L.length-1,Math.max(0,+t.casa||0));const p=L[i];const na=lista.filter(x=>(+x.casa||0)===i);const k=na.findIndex(x=>x.id===t.id);const n=na.length;const cols=n<=1?1:n<=4?2:3;const r=Math.floor(k/cols),c=k%cols,rows=Math.ceil(n/cols);const sx=Math.min(1.35,(p.w-.8)/cols),sz=Math.min(1.5,(p.d-.8)/Math.max(rows,1));return [p.x+(c-(cols-1)/2)*sx,p.z+(r-(rows-1)/2)*sz]}
 return [((+t.x||50)/100-.5)*V3.mapW,((+t.y||50)/100-.5)*V3.mapH]}
function v3SyncToks(){if(!V3.R)return;const T=THREE;const L=todosToks().filter(t=>!escondido(t));const vistos=new Set();
 L.forEach(t=>{vistos.add(t.id);let g=V3.toks[t.id];
  if(!g){g=new T.Group();const base=new T.Mesh(new T.CylinderGeometry(.55,.62,.14,32),new T.MeshStandardMaterial({color:'#111',roughness:.4,metalness:.6,emissive:'#000'}));base.position.y=.07;base.castShadow=true;g.add(base);
   const st=new T.Mesh(new T.CircleGeometry(.62,40),new T.MeshStandardMaterial({transparent:true,side:T.DoubleSide,roughness:.6,emissive:'#ffffff',emissiveIntensity:.22}));st.position.y=.95;st.castShadow=true;g.add(st);
   const pole=new T.Mesh(new T.BoxGeometry(.06,.3,.06),new T.MeshStandardMaterial({color:'#222',metalness:.8,roughness:.3}));pole.position.y=.25;g.add(pole);
   const nm=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false}));nm.position.y=1.95;nm.scale.set(2.2,.55,1);nm.renderOrder=6;g.add(nm);
   const ring=new T.Mesh(new T.RingGeometry(.72,.86,48),new T.MeshBasicMaterial({color:'#ff3d8b',transparent:true,opacity:.95,side:T.DoubleSide,depthWrite:false,toneMapped:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;ring.visible=false;g.add(ring);
   const beam=new T.Mesh(new T.CylinderGeometry(.7,.7,7,32,1,true),new T.MeshBasicMaterial({color:'#3dff7a',transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));beam.position.y=3.5;beam.visible=false;g.add(beam);
   g.userData={id:t.id,base,st,nm,ring,beam,key:'',nmk:'',alvo:null};st.userData.tok=t.id;base.userData.tok=t.id;V3.tokG.add(g);V3.toks[t.id]=g;
   const [x,z]=v3PosTok(t,L);g.position.set(x,.5,z)}
  const u=g.userData;const cor=t.cor||'#b026ff';const key=[t.nome,cor,t.ic,t.foto?t.foto.length:0,t.fer||0,!!t.ko].join('|');
  if(u.key!==key){const [tx,ik]=v3Badge(t);if(u.st.material.map)u.st.material.map.dispose();u.st.material.map=tx;u.st.material.emissiveMap=tx;u.st.material.needsUpdate=true;u.key=key;u.ik=ik;u.base.material.color.set(t.ko?'#2a2a2a':cor);u.base.material.emissive.set(t.ko?'#000':cor);u.base.material.emissiveIntensity=.35}
  const nk=t.nome+'|'+cor+'|'+ehVez(t);if(u.nmk!==nk){if(u.nm.material.map)u.nm.material.map.dispose();u.nm.material.map=v3Rotulo(t.nome||'?',cor,ehVez(t)?'NA VEZ':'');u.nm.material.needsUpdate=true;u.nmk=nk}
  const sc=(t.tam==='g'?1.5:1)*(vtt.modo==='arena'?1.2:1);g.scale.setScalar(sc);u.ko=!!t.ko;u.ring.visible=vttSel===t.id;u.beam.visible=ehVez(t);
  if(!(V3.drag&&V3.drag.id===t.id&&V3.drag.moved)){const [x,z]=v3PosTok(t,L);u.alvo=[x,z]}});
 Object.keys(V3.toks).forEach(id=>{if(!vistos.has(id)){const g=V3.toks[id];V3.tokG.remove(g);v3Limpar(g);delete V3.toks[id]}})}
/* ---------- câmera ---------- */
function v3Enquadrar(ja){if(!V3.cam)return;if(vtt.modo==='jornada'){v3Ir({pol:V3.vert?1.02:1.16,az:0,dist:V3.vert?24:17,tz:V3.vert?-5:-5.5},ja);return}const arena=vtt.modo==='arena';const largura=arena?(V3.vert?7.5:24.5):(V3.vert?V3.mapH+2:V3.mapW+2);const prof=arena?(V3.vert?24:7):(V3.vert?V3.mapW:V3.mapH+1);
 const asp=V3.cam.aspect||1.6,vf=V3.cam.fov*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*asp);const d=Math.max(largura/2/Math.tan(hf/2),prof/2/Math.tan(vf/2)*1.25)*1.12;
 let pol=arena?1.0:.62,dd=arena?d*1.12:d,tz=arena?-3.2:0;let az=V3.vert&&!arena?Math.PI/2:0;if(V3.vert&&arena){pol=.72;dd=d*.98;tz=0;az=cenAtual()==='nada'?0:.5}v3Ir({pol,az,dist:Math.min(40,Math.max(9,dd)),tz},ja)}
function v3Ir(o,ja){const c=V3.cam,t=V3.ctl.target;const s=new THREE.Spherical().setFromVector3(c.position.clone().sub(t));const de={pol:s.phi,az:s.theta,dist:s.radius,tx:t.x,tz:t.z};const para={pol:o.pol??s.phi,az:o.az??s.theta,dist:o.dist??s.radius,tx:o.tx??0,tz:o.tz??0};
 if(ja||matchMedia('(prefers-reduced-motion: reduce)').matches){V3.anim=null;v3Aplica(para);return}V3.anim={de,para,t:0}}
function v3Aplica(p){const t=V3.ctl.target;t.set(p.tx,0,p.tz);const v=new THREE.Vector3().setFromSpherical(new THREE.Spherical(p.dist,p.pol,p.az));V3.cam.position.copy(t).add(v);V3.cam.lookAt(t)}
function v3Camera(k){const s=new THREE.Spherical().setFromVector3(V3.cam.position.clone().sub(V3.ctl.target));
 if(k==='esq')v3Ir({az:s.theta-Math.PI/4,tx:V3.ctl.target.x,tz:V3.ctl.target.z});else if(k==='dir')v3Ir({az:s.theta+Math.PI/4,tx:V3.ctl.target.x,tz:V3.ctl.target.z});
 else if(k==='cima')v3Ir({pol:.06,az:V3.vert&&vtt.modo!=='arena'?Math.PI/2:0,dist:s.radius*1.05});else if(k==='baixo')v3Ir({pol:1.33,dist:s.radius*.8});else v3Enquadrar()}
/* ---------- quadro ---------- */
function v3Quadro(ms){if(V3.ctl&&V3.fraco){const off=vtt.modo==='jornada';if(V3.ctl.enabled===off&&!V3.pint&&!V3.drag)V3.ctl.enabled=!off}const now=ms/1000;const dt=Math.min(.05,V3.t0?now-V3.t0:.016);V3.t0=now;
 if(!V3.host||!V3.host.isConnected||!V3.host.offsetParent||document.hidden)return;
 const preso=jogadorPreso();if(V3.preso&&!preso&&!V3.drag&&!V3.pint)V3.ctl.enabled=true;V3.preso=preso;if(preso){V3.ctl.enabled=false;if(V3.R.domElement.style.touchAction!=='pan-y')V3.R.domElement.style.touchAction='pan-y'}
 if(V3.cine)cineQuadro(dt);else if(preso&&camMestre)camSegueQuadro(dt);else if(preso)V3.ctl.update();else if(V3.anim){const a=V3.anim;a.t=Math.min(1,a.t+dt/.55);const e=a.t<.5?4*a.t**3:1-(-2*a.t+2)**3/2;const L=(k)=>a.de[k]+(a.para[k]-a.de[k])*e;v3Aplica({pol:L('pol'),az:L('az'),dist:L('dist'),tx:L('tx'),tz:L('tz')});if(a.t>=1)V3.anim=null}
 else V3.ctl.update();
 if(papel==='mestre'&&!V3.cine)camEnviar();
 const cam=V3.cam;
 Object.values(V3.toks).forEach(g=>{const u=g.userData;if(u.alvo){g.position.x+=(u.alvo[0]-g.position.x)*Math.min(1,dt*9);g.position.z+=(u.alvo[1]-g.position.z)*Math.min(1,dt*9)}
  const lift=V3.drag&&V3.drag.id===u.id&&V3.drag.moved?.9:0;const jor=vtt.modo==='jornada';const bob=jor&&V3.jv>.05&&!u.ko?Math.abs(Math.sin(now*7.5+u.id.length*1.7))*.2*Math.min(1,V3.jv/2.4):0;g.position.y+=((jor?.03:.5+cid3dAlt(g.position.x,g.position.z))+lift+bob-g.position.y)*Math.min(1,dt*(jor?20:12));
  if(u.ko){u.st.rotation.set(-Math.PI/2,0,0);u.st.position.y=.2}else{u.st.position.y=.95+Math.sin(now*2+u.id.length)*.04;u.st.quaternion.copy(cam.quaternion)}
  if(u.ring.visible){const s=1+Math.sin(now*5)*.08;u.ring.scale.set(s,s,s)}if(u.beam.visible)u.beam.material.opacity=.12+Math.sin(now*3)*.05});
 V3.fx.concat(V3.cfx||[]).forEach(f=>{if(f.userData&&f.userData.tick){f.userData.tick(now,dt);return}if(f.isPoints){const a=f.geometry.attributes.position.array,s=f.userData.seed;for(let i=0;i<s.length;i++)f.userData.upd(a,s,i,dt,f.userData.area);f.geometry.attributes.position.needsUpdate=true}
  else if(f.isPointLight&&f.userData.flick)f.intensity=1.5+Math.sin(now*17)*.3+Math.sin(now*7.3)*.25;else if(f.userData&&f.userData.agua){f.userData.agua.offset.x=now*.03;f.userData.agua.offset.y=Math.sin(now*.5)*.05}});
 if(vtt.modo==='jornada'&&V3.jorG)v3JorQuadro(now,dt);
 V3.casas.forEach(g=>{if(g.userData.treme){g.position.y=Math.sin(now*23)*.015;g.rotation.z=Math.sin(now*11)*.006}});
 if(V3.dust){const a=V3.dust.geometry.attributes.position.array;for(let i=1;i<a.length;i+=3){a[i]+=dt*.12;if(a[i]>9.5)a[i]=.5}V3.dust.geometry.attributes.position.needsUpdate=true}
 if(V3.somKey&&AUDE&&(V3.somN=(V3.somN||0)+1)%3===0){const f=new THREE.Vector3();cam.getWorldDirection(f);const u=new THREE.Vector3(0,1,0).applyQuaternion(cam.quaternion);AUDE.cena.ouvinte([cam.position.x,cam.position.y,cam.position.z],[f.x,f.y,f.z],[u.x,u.y,u.z])}
 V3.R.render(V3.sc,cam)}
/* ---------- interação ---------- */
function v3Ponto(e){const r=V3.R.domElement.getBoundingClientRect();return new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)}
function v3TokEm(e){V3.ray.setFromCamera(v3Ponto(e),V3.cam);const objs=[];Object.values(V3.toks).forEach(g=>objs.push(g.userData.st,g.userData.base));const h=V3.ray.intersectObjects(objs,false)[0];return h&&h.object.userData.tok}
function v3Chao(e){V3.ray.setFromCamera(v3Ponto(e),V3.cam);const p=new THREE.Vector3();return V3.ray.ray.intersectPlane(V3.hitPlane,p)?p:null}
function v3Destino(p){if(vtt.modo==='jornada')return null;if(vtt.modo==='arena'){const L=v3Casas();let best=0,bd=1e9;L.forEach((c,i)=>{const d=V3.vert?Math.abs(p.z-c.z):Math.abs(p.x-c.x);if(d<bd){bd=d;best=i}});return {casa:best}}
 const x=(p.x/V3.mapW+.5)*100,y=(p.z/V3.mapH+.5)*100;if(x<0||x>100||y<0||y>100)return null;return {x:Math.round(x*10)/10,y:Math.round(y*10)/10}}
function v3PintaEm(e){const p=v3Chao(e);if(!p)return;const x=(p.x/V3.mapW+.5)*100,y=(p.z/V3.mapH+.5)*100;if(x<0||y<0||x>100||y>100)return;const i=celulaDe(x,y);const v=vttPincel==='esc'?'1':'0';let c=nevStr();if(c[i]===v)return;c=c.slice(0,i)+v+c.slice(i+1);vtt.nev={on:true,c};v3Nevoa()}
function v3Down(e){if(e.button>0)return;const id=v3TokEm(e);
 if(vttPincel&&souMestreVtt()&&vtt.modo!=='arena'&&!id){e.stopPropagation();e.preventDefault();V3.ctl.enabled=false;V3.pint=true;V3.R.domElement.setPointerCapture(e.pointerId);v3PintaEm(e);return}
 if(id){const t=todosToks().find(x=>x.id===id);if(!t)return;e.stopPropagation();V3.ctl.enabled=false;V3.drag={id,t,x0:e.clientX,y0:e.clientY,moved:false};try{V3.R.domElement.setPointerCapture(e.pointerId)}catch(_){}return}
 V3.tap={x0:e.clientX,y0:e.clientY}}
function v3Move(e){if(V3.pint){v3PintaEm(e);return}const D=V3.drag;
 if(!D){const id=v3TokEm(e);V3.R.domElement.style.cursor=id?(podeMover(todosToks().find(x=>x.id===id)||{})?'grab':'pointer'):'';return}
 if(!podeMover(D.t))return;if(!D.moved&&Math.hypot(e.clientX-D.x0,e.clientY-D.y0)<7)return;D.moved=true;V3.R.domElement.style.cursor='grabbing';
 const p=v3Chao(e);const g=V3.toks[D.id];if(p&&g)g.userData.alvo=[p.x,p.z];
 if(vtt.modo==='arena'&&p){const dst=v3Destino(p);V3.casas.forEach(c=>{if(c.userData.i===dst.casa)c.userData.glow.material.opacity=.8})}}
function v3Up(e){if(V3.pint){V3.pint=false;V3.ctl.enabled=true;vttUpd=Date.now();vttSalvar();return}
 const D=V3.drag;V3.drag=null;V3.ctl.enabled=true;V3.R.domElement.style.cursor='';
 if(D){if(D.moved&&podeMover(D.t)){const p=v3Chao(e);const dst=p&&v3Destino(p);if(dst)setTok(D.t,dst)}vttSel=D.id;render();return}
 const T=V3.tap;V3.tap=null;if(!T||Math.hypot(e.clientX-T.x0,e.clientY-T.y0)>6)return;
 const s=vttSel&&todosToks().find(x=>x.id===vttSel);if(s&&podeMover(s)){const p=v3Chao(e);const dst=p&&v3Destino(p);if(dst){setTok(s,dst);render()}}}

/* ---------- CENÁRIOS 3D em volta do tabuleiro ---------- */
const CENS={ruinas:['Ruínas','Muros quebrados, pilares caídos e prédios mortos'],floresta:['Floresta','Pinheiros, mato fechado, vagalumes e fogueira'],ferro:['Ferro-velho','Carros queimados, pneus, sucata e guindaste'],beco:['Beco pichado','Muros grafitados, caçambas, lixo e neon'],fabrica:['Fábrica','Tanques, canos, engrenagens e chaminés'],posto:['Posto na estrada','Bombas de gasolina, estrada e carcaças'],viaduto:['Debaixo do viaduto','Pilares pichados, barracos e fogo'],porto:['Porto da Baía','Cais, contêineres, guindaste e navio afundado'],mercado:['Mercado de rua','Barracas, toldos, varais de luz e prédios'],igreja:['Igreja em ruínas','Nave sem teto, bancos, velas e vitrais'],torre:['Torre de rádio','Antena gigante, cerca, cabine e gerador'],nada:['Sem cenário','Só a arena no escuro']};
const CENATM={porto:{fog:'#060b12',d:.02,c1:'#29d8ff',c2:'#ff7a2a',chao:'concreto'},mercado:{fog:'#0e0810',d:.022,c1:'#ffb020',c2:'#ff3d8b',chao:'asfalto'},igreja:{fog:'#0a0810',d:.024,c1:'#ff9a40',c2:'#7a5cff',chao:'concreto'},torre:{fog:'#0a060a',d:.018,c1:'#ff3030',c2:'#3dff7a',chao:'terra'},ruinas:{fog:'#0b0612',d:.024,c1:'#b026ff',c2:'#3dff7a',chao:'concreto'},floresta:{fog:'#06120a',d:.03,c1:'#3dff7a',c2:'#b026ff',chao:'terra'},ferro:{fog:'#120a08',d:.022,c1:'#ff7a2a',c2:'#b026ff',chao:'terra'},beco:{fog:'#0a0614',d:.024,c1:'#ff3d8b',c2:'#29d8ff',chao:'asfalto'},fabrica:{fog:'#070b0c',d:.022,c1:'#ffb020',c2:'#3dff7a',chao:'chapa'},posto:{fog:'#0b0710',d:.02,c1:'#3dff7a',c2:'#ff3d8b',chao:'estrada'},viaduto:{fog:'#0a080c',d:.023,c1:'#ff8a2a',c2:'#b026ff',chao:'concreto'},nada:{fog:'#0a0412',d:.028,c1:'#b026ff',c2:'#3dff7a',chao:'concreto'}};
const cenAtual=()=>CENS[vtt.cen]?vtt.cen:'ruinas';
/* texturas */
function cTx(c,rx=1,ry=1){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rx!==1||ry!==1){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry)}return t}
function cRuido(x,w,h,R,n,a1=.06,a2=.3){for(let i=0;i<n;i++){x.fillStyle=R()<.5?`rgba(255,255,255,${R()*a1})`:`rgba(0,0,0,${R()*a2})`;x.fillRect(R()*w,R()*h,1+R()*3,1+R()*3)}}
function cManchas(x,w,h,R,n,cores,rmax=40){for(let i=0;i<n;i++){const cx=R()*w,cy=R()*h,r=4+R()*rmax;const g=x.createRadialGradient(cx,cy,0,cx,cy,r);const c=cores[Math.floor(R()*cores.length)];g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2)}}
function txChao(tipo){const [c,x]=v3Canvas(512,512);const R=v3Rng('chao'+tipo);
 const base={concreto:'#120c18',terra:'#1a120d',asfalto:'#0e0d12',chapa:'#121618',estrada:'#0f0e12'}[tipo]||'#0e0816';x.fillStyle=base;x.fillRect(0,0,512,512);cRuido(x,512,512,R,5000);
 if(tipo==='terra'){cManchas(x,512,512,R,26,['rgba(0,0,0,.55)','rgba(70,45,25,.35)','rgba(20,10,5,.5)'],60)}
 if(tipo==='asfalto'||tipo==='estrada'){cManchas(x,512,512,R,14,['rgba(0,0,0,.6)','rgba(40,30,60,.35)'],70);x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=2;for(let i=0;i<9;i++){x.beginPath();let px=R()*512,py=R()*512;x.moveTo(px,py);for(let k=0;k<8;k++){px+=(R()-.5)*60;py+=(R()-.5)*60;x.lineTo(px,py)}x.stroke()}}
 if(tipo==='chapa'){x.strokeStyle='rgba(0,0,0,.7)';x.lineWidth=4;for(let i=0;i<=512;i+=128){x.beginPath();x.moveTo(i,0);x.lineTo(i,512);x.moveTo(0,i);x.lineTo(512,i);x.stroke()}x.fillStyle='rgba(255,255,255,.08)';for(let i=0;i<512;i+=128)for(let j=0;j<512;j+=128)[[10,10],[118,10],[10,118],[118,118]].forEach(([a,b])=>{x.beginPath();x.arc(i+a,j+b,3,0,7);x.fill()});x.strokeStyle='rgba(255,255,255,.04)';for(let k=0;k<300;k++){const a=R()*512,b=R()*512;x.beginPath();x.moveTo(a,b);x.lineTo(a+8,b+8);x.stroke()}cManchas(x,512,512,R,10,['rgba(90,50,20,.3)','rgba(0,0,0,.5)'],50)}
 if(tipo==='concreto'){x.strokeStyle='rgba(176,38,255,.07)';x.lineWidth=2;for(let i=0;i<=512;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i,512);x.moveTo(0,i);x.lineTo(512,i);x.stroke()}cManchas(x,512,512,R,10,['rgba(0,0,0,.5)'],60)}
 return cTx(c,14,14)}
function txFerrugem(seed,base='#3a2418',queimado){const [c,x]=v3Canvas(256,256);const R=v3Rng(seed);x.fillStyle=base;x.fillRect(0,0,256,256);cRuido(x,256,256,R,2500,.05,.35);
 cManchas(x,256,256,R,queimado?30:16,queimado?['rgba(0,0,0,.75)','rgba(120,50,15,.55)','rgba(30,15,10,.6)']:['rgba(140,60,20,.5)','rgba(0,0,0,.4)'],queimado?50:30);
 x.strokeStyle='rgba(0,0,0,.35)';for(let i=0;i<40;i++){const a=R()*256;x.beginPath();x.moveTo(a,R()*256);x.lineTo(a+(R()-.5)*6,256);x.stroke()}return cTx(c)}
function txListra(a='#ffc21f',b='#141414',n=8){const [c,x]=v3Canvas(256,256);x.fillStyle=b;x.fillRect(0,0,256,256);x.fillStyle=a;const s=256/n;for(let i=-n;i<n*2;i+=2){x.beginPath();x.moveTo(i*s,0);x.lineTo(i*s+s,0);x.lineTo(i*s+s-256,256);x.lineTo(i*s-256,256);x.fill()}const R=v3Rng(a+b);cRuido(x,256,256,R,1500,.05,.4);return cTx(c)}
const PICHO=['TENEBRA','NO FUTURE','SOBREVIVA','PUNK','BAÍA','VERDE VIVE','ELES TE VEEM','RATOS','KANE = LIXO','NÃO OLHE','FIM','RESISTE','MOTOR','666 KM','A GANGUE','SEM VOLTA'];
const PCOR=['#ff3d8b','#3dff7a','#29d8ff','#ffd23f','#b026ff','#ff7a1f','#f3edff'];
function pichar(x,w,h,R,n=3){for(let i=0;i<n;i++){const tipo=R();const cx=w*(.12+R()*.76),cy=h*(.25+R()*.55);const cor=PCOR[Math.floor(R()*PCOR.length)],cor2=PCOR[Math.floor(R()*PCOR.length)];x.save();x.translate(cx,cy);x.rotate((R()-.5)*.25);
  if(tipo<.45){const txt=PICHO[Math.floor(R()*PICHO.length)];const fs=Math.min(h*.32,w*1.5/Math.max(4,txt.length));x.font=`${fs}px "Permanent Marker", cursive`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
   x.lineWidth=fs*.28;x.strokeStyle='#0a0a0a';x.strokeText(txt,0,0);x.lineWidth=fs*.14;x.strokeStyle=cor2;x.strokeText(txt,0,0);x.fillStyle=cor;x.fillText(txt,0,0);
   x.fillStyle='rgba(255,255,255,.35)';x.fillText(txt,-fs*.04,-fs*.06);x.fillStyle=cor;x.fillText(txt,0,0);
   x.strokeStyle=cor;x.lineWidth=Math.max(2,fs*.05);const tw=x.measureText(txt).width;for(let k=0;k<6;k++){const dx=(R()-.5)*tw;x.beginPath();x.moveTo(dx,fs*.3);x.lineTo(dx,fs*.3+R()*fs*.9);x.stroke()}}
  else if(tipo<.62){const r=h*(.14+R()*.08);x.strokeStyle=cor;x.lineWidth=r*.16;x.beginPath();x.arc(0,0,r,0,7);x.stroke();x.beginPath();x.moveTo(-r*.7,r*.75);x.lineTo(0,-r*1.05);x.lineTo(r*.7,r*.75);x.moveTo(-r*.55,r*.15);x.lineTo(r*.55,r*.15);x.stroke()}
  else if(tipo<.78){const r=h*(.13+R()*.06);x.fillStyle=cor;x.beginPath();x.arc(0,-r*.2,r,0,7);x.fill();x.fillRect(-r*.55,r*.4,r*1.1,r*.6);x.fillStyle='#0a0a0a';x.beginPath();x.arc(-r*.38,-r*.2,r*.26,0,7);x.arc(r*.38,-r*.2,r*.26,0,7);x.fill();x.beginPath();x.moveTo(0,r*.05);x.lineTo(-r*.12,r*.3);x.lineTo(r*.12,r*.3);x.fill();for(let k=-2;k<=2;k++)x.fillRect(k*r*.2-2,r*.55,4,r*.4)}
  else{const txt=PICHO[Math.floor(R()*PICHO.length)];const fs=h*(.09+R()*.06);x.font=`${fs}px "Permanent Marker", cursive`;x.fillStyle=cor;x.textAlign='center';x.fillText(txt,0,0);x.strokeStyle=cor;x.lineWidth=3;x.beginPath();x.moveTo(-x.measureText(txt).width/2,fs*.25);x.quadraticCurveTo(0,fs*.6,x.measureText(txt).width/2+10,fs*.1);x.stroke()}
  x.restore()}}
function txTijolo(seed,pich=3,w=512,h=384){const [c,x]=v3Canvas(w,h);const R=v3Rng(seed);x.fillStyle='#1c0f10';x.fillRect(0,0,w,h);const bw=48,bh=22;
 for(let j=0;j*bh<h;j++)for(let i=-1;i*bw<w;i++){const v=R();x.fillStyle=`rgb(${60+v*40|0},${26+v*18|0},${28+v*14|0})`;x.fillRect(i*bw+(j%2?bw/2:0)+2,j*bh+2,bw-4,bh-4)}
 cRuido(x,w,h,R,3000,.05,.35);cManchas(x,w,h,R,8,['rgba(0,0,0,.6)','rgba(20,40,20,.4)'],70);pichar(x,w,h,R,pich);
 const g=x.createLinearGradient(0,h*.7,0,h);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=g;x.fillRect(0,0,w,h);return cTx(c)}
function txConcretoPich(seed,pich=2,w=256,h=512){const [c,x]=v3Canvas(w,h);const R=v3Rng(seed);x.fillStyle='#2a2530';x.fillRect(0,0,w,h);cRuido(x,w,h,R,4000,.06,.3);
 x.strokeStyle='rgba(0,0,0,.3)';for(let i=0;i<30;i++){const a=R()*w;x.beginPath();x.moveTo(a,R()*h*.3);x.lineTo(a+(R()-.5)*8,h);x.stroke()}cManchas(x,w,h,R,8,['rgba(0,0,0,.45)'],60);if(pich)pichar(x,w,h,R,pich);return cTx(c)}
function txJanelas(seed,cor='#ffd9a0'){const [c,x]=v3Canvas(256,512);const R=v3Rng(seed);x.fillStyle='#07050a';x.fillRect(0,0,256,512);
 for(let j=0;j<24;j++)for(let i=0;i<8;i++){const v=R();x.fillStyle=v<.12?cor:v<.16?'#ff3d8b':v<.19?'#29d8ff':'#0d0a12';x.fillRect(i*32+7,j*21+5,18,12)}return cTx(c)}
function txPlaca(linhas,fundo='#0d0614',w=512,h=256){const [c,x]=v3Canvas(w,h);x.fillStyle=fundo;x.fillRect(0,0,w,h);x.textAlign='center';x.textBaseline='middle';
 linhas.forEach(([t,cor,fs,y,fonte])=>{x.font=fonte?`${fs}px "Permanent Marker", cursive`:`800 ${fs}px Archivo, sans-serif`;x.shadowColor=cor;x.shadowBlur=18;x.fillStyle=cor;x.fillText(t,w/2,y)});x.shadowBlur=0;
 const R=v3Rng(linhas.map(l=>l[0]).join());cRuido(x,w,h,R,600,.04,.25);return cTx(c)}
function txCerca(){const [c,x]=v3Canvas(256,256);x.clearRect(0,0,256,256);x.strokeStyle='rgba(170,170,180,.95)';x.lineWidth=3;for(let i=-256;i<512;i+=26){x.beginPath();x.moveTo(i,0);x.lineTo(i+256,256);x.moveTo(i,256);x.lineTo(i+256,0);x.stroke()}const t=cTx(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
/* peças */
function m3(c,o={}){return new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:.15},o))}
function bx(g,w,h,d,mat,x,y,z,ry=0,sh=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=sh;m.receiveShadow=true;g.add(m);return m}
function cy(g,rt,rb,h,mat,x,y,z,seg=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
function grp(g,x,z,ry=0,y=0){const n=new THREE.Group();n.position.set(x,y,z);n.rotation.y=ry;g.add(n);return n}
function cFogo(g,x,y,z,esc=1,luz=true){somPt(g,'fogo',x,y+.3,z);const f=v3Pts(Math.round(60*esc),'#ff8a2a',.5*esc,[.7*esc,1.6*esc,.7*esc],(a,s,i,dt,area)=>{a[i*3+1]+=dt*(1.3+s[i]*1.5);a[i*3]*=.985;a[i*3+2]*=.985;if(a[i*3+1]>area[1]){a[i*3+1]=0;a[i*3]=(s[i]-.5)*area[0];a[i*3+2]=(((s[i]*7)%1)-.5)*area[2]}},.95,true,V3.cfx);f.position.set(x,y,z);g.add(f);
 if(luz&&V3.cluz<6){V3.cluz++;const l=new THREE.PointLight('#ff6a1f',1.7*esc,9*esc,2);l.position.set(x,y+1,z);l.userData.flick=1;g.add(l);V3.cfx.push(l)}}
function cFumaca(g,x,y,z,esc=1,cor='#4a4450'){const f=v3Pts(40,cor,2.2*esc,[1*esc,7*esc,1*esc],(a,s,i,dt,area)=>{a[i*3+1]+=dt*(.6+s[i]*.5);a[i*3]+=dt*.35;if(a[i*3+1]>area[1]){a[i*3+1]=0;a[i*3]=(s[i]-.5)*area[0]}},.32,false,V3.cfx);f.position.set(x,y,z);g.add(f)}
function cNeon(g,txt,cor,x,y,z,ry=0,w=3,piscar){somPt(g,'neon',x,y,z);const [c,ctx]=v3Canvas(512,160);ctx.font='64px "Permanent Marker", cursive';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor=cor;ctx.shadowBlur=26;ctx.strokeStyle=cor;ctx.lineWidth=6;ctx.strokeText(txt,256,84);ctx.fillStyle='#fff';ctx.shadowBlur=12;ctx.fillText(txt,256,84);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*160/512),new THREE.MeshBasicMaterial({map:cTx(c),transparent:true,toneMapped:false,depthWrite:false}));m.position.set(x,y,z);m.rotation.y=ry;g.add(m);
 if(piscar){m.userData.tick=(t)=>{m.material.opacity=Math.sin(t*13)>.82||Math.sin(t*1.7)>.95?.25:1};V3.cfx.push(m)}
 if(V3.cluz<6){V3.cluz++;const l=new THREE.PointLight(cor,1.3,8,2);l.position.set(x+Math.sin(ry)*.8,y,z+Math.cos(ry)*.8);g.add(l)}return m}
function cCarro(g,x,z,ry,o={}){const T=THREE;const c=grp(g,x,z,ry);const R=v3Rng('car'+x+z);
 const sh=new T.Shape();[[-2.1,.35],[2.1,.35],[2.15,.85],[1.35,1.0],[.65,1.55],[-.95,1.55],[-1.55,1.05],[-2.15,.95]].forEach(([a,b],i)=>i?sh.lineTo(a,b):sh.moveTo(a,b));
 const geo=new T.ExtrudeGeometry(sh,{depth:1.6,bevelEnabled:true,bevelThickness:.08,bevelSize:.06,bevelSegments:2});geo.translate(0,0,-.8);
 const [cv,x2]=v3Canvas(512,256);const W=s=>(s+2.3)/4.6*512,H=s=>(1-s/1.8)*256;const qm=o.queimado;
 x2.fillStyle=qm?'#2a1c16':o.cor||'#5a2a6a';x2.fillRect(0,0,512,256);cRuido(x2,512,256,R,3000,.05,.3);
 if(qm){cManchas(x2,512,256,R,30,['rgba(0,0,0,.8)','rgba(130,55,15,.55)','rgba(15,8,5,.7)'],60);if(o.cor)cManchas(x2,512,256,R,5,[o.cor+'88'],30)}else cManchas(x2,512,256,R,10,['rgba(120,60,20,.45)','rgba(0,0,0,.35)'],30);
 x2.beginPath();[[-1.45,1.05],[-.9,1.47],[.6,1.47],[1.25,1.0]].forEach(([a,b],i)=>i?x2.lineTo(W(a),H(b)):x2.moveTo(W(a),H(b)));x2.closePath();
 if(qm){x2.fillStyle='#050404';x2.fill()}else{const gg=x2.createLinearGradient(0,H(1.5),0,H(1));gg.addColorStop(0,'#3a5a7a');gg.addColorStop(1,'#0d1622');x2.fillStyle=gg;x2.fill()}
 x2.strokeStyle=qm?'#140c08':'#222';x2.lineWidth=8;x2.beginPath();x2.moveTo(W(-.15),H(1.5));x2.lineTo(W(-.15),H(.4));x2.stroke();x2.lineWidth=3;x2.beginPath();x2.moveTo(W(-1.4),H(.55));x2.lineTo(W(1.9),H(.55));x2.stroke();
 x2.fillStyle='#050404';[-1.35,1.35].forEach(a=>{x2.beginPath();x2.arc(W(a),H(.3),.47/4.6*512,Math.PI,0);x2.fill()});
 const tex=cTx(cv);tex.repeat.set(1/4.6,1/1.8);tex.offset.set(.5,0);
 const corpo=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,roughness:qm?.95:.5,metalness:qm?.2:.55}));corpo.castShadow=true;corpo.receiveShadow=true;c.add(corpo);
 const pneu=new T.CylinderGeometry(.4,.4,.3,18),pm=m3('#0b0b0b',{roughness:.9}),rm=m3('#3a3430',{metalness:.7,roughness:.5});
 [[-1.35,.82],[1.35,.82],[-1.35,-.82],[1.35,-.82]].forEach(([a,b],i)=>{if(qm&&R()<.35)return;const w=new T.Mesh(qm?new T.CylinderGeometry(.3,.3,.18,12):pneu,qm?rm:pm);w.rotation.x=Math.PI/2;w.position.set(a,qm?.3:.4,b);w.castShadow=true;c.add(w)});
 if(qm){corpo.position.y=-.08;c.rotation.z=(R()-.5)*.08;c.rotation.x=(R()-.5)*.06}
 if(o.tombado){c.rotation.x=Math.PI/2*(o.tombado);c.position.y=.95}
 if(o.fogo)cFogo(c,(R()-.5)*1.5,1.2,0,.9);if(o.fumaca){if(o.tombado)cFumaca(g,x,1.6,z,.8);else cFumaca(c,(R()-.5),1.5,0,.8)}return c}
function cPneus(g,x,z,n=4){const T=THREE;const geo=new T.TorusGeometry(.42,.18,10,20),m=m3('#0c0c0d',{roughness:.95});for(let i=0;i<n;i++){const t=new T.Mesh(geo,m);t.rotation.x=Math.PI/2;t.position.set(x+(Math.random()-.5)*.15,.18+i*.33,z+(Math.random()-.5)*.15);t.castShadow=true;g.add(t)}}
function cBarril(g,x,z,cor,fogo,tomb){const b=cy(g,.38,.38,1.1,cor==='rust'?new THREE.MeshStandardMaterial({map:txFerrugem('bar'+x+z),roughness:.8}):m3(cor,{metalness:.4,roughness:.5}),x,.55,z,18);if(tomb){b.rotation.z=Math.PI/2;b.position.y=.38;b.rotation.y=Math.random()*3}
 [.25,-.25].forEach(h=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.385,.03,6,22),m3('#111',{metalness:.6}));r.rotation.x=Math.PI/2;r.position.y=h;b.add(r)});if(fogo)cFogo(g,x,1.1,z,.8);return b}
function cSkyline(g,dist,larg,seed,cor){const R=v3Rng(seed);const txs=[txJanelas(seed+'a',cor),txJanelas(seed+'b',cor)];for(let x=-larg;x<larg;){const w=3+R()*5,h=7+R()*15;const t=txs[R()<.5?0:1].clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w/8,h/16);
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,4),new THREE.MeshStandardMaterial({color:'#100c16',map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.55,roughness:.9}));m.position.set(x+w/2,h/2,-dist-R()*6);g.add(m);
  if(R()<.3){const a=new THREE.Mesh(new THREE.SphereGeometry(.12,6,6),new THREE.MeshBasicMaterial({color:'#ff3d4f'}));a.position.set(x+w/2,h+.6,m.position.z);g.add(a);cy(g,.04,.04,1.2,m3('#222'),x+w/2,h+.6,m.position.z,4);a.userData.tick=t=>{a.visible=(t+x)%2<1};V3.cfx.push(a)}
  x+=w+.3+R()*1.5}}
function cEntulho(g,x,z,n,R,esc=1){const m=m3('#2a2430',{roughness:.95});for(let i=0;i<n;i++){const geo=R()<.5?new THREE.DodecahedronGeometry((.2+R()*.5)*esc,0):new THREE.BoxGeometry((.3+R()*.7)*esc,(.2+R()*.4)*esc,(.3+R()*.7)*esc);const p=new THREE.Mesh(geo,m);p.position.set(x+(R()-.5)*2*esc,.15*esc,z+(R()-.5)*2*esc);p.rotation.set(R()*3,R()*3,R()*3);p.castShadow=true;p.receiveShadow=true;g.add(p)}}
function cMuro(g,x,z,w,h,ry,tex,dano){const T=THREE;let geo;if(dano){const R=v3Rng('muro'+x+z);const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);let px=w/2;s.lineTo(px,h*(.5+R()*.5));while(px>-w/2){px-=.3+R()*.8;s.lineTo(Math.max(-w/2,px),h*(.35+R()*.65))}s.lineTo(-w/2,0);geo=new T.ExtrudeGeometry(s,{depth:.45,bevelEnabled:false});geo.translate(0,0,-.225);
  const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,(uv.getX(i)+w/2)/w,uv.getY(i)/h)}}else geo=new T.BoxGeometry(w,h,.45);
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,roughness:.9}));m.position.set(x,dano?0:h/2,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
function cPoste(g,x,z,cor='#ffcf8a',quebrado){const p=grp(g,x,z);cy(p,.08,.12,6,m3('#1a1a1e',{metalness:.6,roughness:.4}),0,3,0,8);bx(p,1.6,.1,.1,m3('#1a1a1e',{metalness:.6}),.75,5.95,0,0,false);
 const lamp=new THREE.Mesh(new THREE.BoxGeometry(.6,.12,.3),new THREE.MeshBasicMaterial({color:cor,toneMapped:false}));lamp.position.set(1.4,5.85,0);p.add(lamp);
 const cone=new THREE.Mesh(new THREE.ConeGeometry(2.2,5.8,24,1,true),new THREE.MeshBasicMaterial({color:cor,transparent:true,opacity:.06,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));cone.position.set(1.4,2.9,0);p.add(cone);
 if(V3.cluz<6){V3.cluz++;const l=new THREE.PointLight(cor,1.4,11,2);l.position.set(1.4,5.3,0);p.add(l);if(quebrado){l.userData.tick=t=>{const on=Math.sin(t*9)>-.6||Math.sin(t*2.3)>.4;l.intensity=on?1.4:.1;lamp.material.color.set(on?cor:'#333');cone.visible=on};V3.cfx.push(l)}}return p}
function cEngrenagem(g,r,dentes,x,y,z,ry,vel,cor){const T=THREE;const s=new T.Shape();const n=dentes*2;for(let i=0;i<=n*2;i++){const a=i/(n*2)*Math.PI*2;const rr=(Math.floor(i/2)%2)?r:r*.82;const px=Math.cos(a)*rr,py=Math.sin(a)*rr;i?s.lineTo(px,py):s.moveTo(px,py)}
 const h=new T.Path();h.absarc(0,0,r*.25,0,Math.PI*2,true);s.holes.push(h);const geo=new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1});geo.translate(0,0,-.15);
 const m=new T.Mesh(geo,m3(cor||'#5a5048',{metalness:.75,roughness:.35}));m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;g.add(m);m.userData.tick=(t,dt)=>{m.rotation.z+=dt*vel};V3.cfx.push(m);return m}
function cTanque(g,x,z,r,h,cor){const T=THREE;const t=grp(g,x,z);const tex=txFerrugem('tq'+x,cor,false);tex.wrapS=T.RepeatWrapping;tex.repeat.set(3,1);cy(t,r,r,h,new T.MeshStandardMaterial({map:tex,roughness:.6,metalness:.5}),0,h/2,0,28);
 const d=new T.Mesh(new T.SphereGeometry(r,28,10,0,Math.PI*2,0,Math.PI/2),m3('#3a3a40',{metalness:.6,roughness:.4}));d.position.y=h;d.castShadow=true;t.add(d);
 for(let k=1;k<4;k++){const a=new T.Mesh(new T.TorusGeometry(r+.04,.06,6,36),m3('#1a1a1a',{metalness:.7}));a.rotation.x=Math.PI/2;a.position.y=h*k/4;t.add(a)}
 const lt=txListra();lt.wrapS=T.RepeatWrapping;lt.repeat.set(6,1);const faixa=new T.Mesh(new T.CylinderGeometry(r+.02,r+.02,.5,28,1,true),new T.MeshStandardMaterial({map:lt,roughness:.6}));faixa.position.y=.9;t.add(faixa);
 for(let k=0;k<h/0.45;k++)bx(t,.5,.05,.05,m3('#222',{metalness:.7}),0,k*.45+.3,r+.12,0,false);cy(t,.03,.03,h,m3('#222'),-.25,h/2,r+.12,4);cy(t,.03,.03,h,m3('#222'),.25,h/2,r+.12,4);return t}
function cCano(g,x1,y1,z1,x2,y2,z2,r=.22,cor='#4a5a5a'){const a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2);const len=a.distanceTo(b);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,14),m3(cor,{metalness:.7,roughness:.35}));m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());m.castShadow=true;g.add(m);
 [a,b].forEach(p=>{const f=new THREE.Mesh(new THREE.CylinderGeometry(r*1.35,r*1.35,.12,14),m3('#2a2a2a',{metalness:.7}));f.position.copy(p);f.quaternion.copy(m.quaternion);g.add(f)});return m}
function cChamine(g,x,z,h){const T=THREE;const [c,ctx]=v3Canvas(64,256);for(let i=0;i<8;i++){ctx.fillStyle=i%2?'#d8d0d0':'#a81c22';ctx.fillRect(0,i*32,64,32)}const R=v3Rng('ch'+x);cRuido(ctx,64,256,R,800,.04,.4);cManchas(ctx,64,256,R,10,['rgba(0,0,0,.55)'],20);
 const t=cTx(c);cy(g,.7,1.1,h,new T.MeshStandardMaterial({map:t,roughness:.8}),x,h/2,z,20);cFumaca(g,x,h,z,1.4,'#3e3a44');
 const l=new T.Mesh(new T.SphereGeometry(.16,8,8),new T.MeshBasicMaterial({color:'#ff2030',toneMapped:false}));l.position.set(x+.75,h-.3,z);g.add(l);l.userData.tick=t2=>{l.visible=(t2*.8+x)%1.4<.7};V3.cfx.push(l)}
function cCacamba(g,x,z,ry,cor){const p=grp(g,x,z,ry);const m=new THREE.MeshStandardMaterial({map:txFerrugem('cac'+x,cor),roughness:.7,metalness:.4});bx(p,2.2,1.2,1.2,m,0,.7,0);const tampa=bx(p,2.25,.08,1.25,m3('#111',{roughness:.6}),0,1.36,-.05);tampa.rotation.x=-.5;tampa.position.z=-.3;tampa.position.y=1.55;
 [[-.9,.5],[.9,.5],[-.9,-.5],[.9,-.5]].forEach(([a,b])=>cy(p,.09,.09,.18,m3('#111'),a,.09,b,8));const [cc,cx2]=v3Canvas(256,128);pichar(cx2,256,128,v3Rng('cc'+x),1);const pm=new THREE.Mesh(new THREE.PlaneGeometry(2,1),new THREE.MeshBasicMaterial({map:cTx(cc),transparent:true}));pm.position.set(0,.75,.61);p.add(pm);return p}
function cSacos(g,x,z,n,R){const m=m3('#09090b',{roughness:.25,metalness:.1});for(let i=0;i<n;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.35+R()*.2,10,8),m);s.scale.set(1,.7,1);s.position.set(x+(R()-.5)*1.6,.25,z+(R()-.5)*1.2);s.rotation.y=R()*3;s.castShadow=true;g.add(s)}}
function cCone(g,x,z){const c=cy(g,0,.22,.7,m3('#ff6a1f',{roughness:.6}),x,.4,z,14);const b=new THREE.Mesh(new THREE.CylinderGeometry(.1,.13,.12,14),m3('#f0f0f0'));b.position.y=.05;c.add(b);bx(g,.5,.05,.5,m3('#ff6a1f'),x,.025,z,0,false)}
function cBarreira(g,x,z,ry,len=2){const T=THREE;const s=new T.Shape();s.moveTo(-.4,0);s.lineTo(.4,0);s.lineTo(.22,.3);s.lineTo(.12,.85);s.lineTo(-.12,.85);s.lineTo(-.22,.3);s.lineTo(-.4,0);const geo=new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false});geo.translate(0,0,-len/2);
 const t=txListra('#e8e0d8','#a81c22',6);const m=new T.Mesh(geo,[m3('#6a6470',{roughness:.9}),new T.MeshStandardMaterial({map:t,roughness:.8})]);m.position.set(x,0,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;g.add(m)}
function cBarraco(g,x,z,ry,R){const p=grp(g,x,z,ry);const w=2.2+R()*1.2,d=2+R(),h=1.8+R()*.5;const cor=['#4a2a1a','#2a3a4a','#3a3a2a','#4a1a2a'][Math.floor(R()*4)];
 bx(p,w,h,d,new THREE.MeshStandardMaterial({map:txFerrugem('bar'+x+z,cor),roughness:.9}),0,h/2,0);const tl=bx(p,w+.5,.08,d+.5,new THREE.MeshStandardMaterial({map:txFerrugem('tl'+x,'#4a4a50'),metalness:.5,roughness:.6}),0,h+.15,0);tl.rotation.z=.12;
 const porta=new THREE.Mesh(new THREE.PlaneGeometry(.7,1.3),new THREE.MeshBasicMaterial({color:'#060406'}));porta.position.set(-w*.2,.65,d/2+.01);p.add(porta);
 const jan=new THREE.Mesh(new THREE.PlaneGeometry(.5,.4),new THREE.MeshBasicMaterial({color:R()<.6?'#ffb35a':'#1a1420',toneMapped:false}));jan.position.set(w*.25,1.1,d/2+.01);p.add(jan);return p}
function cLona(g,x,z,ry,cor){const T=THREE;const geo=new T.ConeGeometry(1.4,1.6,4,1,true);const m=new T.Mesh(geo,m3(cor,{roughness:.8,side:T.DoubleSide}));m.position.set(x,.8,z);m.rotation.y=ry+Math.PI/4;m.castShadow=true;g.add(m)}
function cVaral(g,x1,z1,x2,z2,y){const n=24,pos=new Float32Array(n*3),col=new Float32Array(n*3);const cores=['#ff3d8b','#3dff7a','#ffd23f','#29d8ff','#b026ff'].map(c=>new THREE.Color(c));
 for(let i=0;i<n;i++){const t=i/(n-1);pos[i*3]=x1+(x2-x1)*t;pos[i*3+1]=y-Math.sin(t*Math.PI)*1.1;pos[i*3+2]=z1+(z2-z1)*t;const c=cores[i%cores.length];col.set([c.r,c.g,c.b],i*3)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
 const p=new THREE.Points(geo,new THREE.PointsMaterial({size:.35,map:v3Soft(),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));g.add(p);
 const fio=new THREE.Line(geo,new THREE.LineBasicMaterial({color:'#222'}));g.add(fio)}
/* cenários */
/* ---------- cenários: acabamento (céu, chão, mato, névoa, partículas e objetos de frente) ---------- */
const CENCEU={porto:['#02060c','#0c2236','#29d8ff',1],mercado:['#06030a','#2a1430','#ffb050',0],igreja:['#04030a','#1c1430','#c9a0ff',1],torre:['#050308','#2a0e18','#ff4a4a',1],ruinas:['#07030e','#2a0f3d','#ff5ab0',1],floresta:['#020806','#0c2a26','#7affc8',1],ferro:['#080403','#3a170a','#ff8a3a',0],beco:['#06020c','#2a0a30','#ff3d8b',0],fabrica:['#030607','#13282a','#ffc85a',0],posto:['#05020c','#2c1244','#ff7a4a',1],viaduto:['#050308','#261a2c','#ffaa5a',1]};
function somPt(g,t,x,y,z){const o=new THREE.Object3D();o.position.set(x,y,z);o.userData.somT=t;g.add(o);return o}
const CEUX={ruinas:{neb:['#b026ff','#ff5ab0'],lua:1,nuv:.45,via:1},floresta:{neb:['#3dffb0','#2a8aff'],lua:2,nuv:.2,via:1,aur:'#3dff9a'},ferro:{neb:['#ff8a3a','#ff3d3d'],lua:0,nuv:.85},beco:{neb:['#ff3d8b','#8a3dff'],lua:0,nuv:.8,raio:1},fabrica:{neb:['#ffc85a','#3dff7a'],lua:2,nuv:.7},posto:{neb:['#ff7a4a','#b04aff'],lua:1,nuv:.35,via:1,poente:1},viaduto:{neb:['#ffaa5a','#ff5a8a'],lua:2,nuv:.6,via:1},porto:{neb:['#29d8ff','#6a5aff'],lua:2,nuv:.4,via:1},mercado:{neb:['#ffb050','#ff3d8b'],lua:0,nuv:.55,via:1},igreja:{neb:['#c9a0ff','#5a7aff'],lua:1,nuv:.3,via:1,aur:'#b07aff'},torre:{neb:['#ff4a4a','#8a2aff'],lua:0,nuv:.9,raio:1}};
function ceuMix(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function ceuRgba(h,a){const p=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return `rgba(${p[0]},${p[1]},${p[2]},${a})`}
function ceuBola(x,cx,cy,r,cor,a,sy=1){const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,ceuRgba(cor,a));g.addColorStop(1,ceuRgba(cor,0));x.save();x.translate(cx,cy);x.scale(1,sy);x.translate(-cx,-cy);x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.restore()}
function cCeu(g,k){const A=CENCEU[k];if(!A)return;const X=CEUX[k]||{neb:[A[2],'#7a5cff'],lua:A[3],nuv:.4};const W=V3.fraco?1024:2048,H=W/2,S=W/1024;const [c,x]=v3Canvas(W,H);const R=v3Rng('ceu'+k);const fog='#'+V3.sc.fog.color.getHexString();
 const meio=ceuMix(A[1],X.neb[0],.18),hor=ceuMix(A[1],A[2],X.poente?.7:.45);
 const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,ceuMix(A[0],A[1],.3));gr.addColorStop(.22,ceuMix(A[1],X.neb[1],.12));gr.addColorStop(.4,ceuMix(meio,X.neb[0],.1));gr.addColorStop(.485,hor);gr.addColorStop(.5,ceuMix(fog,A[2],.15));gr.addColorStop(.56,fog);gr.addColorStop(1,fog);x.fillStyle=gr;x.fillRect(0,0,W,H);
 if(X.poente){const pg=x.createLinearGradient(0,170*S,0,256*S);pg.addColorStop(0,'rgba(0,0,0,0)');pg.addColorStop(.6,ceuRgba('#ff9a5a',.35));pg.addColorStop(1,ceuRgba('#ffd08a',.55));x.fillStyle=pg;x.fillRect(0,170*S,W,86*S)}
 x.globalCompositeOperation='lighter';
 // via láctea / nebulosa: faixa diagonal de nuvens coloridas
 if(X.via){for(let i=0;i<260;i++){const t=R();const cx=(80+t*900)*S,cy=(220-Math.sin(t*Math.PI)*105+Math.sin(t*9)*12)*S+(R()-.5)*55*S;ceuBola(x,cx,cy,(25+R()*70)*S,R()<.5?X.neb[0]:X.neb[1],.025+R()*.035,.55)}
  for(let i=0;i<900;i++){const t=R();const cx=(80+t*900)*S+(R()-.5)*50*S,cy=(220-Math.sin(t*Math.PI)*105+Math.sin(t*9)*12)*S+(R()-.5)*50*S;x.fillStyle=`rgba(255,255,255,${.2+R()*.5})`;x.fillRect(cx,cy,S*.8,S*.8)}}
 for(let i=0;i<7;i++)ceuBola(x,(250+R()*520)*S,(110+R()*120)*S,(90+R()*160)*S,X.neb[i%2],.07+R()*.06,.5);
 // aurora
 if(X.aur){for(let k2=0;k2<3;k2++){const y0=(120+k2*20)*S,fase=R()*9;for(let px=0;px<W;px+=2){const u=px/W;const amp=Math.sin(u*14+fase)*18*S+Math.sin(u*37+fase*2)*7*S;const top=y0+amp,alt=(50+Math.sin(u*23+fase)*30)*S;const al=.06*(.5+.5*Math.sin(u*9+fase))*(1-Math.abs(u-.6)*1.2);if(al<=0)continue;const ag=x.createLinearGradient(0,top,0,top+alt);ag.addColorStop(0,ceuRgba(X.aur,0));ag.addColorStop(.7,ceuRgba(X.aur,al));ag.addColorStop(1,ceuRgba(X.aur,0));x.fillStyle=ag;x.fillRect(px,top,2,alt)}}}
 // estrelas
 const tons=['#ffffff','#cfe0ff','#ffe8c8','#ffd0e8'];for(let i=0;i<2600*(V3.fraco?.5:1);i++){const y=Math.pow(R(),1.3)*235*S;const a=(.25+R()*.75)*(1-y/(250*S));x.fillStyle=ceuRgba(tons[i%4],a.toFixed(2));const s=(R()<.05?2:R()<.3?1.3:.8)*S;x.fillRect(R()*W,y,s,s)}
 for(let i=0;i<55;i++){const sx=R()*W,sy=(40+R()*190)*S,r=(3+R()*5)*S;ceuBola(x,sx,sy,r*2.5,tons[i%4],.35);x.strokeStyle=ceuRgba('#ffffff',.5);x.lineWidth=.6*S;x.beginPath();x.moveTo(sx-r*1.6,sy);x.lineTo(sx+r*1.6,sy);x.moveTo(sx,sy-r*1.6);x.lineTo(sx,sy+r*1.6);x.stroke();x.fillStyle='#fff';x.fillRect(sx-S,sy-S,2*S,2*S)}
 // brilho do horizonte e cúpulas de luz das cidades
 const hz=x.createLinearGradient(0,165*S,0,262*S);hz.addColorStop(0,ceuRgba(A[2],0));hz.addColorStop(.75,ceuRgba(A[2],.38));hz.addColorStop(1,ceuRgba(A[2],0));x.fillStyle=hz;x.fillRect(0,165*S,W,97*S);
 for(let i=0;i<6;i++)ceuBola(x,R()*W,256*S,(60+R()*120)*S,i%2?A[2]:X.neb[1],.18+R()*.12,.45);
 x.globalCompositeOperation='source-over';
 // lua
 if(X.lua){const mx=575*S,my=(X.poente?212:196)*S,mr=(X.lua===1?15:13)*S;x.globalCompositeOperation='lighter';ceuBola(x,mx,my,mr*11,'#ffe8d8',X.lua===2?.07:.1);ceuBola(x,mx-(X.lua===2?mr*.5:0),my,mr*3.2,'#fff4e8',X.lua===2?.07:.25);x.globalCompositeOperation='source-over';
  const [lc,lx]=v3Canvas(Math.ceil(mr*2+4),Math.ceil(mr*2+4));const o=mr+2;const lg=lx.createRadialGradient(o-mr*.3,o-mr*.3,mr*.1,o,o,mr);lg.addColorStop(0,'#fffdf6');lg.addColorStop(1,'#e6dacb');lx.fillStyle=lg;lx.beginPath();lx.arc(o,o,mr,0,7);lx.fill();
  lx.fillStyle='rgba(150,135,150,.22)';for(let i=0;i<11;i++){const a=R()*7,d=R()*mr*.7;lx.beginPath();lx.arc(o+Math.cos(a)*d,o+Math.sin(a)*d,mr*(.06+R()*.12),0,7);lx.fill()}
  if(X.lua===2){lx.globalCompositeOperation='destination-out';lx.fillStyle='#000';lx.beginPath();lx.arc(o+mr*.42,o-mr*.28,mr*.92,0,7);lx.fill()}x.drawImage(lc,mx-o,my-o)}
 const t=cTx(c);const m=new THREE.Mesh(new THREE.SphereGeometry(150,32,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));m.renderOrder=-6;m.rotation.y=Math.PI/2;g.add(m);
 // camada de nuvens (gira devagar)
 if(X.nuv){const [c2,y]=v3Canvas(W,H);const N=Math.round((18+X.nuv*60)*(V3.fraco?.6:1));const escura=ceuMix(A[0],A[1],.35),luz=ceuMix(A[2],'#ffffff',.2);
  for(let i=0;i<N;i++){const cx=R()*W,cy=(110+Math.pow(R(),.7)*135)*S,w=(70+R()*170)*S,h=w*(.16+R()*.1);
   for(let j=0;j<9;j++){const bx2=cx+(R()-.5)*w,by=cy+(R()-.5)*h*.6,r=(.25+R()*.3)*w;ceuBola(y,bx2,by,r,escura,.16+X.nuv*.2,.42)}
   y.globalCompositeOperation='lighter';for(let j=0;j<5;j++)ceuBola(y,cx+(R()-.5)*w*.9,cy+h*.25,(.2+R()*.25)*w,luz,.09+X.nuv*.08,.3);if(X.lua)ceuBola(y,cx+(R()-.5)*w*.6,cy-h*.3,w*.25,'#e8e0ff',.05,.3);y.globalCompositeOperation='source-over'}
  const t2=cTx(c2);const nm=new THREE.Mesh(new THREE.SphereGeometry(140,32,16),new THREE.MeshBasicMaterial({map:t2,side:THREE.BackSide,fog:false,depthWrite:false,transparent:true,toneMapped:false}));nm.renderOrder=-5;nm.rotation.y=Math.PI/2;g.add(nm);
  nm.userData.tick=(tt,dt)=>{nm.rotation.y+=dt*.004};V3.cfx.push(nm)}
 // estrelas cadentes
 if(!X.raio){const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);const ln=new THREE.Line(geo,new THREE.LineBasicMaterial({color:'#ffffff',transparent:true,opacity:0,fog:false,toneMapped:false}));ln.renderOrder=-4;ln.frustumCulled=false;g.add(ln);let prox=4+Math.random()*6,ini=-1,a0,d0;
  ln.userData.tick=(tt)=>{if(ini<0&&tt>prox){ini=tt;const az=-Math.PI/2+(Math.random()-.5)*2.2,el=.35+Math.random()*.5;a0=new THREE.Vector3(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).multiplyScalar(120);d0=new THREE.Vector3((Math.random()-.5)*2,-.6-Math.random()*.4,(Math.random()-.5)).normalize()}
   if(ini<0)return;const p=(tt-ini)/.7;if(p>1){ini=-1;prox=tt+6+Math.random()*10;ln.material.opacity=0;return}const P=geo.attributes.position.array;const h=a0.clone().addScaledVector(d0,p*30),tl=h.clone().addScaledVector(d0,-6-p*4);P[0]=h.x;P[1]=h.y;P[2]=h.z;P[3]=tl.x;P[4]=tl.y;P[5]=tl.z;geo.attributes.position.needsUpdate=true;ln.material.opacity=Math.sin(p*Math.PI)*.9};V3.cfx.push(ln)}
 // relâmpagos (beco e torre)
 if(X.raio){let prox=3+Math.random()*5,fim=0;const base=V3.hemi.intensity;m.userData.tick=(tt)=>{if(!V3.cenG||!V3.cenG.visible)return;if(tt>prox&&!fim){fim=tt+.12+Math.random()*.2;prox=tt+5+Math.random()*9}if(fim&&tt<fim){const f=Math.random()<.5;m.material.color.setScalar(f?1.9:1.2);V3.hemi.intensity=base+(f?1.1:.4)}else if(fim){fim=0;m.material.color.setScalar(1);V3.hemi.intensity=base}};V3.cfx.push(m)}}
function txDecal(tipo,cor){const [c,x]=v3Canvas(128,128);const R=v3Rng('dc'+tipo+cor);x.clearRect(0,0,128,128);
 const blob=(cx,cy,r,col,n=7)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,rr=r*(.7+R()*.45);const px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.fill()};
 if(tipo==='poca'){x.filter='blur(3px)';blob(64,64,48,'#fff',11);x.filter='none'}
 if(tipo==='rach'){x.strokeStyle='rgba(0,0,0,.85)';x.lineCap='round';const ramo=(px,py,a,l,w)=>{if(l<6||w<.4)return;const nx=px+Math.cos(a)*l,ny=py+Math.sin(a)*l;x.lineWidth=w;x.beginPath();x.moveTo(px,py);x.lineTo(nx,ny);x.stroke();ramo(nx,ny,a+(R()-.5)*.9,l*.75,w*.75);if(R()<.5)ramo(nx,ny,a+(R()<.5?-1:1)*(.6+R()*.6),l*.55,w*.6)};for(let i=0;i<3;i++)ramo(64,64,R()*7,22,3)}
 if(tipo==='oleo'){const og=x.createRadialGradient(64,64,4,64,64,56);og.addColorStop(0,'rgba(0,0,0,.9)');og.addColorStop(.6,'rgba(10,6,14,.7)');og.addColorStop(.78,'rgba(120,60,200,.25)');og.addColorStop(.86,'rgba(40,200,160,.2)');og.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=og;x.fillRect(0,0,128,128)}
 if(tipo==='folhas'){for(let i=0;i<34;i++){x.save();x.translate(10+R()*108,10+R()*108);x.rotate(R()*7);x.fillStyle=['#6a3a14','#8a5a1a','#4a2a10','#7a2a10','#3a3a14'][Math.floor(R()*5)];x.beginPath();x.ellipse(0,0,5+R()*3,2.4,0,0,7);x.fill();x.restore()}}
 if(tipo==='papel'){for(let i=0;i<9;i++){x.save();x.translate(14+R()*100,14+R()*100);x.rotate(R()*7);x.fillStyle=['#c8c0b0','#a8a090','#d8c8a0','#8a8a9a'][Math.floor(R()*4)];x.fillRect(-7,-5,10+R()*6,8+R()*5);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(-5,-2,8,1);x.restore()}x.fillStyle='rgba(0,0,0,.4)';for(let i=0;i<6;i++){x.beginPath();x.arc(R()*128,R()*128,2+R()*4,0,7);x.fill()}}
 if(tipo==='mancha'){x.filter='blur(6px)';blob(64,64,42,'rgba(0,0,0,.6)',9);x.filter='none'}
 if(tipo==='musgo'){x.filter='blur(2px)';for(let i=0;i<10;i++)blob(20+R()*88,20+R()*88,8+R()*16,['rgba(40,90,30,.8)','rgba(30,70,25,.75)','rgba(70,100,30,.6)'][Math.floor(R()*3)]);x.filter='none'}
 if(tipo==='cinza'){const cg=x.createRadialGradient(64,64,6,64,64,60);cg.addColorStop(0,'rgba(0,0,0,.95)');cg.addColorStop(.55,'rgba(20,12,10,.7)');cg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=cg;x.fillRect(0,0,128,128);x.fillStyle='rgba(255,120,40,.5)';for(let i=0;i<8;i++){x.beginPath();x.arc(48+R()*32,48+R()*32,1+R()*1.5,0,7);x.fill()}}
 if(tipo==='pneu'){x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=9;x.setLineDash([3,2]);[46,82].forEach(o=>{x.beginPath();x.moveTo(o,-4);x.bezierCurveTo(o+20,40,o-20,88,o+6,132);x.stroke()});x.setLineDash([])}
 if(tipo==='listra'){x.save();x.beginPath();x.rect(0,40,128,48);x.clip();for(let i=-128;i<256;i+=28){x.fillStyle='rgba(230,180,30,.8)';x.beginPath();x.moveTo(i,40);x.lineTo(i+14,40);x.lineTo(i-34,88);x.lineTo(i-48,88);x.fill()}x.restore();x.globalCompositeOperation='destination-out';for(let i=0;i<300;i++){x.fillStyle=`rgba(0,0,0,${R()})`;x.fillRect(R()*128,R()*128,2+R()*5,2+R()*4)}x.globalCompositeOperation='source-over'}
 if(tipo==='tag'){x.font='44px "Permanent Marker", cursive';x.textAlign='center';x.textBaseline='middle';x.fillStyle=cor||'#ff3d8b';x.globalAlpha=.75;x.translate(64,64);x.rotate((R()-.5)*.6);x.fillText(['A','TNB','☠','FIM','XIS','666'][Math.floor(R()*6)],0,0);x.globalAlpha=1}
 if(tipo==='sangue'){x.filter='blur(1px)';blob(64,64,16,'rgba(90,10,20,.75)',8);for(let i=0;i<9;i++){x.beginPath();x.arc(64+(R()-.5)*80,64+(R()-.5)*80,1.5+R()*3.5,0,7);x.fill()}x.filter='none'}
 return cTx(c)}
function cDecais(g,lista,R,hw,hd,ext,fora=true){const geo=new THREE.PlaneGeometry(1,1);const mats={};const pega=(t,cor)=>{const k=t+(cor||'');if(!mats[k]){const tx=txDecal(t,cor);mats[k]=t==='poca'?new THREE.MeshStandardMaterial({color:'#07060d',alphaMap:tx,transparent:true,roughness:.12,metalness:.5,emissive:cor||V3.p1.color.getStyle(),emissiveIntensity:.02,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}):new THREE.MeshStandardMaterial({map:tx,transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2})}return mats[k]};
 lista.forEach(([t,n,smin,smax,cor])=>{for(let i=0;i<n;i++){let x,z,tent=0;do{x=(R()-.5)*(hw*2+ext[0]);z=-ext[1]+R()*(ext[1]+hd+ext[2]);tent++}while(fora&&Math.abs(x)<hw+.6&&Math.abs(z)<hd+.6&&tent<12);
  const m=new THREE.Mesh(geo,pega(t,cor));m.rotation.x=-Math.PI/2;m.rotation.z=R()*7;const s=smin+R()*(smax-smin);m.scale.set(s,s*(t==='pneu'?1.8:.7+R()*.6),1);m.position.set(x,.012+i*.0004,z);m.receiveShadow=true;m.renderOrder=1;g.add(m)}})}
function txGrama(cores){const [c,x]=v3Canvas(64,64);x.clearRect(0,0,64,64);x.lineCap='round';for(let i=0;i<16;i++){const bx0=6+Math.random()*52,h=24+Math.random()*38,cv=(Math.random()-.5)*18;x.strokeStyle=cores[i%cores.length];x.lineWidth=1.6+Math.random()*1.4;x.beginPath();x.moveTo(bx0,64);x.quadraticCurveTo(bx0+cv*.3,64-h*.6,bx0+cv,64-h);x.stroke()}const t=cTx(c);return t}
function cGrama(g,n,ponto,cores,alt=.7,larg=.8){if(V3.fraco)n=Math.round(n*.5);const tx=txGrama(cores);const mat=new THREE.MeshStandardMaterial({map:tx,alphaTest:.45,side:THREE.DoubleSide,roughness:.95,emissive:'#ffffff',emissiveMap:tx,emissiveIntensity:.12});
 const geo=new THREE.PlaneGeometry(larg,alt);geo.translate(0,alt/2,0);const im=[0,1].map(()=>new THREE.InstancedMesh(geo,mat,n));const d=new THREE.Object3D();
 for(let i=0;i<n;i++){const p=ponto(i);if(!p){d.scale.set(0,0,0)}else{d.position.set(p[0],0,p[1]);d.scale.setScalar(.6+Math.random()*.8)}const ry=Math.random()*3;d.rotation.set(0,ry,0);d.updateMatrix();im[0].setMatrixAt(i,d.matrix);d.rotation.set(0,ry+Math.PI/2,0);d.updateMatrix();im[1].setMatrixAt(i,d.matrix)}
 im.forEach(m=>{m.instanceMatrix.needsUpdate=true;m.receiveShadow=true;g.add(m)})}
function cNevoaBaixa(g,cor,n,W,D,R,op=.13,hw=0,hd=0){const m=new THREE.MeshBasicMaterial({map:v3Soft(),color:cor,transparent:true,opacity:op*.55,depthWrite:false});const geo=new THREE.PlaneGeometry(1,1);
 for(let i=0;i<n;i++){const p=new THREE.Mesh(geo,m);p.rotation.x=-Math.PI/2;p.scale.set(13+R()*12,7+R()*6,1);let x,z,t=0;do{x=(R()-.5)*W;z=(R()-.5)*D;t++}while(Math.abs(x)<hw+2&&Math.abs(z)<hd+2&&t<10);p.position.set(x,.2+R()*.5,z);const v=(R()<.5?-1:1)*(.15+R()*.25),z0=z;
  p.userData.tick=(tt,dt)=>{p.position.x+=v*dt;if(p.position.x>W/2)p.position.x=-W/2;if(p.position.x<-W/2)p.position.x=W/2;p.position.z=z0+Math.sin(tt*.2+i)*.6};V3.cfx.push(p);g.add(p)}}
function cBrilho(g,cor,x,y,z,s=2,op=.8){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:v3Soft(),color:cor,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.set(s,s,1);sp.position.set(x,y,z);g.add(sp);return sp}
function cRaio(g,cor,x,z,r=2.5,h=14,op=.05,inc=.25){const m=new THREE.Mesh(new THREE.CylinderGeometry(r*.35,r,h,20,1,true),new THREE.MeshBasicMaterial({color:cor,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));m.position.set(x,h/2,z);m.rotation.z=inc;g.add(m);return m}
function cChuva(g,n,W,H,D){somPt(g,'chuva',0,0,0);if(V3.fraco)n=Math.round(n*.55);const pos=new Float32Array(n*6),sp=new Float32Array(n);for(let i=0;i<n;i++){const x=(Math.random()-.5)*W,y=Math.random()*H,z=(Math.random()-.5)*D;pos.set([x,y,z,x+.05,y+.5,z],i*6);sp[i]=11+Math.random()*5}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const l=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:'#a8c4ff',transparent:true,opacity:.32,depthWrite:false}));l.frustumCulled=false;
 l.userData.tick=(t,dt)=>{const a=geo.attributes.position.array;for(let i=0;i<n;i++){const o=i*6;let y=a[o+1]-sp[i]*dt;if(y<0){y=H;const x=(Math.random()-.5)*W;a[o]=x;a[o+3]=x+.05}a[o+1]=y;a[o+4]=y+.5}geo.attributes.position.needsUpdate=true};V3.cfx.push(l);g.add(l);
 const sm=v3Pts(V3.fraco?30:60,'#cfe0ff',.12,[W*.7,.1,D*.7],(a,s,i,dt)=>{a[i*3+1]+=dt*1.6;if(a[i*3+1]>.25){a[i*3+1]=0;a[i*3]=(Math.random()-.5)*W*.7;a[i*3+2]=(Math.random()-.5)*D*.7}},.55,true,V3.cfx);g.add(sm)}
function cCinzas(g,cor,n,W,H,D,sz=.09,cai=.35,op=.7){if(V3.fraco)n=Math.round(n*.6);const p=v3Pts(n,cor,sz,[W,H,D],(a,s,i,dt,area)=>{a[i*3+1]-=dt*cai*(.5+s[i]);a[i*3]+=Math.sin(V3.t0*.7+s[i]*20)*dt*.5+dt*.15;a[i*3+2]+=Math.cos(V3.t0*.5+s[i]*13)*dt*.3;if(a[i*3+1]<0){a[i*3+1]=area[1];a[i*3]=(Math.random()-.5)*area[0]}},op,cai<0,V3.cfx);g.add(p);return p}
function cBrasas(g,x,z,n=40,cor='#ff9a3a',H=5){const p=v3Pts(V3.fraco?Math.round(n*.6):n,cor,.12,[1.4,H,1.4],(a,s,i,dt,area)=>{a[i*3+1]+=dt*(.7+s[i]*1.2);a[i*3]+=Math.sin(V3.t0*2+s[i]*30)*dt*.5+dt*.2;if(a[i*3+1]>area[1]){a[i*3+1]=0;a[i*3]=(s[i]-.5)*area[0];a[i*3+2]=(((s[i]*7)%1)-.5)*area[2]}},.95,true,V3.cfx);p.position.set(x,.3,z);g.add(p);return p}
function cFaiscas(g,x,y,z,cor='#9ad8ff'){somPt(g,'faisca',x,y,z);const n=V3.fraco?24:46;const pos=new Float32Array(n*3),vel=new Float32Array(n*3);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const p=new THREE.Points(geo,new THREE.PointsMaterial({size:.1,color:cor,map:v3Soft(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));p.position.set(x,y,z);p.frustumCulled=false;g.add(p);const gl=cBrilho(g,cor,x,y,z,2.6,0);
 let ini=-9,prox=0;p.userData.tick=(t,dt)=>{if(t>prox){ini=t;prox=t+1+Math.random()*2.2;for(let i=0;i<n;i++){pos[i*3]=pos[i*3+1]=pos[i*3+2]=0;vel[i*3]=(Math.random()-.5)*3;vel[i*3+1]=Math.random()*2.5;vel[i*3+2]=(Math.random()-.5)*3}}
  for(let i=0;i<n;i++){vel[i*3+1]-=dt*7;pos[i*3]+=vel[i*3]*dt;pos[i*3+1]=Math.max(-y+.05,pos[i*3+1]+vel[i*3+1]*dt);pos[i*3+2]+=vel[i*3+2]*dt}geo.attributes.position.needsUpdate=true;const e=t-ini;gl.material.opacity=e<.35?(Math.random()<.3?.2:.9):Math.max(0,.9-(e-.35)*3);p.material.opacity=Math.max(0,1-e*.9)};V3.cfx.push(p);return p}
function cPassaros(g,y,raio,n=5,cor='#05040a'){somPt(g,'corvo',raio*.6,y,-raio*.3);const G=new THREE.Group();G.position.y=y;g.add(G);const m=new THREE.MeshBasicMaterial({color:cor,side:THREE.DoubleSide});const asa=new THREE.PlaneGeometry(.55,.18);asa.translate(.27,0,0);const asas=[];
 for(let i=0;i<n;i++){const b=new THREE.Group();const a=i/n*Math.PI*2;b.position.set(Math.cos(a)*(raio+Math.random()*2),Math.random()*1.5,Math.sin(a)*(raio+Math.random()*2));b.rotation.y=-a;const l=new THREE.Mesh(asa,m),r=new THREE.Mesh(asa,m);r.scale.x=-1;b.add(l,r);asas.push([l,r,Math.random()*6]);const c=new THREE.Mesh(new THREE.BoxGeometry(.1,.07,.35),m);b.add(c);G.add(b)}
 G.userData.tick=(t)=>{G.rotation.y=-t*.12;asas.forEach(([l,r,f])=>{const v=Math.sin(t*7+f)*.55;l.rotation.z=v;r.rotation.z=-v})};V3.cfx.push(G);return G}
function cFio(g,a,b,cai=.8,cor='#0a0a0c'){const pts=[];for(let i=0;i<=16;i++){const t=i/16;pts.push(new THREE.Vector3(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*cai,a[2]+(b[2]-a[2])*t))}const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:cor}));g.add(l);return l}
function cPosteMadeira(g,x,z,h=7){const p=grp(g,x,z);const m=m3('#2a1e16',{roughness:.95});cy(p,.12,.16,h,m,0,h/2,0,7);bx(p,2.2,.14,.14,m,0,h-.6,0);[-.9,-.3,.3,.9].forEach(a=>cy(p,.05,.05,.16,m3('#9aa',{metalness:.3}),a,h-.45,0,6));return [x,h-.5,z]}
function cColchao(g,x,z,ry){const [c,ctx]=v3Canvas(64,128);ctx.fillStyle='#b8a89a';ctx.fillRect(0,0,64,128);ctx.fillStyle='#8a7a9a';for(let i=0;i<64;i+=10)ctx.fillRect(i,0,4,128);cManchas(ctx,64,128,v3Rng('col'+x),6,['rgba(90,70,30,.5)','rgba(0,0,0,.35)'],22);const b=bx(g,1,.18,1.9,new THREE.MeshStandardMaterial({map:cTx(c),roughness:.95}),x,.09,z,ry);return b}
function cSofa(g,x,z,ry,cor='#5a2a3a'){const p=grp(g,x,z,ry);const m=m3(cor,{roughness:.95});bx(p,2,.45,.9,m,0,.35,0);bx(p,2,.6,.22,m,0,.8,-.36);bx(p,.22,.35,.9,m,-.95,.75,0);bx(p,.22,.35,.9,m,.95,.75,0);bx(p,.5,.06,.4,m3('#d8c8b0'),.3,.62,.05,.3);return p}
function cCarrinho(g,x,z,ry,tomb){const p=grp(g,x,z,ry);const t=txCerca();t.repeat.set(1.5,1);const m=new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,side:THREE.DoubleSide,metalness:.7,roughness:.4});const cx=bx(p,.6,.5,.9,m,0,.6,0,0,false);
 [[-.25,-.38],[.25,-.38],[-.25,.38],[.25,.38]].forEach(([a,b])=>{cy(p,.06,.06,.05,m3('#111'),a,.08,b,8).rotation.z=Math.PI/2;cy(p,.015,.015,.3,m3('#888',{metalness:.7}),a,.25,b,4)});bx(p,.55,.03,.03,m3('#a33'),0,.9,.5);if(tomb){p.rotation.z=1.4;p.position.y=.3}return p}
function cPalete(g,x,z,ry,n=1){const p=grp(g,x,z,ry);const m=m3('#7a5a32',{roughness:.95});for(let k=0;k<n;k++){const y=k*.16;[-.45,0,.45].forEach(a=>bx(p,.12,.1,1.2,m,a,y+.05,0));for(let s=-.5;s<=.5;s+=.2)bx(p,1.1,.03,.13,m,0,y+.12,s)}return p}
function cPapelao(g,x,z,R,n=3){const m=m3('#8a6a3e',{roughness:.95});for(let i=0;i<n;i++){const s=.35+R()*.4;const b=bx(g,s,s*.8,s,m,x+(R()-.5)*1.2,s*.4,z+(R()-.5)*1.2,R()*3);b.rotation.z=R()<.3?.4:0}}
function cPedacoCarro(g,x,z,R){const t=R();const m=new THREE.MeshStandardMaterial({map:txFerrugem('pc'+x+z,['#6a2a2a','#2a4a6a','#4a4a3a'][Math.floor(R()*3)],R()<.6),roughness:.8,metalness:.4});
 if(t<.33){const p=bx(g,1.1,.08,1.4,m,x,.06,z,R()*3);p.rotation.z=.12;return p}if(t<.66){const r=new THREE.Mesh(new THREE.TorusGeometry(.32,.13,8,16),m3('#0c0c0d',{roughness:.95}));r.rotation.x=Math.PI/2;r.position.set(x,.13,z);r.castShadow=true;g.add(r);return r}
 const e=grp(g,x,z,R()*3);bx(e,.8,.55,.6,m3('#3a3a3e',{metalness:.7,roughness:.5}),0,.28,0);for(let i=0;i<3;i++)cy(e,.08,.08,.25,m3('#555',{metalness:.7}),-.25+i*.25,.62,0,6);return e}
function cColuna(g,x,z,h,R,caida){const m=new THREE.MeshStandardMaterial({map:txConcretoPich('col'+x+z,0,128,256),roughness:.9});const c=cy(g,.45,.5,h,m,x,h/2,z,12);bx(g,1.2,.3,1.2,m3('#2e2834',{roughness:.95}),x,.15,z);
 if(!caida)bx(g,1.25,.35,1.25,m3('#2e2834',{roughness:.95}),x,h+.15,z,R()*.3);if(caida){c.rotation.z=Math.PI/2;c.rotation.y=R()*3;c.position.y=.48}return c}
function cVergalhao(g,x,z,R,n=5){const m=m3('#6a3a22',{metalness:.6,roughness:.6});for(let i=0;i<n;i++){const v=cy(g,.025,.025,1.2+R()*1.4,m,x+(R()-.5)*.8,.6,z+(R()-.5)*.8,4);v.rotation.set((R()-.5)*.8,0,(R()-.5)*.8);v.castShadow=false}}
function cRolo(g,z,W){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.45,1),new THREE.MeshStandardMaterial({color:'#8a7044',wireframe:true}));const n=new THREE.Mesh(new THREE.IcosahedronGeometry(.32,1),new THREE.MeshStandardMaterial({color:'#6a5434',wireframe:true}));m.add(n);m.position.set(-W/2,.45,z);g.add(m);
 m.userData.tick=(t,dt)=>{m.position.x+=dt*1.1;m.rotation.z-=dt*2.4;m.position.y=.45+Math.abs(Math.sin(t*3))*.25;if(m.position.x>W/2)m.position.x=-W/2};V3.cfx.push(m);return m}
function cEscadaInc(g,x,z,h=6,larg=3.2){const p=grp(g,x,z);const m=m3('#1c1a20',{metalness:.7,roughness:.5});const n=Math.floor(h/2.2);for(let i=1;i<=n;i++){const y=i*2.2;bx(p,larg,.08,.9,m,0,y,.45);bx(p,larg,.05,.05,m,0,y+.9,.88,0,false);for(let k=-larg/2;k<=larg/2+.01;k+=larg/4)bx(p,.04,.9,.04,m,k,y+.45,.88,0,false);
  const s=bx(p,.7,.06,2.9,m,(i%2?-.6:.6),y-1.1,.45,0);s.rotation.y=Math.PI/2;s.rotation.z=(i%2?1:-1)*.85}return p}
function cVapor(g,x,z,cor='#cfd8e0',esc=1){somPt(g,'vapor',x,.4,z);cFumaca(g,x,.1,z,esc*.7,cor);const r=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.05,16),m3('#1a1a1e',{metalness:.7,roughness:.4}));r.position.set(x,.03,z);g.add(r)}
function cLuminaria(g,x,y,z,cor='#ffd08a'){cFio(g,[x,y+3,z],[x,y+.25,z],0,'#111');const c=new THREE.Mesh(new THREE.ConeGeometry(.45,.35,14,1,true),m3('#2a2a2e',{metalness:.6,side:THREE.DoubleSide}));c.position.set(x,y+.2,z);g.add(c);const l=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:cor,toneMapped:false}));l.position.set(x,y+.08,z);g.add(l);cBrilho(g,cor,x,y,z,2.2,.6);
 const cone=new THREE.Mesh(new THREE.ConeGeometry(1.6,y,20,1,true),new THREE.MeshBasicMaterial({color:cor,transparent:true,opacity:.045,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));cone.position.set(x,y/2,z);g.add(cone)}
function cPlacaEstrada(g,x,z,ry,linhas,cor='#1f6a3a'){const p=grp(g,x,z,ry);cy(p,.06,.06,3,m3('#555',{metalness:.7}),-.7,1.5,0,6);cy(p,.06,.06,3,m3('#555',{metalness:.7}),.7,1.5,0,6);const t=txPlaca(linhas,cor,512,256);const pl=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.2,.06),[m3('#333'),m3('#333'),m3('#333'),m3('#333'),new THREE.MeshStandardMaterial({map:t,roughness:.6,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.25}),m3('#333')]);pl.position.y=2.6;pl.rotation.z=-.05;pl.castShadow=true;p.add(pl);return p}
function cGarrafas(g,x,z,R,n=5){const ms=['#2a6a3a','#6a4a1a','#2a3a6a'].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.1,metalness:.2,transparent:true,opacity:.8}));for(let i=0;i<n;i++){const b=cy(g,.06,.06,.3,ms[i%3],x+(R()-.5)*1.4,.15,z+(R()-.5)*1.4,8);if(R()<.6){b.rotation.z=Math.PI/2;b.position.y=.06;b.rotation.y=R()*3}}}
function cGato(g,x,z,ry){const p=grp(g,x,z,ry);somPt(p,'gato',0,.4,0);const m=m3('#09080c',{roughness:.9});const c=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),m);c.scale.set(1,.8,1.5);c.position.y=.22;p.add(c);const h=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),m);h.position.set(0,.42,.28);p.add(h);
 [-.06,.06].forEach(a=>{const o=new THREE.Mesh(new THREE.ConeGeometry(.04,.1,4),m);o.position.set(a,.55,.28);p.add(o);const e=new THREE.Mesh(new THREE.SphereGeometry(.018,6,4),new THREE.MeshBasicMaterial({color:'#d8ff5a',toneMapped:false}));e.position.set(a,.44,.4);p.add(e)});const rb=cy(p,.025,.03,.45,m,0,.25,-.35,5);rb.rotation.x=-.9;
 p.userData.tick=t=>{rb.rotation.z=Math.sin(t*2.2)*.4;h.rotation.y=Math.sin(t*.4)*.5};V3.cfx.push(p);return p}
/* acabamento por cenário: hw/hd = metade da área de jogo; frente = z positivo (lado da câmera) */
function cenExtra(k,hw,hd){if(k==='nada')return;const g=V3.cenG;const R=v3Rng('cx'+k);const B=hd+1.6;const W=hw*2+30,D=hd*2+30;const F=hd+2.6;// faixa da frente começa em F
 const fora=(x,z)=>Math.abs(x)<hw+1.2&&Math.abs(z)<hd+1.2;const pt=(zmin,zmax,xs=hw+12)=>()=>{for(let t=0;t<14;t++){const x=(R()-.5)*xs*2,z=zmin+R()*(zmax-zmin);if(!fora(x,z))return [x,z]}return null};
 const frente=(f)=>{const xs=[];for(let x=-hw-2;x<=hw+2;x+=(hw*2+4)/6)xs.push(x);return xs.map((x,i)=>f(x+(R()-.5)*1.8,F+.6+R()*3.2,i))};
 cCeu(g,k);
 const A=CENATM[k];
 if(k==='ruinas'){
  cDecais(g,[['rach',16,1.6,3.6],['mancha',10,2,4],['musgo',8,1,2.4],['papel',6,1.2,2],['poca',5,1.4,2.6,'#b026ff'],['tag',4,1.2,1.8,'#3dff7a'],['cinza',3,1.6,2.4]],R,hw,hd,[18,B+8,11]);
  cGrama(g,520,pt(-(B+9),hd+12),['#3a4a22','#4a5a26','#2a3a1a','#5a4a2a'],.55,.7);
  frente((x,z,i)=>{if(i%3===0)cEntulho(g,x,z,6,R,.9);else if(i%3===1)cColuna(g,x,z,1,R,true);else{cEntulho(g,x,z,3,R,.6);cVergalhao(g,x,z,R,4)}});
  [-(hw+6),-(hw+8.5),hw+6.5,hw+9].forEach((x,i)=>cColuna(g,x,-1+i%2*3,i%2?3.2:5.5,R,false));cColuna(g,-(hw+7),hd+5,1,R,true);
  cMuro(g,-(hw+11),-6,10,8.5,Math.PI/2-.15,txConcretoPich('rfx',2,256,256),true);cMuro(g,hw+12,-7,9,7,-Math.PI/2+.2,txConcretoPich('rfy',1,256,256),true);
  const J=v3JT();[[-(hw+3.5),hd+4],[hw+4,hd+3.2],[-6,-(B+3)]].forEach(([x,z],i)=>{jPlace(g,J.cristal,x,z,R()*3,.8+i*.15);cBrilho(g,'#b026ff',x,1,z,3.5,.5)});
  cCarro(g,hw+5.5,hd+5,-.8,{queimado:true,cor:'#3a2a4a'});cPassaros(g,11,9,6);
  cCinzas(g,'#c8c0d0',140,W,12,D,.08,.35,.6);cNevoaBaixa(g,'#5a3a7a',9,W,D,R,.12,hw,hd);
  cRaio(g,'#c9a0ff',-8,-(B+4),3,16,.04,.3);cRaio(g,'#c9a0ff',9,-(B+6),2.4,16,.035,.2);return}
 if(k==='floresta'){const J=v3JT();
  cDecais(g,[['folhas',30,1.4,3],['musgo',14,1.4,3],['mancha',8,2,4],['poca',3,1.6,2.6,'#3dff7a']],R,hw,hd,[18,B+12,11]);
  cGrama(g,1100,pt(-(B+14),hd+12),['#1f4a22','#2a5a26','#173a1a','#3a6a2a','#2a4a1a'],.75,.8);
  frente((x,z,i)=>{jPlace(g,J.arbusto,x,z,R()*6,.5+R()*.5);if(i%2)jPlace(g,J.pedra,x+1,z+.6,R()*6,.4+R()*.4);if(i===2||i===5){jPlace(g,J.cogumelo,x-1,z-.4,R()*6,.7+R()*.4)}});
  for(let i=0;i<10;i++){const s=R()<.5?-1:1;jPlace(g,J.arv[Math.floor(R()*3)],s*(hw+3+R()*7),hd+1+R()*8,R()*6,.8+R()*.7)}
  jPlace(g,J.tronco,-4,F+3.6,.3);jPlace(g,J.tronco,6.5,F+3,2.6,.9);[[-(hw+2.5),-2],[hw+2.6,1.5],[3,-(B+.8)]].forEach(([x,z])=>{jPlace(g,J.cogumelo,x,z,R()*6,.9);});
  cLona(g,-(hw+5.5),hd+1.5,.6,'#3a5a2a');jPlace(g,J.caixas,-(hw+4.2),hd+3.4,.4,.8);
  cCinzas(g,'#c87a2a',70,W,10,D,.16,.5,.75);cNevoaBaixa(g,'#7ab8a0',12,W,D,R,.14,hw,hd);
  for(let i=0;i<4;i++)somPt(g,'grilo',(i%2?1:-1)*(hw+3+i*2),.2,i<2?hd+4:-(B+2));[[-7,-(B+3)],[2,-(B+6)],[10,-(B+2)],[-14,hd]].forEach(([x,z],i)=>cRaio(g,'#c8ffe8',x,z,2.2+i*.3,18,.035,.18+i*.04));cPassaros(g,14,12,4,'#0a120c');return}
 if(k==='ferro'){
  cDecais(g,[['oleo',14,1.4,3.2],['pneu',6,1.6,2.2],['mancha',10,2,4],['rach',6,1.6,3],['poca',4,1.4,2.4,'#ff7a2a'],['papel',4,1,1.6]],R,hw,hd,[18,B+8,11]);
  cGrama(g,300,pt(-(B+9),hd+12),['#4a4a22','#5a4a26','#3a3a1a'],.5,.6);
  frente((x,z,i)=>{cPedacoCarro(g,x,z,R);if(i%2)cPedacoCarro(g,x+1.1,z+.7,R);if(i===3)cPneus(g,x+.6,z-.4,2)});
  const pilha=(x,z,n)=>{for(let i=0;i<n;i++)bx(g,2.3,.8,1.5,new THREE.MeshStandardMaterial({map:txFerrugem('px'+x+i,['#6a2a2a','#2a4a6a','#4a5a2a','#5a3a6a'][i%4],R()<.6),roughness:.8,metalness:.4}),x+(R()-.5)*.3,.4+i*.81,z+(R()-.5)*.3,(R()-.5)*.4)};
  pilha(-(hw+7),hd+2,4);pilha(-(hw+7.4),-3,3);pilha(hw+8,hd+3,3);pilha(hw+8.6,-4,5);
  cCarro(g,-(hw+3),hd+5.5,.9,{queimado:true,cor:'#4a3a2a'});cBarril(g,hw+3.5,hd+5,'rust',true);cBrasas(g,hw+3.5,hd+5,30);cBrasas(g,-13,-(B+2.2),40);
  cFaiscas(g,-(hw+6.2),2.6,hd+1.2,'#9ad8ff');cFaiscas(g,7,1.4,-(B+3.6),'#ffd08a');
  cCinzas(g,'#ff9a3a',60,W,9,D,.1,-.5,.8);cNevoaBaixa(g,'#5a3a2a',8,W,D,R,.12,hw,hd);
  cGato(g,-(hw+7),hd+2,1.2).position.y=3.24;return}
 if(k==='beco'){
  cDecais(g,[['poca',14,1.2,2.6,'#ff3d8b'],['poca',8,1.2,2.2,'#29d8ff'],['papel',12,1.2,2.2],['tag',6,1.3,2,'#ff3d8b'],['tag',4,1.3,2,'#29d8ff'],['rach',8,1.6,3],['mancha',8,2,4]],R,hw,hd,[16,B+5,11]);
  cEscadaInc(g,-6,-(B+4.75),6.6);cEscadaInc(g,8,-(B+4.75),6.6,2.6);
  cVaral(g,-(hw+5),-(B+2),hw+5,-(B+2.4),5.8);cFio(g,[-(hw+6),5,-3],[hw+6,4.6,-1],1.2);cFio(g,[-(hw+6),4.4,hd+2],[hw+6,4.8,hd+.5],1);
  frente((x,z,i)=>{if(i%3===0)cPapelao(g,x,z,R,3);else if(i%3===1)cSacos(g,x,z,3,R);else cGarrafas(g,x,z,R,5)});
  cVapor(g,-2,F+2.2,'#d8d0e8');cVapor(g,hw+2,hd+1.8,'#d8d0e8',.8);cColchao(g,hw+4,hd+4.5,.6);cCarrinho(g,-(hw+4),hd+4.6,.8,true);
  cNeon(g,'HOTEL','#ffd23f',-(hw+5.7),3.8,-4.5,Math.PI/2-.12,2.4);cGato(g,-11,-(B+3.4)+.1,.3).position.y=1.4;
  cChuva(g,700,W*.8,14,D*.8);cNevoaBaixa(g,'#6a3a8a',7,W,D,R,.1,hw,hd);return}
 if(k==='fabrica'){
  cDecais(g,[['listra',10,2.2,3.4],['oleo',10,1.4,3],['mancha',10,2,4],['poca',5,1.4,2.6,'#3dff7a'],['rach',6,1.6,3]],R,hw,hd,[18,B+9,11]);
  const pas=grp(g,0,-(B+3.2));const pm=m3('#2a2e30',{metalness:.7,roughness:.5});bx(pas,30,.12,1.2,pm,0,3.4,0);for(let x=-14;x<=14;x+=3.5){bx(pas,.1,3.4,.1,pm,x,1.7,.55,0,false);bx(pas,.1,1,.1,pm,x,3.95,.55,0,false)}bx(pas,30,.06,.06,m3('#c9a01f',{metalness:.5}),0,4.4,.55,0,false);
  frente((x,z,i)=>{if(i%3===0)cPalete(g,x,z,R()*3,3);else if(i%3===1){const c=cBarril(g,x,z,i%2?'#2a5a3a':'#c9a01f',false,R()<.4);}else cPapelao(g,x,z,R,2)});
  cVapor(g,-5,F+2.4);cVapor(g,hw+2.2,hd+4);cVapor(g,-(hw+2.4),-(B));
  [[-8,-1.2],[0,-.8],[8,-1.2]].forEach(([x,o])=>cLuminaria(g,x,6.4,-(B+o)));
  cFaiscas(g,1,3.8,-(B+3.4),'#ffd08a');cFaiscas(g,-(hw+4),4.2,-2,'#9ad8ff');somPt(g,'maquina',-(hw+4),2,-2);somPt(g,'maquina',1,1.5,-(B+3.5));
  cCinzas(g,'#d8e0e0',80,W,10,D,.07,.25,.5);cNevoaBaixa(g,'#3a5a5a',9,W,D,R,.13,hw,hd);return}
 if(k==='posto'){const rz=-(B+6.5);
  cDecais(g,[['pneu',10,1.6,2.4],['oleo',8,1.4,3],['rach',10,1.6,3.4],['mancha',8,2,4],['papel',6,1,1.8],['poca',4,1.4,2.4,'#ff3d8b']],R,hw,hd,[18,B+5,11]);
  cGrama(g,620,pt(rz+4.2,hd+12),['#6a5a2a','#7a6a32','#4a4a22','#8a7a3a','#3a4a22'],.42,.6);
  const pp=[-24,-12,0,12,24].map(x=>cPosteMadeira(g,x,rz-4.2));for(let i=0;i<pp.length-1;i++){cFio(g,pp[i],pp[i+1],.9);cFio(g,[pp[i][0]-.9,pp[i][1],pp[i][2]],[pp[i+1][0]-.9,pp[i+1][1],pp[i+1][2]],1)}
  cPlacaEstrada(g,hw+3.5,hd+3,-.5,[['← PURGATÓRIO','#ffffff',46,90],['PRAGA 120 km →','#ffffff',46,170]]);
  frente((x,z,i)=>{if(i%2)cGarrafas(g,x,z,R,4);else cPedacoCarro(g,x,z,R)});cCarro(g,-(hw+4),hd+5,-.7,{queimado:true,cor:'#6a5a2a'});cSofa(g,-6.5,F+3.4,.3,'#3a4a6a');
  cRolo(g,F+2,W*.8);cRolo(g,rz+2,W);somPt(g,'motor',0,.6,rz);
  const mar=v3Pts(V3.fraco?14:26,'#ffe8b0',.1,[2.2,1.6,2.2],(a,s,i,dt)=>{const t=V3.t0*(2+s[i]*3)+s[i]*40;a[i*3]=Math.cos(t)*(.6+s[i]*.6);a[i*3+2]=Math.sin(t*1.3)*(.6+s[i]*.6);a[i*3+1]=.8+Math.sin(t*2.1)*.5},.9,true,V3.cfx);mar.position.set(-(hw+5)+1.4,4.6,-1.5);g.add(mar);
  cCinzas(g,'#d8c8a8',90,W,6,D,.07,.15,.45);cNevoaBaixa(g,'#7a4a6a',8,W,D,R,.1,hw,hd);return}
 if(k==='viaduto'){const vz=-(B+6.5);const J=v3JT();
  cDecais(g,[['papel',14,1.2,2.2],['rach',10,1.6,3.4],['mancha',10,2,4],['tag',6,1.3,2.2,'#ff3d8b'],['tag',4,1.3,2.2,'#ffd23f'],['cinza',4,1.6,2.6],['poca',5,1.4,2.6,'#ffaa5a']],R,hw,hd,[18,B+5,11]);
  cGrama(g,300,pt(vz+5,hd+12),['#3a4a22','#4a4a26','#2a3a1a'],.5,.6);
  jPlace(g,J.fogueira,-3.5,F+2.6,0,.9);cBrasas(g,-3.5,F+2.6,36);cFogo(g,-3.5,.15,F+2.6,.6);cColchao(g,-6,F+3.2,.4);cSofa(g,0,F+4,-.2,'#5a2a3a');cCarrinho(g,4.2,F+2.6,-.6);
  frente((x,z,i)=>{if(i===0||i===6)cPapelao(g,x,z,R,3);else if(i===5)cSacos(g,x,z,3,R)});
  for(let i=0;i<3;i++){const x=(i-1)*13+(R()-.5)*3;cLona(g,x<0?-(hw+4.5):hw+4.5,hd+1+i*2.6,R()*3,['#2a5aa8','#8a3a2a','#3a7a3a'][i])}
  const pombos=grp(g,0,vz+5.05,0,8.5+1.6);for(let i=0;i<9;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.12,6,5),m3('#5a5a66'));p.scale.set(1,.9,1.4);p.position.x=-20+R()*40;pombos.add(p)}
  cBrilho(g,'#ff8a3a',-3.5,1,F+2.6,4,.22);[-12,0,10].forEach(x=>somPt(g,'gota',x,7.6,vz+5));cNevoaBaixa(g,'#6a4a3a',8,W,D,R,.11,hw,hd);cCinzas(g,'#e0c8a0',90,W,8,D,.07,.2,.5);return}}
function cenMontar(k,hw,hd){const g=V3.cenG;const R=v3Rng('cen'+k);const B=hd+1.6;// borda livre
 if(k==='nada')return;
 if(k==='ruinas'){cSkyline(g,hd+26,40,'rsk','#c9a0ff');
  [[-14,-(B+3.5),7,4.2],[-6,-(B+4.5),6,5.5],[3,-(B+3.8),7,3.8],[12,-(B+4.2),6,5]].forEach(([x,z,w,h],i)=>cMuro(g,x,z,w,h,(R()-.5)*.2,txConcretoPich('rm'+i,1+(i%2),256,256),true));
  [[-(hw+4),-1,0],[(hw+4.5),1.5,0]].forEach(([x,z])=>cMuro(g,x,z,6,3.5,Math.PI/2+(R()-.5)*.3,txConcretoPich('rl'+x,1,256,256),true));
  for(let i=0;i<4;i++){const p=cy(g,.55,.55,5,m3('#3a3440',{roughness:.95}),(R()-.5)*30,.55,-(B+1.5+R()*2),14);p.rotation.z=Math.PI/2;p.rotation.y=R()*1.2-.6;for(let k2=0;k2<4;k2++){const v=cy(g,.03,.03,1+R(),m3('#5a3020',{metalness:.6}),0,0,0,4);p.add(v);v.position.set((R()-.5)*.6,2.5+R()*.3,(R()-.5)*.6);v.rotation.set(R()-.5,0,R()-.5)}}
  [[-(hw+3),hd+3],[hw+2.5,hd+3.5],[-4,-(B+1)],[7,-(B+1.2)],[-(hw+3),-(B)],[hw+3,-(B+.5)]].forEach(([x,z])=>cEntulho(g,x,z,7,R));
  cFogo(g,-(hw+2.5),.1,hd+2.5,.9);cFogo(g,hw+4,.1,-(B+1.5),1);cPoste(g,hw+3,-(B+2.5),'#c9a0ff',true);return}
 if(k==='floresta'){const J=v3JT();for(let i=0;i<52;i++){let x,z;if(R()<.55){x=(R()-.5)*(hw*2+16);z=-(B+1.2+R()*13)}else{x=(R()<.5?-1:1)*(hw+1.8+R()*9);z=(R()-.5)*(hd*2+12)}jPlace(g,J.arv[Math.floor(R()*3)],x,z,R()*6,.9+R()*1)}
  for(let i=0;i<14;i++)jPlace(g,J.arbusto,(R()-.5)*(hw*2+8),hd+2.2+R()*4,R()*6,.5+R()*.5);for(let i=0;i<8;i++)jPlace(g,J.pedra,(R()-.5)*(hw*2+10),(R()<.5?-1:1)*(hd+2+R()*3),R()*6,.4+R()*.6);for(let i=0;i<3;i++)jPlace(g,J.morta[0],(R()-.5)*(hw*2+10),-(B+1+R()*4),R()*6);
  const ff=v3Pts(90,'#d8ff5a',.24,[hw*2+12,3.5,hd*2+16],(a,s,i,dt)=>{a[i*3]+=Math.sin(V3.t0*.8+s[i]*30)*dt*.4;a[i*3+1]+=Math.cos(V3.t0*.7+s[i]*20)*dt*.25;a[i*3+2]+=Math.sin(V3.t0*.6+s[i]*11)*dt*.3},.85,true,V3.cfx);ff.position.y=.4;g.add(ff);
  cFogo(g,-(hw+3),.1,hd+2,.9);const tora=cy(g,.25,.25,2,m3('#3a2418',{roughness:.95}),-(hw+3),.25,hd+3.1,8);tora.rotation.z=Math.PI/2;return}
 if(k==='ferro'){cSkyline(g,hd+28,40,'fsk','#ffcf8a');
  for(let i=0;i<9;i++){const x=-hw-6+i*((hw*2+12)/8);const cerca=new THREE.Mesh(new THREE.PlaneGeometry((hw*2+12)/8,2.8),new THREE.MeshStandardMaterial({map:txCerca(),transparent:true,alphaTest:.4,side:THREE.DoubleSide,metalness:.6,roughness:.5}));cerca.material.map.repeat.set(2.5,1.4);cerca.position.set(x+(hw*2+12)/16,1.4,-(B+7.5));g.add(cerca);cy(g,.06,.06,3,m3('#444',{metalness:.7}),x,1.5,-(B+7.5),6)}
  const pilha=(x,z)=>{for(let i=0;i<3;i++){const cor=['#6a2a2a','#2a4a6a','#4a5a2a','#5a3a6a'][Math.floor(R()*4)];bx(g,2.3,.85,1.5,new THREE.MeshStandardMaterial({map:txFerrugem('pl'+x+i,cor,R()<.5),roughness:.8,metalness:.4}),x+(R()-.5)*.3,.43+i*.86,z+(R()-.5)*.3,(R()-.5)*.4)}};
  pilha(-9,-(B+4.5));pilha(-6.4,-(B+5));pilha(8.5,-(B+5.2));
  cCarro(g,-13,-(B+2.2),.4,{queimado:true,cor:'#7a2a2a',fogo:true});cCarro(g,-2,-(B+2.6),-.15,{queimado:true,fumaca:true});cCarro(g,4.5,-(B+3.2),.25,{cor:'#3a5a3a'});
  const s=cCarro(g,4.5,-(B+3.2),.6,{queimado:true});s.position.y=1.55;s.rotation.z=.12;
  cCarro(g,13.5,-(B+1.8),-.5,{queimado:true,cor:'#2a4a7a',fumaca:true});cCarro(g,-(hw+4),1,Math.PI/2+.3,{queimado:true});cCarro(g,hw+4.5,-.5,Math.PI/2-.2,{tombado:1,queimado:true,cor:'#6a5a2a'});
  // guindaste com carro pendurado
  const gd=grp(g,hw+6,-(B+6));const lt=txListra();lt.wrapT=THREE.RepeatWrapping;lt.repeat.set(1,8);bx(gd,.6,11,.6,new THREE.MeshStandardMaterial({map:lt,roughness:.6}),0,5.5,0);bx(gd,10,.5,.5,m3('#c9a01f',{metalness:.5,roughness:.5}),-3.5,11,0);bx(gd,1.6,1.2,1.6,m3('#2a2a2e',{metalness:.5}),1,10.5,0);
  const ped=grp(gd,-7,0,0,11);cy(ped,.02,.02,4,m3('#111'),0,-2,0,4);cy(ped,.8,.8,.3,m3('#333',{metalness:.8,roughness:.3}),0,-4.15,0,20);const pc=cCarro(ped,0,0,0,{queimado:true,cor:'#5a2a6a'});pc.position.y=-5.9;pc.rotation.z=.15;
  ped.userData.tick=t=>{ped.rotation.z=Math.sin(t*.7)*.05;ped.rotation.x=Math.sin(t*.5)*.03};V3.cfx.push(ped);
  cPneus(g,-(hw+2.5),hd+2.5,5);cPneus(g,-(hw+1.8),hd+3.6,3);cPneus(g,hw+2.5,hd+2.8,4);cPneus(g,-5,-(B+.6),2);
  cBarril(g,-(hw+2),-(B-.5),'rust',true);cBarril(g,hw+2.2,hd+1.2,'rust',true);cBarril(g,3,hd+3.5,'#2a4a2a',false,true);cEntulho(g,9,hd+3.5,5,R,.8);return}
 if(k==='beco'){cSkyline(g,hd+20,40,'bsk','#ff9ad0');
  const n=5,wl=(hw*2+10)/n;for(let i=0;i<n;i++)cMuro(g,-hw-5+wl*(i+.5),-(B+5),wl+.05,5.5,0,txTijolo('bw'+i,3),false);
  cMuro(g,-(hw+6),-(B+1)+(-.3),9,5.5,Math.PI/2+.12,txTijolo('bl',2),false);cMuro(g,hw+6,-(B+1),9,5.5,-Math.PI/2-.12,txTijolo('br',2),false);
  cNeon(g,'BAR 24H','#ff3d8b',-8,3.6,-(B+4.7),0,3.4,true);cNeon(g,'TENEBRA','#29d8ff',6,4,-(B+4.7),0,3.8);cNeon(g,'XXX','#3dff7a',hw+5.7,3.2,-1,-Math.PI/2-.12,2.2,true);
  for(let i=0;i<4;i++){bx(g,1.1,.7,.6,m3('#4a4a50',{metalness:.5,roughness:.5}),-12+i*7.5,4.4,-(B+4.5));cCano(g,-10+i*7,0,-(B+4.55),-10+i*7,5.4,-(B+4.55),.12,'#3a3a3a')}
  cCacamba(g,-11,-(B+3.4),.05,'#1f4a2a');cCacamba(g,9.5,-(B+3.5),-.08,'#1f2f5a');cSacos(g,-8.4,-(B+3.6),6,R);cSacos(g,12.5,-(B+3.3),5,R);cSacos(g,-(hw+3.4),hd+2.5,4,R);
  for(let i=0;i<5;i++)bx(g,.6+R()*.3,.5,.5,m3('#6a5030',{roughness:.95}),-(hw+4)+R()*1.5,.25+(i>2?.5:0),-3+i*.4,R());
  cPoste(g,-(hw+3.5),hd+1.5,'#ff9ad0',true);cPoste(g,hw+3.5,-(B+3),'#ffcf8a');cBarril(g,hw+3,hd+2.6,'rust',true);
  [[-4,hd+3.5,.8],[5,hd+4,.6],[-(hw+2.5),-(B+.5),.7]].forEach(([x,z,r])=>{const p=new THREE.Mesh(new THREE.CircleGeometry(r,24),new THREE.MeshStandardMaterial({color:'#05030a',roughness:.05,metalness:.9,emissive:'#2a0a3a',emissiveIntensity:.6}));p.rotation.x=-Math.PI/2;p.position.set(x,.02,z);p.scale.set(1.6,1,1);g.add(p)});return}
 if(k==='fabrica'){cSkyline(g,hd+30,40,'fsk2','#ffd28a');
  cTanque(g,-11,-(B+6),2.3,6,'#5a5a3a');cTanque(g,-5.5,-(B+7),2,7.5,'#3a4a5a');cTanque(g,9.5,-(B+6.5),2.6,5.5,'#5a3a2a');
  cCano(g,-11,4.5,-(B+3.7),9.5,4.5,-(B+3.7),.3,'#4a6a6a');cCano(g,-11,2.5,-(B+3.6),-5.5,2.5,-(B+4.8),.2,'#6a4a3a');cCano(g,-5.5,6,-(B+5),9.5,6,-(B+4.3),.25,'#5a5a6a');[-11,-1,9.5].forEach(x=>cCano(g,x,0,-(B+3.7),x,4.5,-(B+3.7),.3,'#4a6a6a'));
  cChamine(g,2,-(B+10),15);cChamine(g,-15,-(B+9),12);
  const fr=grp(g,1,-(B+3.5));bx(fr,5,4,.4,m3('#22262a',{metalness:.6,roughness:.5}),0,2,-.4);cEngrenagem(fr,1.3,10,-1,2.3,0,0,.6,'#7a6a50');cEngrenagem(fr,.85,7,1.03,2.95,0,0,-.95,'#5a5a62');cEngrenagem(fr,.6,6,1.5,1.2,0,0,1.3,'#8a5a3a');
  const pis=grp(g,-(hw+4),-2);bx(pis,2,.3,2,m3('#333',{metalness:.6}),0,4.2,0);[-.8,.8].forEach(a=>bx(pis,.2,4.2,.2,m3('#444',{metalness:.6}),a,2.1,0));bx(pis,2.2,.4,2.2,m3('#2a2a2a',{metalness:.5}),0,.2,0);const hp=bx(pis,1.2,1.4,1.2,new THREE.MeshStandardMaterial({map:txListra(),roughness:.5,metalness:.4}),0,2,0);
  hp.userData.tick=t=>{const v=Math.pow(Math.max(0,Math.sin(t*1.6)),8);hp.position.y=3.3-v*2.4};V3.cfx.push(hp);
  const est=grp(g,hw+4.5,0,Math.PI/2);const [bc,bctx]=v3Canvas(64,64);bctx.fillStyle='#151515';bctx.fillRect(0,0,64,64);bctx.fillStyle='#2a2a2a';for(let i=0;i<64;i+=8)bctx.fillRect(i,0,4,64);const bt=cTx(bc,6,1);bx(est,8,.25,1.4,new THREE.MeshStandardMaterial({map:bt,roughness:.6}),0,1.1,0);
  for(let i=-3.5;i<=3.5;i+=1.75)bx(est,.15,1,.15,m3('#333',{metalness:.6}),i,.5,.6),bx(est,.15,1,.15,m3('#333',{metalness:.6}),i,.5,-.6);const caixas=[0,1,2].map(i=>bx(est,.8,.7,.8,m3('#6a5030',{roughness:.9}),-3+i*2.6,1.6,0));
  const ct={tick:(t,dt)=>{bt.offset.x-=dt*.3;caixas.forEach(c=>{c.position.x+=dt*.55*1.1;if(c.position.x>3.7)c.position.x=-3.7})},userData:{}};ct.userData.tick=ct.tick;V3.cfx.push(ct);
  const painel=grp(g,-(hw+3),hd+2.5,.5);bx(painel,1.4,1.5,.7,m3('#2a3030',{metalness:.5}),0,.75,0);const [pc,pctx]=v3Canvas(128,128);const lt2=cTx(pc);const pm=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1),new THREE.MeshBasicMaterial({map:lt2,toneMapped:false}));pm.position.set(0,.9,.36);painel.add(pm);
  let ult=0;pm.userData.tick=t=>{if(t-ult<.35)return;ult=t;pctx.fillStyle='#0a0e0e';pctx.fillRect(0,0,128,128);for(let i=0;i<4;i++)for(let j=0;j<4;j++){pctx.fillStyle=Math.random()<.5?['#3dff7a','#ff3d4f','#ffd23f'][Math.floor(Math.random()*3)]:'#1a2020';pctx.fillRect(10+i*29,10+j*29,18,18)}lt2.needsUpdate=true};V3.cfx.push(pm);
  [[hw+2.5,hd+2.5],[hw+3.4,hd+3.1],[hw+2.8,hd+3.8]].forEach(([x,z],i)=>{const b=cBarril(g,x,z,'#c9a01f',false,i===2);const [tc,tctx]=v3Canvas(128,64);tctx.fillStyle='#c9a01f';tctx.fillRect(0,0,128,64);tctx.fillStyle='#111';tctx.font='800 40px Archivo';tctx.textAlign='center';tctx.fillText('☣',64,48);b.material=new THREE.MeshStandardMaterial({map:cTx(tc),roughness:.5,metalness:.3})});
  const lodo=new THREE.Mesh(new THREE.CircleGeometry(1.3,24),new THREE.MeshBasicMaterial({color:'#3dff7a',transparent:true,opacity:.45,toneMapped:false}));lodo.rotation.x=-Math.PI/2;lodo.position.set(hw+3.6,.03,hd+4.6);lodo.scale.set(1.4,1,1);g.add(lodo);
  const fa=v3Pts(30,'#9ad8ff',.18,[.4,.6,.4],(a,s,i,dt,area)=>{a[i*3]+=(s[i]-.5)*dt*6;a[i*3+1]+=dt*(2-s[i]*5);a[i*3+2]+=(((s[i]*13)%1)-.5)*dt*6;if(a[i*3+1]<-1||Math.abs(a[i*3])>1.5){a[i*3]=0;a[i*3+1]=0;a[i*3+2]=0}},1,true,V3.cfx);fa.position.set(-(hw+4),1.2,-.6);g.add(fa);
  if(V3.cluz<6){V3.cluz++;const sl=new THREE.PointLight('#7ac8ff',1.5,6,2);sl.position.set(-(hw+4),1.6,0);sl.userData.tick=t=>{sl.intensity=Math.random()<.5?2.2:.3};g.add(sl);V3.cfx.push(sl)}return}
 if(k==='posto'){cSkyline(g,hd+30,40,'psk','#ffcf8a');
  const rz=-(B+6.5);const [rc,rx]=v3Canvas(512,128);rx.fillStyle='#121117';rx.fillRect(0,0,512,128);cRuido(rx,512,128,v3Rng('rd'),2500,.05,.35);rx.fillStyle='#d8b21f';for(let i=0;i<512;i+=64)rx.fillRect(i,60,36,7);rx.fillStyle='#bbb';rx.fillRect(0,8,512,4);rx.fillRect(0,116,512,4);const rt=cTx(rc,10,1);
  const rd=new THREE.Mesh(new THREE.PlaneGeometry(90,7),new THREE.MeshStandardMaterial({map:rt,roughness:.8}));rd.rotation.x=-Math.PI/2;rd.position.set(0,.02,rz);rd.receiveShadow=true;g.add(rd);
  for(let i=-5;i<=5;i++)if(R()<.75)cBarreira(g,i*3.2,rz+4,Math.PI/2,2.6);cCarro(g,-6,rz-.5,.15,{queimado:true,tombado:1,fumaca:true});cCarro(g,8,rz+.8,-.3,{queimado:true,cor:'#2a2a6a',fogo:true});
  const on=grp(g,16,rz-.6,-.2);bx(on,9,2.6,2.4,new THREE.MeshStandardMaterial({map:txFerrugem('bus','#5a4a1a',true),roughness:.9}),0,1.4,0);const [jc,jx]=v3Canvas(512,64);jx.fillStyle='#3a2a1a';jx.fillRect(0,0,512,64);for(let i=0;i<10;i++){jx.fillStyle='#050404';jx.fillRect(10+i*50,10,40,36)}const jm=new THREE.Mesh(new THREE.PlaneGeometry(8.6,1),new THREE.MeshBasicMaterial({map:cTx(jc)}));jm.position.set(0,1.9,1.21);on.add(jm);
  // posto
  const p=grp(g,-(hw+5),-1.5);const coberta=bx(p,6.5,.5,8,m3('#1e1a24',{roughness:.6,metalness:.4}),0,4.6,0);[[-2.6,-3.4],[2.6,-3.4],[-2.6,3.4],[2.6,3.4]].forEach(([a,b])=>bx(p,.35,4.4,.35,m3('#c8c0d0',{roughness:.5}),a,2.2,b));
  [['#3dff7a',3.27,0,.08,8.1],['#3dff7a',-3.27,0,.08,8.1]].forEach(([c,a,b,w,d])=>{const n=new THREE.Mesh(new THREE.BoxGeometry(w,.14,d),new THREE.MeshBasicMaterial({color:c,toneMapped:false}));n.position.set(a,4.4,b);p.add(n)});
  const nb=new THREE.Mesh(new THREE.BoxGeometry(6.6,.14,.08),new THREE.MeshBasicMaterial({color:'#ff3d8b',toneMapped:false}));nb.position.set(0,4.4,4.05);p.add(nb);
  [-1.6,1.6].forEach((z,i)=>{const b=grp(p,0,z);bx(b,.7,1.6,.5,m3(i?'#a81c22':'#c9a01f',{roughness:.5,metalness:.3}),0,.8,0);const tela=new THREE.Mesh(new THREE.PlaneGeometry(.45,.35),new THREE.MeshBasicMaterial({map:txPlaca([['0,00','#3dff7a',90,128]],'#020a04',256,256),toneMapped:false}));tela.position.set(.36,1.2,0);tela.rotation.y=Math.PI/2;b.add(tela);bx(b,1,.15,.8,m3('#555'),0,.08,0)});
  if(V3.cluz<6){V3.cluz++;const l=new THREE.PointLight('#d8fff0',1.4,9,2);l.position.set(0,4,0);p.add(l);l.userData.tick=t=>{l.intensity=Math.sin(t*7)>.9?.2:1.4};V3.cfx.push(l)}
  const pl=grp(g,hw+5,-(B+2));cy(pl,.25,.3,8,m3('#2a2a30',{metalness:.6}),0,4,0,10);const placa=new THREE.Mesh(new THREE.BoxGeometry(3.4,2.6,.3),[m3('#111'),m3('#111'),m3('#111'),m3('#111'),new THREE.MeshBasicMaterial({map:txPlaca([['TENEBRA','#ff3d8b',78,52,'x'],['PETRÓLEO','#f3edff',36,112],['DIESEL  ???','#ffd23f',44,170],['ÁGUA  SÓ HOJE','#3dff7a',34,222]],'#0d0614',512,256),toneMapped:false}),m3('#111')]);placa.position.y=7.5;placa.rotation.y=-.3;pl.add(placa);
  const out=grp(g,-2,-(B+10.5));[-3,3].forEach(a=>cy(out,.15,.15,6,m3('#333',{metalness:.6}),a,3,0,8));const [oc,ox]=v3Canvas(512,256);const og=ox.createLinearGradient(0,0,512,256);og.addColorStop(0,'#3a5a8a');og.addColorStop(1,'#8a3a6a');ox.fillStyle=og;ox.fillRect(0,0,512,256);ox.fillStyle='#fff';ox.font='800 54px Archivo';ox.textAlign='center';ox.fillText('O FUTURO É AGORA',256,110);ox.font='28px Archivo';ox.fillText('Bairro Verde · lotes à venda',256,160);pichar(ox,512,256,v3Rng('out'),2);cManchas(ox,512,256,v3Rng('o2'),14,['rgba(0,0,0,.6)'],60);
  const ob=new THREE.Mesh(new THREE.BoxGeometry(8,4,.2),[m3('#222'),m3('#222'),m3('#222'),m3('#222'),new THREE.MeshStandardMaterial({map:cTx(oc),roughness:.8,emissive:'#ffffff',emissiveMap:cTx(oc),emissiveIntensity:.15}),m3('#222')]);ob.position.y=6.5;ob.rotation.z=-.06;ob.castShadow=true;out.add(ob);
  [[-6,hd+3],[-5,hd+3.6],[4,hd+3.3],[hw+2.5,hd+2.5],[hw+3.2,-(B)]].forEach(([x,z])=>cCone(g,x,z));cPneus(g,-(hw+2),hd+3,3);cBarril(g,hw+2.8,hd+3.8,'rust',true);cPoste(g,-(hw+2),-(B+3),'#ffcf8a',true);return}
 if(k==='viaduto'){cSkyline(g,hd+34,44,'vsk','#ffcf8a');
  const vz=-(B+6.5),vy=8.5;bx(g,90,1.3,10,new THREE.MeshStandardMaterial({map:txConcretoPich('vd',0,512,128),roughness:.95}),0,vy,vz);bx(g,90,1,.3,m3('#3a3540',{roughness:.9}),0,vy+1.1,vz+4.9);bx(g,90,1,.3,m3('#3a3540'),0,vy+1.1,vz-4.9);
  for(let i=-3;i<=3;i++){const x=i*8;[vz+3.2,vz-3.2].forEach((z,j)=>{const t=txConcretoPich('pil'+i+j,j?1:2,256,512);bx(g,1.6,vy-.6,1.6,new THREE.MeshStandardMaterial({map:t,roughness:.9}),x,(vy-.6)/2,z)});bx(g,1.8,.8,8,m3('#2a2530',{roughness:.9}),x,vy-.9,vz)}
  for(let i=0;i<6;i++){const x=-18+i*7+R()*2;const z=vz+(R()-.5)*3;if(R()<.55)cBarraco(g,x,z,(R()-.5)*.6,R);else cLona(g,x,z,R()*3,['#2a5aa8','#3a7a3a','#8a6a2a'][i%3])}
  cBarril(g,-6,vz+4.3,'rust',true);cBarril(g,10,vz+4,'rust',true);cVaral(g,-14,vz+4.6,-2,vz+4.6,vy-1.3);cVaral(g,3,vz+4.6,15,vz+4.6,vy-1.3);
  cCarro(g,-(hw+4.5),.5,Math.PI/2+.25,{queimado:true,fumaca:true});cSacos(g,hw+3.2,hd+2.8,5,R);cEntulho(g,-(hw+2.5),hd+3,6,R);cPneus(g,hw+3.5,-(B-.5),4);
  const goteira=v3Pts(30,'#9ab8ff',.12,[16,vy-.8,.3],(a,s,i,dt,area)=>{a[i*3+1]-=dt*(6+s[i]*3);if(a[i*3+1]<0)a[i*3+1]=area[1]},.7,true,V3.cfx);goteira.position.set(0,0,vz+5);g.add(goteira);
  cNeon(g,'SEM VOLTA','#ff3d8b',8,5.5,vz+4.05,0,2.6,true);return}}
function v3Cenario(){if(!V3.R)return;const cid=vtt.modo==='mapa'&&vtt.cid3d&&CID3D[vtt.cid3d];const k=cid?'nada':cenAtual();const arena=vtt.modo==='arena';const sig=vtt.modo==='jornada'?'jornada':k+'|'+vtt.modo+'|'+V3.vert+'|'+(cid?vtt.cid3d:'');if(sig===V3.csig)return;V3.csig=sig;
 if(vtt.modo==='jornada'){if(V3.cenG)V3.cenG.visible=false;V3.jter='';return}
 V3.key.intensity=1.05;V3.key.color.set('#fff1e0');V3.hemi.intensity=.6;V3.R.toneMappingExposure=1.15;if(V3.host)V3.host.style.background='';
 if(V3.cenG){V3.sc.remove(V3.cenG);v3Limpar(V3.cenG)}V3.cfx=[];V3.cluz=0;V3.cenG=new THREE.Group();V3.sc.add(V3.cenG);
 const A=CENATM[k];V3.sc.fog.color.set(A.fog);V3.sc.fog.density=A.d;V3.p1.color.set(A.c1);V3.p2.color.set(A.c2);
 const ck='chao:'+A.chao;if(!V3.tex[ck])V3.tex[ck]=txChao(A.chao);V3.chaoMat.map=V3.tex[ck];V3.chaoMat.needsUpdate=true;
 const hw=arena?(V3.vert?2.9:11.7):11.6,hd=arena?(V3.vert?11.7:2.9):7.4;
 const mw=arena&&V3.vert?11.7:hw,md=arena&&V3.vert?2.9:hd;if(arena&&V3.vert)V3.cenG.rotation.y=Math.PI/2;cenMontar(k,mw,md);try{cenExtra(k,mw,md)}catch(e){console.warn('cenExtra',e)}try{cenNovos(k,mw,md)}catch(e){console.warn('cenNovos',e)}if(cid){try{const ck=cid.ceu||'posto';CENCEU.nada=CENCEU[ck];cCeu(V3.cenG,ck);cGrama(V3.cenG,500,()=>{const x=(Math.random()-.5)*60,z=(Math.random()-.5)*44;return Math.abs(x)<12.2&&Math.abs(z)<7.8?null:[x,z]},cid.chao||['#3a3a22','#4a4626','#2a2a1a'],.55,.7)}catch(e){console.warn('cidCeu',e)}}v3SomColeta();{const sg=V3.csig,G=V3.cenG;const f=()=>{if(V3.csig!==sg||V3.cenG!==G)return;try{cenPecas(k,mw,md)}catch(e){console.warn('cenPecas',e)}v3SomColeta()};if(V3.glb)f();else glbCarregar().then(L=>{if(L)f()})}
 V3.cenG.traverse(o=>{if(o.isMesh&&o.material&&o.material.map&&!o.material.transparent)o.receiveShadow=true})}
/* ===== peças 3D modeladas no Blender (m3d/pecas.glb, comprimido com meshopt) ===== */
function glbCarregar(){if(V3.glbP)return V3.glbP;V3.glbP=new Promise(res=>{const add=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
 (THREE.GLTFLoader?Promise.resolve():add('../vendor/three128/GLTFLoader.js')).then(()=>window.MeshoptDecoder?0:add('m3d/meshopt.js')).then(()=>MeshoptDecoder.ready).then(()=>{
  new THREE.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('m3d/pecas.glb',gl=>{const L={};gl.scene.children.slice().forEach(o=>{o.traverse(m=>{m.userData.shared=true;if(m.isMesh){m.castShadow=!V3.fraco;m.receiveShadow=!V3.fraco;const mt=m.material;if(mt.name==='luz_vermelha')V3.glbLuz=mt;if(/vitral|janela|neon|vela/.test(mt.name))mt.emissiveIntensity=1.4}});L[o.name]=o});V3.glb=L;res(L)},undefined,e=>{console.warn('pecas',e);res(null)})}).catch(e=>{console.warn('pecas',e);res(null)})});return V3.glbP}
function gP(g,nome,x,z,ry=0,s=1,y=0){const L=V3.glb;if(!L||!L[nome])return null;const o=L[nome].clone();o.position.set(x,y,z);o.rotation.y=ry;if(s!==1)o.scale.setScalar(s);g.add(o);return o}
function v3SomColeta(){V3.cenG.updateMatrixWorld(true);const sp=[],wv=new THREE.Vector3();V3.cenG.traverse(o=>{if(o.userData&&o.userData.somT){o.getWorldPosition(wv);sp.push({t:o.userData.somT,p:[+wv.x.toFixed(2),+wv.y.toFixed(2),+wv.z.toFixed(2)]})}});V3.somLista=sp;V3.somKey=''}
/* lâmpadas penduradas num fio */
function cLampadas(g,a,b,n,cores,cai=.9){cFio(g,a,b,cai,'#111');const geo=new THREE.SphereGeometry(.09,6,5);for(let i=1;i<n;i++){const t=i/n;const c=cores[i%cores.length];const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c}));m.position.set(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*cai-.1,a[2]+(b[2]-a[2])*t);g.add(m);if(i%3===0)cBrilho(g,c,m.position.x,m.position.y,m.position.z,.9,.45)}}
/* água escura com ondinhas */
function cAgua(g,z0,W,D,cor='#071824'){const [c,x]=v3Canvas(256,256);x.fillStyle=cor;x.fillRect(0,0,256,256);for(let i=0;i<260;i++){x.strokeStyle=`rgba(${120+Math.random()*80|0},${190+Math.random()*60|0},255,${.04+Math.random()*.08})`;x.lineWidth=1+Math.random();const y=Math.random()*256,xx=Math.random()*256;x.beginPath();x.moveTo(xx,y);x.quadraticCurveTo(xx+8,y-2,xx+18+Math.random()*14,y);x.stroke()}
 const t=cTx(c,W/10,D/10);const m=new THREE.MeshStandardMaterial({map:t,color:'#9ab',roughness:.12,metalness:.55,emissive:'#02070c',emissiveIntensity:1});const p=new THREE.Mesh(new THREE.PlaneGeometry(W,D),m);p.rotation.x=-Math.PI/2;p.position.set(0,.04,z0-D/2);p.receiveShadow=true;g.add(p);
 p.userData.tick=(tt,dt)=>{t.offset.x=Math.sin(tt*.15)*.08;t.offset.y=(tt*.025)%1};V3.cfx.push(p);return p}
/* cenários novos: parte feita na hora (o resto chega com as peças) */
function cenNovos(k,hw,hd){const g=V3.cenG;const R=v3Rng('nv'+k);const B=hd+1.6;const W=hw*2+30,D=hd*2+30;const F=hd+2.6;
 const fora=(x,z)=>Math.abs(x)<hw+1.2&&Math.abs(z)<hd+1.2;const pt=(zmin,zmax,xs=hw+12)=>()=>{for(let t=0;t<14;t++){const x=(R()-.5)*xs*2,z=zmin+R()*(zmax-zmin);if(!fora(x,z))return [x,z]}return null};
 if(k==='porto'){const zq=-(B+2);cSkyline(g,hd+55,70,'porsk','#29d8ff');cAgua(g,zq,170,80);
  bx(g,W+40,.5,1.1,m3('#3a3640',{roughness:.95}),0,.25,zq+.4);for(let x=-hw-6;x<=hw+6;x+=4.5){cy(g,.22,.28,.5,m3('#18161c',{metalness:.5}),x,.55,zq+.6,10)}
  cDecais(g,[['oleo',10,1.4,3],['rach',12,1.6,3.4],['poca',6,1.4,2.6,'#29d8ff'],['mancha',8,2,4],['listra',4,1.6,2.4]],R,hw,hd,[18,B,11]);
  [[-(hw+3),hd+2.5],[hw+3.5,hd+3]].forEach(([x,z],i)=>{cPalete(g,x,z,R()*.6,2+i);cPapelao(g,x+1.4,z+.4,R,3)});cBarril(g,-(hw+2.2),-2,'rust',true);cBarril(g,hw+2.4,1,'#2a6a8a',false);
  cPosteMadeira(g,-(hw+3),zq+1.2,7);cPosteMadeira(g,hw+3,zq+1.2,7);cLuminaria(g,-(hw+3),5.6,zq+1.2,'#bfe8ff');cLuminaria(g,hw+3,5.6,zq+1.2,'#bfe8ff');
  cPassaros(g,13,12,7,'#c8ccd6');cNevoaBaixa(g,'#3a5a7a',10,W,D,R,.16,hw,hd);cCinzas(g,'#9ad8ff',90,W,12,D,.06,.15,.4);
  for(let i=0;i<5;i++)cBrilho(g,i%2?'#29d8ff':'#ff7a2a',(R()-.5)*60,.1,zq-10-R()*30,4,.25);return true}
 if(k==='mercado'){cSkyline(g,hd+30,44,'mksk','#ffb050');
  cDecais(g,[['papel',14,1,2],['mancha',10,2,4],['poca',5,1.4,2.4,'#ffb020'],['rach',8,1.6,3],['tag',4,1.2,1.8,'#ff3d8b'],['folhas',8,1.2,2.4]],R,hw,hd,[18,B+6,11]);
  const L=['#ffb020','#ff3d8b','#ffe0a0','#3dff7a'];[-hw-3,hw+3].forEach(x=>cPosteMadeira(g,x,-(B+3),6.5));cLampadas(g,[-hw-3,5.6,-(B+3)],[hw+3,5.6,-(B+3)],22,L,1.2);
  cLampadas(g,[-hw-3,5.6,-(B+3)],[-hw-2.6,4.8,hd+3],16,L,.8);cLampadas(g,[hw+3,5.6,-(B+3)],[hw+2.6,4.8,hd+3],16,L,.8);
  cNeon(g,'FEIRA','#ffb020',-5,5.2,-(B+7.5),0,3.4,false);cNeon(g,'24H','#ff3d8b',9,4.4,-(B+8),-.2,2,true);
  frente((x,z,i)=>{if(i%3===0)cPapelao(g,x,z,R,3);else if(i%3===1)cGarrafas(g,x,z,R,6);else cCarrinho(g,x,z,R()*6,R()<.5)});
  cGato(g,hw+1.8,hd+2.2,-.6);cBarril(g,-(hw+2.3),hd+1.5,'rust',true);cFumaca(g,hw+2.4,1.6,-(B+1.6),.6,'#6a6070');cCinzas(g,'#ffd8a0',60,W,10,D,.05,.12,.35);cNevoaBaixa(g,'#6a3a5a',7,W,D,R,.1,hw,hd);return true}
 if(k==='igreja'){
  cDecais(g,[['rach',18,1.6,3.6],['musgo',16,1.2,2.6],['folhas',14,1.2,2.4],['cinza',6,1.6,2.4],['mancha',8,2,4],['papel',4,1,1.6]],R,hw,hd,[18,B+6,11]);
  cGrama(g,420,pt(-(B+6),hd+10),['#2a3a22','#3a4a26','#1f2a1a'],.5,.6);
  const zA=-(B-.4);if(V3.cluz<6){V3.cluz++;const l=new THREE.PointLight('#ffa040',1.8,12,2);l.position.set(0,1.8,zA+1);l.userData.tick=t=>{l.intensity=1.6+Math.sin(t*9)*.15+Math.sin(t*23)*.08};g.add(l);V3.cfx.push(l)}
  cBrilho(g,'#ffa040',0,1.4,zA,4,.5);somPt(g,'fogo',0,1,zA);
  cRaio(g,'#c9a0ff',-5,-2,2.6,18,.05,.12);cRaio(g,'#ffd8a0',4,1,2.2,18,.045,.1);cRaio(g,'#c9a0ff',1,-6,3,18,.04,.15);
  cCinzas(g,'#e8d8ff',120,W,14,D,.05,.08,.45);cPassaros(g,15,10,6);cNevoaBaixa(g,'#4a3a6a',9,W,D,R,.13,hw,hd);
  [[-6,-(B+2.4)],[7,-(B+2.4)]].forEach(([x,z])=>somPt(g,'gota',x,5,z));return true}
 if(k==='torre'){cSkyline(g,hd+45,60,'trsk','#ff6a6a');
  cDecais(g,[['pneu',8,1.6,2.4],['rach',10,1.6,3.4],['oleo',6,1.4,2.6],['mancha',10,2,4],['cinza',5,1.6,2.4]],R,hw,hd,[18,B+8,11]);
  cGrama(g,900,pt(-(B+16),hd+12),['#3a3a22','#4a4626','#2a2a1a','#5a4a2a'],.65,.75);
  cPosteMadeira(g,hw+4,hd+2,7);cPosteMadeira(g,hw+8,-(B+2),7);cFio(g,[hw+4,6.6,hd+2],[hw+8,6.6,-(B+2)],.7);cFio(g,[hw+8,6.6,-(B+2)],[6,3.2,-(B+3.5)],.5);
  cCarro(g,-(hw+4.5),hd+2.5,.7,{queimado:true});cPneus(g,-(hw+2.4),hd+3.6,4);cBarril(g,hw+2.3,hd+1.8,'rust',true);
  cFaiscas(g,10,1.2,-(B+3),'#ffd28a');somPt(g,'maquina',10,1,-(B+3));cCinzas(g,'#ffb0a0',70,W,12,D,.06,.25,.4);cNevoaBaixa(g,'#5a2a3a',8,W,D,R,.12,hw,hd);cPassaros(g,22,8,5);return true}
 function frente(f){const xs=[];for(let x=-hw-2;x<=hw+2;x+=(hw*2+4)/6)xs.push(x);return xs.map((x,i)=>f(x+(R()-.5)*1.8,F+.6+R()*3.2,i))}
 return false}
/* peças do Blender em cada cenário (chegam alguns instantes depois) */
function cenPecas(k,hw,hd){const g=V3.cenG;const R=v3Rng('pc'+k);const B=hd+1.6;const F=hd+2.6;const P=(n,x,z,ry=0,s=1,y=0)=>gP(g,n,x,z,ry,s,y);const PI=Math.PI;
 if(k==='ruinas'){P('predio_a',-16,-(B+13),.25);P('predio_b',15,-(B+15),-.3);P('arvore_morta_a',hw+8,hd+1,0,.9);P('carro_verm',-(hw+5),hd+1.5,.9);P('caixa_dagua',3,-(B+22),.4)}
 if(k==='floresta'){for(let i=0;i<12;i++){const a=-PI*.9+i/11*PI*.8+(R()-.5)*.15,r=22+R()*10;P('pinheiro',Math.cos(a)*r*1.2,Math.sin(a)*r*.8-4,R()*6,1+R()*.6)}P('arvore_morta_b',-(hw+6),-(B+2),.3,.9);P('arvore_morta_a',hw+7,hd+2,1.2,.8)}
 if(k==='ferro'){P('onibus',-(hw+7),-5,1.3);P('picape_guerra',hw+6,-(B+2),-.6);P('conteiner_v',-4,-(B+9),.08);P('conteiner_g',-4.3,-(B+9),-.04,1,2.6);P('carro_azul',8,-(B+8),.5)}
 if(k==='beco'){P('predio_b',-11,-(B+9));P('predio_a',9,-(B+10),-.1);P('barraco_b',hw+5,-3,-PI/2)}
 if(k==='fabrica'){P('caixa_dagua',-(hw+8),-(B+6),.3);P('conteiner_a',11,-(B+8),.1);P('conteiner_g',hw+6,3,PI/2)}
 if(k==='posto'){P('picape_guerra',-(hw+6),hd+2,.5);P('caixa_dagua',17,-(B+16));P('arvore_morta_b',-(hw+9),-1,0,1.1);P('onibus',-16,-(B+14),.3)}
 if(k==='viaduto'){P('barraco_a',-(hw+5),-2,PI/2);P('barraco_b',hw+5,1,-PI/2);P('onibus',12,-(B+12),.4)}
 if(k==='porto'){const zq=-(B+2);P('guindaste',-8,zq-1.5,-PI/2);const nv=P('navio',11,-(B+17),.35,1,-1.6);if(nv)nv.rotation.z=.06;
  P('pier',4,zq-4,PI/2,1,.45);P('pier',4,zq-11.6,PI/2,1,.45);P('bote',-1.5,zq-8,.6,1,-.25);P('bote',15,zq-6,2.2,1,-.25);
  P('conteiner_v',hw+5,-3,PI/2);P('conteiner_a',hw+5.1,-3.3,PI/2+.05,1,2.6);P('conteiner_g',hw+5,3.6,PI/2);P('conteiner_a',-(hw+5),2,PI/2);P('conteiner_g',-(hw+8.5),-1,PI/2+.1);
  P('picape_guerra',-(hw+4),hd+3.5,.7);P('predio_b',-(hw+16),-4,PI/2)}
 if(k==='mercado'){[-10,-6,-2,2,6,10].forEach((x,i)=>P(i%2?'barraca_b':'barraca_a',x,-(B+1.4),(R()-.5)*.12));[-4,1,5].forEach((z,i)=>{P(i%2?'barraca_a':'barraca_b',-(hw+2.6),z,PI/2);P(i%2?'barraca_b':'barraca_a',hw+2.6,z-1,-PI/2)});
  P('predio_a',-8,-(B+12));P('predio_b',6,-(B+11),.1);P('predio_a',19,-(B+8),-.5);P('barraco_a',-(hw+7),hd+2,.4);P('carro_azul',hw+6,hd+3,-.6)}
 if(k==='igreja'){const xw=hw+2.4;[-6,0,6].forEach((z,i)=>{P('igreja_parede',-xw,z,PI/2);if(i!==2)P('igreja_parede',xw,z,-PI/2)});
  P('igreja_fachada',0,-(B+1.6));P('igreja_parede',-9.4,-(B+1.6));P('igreja_parede',9.4,-(B+1.6));P('igreja_torre',hw+6,-(B+4),.15);P('altar',0,-(B-.4));
  for(let i=0;i<6;i++){const s=i%2?1:-1;P('banco_igreja',s*(hw+.9),-4+Math.floor(i/2)*4,PI/2*s+(R()-.5)*.3)}
  [[-4,F+1.2,.2],[3,F+1.8,-.4],[-9,F+.8,1.2],[8,F+2.6,.1]].forEach(([x,z,r])=>{const b=P('banco_igreja',x,z,r);if(b&&R()<.5)b.rotation.z=.25});
  P('arvore_morta_a',hw+4,5.5,0,.8);P('arvore_morta_b',-(hw+9),-(B+5),0,1.1)}
 if(k==='torre'){P('torre_radio',-5,-(B+13),.4);P('cabine',8,-(B+3.5),.15);for(let x=-hw-1;x<=hw+1;x+=3){if(Math.abs(x-8)<2.5)continue;const c=P('cerca',x,-(B+.8));if(c&&R()<.2)c.rotation.z=(R()-.5)*.5}
  for(let z=-(B-1);z<hd+2;z+=3){P('cerca',-(hw+2.4),z,PI/2);if(z<hd-2)P('cerca',hw+2.4,z,PI/2)}
  P('arvore_morta_a',hw+5,hd+3,.4);P('arvore_morta_b',-(hw+8),-(B+4));P('caixa_dagua',16,-(B+10),.3);P('carro_azul',-(hw+5),-2,1.2)}
 if(V3.glbLuz){const m=V3.glbLuz;V3.cfx.push({userData:{tick:t=>{m.emissiveIntensity=(t%1.6)<.8?2:.25}}})}}

/* ===== cidades inteiras em 3D (maquetes feitas no Blender) ===== */
const CID3D={sotero:{arq:'m3d/sotero.glb',n:'Grande Sotero',nomes:[['Praça das Três Famílias',0,0,2.3,'#ffcf5a'],['Quartel Kane',-5.4,2.5,2.1,'#7fa8ff'],['Hospital Krueger',5.4,2.5,2.4,'#3dff7a'],['Sede Sacarose',0,4.55,2.8,'#ffcf5a'],['Faculdade',6.4,-1.7,1.8,'#f3edff'],['Jardins da Elite',-6.3,-1.4,1.1,'#f3edff'],['Subúrbio',-3.2,-4.4,1.4,'#c9b4ef'],['Subúrbio',3.2,-4.4,1.4,'#c9b4ef'],['Portão Sul',0,-6.5,2.5,'#ffcf5a'],['Portão Leste',10.3,0,2.5,'#ffcf5a'],['Portão Oeste',-10.3,0,2.5,'#ffcf5a'],['Muro do Recôncavo',-6.2,5.2,2.1,'#ffcf5a'],['Desertores',9.7,-5.4,.9,'#ff9a3d']]},
 purgatorio:{arq:'m3d/purgatorio.glb',n:'Purgatório',ceu:'beco',chao:['#1e3a2e','#2a4a3a','#1a2a22'],
  nomes:[['Torre de Brumas',0,0,9.0,'#3dff7a'],['Palco de Fogo',0,-3.4,1.7,'#ff9a3d'],['Fome de Resistência',-2.3,1.15,2.4,'#ff3d8b'],['Superfície',-1.15,-5.1,.8,'#c9b4ef'],['Baixo Purgatório',3.5,-2.3,2.1,'#ff9a5a'],['Alto Purgatório',0,2.3,3.4,'#5ac8ff'],['Torre Verde',-4.7,1.15,6.1,'#3dff7a'],['Torre Azul',4.7,1.15,6.1,'#29a8ff'],['Torre Roxa',-7.3,3.4,6.1,'#c76bff'],['Torre Preta',7.3,3.4,6.1,'#ff3030'],['Cassino (Branco)',0,3.4,6.1,'#f3edff'],['Garagem',-9.7,-5.7,1.9,'#ffcf5a'],['Elevador de carga',6.0,-4.55,2.1,'#ffcf5a']],
  zonas:[["r",-10.25,-9.15,-3.96,-2.84,2.44],["r",-10.26,-9.14,-1.71,-0.59,4.27],["r",-10.37,-9.03,0.53,1.77,1.84],["r",-10.32,-9.08,2.84,3.96,1.54],["r",-7.95,-6.65,-6.25,-5.15,1.24],["r",-7.86,-6.74,-4.01,-2.79,1.84],["r",-7.95,-6.65,-1.76,-0.54,1.84],["r",-7.9,-6.7,0.56,1.74,1.84],["r",-7.88,-6.72,2.79,4.01,4.31],["r",-7.85,-6.75,5.16,6.24,1.24],["r",-5.36,-4.04,-6.23,-5.17,1.54],["r",-5.32,-4.08,-3.9,-2.9,4.43],["r",-5.28,-4.12,-1.73,-0.57,1.84],["r",-5.28,-4.12,0.53,1.77,4.93],["r",-5.29,-4.11,2.83,3.97,1.24],["r",-5.25,-4.15,5.09,6.31,2.44],["r",-2.86,-1.74,-3.92,-2.88,1.84],["r",-2.86,-1.74,-1.74,-0.56,2.44],["r",-2.87,-1.73,2.85,3.95,1.84],["r",-2.86,-1.74,5.17,6.23,1.24],["r",-0.6,0.6,-6.22,-5.18,1.84],["r",-0.64,0.64,2.81,3.99,4.27],["r",-0.59,0.59,5.08,6.32,2.44],["r",1.67,2.93,-6.21,-5.19,1.84],["r",1.67,2.93,-3.98,-2.82,1.54],["r",1.68,2.92,-1.7,-0.6,2.14],["r",1.74,2.86,0.64,1.66,1.24],["r",1.69,2.91,2.86,3.94,1.54],["r",4.12,5.28,-6.27,-5.13,1.24],["r",4.03,5.37,-3.97,-2.83,4.99],["r",4.06,5.34,-1.7,-0.6,1.84],["r",4.15,5.25,0.56,1.74,4.62],["r",4.11,5.29,2.85,3.95,1.84],["r",4.05,5.35,5.19,6.21,2.14],["r",6.68,7.92,-3.99,-2.81,1.24],["r",6.65,7.95,-1.67,-0.63,2.14],["r",6.67,7.93,0.55,1.75,1.84],["r",6.65,7.95,2.78,4.02,4.42],["r",6.67,7.93,5.14,6.26,1.84],["r",9.15,10.25,-6.21,-5.19,2.44],["r",9.05,10.35,-4.0,-2.8,1.24],["r",9.13,10.27,-1.66,-0.64,4.32],["r",9.03,10.37,0.56,1.74,1.54],["r",9.06,10.34,2.9,3.9,1.54],["r",9.08,10.32,5.08,6.32,1.84],["r",-1.2,1.2,-1.6,1.6,1.23],["s",-9.15,-3.4,-7.86,-3.4,0.44,1.23],["s",-9.7,-2.84,-9.7,-1.71,0.44,1.53],["s",-9.7,-0.59,-9.7,0.53,0.44,1.53],["s",-6.65,-5.7,-5.36,-5.7,0.44,1.23],["s",-6.74,-3.4,-5.32,-3.4,0.44,1.53],["s",-7.3,-2.79,-7.3,-1.76,0.44,1.53],["s",-6.65,-1.15,-5.28,-1.15,0.44,1.53],["s",-7.3,-0.54,-7.3,0.56,0.44,1.23],["s",-7.3,1.74,-7.3,2.79,0.44,1.23],["s",-7.3,4.01,-7.3,5.16,0.44,1.23],["s",-6.75,5.7,-5.25,5.7,0.44,1.23],["s",-4.7,-5.17,-4.7,-3.9,0.44,1.53],["s",-4.08,-3.4,-2.86,-3.4,0.44,1.23],["s",-4.11,3.4,-2.87,3.4,0.44,1.53],["s",-4.15,5.7,-2.86,5.7,0.44,1.23],["s",-1.73,3.4,-0.64,3.4,0.44,1.53],["s",-1.74,5.7,-0.59,5.7,0.44,1.53],["s",0.6,-5.7,1.67,-5.7,0.44,1.23],["s",0.0,3.99,0.0,5.08,0.44,1.53],["s",2.93,-3.4,4.03,-3.4,0.44,1.53],["s",2.3,1.66,2.3,2.86,0.44,1.53],["s",5.37,-3.4,6.68,-3.4,0.44,1.23],["s",4.7,-2.83,4.7,-1.7,0.44,1.23],["s",5.34,-1.15,6.65,-1.15,0.44,1.23],["s",5.35,5.7,6.67,5.7,0.44,1.53],["s",7.92,-3.4,9.05,-3.4,0.44,1.23],["s",7.3,-0.63,7.3,0.55,0.44,1.23],["s",7.93,1.15,9.03,1.15,0.44,1.23],["s",9.7,-5.19,9.7,-4.0,0.44,1.53],["s",-1.2,-0.92,-1.74,-1.15,0.5,1.23],["s",1.2,-0.92,1.68,-1.15,0.5,1.23],["s",1.2,0.92,1.74,1.15,0.5,1.23],["s",-1.2,0.29,-4.12,1.01,0.52,2.4299999999999997],["s",1.2,0.29,4.15,1.01,0.52,2.4299999999999997],["s",0.0,1.2,0.0,2.81,0.52,2.4299999999999997],["s",-5.28,1.65,-6.72,2.9,0.52,2.4299999999999997],["s",5.25,1.63,6.65,2.84,0.52,2.4299999999999997],["s",-4.7,0.53,-4.7,-2.9,0.52,2.4299999999999997],["s",4.7,0.56,4.7,-2.83,0.52,2.4299999999999997],["s",-7.62,2.79,-9.41,-0.59,0.52,2.4299999999999997],["s",7.63,2.78,9.43,-0.64,0.52,2.4299999999999997],["s",-0.64,3.09,-4.12,1.43,0.52,2.4299999999999997],["r",-6.3,-5.7,-4.3,-3.7,1.23],["r",5.7,6.3,-4.3,-3.7,1.23],["r",-6.3,-5.7,4.8,5.4,1.23],["r",5.7,6.3,4.8,5.4,1.23],["r",-1.45,-0.85,-4.3,-3.7,1.23],["r",3.2,3.8,2.55,3.15,1.23],["r",-10.5,-8.899999999999999,-6.4,-5.0,1.33],["r",-3.35,-1.25,0.15,2.15,1.26],["s",-1.25,0.92,-1.2,0.92,0.5,1.23]],
  alt(x,y){let h=0;for(const z of this.zonas){if(z[0]==='r'){if(x>z[1]&&x<z[2]&&y>z[3]&&y<z[4]&&z[5]>h)h=z[5]}else{const dx=z[3]-z[1],dy=z[4]-z[2],L=dx*dx+dy*dy||1;let t=((x-z[1])*dx+(y-z[2])*dy)/L;if(t<0||t>1)continue;const px=z[1]+dx*t-x,py=z[2]+dy*t-y;if(px*px+py*py<z[5]*z[5]/4&&z[6]>h)h=z[6]}}return h}},
 fornalha:{arq:'m3d/fornalha.glb',n:'Fornalha',ceu:'posto',chao:['#5a3a22','#6a4a2a','#4a3020'],
  nomes:[['A Grande Fornalha',1.4,1.9,4.0,'#ff9a3d'],['Piscina de fundição',1.4,-2.4,.9,'#ff9a3d'],['Refinaria de Diesel',7.6,4.2,4.0,'#ffcf5a'],['Ferro-velho',-8.0,1.2,2.0,'#c9b4ef'],['Lixo de Grande Sotero',-7.4,6.3,1.4,'#f3edff'],['Fábrica de Implantes e Drives',7.2,-4.4,2.1,'#3dff7a'],['Feira de peças',-6.6,-4.6,1.1,'#ffcf5a'],['Oficina de Primeiros Socorros',-3.6,-2.6,1.2,'#29d8ff'],['Oficina de Primeiros Socorros',4.9,-.6,1.2,'#29d8ff']],
  zonas:[["s",3.6,1.9,3.53,2.47,0.55,1.22],["s",3.53,2.47,3.31,3.0,0.55,1.22],["s",3.31,3.0,2.96,3.46,0.55,1.22],["s",2.96,3.46,2.5,3.81,0.55,1.22],["s",2.5,3.81,1.97,4.03,0.55,1.22],["s",1.97,4.03,1.4,4.1,0.55,1.22],["s",1.4,4.1,0.83,4.03,0.55,1.22],["s",0.83,4.03,0.3,3.81,0.55,1.22],["s",0.3,3.81,-0.16,3.46,0.55,1.22],["s",-0.16,3.46,-0.51,3.0,0.55,1.22],["s",-0.51,3.0,-0.73,2.47,0.55,1.22],["s",-0.73,2.47,-0.8,1.9,0.55,1.22],["s",-0.8,1.9,-0.73,1.33,0.55,1.22],["s",-0.73,1.33,-0.51,0.8,0.55,1.22],["s",-0.51,0.8,-0.16,0.34,0.55,1.22],["s",-0.16,0.34,0.3,-0.01,0.55,1.22],["s",0.3,-0.01,0.83,-0.23,0.55,1.22],["s",0.83,-0.23,1.4,-0.3,0.55,1.22],["s",1.4,-0.3,1.97,-0.23,0.55,1.22],["s",1.97,-0.23,2.5,-0.01,0.55,1.22],["s",2.5,-0.01,2.96,0.34,0.55,1.22],["s",2.96,0.34,3.31,0.8,0.55,1.22],["s",3.31,0.8,3.53,1.33,0.55,1.22],["s",3.53,1.33,3.6,1.9,0.55,1.22],["s",5.6,4.6,7.3,5.0,0.42,1.4],["s",7.3,5.0,8.9,4.5,0.42,1.4],["s",5.6,4.6,6.4,2.9,0.42,1.4],["s",6.4,2.9,8.2,2.8,0.42,1.4],["s",8.2,2.8,9.9,2.6,0.42,1.4],["s",8.9,4.5,8.2,2.8,0.42,1.4],["s",-9.2,4.6,-9.2,4.6,1.76,1.05],["s",-5.6,5.2,-5.6,5.2,1.32,0.75],["s",-9.6,0.6,-9.6,0.6,1.43,0.83],["s",-6.2,1.2,-6.2,1.2,1.1,0.68],["s",-3.4,5.6,-3.4,5.6,0.99,0.52]],
  alt(x,y){let h=0;for(const z of this.zonas){if(z[0]==='r'){if(x>z[1]&&x<z[2]&&y>z[3]&&y<z[4]&&z[5]>h)h=z[5]}else{const dx=z[3]-z[1],dy=z[4]-z[2],L=dx*dx+dy*dy||1;let t=((x-z[1])*dx+(y-z[2])*dy)/L;if(t<0||t>1)continue;const px=z[1]+dx*t-x,py=z[2]+dy*t-y;if(px*px+py*py<z[5]*z[5]/4&&z[6]>h)h=z[6]}}return h}}};
function cidRotulos(k){const c=CID3D[k];if(!c)return[];const o=(vtt.cidRot&&vtt.cidRot[k])||{};return c.nomes.map((n,i)=>{const e=o[i]||{};return {i,t:(e.t!=null&&String(e.t).trim()?String(e.t):n[0]),orig:n[0],x:n[1],y:n[2],h:n[3],cor:n[4],vis:!!e.v}})}
function cidRotSet(k,i,campo,val){vtt.cidRot=vtt.cidRot||{};const o=vtt.cidRot[k]=vtt.cidRot[k]||{};const e=o[i]=o[i]||{};e[campo]=val;vttUpd=Date.now();vttSalvar()}
let cidPainel=false;
function cid3dRotulosMontar(){const g=V3.cidG;if(!g||!g.parent)return;const k=vtt.cid3d;const M=souMestreVtt();const L=cidRotulos(k).filter(r=>M||r.vis);const sig=JSON.stringify([k,M,L.map(r=>[r.t,r.vis])]);if(sig===V3.cidRotSig&&V3.cidNomes&&V3.cidNomes.parent===g){V3.cidNomes.visible=prefs.cidNomes!==false;return}V3.cidRotSig=sig;
 if(V3.cidNomes){g.remove(V3.cidNomes);V3.cidNomes.traverse(o=>{if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}})}
 const N=new THREE.Group();L.forEach(r=>{const sp=cid3dNome(r.t,r.vis?r.cor:'#8a7f9a');if(!r.vis){sp.material.opacity=.5}sp.position.set(r.x,r.h+.35,-r.y);N.add(sp)});N.visible=prefs.cidNomes!==false;g.add(N);V3.cidNomes=N}
function cidPainelHTML(){const k=vtt.cid3d;const L=cidRotulos(k);const nv=L.filter(r=>r.vis).length;
 return `<div class="cidpainel" role="region" aria-label="Lugares da cidade"><div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div><p class="kicker" style="margin:0">Lugares de ${esc(CID3D[k].n)}</p><p class="small" style="margin:2px 0 0">${nv} de ${L.length} revelados aos jogadores. Os ocultos aparecem apagados só para você.</p></div><div class="row" style="gap:6px"><button data-a="v_crtodos" data-v="1">Revelar todos</button><button data-a="v_crtodos" data-v="0">Ocultar todos</button><button class="ghost" data-a="v_crreset">Voltar aos nomes originais</button></div></div>
 <div class="cidlista">${L.map(r=>`<div class="cidli${r.vis?' on':''}"><span class="cidcor" style="background:${r.cor}"></span><input data-cr="${k}|${r.i}" value="${esc(r.t)}" placeholder="${esc(r.orig)}" aria-label="Nome do lugar ${esc(r.orig)}" maxlength="40"><button class="${r.vis?'solid':''}" data-a="v_crvis" data-k="${k}" data-i="${r.i}" aria-pressed="${r.vis}">${r.vis?'Visível':'Oculto'}</button></div>`).join('')}</div></div>`}
function cid3dAlt(x,z){const c=vtt.modo==='mapa'&&vtt.cid3d&&CID3D[vtt.cid3d];return c&&c.alt?c.alt(x,-z):0}
function cid3dCarregar(k){V3.cidP=V3.cidP||{};if(V3.cidP[k])return V3.cidP[k];const add=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
 return V3.cidP[k]=(THREE.GLTFLoader?Promise.resolve():add('../vendor/three128/GLTFLoader.js')).then(()=>window.MeshoptDecoder?0:add('m3d/meshopt.js')).then(()=>MeshoptDecoder.ready).then(()=>new Promise(res=>{
  new THREE.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(CID3D[k].arq,gl=>{gl.scene.traverse(m=>{m.userData.shared=true;if(m.isMesh){m.castShadow=!V3.fraco&&!/chao/.test(m.name);m.receiveShadow=!V3.fraco;const mt=m.material;if(mt.emissive&&mt.emissive.getHex())mt.emissiveIntensity=1.8;if(mt.transparent){m.castShadow=false;m.receiveShadow=false;mt.depthWrite=false;m.renderOrder=3}}});res(gl.scene)},undefined,e=>{console.warn('cidade',e);res(null)})})).catch(e=>{console.warn('cidade',e);V3.cidP[k]=null;return null})}
function cid3dNome(txt,cor){const [c,x]=v3Canvas(512,96);let fs=44;x.font='800 44px Archivo, sans-serif';while(x.measureText(txt).width>450&&fs>24){fs-=2;x.font='800 '+fs+'px Archivo, sans-serif'}const w=Math.min(500,x.measureText(txt).width+44);x.fillStyle='rgba(12,7,18,.82)';x.beginPath();x.roundRect?x.roundRect((512-w)/2,14,w,68,34):x.rect((512-w)/2,14,w,68);x.fill();x.strokeStyle=cor;x.lineWidth=4;x.stroke();x.fillStyle=cor;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,256,50);
 const t=cTx(c);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));sp.scale.set(3.4,.64,1);sp.renderOrder=5;return sp}
function cid3dMontar(){const k=vtt.cid3d;if(!k||!CID3D[k]||vtt.modo!=='mapa')return;const sig=V3.sig;cid3dCarregar(k).then(sc=>{if(!sc||V3.sig!==sig||vtt.cid3d!==k)return;const g=new THREE.Group();g.add(sc.clone());g.position.y=.51;
  V3.cidG=g;V3.cidNomes=null;if(V3.mapa)V3.mapa.visible=false;V3.cidRotSig='';V3.world.add(g);cid3dRotulosMontar();const an=[];g.children[0].traverse(o=>{const u=o.userData;if(u&&u.d&&u.per)an.push([o,o.position.clone(),u.d,u.per,u.fase||0,u.r||0,o.rotation.y,u.sobe,u.pul||0,o.scale.clone(),u.pisca])});V3.cfx=(V3.cfx||[]).filter(f=>!(f.userData&&f.userData.cid));if(an.length)V3.cfx.push({userData:{cid:1,tick:t0=>{if(!g.parent)return;const t=V3.tFix!=null?V3.tFix:t0;an.forEach(([o,b,d,per,f,r,ry,sobe,pul,sc,pis])=>{if(pis){o.visible=Math.sin(t*11+f*40)+Math.sin(t*6.3+f*13)>-1.3;return}const c=((t/per+f)%1);if(pul){const q=1+pul*Math.sin(t*9+f*20)*Math.sin(t*5.3+f*7);o.scale.set(sc.x*(1-pul*.3+q*.3),sc.y*q,sc.z*(1-pul*.3+q*.3));return}const s=sobe?c:c<.4?(1-Math.cos(c/.4*Math.PI))/2:c<.5?1:c<.9?(1+Math.cos((c-.5)/.4*Math.PI))/2:0;o.position.set(b.x+d[0]*s,b.y+d[1]*s,b.z+d[2]*s);if(r)o.rotation.y=ry+r*s})}}})})}
/* ================== CINEMÁTICA DAS CIDADES ================== */
const CINE={purgatorio:{mus:'neon',tomadas:[
 {d:9,p:[[-26,17,26],[-17,11,18],[-11,7.5,12.5]],a:[[0,4,0],[0,3.4,0],[0,3,0]],k:'Baía Estilhaço',t:'PURGATÓRIO',tit:1},
 {d:7,p:[[-11.5,1.0,2.3],[-4,1.05,2.3],[3.5,1.15,2.25]],a:[[-7,1.2,2.3],[1,1.3,2.3],[8,1.4,2.2]]},
 {d:8,p:[[2.4,.95,6.9],[2.6,2.4,6.6],[2.8,4.2,6.3]],a:[[6,1.0,4.55],[6,2.2,4.55],[5.6,3.9,4.3]]},
 {d:7.5,p:[[3.5,2.0,7.2],[3.5,2.2,2.2],[3.4,2.6,-2.6]],a:[[3.5,2.0,2.6],[3.5,2.4,-2.4],[3.0,3.2,-7]]},
 {d:7.5,p:[[-9.4,6.0,6.4],[-6.6,7.0,2.2],[-3.4,7.8,-2.6]],a:[[-4.7,4.6,-1.15],[-1.8,5.0,-2.6],[0,5.4,-3.6]]},
 {d:8,orb:{c:[0,5.2,0],r:[7.2,5.6],h:[6.6,9.4],a:[.9,2.3]}},
 {d:6.5,p:[[1.15,1.7,8.2],[1.25,1.35,6.1],[1.3,1.25,5.0]],a:[[.4,1.0,3.6],[.1,.9,3.4],[-.2,.85,3.3]]},
 {d:9,p:[[1.5,3.4,5.5],[7,8.5,14],[15,15,23]],a:[[0,2.6,0],[0,3.2,0],[0,3.6,0]],k:'Baía Estilhaço',t:'PURGATÓRIO',tit:1}
]}};
let cineVisto='';
function cineAviso(){const c=vtt.cine;if(!c||!c.id||c.id===cineVisto||V3.cine||souMestreVtt())return;if(Math.abs(Date.now()-(c.em||0))>600000||!CINE[c.k]){cineVisto=c.id;return}
 let el=$('#cine');if(!el){el=document.createElement('div');el.id='cine';document.body.append(el)}if(el.className)return;
 el.className='convite';el.innerHTML=`<div class="cineconv" role="dialog" aria-modal="true" aria-labelledby="cinec"><p class="momk">O mestre quer mostrar uma coisa</p><h2 id="cinec" class="momh">${esc((CID3D[c.k]||{}).n||'')}</h2><p class="momsub">Uma prévia da cidade, em tela cheia, com som.</p><div class="vbar" style="justify-content:center;margin-top:18px"><button class="solid" id="cineok">▶ Assistir</button><button id="cineno">Agora não</button></div></div>`;
 const fim=()=>{cineVisto=c.id;el.className='';el.innerHTML=''};
 $('#cineno').addEventListener('click',fim);$('#cineok').addEventListener('click',()=>{fim();cineIniciar(c.k)});setTimeout(()=>{const b=$('#cineok');if(b)b.focus()},50)}
function cineIniciar(k,n){const C=CINE[k];if(!C||V3.cine)return;
 if(V3.lib===-1){toast('Este aparelho não conseguiu abrir o 3D.');return}
 if(!window.THREE||!THREE.OrbitControls){v3Carregar();if((n||0)<60)setTimeout(()=>cineIniciar(k,(n||0)+1),300);return}
 if(!V3.R&&!v3Init())return;
 let el=$('#cine');if(!el){el=document.createElement('div');el.id='cine';document.body.append(el)}
 el.className='on';el.innerHTML=`<div class="cinehost" id="cinehost"></div><div class="cinebar cb1"></div><div class="cinebar cb2"></div><div class="cinesomb"></div><div class="cinefade" id="cinefade"></div><div class="cinetx" id="cinetx" aria-live="polite"></div><p class="cinecar" id="cinecar">Carregando a cidade…</p><button class="cinepular" id="cinepular">Pular ›</button>`;
 const host=$('#cinehost');const luz=new THREE.HemisphereLight('#ffe6f4','#6a5480',1.25);V3.sc.add(luz);V3.cine={k,C,t:-1,i:-1,fov:V3.cam.fov,espera:0,vis:[],luz,exp:V3.R.toneMappingExposure,den:V3.sc.fog.density};V3.R.toneMappingExposure=1.6;V3.sc.fog.density*=.4;
 host.prepend(V3.R.domElement);if(V3.host)V3.ro.unobserve(V3.host);V3.host=host;V3.ro.observe(host);v3Tamanho();v3Sync();
 if(!V3.loopOn){V3.loopOn=true;V3.R.setAnimationLoop(v3Quadro)}
 $('#cinepular').addEventListener('click',cineFim);setTimeout(()=>{const b=$('#cinepular');if(b)b.focus()},60);
 if(prefs.som){const E=aud();if(E){E.musica.params.intensidade.value=.9;E.musica.tocar(C.mus);E.musica.abafar(false)}}}
function cineEsconde(o){if(o&&o.visible){o.visible=false;V3.cine.vis.push(o)}}
function cineTomada(tm,u){const T=THREE;const e=u*u*(3-2*u)*.6+u*.4;
 if(tm.orb){const o=tm.orb,a=o.a[0]+(o.a[1]-o.a[0])*e,r=o.r[0]+(o.r[1]-o.r[0])*e,h=o.h[0]+(o.h[1]-o.h[0])*e;return[new T.Vector3(o.c[0]+Math.cos(a)*r,h,o.c[2]+Math.sin(a)*r),new T.Vector3(o.c[0],o.c[1]+(h-o.h[0])*.35,o.c[2])]}
 if(!tm.cp){tm.cp=new T.CatmullRomCurve3(tm.p.map(v=>new T.Vector3(...v)));tm.ca=new T.CatmullRomCurve3(tm.a.map(v=>new T.Vector3(...v)))}
 return[tm.cp.getPoint(e),tm.ca.getPoint(e)]}
function cineQuadro(dt){const c=V3.cine;const g=V3.cidG;
 Object.values(V3.toks||{}).forEach(cineEsconde);cineEsconde(V3.cidNomes);cineEsconde(V3.fog);
 const fd=$('#cinefade');if(!fd){cineFim();return}
 if(c.t<0){c.espera+=dt;if(g&&g.parent&&vtt.cid3d===c.k){c.t=0;const cr=$('#cinecar');if(cr)cr.remove()}else{if(c.espera>25){toast('Não consegui abrir a cidade em 3D.');cineFim()}return}}
 c.t+=V3.cineDt!=null?V3.cineDt:dt;const L=c.C.tomadas;let t=c.t,i=0;while(i<L.length&&t>L[i].d){t-=L[i].d;i++}
 if(i>=L.length){fd.style.opacity=1;if(t>1.2)cineFim();return}
 const tm=L[i];if(i!==c.i){c.i=i;cineLegenda(tm);V3.cam.fov=tm.tit?46:50;V3.cam.updateProjectionMatrix()}
 const [p,a]=cineTomada(tm,t/tm.d);V3.cam.position.copy(V3.world.localToWorld(p));V3.cam.lookAt(V3.world.localToWorld(a));
 const fin=i?.45:1.6,fout=i===L.length-1?1.2:.4;fd.style.opacity=Math.max(0,1-t/fin,(t-(tm.d-fout))/fout).toFixed(3)}
function cineLegenda(tm){const el=$('#cinetx');if(!el)return;if(!tm.t){el.className='cinetx';el.innerHTML='';return}el.className='cinetx'+(tm.tit?' tit':'')+((tm.t||'').length>14?' longo':'');el.innerHTML=`<p class="cinek">${esc(tm.k)}</p><h2 class="cinet">${esc(tm.t)}</h2>${tm.s?`<p class="cines">${esc(tm.s)}</p>`:''}`;void el.offsetWidth;el.classList.add('on')}
function cineFim(){const c=V3.cine;if(!c)return;V3.cine=null;c.vis.forEach(o=>o.visible=true);V3.sc.remove(c.luz);V3.R.toneMappingExposure=c.exp;V3.sc.fog.density=c.den;if(V3.cam){V3.cam.fov=c.fov;V3.cam.updateProjectionMatrix()}
 if(V3.host)V3.ro.unobserve(V3.host);V3.host=null;if(V3.R)V3.R.domElement.remove();
 const el=$('#cine');if(el){el.className='';el.innerHTML=''}
 musSync();v3Montar();if(V3.host)v3Enquadrar(true)}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&V3.cine){e.preventDefault();cineFim()}});
function cenBarHTML(M){const k=cenAtual();return `<div class="v3cen">${M?`<span>Cenário</span>${Object.entries(CENS).map(([c,[n,d]])=>`<button class="${c===k?'on':''}" data-a="v_cen" data-k="${c}" aria-pressed="${c===k}" title="${esc(d)}">${esc(n)}</button>`).join('')}`:`<span>Cenário</span><b>${esc(CENS[k][0])}</b><i>${esc(CENS[k][1])}</i>`}${k!=='nada'?`<button class="v3som${prefs.somCena!==false?' on':''}" data-a="v_cenSom" aria-pressed="${prefs.somCena!==false}" title="Sons do lugar em 3D: mudam conforme você gira a câmera">${prefs.somCena!==false?'Som do lugar: ligado':'Som do lugar: desligado'}</button>`:''}</div>`}

/* ================== JORNADA (caminhada entre cidades) ================== */
const JCID={sotero:[1180,215],zona:[150,150],floresta:[930,410],fornalha:[1305,470],praga:[1215,640],purgatorio:[905,790],beira:[575,870]};
const TERR={cidade:['Periferia','▦','#ff3d8b','beco'],ruinas:['Ruínas','▙','#c9b4ef','ruinas'],estrada:['Estrada morta','═','#ffd23f','posto'],floresta:['Floresta','♣','#3dff7a','floresta'],cinzas:['Zona morta','✶','#ff9a3d','ruinas'],pantano:['Pântano','≋','#9dff3d','floresta'],costa:['Costa','〰','#29d8ff','ruinas'],tenebra:['Névoa de Tenebra','◉','#c76bff','ruinas']};
const JDUR=[[60000,'1 min'],[180000,'3 min'],[300000,'5 min'],[600000,'10 min'],[1200000,'20 min']];
function jorBase(){return {de:'purgatorio',para:'praga',via:'',seg:null,dias:2,dur:180000,p0:0,t0:0,run:false,fim:false}}
function jorG(){if(!vtt.jor||typeof vtt.jor!=='object')vtt.jor=jorBase();return vtt.jor}
function jorKeys(j){return [j.de,j.via,j.para].filter((k,i,a)=>k&&JCID[k]&&a.indexOf(k)===i)}
function jorPoly(j){const P=jorKeys(j).map(k=>JCID[k]);const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return {P,cum,len:cum[cum.length-1]||1}}
function jorPonto(j,p){const {P,cum,len}=jorPoly(j);if(P.length<2)return P[0]||[700,500];const d=Math.max(0,Math.min(1,p))*len;let i=1;while(i<P.length-1&&cum[i]<d)i++;const a=P[i-1],b=P[i],t=(d-cum[i-1])/((cum[i]-cum[i-1])||1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function jorProg(j=jorG()){return j.run?Math.min(1,(+j.p0||0)+(Date.now()-(+j.t0||0))/Math.max(10000,+j.dur||180000)):Math.min(1,+j.p0||0)}
const JTB=[[420,200,40],[1010,250,34],[1300,600,38],[760,930,30],[300,960,26],[1110,560,28],[560,340,30]];
const JES=[[1110,310,950,395],[915,455,905,730],[860,830,625,868],[1260,290,1320,425],[965,785,1170,660],[1300,520,1250,610]];
const JRU=[[530,270],[557,280],[790,190],[437,400],[1049,455],[709,800],[1125,385]];
function jSegD(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1;const t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-x1-dx*t,py-y1-dy*t)}
function jorClassif(x,y){const D=(a,b)=>Math.hypot(x-a,y-b);
 if(D(150,120)<320)return 'cinzas';if(JTB.some(([a,b,r])=>D(a,b)<r+12))return 'tenebra';if(D(1215,640)<115)return 'pantano';
 for(let t=0;t<=1;t+=.05)if(D(820+t*380,520+Math.sin(t*3.2)*70)<72)return 'floresta';if(x>790&&x<900&&y>430&&y<650)return 'floresta';
 if(JES.some(s=>jSegD(x,y,...s)<34))return 'estrada';if(y>840||D(575,870)<130)return 'costa';return 'ruinas'}
const JCIDT={zona:'cinzas',praga:'pantano',floresta:'floresta'};
function jorAuto(j){const ks=jorKeys(j);if(ks.length<2)return [{t:'ruinas',w:1}];const N=48,arr=[];
 for(let i=0;i<=N;i++){const p=i/N;const [x,y]=jorPonto(j,p);let t=jorClassif(x,y);if(i<4)t=JCIDT[ks[0]]||'cidade';if(i>N-4)t=JCIDT[ks[ks.length-1]]||'cidade';
  if(ks.length===3){const [vx,vy]=JCID[ks[1]];if(Math.hypot(x-vx,y-vy)<60)t=JCIDT[ks[1]]||'cidade'}arr.push(t)}
 const runs=[];arr.forEach(t=>{const l=runs[runs.length-1];if(l&&l.t===t)l.w++;else runs.push({t,w:1})});
 for(let k=0;k<3;k++)for(let i=runs.length-1;i>=0;i--){if(runs[i].w<3&&runs.length>2){const n=runs[i-1]||runs[i+1];n.w+=runs[i].w;runs.splice(i,1)}}
 const out=[];runs.forEach(r=>{const l=out[out.length-1];if(l&&l.t===r.t)l.w+=r.w;else out.push({t:r.t,w:r.w})});return out}
function jorSegs(j=jorG()){return Array.isArray(j.seg)&&j.seg.length?j.seg:jorAuto(j)}
function jorTerrEm(j,p){const S=jorSegs(j);const tot=S.reduce((a,s)=>a+(+s.w||1),0);let acc=0;for(const s of S){acc+=(+s.w||1)/tot;if(p<=acc+1e-9)return TERR[s.t]?s.t:'ruinas'}const l=S[S.length-1];return TERR[l.t]?l.t:'ruinas'}
const JPER=['manhã','tarde','anoitecer','noite'];
function jorDia(j,p){const d=Math.max(1,+j.dias||1);const x=Math.min(d-1e-6,p*d);const f=x%1;return [Math.floor(x)+1,d,JPER[f<.3?0:f<.6?1:f<.8?2:3]]}
function jorStat(j,p){return j.fim||p>=1?'Chegaram':j.run?'Caminhando':p>0?'Parados':'Prontos para partir'}
const cidN=k=>(CIDADES[k]||{}).n||k;
function jorHudHTML(ctl){const j=jorG();const p=jorProg(j);const S=jorSegs(j);const t=jorTerrEm(j,p);const [d,D,per]=jorDia(j,p);
 return `<div class="jhud" aria-live="polite"><div class="jtop"><b>${esc(cidN(jorKeys(j)[0]||''))}</b><span class="jarr" aria-hidden="true">→</span>${j.via&&j.via!==j.de&&j.via!==j.para?`<span class="jvia">${esc(cidN(j.via))}</span><span class="jarr" aria-hidden="true">→</span>`:''}<b>${esc(cidN(j.para))}</b><span class="jdia">Dia ${d} de ${D} · ${per}</span></div>
 <div class="jbar">${S.map(s=>`<i style="flex:${+s.w||1};background:${(TERR[s.t]||TERR.ruinas)[2]}" title="${esc((TERR[s.t]||TERR.ruinas)[0])}"></i>`).join('')}<span class="jpin" style="left:${(p*100).toFixed(2)}%"></span></div>
 <div class="jter"><em style="color:${TERR[t][2]}">${TERR[t][1]}</em> <span class="jtn">${esc(TERR[t][0])}</span><span class="jstat${j.run&&p<1?' on':''}">${jorStat(j,p)}</span></div>${ctl&&souMestreVtt()?`<div class="jhb">${j.run&&p<1?`<button class="solid" data-a="v_jpausa">⏸ Pausar</button>`:`<button class="solid" data-a="v_jgo">${p>=1?'↻ De novo':p>0?'▶ Continuar':'▶ Começar'}</button>`}<button class="red" data-a="v_jenc">⚔ Encontro</button><button class="ghost" data-a="v_jcfg">Trilha</button></div>`:''}</div>`}
function jorMapaSVG(px,cls=''){const j=jorG();const p=jorProg(j);const {P}=jorPoly(j);const [mx,my]=jorPonto(j,p);
 let svg=baiaSVG(px,'').replace(/ tabindex="0" role="button"/g,'');const rota=P.length>1?`<polyline class="jline" points="${P.map(q=>q.join(' ')).join(',')}"/><polyline class="jline2" points="${P.map(q=>q.join(' ')).join(',')}"/>${P.map((q,i)=>`<circle class="jstop" cx="${q[0]}" cy="${q[1]}" r="${i===0||i===P.length-1?16:11}"/>`).join('')}<g class="jmk" transform="translate(${mx.toFixed(1)} ${my.toFixed(1)})"><circle r="30" class="jmkr"/><circle r="13" fill="#3dff7a" stroke="#000" stroke-width="4"/></g>`:'';
 const i=svg.lastIndexOf('</svg>');svg=svg.slice(0,i)+rota+svg.slice(i);return `<div class="jmapa ${cls}">${svg}</div>`}
function jor2dHTML(){const T=todosToks().filter(t=>!escondido(t));return `<div class="jor2d">${jorMapaSVG('j2')}${jorHudHTML(true)}<div class="jgrupo">${T.length?T.map(t=>tokHTML(t)).join(''):'<span class="small">Ponha os tokens do grupo no tabuleiro para eles aparecerem na caminhada.</span>'}</div></div>`}
function jorPainelHTML(M){const j=jorG();const p=jorProg(j);const S=jorSegs(j);const ks=Object.keys(JCID);const op=(sel,vazio)=>`${vazio?`<option value="">${vazio}</option>`:''}${ks.map(k=>`<option value="${k}"${k===sel?' selected':''}>${esc(cidNt(k))}</option>`).join('')}`;
 if(!M)return `<div class="card jorcfg"><p class="kicker">Jornada</p><p class="small" style="margin:0">O mestre conduz a caminhada. Acompanhe pelo tabuleiro: o trecho, o dia e quanto falta.</p></div>`;
 const ter=jorTerrEm(j,p);
 return `<div class="card jorcfg"><div class="jcfgh"><div><p class="kicker">Jornada</p><h3>Momento de andada</h3></div>${jorMapaSVG('jc','mini')}</div>
 <div class="jform"><label>Saindo de<select data-jor="de">${op(j.de)}</select></label><label>Passando por<select data-jor="via">${op(j.via,'Direto')}</select></label><label>Indo para<select data-jor="para">${op(j.para)}</select></label>
 <label>Dias de viagem<select data-jor="dias">${[1,2,3,4,5,6,7,8,10,14].map(d=>`<option value="${d}"${+j.dias===d?' selected':''}>${d} ${d>1?'dias':'dia'}</option>`).join('')}</select></label>
 <label>Tempo da animação<select data-jor="dur">${JDUR.map(([v,n])=>`<option value="${v}"${+j.dur===v?' selected':''}>${n}</option>`).join('')}</select></label></div>
 <p class="small" style="margin:10px 0 6px"><b>Trilha</b>: os trechos que o grupo atravessa, na ordem. Troque o terreno ou aumente/diminua cada trecho.</p>
 <div class="jsegs">${S.map((s,i)=>`<div class="jseg" style="--c:${(TERR[s.t]||TERR.ruinas)[2]}"><select data-jseg="${i}" aria-label="Terreno do trecho ${i+1}">${Object.entries(TERR).map(([k,v])=>`<option value="${k}"${k===s.t?' selected':''}>${v[1]} ${v[0]}</option>`).join('')}</select><div class="jsegb"><button data-a="v_jsegw" data-i="${i}" data-d="-1" aria-label="Encurtar trecho ${i+1}">−</button><span>${Math.round((+s.w||1)/S.reduce((a,x)=>a+(+x.w||1),0)*100)}%</span><button data-a="v_jsegw" data-i="${i}" data-d="1" aria-label="Alongar trecho ${i+1}">+</button>${S.length>1?`<button data-a="v_jsegrm" data-i="${i}" aria-label="Tirar trecho ${i+1}">✕</button>`:''}</div></div>`).join('')}
  <div class="jsegadd"><button class="ghost" data-a="v_jsegadd">+ Trecho</button>${Array.isArray(j.seg)&&j.seg.length?`<button class="ghost" data-a="v_jauto">Trilha automática</button>`:''}</div></div>
 <div class="row jctl">${j.run&&p<1?`<button class="solid" data-a="v_jpausa">⏸ Pausar</button>`:`<button class="solid" data-a="v_jgo">${p>=1?'↻ Caminhar de novo':p>0?'▶ Continuar caminhada':'▶ Começar caminhada'}</button>`}
  <button class="red" data-a="v_jenc" title="Pausa a caminhada e monta a Arena com o cenário do trecho atual">⚔ Encontro aqui (${esc(TERR[ter][0])})</button>
  ${p>0?`<button class="ghost" data-a="v_jreset">Voltar ao início</button>`:''}${p>=1?`<button data-a="v_jchega">Anunciar chegada em ${esc(cidN(j.para))}</button>`:''}</div></div>`}
let jorTickT=null;
function jorTick(){if(vtt.modo!=='jornada')return;const j=jorG();const p=jorProg(j);
 if(j.run&&p>=1&&souMestreVtt()){j.run=false;j.p0=1;j.fim=true;vtt.aqui=j.para;vttUpd=Date.now();vttSalvar();render();toast('O grupo chegou em '+cidN(j.para)+'.');return}
 const t=jorTerrEm(j,p);const [d,D,per]=jorDia(j,p);
 document.querySelectorAll('.jpin').forEach(e=>e.style.left=(p*100).toFixed(2)+'%');
 document.querySelectorAll('.jdia').forEach(e=>{const s=`Dia ${d} de ${D} · ${per}`;if(e.textContent!==s)e.textContent=s});
 document.querySelectorAll('.jter').forEach(e=>{const tn=e.querySelector('.jtn'),em=e.querySelector('em'),st=e.querySelector('.jstat');if(tn&&tn.textContent!==TERR[t][0]){tn.textContent=TERR[t][0];em.textContent=TERR[t][1];em.style.color=TERR[t][2]}if(st){const s=jorStat(j,p);if(st.textContent!==s)st.textContent=s;st.classList.toggle('on',j.run&&p<1)}});
 const [mx,my]=jorPonto(j,p);document.querySelectorAll('.jmk').forEach(e=>e.setAttribute('transform',`translate(${mx.toFixed(1)} ${my.toFixed(1)})`))}
jorTickT=setInterval(jorTick,250);
/* ---------- 3D da jornada ---------- */
const JCH=11,JNC=7;
const JATM={
 cidade:{fog:'#2a1a34',d:.021,a:'#211a28',b:'#3e2a48',tr:'asfalto',p:'poeira',c1:'#ff3d8b',c2:'#29d8ff',top:'#160822',sil:'cidade',gr:0,cor:'#5a4a3a'},
 ruinas:{fog:'#2a2238',d:.02,a:'#211c28',b:'#3a3044',tr:'terra',p:'poeira',c1:'#b026ff',c2:'#3dff7a',top:'#120a20',sil:'cidade',gr:.45,cor:'#4a5a3a'},
 estrada:{fog:'#3a2a30',d:.017,a:'#221f1a',b:'#3e3626',tr:'asfalto',p:'poeira',c1:'#ffb020',c2:'#b026ff',top:'#180c20',sil:'morros',gr:.35,cor:'#6a6a3a'},
 floresta:{fog:'#163a22',d:.024,a:'#152a18',b:'#2e5e2c',tr:'terra',p:'vagalume',c1:'#3dff7a',c2:'#b0ff3d',top:'#06160c',sil:'pinhal',gr:1,cor:'#2f7a2a'},
 cinzas:{fog:'#4a2410',d:.021,a:'#2e1a10',b:'#5e2e12',tr:'cinza',p:'brasa',c1:'#ff6a1f',c2:'#ffb020',top:'#1c0806',sil:'mesas',gr:0,cor:'#3a2a20'},
 pantano:{fog:'#1c3e20',d:.027,a:'#16241a',b:'#2e4e1e',tr:'lama',p:'esporo',c1:'#7dff3d',c2:'#29d8ff',top:'#08180c',sil:'brejo',gr:.8,cor:'#4a7a2a'},
 costa:{fog:'#22406a',d:.016,a:'#4e422c',b:'#6e5e3e',tr:'areia',p:'maresia',c1:'#29d8ff',c2:'#ff3d8b',top:'#0a1834',sil:'morros',gr:.3,cor:'#8a8a4a'},
 tenebra:{fog:'#30104a',d:.026,a:'#1e1028',b:'#4e1272',tr:'terra',p:'tenebra',c1:'#b026ff',c2:'#ff3d8b',top:'#12041e',sil:'cristais',gr:.2,cor:'#7a3aaa'}};
function txJChao(ter){const A=JATM[ter];const [c,x]=v3Canvas(256,256);const R=v3Rng('jc'+ter);x.fillStyle=A.a;x.fillRect(0,0,256,256);cManchas(x,256,256,R,18,[A.b+'aa','rgba(0,0,0,.5)'],40);cRuido(x,256,256,R,2600,.06,.35);
 if(ter==='floresta')for(let i=0;i<220;i++){x.fillStyle=`rgba(${40+R()*60|0},${90+R()*90|0},${30+R()*30|0},${.3+R()*.4})`;x.beginPath();x.ellipse(R()*256,R()*256,2+R()*3,1,R()*3,0,7);x.fill()}
 if(ter==='cinzas'){x.strokeStyle='rgba(255,110,30,.35)';x.lineWidth=1.5;for(let i=0;i<14;i++){x.beginPath();let a=R()*256,b=R()*256;x.moveTo(a,b);for(let k=0;k<5;k++){a+=(R()-.5)*40;b+=(R()-.5)*40;x.lineTo(a,b)}x.stroke()}}
 if(ter==='tenebra'){x.strokeStyle='rgba(190,80,255,.4)';x.lineWidth=2;for(let i=0;i<10;i++){x.beginPath();let a=R()*256,b=R()*256;x.moveTo(a,b);for(let k=0;k<6;k++){a+=(R()-.5)*50;b+=(R()-.5)*50;x.lineTo(a,b)}x.stroke()}}
 if(ter==='costa'){x.strokeStyle='rgba(255,230,180,.08)';x.lineWidth=3;for(let i=0;i<256;i+=12){x.beginPath();x.moveTo(0,i);for(let k=0;k<=256;k+=16)x.lineTo(k,i+Math.sin(k*.06+i)*3);x.stroke()}}
 if(ter==='pantano'){cManchas(x,256,256,R,10,['rgba(20,60,30,.7)','rgba(0,0,0,.6)'],30)}
 return cTx(c,14,14)}
function txSil(tipo,fog){const [c,x]=v3Canvas(2048,256);const hz=new THREE.Color(fog).convertLinearToSRGB();const mix=(k)=>{const q=hz.clone().lerp(new THREE.Color('#000'),k);return q.getStyle()};const R=v3Rng('sil'+tipo);
 const camada=(k,base,amp,fn)=>{x.fillStyle=mix(k);x.beginPath();x.moveTo(0,256);for(let px=0;px<=2048;px+=8)x.lineTo(px,base-fn(px,amp));x.lineTo(2048,256);x.fill()};
 const morro=(px,amp,s)=>amp*(.5+.3*Math.sin(px*.004+s)+.2*Math.sin(px*.011+s*2)+.1*Math.sin(px*.03+s));
 if(tipo==='cidade'){for(const [k,y0,hmax,n] of [[.35,200,120,70],[.6,232,90,50]]){x.fillStyle=mix(k);let px=0;while(px<2048){const w=18+R()*46,h=20+R()*hmax;x.fillRect(px,y0-h,w,h+60);if(R()<.3)x.fillRect(px+w/2,y0-h-14,3,14);
   if(k>.5){for(let wy=y0-h+6;wy<y0-4;wy+=9)for(let wx=px+4;wx<px+w-4;wx+=8)if(R()<.12){x.fillStyle=R()<.7?'#ffcf7a':R()<.5?'#ff5ab0':'#5ad8ff';x.fillRect(wx,wy,3,4);x.fillStyle=mix(k)}}px+=w+R()*6}}}
 else if(tipo==='cristais'){camada(.5,220,60,(px,a)=>morro(px,a,1));for(let i=0;i<60;i++){const px=R()*2048,h=30+R()*130,w=6+R()*16;const g=x.createLinearGradient(0,220-h,0,230);g.addColorStop(0,'rgba(220,120,255,.95)');g.addColorStop(1,mix(.7));x.fillStyle=g;x.beginPath();x.moveTo(px-w,232);x.lineTo(px,232-h);x.lineTo(px+w,232);x.fill()}camada(.75,240,20,(px,a)=>morro(px,a,4))}
 else if(tipo==='mesas'){x.fillStyle=mix(.35);for(let i=0;i<9;i++){const px=R()*2048,w=80+R()*200,h=50+R()*90;x.beginPath();x.moveTo(px-w*.7,240);x.lineTo(px-w/2,240-h);x.lineTo(px+w/2,240-h);x.lineTo(px+w*.7,240);x.fill()}x.fillStyle=mix(.6);for(let i=0;i<16;i++){const px=R()*2048,h=40+R()*110;x.beginPath();x.moveTo(px-14,245);x.lineTo(px-3,245-h);x.lineTo(px+5,245-h*.9);x.lineTo(px+14,245);x.fill()}camada(.78,250,14,(px,a)=>morro(px,a,3))}
 else{camada(.3,200,110,(px,a)=>morro(px,a,0));camada(.5,222,70,(px,a)=>morro(px,a,2.3));
  if(tipo==='pinhal'||tipo==='brejo'){x.fillStyle=mix(.72);for(let px=0;px<2048;px+=7+R()*8){const b=236-morro(px,26,5),h=tipo==='pinhal'?22+R()*40:10+R()*26;if(tipo==='pinhal'){x.beginPath();x.moveTo(px-7,b);x.lineTo(px,b-h);x.lineTo(px+7,b);x.fill()}else if(R()<.25){x.fillRect(px,b-h,2,h);x.fillRect(px-5,b-h*.7,10,2)}}}
  camada(.75,244,26,(px,a)=>morro(px,a,5))}
 const t=cTx(c);t.wrapS=THREE.RepeatWrapping;t.repeat.set(2,1);return t}
function txTrilha(tipo){const [c,x]=v3Canvas(128,256);const R=v3Rng('tr'+tipo);const base={terra:'#3a2a1e',asfalto:'#18171c',cinza:'#2a2220',lama:'#1e2a16',areia:'#6a5a3a'}[tipo]||'#3a2a1e';
 x.fillStyle=base;x.fillRect(0,0,128,256);cRuido(x,128,256,R,1600,.08,.35);
 if(tipo==='asfalto'){x.fillStyle='#d8b21f';for(let i=0;i<256;i+=64)x.fillRect(61,i,6,36);x.strokeStyle='rgba(0,0,0,.6)';for(let i=0;i<5;i++){x.beginPath();x.moveTo(R()*128,R()*256);x.lineTo(R()*128,R()*256);x.stroke()}}
 else{x.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<14;i++){const a=40+R()*48,b=R()*256;x.beginPath();x.ellipse(a,b,4,7,0,0,7);x.fill()}x.fillStyle='rgba(255,255,255,.08)';for(let i=0;i<60;i++){x.beginPath();x.arc(R()*128,R()*256,1+R()*2,0,7);x.fill()}}
 const g=x.getImageData(0,0,128,256);for(let px=0;px<128;px++){const e=Math.min(px,127-px);const a=Math.min(1,e/22);for(let py=0;py<256;py++){g.data[(py*128+px)*4+3]*=a}}x.putImageData(g,0,0);
 const t=cTx(c);t.wrapS=THREE.ClampToEdgeWrapping;t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,40);return t}
function v3Shared(o){o.traverse(m=>{m.userData.shared=true;if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});return o}
function v3JT(){if(V3.jt)return V3.jt;const T=THREE;const J={};const tmp=new T.Group();
 const casca=m3('#2a1a12',{roughness:.95});
 J.arv=['#12391f','#1a4a22','#0f2e1c'].map((cor,i)=>{const g=new T.Group();const h=2.6+i*.9;const tr=new T.Mesh(new T.CylinderGeometry(.12,.2,h*.35,7),casca);tr.position.y=h*.17;g.add(tr);
  const pts=[[0.001,h*.3],[1.15,h*.3],[.5,h*.55],[.9,h*.55],[.38,h*.78],[.62,h*.78],[.001,h*1.05]].map(([a,b])=>new T.Vector2(a,b));const copa=new T.Mesh(new T.LatheGeometry(pts,9),m3(cor,{roughness:.9,emissive:'#0a2a12',emissiveIntensity:.35,flatShading:true}));g.add(copa);return v3Shared(g)});
 J.morta=[0,1].map(i=>{const g=new T.Group();const m=m3(i?'#1a1414':'#2a2420',{roughness:1});const tr=new T.Mesh(new T.CylinderGeometry(.08,.2,3.2,6),m);tr.position.y=1.6;g.add(tr);
  [[.6,2.2,.9],[-.5,1.8,-.8],[.2,2.7,.5]].forEach(([a,b,r])=>{const br=new T.Mesh(new T.CylinderGeometry(.03,.07,1.4,5),m);br.position.set(a*.5,b,0);br.rotation.z=r;g.add(br)});return v3Shared(g)});
 J.arbusto=v3Shared(new T.Mesh(new T.IcosahedronGeometry(.6,0),m3('#1a4a20',{flatShading:true,roughness:.9,emissive:'#0a2a10',emissiveIntensity:.3})));J.arbusto.scale.set(1.3,.7,1.1);
 J.pedra=v3Shared(new T.Mesh(new T.DodecahedronGeometry(.6,0),m3('#2e2834',{flatShading:true,roughness:.95})));J.pedra.position.y=.18;
 J.muro=[0,1,2].map(i=>{const g=new T.Group();cMuro(g,0,0,3+i,2+i*.9,0,txConcretoPich('jm'+i,1,256,256),true);return v3Shared(g)});
 J.carro=[0,1].map(i=>{const g=new T.Group();cCarro(g,0,0,0,i?{queimado:true,cor:'#6a2a2a'}:{queimado:true});return v3Shared(g)});
 J.poste=(()=>{const g=new T.Group();const m=m3('#2a2018',{roughness:.9});const p=new T.Mesh(new T.CylinderGeometry(.08,.11,5,6),m);p.position.y=2.5;g.add(p);const b=new T.Mesh(new T.BoxGeometry(1.4,.08,.08),m);b.position.y=4.7;g.add(b);return v3Shared(g)})();
 J.barraco=[0,1,2].map(i=>{const g=new T.Group();cBarraco(g,0,0,0,v3Rng('jb'+i));return v3Shared(g)});
 J.barril=(()=>{const g=new T.Group();cBarril(g,0,0,'rust');return v3Shared(g)})();
 J.barreira=(()=>{const g=new T.Group();cBarreira(g,0,0,0,2.4);return v3Shared(g)})();
 J.cristal=(()=>{const g=new T.Group();const m=new T.MeshStandardMaterial({color:'#7a1fff',emissive:'#9a1fff',emissiveIntensity:.55,roughness:.2,metalness:.3,flatShading:true});[[0,1.4,.45],[.5,.8,.3],[-.4,.7,.28],[.2,.5,.2]].forEach(([a,h,r],k)=>{const c=new T.Mesh(new T.OctahedronGeometry(r,0),m);c.scale.set(1,h/r,1);c.position.set(a,h*.8,(k-1.5)*.2);c.rotation.z=a*.4;g.add(c)});return v3Shared(g)})();
 J.junco=(()=>{const g=new T.Group();const m=m3('#3a5a22',{roughness:.9});for(let k=0;k<7;k++){const c=new T.Mesh(new T.CylinderGeometry(.015,.03,1+Math.random(),4),m);c.position.set((Math.random()-.5)*.6,.6,(Math.random()-.5)*.6);c.rotation.set((Math.random()-.5)*.3,0,(Math.random()-.5)*.3);g.add(c)}return v3Shared(g)})();
 J.barco=(()=>{const g=new T.Group();const h=new T.Mesh(new T.SphereGeometry(1,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new T.MeshStandardMaterial({map:txFerrugem('barco','#3a4a5a',true),roughness:.8,side:T.DoubleSide}));h.scale.set(2.6,1,1.1);h.position.y=.6;h.rotation.z=.25;g.add(h);const m=new T.Mesh(new T.CylinderGeometry(.06,.08,3,6),casca);m.position.set(.4,1.8,0);m.rotation.z=.5;g.add(m);return v3Shared(g)})();
 J.cratera=v3Shared(new T.Mesh(new T.RingGeometry(.6,1.5,16),new T.MeshBasicMaterial({color:'#ff5a1a',transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending})));J.cratera.rotation.x=-Math.PI/2;J.cratera.position.y=.03;
 const at=(()=>{const [c,x]=v3Canvas(128,128);for(let i=0;i<40;i++){x.strokeStyle=`rgba(200,255,255,${Math.random()*.3})`;x.beginPath();const y=Math.random()*128;x.moveTo(0,y);for(let k=0;k<=128;k+=8)x.lineTo(k,y+Math.sin(k*.1+i)*3);x.stroke()}const t=cTx(c,6,6);return t})();J.aguaTx=at;
 J.mar=v3Shared(new T.Mesh(new T.PlaneGeometry(30,JCH+.2),new T.MeshStandardMaterial({color:'#0e3a6a',map:at,emissive:'#082a4a',emissiveIntensity:.6,roughness:.15,metalness:.6,transparent:true,opacity:.92})));J.mar.rotation.x=-Math.PI/2;J.mar.position.y=.04;J.mar.castShadow=false;
 J.brejo=v3Shared(new T.Mesh(new T.PlaneGeometry(10,JCH+.2),new T.MeshStandardMaterial({color:'#10301a',map:at,emissive:'#0a3a14',emissiveIntensity:.5,roughness:.1,metalness:.5,transparent:true,opacity:.9})));J.brejo.rotation.x=-Math.PI/2;J.brejo.position.y=.04;J.brejo.castShadow=false;

 J.glow={};const glow=(cor)=>{if(!J.glow[cor])J.glow[cor]=new T.SpriteMaterial({map:v3Soft(),color:cor,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending});return J.glow[cor]};J.glowMat=glow;
 const spr=(cor,sc,y,g)=>{const sp=new T.Sprite(glow(cor));sp.scale.set(sc,sc,1);sp.position.y=y;g.add(sp);return sp};
 J.lampiao=(()=>{const g=new T.Group();const m=m3('#2a2a30',{metalness:.6,roughness:.4});const p=new T.Mesh(new T.CylinderGeometry(.06,.09,4.6,6),m);p.position.y=2.3;g.add(p);const a=new T.Mesh(new T.BoxGeometry(1.1,.07,.07),m);a.position.set(-.5,4.5,0);g.add(a);
  const l=new T.Mesh(new T.BoxGeometry(.45,.12,.25),new T.MeshBasicMaterial({color:'#ffd58a',toneMapped:false}));l.position.set(-1,4.4,0);g.add(l);const s2=spr('#b07a3a',3,4.3,g);s2.position.x=-1;return v3Shared(g)})();
 J.fogueira=(()=>{const g=new T.Group();const m=m3('#3a2418',{roughness:.95});[0,1.2,2.2].forEach(r=>{const t=new T.Mesh(new T.CylinderGeometry(.08,.08,1.1,5),m);t.rotation.set(Math.PI/2,r,0);t.position.y=.12;g.add(t)});
  for(let k=0;k<7;k++){const pd=new T.Mesh(new T.DodecahedronGeometry(.16,0),m3('#3a3440'));const a=k/7*Math.PI*2;pd.position.set(Math.cos(a)*.6,.1,Math.sin(a)*.6);g.add(pd)}
  const f=new T.Mesh(new T.ConeGeometry(.3,.8,6),new T.MeshBasicMaterial({color:'#ffb040',toneMapped:false,transparent:true,opacity:.9}));f.position.y=.55;g.add(f);spr('#ff7a2a',5,.9,g);spr('#ffd070',1.8,.7,g);return v3Shared(g)})();
 J.barrilFogo=(()=>{const g=J.barril.clone();spr('#ff7a2a',3.4,1.6,g);const f=new T.Mesh(new T.ConeGeometry(.25,.6,6),new T.MeshBasicMaterial({color:'#ffb040',toneMapped:false}));f.position.y=1.35;g.add(f);return v3Shared(g)})();
 J.predio=[0,1,2].map(i=>{const g=new T.Group();const w=5+i*1.5,h=9+i*4,d=5;const t=txJanelas('jp'+i,i===1?'#ff9ad0':'#ffd9a0');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(w/8,h/16);
  const b=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:'#2a2232',map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.8,roughness:.9}));b.position.y=h/2;g.add(b);
  const R2=v3Rng('pt'+i);for(let k=0;k<4;k++){const q=new T.Mesh(new T.BoxGeometry(.6+R2()*1.6,.6+R2()*2,.6+R2()*1.6),m3('#2a2430'));q.position.set((R2()-.5)*w*.8,h+.3,(R2()-.5)*d*.8);q.rotation.set(R2(),R2(),R2());g.add(q)}return v3Shared(g)});
 J.colina=(()=>{const m=new T.Mesh(new T.SphereGeometry(1,18,8,0,Math.PI*2,0,Math.PI/2),m3('#241c2a',{flatShading:true,roughness:1}));m.scale.set(13,5,9);return v3Shared(m)})();
 J.tronco=(()=>{const m=new T.Mesh(new T.CylinderGeometry(.28,.32,2.6,8),m3('#3a2418',{roughness:.95}));m.rotation.z=Math.PI/2;m.position.y=.28;return v3Shared(m)})();
 J.cogumelo=(()=>{const g=new T.Group();[[0,0,.5],[.35,.2,.35],[-.3,-.15,.3]].forEach(([a,b,h])=>{const st=new T.Mesh(new T.CylinderGeometry(.04,.06,h,6),m3('#d8d0c0'));st.position.set(a,h/2,b);g.add(st);const cp=new T.Mesh(new T.SphereGeometry(h*.45,10,6,0,Math.PI*2,0,Math.PI/2),new T.MeshBasicMaterial({color:'#5affd0',toneMapped:false}));cp.position.set(a,h,b);g.add(cp)});spr('#3dffc0',2.2,.5,g);return v3Shared(g)})();
 J.espinho=(()=>{const m=new T.Mesh(new T.ConeGeometry(1.3,7,6),m3('#3a2418',{flatShading:true,roughness:1}));m.position.y=3.4;return v3Shared(m)})();
 J.outdoor=(()=>{const g=new T.Group();const pm=m3('#2a2a2e',{metalness:.6});[-2.2,2.2].forEach(a=>{const p=new T.Mesh(new T.CylinderGeometry(.12,.12,5,6),pm);p.position.set(a,2.5,0);g.add(p)});
  const [oc,ox]=v3Canvas(512,256);const og=ox.createLinearGradient(0,0,512,256);og.addColorStop(0,'#2a5a8a');og.addColorStop(1,'#8a2a6a');ox.fillStyle=og;ox.fillRect(0,0,512,256);ox.fillStyle='#fff';ox.font='800 50px Archivo';ox.textAlign='center';ox.fillText('BEBA DIESEL',256,100);ox.font='26px Archivo';ox.fillText('o sabor do fim do mundo',256,150);pichar(ox,512,256,v3Rng('od'),2);cManchas(ox,512,256,v3Rng('od2'),12,['rgba(0,0,0,.6)'],50);const ot=cTx(oc);
  const b=new T.Mesh(new T.BoxGeometry(6,3,.2),[pm,pm,pm,pm,new T.MeshStandardMaterial({map:ot,emissive:'#ffffff',emissiveMap:ot,emissiveIntensity:.45,roughness:.8}),pm]);b.position.y=5.4;b.rotation.z=.04;g.add(b);spr('#ffffff',3,7.2,g).material=glow('#cfe0ff');return v3Shared(g)})();
 J.palafita=(()=>{const g=J.barraco[0].clone();g.position.y=1.2;const w=new T.Group();w.add(g);const m=m3('#3a2a1e');[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{const p=new T.Mesh(new T.CylinderGeometry(.08,.08,1.4,5),m);p.position.set(a,.6,b);w.add(p)});spr('#ffb35a',2.4,2.6,w);return v3Shared(w)})();
 J.cerca=(()=>{const g=new T.Group();const t=txCerca();t.repeat.set(2.4,1.2);const pl=new T.Mesh(new T.PlaneGeometry(4,2.2),new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,side:T.DoubleSide,metalness:.6,roughness:.5}));pl.position.y=1.1;g.add(pl);[-2,2].forEach(a=>{const p=new T.Mesh(new T.CylinderGeometry(.05,.05,2.4,5),m3('#555',{metalness:.7}));p.position.set(a,1.2,0);g.add(p)});return v3Shared(g)})();
 J.caixas=(()=>{const g=new T.Group();const m=m3('#6a5030',{roughness:.9});[[0,.35,0,.7],[.75,.3,.1,.6],[.3,.95,0,.55]].forEach(([a,b,c,s2])=>{const q=new T.Mesh(new T.BoxGeometry(s2,s2,s2),m);q.position.set(a,b,c);q.rotation.y=a;g.add(q)});return v3Shared(g)})();
 J.onibus=(()=>{const g=new T.Group();const b=new T.Mesh(new T.BoxGeometry(8,2.6,2.4),new T.MeshStandardMaterial({map:txFerrugem('jon','#6a5a1a',true),roughness:.9}));b.position.y=1.4;g.add(b);const [jc,jx]=v3Canvas(512,64);jx.fillStyle='#3a2a1a';jx.fillRect(0,0,512,64);for(let k=0;k<10;k++){jx.fillStyle='#050404';jx.fillRect(10+k*50,10,40,36)}const jt=cTx(jc);[1.21,-1.21].forEach(z=>{const jm=new T.Mesh(new T.PlaneGeometry(7.6,1),new T.MeshBasicMaterial({map:jt}));jm.position.set(0,1.9,z);if(z<0)jm.rotation.y=Math.PI;g.add(jm)});return v3Shared(g)})();
 return V3.jt=J}
function jPlace(c,obj,x,z,ry,s=1){const o=obj.clone();o.position.x=x;o.position.z=z;o.rotation.y=ry;if(s!==1)o.scale.multiplyScalar(s);c.add(o);return o}
function v3JorChunk(c,ter){const J=v3JT();if(V3.glb&&!J.glbOk){J.glbOk=1;const L=V3.glb;J.predio.push(L.predio_a,L.predio_b,L.predio_a);J.carro.push(L.carro_azul,L.carro_verm,L.picape_guerra);J.barraco.push(L.barraco_a,L.barraco_b);J.morta.push(L.arvore_morta_a,L.arvore_morta_b);J.arv.push(L.pinheiro,L.pinheiro);J.onibus=L.onibus;J.gCid=[L.caixa_dagua,L.barraca_a,L.barraca_b,L.conteiner_v];J.gCosta=[L.conteiner_a,L.conteiner_g];J.bote=L.bote;J.torre=L.torre_radio}const keep=[c.userData.grama,c.userData.seixo].filter(Boolean);while(c.children.length)c.remove(c.children[0]);keep.forEach(k=>c.add(k));c.userData.ter=ter;
 const R=Math.random;const lado=()=>R()<.5?-1:1;const X=(a,b)=>lado()*(a+R()*(b-a));const Z=()=>-R()*JCH;const n=k=>Math.round(k*(.75+R()*.5));const pk=a=>a[Math.floor(R()*a.length)];
 const P=(obj,x,z,ry=R()*6,sc=1)=>{const o=jPlace(c,obj,x,z,ry,sc);if(Math.abs(x)>11)o.traverse(m=>{m.castShadow=false});return o};
 const longe=(objs,k,a=15,b=28)=>{for(let i=0;i<k;i++)P(pk(objs),X(a,b),Z(),R()*6,.9+R()*.5)};
 if(ter==='floresta'){for(let i=0;i<n(16);i++)P(pk(J.arv),X(2.6,12),Z(),R()*6,.8+R()*.8);for(let i=0;i<n(14);i++)P(pk(J.arv),X(12,28),Z(),R()*6,1.1+R()*.9);for(let i=0;i<n(9);i++)P(J.arbusto,X(2.2,10),Z(),R()*6,.6+R()*.7);
  if(R()<.5)P(J.tronco,X(2.8,6),Z());if(R()<.6)P(J.cogumelo,X(2.4,7),Z());if(R()<.25)P(J.fogueira,X(3.5,6),Z());if(R()<.4)P(J.morta[0],X(3,10),Z());for(let i=0;i<3;i++)P(J.pedra,X(2.4,10),Z(),R()*6,.4+R()*.6);if(R()<.5)P(J.colina,X(26,34),Z())}
 if(ter==='ruinas'){for(let i=0;i<n(5);i++)P(pk(J.muro),X(3.2,13),Z(),(R()-.5)*.8+(R()<.5?0:Math.PI/2));longe(J.predio,n(2));for(let i=0;i<n(9);i++)P(J.pedra,X(2.3,12),Z(),R()*6,.3+R()*.9);
  if(R()<.45)P(pk(J.carro),X(3.6,9),Z());if(R()<.45)P(J.lampiao,lado()*3,Z(),0);if(R()<.35)P(J.barrilFogo,X(3,6),Z());if(R()<.4)P(J.morta[1],X(3,10),Z());if(R()<.4)P(J.caixas,X(2.8,6),Z());for(let i=0;i<n(3);i++)P(J.arbusto,X(2.6,9),Z(),R()*6,.4+R()*.4)}
 if(ter==='estrada'){[-1,1].forEach(s2=>P(R()<.5?J.lampiao:J.poste,s2*3.4,-JCH/2,s2<0?Math.PI:0));if(R()<.7)P(pk(J.carro),X(3.4,7),Z(),(R()-.5)*.8+(R()<.5?0:Math.PI));if(R()<.15)P(J.onibus,X(6,9),Z(),(R()-.5)*.6);
  if(R()<.45)P(J.barreira,X(2.6,3),Z(),(R()-.5)*.4);if(R()<.3)P(J.outdoor,X(7,12),Z(),(R()-.5)*.5);if(R()<.35)P(J.cerca,X(6,8),Z(),Math.PI/2);for(let i=0;i<n(5);i++)P(J.pedra,X(4,14),Z(),R()*6,.3+R()*.7);
  for(let i=0;i<n(4);i++)P(pk(J.morta),X(5,16),Z(),R()*6,.7+R()*.5);for(let i=0;i<n(3);i++)P(J.arbusto,X(4,12),Z(),R()*6,.5+R()*.5);if(V3.jsign&&R()<.22)P(V3.jsign,2.9,Z(),-.2);if(R()<.6)P(J.colina,X(22,32),Z())}
 if(ter==='cidade'){for(let i=0;i<n(5);i++)P(pk(J.barraco),X(4,13),Z(),(R()<.5?Math.PI/2:-Math.PI/2)+(R()-.5)*.4);longe(J.predio,n(3),13,24);if(R()<.7)P(pk(J.muro),X(3,5),Z(),Math.PI/2);
  P(J.lampiao,lado()*3,Z(),0);if(R()<.5)P(J.barrilFogo,X(2.8,5),Z());if(R()<.5)P(J.caixas,X(2.8,6),Z());if(R()<.4)P(J.cerca,X(4,6),Z(),Math.PI/2);if(R()<.3)P(J.outdoor,X(8,12),Z());if(V3.jsign&&R()<.2)P(V3.jsign,2.9,Z(),-.2)}
 if(ter==='cinzas'){for(let i=0;i<n(8);i++)P(pk(J.morta),X(2.8,16),Z(),R()*6,.7+R()*.7);for(let i=0;i<n(10);i++)P(J.pedra,X(2.4,16),Z(),R()*6,.3+R()*1.2);for(let i=0;i<n(2);i++)P(J.espinho,X(9,22),Z(),R()*6,.6+R()*.8);
  if(R()<.35)P(pk(J.carro),X(4,10),Z());if(R()<.3)P(J.onibus,X(7,12),Z());if(R()<.35)P(J.fogueira,X(4,10),Z());if(R()<.5)P(J.colina,X(24,34),Z())}
 if(ter==='pantano'){[-1,1].forEach(s2=>P(J.brejo,s2*7.5,-JCH/2,0));for(let i=0;i<n(8);i++)P(pk(J.morta),X(3,16),Z(),R()*6,.6+R()*.6);for(let i=0;i<n(10);i++)P(J.junco,X(2.2,9),Z());
  if(R()<.6)P(J.cogumelo,X(2.4,5),Z());if(R()<.3)P(J.palafita,X(6,11),Z(),R()*6);for(let i=0;i<n(3);i++)P(pk(J.arv),X(12,24),Z(),R()*6,.9+R()*.6);P(J.pedra,X(2.4,5),Z(),R()*6,.3)}
 if(ter==='costa'){P(J.mar,-19,-JCH/2,0);if(R()<.4)P(J.barco,-(6+R()*4),Z());for(let i=0;i<n(7);i++)P(J.pedra,-(2.5+R()*4),Z(),R()*6,.3+R()*.9);for(let i=0;i<n(5);i++)P(pk(J.morta),2.8+R()*12,Z(),R()*6,.6+R()*.5);
  if(R()<.4)P(J.barrilFogo,3+R()*3,Z());if(R()<.35)P(J.caixas,2.8+R()*4,Z());if(R()<.3)P(pk(J.muro),4+R()*8,Z(),Math.PI/2);if(R()<.5)P(J.colina,20+R()*12,Z());for(let i=0;i<n(4);i++)P(J.arbusto,3+R()*10,Z(),R()*6,.4+R()*.5)}
 if(ter==='tenebra'){for(let i=0;i<n(9);i++)P(J.cristal,X(2.6,16),Z(),R()*6,.6+R()*1.4);for(let i=0;i<n(6);i++)P(J.pedra,X(2.4,14),Z(),R()*6,.4+R()*.8);for(let i=0;i<n(3);i++)P(pk(J.morta),X(3,12),Z());for(let i=0;i<n(2);i++)P(J.cristal,X(12,22),Z(),R()*6,2.5+R()*2)}
 if(J.glbOk){const R2=Math.random,ld=()=>R2()<.5?-1:1;if(ter==='cidade'&&R2()<.55)jPlace(c,J.gCid[Math.floor(R2()*J.gCid.length)],ld()*(5+R2()*7),-R2()*JCH,R2()*6);if(ter==='costa'){if(R2()<.4)jPlace(c,J.gCosta[Math.floor(R2()*2)],4+R2()*7,-R2()*JCH,R2()*6);if(R2()<.35)jPlace(c,J.bote,-(9+R2()*6),-R2()*JCH,R2()*6,1).position.y=-.2}if((ter==='estrada'||ter==='cinzas')&&R2()<.07)jPlace(c,J.torre,ld()*(20+R2()*8),-R2()*JCH,R2()*6)}
 v3JorChao(c,ter)}
function v3JorChao(c,ter){const T=THREE;const A=JATM[ter]||JATM.ruinas;const o=new T.Object3D();
 if(!c.userData.grama){const g=new T.InstancedMesh(new T.ConeGeometry(.07,.55,3),new T.MeshStandardMaterial({color:'#2f7a2a',roughness:.9,flatShading:true}),160);g.userData.shared=true;g.receiveShadow=true;c.add(g);c.userData.grama=g;
  const sx=new T.InstancedMesh(new T.DodecahedronGeometry(.13,0),new T.MeshStandardMaterial({color:'#4a4250',roughness:.95,flatShading:true}),70);sx.userData.shared=true;c.add(sx);c.userData.seixo=sx}
 const g=c.userData.grama,sx=c.userData.seixo;const R=Math.random;const ng=Math.round(160*A.gr);g.count=ng;g.material.color.set(A.cor);g.material.emissive=new T.Color(ter==='tenebra'?'#4a0a7a':'#000');
 for(let i=0;i<ng;i++){const tuf=i%4;const bx=(R()<.5?-1:1)*(1.9+Math.pow(R(),1.4)*18),bz=-R()*JCH;o.position.set(bx+(tuf-1.5)*.12,.25,bz+((i*7)%3-1)*.1);o.rotation.set((R()-.5)*.5,R()*3,(R()-.5)*.5);const sc=.6+R()*.9;o.scale.set(sc,sc*(.7+R()*.8),sc);o.updateMatrix();g.setMatrixAt(i,o.matrix)}g.instanceMatrix.needsUpdate=true;
 sx.count=45;sx.material.color.set(ter==='costa'?'#5a4e3a':ter==='cinzas'?'#1e140e':ter==='tenebra'?'#3a1a5a':'#2a2430');
 for(let i=0;i<45;i++){const x=(R()<.5?-1:1)*(1.6+R()*14);o.position.set(x,.05,-R()*JCH);o.rotation.set(R()*3,R()*3,R()*3);const sc=.5+R()*1.4;o.scale.set(sc,sc*.6,sc);o.updateMatrix();sx.setMatrixAt(i,o.matrix)}sx.instanceMatrix.needsUpdate=true}
function v3JorSign(){const j=jorG();if(V3.jsign){V3.jsign.traverse(o=>{if(o.isMesh&&o.userData.own){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}})}
 const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.4,6),m3('#2a2a2e',{metalness:.6}));p.position.y=1.2;g.add(p);
 const tx=txPlaca([[cidN(j.para).toUpperCase(),'#3dff7a',54,92],['↑  '+Math.max(2,Math.round(jorPoly(j).len/40))+' km','#f3edff',40,172]],'#0c1a10',512,256);
 const b=new THREE.Mesh(new THREE.BoxGeometry(1.6,.8,.06),[m3('#111'),m3('#111'),m3('#111'),m3('#111'),new THREE.MeshStandardMaterial({map:tx,roughness:.7,emissive:'#ffffff',emissiveMap:tx,emissiveIntensity:.25}),m3('#111')]);b.position.y=2.3;b.rotation.z=.05;b.userData.own=true;g.add(b);V3.jsign=v3Shared(g)}
function v3JorMontar(){const T=THREE;glbCarregar();if(!V3.jorG){V3.jorG=new T.Group();V3.sc.add(V3.jorG);V3.jch=[];for(let i=0;i<JNC;i++){const c=new T.Group();c.position.z=14-i*JCH;V3.jorG.add(c);V3.jch.push(c)}
  V3.jtrilha=new T.Mesh(new T.PlaneGeometry(3.4,220),new T.MeshStandardMaterial({transparent:true,roughness:.95,depthWrite:false}));V3.jtrilha.rotation.x=-Math.PI/2;V3.jtrilha.position.set(0,.015,-60);V3.jtrilha.receiveShadow=true;V3.jorG.add(V3.jtrilha);
  const n=260,pos=new Float32Array(n*3),sd=new Float32Array(n);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*30;pos[i*3+1]=Math.random()*6;pos[i*3+2]=-Math.random()*50+10;sd[i]=Math.random()}
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));V3.jamb=new T.Points(pg,new T.PointsMaterial({size:.14,color:'#fff',map:v3Soft(),transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}));V3.jamb.userData.seed=sd;V3.jorG.add(V3.jamb);
  V3.jv=0;V3.jfog=new T.Color('#0e0a14');V3.jden=.03;
  V3.jceu=new T.Mesh(new T.SphereGeometry(170,24,14),new T.ShaderMaterial({uniforms:{top:{value:new T.Color('#120a20')},hor:{value:new T.Color('#3a2a52')}},vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 top;uniform vec3 hor;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);gl_FragColor=vec4(mix(hor,top,pow(h,.5)),1.);}',side:T.BackSide,depthWrite:false,fog:false}));V3.jceu.renderOrder=-10;V3.jorG.add(V3.jceu);
  V3.jhor=new T.Mesh(new T.CylinderGeometry(125,125,44,64,1,true),new T.MeshBasicMaterial({transparent:true,side:T.BackSide,fog:false,depthWrite:false}));V3.jhor.position.y=16;V3.jhor.renderOrder=-9;V3.jorG.add(V3.jhor);
  V3.jsol=new T.Sprite(new T.SpriteMaterial({map:v3Soft(),color:'#ffd9a0',fog:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));V3.jsol.scale.set(70,70,1);V3.jsol.renderOrder=-8;V3.jorG.add(V3.jsol);
  V3.jdisco=new T.Sprite(new T.SpriteMaterial({map:v3Soft(),color:'#fff2d8',fog:false,depthWrite:false,transparent:true}));V3.jdisco.scale.set(12,12,1);V3.jdisco.renderOrder=-7;V3.jorG.add(V3.jdisco);
  V3.jluz=new T.PointLight('#ffd9a8',1.2,18,1.6);V3.jluz.position.set(0,3.4,0);V3.jorG.add(V3.jluz)}
 V3.jorG.visible=true;const j=jorG();const rs=JSON.stringify([jorKeys(j),jorSegs(j)]);if(rs!==V3.jrsig){V3.jrsig=rs;v3JorSign();const p=jorProg(j);v3JorRefaz(j,p);V3.jter=''}else{const pa=jorProg(j);const U=V3.jpUlt;if(U){const esp=Math.min(1,U.p+(U.run?(Date.now()-U.t)/Math.max(10000,+j.dur||180000):0));if(Math.abs(pa-esp)>.05)v3JorRefaz(j,pa)}}V3.jpUlt={p:jorProg(j),t:Date.now(),run:j.run}}
function v3JorRefaz(j,p){const dur=Math.max(10000,+j.dur||180000);V3.jch.forEach(c=>{const dist=Math.max(0,14-c.position.z);v3JorChunk(c,jorTerrEm(j,Math.min(1,p+dist/2.4*1000/dur)))})}
function v3JorAmb(ter){const A=JATM[ter]||JATM.ruinas;const k='jchao:'+ter;if(!V3.tex[k])V3.tex[k]=txJChao(ter);V3.chaoMat.map=V3.tex[k];V3.chaoMat.needsUpdate=true;
 const kt='jtr:'+A.tr;if(!V3.tex[kt])V3.tex[kt]=txTrilha(A.tr);const off=V3.jtrilha.material.map?V3.jtrilha.material.map.offset.y:0;V3.jtrilha.material.map=V3.tex[kt];V3.tex[kt].offset.y=off;V3.jtrilha.material.needsUpdate=true;
 V3.jfog.set(A.fog);V3.jden=A.d;const ks='jsil:'+ter;if(!V3.tex[ks])V3.tex[ks]=txSil(A.sil,A.fog);V3.jhor.material.map=V3.tex[ks];V3.jhor.material.needsUpdate=true;V3.jtop=new THREE.Color(A.top);V3.R.toneMappingExposure=1.45;V3.p1.color.set(A.c1);V3.p2.color.set(A.c2);V3.jamb.material.color.set({vagalume:'#d8ff5a',brasa:'#ff7a2a',tenebra:'#c76bff',esporo:'#9dff3d',maresia:'#bfe8ff',poeira:'#cdb6ff'}[A.p]);V3.jamb.material.size=A.p==='poeira'||A.p==='maresia'?.1:.2;V3.jamb.userData.tipo=A.p;
 if(V3.host)V3.host.style.background=`radial-gradient(ellipse at 50% 20%,${A.fog} 0%,#0b0610 55%,#050308 100%)`}
function v3JorQuadro(now,dt){const j=jorG();const p=jorProg(j);const alvo=j.run&&p<1?2.4:0;V3.jv+=(alvo-V3.jv)*Math.min(1,dt*2.2);const ds=V3.jv*dt;
 const ter=jorTerrEm(j,p);if(ter!==V3.jter){V3.jter=ter;v3JorAmb(ter)}
 const la=(JNC*JCH-14)/2.4*1000/Math.max(10000,+j.dur||180000);V3.jch.forEach(c=>{c.position.z+=ds;if(c.position.z>14+JCH){c.position.z-=JNC*JCH;v3JorChunk(c,jorTerrEm(j,Math.min(1,p+la)))}});
 if(V3.chaoMat.map)V3.chaoMat.map.offset.y+=ds*14/160;if(V3.jtrilha.material.map)V3.jtrilha.material.map.offset.y+=ds*40/220;if(V3.jt)V3.jt.aguaTx.offset.set(now*.02,V3.jt.aguaTx.offset.y+ds*6/JCH+dt*.01);
 V3.sc.fog.color.lerp(V3.jfog,Math.min(1,dt*1.5));V3.sc.fog.density+=(V3.jden-V3.sc.fog.density)*Math.min(1,dt*1.5);
 const f=(p*(+j.dias||1))%1;const ang=Math.min(1,f/.8);const L=.3+.7*Math.max(0,Math.sin(ang*Math.PI));V3.key.intensity=.5+.9*L;V3.hemi.intensity=.55+.5*L;V3.jluz.intensity=.7+(1-L)*1.6;
 const hor=V3.sc.fog.color.clone().convertLinearToSRGB();const u=V3.jceu.material.uniforms;u.hor.value.copy(hor);u.top.value.copy(V3.jtop||hor).lerp(hor,.25*L);
 const noite=f>=.8;const sa=noite?(f-.8)/.2*Math.PI:ang*Math.PI;V3.jsol.position.set(-90*Math.cos(sa),18+50*Math.sin(sa),-140);V3.jdisco.position.copy(V3.jsol.position);
 V3.jsol.material.color.set(noite?'#9aa8ff':'#ffb070');V3.jsol.material.opacity=noite?.35:.55;V3.jdisco.material.color.set(noite?'#e8ecff':'#fff0c8');V3.key.color.set(noite?'#a8b4ff':'#fff1e0');
 if(V3.jt&&V3.jt.glow){const fl=.7+Math.sin(now*13)*.12+Math.sin(now*7.7)*.1;['#ff7a2a','#ffd070'].forEach(k=>{if(V3.jt.glow[k])V3.jt.glow[k].opacity=fl})}
 const a=V3.jamb.geometry.attributes.position.array,s=V3.jamb.userData.seed,tp=V3.jamb.userData.tipo;
 for(let i=0;i<s.length;i++){const k=i*3;a[k+2]+=ds;
  if(tp==='brasa'||tp==='esporo'||tp==='tenebra'){a[k+1]+=dt*(tp==='brasa'?1.2:.35)*(.5+s[i]);a[k]+=Math.sin(now+s[i]*20)*dt*.3}
  else if(tp==='vagalume'){a[k]+=Math.sin(now*.8+s[i]*30)*dt*.5;a[k+1]+=Math.cos(now*.7+s[i]*20)*dt*.3}
  else if(tp==='maresia'){a[k]+=dt*1.4;a[k+1]-=dt*.2}else{a[k+1]+=dt*.08}
  if(a[k+1]>6)a[k+1]=.1;if(a[k+1]<.05)a[k+1]=5;if(a[k]>15)a[k]=-15;if(a[k+2]>10)a[k+2]-=50}
 V3.jamb.geometry.attributes.position.needsUpdate=true;if(tp==='vagalume'){V3.jamb.material.opacity=.55+Math.sin(now*3)*.35}else V3.jamb.material.opacity=.85}

function tabuleiroHTML(){const T=todosToks();const sel=T.find(t=>t.id===vttSel);const M=souMestreVtt();
 const minhas=papel==='jogador'||papel==='visitante'?fichas.filter(f=>!f._dono):fichas;
 let board='';
 if(vtt.modo==='arena'){board=`<div class="arena">${vtt.casas.map((c,i)=>{const d=sel&&sel.casa!=null?Math.abs(i-(+sel.casa||0)):null;const cls=d==null?'':d<=2?' d'+d:' dx';const tg=c.tags||[];
  return `<div class="casa${cls}${i===2?' epi':''}${tg.map(x=>' t-'+x).join('')}" data-casa="${i}">${tg.map(x=>`<div class="fxl fx-${x}" aria-hidden="true"></div>`).join('')}
   <div class="ch"><b>${esc(c.nome)}</b><div class="tags">${tg.map(x=>M?`<button class="tag tg-${x}" data-a="v_tagrm" data-i="${i}" data-t="${x}" title="${esc(TAGS[x][1])} (toque para tirar)"><i>${TAGI[x]}</i>${esc(TAGS[x][0])} ✕</button>`:`<span class="tag tg-${x}" title="${esc(TAGS[x][1])}"><i>${TAGI[x]}</i>${esc(TAGS[x][0])}</span>`).join('')}</div>${M?`<select data-vtag="${i}" aria-label="Pôr efeito na casa ${esc(c.nome)}"><option value="">+ efeito</option>${Object.entries(TAGS).filter(([k])=>!tg.includes(k)).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select>`:''}</div>
   ${d!=null?`<div class="dl">${d<=2?DLAB[d]:'Fora de alcance'}</div>`:''}<div class="cb">${T.filter(t=>(+t.casa||0)===i).map(t=>tokHTML(t)).join('')}</div></div>`}).join('')}</div>`}
 else if(vtt.fundoBaia)board=`<div class="mapa baiaf${vtt.grade?' grade':''}${vttPincel?' pint':''}" id="vmapa">${baiaSVG('t',vtt.aqui||'').replace(/ tabindex="0" role="button"/g,'')}${nevHTML(M)}${T.filter(t=>!escondido(t)).map(t=>tokHTML(t,`left:${+t.x||50}%;top:${+t.y||50}%`)).join('')}</div>`;
 else board=`<div class="mapa${vtt.grade?' grade':''}${vttPincel?' pint':''}" id="vmapa" style="${vttFundo?`background-image:url('${vttFundo}')`:''}">${vttFundo?'':`<div class="vazio">${M?'Envie a imagem do mapa (botão acima) e arraste os tokens por cima.':'O mestre ainda não colocou um mapa.'}</div>`}${nevHTML(M)}${T.filter(t=>!escondido(t)).map(t=>tokHTML(t,`left:${+t.x||50}%;top:${+t.y||50}%`)).join('')}</div>`;
 if(vtt.modo==='jornada')board=jor2dHTML();
 const em3d=V3.on&&V3.lib!==-1;if(em3d){if(tab==='tabuleiro')v3Carregar();if(v3Pronto())board=v3HTML(M);else board=`<div class="v3load" role="status"><span></span>Montando o tabuleiro 3D…</div>`}
 const ficha=sel&&fichas.find(f=>f.id===sel.fid);const tocando=Object.keys(somMesa.amb||{});
 const tagsTxt=sel&&vtt.modo==='arena'?((vtt.casas[+sel.casa||0]||{}).tags||[]).map(x=>`<li><b>${esc(TAGS[x][0])}:</b> ${esc(TAGS[x][1])}</li>`).join(''):'';
 return `<section class="band" data-tab="tabuleiro"><div class="wrap">
 <div class="hero"><div><p class="kicker">Mesa virtual</p><h2 class="hbig">Tabuleiro</h2><p class="small" style="margin:6px 0 0">${papel==='local'?'Sem conta conectada: o tabuleiro fica só neste aparelho.':'Ao vivo: todo mundo na mesa vê o mesmo tabuleiro. '+(M?(vttTrancado()?'Tabuleiro trancado: os jogadores só assistem e acompanham a sua câmera.':'Tabuleiro destrancado: cada jogador move os seus personagens e a própria câmera.'):(vttTrancado()?'O mestre trancou o tabuleiro: você acompanha a câmera dele.':'Você move só os seus personagens.'))}</p></div>
  ${M?`<div class="row heroact"><button class="vtrava${vttTrancado()?' on':''}" data-a="v_trava" aria-pressed="${vttTrancado()}" title="Trancado: os jogadores não mexem em nada e veem o que você vê">${vttTrancado()?'🔒 Tabuleiro trancado':'🔓 Tabuleiro destrancado'}</button><div class="seg" role="group" aria-label="Modo do tabuleiro"><button class="${vtt.modo==='arena'?'on':''}" data-a="v_modo" data-m="arena">Arena</button><button class="${vtt.modo==='mapa'?'on':''}" data-a="v_modo" data-m="mapa">Mapa livre</button><button class="${vtt.modo==='jornada'?'on':''}" data-a="v_modo" data-m="jornada">Jornada</button></div>${vtt.modo==='mapa'?`<button class="${vtt.fundoBaia?'solid':''}" data-a="v_baiaf" aria-pressed="${!!vtt.fundoBaia}">Mapa da Baía</button>${Object.entries(CID3D).map(([c,o])=>`<button class="${vtt.cid3d===c?'solid':''}" data-a="v_cid3d" data-k="${c}" aria-pressed="${vtt.cid3d===c}" title="A cidade inteira em 3D em cima da mesa (aparece no modo 3D)">Cidade 3D: ${esc(o.n)}</button>`).join('')}${vtt.cid3d?`<button class="${prefs.cidNomes!==false?'solid':''}" data-a="v_cidnomes" aria-pressed="${prefs.cidNomes!==false}">Nomes dos lugares</button><button class="${cidPainel?'solid':''}" data-a="v_crpainel" aria-expanded="${cidPainel}">Revelar lugares</button>${CINE[vtt.cid3d]?`<button data-a="v_cine" title="Mostra um voo pela cidade, com legendas e música, na tela de todos os jogadores">▶ Cinemática para todos</button>`:''}`:''}<label class="btnlike">Enviar mapa<input type="file" id="vfundo" accept="image/*" hidden></label><button data-a="v_grade">${vtt.grade?'Tirar grade':'Pôr grade'}</button>`:''}<button class="${Date.now()-vttLimpar<4000?'red':'ghost'}" data-a="v_limpar">${Date.now()-vttLimpar<4000?'Toque de novo para limpar':'Limpar tabuleiro'}</button></div>`:''}</div>
 ${M&&vtt.modo==='mapa'&&vtt.cid3d&&CID3D[vtt.cid3d]&&cidPainel?cidPainelHTML():''}
 ${turnoBarHTML(M)}
 <div class="vgrid"><div>
  <div class="vboard${wxClasses()}${em3d?' is3d':''}"><div class="vbh"><span class="vbt">${vtt.modo==='arena'?'Arena':vtt.modo==='jornada'?'Jornada':'Mapa'}</span><button class="v3tog${em3d?' on':''}" data-a="v_3d" aria-pressed="${em3d}" title="Trocar entre 3D e 2D">${em3d?'3D':'2D'}</button><span class="vbc">${esc((vtt.cena||'').split('\n')[0].slice(0,90))}</span>${tocando.length?`<span class="vbs">${eqHTML(prefs.som)}${tocando.map(k=>esc(SONN[k]||k)).join(' + ')}</span>`:''}</div>
   ${board}<div class="wx" aria-hidden="true"></div></div>
  ${vtt.modo==='jornada'?jorPainelHTML(M):''}<p class="small" style="margin:8px 0">${vtt.modo==='jornada'?'Os tokens que estão no tabuleiro caminham juntos, em fila. Para tirar alguém da caminhada, toque no token e em “Tirar do tabuleiro”.':vtt.modo==='arena'?'Toque num token para ver o alcance a partir dele: <b style="color:var(--pink)">mesma casa</b> = Corpo a Corpo, <b style="color:var(--g)">casa vizinha</b> = Curta, <b style="color:#ffc23d">uma casa no meio</b> = Longa. Arraste o token, ou toque nele e depois na casa.':'Arraste os tokens, ou toque num token e depois no ponto do mapa.'}</p>
  ${papel!=='visitante'&&minhas.length&&(M||!vttTrancado())?`<div class="vbar"><select id="vtf" aria-label="Ficha para pôr no tabuleiro" style="width:auto;max-width:100%">${minhas.map(f=>`<option value="${esc(f.id)}">${esc(f.nome||'Sem nome')}${f.npc?' · NPC':''}${f._dono?' · '+esc(jnome(f._dono)):''}</option>`).join('')}</select><button class="solid" data-a="v_add">Pôr ficha no tabuleiro</button></div>`:''}
  ${M&&vtt.modo==='mapa'?`<div class="nevbar"><b>Neblina</b><button class="${nevOn()?'solid':''}" data-a="v_nev" aria-pressed="${nevOn()}">${nevOn()?'Ligada':'Desligada'}</button>${nevOn()?`<div class="seg" role="group" aria-label="Pincel">${[['','Mover tokens'],['rev','Revelar'],['esc','Esconder']].map(([k,n])=>`<button class="${vttPincel===k?'on':''}" data-a="v_pincel" data-k="${k}">${n}</button>`).join('')}</div><button class="ghost" data-a="v_nevall" data-v="1">Cobrir tudo</button><button class="ghost" data-a="v_nevall" data-v="0">Revelar tudo</button>`:'<span class="small">Esconde partes do mapa dos jogadores.</span>'}</div>`:''}
  ${M?bestHTML()+facHTML():''}
 </div>
 <div class="vside">
  <div class="card">${sel?`<div class="vsel">${tokHTML(sel)}<div><b>${esc(sel.nome)}</b><p class="small" style="margin:2px 0 0">${vtt.modo==='arena'?'Casa: '+esc((vtt.casas[+sel.casa||0]||{}).nome||''):''}${sel.src!=='m'?(sel.src===uid?' · seu personagem':' · de '+esc(jnome(sel.src))):''}</p></div></div>
   ${ficha?`<p class="small" style="margin:8px 0 4px">${DISP.map(([k,n])=>`${n} <b>${ficha.disp[k].g}</b>`).join(' · ')} · Feridas <b>${ficha.fer.filter(Boolean).length}/${ficha.fer.length}</b>${DISP.some(([k])=>ficha.disp[k].fad)?`<br><span style="color:var(--pink)">Fadiga em ${DISP.filter(([k])=>ficha.disp[k].fad).map(([,n])=>n).join(', ')}</span>`:''}</p>`:''}
   ${opDe(sel)?(()=>{const F=opDe(sel);return `<div class="opbox"><b style="color:${F.cor}">${esc(F.n)}</b> <span class="small">${esc(F.pn)}</span><p class="gstat">${['f','e','r','l'].map(k=>`<span><b>${DN[k]}</b> ${F.disp[k]}</span>`).join('')}</p><p class="small" style="margin:2px 0">${esc(F.arma.nome)} (${esc(DIST[F.arma.dist][0])}). ${esc(F.tat)}</p><p class="small" style="margin:2px 0">Saque: ${esc(F.saque)}</p>${souMestreVtt()?`<button class="solid" data-a="v_atk" style="margin-top:6px">Atacar (1d6)</button>`:''}</div>`})():''}
   ${!ficha&&podeMover(sel)?`<div class="tfctl"><span class="small">Feridas</span><button data-a="v_fer" data-d="-1" aria-label="Tirar ferida">−</button><b>${sel.fer||0}${opDe(sel)?'/'+opDe(sel).barra:''}</b><button data-a="v_fer" data-d="1" aria-label="Pôr ferida">+</button><button class="${sel.ko?'red':'ghost'}" data-a="v_ko" aria-pressed="${!!sel.ko}">${sel.ko?'Abatido':'Abater'}</button></div>`:''}
   ${tagsTxt?`<ul class="small tagtx">${tagsTxt}</ul>`:''}
   <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${ficha?`<button data-a="abrir" data-id="${esc(ficha.id)}">Abrir ficha</button>`:''}${podeMover(sel)?`<button class="ghost" data-a="v_rm">Tirar do tabuleiro</button>`:''}</div>`:'<p class="small" style="margin:0">Toque num token para ver os detalhes.</p>'}</div>
  ${M?momentoCardHTML():''}
  ${somCardHTML(M)}
  <div class="card"><h3 style="margin:0 0 6px">Cena</h3>${M?`<textarea data-vc="1" rows="4" placeholder="O que os jogadores veem agora: lugar, clima, perigo…" aria-label="Descrição da cena">${esc(vtt.cena||'')}</textarea>`:`<p style="margin:0;white-space:pre-wrap">${esc(vtt.cena||'O mestre ainda não descreveu a cena.')}</p>`}</div>
  <div class="card"><h3 style="margin:0 0 6px">Rolagens da mesa</h3>${M?secTogHTML():''}${rollsHTML(10)}</div>
 </div></div>
</div></section>`}
const ouvinte=()=>papel==='jogador'||papel==='visitante';
function somAlvo(){if(!prefs.som)return {};if(ouvinte())return prefs.seguir!==false?(somMesa.amb||{}):(prefs.amb?{[prefs.amb]:70}:{});return somMesa.amb||{}}
function somPill(){const p=$('#sompill');if(!p)return;const w=Object.keys(somAlvo()).length;p.hidden=!(w&&(!SND.ctx||SND.ctx.state!=='running'))}
function ambSync(){try{musSync()}catch(e){}const want=somAlvo();Object.keys(AMB.layers).forEach(k=>{if(!(k in want))layerOff(k)});const ks=Object.keys(want);if(ks.length&&ambOut())ks.forEach(k=>layerOn(k,want[k]));somPill();setTimeout(somPill,400)}
function somSalvar(){somMesa.upd=Date.now();try{localStorage.setItem('tenebra.som',JSON.stringify({amb:somMesa.amb,mus:somMesa.mus||null}))}catch(e){}if(papel==='mestre')wdoc('vtt/som',()=>JSON.parse(JSON.stringify(somMesa)),150)}
function somSel(){const s=$('#amb');if(!s)return;const ouv=ouvinte();const amb=somMesa.amb||{};const ks=Object.keys(amb);
 s.innerHTML=(ouv?`<option value="@">Som do mestre</option>`:'')+`<option value="">Ambiente: nenhum</option>`+(!ouv&&ks.length>1?`<option value="*">Mistura (${ks.length})</option>`:'')+SONS.map(([k,n])=>`<option value="${k}">${n}</option>`).join('');
 s.value=ouv?(prefs.seguir!==false?'@':(prefs.amb||'')):(ks.length>1?'*':(ks[0]||''))}
let somPrim=true;
window.tnbSemMusica=()=>{if(somMesa.mus){somMesa.mus=null;somSalvar();musSync();render()}};
function subSom(){db.doc('vtt/som').onSnapshot(sn=>{if(!sn.exists){somPrim=false;return}const d=JSON.parse(JSON.stringify(sn.data()||{}));
 if(papel==='mestre'&&(d.upd||0)<somMesa.upd)return;somMesa.amb=d.amb||{};somMesa.mus=d.mus||null;somMesa.upd=d.upd||0;const s=d.sfx;
 if(s&&s.id&&s.id!==somSfxVisto){somSfxVisto=s.id;if(!somPrim&&ouvinte()&&prefs.seguir!==false&&prefs.som)tocarSfx(s.k)}
 somPrim=false;ambSync();somSel();agendarRender()},()=>{})}

/* arrastar tokens */
document.addEventListener('pointerdown',e=>{if(vttPincel)return;const b=e.target.closest&&e.target.closest('[data-tok]');if(!b||!b.closest('section[data-tab=tabuleiro]')||b.closest('.vsel'))return;const t=todosToks().find(x=>x.id===b.dataset.tok);if(!t)return;
 vttDrag={t,x0:e.clientX,y0:e.clientY,moved:false,gh:null};if(podeMover(t))e.preventDefault()});
document.addEventListener('pointermove',e=>{const D=vttDrag;if(!D||!podeMover(D.t))return;if(!D.moved&&Math.hypot(e.clientX-D.x0,e.clientY-D.y0)<7)return;D.moved=true;
 if(!D.gh){D.gh=document.createElement('div');D.gh.className='vghost';D.gh.innerHTML=tokHTML(D.t);document.body.append(D.gh)}D.gh.style.left=e.clientX+'px';D.gh.style.top=e.clientY+'px'});
function vttSoltar(t,x,y){const el=document.elementFromPoint(x,y);if(!el)return false;
 if(vtt.modo==='arena'){const c=el.closest('[data-casa]');if(!c)return false;setTok(t,{casa:+c.dataset.casa});return true}
 const m=$('#vmapa');if(!m)return false;const r=m.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top||y>r.bottom)return false;setTok(t,{x:Math.round((x-r.left)/r.width*1000)/10,y:Math.round((y-r.top)/r.height*1000)/10});return true}
document.addEventListener('pointerup',e=>{const D=vttDrag;if(!D)return;vttDrag=null;if(D.gh)D.gh.remove();
 if(D.moved){if(D.gh)D.gh.style.display='none';vttSoltar(D.t,e.clientX,e.clientY);vttSel=D.t.id;render();return}
 vttSel=D.t.id;render()});
document.addEventListener('pointercancel',()=>{if(vttDrag&&vttDrag.gh)vttDrag.gh.remove();vttDrag=null});
document.addEventListener('toggle',e=>{if(e.target.id==='vbest')vttBest=e.target.open;if(e.target.id==='vfac')vttFacOpen=e.target.open;if(e.target.id==='entd')entOpen=e.target.open},true);
document.addEventListener('click',e=>{if(mapaClique(e))return;const g=e.target.closest&&e.target.closest('.mframe .cid');if(!g)return;mapaSel=g.dataset.cid;pinSel='';render();const n=document.querySelector('.mframe .cid.on');if(n)n.focus({preventScroll:true})});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('.mframe .cid,.mframe .mpin')){e.preventDefault();e.target.closest('.mframe .cid,.mframe .mpin').dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
document.addEventListener('click',e=>{if(vttPincel)return;if(e.target.closest('[data-tok],select,button,input,textarea'))return;const sec=e.target.closest('section[data-tab=tabuleiro]');if(!sec||!vttSel)return;const t=todosToks().find(x=>x.id===vttSel);if(!t||!podeMover(t))return;
 if(e.target.closest('[data-casa]')||e.target.closest('#vmapa')){if(vttSoltar(t,e.clientX,e.clientY))render()}});
/* ================== CAMPANHAS E RELÓGIOS ================== */
let camps=[];
const CKEY=()=>'tenebra.camps.v1.'+(uid||'anon');
function campNorm(c){const o=Object.assign({id:'camp_'+rid(),kind:'camp',nome:'',resumo:'',segredo:'',npcs:[],lugares:[],pend:[],relogios:[],rumores:[]},c||{});['npcs','lugares','pend','relogios','rumores'].forEach(k=>{if(!Array.isArray(o[k]))o[k]=[]});return o}
function persistCamps(){try{localStorage.setItem(CKEY(),JSON.stringify(camps))}catch(e){}}
function saveCamp(c){persistCamps();publicarCamps();if(!db||!uid)return;clearTimeout(timers[c.id]);timers[c.id]=tnbAdiar('data/users/'+uid+'/'+c.id,()=>c,()=>{const data=JSON.parse(JSON.stringify(c));chain[c.id]=(chain[c.id]||Promise.resolve()).then(()=>db.doc('data/users/'+uid+'/'+c.id).set(data)).catch(()=>{})},700)}
function campNomes(){return [...new Set([...camps.map(c=>c.nome),...grupos()])].filter(Boolean).sort((a,b)=>a.localeCompare(b,'pt'))}
function campOf(nome,create){nome=(nome||'').trim();if(!nome)return null;let c=camps.find(x=>x.nome===nome);if(!c&&create){c=campNorm({nome});camps.push(c);saveCamp(c)}return c}
function campAtual(create){const L=campNomes();if(!prefs.camp||!L.includes(prefs.camp))prefs.camp=L[0]||'';if(!prefs.camp&&create){prefs.camp='Geral'}return campOf(prefs.camp,create)}
const campSel=(id,extra='')=>{const L=campNomes();return L.length?`<select id="${id}" data-cs="1" aria-label="Campanha" ${extra}>${L.map(n=>`<option value="${esc(n)}"${n===prefs.camp?' selected':''}>${esc(n)}</option>`).join('')}</select>`:''};
function avatar(x,cls=''){return `<span class="av ${cls}" aria-hidden="true">${x.foto?`<img src="${esc(x.foto)}" alt="">`:esc(iniciais(x.nome))}</span>`}
function clockSVG(seg,on){const r=44,c=48;let out='';for(let i=0;i<seg;i++){const a0=-Math.PI/2+i*2*Math.PI/seg,a1=a0+2*Math.PI/seg;const x0=c+r*Math.cos(a0),y0=c+r*Math.sin(a0),x1=c+r*Math.cos(a1),y1=c+r*Math.sin(a1);out+=`<path class="${i<on?'on':''}" d="M${c},${c} L${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z"/>`}return `<svg viewBox="0 0 96 96" aria-hidden="true">${out}</svg>`}
function relogiosHTML(c){if(!c)return `<p class="small">Crie uma campanha (ou dê um Grupo às fichas) para guardar relógios.</p><button class="solid" data-a="c_reladd">+ Novo relógio</button>`;
 return `<div class="clocks">${c.relogios.map((r,i)=>{const full=r.on>=r.seg;return `<div class="clock${full?' full':''}">
  <input aria-label="Nome do relógio" data-c="relogios.${i}.nome" value="${esc(r.nome)}" placeholder="O que está para acontecer?">
  <button class="cface" data-a="c_rel" data-i="${i}" data-d="1" aria-label="Avançar ${esc(r.nome||'relógio')}: ${r.on} de ${r.seg}">${clockSVG(r.seg,r.on)}</button>
  ${full?'<span class="cfull">COMPLETO: aconteceu!</span>':`<span class="small">${r.on} de ${r.seg}</span>`}
  <div class="cctl"><button class="mb" data-a="c_rel" data-i="${i}" data-d="-1" aria-label="Voltar uma fatia">−</button><button class="mb" data-a="c_rel" data-i="${i}" data-d="1" aria-label="Avançar uma fatia">+</button><select data-cr="${i}" aria-label="Fatias">${[4,6,8].map(n=>`<option${n===r.seg?' selected':''}>${n}</option>`).join('')}</select><button class="ico sm" data-a="c_relrm" data-i="${i}" aria-label="Apagar relógio">✕</button></div>
 </div>`}).join('')}</div><div class="row" style="margin-top:10px"><button class="solid" data-a="c_reladd">+ Novo relógio</button></div>`}
let campDel=0;
function campanhaHTML(){
 const c=campAtual(false);const nome=prefs.camp;
 const membros=nome?fichas.filter(x=>(x.grupo||'').trim()===nome):[];
 const lista=(k,ph1,ph2,extra='')=>c&&c[k].length?`<div class="clist">${c[k].map((it,i)=>`<div class="citem"><div><input aria-label="${ph1}" data-c="${k}.${i}.nome" value="${esc(it.nome||'')}" placeholder="${ph1}"><textarea aria-label="${ph2}" data-c="${k}.${i}.desc" placeholder="${ph2}" rows="2">${esc(it.desc||'')}</textarea></div><button class="ico sm" data-a="c_rm" data-k="${k}" data-i="${i}" aria-label="Apagar">✕</button></div>`).join('')}</div>`:`<p class="small" style="margin:0">Nada ainda.${extra}</p>`;
 return `<section class="band" data-tab="campanha"><div class="wrap">
 <div class="hero chero"><div><p class="kicker">Caderno do mestre</p><h2 class="hbig">${esc(nome||'Campanhas')}</h2><p class="small" style="margin:6px 0 0">Resumo, sobreviventes, NPCs, lugares, pendências, rumores e relógios de cada grupo. O nome da campanha é o mesmo do campo "Grupo ou campanha" das fichas.</p></div>
  <div class="row heroact">${campSel('csel')}<input id="cnova" placeholder="Nova campanha" aria-label="Nome da nova campanha" style="width:auto;min-width:150px"><button class="solid" data-a="c_nova">Criar</button></div></div>
 ${!nome?`<p class="vazio-msg">Nenhuma campanha ainda. Crie uma acima, ou preencha "Grupo ou campanha" numa ficha.</p>`:`
 <div class="cgrid">
  <div class="cbox"><h3>Resumo</h3><textarea rows="6" data-c="resumo" aria-label="Resumo da campanha" placeholder="Onde o bando está, o que quer, quem está atrás dele…">${esc(c?c.resumo:'')}</textarea>
   <div class="mestreonly"><h3 style="margin-top:12px">Segredos da campanha</h3><textarea rows="4" data-c="segredo" aria-label="Segredos da campanha" placeholder="Só aparece no Modo mestre.">${esc(c?c.segredo:'')}</textarea></div></div>
  <div class="cbox"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Sobreviventes</h3>${membros.length?'<button data-a="c_mesa">Pôr todos na mesa</button>':''}</div>
   ${membros.length?`<div class="cmembros" style="margin-top:8px">${membros.map(x=>`<button class="cmem" data-a="abrir" data-id="${esc(x.id)}">${avatar(x)}<span>${esc(x.nome||'Sem nome')}${x.npc?' <span class="tag g">NPC</span>':''}</span></button>`).join('')}</div>`:'<p class="small">Nenhuma ficha com este grupo. Escreva o nome da campanha no campo "Grupo ou campanha" de uma ficha.</p>'}
   <h3 style="margin-top:16px">Pendências</h3>
   ${c&&c.pend.length?`<div class="clist">${c.pend.map((it,i)=>`<div class="pitem${it.ok?' ok':''}"><input type="checkbox" data-a="c_ok" data-i="${i}" ${it.ok?'checked':''} aria-label="Resolvida"><input data-c="pend.${i}.txt" value="${esc(it.txt)}" placeholder="O que ficou para depois?" aria-label="Pendência"><button class="ico sm" data-a="c_rm" data-k="pend" data-i="${i}" aria-label="Apagar">✕</button></div>`).join('')}</div>`:'<p class="small" style="margin:0">Nenhuma pendência.</p>'}
   <button style="margin-top:8px" data-a="c_add" data-k="pend">+ Pendência</button></div>
  <div class="cbox"><h3>NPCs</h3>${lista('npcs','Nome do NPC','Quem é, o que quer, onde encontrar',' Ameaças dos Geradores podem vir para cá.')}<button style="margin-top:8px" data-a="c_add" data-k="npcs">+ NPC</button></div>
  <div class="cbox"><h3>Lugares</h3>${lista('lugares','Nome do lugar','Como é, o que tem lá, perigos')}<button style="margin-top:8px" data-a="c_add" data-k="lugares">+ Lugar</button></div>
  <div class="cbox"><h3>Rumores</h3>${c&&c.rumores.length?`<div class="clist">${c.rumores.map((it,i)=>`<div class="citem"><div><textarea rows="2" data-c="rumores.${i}.txt" aria-label="Rumor">${esc(it.txt)}</textarea><p class="small mestreonly" style="margin:2px 0 0">🔒 <input data-c="rumores.${i}.ver" value="${esc(it.ver||'')}" placeholder="É verdade?" aria-label="Verdade do rumor" style="min-height:32px;font-size:13px"></p></div><button class="ico sm" data-a="c_rm" data-k="rumores" data-i="${i}" aria-label="Apagar">✕</button></div>`).join('')}</div>`:'<p class="small" style="margin:0">Nenhum rumor. Use "Ouvir rumor" nos Geradores e salve aqui.</p>'}<button style="margin-top:8px" data-a="c_add" data-k="rumores">+ Rumor</button></div>
 </div>
 <h3 style="margin-top:26px">Relógios de facção</h3><p class="small" style="margin-top:0">Toque no relógio para preencher uma fatia. Quando fecha, a ameaça acontece.</p>
 ${relogiosHTML(c||{relogios:[]})}
 <div class="row" style="margin-top:26px"><button class="${Date.now()-campDel<4000?'red':'ghost'}" data-a="c_del">${Date.now()-campDel<4000?'Toque de novo para apagar o caderno':'Apagar caderno desta campanha'}</button><span class="small">As fichas do grupo não são apagadas.</span></div>`}
</div></section>`}

/* ================== MERCADOR ================== */
let lojaQ='',lojaF='treco';
const LOJA_TES='XXXXXX';
function preco(c){return (c.k==='treco'?c.rec:LOJA_TES)+'X'.repeat(+prefs.margem||0)}
function podePagar(f,rec){const n={M:0,S:0,O:0,X:0};[...rec].forEach(x=>n[x]++);const t=f.tralhas;return t.m>=n.M&&t.s>=n.S&&t.o>=n.O&&(t.m-n.M+t.s-n.S+t.o-n.O)>=n.X}
function pagar(f,rec){if(!podePagar(f,rec))return false;const n={M:0,S:0,O:0,X:0};[...rec].forEach(x=>n[x]++);f.tralhas.m-=n.M;f.tralhas.s-=n.S;f.tralhas.o-=n.O;for(let i=0;i<n.X;i++){const k=['m','s','o'].sort((a,b)=>f.tralhas[b]-f.tralhas[a])[0];f.tralhas[k]--}return true}
function valorVenda(c){const r=c.k==='treco'?c.rec:LOJA_TES;return Math.max(1,Math.ceil(r.length/2))}
function lojaHTML(f){const q=lojaQ.trim().toLowerCase();const L=CAT.filter(c=>c.k===lojaF&&(!q||c.n.toLowerCase().includes(q)||(c.g||'').toLowerCase().includes(q))).slice(0,80);
 const vend=f.bolsos.map((b,i)=>[b,i,findCat(b.nome)]).filter(([b,i,c])=>c);const outros=fichas.filter(x=>x.id!==f.id);
 return `<section class="band sec" data-tab="equipamento" style="order:3"><div class="wrap">
 <h2>Mercador e trocas</h2>
 <p class="small" style="max-width:75ch">No fim do mundo é tudo no escambo. O preço de um Treco é a própria receita em Tralhas, mais a margem do mercador; Tesouros pedem ${LOJA_TES.length} Tralhas de qualquer tipo. Vender rende metade. Valores são regra da casa: ajuste a margem como o mestre preferir.</p>
 <div class="row"><div style="flex:1 1 200px"><input id="lq" type="search" placeholder="Buscar no mercador" aria-label="Buscar no mercador" value="${esc(lojaQ)}"></div>
  <div class="seg" role="group" aria-label="Tipo">${[['treco','Trecos'],['tesouro','Tesouros']].map(([k,n])=>`<button class="${lojaF===k?'on':''}" data-a="l_f" data-k="${k}">${n}</button>`).join('')}</div>
  <label class="small" for="margem">Margem</label><select id="margem" style="width:auto">${[0,1,2,3].map(n=>`<option value="${n}"${+prefs.margem===n?' selected':''}>+${n} Tralha${n===1?'':'s'}</option>`).join('')}</select></div>
 <p class="small">Você tem: Mecânicas <b>${f.tralhas.m}</b> · Sintéticas <b>${f.tralhas.s}</b> · Orgânicas <b>${f.tralhas.o}</b></p>
 <div class="loja" id="lojav">${L.map(c=>{const pr=preco(c);const ok=podePagar(f,pr);return `<div class="litem${ok?'':' no'}"><b>${esc(c.n)}</b><button class="${ok?'solid':''}" data-a="l_buy" data-n="${esc(c.n)}"${ok?'':' disabled'} aria-label="Comprar ${esc(c.n)}">Comprar</button><span class="small">${recHTML(pr)} ${esc(recTxt(pr))}</span><p class="small">${esc(c.d)}</p></div>`}).join('')||'<p class="small">Nada encontrado.</p>'}</div>
 <div class="grid" style="margin-top:18px">
  <div class="c6"><h3>Vender</h3>${vend.length?`<div class="sitems">${vend.map(([b,i,c])=>`<div class="sitem"><span>${esc(b.nome)}</span><button data-a="l_sell" data-i="${i}">Vender por ${valorVenda(c)} Tralha${valorVenda(c)>1?'s':''}</button></div>`).join('')}</div>`:'<p class="small">Nenhum item do catálogo nos bolsos.</p>'}</div>
  <div class="c6"><h3>Passar para outra ficha</h3>${outros.length?`<div class="troca">
   <div><label class="l" for="tritem">Item</label><select id="tritem"><option value="">Nenhum</option>${f.bolsos.map((b,i)=>b.nome.trim()?`<option value="${i}">${esc(b.nome)}</option>`:'').join('')}</select></div>
   <div><label class="l" for="tralvo">Para</label><select id="tralvo">${outros.map(x=>`<option value="${esc(x.id)}">${esc(x.nome||'Sem nome')}${x.npc?' · NPC':''}</option>`).join('')}</select></div>
   ${[['m','Mecânicas'],['s','Sintéticas'],['o','Orgânicas']].map(([k,n])=>`<div><label class="l" for="tr${k}">${n}</label><input type="number" id="tr${k}" min="0" max="${f.tralhas[k]}" value="0" inputmode="numeric"></div>`).join('')}
   <div><button class="solid" data-a="l_give" style="width:100%">Passar</button></div></div>`:'<p class="small">Crie outra ficha para fazer trocas.</p>'}</div>
 </div>
</div></section>`}

/* ================== SUBIR DE NÍVEL GUIADO ================== */
let nv=null;
function nvHTML(f){let body='';const prox=f.nivel+1;
 if(nv.step===1)body=f.nivel>=5?`<p>${esc(f.nome||'Este sobrevivente')} já está no Nível 5, o máximo. Ainda dá para gastar XP em passos de Estilo na aba Habilidades.</p><div class="row dgnav"><button class="solid" data-a="nv_close">Fechar</button></div>`
  :`<h3>1. Novo Nível de Vivência</h3><p>O mestre decide quando o bando sobe: ao fechar um trabalho complicado, resolver um problema antigo ou terminar uma aventura.</p><p style="font-size:22px;font-weight:900">Nível ${f.nivel} → <span style="color:var(--g)">${prox}</span></p><p class="small">Ao subir: pode trocar o Título e escolher um novo passo de Estilo de Sobrevivência.</p><div class="row dgnav"><button data-a="nv_close">Cancelar</button><button class="solid" data-a="nv_up">Subir para o Nível ${prox} ›</button></div>`;
 if(nv.step===2)body=`<h3>2. Título</h3><p class="small" style="margin-top:0">Quer trocar como é conhecido? O Título dá +1 Gota na Disposição escolhida após cada Descanso Sossegado.</p><div class="two"><div><label class="l" for="nvtit">Título</label><input id="nvtit" value="${esc(f.titulo)}" placeholder="Ex.: O Destruidor"></div><div><label class="l" for="nvdisp">Disposição</label>${sel('nvdisp',DISP.map(d=>[d[0],d[1]]),f.tituloDisp)}</div></div><div class="row dgnav"><button data-a="nv_skip" data-s="3">Manter</button><button class="solid" data-a="nv_tit">Salvar Título ›</button></div>`;
 if(nv.step===3){const opts=ESTILOS.map(([n,ps],i)=>{const p=ps.filter(([x])=>f.habs.some(h=>h.nome===n+' — '+x)).length;return [n,ps,i,p]}).filter(o=>o[3]<3).sort((a,b)=>(b[3]>0)-(a[3]>0));
  body=`<h3>3. Novo passo de Estilo</h3><p class="small" style="margin-top:0">Continue um Estilo que já tem (o passo seguinte) ou comece um novo pelo Passo 1.</p><div class="nvlist">${opts.map(([n,ps,i,p])=>`<button class="nvo" data-a="nv_passo" data-i="${i}"><b>${esc(n)}: Passo ${p+1}, ${esc(ps[p][0])}${p?' <span class="tag g">continua</span>':''}</b><small>${esc(ps[p][1])}</small></button>`).join('')}</div><div class="row dgnav"><button data-a="nv_skip" data-s="4">Pular</button></div>`}
 if(nv.step===4){const canXP=ESTILOS.some(([n,ps])=>{const p=ps.filter(([x])=>f.habs.some(h=>h.nome===n+' — '+x)).length;return p<3&&f.xp>=XPC[p]});
  body=`<h3>Pronto!</h3><p>${esc(f.nome||'O sobrevivente')} agora está no <b style="color:var(--g)">Nível ${f.nivel}</b>.</p>${canXP?`<p class="small">Com ${f.xp} XP, ainda dá para comprar passos de Estilo (regra opcional) na aba Habilidades.</p>`:''}<div class="row dgnav"><button class="solid" data-a="nv_close">Concluir</button></div>`}
 return `<div class="dgmodal" role="dialog" aria-modal="true" aria-label="Subir de nível"><div class="dgbox"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Subir de nível</h2><button class="ico" data-a="nv_close" aria-label="Fechar">✕</button></div><div class="dgsteps">${[1,2,3,4].map(i=>`<i class="${nv.step>=i?'on':''}"></i>`).join('')}</div>${body}</div></div>`}

/* ================== DADOS LIVRES E REGRAS ================== */
const REGRAS=[
 ['Teste','teste dado sucesso fracasso gota','Role 1d6. Com 4 ou mais é Sucesso. Com 3 ou menos é Fracasso, e você perde 1 Gota da Disposição usada no Teste.'],
 ['Teste Livre','livre sem custo','Quando o mestre deixa, a ação só precisa saber se dá certo: Fracasso não custa Gota. Serve para situações sem perigo real.'],
 ['Teste Sem Freio','sem freio sem gotas fadiga desespero','Dá para fazer mesmo sem Gotas, a qualquer momento. Sucesso sai perfeito. Fracasso complica tudo e põe uma Fadiga na Disposição. Se ela já tinha Fadiga, cada Fracasso Sem Freio causa 1 Ferida.'],
 ['Teste de Ignição','ignição preparar vantagem','Um Teste para se preparar: diga o efeito que quer e o mestre escolhe a Disposição. Sucesso dá Vantagem (ou o efeito) na próxima ação. Fracasso custa 1 Gota dessa Disposição.'],
 ['Vantagem e Desvantagem','vantagem desvantagem dados','Cada Vantagem adiciona um dado e você fica com o melhor; cada Desvantagem adiciona um dado e você fica com o pior. Elas se anulam uma a uma: 2 Vantagens e 1 Desvantagem viram 1 Vantagem.'],
 ['Gotas de Suor e Disposições','gotas fôlego equilíbrio raciocínio lucidez','São quatro Disposições: Fôlego (correr, brigar), Equilíbrio (atirar, dirigir, desviar), Raciocínio (pensar, construir) e Lucidez (convencer, lembrar, enganar). Cada uma guarda até 5 Gotas, a energia gasta nos Testes.'],
 ['Fadiga','fadiga cansaço','Com Fadiga numa Disposição, todo Teste com ela custa 1 Gota, dê certo ou não. Fadiga sai com itens específicos ou com uma Folga.'],
 ['Feridas','feridas barra dano','Cada Ferida risca uma caixa da Barra (6 caixas no normal). Encheu a Barra? Você ganha uma Fadiga na Disposição com mais Gotas, e cada Ferida a mais vira Trauma. Feridas saram com itens, habilidades ou descanso longo.'],
 ['Traumas e desmaio','trauma desmaio chance','Trauma é Ferida recebida com a Barra cheia. Só itens específicos ou a Folga tratam. Ao receber Trauma, role 1d6: se tirar igual ou menos que seu total de Traumas, desmaia. Desmaiado acorda depois de um Descanso Curto.'],
 ['Intoxicação','intoxicação bolhas sintomas','Cinco bolhas medem o quanto o corpo está estragado. Não impede ações, mas os sintomas aparecem e variam com a Estirpe. Na quinta bolha, é o fim da linha.'],
 ['Descansos','descanso curto sossegado folga gotas','Curto: 2 horas, +1 Gota (lugar hostil) ou +2 (favorável), no máximo 2 por dia. Sossegado: 6 horas de sono, +3 ou +4 Gotas, zera os Curtos e dá +1 Gota pelo Título. Folga: uma semana, tira as Fadigas, cura 1 Trauma (ou todas as Feridas, se não houver Trauma) e dá +8 Gotas.'],
 ['24 horas sem descanso','sono vigília','Passar um dia inteiro sem nenhum descanso dá uma Fadiga numa Disposição à sua escolha.'],
 ['Iniciativa','combate iniciativa ordem turno','Todo mundo rola 1d6; o maior age primeiro e a ordem se repete a cada rodada. Empate entre sobrevivente e oponente: o sobrevivente vai antes. Dá para atrasar sua vez, nunca adiantar.'],
 ['Arena e armas','arena casas distância corpo curta longa','A luta acontece em Casas de Distância. Armas Corpo a Corpo usam Fôlego; armas de Curta e Longa Distância usam Equilíbrio. Atacar fora da distância da arma custa Desvantagens (arremessar uma arma de mão, atirar de perto com rifle etc.).'],
 ['Ataque e estrago','ataque acerto estrago arma sina','Acertar um ataque causa 2 Feridas. Cada arma que errou no combate leva 1 estrago quando ele termina; com 5 estragos ela vira arma improvisada. Tirar 6 ativa a Sina da arma, se houver.'],
 ['Tralhas, Trecos e Tesouros','tralhas trecos tesouros montar desmontar','Tralhas são sucata de três tipos: Mecânica, Sintética e Orgânica. Trecos se montam com a receita de Tralhas e 1 Gota de Raciocínio, e se desmontam de volta. Tesouros não se montam: são achados ou trocados.'],
 ['Vasculhar e Fartura','vasculhar fartura saque procurar','A Fartura do lugar (De Baciada, Mahomeno ou Miserê) define se o Teste de Raciocínio é com Vantagem, comum ou com Desvantagem, e a tabela de d6 do que se acha.'],
 ['Máquinas de Guerra','máquina carro diesel tranco','Máquinas gastam Gotas de Diesel para agir e levam Trancos em vez de Feridas. O tipo (Carrancudo, Balanceado ou Ligeirinho) define quantos Trancos aguenta e quanto Diesel guarda.'],
 ['Níveis de Vivência','nível subir vivência título estilo','Todo sobrevivente começa no Nível 1 e chega no máximo ao 5. O mestre decide quando o bando sobe. Ao subir, dá para trocar o Título e pegar um novo passo de Estilo de Sobrevivência.'],
 ['XP (regra opcional)','xp experiência passo estilo','Ganha 1 XP a cada Fracasso que custou Gota (ou quando o mestre premiar). XP só compra passos de Estilo: Passo 1 custa 10, Passo 2 custa 15 e Passo 3 custa 20, sempre na ordem.'],
 ['Título','título gota sossegado','O Título é como o sobrevivente ficou conhecido. Ele aponta uma Disposição que ganha +1 Gota depois de cada Descanso Sossegado, e pode ser trocado ao subir de nível.']];
let tools={aba:'',q:'',n:2,res:null,hist:[]};
function toolsHTML(){const T=tools;
 if(T.aba==='rolar'){const r=T.res;return `<div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Dados livres</h3><button class="ico sm" data-t="fechar" aria-label="Fechar">✕</button></div>
  <p class="small" style="margin:4px 0 10px">Para tabelas, sorteios e decisões rápidas. Não gasta Gotas.</p>
  ${secTogHTML()}<div class="tdice"><button data-t="d" data-x="d3">d3</button><button data-t="d" data-x="d6">d6</button><button data-t="d" data-x="d66">d66</button><button data-t="d" data-x="nd6">${T.n}d6</button></div>
  <div class="row" style="margin-top:8px"><span class="small">Quantos d6:</span><div class="counter"><button class="ico" data-t="n" data-d="-1" aria-label="Menos dados">−</button><b>${T.n}</b><button class="ico" data-t="n" data-d="1" aria-label="Mais dados">+</button></div></div>
  ${r?`<div class="tres diceres">${r.dice.map(x=>dieHTML(x)).join('')}<span class="tot">${esc(r.tot)}</span></div>`:''}
  ${allRolls().length?`<h4 class="sfxh">Últimas rolagens</h4>${rollsHTML(6,true)}`:''}`}
 const q=T.q.trim().toLowerCase();const L=REGRAS.filter(r=>!q||(r[0]+' '+r[1]+' '+r[2]).toLowerCase().includes(q));
 return `<div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Consulta rápida de regras</h3><button class="ico sm" data-t="fechar" aria-label="Fechar">✕</button></div>
  <input id="tq" type="search" placeholder="Buscar: fadiga, iniciativa, descanso…" aria-label="Buscar regra" value="${esc(T.q)}" style="margin:10px 0 4px">
  <p class="small" style="margin:0 0 6px">Resumos para consulta na mesa. Na dúvida, vale o livro e a palavra do mestre.</p>
  <div id="tregras">${L.map((r,i)=>`<details class="regra"${q&&i<3?' open':''}><summary>${esc(r[0])}</summary><p>${esc(r[2])}</p></details>`).join('')||'<p class="small">Nada encontrado.</p>'}</div>`}
function toolsRender(){const el=$('#tools');if(!el)return;el.classList.toggle('hidden',!tools.aba);document.querySelectorAll('.fab').forEach(b=>b.classList.toggle('on',b.dataset.t===tools.aba));if(!tools.aba){el.innerHTML='';return}el.innerHTML=toolsHTML();
 const r=tools.res;if(r&&r.fresh){r.fresh=false;rolarDados('.tres .die.d3')}}
function rolarLivre(x){let dice=[],tot;
 if(x==='d3'){const v=d6();dice=[v];tot=String(Math.ceil(v/2))}
 else if(x==='d6'){dice=[d6()];tot=String(dice[0])}
 else if(x==='d66'){dice=[d6(),d6()];tot=dice.join('')}
 else{dice=Array.from({length:tools.n},d6);tot=String(dice.reduce((a,b)=>a+b,0))}
 const nm=x==='nd6'?tools.n+'d6':x;tools.res={dice,tot,fresh:true};const txt=nm+': '+dice.join(', ')+(x==='nd6'||x==='d3'?' = '+tot:'');tools.hist.unshift(hhmm(Date.now())+' · '+txt);tools.hist.length=Math.min(tools.hist.length,20);
 pushRoll('Rolagem livre',txt,null,{d:dice,lb:nm,tot});sDice(dice.length);toolsRender()}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-t]');if(!b||!b.closest('.fabs,#tools'))return;const t=b.dataset.t;
 if(t==='escudo'){escAberto=!escAberto;if(escAberto){tools.aba='';toolsRender();if(vtt.aqui&&CIDADES[vtt.aqui])mapaSel=vtt.aqui}escRender();if(escAberto){const x=$('#escudo .eschd button');if(x)x.focus()}return}
 if(t==='rolar'||t==='regras'){tools.aba=tools.aba===t?'':t;if(tools.aba&&escAberto){escAberto=false;escRender()}toolsRender();if(tools.aba==='regras'){const i=$('#tq');if(i&&matchMedia('(pointer:fine)').matches)i.focus()}return}
 if(t==='fechar'){tools.aba='';toolsRender();return}
 if(t==='n'){tools.n=clamp(tools.n+(+b.dataset.d),1,10);toolsRender();return}
 if(t==='d')rolarLivre(b.dataset.x)});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&tools.aba){tools.aba='';toolsRender()}});
document.addEventListener('keydown',ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.jn!==undefined){if(ev.key==='Enter'){ev.preventDefault();A.en_jnok()}else if(ev.key==='Escape'){jnEd='';render()}}});

/* ================== MODO SESSÃO ================== */
function sessaoHTML(f){const r=roll.res;const tot=f.fer.length,fe=f.fer.filter(Boolean).length,tr=traumas(f);
 const itens=f.bolsos.map((b,i)=>[b,i,findCat(b.nome)]).filter(([b])=>b.nome.trim());
 return `<section class="band" data-tab="sessao"><div class="wrap">
 <div class="shead">${avatar(f)}<div><h2>${esc(f.nome||'Sobrevivente')}</h2><p class="small" style="margin:2px 0 0">${f.titulo?esc(f.titulo)+' · ':''}Nível ${f.nivel} · ${f.xp} XP${f.desmaiado?' · <b style="color:var(--pink)">DESMAIADO</b>':''}</p></div></div>
 <div class="sgrid">
  <div class="card">
   <div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Disposições</h3><div class="counter"><button class="ico" data-a="rv" data-d="-1" aria-label="Mais desvantagem">−</button><b>${roll.vant>0?'+'+roll.vant:roll.vant}</b><button class="ico" data-a="rv" data-d="1" aria-label="Mais vantagem">+</button><span class="small">${roll.vant>0?'vantagem':roll.vant<0?'desvantagem':'normal'}</span></div></div>
   ${f.pend?`<div class="pend show"><span>${f.pend>0?f.pend+' Gota(s) para distribuir: toque nas gotas vazias.':-f.pend+' Gota(s) para remover.'}</span><button data-a="pend0">Ignorar</button></div>`:''}
   ${DISP.map(([k,n])=>`<div class="srow"><span class="nm">${n}<button class="sfad${f.disp[k].fad?' on':''}" data-a="fad" data-k="${k}" aria-pressed="${f.disp[k].fad}" style="margin-left:6px">fadiga</button></span><div class="drops">${drops(f,k)}</div><div class="sbtns"><button class="solid" data-a="s_test" data-k="${k}" data-t="teste" aria-label="Teste de ${n}">Testar</button><button data-a="s_test" data-k="${k}" data-t="semfreio" aria-label="Teste Sem Freio de ${n}" title="Sem Freio">S/F</button></div></div>`).join('')}
   <div class="sres" aria-live="polite">${r?`<div class="diceres">${r.dice.map((x,i)=>dieHTML(x,x===r.keep&&r.dice.indexOf(x)===i?(r.ok?'kept':'kept bad'):'drop0')).join('')}</div><div class="verdict${r.ok?'':' bad'}" style="font-size:26px">${r.ok?'Sucesso!':'Fracasso'}</div><p class="small" style="margin:2px 0 0">${esc(r.nm)}${r.fx&&r.fx.length?' · '+esc(r.fx.join(', ')):''}${r.extra?' · '+esc(r.extra):''}</p>`:'<p class="small">Toque em Testar numa Disposição. Ajuste vantagem acima.</p>'}</div>
  </div>
  <div class="card">
   <h3 style="margin-top:0">Feridas <span class="small">${fe}/${tot}${tr?' · '+tr+' Trauma':''}</span></h3>
   <div class="boxes">${f.fer.map((x,i)=>`<button class="box" data-a="fer" data-i="${i}" aria-label="Caixa ${i+1}: ${['vazia','ferida','trauma'][x]}">${x?`<svg viewBox="0 0 40 40"><line x1="6" y1="34" x2="34" y2="6"/>${x===2?'<line x1="6" y1="6" x2="34" y2="34"/>':''}</svg>`:''}</button>`).join('')}</div>
   <div class="row" style="margin-top:8px"><button class="red" data-a="dano" data-n="1">+1 Ferida</button><button data-a="curar">Curar 1</button>${f.desmaiado?'<button data-a="acordar">Acordar</button>':''}</div>
   <h3>Intoxicação</h3><div class="row">${Array.from({length:5},(_,i)=>`<button class="bub${i<f.intox?' on':''}" data-a="intox" data-i="${i}" aria-label="Bolha ${i+1}"></button>`).join('')}</div>
   <h3>Armas</h3>${f.armas.length?`<div class="sitems">${f.armas.map((a,i)=>`<div class="sitem"><span><b>${esc(a.nome||'Arma')}</b> <span class="small">${esc(DIST[a.dist][0])} · estrago ${a.estr}/5</span></span><button class="solid" data-a="atacar" data-i="${i}">Atacar</button></div>`).join('')}</div>`:'<p class="small">Sem armas.</p>'}
   <h3>Bolsos</h3>${itens.length?`<div class="sitems">${itens.map(([b,i,c])=>`<div class="sitem"><span>${esc(b.nome)}</span>${c&&c.fx?`<button data-a="usar" data-i="${i}">Usar</button>`:''}</div>`).join('')}</div>`:'<p class="small">Bolsos vazios.</p>'}
   <p class="small" style="margin:10px 0 0">Tralhas: M ${f.tralhas.m} · S ${f.tralhas.s} · O ${f.tralhas.o}</p>
   <button class="solid dgbtn" style="margin-top:12px" data-a="dg_open">Descanso guiado ›<small>${f.curtos}/2 Descansos Curtos hoje</small></button>
  </div>
 </div>
</div></section>`}

/* ================== SOM AMBIENTE (mesa de som) ================== */
const SONS=[['chuva','Chuva ácida','🌧'],['tempestade','Tempestade','⛈'],['vento','Vento no ferro-velho','🌬'],['mar','Mar da Baía','🌊'],['fogueira','Fogueira','🔥'],['motor','Motor na estrada','🚗'],['cidade','Cidade neon','🌃'],['boteco','Boteco abafado','🍺'],['fabrica','Fábrica velha','⚙'],['caverna','Esgoto e goteiras','💧'],['radio','Rádio chiando','📻'],['tenebra','Tenebra','👁'],['coracao','Coração acelerado','💓'],['perseguicao','Perseguição punk','🥁']];
const SFX=[['trovao','Trovão'],['tiro','Tiro'],['explosao','Explosão'],['rugido','Rugido'],['sirene','Sirene'],['porta','Porta de ferro'],['alarme','Alarme'],['sussurro','Sussurro']];
const SONN=Object.fromEntries(SONS.map(x=>[x[0],x[1]]));
const AMB={layers:{},master:null};
function ambVol(){if(AMB.master)AMB.master.gain.value=(+prefs.vol||0)/100*.7}
function ambOut(){const c=actx();if(!c)return null;if(!AMB.master){AMB.master=c.createGain();AMB.master.connect(c.destination)}ambVol();return c}
function layerOff(k){const L=AMB.layers[k];if(!L)return;delete AMB.layers[k];L.on=false;L.timers.forEach(t=>{clearInterval(t);clearTimeout(t)});const c=SND.ctx;try{L.g.gain.setTargetAtTime(0,c.currentTime,.25)}catch(e){}
 setTimeout(()=>L.nodes.forEach(n=>{try{n.stop&&n.stop()}catch(e){}try{n.disconnect()}catch(e){}}),1600)}
function ambStop(){Object.keys(AMB.layers).forEach(layerOff);if(AUDE){try{AUDE.musica.parar(.3);AUDE.cena.desmontar();V3.somAtual='';V3.somKey=''}catch(e){}}}
const wshape=(c,amt)=>{const w=c.createWaveShaper();const n=1024,cv=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/n-1;cv[i]=(1+amt)*x/(1+amt*Math.abs(x))}w.curve=cv;return w};
/* toca um som curto num destino; devolve nada */
function hit(c,dest,o){const t=o.t||c.currentTime;const g=c.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(o.v||.3,t+(o.a||.005));g.gain.exponentialRampToValueAtTime(0.0001,t+(o.a||.005)+(o.d||.2));
 let src;if(o.osc){src=c.createOscillator();src.type=o.osc;src.frequency.setValueAtTime(o.f||220,t);if(o.f2)src.frequency.exponentialRampToValueAtTime(o.f2,t+(o.fd||o.d||.2))}else{src=c.createBufferSource();src.buffer=nbuf(c,(o.a||.005)+(o.d||.2)+.05)}
 let node=src;if(o.ft){const f=c.createBiquadFilter();f.type=o.ft;f.frequency.setValueAtTime(o.ff||1000,t);if(o.ff2)f.frequency.exponentialRampToValueAtTime(o.ff2,t+(o.d||.2));f.Q.value=o.q||1;node.connect(f);node=f}
 if(o.pan!=null&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=o.pan;node.connect(p);node=p}
 node.connect(g).connect(dest);src.start(t);src.stop(t+(o.a||.005)+(o.d||.2)+.06)}
function thunder(c,dest,v=1){const t=c.currentTime;hit(c,dest,{t,ft:'highpass',ff:1800,d:.25,v:.25*v});hit(c,dest,{t:t+.05,ft:'lowpass',ff:900,ff2:120,a:.04,d:2.8,v:.9*v});hit(c,dest,{t:t+.3,ft:'lowpass',ff:260,a:.3,d:3.2,v:.7*v})}
const SFXF={
 trovao:(c,d)=>thunder(c,d,1.2),
 tiro:(c,d)=>{const t=c.currentTime;hit(c,d,{t,ft:'lowpass',ff:5000,ff2:300,d:.35,v:1});hit(c,d,{t,osc:'sine',f:140,f2:40,d:.25,v:.8});hit(c,d,{t:t+.12,ft:'bandpass',ff:900,d:.8,v:.15})},
 explosao:(c,d)=>{const t=c.currentTime;const w=wshape(c,8);w.connect(d);hit(c,w,{t,ft:'lowpass',ff:2400,ff2:90,a:.01,d:3,v:.9});hit(c,d,{t,osc:'sine',f:90,f2:25,d:1.4,v:1});hit(c,d,{t:t+.2,ft:'highpass',ff:3000,d:1.6,v:.08})},
 rugido:(c,d)=>{const t=c.currentTime;const o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(70,t);o.frequency.linearRampToValueAtTime(115,t+.5);o.frequency.linearRampToValueAtTime(55,t+1.8);const v=c.createOscillator();v.frequency.value=24;const vg=c.createGain();vg.gain.value=14;v.connect(vg).connect(o.frequency);
  const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=480;bp.Q.value=1.2;const w=wshape(c,5);const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.7,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+2);o.connect(w).connect(bp).connect(g).connect(d);o.start(t);v.start(t);o.stop(t+2.1);v.stop(t+2.1);hit(c,d,{t,ft:'bandpass',ff:700,q:.8,a:.25,d:1.6,v:.25})},
 sirene:(c,d)=>{const t=c.currentTime;const o=c.createOscillator();o.type='triangle';for(let i=0;i<3;i++){o.frequency.setValueAtTime(620,t+i*1.1);o.frequency.linearRampToValueAtTime(980,t+i*1.1+.55);o.frequency.linearRampToValueAtTime(620,t+i*1.1+1.1)}const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.2);g.gain.setValueAtTime(.18,t+3);g.gain.exponentialRampToValueAtTime(.0001,t+3.4);o.connect(g).connect(d);o.start(t);o.stop(t+3.5)},
 porta:(c,d)=>{const t=c.currentTime;hit(c,d,{t,osc:'sawtooth',f:300,f2:520,fd:.9,a:.1,d:.9,v:.06,ft:'bandpass',ff:1400,q:6});[0,.95].forEach(x=>{hit(c,d,{t:t+x+.0,ft:'bandpass',ff:1600,q:9,d:.9,v:.5});hit(c,d,{t:t+x,osc:'square',f:183,d:.7,v:.1});hit(c,d,{t:t+x,osc:'square',f:277,d:.6,v:.08});hit(c,d,{t:t+x,osc:'sine',f:70,f2:40,d:.4,v:.5})})},
 alarme:(c,d)=>{const t=c.currentTime;for(let i=0;i<8;i++)hit(c,d,{t:t+i*.28,osc:'square',f:i%2?660:880,a:.01,d:.2,v:.09})},
 sussurro:(c,d)=>{const t=c.currentTime;for(let i=0;i<6;i++)hit(c,d,{t:t+i*.35+Math.random()*.2,ft:'bandpass',ff:1800+Math.random()*2200,q:7,a:.15,d:.5+Math.random()*.6,v:.35,pan:Math.random()*2-1})}};
function tocarSfx(k){const c=ambOut();if(!c||!SFXF[k])return;const g=c.createGain();g.gain.value=.9;g.connect(AMB.master);try{SFXF[k](c,g)}catch(e){}setTimeout(()=>{try{g.disconnect()}catch(e){}},6000)}
function layerOn(k,lvl){const c=ambOut();if(!c)return;let L=AMB.layers[k];const alvo=Math.max(0,Math.min(1,(lvl==null?70:lvl)/100));
 if(L){L.g.gain.setTargetAtTime(alvo,c.currentTime,.2);return}
 const g=c.createGain();g.gain.value=0.0001;g.connect(AMB.master);g.gain.setTargetAtTime(alvo,c.currentTime,.5);
 L=AMB.layers[k]={g,nodes:[g],timers:[],on:true};
 const N=(n)=>{L.nodes.push(n);return n};
 const noise=(dur=2)=>{const s=N(c.createBufferSource());s.buffer=nbuf(c,dur);s.loop=true;s.start();return s};
 const filt=(type,f,q=1)=>{const x=N(c.createBiquadFilter());x.type=type;x.frequency.value=f;x.Q.value=q;return x};
 const gain=v=>{const x=N(c.createGain());x.gain.value=v;return x};
 const osc=(type,f)=>{const o=N(c.createOscillator());o.type=type;o.frequency.value=f;o.start();return o};
 const lfo=(f,amt,param)=>{const o=osc('sine',f);const a=gain(amt);o.connect(a).connect(param)};
 const every=(ms,fn)=>L.timers.push(setInterval(()=>{if(L.on&&c.state==='running')fn(c.currentTime)},ms));
 const random=(min,max,fn)=>{const go=()=>{if(!L.on)return;if(c.state==='running')fn(c.currentTime);L.timers.push(setTimeout(go,min+Math.random()*(max-min)))};L.timers.push(setTimeout(go,min/3))};
 const chuva=()=>{noise(3).connect(filt('bandpass',2400,.5)).connect(gain(.45)).connect(g);noise(2).connect(filt('lowpass',500)).connect(gain(.55)).connect(g);
  every(280,t=>{for(let i=0;i<3;i++)hit(c,g,{t:t+Math.random()*.28,osc:'sine',f:1800+Math.random()*2600,a:.003,d:.04,v:.05,pan:Math.random()*1.6-.8})})};
 const seq=(bpm,steps,fn)=>{const dur=60/bpm/4;let next=c.currentTime+.1,i=0;every(25,()=>{while(next<c.currentTime+.15){fn(i%steps,next,dur);next+=dur;i++}if(next<c.currentTime)next=c.currentTime+.05})};
 switch(k){
 case 'chuva':chuva();break;
 case 'tempestade':chuva();noise(3).connect(filt('lowpass',140)).connect(gain(.5)).connect(g);random(7000,16000,()=>thunder(c,g,.6+Math.random()*.5));break;
 case 'vento':{const bp=filt('bandpass',500,1.6);const vg=gain(.45);noise(4).connect(bp).connect(vg).connect(g);lfo(.07,320,bp.frequency);lfo(.11,.25,vg.gain);
  const lp=filt('lowpass',160);noise(3).connect(lp).connect(gain(.5)).connect(g);random(3000,7000,t=>hit(c,g,{t,ft:'bandpass',ff:900,ff2:1600,q:9,a:.6,d:1.4,v:.08,pan:Math.random()*2-1}));break}
 case 'mar':{const wg=gain(.35);noise(4).connect(filt('lowpass',650)).connect(wg).connect(g);lfo(.09,.3,wg.gain);const fg=gain(.08);noise(3).connect(filt('highpass',1600)).connect(fg).connect(g);lfo(.09,.07,fg.gain);
  random(5000,9000,t=>hit(c,g,{t,osc:'sine',f:1700,f2:1300,a:.02,d:.18,v:.03,pan:-.6}));break}
 case 'fogueira':{noise(3).connect(filt('lowpass',380)).connect(gain(.35)).connect(g);const hg=gain(.06);noise(2).connect(filt('bandpass',1200,.7)).connect(hg).connect(g);lfo(.3,.04,hg.gain);
  every(70,t=>{if(Math.random()<.35)hit(c,g,{t:t+Math.random()*.07,ft:'highpass',ff:1500+Math.random()*3000,a:.001,d:.01+Math.random()*.03,v:.15+Math.random()*.35,pan:Math.random()-.5})});break}
 case 'motor':{const o=osc('sawtooth',38),o2=osc('square',19.3);const lp=filt('lowpass',180);const mg=gain(.35);lfo(.25,6,o.frequency);o.connect(lp);o2.connect(lp);lp.connect(mg).connect(g);noise(2).connect(filt('lowpass',320)).connect(gain(.28)).connect(g);
  random(6000,12000,t=>hit(c,g,{t,osc:'sawtooth',f:45,f2:75,fd:1.2,a:.3,d:1.3,v:.12,ft:'lowpass',ff:260}));break}
 case 'cidade':{osc('sine',60).connect(gain(.025)).connect(g);osc('sine',120).connect(gain(.012)).connect(g);const tg=gain(.3);noise(4).connect(filt('lowpass',260)).connect(tg).connect(g);lfo(.05,.12,tg.gain);
  every(90,t=>{if(Math.random()<.12)hit(c,g,{t,ft:'bandpass',ff:6000,q:12,a:.002,d:.03,v:.05})});
  random(12000,24000,t=>{const o=c.createOscillator();o.type='triangle';for(let i=0;i<3;i++){o.frequency.setValueAtTime(600,t+i*1.2);o.frequency.linearRampToValueAtTime(900,t+i*1.2+.6);o.frequency.linearRampToValueAtTime(600,t+i*1.2+1.2)}const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=1100;const sg=c.createGain();sg.gain.setValueAtTime(.0001,t);sg.gain.exponentialRampToValueAtTime(.025,t+1.2);sg.gain.exponentialRampToValueAtTime(.0001,t+3.6);const p=c.createStereoPanner?c.createStereoPanner():c.createGain();if(p.pan)p.pan.value=Math.random()*1.6-.8;o.connect(f).connect(sg).connect(p).connect(g);o.start(t);o.stop(t+3.7)});break}
 case 'boteco':{const lp=filt('lowpass',260);lp.connect(gain(.9)).connect(g);seq(118,16,(s,t)=>{if(s%4===0)hit(c,lp,{t,osc:'sine',f:110,f2:45,d:.22,v:.7});if(s%4===2)hit(c,lp,{t,osc:'sawtooth',f:[55,55,65,49][(s/4|0)%4],d:.18,v:.18})});
  [420,640,900].forEach((fq,i)=>{const mg=gain(.06);noise(3).connect(filt('bandpass',fq,2.5)).connect(mg).connect(g);lfo(.4+i*.23,.05,mg.gain)});
  random(4000,9000,t=>{hit(c,g,{t,osc:'sine',f:3100+Math.random()*600,a:.002,d:.5,v:.04,pan:Math.random()*1.4-.7});hit(c,g,{t:t+.09,osc:'sine',f:3500,a:.002,d:.3,v:.02})});break}
 case 'fabrica':{osc('sawtooth',50).connect(filt('lowpass',120)).connect(gain(.12)).connect(g);seq(96,16,(s,t)=>{if(s%4===0){hit(c,g,{t,ft:'bandpass',ff:1300,q:8,d:.25,v:.5});hit(c,g,{t,osc:'square',f:183,d:.16,v:.05});hit(c,g,{t,osc:'square',f:271,d:.12,v:.04})}if(s===0||s===10)hit(c,g,{t,osc:'sine',f:65,f2:32,d:.35,v:.6});if(s%2===1)hit(c,g,{t,ft:'highpass',ff:5000,d:.03,v:.05})});
  random(6000,11000,t=>hit(c,g,{t,ft:'highpass',ff:2600,a:.4,d:1.6,v:.15,pan:Math.random()-.5}));break}
 case 'caverna':{osc('sine',55).connect(gain(.05)).connect(g);osc('sine',82.6).connect(gain(.025)).connect(g);noise(3).connect(filt('lowpass',120)).connect(gain(.25)).connect(g);
  const dl=N(c.createDelay(1));dl.delayTime.value=.31;const fb=gain(.45);const dlp=filt('lowpass',1800);dl.connect(dlp).connect(fb).connect(dl);dlp.connect(g);
  random(500,1800,t=>{const f=900+Math.random()*900;hit(c,g,{t,osc:'sine',f,f2:f*.45,fd:.06,a:.002,d:.08,v:.14});hit(c,dl,{t,osc:'sine',f,f2:f*.45,fd:.06,a:.002,d:.08,v:.1})});break}
 case 'radio':{noise(2).connect(filt('bandpass',1400,2)).connect(gain(.3)).connect(g);const o=osc('sine',620);const lg=gain(120);osc('sine',.13).connect(lg).connect(o.frequency);o.connect(gain(.03)).connect(g);
  every(450,t=>hit(c,g,{t:t+Math.random()*.4,ft:'highpass',ff:2000,a:.001,d:.03,v:.2+Math.random()*.3}));break}
 case 'tenebra':{const lp=filt('lowpass',320,3);lfo(.05,180,lp.frequency);[55,58.3,82.4,110.7].forEach((f,i)=>osc(i%2?'sawtooth':'triangle',f).connect(gain(.07)).connect(lp));lp.connect(gain(.8)).connect(g);
  const sh=gain(.05);noise(3).connect(filt('bandpass',3000,4)).connect(sh).connect(g);lfo(.17,.04,sh.gain);
  random(3500,8000,()=>SFXF.sussurro(c,g));random(9000,18000,t=>hit(c,g,{t,osc:'sine',f:1240,f2:1180,a:1.2,d:2.5,v:.03}));break}
 case 'coracao':{const lp=filt('lowpass',140);lp.connect(gain(1.2)).connect(g);every(780,t=>{hit(c,lp,{t,osc:'sine',f:70,f2:38,d:.16,v:.9});hit(c,lp,{t:t+.22,osc:'sine',f:62,f2:36,d:.2,v:.6})});noise(3).connect(filt('lowpass',300)).connect(gain(.06)).connect(g);break}
 case 'perseguicao':{const w=wshape(c,6);const blp=filt('lowpass',700);w.connect(blp).connect(gain(.18)).connect(g);const RIFF=[41.2,41.2,49,55,41.2,41.2,61.7,55];
  seq(172,16,(s,t,d)=>{if(s===0||s===8||s===10)hit(c,g,{t,osc:'sine',f:150,f2:45,d:.18,v:.75});if(s===4||s===12){hit(c,g,{t,ft:'highpass',ff:1200,d:.16,v:.35});hit(c,g,{t,osc:'triangle',f:220,f2:150,d:.08,v:.2})}
   if(s%2===0)hit(c,g,{t,ft:'highpass',ff:7000,d:.035,v:.09});if(s%2===0){const f=RIFF[(s/2)%8];hit(c,w,{t,osc:'sawtooth',f:f*2,d:d*1.7,v:.5,a:.003});hit(c,w,{t,osc:'square',f:f*2.005,d:d*1.7,v:.25,a:.003})}});break}
 }}
/* ================== PREFERÊNCIAS, TEMAS E SONS ================== */
let prefs={tema:'roxo',som:true,mestre:false,camp:'',margem:1,amb:'',vol:40};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('tenebra.prefs')||'{}'))}catch(e){}
function savePrefs(){try{localStorage.setItem('tenebra.prefs',JSON.stringify(prefs))}catch(e){}}
/* estado do som da mesa (o mestre manda; quem segue ouve igual) */
let somMesa={amb:{},mus:null,sfx:null,upd:0};let somSfxVisto='';
try{const L=JSON.parse(localStorage.getItem('tenebra.som')||'null');if(L&&L.amb)somMesa.amb=L.amb;if(L&&L.mus)somMesa.mus=L.mus}catch(e){}
if(!Object.keys(somMesa.amb).length&&prefs.amb)somMesa.amb={[prefs.amb]:70};

function applyPrefs(){const am=$('#amb');if(am)am.value=prefs.amb||'';const vo=$('#vol');if(vo)vo.value=prefs.vol;if(!prefs.som)ambStop();document.body.dataset.theme=prefs.tema;document.body.classList.toggle('mestre',!!prefs.mestre);const b=$('#som');if(b){b.textContent='Som: '+(prefs.som?'ligado':'desligado');b.setAttribute('aria-pressed',String(!!prefs.som))}const t=$('#tema');if(t)t.value=prefs.tema;const m=$('#mestre');if(m)m.checked=!!prefs.mestre}
const SND={ctx:null};
function actx(){if(!prefs.som)return null;try{SND.ctx=SND.ctx||new (window.AudioContext||window.webkitAudioContext)();if(SND.ctx.state==='suspended')SND.ctx.resume();return SND.ctx}catch(e){return null}}
function nbuf(c,d){const b=c.createBuffer(1,Math.max(1,c.sampleRate*d|0),c.sampleRate);const a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;return b}
function env(c,g,t,a,peak,dec){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+dec)}
function sWhoosh(){const c=actx();if(!c)return;const t=c.currentTime;const n=c.createBufferSource();n.buffer=nbuf(c,.5);const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(350,t);f.frequency.exponentialRampToValueAtTime(3200,t+.3);const g=c.createGain();env(c,g,t,.08,.22,.32);n.connect(f).connect(g).connect(c.destination);n.start(t);n.stop(t+.5)}
function sDice(k){const c=actx();if(!c)return;const t0=c.currentTime;const hits=4+Math.min(4,k||1);for(let i=0;i<hits;i++){const t=t0+i*.07+Math.random()*.03;const o=c.createOscillator();o.type='square';o.frequency.value=1500+Math.random()*1800;const g=c.createGain();env(c,g,t,.003,.06*(1-i/hits)+.02,.05);const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=900;o.connect(hp).connect(g).connect(c.destination);o.start(t);o.stop(t+.08)}}
function sResult(ok){const c=actx();if(!c)return;const t=c.currentTime+.02;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=ok?2600:900;const g=c.createGain();env(c,g,t,.01,.12,ok?.35:.45);lp.connect(g).connect(c.destination);
 (ok?[220,277.2,329.6,440]:[98,103.8]).forEach((fq,i)=>{const o=c.createOscillator();o.type=ok?'square':'sawtooth';o.frequency.setValueAtTime(fq,t);if(!ok)o.frequency.exponentialRampToValueAtTime(fq*.7,t+.4);o.detune.value=(i%2?8:-8);o.connect(lp);o.start(t+(ok?i*.03:0));o.stop(t+.5)})}
function sShatter(){const c=actx();if(!c)return;const t=c.currentTime;const n=c.createBufferSource();n.buffer=nbuf(c,.9);const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=1800;const g=c.createGain();env(c,g,t,.005,.5,.7);n.connect(hp).connect(g).connect(c.destination);n.start(t);n.stop(t+.9);
 for(let i=0;i<7;i++){const tt=t+.02+Math.random()*.25;const o=c.createOscillator();o.type='sine';o.frequency.value=2500+Math.random()*4500;const gg=c.createGain();env(c,gg,tt,.002,.07,.25+Math.random()*.3);o.connect(gg).connect(c.destination);o.start(tt);o.stop(tt+.7)}
 const o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(38,t+.35);const gl=c.createGain();env(c,gl,t,.005,.6,.4);o.connect(gl).connect(c.destination);o.start(t);o.stop(t+.5)}

/* ================== HISTÓRICO DE ROLAGENS E DADOS ANIMADOS ================== */
let rolls=[];try{rolls=JSON.parse(localStorage.getItem('tenebra.rolls')||'[]')}catch(e){}
function pushRoll(nome,txt,ok,x={}){const sec=!!(x.sec||(podeSec()&&rSec));rolls.unshift({t:Date.now(),nome,txt,ok,d:x.d||null,k:x.k??null,lb:x.lb||'',tot:x.tot||'',sec});if(rolls.length>60)rolls.length=60;try{localStorage.setItem('tenebra.rolls',JSON.stringify(rolls))}catch(e){}if(canDb())wdoc('rol/'+uid,()=>({l:rolls.filter(r=>!r.sec).slice(0,15).map(r=>({t:r.t,nome:r.nome,txt:r.txt,ok:r.ok,d:r.d||null,k:r.k??null,lb:r.lb||'',tot:r.tot||''})),upd:Date.now()}),900)}
const hhmm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const RCOR=['#b54dff','#3dff7a','#29d8ff','#ffb020','#ff3d8b','#7dff3d','#ff6a1f','#e0b3ff'];
const rcor=n=>{let h=0;for(const c of String(n||''))h=(h*31+c.charCodeAt(0))|0;return RCOR[Math.abs(h)%RCOR.length]};
function rollInfo(r){let lb=r.lb,d=r.d;const m=String(r.txt||'').match(/^(.*?):\s*([\d,\s]+)/);if(!lb)lb=m?m[1]:String(r.txt||'');if(!d&&m)d=m[2].split(',').map(x=>+x.trim()).filter(Boolean);
 const fx=(String(r.txt||'').match(/\(([^)]*)\)\s*$/)||[])[1]||'';return {lb,d:d||[],fx}}
function rollsHTML(max=20,compact=false){const RL=allRolls();if(!RL.length)return '<p class="vazio-msg">Nenhuma rolagem ainda.</p>';
 return `<ol class="rfeed${compact?' cmp':''}">${RL.slice(0,max).map((r,i)=>{const I=rollInfo(r);const c=rcor(r.nome);let kept=false;
  const dice=I.d.slice(0,8).map(v=>{const k=!kept&&r.k!=null&&v===r.k;if(k)kept=true;return `<span class="md6${k?' k':''}${r.k!=null&&!k?' x':''}">${v}</span>`}).join('');
  const res=r.ok===true?'<span class="rres ok">Sucesso</span>':r.ok===false?'<span class="rres bad">Fracasso</span>':(r.tot?`<span class="rres neu">${esc(r.tot)}</span>`:'');
  return `<li class="rl ${r.ok===true?'ok':r.ok===false?'bad':'neu'}${i===0?' new':''}${r.sec?' sec':''}" style="--c:${c}"><span class="rav" aria-hidden="true">${esc(iniciais(r.nome))}</span>
   <div class="rb"><div class="rh"><b>${esc(r.nome)}</b>${r.sec?'<span class="rsecb">secreta</span>':r.eu?'<span class="reu">você</span>':''}<time>${hhmm(r.t)}</time></div><div class="rlb">${esc(I.lb)}</div><div class="rft">${dice?`<div class="rdc" aria-label="Dados: ${I.d.join(', ')}">${dice}</div>`:'<span></span>'}${res}</div>${I.fx?`<div class="rfx">${esc(I.fx)}</div>`:''}</div></li>`}).join('')}</ol>`}
function fitTA(t){if(!t.offsetParent)return;t.style.height='auto';t.style.height=(t.scrollHeight+4)+'px'}
document.addEventListener('input',e=>{if(e.target.classList&&e.target.classList.contains('bioefx'))fitTA(e.target)});
function afterRender(){try{v3Montar()}catch(e){console.error(e)}
requestAnimationFrame(()=>document.querySelectorAll('.bioefx').forEach(fitTA));
 if(roll.fresh){roll.fresh=false;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;const res=roll.res;
  if(!reduce){rolarDados('.diceres .die.d3');
   document.querySelectorAll('.verdict').forEach(v=>{v.classList.add('wait');setTimeout(()=>v.classList.remove('wait'),900)});
   if(res)setTimeout(()=>sResult(res.ok),880)}else if(res)sResult(res.ok)}
}

/* ================== GRUPOS ================== */
function grupos(){return [...new Set(fichas.map(x=>(x.grupo||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'))}

/* ================== MESA DO MESTRE ================== */
let combate=null;try{combate=JSON.parse(localStorage.getItem('tenebra.combate')||'null')}catch(e){}
function saveCombate(){try{localStorage.setItem('tenebra.combate',JSON.stringify(combate))}catch(e){}if(papel==='mestre'||papel==='local'){vtt.turno=combate&&combate.ordem&&combate.ordem.length?{ordem:combate.ordem.filter(o=>byId(o.id)).map(o=>({id:o.id,nome:byId(o.id).nome||'Sem nome',ini:o.ini,cor:byId(o.id).npc?'#ff3d4f':'#b54dff'})),atual:combate.atual,rodada:combate.rodada}:null;vttUpd=Date.now();vttSalvar()}}
const byId=id=>fichas.find(x=>x.id===id);
function mesaFichas(){return fichas.filter(x=>x.mesa)}
function autoDistribuir(x){let n=x.pend||0;while(n>0){const ks=['f','e','r','l'].filter(k=>x.disp[k].g<MAXG);if(!ks.length)break;ks.sort((a,b)=>x.disp[a].g-x.disp[b].g);x.disp[ks[0]].g++;n--}x.pend=0}
function mcardHTML(x){syncFer(x);const tot=x.fer.length,fe=x.fer.filter(Boolean).length,tr=traumas(x);const E=ESTIRPES[x.estirpe];
 const vez=combate&&combate.ordem[combate.atual]&&combate.ordem[combate.atual].id===x.id;const ini=combate&&combate.ordem.find(o=>o.id===x.id);
 return `<article class="mcard${x.npc?' npc':''}${vez?' vez':''}">
 <div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:6px"><button class="mname" data-a="abrir" data-id="${esc(x.id)}" title="Abrir ficha">${avatar(x)}${esc(x.nome||'Sem nome')}</button><button class="ico sm" data-a="m_rm" data-id="${esc(x.id)}" aria-label="Tirar ${esc(x.nome||'ficha')} da mesa">✕</button></div>
 <p class="small mmeta">${x.npc?'<span class="tag g">NPC</span>':''}${E?esc(E.n):'Sem Estirpe'} · Nível ${x.nivel||1}${ini?` · Iniciativa <b style="color:var(--g)">${ini.ini}</b>`:''}${x.desmaiado?' · <b style="color:var(--pink)">desmaiado</b>':''}</p>
 ${x.pend>0?`<div class="mpend">+${x.pend} gota(s) para distribuir <button data-a="m_auto" data-id="${esc(x.id)}">Distribuir</button></div>`:''}
 <div class="mdisp">${['f','e','r','l'].map(k=>`<div class="md"><span class="mdn" title="${DN[k]}">${DN[k]}</span><button class="mb" data-a="m_g" data-id="${esc(x.id)}" data-k="${k}" data-d="-1" aria-label="Menos gota em ${DN[k]}">−</button><span class="mg">${'●'.repeat(x.disp[k].g)}<i>${'○'.repeat(Math.max(0,MAXG-x.disp[k].g))}</i></span><button class="mb" data-a="m_g" data-id="${esc(x.id)}" data-k="${k}" data-d="1" aria-label="Mais gota em ${DN[k]}">+</button><button class="mfad${x.disp[k].fad?' on':''}" data-a="m_fad" data-id="${esc(x.id)}" data-k="${k}" aria-pressed="${!!x.disp[k].fad}" title="Fadiga em ${DN[k]}">fadiga</button></div>`).join('')}</div>
 <div class="mstat"><span>Feridas</span><button class="mb" data-a="m_fer" data-id="${esc(x.id)}" data-d="-1" aria-label="Curar ferida">−</button><b class="${fe>=tot?'r':''}">${fe}/${tot}</b><button class="mb" data-a="m_fer" data-id="${esc(x.id)}" data-d="1" aria-label="Dar ferida">+</button>${tr?`<span class="tag r">${tr} Trauma</span>`:''}</div>
 <div class="mstat"><span>Intoxicação</span><button class="mb" data-a="m_int" data-id="${esc(x.id)}" data-d="-1" aria-label="Menos intoxicação">−</button><b class="${x.intox>=4?'r':''}">${x.intox}/5</b><button class="mb" data-a="m_int" data-id="${esc(x.id)}" data-d="1" aria-label="Mais intoxicação">+</button></div>
</article>`}
function mesaHTML(){
 const M=mesaFichas();const fora=fichas.filter(x=>!x.mesa);
 const ord=combate?combate.ordem.filter(o=>byId(o.id)):[];
 return `<section class="band" data-tab="mesa"><div class="wrap">
 <div class="hero"><div><p class="kicker">Painel do mestre</p><h2 class="hbig">Mesa do Mestre</h2><p class="small" style="margin:6px 0 0">Todo mundo da cena num lugar só: gotas, Fadiga, Feridas, Intoxicação, turnos e descansos.</p></div>
  <div class="row heroact">${fora.length?`<select id="madd" aria-label="Escolher ficha para a mesa">${fora.map(x=>`<option value="${esc(x.id)}">${esc(x.nome||'Sem nome')}${x.npc?' · NPC':''}</option>`).join('')}</select><button class="solid" data-a="m_add">Pôr na mesa</button>`:''}${fichas.some(x=>!x.npc&&!x.mesa)?'<button data-a="m_addjog">Todos os jogadores</button>':''}${M.length?'<button data-a="m_clear">Esvaziar mesa</button>':''}</div></div>
 ${tnbMestreHTML()}
 ${M.length?`<div class="mesagrid">${M.map(mcardHTML).join('')}</div>`:`<p class="vazio-msg">A mesa está vazia. Escolha fichas acima, ou use "Todos os jogadores". Ameaças salvas na aba Geradores também podem vir para cá.</p>`}
 <div class="grid" style="margin-top:28px">
  <div class="c6 card mbox"><h3>Combate</h3>
   ${ord.length?`<p class="small" style="margin:0 0 8px">Rodada <b style="color:var(--g)">${combate.rodada}</b>. Na vez: <b style="color:#fff">${esc(byId(ord[combate.atual%ord.length].id).nome||'Sem nome')}</b></p>
   <ol class="turnos">${ord.map((o,i)=>`<li class="${i===combate.atual?'vez':''}"><span class="tini">${o.ini}</span>${avatar(byId(o.id),'sm')}${esc(byId(o.id).nome||'Sem nome')}${byId(o.id).npc?' <span class="tag g">NPC</span>':''}</li>`).join('')}</ol>
   <div class="row" style="margin-top:10px"><button class="solid" data-a="m_next">Próximo turno ›</button><button data-a="m_ini">Rerrolar iniciativa</button><button class="red" data-a="m_fim">Encerrar combate</button></div>`
   :`<p class="small" style="margin-top:0">Cada um rola 1d6 de Iniciativa; o maior começa. Ao encerrar, armas que erraram levam 1 estrago.</p><button class="solid" data-a="m_ini"${M.length?'':' disabled'}>Rolar iniciativa da mesa</button>`}
  </div>
  <div class="c6 card mbox"><h3>Descanso em grupo</h3><p class="small" style="margin-top:0">Aplica a todos da mesa. As gotas ganhas ficam para distribuir em cada cartão (ou use "Distribuir").</p>
   <div class="rest mrest"><button data-a="m_rest" data-t="curto" data-n="1">Curto, hostil<small>+1 Gota</small></button><button data-a="m_rest" data-t="curto" data-n="2">Curto, favorável<small>+2 Gotas</small></button><button data-a="m_rest" data-t="sossegado" data-n="3">Sossegado, hostil<small>+3 Gotas</small></button><button data-a="m_rest" data-t="sossegado" data-n="4">Sossegado, favorável<small>+4 Gotas</small></button><button data-a="m_rest" data-t="folga">Folga<small>+8 Gotas, cura</small></button></div>
  </div>
  <div class="c12 card mbox"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0">Relógios de facção</h3>${campSel('msel')}</div>${relogiosHTML(campAtual(false))}</div>
  <div class="c12"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Histórico de rolagens</h3>${rolls.length?'<button data-a="m_rclear">Limpar histórico</button>':''}</div>${secTogHTML()}${rollsHTML(25)}</div>
 </div>
</div></section>`}

/* ================== GERADORES ================== */
const gopt={fartura:'mahomeno',perigo:'durao',dar:''};const gres={vasc:[],ameaca:[],lugar:[],rumor:[],encontro:[]};
const d=n=>1+Math.floor(Math.random()*n);
const FARTURA={baciada:['De Baciada','Teste de Raciocínio com Vantagem',[[[1,3]],[[1,6]],[[2,6]],[0,[1,2]],[0,[1,3],[1,1]],[0,[1,6],[1,3]]]],
 mahomeno:['Mahomeno','Teste de Raciocínio comum',[[],[[1,2]],[[1,3]],[[1,6]],[0,[1,2]],[0,[1,3],[1,1]]]],
 miseria:['Miserê','Teste de Raciocínio com Desvantagem',[[],[],[[1,2]],[[1,3]],[[1,3,1]],[0,[1,2]]]]};
const rollSpec=sp=>{if(!sp)return 0;const [n,f,plus]=sp;let t=0;for(let i=0;i<n;i++)t+=f===1?1:d(f);return t+(plus||0)};
function gVasc(){const F=FARTURA[gopt.fartura];const r=d(6);const [tr,tc,ts]=F[2][r-1];const nT=rollSpec(tr),nC=rollSpec(tc),nS=rollSpec(ts);
 const tral={m:0,s:0,o:0};for(let i=0;i<nT;i++)tral[pick(['m','s','o'])]++;
 const trecos=Array.from({length:nC},()=>pick(D66T)),tes=Array.from({length:nS},()=>pick(TESOUROS.slice(0,36))[0]);
 return {t:Date.now(),fart:F[0],teste:F[1],r,tral,trecos,tes}}
function vascTxt(v){const p=[];const nt=v.tral.m+v.tral.s+v.tral.o;if(nt)p.push(`${nt} Tralha${nt>1?'s':''} (${[['m','Mecânica'],['s','Sintética'],['o','Orgânica']].filter(([k])=>v.tral[k]).map(([k,n])=>v.tral[k]+' '+n+(v.tral[k]>1?'s':'')).join(', ')})`);if(v.trecos.length)p.push('Treco'+(v.trecos.length>1?'s':'')+': '+v.trecos.join(', '));if(v.tes.length)p.push('Tesouro'+(v.tes.length>1?'s':'')+': '+v.tes.join(', '));return p.length?p.join(' · '):'Nada que preste.'}
const AMEACAS=[
 {n:'Fantoche faminto',d:'Corpo tomado pela Tenebra. Anda aos trancos e morde tudo que respira.',est:'amortal',a:['Mordida e unhas','corpo'],humano:false},
 {n:'Punk cobrador',d:'Veio cobrar uma dívida que talvez nem seja sua.',est:'pele',a:['Corrente de moto','corpo'],humano:true},
 {n:'Paramilitar da Zona Morta',d:'Farda remendada, ordens cegas e munição contada.',est:'pele',a:['Rifle de ferrolho','longa'],humano:true},
 {n:'Cão de sucata',d:'Vira-lata remendado com chapas e molas, late em estática.',est:'robota',a:['Mandíbula de ferro','corpo'],humano:false},
 {n:'Mutado selvagem',d:'Perdeu a fala e ganhou garras. Defende o território.',est:'mutado',a:['Garras','corpo'],humano:false},
 {n:'Capanga de fábrica',d:'Segurança de herdeiro rico, ganha por cabeça.',est:'pele',a:['Pistola de rebite','curta'],humano:true},
 {n:'Robota descontrolado',d:'Chaminé soltando faísca e um braço-martelo que não para.',est:'robota',a:['Braço-martelo','corpo'],humano:true},
 {n:'Cultista da Tenebra',d:'Acredita que a Tenebra é o próximo passo e quer te ajudar a dar esse passo.',est:'amortal',a:['Faca ritual','corpo'],humano:true},
 {n:'Pirata de estrada',d:'Vive de pedágio, emboscada e diesel alheio.',est:'pele',a:['Escopeta serrada','curta'],humano:true},
 {n:'Atirador do telhado',d:'Paciente, escondido, e não erra duas vezes.',est:'mutado',a:['Besta de molas','longa'],humano:true}];
const PERIGO={fraco:['Fraco',4,4],durao:['Durão',8,6],chefe:['Chefe',13,8]};
const TATICA=['Ataca o mais fraco primeiro.','Foge quando fica com metade das Feridas.','Grita por reforços no primeiro turno.','Tenta desarmar antes de matar.','Usa o terreno: sempre busca cobertura.','Luta até o fim, sem medo nenhum.','Prefere negociar se perceber que vai perder.','Ataca quem estiver carregando mais coisas.'];
const SAQUE=['1d3 Tralhas variadas.','Um Treco quebrado (role na tabela d66).','Um galão com 1 Gota de Diesel.','Uma Ficha Amarela amassada.','Um mapa rabiscado de um esconderijo.','Nada, só cheiro ruim.','Uma Garrafa de Óleo pela metade.','Uma foto antiga de alguém que você conhece.'];
function gAmeaca(){const T=pick(AMEACAS);const P=PERIGO[gopt.perigo];const main=T.a[1]==='corpo'?'f':'e';const disp={f:0,e:0,r:0,l:0};
 for(let i=0;i<P[1];i++){const ks=['f','e','r','l'].filter(k=>disp[k]<MAXG);const k=(Math.random()<.45&&disp[main]<MAXG)?main:pick(ks);disp[k]++}
 const sinas=Object.keys(SINAS).filter(Boolean);const nome=T.humano?pick(GN.nome1)+' '+pick(GN.nome2):T.n;
 return {t:Date.now(),tipo:T.n,nome,desc:T.d,est:T.est,perigo:gopt.perigo,pn:P[0],disp,barra:P[2],arma:{nome:T.a[0],dist:T.a[1],sina:gopt.perigo==='fraco'&&Math.random()<.5?'':pick(sinas)},tat:pick(TATICA),saque:pick(SAQUE)}}
function ameacaHTML(a,i){return `<div class="gres">${gx('ameaca',i)}${gcamp('ameaca',i)}<div class="row" style="justify-content:space-between"><b class="gname">${esc(a.nome)}</b><span class="tag ${a.perigo==='chefe'?'r':a.perigo==='fraco'?'':'g'}">${esc(a.pn)}</span></div>
 <p class="small" style="margin:2px 0 6px">${esc(a.tipo)}${a.nome!==a.tipo?'':''} · ${esc(ESTIRPES[a.est].n)}. ${esc(a.desc)}</p>
 <p class="gstat">${['f','e','r','l'].map(k=>`<span><b>${DN[k]}</b> ${a.disp[k]}</span>`).join('')}<span><b>Feridas</b> ${a.barra}</span></p>
 <p class="small" style="margin:4px 0"><b style="color:var(--ink)">Ataque:</b> ${esc(a.arma.nome)} (${esc(DIST[a.arma.dist][0])})${a.arma.sina?` · Sina ${esc(SINAS[a.arma.sina][0])}: ${esc(SINAS[a.arma.sina][1])}`:''}</p>
 <p class="small" style="margin:4px 0"><b style="color:var(--ink)">Tática:</b> ${esc(a.tat)} <b style="color:var(--ink)">Saque:</b> ${esc(a.saque)}</p>
 <div class="row" style="margin-top:8px"><button data-a="g_salvar" data-i="${i}">Salvar como ficha</button><button class="solid" data-a="g_salvar" data-i="${i}" data-mesa="1">Salvar e pôr na mesa</button></div></div>`}
const LUGAR={tipo:['Posto de gasolina abandonado','Shopping meio alagado','Fábrica de enlatados','Estação de metrô desabada','Hospital de campanha','Igreja tomada por cultistas','Ferro-velho vigiado','Feira clandestina','Escola sem telhado','Torre de rádio pirata','Cinema de rua queimado','Garagem de ônibus','Mercado de peixe da Beira Mar','Condomínio murado do Subúrbio','Lavanderia industrial','Oficina de desmanche'],
 cheiro:['óleo queimado','peixe podre','enxofre','fumaça de pneu','mofo e papel velho','sangue seco','ferrugem molhada','perfume barato'],
 som:['um rádio chiando sozinho','goteiras ritmadas','metal rangendo com o vento','risadas abafadas lá no fundo','um motor que liga e desliga','nada: silêncio demais'],
 perigo:['O piso cede em alguns pontos.','Um bando de Fantoches dorme no andar de baixo.','A área está marcada por uma gangue.','Há uma poça de Tenebra no centro.','Armadilhas improvisadas nas portas.','Um sobrevivente armado acha que o lugar é dele.','O teto pode desabar a qualquer barulho.','Nenhum, e isso é suspeito.'],
 curioso:['Uma parede inteira pichada com nomes de mortos.','Um carro intacto, mas sem chave.','Um altar feito de peças de Robota.','Um mapa da Baía com um X vermelho.','Uma geladeira trancada com cadeado novo.','Um diário com as últimas semanas de alguém.','Um aquário com algo vivo dentro.','Uma caixa de som que ainda funciona.']};
const LUGCID={
 sotero:{tipo:['Portão do Muro do Recôncavo','Faculdade de Medicina dos Krueger','Ateliê de arquitetura dos Sacarose','Quartel da Guarda Kane','Mansão de uma família com nome','Cortiço no Subúrbio','Fábrica de munição do Subúrbio','Clínica de amortalização desativada','Clube da elite com salão de baile','Feira de trabalhadores do Subúrbio','Biblioteca da escola de Física','Canteiro de obras do muro'],
  area:['Centro de Grande Sotero','Subúrbio de Grande Sotero','Bairro das famílias com nome','Pé do Muro do Recôncavo'],
  cheiro:['perfume caro','cimento fresco','álcool hospitalar','comida de verdade'],som:['o sino de uma escola','Guardas Kane marchando','música de salão','britadeiras no muro'],
  perigo:['Guardas Kane revistam todo mundo que passa.','A família Kane vigia a entrada.','Um herdeiro mimado acha que pode mandar em vocês.','Quem não tem sobrenome é expulso por qualquer motivo.','Alguém mostrou as manchas roxas e virou escândalo.'],
  curioso:['Um brasão de família raspado da parede.','Um jaleco da Faculdade de Medicina largado.','Uma lista de desertores procurados.','A planta do muro com um ponto fraco marcado.']},
 purgatorio:{tipo:['Bar Fome de Resistência','Ringue de apostas do Cadarço Azul','Laboratório do Cadarço Verde','Loja neutra do Cadarço Branco','Esconderijo do Cadarço Preto','Esquina pichada pelo Cadarço Roxo','Escadaria entre os andares','Mercado clandestino','Pensão de quinta','Arena de duelos','Desmanche de carros','Casa de jogo com porta de ferro'],
  area:['Andar de baixo do Purgatório','Andar do meio do Purgatório','Andar de cima do Purgatório'],
  cheiro:['cachaça','suor e cigarro','química de laboratório','sangue no chão'],som:['gritos de aposta','um rádio tocando samba antigo','briga no andar de cima','fichas tilintando'],
  perigo:['O lugar é território de um Cadarço e vocês não pediram licença.','Tem duelo marcado para hoje, e alguém do grupo foi desafiado.','Um mercenário do Cadarço Preto está cumprindo contrato aqui.','A droga com Tenebra deixou os frequentadores imprevisíveis.','Regra do andar: quem saca a arma primeiro é banido.'],
  curioso:['Um cadarço de uma cor que ninguém conhece amarrado na porta.','Uma foto da Condessa autografada.','Um caderno de apostas com nomes de gente de Grande Sotero.','Uma mesa onde ninguém se senta.']},
 fornalha:{tipo:['Montanha de sucata industrial','Oficina de implantes','Linha de montagem de Drives de Biossucata','Forno de fundição','Cemitério de Constructos','Mercado de peças','Torre de guindaste','Galpão de baterias','Refinaria de diesel improvisada','Templo de peças montadas'],
  area:['Pátio central da Fornalha','Bordas do ferro-velho','Fundição da Fornalha','Montes de lixo de Grande Sotero'],
  cheiro:['metal derretido','óleo queimado','solda','borracha queimada'],som:['marteladas sem parar','um Constructo zumbindo','esteiras rangendo','faíscas estalando'],
  perigo:['Um Constructo desperta no meio da sucata.','Uma pilha de sucata desaba.','Robotas querem as peças de alguém do grupo.','Um vazamento de óleo pega fogo.'],
  curioso:['Um braço mecânico que ainda se mexe.','Um Drive de Biossucata sem dono.','Peças com o brasão da família Kane.','Um Robota rezando para uma máquina.']},
 floresta:{tipo:['Campo de treinamento dos Guardas Kane','Torre de vigia','Paiol de munição','Alojamento de recrutas','Sala de doutrinação','Posto de controle na estrada','Pista de obstáculos','Clareira com acampamento','Bunker escondido','Enfermaria militar'],
  area:['Entrada da Floresta Armada','Mata fechada da Floresta Armada','Quartéis da Floresta Armada','Trilhas de patrulha'],
  cheiro:['pólvora','pinho molhado','graxa de arma','comida enlatada'],som:['gritos de comando','tiros de treino','um hino de Grande Sotero','botas marchando'],
  perigo:['Uma patrulha confunde vocês com desertores.','Um campo minado de treino.','Recrutas querem provar valor em cima de vocês.','Um atirador na torre.'],
  curioso:['Cartazes de propaganda de Grande Sotero.','Um recruta chorando escondido.','O mapa das rotas de patrulha.','A carta de um herdeiro da elite para a família.']},
 zona:{tipo:['Carcaça de caminhão-tanque','Oásis contaminado','Cratera com brilho de Tenebra','Posto de gasolina soterrado','Cemitério de carros na areia','Acampamento abandonado','Ruínas de uma cidade engolida','Estrada que termina no nada','Totem de ossos e lataria','Bunker de Antes do Fim do Mundo'],
  area:['Borda da Zona Morta','Coração da Zona Morta','Dunas de cinza da Zona Morta','Rodovia esquecida da Zona Morta'],
  cheiro:['areia quente','gasolina velha','cinza','carniça'],som:['vento uivando','um motor muito longe','areia batendo na lataria','só a própria respiração'],
  perigo:['Uma tempestade de areia está chegando.','Falta água: cada hora conta.','Uma das lendas da Zona Morta é verdade.','Rastros de veículos que não deviam existir.'],
  curioso:['Um carro perfeito enterrado até o teto.','Pegadas que somem do nada.','Uma placa com o nome antigo da região.','Um rádio transmitindo coordenadas.']},
 beira:{tipo:['Casarão no morro','Mirante sobre o mar','Trincheira de gangues','Igreja na encosta','Píer desabado','Barco encalhado','Escadaria de morro abandonada','Bar de pescadores sem pescadores','Farol apagado','Escola tomada pelo Cadarço Roxo'],
  area:['Morros da Beira Mar','Costa da Beira Mar','Linha de frente das gangues','Porto da Beira Mar'],
  cheiro:['maresia','peixe podre','pólvora','mofo de casa vazia'],som:['ondas batendo','tiros vindos do morro ao lado','gaivotas','telhas soltas no vento'],
  perigo:['Vocês estão no meio da guerra entre dois Cadarços.','O morro desliza com a chuva.','Um atirador de gangue no telhado.','A maré sobe e fecha a saída.'],
  curioso:['Pichações marcando o território de cada Cadarço.','Fotos de família numa casa vazia.','Um barco com o motor bom.','Um mapa das trincheiras das gangues.']},
 praga:{tipo:['Salão da Irmandade','Poço comunitário','Abrigo de Amortais rejeitados','Hortas no brejo','Capela das manchas roxas','Portão vigiado da Praga','Feira de escambo','Enfermaria sem remédios','Barracos sobre palafitas','Cripta da Irmandade'],
  area:['Portões da Praga','Brejo da Praga','Centro da Irmandade','Palafitas da Praga'],
  cheiro:['lama','Tenebra no ar','sopa rala','incenso'],som:['cânticos da Irmandade','água pingando','tosse em todo canto','sinos de aviso'],
  perigo:['A Irmandade é hostil a quem não é Amortal.','Uma poça de Tenebra no caminho.','Alguém acusa o grupo de espionar para Grande Sotero.','A comida está contaminada.'],
  curioso:['Manchas roxas pintadas como arte nas paredes.','Uma lista de quem foi rejeitado por Grande Sotero.','Um cálice com algo roxo e brilhante.','Um Amortal que se recusa a falar.']}};
let gLugCid='';try{gLugCid=localStorage.getItem('tenebra.glcid')||''}catch(e){}
function gLugar(){const x=Math.random();const fart=x<.1?'baciada':x<.4?'mahomeno':'miseria';const ks=Object.keys(LUGCID);const k=LUGCID[gLugCid]?gLugCid:pick(ks);const C=LUGCID[k];const mix=(a,b)=>Math.random()<.65?pick(a):pick(b);
 return {t:Date.now(),cid:k,tipo:Math.random()<.85?pick(C.tipo):pick(LUGAR.tipo),regiao:pick(C.area),cheiro:mix(C.cheiro,LUGAR.cheiro),som:mix(C.som,LUGAR.som),perigo:mix(C.perigo,LUGAR.perigo),curioso:mix(C.curioso,LUGAR.curioso),fart}}
const RUMOR={quem:['Um mercador da Praga','A dona do bar da Beira Mar','Um paramilitar bêbado','Uma criança do andar de baixo do Purgatório','Um Robota sucateiro','Um pregador de rua','Um piloto de racha','Uma médica sem licença'],
 diz:['jura que viu','diz que alguém esconde','ouviu falar sobre','está vendendo pistas sobre','perdeu tudo procurando','tem medo de falar sobre'],
 coisa:['um tanque cheio de Diesel Estrangeiro','uma Chave de Garagem lendária','uma vacina contra a Tenebra','um carro de Antes do Fim do Mundo funcionando','um Fantoche que ainda fala','uma fábrica de Biosucatas abandonada','o paradeiro de um herdeiro sumido','uma rota segura pelo andar de baixo do Purgatório'],
 onde:['debaixo do viaduto','na Floresta Armada','no fundo do porto da Beira Mar','dentro do antigo shopping','no Subúrbio de Grande Sotero','na Fornalha','nas dunas da Zona Morta','nos túneis do Purgatório','nos brejos da Praga']};
const VERDADE=['Mentira deslavada.','Mentira deslavada.','Meia-verdade: tem um detalhe errado e perigoso.','Meia-verdade: tem um detalhe errado e perigoso.','Verdade, mas alguém já está indo atrás.','Verdade pura.'];
function gRumor(){return {t:Date.now(),txt:`${pick(RUMOR.quem)} ${pick(RUMOR.diz)} ${pick(RUMOR.coisa)} ${pick(RUMOR.onde)}.`,ver:VERDADE[d(6)-1]}}
const ENCONTRO=['Comboio de mercadores pedindo escolta até o próximo posto.','Barreira de pneus em chamas e uma gangue cobrando pedágio.','Carro capotado com alguém preso nas ferragens. Pode ser isca.','Um bando de Fantoches atravessando a pista devagar.','Tempestade de poeira tóxica: Teste de Fôlego ou 1 bolha de Intoxicação.','Posto com diesel de verdade, mas o dono não confia em ninguém.','Uma Máquina rival quer apostar corrida valendo o tanque.','Paramilitares fazendo revista; procuram alguém parecido com vocês.','Ponte caída: desvio pelo andar de baixo do Purgatório ou travessia arriscada.','Um Robota pedindo carona, carregando uma caixa trancada.','Pregadores cantando no acostamento, oferecendo comida de graça.','Pneu furado num trecho de emboscada conhecida.','Uma criança sozinha acenando na beira da estrada.','Restos de um combate recente: armas, corpos e um sobrevivente.','Feira de estrada: dá pra trocar Tralhas por Trecos.','Rastro de óleo fresco levando para fora da pista.','Um carro de som anunciando uma recompensa pela cabeça de alguém do bando.','Neblina tão densa que é preciso andar a pé por um tempo.'];
const ATITUDE=['Hostil: ataca primeiro.','Hostil: ameaça, mas ainda conversa.','Desconfiada.','Neutra: quer algo em troca.','Amigável, com segundas intenções.','Amigável de verdade.'];
function gEncontro(){return {t:Date.now(),txt:pick(ENCONTRO),at:ATITUDE[d(6)-1]}}
const gx=(k,i)=>`<button class="gx" data-a="g_rm" data-k="${k}" data-i="${i}" aria-label="Apagar este resultado" title="Apagar">✕</button>`;
const gcamp=(k,i)=>`<button class="gcb" data-a="g_camp" data-k="${k}" data-i="${i}" title="Salvar na campanha" aria-label="Salvar na campanha">→ Campanha</button>`;
const gclr=k=>gres[k].length?`<button class="gclr" data-a="g_clr" data-k="${k}">Apagar tudo</button>`:'';
function geradoresHTML(){
 const fs=fichas;
 return `<section class="band" data-tab="geradores"><div class="wrap">
 <div class="hero"><div><p class="kicker">Ferramentas do mestre</p><h2 class="hbig">Geradores</h2><p class="small" style="margin:6px 0 0">Saque, ameaças, lugares, rumores e encontros na estrada, prontos na hora. O gerador de personagens fica na página de Fichas.</p>${campNomes().length?`<p class="small" style="margin:8px 0 0">Salvar resultados na campanha: ${campSel('gsel','style="width:auto;display:inline-block"')}</p>`:''}</div>${Object.values(gres).some(x=>x.length)?'<button class="red" data-a="g_clrall">Apagar todos os resultados</button>':''}</div>
 <div class="ggrid">
  <article class="gcard"><div class="ghead"><h3>Vasculhar</h3>${gclr('vasc')}</div><p class="small">Escolha a Fartura do lugar. Se o Teste de Raciocínio der certo, role o que foi achado.</p>
   <div class="row"><select data-gs="fartura" aria-label="Fartura do lugar">${Object.entries(FARTURA).map(([k,v])=>`<option value="${k}"${gopt.fartura===k?' selected':''}>${v[0]}</option>`).join('')}</select><button class="solid" data-a="g_vasc">Rolar saque</button></div>
   ${gres.vasc.map((v,i)=>`<div class="gres${i?' old':''}">${gx('vasc',i)}<p class="small" style="margin:0 0 4px">${esc(v.fart)} · ${esc(v.teste)} · d6 = <b style="color:var(--g)">${v.r}</b></p><p style="margin:0;font-weight:700">${esc(vascTxt(v))}</p>
    ${i===0&&fs.length&&(v.trecos.length||v.tes.length||v.tral.m+v.tral.s+v.tral.o)?`<div class="row" style="margin-top:8px"><select data-gs="dar" aria-label="Entregar para">${fs.map(x=>`<option value="${esc(x.id)}"${gopt.dar===x.id?' selected':''}>${esc(x.nome||'Sem nome')}</option>`).join('')}</select><button data-a="g_dar">Entregar</button></div>`:''}</div>`).join('')}
  </article>
  <article class="gcard"><div class="ghead"><h3>Ameaça</h3>${gclr('ameaca')}</div><p class="small">Um oponente pronto para o combate, com gotas, Feridas, ataque e tática.</p>
   <div class="row"><select data-gs="perigo" aria-label="Nível de perigo">${Object.entries(PERIGO).map(([k,v])=>`<option value="${k}"${gopt.perigo===k?' selected':''}>${v[0]}</option>`).join('')}</select><button class="solid" data-a="g_ameaca">Gerar ameaça</button></div>
   ${gres.ameaca.slice(0,2).map((a,i)=>ameacaHTML(a,i)).join('')}
  </article>
  <article class="gcard"><div class="ghead"><h3>Lugar</h3>${gclr('lugar')}</div><p class="small">Um ponto da Baía para explorar, com clima, perigo e Fartura.</p><label class="glcid">Cidade<select id="glcid" aria-label="Cidade do lugar"><option value="">Aleatória</option>${Object.keys(LUGCID).map(k=>`<option value="${k}"${gLugCid===k?' selected':''}>${esc(CIDADES[k].n)}</option>`).join('')}</select></label><button class="solid" data-a="g_lugar">Gerar lugar${LUGCID[gLugCid]?' em '+esc(CIDADES[gLugCid].n):''}</button>
   ${gres.lugar.map((l,i)=>`<div class="gres${i?' old':''}">${gx('lugar',i)}${gcamp('lugar',i)}<b class="gname">${esc(l.tipo)}</b> <span class="small"${l.cid&&CIDADES[l.cid]?` style="color:${CIDADES[l.cid].cor}"`:''}>${esc(l.regiao)}</span><p class="small" style="margin:4px 0">Cheira a ${esc(l.cheiro)}; ouve-se ${esc(l.som)}. <b style="color:var(--ink)">Perigo:</b> ${esc(l.perigo)} <b style="color:var(--ink)">Curioso:</b> ${esc(l.curioso)}</p><span class="tag">${esc(FARTURA[l.fart][0])}</span></div>`).join('')}
  </article>
  <article class="gcard"><div class="ghead"><h3>Rumor</h3>${gclr('rumor')}</div><p class="small">O que se fala nos bares. Só o mestre vê se é verdade.</p><button class="solid" data-a="g_rumor">Ouvir rumor</button>
   ${gres.rumor.map((r,i)=>`<div class="gres${i?' old':''}">${gx('rumor',i)}${gcamp('rumor',i)}<p style="margin:0;font-weight:700">“${esc(r.txt)}”</p><p class="small mestreonly" style="margin:4px 0 0">🔒 ${esc(r.ver)}</p></div>`).join('')}
  </article>
  <article class="gcard"><div class="ghead"><h3>Encontro na estrada</h3>${gclr('encontro')}</div><p class="small">O que aparece entre um lugar e outro, e como reage.</p><button class="solid" data-a="g_encontro">Gerar encontro</button>
   ${gres.encontro.map((r,i)=>`<div class="gres${i?' old':''}">${gx('encontro',i)}${gcamp('encontro',i)}<p style="margin:0;font-weight:700">${esc(r.txt)}</p><p class="small" style="margin:4px 0 0">Atitude: ${esc(r.at)}</p></div>`).join('')}
  </article>
 </div>
</div></section>`}
function homeAll(){return homeHTML()+mesaHTML()+campanhaHTML()+tabuleiroHTML()+mapaHTML()+gangueHTML()+geradoresHTML()}
/* ================== PÁGINA INICIAL ================== */
let estOpen=null;let bioCat=null;let homeG='';let homeF='todas',homeQ='',hdelArm={id:null,t:0};
function iniciais(n){return (n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?'}
function cardsHTML(){
 const q=homeQ.trim().toLowerCase();
 const L=fichas.filter(x=>!homeG||(x.grupo||'')===homeG).filter(x=>homeF==='todas'||(homeF==='npc'?x.npc:homeF==='onl'?!!x._dono:!x.npc)).filter(x=>!q||[x.nome,x.titulo,x.grupo,ESTIRPES[x.estirpe]?.n,CERNES[x.cerne]?.n,x.notas].join(' ').toLowerCase().includes(q));
 if(!fichas.length)return `<div class="hvazio"><p class="big">Nenhum sobrevivente ainda.</p><p class="small">Crie uma ficha em branco, abra o exemplo ou gere um personagem aleatório.</p></div>`;
 if(!L.length)return `<div class="hvazio"><p class="small">Nenhuma ficha bate com esse filtro.</p></div>`;
 return L.map(x=>{const E=ESTIRPES[x.estirpe],C=CERNES[x.cerne];const tot=6+(+x.ferMod||0);const fe=(x.fer||[]).slice(0,tot).filter(Boolean).length;
  const arm=hdelArm.id===x.id&&Date.now()-hdelArm.t<4000;
  return `<article class="fcard${x.id===cur?' cur':''}${x.npc?' npc':''}">
  <button class="fopen" data-a="abrir" data-id="${esc(x.id)}" aria-label="Abrir ficha de ${esc(x.nome||'Sobrevivente sem nome')}">
   <span class="fthumb">${x.foto?`<img src="${esc(x.foto)}" alt="">`:`<span class="ini">${esc(iniciais(x.nome))}</span>`}</span>
   <span class="fbody">
    <span class="fname">${esc(x.nome||'Sobrevivente sem nome')}</span>
    ${x.titulo?`<span class="ftit">${esc(x.titulo)}</span>`:''}
    <span class="fmeta"><span class="tag">${E?esc(E.n):'Sem Estirpe'}</span>${C?`<span class="tag">${esc(C.n)}</span>`:''}<span class="tag g">Nível ${x.nivel||1}</span>${x.maquina?'<span class="tag" title="Tem Máquina">Máquina</span>':''}${x.grupo?`<span class="tag gr">${esc(x.grupo)}</span>`:''}${x.mesa?'<span class="tag g">na mesa</span>':''}${x._dono?`<span class="tag jtag">Jogador: ${esc(jnome(x._dono))}</span>`:''}</span>
    <span class="fstat">${['f','e','r','l'].map(k=>`<span title="${DN[k]}"><b>${DN[k][0]}</b>${x.disp[k].g}${x.disp[k].fad?'<i>!</i>':''}</span>`).join('')}<span title="Feridas"><b>♥</b>${fe}/${tot}</span></span>
    ${prefs.mestre&&(x._dono?mseg[x.id]:x.segredo)?`<span class="fsecret">🔒 ${esc(String(x._dono?mseg[x.id]:x.segredo).slice(0,120))}</span>`:''}
    ${x.notas?`<span class="fnotas">${esc(x.notas.slice(0,140))}${x.notas.length>140?'…':''}</span>`:''}
   </span>
  </button>
  ${x.npc?'<span class="npcb">NPC</span>':''}
  <div class="fact">${x._dono?`<button data-a="abrir" data-id="${esc(x.id)}">Editar</button><button data-a="hnpc" data-id="${esc(x.id)}">${x.npc?'Tirar NPC':'Marcar NPC'}</button><button data-a="hdup" data-id="${esc(x.id)}">Copiar para mim</button>${papel==='mestre'?`<button data-a="hdel" data-id="${esc(x.id)}" class="${arm?'red':'ghost'}">${arm?'Confirmar exclusão':'Excluir'}</button>`:''}`:`<button data-a="hnpc" data-id="${esc(x.id)}">${x.npc?'Tornar jogador':'Marcar NPC'}</button><button data-a="hdup" data-id="${esc(x.id)}">Duplicar</button><button data-a="hdel" data-id="${esc(x.id)}" class="${arm?'red':'ghost'}">${arm?'Confirmar exclusão':'Excluir'}</button>`}</div>
 </article>`}).join('')}
function homeHTML(){
 const nN=fichas.filter(x=>x.npc).length,nJ=fichas.length-nN;
 const chip=(k,t,n)=>`<button class="chipf${homeF===k?' on':''}" data-a="hfil" data-f="${k}" aria-pressed="${homeF===k}">${t} <span>${n}</span></button>`;
 return `<section class="band home" data-tab="inicio"><div class="wrap">
 <div class="hero"><div><p class="kicker">Baía Estilhaço · arquivo de sobreviventes</p><h2 class="hbig">Seus sobreviventes</h2>
  <p class="small" style="margin:6px 0 0">${fichas.length?`${fichas.length} ${fichas.length>1?'fichas':'ficha'} · ${nJ} ${nJ===1?'jogador':'jogadores'} · ${nN} NPC${nN===1?'':'s'}`:'Nenhuma ficha ainda: comece por aqui.'} · <button class="linkb" data-a="intro">▶ rever abertura</button></p></div>
  <div class="row heroact"><button class="solid" data-a="criar">+ Criar ficha</button><button data-a="exemplo">Abrir exemplo</button><button data-a="importar">Importar arquivo</button></div></div>
 ${fichas.length?`<div class="hfilt"><div class="row" role="group" aria-label="Filtrar fichas">${chip('todas','Todas',fichas.length)}${chip('jog','Jogadores',nJ)}${chip('npc','NPCs',nN)}${fichas.some(x=>x._dono)?chip('onl','Dos jogadores',fichas.filter(x=>x._dono).length):''}${grupos().length?`<select id="hgrupo" aria-label="Filtrar por grupo" class="hgsel"><option value="">Todos os grupos</option>${grupos().map(g=>`<option value="${esc(g)}"${g===homeG?' selected':''}>${esc(g)}</option>`).join('')}</select>`:''}</div><input id="hq" type="search" placeholder="Buscar por nome, título, Estirpe…" aria-label="Buscar fichas" value="${esc(homeQ)}"></div>`:''}
 ${entPendHTML()}
 ${onlineHTML()}
 ${souMestreVtt()?backupHTML():''}
 <div class="hgrid" id="hgrid">${cardsHTML()}</div>
 <div style="margin-top:28px">${genHTML()}</div>
</div></section>`}
/* ================== GERADOR ================== */
const pick=a=>a[Math.floor(Math.random()*a.length)];
const GN={
 nome1:['Jujuba','Pipoca','Abacaxi','Juca','Zuck','Nina','Tico','Cida','Baby','Rato','Brisa','Faísca','Graxa','Sucata','Neon','Pólvora','Ferrugem','Lua','Cobra','Bacurau','Tainha','Chumbinho','Paçoca','Cocada','Dandara','Valquíria','Zeca','Tonha','Biro','Kiki','Pitoco','Salsicha','Vespa','Corvo','Mel','Tatu','Jandira','Quiabo','Sabiá','Moqueca','Fumaça','Bituca','Chiclete','Pirulito','Toninho','Lilica'],
 nome2:['Hot','Filé','Goiaba','Diesel','Caveira','do Asfalto','Sem-Freio','Cromado','Mil Grau','Bala','Choque','da Praga','Ferro-Velho','Navalha','Fuzarca','Tranqueira','Doidão','Carniça','Pneu Careca','Labareda','Veneno','Lataria','Sarjeta','Curto-Circuito','Rebimboca','Parafuso','Bigorna','Cabuloso','Treta','Overdrive','Turbina','Escapamento','Biqueira','Maçarico'],
 robo:['K-7','Unidade 9','T-800zinho','R-Lixo','MK-3','Modelo 42','Série B','Z-12','Protótipo 6','Lote 77'],
 titulos:['O Terror da Rodovia','A Rainha do Ferro-Velho','O Último Mecânico','A Voz da Praga','O Sem-Dono','A Dama do Diesel','O Profeta do Esgoto','A Lâmina do Purgatório','O Barão da Sucata','A Sombra do Viaduto','O Santo dos Remendos','A Faísca de Grande Sotero','O Cão da Estrada','A Doutora Sem Diploma','O Rei do Escambo','A Última Punk','O Vigia da Zona Morta','A Ladra de Galões','O Pregador de Fogo','A Princesa da Ferrugem','O Matador de Fantoches','A Bruxa do Carburador','O Fantasma do Posto','A Cantora do Fim do Mundo'],
 prof:[['caçador de recompensas','caçadora de recompensas'],['mecânico','mecânica'],['assassino de aluguel','assassina de aluguel'],['rockstar malsucedido','rockstar malsucedida'],['médico sem licença','médica sem licença'],['membro de gangue','membro de gangue'],['pescador','pescadora'],['padeiro','padeira'],['mercador ambulante','mercadora ambulante'],['contrabandista de diesel','contrabandista de diesel'],['pregador de rua','pregadora de rua'],['ex-segurança de fábrica','ex-segurança de fábrica'],['sucateiro','sucateira'],['mensageiro de moto','mensageira de moto'],['cozinheiro de boteco','cozinheira de boteco'],['tatuador','tatuadora'],['piloto de racha','pilota de racha']],
 regiao:['de Grande Sotero','do Subúrbio de Grande Sotero','do Purgatório','da Fornalha','da Floresta Armada','da Zona Morta','da Beira Mar','da Praga'],
 look:{pele:['uma cicatriz atravessando a sobrancelha','jaqueta de couro manchada de pólvora','tênis de marca respingados de sangue','um moicano desbotado','óculos de solda na testa','tatuagens de cadeia nos dedos'],
  mutado:['pele lilás com manchas azuladas','cabelo tão claro que parece branco','veias escuras saltando nos braços','pele azul-clara coberta de piercings'],
  amortal:['olhos enormes sem pupila','mechas brancas no cabelo','pele acinzentada e sempre fria','um cheiro leve de terra molhada'],
  robota:['uma chaminé de carvão nas costas','engrenagens à mostra no pescoço','um olho de vidro que pisca vermelho','remendos de carne entre placas de lata']},
 jeito:['Fala pouco e atira primeiro.','Ri alto de tudo, principalmente do perigo.','Coleciona tampinhas de garrafa como amuletos.','Nunca dorme duas noites no mesmo lugar.','Negocia até o último parafuso.','Tem um código de honra que ninguém entende.','Desconfia de qualquer um que sorri demais.','Canta punk antigo enquanto trabalha.','Fica calmo demais quando as coisas dão errado.','Conversa com as próprias ferramentas.'],
 quer:['vingar a morte d{alguem}','encontrar {objeto}','resgatar {alguem} das garras de {inimigo}','pagar uma dívida antiga com {inimigo}','fazer amigos depois de uma vida solitária','juntar diesel suficiente para sumir da Baía Estilhaço','reabrir a oficina que perdeu para {inimigo}','tocar num show lotado antes de morrer','descobrir o que é a Tenebra de verdade'],
 alguem:['a mãe','o irmão caçula','o antigo bando','a melhor amiga','o mentor','a filha adotiva'],
 objeto:['uma Chave de Garagem lendária','o manual de um Treco perdido','a fita demo da sua banda','o diário do pai','um galão de Diesel Estrangeiro puro'],
 inimigo:['um cirurgião da família Krueger','um Cadarço do Purgatório','um herdeiro de fábrica de munição','um mercador de Fichas Pretas','os paramilitares da Zona Morta','um culto de Fantoches'],
 contatos:['Mecânica do Purgatório, conserta qualquer motor.','Mercador ambulante que vende Tralhas.','Médica clandestina que não faz perguntas.','Dono de bar na Beira Mar; ouve tudo.','Contrabandista de diesel com rotas secretas.','Ex-companheiro de banda, conhece todo mundo dos shows.','Informante dos paramilitares, cobra caro.','Velha sucateira da Fornalha que guarda manuais.','Pescador da Beira Mar com barco veloz.','Nobre entediado de Grande Sotero que paga bem.','Pregador da Praga que esconde gente procurada.','Robota faz-tudo que deve a vida a você.'],
 arma:{corpo:['Taco cravejado','Facão enferrujado','Machado de bombeiro','Corrente de moto','Katana de para-choque','Soco-inglês de engrenagem','Marreta de trilho','Serrote afiado'],curta:['Escopeta serrada','Pistola de rebite','Revólver remendado','Bacamarte de cano duplo','Garrucha de cobre','Pistola de pregos'],longa:['Rifle de ferrolho','Besta de molas','Arpão de pesca','Carabina de garimpo','Lança-parafusos','Rifle de caça remendado']},
 apelido:['Dona Morte','Saudade','Beijinho','Juízo Final','Chorona','Vovó','Tchau Querido','Faz-Chover','Bença','Recado'],
 segredo:['Deve uma fortuna a {inimigo} e está pagando com informações.','Trabalha em segredo para {inimigo}.','Matou {alguem} de outro sobrevivente e nunca contou.','Esconde uma Biosucata roubada que alguém poderoso quer de volta.','Está se intoxicando aos poucos e esconde os sintomas.','Sabe onde fica um tanque cheio de Diesel Estrangeiro.','Já foi Fantoche por alguns dias e ninguém sabe como voltou.','Vai trair o bando na primeira chance de sair da Baía.','É procurado vivo pelos paramilitares da Zona Morta.','Tem um irmão gêmeo do lado de {inimigo}.'],
 maq:['Caveirão','Besouro de Lata','Fúria Roxa','Carroça do Juízo','Rabecão','Vespa Cromada','Barata Voadora','Fusca do Apocalipse','Lata Velha','Dona Encrenca']
};
let gen={est:'',cerne:'',nivel:1,bio:'cerne',maq:false,qtd:1,npc:true};
function gerarFicha(o){
 const f=blank();const est=o.est||pick(Object.keys(ESTIRPES));const E=ESTIRPES[est];const cer=o.cerne||pick(Object.keys(CERNES));const C=CERNES[cer];
 const fem=Math.random()<.5;f.estirpe=est;f.grupo=(o.grupo||'').trim();f.segredo=pick(GN.segredo).replace('{inimigo}',pick(GN.inimigo)).replace('{alguem}',pick(GN.alguem).replace(/^[ao] /,''));f.cerne=cer;f.nivel=clamp(+o.nivel||1,1,5);f.npc=!!o.npc;f.gerado=true;
 f.nome=est==='robota'&&Math.random()<.5?pick(GN.robo)+' '+pick(GN.nome2):pick(GN.nome1)+' '+pick(GN.nome2);
 f.titulo=pick(GN.titulos.filter(t=>t.startsWith(fem?'A ':'O ')));f.tituloDisp=pick(['f','e','r','l']);
 // traços
 const tp=pickTrait(E,'pos',Math.floor(Math.random()*E.pos.length));tp.tag='traço +';
 const tn=pickTrait(E,'neg',Math.floor(Math.random()*E.neg.length));tn.tag='traço −';f.habs.push(tp,tn);
 if(/^Quem Tem Peito de Aço/.test(tp.nome))f.protMax=2;
 // gotas do cerne
 for(let i=0;i<C.g;i++){const ks=['f','e','r','l'].filter(k=>f.disp[k].g<MAXG);if(!ks.length)break;f.disp[pick(ks)].g++}
 // estilos por nível
 const prog={};for(let n=0;n<f.nivel;n++){const abertos=Object.keys(prog).filter(k=>prog[k]<3);let ei;if(abertos.length&&Math.random()<.5)ei=+pick(abertos);else{const livres=ESTILOS.map((_,i)=>i).filter(i=>prog[i]===undefined);ei=pick(livres)}prog[ei]=(prog[ei]||0)+1;const [en,ps]=ESTILOS[ei];const [pn,pd]=ps[prog[ei]-1];f.habs.push({nome:en+' — '+pn,desc:pd})}
 // trecos que sabe
 const learn=(pool,n)=>{const p=pool.filter(x=>!f.sabe.includes(x));for(let i=0;i<n&&p.length;i++)f.sabe.push(p.splice(Math.floor(Math.random()*p.length),1)[0])};
 learn(D66T,3);
 if(f.habs.some(h=>h.nome==='Chef Gourmet — Sauce'))learn(TRECOS.filter(t=>/Gororobas|Comidas/.test(t[1])).map(t=>t[0]),3);
 if(f.habs.some(h=>h.nome==='Nômade Sucateiro — Rei das Migalhas'))learn(D66T,3);
 if(f.habs.some(h=>h.nome==='Trecocânico — Destruição Produtiva'))learn(TRECOS.filter(t=>t[1]==='Conveniências').map(t=>t[0]),6);
 // itens do cerne
 let bi=0;const bolso=n=>{f.bolsos[bi++]={nome:n,estr:0}};
 const nTreco={imperador:1,tolo:1,eremita:6,diabo:1}[cer]||0;for(let i=0;i<nTreco;i++)bolso(pick(D66T));
 if(cer==='diabo')bolso(pick(TESOUROS.slice(0,36))[0]);
 if(cer==='eremita'){bolso('Mochila de Antes do Fim do Mundo');f.mochila='antes'}
 if(cer==='torre')f.tralhas.o=1;
 if(cer==='tolo')for(let i=0;i<5;i++)f.tralhas[pick(['m','s','o'])]++;
 if(cer==='mundo')f.tralhas.m=3;
 // biosucatas
 const exo=f.habs.some(h=>/^Exoanemia/.test(h.nome));
 let nb=o.bio==='cerne'?(cer==='mundo'?1:0):o.bio==='uma'?1:o.bio==='varias'?1+Math.floor(Math.random()*3):0;if(exo)nb=0;
 const bpool=[...BIOS];for(let i=0;i<nb;i++){const b=bpool.splice(Math.floor(Math.random()*bpool.length),1)[0];f.bios.push({nome:b[0],desc:b[1],oleo:5,estr:0})}
 // arma
 const dist=pick(['corpo','curta','longa']);const sina=pick(Object.keys(SINAS).filter(Boolean));
 f.armas=[{nome:pick(GN.arma[dist])+(Math.random()<.6?' "'+pick(GN.apelido)+'"':''),dist,sina,img:'',estr:0,errou:false}];
 // contatos
 const nC={imperador:2,torre:5,tolo:1,eremita:1,diabo:2,mundo:1}[cer];const cp=[...GN.contatos];
 for(let i=0;i<nC;i++){const u=cp.splice(Math.floor(Math.random()*cp.length),1)[0];f.contatos[i]={nome:pick(GN.nome1)+(Math.random()<.5?' '+pick(GN.nome2):''),util:u}}
 // máquina
 if(o.maq){const k=pick(Object.keys(MAQT));f.maquina={tipo:k,nome:pick(GN.maq),piloto:f.nome,trip:'',desc:'',img:'',diesel:MAQT[k][2],trancos:Array(6).fill(false),dentro:true,estrangeiro:false,rompido:false,revisada:false,aces:{}};if(Math.random()<.5){f.maquina.aces[pick(ACES)]={on:true,estr:0}}}
 // descrição
 const fill=t=>t.replace('{alguem}',pick(GN.alguem)).replace('{objeto}',pick(GN.objeto)).replace('{inimigo}',pick(GN.inimigo));
 const lk=[...GN.look[est]];const l1=lk.splice(Math.floor(Math.random()*lk.length),1)[0];const l2=pick(lk.concat(GN.look.pele.slice(0,3)));
 const pr=pick(GN.prof)[fem?1:0];
 f.notas=`${fem&&est==='mutado'?'Mutada':E.n}, ${pr} ${pick(GN.regiao)}. Tem ${l1} e ${l2}. ${pick(GN.jeito)} Quer ${fill(pick(GN.quer))}.`;
 log(f,'Personagem gerado: '+E.n+', '+C.n+', Nível '+f.nivel);
 return f;
}
function genHTML(){return `<div class="gerador">
 <div class="row" style="justify-content:space-between;align-items:flex-end"><div><h2 style="margin:0">Gerar personagem</h2><p class="small" style="margin:8px 0 0">Sorteia uma ficha completa seguindo as regras de criação: ótimo para NPCs e campanhas rápidas.</p></div>
 <button class="neon gerar" data-a="gerar">Gerar ${gen.qtd>1?gen.qtd+' personagens':'personagem'}</button></div>
 <details class="genmore"${gen.open?' open':''}><summary>Opções do gerador</summary><div class="genopts">
  <div><label class="l" for="g-est">Estirpe</label>${sel('g-est',[['','Aleatória'],...Object.entries(ESTIRPES).map(([k,v])=>[k,v.n])],gen.est,'data-g="est"')}</div>
  <div><label class="l" for="g-cer">Cerne</label>${sel('g-cer',[['','Aleatório'],...Object.entries(CERNES).map(([k,v])=>[k,v.n])],gen.cerne,'data-g="cerne"')}</div>
  <div><label class="l" for="g-niv">Nível de Vivência</label>${sel('g-niv',[1,2,3,4,5].map(n=>[n,'Nível '+n]),gen.nivel,'data-g="nivel"')}</div>
  <div><label class="l" for="g-bio">Biosucatas</label>${sel('g-bio',[['cerne','Pelo Cerne (O Mundo)'],['nenhuma','Nenhuma'],['uma','Sempre 1'],['varias','1 a 3']],gen.bio,'data-g="bio"')}</div>
  <div><label class="l" for="g-qtd">Quantidade</label>${sel('g-qtd',[1,2,3,4,5,6].map(n=>[n,n+(n>1?' fichas':' ficha')]),gen.qtd,'data-g="qtd"')}</div>
  <div><label class="l" for="g-grupo">Grupo</label><input id="g-grupo" data-g="grupo" list="grupolist2" value="${esc(gen.grupo||'')}" placeholder="Opcional"><datalist id="grupolist2">${grupos().map(g=>`<option value="${esc(g)}">`).join('')}</datalist></div>
  <div><span class="l">Extras</span><label class="toggle"><input type="checkbox" data-g="maq" ${gen.maq?'checked':''}>Com Máquina</label><label class="toggle"><input type="checkbox" data-g="npc" ${gen.npc?'checked':''}>Marcar como NPC <small class="small">(dá para mudar na ficha)</small></label></div>
 </div></details></div>`}
function render(){renderInner();const f0=S();if(f0&&dg)$('#app').insertAdjacentHTML('beforeend',dgHTML(f0));else if(f0&&nv)$('#app').insertAdjacentHTML('beforeend',nvHTML(f0));setTab();escRender();afterRender();const fa=$('#fatual'),f=S();if(fa)fa.textContent=f?(f.nome||'Sobrevivente sem nome')+(f.npc?' · NPC':''):''}
function renderInner(){
 const app=$('#app');const f=S();
 $('#pick').innerHTML=fichas.length?fichas.map(x=>`<option value="${esc(x.id)}"${x.id===cur?' selected':''}>${esc(x.nome||'Sobrevivente sem nome')}${x.npc?' · NPC':''}</option>`).join(''):'<option>Nenhuma ficha</option>';
 ['dup','undo'].forEach(i=>$('#'+i).disabled=!f);$('#undo').disabled=!undo.length;
 $('#arquivo').classList.toggle('hidden',!f);
 if(!f){app.innerHTML=homeAll();setTab();afterRender();return}
 syncFer(f);
 const E=ESTIRPES[f.estirpe];const t=traumas(f);
 const al=alerts(f);
 const r=roll.res;
 const capB=4+({pequena:4,grande:8,antes:12}[f.mochila]||0);
 const tr=f.tralhas.m+f.tralhas.s+f.tralhas.o;const trExtra=Math.max(0,tr-5);
 const itensUsados=f.bolsos.filter(b=>b.nome.trim()&&!/^ficha (vermelha|amarela|preta)$/i.test(b.nome.trim())).length;
 while(f.bolsos.length<Math.max(16,capB+trExtra))f.bolsos.push({nome:'',estr:0});
 const usados=itensUsados+trExtra;
 const estiloProg=ESTILOS.map(([n,ps])=>[n,ps.filter(([p])=>f.habs.some(h=>h.nome===n+' — '+p)).length,ps]);
 app.innerHTML=`
${r?`<div class="lastroll${r.ok?'':' bad'}" role="status"><span class="diceres">${r.dice.map((x,i)=>dieHTML(x,x===r.keep&&r.dice.indexOf(x)===i?(r.ok?'kept':'kept bad'):'drop0')).join('')}</span><span>${r.ok?'Sucesso':'Fracasso'} · ${esc(r.nm)}</span>${r.extra?`<span class="small" style="color:inherit">${esc(r.extra)}</span>`:''}</div>`:''}
${homeAll()}
<section class="band" data-tab="sobrevivente"><div class="wrap grid">
 <div class="c7 card">
  <div class="idtop"><div><label class="foto" title="Enviar retrato"><span class="in">${f.foto?`<img src="${esc(f.foto)}" alt="Retrato do sobrevivente">`:'Toque para enviar o retrato do sobrevivente'}</span><span class="cap">${esc(f.nome||'procurado')}</span><input type="file" accept="image/*" data-a="foto" aria-label="Enviar retrato"></label><button class="kbtn" data-a="k_abrir">Cartão para compartilhar</button>${f.foto?`<div class="fxrow" role="group" aria-label="Filtro do retrato">${[['','Original'],['xerox','Xerox'],['neon','Neon'],['lambe','Lambe-lambe']].map(([k,t])=>`<button class="fxb${(f.fotoFx||'')===k?' on':''}" data-a="fotofx" data-fx="${k}" aria-pressed="${(f.fotoFx||'')===k}">${t}</button>`).join('')}</div><button class="fotox" data-a="semfoto">Remover retrato</button>`:''}</div>
  <div class="ident">
   ${f._dono&&papel==='mestre'?`<div class="donobar"><b>Ficha de ${esc(jnome(f._dono))}</b><span class="small">Você está editando a ficha do jogador. O que mudar aqui aparece para ele ao vivo.</span></div>`:''}
   ${entregarHTML(f)}
   <label class="npctog${f.npc?' on':''}"><input type="checkbox" id="fnpc"${f.npc?' checked':''}> NPC <small>${f.npc?'personagem do mestre. Desmarque para virar personagem de jogador.':'marque se for um personagem do mestre.'}</small></label>
   <div class="sig" style="grid-column:1/-1"><label class="l" for="nome">Assinatura do sobrevivente</label><input id="nome" data-k="nome" value="${esc(f.nome)}" placeholder="Nome do sobrevivente" autocomplete="off"></div>
   <div><label class="l" for="grupo">Grupo ou campanha</label><input id="grupo" data-k="grupo" list="grupolist" value="${esc(f.grupo||'')}" placeholder="Ex.: Campanha do Diesel"><datalist id="grupolist">${[...new Set([...grupos(),...pubCamps])].map(g=>`<option value="${esc(g)}">`).join('')}</datalist></div>
   <div><label class="l" for="titulo">Título</label><input id="titulo" data-k="titulo" value="${esc(f.titulo)}" placeholder="Ex.: A Caçadora de Ratos"></div>
   <div><label class="l" for="tdisp">Disposição do Título</label>${sel('tdisp',DISP.map(d=>[d[0],d[1]]),f.tituloDisp,'data-k="tituloDisp"')}</div>
   <div><label class="l" for="estirpe">Estirpe</label>${sel('estirpe',[['','Escolha…'],...Object.entries(ESTIRPES).map(([k,v])=>[k,v.n])],f.estirpe,'data-k="estirpe" data-r="1"')}</div>
   <div><label class="l" for="cerne">Cerne</label>${sel('cerne',[['','Escolha…'],...Object.entries(CERNES).map(([k,v])=>[k,v.n+' ('+v.g+' gotas)'])],f.cerne,'data-k="cerne" data-r="1"')}</div>
   <div><label class="l">Nível de Vivência</label><div class="counter"><button class="ico" data-a="nivel" data-d="-1" aria-label="Diminuir nível">−</button><b>${f.nivel}</b><button class="ico" data-a="nivel" data-d="1" aria-label="Aumentar nível">+</button><span class="small">de 5</span></div><button class="linkb" data-a="nv_open" style="margin-top:4px">Subir de nível guiado ›</button></div>
   <div><label class="l">XP (regra opcional)</label><div class="counter"><button class="ico" data-a="xp" data-d="-1" aria-label="Menos XP">−</button><b>${f.xp}</b><button class="ico" data-a="xp" data-d="1" aria-label="Mais XP">+</button></div></div>
  </div></div>
  ${f.cerne?`<p class="small" style="margin:10px 0 0">${esc(CERNES[f.cerne].n)}: ${CERNES[f.cerne].g} Gotas · ${esc(CERNES[f.cerne].itens)} ${f.gerado?'<span class="small">(já distribuídas pelo gerador)</span>':`<button data-a="cerne" style="margin-left:6px">Receber ${CERNES[f.cerne].g} gotas</button>`}</p>`:''}
  <h3 style="margin-top:20px">Disposições</h3>
  ${DISP.map(([k,n,s])=>`<div class="disp"><div class="nm">${n}${f.tituloDisp===k&&f.titulo?' ★':''}<small>${s}</small></div><div class="drops">${drops(f,k)}</div><button class="fad${f.disp[k].fad?' on':''}" data-a="fad" data-k="${k}" aria-pressed="${f.disp[k].fad}" aria-label="Fadiga em ${n}">${CLOUD}<span>${f.disp[k].fad?'Com fadiga':'Fadiga'}</span></button></div>`).join('')}
  ${fadBoxHTML(f)}
  <div class="pend${f.pend?' show':''}"><span>${f.pend>0?f.pend+' Gota(s) para distribuir: toque nas gotas vazias.':-f.pend+' Gota(s) para remover: toque nas gotas cheias.'}</span><button data-a="pend0">Ignorar</button></div>
 </div>
 <div class="c5 card dark">
  <h2>Rolar teste</h2>
  <div class="seg" role="group" aria-label="Disposição">${DISP.map(([k,n])=>`<button class="${roll.k===k?'on':''}" data-a="rk" data-k="${k}">${n} <small>(${f.disp[k].g})</small></button>`).join('')}</div>
  <div class="seg" style="margin-top:8px" role="group" aria-label="Tipo de teste">${[['teste','Teste'],['livre','Livre'],['semfreio','Sem Freio'],['ignicao','Ignição']].map(([k,n])=>`<button class="${roll.tipo===k?'on':''}" data-a="rt" data-k="${k}">${n}</button>`).join('')}</div>
  <div class="row" style="margin-top:10px;justify-content:space-between">
   <div class="counter"><button class="ico" data-a="rv" data-d="-1" aria-label="Mais desvantagem">−</button><b>${roll.vant>0?'+'+roll.vant:roll.vant}</b><button class="ico" data-a="rv" data-d="1" aria-label="Mais vantagem">+</button><span class="small" style="color:inherit">${roll.vant>0?roll.vant+' vantagem(ns)':roll.vant<0?(-roll.vant)+' desvantagem(ns)':'sem vantagem'}</span></div>
   <div class="counter"><span>bônus</span><button class="ico" data-a="rb" data-d="-1" aria-label="Menos bônus">−</button><b>${roll.bonus>0?'+'+roll.bonus:roll.bonus}</b><button class="ico" data-a="rb" data-d="1" aria-label="Mais bônus">+</button></div>
  </div>
  <button class="neon" style="width:100%;margin-top:12px;font-size:20px" data-a="roll">Rolar ${1+Math.abs(roll.vant)}d6</button>
  <div aria-live="polite">${r?`<div style="margin-top:14px" class="diceres">${r.dice.map((x,i)=>dieHTML(x,x===r.keep&&r.dice.indexOf(x)===i?(r.ok?'kept':'kept bad'):'drop0')).join('')}</div><div class="verdict${r.ok?'':' bad'}">${r.ok?'Sucesso!':'Fracasso'}${r.val!==r.keep?` <small style="font-size:18px">(${r.keep}${r.val>r.keep?'+':''}${r.val-r.keep}=${r.val})</small>`:''}</div><div>${esc(r.nm)}${r.fx.length?' · '+esc(r.fx.join(' · ')):''}</div>${r.extra?`<p style="margin:6px 0 0;font-weight:700">${esc(r.extra)}</p>`:''}`:`<p class="small" style="color:inherit;opacity:.8;margin-top:12px">Sucesso com 4 ou mais. No fracasso, a ficha desconta a Gota sozinha (use Desfazer se quiser voltar).</p>`}</div>
  <ul class="log">${f.log.slice(0,12).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 </div>
</div></section>

<section class="band sec" data-tab="sobrevivente"><div class="wrap grid">
 <div class="c7">
  <h2>Barra de Feridas</h2>
  <p class="small">Toque numa caixa para alternar: vazia → ferida → trauma.${E?'':' Escolha a Estirpe para ver traços e sintomas.'}</p>
  <div class="boxes">${f.fer.map((x,i)=>`<button class="box" data-a="fer" data-i="${i}" aria-label="Caixa ${i+1}: ${['vazia','ferida','trauma'][x]}">${x?`<svg viewBox="0 0 40 40"><line x1="6" y1="34" x2="34" y2="6"/>${x===2?'<line x1="6" y1="6" x2="34" y2="34"/>':''}</svg>`:''}</button>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="red" data-a="dano" data-n="1">+1 Ferida</button><button data-a="dano" data-n="2">+2 Feridas</button><button data-a="curar">Curar 1 Ferida</button><button data-a="destrauma">Curar 1 Trauma</button>${f.desmaiado?'<button data-a="acordar">Acordar</button>':''}</div>
  <div class="row" style="margin-top:10px"><span class="small">Ajuste de caixas</span><div class="counter"><button class="ico" data-a="fermod" data-d="-1" aria-label="Menos caixas">−</button><b>${f.fer.length}</b><button class="ico" data-a="fermod" data-d="1" aria-label="Mais caixas">+</button></div><span class="small">(6 por padrão; 5 com De Ruim a Pior)</span></div>
  <h3 style="margin-top:22px">Proteção</h3>
  <p class="small">Preenchida antes das Feridas. Conserto só com itens (Fita Reparadora).</p>
  <div class="row"><div class="boxes">${f.prot.map((x,i)=>`<button class="box p" data-a="prot" data-i="${i}" aria-label="Proteção ${i+1}: ${x?'usada':'livre'}">${x?'<svg viewBox="0 0 40 40"><line x1="6" y1="34" x2="34" y2="6"/></svg>':''}</button>`).join('')||'<span class="small">Sem proteção equipada.</span>'}</div><div class="counter"><button class="ico" data-a="protmax" data-d="-1" aria-label="Menos caixas de proteção">−</button><b>${f.protMax}</b><button class="ico" data-a="protmax" data-d="1" aria-label="Mais caixas de proteção">+</button></div></div>${f.prot.some(Boolean)?fixHTML(f,'prot','prot',0,f.prot.every(Boolean)):''}
  <h3 style="margin-top:22px">Intoxicação</h3>
  <div class="row">${Array.from({length:5},(_,i)=>`<button class="bub${i<f.intox?' on':''}" data-a="intox" data-i="${i}" aria-label="Bolha ${i+1}"></button>`).join('')}<span class="small">${f.intox} de 5</span></div>
  ${f.intox&&f.estirpe?`<p style="margin:8px 0 0"><b>Sintomas:</b> ${esc(f.intox>=5?'Fim da linha.':INTOX[f.estirpe][f.intox-1])}</p>`:''}
  ${al.length?`<div class="alerts" role="status">${al.map(([c,m])=>`<div class="alert ${c}">${esc(m)}</div>`).join('')}</div>`:''}
 </div>
 <div class="c5">
  <h2>Descansos</h2>
  <button class="solid dgbtn" data-a="dg_open">Descanso guiado ›<small>passo a passo, com lembretes e distribuição de gotas</small></button>
  <details class="restq"><summary class="small">Descanso rápido (sem passo a passo)</summary>
  <div class="rest">
   <button data-a="rest" data-t="curto" data-n="1">Descanso Curto, hostil<small>2 h · +1 Gota · ${f.curtos}/2 hoje</small></button>
   <button data-a="rest" data-t="curto" data-n="2">Descanso Curto, favorável<small>2 h · +2 Gotas · ${f.curtos}/2 hoje</small></button>
   <button data-a="rest" data-t="sossegado" data-n="3">Sossegado, hostil<small>6 h de sono · +3 Gotas${f.titulo?' · +1 '+DN[f.tituloDisp]+' (Título)':''}</small></button>
   <button data-a="rest" data-t="sossegado" data-n="4">Sossegado, favorável<small>6 h de sono · +4 Gotas${f.titulo?' · +1 '+DN[f.tituloDisp]+' (Título)':''}</small></button>
   <button data-a="rest" data-t="folga">Folga<small>1 semana · tira Fadigas, cura Trauma ou Feridas, +8 Gotas</small></button>
   <button data-a="rest" data-t="semdescanso">24 h sem descanso<small>Fadiga numa Disposição à escolha</small></button>
  </div></details>
  <h3 style="margin-top:22px">Estirpe e traços</h3>
  ${E?`<p style="margin:6px 0"><b>${esc(E.n)}</b> · traços fixos:</p><ul style="margin:0 0 10px;padding-left:20px">${E.fixos.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
   <div class="two trtwo">${traitBoxHTML(f,E,'pos')}${traitBoxHTML(f,E,'neg')}</div>`:'<p class="small">Escolha uma Estirpe no topo da ficha.</p>'}
 </div>
</div></section>

<section class="band sec" data-tab="equipamento" style="order:1"><div class="wrap grid">
 <div class="c6">
  <h2>Biosucatas</h2>
  <p class="small" style="margin-top:0">Até 4 implantes. <b>Ativar</b> gasta 1 Gota de Óleo e rola 1d6: no 1, superaquece. Com 5 estragos, fica ineficaz.</p>
  <div class="biogrid">${f.bios.map((b,i)=>{const off=b.estr>=5,seco=!b.oleo;return `<article class="biocard${off?' off':seco?' seco':''}">
   <div class="biotop"><span class="bioslot">SLOT ${i+1}</span><button class="ico sm" data-a="rm" data-p="bios" data-i="${i}" aria-label="Remover ${esc(b.nome||'biosucata')}">✕</button></div><input class="bionome" id="bn${i}" list="biolist" data-k="bios.${i}.nome" data-r="1" value="${esc(b.nome)}" placeholder="Nome do implante" aria-label="Nome do implante ${i+1}">
   <label class="biolab" for="bd${i}">O que faz</label>
   <textarea class="bioefx" id="bd${i}" data-k="bios.${i}.desc" rows="${Math.max(2,Math.ceil((b.desc||'').length/34))}" placeholder="Descreva o efeito do implante">${esc(b.desc)}</textarea>
   <div class="biometer"><span class="biolab">Óleo <b>${b.oleo}/5</b></span><span class="drops oil">${Array.from({length:5},(_,j)=>`<button class="drop${j<b.oleo?' on':''}" data-a="oleo" data-i="${i}" data-j="${j}" aria-label="Óleo ${j+1}">${DROP}</button>`).join('')}</span></div>
   <div class="biometer"><span class="biolab">Estragos <b>${b.estr}/5</b></span>${circles('bios.'+i,b.estr)}</div>
   ${off?'<p class="biost r">Ineficaz: funciona como um membro comum até o conserto.</p>':seco?'<p class="biost">Sem óleo: reabasteça para ativar.</p>':''}
   ${b.estr>0?fixHTML(f,'bio','bio',i,off):''}${b.oleo<5?fixHTML(f,'oleo','bio',i,seco):''}
   <button class="neon bioact" data-a="bioativar" data-i="${i}" ${b.oleo&&!off?'':'disabled'}>Ativar <small>−1 óleo · 1 no d6 superaquece</small></button>
  </article>`}).join('')}
  ${f.bios.length<4?`<button class="bioadd" data-a="addbio"><b>+</b> Slot vazio<small>Instale um implante em branco ou escolha no catálogo abaixo</small></button>`:''}</div>
  <details class="biocat"${bioCat??!f.bios.length?' open':''}><summary>Catálogo de biosucatas (${BIOS.length})</summary>
   <div class="biocatg">${BIOS.map(([n,d])=>{const tem=f.bios.some(b=>b.nome===n);return `<div class="biocc"><b>${esc(n)}</b><p>${esc(d)}</p><button data-a="bioinst" data-n="${esc(n)}"${tem||f.bios.length>=4?' disabled':''}>${tem?'Instalada':f.bios.length>=4?'Slots cheios':'Instalar'}</button></div>`}).join('')}</div></details>
  <datalist id="biolist">${BIOS.map(b=>`<option value="${esc(b[0])}">`).join('')}</datalist>
 </div>
 <div class="c6">
  <h2>Bolsos</h2>
  <p class="small">4 bolsos de base${f.mochila?' + '+(capB-4)+' da mochila':''}. Fichas de poker não ocupam bolso. As 5 primeiras Tralhas são livres; cada Tralha a mais ocupa um bolso.</p>
  <div class="row" style="margin-bottom:12px"><label class="l" for="moch" style="margin:0">Mochila</label><div style="width:auto">${sel('moch',[['','Nenhuma'],['pequena','Mochila Pequena (+4)'],['grande','Mochila Grande (+8)'],['antes','Mochila de Antes do Fim do Mundo (+12)']],f.mochila,'data-k="mochila" data-r="1"')}</div><span class="tag${usados>capB?' r':''}">${usados} de ${capB} bolsos</span></div>
  <div class="items">${f.bolsos.map((b,i)=>{const c=findCat(b.nome);const dur=c?(c.dur||1):5;return `<div class="it${i>=capB-trExtra&&!b.nome?' full':''}" data-bi="${i}"><span class="grip" data-grip="${i}" title="Arraste para trocar de lugar" aria-hidden="true">⠿</span><span class="estwrap">${circles('bolsos.'+i,b.estr,5,dur)}</span><input aria-label="Item do bolso ${i+1}" data-k="bolsos.${i}.nome" data-r="1" list="catlist" value="${esc(b.nome)}" placeholder="${i<capB-trExtra?'Item':'Sem espaço'}" title="${c?esc(c.d):''}"><span class="acts">${c&&b.estr>=dur?'<span class="tag r">quebrado</span>':''}${c&&c.fx?`<button data-a="usar" data-i="${i}">Usar</button>`:''}${c&&c.k==='treco'?`<button data-a="desmontar" data-i="${i}">Desmontar</button>`:''}</span></div>`}).join('')}</div>
  ${bolsoFixHTML(f)}
  <datalist id="catlist">${CAT.map(c=>`<option value="${esc(c.n)}">`).join('')}</datalist>
  <h3 style="margin-top:20px">Quantidade de Tralhas</h3>
  <div class="two">${[['m','Mecânicas'],['s','Sintéticas'],['o','Orgânicas']].map(([k,n])=>`<div><span class="l">${n}</span><div class="counter"><button class="ico" data-a="tralha" data-k="${k}" data-d="-1" aria-label="Menos ${n}">−</button><b>${f.tralhas[k]}</b><button class="ico" data-a="tralha" data-k="${k}" data-d="1" aria-label="Mais ${n}">+</button></div></div>`).join('')}</div>
  ${trExtra?`<p class="small">${trExtra} Tralha(s) além das 5 livres ocupando bolsos.</p>`:''}
  <h3 style="margin-top:20px">Trecos que você sabe montar</h3>
  <p class="small">Todo sobrevivente começa com 3 (mais os do Passo 1 do Estilo). Marque no catálogo abaixo ou sorteie.</p>
  <div class="chips">${f.sabe.map((n,i)=>`<span class="chip">${esc(n)}<button data-a="esquecer" data-i="${i}" aria-label="Esquecer ${esc(n)}">✕</button></span>`).join('')||'<span class="small">Nenhum ainda.</span>'}</div>
  <div class="row" style="margin-top:8px"><button data-a="sortear" data-n="3">Sortear 3 Trecos</button><button data-a="sortear" data-n="1">Sortear 1</button><button data-a="vercat">Ver catálogo</button></div>
  <label class="l" for="trecos" style="margin-top:12px">Outros trecos (inventados ou de manuais)</label>
  <textarea id="trecos" data-k="trecos" placeholder="Um por linha">${esc(f.trecos)}</textarea>
 </div>
</div></section>

<section class="band" data-tab="equipamento"><div class="wrap">
  <h2>Armas</h2>
  <p class="small">Toda arma causa 2 Feridas num acerto. Durabilidade 5: se errar no combate, leva 1 estrago no fim dele.</p>
  <div class="armas">${f.armas.map((a,i)=>`<div class="arma"><div class="armagrid"><label class="imgbox">${a.img?`<img src="${esc(a.img)}" alt="Desenho da arma">`:'Desenhe sua arma<br>(enviar imagem)'}<input type="file" accept="image/*" data-a="img" data-i="${i}" aria-label="Imagem da arma"></label>
   <div style="display:grid;gap:8px"><input aria-label="Nome da arma" data-k="armas.${i}.nome" data-r="1" value="${esc(a.nome)}" placeholder="Nome da arma">
   <div class="two">${sel('ad'+i,Object.entries(DIST).map(([k,v])=>[k,v[0]+' ('+DN[v[1]]+')']),a.dist,`data-k="armas.${i}.dist" data-r="1" aria-label="Distância"`)}${sel('as'+i,Object.entries(SINAS).map(([k,v])=>[k,v[0]]),a.sina,`data-k="armas.${i}.sina" data-r="1" aria-label="Sina"`)}</div></div></div>
   ${a.sina?`<p style="margin:0"><b>${esc(SINAS[a.sina][0])}:</b> ${esc(SINAS[a.sina][1])}</p>`:''}
   <div class="row"><span class="small">Estragos</span>${circles('armas.'+i,a.estr)}${a.estr>=5?'<span class="tag r">ineficaz: arma improvisada</span>':''}${a.errou?'<span class="tag">errou neste combate</span>':''}<button class="solid" data-a="atacar" data-i="${i}">Atacar</button><button data-a="rm" data-p="armas" data-i="${i}">Remover</button></div>${a.estr>0?(/De Antes do Fim do Mundo/i.test(a.nome)?fixHTML(f,'armaAntes','arma',i,a.estr>=5):fixHTML(f,'arma','arma',i,a.estr>=5,a.estr>=5?'Com 5 estragos a arma não quebra: vira Arma Improvisada até ser consertada.':'')):''}</div>`).join('')}</div>
  <div class="row" style="margin-top:12px">${f.armas.length<3?'<button data-a="addarma">+ Arma</button>':''}<button data-a="fimcombate">Fim do combate</button></div>
</div></section>

${habTabHTML(f,estiloProg)}
<section class="band sec" data-tab="habilidades"><div class="wrap">
 <div class="row" style="justify-content:space-between;align-items:flex-end"><h2>Contatos</h2><span class="tag g" id="ncont">${f.contatos.filter(c=>c.nome.trim()).length} na agenda</span></div>
 <p class="small" style="margin:0 0 4px;max-width:70ch">Gente que sairia do próprio caminho para te tirar de uma furada. Modelo do livro: <b>nome</b> / uma breve descrição.</p>
 <div class="contatos">${f.contatos.map((c,i)=>`<div class="contato${c.nome.trim()?'':' vazio'}"><div class="row" style="flex-wrap:nowrap;gap:6px"><svg class="fone" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1Z"/></svg><input class="cnome" aria-label="Nome do contato ${i+1}" data-k="contatos.${i}.nome" value="${esc(c.nome)}" placeholder="Nome do contato"><button class="ico" data-a="rm" data-p="contatos" data-i="${i}" aria-label="Apagar contato ${i+1}">✕</button></div><textarea aria-label="Utilidade do contato ${i+1}" data-k="contatos.${i}.util" placeholder="Quem é, onde achar, o que te deve…">${esc(c.util)}</textarea></div>`).join('')}<button class="contato novo" data-a="addcont"><span>+ Novo contato</span></button></div>
</div></section>


<section class="band sec" id="catalogo" data-tab="equipamento" style="order:2"><div class="wrap">
 <h2>Trecos e Tesouros</h2>
 <p class="small">Trecos se montam com Tralhas (<span class="rec">${ICON.M}</span> mecânica, <span class="rec">${ICON.S}</span> sintética, <span class="rec">${ICON.O}</span> orgânica, <span class="rec">${ICON.X}</span> qualquer) e custam 1 Gota de Raciocínio. Tesouros só se acham.</p>
 <div class="row"><div style="flex:1 1 240px"><input id="catq" type="search" placeholder="Buscar item" aria-label="Buscar item" value="${esc(catQ)}"></div>
  <div class="seg" role="group" aria-label="Filtro">${[['todos','Todos'],['treco','Trecos'],['tesouro','Tesouros'],['sabe','Sei montar']].map(([k,n])=>`<button class="${catF===k?'on':''}" data-a="catf" data-k="${k}">${n}</button>`).join('')}</div></div>
 <div class="row" style="margin-top:8px"><span class="small">Vasculhou e achou?</span><button data-a="achar" data-k="treco">Rolar Treco (d66)</button><button data-a="achar" data-k="tesouro">Rolar Tesouro (d66)</button></div>
 <div id="catlistv" class="cat">${catHTML(f)}</div>
</div></section>
${lojaHTML(f)}
${sessaoHTML(f)}
${maqHTML(f)}`;
}

/* ================== AÇÕES ================== */
function setPath(o,p,v){const a=p.split('.');let x=o;for(let i=0;i<a.length-1;i++)x=x[a[i]];x[a[a.length-1]]=v}
function getPath(o,p){return p.split('.').reduce((x,k)=>x[k],o)}
function subSorteio(t){const pool=t.sub.map((x,j)=>j);const out=[];for(let n=0;n<t.k;n++)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);return out}
function pickTrait(E,s,i,subs){
 const L=E[s];const t=L[i];
 if(Array.isArray(t))return {nome:t[0],desc:t[1]};
 const js=(subs&&subs.length===t.k?subs:subSorteio(t)).map(j=>t.sub[j]);
 return {nome:t.n+' ('+js.map(x=>x[0]).join(', ')+')',desc:js.map(x=>x[0]+': '+x[1]).join(' ')};
}
let trSel={pos:{i:0,sub:[]},neg:{i:0,sub:[]}},trEst=null;
function trPad(E,s){const st=trSel[s];const t=E[s][st.i];if(!t||Array.isArray(t)){st.sub=[];return}st.sub=st.sub.filter((j,x,a)=>j<t.sub.length&&a.indexOf(j)===x).slice(0,t.k);for(let j=0;st.sub.length<t.k&&j<t.sub.length;j++)if(!st.sub.includes(j))st.sub.push(j)}
function traitBoxHTML(f,E,s){if(trEst!==f.estirpe){trEst=f.estirpe;trSel={pos:{i:0,sub:[]},neg:{i:0,sub:[]}}}
 const L=E[s],st=trSel[s];if(!L[st.i])st.i=0;trPad(E,s);const t=L[st.i];const die=s==='pos'&&E.dpos===3?'1d3':'1d6';const simples=Array.isArray(t);
 const sd='1d'+(simples?0:t.sub.length);
 return `<div class="trbox ${s}"><label class="l" for="t${s}">Traço ${s==='pos'?'positivo':'negativo'} (${die})</label>
  <select id="t${s}">${L.map((x,i)=>`<option value="${i}"${i===st.i?' selected':''}>${i+1}. ${esc(Array.isArray(x)?x[0]:x.n)}</option>`).join('')}</select>
  <p class="trd">${esc(simples?t[1]:t.d)}</p>
  ${simples?'':`<div class="trsub" role="group" aria-label="Sub-traços de ${esc(t.n)}"><span class="trsh">${t.k>1?`Escolha ${t.k} diferentes (role ${t.k}× ${t.sub.length===6?'1d6':sd})`:`Escolha um (role ${sd})`}</span>
   ${t.sub.map((x,j)=>`<button class="trs${st.sub.includes(j)?' on':''}" data-a="tsub" data-s="${s}" data-j="${j}" aria-pressed="${st.sub.includes(j)}"><b>${j+1}</b><span><strong>${esc(x[0])}</strong>${esc(x[1])}</span></button>`).join('')}</div>`}
  <div class="row" style="margin-top:8px"><button data-a="trait" data-s="${s}" data-r="1">Rolar e adicionar</button><button class="solid" data-a="trait" data-s="${s}">Adicionar à ficha</button></div></div>`}
const A={
 criar(){novo(blank())},
 exemplo(){const f=blank();Object.assign(f,{nome:'Jujuba Hot',titulo:'A Caçadora de Ratos',tituloDisp:'r',estirpe:'pele',cerne:'tolo',
  disp:{f:{g:3,fad:false},e:{g:2,fad:false},r:{g:4,fad:false},l:{g:1,fad:true}},fer:[1,1,0,0,0,0],protMax:2,prot:[true,false],intox:1,
  bios:[{nome:'Bl4$t',desc:BIOS[1][1],oleo:4,estr:1}],tralhas:{m:3,s:2,o:1},trecos:'',sabe:['Gazuas','Coquetel Molotov','Corda'],
  armas:[{nome:'Escopeta Ferrugem',dist:'curta',sina:'fogareu',img:'',estr:1,errou:false}],
  habs:[{nome:'Ceticismo Seletivo',desc:'Vantagem para descobrir se alguém está mentindo.',tag:'traço +'},{nome:'Aquele Mal do Passado',desc:'Distrai-se fácil: Desvantagem em Testes de Busca.',tag:'traço −'},{nome:'Pistoleiro — Solo',desc:''}],
  notas:'Ficha de exemplo: apague ou edite à vontade.',maquina:{tipo:'balanceado',nome:'Caveirão Roxo',piloto:'Jujuba Hot',trip:'Merca-Dim',desc:'Perua com grade de espinhos e pintura roxa descascando.',img:'',diesel:4,trancos:[true,false,false,false,false,false],dentro:true,estrangeiro:false,rompido:false,revisada:false,aces:{'Espancachoque':{on:true,estr:1}}}});
  f.bolsos[0].nome='Proteção';f.bolsos[0].estr=1;f.bolsos[1].nome='Gazuas';f.contatos[0]={nome:'Merca-Dim',util:'Mercador ambulante que vende Tralhas.'};
  log(f,'Ficha de exemplo criada');novo(f)},
 gota(f,e){const k=e.dataset.k,i=+e.dataset.i,d=f.disp[k];snap();
  if(f.pend>0&&i>=d.g){d.g++;f.pend--}else if(f.pend<0&&i<d.g){d.g--;f.pend++}else d.g=(d.g===i+1)?i:i+1},
 fad(f,e){snap();const d=f.disp[e.dataset.k];d.fad=!d.fad;log(f,(d.fad?'Fadiga em ':'Fadiga curada em ')+DN[e.dataset.k])},
 pend0(f){f.pend=0},
 nivel(f,e){snap();f.nivel=clamp(f.nivel+(+e.dataset.d),1,5);if(+e.dataset.d>0)log(f,'Subiu para o Nível '+f.nivel+'. Pode trocar o Título e escolher um passo de Estilo.')},
 xp(f,e){f.xp=Math.max(0,f.xp+(+e.dataset.d))},
 cerne(f){snap();f.gerado=false;const c=CERNES[f.cerne];ganhar(f,c.g,c.n);toast('Distribua '+c.g+' gotas tocando nas gotas vazias.')},
 rk(f,e){roll.k=e.dataset.k;return 'r'},rt(f,e){roll.tipo=e.dataset.k;return 'r'},
 rv(f,e){roll.vant=clamp(roll.vant+(+e.dataset.d),-4,4);return 'r'},rb(f,e){roll.bonus=clamp(roll.bonus+(+e.dataset.d),-3,3);return 'r'},
 roll(f){doRoll(f);return 'x'},
 fer(f,e){snap();const i=+e.dataset.i;const was=traumas(f);f.fer[i]=(f.fer[i]+1)%3;if(was&&!traumas(f))limparMurphy(f)},
 dano(f,e){snap();addFerida(f,+e.dataset.n,'')},
 curar(f){snap();curar(f)},destrauma(f){snap();tirarTrauma(f)},acordar(f){f.desmaiado=false},
 fermod(f,e){snap();f.ferMod=(+f.ferMod||0)+(+e.dataset.d);syncFer(f)},
 prot(f,e){snap();const i=+e.dataset.i;f.prot[i]=!f.prot[i]},
 protmax(f,e){snap();f.protMax=clamp((+f.protMax||0)+(+e.dataset.d),0,4)},
 protfix(f){snap();f.prot=f.prot.map(()=>false);log(f,'Proteção reparada')},
 intox(f,e){snap();const i=+e.dataset.i;f.intox=f.intox===i+1?i:i+1},
 rest(f,e){snap();const t=e.dataset.t,n=+e.dataset.n;
  if(t==='curto'){if(f.curtos>=2){toast('Só 2 Descansos Curtos por dia.');return 'x'}f.curtos++;f.desmaiado=false;ganhar(f,n,'Descanso Curto')}
  if(t==='sossegado'){f.curtos=0;f.desmaiado=false;ganhar(f,n,'Descanso Sossegado');if(f.titulo){const d=f.disp[f.tituloDisp];if(d.g<MAXG){d.g++;log(f,'+1 Gota de '+DN[f.tituloDisp]+' pelo Título')}}}
  if(t==='folga'){DISP.forEach(([k])=>f.disp[k].fad=false);if(traumas(f))tirarTrauma(f);else f.fer=f.fer.map(()=>0);f.curtos=0;f.desmaiado=false;ganhar(f,8,'Folga');log(f,'Folga: Fadigas recuperadas')}
  if(t==='semdescanso'){toast('Toque na nuvem de Fadiga da Disposição que você escolher.');log(f,'24 h sem descanso: receba 1 Fadiga à escolha')}
  if(f.pend>0)toast('Distribua '+f.pend+' gota(s) tocando nas gotas vazias.')},
 tsub(f,e){const E=ESTIRPES[f.estirpe];if(!E)return 'x';const s=e.dataset.s,j=+e.dataset.j;const st=trSel[s];const t=E[s][st.i];if(!t||Array.isArray(t))return 'x';
  if(t.k===1)st.sub=[j];else if(st.sub.includes(j)){if(st.sub.length>1)st.sub=st.sub.filter(x=>x!==j)}else{st.sub.push(j);if(st.sub.length>t.k)st.sub.shift()}
  render();return 'x'},
 trait(f,e){const E=ESTIRPES[f.estirpe];if(!E)return 'x';const s=e.dataset.s;let i=trSel[s].i;
  if(e.dataset.r){i=Math.floor(Math.random()*E[s].length);const tt=E[s][i];trSel[s]={i,sub:Array.isArray(tt)?[]:subSorteio(tt)}}
  trPad(E,s);snap();const t=pickTrait(E,s,i,trSel[s].sub);t.tag=s==='pos'?'traço +':'traço −';f.habs.push(t);
  log(f,(e.dataset.r?'Rolou ':'Escolheu ')+'traço '+(s==='pos'?'positivo':'negativo')+': '+t.nome);toast((s==='pos'?'Traço positivo: ':'Traço negativo: ')+t.nome);
  if(/^Quem Tem Peito de Aço/.test(t.nome))f.protMax=Math.max(+f.protMax||0,2);syncFer(f)},
 reparar(f,e){const i=+e.dataset.i,t=+e.dataset.t,alvo=e.dataset.alvo;const b=f.bolsos[i];const c=findCat(b&&b.nome);if(!c)return 'x';snap();const n=c.n;let msg='';
  const tirar=(o)=>{if(n==='Remendinho')o.estr=Math.max(0,o.estr-2);else o.estr=0};
  if(alvo==='arma'){const a=f.armas[t];if(!a)return 'x';if(n==='Caixa de Ferramentas de Material Bélico'){a.estr=0}else tirar(a);a.errou=false;msg=(a.nome||'arma')+' agora com '+a.estr+' estrago(s)'}
  else if(alvo==='bio'){const x=f.bios[t];if(!x)return 'x';x.estr=0;msg=(x.nome||'Biosucata')+' consertada'}
  else if(alvo==='prot'){f.prot=f.prot.map(()=>false);msg='Proteção reparada'}
  else if(alvo==='bolso'){const x=f.bolsos[t];if(!x||t===i)return 'x';tirar(x);msg=x.nome+' agora com '+x.estr+' estrago(s)'}
  if(!c.dur)f.bolsos[i]={nome:'',estr:0};else b.estr=Math.min(5,b.estr+1);
  log(f,'Usou '+n+': '+msg);toast('Usou '+n+': '+msg+'.')},
 l_ir(f,e){lojaQ=e.dataset.n;const c=findCat(e.dataset.n);if(c)lojaF=c.k;go('equipamento');setTimeout(()=>{const el=$('#lojav');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})},700);return 'r'},
 bioinst(f,e){const m=BIOS.find(x=>x[0]===e.dataset.n);if(!m||f.bios.length>=4)return 'x';snap();f.bios.push({nome:m[0],desc:m[1],oleo:5,estr:0});log(f,'Instalou '+m[0]);if(f.habs.some(h=>/^Exoanemia/.test(h.nome)))toast('Atenção: com Exoanemia, instalar Biosucata dá 5 bolhas de Intoxicação.');else toast(m[0]+' instalada.')},
 addbio(f){snap();f.bios.push({nome:'',desc:'',oleo:5,estr:0});if(f.habs.some(h=>/^Exoanemia/.test(h.nome)))toast('Atenção: com Exoanemia, instalar Biosucata dá 5 bolhas de Intoxicação.')},
 oleo(f,e){const b=f.bios[+e.dataset.i],j=+e.dataset.j;b.oleo=b.oleo===j+1?j:j+1},
 bioativar(f,e){snap();const b=f.bios[+e.dataset.i];b.oleo--;const r=d6();const nm=b.nome||'Biosucata';
  if(r>1){log(f,nm+' ativada (d6='+r+'): funciona. −1 óleo');roll.res={dice:[r],keep:r,val:r,ok:true,v:0,nm:nm+' ativada',fx:['−1 óleo'],extra:b.desc||''};return}
  const N=f.bios.length;const robo=f.estirpe==='robota';const tem=total(f);
  const perde=Math.min(N,tem);const falta=N-perde;f.pend-=perde;b.estr=Math.min(5,b.estr+1);
  let fx=['−'+N+' Gota(s) (remova tocando nas gotas cheias)','+1 estrago'];
  if(!robo){f.intox=Math.min(5,f.intox+1);fx.push('+1 bolha de Intoxicação')}
  if(falta&&!robo){addTrauma(f,falta,'superaquecimento sem Gotas');fx.push('+'+falta+' Trauma(s)')}
  let extra='Superaqueceu: a Biosucata não funciona.';
  if(falta){const s=d6()+d6()+d6();const m=MURPHY[s];f.habs.push({nome:'Murphy: '+m[0],desc:m[1]+' ('+nm+')',tag:'murphy'});extra+=' Murphy (3d6='+s+'): '+m[0]+' — '+m[1];log(f,'Murphy '+m[0])}
  log(f,nm+' SUPERAQUECEU (d6=1)');roll.res={dice:[1],keep:1,val:1,ok:false,v:0,nm:nm+' superaqueceu',fx,extra}},
 est(f,e){const o=getPath(f,e.dataset.p),i=+e.dataset.i;o.estr=o.estr===i+1?i:i+1},
 tralha(f,e){f.tralhas[e.dataset.k]=Math.max(0,f.tralhas[e.dataset.k]+(+e.dataset.d))},
 addarma(f){snap();f.armas.push({nome:'',dist:'corpo',sina:'',img:'',estr:0,errou:false})},
 atacar(f,e){const a=f.armas[+e.dataset.i];const k=DIST[a.dist][1];
  if(f.disp[k].g<=0){toast('Sem Gotas em '+DN[k]+'. Ataque com Teste Sem Freio pelo rolador.');return 'x'}
  doRoll(f,{k,tipo:'teste',arma:a,label:'Ataque com '+(a.nome||'arma')+' ('+DN[k]+')'});return 'x'},
 fimcombate(f){snap();let n=0;f.armas.forEach(a=>{if(a.errou){a.estr=Math.min(5,a.estr+1);a.errou=false;n++}});log(f,'Fim do combate: '+n+' arma(s) levaram estrago');toast(n?n+' arma(s) levaram 1 estrago.':'Nenhuma arma errou: sem estragos.')},
 addcont(f){f.contatos.push({nome:'',util:''})},
 addhab(f){f.habs.push({nome:'',desc:''})},
 passo(f,e){const [n,ps]=ESTILOS[+e.dataset.i];const p=ps.filter(([x])=>f.habs.some(h=>h.nome===n+' — '+x)).length;if(p>2)return 'x';snap();
  if(e.dataset.xp){f.xp-=XPC[p]}const [pn,pd]=ps[p];f.habs.push({nome:n+' — '+pn,desc:pd});log(f,'Novo passo: '+n+' '+(p+1)+' ('+pn+')');
  const extra=/\+(\d) Trecos/.exec(pd);toast('Adicionado: '+pn+(extra?'. Escolha mais '+extra[1]+' Trecos no catálogo.':'.'))},
 catf(f,e){catF=e.dataset.k;return 'r'},
 saber(f,e){snap();const n=e.dataset.n;const i=f.sabe.indexOf(n);if(i>=0)f.sabe.splice(i,1);else{f.sabe.push(n);log(f,'Aprendeu a montar '+n)}},
 esquecer(f,e){snap();f.sabe.splice(+e.dataset.i,1)},
 sortear(f,e){const n=+e.dataset.n;const novos=[];let tries=0;
  while(novos.length<n&&tries<200){tries++;const r=d6()*10+d6();const nm=D66T[(Math.floor(r/10)-1)*6+(r%10)-1];if(!f.sabe.includes(nm)&&!novos.includes(nm))novos.push(nm)}
  if(!novos.length){toast('Você já sabe montar todos os Trecos.');return 'x'}
  snap();f.sabe.push(...novos);log(f,'Sorteou Trecos: '+novos.join(', '));toast('Agora sabe montar: '+novos.join(', '))},
 montar(f,e){const c=findCat(e.dataset.n);if(!c)return 'x';
  const need={M:0,S:0,O:0,X:0};[...c.rec].forEach(x=>need[x]++);const t={...f.tralhas};
  if(t.m<need.M||t.s<need.S||t.o<need.O||(t.m-need.M+t.s-need.S+t.o-need.O)<need.X){toast('Faltam Tralhas: precisa de '+recTxt(c.rec)+'.');return 'x'}
  if(f.disp.r.g<1){toast('Montar sempre gasta 1 Gota de Raciocínio, e você não tem nenhuma.');return 'x'}
  snap();t.m-=need.M;t.s-=need.S;t.o-=need.O;for(let i=0;i<need.X;i++){const k=['m','s','o'].sort((a,b)=>t[b]-t[a])[0];t[k]--}
  f.tralhas=t;f.disp.r.g--;
  const j=f.bolsos.findIndex(b=>!b.nome.trim());if(j>=0)f.bolsos[j]={nome:c.n,estr:0};else f.bolsos.push({nome:c.n,estr:0});
  log(f,'Montou '+c.n+' (−'+recTxt(c.rec)+', −1 Gota de Raciocínio)');toast('Montou '+c.n+'. Foi para os bolsos.')},
 pegar(f,e){snap();const n=e.dataset.n;const j=f.bolsos.findIndex(b=>!b.nome.trim());if(j>=0)f.bolsos[j]={nome:n,estr:0};else f.bolsos.push({nome:n,estr:0});log(f,n+' foi para os bolsos');toast(n+' foi para os bolsos.')},
 achar(f,e){const k=e.dataset.k;const a=d6(),b=d6();const idx=(a-1)*6+b-1;const nm=k==='treco'?D66T[idx]:TESOUROS[idx][0];
  log(f,'Achou '+(k==='treco'?'Treco':'Tesouro')+' ('+a+b+'): '+nm);catQ=nm;catF='todos';toast('Rolou '+a+b+': '+nm+'. Use "Pôr no bolso" para guardar.')},
 usar(f,e){const b=f.bolsos[+e.dataset.i];const c=findCat(b.nome);if(!c||!c.fx)return 'x';snap();const x=c.fx;const msg=[];
  if(x.g){ganhar(f,x.g,c.n);msg.push('+'+x.g+' Gotas para distribuir')}
  if(x.disp)for(const [k,v] of Object.entries(x.disp)){f.disp[k].g=Math.min(MAXG,f.disp[k].g+v);msg.push('+'+v+' '+DN[k])}
  if(x.fer)for(let i=0;i<-x.fer;i++){const j=f.fer.lastIndexOf(1);if(j>=0)f.fer[j]=0}
  if(x.fer)msg.push('cura '+(-x.fer)+' Ferida(s)');
  if(x.tr){for(let i=0;i<-x.tr;i++)tirarTrauma(f);msg.push('cura '+(-x.tr)+' Trauma(s)')}
  if(x.intox){const v=c.n==='Garrafa de Óleo'?0:x.intox;f.intox=clamp(f.intox+v,0,5);if(v)msg.push((v>0?'+':'')+v+' bolha(s)')}
  if(c.n==='Garrafa de Óleo'&&f.estirpe==='robota'&&f.intox){f.intox--;msg.push('Robota: −1 bolha')}
  if(x.fad){const k=DISP.map(d=>d[0]).find(k=>f.disp[k].fad);if(k){f.disp[k].fad=false;msg.push('tira Fadiga de '+DN[k])}}
  if(x.oleo){let n=x.oleo;for(const bio of f.bios){while(n&&bio.oleo<5){bio.oleo++;n--}}msg.push('+'+(x.oleo-n)+' óleo nas Biosucatas')}
  if(!c.dur||c.dur===1&&c.k==='tesouro')f.bolsos[+e.dataset.i]={nome:'',estr:0};else b.estr=Math.min(5,b.estr+1);
  log(f,'Usou '+c.n+': '+msg.join(', '));toast('Usou '+c.n+(msg.length?': '+msg.join(', '):'')+'.')},
 desmontar(f,e){const i=+e.dataset.i;const b=f.bolsos[i];const c=findCat(b.nome);if(!c||c.k!=='treco')return 'x';
  const troc=f.habs.some(h=>h.nome==='Trecocânico — Destruição Produtiva');
  if(!troc&&f.disp.e.g<1){toast('Desmontar custa 1 Gota de Equilíbrio, e você não tem nenhuma.');return 'x'}
  snap();if(!troc)f.disp.e.g--;
  const v=b.estr>0?-1:0;const dice=v?[d6(),d6()]:[d6()];const r=v?Math.min(...dice):dice[0];const ok=r>=4;
  let ganho=[];if(ok){const pool=[...c.rec].filter(x=>x!=='X');const qt=b.estr>0?1:2;for(let n=0;n<qt;n++){const x=pool[n]||'M';const k={M:'m',S:'s',O:'o'}[x];f.tralhas[k]++;ganho.push({m:'Mecânica',s:'Sintética',o:'Orgânica'}[k])}}
  f.bolsos[i]={nome:'',estr:0};
  const txt='Desmontou '+c.n+' (Raciocínio'+(v?' com Desvantagem':'')+': '+dice.join(', ')+') → '+(ok?'recuperou '+ganho.join(' e '):'deu ruim, nenhuma Tralha');
  log(f,txt+(troc?'':' · −1 Gota de Equilíbrio'));roll.res={dice,keep:r,val:r,ok,v,nm:'Desmontar '+c.n,fx:troc?[]:['−1 Gota de Equilíbrio'],extra:ok?'Recuperou '+ganho.join(' e ')+' (troque o tipo se preferir outra da receita).':'O Treco estragou e nenhuma Tralha voltou.'}},
 gerar(){if(!tnbPodeCriar())return;const n=clamp(+gen.qtd||1,1,6);const out=[];for(let i=0;i<n;i++)out.push(gerarFicha(gen));out.reverse().forEach(f=>{fichas.unshift(normalize(f));save(fichas[0])});cur=fichas[0].id;undo=[];roll.res=null;remember();if(n>1){homeF='todas';homeQ='';go('inicio')}else go('sobrevivente');render();if(!wiping)window.scrollTo(0,0);toast(n>1?n+' personagens gerados: estão no topo da lista.':'Gerado: '+fichas[0].nome+'.');return 'x'},
 intro(){replayIntro();return 'x'},
 v_modo(f,e){vtt.modo=e.dataset.m;vttUpd=Date.now();vttSalvar();render()},
 v_grade(){vtt.grade=!vtt.grade;vttUpd=Date.now();vttSalvar();render()},
 v_limpar(){if(Date.now()-vttLimpar>4000){vttLimpar=Date.now();render();setTimeout(render,4100);return}vttLimpar=0;vtt.tokens={};vtt.casas.forEach(c=>c.tags=[]);vttUpd=Date.now();vttSalvar();Object.keys(vttJ).forEach(pid=>{vttJ[pid]={toks:{},upd:Date.now()};vttSalvarJ(pid)});vttSel=null;render();toast('Tabuleiro limpo.')},
 v_tagrm(f,e){const c=vtt.casas[+e.dataset.i];c.tags=(c.tags||[]).filter(t=>t!==e.dataset.t);vttUpd=Date.now();vttSalvar();render()},
 async v_add(){if(papel==='jogador'&&vttTrancado()){toast('O mestre trancou o tabuleiro.');return}const fid=$('#vtf')&&$('#vtf').value;const x=fichas.find(f=>f.id===fid);if(!x)return;const foto=await thumb(x.foto);const id=rid();const cor=x.npc?'#ff3d8b':VCOR[Object.keys(vtt.tokens).length%VCOR.length];
  const t={nome:x.nome||'Sem nome',fid:x.id,foto,cor,tipo:x.npc?'npc':'pj',casa:x.npc?4:0,x:20+Math.random()*60,y:20+Math.random()*60};
  if(papel==='jogador'){const d=vttJ[uid]=vttJ[uid]||{toks:{}};d.toks=d.toks||{};d.toks[id]=t;d.upd=Date.now();vttSalvarJ(uid);vttSel=uid+'~'+id}else{vtt.tokens[id]=t;vttUpd=Date.now();vttSalvar();vttSel=id}
  render();toast((x.nome||'Ficha')+' está no tabuleiro.')},
 v_addn(){const base=($('#vtn')&&$('#vtn').value||'').trim()||TKI[vttIc][0];const q=+($('#vtq')&&$('#vtq').value||1);const big=!!($('#vtg')&&$('#vtg').checked);let last;
  for(let n=1;n<=q;n++){const id=rid()+n;last=id;vtt.tokens[id]={nome:q>1?base+' '+n:base,ic:vttIc,foto:'',cor:FACC[vttCor],tipo:vttCor==='aliado'?'pj':'npc',tam:big?'g':'',fer:0,casa:vttCor==='aliado'?0:4,x:Math.min(92,40+n*7),y:50}}
  vttUpd=Date.now();vttSalvar();vttSel=last;render();toast(q>1?q+' tokens no tabuleiro.':base+' está no tabuleiro.')},
 v_som(f,e){const k=e.dataset.k;if(k in somMesa.amb)delete somMesa.amb[k];else{somMesa.amb[k]=60;if(!prefs.som){prefs.som=true;savePrefs();applyPrefs()}}somSalvar();ambSync();somSel();render()},
 v_mudo(){tnbCalar();somMesa.amb={};somMesa.mus=null;somSalvar();ambSync();somSel();render()},
 v_mus(f,e){const k=e.dataset.k;const m=somMesa.mus;if(m&&m.k===k)somMesa.mus=null;else{tnbCalar();somMesa.mus={k,i:m&&m.i!=null?m.i:.55,ab:false};if(!prefs.som){prefs.som=true;savePrefs();applyPrefs()}}somSalvar();musSync();render()},
 v_musi(f,e){if(!somMesa.mus)return;somMesa.mus.i=+e.dataset.k;somSalvar();musSync();render()},
 v_musab(){if(!somMesa.mus)return;somMesa.mus.ab=!somMesa.mus.ab;somSalvar();musSync();render()},
 v_musx(){somMesa.mus=null;somSalvar();musSync();render()},
 v_cenSom(){prefs.somCena=prefs.somCena===false;savePrefs();if(prefs.somCena&&!prefs.som){prefs.som=true;applyPrefs()}cenaSom();render()},
 v_sfx(f,e){const k=e.dataset.k;tocarSfx(k);const id=rid();somMesa.sfx={k,id,t:Date.now()};somSfxVisto=id;somSalvar();e.classList.add('on');setTimeout(()=>e.classList.remove('on'),400)},
 v_ic(f,e){vttIc=e.dataset.k;document.querySelectorAll('.icb').forEach(b=>{const on=b.dataset.k===vttIc;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});const n=$('#vtn');if(n)n.placeholder='Nome (padrão: '+TKI[vttIc][0]+')'},
 v_cor(f,e){vttCor=e.dataset.k;document.querySelectorAll('.seg.cores button').forEach(b=>{const on=b.dataset.k===vttCor;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});document.querySelectorAll('.icb').forEach(b=>b.style.setProperty('--c',FACC[vttCor]))},
 v_fer(f,e){const t=todosToks().find(x=>x.id===vttSel);if(!t||!podeMover(t))return;const fer=Math.max(0,(t.fer||0)+(+e.dataset.d));const F=opDe(t);const p={fer};if(F&&fer>=F.barra&&!t.ko){p.ko=true;toast(t.nome+' caiu.')}setTok(t,p);render()},
 v_ko(){const t=todosToks().find(x=>x.id===vttSel);if(!t||!podeMover(t))return;setTok(t,{ko:!t.ko});render()},
 mp_sel(f,e){mapaSel=e.dataset.k;pinSel='';locEd='';render()},
 mp_aqui(){vtt.aqui=vtt.aqui===mapaSel?'':mapaSel;vttUpd=Date.now();vttSalvar();render();toast(vtt.aqui?'Bando marcado em '+CIDADES[mapaSel].n+'.':'Marcação removida.')},
 mp_som(){somMesa.amb=Object.assign({},CIDADES[mapaSel].som);if(!prefs.som){prefs.som=true;savePrefs();applyPrefs()}somSalvar();ambSync();somSel();render();toast('Tocando o clima de '+CIDADES[mapaSel].n+'.')},
 v_baia(){vtt.modo='mapa';vtt.fundoBaia=true;vttUpd=Date.now();vttSalvar();go('tabuleiro');render()},
 v_3d(){V3.on=!(V3.on&&V3.lib!==-1);if(V3.on&&V3.lib===-1)V3.lib=0;try{localStorage.setItem('tenebra.v3d',V3.on?'1':'0')}catch(e){}render()},
 v_jgo(f,e){const j=jorG();if(jorKeys(j).length<2){toast('Escolha cidades diferentes para a saída e a chegada.');return}const p=jorProg(j);j.p0=p>=1?0:p;j.t0=Date.now();j.run=true;j.fim=false;vttUpd=Date.now();vttSalvar();render();if(e&&!e.closest('.jhud'))setTimeout(()=>{const v=document.querySelector('section[data-tab=tabuleiro] #v3d,section[data-tab=tabuleiro] .jor2d');if(v){const r=v.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)v.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'})}},60)},
 v_jcfg(){const c=document.querySelector('section[data-tab=tabuleiro] .jorcfg');if(c)c.scrollIntoView({behavior:'smooth',block:'start'})},
 v_jpausa(){const j=jorG();j.p0=jorProg(j);j.run=false;vttUpd=Date.now();vttSalvar();render()},
 v_jreset(){const j=jorG();j.p0=0;j.run=false;j.fim=false;vttUpd=Date.now();vttSalvar();render()},
 v_jenc(){const j=jorG();const p=jorProg(j);j.p0=p;j.run=false;const t=jorTerrEm(j,p);vtt.cen=TERR[t][3];vtt.modo='arena';vttUpd=Date.now();vttSalvar();render();toast('Encontro! Arena montada no cenário '+CENS[vtt.cen][0]+'. Volte em “Jornada” para seguir viagem.')},
 v_jchega(){const j=jorG();const c=CIDADES[j.para];if(!c)return;anunciar({tit:c.n,sub:c.frase?'“'+c.frase+'”':c.papel,estilo:'chegada',som:c.som});toast('Chegada anunciada para todos.')},
 v_jsegw(f,e){const j=jorG();j.seg=jorSegs(j).map(s=>({t:s.t,w:+s.w||1}));const s=j.seg[+e.dataset.i];const tot=j.seg.reduce((a,x)=>a+x.w,0);s.w=Math.max(tot*.04,s.w+(+e.dataset.d)*tot*.06);vttUpd=Date.now();vttSalvar();render()},
 v_jsegrm(f,e){const j=jorG();j.seg=jorSegs(j).map(s=>({t:s.t,w:+s.w||1}));j.seg.splice(+e.dataset.i,1);vttUpd=Date.now();vttSalvar();render()},
 v_jsegadd(){const j=jorG();j.seg=jorSegs(j).map(s=>({t:s.t,w:+s.w||1}));const tot=j.seg.reduce((a,x)=>a+x.w,0);j.seg.splice(Math.max(0,j.seg.length-1),0,{t:'ruinas',w:tot/Math.max(3,j.seg.length)});vttUpd=Date.now();vttSalvar();render()},
 v_jauto(){const j=jorG();j.seg=null;vttUpd=Date.now();vttSalvar();render()},
 v_cen(f,e){if(!souMestreVtt())return;vtt.cen=e.dataset.k;vttUpd=Date.now();vttSalvar();render();if(V3.vert)setTimeout(()=>v3Enquadrar(),50)},
 v_cam(f,e){if(V3.cam)v3Camera(e.dataset.k)},
 v_cid3d(f,e){if(!souMestreVtt())return;const k=e.dataset.k;vtt.cid3d=vtt.cid3d===k?'':k;if(vtt.cid3d){vtt.fundoBaia=false;if(!V3.on){V3.on=true;try{localStorage.setItem('tenebra.v3d','1')}catch(e){}}}vttUpd=Date.now();vttSalvar();render()},
  v_crpainel(){cidPainel=!cidPainel;render()},
  v_crvis(f,e){if(!souMestreVtt())return;const k=e.dataset.k,i=+e.dataset.i;const r=cidRotulos(k)[i];cidRotSet(k,i,'v',!r.vis);render()},
  v_crtodos(f,e){if(!souMestreVtt())return;const k=vtt.cid3d;const v=e.dataset.v==='1';cidRotulos(k).forEach(r=>{vtt.cidRot=vtt.cidRot||{};const o=vtt.cidRot[k]=vtt.cidRot[k]||{};(o[r.i]=o[r.i]||{}).v=v});vttUpd=Date.now();vttSalvar();render()},
  v_crreset(f,e){if(!souMestreVtt())return;const k=vtt.cid3d;const o=(vtt.cidRot||{})[k]||{};Object.values(o).forEach(x=>{delete x.t});vttUpd=Date.now();vttSalvar();render()},
  v_trava(){if(!souMestreVtt())return;vtt.trava=!vttTrancado();if(vtt.trava){camUlt='';setTimeout(camEnviar,50)}vttUpd=Date.now();vttSalvar();render()},
  v_cine(){const k=vtt.cid3d;if(!CINE[k])return;const id=rid();cineVisto=id;vtt.cine={k,id,em:Date.now()};vttUpd=Date.now();vttSalvar();cineIniciar(k)},
  v_cidnomes(){prefs.cidNomes=prefs.cidNomes===false;savePrefs();if(V3.cidNomes)V3.cidNomes.visible=prefs.cidNomes!==false;render()},
  v_baiaf(){if(!vtt.fundoBaia)vtt.cid3d='';vtt.fundoBaia=!vtt.fundoBaia;vttUpd=Date.now();vttSalvar();render()},
 v_facsel(f,e){facSel=e.dataset.k;render()},
 v_facadd(){const F=facGet(facSel);if(!F)return;const q=+($('#vfq')&&$('#vfq').value||1);let last;for(let n=1;n<=q;n++){const id=rid()+n;last=id;vtt.tokens[id]={nome:q>1?F.n+' '+n:F.n,fac:facSel,ic:F.ic,foto:'',cor:F.cor,tipo:'npc',tam:F.pn==='Chefe'?'g':'',fer:0,casa:4,x:Math.min(92,40+n*7),y:50}}
  vttUpd=Date.now();vttSalvar();vttSel=last;render();toast(q>1?q+' '+F.n+' no tabuleiro.':F.n+' está no tabuleiro.')},
 v_facficha(){const F=facGet(facSel);if(!F)return;const x=blank();Object.assign(x,{nome:F.n,estirpe:F.est,npc:true,grupo:'Facções',ferMod:F.barra-6,notas:`${F.tipo} (${F.pn}). ${F.desc} Tática: ${F.tat} Saque: ${F.saque}`});
  ['f','e','r','l'].forEach(k=>x.disp[k].g=F.disp[k]);x.armas=[{nome:F.arma.nome,dist:F.arma.dist,sina:'',img:'',estr:0,errou:false}];syncFer(x);log(x,'Criada a partir da facção '+F.n);fichas.unshift(normalize(x));save(fichas[0]);render();toast(F.n+' salvo nas Fichas (grupo Facções). Dá para editar à vontade.')},
 v_atk(){const t=todosToks().find(x=>x.id===vttSel);const F=opDe(t);if(!F)return;const v=d6();const ok=v>=4;pushRoll(t.nome,'Ataque com '+F.arma.nome+': '+v+' → '+(ok?'SUCESSO':'FRACASSO'),ok,{d:[v],k:v,lb:'Ataque: '+F.arma.nome});sDice(1);if(ok)sResult(true);else sResult(false);render();toast(t.nome+(ok?' acertou: 2 Feridas no alvo.':' errou o ataque.'))},
 v_ini(){const T=todosToks().filter(t=>!t.ko);if(!T.length){toast('Ponha tokens no tabuleiro primeiro.');return}
  const o=T.map(t=>({tok:t.id,id:t.fid||'',nome:t.nome||'?',cor:t.cor||'#b54dff',ini:d6(),pj:t.tipo!=='npc'?1:0,tb:Math.random()})).sort((a,b)=>b.ini-a.ini||b.pj-a.pj||b.tb-a.tb).map(({tb,pj,...r})=>r);
  vtt.turno={ordem:o,atual:0,rodada:1,tab:true};vttUpd=Date.now();vttSalvar();pushRoll('Mesa','Iniciativa: '+o.map(x=>x.nome+' '+x.ini).join(', '),null);sDice(Math.min(o.length,6));render();toast('Vez de '+o[0].nome+'.')},
 v_prox(){const T=vtt.turno;if(!T||!T.ordem.length)return;const toks=todosToks();for(let k=0;k<T.ordem.length;k++){T.atual=(T.atual||0)+1;if(T.atual>=T.ordem.length){T.atual=0;T.rodada=(T.rodada||1)+1}const o=T.ordem[T.atual];const tk=o.tok&&toks.find(x=>x.id===o.tok);o.ko=!!(tk&&tk.ko);if(!o.ko)break}
  if(!T.tab&&combate){combate.atual=T.atual;combate.rodada=T.rodada;try{localStorage.setItem('tenebra.combate',JSON.stringify(combate))}catch(e){}}
  vttUpd=Date.now();vttSalvar();render();toast('Vez de '+T.ordem[T.atual].nome+(T.atual===0?' · rodada '+T.rodada:'')+'.')},
 v_fim(){const T=vtt.turno;if(T&&!T.tab&&combate){A.m_fim();return}let n=0;if(T)T.ordem.forEach(o=>{const x=o.id&&byId(o.id);if(x){let k=0;x.armas.forEach(a=>{if(a.errou){a.estr=Math.min(5,a.estr+1);a.errou=false;k++}});if(k){n+=k;log(x,'Fim do combate: '+k+' arma(s) levaram estrago');save(x)}}});
  vtt.turno=null;vttUpd=Date.now();vttSalvar();render();toast('Combate encerrado.'+(n?' '+n+' arma(s) que erraram levaram 1 estrago.':''))},
 v_nev(){const on=!nevOn();vtt.nev={on,c:nevStr()};if(!on)vttPincel='';else vttPincel='rev';vttUpd=Date.now();vttSalvar();render();if(on)toast('Neblina ligada: pinte para revelar o que o bando já viu.')},
 v_pincel(f,e){vttPincel=e.dataset.k;render()},
 v_nevall(f,e){vtt.nev={on:true,c:e.dataset.v.repeat(NC*NR)};vttUpd=Date.now();vttSalvar();render()},
 mp_rep(f,e){const k=e.dataset.k;repMk();mrep.v[k]=Math.max(-3,Math.min(3,(+mrep.v[k]||0)+(+e.dataset.d)));cidSalvar();render()},
 mp_ver(f,e){const F=e.dataset.f;if(F==='pin'){const p=mpins.find(y=>y.id===e.dataset.i);if(!p)return;p.p=!p.p;if(p.p)novAdd('Novo ponto no mapa: '+(p.n||pinT(p.ic)[1]),'');cidSalvar();render();toast(p.p?'Os jogadores veem este marcador.':'Marcador escondido dos jogadores.');return}
  if(F==='repf'){const x=repMk().find(y=>y.k===e.dataset.i);if(!x)return;x.p=!x.p;if(x.p)novAdd('Reputação com '+(x.n||'um grupo'),'');cidSalvar();render();toast(x.p?`Os jogadores veem a relação com ${x.n}.`:`Relação com ${x.n} escondida.`);return}const n=cidNt(mapaSel,true);let x,rot='';if(F==='it'||F==='tab'||F==='loc'){x=n[F].find(y=>y.id===e.dataset.i);rot=x&&(x.t||x.n)}else{x=n[F];const cf=CIDF.find(c=>c[0]===F);rot=cf?cf[1]:''}if(!x)return;x.p=!x.p;if(x.p)novAdd(CIDADES[mapaSel].n+': '+(rot||'nova informação'),mapaSel);cidSalvar();render();toast(x.p?'Agora os jogadores veem isso.':'Escondido dos jogadores.')},
 mp_tudo(f,e){const n=cidNt(mapaSel,true);const v=e.dataset.v==='1';CIDF.forEach(([k])=>n[k].p=v);n.it.forEach(x=>x.p=v);n.tab.forEach(x=>x.p=v);n.loc.forEach(x=>x.p=v);if(v)novAdd(CIDADES[mapaSel].n+': tudo o que se sabe da cidade',mapaSel);cidSalvar();render();toast(v?'Tudo desta cidade está visível.':'Tudo desta cidade foi escondido.')},
 mp_reptudo(f,e){const v=e.dataset.v==='1';repMk().forEach(x=>x.p=v);if(v)novAdd('Reputação do bando com todos os grupos','');cidSalvar();render();toast(v?'Todas as relações estão visíveis.':'Todas as relações foram escondidas.')},
 mp_rfed(){repEd=!repEd;repOrig=false;render()},
 mp_rfadd(){const L=repMk();const k='g'+Date.now().toString(36)+(cidSeq++);L.push({k,n:'',d:'',cor:'#b54dff',p:false});repEd=true;cidSalvar();render();setTimeout(()=>{const i=document.querySelector(`[data-rf="${k}.n"]`);if(i){i.focus();i.scrollIntoView({block:'center'})}},30)},
 mp_rfrm(f,e){mrep.f=repMk().filter(x=>x.k!==e.dataset.k);delete mrep.v[e.dataset.k];cidSalvar();render()},
 mp_rforig(){if(!repOrig){repOrig=true;render();return}repOrig=false;repEd=false;const keep={};REPF.forEach(([k])=>{if(mrep.v[k])keep[k]=mrep.v[k]});mrep.v=keep;delete mrep.f;mrep.p=false;cidSalvar();render();toast('Lista original restaurada.')},
 mp_rforig0(){repOrig=false;render()},
 mp_ladd(){const n=cidNt(mapaSel,true);const id='l'+Date.now().toString(36)+(cidSeq++);n.loc.push({id,n:'',tipo:'',d:'',nota:'',p:false});locEd=id;locRm='';cidSalvar();render();setTimeout(()=>{const i=document.querySelector(`[data-cl="${id}.n"]`);if(i){i.focus();i.scrollIntoView({block:'center'})}},40)},
 mp_led(f,e){const id=e.dataset.i||'';locEd=id&&id!==locEd?id:'';locRm='';render();if(locEd)setTimeout(()=>{const i=document.querySelector(`[data-cl="${locEd}.n"]`);if(i)i.focus()},40)},
 mp_lrm(f,e){const id=e.dataset.i;if(locRm!==id){locRm=id;render();return}const n=cidNt(mapaSel,true);n.loc=n.loc.filter(x=>x.id!==id);locEd='';locRm='';cidSalvar();render();toast('Lugar removido.')},
 mp_lrm0(){locRm='';render()},
 mp_pinmodo(){pinModo=pinModo?'':'novo';render();if(pinModo)toast('Toque no mapa onde quer o marcador.')},
 mp_pinmov(){pinModo='mover';render();toast('Toque no novo lugar do marcador.')},
 mp_pinx(){pinSel='';pinModo='';pinRm=false;render()},
 mp_pin(f,e){pinSel=e.dataset.i===pinSel?'':e.dataset.i;pinRm=false;render()},
 mp_pinic(f,e){const p=mpins.find(x=>x.id===pinSel);if(!p)return;p.ic=e.dataset.k;cidSalvar();render()},
 mp_pinrm(){if(!pinRm){pinRm=true;render();return}mpins=mpins.filter(x=>x.id!==pinSel);pinSel='';pinRm=false;cidSalvar();render();toast('Marcador removido.')},
 mp_pinrm0(){pinRm=false;render()},
 mp_novver(){const k=(novPend.find(x=>x.k)||{}).k;if(k)mapaSel=k;pinSel='';novPend=[];novMostrar();mapaNovo=false;novBadge();render();if(tab!=='mapa')go('mapa')},
 mp_novok(){novPend=[];novMostrar()},
 mp_escx(){escAberto=false;escRender()},
 mp_escd(f,e){rolarLivre(e.dataset.x);escRender()},
 mp_ed(){mapaEd=!mapaEd;mapaOrig=false;mapaPrev=false;render()},
 mp_prev(){mapaPrev=!mapaPrev;mapaEd=false;repEd=false;render()},
 mp_add(f,e){const l=e.dataset.l;if(l!=='it'&&l!=='tab')return;const n=cidNt(mapaSel,true);const id='n'+Date.now().toString(36)+(cidSeq++);n[l].push({id,t:'',d:'',p:false});cidSalvar();render();setTimeout(()=>{const i=document.querySelector(`[data-cf="${l}.${id}.t"]`);if(i)i.focus()},30)},
 mp_rm(f,e){const l=e.dataset.l;if(l!=='it'&&l!=='tab')return;const n=cidNt(mapaSel,true);n[l]=n[l].filter(x=>x.id!==e.dataset.i);cidSalvar();render()},
 mp_orig(){if(!mapaOrig){mapaOrig=true;render();return}mapaOrig=false;mapaEd=false;delete cidNotas[mapaSel];cidSalvar();render();toast('Texto original restaurado.')},
 mp_orig0(){mapaOrig=false;render()},
 mp_viajar(){const j=jorG();const de=vtt.aqui&&vtt.aqui!==mapaSel?vtt.aqui:(j.para&&j.para!==mapaSel?j.para:(mapaSel==='purgatorio'?'praga':'purgatorio'));Object.assign(j,{de,para:mapaSel,via:'',seg:null,p0:0,run:false,fim:false});vtt.modo='jornada';vttUpd=Date.now();vttSalvar();go('tabuleiro');toast('Jornada de '+cidN(de)+' até '+cidNt(mapaSel)+' pronta. Aperte “Começar caminhada”.')},
 mp_anuncia(){const c=CIDADES[mapaSel];const n=cidNt(mapaSel);anunciar({tit:c.n,sub:n.frase.v.trim()?'“'+n.frase.v+'”':n.papel.v,estilo:'chegada',som:c.som});toast('Chegada anunciada para todos.')},
 mo_ir(){if(!momRasc.tit.trim()){toast('Escreva um título para o momento.');const i=$('#momt');if(i)i.focus();return}anunciar(Object.assign({},momRasc))},
 mo_fim(){if(!momento)return;momento.ativo=false;momento.upd=Date.now();momSalvar();momentoRender();render();toast('Momento encerrado.')},
 mo_semimg(){momRasc.img='';render()},
 bk_baixar(){bkBaixar()},
 bk_ok(){if(bkPend){const b=bkPend;bkPend=null;bkRestaurar(b)}},
 bk_no(){bkPend=null;render()},
 k_abrir(){cartaoAbrir(S())},
 en_ir(){const i=$('#entem');const em=((i&&i.value)||entEmail).trim().toLowerCase();entEmail=em;if(!emailOk(em)){toast('Digite um e-mail válido.');if(i)i.focus();return}entregar(S(),em)},
 en_pid(f,e){entregarPara(S(),e.dataset.pid,'')},
 en_cancel(f,e){cancelarEnt(e.dataset.fid)},
 en_jn(f,e){jnEd=e.dataset.pid;render();setTimeout(()=>{const i=document.querySelector(`[data-jn="${jnEd}"]`);if(i){i.focus();i.select()}},30)},
 en_jnok(){const i=document.querySelector(`[data-jn="${jnEd}"]`);if(i){const v=i.value.trim().slice(0,40);if(v)mnomes[jnEd]=v;else delete mnomes[jnEd];mnomesSalvar();toast(v?'Agora '+v+' na sua mesa.':'Nome original de volta.')}jnEd='';render()},
 en_jnrm(f,e){delete mnomes[e.dataset.pid];mnomesSalvar();jnEd='';render();toast('Nome original de volta.')},
 en_pmove(f,e){entMover(e.dataset.fid,e.dataset.pid)},
 en_buscar(){const i=$('#meuem');const em=((i&&i.value)||'').trim().toLowerCase();if(!emailOk(em)){toast('Digite um e-mail válido.');return}meuEmail=em;try{localStorage.setItem('tenebra.email',em)}catch(_){}buscarEntregas(true)},
 v_monnovo(){monEd=monNovo();vttFacOpen=true;render();setTimeout(()=>{const i=document.querySelector('[data-mon=n]');if(i)i.focus()},50)},
 v_monedit(){const M=meusMon[facSel];if(!M)return;monEd=JSON.parse(JSON.stringify(M));monEd._k=facSel;render()},
 v_moncancel(){monEd=null;render()},
 v_monic(f,e){if(monEd){monEd.ic=e.dataset.k;render()}},
 v_monsalvar(){const m=monEd;if(!m)return;if(!String(m.n).trim()){toast('Dê um nome ao monstro.');const i=document.querySelector('[data-mon=n]');if(i)i.focus();return}const k=m._k||('m_'+rid());const x=JSON.parse(JSON.stringify(m));delete x._k;x.n=x.n.trim();x.custom=true;meusMon[k]=x;monSalvarTudo();facSel=k;monEd=null;toast('Monstro salvo no seu bestiário.');render()},
 v_mondel(f,e){const k=facSel;if(!meusMon[k])return;if(Date.now()-(window._dmon||0)>4000){window._dmon=Date.now();e.textContent='Toque de novo para excluir';return}window._dmon=0;delete meusMon[k];monSalvarTudo();facSel='verde';toast('Monstro excluído.');render()},
 ach_env(){achEnviar()},
 ach_semimg(){achRasc.img='';render()},
 ach_ver(f,e){achAbrir(e.dataset.k)},
 ach_del(f,e){if(Date.now()-(window._dach||0)>4000||window._dachk!==e.dataset.k){window._dach=Date.now();window._dachk=e.dataset.k;e.textContent='Toque de novo';return}window._dach=0;achApagar(e.dataset.k)},
 vei_novo(f,e){const k=e.dataset.k;if(!MAQT[k])return;veic=Object.assign(veicBase(),{tipo:k,diesel:MAQT[k][2]});veicSalvar();render();toast('O bando tem um veículo: '+MAQT[k][0]+'.')},
 vei_diesel(f,e){if(!veic)return;const i=+e.dataset.i;veic.diesel=veic.diesel===i+1?i:i+1;veicSalvar();render()},
 vei_tranco(f,e){if(!veic)return;const i=+e.dataset.i;veic.trancos[i]=!veic.trancos[i];veicSalvar();render()},
 vei_galao(){if(!veic)return;veic.diesel=(MAQT[veic.tipo]||MAQT.balanceado)[2];veicSalvar();render();toast('Tanque cheio.')},
 vei_turno(){if(!veic)return;if(veic.diesel)veic.diesel--;veicSalvar();render();toast('Tanque rompido: −1 Diesel.')},
 vei_conserta(){if(!veic)return;const j=veic.trancos.lastIndexOf(true);if(j<0)return;veic.trancos[j]=false;veicSalvar();render();toast('1 Tranco consertado. Lembre de gastar a Tralha Mecânica na ficha de quem consertou.')},
 vei_rm(f,e){if(Date.now()-(window._dvei||0)>4000){window._dvei=Date.now();e.textContent='Toque de novo para remover';return}window._dvei=0;veic=null;veicApagadoEm=Date.now();veicGuardar();if(db&&(papel==='mestre'||papel==='jogador'))wdoc('grupo/veiculo',()=>({apagado:true,upd:veicApagadoEm}),300);render()},
 v_rm(){const t=todosToks().find(x=>x.id===vttSel);if(!t||!podeMover(t))return;setTok(t,null);vttSel=null;render()},
 c_nova(){const i=$('#cnova');const n=(i&&i.value||'').trim();if(!n){toast('Dê um nome para a campanha.');return}campOf(n,true);prefs.camp=n;savePrefs();render();toast('Campanha criada: '+n)},
 c_add(f,e){const c=campAtual(true);const k=e.dataset.k;c[k].push(k==='pend'?{txt:'',ok:false}:k==='rumores'?{txt:'',ver:''}:{nome:'',desc:''});saveCamp(c);render();setTimeout(()=>{const el=document.querySelector(`[data-c^="${k}.${c[k].length-1}."]`);if(el)el.focus()},30)},
 c_rm(f,e){const c=campAtual(false);if(!c)return;c[e.dataset.k].splice(+e.dataset.i,1);saveCamp(c);render()},
 c_ok(f,e){const c=campAtual(false);if(!c)return;const it=c.pend[+e.dataset.i];it.ok=!it.ok;saveCamp(c);render()},
 c_mesa(){const n=prefs.camp;fichas.filter(x=>(x.grupo||'').trim()===n&&!x.mesa).forEach(x=>{x.mesa=true;save(x)});go('mesa');render();toast('Grupo na mesa.')},
 c_reladd(){const c=campAtual(true);c.relogios.push({id:rid(),nome:'',seg:6,on:0});saveCamp(c);render();setTimeout(()=>{const el=document.querySelector(`[data-c="relogios.${c.relogios.length-1}.nome"]`);if(el)el.focus()},30)},
 c_rel(f,e){const c=campAtual(false);if(!c)return;const r=c.relogios[+e.dataset.i];const was=r.on;r.on=clamp(r.on+(+e.dataset.d),0,r.seg);if(r.on>was){sDice(1);if(r.on>=r.seg){sResult(false);toast('Relógio completo: '+(r.nome||'aconteceu!'))}}saveCamp(c);render()},
 c_relrm(f,e){const c=campAtual(false);if(!c)return;c.relogios.splice(+e.dataset.i,1);saveCamp(c);render()},
 c_del(){const c=campAtual(false);if(!c){toast('Este grupo não tem caderno salvo.');return}if(Date.now()-campDel>4000){campDel=Date.now();render();setTimeout(render,4100);return}campDel=0;camps=camps.filter(x=>x!==c);persistCamps();removeDoc(c.id);prefs.camp='';savePrefs();render();toast('Caderno apagado.')},
 g_camp(f,e){const k=e.dataset.k,it=gres[k][+e.dataset.i];if(!it)return;const c=campAtual(true);
  if(k==='lugar')c.lugares.push({nome:it.tipo,desc:`${it.regiao}. Cheira a ${it.cheiro}; ouve-se ${it.som}. Perigo: ${it.perigo} Curioso: ${it.curioso} Fartura: ${FARTURA[it.fart][0]}.`});
  if(k==='rumor')c.rumores.push({txt:it.txt,ver:it.ver});
  if(k==='encontro')c.pend.push({txt:'Encontro: '+it.txt+' ('+it.at+')',ok:false});
  if(k==='ameaca')c.npcs.push({nome:it.nome,desc:`${it.tipo} (${it.pn}). ${it.desc} Tática: ${it.tat} Saque: ${it.saque}`});
  saveCamp(c);render();toast('Salvo na campanha '+c.nome+'.')},
 l_f(f,e){lojaF=e.dataset.k;return 'r'},
 l_buy(f,e){const c=findCat(e.dataset.n);if(!c)return 'x';const pr=preco(c);if(!podePagar(f,pr)){toast('Faltam Tralhas: '+recTxt(pr)+'.');return 'x'}snap();pagar(f,pr);const i=f.bolsos.findIndex(b=>!b.nome.trim());if(i>=0)f.bolsos[i]={nome:c.n,estr:0};else f.bolsos.push({nome:c.n,estr:0});log(f,'Comprou '+c.n+' por '+recTxt(pr));sDice(1);toast('Comprou '+c.n+'.')},
 l_sell(f,e){const i=+e.dataset.i;const b=f.bolsos[i];const c=findCat(b&&b.nome);if(!c)return 'x';snap();const n=valorVenda(c);const pool=[...(c.k==='treco'?c.rec:'MSO')].map(x=>({M:'m',S:'s',O:'o'})[x]||'m');for(let j=0;j<n;j++)f.tralhas[pool[j%pool.length]]++;f.bolsos[i]={nome:'',estr:0};log(f,'Vendeu '+c.n+' por '+n+' Tralha(s)');toast('Vendeu '+c.n+'.')},
 l_give(f){const alvo=byId($('#tralvo')&&$('#tralvo').value);if(!alvo)return 'x';const ii=$('#tritem').value;const q={};['m','s','o'].forEach(k=>q[k]=clamp(Math.floor(+$('#tr'+k).value||0),0,f.tralhas[k]));
  if(ii===''&&!q.m&&!q.s&&!q.o){toast('Escolha um item ou uma quantidade de Tralhas.');return 'x'}snap();const parts=[];
  if(ii!==''){const b=f.bolsos[+ii];if(b&&b.nome.trim()){const j=alvo.bolsos.findIndex(x=>!x.nome.trim());if(j>=0)alvo.bolsos[j]={...b};else alvo.bolsos.push({...b});parts.push(b.nome);f.bolsos[+ii]={nome:'',estr:0}}}
  ['m','s','o'].forEach(k=>{if(q[k]){f.tralhas[k]-=q[k];alvo.tralhas[k]+=q[k];parts.push(q[k]+' '+{m:'Mecânica',s:'Sintética',o:'Orgânica'}[k]+(q[k]>1?'s':''))}});
  log(f,'Passou para '+(alvo.nome||'outra ficha')+': '+parts.join(', '));log(alvo,'Recebeu de '+(f.nome||'outra ficha')+': '+parts.join(', '));save(alvo);toast('Entregue para '+(alvo.nome||'a outra ficha')+'.')},
 nv_open(){nv={step:1};return 'r'},nv_close(){nv=null;return 'r'},
 nv_up(f){if(f.nivel>=5)return 'x';snap();f.nivel++;log(f,'Subiu para o Nível '+f.nivel);sResult(true);nv.step=2},
 nv_tit(f){const t=$('#nvtit').value.trim(),d0=$('#nvdisp').value;if(t!==f.titulo||d0!==f.tituloDisp){f.titulo=t;f.tituloDisp=d0;log(f,'Novo Título: '+t+' ('+DN[d0]+')')}nv.step=3},
 nv_skip(f,e){nv.step=+e.dataset.s;return 'r'},
 nv_passo(f,e){A.passo(f,{dataset:{i:e.dataset.i}});nv.step=4},
 s_test(f,e){roll.k=e.dataset.k;doRoll(f,{k:e.dataset.k,tipo:e.dataset.t});return 'x'},
 dg_open(f,e){const t=e&&e.dataset&&e.dataset.t;dg={step:1,tipo:t&&DGT[t]?t:'sossegado',amb:'favoravel'};return 'r'},
 dg_tipo(f,e){dg.tipo=e.dataset.t;return 'r'},dg_amb(f,e){dg.amb=e.dataset.m;return 'r'},
 dg_next(){dg.step=2;return 'r'},dg_back(){dg.step=1;return 'r'},dg_close(){dg=null;return 'r'},
 dg_apply(f){const T=DGT[dg.tipo];if(dg.tipo==='curto'&&f.curtos>=2){toast('Só 2 Descansos Curtos por dia.');return 'x'}A.rest(f,{dataset:{t:dg.tipo,n:String(T[2]?T[2][dg.amb]:8)}});dg.step=3},
 dg_g(f,e){const dd=f.disp[e.dataset.k];if(f.pend>0&&dd.g<MAXG){dd.g++;f.pend--}},
 dg_auto(f){autoDistribuir(f)},
 di_add(f){const t=new Date();f.diario.unshift({data:t.toISOString().slice(0,10),titulo:'Sessão '+(f.diario.length+1),texto:'',xp:0})},
 di_xp(f,e){const s0=f.diario[+e.dataset.i];const n=+e.dataset.n;if(!s0)return 'x';s0.xp=(s0.xp||0)+n;f.xp+=n;log(f,'+'+n+' XP ('+(s0.titulo||'sessão')+')');toast('+'+n+' XP. Total: '+f.xp+' XP.')},
 fotofx(f,e){const fx=e.dataset.fx;if(!f.fotoOrig)f.fotoOrig=f.foto;const id=f.id;fotoFx(f.fotoOrig,fx).then(u=>{const x=byId(id);if(!x)return;x.foto=u;x.fotoFx=fx;save(x);render()}).catch(()=>toast('Não consegui aplicar o filtro.'));return 'x'},

 m_add(){const id=$('#madd')?.value;const x=byId(id);if(!x)return;x.mesa=true;save(x);render();toast((x.nome||'Ficha')+' está na mesa.')},
 m_addjog(){fichas.filter(x=>!x.npc&&!x.mesa).forEach(x=>{x.mesa=true;save(x)});render()},
 m_clear(){mesaFichas().forEach(x=>{x.mesa=false;save(x)});combate=null;saveCombate();render()},
 m_rm(f,e){const x=byId(e.dataset.id);if(!x)return;x.mesa=false;save(x);if(combate){combate.ordem=combate.ordem.filter(o=>o.id!==x.id);if(!combate.ordem.length)combate=null;else combate.atual%=combate.ordem.length;saveCombate()}render()},
 m_g(f,e){const x=byId(e.dataset.id);if(!x)return;const dd=x.disp[e.dataset.k];if(+e.dataset.d>0){if(dd.g<MAXG){dd.g++;if(x.pend>0)x.pend--}}else dd.g=Math.max(0,dd.g-1);save(x);render()},
 m_fad(f,e){const x=byId(e.dataset.id);if(!x)return;const dd=x.disp[e.dataset.k];dd.fad=!dd.fad;log(x,(dd.fad?'Fadiga em ':'Fadiga curada em ')+DN[e.dataset.k]+' (mesa)');save(x);render()},
 m_fer(f,e){const x=byId(e.dataset.id);if(!x)return;syncFer(x);if(+e.dataset.d>0)addFerida(x,1,'mesa');else curar(x);save(x);render()},
 m_int(f,e){const x=byId(e.dataset.id);if(!x)return;x.intox=clamp((x.intox||0)+(+e.dataset.d),0,5);save(x);render()},
 m_auto(f,e){const x=byId(e.dataset.id);if(!x)return;autoDistribuir(x);save(x);render()},
 m_ini(){const M=mesaFichas();if(!M.length)return;const o=M.map(x=>({id:x.id,ini:d(6),tb:Math.random()})).sort((a,b)=>b.ini-a.ini||b.tb-a.tb);combate={ordem:o.map(({id,ini})=>({id,ini})),atual:0,rodada:1};saveCombate();pushRoll('Mesa','Iniciativa: '+o.map(x=>(byId(x.id).nome||'?')+' '+x.ini).join(', '),null);sDice(M.length);render()},
 m_next(){if(!combate)return;combate.atual++;if(combate.atual>=combate.ordem.length){combate.atual=0;combate.rodada++;toast('Rodada '+combate.rodada)}saveCombate();render()},
 m_fim(){if(combate){combate.ordem.forEach(o=>{const x=byId(o.id);if(x){let n=0;x.armas.forEach(a=>{if(a.errou){a.estr=Math.min(5,a.estr+1);a.errou=false;n++}});if(n)log(x,'Fim do combate: '+n+' arma(s) levaram estrago');save(x)}})}combate=null;saveCombate();render();toast('Combate encerrado. Armas que erraram levaram 1 estrago.')},
 m_rest(f,e){const M=mesaFichas();if(!M.length){toast('Ponha fichas na mesa primeiro.');return}const t=e.dataset.t,n=+e.dataset.n;
  M.forEach(x=>{if(t==='curto'){if(x.curtos>=2)return;x.curtos++;x.desmaiado=false;ganhar(x,n,'Descanso Curto (mesa)')}
   if(t==='sossegado'){x.curtos=0;x.desmaiado=false;ganhar(x,n,'Descanso Sossegado (mesa)');if(x.titulo){const dd=x.disp[x.tituloDisp];if(dd&&dd.g<MAXG){dd.g++;log(x,'+1 Gota de '+DN[x.tituloDisp]+' pelo Título')}}}
   if(t==='folga'){DISP.forEach(([k])=>x.disp[k].fad=false);syncFer(x);if(traumas(x))tirarTrauma(x);else x.fer=x.fer.map(()=>0);x.curtos=0;x.desmaiado=false;ganhar(x,8,'Folga (mesa)')}
   save(x)});render();toast('Descanso aplicado à mesa. Distribua as gotas em cada cartão.')},
 m_rclear(){rolls=[];try{localStorage.removeItem('tenebra.rolls')}catch(e){}render()},
 g_vasc(){gres.vasc.unshift(gVasc());gres.vasc.length=Math.min(gres.vasc.length,4);sDice(1);render()},
 g_dar(){const v=gres.vasc[0];const x=byId(gopt.dar||fichas[0]?.id);if(!v||!x)return;['m','s','o'].forEach(k=>x.tralhas[k]+=v.tral[k]);[...v.trecos,...v.tes].forEach(n=>{const i=x.bolsos.findIndex(b=>!b.nome.trim());if(i>=0)x.bolsos[i]={nome:n,estr:0};else x.bolsos.push({nome:n,estr:0})});log(x,'Recebeu do saque: '+vascTxt(v));save(x);v.tral={m:0,s:0,o:0};v.trecos=[];v.tes=[];render();toast('Entregue para '+(x.nome||'a ficha')+'.')},
 g_ameaca(){gres.ameaca.unshift(gAmeaca());gres.ameaca.length=Math.min(gres.ameaca.length,4);render()},
 g_salvar(f,e){const a=gres.ameaca[+e.dataset.i];if(!a)return;const x=blank();Object.assign(x,{nome:a.nome,estirpe:a.est,npc:true,grupo:'Ameaças',ferMod:a.barra-6,notas:`${a.tipo} (${a.pn}). ${a.desc} Tática: ${a.tat} Saque: ${a.saque}`});
  ['f','e','r','l'].forEach(k=>x.disp[k].g=a.disp[k]);x.armas=[{nome:a.arma.nome,dist:a.arma.dist,sina:a.arma.sina,img:'',estr:0,errou:false}];if(e.dataset.mesa)x.mesa=true;syncFer(x);log(x,'Ameaça gerada: '+a.tipo);
  fichas.unshift(normalize(x));save(fichas[0]);gres.ameaca.splice(+e.dataset.i,1);render();toast(e.dataset.mesa?a.nome+' está na mesa.':'Ameaça salva nas Fichas (grupo Ameaças).')},
 g_rm(f,e){gres[e.dataset.k].splice(+e.dataset.i,1);render()},
 g_clr(f,e){gres[e.dataset.k].length=0;render()},
 g_clrall(){Object.values(gres).forEach(x=>x.length=0);render();toast('Resultados apagados.')},
 g_lugar(){gres.lugar.unshift(gLugar());gres.lugar.length=Math.min(gres.lugar.length,4);render()},
 g_rumor(){gres.rumor.unshift(gRumor());gres.rumor.length=Math.min(gres.rumor.length,4);render()},
 g_encontro(){gres.encontro.unshift(gEncontro());gres.encontro.length=Math.min(gres.encontro.length,4);render()},

 abrir(f,e){cur=e.dataset.id;undo=[];roll.res=null;remember();go('sobrevivente');render();return 'x'},
 hfil(f,e){homeF=e.dataset.f;render();return 'x'},
 importar(){$('#imp').click();return 'x'},
 hnpc(f,e){const x=fichas.find(y=>y.id===e.dataset.id);if(!x)return 'x';x.npc=!x.npc;save(x);render();return 'x'},
 hdup(f,e){if(!tnbPodeCriar())return 'x';const x=fichas.find(y=>y.id===e.dataset.id);if(!x)return 'x';const c=JSON.parse(JSON.stringify(x));delete c._dono;c.mesa=false;c.id=rid();c.criado=Date.now();c.nome=(x.nome||'Sobrevivente')+' (cópia)';c.log=[];fichas.unshift(normalize(c));save(fichas[0]);render();toast('Cópia criada: '+c.nome);return 'x'},
 hdel(f,e){const id=e.dataset.id;const x=fichas.find(y=>y.id===id);if(!x)return 'x';if(x._dono&&papel!=='mestre'){toast('Ficha de jogador: só o próprio jogador ou o mestre podem excluir.');return 'x'}
  if(hdelArm.id!==id||Date.now()-hdelArm.t>4000){hdelArm={id,t:Date.now()};render();setTimeout(()=>{if(hdelArm.id===id){hdelArm={id:null,t:0};render()}},4100);return 'x'}
  hdelArm={id:null,t:0};fichas=fichas.filter(y=>y!==x);if(cur===id)cur=fichas[0]?.id||null;if(x._dono)apagarJog(x);else removeDoc(id,fichaPath(x));persistLocal();render();toast('Ficha excluída: '+(x.nome||'sem nome')+(x._dono?' (também some para o jogador)':''));return 'x'},
 vercat(){$('#catalogo').scrollIntoView({behavior:'smooth'});return 'x'},
 semfoto(f){snap();f.foto='';f.fotoOrig='';f.fotoFx=''},
 novamaq(f,e){snap();const k=e.dataset.k;f.maquina={tipo:k,nome:'',piloto:f.nome||'',trip:'',desc:'',img:'',diesel:MAQT[k][2],trancos:Array(6).fill(false),dentro:true,estrangeiro:false,rompido:false,revisada:false,aces:{}};log(f,'Nova Máquina: '+MAQT[k][0])},
 semmaq(f,e){if(Date.now()-(window._dm||0)>4000){window._dm=Date.now();e.textContent='Toque de novo para remover';return 'x'}snap();f.maquina=null;log(f,'Máquina removida')},
 diesel(f,e){const m=f.maquina,i=+e.dataset.i;m.diesel=m.diesel===i+1?i:i+1},
 tranco(f,e){snap();const m=f.maquina,i=+e.dataset.i;m.trancos[i]=!m.trancos[i]},
 mtranco(f){snap();maqTranco(f,1,'')},
 mreparo(f){const m=f.maquina;const j=m.trancos.lastIndexOf(true);if(j<0){toast('Nenhum Tranco para reparar.');return 'x'}if(f.tralhas.m<1){toast('Precisa de 1 Tralha Mecânica (e um Kit de Ferramentas).');return 'x'}snap();f.tralhas.m--;m.trancos[j]=false;log(f,'Reparou 1 Tranco (−1 Tralha Mecânica)')},
 galao(f){snap();const m=f.maquina;m.diesel=MAQT[m.tipo][2];const j=f.bolsos.findIndex(b=>/^galão de diesel( estrangeiro)?$/i.test(b.nome.trim()));if(j>=0){if(/estrangeiro/i.test(f.bolsos[j].nome))m.estrangeiro=true;log(f,'Usou '+f.bolsos[j].nome);f.bolsos[j]={nome:'',estr:0}}m.rompido=false;log(f,'Tanque cheio');toast('Tanque cheio.'+(j>=0?' O galão saiu dos bolsos.':''))},
 turno(f){const m=f.maquina;if(!m.rompido){toast('Tanque inteiro: nada a perder no início do turno.');return 'x'}snap();if(m.diesel)m.diesel--;log(f,'Tanque rompido: −1 Diesel')},
 mteste(f){maqTeste(f,'Teste');return 'x'},
 macao(f,e){const m=f.maquina;const k=e.dataset.k;
  if(k==='acelerar'||k==='cantar'||k==='rodar'){const c={acelerar:1,cantar:2,rodar:1}[k];if(m.diesel<c){toast('Diesel insuficiente.');return 'x'}snap();m.diesel-=c;log(f,{acelerar:'Acelerou',cantar:'Cantou pneu',rodar:'Rodou 1 Casa a mais'}[k]+' (−'+c+' Diesel)');return}
  if(k==='atropelar'){maqTeste(f,'Atropelar',()=>'Atropelou: 3 Feridas no alvo.');return 'x'}
  if(k==='despirocar'){maqTeste(f,'Despirocar',()=>{maqTranco(f,1,'Despirocar');return '2 Trancos na Máquina inimiga; a sua levou 1.'});return 'x'}
  if(k==='ralar'){maqTeste(f,'Ralar',()=>'1 Tranco na Máquina inimiga.');return 'x'}
  if(k==='ajustar'){if(f.disp.r.g<1||f.tralhas.m<5){toast('Precisa de 1 Gota de Raciocínio e 5 Tralhas Mecânicas.');return 'x'}const j=m.trancos.lastIndexOf(true);if(j<0){toast('Nenhum Tranco para reparar.');return 'x'}snap();f.disp.r.g--;f.tralhas.m-=5;m.trancos[j]=false;log(f,'Ajustou as Engrenagens: −1 Tranco (−1 Raciocínio, −5 Tralhas Mecânicas)');return}
  if(k==='fora'){roll.vant=-1;toast('Desvantagem ligada. Ataque pela aba Equipamento ou pelo rolador.');return 'r'}
  if(k==='irpracima'){doRoll(f,{k:'f',tipo:'teste',label:'Ir pra Cima (Fôlego)'});return 'x'}
  if(k==='volante'){doRoll(f,{k:'f',tipo:'teste',label:'Pegar o Volante (Fôlego)'});return 'x'}
  if(k==='cairfora'){doRoll(f,{k:'e',tipo:'teste',label:'Cair Fora (Equilíbrio)'});if(roll.res&&!roll.res.ok){snap();addFerida(f,1,'saltou mal da Máquina');save(f);render()}return 'x'}},
 rm(f,e){snap();f[e.dataset.p].splice(+e.dataset.i,1)}
};

document.addEventListener('click',ev=>{
 const e=ev.target.closest('[data-a]');if(!e||e.tagName==='INPUT')return;
 const fn=A[e.dataset.a];if(!fn)return;
 if(['intro','criar','exemplo','gerar','abrir','hfil','importar','hnpc','hdup','hdel'].includes(e.dataset.a)||/^([mgcvk]|mp|mo|bk|en|ach|vei)_/.test(e.dataset.a)){fn(S(),e);return}
 const f=S();if(!f)return;
 const r=fn(f,e);if(r==='x')return;
 if(r!=='r')save(f);render();
});
document.addEventListener('input',ev=>{
 const e=ev.target;
 if(e.dataset&&e.dataset.mon){monSet(e.dataset.mon,e.value);return}
 if(e.dataset&&e.dataset.cr){if(souMestreVtt()){const [k,i]=e.dataset.cr.split('|');cidRotSet(k,+i,'t',e.value.slice(0,40));try{cid3dRotulosMontar()}catch(x){}}return}
 if(e.dataset&&e.dataset.cf){if(souMestreVtt())cidSet(e.dataset.cf,e.value);return}
 if(e.dataset&&e.dataset.cl){if(souMestreVtt())locSet(e.dataset.cl,e.value);return}
 if(e.dataset&&e.dataset.pf){if(souMestreVtt())pinSet(e.dataset.pf,e.value);return}
 if(e.dataset&&e.dataset.esn){if(souMestreVtt()){msess=String(e.value).slice(0,8000);cidSalvar()}return}
 if(e.dataset&&e.dataset.rf){if(souMestreVtt()){const [k,c]=e.dataset.rf.split('.');const x=repMk().find(y=>y.k===k);if(x&&['n','d','cor'].includes(c)){x[c]=String(e.value).slice(0,c==='d'?200:60);if(c==='cor'){const r=e.closest('.reped');if(r)r.style.setProperty('--fc',x.cor)}cidSalvar()}}return}
 if(e.dataset&&e.dataset.ve){if(veic){veic[e.dataset.ve]=e.value.slice(0,4000);veicSalvar()}return}
 if(e.id==='acht'){achRasc.tit=e.value;return}
 if(e.id==='achx'){achRasc.txt=e.value;return}
 if(e.id==='hq'){homeQ=e.value;$('#hgrid').innerHTML=cardsHTML();return}
 if(e.id==='apelido'){apelido=e.value;try{localStorage.setItem('tenebra.apelido',apelido)}catch(_){}if(papel==='jogador')wdoc('jog/'+uid,()=>({upd:Date.now(),apelido}),900);return}
 if(e.dataset&&e.dataset.vc!==undefined){vtt.cena=e.value;vttUpd=Date.now();vttSalvar();return}
 if(e.dataset&&e.dataset.snd){const k=e.dataset.snd;if(somMesa.amb[k]!=null){somMesa.amb[k]=+e.value;somSalvar();if(AMB.layers[k])layerOn(k,+e.value)}return}
 if(e.id==='vol2'){prefs.vol=+e.value;savePrefs();ambVol();const v=$('#vol');if(v)v.value=prefs.vol;return}
 if(e.id==='vtn'){return}
 if(e.id==='momt'){momRasc.tit=e.value;return}
 if(e.id==='entem'){entEmail=e.value;return}
 if(e.id==='meuem'){return}
 if(e.id==='moms'){momRasc.sub=e.value;return}
 if(e.id==='tq'){tools.q=e.value;const el=$('#tregras');if(el){const T=document.createElement('div');T.innerHTML=toolsHTML();const n=T.querySelector('#tregras');if(n)el.innerHTML=n.innerHTML}return}
 if(e.id==='lq'){lojaQ=e.value;const f=S();if(f){const T=document.createElement('div');T.innerHTML=lojaHTML(f);const n=T.querySelector('#lojav');if(n)$('#lojav').innerHTML=n.innerHTML}return}
 if(e.dataset&&e.dataset.c){const c=campAtual(true);setPath(c,e.dataset.c,e.value);saveCamp(c);return}
 if(e.id==='catq'){catQ=e.value;const f=S();if(f)$('#catlistv').innerHTML=catHTML(f);return}const k=e.dataset&&e.dataset.k;const f=S();if(!k||!f)return;
 if(k==='segredo'&&f._dono){mseg[f.id]=e.value;saveSegs();return}
 setPath(f,k,e.value);save(f);
 if(k.startsWith('contatos.')){const c=e.closest('.contato');if(c)c.classList.toggle('vazio',!f.contatos[+k.split('.')[1]].nome.trim());const t=$('#ncont');if(t)t.textContent=f.contatos.filter(c=>c.nome.trim()).length+' na agenda'}
 if(k==='nome'){const fa=$('#fatual');if(fa)fa.textContent=(f.nome||'Sobrevivente sem nome')+(f.npc?' · NPC':'');}if(k==='nome'){const o=$('#pick').querySelector(`option[value="${CSS.escape(f.id)}"]`);if(o)o.textContent=f.nome||'Sobrevivente sem nome'}
});
document.addEventListener('toggle',ev=>{if(ev.target.classList&&ev.target.classList.contains('genmore'))gen.open=ev.target.open;if(ev.target.classList&&ev.target.classList.contains('estnovo'))estOpen=ev.target.open;if(ev.target.classList&&ev.target.classList.contains('biocat'))bioCat=ev.target.open},true);
document.addEventListener('change',ev=>{
 const e=ev.target;const f=S();
 if(e.id==='tpos'||e.id==='tneg'){trSel[e.id.slice(1)]={i:+e.value,sub:[]};render();return}
 if(e.dataset&&e.dataset.mon){if(monSet(e.dataset.mon,e.value))render();return}
 if(e.dataset&&e.dataset.ve)return;
 if(e.dataset&&e.dataset.vf){if(veic){veic[e.dataset.vf]=e.checked;veicSalvar();render()}return}
 if(e.classList&&e.classList.contains('rsecin')){rSec=e.checked;try{localStorage.setItem('tenebra.rsec',rSec?'1':'0')}catch(_){}render();toolsRender();toast(rSec?'Rolagem secreta: as próximas rolagens ficam só com você.':'Rolagens voltam a aparecer para a mesa.');return}
 if(e.id==='achp'){achRasc.para=e.value;return}
 if(e.id==='acht'||e.id==='achx')return;
 if(e.id==='achimg'){const file=e.files[0];if(!file)return;fundoResize(file).then(u=>{if(u.length>240000){toast('Imagem grande demais.');return}achRasc.img=u;render()}).catch(()=>toast('Não consegui ler essa imagem.'));e.value='';return}
 if(e.id==='veimg'){const file=e.files[0];if(!file||!veic)return;imgResize(file,720).then(u=>{veic.img=u;veicSalvar();render()}).catch(()=>toast('Não consegui ler essa imagem.'));e.value='';return}
 if(e.id==='hgrupo'){homeG=e.value;render();return}
 if(e.id==='glcid'){gLugCid=e.value;try{localStorage.setItem('tenebra.glcid',gLugCid)}catch(_){}render();return}
 if(e.id==='mome'){momRasc.estilo=e.value;return}
 if(e.id==='momsom'){momRasc.som=e.value;return}
 if(e.id==='momimg'){const file=e.files[0];if(!file)return;fundoResize(file).then(u=>{momRasc.img=u.length<200000?u:'';if(!momRasc.img)toast('Imagem grande demais.');render()}).catch(()=>toast('Não consegui ler essa imagem.'));return}
 if(e.id==='bkin'){const file=e.files[0];if(!file)return;file.text().then(t=>{const b=JSON.parse(t);if(!b||b.app!=='tenebra-backup')throw 0;bkPend=b;render()}).catch(()=>toast('Esse arquivo não é uma cópia de segurança do Tenebra.'));e.value='';return}
 if(e.id==='fnpc'){const f=S();if(f){f.npc=e.checked;save(f);render();toast(f.npc?'Marcada como NPC.':'Agora é personagem de jogador.')}return}
 if(e.id==='seguir'){prefs.seguir=e.checked;savePrefs();ambSync();somSel();render();return}
 if(e.dataset&&e.dataset.snd)return;
 if(e.dataset&&e.dataset.jor!==undefined){const j=jorG();const k=e.dataset.jor,v=e.value;if(k==='dias')j.dias=+v;else if(k==='dur'){const p=jorProg(j);j.dur=+v;if(j.run){j.p0=p;j.t0=Date.now()}}else{const ant=j[k];j[k]=v;if(jorKeys(j).length<2&&k!=='via'){j[k]=ant;toast('A saída e a chegada precisam ser cidades diferentes.');render();return}j.seg=null;j.p0=0;j.run=false;j.fim=false}vttUpd=Date.now();vttSalvar();render();return}
 if(e.dataset&&e.dataset.jseg!==undefined){const j=jorG();j.seg=jorSegs(j).map(s=>({t:s.t,w:+s.w||1}));j.seg[+e.dataset.jseg].t=e.value;vttUpd=Date.now();vttSalvar();render();return}
 if(e.dataset&&e.dataset.vtag!==undefined){if(e.value){const c=vtt.casas[+e.dataset.vtag];c.tags=[...(c.tags||[]),e.value];vttUpd=Date.now();vttSalvar();render()}return}
 if(e.id==='vfundo'){const file=e.files[0];if(!file)return;fundoResize(file).then(u=>{vttFundo=u;vttSalvarFundo();if(vtt.fundoBaia){vtt.fundoBaia=false;vttUpd=Date.now();vttSalvar()}render();toast('Mapa enviado.')}).catch(()=>toast('Não consegui ler essa imagem.'));return}
 if(['vtf','vtn'].includes(e.id))return;
 if(e.dataset&&e.dataset.cs){prefs.camp=e.value;savePrefs();render();return}
 if(e.dataset&&e.dataset.cr!==undefined&&e.dataset.cr!==''){const c=campAtual(false);if(c){const r=c.relogios[+e.dataset.cr];r.seg=+e.value;r.on=Math.min(r.on,r.seg);saveCamp(c);render()}return}
 if(e.id==='margem'){prefs.margem=+e.value;savePrefs();render();return}
 if(e.dataset&&e.dataset.a==='c_ok'){A.c_ok(null,e);return}
 if(['vtf','vtn','vtq','vtg','vol2','vfq','entem','meuem','momt','moms','mome','momsom','tritem','tralvo','trm','trs','tro','nvdisp','nvtit','cnova','lq','tq'].includes(e.id))return;
 if(e.id==='tema'){prefs.tema=e.value;savePrefs();applyPrefs();return}
 if(e.id==='mestre'){prefs.mestre=e.checked;savePrefs();applyPrefs();render();return}
 if(e.dataset&&e.dataset.gs){gopt[e.dataset.gs]=e.value;return}
 if(e.dataset&&e.dataset.g){gen[e.dataset.g]=e.type==='checkbox'?e.checked:e.value;if(e.dataset.g==='qtd'){const b=$('.gerar');if(b)b.textContent='Gerar '+(+e.value>1?e.value+' personagens':'personagem')}return}
 if(f&&e.dataset&&e.dataset.a==='ace'){snap();const n=e.dataset.n;const a=f.maquina.aces[n]||{on:false,estr:0};a.on=e.checked;f.maquina.aces[n]=a;save(f);render();return}
 if(f&&e.dataset&&e.dataset.a==='mflag'){snap();f.maquina[e.dataset.k]=e.checked;save(f);render();return}
 if(f&&e.dataset&&(e.dataset.a==='foto'||e.dataset.a==='carimg')){const file=e.files[0];if(!file)return;imgResize(file,e.dataset.a==='foto'?520:640).then(u=>{snap();if(e.dataset.a==='foto'){f.foto=u;f.fotoOrig=u;f.fotoFx=''}else f.maquina.img=u;save(f);render()}).catch(()=>toast('Não consegui ler essa imagem.'));return}
 if(e.dataset&&e.dataset.a==='img'&&f){const file=e.files[0];if(!file)return;imgResize(file).then(u=>{snap();f.armas[+e.dataset.i].img=u;save(f);render()}).catch(()=>toast('Não consegui ler essa imagem.'));return}
 if(!e.dataset||!e.dataset.k||!f)return;
 if(e.dataset.k.startsWith('bios.')&&e.dataset.k.endsWith('.nome')){const i=+e.dataset.k.split('.')[1];const m=BIOS.find(b=>b[0].toLowerCase()===e.value.trim().toLowerCase());if(m&&!f.bios[i].desc){f.bios[i].desc=m[1]}}
 if(e.dataset.k==='estirpe'&&e.value==='robota')toast('Robota: pegue o traço positivo pelo botão para ajustar a Proteção se for Peito de Aço.');
 if(e.dataset.r){save(f);laterRender()}
});
document.addEventListener('keydown',ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key==='z'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ev.preventDefault();doUndo()}});

function imgResize(file,max=360){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.78))};im.src=r.result};r.readAsDataURL(file)})}
function doUndo(){const f=S();if(!undo.length||!f)return;const prev=normalize(JSON.parse(undo.pop()));if(prev.id!==f.id){undo=[];return}fichas[fichas.indexOf(f)]=prev;save(prev);render();toast('Desfeito.')}
function novo(f){if(!tnbPodeCriar())return;fichas.unshift(normalize(f));cur=f.id;undo=[];roll.res=null;save(fichas[0]);remember();go('sobrevivente');render();if(!wiping)window.scrollTo(0,0)}

let tab='inicio';const TABS=['inicio','mesa','campanha','tabuleiro','mapa','gangue','geradores','sessao','sobrevivente','equipamento','habilidades','maquina'];const HOMETABS=['inicio','mesa','campanha','tabuleiro','mapa','gangue','geradores'];
/* re-render após mudar um campo sem engolir o toque seguinte nem o foco */
let ptrDown=false,pendR=false;
function flushRender(){if(!pendR)return;pendR=false;const a=document.activeElement;const k=a&&a.dataset&&a.dataset.k;let st=null;try{st=a.selectionStart}catch(_){}render();if(k){const n=document.querySelector('[data-k="'+k+'"]');if(n){n.focus({preventScroll:true});try{if(st!=null)n.setSelectionRange(st,st)}catch(_){}}}}
function laterRender(){pendR=true;if(!ptrDown)setTimeout(flushRender,0)}
document.addEventListener('pointerdown',()=>{ptrDown=true},true);
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{ptrDown=false;if(pendR)setTimeout(flushRender,0)},true));
/* ================== TRANSIÇÃO ENTRE ABAS ================== */
const TABN={inicio:'Fichas',mesa:'Mesa do Mestre',campanha:'Campanhas',tabuleiro:'Tabuleiro',mapa:'Mapa',sessao:'Sessão',geradores:'Geradores',sobrevivente:'Sobrevivente',equipamento:'Equipamento',habilidades:'Habilidades',maquina:'Máquina'};
let wiping=false;
function targetTab(){const h=location.hash.slice(1);let t=TABS.includes(h)?h:'inicio';if(!HOMETABS.includes(t)&&!S())t='inicio';return t}
function go(t){if(location.hash.slice(1)===t)return;location.hash=t;startWipe()}
function startWipe(){
 const t=targetTab();if(wiping||t===tab)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduce||$('#intro')||!Element.prototype.animate){setTab();window.scrollTo(0,0);return}
 wiping=true;sWhoosh();const dir=TABS.indexOf(t)>=TABS.indexOf(tab)?1:-1;
 const w=$('#wipe');w.querySelector('.wlabel').textContent=TABN[t];w.classList.add('on');
 const E='cubic-bezier(.45,0,.35,1)',D=600;
 const mv=(el,delay,W)=>{const L=-W-12,Rr=112;const [a0,a1]=dir>0?[L,Rr]:[Rr,L];return el.animate([{transform:`translateX(${a0}vw) skewX(-18deg)`},{transform:`translateX(${a1}vw) skewX(-18deg)`}],{duration:D,delay,easing:E,fill:'both'})};
 const a=[mv(w.querySelector('.w1'),0,150),mv(w.querySelector('.w2'),45,230),mv(w.querySelector('.w3'),110,24)];
 w.querySelector('.wlabel').animate([{opacity:0,transform:'translate(-50%,-50%) rotate(-5deg) scale(1.6)'},{opacity:1,offset:.25,transform:'translate(-50%,-50%) rotate(-5deg) scale(1)'},{opacity:1,offset:.7,transform:'translate(-48%,-50%) rotate(-5deg) scale(1)'},{opacity:0,transform:'translate(-42%,-50%) rotate(-5deg) scale(.96)'}],{duration:290,delay:195,easing:'ease-out',fill:'both'});
 setTimeout(()=>{wiping=false;setTab();window.scrollTo(0,0);enterAnim(dir)},45+D/2);
 Promise.all(a.map(x=>x.finished)).then(()=>{w.classList.remove('on');a.forEach(x=>x.cancel())}).catch(()=>{});
}
function enterAnim(dir){
 const secs=[...document.querySelectorAll('#app>section')].filter(x=>x.offsetParent&&x.getBoundingClientRect().top<innerHeight).slice(0,4);
 secs.forEach((el,i)=>el.animate([{opacity:0,transform:`translateX(${dir*46}px) skewX(${-dir*5}deg)`,clipPath:'inset(0 0 0 0)',filter:'drop-shadow(-6px 0 0 #ff3d8b) drop-shadow(6px 0 0 #3dff7a)'},{opacity:1,offset:.55,filter:'drop-shadow(-2px 0 0 #ff3d8b) drop-shadow(2px 0 0 #3dff7a)'},{opacity:1,transform:'none',filter:'none'}],{duration:420,delay:i*70,easing:'cubic-bezier(.2,.9,.3,1)'}));
}
function setTab(){if(wiping)return;tab=targetTab();document.body.dataset.tab=tab;if(tab==='mapa'&&mapaNovo){mapaNovo=false;setTimeout(novBadge,0)}if(tab==='tabuleiro'&&V3.on&&!V3.lib)v3Carregar();if(tab==='tabuleiro'&&V3.R)setTimeout(()=>{try{v3Montar();v3Tamanho()}catch(e){}},30);requestAnimationFrame(()=>document.querySelectorAll('.bioefx').forEach(fitTA));document.querySelectorAll('nav.tabs button').forEach(b=>{b.classList.toggle('on',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')})}
document.querySelectorAll('nav.tabs button').forEach(b=>b.addEventListener('click',()=>go(b.dataset.tab)));
window.addEventListener('hashchange',()=>{if(!wiping)startWipe();setTab()});setTab();
$('#pick').addEventListener('change',e=>{cur=e.target.value;estOpen=null;undo=[];roll.res=null;remember();render()});
$('#novo').addEventListener('click',()=>novo(blank()));
$('#dup').addEventListener('click',()=>{const f=S();if(!f)return;const c=JSON.parse(JSON.stringify(f));delete c._dono;c.mesa=false;c.id=rid();c.nome=(f.nome||'Sobrevivente')+' (cópia)';c.log=[];novo(c)});
$('#undo').addEventListener('click',doUndo);
$('#kcard').addEventListener('click',()=>cartaoAbrir(S()));
$('#prtdl').addEventListener('click',async()=>{const f=S();if(!f)return;const data=printHTML(f);const filename=(f.nome||'sobrevivente').normalize('NFD').replace(/[^\w-]+/g,'-').replace(/^-|-$/g,'').toLowerCase()+'-imprimir.html';
 try{const dl=await window.claude?.use?.('downloads');if(dl){await dl.save({filename,data});toast('Arquivo baixado: abra e imprima (ou salve como PDF).');return}}catch(err){}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/html'}));a.download=filename;a.click();toast('Arquivo baixado: abra e imprima.')}catch(err){toast('Não consegui baixar o arquivo.')}});
$('#som').addEventListener('click',()=>{prefs.som=!prefs.som;savePrefs();applyPrefs();if(prefs.som){sDice(2)}ambSync();render()});
$('#amb').addEventListener('change',e=>{const v=e.target.value;if(v==='*')return;if(v&&!prefs.som){prefs.som=true;applyPrefs()}
 if(ouvinte()){if(v==='@')prefs.seguir=true;else{prefs.seguir=false;prefs.amb=v}savePrefs()}else{somMesa.amb=v?{[v]:70}:{};somSalvar()}
 ambSync();somSel();render()});
$('#vol').addEventListener('input',e=>{prefs.vol=+e.target.value;savePrefs();ambVol();const v2=$('#vol2');if(v2)v2.value=prefs.vol});
document.addEventListener('pointerdown',()=>{const w=Object.keys(somAlvo());if(w.length&&(!SND.ctx||SND.ctx.state!=='running'||w.some(k=>!AMB.layers[k])))ambSync()},{capture:true});
setTimeout(somSel,0);{const b=document.createElement('button');b.id='sompill';b.hidden=true;b.textContent='Toque para ouvir o som da mesa';b.addEventListener('click',()=>{ambSync();setTimeout(somPill,300)});document.body.append(b)}
applyPrefs();
let delArm=0;
$('#del').addEventListener('click',e=>{const f=S();if(!f)return;if(f._dono&&papel!=='mestre'){toast('Ficha de jogador: só o próprio jogador ou o mestre podem excluir.');return}
 if(Date.now()-delArm>4000){delArm=Date.now();e.target.textContent='Toque de novo para excluir';setTimeout(()=>e.target.textContent='Excluir esta ficha',4000);return}
 delArm=0;e.target.textContent='Excluir esta ficha';const pth=fichaPath(f);fichas=fichas.filter(x=>x!==f);cur=fichas[0]?.id||null;undo=[];if(f._dono)apagarJog(f);else removeDoc(f.id,pth);persistLocal();render();toast('Ficha excluída.')});
const fname=f=>(f.nome||'sobrevivente').normalize('NFD').replace(/[^\w-]+/g,'-').replace(/^-|-$/g,'').toLowerCase()+'-tenebra.json';
$('#exp').addEventListener('click',async()=>{const f=S();if(!f)return;const data=JSON.stringify(limpa(f),null,1);
 try{const dl=await window.claude?.use?.('downloads');if(dl){await dl.save({filename:fname(f),data});toast('Arquivo enviado para download.');return}}catch(err){}
 try{await navigator.clipboard.writeText(data);toast('Download indisponível aqui: ficha copiada como texto.')}catch(err){toast('Não foi possível baixar nem copiar.')}});
$('#codigo').addEventListener('click',async()=>{const f=S();if(!f)return;try{await navigator.clipboard.writeText(codigoFicha(f));toast('Código copiado (sem retrato). Mande para o mestre colar em "Receber ficha por código".')}catch(err){toast('A cópia foi bloqueada pelo navegador.')}});
document.addEventListener('click',e=>{if(e.target&&e.target.id==='rcvgo'){const t=$('#rcv');if(t&&t.value.trim()){importar(t.value);t.value=''}}});
$('#cpy').addEventListener('click',async()=>{const f=S();if(!f)return;try{await navigator.clipboard.writeText(JSON.stringify(f));toast('Ficha copiada. Cole em "Importar texto" em outro lugar.')}catch(err){toast('A cópia foi bloqueada pelo navegador.')}});
function importar(txt){try{const o=JSON.parse(String(txt).trim().replace(/^TNB1:/,''));if(!o||typeof o!=='object'||!o.disp)throw 0;delete o._dono;const i=o.id?fichas.findIndex(f=>f.id===o.id&&!f._dono):-1;
 if(i>=0){const old=fichas[i];if(!o.foto&&old.foto){o.foto=old.foto;o.fotoOrig=old.fotoOrig}fichas[i]=normalize(o);save(fichas[i]);render();toast('Ficha atualizada: '+(o.nome||'sem nome'));return}
 if(!o.id||fichas.some(f=>f.id===o.id))o.id=rid();novo(o);toast('Ficha importada: '+(o.nome||'sem nome'))}catch(err){toast('Esse texto não parece uma ficha de Tenebra.')}}
$('#imp').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;file.text().then(importar);e.target.value=''});
$('#pasteGo').addEventListener('click',()=>{importar($('#paste').value);$('#paste').value=''});

/* ================== SALVAMENTO ================== */
let db=null,uid=null,mode='local';
const LKEY=()=>'tenebra.fichas.v1.'+(uid||'anon');
function readLocal(key){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch(e){return []}}
function persistLocal(){try{localStorage.setItem(LKEY(),JSON.stringify(fichas.filter(f=>!f._dono)))}catch(e){}remember()}
function remember(){try{localStorage.setItem('tenebra.atual',cur||'')}catch(e){}}
function status(t){$('#status').textContent=t}
const timers={},chain={};
function save(f){f.upd=Date.now();persistLocal();if(!canDb()){status(papel==='visitante'?'Só visualização: salvo neste aparelho':'Salvo neste navegador');return}
 status('Salvando…');const path=fichaPath(f);clearTimeout(timers[f.id]);
 timers[f.id]=tnbAdiar(path,()=>limpa(f),()=>{const data=limpa(f);
  chain[f.id]=(chain[f.id]||Promise.resolve()).then(()=>db.doc(path).set(data)).then(()=>status(papel==='jogador'?'Salvo na mesa do mestre':'Salvo na campanha')).catch(()=>status('Não consegui salvar agora'))},700)}
function apagarJog(x){if(!canDb()||papel!=='mestre')return;const path=fichaPath(x);clearTimeout(timers[x.id]);(chain[x.id]||Promise.resolve()).then(()=>db.doc(path).set({apagada:true,id:x.id,upd:Date.now()})).catch(()=>toast('Não consegui excluir na conta do jogador.'))}
function removeDoc(id,path){if(canDb())(chain[id]||Promise.resolve()).then(()=>db.doc(path||('data/users/'+uid+'/'+id)).delete()).catch(()=>{})}
/* ================== MESA ONLINE ================== */
let papel='local',uref=null,apelido='';try{apelido=localStorage.getItem('tenebra.apelido')||''}catch(e){}
let jogDocs={},jsubs={},nomes={},mseg={},pubCamps=[],rolRemote={};
const canDb=()=>!!(db&&uid&&papel!=='visitante'&&papel!=='local');
const fichaPath=f=>f._dono?'jog/'+f._dono+'/fichas/'+f.id:papel==='jogador'?'jog/'+uid+'/fichas/'+f.id:'data/users/'+uid+'/'+f.id;
function limpa(f){const d=JSON.parse(JSON.stringify(f));delete d._dono;return d}
const wq={};function wdoc(path,fn,ms=600){if(!db)return;const q=wq[path]=wq[path]||{p:Promise.resolve(),t:0};clearTimeout(q.t);q.t=tnbAdiar(path,fn,()=>{const data=fn();q.p=q.p.then(()=>db.doc(path).set(data)).catch(()=>{})},ms)}
let arT;function agendarRender(){clearTimeout(arT);arT=setTimeout(()=>{if(vttDrag||drag||V3.drag||V3.pint){agendarRender();return}const a=document.activeElement;if(a&&a.closest&&a.closest('#app')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))laterRender();else render()},150)}
let mnomes={},jnEd='';try{mnomes=JSON.parse(localStorage.getItem('tenebra.mnomes')||'{}')||{}}catch(e){mnomes={}}
const jnome=pid=>(papel!=='jogador'&&mnomes[pid])||(jogDocs[pid]&&jogDocs[pid].apelido)||nomes[pid]||tnbNome(pid)||'Jogador';
function mnomesSalvar(){try{localStorage.setItem('tenebra.mnomes',JSON.stringify(mnomes))}catch(e){}if(papel==='mestre')wdoc('data/users/'+uid+'/x_nomes',()=>({kind:'nomes',m:mnomes}),500)}
async function resolverNomes(){const ids=Object.keys(jogDocs);if(!uref||!ids.length)return;try{const ps=await uref.profiles(ids);ids.forEach(i=>nomes[i]=(ps[i]&&ps[i].name)||'');agendarRender()}catch(e){}}
function aplicarRemoto(fs,dono){let mud=false;
 fs.docChanges().forEach(ch=>{const id=ch.doc.id;
  if(ch.type==='removed'){const i=fichas.findIndex(f=>f.id===id&&(dono?f._dono===dono:!f._dono));if(i>=0){fichas.splice(i,1);mud=true;if(cur===id)cur=null}return}
  const data=ch.doc.data();if(data&&data.apagada){const i=fichas.findIndex(f=>f.id===id&&(dono?f._dono===dono:!f._dono));if(i>=0){fichas.splice(i,1);mud=true;if(cur===id)cur=null}return}
  if(!data||!data.disp)return;const x=normalize(JSON.parse(JSON.stringify(data)));if(dono)x._dono=dono;
  const i=fichas.findIndex(f=>f.id===x.id);if(i>=0){if((fichas[i].upd||0)>=(x.upd||0))return;fichas[i]=x}else fichas.push(x);mud=true});
 if(mud){if(!dono)persistLocal();agendarRender()}}
async function carregar(col){
 const local=readLocal(LKEY()).concat(readLocal('tenebra.fichas.v1.anon')).map(normalize);
 const timeout=new Promise((_,no)=>setTimeout(()=>no('t'),10000));
 const snapQ=await Promise.race([db.collection(col).get(),timeout]);
 const all=snapQ.docs.map(s=>s.data());
 let remote=all.filter(d=>d&&!d.kind&&d.disp).map(d=>normalize(JSON.parse(JSON.stringify(d))));
 let priv=all;if(col!=='data/users/'+uid){try{const ps=await Promise.race([db.collection('data/users/'+uid).get(),timeout]);priv=ps.docs.map(s=>s.data());priv.filter(d=>d&&!d.kind&&d.disp).forEach(d=>{if(!remote.some(r=>r.id===d.id)&&!local.some(l=>l.id===d.id))local.push(normalize(JSON.parse(JSON.stringify(d))))})}catch(e){priv=[]}}
 const mo=priv.find(d=>d&&d.kind==='mon');if(col==='data/users/'+uid){if(mo&&mo.m){meusMon=JSON.parse(JSON.stringify(mo.m));try{localStorage.setItem('tenebra.monstros',JSON.stringify(meusMon))}catch(_){}}else if(Object.keys(meusMon).length)setTimeout(monSalvarTudo,0)}
 const en=priv.find(d=>d&&d.kind==='ent');if(en&&en.l)entPend=JSON.parse(JSON.stringify(en.l));
 const sg=priv.find(d=>d&&d.kind==='segs');if(sg&&sg.m)mseg=JSON.parse(JSON.stringify(sg.m));
 const nm=priv.find(d=>d&&d.kind==='nomes');if(nm&&nm.m&&papel==='mestre'){mnomes=JSON.parse(JSON.stringify(nm.m));try{localStorage.setItem('tenebra.mnomes',JSON.stringify(mnomes))}catch(_){}}
 if(col==='data/users/'+uid&&papel==='mestre')cidCarregar(priv);
 const rc=priv.filter(d=>d&&d.kind==='camp').map(c=>campNorm(JSON.parse(JSON.stringify(c))));const lc=readLocal(CKEY()).concat(readLocal('tenebra.camps.v1.anon')).map(campNorm);const rcn=new Set(rc.map(c=>c.nome));const lcOnly=snapQ.metadata&&snapQ.metadata.fromCache?[]:lc.filter(c=>!rcn.has(c.nome)).filter((c,i,a)=>a.findIndex(x=>x.nome===c.nome)===i);camps=rc.concat(lcOnly);lcOnly.forEach(saveCamp);try{localStorage.removeItem('tenebra.camps.v1.anon')}catch(e){}persistCamps();
 const ids=new Set(remote.map(f=>f.id).concat(all.filter(d=>d&&d.apagada).map(d=>d.id)));
 const onlyLocal=snapQ.metadata&&snapQ.metadata.fromCache?[]:local.filter(f=>!ids.has(f.id)).filter((f,i,a)=>a.findIndex(x=>x.id===f.id)===i);
 fichas=remote.concat(onlyLocal).sort((a,b)=>(b.criado||0)-(a.criado||0));
 onlyLocal.forEach(save);
 try{localStorage.removeItem('tenebra.fichas.v1.anon')}catch(e){}
 if(!fichas.some(f=>f.id===cur))cur=fichas[0]?.id||null;persistLocal()}
function subMestre(){
 db.collection('jog').onSnapshot(s=>{s.docs.forEach(d=>{jogDocs[d.id]=JSON.parse(JSON.stringify(d.data()||{}));if(!jsubs[d.id])jsubs[d.id]=db.collection('jog/'+d.id+'/fichas').onSnapshot(fs=>{aplicarRemoto(fs,d.id);entConferir()},()=>{});achSub('jog/'+d.id+'/ach',d.id)});resolverNomes();agendarRender()},()=>{});
 publicarCamps()}
function publicarCamps(){if(papel==='mestre')wdoc('pub/camps',()=>({nomes:campNomes(),upd:Date.now()}),1500)}
function subComum(){
 db.collection('rol').onSnapshot(s=>{s.docs.forEach(d=>{if(d.id!==uid)rolRemote[d.id]=JSON.parse(JSON.stringify(d.data()||{}))});agendarRender()},()=>{});
 db.doc('pub/camps').onSnapshot(s=>{pubCamps=s.exists?((s.data()||{}).nomes||[]).slice():[]},()=>{});
 if(papel!=='mestre')db.doc('pub/mapa').onSnapshot(s=>{const x=s.exists?JSON.parse(JSON.stringify(s.data()||{})):{};pubMapa={c:x.c||{},rep:x.rep||null,pins:Array.isArray(x.pins)?x.pins:[],nov:Array.isArray(x.nov)?x.nov:[]};novChecar();if(tab==='mapa')agendarRender()},()=>{});
 subVtt();achSub('ach','');subVeic()}
function saveSegs(){if(papel==='mestre')wdoc('data/users/'+uid+'/x_segs',()=>({kind:'segs',m:mseg}),800)}
function applyPapel(){if(papel==='jogador'||papel==='visitante')gen.npc=false;setTimeout(()=>{somSel();ambSync()},0);document.body.classList.toggle('jog',papel==='jogador'||papel==='visitante');document.body.dataset.papel=papel;if(document.body.classList.contains('jog')&&['mesa','campanha','geradores'].includes(tab))go('inicio')}
function allRolls(){const L=rolls.map(r=>({...r,eu:true}));Object.values(rolRemote).forEach(d=>(d.l||[]).forEach(r=>L.push(r)));return L.sort((a,b)=>b.t-a.t)}
function codigoFicha(f){const d=limpa(f);d.foto='';d.fotoOrig='';d.armas=(d.armas||[]).map(a=>({...a,img:''}));if(d.maquina)d.maquina={...d.maquina,img:''};return 'TNB1:'+JSON.stringify(d)}
function onlineHTML(){
 if(papel==='mestre'){const ids=Object.keys(jogDocs);const nf=pid=>fichas.filter(x=>x._dono===pid).length;
  return `<div class="online"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0"><span class="live"></span>Mesa online</h3><span class="small">${ids.length?ids.length+' jogador'+(ids.length>1?'es':'')+' conectado'+(ids.length>1?'s':''):'Nenhum jogador conectado ainda'}</span></div>
   ${ids.length?`<div class="cmembros" style="margin-top:8px">${ids.map(pid=>jnEd===pid&&papel==='mestre'?`<span class="cmem jchip jned"><input data-jn="${esc(pid)}" value="${esc(mnomes[pid]||jnome(pid))}" maxlength="40" aria-label="Nome do jogador na mesa"><button class="solid" data-a="en_jnok">OK</button>${mnomes[pid]?`<button class="ghost" data-a="en_jnrm" data-pid="${esc(pid)}" title="Voltar ao nome que o jogador escolheu">Original</button>`:''}</span>`:`<span class="cmem jchip"><span class="av">${esc(iniciais(jnome(pid)))}</span><span>${esc(jnome(pid))} <span class="small">· ${nf(pid)} ficha${nf(pid)===1?'':'s'}</span></span>${papel==='mestre'?`<button class="ico sm jnbtn" data-a="en_jn" data-pid="${esc(pid)}" aria-label="Renomear ${esc(jnome(pid))}" title="Renomear">✎</button>`:''}</span>`).join('')}</div>`:''}
   <details class="convite"${ids.length?'':' open'}><summary>Como chamar os jogadores</summary><ol>
    <li>Abra a campanha para os jogadores no botão de acesso, no alto da mesa do RPGzitos.</li>
    <li>Cada jogador entra na mesa de RPG do servidor, abre esta campanha e cria ou importa as fichas.</li>
    <li>As fichas aparecem aqui sozinhas, ao vivo, com o nome de quem jogou. O que você mudar nelas (dano na Mesa, por exemplo) aparece para o jogador.</li>
    <li>Quer dar uma ficha pronta? Abra a ficha e use <b>Entregar esta ficha a um jogador</b>.</li></ol></details>
   <details class="convite"><summary>Receber ficha por código</summary><p class="small" style="margin:4px 0">O jogador toca em "Copiar código para o mestre" na ficha e te manda. Cole aqui: se a ficha já existir, ela é atualizada.</p><textarea id="rcv" rows="3" placeholder="Cole o código TNB1:..."></textarea><button id="rcvgo" class="solid" style="margin-top:6px">Receber ficha</button></details></div>`}
 if(papel==='jogador')return `<div class="online"><h3 style="margin:0 0 4px"><span class="live"></span>Você está na mesa do mestre</h3><p class="small" style="margin:0 0 8px">Suas fichas ficam salvas na campanha e o mestre acompanha tudo ao vivo. Só ele vê as fichas de todo mundo.</p><div class="row"><label class="small" for="apelido">Seu nome na mesa</label><input id="apelido" value="${esc(apelido)}" placeholder="Como o mestre vai te chamar" style="max-width:260px"></div>
  </div>`;
 if(papel==='visitante')return `<div class="online visit"><h3 style="margin:0 0 4px">Você está só visualizando</h3><p class="small" style="margin:0">Sua permissão nesta página é só de ver, então suas fichas ficam neste aparelho. Peça ao mestre para te convidar com permissão de editar. Enquanto isso, dentro da ficha use <b>Copiar código para o mestre</b> e mande para ele.</p></div>`;
 return ''}


/* ================== ABERTURA ================== */
const INTRO_C=[52,54];
const INTRO_P=[[0,0],[28,0],[63,0],[100,0],[100,30],[100,68],[100,100],[71,100],[38,100],[0,100],[0,72],[0,34]];
function introCracks(){
 const svg=$('#intro .icrack');if(!svg)return;const [cx,cy]=INTRO_C;
 svg.innerHTML=INTRO_P.map(([x,y],i)=>{const pts=[[cx,cy]];for(let t=1;t<=4;t++){const f=t/4;const j=t<4?((i*37+t*13)%7-3)*.9:0;pts.push([cx+(x-cx)*f+j,cy+(y-cy)*f-j*.7])}return `<polyline  points="${pts.map(p=>p.join(',')).join(' ')}"/>`}).join('')
  +[[cx-9,cy-4,cx+7,cy-10],[cx+11,cy+3,cx-4,cy+12],[cx-14,cy+8,cx-6,cy-12]].map(([a,b,c,d])=>`<polyline points="${a},${b} ${(a+c)/2+2},${(b+d)/2-1} ${c},${d}"/>`).join('');
}
let introT=[],introDone=false;
function introEnd(){if(introDone)return;introDone=true;introT.forEach(clearTimeout);const el=$('#intro');document.body.classList.remove('intro-on');if(el)el.remove();document.removeEventListener('keydown',introKey)}
function introShatter(){
 const el=$('#intro');if(!el||el.dataset.sh)return;el.dataset.sh=1;introT.forEach(clearTimeout);document.removeEventListener('keydown',introKey);
 const layer=el.querySelector('.ilayer');layer.classList.add('done');
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.classList.add('out');setTimeout(introEnd,520);return}
 const [cx,cy]=INTRO_C;const frag=document.createDocumentFragment();
 INTRO_P.forEach((a,i)=>{const b=INTRO_P[(i+1)%INTRO_P.length];const sh=document.createElement('div');sh.className='shard';
  sh.style.clipPath=`polygon(${cx}% ${cy}%,${a[0]}% ${a[1]}%,${b[0]}% ${b[1]}%)`;
  const c=layer.cloneNode(true);c.style.position='absolute';c.style.inset='0';sh.append(c);frag.append(sh);
  const mx=(a[0]+b[0])/2-cx,my=(a[1]+b[1])/2-cy;const d=Math.hypot(mx,my)||1;
  sh.dataset.tx=(mx/d*(40+i%3*14)).toFixed(1);sh.dataset.ty=(my/d*(40+i%4*10)+55).toFixed(1);sh.dataset.r=((i%2?1:-1)*(14+i*5%30));});
 layer.remove();el.append(frag);el.querySelector('.iskip')?.remove();el.style.pointerEvents='none';
 el.querySelectorAll('.shard').forEach((sh,i)=>{sh.animate([{transform:'none',opacity:1},{transform:`translate(${sh.dataset.tx}vw,${sh.dataset.ty}vh) rotate(${sh.dataset.r}deg) scale(.9)`,opacity:0}],{duration:950,delay:(i%5)*35,easing:'cubic-bezier(.55,0,.9,.5)',fill:'forwards'})});
 introT.push(setTimeout(introEnd,1300));
}
function introCrack(){const el=$('#intro');if(!el||el.dataset.sh)return;el.classList.add('crack');sShatter();introT.push(setTimeout(introShatter,380))}
function introKey(e){const el=$('#intro');if(!el||el.dataset.sh){document.removeEventListener('keydown',introKey);return}if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();introCrack()}}
function playIntro(){
 const el=$('#intro');if(!el)return;introCracks();
 el.querySelector('.iskip').addEventListener('click',e=>{e.stopPropagation();introCrack()});
 el.addEventListener('click',()=>{if(Date.now()-t0>700)introCrack()});const t0=Date.now();
 document.addEventListener('keydown',introKey);
}
function replayIntro(){
 if($('#intro'))return;introDone=false;introT=[];
 const tmp=document.createElement('div');tmp.innerHTML=INTRO_HTML;document.body.prepend(tmp.firstElementChild);document.body.classList.add('intro-on');playIntro();
}
const INTRO_HTML=$('#intro')?$('#intro').outerHTML:'';
function freshIntro(){const old=$('#intro');if(!INTRO_HTML)return;const t=document.createElement('div');t.innerHTML=INTRO_HTML;if(old)old.replaceWith(t.firstElementChild);else document.body.prepend(t.firstElementChild);document.body.classList.add('intro-on')}
function startIntro(){
 /* só começa a contar quando a página está de fato visível na tela */
 if(document.visibilityState!=='visible'){const go=()=>{if(document.visibilityState==='visible'){document.removeEventListener('visibilitychange',go);introT.forEach(clearTimeout);introT=[];freshIntro();playIntro()}};document.addEventListener('visibilitychange',go);return}
 freshIntro();playIntro();
 if('IntersectionObserver' in window){let first=true;const io=new IntersectionObserver(es=>{const vis=es.some(x=>x.isIntersecting);if(first){first=false;if(vis){io.disconnect();return}}if(vis){io.disconnect();if($('#intro')&&!$('#intro').dataset.sh){introT.forEach(clearTimeout);introT=[];freshIntro();playIntro()}}});io.observe($('#intro'))}
}
/* Ao fechar o painel da ficha e abrir de novo, a página não recarrega: ela só fica escondida.
   Enquanto escondida, o navegador para de desenhar quadros; quando volta, percebemos o intervalo e tocamos a abertura. */
let lastFrame=0,hiddenAt=0;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')hiddenAt=Date.now()});
/* sinais extras de reabertura: o painel some (a página fica fora da tela ou com tamanho zero) e volta */
let offAt=0;
function reopenCheck(){offAt=0}
(function(){const s0=document.createElement('div');s0.setAttribute('aria-hidden','true');s0.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;pointer-events:none;opacity:0';document.body.append(s0);
 if('IntersectionObserver' in window){let first=true;new IntersectionObserver(es=>{const v=es.some(x=>x.isIntersecting);if(first){first=false;return}if(!v){if(!offAt)offAt=Date.now()}else reopenCheck()}).observe(s0)}
 addEventListener('resize',()=>{if(innerWidth<2||innerHeight<2){if(!offAt)offAt=Date.now()}else if(offAt)reopenCheck()});
 addEventListener('pageshow',e=>{if(e.persisted&&!$('#intro'))replayIntro()});
})();
function watchReopen(){
 setInterval(()=>requestAnimationFrame(()=>{const now=Date.now();const gap=lastFrame?now-lastFrame:0;lastFrame=now;
  if(gap<2500||$('#intro'))return;
  const trocouDeAba=hiddenAt&&now-hiddenAt<=gap+1000; /* app ou aba em segundo plano: só repete após 10 min */
  if(trocouDeAba&&gap<600000)return;
  replayIntro()}),400);
}
/* ================== ARRASTAR ITENS DOS BOLSOS ================== */
let drag=null;
document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('[data-grip]');if(!g)return;const f=S();if(!f)return;e.preventDefault();const i=+g.dataset.grip;const it=g.closest('.it');
 const gh=document.createElement('div');gh.className='dghost';gh.textContent=f.bolsos[i].nome||'(bolso vazio)';document.body.append(gh);it.classList.add('dragging');
 drag={i,gh,over:null,src:it};moveGhost(e);try{g.setPointerCapture(e.pointerId)}catch(_){}});
function moveGhost(e){if(!drag)return;drag.gh.style.left=(e.clientX+12)+'px';drag.gh.style.top=(e.clientY-18)+'px';const el=document.elementFromPoint(e.clientX,e.clientY);const t=el&&el.closest('.it[data-bi]');if(drag.over&&drag.over!==t)drag.over.classList.remove('over');if(t&&t!==drag.src){t.classList.add('over');drag.over=t}else drag.over=null}
document.addEventListener('pointermove',e=>{if(drag){e.preventDefault();moveGhost(e)}},{passive:false});
function endDrag(ok){if(!drag)return;const {i,gh,over,src}=drag;drag=null;gh.remove();src.classList.remove('dragging');if(over)over.classList.remove('over');
 if(ok&&over){const j=+over.dataset.bi;const f=S();if(f&&j!==i){snap();const t=f.bolsos[i];f.bolsos[i]=f.bolsos[j];f.bolsos[j]=t;save(f);render();toast('Itens trocados de lugar.')}}}
document.addEventListener('pointerup',()=>endDrag(true));document.addEventListener('pointercancel',()=>endDrag(false));
function start(hot){
 startIntro();
 fichas=readLocal('tenebra.fichas.v1.anon').map(normalize);camps=readLocal('tenebra.camps.v1.anon').map(campNorm);
 let last='';try{last=localStorage.getItem('tenebra.atual')||''}catch(e){}
 cur=(hot&&hot.cur)||last;if(!fichas.some(f=>f.id===cur))cur=fichas[0]?.id||null;
 status('Salvo neste navegador');render();
 connect(hot);
}
async function connect(){
 try{
  const [d,u]=await Promise.all([window.claude?.use?.('db'),window.claude?.use?.('user')]);
  if(!d||!u)return;const id=await u.id();if(!id)return;
  db=d;uid=id;uref=u;status('Sincronizando…');
  const owner=await u.isOwner();
  if(owner){papel='mestre';await carregar('data/users/'+uid);subMestre();status('Salvo na campanha · mesa online')}
  else{let ok=false;try{await db.doc('jog/'+uid).set({upd:Date.now(),apelido:apelido||''});ok=true}catch(e){}
   if(ok){papel='jogador';await carregar('jog/'+uid+'/fichas');db.collection('jog/'+uid+'/fichas').onSnapshot(fs=>aplicarRemoto(fs,null),()=>{});status('Salvo na mesa do mestre');try{emailConta=((await u.email())||'').toLowerCase()}catch(_){}buscarEntregas(false);achSub('jog/'+uid+'/ach',uid)}
   else{papel='visitante';status('Só visualização: fichas neste aparelho')}}
  subComum();applyPapel();render();
 }catch(err){if(papel==='local'){db=null;status('Salvo neste navegador (conta indisponível)')}else status('Conexão instável: tentando salvar mesmo assim')}
}
window.claude?.hot?.snapshot?.(()=>({cur}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}

