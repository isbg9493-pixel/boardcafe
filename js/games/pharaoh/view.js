// 🔺 파라오 코드 화면 — 왼쪽 피라미드(보물 타일), 오른쪽 주사위 세 개와 식 만들기. 식의 값과 같은 타일이 빛나면 눌러서 가져간다. 계산은 rules.js
import { h, clear, sfx } from '../../util.js';
import { evalE, textE, pointOf, SIDES, endsAt } from './rules.js';
import { arr } from '../place.js';
const ROWS = [[9], [7, 8], [4, 5, 6], [0, 1, 2, 3]], OPS = [['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷']];
export function mount({ onMove }) {
  const pyr = h('div', { class: 'ph-pyr' }), dice = h('div', { class: 'ph-dice' }), ops = h('div', { class: 'ph-ops' }), expr = h('div', { class: 'ph-expr' }), log = h('div', { class: 'ph-log' }), said = h('p', { class: 'ph-said' });
  const el = h('div', { class: 'ph' }, pyr, h('div', { class: 'ph-side' }, said, dice, ops, expr, log));
  let E = { d: [], o: [], g: 0 }, rd = -1, lastN = -1, takes = [];
  const full = () => E.d.length >= 2 && E.o.length === E.d.length - 1;
  function update(s, ctx) {
    const D = arr(s.d), T = arr(s.t), me = ctx.seat, got = me >= 0 && arr(s.got)[me], can = me >= 0 && !got && s.win == null, L = s.last;
    if ((s.rd || 0) !== rd) { rd = s.rd || 0; E = { d: [], o: [], g: 0 }; takes = []; if (lastN >= 0) sfx.go(); }
    if (s.n !== lastN) { if (lastN >= 0 && L && L.k === 'take') { takes.push(L); (L.seat === me ? sfx.ok : sfx.tick)(); } lastN = s.n; }
    const val = full() ? evalE(D, E) : null, wantOp = E.d.length > E.o.length, re = () => update(s, ctx);
    clear(pyr).append(...ROWS.map(row => h('div', { class: 'ph-row' }, row.map(i => { const v = T[i] || 0, hit = can && val != null && v === val;
      return h('button', { class: 'ph-tile p' + pointOf(i) + (v <= 0 ? ' gone' : '') + (hit ? ' hit' : ''), type: 'button', disabled: !hit, onclick: () => onMove({ k: 'take', i, e: E }) }, v > 0 ? h('b', {}, String(v)) : h('b', {}, '·'), h('small', {}, '🪲'.repeat(Math.min(3, pointOf(i))) + (pointOf(i) > 3 ? '×' + pointOf(i) : ''))); }))));
    clear(dice).append(...D.map((v, i) => h('button', { class: 'ph-die' + (E.d.includes(i) ? ' used' : ''), type: 'button', disabled: !can || wantOp || E.d.includes(i), onclick: () => { E.d.push(i); re(); } }, h('b', {}, String(v)), h('small', {}, SIDES[i] + '면'))));
    clear(ops).append(...OPS.map(([o, t]) => h('button', { class: 'ph-op', type: 'button', disabled: !can || !wantOp || E.d.length >= 3, onclick: () => { E.o.push(o); re(); } }, t)),
      h('button', { class: 'ph-op par' + (E.g ? ' on' : ''), type: 'button', disabled: !can, 'aria-label': '괄호 자리 바꾸기', onclick: () => { E.g = (E.g + 1) % 3; re(); } }, E.g === 1 ? '(앞 둘)' : E.g === 2 ? '(뒤 둘)' : '( )'),   // 처음부터 누를 수 있다: 없음 → 앞 두 수 → 뒤 두 수
      h('button', { class: 'ph-op del', type: 'button', disabled: !can || !E.d.length, onclick: () => { E = { d: [], o: [], g: 0 }; re(); } }, '지우기'));
    ops.lastChild.disabled = !can || (!E.d.length && !E.g);
    // 만드는 중인 식: 괄호 자리(E.g)를 미리 보여 준다. 아직 안 고른 수는 □
    const partial = () => { const S = { '+': '+', '-': '−', '*': '×', '/': '÷' }, n = Math.max(E.d.length + (wantOp ? 0 : 1), E.g ? 3 : 2), x = i => (E.d[i] != null ? D[E.d[i]] : '□'), o = i => (E.o[i] ? S[E.o[i]] : '○');
      if (!E.d.length && !E.g) return '주사위를 눌러 식을 만들어요'; const three = n >= 3 || E.g;
      return !three ? `${x(0)} ${o(0)} ${x(1)}` : E.g === 1 ? `(${x(0)} ${o(0)} ${x(1)}) ${o(1)} ${x(2)}` : E.g === 2 ? `${x(0)} ${o(0)} (${x(1)} ${o(1)} ${x(2)})` : `${x(0)} ${o(0)} ${x(1)} ${o(1)} ${x(2)}`; };
    clear(expr).append(h('b', {}, full() && !(E.g && E.d.length < 3) ? textE(D, E) : partial()), h('span', { class: full() && val == null ? 'bad' : '' }, !full() ? '' : val == null ? '= 자연수가 아니에요' : '= ' + val + (E.g && E.d.length < 3 ? ' (수 두 개만 쓰면 괄호는 빼요)' : '')));
    const left = ctx.now != null && ctx.sec ? Math.max(0, Math.ceil((endsAt(s, ctx.sec) - ctx.now) / 1000)) : null;
    said.className = 'ph-said' + (s.ft != null ? ' rush' : '');
    said.textContent = s.win != null ? '' : got ? '✅ 이번 판은 가져갔어요. 친구들을 기다려요.' : s.ft != null ? '⏳ 누가 가져갔어요! 서둘러요' + (left != null ? ' (' + left + '초)' : '') : me < 0 ? '주사위 수로 타일의 수를 만들어요.' : val != null && T.includes(val) ? '빛나는 타일을 눌러서 가져가요!' : '주사위 2~3개와 + − × ÷ 로 타일의 수를 만들어요. 위쪽 타일일수록 점수가 커요.';
    clear(log).append(...takes.map(t => h('p', {}, h('b', {}, ctx.names[t.seat]), ' ' + t.tx + ' = ' + t.v + ' ', h('em', {}, '+' + t.p))));
  }
  return { el, update };
}
