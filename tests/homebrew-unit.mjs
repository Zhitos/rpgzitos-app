// Testes do homebrew de Ordem Paranormal: limpeza dos itens, mistura com o que o Mestre mudou, exportar e importar.
// Rode com: npm run test:homebrew
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const H = await import(ROOT + 'renderer/rpg/op/homebrew.js');
const BASE = JSON.parse(fs.readFileSync(ROOT + 'renderer/rpg-op-homebrew.json', 'utf8'));
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FALHOU:', msg); } else console.log('ok  ', msg); };

// todo o arquivo passa pela limpeza sem perder nada importante
for (const m of BASE.ameacas) {
  const c = H.cleanHb('ameacas', m);
  if (!c || c.n !== m.n || c.id !== m.id || c.hab.length !== m.hab.length || c.atk.length !== m.atk.length || c.x !== m.x.trim()) { ok(false, 'limpeza preserva ' + m.n); break; }
}
ok(true, `as ${BASE.ameacas.length} ameaças do arquivo passam pela limpeza intactas`);
ok(H.cleanHb('ameacas', { n: 'X' }) === null, 'sem nome de 2 letras: recusado');
ok(H.cleanHb('ameacas', { n: 'Teste', autor: { n: 'Zé', link: 'javascript:alert(1)' } }).autor.link === undefined, 'link do autor só https');
ok(H.cleanHb('ameacas', { n: 'Teste', img: '../../etc/passwd' }).img === undefined, 'imagem só do pacote');
ok(H.cleanHb('rituais', { n: 'Chama', el: ['morte', 'x y'], ci: 9 }).ci === 4 && H.cleanHb('rituais', { n: 'Chama', el: ['morte'] }).el[0] === 'morte', 'ritual: círculo e elementos');
ok(H.cleanHb('poderes', { n: 'Faro' }).el === 'geral', 'poder sem elemento é geral');
ok(H.cleanHb('xyz', { n: 'Faro' }) === null, 'lista desconhecida: recusado');

// mistura: editar, criar, esconder
const id0 = BASE.ameacas[0].id;
const recs = [
  { id: `rpgx:hb:ameacas:${id0}`, cat: 'ameacas', d: { ...BASE.ameacas[0], fonte: 'Corrigida' }, ts: 1 },
  { id: 'rpgx:hb:rituais:hl-chama', cat: 'rituais', d: { id: 'hl-chama', n: 'Chama Fria', ci: 2, el: ['morte'] }, ts: 2 },
  { id: `rpgx:hb:ameacas:${BASE.ameacas[1].id}`, cat: 'ameacas', hide: 1, ts: 3 },
  { id: 'rpgx:hb:itens:hl-x', cat: 'itens', d: { id: 'hl-x', n: 'Apagado' }, del: true, ts: 4 },
];
const hb = H.mergeHomebrew(BASE, recs);
const ed = hb.ameacas.find((m) => m.id === id0);
ok(ed.fonte === 'Corrigida' && ed._edited && !ed._orig, 'edição troca o item e marca como editado');
ok(!hb.ameacas.some((m) => m.id === BASE.ameacas[1].id) && hb.ameacas.length === BASE.ameacas.length - 1, 'esconder tira da lista');
ok(hb.rituais.length === 1 && hb.rituais[0].n === 'Chama Fria' && !hb.rituais[0]._orig, 'item novo entra');
ok(hb.itens.length === 0, 'registro apagado não conta');
ok(hb.fontes.Corrigida && hb.fontes['Toca dos Monstros'], 'fontes juntam as do arquivo e as novas');

// exportar e importar de volta não muda nada
const ex = H.exportHomebrew(hb);
ok(!JSON.stringify(ex).includes('"_rec"') && !JSON.stringify(ex).includes('"_orig"'), 'exportar não leva campos internos');
const same = H.planImport(hb, ex);
ok(same && same.add.length === 0 && same.upd.length === 0, 'importar o próprio arquivo: nada muda');
const plan = H.planImport(hb, { ameacas: [{ n: 'Nova Criatura', vd: 30 }, { ...ex.ameacas[0], vd: 999 }, { n: '' }], poderes: [{ n: 'Faro', x: 'cheiro' }] });
ok(plan.add.length === 2 && plan.upd.length === 1 && plan.bad === 1, 'importar: 2 novos, 1 mudado, 1 quebrado');
ok(plan.upd[0].d.id === ex.ameacas[0].id && /^hi-/.test(plan.add[0].d.id), 'ids: o mudado mantém o id, o novo ganha um');
ok(H.planImport(hb, { nada: 1 }) === null && H.planImport(hb, 'x') === null, 'arquivo sem listas: recusado');
const big = H.cleanHb('ameacas', BASE.ameacas.reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a)));
ok(JSON.stringify({ k: 'rpgx', id: 'rpgx:hb:ameacas:' + big.id, cat: 'ameacas', d: big, v: 1, ts: 1, by: 'x' }).length < 24000, 'o maior item cabe num registro');

console.log(fails ? `\nFALHOU ${fails}` : '\nTUDO CERTO');
process.exit(fails ? 1 : 0);
