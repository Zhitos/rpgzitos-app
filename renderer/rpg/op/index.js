// Ordem Paranormal: junta as peças (mesa, ficha, criação, livro e mestre) num conjunto de ganchos (T.sysx)
// que o table.js usa quando a campanha é desse sistema.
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
  T.addThreat = hooks.addThreat;
  return hooks;
}
