// Ameaças suas: a pessoa descreve a criatura e recebe ficha, arte e token.
// Os números saem das ameaças do próprio RPGzitos mais próximas em força; as habilidades, do que a descrição diz.
import { sorte, norm } from './sorte.js';
import { h, avisar, baixar, limpo } from './tela.js';
import { traco, doLivro } from './bestiario.js';
import { elementosDe, HUMANO, FORCA, PODER, PARTES, rotuloEl, ehComum, sugerirBicho } from './elementos.js';
import { NOMES_A, DONDE_A, FORCAS_A, fichaA, linhasFichaA, custo } from './assim.js';

export const TAMANHOS = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'];
const meio = (l) => { const s = l.filter((x) => Number.isFinite(x)).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
const poder = (m) => (m.pv || 10) + (m.df || 0) * 2;

// o que a descrição diz -> habilidade. {dt} {d} {el} e {n} são preenchidos com a força da criatura
const HAB = [
  [/teto|parede|escala|rasteja|aranha/, 'livre', 'Escalada Sinistra', 'Anda por paredes e tetos com o mesmo deslocamento. No primeiro ataque contra um ser que não a viu, soma +{b} no dano.', 0],
  [/invis|sombra|escur|apag|transparen|some\b|esconde/, 'movimento', 'Sumir no Escuro', 'Em área escura, fica invisível até o início do próximo turno ou até atacar. Um teste de Percepção (DT {dt}) revela onde está.', 0],
  [/voz|imita|sussurr|chama|canta|fala/, 'padrão', 'Voz Emprestada', 'Fala com a voz de alguém querido. Um ser em alcance médio que possa ouvir caminha até ela no próximo turno (Vontade DT {dt} evita).', 1],
  [/grit|berr|urr|uiv|som|sino/, 'padrão', 'Grito que Rasga', 'Todos em alcance curto sofrem {d} de dano mental e ficam abalados até o fim da cena (Vontade DT {dt} reduz à metade e evita a condição).', 1],
  [/boca|morde|mord|dent|devor|come |engol/, 'livre', 'Mordida Voraz', 'Quando acerta um ataque corpo a corpo, agarra o alvo. No início de cada turno, quem estiver agarrado sofre {d} de dano de perfuração (Atletismo DT {dt} solta).', 1],
  [/bra[çc]o|m[ãa]os|garra|tent[áa]cul|corrente|raiz|raizes|cabelo/, 'padrão', 'Alcance Impossível', 'Os membros se esticam até alcance curto e puxam um alvo para perto. Ele fica agarrado (Reflexos DT {dt} evita).', 0],
  [/sangue|sangr|carne|viscer/, 'reação', 'Sangue que Responde', 'Uma vez por rodada, quando sofre dano corpo a corpo, espirra em quem atacou e causa {d} de dano de {el} (Reflexos DT {dt} reduz à metade).', 1],
  [/fogo|cham|brasa|quei|forno|incend/, 'padrão', 'Calor de Forno', 'Seres em um cone de 6m sofrem {d} de dano de fogo e ficam em chamas (Reflexos DT {dt} reduz à metade e evita a condição).', 1],
  [/gelo|frio|neve|congel|inverno/, 'padrão', 'Sopro Gelado', 'Seres em um cone de 6m sofrem {d} de dano de frio e ficam lentos por uma rodada (Fortitude DT {dt} reduz à metade e evita a condição).', 1],
  [/agua|afog|mar\b|rio\b|po[çc]o|chuva|molhad/, 'padrão', 'Pulmão Cheio', 'Um ser em alcance curto sente os pulmões encherem de água: sofre {d} de dano e não consegue falar até o fim do próximo turno (Fortitude DT {dt} evita).', 1],
  [/eletric|raio|r[áa]dio|telefon|televis|tela|luz|fio/, 'padrão', 'Interferência', 'Aparelhos em alcance médio falham. Um alvo perto de qualquer um deles sofre {d} de dano de {el} (Reflexos DT {dt} reduz à metade).', 1],
  [/veneno|praga|podre|doen|mofo|inseto|mosca|verme/, 'livre', 'Contágio', 'Quem sofre dano dela fica enjoado e perde {d} pontos de vida no início do próximo turno (Fortitude DT {dt} evita).', 1],
  [/espelho|rosto|cara\b|m[áa]scara|forma|copia|disfar|duplo/, 'completa', 'Rosto Roubado', 'Assume a aparência de um ser que já viu. Só um teste de Intuição (DT {dt}) percebe a diferença, até ela atacar.', 0],
  [/mem[óo]ri|esquec|nome|livro|escrit|ler\b|palavra/, 'padrão', 'Apagar Lembrança', 'Um ser em alcance curto esquece algo importante até o fim da cena: perde o próximo turno e sofre {d} de dano mental (Vontade DT {dt} evita).', 1],
  [/bando|enxame|filhot|crian|muitos|varios|varias|grupo|matilha/, 'livre', 'Nunca Sozinha', 'Para cada aliado adjacente ao alvo, soma +1d20 no teste de ataque, até o máximo de +3d20.', 0],
  [/voa|asa|flutua|levita/, 'livre', 'Sem Tocar o Chão', 'Ignora terreno difícil e armadilhas no chão. Não pode ser derrubada.', 0],
  [/morto|cad[áa]ver|ossos?\b|esquelet|caveira|t[úu]mul|zumbi/, 'reação', 'Ainda Não', 'Na primeira vez em que chegar a 0 PV, volta com {b} PV, a menos que o golpe tenha causado dano de {fr}.', 0],
  [/grand|gigant|enorme|pesad|forte|esmag/, 'padrão', 'Esmagar', 'Ataca todos os seres adjacentes. Quem for atingido cai (Fortitude DT {dt} evita a queda) e sofre {d} de dano de impacto.', 1],
  [/rapid|veloz|corre|salta|pula/, 'movimento', 'Bote', 'Move-se até o dobro do deslocamento sem provocar reações e soma +{b} no próximo dano do turno.', 0],
  [/ritual|simbol|bruxa|culto|magia|feiti/, 'padrão', 'Símbolo Vivo', 'Traça um símbolo em alcance curto que dura a cena. Quem começa o turno a até 3m dele sofre {d} de dano de {el} (Vontade DT {dt} reduz à metade).', 1],
];
const PADRAO = [['reação', 'Rancor', 'Quando fica machucada, faz um ataque contra o ser que mais causou dano a ela na cena.', 0], ['livre', 'Presença Pesada', 'Quem começa o turno em alcance curto sofre –1d20 em testes de perícia (Vontade DT {dt} evita até o fim da cena).', 0]];
// em d2Trinities as habilidades são as do livro, chamadas pelo nome
const HAB2 = [[/invis|sombra|esconde|furtiv/, 'Furtividade'], [/fantasm|espirit|espectr|transparen|atravess/, 'Corpo Intangível'], [/gosma|lodo|amorf|liquid|geleia/, 'Corpo Amórfico'], [/veneno|serpent|cobra|escorpi/, 'Veneno'], [/teia|aranha/, 'Teia Pegajosa'], [/agarr|garra|bra[çc]o|tentacul/, 'Agarrar'], [/regener|cicatriz|cura/, 'Regeneração'], [/fogo|cham|brasa|lava/, 'Imunidade a Fogo'], [/fogo|brasa/, 'Corpo Quente'], [/gelo|neve|frio|inverno/, 'Resistência a Frio'], [/gelo|neve/, 'Vulnerabilidade a Fogo'], [/raio|eletric|trov/, 'Absorção de Eletricidade'], [/raiz|planta|arvore|vinha|cipo/, 'Raízes Agarradoras'], [/morto|esquelet|osso|zumbi|cadaver/, 'Mente Vazia'], [/morto|esquelet|zumbi|vampir/, 'Vulnerabilidade a Radiante'], [/agua|mar\b|rio\b|peixe/, 'Aquático'], [/nevoa|bruma/, 'Névoa Negra'], [/gigant|enorme|coloss/, 'Combate Gigante'], [/chifre|investe|touro|cavalo/, 'Investida Mortal'], [/grit|rugi|terror|medo|aterr/, 'Presença Aterradora'], [/sangue|acid/, 'Sangue Corrosivo'], [/lobo|cao\b|caes|faro/, 'Faro'], [/fome|devor|faminto/, 'Fome Insaciável'], [/cabecas|hidra/, 'Múltiplas Cabeças'], [/muda de forma|disfar|copia/, 'Polimorfia']];
const ATQ = [[/morde|mord|boca|dent|lobo|cao\b|cobra/, 'Mordida', 'cc', 'perfuração'], [/garra|unha|dedos/, 'Garras', 'cc', 'corte'], [/faca|lamin|espada|machado|foice|tesoura/, 'Lâmina', 'cc', 'corte'], [/chifre|galh/, 'Chifrada', 'cc', 'perfuração'], [/tentacul|corrente|raiz|cabelo|cauda/, 'Chicotada', 'cc', 'impacto'], [/arma\b|revolver|espingarda|tiro|pistola/, 'Tiro', 'dist', 'balístico'], [/arco|flecha|lanca\b|espinho/, 'Espinho', 'dist', 'perfuração'], [/cospe|cuspe|acid|jato/, 'Jato', 'dist', 'químico']];
const D2 = { perfuração: 'Perfuração', corte: 'Corte', impacto: 'Contusão', balístico: 'Perfuração', químico: 'Ácido' };

// dado médio de "2d8+10 + 1d6" e o caminho de volta
export const mediaDano = (t) => [...String(t || '').toLowerCase().replace(/\s+/g, '').matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)].reduce((s, m) => s + (m[1] === '-' ? -1 : 1) * (m[3] ? (+(m[2] || 1) * (+m[3] + 1)) / 2 : +m[4]), 0);
export const dados = (v) => { const f = v < 9 ? 6 : v < 40 ? 8 : 12, n = Math.max(1, Math.round((v * 0.62) / ((f + 1) / 2))), b = Math.round(v - (n * (f + 1)) / 2); return `${n}d${f}${b > 0 ? '+' + b : ''}`; };

// p: { n, x, el, vd (Ordem) ou forca 0 a 4 (d2T), tam, tipo }
export function criarFicha(D, p, sis, semente = '') {
  const t = norm(p.x).replace(/\b(sem|perdeu a|nao tem) (boca|olhos|voz|bracos|garras|dentes|asas)\b|\bboca (costurad|fechad|selad)\w*/g, ''), r = sorte(`ficha${p.n}${p.x}${p.vd}${p.forca}${semente}`), tam = p.tam || (/\b(gigant|enorm|coloss)/.test(t) ? 'Enorme' : /\b(grand|alt[oa]\b|pesad)/.test(t) ? 'Grande' : /\b(pequen|crianc|menin|boneca|rato)/.test(t) ? 'Pequeno' : 'Médio');
  const tipo = p.tipo || (/\b(cultista|ocultista|homem|mulher|assassin|soldado|bandido|padre|bruxa|ladrao|saqueador|milicia|mercenari|capataz|pregador)/.test(t) && !/\b(criatura|monstro|espirito|demonio)/.test(t) ? 'Pessoa' : /\b(lobo|urso|cao|cachorro|cobra|javali|aranha gigante)\b/.test(t) && sis === 'd2t' ? 'Animal' : 'Criatura');
  const jeito = (v, k = 0.12) => Math.max(1, Math.round(v * r.entre(1 - k, 1 + k))), n = p.n.trim().slice(0, 60);
  const atqs = ATQ.filter(([rx]) => rx.test(t)).slice(0, 2);
  if (sis === 'assim') return { sis, n, el: p.el || '', tam, tipo, x: p.x, forca: p.forca ?? 1, ...fichaA({ ...p, tipo }, t, r) };
  if (sis === 'd2t') {
    const l = [...D.d2t.monsters].sort((a, b) => poder(a) - poder(b)), q = [0.12, 0.35, 0.58, 0.8, 0.96][p.forca ?? 1], m = Math.round(q * (l.length - 1)), viz = l.slice(Math.max(0, m - 5), m + 6), da = meio(viz.map((x) => Math.max(0, ...x.atk.map((a) => mediaDano(a.d))))), conhece = new Set(D.d2t.monsters.flatMap((x) => x.ab || []).concat((D.d2t.mabil || []).map((x) => x.n)));
    const ab = [...new Set(HAB2.filter(([rx]) => rx.test(t)).map((x) => x[1]))].filter((x) => conhece.has(x)).slice(0, 5); if (!ab.length) ab.push('Presença Aterradora');
    const grosso = /grand|gigant|forte|pesad/.test(t) ? 2 : 0, agil = /rapid|veloz|voa|agil/.test(t) ? 2 : 0;
    return { sis, n, el: p.el || '', tam, tipo, x: p.x, forca: p.forca ?? 1, pv: Math.round(jeito(meio(viz.map((x) => x.pv))) / 5) * 5 || 5, pm: Math.round(meio(viz.map((x) => x.pm || 0)) / 5) * 5, df: meio(viz.map((x) => x.df)), ds: Math.max(1, meio(viz.map((x) => x.ds || 3)) + (agil ? 1 : 0)), at: { f: meio(viz.map((x) => x.at.f || 3)) + grosso, a: meio(viz.map((x) => x.at.a || 3)) + agil, i: meio(viz.map((x) => x.at.i || 3)), v: meio(viz.map((x) => x.at.v || 3)) }, atk: (atqs.length ? atqs : [ATQ[1]]).map(([, nome, k, tp], i) => ({ n: nome, k: k === 'cc' ? 'c' : 'd', d: String(Math.max(2, Math.round(da * (i ? 0.7 : 1)))), t: D2[tp] })), ab };
  }
  const vd = Math.max(5, Math.min(500, +p.vd || 40)), todas = [...D.op.ameacas, ...(D.hb?.ameacas || [])].filter((a) => a.pv && a.def && a.atk?.length), perto = (l) => [...l].sort((a, b) => Math.abs(a.vd - vd) - Math.abs(b.vd - vd)).slice(0, 7), viz = perto(todas), k = (f) => meio(viz.map(f)), par = (c) => [Math.max(1, k((a) => a[c]?.[0])), k((a) => a[c]?.[1])];
  const dano = k((a) => Math.max(...a.atk.map((q) => mediaDano(q.d)))), dts = viz.flatMap((a) => (a.hab || []).flatMap((q) => [...String(q.x).matchAll(/DT (\d+)/g)].map((q2) => +q2[1]))), dt = meio(dts) || 15 + Math.round(vd / 20), [E, fraco] = FORCA[p.el] || ['Paranormal', ''];
  const enche = ([, tp, nome, x]) => ({ t: tp, n: nome, x: x.replace(/\{dt\}/g, dt).replace(/\{d\}/g, dados(dano * 0.6)).replace(/\{b\}/g, Math.max(5, Math.round((dano * 0.4) / 5) * 5)).replace(/\{el\}/g, E).replace(/\{fr\}/g, fraco || 'fogo') });
  const quantas = vd < 30 ? 1 : vd < 60 ? 2 : vd < 200 ? 3 : 4, acha = HAB.map((q, i) => [q, t.search(q[0]), i]).filter((q) => q[1] >= 0).sort((a, b) => a[1] - b[1]).map((q) => q[0]), seu = tipo === 'Criatura' && PODER[p.el] ? [[null, ...PODER[p.el]]] : [], resto = r.varios(PADRAO.map((q) => [null, ...q]), 2), hab = (PARTES[p.el] ? [...seu, ...acha, ...resto] : [...acha.slice(0, Math.max(1, quantas - seu.length)), ...seu, ...acha.slice(Math.max(1, quantas - seu.length)), ...resto]).slice(0, quantas).map(enche); // a do elemento sempre cabe, menos na criatura fraca que já disse o que faz
  const at = Object.fromEntries(['agi', 'for', 'int', 'pre', 'vig'].map((c) => [c, k((a) => a.at?.[c] ?? 1)])); if (/rapid|veloz|agil/.test(t)) at.agi++; if (/fort|esmag|gigant/.test(t)) at.for++; if (/fala|intelig|imita|livro/.test(t)) at.int = Math.max(2, at.int);
  const cm = k((a) => a.atk[0].cm || 20), tst = [Math.max(1, k((a) => a.atk[0].a?.[0] ?? 2)), k((a) => a.atk[0].a?.[1] ?? 5)], pv = Math.max(5, Math.round(jeito(k((a) => a.pv)) / 5) * 5), pps = viz.map((a) => a.pp).filter(Boolean);
  return {
    sis, n, el: p.el || '', vd, tipo, tam, x: p.x, def: k((a) => a.def), pv, mach: Math.floor(pv / 2), desl: `${/lent|arrasta/.test(t) ? '6m' : /rapid|veloz|corre/.test(t) ? '12m' : '9m'}${/voa|asa/.test(t) ? ', Voo 12m' : ''}${/teto|parede|escala|aranha/.test(t) ? ', Escalada 9m' : ''}`,
    at, perc: par('perc'), ini: par('ini'), fort: par('fort'), ref: par('ref'), von: par('von'), res: tipo === 'Criatura' && p.el && vd >= 20 ? `Balístico, impacto e perfuração 5${vd > 60 ? `, ${E} ${vd > 200 ? 20 : 10}` : ''}` : '', vul: tipo === 'Criatura' ? fraco : '', imu: '', sent: tipo === 'Criatura' ? 'Visão no escuro' : '',
    atk: (atqs.length ? atqs : [[null, tipo === 'Pessoa' ? 'Faca' : 'Pancada', 'cc', tipo === 'Pessoa' ? 'corte' : 'impacto']]).map(([, nome, tt, tp], i) => ({ n: nome, t: tt, m: 2, cm, a: tst, d: dados(dano * (i ? 0.75 : 1)), tp })), hab, per: [], enig: '', pp: tipo === 'Criatura' && pps.length ? [meio(pps.map((q) => +q[0])), pps[pps.length >> 1][1]] : null,
  };
}

const slug = (n) => 'sz-' + (norm(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'ameaca');
// o arquivo que a aba Homebrew do RPGzitos importa
export const paraHomebrew = (fichas) => ({ _sobre: 'Ameaças criadas no RPGzitos Studio. Importe pela aba Homebrew.', fontes: { 'RPGzitos Studio': {} }, ameacas: fichas.map(({ sis, forca, ...f }) => ({ ...f, id: slug(f.n), fonte: 'RPGzitos Studio' })), rituais: [], poderes: [], itens: [] });
export const paraMonstro = (f) => ({ n: f.n, at: f.at, atk: f.atk, ab: f.ab, pv: f.pv, pm: f.pm, df: f.df, ds: f.ds, rd: 0 });
// a ficha no formato que a missão mostra (m.ameacas)
export const paraMissao = (f, papel = 'Ameaça principal', id = slug(f.n)) => (f.sis === 'assim' ? {
  id, n: f.n, papel, el: f.el, nd: 0, pv: f.pv, def: 0, desl: '', tam: f.tam, tipo: f.tipo, vul: f.vul || '', atk: [`${f.at[0].n} (${custo(f.at[0].c)}: ${f.at[0].x.replace(/\.$/, '')})`], hab: f.at.slice(1).map((q) => q.n), img: '', art: '', x: f.x, fonte: 'Sua criação', porque: 'Criada por você.', ficha: f,
} : {
  id, n: f.n, papel, el: f.el, nd: f.vd || 0, pv: f.pv, def: f.def ?? f.df, desl: f.sis === 'op' ? f.desl : `${f.ds}m`, tam: f.tam, tipo: f.tipo, vul: f.vul || '', atk: f.atk.map((a) => `${a.n} (${a.d} ${(a.tp || a.t).toLowerCase()})`), hab: f.sis === 'op' ? f.hab.map((q) => q.n) : [...f.ab], img: '', art: '', x: f.x, fonte: 'Sua criação', porque: 'Criada por você.', ficha: f,
});
// guardadas para as próximas missões: entram no acervo como qualquer ameaça do livro
export const noAcervo = (f) => { const q = paraMissao(f); return { ...q, nd: f.sis === 'op' ? f.vd : f.sis === 'assim' ? f.forca : f.pv + f.df * 2, hab: q.hab.map((n, i) => ({ n, x: (f.sis === 'assim' ? f.at[i + 1] : f.hab?.[i])?.x || '' })), res: f.res || '', foto: f.foto }; };
// entra na missão: troca a principal ou a dos capangas, ou fica como extra na última cena
export function colocar(M, f, papel) {
  const nova = paraMissao(f, papel), velha = papel === 'Extra' ? null : M.ameacas.find((a) => a.papel === papel); if (f.foto) nova.foto = f.foto;
  while (M.ameacas.some((a) => a.id === nova.id && a !== velha)) nova.id += '-2';
  const trocaNome = (o, ks) => ks.forEach((k) => typeof o[k] === 'string' && velha && (o[k] = o[k].split(velha.n).join(nova.n)));
  if (velha) {
    M.ameacas[M.ameacas.indexOf(velha)] = nova; trocaNome(M, ['resumo', 'verdade', 'gancho', 'prazo', 'virada', 'regra', 'fim', 'ruim']); for (const c of M.cenas) { trocaNome(c, ['mestre', 'leitura']); c.ameacas = c.ameacas.map((i) => (i === velha.id ? nova.id : i)); if (papel === 'Ameaça principal' && c.ameacas.includes(nova.id)) c.qtd = 1; if (velha.vul && c.ameacas.includes(nova.id)) c.mestre = c.mestre.replace(`Fraqueza: ${velha.vul}.`, nova.vul ? `Fraqueza: ${nova.vul}.` : ''); }
    for (const k of M.pistas) { trocaNome(k, ['x']); if (k.mais) trocaNome(k.mais, ['x']); if (k.doc) trocaNome(k.doc, ['corpo', 'titulo']); } for (const p of M.pessoas) trocaNome(p, ['segredo']);
    // a pista e a nota que citavam uma habilidade da antiga passam a citar uma da nova
    const h0 = nova.hab[0]; if (h0) for (const v of velha.hab) for (const [o, k] of [...M.pistas.map((q) => [q, 'x']), ...M.cenas.map((c) => [c, 'mestre'])]) o[k] = o[k].split(`“${v}”`).join(`“${h0}”`);
  } else { M.ameacas.push(nova); const c = M.cenas.at(-1); if (!c.ameacas.length) c.qtd = 1; c.ameacas.push(nova.id); }
  return nova;
}
export const pedidoArte = (a) => `${a.ficha?.vis || a.vis || a.x || a.n}. ${{ Minúsculo: 'Tamanho de um inseto', Pequeno: 'Do tamanho de uma criança', Grande: 'Maior que uma pessoa', Enorme: a.ficha?.sis === 'assim' ? 'Muito maior que uma pessoa' : 'Enorme, do tamanho de uma casa', Colossal: 'Colossal' }[a.tam] || (a.tipo === 'Pessoa' && a.ficha?.sis === 'assim' ? 'Gente de verdade' : 'Criatura')}, com o corpo inteiro no quadro`;

// uma criatura inventada para a missão: entra no lugar da ameaça principal, com ficha da mesma força e um traço das do livro
const NOMES = { ...NOMES_A, sangue: ['Esfolado', 'Faminto', 'Dilacerador', 'Carniceiro'], morte: ['Definhado', 'Coveiro', 'Apodrecido', 'Velador'], conhecimento: ['Copista', 'Decifrador', 'Calado', 'Leitor'], energia: ['Curto-circuito', 'Incandescente', 'Chiado', 'Lampejo'], medo: ['Ausente', 'Inominado', 'Pálido', 'Quase-visto'], transmissao: ['Repetidor', 'Hospedeiro', 'Sintonizado', 'Impostor'], intencao: ['Rabiscado', 'Credor', 'Desejoso', 'Coroado'], assombracao: ['Penitente', 'Cinzento', 'Insone', 'Retornado'], contemplacao: ['Pintor', 'Derretido', 'Admirador', 'Borrado'], realidade: ['Vizinho', 'Estranho', 'Observador', 'Seguidor'] };
const DONDE = ['sem Rosto', 'da Meia-noite', 'de Treze Dedos', 'do Teto', 'da Porta Fechada', 'que Espera', 'das Paredes', 'do Último Andar'];
export function inventar(D, M, nivel, r) {
  const velha = M.ameacas.find((a) => a.papel === 'Ameaça principal'); if (!velha) return null;
  const el = M.elemento, t = traco(el, r), bicho = sugerirBicho(el, r, M.sis), x = `${bicho}${t ? ` Tem ${t}.` : ''}`, tem = new Set([...(D.op?.ameacas || []), ...(D.minhas || [])].map((a) => norm(a.n)));
  let n; do n = `${r.um(NOMES[el] || NOMES.medo)} ${r.um(M.sis === 'assim' ? DONDE_A : DONDE)}`; while (tem.has(norm(n)) && r() < 0.98);
  const f = criarFicha(D, { n, x, el: el === 'realidade' ? '' : el, vd: velha.nd, forca: Math.min(4, nivel + 1), tipo: el === 'humana' ? 'Pessoa' : 'Criatura' }, M.sis, M.semente);
  f.vis = `${bicho.split('. ')[0]}${t ? `, com ${t}` : ''}`; // para a arte, só o que se vê: o comportamento confunde a IA
  return colocar(M, f, 'Ameaça principal');
}

// ------------------------------------------------------------ tela
const VDS = [[5, 'VD 5, muito fraca'], [20, 'VD 20, fraca'], [40, 'VD 40'], [60, 'VD 60'], [80, 'VD 80'], [120, 'VD 120, forte'], [160, 'VD 160'], [200, 'VD 200'], [280, 'VD 280, chefe'], [360, 'VD 360'], [400, 'VD 400, fim de campanha']], FORCAS = FORCAS_A.map((n, i) => [i, n]);
// ctx: { D, M() , minhas, guardar(lista), entrou(ameaca), base }
export function abrirAmeaca(ctx, velha = null) {
  const dlg = document.getElementById('criatura'), M = ctx.missao(), sis = velha?.sis || M.sis, as = sis === 'assim'; let f = velha ? structuredClone(velha) : null, vez = 0;
  const cp = (id, rot, e, dica) => h('div', { class: 'campo' }, h('label', { for: id }, rot), e, dica && h('p', { class: 'dica' }, dica)), sel = (id, l, v) => { const s = h('select', { id }, l.map(([a, b]) => h('option', { value: a }, b))); s.value = v; return s; };
  const nome = h('input', { id: 'crNome', type: 'text', maxlength: 60, placeholder: as ? 'Ex.: Guará-Rei' : 'Ex.: O Coveiro Calado' }), tx = h('textarea', { id: 'crTexto', rows: 5, maxlength: 700, placeholder: as ? 'Ex.: capivara do tamanho de um carro, com casca de árvore no dorso, que nada na lama e protege os filhotes' : 'Ex.: criatura alta de braços compridos que anda pelo teto, com a boca costurada, e imita a voz de quem já morreu' });
  const el = sel('crEl', as ? [...elementosDe(sis), HUMANO] : [['', 'Nenhum'], ...elementosDe(sis)], f ? f.el : !as && ehComum(M.elemento) ? '' : M.elemento), forca = sis === 'op' ? sel('crVd', VDS, f?.vd || M.ameacas[0]?.nd || 80) : sel('crVd', FORCAS, f?.forca ?? 2), tam = sel('crTam', [['', 'Pela descrição'], ...TAMANHOS.map((t) => [t, t])], f?.tam || ''), papel = sel('crPapel', [['Ameaça principal', 'Trocar a ameaça principal'], ['Capangas', 'Trocar os capangas'], ['Extra', 'Somar à última cena']], 'Ameaça principal');
  if (sis === 'op' && forca.selectedIndex < 0) forca.value = VDS.reduce((a, [v]) => (Math.abs(v - (f?.vd || M.ameacas[0]?.nd || 80)) < Math.abs(a - (f?.vd || M.ameacas[0]?.nd || 80)) ? v : a), 80);
  nome.value = f?.n || ''; tx.value = f?.x || '';
  const livro = doLivro(ctx.D), base = h('select', { id: 'crBase', onchange: () => { const a = livro.find((q) => q.n === base.value); if (!a) return; tx.value = `${a.x[0].toUpperCase()}${a.x.slice(1)}`; el.value = a.el === 'realidade' ? 'medo' : a.el; if (TAMANHOS.includes(a.tam)) tam.value = a.tam; } }, h('option', { value: '' }, 'Nenhuma, criar do zero'), livro.map((a) => h('option', { value: a.n }, a.n)));
  const saida = h('div', { class: 'fichaC' }), lista = h('div');
  const num = (o, k, rot, max) => { const id = `cr_${rot.replace(/\W/g, '')}`, i = h('input', { id, type: 'number', min: 0, max, onchange: () => { o[k] = Math.max(0, Math.min(max, +i.value || 0)); i.value = o[k]; } }); i.value = o[k]; return h('div', {}, h('label', { for: id }, rot), i); };
  const caixa = (o, k, rot, linhas) => { const t = h(linhas ? 'textarea' : 'input', { 'aria-label': rot, ...(linhas ? { rows: linhas } : { type: 'text' }), maxlength: linhas ? 900 : 60, oninput: () => (o[k] = t.value) }); t.value = o[k]; return t; };
  function pintar() {
    if (!f) return saida.replaceChildren(h('p', { class: 'dica' }, as ? 'A ficha sai pronta para a aba Conflitos da mesa: dados, objetivos e o que ela faz com cada resultado. Depois de montada, você muda o que quiser.' : sis === 'op' ? 'A ficha usa como medida as ameaças do RPGzitos com VD parecido. Depois de montada, você muda o que quiser.' : 'A ficha usa como medida as criaturas do d2Trinities com força parecida. Depois de montada, você muda o que quiser.'));
    if (as) return pintarA();
    const tira = (l, i) => h('button', { type: 'button', class: 'texto', onclick: () => { l.splice(i, 1); pintar(); } }, 'Tirar');
    saida.replaceChildren(h('h3', {}, f.n), h('p', { class: 'papel' }, `${f.tipo} ${f.tam.toLowerCase()}${sis === 'op' ? `, VD ${f.vd}` : ''}${f.vul ? `. Fraqueza: ${f.vul}` : ''}.`),
      h('div', { class: 'nums' }, num(f, 'pv', 'PV', 9999), num(f, sis === 'op' ? 'def' : 'df', 'Defesa', 99), ...(sis === 'op' ? [['agi', 'AGI'], ['for', 'FOR'], ['int', 'INT'], ['pre', 'PRE'], ['vig', 'VIG']].map(([k, n]) => num(f.at, k, n, 9)) : [['f', 'Força'], ['a', 'Agilidade'], ['i', 'Inteligência'], ['v', 'Vontade']].map(([k, n]) => num(f.at, k, n, 30)))),
      h('h4', {}, 'Ataques'), ...f.atk.map((a, i) => h('div', { class: 'atq' }, caixa(a, 'n', 'Nome do ataque'), caixa(a, 'd', 'Dano'), caixa(a, sis === 'op' ? 'tp' : 't', 'Tipo de dano'), f.atk.length > 1 && tira(f.atk, i))),
      h('h4', {}, 'Habilidades'), ...(sis === 'op' ? f.hab.map((q, i) => h('div', { class: 'hab' }, h('div', {}, caixa(q, 'n', 'Nome da habilidade'), tira(f.hab, i)), caixa(q, 'x', 'O que ela faz', 4))) : [h('p', { class: 'gente' }, f.ab.map((n, i) => h('span', {}, n, ' ', tira(f.ab, i))))]),
      h('div', { class: 'linha' }, cp('crPapel', 'Na missão aberta', papel), h('button', { type: 'button', class: 'primary', onclick: () => fim(true) }, 'Colocar na missão'), h('button', { type: 'button', onclick: () => fim(false) }, 'Só guardar')), ...(sis === 'op' ? [h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => levarFicha([f]) }, 'Baixar para a aba Homebrew'))] : []));
  }
  // no Assimilação a ameaça é um conflito: dados que o Assimilador rola, quanto custa vencer ou fugir e as ativações
  function pintarA() {
    const par = (k, rot) => [num(f[k], 0, rot, 99), num(f[k], 1, `${rot}, por pessoa`, 20)];
    saida.replaceChildren(h('h3', {}, f.n), h('p', { class: 'papel' }, `${f.tipo}, tamanho ${f.tam.toLowerCase()}, força ${FORCAS_A[f.forca].toLowerCase()}. Fraqueza: ${f.vul}.`),
      h('div', { class: 'nums' }, ...['d6', 'd10', 'd12'].map((n, i) => num(f.d, i, n, 9)), ...par('neutralizar', 'Neutralizar'), ...par('fuga', 'Fuga'), num(f, 'pv', 'Saúde do token', 200)),
      h('h4', {}, 'Ativações'), ...f.at.map((q, i) => h('div', { class: 'hab' }, h('div', {}, caixa(q, 'n', 'Nome da ativação'), h('span', { class: 'dica' }, custo(q.c)), f.at.length > 1 && h('button', { type: 'button', class: 'texto', onclick: () => { f.at.splice(i, 1); pintar(); } }, 'Tirar')), caixa(q, 'x', 'O que ela faz', 3))),
      h('div', { class: 'linha' }, cp('crPapel', 'Na missão aberta', papel), h('button', { type: 'button', class: 'primary', onclick: () => fim(true) }, 'Colocar na missão'), h('button', { type: 'button', onclick: () => fim(false) }, 'Só guardar')));
  }
  const montar = () => { if (nome.value.trim().length < 2) { nome.focus(); return avisar('Dê um nome à criatura.'); } if (tx.value.trim().length < 8) { tx.focus(); return avisar('Descreva a criatura em uma frase.'); } const foto = f?.foto; f = criarFicha(ctx.D, { n: nome.value, x: tx.value.trim(), el: el.value, vd: +forca.value, forca: +forca.value, tam: tam.value }, sis, vez++ || ''); if (foto) f.foto = foto; bm.textContent = 'Montar de novo'; pintar(); };
  // escreve uma criatura típica do elemento; sem elemento, a do elemento da missão
  let ideias = 0; const sugerir = () => { const antes = tx.value; tx.value = sugerirBicho(el.value || M.elemento, sorte(`bicho${M.semente}${el.value}${ideias++}`), sis); if (antes.trim() && ideias === 1) avisar('Troquei a descrição.', ['Desfazer', () => (tx.value = antes)]); };
  const bm = h('button', { type: 'button', class: 'primary', onclick: montar }, f ? 'Montar de novo' : 'Montar ficha');
  async function fim(por) { const l = [f, ...ctx.minhas().filter((q) => !(q.sis === f.sis && norm(q.n) === norm(f.n)))].slice(0, 300); await ctx.guardar(l); dlg.close(); if (por) ctx.entrou(colocar(M, f, papel.value)); else avisar(`${f.n} está guardada para as próximas missões.`); }
  const guardadas = () => { const l = ctx.minhas().filter((q) => q.sis === sis); lista.replaceChildren(...(l.length && !velha ? [h('h3', {}, 'Suas ameaças'), h('div', { class: 'linha' }, l.slice(0, 40).map((q) => h('button', { type: 'button', onclick: () => abrirAmeaca(ctx, q) }, q.n))), sis === 'op' && l.length > 1 && h('button', { type: 'button', onclick: () => levarFicha(l) }, `Baixar as ${l.length} para a aba Homebrew`)].filter(Boolean) : [])); };
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'crTit' }, velha ? velha.n : 'Criar ameaça'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')), h('div', { class: 'doccorpo' }, h('div', { class: 'ambla' }, sis === 'op' && !velha && cp('crBase', 'Partir de uma do livro', base, 'A descrição e o elemento dela entram abaixo, para você mudar.'), cp('crNome', 'Nome', nome), cp('crTexto', 'Como ela é e o que ela faz', tx, `As ${as ? 'ativações' : 'habilidades'} saem do que você escrever aqui.`), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: sugerir }, as ? 'Sugerir pela mutação' : 'Sugerir pelo elemento')), h('div', { class: 'par' }, cp('crEl', rotuloEl(sis), el), cp('crTam', 'Tamanho', tam)), cp('crVd', sis === 'op' ? 'Valor de Desafio' : 'Força', forca), h('div', { class: 'linha' }, bm), lista), saida));
  guardadas(); pintar(); if (!dlg.open) dlg.showModal();
}
export async function levarFicha(l) { const ok = await baixar(`RPGzitos ameacas ${limpo(l.length > 1 ? 'do Studio' : l[0].n)}.json`, new Blob([JSON.stringify(paraHomebrew(l))], { type: 'application/json' })); if (ok) avisar('Arquivo pronto. No RPGzitos, abra a aba Homebrew e use Importar.'); }
