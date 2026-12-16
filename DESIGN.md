# RPGzitos: design system 3.0 ("Nítido")

Referência: **Linear**, pela estrutura, densidade, neutros quase pretos, bordas de 1 px e tipografia Inter. O acento é o laranja da identidade do rpgzitos, não o índigo do Linear. Tudo o que está aqui fica em `renderer/linear.css`, escopado em `body.style-linear`, que é o estilo padrão desde a 3.0. "Bolha" e "Clássico" continuam como opção em Aparência.

## Princípios

1. **Um acento, usado com intenção.** O laranja só marca ação primária, foco e seleção atual. Navegação, títulos e ícones ficam em neutros.
2. **Superfícies planas, separadas por borda.** Nada de cartão flutuando com sombra. Sombra só em sobreposição (modal, menu, toast, popover).
3. **Hierarquia por peso e tom, não por cor.** Texto principal, texto secundário e texto apagado; o tamanho muda pouco.
4. **Densidade de ferramenta.** Linhas de 32 px, espaçamento em múltiplos de 8, e nada de "bolhas" na conversa.
5. **Todo controle tem estado.** Hover, ativo (pressionado), foco pelo teclado, desabilitado e carregando.

## Cores (tema escuro padrão)

| Token | Valor | Uso |
|---|---|---|
| `--accent` (primary) | `#F2762E` | botão primário, foco, item selecionado, contador |
| `--on-accent` | `#1A0D02` | texto sobre o acento (6,7:1) |
| `--bg` (background) | `#0B0C0E` | fundo do app e da área de conversa |
| `--panel` (surface) | `#111214` | barras laterais, modais |
| `--panel-2` (raised) | `#17181B` | inputs, hover de linha, cartões |
| `--panel-3` (pressed) | `#1F2124` | hover forte, item ativo, botão secundário |
| `--line` (border) | `#24262A` | toda borda de 1 px |
| `--text` (text-primary) | `#EDEEF0` | texto principal (16,1:1 sobre `--panel`) |
| `--muted` (text-muted) | `#9A9DA5` | texto secundário, ícones (6,9:1 sobre `--panel`, 6,5:1 sobre `--panel-2`) |
| `--faint` | `#6E7179` | só metadado não essencial (3,8:1) |

Estados: `--green #4CB782` (conectado, sucesso; 7,5:1), `--red #EB5757` (texto e ícone de perigo, mudo, erro; 5,4:1), `--red-fill #C93C3C` (fundo vermelho com texto branco: botão de perigo e selo AO VIVO; 5,0:1), `--amber #E2B340` (aviso, menção). São 4 cores principais (acento, verde, vermelho, âmbar) mais neutros.

O texto apagado nunca carrega informação necessária. Texto de ajuda e placeholder usam `--muted`, nunca `--faint`.

## Tipografia

- **UI e títulos:** Inter Variable (embutida em `renderer/vendor/inter-*.woff2`, licença OFL). Com `font-feature-settings: "cv11", "ss01"` para os dígitos limpos.
- **Mono:** Cascadia Mono ou Consolas, as do sistema (código, códigos de convite, números de diagnóstico).

| Papel | Tamanho / altura | Peso |
|---|---|---|
| Título de modal / página | 20 / 28 | 600 |
| Título de seção | 13 / 20 | 600 (texto principal, frase normal, sem maiúsculas) |
| Corpo / mensagem | 14 / 20 | 400 |
| Rótulo de campo, item de lista | 13 / 20 | 500 |
| Legenda / ajuda / metadado | 12 / 16 | 400 |
| Selo (BOT, AO VIVO) | 11 / 16 | 600, maiúsculas, espaçamento .02em |

## Espaçamento e forma

- **Grade de 8 pt:** 4 (só dentro de componentes pequenos), 8, 12 (respiro de linha), 16, 24, 32, 48.
- **Raio:** `--radius: 8px` em botões, inputs, cartões, menus, modais, toasts e quadros de stream. `--radius-sm: 4px` em selos, chips e teclas. Avatares e pontos de status são círculos.
- **Borda:** sempre `1px solid var(--line)`.
- **Sombra (só sobreposições):** `--shadow-overlay: 0 0 0 1px var(--line), 0 12px 32px rgba(0,0,0,.45)`.
- **Movimento:** 120 ms `ease-out` em cor e fundo; 160 ms em entrada de menu e modal. Sem mola nem "pulo". "Reduzir animações" desliga tudo.

## Componentes

**Botões** (altura 32, `sm` 28, padding horizontal 12 / 16):
- *Primário* `.primary`: fundo acento, texto `--on-accent`, peso 600. No hover clareia 6%, pressionado escurece.
- *Secundário* `.ghost`: fundo `--panel-2`, borda `--line`, texto principal. No hover, fundo `--panel-3`.
- *Terciário* `.icon-btn` e botão de texto: sem fundo até o hover. Cor `--muted`, que vira `--text` no hover.
- *Perigo*: texto vermelho; no hover, fundo vermelho a 12%.
- Foco pelo teclado: anel de 2 px do acento com 2 px de folga (`:focus-visible`). Desabilitado: opacidade .45, sem hover.

**Inputs:** altura 36, fundo `--bg`, borda `--line`. No hover a borda clareia; no foco a borda vira acento e ganha um anel de 3 px a 25%. O rótulo fica acima (13/500, texto principal) e a ajuda abaixo (12, `--muted`). Erro: borda vermelha mais mensagem em vermelho abaixo.

**Cartões e quadros:** fundo `--panel`, borda `--line`, raio 8, sem sombra.

**Selos:** 11 px, peso 600, raio 4. O "AO VIVO" é vermelho sólido; o "BOT" fica neutro (`--panel-3` com texto `--muted`).

**Lista e navegação** (canais, pessoas, abas de configuração): linha de 32 px, raio 8, texto `--muted`. No hover, fundo `--panel-2` com texto principal. Ativo: fundo `--panel-3`, texto principal, peso 500. O acento não preenche a linha.

**Mensagens:** linha plana, sem balão. Avatar de 36, nome em 14/600, hora em 12 `--muted`. No hover, fundo `--panel-2` com a barra de ações. Menção: fundo âmbar a 8% e borda esquerda âmbar de 2 px.

**Modais:** fundo `--panel`, raio 8, `--shadow-overlay`, padding 24, título 20/600. Ações à direita: o secundário vem antes do primário.

**Menus de contexto e popovers:** fundo `--panel-2`, raio 8, `--shadow-overlay`, itens de 32 px. A ação de perigo fica separada por uma linha, por último, e em vermelho.

**Toast:** fundo `--panel-2`, borda, raio 8, 13 px, embaixo no centro, sem fechar sozinho antes de 3 s.

**Vazio, carregando e erro:** o vazio tem ícone `--faint` de 24 px, uma frase principal e uma de ajuda `--muted`, centralizado. Carregando usa spinner de 16 px `--muted`. Erro é texto vermelho com a ação para resolver.

## Regras do que não fazer

- Gradiente roxo e azul, ou qualquer gradiente decorativo.
- Cartão claro com sombra grande, botão em pílula, ícone em emoji na interface.
- Título em maiúsculas colorido. Texto cinza claro sobre fundo claro.
- Mais de 2 famílias de fonte. Espaçamento fora da grade de 8.
