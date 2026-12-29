// Testes das missões prontas (pacote .rpgmissao, roteiro e arsenal) com uma missão inventada. Rode com: npm run test:missoes
import { fileURLToPath } from 'node:url';
const P = fileURLToPath(new URL('../renderer/rpg/', import.meta.url));
const M = await import(P + 'missao-dados.js');
const { packCampaign, buildImport } = await import(P + 'backup.js');
const { SYSTEMS, systemOf } = await import(P + 'systems.js');
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FALHOU:', msg); } else console.log('ok  ', msg); };

const campaign = {
  campaign: { name: 'O farol apagado', desc: 'Missão de teste.' },
  state: { map: { cols: 20, rows: 12, img: 'mapa' }, sceneName: 'Praia', sc: 'main' },
  scenes: [{ id: 'torre', name: 'Torre', ord: 1, open: false, free: true, map: { cols: 10, rows: 10, img: 'mapa' } }],
  chars: [{ id: 'lia', d: { sys: 'op2', name: 'Lia', img: 'mapa', tkf: true, at: { fis: 8, men: 8, emo: 6 }, inv: [{ n: 'Corda', esp: 0.5, img: 'mapa' }] } }],
  tokens: [
    { id: 'tk1', cid: 'lia', x: 2, y: 3, sz: 1, sc: 'main' },
    { id: 'tk2', x: 5, y: 5, sz: 2, sc: 'torre', side: 'e', hid: true, img: 'mapa', tkf: true, npc: { n: 'Vigia', src: 'Vigia', at: { fis: 8, men: 6, emo: 6 }, sk: { luta: 8 }, pv: 20, pvMax: 20, rd: 5, atk: [{ n: 'Remo', a: 8, s: 8, m: 2, rg: 'cac' }],
      hab: [{ n: 'Apito', f: 'ger', x: 'Assusta quem ouve.', r: [{ t: 'dano', d: '2d6', l: 'Susto', emo: 1 }, { t: 'teste', sk: 'luta', vs: 'oposto' }, { t: 'atk', n: 'Remo' }, { t: 'dano', d: '99x' }, { t: 'xss' }] }, { n: '' }], fs: [{ n: 'Calmo' }, { n: 'Furioso', d: 6 }], fi: 7, rdx: ['fogo', 'nada'] } },
  ],
  diary: [
    { id: 'p1', t: 'o2poi', num: '1', title: 'Lâmpada', x: 'Está fria.', gx: 'Só para o Mestre.', gp: 'Farol', hid: true, rows: [{ sk: 'percepcao', dt: 8, x: 'O vidro foi trocado.', fs: [{ f: 'mar', k: 'aud', n: 'Ondas' }] }], tools: [{ t: 'cam', x: 'Um vulto.', fs: [{ f: 'mapa', k: 'img' }] }], imgs: [{ f: 'mapa', x: 'A lâmpada' }] },
    { id: 'p2', t: 'o2poi', num: '1+', title: 'Fundo falso', gp: 'Farol', so: 1, hid: true, rows: [{ sk: 'crime', dt: 10, x: 'Há uma chave.' }] },
    { id: 'r1', t: 'rot', ord: 1, ep: 'Começo', title: 'A praia', bl: [{ t: 'ler', x: 'O farol não acendeu.' }, { t: 'img', h: 'Farol', f: 'mapa', hd: 1 }, { t: 'tri', h: 'Mar', f: 'mar' }, { t: 'sc', h: 'Torre', sc: 'torre' }, { t: 'inv', h: 'Farol', gp: 'Farol', amb: 'tenso' }] },
    { id: 'a1', t: 'ars', ord: 1, title: 'Barco', items: [{ n: 'Lanterna', esp: 1, pr: 1, q: 1 }, { n: 'Arpão', esp: 2, w: true, m: 3, rg: 'dist' }] },
  ],
};
const man = { id: 'farol-teste', ver: 1, sys: 'op2', name: 'O farol apagado', desc: 'Teste', info: '2 jogadores', cover: 'mapa', campaign };
const enc = (s) => new TextEncoder().encode(s);
const pack = M.packMission(man, { mapa: { type: 'image/png', name: 'mapa.png', data: enc('IMAGEM') }, mar: { type: 'audio/mpeg', name: 'mar.mp3', data: enc('SOM-DO-MAR') } });

// pacote
const r = await M.readMission(pack);
ok(!r.err && r.man.name === 'O farol apagado' && r.man.cover === 'mapa', 'abre o pacote que montou');
ok((await M.missionFile(pack, r.base, r.man.files.mapa).text()) === 'IMAGEM' && (await M.missionFile(pack, r.base, r.man.files.mar).text()) === 'SOM-DO-MAR', 'cada arquivo volta inteiro');
ok(M.missionFile(pack, r.base, r.man.files.mar).type === 'audio/mpeg', 'cada arquivo volta com o tipo certo');
ok((await M.readMission(new Blob(['qualquer coisa comprida']))).err && (await M.readMission(new Blob([]))).err && (await M.readMission(null)).err, 'recusa outros arquivos');
ok((await M.readMission(pack.slice(0, pack.size - 4))).err, 'recusa um pacote cortado no meio');
ok((await M.readMission(M.packMission(man, { x: { type: 'text/html', name: 'x.html', data: enc('<b>') } }))).err, 'recusa tipo de arquivo que não é imagem, som ou vídeo');
ok(M.cleanMission({ ...r.man, v: 99 }).err && M.cleanMission({ ...r.man, id: '../x' }).err && M.cleanMission({ ...r.man, campaign: null }).err, 'recusa versão mais nova, id estranho e pacote sem campanha');

// roteiro
const st = M.cleanStep({ title: 'X', bl: [{ t: 'ler', x: 'a' }, { t: 'xss', x: 'b' }, { t: 'des', ty: 'nada' }, { t: 'des', ty: 'ext', p: { dt: 7, open: true, __proto__: 1, ruim: { a: 1 } } }, { t: 'aba', tab: 'config' }, { t: 'cnt', n: 99 }, null, { t: 'gm' }] });
ok(st.bl.map((b) => b.t).join() === 'ler,des,cnt' && st.bl[2].n === 12, 'só passam os blocos conhecidos, com limites');
ok(JSON.stringify(st.bl[1].p) === '{"dt":7,"open":true}', 'opções do desafio só com valores simples');
ok(M.cleanStep({ title: ' ' }) === null && M.cleanStep(null) === null, 'passo sem título não vale');
ok(M.stepFiles({ bl: [{ f: 'a' }, { f: 'a' }, { f: 'b' }, {}] }).join() === 'a,b', 'arquivos do passo, sem repetir');
ok(M.pvFor([50, 60, 70], 2) === 50 && M.pvFor([50, 60, 70], 3) === 50 && M.pvFor([50, 60, 70], 4) === 60 && M.pvFor([50, 60, 70], 6) === 70 && M.pvFor([40], 5) === 40, 'vida da criatura pelo número de jogadores');

// arsenal
const ars = M.cleanArs({ title: 'Armas', items: [{ n: 'Faca', esp: 0.5, w: true, m: 2 }, { n: '' }, { n: 'Kit', esp: 999, pr: 50, q: 1 }] });
ok(ars.items.length === 2 && ars.items[0].esp === 0.5 && ars.items[1].esp === 20 && ars.items[1].pr === 6 && ars.items[1].q === 1 && ars.rev === true, 'itens do arsenal com limites');

// vira campanha
let n = 0;
const ctx = (imgId) => ({ rid: (k = 10) => ('id' + (++n).toString(36)).padEnd(k, '0'), cleanChar: systemOf('op2').cleanChar, sysOk: (id) => Object.hasOwn(SYSTEMS, id), uidOk: () => false, me: 'gm', imgId });
const out = buildImport({ app: 'rpgzitos', type: 'campaign', v: 1, sys: 'op2', ...r.man.campaign }, ctx((k) => ({ mapa: 'f:' + 'a'.repeat(24), mar: 'f:' + 'b'.repeat(24) })[k] || ''));
ok(!out.err, 'a missão vira campanha: ' + (out.err || 'sem erro'));
const by = (k, t) => out.recs.filter((x) => x.k === k && (!t || x.t === t));
const rot = by('rpgd', 'rot')[0], torre = by('rpgn')[0], poi = by('rpgd', 'o2poi');
ok(rot?.bl.length === 5 && rot.bl[1].f === 'f:' + 'a'.repeat(24) && rot.bl[2].f === 'f:' + 'b'.repeat(24) && rot.bl[3].sc === torre.id, 'roteiro aponta para os arquivos e a cena novos');
ok(poi.length === 2 && poi.every((p) => p.gp === 'Farol' && p.hid && p.rows.length === 1) && poi.some((p) => p.so) && poi.some((p) => p.gx), 'pontos de interesse chegam escondidos, com pistas, grupo e notas');
ok(by('rpgd', 'ars')[0]?.items.length === 2, 'arsenal chega inteiro');
const vig = by('rpgk').find((t) => t.npc);
ok(vig?.hid && vig.tkf && vig.npc.pvMax === 20 && vig.npc.rd === 5 && vig.npc.atk?.length === 1 && vig.npc.at?.fis === 8 && vig.sc === torre.id, 'criatura do Ordem 2 chega completa e escondida');
ok(by('rpgk').some((t) => t.cid === by('rpgc')[0].id) && by('rpgc')[0].d.name === 'Lia', 'personagem pronto no mapa');

// ida e volta pelo "Exportar campanha"
const data = JSON.parse(JSON.stringify(packCampaign({ cp: out.cp, sys: 'op2', state: out.recs.find((x) => x.k === 'rpgs') || {}, scenes: by('rpgn'), chars: by('rpgc'), tokens: by('rpgk'), diary: by('rpgd') }, (id) => (id ? 'k' + id.slice(2, 4) : ''))));
const back = buildImport(data, ctx((k) => (k === 'kaa' ? 'f:' + 'c'.repeat(24) : k === 'kbb' ? 'f:' + 'd'.repeat(24) : '')));
ok(!back.err, 'a campanha exportada volta: ' + (back.err || 'sem erro'));
const b2 = (t) => back.recs.filter((x) => x.k === 'rpgd' && x.t === t);
ok(b2('rot')[0]?.bl.length === 5 && b2('rot')[0].bl[1].f === 'f:' + 'c'.repeat(24) && b2('rot')[0].bl[3].sc === back.recs.find((x) => x.k === 'rpgn').id, 'roteiro sobrevive a exportar e importar');
ok(b2('o2poi').every((p) => p.rows.length === 1 && p.gp === 'Farol') && b2('ars')[0]?.items[0].q === 1, 'pistas e arsenal sobrevivem a exportar e importar');

// arquivos do quadro e dos itens
ok(torre.free === true && back.recs.find((x) => x.k === 'rpgn')?.free === true && !back.recs.find((x) => x.k === 'rpgs').mfree, 'a permissão de ver a cena sem token sobrevive a importar e exportar');
const F = (l, p) => { const e = l.find((x) => x.t === 'o2poi' && x.title === 'Lâmpada'); return [e?.imgs?.[0].f, e?.tools?.[0].fs?.[0].f, e?.rows[0].fs?.[0].f].join() === [p[0], p[0], p[1]].join(); };
ok(F(out.recs, ['f:' + 'a'.repeat(24), 'f:' + 'b'.repeat(24)]) && by('rpgc')[0].d.inv[0].img === 'f:' + 'a'.repeat(24), 'imagens do quadro, das ferramentas e do item apontam para os arquivos novos');
ok(F(back.recs, ['f:' + 'c'.repeat(24), 'f:' + 'd'.repeat(24)]) && back.recs.find((x) => x.k === 'rpgc').d.inv[0].img === 'f:' + 'c'.repeat(24), 'e sobrevivem a exportar e importar');
const pa = M.cleanArs({ title: 'X', items: [{ n: 'Chave', img: 'mapa' }, { n: 'Pó', img: 'https://x' }] }, { file: (k) => 'k-' + k });
ok(pa.items[0].img === 'k-mapa' && !pa.items[1].img, 'item do arsenal com imagem');

// campanha jogada vira missão pronta
const played = { ...data, o2inv: { off: 1, k: 'x', rd: 4, gp: 'Farol', title: 'Noite' }, chars: [{ id: 'z', uid: 'u1', d: { ...data.chars[0].d, name: 'Zeca', player: 'Fulano', on: true } }, ...data.chars.map((x) => ({ ...x, uid: 'gm' }))], diary: data.diary.filter((e) => e.t !== 'rot').map((e) => (e.t === 'o2poi' ? { ...e, hid: false, rows: e.rows.map((x) => ({ ...x, un: 1 })) } : e)) };
const mi = M.toMission(played, { players: ['u1'] }), solo = M.toMission(played, { players: ['u1'], sheets: false });
ok(mi.diary.filter((e) => e.t === 'o2poi').every((e) => e.hid && !e.rows[0].un) && mi.diary.filter((e) => e.t === 'rot').length >= 3, 'missão exportada: pistas escondidas e roteiro montado');
ok(!mi.o2inv.off && mi.o2inv.rd === 1 && !mi.o2inv.gp && !mi.o2inv.k, 'missão exportada: a investigação volta ao começo');
ok(mi.chars.length === 2 && !JSON.stringify(mi).includes('Fulano') && mi.chars.every((x) => !('uid' in x)) && solo.chars.length === 1, 'missão exportada: sem o nome de quem jogou, com ou sem as fichas');

// o que os jogadores podem fazer com fichas vai junto na missão
const regra = async (cp) => {
  const p = packCampaign({ cp: { name: 'F', ...cp }, sys: 'op2', state: {}, scenes: [], chars: [], tokens: [], diary: [] });
  const lida = await M.readMission(M.packMission({ ...man, campaign: M.toMission(p) }, {}));
  const c = buildImport({ ...lida.man.campaign, sys: 'op2' }, ctx(() => '')).cp;
  return [c.nf, c.np];
};
ok(JSON.stringify([await regra({ nf: true, np: true }), await regra({ nf: true }), await regra({ np: true })]) === '[[true,true],[true,null],[null,true]]', 'missão exportada leva se os jogadores criam fichas e se escolhem as prontas');
ok((await regra({})).every((x) => x === undefined) && (await regra({ nf: 'sim', np: 1 })).every((x) => x === undefined) && out.cp.nf === undefined, 'missão sem a escolha (ou com valor estranho) deixa tudo liberado');

const auto = M.autoSteps({ state: { sceneName: 'Praia' }, scenes: [{ id: 'b', name: 'Torre', ord: 2 }], chars: [], diary: [{ t: 'o2poi', gp: 'Farol' }] });
ok(auto.length === 4 && auto[1].bl[0].sc === 'main' && auto[2].bl[0].sc === 'b' && auto[3].bl[0].gp === 'Farol' && auto.every((e) => M.cleanStep(e).bl.length), 'roteiro montado a partir das cenas e dos locais da campanha');
ok(!M.cleanStep({ title: 'P', bl: [{ t: 'ler', x: '' }, { t: 'inv', gp: '' }, { t: 'cnt', n: 5 }] }).bl.some((b) => b.t !== 'cnt'), 'bloco incompleto do editor não entra no roteiro');

// ficha da criatura
const { cleanFicha, dadoFase, rolarDano } = await import(P + 'op2/criatura-dados.js');
const fichaOk = (n) => n.hab?.length === 1 && n.hab[0].r.map((b) => b.t).join() === 'dano,teste,atk' && n.hab[0].r[0].emo === 1 && n.fs.length === 2 && n.fi === 1 && n.rdx.join() === 'fogo' && dadoFase(n).join() === '6';
ok(fichaOk(vig.npc) && fichaOk(back.recs.find((x) => x.npc).npc), 'habilidades e fases da criatura chegam limpas e sobrevivem a exportar e importar');
ok(!Object.keys(cleanFicha({})).length && !Object.keys(cleanFicha(null)).length && !dadoFase({}).length, 'criatura simples continua sem ficha extra');
ok(rolarDano('2d8', () => 5).length === 2 && rolarDano('d6', () => 5)[0].s === 6 && !rolarDano('2d7', () => 5).length, 'dados de dano');

// campanha começada recebe a versão nova do pacote
const novo = JSON.parse(JSON.stringify(r.man.campaign));
novo.scenes.push({ id: 'cais', name: 'Cais', ord: 2, open: true, map: { cols: 5, rows: 5 } });
novo.tokens = [{ ...novo.tokens[1], npc: { ...novo.tokens[1].npc, pv: 99, pvMax: 99, rd: 9 } }, { ...novo.tokens[1], sc: 'cais', hid: false, npc: { n: 'Gaivota', src: 'Gaivota' } }];
novo.diary[2].bl[0].x = 'Texto novo.';
const nv = buildImport({ app: 'rpgzitos', type: 'campaign', v: 1, sys: 'op2', ...novo }, ctx(() => ''));
const meu = { id: 'meu', k: 'rpgd', t: 'rot', title: 'Passo que eu criei', bl: [] };
const jogado = { ...vig, hid: false, x: 9, npc: { ...vig.npc, n: 'Vigia do cais', pv: 3, fi: 0, hab: undefined } };
const pl = M.planUpdate(nv.recs, { cp: out.cp.id, scenes: by('rpgn'), tokens: [jogado, ...by('rpgk').filter((t) => t.cid)], diary: [...by('rpgd'), meu] }, { cena0: true });
const pr = (f) => pl.recs.filter(f);
ok(pr((x) => x.t === 'rot').length === 1 && pr((x) => x.id === rot.id)[0].bl[0].x === 'Texto novo.' && pr((x) => x.id === rot.id)[0].bl[3].sc === torre.id && !pr((x) => x.id === 'meu').length, 'atualizar: o passo muda no lugar, aponta para a cena que já existe, e o que o Mestre criou fica');
const v2 = pr((x) => x.id === vig.id)[0];
ok(v2.npc.pv === 3 && v2.npc.pvMax === 20 && v2.npc.rd === 9 && v2.npc.n === 'Vigia do cais' && v2.npc.fi === 0 && v2.npc.hab.length === 1 && v2.x === 9 && !v2.hid, 'atualizar: a criatura ganha a ficha e mantém PV, nome, fase e lugar');
const cais = pr((x) => x.k === 'rpgn');
ok(cais.length === 1 && cais[0].open === false && cais[0].cp === out.cp.id && pr((x) => x.npc?.n === 'Gaivota')[0].sc === cais[0].id && pr((x) => x.npc?.n === 'Gaivota')[0].hid, 'atualizar: cena e criatura que faltavam entram escondidas');
ok(pr((x) => x.del).length === 1 && pr((x) => x.del)[0].id === by('rpgk').find((t) => t.cid).id && !pr((x) => x.k === 'rpgc').length && !M.planUpdate(nv.recs, { cp: 'a', scenes: [], tokens: by('rpgk'), diary: [] }).recs.some((x) => x.del), 'atualizar: tokens saem da cena inicial só quando pedido, e as fichas ficam');

// Ordem 1: quadros de investigação, pontos e arsenal, com outra missão inventada
{
  const D = await import(P + 'op/pontos-dados.js');
  const pi = D.cleanPi({ gx: 'Só o Mestre.', rows: [
    { sk: 'percepcao', df: 15, x: 'A tranca foi forçada.', to: ['u1'], fs: [{ f: 'mapa', k: 'img', n: 'Foto' }, { f: '../x' }] },
    { sk: 'ocultismo', df: 300, x: 'É de Morte.', ctx: 'Depois da gaveta', un: 1, all: 1 },
    { sk: '<b>', x: 'Sem teste.', sg: ['u1', 'u1', 7] }, { sk: 'luta', x: ' ' }] });
  ok(pi.rows.length === 3 && pi.rows[0].fs.length === 1 && pi.rows[1].df === 99 && pi.rows[2].sk === '' && pi.rows[2].sg.length === 1, 'ponto: só entra o que é válido');
  ok(D.piSkills(pi).join() === 'percepcao,ocultismo' && D.piSkills(D.piZero(pi)).join() === 'percepcao', 'ponto: a perícia com contexto só aparece depois de liberada');
  const z = D.piZero(pi), rl = [{ uid: 'u1', sk: 'percepcao', total: 15 }, { uid: 'u2', sk: 'percepcao', total: 14 }];
  ok(JSON.stringify(D.piPend(z, rl)) === '[{"i":0,"uid":"u1"}]' && !D.rowSeen(z.rows[0], 'u1'), 'ponto: quem alcança a DT espera o Mestre, sem ver nada');
  const com = (r) => ({ ...z, rows: [r, ...z.rows.slice(1)] });
  const v = D.rowShow(z.rows[0], 'u1'), se = D.rowHold(z.rows[0], 'u1');
  ok(D.rowSeen(v, 'u1') && !D.rowSeen(v, 'u2') && !D.piPend(com(v), rl).length && !D.rowSeen(se, 'u1') && !D.piPend(com(se), rl).length && D.rowSeen(D.rowShow(se, 'u1'), 'u1') && !D.rowShow(se, 'u1').sg, 'ponto: mostrar a um, segurar e mostrar depois');
  const es = D.rowHide(D.rowShow(v), ['u1']);
  ok(!D.rowSeen(es, 'u1') && !D.rowSeen(es, 'u2') && !D.piPend(com(es), rl).length, 'ponto: esconder tira de todos e não volta para a fila');

  const amea = { n: 'Sombra', op: 1, vd: 40, el: 'morte', at: { a: 2, f: 1, i: 0, p: 2, v: 2 }, pv: 7, pvMax: 60, df: 18, rd: 5 };
  const jogada = { app: 'rpgzitos', type: 'campaign', v: 1, sys: 'op', campaign: { name: 'A escola vazia' },
    state: { map: { cols: 10, rows: 10 }, sceneName: 'Pátio', sc: 'main', inv: { title: 'Escola', boards: [{ id: 'b1', name: 'Diretoria' }] } }, scenes: [], chars: [],
    tokens: [{ id: 't1', x: 1, y: 1, sz: 1, sc: 'main', side: 'e', npc: amea }],
    diary: [
      { id: 'k1', t: 'pista', title: 'Escrivaninha', cl: { ty: 'Investigação', st: 'rev', bd: 'b1', pi } },
      { id: 'k2', t: 'pista', title: 'Carta', cl: { st: 'rev', bd: 'main', sk: 'investigacao', dt: 15 } },
      { id: 'k3', t: 'pista', title: 'Boato', cl: { st: 'rev', bd: 'main' } },
      { id: 'a1', t: 'ars', ord: 1, title: 'Armário', items: [{ n: 'Taco', esp: 1, o1: { k: 'a', cat: 'II', g: 'cc', d: '1d8', c: 'x2', t: 'I', pf: 's' } }, { n: 'Colete', esp: 2, o1: { k: 'p', cat: 'X', df: 99 } }] },
    ] };
  const m1 = M.toMission(jogada), k = (id, c = m1) => c.diary.find((e) => e.id === id);
  ok(!JSON.stringify(k('k1').cl.pi).match(/"(all|to|sg|un)"/) && k('k1').cl.pi.rows.length === 3, 'missão do Ordem 1: o ponto volta ao começo com todas as informações');
  ok(k('k2').cl.st === 'lock' && k('k3').cl.st === 'hid' && k('k2', M.toMission(jogada, { rev: true })).cl.st === 'rev', 'missão do Ordem 1: pista revelada volta a escondida, ou fica se o Mestre quiser');
  ok(m1.state.inv.mainHid && m1.state.inv.boards[0].hid, 'missão do Ordem 1: os quadros começam fechados');
  const bi = m1.diary.filter((e) => e.t === 'rot').flatMap((e) => e.bl).filter((b) => b.t === 'inv');
  ok(bi.length === 2 && bi[0].gp === 'Principal' && !bi[0].md && bi[1].gp === 'Diretoria' && bi[1].md === 'pts', 'roteiro automático: um passo por quadro, e o de pontos abre na investigação');
  const lida = await M.readMission(M.packMission({ ...man, sys: 'op', campaign: m1 }, { mapa: { type: 'image/png', name: 'm.png', data: enc('X') } }));
  const o1 = buildImport({ ...lida.man.campaign, app: 'rpgzitos', type: 'campaign', v: 1, sys: 'op' }, { ...ctx((x) => (x === 'mapa' ? 'f:' + 'a'.repeat(24) : '')), cleanChar: systemOf('op').cleanChar });
  const di = o1.recs.filter((x) => x.k === 'rpgd'), np = o1.recs.find((x) => x.k === 'rpgk')?.npc, ar = di.find((x) => x.t === 'ars');
  ok(di.find((x) => x.title === 'Escrivaninha').cl.pi.rows[0].fs[0].f === 'f:' + 'a'.repeat(24), 'importada: a imagem da informação aponta para o arquivo novo');
  ok(np?.vd === 40 && np.df === 18 && np.at.a === 2 && np.el === 'morte', 'importada: a ameaça mantém a ficha');
  ok(ar.items[0].o1.d === '1d8' && ar.items[0].o1.cat === 'II' && ar.items[1].o1.cat === '0' && ar.items[1].o1.df === 30, 'importada: armas e proteções do arsenal do Ordem 1, com limites');
}

console.log(fails ? `\n${fails} falha(s)` : '\nTudo certo');
process.exit(fails ? 1 : 0);
