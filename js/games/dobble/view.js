// 🎯 도블 화면 — 가운데 카드와 내 카드. 계산은 rules.js
import { h, clear, sfx } from '../../util.js';
import { CARDS, SETS } from './rules.js';
import { arr } from '../place.js';

// 카드 번호로 늘 같은 배치가 나오게 하는 작은 난수
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
function face(el, card, onTap, syms0, sd, upright) {
  clear(el); if (card == null) return;
  const r = rng(card * 7919 + 13 + sd * 31), syms = [...CARDS[card]].sort(() => r() - 0.5), off = r() * 360;
  syms.forEach((sym, k) => {
    const ang = (off + (k - 1) * (360 / 7)) * Math.PI / 180, rad = k === 0 ? 0 : 31;
    const b = h(onTap ? 'button' : 'span', { class: 'd-sym', type: onTap ? 'button' : null, 'aria-label': onTap ? '그림 ' + (k + 1) : null,
      style: { left: 50 + Math.cos(ang) * rad + '%', top: 50 + Math.sin(ang) * rad + '%', '--sz': (0.15 + r() * 0.06).toFixed(3), '--rot': (upright ? Math.round(r() * 24 - 12) : Math.round(r() * 360)) + 'deg' },
      onclick: onTap ? () => onTap(sym, b) : null }, syms0[sym]);
    el.append(b);
  });
}

export function mount({ onMove }) {
  const mid = h('div', { class: 'd-card' }), mine = h('div', { class: 'd-card mine' }), note = h('div', { class: 'd-note', 'aria-live': 'polite' });
  const el = h('div', { class: 'dob' }, h('div', { class: 'd-wrap' }, h('small', {}, '가운데 카드'), mid), note, h('div', { class: 'd-wrap' }, h('small', {}, '내 카드'), mine));
  let sig = '', cur = null, can = false, frozen = 0;
  function tap(sym, b) {
    if (!can || !cur || Date.now() < frozen) return;
    if (CARDS[cur.c].includes(sym)) return onMove({ sym, c: cur.c });
    frozen = Date.now() + 2000; sfx.no(); note.textContent = '땡! 2초 쉬어요'; mine.classList.add('frozen'); b.classList.add('bad');
    setTimeout(() => { mine.classList.remove('frozen'); b.classList.remove('bad'); if (note.textContent.startsWith('땡')) note.textContent = ''; }, 2000);
  }
  function update(s, ctx) {
    cur = s; can = ctx.canPlay;
    const my = arr(s.h)[ctx.seat], g = s.c + '|' + my + '|' + s.n;
    if (g !== sig) {
      sig = g; const S0 = SETS[s.set || 0], syms0 = S0.syms, sd = s.sd || 0; face(mid, s.c, null, syms0, sd, S0.upright); face(mine, my, tap, syms0, sd, S0.upright);
      note.textContent = !s.n ? '' : s.got === -1 ? '⏰ 아무도 못 찾아서 카드를 넘겼어요' : s.got === ctx.seat ? '🎉 내가 찾았다! +1점' : ctx.names[s.got] + ' 찾았다!';
    }
    el.classList.toggle('off', !can);
  }
  return { el, update };
}
