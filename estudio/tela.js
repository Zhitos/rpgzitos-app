// Peças da tela usadas por todas as abas.
import { zip } from './zip.js';

export const $ = (s) => document.querySelector(s);
export function h(tag, at = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...filhos.flat().filter((x) => x != null && x !== false));
  return e;
}
export const svg = (d) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', '0 0 16 16'); e.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(e.namespaceURI, 'path'); p.setAttribute('d', d); e.append(p); return e; };
export const IC = { toca: 'M4 2.5v11l9-5.5z', para: 'M3.5 3.5h9v9h-9z', roda: 'M8 1a7 7 0 1 1-6.6 4.7l1.9.6A5 5 0 1 0 8 3z' };
let sumir;
export const avisar = (t, acao) => { clearTimeout(sumir); $('#aviso').replaceChildren(t, ...(acao ? [h('button', { class: 'texto', onclick: () => { acao[1](); $('#aviso').replaceChildren(); } }, acao[0])] : [])); sumir = setTimeout(() => $('#aviso').replaceChildren(), acao ? 8000 : 4000); };
export const limpo = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, '-').trim().slice(0, 60) || 'arquivo';
// no link do Claude, a página só salva arquivo pedindo ao aplicativo em volta (e ele não aceita .wav solto)
const claude = typeof globalThis.claude?.use === 'function' ? globalThis.claude.use('downloads').catch(() => null) : null;
export async function baixar(nome, blob) {
  if (!claude) return baixarAqui(nome, blob);
  if (nome.endsWith('.wav')) [nome, blob] = [nome.replace(/wav$/, 'zip'), zip([[nome, new Uint8Array(await blob.arrayBuffer())]])];
  const d = await claude;
  if (!d) { avisar('Este aplicativo não deixa salvar arquivos. Abra o mesmo link no navegador para baixar.'); return false; }
  try { await d.save({ filename: nome, data: blob }); return true; } catch (e) { avisar(e?.code === 'declined' ? 'O arquivo não foi salvo.' : e?.code === 'too_large' ? 'O arquivo é grande demais para este aplicativo. Abra o link no computador.' : e?.code === 'rate_limited' ? 'Já há um arquivo esperando sua resposta. Tente de novo daqui a pouco.' : 'Este aplicativo não deixou salvar. Abra o mesmo link no navegador para baixar.'); return false; }
}
const baixarAqui = (nome, blob) => { const u = URL.createObjectURL(blob); h('a', { href: u, download: nome }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true; };
