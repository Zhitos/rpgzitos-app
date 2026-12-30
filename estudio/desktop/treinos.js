// Lê os treinos guardados sem ligar a IA: o arquivo .safetensors traz nome, tipo e data no cabeçalho, e não carrega código.
import { createWriteStream } from 'node:fs';
import fsp from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';

export async function conferirTreino(arquivo, comTema) {
  let f;
  try {
    f = await fsp.open(arquivo, 'r');
    const { size } = await f.stat(), b = Buffer.alloc(8);
    if ((await f.read(b, 0, 8, 0)).bytesRead < 8) return null;
    const n = Number(b.readBigUInt64LE()); if (n < 2 || n > 2e7 || n + 8 > size) return null;
    const c = Buffer.alloc(n); await f.read(c, 0, n, 8);
    const { __metadata__: m, ...pesos } = JSON.parse(c.toString('utf8')), i = JSON.parse(m?.rpgzitos || 'null'), nomes = Object.keys(pesos);
    if (!i || !['npc', 'criatura', 'item', 'fundo', 'mapa', 'musica'].includes(i.tipo) || !nomes.length || !nomes.every((k) => /^transformer\..+\.lora_[AB]\.weight$/.test(k))) return null;
    if (Math.max(...nomes.map((k) => pesos[k].data_offsets[1])) + n + 8 !== size) return null; // download pela metade
    return { nome: String(i.nome || 'Treino').slice(0, 60), tipo: i.tipo, sis: ['op', 'd2t', 'assim'].includes(i.sis) ? i.sis : '', elemento: String(i.elemento || '').slice(0, 20), imagens: +i.imagens || 0, criado: +i.criado || 0, contextos: Array.isArray(i.contextos) ? i.contextos.slice(0, 12).map(String) : [], ...(comTema && m.tema ? { tema: { nome: String(m.temaNome || 'Tema').slice(0, 80), dados: new Uint8Array(Buffer.from(m.tema, 'base64')) } } : {}) };
  } catch { return null; } finally { await f?.close(); }
}
// copia o treino trocando só o cabeçalho, onde o tema do elemento viaja junto
export async function copiarTreino(de, para, tema) {
  if (!tema) return fsp.copyFile(de, para);
  const f = await fsp.open(de, 'r'), tmp = para + '.tmp';
  try {
    const b = Buffer.alloc(8); await f.read(b, 0, 8, 0); const n = Number(b.readBigUInt64LE()), c = Buffer.alloc(n); await f.read(c, 0, n, 8);
    const j = JSON.parse(c.toString('utf8')); j.__metadata__ = { ...j.__metadata__, tema: Buffer.from(tema.dados).toString('base64'), temaNome: String(tema.nome).slice(0, 80) };
    let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((8 - (t.length % 8)) % 8, ' ')]); b.writeBigUInt64LE(BigInt(t.length));
    const s = createWriteStream(tmp); s.write(b); s.write(t);
    await pipeline(f.createReadStream({ start: 8 + n, autoClose: false }), s); await fsp.rename(tmp, para);
  } catch (e) { await fsp.rm(tmp, { force: true }); throw e; } finally { await f.close(); }
}
export async function listarTreinos(pasta) {
  let l = []; try { l = (await fsp.readdir(pasta)).filter((f) => f.endsWith('.safetensors')); } catch { return []; }
  const r = await Promise.all(l.map(async (f) => { const t = await conferirTreino(path.join(pasta, f)); return t && { id: f.slice(0, -12), ...t }; }));
  return r.filter(Boolean).sort((a, b) => b.criado - a.criado);
}
