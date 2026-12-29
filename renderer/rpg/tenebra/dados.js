// Tenebra: os dados da página (renderer/rpg-tenebra) viram registros "rpgt" do grupo, um por documento:
//   { k: 'rpgt', id, cp: campanha, uid: quem escreveu, p: caminho, d: conteúdo }
// Caminhos: mestre/… (só de quem mestra), jog/<uid>/fichas/<id>, jog/<uid>/ach/<id>, rol/<uid>, vttj/<uid>, vtt/…, pub/…,
// ach/…, grupo/veiculo. Imagens não vão dentro do registro: viram arquivos do grupo e aqui fica só "img@<arquivo>@<dono>".
// Contas puras, sem tela nem rede (testes em tests/tenebra-unit.mjs).

export const MAX_DOC = 120000; // letras de um documento já sem as imagens
const PARTE = /^[\w.~-]{1,64}$/;
export const caminhoOk = (p) => typeof p === 'string' && p.length <= 200 && p.split('/').length <= 4 && p.split('/').every((x) => PARTE.test(x));

// o que um jogador (que não mestra) pode ler na própria tela; soFicha: a campanha só está liberada para criar fichas
export function podeLer(p, uid, soFicha = false) {
  if (p === 'jog/' + uid || p.startsWith(`jog/${uid}/`) || p.startsWith(`priv/${uid}`)) return true;
  return !soFicha && /^(vtt|vttj|rol|pub|ach|grupo)(\/|$)/.test(p);
}

// um id por caminho: dois aparelhos que criam o mesmo documento chegam ao mesmo registro
function hash(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export const idDoc = (cp, p) => `rpgt:${String(cp).slice(-24)}:${hash(p)}${hash(p + '#2')}`;

// ------------------------------------------------------------ imagens
const REF = /^img@(f:[0-9a-f]{24})@([\w.-]{1,64})$/;
export const REFS = /"(img@f:[0-9a-f]{24}@[\w.-]{1,64})"/g;
export const lerRef = (s) => { const m = REF.exec(s); return m ? { id: m[1], uid: m[2] } : null; };
// a imagem ainda não chegou deste amigo: entra um desenho no lugar, que lembra qual é e volta a ser a referência ao salvar
export const provisoria = (ref) => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="#231833" d="M0 0h10v10H0z"/><path d="M3 3h4v4H3z" fill="none" stroke="#b54dff" stroke-width=".4"/></svg>') + '#' + ref;
export const deProvisoria = (s) => { const r = s.startsWith('data:image/svg+xml,') ? s.slice(s.indexOf('#') + 1) : ''; return REF.test(r) ? r : ''; };
// troca cada texto do documento pelo que fn devolver (fn pode ser assíncrona)
export async function trocar(v, fn) {
  if (typeof v === 'string') return fn(v);
  if (Array.isArray(v)) return Promise.all(v.map((x) => trocar(x, fn)));
  if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await trocar(x, fn)])));
  return v;
}
const trocarJa = (v, fn) => (typeof v === 'string' ? fn(v) : Array.isArray(v) ? v.map((x) => trocarJa(x, fn)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, trocarJa(x, fn)])) : v);

// ------------------------------------------------------------ backup da campanha e missão pronta
// missao: vai só o que o Mestre preparou, sem rolagens; as fichas dos jogadores entram como fichas do Mestre, se ele quiser
export function empacotar(recs, key, { missao = false, fichas = true } = {}) {
  const out = [];
  for (const r of recs) {
    if (r.del || !caminhoOk(r.p) || !r.d || /^(rol\/|priv\/|vtt\/cam$)/.test(r.p)) continue;
    let p = r.p;
    if (missao && !/^(mestre|vtt|pub|ach|grupo)\//.test(p)) {
      const f = /^jog\/[^/]+\/fichas\/([^/]+)$/.exec(p);
      if (!f || !fichas || r.d.apagada) continue;
      p = 'mestre/' + f[1];
    }
    out.push({ p, d: trocarJa(r.d, (s) => { const i = lerRef(s); if (!i) return s; const k = key(i.id); return k ? 'img@' + k : ''; }) });
  }
  return out;
}
export function desempacotar(lista, { cp, me, uidOk, imgId }) {
  const recs = new Map();
  for (const x of (Array.isArray(lista) ? lista : []).slice(0, 2000)) {
    let p = x?.p;
    if (!caminhoOk(p) || !x.d || typeof x.d !== 'object' || !/^(mestre|jog|vtt|vttj|pub|ach|grupo)\//.test(p) || p === 'vtt/cam') continue;
    const [raiz, dono, sub, id] = p.split('/');
    if ((raiz === 'jog' || raiz === 'vttj') && !uidOk(dono)) { // quem não está neste servidor: as fichas passam a ser do Mestre
      if (sub !== 'fichas' || !id || x.d.apagada) continue;
      p = 'mestre/' + id;
    }
    const d = trocarJa(x.d, (s) => { if (!s.startsWith('img@')) return s; const n = imgId(s.slice(4)); return n ? `img@${n}@${me}` : ''; });
    if (JSON.stringify(d).length > MAX_DOC) continue;
    recs.set(p, { k: 'rpgt', id: idDoc(cp, p), cp, uid: me, p, d });
  }
  return [...recs.values()];
}
