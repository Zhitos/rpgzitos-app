// Névoa de guerra: contas puras, sem tela.
// Cada cena guarda duas máscaras de bits (uma por quadrado, linha a linha), em base64:
//   b  revelado pelo Mestre (fica sempre limpo)
//   m  já visto por algum personagem (fica escurecido quando ninguém o enxerga agora)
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

// monta o objeto "fog" da cena com as duas máscaras já no tamanho certo
export const fogPack = (base, cols, b, m) => ({ ...(base || {}), c: cols, b: fogEncode(b), m: fogEncode(m) });

// quadrados enxergados agora: dentro de "r" quadrados de cada fonte de visão ({ x, y, sz }: canto e tamanho)
export function fogVisible(sources, cols, rows, r) {
  const out = new Uint8Array(cols * rows);
  if (!(r > 0)) return out;
  for (const s of sources) {
    const sz = s.sz || 1;
    const cx = s.x + sz / 2;
    const cy = s.y + sz / 2;
    const reach = r + sz / 2;
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(cols - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach));
    const y1 = Math.min(rows - 1, Math.ceil(cy + reach));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= reach) out[y * cols + x] = 1;
  }
  return out;
}

// pinta um bloco "size" x "size" em volta do quadrado (x, y). reveal: revela; senão cobre (apaga também a memória)
export function fogPaint(draft, x, y, size, reveal) {
  const half = size >> 1;
  for (let dy = -half; dy < size - half; dy++)
    for (let dx = -half; dx < size - half; dx++) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= draft.cols || cy >= draft.rows) continue;
      const i = cy * draft.cols + cx;
      draft.b[i] = reveal ? 1 : 0;
      if (!reveal) draft.m[i] = 0;
    }
}

// o token está escondido para quem não é o Mestre? (visível = algum quadrado dele está limpo)
export function fogHidesToken(fc, tok) {
  if (!fc.on) return false;
  if (tok.cid || tok.side === 'a') return false; // o grupo e os aliados nunca somem
  const sz = tok.sz || 1;
  for (let dy = 0; dy < sz; dy++)
    for (let dx = 0; dx < sz; dx++) {
      const x = tok.x + dx;
      const y = tok.y + dy;
      if (x < 0 || y < 0 || x >= fc.cols || y >= fc.rows) continue;
      const i = y * fc.cols + x;
      if (fc.b[i] || (fc.vis && fc.vis[i])) return false;
    }
  return true;
}
