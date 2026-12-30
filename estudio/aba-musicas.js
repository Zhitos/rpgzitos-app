// Aba Músicas: trilhas pela IA local (no PC) ou por síntese, um som para cada elemento, com controles e referências medidas nas músicas do grupo.
import { h, avisar, limpo, baixar } from './tela.js';
import { PERFIS, CONTROLES, wav } from './som.js';
import { medir, resumir, lugarDaPasta } from './medir.js';
import { elementoAtual } from './lexico.js';
import { TODOS, elementosDe, todosDe, semElemento, elementoEm, rotuloEl } from './elementos.js';
import { FALA_SOM_A } from './assim.js';
import { faixasDe, reconhecer } from './faixas.js';
import { ESTUDO, faixaDo } from './estudo-musicas.js';
import { secaoTemas, temaDe, abrirTema, aoMudarTemas, baseDoTema, baseDe, abrirSom, DONO, AVISO_DONO } from './aba-temas.js';
import { pedidoMusica, CONTEXTOS, MOMENTOS } from './pedido-musica.js';
import { escolha, cabeca, tingir, selo, cor } from './visual.js';
import { sistema, aoTrocarSistema, conforme, contextoDo } from './sistema.js';
import { motor, treinosDe, aoMudarTreinos, recarregar, andamento } from './aba-ia.js';

export const CLIMAS = [['exploracao', 'Investigação'], ['tensao', 'Suspense'], ['confronto', 'Combate'], ['calmaria', 'Calmaria']];
const JEITO = {
  ...FALA_SOM_A,
  morte: 'Lenta e arrastada, com uma distorção leve.', sangue: 'Intensa, com percussão forte e acelerada.', conhecimento: 'Sussurros, sinos e notas longas.', energia: 'Sons elétricos, falhas e ritmo imprevisível.', medo: 'Quase silêncio, graves profundos e tensão.',
  transmissao: 'Sintetizadores frios, coro numa sílaba só e bipes em código.', intencao: 'Violinos, guitarra e bateria, com um sino que marca as viradas.', assombracao: 'Violinos arrastados, tambores fundos, notas que travam e um sino distante.', contemplacao: 'Violino e piano sozinhos, sons agudos, sino abafado e muito vazio.',
};
const AMOSTRAS_A = [['evolutiva', 'confronto'], ['adaptativa', 'exploracao'], ['inoportuna', 'tensao'], ['singular', 'exploracao'], ['humana', 'tensao']];
const AMOSTRAS = [['morte', 'tensao'], ['sangue', 'confronto'], ['conhecimento', 'tensao'], ['energia', 'confronto'], ['medo', 'tensao'], ['transmissao', 'tensao'], ['intencao', 'confronto'], ['assombracao', 'tensao'], ['contemplacao', 'tensao']];
const CH = 'rpgzitos-studio-som';
let E = { perfis: {}, refs: [], usar: true, feitas: [], modo: 'ia' };
try { E = { ...E, ...JSON.parse(localStorage.getItem(CH) || '{}') }; } catch { /* começa do padrão */ }
for (const x of E.feitas) x.op.elemento = elementoAtual(x.op.elemento); for (const x of E.refs) x.elemento = elementoAtual(x.elemento);
const gravar = () => { try { localStorage.setItem(CH, JSON.stringify(E)); } catch { avisar('Não deu para guardar os ajustes de som neste aparelho.'); } };
const refDe = (el, humor) => { const l = E.refs.filter((x) => x.elemento === el); const c = l.filter((x) => x.clima === humor); return resumir(c.length ? c : l.filter((x) => !x.clima)); };
// junta o que o grupo ajustou ao pedido de uma música
export function opMusica(op) {
  const ref = E.usar ? refDe(op.elemento, op.humor) : null, p = E.perfis[op.elemento];
  return { ...op, ...(p ? { perfil: p } : ref ? { perfil: { ...PERFIS[op.elemento], percussao: (PERFIS[op.elemento].percussao + ref.percussao) / 2 } } : {}), ...(ref ? { ref: { bpm: ref.bpm, maior: ref.maior } } : {}) };
}

// quantos dos oito passos da IA seguem a base
const FORCAS = [[0.375, 'Leve'], [0.625, 'Média'], [0.875, 'Forte']];
// treino e base: undefined usa o treino mais novo e o tema daquele elemento; '' e null não usam nada
export async function comporIA({ elemento, clima, extra = '', contexto = '', momento = '', como = '', duracao = 60, treino, base, sis = sistema() }, passo, parou = () => false) {
  if (!(await motor.estado()).instalado) throw new Error('Instale a IA primeiro, em Criar arte.');
  if (treino === undefined) { await recarregar(); treino = treinosDe('musica', elemento, sis)[0]?.id || ''; }
  const ref = E.usar ? refDe(elemento, clima) : null;
  if (base === undefined) base = await baseDoTema(elemento, 0.625);
  const l = await motor.musica({ ...pedidoMusica({ elemento, clima, extra, contexto, momento, como, duracao, ref: base?.ref || ref, tom: base?.tom, perfil: E.perfis[elemento], s: Math.floor(Math.random() * 6) }), treino, base: base?.base }, passo, parou);
  return l && l[0];
}

// a pasta manda; sem ela, o nome de uma faixa conhecida do Ordem diz o elemento e o clima
export function lugar(caminho, ids) { const p = lugarDaPasta(caminho, ids), f = reconhecer(caminho); return { elemento: p.elemento || f?.els[0] || '', clima: p.clima || f?.climas[0] || '' }; }
export function abaMusicas(raiz, ctx) {
  let fino = false, el = 'morte', clima = 'tensao', extra = '', momento = '', como = '', contexto = contextoDo(sistema()), seguir = 'tema', forca = 0.625, dele = null, duracao = 60, estilo, ocupado = false, parar = false;
  const nomes = new Map(TODOS), daqui = () => todosDe(sistema()); el = elementoEm(el, sistema());
  const criador = h('div'), lista = h('div'), refs = h('div');
  const botao = (ch, nome, op) => ctx.botaoSom(ch, 'musica', nome, () => ['musica', op()], true, true);
  const salvarWav = (nome, op) => async (e) => { const b = e.currentTarget; b.disabled = true; try { await baixar(`${limpo(nome)}.wav`, new Blob([wav(await ctx.compor('musica', op()))], { type: 'audio/wav' })); } catch { avisar('Não deu para compor essa música. Tente de novo.'); } b.disabled = false; };

  const arqBase = h('input', { type: 'file', accept: 'audio/*', hidden: true });
  arqBase.onchange = async () => { const f = arqBase.files[0]; arqBase.value = ''; if (!f) return; try { const s = await abrirSom(f), m = medir(s.e, s.taxa); if (!m) return avisar('Escolha uma música com mais de 5 segundos.'); dele = { f, m, n: f.name.replace(/\.[^.]+$/, '') }; pintarCriador(); } catch { avisar('Não consegui abrir esse arquivo. Use MP3, WAV, OGG ou FLAC.'); } };
  const A = andamento(), bp = h('button', { type: 'button', hidden: true, onclick: () => (parar = true) }, 'Parar'), bc = h('button', { type: 'button', class: 'primary', onclick: criar }, 'Criar música');
  const COMO = [['ia', 'IA'], ['sintese', 'Simples']];
  function camposIA() {
    const l = treinosDe('musica', el), t = h('select', { id: 'mTreino', onchange: (e) => (estilo = e.target.value) }, h('option', { value: '' }, 'Sem treino'), l.map((x) => h('option', { value: x.id }, x.nome)));
    t.value = estilo ?? l[0]?.id ?? ''; if (t.selectedIndex < 0) t.value = l[0]?.id || ''; estilo = t.value;
    const x = h('textarea', { id: 'mExtra', rows: 3, maxlength: 400, placeholder: 'Ex.: piano desafinado, chuva ao fundo, coro distante', oninput: (e) => (extra = e.target.value) }); x.value = extra;
    const d = h('select', { id: 'mDur', onchange: (e) => (duracao = +e.target.value) }, [[30, '30 segundos'], [60, '1 minuto'], [120, '2 minutos'], [180, '3 minutos']].map(([v, n]) => h('option', { value: v }, n))); d.value = duracao;
    const tema = temaDe(el), onde = seguir === 'tema' && !tema ? 'nada' : seguir, dono = h('input', { type: 'checkbox', id: 'mDono', checked: !!dele?.dono, onchange: (e) => { if (dele) dele.dono = e.target.checked; } });
    const base = h('div', {}, escolha('mSeg', 'Seguir um áudio', [['nada', 'Nenhum'], ...(tema ? [['tema', `Tema de ${nomes.get(el)}`]] : []), ['musica', 'Uma música minha']], onde, (v) => { seguir = v; pintarCriador(); criador.querySelector(`[name=mSeg][value=${v}]`).focus(); }),
      onde === 'musica' && h('div', { class: 'linha', style: 'margin-bottom:12px' }, h('button', { type: 'button', onclick: () => arqBase.click() }, dele ? 'Trocar a música' : 'Escolher a música'), dele && h('span', {}, `${dele.n}. ${dele.m.bpm} batidas por minuto, ${dele.m.tom}.`)),
      onde === 'musica' && dele && h('label', { class: 'marcar' }, dono, DONO),
      onde !== 'nada' && escolha('mFor', 'Quanto seguir', FORCAS, forca, (v) => (forca = v)),
      h('p', { class: 'dica' }, onde === 'tema' ? 'A melodia do tema volta em alguns momentos, com os instrumentos desta trilha. Quanto mais forte, mais inteira ela aparece.' : onde === 'musica' ? 'A trilha acompanha a melodia e o ritmo dessa música do começo ao fim, com outros instrumentos.' : tema ? 'A IA compõe do zero, sem o tema.' : 'A IA compõe do zero. Para ela seguir uma melodia sua, crie o tema deste elemento na parte Temas.'));
    const c = escolha('mCtx', 'Contexto', CONTEXTOS, contexto, (v) => (contexto = v));
    const hora = h('select', { id: 'mHora', onchange: (e) => (momento = e.target.value) }, MOMENTOS.map(([v, n]) => h('option', { value: v }, n))); hora.value = momento;
    const nf = Object.keys(ESTUDO[el]?.faixas || {}).sort((a, b) => a.localeCompare(b, 'pt')); if (!nf.includes(como)) como = '';
    const dizComo = h('p', { class: 'dica' }), mudaComo = () => { const f = faixaDo(el, como); dizComo.textContent = f ? `${f.x} A IA recebe essa descrição${tema && onde === 'tema' ? ', com o ritmo do tema' : ` e ${f.bpm} batidas por minuto`}.` : 'A IA segue os padrões gerais do elemento.'; };
    const parecida = nf.length ? h('div', { class: 'campo' }, h('label', { for: 'mComo' }, 'Parecida com'), (() => { const s = h('select', { id: 'mComo', onchange: (e) => { como = e.target.value; mudaComo(); } }, h('option', { value: '' }, 'Nenhuma em especial'), nf.map((n) => h('option', { value: n }, n))); s.value = como; return s; })(), dizComo) : ''; mudaComo();
    return [parecida, c, h('div', { class: 'campo' }, h('label', { for: 'mHora' }, 'Momento da sessão'), hora), base, h('div', { class: 'campo' }, h('label', { for: 'mExtra' }, 'O que mais ela deve ter'), x), h('div', { class: 'par' }, h('div', {}, h('label', { for: 'mTreino' }, 'Som treinado'), t), h('div', {}, h('label', { for: 'mDur' }, 'Duração'), d))];
  }
  // as faixas do Ordem com este elemento, para ouvir antes de pedir; abrem no Spotify
  let ouvindo = false;
  function ouvir() {
    const l = faixasDe(el, clima), nome = CLIMAS.find((c) => c[0] === clima)[1].toLowerCase(), da = l.filter((f) => f.climas.includes(clima)).length;
    if (!l.length) return '';
    return h('details', { class: 'fino', open: ouvindo, ontoggle: (e) => (ouvindo = e.target.open) }, h('summary', {}, `Ouvir no Ordem: ${l.length} ${l.length === 1 ? 'faixa' : 'faixas'} de ${nomes.get(el)}`), h('p', { class: 'dica' }, da ? `As de ${nome} vêm primeiro. Abrem no Spotify e servem só de referência.` : `Nenhuma é de ${nome}. Abrem no Spotify e servem só de referência.`),
      h('ul', { class: 'faixasO' }, l.map((f) => h('li', {}, h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.n), h('small', {}, ` ${f.climas.map((k) => CLIMAS.find((c) => c[0] === k)[1]).join(' e ')}, ${f.temporada}`), faixaDo(el, f.n) && h('p', {}, faixaDo(el, f.n).x)))));
  }
  // o que o estudo mostrou de comum entre as músicas do elemento
  let lendo = false;
  function estudo() {
    const e = ESTUDO[el]; if (!e) return '';
    return h('details', { class: 'fino', open: lendo, ontoggle: (ev) => (lendo = ev.target.open) }, h('summary', {}, `O que marca ${nomes.get(el)}: ${Object.keys(e.faixas).length} músicas estudadas`), h('p', {}, e.resumo), h('ul', { class: 'faixasO' }, e.padroes.map(([n, x]) => h('li', {}, h('b', {}, n), h('p', {}, x)))), h('p', { class: 'dica' }, 'Medido por programa. A IA já recebe esses padrões em cada pedido.'));
  }
  function pintarCriador() {
    const p = { ...PERFIS[el], ...E.perfis[el] }, ref = E.usar && refDe(el, clima);
    const ia = E.modo === 'ia'; tingir(raiz, el);
    criador.replaceChildren(
      escolha('mModo', 'Como criar', COMO, E.modo, (v) => { E.modo = v; gravar(); pintarCriador(); criador.querySelector(`[value=${v}]`).focus(); }),
      h('p', { class: 'dica' }, ia ? (motor.demo ? 'A IA compõe com som de instrumentos, mas só no PC. Aqui você ouve a versão simples.' : 'Compõe no seu computador, com som de instrumentos. Usa o som que você treinou para o elemento.') : 'Feita por síntese, na hora e em qualquer aparelho.'),
      escolha('mEl', rotuloEl(sistema()), [...elementosDe(sistema()), semElemento(sistema())], el, (v) => { el = v; estilo = undefined; pintarCriador(); if (!E.feitas.length) pintarLista(); criador.querySelector(`[value=${v}]`).focus(); }),
      escolha('mCl', 'Clima', CLIMAS, clima, (v) => { clima = v; pintarCriador(); criador.querySelector(`[value=${v}]`).focus(); }),
      h('p', { class: 'intro' }, JEITO[el], ref && ` Seguindo ${ref.n} ${ref.n === 1 ? 'música sua' : 'músicas suas'}: por volta de ${ref.bpm} batidas por minuto.`),
      estudo(), ouvir(),
      ...(ia ? camposIA() : []),
      h('details', { class: 'fino', open: fino, ontoggle: (e) => (fino = e.target.open) }, h('summary', {}, 'Ajuste fino do som'), CONTROLES.map(([k, n, a, b]) => h('div', { class: 'controle' }, h('label', { for: 'c-' + k }, n), h('input', { type: 'range', id: 'c-' + k, min: 0, max: 1, step: 0.05, value: p[k], onchange: (e) => { E.perfis[el] = { ...PERFIS[el], ...E.perfis[el], [k]: +e.target.value }; gravar(); volta.disabled = false; } }), h('small', {}, h('span', {}, a), h('span', {}, b))))),
      h('div', { class: 'linha', style: 'margin-top:16px' }, bc, bp), A.e);
    const volta = h('button', { type: 'button', disabled: !E.perfis[el], onclick: () => { delete E.perfis[el]; gravar(); pintarCriador(); } }, 'Voltar ao som padrão');
    bp.after(volta);
  }
  async function criar() {
    if (E.modo === 'ia' && !motor.demo) {
      if (ocupado) return;
      const com = seguir === 'tema' && !temaDe(el) ? 'nada' : seguir;
      if (com === 'musica') { if (!dele) return avisar('Escolha a música que a trilha vai seguir.'); if (!dele.dono) { criador.querySelector('#mDono').focus(); return avisar(AVISO_DONO); } }
      ocupado = true; parar = false; bc.disabled = true; bp.hidden = false; const de = el, cl = clima, tx = extra.trim(), ct = contexto, mo = momento, cm = como, fo = forca, md = dele;
      try {
        const b = await comporIA({ elemento: de, clima: cl, extra: tx, contexto: ct, momento: mo, como: cm, duracao, treino: estilo, base: com === 'nada' ? null : com === 'tema' ? await baseDoTema(de, fo) : baseDe(md.f, md.m, 'musica', fo) }, A.passo, () => parar);
        if (b) { const arquivo = await ctx.guardarMusica(b), n = E.feitas.filter((x) => x.op.elemento === de).length + 1, m = { id: 'x' + arquivo.slice(4), n: `${nomes.get(de)}, ${CLIMAS.find((c) => c[0] === cl)[1].toLowerCase()} ${n}`, x: [ct && CONTEXTOS.find((c) => c[0] === ct)[1], mo && MOMENTOS.find((c) => c[0] === mo)[1], cm && `Parecida com ${cm}`, com === 'tema' && 'Com o tema do elemento', com === 'musica' && `Seguindo ${md.n}`, tx].filter(Boolean).join('. '), op: { elemento: de, humor: cl, arquivo } }; E.feitas = [m, ...E.feitas]; gravar(); pintarLista(); ctx.tocar('m:' + m.id, 'musica', m.n, ['musica', m.op], true); }
      } catch (e) { avisar(e?.message || 'Não deu para compor. Tente de novo.'); }
      ocupado = false; bc.disabled = false; bp.hidden = true; A.fim(); return;
    }
    const s = ctx.novaSemente(), op = opMusica({ humor: clima, elemento: el, s }), n = E.feitas.filter((x) => x.op.elemento === el && x.op.humor === clima).length + 1;
    const m = { id: 'x' + s.toString(36), n: `${nomes.get(el)}, ${CLIMAS.find((c) => c[0] === clima)[1].toLowerCase()} ${n}`, op };
    E.feitas = [m, ...E.feitas]; gravar(); pintarLista(); ctx.tocar('m:' + m.id, 'musica', m.n, ['musica', op], true);
  }
  function pintarLista() {
    lista.replaceChildren(...(E.feitas.length ? E.feitas.map((m) => h('div', { class: 'faixa tinge', style: cor(m.op.elemento) }, botao('m:' + m.id, m.n, () => m.op), h('div', {}, h('b', {}, m.n), h('p', {}, m.op.arquivo ? `Feita pela IA.${m.x ? ` ${m.x}` : ''}` : JEITO[m.op.elemento])), h('div', { class: 'f' }, h('button', { type: 'button', onclick: salvarWav(m.n, () => m.op) }, 'Baixar'), h('button', { type: 'button', class: 'texto', onclick: () => { ctx.parar('m:' + m.id); const i = E.feitas.indexOf(m); E.feitas.splice(i, 1); gravar(); pintarLista(); if (m.op.arquivo) setTimeout(() => { if (!E.feitas.includes(m)) ctx.apagarMusica(m.op.arquivo); }, 10000); avisar('Música apagada.', ['Desfazer', () => { E.feitas.splice(i, 0, m); gravar(); pintarLista(); }]); } }, 'Apagar')))) : [h('div', { class: 'nadinha' }, selo(el), h('b', {}, 'Nenhuma música criada ainda'), `Escolha ${sistema() === 'assim' ? 'a mutação' : 'o elemento'} e o clima e use Criar música.`)]));
    ctx.pintarBotoes();
  }

  // ------------------------------------------------------------ referências: mede e guarda só os números
  const arq = h('input', { type: 'file', multiple: true, accept: 'audio/*', hidden: true }), pasta = h('input', { type: 'file', webkitdirectory: true, multiple: true, hidden: true });
  const lerRefs = async (e) => {
    const fs = [...e.target.files].filter((f) => /^audio\//.test(f.type) || /\.(mp3|wav|ogg|flac|m4a|opus)$/i.test(f.name)); e.target.value = '';
    if (!fs.length) return avisar('Não achei nenhuma música aí.');
    const ids = daqui().map((e) => e[0]); let ok = 0, sem = 0;
    for (const [i, f] of fs.entries()) {
      est.textContent = `Medindo ${i + 1} de ${fs.length}: ${f.name}`;
      try {
        const c = new OfflineAudioContext(1, 1, 22050), a = await c.decodeAudioData(await f.arrayBuffer()), m = medir(a.getChannelData(0), a.sampleRate); if (!m) throw new Error('curta');
        const l = lugar(f.webkitRelativePath || f.name, ids), n = f.name.replace(/\.[^.]+$/, '');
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
      ...E.refs.map((m) => h('div', { class: 'ref' }, h('div', {}, h('b', {}, m.n), h('p', {}, `${m.bpm} batidas por minuto, ${m.tom}, ${m.forca > 0.66 ? 'forte' : m.forca > 0.33 ? 'média' : 'suave'}`)), h('div', { class: 'linha' }, sel(m, 'elemento', daqui().some((e) => e[0] === m.elemento) ? daqui() : [...daqui(), [m.elemento, nomes.get(m.elemento)]]), sel(m, 'clima', [['', 'Qualquer clima'], ...CLIMAS]), h('button', { type: 'button', class: 'texto', onclick: () => { E.refs = E.refs.filter((x) => x !== m); gravar(); pintarRefs(); pintarCriador(); } }, 'Tirar')))));
  }

  // cada elemento toca o áudio enviado como tema; sem tema, a amostra feita por síntese
  const discos = h('div', { class: 'discos' });
  function pintarDiscos() {
    discos.replaceChildren(...(sistema() === 'assim' ? AMOSTRAS_A : AMOSTRAS).map(([e, c]) => {
      const t = temaDe(e), op = () => (t ? { arquivo: t.arquivo } : { humor: c, elemento: e, s: 7, curta: true }), n = t ? `Tema de ${nomes.get(e)}` : `Amostra de ${nomes.get(e)}`;
      return h('article', { class: 'disco tinge', style: cor(e) }, h('div', { class: 'arte' }, selo(e), botao(`a:${e}${t ? t.arquivo : ''}`, n, op)), h('h3', {}, nomes.get(e)), h('p', {}, t ? `Seu áudio: ${t.n}.` : JEITO[e]), h('button', { type: 'button', class: 'texto', onclick: () => abrirTema(e) }, t ? 'Trocar o áudio' : 'Usar meu áudio'), h('button', { type: 'button', class: 'texto', onclick: salvarWav(n, op) }, 'Baixar'));
    })); ctx.pintarBotoes();
  }

  const ir = (id, n) => h('button', { type: 'button', class: 'texto', onclick: () => raiz.querySelector('#' + id).scrollIntoView() }, n);
  raiz.append(cabeca('Músicas', 'No PC, uma IA compõe as trilhas no seu computador e pode aprender com as suas músicas, em Treinar IA.', h('nav', { class: 'saltos', 'aria-label': 'Partes desta página' }, ir('amostras', 'Ouvir'), ir('compor', 'Criar'), ir('temas', 'Temas'), ir('refs', 'Referências'))), h('div', { class: 'pagina' },
    h('section', { id: 'amostras' }, conforme('h2', (a) => (a ? 'Ouça as mutações' : 'Ouça os elementos')), conforme('p', (a) => `${a ? 'A mutação com tema toca o seu áudio. As outras' : 'O elemento com tema toca o seu áudio. Os outros'} tocam uma amostra curta, na versão simples.`), discos),
    h('section', { id: 'compor' }, h('h2', {}, 'Criar uma música'), arqBase, h('div', { class: 'duas', style: '--x:1' }, h('div', { class: 'bancada' }, criador), h('div', { class: 'parede' }, lista))),
    secaoTemas({ motor, andamento, escolha }),
    h('section', { id: 'refs' }, h('h2', {}, 'Suas músicas como referência'), h('p', {}, 'Escolha arquivos de música que você já tem. O Studio mede ritmo, tom e força aqui no aparelho e usa só esses números: não copia a melodia e não envia nada. Separe em pastas como “Sangue” e “Combate” para ele saber onde usar.'), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => pasta.click() }, 'Escolher pasta'), h('button', { type: 'button', onclick: () => arq.click() }, 'Escolher músicas'), arq, pasta), est, refs)));
  aoTrocarSistema((v) => { contexto = contextoDo(v); estilo = undefined; el = elementoEm(el, v); pintarCriador(); pintarDiscos(); if (!E.feitas.length) pintarLista(); pintarRefs(); }); aoMudarTreinos(pintarCriador); aoMudarTemas(() => { pintarCriador(); pintarDiscos(); }); pintarCriador(); pintarDiscos(); pintarLista(); pintarRefs(); recarregar();
}
