// Escreve o pedido para a IA de música a partir do elemento, do clima e dos controles. O mesmo texto descreve as músicas no
// treino: assim o que ela aprende de um elemento volta quando ele é pedido. Em inglês, a língua que o modelo entende melhor.
import { PERFIS } from './som.js';

const SOM = {
  morte: 'slow dragging dark drone, bowed low strings, detuned old piano, slightly distorted tape texture, decay, dust and rot',
  sangue: 'aggressive low brass and strings ostinato, pounding war drums, raw visceral energy, rage and pain',
  conhecimento: 'distant bells, glass textures, whispering choir pads without words, long sustained notes, ancient forbidden mystery',
  energia: 'glitchy electric synths, crackling static, unstable arpeggios, irregular rhythm, chaotic neon tension',
  medo: 'near silence, deep sub bass rumble, sparse dissonant strings, vast emptiness, creeping dread',
  sombra: 'dark ambient pads, low breathing textures, hidden menace', fogo: 'tribal drums, burning brass, fierce heat', gelo: 'icy bells, frozen high strings, wide cold space',
  natureza: 'wooden percussion, hand drums, soft piano, deep forest', arcano: 'shimmering bells, celesta, subtle magical synths',
};
const CENA = {
  exploracao: 'investigation scene, curious and uneasy, steady soft pulse', tensao: 'suspense scene, slowly rising tension, no release',
  confronto: 'combat scene, intense and driving, full arrangement', calmaria: 'quiet scene, melancholic and calm, very soft',
};
const PALAVRAS = [['ritmo', 'very slow tempo', 'fast driving tempo'], ['percussao', 'no drums', 'heavy percussion'], ['distorcao', 'clean sound', 'heavily distorted textures'], ['sussurros', '', 'eerie whispers in the background'], ['sinos', '', 'prominent bells'], ['eletrico', '', 'electric glitches and static'], ['vazio', 'dense arrangement', 'long silences between notes'], ['grave', '', 'very deep sub bass']];

export const frase = (elemento, clima, perfil, extra = '') => {
  const p = { ...PERFIS[elemento], ...perfil }, calma = clima === 'calmaria';
  return ['dark cinematic horror role-playing game soundtrack, instrumental, no vocals', SOM[elemento] || SOM.morte, CENA[clima], ...PALAVRAS.map(([k, pouco, muito]) => (p[k] >= 0.7 ? !(calma && (k === 'ritmo' || k === 'percussao')) && muito : p[k] <= 0.15 && pouco)), extra.trim()].filter(Boolean).join(', ');
};
const NOTA = { dó: 'C', 'dó#': 'C#', ré: 'D', 'ré#': 'D#', mi: 'E', fá: 'F', 'fá#': 'F#', sol: 'G', 'sol#': 'G#', lá: 'A', 'lá#': 'A#', si: 'B' };
// "Ré# menor" (medir.js) vira "D# minor"
export const tomIngles = (t) => { const [n, m] = String(t || '').toLowerCase().split(' '); return NOTA[n] ? `${NOTA[n]} ${m === 'maior' ? 'major' : 'minor'}` : ''; };
export function pedidoMusica({ elemento, clima, perfil, extra, ref, s = 1, duracao = 60 }) {
  const p = { ...PERFIS[elemento], ...perfil }, base = { confronto: 134, tensao: 72, exploracao: 80, calmaria: 66 }[clima];
  let bpm = ref?.bpm || base * (0.74 + 0.52 * p.ritmo);
  if (ref?.bpm && clima === 'confronto' && bpm < 95) bpm *= 2; else if (ref?.bpm && clima !== 'confronto' && bpm > 110) bpm /= 2;
  return { texto: frase(elemento, clima, perfil, extra), bpm: Math.round(Math.max(40, Math.min(180, bpm))), tom: ['D minor', 'A minor', 'C minor', 'E minor', 'F# minor', 'G minor'][s % 6], duracao };
}
