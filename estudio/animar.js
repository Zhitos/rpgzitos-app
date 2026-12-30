// O texto que vai para a IA de vídeo: o que acontece, escrito pela pessoa, mais a câmera e o estilo escolhidos na tela.
// Câmera e estilo vão em inglês, a língua em que o modelo aprendeu esses termos.
import { TRACO_GERAL } from './estilos.js';
import { ESTILO_A } from './assim.js';

// cada estilo tem duas partes: a da cena parada (cena), para o desenhista, e a do movimento (video)
export const ESTILOS = {
  semi: { n: 'Semi-realista', cena: 'Pintura a óleo digital semirrealista de terror, escura e muito detalhada: volumes e luz realistas, pinceladas densas e irregulares, texturas ricas, sombras quase pretas, brilhos finos de coisa molhada, cores dessaturadas.', video: 'Semi-realistic dark horror digital oil painting in motion. The painted brushwork, rich textures, deep shadows and muted colors of the first frame stay the same in every frame. Realistic weight, natural body movement, cinematic lighting.' },
  quadrinhos: { n: 'Quadrinhos', cena: TRACO_GERAL, video: 'Horror comic book illustration in motion, hand-drawn 2D animation. The bold black ink outlines, hatching, solid black shadows and dirty dark colors of the first frame stay the same in every frame. Expressive, sharp movement.' },
  guache: { n: 'Guache do Assimilação', cena: ESTILO_A.fundo, video: 'Gouache painting in motion, illustrated post-apocalyptic adventure. The big flat angular brush shapes, dry brush edges, warm brown shadows and earthy palette with vivid blue, crimson and teal accents of the first frame stay the same in every frame. Natural body movement, wind in the leaves.' },
};
export const CAMERAS = {
  parada: ['Parada', 'Static camera, locked shot.'], avanca: ['Avança devagar', 'The camera slowly pushes in.'], afasta: ['Afasta devagar', 'The camera slowly pulls back.'],
  acompanha: ['Acompanha o movimento', 'The camera smoothly follows the moving subject.'], tremida: ['Na mão, tremida', 'Handheld camera, slightly shaky, tense.'],
};
export const MOVIMENTOS = [
  ['Encontro', 'A criatura percebe a pessoa, vira a cabeça devagar e a encara. A pessoa recua assustada, respirando rápido.'],
  ['Aparição', 'A criatura sai devagar da escuridão, atrás da pessoa, que ainda não percebeu nada.'],
  ['Perseguição', 'A pessoa corre na direção da câmera, olhando para trás. A criatura dispara atrás dela e chega cada vez mais perto.'],
  ['Ataque', 'A criatura avança de repente na direção da pessoa, que levanta os braços para se proteger.'],
  ['Só a criatura', 'A criatura respira pesado, mexe a cabeça e as garras e olha para a câmera.'],
  ['Só o lugar', 'A névoa passa devagar, a luz treme e o vento mexe as folhas e os tecidos.'],
];
const ponto = (t) => (t = String(t || '').trim()) && (/[.!?]$/.test(t) ? t : t + '.');
export const fraseVideo = ({ acao, camera, estilo }) => [ponto(acao), CAMERAS[camera]?.[1] || CAMERAS.parada[1], (ESTILOS[estilo] || ESTILOS.semi).video].filter(Boolean).join(' ');
// a cena parada: quem está nela, descrito de novo mesmo quando há imagem de referência, e onde
export const fraseCena = ({ pessoa, criatura, onde }) => [ponto(pessoa), ponto(criatura), ponto(onde)].filter(Boolean).join(' ');
