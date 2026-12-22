// Botão "Abrir Studio" do RPGzitos (studio.js): acha o programa, abre, ou diz onde baixar.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { lugares, lerRelease, abrirStudio } = createRequire(import.meta.url)('../studio.js');

const env = { LOCALAPPDATA: 'L', APPDATA: 'A' }, [exe, , lnk] = lugares(env), url = 'https://github.com/Zhitos/rpgzitos-app/releases/download/studio/RPGzitos-Studio-Setup-0.1.0.exe';
const asset = { name: 'RPGzitos-Studio-Setup-0.1.0.exe', size: 140 * 1048576, browser_download_url: url, updated_at: '2026-12-22' };
const roda = (o) => { const abertos = []; return abrirStudio({ env, existe: () => false, abrir: async (p) => (abertos.push(p), ''), buscar: async () => ({ ok: true, status: 200, json: async () => ({ assets: [asset] }) }), ...o }).then((r) => ({ r, abertos })); };

let t = await roda({ existe: (p) => p === exe }); assert.deepEqual([t.r, t.abertos], [{ aberto: true }, [exe]]);
t = await roda({ existe: () => true, abrir: async (p) => (p === lnk ? '' : 'falhou') }); assert.equal(t.r.aberto, true, 'se um caminho falha, tenta o próximo');
t = await roda({}); assert.deepEqual(t.r, { aberto: false, baixar: { url, mb: 140 }, semRede: false });
t = await roda({ buscar: async () => ({ ok: false, status: 404 }) }); assert.deepEqual(t.r, { aberto: false, baixar: null, semRede: false });
for (const buscar of [async () => { throw new Error('sem internet'); }, async () => ({ ok: false, status: 403 })]) { t = await roda({ buscar }); assert.equal(t.r.semRede, true); }
assert.equal(lerRelease({ assets: [{ ...asset, browser_download_url: 'https://exemplo.com/x.exe' }] }), null, 'só aceita o endereço do projeto');
assert.equal(lerRelease({ assets: [{ ...asset, name: 'latest.yml' }] }), null);
assert.equal(lerRelease({ assets: [asset, { ...asset, updated_at: '2027-01-01', size: 1048576 }] }).mb, 1, 'vale o mais novo');
assert.deepEqual(lugares({}), []);
console.log('Tudo certo');
