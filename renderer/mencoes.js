// @menções do chat. O texto guarda "@Nome" como a pessoa escreveu; o nome pode ter várias palavras
// ("@ventilador panasonic"), então quem decide onde ele termina é a lista de pessoas, não o primeiro espaço.
// A mensagem também leva `at`: [[id, nome], ...] de quem foi marcado, para o aviso chegar mesmo se a pessoa
// trocar de nome ou se quem lê ainda não a conhece.
const WORD = /[\p{L}\p{N}_]/u;
const MAX_AT = 20;

// acha os "@Nome" de gente conhecida: [{ start, end, ids }]. Vale o nome mais comprido ("@ana paula" não marca a "ana").
export function findMentions(text, people) {
  text = String(text || '');
  if (!text.includes('@')) return [];
  const names = new Map(); // nome em minúsculas -> ids (duas pessoas podem ter o mesmo nome)
  for (const p of people) {
    const n = String(p.name || '').trim().toLowerCase();
    if (n) names.set(n, (names.get(n) || new Set()).add(p.id));
  }
  const sorted = [...names].sort((a, b) => b[0].length - a[0].length);
  const out = [];
  for (let i = text.indexOf('@'); i >= 0; i = text.indexOf('@', i + 1)) {
    if (i && WORD.test(text[i - 1])) continue; // e-mail
    const hit = sorted.find(([n]) => {
      const end = i + 1 + n.length;
      return text.slice(i + 1, end).toLowerCase() === n && !WORD.test(String.fromCodePoint(text.codePointAt(end) ?? 32));
    });
    if (!hit) continue;
    out.push({ start: i, end: i + 1 + hit[0].length, ids: [...hit[1]] });
    i += hit[0].length;
  }
  return out;
}

// o campo `at` de uma mensagem nova
export function atOf(text, people) {
  const ids = new Set(findMentions(text, people).flatMap((m) => m.ids));
  return people.filter((p) => ids.has(p.id)).slice(0, MAX_AT).map((p) => [p.id, String(p.name).trim().slice(0, 40)]);
}

// o `at` que chegou de outro PC, conferido, como lista de pessoas
export const atPeople = (at) =>
  (Array.isArray(at) ? at.slice(0, MAX_AT) : [])
    .filter((x) => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' && x[1].trim())
    .map(([id, name]) => ({ id, name: name.slice(0, 40) }));

export const mentions = (m, me) => atPeople(m.at).some((p) => p.id === me.id) || findMentions(m.text, [...atPeople(m.at), me]).some((x) => x.ids.includes(me.id));

// o que está sendo digitado depois do "@", antes do cursor (com espaço só enquanto for o começo do nome de alguém)
export function mentionQuery(before, people, plain) {
  const m = before.match(/(?:^|\s)@([^@\n]{0,32})$/);
  if (!m) return null;
  const q = plain(m[1]);
  const names = people.map((u) => [u, plain(u.name)]);
  // já é o nome inteiro de alguém e um espaço: a menção acabou (o Enter tem que enviar, não completar)
  if (/\s/.test(q) && names.some(([, n]) => n && q.startsWith(n + ' '))) return null;
  const list = names.filter(([, n]) => (/\s/.test(q) ? n.startsWith(q) : n.includes(q))).sort((a, b) => b[1].startsWith(q) - a[1].startsWith(q)).map(([u]) => u);
  return list.length ? { len: m[1].length, list } : null;
}
