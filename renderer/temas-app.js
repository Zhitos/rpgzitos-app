// Temas do RPG na tela Aparência: os nove elementos de Ordem Paranormal vestindo o app inteiro, só no aparelho de quem
// escolheu. As cores daqui são as do app (as da mesa, com papel, ficam em temas.css); o fundo, o símbolo e a letra vêm de
// temas.css pelo data-el. O tema da campanha é outra coisa: o Mestre escolhe e vale para a mesa, por cima deste.
import { TEMAS } from './rpg/op/temas.js';

const CORES = {
  sangue: { accent: '#e5343c', bg: '#120607', panel: '#1b0b0c', panel2: '#251012', panel3: '#35181a', line: '#3a1b1d', text: '#f6e7e4', muted: '#bd9b97', faint: '#85625f', input: '#0e0405', code: '#0c0304' },
  morte: { accent: '#d8d5cc', bg: '#0b0b0a', panel: '#131312', panel2: '#1b1b19', panel3: '#292825', line: '#2d2c29', text: '#eceae4', muted: '#a3a098', faint: '#6e6c66', input: '#080807', code: '#070706' },
  conhecimento: { accent: '#f5bb3d', bg: '#120d04', panel: '#1b1407', panel2: '#251c0b', panel3: '#352913', line: '#3a2d16', text: '#f7eeda', muted: '#bba985', faint: '#82734f', input: '#0d0903', code: '#0b0802' },
  energia: { accent: '#c77dff', bg: '#0f0716', panel: '#170c21', panel2: '#20122d', panel3: '#2f1c41', line: '#331f46', text: '#f2e8fa', muted: '#ad97bf', faint: '#745f86', input: '#0b0511', code: '#09040e' },
  medo: { accent: '#d3cdf2', bg: '#0c0b12', panel: '#14131c', panel2: '#1d1b27', panel3: '#2b2939', line: '#2f2c3e', text: '#f0eef8', muted: '#a5a1b8', faint: '#6d6982', input: '#09080e', code: '#07070b' },
  transmissao: { accent: '#4dff6a', bg: '#041006', panel: '#08190b', panel2: '#0d2211', panel3: '#17331b', line: '#19371e', text: '#e2f7e5', muted: '#8fb596', faint: '#5a7b60', input: '#030c04', code: '#020a03' },
  intencao: { accent: '#ff7a45', bg: '#140805', panel: '#1e0d09', panel2: '#29130d', panel3: '#3a1e16', line: '#402118', text: '#f9e9e1', muted: '#c09d90', faint: '#876659', input: '#0f0503', code: '#0d0402' },
  assombracao: { accent: '#5fd4ff', bg: '#041018', panel: '#081822', panel2: '#0d212e', panel3: '#173142', line: '#1a3648', text: '#e3f2f9', muted: '#8fafbf', faint: '#587788', input: '#030c12', code: '#020a0f' },
  contemplacao: { accent: '#e08a74', bg: '#120a07', panel: '#1b110d', panel2: '#251813', panel3: '#35241d', line: '#3a2821', text: '#f5e9e2', muted: '#b9a095', faint: '#80695f', input: '#0d0705', code: '#0b0604' },
};
export const TEMAS_APP = Object.fromEntries(Object.entries(TEMAS).map(([id, t]) => [id, { name: t.n, dica: t.d, el: id, ...CORES[id] }]));
