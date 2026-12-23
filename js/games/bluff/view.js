// 🪳 바퀴벌레 포커 화면 — 모두의 펼친 카드(위) · 지금 오가는 카드(가운데) · 내 손패(아래)
import { h, clear } from '../../util.js';
import { KINDS, loseAt, targets, passTo } from './rules.js';
import { arr } from '../place.js';
const card = (k, cls, fn, cnt) => h(fn ? 'button' : 'span', { class: 'bl-card ' + (cls || ''), type: fn ? 'button' : null, onclick: fn }, k == null ? h('i', {}, '?') : [h('i', {}, KINDS[k][0]), h('small', {}, KINDS[k][1]), cnt ? h('em', {}, '×' + cnt) : null]);
export function mount({ onMove }) {
  const piles = h('div', { class: 'bl-piles' }), mid = h('div', { class: 'bl-mid' }), hand = h('div', { class: 'bl-hand' }), el = h('div', { class: 'bl' }, piles, mid, h('small', { class: 'bl-lab' }, '내 손패(같은 벌레끼리 모아 놨어요)'), hand);
  let S = null, C = null, sel = { i: -1, to: -1, claim: -1, peek: false }, lastN = -1;
  const chip = (i, on, fn) => h('button', { class: 'qs-chip' + (on ? ' on' : ''), type: 'button', style: { '--sc': C.colors[i % C.colors.length] }, onclick: fn }, C.names[i]);
  const say = k => '"이건 ' + KINDS[k][0] + ' ' + KINDS[k][1] + '야!"';
  const pick = (list, label) => [h('p', {}, label), h('div', { class: 'qs-chips' }, list.map(i => chip(i, sel.to === i, () => { sel.to = i; draw(); }))),
    h('p', {}, '뭐라고 말할까요? (참이어도, 뻥이어도 돼요)'), h('div', { class: 'bl-kinds' }, KINDS.map((k, i) => h('button', { class: 'bl-kind' + (sel.claim === i ? ' on' : ''), type: 'button', onclick: () => { sel.claim = i; draw(); } }, k[0], h('small', {}, k[1]))))];
  function draw() {
    const s = S, c = C, me = c.seat, n = c.names.length, my = arr(arr(s.hands)[me]), p = s.p, over = s.win != null;
    clear(piles).append(...c.names.map((nm, i) => h('div', { class: 'bl-pile' + (i === me ? ' me' : '') + (s.loser === i ? ' lost' : ''), style: { '--sc': c.colors[i % c.colors.length] } }, h('b', {}, nm + (i === me ? ' (나)' : '')),
      h('div', {}, [...(arr(s.up)[i] || '')].map((v, k) => (+v ? h('span', { class: 'bl-up' + (+v >= loseAt(s) - 1 ? ' warn' : '') }, KINDS[k][0], h('em', {}, '×' + v)) : null)).filter(Boolean), [...(arr(s.up)[i] || '')].every(v => v === '0') ? h('small', {}, '아직 없음') : null))));
    clear(mid); const add = (...k) => mid.append(...k.flat().filter(x => x != null && x !== false));
    const g = s.lg; if (g) add(h('div', { class: 'bl-res' }, card(g.c, 'open'), h('span', {}, c.names[g.by] + ': ' + (g.said ? '"진짜야!"' : '"뻥이야!"') + ' → 진짜는 ' + KINDS[g.c][1] + (g.c === g.claim ? ' (참말)' : ' (뻥)') + ' · ' + c.names[g.taker] + '이(가) 가져가요')));
    if (over) add(h('h3', {}, '😵 ' + c.names[s.loser] + (s.why === 'four' ? '에게 같은 벌레 ' + loseAt(s) + '장이 모였어요!' : '의 손패가 다 떨어졌어요!')));
    else if (s.ph === 'start') {
      if (!c.canPlay) add(h('h3', {}, c.names[s.turn] + '이(가) 건넬 카드를 고르는 중…'));
      else if (sel.i < 0) add(h('h3', {}, '① 아래 손패에서 건넬 카드를 골라요'));
      else add(h('div', { class: 'bl-row' }, card(my[sel.i], 'open'), h('div', { class: 'bl-form' }, pick(targets(s, me), '② 누구에게 줄까요?'),
        h('button', { class: 'btn gold', type: 'button', disabled: sel.to < 0 || sel.claim < 0, onclick: () => { const mv = { k: 'give', i: sel.i, to: sel.to, claim: sel.claim }; onMove(mv); } }, '🫴 엎어서 건네기'))));
    } else if (p) {
      const can = passTo(s, me);
      if (!c.canPlay) add(h('div', { class: 'bl-row' }, card(null, 'back'), h('h3', {}, c.names[p.from] + ' → ' + c.names[p.to] + ' : ' + say(p.claim)), h('p', {}, c.names[p.to] + '이(가) 고민 중…')));
      else if (!sel.peek) add(h('div', { class: 'bl-row' }, card(null, 'back'), h('div', { class: 'bl-form' }, h('h3', {}, c.names[p.from] + ': ' + say(p.claim)),
        h('div', { class: 'row c' }, h('button', { class: 'btn big qs-yes', type: 'button', onclick: () => onMove({ k: 'call', t: 1 }) }, '진짜야!'), h('button', { class: 'btn big qs-no', type: 'button', onclick: () => onMove({ k: 'call', t: 0 }) }, '뻥이야!')),
        can.length ? h('button', { class: 'btn', type: 'button', onclick: () => { sel.peek = true; draw(); } }, '👀 몰래 보고 다른 친구에게 넘기기') : h('p', {}, '모두가 본 카드라 넘길 수 없어요'))));
      else add(h('div', { class: 'bl-row' }, card(p.c, 'open'), h('div', { class: 'bl-form' }, pick(can, '진짜는 ' + KINDS[p.c][1] + '! 누구에게 넘길까요?'),
        h('button', { class: 'btn gold', type: 'button', disabled: sel.to < 0 || sel.claim < 0, onclick: () => onMove({ k: 'pass', to: sel.to, claim: sel.claim }) }, '🫴 넘기기'))));
    }
    const canPick = c.canPlay && s.ph === 'start' && !over;
    // 손패는 같은 벌레끼리 한 묶음으로(원작대로 다 나눠 주면 둘이 할 때 27장이라) — 묶음을 누르면 그 벌레 한 장을 고른다
    clear(hand).append(...KINDS.map((_, k) => { const cnt = my.filter(x => x === k).length, i = my.indexOf(k); return cnt ? card(k, 'open' + (sel.i >= 0 && my[sel.i] === k ? ' sel' : ''), canPick ? () => { sel = { i, to: -1, claim: -1, peek: false }; draw(); } : null, cnt) : null; }).filter(Boolean));
    if (!my.length) hand.append(h('small', {}, '손패가 없어요'));
  }
  function update(s, ctx) { if (s.n !== lastN) { sel = { i: -1, to: -1, claim: -1, peek: false }; lastN = s.n; } S = s; C = ctx; draw(); }
  return { el, update };
}
