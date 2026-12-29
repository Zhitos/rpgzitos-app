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

// Os temas de cor do Tenebra (os mesmos do seletor de cores da página dele, renderer/rpg-tenebra/tenebra.css) no app inteiro.
// "tnb" é o nome do tema dentro da página: quem usa um destes no app já abre o Tenebra com ele, até trocar lá.
const TENEBRA = {
  roxo: { n: 'Roxo e verde', accent: '#b54dff', bg: '#0c0911', panel: '#18111f', panel2: '#1e152a', panel3: '#2f1e45', line: '#382453', text: '#f3edff', muted: '#b4a7cb', faint: '#6d657d', input: '#100b16', code: '#09070d' },
  ciano: { n: 'Rosa e ciano', accent: '#ff3d9a', bg: '#0c0a10', panel: '#1a1019', panel2: '#231320', panel3: '#381d31', line: '#44223a', text: '#f3edff', muted: '#c3a9bd', faint: '#766674', input: '#120a11', code: '#09080c' },
  ferrugem: { n: 'Ferrugem e óleo', accent: '#ff7a1a', bg: '#0f0b08', panel: '#1c140e', panel2: '#241911', panel3: '#392718', line: '#462f1c', text: '#f6ead9', muted: '#c9b49a', faint: '#7b6d5d', input: '#140e09', code: '#0b0806' },
  sangue: { n: 'Sangue e cromo', accent: '#ff2e4d', bg: '#0e0809', panel: '#1c0f12', panel2: '#241215', panel3: '#38181f', line: '#441c25', text: '#fbeff1', muted: '#c9aab0', faint: '#7a666a', input: '#130a0c', code: '#0a0607' },
  toxico: { n: 'Lodo tóxico', accent: '#9cff1f', bg: '#080b06', panel: '#131a0f', panel2: '#172011', panel3: '#223115', line: '#283c18', text: '#f0ffe0', muted: '#b0c49a', faint: '#69765c', input: '#0b1008', code: '#060804' },
  gelo: { n: 'Gelo e neon', accent: '#2f8bff', bg: '#060912', panel: '#0e1528', panel2: '#121b31', panel3: '#192a48', line: '#1c3256', text: '#eef5ff', muted: '#a6b8d8', faint: '#636e85', input: '#0a0f1c', code: '#04070e' },
  ouro: { n: 'Ouro e asfalto', accent: '#ffc21f', bg: '#0c0b08', panel: '#1a170f', panel2: '#201c10', panel3: '#302914', line: '#393017', text: '#fff8e6', muted: '#cbbf9c', faint: '#7b735e', input: '#110f0a', code: '#090806' },
  vinho: { n: 'Vinho e menta', accent: '#e23c78', bg: '#0e070b', panel: '#1c0e16', panel2: '#24101c', panel3: '#38162a', line: '#441a32', text: '#fff0f6', muted: '#c8a8b8', faint: '#7a646f', input: '#12080e', code: '#0a0508' },
  pantano: { n: 'Pântano e brasa', accent: '#2fffb0', bg: '#06100d', panel: '#0e1e19', panel2: '#11221c', panel3: '#173128', line: '#1a3a2f', text: '#eafff6', muted: '#a2c4b6', faint: '#60786f', input: '#091411', code: '#040c0a' },
  synth: { n: 'Fita cassete', accent: '#ff5ac8', bg: '#0d0718', panel: '#1c1030', panel2: '#221236', panel3: '#311948', line: '#3a1d53', text: '#fff0fa', muted: '#c7a8d8', faint: '#796487', input: '#120a20', code: '#0a0512' },
  xerox: { n: 'Xerox (preto e branco)', accent: '#f2f2f2', bg: '#0b0b0b', panel: '#181818', panel2: '#1e1e1e', panel3: '#2c2c2c', line: '#353535', text: '#fafafa', muted: '#b5b5b5', faint: '#6e6e6e', input: '#101010', code: '#080808' },
};
export const TEMAS_TENEBRA = Object.fromEntries(Object.entries(TENEBRA).map(([id, { n, ...cores }]) => ['tnb-' + id, { name: n, dica: `Tenebra: ${n}`, el: 'tnb-' + id, tnb: id, ...cores }]));
