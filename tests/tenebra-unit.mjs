// Tenebra dentro da mesa: caminhos, imagens, backup e quem pode escrever o quê. Rode com: npm run test:tenebra
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as D from '../renderer/rpg/tenebra/dados.js';
import { packCampaign, buildImport } from '../renderer/rpg/backup.js';
import { SYSTEMS } from '../renderer/rpg/systems.js';
let n = 0;
const ok = (c, m) => { assert(c, m); n++; console.log('ok  ', m); };

ok(D.caminhoOk('jog/p1/fichas/abc') && !D.caminhoOk('a//b') && !D.caminhoOk('a/b/c/d/e') && !D.caminhoOk('a/<b>'), 'caminhos estranhos são recusados');
ok(D.idDoc('rpgm:A', 'vtt/mesa') === D.idDoc('rpgm:A', 'vtt/mesa') && D.idDoc('rpgm:A', 'vtt/mesa') !== D.idDoc('rpgm:B', 'vtt/mesa'), 'mesmo caminho, mesmo registro; campanhas não se misturam');
ok(D.idDoc('rpgm:' + 'x'.repeat(60), 'jog/' + 'a'.repeat(64)).length <= 80, 'o id cabe no limite dos registros');
ok(D.podeLer('jog/p1/fichas/a', 'p1') && !D.podeLer('jog/p2/fichas/a', 'p1') && !D.podeLer('mestre/x_segs', 'p1') && D.podeLer('vtt/mesa', 'p1'), 'o jogador não recebe fichas dos outros nem os segredos do Mestre');
ok(!D.podeLer('vtt/mesa', 'p1', true) && D.podeLer('jog/p1', 'p1', true), 'campanha só de fichas: não vê o tabuleiro');

const f = 'f:' + 'a'.repeat(24), ref = `img@${f}@p1`;
ok(D.lerRef(ref).id === f && D.deProvisoria(D.provisoria(ref)) === ref && D.deProvisoria('data:image/svg+xml,abc') === '', 'a imagem que não chegou volta a ser a mesma referência ao salvar');

const doc = (p, d) => ({ k: 'rpgt', cp: 'rpgm:A', p, d });
const recs = [doc('mestre/n1', { id: 'n1', disp: {}, foto: ref }), doc('jog/p1/fichas/f1', { id: 'f1', disp: {} }), doc('jog/p9/fichas/f9', { id: 'f9', disp: {} }), doc('jog/p1', { apelido: 'Ana' }), doc('vtt/mesa', { tokens: {} }), doc('rol/p1', { l: [] }), doc('vtt/cam', { dist: 1 })];
const base = { cp: { name: 'Baía' }, sys: 'tenebra', state: {}, scenes: [], chars: [], tokens: [], diary: [], tnb: recs };
const pack = JSON.parse(JSON.stringify(packCampaign(base, (id) => (id === f ? 'img:1' : ''))));
ok(pack.tnb.length === 5 && pack.tnb[0].d.foto === 'img@img:1', 'exportar leva os documentos e as imagens, sem rolagens nem câmera');
const novo = 'f:' + 'b'.repeat(24);
let x = 0;
const im = buildImport(pack, { rid: () => 'r' + ++x, cleanChar: SYSTEMS.tenebra.cleanChar, sysOk: (s) => !!SYSTEMS[s], uidOk: (u) => u === 'p1', me: 'gm', imgId: (k) => (k === 'img:1' ? novo : '') });
const t = im.recs.filter((r) => r.k === 'rpgt');
ok(t.find((r) => r.p === 'mestre/n1').d.foto === `img@${novo}@gm` && t.every((r) => r.cp === im.cp.id && r.id === D.idDoc(im.cp.id, r.p)), 'importar refaz as imagens e os ids na campanha nova');
ok(t.some((r) => r.p === 'jog/p1/fichas/f1') && t.some((r) => r.p === 'mestre/f9') && !t.some((r) => r.p.startsWith('jog/p9')), 'ficha de quem não está no servidor passa para o Mestre');
ok(im.counts.chars === 3, 'a prévia conta as fichas');
const mis = packCampaign({ ...base, tnbOp: { missao: true, fichas: true } }, () => '').tnb.map((r) => r.p);
ok(mis.includes('mestre/f1') && !mis.some((p) => p.startsWith('jog/')), 'missão pronta: fichas dos jogadores viram fichas do Mestre');
ok(!packCampaign({ ...base, tnbOp: { missao: true, fichas: false } }, () => '').tnb.some((r) => r.p === 'mestre/f1'), 'missão pronta sem as fichas');

// permissões, tiradas direto do app.js
const src = fs.readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i >= 0 && j > i, a); return src.slice(i, j); };
const db = new Map([['rpgm:A', { k: 'rpgm', id: 'rpgm:A', pl: ['p1', 'p2'] }]]);
const perm = new Function('recs', 'groupOwner', `${cut('// co-mestres: o Mestre (dono) declara', 'function permitted(r, cur) {')}\nreturn (r, cur) => { const by = r.by; switch (r.k) {\n${cut("    case 'rpgt':", "    case 'rpgk':")}\n} };`)(db, () => 'gm');
const w = (by, p, cur) => perm({ ...doc(p, {}), by }, cur);
ok(w('gm', 'vtt/mesa') && w('gm', 'jog/p1/fichas/a') && w('p1', 'jog/p1/fichas/a') && w('p1', 'vttj/p1') && w('p2', 'grupo/veiculo'), 'cada um escreve no que é seu');
ok(!w('p1', 'vtt/mesa') && !w('p1', 'jog/p2/fichas/a') && !w('p1', 'mestre/a') && !w('p1', 'jog/p1/ach/a') && !w('p3', 'jog/p3'), 'jogador não mexe no resto, e quem é de fora da campanha não escreve');
ok(!w('p1', 'jog/p1/fichas/a', doc('vtt/mesa', {})), 'um registro não troca de caminho');
console.log(`${n} testes ok`);
