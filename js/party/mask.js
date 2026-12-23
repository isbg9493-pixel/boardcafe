// 🎭 에메랄드 스컬 규칙(에메랄드 스컬류 · 반 전체, 한 사람씩 또는 팀) — 화면과 상관없는 계산만
// 한 명(굴리는 사람)이 주사위를 굴려 피라미드 다섯 층을 아래부터 채운다(화면 말: 1~3 돌계단 · 4 석상 · 5 꼭대기 보석 · 6 ⭐ 만능 · 돌 빼기 = 아래의 '코 파기'). 나머지는 굴리기 전에 "어떻게 끝날지" 예측 칩 2개를 건다(빨리 걸수록 많이 받는다 · 틀려도 잃지 않는다).
// 층: 1·2 = 이(몇 개든) · 3 = 코(몇 개든) · 4 = 눈(2개까지) · 5 = 이마 보석(1개). 주사위 눈 6 = 🎭 탈(아무 층에나 놓는 만능).
// 한 번 굴리면 "같은 눈"(+만능)을 골라 그 층에 놓는다. 이미 놓은 층보다 아래층에는 못 놓는다. 놓을 수 있는 게 없으면 꽝.
// 끝나는 다섯 가지: bust 꽝(0점) · stop 그만(만능 빼고 점수) · run 다 놓음(보석 없이, 만능 빼고 +3) · gem 보석 완성(주사위가 남음, 만능도 점수) · dbl 완벽(다 놓고 보석까지, +5)
// 다시 굴리기: 🔄 표를 쓰면 주사위 하나를 더 받아 다시 굴린다(최대 7개) · 코 파기 = 놓아 둔 3 하나를 빼서 다시 굴린다(한 차례 2번, 만능은 못 뺌)
// 점수 숫자는 이 앱에서 정한 값이다(원작의 정확한 배당은 확인하지 못함).
// 상태 s = { n, laps, lap, turn(굴리는 자리), bs(예측 시간 초), ph: dice | bet | place | roll | out | end, pts[], rr[🔄 표], nd, free(안 놓은 주사위 수), roll[방금 굴린 눈], put[{ v, w(만능) }], hi, nose, rolls, bets[{ by, o }], out?, gain?, jack?, pay?[{ by, v }], win?, cnt, ta }
const A = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
export const CAP = { 4: 2, 5: 1 }, PAY = { 1: 1, 2: 1, 3: 1, 4: 3, 5: 5 }, BET = { bust: 3, stop: 2, gem: 4, run: 5, dbl: 8 }, OUTS = ['bust', 'stop', 'gem', 'run', 'dbl'], COST = { 3: 0, 5: 2, 7: 4 };
export const init = (n, laps, bs, now) => ({ n, laps, lap: 1, turn: 0, bs: bs || 15, ph: 'dice', pts: Array(n).fill(5), rr: Array(n).fill(1), cnt: 0, ta: now || 0 });
const cnt = (put, v) => put.filter(d => d.v === v).length;
const room = (put, v) => cnt(put, v) < (CAP[v] || 99);
// 고른 주사위(idx)를 v 층에 놓을 수 있나
export function canPut(s, v, idx) {
  const roll = A(s.roll), put = A(s.put), ix = A(idx);
  if (s.ph !== 'place' || !(v >= 1 && v <= 5) || !ix.length || new Set(ix).size !== ix.length || v < (s.hi || 0)) return false;
  if (!ix.every(i => roll[i] === v || roll[i] === 6)) return false;
  return cnt(put, v) + ix.length <= (CAP[v] || 99);
}
export const canPlace = s => { const roll = A(s.roll), put = A(s.put), hi = s.hi || 1; return roll.some(d => (d === 6 ? [1, 2, 3, 4, 5].some(v => v >= hi && room(put, v)) : d >= hi && room(put, d))); };
export const canNose = s => (s.nose || 0) < 2 && A(s.put).some(d => d.v === 3 && !d.w);
export const canAgain = s => ((s.rr && s.rr[s.turn]) || 0) > 0;
export const betsOf = (s, seat) => A(s.bets).filter(b => b.by === seat).length;
export const allBet = s => { for (let i = 0; i < s.n; i++) if (i !== s.turn && betsOf(s, i) < 2) return false; return true; };
// 예측이 맞으면 받는 점수: 그 칸에 건 순서대로 기본 − 0, −1, −2(그 뒤로는 계속 −2), 적어도 1
export const betPay = (o, order) => Math.max(1, BET[o] - Math.min(order, 2));
// 예측이 맞았나: 보석 완성·다 놓음에 건 칩은 '완벽'(둘 다 한 것)일 때도 맞은 것으로 친다
export const hit = (o, out) => o === out || (out === 'dbl' && (o === 'gem' || o === 'run'));
function finish(s, out, now) {
  const T = s.turn, put = s.put; let g = 0, jack = null;
  if (out !== 'bust') {
    g = (out === 'gem' || out === 'dbl' ? put : put.filter(d => !d.w)).reduce((a, d) => a + PAY[d.v], 0) + (out === 'run' ? 3 : out === 'dbl' ? 5 : 0);
    if (out === 'gem' && put.length >= 2 && put.every(d => d.w)) { g = 5 * put.length; jack = 'mad'; }   // 만능만으로 보석 완성
    if (out === 'run' && put.every(d => d.v <= 2)) { g += 10; jack = 'grin'; }   // 이만 가득
    if (out === 'dbl' && cnt(put, 1) + cnt(put, 2) === 3 && cnt(put, 3) === 1 && cnt(put, 4) === 2) { g += 20; jack = 'full'; }   // 이 3 · 코 1 · 눈 2 · 보석
    if (put.some(d => d.v === 3 && !d.w)) s.rr[T] = Math.min(3, s.rr[T] + 1);   // 코(3)를 놓고 끝내면 🔄 표 하나
  }
  s.pts[T] += g; const seen = {}; s.pay = [];
  for (const b of s.bets) { const k = seen[b.o] || 0; seen[b.o] = k + 1; if (hit(b.o, out)) { const v = betPay(b.o, k); s.pts[b.by] += v; s.pay.push({ by: b.by, v }); } }
  s.out = out; s.gain = g; if (jack) s.jack = jack; else delete s.jack; s.ph = 'out'; s.ta = now || 0; return s;
}
function doRoll(s, now, rnd) {
  s.roll = Array.from({ length: s.free }, () => 1 + Math.floor(rnd() * 6)); s.rolls = (s.rolls || 0) + 1; s.ta = now || 0;
  if (!canPlace(s) && !canAgain(s) && !canNose(s)) return finish(s, 'bust', now);
  s.ph = 'place'; return s;
}
// mv = { k: 'dice', n: 3|5|7 } | { k: 'bet', o } | { k: 'roll', force? } | { k: 'put', v, idx[] } | { k: 'again' } | { k: 'nose' } | { k: 'stop' } | { k: 'bust' } | { k: 'next' } — 못 두면 null
export function move(s0, seat, mv, now, rnd = Math.random) {
  if (!s0 || !mv) return null;
  const s = JSON.parse(JSON.stringify(s0)), T = s.turn; s.pts = Array.from({ length: s.n }, (_, i) => (s0.pts && s0.pts[i]) || 0); s.rr = Array.from({ length: s.n }, (_, i) => (s0.rr && s0.rr[i]) || 0); s.roll = A(s0.roll); s.put = A(s0.put); s.bets = A(s0.bets);
  s.cnt = (s.cnt || 0) + 1;
  if (s.ph === 'dice') {
    if (seat !== T || mv.k !== 'dice' || COST[mv.n] == null || s.pts[T] < COST[mv.n]) return null;
    s.pts[T] -= COST[mv.n]; s.nd = mv.n; s.free = mv.n; s.put = []; s.roll = []; s.bets = []; s.hi = 0; s.nose = 0; s.rolls = 0; s.ph = 'bet'; s.ta = now || 0; return s;
  }
  if (s.ph === 'bet') {
    if (mv.k === 'bet') { if (!(seat >= 0 && seat < s.n) || seat === T || BET[mv.o] == null || betsOf(s, seat) >= 2) return null; s.bets.push({ by: seat, o: mv.o }); return s; }
    if (mv.k === 'roll' && seat === T && (mv.force || allBet(s) || (now || 0) >= (s.ta || 0) + s.bs * 1000)) return doRoll(s, now, rnd);
    return null;
  }
  if (s.ph === 'out') {
    if (mv.k !== 'next') return null;
    s.turn = (T + 1) % s.n; if (s.turn === 0) s.lap++;
    for (const k of ['nd', 'free', 'roll', 'put', 'hi', 'nose', 'rolls', 'bets', 'out', 'gain', 'jack', 'pay']) delete s[k];
    if (s.lap > s.laps) { s.ph = 'end'; s.lap = s.laps; const top = Math.max(...s.pts); s.win = s.pts.indexOf(top); } else s.ph = 'dice';
    s.ta = now || 0; return s;
  }
  if (seat !== T) return null;
  if (s.ph === 'roll') { if (mv.k === 'roll') return doRoll(s, now, rnd); if (mv.k === 'stop') return finish(s, 'stop', now); return null; }
  if (s.ph === 'place') {
    if (mv.k === 'put') {
      if (!canPut(s0, mv.v, mv.idx)) return null; const ix = A(mv.idx);
      for (const i of ix) s.put.push({ v: mv.v, w: s.roll[i] === 6 }); s.roll = s.roll.filter((_, i) => !ix.includes(i)); s.free = s.roll.length; s.hi = mv.v; s.ta = now || 0;
      if (cnt(s.put, 5)) return finish(s, s.free ? 'gem' : 'dbl', now);
      if (!s.free) return finish(s, 'run', now);
      s.ph = 'roll'; return s;
    }
    if (mv.k === 'again') { if (!canAgain(s)) return null; s.rr[T]--; if (s.put.length + s.free < 7) s.free++; return doRoll(s, now, rnd); }
    if (mv.k === 'nose') { if (!canNose(s)) return null; s.put.splice(s.put.findIndex(d => d.v === 3 && !d.w), 1); s.free++; s.nose = (s.nose || 0) + 1; return doRoll(s, now, rnd); }
    if (mv.k === 'bust') return finish(s, 'bust', now);
  }
  return null;
}
// 시간이 다 됐을 때 대신 두는 수
export function auto(s) {
  if (!s) return null; const T = s.turn;
  if (s.ph === 'dice') return { seat: T, mv: { k: 'dice', n: 3 } };
  if (s.ph === 'bet') return { seat: T, mv: { k: 'roll', force: true } };
  if (s.ph === 'roll') return { seat: T, mv: { k: (s.free || 0) <= 2 || (s.hi || 0) >= 4 ? 'stop' : 'roll' } };
  if (s.ph === 'out') return { seat: T, mv: { k: 'next' } };
  if (s.ph === 'place') {
    const roll = A(s.roll), put = A(s.put), hi = s.hi || 1;
    for (let v = hi; v <= 5; v++) { const ix = roll.map((d, i) => (d === v ? i : -1)).filter(i => i >= 0).slice(0, (CAP[v] || 99) - cnt(put, v)); if (ix.length) return { seat: T, mv: { k: 'put', v, idx: ix } }; }
    const w = roll.indexOf(6); if (w >= 0) for (let v = hi; v <= 5; v++) if (room(put, v)) return { seat: T, mv: { k: 'put', v, idx: [w] } };
    return { seat: T, mv: { k: canAgain(s) ? 'again' : canNose(s) ? 'nose' : 'bust' } };
  }
  return null;
}
export const ranking = s => Array.from({ length: s.n }, (_, i) => ({ i, v: (s.pts && s.pts[i]) || 0 })).sort((a, b) => b.v - a.v);
