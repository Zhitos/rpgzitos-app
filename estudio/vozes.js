// Voz dos personagens e narração. No PC, a IA inventa uma voz pela descrição e repete sempre a mesma; na prévia, sem IA,
// o próprio aparelho lê o texto. A voz sai da idade e do jeito de cada um: não há como imitar uma pessoa de verdade.
import { h, avisar, baixar, limpo } from './tela.js';
import { sorte, hash } from './sorte.js';
import { idade } from './producao.js';
import { NARRADOR_A } from './assim.js';

const TIMBRE = { f: [['voz clara e leve', 'voz fina e doce'], ['voz média e firme', 'voz macia e baixa', 'voz clara, um pouco rouca'], ['voz grave e áspera', 'voz fraca e trêmula']], m: [['voz jovem e clara', 'voz leve e apressada'], ['voz grave e firme', 'voz média e rouca', 'voz baixa e aveludada'], ['voz grave, rouca e cansada', 'voz fraca e arranhada']] };
const MODO = [[/fala baixo|porta/, 'fala baixo, quase sussurrando, com medo'], [/antes de a pergunta/, 'fala rápido, com ansiedade'], [/ri nos/, 'fala com um riso nervoso'], [/objeto/, 'fala tensa e entrecortada'], [/corrige/, 'fala seca e precisa'], [/velhos conhecidos/, 'fala calorosa e próxima'], [/nome do lugar/, 'fala hesitante, com pausas'], [/mesma história/, 'fala devagar, como quem se perde'], [/nunca se senta/, 'fala inquieta, sem parar'], [/café/, 'fala calma demais, educada e fria']];
export const descreverVoz = (p) => { const i = idade(p, p.arte >>> 0), g = p.g === 'f' ? 'f' : 'm', r = sorte('voz' + p.arte + p.n), quem = i < 14 ? (g === 'f' ? 'Menina' : 'Menino') : g === 'f' ? 'Mulher' : 'Homem'; return `${quem} de ${i} anos, ${i < 14 ? 'voz de criança' : r.um(TIMBRE[g][i < 27 ? 0 : i < 58 ? 1 : 2])}, ${(MODO.find(([rx]) => rx.test(p.jeito)) || [, 'fala natural'])[1]}`; };
export const NARRADOR = { ...NARRADOR_A, realidade: 'Mulher de 40 anos, voz firme e cansada, narra como quem lê um relatório policial', sangue: 'Homem de 50 anos, voz grave e rouca, narra devagar, com tensão', morte: 'Homem de 65 anos, voz muito grave e cansada, narra bem devagar', conhecimento: 'Mulher de 45 anos, voz baixa e misteriosa, narra devagar, com pausas', energia: 'Mulher de 30 anos, voz firme e inquieta, narra com urgência contida', medo: 'Homem de 40 anos, voz baixa, quase um sussurro, narra com longas pausas', transmissao: 'Mulher de 35 anos, voz calma e sem emoção, narra em ritmo constante, como um aviso gravado', intencao: 'Homem de 45 anos, voz grave e sedutora, narra com firmeza, como quem oferece um acordo', assombracao: 'Mulher de 60 anos, voz baixa e distante, narra devagar, como quem conta um sonho', contemplacao: 'Homem de 35 anos, voz suave e emocionada, narra devagar, com a respiração presa' };
const AMOSTRA = ['Eu avisei que isso ia acontecer de novo. Ninguém me ouviu, e agora é tarde para voltar atrás.', 'Aconteceu numa noite igual a esta. O sino tocou três vezes, e depois ninguém disse mais nada.', 'Pode perguntar o que quiser. Eu conto o que vi, mas não me peça para entrar lá outra vez.'];

const sem = (t) => String(t || '').trim().replace(/[.\s]+$/, ''), pri = (n) => n.split(' ')[0];
// três falas prontas: chegada, o que sabe e quando apertam. O Mestre muda à vontade
export function falasDe(M, p) {
  const r = sorte('fala' + p.arte + M.id), q = (x) => M.pessoas.find((y) => y.papel === x) || p, V = pri(q('vit').n), C = pri(q('cul').n), eL = sem(M.lugar.em), o = p.g === 'f' ? 'a' : 'o', hora = r.um(['três da manhã', 'meia-noite', 'duas e quarenta']);
  const F = {
    vit: [[`Vocês me encontraram. Então ainda dá tempo. Não digam o meu nome em voz alta, não aqui.`, `Não cheguem perto. Eu não sei mais o que é meu e o que é daquilo.`], [`Começou às ${hora}. Alguém me chamou com a voz da minha mãe, e a minha mãe está morta há anos.`, `${C} me disse que era só assinar. Eu assinei. Todo mundo assina.`], [`Se eu contar tudo, ele vai saber que fui eu.`, `Eu deixei tudo escrito. Procurem onde ninguém procuraria.`]],
    cul: [[`Que bom que vieram. Eu estava começando a achar que teria de fazer isto sem plateia.`, `Vocês acham que chegaram aqui por mérito próprio? Eu deixei a porta aberta.`], [`Eu não matei ninguém. Eu escolhi quem ia, para que os outros pudessem ficar.`, `${V} entendeu no fim. Vocês também vão entender.`], [`Parem isso agora e o que está lá embaixo sobe. É isso que vocês querem?`, `Eu tentei parar uma vez. Perguntem quanto custou.`]],
    tes: [[`Eu já falei com a polícia. Falei o que dava para falar.`, `Fechem a porta. Por favor, fechem a porta primeiro.`], [`Eu vi ${V} entrar ${eL}. Eram ${hora}. Só que ${V} já estava lá dentro.`, `Tinha uma luz acesa onde nem fio tem mais. E alguém conversando sozinho.`], [`Está bem. Eu menti. Mas vocês mentiriam também, se tivessem ouvido aquela voz.`, `Não me façam dizer o nome. Quando a gente diz, ele responde.`]],
    sus: [[`Eu sei o que estão pensando. Todo mundo aqui já pensou.`, `Se vieram me acusar, entrem na fila.`], [`Eu tinha motivo, sim. Mas naquela noite eu estava tentando tirar ${V} de lá.`, `Perguntem a ${C} por que a chave estava no bolso errado.`], [`Já perdi tudo o que tinha para perder. Falem logo o que querem.`, `Eu tentei impedir. Olhem as minhas mãos e me digam se parece que eu menti.`]],
    ali: [[`Até que enfim. Eu sou ${pri(p.n)}. Guardem as perguntas para o carro.`, `Me mandaram ajudar. Não me perguntem quem mandou.`], [`Andei ${eL} ontem. Contei as portas na ida e na volta. Não bateu.`, `${V} não é a primeira pessoa, e quem me mandou sabe disso.`], [`Se der errado, eu não vou ficar. Melhor vocês saberem agora.`, `Isso ficou pessoal faz tempo. Não me peçam calma.`]],
  }[p.papel] || [[`Eu não devia estar falando com vocês.`], [`Aconteceu alguma coisa ${eL}, e ninguém quer contar.`], [`É tudo o que eu sei. Juro.`]];
  return F.map((l) => ({ x: M.sis === 'd2t' ? r.um(l).replace('com a polícia', 'com a guarda').replace('para o carro', 'para a estrada').replace('onde nem fio tem mais', 'onde nem vela tem mais') : M.sis === 'assim' ? r.um(l).replace('com a polícia', 'com o conselho').replace('para o carro', 'para a estrada').replace('onde nem fio tem mais', 'onde a energia acabou faz décadas').replace('que era só assinar. Eu assinei. Todo mundo assina.', 'que era só entrar na mata. Eu entrei. Todo mundo entra.') : r.um(l) }));
}
export const narrador = (M) => (M.narrador ||= { d: NARRADOR[M.elemento] || NARRADOR.conhecimento });
// o áudio só vale enquanto o texto e a voz forem os mesmos
export const marca = (v, x) => hash(`${v.d}|${v.s || 0}|${x}`).toString(36);
export const temFala = (v, f) => !!(f?.a && f.m === marca(v, f.x));

// o que falta gravar na missão: narração das cenas e falas de cada pessoa
export function vozesFaltando(M, refazer = false) {
  const l = [], n = narrador(M);
  for (const c of M.cenas) { const f = (c.narra ||= {}); f.x = c.leitura; if (refazer || !temFala(n, f)) l.push({ v: n, f, id: 'narrador', nome: `narração de ${c.n}` }); }
  for (const p of M.pessoas) { p.voz ||= { d: descreverVoz(p) }; p.falas ||= falasDe(M, p); for (const f of p.falas) if (f.x.trim() && (refazer || !temFala(p.voz, f))) l.push({ v: p.voz, f, id: p.id, nome: `voz de ${p.n}` }); }
  return l;
}
// grava uma lista de falas. ctx: { guardarMusica, apagarMusica, lerSom, gravar }
export async function gravarFalas(l, ctx, motor, passo, parou, feita = () => {}) {
  if (!l.length) return true;
  const vozes = {}, chaves = new Map();
  for (const { v, id } of l) if (!vozes[id]) { v.t ||= AMOSTRA[hash(v.d) % AMOSTRA.length]; vozes[id] = { instrucao: `${v.d}. Sotaque brasileiro.`, texto: v.t, semente: hash(v.d + (v.s || 0)) % 2147483647, amostra: v.a && v.md === v.d + (v.s || 0) ? await ctx.lerSom(v.a).catch(() => null) : null }; }
  l.forEach((q, i) => chaves.set('f' + i, q));
  const guarda = async (o, b) => { const velha = o.a; o.a = await ctx.guardarMusica(b); if (velha) ctx.apagarMusica(velha); };
  return motor.falar({ vozes, falas: l.map((q, i) => ({ chave: 'f' + i, voz: q.id, texto: q.f.x })) }, passo, parou, async (chave, b) => {
    if (chave.startsWith('voz:')) { const { v } = l.find((q) => q.id === chave.slice(4)); await guarda(v, b); v.md = v.d + (v.s || 0); } else { const q = chaves.get(chave); await guarda(q.f, b); q.f.m = marca(q.v, q.f.x); feita(q); }
    ctx.gravar();
  });
}

// ------------------------------------------------------------ ouvir
let falando = null;
export const calar = () => { if (!falando) return; const f = falando; falando = null; f.fim(); };
// ctx.tocarFala(id, aoFim) toca o áudio guardado e devolve como parar; sem áudio, o aparelho lê
export async function ouvir(v, f, ctx, b) {
  const era = falando?.b === b; calar(); if (era) return;
  const t = b.textContent, eu = { b, fim: () => {} }; falando = eu; b.textContent = 'Parar'; let para = () => {}; eu.fim = () => { para(); b.textContent = t; };
  const acabou = () => { if (falando === eu) calar(); };
  if (temFala(v, f)) { try { const p = await ctx.tocarFala(f.a, acabou); if (falando !== eu) p(); else para = p; return; } catch { /* o áudio sumiu: o aparelho lê */ } }
  const S = globalThis.speechSynthesis; if (!S) { acabou(); return avisar('Este aparelho não sabe ler em voz alta. No PC, a IA grava a fala.'); }
  const u = new SpeechSynthesisUtterance(f.x), vs = S.getVoices().filter((x) => /^pt/i.test(x.lang)); u.lang = 'pt-BR'; if (vs.length) u.voice = vs.find((x) => /br/i.test(x.lang)) || vs[0]; u.pitch = /^(Homem)/.test(v.d) ? 0.7 : /^Men/.test(v.d) ? 1.5 : 1.05; u.rate = /devagar|cansad|pausas/.test(v.d) ? 0.85 : 1; u.onend = acabou; u.onerror = (e) => { acabou(); if (!/interrupted|canceled/.test(e.error)) avisar('Este aparelho não tem uma voz para ler. No PC, a IA grava a fala.'); }; para = () => S.cancel(); S.cancel(); S.speak(u);
}
export const botaoOuvir = (v, f, ctx, texto = 'Ouvir') => h('button', { type: 'button', class: 'ouvir', onclick: (e) => ouvir(v, f(), ctx, e.currentTarget) }, texto);

// ------------------------------------------------------------ janela: a voz e as falas de alguém (ou do narrador)
export function abrirVoz(M, p, ctx, motor) {
  const dlg = document.getElementById('vozD'), v = p ? (p.voz ||= { d: descreverVoz(p) }) : narrador(M), falas = p ? (p.falas ||= falasDe(M, p)) : M.cenas.map((c) => Object.assign((c.narra ||= {}), { x: c.leitura })), nome = p ? p.n : 'Narrador';
  const lista = h('div', { class: 'falas' }), st = h('p', { role: 'status', class: 'dica' }), bar = h('progress', { max: 1, value: 0, hidden: true, 'aria-label': 'Andamento da gravação' }), d = h('textarea', { id: 'vzD', rows: 3, maxlength: 300, oninput: () => { v.d = d.value.trim() || v.d; pintar(true); ctx.gravar(); } }); d.value = v.d; let ocupado = false, parar = false;
  const pendentes = () => falas.filter((f) => f.x.trim() && !temFala(v, f));
  const pintar = (so) => {
    if (!so) lista.replaceChildren(...falas.map((f, i) => { const t = h('textarea', { rows: 3, maxlength: p ? 500 : 1500, 'aria-label': p ? `Fala ${i + 1}` : M.cenas[i].n, readonly: !p, oninput: () => { f.x = t.value; pintar(true); ctx.gravar(); } }); t.value = f.x; return h('div', {}, !p && h('b', {}, M.cenas[i].n), t, h('div', { class: 'linha' }, botaoOuvir(v, () => f, ctx), temFala(v, f) && h('button', { type: 'button', onclick: async () => baixar(`${limpo(nome)} ${i + 1}.wav`, await ctx.lerSom(f.a)) }, 'Baixar'), p && falas.length > 1 && h('button', { type: 'button', class: 'texto', onclick: () => { if (f.a) ctx.apagarMusica(f.a); falas.splice(i, 1); pintar(); ctx.gravar(); } }, 'Tirar'))); }));
    const n = pendentes().length; bg.disabled = ocupado || !n; bg.textContent = n ? `Gravar ${n} ${n === 1 ? 'fala' : 'falas'} com IA` : 'Tudo gravado'; bo.disabled = ocupado; bp.hidden = !ocupado; if (!ocupado) st.textContent = motor.demo && n ? 'Nesta prévia, quem lê é a voz do seu aparelho. No PC, a IA grava com a voz descrita acima.' : '';
  };
  const vai = async () => { ocupado = true; parar = false; pintar(true); bar.hidden = false; try { await gravarFalas(pendentes().map((f) => ({ v, f, id: 'v', nome })), ctx, motor, (t, x) => { st.textContent = t; bar.value = x; }, () => parar, () => dlg.open && pintar()); } catch (e) { avisar(e?.message || 'Não deu para gravar. Tente de novo.'); } ocupado = false; bar.hidden = true; if (dlg.open) pintar(); };
  const bg = h('button', { type: 'button', class: 'primary', onclick: () => (motor.demo ? avisar('A gravação com IA funciona no aplicativo de PC.') : vai()) }), bp = h('button', { type: 'button', onclick: () => (parar = true) }, 'Parar'), bo = h('button', { type: 'button', onclick: () => { v.s = (v.s || 0) + 1; ctx.gravar(); pintar(); motor.demo ? avisar('No PC, isto cria outra voz com a mesma descrição.') : vai(); } }, 'Outra voz');
  dlg.onclose = () => { parar = true; calar(); };
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'vzTit' }, p ? `Voz de ${nome}` : 'Narrador da missão'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')), h('div', { class: 'doccorpo' }, h('div', { class: 'ambla' }, h('div', { class: 'campo' }, h('label', { for: 'vzD' }, 'Como é a voz'), d, h('p', { class: 'dica' }, 'Diga idade, timbre e jeito de falar. A voz é inventada pela IA: ela não copia a de ninguém.')), h('div', { class: 'linha' }, bg, bo, bp), st, bar), h('div', {}, lista, p && h('button', { type: 'button', onclick: () => { falas.push({ x: '' }); pintar(); lista.lastElementChild.querySelector('textarea').focus(); } }, 'Adicionar fala'))));
  pintar(); dlg.showModal();
}
