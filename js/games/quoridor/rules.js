// 🧱 쿼리도 규칙 — 9×9 판, 둘이서. 내 말을 건너편 끝 줄에 먼저 보내면 승리. 차례마다 말 한 칸 움직이기 또는 벽(두 칸 길이) 하나 놓기. 벽은 10개씩
// 상태 s = { p: [[r, c], [r, c]], w: [남은 벽, 남은 벽], ws: ['h34', 'v12', …], turn, n, last?, win?, why? }
// 자리 0 은 아래(8행)에서 위(0행)로, 자리 1 은 위에서 아래로. 벽 'h' + r + c = (r, c)·(r, c+1) 칸의 아래쪽을 막는 가로 벽, 'v' + r + c = (r, c)·(r+1, c) 칸의 오른쪽을 막는 세로 벽 (r, c 는 0~7)
// 수 mv = { k: 'm', r, c } 말 움직이기 · { k: 'w', o: 'h' | 'v', r, c } 벽 놓기. 상대의 길을 완전히 막는 벽은 못 놓는다
import { arr } from '../place.js';
export const N = 9, WALLS = 10, MAXN = 160;
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]], inb = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
export const goalRow = seat => (seat === 0 ? 0 : N - 1);
export const walls = s => arr(s.ws), pos = s => arr(s.p).map(x => arr(x));
// (r, c) 에서 (dr, dc) 쪽으로 한 칸 갈 때 벽에 막히는가
export function blocked(W, r, c, dr, dc) {
  if (dr === 1) return W.has('h' + r + c) || W.has('h' + r + (c - 1));
  if (dr === -1) return W.has('h' + (r - 1) + c) || W.has('h' + (r - 1) + (c - 1));
  if (dc === 1) return W.has('v' + r + c) || W.has('v' + (r - 1) + c);
  return W.has('v' + r + (c - 1)) || W.has('v' + (r - 1) + (c - 1));
}
// 그 자리 말이 갈 수 있는 칸들(상대 말은 뛰어넘고, 뒤가 막혔으면 옆으로)
export function steps(s, seat, W = new Set(walls(s))) {
  const P = pos(s), [r, c] = P[seat], [or, oc] = P[1 - seat], out = [];
  for (const [dr, dc] of DIRS) {
    if (blocked(W, r, c, dr, dc)) continue; const tr = r + dr, tc = c + dc; if (!inb(tr, tc)) continue;
    if (tr !== or || tc !== oc) { out.push([tr, tc]); continue; }
    const jr = tr + dr, jc = tc + dc;
    if (inb(jr, jc) && !blocked(W, tr, tc, dr, dc)) { out.push([jr, jc]); continue; }
    for (const [sr, sc] of DIRS) { if (sr === dr && sc === dc || sr === -dr && sc === -dc) continue; if (!blocked(W, tr, tc, sr, sc) && inb(tr + sr, tc + sc)) out.push([tr + sr, tc + sc]); }
  }
  return out;
}
// (r, c) 에서 그 자리의 끝 줄까지 가장 짧은 걸음 수(상대 말은 없는 셈 친다). 못 가면 -1
export function dist(W, r, c, seat) {
  const g = goalRow(seat), seen = new Set([r * N + c]); let q = [[r, c]], d = 0;
  while (q.length) { const nx = []; for (const [a, b] of q) { if (a === g) return d; for (const [dr, dc] of DIRS) { const tr = a + dr, tc = b + dc; if (!inb(tr, tc) || seen.has(tr * N + tc) || blocked(W, a, b, dr, dc)) continue; seen.add(tr * N + tc); nx.push([tr, tc]); } } q = nx; d++; }
  return -1;
}
export function canWall(s, seat, o, r, c) {
  if (arr(s.w)[seat] <= 0 || !(r >= 0 && r < N - 1 && c >= 0 && c < N - 1) || (o !== 'h' && o !== 'v')) return false;
  const W = new Set(walls(s));
  if (W.has('h' + r + c) || W.has('v' + r + c)) return false;
  if (o === 'h' ? W.has('h' + r + (c - 1)) || W.has('h' + r + (c + 1)) : W.has('v' + (r - 1) + c) || W.has('v' + (r + 1) + c)) return false;
  W.add(o + r + c); const P = pos(s);
  return dist(W, P[0][0], P[0][1], 0) >= 0 && dist(W, P[1][0], P[1][1], 1) >= 0;
}
export const init = () => ({ p: [[N - 1, 4], [0, 4]], w: [WALLS, WALLS], ws: [], turn: 0, n: 0 });
export function move(s, seat, mv) {
  if (!s || s.win != null || !mv || seat !== s.turn) return null;
  const P = pos(s), o = { p: P.map(x => [...x]), w: [...arr(s.w)], ws: [...walls(s)], turn: 1 - seat, n: s.n + 1, last: { seat, k: mv.k } };
  if (mv.k === 'm') { if (!steps(s, seat).some(([r, c]) => r === mv.r && c === mv.c)) return null; o.p[seat] = [mv.r, mv.c]; if (mv.r === goalRow(seat)) { o.win = seat; o.why = 'goal'; } }
  else if (mv.k === 'w') { if (!canWall(s, seat, mv.o, mv.r, mv.c)) return null; o.ws.push(mv.o + mv.r + mv.c); o.w[seat]--; o.last.w = mv.o + mv.r + mv.c; }
  else return null;
  if (o.win == null && o.n >= MAXN) { const W = new Set(o.ws), d = [0, 1].map(i => dist(W, o.p[i][0], o.p[i][1], i)); o.win = d[0] === d[1] ? -1 : d[0] < d[1] ? 0 : 1; o.why = 'count'; }   // 너무 길어지면 끝 줄에 더 가까운 쪽
  return o;
}
export const turn = s => s.turn;
// 가장 짧은 길로 한 칸
export function auto(s, seat) { const W = new Set(walls(s)); let best = null, bd = 1e9; for (const [r, c] of steps(s, seat, W)) { const d = dist(W, r, c, seat); if (d >= 0 && d < bd) { bd = d; best = [r, c]; } } return best ? { k: 'm', r: best[0], c: best[1] } : null; }
// 봇: 상대가 나보다 빠르면 상대 길을 가장 많이 늘리는 벽, 아니면 가장 짧은 길로
export function think(s, seat) {
  const W = new Set(walls(s)), P = pos(s), me = dist(W, P[seat][0], P[seat][1], seat), op = dist(W, P[1 - seat][0], P[1 - seat][1], 1 - seat);
  if (arr(s.w)[seat] > 0 && op < me && op <= 5) { let best = null, gain = 0;
    for (const o of ['h', 'v']) for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { if (!canWall(s, seat, o, r, c)) continue; const W2 = new Set(W); W2.add(o + r + c);
      const g = dist(W2, P[1 - seat][0], P[1 - seat][1], 1 - seat) - op - (dist(W2, P[seat][0], P[seat][1], seat) - me); if (g > gain) { gain = g; best = { k: 'w', o, r, c }; } }
    if (best) return best; }
  return auto(s, seat);
}
export const info = (s, seat) => '벽 ' + (arr(s.w)[seat] || 0) + '개';
export const stat = s => ['남은 차례', Math.max(0, MAXN - s.n)];
