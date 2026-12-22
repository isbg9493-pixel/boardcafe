// node test/logic.test.mjs — 규칙·큐·테이블·순위·짝짓기 (가짜 저장소 위에서 여러 사람 흉내)
import assert from 'node:assert/strict';
import * as R from '../js/games/four/rules.js';
import { P, seekMatch, openTable, play, endTable, saveResult, rank, board, teamBoard, pairUp, seatsOf } from '../js/core.js';

// --- 가짜 저장소(한 프로세스 안, 여러 uid)
const root = {};
const parts = p => p.split('/').filter(Boolean);
const getAt = p => parts(p).reduce((c, k) => (c == null ? undefined : c[k]), root);
const clone = v => (v == null ? null : JSON.parse(JSON.stringify(v)));
function setAt(p, v) { const ks = parts(p); let c = root; for (const k of ks.slice(0, -1)) c = c[k] || (c[k] = {}); if (v == null) delete c[ks.at(-1)]; else c[ks.at(-1)] = clone(v); }
const api = uid => ({ uid, now: () => Date.now(), get: async p => clone(getAt(p)), set: async (p, v) => setAt(p, v), remove: async p => setAt(p, null),
  update: async (p, o) => { for (const [k, v] of Object.entries(o)) setAt(p + '/' + k, v); },
  tx: async (p, fn) => { const nv = fn(clone(getAt(p))); if (nv === undefined) return { committed: false }; setAt(p, nv); return { committed: true }; } });

// 1. 규칙
let s = R.init();
assert.equal(R.move(s, 1, 0), null, '차례 아닌 사람은 못 둔다');
for (const [seat, col] of [[0, 0], [1, 1], [0, 0], [1, 1], [0, 0], [1, 1]]) s = R.move(s, seat, col);
assert.equal(s.win, undefined);
s = R.move(s, 0, 0); assert.equal(s.win, 0); assert.equal(s.line.length, 4); assert.equal(s.why, 'four');   // 세로 4
assert.equal(R.move(s, 1, 2), null, '끝난 판에는 못 둔다');
// 가로·대각선
const put = (cells) => { const b = Array(42).fill('0'); for (const [r, c, v] of cells) b[r * 7 + c] = v; return b.join(''); };
assert.ok(R.findLine(put([[5, 1, '1'], [5, 2, '1'], [5, 3, '1'], [5, 4, '1']]), 5 * 7 + 3));
assert.ok(R.findLine(put([[5, 0, '2'], [4, 1, '2'], [3, 2, '2'], [2, 3, '2']]), 3 * 7 + 2));
assert.ok(R.findLine(put([[2, 0, '2'], [3, 1, '2'], [4, 2, '2'], [5, 3, '2']]), 5 * 7 + 3));
assert.equal(R.findLine(put([[5, 5, '1'], [5, 6, '1'], [4, 0, '1'], [4, 1, '1']]), 5 * 7 + 6), null, '줄 끝에서 다음 줄로 이어지지 않는다');
// 꽉 찬 줄
s = R.init(); for (let i = 0; i < 6; i++) s = R.move(s, i % 2, 3);
assert.equal(R.move(s, 0, 3), null); assert.deepEqual(R.validCols(s.b), [0, 1, 2, 4, 5, 6]);
// 비김: 이긴 줄 없이 42칸(3줄씩 엇갈리게)
{ const pat = ['1122112', '2211221', '1122112', '2211221', '1122112', '2211221'].join('');   // 미리 만든 판에 줄이 없는지
  for (let i = 0; i < 42; i++) assert.equal(R.findLine(pat, i) && R.findLine(pat, i).length >= 4 ? 'x' : null, null); }

// 2. 큐: 다섯 명이 차례로 → 2판 + 1명 대기
const C = '1234', U = ['a', 'b', 'c', 'd', 'e'].map(api), made = [];
for (const u of U) { const m = await seekMatch(u, C, 'four', '', false); if (m) { made.push(m); await openTable(u, C, 'four', [m.opp, u.uid], [m.opp, u.uid], { tid: m.tid }); } }
assert.equal(made.length, 2);
let q = getAt(P(C, 'q/four'));
assert.deepEqual(Object.keys(q.w), ['e']); assert.equal(Object.keys(q.m).length, 4);
assert.equal(q.m.a, q.m.b); assert.equal(q.m.c, q.m.d); assert.notEqual(q.m.a, q.m.c);
assert.equal(await seekMatch(U[4], C, 'four', '', false), null, '이미 줄 선 사람은 그대로');
// 이미 잡힌 사람은 또 못 잡힌다
assert.equal(await seekMatch(U[0], C, 'four', '', false), null);
// 3. 한 판 두기 → 결과 → 순위
const tid = q.m.a, t0 = getAt(P(C, 'tables/' + tid)), [p0, p1] = seatsOf(t0), A0 = api(p0), A1 = api(p1);
assert.equal((await play(A1, C, tid, 'four', 1, 0)).committed, false, '뒷사람이 먼저 못 둔다');
for (const [a, seat, col] of [[A0, 0, 0], [A1, 1, 1], [A0, 0, 0], [A1, 1, 1], [A0, 0, 0], [A1, 1, 1], [A0, 0, 0]]) assert.ok((await play(a, C, tid, 'four', seat, col)).committed);
let t = getAt(P(C, 'tables/' + tid)); assert.equal(t.s.win, 0);
assert.equal((await endTable(A1, C, tid, 1, t.s.n, 'time')).committed, false, '끝난 판은 기권 처리 안 됨');
await saveResult(A0, C, tid, t);
// 시간 초과: 다른 테이블에서 한 수도 안 둠 → 상대가 이김. 그 사이 수가 놓였으면 무효
const tid2 = q.m.c, t2 = getAt(P(C, 'tables/' + tid2)), [x0, x1] = seatsOf(t2);
assert.equal((await endTable(api(x1), C, tid2, 1, 5, 'time')).committed, false);
assert.ok((await endTable(api(x1), C, tid2, 1, 0, 'time')).committed);
await saveResult(api(x1), C, tid2, getAt(P(C, 'tables/' + tid2)));
// 진행자가 끝낸 판은 결과에 안 남는다
await saveResult(A0, C, 'zzz', { g: 'four', u: { a: 0, b: 1 }, s: { win: -1, why: 'host' } });
const res = getAt(P(C, 'res')); assert.equal(Object.keys(res).length, 2);
const sc = rank(res); assert.equal(sc[p0].pt, 3); assert.equal(sc[p1].l, 1); assert.equal(sc[x1].w, 1); assert.equal(sc[x0].pt, 0);
const players = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((u, i) => [u, { n: u, on: true, t: i % 2 }]));
const rows = board(sc, players); assert.equal(rows.length, 5); assert.equal(rows[0].pt, 3); assert.equal(rows.at(-1).pt, 0);
// 4. 방금 한 상대는 피한다 → 6초 뒤(relax)에는 만난다
setAt(P(C, 'q/four'), null);
assert.equal(await seekMatch(api('a'), C, 'four', 'b', false), null);
assert.equal(await seekMatch(api('b'), C, 'four', 'a', false), null, '방금 한 상대뿐이면 기다린다');
const m3 = await seekMatch(api('c'), C, 'four', 'd', false); assert.ok(m3 && ['a', 'b'].includes(m3.opp), '새 사람은 바로 만난다');
setAt(P(C, 'q/four'), null);
await seekMatch(api('a'), C, 'four', 'b', false);
assert.equal((await seekMatch(api('b'), C, 'four', 'a', true)).opp, 'a');
// 5. 라운드 짝짓기
let pr = pairUp(['a', 'b', 'c', 'd', 'e'], null); assert.equal(pr.pairs.length, 2); assert.equal(pr.rest.length, 1);
for (let i = 0; i < 30; i++) { pr = pairUp(['a', 'b', 'c', 'd'], { r: { p: ['a', 'b'] }, r2: { p: ['c', 'd'] } }); assert.ok(!pr.pairs.some(p => p.slice().sort().join('') === 'ab'), '이미 만난 짝은 뒤로'); }
for (let i = 0; i < 30; i++) { pr = pairUp(['a', 'b', 'c', 'd', 'e', 'f'], null, u => 'abc'.includes(u) ? 0 : 1); assert.equal(pr.pairs.length, 3); assert.ok(pr.pairs.every(([x, y]) => 'abc'.includes(x) !== 'abc'.includes(y)), '다른 팀끼리만'); }
// 6. 팀 점수: 팀 대 팀 판만 센다
const tb = teamBoard({ r1: { md: 'team', p: ['a', 'b'], w: 0 }, r2: { md: 'free', p: ['a', 'b'], w: 0 }, r3: { md: 'team', p: ['c', 'd'], w: -1 } }, players, 2);
assert.equal(tb[0].pt, 4); assert.equal(tb[1].pt, 1); assert.equal(tb[0].mem, 3);
console.log('✅ logic tests passed');
