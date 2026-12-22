// 🟦 땅따먹기 블록 규칙(블로커스류) — 조각 21개를 번갈아 놓는다. 내 조각끼리는 꼭짓점만 닿아야 하고 변은 닿으면 안 된다
// 2명 = 14×14(시작 칸 두 곳) · 3~4명 = 20×20(네 귀퉁이). 아무도 더 못 놓으면 끝, 놓은 칸 수가 점수
// 상태 s = { sz, b(sz*sz 글자: '0' 빈칸 · '1'~'4' 자리+1), used[자리별 21글자 '0'/'1'], turn, n, lp?[방금 놓은 칸], win?, pts?, why? }
import { finish, arr } from '../place.js';
const RAW = ['X', 'XX', 'XXX', 'XX/X.', 'XXXX', 'XXX/X..', 'XXX/.X.', 'XX/XX', 'XX./.XX', 'XXXXX', 'XXXX/X...', 'XXXX/.X..', 'XXX/XX.', 'XXX/X.X', 'XXX./..XX', 'XXX/.X./.X.', 'XXX/X../X..', 'XX./.XX/..X', 'X../XXX/..X', 'X../XXX/.X.', '.X./XXX/.X.'];
const norm = cs => { const mx = Math.min(...cs.map(c => c[0])), my = Math.min(...cs.map(c => c[1])); return cs.map(c => [c[0] - mx, c[1] - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const key = cs => cs.map(c => c.join(',')).join(';');
const turnR = cs => norm(cs.map(([x, y]) => [-y, x])), mirror = cs => norm(cs.map(([x, y]) => [-x, y]));
// ORI[p] = 그 조각의 서로 다른 모양들(돌리기·뒤집기), 각 모양 = [[x, y]…]
export const ORI = RAW.map(r => {
  let cs = norm(r.split('/').flatMap((row, y) => [...row].map((ch, x) => (ch === 'X' ? [x, y] : null)).filter(Boolean)));
  const out = [], seen = new Set();
  for (let f = 0; f < 2; f++) { for (let k = 0; k < 4; k++) { if (!seen.has(key(cs))) { seen.add(key(cs)); out.push(cs); } cs = turnR(cs); } cs = mirror(cs); }
  return out;
});
export const SIZE = ORI.map(o => o[0].length);
const find = (p, cs) => ORI[p].findIndex(o => key(o) === key(cs));
export const rot = (p, o) => find(p, turnR(ORI[p][o])), flip = (p, o) => find(p, mirror(ORI[p][o]));
export const startOf = (sz, seat) => (sz === 14 ? [[4, 4], [9, 9]] : [[0, 0], [19, 19], [19, 0], [0, 19]])[seat];
const BYSIZE = SIZE.map((_, i) => i).sort((a, b) => SIZE[b] - SIZE[a]);

export function init(n) { const sz = n === 2 ? 14 : 20; return { sz, b: '0'.repeat(sz * sz), used: Array(n).fill('0'.repeat(21)), turn: 0, n: 0 }; }
export const cellsAt = (p, o, x, y) => ORI[p][o].map(([cx, cy]) => [cx + x, cy + y]);
// 이 칸들에 seat 가 놓을 수 있나
export function valid(s, seat, cells) {
  const sz = s.sz, me = String(seat + 1), b = s.b, at = (x, y) => (x < 0 || y < 0 || x >= sz || y >= sz ? '' : b[y * sz + x]);
  let corner = false; const first = !b.includes(me), st = startOf(sz, seat);
  for (const [x, y] of cells) {
    if (at(x, y) !== '0') return false;
    if (at(x + 1, y) === me || at(x - 1, y) === me || at(x, y + 1) === me || at(x, y - 1) === me) return false;
    if (first ? (x === st[0] && y === st[1]) : (at(x + 1, y + 1) === me || at(x - 1, y - 1) === me || at(x + 1, y - 1) === me || at(x - 1, y + 1) === me)) corner = true;
  }
  return corner;
}
// 놓을 수 있는 수 하나(큰 조각부터). 없으면 null
export function findMove(s, seat) {
  const used = arr(s.used)[seat], sz = s.sz, off = Math.floor(Math.random() * sz * sz);
  for (const p of BYSIZE) { if (used[p] === '1') continue;
    for (let o = 0; o < ORI[p].length; o++) for (let k = 0; k < sz * sz; k++) { const i = (k + off) % (sz * sz), x = i % sz, y = (i / sz) | 0; if (valid(s, seat, cellsAt(p, o, x, y))) return { p, o, x, y }; } }
  return null;
}
export const scores = s => arr(s.used).map((_, i) => [...s.b].filter(ch => ch === String(i + 1)).length);
// mv = { p(조각), o(모양), x, y(모양의 왼쪽 위 기준) }
export function move(s, seat, mv) {
  if (!s || s.win != null || s.turn !== seat || !mv || !ORI[mv.p] || !ORI[mv.p][mv.o]) return null;
  const used = [...arr(s.used)]; if (used[seat][mv.p] === '1') return null;
  const cells = cellsAt(mv.p, mv.o, mv.x, mv.y); if (!valid(s, seat, cells)) return null;
  const b = [...s.b]; for (const [x, y] of cells) b[y * s.sz + x] = String(seat + 1);
  used[seat] = used[seat].slice(0, mv.p) + '1' + used[seat].slice(mv.p + 1);
  const out = { sz: s.sz, b: b.join(''), used, turn: seat, n: s.n + 1, lp: cells.map(([x, y]) => y * s.sz + x) };
  for (let k = 1; k <= used.length; k++) { const t = (seat + k) % used.length; if (findMove(out, t)) { out.turn = t; return out; } }   // 놓을 곳이 있는 다음 사람
  return finish(out, scores(out), 'full');
}
export const turn = s => s.turn;
export const auto = (s, seat) => findMove(s, seat);
export const info = (s, seat) => scores(s)[seat] + '칸';
export const stat = s => ['놓은 조각', s.n + '개'];
