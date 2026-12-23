// 🤖 로보 77 화면 — 가운데에 지금 합(크게)과 위험한 수 줄, 아래에 내 손패(카드마다 '내면 몇이 되는지'가 보인다). 계산은 rules.js
import { h, clear, sfx } from '../../util.js';
import { hands, risk, isNum, REV, X2 } from './rules.js';
import { arr } from '../place.js';
const face = c => (c === REV ? '🔄' : c === X2 ? '×2' : c === -10 ? '−10' : String(c)), name = c => (c === REV ? '방향 바꾸기' : c === X2 ? '다음 사람 두 장' : face(c));
export function mount({ onMove }) {
  const sum = h('div', { class: 'lb-sum' }), line = h('div', { class: 'lb-line' }), said = h('p', { class: 'lb-said' }), hand = h('div', { class: 'lb-hand' }), el = h('div', { class: 'lb' }, h('div', { class: 'lb-mid' }, sum, line), said, hand);
  let lastN = -1;
  function update(s, ctx) {
    const me = ctx.seat, H = me >= 0 ? hands(s)[me] || [] : [], can = ctx.canPlay && s.win == null && s.turn === me, L = s.last, nm = i => ctx.names[i], t = s.sum || 0;
    if (s.n !== lastN) { if (lastN >= 0 && L) (L.lose ? sfx.no : sfx.tick)(); sum.classList.remove('pop'); void sum.offsetWidth; sum.classList.add('pop'); lastN = s.n; }
    clear(sum).append(h('small', {}, '지금 합'), h('b', { class: t >= 66 ? 'hot' : t >= 44 ? 'warm' : '' }, String(t)), h('i', {}, s.dir === 1 ? '↻' : '↺'));
    clear(line).append(...[11, 22, 33, 44, 55, 66, 77].map(v => h('span', { class: 'lb-mark' + (v <= t ? ' past' : '') + (v === 77 ? ' end' : '') }, v === 77 ? '77 💥' : String(v))));
    said.className = 'lb-said' + (L && L.lose ? ' no' : '');
    said.textContent = s.win != null ? '' : L && L.lose ? '💥 ' + nm(L.seat) + ' → ' + name(L.c) + ' = ' + L.sum + (L.dead ? ' · 탈락!' : ' · 칩 하나를 잃었어요') + (L.end ? ' (77 넘음 → 0부터 다시)' : '')
      : can ? (s.two ? '×2 를 받았어요. 카드를 ' + s.two + '장 내야 해요!' : '카드 한 장을 내요. 합이 11·22·33…77 이 되면 안 돼요!') : L ? nm(L.seat) + ' → ' + name(L.c) + (isNum(L.c) ? ' = ' + L.sum : '') : '';
    hand.classList.toggle('my', !!can);
    clear(hand).append(...H.map(c => { const r = risk(s, c), no = c === X2 && s.x2 && H.some(x => x !== X2), to = isNum(c) ? t + c : t;
      return h('button', { class: 'lb-card' + (isNum(c) ? '' : ' sp') + (r ? ' bad' : ''), type: 'button', disabled: !can || no, 'aria-label': name(c), onclick: () => onMove({ k: 'play', c }) }, h('b', {}, face(c)), h('small', {}, c === REV ? '방향 바꾸기' : c === X2 ? '다음 사람 2장' : '→ ' + to + (r === 2 ? ' 💥' : r === 1 ? ' ⚠️' : ''))); }));
    if (me < 0) hand.append(h('p', { class: 'un-tv' }, ctx.names.map((n, i) => n + ' ' + (arr(s.out)[i] ? '탈락' : '칩 ' + (arr(s.lf)[i] || 0))).join(' · ')));
  }
  return { el, update };
}
