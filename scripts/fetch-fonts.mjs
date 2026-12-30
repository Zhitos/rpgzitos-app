// Baixa as fontes do visual de Ordem Paranormal (Special Elite, Permanent Marker, Tenor Sans, Oswald, Crimson Pro)
// para renderer/rpg-op/fonts/. O app bloqueia fontes de sites externos (CSP), então elas precisam ser arquivos locais.
// Se estiver sem internet o script só avisa: a mesa usa fontes parecidas do sistema (Courier New, Georgia…).
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';

const OUT = 'renderer/rpg-op/fonts';
const FONTS = [
  ['special-elite', [400]],
  ['permanent-marker', [400]],
  ['tenor-sans', [400]],
  ['oswald', [700]],
  ['crimson-pro', [400, 700]],
  // letra dos títulos de cada tema de elemento (temas.css), todas com licença OFL
  ['playfair-display', [900]],
  ['im-fell-english-sc', [400]],
  ['fondamento', [400]],
  ['michroma', [400]],
  ['cormorant-sc', [700]],
  ['vt323', [400]],
  ['caveat-brush', [400]],
  ['metamorphous', [400]],
  ['almendra', [700]],
  // Assimilação (assim.css)
  ['staatliches', [400]],
  // Tenebra
  ['archivo', [400, 600, 800]],
  ['bungee', [400]],
];
const items = [...FONTS.flatMap(([n, ws]) => ws.map((w) => `${n}-latin-${w}-normal.woff2`)), 'crimson-pro-latin-400-italic.woff2'];
mkdirSync(OUT, { recursive: true });
let fail = 0;
for (const f of items) {
  if (existsSync(`${OUT}/${f}`)) continue;
  const pkg = f.replace(/-latin-.*$/, '');
  try {
    const r = await fetch(`https://cdn.jsdelivr.net/npm/@fontsource/${pkg}@5/files/${f}`);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    writeFileSync(`${OUT}/${f}`, Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    fail++;
    console.warn(`fontes: não consegui baixar ${f} (${e.message})`);
  }
}
if (fail) console.warn(`fontes: ${fail} arquivo(s) faltando — o visual de Ordem Paranormal usa fontes do sistema no lugar.`);
