// Testa a cópia de segurança dos servidores (backup.js) e as regras de salvar os registros (renderer/app.js).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'servidores-'));
const b = require('../backup.js')(dir);
let n = 0;
const ok = (c, msg) => { assert(c, msg); n++; console.log('ok  ', msg); };
const h = 'a'.repeat(40);
const f = path.join(dir, h + '.json');

ok((await b.load(h)) === null, 'sem cópia: null');
ok((await b.save('../fora', '[1]')) === false && (await b.save(h, '{}')) === false, 'recusa nome e conteúdo inválidos');
b.save(h, '[{"id":"grp","v":1}]');
ok((await b.load(h))[0].v === 1, 'ler espera a gravação que está em andamento');
await b.save(h, '[{"id":"grp","v":2}]');
ok((await b.load(h))[0].v === 2, 'vale a mais nova');
fs.writeFileSync(f, '[{"id":"gr');
ok((await b.load(h))[0].v === 1, 'arquivo estragado: volta a anterior');
await b.save(h, '[{"id":"grp","v":3}]');
fs.writeFileSync(f, '');
ok((await b.load(h))[0].v === 1, 'gravar por cima de um estragado não apaga a anterior boa');
await b.drop(h);
ok(fs.readdirSync(dir).length === 0 && (await b.load(h)) === null, 'sair do servidor apaga as cópias');

// salvar falhou: os registros voltam para a fila
const src = fs.readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
const i = src.indexOf('let persistTimer;'), j = src.indexOf('const all = (k) =>', i);
assert(i >= 0 && j > i, 'não achei o trecho de salvar');
const recs = new Map([['grp', { id: 'grp', k: 'grp', by: 'x' }]]);
let fail = true, wrote = [], copies = [], arrived = false;
const env = new Function('recs', 'R', 'dropped', 'window', 'toast', 'recsWrite', 'grpArrived', 'setTimeout', 'clearTimeout', 'console',
  src.slice(i, j) + '; return { persist, flushRecs, backupNow, dirtyRecs };')(
  recs, { hash: h }, '', { desk: { backupSave: async (hash, json) => copies.push(JSON.parse(json)) } }, () => {},
  async (hash, list) => { if (fail) throw new Error('cheio'); wrote.push(...list); }, () => arrived, () => 1, () => {}, { warn() {} });
env.persist([recs.get('grp')]);
await env.flushRecs();
ok(env.dirtyRecs.has('grp') && !wrote.length, 'gravação falhou: o registro continua na fila');
fail = false;
await env.flushRecs();
ok(wrote[0].id === 'grp' && !env.dirtyRecs.size, 'na tentativa seguinte ele é salvo');
env.backupNow();
ok(!copies.length, 'o modelo vazio nunca passa por cima da cópia boa');
arrived = true;
for (let k = 0; k < 1500; k++) recs.set('m' + k, { id: 'm' + k, k: 'msg', ts: k });
env.backupNow();
ok(copies[0].length === 1001 && copies[0][1].id === 'm1499', 'a cópia leva tudo do servidor e as 1000 mensagens mais novas');
fs.rmSync(dir, { recursive: true });

// hora certa: clock.js
const clock = require('../clock.js');
const at = (ms) => async () => ({ headers: new Headers({ date: new Date(Date.now() + ms).toUTCString() }) });
ok(Math.abs((await clock(at(120_000), ['a'])) - 120_000) <= 600, 'relógio 2 min atrasado: mede a diferença');
ok((await clock(async () => { throw new Error('sem rede'); }, ['a'])) === 0, 'sem internet: não mexe na hora');
console.log(`\n${n} testes ok`);
