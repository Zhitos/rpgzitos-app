'use strict';
// Cópia de segurança dos servidores fora do banco do Chromium: userData/servidores/<hash>.json.
// O IndexedDB pode falhar ao abrir ou ser descartado pelo Chromium; sem cópia, o servidor abria como um "Grupo" vazio.
const fs = require('fs');
const path = require('path');
const MAX = 64 * 1024 * 1024;

module.exports = (dir) => {
  const fileOf = (hash) => (/^[0-9a-f]{40}$/.test(hash) ? path.join(dir, hash + '.json') : null);
  const read = (f) => {
    try {
      const list = JSON.parse(fs.readFileSync(f, 'utf8'));
      return Array.isArray(list) && list.length ? list : null;
    } catch {
      return null;
    }
  };
  let queue = Promise.resolve();
  const enqueue = (fn) => (queue = queue.then(fn, fn));
  return {
    // espera o que ainda está sendo gravado; arquivo estragado: vale a cópia anterior
    load: (hash) =>
      enqueue(() => {
        const f = fileOf(hash);
        return f ? read(f) || read(f + '.old') : null;
      }).catch(() => null),
    // grava ao lado e só então troca: desligar o PC no meio não estraga a cópia que já existia
    save: (hash, json) =>
      enqueue(async () => {
        const f = fileOf(hash);
        if (!f || typeof json !== 'string' || json.length > MAX || json[0] !== '[') return false;
        await fs.promises.mkdir(dir, { recursive: true });
        const h = await fs.promises.open(f + '.tmp', 'w');
        try {
          await h.writeFile(json);
          await h.sync();
        } finally {
          await h.close();
        }
        if (read(f)) await fs.promises.rename(f, f + '.old');
        await fs.promises.rename(f + '.tmp', f);
        return true;
      }).catch(() => false),
    drop: (hash) =>
      enqueue(() => {
        const f = fileOf(hash);
        if (f) for (const x of [f, f + '.old', f + '.tmp']) fs.rmSync(x, { force: true });
      }).catch(() => {}),
  };
};
