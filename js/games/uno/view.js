// 🟥 우노 화면 — 가운데에 낸 카드와 더미, 아래에 내 손패(낼 수 있는 카드가 떠오른다). 색 바꾸기 카드는 누르면 색 고르기가 뜬다. 계산은 rules.js
import { h, clear, sfx } from '../../util.js';
import { hands, canPlay, colOf, valOf, WILD4 } from './rules.js';
import { arr } from '../place.js';
const CN = ['빨강', '노랑', '초록', '파랑'], face = c => (c >= 80 ? (c === WILD4 ? '+4' : '🌈') : valOf(c) === 10 ? '🚫' : valOf(c) === 11 ? '🔄' : valOf(c) === 12 ? '+2' : String(valOf(c)));
const label = c => (c >= 80 ? (c === WILD4 ? '색 바꾸고 네 장 먹어' : '색 바꾸기') : CN[colOf(c)] + ' ' + (valOf(c) === 10 ? '건너뛰기' : valOf(c) === 11 ? '거꾸로' : valOf(c) === 12 ? '두 장 먹어' : valOf(c)));
export const cardEl = (c, props = {}) => h(props.onclick ? 'button' : 'div', Object.assign({ class: 'un-card c' + (c >= 80 ? 'w' : colOf(c)) + (props.cls || ''), type: props.onclick ? 'button' : null, 'aria-label': label(c) }, props, { cls: null }), h('b', {}, face(c)), h('small', {}, face(c)));
export function mount({ onMove }) {
  const mid = h('div', { class: 'un-mid' }), hand = h('div', { class: 'un-hand' }), said = h('p', { class: 'un-said' }), pick = h('div', { class: 'un-pick', hidden: true }), el = h('div', { class: 'un' }, mid, said, pick, hand);
  let lastN = -1, wild = null;
  function update(s, ctx) {
    const me = ctx.seat, H = me >= 0 ? hands(s)[me] || [] : [], can = ctx.canPlay && s.win == null && s.turn === me, L = s.last, nm = i => ctx.names[i];
    if (s.n !== lastN) { wild = null; if (lastN >= 0 && L) (L.k === 'play' ? (L.hit === me ? sfx.no : sfx.tick) : sfx.tick)(); lastN = s.n; }
    clear(mid).append(
      h('button', { class: 'un-deck' + (can && !s.dw ? ' on' : ''), type: 'button', disabled: !can || !!s.dw, onclick: () => onMove({ k: 'draw' }) }, h('b', {}, '🂠'), h('small', {}, can && !s.dw ? '한 장 뽑기' : '더미 ' + arr(s.dk).length)),
      cardEl(s.top, { cls: ' top' }),
      h('div', { class: 'un-now c' + s.col }, h('small', {}, '지금 색'), h('b', {}, CN[s.col]), h('i', {}, s.dir === 1 ? '↻ 시계 방향' : '↺ 반대 방향')));
    said.textContent = s.win != null ? '' : can ? (s.dw ? '뽑은 카드를 낼 수 있어요. 내거나 넘겨요.' : H.some(c => canPlay(s, c)) ? '색이나 숫자가 같은 카드를 내요. (떠오른 카드)' : '낼 카드가 없어요. 더미에서 한 장 뽑아요.') : L ? nm(L.seat) + (L.k === 'play' ? ' → ' + label(L.c) + (L.hit != null ? ' · ' + nm(L.hit) + ' 카드 먹음!' : '') : L.k === 'draw' ? ' 한 장 뽑았어요' : ' 넘겼어요') : '';
    pick.hidden = wild == null; clear(pick); if (wild != null) pick.append(h('span', {}, '무슨 색으로 바꿀까요?'), ...CN.map((n, i) => h('button', { class: 'un-col c' + i, type: 'button', onclick: () => { const c = wild; wild = null; onMove({ k: 'play', c, col: i }); } }, n)), h('button', { class: 'btn small', type: 'button', onclick: () => { wild = null; update(s, ctx); } }, '취소'));
    const order = H.map((c, i) => [c, i]).sort((a, b) => a[0] - b[0]), drawn = s.dw && s.turn === me ? H.length - 1 : -1;
    hand.classList.toggle('my', !!can);
    clear(hand).append(...order.map(([c, i]) => { const ok = can && canPlay(s, c) && (drawn < 0 || i === drawn); return cardEl(c, { cls: (ok ? ' ok' : '') + (i === drawn ? ' drawn' : ''), disabled: !ok, onclick: () => { if (c >= 80) { wild = c; update(s, ctx); } else onMove({ k: 'play', c }); } }); }));
    if (can && s.dw) hand.append(h('button', { class: 'btn un-pass', type: 'button', onclick: () => onMove({ k: 'pass' }) }, '안 내고 넘기기'));
    if (me < 0) hand.append(h('p', { class: 'un-tv' }, ctx.names.map((n, i) => n + ' ' + (hands(s)[i] || []).length + '장').join(' · ')));
  }
  return { el, update };
}
