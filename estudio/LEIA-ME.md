# RPGzitos Studio

Escreva a ideia de uma missão e receba cenas (arte, mapa e texto para ler), personagens com retrato, ameaças, pistas, três
músicas e os sons de cada lugar. Tudo é gerado no computador, por regras, a partir do que já existe no RPGzitos: ameaças,
rituais, origens, criaturas, símbolos e ilustrações. Não usa internet, chave nem serviço pago.

## Usar

```bash
npm ci --ignore-scripts
npm run estudio        # cria estudio/dist/RPGzitos-Studio.html
```

Abra o `RPGzitos-Studio.html` com dois cliques. As missões ficam guardadas no navegador.

- **Levar para a mesa** baixa um `.json`. No RPGzitos, abra a mesa, use **Importar campanha** e escolha o arquivo. Vira uma
  campanha nova, com cenas e mapas, tokens escondidos, artes no diário e pistas. Em Ordem Paranormal, as ameaças são
  colocadas pela aba Mestre (o arquivo de campanha não guarda a ficha delas em token); os nomes vão nas notas da missão.
- **Baixar tudo** junta textos, imagens (JPG), músicas e sons (WAV) num `.zip`. Todos os sons têm menos de 15 s, o limite
  da soundboard.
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

Em **Suas imagens** há três tipos: NPCs, itens e fundos de cena. O nome do arquivo diz onde cada uma entra ("padre", "hospital
corredor", "adaga de osso"); em qualquer arte, **Trocar** escolhe outra à mão. O fundo recebe a cor do elemento e as ameaças
da cena, e a versão limpa vai como fundo da aba da cena na mesa. Imagem recortada (com transparência) ganha um fundo pintado.

Missões, ideias e imagens ficam no navegador. **Salvar cópia** junta tudo num arquivo que **Abrir cópia** lê em outro aparelho.

O comando também cria `estudio/dist/link.html`, a versão para publicar num link do Claude (a política de segurança é a do site).

## Arquivos

| Arquivo | O que faz |
| --- | --- |
| `missao.js`, `lexico.js` | lê a ideia, escolhe as ameaças e escreve a missão |
| `banco.js` | lê as ideias importadas e acha as que combinam |
| `imagens.js` | escolhe quais imagens do grupo entram na missão |
| `arte.js`, `mapa.js` | desenham cenas, retratos, pistas e mapas (30 x 20 casas) |
| `som.js`, `som-worker.js` | compõem músicas e efeitos por síntese |
| `exportar.js`, `zip.js` | arquivo para a mesa e pacote com tudo |
| `app.js`, `index.html`, `estilo.css` | a tela |

A mesma semente gera sempre a mesma missão, arte e música: guardar uma missão é guardar só texto e números.
Testes: `npm run test:estudio`.
