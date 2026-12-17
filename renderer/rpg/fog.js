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

// monta o objeto "fog" da cena com as duas máscaras já no tamanho certo
export const fogPack = (base, cols, b, m, k) => ({ ...(base || {}), c: cols, b: fogEncode(b), m: fogEncode(m), ...(k ? { k: fogEncode(k) } : {}) });

// este quadrado está limpo (sem névoa)? area "all": a névoa cobre o mapa todo e só b (revelado) ou a visão limpam;
// area "paint": só os quadrados pintados em k têm névoa, e a visão dos personagens ainda limpa o que estiver pintado
export const fogClear = (fc, i) => (fc.area === 'paint' ? !fc.k?.[i] || !!(fc.vis && fc.vis[i]) : !!(fc.b[i] || (fc.vis && fc.vis[i])));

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
// com draft.area "paint" o pincel mexe só na máscara k (cobrir = pôr névoa, revelar = tirar)
export function fogPaint(draft, x, y, size, reveal) {
  const half = size >> 1;
  for (let dy = -half; dy < size - half; dy++)
    for (let dx = -half; dx < size - half; dx++) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= draft.cols || cy >= draft.rows) continue;
      const i = cy * draft.cols + cx;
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
  if (tok.cid || tok.side === 'a') return false; // o grupo e os aliados nunca somem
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
