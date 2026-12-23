// 🔤 주제 빙고 — 테이블 게임용 껍데기(방에서 2~6명 · 리그전 · 팀 대 팀). 규칙 계산은 party/bingo.js
// 테이블 상태 S = { p: 빙고 상태({ ph: fill | call | end, order['k자리'…], turn, called[] }), x: { topic(주제), size(3), goal(2줄), b: { 자리: { 칸: 낱말 } } }, n, ta, win?, pts?, why? }
// 흐름: 채우기(FILL 초 · 모두 다 채우면 바로) → 돌아가며 부르기 → 누가 goal 줄을 만들면 끝(더 부를 낱말이 아무에게도 없어도 끝). 주제는 무작위
import * as B from '../../party/bingo.js';
import { finish, arr } from '../place.js';
export const FILL = 90, SIZE = 3, LINES = 2;
export const init = n => ({ p: { ph: 'fill' }, x: { topic: B.TOPICS[Math.floor(Math.random() * B.TOPICS.length)], size: SIZE, goal: LINES, seats: n }, n: 0 });
export const boardOf = (S, seat) => ((S.x && S.x.b) || {})[seat] || {};
export const sec = (S, base) => (S.p.ph === 'fill' ? FILL : base);   // 이 단계의 제한 시간(테이블 시계가 쓴다)
const seatOf = key => +String(key).slice(1);
const allFull = S => Array.from({ length: S.x.seats }, (_, i) => B.filled(boardOf(S, i), S.x.size)).every(v => v >= S.x.size * S.x.size);
function settle(S, p, now) {
  const x = S.x, set = B.calledSet(p), seats = Array.from({ length: x.seats }, (_, i) => i), ln = seats.map(i => B.lines(boardOf(S, i), x.size, set));
  const out = { p, x, n: (S.n || 0) + 1 }; if (now != null) out.ta = now;
  if (Math.max(...ln) >= x.goal || seats.every(i => !B.callable(boardOf(S, i), x.size, set).length)) { p.ph = 'end'; return finish(out, seats.map(i => ln[i] * 100 + B.marks(boardOf(S, i), x.size, set).filter(Boolean).length), 'score'); }
  return out;
}
// mv = { k: 'w', i, w }(칸에 낱말 쓰기) · { k: 'start' }(채우기 끝) · { k: 'call', w } · { k: 'skip' }
export function move(S, seat, mv, now) {
  if (!S || S.win != null || !mv || !S.x) return null; const p = S.p, x = S.x;
  if (p.ph === 'fill') {
    if (mv.k === 'w') {
      if (!(mv.i >= 0 && mv.i < x.size * x.size)) return null; const w = String(mv.w == null ? '' : mv.w).trim().slice(0, 12), b = Object.assign({}, x.b), mine = Object.assign({}, b[seat]);
      if ((mine[mv.i] || '') === w) return null; if (w) mine[mv.i] = w; else delete mine[mv.i]; b[seat] = mine;
      const o = { p, x: Object.assign({}, x, { b }), n: (S.n || 0) + 1 }; if (S.ta != null) o.ta = S.ta; return o;
    }
    if (mv.k !== 'start' || !(now == null || now > (S.ta || 0) + FILL * 1000 || allFull(S))) return null;
    return settle(S, { ph: 'call', order: Array.from({ length: x.seats }, (_, i) => 'k' + i), turn: 0, called: [] }, now);
  }
  if (p.ph !== 'call') return null;
  const q = mv.k === 'call' ? B.call(p, { k: 'call', w: mv.w, by: 'k' + seat }, now) : mv.k === 'skip' ? B.skip(p, 'k' + seat, now) : null;
  return q ? settle(S, q, now) : null;
}
export const turn = S => (S.p.ph === 'call' ? seatOf(arr(S.p.order)[(S.p.turn || 0) % arr(S.p.order).length]) : -1);
export function auto(S, seat) { const w = B.callable(boardOf(S, seat), S.x.size, B.calledSet(S.p)); return w.length ? { k: 'call', w: w[Math.floor(Math.random() * w.length)] } : { k: 'skip' }; }
export const tick = (S, now) => (S.p.ph === 'fill' && (now > (S.ta || 0) + FILL * 1000 || (allFull(S) && now > (S.ta || 0) + 3000)) ? { k: 'start' } : null);
export const info = (S, seat) => (S.p.ph === 'fill' ? B.filled(boardOf(S, seat), S.x.size) + '칸 채움' : B.lines(boardOf(S, seat), S.x.size, B.calledSet(S.p)) + '줄');
export const stat = S => ['주제', S.x.topic];
export const hint = S => (S.p.ph === 'fill' ? '주제에 맞는 낱말을 칸마다 채워요' : '');
