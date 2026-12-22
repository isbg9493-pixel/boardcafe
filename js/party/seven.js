// 🃏 아슬아슬 일곱 장 규칙(플립 7류 · 반 전체, 한 사람씩 또는 팀) — 화면과 상관없는 계산만
// 차례마다 「한 장 더」 아니면 「멈추기」. 같은 숫자가 두 번 나오면 꽝(이번 판 0점). 서로 다른 숫자 7장이면 +15점, 판이 바로 끝난다.
// 카드 94장: 숫자 0 한 장 · 1~12 는 그 숫자만큼(12 는 12장) / 점수 카드 '+2' '+4' '+6' '+8' '+10' 'x2' 한 장씩 / 특수 카드 'F' 얼음 · 'T' 세 장 더 · 'S' 구명조끼 세 장씩
// 상태 s = { n, goal, rd, first(이 판 첫 차례), turn, ph: turn | pick(특수 카드를 누구에게 줄지) | rdend | end, deck[], tot[자리별 총점],
//           P[{ st: in|stay|froze|bust, nums[], mods[], sc(구명조끼 0/1), dup?(꽝이 된 숫자) }], pq[{ c: F|T, by(고를 자리) }], f7?(일곱 장 모은 자리), rs?[이번 판 점수], win?, ev[방금 일어난 일], cnt, ta }
const A = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
export const MODS = ['+2', '+4', '+6', '+8', '+10', 'x2'];
export function newDeck(rnd = Math.random) {
  const d = [0]; for (let n = 1; n <= 12; n++) for (let i = 0; i < n; i++) d.push(n);
  d.push(...MODS, 'F', 'F', 'F', 'T', 'T', 'T', 'S', 'S', 'S');
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
export const pl = (s, i) => { const p = A(s && s.P)[i] || {}; return { st: p.st || 'in', nums: A(p.nums), mods: A(p.mods), sc: p.sc ? 1 : 0, dup: p.dup }; };
// 이번 판 점수: 꽝이면 0. 숫자 합 → x2 가 있으면 숫자 합만 두 배 → + 점수 카드 → 일곱 장이면 +15
export function score(p) {
  if (!p || p.st === 'bust') return 0; const nums = A(p.nums), mods = A(p.mods);
  let v = nums.reduce((a, b) => a + b, 0); if (mods.includes('x2')) v *= 2;
  for (const m of mods) if (m[0] === '+') v += +m.slice(1);
  return v + (nums.length >= 7 ? 15 : 0);
}
export const init = (n, goal, now, rnd) => ({ n, goal, rd: 1, first: 0, turn: 0, ph: 'turn', deck: newDeck(rnd), tot: Array(n).fill(0), P: Array.from({ length: n }, () => ({ st: 'in' })), cnt: 0, ta: now || 0 });
// 지금 누가 눌러야 하나(자리) — 특수 카드를 고르는 중이면 그 카드를 뽑은 사람
export const actor = s => (s.ph === 'pick' ? (A(s.pq)[0] || {}).by : s.ph === 'turn' ? s.turn : -1);
export const ins = s => A(s.P).map((p, i) => ((p.st || 'in') === 'in' ? i : -1)).filter(i => i >= 0);
// 한 장 더 받으면 꽝일 가능성(남은 카드 가운데 내가 가진 숫자의 비율, 0~1) — 구명조끼는 셈하지 않는다
export function risk(s, seat) { const d = A(s.deck), p = pl(s, seat); return d.length ? d.filter(c => typeof c === 'number' && p.nums.includes(c)).length / d.length : 0; }

function take(s, rnd) {
  if (!s.deck.length) {   // 카드가 떨어지면 새로 섞는다(지금 탁자에 놓인 카드는 빼고)
    const out = []; for (const p of s.P) { out.push(...p.nums, ...p.mods); if (p.sc) out.push('S'); } for (const q of s.pq) out.push(q.c);
    const d = newDeck(rnd); for (const c of out) { const i = d.indexOf(c); if (i >= 0) d.splice(i, 1); } s.deck = d;
  }
  return s.deck.pop();
}
function draw(s, seat, ev, rnd) {
  const p = s.P[seat], c = take(s, rnd);
  if (typeof c === 'number') {
    if (p.nums.includes(c)) { if (p.sc) { p.sc = 0; ev.push({ t: 'save', who: seat, c }); } else { p.st = 'bust'; p.dup = c; ev.push({ t: 'bust', who: seat, c }); } }
    else { p.nums.push(c); ev.push({ t: 'num', who: seat, c }); if (p.nums.length === 7) { s.f7 = seat; ev.push({ t: 'f7', who: seat }); } }
  } else if (c === 'S') {   // 구명조끼는 한 사람이 하나만 — 이미 있으면 아직 없는 다음 친구에게
    if (!p.sc) { p.sc = 1; ev.push({ t: 'sc', who: seat }); }
    else { let o = -1; for (let k = 1; k < s.n; k++) { const j = (seat + k) % s.n; if (s.P[j].st === 'in' && !s.P[j].sc) { o = j; break; } }
      if (o >= 0) { s.P[o].sc = 1; ev.push({ t: 'sc', who: o, from: seat }); } else ev.push({ t: 'scx', who: seat }); }
  } else if (c === 'F' || c === 'T') { s.pq.push({ c, by: seat }); ev.push({ t: 'act', who: seat, c }); }
  else { p.mods.push(c); ev.push({ t: 'mod', who: seat, c }); }
}
function give(s, q, to, ev, rnd) {
  if (q.c === 'F') { s.P[to].st = 'froze'; ev.push({ t: 'freeze', who: to, by: q.by, v: score(s.P[to]) }); return; }
  ev.push({ t: 'three', who: to, by: q.by });   // 세 장 더: 꽝이거나 일곱 장이 되면 거기서 멈춘다. 그 사이에 나온 얼음·세 장 더는 끝난 뒤에 고른다
  for (let k = 0; k < 3 && s.P[to].st === 'in' && s.f7 == null; k++) draw(s, to, ev, rnd);
}
function endRound(s, now) {
  s.rs = s.P.map(score); s.tot = s.tot.map((v, i) => v + s.rs[i]); s.pq = []; s.ta = now || 0;
  const top = Math.max(...s.tot);
  if (top >= s.goal) { s.ph = 'end'; s.win = s.tot.indexOf(top); } else s.ph = 'rdend';
  return s;
}
function settle(s, ev, now, rnd) {
  s.cnt = (s.cnt || 0) + 1; s.ev = ev.slice(-8);
  if (s.f7 != null) return endRound(s, now);
  while (s.pq.length) {   // 뽑은 사람이 꽝이면 그 카드는 버린다. 줄 수 있는 사람이 하나뿐이면 고를 것 없이 바로
    const q = s.pq[0], live = ins(s);
    if (s.P[q.by].st !== 'in' || !live.length) { s.pq.shift(); continue; }
    if (live.length === 1) { s.pq.shift(); give(s, q, live[0], ev, rnd); s.ev = ev.slice(-8); if (s.f7 != null) return endRound(s, now); continue; }
    s.ph = 'pick'; s.ta = now || 0; return s;
  }
  let nx = -1; for (let k = 1; k <= s.n; k++) { const j = (s.turn + k) % s.n; if (s.P[j].st === 'in') { nx = j; break; } }
  if (nx < 0) return endRound(s, now);
  s.ph = 'turn'; s.turn = nx; s.ta = now || 0; return s;
}
// mv = { k: 'hit' } | { k: 'stay' } | { k: 'give', to } | { k: 'next' }(다음 판) — 못 두면 null
export function move(s0, seat, mv, now, rnd = Math.random) {
  if (!s0 || !mv) return null;
  const s = JSON.parse(JSON.stringify(s0)); s.P = Array.from({ length: s.n }, (_, i) => { const p = pl(s0, i); if (p.dup == null) delete p.dup; return p; }); s.deck = A(s0.deck); s.tot = Array.from({ length: s.n }, (_, i) => A(s0.tot)[i] || 0); s.pq = A(s0.pq);
  const ev = [];
  if (s.ph === 'turn') {
    const p = s.P[seat]; if (seat !== s.turn || !p || p.st !== 'in') return null;
    if (mv.k === 'hit') draw(s, seat, ev, rnd);
    else if (mv.k === 'stay') { if (!p.nums.length && !p.mods.length) return null; p.st = 'stay'; ev.push({ t: 'stay', who: seat, v: score(p) }); }
    else return null;
  } else if (s.ph === 'pick') {
    const q = s.pq[0]; if (!q || seat !== q.by || mv.k !== 'give' || !s.P[mv.to] || s.P[mv.to].st !== 'in') return null;
    s.pq.shift(); give(s, q, mv.to, ev, rnd);
  } else if (s.ph === 'rdend') {
    if (mv.k !== 'next') return null;
    s.rd++; s.first = (s.first + 1) % s.n; s.turn = s.first; s.P = Array.from({ length: s.n }, () => ({ st: 'in', nums: [], mods: [], sc: 0 })); s.pq = []; delete s.f7; delete s.rs; s.ev = []; s.ph = 'turn'; s.cnt = (s.cnt || 0) + 1; s.ta = now || 0;
    return s;
  } else return null;
  return settle(s, ev, now, rnd);
}
// 시간이 다 됐을 때 대신 두는 수: 카드가 있으면 멈추기, 없으면 한 장 / 얼음은 나에게(점수 챙기기), 세 장 더는 점수가 가장 높은 다른 친구에게
export function auto(s) {
  if (!s) return null;
  if (s.ph === 'turn') { const p = pl(s, s.turn); return { seat: s.turn, mv: { k: p.nums.length || p.mods.length ? 'stay' : 'hit' } }; }
  if (s.ph === 'pick') { const q = A(s.pq)[0], others = ins(s).filter(i => i !== q.by).sort((a, b) => score(pl(s, b)) - score(pl(s, a)));
    return { seat: q.by, mv: { k: 'give', to: q.c === 'F' || !others.length ? q.by : others[0] } }; }
  if (s.ph === 'rdend') return { seat: 0, mv: { k: 'next' } };
  return null;
}
export const ranking = s => A(s.tot).map((v, i) => ({ i, v })).sort((a, b) => b.v - a.v);
