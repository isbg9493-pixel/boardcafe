// 🎭 에메랄드 스컬 규칙(에메랄드 스컬류 · 반 전체, 한 사람씩 또는 팀) — 화면과 상관없는 계산만
// 원작 룰북(Emerald Skulls Rulebook, Thunderworks Games)의 표준 규칙을 그대로 따른다(2026-12-23 대조). 화면 말만 교실용으로 바꿨다: 해골 → 피라미드, 기어 → 점, 재굴림 큐브 → 🔄 표, 배팅 → 예측.
// 한 명(굴리는 사람)이 주사위를 굴려 다섯 층을 아래부터 채운다(화면 말: 1~3 돌계단 · 4 석상 · 5 꼭대기 보석 · 6 ⭐ 만능 · 돌 빼기 = 아래의 '코 파기'). 나머지는 굴리는 사람이 주사위를 쥐고 있는 동안(굴리기 전마다) 예측 칩을 건다 — 한 차례에 2개까지, 한 번 놓으면 못 옮김, 틀려도 잃지 않음.
// 층: 1 = 아랫니 · 2 = 윗니(몇 개든) · 3 = 코(몇 개든) · 4 = 눈(2개까지) · 5 = 이마 보석(1개). 주사위 눈 6 = 만능.
// 한 번 굴리면 "한 층"을 골라 그 눈(+만능)을 한 개 이상 놓는다. 이미 놓은 층보다 아래층에는 못 놓는다. 놓을 수 있으면 꼭 놓아야 하고(또는 다시 굴리기), 놓을 게 없으면 꽝.
// 끝나는 다섯 가지: bust 꽝 · stop 그만(주사위를 남기고 멈춤) · gem 보석 완성(주사위가 남음) · run 다 놓음(보석 없이) · dbl 완벽(다 놓고 보석까지)
// 다시 굴리기(굴린 뒤, 놓기 전에): 🔄 표 한 장을 내고 주사위 하나를 더 받아(7개까지) 다시 굴린다 · 코 파기 = 놓아 둔 3 하나를 빼서 다시 굴린다(한 차례 2번, 만능은 못 뺌). 다시 굴리기를 고르면 꼭 굴려야 한다(그만 못 함). 굴리기 전에 친구들이 또 걸 수 있다.
// 굴리는 사람 점수(주사위 하나마다): 그만·보석 완성 = 1층 1 · 2층 1 · 석상 2 · 보석 3 / 다 놓음·완벽 = 1층 1 · 2층 2 · 석상 5 · 보석 5. 3층은 점수 대신 🔄 표 1장. 만능은 보석을 놓았을 때(보석 완성·완벽)만 놓인 층의 값으로 친다.
// 대박(기본 점수 대신 — 더 많을 때 저절로 고른다): mad 만능만으로 보석 = 놓은 주사위마다 5 · grin 1·2층만으로 다 놓음 = 주사위(만능 빼고)마다 3 · full 완전한 모양(1·2층 3개 · 3층 1개 · 석상 2개 · 보석)으로 완벽 = 30
// 예측 여덟 가지(카드 번호 순서 = 점수 주는 순서) — 먼저 건 사람부터 큰 점수: BETS 참고. 칸 수는 점수 가짓수만큼(6명까지 · 그보다 많으면 교실용으로 맨 끝 점수를 계속 준다 — 원작은 6명까지라서). '보석 완성'·'다 놓음'은 완벽일 때도 맞은 것.
// 주사위 값: 3개 0 · 4개 1 · 5개 3 · 6개 6 · 7개 10. 모두 0점·🔄 0장으로 시작한다.
// 끝: 원작은 점수 더미(sup = 사람 수 × 40)가 떨어지면 바로 끝(못 준 점수는 안 준다). laps 를 주면 그만큼 돌고 끝(더미 없음 — 교실용 짧은 판). 동점이면 🔄 표가 많은 쪽, 또 같으면 가장 최근에 굴린 쪽.
// 상태 s = { n, laps(0 = 원작), lap, turn(굴리는 자리), bs(예측 시간 초), sup?(남은 점수 더미), ph: dice | bet | place | roll | out | end, pts[], rr[🔄 표], lt[마지막으로 굴린 차례 번호], tn(차례 번호), nd, free(안 놓은 주사위 수), roll[방금 굴린 눈], put[{ v, w(만능) }], hi, nose, must?(다시 굴리기를 골라서 꼭 굴려야 함), rolls, bets[{ by, o }], out?, gain?, cube?, jack?, pay?[{ by, v, o }], dry?(더미가 떨어짐), win?, cnt, ta }
const A = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
export const CAP = { 4: 2, 5: 1 }, COST = { 3: 0, 4: 1, 5: 3, 6: 6, 7: 10 }, OUTS = ['bust', 'stop', 'gem', 'run', 'dbl'];
export const PAY = { stop: { 1: 1, 2: 1, 4: 2, 5: 3 }, gem: { 1: 1, 2: 1, 4: 2, 5: 3 }, run: { 1: 1, 2: 2, 4: 5, 5: 5 }, dbl: { 1: 1, 2: 2, 4: 5, 5: 5 } };
export const BETS = { pick: [10, 8, 5], mad: [8, 5, 3], grin: [5, 3, 2], full: [10, 8, 5], fowl: [5, 3, 2], gem: [2, 1], run: [2, 1], dbl: [5, 3, 2] }, BET_ORDER = ['pick', 'mad', 'grin', 'full', 'fowl', 'gem', 'run', 'dbl'];
export const init = (n, laps, bs, now) => { const s = { n, laps: laps || 0, lap: 1, turn: 0, tn: 1, bs: bs || 15, ph: 'dice', pts: Array(n).fill(0), rr: Array(n).fill(0), lt: Array(n).fill(0), cnt: 0, ta: now || 0 }; if (!s.laps) s.sup = n * 40; return s; };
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
// 예측을 끝낸 사람: 칩 2개를 다 걸었거나 「예측 끝」을 눌렀다(rd — 이번 차례 동안)
export const betDone = (s, i) => betsOf(s, i) >= 2 || !!(s.rd && s.rd[i]);
export const allBet = s => { for (let i = 0; i < s.n; i++) if (i !== s.turn && !betDone(s, i)) return false; return true; };
// 걸 수 있는 때: 굴리는 사람이 주사위를 쥐고 있을 때(처음 굴리기 전 · 또 굴리기 전)
export const betOpen = s => !!s && (s.ph === 'bet' || s.ph === 'roll');
export const slotsLeft = (s, o) => (s.n > 6 ? 99 : BETS[o].length - A(s.bets).filter(b => b.o === o).length);
export const canBet = (s, seat, o) => betOpen(s) && seat >= 0 && seat < s.n && seat !== s.turn && BETS[o] != null && betsOf(s, seat) < 2 && !A(s.bets).some(b => b.by === seat && b.o === o) && slotsLeft(s, o) > 0;
// 예측이 맞으면 받는 점수: 그 칸에 건 순서대로(먼저 건 사람이 가장 많이)
export const betPay = (o, order) => BETS[o][Math.min(order, BETS[o].length - 1)];
const fullSkull = put => cnt(put, 1) + cnt(put, 2) === 3 && cnt(put, 3) === 1 && cnt(put, 4) === 2 && cnt(put, 5) === 1;
// 예측이 맞았나(s 는 특별한 조건을 볼 때만 필요) — 보석 완성·다 놓음에 건 칩은 '완벽'일 때도 맞은 것
export function hit(o, out, s) {
  const put = A(s && s.put), gemmy = out === 'gem' || out === 'dbl';
  if (o === 'pick') return out === 'bust' && ((s && s.nose) || 0) >= 1;
  if (o === 'mad') return gemmy && put.length > 0 && put.every(d => d.w);
  if (o === 'grin') return out === 'run' && put.length > 0 && put.every(d => d.v <= 2);
  if (o === 'full') return out === 'dbl' && fullSkull(put);
  if (o === 'fowl') return out === 'bust' || out === 'stop';
  if (o === 'gem') return gemmy;
  if (o === 'run') return out === 'run' || out === 'dbl';
  return o === 'dbl' && out === 'dbl';
}
// 이렇게 끝나면 굴리는 사람이 받는 것: { g 점수, cube 🔄 표, jack 대박 이름 }
export function gain(s, out) {
  const put = A(s.put); if (out === 'bust') return { g: 0, cube: 0, jack: null };
  const wild = out === 'gem' || out === 'dbl', T = PAY[out]; let g = 0, cube = 0;
  for (const d of put) { if (d.w && !wild) continue; if (d.v === 3) cube++; else g += T[d.v]; }
  let jack = null, jg = 0;
  if (hit('mad', out, s)) { jack = 'mad'; jg = 5 * put.length; }
  else if (hit('grin', out, s)) { jack = 'grin'; jg = 3 * put.filter(d => !d.w).length; }
  else if (hit('full', out, s)) { jack = 'full'; jg = 30; }
  return jack && jg > g ? { g: jg, cube: 0, jack } : { g, cube, jack: null };
}
function finish(s, out, now) {
  const T = s.turn, r = gain(s, out), take = v => { if (s.sup == null) return v; const x = Math.min(v, s.sup); s.sup -= x; if (x < v) s.dry = 1; return x; };
  s.out = out; s.pay = []; delete s.must; delete s.dry;
  const got = take(r.g); s.pts[T] += got; s.gain = got; s.cube = r.cube; s.rr[T] += r.cube; if (r.jack) s.jack = r.jack; else delete s.jack;
  // 예측 점수: 카드 번호 순서대로, 한 칸 안에서는 먼저 건 사람부터. 더미가 떨어지면 거기서 멈춘다
  for (const o of BET_ORDER) { if (s.dry) break; if (!hit(o, out, s)) continue; let k = 0; for (const b of s.bets) { if (b.o !== o) continue; const want = betPay(o, k++), v = take(want); if (v) { s.pts[b.by] += v; s.pay.push({ by: b.by, v, o }); } if (s.dry) break; } }
  if (s.sup === 0) s.dry = 1;
  s.ph = 'out'; s.ta = now || 0; return s;
}
function doRoll(s, now, rnd) {
  s.roll = Array.from({ length: s.free }, () => 1 + Math.floor(rnd() * 6)); s.rolls = (s.rolls || 0) + 1; s.ta = now || 0; delete s.must;
  if (!canPlace(s) && !canAgain(s) && !canNose(s)) return finish(s, 'bust', now);
  s.ph = 'place'; return s;
}
function winner(s) { let w = 0; for (let i = 1; i < s.n; i++) if (s.pts[i] > s.pts[w] || (s.pts[i] === s.pts[w] && (s.rr[i] > s.rr[w] || (s.rr[i] === s.rr[w] && (s.lt[i] || 0) > (s.lt[w] || 0))))) w = i; return w; }
// mv = { k: 'dice', n: 3~7 } | { k: 'bet', o } | { k: 'roll', force? } | { k: 'put', v, idx[] } | { k: 'again' } | { k: 'nose' } | { k: 'stop' } | { k: 'bust' } | { k: 'next' } — 못 두면 null
export function move(s0, seat, mv, now, rnd = Math.random) {
  if (!s0 || !mv) return null;
  const s = JSON.parse(JSON.stringify(s0)), T = s.turn, fill = k => Array.from({ length: s.n }, (_, i) => (s0[k] && s0[k][i]) || 0); s.pts = fill('pts'); s.rr = fill('rr'); s.lt = fill('lt'); s.roll = A(s0.roll); s.put = A(s0.put); s.bets = A(s0.bets);
  s.cnt = (s.cnt || 0) + 1;
  s.rd = fill('rd');
  if (mv.k === 'bet') { if (!canBet(s0, seat, mv.o)) return null; s.bets.push({ by: seat, o: mv.o }); return s; }
  if (mv.k === 'ready') { if (!betOpen(s0) || seat === T || seat < 0 || seat >= s.n || s.rd[seat]) return null; s.rd[seat] = 1; return s; }   // 「예측 끝」— 나를 기다리지 않아도 돼요
  if (s.ph === 'dice') {
    if (seat !== T || mv.k !== 'dice' || COST[mv.n] == null || s.pts[T] < COST[mv.n]) return null;
    s.pts[T] -= COST[mv.n]; if (s.sup != null) s.sup += COST[mv.n]; s.lt[T] = s.tn || 1;
    s.nd = mv.n; s.free = mv.n; s.put = []; s.roll = []; s.bets = []; s.rd = Array(s.n).fill(0); s.hi = 0; s.nose = 0; s.rolls = 0; s.ph = 'bet'; s.ta = now || 0; return s;
  }
  if (s.ph === 'bet') {
    if (mv.k === 'roll' && seat === T && (mv.force || allBet(s) || (now || 0) >= (s.ta || 0) + s.bs * 1000)) return doRoll(s, now, rnd);
    return null;
  }
  if (s.ph === 'out') {
    if (mv.k !== 'next') return null;
    const dry = s.dry; s.turn = (T + 1) % s.n; s.tn = (s.tn || 1) + 1; if (s.turn === 0) s.lap++;
    for (const k of ['nd', 'free', 'roll', 'put', 'hi', 'nose', 'must', 'rolls', 'bets', 'out', 'gain', 'cube', 'jack', 'pay', 'dry']) delete s[k];
    if (dry || (s.laps && s.lap > s.laps)) { s.ph = 'end'; if (s.laps) s.lap = Math.min(s.lap, s.laps); s.turn = T; s.win = winner(s); } else s.ph = 'dice';
    s.ta = now || 0; return s;
  }
  if (seat !== T) return null;
  if (s.ph === 'roll') { if (mv.k === 'roll') return doRoll(s, now, rnd); if (mv.k === 'stop' && !s.must) return finish(s, 'stop', now); return null; }
  if (s.ph === 'place') {
    if (mv.k === 'put') {
      if (!canPut(s0, mv.v, mv.idx)) return null; const ix = A(mv.idx);
      for (const i of ix) s.put.push({ v: mv.v, w: s.roll[i] === 6 }); s.roll = s.roll.filter((_, i) => !ix.includes(i)); s.free = s.roll.length; s.hi = mv.v; s.ta = now || 0;
      if (cnt(s.put, 5)) return finish(s, s.free ? 'gem' : 'dbl', now);
      if (!s.free) return finish(s, 'run', now);
      s.roll = []; s.ph = 'roll'; return s;
    }
    // 다시 굴리기: 주사위를 다시 쥔다 → 친구들이 또 걸 수 있다 → 꼭 굴려야 한다
    if (mv.k === 'again') { if (!canAgain(s)) return null; s.rr[T]--; if (s.put.length + s.free < 7) s.free++; s.roll = []; s.must = 1; s.ph = 'roll'; s.ta = now || 0; return s; }
    if (mv.k === 'nose') { if (!canNose(s)) return null; s.put.splice(s.put.findIndex(d => d.v === 3 && !d.w), 1); s.free++; s.nose = (s.nose || 0) + 1; s.roll = []; s.must = 1; s.ph = 'roll'; s.ta = now || 0; return s; }
    if (mv.k === 'bust') return canPlace(s) ? null : finish(s, 'bust', now);   // 놓을 수 있으면 꽝을 고를 수 없다
  }
  return null;
}
// 시간이 다 됐을 때 대신 두는 수
export function auto(s) {
  if (!s) return null; const T = s.turn;
  if (s.ph === 'dice') return { seat: T, mv: { k: 'dice', n: 3 } };
  if (s.ph === 'bet') return { seat: T, mv: { k: 'roll', force: true } };
  if (s.ph === 'roll') return { seat: T, mv: { k: !s.must && ((s.free || 0) <= 2 || (s.hi || 0) >= 4) ? 'stop' : 'roll' } };
  if (s.ph === 'out') return { seat: T, mv: { k: 'next' } };
  if (s.ph === 'place') {
    const roll = A(s.roll), put = A(s.put), hi = s.hi || 1;
    for (let v = hi; v <= 5; v++) { const ix = roll.map((d, i) => (d === v ? i : -1)).filter(i => i >= 0).slice(0, (CAP[v] || 99) - cnt(put, v)); if (ix.length) return { seat: T, mv: { k: 'put', v, idx: ix } }; }
    const w = roll.indexOf(6); if (w >= 0) for (let v = hi; v <= 5; v++) if (room(put, v)) return { seat: T, mv: { k: 'put', v, idx: [w] } };
    return { seat: T, mv: { k: canAgain(s) ? 'again' : canNose(s) ? 'nose' : 'bust' } };
  }
  return null;
}
export const ranking = s => Array.from({ length: s.n }, (_, i) => ({ i, v: (s.pts && s.pts[i]) || 0, r: (s.rr && s.rr[i]) || 0 })).sort((a, b) => b.v - a.v || b.r - a.r);
