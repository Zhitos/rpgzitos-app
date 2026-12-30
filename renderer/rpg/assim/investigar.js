// Assimilação na aba Investigação: o mesmo quadro de pistas e os mesmos pontos do Ordem 1 (op/invest.js e op/pontos.js),
// com as regras daqui. O teste abre a janela de sempre (Instinto + Conhecimento ou Prática) e a dificuldade são Sucessos.
import * as A from './rules.js';

const LOOK = {
  bio: ['#b9d99a', 'activity'], eru: ['#ecdf9f', 'book'], eng: ['#a0c8e2', 'server'], geo: ['#c9c2a6', 'map'], med: ['#efb4ad', 'heart'], seg: ['#b9c7a0', 'lock'],
  arm: ['#e0a59a', 'crosshair'], atl: ['#f5cba9', 'activity'], exp: ['#cfc4ea', 'message-square'], fur: ['#bcc6cf', 'eye-off'], man: ['#e6d3a3', 'pencil'], sob: ['#c3d89c', 'tent'],
  inf: ['#e2b3c4', 'user'], per: ['#a9e8ae', 'eye'], pot: ['#e0a59a', 'flame'], rea: ['#f5cba9', 'sparkles'], res: ['#cfc4ea', 'shield'], sag: ['#ecdf9f', 'brain'],
};
export const regrasAssim = (T, hooks) => {
  const L = [...A.APT, ...A.INST];
  const inst = (id) => A.INST.some((x) => x.id === id);
  return {
    sk0: 'sob', df0: 1, dfp: 1, df: 'Dificuldade', dfNome: 'a dificuldade', agente: 'personagem', agentes: 'personagens', semMarcas: true, look: LOOK,
    pick: L.map((x) => x.id), lista: L.map((x) => [x.id, x.n]), nome: (id) => L.find((x) => x.id === id)?.n,
    pode: (c, id) => (L.some((x) => x.id === id) ? { n: A.nameOf(id), can: true, em: `${A.levelOf(T.D, c.d, id)}d${inst(id) ? 6 : 10}` } : null),
    rolar: (c, { sk, titulo, df, extra }) => hooks.askTest(c, inst(sk) ? { inst: sk, apt: '' } : { apt: sk }, T.infos().find((i) => i.char?.id === c.id) || null, null,
      { titulo: extra.pt || extra.layer ? titulo : `${titulo}: pista trancada`, dif: Math.max(1, df || 1), extra: { ...extra, ...(extra.pt ? { hd: 1 } : {}) }, depois: () => S_draw(T) }),
  };
};
const S_draw = (T) => setTimeout(() => T.S.tab === 'invest' && T.renderTab(), 60);
