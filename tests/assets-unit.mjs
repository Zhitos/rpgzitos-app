// O app do Windows serve a pasta renderer/ por um servidor local (main.js) que só entrega os tipos de arquivo
// da tabela MIME. Se um arquivo do app tem uma extensão que não está nela, ele dá 404 (foi o que quebrou as imagens
// .webp dos rituais). Este teste confere que toda extensão que o app entrega está na tabela. Rode com: npm run test:assets
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FALHOU:', m); } else console.log('ok  ', m); };
const main = fs.readFileSync(ROOT + 'main.js', 'utf8');
const table = main.match(/const MIME = \{([^}]*)\}/)?.[1] || '';
const have = new Set([...table.matchAll(/'(\.[a-z0-9]+)'\s*:/g)].map((m) => m[1]));
ok(have.size > 10, `tabela MIME lida (${have.size} tipos)`);
for (const ext of ['.webp', '.png', '.jpg', '.mp3', '.woff2', '.json']) ok(have.has(ext), `servidor local entrega ${ext}`);
// tudo que está em renderer/ e entra no instalador (menos o que é gerado no build e os .map)
const skip = new Set(['node_modules']);
const found = new Map();
(function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(f.name)) continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else {
      const ext = path.extname(f.name).toLowerCase();
      if (ext && ext !== '.map' && ext !== '.md') (found.get(ext) || found.set(ext, []).get(ext)).push(path.relative(ROOT, p));
    }
  }
})(ROOT + 'renderer');
for (const [ext, files] of found) ok(have.has(ext), `${ext} (${files.length} arquivo(s), ex.: ${files[0]}) está na tabela MIME`);
// imagens citadas no código existem de fato (nome certo, maiúsculas e minúsculas iguais)
const data = JSON.parse(fs.readFileSync(ROOT + 'renderer/rpg-op.json', 'utf8'));
const missing = [];
for (const r of data.rituais || data.rituals || []) for (const f of r.img || []) if (!fs.existsSync(ROOT + 'renderer/rpg-op/rituais/' + f)) missing.push(f);
ok(!missing.length, 'todas as imagens de rituais citadas no livro existem' + (missing.length ? ': ' + missing.slice(0, 5).join(', ') : ''));
// imagens e banners das ameaças (livro e homebrew)
const hbw = JSON.parse(fs.readFileSync(ROOT + 'renderer/rpg-op-homebrew.json', 'utf8'));
const pics = [...data.ameacas, ...hbw.ameacas].flatMap((m) => [m.img, m.art]).filter(Boolean);
const lost = pics.filter((p) => !fs.existsSync(ROOT + 'renderer/' + p));
ok(!lost.length, `as ${pics.length} imagens de ameaças existem` + (lost.length ? ': ' + lost.slice(0, 5).join(', ') : ''));
const bns = ['sangue', 'morte', 'conhecimento', 'energia', 'medo', 'transmissao', 'intencao', 'assombracao', 'contemplacao', 'realidade', 'degolificada', 'diabo', 'deus', 'magistrada', 'anfitriao'].filter((b) => !fs.existsSync(ROOT + `renderer/rpg-op/ameacas/banner/${b}.webp`));
ok(!bns.length, 'todos os banners existem' + (bns.length ? ': ' + bns.join(', ') : ''));
ok(hbw.ameacas.every((m) => /^hw-/.test(m.id) && m.fonte) && new Set(hbw.ameacas.map((m) => m.id)).size === hbw.ameacas.length, 'homebrew: ids únicos começando em hw- e com fonte');
console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO CERTO');
process.exit(fails ? 1 : 0);
