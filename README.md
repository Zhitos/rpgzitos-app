# RPGzitos

Call de voz, stream de tela, música do YouTube Music junto, soundboard, chat e mesa de RPG para você e seus amigos.
Sem servidor: os PCs se conectam direto (WebRTC) e só entra quem tem o código de convite do grupo.

## Instalar

Baixe o `RPGzitos-Setup-x.y.z.exe` da [última Release](https://github.com/Zhitos/rpgzitos-app/releases/latest) e abra.
O Windows pode avisar "O Windows protegeu o computador" porque o app não tem assinatura digital: clique em
**Mais informações → Executar assim mesmo**.

### Linux

Baixe o `RPGzitos-x.y.z.AppImage` da mesma Release, dê permissão e abra:

```bash
chmod +x RPGzitos-*.AppImage
./RPGzitos-*.AppImage
```

O AppImage se atualiza sozinho como o app do Windows. Se não abrir: em Ubuntu 22.04 ou mais novo instale o FUSE
(`sudo apt install libfuse2`; no 24.04, `libfuse2t64`), e se aparecer erro de *sandbox* (comum no Ubuntu 24.04) abra com
`./RPGzitos-*.AppImage --no-sandbox`. O som do PC na stream por programa existe só no Windows; no resto o app funciona igual.

Na primeira vez, um cria o grupo e manda o código `RPGZITOS-…` para os outros, que escolhem **Entrar com convite**.

### Android

> O APK está **temporariamente fora da Release** (o job do Android do GitHub Actions está desativado). Quem já
> instalou continua usando o app; versões novas só saem para o Windows por enquanto.

Se houver um `RPGzitos-x.y.z.apk` na [Release](https://github.com/Zhitos/rpgzitos-app/releases/latest), baixe no
celular e abra. O Android pede para permitir instalar apps do navegador: permita só para essa instalação.
É o mesmo app do PC (call, chat, música, DJ, soundboard, perfil), com telas de celular. Não dá para transmitir a tela
do celular, mas dá para assistir as streams dos amigos. Com a tela desligada a call continua (aparece a notificação
"Na call"). Quando sai versão nova, aparece um botão verde para baixar; é só instalar por cima.

## RPGzitos Studio

**[Baixar o Studio para Windows](https://github.com/Zhitos/rpgzitos-app/releases/tag/studio)**. É um programa separado: não vem junto com o RPGzitos.

Um app à parte, na pasta [`estudio/`](estudio/LEIA-ME.md): você escreve a ideia de uma missão e ele monta cenas, personagens,
mapas, pistas, música e sons com o conteúdo do próprio RPGzitos, sem internet e sem serviço pago. O resultado entra na mesa
por **Importar campanha**. No aplicativo de PC, uma IA local também cria artes e aprende o estilo das suas imagens (placa NVIDIA de 8 GB).

## Atualizações

**Conexão em redes difíceis (4G, CGNAT):** sem o servidor de apoio TURN da Cloudflare, quem está nessas redes pode não conseguir conectar. Ele entra no app pelos *secrets* `TURN_KEY_ID` e `TURN_API_TOKEN` do repositório no GitHub (Settings > Secrets and variables > Actions), lidos na hora do build da Release. A chave certa é a de **Realtime → TURN Server → Create** na Cloudflare (ela mostra *Turn Token ID* e *API Token*); o app "Serverless SFU" é outro produto e não serve. Se a chave falhar, o app avisa na tela com o motivo (ex.: HTTP 401).

O campo de convite aceita o código (`RPGZITOS-XXXX-…`) e também o link do convite colado inteiro. Antes, colar o link criava uma sala diferente, vazia e sem dono. Um código com tamanho errado agora dá "Código inválido".

Ao trocar de servidor, a tela não mostra mais por um instante o nome "Grupo" e "1 online" antes de carregar o servidor de verdade.

Se um PC ficou com outro dono para o mesmo servidor (no alto aparece "Grupo" em vez do nome, e nenhuma mesa aparece), o app avisa e oferece
usar os dados do dono de verdade. Também não dá mais para abrir a mesa ou virar o dono antes de receber os dados do servidor, que era como isso começava.

Quem entra com um código ainda sem ninguém conectado recebe, depois de 20 segundos, um aviso para conferir o código e se a outra pessoa está online.

O app procura versão nova sozinho (ao abrir e a cada 30 minutos), baixa em segundo plano e mostra um botão
verde **Reiniciar** na barra de cima. Se ninguém clicar, a atualização é instalada quando o app for fechado.

## Coisas de TeamSpeak

- **Aperte para falar**: Configurações → Voz e áudio → escolha uma tecla ou botão lateral do mouse. Funciona com o
  jogo em foco (o `bin/rpgzitos-sysaudio.exe` olha só essa tecla).
- **Cutucar**: botão direito na pessoa → Cutucar. Aparece na frente dela com som, mesmo com o app minimizado.
- **Mover gente**: arraste alguém da lista para outro canal de voz, ou botão direito → Trazer para o meu canal.

## Sons prontos

Na aba **Sons**, o botão **Sons prontos** traz efeitos e ambientes que já vêm no app (vento, porta rangendo, trovão…). Clique para
ouvir, use **Outra versão** para trocar de gravação, quando houver, e salve no soundboard. São gravações reais de domínio público (CC0), tiradas do
FSD50K/Freesound: a lista e os autores estão em `renderer/sfx/prontos/CREDITOS.md`, e `tools/sons_prontos.py` monta a pasta.

## Som do PC na stream

O `bin/rpgzitos-sysaudio.exe` (fonte em `native/sysaudio.cpp`, compilado no GitHub Actions) captura o som por programa:
stream de janela leva só o som daquele programa; tela inteira leva tudo menos o RPGzitos e os programas de chamada
(Discord, TeamSpeak, Teams…), para ninguém se ouvir de volta. Em Windows antigos volta para a captura do Chromium.

## Supressão de ruído do microfone

Configurações → Voz e áudio → Supressão de ruído:

| Modo | O que faz |
|---|---|
| **Máxima** (padrão no PC) | [DeepFilterNet3](https://github.com/Rikorose/DeepFilterNet) (rede neural, 48 kHz). Tira teclado, batidas na mesa e ventilador, inclusive enquanto a pessoa fala. ~70 ms de atraso, ~13% de um núcleo |
| **Forte** (padrão no celular) | RNNoise. Mais leve (~2%), mas quase não tira teclado |
| **Básica** | só a supressão do WebRTC/Chromium |
| Desligada | nada |

O cancelamento de eco do WebRTC (AEC3) vale em todos os modos. Só um removedor de ruído trabalha por vez: na
Máxima a supressão e o ganho automático do navegador ficam desligados. Se o DeepFilterNet3 não carregar, o app
usa o RNNoise sozinho e avisa; se o PC não der conta, avisa para trocar para a Forte.

O caminho do som está em `renderer/mic-chain.js`: corte de grave → removedor → portão de sensibilidade (o
DeepFilterNet3 usa o portão dele, que olha 30 ms à frente para não cortar palavras) → limitador (só fora da Máxima).

### Banco de testes

```bash
npm run build:lab
```

Abra `renderer/ns-lab.html` por um servidor local (por exemplo o preview do esbuild em `renderer/`). Ele mistura
uma fala real (`renderer/lab/voz.wav`, ou um .wav seu) com teclado mecânico, batidas e ventilador, passa pelas
opções do app e mede a fidelidade da voz, o teclado que vaza durante a fala, o ruído nas pausas, o atraso e a CPU.
Clique numa célula para ouvir. `ns-lab.html?variantes` compara ajustes do DeepFilterNet3.

## Mesa de RPG

O dono do servidor é o Mestre. Ao abrir a mesa ele vê a lista de **campanhas**: cada uma tem o seu **sistema de RPG**,
os jogadores que participam (ou todos do servidor), o mundo, as fichas, os mapas e o diário. Dá para mestrar quantas
campanhas quiser, cada uma com um grupo diferente. Quem joga só vê as campanhas em que o Mestre o colocou. O Mestre
sempre escolhe a campanha ao abrir a mesa.

**Acesso dos jogadores** (botão **Acesso…** em cada campanha da lista e o botão no topo da mesa; vale na hora, mesmo para
quem já está dentro):

- **Fechada**: só quem mestra entra, para organizar cenas e sessões sozinho.
- **Só fichas**: o jogador entra apenas para criar a ficha do personagem. Não vê mapa, livro de regras nem diário.
- **Mesa aberta**: o jogador entra e joga.

À parte, a opção **Os jogadores podem alterar a ficha deles** (marcada por padrão). Desmarcada, o jogador cria a ficha mas
depois só o Mestre a altera (vida, mana e condições continuam mudando nas rolagens e no combate). O jogador só entra
numa campanha liberada e com o Mestre online; se o Mestre fechar ou sair da mesa, a campanha volta a ficar fechada. Quem
tem uma única campanha liberada entra direto nela.

Na mesma janela, o Mestre decide se os jogadores **podem criar e importar fichas** e, no Ordem 2, se **podem escolher as fichas
prontas**. Desmarcadas as duas, só o Mestre distribui os personagens (Ficha > Joga com, ou "Quem joga com quem" na aba Missão).
As fichas que já existem continuam. A escolha vai junto na missão exportada (`.rpgmissao`) e no backup da campanha, e vale para
quem importar. (`T.canNewChar` em `renderer/rpg/table.js`)

**Encerrar mesa** (no alto da mesa e na aba Mestre, em qualquer sistema): só o dono do servidor vê. Pede confirmação e fecha a mesa
para todos os jogadores, em todas as campanhas do servidor. Nada se perde: o dono abre de novo pelo botão da mesa de RPG.
**Sair da mesa** só tira você.

**Co-mestres**: na lista de campanhas, o dono do servidor usa **Co-mestres** para declarar quem pode ajudar a mestrar,
sem precisar de outro servidor. O co-mestre pode **criar campanhas dele** (que só ele e o dono controlam) e **mestrar as
campanhas do dono em que for incluído**, marcando-o em **Editar** na campanha (o mesmo vale para as campanhas do
co-mestre: ele convida outros co-mestres). Dentro de uma campanha em que mestra, ele faz tudo o que o Mestre faz (mapa,
cenas, névoa, criaturas, combate, diário, fichas e acesso); não apaga campanhas dos outros nem muda quem mestra a do dono.
Tirar alguém da lista de co-mestres tira o poder dele na hora. O dono continua sendo o Mestre de tudo.

- **Cenas e mapas**: cada cena tem a própria imagem de fundo, tamanho de grade, tokens e névoa. O Mestre troca de cena
  num clique e leva os personagens junto (ou não). Ao escolher a imagem do mapa, o Mestre vê uma **prévia com a grade**
  e só depois de confirmar ela vai para os jogadores.
- **Cenas na mesa**: a etiqueta de cena do mapa mostra **Abrir** ou **Fechar** para a cena escolhida, e quebra linha em telas pequenas. A prévia da imagem de fundo tem o seletor **Cena que recebe a imagem**.
- **Combate**: o botão **Encerrar combate** fica visível no tema da Ordem Paranormal.
- **Grade do mapa**: botão na barra do mapa (e a caixa "Mostrar a grade" na aba Mestre) esconde ou mostra a grade de cada cena separadamente.
- **Paredes e objetos** (botão de tijolos na barra do mapa, só o Mestre): pinte quadrados de **parede**, **objeto** ou **apague**, com
  pincel de 1, 3 ou 5. Cada quadrado ocupa o espaço como uma criatura: os jogadores não passam por eles nem param em cima (o arraste
  do jogador é barrado se o caminho cruzar um deles). A **parede** também bloqueia a visão e a luz: quando é revelada ou iluminada
  ela aparece, mas não mostra o que tem atrás, mesmo dentro do raio de visão dos personagens. O **objeto** só bloqueia a passagem:
  a visão e a luz passam por cima. Em **O que os jogadores veem nesta cena**, o Mestre esconde dos jogadores o desenho das paredes,
  dos objetos ou das portas, cena por cena: eles continuam bloqueando, e o Mestre os vê transparentes.
- **Escuridão e luz** (menu do ambiente, ao lado da névoa): o Mestre escurece a **cena toda** ou **só onde pintar** (pincel
  Iluminar/Escurecer). É um preto mais claro que a névoa: o mapa e os tokens continuam aparecendo, com dificuldade. A **luz em volta
  dos personagens** (raio em quadrados, como a visão da névoa) clareia por onde eles passam; quando se afastam, o lugar volta a escurecer
  (sem memória). Paredes bloqueiam a luz, objetos não. Pode ficar junto com a névoa de guerra.
- **Várias cenas abertas ao mesmo tempo**: em Mestre > Cenas, cada cena é **aberta** ou **fechada**. O Mestre decide quantas ficam abertas e,
  em **Quem vê**, quais jogadores enxergam cada uma (o personagem de quem é incluído vai junto). Quem tem mais de uma cena aberta troca
  entre elas por um seletor; sem nenhuma cena aberta o jogador vê um aviso. **Só esta** abre uma cena para todos e fecha as outras.
  O Mestre escolhe a cena que está editando (seletor na mesa e no menu do ambiente): névoa, escuridão, paredes e mapa valem para ela.
- **Ver a cena sem o token**: em Mestre > Cenas, **Só mostrar** abre a cena e leva a tela dos jogadores até ela sem mexer nos tokens (também na
  etiqueta da cena, na mesa, e no roteiro da missão). **Ver sem token** liga e desliga essa permissão por cena. Quem não tem personagem na cena vê o que
  os personagens de lá enxergam; se não houver ninguém nela, vê o que o Mestre revelou ou, sem nada revelado, o mapa todo. (`T.sceneFree` em `renderer/rpg/table.js`)
- **Ordem 2** (terceiro sistema, a partir do playtest gamma 1.0 de Ordem Paranormal RPG II com a criação e a progressão da edição Agente de Elite): ao criar a campanha, escolha "Ordem 2". Testes com o dado do atributo (Físico, Mente, Emoção) + o dado da perícia, de d4 a d12, contra a DT (10 por padrão, 7 para acertar um ataque); rola até 4 dados e soma os 3 maiores; crítico com dois dados iguais em 6 ou mais; falha crítica com tudo 1; passos (+/−) e dados extras no painel "Próxima rolagem"; dado de pavor; RA e RB no cartão. Ficha com perfil (executor, analista, vigilante), vocação, nível, NEX, PV, PD, pontos de armadura, perícias do cenário moderno ou medieval (com especialidades de Aptidão e Ofício), itens e armas, habilidades, relações (invocar põe o dado na próxima rolagem) e lesões/traumas. Combate sem iniciativa, em três fases (geral, à distância, corpo a corpo). Testes de lesão e trauma com a DT subindo +3 por teste na cena e o sorteio na tabela. Aba Mestre: cenário da campanha, pedir teste, criador de criaturas e tabelas. O livro do app é um resumo com palavras nossas; as regras completas estão nos Arquivos Secretos da Jambô.
  - **Ficha no modelo das fichas prontas**: nome grande no alto e a arte de corpo inteiro do personagem no meio, como fundo da ficha (o token, por exemplo o hexágono, é a imagem que vai para a mesa; marque "Token com moldura própria" para a mesa mostrar a imagem inteira, sem cortar em círculo); dados desenhados no formato de cada dado (d4 triângulo, d6 quadrado, d8 losango…); atributos e perícias (dado da perícia + dado do atributo) à esquerda; perfil, vocação, nível, PV e PD em quadradinhos e as habilidades à direita (uma habilidade pode ter espaços para marcar, como o Ímpeto). A cor muda com o perfil: executor vermelho, analista azul, vigilante verde. Os ajustes ficam em "Editar a ficha".
  - **Playtest gamma**: perícias novas do cenário moderno (Carisma, Inspecionar, Intimidar, Máquinas, Ocultismo, Tecnologia…; fichas antigas são convertidas), os 18 poderes das fichas prontas como botões que somam dados, gastam PD ou PV e mudam um dado já rolado (Análise, Prontidão, Olhar Infalível), relações de Neutro a Grande afeição, pecado, idade, carga por espaços (até o dado de Físico; até o dobro, lento), "Fim da cena" e cinco **Fichas prontas** para começar com um clique. As condições mudam as rolagens sozinhas (quem rola e quem é alvo); o pavor pode ser controlado (1 PD) ou abraçado (5 PD); botões para mirar, defender-se, fintar, atrapalhar e manobras; armas com tipo de dano, habilidades e munição; riqueza e preço dos itens. A edição gratuita do gamma não traz criação de personagem, progressão nem os dados das relações: PV/PD por nível e relações seguem os playtests anteriores.
  - **Aba Compêndio**: o Mestre cria uma manifestação e escolhe o elemento; o app sorteia o que cada uma das oito ferramentas mostra (dá para trocar e plantar pistas falsas). Os agentes usam as ferramentas, comparam as ondas do Medidor EMF, consultam os sinais de cada elemento, marcam o que detectaram e veem quantos sinais batem com cada um. Cada jogador tem o seu caderno, com o relatório de manifestação. O app não diz a resposta: a conclusão é dos agentes.
  - **Aba Desafios**: o Mestre abre um desafio e os dados aparecem na tela de todos, com as contas feitas pelo app. Furtividade (dados de esconderijo e a fase do algoz, com a tabela d10), teste estendido em grupo, destrancar (a senha fica só no aparelho do Mestre e o app responde "mais alto / exato / mais baixo"), arrombar, escalar e descer, equilíbrio, alcançar, sustentar, perseguição (metas por rodada escritas pelo Mestre, a pé ou em veículo, cortar caminho, fôlego, atrapalhar, sabotar e carregar), hack técnico, laboratório portátil, hack social e rádio modificado (respostas e frase só no aparelho do Mestre). A furtividade antiga do RPGzitos continua como "Furtividade simples".
  - **Investigação por pontos de interesse**: o Mestre cria cada ponto com o quadro de informações (perícia, DT e o que se descobre), as ferramentas, as imagens e a descrição contextual, que só ele vê. O jogador investiga (alcança sem rolar as linhas com DT até o seu dado, e o Mestre decide o que mostrar), depois observa ou examina (examinar sem nada novo tira 1 PD), interage, recapitula e compartilha. Cada um tem o seu quadro de pistas, e o Mestre vê quem descobriu cada linha. A sobrecarga mental conta as rodadas e tira PD conforme o ambiente.
- **Várias cenas na tela ao mesmo tempo**: na mesa, o botão de colunas (barra de ferramentas do mapa) divide a tela em **2 a 4 painéis**, cada um mostrando uma cena, com pan e zoom próprios, para montar telas maiores. O painel ativo (contorno dourado) tem todas as ferramentas; clique em outro para ativá-lo. O Mestre escolhe qualquer cena em cada painel; o jogador só vê as cenas abertas e liberadas para ele. A divisão fica salva neste aparelho. Cada cena aparece em um painel só (no seletor, a que já está na tela fica desativada).
- **Pôr jogador na cena**: no menu lateral do mapa, o botão de pessoa com "+" abre a lista dos personagens dos jogadores e mostra em que cena cada um está. O Mestre escolhe um e clica no mapa: o personagem vai para aquele quadrado (ou o livre mais perto) da cena do painel ativo e sai da cena em que estava, porque o personagem de um jogador fica em uma cena só. Criaturas e NPCs do Mestre não mudam e podem estar em várias cenas. Se a cena estiver fechada para o jogador, o app avisa.
- **Criatura com vários elementos**: no formulário da criatura (da mesa e do Homebrew) você marca quantos elementos quiser; o primeiro marcado (★) é o principal e define o banner.
- **Paredes e objetos**: o pincel tem **Ligado/Desligado** e desliga sozinho ao fechar o painel, para não pôr mais nada sem querer.
- **Portas** (no mesmo pincel das paredes): fechada, a porta vale como parede para a passagem, a visão, a luz e o som. O Mestre clica para abrir ou fechar e usa o botão direito para trancar; o jogador ao lado também abre e fecha, se não estiver trancada.
- **Voz por proximidade** (botão de ondas na barra do mapa, só o Mestre liga): os jogadores que estão na mesa só se ouvem perto, abafado atrás de parede e nada além do alcance. O Mestre e quem está fora da mesa falam e ouvem normalmente. Só vale com um Mestre da campanha na call e na mesa. "Sair da mesa" tira a pessoa da mecânica; abrir o chat, não.
  - Os jogadores podem **sussurrar** ou **gritar**; fichas com **rádio** se ouvem de qualquer lugar; o Mestre pode **falar por uma criatura**; e a criatura que ouve alguém falar avisa só o Mestre.
- **Som de criatura e som ambiente** (mesmo painel): um som do soundboard sai da criatura, uma vez ou repetindo, com as mesmas regras de distância e parede; cada cena pode ter um som ambiente.
- **Missões prontas** (botão na tela de campanhas, só o Mestre): adicione um pacote `.rpgmissao` uma vez e, dali em diante, um toque cria a campanha com cenas, mapas, fichas, criaturas, pistas, arsenal e músicas no lugar. A aba **Missão**, que só o Mestre vê, traz o roteiro passo a passo, com botões que mostram imagens, tocam áudios e músicas para todos, trocam a cena e abrem a investigação ou o desafio daquele momento. Para passar uma missão a alguém, use **Salvar arquivo** na prateleira ou, em uma campanha sua, **Exportar > Exportar como missão pronta**. No **Arsenal**, o Mestre pode criar um item com imagem durante a sessão, mostrar na tela e entregar na ficha de um jogador. Os pacotes ficam só no aparelho de quem adicionou: o app e este repositório não trazem o conteúdo de nenhuma missão. Para montar um, junte os arquivos e um `missao.json` em uma pasta e rode `node scripts/empacotar-missao.mjs pasta saida.rpgmissao` (o formato está no começo de `renderer/rpg/missao-dados.js`).
- **Alucinação individual** (botão de cérebro na barra do mapa, só o Mestre): um jogador, ou os que ele escolher, vê ou ouve algo que não existe, sem nenhum aviso de que é alucinação. Pode ser uma **criatura no mapa** (nova, igual a outra criatura ou igual a um personagem), que não ocupa quadrado e cujos sons e rolagens só chegam a quem a vê, ou uma **imagem, vídeo, frase ou som**, como susto ou vulto. O Mestre é avisado quando a pessoa percebeu, pode guardar para depois e pode tornar a criatura real para todos.
- **Relógio de tensão** (botão de cronômetro): um contador de 4 a 12 fatias que o Mestre avança. Nasce escondido e só aparece para os jogadores se e quando ele quiser. Quando enche, o Mestre anuncia o evento na tela de todos, ou deixa o app anunciar sozinho.
- **Ficha de Ordem Paranormal**: PV/PE/SAN atuais ficam visíveis em qualquer tema; condições saem com o **×**; o limite de atributo é 5;
  só o Mestre sobe ou desce **NEX/estágio** (− e + na ficha e na aba Mestre). O botão **Encerrar** do combate quebra linha no celular.
- **Névoa de guerra**: igual à membrana, o Mestre escolhe **"Mapa todo"** (tudo coberto, ele revela) ou **"Só onde eu pintar"** (mapa limpo, ele cobre com o pincel só onde quiser). Pincel de 1, 3 ou 5 quadrados; ao ligar a névoa o pincel já fica ativo. Opcionalmente os personagens
  enxergam em volta (raio em quadrados) e o mapa lembra o que já foi visto. Monstros em área coberta ficam fora da
  tela dos jogadores. O botão de pessoas na barra do mapa mostra ao Mestre **como os jogadores estão vendo** (névoa
  inteira e sem os monstros escondidos).
- **Neblina paranormal (estados da membrana)**: o estado da membrana da cena aparece como uma neblina cinza animada sobre
  o mapa, que todos veem, e quanto pior o estado, mais densa ela fica: **Intacta** (sem neblina; nenhuma criatura
  paranormal invade e não dá para usar rituais), **Estável** (só criaturas fracas; rituais até o 3º círculo, sem as formas
  discente e verdadeira), **Danificada** (qualquer criatura e qualquer ritual, com todas as formas), **Arruinada**
  (criaturas com +10 nos ataques e +2 dados de dano do mesmo tipo; todos os rituais saem na forma verdadeira, sem PE
  adicional e sem requisitos) e **Rompida** (sem regras: o Mestre decide). O estado vale para a cena toda ou só onde o
  Mestre pintar, e pode ficar ligado **junto com a névoa de guerra**. No sistema Ordem Paranormal as regras do estado são
  aplicadas nos rituais e nas criaturas de dentro dele (o Mestre sempre pode conjurar), e o Mestre escolhe **o que o estado
  muda**: só **Rituais**, só **Outros efeitos** (como o reforço das criaturas), **Os dois** ou **Nada** (a neblina vira só clima). A membrana existe só no Ordem Paranormal. Fica no menu **Ambiente do mapa** (botão da nuvem na barra do mapa) e na aba Mestre.
- **Mapa e combate**: duas criaturas nunca dividem o mesmo quadrado (o token pode ocupar vários, conforme o tamanho). Ao
  trocar de cena, o personagem que já está na cena nova não é duplicado. Apagar a ficha tira o token do mapa. Em combate
  o jogador só move o personagem na vez dele na iniciativa; o Mestre move qualquer um e, em **Ordem**, muda a ordem,
  dá a vez a alguém e inclui ou tira personagens e criaturas.
- **Call na mesa**: a faixa no alto da mesa mostra quem está na call (com câmera), com os botões de microfone, áudio,
  câmera e sair, e deixa entrar na call sem sair da mesa.
- **Imagem do personagem**: o jogador escolhe a imagem, vê a prévia e ajusta zoom e posição. Ela aparece na ficha, no
  token do mapa e na lista de personagens da tela do Mestre.
- **Gerador de encontros e tesouro** (aba Mestre): escolha jogadores, nível e dificuldade; o app sorteia criaturas do
  bestiário dentro de um orçamento de "poder" (uma estimativa do app, não uma regra do livro) e já coloca no mapa. O
  tesouro (moedas e itens do livro) pode ser anunciado na mesa ou entregue direto na ficha.
- **Diário e handouts**: registro de sessões e entrega de cartas, imagens e pistas, para todos ou só para algumas
  pessoas. "Mostrar à mesa" abre o handout na tela de quem pode vê-lo.
- **Backup**: o Mestre exporta a campanha inteira (fichas, cenas, mapas, tokens, névoa, diário e imagens) num arquivo
  `.json` e importa de volta na lista de campanhas, sempre como campanha nova, sem apagar nada. Cada jogador exporta e
  importa a própria ficha na aba Ficha.

> O que fica "escondido" (rascunhos do diário, monstros na névoa, tokens escondidos) some só da tela dos jogadores. O
> app não tem servidor: os dados passam entre os apps, então isso serve para uma mesa de amigos, não como cofre.

A mesa que já existia antes das campanhas vira a **Campanha principal** automaticamente, com tudo como estava.

### Ordem Paranormal (Livro de Regras v1.3 + Sobrevivendo ao Horror)

Escolha **Ordem Paranormal** ao criar a campanha. Tudo muda junto com o sistema:

- **Criação de ficha** em 8 passos (conceito, origem, classe, atributos no diagrama de hexágonos, perícias, rituais, equipamento e
  resumo) que seguem a ordem do livro. Combatente, Especialista, Ocultista e o Sobrevivente do suplemento (por estágios).
- **Agente aleatório**: na aba Ficha, "Aleatório" sorteia um agente completo e válido (atributos pela classe, origem pela
  Tabela 1.1 em 2d20, perícias, rituais de 1º círculo e equipamento de Recruta) e abre o resumo para conferir. O Mestre
  escolhe ali para quem é a ficha (um jogador ou ele mesmo, como NPC) e o NEX inicial. Depois, em "Joga com", o Mestre passa
  qualquer ficha para um jogador ou a guarda como NPC; os tokens dela vão junto.
- **Ficha** com o diagrama de hexágonos do livro (AGI, FOR, INT, PRE, VIG; tocar num hexágono rola o teste), Vida, Esforço e Sanidade em barras com os símbolos (coração, raio e olho em hexágono), Defesa, carga, DT dos rituais, as 28
  perícias com graus de treinamento, armas e proteções com modificações, poderes, rituais, inventário por categoria,
  progressão de NEX (com as escolhas a fazer) e estágios do Sobrevivente. Depois de criada a ficha, **só o Mestre sobe
  ou desce o NEX** (na própria ficha ou em "+5% de NEX" na aba Mestre); o app recusa a mudança vinda do jogador.
- **Mesa**: testes de d20 (atributo = quantidade de dados, fica o melhor; atributo 0 rola dois e fica o pior), ataque
  contra a Defesa com crítico pela margem de ameaça e multiplicador, bônus e penalidades de situação (flanco,
  cobertura, à distância contra adjacente), gasto de PE, conjurar rituais com a DT e o limite de PE por turno,
  iniciativa, condições automáticas (Morrendo, Machucado, Enlouquecendo, Perturbado) e dano Mental na Sanidade.
- **Perícias** da ficha em tabela: nome inteiro, atributo, dados, bônus, **Treino** (0, +5, +10, +15) e **Outros**
  (bônus que o jogador anota à mão).
- **Homebrew**: aba com o conteúdo feito pela comunidade, separado do Livro. Hoje tem 56 rituais (vistos nas
  campanhas e fora do livro, adaptados da wiki de Ordem Paranormal) e 33 criaturas (Comunidade, Culto da
  Criação, Toca dos Monstros, Marcas Fragmentadas e extras), com fonte e crédito do autor. Elas também aparecem na aba Mestre
  com a marca **Homebrew** (as do livro levam a marca **Livro**) e têm filtro próprio. Veja "Como adicionar homebrew".
  O **Mestre edita** qualquer item na própria aba (inclusive a fonte e o autor), **cria** ameaças, rituais, poderes e itens,
  **esconde** o que a mesa não usa (e traz de volta em "Sobre"), volta um item editado **ao original**, **exporta** tudo
  num arquivo e **importa** o arquivo de outra mesa (mostra antes o que é novo e o que muda). Vale para o grupo inteiro,
  em todas as campanhas. Rituais e poderes homebrew entram nas listas da ficha com a marca Homebrew.
- **Livro** do jogo (regras resumidas, origens, classes, perícias, poderes, rituais, armas, proteções, equipamento,
  condições e **ameaças**) com busca. Cada ameaça traz a descrição, atributos, defesas, ataques, habilidades com o texto
  completo, as perícias e o Enigma de Medo (quando o livro dá um). O texto foi tirado dos PDFs com `tools/threats_text.py`
  (a versão 1.5.0 corrigiu as habilidades cortadas no meio da frase e completou Estrangeiro, Anfitrião, Rascunho,
  Descontrolado e Predador Sofisticado; o Anfitrião não tem texto de descrição no livro).
- **Grimório**: aba para **pesquisar** rituais (com o símbolo de cada um), poderes, habilidades de classe, trilhas,
  itens da mesa e origens, com filtro por elemento e círculo. **Qualquer jogador pode criar** um **ritual**, uma **habilidade** (de uma
  classe, ganha num NEX ou sempre), um **poder** (geral, paranormal ou de classe) ou um **item** (equipamento, arma com
  dano, crítico, alcance e tipo, ou proteção com Defesa; aprovado, entra no Livro e em "Adicionar do livro" da ficha): a criação fica
  *pendente* até o **Mestre aprovar** (painel "Aprovações pendentes" na aba Mestre, com selo de quantas há). Depois de
  aprovada entra no sistema da campanha (Grimório, Livro, ficha e escolhas; uma habilidade aprovada passa a valer para
  todo agente daquela classe ao chegar no NEX escolhido). Se a criação trouxe um **elemento novo**,
  ele passa a existir na mesa quando o Mestre aprova. O Mestre também pode recusar com um motivo; o autor edita e reenvia.
- **Mestre**: 93 ameaças do livro e do suplemento (VD, PV, Defesa, ataques) em cartões com o **banner do elemento** e a
  **imagem da criatura** (relíquias e a Degolificada têm banner próprio; o da Degolificada vale para criaturas de Medo).
  A imagem vira o **token** no mapa; para as que não têm, o Mestre escolhe uma ("Imagem") e, até lá, o token é o desenho
  de sempre. Imagens e banners vêm do pacote em `tools/threats_art.py`. "Nova ameaça" cria ou ajusta,
  montador de encontro com a conta de equilíbrio por VD, gerador de missões guiado pelo elemento (enredo, clima, pistas, ameaças e rituais dele, ou um caso do mundo real sem elemento), que manda o resultado para o Diário
  e agentes da mesa (+5% de NEX, PP).
  O formulário da criatura da mesa tem **Imagem da criatura** (trocar ou tirar; vira o token no mapa), e trocar o **elemento** troca também o banner e a cor do cartão, mesmo numa cópia de uma ameaça com banner próprio. O elemento novo criado dentro de um ritual ou poder também aceita imagem e banner.
- **Co-mestres**: ao criar (ou editar) uma campanha e marcar os co-mestres dela, o Mestre escolhe o que só ele faz e
  quer liberar para eles: **editar a campanha** (nome, descrição e quem joga), **escolher os co-mestres**, **apagar a
  campanha** e **mudar o homebrew do grupo**. Mestrar a mesa (mapa, cenas, fichas, diário, combate, pedir testes,
  aprovar criações) eles sempre podem. Declarar quem é co-mestre do servidor continua só com o Mestre.
- **Menu flutuante da mesa (Mestre)**: além do ambiente (névoa de guerra e membrana, que agora ficam só aqui), tem
  **Pedir teste** (a todos, a um jogador ou a vários; fica só aqui, em todos os sistemas) e **Sanidade e interlúdio**
  (efeito de insanidade, dormir e relaxar), para todos ou para os agentes escolhidos. O pedido mostra a **fila** de quem já
  rolou (com o resultado) e de quem falta, e pode ser um **teste oposto**: uma ameaça do mapa rola o teste dela ao enviar
  e o total vira a DT. Não há empate: o Mestre diz quem age (os agentes ou a ameaça) e quem age vence o empate.
- **Ações rápidas da ameaça (Mestre)**: clicar numa ameaça no mapa abre um menu ao lado do token para dar dano ou curar,
  escolher o alvo e atacar, ligar condições e rolar Percepção, Fortitude, Reflexos e Vontade, sem abrir a ficha.
- **Rolagens de tinta**: o registro da mesa mostra cada teste e ataque como uma ficha do livro: d20 em hexágono, o dado
  que valeu em destaque, total em círculo e carimbo (Sucesso, Falha, Acertou, Errou, Crítico), com botão de aplicar dano.
- **Conjurar**: janela com símbolo, DT, formas (Padrão, Discente, Verdadeiro), custo em PE com barra do que sobra, limite
  por turno e aviso de círculo. O ritual conjurado vira um cartão no registro, com botão de resistir.
- **Mestre**: agentes do grupo em cartões compactos de PV, PE e Sanidade; **ameaças da mesa** (copie uma do livro e ajuste
  PV, Defesa, ataques e habilidades, ou crie do zero) ficam na lista e entram no mapa como as do livro.
- **Investigação**: aba com quadro de cortiça. O Mestre cria pistas (pessoa, local, objeto, documento, testemunho, símbolo),
  liga umas às outras com fios, e deixa ocultas, reveladas ou trancadas por um teste. Quando o jogador passa no teste a
  pista é revelada sozinha e vai para o Diário. O Mestre **arrasta os cartões** para organizar o quadro (no celular, segura o cartão
  um instante e arrasta) e todos veem cada cartão onde ele deixou; "Arrumar quadro" refaz as colunas. A pista oculta tem papel
  próprio com o carimbo "Só você vê".
  O quadro tem **pan e zoom como o mapa da mesa**: arraste o fundo para mover, use a roda do mouse (ou a pinça no celular)
  para dar zoom e o botão de enquadrar para ver tudo. Os cartões ficam no mesmo lugar em qualquer tela (não amontoam ao
  diminuir a janela). Os jogadores veem a aba e todos os quadros que o Mestre não escondeu, mesmo vazios, e sempre voltam a eles.
  A cena pode ter **vários quadros** (Mansão, Cidade, Suspeitos…): o Mestre cria, renomeia, escolhe quais os jogadores veem e
  chama todos para um quadro. Cada **tipo de pista tem campos próprios** (Pessoa: relação com o caso e onde achar; Objeto: quem
  tinha, onde foi achado e para que serve; Testemunho: quem falou e quão confiável é; etc.). Uma pista revelada pode ter uma
  **camada extra** que só abre com um teste ("Aprofundar"). Os **fios têm rótulo e cor** (ex.: "suspeita" em dourado) e cartões
  com o mesmo **grupo** ficam numa faixa com nome que o Mestre arrasta inteira.
  **Novidades da 1.6.14**: "Chamar todos ao quadro" leva os jogadores também **à mesma região e zoom** que o Mestre está vendo;
  cada quadro pode ter uma **imagem de fundo** no lugar da cortiça (botão "Fundo"); cartões revelados ganham o selo **Novo** até o
  jogador abri-los ("Marcar tudo como visto" tira todos); o Mestre solta **notas** (post-its) no quadro; os fios podem ter **seta** e
  **espessura** (fino, normal, grosso); há **busca e filtro** por tipo e estado (o que não combina fica apagado), um **minimapa**
  (clique ou arraste nele para navegar) e **Desfazer** (Ctrl+Z) para os movimentos de cartões.
  **Mais espaço para o quadro**: "Minimizar" encolhe o painel de cima numa faixa fina (fica guardado no aparelho) e "Tela cheia"
  deixa só o quadro na tela (Esc, o botão ou o voltar do Android saem).
  **1.6.18**: todas as salas (servidor e DMs) usam a mesma lista de servidores de sinal (`renderer/relays.js`). Antes, quem tinha
  amigos nas DMs ia para outros servidores de sinal e não achava quem não tinha. Quando está sozinho, a barra mostra quantos
  estão conectados (`sinal X/Y`) e o estado do TURN.
  Cada **jogador** pode **anotar** qualquer pista que vê (papel amarelo no cartão) e **ligar** pistas com fios próprios,
  tracejados, com rótulo e cor. Os outros jogadores não veem; o Mestre escolhe se quer ver ("Anotações dos jogadores": de
  todos ou de um jogador). Como o resto do app, é escondido só na tela.
- **Efeitos automáticos**: origem, poderes e trilha que mudam números da ficha (PV, PE e SAN máximos, Defesa, deslocamento, RD,
  limite de PE, perícias de resistência, dano de arma por tipo, margem de ameaça) entram na conta sozinhos. A aba Habilidades tem uma
  chave geral e uma chave por efeito, mostra o que cada um muda e de onde vem; a ficha e a rolagem do ataque também dizem a origem do bônus.
- **Vantagem e desvantagem**: o painel "Próxima rolagem" troca dado extra e dado a menos por Vantagem (+1d20) e Desvantagem (−1d20).
- **Tirar a ficha do mapa**: o dono da ficha e o Mestre têm o botão **Tirar do mapa** no painel de ações (e o Mestre também na aba Mestre); dá para pôr de novo depois.
- **Minhas criações (Mestre)**: o Mestre vê aqui tudo o que a mesa criou (rituais, poderes, habilidades e **elementos**), inclusive o que um jogador propôs e ele aprovou, e pode **editar ou apagar a qualquer hora**. Rituais e elementos têm o botão **Adicionar imagem** direto no cartão. O Mestre também cria elementos do zero (nome, cor, imagem e **banner das ameaças**: a faixa de fundo do cartão das ameaças desse elemento; sem banner, o cartão usa o fundo neutro com a cor do elemento). Elementos têm os botões **Adicionar imagem** e **Adicionar banner** direto no cartão. O Grimório filtra habilidades e trilhas por **classe** e os poderes por **sem paranormais / só paranormais**.
- **Símbolo nos rituais criados**: envie uma imagem ao propor um ritual no Grimório; aparece na ficha, ao conjurar e no registro.
- **Elementos de fábrica**: além dos cinco do livro, toda campanha já traz as quatro uniões (Transmissão, Intenção, Assombração
  e Contemplação) para rituais, poderes, ameaças, filtros e gerador de missões. Se a mesa criar um elemento com o mesmo nome, vale o
  da mesa. (`UNIOES` em `renderer/rpg/op/rules.js`)
- **Tema de elemento**: no botão **Tema**, ao lado do nome da campanha na mesa, ou em **Editar campanha**, o Mestre escolhe um dos nove (Sangue, Morte, Conhecimento, Energia, Medo,
  Transmissão, Intenção, Assombração, Contemplação) ou o visual padrão. Mudam o fundo, o papel, a cor, o símbolo e a letra dos
  títulos, na hora, para todos da mesa. O tema vai junto no backup. O Ordem 2 tem os mesmos
  temas, mais o visual do Ordem 1, e sem tema fica com o visual próprio dele. O Ordem 1 também
  tem o tema "Ordem 2", escuro e dourado. (`renderer/temas.css`, `renderer/rpg/op/temas.js`;
  fundos e símbolos: `tools/temas_elementos.py`)
- **Sigilos e estilos de texto**: nas pistas, notas, anotações dos jogadores e textos do Diário, selecione um trecho e toque em
  **Sigilos** (A a Z e `. , ? ! : ;`), **Estrangeiro** (A a Z e 0 a 9) ou num estilo de elemento. O texto fica guardado como foi
  digitado, entre marcas como `[sigilo]…[/sigilo]`, e continua editável; o segundo toque tira a marca. O Mestre lê a tradução
  passando o mouse. As fontes são geradas por `tools/alfabetos.py`. (`renderer/rpg/marcas.js`)
- **Visual próprio**: ao entrar numa campanha de Ordem Paranormal a mesa troca para o estilo do pacote (papel, tinta,
  vermelho-sangue, fontes Special Elite / Permanent Marker / Tenor Sans / Oswald / Crimson Pro, cores dos cinco
  elementos). O cartão da campanha no lobby e a janela de nova campanha também mostram esse estilo.

**Dados e imagens**: vêm do *Ordem Paranormal – Pacote 1* enviado pelo dono da mesa (`renderer/rpg-op.json`: 98 rituais
com texto completo, 30 poderes paranormais, poderes gerais e de classe, 27 trilhas, 46 origens, 93 ameaças; imagens em
`renderer/rpg-op/`). As fontes **não ficam no repositório**: `scripts/fetch-fonts.mjs` baixa os arquivos na hora do
build (`npm run build:ui`) para `renderer/rpg-op/fonts/`; sem internet o app usa fontes parecidas do sistema.
Os livros têm direitos reservados ("proibida a reprodução"): use só entre a sua mesa e, se o repositório for público,
considere deixá-lo **privado** depois de publicar a versão (o app só precisa de repositório público para checar
atualizações).

Na ficha do Ordem 2, a arte do meio aparece sem a margem transparente do arquivo. (`renderer/rpg/op2/arte.js`)

A aba **Livro** do Ordem 2 rola a página inteira e tem um índice por capítulo (faixa no alto, no celular) e busca sem acento,
que também procura dentro das tabelas. (`renderer/rpg/op2/livro.js`)

**Personagem do Ordem 2.** "Novo personagem" monta a ficha em três escolhas (perfil, vocação e ocupação) e o quadro de nível soma PV e PD pela
natureza, muda o patamar, faz a vocação crescer e conta os passos de perícia. Vale só para fichas criadas assim: as
de antes e as prontas ficam como estavam. Poderes gerais e especializações não saíram no playtest e ficam como anotação. (`renderer/rpg/op2/criacao.js`, `renderer/rpg/op2/criacao-tela.js`)

**RA, RB e "Outra ação" nos desafios do Ordem 2.** Cada escolha mostra se usa a rolagem alta ou a baixa e o que acontece ao passar e ao falhar. Em
"Outra ação" o jogador escreve o que quer fazer e o turno fica aberto até o Mestre dar vantagem, penalidade ou só passar o turno.
(`renderer/rpg/op2/outra.js`)

No Ordem 2, o botão **Aparência** (em Desafios e em Investigação) liga e desliga, em cada aparelho, as melhorias visuais:
dados desenhados, cores e giro dos dados, ilustração dos desafios, aviso de quem falta agir, regra recolhida, o próprio
cartão primeiro, mural, passo a passo, contador de pistas e medidor de sobrecarga. (`renderer/rpg/op2/visual.js`, `dados.js`)

**Encerrar investigação** fecha o quadro para os jogadores; quem já tem pistas continua podendo ler. Dá para reabrir na mesma rodada, abrir
outro local (o seletor de local faz o mesmo que o botão da aba Missão) ou **Preparar** um local só na tela do Mestre.

A aba **Missão** é só do Mestre e se edita inteira em **Editar a missão**: passos, textos, imagens, áudios, músicas, cenas, investigações, desafios,
criaturas, contadores e arsenal, salvos sozinhos. Para montar uma do zero, use **Missões prontas > Montar a minha missão**, ou o botão da
aba Mestre em uma campanha que já existe. Depois, **Exportar como missão pronta** gera o arquivo. (`renderer/rpg/missao-editor.js`)

**Ficha da criatura (Ordem 2, só o Mestre).** Habilidades com botões que rolam testes e danos, fases da luta com dado extra automático e
tipos de dano que passam pela RD. Abre na aba Missão, na mesa com a criatura selecionada ou em **Mestre > Fichas das criaturas**.

**Missões prontas no Ordem Paranormal (Ordem 1).** Tudo acima vale também nele: a aba Missão, montar, exportar e importar, com arsenal
nas regras da ficha (categoria, dano, defesa). No quadro de investigação, o botão **Ponto de investigação** cria um cartão com o quadro
detalhado: perícias, DTs, o que se descobre, contexto, imagens e notas do Mestre. A chave **Quadro de pistas | Investigação** alterna entre
os cartões e a tela detalhada. O jogador vê só as perícias e rola uma vez em cada; o Mestre vê quem alcançou e decide mostrar, segurar ou
revelar sem teste. Na missão, cada bloco de investigação escolhe o quadro e em qual das duas telas abre. (`renderer/rpg/op/pontos.js`)

**Atualizar uma campanha começada.** Em **Editar a missão > Atualizar por um pacote**, o roteiro e as fichas das criaturas recebem a versão
nova. Personagens, itens, pistas, PV e o andamento ficam como estão.

No quadro da investigação, uma faixa no alto de cada cartão diz ao Mestre se os jogadores o veem (verde) ou não (cinza), e um clique
troca. Mostrar uma pista ou imagem de um cartão escondido mostra o cartão também. O cabeçalho recolhe e abre cada cartão, e há
**Recolher todos**; no Compêndio, as seções recolhem do mesmo jeito. Isso vale só para o aparelho de cada um. (`renderer/rpg/op2/dobras.js`)

A investigação do Ordem 2 anda por rodadas: cada um escolhe um ponto e uma perícia, depois observa ou examina, e o Mestre age
por último. O Vigilante age quando quiser. (`invRound` em `renderer/rpg/op2/mec.js`)

Quem decide o que aparece no quadro é o Mestre. O jogador vê só as perícias que pode usar, nunca as DTs. Quando alguém
alcança uma pista, ela entra em **Esperando você**, e o Mestre mostra só a quem alcançou, mostra a todos ou segura. Ele também
pode revelar qualquer linha sem teste, esconder de novo e trancar uma linha até o grupo saber de algo ("Só depois de...").
Cada ponto pode ter **ferramentas** do Compêndio, imagens (com um olho para mostrar ou esconder) e imagem ou áudio junto da
pista; o botão **Imagem** prende uma imagem solta no quadro. (`renderer/rpg/op2/quadro.js`)

Nos desafios em que o Mestre também age (Furtividade, Furtividade simples e Perseguição), o Vigilante pode clicar em
**Aguardar**, ver o que acontece e só então usar a ação da rodada, mesmo depois da fase do algoz. O Mestre vê quem está
aguardando e recebe um aviso se seguir para a próxima rodada antes disso.

Testes: `npm run test:op` e `npm run test:temas`.

### Assimilação

O **Assimilação** (sobrevivência num mundo retomado pela natureza) é um sistema da mesa: ao criar a campanha, escolha "Assimilação".
O texto das regras é resumo com palavras nossas e os desenhos são nossos; o livro completo continua necessário.

- **Ficha**: assistente em cinco passos, Instintos, Conhecimentos e Práticas, Saúde em níveis, Cabo de Guerra entre Determinação e Assimilação,
  características, inventário e experiência.
- **Testes**: dados com Sucesso, Adaptação e Pressão. A pessoa escolhe quais manter e, em conflito, em que objetivo investir.
- **Mutações**: as cartas evolutivas, adaptativas, inoportunas e singulares, com sorteio e compra depois do teste de Assimilação.
- **Conflito**: objetivos, ameaças ligadas ao mapa e ativações do Mestre. **Refúgio**: reservas, obras, região e passagem da semana.
- **Mestre**: pedido de teste, dano, cartas de evento e ideias rápidas (estas criadas por nós).
- **Mesa igual à do Ordem 1 e 2**: névoa por jogador, neblina, paredes e portas, voz por proximidade, "Mostrar na tela", alucinação, relógio,
  menu rápido da criatura, descanso na barra do mapa, quadro de pistas e pontos de investigação, aba Missão e arsenal. Aqui a neblina é só clima,
  e o que há de Sanidade, rituais e membrana no Ordem não existe.
- Código em `renderer/rpg/assim/` (contas em `rules.js`), dados em `renderer/rpg-assim.json`, visual em `renderer/assim.css`.
  O conflito e o refúgio ficam no registro `rpgs` da campanha.
- Temas: sete para a campanha (`TEMAS_ASSIM`, em `renderer/rpg/op/temas.js`) e oito em **Aparência**, para o app inteiro (`TEMAS_ASSIM_APP`).
- Todos na mesa precisam da 1.6.46 ou mais nova. Teste: `npm run test:assim`.

### Tenebra

O **Tenebra** (campanhas na Baía-Estilhaço de 2326) é um sistema com página própria: ficha, Mesa do Mestre, tabuleiro 3D,
mapa das cidades, gangue, geradores e trilha ficam todos nela, e a página ocupa a mesa inteira.

- `renderer/rpg-tenebra/`: a página. `index.html`, `tenebra.css`, `tenebra.js`, `som.js` e `m3d/` são gerados; `ponte.js` e
  `mesa.css` são escritos à mão e ligam a página ao RPGzitos.
- Para trocar a página por uma versão nova: `node scripts/importar-tenebra.mjs <pasta com o index.html>`. Se algum trecho que
  precisa ser adaptado mudou, o script para e diz qual.
- Os dados são registros `rpgt`, um por documento (`renderer/rpg/tenebra/dados.js`). Documentos do Mestre, de cada jogador e da
  mesa têm permissões separadas; as imagens viram arquivos do grupo.
- Acesso dos jogadores (fechada, só fichas, aberta, fichas travadas) e exportar ou importar campanha valem como nos outros sistemas.
- **Mostrar para os jogadores** (Mesa do Mestre e topo da mesa): imagem, vídeo, item, áudio do computador, som do soundboard, frase ou
  susto, para todos ou só para alguns. São as janelas dos outros sistemas (`tela.js` e `aluc.js`); a trilha da página para enquanto
  um vídeo ou áudio do Mestre toca.
- **Suas músicas** (Mesa do Mestre, trilha do tabuleiro e topo da mesa): o Mestre junta até 20 arquivos do computador e toca, troca ou para,
  sem o bot. É a mesma trilha das missões prontas (`missoes.js`); a música gerada pela página dá lugar a ela, e os sons de ambiente se misturam.
- Os 11 temas de cor da página também estão em **Aparência** (`TEMAS_TENEBRA`, em `renderer/temas-app.js`), para o app inteiro.
- Todos na mesa precisam da 1.6.43 ou mais nova. Teste: `npm run test:tenebra`.

### Acrescentar outro sistema de RPG

Os sistemas ficam registrados em [`renderer/rpg/systems.js`](renderer/rpg/systems.js). Hoje existem o **d2Trinities V1.2**
(`renderer/rpg-data.json` e `renderer/rpg/rules.js`) e a **Ordem Paranormal** (`renderer/rpg-op.json` e
`renderer/rpg/op/`, veja abaixo). Para trazer outro livro:

1. Ponha o compêndio dele em `renderer/rpg-<nome>.json` e liste o arquivo em `build.files` do `package.json`.
2. Escreva as regras (rolagens, ficha, defesas) num módulo ao lado de `rules.js`, com uma função que limpa a ficha.
3. Registre o sistema em `SYSTEMS` (nome, arquivo de dados, abas e o que ele sabe fazer). A mesa (mapa, cenas, névoa),
   o diário, o backup e a lista de campanhas já funcionam para qualquer sistema; ele aparece sozinho na criação da
   campanha. As abas `ficha`, `livro` e `mestre` do d2Trinities são específicas dele: um sistema novo traz as suas.

As contas da mesa têm testes: `npm run test:rpg`.

## Personalização

Tudo em **Configurações** (engrenagem embaixo à esquerda):

- **Perfil**: avatar e banner (GIF animado funciona), pronomes, status com emoji, "sobre mim", cor, degradê,
  fonte e efeito do nome, cores do cartão de perfil, decoração do avatar e efeito de partículas. Os amigos veem
  tudo ao clicar em você.
- **Imagens no chat da call e no privado**: clipe ao lado do campo, colar (Ctrl+V) ou arrastar, até 25 MB por arquivo e 10 por mensagem. No privado o arquivo passa só pela sala da conversa (`renderer/dm.js`) e, ao apagar a mensagem, sai do disco dos dois.
- **Aparência**: 9 temas e os 9 **temas do RPG** (os elementos de Ordem Paranormal, com fundo, símbolo e letra, em `renderer/temas-app.js`), os 11 **temas do Tenebra**, os 8 **temas do Assimilação**, cor de destaque, imagem/GIF de fundo com transparência, tamanho e fonte do texto,
  cantos, mensagens compactas e menos animações.
- **Plugins**: plugins embutidos que ligam e desligam na hora (mensagens apagadas, volume até 300%, zoom nas
  imagens, clique duplo, digitação silenciosa, tempo de call…).
- **Temas e CSS**: importa temas `.theme.css` e tem um CSS rápido que aplica enquanto você digita.

Plugins e temas feitos para o Discord (Vencord/BetterDiscord) **não funcionam aqui**: eles mexem no código e nas
classes internas do Discord. O formato é o mesmo, então dá para adaptar.

### Fazer um tema

Um `.theme.css` com cabeçalho no estilo do BetterDiscord. As cores do app são variáveis CSS:

```css
/**
 * @name Meu tema
 * @author Você
 * @description Rosa com fundo escuro
 * @version 1.0.0
 */
:root {
  --accent: #ff4fa3;
  --bg: #120d10;
  --panel: #1a1317;
  --panel-2: #22181e;
}
```

Variáveis: `--bg`, `--panel`, `--panel-2`, `--panel-3`, `--line`, `--text`, `--muted`, `--faint`, `--input`,
`--code`, `--accent`, `--accent-2`, `--on-accent`, `--green`, `--red`.

### Fazer um plugin

Um `.plugin.js` com o mesmo cabeçalho e `module.exports = class { start() {} stop() {} }`.
O exemplo completo está em [`examples/exemplo.plugin.js`](examples/exemplo.plugin.js). A API fica em `rpgzitos`:

| Função | O que faz |
|---|---|
| `rpgzitos.me()` | `{ id, name, color }` |
| `rpgzitos.channel()` | canal aberto: `{ id, name, type }` |
| `rpgzitos.friends()` | amigos online: `[{ id, name, inCall }]` |
| `rpgzitos.send(texto, canal?)` | manda mensagem (no canal aberto ou no chat da call) |
| `rpgzitos.messages(canal?)` | mensagens do canal |
| `rpgzitos.onMessage(fn)` | chamada a cada mensagem nova: `{ id, channel, author, authorId, text, mine, bot, time }` |
| `rpgzitos.on('join' \| 'leave', fn)` | alguém entrou/saiu da sua call |
| `rpgzitos.command(nome, descrição, fn)` | cria `/nome` no chat; `fn(argumento)` pode devolver um texto que só você vê |
| `rpgzitos.addCSS(id, css)` / `rpgzitos.removeCSS(id)` | CSS do plugin |
| `rpgzitos.storage.get(chave, padrão)` / `.set(chave, valor)` | dados do plugin, só neste PC |
| `rpgzitos.toast(texto)` | aviso rápido na tela |

Tudo o que o plugin registra é desfeito sozinho quando ele é desligado. **Plugins rodam com acesso total ao
app: só instale de quem você confia.**

## Login com Google (opcional)

Quem quiser entra com a conta Google: o app usa o nome e a foto, e os amigos veem um selo azul
(o app de cada um confere a assinatura do Google, então ninguém consegue fingir ser outra conta).
Quem não quiser continua entrando só com um nome.

Para ligar o botão, o dono do repositório cria um cliente OAuth uma vez:

1. Em [console.cloud.google.com](https://console.cloud.google.com/), crie um projeto (ex.: `RPGzitos`).
2. **APIs e serviços → Tela de consentimento OAuth** (ou "Google Auth Platform"): tipo **Externo**, nome `RPGzitos`,
   seu e-mail como suporte. Escopos: só os padrão (`openid`, `email`, `profile`). Depois clique em **Publicar app**
   (com esses escopos não precisa de verificação do Google). Se preferir deixar em teste, adicione o Gmail de cada amigo
   em "Usuários de teste".
3. **Credenciais → Criar credenciais → ID do cliente OAuth → App para computador**. Copie o ID e a chave secreta.
4. No GitHub, em **Settings → Secrets and variables → Actions**, crie `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.

A próxima versão publicada já sai com o botão "Entrar com Google". Para testar no modo de desenvolvimento,
defina as variáveis de ambiente `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` antes do `npm start`.

## Desenvolvimento

```bash
npm install
npm start
```

Para testar dois "amigos" no mesmo PC, abra um segundo terminal com `$env:RPGZITOS_PROFILE='2'; npx electron .`.

### App Android

O app Android usa a mesma interface (`renderer/`) dentro do Capacitor. `mobile/bridge.js` faz no celular o papel do
`main.js`/`preload.js` (busca no YouTube, atualização, convite por link, serviço "Na call"). O APK **não** é mais montado
na Release (job `android` desativado em `.github/workflows/release.yml`, com `if: false`). Para montar localmente precisa do Android Studio:

```bash
npm run build:mobile
npx cap open android
```

A assinatura usa a chave dos secrets `ANDROID_KEYSTORE_B64` e `ANDROID_KEYSTORE_PASSWORD`. Ela tem que ser sempre a
mesma; se trocar, quem já tem o app precisa desinstalar e instalar de novo.

### Publicar uma versão nova

```bash
npm run release
```

Isso sobe a versão (1.0.0 → 1.0.1), cria a tag e envia para o GitHub. O workflow
`.github/workflows/release.yml` monta o instalador do Windows e o AppImage do Linux e publica a Release; os apps instalados se atualizam sozinhos.
Para testar só o Linux sem publicar nada, rode o workflow **Release** à mão (aba Actions → Run workflow): o AppImage fica em *Artifacts*.

## Créditos

- Supressão de ruído: [DeepFilterNet3](https://github.com/Rikorose/DeepFilterNet) (MIT/Apache-2.0) via
  [@workadventure/noise-suppression](https://github.com/workadventure/noise-suppression) (MIT);
  RNNoise via [@sapphi-red/web-noise-suppressor](https://github.com/sapphi-red/web-noise-suppressor) (MIT).

## Como adicionar homebrew (Ordem Paranormal)

O conteúdo da comunidade fica em `renderer/rpg-op-homebrew.json`, separado dos livros (`renderer/rpg-op.json`):

```json
{
  "fontes": { "Comunidade": {}, "Toca dos Monstros": {} },
  "ameacas": [ { "id": "hw-wendigo", "n": "Wendigo", "fonte": "Toca dos Monstros", "autor": { "n": "Nome", "link": "https://..." }, "...": "..." } ],
  "rituais": [], "poderes": [], "itens": []
}
```

- **Ameaças** usam o mesmo formato das do livro (`n`, `el`, `vd`, `def`, `pv`, `at`, `atk`, `hab`, `x` para a descrição,
  `enig` para o Enigma de Medo, `img`/`art` para as imagens em `renderer/rpg-op/homebrew/`), com `id` começando em `hw-`,
  `fonte` (aparece como grupo) e `autor` opcional. Extras aceitos: `el2` (elementos secundários), `per` (perícias extras)
  e `sent` (sentidos).
- **Rituais** (`ci`, `el`, `ex`, `al`, `tg`, `du`, `re`, `dis`, `ver`, `x`, `img` opcional: lista de caminhos em
  `renderer/rpg-op/homebrew/`), **poderes** (`el` = `geral` ou o elemento, `req`,
  `x`) e **itens** (`tipo`, `cat`, `e`, `df`, `x`) aparecem na aba Homebrew; o Mestre vê as quatro listas mesmo vazias.
- **Pelo app**: o Mestre (dono do grupo) cria, edita e esconde itens na aba Homebrew. Cada mudança é um registro
  `rpgx:hb:<lista>:<id>` do grupo, que vai por cima do arquivo e chega a todos. "Exportar" baixa tudo neste mesmo formato
  (com as mudanças); "Importar" lê o arquivo de outra mesa e grava só o que é novo ou diferente.
- **Símbolo de ritual**: o Mestre envia a imagem no formulário do ritual. No arquivo exportado ela vai em `simbolo` (uma imagem
  `data:` de até 400 mil caracteres); ao importar, o app guarda a imagem no grupo. Os 26 símbolos que vêm no pacote (`ritual-*.webp`)
  são da wiki de Ordem Paranormal, que não indica licença para eles: os direitos são dos autores.
- Os rituais da fonte "Wiki Ordem Paranormal" são texto adaptado de
  [Rituais](https://ordemparanormal.fandom.com/wiki/Rituais), sob CC BY-SA. A última linha de cada um diz o que veio da wiki e o
  que é sugestão de regra.
- Para importar do formato do site (o pacote `ameacas.json` + `img/`), rode `python3 tools/homebrew_import.py <pasta>`:
  ele pega só as criaturas que não estão nos livros, converte a ficha e reduz as imagens. Rodar de novo atualiza.
