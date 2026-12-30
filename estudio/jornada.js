// A jornada do Assimilação: a região por onde o grupo anda (nos níveis da ficha de região do livro) e o que acontece em cada trecho
// entre uma cena e a seguinte. Os eventos saem da tabela de eventos que já está na mesa (rpg-assim.json); o resto é do Studio.
const BIOMAS = { floresta: 'Floresta', mar: 'Litoral', cemiterio: 'Urbano', caverna: 'Subterrâneo', fachada: 'Urbano', interno: 'Urbano', mangue: 'Manguezal', mata: 'Floresta' };
const ORDEM = ['nat', 'ame', 'ass', 'rec'];
const TIPO = { nat: 'Natureza', ame: 'Ameaça humana', ass: 'Assimilação', rec: 'Recurso' };
const REGIAO = ['tam', 'per', 'hab', 'nat', 'con', 'des'];

export function jornadaDe(D, r, { lug, cenas, iN, el }) {
  const R = D.assim?.regiao, ev = D.assim?.eventos || [];
  if (!R) return null;
  const nivel = { tam: r.int(1, 4), per: Math.min(6, 2 + iN + r.int(0, 1)), hab: r.int(1, 4), nat: r.int(1, 4), con: el === 'humana' ? r.int(0, 1) : Math.min(6, 1 + iN + r.int(0, 2)), des: r.int(1, 5) };
  const regiao = REGIAO.map((id) => { const c = R.c.find((x) => x.id === id); return { id, n: c.n, nivel: nivel[id], texto: c.l[nivel[id]], x: c.x }; });
  const bioma = BIOMAS[lug.id] || BIOMAS[cenas[0]?.arte?.tipo] || r.um(R.biomas);
  const usados = new Set(), trechos = [];
  const ordem = r.varios(ORDEM, 4);
  for (let i = 1; i < cenas.length; i++) {
    const tipo = ordem[(i - 1) % ordem.length], e = r.um(ev.filter((x) => x.t === tipo && !usados.has(x.n)));
    if (e) usados.add(e.n);
    trechos.push({ de: cenas[i - 1].n, para: cenas[i].n, teste: 'Sagacidade com Geografia', dt: Math.min(3, Math.max(1, 4 - nivel.des)), des: regiao.find((x) => x.id === 'des').texto, tipo: TIPO[tipo], evento: e ? { n: e.n, x: e.x, ...(e.r ? { por: r.um(e.r) } : {}) } : null });
  }
  return { bioma, regiao, trechos };
}
export const linhasJornada = (j) => (j ? [`Região: ${j.bioma}. ${j.regiao.map((x) => `${x.n} ${x.texto}`).join(', ')}.`, ...j.trechos.map((t) => `${t.de} → ${t.para}: Sagacidade com Geografia (${t.dt} ${t.dt > 1 ? 'Sucessos' : 'Sucesso'}), deslocamento ${t.des.toLowerCase()}.${t.evento ? ` ${t.tipo}: ${t.evento.n}. ${t.evento.x}${t.evento.por ? ` ${t.evento.por}` : ''}` : ''}`)] : []);
