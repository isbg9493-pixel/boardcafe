// 🔢 루미 타일 규칙(루미큐브류, 2~4명) — 숫자 타일 1~13 × 4색 × 2벌 + 조커 2장 = 106장. 14장씩 받고, 손의 타일을 먼저 다 내려놓으면 이긴다
// 묶음 두 가지: 같은 수 묶음(같은 숫자 · 서로 다른 색 3~4장) · 이어진 수 묶음(같은 색 · 연달은 숫자 3장 이상, 13 다음에 1 은 안 됨). 조커는 아무 타일 대신
// 내 차례: 타일을 내려놓거나(판 위 묶음을 마음대로 다시 짜도 되지만, 끝났을 때 판의 모든 묶음이 맞아야 한다) 한 장 뽑는다
// 첫 등록: 처음 내려놓을 때는 내 타일만으로 만든 묶음의 합이 30 이상이어야 하고, 그때는 판 위 묶음을 건드릴 수 없다
// 타일 번호 t: 0~103 → 숫자 t % 13 + 1 · 색 floor(t / 13) % 4 (같은 타일이 두 장), 104·105 = 조커
// 상태 s = { racks[자리][t…], pool[t…], table[[t…]…], turn, n, open[자리 첫 등록 1], idle(더미가 떨어진 뒤 연달아 넘긴 횟수), lg?{ by, k: play|draw, c(내려놓은 장수) }, win?, pts?, why? }
import { finish, shuffle, arr } from '../place.js';
export const OPEN = 30, HAND = 14;
export const isJ = t => t >= 104, numOf = t => (t % 13) + 1, colorOf = t => Math.floor(t / 13) % 4;
export const valOf = t => (isJ(t) ? 30 : numOf(t));   // 손에 남았을 때의 벌점
const N = s => arr(s.racks).length;
const rack = (s, i) => arr(arr(s.racks)[i]);
const sets = s => arr(s.table).map(arr).filter(x => x.length);

// 묶음 살피기: 맞으면 { ok: 1, kind: 'g'|'r', sum(조커는 대신하는 수로), order(보여 줄 순서) }, 아니면 { ok: 0, order }
export function check(ids) {
  ids = arr(ids); const js = ids.filter(isJ), ts = ids.filter(t => !isJ(t)).sort((a, b) => numOf(a) - numOf(b) || colorOf(a) - colorOf(b)), bad = { ok: 0, order: [...ts, ...js] };
  if (ids.length < 3) return bad;
  if (!ts.length) return bad;   // 조커만으로는 묶음이 안 된다
  const n0 = numOf(ts[0]);
  if (ts.length > 1 && ts.every(t => numOf(t) === n0)) return new Set(ts.map(colorOf)).size === ts.length && ids.length <= 4 ? { ok: 1, kind: 'g', sum: n0 * ids.length, order: [...ts, ...js] } : bad;   // 같은 수 묶음
  const c0 = colorOf(ts[0]);   // 이어진 수 묶음
  if (!ts.every(t => colorOf(t) === c0) || ids.length > 13) return bad;
  let gaps = 0; for (let i = 1; i < ts.length; i++) { const d = numOf(ts[i]) - numOf(ts[i - 1]); if (d < 1) return bad; gaps += d - 1; }
  let extra = js.length - gaps; if (extra < 0) return bad;
  const lo = numOf(ts[0]), hi = numOf(ts[ts.length - 1]), up = Math.min(extra, 13 - hi), down = extra - up;   // 남는 조커는 큰 쪽부터 붙인다
  if (lo - down < 1) return bad;
  const start = lo - down, order = [], jq = [...js]; let k = 0;
  for (let v = start; v < start + ids.length; v++) { if (k < ts.length && numOf(ts[k]) === v) order.push(ts[k++]); else order.push(jq.pop()); }
  let sum = 0; for (let v = start; v < start + ids.length; v++) sum += v;
  return { ok: 1, kind: 'r', sum, order };
}

export function init(n) {
  const deck = shuffle(Array.from({ length: 106 }, (_, i) => i));
  return { racks: Array.from({ length: n }, (_, i) => deck.slice(i * HAND, (i + 1) * HAND)), pool: deck.slice(n * HAND), table: [], turn: 0, n: 0, open: Array(n).fill(0), idle: 0 };
}
const copy = s => ({ racks: arr(s.racks).map(r => [...arr(r)]), pool: [...arr(s.pool)], table: sets(s).map(x => [...x]), turn: s.turn, n: s.n, open: Array.from({ length: N(s) }, (_, i) => (arr(s.open)[i] ? 1 : 0)), idle: s.idle || 0 });
const key = x => [...x].sort((a, b) => a - b).join(',');
function end(s, why) {   // 다 턴 사람이 1등, 나머지는 남은 타일 벌점이 적은 순
  return finish(s, s.racks.map(r => (r.length ? -r.reduce((a, t) => a + valOf(t), 0) : 1)), why);
}
// 내려놓으려는 판(tb)이 규칙에 맞는지: { ok, used[내 타일에서 쓴 것], sum(새 묶음 합), err }
export function judge(s, seat, tb) {
  tb = arr(tb).map(arr).filter(x => x.length); const old = sets(s).flat(), now = tb.flat(), mine = rack(s, seat);
  if (new Set(now).size !== now.length) return { ok: 0, err: '같은 타일이 두 번 있어요' };
  if (!old.every(t => now.includes(t))) return { ok: 0, err: '판에 있던 타일은 판에 남아 있어야 해요' };
  const used = now.filter(t => !old.includes(t));
  if (!used.every(t => mine.includes(t))) return { ok: 0, err: '내 타일이 아니에요' };
  if (!used.length) return { ok: 0, err: '내 타일을 한 장 이상 내려놓아요' };
  const ck = tb.map(check); if (!ck.every(c => c.ok)) return { ok: 0, used, err: '맞지 않는 묶음이 있어요' };
  let sum = 0;
  if (!arr(s.open)[seat]) {   // 첫 등록: 판 위 묶음은 그대로, 내 타일만으로 만든 묶음의 합이 OPEN 이상
    const before = sets(s).map(key), left = tb.map(key);
    for (const b of before) { const i = left.indexOf(b); if (i < 0) return { ok: 0, used, err: '첫 등록 때는 판 위 묶음을 건드릴 수 없어요' }; left.splice(i, 1); }
    tb.forEach((x, i) => { if (x.every(t => used.includes(t))) sum += ck[i].sum; });
    if (sum < OPEN) return { ok: 0, used, sum, err: '첫 등록은 합이 ' + OPEN + ' 이상이어야 해요 (지금 ' + sum + ')' };
  }
  return { ok: 1, used, sum };
}
// mv = { k: 'play', tb: [[t…]…] } 판 전체를 새로 짠 모습 · { k: 'draw' } 한 장 뽑기(더미가 없으면 그냥 넘김)
export function move(s0, seat, mv) {
  if (s0.win != null || s0.turn !== seat || !mv) return null;
  const s = copy(s0), n = N(s);
  if (mv.k === 'draw') {
    if (s.pool.length) { s.racks[seat].push(s.pool.pop()); s.idle = 0; } else s.idle++;
    s.lg = { by: seat, k: 'draw' }; s.n++;
    if (!s.pool.length && s.idle >= n) return end(s, 'stuck');   // 더미도 없고 모두 넘겼다
    s.turn = (seat + 1) % n; return s;
  }
  if (mv.k !== 'play') return null;
  const j = judge(s0, seat, mv.tb); if (!j.ok) return null;
  s.table = arr(mv.tb).map(arr).filter(x => x.length).map(x => check(x).order);
  s.racks[seat] = s.racks[seat].filter(t => !j.used.includes(t)); s.open[seat] = 1; s.idle = 0; s.n++; s.lg = { by: seat, k: 'play', c: j.used.length };
  if (!s.racks[seat].length) return end(s, 'out');
  s.turn = (seat + 1) % n; return s;
}
export const turn = s => s.turn;
export const auto = () => ({ k: 'draw' });
export const info = (s, seat) => '타일 ' + rack(s, seat).length + '장' + (arr(s.open)[seat] ? '' : ' · 등록 전');
export const stat = s => ['남은 더미', arr(s.pool).length + '장'];

// 손에서 바로 만들 수 있는 묶음 찾기(이어진 수 먼저, 남은 것으로 같은 수) — 봇과 도우미가 쓴다
export function findSets(tiles) {
  let left = arr(tiles).filter(t => !isJ(t)); const out = [];
  for (let c = 0; c < 4; c++) {
    const byNum = {}; left.filter(t => colorOf(t) === c).forEach(t => { byNum[numOf(t)] = byNum[numOf(t)] == null ? t : byNum[numOf(t)]; });
    let run = [];
    for (let v = 1; v <= 14; v++) { if (byNum[v] != null) run.push(byNum[v]); else { if (run.length >= 3) out.push(run); run = []; } }
  }
  left = left.filter(t => !out.flat().includes(t));
  for (let v = 1; v <= 13; v++) { const byCol = {}; left.filter(t => numOf(t) === v).forEach(t => { byCol[colorOf(t)] = t; }); const g = Object.values(byCol); if (g.length >= 3) out.push(g); }
  return out;
}
// 봇: 손에서 묶음을 만들어 내려놓고(첫 등록은 합 30 이상일 때만), 등록한 뒤에는 판 위 묶음 끝에 한 장씩 붙인다. 할 게 없으면 뽑는다
export function think(s, seat) {
  let mine = rack(s, seat); const tb = sets(s).map(x => [...x]), fresh = findSets(mine);
  if (!arr(s.open)[seat]) {
    const sum = fresh.reduce((a, x) => a + check(x).sum, 0);
    return sum >= OPEN ? { k: 'play', tb: [...tb, ...fresh] } : { k: 'draw' };
  }
  let put = fresh.length > 0; tb.push(...fresh); mine = mine.filter(t => !fresh.flat().includes(t));
  for (let again = true; again;) { again = false;
    for (const t of mine) { const i = tb.findIndex(x => check([...x, t]).ok); if (i >= 0) { tb[i].push(t); mine = mine.filter(x => x !== t); put = again = true; break; } } }
  const mv = put ? { k: 'play', tb } : { k: 'draw' };
  return mv.k === 'play' && !judge(s, seat, tb).ok ? { k: 'draw' } : mv;
}
