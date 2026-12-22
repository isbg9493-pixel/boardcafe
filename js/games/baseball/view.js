// ⚾ 숫자 야구 화면 — 숫자판으로 수 고르기 · 추리 메모장(스도쿠처럼 자리별로 ✕·○ 적기, 이 기기에만) · 내 기록(왼쪽)과 친구 기록(오른쪽, 스트라이크·볼·아웃) · 내 비밀 수(눌러서 가리기)
import { h, clear } from '../../util.js';
import { arr } from '../place.js';
export function mount({ onMove }) {
  const top = h('div', { class: 'bb-top' }), pad = h('div', { class: 'bb-pad' }), memoEl = h('div', { class: 'bb-memo' }), logs = h('div', { class: 'bb-logs' }), el = h('div', { class: 'bb' }, top, h('div', { class: 'bb-mid' }, pad, memoEl), logs);
  let S = null, C = null, cur = '', hide = false, lastN = -9;
  // 추리 메모장: memo[자리 0~2][숫자 0~9] = '' | 'x'(아님) | 'o'(맞음). 서버에 안 보내고 이 기기에만 둔다(새로 고침해도 남게 sessionStorage)
  let memo = null, mkey = '';
  const blank = () => [0, 1, 2].map(() => Array(10).fill(''));
  const save = () => { try { sessionStorage.setItem(mkey, JSON.stringify(memo)); } catch (e) { } };
  function loadMemo(k) { mkey = k; memo = blank(); try { const v = JSON.parse(sessionStorage.getItem(k) || 'null'); if (Array.isArray(v) && v.length === 3) memo = v.map(r => Array.from({ length: 10 }, (_, d) => (r && (r[d] === 'x' || r[d] === 'o') ? r[d] : ''))); } catch (e) { } }
  const cyc = { '': 'x', x: 'o', o: '' }, DG = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  function drawMemo() {
    const out = d => memo.every(r => r[d] === 'x');
    clear(memoEl).append(h('div', { class: 'bb-memo-h' }, h('b', {}, '📝 추리 메모장'), h('button', { class: 'bb-memo-x', type: 'button', onclick: () => { memo = blank(); save(); drawMemo(); } }, '모두 지우기')),
      h('div', { class: 'bb-grid' },
        h('span', {}), ...DG.map(d => h('button', { class: 'bb-gh' + (out(d) ? ' out' : ''), type: 'button', title: d + ': 누르면 세 자리 모두 ✕', onclick: () => { const all = out(d); memo.forEach(r => { r[d] = all ? '' : 'x'; }); save(); drawMemo(); } }, d)),
        ...[0, 1, 2].flatMap(p => [h('small', {}, ['첫째', '둘째', '셋째'][p]), ...DG.map(d => h('button', { class: 'bb-gc ' + (memo[p][d] || 'e'), type: 'button', 'aria-label': ['첫째', '둘째', '셋째'][p] + ' 자리 ' + d, onclick: () => { memo[p][d] = cyc[memo[p][d]]; save(); drawMemo(); } }, memo[p][d] === 'x' ? '✕' : memo[p][d] === 'o' ? '○' : ''))])),
      h('small', { class: 'bb-memo-t' }, '칸을 누르면 ✕(아님) → ○(맞음) → 지움 · 위 숫자를 누르면 그 숫자는 아예 없음(세 자리 ✕) · 나만 보여요'));
  }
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
    const col = (seat, title) => h('div', { class: 'bb-col' }, h('b', {}, title), ...arr(s.log).filter(x => x[0] === String(seat)).map((x, i) => { const [, v, st, b] = x.split(':'); const o = 3 - st - b;   // 아웃 = 스트라이크도 볼도 아닌 숫자 개수
      return h('div', { class: 'bb-row' + (st === '3' ? ' hit' : o === 3 ? ' out' : '') }, h('i', {}, i + 1), h('span', { class: 'bb-v' }, v), h('span', { class: 'bb-r' }, [['s', +st, 'S'], ['b', +b, 'B'], ['o', o, 'O']].map(([k, n, t]) => h('em', { class: 'bb-' + k + (n ? '' : ' z'), title: { s: '스트라이크', b: '볼', o: '아웃' }[k] }, n + t)), o === 3 ? h('strong', {}, '아웃!') : null)); }));
    clear(logs).append(col(me, '내가 던진 공'), col(1 - me, c.names[1 - me] + '이(가) 던진 공'));
    const k = 'bc_bb:' + (mine || '') + ':' + c.names.join(',');   // 판마다(내 비밀 수가 바뀌면) 새 메모장
    if (set || !mine) { memoEl.hidden = true; } else { memoEl.hidden = false; if (k !== mkey) loadMemo(k); drawMemo(); }
  }
  function update(s, ctx) { if (s.n !== lastN || s.ph !== (S && S.ph)) { cur = ''; lastN = s.n; } S = s; C = ctx; draw(); }
  return { el, update };
}
