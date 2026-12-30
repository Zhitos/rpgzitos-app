// Tema de cada elemento: um trecho curto e marcante, enviado ou criado aqui, que as trilhas daquele elemento retomam.
import { h, avisar, baixar, limpo } from './tela.js';
import { medir } from './medir.js';
import { wav } from './som.js';
import { cor } from './visual.js';
import { TODOS, todosDe, elementosDe, elementoEm, rotuloEl } from './elementos.js';
import { sistema, aoTrocarSistema, conforme } from './sistema.js';
import { pedidoTema, tomIngles } from './pedido-musica.js';

const CH = 'rpgzitos-studio-temas', NOMES = new Map(TODOS), daqui = () => (sistema() === 'assim' ? todosDe('assim') : elementosDe(sistema()));
let T = {}, ouvintes = [], C = null;
try { T = JSON.parse(localStorage.getItem(CH) || '{}'); } catch { /* começa vazio */ }
const mudou = () => { try { localStorage.setItem(CH, JSON.stringify(T)); } catch { avisar('Não deu para guardar os temas neste aparelho.'); } ouvintes.forEach((f) => f()); };
export const temaDe = (el) => T[el] || null, aoMudarTemas = (f) => ouvintes.push(f), ligarTemas = (ctx) => (C = ctx);
const lerGuardado = (id) => C.idb('readonly', (s) => s.get(id));
export const DONO = 'O áudio é meu ou tenho permissão do autor para usar assim', AVISO_DONO = 'Confirme que você pode usar esse áudio.';

// abre um arquivo de som em 48 kHz estéreo
export async function abrirSom(f) {
  const a = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await f.arrayBuffer());
  return { e: a.getChannelData(0), d: a.getChannelData(a.numberOfChannels > 1 ? 1 : 0), taxa: 48000 };
}
const cortar = (s, de, dura) => { const i = Math.floor(de * s.taxa), n = i + Math.floor(dura * s.taxa), c = { e: s.e.slice(i, n), d: s.d.slice(i, n), taxa: s.taxa }, k = Math.floor(s.taxa * 0.02); for (const x of [c.e, c.d]) for (let j = 0; j < k && j < x.length; j++) { x[j] *= j / k; x[x.length - 1 - j] *= j / k; } return c; };
const medidas = (s) => { const m = medir(s.e, s.taxa); return m ? { bpm: m.bpm, tom: m.tom } : null; };
// o que a IA recebe de uma base: o áudio e o pulso dela
export const baseDe = (blob, m, modo, forca) => ({ base: { blob, modo, forca }, ref: m?.bpm ? { bpm: m.bpm } : undefined, tom: tomIngles(m?.tom) });
export const baseDoTema = async (el, forca) => { const t = T[el], b = t && (await lerGuardado(t.arquivo)); return b ? baseDe(b, t, 'tema', forca) : null; };
export async function guardarTema(el, blob, n) {
  const m = medidas(await abrirSom(blob)); if (!m) throw new Error('Esse trecho é curto ou baixo demais. Use pelo menos 5 segundos com som.');
  const velho = T[el]?.arquivo; T[el] = { n, arquivo: await C.guardarMusica(blob), ...m }; if (velho) C.apagarMusica(velho); mudou();
}
// o treino exportado leva junto o tema do elemento
export const temaParaExportar = async (el) => { const t = T[el], b = t && (await lerGuardado(t.arquivo)); return b ? { nome: t.n, dados: new Uint8Array(await b.arrayBuffer()) } : null; };

// a marca de cada elemento já estudado nas músicas do Ordem, em palavras: o áudio do tema fica só no aparelho da pessoa
const MARCA = { sangue: 'Nas músicas do Ordem, Sangue se reconhece pelo meio-tom: o peso fica numa nota grave que sobe só um pouquinho e volta. A melodia faz o mesmo: sobe três notas vizinhas, cai logo abaixo da primeira e retorna.' };

let mostrarTema = null;
// abre a parte Temas já no elemento, para enviar o áudio dele
export const abrirTema = (el) => mostrarTema?.(el);
export function secaoTemas({ motor, andamento, escolha }) {
  const corpo = h('div'), A = andamento(), arq = h('input', { type: 'file', accept: 'audio/*', hidden: true });
  let el = elementoEm('morte', sistema()), aberto = null, ideias = [], ocupado = false, parar = false, url = 0;
  const tirarIdeias = () => { ideias.forEach((x) => C.apagarMusica(x.arquivo)); ideias = []; };
  const toca = (ch, nome, op) => C.botaoSom(ch, 'musica', nome, () => ['musica', op()], false, true);
  arq.onchange = async () => {
    const f = arq.files[0]; arq.value = ''; if (!f) return;
    try { const s = await abrirSom(f), t = s.e.length / s.taxa; if (t < 5) return avisar('Escolha um áudio com pelo menos 5 segundos.'); aberto = { s, t, n: f.name.replace(/\.[^.]+$/, ''), de: 0, dura: Math.min(15, Math.floor(t)) }; tirarIdeias(); pintar(); } catch { avisar('Não consegui abrir esse arquivo. Use MP3, WAV, OGG ou FLAC.'); }
  };
  async function criar() {
    if (ocupado) return; ocupado = true; parar = false; aberto = null; tirarIdeias(); pintar(); const de = el;
    try {
      if (!(await motor.estado()).instalado) throw new Error('Instale a IA primeiro, em Criar arte.');
      const l = await motor.musica(pedidoTema(de, Math.floor(Math.random() * 6)), A.passo, () => parar);
      if (l) { const novas = []; for (const b of l) novas.push({ arquivo: await C.guardarMusica(b), b }); if (de === el) ideias = novas; else novas.forEach((x) => C.apagarMusica(x.arquivo)); }
    } catch (e) { avisar(e?.message || 'Não deu para criar os temas. Tente de novo.'); }
    ocupado = false; A.fim(); pintar();
  }
  const usar = async (blob, n) => { try { await guardarTema(el, blob, n); aberto = null; tirarIdeias(); pintar(); avisar(`Tema de ${NOMES.get(el)} guardado. As próximas trilhas dele já seguem esse tema.`); } catch (e) { avisar(e?.message || 'Não deu para guardar o tema.'); } };
  function trecho() {
    const a = aberto, seg = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`, diz = h('small', {}), dono = h('input', { type: 'checkbox', id: 'zDono' });
    const ini = h('input', { type: 'range', id: 'zIni', min: 0, step: 0.5, oninput: () => { a.de = +ini.value; conta(); } }), dura = h('select', { id: 'zDura', onchange: () => { a.dura = +dura.value; conta(); } }, [5, 8, 10, 15, 20].filter((v) => v <= a.t).map((v) => h('option', { value: v }, `${v} segundos`)));
    const conta = () => { ini.max = Math.max(0, a.t - a.dura); a.de = Math.min(a.de, +ini.max); ini.value = a.de; diz.textContent = `De ${seg(a.de)} a ${seg(a.de + a.dura)}, de um total de ${seg(a.t)}`; C.parar('z:t' + url); };
    if (![...dura.options].some((o) => +o.value === a.dura)) a.dura = +dura.options[dura.options.length - 1].value;
    dura.value = a.dura; conta(); const ch = 'z:t' + ++url;
    return h('div', { class: 'trecho' }, h('h3', {}, a.n), h('div', { class: 'campo' }, h('label', { for: 'zIni' }, 'Onde o tema começa'), ini, diz), h('div', { class: 'campo' }, h('label', { for: 'zDura' }, 'Tamanho'), dura), h('label', { class: 'marcar' }, dono, DONO),
      h('div', { class: 'linha' }, C.botaoSom(ch, 'musica', 'Ouvir o trecho', () => ['musica', { som: cortar(a.s, a.de, a.dura) }]), h('button', { type: 'button', class: 'primary', onclick: () => { if (!dono.checked) { dono.focus(); return avisar(AVISO_DONO); } usar(new Blob([wav(cortar(a.s, a.de, a.dura))], { type: 'audio/wav' }), a.n); } }, 'Usar este trecho'), h('button', { type: 'button', class: 'texto', onclick: () => { aberto = null; pintar(); } }, 'Cancelar')));
  }
  function pintar() {
    const t = T[el], nome = NOMES.get(el); sec.setAttribute('style', cor(el));
    corpo.replaceChildren(
      escolha('zEl', rotuloEl(sistema()), daqui().map(([k, n]) => [k, n, T[k] && 'com tema']), el, (v) => { if (ocupado) return pintar(); el = v; aberto = null; tirarIdeias(); pintar(); corpo.querySelector(`[value=${v}]`).focus(); }),
      t ? h('div', { class: 'faixa' }, toca('z:' + t.arquivo, `Tema de ${nome}`, () => ({ arquivo: t.arquivo })), h('div', {}, h('b', {}, `Tema de ${nome}`), h('p', {}, `${t.n}. ${t.bpm} batidas por minuto, ${t.tom}.`)), h('div', { class: 'f' }, h('button', { type: 'button', onclick: async () => baixar(`Tema de ${limpo(nome)}.wav`, await lerGuardado(t.arquivo)) }, 'Baixar'), h('button', { type: 'button', class: 'texto', onclick: () => { delete T[el]; mudou(); pintar(); setTimeout(() => { if (!Object.values(T).includes(t)) C.apagarMusica(t.arquivo); }, 10000); const de = el; avisar('Tema tirado.', ['Desfazer', () => { T[de] = t; mudou(); pintar(); }]); } }, 'Tirar')))
        : h('p', {}, `${nome} ainda não tem tema. Sem ele, as trilhas seguem só o som do elemento.`),
      MARCA[el] ? h('p', { class: 'dica' }, MARCA[el]) : '',
      aberto ? trecho() : h('div', { class: 'linha' }, h('button', { type: 'button', disabled: ocupado, onclick: () => arq.click() }, t ? 'Enviar outro trecho' : 'Enviar um trecho'), !motor.demo && h('button', { type: 'button', disabled: ocupado, onclick: criar }, 'Criar três opções com a IA'), ocupado && h('button', { type: 'button', onclick: () => (parar = true) }, 'Parar')),
      motor.demo ? h('p', { class: 'dica', style: 'margin-top:8px' }, 'No PC, o Studio também cria opções de tema para você escolher.') : '', A.e,
      ...ideias.map((x, i) => h('div', { class: 'faixa' }, toca('z:' + x.arquivo, `Opção ${i + 1}`, () => ({ arquivo: x.arquivo })), h('div', {}, h('b', {}, `Opção ${i + 1}`)), h('div', { class: 'f' }, h('button', { type: 'button', onclick: () => usar(x.b, 'Criado no Studio') }, 'Usar esta')))));
    C.pintarBotoes();
  }
  const sec = h('section', { id: 'temas', class: 'tinge' }, conforme('h2', (a) => `Tema de cada ${a ? 'mutação' : 'elemento'}`), h('p', {}, 'O tema é a melodia curta que marca cada um. Envie o trecho ou crie um: a IA usa esse desenho como base e refaz com outros instrumentos em cada trilha.'), corpo, arq);
  mostrarTema = (v) => { if (!ocupado && v !== el) { el = v; aberto = null; tirarIdeias(); pintar(); } sec.scrollIntoView(); corpo.querySelector('.linha button')?.focus({ preventScroll: true }); };
  aoTrocarSistema((v) => { el = elementoEm(el, v); aberto = null; tirarIdeias(); pintar(); }); ouvintes.push(pintar); pintar(); return sec;
}
