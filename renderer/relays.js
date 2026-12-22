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
