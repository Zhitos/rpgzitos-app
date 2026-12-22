'use strict';
// RPGzitos Studio: programa à parte, com instalador próprio. Aqui o RPGzitos só acha o Studio no PC, abre, ou diz onde baixar.
const path = require('path');

const RELEASE = 'https://api.github.com/repos/Zhitos/rpgzitos-app/releases/tags/studio'; // pré-lançamento fixo: nunca é a "latest" do RPGzitos

// o instalador do Studio é por usuário e de um clique; o atalho do menu Iniciar cobre qualquer outra pasta
function lugares(env) {
  const l = [];
  if (env.LOCALAPPDATA) for (const pasta of ['rpgzitos-studio', 'RPGzitos Studio']) l.push(path.join(env.LOCALAPPDATA, 'Programs', pasta, 'RPGzitos Studio.exe'));
  if (env.APPDATA) l.push(path.join(env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'RPGzitos Studio.lnk'));
  return l;
}

// null: ainda não há instalador publicado
function lerRelease(r) {
  const a = (r?.assets || []).filter((x) => /^RPGzitos-Studio-Setup-[\w.-]+\.exe$/.test(x.name) && x.state !== 'starter').sort((x, y) => String(y.updated_at).localeCompare(String(x.updated_at)))[0];
  if (!a || !String(a.browser_download_url).startsWith('https://github.com/Zhitos/rpgzitos-app/releases/download/')) return null;
  return { url: a.browser_download_url, mb: Math.round(a.size / 1048576) };
}

// { aberto: true } ou { aberto: false, baixar: {url, mb} | null, semRede }
async function abrirStudio({ env = process.env, existe, abrir, buscar }) {
  for (const p of lugares(env)) if (existe(p) && !(await abrir(p))) return { aberto: true }; // openPath devolve o erro, ou '' se abriu
  try {
    const r = await buscar(RELEASE);
    return { aberto: false, baixar: r.status === 404 ? null : r.ok ? lerRelease(await r.json()) : null, semRede: !r.ok && r.status !== 404 };
  } catch {
    return { aberto: false, baixar: null, semRede: true };
  }
}

module.exports = { lugares, lerRelease, abrirStudio };
