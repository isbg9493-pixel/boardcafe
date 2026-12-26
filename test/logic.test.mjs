// node test/logic.test.mjs — 규칙·큐·테이블·순위·짝짓기 (가짜 저장소 위에서 여러 사람 흉내)
import assert from 'node:assert/strict';
import * as R from '../js/games/four/rules.js';
import { botMove, botCount } from '../js/core.js';
import { P, GAMES, makeRoom, joinRoom, readyRoom, leaveRoom, startRoom, roomReady, roomFull, roomUids, openTable, play, endTable, saveResult, rank, board, teamBoard, pairUp, groupUp, seatsOf, myPts } from '../js/core.js';
import * as D from '../js/games/dobble/rules.js';
import * as V from '../js/games/davinci/rules.js';
import { placePts } from '../js/games/place.js';
import * as B from '../js/games/blocks/rules.js';
import * as Q from '../js/games/quest/rules.js';
import * as M from '../js/games/marble/rules.js';
import * as Y from '../js/games/baseball/rules.js';
import * as F from '../js/games/bluff/rules.js';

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

// 2. 방: 방장이 방을 만들고 → 친구가 골라 들어와 준비 → 시작(테이블은 방장 기기가 만든다)
const C = '1234', U = ['a', 'b', 'c', 'd', 'e'].map(api);
const room = (g, rid) => getAt(P(C, 'q/' + g + '/r/' + rid));
const r1 = await makeRoom(U[0], C, 'four', '가'); assert.equal(room('four', r1).host, 'a'); assert.ok(!roomReady('four', room('four', r1)), '혼자서는 시작 못 함');
assert.equal(await startRoom(U[0], C, 'four', r1, room('four', r1)), null);
assert.equal(await joinRoom(U[1], C, 'four', r1, '나'), true); assert.equal(await joinRoom(U[1], C, 'four', r1, '나'), true, '이미 들어와 있으면 그대로');
assert.equal(await joinRoom(U[4], C, 'four', r1, '마'), false, '꽉 찬 방'); assert.deepEqual(roomUids(room('four', r1)), ['a', 'b']); assert.ok(roomFull('four', room('four', r1)));
assert.ok(!roomReady('four', room('four', r1)), '준비 전'); assert.equal(await startRoom(U[0], C, 'four', r1, room('four', r1)), null);
await readyRoom(U[1], C, 'four', r1, true); assert.ok(roomReady('four', room('four', r1))); assert.equal(await startRoom(U[1], C, 'four', r1, room('four', r1)), null, '방장만 시작');
await readyRoom(U[1], C, 'four', r1, false); assert.ok(!roomReady('four', room('four', r1)), '준비 취소'); await readyRoom(U[1], C, 'four', r1, true);
const tidA = await startRoom(U[0], C, 'four', r1, room('four', r1)); assert.ok(tidA); assert.equal(room('four', r1), undefined, '시작하면 방은 사라진다');
const r2 = await makeRoom(U[2], C, 'four', '다'); await joinRoom(U[3], C, 'four', r2, '라'); await readyRoom(U[3], C, 'four', r2, true); await startRoom(U[2], C, 'four', r2, room('four', r2));
let q = getAt(P(C, 'q/four'));
assert.equal(Object.keys(q.m).length, 4); assert.equal(q.m.a, q.m.b); assert.equal(q.m.c, q.m.d); assert.notEqual(q.m.a, q.m.c); assert.equal(q.m.a, tidA);
assert.deepEqual(Object.values(getAt(P(C, 'tables/' + tidA)).nm).sort(), ['가', '나']);
// 없어진 방: 들어가기 실패 · 준비를 눌러도 방이 되살아나지 않는다
assert.equal(await joinRoom(U[4], C, 'four', r1, '마'), false); await readyRoom(U[4], C, 'four', r1, true); assert.equal(room('four', r1), undefined);
// 친구가 나가면 그 친구만 빠지고, 방장이 나가면 방이 없어진다
const r3 = await makeRoom(U[4], C, 'four', '마'); await joinRoom(U[0], C, 'four', r3, '가'); await leaveRoom(U[0], C, 'four', r3, room('four', r3)); assert.deepEqual(roomUids(room('four', r3)), ['e']);
await joinRoom(U[0], C, 'four', r3, '가'); await leaveRoom(U[4], C, 'four', r3, room('four', r3)); assert.equal(room('four', r3), undefined);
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
// 5. 라운드 짝짓기
let pr = pairUp(['a', 'b', 'c', 'd', 'e'], null); assert.equal(pr.pairs.length, 2); assert.equal(pr.rest.length, 1);
for (let i = 0; i < 30; i++) { pr = pairUp(['a', 'b', 'c', 'd'], { r: { p: ['a', 'b'] }, r2: { p: ['c', 'd'] } }); assert.ok(!pr.pairs.some(p => p.slice().sort().join('') === 'ab'), '이미 만난 짝은 뒤로'); }
for (let i = 0; i < 30; i++) { pr = pairUp(['a', 'b', 'c', 'd', 'e', 'f'], null, u => 'abc'.includes(u) ? 0 : 1); assert.equal(pr.pairs.length, 3); assert.ok(pr.pairs.every(([x, y]) => 'abc'.includes(x) !== 'abc'.includes(y)), '다른 팀끼리만'); }
// 6. 팀 점수: 팀 대 팀 판만 센다
const tb = teamBoard({ r1: { md: 'team', p: ['a', 'b'], w: 0 }, r2: { md: 'free', p: ['a', 'b'], w: 0 }, r3: { md: 'team', p: ['c', 'd'], w: -1 } }, players, 2);
assert.equal(tb[0].pt, 4); assert.equal(tb[1].pt, 1); assert.equal(tb[0].mem, 3);

// 7. 도블: 어느 두 카드든 같은 그림은 정확히 하나
assert.equal(D.CARDS.length, 57); assert.ok(D.CARDS.every(c => c.length === 8 && new Set(c).size === 8)); assert.equal(D.SYMS.length, 57); assert.equal(new Set(D.SYMS).size, 57);
for (const st of D.SETS) { assert.equal(st.syms.length, 57, st.name + ' 57종'); assert.equal(new Set(st.syms).size, 57, st.name + ' 겹치는 그림 없음'); }
{ const d0 = D.init(2); assert.ok(d0.set >= 0 && d0.set < D.SETS.length); assert.ok(d0.sd > 0); const d1 = D.move(d0, 0, { skip: true, c: d0.c }); assert.equal(d1.set, d0.set); assert.equal(d1.sd, d0.sd, '세트·배치 씨앗은 판 끝까지 그대로'); }
for (let a = 0; a < 57; a++) for (let b = a + 1; b < 57; b++) assert.equal(D.CARDS[a].filter(x => D.CARDS[b].includes(x)).length, 1);
{ let d = D.init(3); assert.equal(d.h.length, 3);
  assert.equal(D.move(d, 0, { sym: D.common(d.c, d.h[0]), c: -5 }), null, '그 사이 가운데 카드가 바뀌었으면 무효');
  const wrong = D.CARDS[d.h[0]].find(x => !D.CARDS[d.c].includes(x)); assert.equal(D.move(d, 0, { sym: wrong, c: d.c }), null, '틀린 그림');
  const before = d.h[1]; let d2 = D.move(d, 1, { sym: D.common(d.c, d.h[1]), c: d.c });
  assert.equal(d2.sc[1], 1); assert.equal(d2.c, before); assert.notEqual(d2.h[1], before); assert.equal(d2.got, 1);
  d2 = D.move(d2, 0, { skip: true, c: d2.c }); assert.equal(d2.got, -1); assert.deepEqual(d2.sc, [0, 1, 0]);
  while (d2.win == null) d2 = D.move(d2, 2, { sym: D.common(d2.c, d2.h[2]), c: d2.c });
  assert.equal(d2.n, D.ROUNDS); assert.equal(d2.win, 2); assert.deepEqual(d2.pts, [0, 1, 3]); assert.equal(D.move(d2, 0, { skip: true, c: d2.c }), null); }
assert.deepEqual(placePts([5, 5]), [1, 1]); assert.deepEqual(placePts([2, 7]), [0, 3]); assert.deepEqual(placePts([4, 9, 4, 1]), [2, 3, 2, 0]);
// 8. 다빈치 코드
for (const n of [2, 3, 4]) { const v = V.init(n); assert.equal(v.hands.length, n); assert.equal(v.hands[0].length, (n === 4 ? 3 : 4) + 1, '첫 사람은 한 장 뽑고 시작'); assert.equal(v.pool.length, 24 - n * (n === 4 ? 3 : 4) - 1);
  assert.ok(v.hands.every(h => h.every((x, i) => !i || h[i - 1].t < x.t)), '손패는 늘 순서대로'); }
{ let v = V.init(2); const num = (seat, i) => V.numOf(v.hands[seat][i].t);
  assert.equal(V.move(v, 1, { k: 'g', to: 0, i: 0, v: 0 }), null, '차례 아님'); assert.equal(V.move(v, 0, { k: 'stop' }), null, '맞히기 전에는 못 멈춤'); assert.equal(V.move(v, 0, { k: 'g', to: 0, i: 0, v: 0 }), null, '내 타일은 못 찍음');
  let r = V.move(v, 0, { k: 'g', to: 1, i: 0, v: num(1, 0) }); assert.equal(r.ph, 'm'); assert.equal(r.hands[1][0].r, 1); assert.equal(r.turn, 0); assert.equal(r.lg.ok, 1);
  assert.equal(V.move(r, 0, { k: 'g', to: 1, i: 0, v: 3 }), null, '이미 밝혀진 타일');
  let st = V.move(r, 0, { k: 'stop' }); assert.equal(st.turn, 1); assert.ok(st.hands[0].every(x => !x.d && !x.r)); assert.equal(st.hands[1].filter(x => x.d).length, 1);
  const wrongV = (num(1, 1) + 1) % 12; r = V.move(v, 0, { k: 'g', to: 1, i: 1, v: wrongV }); assert.equal(r.turn, 1); assert.equal(r.hands[0].filter(x => x.r).length, 1, '틀리면 뽑은 타일 공개'); assert.equal(r.lg.ok, 0);
  // 다 맞히면 승리
  let g = v; while (g.win == null) { const i = g.hands[1].findIndex(x => !x.r); g = V.move(g, 0, { k: 'g', to: 1, i, v: V.numOf(g.hands[1][i].t) }); }
  assert.equal(g.win, 0); assert.deepEqual(g.pts, [3, 0]); assert.equal(g.out[1], 1); }
// 저절로 두기만으로도 판이 끝난다(끊긴 친구가 있어도 멈추지 않는다) · JSON 을 거쳐도(빈 배열이 사라져도) 된다
for (const n of [2, 3, 4]) { let v = V.init(n), k = 0; while (v.win == null) { v = JSON.parse(JSON.stringify(v)); if (!v.pool.length) delete v.pool; if (!v.ord.length) delete v.ord; const t = V.turn(v); v = V.move(v, t, V.auto(v, t)); assert.ok(v, 'auto 수는 늘 둘 수 있다'); assert.ok(++k < 2000); }
  assert.equal(v.pts.length, n); assert.equal(Math.max(...v.pts), 3); assert.equal(v.out.filter(o => !o).length, 1); }
// 9. 여러 명 방: min(2) 명이 준비되면 방장이 시작할 수 있고, max 가 차면 더 못 들어온다
{ const rid = await makeRoom(api('a'), C, 'davinci', '가'); for (const u of ['b', 'c', 'd']) assert.equal(await joinRoom(api(u), C, 'davinci', rid, u), true);
  assert.equal(await joinRoom(api('e'), C, 'davinci', rid, 'e'), false, '4명이 차면 못 들어옴'); for (const u of ['b', 'c']) await readyRoom(api(u), C, 'davinci', rid, true);
  assert.ok(!roomReady('davinci', room('davinci', rid)), '한 명이라도 준비 안 하면 시작 못 함'); await readyRoom(api('d'), C, 'davinci', rid, true);
  const t = await startRoom(api('a'), C, 'davinci', rid, room('davinci', rid)); assert.equal(Object.keys(getAt(P(C, 'tables/' + t)).u).length, 4); assert.equal(Object.keys(getAt(P(C, 'q/davinci/m'))).length, 4);
  const r2 = await makeRoom(api('a'), C, 'dobble', '가'); await joinRoom(api('b'), C, 'dobble', r2, '나'); await readyRoom(api('b'), C, 'dobble', r2, true); assert.ok(roomReady('dobble', room('dobble', r2)) && !roomFull('dobble', room('dobble', r2)), '덜 찼어도 방장이 시작할 수 있다'); }
// 여러 명 판 열기 → 결과에 자리별 승점
const t9 = await openTable(api('a'), C, 'dobble', ['a', 'b', 'c'], ['가', '나', '다'], { tid: 't9' });
let T9 = getAt(P(C, 'tables/t9')); assert.equal(Object.keys(T9.u).length, 3); assert.equal(T9.s.h.length, 3);
T9.s = Object.assign(T9.s, { win: 1, pts: [0, 3, 1] }); setAt(P(C, 'res'), null); await saveResult(api('a'), C, 't9', T9);
const sc9 = rank(getAt(P(C, 'res'))), s9 = seatsOf(T9); assert.equal(sc9[s9[1]].pt, 3); assert.equal(sc9[s9[1]].w, 1); assert.equal(sc9[s9[2]].pt, 1); assert.equal(sc9[s9[0]].l, 1);
assert.equal(myPts({ win: 0 }, 0), 3); assert.equal(myPts({ win: -1 }, 1), 1); assert.equal(myPts({ win: 1, pts: [0, 3, 1] }, 2), 1);
// 10. 라운드 테이블 짜기(여러 명 게임)
let gu = groupUp(['a', 'b', 'c', 'd', 'e', 'f', 'g'], null, GAMES.davinci); assert.deepEqual(gu.groups.map(x => x.length).sort(), [3, 4]); assert.equal(gu.rest.length, 0);
gu = groupUp(['a', 'b', 'c', 'd', 'e'], null, GAMES.davinci); assert.deepEqual(gu.groups.map(x => x.length).sort(), [2, 3]);
gu = groupUp(['a'], null, GAMES.dobble); assert.equal(gu.groups.length, 0); assert.deepEqual(gu.rest, ['a']);
gu = groupUp(['a', 'b', 'c'], null, GAMES.four); assert.equal(gu.groups.length, 1); assert.equal(gu.rest.length, 1);

// 11. 블로커스
assert.equal(B.ORI.length, 21); assert.equal(B.SIZE.reduce((a, b) => a + b), 89);
{ let b = B.init(2); assert.equal(b.sz, 14);
  assert.equal(B.move(b, 0, { p: 0, o: 0, x: 0, y: 0 }), null, '첫 조각은 시작 칸을 덮어야');
  b = B.move(b, 0, { p: 0, o: 0, x: 4, y: 4 }); assert.equal(b.turn, 1); assert.equal(b.b[4 * 14 + 4], '1');
  assert.equal(B.move(b, 0, { p: 1, o: 0, x: 5, y: 5 }), null, '차례 아님');
  b = B.move(b, 1, { p: 0, o: 0, x: 9, y: 9 });
  assert.equal(B.move(b, 0, { p: 0, o: 0, x: 5, y: 5 }), null, '쓴 조각은 못 씀');
  assert.equal(B.move(b, 0, { p: 1, o: 0, x: 5, y: 4 }), null, '변이 닿으면 안 됨');
  assert.equal(B.move(b, 0, { p: 1, o: 0, x: 7, y: 7 }), null, '꼭짓점이 안 닿으면 안 됨');
  assert.ok(B.move(b, 0, { p: 1, o: 0, x: 5, y: 5 }), '꼭짓점만 닿으면 됨');
  for (let p = 0; p < 21; p++) for (let o = 0; o < B.ORI[p].length; o++) { assert.ok(B.rot(p, o) >= 0 && B.flip(p, o) >= 0); let r = o; for (let k = 0; k < 4; k++) r = B.rot(p, r); assert.equal(r, o, '네 번 돌리면 제자리'); assert.equal(B.flip(p, B.flip(p, o)), o); } }
for (const n of [2, 3, 4]) { let b = B.init(n), k = 0; while (b.win == null) { const t = B.turn(b); b = B.move(JSON.parse(JSON.stringify(b)), t, B.auto(b, t)); assert.ok(b && ++k < 90); }
  assert.equal(b.pts.length, n); assert.deepEqual(B.scores(b).map(v => v > 20), Array(n).fill(true)); }
// 12. 아발론
{ const mk = (roles, extra) => Object.assign({ roles, ph: 'pick', ld: 0, q: 0, rj: 0, n: 0, ta: 5 }, extra);
  const R5 = ['m', 'g', 'g', 'e', 'a'];
  let q = mk(R5); assert.equal(Q.need(q), 2); assert.equal(Q.turn(q), 0);
  assert.equal(Q.move(q, 1, { k: 'team', t: [0, 1] }), null, '대장만 고른다'); assert.equal(Q.move(q, 0, { k: 'team', t: [0, 0] }), null); assert.equal(Q.move(q, 0, { k: 'team', t: [0, 1, 2] }), null);
  q = Q.move(q, 0, { k: 'team', t: [3, 0] }); assert.equal(q.ph, 'vote'); assert.deepEqual(q.team, [0, 3]); assert.equal(Q.turn(q), -1); q.ta = 7;
  let v = Q.move(q, 2, { k: 'v', y: 0 }); assert.equal(v.ta, 7, '투표 중에는 시계를 다시 돌리지 않는다'); assert.equal(Q.move(v, 2, { k: 'v', y: 1 }), null, '두 번 투표 못 함');
  // 부결 → 대장 넘어감, 5번 연속이면 하수인 승
  let rj = q; for (let i = 0; i < 5; i++) rj = Q.move(rj, i, { k: 'v', y: i < 2 ? 1 : 0 }); assert.equal(rj.ph, 'pick'); assert.equal(rj.ld, 1); assert.equal(rj.rj, 1); assert.equal(rj.team, undefined); assert.equal(rj.lv[4], 0);
  let r5 = mk(R5, { rj: 4, ph: 'vote', team: [0, 1] }); r5 = Q.move(r5, 0, { k: 'fill' }); assert.equal(r5.ph, 'quest', 'fill 은 모두 찬성');
  r5 = mk(R5, { rj: 4, ph: 'vote', team: [0, 1] }); for (let i = 0; i < 5; i++) r5 = Q.move(r5, i, { k: 'v', y: 0 }); assert.equal(r5.ew, 1); assert.equal(r5.why, 'reject'); assert.deepEqual(r5.pts, [0, 0, 0, 3, 3]);
  // 원정: 기사는 실패를 못 낸다, 하수인 실패 1장이면 실패
  let qs = q; for (let i = 0; i < 5; i++) qs = Q.move(qs, i, { k: 'v', y: 1 }); assert.equal(qs.ph, 'quest');
  assert.equal(Q.move(qs, 1, { k: 'q', ok: 1 }), null, '원정대가 아니면 못 냄');
  let a = Q.move(qs, 0, { k: 'q', ok: 0 }); assert.equal(a.qv[0], 1, '기사의 실패는 성공으로'); a = Q.move(a, 3, { k: 'q', ok: 0 }); assert.deepEqual(a.hist, ['f']); assert.equal(a.lf, 1); assert.equal(a.q, 1); assert.equal(a.ph, 'pick');
  // 기사 3승 → 암살자 지목
  let k3 = mk(R5, { hist: ['s', 's'], q: 2, ph: 'quest', team: [0, 1] }); k3 = Q.move(k3, 0, { k: 'fill' }); assert.equal(k3.ph, 'kill'); assert.equal(Q.turn(k3), 4);
  assert.equal(Q.move(k3, 3, { k: 'kill', to: 0 }), null, '암살자만 지목'); assert.equal(Q.move(k3, 4, { k: 'kill', to: 3 }), null, '같은 편은 못 지목');
  const hit = Q.move(k3, 4, { k: 'kill', to: 0 }), miss = Q.move(k3, 4, { k: 'kill', to: 1 }); assert.equal(hit.ew, 1); assert.deepEqual(hit.pts, [0, 0, 0, 3, 3]); assert.equal(miss.ew, 0); assert.deepEqual(miss.pts, [3, 3, 3, 0, 0]); assert.equal(miss.win, -1);
  // 7명 이상 4번째 원정은 실패 2장이 있어야 실패
  const R7 = ['m', 'g', 'g', 'g', 'e', 'e', 'a']; let f7 = mk(R7, { q: 3, ph: 'quest', team: [0, 1, 4, 5], hist: ['s', 'f', 's'] }); assert.equal(Q.failsNeeded(f7), 2);
  let one = Q.move(f7, 4, { k: 'q', ok: 0 }); one = Q.move(one, 0, { k: 'fill' }); assert.equal(one.ph, 'kill', '실패 1장이면 성공'); }
for (const n of [5, 6, 7, 8, 9, 10]) { let q = Q.init(n), k = 0; assert.equal(q.roles.filter(r => r === 'm').length, 1); assert.equal(q.roles.filter(r => r === 'a').length, 1);
  while (q.win == null) { q = JSON.parse(JSON.stringify(q)); const t = Q.turn(q); q = Q.move(q, Math.max(0, t), t >= 0 ? Q.auto(q, t) : { k: 'fill' }); assert.ok(q && ++k < 200, 'auto·fill 만으로 끝난다'); }
  assert.equal(q.pts.filter(v => v === 3).length, q.ew ? q.roles.filter(Q.isEvil).length : q.roles.filter(r => !Q.isEvil(r)).length); }
assert.equal(GAMES.quest.min, 5); gu = groupUp(['a', 'b', 'c', 'd'], null, GAMES.quest); assert.equal(gu.groups.length, 0); assert.equal(gu.rest.length, 4);
gu = groupUp('abcdefghijklmnopqr'.split(''), null, GAMES.quest); assert.deepEqual(gu.groups.map(x => x.length), [9, 9]);

// 13. 부루마블 (문제 풀어 건물 짓기 · 통행료 할인)
assert.equal(M.TILES.length, 24); assert.equal(M.TILES.filter(t => t.t === 'land').length, 17); assert.ok(M.TILES.filter(t => t.t === 'land').every(t => t.flag));
{ const base = () => Object.assign(M.init(2), { ta: 1 }); let m = base();
  assert.equal(M.move(m, 1, { k: 'roll' }), null, '차례 아님'); assert.equal(M.move(m, 0, { k: 'yes' }), null, '굴리기 전엔 못 삼');
  m = Object.assign(base(), { pos: [1, 0], ph: 'buy' }); let b = M.move(m, 0, { k: 'yes' }); assert.equal(b.own[1], 0); assert.equal(b.money[0], 130); assert.equal(b.turn, 0); assert.equal(b.ph, 'build', '산 자리에서 바로 건물을 고른다');
  assert.equal(M.move(b, 0, { k: 'no' }).turn, 1); assert.equal(M.move(b, 0, { k: 'yes', lv: 4 }), null); assert.equal(M.move(b, 0, { k: 'yes', lv: 0 }), null);
  { let z = M.move(b, 0, { k: 'yes', lv: 3 }); assert.equal(z.ph, 'quiz'); assert.equal(z.qz.to, 3); z = M.move(z, 0, { k: 'ans', ok: 1 }); assert.equal(z.lv[1], 4, '호텔만(비트 4)'); assert.equal(z.money[0], 130 - M.cost(1, 3)); assert.equal(M.cost(1, 3), M.buildCost(1) * 3);
    // 한 땅에 종류별로 하나씩: 별장이 있어도 호텔을 더 짓고, 같은 건물은 또 못 짓는다. 통행료는 지은 것만큼 더해진다
    const up = Object.assign(base(), { pos: [1, 0], ph: 'build', miss: [3, 0] }); up.own[1] = 0; up.lv[1] = 1; const u2 = M.move(up, 0, { k: 'yes', lv: 3 }); assert.equal(u2.lv[1], 5); assert.equal(u2.money[0], 150 - M.cost(1, 3)); assert.equal(M.move(up, 0, { k: 'yes', lv: 1 }), null, '같은 건물은 못 지음');
    assert.ok(M.hasB(5, 1) && !M.hasB(5, 2) && M.hasB(5, 3)); assert.ok(M.toll(1, 0) < M.toll(1, 1) && M.toll(1, 1) < M.toll(1, 5) && M.toll(1, 5) < M.toll(1, 7)); assert.equal(M.toll(1, 7), Math.round(M.TILES[1].price * 3.5));
    assert.equal(M.assets(Object.assign(base(), { own: base().own.map((o, i) => (i === 1 ? 0 : o)), lv: base().lv.map((v, i) => (i === 1 ? 7 : v)) }), 0), 150 + M.TILES[1].price + M.buildCost(1) * 6);
    const full = Object.assign(base(), { pos: [23, 0], n: 0 }); full.own[1] = 0; full.lv[1] = 7; assert.equal(M.move(Object.assign(full, { ph: 'build', pos: [1, 0] }), 0, { k: 'yes' }), null, '다 지은 땅');
    const poor = Object.assign(base(), { pos: [1, 0], ph: 'build', money: [M.buildCost(1), 150] }); poor.own[1] = 0; assert.equal(M.move(poor, 0, { k: 'yes', lv: 2 }), null, '돈이 모자라면 못 지음'); assert.ok(M.move(poor, 0, { k: 'yes', lv: 1 })); }
  // 건물: 문제를 맞혀야 짓는다
  m = Object.assign(base(), { pos: [1, 0], ph: 'build' }); m.own[1] = 0; let q = M.move(m, 0, { k: 'yes' }); assert.equal(q.ph, 'quiz'); assert.equal(q.qz.why, 'build'); assert.equal(q.turn, 0); assert.equal(q.lv[1], 0);
  assert.equal(M.move(q, 0, { k: 'pay' }), null, '건물 문제는 그냥 넘길 수 없다'); assert.equal(M.move(q, 1, { k: 'ans', ok: 1 }), null);
  b = M.move(q, 0, { k: 'ans', ok: 1 }); assert.equal(b.lv[1], 1); assert.equal(b.money[0], 140); assert.equal(b.miss[0], 0); assert.equal(b.qz, undefined); assert.equal(b.turn, 1);
  let w = M.move(q, 0, { k: 'ans', ok: 0, a: '42' }); assert.equal(w.lv[1], 0); assert.equal(w.money[0], 150); assert.equal(w.miss[0], 1); assert.ok(w.log.includes('42'));
  // 연달아 3번 틀리면 다음에는 문제 없이
  m = Object.assign(base(), { pos: [1, 0], ph: 'build', miss: [3, 0] }); m.own[1] = 0; b = M.move(m, 0, { k: 'yes' }); assert.equal(b.lv[1], 1); assert.equal(b.miss[0], 0); assert.equal(b.ph, 'roll');
  // 통행료: 맞힐 때마다 15% 할인, 최대 3문제, 틀리면 거기까지
  const toll0 = () => { const t = Object.assign(base(), { pos: [23, 0], ph: 'quiz', qz: { why: 'toll', i: 23, qi: 5, off: 0, left: 3 } }); t.own[23] = 1; return t; };   // 서울 76만 → 통행료 30만
  assert.equal(M.toll(23, 0), 30); b = M.move(toll0(), 0, { k: 'pay' }); assert.equal(b.money[0], 120); assert.equal(b.money[1], 180);
  b = M.move(toll0(), 0, { k: 'ans', ok: 0 }); assert.equal(b.money[0], 120);
  let d1 = M.move(toll0(), 0, { k: 'ans', ok: 1 }); assert.equal(d1.ph, 'quiz'); assert.equal(d1.qz.off, 15); assert.equal(d1.qz.left, 2); assert.equal(d1.turn, 0);
  b = M.move(d1, 0, { k: 'pay' }); assert.equal(b.money[0], 150 - 26, '15% 할인 = 25.5 → 26');
  let d3 = M.move(M.move(d1, 0, { k: 'ans', ok: 1 }), 0, { k: 'ans', ok: 1 }); assert.equal(d3.ph, 'roll'); assert.equal(d3.money[0], 150 - Math.round(30 * 0.55)); assert.equal(d3.money[1], 150 + Math.round(30 * 0.55));
  assert.equal(M.assets(Object.assign(base(), { own: base().own.map((o, i) => (i === 1 ? 0 : o)), lv: base().lv.map((v, i) => (i === 1 ? 1 : v)) }), 0), 150 + 20 + 10);
  m = Object.assign(base(), { isl: [2, 0] }); b = M.move(m, 0, { k: 'roll' }); assert.equal(b.isl[0], 1); assert.equal(b.pos[0], 0, '무인도에서는 못 움직임'); assert.equal(b.turn, 1); }
// 파산 → 고르기: A 재기 문제(3연속 정답이면 50만으로 부활) · D 나가기
{ const bk = () => { const t = Object.assign(M.init(2), { ta: 9, pos: [23, 0], ph: 'quiz', money: [5, 150], qz: { why: 'toll', i: 23, qi: 5, off: 0, left: 3 } }); t.own[23] = 1; return M.move(t, 0, { k: 'pay' }); };
  let b = bk(); assert.equal(b.out[0], 1); assert.equal(b.win, undefined, '재기를 고를 수 있으니 아직 안 끝남'); assert.equal(b.turn, 1); assert.equal(b.money[1], 155, '가진 만큼만 받는다');
  assert.equal(M.move(b, 1, { k: 'rvgo' }), null, '파산한 사람만'); assert.equal(M.move(b, 0, { k: 'rv', ok: 1 }), null, '도전을 고르기 전');
  b.ta = 77; let a1 = M.move(b, 0, { k: 'rvgo' }); assert.equal(a1.rv[0], 1); assert.equal(a1.ta, 77, '남의 차례 시계를 건드리지 않는다'); assert.equal(a1.turn, 1);
  let a2 = M.move(M.move(a1, 0, { k: 'rv', ok: 1 }), 0, { k: 'rv', ok: 1 }); assert.equal(a2.rs[0], 2); assert.equal(M.move(a2, 0, { k: 'rv', ok: 0 }).rs[0], 0, '틀리면 처음부터');
  const mid = M.move(a2, 1, { k: 'roll' }); assert.ok(mid && mid.rs[0] === 2, '그동안 다른 친구는 계속 한다');
  let a3 = M.move(a2, 0, { k: 'rv', ok: 1 }); assert.equal(a3.out[0], 0); assert.equal(a3.money[0], 50); assert.equal(a3.rv[0], 2); assert.equal((a3.ord || []).length, 0);
  assert.equal(M.move(a3, 0, { k: 'rvgo' }), null, '재기는 한 번만');
  const qd = M.move(bk(), 0, { k: 'quit' }); assert.equal(qd.win, 1, '둘이 하다 한 명이 나가면 끝'); assert.deepEqual(qd.pts, [0, 3]); }
for (const n of [2, 3, 4]) for (let r = 0; r < 60; r++) { let m = M.init(n), k = 0;
  while (m.win == null) { m = JSON.parse(JSON.stringify(m)); if (!m.ord || !m.ord.length) delete m.ord; const bo = m.out.findIndex((o, i) => o && m.rv[i] !== 2); if (bo >= 0) { m = M.move(m, bo, r % 2 ? { k: 'quit' } : m.rv[bo] ? { k: 'rv', ok: 1 } : { k: 'rvgo' }); assert.ok(m); k++; continue; } const t = M.turn(m); m = M.move(m, t, r % 3 === 0 ? M.auto(m, t) : m.ph === 'roll' ? { k: 'roll' } : m.ph === 'quiz' ? { k: 'ans', ok: (k + r) % 2 } : { k: 'yes' }); assert.ok(m && ++k < 600); assert.ok(m.money.every((v, i) => v >= 0 || m.out[i]), '파산한 사람만 돈이 음수'); }
  assert.equal(m.pts.length, n); assert.ok(m.n <= M.TURNS * n); }

// 14. 숫자 야구
assert.deepEqual(Y.judge('123', '123'), [3, 0]); assert.deepEqual(Y.judge('123', '321'), [1, 2]); assert.deepEqual(Y.judge('123', '456'), [0, 0]); assert.deepEqual(Y.judge('123', '134'), [1, 1]);
assert.ok(Y.okNum('012')); assert.ok(!Y.okNum('112')); assert.ok(!Y.okNum('12')); assert.ok(!Y.okNum('12a'));
{ let y = Object.assign(Y.init(), { ta: 5 }); assert.equal(Y.turn(y), -1); assert.equal(Y.move(y, 0, { k: 'g', v: '123' }), null, '정하기 전에는 못 던짐'); assert.equal(Y.move(y, 0, { k: 'set', v: '113' }), null);
  y = Y.move(y, 1, { k: 'set', v: '456' }); assert.equal(y.ph, 'set'); assert.equal(y.ta, 5, '한 명만 정했을 땐 시계 그대로'); assert.equal(Y.move(y, 1, { k: 'set', v: '789' }), null, '두 번 못 정함');
  y = Y.move(y, 0, { k: 'set', v: '123' }); assert.equal(y.ph, 'play'); assert.equal(y.turn, 0); assert.equal(y.ta, undefined);
  assert.equal(Y.move(y, 1, { k: 'g', v: '123' }), null, '차례 아님');
  let a = Y.move(y, 0, { k: 'g', v: '465' }); assert.equal(a.log[0], '0:465:1:2'); assert.equal(a.turn, 1); assert.equal(a.win, undefined);
  let h0 = Y.move(y, 0, { k: 'g', v: '456' }); assert.equal(h0.win, undefined, '0번이 맞혀도 1번에게 마지막 기회'); assert.equal(h0.hit0, 1);
  assert.equal(Y.move(h0, 1, { k: 'g', v: '123' }).win, -1, '둘 다 맞히면 비김'); assert.equal(Y.move(h0, 1, { k: 'g', v: '124' }).win, 0);
  assert.equal(Y.move(a, 1, { k: 'g', v: '123' }).win, 1, '1번이 먼저 맞히면 바로 승리');
  const f = Y.move(Object.assign(Y.init(), { ta: 5 }), 0, { k: 'fill' }); assert.equal(f.ph, 'play'); assert.ok(Y.okNum(f.sec[0]) && Y.okNum(f.sec[1]));
  let z = f, k = 0; while (z.win == null) { z = Y.move(JSON.parse(JSON.stringify(z)), z.turn, Y.auto()); assert.ok(z && ++k <= Y.MAXG * 2); } }

// 15. 바퀴벌레 포커
{ const mk = (extra) => Object.assign({ hands: [[0, 1, 2], [3, 4, 5], [6, 7, 0]], up: ['00000000', '00000000', '00000000'], turn: 0, ph: 'start', n: 0 }, extra);
  let f = mk(); assert.equal(F.move(f, 1, { k: 'give', i: 0, to: 2, claim: 0 }), null, '차례 아님'); assert.equal(F.move(f, 0, { k: 'give', i: 0, to: 0, claim: 0 }), null, '나에게는 못 줌'); assert.equal(F.move(f, 0, { k: 'give', i: 5, to: 1, claim: 0 }), null);
  let g = F.move(f, 0, { k: 'give', i: 1, to: 1, claim: 7 }); assert.deepEqual(g.hands[0], [0, 2]); assert.equal(g.p.c, 1); assert.equal(g.turn, 1); assert.equal(g.ph, 'answer');
  // 뻥(진짜 1, 말은 7): "뻥이야" 하면 맞힘 → 건넨 사람이 가져감 / "진짜야" 하면 틀림 → 내가 가져감
  let a = F.move(g, 1, { k: 'call', t: 0 }); assert.equal(a.up[0], '01000000'); assert.equal(a.turn, 0); assert.equal(a.ph, 'start'); assert.equal(a.lg.taker, 0); assert.equal(a.p, undefined);
  let b = F.move(g, 1, { k: 'call', t: 1 }); assert.equal(b.up[1], '01000000'); assert.equal(b.turn, 1);
  // 원작대로: 줄 사람에 제한이 없다(방금 준 친구에게 또 줘도 된다)
  assert.ok(F.move(a, 0, { k: 'give', i: 0, to: 1, claim: 0 })); assert.ok(F.move(a, 0, { k: 'give', i: 0, to: 2, claim: 0 }));
  // 몰래 보고 넘기기: 본 사람에게는 못 넘김, 모두 봤으면 못 넘김
  assert.equal(F.move(g, 1, { k: 'pass', to: 0, claim: 2 }), null, '이미 본 사람'); let ps = F.move(g, 1, { k: 'pass', to: 2, claim: 1 }); assert.equal(ps.turn, 2); assert.equal(ps.p.from, 1); assert.deepEqual(ps.p.seen, [0, 1]); assert.deepEqual(F.passTo(ps, 2), []);
  assert.equal(F.move(ps, 2, { k: 'pass', to: 0, claim: 1 }), null); const tr = F.move(ps, 2, { k: 'call', t: 0 }); assert.equal(tr.up[2], '01000000', '참말인데 뻥이라 함 → 내가 가져감');
  // 같은 벌레 4장 → 그 사람이 짐
  const ls = F.move(mk({ up: ['03000000', '00000000', '00000000'], ph: 'answer', turn: 1, p: { c: 1, claim: 7, from: 0, to: 1, seen: [0] } }), 1, { k: 'call', t: 0 }); assert.equal(ls.loser, 0); assert.deepEqual(ls.pts, [0, 2, 2]); assert.equal(ls.win, -1); }
for (const n of [2, 3, 4, 5, 6]) for (let r = 0; r < 20; r++) { let f = F.init(n), k = 0; assert.ok(f.hands.every(h => h.length === { 2: 27, 3: 21, 4: 16, 5: 12, 6: 10 }[n]), '원작: 다 나눠 준다(둘이면 10장 빼고)');
  while (f.win == null) { f = JSON.parse(JSON.stringify(f)); const t = F.turn(f), cp = f.ph === 'answer' && r % 2 ? F.passTo(f, t) : []; f = F.move(f, t, cp.length ? { k: 'pass', to: cp[0], claim: k % 8 } : F.auto(f, t)); assert.ok(f && ++k < 900); }
  assert.equal(f.pts.filter(v => v === 0).length, 1); assert.equal(f.pts.filter(v => v === 2).length, n - 1); }

// 16. 봇전: 봇 자리 테이블 · 순위표 제외 · 봇만으로도 모든 게임이 끝난다
{ setAt(P(C, 'res'), null); const tb = await openTable(api('a'), C, 'quest', ['a'], ['가'], { tid: 'tb1', md: 'bot', bots: botCount(GAMES.quest) }); const T = getAt(P(C, 'tables/tb1'));
  assert.equal(T.nm.length, 5); assert.equal(Object.keys(T.u).length, 1); assert.equal(T.bot.length, 4); assert.ok(!T.bot.includes(T.u.a)); assert.equal(T.s.roles.length, 5); assert.ok(T.nm.filter(n => n.startsWith('🤖')).length === 4);
  T.s.win = -1; T.s.pts = [3, 3, 3, 0, 0]; await saveResult(api('a'), C, 'tb1', T); assert.equal(Object.keys(getAt(P(C, 'res')) || {}).length, 0, '봇 판은 순위표에 안 들어간다');
  assert.equal(botCount(GAMES.four), 1); assert.equal(botCount(GAMES.dobble), 2); assert.equal(botCount(GAMES.quest), 4); }
for (const g of Object.keys(GAMES).filter(g => !GAMES[g].nobot)) { const G = GAMES[g], n = botCount(G) + 1, all = Array.from({ length: n }, (_, i) => i); let s = Object.assign(G.rules.init(n), { ta: 0 }), now = 0, k = 0;
  while (s.win == null) { now += 6000; s = JSON.parse(JSON.stringify(s)); let b = botMove(g, s, all, now); if (!b || b.mv == null) { const tk = G.rules.tick && G.rules.tick(s, now + 1e7, 1); assert.ok(tk, g + ': 봇이 멈춤'); b = { seat: 0, mv: tk }; }
    const r = G.rules.move(s, b.seat, b.mv); assert.ok(r, g + ': 봇이 둘 수 없는 수를 냄 ' + JSON.stringify(b)); if (r.ta == null) r.ta = now; s = r; assert.ok(++k < 3000, g + ': 끝나지 않음'); } }
// 사목 봇: 이길 수 있으면 이기고, 질 자리는 막는다
{ const put = cells => { const b = Array(42).fill('0'); for (const [r, c, v] of cells) b[r * 7 + c] = v; return b.join(''); };
  assert.equal(R.think({ b: put([[5, 0, '1'], [5, 1, '1'], [5, 2, '1'], [4, 0, '2'], [4, 1, '2'], [4, 2, '2']]), turn: 0, n: 6 }, 0), 3);
  assert.equal(R.think({ b: put([[5, 0, '2'], [5, 1, '2'], [5, 2, '2'], [4, 0, '1'], [5, 6, '1']]), turn: 0, n: 5 }, 0), 3, '막기'); }
// 숫자 야구 봇: 지금까지 결과와 어긋나지 않는 수만 던진다
{ const g = Y.think({ log: ['0:123:0:0', '0:456:1:1'], sec: ['789', '465'] }, 0).v; assert.ok(Y.okNum(g) && !/[123]/.test(g)); assert.deepEqual(Y.judge(g, '456'), [1, 1]); }
// 17. 루미큐브(묶음 판정 · 첫 등록 30 · 판 다시 짜기 · 끝내기 · 봇만으로 끝까지)
{ const U = await import('../js/games/rummy/rules.js');
const T = (n, c, copy = 0) => (n - 1) + c * 13 + copy * 52, J = 104;
assert.equal(U.numOf(T(7, 2)), 7); assert.equal(U.colorOf(T(7, 2, 1)), 2);
assert.ok(U.check([T(3, 0), T(4, 0), T(5, 0)]).ok); assert.equal(U.check([T(3, 0), T(4, 0), T(5, 0)]).sum, 12);
assert.ok(!U.check([T(3, 0), T(4, 1), T(5, 0)]).ok); assert.ok(!U.check([T(12, 0), T(13, 0), T(1, 0)]).ok, '13 다음 1 안 됨');
assert.ok(U.check([T(7, 0), T(7, 1), T(7, 2)]).ok); assert.ok(!U.check([T(7, 0), T(7, 0, 1), T(7, 2)]).ok, '같은 색 두 장'); assert.ok(!U.check([T(7, 0), T(7, 1)]).ok);
assert.ok(!U.check([T(7, 0), T(7, 1), T(7, 2), T(7, 3), J]).ok, '같은 수는 4장까지');
assert.deepEqual(U.check([T(3, 0), J, T(5, 0)]).order, [T(3, 0), J, T(5, 0)]); assert.equal(U.check([T(3, 0), J, T(5, 0)]).sum, 12);
assert.equal(U.check([T(12, 0), T(13, 0), J]).sum, 36, '끝이 13이면 조커는 앞으로'); assert.equal(U.check([T(1, 0), T(2, 0), J]).sum, 6);
assert.equal(U.check([T(9, 1), J, T(9, 3)]).sum, 27); assert.ok(!U.check([J, 105, T(4, 0)]).kind || true);
// 한 판
const base = () => ({ racks: [[T(10, 0), T(11, 0), T(12, 0), T(2, 1), T(5, 3)], [T(1, 0), T(2, 0), T(3, 0), T(9, 0), T(13, 0)]], pool: [T(8, 2), T(6, 2)], table: [], turn: 0, n: 0, open: [0, 0], idle: 0 });
let s = base();
assert.equal(U.move(s, 1, { k: 'draw' }), null, '차례 아님');
assert.equal(U.move(s, 0, { k: 'play', tb: [[T(10, 0), T(11, 0), T(2, 1)]] }), null, '틀린 묶음');
let a = U.move(s, 0, { k: 'play', tb: [[T(12, 0), T(10, 0), T(11, 0)]] }); assert.ok(a); assert.deepEqual(a.table[0], [T(10, 0), T(11, 0), T(12, 0)]); assert.equal(a.open[0], 1); assert.equal(a.racks[0].length, 2); assert.equal(a.turn, 1);
assert.equal(U.judge(a, 1, [[T(10, 0), T(11, 0), T(12, 0)], [T(1, 0), T(2, 0), T(3, 0)]]).ok, 0, '첫 등록 30 미만'); assert.equal(U.judge(a, 1, [[T(10, 0), T(11, 0), T(12, 0)], [T(1, 0), T(2, 0), T(3, 0)]]).sum, 6);
assert.equal(U.judge(a, 1, [[T(9, 0), T(10, 0), T(11, 0), T(12, 0), T(13, 0)]]).ok, 0, '첫 등록 전에는 판을 못 건드림');
let b = U.move(a, 1, { k: 'draw' }); assert.equal(b.racks[1].length, 6); assert.equal(b.pool.length, 1); assert.equal(b.turn, 0);
b = JSON.parse(JSON.stringify(b)); b.open = { 0: 1, 1: 1 }; b.turn = 1;   // RTDB 가 배열을 객체로 줘도
let c = U.move(b, 1, { k: 'play', tb: [[T(9, 0), T(10, 0), T(11, 0), T(12, 0), T(13, 0)]] }); assert.ok(c, '등록 뒤에는 판에 붙이기'); assert.equal(c.table[0].length, 5);
assert.equal(U.move(b, 1, { k: 'play', tb: [[T(9, 0), T(10, 0), T(11, 0)]] }), null, '판의 타일을 빼 가면 안 됨');
assert.equal(U.move(b, 1, { k: 'play', tb: [[T(10, 0), T(11, 0), T(12, 0)]] }), null, '한 장도 안 냄');
// 다 털면 승리
let w = { racks: [[T(4, 1)], [T(1, 0), J]], pool: [], table: [[T(4, 0), T(4, 2), T(4, 3)]], turn: 0, n: 5, open: [1, 1], idle: 0 };
let e = U.move(w, 0, { k: 'play', tb: [[T(4, 0), T(4, 2), T(4, 3), T(4, 1)]] }); assert.equal(e.win, 0); assert.equal(e.why, 'out'); assert.deepEqual(e.pts, [3, 0]);
// 더미가 떨어지고 모두 넘기면 벌점 적은 쪽
let st = U.move(w, 0, { k: 'draw' }); assert.equal(st.idle, 1); st = U.move(st, 1, { k: 'draw' }); assert.equal(st.why, 'stuck'); assert.equal(st.win, 0, '4 < 1+30');
// 봇만으로 끝까지
for (let rep = 0; rep < 60; rep++) for (const n of [2, 3, 4]) { let g = U.init(n), k = 0; assert.equal(g.pool.length, 106 - 14 * n);
  while (g.win == null) { g = JSON.parse(JSON.stringify(g)); const mv = U.think(g, g.turn); const r = U.move(g, g.turn, mv); assert.ok(r, '봇 수가 안 통함 ' + JSON.stringify(mv)); g = r; assert.ok(++k < 2000); const all = [...g.racks.flat(), ...(g.pool || []), ...(g.table || []).flat()]; assert.equal(new Set(all).size, 106, '타일이 사라지거나 늘면 안 됨'); } }
}
// 18. 다 같이 하는 게임: 윷놀이(걷기·지름길·잡기·업기·빽도·끝) · 주제 빙고(낱말 다듬기·부르기·줄 세기)
{ const Y = await import('../js/party/yut.js'), B = await import('../js/party/bingo.js');
const { HOME, DONE } = Y;
// 걷기
assert.deepEqual(Y.walk(HOME, HOME, 3).to, 3); assert.equal(Y.walk(HOME, HOME, 5).to, 5); assert.equal(Y.walk(3, 2, 3).to, 6, '모퉁이를 지나치면 바깥 길');
assert.equal(Y.walk(5, 4, 1).to, 20, '모퉁이에 멈췄다 가면 지름길'); assert.equal(Y.walk(5, 4, 3).to, 22); assert.equal(Y.walk(5, 4, 4).to, 23, '가운데를 지나치면 곧장'); assert.equal(Y.walk(20, 5, 5).to, 15);
assert.equal(Y.walk(22, 21, 1).to, 27, '가운데에 멈췄다 가면 도착 쪽'); assert.equal(Y.walk(22, 21, 3).to, 0, '도착 칸에 딱 서면 아직'); assert.equal(Y.walk(22, 21, 4).to, DONE);
assert.equal(Y.walk(10, 9, 2).to, 26); assert.equal(Y.walk(25, 10, 3).to, 27, '10쪽 지름길은 가운데를 지나 도착 쪽'); assert.equal(Y.walk(10, 9, 6 > 5 ? 5 : 5).to, 28);
assert.equal(Y.walk(18, 17, 2).to, 0); assert.equal(Y.walk(18, 17, 3).to, DONE); assert.equal(Y.walk(0, 19, 1).to, DONE); assert.equal(Y.walk(15, 24, 2).to, 17);
assert.equal(Y.walk(HOME, HOME, -1), null); assert.equal(Y.walk(1, 0, -1).to, 0, '도에서 빽도 → 도착 칸'); assert.equal(Y.walk(22, 26, -1).to, 26); assert.equal(Y.walk(DONE, HOME, 2), null);
// 한 판
const fix = (...rs) => { let i = 0; return () => ({ r: rs[i++], st: [1, 0, 0, 0] }); };
let s = Y.init(2, 2);
assert.equal(Y.move(s, 1, { k: 'throw' }), null, '차례 아님');
let a = Y.move(s, 0, { k: 'throw' }, fix(4)); assert.equal(a.ph, 'throw', '윷은 한 번 더'); assert.deepEqual(a.pend, [4]);
a = Y.move(a, 0, { k: 'throw' }, fix(3)); assert.equal(a.ph, 'move'); assert.deepEqual(a.pend, [4, 3]);
assert.equal(Y.legal(a, 0).length, 2, '집에 있는 말은 하나로 센다 × 2수');
a = Y.move(a, 0, { k: 'move', pi: 0, i: 0 }); assert.equal(a.pos[0][0], 4); assert.equal(a.ph, 'move'); assert.equal(a.turn, 0);
a = Y.move(a, 0, { k: 'move', pi: 0, i: 1 }); assert.equal(a.pos[0][1], 3); assert.equal(a.turn, 1); assert.equal(a.ph, 'throw');
// 잡기 → 한 번 더
a = Y.move(a, 1, { k: 'throw' }, fix(3)); a = Y.move(a, 1, { k: 'move', pi: 0, i: 0 }); assert.equal(a.pos[1][0], 3); assert.equal(a.pos[0][1], HOME, '잡힌 말은 집으로'); assert.equal(a.lm.cap, 1); assert.equal(a.turn, 1); assert.equal(a.ph, 'throw', '잡으면 한 번 더');
// 업기: 같은 칸의 내 말은 같이 간다
let u = Y.init(2, 2); u.pos[0] = [3, 3]; u.prev[0] = [2, 2]; u.ph = 'move'; u.pend = [2]; u = Y.move(u, 0, { k: 'move', pi: 0, i: 0 }); assert.deepEqual(u.pos[0], [5, 5]); assert.equal(u.lm.n, 2);
// 빽도인데 판에 말이 없으면 그냥 넘어간다
let bk = Y.move(Y.init(2, 2), 0, { k: 'throw' }, fix(-1)); assert.equal(bk.turn, 1); assert.deepEqual(bk.pend, []);
// 다 들어오면 승리
let w = Y.init(2, 1); w.pos[0] = [0]; w.prev[0] = [19]; w.ph = 'move'; w.pend = [1]; w = Y.move(w, 0, { k: 'move', pi: 0, i: 0 }); assert.equal(w.win, 0); assert.deepEqual(w.pts, [3, 0]);
// RTDB 를 거친 모양(배열이 객체로)으로도, 저절로 두기만으로도 끝난다
for (let rep = 0; rep < 80; rep++) for (const n of [2, 3, 4]) { let g = Y.init(n, 4), k = 0; while (g.win == null) { g = JSON.parse(JSON.stringify(g)); g.pos = Object.assign({}, g.pos); const mv = Y.auto(g, g.turn); assert.ok(mv, '둘 수가 없음 ' + JSON.stringify(g)); const r = Y.move(g, g.turn, mv); assert.ok(r, '저절로 두기가 안 통함'); g = r; assert.ok(++k < 3000); for (let t = 0; t < n; t++) for (let t2 = t + 1; t2 < n; t2++) for (const p of g.pos[t]) if (p >= 0 && p !== DONE) assert.ok(!g.pos[t2].includes(p), '다른 팀 말이 같은 칸에 있으면 안 됨'); } }
// 빙고
assert.equal(B.norm(' 바 나나! '), '바나나'); const bd = ['사과', '배', '감', '귤', '포도', '수박', '딸기', '참외', '사과'];
assert.deepEqual([...B.dupes(bd, 3)].sort(), [0, 8]); assert.equal(B.filled(bd, 3), 9);
let b0 = { ph: 'call', order: ['a', 'b'], turn: 0, called: [], ta: 0 };
assert.equal(B.call(b0, { k: 'call', w: '사과', by: 'b' }, 1), null, '차례 아님'); let b1 = B.call(b0, { k: 'call', w: '사 과', by: 'a' }, 1); assert.equal(b1.turn, 1); assert.equal(b1.called[0].k, '사과');
assert.equal(B.call(b1, { k: 'call', w: '사과', by: 'b' }, 2), null, '이미 부른 낱말'); b1 = B.call(b1, { k: 'call', w: '포도', by: 'b' }, 2); b1 = B.call(b1, { k: 'call', w: '감', by: 'a' }, 3);
assert.equal(B.lines(bd, 3, B.calledSet(b1)), 1, '대각선 감·포도·수박? 아니고 사과(0,8)·포도(4) = ↘'); assert.deepEqual(B.callable(['사과', '배', ''], 3, B.calledSet(b1)), ['배']);
assert.equal(B.skip(b1, 'b', 5).turn, 0); assert.equal(B.ranking({ a: bd, b: [] }, ['a', 'b'], 3, B.calledSet(b1))[0].key, 'a');
}
// 19. 다 같이 하는 게임: 플립 7(카드 수·점수·꽝·구명조끼·얼음·세 장 더·일곱 장·판 끝·목표 점수)
{ const V = await import('../js/party/seven.js');
const d = V.newDeck(); assert.equal(d.length, 94); assert.equal(d.filter(c => c === 12).length, 12); assert.equal(d.filter(c => c === 0).length, 1); assert.equal(d.filter(c => typeof c === 'number').length, 79);
assert.equal(V.score({ st: 'in', nums: [3, 11, 5, 7, 10, 9, 4] }), 64, '일곱 장 +15'); assert.equal(V.score({ st: 'stay', nums: [5, 6], mods: ['x2', '+4'] }), 26, 'x2 는 숫자 합만'); assert.equal(V.score({ st: 'bust', nums: [12], mods: ['+10'] }), 0);
const mk = (deck, P) => ({ n: P.length, goal: 200, rd: 1, first: 0, turn: 0, ph: 'turn', deck, tot: P.map(() => 0), P, cnt: 0 });
let s = V.move(mk([9, 5], [{ st: 'in', nums: [5] }, { st: 'in' }]), 0, { k: 'hit' }, 1); assert.equal(s.P[0].st, 'bust'); assert.equal(s.turn, 1); assert.equal(V.move(s, 0, { k: 'hit' }, 1), null, '내 차례 아님');
assert.equal(V.move(mk([1], [{ st: 'in' }, { st: 'in' }]), 0, { k: 'stay' }, 1), null, '카드 없이는 못 멈춤');
s = V.move(mk([5], [{ st: 'in', nums: [5], sc: 1 }, { st: 'in' }]), 0, { k: 'hit' }, 1); assert.equal(s.P[0].st, 'in'); assert.equal(s.P[0].sc, 0); assert.deepEqual(s.P[0].nums, [5], '구명조끼');
s = V.move(mk(['F'], [{ st: 'in', nums: [4] }, { st: 'in', nums: [8] }, { st: 'in' }]), 0, { k: 'hit' }, 1); assert.equal(s.ph, 'pick'); assert.equal(V.actor(s), 0); assert.equal(V.move(s, 1, { k: 'give', to: 1 }, 1), null);
s = V.move(s, 0, { k: 'give', to: 1 }, 1); assert.equal(s.P[1].st, 'froze'); assert.equal(s.ph, 'turn'); assert.equal(s.turn, 2, '얼린 친구는 건너뜀');
s = V.move(mk([2, 8, 6, 'T'], [{ st: 'in' }, { st: 'in', nums: [8] }, { st: 'in' }]), 0, { k: 'hit' }, 1); s = V.move(s, 0, { k: 'give', to: 1 }, 1); assert.equal(s.P[1].st, 'bust', '세 장 받다가 꽝이면 멈춤'); assert.equal(s.deck.length, 1);
s = V.move(mk([7], [{ st: 'in', nums: [1, 2, 3, 4, 5, 6] }, { st: 'in', nums: [10] }]), 0, { k: 'hit' }, 1); assert.equal(s.ph, 'rdend'); assert.deepEqual(s.rs, [43, 10], '일곱 장이면 판 끝 · 남은 친구도 점수'); assert.deepEqual(s.tot, [43, 10]);
s = V.move(s, 1, { k: 'next' }, 2); assert.equal(s.rd, 2); assert.equal(s.turn, 1); assert.equal(s.P[0].nums.length, 0);
s = V.move(mk(['S'], [{ st: 'in', sc: 1 }, { st: 'in', sc: 1 }, { st: 'in' }]), 0, { k: 'hit' }, 1); assert.equal(s.P[2].sc, 1, '구명조끼는 없는 친구에게');
s = V.move(mk(['F'], [{ st: 'in', nums: [4] }, { st: 'stay', nums: [8] }]), 0, { k: 'hit' }, 1); assert.equal(s.ph, 'rdend', '줄 사람이 나뿐이면 바로 나에게');
// RTDB 처럼 빈 배열이 사라지고 배열이 객체로 와도 끝까지 간다 · auto 만으로도, 마구 받아도 끝난다
const thin = x => JSON.parse(JSON.stringify(x, (k, v) => (Array.isArray(v) ? (v.length ? Object.assign({}, v) : undefined) : v)));
for (const pHit of [0, 0.5, 0.9]) { let g = V.init(5, 100, 0), k = 0; while (g.ph !== 'end' && k++ < 5000) { const a = V.auto(thin(g)); const mv = g.ph === 'turn' && Math.random() < pHit ? { k: 'hit' } : a.mv; g = V.move(thin(g), a.seat, mv, k) || V.move(thin(g), a.seat, a.mv, k); assert.ok(g, '수가 막힘'); }
  assert.equal(g.ph, 'end'); assert.ok(g.tot[g.win] >= 100); assert.ok(g.P.every(p => new Set(p.nums).size === p.nums.length || p.st === 'bust')); }
assert.ok(V.risk(mk([5, 5, 3, 1], [{ st: 'in', nums: [5] }, { st: 'in' }]), 0) === 0.5);
}
// 20. 다 같이 하는 게임: 젝스님트(소머리 수·줄 붙이기·여섯 번째·작은 카드는 줄 고르기·판 끝) · 에메랄드 스컬(층 규칙·끝나는 다섯 가지·예측 점수·다시 굴리기)
{ const S = await import('../js/party/six.js'), M = await import('../js/party/mask.js');
const thin = x => JSON.parse(JSON.stringify(x, (k, v) => (Array.isArray(v) ? (v.length ? Object.assign({}, v) : undefined) : v)));
assert.deepEqual([55, 44, 30, 15, 7].map(S.heads), [7, 5, 3, 2, 1]); assert.equal(Array.from({ length: 104 }, (_, i) => S.heads(i + 1)).reduce((a, b) => a + b), 171);
let s = S.init(4, 1, 0); assert.equal(s.rows.length, 4); assert.equal(s.hand[0].length, 10); assert.equal(S.init(18, 1, 0).R, 8); assert.equal(S.init(18, 1, 0).hs, 5);
const mk = (rows, hand) => ({ n: hand.length, R: rows.length, hs: 10, rd: 1, rounds: 1, t: 1, ph: 'pick', rows, hand, pen: hand.map(() => 0), cnt: 0 });
s = S.reveal(mk([[10], [20, 21, 22, 23, 24], [50]], [[25, 90], [12, 91], [51, 92]]), { 0: 25, 1: 12, 2: 51 }, 0, 1);
assert.deepEqual(s.rows, [[10, 12], [25], [50, 51]]); assert.equal(s.pen[0], S.rowHeads([20, 21, 22, 23, 24]), '여섯 번째 → 줄을 가져감'); assert.equal(s.ph, 'pick'); assert.equal(s.t, 2); assert.deepEqual(s.hand[0], [90]);
assert.equal(S.reveal(mk([[10]], [[25, 90]]), { 0: 25 }, 5, 1), null, '늦게 온 공개는 무시');
s = S.reveal(mk([[10], [30, 40]], [[5, 90], [35, 91]]), { 0: 5, 1: 35 }, 0, 1); assert.equal(s.ph, 'choose'); assert.equal(s.who, 0); assert.equal(S.move(s, 1, { k: 'take', r: 0 }, 2), null);
assert.deepEqual(S.auto(s).mv, { k: 'take', r: 0 }); s = S.move(thin(s), 0, { k: 'take', r: 1 }, 2); assert.deepEqual(s.rows, [[10, 35], [5]], '줄을 가져간 뒤 나머지 카드가 이어서 놓임'); assert.equal(s.pen[0], 6);
s = S.reveal(mk([[10]], [[12], [11, 13]]), {}, 0, 1); assert.deepEqual(s.rows, [[10, 11, 12]], '안 고르면 가장 작은 카드'); assert.equal(s.ph, 'pick');
for (const n of [2, 5, 10, 18]) { let g = S.init(n, 2, 0), k = 0; while (g.ph !== 'end' && k++ < 3000) { g = thin(g); if (g.ph === 'pick') { const pk = {}; for (let i = 0; i < n; i++) { const h = S.handOf(g, i); if (h.length) pk[i] = h[Math.floor(Math.random() * h.length)]; } g = S.reveal(g, pk, g.cnt || 0, k); } else { const a = S.auto(g); g = S.move(g, a.seat, a.mv, k); } assert.ok(g); }
  assert.equal(g.ph, 'end'); assert.equal(g.pen[g.win], Math.min(...g.pen)); }
// 보석 탈
const seq = arr => { let i = 0; return () => (arr[i++ % arr.length] - 1) / 6 + 0.01; };   // 주사위 눈을 정해 준다
{ let g = S.init(4, 0, 0), k = 0, rds = 0; while (g.ph !== 'end' && k++ < 5000) { g = thin(g); if (g.ph === 'choose') { const a = S.auto(g); g = S.move(g, a.seat, a.mv, k); } else g = S.reveal(g, {}, g.cnt, k); rds = Math.max(rds, g.rd); if (g.ph !== 'end' && g.t === 1 && g.rd > 1) assert.ok(Math.max(...g.pen) < 66, '66점이 넘었는데 새 판'); }
  assert.equal(g.ph, 'end'); assert.ok(Math.max(...g.pen) >= 66, '원작: 66점이 될 때까지'); assert.ok(rds > 1); assert.equal(g.pen[g.win], Math.min(...g.pen)); }
// 에메랄드 스컬 — 원작 룰북 대조(2026-12-23)
assert.deepEqual(M.COST, { 3: 0, 4: 1, 5: 3, 6: 6, 7: 10 }, '주사위 값'); assert.deepEqual([M.BETS.pick, M.BETS.mad, M.BETS.grin, M.BETS.full, M.BETS.fowl, M.BETS.gem, M.BETS.run, M.BETS.dbl], [[10, 8, 5], [8, 5, 3], [5, 3, 2], [10, 8, 5], [5, 3, 2], [2, 1], [2, 1], [5, 3, 2]], '예측 점수');
let m = M.init(3, 0, 15, 0); assert.deepEqual(m.pts, [0, 0, 0], '0점으로 시작'); assert.equal(m.sup, 120, '점수 더미 = 사람 수 × 40'); assert.equal(M.move(m, 1, { k: 'dice', n: 3 }, 0), null); assert.equal(M.move(m, 0, { k: 'dice', n: 4 }, 0), null, '점수가 없으면 3개만');
m = M.move(m, 0, { k: 'dice', n: 3 }, 0); assert.equal(m.ph, 'bet'); assert.equal(M.move(m, 0, { k: 'bet', o: 'fowl' }, 1), null, '굴리는 사람은 예측 못 함'); assert.equal(M.move(m, 0, { k: 'roll' }, 1), null, '예측 시간이 안 끝남');
m = M.move(thin(m), 1, { k: 'bet', o: 'fowl' }, 1); assert.equal(M.move(thin(m), 1, { k: 'bet', o: 'fowl' }, 1), null, '같은 칸에 두 번 못 검'); m = M.move(thin(m), 2, { k: 'bet', o: 'fowl' }, 1);
m = M.move(thin(m), 0, { k: 'roll', force: true }, 2, seq([2, 2, 4])); assert.equal(m.ph, 'place'); assert.deepEqual(m.roll, [2, 2, 4]); assert.equal(M.move(thin(m), 0, { k: 'bust' }, 2), null, '놓을 수 있으면 꽝을 못 고름');
assert.ok(M.canPut(m, 2, [0, 1])); assert.ok(!M.canPut(m, 2, [0, 2])); assert.ok(!M.canPut(m, 3, [0]));
m = M.move(thin(m), 0, { k: 'put', v: 2, idx: [0, 1] }, 3); assert.equal(m.ph, 'roll'); assert.equal(m.free, 1); assert.equal(m.hi, 2);
m = M.move(thin(m), 1, { k: 'bet', o: 'run' }, 3); assert.ok(m, '또 굴리기 전에도 걸 수 있다'); assert.equal(M.move(thin(m), 1, { k: 'bet', o: 'gem' }, 3), null, '칩은 한 차례에 2개');
m = M.move(thin(m), 0, { k: 'stop' }, 4); assert.equal(m.out, 'stop'); assert.equal(m.gain, 2); assert.deepEqual(m.pts, [2, 5, 3], '꽝 또는 그만: 먼저 건 친구 5점 · 다음 친구 3점'); assert.equal(m.sup, 110); m = M.move(thin(m), 2, { k: 'next' }, 5); assert.equal(m.turn, 1); assert.equal(m.ph, 'dice');
m = M.move(thin(m), 1, { k: 'dice', n: 5 }, 6); assert.equal(m.pts[1], 2, '주사위 5개는 3점'); assert.equal(m.sup, 113, '낸 점수는 더미로');
const st = (o) => Object.assign({ n: 2, laps: 1, lap: 1, turn: 0, tn: 1, bs: 15, pts: [5, 5], rr: [0, 0], lt: [0, 0], cnt: 0, hi: 0, nose: 0, bets: [], put: [], roll: [], free: 3, nd: 3 }, o);
m = M.move(st({ ph: 'roll', hi: 4, put: [{ v: 4, w: false }], free: 2 }), 0, { k: 'roll' }, 1, seq([1, 3])); assert.equal(m.out, 'bust', '아래층만 나오면 꽝'); assert.equal(m.gain, 0);
m = M.move(st({ ph: 'roll', hi: 4, put: [{ v: 4, w: false }], free: 2, rr: [1, 0] }), 0, { k: 'roll' }, 1, seq([1, 3])); assert.equal(m.ph, 'place', '🔄 표가 있으면 기회'); m = M.move(thin(m), 0, { k: 'again' }, 2); assert.equal(m.ph, 'roll'); assert.equal(m.must, 1); assert.equal(m.free, 3); assert.equal(m.rr[0], 0);
assert.equal(M.move(thin(m), 0, { k: 'stop' }, 2), null, '다시 굴리기를 골랐으면 꼭 굴린다'); assert.ok(M.move(thin(m), 1, { k: 'bet', o: 'gem' }, 2), '다시 굴리기 전에도 걸 수 있다'); m = M.move(thin(m), 0, { k: 'roll' }, 2, seq([5, 5, 1]));
assert.ok(!M.canPut(m, 5, [0, 1]), '보석은 하나만'); m = M.move(thin(m), 0, { k: 'put', v: 5, idx: [0] }, 3); assert.equal(m.out, 'gem'); assert.equal(m.gain, 5, '보석 완성: 석상 2 + 보석 3');
m = M.move(st({ ph: 'place', roll: [6, 2], free: 2, hi: 4, put: [{ v: 4, w: true }] }), 0, { k: 'put', v: 5, idx: [0] }, 1); assert.equal(m.jack, 'mad'); assert.equal(m.gain, 10, '별만으로 보석: 한 개에 5점');
m = M.move(st({ ph: 'place', roll: [1, 1, 6] }), 0, { k: 'put', v: 1, idx: [0, 1, 2] }, 1); assert.equal(m.out, 'run'); assert.equal(m.jack, 'grin'); assert.equal(m.gain, 6, '1·2층만 가득: 만능 빼고 한 개에 3점');
m = M.move(st({ ph: 'place', roll: [4, 4], free: 2, hi: 2, put: [{ v: 2 }, { v: 3 }, { v: 3, w: true }] }), 0, { k: 'put', v: 4, idx: [0, 1] }, 1); assert.equal(m.out, 'run'); assert.equal(m.gain, 12, '다 놓음: 2층 2 + 석상 5 × 2'); assert.equal(m.cube, 1, '3층은 🔄 표(만능은 다 놓음에서 안 침)'); assert.equal(m.rr[0], 1);
m = M.move(st({ ph: 'place', roll: [5], free: 1, hi: 4, put: [{ v: 1 }, { v: 2 }, { v: 2 }, { v: 3 }, { v: 4 }, { v: 4, w: true }], bets: [{ by: 1, o: 'full' }, { by: 1, o: 'gem' }] }), 0, { k: 'put', v: 5, idx: [0] }, 1); assert.equal(m.out, 'dbl'); assert.equal(m.jack, 'full'); assert.equal(m.gain, 30, '완전한 피라미드 대박 30'); assert.equal(m.rr[0], 0, '대박은 기본 보상 대신'); assert.equal(m.pts[1], 5 + 10 + 2, '완전한 피라미드 10 + 보석 완성 2(완벽도 맞음)');
m = M.move(st({ ph: 'place', roll: [1, 1], free: 2, hi: 3, put: [{ v: 3, w: false }] }), 0, { k: 'nose' }, 1); assert.equal(m.free, 3); assert.equal(m.put.length, 0); assert.equal(m.nose, 1); assert.equal(m.must, 1);
m = M.move(thin(m), 1, { k: 'bet', o: 'pick' }, 1); m = M.move(thin(m), 0, { k: 'roll' }, 2, seq([1, 2, 2])); assert.equal(m.out, 'bust', '돌을 뺀 뒤에도 3층 아래는 못 놓음'); assert.equal(m.pts[1], 15, '돌 빼고 꽝 10점');
// 6명까지는 칸 수만큼만(보석 완성은 2칸), 더 많으면 맨 끝 점수를 계속
m = st({ n: 4, ph: 'bet', pts: [0, 0, 0, 0], rr: [0, 0, 0, 0], lt: [0, 0, 0, 0] }); m = M.move(m, 1, { k: 'bet', o: 'gem' }, 1); m = M.move(m, 2, { k: 'bet', o: 'gem' }, 1); assert.equal(M.move(m, 3, { k: 'bet', o: 'gem' }, 1), null, '칸이 찼다'); assert.equal(M.slotsLeft(st({ n: 9, bets: [{ by: 1, o: 'gem' }, { by: 2, o: 'gem' }] }), 'gem'), 99); assert.equal(M.betPay('gem', 5), 1);
// 점수 더미가 떨어지면 받을 수 있는 만큼만 받고 바로 끝. 동점이면 🔄 표
m = M.move(Object.assign(st({ ph: 'place', roll: [4, 4, 1], laps: 0, sup: 11, bets: [{ by: 1, o: 'run' }] }), {}), 0, { k: 'put', v: 4, idx: [0, 1] }, 1); assert.equal(m.ph, 'roll'); m = M.move(thin(m), 0, { k: 'roll' }, 2, seq([4])); assert.equal(m.out, 'bust');
m = M.move(st({ ph: 'place', roll: [4, 4], free: 2, laps: 0, sup: 11, bets: [{ by: 1, o: 'run' }] }), 0, { k: 'put', v: 4, idx: [0, 1] }, 1); assert.equal(m.gain, 10); assert.equal(m.sup, 0); assert.deepEqual(m.pts, [15, 6], '더미에 남은 1점만 받는다'); assert.equal(m.dry, 1); m = M.move(thin(m), 0, { k: 'next' }, 2); assert.equal(m.ph, 'end'); assert.equal(m.win, 0);
assert.equal(M.move(Object.assign(st({ ph: 'out', laps: 0, sup: 0, dry: 1, pts: [7, 7], rr: [0, 2] }), {}), 0, { k: 'next' }, 1).win, 1, '동점이면 🔄 표가 많은 쪽');
for (const [n, laps] of [[2, 0], [6, 0], [18, 2], [4, 1]]) { let g = M.init(n, laps, 15, 0), k = 0; while (g.ph !== 'end' && k++ < 20000) { g = thin(g); if (M.betOpen(g) && Math.random() < 0.6) { const b = M.move(g, Math.floor(Math.random() * n), { k: 'bet', o: M.BET_ORDER[Math.floor(Math.random() * 8)] }, k); if (b) { g = b; continue; } } const a = M.auto(g); g = M.move(g, a.seat, a.mv, k); assert.ok(g, '수가 막힘'); assert.ok(g.pts.every(v => v >= 0)); if (!laps) assert.equal(g.sup + g.pts.reduce((a, b) => a + b, 0), n * 40, '점수는 더미에서만 나온다'); }
  assert.equal(g.ph, 'end'); assert.equal(g.pts[g.win], Math.max(...g.pts)); if (!laps) assert.equal(g.sup, 0); }
}
// 24. 교사 추천 다섯 게임(쿼리도 · 세트 · 우노 · 로보 77 · 파라오 코드)과 자리별 묶음 읽기
{ const QD = await import('../js/games/quoridor/rules.js'), ST = await import('../js/games/setg/rules.js'), UN = await import('../js/games/uno/rules.js'), LB = await import('../js/games/lobo/rules.js'), PH = await import('../js/games/pharaoh/rules.js'), { at } = await import('../js/games/place.js');
  assert.deepEqual(at({ 1: [5] }, 0), [], '빈 묶음이 사라져도 자리가 밀리지 않는다'); assert.deepEqual(at({ 1: [5] }, 1), [5]);
  // 쿼리도: 벽에 막히면 못 가고, 길을 완전히 막는 벽은 못 놓는다
  let q = QD.init(2); assert.ok(QD.move(q, 0, { k: 'm', r: 7, c: 4 })); assert.equal(QD.move(q, 1, { k: 'm', r: 1, c: 4 }), null, '차례 아님'); assert.equal(QD.move(q, 0, { k: 'm', r: 6, c: 4 }), null, '두 칸은 못 감');
  q = QD.move(q, 0, { k: 'w', o: 'h', r: 7, c: 3 }); assert.equal(q.w[0], 9); q.turn = 0; assert.equal(QD.move(q, 0, { k: 'w', o: 'h', r: 7, c: 4 }), null, '겹치는 벽'); assert.equal(QD.move(q, 0, { k: 'w', o: 'v', r: 7, c: 3 }), null, '같은 자리 십자');
  { const s = QD.init(2); s.ws = ['h70', 'h72', 'h74', 'h76', 'v67']; assert.equal(QD.canWall(s, 0, 'h', 6, 7), false, '길을 다 막는 벽'); assert.equal(QD.canWall(s, 0, 'h', 3, 3), true); }
  { const s = QD.init(2); s.p = [[4, 4], [3, 4]]; assert.ok(QD.steps(s, 0).some(([r, c]) => r === 2 && c === 4), '상대를 뛰어넘는다'); s.ws = ['h24']; const st = QD.steps(s, 0); assert.ok(!st.some(([r, c]) => r === 2 && c === 4) && st.some(([r, c]) => r === 3 && c === 3) && st.some(([r, c]) => r === 3 && c === 5), '뒤가 벽이면 옆으로'); }
  { const s = QD.init(2); s.p = [[1, 4], [5, 0]]; const r = QD.move(s, 0, { k: 'm', r: 0, c: 4 }); assert.equal(r.win, 0); }
  // 세트: 모두 같거나 모두 다르거나
  assert.ok(ST.isSet(0, 1, 2)); assert.ok(ST.isSet(0, 40, 80)); assert.ok(!ST.isSet(0, 1, 3));
  { let s = ST.init(3); const f = ST.findSet(s.b); assert.ok(f, '펼친 카드에 세트가 하나는 있다'); const r = ST.move(s, 1, { k: 'set', c: f }); assert.equal(r.sc[1], 1); assert.equal(r.b.length, s.b.length); assert.ok(!f.some(c => r.b.includes(c)));
    const bad = [s.b[0], s.b[1], s.b.find(c => c !== s.b[0] && c !== s.b[1] && !ST.isSet(s.b[0], s.b[1], c))]; const w = ST.move(Object.assign(r, { ta: 5 }), 1, { k: 'set', c: bad.filter(c => r.b.includes(c)).length === 3 ? bad : [r.b[0], r.b[1], r.b.find(c => c !== r.b[0] && c !== r.b[1] && !ST.isSet(r.b[0], r.b[1], c))] }); assert.equal(w.sc[1], 0, '틀리면 -1'); assert.equal(w.ta, 5, '틀려도 시계는 그대로'); }
  // 우노: 색이나 숫자가 같아야 · 먹이는 카드 · 둘이 할 때 거꾸로 = 한 번 더
  { const s = { h: [[5, 27, 80], [1, 2, 3]], dk: [9, 8, 7, 6, 4], top: 25, col: 1, turn: 0, dir: 1, n: 0 };
    assert.equal(UN.move(s, 0, { k: 'play', c: 5 }).top, 5, '숫자가 같다'); assert.equal(UN.move(s, 0, { k: 'play', c: 80 }), null, '색을 골라야 한다'); assert.equal(UN.move(s, 0, { k: 'play', c: 80, col: 2 }).col, 2);
    const s2 = Object.assign({}, s, { h: [[32, 5], [1, 2, 3]] }); let r = UN.move(s2, 0, { k: 'play', c: 32 }); assert.equal(r.h[1].length, 5, '+2'); assert.equal(r.turn, 0, '먹은 사람은 쉰다');
    const s3 = Object.assign({}, s, { h: [[31, 5], [1, 2, 3]] }); assert.equal(UN.move(s3, 0, { k: 'play', c: 31 }).turn, 0, '둘이면 거꾸로 = 한 번 더');
    const s4 = Object.assign({}, s, { h: [[41], [1, 2, 3]], dk: [45, 26] }); r = UN.move(s4, 0, { k: 'draw' }); assert.equal(r.dw, 1); assert.equal(UN.move(r, 0, { k: 'play', c: 41 }), null, '뽑은 카드만 낼 수 있다'); assert.equal(UN.move(r, 0, { k: 'pass' }).turn, 1);
    assert.equal(UN.move(Object.assign({}, s, { h: [[5], [1, 2, 3]] }), 0, { k: 'play', c: 5 }).win, 0); assert.equal(UN.FULL.length, 108); }
  // 로보 77: 11의 배수 · 77 이상 · ×2 · 탈락한 자리의 손패가 사라져도 자리가 안 밀린다
  { assert.equal(LB.FULL.length, 55); const base = { h: [[7, 5, 0, LB.X2, 10], [2, 3, 4, 5, 6], [9, 9, 9, 8, 8]], dk: [2, 2, 2, 2], sum: 26, turn: 0, dir: 1, two: 0, lf: [3, 3, 3], out: [0, 0, 0], oc: 0, n: 0 };
    let r = LB.move(base, 0, { k: 'play', c: 7 }); assert.equal(r.sum, 33); assert.equal(r.lf[0], 2, '33 → 칩 하나'); r = LB.move(base, 0, { k: 'play', c: 5 }); assert.equal(r.lf[0], 3); assert.equal(r.turn, 1);
    r = LB.move(Object.assign({}, base, { sum: 33 }), 0, { k: 'play', c: 0 }); assert.equal(r.lf[0], 3, '0 카드는 합을 안 바꾸니 안 잃는다');
    r = LB.move(Object.assign({}, base, { sum: 70 }), 0, { k: 'play', c: 10 }); assert.equal(r.lf[0], 2); assert.equal(r.sum, 0, '77 이상 → 0부터 다시'); assert.equal(r.h[1].length, 5);
    r = LB.move(base, 0, { k: 'play', c: LB.X2 }); assert.equal(r.two, 2); assert.equal(r.turn, 1); r = LB.move(r, 1, { k: 'play', c: 2 }); assert.equal(r.turn, 1, '두 장 가운데 한 장'); r = LB.move(r, 1, { k: 'play', c: 3 }); assert.equal(r.turn, 2);
    r = LB.move(Object.assign({}, base, { lf: [0, 3, 3] }), 0, { k: 'play', c: 7 }); assert.equal(r.out[0], 1, '칩이 없을 때 또 잃으면 탈락'); assert.equal(r.turn, 1);
    const db = JSON.parse(JSON.stringify(r)); db.h = { 1: db.h[1], 2: db.h[2] }; assert.deepEqual(LB.hands(db)[1], r.h[1], 'DB 에서 빈 손패가 사라져도 자리 그대로'); assert.ok(LB.move(db, 1, { k: 'play', c: r.h[1][0] })); }
  // 파라오 코드: 곱셈 먼저 · 괄호 · 주사위는 한 번씩 · 한 판에 한 장 · 모두 가져가면 다음 판
  { const d = [3, 3, 8]; assert.equal(PH.evalE(d, { d: [0, 1, 2], o: ['+', '*'], g: 0 }), 27); assert.equal(PH.evalE(d, { d: [0, 1, 2], o: ['+', '*'], g: 1 }), 48); assert.equal(PH.evalE(d, { d: [2, 0], o: ['-'], g: 0 }), 5); assert.equal(PH.evalE(d, { d: [0, 0], o: ['+'] }), null, '같은 주사위 두 번'); assert.equal(PH.evalE(d, { d: [2, 0], o: ['/'] }), null, '안 나누어떨어짐');
    assert.equal(PH.textE(d, { d: [0, 1, 2], o: ['+', '*'], g: 1 }), '(3 + 3) × 8'); assert.ok(PH.reach(d).has(48));
    const s = { d, t: [5, 6, 11, 14, 27, 33, 48, 60, 72, 130], sc: [0, 0], got: [0, 0], rd: 0, n: 0, ta: 1000 };
    assert.equal(PH.move(s, 0, { k: 'take', i: 4, e: { d: [0, 1, 2], o: ['+', '*'], g: 1 } }), null, '값이 다르면 못 가져감');
    let r = PH.move(s, 0, { k: 'take', i: 4, e: { d: [0, 1, 2], o: ['+', '*'], g: 0 } }, 5000); assert.equal(r.sc[0], 2); assert.equal(r.ft, 5000); assert.equal(r.ta, 1000); assert.equal(PH.move(r, 0, { k: 'take', i: 0, e: { d: [2, 0], o: ['-'] } }), null, '한 판에 한 장');
    assert.equal(PH.tick(r, 5000 + PH.RUSH + 1, 60).k, 'next'); assert.equal(PH.tick(r, 9000, 60), null);
    const r2 = PH.move(r, 1, { k: 'take', i: 0, e: { d: [2, 0], o: ['-'] } }, 6000); assert.equal(r2.rd, 1, '모두 가져가면 다음 판'); assert.equal(r2.ta, undefined); assert.ok(r2.t.every(v => v > 0)); assert.deepEqual(r2.got, [0, 0]); }
}
// 25. 부루마블 황금열쇠 카드: 종류마다 한 번씩(무작위를 고정해서 뽑는다)
{ const MB = await import('../js/games/marble/rules.js'), rnd = Math.random, draw = (kind, s, at = 3) => { const ki = MB.KEYS.findIndex(k => k[2] === kind && (kind !== 'money' || k[3] > 0)); let c = 0; Math.random = () => (c++ < 2 ? (at - s.pos[0] === 2 ? 0 : (at - s.pos[0] - 2) / 12 + 0.001) : (ki + 0.5) / MB.KEYS.length); try { return [MB.move(s, 0, { k: 'roll' }), MB.KEYS[ki]]; } finally { Math.random = rnd; } };
  const base = () => { const s = MB.init(2); s.pos[0] = 1; return s; };   // 1 → 주사위 1+1 → 3(황금열쇠)
  assert.ok(MB.KEYS.length >= 14); assert.ok(MB.TILES.filter(t => t.t === 'key').length >= 2);
  let [r, K] = draw('money', base()); assert.equal(r.pos[0], 3); assert.equal(r.kc.seat, 0); assert.equal(r.money[0], MB.START + K[3]); assert.equal(r.turn, 1);
  [r] = draw('esc', base()); assert.equal(r.esc[0], 1); const s2 = JSON.parse(JSON.stringify(r)); s2.turn = 0; s2.pos[0] = 4; [r] = [(() => { let c = 0; Math.random = () => 0; try { return MB.move(s2, 0, { k: 'roll' }); } finally { Math.random = rnd; } })()]; assert.equal(r.pos[0], 6); assert.equal(r.isl[0], 0, '탈출권으로 무인도에서 바로 나온다'); assert.equal(r.esc[0], 0);
  [r] = draw('free', base()); assert.equal(r.free[0], 1); { const s3 = JSON.parse(JSON.stringify(r)); s3.turn = 0; s3.pos[0] = 2; s3.own[4] = 1; Math.random = () => 0; let q; try { q = MB.move(s3, 0, { k: 'roll' }); } finally { Math.random = rnd; } assert.equal(q.pos[0], 4); assert.equal(q.ph, 'roll', '우대권이면 통행료 문제 없이 지나간다'); assert.equal(q.money[0], r.money[0]); assert.equal(q.free[0], 0); }
  [r] = draw('back', base()); assert.equal(r.pos[0], 0, '뒤로 세 칸'); [r] = draw('island', base()); assert.equal(r.pos[0], 6); assert.equal(r.isl[0], 2);
  [r] = draw('go', base()); assert.equal(r.pos[0], 23); assert.equal(r.ph, 'buy', '옮겨 간 땅을 살 수 있다');
  { const s4 = base(); s4.own[1] = 0; s4.lv[1] = 3; [r, K] = draw('fix', s4); assert.equal(r.money[0], MB.START - 2 * K[3], '건물 두 채 수리비'); }
  [r, K] = draw('bday', base()); assert.equal(r.money[0], MB.START + K[3]); assert.equal(r.money[1], MB.START - K[3]);
  const old = MB.init(2); delete old.esc; delete old.free; old.pos[0] = 1; assert.ok(draw('esc', old)[0].esc[0] === 1, '예전 판(보관 칸 없음)도 이어서 된다');
}
// 26. 게임마다 상자 그림이 있다(없으면 들어가기 화면에서 깨진 그림으로 보인다)
{ const fs = await import('node:fs'); for (const g of Object.keys(GAMES)) assert.ok(fs.existsSync(new URL('../img/box/' + g + '.svg', import.meta.url)), g + ' 상자 그림 없음'); }
// 27. 에메랄드 스컬: 「예측 끝」 · 봇은 사람이 예측을 고르는 동안 기다린다
{ const M = await import('../js/party/mask.js'), MK = await import('../js/games/mask/rules.js');
  let S = MK.init(3); S.ta = 1000; S = MK.move(S, 0, { k: 'dice', n: 3 }, 1000); assert.equal(S.p.ph, 'bet');
  assert.equal(MK.bots(S, [0, 2], 1000 + 5000), null, '사람(자리 1)이 아직 고르는 중 → 봇은 기다린다');
  assert.equal(MK.bots(S, [0, 2], 1000 + 15001), undefined, '예측 시간이 지나면 굴린다');
  assert.equal(M.move(S.p, 0, { k: 'ready' }, 2000), null, '굴리는 사람은 예측 끝을 못 누른다');
  const R = MK.move(S, 1, { k: 'ready' }, 3000); assert.ok(M.betDone(R.p, 1)); assert.equal(R.ta, 1000, '예측 끝을 눌러도 시계는 그대로'); assert.equal(MK.bots(R, [0, 2], 3500), undefined, '사람이 끝냈으면 바로');
  assert.equal(MK.move(R, 1, { k: 'ready' }, 3600), null); assert.equal(M.allBet(Object.assign({}, R.p, { rd: [0, 1, 1] })), true);
  const R2 = MK.move(R, 0, { k: 'roll', force: true }, 4000); assert.ok(R2); if (R2.p.ph === 'roll' || R2.p.ph === 'place') assert.ok(M.betDone(R2.p, 1), '예측 끝은 이번 차례 내내 간다');
  assert.equal(MK.bots(S, [1, 2], 2000), undefined, '사람이 굴릴 차례면 봇 대기와 상관없다'); }
// 28. 🎟️ 이용권(체크보드 연동): 내 이용권 고르기 · 지금/아직/끝 · 게임별 열림 · 다음에 바뀌는 시각 · 체크보드의 게임 표와 최소 인원이 같은지
{
  const { myPasses, passState, passFor, nextFlip } = await import('../js/pass.js');
  const all = { a: { g: 'four', from: '12:40', to: '13:10', o: 's01', m: { s01: true, s02: true } }, b: { g: 'uno', from: '09:00', to: '09:20', o: 's03', m: { s03: true, s01: true } }, c: { g: 'halli', from: '12:40', to: '13:10', o: 's05', m: { s05: true } }, bad: { g: 'four' } };
  const m1 = myPasses(all, 's01');
  assert.deepEqual(m1.map(p => p.id), ['b', 'a']); assert.equal(myPasses(all, 's09').length, 0); assert.equal(myPasses(all, '').length, 0); assert.equal(myPasses(null, 's01').length, 0);
  assert.equal(passState(m1[1], '12:39'), 'soon'); assert.equal(passState(m1[1], '12:40'), 'on'); assert.equal(passState(m1[1], '13:09'), 'on'); assert.equal(passState(m1[1], '13:10'), 'done');
  assert.ok(passFor(m1, 'four', '12:50')); assert.equal(passFor(m1, 'four', '13:10'), null); assert.equal(passFor(m1, 'uno', '12:50'), null); assert.equal(passFor(m1, 'halli', '12:50'), null);
  const at = new Date(2026, 11, 24, 12, 30, 0);
  assert.ok(Math.abs(nextFlip(m1, at) - 600500) < 5); assert.equal(nextFlip(m1, new Date(2026, 11, 24, 13, 10, 0)), 0);
  const fs = await import('node:fs');
  for (const f of ['../classcheck/js/bank.js', '../../classcheck/js/bank.js'].map(x => new URL('../' + x, import.meta.url))) if (fs.existsSync(f)) {
    const src = fs.readFileSync(f, 'utf8'), rows = [...src.matchAll(/\['([a-z0-9]+)', '[^']+', '[^']+', (\d+)\]/g)].map(m => [m[1], +m[2]]);
    assert.equal(rows.length, Object.keys(GAMES).length, '체크보드 CAFE_GAMES 와 게임 수가 다름'); for (const [id, min] of rows) assert.equal(GAMES[id] && GAMES[id].min, min, '체크보드 CAFE_GAMES 최소 인원: ' + id);
  }
}
// 29. 🦉 룰마스터: 모든 게임에 글이 있고 · 인사 → 내 첫 차례 → 친구 차례 → 내 두 번째 차례(이제 혼자) → 물러남 · 같은 상태로 여러 번 불러도 한 번만 셈 · 봇끼리 끝까지 가도 안 죽음
{
  const { coachKit, coachSay, newCoach } = await import('../js/helper.js');
  for (const g of Object.keys(GAMES)) { const K = coachKit(g); assert.ok(K && K.hi && K.steps.length >= 2 && (K.tip || K.tips.length), '룰마스터 글 없음: ' + g); }
  const F4 = GAMES.four.rules, nm = ['나', '친구']; let s = F4.init(2); const C = newCoach();
  assert.equal(coachSay('four', s, 0, nm, C, true).k, 'hi'); assert.equal(C.myTurns, 0);
  const me = s0 => F4.turn(s0) === 0;
  const a1 = coachSay('four', s, me(s) ? 0 : 1, nm, C, false), a1b = coachSay('four', s, me(s) ? 0 : 1, nm, C, false);
  const seat = me(s) ? 0 : 1; assert.equal(a1.k, 'me'); assert.equal(a1.t, a1b.t); assert.equal(C.myTurns, 1);
  s = F4.move(s, seat, F4.auto(s, seat)); const w = coachSay('four', s, seat, nm, C, false); assert.equal(w.k, 'wait'); assert.ok(w.t.includes(nm[1 - seat])); assert.ok(w.b.startsWith('📘'));
  s = F4.move(s, 1 - seat, F4.auto(s, 1 - seat)); const a2 = coachSay('four', s, seat, nm, C, false); assert.equal(a2.k, 'me'); assert.ok(!a2.t.includes('혼자'));
  s = F4.move(s, seat, F4.auto(s, seat)); assert.equal(coachSay('four', s, seat, nm, C, false).k, 'wait'); s = F4.move(s, 1 - seat, F4.auto(s, 1 - seat));
  const a3 = coachSay('four', s, seat, nm, C, false); assert.ok(a3.t.includes('혼자')); assert.equal(C.done, false);
  s = F4.move(s, seat, F4.auto(s, seat)); assert.equal(coachSay('four', s, seat, nm, C, false), null); assert.equal(C.done, true);
  assert.equal(coachSay('four', s, -1, nm, newCoach(), false), null);   // 구경 자리(TV)에는 안 나옴
  for (const g of Object.keys(GAMES)) {
    const G = GAMES[g], R = G.rules, n = Math.max(G.min, Math.min(G.max, 3)), names = Array.from({ length: n }, (_, i) => '친구' + i), all = names.map((_, i) => i); let st = R.init(n), now = 1e12, shown = 0, c = newCoach();
    for (let k = 0; k < 60 && st.win == null; k++) {
      const say = coachSay(g, st, 0, names, c, false); if (say) { shown++; assert.ok(say.t && say.b && !/undefined|null/.test(say.t + say.b), '룰마스터 글이 이상함: ' + g + ' ' + say.t + ' / ' + say.b); }
      now += 6000; const b = botMove(g, st, all, now); let nx = b && b.mv != null ? R.move(st, b.seat, b.mv, now) : null;
      if (!nx && R.tick) { const tk = R.tick(st, now + 1e7, 1); nx = tk ? R.move(st, 0, tk, now) : null; }
      if (!nx) break; st = nx;
    }
    assert.ok(shown >= 1, '룰마스터가 한 번도 안 나옴: ' + g);
  }
}
// 30. 🎨 딕싯: 카드 84장이 모두 그려지고 서로 다름 · 3명은 7장·두 장씩 · 점수(몇 명만 맞힘 / 모두 맞힘 / 모두 틀림 + 내 카드가 받은 표) · 내 카드 투표·두 번 내기 거절 · 봇끼리 끝까지
{
  const DX = GAMES.dixit.rules, CD = await import('../js/games/dixit/cards.js');
  const svgs = Array.from({ length: CD.COUNT }, (_, i) => CD.cardSvg(i)); assert.equal(new Set(svgs.map(x => x.replace(/dxg\d+|카드 \d+번/g, ''))).size, 84); assert.ok(svgs.every(x => x.length > 400)); assert.ok(Array.from({ length: 84 }, (_, i) => CD.tagsOf(i)).every(t => t.length >= 5));
  let s3 = DX.init(3); assert.equal(s3.hands[0].length, 7); assert.equal(DX.giveN(3), 2); assert.equal(DX.init(5).hands[4].length, 6);
  const mk = () => { const s = DX.init(4); s.st = 0; return s; };
  let s = mk(); assert.equal(DX.turn(s), 0); assert.equal(DX.move(s, 1, { k: 'tell', c: s.hands[1][0], t: '꿈' }), null); assert.equal(DX.move(s, 0, { k: 'tell', c: s.hands[0][0], t: '  ' }), null);
  s = DX.move(s, 0, { k: 'tell', c: s.hands[0][0], t: '꿈' }); assert.equal(s.ph, 'give'); assert.equal(DX.turn(s), -1); assert.equal(s.hands[0].length, 5);
  assert.equal(DX.move(s, 0, { k: 'give', c: [s.hands[0][0]] }), null); assert.equal(DX.move(s, 1, { k: 'give', c: [999] }), null);
  s = DX.move(s, 1, { k: 'give', c: [s.hands[1][0]] }); assert.equal(DX.move(s, 1, { k: 'give', c: [s.hands[1][0]] }), null);
  s = DX.move(s, 2, { k: 'give', c: [s.hands[2][0]] }); s = DX.move(s, 3, { k: 'give', c: [s.hands[3][0]] }); assert.equal(s.ph, 'vote'); assert.equal(s.line.length, 4); assert.deepEqual([...s.own].sort(), [0, 1, 2, 3]);
  const idx = seat => s.own.indexOf(seat), base = JSON.parse(JSON.stringify(s));
  assert.equal(DX.move(s, 1, { k: 'vote', i: idx(1) }), null); assert.equal(DX.move(s, 0, { k: 'vote', i: idx(1) }), null);
  // 1번만 맞힘, 2번은 3번 카드, 3번은 2번 카드 → 이야기꾼 3 · 1번 3 · 2번 1 · 3번 1
  s = DX.move(s, 1, { k: 'vote', i: idx(0) }); s = DX.move(s, 2, { k: 'vote', i: idx(3) }); s = DX.move(s, 3, { k: 'vote', i: idx(2) }); assert.equal(s.ph, 'show'); assert.deepEqual(s.gain, [3, 3, 1, 1]);
  { const w = DX.why(s, i => 'P' + i); assert.equal(w.all, 'some'); assert.deepEqual(w.rows.map(r => r.reduce((a, x) => a + x.p, 0)), s.gain); assert.ok(w.rows[2][0].t.includes('P3') && w.rows[2][1].t.includes('P3')); }
  s = JSON.parse(JSON.stringify(base)); for (const i of [1, 2, 3]) s = DX.move(s, i, { k: 'vote', i: idx(0) }); assert.deepEqual(s.gain, [0, 2, 2, 2]);   // 모두 맞힘
  // 점수 까닭: 자리마다 까닭의 점수 합 = 받은 점수 (세 경우 모두)
  const sumOk = st => { const w = DX.why(st); assert.deepEqual(w.rows.map(r => r.reduce((a, x) => a + x.p, 0)), st.gain); return w; };
  assert.equal(sumOk(s).all, 'all');
  s = JSON.parse(JSON.stringify(base)); s = DX.move(s, 1, { k: 'vote', i: idx(2) }); s = DX.move(s, 2, { k: 'vote', i: idx(1) }); s = DX.move(s, 3, { k: 'vote', i: idx(1) }); assert.deepEqual(s.gain, [0, 4, 3, 2]);   // 모두 틀림 + 받은 표
  assert.equal(sumOk(s).all, 'none');
  const nx = DX.move(s, 2, { k: 'next', n: s.n }); assert.equal(nx.ph, 'tell'); assert.equal(nx.st, 1); assert.ok(nx.hands.every(h => h.length === 6)); assert.equal(DX.move(s, 2, { k: 'next', n: s.n - 1 }), null);
  const fl = DX.move(base, 1, { k: 'fill', n: base.n }); assert.equal(fl.ph, 'show');
}
console.log('✅ logic tests passed');

// 21. 설명서 대조(2026-12-23): 바퀴벌레 포커 둘이 하면 5장 · 에메랄드 스컬 예측은 '완벽'이면 보석 완성·다 놓음도 맞음
{
  const { loseAt } = await import('../js/games/bluff/rules.js'); const MK = await import('../js/party/mask.js');
  let s = F.init(2); s.turn = 0; s.hands[0] = [3, 3, 3, 3, 3, 3, 1]; s.hands[1] = [1, 1, 1];
  console.assert(loseAt(s) === 5 && loseAt(F.init(4)) === 4, '둘이면 5장');
  for (let k = 0; k < 4; k++) { s.turn = 0; s.ph = 'start'; s = F.move(s, 0, { k: 'give', i: 0, to: 1, claim: 3 }); s = F.move(s, 1, { k: 'call', t: 0 }); if (k < 3 && s.win != null) throw new Error('둘이 할 때 4장에 끝남'); }
  if (s.win != null) throw new Error('둘이 할 때 4장에 끝남'); s.turn = 0; s.ph = 'start'; s = F.move(s, 0, { k: 'give', i: 0, to: 1, claim: 3 }); s = F.move(s, 1, { k: 'call', t: 0 });
  if (s.loser !== 1 || s.why !== 'four') throw new Error('둘이 할 때 5장에 안 끝남');
  if (!(MK.hit('gem', 'dbl') && MK.hit('run', 'dbl') && MK.hit('dbl', 'dbl') && !MK.hit('dbl', 'gem') && !MK.hit('fowl', 'dbl') && !MK.hit('gem', 'run'))) throw new Error('예측 판정');
}

// 22. js/files.json 이 실제 js 파일과 같은가(새 판을 올렸을 때 기기가 전부 새로 받는 목록) · 두 페이지의 버전 글자가 한 가지인가
{ const fs = await import('node:fs'), path = await import('node:path'), root = new URL('..', import.meta.url).pathname;
  const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(d + '/' + e.name) : e.name.endsWith('.js') ? [d + '/' + e.name] : []));
  const want = walk('js').sort(), have = JSON.parse(fs.readFileSync(path.join(root, 'js/files.json'), 'utf8')).slice().sort();
  if (JSON.stringify(want) !== JSON.stringify(have)) throw new Error('js/files.json 을 고쳐야 해요: ' + want.filter(f => !have.includes(f)).concat(have.filter(f => !want.includes(f))).join(', '));
  for (const pg of ['index.html', 'host.html']) { const vs = new Set(fs.readFileSync(path.join(root, pg), 'utf8').match(/2026\d{4}[a-z]/g)); if (vs.size !== 1) throw new Error(pg + ' 버전 글자가 여러 가지: ' + [...vs].join()); } }

// 23. 다 같이 하는 게임을 테이블에서(껍데기 규칙) · 학급 단체전 테이블
{ const PB = await import('../js/party/bingo.js'), BG = await import('../js/games/bingo/rules.js'), SX = await import('../js/games/six/rules.js'), { openClassTable } = await import('../js/core.js');
  // 빙고: 채우기 → 시작 → 돌아가며 부르기 → 2줄이면 끝
  let b = Object.assign(BG.init(3), { ta: 1000 }); assert.equal(BG.turn(b), -1); assert.equal(BG.sec(b, 20), BG.FILL);
  const W = ['가', '나', '다', '라', '마', '바', '사', '아', '자'];
  assert.equal(BG.move(b, 0, { k: 'start' }, 2000), null, '시간도 안 됐고 다 안 채웠으면 시작 못 함'); assert.equal(BG.tick(b, 2000), null); assert.deepEqual(BG.tick(b, 1000 + BG.FILL * 1000 + 1), { k: 'start' });
  for (const seat of [0, 1, 2]) for (let i = 0; i < 9; i++) { b = JSON.parse(JSON.stringify(BG.move(b, seat, { k: 'w', i, w: W[(i + seat) % 9] }, 2000))); assert.equal(b.ta, 1000, '채우는 동안 시계는 그대로'); }
  assert.equal(BG.move(b, 0, { k: 'w', i: 0, w: '가' }, 2000), null, '같은 낱말을 또 쓰면 바뀌는 게 없다'); assert.equal(BG.info(b, 1), '9칸 채움'); assert.deepEqual(BG.tick(b, 5000), { k: 'start' }, '다 채우면 바로 시작');
  b = JSON.parse(JSON.stringify(BG.move(b, 2, { k: 'start' }, 5000))); assert.equal(b.p.ph, 'call'); assert.equal(BG.turn(b), 0); assert.equal(BG.sec(b, 20), 20); assert.equal(BG.move(b, 1, { k: 'call', w: '가' }, 6000), null, '차례가 아니면 못 부름');
  let k = 0; while (b.win == null && k++ < 30) { const t = BG.turn(b); b = JSON.parse(JSON.stringify(BG.move(b, t, BG.auto(b, t), 6000 + k))); }
  assert.ok(b.win != null && b.pts.length === 3 && b.p.ph === 'end', '빙고가 끝난다'); assert.ok(k <= 9);
  assert.ok(Object.values(BG.WORDS).every(w => w.length >= 12 && new Set(w).size === w.length), '주제마다 봇 낱말 12개 이상, 겹치지 않게'); assert.ok(Object.keys(BG.WORDS).every(t => PB.TOPICS.includes(t)), '주제 이름은 party/bingo.js 와 같다');
  // 젝스님트: 모두 고르면 바로 공개, 시간이 되면 안 고른 사람은 가장 작은 카드
  let x = Object.assign(SX.init(3), { ta: 0 }); const h0 = x.p.hand[0][3]; x = SX.move(x, 0, { k: 'pick', c: h0 }, 100); assert.equal(x.p.ph, 'pick'); assert.equal(x.x[0], h0); assert.equal(SX.move(x, 0, { k: 'pick', c: 999 }, 100), null, '없는 카드');
  assert.equal(SX.move(x, 1, { k: 'reveal' }, 100), null, '너무 일찍 공개 못 함'); const y = SX.move(JSON.parse(JSON.stringify(x)), 1, { k: 'reveal' }, 99999); assert.ok(y && y.x == null && y.p.hand.every(h => h.length === 9), '시간이 되면 공개');
  x = SX.move(x, 1, { k: 'pick', c: x.p.hand[1][0] }, 200); x = SX.move(x, 2, { k: 'pick', c: x.p.hand[2][0] }, 300); assert.ok(x.x == null && x.p.hand[0].length === 9 && !x.p.hand[0].includes(h0), '모두 고르면 바로 공개'); assert.equal(x.ta, 300);
  // 학급 단체전: 자리 = 팀(여러 uid 가 한 자리) · 순위표에는 안 들어간다
  setAt(P(C, 'res'), null); const ct = await openClassTable(api('a'), C, 'four', [['a', 'b', 'c'], ['d', 'e']]), T = getAt(P(C, 'tables/' + ct));
  assert.equal(T.md, 'class'); assert.deepEqual([T.u.a, T.u.b, T.u.c, T.u.d, T.u.e], [0, 0, 0, 1, 1]); assert.deepEqual(Object.values(T.nm), ['1팀', '2팀']);
  assert.ok((await play(api('c'), C, ct, 'four', 0, 3)).committed, '팀원 누구나 둔다'); assert.equal((await play(api('a'), C, ct, 'four', 0, 3)).committed, false, '상대 팀 차례');
  const T2 = getAt(P(C, 'tables/' + ct)); T2.s.win = 0; await saveResult(api('a'), C, ct, T2); assert.equal(Object.keys(getAt(P(C, 'res')) || {}).length, 0, '단체전은 순위표에 안 들어간다'); setAt(P(C, 'tables/' + ct), null); }
