# RPGzitos Studio

Escreva a ideia de uma missão e receba cenas (arte, mapa e texto para ler), personagens com retrato, ameaças, pistas, e três
músicas. Tudo é gerado no computador, por regras, a partir do que já existe no RPGzitos: ameaças,
rituais, origens, criaturas, símbolos e ilustrações. Não usa internet, chave nem serviço pago.
No PC, o aplicativo também cria artes com uma IA local e aprende o estilo das suas imagens.

## Usar

```bash
npm ci --ignore-scripts
npm run estudio        # cria estudio/dist/RPGzitos-Studio.html
```

Abra o `RPGzitos-Studio.html` com dois cliques. As missões ficam guardadas no navegador. Nele, Criar arte e Treinar IA só
mostram exemplos: a IA de verdade precisa do aplicativo de PC.

## Aplicativo de PC

```bash
npm run estudio:pc && npx electron estudio/desktop/dist/app   # abrir
npm run estudio:pc -- --instalador                            # RPGzitos-Studio-Setup-*.exe (no Windows)
```

O workflow **Studio** monta o instalador em cada pull request que mexe aqui; ele fica em Artifacts. É um aplicativo separado do
RPGzitos: outra pasta de dados (`%LOCALAPPDATA%\RPGzitos Studio`), outro instalador e outro canal de atualização.

- **Primeiro uso:** em Criar arte, **Instalar a IA**. O [uv](https://github.com/astral-sh/uv) que vem no instalador baixa o
  Python e as bibliotecas. Os modelos vêm na primeira arte e no primeiro treino. Ao todo, conte com 45 GB.
- **Placa:** NVIDIA com 8 GB ou mais. O texto e o desenhista passam pela placa um de cada vez. Com menos de 15 GB, os pesos ficam em 8 bits (`leve.py`), metade da memória e arte quase igual. No Windows, a memória que falta transborda sem aviso para a do computador e tudo fica muito lento: por isso há um teto (`Motor.teto`).
- **Modelo:** FLUX.2 [klein] 4B, licença Apache 2.0. O treino (LoRA) é feito na versão Base e vale nas duas qualidades.
- **Músicas:** ACE-Step 1.5 turbo, licença MIT. O pedido sai de `pedido-musica.js` (elemento, clima e controles) e é o mesmo texto
  usado no treino. Cada elemento vira um treino. A tela pede confirmação de que a pessoa pode treinar com aqueles arquivos.
- **Tema e música de base:** o áudio vira um desenho de melodia e ritmo (peças `audio_tokenizer` do ACE-Step) que a IA segue nos primeiros
  passos e depois solta. O tema entra em alguns pontos da trilha; a música de base, do começo ao fim. O tema viaja dentro do treino exportado.
  Com tema, a trilha é feita em duas passadas (`REFAZER` em `motor_musica.py`): a melodia é posta por cima da primeira, volta um pouco de
  ruído e os últimos passos a refazem com os instrumentos da trilha. A influência escolhe quanto é refeito.
- **Criar tudo com IA:** `producao.js` lista o que falta na missão e manda as artes num lote só (`gerarLote`): os textos são lidos de
  uma vez, e cada imagem entra na missão quando fica pronta. As músicas vêm depois. Parar guarda o que já saiu.
- **Estilo da arte:** `estilos.js` guarda a escolha por sistema e por tipo (criatura, personagem, item, local). O estilo vai no pedido como texto
  e até duas imagens, no fim das referências (`exemplos` diz quantas). Sem escolha, o treino manda; sem treino, tudo em Ordem sai com o
  traço do livro (só as criaturas levam a folha de recortes), e o Ordem 2 usa o mesmo traço do Ordem.
- **Criaturas do livro:** `bestiario.js` descreve, com palavras próprias, a aparência de cada ameaça que tem arte. Servem de ponto de partida em
  Criar arte e em Criar ameaça, dão um traço às criaturas inventadas e formam a folha de estilo do elemento (as do próprio elemento vêm primeiro).
  Em Treinar IA > Criaturas, um botão põe todas na lista, já descritas. O treino feito com elas fica no PC: nunca no repositório, na Release ou na prévia.
- **Criatura da missão:** a missão usa uma ameaça que já existe ou inventa uma (`inventar`, em `ameacas.js`), com a força da que sairia sorteada.
  Para a arte vai só o que se vê (`vis`): sem um corpo concreto (lagarto, aranha, vulto), a IA desenha sempre um homem musculoso.
  Quem cita uma ameaça pelo nome recebe ela. A inventada fica guardada nas ameaças da pessoa.
- **Mapa de cima:** só com o texto, a IA inclina a vista. Em Criar arte, o mapa novo é pintado por cima de uma planta sorteada para o tipo de lugar
  (`guia`): paredes e portas ficam, móveis e piso seguem a descrição. No QUADRO, não escrever o que não pode sair (margem branca, perspectiva): atrai.
- **Itens:** `itens.js` cria itens normais, do equipamento do RPGzitos, e paranormais, inventados por elemento, na medida de cada sistema. A missão
  sai com dois de cada tipo pedido (`op.itens`), cada um ligado a uma cena. O item normal vai para a IA sem elemento; o paranormal leva a matéria
  dele (`OBJETO`, em `motor.py`).
- **Usar de novo:** na Biblioteca, qualquer imagem pode ser baixada, virar base ou estilo de outra arte, ou entrar na missão aberta.
- **Personagens:** cada um sai de corpo inteiro sobre fundo liso (`npc`) e do peito para cima (`busto`), a partir do recorte da cabeça e dos ombros do corpo inteiro (`cabeca` em `motor.py`). Os dois são recortados: `rec` vira o token e `busto` entra no hexágono da ficha, desenhado por `pintarFicha` em `tokens.js`.
- **Itens e criaturas:** também são recortados logo depois de criados. O arquivo baixado é PNG transparente, sem sobra em volta. A criatura também pode ser feita com fundo (`cenario` no pedido): ela sai dentro de um lugar, não é recortada e a imagem fica marcada com `cena`.
- **Mesmo rosto:** o retrato vai como imagem de referência do FLUX.2, reduzido para caber na placa. Até dois rostos por arte.
- **Recorte:** BiRefNet lite, licença MIT, no processador. O recorte fica em `rec`, ao lado da imagem original.
- **Animações:** na aba Animar, uma imagem vira um vídeo de 3 ou 5 segundos, sem som, em MP4 (serve no **Mostrar na tela** do RPGzitos). Modelo: Wan 2.2 I2V A14B
  em 4 passos (LightX2V), licença Apache 2.0, dois modelos de 15 GB em 8 bits. Não cabem numa placa de 8 GB: ficam no disco em 40 blocos e passam pela placa um de cada vez
  (`motor_video.py`); a memória livre do computador guarda o que já foi lido. A primeira animação baixa 42 GB. Se a placa encher, o quadro diminui e o motor tenta de novo.
  O modelo de 5B, menor, foi descartado por deformar as figuras. Tempo e memória na RTX 4060 ainda não foram medidos.
- **Estilos da animação:** semi-realista (padrão) e quadrinhos, em `animar.js`. Cada um tem um texto para a cena parada e outro para o movimento. A cena é desenhada
  pelo FLUX.2 com o personagem e a criatura como referência, e a pessoa confere a imagem antes de animar. A IA de vídeo acerta a ação, mas nem sempre o lado (direita ou esquerda).
- **Voz:** Qwen3-TTS, licença Apache 2.0. A descrição da pessoa inventa uma voz, e as falas seguintes repetem esse timbre. Não há campo para
  enviar a voz de alguém. Roda num Python separado (`python-voz`, `motor_voz.py`), instalado na primeira gravação: mais 18 GB livres.
- **Treinos:** um arquivo `.rpgtreino` por estilo (safetensors, que não carrega código). As imagens usadas não vão junto.
- **Atualização:** o app procura `latest.yml` na Release fixa `studio`, que deve ser marcada como **pré-lançamento**. Nunca use
  uma tag `v*` para o Studio: ela publica o RPGzitos.
- **Publicar:** troque `run` (número da execução aprovada do workflow Studio) e `versao` em `desktop/publicar.json`. O workflow **Publicar
  Studio** confere e envia o instalador para a Release `studio`. Aumente `versao` em `desktop/versao.json` antes, senão quem já instalou não recebe.
- **Botão no RPGzitos:** `studio.js`, na raiz, abre o Studio instalado ou leva ao instalador dessa Release.

## Partes da missão

| Arquivo | O que faz |
| --- | --- |
| `ambiente.js` | Planta do mapa com paredes, portas, luzes e névoa no formato da mesa. Em Criar tudo, a pessoa escolhe: **Paredes prontas** (a IA repinta por cima da planta) ou **Desenho livre** (paredes marcadas à mão) |
| `vivo.js` | Chuva, névoa, luz falhando e outros efeitos da apresentação |
| `documentos.js` | Transforma cada pista em carta, jornal, laudo, recibo e outros papéis, com a versão do Mestre e a dos jogadores. Trechos entre `[sigilo]` ou `[estrangeiro]` saem com os alfabetos de `renderer/rpg-op/alfabetos` |
| `elementos.js` | O que faz cada elemento ser ele mesmo: descrição, clima, rastro, criatura, habilidade e as palavras que o chamam. As quatro uniões também ficam aqui. `realidade` ("Sem elemento") tem as mesmas tabelas, mas fica fora de `ELEMENTOS` e só entra quando é escolhida |
| `jeito.js` | Como cada elemento muda a missão: causa, relato da testemunha, pistas com teste próprio, regra no confronto e desfecho. A chave `realidade` é a missão sem elemento |
| `ameacas.js` | Ficha, habilidades e pedido de arte a partir da descrição de uma criatura |
| `campanha.js` | Missões ligadas: lê o resumo da sessão, traz de volta quem sobrou e junta tudo num arquivo |
| `vozes.js` | Voz e falas de cada pessoa, e a narração das cenas |

## Na mesa

- **Apresentar** abre o painel do Mestre. **Abrir a tela dos jogadores** cria uma segunda janela só com a imagem, para a TV ou a
  transmissão; **Tela cheia aqui** usa a mesma tela. Setas passam, B apaga. Ameaças são "surpresa": o avanço pula, e o nome não aparece.
- **Token** ajusta e baixa um PNG redondo ou só com a figura. **Baixar corpo** e **Baixar ficha** saem em arquivos separados. **Levar para a mesa** e **Baixar tudo** já levam os tokens.
- **Levar para a mesa** baixa um `.json`. No RPGzitos, abra a mesa, use **Importar campanha** e escolha o arquivo. Vira uma
  campanha nova, com cenas e mapas, tokens escondidos, artes no diário e pistas. Em Ordem Paranormal, as ameaças são
  colocadas pela aba Mestre; as **Ameaças suas** vão com ficha e arte. Os nomes vão nas notas da missão.
- **Baixar tudo** junta textos, imagens (JPG) e músicas (WAV) num `.zip`.
- **Campanha como contexto** lê uma campanha exportada do RPGzitos para citar os personagens e as cenas que o grupo já viveu.

## Banco de ideias

Em **Banco de ideias**, importe as suas (vários arquivos de uma vez, até 50 mil ideias). Ficam guardadas só no navegador. Em
cada missão, as que têm mais a ver com o pedido entram no lugar certo; sem ideia escrita, a missão parte de uma do banco.

| Formato | Como escrever |
| --- | --- |
| CSV (Excel, Google Planilhas) | primeira linha com `tipo`, `nome`, `texto` e, se quiser, `tags` |
| TXT ou MD | uma ideia por linha, por item de lista ou por parágrafo; `Pista: …` ou um título `# Pistas` diz o tipo |
| JSON | lista de textos ou de objetos com `tipo`, `nome` e `texto` |

Tipos: missão, gancho, personagem, lugar, cena, ameaça, pista, item. Os ganchos, pistas e personagens substituem os sorteados;
o resto aparece em cada cena como "Das suas ideias". Uma ameaça sua entra como texto, sem ficha nem ilustração.

## Suas imagens

Em **Suas imagens** há cinco tipos: NPCs, itens, mapas (vistos de cima, onde os tokens andam), cenas (vistas de frente, para mostrar aos jogadores) e cenas com personagens, que só entram quando alguém escolhe. O nome do arquivo diz onde cada uma entra ("padre", "hospital
corredor", "adaga de osso"); em qualquer arte, **Trocar** escolhe outra à mão. A cena recebe a cor do elemento e as
ameaças. O mapa preenche as 30 x 20 casas. Na mesa, a cena abre no mapa; dá para trocar pela vista de frente em cada uma.
Imagem recortada (com transparência) ganha um fundo pintado.

Missões, ideias e imagens ficam no navegador. **Salvar cópia** junta tudo num arquivo que **Abrir cópia** lê em outro aparelho.

O comando também cria `estudio/dist/link.html`, a versão para publicar num link do Claude (a política de segurança é a do site).
Com `EXEMPLO=pasta` (um `missao.json` e as imagens e músicas dele), o link ganha uma missão feita pela IA. Essa pasta fica fora do repositório.

## O estudo de Sangue

As 41 faixas de Sangue enviadas pelo Guilherme foram medidas e transcritas por programa. O repositório guarda só o resultado em
palavras e números (`SOM`, `CENA_EL` e `MEDIDO` em `pedido-musica.js`): nenhum áudio, trecho ou melodia gerada a partir delas entra
aqui, na Release ou na prévia. Combate: perto de 123 batidas por minuto, tom menor, som alto e grave (metade das faixas já começa pesada) e uma pausa curta.
O que se repete entre as faixas: a nota grave da casa que sobe meio tom e volta, e uma melodia que sobe três notas vizinhas, desce
abaixo da casa e retorna. Para estudar outro elemento, repita as medidas com as faixas dele e preencha as mesmas três tabelas.

## Ordem 2
Missão em investigação e caçada: pontos de interesse com perícia e dificuldade, sinais das ferramentas, preparo, três fases e cinco agentes prontos (`ordem2.js`). Sai como missão pronta (`.rpgmissao`) com roteiro do Mestre, fichas, arsenal, mapas e artes (`ordem2-mesa.js`); campanha em sequência sai num zip, um pacote por missão. O D2 Trinities saiu do Studio; missões antigas dele ainda abrem e exportam. Texto só nosso: nada do livro nem de missão pronta entra no repositório.

## Assimilação

O terceiro sistema do menu (`assim`). Tudo o que é só dele fica em `assim.js`: 23 ameaças, 9 lugares, 8 tramas, itens, documentos, sons,
o jeito de falar das vozes e o estilo da arte. Os textos são nossos: do livro vieram só os nomes de regra e as medidas.

- **Mutação no lugar de elemento:** evolutiva, adaptativa, inoportuna e singular, mais o conflito humano (sem mutação). `elementos.js` diz
  quais valem em cada sistema (`elementosDe`), e trocar de sistema refaz as listas da tela.
- **Ameaça é conflito:** em vez de defesa e vida, traz dados do Mestre, objetivos em Sucessos (parte fixa e parte por pessoa) e ativações.
  Vai para a mesa no formato que a aba do Assimilador já lê. A Saúde serve só para o token.
- **Arte:** pintura com cara de guache, em manchas angulosas e sem contorno (`ESTILO_A`). O personagem continua de corpo inteiro sem fundo
  (token) e com o rosto no hexágono (ficha), como em Ordem.
- **Jornada e confrontos:** a missão traz a região (nos seis níveis da ficha de região do livro) e um trecho entre cada par de cenas, com o teste
  de deslocamento e um evento da tabela de eventos da mesa (`jornada.js`). Com cinco cenas ou mais, a capanga já aparece na investigação: a
  jornada vira conflito. Cada confronto sai com objetivos e ativações no roteiro.
- **Texto de outro sistema:** `adaptar.js` reconhece termos de Ordem e de d20 no texto da ideia (elemento, DT, Sanidade, perícias, ritual) e a
  missão lista o que o Studio entendeu e como cada coisa vira regra daqui (sempre como sugestão). Elemento vira mutação: Sangue é Evolutiva,
  Morte é Inoportuna, Conhecimento é Singular, Energia é Adaptativa.
- **Missão pronta:** `assim-pronta.js` (`pacoteA`) monta o `.rpgmissao` com o roteiro do Mestre: preparação, cada cena com os confrontos
  (objetivos, ativações e o botão do conflito) e a jornada até a próxima.
- **Desenhos do repositório:** os selos (`assim/*.svg`) são desenhados por código e as criaturas dos cabeçalhos (`assim/*.webp`) foram
  feitas pela IA do Studio. Nenhuma arte do livro entra aqui, na Release ou na prévia.

## Arquivos

| Arquivo | O que faz |
| --- | --- |
| `missao.js`, `lexico.js` | lê a ideia, escolhe as ameaças e escreve a missão |
| `banco.js` | lê as ideias importadas e acha as que combinam |
| `imagens.js` | escolhe quais imagens do grupo entram na missão |
| `arte.js`, `mapa.js` | desenham cenas, retratos, pistas e mapas (30 x 20 casas) |
| `estudo-musicas.js` | padrões e descrição das 41 faixas de Sangue, em palavras e números; entram na tela, no pedido à IA e no treino |
| `som.js`, `som-worker.js` | compõem músicas por síntese |
| `exportar.js`, `zip.js` | arquivo para a mesa e pacote com tudo |
| `producao.js` | criar tudo com IA: a lista do que falta e o andamento |
| `tokens.js` | tokens redondos e recortados |
| `apresentar.js` | painel do Mestre e tela dos jogadores |
| `bestiario.js` | aparência das criaturas do livro, para a base das artes, o treino e as inventadas |
| `itens.js` | itens normais e paranormais: sorteio, tela de criar, arquivo para a aba Homebrew |
| `estilos.js` | estilos de arte prontos e os criados pela pessoa |
| `aba-temas.js` | tema de cada elemento: enviar, recortar, criar e guardar |
| `sistema.js` | sistema de RPG escolhido no menu (Ordem, Ordem 2 ou Assimilação); muda missão, estilo da arte, contexto da música e quais treinos aparecem |
| `ordem2.js`, `ordem2-textos.js`, `ordem2-mesa.js`, `ordem2-tela.js` | Ordem 2: investigação, criatura em três fases, agentes prontos, pacote `.rpgmissao` e a tela |
| `assim.js`, `assim/` | conteúdo, estilo e desenhos do Assimilação |
| `jornada.js`, `adaptar.js`, `assim-pronta.js` | jornada entre cenas, leitura de texto de outro sistema e missão pronta do Assimilação |
| `visual.js` | visual comum das abas: cabeçalho com criatura e selo, cor do elemento e seletor de elemento |
| `aba-treino-musica.js`, `pedido-musica.js` | treino de músicas e o texto enviado à IA de música |
| `aba-ia.js`, `motor-pc.js` | abas Criar arte e Treinar IA, e a ligação delas com o PC |
| `aba-animar.js`, `animar.js` | aba Animar: montar a cena, escolher ação, câmera e estilo; e os textos enviados à IA de vídeo |
| `aba-musicas.js`, `medir.js` | aba Músicas e a medição das músicas de referência |
| `app.js`, `index.html`, `estilo.css` | a tela |
| `desktop/main.js`, `preload.js`, `treinos.js` | janela do PC, instalação da IA, arquivos de treino |
| `desktop/motor.py`, `motor_musica.py` | geram imagens e músicas e treinam na placa de vídeo |
| `desktop/versao.json` | versão do app, da IA e do uv |

A mesma semente gera sempre a mesma missão, arte e música: guardar uma missão é guardar só texto e números.
Testes: `npm run test:estudio` e, para a IA, `python tests/studio-motor.py` (modelos minúsculos, sem placa de vídeo).
