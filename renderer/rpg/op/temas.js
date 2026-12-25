// Temas de elemento das campanhas de Ordem Paranormal: o Mestre escolhe um na campanha (campo "el") e a mesa inteira
// troca de fundo, papel, cor, símbolo e letra dos títulos (temas.css). Sem tema, vale o visual padrão (papel e sangue).
// Os ids dos combinados são os mesmos do RPGzitos Studio. de = os elementos que formam o combinado.
export const TEMAS = {
  sangue: { n: 'Sangue', d: 'Fúria, carne e lâminas. Vermelho cheio e letras pesadas.' },
  morte: { n: 'Morte', d: 'Cinzas e espirais. O tempo se arrasta e a tinta borra.' },
  conhecimento: { n: 'Conhecimento', d: 'Ouro, pergaminho e sigilos. Letra de escriba.' },
  energia: { n: 'Energia', d: 'Caos elétrico. Roxo, falhas de imagem e cores que escapam.' },
  medo: { n: 'Medo', d: 'Névoa, luz distante e palavras riscadas.' },
  transmissao: { n: 'Transmissão', de: ['conhecimento', 'energia'], d: 'Sinal verde de tela antiga. Alguém está ouvindo.' },
  intencao: { n: 'Intenção', de: ['sangue', 'conhecimento'], d: 'Céu em brasa, espinhos e rabiscos feitos à mão.' },
  assombracao: { n: 'Assombração', de: ['morte', 'energia'], d: 'Fumaça azul, raios e ecos de outro tempo.' },
  contemplacao: { n: 'Contemplação', de: ['sangue', 'morte'], d: 'Tinta marrom que escorre. Beleza que corrói.' },
};
export const temaId = (v) => (typeof v === 'string' && Object.hasOwn(TEMAS, v) ? v : '');
// O Ordem 2 usa os mesmos temas e mais o visual padrão do Ordem 1 ("papel"); sem tema, vale o visual próprio dele.
export const TEMAS_OP2 = { papel: { n: 'Ordem 1', d: 'O visual padrão do Ordem 1: sangue, tinta e letra de pincel.' }, ...TEMAS };
// e o Ordem 1 aceita o visual escuro e dourado do Ordem 2 ("ordem2"); sem tema, vale o papel dele
export const TEMAS_OP = { ordem2: { n: 'Ordem 2', d: 'O visual do Ordem 2: escuro, com dourado e letra de máquina.' }, ...TEMAS };
export const temasDoSistema = (sys) => (sys === 'op' ? TEMAS_OP : sys === 'op2' ? TEMAS_OP2 : null);
// o tema de uma campanha, válido para o sistema dela
export const temaDoSistema = (sys, v) => { const l = temasDoSistema(sys); return l && typeof v === 'string' && Object.hasOwn(l, v) ? v : ''; };
export const temaDe = (id) => (TEMAS[id]?.de || []).map((x) => TEMAS[x].n).join(' + ');
