// Zip sem compressão (as imagens e os sons já não encolhem quase nada): junta tudo num arquivo só.
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zip(arqs) {
  const partes = [], indice = [], enc = new TextEncoder();
  let pos = 0;
  for (const [nome, dados] of arqs) {
    const n = enc.encode(nome), h = new DataView(new ArrayBuffer(30)), c = crc(dados);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true); h.setUint32(14, c, true); h.setUint32(18, dados.length, true); h.setUint32(22, dados.length, true); h.setUint16(26, n.length, true);
    const d = new DataView(new ArrayBuffer(46));
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint16(14, 0x21, true); d.setUint32(16, c, true); d.setUint32(20, dados.length, true); d.setUint32(24, dados.length, true); d.setUint16(28, n.length, true); d.setUint32(42, pos, true);
    partes.push(new Uint8Array(h.buffer), n, dados);
    indice.push(new Uint8Array(d.buffer), n);
    pos += 30 + n.length + dados.length;
  }
  const tam = indice.reduce((s, x) => s + x.length, 0), f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, arqs.length, true); f.setUint16(10, arqs.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, new Uint8Array(f.buffer)], { type: 'application/zip' });
}
