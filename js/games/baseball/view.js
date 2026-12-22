// ⚾ 숫자 야구 화면 — 숫자판으로 수 고르기 · 내 기록(왼쪽)과 친구 기록(오른쪽) · 내 비밀 수(눌러서 가리기)
import { h, clear } from '../../util.js';
import { arr } from '../place.js';
export function mount({ onMove }) {
  const top = h('div', { class: 'bb-top' }), pad = h('div', { class: 'bb-pad' }), logs = h('div', { class: 'bb-logs' }), el = h('div', { class: 'bb' }, top, pad, logs);
  let S = null, C = null, cur = '', hide = false, lastN = -9;
  const ball = (d, cls) => h('span', { class: 'bb-ball ' + (cls || '') }, d);
  function draw() {
    const s = S, c = C, me = c.seat, sec = arr(s.sec), mine = sec[me], set = s.ph === 'set', over = s.win != null;
    const secBox = (title, digits, tag, fn) => h(tag, { class: 'bb-sec', type: tag === 'button' ? 'button' : null, onclick: fn }, h('small', {}, title), h('div', {}, digits));
    clear(top).append(secBox('내 비밀 수 (눌러서 ' + (hide ? '보기' : '가리기') + ')', mine ? [...mine].map(d => ball(hide ? '?' : d, 'mine')) : '아직 안 정했어요', 'button', () => { hide = !hide; draw(); }));
    if (over) top.append(secBox(c.names[1 - me] + '의 비밀 수', [...(sec[1 - me] || '')].map(d => ball(d)), 'div'));
    clear(pad);
    const need = set ? !mine : c.canPlay;
    if (!over && need) pad.append(h('p', {}, set ? '서로 다른 숫자 3개로 내 비밀 수를 정해요' : '친구의 비밀 수를 추리해서 던져요!'),
      h('div', { class: 'bb-cur' }, [0, 1, 2].map(i => ball(cur[i] || '', cur[i] ? 'on' : 'empty'))),
      h('div', { class: 'bb-keys' }, '1234567890'.split('').map(d => h('button', { class: 'bb-key', type: 'button', disabled: cur.includes(d) || cur.length >= 3, onclick: () => { cur += d; draw(); } }, d)),
        h('button', { class: 'bb-key wide', type: 'button', disabled: !cur, onclick: () => { cur = cur.slice(0, -1); draw(); } }, '⌫ 지우기'),
        h('button', { class: 'bb-key wide go', type: 'button', disabled: cur.length !== 3, onclick: () => { const v = cur; cur = ''; onMove(set ? { k: 'set', v } : { k: 'g', v }); } }, set ? '✔ 정하기' : '⚾ 던지기')));
    else if (!over) pad.append(h('p', {}, set ? '친구가 비밀 수를 정하는 중…' : c.names[s.turn] + '이(가) 추리하는 중…'));
    const col = (seat, title) => h('div', { class: 'bb-col' }, h('b', {}, title), ...arr(s.log).filter(x => x[0] === String(seat)).map((x, i) => { const [, v, st, b] = x.split(':'); return h('div', { class: 'bb-row' + (st === '3' ? ' hit' : '') }, h('i', {}, i + 1), h('span', { class: 'bb-v' }, v), h('span', { class: 'bb-r' }, st === '0' && b === '0' ? '아웃' : (st !== '0' ? st + 'S ' : '') + (b !== '0' ? b + 'B' : ''))); }));
    clear(logs).append(col(me, '내가 던진 공'), col(1 - me, c.names[1 - me] + '이(가) 던진 공'));
  }
  function update(s, ctx) { if (s.n !== lastN || s.ph !== (S && S.ph)) { cur = ''; lastN = s.n; } S = s; C = ctx; draw(); }
  return { el, update };
}
