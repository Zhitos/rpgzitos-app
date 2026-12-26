// Ordem 2: recolher e abrir os cartões da investigação e do Compêndio. Vale só para este aparelho e fica guardado por campanha.
export function installDobras(T, { btn }) {
  const { h, S } = T;
  const key = () => 'rpg-o2min:' + (S.cp || '');
  const load = () => {
    if (S.o2min?.cp === S.cp) return S.o2min.ids;
    let l = [];
    try { l = JSON.parse(localStorage.getItem(key()) || '[]'); } catch { /* sem armazenamento: vale até fechar */ }
    S.o2min = { cp: S.cp, ids: new Set(Array.isArray(l) ? l : []) };
    return S.o2min.ids;
  };
  const has = (id) => load().has(id);
  const set = (ids, min) => {
    const s = load();
    for (const id of ids) s[min ? 'add' : 'delete'](id);
    try { localStorage.setItem(key(), JSON.stringify([...s].slice(-400))); } catch { /* idem */ }
    T.renderTab();
  };
  const toggle = (id) => set([id], !has(id));
  // o cabeçalho inteiro abre e recolhe; o botão com a seta serve ao teclado
  const arm = (el, head, id, name) => {
    const min = has(id);
    el.classList.toggle('min', min);
    head.classList.add('o2-dobra');
    head.append(h('button', { type: 'button', class: 'o2-dobrab', title: min ? 'Abrir' : 'Recolher', 'aria-label': `${min ? 'Abrir' : 'Recolher'} ${name}`, 'aria-expanded': String(!min) }, T.ic(min ? 'chevron-right' : 'chevron-down')));
    head.addEventListener('click', () => toggle(id));
    return el;
  };
  // seção com título (h3): recolhida, sobra só o título
  const sec = (el, id) => {
    const head = el?.querySelector(':scope > h3');
    return head ? arm(el, head, id, head.firstChild?.textContent.trim() || 'a seção') : el;
  };
  const all = (ids) => {
    if (ids.length < 2) return null;
    const open = ids.some((id) => !has(id));
    return btn('rt-btn ghost sm', open ? 'chevron-right' : 'chevron-down', open ? 'Recolher todos' : 'Abrir todos', () => set(ids, open), 'Só na sua tela');
  };
  return { has, arm, sec, all };
}
