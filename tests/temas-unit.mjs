// Testes dos temas de elemento e das marcas de texto (sigilos e estilos). Rode com: npm run test:temas
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const { TEMAS, temaId, temaDe } = await import(ROOT + 'renderer/rpg/op/temas.js');
const M = await import(ROOT + 'renderer/rpg/marcas.js');
const B = await import(ROOT + 'renderer/rpg/backup.js');
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FALHOU:', msg); } else console.log('ok  ', msg); };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (${JSON.stringify(a)})`);

// --- temas
ok(Object.keys(TEMAS).length === 9 && temaDe('transmissao') === 'Conhecimento + Energia', 'nove temas, com a origem dos combinados');
eq([temaId('morte'), temaId('constructor'), temaId('x'), temaId(null)], ['morte', '', '', ''], 'só aceita tema que existe');
const css = fs.readFileSync(ROOT + 'renderer/temas.css', 'utf8');
for (const id of Object.keys(TEMAS)) ok(css.includes(`\n[data-el="${id}"] { --el:`) && css.includes(`.mk-${id} {`), `temas.css tem as cores e o estilo de texto de ${id}`);
const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]).filter((u) => !u.includes('/fonts/'));
eq(urls.filter((u) => !fs.existsSync(ROOT + 'renderer/' + u)), [], 'todos os fundos, símbolos e alfabetos existem');
const baixa = fs.readFileSync(ROOT + 'scripts/fetch-fonts.mjs', 'utf8');
ok([...css.matchAll(/fonts\/([a-z0-9-]+)-latin-(\d+)/g)].every(([, n, w]) => baixa.includes(`['${n}', [${w}]]`)), 'as letras dos temas são baixadas no build');

// --- os mesmos elementos na tela Aparência (o app inteiro)
const { TEMAS_APP, TEMAS_TENEBRA } = await import(ROOT + 'renderer/temas-app.js');
eq(Object.keys(TEMAS_APP), Object.keys(TEMAS), 'Aparência tem os nove elementos');
const luz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pagina = fs.readFileSync(ROOT + 'renderer/rpg-tenebra/index.html', 'utf8').match(/<select id="tema".*?<\/select>/)[0];
eq(Object.values(TEMAS_TENEBRA).map((t) => [t.tnb, t.name]), [...pagina.matchAll(/value="(\w+)">([^<]+)/g)].map((m) => [m[1], m[2]]), 'Aparência tem os mesmos temas da página do Tenebra');
for (const [id, t] of Object.entries({ ...TEMAS_APP, ...TEMAS_TENEBRA })) {
  ok(['accent', 'bg', 'panel', 'panel2', 'panel3', 'line', 'text', 'muted', 'faint', 'input', 'code'].every((k) => /^#[0-9a-f]{6}$/.test(t[k])), `${id}: todas as cores do app`);
  ok(contraste(t.text, t.panel2) >= 7 && contraste(t.muted, t.panel2) >= 4.5 && contraste(t.accent, t.panel) >= 4, `${id}: texto legível`);
  ok(css.includes(t.tnb ? `[data-el="${id}"] {` : `body[data-tema-el="${id}"]`), `${id}: letra dos títulos do app`);
}

// --- marcas
const t = '[sangue]Olhe[/sangue] o [sigilo]segredo[/sigilo]';
eq(M.pedacos(t), [{ s: 'Olhe', m: ['sangue'] }, { s: ' o ', m: [] }, { s: 'segredo', m: ['sigilo'] }], 'separa os trechos');
ok(M.temMarcas(t) && M.temMarcas(t), 'reconhece marcas mais de uma vez seguida');
eq(M.pedacos(t)[0], { s: 'Olhe', m: ['sangue'] }, 'a leitura não muda depois de procurar marcas');
eq(M.pedacos('[sangue]a [sigilo]b[/sigilo][/sangue]').map((p) => p.m), [['sangue'], ['sangue', 'sigilo']], 'sigilo dentro de um elemento');
eq(M.pedacos('[b]x[/b] [Sigilo]y'), [{ s: '[b]x[/b] ', m: [] }, { s: 'y', m: ['sigilo'] }], 'outros colchetes ficam como texto; marca aberta vale até o fim');
eq(M.linhas('[morte]um\n\ndois[/morte] tres').map((l) => l.map((p) => p.s + '/' + p.m)), [['um/morte'], [], ['dois/morte', ' tres/']], 'a marca atravessa as linhas');
eq(M.cortar(t, 9).map((p) => p.s).join(''), 'Olhe o se…', 'corta pelas letras visíveis');
ok(M.cortar('curto', 9).length === 1 && M.semMarcas(t) === 'Olhe o segredo', 'texto curto não ganha reticências; texto sem marcas');
let r = M.marcar('abc def', 4, 7, 'sigilo');
eq(r, { s: 'abc [sigilo]def[/sigilo]', a: 12, b: 15 }, 'põe a marca na seleção');
eq(M.marcar(r.s, r.a, r.b, 'sigilo'), { s: 'abc def', a: 4, b: 7 }, 'o segundo clique tira a marca');

// --- a campanha leva o tema no backup
const pack = (sys, el) => B.packCampaign({ cp: { name: 'X', el }, sys, state: {}, scenes: [], chars: [], tokens: [], diary: [] });
const abre = (d) => B.buildImport(JSON.parse(JSON.stringify(d)), { rid: () => 'a', cleanChar: (x) => x, sysOk: () => true, uidOk: () => true, me: 'eu' });
const elDe = (x) => (x.recs || []).find((q) => q.k === 'rpgm')?.el ?? x.cp?.el;
eq([elDe(abre(pack('op', 'medo'))), elDe(abre(pack('op', 'nada'))), elDe(abre(pack('d2t', 'medo')))].map((x) => x ?? ''), ['medo', '', ''], 'exportar e importar mantém o tema, só em Ordem Paranormal');

console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO CERTO');
process.exit(fails ? 1 : 0);
