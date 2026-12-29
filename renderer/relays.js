// Servidores de sinal (relays nostr) usados por TODAS as salas do app: a do servidor, as antigas e as das DMs.
// A biblioteca (trystero) escolhe os relays na PRIMEIRA sala em que o app entra e usa os mesmos para todas as
// outras. Antes, quem tinha amigos abria primeiro a sala das DMs (appId 'rpgzitos-dm-v1', que sorteava outros 5
// relays, 2 deles fora do ar) e a sala do servidor ia junto para esses relays; quem não tinha DMs ficava nos relays
// da sala. Os dois quase não tinham relay em comum e não se achavam ("Esperando amigos…").
// Esta lista junta os relays que as duas versões antigas sorteavam (menos os que estão fora do ar), então
// versões antigas e novas continuam se achando. Tirados em 1.6.19: nostr.chaima.info (404), relay.novospes.com (502) e
// relay.bitmacro.cloud (recusa os eventos que a conexão usa).
export const RELAYS = [
  // sala do servidor ('toca-voice-p2p-v2', os 5 primeiros também são os do janjahaters)
  'nostr.christiansass.de',
  'nostrcity-club.fly.dev',
  'testr.nymble.world',
  'nostr.red5d.dev',
  'relay.agentry.com',
  'relay.routstr.com',
  'relay.layer.systems',
  'relay.degmods.com',
  'nos.lol',
  'relay.nostr.dev.br',
  'nostr.rblb.it',
  'relay.piazza.today',
  // DMs ('rpgzitos-dm-v1'): o que as versões até a 1.6.17 usavam quando a pessoa tinha amigos
  'relay.grigic.org',
  'nostr.stakey.net',
].map((u) => 'wss://' + u);
export const relayConfig = { urls: RELAYS };

// Relógio errado: a biblioteca pede aos relays só o que foi escrito "a partir de agora", pela hora deste PC. Com os
// relógios diferentes em poucos segundos, um PC descartava os avisos do outro e ficava em "Esperando amigos…" para
// sempre. Aqui o pedido ganha uma folga (os relays não guardam esse tipo de aviso, então nada antigo volta).
const SLACK_S = 600;
const wsSend = WebSocket.prototype.send;
WebSocket.prototype.send = function (data) {
  if (typeof data === 'string' && data.startsWith('["REQ",')) {
    try {
      const m = JSON.parse(data);
      for (const f of m.slice(2)) if (Number.isFinite(f?.since)) f.since -= SLACK_S;
      data = JSON.stringify(m);
    } catch {}
  }
  return wsSend.call(this, data);
};
// Diferença maior: o app usa a hora certa (que o processo principal pergunta a um servidor) no lugar da do Windows.
const pcNow = Date.now;
export async function fixClock(ask) {
  const off = await Promise.race([Promise.resolve(ask?.()).catch(() => 0), new Promise((ok) => setTimeout(ok, 3000, 0))]);
  if (!Number.isFinite(off) || Math.abs(off) < 2000) return 0;
  Date.now = () => pcNow() + off;
  return off;
}
