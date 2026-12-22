// Lê os treinos guardados sem ligar a IA: o arquivo .safetensors traz nome, tipo e data no cabeçalho, e não carrega código.
import fsp from 'node:fs/promises';
import path from 'node:path';

export async function conferirTreino(arquivo) {
  let f;
  try {
    f = await fsp.open(arquivo, 'r');
    const { size } = await f.stat(), b = Buffer.alloc(8);
    if ((await f.read(b, 0, 8, 0)).bytesRead < 8) return null;
    const n = Number(b.readBigUInt64LE()); if (n < 2 || n > 2e7 || n + 8 > size) return null;
    const c = Buffer.alloc(n); await f.read(c, 0, n, 8);
    const { __metadata__: m, ...pesos } = JSON.parse(c.toString('utf8')), i = JSON.parse(m?.rpgzitos || 'null'), nomes = Object.keys(pesos);
    if (!i || !['npc', 'item', 'fundo', 'mapa', 'musica'].includes(i.tipo) || !nomes.length || !nomes.every((k) => /^transformer\..+\.lora_[AB]\.weight$/.test(k))) return null;
    if (Math.max(...nomes.map((k) => pesos[k].data_offsets[1])) + n + 8 !== size) return null; // download pela metade
    return { nome: String(i.nome || 'Treino').slice(0, 60), tipo: i.tipo, elemento: String(i.elemento || '').slice(0, 20), imagens: +i.imagens || 0, criado: +i.criado || 0 };
  } catch { return null; } finally { await f?.close(); }
}
export async function listarTreinos(pasta) {
  let l = []; try { l = (await fsp.readdir(pasta)).filter((f) => f.endsWith('.safetensors')); } catch { return []; }
  const r = await Promise.all(l.map(async (f) => { const t = await conferirTreino(path.join(pasta, f)); return t && { id: f.slice(0, -12), ...t }; }));
  return r.filter(Boolean).sort((a, b) => b.criado - a.criado);
}
