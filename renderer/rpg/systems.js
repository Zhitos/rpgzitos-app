// Sistemas de RPG que a mesa sabe mestrar. Cada campanha escolhe um deles ao ser criada.
//
// Para acrescentar um livro novo:
//   1. ponha o compêndio dele em renderer/ (ex.: rpg-outro.json) e liste o arquivo em "build.files" do package.json;
//   2. crie as regras (rolagens, ficha, defesas) num módulo ao lado de rules.js;
//   3. registre o sistema aqui: nome, arquivo de dados, abas e o que ele sabe fazer (features).
// As abas "mesa" (mapa, cenas, névoa, dados) e "diario" (sessões e handouts) funcionam em qualquer sistema.
import * as R from './rules.js';
import * as OP from './op/rules.js';
import * as OP2 from './op2/rules.js';
import * as AS from './assim/rules.js';

export const SYSTEMS = {
  d2t: {
    id: 'd2t',
    name: 'd2Trinities',
    version: 'V1.2',
    desc: 'Guia Definitivo d2Trinities: 4 atributos, dados de 6 faces, ficha completa, bestiário, livro de regras e combate com iniciativa.',
    data: 'rpg-data.json', // compêndio (raças, classes, habilidades, equipamentos, monstros…)
    tabs: ['mesa', 'ficha', 'livro', 'diario', 'mestre'],
    features: { sheet: true, book: true, bestiary: true, encounters: true, combat: true },
    cleanChar: R.cleanChar, // limpa uma ficha vinda de fora (backup, colada, de outro servidor)
  },
  op: {
    id: 'op',
    name: 'Ordem Paranormal',
    version: 'v1.3 + Sobrevivendo ao Horror',
    desc: 'Ordem Paranormal RPG com o suplemento Sobrevivendo ao Horror: testes com d20, NEX, PV/PE/SAN, rituais, origens e classes, criação de ficha passo a passo, ameaças e criador de ameaças.',
    data: 'rpg-op.json',
    homebrew: 'rpg-op-homebrew.json', // conteúdo da comunidade (aba Homebrew); formato no README
    mission: true, // a aba Missão e o arsenal aparecem sempre para o Mestre
    tabs: ['mesa', 'ficha', 'grimorio', 'livro', 'homebrew', 'diario', 'invest', 'mestre'],
    features: { sheet: true, book: true, bestiary: true, encounters: false, combat: true },
    cleanChar: OP.cleanChar,
  },
  op2: {
    id: 'op2',
    name: 'Ordem 2',
    version: 'playtests alpha 1.1 + beta 1.2 + gamma',
    desc: 'Ordem Paranormal RPG II (playtests): dado do atributo + dado da perícia (d4 a d12) contra DT 7, perfis, PV e PD, combate em três fases sem iniciativa, lesões, traumas, dado de pavor, relações, fichas prontas e o Compêndio da Ordem. Cenário moderno ou medieval.',
    data: 'rpg-op2.json',
    ready: true, // tem fichas prontas para escolher
    mission: true,
    tabs: ['mesa', 'ficha', 'livro', 'diario', 'invest', 'compendio', 'desafio', 'mestre'],
    features: { sheet: true, book: true, bestiary: false, encounters: false, combat: true },
    cleanChar: OP2.cleanChar,
  },
  assim: {
    id: 'assim',
    name: 'Assimilação',
    version: '',
    desc: 'Assimilação RPG: sobreviver num mundo que a natureza tomou de volta. Dados com símbolos (Sucesso, Adaptação e Pressão), Cabo de Guerra entre Determinação e Assimilação, 52 cartas de mutação, conflitos por objetivos, eventos, refúgio e região. Criação de personagem passo a passo.',
    data: 'rpg-assim.json',
    mission: true,
    tabs: ['mesa', 'ficha', 'grimorio', 'desafio', 'compendio', 'livro', 'diario', 'invest', 'mestre'],
    tabNames: { grimorio: ['activity', 'Mutações'], desafio: ['swords', 'Conflito'], compendio: ['tent', 'Refúgio'] }, // abas com outro nome neste sistema
    features: { sheet: true, book: true, bestiary: false, encounters: false, combat: true },
    cleanChar: AS.cleanChar,
  },
  tenebra: {
    id: 'tenebra',
    name: 'Tenebra',
    version: '',
    desc: 'Tenebra, a Baía-Estilhaço de 2326: testes com d6 e Gotas de Fôlego, Equilíbrio, Raciocínio e Lucidez, Estirpes, Cernes e Estilos, trecos, Biosucatas e máquinas de guerra. Vem com ficha completa, mesa do Mestre, tabuleiro 3D, mapa das cidades, bestiário, geradores, trilha e sons próprios.',
    app: true, // uma página própria ocupa a mesa inteira (renderer/rpg-tenebra), sem as abas do RPGzitos
    tabs: ['tenebra'],
    features: {},
    cleanChar: (d) => ({ name: String(d?.name || '').slice(0, 60) }), // não usa as fichas comuns; as dele são registros rpgt
  },
};

export const DEFAULT_SYSTEM = 'd2t';
export const systemList = () => Object.values(SYSTEMS);
export const systemOf = (id) => SYSTEMS[id] || SYSTEMS[DEFAULT_SYSTEM];
export const systemTitle = (s) => `${s.name} ${s.version || ''}`.trim();
