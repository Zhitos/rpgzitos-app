// A missão no formato "Exportar campanha" do RPGzitos (renderer/rpg/backup.js): na mesa, Importar campanha cria cenas com
// mapa, tokens dos personagens (escondidos), diário do Mestre, artes para mostrar e pistas.
import { COLS, ROWS } from './mapa.js';
import { docTexto } from './documentos.js';
import { norm } from './sorte.js';
import { paraHomebrew } from './ameacas.js';
import { rotuloItem } from './itens.js';
import { abrir, paraMesa, livre } from './ambiente.js';
import { textoTeste, aptidaoDe, conflitoDe, linhasFichaA } from './assim.js';

// img: { chave: { type, data } } com as chaves mapa:c1, cena:c1, rosto:p1, pista:k1 (as que faltarem ficam sem imagem)
// ocupa(c): casas de parede e de objeto do desenho do mapa
// o jogador lê o documento; o que a pista prova fica nas notas do Mestre
// o jogador lê este texto: com a imagem do documento, o trecho cifrado fica só nela; sem imagem, vai com as marcas que o RPGzitos desenha
const lido = (k, img) => (k.doc ? docTexto(k.doc, img ? '(trecho em símbolos, veja a imagem)' : '$&') : k.x);
export function campanha(m, img = {}, ocupa = () => null) {
  const tem = (k) => (img[k] ? k : '');
  const corta = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  // a cena abre no mapa com grade ou na arte de fundo, sem grade
  const mapa = (c) => (c.tela === 'arte' && tem('fundo:' + c.id) ? { cols: 32, rows: 18, img: 'fundo:' + c.id, nogrid: true } : { cols: COLS, rows: ROWS, img: tem('mapa:' + c.id) });
  const sc = (i) => (i ? m.cenas[i].id : 'main');
  const ambs = m.cenas.map((c) => abrir(c, m.sis, ocupa(c)));
  // vista de frente não tem planta: ela abre limpa
  const clima = (c, i) => (c.tela === 'arte' && tem('fundo:' + c.id) ? {} : paraMesa(ambs[i]));
  const tokens = [];
  m.cenas.forEach((c, i) => {
    const a = ambs[i], vagas = [];
    for (let y = 5; y < ROWS - 3; y += 2) for (let x = 7; x < COLS - 6; x += 2) if (livre(a, x, y)) vagas.push([x, y]);
    let fila = 0;
    const lugar = () => { const [x, y] = c.tela === 'arte' ? [3 + ((fila * 3) % 27), 15 - 2 * Math.floor(fila++ / 9)] : vagas.splice(Math.floor(vagas.length / 2), 1)[0] || [15, 10]; return { x, y, sz: 1, hid: true, sc: sc(i) }; };
    for (const id of c.pessoas) { const p = m.pessoas.find((q) => q.id === id); tokens.push({ ...lugar(), side: 'n', img: tem('token:' + id) || tem('rosto:' + id), npc: { n: p.n, src: p.rotulo, pv: 10, pvMax: 10, ...(m.sis === 'assim' ? {} : { df: m.sis === 'op' ? 10 : 8, ds: m.sis === 'op' ? 9 : 6 }) } }); }
    // a ficha das ameaças de Ordem Paranormal não cabe no token do arquivo de campanha: elas entram pela aba Mestre
    // no Assimilação o token leva só a Saúde: o resto da ameaça vai pronto na aba Conflitos
    if (m.sis === 'assim') for (const id of c.ameacas) { const a = m.ameacas.find((q) => q.id === id); if (a) for (let k = 0; k < c.qtd; k++) tokens.push({ ...lugar(), side: 'e', ...(tem('token:' + id) ? { img: 'token:' + id } : {}), npc: { n: c.qtd > 1 ? `${a.n} ${k + 1}` : a.n, src: a.n, pv: a.pv, pvMax: a.pv } }); }
    // missão antiga de D2 Trinities: o Studio não cria mais, e a ficha sai do que a própria missão guardou
    if (m.sis === 'd2t') for (const id of c.ameacas) { const a = m.ameacas.find((q) => q.id === id), n = parseInt; if (a) for (let k = 0; k < c.qtd; k++) tokens.push({ ...lugar(), side: 'e', ...(tem('token:' + id) ? { img: 'token:' + id } : {}), npc: { n: c.qtd > 1 ? `${a.n} ${k + 1}` : a.n, src: a.n, at: {}, pv: +a.pv || 10, pvMax: +a.pv || 10, pm: 0, pmMax: 0, df: +a.def || 8, ds: n(a.desl) || 6, rd: 0, atk: [], ab: [...a.atk, ...a.hab] } }); }
  });
  const nome = (id) => m.pessoas.find((p) => p.id === id)?.n || m.ameacas.find((a) => a.id === id)?.n || '';
  const diary = [
    { id: 'd0', t: 'sessao', n: 1, title: corta(`${m.titulo} (só o Mestre)`, 80), rev: false, text: corta([m.resumo, `Gancho: ${m.gancho}`, `Prazo: ${m.prazo}`, `Verdade: ${m.verdade}`, `Reviravolta: ${m.virada}`, ...(m.regra ? [`No confronto: ${m.regra}`, `Se vencerem: ${m.fim}`, `Se falharem: ${m.ruim}`] : []), '', ...m.cenas.map((c, i) => `CENA ${i + 1}: ${c.n}\n${c.mestre}${(c.banco || []).map((b) => `\nDas suas ideias: ${b.n ? b.n + ': ' : ''}${corta(b.x, 300)}`).join('')}\nTestes: ${c.testes.map((t) => textoTeste(t, m.sis)).join(', ')}\nPresentes: ${[...c.pessoas.map(nome), ...c.ameacas.map((a) => `${c.qtd}x ${nome(a)}`)].join(', ') || 'ninguém'}\n`), ...m.pessoas.map((p) => `${p.n} (${p.rotulo.toLowerCase()}, ${p.oficio}): ${p.jeito}. Segredo: ${p.segredo}${p.nota ? ` Das suas ideias: ${corta(p.nota, 300)}` : ''}`), '', ...m.pistas.filter((k) => k.doc).map((k) => `Pista ${k.n}: ${k.x}`), '', m.sis === 'op' ? `Ameaças para colocar pela aba Mestre: ${m.ameacas.map((a) => a.n + (a.ficha ? ' (sua, a ficha já veio junto)' : '')).join(', ')}.` : m.sis === 'assim' ? `As ameaças estão prontas na aba Conflitos: ${m.ameacas.map((a) => `${a.n}${a.ficha ? ` (${linhasFichaA(a.ficha).map((l) => l.join(' ')).join('; ')})` : ''}`).join('; ')}.` : ''].join('\n'), 6000) },
    ...m.cenas.map((c, i) => ({ id: 'h' + c.id, t: 'handout', title: corta(`Cena ${i + 1}: ${c.n}`, 80), text: c.leitura, img: tem('cena:' + c.id), rev: false })),
    ...(m.itens || []).map((i) => ({ id: i.id, t: 'handout', title: corta('Item: ' + i.n, 80), text: [rotuloItem(i), i.x].filter(Boolean).join('. '), img: tem('item:' + i.id), rev: false })),
    ...m.pistas.map((k) => (m.sis !== 'd2t'
      ? { id: k.id, t: 'pista', title: corta(k.n, 80), text: lido(k, tem('pista:' + k.id)), img: tem('pista:' + k.id), rev: false, cl: { st: 'hid', sk: m.sis === 'assim' ? aptidaoDe(m.cenas.find((c) => c.id === k.cena)?.testes[0].n || '') : 'investigacao', df: m.cenas[0].testes[0].dt, ...(k.mais ? { layer: { text: k.mais.x, sk: m.sis === 'assim' ? aptidaoDe(k.mais.n) : norm(k.mais.n), df: k.mais.dt } } : {}) } }
      : { id: k.id, t: 'handout', title: corta('Pista: ' + k.n, 80), text: lido(k, tem('pista:' + k.id)), img: tem('pista:' + k.id), rev: false })),
  ];
  return {
    app: 'rpgzitos', type: 'campaign', v: 1, exported: new Date().toISOString(), sys: m.sis, campaign: { name: corta(m.titulo, 60), desc: corta(m.resumo, 400) },
    state: { map: mapa(m.cenas[0]), ...clima(m.cenas[0], 0), sceneName: corta(m.cenas[0].n, 60), sc: 'main' }, scenes: m.cenas.slice(1).map((c, i) => ({ id: c.id, name: corta(c.n, 60), ord: i, map: mapa(c), ...clima(c, i + 1) })), chars: [], tokens, diary, images: img,
    ...(m.sis === 'assim' ? { assim: { cs: m.ameacas.filter((a) => a.ficha).map((a) => conflitoDe(m, a)) } } : {}),
    // ameaça criada no Studio: a ficha e a arte entram junto na campanha, na aba Mestre
    ...(m.sis === 'op' && m.ameacas.some((a) => a.ficha) ? { hb: m.ameacas.filter((a) => a.ficha).map((a) => ({ t: 'ameaca', st: 'ok', d: { ...paraHomebrew([a.ficha]).ameacas[0], ...(tem('token:' + a.id) ? { imf: 'token:' + a.id } : {}) } })) } : {}),
  };
}
