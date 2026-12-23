// ⚪ 알까기 규칙(2명) — 화면과 상관없는 계산만. 물리는 ../flick/phys.js
// 번갈아 내 알 하나를 튕긴다. 판 밖으로 나간 알은 죽는다(내 알도!). 상대 알을 모두 내보내면 승리. 한 번에 둘 다 없어지면 튕긴 사람이 진다.
// 한 사람이 SHOTS 번씩 튕기고도 안 끝나면 남은 알이 많은 쪽 승(같으면 비김).
// 상태 s = { st[{ x, y, o(주인 자리), out? }], turn, n, shots[자리별 튕긴 수], last?{ seat, i, vx, vy, from[[x, y, out]…] }(방금 튕긴 것 — 화면이 이걸로 다시 돌려 보여 준다), win?, why? }
// 수 mv = { i(알 번호), vx, vy }
import { run, clampV, speedFor } from '../flick/phys.js';
import { arr } from '../place.js';
export const W = 100, H = 100, R = 4.6, STONES = 5, SHOTS = 14, WORLD = { w: W, h: H, wall: false };
export const stones = s => arr(s.st).map(d => ({ x: d.x, y: d.y, o: d.o, out: d.out ? 1 : 0, r: R, m: 1 }));
export const alive = (s, seat) => stones(s).filter(d => d.o === seat && !d.out).length;
export function init() {
  const st = []; for (const o of [0, 1]) for (let k = 0; k < STONES; k++) st.push({ x: 18 + k * 16, y: o === 0 ? (k % 2 ? 76 : 86) : (k % 2 ? 24 : 14), o });
  return { st, turn: 0, n: 0, shots: [0, 0] };
}
export function move(s, seat, mv) {
  if (!s || s.win != null || seat !== s.turn || !mv || typeof mv !== 'object') return null;
  const D = stones(s), d = D[mv.i]; if (!d || d.o !== seat || d.out || !(Number.isFinite(mv.vx) && Number.isFinite(mv.vy)) || (!mv.vx && !mv.vy)) return null;
  const [vx, vy] = clampV(mv.vx, mv.vy), from = D.map(x => [x.x, x.y, x.out]); d.vx = vx; d.vy = vy;
  const res = run(WORLD, D).discs, shots = [...arr(s.shots)]; shots[seat] = (shots[seat] || 0) + 1;
  const o = { st: res.map(x => (x.out ? { x: x.x, y: x.y, o: x.o, out: 1 } : { x: x.x, y: x.y, o: x.o })), turn: 1 - seat, n: (s.n || 0) + 1, shots, last: { seat, i: mv.i, vx, vy, from } };
  const mine = alive(o, seat), yours = alive(o, 1 - seat);
  if (!mine) { o.win = 1 - seat; o.why = 'out'; } else if (!yours) { o.win = seat; o.why = 'out'; }
  else if (shots[0] >= SHOTS && shots[1] >= SHOTS) { o.win = mine === yours ? -1 : mine > yours ? seat : 1 - seat; o.why = 'count'; }
  return o;
}
export const turn = s => s.turn;
// 가장 가까운 상대 알을 겨냥해 튕긴다(봇·시간 초과)
export function auto(s, seat) {
  const D = stones(s), mine = D.map((d, i) => [d, i]).filter(e => e[0].o === seat && !e[0].out), foes = D.filter(d => d.o !== seat && !d.out); if (!mine.length || !foes.length) return null;
  let best = null; for (const [d, i] of mine) for (const f of foes) { const dx = f.x - d.x, dy = f.y - d.y, q = dx * dx + dy * dy; if (!best || q < best.q) best = { q, i, dx, dy }; }
  const dist = Math.sqrt(best.q) || 1, p = Math.min(8.5, speedFor(dist + 32)); return { i: best.i, vx: best.dx / dist * p, vy: best.dy / dist * p };   // 세기: 상대 알까지 가고도 조금 남게
}
export const info = (s, seat) => '알 ' + alive(s, seat) + '개';
export const stat = s => ['남은 차례', Math.max(0, SHOTS - Math.min(...[0, 1].map(i => arr(s.shots)[i] || 0))) + '번'];
