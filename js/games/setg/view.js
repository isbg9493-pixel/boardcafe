// 🔺 세트 화면 — 펼친 카드에서 세 장을 고르면 바로 낸다. 카드는 모양(동그라미·세모·네모) · 색 · 개수 · 무늬(꽉 참·줄무늬·빈 것)를 새로 그렸다. 계산은 rules.js
import { h, clear, sfx } from '../../util.js';
import { attrs } from './rules.js';
import { arr } from '../place.js';
const COL = ['#e4572e', '#17a398', '#7b4bd6'], SHAPE = ['<circle cx="20" cy="20" r="15"/>', '<path d="M20 4 L37 35 H3 Z"/>', '<rect x="5" y="5" width="30" height="30" rx="5"/>'];
export function cardEl(c, props = {}) {
  const [k, col, sh, fill] = attrs(c), el = h('button', Object.assign({ class: 'st-card', type: 'button' }, props)), f = fill === 0 ? COL[col] : fill === 1 ? `url(#stp${col})` : 'none';
  el.innerHTML = Array.from({ length: k + 1 }, () => `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><pattern id="stp${col}" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="2.2" height="5" fill="${COL[col]}"/></pattern></defs><g fill="${f}" stroke="${COL[col]}" stroke-width="3.2" stroke-linejoin="round">${SHAPE[sh]}</g></svg>`).join('');
  el.setAttribute('aria-label', ['동그라미', '세모', '네모'][sh] + ' ' + (k + 1) + '개'); return el;
}
export function mount({ onMove }) {
  const grid = h('div', { class: 'st-grid' }), said = h('p', { class: 'st-said' }), el = h('div', { class: 'st' }, grid, said);
  let sel = [], lastKey = '';
  function update(s, ctx) {
    const b = arr(s.b), L = s.last, key = s.n + ':' + (L && L.t || 0), can = ctx.seat >= 0 && s.win == null;
    sel = sel.filter(c => b.includes(c));
    if (key !== lastKey) { if (lastKey && L) { if (L.seat === ctx.seat || L.ok) (L.ok ? sfx.ok : sfx.no)(); if (L.seat === ctx.seat) sel = []; } lastKey = key; }
    el.style.setProperty('--cols', b.length > 12 ? 5 : 4);
    clear(grid).append(...b.map(c => cardEl(c, { class: 'st-card' + (sel.includes(c) ? ' sel' : ''), disabled: !can, onclick: () => {
      sel = sel.includes(c) ? sel.filter(x => x !== c) : [...sel, c]; if (sel.length === 3) { const m = sel; sel = []; onMove({ k: 'set', c: m }); } update(s, ctx); } })));
    const nm = i => (i < 0 ? '아무도 못 찾아서' : ctx.names[i]);
    said.className = 'st-said' + (L ? (L.ok ? ' ok' : ' no') : '');
    said.textContent = s.win != null ? '' : !L ? '네 가지(모양·색·개수·무늬)가 저마다 모두 같거나 모두 다른 세 장을 골라요.' : L.seat < 0 ? '⏰ 아무도 못 찾아서 세트 하나를 치웠어요.' : L.ok ? '⭕ ' + nm(L.seat) + ' 세트! +1' : '❌ ' + nm(L.seat) + ' 땡! 세트가 아니에요 −1';
  }
  return { el, update };
}
