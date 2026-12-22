// Única ponte entre a tela e o computador: a tela só consegue pedir o que está nesta lista.
const { contextBridge, ipcRenderer, webUtils } = require('electron');
let ouvir = null;
ipcRenderer.on('passo', (_, t, v) => ouvir?.(t, v));
const pedir = (n) => async (...a) => { const r = await ipcRenderer.invoke('ia:' + n, ...a); if (r.erro) throw new Error(r.erro); return r.ok; };
const p = Object.fromEntries(['estado', 'pasta', 'instalar', 'gerar', 'treinar', 'parar', 'criarMusica', 'guardarSom', 'treinarMusica', 'largarSons', 'treinos', 'exportar', 'apagar'].map((n) => [n, pedir(n)]));
contextBridge.exposeInMainWorld('ponte', { ...p, importar: (f) => pedir('importar')(webUtils.getPathForFile(f)), aoAndar: (fn) => { ouvir = fn; } });
