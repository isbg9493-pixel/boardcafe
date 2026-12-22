// 🔢 루미 타일 화면 — 판 위 묶음들(위) · 안내 한 줄 · 단추 · 내 타일(아래). 계산은 rules.js
// 내 차례에는 "작업 판"(W)을 이 기기에서만 고친다: 타일을 눌러 고르고 → 「새 묶음」이나 묶음의 「＋」를 눌러 옮긴다 → 다 맞으면 「내려놓기」로 한 번에 보낸다
import { h, clear } from '../../util.js';
import { check, judge, isJ, numOf, colorOf, OPEN } from './rules.js';
import { arr } from '../place.js';

export function mount({ onMove }) {
  const table = h('div', { class: 'rm-table' }), note = h('p', { class: 'rm-note', 'aria-live': 'polite' }), bar = h('div', { class: 'rm-bar' }), rackEl = h('div', { class: 'rm-rack' });
  const el = h('div', { class: 'rm' }, table, note, bar, h('div', { class: 'rm-mine' }, h('small', {}, '내 타일'), rackEl));
  let S = null, C = null, W = null, key = '', byColor = false; const sel = new Set();
  const tile = (t, cls, onclick) => h(onclick ? 'button' : 'span', { class: 'rm-t ' + (isJ(t) ? 'j' : 'c' + colorOf(t)) + (sel.has(t) ? ' sel' : '') + (cls || ''), type: onclick ? 'button' : null, onclick }, isJ(t) ? '★' : numOf(t));
  const toggle = t => { sel.has(t) ? sel.delete(t) : sel.add(t); draw(); };
  function moveSel(to) {   // to: 묶음 번호 · 'new' · 'rack'
    const mine0 = arr(arr(S.racks)[C.seat]), pick = [...sel].filter(t => to !== 'rack' || mine0.includes(t));   // 판에 원래 있던 타일은 내 손으로 못 가져온다
    const target = typeof to === 'number' ? W.tb[to] : null;
    W.tb.forEach(x => { for (const t of pick) { const i = x.indexOf(t); if (i >= 0 && x !== target) x.splice(i, 1); } });
    W.rack = W.rack.filter(t => !pick.includes(t));
    if (to === 'rack') W.rack.push(...pick); else if (to === 'new') W.tb.push(pick); else for (const t of pick) if (!target.includes(t)) target.push(t);
    W.tb = W.tb.filter(x => x.length); sel.clear(); draw();
  }
  function reset() { W = { tb: arr(S.table).map(x => [...arr(x)]).filter(x => x.length), rack: [...arr(arr(S.racks)[C.seat])] }; sel.clear(); }
  function draw() {
    const s = S, c = C, can = c.canPlay, me = c.seat, mine0 = arr(arr(s.racks)[me]), opened = !!arr(s.open)[me], old = arr(s.table).flatMap(arr);
    const tb = can ? W.tb : arr(s.table).map(arr), rack = can ? W.rack : mine0, j = can ? judge(s, me, W.tb) : null, placed = can ? mine0.filter(t => !W.rack.includes(t)) : [];
    clear(table);
    if (!tb.length && !can) table.append(h('p', { class: 'rm-empty' }, '아직 판이 비어 있어요. 먼저 묶음을 만들어 내려놓는 사람이 임자!'));
    tb.forEach((x, i) => { const ck = check(x), touch = can && (opened || x.every(t => mine0.includes(t)));
      table.append(h('div', { class: 'rm-set' + (can ? (ck.ok ? ' ok' : ' bad') : '') },
        ck.order.map(t => tile(t, mine0.includes(t) ? ' new' : '', can && (opened || mine0.includes(t)) ? () => toggle(t) : null)),
        touch && sel.size && ![...sel].every(t => x.includes(t)) ? h('button', { class: 'rm-drop', type: 'button', title: '고른 타일을 이 묶음에', onclick: () => moveSel(i) }, '＋') : null));
    });
    if (can) table.append(h('button', { class: 'rm-new', type: 'button', disabled: !sel.size, onclick: () => moveSel('new') }, sel.size ? '＋ 고른 ' + sel.size + '장으로 새 묶음' : '＋ 새 묶음 (타일을 먼저 골라요)'));
    const lg = s.lg, who = lg ? (lg.by === me ? '내가' : c.names[lg.by] + ' ·') : '';
    note.className = 'rm-note' + (can && placed.length && !j.ok ? ' bad' : can && j.ok ? ' ok' : '');
    note.textContent = s.win != null ? (s.why === 'out' ? '🎉 타일을 다 털었어요!' : '더미가 떨어지고 모두 넘겨서 끝! 남은 타일이 적은 사람이 이겨요')
      : can ? (placed.length ? (j.ok ? '✔ 모든 묶음이 맞아요. 「내려놓기」를 눌러요' : j.err) : !opened ? '첫 등록: 내 타일만으로 합 ' + OPEN + ' 이상의 묶음을 만들어요. 타일을 눌러 고른 뒤 「새 묶음」!' : '타일을 골라 새 묶음을 만들거나 판 위 묶음의 ＋에 붙여요. 낼 게 없으면 한 장 뽑아요')
        : lg ? who + (lg.k === 'play' ? ' ' + lg.c + '장 내려놓음' : arr(s.pool).length || lg.k !== 'draw' ? ' 한 장 뽑음' : ' 넘김') : '';
    clear(bar);
    if (can) bar.append(...[
      h('button', { class: 'btn gold', type: 'button', disabled: !j.ok, onclick: () => { const tbNow = W.tb.map(x => [...x]); onMove({ k: 'play', tb: tbNow }); } }, '✔ 내려놓기' + (placed.length ? ' (' + placed.length + '장)' : '')),
      h('button', { class: 'btn', type: 'button', disabled: !placed.length && !sel.size && JSON.stringify(W.tb) === JSON.stringify(arr(s.table).map(arr)), onclick: () => { reset(); draw(); } }, '↺ 되돌리기'),
      sel.size && [...sel].some(t => mine0.includes(t) && !W.rack.includes(t)) ? h('button', { class: 'btn', type: 'button', onclick: () => moveSel('rack') }, '↩ 내 타일로') : null,
      h('button', { class: 'btn', type: 'button', onclick: () => onMove({ k: 'draw' }) }, arr(s.pool).length ? '🂠 한 장 뽑기' : '⏭ 넘기기')].filter(Boolean));
    bar.append(h('button', { class: 'btn small rm-sort', type: 'button', onclick: () => { byColor = !byColor; draw(); } }, byColor ? '색깔 순' : '숫자 순'));
    const ord = [...rack].sort((a, b) => (isJ(a) - isJ(b)) || (byColor ? colorOf(a) - colorOf(b) || numOf(a) - numOf(b) : numOf(a) - numOf(b) || colorOf(a) - colorOf(b)));
    clear(rackEl).append(...ord.map(t => tile(t, '', can ? () => toggle(t) : null)));
  }
  function update(s, ctx) {
    S = s; C = ctx; const k = s.n + ':' + s.turn + ':' + ctx.seat + ':' + (ctx.canPlay ? 1 : 0);
    if (k !== key || !W) { key = k; reset(); }   // 차례가 바뀌면 작업 판을 판 그대로 다시 받는다(내 차례 도중 다시 그려져도 하던 건 남는다)
    draw();
  }
  return { el, update };
}
