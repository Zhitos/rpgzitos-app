// Da ideia à missão. Contas puras (sem tela): lê a ideia, procura no conteúdo do RPGzitos o que combina com ela e
// monta cenas, personagens, ameaças, pistas, trilha e sons. Nada sai daqui para a internet.
import { buscar } from './banco.js';
import { sorte, hash, norm } from './sorte.js';
import { docTexto } from './documentos.js';
import { noAcervo, inventar, criarFicha } from './ameacas.js';
import { valido } from './sistema.js';
import { itensDaMissao, rotuloItem } from './itens.js';
import { LUGARES, TEMAS, PESSOAS, JEITO, APARENCIA, PAPEIS } from './lexico.js';
import { JEITO_MISSAO, JEITO_ANTIGO } from './jeito.js';
import { adaptar } from './adaptar.js';
import { jornadaDe, linhasJornada } from './jornada.js';
import { PARTES, todosDe, purosDe, nomeEl, rotuloEl, ehComum, elementoDaIdeia, CLIMA, CLIMA_D2T, ELEM_RX } from './elementos.js';
import { LUGARES_A, COMUNS_A, FEM_A, NEUTRO_A, TEMAS_A, PESSOAS_A, APARENCIA_A, mudancaDe, PAPEIS_A, GERACOES, GANCHOS_A, VIRADAS_A, JEITO_A, TESTES_A, CATALOGO, textoTeste, linhasFichaA, custo } from './assim.js';

export const NIVEIS = [['iniciante', 'Iniciante', 0, 40], ['medio', 'Médio', 60, 140], ['avancado', 'Avançado', 150, 260], ['epico', 'Épico', 280, 999]];
const STOP = new Set('para com uma uns umas dos das que por seu sua seus suas mas mais muito onde quando como esta este isso ela ele eles elas tem ser sao foi era nao sem sob sobre entre ate depois antes cada todo toda todos todas quero missao grupo jogadores personagens agentes'.split(' '));
const palavras = (s) => [...new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.has(w)))];
const raiz = (w) => w.slice(0, Math.max(4, w.length - 2));
const maius = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const semPonto = (s) => s.trim().replace(/[.!…\s]+$/, '');
const temPalavra = (texto, p) => new RegExp(`(^|[^a-z0-9])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(texto);

// ------------------------------------------------------------ conteúdo do RPGzitos num formato só
export function acervo(D) {
  const op = [...(D.op?.ameacas || []), ...(D.hb?.ameacas || [])].map((a) => ({
    id: String(a.id || norm(a.n)), n: a.n, el: a.el || '', nd: a.vd || 0, tipo: a.tipo || 'Criatura', tam: a.tam || 'Médio', pv: a.pv, def: a.def, desl: a.desl || '', vul: a.vul || '', res: a.res || '',
    img: a.img || '', art: a.art || '', x: a.x || '', atk: (a.atk || []).map((k) => `${k.n} (${k.d}${k.tp ? ' ' + k.tp : ''})`), hab: (a.hab || []).map((k) => ({ n: k.n, x: k.x || '' })), fonte: a.fonte || 'Livro',
  }));
  const poder = (m) => (m.pv || 10) + (m.df || 0) * 2;
  const d2t = (D.d2t?.monsters || []).map((m) => ({
    id: 'd-' + norm(m.n).replace(/[^a-z0-9]+/g, '-'), n: m.n, el: '', nd: poder(m), tipo: ['Animais'].includes(m.g) ? 'Animal' : 'Criatura', tam: /gigante|mamute|baleia|hidra/i.test(m.n) ? 'Enorme' : /grande|urso/i.test(m.n) ? 'Grande' : 'Médio', pv: m.pv, def: m.df, desl: m.ds ? m.ds + 'm' : '', vul: '', res: '',
    img: '', art: '', x: `${m.g || ''} ${m.kd || ''} ${m.info || ''}`, atk: (m.atk || []).map((k) => `${k.n} (${k.d}${k.t ? ' ' + k.t : ''})`), hab: (m.ab || []).map((n) => ({ n, x: '' })), fonte: m.g || '', bruto: m,
  }));
  // as criadas no Studio entram na frente: citar o nome de uma delas na ideia já a escolhe
  const minhas = (D.minhas || []).map(noAcervo);
  // o Assimilação não traz bestiário no RPGzitos: o Studio tem o seu, com fichas montadas pela mesma régua das ameaças da pessoa
  const assim = CATALOGO.map((c) => ({ ...noAcervo({ ...criarFicha(D, { ...c, x: c.x + '.' }, 'assim'), base: true }), fonte: 'Studio' }));
  return { op: [...minhas.filter((a) => a.ficha.sis === 'op'), ...op], d2t: [...minhas.filter((a) => a.ficha.sis === 'd2t'), ...d2t], assim: [...minhas.filter((a) => a.ficha.sis === 'assim'), ...assim] };
}

// ------------------------------------------------------------ ler a ideia
export const lugaresDe = (sis) => (sis === 'assim' ? LUGARES_A : LUGARES.filter((l) => l.sis === '*' || l.sis === sis)), temasDe = (sis) => (sis === 'assim' ? TEMAS_A : TEMAS);
export function lerIdeia(ideia, sis, lista) {
  const t = norm(ideia);
  let lugar = null, pos = Infinity, gen = 'm', achou = '';
  for (const l of lugaresDe(sis)) {
    for (const [p, g] of Object.entries(l.pal)) {
      const m = new RegExp(`(^|[^a-z])${p}s?(?=$|[^a-z])`).exec(t);
      if (m && m.index + m[1].length < pos) [lugar, pos, gen, achou] = [l, m.index + m[1].length, g, m[0].slice(m[1].length)];
    }
  }
  let nomeLugar = '';
  if (lugar) {
    // norm() mantém o comprimento em textos com acento composto; se não, fica só a palavra encontrada
    const cru = ideia.normalize('NFC');
    const base = norm(cru).length === cru.length ? cru.slice(pos) : achou;
    nomeLugar = semPonto(base.split(/[,.;:!?\n()]|\s(?:onde|que|com|e|em|no|na|nos|nas|quando|para|por|mas|tem|está|esta|foi|é|aparece|aparecem|some|somem|desaparece|desaparecem|guarda|esconde|há|ha|sendo|ataca|perto|ao|assombrad[oa]s?)\s/i)[0]).replace(/(\s(?:d[aeo]s?|uma?|ao?))+$/i, '');
    if (sis === 'assim') nomeLugar = nomeLugar.split(/\s(?:virou|viraram|perdeu|parou|ficou|voltou|começou|está|antes|desde)\s/i)[0];
    if (nomeLugar.split(/\s+/).length > 6) nomeLugar = nomeLugar.split(/\s+/).slice(0, 6).join(' ');
  }
  const cidade = /\b(?:em|de)\s([A-ZÀ-Ú][\wÀ-ú]+(?:\s(?:d[aeo]s?\s)?[A-ZÀ-Ú][\wÀ-ú]+)*)/.exec(ideia)?.[1] || '';
  const mp = /(?:^|[^\wÀ-ú])(?:chamad[oa]|[Dd]r\.?a?|[Dd]outora?|[Pp]adre|[Ii]rmã|[Pp]rofessora?|[Dd]elegad[oa]|[Dd]etetive|[Rr]ei|[Rr]ainha|[Bb]arão|[Cc]apitã[o]?|[Mm]ago|[Bb]ruxa)\s+([A-ZÀ-Ú][\wÀ-ú]+(?:\s[A-ZÀ-Ú][\wÀ-ú]+)*)/.exec(ideia);
  const faz = mp && /\b(fazia|faz|lider|control|mato|sacrific|invoc|criou|traiu|culpad|escond)/.test(norm(ideia.slice(mp.index, mp.index + mp[0].length + 60)));
  const pessoa = mp ? { n: mp[1], papel: faz ? 'cul' : 'vit', g: /chamada|[Dd]ra|outora|rmã|essora|gada|ainha|apitã(?!o)|ruxa/.test(mp[0]) ? 'f' : 'm' } : null;
  const tema = temasDe(sis).map((x) => [x, t.match(new RegExp(x.rx.source, 'g'))?.length || 0]).sort((a, b) => b[1] - a[1])[0];
  // ameaça citada pelo nome (o nome mais longo ganha: "Zumbi de Sangue Bestial" antes de "Zumbi de Sangue")
  const citada = lista.filter((a) => a.n.length > 3 && (temPalavra(t, norm(a.n)) || temPalavra(t, norm(a.n) + 's'))).sort((a, b) => b.n.length - a.n.length)[0] || null;
  return { lugar, gen, nomeLugar, cidade, pessoa, tema: tema[1] ? tema[0] : null, citada, elemento: elementoDaIdeia(t, sis) || (sis === 'assim' ? adaptar(ideia).elemento : '') };
}

// ------------------------------------------------------------ campanha exportada do RPGzitos como contexto
export function lerCampanha(texto) {
  let d;
  try { d = JSON.parse(texto); } catch { return { err: 'Esse arquivo não é uma campanha do RPGzitos.' }; }
  if (d?.app !== 'rpgzitos' || d.type !== 'campaign') return { err: 'Esse arquivo não é uma campanha do RPGzitos. Na mesa, use Exportar no cartão da campanha.' };
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const lista = (v) => (Array.isArray(v) ? v : []);
  return {
    nome: s(d.campaign?.name, 60), sis: valido(d.sys),
    herois: lista(d.chars).map((c) => s(c?.d?.name, 60)).filter(Boolean).slice(0, 8),
    cenas: lista(d.scenes).map((c) => s(c?.name, 60)).filter(Boolean).slice(0, 20),
    diario: lista(d.diary).filter((e) => e?.title && e.t !== 'pn').map((e) => ({ t: s(e.title, 80), x: s(e.text, 600) })).slice(-40),
  };
}

// ------------------------------------------------------------ escolher ameaças do acervo
function pontuar(a, ps, el) {
  const nome = norm(a.n), corpo = norm(a.x + ' ' + a.hab.map((h) => h.n + ' ' + h.x).join(' '));
  let p = 0;
  for (const w of ps) {
    const r = raiz(w);
    if (nome.includes(r)) p += 6;
    else if (corpo.includes(r)) p += 1.2;
  }
  // o livro não tem criaturas das uniões: valem as dos dois elementos que as formam
  const els = PARTES[el] ? [el, ...PARTES[el]] : [el];
  if (el === 'realidade') p += a.tipo === 'Pessoa' ? 5 : a.el === 'conhecimento' ? 4 : 0; // gente comum serve o crime; a criatura que vem depois é das discretas
  else if (el && els.includes(a.el)) p += a.el === el ? 7 : 5;
  if (el && el !== 'realidade' && !a.el) p += els.some((e) => ELEM_RX[e].test(nome)) ? 7 : els.some((e) => ELEM_RX[e].test(corpo.replace(/(vulnerabilidade|imunidade) a \w+/g, ''))) ? 1.5 : 0;
  if (a.art) p += 1.5;
  if (a.tipo !== 'Criatura' && el !== 'humana') p -= 5;
  return p;
}
const frase = (a) => a.x.split(/(?<=[.!?])\s+/).map((s) => s.trim()).find((s) => /^[A-ZÀ-Ú]/.test(s) && s.length > 45 && s.length < 280 && /[.!?]$/.test(s)) || '';

// ------------------------------------------------------------ costura de texto
function costurar(txt, v, o = 'o') {
  const V = v.V;
  return txt
    .replace(/\{(vit|tes|sus|cul|ali)\.o\}/g, (_, k) => (v[k].g === 'f' ? 'a' : 'o'))
    .replace(/\{(vit|tes|sus|cul|ali)\}/g, (_, k) => v[k].n)
    .replace(/\{o\}/g, o)
    .replace(/\ba \{V\}/g, `à ${V}`).replace(/\bde \{V\}/g, `da ${V}`).replace(/\{V\}/g, `a ${V}`)
    .replace(/\{eL\}/g, v.eL).replace(/\bde \{L\}|\{dL\}/g, v.dL).replace(/\{L\}/g, v.L)
    .replace(/(^|[.!?]\s+)([a-zà-ú])/g, (_, a, b) => a + b.toUpperCase());
}

// no d2Trinities não há foto, telefone nem gravação
const antigo = (x) => [
  [/Uma foto antiga em que/, 'Um retrato antigo em que'], [/Uma foto do mesmo corredor/, 'Dois desenhos do mesmo corredor, um deles'], [/Uma certidão de óbito com a causa corrigida a caneta/, 'Um registro de enterro com a causa raspada e reescrita'],
  [/Uma gravação de (.*?) falando/, 'O relato de quem ouviu $1 falar'], [/O remédio que (.*?) tomava/, 'A erva que $1 mascava'], [/Um relatório com/, 'Um pergaminho com'], [/Um envelope de dinheiro/, 'Uma bolsa de moedas'], [/Um número de telefone que (.*?) atende em outra voz/, 'Um selo de cera que $1 jura não reconhecer'],
].reduce((t, [a, b]) => t.replace(a, b), x);

const ATOS = { 3: ['chegada', 'investigacao', 'confronto'], 4: ['chegada', 'investigacao', 'revelacao', 'confronto'], 5: ['chegada', 'testemunha', 'investigacao', 'revelacao', 'confronto'], 6: ['chegada', 'testemunha', 'investigacao', 'perseguicao', 'revelacao', 'confronto'] };
const ATO_NOME = { chegada: 'Chegada', testemunha: 'Conversa', investigacao: 'Investigação', perseguicao: 'Perseguição', revelacao: 'Revelação', confronto: 'Confronto' };
const TESTES = {
  op: { chegada: ['Percepção', 'Intuição'], testemunha: ['Diplomacia', 'Intuição'], investigacao: ['Investigação', 'Ocultismo'], perseguicao: ['Atletismo', 'Furtividade'], revelacao: ['Ocultismo', 'Vontade'], confronto: ['Vontade', 'Iniciativa'] },
  d2t: { chegada: ['Percepção', 'Sobrevivência'], testemunha: ['Diplomacia', 'Intuição'], investigacao: ['Obter Informações', 'Conhecimento Arcano'], perseguicao: ['Atletismo', 'Acrobacia'], revelacao: ['Conhecimento Arcano', 'Intuição'], confronto: ['Iniciativa', 'Meditação'] },
};
const HORAS = ['fim de tarde', 'noite', 'madrugada', 'amanhecer'];

// op: { ideia, sis, elemento, nivel, cenas, campanha }; banco: indexar(ideias do grupo), opcional
export function criarMissao(D, op, semente = 'a', banco = null) {
  const sis = valido(op.sis), as = sis === 'assim', TEMAS_S = temasDe(sis);
  let ideia = String(op.ideia || '').trim().slice(0, 1500);
  // sem ideia escrita, a missão parte de uma do banco
  if (!ideia && banco?.ideias.length) { const r0 = sorte(semente + 'banco'), l = banco.ideias.filter((i) => i.t === 'missao' || i.t === 'gancho'), q = r0.um(l.length ? l : banco.ideias); ideia = `${q.n ? semPonto(q.n) + '. ' : ''}${q.x}`.slice(0, 1500); }
  const r = sorte([semente, sis, ideia, op.elemento, op.nivel, op.cenas].join('|'));
  const lista = acervo(D)[sis];
  const li = lerIdeia(ideia, sis, lista);
  // a frase que o próprio Studio escreveu cita o lugar antigo; e quem já é conhecido volta como é, não como alguém novo
  if (op.antes?.auto) Object.assign(li, { lugar: null, nomeLugar: '', cidade: '', pessoa: null, tema: null });
  if (li.pessoa && op.antes?.pessoas.some((p) => norm(p.n).includes(norm(li.pessoa.n)))) li.pessoa = null;
  const camp = op.campanha || null;

  // lugar
  const antes = op.antes || null, foram = antes ? [antes.lugar, ...antes.usadas] : []; // continuação: de preferência, um lugar novo
  // sem elemento, a missão começa num lugar do dia a dia
  const COMUNS = as ? COMUNS_A : ['predio', 'reparticao', 'hospital', 'escola', 'pousada', 'vila', 'teatro', 'taverna', 'mansao'];
  const lugares = lugaresDe(sis).filter((l) => (!ehComum(op.elemento) || COMUNS.includes(l.id))), novos = lugares.filter((l) => !foram.includes(l.id));
  const lug = li.lugar || r.um(novos.length ? novos : lugares);
  const [padrao, gPadrao] = lug.padrao;
  const g = li.lugar ? li.gen : gPadrao;
  const nomeLugar = li.nomeLugar || padrao;
  const [art, em, de] = g === 'f' ? ['a', 'na', 'da'] : ['o', 'no', 'do'];
  const plural = /^(ruinas)$/.test(norm(nomeLugar).split(' ')[0]);
  const s = plural ? 's' : '';
  const proprio = r.um(lug.nomes);

  // tema, elemento e ameaças
  const tema = li.tema || r.um(TEMAS_S.filter((t) => t.id !== antes?.tema && !(op.elemento === 'humana' && ['criatura', 'doenca'].includes(t.id)))), volta = antes?.ameaca && !li.citada && lista.find((a) => a.id === antes.ameaca);
  const existe = (e) => (todosDe(sis).some(([id]) => id === e) ? e : '');
  let el = existe(op.elemento) || (volta && existe(antes.elemento)) || (li.citada?.el && li.citada.el !== 'realidade' && todosDe(sis).some(([id]) => id === li.citada.el) ? li.citada.el : '') || li.elemento;
  if (!el) el = r.um(purosDe(sis)); // as uniões são raras: só quando a ideia ou o Mestre pede
  const nivel = NIVEIS.find((n) => n[0] === op.nivel) || NIVEIS[1];
  const ordem = [...lista].sort((a, b) => a.nd - b.nd);
  const iN = NIVEIS.indexOf(nivel);
  const naFaixa = as ? lista.filter((a) => Math.abs(a.nd - iN - 1) < 2) : sis === 'op' ? lista.filter((a) => a.nd >= nivel[2] && a.nd <= nivel[3]) : ordem.slice(Math.floor((ordem.length * NIVEIS.indexOf(nivel)) / 4.6), Math.ceil((ordem.length * (NIVEIS.indexOf(nivel) + 1.6)) / 4.6));
  const ps = palavras(ideia);
  const rank = naFaixa.map((a) => [a, pontuar(a, ps, el) + r() * 3]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const chefe = li.citada || volta || (el === 'realidade' && rank.find((a) => a.tipo === 'Criatura')) || (el === 'humana' && tema.id === 'criatura' && rank.find((a) => a.tipo === 'Criatura')) || rank[0] || lista[0];
  const teto = Math.max(20, chefe.nd * 0.5);
  const menores = lista.filter((a) => a.id !== chefe.id && (as ? a.nd < 2 && a.nd <= chefe.nd : a.nd <= teto && a.nd >= teto * 0.1)).map((a) => [a, pontuar(a, ps, el) + (a.tipo === 'Pessoa' && !as ? 4 : 0) + r() * 4]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const capanga = menores[0] || null;

  // personagens
  const P = as ? PESSOAS_A : PESSOAS[sis];
  const usados = new Set((antes?.pessoas || []).map((p) => p.n.split(' ')[0]));
  const oficios = r.varios(lug.gente, lug.gente.length);
  const [sobrenomes, jeitos, aparencias] = [r.varios(P.s, 6), r.varios(JEITO, 6), r.varios(as ? APARENCIA_A : APARENCIA, 6)];
  const FEM = /^(enferm|psiquiatra x|t[ée]cnica|diretora|ex-aluna|inspetora|cozinheira|camareira|dona|benzedeira|herdeira|vizinha|caçadora|curandeira|freira|restauradora|devota|vi[uú]va|administradora|florista|engenheira|ge[óo]loga|capit[ãa]($| )|mec[âa]nica|atriz|iluminadora|crítica|pesquisadora|faxineira|princesa|taverneira|barda)/i;
  const segredos = (papel) => (as ? PAPEIS_A[papel] : PAPEIS[papel].segredo);
  const mudancas = new Set();
  const pessoa = (papel, i) => {
    const of = oficios[i % oficios.length];
    let g2 = (as ? FEM_A : FEM).test(of) ? 'f' : as && NEUTRO_A.test(of) ? r.um(['f', 'm']) : /^(psiquiatra|ex-paciente|hóspede|guia|agente|criança|legista|motorista|segurança|estagi)/i.test(of) ? r.um(['f', 'm']) : 'm';
    let nome;
    do nome = `${r.um(P[g2])} ${sobrenomes[i]}`; while (usados.has(nome.split(' ')[0]));
    usados.add(nome.split(' ')[0]);
    let extra;
    if (li.pessoa?.papel === papel) { nome = li.pessoa.n; g2 = li.pessoa.g; }
    if (sis === 'op') extra = r.um(D.op?.origens || [{ n: 'Desgarrado' }]).n;
    else if (as) extra = GERACOES[[2, 2, 1, 1, 0, 0][hash(semente + nome) % 6]]; // a mesma conta que dá a idade do retrato
    else extra = `${r.um(D.d2t?.races || [{ n: 'Humano' }]).n}, ${r.um(D.d2t?.classes || [{ n: 'Guerreiro' }]).n}`;
    const o = g2 === 'f' ? 'a' : 'o';
    const rot = { vit: 'Vítima', tes: 'Testemunha', sus: `Suspeit${o}`, cul: 'Responsável', ali: `Aliad${o}` }[papel];
    return { id: 'p' + (i + 1), papel, rotulo: rot, n: nome, g: g2, oficio: of, origem: extra, jeito: jeitos[i], aparencia: as ? `${aparencias[i]}, ${mudancaDe(sorte(`${semente}:corpo:${i}`), el, false, mudancas)}` : aparencias[i], segredo: r.um(segredos(papel)).replace(/\{o\}/g, o), arte: hash(semente + nome) };
  };
  const nCenas = Math.min(6, Math.max(3, +op.cenas || 4));
  const papeis = nCenas > 4 ? ['vit', 'cul', 'tes', 'sus', 'ali'] : ['vit', 'cul', 'tes', 'sus'];
  const pessoas = papeis.map(pessoa);
  // quem volta da missão anterior: o destino na sessão escolhe o papel; rosto, token e jeito vêm junto
  const voltam = [];
  if (antes) for (const [d, papel] of [['inimigo', 'cul'], ['sumiu', 'vit'], ['aliado', nCenas > 4 ? 'ali' : 'tes'], ['segue', 'sus'], ['segue', 'tes']]) {
    const i = pessoas.findIndex((p) => p.papel === papel), p = antes.pessoas.find((q) => q.destino === d && !voltam.includes(q)); if (!p || i < 0 || pessoas[i].volta || li.pessoa?.papel === papel) continue;
    const { id, papel: x1, rotulo, segredo, origem, destino, volta: x2, ...fica } = p, o2 = p.g === 'f' ? 'a' : 'o'; voltam.push(p);
    pessoas[i] = { ...pessoas[i], ...fica, origem, rotulo: pessoas[i].rotulo.replace(/^(Suspeit|Aliad)[oa]$/, `$1${o2}`), volta: antes.titulo, segredo: `${{ inimigo: `Escapou ${antes.eL} e sabe quem é cada um do grupo.`, sumiu: `Foi vist${o2} pela última vez ${antes.eL}, com o grupo.`, aliado: `Deve um favor ao grupo desde o que houve ${antes.eL}.`, segue: `Esteve ${antes.eL} e nunca contou tudo.` }[d]} ${r.um(segredos(papel)).replace(/\{o\}/g, o2)}` };
  }
  // ideias do grupo que têm a ver com esta missão; quanto mais parecida, mais chance de entrar
  const usadas = new Set();
  const doBanco = (tipos, quantas, extra = '') => {
    if (!banco) return [];
    const l = buscar(banco, `${ideia} ${extra}`, 40, (i) => tipos.includes(i.t) && !usadas.has(i) && !ideia.includes(i.x.slice(0, 200)));
    const out = l.filter(([, n]) => n >= l[0][1] * 0.35).map(([i, n]) => [i, n * r.entre(0.7, 1.3)]).sort((a, b) => b[1] - a[1]).slice(0, quantas).map(([i]) => i);
    out.forEach((i) => usadas.add(i));
    return out;
  };
  const contexto = `${nomeLugar} ${lug.id} ${nomeEl(el)} ${chefe.n}`;
  const seus = pessoas.filter((p) => !p.volta && p.papel !== li.pessoa?.papel && ['tes', 'sus', 'ali'].includes(p.papel));
  doBanco(['personagem'], 2, contexto).filter((i) => i.n).forEach((i, k) => {
    const p = seus[k]; if (!p) return;
    const fem = /\b(ela|mulher|menina|senhora|velha|irma|mae|filha|esposa|bruxa|doutora|dra)\b/.test(norm(`${i.n} ${i.x}`)) || (!/\b(ele|homem|menino|senhor|velho|irmao|pai|filho|padre|doutor|dr)\b/.test(norm(`${i.n} ${i.x}`)) && /a$/.test(norm(i.n.split(/\s/)[0])));
    Object.assign(p, { n: i.n.slice(0, 60), g: fem ? 'f' : 'm', arte: hash(semente + i.n), nota: i.x });
    if (p.papel !== 'tes') p.rotulo = p.rotulo.slice(0, -1) + (fem ? 'a' : 'o');
  });
  if (sis === 'op' && D.op?.insanidade?.length) pessoas[2].segredo += ` Desde então: ${r.um(D.op.insanidade).replace(/^./, (c) => c.toLowerCase())}`;
  const v = {
    ...Object.fromEntries(pessoas.map((p) => [p.papel, p])), V: `${chefe.tipo === 'Criatura' ? 'criatura' : 'ameaça'} ${chefe.n}`,
    L: `${art}${s} ${nomeLugar}`, eL: `${em}${s} ${nomeLugar}`, dL: `${de}${s} ${nomeLugar}`,
  };
  v.ali ||= v.tes;
  const cz = (t, o) => costurar(t, v, o), je = (as ? JEITO_A : JEITO_MISSAO)[el];
  const doEl = (t) => cz(sis === 'd2t' ? JEITO_ANTIGO.reduce((x, [a, b]) => x.replace(a, b), t) : t), causa = doEl(r.um(je.causa)), viu = doEl(r.um(je.viu)), regra = doEl(je.regra);

  // ligação com a campanha importada
  const heroi = camp?.herois?.length ? r.um(camp.herois) : '';
  const registro = camp?.diario?.length ? r.um(camp.diario) : null;
  const tab = D.op?.gerador || {};
  const [meuGancho] = doBanco(['gancho'], 1, contexto);
  const conhecido = pessoas.find((p) => p.volta && p.papel !== 'cul' && p.papel !== 'vit'), gancho = antes ? `Dias depois de “${antes.titulo}”, ${conhecido ? `${conhecido.n} procura o grupo: ${volta ? 'aquilo voltou' : 'há algo que ficou sem resposta'}` : `chega ao grupo uma prova de que ${volta ? 'aquilo voltou' : 'a história não terminou'}`}` : meuGancho ? meuGancho.x : as ? r.um(GANCHOS_A) : sis === 'op' ? r.um(tab.gancho || ['Um pedido de ajuda de um conhecido']) : r.um(['Um cartaz de recompensa rasgado ao meio', 'Um mensageiro que chegou sem a mensagem', 'Uma dívida cobrada em nome de um morto', 'Um pedido de ajuda de um conhecido']);
  const virada = as ? r.um(VIRADAS_A) : sis === 'op' ? r.um(tab.reviravolta || ['A criatura é uma vítima']) : r.um(['O aliado é o culpado', 'A criatura é uma vítima', 'Há duas ameaças, não uma', 'A solução exige sacrifício']);

  // cenas
  const atos = ATOS[nCenas];
  const [entrada, ...resto] = lug.comodos;
  const fim = resto.filter((c) => ['caverna', 'nave', 'cemiterio'].includes(c.arte));
  const ultimo = r.um(fim.length ? fim : resto);
  const meio = r.varios(resto.filter((c) => c !== ultimo), atos.length - 2);
  const locais = [entrada, ...meio, ultimo];
  const h0 = r.int(0, 1);
  const clima = r.varios((sis === 'd2t' ? CLIMA_D2T : CLIMA)[el], 3);
  // no Assimilação a dificuldade é o número de Sucessos, de 1 a 3
  const dt = as ? Math.min(3, 1 + iN) : (sis === 'op' ? 15 : 8) + NIVEIS.indexOf(nivel) * (sis === 'op' ? 5 : 2);
  const quantos = capanga ? r.int(2, 4) : 0, nCap = as && capanga && /^(Matilha|Bando|Grupo|Enxame|Tropa)/.test(capanga.x) ? 1 : quantos, caps = capanga && (nCap > 1 ? `${nCap}x ${capanga.n}` : `a ameaça ${capanga.n}`), pl = (s, p) => (nCap > 1 ? p : s);
  const pistaTxt = r.varios(tema.pistas, 3);
  const notas = {
    chegada: () => `${semPonto(gancho)} traz o grupo até aqui${heroi ? `. ${heroi} reconhece um detalhe do lugar` : ''}. Deixe claro o prazo: ${cz(tema.prazo).replace(/^./, (c) => c.toLowerCase())}`,
    testemunha: () => cz(`${viu} Mas esconde uma parte. Quem insistir com calma descobre que {vit} procurou {sus} na véspera.`),
    investigacao: () => cz(`${nCenas < 5 ? viu + ' ' : ''}Aqui está a prova que liga {vit} a {cul}. ${chefe.hab[0] ? `Os sinais no lugar combinam com “${chefe.hab[0].n}”, uma ${as ? 'ativação' : 'habilidade'} de {V}.` : 'As marcas são de {V}.'}${nCenas === 3 && capanga ? ` ${maius(caps)} ${pl('ataca', 'atacam')} quando a prova é encontrada.` : as && nCenas === 5 && capanga ? ` ${maius(caps)} ${pl('espera', 'esperam')} no caminho de volta: a jornada vira conflito.` : ''}`),
    perseguicao: () => cz(capanga ? `O grupo é notado. ${maius(caps)} ${pl('fecha', 'fecham')} a saída enquanto alguém corre com uma prova. Quem escapar vê {cul} ao longe.` : `O grupo é notado e precisa sair depressa. Quem escapar vê {cul} ao longe.`),
    revelacao: () => cz(`${tema.verdade} ${causa} Reviravolta sugerida: ${virada.toLowerCase()}.${nCenas === 4 && capanga ? ` Se o grupo demorar, ${pl('chega', 'chegam')} ${caps}.` : ''}`),
    confronto: () => cz(`${nCenas === 3 ? `${tema.verdade} ${causa} ` : ''}{V} aparece por inteiro. ${regra} ${chefe.vul ? `Fraqueza: ${semPonto(chefe.vul).replace(/ e$/, '')}. ` : ''}{cul} tenta impedir o grupo e pode ser convencid{cul.o} a parar.`),
  };
  const presentes = { chegada: ['ali'], testemunha: ['tes', 'sus'], investigacao: ['sus'], perseguicao: ['cul'], revelacao: ['vit', 'cul'], confronto: ['cul'] };
  if (nCenas < 5) presentes.investigacao = ['tes', 'sus'];
  const cenas = atos.map((ato, i) => {
    const l = locais[i];
    const am = ato === 'confronto' ? [chefe.id] : (ato === 'perseguicao' || (ato === 'revelacao' && nCenas === 4) || (ato === 'investigacao' && (nCenas === 3 || (as && nCenas === 5)))) && capanga ? [capanga.id] : [];
    const t = (as ? TESTES_A : TESTES[sis])[ato];
    return {
      id: 'c' + (i + 1), ato, atoNome: ATO_NOME[ato], n: l.n, hora: HORAS[Math.min(3, h0 + Math.floor((i * 3) / atos.length))], leitura: `${l.d} ${i ? clima[(i - 1) % clima.length] : ''}`.trim(),
      mestre: notas[ato](), testes: t.map((n, k) => ({ n, dt: as ? Math.min(3, dt + (ato === 'confronto' && !k ? 1 : 0)) : dt + (ato === 'confronto' ? 5 : 0) * (k ? 0 : 1) })), pessoas: presentes[ato].map((p) => pessoas.find((x) => x.papel === p)?.id).filter(Boolean),
      ameacas: am, qtd: ato === 'confronto' ? (chefe.tipo === 'Animal' ? 3 + (nCap % 3) : 1) : nCap, arte: { tipo: l.arte, s: hash(semente + i + l.n) }, mapa: { tipo: ['floresta', 'mar', 'cemiterio'].includes(l.arte) ? l.arte : l.arte === 'caverna' ? 'caverna' : l.arte === 'fachada' ? 'rua' : 'interno', s: hash(semente + 'm' + i) },
      sons: [...new Set([...l.som, ...(ato === 'confronto' ? ['criatura'] : ato === 'perseguicao' ? ['passos', 'portabate'] : [])])],
    };
  });

  // o resto do banco vira inspiração, cada ideia na cena em que mais combina
  for (const c of cenas) {
    const l = doBanco(c.ato === 'confronto' ? ['ameaca', 'item', 'cena', 'lugar', 'ideia', 'missao'] : ['lugar', 'cena', 'item', 'ideia', 'missao'], 2, `${contexto} ${c.n} ${c.leitura}`);
    if (l.length) c.banco = l.map((i) => ({ n: i.n, x: i.x, t: i.t }));
  }

  // pistas: três do tema e uma tirada do próprio acervo (ritual do elemento ou fraqueza da ameaça)
  const onde = cenas.slice(0, -1);
  const pistas = pistaTxt.map((x, i) => ({ id: 'k' + (i + 1), n: ['Rastro', 'Ligação', 'Prova principal'][i], x: cz(sis === 'd2t' ? antigo(x) : x), cena: onde[i % onde.length].id, img: '' }));
  doBanco(['pista'], 2, contexto).forEach((i, k) => Object.assign(pistas[k], { x: i.x.slice(0, 700), n: i.n || pistas[k].n }));
  const rit = sis === 'op' ? (D.op?.rituais || []).filter((x) => (PARTES[el] || [el]).some((e) => x.el?.includes(e)) && x.img?.length && x.ci <= 1 + NIVEIS.indexOf(nivel)) : [];
  if (rit.length) {
    const q = r.um(rit);
    pistas.push({ id: 'k4', n: `Símbolo: ${q.n}`, x: `O símbolo do ritual ${q.n} (${q.ci}º círculo) foi traçado aqui. Ocultismo DT ${dt} revela o que ele faz: ${semPonto((q.x || '').split(/(?<=\.)\s/)[0]).slice(0, 220)}.`, cena: onde[onde.length - 1].id, img: 'rpg-op/rituais/' + q.img[0] });
  } else pistas.push({ id: 'k4', n: 'Sinal da criatura', x: cz(chefe.hab[0] ? `Marcas que só fazem sentido para quem conhece “${chefe.hab[0].n}”. São de {V}.` : 'Um rastro fresco deixado por {V}.'), cena: onde[onde.length - 1].id, img: '' });

  // o que só este elemento deixa para trás; o teste conta mais do que os olhos veem
  r.varios(je.pistas, 2).forEach(([n, x, sOp, sD2t, mais], i) => { const s = sis === 'd2t' ? sD2t : sOp; pistas.push({ id: 'k' + (6 + i), n: doEl(n), x: doEl(x), cena: onde[(i + 1) % onde.length].id, img: '', mais: { n: s, dt, x: maius(doEl(mais)) + '.' } }); });

  if (antes) {
    const morto = antes.pessoas.find((p) => p.destino === 'morreu'), x = morto ? `Uma carta com a letra de ${morto.n}, com data de depois da morte. Cita o que houve ${antes.eL}.` : volta ? `As mesmas marcas deixadas por ${antes.nomeAmeaca} ${antes.eL}, feitas há menos de um dia.` : `Um recorte sobre o que houve ${antes.eL}, com o rosto de alguém do grupo circulado.`;
    pistas.push({ id: 'k5', n: 'Eco da missão anterior', x, cena: cenas[0].id, img: '' });
  }

  const fichas = [chefe, ...(capanga && cenas.some((c) => c.ameacas.includes(capanga.id)) ? [capanga] : [])].map((a, i) => ({
    id: a.id, n: a.n, papel: i ? 'Capangas' : 'Ameaça principal', el: a.el, nd: sis === 'op' ? a.nd : 0, pv: a.pv, def: a.def, desl: a.desl, tam: a.tam, tipo: a.tipo, vul: semPonto(a.vul).replace(/ e$/, ''), atk: a.atk.slice(0, 3), hab: a.hab.slice(0, 4).map((h) => h.n), img: a.img, art: a.art, x: frase(a), fonte: a.fonte, ...(a.ficha ? { ficha: a.ficha } : {}), ...(a.foto ? { foto: a.foto } : {}),
    porque: i ? 'Fraca o bastante para vir em grupo antes do confronto.' : a.ficha && !a.ficha.base ? 'Criada por você.' : a === volta && !li.citada ? `Escapou em “${antes.titulo}” e voltou.` : li.citada ? 'Você citou essa ameaça na ideia.' : as && a.el === el ? (el === 'humana' ? 'É gente, como o resto desta história.' : `Tem uma mutação ${nomeEl(el).toLowerCase()} e combina com a ideia.`) : a.el === el ? `É do elemento ${nomeEl(el)} e combina com a ideia.` : PARTES[el]?.includes(a.el) ? `É de ${nomeEl(a.el)}, uma das partes de ${nomeEl(el)}.` : 'É a que mais combina com a ideia nesse nível.',
  }));

  const elNome = nomeEl(el);
  const titulo = r.chance(0.55) ? r.um(tema.titulos) : `${maius(r.um(['a noite', 'o segredo', 'a dívida', 'o silêncio']))} ${v.dL}${li.nomeLugar || r.chance(0.5) ? '' : ' ' + proprio}`;
  // no Assimilação a jornada e os confrontos são o centro: a região, cada trecho entre as cenas e o que o Studio entendeu do texto
  const adaptacao = as ? adaptar(ideia) : null, jornada = as ? jornadaDe(D, r, { lug, cenas, iN, el }) : null;
  const entendeu = as ? [li.lugar && `Lugar: ${li.nomeLugar || lug.n}`, li.pessoa && `${li.pessoa.papel === 'cul' ? 'Responsável' : 'Vítima'}: ${li.pessoa.n}`, li.citada && `Ameaça: ${li.citada.n}`, li.tema && `Trama: ${li.tema.tab}`, li.elemento && `Mutação: ${nomeEl(li.elemento)}`].filter(Boolean) : [];
  const m = {
    v: 1, semente, criada: 0, sis, op: { ...op, antes: undefined, ideia, campanha: camp }, titulo, ideia, elemento: el, elNome, nivel: nivel[0], nivelNome: nivel[1],
    ...(as ? { jornada, adaptacao, entendeu } : {}),
    lugar: { id: lug.id, n: nomeLugar, com: v.L, em: v.eL, proprio, cidade: li.cidade },
    resumo: `${ideia ? semPonto(ideia) + '. ' : ''}${cz(tema.crime)}`, gancho: semPonto(gancho) + (registro ? `. Ligação com a campanha: “${registro.t}”` : '') + '.', verdade: `${cz(tema.verdade)} ${causa}`, regra, fim: doEl(je.fim[0]), ruim: doEl(je.fim[1]), prazo: cz(tema.prazo), virada: semPonto(virada) + '.',
    cenas, pessoas, ameacas: fichas, pistas,
    trilha: [
      { id: 't1', n: 'Exploração', uso: `Toca ${v.eL}, enquanto o grupo procura.`, humor: 'exploracao', s: hash(semente + 't1') },
      { id: 't2', n: 'Tensão', uso: 'Quando algo está errado e ninguém sabe o quê.', humor: 'tensao', s: hash(semente + 't2') },
      { id: 't3', n: 'Confronto', uso: `Quando ${v.V.startsWith('criatura') ? 'a criatura' : 'a ameaça'} aparece.`, humor: 'confronto', s: hash(semente + 't3') },
    ],
  };
  if (antes) m.antes = { titulo: antes.titulo };
  m.tema = tema.id;
  if (camp) m.campanha = { nome: camp.nome, herois: camp.herois };
  // quem cita uma ameaça pelo nome, ou deixou uma solta na missão anterior, quer ela mesma
  if (op.criatura === 'nova' && !li.citada && !volta) inventar(D, m, NIVEIS.indexOf(nivel), r);
  m.itens = itensDaMissao(D, m, op.itens, antes?.itens);
  return m;
}

// texto corrido, para guardar ou imprimir
export function missaoTexto(m) {
  const nome = (id) => m.pessoas.find((p) => p.id === id)?.n || m.ameacas.find((a) => a.id === id)?.n || id;
  return [
    `# ${m.titulo}`, '', ...(m.saga ? [`Missão ${m.saga.cap} da campanha “${m.saga.nome}”.`, ''] : []), ...(m.antes?.texto ? [`Antes: ${m.antes.texto}`, ''] : []), m.resumo, '', `- ${rotuloEl(m.sis)}: ${m.elemento === 'realidade' ? 'nenhum (mundo real)' : m.elemento === 'humana' ? 'nenhuma (conflito humano)' : m.elNome}`, `- Nível: ${m.nivelNome}`, `- Gancho: ${m.gancho}`, `- Prazo: ${m.prazo}`, '', '## O que está acontecendo (só o Mestre)', '', m.verdade, '', `Reviravolta: ${m.virada}`, ...(m.regra ? ['', `No confronto: ${m.regra}`, '', `Se o grupo vencer: ${m.fim}`, '', `Se o grupo falhar: ${m.ruim}`] : []), '', '## Cenas',
    ...m.cenas.flatMap((c, i) => ['', `### ${i + 1}. ${c.n} (${c.atoNome.toLowerCase()}, ${c.hora})`, '', `> ${c.leitura}`, '', c.mestre, ...(c.banco || []).map((b) => `\nDas suas ideias: ${b.n ? b.n + ': ' : ''}${b.x}`), '', `Testes: ${c.testes.map((t) => textoTeste(t, m.sis)).join(', ')}`, `Presentes: ${[...c.pessoas.map(nome), ...c.ameacas.map((a) => `${c.qtd}x ${nome(a)}`)].join(', ') || 'ninguém'}`]),
    ...(m.jornada ? ['', '## Jornada', '', ...linhasJornada(m.jornada).map((l) => `- ${l}`)] : []),
    ...(m.sis === 'assim' ? ['', '## Confrontos', '', ...m.cenas.filter((c) => c.ameacas.length).map((c) => `- ${c.n}: ${c.qtd > 1 ? c.qtd + 'x ' : ''}${nome(c.ameacas[0])}. Veja os objetivos e as ativações em Ameaças.`)] : []),
    ...(m.entendeu?.length ? ['', '## O que o Studio entendeu do seu texto', '', ...m.entendeu.map((l) => `- ${l}`)] : []),
    ...(m.adaptacao?.estrangeiro ? ['', '## Adaptação para o Assimilação', '', ...m.adaptacao.notas.map((l) => `- ${l}`), ...m.adaptacao.testes.map(([de, para]) => `- Teste de ${de}: ${para}.`)] : []),
    '', '## Personagens', ...m.pessoas.flatMap((p) => ['', `### ${p.n}`, `${p.rotulo}, ${p.oficio} (${p.origem}). Aparência: ${p.aparencia}. ${maius(p.jeito)}.`, `Segredo: ${p.segredo}`, ...(p.nota ? [`Das suas ideias: ${p.nota}`] : [])]),
    '', '## Ameaças', ...m.ameacas.flatMap((a) => (a.ficha?.sis === 'assim' ? ['', `### ${a.n}`, `${a.papel}. ${[...linhasFichaA(a.ficha), ['Saúde do token', a.pv], ['Fraqueza', a.vul]].map((l) => l.join(': ')).join('. ')}.`, '', ...a.ficha.at.map((q) => `- **${q.n}** (${custo(q.c)}): ${q.x}`)] : ['', `### ${a.n}`, `${a.papel}. ${a.nd ? `VD ${a.nd}, ` : ''}PV ${a.pv}, Defesa ${a.def}. Ataques: ${a.atk.join('; ') || 'nenhum'}. Habilidades: ${a.hab.join(', ') || 'nenhuma'}.`, ...(a.ficha?.sis === 'op' ? a.ficha.hab.map((q) => `- **${q.n}**${q.t ? ` (${q.t})` : ''}: ${q.x}`) : [])])),
    ...(m.itens?.length ? ['', '## Itens', ...m.itens.map((i) => `- **${i.n}**${rotuloItem(i, m) ? ` (${rotuloItem(i, m)})` : ''}: ${i.x}`)] : []),
    '', '## Pistas', ...m.pistas.map((p) => `- **${p.n}** (${m.cenas.find((c) => c.id === p.cena)?.n}): ${p.x}${p.mais ? ` ${textoTeste(p.mais, m.sis)}: ${p.mais.x}` : ''}${p.doc ? `\n\n${docTexto(p.doc).split('\n').map((l) => '  > ' + l).join('\n')}\n` : ''}`), '',
  ].join('\n');
}
