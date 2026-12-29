'use strict';
// Diferença entre a hora certa (cabeçalho Date de um servidor) e o relógio deste PC, em ms. 0 = não deu para saber.
// Relógio errado impede de achar os amigos: os servidores de sinal descartam o que parece antigo.
const URLS = ['https://www.google.com/generate_204', 'https://www.cloudflare.com/cdn-cgi/trace', 'https://www.googleapis.com/generate_204', 'http://www.gstatic.com/generate_204'];
module.exports = async (fetchFn = fetch, urls = URLS, ms = 2500) => {
  const ask = async (url) => {
    const t0 = Date.now();
    const r = await fetchFn(url, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(ms) });
    const t1 = Date.now();
    const at = Date.parse(r.headers.get('date') || '');
    if (!at) throw new Error('sem data');
    return Math.round(at + 500 - (t0 + t1) / 2); // o cabeçalho vem sem os milésimos
  };
  try {
    return await Promise.any(urls.map(ask));
  } catch {
    return 0;
  }
};
