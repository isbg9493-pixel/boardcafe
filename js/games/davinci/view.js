// 🕵️ 다빈치 코드 화면 — 친구들 타일 줄(위) · 추리 기록 · 내 타일 줄(아래). 계산은 rules.js
import { h, clear } from '../../util.js';
import { numOf, colorOf } from './rules.js';
import { arr } from '../place.js';

export function mount({ onMove }) {
  const opps = h('div', { class: 'dv-opps' }), log = h('div', { class: 'dv-log', 'aria-live': 'polite' }), pad = h('div', { class: 'dv-pad' }), me = h('div', { class: 'dv-rack mine' });
  const el = h('div', { class: 'dv' }, opps, log, pad, h('div', { class: 'dv-mywrap' }, h('small', {}, '내 타일 (친구에게는 숫자가 안 보여요)'), me));
  let sel = null, lastN = -1, S = null, C = null;
  const tile = (x, show, cls, onclick) => h(onclick ? 'button' : 'span', { class: 'dv-t c' + colorOf(x.t) + (x.r ? ' open' : '') + (cls || ''), type: onclick ? 'button' : null, onclick }, show ? numOf(x.t) : '?');
  function draw() {
    const s = S, c = C, hands = arr(s.hands), out = arr(s.out);
    clear(opps);
    hands.forEach((hd, seat) => {
      if (seat === c.seat) return;
      const gone = !!out[seat];
      opps.append(h('div', { class: 'dv-opp' + (gone ? ' gone' : '') + (s.turn === seat && s.win == null ? ' on' : '') },
        h('b', { style: { '--sc': c.colors[seat] } }, c.names[seat] + (gone ? ' (탈락)' : '')),
        h('div', { class: 'dv-rack' }, arr(hd).map((x, i) => tile(x, !!x.r, sel && sel.to === seat && sel.i === i ? ' sel' : '',
          c.canPlay && !x.r && !gone ? () => { sel = { to: seat, i }; draw(); } : null)))));
    });
    const g = s.lg;
    log.textContent = g ? c.names[g.by] + ' → ' + c.names[g.to] + '의 ' + (g.i + 1) + '번째 타일은 ' + g.v + '? ' + (g.ok ? '⭕ 정답!' : '❌ 땡! (자기 타일 하나 공개)') : '상대의 숨긴 타일을 눌러 숫자를 추리해요';
    clear(pad);
    if (c.canPlay && sel) pad.append(h('span', { class: 'dv-q' }, c.names[sel.to] + '의 ' + (sel.i + 1) + '번째 타일은?'),
      h('div', { class: 'dv-nums' }, Array.from({ length: 12 }, (_, v) => h('button', { class: 'dv-n', type: 'button', onclick: () => { const mv = { k: 'g', to: sel.to, i: sel.i, v }; sel = null; onMove(mv); } }, v))));
    else if (c.canPlay && s.ph === 'm') pad.append(h('span', { class: 'dv-q' }, '맞혔어요! 다른 타일을 또 추리하거나'), h('button', { class: 'btn gold', type: 'button', onclick: () => onMove({ k: 'stop' }) }, '✋ 여기서 멈추기'));
    clear(me).append(...arr(hands[c.seat]).map(x => h('span', { class: 'dv-slot' }, tile(x, true, x.d ? ' new' : ''), h('small', {}, x.r ? '들킴' : x.d ? '새 타일' : ''))));
  }
  function update(s, ctx) { if (s.n !== lastN) { sel = null; lastN = s.n; } if (!ctx.canPlay) sel = null; S = s; C = ctx; draw(); }
  return { el, update };
}
