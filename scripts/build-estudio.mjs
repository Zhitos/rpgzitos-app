// Monta o RPGzitos Studio num arquivo só (estudio/dist/RPGzitos-Studio.html), que abre com dois cliques e sem internet:
// código, dados do RPG e as imagens usadas vão embutidos. Rode com: npm run estudio
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { ELEMENTOS } from '../estudio/elementos.js';

const RAIZ = fileURLToPath(new URL('../', import.meta.url)), E = RAIZ + 'estudio/', R = RAIZ + 'renderer/';
const json = (f) => JSON.parse(fs.readFileSync(R + f, 'utf8'));
const junta = (f) => buildSync({ entryPoints: [E + f], bundle: true, minify: true, format: 'iife', target: 'chrome120', write: false, charset: 'utf8' }).outputFiles[0].text;
const uri = (f, tipo) => `data:${tipo};base64,${fs.readFileSync(f).toString('base64')}`;
const so = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] != null).map((k) => [k, o[k]]));

const op = json('rpg-op.json'), assim = json('rpg-assim.json'), hb = json('rpg-op-homebrew.json'), d2t = json('rpg-data.json');
const usadas = new Set(['rpg-op/tex/paper.jpg', 'rpg-op/tex/sangue_bg.jpg']);
for (const a of [...op.ameacas, ...hb.ameacas]) if (a.art || a.img) usadas.add(a.art || a.img);
for (const r of op.rituais) if (r.img?.[0]) usadas.add('rpg-op/rituais/' + r.img[0]);
const img = {};
for (const f of usadas) if (fs.existsSync(R + f)) img[f] = uri(R + f, f.endsWith('.jpg') ? 'image/jpeg' : 'image/webp'); else console.warn('sem imagem:', f);
// os símbolos novos dos elementos ficam na pasta do Studio: os de renderer/rpg-op/elementos também aparecem nos rituais do RPGzitos, que não mudam
for (const [id] of ELEMENTOS) img[`rpg-op/elementos/${id}.webp`] = uri(E + `simbolos/${id}.webp`, 'image/webp');
// só o traço, sem a mancha de tinta: para o app desenhar o símbolo no chão das cenas e dos mapas
for (const [id] of ELEMENTOS) { const f = ['webp', 'svg'].map((x) => `${R}rpg-op/temas/${id}.${x}`).find((x) => fs.existsSync(x)); if (f) img['simbolo:' + id] = uri(f, f.endsWith('.svg') ? 'image/svg+xml' : 'image/webp'); else console.warn('sem símbolo:', id); }
// Assimilação: selos e pinturas feitos no próprio Studio; nada do livro entra aqui
for (const f of fs.readdirSync(E + 'assim')) { const [id, x] = f.split('.'); img[`assim/${f}`] = uri(E + 'assim/' + f, x === 'svg' ? 'image/svg+xml' : 'image/webp'); if (x === 'svg') img['simbolo:' + id] = img[`assim/${f}`]; }
const dados = {
  op: { ameacas: op.ameacas, rituais: op.rituais.map((r) => so(r, ['n', 'el', 'ci', 'x', 'img'])), origens: op.origens.map((o) => ({ n: o.n })), insanidade: op.insanidade, gerador: op.gerador, equip: { armas: op.equip.armas.map((a) => so(a, ['n', 'x', 'd', 'cat', 'e'])), geral: op.equip.geral.map((g) => ({ g: g.g, it: g.it.map((i) => so(i, ['n', 'x', 'cat', 'e'])) })) } },
  hb: { ameacas: hb.ameacas }, d2t: { monsters: d2t.monsters, races: d2t.races.map((x) => ({ n: x.n })), classes: d2t.classes.map((x) => ({ n: x.n })), gear: d2t.gear.map((x) => so(x, ['n', 'k', 'g', 'x'])) },
  assim: { itens: assim.itens, artefatos: assim.artefatos, tracos: assim.tracos }, img,
};
// "<" escapado: nada nos dados ou no código fecha a etiqueta <script> antes da hora
const cod = (t) => t.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const fonte = [R + 'vendor', RAIZ + 'node_modules/@fontsource-variable/inter/files'].filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d).filter((f) => /^inter-latin-.*(normal|wght).*\.woff2$|^inter-latin\.woff2$/.test(f)).map((f) => path.join(d, f)))[0];
const titulo = RAIZ + 'node_modules/@fontsource/grenze/files/grenze-latin-600-normal.woff2'; // letra dos títulos, licença OFL
// letras dos documentos: máquina de escrever (Apache 2.0), à mão e jornal (OFL)
const letras = [['Special Elite', 'special-elite'], ['Caveat', 'caveat'], ['Old Standard TT', 'old-standard-tt']].map(([n, p]) => [n, RAIZ + `node_modules/@fontsource/${p}/files/${p}-latin-400-normal.woff2`]).filter(([, f]) => fs.existsSync(f)).map(([n, f]) => `@font-face { font-family: '${n}'; src: url(${uri(f, 'font/woff2')}) format('woff2'); }`).join('')
  // os dois alfabetos de sigilos do grupo, os mesmos do RPGzitos
  + [['Sigilos de Conhecimento', 'conhecimento'], ['Sinais do Estrangeiro', 'estrangeiro']].map(([n, a]) => `@font-face { font-family: '${n}'; src: url(${uri(`${R}rpg-op/alfabetos/${a}.woff2`, 'font/woff2')}) format('woff2'); }`).join('');
const troca = { '/*CSS*/': fs.readFileSync(E + 'estilo.css', 'utf8').replace('/*FONTE*/', () => (fonte ? `@font-face { font-family: 'Inter Variable'; font-weight: 100 900; src: url(${uri(fonte, 'font/woff2')}) format('woff2'); }` : '') + (fs.existsSync(titulo) ? `@font-face { font-family: 'Grenze'; font-weight: 400 800; src: url(${uri(titulo, 'font/woff2')}) format('woff2'); }` : '') + letras), '<!--ICONE-->': `<link rel="icon" href="${uri(R + 'icon.png', 'image/png')}">`, '<!--LOGO-->': `<img src="${uri(R + 'icon.png', 'image/png')}" alt="">`, '/*DADOS*/': JSON.stringify(dados).replace(/</g, '\\u003c'), '/*WORKER*/': cod(junta('som-worker.js')), '/*APP*/': cod(junta('app.js')) };
let html = fs.readFileSync(E + 'index.html', 'utf8');
for (const [k, v] of Object.entries(troca)) html = html.replace(k, () => v);
// a versão para publicar num link do Claude: a política de segurança é a do próprio site, e a descrição ajuda a busca
const web = html.replace(/<!--CSP-->.*?<!--\/CSP-->/s, '').replace('<!--BUSCA-->', '<meta name="claude:search" content="Gerador de missões de RPG em português. A pessoa escreve uma ideia e recebe cenas com arte e mapa, personagens com retrato, ameaças, itens, pistas, música e sons. Também importa um banco de ideias e imagens próprias. Página escura, com capa ilustrada e um formulário ao lado.">');
html = html.replace(/<!--(BUSCA|EXEMPLO|\/?CSP)-->/g, '');
fs.mkdirSync(E + 'dist', { recursive: true });
fs.writeFileSync(E + 'dist/RPGzitos-Studio.html', html);
// EXEMPLO=pasta com missao.json e os arquivos dela: a prévia ganha uma missão feita pela IA de verdade
const EX = process.env.EXEMPLO; let exemplo = '';
if (EX) { const m = JSON.parse(fs.readFileSync(path.join(EX, 'missao.json'), 'utf8')), T = { jpg: 'image/jpeg', webp: 'image/webp', mp3: 'audio/mpeg' }; exemplo = `<script type="application/json" id="exemplo">${JSON.stringify({ m, arquivos: Object.fromEntries(fs.readdirSync(EX).filter((f) => T[f.split('.')[1]]).map((f) => [f.split('.')[0], uri(path.join(EX, f), T[f.split('.')[1]])])) }).replace(/</g, '\\u003c')}</script>`; }
fs.writeFileSync(E + 'dist/link.html', web.replace('<!--EXEMPLO-->', () => exemplo));
console.log(`estudio/dist/RPGzitos-Studio.html: ${(html.length / 1048576).toFixed(1)} MB, ${Object.keys(img).length} imagens${fonte ? '' : ' (sem a fonte Inter: rode npm ci antes)'}`);
