// RPGzitos Studio no PC: abre a tela do Studio, instala a IA local e conversa com ela. Aplicativo separado do RPGzitos,
// com pasta, instalador e atualização próprios.
import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, powerSaveBlocker, session, shell } from 'electron';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import electronUpdater from 'electron-updater';
import { ia as IA, voz as VOZ, video as VIDEO } from './versao.json';
import { listarTreinos, conferirTreino, copiarTreino } from './treinos.js';

const WIN = process.platform === 'win32';
app.setName('RPGzitos Studio');
// nada do Studio cai na pasta do RPGzitos; os modelos são grandes, então não vão para a pasta que o Windows sincroniza
app.setPath('userData', process.env.STUDIO_DADOS || path.join(process.env.LOCALAPPDATA || app.getPath('appData'), 'RPGzitos Studio'));
const DADOS = app.getPath('userData'), CONFIG = path.join(DADOS, 'studio.json');
const RECURSOS = app.isPackaged ? process.resourcesPath : path.join(__dirname, 'recursos');
const VERSAO_IA = IA.versao; // mude em versao.json quando os pacotes mudarem: o app pede para instalar de novo
const ERRO = (t) => Object.assign(new Error(t), { limpo: true });

let config = {};
try { config = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch { /* primeira vez */ }
const guardarConfig = () => { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(CONFIG, JSON.stringify(config)); };
const pastaIA = () => config.pasta || path.join(DADOS, 'ia');
const python = () => process.env.STUDIO_PYTHON || path.join(pastaIA(), 'python-ia', WIN ? 'Scripts/python.exe' : 'bin/python');
const marca = () => path.join(pastaIA(), 'instalado.txt');
const instalado = () => { try { return !!process.env.STUDIO_PYTHON || (fs.readFileSync(marca(), 'utf8') === VERSAO_IA && fs.existsSync(python())); } catch { return false; } };

let janela, ocupado = '', pastaSons = '';
const contar = (t, v) => { if (janela && !janela.isDestroyed()) { janela.webContents.send('passo', t, v); janela.setProgressBar(v > 0 && v < 1 ? v : 2); } };
// uma imagem do lote ficou pronta: vai logo para a tela, que guarda na missão
let entregas = [];
const entregar = (f) => entregas.push(fsp.readFile(f.arquivo).then((b) => { if (janela && !janela.isDestroyed()) janela.webContents.send('feita', f.chave, b); }));
const registro = () => fs.openSync(path.join(DADOS, 'ia.log'), 'a');

// ------------------------------------------------------------ processos da IA
const matar = (p) => { if (!p || p.exitCode != null) return; if (WIN) spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }); else p.kill('SIGKILL'); };
// a voz tem o próprio Python: a biblioteca dela pede outra versão das peças
const pythonVoz = () => process.env.STUDIO_PYTHON_VOZ || path.join(pastaIA(), 'python-voz', WIN ? 'Scripts/python.exe' : 'bin/python'), marcaVoz = () => path.join(pastaIA(), 'voz.txt');
const temVoz = () => { try { return !!process.env.STUDIO_PYTHON_VOZ || (fs.readFileSync(marcaVoz(), 'utf8') === VOZ.versao && fs.existsSync(pythonVoz())); } catch { return false; } };
// quem monta o vídeo é um pacote pequeno, baixado na primeira animação
const marcaVideo = () => path.join(pastaIA(), 'video.txt');
const temVideo = () => { try { return !!process.env.STUDIO_PYTHON || fs.readFileSync(marcaVideo(), 'utf8') === VIDEO.versao; } catch { return false; } };
const temAnimacao = () => ['Wan2.2-I2V-A14B-Diffusers', 'Wan2.2-Distill-Models'].every((m) => fs.existsSync(path.join(pastaIA(), 'modelos', m, 'completo')));
let uso = null, ia = null, qualIA = '', pedido = null, descanso, instalador = null, numero = 0;

function ligar(qual) {
  if (ia && qualIA !== qual) { matar(ia); ia = null; } // uma de cada vez: a memória da placa é uma só
  if (ia) return;
  qualIA = qual;
  const log = registro();
  const p = spawn(qual === 'voz' ? pythonVoz() : python(), ['-I', '-u', path.join(RECURSOS, qual === 'voz' ? 'motor_voz.py' : 'motor.py'), pastaIA()], { windowsHide: true, stdio: ['pipe', 'pipe', log], env: { ...process.env, PYTHONUTF8: '1', HF_HUB_DISABLE_TELEMETRY: '1', HF_HOME: path.join(pastaIA(), 'hf'), PYTORCH_CUDA_ALLOC_CONF: 'expandable_segments:True' } });
  fs.closeSync(log);
  ia = p;
  const caiu = () => { if (ia === p) ia = null; if (pedido?.p === p) { const q = pedido; pedido = null; if (q.parado) q.sim(null); else q.nao(ERRO('A IA fechou no meio do trabalho. Tente de novo; se repetir, feche outros programas e abra o Studio outra vez.')); } };
  p.on('error', caiu); p.on('exit', caiu); p.stdin.on('error', () => {});
  createInterface({ input: p.stdout }).on('line', (l) => {
    let r; try { r = JSON.parse(l); } catch { return; }
    if (!pedido || r.id !== pedido.id) return;
    if (r.uso) uso = r.uso;
    if (r.feita) entregar(r.feita);
    if (r.passo) return contar(r.passo, r.v);
    const q = pedido; pedido = null;
    if (r.parado && ia === p) { ia = null; p.stdin.end(); } // recomeça limpa no próximo pedido
    if (r.erro) q.nao(ERRO(r.erro)); else q.sim(r.parado ? null : r.ok);
  });
}
// parada, a IA fecha depois de 5 minutos: a memória da placa volta para os jogos
const cochilar = () => { clearTimeout(descanso); descanso = setTimeout(() => { if (!pedido) { matar(ia); ia = null; } }, 300000); };
function pedir(acao, dados = {}) {
  if (pedido) return Promise.reject(ERRO('A IA já está trabalhando. Espere terminar.'));
  clearTimeout(descanso); ligar(acao === 'falar' ? 'voz' : 'arte');
  return new Promise((sim, nao) => { const id = ++numero; pedido = { id, acao, sim, nao, p: ia }; ia.stdin.write(JSON.stringify({ id, acao, ...dados }) + '\n'); }).finally(cochilar);
}
async function trabalhar(nome, fn) {
  if (ocupado) throw ERRO(`Espere terminar: ${ocupado}.`);
  ocupado = nome; const luz = powerSaveBlocker.start('prevent-app-suspension');
  try { return await fn(); } finally { ocupado = ''; powerSaveBlocker.stop(luz); if (janela && !janela.isDestroyed()) janela.setProgressBar(-1); }
}

// ------------------------------------------------------------ instalação
const livre = async (d) => { for (let p = d; ; p = path.dirname(p)) { try { const s = await fsp.statfs(p); return s.bavail * s.bsize / 1024 ** 3; } catch { if (p === path.dirname(p)) return 0; } } };
function rodarUv(args, texto, de, ate) {
  const raiz = pastaIA();
  return new Promise((sim, nao) => {
    const p = instalador = spawn(path.join(RECURSOS, WIN ? 'uv.exe' : 'uv'), args, { windowsHide: true, cwd: raiz, env: { ...process.env, UV_PYTHON_INSTALL_DIR: path.join(raiz, 'python'), UV_CACHE_DIR: path.join(raiz, 'cache'), UV_NO_CONFIG: '1', UV_LINK_MODE: 'hardlink', UV_HTTP_TIMEOUT: '300' } });
    const log = fs.createWriteStream(path.join(DADOS, 'ia.log'), { flags: 'a' }); let v = de, fim = '';
    const t = setInterval(() => { v += (ate - v) * 0.01; contar(texto, v); }, 1000);
    for (const s of [p.stdout, p.stderr]) s.on('data', (b) => { log.write(b); fim = (fim + b).slice(-2000); });
    p.on('error', (e) => { clearInterval(t); log.end(); nao(e); });
    p.on('close', (c, sinal) => { clearInterval(t); log.end(); if (instalador === p) instalador = null; if (p.parado) sim(false); else if (c === 0) sim(true); else nao(ERRO(/network|connect|dns|timed? ?out|request/i.test(fim) ? 'A internet caiu durante a instalação. Tente de novo: ela continua de onde parou.' : `A instalação não terminou (código ${c ?? sinal}). O detalhe ficou em ${path.join(DADOS, 'ia.log')}.`)); });
    contar(texto, de);
  });
}
async function instalar() {
  const raiz = pastaIA(); await fsp.mkdir(raiz, { recursive: true });
  if ((await livre(raiz)) < 45) throw ERRO('A IA precisa de 45 GB livres. Libere espaço ou escolha outra pasta.');
  matar(ia); ia = null; await fsp.rm(marca(), { force: true }); await fsp.rm(marcaVideo(), { force: true });
  const venv = path.join(raiz, 'python-ia');
  if (!(await rodarUv(['venv', '--clear', '--managed-python', '--python', '3.12', venv], 'Preparando a IA', 0.01, 0.08))) return false;
  if (!(await rodarUv(['pip', 'install', '--python', python(), '--torch-backend', 'auto', ...IA.pacotes], 'Baixando a IA. Leva alguns minutos', 0.08, 0.95))) return false;
  await fsp.rm(path.join(raiz, 'cache'), { recursive: true, force: true });
  await fsp.writeFile(marca(), VERSAO_IA);
  contar('Conferindo a placa de vídeo', 0.97);
  const e = await pedir('estado');
  if (!e?.placa) throw ERRO('A IA foi instalada, mas não encontrou uma placa NVIDIA pronta. Atualize o driver da placa e abra o Studio de novo.');
  return true;
}

// só para quem usa a voz, na primeira vez
async function instalarVoz() {
  const raiz = pastaIA(); if ((await livre(raiz)) < 18) throw ERRO('A voz precisa de 18 GB livres. Libere espaço e tente de novo.');
  await fsp.rm(marcaVoz(), { force: true }); const t = 'Preparando a voz. Só na primeira vez';
  for (const [args, de, ate] of [[['venv', '--clear', '--managed-python', '--python', '3.12', path.join(raiz, 'python-voz')], 0.01, 0.05], [['pip', 'install', '--python', pythonVoz(), '--torch-backend', 'auto', ...VOZ.pacotes], 0.05, 0.9], [['pip', 'install', '--python', pythonVoz(), '--no-deps', VOZ.biblioteca], 0.9, 0.95]]) if (!(await rodarUv(args, t, de, ate))) return false;
  await fsp.rm(path.join(raiz, 'cache'), { recursive: true, force: true }); await fsp.writeFile(marcaVoz(), VOZ.versao); return true;
}

// ------------------------------------------------------------ o que a tela pode pedir
const TIPOS = ['npc', 'busto', 'criatura', 'item', 'fundo', 'mapa', 'momento'], RITMOS = ['rapido', 'normal', 'caprichado'], tr = () => path.join(pastaIA(), 'treinos'), sisBom = (s) => (['d2t', 'assim'].includes(s) ? s : 'op'), idBom = (id) => /^[\w-]{1,40}$/.test(id);
const comPasta = async (nome, fn) => { const d = await fsp.mkdtemp(path.join(app.getPath('temp'), nome)); try { return await fn(d); } finally { await fsp.rm(d, { recursive: true, force: true }); } };
// referências: até duas imagens do que deve se repetir, da tela ou de outra arte do mesmo lote, e no fim até duas de exemplo do estilo
async function pedidoArte(o, d, n) {
  const referencias = [];
  for (const [k, r] of (Array.isArray(o.referencias) ? o.referencias.slice(0, 4) : []).entries()) { if (r?.de) { referencias.push({ de: String(r.de).slice(0, 40) }); continue; } const f = path.join(d, `${n}-${k}.img`); await fsp.writeFile(f, Buffer.from(r)); referencias.push(f); }
  return { sis: sisBom(o.sis), tipo: TIPOS.includes(o.tipo) ? o.tipo : 'npc', elemento: String(o.elemento), texto: String(o.texto).slice(0, 1000), treino: o.treino && idBom(o.treino) ? o.treino : '', quantas: Math.min(4, Math.max(1, +o.quantas || 1)), estilo: String(o.estilo || '').slice(0, 600), ...(typeof o.cenario === 'string' ? { cenario: o.cenario.slice(0, 200) } : {}), guia: o.guia === true, bicho: o.bicho === true, exemplos: Math.min(referencias.length, 2, Math.max(0, +o.exemplos || 0)), referencias };
}
const API = {
  async estado() { return { instalado: instalado(), pasta: pastaIA(), livre: Math.floor(await livre(pastaIA())), versao: app.getVersion(), uso, voz: temVoz(), animacao: temAnimacao() }; },
  async pasta() {
    if (ocupado) throw ERRO(`Espere terminar: ${ocupado}.`);
    const r = await dialog.showOpenDialog(janela, { title: 'Onde guardar a IA e os modelos', properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled) return false;
    matar(ia); ia = null; config.pasta = path.join(r.filePaths[0], 'RPGzitos Studio IA'); guardarConfig(); return true;
  },
  instalar: () => trabalhar('a instalação da IA', instalar),
  async gerar(o) {
    return comPasta('studio-arte-', async (d) => {
      const r = await trabalhar('a criação de arte', async () => pedir('gerar', { ...(await pedidoArte(o, d, 0)), qualidade: o.qualidade === 'caprichada' ? 'caprichada' : 'rapida' }));
      return r ? Promise.all(r.imagens.map((f) => fsp.readFile(f))) : [];
    });
  },
  // a missão inteira de uma vez: cada imagem chega à tela pelo aviso 'feita', e o que ficou pronto vale mesmo se parar no meio
  async gerarLote(o) {
    if (!Array.isArray(o.lote) || !o.lote.length || o.lote.length > 120) throw ERRO('Não há nada para criar.');
    return comPasta('studio-arte-', (d) => trabalhar('a criação da missão', async () => {
      const lote = []; for (const [i, q] of o.lote.entries()) lote.push({ ...(await pedidoArte(q, d, i)), chave: String(q.chave).slice(0, 40), quantas: 1 });
      entregas = [];
      try { return !!(await pedir('gerar', { lote, qualidade: o.qualidade === 'caprichada' ? 'caprichada' : 'rapida' })); } finally { await Promise.allSettled(entregas); }
    }));
  },
  async recortar(l) {
    if (!Array.isArray(l) || !l.length || l.length > 60) throw ERRO('Escolha uma imagem para recortar.');
    return comPasta('studio-recorte-', (d) => trabalhar('o recorte', async () => {
      const arquivos = []; for (const [i, b] of l.entries()) { const f = path.join(d, `${i}.img`); await fsp.writeFile(f, Buffer.from(b)); arquivos.push(f); }
      const r = await pedir('recortar', { arquivos }); return r ? Promise.all(r.imagens.map((f) => fsp.readFile(f))) : null;
    }));
  },
  async animar(o) {
    if (!instalado()) throw ERRO('Instale a IA primeiro, em Criar arte.');
    if (!o?.imagem?.length) throw ERRO('Escolha a imagem que vai ganhar movimento.');
    return comPasta('studio-video-', (d) => trabalhar('a animação', async () => {
      if (!temAnimacao() && (await livre(pastaIA())) < 42) throw ERRO('O modelo de animação precisa de 42 GB livres. Libere espaço e tente de novo.');
      if (!temVideo()) {
        if (!(await rodarUv(['pip', 'install', '--python', python(), ...VIDEO.pacotes], 'Preparando o montador de vídeo. Só na primeira vez', 0, 0.02))) return null;
        await fsp.writeFile(marcaVideo(), VIDEO.versao);
      }
      const arquivo = path.join(d, 'quadro.img'); await fsp.writeFile(arquivo, Buffer.from(o.imagem));
      const r = await pedir('animar', { arquivo, texto: String(o.texto).slice(0, 1500), segundos: +o.segundos === 5 ? 5 : 3, qualidade: o.qualidade === 'caprichada' ? 'caprichada' : 'rapida' });
      return r && fsp.readFile(r.video);
    }));
  },
  // cada voz nova e cada fala chegam à tela pelo aviso 'feita', como as artes do lote
  async falar(o) {
    if (!Array.isArray(o.falas) || !o.falas.length || o.falas.length > 120 || !o.vozes) throw ERRO('Não há falas para gravar.');
    if (!instalado()) throw ERRO('Instale a IA primeiro, em Criar arte.');
    return comPasta('studio-voz-', (d) => trabalhar('a gravação das vozes', async () => {
      if (!temVoz() && !(await instalarVoz())) return false;
      const vozes = {}; for (const [i, [id, v]] of Object.entries(o.vozes).slice(0, 40).entries()) { if (!idBom(id)) continue; const amostra = path.join(d, `v${i}.wav`), nova = !v.amostra; if (!nova) await fsp.writeFile(amostra, Buffer.from(v.amostra)); vozes[id] = { instrucao: String(v.instrucao).slice(0, 400), texto: String(v.texto).slice(0, 300), semente: +v.semente || 0, nova, amostra }; }
      const falas = o.falas.filter((f) => vozes[f.voz]).map((f, i) => ({ chave: String(f.chave).slice(0, 40), voz: f.voz, texto: String(f.texto).slice(0, 1500), arquivo: path.join(d, `f${i}.wav`) }));
      entregas = []; try { return !!(await pedir('falar', { vozes, falas })); } finally { await Promise.allSettled(entregas); }
    }));
  },
  async treinar(o) {
    if (!Array.isArray(o.fotos) || o.fotos.length < 5 || o.fotos.length > 1000) throw ERRO('Adicione de 5 a 1000 imagens.');
    return trabalhar('o treino', async () => {
      const d = await fsp.mkdtemp(path.join(app.getPath('temp'), 'studio-treino-'));
      try {
        const fotos = [];
        for (const [i, f] of o.fotos.entries()) { const arquivo = path.join(d, `${i}.img`); await fsp.writeFile(arquivo, Buffer.from(f.dados)); fotos.push({ arquivo, legenda: String(f.legenda || '').slice(0, 300) }); }
        return await pedir('treinar', { sis: sisBom(o.sis), tipo: TIPOS.includes(o.tipo) && !['momento', 'busto'].includes(o.tipo) ? o.tipo : 'npc', ritmo: RITMOS.includes(o.ritmo) ? o.ritmo : 'normal', nome: String(o.nome).slice(0, 60), fotos });
      } finally { await fsp.rm(d, { recursive: true, force: true }); }
    });
  },
  async criarMusica(o) {
    const b = o.base, base = b && /^\d+\.pcm$/.test(b.som) && pastaSons ? { arquivo: path.join(pastaSons, b.som), modo: b.modo === 'tema' ? 'tema' : 'musica', forca: Math.min(1, Math.max(0.1, +b.forca || 0.6)) } : null;
    let r; try { r = await trabalhar('a criação de música', () => pedir('criar_musica', { base, texto: String(o.texto).slice(0, 1200), bpm: +o.bpm || null, tom: o.tom ? String(o.tom).slice(0, 12) : null, duracao: +o.duracao || 60, treino: o.treino && idBom(o.treino) ? o.treino : '', quantas: Math.min(4, Math.max(1, +o.quantas || 1)) })); } finally { if (base) await API.largarSons(); }
    return r ? Promise.all(r.musicas.map((f) => fsp.readFile(f))) : null;
  },
  // uma por vez: várias músicas abertas juntas não cabem na memória
  async guardarSom(dados) {
    pastaSons ||= await fsp.mkdtemp(path.join(app.getPath('temp'), 'studio-sons-'));
    const id = `${++numero}.pcm`; await fsp.writeFile(path.join(pastaSons, id), Buffer.from(dados)); return id;
  },
  async treinarMusica(o) {
    if (!Array.isArray(o.musicas) || !o.musicas.length || !o.musicas.every((m) => /^\d+\.pcm$/.test(m.som))) throw ERRO('Adicione músicas antes de treinar.');
    try {
      return await trabalhar('o treino', () => pedir('treinar_musica', { sis: sisBom(o.sis), nome: String(o.nome).slice(0, 60), ritmo: RITMOS.includes(o.ritmo) ? o.ritmo : 'normal', musicas: o.musicas.map((m) => ({ arquivo: path.join(pastaSons, m.som), elemento: String(m.elemento).slice(0, 20), nomeElemento: String(m.nomeElemento).slice(0, 20), contexto: String(m.contexto || '').slice(0, 20), texto: String(m.texto).slice(0, 1200), bpm: +m.bpm || null, tom: m.tom ? String(m.tom).slice(0, 12) : null })) }));
    } finally { await API.largarSons(); }
  },
  async largarSons() { const d = pastaSons; pastaSons = ''; if (d) await fsp.rm(d, { recursive: true, force: true }); },
  // a tela repete este pedido até a IA parar: um só poderia chegar antes de o trabalho começar.
  // Carregando um modelo, ou com a placa lenta, a IA demora a ouvir: depois de 3 segundos ela é fechada. O treino fica de fora, porque ao parar ele ainda guarda o que aprendeu.
  async parar() {
    if (instalador) { instalador.parado = true; return matar(instalador); }
    const q = pedido; if (!q) return;
    ia?.stdin.write('{"acao":"parar"}\n'); if (q.parado) return;
    q.parado = true; if (!q.acao.startsWith('treinar')) setTimeout(() => { if (pedido === q) matar(q.p); }, 3000);
  },
  // para entender uma lentidão ou um erro: a placa, os tempos e o fim do registro
  async relatorio() {
    let log = ''; try { log = (await fsp.readFile(path.join(DADOS, 'ia.log'), 'utf8')).slice(-12000).replaceAll(os.homedir(), '~').split('\n').slice(-80).join('\n'); } catch { /* ainda não há registro */ }
    clipboard.writeText([`RPGzitos Studio ${app.getVersion()}`, `${os.version()}, ${os.cpus()[0]?.model.trim()}, ${Math.round(os.totalmem() / 1024 ** 3)} GB de memória, ${Math.round(os.freemem() / 1024 ** 3)} GB livres`, `Disco da IA: ${Math.floor(await livre(pastaIA()))} GB livres`, `Última arte: ${uso ? JSON.stringify(uso) : 'nenhuma desde que o Studio abriu'}`, '', log].join('\n')); return true;
  },
  treinos: () => listarTreinos(tr()),
  async exportar(id, tema) {
    const t = (await listarTreinos(tr())).find((x) => x.id === id); if (!t) throw ERRO('Esse treino não está mais aqui.');
    const r = await dialog.showSaveDialog(janela, { title: 'Exportar treino', defaultPath: path.join(app.getPath('documents'), t.nome.replace(/[<>:"/\\|?*\x00-\x1f]/g, '-') + '.rpgtreino'), filters: [{ name: 'Treino do RPGzitos Studio', extensions: ['rpgtreino'] }] });
    if (r.canceled) return false;
    await copiarTreino(path.join(tr(), id + '.safetensors'), r.filePath, tema?.dados?.length < 8e6 ? tema : null); return true;
  },
  async importar(f) {
    const t = await conferirTreino(f, true); if (!t) throw ERRO('Este arquivo não é um treino do RPGzitos Studio.');
    await fsp.mkdir(tr(), { recursive: true });
    const id = 't' + Date.now(), tmp = path.join(tr(), id + '.tmp');
    await fsp.copyFile(f, tmp); await fsp.rename(tmp, path.join(tr(), id + '.safetensors')); return t;
  },
  async apagar(id) { if (idBom(id)) await shell.trashItem(path.join(tr(), id + '.safetensors')); },
};
for (const [n, fn] of Object.entries(API)) ipcMain.handle('ia:' + n, async (e, ...a) => {
  if (e.senderFrame !== janela?.webContents.mainFrame) return { erro: 'Pedido recusado.' };
  try { return { ok: await fn(...a) }; } catch (x) { if (!x.limpo) fs.appendFileSync(path.join(DADOS, 'ia.log'), `\n${new Date().toISOString()} ${n}: ${x.stack}\n`); return { erro: x.limpo ? x.message : `Algo deu errado: ${x.message}` }; }
});

// ------------------------------------------------------------ janela
function abrir() {
  janela = new BrowserWindow({ width: 1360, height: 860, minWidth: 420, minHeight: 560, backgroundColor: '#0e0f12', autoHideMenuBar: true, icon: path.join(__dirname, 'icon.png'), show: false, webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } });
  const pagina = path.join(__dirname, 'index.html'), url = pathToFileURL(pagina).href;
  janela.once('ready-to-show', () => janela.show());
  // a tela dos jogadores é uma segunda janela, vazia, que a própria página preenche; ela não recebe a ponte com o computador
  janela.webContents.setWindowOpenHandler(({ url: u, frameName }) => {
    if (frameName === 'jogadores' && (!u || u === 'about:blank')) return { action: 'allow', overrideBrowserWindowOptions: { width: 1280, height: 720, minWidth: 320, minHeight: 200, title: 'RPGzitos Studio: jogadores', backgroundColor: '#000000', autoHideMenuBar: true, icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: '', sandbox: true, contextIsolation: true, nodeIntegration: false } } };
    if (/^https:\/\//.test(u)) shell.openExternal(u);
    return { action: 'deny' };
  });
  janela.webContents.on('will-navigate', (e) => { if (e.url.split('#')[0] !== url) e.preventDefault(); });
  janela.on('close', (e) => { if (ocupado && dialog.showMessageBoxSync(janela, { type: 'warning', buttons: ['Continuar aqui', 'Fechar mesmo assim'], cancelId: 0, defaultId: 0, message: `Fechar interrompe ${ocupado}.` }) === 0) e.preventDefault(); });
  janela.on('closed', () => BrowserWindow.getAllWindows().forEach((w) => w.close()));
  janela.loadFile(pagina);
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });
  app.whenReady().then(() => {
    fs.mkdirSync(DADOS, { recursive: true });
    try { if (fs.statSync(path.join(DADOS, 'ia.log')).size > 5e6) fs.rmSync(path.join(DADOS, 'ia.log')); } catch { /* ainda não existe */ }
    Menu.setApplicationMenu(null);
    session.defaultSession.setPermissionRequestHandler((_, __, ok) => ok(false));
    abrir();
    // canal só do Studio (Release fixa "studio", marcada como pré-lançamento): o RPGzitos nunca a enxerga
    if (app.isPackaged) electronUpdater.autoUpdater.checkForUpdatesAndNotify({ title: 'RPGzitos Studio', body: 'A versão nova entra quando você fechar o Studio.' }).catch(() => {});
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => { matar(instalador); matar(ia); });
}
