// Liga as abas de IA ao aplicativo de PC (window.ponte, criada em desktop/preload.js). Fora dele, devolve null.
const P = window.ponte;
const com = async (passo, fn, parou) => {
  P.aoAndar(passo); const t = parou && setInterval(() => { if (parou()) P.parar().catch(() => {}); }, 300);
  try { return await fn(); } catch (e) { throw new Error(String(e.message).replace(/^Error: /, '')); } finally { clearInterval(t); P.aoAndar(() => {}); }
};
// 48 kHz, estéreo, 16 bits: o formato que a IA lê
async function cru(f, limite) {
  const a = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await f.arrayBuffer()), n = Math.min(a.length, 48000 * limite), e = a.getChannelData(0), d = a.getChannelData(a.numberOfChannels > 1 ? 1 : 0), s = new Int16Array(n * 2);
  for (let k = 0; k < n; k++) { s[2 * k] = Math.max(-1, Math.min(1, e[k])) * 32767; s[2 * k + 1] = Math.max(-1, Math.min(1, d[k])) * 32767; }
  return new Uint8Array(s.buffer);
}
const abertas = (l = []) => Promise.all(l.map(async (b) => (b instanceof Blob ? new Uint8Array(await b.arrayBuffer()) : b)));
export const motorPC = P ? {
  estado: P.estado, relatorio: P.relatorio, pasta: P.pasta, exportar: P.exportar, importar: P.importar, apagarTreino: P.apagar,
  instalar: (passo, parou) => com(passo, P.instalar, parou),
  treinos: async () => (await P.treinos()).map((t) => ({ ...t, quando: new Date(t.criado).toLocaleDateString('pt-BR') })),
  gerar: async (op, ctx, passo, parou) => (await com(passo, async () => P.gerar({ ...op, referencias: await abertas(op.referencias) }), parou)).map((b) => new Blob([b], { type: 'image/png' })),
  // cada item do lote tem uma chave; aoFazer(chave, blob) roda assim que a imagem fica pronta
  gerarLote: async (op, passo, parou, aoFazer) => {
    const feitas = [];
    P.aoFazer((chave, b) => feitas.push(aoFazer(chave, new Blob([b], { type: 'image/png' }))));
    try { return await com(passo, async () => { const lote = []; for (const q of op.lote) lote.push({ ...q, referencias: await abertas(q.referencias) }); return P.gerarLote({ ...op, lote }); }, parou); } finally { await Promise.allSettled(feitas); P.aoFazer(null); }
  },
  // cada voz nova ('voz:' + id) e cada fala chegam a aoFazer(chave, blob) assim que ficam prontas
  falar: async (op, passo, parou, aoFazer) => {
    const feitas = [], vozes = {}; for (const [k, v] of Object.entries(op.vozes)) vozes[k] = { ...v, amostra: v.amostra ? new Uint8Array(await v.amostra.arrayBuffer()) : null };
    P.aoFazer((chave, b) => feitas.push(aoFazer(chave, new Blob([b], { type: 'audio/wav' }))));
    try { return await com(passo, () => P.falar({ falas: op.falas, vozes }), parou); } finally { await Promise.allSettled(feitas); P.aoFazer(null); }
  },
  // uma imagem e o que acontece nela viram um vídeo curto, sem som; devolve null quando a pessoa para
  animar: async ({ imagem, ...op }, passo, parou) => { const b = await com(passo, async () => P.animar({ ...op, imagem: new Uint8Array(await imagem.arrayBuffer()) }), parou); return b && new Blob([b], { type: 'video/mp4' }); },
  recortar: async (blobs, passo, parou) => { const r = await com(passo, async () => P.recortar(await abertas(blobs)), parou); return r && r.map((b) => new Blob([b], { type: 'image/png' })); },
  // devolve uma lista: quase sempre com uma música só
  musica: async ({ base, ...op }, passo, parou) => {
    try {
      if (base) { passo('Abrindo o áudio', 0); base = { modo: base.modo, forca: base.forca, som: await P.guardarSom(await cru(base.blob, 245)) }; }
      const l = await com(passo, () => P.criarMusica({ ...op, base }), parou); return l && l.map((b) => new Blob([b], { type: 'audio/wav' }));
    } catch (e) { await P.largarSons(); throw e; }
  },
  // cada música vai sozinha para o disco, em 48 kHz estéreo; oito minutos de cada uma bastam
  treinarMusica: async (op, passo, parou) => {
    const musicas = [];
    try {
      for (const [i, m] of op.musicas.entries()) {
        if (parou()) { await P.largarSons(); return null; }
        passo(`Abrindo ${i + 1} de ${op.musicas.length}`, 0);
        musicas.push({ ...m, f: undefined, som: await P.guardarSom(await cru(m.f, 480)) });
      }
    } catch (e) { await P.largarSons(); throw e; }
    return com(passo, () => P.treinarMusica({ sis: op.sis, nome: op.nome, ritmo: op.ritmo, musicas }), parou);
  },
  treinar: async (op, passo, parou) => { const fotos = await Promise.all(op.fotos.map(async (f) => ({ dados: new Uint8Array(await f.blob.arrayBuffer()), legenda: f.legenda }))); return com(passo, () => P.treinar({ sis: op.sis, tipo: op.tipo, ritmo: op.ritmo, nome: op.nome, fotos }), parou); },
} : null;
