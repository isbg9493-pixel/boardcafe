// 🕵️ 다빈치 코드 규칙 — 검정·하양 0~11 타일 24개. 상대의 숨긴 타일 숫자를 추리해 모두 밝히면 이긴다
// 타일 번호 t = 숫자*2 + 색(0 검정 · 1 하양) → 번호 순서가 곧 놓는 순서(같은 숫자면 검정이 왼쪽)
// 상태 s = { hands[자리][{ t, r(공개 1), d(이번에 뽑은 타일 1) }], pool[], turn, ph: g(추리) | m(맞혀서 한 번 더 할지), n, out[자리 탈락 1], ord[탈락 순서], lg?{ by, to, i, v, ok }, win?, pts?, why? }
import { finish, shuffle, arr } from '../place.js';
export const numOf = t => t >> 1, colorOf = t => t & 1;
const hand = (s, i) => arr(arr(s.hands)[i]);
const copy = s => ({ hands: arr(s.hands).map(h => arr(h).map(x => ({ t: x.t, r: x.r ? 1 : 0, d: x.d ? 1 : 0 }))), pool: [...arr(s.pool)], turn: s.turn, ph: s.ph, n: s.n, out: [...arr(s.out)], ord: [...arr(s.ord)] });
const aliveOf = s => s.out.map((o, i) => (o ? -1 : i)).filter(i => i >= 0);

function draw(s, seat) { if (!s.pool.length) return; const t = s.pool.pop(); s.hands[seat].push({ t, r: 0, d: 1 }); s.hands[seat].sort((a, b) => a.t - b.t); }
export function init(n) {
  const pool = shuffle(Array.from({ length: 24 }, (_, i) => i)), per = n === 4 ? 3 : 4;
  const s = { hands: Array.from({ length: n }, () => pool.splice(0, per).sort((a, b) => a - b).map(t => ({ t, r: 0, d: 0 }))), pool, turn: 0, ph: 'g', n: 0, out: Array(n).fill(0), ord: [] };
  draw(s, 0); return s;
}
function checkOut(s, seat) { if (!s.out[seat] && s.hands[seat].every(x => x.r)) { s.out[seat] = 1; s.ord.push(seat); } }
function settle(s) {   // 한 명 남으면 끝: 남은 사람 1등, 늦게 탈락할수록 높은 순위
  const alive = aliveOf(s); if (alive.length > 1) return s;
  const score = s.out.map((o, i) => (o ? s.ord.indexOf(i) : s.out.length));
  return finish(s, score, 'last');
}
function next(s) {
  s.hands[s.turn].forEach(x => { x.d = 0; });
  const n = s.out.length; let t = s.turn;
  do { t = (t + 1) % n; } while (s.out[t]);
  s.turn = t; s.ph = 'g'; draw(s, t); return s;
}
// mv = { k: 'g', to, i, v } to 자리의 i번째 타일이 v 라고 추리 · { k: 'stop' } 맞힌 뒤 멈추기
export function move(s0, seat, mv) {
  if (!s0 || s0.win != null || s0.turn !== seat || !mv) return null;
  const s = copy(s0); s.n++;
  if (mv.k === 'stop') { if (s.ph !== 'm') return null; return next(s); }
  if (mv.k !== 'g' || mv.to === seat || s.out[mv.to] !== 0 || !Number.isInteger(mv.v) || mv.v < 0 || mv.v > 11) return null;
  const tile = s.hands[mv.to][mv.i]; if (!tile || tile.r) return null;
  const ok = numOf(tile.t) === mv.v; s.lg = { by: seat, to: mv.to, i: mv.i, v: mv.v, ok: ok ? 1 : 0 };
  if (ok) { tile.r = 1; checkOut(s, mv.to); s.ph = 'm'; if (aliveOf(s).length === 1) return settle(s); return s; }
  const mine = s.hands[seat].find(x => x.d) || s.hands[seat].find(x => !x.r);   // 틀리면 뽑은 타일(없으면 가장 작은 숨긴 타일)을 공개
  if (mine) mine.r = 1;
  checkOut(s, seat);
  if (aliveOf(s).length === 1) return settle(s);
  return next(s);
}
export const turn = s => s.turn;
export function auto(s, seat) {   // 시간 초과: 맞힌 뒤면 멈추고, 아니면 아무 타일이나 찍는다
  if (s.ph === 'm') return { k: 'stop' };
  const cand = []; arr(s.hands).forEach((h, to) => { if (to !== seat && !arr(s.out)[to]) arr(h).forEach((x, i) => { if (!x.r) cand.push({ to, i }); }); });
  const c = cand[Math.floor(Math.random() * cand.length)];
  return c ? { k: 'g', to: c.to, i: c.i, v: Math.floor(Math.random() * 12) } : null;
}
export const info = (s, seat) => (arr(s.out)[seat] ? '탈락' : '숨긴 타일 ' + hand(s, seat).filter(x => !x.r).length);
export const stat = s => ['남은 더미', arr(s.pool).length + '개'];

export function think(s, seat) {
  if (s.ph === 'm') return Math.random() < 0.5 ? { k: 'stop' } : think(Object.assign({}, s, { ph: 'g' }), seat);
  const hands = arr(s.hands).map(h => arr(h)), known = new Set(); hands.forEach((h, i) => h.forEach(x => { if (x.r || i === seat) known.add(x.t); }));
  let best = null;
  hands.forEach((h, to) => { if (to === seat || arr(s.out)[to]) return; h.forEach((x, i) => { if (x.r) return;
    let lo = 0, hi = 23; for (let k = i - 1; k >= 0; k--) if (h[k].r) { lo = h[k].t + 1; break; } for (let k = i + 1; k < h.length; k++) if (h[k].r) { hi = h[k].t - 1; break; }
    const cand = []; for (let t = lo; t <= hi; t++) if (colorOf(t) === colorOf(x.t) && !known.has(t)) cand.push(numOf(t));
    if (cand.length && (!best || cand.length < best.cand.length)) best = { to, i, cand }; }); });
  return best ? { k: 'g', to: best.to, i: best.i, v: best.cand[Math.floor(Math.random() * best.cand.length)] } : auto(s, seat);
}
