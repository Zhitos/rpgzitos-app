// Marcas de texto: [sigilo]...[/sigilo] e [estrangeiro]...[/estrangeiro] escrevem com os alfabetos do Outro Lado, e
// [sangue]...[/sangue] (ou outro elemento) dá ao trecho a formatação do elemento. O texto guardado é o comum, com as
// marcas em volta: dá para editar depois, e quem tem uma versão antiga do app lê o texto entre colchetes.
import { TEMAS } from './op/temas.js';

// ok: o que cada alfabeto tem (o resto aparece como caractere comum)
export const ALFABETOS = {
  sigilo: { n: 'Sigilos de Conhecimento', ab: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.,?!:;', falta: 'Não tem números.' },
  estrangeiro: { n: 'Sinais do Estrangeiro', ab: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890', falta: 'Não tem pontuação.' },
};
export const MARCAS = [...Object.keys(ALFABETOS), ...Object.keys(TEMAS)];
const FONTE = `\\[(/?)(${MARCAS.join('|')})\\]`;
const RE = new RegExp(FONTE, 'gi'), TEM = new RegExp(FONTE, 'i'); // TEM sem "g": test() com "g" guarda posição e estragaria a próxima leitura

export const temMarcas = (s) => TEM.test(String(s || ''));
export const semMarcas = (s) => String(s || '').replace(RE, '');

// texto -> pedaços [{ s, m: ['sigilo', ...] }], na ordem; marca sem fechamento vale até o fim
export function pedacos(texto) {
  const s = String(texto || '');
  const out = [], abertas = [];
  let i = 0;
  const junta = (t) => { if (t) out.push({ s: t, m: [...abertas] }); };
  for (const x of s.matchAll(RE)) {
    junta(s.slice(i, x.index));
    i = x.index + x[0].length;
    const m = x[2].toLowerCase();
    if (!x[1]) { if (!abertas.includes(m)) abertas.push(m); } else { const k = abertas.lastIndexOf(m); if (k >= 0) abertas.splice(k, 1); }
  }
  junta(s.slice(i));
  return out;
}
// quebra em linhas sem perder a marca que começou numa linha e termina em outra
export function linhas(texto) {
  const out = [[]];
  for (const p of pedacos(texto)) p.s.split('\n').forEach((t, i) => { if (i) out.push([]); if (t) out.at(-1).push({ s: t, m: p.m }); });
  return out;
}
// corta em n letras visíveis, sem deixar marca pela metade
export function cortar(texto, n) {
  const out = [];
  let falta = n;
  for (const p of pedacos(texto)) {
    if (p.s.length > falta) { out.push({ s: p.s.slice(0, falta), m: p.m }, { s: '…', m: [] }); break; }
    out.push(p);
    falta -= p.s.length;
  }
  return out;
}
// põe (ou tira) a marca no trecho a..b; devolve o texto novo e a seleção nova
export function marcar(texto, a, b, m) {
  const ini = `[${m}]`, fim = `[/${m}]`;
  if (texto.slice(a - ini.length, a) === ini && texto.slice(b, b + fim.length) === fim) {
    return { s: texto.slice(0, a - ini.length) + texto.slice(a, b) + texto.slice(b + fim.length), a: a - ini.length, b: b - ini.length };
  }
  return { s: texto.slice(0, a) + ini + texto.slice(a, b) + fim + texto.slice(b), a: a + ini.length, b: b + ini.length };
}

export function installMarcas(T) {
  const { h, api, btn } = T;
  // gotas da Contemplação: cada palavra pinga em lugares fixos (calculados da própria palavra)
  const gotas = (s) => s.split(/(\s+)/).map((w) => {
    if (!w.trim()) return w;
    const k = [...w].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    return h('span', 'mk-w', w, Array.from({ length: Math.min(4, 1 + (w.length >> 2)) }, (_, i) => h('i', { class: 'mk-gota', style: { left: 8 + ((k >> (i * 5)) % 84) + '%', animationDelay: -((k >> (i * 3)) % 50) / 10 + 's' } })));
  });
  const no = ({ s, m }) => {
    if (!m.length) return s;
    const alfa = m.some((x) => ALFABETOS[x]);
    // quem mestra vê o que está escrito ao passar o mouse; os jogadores têm de decifrar
    return h('span', { class: ['mk', ...m.map((x) => 'mk-' + x)].join(' '), title: alfa && T.isGm() ? s : null }, m.includes('contemplacao') ? gotas(s) : s);
  };
  T.rico = (texto) => (Array.isArray(texto) ? texto : pedacos(texto)).map(no);
  T.ricoCurto = (texto, n) => cortar(texto, n).map(no);

  T.tabelaAlfabetos = () => T.modal('Alfabetos do Outro Lado', h('div', 'rt-wiz mk-tab', Object.entries(ALFABETOS).map(([id, a]) => h('section', null,
    h('h4', null, a.n), h('div', 'mk-tab-g', [...a.ab].map((c) => h('span', null, h('i', 'mk mk-' + id, c), h('small', null, c)))),
    h('p', 'muted', `${a.falta} O que falta aparece como caractere comum. Letra com acento usa o sigilo da letra sem acento.`)))), { wide: true });

  // caixa de texto com os botões de sigilo e de elemento, e uma prévia do resultado
  T.comMarcas = (ta) => {
    const previa = h('div', { class: 'mk-previa', hidden: true });
    const pinta = () => { previa.hidden = !temMarcas(ta.value); if (!previa.hidden) previa.replaceChildren(h('small', null, 'Como aparece'), T.prose(ta.value)); };
    const aplica = (m) => {
      const r = marcar(ta.value, ta.selectionStart, ta.selectionEnd, m);
      if (ta.maxLength > 0 && r.s.length > ta.maxLength) return api.toast('Não cabe: o texto já está no limite de tamanho');
      ta.value = r.s;
      ta.focus();
      ta.setSelectionRange(r.a, r.b);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    };
    ta.addEventListener('input', pinta);
    const b = (m, rot, dica) => {
      const x = h('button', { type: 'button', class: 'rt-chip mk-b', title: dica, onclick: () => aplica(m) }, ALFABETOS[m] ? h('i', 'mk mk-' + m, 'A') : null, rot);
      x.addEventListener('pointerdown', (e) => e.preventDefault()); // o texto continua selecionado
      return x;
    };
    const sel = h('select', { class: 'rt-sel mk-sel', title: 'Formata o trecho selecionado no estilo de um elemento', onchange: (e) => { const m = e.target.value; e.target.value = ''; if (m) aplica(m); } },
      h('option', { value: '' }, 'Estilo de elemento…'), Object.entries(TEMAS).map(([id, t]) => h('option', { value: id }, t.n)));
    pinta();
    // a caixa de texto vem primeiro no HTML (o rótulo em volta foca o primeiro campo); o CSS sobe a barra
    return h('div', 'mk-caixa', ta, h('div', 'mk-barra',
      b('sigilo', 'Sigilos', 'Escreve o trecho selecionado em Sigilos de Conhecimento. Sem seleção, comece a digitar entre as marcas.'),
      b('estrangeiro', 'Estrangeiro', 'Escreve o trecho selecionado em Sinais do Estrangeiro. Sem seleção, comece a digitar entre as marcas.'),
      sel, T.isGm() && btn('rt-chip', 'book', 'Tabela', () => T.tabelaAlfabetos(), 'Ver qual sigilo é cada letra')), previa);
  };
}
