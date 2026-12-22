// 🟦 땅따먹기 블록 화면 — 판 + 내 조각 상자. 조각을 고르고 → 판을 눌러 자리를 잡고(미리 보기) → 돌리기·뒤집기 → 놓기
import { h, clear } from '../../util.js';
import { ORI, SIZE, cellsAt, valid, rot, flip, startOf } from './rules.js';
import { arr } from '../place.js';

export function mount({ onMove }) {
  const boardEl = h('div', { class: 'bk-board' }), tray = h('div', { class: 'bk-tray' }), ctl = h('div', { class: 'bk-ctl' });
  const el = h('div', { class: 'bk' }, boardEl, h('div', { class: 'bk-side' }, ctl, tray));
  let S = null, C = null, sel = null, cells = [], lastN = -1;
  function build(sz) {
    clear(boardEl); boardEl.style.setProperty('--n', sz);
    cells = Array.from({ length: sz * sz }, (_, i) => { const c = h('i'); c.addEventListener('click', () => tap(i)); boardEl.append(c); return c; });
  }
  const dims = (p, o) => ({ w: Math.max(...ORI[p][o].map(c => c[0])) + 1, hh: Math.max(...ORI[p][o].map(c => c[1])) + 1 });
  function clamp() { const d = dims(sel.p, sel.o), sz = S.sz; sel.x = Math.max(0, Math.min(sz - d.w, sel.x)); sel.y = Math.max(0, Math.min(sz - d.hh, sel.y)); }
  function tap(i) {   // 누른 칸이 조각 가운데쯤 오게
    if (!C.canPlay || !sel) return;
    const d = dims(sel.p, sel.o), sz = S.sz; sel.x = (i % sz) - Math.floor((d.w - 1) / 2); sel.y = Math.floor(i / sz) - Math.floor((d.hh - 1) / 2); sel.placed = true; clamp(); draw();
  }
  function pieceBtn(p, used) {
    const o = sel && sel.p === p ? sel.o : 0, d = dims(p, o), on = new Set(ORI[p][o].map(c => c[1] * d.w + c[0]));
    return h('button', { class: 'bk-p' + (sel && sel.p === p ? ' sel' : ''), type: 'button', disabled: used || !C.canPlay, 'aria-label': SIZE[p] + '칸 조각',
      onclick: () => { sel = sel && sel.p === p ? null : { p, o: 0, x: 0, y: 0, placed: false }; draw(); } },
      h('span', { class: 'bk-shape', style: { '--w': d.w } }, Array.from({ length: d.w * d.hh }, (_, k) => h('i', { class: on.has(k) ? 'on' : '' }))));
  }
  function draw() {
    const s = S, c = C, sz = s.sz, me = c.seat, used = arr(s.used)[me] || '';
    const ghost = sel && sel.placed ? cellsAt(sel.p, sel.o, sel.x, sel.y) : null, ok = ghost ? valid(s, me, ghost) : false;
    const gset = new Set((ghost || []).map(([x, y]) => y * sz + x)), lp = new Set(arr(s.lp)), st = startOf(sz, me), stI = st[1] * sz + st[0];
    for (let i = 0; i < sz * sz; i++) cells[i].className = 'k' + s.b[i] + (lp.has(i) ? ' lp' : '') + (gset.has(i) ? (ok ? ' g ok' : ' g bad') : '') + (i === stI && s.b[i] === '0' ? ' st' : '');
    clear(ctl);
    if (!c.canPlay) ctl.append(h('p', {}, s.win != null ? '판이 끝났어요' : '친구 차례예요. 다음에 놓을 조각을 미리 생각해요'));
    else if (!sel) ctl.append(h('p', {}, '① 아래에서 조각을 골라요' + (s.b.includes(String(me + 1)) ? '' : ' (첫 조각은 ★ 칸을 덮어야 해요)')));
    else ctl.append(h('p', {}, !sel.placed ? '② 판에서 놓을 자리를 눌러요' : ok ? '③ 좋아요! 놓기를 눌러요' : '여기는 안 돼요. 내 조각과 꼭짓점만 닿게 해요'),
      h('div', { class: 'row c' }, h('button', { class: 'btn small', type: 'button', onclick: () => { sel.o = rot(sel.p, sel.o); clamp(); draw(); } }, '↻ 돌리기'),
        h('button', { class: 'btn small', type: 'button', onclick: () => { sel.o = flip(sel.p, sel.o); clamp(); draw(); } }, '⇄ 뒤집기'),
        h('button', { class: 'btn gold', type: 'button', disabled: !ok, onclick: () => { const mv = { p: sel.p, o: sel.o, x: sel.x, y: sel.y }; sel = null; onMove(mv); } }, '✔ 놓기')));
    clear(tray).append(...ORI.map((_, p) => pieceBtn(p, used[p] === '1')));
  }
  function update(s, ctx) {
    if (!S || S.sz !== s.sz) build(s.sz);
    if (s.n !== lastN) { sel = null; lastN = s.n; }
    S = s; C = ctx; ctx.colors.forEach((col, i) => boardEl.style.setProperty('--k' + (i + 1), col)); el.style.setProperty('--mine', ctx.colors[ctx.seat]);
    draw();
  }
  return { el, update };
}
