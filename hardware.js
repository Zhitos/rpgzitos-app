'use strict';
// O que este PC tem (processador, placa de vídeo, monitor) e se o Chromium está mesmo usando a placa para
// codificar e decodificar vídeo. Serve para o app escolher a qualidade da stream e para se corrigir sozinho:
// em alguns PCs o sandbox da GPU falha sem derrubar nada e o Chromium cai em software em silêncio (encode,
// decode e composição na CPU). Medido num Ryzen 5 5500 + RX 5600 XT: padrão = tudo em software; sem o sandbox
// da GPU = tudo em hardware.
const os = require('os');
const fs = require('fs');
const { execFile } = require('child_process');

const VIRTUAL = /parsec|virtual|remote|basic (render|display)|indirect|displaylink|citrix|vmware|hyper-v|spacedesk|meta|idd/i;
const DISCRETE = /geforce|rtx|gtx|quadro|radeon (rx|pro|r[579]|hd)|arc [ab]\d|intel.*arc/i;

function windowsGpus() {
  if (process.platform !== 'win32') return Promise.resolve([]);
  const cmd = 'Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion | ConvertTo-Json -Compress';
  return new Promise((done) =>
    execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', cmd], { windowsHide: true, timeout: 10000 }, (err, out) => {
      try {
        const j = JSON.parse(String(out || '[]'));
        done((Array.isArray(j) ? j : [j]).filter((g) => g?.Name).map((g) => ({ name: String(g.Name).trim(), driver: String(g.DriverVersion || '') })));
      } catch {
        done([]);
      }
    }),
  );
}

const on = (v) => typeof v === 'string' && v.startsWith('enabled');

async function collect({ app, screen, gpuFlag, swEncodeFlag, accel = true }) {
  await app.getGPUInfo('basic').catch(() => null); // obriga o processo da GPU a subir antes de perguntar
  const feat = app.getGPUFeatureStatus();
  const gpus = (await windowsGpus()).map((g) => ({ ...g, virtual: VIRTUAL.test(g.name), discrete: DISCRETE.test(g.name) && !VIRTUAL.test(g.name) }));
  const real = gpus.filter((g) => !g.virtual);
  const gpu = real.find((g) => g.discrete)?.name || real[0]?.name || '';
  // Em placas AMD no Windows, o MediaFoundation (AMDh264Encoder) do Chromium trava o WebRTC em ~19-32 fps,
  // estoura o teto de bitrate com quadros gigantes (hugeFrames) e não reporta sobrecarga. Nessas máquinas
  // desligamos só o encode de vídeo acelerado (usa OpenH264 a 60 fps) e mantemos decode D3D11 + interface na placa.
  const amdGpu = process.platform === 'win32' && /\b(radeon|amd)\b/i.test(gpu) && !/\b(geforce|rtx|gtx|quadro|arc)\b/i.test(gpu);
  const swEncode = !!swEncodeFlag && fs.existsSync(swEncodeFlag);
  const d = screen.getPrimaryDisplay();
  const cpus = os.cpus();
  const hw = {
    cpu: String(cpus[0]?.model || '').replace(/\s+/g, ' ').trim(),
    threads: cpus.length,
    ramGb: Math.round(os.totalmem() / 2 ** 30),
    gpus,
    gpu,
    discrete: real.some((g) => g.discrete),
    amdGpu,
    swEncode,
    display: { w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor), hz: d.displayFrequency || 60 },
    // o Chromium está usando a placa?
    encode: !swEncode && !amdGpu && on(feat.video_encode),
    decode: on(feat.video_decode),
    compositing: on(feat.gpu_compositing),
    // placa de verdade existe mas o Chromium está em software (e já tentamos sem o sandbox da GPU, ou não dá)
    accel, // a pessoa deixou a aceleração ligada nas configurações?
    softwareFallback: accel && real.length > 0 && (swEncode || amdGpu ? !on(feat.gpu_compositing) && !on(feat.video_decode) : !on(feat.video_encode)),
    noSandbox: !!gpuFlag && fs.existsSync(gpuFlag),
  };
  return hw;
}

// A placa existe e o Chromium não a usa, e ainda não tentamos sem o sandbox da GPU: liga e reabre uma vez.
// (se já está ligado e continua em software, não adianta insistir: não há laço de reabrir)
function needsHeal(hw) {
  return hw.softwareFallback && !hw.noSandbox;
}
function needsSwEncode(hw) {
  return hw.accel && hw.amdGpu && !hw.swEncode;
}
function dropSwEncode(hw) {
  return !hw.amdGpu && hw.swEncode;
}

// Qualidade recomendada para esta máquina. O H.264 do OpenH264 gastou menos CPU que VP8, VP9 e AV1 nas medições
// (~5 ms por quadro 720p60 num Ryzen 5 5500), e em placas NVIDIA/Intel o encode sai da CPU de vez.
function recommend(hw) {
  const screenH = hw.display?.h || 1080;
  let res, fps, why;
  // Call entre amigos: 60 fps (movimento liso vale mais que resolução). 720p60 nítido é melhor que 1080p
  // engasgando; se o processador não der conta, o app baixa a resolução antes dos fps.
  if (hw.encode) {
    res = 1080;
    fps = 60;
    why = 'a placa de vídeo codifica a stream: 1080p60 sem pesar no processador';
  } else if (hw.threads >= 16) {
    res = 1080;
    fps = 60;
    why = 'processador forte: 1080p60 liso no OpenH264';
  } else if (hw.threads >= 8) {
    res = 720;
    fps = 60;
    why = '720p60 liso e estável sem pesar no jogo nem na placa de vídeo';
  } else if (hw.threads >= 6) {
    res = 720;
    fps = 30;
    why = 'processador médio: 720p30 para poupar o jogo';
  } else {
    res = 480;
    fps = 30;
    why = 'processador limitado: qualidade leve para não travar o jogo';
  }
  if (hw.ramGb && hw.ramGb < 6) {
    res = Math.min(res, 480);
    fps = Math.min(fps, 30);
  }
  res = Math.min(res, screenH >= 1440 ? res : Math.max(480, screenH)); // não pede mais que a tela tem
  return { res, fps, codec: 'h264', mode: 'motion', why };
}

module.exports = { collect, needsHeal, needsSwEncode, dropSwEncode, recommend };
