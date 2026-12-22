// Aba Músicas: um som para cada elemento, com controles, referências medidas nas músicas do grupo e todos os efeitos.
import { $, h, avisar, limpo, baixar } from './tela.js';
import { PERFIS, CONTROLES, SONS, somNome, somRepete, wav } from './som.js';
import { medir, resumir, lugarDaPasta } from './medir.js';
import { ELEMENTOS } from './lexico.js';
import { corDe } from './arte.js';

export const CLIMAS = [['exploracao', 'Investigação'], ['tensao', 'Suspense'], ['confronto', 'Combate'], ['calmaria', 'Calmaria']];
const JEITO = {
  morte: 'Lenta e arrastada, com uma distorção leve.', sangue: 'Intensa, com percussão forte e acelerada.', conhecimento: 'Sussurros, sinos e notas longas.', energia: 'Sons elétricos, falhas e ritmo imprevisível.', medo: 'Quase silêncio, graves profundos e tensão.',
  sombra: 'Lenta e baixa, com sussurros.', fogo: 'Rápida, com tambores.', gelo: 'Espaçada, com sinos.', natureza: 'Tambores e piano.', arcano: 'Sinos e um pouco de eletricidade.',
};
const AMOSTRAS = [['morte', 'tensao'], ['sangue', 'confronto'], ['conhecimento', 'tensao'], ['energia', 'confronto'], ['medo', 'tensao']];
const CH = 'rpgzitos-studio-som';
let E = { perfis: {}, refs: [], usar: true, feitas: [] };
try { E = { ...E, ...JSON.parse(localStorage.getItem(CH) || '{}') }; } catch { /* começa do padrão */ }
const gravar = () => { try { localStorage.setItem(CH, JSON.stringify(E)); } catch { avisar('Não deu para guardar os ajustes de som neste aparelho.'); } };
const refDe = (el, humor) => { const l = E.refs.filter((x) => x.elemento === el); const c = l.filter((x) => x.clima === humor); return resumir(c.length ? c : l.filter((x) => !x.clima)); };
// junta o que o grupo ajustou ao pedido de uma música
export function opMusica(op) {
  const ref = E.usar ? refDe(op.elemento, op.humor) : null, p = E.perfis[op.elemento];
  return { ...op, ...(p ? { perfil: p } : ref ? { perfil: { ...PERFIS[op.elemento], percussao: (PERFIS[op.elemento].percussao + ref.percussao) / 2 } } : {}), ...(ref ? { ref: { bpm: ref.bpm, maior: ref.maior } } : {}) };
}

export function abaMusicas(raiz, ctx) {
  let el = 'morte', clima = 'tensao';
  const nomes = new Map([...ELEMENTOS.op, ...ELEMENTOS.d2t]);
  const criador = h('div'), lista = h('div'), refs = h('div');
  const botao = (ch, nome, op) => ctx.botaoSom(ch, 'musica', nome, () => ['musica', op()], true, true);
  const salvarWav = (nome, op) => async (e) => { const b = e.currentTarget; b.disabled = true; try { await baixar(`${limpo(nome)}.wav`, new Blob([wav(await ctx.compor('musica', op()))], { type: 'audio/wav' })); } catch { avisar('Não deu para compor essa música. Tente de novo.'); } b.disabled = false; };
  const escolha = (nome, titulo, l, v, muda) => h('fieldset', { class: 'escolha' }, h('legend', {}, titulo), l.map(([id, n]) => h('label', {}, h('input', { type: 'radio', name: nome, value: id, checked: id === v, onchange: () => muda(id) }), h('span', {}, nome === 'mEl' && h('i', { style: `--c:${corDe(id)}` }), n))));

  function pintarCriador() {
    const p = { ...PERFIS[el], ...E.perfis[el] }, ref = E.usar && refDe(el, clima);
    criador.replaceChildren(
      escolha('mEl', 'Elemento', [...ELEMENTOS.op, ...ELEMENTOS.d2t], el, (v) => { el = v; pintarCriador(); criador.querySelector(`[value=${v}]`).focus(); }),
      escolha('mCl', 'Clima', CLIMAS, clima, (v) => { clima = v; pintarCriador(); criador.querySelector(`[value=${v}]`).focus(); }),
      h('p', { class: 'intro' }, JEITO[el], ref && ` Seguindo ${ref.n} ${ref.n === 1 ? 'música sua' : 'músicas suas'}: por volta de ${ref.bpm} batidas por minuto.`),
      ...CONTROLES.map(([k, n, a, b]) => h('div', { class: 'controle' }, h('label', { for: 'c-' + k }, n), h('input', { type: 'range', id: 'c-' + k, min: 0, max: 1, step: 0.05, value: p[k], onchange: (e) => { E.perfis[el] = { ...PERFIS[el], ...E.perfis[el], [k]: +e.target.value }; gravar(); volta.disabled = false; } }), h('small', {}, h('span', {}, a), h('span', {}, b)))),
      h('div', { class: 'linha', style: 'margin-top:16px' }, h('button', { type: 'button', class: 'primary', onclick: criar }, 'Criar música')));
    const volta = h('button', { type: 'button', disabled: !E.perfis[el], onclick: () => { delete E.perfis[el]; gravar(); pintarCriador(); } }, 'Voltar ao som padrão');
    criador.lastChild.append(volta);
  }
  function criar() {
    const s = ctx.novaSemente(), op = opMusica({ humor: clima, elemento: el, s }), n = E.feitas.filter((x) => x.op.elemento === el && x.op.humor === clima).length + 1;
    const m = { id: 'x' + s.toString(36), n: `${nomes.get(el)}, ${CLIMAS.find((c) => c[0] === clima)[1].toLowerCase()} ${n}`, op };
    E.feitas = [m, ...E.feitas].slice(0, 60); gravar(); pintarLista(); ctx.tocar('m:' + m.id, 'musica', m.n, ['musica', op], true);
  }
  function pintarLista() {
    lista.replaceChildren(...(E.feitas.length ? E.feitas.map((m) => h('div', { class: 'faixa' }, botao('m:' + m.id, m.n, () => m.op), h('div', {}, h('b', {}, m.n), h('p', {}, JEITO[m.op.elemento])), h('div', { class: 'f' }, h('button', { type: 'button', onclick: salvarWav(m.n, () => m.op) }, 'Baixar'), h('button', { type: 'button', class: 'texto', onclick: () => { ctx.parar('m:' + m.id); const i = E.feitas.indexOf(m); E.feitas.splice(i, 1); gravar(); pintarLista(); avisar('Música apagada.', ['Desfazer', () => { E.feitas.splice(i, 0, m); gravar(); pintarLista(); }]); } }, 'Apagar')))) : [h('div', { class: 'nadinha' }, h('b', {}, 'Nenhuma música criada ainda'), 'Escolha o elemento e o clima e use Criar música.')]));
    ctx.pintarBotoes();
  }

  // ------------------------------------------------------------ referências: mede e guarda só os números
  const arq = h('input', { type: 'file', multiple: true, accept: 'audio/*', hidden: true }), pasta = h('input', { type: 'file', webkitdirectory: true, multiple: true, hidden: true });
  const lerRefs = async (e) => {
    const fs = [...e.target.files].filter((f) => /^audio\//.test(f.type) || /\.(mp3|wav|ogg|flac|m4a|opus)$/i.test(f.name)); e.target.value = '';
    if (!fs.length) return avisar('Não achei nenhuma música aí.');
    const ids = [...nomes.keys()]; let ok = 0, sem = 0;
    for (const [i, f] of fs.entries()) {
      est.textContent = `Medindo ${i + 1} de ${fs.length}: ${f.name}`;
      try {
        const c = new OfflineAudioContext(1, 1, 22050), a = await c.decodeAudioData(await f.arrayBuffer()), m = medir(a.getChannelData(0), a.sampleRate); if (!m) throw new Error('curta');
        const l = lugarDaPasta(f.webkitRelativePath || f.name, ids), n = f.name.replace(/\.[^.]+$/, '');
        E.refs = [...E.refs.filter((x) => x.n !== n), { n, elemento: l.elemento || el, clima: l.clima || '', ...m }]; ok++;
      } catch { sem++; }
      await new Promise((r) => setTimeout(r));
    }
    est.textContent = ''; gravar(); pintarRefs(); pintarCriador(); avisar(`${ok} ${ok === 1 ? 'música medida' : 'músicas medidas'}.${sem ? ` ${sem} não ${sem === 1 ? 'pôde ser lida' : 'puderam ser lidas'}.` : ''}`);
  };
  arq.onchange = lerRefs; pasta.onchange = lerRefs;
  const est = h('p', { role: 'status' });
  function pintarRefs() {
    const sel = (m, k, l) => { const s = h('select', { 'aria-label': `${k === 'elemento' ? 'Elemento' : 'Clima'} de ${m.n}`, onchange: (e) => { m[k] = e.target.value; gravar(); pintarCriador(); } }, l.map(([v, t]) => h('option', { value: v }, t))); s.value = m[k]; return s; };
    refs.replaceChildren(E.refs.length ? h('label', { class: 'marcar' }, h('input', { type: 'checkbox', checked: E.usar, onchange: (e) => { E.usar = e.target.checked; gravar(); pintarCriador(); } }), 'Seguir o ritmo e a força dessas músicas nas trilhas novas') : '',
      ...E.refs.map((m) => h('div', { class: 'ref' }, h('div', {}, h('b', {}, m.n), h('p', {}, `${m.bpm} batidas por minuto, ${m.tom}, ${m.forca > 0.66 ? 'forte' : m.forca > 0.33 ? 'média' : 'suave'}`)), h('div', { class: 'linha' }, sel(m, 'elemento', [...nomes]), sel(m, 'clima', [['', 'Qualquer clima'], ...CLIMAS]), h('button', { type: 'button', class: 'texto', onclick: () => { E.refs = E.refs.filter((x) => x !== m); gravar(); pintarRefs(); pintarCriador(); } }, 'Tirar')))));
  }

  raiz.append(h('div', { class: 'pagina' }, h('h1', {}, 'Músicas'), h('p', { class: 'intro' }, 'As trilhas são compostas aqui mesmo, por síntese. Cada elemento tem um som próprio, e você pode mudar cada um.'),
    h('section', { id: 'amostras' }, h('h2', {}, 'Ouça os cinco elementos'), h('p', {}, 'Uma amostra curta de cada um. A primeira vez leva alguns segundos para compor.'), AMOSTRAS.map(([e, c]) => { const op = () => ({ humor: c, elemento: e, s: 7, curta: true }), n = `Amostra de ${nomes.get(e)}`; return h('div', { class: 'faixa' }, botao('a:' + e, n, op), h('div', {}, h('b', {}, nomes.get(e)), h('p', {}, JEITO[e])), h('div', { class: 'f' }, h('button', { type: 'button', onclick: salvarWav(n, op) }, 'Baixar'))); })),
    h('section', {}, h('h2', {}, 'Criar uma música'), h('div', { class: 'duas', style: '--x:1' }, criador, lista)),
    h('section', {}, h('h2', {}, 'Suas músicas como referência'), h('p', {}, 'Escolha arquivos de música que você já tem. O Studio mede ritmo, tom e força aqui no aparelho e usa só esses números: não copia a melodia e não envia nada. Separe em pastas como “Sangue” e “Combate” para ele saber onde usar.'), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => pasta.click() }, 'Escolher pasta'), h('button', { type: 'button', onclick: () => arq.click() }, 'Escolher músicas'), arq, pasta), est, refs),
    h('section', {}, h('h2', {}, 'Sons'), h('p', {}, 'Efeitos e ambientes para usar na soundboard, todos com menos de 15 segundos.'), h('div', { class: 'sons' }, Object.keys(SONS).map((k) => ctx.botaoSom('s:' + k, 'som', somNome(k), () => ['som', { som: k, s: 5, elemento: el, tam: 'Grande' }], somRepete(k)))))));
  pintarCriador(); pintarLista(); pintarRefs();
}
