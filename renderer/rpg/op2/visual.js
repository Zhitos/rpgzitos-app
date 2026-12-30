// Ordem 2: as melhorias de aparência dos desafios e da investigação. Cada uma liga e desliga sozinha no botão
// "Aparência" e a escolha fica só neste aparelho. Nada aqui muda regra: tudo é aplicado por cima do quadro pronto.
import { dieSvg, look } from './dados.js';

export const VIS = [
  { id: 'dados', g: 'Dados', n: 'Dados com os símbolos do livro', x: 'Triângulo, quadrado, losango, hexágono deitado, pentágono e hexágono em pé. Desligado: quadrados simples.' },
  { id: 'cores', g: 'Dados', n: 'Uma cor por tipo de dado', x: 'd4 verde, d6 osso, d8 azul, d10 roxo, d12 âmbar, d20 rosa. O vermelho é do Mestre.' },
  { id: 'anim', g: 'Dados', n: 'Dado girando ao rolar', x: 'Só o dado novo se mexe.' },
  { id: 'cena', g: 'Desafios', n: 'Ilustração de cada desafio', x: 'Uma faixa desenhada no alto. Na furtividade, o olho abre conforme o grupo perde dados.' },
  { id: 'vez', g: 'Desafios', n: 'Aviso de quem falta agir', x: 'Diz se é a sua vez. O Mestre vê quem ainda não agiu.' },
  { id: 'regra', g: 'Desafios', n: 'Regra recolhida', x: 'O texto vira "Como funciona" e abre com um clique.' },
  { id: 'meu', g: 'Desafios', n: 'Meu cartão primeiro e cartões largos', x: 'O seu personagem vem antes e os cartões usam a tela toda.' },
  { id: 'mural', g: 'Investigação', n: 'Mural de cortiça', x: 'Os pontos de interesse ficam presos num mural, com papéis levemente tortos.' },
  { id: 'livro', g: 'Investigação', n: 'Quadro do livro', x: 'Cabeçalho preto com lupa, uma cor e um ícone por perícia e as ferramentas em azul. Desligado: papel simples.' },
  { id: 'passos', g: 'Investigação', n: 'Passo a passo', x: 'Mostra em que etapa da investigação você está: ponto, perícia, aprofundar.' },
  { id: 'pistas', g: 'Investigação', n: 'Contador e pistas novas', x: 'Cada ponto mostra quantas pistas já saíram, e a pista nova ganha um selo.' },
  { id: 'pressao', g: 'Investigação', n: 'Medidor de sobrecarga', x: 'Cinco marcas que acendem por rodada, e as bordas da tela escurecem.' },
];
const KEY = 'rpgz.o2vis';
const readOff = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return new Set(Array.isArray(v) ? v : []); } catch { return new Set(); } };

// ilustrações: traços simples num quadro de 800 x 110. a = destaque, b = fundo
const NS = 'http://www.w3.org/2000/svg';
const pts = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const eyeArt = (t) => {
  const o = 6 + t * 36; // abertura do olho
  return `<g class="b">${pts(9, (i) => `<path d="M${40 + i * 90} 110V${28 + (i % 3) * 8}h44V110"/>`)}</g><path class="f" d="M300 55Q400 ${55 - o * 1.7} 500 55Q400 ${55 + o * 1.7} 300 55Z"/><path class="a" d="M300 55Q400 ${55 - o * 1.7} 500 55Q400 ${55 + o * 1.7} 300 55Z"/><ellipse class="s" cx="400" cy="55" rx="${7 + t * 13}" ry="${Math.min(o * 0.72, 7 + t * 13)}"/>`;
};
const road = (l) => l.map(([x, y]) => `${x} ${y}`).join('L');
export const ART = {
  esc: eyeArt,
  furt: eyeArt,
  ext: () => `<path class="b" d="M40 80Q200 10 400 60T760 30"/>${pts(9, (i) => `<circle class="${i < 4 ? 's' : 'a'}" cx="${60 + i * 85}" cy="${[70, 47, 36, 42, 58, 68, 62, 45, 31][i]}" r="7"/>`)}`,
  tranca: () => `<path class="b" d="M0 88H800M0 24H800"/>${pts(12, (i) => `<path class="a" d="M${90 + i * 56} 24v${14 + ((i * 7) % 5) * 8}"/><rect class="s" x="${83 + i * 56}" y="${40 + ((i * 7) % 5) * 8}" width="14" height="10" rx="2"/>`)}`,
  arromb: () => `<path class="b" d="M300 110V12h200v98M400 12v98M300 60h200"/><path class="a" d="M400 58l-26-18 4-20M400 58l34-12 12-22M400 58l-30 20-22-4M400 58l22 24 28 2M400 58l-4 34"/><circle class="s" cx="400" cy="58" r="6"/>`,
  escalar: () => `<path class="b" d="M0 110L${road([[120, 70], [210, 88], [330, 34], [400, 52], [520, 8], [640, 58], [700, 44], [800, 96]])}"/><path class="a" d="M520 8L${road([[498, 34], [470, 30], [452, 52], [424, 46], [400, 76], [372, 78]])}"/><circle class="s" cx="452" cy="52" r="6"/><path class="s" d="M520 8v-6h20l-6 5 6 5h-20z"/>`,
  equil: () => `<path class="b" d="M0 110V34h170v76M630 110V34h170v76M40 50h20M90 50h20M690 50h20M740 50h20M40 76h20M90 76h20M690 76h20M740 76h20"/><path class="a" d="M170 34Q400 56 630 34M340 30L450 52"/><circle class="s" cx="396" cy="18" r="7"/><path class="a" d="M396 25v16"/>`,
  alcan: () => `<path class="b" d="M0 80h300v30M500 110V56h300"/><path class="a" stroke-dasharray="4 9" d="M290 70Q400 -20 510 46"/><circle class="s" cx="400" cy="17" r="8"/>`,
  sust: () => `<path class="b" d="M0 104H800"/><path class="s" d="M250 22h300v24H250z"/><path class="a" d="M400 58l-26 20 8 26M400 58l26 20-8 26M400 58l-34-10M400 58l34-10"/><circle class="a" cx="400" cy="56" r="8"/>`,
  pers: () => `<path class="b" d="M0 110V60h70V34h60v40h70V22h50v60h90V44h60v40h80V30h70v50h70V50h80v30h100v30"/><path class="a" d="M60 96h120M230 96h60M330 96h180M560 96h40M640 96h110"/><path class="s" d="M700 84l22 12-22 12z"/>`,
  hack: () => `${pts(26, (i) => `<path class="b" d="M${20 + i * 30} ${8 + ((i * 13) % 40)}v${16 + ((i * 29) % 50)}"/>`)}<path class="a" d="M330 30l-34 26 34 26M470 30l34 26-34 26M424 20l-46 72"/>`,
  lab: () => `<path class="b" d="M0 104H800"/><path class="a" d="M372 14h36M380 14v32l-34 50q-4 8 6 8h76q10 0 6-8l-34-50V14"/><path class="s" d="M362 76h56l14 20q3 5-4 5h-76q-7 0-4-5z"/><path class="a" d="M250 30v62q0 12 12 12t12-12V30M530 30v62q0 12 12 12t12-12V30"/><circle class="s" cx="404" cy="60" r="4"/><circle class="s" cx="388" cy="50" r="3"/>`,
  soc: () => `${[[230, -6], [345, 4], [470, -3]].map(([x, r]) => `<g transform="rotate(${r} ${x + 45} 55)"><rect class="b" x="${x}" y="10" width="90" height="92"/><circle class="a" cx="${x + 45}" cy="42" r="13"/><path class="a" d="M${x + 20} 78q25 -34 50 0"/></g>`).join('')}<path class="s" d="M275 8a4 4 0 1 0 .1 0M390 8a4 4 0 1 0 .1 0M515 8a4 4 0 1 0 .1 0"/><path class="a" d="M275 12L390 12L515 12"/>`,
  radio: () => `<path class="a" d="M0 55${pts(100, (i) => { const k = Math.abs(i - 50) < 14 ? 40 : Math.abs(i - 50) < 28 ? 16 : 5; return `L${8 + i * 8} ${(55 + Math.sin(i * 12.9898) * k).toFixed(1)}`; })}"/>`,
};
export function artSvg(ty, t = 0.3) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 800 110');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('class', 'o2-art');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = (ART[ty] || ART.ext)(t); // só texto fixo deste arquivo
  return svg;
}

export function installVisual(T, { gm, btn, acts }) {
  const { h, S } = T;
  let off = readOff();
  const on = (id) => !off.has(id);
  const apply = () => { look.flat = !on('dados'); look.cor = on('cores'); };
  apply();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...off])); } catch { /* sem armazenamento: vale até fechar */ } apply(); T.renderTab(); };
  const classes = (root) => { for (const v of VIS) if (on(v.id)) root.classList.add('v-' + v.id); };

  function dialog() {
    const box = h('div', 'rt-wiz o2-vis');
    T.modal('Aparência', box);
    const draw = () => box.replaceChildren(
      h('p', 'muted', 'Ligue e desligue cada melhoria. Vale só para você, neste aparelho, e muda na hora.'),
      h('div', 'o2-dicerow', [4, 6, 8, 10, 12, 20].map((s) => h('span', 'o2-bd', dieSvg(s, s), h('small', null, 'd' + s)))),
      ...['Dados', 'Desafios', 'Investigação'].map((g) => h('div', 'rt-f', h('span', null, g), VIS.filter((v) => v.g === g).map((v) => h('label', 'rt-check o2-visi', h('input', { type: 'checkbox', checked: on(v.id), onchange: (e) => { if (e.target.checked) off.delete(v.id); else off.add(v.id); save(); draw(); } }), h('span', null, h('b', null, v.n), h('small', 'muted', v.x)))))),
      acts(btn('rt-btn ghost sm', 'check', 'Ligar tudo', () => { off = new Set(); save(); draw(); }), btn('rt-btn ghost sm', 'x', 'Desligar tudo', () => { off = new Set(VIS.map((v) => v.id)); save(); draw(); })),
    );
    draw();
  }
  const button = () => btn('rt-btn ghost sm o2-visb', 'sliders', 'Aparência', dialog, 'Escolher quais melhorias visuais usar neste aparelho');

  // gira só os dados que mudaram desde o último desenho deste quadro
  function spin(root, key) {
    const prev = (S.o2prev ||= {});
    const now = {};
    const seen = {};
    for (const el of root.querySelectorAll('.o2-bd')) {
      const v = el.querySelector('text')?.textContent || '';
      const box = el.closest('[data-cid]')?.dataset.cid || el.closest('.o2-eye, .o2-lock') ? (el.closest('[data-cid]')?.dataset.cid || 'gm') : '';
      if (!box || el.closest('.o2-dial, .o2-guess') || !/^\d+$/.test(v)) continue;
      const k = `${box}:${el.querySelector('small')?.textContent}:${v}`;
      const n = (seen[k] = (seen[k] || 0) + 1);
      now[k] = n;
      if (on('anim') && prev[key] && n > (prev[key][k] || 0)) el.classList.add('roll');
    }
    prev[key] = now;
  }

  // quadro de um desafio pronto → com as melhorias ligadas
  function desafio(root, ch) {
    classes(root);
    const lanes = [...root.querySelectorAll('.o2-lane')];
    const rule = root.querySelector('.o2-chrule');
    if (on('regra') && rule) rule.replaceWith(h('details', { class: 'o2-invhelp', open: !!S.o2rule, ontoggle: (e) => { S.o2rule = e.target.open; } }, h('summary', null, 'Como funciona'), h('p', null, rule.textContent)));
    if (on('cena')) {
      const hid = root.querySelectorAll('.o2-lane .o2-bd:not(.out)').length;
      const t = !['esc', 'furt'].includes(ch.ty) ? 0.3 : lanes.some((l) => l.querySelector('.rt-tag.bad')) ? 1 : hid ? Math.max(0.12, 0.85 - (0.3 * hid) / Math.max(1, lanes.length)) : 0.15;
      root.querySelector('.o2-chhead')?.after(h('div', 'o2-scene', artSvg(ch.ty, t)));
    }
    if (on('vez') && !ch.done && lanes.length) {
      const ready = lanes.filter((l) => l.dataset.oa !== 'wait' && l.querySelector('.o2-acts button:not(:disabled), .o2-ch-op'));
      const nameOf = (l) => l.querySelector('.o2-lane-h b')?.textContent;
      const names = ready.filter((l) => !l.dataset.vig).map(nameOf);
      const vig = (v) => lanes.filter((l) => l.dataset.vig === v).map(nameOf); // Vigilantes aguardando, ou com a vez depois do Mestre
      const wait = vig('wait'), late = vig('late');
      const extra = wait.length ? ` Vigilante aguardando para agir depois: ${wait.join(', ')}.` : '';
      const mine = lanes.find((l) => l.classList.contains('me'));
      const oa = lanes.filter((l) => l.dataset.oa === 'wait').map(nameOf); // pediram outra ação
      const act = mine?.dataset.oa !== 'wait' && mine?.querySelector('.o2-acts button:not(:disabled), .o2-ch-op');
      const strip = gm()
        ? h('div', 'o2-turn' + (!oa.length && (names.length || late.length) ? '' : ' go'), oa.length ? `Decida a outra ação de ${oa.join(', ')}: vantagem, penalidade ou só passar o turno.` : late.length ? `O Vigilante ainda pode agir antes da próxima rodada: ${late.join(', ')}` : names.length ? `Podem agir: ${names.join(', ')}.${extra}` : `Ninguém mais tem ação pendente: a vez é sua.${extra}`)
        : mine ? h('div', 'o2-turn' + (act && mine.dataset.vig !== 'wait' ? ' go' : ''), mine.dataset.oa === 'wait' ? 'Seu turno continua aberto: o Mestre está decidindo a sua outra ação.' : act && mine.dataset.vig === 'wait' ? 'Você está aguardando. Veja o que acontece e aja quando quiser.' : act && mine.dataset.vig === 'late' ? 'O Mestre já agiu. Vigilante, esta é a hora de usar a sua ação, se quiser.' : act ? 'Sua vez: escolha uma ação no seu cartão.' : 'Você já agiu ou não tem ação agora. Aguarde.') : null;
      if (strip) root.querySelector('.o2-lanes')?.before(strip);
    }
    spin(root, `${ch.id}:${ch.v}`);
  }

  function invest(root, { ird, hot, step, mine }) {
    classes(root);
    if (on('mural')) root.querySelector('.o2-pois')?.classList.toggle('vazio', !root.querySelector('.o2-poi'));
    if (on('passos') && mine) {
      const at = step == null ? 0 : step === 2 || step === 'int' ? 1 : step === 'wait' ? 2 : step === 'fim' ? 4 : 3;
      root.querySelector('.o2-invgrid')?.before(h('ol', 'o2-steps', ['Escolha um ponto', step === 'int' ? 'Diga o que faz' : 'Use uma perícia', 'Espere o grupo', 'Observe ou examine'].map((t, i) => h('li', { class: i === at ? 'on' : i < at ? 'ok' : '' }, h('b', null, i + 1), t))));
    }
    if (on('pistas')) {
      for (const p of root.querySelectorAll('.o2-poi')) {
        const n = +p.dataset.n || 0;
        if (!p.classList.contains('pin')) p.querySelector('header')?.append(h('span', 'o2-count' + (n ? ' on' : ''), p.dataset.of ? `${n}/${p.dataset.of}` : `${n} pista${n === 1 ? '' : 's'}`));
      }
      const clues = [...root.querySelectorAll('.o2-clue[data-key]')];
      const first = !S.o2clues || S.o2cluesCp !== S.cp;
      if (first) { S.o2clues = {}; S.o2cluesCp = S.cp; }
      const t = Date.now();
      for (const c of clues) {
        S.o2clues[c.dataset.key] ??= first ? 0 : t;
        if (t - S.o2clues[c.dataset.key] < 60000) { c.classList.add('nova'); c.querySelector('small')?.append(h('em', null, 'nova')); }
      }
    }
    const load = root.querySelector('.o2-overload');
    if (on('pressao') && ird && load) {
      const n = Math.min(5, ird);
      load.prepend(h('span', { class: 'o2-press', title: `Rodada ${ird} de investigação` }, Array.from({ length: 5 }, (_, i) => h('i', { class: i < n ? 'on' : '' }))));
      if (hot) root.style.setProperty('--press', String(0.08 + n * 0.09));
      root.classList.toggle('tenso', hot);
    }
  }
  return { on, button, desafio, invest, dialog };
}
