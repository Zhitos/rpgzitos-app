// Ordem 2: a missão vira investigação e caçada. A partir da missão comum (lugar, pessoas, ameaça, pistas), monta a cena do
// corpo, os pontos de interesse com perícias e dificuldades, a ficha da criatura em três fases e os agentes prontos.
// Contas puras, sem tela. Tudo fica em m.o2, em texto simples, para o Mestre mudar.
import { sorte, hash, norm } from './sorte.js';
import { PARTES } from './elementos.js';
import { PESSOAS, JEITO, APARENCIA } from './lexico.js';
import { criar, mudaNivel, treino, ocupOf, SK_MAX } from '../renderer/rpg/op2/criacao.js';
import { TOOLS, SIGNS, rollReads } from '../renderer/rpg/op2/compendio.js';
import { paraO2, PERICIAS, nomePericia, PADROES, ANCORAS, FRACOS, FRACO_DO, MARCA, HABS, HAB_EL, GOLPES, PREPAROS, CACADAS, FINAIS, AGENTES, ARSENAL } from './ordem2-textos.js';

const maius = (s) => s.charAt(0).toUpperCase() + s.slice(1), minus = (s) => s.charAt(0).toLowerCase() + s.slice(1), semPonto = (s) => String(s || '').trim().replace(/[.…\s]+$/, '');
const e = (l) => l.join(', ').replace(/, ([^,]*)$/, ' e $1');
export const PERFIL_NOME = { executor: 'Executor', analista: 'Analista', vigilante: 'Vigilante' };
// o nível dos agentes e as três dificuldades de investigação, por nível da missão
export const NIVEL_O2 = [1, 3, 6, 9], DTS = [[7, 8, 10], [8, 10, 12], [8, 10, 12], [9, 12, 14]];
export const FORCAS_O2 = [[0, 'Fraca, vem em grupo'], [1, 'Para iniciantes'], [2, 'Para veteranos'], [3, 'Para a elite'], [4, 'Para lendas']];
// físico, mente, emoção, perícias, PV por fase (3, 4 e 5 jogadores), RD, bônus de dano, dificuldade, dado de dano
const REGUA = [
  { at: [6, 6, 6], sk: 6, pv: [10, 12, 14], rd: 0, m: [1, 2], dt: 8, d: '1d4', pf: 3 }, { at: [8, 6, 6], sk: 8, pv: [24, 30, 38], rd: 5, m: [1, 3], dt: 8, d: '1d6', pf: 4 }, { at: [8, 8, 8], sk: 8, pv: [34, 44, 54], rd: 10, m: [2, 4], dt: 10, d: '1d8', pf: 6 },
  { at: [8, 10, 8], sk: 10, pv: [50, 60, 70], rd: 15, m: [3, 6], dt: 13, d: '2d8', pf: 8 }, { at: [10, 10, 10], sk: 12, pv: [64, 78, 92], rd: 20, m: [5, 8], dt: 14, d: '2d10', pf: 12 },
];
// os elementos que o Compêndio conhece: uma união deixa os sinais das duas partes
export const doCompendio = (el, bicho = '') => { const l = [...new Set([...(PARTES[el] || [el]), ...(PARTES[bicho] || [])])].filter((e) => MARCA[e]); return l.length ? l.slice(0, 2) : [MARCA[bicho] ? bicho : 'medo']; };

// ficha pela descrição. p: { n, x, el, tipo, forca 0 a 4, fraco }
export function fichaO2(p, semente = '') {
  const f = Math.max(0, Math.min(4, Math.round(p.forca ?? 2))), q = REGUA[f], t = norm(`${p.n} ${p.x}`).replace(/\b(sem|perdeu a|nao tem) (boca|olhos|voz|bracos|garras|dentes|asas)\b|\bboca (costurad|fechad|selad)\w*/g, ''), r = sorte(`o2${p.n}${p.x}${f}${semente}`), gente = p.tipo === 'Pessoa';
  const els = doCompendio(p.el || ''), fraco = FRACOS[p.fraco] ? p.fraco : r.um(FRACO_DO[els[0]] || FRACO_DO.medo), rd = gente ? 0 : q.rd;
  let gs = GOLPES.filter(([rx]) => rx.test(t)).map((g) => [g[1], g[2]]).slice(0, 2); if (!gs.length) gs = [gente ? ['Golpe de faca', 'cac'] : ['Pancada', 'cac']];
  if (f && gs.length < 2) gs.push(gs[0][1] === 'cac' ? ['Investir', gs[0][0] === 'Investir' ? 'dist' : 'cac'] : ['Pancada', 'cac']); if (gs.length > 1 && gs[0][0] === gs[1][0]) gs[1][0] = 'Atirar destroços';
  const forte = /\b(grand|gigant|enorme|pesad|fort)/.test(t), sobe = (v) => Math.min(12, v + 2), [fis, men, emo] = q.at, at = forte ? { fis: sobe(fis), men, emo } : /fala|intelig|livro|imita|sussurr/.test(t) ? { fis, men: sobe(men), emo } : { fis, men, emo: f ? sobe(emo) : emo };
  const atk = gs.map(([n, rg], i) => ({ n, a: at.fis, s: q.sk, m: q.m[i ? 1 : 0], rg }));
  const cheia = (s) => String(s).replace(/\{dt\}/g, q.dt).replace(/\{d\}/g, q.d).replace(/\{pv\}/g, q.pf).replace(/\{fr\}/g, FRACOS[fraco].n).replace(/\{a\}/g, atk[0].n), pronta = ([f2, n, x, rs, visto]) => ({ n, f: f2, x: cheia(x), r: rs.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, typeof v === 'string' ? cheia(v) : v]))), ...(visto ? { visto } : {}) });
  const acha = HABS.map((h) => [h, t.search(h[0])]).filter((h) => h[1] >= 0).sort((a, b) => a[1] - b[1]).map((h) => h[0]), resto = r.varios(HABS.filter((h) => !acha.includes(h) && /Some no|Agarrar|Bote|Grito/.test(h[2])), 2), quantas = gente ? 1 : [1, 2, 2, 3, 4][f];
  const poder = !gente && f && HAB_EL[p.el] ? [pronta(HAB_EL[p.el])] : [], suas = [...acha, ...resto].slice(0, quantas).map((h) => pronta(h.slice(1)));
  const mostra = f && !gente ? [{ n: 'Presença', f: 'pas', x: `Quem a vê pela primeira vez sofre ${q.d} de dano emocional. Disciplina (DT ${q.dt}) reduz à metade. Quem falha também ganha um dado de pavor.`, r: [{ t: 'dano', d: q.d, l: 'Presença', emo: 1 }] }] : [];
  const casca = rd ? [{ n: 'Corpo que não cede', f: 'pas', x: `RD ${rd} contra tudo, menos ${FRACOS[fraco].n}. Armas de fogo sofrem a RD mesmo quando o tipo de dano é o certo.`, r: [] }] : [];
  const tat = { n: 'Como joga', f: 'tat', x: f ? `Faz duas ações diferentes por rodada, depois que todos os agentes agiram. ${gente ? 'Foge ou se rende com metade dos PV.' : 'Procura primeiro quem está na mira dela. Se for ferida pela fraqueza, troca de zona na ação seguinte.'}` : 'Faz uma ação por rodada, depois que todos os agentes agiram. Ataca quem estiver mais perto.', r: [] };
  return { forca: f, at, sk: { luta: q.sk, percepcao: q.sk, intuicao: f ? q.sk : 6, pontaria: q.sk, ...(f > 1 ? { enganacao: q.sk } : {}) }, pv: [...q.pv], rd, dt: q.dt, fraco, atk, hab: [...mostra, ...casca, ...poder, ...suas, tat], fs: f && !gente ? [{ n: 'A aparição', d: 4 }, { n: 'A caçada', d: 6 }, { n: 'O fim', d: 8 }] : [] };
}
export const linhasO2 = (o) => [['Atributos', `Físico d${o.at.fis}, Mente d${o.at.men}, Emoção d${o.at.emo}`], ['Perícias', Object.entries(o.sk).map(([k, v]) => `${nomePericia(k)} d${v}`).join(', ')], [o.fs.length ? 'PV por fase' : 'PV', o.fs.length ? `${o.pv[0]} com três jogadores, ${o.pv[1]} com quatro, ${o.pv[2]} com cinco` : String(o.pv[1])], ...(o.rd ? [['RD', `${o.rd}, menos contra ${FRACOS[o.fraco].n}`]] : []), ['Ataques', o.atk.map((a) => `${a.n} (d${a.a} + d${a.s}, dano RA + ${a.m}, ${a.rg === 'dist' ? 'à distância' : 'corpo a corpo'})`).join('; ')]];
export const fraquezaDe = (o) => (o.rd ? `Dano de ${FRACOS[o.fraco].n}` : '');
// a ameaça do livro, ou da pessoa, com a ficha do Ordem 2 no lugar da dela
export function vestirO2(a, forca, semente) {
  const o = a.ficha?.sis === 'op2' ? a.ficha.o2 : fichaO2({ n: a.n, x: `${a.x} ${(a.hab || []).map((h) => h.n).join(' ')}`, el: a.el, tipo: a.tipo, forca }, semente), nomes = o.hab.filter((h) => h.f !== 'tat' && !['Presença', 'Corpo que não cede'].includes(h.n));
  return { ...a, o2: o, nd: a.nd, pv: o.pv[1], def: 0, vul: fraquezaDe(o), atk: o.atk.map((k) => `${k.n} (RA + ${k.m})`), hab: (nomes.length ? nomes : o.hab.slice(-1)).map((h) => ({ n: h.n, x: h.x })) };
}

// ------------------------------------------------------------ agentes prontos
export function agentesO2(m, r, nivel) {
  const usados = new Set([...m.pessoas.map((p) => p.n.split(' ')[0]), m.o2?.morto?.n.split(' ')[0]]), sob = r.varios(PESSOAS.s, AGENTES.length), jt = r.varios(JEITO, AGENTES.length), ap = r.varios(APARENCIA, AGENTES.length);
  return AGENTES.map((q, i) => {
    const g = r.um(['f', 'm']), o = g === 'f' ? 'a' : 'o', oc = r.um(q.ocup); let n; do n = r.um(PESSOAS[g]); while (usados.has(n)); usados.add(n);
    return { id: 'g' + (i + 1), papel: 'age', rotulo: 'Agente', n: `${n} ${sob[i]}`, g, oficio: minus(g === 'f' ? ocupOf(oc).n.replace(/(ic|os|eran|tári|ri)o$/, '$1a').replace(/dor$/, 'dora').replace(/^Desgarrado$/, 'Desgarrada') : ocupOf(oc).n), origem: `${PERFIL_NOME[q.perfil]} de nível ${nivel}`, jeito: jt[i], aparencia: ap[i], segredo: r.um(q.hist).replace(/\{o\}/g, o), faz: q.faz, arte: hash(m.semente + n + i), o2: { perfil: q.perfil, voc: q.voc, o: q.o || '', ocup: oc, nivel } };
  });
}
// a ficha que a mesa abre. As perícias sobem primeiro onde o agente já é bom, uma de cada vez
export function fichaAgente(p, conta = '') {
  const q = p.o2; let d = criar({ perfil: q.perfil, voc: q.voc, o: q.o, ocup: q.ocup, name: p.n }); for (let i = 1; i < q.nivel; i++) d = mudaNivel(d, 1);
  const bases = { marcial: ['luta', 'pontaria'], perito: ['inspecionar', 'percepcao'], curandeiro: ['medicina', 'percepcao'], observador: ['inspecionar', 'percepcao', 'intuicao'], cativante: ['carisma', 'intuicao', 'enganacao'] }[q.voc] || [];
  const ordem = [...new Set([...bases, ...ocupOf(q.ocup).sk, 'disciplina', 'percepcao', 'furtividade', 'atletismo', 'vigor'])].filter((k) => k !== q.o), teto = SK_MAX[0] && treino(d).max;
  for (let volta = 0, left = treino(d).left; left > 0 && volta < 6; volta++) for (const k of ordem) { const v = d.sk[k] || 4; if (treino(d).left <= 0 || v >= teto) continue; const sk = { ...d.sk, [k]: v + 2 }, n = { ...d, sk }; if (treino(n).left < 0) continue; d = n; left = treino(d).left; }
  return { ...d, hist: `${p.segredo}\n\nNo grupo, ${p.faz}.`, look: `Tem ${p.aparencia}. ${maius(p.jeito)}.`, pecado: conta ? `Responda antes de jogar: ${conta}.` : '' };
}

// ------------------------------------------------------------ a missão
// c: { r, cz(texto, o), chefe, capanga, nivel (0 a 3), tema }
export function montarO2(m, { r, cz, chefe, nivel }) {
  const DT = DTS[nivel], o = chefe.o2, cenas = m.cenas, inv = cenas.slice(0, -1), fim = cenas.at(-1), els = doCompendio(m.elemento, chefe.el), vit = m.pessoas.find((p) => p.papel === 'vit'), cul = m.pessoas.find((p) => p.papel === 'cul');
  const padrao = r.um(PADROES), ancora = r.um(ANCORAS), fr = FRACOS[o.fraco], hora = r.um(['meia-noite', 'três da manhã', 'quatro da manhã']), usados = new Set(m.pessoas.map((p) => p.n.split(' ')[0]));
  const gente = [0, 1, 2].map((i) => { const g = r.um(['f', 'm']); let n; do n = r.um(PESSOAS[g]); while (usados.has(n)); usados.add(n); return { n: `${n} ${r.um(PESSOAS.s)}`, g, idade: r.int(19, 71), ato: minus(cz(padrao.atos[i], g === 'f' ? 'a' : 'o')), dias: [0, r.int(4, 9), r.int(12, 24)][i] }; }), [morto, seg, pri] = gente, om = morto.g === 'f' ? 'a' : 'o';
  const alvo = { regra: minus(cz(padrao.regra)), sinal: padrao.sinal, evita: padrao.evita, conta: padrao.conta }, sinais = o.hab.filter((h) => h.visto).map((h) => h.visto), golpe = o.atk[0];
  const P = [], ponto = (cena, n, x, rows, oq, mais = {}) => { const l = rows.filter(Boolean).slice(0, 12).map(([sk, dt, tx, k]) => ({ sk, dt: typeof dt === 'number' ? DT[dt] : +dt, x: maius(cz(tx)), ...(k ? { pista: k } : {}) })), leitura = mais.frio ? {} : rollReads(els, r), bons = TOOLS.filter((t) => leitura[t.id]?.some((s) => s !== 'none')); P.push({ id: `o${P.length + 1}`, cena: cena.id, n: cz(n).slice(0, 60), x: cz(x), oq: cz(oq), rows: l, read: mais.frio ? Object.fromEntries(TOOLS.map((t) => [t.id, ['none']])) : leitura, tools: mais.frio ? [] : r.varios(bons, 3).map((t) => ({ t: t.id, x: leitura[t.id].filter((s) => s !== 'none').map((s) => semPonto(SIGNS.get(`${t.id}:${s}`).x)).join('. ') + '.' })), ...(mais.so ? { so: 1 } : {}) }); return P.at(-1); };
  const pistaDe = (k) => [[k.mais ? 'percepcao' : 'inspecionar', 0, `${k.n}. ${k.x}`, k.id], ...(k.mais ? [[PERICIAS[k.mais.n] || 'inspecionar', 1, `${k.n}: ${minus(k.mais.x)}`]] : [])], daCena = (c) => m.pistas.filter((k) => k.cena === c.id).flatMap(pistaDe);

  // cena 1: o corpo, o que há em volta, os pertences e os casos anteriores
  const c1 = inv[0], prox = inv.slice(1).map((c) => c.n), onde = `${semPonto(c1.n)}`;
  const ferida = golpe.n === 'Morder' ? 'mordidas largas demais para um bicho da região' : golpe.n === 'Rasgar' ? 'cortes paralelos, fundos, feitos de cima para baixo' : golpe.n === 'Chicotear' ? 'marcas compridas de algo que se enrolou e puxou' : golpe.n === 'Lâmina' || golpe.n === 'Golpe de faca' ? 'cortes retos, de quem não teve pressa' : golpe.rg === 'dist' ? 'buracos pequenos, feitos de longe' : 'ossos partidos por uma força que nenhuma pessoa tem';
  ponto(c1, `O corpo de ${morto.n}`, `${morto.n}, ${morto.idade} anos, foi encontrad${om} aqui há poucas horas. Ninguém mexeu no corpo.`, [
    ['percepcao', 0, `O corpo tem ${ferida}. É assim que a criatura ataca ${golpe.rg === 'dist' ? 'à distância' : 'de perto'} (${golpe.n}).`], ['medicina', 0, `${morto.n.split(' ')[0]} estava viv${om} durante quase tudo. O coração parou antes de qualquer ferida mortal.`], ['medicina', 1, `Os olhos e a garganta mostram que ${morto.n.split(' ')[0]} viu algo que a mente não aguentou (dano emocional). Quem se prepara para o susto aguenta mais.`], ['inspecionar', 2, 'As feridas têm ordem e propósito. Não foi fome nem acaso: foi escolha.'], ['ocultismo', 1, MARCA[els[0]]],
  ], `${morto.n} foi a terceira vítima de {V}. Morreu porque ${morto.ato}.`);
  ponto(c1, 'Em volta do corpo', `O chão, as paredes e os móveis perto do corpo, em ${onde}.`, [
    ['percepcao', 0, sinais[0] || 'Uma parte do lugar está limpa demais, como se algo grande tivesse passado encostado ali.'], ['sobrevivencia', 1, 'Os rastros chegam de um lado só e não saem. Ela não usou a porta para ir embora.'], ['inspecionar', 1, sinais[1] || 'A distância entre as marcas mostra que ela mudou de lugar duas vezes antes que alguém reagisse. Ela age duas vezes por rodada.'], ...daCena(c1), els[1] && ['ocultismo', 2, MARCA[els[1]]],
  ], `${maius(e(o.hab.filter((h) => h.visto).map((h) => h.n)) || 'Duas ações por rodada')}: é o que os sinais mostram. Se o grupo não ligar uma coisa à outra, diga com todas as letras.`);
  ponto(c1, 'Pertences', `O que estava com ${morto.n.split(' ')[0]}: carteira, chaves, celular e papéis dobrados.`, [
    ['percepcao', 0, prox[0] ? `Um papel dobrado traz um endereço e um horário: ${prox[0]}, na véspera.` : `Um papel dobrado traz um lugar e um horário: ${fim.n}, ${hora}.`], ['tecnologia', 0, `A última gravação do celular tem doze segundos. ${morto.n.split(' ')[0]} respira depressa e diz que ${alvo.sinal}.`.replace(/diz que (ouve|não|encontra|sente|escuta|vê|recebe|começa)/, 'diz que $1')], ['tecnologia', 1, `{vit} trocou mensagens com ${morto.n.split(' ')[0]} durante a semana. A última diz: “não vá sozinh${om}”.`], ['intuicao', 1, `As coisas foram arrumadas com cuidado antes da morte. ${morto.n.split(' ')[0]} sabia que era a próxima pessoa.`], ['inspecionar', 2, `Entre os papéis há uma anotação de que ${morto.ato}.`],
  ], 'Os objetos são comuns. Nenhuma ferramenta da Ordem reage a eles, e isso também é uma resposta.', { frio: true });
  ponto(c1, 'Os casos anteriores', `Uma pasta com fotos, laudos e depoimentos sobre ${pri.n}, ${pri.idade} anos, mort${pri.g === 'f' ? 'a' : 'o'} há ${pri.dias} dias, e ${seg.n}, ${seg.idade} anos, mort${seg.g === 'f' ? 'a' : 'o'} há ${seg.dias}.`, [
    ['inspecionar', 0, `Um depoimento conta que ${pri.n} ${pri.ato}.`], ['inspecionar', 0, `Uma pessoa da família diz que ${seg.n} ${seg.ato}.`], ['medicina', 0, 'As feridas são as mesmas nos três casos, e em nenhum deles foram a causa da morte.'], ['aptidao:burocracia', 1, `As três mortes foram registradas à mesma hora: ${hora}.`], ['intuicao', 1, `Nos depoimentos, as famílias repetem a mesma coisa. Dias antes, a vítima ${alvo.sinal}.`], ['aptidao:humanas', 2, 'Um recorte antigo, preso no fim da pasta, fala de três mortes iguais no mesmo lugar, uma geração atrás.'],
  ], `As três vítimas têm algo em comum. A criatura ${alvo.regra}.`);
  const liga = ponto(c1, 'A ligação entre as vítimas', 'Relendo tudo com uma suspeita em mente, os detalhes se encaixam.', [
    ['intuicao', 1, `Não é acaso: ela ${alvo.regra}.`], ['ocultismo', 1, `Quem é escolhido recebe um aviso: ${alvo.sinal}. A partir daí, ela sabe onde a pessoa está.`],
  ], 'Mostre este ponto quando alguém comparar o que as três vítimas fizeram. Se ninguém comparar, mostre no fim da cena.', { so: true });
  liga.liga = 1;

  // os outros lugares repartem o que o grupo precisa saber para vencer. A fraqueza aparece em dois jeitos diferentes
  const locais = inv.slice(1), cartas = [
    ['inspecionar', 1, `${fr.prova[0]} Ela não resiste a dano de ${fr.n}.`], ['inspecionar', 0, `Uma anotação marca o próximo encontro: ${fim.n}, ${hora}, esta noite.`], ['intuicao', 1, `Alguém escapou uma vez e contou como. ${alvo.evita}`],
    ['percepcao', 1, `Alguma coisa foi escondida às pressas perto daqui: ${ancora.n}. Mostre o ponto “${maius(ancora.n)}”.`], ['aptidao:humanas', 1, `${fr.prova[1]} Dano de ${fr.n} atravessa a pele dela.`], ['inspecionar', 1, `Um recibo, uma mensagem e uma data ligam tudo isto a {cul}. {cul} sabia antes da primeira morte.`],
    ['percepcao', 0, `Uma foto recente mostra ${fim.n}: ${minus(semPonto(fim.leitura.split(/(?<=\.)\s/)[0]))}. Dá para planejar por onde entrar e por onde sair.`], sinais[2] ? ['percepcao', 1, sinais[2]] : ['sobrevivencia', 1, 'Os rastros dela evitam a luz forte e procuram quem está sozinho.'],
  ];
  // o que não pode faltar vem primeiro; o último lugar guarda o objeto
  const partes = locais.map(() => []); cartas.forEach((c, i) => { const ult = locais.length - 1, k = i === 3 ? ult : i === 4 ? (partes.length > 1 ? 1 : 0) : i % locais.length; partes[k].push(c); });
  locais.forEach((c, i) => {
    const quem = c.pessoas.map((id) => m.pessoas.find((p) => p.id === id)).filter(Boolean), fala = quem.find((p) => p.papel !== 'cul') || quem[0], dele = daCena(c);
    const linhas = [...partes[i], ...dele, fala && ['carisma', 0, `${fala.n} aceita falar. ${fala.papel === 'tes' ? minus(semPonto(cz(m.o2viu || ''))).replace(/^./, (q) => q.toUpperCase()) + '.' : fala.papel === 'vit' ? 'Conta que recebeu um aviso há poucos dias e que, desde então, não fica no escuro.' : `Conta que {vit} esteve aqui e saiu com medo de {cul}.`}`], fala && ['intuicao', 2, `${fala.n} esconde alguma coisa. ${fala.segredo}`]].filter(Boolean);
    const muitas = linhas.length > 7;
    ponto(c, c.n, `${c.leitura.split(/(?<=\.)\s/)[0]}${fala ? ` ${fala.n}, ${fala.oficio}, está aqui.` : ''}`, muitas ? partes[i] : linhas, i === locais.length - 1 ? 'Aqui o grupo descobre o que ainda falta para vencer. Quem achar o objeto precisa decidir quando destruí-lo.' : 'O que sai daqui muda o confronto. Se o grupo passar direto, faça alguém ligar com a informação mais importante.');
    if (muitas) ponto(c, `${c.n.slice(0, 44)}: olhar de perto`, fala ? `${fala.n} observa o grupo de longe. O que parecia comum começa a chamar atenção.` : 'O que parecia comum começa a chamar atenção.', linhas.filter((l) => !partes[i].includes(l)), 'O que foi deixado para trás conta a parte humana desta história.');
  });
  const la = locais.at(-1), pk = ponto(la, maius(ancora.n), ancora.a, [
    ['ocultismo', 1, `${ancora.liga} Destruir o objeto na frente dela a deixa sem defesa por uma rodada.`], ['inspecionar', 0, `Para destruir, basta ${ancora.quebra}. O material é comum; o que resiste é outra coisa.`], ['disciplina', 1, 'Segurar o objeto por muito tempo faz ouvir a respiração dela. Ela também passa a ouvir a sua.'], ['aptidao:humanas', 2, 'O objeto é mais velho do que a história que contam sobre ele. Já houve outros donos, e nenhum morreu de velhice.'],
  ], `Mostre este ponto quando alguém o encontrar em ${la.n}. Longe da criatura, destruir o objeto só a deixa com raiva: ela começa o confronto com um passo a mais. Na frente dela, a RD some por uma rodada.`, { so: true });
  pk.ancora = 1;

  // numeração por cena, como nos mapas: 1, 2, 3 e, para o que está escondido, 3+
  for (const c of inv) { let n = 0; for (const p of P.filter((q) => q.cena === c.id)) p.num = p.so ? `${n}+` : String(++n); }
  const pr = r.um(PREPAROS), ca = r.um(CACADAS), fi = r.um(FINAIS), mira = `Na mira dela está quem se encaixa na regra: ela ${alvo.regra}. ${alvo.evita}`;
  m.o2 = {
    nivel: NIVEL_O2[nivel], hora, morto: { n: morto.n, g: morto.g }, vitimas: gente.map(({ n, idade, ato, dias }) => ({ n, idade, ato, dias })), alvo, ancora: { n: ancora.n, quebra: ancora.quebra, liga: ancora.liga }, fraco: o.fraco, els, pontos: P,
    abre: `${maius(m.lugar.em)}, as luzes ficam acesas até tarde. Ninguém combinou isso. As pessoas só pararam de apagar.\n\nEm ${pri.dias} dias, três mortes: ${pri.n}, ${seg.n} e, esta madrugada, ${morto.n}. O laudo das duas primeiras diz parada cardíaca, e quem assinou pediu para não ser procurado.\n\nA Ordem recebeu a notícia por um caminho torto. ${m.gancho} Quando vocês chegam, ainda falta muito para ${hora}. E, pelo que se sabe, é a essa hora que acontece.`,
    preparo: { n: pr.n, x: cz(pr.x), idea: pr.idea, faixas: [pr.falta, pr.meio, pr.quase, pr.tudo] },
    fases: [
      { n: 'A aparição', ler: `O relógio marca ${hora}. ${fim.leitura} E então alguma coisa se mexe onde não havia nada.\n\n${maius(cz('{V}'))} está aqui.`, como: `Os agentes agem todos juntos, depois é a vez dela. ${mira}\n\nA fase acaba quando os PV chegam a 0. O dano que sobra não passa para a próxima, e ela solta quem estiver segurando.`, d: 4 },
      { n: ca.n, ty: ca.ty, p: { ...ca.p, dt: DT[1] }, ler: cz(ca.ler), x: ca.x, como: ca.como, d: 6 },
      { n: fi.n, ty: fi.ty, p: { ...fi.p, dt: DT[1], ...(fi.ty === 'esc' ? { per: o.sk.percepcao, intu: o.sk.intuicao, emo: o.at.emo } : {}) }, cnt: fi.cnt, ler: cz(fi.ler), x: fi.x, como: cz(fi.como), d: 8 },
    ],
  };
  m.agentes = agentesO2(m, r, NIVEL_O2[nivel]);
  return m.o2;
}
// trocar a ameaça principal refaz o que depende dela, e deixa o resto como o Mestre escreveu
export function trocarO2(m, nova, velha) {
  const o = nova.o2, de = FRACOS[m.o2.fraco], para = FRACOS[o.fraco]; m.o2.fraco = o.fraco;
  const troca = (q) => { for (const k of Object.keys(q)) { if (typeof q[k] === 'string') { q[k] = q[k].split(velha.n).join(nova.n); de.prova.forEach((t, i) => (q[k] = q[k].split(t).join(para.prova[i]))); q[k] = q[k].split(`dano de ${de.n}`).join(`dano de ${para.n}`).split(`Dano de ${de.n}`).join(`Dano de ${para.n}`); } else if (q[k] && typeof q[k] === 'object') troca(q[k]); } }; troca(m.o2);
  const f = m.o2.fases.find((q) => q.ty === 'esc'); if (f) Object.assign(f.p, { per: o.sk.percepcao, intu: o.sk.intuicao, emo: o.at.emo });
}
// todos os que têm rosto na missão
export const gente = (m) => [...m.pessoas, ...(m.agentes || [])];
// o equipamento comum, no formato dos itens do Studio
export const comunsO2 = () => ARSENAL.filter(([g]) => !/Ordem/.test(g)).flatMap(([, , l]) => l.map(([n, , e, x, w]) => ({ n, x: `${x}${w ? ` Dano: rolagem alta + ${w[0]} (${FRACOS[w[1]].n}).` : ''}`, e, arma: !!w })));

const linhaRow = (q) => `${nomePericia(q.sk)} DT ${q.dt}: ${q.x}`;
export function textoO2(m) {
  const o = m.o2; if (!o) return [];
  return ['', '## Investigação', '', `Quem a criatura procura: ${o.alvo.regra}. O aviso: a vítima ${o.alvo.sinal}. ${o.alvo.evita}`, '', `O que a fere: dano de ${FRACOS[o.fraco].n} (${FRACOS[o.fraco].com}).`, '', `O que a prende aqui: ${o.ancora.n}. ${o.ancora.liga} Para destruir: ${o.ancora.quebra}.`,
    ...m.cenas.flatMap((c) => { const l = o.pontos.filter((p) => p.cena === c.id); return l.length ? ['', `### Pontos de interesse em ${c.n}`, ...l.flatMap((p) => ['', `**${p.num}. ${p.n}**${p.so ? ' (escondido até alguém descobrir)' : ''}. ${p.x}`, '', ...p.rows.map((q) => `- ${linhaRow(q)}`), ...p.tools.map((t) => `- ${TOOLS.find((k) => k.id === t.t).n}: ${t.x}`), '', `Só o Mestre: ${p.oq}`])] : []; }),
    '', '## Preparar a caçada', '', `${o.preparo.n}. ${o.preparo.x} Teste em grupo, DT 7. Ideias: ${o.preparo.idea}.`, '', ...['Menos de 20 pontos', 'De 20 a 34', 'De 35 a 49', '50 ou mais'].map((t, i) => `- ${t}: ${o.preparo.faixas[i]}.`),
    '', '## Confronto em três fases', ...o.fases.flatMap((f, i) => ['', `### Fase ${i + 1}: ${f.n} (bônus de d${f.d})`, '', ...f.ler.split('\n').filter(Boolean).map((l) => `> ${l}`), '', ...(f.x ? [`${f.x} DT ${f.p.dt}.`, ''] : []), f.como]),
    '', '## Agentes prontos', ...m.agentes.flatMap((p) => ['', `### ${p.n}`, `${p.origem}, ${p.oficio}. Tem ${p.aparencia}. ${maius(p.jeito)}. No grupo, ${p.faz}.`, p.segredo])];
}
