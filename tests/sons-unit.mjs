// Confere os "Sons prontos" do soundboard: lista, arquivos e créditos batem. Rode com: npm run test:sons
import { readdirSync, readFileSync, statSync } from 'node:fs';

const DIR = new URL('../renderer/sfx/prontos/', import.meta.url);
let bad = 0;
const ok = (c, n) => {
  if (!c) bad++;
  console.log((c ? 'ok   ' : 'ERRO ') + n);
};
const list = JSON.parse(readFileSync(new URL('lista.json', DIR), 'utf8'));
const files = list.flatMap((s) => s.files);
const onDisk = readdirSync(DIR).filter((f) => f.endsWith('.ogg'));
const credits = readFileSync(new URL('CREDITOS.md', DIR), 'utf8');

ok(list.length > 0 && list.every((s) => s.name && s.group && s.files.length > 1), `${list.length} sons, cada um com mais de uma gravação`);
ok(new Set(files).size === files.length && files.length === onDisk.length && files.every((f) => onDisk.includes(f)), 'a lista e a pasta têm os mesmos arquivos');
ok(files.every((f) => credits.includes(`| ${f} | `)), 'toda gravação tem o autor nos créditos');
ok(files.every((f) => readFileSync(new URL(f, DIR)).subarray(0, 4).toString() === 'OggS'), 'todos são áudio Ogg');
ok(files.reduce((n, f) => n + statSync(new URL(f, DIR)).size, 0) < 10e6, 'a pasta não passa de 10 MB');
const order = list.map((s) => s.group);
ok(order.every((g, i) => i === 0 || g === order[i - 1] || !order.slice(0, i).includes(g)), 'os grupos vêm juntos, sem título repetido');

console.log(bad ? `\n${bad} ERRO(S)` : '\nTUDO CERTO');
process.exit(bad ? 1 : 0);
