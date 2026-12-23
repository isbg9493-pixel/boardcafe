// ⚽ 병뚜껑 축구 규칙(2명) — 화면과 상관없는 계산만. 물리는 ../flick/phys.js
// 번갈아 내 병뚜껑 하나를 튕겨서 공을 상대 골대(0번 자리는 오른쪽, 1번 자리는 왼쪽)에 넣는다. 벽에 맞으면 튕겨 나온다. 병뚜껑은 골대에 못 들어간다.
// 골이 나면 처음 자리로 돌아가고, 골을 먹은 쪽이 먼저 찬다. GOALS 골을 먼저 넣으면 승리. 한 사람이 SHOTS 번씩 차고도 안 끝나면 골이 많은 쪽(같으면 비김).
// 상태 s = { st[{ x, y, o(주인 자리 · 공은 -1) }](0번이 공), sc[골 수], turn, n, shots[], last?{ seat, i, vx, vy, from[[x, y]…], goal?(넣은 자리) }, win?, why? }
// 수 mv = { i(병뚜껑 번호 1~), vx, vy }
import { run, clampV, speedFor } from '../flick/phys.js';
import { arr } from '../place.js';
export const W = 160, H = 100, R = 5.2, BALL_R = 3.4, GOALS = 3, SHOTS = 20, GOAL_Y0 = 33, GOAL_Y1 = 67;
export const WORLD = { w: W, h: H, wall: true, goal: { y0: GOAL_Y0, y1: GOAL_Y1, only: 0 } };
const START = () => [{ x: W / 2, y: H / 2, o: -1 }, { x: 22, y: 50, o: 0 }, { x: 50, y: 26, o: 0 }, { x: 50, y: 74, o: 0 }, { x: W - 22, y: 50, o: 1 }, { x: W - 50, y: 26, o: 1 }, { x: W - 50, y: 74, o: 1 }];
export const discs = s => arr(s.st).map(d => ({ x: d.x, y: d.y, o: d.o, r: d.o < 0 ? BALL_R : R, m: d.o < 0 ? 0.45 : 1 }));
export const init = () => ({ st: START(), sc: [0, 0], turn: 0, n: 0, shots: [0, 0] });
export function move(s, seat, mv) {
  if (!s || s.win != null || seat !== s.turn || !mv || typeof mv !== 'object') return null;
  const D = discs(s), d = D[mv.i]; if (!d || d.o !== seat || !(Number.isFinite(mv.vx) && Number.isFinite(mv.vy)) || (!mv.vx && !mv.vy)) return null;
  const [vx, vy] = clampV(mv.vx, mv.vy), from = D.map(x => [x.x, x.y]); d.vx = vx; d.vy = vy;
  const res = run(WORLD, D), shots = [...arr(s.shots)], sc = [...arr(s.sc)]; shots[seat] = (shots[seat] || 0) + 1;
  const o = { st: res.discs.map(x => ({ x: x.x, y: x.y, o: x.o })), sc, turn: 1 - seat, n: (s.n || 0) + 1, shots, last: { seat, i: mv.i, vx, vy, from } };
  if (res.goal) { const who = res.goal === 'R' ? 0 : 1; sc[who] = (sc[who] || 0) + 1; o.last.goal = who; o.st = START(); o.turn = 1 - who; }
  if (sc[0] >= GOALS || sc[1] >= GOALS) { o.win = sc[0] > sc[1] ? 0 : 1; o.why = 'goal'; }
  else if (shots[0] >= SHOTS && shots[1] >= SHOTS) { o.win = sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1; o.why = 'count'; }
  return o;
}
export const turn = s => s.turn;
// 공에 가장 가까운 내 병뚜껑으로, 공 뒤쪽(내 골대 쪽)에서 상대 골대를 향해 찬다
export function auto(s, seat) {
  const D = discs(s), ball = D[0], gx = seat === 0 ? W : 0, mine = D.map((d, i) => [d, i]).filter(e => e[0].o === seat); if (!mine.length) return null;
  const ux = gx - ball.x, uy = 50 - ball.y, ul = Math.sqrt(ux * ux + uy * uy) || 1, tx = ball.x - ux / ul * (R + BALL_R - 1.5), ty = ball.y - uy / ul * (R + BALL_R - 1.5); let best = null;   // 겨냥: 공의 골대 반대쪽 옆구리
  for (const [d, i] of mine) { const dx = tx - d.x, dy = ty - d.y, q = dx * dx + dy * dy; if (!best || q < best.q) best = { q, i, dx, dy }; }
  const dist = Math.sqrt(best.q) || 1, p = Math.min(8.8, speedFor(dist + 55)); return { i: best.i, vx: best.dx / dist * p, vy: best.dy / dist * p };
}
export const info = (s, seat) => (arr(s.sc)[seat] || 0) + '골';
export const stat = s => ['먼저 ' + GOALS + '골', '남은 차례 ' + Math.max(0, SHOTS - Math.min(...[0, 1].map(i => arr(s.shots)[i] || 0)))];
