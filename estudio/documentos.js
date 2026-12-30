// Pistas de verdade: a prova vira carta, jornal, laudo, recibo… com texto próprio, para entregar aos jogadores.
// k = { x: o que a pista é (o Mestre lê), doc: { tipo, topo, titulo, corpo, assina } } (os jogadores leem o doc)
import { sorte } from './sorte.js';
import { h, avisar } from './tela.js';
import { RASTRO } from './elementos.js';
import { DOCS_A } from './assim.js';

export const DOCS = { assim: DOCS_A, op: [['carta', 'Carta'], ['bilhete', 'Bilhete'], ['diario', 'Página de diário'], ['jornal', 'Jornal'], ['laudo', 'Laudo'], ['ocorrencia', 'Boletim de ocorrência'], ['recibo', 'Recibo'], ['prova', 'Ficha de evidência']], d2t: [['carta', 'Carta selada'], ['bilhete', 'Bilhete'], ['diario', 'Página de diário'], ['cartaz', 'Cartaz'], ['prova', 'Rol de achados']] };
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const pri = (n) => n.split(/\s+/)[0], maius = (s) => s.charAt(0).toUpperCase() + s.slice(1), sem = (s) => String(s || '').trim().replace(/[.\s]+$/, '');

// que papel combina com o que a pista diz
export function tipoDe(k, sis) {
  const x = k.x.toLowerCase(), t = /carta do morto|\bcarta\b/.test(x) ? 'carta' : /recibo|envelope de dinheiro|bolsa de moedas/.test(x) ? 'recibo' : /certid[ãa]o|laudo|registro de enterro|rem[ée]dio|erva que|marca no corpo|medi[çc][õo]es/.test(x) ? 'laudo' : /grava[çc][ãa]o|relato de quem|telefone|relat[óo]rio|pergaminho com/.test(x) ? 'ocorrencia' : /c[âa]ntico|instru[çc][ãa]o|pr[óo]prio punho|desenhos|o nome da pessoa/.test(x) ? 'diario' : /lista de nomes/.test(x) ? 'bilhete' : /ataques|foto|retrato antigo|desaparec/.test(x) ? 'jornal' : 'prova';
  return DOCS[sis].some(([id]) => id === t) ? t : { recibo: 'bilhete', laudo: 'diario', ocorrencia: 'diario', jornal: 'cartaz' }[t] || 'prova';
}

export function escrever(M, k, tipo = tipoDe(k, M.sis), vez = 0) {
  const r = sorte(`doc${M.id || M.semente}${k.id}${tipo}${vez}`), q = (p) => M.pessoas.find((x) => x.papel === p), V = q('vit') || M.pessoas[0], C = q('cul') || M.pessoas[1] || V, T = q('tes') || V, c = M.cenas.find((x) => x.id === k.cena) || M.cenas[0];
  const dia = r.int(3, 26), mes = MES[r.int(0, 11)], d = (n) => `${Math.max(1, dia - n)} de ${mes}`, nl = sem(M.lugar.n), eL = sem(M.lugar.em), cid = M.lugar.cidade || '', o = (p) => (p.g === 'f' ? 'a' : 'o'), hora = `${r.int(1, 4)}h${r.um(['07', '12', '33', '48'])}`, x = sem(k.x), num = r.int(1100, 9870);
  const cita = M.cenas[r.int(0, M.cenas.length - 1)].n.toLowerCase(), sinal = r.um(RASTRO[M.elemento] || ['as marcas no chão', 'o que se ouve depois do sino']);
  const em = /^[oa]s?\s/.test(sinal) ? 'n' + sinal : 'em ' + sinal;
  // o que a pista prova precisa estar no papel, com as palavras de quem escreveu
  const D = {
    carta: () => ({ topo: `${cid ? cid + ', ' : ''}${d(2)}`, titulo: `${pri(V.n)},`, corpo: r.um([
      `Sei que você não esperava uma carta minha, ainda mais agora. Não responda e não mostre isto a ninguém.\n\nEu ainda estou ${eL}. Não do jeito que contaram. Primeiro veio ${sinal}. Depois comecei a ouvir ${pri(C.n)} conversando do outro lado da parede, sempre às ${hora}, sempre com o seu nome no meio.\n\nSe chamarem você, não vá. Se já tiver ido, não aceite sair primeiro.`,
      `Escrevo porque prometi, e porque ninguém mais vai avisar. ${pri(C.n)} mentiu sobre aquela noite. Eu estava lá e vi quem segurava a porta.\n\nProcure onde combinamos: ${cita}. O que deixei está atrás do que não combina com o resto. Leve luz.\n\nQuando terminar de ler, queime. Eu li a minha duas vezes, e foi aí que começou ${sinal}.`]), assina: r.um(['Quem você enterrou', 'Você sabe quem']) }),
    bilhete: () => (/lista de nomes/i.test(x) ? { topo: '', titulo: r.um(['Ordem de chamada', 'Quem falta']), corpo: `${T.n}, ${r.int(1, 2)}h10. Feito.\n${V.n}, ${r.int(2, 3)}h40. Feito.\n${r.um(['O homem do portão', 'A moça do turno da noite'])}, 4h05. Feito.\n\nHoje, ${hora}:\n____________________`, assina: '' } : { topo: '', titulo: '', corpo: `${r.um([`Não use a entrada principal. ${maius(cita)}, ${hora}. Venha só.`, `Está tudo onde ${pri(C.n)} deixou. Não toque antes de ${hora}.`, `Se ${pri(T.n)} perguntar, você nunca esteve ${eL}.`])}\n\n${x}.`, assina: pri(C.n)[0] + '.' }),
    diario: () => ({ topo: d(1), titulo: '', corpo: `${r.um(['Terceira noite sem dormir.', 'Não contei para ninguém ainda.', 'Vou escrever antes que eu esqueça de novo.'])} ${maius(sinal)} voltou, mais forte perto daqui: ${cita}.\n\n${x}. Conferi três vezes. Não é coincidência.\n\n${pri(C.n)} diz que falta pouco e que ninguém vai sentir dor. Ontem ${pri(V.n)} disse a mesma frase, com a mesma voz.\n\nSe eu parar de escrever, não foi porque eu quis.`, assina: '' }),
    jornal: () => ({ topo: `${maius(d(3))} · Edição ${num}`, titulo: r.um([`Mistério ${eL} completa mais uma noite`, `Moradores evitam ${sem(M.lugar.com)} depois do anoitecer`, `Polícia não explica o que houve ${eL}`]), corpo: `${cid ? cid.toUpperCase() + '. ' : ''}O caso de ${V.n}, ${V.oficio}, continua sem resposta. Quem mora perto fala ${em} e pede que a área seja fechada.\n\n“Eu avisei que ia acontecer de novo”, disse ${T.n}, ${T.oficio}, que passou pelo local às ${hora}.\n\nNa redação, chegou sem remetente um envelope com uma única prova. ${x}.\n\nProcurad${o(C)} pela reportagem, ${C.n} não quis comentar e pediu que o nome não fosse publicado.`, assina: 'Da redação' }),
    laudo: () => ({ topo: `Registro nº ${num} · ${d(1)}`, titulo: /certid/i.test(x) ? 'Certidão de óbito' : 'Laudo de exame', corpo: `Examinad${o(V)}: ${V.n}, ${V.oficio}\nLocal: ${c.n}, ${nl}\nHora: ${hora}\n\n${x}.\n\nObservações: temperatura do corpo acima do esperado para o horário. Nenhum sinal de luta. A família não foi avisada, a pedido de ${C.n}.\n\nCausa: [riscado] ${r.um(['natural', 'queda', 'afogamento'])} [/riscado] em aberto`, assina: r.um(['Dr. H. Vasques', 'Dra. L. Monteiro']) }),
    ocorrencia: () => ({ topo: `BO nº ${num} · ${d(1)}, ${hora}`, titulo: /grava|telefone/i.test(x) ? 'Transcrição de áudio' : 'Boletim de ocorrência', corpo: `Comunicante: ${T.n}, ${T.oficio}\nLocal: ${c.n}, ${nl}\n\n${x}.\n\nO comunicante relata ${sinal}. Diz ter visto ${C.n} deixar o local [riscado] acompanhad${o(C)} de ${pri(V.n)}. [/riscado]\n\nPergunta: quem abriu a porta?\nResposta: [riscado] não estava trancada por fora [/riscado]\n\nEncerrado por ordem superior.`, assina: 'Plantão da noite' }),
    recibo: () => ({ topo: `Nº ${num}`, titulo: 'Recibo', corpo: `Recebi de: ${r.um(['pessoa que não quis se identificar', V.n])}\nReferente a: ${r.um(['guarda e silêncio', 'uso do local depois do horário', 'transporte de um volume fechado'])}\nLocal: ${c.n}\n\nDatas: ${d(14)}, ${d(9)}, ${d(4)}, ${d(0)}\n\n${/recibo/i.test(x) ? 'Sempre à noite. Nada foi perguntado, nada foi escrito além disto.' : x + '.'}`, assina: C.n }),
    prova: () => ({ topo: `Item ${r.int(2, 19)} · Caso ${num}`, titulo: M.sis === 'op' ? 'Ficha de evidência' : 'Rol de achados', corpo: `Encontrado em: ${c.n}, ${nl}\nPor: ${T.n}\nHora: ${hora}\n\nDescrição: ${x}.\n\nEstado: ${r.um(['limpo demais para o lugar', 'ainda morno ao ser recolhido', 'sem poeira, ao contrário do resto'])}.\n\nLiga-se a: ${V.n} e a mais alguém. Conferir ${C.n}.`, assina: '' }),
    cartaz: () => ({ topo: r.um(['Por ordem do conselho', 'Aviso ao povo']), titulo: r.um(['Procura-se', 'Recompensa']), corpo: `${V.n.toUpperCase()}\n${V.oficio}\n\nVist${o(V)} pela última vez perto daqui: ${cita}.\n\n${x}.\n\n${r.int(5, 40) * 10} moedas de ouro a quem trouxer notícia. Falar com ${C.n}.`, assina: '' }),
  };
  // no Assimilação não há polícia, laudo nem dinheiro: o papel é de quem troca, avisa e procura
  if (M.sis === 'assim') Object.assign(D, {
    recibo: () => ({ topo: `Troca ${num}`, titulo: 'Nota de troca', corpo: `Entregue por: ${r.um(['alguém que não quis dizer o nome', V.n])}\nEm troca de: ${r.um(['silêncio por uma lua', 'dois sacos de semente', 'passagem à noite'])}\nLugar: ${c.n}\n\n${x}.\n\nConferido e pesado. Não aceito devolução.`, assina: C.n }),
    prova: () => ({ topo: `Achado ${r.int(2, 19)}`, titulo: 'Registro de achado', corpo: `Encontrado em: ${c.n}, ${nl}\nPor: ${T.n}, ${T.oficio}\n\nDescrição: ${x}.\n\nEstado: ${r.um(['limpo demais para o lugar', 'ainda morno', 'com terra de outro lugar'])}.\n\nPertence a: ${V.n}, segundo quem viu. Perguntar a ${C.n}.`, assina: '' }),
    cartaz: () => ({ topo: 'Aviso do conselho', titulo: r.um(['Procura-se', 'Quem viu?']), corpo: `${V.n.toUpperCase()}\n${V.oficio}\n\nVist${o(V)} pela última vez perto daqui: ${cita}.\n\n${x}.\n\nQuem trouxer notícia come de graça por ${r.int(5, 20)} dias. Falar com ${C.n}.`, assina: '' }),
    diario: () => ({ topo: `Dia ${r.int(12, 340)} depois da chuva`, titulo: '', corpo: `${r.um(['Terceira noite sem dormir.', 'Não contei ao conselho ainda.', 'Escrevo no verso de um mapa porque o papel acabou.'])} ${maius(sinal)} voltou, mais perto daqui: ${cita}.\n\n${x}. Conferi três vezes.\n\n${pri(C.n)} diz que falta pouco e que é para o bem de todos. Ontem ${pri(V.n)} disse a mesma frase, com a mesma voz.\n\nSe eu não voltar, deixem a horta com quem cuida dela.`, assina: '' }),
    carta: () => ({ topo: `De ${nl}, por mão de carteiro`, titulo: `${pri(V.n)},`, corpo: `Sei que uma carta custa caro, então leia até o fim e queime.\n\n${x}. Eu vi, e ${pri(C.n)} viu que eu vi. Primeiro veio ${sinal}. Depois as pessoas pararam de perguntar.\n\nProcure onde combinamos: ${cita}. Leve luz e não vá só. Se ${pri(C.n)} oferecer companhia, diga que já tem.`, assina: r.um(['Quem ficou', 'Você sabe quem']) }),
  });
  const doc = { tipo, ...(D[tipo] || D.prova)() }, alfa = { conhecimento: 'sigilo', intencao: 'sigilo', transmissao: 'estrangeiro' }[M.elemento];
  // nos elementos que se manifestam por escrito, quem escreveu deixou o lugar da próxima busca cifrado
  if (alfa && ['carta', 'bilhete', 'diario'].includes(tipo)) doc.corpo += `\n\n[${alfa}]${cita}[/${alfa}]`;
  return doc;
}

// os dois alfabetos do grupo (renderer/rpg-op/alfabetos): o trecho entre as marcas sai desenhado com eles, e o texto continua
// editável. As marcas são as mesmas do RPGzitos, para o texto poder ser copiado de um para o outro
export const ALFABETOS = { sigilo: 'Sigilos de Conhecimento', estrangeiro: 'Sinais do Estrangeiro' };
// cifra: o que fica no lugar dos trechos em sigilos; sem ela, vai a tradução (só para o Mestre)
export const docTexto = (d, cifra = '$2') => [d.topo, d.titulo, d.corpo.replace(/\[riscado\]([^]*?)\[\/riscado\]/g, (_, t) => t.trim().replace(/\S/g, '█')), d.assina].map((t) => t && t.replace(/\[(sigilo|estrangeiro)\]([^]*?)\[\/\1\]/g, cifra)).filter(Boolean).join('\n\n');

// ------------------------------------------------------------ desenho
const LETRA = { mao: 'Caveat, "Segoe Print", cursive', maquina: '"Special Elite", "Courier New", monospace', jornal: '"Old Standard TT", Georgia, serif', titulo: 'Grenze, Georgia, serif' };
export async function pintarDoc(k, o, figura, foto) {
  const d = k.doc, W = 1000, r = sorte('papel' + k.id + d.corpo.length), sis = o.sis; await Promise.all([...Object.values(LETRA).map((f) => f.split(',')[0]), ...Object.values(ALFABETOS).map((f) => `"${f}"`)].map((f) => document.fonts.load(`30px ${f}`, 'Aç').catch(() => {})));
  const mao = ['carta', 'bilhete', 'diario'].includes(d.tipo), L = d.tipo === 'jornal' ? LETRA.jornal : mao ? LETRA.mao : sis === 'd2t' ? LETRA.titulo : LETRA.maquina, corp = d.tipo === 'bilhete' ? 58 : mao ? 45 : d.tipo === 'jornal' ? 27 : d.tipo === 'cartaz' ? 38 : 29, tinta = mao ? r.um(['#1f2a4d', '#241c18']) : '#231d19';
  const mede = document.createElement('canvas').getContext('2d'), alt = Math.round(corp * (mao ? 1.18 : 1.42)), mx = d.tipo === 'jornal' ? 70 : 96;
  // cada palavra vira { t, w, risca }; [riscado] cobre com tinta
  const fonteDe = (a) => (a ? `${Math.round(corp * 1.3)}px "${ALFABETOS[a]}", ${L}` : `${corp}px ${L}`);
  const linhas = (txt, larg) => { mede.font = `${corp}px ${L}`; const esp = mede.measureText(' ').width, out = []; let risca = false, alfa = ''; for (const par of txt.split('\n')) { let lin = [], w = 0; for (const p of par.replace(/\[\/?(?:riscado|sigilo|estrangeiro)\]/g, ' $& ').split(/\s+/).filter(Boolean)) { if (p === '[riscado]') { risca = true; continue; } if (p === '[/riscado]') { risca = false; continue; } const mc = /^\[(\/?)(sigilo|estrangeiro)\]$/.exec(p); if (mc) { alfa = mc[1] ? '' : mc[2]; continue; } mede.font = fonteDe(alfa); const lw = mede.measureText(p).width; if (lin.length && w + esp + lw > larg) { out.push(lin); lin = []; w = 0; } lin.push({ t: p, w: lw, risca, alfa }); w += (lin.length > 1 ? esp : 0) + lw; } out.push(lin); } return { out, esp }; };
  const colunas = d.tipo === 'jornal' ? 2 : 1, gap = 40, larg = (W - 2 * mx - gap * (colunas - 1)) / colunas, { out, esp } = linhas(d.corpo, larg), porCol = Math.ceil(out.length / colunas);
  mede.font = `600 60px ${L}`; const tl = d.tipo === 'jornal' ? 66 : d.tipo === 'cartaz' ? 112 : mao ? 54 : 46, quebra = (t, f, max) => { mede.font = f; const l = []; let s = ''; for (const p of t.split(/\s+/)) { if (s && mede.measureText(s + ' ' + p).width > max) { l.push(s); s = p; } else s = s ? s + ' ' + p : p; } return s ? [...l, s] : l; }, ft = `600 ${tl}px ${d.tipo === 'jornal' ? LETRA.jornal : d.tipo === 'cartaz' ? LETRA.titulo : L}`, tit = quebra(d.titulo || '', ft, W - 2 * mx);
  const cab = d.tipo === 'jornal' ? 190 : mao ? 90 : 120, hf = d.tipo === 'jornal' && foto ? 380 : 0, H = Math.max(d.tipo === 'bilhete' ? 620 : 1000, Math.min(2400, cab + (d.topo ? 60 : 0) + tit.length * tl * 1.06 + 40 + hf + porCol * alt + (d.assina ? 130 : 40) + 90));
  const cv = document.createElement('canvas'), M = 40; cv.width = W + 2 * M; cv.height = H + 2 * M; const g = cv.getContext('2d'); g.fillStyle = '#0d0b0c'; g.fillRect(0, 0, cv.width, cv.height);
  g.save(); g.translate(cv.width / 2, cv.height / 2); g.rotate(r.entre(-0.012, 0.012)); g.translate(-W / 2, -H / 2);
  // o papel: borda irregular, textura, manchas, dobras
  const antigo = sis === 'd2t' || ['carta', 'diario'].includes(d.tipo), borda = new Path2D(), p = antigo ? 7 : 2, ir = (x, y) => borda.lineTo(x + r.entre(-p, p), y + r.entre(-p, p)); for (let x = 0; x <= W; x += 24) ir(x, 0); for (let y = 0; y <= H; y += 24) ir(W, y); for (let x = W; x >= 0; x -= 24) ir(x, H); for (let y = H; y >= 0; y -= 24) ir(0, y); borda.closePath();
  g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fillStyle = d.tipo === 'jornal' ? '#d5cdb9' : antigo ? '#dcc9a0' : '#e3dcca'; g.fill(borda); g.shadowColor = 'transparent'; g.clip(borda);
  const tex = await figura('rpg-op/tex/paper.jpg'); if (tex) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = antigo ? 0.8 : 0.45; g.drawImage(tex, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  for (let i = 0; i < 4; i++) { const x = r() * W, y = r() * H, R = r.entre(60, 240), m = g.createRadialGradient(x, y, R * 0.6, x, y, R); m.addColorStop(0, 'rgba(110,72,30,.03)'); m.addColorStop(0.93, 'rgba(110,72,30,.08)'); m.addColorStop(1, 'rgba(110,72,30,0)'); g.fillStyle = m; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  if (sis === 'op' && o.elemento === 'sangue' && r.chance(0.6)) { g.fillStyle = 'rgba(94,10,14,.78)'; const X = r.um([W * 0.86, W * 0.12]), Y = H * r.entre(0.72, 0.94); for (let i = 0; i < 26; i++) { const a = r() * 7, q = r() ** 2 * 170; g.beginPath(); g.arc(X + Math.cos(a) * q, Y + Math.sin(a) * q, r.entre(1.5, 15) * (1 - q / 230), 0, 7); g.fill(); } }
  if (d.tipo === 'diario') { g.strokeStyle = 'rgba(70,90,130,.22)'; g.lineWidth = 1.5; for (let y = cab + 26; y < H - 30; y += alt) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.strokeStyle = 'rgba(160,50,50,.35)'; g.beginPath(); g.moveTo(mx - 24, 0); g.lineTo(mx - 24, H); g.stroke(); }
  g.fillStyle = tinta; g.strokeStyle = tinta; g.textBaseline = 'alphabetic'; let y = cab;
  if (d.tipo === 'jornal') { g.textAlign = 'center'; g.font = `600 84px ${LETRA.jornal}`; g.fillText(o.cidade && o.cidade.length < 14 ? `Folha de ${o.cidade}` : 'O Correio da Noite', W / 2, 108, W - 2 * mx); g.lineWidth = 3; for (const Y of [130, 178]) { g.beginPath(); g.moveTo(mx, Y); g.lineTo(W - mx, Y); g.stroke(); } g.font = `25px ${LETRA.jornal}`; g.fillText(d.topo, W / 2, 163); y = 178; }
  else if (d.topo) { g.textAlign = mao && d.tipo !== 'bilhete' ? 'right' : d.tipo === 'cartaz' ? 'center' : 'left'; g.font = `${mao ? 40 : 28}px ${L}`; g.fillText(d.topo, g.textAlign === 'right' ? W - mx : g.textAlign === 'center' ? W / 2 : mx, y); y += 26; }
  if (tit.length) { g.textAlign = ['cartaz'].includes(d.tipo) ? 'center' : 'left'; g.font = ft; for (const t of tit) { y += tl * 1.06; g.fillText(t, g.textAlign === 'center' ? W / 2 : mx, y); } if (!mao && d.tipo !== 'jornal') { g.lineWidth = 4; g.beginPath(); g.moveTo(mx, y + 20); g.lineTo(W - mx, y + 20); g.stroke(); y += 14; } }
  y += 34;
  if (hf) { const l = W - 2 * mx, a = hf - 30, k2 = Math.max(l / foto.width, a / foto.height); g.save(); g.beginPath(); g.rect(mx, y, l, a); g.clip(); g.filter = 'grayscale(1) contrast(1.1) brightness(1.7)'; g.drawImage(foto, mx + (l - foto.width * k2) / 2, y + (a - foto.height * k2) / 2, foto.width * k2, foto.height * k2); g.filter = 'none'; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#cfc6b0'; g.fillRect(mx, y, l, a); g.restore(); y += hf; }
  g.font = `${corp}px ${L}`; const y0 = y; g.textAlign = 'left';
  out.forEach((lin, i) => {
    const c = Math.floor(i / porCol); let X = mx + c * (larg + gap); const Y = y0 + ((i % porCol) + 0.8) * alt, tot = lin.reduce((s, q) => s + q.w, 0) + esp * (lin.length - 1); if (d.tipo === 'cartaz') X = (W - tot) / 2;
    lin.forEach((q, j) => { const dy = mao ? r.entre(-1.6, 1.6) : 0; g.font = fonteDe(q.alfa); g.fillText(q.t, X, Y + dy); if (q.risca) { g.save(); g.fillStyle = '#15110f'; g.fillRect(X - 5, Y - corp * 0.78, q.w + 10 + (lin[j + 1]?.risca ? esp : 0), corp * 1.02); g.restore(); } X += q.w + esp; });
  });
  y = y0 + porCol * alt;
  if (d.assina) { const f = d.tipo === 'jornal' ? `italic 26px ${LETRA.jornal}` : `${mao ? 54 : 62}px ${LETRA.mao}`; g.font = f; g.textAlign = 'right'; g.fillStyle = d.tipo === 'jornal' ? tinta : '#1f2a4d'; if (!mao && d.tipo !== 'jornal') { g.lineWidth = 1.5; g.beginPath(); g.moveTo(W - mx - 400, y + 88); g.lineTo(W - mx, y + 88); g.stroke(); } g.fillText(d.assina, W - mx - (mao || d.tipo === 'jornal' ? 0 : 30), y + 76, W - 2 * mx); }
  if (['laudo', 'ocorrencia', 'prova'].includes(d.tipo) && sis === 'op') { g.save(); g.translate(W - 220, 118); g.rotate(r.entre(-0.2, 0.12)); g.globalAlpha = 0.72; g.strokeStyle = g.fillStyle = '#8e1f22'; g.lineWidth = 6; g.strokeRect(-160, -40, 320, 80); g.textAlign = 'center'; g.font = `44px ${LETRA.maquina}`; g.fillText({ laudo: 'CÓPIA', ocorrencia: 'ARQUIVADO', prova: 'EVIDÊNCIA' }[d.tipo], 0, 17); g.restore(); }
  if (sis === 'd2t' && d.tipo === 'carta') { const s = g.createRadialGradient(140, H - 110, 6, 140, H - 110, 56); s.addColorStop(0, '#a32a2a'); s.addColorStop(1, '#5e1013'); g.fillStyle = s; g.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.284, q = r.entre(48, 58); g.lineTo(140 + Math.cos(a) * q, H - 110 + Math.sin(a) * q); } g.fill(); g.fillStyle = 'rgba(255,200,180,.6)'; g.textAlign = 'center'; g.font = `600 50px ${LETRA.titulo}`; g.fillText((d.assina || 'R')[0], 140, H - 94); }
  // dobras por último, por cima da tinta
  for (const f of d.tipo === 'bilhete' ? [0.5] : [0.34, 0.67]) { const Y = H * f, q = g.createLinearGradient(0, Y - 9, 0, Y + 9); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.48, 'rgba(60,40,20,.2)'); q.addColorStop(0.54, 'rgba(255,250,235,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, Y - 9, W, 18); }
  g.restore(); return cv;
}

// ------------------------------------------------------------ editar
export function abrirDoc(k, M, desenhar, mudou) {
  const dlg = document.getElementById('documento'), antes = k.doc; let d = { ...(k.doc || escrever(M, k)) }, vez = 0, conta = 0, u = null, esp;
  const im = h('img', { alt: 'Prévia do documento' }), campos = h('div', { class: 'ajustesA' });
  const pintar = async () => { const n = ++conta, cv = await desenhar({ ...k, doc: d }), b = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.88)); if (n !== conta || !dlg.open) return; if (u) URL.revokeObjectURL(u); u = URL.createObjectURL(b); im.src = u; }, logo = () => { clearTimeout(esp); esp = setTimeout(() => pintar().catch(() => {}), 350); };
  const cmp = (id, rot, ch, max, area) => { const e = h(area ? 'textarea' : 'input', { id, maxlength: max, ...(area ? { rows: 12 } : { type: 'text' }), oninput: () => { d[ch] = e.value; logo(); } }); e.value = d[ch] || ''; return h('div', { class: 'campo' }, h('label', { for: id }, rot), e); };
  // envolve o trecho selecionado com a marca; tocar de novo com o mesmo trecho tira
  const marcar = (m) => {
    const t = document.getElementById('dcCorpo'), txt = t.value; let a = t.selectionStart, b = t.selectionEnd; if (a === b) { t.focus(); return avisar('Selecione primeiro o trecho do texto.'); }
    while (a && /\S/.test(txt[a]) && /\S/.test(txt[a - 1])) a--; while (b < txt.length && /\S/.test(txt[b - 1]) && /\S/.test(txt[b])) b++; // palavra pela metade vira palavra inteira
    const x = txt.slice(a, b), ab = `[${m}]`, fe = `[/${m}]`, tem = x.startsWith(ab) && x.endsWith(fe), novo = tem ? x.slice(ab.length, -fe.length) : ab + x + fe;
    t.setRangeText(novo, a, b, 'select'); d.corpo = t.value; t.focus(); logo();
  };
  const montar = () => {
    const s = h('select', { id: 'dcTipo', onchange: () => { d = escrever(M, k, s.value, vez); montar(); logo(); } }, DOCS[M.sis].map(([v, t]) => h('option', { value: v }, t))); s.value = d.tipo;
    campos.replaceChildren(h('div', { class: 'campo' }, h('label', { for: 'dcTipo' }, 'Tipo de papel'), s), cmp('dcTopo', 'Data ou número', 'topo', 80), cmp('dcTit', 'Título', 'titulo', 100), cmp('dcCorpo', 'Texto que os jogadores leem', 'corpo', 1400, true), h('div', { class: 'linha' }, [['sigilo', 'Sigilos de Conhecimento'], ['estrangeiro', 'Sinais do Estrangeiro'], ['riscado', 'Cobrir com tinta']].map(([m, n]) => h('button', { type: 'button', onclick: () => marcar(m) }, n))), h('p', { class: 'dica' }, 'Selecione um trecho do texto e toque em uma das opções. Os jogadores veem os símbolos; a tradução fica só aqui, para você.'), cmp('dcAss', 'Assinatura', 'assina', 50));
  };
  const fim = (doc, t) => { if (doc) k.doc = doc; else delete k.doc; dlg.close(); mudou(); avisar(t); };
  dlg.onclose = () => { conta++; clearTimeout(esp); if (u) URL.revokeObjectURL(u); u = null; };
  dlg.replaceChildren(h('header', {}, h('h2', { id: 'dcTit0' }, k.n), h('button', { type: 'button', class: 'primary', onclick: () => fim(d, 'Documento guardado.') }, 'Guardar'), h('button', { type: 'button', onclick: () => dlg.close() }, 'Fechar')),
    h('div', { class: 'doccorpo' }, h('div', { class: 'docvista' }, im), h('div', { class: 'ambla' }, h('p', { class: 'dica' }, `O que ela prova: ${k.x}`), h('div', { class: 'linha' }, h('button', { type: 'button', onclick: () => { d = escrever(M, k, d.tipo, ++vez); montar(); logo(); } }, 'Escrever outro texto'), antes && h('button', { type: 'button', onclick: () => fim(null, 'A pista voltou ao papel simples.') }, 'Voltar ao papel simples')), campos)));
  montar(); dlg.showModal(); pintar().catch(() => avisar('Não consegui desenhar o documento. Tente de novo.'));
}
