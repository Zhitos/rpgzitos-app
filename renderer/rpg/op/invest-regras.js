// O que o quadro de pistas e os pontos de investigação precisam saber das regras. Este é o jeito do Ordem Paranormal;
// outro sistema com a aba Investigação passa o dele em installInvest (o Assimilação: assim/investigar.js).
//   sk0, df0, dfp  perícia e dificuldade de partida (cartão e ponto)   df, dfNome  como a dificuldade aparece
//   pick, lista    perícias do cartão (ids) e do ponto ([id, nome])     nome(id)    nome da perícia
//   agente         como chamar quem joga                                look        cor e ícone de cada perícia
//   pode(c, sk)    { n, can, em } para o botão de rolar
//   rolar(c, o)    faz o teste e registra: o = { sk, titulo, df, extra }. extra entra na rolagem (qual pista, qual ponto)
import * as O from './rules.js';

export const regrasOrdem = (T, hooks) => {
  const partes = (s) => (s.grau ? [{ l: O.GRAUS[s.grau], v: O.grauBonus(s.grau) }] : []);
  const sk = (c, id) => O.derive(c.d).sk[id];
  return {
    sk0: 'investigacao', df0: 12, dfp: 15, df: 'DT', dfNome: 'a DT', agente: 'agente', agentes: 'agentes',
    pick: ['investigacao', 'percepcao', 'ocultismo', 'tecnologia', 'ciencias', 'atualidades', 'medicina', 'intuicao', 'diplomacia', 'religiao', 'tatica', 'profissao', 'sobrevivencia'],
    lista: O.SK.map(([id, n]) => [id, n]),
    nome: (id) => O.SK_BY[id]?.n,
    look: {
      percepcao: ['#a9e8ae', 'eye'], investigacao: ['#ecdf9f', 'search'], medicina: ['#b5b0cf', 'activity'], ocultismo: ['#d5abca', 'moon'], tecnologia: ['#a0c8e2', 'server'], ciencias: ['#a2d8d2', 'book'],
      atualidades: ['#bcc6cf', 'scroll'], intuicao: ['#f5cba9', 'brain'], diplomacia: ['#efb4ad', 'message-square'], enganacao: ['#e2b3c4', 'user'], intimidacao: ['#e0a59a', 'flame'], crime: ['#c9c2a6', 'lock'],
      sobrevivencia: ['#c3d89c', 'tent'], religiao: ['#e6d3a3', 'sparkles'], tatica: ['#b9c7a0', 'crosshair'], vontade: ['#cfc4ea', 'shield'],
    },
    pode: (c, id) => { const s = sk(c, id); return s ? { n: s.n, can: s.can, em: `${Math.max(1, s.dice)}d20${s.bonus ? (s.bonus > 0 ? '+' : '') + s.bonus : ''}` } : null; },
    rolar: (c, { sk: id, titulo, df, extra }) => {
      const s = sk(c, id), parts = partes(s);
      if (extra.pt) { // ponto: a dificuldade é segredo do Mestre
        const resto = s.bonus - (s.grau ? O.grauBonus(s.grau) : 0);
        if (resto) parts.push({ l: 'Outros', v: resto });
        S_mod(T).df = '';
      } else if (s.pen) parts.push({ l: 'Carga', v: -s.pen });
      const d = hooks.roll20({ label: `${titulo} · ${s.n}`, sub: (p) => `${O.AT_BY[s.at].s} ${p.dice.length}d20${p.worst ? ' (pior)' : ''}`, n: s.dice, parts, df: df || undefined, tok: T.infos().find((i) => i.char?.id === c.id) || null });
      Object.assign(d, extra);
      T.log(d, false);
      T.renderDock?.();
      if (!extra.pt && d.ok === false) T.api.toast('Não deu desta vez');
      if (extra.pt) T.renderTab();
    },
  };
};
const S_mod = (T) => T.S.mod;
