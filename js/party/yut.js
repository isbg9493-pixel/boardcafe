// 🎋 윷놀이 규칙(반 전체 · 2~4팀) — 화면과 상관없는 계산만. TV(진행 화면)가 공용 윷판이고, 차례인 팀의 아이패드나 TV에서 던지고 말을 고른다
// 윷판 칸 번호: 바깥 0~19(0 = 출발이자 도착 칸, 오른쪽 아래. 반시계 방향으로 5 = 오른쪽 위 · 10 = 왼쪽 위 · 15 = 왼쪽 아래)
//   지름길: 5 → 20 → 21 → 22(가운데) → 23 → 24 → 15   ·   10 → 25 → 26 → 22 → 27 → 28 → 0
//   모퉁이(5·10)와 가운데(22)에 "딱 멈췄다가" 다음에 움직일 때만 지름길로 꺾는다. 지나가기만 하면 가던 길로 간다
// 말 위치: HOME(-1) 아직 안 나옴 · 0~28 판 위 · DONE(99) 들어옴(한 바퀴를 돌아 0 을 지나쳐 나감)
// 상태 s = { n(팀 수), k(말 수), pos[팀][말], prev[팀][말](바로 앞 칸 — 빽도용), turn, ph: throw | move, pend[던져서 나온 것들], bonus(잡아서 얻은 더 던지기), cnt, last?{ r, st[윷가락 4개 1=배], by }, lm?{ team, from, to, r, cap, n }, win?, pts?, why? }
import { placePts } from '../games/place.js';
export const HOME = -1, DONE = 99, NAME = { '-1': '빽도', 1: '도', 2: '개', 3: '걸', 4: '윷', 5: '모' };
const A = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
export function init(n, k = 4) { return { n, k, pos: Array.from({ length: n }, () => Array(k).fill(HOME)), prev: Array.from({ length: n }, () => Array(k).fill(HOME)), turn: 0, ph: 'throw', pend: [], bonus: 0, cnt: 0 }; }
// 윷가락 4개(배가 나올 확률 0.6). 0번 가락에 표시가 있어서, 그것만 배면 빽도
export function roll() { const st = [0, 1, 2, 3].map(() => (Math.random() < 0.6 ? 1 : 0)), c = st[0] + st[1] + st[2] + st[3]; return { st, r: c === 0 ? 5 : c === 1 && st[0] ? -1 : c }; }
function stepOnce(cur, first, prev) {
  if (cur === 5) return first ? 20 : 6;
  if (cur === 10) return first ? 25 : 11;
  if (cur === 22) return first || prev === 26 ? 27 : 23;
  if (cur === 19 || cur === 28) return 0;
  if (cur === 24) return 15;
  if (cur === 21 || cur === 26) return 22;
  return cur + 1;
}
// 말 하나가 r 만큼 갔을 때: { to, prev, path[지나간 칸] } · 못 움직이면 null
export function walk(p, pv, r) {
  if (p === DONE) return null;
  if (r === -1) { if (p === HOME) return null; const to = pv === HOME ? 0 : pv; return { to, prev: p, path: [to] }; }
  let cur = p === HOME ? 0 : p, entered = p !== HOME, prev = pv; const path = [];
  for (let i = 0; i < r; i++) {
    if (cur === 0 && entered) return { to: DONE, prev: 0, path: [...path, DONE] };   // 도착 칸에서 한 걸음 더 → 들어옴
    const nx = stepOnce(cur, i === 0 && entered, prev); prev = cur; cur = nx; entered = true; path.push(cur);
  }
  return { to: cur, prev, path };
}
const copy = s => ({ n: s.n, k: s.k, pos: A(s.pos).map(x => [...A(x)]), prev: A(s.prev).map(x => [...A(x)]), turn: s.turn, ph: s.ph, pend: [...A(s.pend)], bonus: s.bonus || 0, cnt: s.cnt || 0, ...(s.last ? { last: s.last } : {}) });
// 지금 팀이 둘 수 있는 수: [{ pi(pend 번호), i(말 번호 — 같은 칸에 업힌 말은 하나만), to }]
export function legal(s, team) {
  const out = [], pos = A(A(s.pos)[team]), prev = A(A(s.prev)[team]);
  A(s.pend).forEach((r, pi) => { const seen = new Set(); pos.forEach((p, i) => { if (p === DONE || seen.has(p)) return; const w = walk(p, prev[i], r); if (!w) return; seen.add(p); out.push({ pi, i, to: w.to }); }); });
  return out;
}
function endTurn(s) { s.pend = []; if (s.bonus > 0) { s.bonus--; s.ph = 'throw'; } else { s.turn = (s.turn + 1) % s.n; s.ph = 'throw'; } return s; }
function settle(s, team) {   // 남은 수가 있으면 계속, 없으면 더 던지거나 차례를 넘긴다
  if (s.pend.length && legal(s, team).length) { s.ph = 'move'; return s; }
  return endTurn(s);
}
// mv = { k: 'throw' } · { k: 'move', pi, i }.  rnd 는 시험할 때만 바꾼다
export function move(s0, team, mv, rnd = roll) {
  if (!s0 || s0.win != null || s0.turn !== team || !mv) return null;
  const s = copy(s0); s.cnt++;
  if (mv.k === 'throw') {
    if (s.ph !== 'throw') return null;
    const t = rnd(); s.pend.push(t.r); s.last = { r: t.r, st: t.st, by: team }; delete s.lm;
    if (t.r >= 4) return s;   // 윷·모는 한 번 더
    return settle(s, team);
  }
  if (mv.k !== 'move' || s.ph !== 'move') return null;
  const r = s.pend[mv.pi], p = s.pos[team][mv.i]; if (r == null || p == null) return null;
  const w = walk(p, s.prev[team][mv.i], r); if (!w) return null;
  const grp = p === HOME ? [mv.i] : s.pos[team].map((x, j) => (x === p ? j : -1)).filter(j => j >= 0);   // 업힌 말은 같이 간다
  for (const j of grp) { s.pos[team][j] = w.to; s.prev[team][j] = w.to === DONE ? HOME : w.prev; }
  let cap = 0;
  if (w.to !== DONE) for (let t = 0; t < s.n; t++) if (t !== team) s.pos[t].forEach((x, j) => { if (x === w.to) { s.pos[t][j] = HOME; s.prev[t][j] = HOME; cap++; } });
  if (cap) s.bonus++;   // 잡으면 한 번 더 던진다
  s.pend.splice(mv.pi, 1); s.lm = { team, from: p, to: w.to, r, cap, n: grp.length };
  if (s.pos[team].every(x => x === DONE)) { s.win = team; s.why = 'home'; s.pts = placePts(score(s)); s.pend = []; return s; }
  return settle(s, team);
}
export const turn = s => s.turn;
// 판세 점수(순위용): 들어온 말 100점 + 판 위 말은 조금
export const score = s => A(s.pos).map(ps => A(ps).reduce((a, p) => a + (p === DONE ? 100 : p === HOME ? 0 : 10), 0));
export const homeCount = (s, t) => A(A(s.pos)[t]).filter(p => p === HOME).length, doneCount = (s, t) => A(A(s.pos)[t]).filter(p => p === DONE).length;
// 저절로 두기(시간 초과 · 「대신 두기」): 잡을 수 있으면 잡고, 들어올 수 있으면 들어오고, 아니면 가장 앞선 말
export function auto(s, team) {
  if (s.ph === 'throw') return { k: 'throw' };
  const L = legal(s, team); if (!L.length) return null;
  const others = new Set(A(s.pos).flatMap((ps, t) => (t === team ? [] : A(ps).filter(p => p >= 0 && p !== DONE)))), rank = m => (others.has(m.to) ? 3 : m.to === DONE ? 2 : 1) * 1000 + (m.to === DONE ? 0 : m.to);
  const m = [...L].sort((a, b) => rank(b) - rank(a))[0]; return { k: 'move', pi: m.pi, i: m.i };
}
