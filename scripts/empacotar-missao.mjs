// Monta um pacote de missão pronta (.rpgmissao) a partir de uma pasta:
//   node scripts/empacotar-missao.mjs <pasta> <saida.rpgmissao>
// A pasta tem um missao.json: { id, ver, sys, name, desc, info, cover, campaign, files: { chave: 'caminho/do/arquivo' } }
// (o formato está em renderer/rpg/missao-dados.js). O conteúdo das missões não mora neste repositório, que é público.
import { readFile, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { packMission, readMission } from '../renderer/rpg/missao-dados.js';

const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const [dir, out] = process.argv.slice(2);
if (!dir || !out) {
  console.error('Uso: node scripts/empacotar-missao.mjs <pasta> <saida.rpgmissao>');
  process.exit(1);
}
const { files, ...man } = JSON.parse(await readFile(join(dir, 'missao.json'), 'utf8'));
const blobs = {};
for (const [k, p] of Object.entries(files || {})) {
  const type = TYPES[extname(p).toLowerCase()];
  if (!type) throw new Error(`Tipo de arquivo que a mesa não abre: ${p}`);
  blobs[k] = { type, name: basename(p), data: await readFile(join(dir, p)) };
}
const pack = packMission(man, blobs);
const back = await readMission(pack);
if (back.err) throw new Error(back.err);
await writeFile(out, Buffer.from(await pack.arrayBuffer()));
console.log(`${back.man.name}: ${Object.keys(blobs).length} arquivos, ${(pack.size / 1048576).toFixed(1)} MB`);
