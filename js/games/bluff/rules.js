// 🪳 바퀴벌레 포커 규칙(바퀴벌레 포커류, 2~6명) — 카드를 엎어서 건네며 "이건 ○○야!"(참이든 뻥이든). 받은 사람은 참·뻥을 맞히거나, 몰래 보고 다른 사람에게 넘긴다
// 맞히면 건넨 사람이, 틀리면 받은 사람이 그 카드를 자기 앞에 펼쳐 놓는다. 같은 벌레 4장(둘이 하면 5장)이 모이면(또는 낼 카드가 없으면) 그 사람이 진다. 진 사람 0점 · 나머지 2점
// 보호 규칙: 3명 이상이면 방금 내가 건넸던 친구에게 연달아 또 건넬 수 없다
// 상태 s = { hands[자리][벌레 번호…], up[자리]('00102000' 벌레별 펼친 장수), turn(지금 할 사람), ph: start | answer, p?{ c(진짜 벌레), claim, from, to, seen[] }, lastTo[], n, lg?{ c, claim, said(1 참이라고 함), by, taker }, loser?, win?, pts?, why? }
import { shuffle, arr } from '../place.js';
export const KINDS = [['🪳', '바퀴벌레'], ['🦇', '박쥐'], ['🪰', '파리'], ['🐸', '두꺼비'], ['🐀', '쥐'], ['🦂', '전갈'], ['🕷️', '거미'], ['🪲', '노린재']];
export const LOSE = 4, HAND = 9;
export const loseAt = s => (arr(s.up).length === 2 ? 5 : LOSE);   // 둘이 하면 5장
export function init(n) {
  const deck = shuffle(Array.from({ length: 64 }, (_, i) => i % 8)), per = Math.min(HAND, Math.floor(64 / n));
  return { hands: Array.from({ length: n }, (_, i) => deck.slice(i * per, (i + 1) * per)), up: Array(n).fill('00000000'), turn: Math.floor(Math.random() * n), ph: 'start', lastTo: Array(n).fill(-1), n: 0 };
}
const copy = s => ({ hands: arr(s.hands).map(h => [...arr(h)]), up: [...arr(s.up)], turn: s.turn, ph: s.ph, lastTo: [...arr(s.lastTo)], n: s.n + 1 });
const N = s => arr(s.up).length;
// 처음 건넬 수 있는 상대(보호 규칙) · 넘길 수 있는 상대(아직 안 본 사람)
export const targets = (s, seat) => { const n = N(s), all = Array.from({ length: n }, (_, i) => i).filter(i => i !== seat), last = arr(s.lastTo)[seat]; return n >= 3 ? all.filter(i => i !== last) : all; };
export const passTo = (s, seat) => { const seen = arr(s.p && s.p.seen); return Array.from({ length: N(s) }, (_, i) => i).filter(i => i !== seat && !seen.includes(i)); };
function over(o, loser, why) { o.loser = loser; o.pts = o.up.map((_, i) => (i === loser ? 0 : 2)); o.win = -1; o.why = why; delete o.p; return o; }
function take(o, seat, c) {   // seat 가 벌레 c 를 자기 앞에 펼친다 → 다음은 그 사람이 시작
  const u = [...o.up[seat]]; u[c] = String(+u[c] + 1); o.up[seat] = u.join(''); o.turn = seat; o.ph = 'start'; delete o.p;
  if (+u[c] >= loseAt(o)) return over(o, seat, 'four');
  if (!o.hands[seat].length) return over(o, seat, 'empty');
  return o;
}
export function move(s, seat, mv) {
  if (!s || s.win != null || s.turn !== seat || !mv) return null;
  const o = copy(s), ok = k => Number.isInteger(k) && k >= 0 && k < 8;
  if (s.ph === 'start' && mv.k === 'give') {
    const h = o.hands[seat]; if (!Number.isInteger(mv.i) || mv.i < 0 || mv.i >= h.length || !ok(mv.claim) || !targets(s, seat).includes(mv.to)) return null;
    const c = h.splice(mv.i, 1)[0]; o.lastTo[seat] = mv.to; o.p = { c, claim: mv.claim, from: seat, to: mv.to, seen: [seat] }; o.turn = mv.to; o.ph = 'answer'; return o;
  }
  if (s.ph !== 'answer' || !s.p) return null;
  const p = { c: s.p.c, claim: s.p.claim, from: s.p.from, to: s.p.to, seen: [...arr(s.p.seen)] };
  if (mv.k === 'call') {   // t = 1 "진짜야" · 0 "뻥이야"
    const truth = p.c === p.claim, right = (mv.t ? 1 : 0) === (truth ? 1 : 0), taker = right ? p.from : seat;
    o.lg = { c: p.c, claim: p.claim, said: mv.t ? 1 : 0, by: seat, taker }; return take(o, taker, p.c);
  }
  if (mv.k === 'pass') {
    if (!ok(mv.claim) || !passTo(s, seat).includes(mv.to)) return null;
    p.seen.push(seat); p.from = seat; p.to = mv.to; p.claim = mv.claim; o.p = p; o.turn = mv.to; return o;
  }
  return null;
}
export const turn = s => s.turn;
export function auto(s, seat) {
  if (s.ph === 'start') { const h = arr(arr(s.hands)[seat]), i = Math.floor(Math.random() * h.length), t = targets(s, seat); return { k: 'give', i, to: t[Math.floor(Math.random() * t.length)], claim: Math.random() < 0.6 ? h[i] : Math.floor(Math.random() * 8) }; }
  return { k: 'call', t: Math.random() < 0.5 ? 1 : 0 };
}
export const info = (s, seat) => (s.loser === seat ? '졌어요' : '손에 ' + arr(arr(s.hands)[seat]).length + '장');
export const stat = s => ['지는 조건', '같은 벌레 ' + (s ? loseAt(s) : LOSE) + '장'];

export function think(s, seat) {
  if (s.ph === 'start') return auto(s, seat);
  const can = passTo(s, seat); if (can.length && Math.random() < 0.25) return { k: 'pass', to: can[Math.floor(Math.random() * can.length)], claim: Math.random() < 0.5 ? s.p.c : Math.floor(Math.random() * 8) };
  return { k: 'call', t: Math.random() < 0.55 ? 1 : 0 };
}
