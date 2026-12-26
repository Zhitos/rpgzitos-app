// Névoa de guerra: contas puras, sem tela.
// Cada cena guarda duas máscaras de bits (uma por quadrado, linha a linha), em base64:
//   b  revelado pelo Mestre (fica sempre limpo)
//   m  já visto por algum personagem (fica escurecido quando ninguém o enxerga agora)
//   k  (só no modo area "paint") quadrados que o Mestre cobriu: o resto do mapa fica limpo
// "c" é o número de colunas com que as máscaras foram gravadas: se o mapa mudar de tamanho, elas se encaixam
// no mapa novo pelo canto de cima à esquerda.

export function fogLoad(fog, cols, rows, key = 'b') {
  const out = new Uint8Array(cols * rows);
  const src = fog && typeof fog[key] === 'string' ? fog[key] : '';
  if (!src) return out;
  let bin = '';
  try {
    bin = atob(src);
  } catch {
    return out;
  }
  const oc = Math.max(1, (fog.c | 0) || cols);
  for (let i = 0, n = bin.length * 8; i < n; i++) {
    if (!((bin.charCodeAt(i >> 3) >> (i & 7)) & 1)) continue;
    const x = i % oc;
    const y = (i / oc) | 0;
    if (x < cols && y < rows) out[y * cols + x] = 1;
  }
  return out;
}

export function fogEncode(arr) {
  if (!arr.some((v) => v)) return '';
  const bytes = new Uint8Array(Math.ceil(arr.length / 8));
  for (let i = 0; i < arr.length; i++) if (arr[i]) bytes[i >> 3] |= 1 << (i & 7);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

// monta o objeto "fog" da cena com as duas máscaras já no tamanho certo. mp (opcional): memória de cada jogador; sem ela,
// a que já existia é reencaixada na largura nova do mapa
export const fogPack = (base, cols, b, m, k, mp) => {
  const old = mp || (base?.mp && base.c !== cols ? fogMpLoad(base, cols, Math.round(b.length / cols)) : null);
  return { ...(base || {}), c: cols, b: fogEncode(b), m: fogEncode(m), ...(k ? { k: fogEncode(k) } : {}), ...(old ? { mp: fogMpEncode(old) } : {}) };
};

// Visão individual (o normal; fog.sh = true volta à visão somada do grupo): cada jogador só tem na tela o que os
// personagens dele enxergam. fog.mp = { uid: máscara } é o que cada um já viu (a "m" é a memória da visão somada).
export function fogMpLoad(fog, cols, rows) {
  const out = {};
  for (const [uid, v] of Object.entries(fog?.mp && typeof fog.mp === 'object' ? fog.mp : {})) if (typeof v === 'string' && v) out[uid] = fogLoad({ c: fog.c, v }, cols, rows, 'v');
  return out;
}
export function fogMpEncode(mp) {
  const out = {};
  for (const [uid, arr] of Object.entries(mp)) {
    const v = fogEncode(arr);
    if (v) out[uid] = v;
  }
  return out;
}
// o que está "já visto" na tela de quem olha: viewer = uid do jogador; vazio = o Mestre (soma de todos)
export function fogSeen(fc) {
  if (fc.sh || !fc.mp) return fc.m;
  if (fc.viewer) return fc.mp[fc.viewer] || new Uint8Array(fc.cols * fc.rows);
  const out = new Uint8Array(fc.cols * fc.rows);
  for (const a of Object.values(fc.mp)) for (let i = 0; i < out.length; i++) if (a[i]) out[i] = 1;
  return out;
}
// junta à memória o que se enxerga agora. eyes = [{ uid, x, y, sz }]. Devolve { m, mp } novos, ou null se nada mudou
export function fogRemember(fc, eyes, opaque = null) {
  if (!fc.on || !fc.mem || !(fc.radius > 0)) return null;
  const m = Uint8Array.from(fc.m);
  const mp = { ...fc.mp };
  let changed = false;
  for (const uid of fc.sh ? [''] : new Set(eyes.map((e) => e.uid).filter(Boolean))) {
    const vis = fogVisible(uid ? eyes.filter((e) => e.uid === uid) : eyes, fc.cols, fc.rows, fc.radius, opaque);
    const to = uid ? (mp[uid] = mp[uid] ? Uint8Array.from(mp[uid]) : new Uint8Array(vis.length)) : m;
    for (let i = 0; i < vis.length; i++) if (vis[i] && !to[i]) { to[i] = 1; changed = true; }
  }
  return changed ? { m, mp } : null;
}

// este quadrado está limpo (sem névoa)? area "all": a névoa cobre o mapa todo e só b (revelado) ou a visão limpam;
// area "paint": só os quadrados pintados em k têm névoa, e a visão dos personagens ainda limpa o que estiver pintado
export const fogClear = (fc, i) => (fc.area === 'paint' ? !fc.k?.[i] || !!(fc.vis && fc.vis[i]) : !!(fc.b[i] || (fc.vis && fc.vis[i])));

// quadrados enxergados agora: dentro de "r" quadrados de cada fonte de visão ({ x, y, sz }: canto e tamanho).
// opaque (opcional): máscara das paredes. Uma parede aparece, mas não deixa ver o que tem atrás dela.
export function fogVisible(sources, cols, rows, r, opaque = null) {
  const out = new Uint8Array(cols * rows);
  if (!(r > 0)) return out;
  const hasWall = !!opaque && opaque.some((v) => v);
  for (const s of sources) {
    const sz = s.sz || 1;
    const cx = s.x + sz / 2;
    const cy = s.y + sz / 2;
    const reach = r + sz / 2;
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(cols - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach));
    const y1 = Math.min(rows - 1, Math.ceil(cy + reach));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > reach) continue;
        if (hasWall && !losClear(opaque, cols, rows, cx, cy, x, y)) continue;
        out[y * cols + x] = 1;
      }
  }
  return out;
}

// há linha de visão do ponto (sx, sy) até o centro do quadrado (tx, ty)? Paredes no meio do caminho bloqueiam;
// o quadrado de destino em si (a própria parede) continua visível. Dois cantos de parede encostados também fecham a passagem.
export function losClear(opaque, cols, rows, sx, sy, tx, ty) {
  const ex = tx + 0.5, ey = ty + 0.5;
  let x = Math.floor(sx), y = Math.floor(sy);
  if (x === tx && y === ty) return true;
  const dx = ex - sx, dy = ey - sy;
  const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1;
  const tDeltaX = dx === 0 ? Infinity : Math.abs(1 / dx);
  const tDeltaY = dy === 0 ? Infinity : Math.abs(1 / dy);
  let tMaxX = dx === 0 ? Infinity : ((dx > 0 ? x + 1 - sx : sx - x) * tDeltaX);
  let tMaxY = dy === 0 ? Infinity : ((dy > 0 ? y + 1 - sy : sy - y) * tDeltaY);
  const solid = (a, b) => a >= 0 && b >= 0 && a < cols && b < rows && !!opaque[b * cols + a];
  for (let guard = 0; guard < cols + rows + 4; guard++) {
    if (Math.abs(tMaxX - tMaxY) < 1e-9) {
      if (solid(x + stepX, y) && solid(x, y + stepY)) return false; // a linha passa pelo canto entre duas paredes
      x += stepX;
      y += stepY;
      tMaxX += tDeltaX;
      tMaxY += tDeltaY;
    } else if (tMaxX < tMaxY) {
      x += stepX;
      tMaxX += tDeltaX;
    } else {
      y += stepY;
      tMaxY += tDeltaY;
    }
    if (x === tx && y === ty) return true;
    if (x < 0 || y < 0 || x >= cols || y >= rows) return true;
    if (solid(x, y)) return false;
  }
  return true;
}

// pinta um bloco "size" x "size" em volta do quadrado (x, y). reveal: revela; senão cobre (apaga também a memória)
// com draft.area "paint" o pincel mexe só na máscara k (cobrir = pôr névoa, revelar = tirar)
export function fogPaint(draft, x, y, size, reveal) {
  const half = size >> 1;
  for (let dy = -half; dy < size - half; dy++)
    for (let dx = -half; dx < size - half; dx++) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= draft.cols || cy >= draft.rows) continue;
      const i = cy * draft.cols + cx;
      if (!reveal) for (const a of Object.values(draft.mp || {})) a[i] = 0;
      if (draft.area === 'paint') {
        if (draft.k) draft.k[i] = reveal ? 0 : 1;
        if (!reveal) draft.m[i] = 0;
        continue;
      }
      draft.b[i] = reveal ? 1 : 0;
      if (!reveal) draft.m[i] = 0;
    }
}

// o token está escondido para quem não é o Mestre? (visível = algum quadrado dele está limpo)
export function fogHidesToken(fc, tok) {
  if (!fc.on) return false;
  if (fc.solo) {
    if (fc.mine?.has(tok.id)) return false; // visão individual: só o próprio personagem nunca some
  } else if (tok.cid || tok.side === 'a') return false; // visão somada: o grupo e os aliados nunca somem
  const sz = tok.sz || 1;
  for (let dy = 0; dy < sz; dy++)
    for (let dx = 0; dx < sz; dx++) {
      const x = tok.x + dx;
      const y = tok.y + dy;
      if (x < 0 || y < 0 || x >= fc.cols || y >= fc.rows) continue;
      const i = y * fc.cols + x;
      if (fogClear(fc, i)) return false;
    }
  return true;
}

// Neblina paranormal = estado da membrana. Uma cena guarda cena.mist = { on, lvl, area, rules, n, c }
//   lvl 0..4: Intacta (sem neblina), Estável, Danificada, Arruinada, Rompida; quanto pior, mais neblina cinza
//   area "all": a cena toda; "paint": só os quadrados da máscara "n" (mesma forma das máscaras da névoa de guerra)
//   aff: o que o estado muda para quem está dentro (só no sistema com regras): "rit" só os rituais, "cri" só os outros efeitos
//        (criaturas), "both" os dois, "none" nada (a neblina é só clima). "rules" = aff diferente de "none" (campo antigo)
export const MEMB_AFF = ['both', 'rit', 'cri', 'none'];
export const MEMB = [
  { n: 'Intacta', mo: 0, short: 'Sem neblina. Nenhuma criatura paranormal invade e não dá para usar rituais.', block: true },
  { n: 'Estável', mo: 0.3, short: 'Só criaturas fracas (como Zumbi de Sangue). Rituais até o 3º círculo, sem as formas discente e verdadeira.', maxCirc: 3, noForms: true },
  { n: 'Danificada', mo: 0.52, short: 'Qualquer criatura e qualquer ritual, de qualquer círculo, com as formas discente e verdadeira.' },
  { n: 'Arruinada', mo: 0.74, short: 'Criaturas ganham +10 nos testes de ataque e +2 dados de dano do mesmo tipo. Todos os rituais saem na forma verdadeira, sem PE adicional e sem requisitos.', verFree: true, buff: true },
  { n: 'Rompida', mo: 0.92, short: 'Estado hipotético: no local tocado direto pelo Outro Lado não existem regras. O Mestre decide tudo.', lawless: true },
];
export const mistPack = (base, cols, n) => ({ ...(base || {}), c: cols, n: fogEncode(n) });
export const mistLoad = (mist, cols, rows) => fogLoad(mist, cols, rows, 'n');
export const mistClean = (m) => {
  const old = [1, 2, 3].includes(m?.dens | 0) ? m.dens | 0 : 1; // a 1.3.3 guardava "densidade"
  const lvl = m?.lvl != null ? Math.max(0, Math.min(4, m.lvl | 0)) : old;
  const aff = MEMB_AFF.includes(m?.aff) ? m.aff : m?.rules != null ? (m.rules ? 'both' : 'none') : m?.rit ? (m.rit !== 'none' ? 'both' : 'none') : 'both';
  return {
    on: !!m?.on,
    lvl,
    area: m?.area === 'paint' ? 'paint' : 'all',
    aff,
    rules: aff !== 'none',
    c: Math.max(1, Math.min(200, (m?.c | 0) || 30)),
    n: typeof m?.n === 'string' ? m.n : '',
  };
};
// o token (quadrado x,y e tamanho sz) está dentro da neblina? Cena toda: sim. Pintada: algum quadrado dele está pintado.
export function mistCovers(mc, tok) {
  if (!mc?.on) return false;
  if (mc.area !== 'paint') return true;
  const sz = tok?.sz || 1;
  for (let dy = 0; dy < sz; dy++)
    for (let dx = 0; dx < sz; dx++) {
      const x = (tok?.x | 0) + dx;
      const y = (tok?.y | 0) + dy;
      if (x >= 0 && y >= 0 && x < mc.cols && y < mc.rows && mc.n[y * mc.cols + x]) return true;
    }
  return false;
}

// ------------------------------------------------------------ paredes e objetos
// Uma cena guarda cena.blk = { c, w, o }: w = paredes, o = objetos (máscaras como as da névoa).
//   parede: ocupa o quadrado, ninguém passa e bloqueia a visão e a luz (aparece, mas não mostra o que tem atrás)
//   objeto: ocupa o quadrado e ninguém passa, mas a visão e a luz passam por cima
export const blkLoad = (blk, cols, rows) => ({ cols, rows, w: fogLoad(blk, cols, rows, 'w'), o: fogLoad(blk, cols, rows, 'o') });
export const blkPack = (base, cols, w, o) => ({ ...(base || {}), c: cols, w: fogEncode(w), o: fogEncode(o) });
// Portas: cena.blk.d = [[x, y, estado]], estado 0 fechada, 1 aberta, 2 trancada. Porta que não está aberta também está
// marcada como parede em "w": por isso a passagem, a visão, a luz e o som não precisam saber que portas existem.
export const portas = (blk) => (Array.isArray(blk?.d) ? blk.d : []).filter((p) => Array.isArray(p) && p.slice(0, 3).every((n) => Number.isInteger(n) && n >= 0) && p[0] < 200 && p[1] < 200 && p[2] < 3).slice(0, 80).map((p) => p.slice(0, 3));
// algum quadrado do retângulo (x, y, sz x sz) está ocupado por parede ou objeto? Fora do mapa não conta (isso é de quem pergunta)
// cena.blk.h = o que os jogadores não veem desenhado nesta cena: 'w' paredes, 'o' objetos, 'd' portas. Continua valendo para tudo
export const blkHid = (blk) => [...'wod'].filter((t) => typeof blk?.h === 'string' && blk.h.includes(t)).join('');
export function blkCovers(bc, x, y, sz = 1) {
  if (!bc) return false;
  for (let dy = 0; dy < sz; dy++)
    for (let dx = 0; dx < sz; dx++) {
      const cx = x + dx, cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= bc.cols || cy >= bc.rows) continue;
      const i = cy * bc.cols + cx;
      if (bc.w[i] || bc.o[i]) return true;
    }
  return false;
}
// o caminho reto de (x0, y0) a (x1, y1) cruza parede ou objeto? Vale para o jogador (o Mestre move por cima).
// Anda quadrado a quadrado; um passo na diagonal não passa pelo canto entre dois bloqueios.
export function blkPathBlocked(bc, x0, y0, x1, y1, sz = 1) {
  if (!bc) return false;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const cx = Math.round(x0 + ((x1 - x0) * i) / n);
    const cy = Math.round(y0 + ((y1 - y0) * i) / n);
    if (blkCovers(bc, cx, cy, sz)) return true;
    if (cx !== px && cy !== py && blkCovers(bc, cx, py, sz) && blkCovers(bc, px, cy, sz)) return true;
    px = cx;
    py = cy;
  }
  return false;
}

// ------------------------------------------------------------ escuridão e luz
// Uma cena guarda cena.dark = { on, area, light, c, b, k }. Mesmo molde da névoa de guerra:
//   area "all": a cena toda fica escura e só b (iluminado pelo Mestre) ou a luz dos personagens clareiam
//   area "paint": só os quadrados pintados em k ficam escuros
//   sh: true = todos veem a luz do grupo inteiro; sem ela, cada jogador só vê a luz do próprio personagem
//   light: raio de luz em volta de cada personagem (0 = sem luz). Não tem memória: a luz passa e o lugar volta a escurecer.
export const darkClean = (d) => ({ on: !!d?.on, area: d?.area === 'paint' ? 'paint' : 'all', light: Math.max(0, Math.min(20, (d?.light | 0) || 0)), sh: d?.sh === true, c: Math.max(1, Math.min(200, (d?.c | 0) || 30)) });
export const darkPack = (base, cols, b, k) => ({ ...(base || {}), c: cols, b: fogEncode(b), k: fogEncode(k) });
// este quadrado está escuro agora? dc.lit: máscara do que a luz dos personagens alcança
export const darkIs = (dc, i) => !!dc.on && (dc.area === 'paint' ? !!dc.k?.[i] : !dc.b[i]) && !(dc.lit && dc.lit[i]);
