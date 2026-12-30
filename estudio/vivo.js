// Cena viva: chuva, névoa, cinzas e luz por cima da imagem, na tela dos jogadores e na prévia do Mestre.
export const EFEITOS = [['chuva', 'Chuva'], ['nevoa', 'Névoa'], ['luz', 'Luz falhando'], ['raio', 'Relâmpago'], ['cinza', 'Cinzas'], ['neve', 'Neve'], ['zoom', 'Câmera lenta']];
const COR = { evolutiva: '255,150,100', adaptativa: '130,225,220', inoportuna: '150,190,240', singular: '225,170,250', humana: '235,220,160', sangue: '255,96,70', morte: '190,190,170', conhecimento: '255,205,110', energia: '190,130,255', medo: '225,230,240', transmissao: '150,235,120', intencao: '255,110,70', assombracao: '120,205,245', contemplacao: '205,150,120', realidade: '225,205,170' };

// o que combina com a cena: os sons do lugar, a hora e o elemento já dizem
export function efeitosDe(M, c) {
  if (!c) return ['zoom'];
  const fora = ['floresta', 'mar', 'cemiterio', 'rua'].includes(c.mapa.tipo), l = ['zoom'];
  if (c.sons.includes('chuva')) l.push('chuva'); if (c.sons.some((s) => /trov/.test(s))) l.push('raio');
  if (fora && /\b(neve|nevasca|gelo|inverno)\b/i.test(`${M.ideia} ${c.leitura}`)) l.push('neve'); else if (['sangue', 'morte', 'assombracao', 'intencao'].includes(M.elemento) && ['revelacao', 'confronto'].includes(c.ato)) l.push('cinza');
  if (['medo', 'assombracao'].includes(M.elemento) || ['cemiterio', 'mar', 'floresta', 'caverna'].includes(c.mapa.tipo) || c.hora === 'madrugada') l.push('nevoa');
  if (!fora && c.mapa.tipo !== 'caverna' && (['energia', 'transmissao'].includes(M.elemento) || ['investigacao', 'revelacao'].includes(c.ato))) l.push('luz');
  return l;
}

// desenha num canvas até parar(). ligados: função que devolve o conjunto de efeitos do momento
export function animar(cv, ligados, elemento, jan = window) {
  const g = cv.getContext('2d'), cor = COR[elemento] || '230,220,200', A = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), v: 0.6 + Math.random() * 0.8, f: Math.random() * 7 }));
  const nuvem = cv.ownerDocument.createElement('canvas'); nuvem.width = nuvem.height = 128; { const n = nuvem.getContext('2d'), d = n.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(205,212,222,.2)'); d.addColorStop(0.5, 'rgba(205,212,222,.08)'); d.addColorStop(1, 'rgba(205,212,222,0)'); n.fillStyle = d; n.fillRect(0, 0, 128, 128); }
  let vivo = true, antes = 0, t = 0, falha = 0, proxF = 2, raio = 0, proxR = 4, vazio = false;
  const passo = (agora) => {
    if (!vivo) return; jan.requestAnimationFrame(passo);
    const s = Math.min(0.1, (agora - antes) / 1000 || 0); if (s < 0.03) return; antes = agora; t += s; // 30 quadros por segundo bastam
    const e = ligados(), so = [...e].some((x) => x !== 'zoom'); if (!so) { if (!vazio) g.clearRect(0, 0, cv.width, cv.height); vazio = true; return; } vazio = false;
    const k = Math.min(1, 960 / (cv.clientWidth || 960)), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    g.clearRect(0, 0, W, H);
    if (e.has('nevoa')) for (let i = 0; i < 14; i++) { const p = A[i], r = H * (0.7 + (i % 4) * 0.22), x = ((p.x + t * 0.008 * p.v) % 1) * (W + 2 * r) - r, y = H * (0.52 + 0.42 * p.y) + Math.sin(t * 0.2 + p.f) * 14; g.drawImage(nuvem, x - r, y - r * 0.45, r * 2, r * 0.9); }
    if (e.has('chuva')) { g.strokeStyle = 'rgba(190,210,230,.34)'; g.lineWidth = 1.1; g.beginPath(); for (const p of A) { const y = ((p.y + t * 1.5 * p.v) % 1.1) * H, x = ((p.x + t * 0.05) % 1.05) * W, l = H * 0.05 * p.v; g.moveTo(x, y - l); g.lineTo(x - l * 0.16, y); } g.stroke(); }
    if (e.has('neve')) { g.fillStyle = 'rgba(240,246,255,.75)'; for (let i = 0; i < 110; i++) { const p = A[i]; g.beginPath(); g.arc(((p.x + Math.sin(t * 0.4 + p.f) * 0.02 + t * 0.012) % 1) * W, ((p.y + t * 0.07 * p.v) % 1) * H, 0.8 + p.v * 1.3, 0, 7); g.fill(); } }
    if (e.has('cinza')) for (let i = 60; i < 130; i++) { const p = A[i], y = 1 - ((p.y + t * 0.05 * p.v) % 1); g.fillStyle = `rgba(${cor},${(0.25 + 0.45 * Math.abs(Math.sin(t * 1.3 + p.f))) * Math.min(1, y * 2.5)})`; g.beginPath(); g.arc((p.x + Math.sin(t * 0.7 + p.f) * 0.025) * W, y * H, 0.7 + p.v, 0, 7); g.fill(); }
    // quedas de luz suaves e espaçadas: piscar rápido faz mal a quem tem fotossensibilidade
    if (e.has('luz')) { if ((proxF -= s) < 0) { falha = 0.5 + Math.random() * 0.25; proxF = 1.6 + Math.random() * 5; } falha = Math.max(0, falha - s * 0.75); g.fillStyle = `rgba(0,0,0,${0.06 + falha})`; g.fillRect(0, 0, W, H); }
    if (e.has('raio')) { if ((proxR -= s) < 0) { raio = 0.42; proxR = 7 + Math.random() * 12; } raio = Math.max(0, raio - s * 0.5); if (raio) { g.fillStyle = `rgba(215,228,255,${raio})`; g.fillRect(0, 0, W, H); } }
  };
  jan.requestAnimationFrame(passo); return () => { vivo = false; };
}
