// Sistemas de RPG que a mesa sabe mestrar. Cada campanha escolhe um deles ao ser criada.
//
// Para acrescentar um livro novo:
//   1. ponha o compêndio dele em renderer/ (ex.: rpg-outro.json) e liste o arquivo em "build.files" do package.json;
//   2. crie as regras (rolagens, ficha, defesas) num módulo ao lado de rules.js;
//   3. registre o sistema aqui: nome, arquivo de dados, abas e o que ele sabe fazer (features).
// As abas "mesa" (mapa, cenas, névoa, dados) e "diario" (sessões e handouts) funcionam em qualquer sistema.
import * as R from './rules.js';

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
};

export const DEFAULT_SYSTEM = 'd2t';
export const systemList = () => Object.values(SYSTEMS);
export const systemOf = (id) => SYSTEMS[id] || SYSTEMS[DEFAULT_SYSTEM];
export const systemTitle = (s) => `${s.name} ${s.version || ''}`.trim();
