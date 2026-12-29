// Testa o limite de músicas por link (links.js) com páginas falsas do Spotify, do Deezer e do YouTube.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { readLink } = createRequire(import.meta.url)('../links.js');
let n = 0;
const ok = (c, msg) => { assert(c, msg); n++; console.log('ok  ', msg); };
const id22 = 'a'.repeat(22);
const spot = (k) => async () => ({ text: `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { state: { data: { entity: { name: 'P', trackList: Array.from({ length: k }, (_, i) => ({ title: 's' + i })) } } } } } })}</script>` });
let calls = 0;
const deez = (k) => async (url) => {
  calls++;
  const u = new URL(url);
  if (!u.pathname.endsWith('/tracks')) return { text: JSON.stringify({ title: 'D', nb_tracks: k }) };
  const at = +u.searchParams.get('index'), lim = +u.searchParams.get('limit');
  return { text: JSON.stringify({ data: Array.from({ length: Math.max(0, Math.min(lim, k - at)) }, (_, i) => ({ title: 'd' + (at + i) })), ...(at + lim < k ? { next: 'x' } : {}) }) };
};
const page = (k, at = 0) => ({ header: { title: { text: 'Y' } }, contents: Array.from({ length: Math.min(100, k - at) }, (_, i) => ({ id: String(at + i).padStart(11, '0'), title: 't' })), has_continuation: at + 100 < k, getContinuation: async () => page(k, at + 100) });
const yt = (k) => ({ music: { getPlaylist: async () => page(k) } });
const S = 'https://open.spotify.com/playlist/' + id22, D = 'https://www.deezer.com/br/playlist/123', Y = 'https://music.youtube.com/playlist?list=PL1234567890abc';

let r = await readLink(spot(40), null, S);
ok(r.tracks.length === 40 && !r.cut, 'Spotify com 40: entra tudo, sem aviso');
r = await readLink(spot(100), null, S);
ok(r.tracks.length === 100 && r.cut, 'Spotify com 100 na página: avisa que pode ter mais');
for (const [k, want, cut] of [[99, 99, false], [100, 100, false], [250, 250, false], [300, 300, false], [301, 300, true], [800, 300, true]]) {
  r = await readLink(deez(k), null, D);
  ok(r.tracks.length === want && r.cut === cut && r.total === (cut ? k : 0) && new Set(r.tracks.map((t) => t.title)).size === want, `Deezer com ${k}: entram ${want}${cut ? ' e avisa' : ''}`);
  r = await readLink(null, yt(k), Y);
  ok(r.tracks.length === want && r.cut === cut && new Set(r.tracks.map((t) => t.id)).size === want, `YouTube com ${k}: entram ${want}${cut ? ' e avisa' : ''}`);
}
console.log(`\n${n} testes ok`);
