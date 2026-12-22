// Escreve o pedido para a IA de música a partir do elemento, do clima e dos controles. O mesmo texto descreve as músicas no
// treino: assim o que ela aprende de um elemento volta quando ele é pedido. Em inglês, a língua que o modelo entende melhor.
import { PERFIS } from './som.js';

const SOM = {
  morte: 'slow dragging dark drone, reversed notes, bowed low strings, old ritual drums, detuned old piano, slightly distorted tape texture, decay, dust and rot',
  sangue: 'aggressive low brass and strings ostinato, pounding war drums, raw visceral energy, rage and pain, distorted heavy metal guitars and driving bass underneath',
  conhecimento: 'distant bells, glass textures, whispering choir pads without words, long sustained notes, ancient forbidden mystery, solemn wordless choir, low didgeridoo-like drone, distant ritual drums',
  energia: 'glitchy electric synths, crackling static, unstable arpeggios, irregular rhythm, chaotic neon tension, electric guitar feedback',
  medo: 'near silence, deep sub bass rumble, sparse dissonant strings, vast emptiness, creeping dread, a single lonely piano playing an odd melody',
  transmissao: 'cold synthesizers and electric piano, radio static, coded signal beeps repeating like a cipher, monotone wordless choir holding one syllable, eerie calm of a shared mind',
  intencao: 'dramatic violins and piano over electric guitar and bass, punchy live drums, wordless scat voices, one huge bell toll marking the turns, burning desire and conflict',
  assombracao: 'ghostly violins, slow deep drums, thin high choir, notes that drag and get stuck, trembling vibrations, a giant bell boom far away, dreamlike time out of order',
  contemplacao: 'melancholic violin and sparse banjo, fragile piano, piercing high tones, muffled bell tolling, long empty gaps, longing and withdrawal',
};
const CENA = {
  exploracao: 'investigation scene, curious and uneasy, steady soft pulse', tensao: 'suspense scene, slowly rising tension, no release',
  confronto: 'combat scene, intense and driving, full arrangement', calmaria: 'quiet scene, melancholic and calm, very soft',
};
// o mesmo elemento muda de instrumentos conforme a cena, como nas trilhas do Ordem
const CENA_EL = {
  sangue: { exploracao: 'low growling bass, distant metallic scrapes', tensao: 'palm-muted guitar pulse, heartbeat drum', confronto: 'full heavy metal band, double bass drumming, savage riffs', calmaria: 'clean electric guitar, mournful and wounded' },
  morte: { exploracao: 'warped music box piano, reversed violin swells', tensao: 'tempo slowing down and dragging, ticking clock', confronto: 'relentless war drums that speed up and slow down, frantic violins', calmaria: 'lonely old piano, fading strings' },
  conhecimento: { exploracao: 'soft whispers, slow bells, curious plucked strings', tensao: 'whispering voices closing in, choir rising', confronto: 'majestic full choir, ritual drums, heavy guitars', calmaria: 'solemn choir in a vast cathedral' },
  energia: { exploracao: 'flickering synth pulses, radio noise', tensao: 'rising electronic alarm, stuttering beat', confronto: 'aggressive electronic rock, distorted synth bass, breakneck beat', calmaria: 'drifting neon synth pads' },
  medo: { exploracao: 'single piano notes far apart', tensao: 'one repeated piano note, breathing silence', confronto: 'huge low impacts between silences, desperate piano', calmaria: 'solo piano, fragile and infinite' },
  transmissao: { exploracao: 'electric piano over steady static, morse-like beeps', tensao: 'monotone choir growing louder, signal repeating faster', confronto: 'driving synthwave bass, alien choir, pounding electronic drums', calmaria: 'empty office muzak through a broken speaker' },
  intencao: { exploracao: 'plucked violin and piano, scheming mood', tensao: 'solo bass and whispered scat voices, bell toll', confronto: 'theatrical rock duel, racing violin and guitar, live drums', calmaria: 'intimate piano and violin, desire and regret' },
  assombracao: { exploracao: 'folk violin in the fog, slow frame drum', tensao: 'choir notes frozen in place, thunder-like bell', confronto: 'storm of drums and violins, booming bell', calmaria: 'lullaby violin, half asleep' },
  contemplacao: { exploracao: 'slow banjo and violin by the sea, distant bell', tensao: 'piercing high violin, dripping piano notes', confronto: 'frenzied banjo and violin, sudden silences, crashing bell', calmaria: 'tender piano, emptiness after joy' },
};
// para que hora da sessão a música serve
export const MOMENTOS = [['', 'Qualquer hora'], ['abertura', 'Abertura do episódio'], ['perseguicao', 'Perseguição'], ['invasao', 'Invasão'], ['personagem', 'Tema de personagem'], ['criatura', 'Tema de criatura'], ['despedida', 'Morte ou despedida'], ['creditos', 'Encerramento']];
const HORA = {
  abertura: 'opening title theme, bold memorable melody from the first seconds, builds to a strong ending', perseguicao: 'chase scene, breathless ostinato, never resting', invasao: 'invasion scene, danger arriving from every side, layers piling up',
  personagem: 'character theme, one distinctive singing melody', criatura: 'monster theme, menacing low motif that returns bigger each time', despedida: 'farewell scene, grief, sparse and slow, gentle ending', creditos: 'end credits theme, bittersweet, the main melody returns calmly',
};
// época ou lugar: muda os instrumentos sem tirar a marca do elemento
export const CONTEXTOS = [['', 'Qualquer'], ['medieval', 'Medieval'], ['antigo', 'Ritual antigo'], ['vitoriano', 'Vitoriano'], ['oeste', 'Velho Oeste'], ['sertao', 'Sertão'], ['anos80', 'Anos 80'], ['moderno', 'Moderno'], ['futuro', 'Futurista']];
const LUGAR = {
  medieval: 'medieval setting, lute, hurdy-gurdy, wooden flute, frame drums', antigo: 'ancient ritual setting, skin drums, bone flute, low droning horns', vitoriano: 'Victorian gothic setting, harpsichord, pipe organ, chamber strings',
  oeste: 'old west setting, twangy guitar, slide guitar, harmonica', sertao: 'Brazilian backlands setting, viola caipira, accordion, zabumba drum', anos80: '1980s setting, analog synthesizers, tape hiss, retro drum machine',
  moderno: 'modern urban setting, electric guitar textures, subtle electronic beats', futuro: 'futuristic science fiction setting, digital synthesizers, metallic textures',
};
const PALAVRAS = [['ritmo', 'very slow tempo', 'fast driving tempo'], ['percussao', 'no drums', 'heavy percussion'], ['distorcao', 'clean sound', 'heavily distorted textures'], ['sussurros', '', 'eerie whispers in the background'], ['sinos', '', 'prominent bells'], ['eletrico', '', 'electric glitches and static'], ['vazio', 'dense arrangement', 'long silences between notes'], ['grave', '', 'very deep sub bass']];

export const frase = (elemento, clima, perfil, extra = '', contexto = '', momento = '') => {
  const p = { ...PERFIS[elemento], ...perfil }, calma = clima === 'calmaria';
  return ['dark cinematic horror role-playing game soundtrack, instrumental, no vocals', LUGAR[contexto], SOM[elemento] || SOM.morte, CENA[clima], CENA_EL[elemento]?.[clima], HORA[momento], ...PALAVRAS.map(([k, pouco, muito]) => (p[k] >= 0.7 ? !(calma && (k === 'ritmo' || k === 'percussao')) && muito : p[k] <= 0.15 && pouco)), extra.trim()].filter(Boolean).join(', ');
};
const NOTA = { dó: 'C', 'dó#': 'C#', ré: 'D', 'ré#': 'D#', mi: 'E', fá: 'F', 'fá#': 'F#', sol: 'G', 'sol#': 'G#', lá: 'A', 'lá#': 'A#', si: 'B' };
// "Ré# menor" (medir.js) vira "D# minor"
export const tomIngles = (t) => { const [n, m] = String(t || '').toLowerCase().split(' '); return NOTA[n] ? `${NOTA[n]} ${m === 'maior' ? 'major' : 'minor'}` : ''; };
export function pedidoMusica({ elemento, clima, perfil, extra, contexto, momento, ref, tom, s = 1, duracao = 60 }) {
  const p = { ...PERFIS[elemento], ...perfil }, base = { confronto: 134, tensao: 72, exploracao: 80, calmaria: 66 }[clima];
  let bpm = ref?.bpm || base * (0.74 + 0.52 * p.ritmo);
  if (ref?.bpm && clima === 'confronto' && bpm < 95) bpm *= 2; else if (ref?.bpm && clima !== 'confronto' && bpm > 110) bpm /= 2;
  return { texto: frase(elemento, clima, perfil, extra, contexto, momento), bpm: Math.round(Math.max(40, Math.min(180, bpm))), tom: tom || ['D minor', 'A minor', 'C minor', 'E minor', 'F# minor', 'G minor'][s % 6], duracao };
}
// três ideias curtas de tema: melodia à frente, pouco acompanhamento
export const pedidoTema = (elemento, s) => ({ ...pedidoMusica({ elemento, clima: 'tensao', s, duracao: 15 }), texto: `short memorable leitmotif, one simple clear melody in the foreground, sparse accompaniment, instrumental, no vocals, dark cinematic horror, ${SOM[elemento] || SOM.morte}`, quantas: 3 });
