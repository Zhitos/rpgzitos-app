// Ordem 2: o Compêndio da Ordem (versão do playtest gamma), sem tela. Quais sinais cada elemento deixa em cada
// ferramenta, com palavras nossas. Um sinal pode servir a mais de um elemento; Medo pode imitar qualquer um.
export const ELS = [
  { id: 'sangue', n: 'Sangue', c: '#c4302b' },
  { id: 'morte', n: 'Morte', c: '#9a9a94' },
  { id: 'conhecimento', n: 'Conhecimento', c: '#d3a32f' },
  { id: 'energia', n: 'Energia', c: '#9a5fd0' },
  { id: 'medo', n: 'Medo', c: '#f1f1f1' },
];
export const EL_BY = Object.fromEntries(ELS.map((e) => [e.id, e]));
const s = (id, x, ...el) => ({ id, x, el });
// none: elementos em que a ferramenta não reage (o sinal "sem reação" também conta)
export const TOOLS = [
  { id: 'temp', n: 'Temperatura', ic: 'activity', x: 'Mede se o lugar está quente ou frio demais.', none: ['conhecimento'], nn: 'Sem reação (ambiente)', note: { energia: 'Pode mudar: meça de novo e veja se o resultado é outro.' }, sg: [
    s('quente', 'Quente', 'sangue', 'energia'), s('frio', 'Frio', 'morte', 'energia')] },
  { id: 'po', n: 'Pó revelador', ic: 'sparkles', x: 'Espalhe sobre o resíduo e veja a forma e a cor.', none: ['energia'], sg: [
    s('ondas', 'Forma ondas', 'sangue', 'morte'), s('irregular', 'Contornos irregulares', 'sangue'), s('umido', 'Fica levemente úmido', 'sangue'), s('vermelho', 'Fica avermelhado', 'sangue'),
    s('espiral', 'Forma espirais', 'morte'), s('escuro', 'Fica escuro ou acinzentado', 'morte'),
    s('geometrico', 'Forma linhas e figuras geométricas', 'conhecimento'), s('escrita', 'Revela escritas escondidas', 'conhecimento'), s('sigilo', 'Revela sigilos e símbolos ocultos', 'conhecimento')] },
  { id: 'uv', n: 'Luz UV', ic: 'flame', x: 'Dispare um clarão sobre a evidência.', none: ['sangue'], sg: [
    s('repele', 'O resíduo parece fugir da luz', 'morte'), s('tempo', 'O tempo em volta acelera ou desacelera', 'morte'),
    s('reage', 'A evidência reage: brilha, fica transparente…', 'conhecimento'), s('invisivel', 'Aparece algo que não se via', 'conhecimento'),
    s('luz', 'A própria luz se comporta mal: muda de cor, vibra ou continua no ar', 'energia')] },
  { id: 'ir', n: 'Leitor infravermelho', ic: 'crosshair', x: 'Mostra calor e movimento.', none: [], sg: [
    s('violento', 'Vultos e movimentos violentos', 'sangue'), s('quente', 'Fluxos quentes', 'sangue', 'energia'),
    s('loop', 'Silhuetas frias repetindo o mesmo movimento', 'morte'), s('parada', 'Silhuetas paradas, como sombras', 'conhecimento'),
    s('frio', 'Fluxos frios ou neutros', 'energia'), s('espectro', 'Frequências de luz muito variadas', 'energia'), s('caos', 'Movimentos caóticos e agressivos', 'energia'), s('incerto', 'Leituras que não batem', 'energia')] },
  { id: 'emf', n: 'Medidor EMF', ic: 'audio-lines', x: 'Compare a onda com os padrões.', none: ['sangue'], sg: [
    s('verde', 'Onda verde: pulsos iguais', 'morte'), s('azul', 'Onda azul: curto, longo e três rápidos', 'morte', 'conhecimento'), s('vermelha', 'Onda vermelha: três pulsos e um duplo', 'energia')] },
  { id: 'radio', n: 'Rádio modificado', ic: 'headphones', x: 'Escute o que não deveria estar no ar.', none: ['sangue'], sg: [
    s('distorcida', 'Transmissão acelerada, lenta ou invertida', 'morte'), s('ecos', 'Ecos de palavras já ditas', 'morte', 'conhecimento'), s('repete', 'Sons e movimentos repetidos', 'morte'),
    s('sussurro', 'Segredos sussurrados', 'conhecimento'), s('alucina', 'Alucinações auditivas', 'conhecimento'),
    s('ruido', 'Ruído excessivo', 'energia'), s('liga', 'Liga e desliga sozinho', 'energia'), s('freq', 'Frequências enlouquecedoras', 'energia')] },
  { id: 'lab', n: 'Laboratório portátil', ic: 'search', x: 'Analisa o resíduo recolhido.', none: ['conhecimento', 'energia'], note: { energia: 'Só um laboratório completo, na base da Ordem, mostraria as anomalias.' }, sg: [
    s('autofagia', 'O resíduo se devora', 'sangue', 'morte'), s('ilogico', 'Consistência molecular ilógica', 'sangue', 'morte'),
    s('move', 'Parece se mexer', 'sangue'), s('vermelho', 'Composição avermelhada', 'sangue'), s('escuro', 'Composição escura', 'morte'), s('velho', 'Parece velho demais', 'morte')] },
  { id: 'cam', n: 'Câmera modificada', ic: 'image', x: 'Fotografe e procure o que não estava lá.', none: ['sangue'], sg: [
    s('cinza', 'Vultos acinzentados', 'morte'), s('semcor', 'Imagem sem cor', 'morte'), s('ruido', 'Ruído excessivo', 'morte', 'energia'),
    s('some', 'Objetos somem da foto', 'conhecimento'), s('surge', 'Objetos, silhuetas ou sombras a mais', 'conhecimento'), s('sigilo', 'Sigilos, letras ou números na imagem', 'conhecimento'), s('aura', 'Aura em volta de pessoas ou objetos', 'conhecimento'), s('sombra', 'Sombras alongadas ou distorcidas', 'conhecimento'),
    s('dano', 'Foto danificada ou distorcida', 'energia'), s('cor', 'Vultos coloridos', 'energia'), s('luz', 'Uma fonte de luz que não existe', 'energia')] },
];
export const TOOL_BY = Object.fromEntries(TOOLS.map((t) => [t.id, t]));
// todos os sinais por chave 'ferramenta:sinal'; 'ferramenta:none' é "sem reação"
export const SIGNS = new Map();
for (const t of TOOLS) {
  for (const x of t.sg) SIGNS.set(`${t.id}:${x.id}`, { key: `${t.id}:${x.id}`, t: t.id, x: x.x, el: x.el });
  SIGNS.set(`${t.id}:none`, { key: `${t.id}:none`, t: t.id, x: t.nn || 'Sem reação', el: t.none });
}
export const signsOf = (el, tool) => [...SIGNS.values()].filter((g) => g.t === tool && (el === 'medo' || g.el.includes(el)));

// compara os sinais anotados com cada elemento: ok = bate, no = não é sinal dele. Medo aceita todos.
export function compare(keys) {
  const list = [...new Set(keys)].map((k) => SIGNS.get(k)).filter(Boolean);
  return ELS.map((e) => ({ el: e.id, ok: list.filter((g) => e.id === 'medo' || g.el.includes(e.id)).map((g) => g.key), no: list.filter((g) => e.id !== 'medo' && !g.el.includes(e.id)).map((g) => g.key) }));
}
// leituras sorteadas para uma manifestação: { ferramenta: [sinais] }. Energia tem as duas temperaturas, uma por medição.
export function rollReads(els, rnd = Math.random) {
  const out = {};
  const base = els.length ? els : ['medo'];
  for (const t of TOOLS) {
    if (t.id === 'temp' && base.includes('energia')) { out.temp = rnd() < 0.5 ? ['quente', 'frio'] : ['frio', 'quente']; continue; }
    const pool = [...new Set(base.flatMap((e) => signsOf(e, t.id).map((g) => g.key.split(':')[1])))];
    const real = pool.filter((x) => x !== 'none');
    if (!real.length || (base.includes('medo') && rnd() < 0.2)) { out[t.id] = ['none']; continue; }
    const n = t.id === 'temp' || t.id === 'emf' || real.length === 1 ? 1 : 2;
    const left = [...real];
    out[t.id] = Array.from({ length: Math.min(n, left.length) }, () => left.splice(Math.floor(rnd() * left.length), 1)[0]);
  }
  return out;
}
export const cleanReads = (r) => Object.fromEntries(TOOLS.map((t) => [t.id, [...new Set(Array.isArray(r?.[t.id]) ? r[t.id] : [])].filter((x) => SIGNS.has(`${t.id}:${x}`)).slice(0, 8)]));
// o que a n-ésima medição (a partir de 0) mostra: a temperatura muda a cada vez; as outras mostram tudo de uma vez
export const readingAt = (reads, tool, n) => { const l = reads?.[tool] || []; return tool === 'temp' && l.length > 1 ? [l[n % l.length]] : l; };
export const NOTE_FIELDS = [
  ['comp', 'Comportamento'], ['tat', 'Táticas de enfrentamento'], ['vul', 'Possíveis vulnerabilidades'],
  ['anot', 'Anotações'], ['pis', 'Pistas encontradas'], ['det', 'Detalhes adicionais'],
];
const str = (v, n) => String(v ?? '').slice(0, n);
export const cleanNote = (d) => ({
  ent: str(d?.ent, 40),
  m: [...new Set(Array.isArray(d?.m) ? d.m : [])].filter((k) => SIGNS.has(k)).slice(0, 80),
  el: [...new Set(Array.isArray(d?.el) ? d.el : [])].filter((x) => EL_BY[x]),
  r: Object.fromEntries(NOTE_FIELDS.map(([k]) => [k, str(d?.r?.[k], 1200)])),
});
export const cleanEnt = (e) => ({ title: str(e?.title, 60), x: str(e?.x, 600), gx: str(e?.gx, 2000), hid: !!e?.hid, rev: !!e?.rev, el: (Array.isArray(e?.el) ? e.el : []).filter((x) => EL_BY[x]).slice(0, 5), read: cleanReads(e?.read) });
