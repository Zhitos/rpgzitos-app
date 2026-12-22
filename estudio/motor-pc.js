// Liga as abas de IA ao aplicativo de PC (window.ponte, criada em desktop/preload.js). Fora dele, devolve null.
const P = window.ponte;
const com = async (passo, fn, parou) => {
  P.aoAndar(passo); const t = parou && setInterval(() => { if (parou()) { clearInterval(t); P.parar(); } }, 300);
  try { return await fn(); } catch (e) { throw new Error(String(e.message).replace(/^Error: /, '')); } finally { clearInterval(t); P.aoAndar(() => {}); }
};
export const motorPC = P ? {
  estado: P.estado, pasta: P.pasta, exportar: P.exportar, importar: P.importar, apagarTreino: P.apagar,
  instalar: (passo, parou) => com(passo, P.instalar, parou),
  treinos: async () => (await P.treinos()).map((t) => ({ ...t, quando: new Date(t.criado).toLocaleDateString('pt-BR') })),
  gerar: async (op, ctx, passo, parou) => (await com(passo, () => P.gerar(op), parou)).map((b) => new Blob([b], { type: 'image/png' })),
  treinar: async (op, passo, parou) => { const fotos = await Promise.all(op.fotos.map(async (f) => ({ dados: new Uint8Array(await f.blob.arrayBuffer()), legenda: f.legenda }))); return com(passo, () => P.treinar({ tipo: op.tipo, ritmo: op.ritmo, nome: op.nome, fotos }), parou); },
} : null;
