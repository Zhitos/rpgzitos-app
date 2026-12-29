// Ordem Paranormal: junta as peças (mesa, ficha, criação, livro e mestre) num conjunto de ganchos (T.sysx)
// que o table.js usa quando a campanha é desse sistema.
import * as O from './rules.js';
import { installMesa } from './mesa.js';
import { makeViews } from './views.js';
import { makeUtil } from './util.js';
import { installSheet } from './sheet.js';
import { installWizard } from './wizard.js';
import { installBook } from './book.js';
import { installMaster } from './master.js';
import { installGrimorio } from './grimorio.js';
import { installRolls } from './rolls.js';
import { installAmeacas } from './ameacas.js';
import { installInvest } from './invest.js';
import { installHomebrew } from './homebrew.js';

export function installOp(T) {
  const hooks = installMesa(T);
  const V = makeViews(T);
  V.hooks = hooks; // os desenhos das ameaças perguntam aos ganchos qual imagem usar
  const U = makeUtil(T);
  hooks.U = U;
  installRolls(T, hooks, V, U);
  installSheet(T, hooks, V, U);
  installWizard(T, hooks, V, U);
  installHomebrew(T, hooks, V);
  installBook(T, hooks, V);
  installGrimorio(T, hooks, V, U);
  installAmeacas(T, hooks, V, U);
  installInvest(T, hooks, V, U);
  installMaster(T, hooks, V, U);
  // arsenal da missão (missoes.js): o item vira um item desta ficha
  const doItem = (i) => { const { n, e, x, k, cat, g, d, c, al, t, pf, df, pesada, esc } = i; return { n, x: x || '', esp: e, o1: { k, cat, g, d, c, al, t, pf, df, pesada, esc } }; };
  hooks.arsenal = {
    item: (it) => ({ q: 1, eq: 0, k: 'i', cat: '0', ...it.o1, n: it.n, e: it.esp, x: it.x, ...(it.img ? { img: it.img } : {}) }),
    carga: (d) => { const c = O.derive(d).carga; return { used: c.used, free: c.max, over: c.over }; },
    tags: ({ o1 }) => [`Cat. ${o1.cat}`, o1.k === 'a' && `${o1.d} · crít. ${o1.c}`, o1.k === 'p' && `Defesa +${o1.df}`].filter(Boolean),
    livro: (cb) => U.picker({ title: 'Escolher do livro', items: U.catalog(), label: (x) => x.n, sub: (x) => `${x.group} · Cat. ${x.cat ?? '—'} · ${x.sub}`, view: (x) => (x.kind === 'a' ? V.arma(x) : V.item(x)), pickLabel: 'Usar', onPick: (x) => cb(doItem(U.toItem(x))) }),
  };
  // ficha da ameaça de um token, pelo nome (null se ela não está no livro nem na mesa)
  hooks.verAmeaca = (n) => { const m = (T.D?.ameacas || []).find((x) => x.n === n); return m ? () => T.modal(m.n, V.ameaca(m), { wide: true }) : null; };
  T.addThreat = hooks.addThreat;
  return hooks;
}
