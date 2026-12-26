// Prepara o aplicativo de PC do RPGzitos Studio em estudio/desktop/dist/app e, com --instalador, monta o instalador do Windows.
// Uso: npm run estudio:pc            (só prepara; abra com: npx electron estudio/desktop/dist/app)
//      npm run estudio:pc -- --instalador
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const RAIZ = fileURLToPath(new URL('../', import.meta.url)), D = path.join(RAIZ, 'estudio/desktop'), APP = path.join(D, 'dist/app'), RES = path.join(APP, 'recursos');
const { versao, uv } = JSON.parse(fs.readFileSync(path.join(D, 'versao.json'), 'utf8')), instalador = process.argv.includes('--instalador');
const rodar = (c, a) => execFileSync(c, a, { cwd: RAIZ, stdio: 'inherit', shell: process.platform === 'win32' && c !== process.execPath });

rodar(process.execPath, ['scripts/build-estudio.mjs']);
fs.rmSync(APP, { recursive: true, force: true }); fs.mkdirSync(RES, { recursive: true });
buildSync({ entryPoints: [path.join(D, 'main.js')], outfile: path.join(APP, 'main.js'), bundle: true, platform: 'node', target: 'node22', format: 'cjs', external: ['electron'], logOverride: { 'empty-import-meta': 'silent' } });
fs.copyFileSync(path.join(D, 'preload.js'), path.join(APP, 'preload.js'));
fs.copyFileSync(path.join(RAIZ, 'estudio/dist/RPGzitos-Studio.html'), path.join(APP, 'index.html'));
fs.copyFileSync(path.join(RAIZ, 'renderer/icon.png'), path.join(APP, 'icon.png'));
for (const f of ['motor.py', 'leve.py', 'motor_musica.py', 'motor_voz.py', 'motor_video.py']) fs.copyFileSync(path.join(D, f), path.join(RES, f));
fs.writeFileSync(path.join(APP, 'package.json'), JSON.stringify({ name: 'rpgzitos-studio', productName: 'RPGzitos Studio', version: versao, description: 'Estúdio de arte, música e missões para RPG.', author: 'RPGzitos', main: 'main.js', private: true }, null, 2));

// uv (https://github.com/astral-sh/uv, MIT/Apache 2.0) baixa o Python e as bibliotecas da IA no PC de quem usa
const alvo = instalador || process.platform === 'win32' ? 'windows' : 'linux', { arquivo, sha256 } = uv[alvo], guardado = path.join(D, 'dist', `${uv.versao}-${arquivo}`);
if (!fs.existsSync(guardado)) {
  const r = await fetch(`https://github.com/astral-sh/uv/releases/download/${uv.versao}/${arquivo}`); if (!r.ok) throw new Error(`uv: HTTP ${r.status}`);
  fs.writeFileSync(guardado, Buffer.from(await r.arrayBuffer()));
}
const soma = createHash('sha256').update(fs.readFileSync(guardado)).digest('hex');
if (soma !== sha256) { fs.rmSync(guardado); throw new Error(`uv: arquivo diferente do esperado (${soma})`); }
// o tar do Windows abre .zip; o do Git Bash, não
if (process.platform === 'win32') execFileSync(path.join(process.env.SystemRoot, 'System32/tar.exe'), ['-xf', guardado, '-C', RES]);
else if (arquivo.endsWith('.zip')) execFileSync('unzip', ['-oq', guardado, '-d', RES]);
else execFileSync('tar', ['-xzf', guardado, '-C', RES, '--strip-components=1']);
for (const f of fs.readdirSync(RES)) if (!['uv', 'uv.exe', 'motor.py', 'leve.py', 'motor_musica.py', 'motor_voz.py', 'motor_video.py'].includes(f)) fs.rmSync(path.join(RES, f), { recursive: true });

if (instalador) {
  const electronVersion = JSON.parse(fs.readFileSync(path.join(RAIZ, 'node_modules/electron/package.json'), 'utf8')).version, cfg = path.join(D, 'dist/builder.json');
  fs.writeFileSync(cfg, JSON.stringify({
    appId: 'app.rpgzitos.studio', productName: 'RPGzitos Studio', electronVersion, npmRebuild: false, directories: { output: path.join(D, 'dist/instalador') },
    files: ['main.js', 'preload.js', 'index.html', 'icon.png', 'package.json'], extraResources: [{ from: path.join(RES), to: '.' }],
    win: { target: [{ target: 'nsis', arch: ['x64'] }], icon: path.join(RAIZ, 'build/icon.png') },
    nsis: { oneClick: true, perMachine: false, artifactName: 'RPGzitos-Studio-Setup-${version}.${ext}', shortcutName: 'RPGzitos Studio', deleteAppDataOnUninstall: false },
    publish: [{ provider: 'generic', url: 'https://github.com/Zhitos/rpgzitos-app/releases/download/studio' }],
  }, null, 2));
  rodar('npx', ['electron-builder', '--projectDir', APP, '--config', cfg, '--win', 'nsis', '--x64', '--publish', 'never']);
}
console.log('Studio de PC pronto em', instalador ? 'estudio/desktop/dist/instalador' : 'estudio/desktop/dist/app');
