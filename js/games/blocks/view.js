// 🟦 블로커스 화면 — 판 + 내 조각 상자. 조각을 고르면 → 판 위에서 조각 그림자가 마우스(또는 끄는 손가락)를 따라다닌다 → 누르면 그 자리에 고정 → 돌리기·뒤집기 → 한 번 더 누르거나 「놓기」
import { h, clear } from '../../util.js';
import { ORI, SIZE, cellsAt, valid, rot, flip, startOf } from './rules.js';
import { arr } from '../place.js';

export function mount({ onMove }) {
  const boardEl = h('div', { class: 'bk-board' }), tray = h('div', { class: 'bk-tray' }), ctl = h('div', { class: 'bk-ctl' });
  const el = h('div', { class: 'bk' }, boardEl, h('div', { class: 'bk-side' }, ctl, tray));
  let S = null, C = null, sel = null, cells = [], lastN = -1;
  function build(sz) {
    clear(boardEl); boardEl.style.setProperty('--n', sz);
    cells = Array.from({ length: sz * sz }, () => { const c = h('i'); boardEl.append(c); return c; });
  }
  // 포인터가 가리키는 칸 번호(판 밖이면 -1)
  function cellAt(e) {
    const r = boardEl.getBoundingClientRect(), bl = boardEl.clientLeft, bt = boardEl.clientTop, sz = S.sz;
    const x = Math.floor((e.clientX - r.left - bl) / ((r.width - bl * 2) / sz)), y = Math.floor((e.clientY - r.top - bt) / ((r.height - bt * 2) / sz));
    return x < 0 || y < 0 || x >= sz || y >= sz ? -1 : y * sz + x;
  }
  const inGhost = i => !!(sel && sel.placed && cellsAt(sel.p, sel.o, sel.x, sel.y).some(([x, y]) => y * S.sz + x === i));
  let drag = false, again = false, lastCell = -1;   // drag: 누른 채 끄는 중 · again: 고정된 그림자를 다시 누름(떼면 놓기)
  boardEl.addEventListener('pointerdown', e => {
    if (!C || !C.canPlay || !sel) return;
    const i = cellAt(e); if (i < 0) return;
    e.preventDefault(); try { boardEl.setPointerCapture(e.pointerId); } catch (x) { }
    drag = true; lastCell = i;
    again = !!sel.pin && inGhost(i) && valid(S, C.seat, cellsAt(sel.p, sel.o, sel.x, sel.y));
    if (!again) { sel.pin = true; tap(i); }
  });
  boardEl.addEventListener('pointermove', e => {
    if (!C || !C.canPlay || !sel) return;
    const i = cellAt(e); if (i < 0 || i === lastCell) return;
    if (drag) { again = false; lastCell = i; sel.pin = true; tap(i); }          // 끌면 따라온다(손가락·마우스)
    else if (e.pointerType === 'mouse' && !sel.pin) { lastCell = i; tap(i); }     // 마우스는 누르지 않아도 따라온다(고정하기 전까지)
  });
  const up = () => { if (drag && again && sel && C.canPlay) place(); drag = false; again = false; };
  boardEl.addEventListener('pointerup', up); boardEl.addEventListener('pointercancel', () => { drag = false; again = false; });
  boardEl.addEventListener('pointerleave', e => { if (sel && !sel.pin && !drag && e.pointerType === 'mouse') { sel.placed = false; lastCell = -1; draw(); } });
  function place() { const g = cellsAt(sel.p, sel.o, sel.x, sel.y); if (!valid(S, C.seat, g)) return; const mv = { p: sel.p, o: sel.o, x: sel.x, y: sel.y }; sel = null; onMove(mv); }
  const dims = (p, o) => ({ w: Math.max(...ORI[p][o].map(c => c[0])) + 1, hh: Math.max(...ORI[p][o].map(c => c[1])) + 1 });
  function clamp() { const d = dims(sel.p, sel.o), sz = S.sz; sel.x = Math.max(0, Math.min(sz - d.w, sel.x)); sel.y = Math.max(0, Math.min(sz - d.hh, sel.y)); }
  function tap(i) {   // 누른 칸이 조각 가운데쯤 오게
    if (!C.canPlay || !sel) return;
    const d = dims(sel.p, sel.o), sz = S.sz; sel.x = (i % sz) - Math.floor((d.w - 1) / 2); sel.y = Math.floor(i / sz) - Math.floor((d.hh - 1) / 2); sel.placed = true; clamp(); draw();
  }
  function pieceBtn(p, used) {
    const o = sel && sel.p === p ? sel.o : 0, d = dims(p, o), on = new Set(ORI[p][o].map(c => c[1] * d.w + c[0]));
    return h('button', { class: 'bk-p' + (sel && sel.p === p ? ' sel' : ''), type: 'button', disabled: used || !C.canPlay, 'aria-label': SIZE[p] + '칸 조각',
      onclick: () => { sel = sel && sel.p === p ? null : { p, o: 0, x: 0, y: 0, placed: false, pin: false }; lastCell = -1; draw(); } },
      h('span', { class: 'bk-shape', style: { '--w': d.w } }, Array.from({ length: d.w * d.hh }, (_, k) => h('i', { class: on.has(k) ? 'on' : '' }))));
  }
  function draw() {
    const s = S, c = C, sz = s.sz, me = c.seat, used = arr(s.used)[me] || '';
    const ghost = sel && sel.placed ? cellsAt(sel.p, sel.o, sel.x, sel.y) : null, ok = ghost ? valid(s, me, ghost) : false;
    const gset = new Set((ghost || []).map(([x, y]) => y * sz + x)), lp = new Set(arr(s.lp)), st = me >= 0 ? startOf(sz, me) : null, stI = st ? st[1] * sz + st[0] : -1;   // 구경하는 자리(-1 · 단체전 TV)는 시작 칸 표시가 없다
    boardEl.classList.toggle('aim', !!(c.canPlay && sel)); boardEl.classList.toggle('float', !!(sel && sel.placed && !sel.pin));
    for (let i = 0; i < sz * sz; i++) cells[i].className = 'k' + s.b[i] + (lp.has(i) ? ' lp' : '') + (gset.has(i) ? (ok ? ' g ok' : ' g bad') : '') + (i === stI && s.b[i] === '0' ? ' st' : '');
    clear(ctl);
    if (!c.canPlay) ctl.append(h('p', {}, s.win != null ? '판이 끝났어요' : '친구 차례예요. 다음에 놓을 조각을 미리 생각해요'));
    else if (!sel) ctl.append(h('p', {}, '① 아래에서 조각을 골라요' + (s.b.includes(String(me + 1)) ? '' : ' (첫 조각은 ★ 칸을 덮어야 해요)')));
    else ctl.append(h('p', {}, !sel.placed ? '② 판 위로 가져가요. 조각 그림자가 따라와요 (손가락은 누른 채 끌어요)' : !sel.pin ? (ok ? '② 내 색으로 보이면 놓을 수 있어요. 눌러서 자리를 정해요' : '② 회색으로 보이는 자리는 안 돼요. 내 색이 되는 곳을 찾아요') : ok ? '③ 좋아요! 조각을 한 번 더 누르거나 「놓기」를 눌러요' : '여기는 안 돼요. 끌어서 옮겨요 (내 조각과 꼭짓점만 닿게)'),
      h('div', { class: 'row c' }, h('button', { class: 'btn small', type: 'button', onclick: () => { sel.o = rot(sel.p, sel.o); clamp(); draw(); } }, '↻ 돌리기'),
        h('button', { class: 'btn small', type: 'button', onclick: () => { sel.o = flip(sel.p, sel.o); clamp(); draw(); } }, '⇄ 뒤집기'),
        h('button', { class: 'btn gold', type: 'button', disabled: !ok || !sel.placed, onclick: place }, '✔ 놓기')));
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
