// Treinar IA, parte das músicas: cada arquivo é ligado a um elemento, e cada elemento vira um treino próprio.
import { h, avisar } from './tela.js';
import { TODOS, todosDe, elementosDe, elementoEm } from './elementos.js';
import { faixaDo } from './estudo-musicas.js';
import { reconhecer } from './faixas.js';
import { medir } from './medir.js';
import { lugar as ondeFica } from './aba-musicas.js';
import { frase, tomIngles, CONTEXTOS } from './pedido-musica.js';
import { sistema, aoTrocarSistema } from './sistema.js';

const NOMES = new Map(TODOS), daqui = () => (sistema() === 'assim' ? todosDe('assim') : elementosDe(sistema()));
const CLIMAS = [['exploracao', 'Investigação'], ['tensao', 'Suspense'], ['confronto', 'Combate'], ['calmaria', 'Calmaria']];
export const ACEITA = /\.(mp3|wav|ogg|flac|m4a|opus|aac)$/i;

export function painelMusicas({ motor, doSistema, andamento, escolha, campo, ritmos, recarregar }) {
  let l = [], ritmo = 'normal', el = 'sangue', contexto = '', parar = false, ocupado = false;
  const arq = h('input', { type: 'file', multiple: true, accept: 'audio/*', hidden: true }), pasta = h('input', { type: 'file', webkitdirectory: true, multiple: true, hidden: true });
  const lista = h('div'), conta = h('p', {}), est = h('p', { role: 'status' }), A = andamento();
  const nome = h('input', { type: 'text', id: 'uNome', maxlength: 45, placeholder: 'Ex.: Trilhas da nossa mesa' }), dono = h('input', { type: 'checkbox', id: 'uDono' });
  const bt = h('button', { type: 'button', class: 'primary', onclick: treinar }, 'Treinar'), bp = h('button', { type: 'button', hidden: true, onclick: () => (parar = true) }, 'Parar');
  const sel = (m, k, rotulo, op) => { const s = h('select', { 'aria-label': `${rotulo} de ${m.n}`, onchange: (e) => { m[k] = e.target.value; contar(); } }, op.map(([v, t]) => h('option', { value: v }, t))); s.value = m[k]; return s; };
  function contar() {
    const q = new Map(); for (const m of l) q.set(m.elemento, (q.get(m.elemento) || 0) + 1);
    const pouco = [...q].filter(([, n]) => n < 3).map(([e]) => NOMES.get(e));
    conta.textContent = l.length ? `${[...q].map(([e, n]) => `${NOMES.get(e)}: ${n}`).join(', ')}.${pouco.length ? ` Com menos de 3 músicas, ${pouco.join(' e ')} ${pouco.length > 1 ? 'aprendem' : 'aprende'} pouco e pode repetir demais.` : ''}` : '';
  }
  function pintar() {
    lista.replaceChildren(...l.map((m) => h('div', { class: 'ref' }, h('div', {}, h('b', {}, m.n), h('p', {}, `${m.bpm} batidas por minuto, ${m.tom}`)), h('div', { class: 'linha' }, sel(m, 'elemento', 'Elemento', daqui().some((e) => e[0] === m.elemento) ? daqui() : [...daqui(), [m.elemento, NOMES.get(m.elemento)]]), sel(m, 'clima', 'Clima', CLIMAS), sel(m, 'contexto', 'Contexto', CONTEXTOS.map(([v, t]) => [v, v ? t : 'Sem contexto'])), (() => { const t = h('input', { type: 'text', maxlength: 120, 'aria-label': `O que se ouve em ${m.n}`, placeholder: 'O que se ouve (opcional)', oninput: (e) => (m.extra = e.target.value) }); t.value = m.extra; return t; })(), h('button', { type: 'button', class: 'texto', onclick: () => { l = l.filter((x) => x !== m); pintar(); } }, 'Tirar')))));
    contar();
  }
  async function ler(e) {
    const fs = [...e.target.files].filter((f) => /^audio\//.test(f.type) || ACEITA.test(f.name)); e.target.value = '';
    if (!fs.length) return avisar('Não achei nenhuma música aí.');
    let ruim = 0;
    for (const [i, f] of fs.entries()) {
      est.textContent = `Lendo ${i + 1} de ${fs.length}: ${f.name}`;
      try {
        const a = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await f.arrayBuffer()), m = medir(a.getChannelData(0), a.sampleRate); if (!m) throw new Error('curta');
        const lugar = ondeFica(f.webkitRelativePath || f.name, daqui().map((e) => e[0]));
        l = [...l.filter((x) => x.n !== f.name), { f, n: f.name, elemento: lugar.elemento || el, clima: lugar.clima || (m.forca > 0.66 ? 'confronto' : 'tensao'), bpm: m.bpm, tom: m.tom, contexto, extra: '' }];
      } catch { ruim++; }
      await new Promise((r) => setTimeout(r));
    }
    est.textContent = ''; pintar(); if (ruim) avisar(`Não consegui usar ${ruim} ${ruim === 1 ? 'arquivo' : 'arquivos'}. Use MP3, WAV, OGG ou FLAC com mais de 10 segundos.`);
  }
  arq.onchange = ler; pasta.onchange = ler;
  async function treinar() {
    if (ocupado) return;
    if (!motor.demo) { if (!l.length) return avisar('Adicione as músicas primeiro.'); if (!nome.value.trim()) { nome.focus(); return avisar('Dê um nome ao treino.'); } if (!dono.checked) { dono.focus(); return avisar('Confirme que você pode usar essas músicas.'); } }
    ocupado = true; parar = false; bt.disabled = true; bp.hidden = false;
    const op = { nome: nome.value.trim(), ritmo, sis: sistema(), musicas: l.map((m) => ({ f: m.f, elemento: m.elemento, nomeElemento: NOMES.get(m.elemento), contexto: m.contexto, texto: frase(m.elemento, m.clima, undefined, [faixaDo(m.elemento, reconhecer(m.n)?.n)?.pedido, m.extra].filter(Boolean).join(', '), m.contexto), bpm: m.bpm, tom: tomIngles(m.tom) })) };
    try {
      const r = await (motor.demo ? motor.treinar(op, (t, v) => A.passo(`Demonstração: ${t === 'Preparando as imagens' ? 'Ouvindo as músicas' : t === 'Aprendendo o estilo' ? 'Aprendendo o som' : t}`, v), () => parar) : motor.treinarMusica(op, A.passo, () => parar));
      if (r) { await recarregar(); avisar('Treino pronto. Ele já aparece na aba Músicas.'); } else avisar(parar ? 'Treino parado.' : 'É assim que o treino aparece. No PC, o som de cada elemento fica guardado.');
    } catch (e) { avisar(e?.message || 'O treino parou com um erro. Tente de novo.'); }
    ocupado = false; bt.disabled = false; bp.hidden = true; A.fim();
  }
  const elE = h('div', { class: 'troca' }), porEl = () => { el = elementoEm(el, sistema()); elE.replaceChildren(escolha('uEl', `${sistema() === 'assim' ? 'Mutação' : 'Elemento'} das próximas músicas`, daqui(), el, (v) => (el = v))); pintar(); };
  aoTrocarSistema(porEl); porEl();
  return h('div', { class: 'passos' },
    h('section', {}, h('h2', {}, 'Músicas'), h('p', {}, 'Escolha arquivos que você já tem no aparelho e diga de qual elemento é cada um. Se estiverem em pastas como “Sangue” e “Morte”, o Studio marca sozinho. Ele também reconhece pelo nome as faixas da trilha do Ordem.'),
      elE, escolha('uCtx', 'Contexto das próximas músicas', CONTEXTOS, contexto, (v) => (contexto = v)),
      h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => arq.click() }, 'Adicionar músicas'), h('button', { type: 'button', onclick: () => pasta.click() }, 'Adicionar pasta'), arq, pasta), est, conta, lista),
    h('section', {}, h('h2', {}, 'Treino das músicas'), h('p', {}, 'Cada elemento vira um treino separado, para um não misturar com o outro. De 5 a 15 músicas por elemento já ensinam bem.'), h('div', { style: 'max-width:480px' }, campo('uNome', 'Nome do treino', nome), doSistema(), escolha('uRitmo', 'Tempo de treino', ritmos, ritmo, (v) => (ritmo = v)),
      h('p', { class: 'dica' }, 'Baixar ou ouvir uma música de graça não dá permissão para treinar com ela. Use músicas suas ou que o autor liberou para isso. Se ele pôs uma condição, como o app não virar produto, ela também vale para o treino que você exportar.'), h('label', { class: 'marcar' }, dono, 'As músicas são minhas ou tenho permissão do autor para treinar'), h('div', { class: 'linha' }, bt, bp), A.e)));
}
