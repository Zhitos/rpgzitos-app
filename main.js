'use strict';
const { app, BrowserWindow, WebContentsView, ipcMain, desktopCapturer, shell, session, webFrameMain } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Para testar dois "amigos" na mesma máquina: $env:RPGZITOS_PROFILE='2'; npx electron .
const PROFILE = Number(process.env.RPGZITOS_PROFILE) || 0;
if (PROFILE) app.setPath('userData', app.getPath('userData') + '-' + PROFILE);

if (!app.requestSingleInstanceLock()) app.quit();

// Em alguns PCs (antivírus/drivers) o sandbox da GPU derruba o processo de GPU na hora.
// Se isso acontecer, o app lembra e reabre sem esse sandbox; nos outros PCs ele continua ligado.
const GPU_FLAG = path.join(app.getPath('userData'), 'gpu-no-sandbox');
const SW_ENC_FLAG = path.join(app.getPath('userData'), 'gpu-sw-encode');
if (fs.existsSync(GPU_FLAG)) app.commandLine.appendSwitch('disable-gpu-sandbox');
// Placas AMD no Windows: desliga só o encoder MediaFoundation (AMDh264Encoder trava em ~20 fps e gera rajadas de pacotes);
// decodificação D3D11 e interface continuam aceleradas na placa de vídeo.
if (fs.existsSync(SW_ENC_FLAG)) app.commandLine.appendSwitch('disable-accelerated-video-encode');
app.on('child-process-gone', (e, details) => {
  if (details.type !== 'GPU' || fs.existsSync(GPU_FLAG) || details.reason === 'clean-exit' || details.reason === 'killed') return;
  try {
    fs.mkdirSync(path.dirname(GPU_FLAG), { recursive: true });
    fs.writeFileSync(GPU_FLAG, details.reason);
  } catch {
    return;
  }
  app.relaunch();
  app.exit(0);
});

// ----- hardware -----
// Consulta o que o PC tem e se o Chromium usa a placa de vídeo. Se a placa existe e ele caiu em software, liga
// "sem sandbox da GPU" e reabre uma vez (o mesmo remédio que já vale quando o processo da GPU cai).
const hardware = require('./hardware');
let hwPromise = null;
function hwInfo() {
  hwPromise ||= hardware.collect({ app, screen: require('electron').screen, gpuFlag: GPU_FLAG, swEncodeFlag: SW_ENC_FLAG, accel: !!prefs().gpu }).then((hw) => {
    hw.rec = hardware.recommend(hw);
    if (process.env.RPGZITOS_HW_DEBUG) console.log('[hardware]', JSON.stringify(hw));
    if (hardware.dropSwEncode(hw)) {
      try {
        fs.unlinkSync(SW_ENC_FLAG);
      } catch {}
    }
    const healGpu = hardware.needsHeal(hw);
    const healEnc = hardware.needsSwEncode(hw);
    if ((healGpu || healEnc) && !process.env.RPGZITOS_NO_HEAL) {
      try {
        fs.mkdirSync(path.dirname(GPU_FLAG), { recursive: true });
        if (healGpu) fs.writeFileSync(GPU_FLAG, 'software-fallback');
        if (healEnc) fs.writeFileSync(SW_ENC_FLAG, 'amd-amf');
        if (!callState) {
          console.log('[hardware] ajustando flags de vídeo e reabrindo uma vez');
          app.relaunch();
          app.exit(0);
        }
      } catch {}
    }
    return hw;
  });
  return hwPromise;
}
ipcMain.handle('hw-info', () => hwInfo());

// A interface é servida em http://127.0.0.1 (porta fixa para o localStorage não se perder):
// o player do YouTube não funciona a partir de file://.
const UI_PORT = 47610 + PROFILE;
const RENDERER = path.join(__dirname, 'renderer');
const MIME = { '.wasm': 'application/wasm', '.gz': 'application/gzip', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.avif': 'image/avif', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.glb': 'model/gltf-binary' };

// O YouTube recusa embed vindo de um IP (erro 150), então a janela abre em "localhost".
// Escuta só no loopback (IPv4 e, se existir, IPv6), nunca na rede.
function serveFile(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const file = path.normalize(path.join(RENDERER, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!file.startsWith(RENDERER + path.sep) || !MIME[path.extname(file)]) return res.writeHead(404).end();
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)], 'Cache-Control': 'no-store' }).end(data);
  });
}
function listen(host) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(serveFile);
    server.once('error', reject);
    server.listen(UI_PORT, host, () => resolve(server));
  });
}
async function startUiServer() {
  await listen('127.0.0.1');
  await listen('::1').catch(() => {}); // máquina sem IPv6
}

let win;
let pickedSource = null; // { id, audio } escolhido no seletor de tela do app

// a janela abre do tamanho e no lugar em que foi fechada
const BOUNDS_FILE = path.join(app.getPath('userData'), 'window.json');
function savedBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(BOUNDS_FILE, 'utf8'));
    const { screen } = require('electron');
    // só usa se ainda couber em algum monitor (o monitor pode ter sido desligado)
    const visible = screen.getAllDisplays().some((d) => {
      const a = d.workArea;
      return b.x < a.x + a.width - 100 && b.x + b.width > a.x + 100 && b.y >= a.y - 10 && b.y < a.y + a.height - 100;
    });
    return visible ? b : null;
  } catch {
    return null;
  }
}
function keepBounds() {
  let t;
  const save = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (!win || win.isDestroyed() || win.isMinimized()) return;
      try {
        fs.writeFileSync(BOUNDS_FILE, JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized() }));
      } catch {}
    }, 400);
  };
  for (const ev of ['resize', 'move', 'maximize', 'unmaximize']) win.on(ev, save);
}

// ----- volume da música -----
// O player do YouTube nunca baixa de ~4% (mesmo no volume 0 sem mudo) e tem a curva dele. Aqui o app
// controla o volume do <video> dentro do player: o YouTube fica em 100 e o que sai é o valor dele
// vezes o nosso ganho. O YouTube continua lendo o volume que ele mesmo pôs (sem briga entre os dois).
let musicGain = 1;
const GAIN_JS = `(() => {
  if (!window.__rpgzitosSetGain) {
    const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume');
    const raw = new WeakMap();
    const clamp = (v) => Math.min(1, Math.max(0, v));
    window.__rpgzitosGain = 1;
    Object.defineProperty(HTMLMediaElement.prototype, 'volume', {
      configurable: true,
      get() { return raw.has(this) ? raw.get(this) : d.get.call(this); },
      set(v) { raw.set(this, v); d.set.call(this, clamp(v * window.__rpgzitosGain)); },
    });
    window.__rpgzitosSetGain = (g) => {
      window.__rpgzitosGain = g;
      document.querySelectorAll('video, audio').forEach((m) => {
        const r = raw.has(m) ? raw.get(m) : d.get.call(m);
        raw.set(m, r);
        d.set.call(m, clamp(r * g));
      });
    };
    // só o som importa: pede ao player a menor qualidade (144p), quase nada de vídeo para baixar e decodificar
    const low = () => {
      try {
        document.getElementById('movie_player')?.setPlaybackQualityRange?.('tiny', 'tiny');
      } catch {}
    };
    document.addEventListener('loadedmetadata', low, true);
    document.addEventListener('playing', low, true);
    low();
  }
  window.__rpgzitosSetGain(__GAIN__);
})()`;
function injectMusicGain(frame) {
  if (!frame || !/^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//.test(frame.url)) return;
  if (/[?&]rpgtela=1/.test(frame.url)) return; // vídeo que o Mestre mostrou na mesa: volume e qualidade normais
  frame.executeJavaScript(GAIN_JS.replace('__GAIN__', String(musicGain))).catch(() => {});
}
ipcMain.handle('music-gain', (e, g) => {
  musicGain = Math.min(1, Math.max(0, Number(g) || 0));
  for (const f of e.sender.mainFrame.framesInSubtree) injectMusicGain(f);
  return true;
});

const WEB_PREFS = {
  preload: path.join(__dirname, 'preload.js'),
  contextIsolation: true,
  sandbox: true,
  backgroundThrottling: false, // a call e a música continuam com a janela minimizada
  autoplayPolicy: 'no-user-gesture-required',
};
// links externos abrem no navegador; a página do app não sai do endereço local
function guardContents(wc) {
  wc.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e, url) => {
    if (!url.startsWith(`http://localhost:${UI_PORT}/`)) e.preventDefault();
  });
  wc.on('did-frame-finish-load', (e, isMain, pid, rid) => !isMain && injectMusicGain(webFrameMain.fromId(pid, rid)));
}
// manda para a página principal e para o servidor que está aberto por cima (se tiver)
function sendAll(ch, ...args) {
  win?.webContents.send(ch, ...args);
  if (visit && !visit.webContents.isDestroyed()) visit.webContents.send(ch, ...args);
}

// ----- ver outro servidor sem sair da call -----
// A página principal fica com a call (escondida, mas tocando). O outro servidor abre numa segunda página por
// cima, ocupando a janela toda. Voltar ao servidor da call fecha essa página.
let visit = null;
let visitHash = null;
let callState = null; // { hash, server, ch, muted, deaf, live, n } da página principal
let adopting = false;
function fitVisit() {
  if (!visit || !win) return;
  const [width, height] = win.getContentSize();
  visit.setBounds({ x: 0, y: 0, width, height });
}
function openVisit(hash) {
  if (!win || typeof hash !== 'string' || !/^[a-f0-9]{10,64}$/.test(hash)) return;
  visitHash = hash;
  const url = `http://localhost:${UI_PORT}/?visit=${hash}`;
  if (visit) return visit.webContents.loadURL(url);
  visit = new WebContentsView({ webPreferences: WEB_PREFS });
  visit.setBackgroundColor('#141619');
  guardContents(visit.webContents);
  win.contentView.addChildView(visit);
  fitVisit();
  visit.webContents.on('did-finish-load', applyZoom);
  visit.webContents.loadURL(url);
  visit.webContents.once('did-finish-load', () => visit?.webContents.focus());
}
function closeVisit() {
  adopting = false;
  if (!visit) return;
  const v = visit;
  visit = null;
  visitHash = null;
  win?.contentView.removeChildView(v);
  if (!v.webContents.isDestroyed()) v.webContents.close();
  win?.webContents.focus();
}
// a página principal passa a ser o servidor que estava por cima (a call acabou ou a pessoa entrou numa call de lá)
function adoptVisit() {
  if (!visit || adopting) return;
  adopting = true;
  win.webContents.once('did-finish-load', () => setTimeout(closeVisit, 400));
  win.webContents.send('call-cmd', 'adopt', visitHash);
}
ipcMain.on('visit', (e, cmd, arg) => {
  if (cmd === 'open') openVisit(arg);
  else if (cmd === 'back') closeVisit();
  else if (cmd === 'take') adoptVisit();
  else if (cmd === 'dms') (closeVisit(), win?.webContents.send('call-cmd', 'dms'));
  else if (['mute', 'deafen', 'leave'].includes(cmd)) win?.webContents.send('call-cmd', cmd);
});
ipcMain.on('call-state', (e, st) => {
  if (!win || e.sender !== win.webContents) return;
  callState = st && typeof st === 'object' ? st : null;
  if (visit && !visit.webContents.isDestroyed()) visit.webContents.send('call-state', callState);
  if (!callState && visit && !adopting) adoptVisit();
});
ipcMain.handle('call-state', () => callState);

// ----- tamanho da interface -----
// O layout foi feito para 1920x1080. Em telas menores (ou notebook com escala de 125%/150% no Windows) tudo
// ficava grande demais: no automático, a interface encolhe na proporção da área útil do monitor.
function autoScale() {
  const { screen } = require('electron');
  const d = win ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  const { width, height } = d.workAreaSize;
  const z = Math.min(width / 1600, height / 900, 1);
  return Math.max(0.7, Math.round(z * 20) / 20);
}
const uiZoom = () => prefs().uiScale || autoScale();
function applyZoom() {
  const z = uiZoom();
  for (const wc of [win?.webContents, visit?.webContents]) if (wc && !wc.isDestroyed()) wc.setZoomFactor(z);
}

function createWindow() {
  const saved = savedBounds();
  // janela nova não pode ser maior que a tela (em 1366x768 o tamanho padrão passava da barra de tarefas)
  const wa = require('electron').screen.getPrimaryDisplay().workAreaSize;
  const defW = Math.min(1320, wa.width - 40);
  const defH = Math.min(820, wa.height - 40);
  win = new BrowserWindow({
    width: saved?.width || defW,
    height: saved?.height || defH,
    ...(saved ? { x: saved.x, y: saved.y } : {}),
    minWidth: 900,
    minHeight: 560,
    frame: false,
    backgroundColor: '#141619',
    title: 'RPGzitos',
    icon: path.join(__dirname, 'renderer', 'icon.png'),
    show: false,
    webPreferences: WEB_PREFS,
  });
  win.on('resize', fitVisit);
  // mudou de monitor ou a resolução mudou: recalcula o tamanho automático
  win.on('moved', applyZoom);
  win.webContents.on('did-finish-load', applyZoom);
  require('electron').screen.on('display-metrics-changed', applyZoom);
  if (saved?.maximized) win.maximize();
  keepBounds();
  win.loadURL(`http://localhost:${UI_PORT}/`);
  // aberto pelo "iniciar com o Windows": fica só na bandeja
  win.once('ready-to-show', () => !(process.argv.includes('--hidden') && prefs().tray) && win.show());
  // com a bandeja ligada, o X só esconde a janela (a call e a música continuam)
  win.on('close', (e) => {
    if (quitting || !prefs().tray) return;
    e.preventDefault();
    win.hide();
  });
  win.on('maximize', () => (sendAll('maximized', true), fitVisit()));
  win.on('unmaximize', () => (sendAll('maximized', false), fitVisit()));
  win.on('focus', () => win.flashFrame(false));
  guardContents(win.webContents);
}

// ----- convite por link: rpgzitos://join/CODIGO -----
// A página do convite (GitHub Pages) abre esse endereço; o Windows chama o app com ele nos argumentos.
const PROTOCOL = 'rpgzitos';
// só o app instalado se registra (o instalador também registra); o modo de desenvolvimento não toma o lugar dele
if (app.isPackaged) app.setAsDefaultProtocolClient(PROTOCOL);
let pendingInvite = null;
function inviteFrom(argv) {
  const url = argv.find((a) => String(a).toLowerCase().startsWith(PROTOCOL + '://'));
  const m = url && decodeURIComponent(url).match(/join\/?([A-Za-z0-9-]{16,60})/);
  return m ? m[1] : null;
}
function deliverInvite(code) {
  if (!code) return;
  pendingInvite = code;
  if (win && !win.webContents.isLoading()) win.webContents.send('invite', code);
}
deliverInvite(inviteFrom(process.argv));
ipcMain.handle('take-invite', () => {
  const code = pendingInvite;
  pendingInvite = null;
  return code;
});

app.on('second-instance', (e, argv) => {
  if (!win) return;
  showWindow();
  deliverInvite(inviteFrom(argv));
});

// sem isto o Windows não mostra as notificações do app instalado (tem que ser o mesmo appId do instalador)
if (process.platform === 'win32' && app.isPackaged) app.setAppUserModelId('app.rpgzitos');

app.whenReady().then(async () => {
  setTimeout(() => hwInfo().catch(() => {}), 1200); // com a janela já aberta; a reabertura (se precisar) acontece antes de entrar na call
  const allowed = new Set(['media', 'display-capture', 'notifications', 'clipboard-sanitized-write', 'fullscreen', 'persistent-storage']);
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(allowed.has(permission)));
  session.defaultSession.setPermissionCheckHandler((wc, permission) => allowed.has(permission));

  // getDisplayMedia() usa a fonte escolhida no seletor de tela do app
  session.defaultSession.setDisplayMediaRequestHandler(async (request, cb) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ['screen', 'window'] });
      const source = sources.find((s) => s.id === pickedSource?.id);
      if (!source) return cb({});
      cb(pickedSource.audio ? { video: source, audio: 'loopback' } : { video: source });
    } catch {
      cb({});
    }
  });

  try {
    await startUiServer();
  } catch (err) {
    console.error(`Não consegui abrir a porta ${UI_PORT}:`, err.message);
    app.quit();
    return;
  }
  createWindow();
});

app.on('window-all-closed', () => app.quit());

// ----- atualização pelas Releases do GitHub (só no app instalado) -----
// Procura ao abrir o app e a cada 6 horas. Achou: só avisa (botão "Atualizar" na barra de título). Baixa quando
// a pessoa clica e instala quando ela clicar em "Reiniciar". Nada de travar a tela ou reiniciar sozinho.
let updateReady = null;
let updateAvail = null;
let updater = null;
let checking = null;
let downloading = null;
function setupAutoUpdate() {
  if (!app.isPackaged) return;
  const { autoUpdater } = require('electron-updater');
  updater = autoUpdater;
  autoUpdater.autoDownload = false; // só baixa quando a pessoa clicar em "Atualizar"
  autoUpdater.autoInstallOnAppQuit = false; // só instala quando a pessoa clicar em reiniciar
  autoUpdater.on('update-available', (info) => {
    updateAvail = info.version;
    sendAll('update-available', info.version);
  });
  autoUpdater.on('download-progress', (p) => sendAll('update-progress', Math.round(p.percent)));
  autoUpdater.on('update-downloaded', (info) => {
    updateReady = info.version;
    sendAll('update-ready', info.version);
  });
  autoUpdater.on('error', (err) => {
    console.warn('atualização:', err?.message);
    sendAll('update-error', String(err?.message || err));
  });
  // ao abrir o app: versão nova é obrigatória. Baixa sozinho e, terminando, o app reinicia já atualizado
  // (o renderer instala ao receber "update-ready"). Durante o uso, a cada 15 min, só avisa.
  setTimeout(
    () =>
      checkForUpdates()
        .then((r) => {
          if (r.status !== 'available') return;
          sendAll('update-forced', r.version);
          downloading ||= updater.downloadUpdate().finally(() => (downloading = null));
          return downloading;
        })
        .catch(() => {}),
    4000,
  );
  setInterval(() => checkForUpdates().catch(() => {}), 15 * 60e3); // procura versão nova a cada 15 min (só avisa, não baixa)
}
// resposta: { status: 'dev' | 'latest' | 'downloading' | 'ready', version }
async function checkForUpdates() {
  if (!updater) return { status: 'dev', version: app.getVersion() };
  if (updateReady) return { status: 'ready', version: updateReady };
  checking ||= updater.checkForUpdates().finally(() => (checking = null));
  const res = await checking;
  const next = res?.isUpdateAvailable ? res.updateInfo?.version : null;
  if (updateReady) return { status: 'ready', version: updateReady };
  return next ? { status: 'available', version: next } : { status: 'latest', version: app.getVersion() };
}
ipcMain.handle('download-update', async () => {
  if (!updater) return false;
  if (updateReady) return true;
  downloading ||= updater.downloadUpdate().finally(() => (downloading = null));
  await downloading;
  return true;
});
app.whenReady().then(setupAutoUpdate);
// ----- atividade ("Jogando X" e rich presence dos jogos): activity.js -----
let activity = null;
app.whenReady().then(() => {
  activity = require('./activity')({ userData: app.getPath('userData'), send: (a) => sendAll('activity', a) });
});
ipcMain.handle('activity-config', (e, cfg) => activity?.config(cfg) ?? null);
ipcMain.handle('activity-now', () => activity?.current() ?? null);
app.on('will-quit', () => activity?.stop());
ipcMain.handle('clock-offset', () => require('./clock')());
// ----- cópia de segurança dos servidores: backup.js -----
const backup = require('./backup')(path.join(app.getPath('userData'), 'servidores'));
ipcMain.handle('backup-load', (e, hash) => backup.load(String(hash)));
ipcMain.handle('backup-save', (e, hash, json) => backup.save(String(hash), json));
ipcMain.handle('backup-drop', (e, hash) => backup.drop(String(hash)));
ipcMain.handle('check-update', async () => {
  try {
    return await checkForUpdates();
  } catch (err) {
    throw new Error('Não consegui falar com o GitHub: ' + (err?.message || err));
  }
});
ipcMain.on('install-update', () => {
  quitting = true;
  updater?.quitAndInstall(true, true);
});
ipcMain.handle('app-info', () => ({ version: app.getVersion(), updateReady, updateAvail, google: !!oauthConfig(), prefs: prefs(), zoom: uiZoom() }));

// ----- bandeja, atalhos globais e iniciar com o Windows -----
const { Tray, Menu, globalShortcut, nativeImage } = require('electron');
const PREFS_FILE = path.join(app.getPath('userData'), 'desktop-prefs.json');
const PREF_DEFAULTS = { tray: true, hotkeys: true, autostart: false, uiScale: 0, gpu: true };
let prefsCache = null;
function prefs() {
  if (!prefsCache) {
    try {
      prefsCache = { ...PREF_DEFAULTS, ...JSON.parse(fs.readFileSync(PREFS_FILE, 'utf8')) };
    } catch {
      prefsCache = { ...PREF_DEFAULTS };
    }
    // a aceleração voltou a ser o padrão: liga uma vez para quem tinha ficado desligado pelo padrão antigo
    if (!(prefsCache.gpuV >= 1)) {
      prefsCache.gpu = true;
      prefsCache.gpuV = 1;
      try {
        fs.writeFileSync(PREFS_FILE, JSON.stringify(prefsCache));
      } catch {}
    }
  }
  return prefsCache;
}
// Aceleração por placa de vídeo: ligada por padrão; desligada economiza ~300 MB parado e ~600 MB assistindo live.
// Ligada, a placa codifica e decodifica as lives e o processador fica livre para o jogo. Muda reiniciando o app.
if (!prefs().gpu) app.disableHardwareAcceleration();
let quitting = false;
let tray = null;
const HOTKEYS = { 'CommandOrControl+Shift+M': 'mute', 'CommandOrControl+Shift+D': 'deafen' };

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}
function applyPrefs() {
  const p = prefs();
  globalShortcut.unregisterAll();
  if (p.hotkeys) for (const [accel, action] of Object.entries(HOTKEYS)) globalShortcut.register(accel, () => win?.webContents.send('hotkey', action));
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!p.autostart, args: ['--hidden'] });
  if (p.tray && !tray) {
    tray = new Tray(nativeImage.createFromBuffer(fs.readFileSync(path.join(__dirname, 'renderer', 'icon.png'))).resize({ width: 16, height: 16 }));
    tray.setToolTip('RPGzitos');
    tray.on('click', showWindow);
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: 'Abrir RPGzitos', click: showWindow },
        { type: 'separator' },
        { label: 'Mutar / desmutar microfone', click: () => win?.webContents.send('hotkey', 'mute') },
        { label: 'Ensurdecer / voltar a ouvir', click: () => win?.webContents.send('hotkey', 'deafen') },
        { label: 'Procurar atualizações', click: () => (showWindow(), win?.webContents.send('hotkey', 'check-update')) },
        { type: 'separator' },
        {
          label: 'Sair',
          click: () => {
            quitting = true;
            app.quit();
          },
        },
      ]),
    );
  } else if (!p.tray && tray) {
    tray.destroy();
    tray = null;
  }
}
ipcMain.handle('set-prefs', (e, next) => {
  const p = prefs();
  for (const k of Object.keys(PREF_DEFAULTS)) if (typeof next?.[k] === 'boolean' && typeof PREF_DEFAULTS[k] === 'boolean') p[k] = next[k];
  if (typeof next?.uiScale === 'number') p.uiScale = next.uiScale === 0 ? 0 : Math.min(1.5, Math.max(0.6, next.uiScale));
  applyZoom();
  try {
    fs.writeFileSync(PREFS_FILE, JSON.stringify(p));
  } catch {}
  applyPrefs();
  return p;
});
app.whenReady().then(applyPrefs);
app.on('before-quit', () => (quitting = true));
app.on('will-quit', () => globalShortcut.unregisterAll());

ipcMain.handle('sources', async () => {
  const sources = await desktopCapturer.getSources({
    types: ['screen', 'window'],
    thumbnailSize: { width: 320, height: 180 },
    fetchWindowIcons: true,
  });
  return sources
    .filter((s) => s.name !== 'RPGzitos')
    .map((s) => ({
      id: s.id,
      name: s.name,
      screen: s.id.startsWith('screen:'),
      thumb: s.thumbnail.toDataURL(),
      icon: s.appIcon && !s.appIcon.isEmpty() ? s.appIcon.toDataURL() : null,
    }));
});

// lista leve (sem miniaturas) para a stream seguir o jogo: cliente do LoL <-> partida
ipcMain.handle('windows', async () => {
  const sources = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 0, height: 0 } });
  return sources.map((s) => ({ id: s.id, name: s.name }));
});

ipcMain.handle('pick', (e, id, audio) => {
  pickedSource = { id, audio: !!audio };
});

// ----- som da stream separado por programa (bin/rpgzitos-sysaudio.exe, fonte em native/sysaudio.cpp) -----
// Janela: só o som do programa dela. Tela inteira: tudo menos o app e os programas de chamada (Discord...),
// senão quem assiste ouve a própria voz de volta. Manda float32 estéreo 48 kHz para a página.
const sysAudio = new Map(); // token -> processo
let sysAudioSeq = 0;
const SYSAUDIO_EXE = app.isPackaged
  ? path.join(process.resourcesPath, 'bin', 'rpgzitos-sysaudio.exe')
  : path.join(__dirname, 'bin', 'rpgzitos-sysaudio.exe');
ipcMain.handle('sysaudio-start', (e, sourceId) => {
  if (process.platform !== 'win32' || !fs.existsSync(SYSAUDIO_EXE)) return null;
  const m = /^(window|screen):(\d+)/.exec(String(sourceId));
  if (!m) return null;
  const token = ++sysAudioSeq;
  const wc = e.sender;
  const child = require('child_process').spawn(SYSAUDIO_EXE, [m[1], m[1] === 'window' ? m[2] : '0', String(process.pid)], {
    windowsHide: true,
  });
  sysAudio.set(token, child);
  let rest = Buffer.alloc(0);
  child.stdout.on('data', (b) => {
    if (rest.length) b = Buffer.concat([rest, b]);
    const whole = b.length - (b.length % 8); // quadros inteiros (2 canais x 4 bytes)
    rest = b.subarray(whole);
    if (whole && !wc.isDestroyed()) wc.send('sysaudio', token, b.subarray(0, whole));
  });
  return new Promise((resolve) => {
    let log = '';
    let settled = false;
    // só a primeira resposta vale: o aviso de "não abriu em 8 s" matava a captura que já estava funcionando
    // (a stream ficava muda depois de 8 segundos)
    const done = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok ? token : null);
      if (!ok) stopSysAudio(token);
    };
    const timer = setTimeout(() => done(false), 8000);
    child.stderr.on('data', (d) => {
      log += d;
      if (/^ok$/m.test(log)) done(true);
    });
    child.on('error', () => done(false));
    child.on('exit', (code) => {
      sysAudio.delete(token);
      if (!/^ok$/m.test(log)) {
        console.warn('sysaudio:', code, log.trim());
        done(false);
      } else if (!wc.isDestroyed()) wc.send('sysaudio-end', token);
    });
  });
});
function stopSysAudio(token) {
  const child = sysAudio.get(token);
  if (!child) return;
  sysAudio.delete(token);
  child.stdin.end(); // ele sai sozinho quando o stdin fecha
  setTimeout(() => child.exitCode == null && child.kill(), 1500);
}
ipcMain.on('sysaudio-stop', (e, token) => stopSysAudio(token));

// aperte para falar (como no TeamSpeak): o mesmo programa olha a tecla mesmo com o jogo em foco
let pttProc = null;
function setPtt(wc, vk) {
  if (pttProc) {
    pttProc.stdin.end();
    const old = pttProc;
    setTimeout(() => old.exitCode == null && old.kill(), 1500);
    pttProc = null;
  }
  vk = Number(vk) | 0;
  if (!vk || vk > 255 || process.platform !== 'win32' || !fs.existsSync(SYSAUDIO_EXE)) return false;
  const child = require('child_process').spawn(SYSAUDIO_EXE, ['keys', String(vk)], { windowsHide: true });
  pttProc = child;
  let line = '';
  child.stdout.on('data', (b) => {
    line += b;
    let i;
    while ((i = line.indexOf('\n')) >= 0) {
      const s = line.slice(0, i).trim();
      line = line.slice(i + 1);
      if (!wc.isDestroyed()) wc.send('ptt', s === 'd');
    }
  });
  child.on('exit', () => pttProc === child && (pttProc = null));
  return true;
}
ipcMain.handle('ptt-set', (e, vk) => setPtt(e.sender, vk));
app.on('will-quit', () => {
  [...sysAudio.keys()].forEach(stopSysAudio);
  pttProc?.kill();
});

// Busca no YouTube Music (sem chave de API) pela mesma interface que o site usa
let innertube = null;
function ytClient() {
  innertube ||= import('youtubei.js')
    .then(({ Innertube }) => Innertube.create({ retrieve_player: false, generate_session_locally: true, lang: 'pt', location: 'BR' }))
    .catch((err) => {
      innertube = null;
      throw err;
    });
  return innertube;
}
const yt = require('./yt');
ipcMain.handle('yt-search', async (e, query) => yt.search(await ytClient(), query));
ipcMain.handle('yt-related', async (e, id) => yt.related(await ytClient(), id));
// links do Spotify, Deezer e playlists do YouTube (links.js): lê as músicas e acha cada uma no YouTube Music
const links = require('./links');
const WEB_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
async function webGet(url) {
  if (!/^https:\/\//.test(url)) throw new Error('link inválido');
  const r = await fetch(url, { headers: { 'User-Agent': WEB_UA, 'Accept-Language': 'pt-BR,pt;q=0.9' }, signal: AbortSignal.timeout(15000) });
  return { url: r.url, text: await r.text() };
}
// API do Discord com o token de um bot (para importar o histórico). O token fica só na memória do app enquanto
// importa; só estes pedidos de leitura passam. RPGZITOS_DC_API troca o endereço para testar (só fora do app instalado).
const DC_API = (!app.isPackaged && process.env.RPGZITOS_DC_API) || 'https://discord.com/api/v10';
const DC_PATH = /^\/(users\/@me|users\/@me\/guilds|guilds\/\d{1,25}\/(channels|roles)|channels\/\d{1,25}\/messages\?limit=100(&before=\d{1,25})?)$/;
const DC_UA = 'DiscordBot (https://github.com/Zhitos/rpgzitos-app, 2.8)';
ipcMain.handle('discord-api', async (e, token, p) => {
  token = String(token || '').trim();
  if (token.length < 20 || token.length > 200 || /\s/.test(token)) throw new Error('Esse token não parece um token de bot.');
  if (!DC_PATH.test(String(p))) throw new Error('Pedido inválido');
  for (let tries = 0; tries < 8; tries++) {
    const r = await fetch(DC_API + p, { headers: { Authorization: 'Bot ' + token, 'User-Agent': DC_UA }, signal: AbortSignal.timeout(20000) });
    if (r.status === 429) {
      // o Discord pede para esperar: espera o tempo que ele disse e tenta de novo
      const j = await r.json().catch(() => ({}));
      await new Promise((ok) => setTimeout(ok, Math.min(15000, (Number(j.retry_after) || 1) * 1000 + 150)));
      continue;
    }
    if (r.status === 401) throw new Error('O Discord recusou o token. Confira se copiou o token do bot (Bot → Reset Token).');
    if (r.status === 403) throw new Error('O bot não tem acesso a isso. Ele precisa de "View Channels" e "Read Message History".');
    if (!r.ok) throw new Error('O Discord respondeu ' + r.status);
    return r.json();
  }
  throw new Error('O Discord pediu para esperar demais. Tente de novo daqui a pouco.');
});
// anexos das mensagens (o link do Discord expira, então a cópia fica no rpgzitos). Até 8 MB.
ipcMain.handle('discord-file', async (e, url) => {
  let u;
  try {
    u = new URL(String(url));
  } catch {
    return null;
  }
  const mock = !app.isPackaged && process.env.RPGZITOS_DC_API && u.origin === new URL(process.env.RPGZITOS_DC_API).origin;
  if (!mock && (u.protocol !== 'https:' || !/^(cdn\.discordapp\.com|media\.discordapp\.net)$/.test(u.hostname))) return null;
  try {
    const r = await fetch(u, { headers: { 'User-Agent': DC_UA }, signal: AbortSignal.timeout(30000) });
    if (!r.ok || Number(r.headers.get('content-length') || 0) > 8e6) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length > 8e6 ? null : { data: buf, type: r.headers.get('content-type') || '' };
  } catch {
    return null;
  }
});
// modelo de servidor do Discord (público, sem login): nome, categorias, canais e cargos
ipcMain.handle('discord-template', async (e, code) => {
  if (!/^[A-Za-z0-9-]{2,40}$/.test(String(code))) throw new Error('Link de modelo inválido');
  const r = await fetch('https://discord.com/api/v10/guilds/templates/' + code, { headers: { 'User-Agent': 'RPGzitos (https://github.com/Zhitos/rpgzitos-app)' }, signal: AbortSignal.timeout(15000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('O Discord respondeu ' + r.status);
  return r.json();
});
ipcMain.handle('music-link', async (e, url) => links.readLink(webGet, await ytClient(), String(url).slice(0, 500)));
// prévia de link no chat (título, descrição, imagem): sem cookies, 5 s e no máximo 512 KB por página
const preview = require('./preview');
const previewCache = new Map();
async function previewGet(url) {
  const r = await fetch(url, { headers: { 'User-Agent': WEB_UA, 'Accept-Language': 'pt-BR,pt;q=0.9', Accept: 'text/html,*/*;q=0.5' }, signal: AbortSignal.timeout(5000), redirect: 'follow' });
  const type = r.headers.get('content-type') || '';
  if (/json/i.test(type)) return { url: r.url, type, text: (await r.text()).slice(0, 64 * 1024) }; // oEmbed
  if (!/html/i.test(type)) {
    r.body?.cancel().catch(() => {});
    return { url: r.url, type, text: '' };
  }
  // lê só o começo da página (as tags ficam no <head>)
  const reader = r.body.getReader();
  const chunks = [];
  let size = 0;
  while (size < 512 * 1024) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  return { url: r.url, type, text: Buffer.concat(chunks).toString('utf8') };
}
ipcMain.handle('link-preview', async (e, url) => {
  const key = String(url).slice(0, 800);
  if (!previewCache.has(key)) {
    previewCache.set(key, preview.linkPreview(previewGet, key).catch(() => null));
    if (previewCache.size > 300) previewCache.delete(previewCache.keys().next().value);
  }
  return previewCache.get(key);
});
ipcMain.handle('music-match', async (e, t) => links.matchTrack(await ytClient(), yt.search, { title: String(t?.title || ''), artist: String(t?.artist || ''), dur: Number(t?.dur) || 0 }));

// ----- login com Google (OAuth para apps de desktop: navegador + retorno em 127.0.0.1 + PKCE) -----
// O ID e o "segredo" do cliente vêm de oauth.json (gerado pelo workflow a partir dos secrets do GitHub)
// ou das variáveis GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET. Em app de desktop o Google não trata o segredo como sigiloso.
const crypto = require('crypto');
function oauthConfig() {
  let file = {};
  try {
    file = JSON.parse(fs.readFileSync(path.join(__dirname, 'oauth.json'), 'utf8'));
  } catch {}
  // valores colados no GitHub costumam vir com espaço ou quebra de linha no fim
  const id = String(process.env.GOOGLE_CLIENT_ID || file.clientId || '').trim();
  const secret = String(process.env.GOOGLE_CLIENT_SECRET || file.clientSecret || '').trim();
  return id && secret ? { id, secret } : null;
}
const b64url = (buf) => buf.toString('base64url');
const nonceFor = (uid) => crypto.createHash('sha256').update('rpgzitos-google:' + uid).digest('hex');
const jwtPart = (token, i) => JSON.parse(Buffer.from(String(token).split('.')[i] || '', 'base64url').toString('utf8'));

const DONE_PAGE = (ok) =>
  `<!doctype html><meta charset="utf-8"><title>RPGzitos</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#141619;color:#e4e6ea;font:16px 'Segoe UI',sans-serif"><div style="text-align:center"><h2>${
    ok ? 'Pronto! Pode voltar para o RPGzitos.' : 'O login não deu certo.'
  }</h2><p style="color:#8b929c">Você já pode fechar esta aba.</p></div>`;

let loginInProgress = null;
ipcMain.handle('google-login', (e, uid) => {
  const cfg = oauthConfig();
  if (!cfg) throw new Error('O login com Google não foi configurado nesta versão do app.');
  loginInProgress?.cancel();
  return new Promise((resolve, reject) => {
    const verifier = b64url(crypto.randomBytes(48));
    const state = b64url(crypto.randomBytes(16));
    let redirect;
    const finish = (err, val) => {
      clearTimeout(timer);
      server.close();
      loginInProgress = null;
      win?.show();
      win?.focus();
      err ? reject(err) : resolve(val);
    };
    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, redirect);
      if (url.pathname !== '/') return res.writeHead(404).end();
      const code = url.searchParams.get('code');
      if (url.searchParams.get('state') !== state || !code) {
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' }).end(DONE_PAGE(false));
        return finish(new Error(url.searchParams.get('error') === 'access_denied' ? 'Login cancelado.' : 'Resposta inválida do Google.'));
      }
      try {
        const r = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ code, client_id: cfg.id, client_secret: cfg.secret, redirect_uri: redirect, grant_type: 'authorization_code', code_verifier: verifier }),
        });
        const tok = await r.json();
        if (!tok.id_token) throw new Error(tok.error_description || tok.error || 'O Google não devolveu o login.');
        // veio direto do Google por HTTPS, então dá para ler sem verificar a assinatura aqui
        const p = jwtPart(tok.id_token, 1);
        if (p.nonce !== nonceFor(uid)) throw new Error('Resposta inválida do Google.');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(DONE_PAGE(true));
        finish(null, { idToken: tok.id_token, sub: p.sub, email: p.email, name: p.given_name || p.name || '', picture: p.picture || '' });
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' }).end(DONE_PAGE(false));
        finish(err);
      }
    });
    const timer = setTimeout(() => finish(new Error('O login demorou demais. Tente de novo.')), 5 * 60 * 1000);
    loginInProgress = { cancel: () => finish(new Error('Login cancelado.')) };
    server.listen(0, '127.0.0.1', () => {
      redirect = `http://127.0.0.1:${server.address().port}`;
      const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      auth.search = new URLSearchParams({
        client_id: cfg.id,
        redirect_uri: redirect,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        nonce: nonceFor(uid),
        code_challenge: b64url(crypto.createHash('sha256').update(verifier).digest()),
        code_challenge_method: 'S256',
        prompt: 'select_account',
      });
      shell.openExternal(auth.toString());
    });
  });
});
ipcMain.on('google-cancel', () => loginInProgress?.cancel());

// Confere o login que um amigo mandou: assinatura do Google, feito para este app e ligado ao ID dele no grupo.
let googleKeys = null;
async function googleKey(kid) {
  if (!googleKeys || Date.now() - googleKeys.at > 6 * 3600_000 || !googleKeys.keys[kid]) {
    const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
    const { keys } = await r.json();
    googleKeys = { at: Date.now(), keys: Object.fromEntries(keys.map((k) => [k.kid, crypto.createPublicKey({ key: k, format: 'jwk' })])) };
  }
  return googleKeys.keys[kid];
}
const verified = new Map(); // token -> resultado
ipcMain.handle('google-verify', async (e, token, uid) => {
  const cfg = oauthConfig();
  if (!cfg || typeof token !== 'string' || token.length > 4096 || typeof uid !== 'string') return null;
  const cacheKey = token + '|' + uid;
  if (verified.has(cacheKey)) return verified.get(cacheKey);
  let out = null;
  try {
    const [h, p, s] = token.split('.');
    const head = jwtPart(token, 0);
    const body = jwtPart(token, 1);
    const key = head.alg === 'RS256' && (await googleKey(head.kid));
    const okSig = key && crypto.verify('RSA-SHA256', Buffer.from(h + '.' + p), key, Buffer.from(s, 'base64url'));
    // o vencimento (1 h) é ignorado: o token serve como "carteirinha" assinada pelo Google
    if (okSig && body.aud === cfg.id && /^(https:\/\/)?accounts\.google\.com$/.test(body.iss) && body.nonce === nonceFor(uid)) {
      out = { sub: body.sub, email: body.email, picture: /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(body.picture || '') ? body.picture : '' };
    }
  } catch {}
  if (verified.size > 500) verified.clear();
  verified.set(cacheKey, out);
  return out;
});

const studio = require('./studio');
ipcMain.handle('studio', () => studio.abrirStudio({ existe: fs.existsSync, abrir: (p) => shell.openPath(p), buscar: (url) => fetch(url, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'RPGzitos' }, signal: AbortSignal.timeout(10000) }) }));

ipcMain.on('open-external', (e, url) => {
  if (/^https:\/\//.test(url)) shell.openExternal(url);
});

ipcMain.on('win', (e, cmd) => {
  if (!win) return;
  if (cmd === 'show') {
    // clique num aviso: se ele é da página de baixo, o servidor aberto por cima sai da frente
    if (visit && e.sender === win.webContents) closeVisit();
    showWindow();
  } else if (cmd === 'min') win.minimize();
  else if (cmd === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (cmd === 'close') win.close();
  else if (cmd === 'relaunch') {
    quitting = true;
    app.relaunch();
    app.exit(0);
  }
  else if (cmd === 'quit') {
    quitting = true;
    app.quit();
  }
});

ipcMain.on('flash', () => {
  if (win && !win.isFocused()) win.flashFrame(true);
});
