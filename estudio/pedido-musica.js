// Escreve o pedido para a IA de música a partir do elemento, do clima e dos controles. O mesmo texto descreve as músicas no
// treino: assim o que ela aprende de um elemento volta quando ele é pedido. Em inglês, a língua que o modelo entende melhor.
import { PERFIS } from './som.js';
import { SOM_A, CENA_SOM_A, ABERTURA_A } from './assim.js';
import { faixaDo } from './estudo-musicas.js';

const SOM = {
  ...SOM_A,
  morte: 'slow dragging dark drone, reversed notes, bowed low strings, old ritual drums, detuned old piano, slightly distorted tape texture, decay, dust and rot',
  // medido em 41 músicas de Sangue do Ordem (22/12/2026); daqui só saíram números e palavras. Ver LEIA-ME.md, "O estudo de Sangue"
  sangue: 'dark progressive heavy metal and horror film score, growling bass, low cellos and brass, raw rage and pain, harmonic minor with grinding half-steps, one crawling melody that climbs three close notes, sinks just below the home note and returns',
  conhecimento: 'distant bells, glass textures, whispering choir pads without words, long sustained notes, ancient forbidden mystery, solemn wordless choir, low didgeridoo-like drone, distant ritual drums',
  energia: 'glitchy electric synths, crackling static, unstable arpeggios, irregular rhythm, chaotic neon tension, electric guitar feedback',
  medo: 'near silence, deep sub bass rumble, sparse dissonant strings, vast emptiness, creeping dread, a single lonely piano playing an odd melody',
  transmissao: 'cold synthesizers and electric piano, radio static, coded signal beeps repeating like a cipher, monotone wordless choir holding one syllable, eerie calm of a shared mind',
  intencao: 'dramatic violins and piano over electric guitar and bass, punchy live drums, wordless scat voices, one huge bell toll marking the turns, burning desire and conflict',
  assombracao: 'ghostly violins, slow deep drums, thin high choir, notes that drag and get stuck, trembling vibrations, a giant bell boom far away, dreamlike time out of order',
  contemplacao: 'melancholic violin and sparse banjo, fragile piano, piercing high tones, muffled bell tolling, long empty gaps, longing and withdrawal',
  realidade: 'grounded crime thriller score, muted piano, upright bass, brushed drums, distant city hum, everyday life with something slightly wrong underneath',
};
const CENA = {
  exploracao: 'investigation scene, curious and uneasy, steady soft pulse', tensao: 'suspense scene, slowly rising tension, no release',
  confronto: 'combat scene, intense and driving, full arrangement', calmaria: 'quiet scene, melancholic and calm, very soft',
};
// o mesmo elemento muda de instrumentos conforme a cena, como nas trilhas do Ordem
const CENA_EL = {
  ...CENA_SOM_A,
  sangue: {
    exploracao: 'clean electric guitar with chorus and reverb, electric piano, old church organ, almost no drums, slowly filling up',
    tensao: 'creepy marimba and glockenspiel over very deep sub bass, gong and timpani, pizzicato cello, long hushed start before distorted guitars creep in',
    confronto: 'full metal band from the first second, low down-tuned distorted guitars, palm-muted riff that pounds one low home note and lurches a half-step above it, heavy kick and snare drum kit, drum rolls, dense low end, one short quiet break before the biggest peak',
    calmaria: 'nylon acoustic guitar, sad electric piano, soft organ, wounded and tender, no drums',
  },
  morte: { exploracao: 'warped music box piano, reversed violin swells', tensao: 'tempo slowing down and dragging, ticking clock', confronto: 'relentless war drums that speed up and slow down, frantic violins', calmaria: 'lonely old piano, fading strings' },
  conhecimento: { exploracao: 'soft whispers, slow bells, curious plucked strings', tensao: 'whispering voices closing in, choir rising', confronto: 'majestic full choir, ritual drums, heavy guitars', calmaria: 'solemn choir in a vast cathedral' },
  energia: { exploracao: 'flickering synth pulses, radio noise', tensao: 'rising electronic alarm, stuttering beat', confronto: 'aggressive electronic rock, distorted synth bass, breakneck beat', calmaria: 'drifting neon synth pads' },
  medo: { exploracao: 'single piano notes far apart', tensao: 'one repeated piano note, breathing silence', confronto: 'huge low impacts between silences, desperate piano', calmaria: 'solo piano, fragile and infinite' },
  transmissao: { exploracao: 'electric piano over steady static, morse-like beeps', tensao: 'monotone choir growing louder, signal repeating faster', confronto: 'driving synthwave bass, alien choir, pounding electronic drums', calmaria: 'empty office muzak through a broken speaker' },
  intencao: { exploracao: 'plucked violin and piano, scheming mood', tensao: 'solo bass and whispered scat voices, bell toll', confronto: 'theatrical rock duel, racing violin and guitar, live drums', calmaria: 'intimate piano and violin, desire and regret' },
  assombracao: { exploracao: 'folk violin in the fog, slow frame drum', tensao: 'choir notes frozen in place, thunder-like bell', confronto: 'storm of drums and violins, booming bell', calmaria: 'lullaby violin, half asleep' },
  contemplacao: { exploracao: 'slow banjo and violin by the sea, distant bell', tensao: 'piercing high violin, dripping piano notes', confronto: 'frenzied banjo and violin, sudden silences, crashing bell', calmaria: 'tender piano, emptiness after joy' },
  realidade: { exploracao: 'detective mood, walking bass, soft electric piano', tensao: 'ticking pulse, low held strings, one wrong note returning', confronto: 'urgent drums and staccato strings, raw and close', calmaria: 'solo piano late at night, tired and honest' },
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
  // fora do combate, o rápido e cheio do elemento só entra se a pessoa mexeu no controle: a cena já diz quem toca
  const doElemento = (k) => clima !== 'confronto' && ['ritmo', 'percussao', 'vazio'].includes(k) && p[k] === PERFIS[elemento]?.[k];
  return [SOM_A[elemento] ? ABERTURA_A : 'dark cinematic horror role-playing game soundtrack, instrumental, no vocals', LUGAR[contexto], SOM[elemento] || SOM.morte, CENA[clima], CENA_EL[elemento]?.[clima], HORA[momento], ...PALAVRAS.map(([k, pouco, muito]) => (MEDIDO[elemento] && doElemento(k) ? '' : p[k] >= 0.7 ? !(calma && (k === 'ritmo' || k === 'percussao')) && muito : p[k] <= 0.15 && pouco)), extra.trim()].filter(Boolean).join(', ');
};
// batidas por minuto e tons que o estudo das músicas de um elemento mostrou; onde não há medida, vale a conta geral
const MEDIDO = { sangue: { bpm: { confronto: 123, tensao: 104, exploracao: 123, calmaria: 117 }, tons: ['E minor', 'D minor', 'E minor', 'A minor', 'D minor', 'C# minor'] } };
const NOTA = { dó: 'C', 'dó#': 'C#', ré: 'D', 'ré#': 'D#', mi: 'E', fá: 'F', 'fá#': 'F#', sol: 'G', 'sol#': 'G#', lá: 'A', 'lá#': 'A#', si: 'B' };
// "Ré# menor" (medir.js) vira "D# minor"
export const tomIngles = (t) => { const [n, m] = String(t || '').toLowerCase().split(' '); return NOTA[n] ? `${NOTA[n]} ${m === 'maior' ? 'major' : 'minor'}` : ''; };
export function pedidoMusica({ elemento, clima, perfil, extra, contexto, momento, como, ref, tom, s = 1, duracao = 60 }) {
  // "parecida com": a descrição da faixa estudada entra no pedido, e o pulso e o tom dela valem se não houver tema
  const f = faixaDo(elemento, como);
  const p = { ...PERFIS[elemento], ...perfil }, base = { confronto: 134, tensao: 72, exploracao: 80, calmaria: 66 }[clima];
  const med = MEDIDO[elemento], certo = med?.bpm[clima] && med.bpm[clima] * (1 + 0.52 * (p.ritmo - PERFIS[elemento].ritmo) + 0.05 * ((s % 3) - 1));
  let bpm = ref?.bpm || f?.bpm || certo || base * (0.74 + 0.52 * p.ritmo);
  if (ref?.bpm && clima === 'confronto' && bpm < 95) bpm *= 2; else if (ref?.bpm && clima !== 'confronto' && bpm > 110) bpm /= 2;
  return { texto: frase(elemento, clima, perfil, [f?.pedido, extra?.trim()].filter(Boolean).join(', '), contexto, momento), bpm: Math.round(Math.max(40, Math.min(180, bpm))), tom: tom || f?.tom || (med?.tons || ['D minor', 'A minor', 'C minor', 'E minor', 'F# minor', 'G minor'])[s % 6], duracao };
}
// três ideias curtas de tema: melodia à frente, pouco acompanhamento
export const pedidoTema = (elemento, s) => ({ ...pedidoMusica({ elemento, clima: 'tensao', s, duracao: 15 }), texto: `short memorable leitmotif, one simple clear melody in the foreground, sparse accompaniment, instrumental, no vocals, ${SOM_A[elemento] ? 'post-apocalyptic survival, organic' : 'dark cinematic horror'}, ${SOM[elemento] || SOM.morte}`, quantas: 3 });
