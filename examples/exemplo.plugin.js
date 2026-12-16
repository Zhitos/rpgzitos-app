/**
 * @name Exemplo
 * @author RPGzitos
 * @description Comandos /dado e /moeda no chat, responde "oi" e avisa quando alguém entra na call.
 * @version 1.0.0
 */

module.exports = class Exemplo {
  start() {
    this.offs = [
      rpgzitos.command('dado', 'rola um dado de 6 lados (ou /dado 20)', (arg) => {
        const lados = Math.max(2, Math.min(1000, parseInt(arg, 10) || 6));
        rpgzitos.send(`🎲 ${rpgzitos.me().name} rolou um d${lados}: **${1 + Math.floor(Math.random() * lados)}**`);
      }),
      rpgzitos.command('moeda', 'cara ou coroa', () => {
        rpgzitos.send(`🪙 ${Math.random() < 0.5 ? 'Cara' : 'Coroa'}!`);
      }),
      rpgzitos.onMessage((m) => {
        if (!m.mine && /^oi\b/i.test(m.text)) rpgzitos.toast(`${m.author} disse oi`);
      }),
      rpgzitos.on('join', (p) => rpgzitos.toast(`${p.name} entrou na call`)),
    ];
    // contagem de quantas vezes o plugin já foi ligado (guardada só neste PC)
    const vezes = rpgzitos.storage.get('vezes', 0) + 1;
    rpgzitos.storage.set('vezes', vezes);
    rpgzitos.addCSS('destaque', '.msg .text b { color: var(--accent-2); }');
  }

  stop() {
    // o app já desfaz comandos, eventos e CSS sozinho; isto é só para mostrar
    this.offs?.forEach((off) => off());
  }
};
