// 🔺 파라오 코드 규칙 — 주사위 세 개(8면·10면·12면)의 수 가운데 둘 또는 셋을 한 번씩 써서 + − × ÷ 로 보물 타일의 수를 만든다. 모두 동시에
// 원작(룰북 요약 대조 2026-12-23): 타일 10장이 판에, 한 판에 한 사람 한 장, 첫 사람이 가져가면 모래시계(30초), 타일마다 황금 풍뎅이(점수). 타일의 수·점수 표는 확인하지 못해 아래 표는 새로 짰다
// 교실용으로 바꾼 것: 식을 기기가 검사하므로 틀린 식 벌점이 없다 · ROUNDS 판으로 끝 · 한 판 제한 시간이 있고 첫 사람이 가져가면 20초만 남는다
// 층(아래부터) 4장 1점(1~20) · 3장 2점(21~50) · 2장 3점(51~120) · 1장 5점(121~). 상태 s = { d[주사위 3], t[타일 10: 수 · 가져갔으면 0], sc, got[자리별 이번 판에 가져갔나], rd, n, ft?(첫 사람이 가져간 시각), last?, win?, pts?, why? }
// 수 mv = { k: 'take', i(타일 자리), e: { d: [주사위 자리 2~3개], o: [연산 1~2개 '+', '-', '*', '/'], g: 0 괄호 없음 · 1 (앞 둘) · 2 (뒤 둘) } } · { k: 'next', rd } 시간이 다 돼 다음 판
import { finish, arr } from '../place.js';
export const ROUNDS = 8, LEVELS = [[4, 1, 1, 20], [3, 2, 21, 50], [2, 3, 51, 120], [1, 5, 121, 400]], SIDES = [8, 10, 12], RUSH = 20000;
export const levelOf = i => (i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3), pointOf = i => LEVELS[levelOf(i)][1];
const ap = (a, o, b) => (a == null || b == null ? null : o === '+' ? [a[0] * b[1] + b[0] * a[1], a[1] * b[1]] : o === '-' ? [a[0] * b[1] - b[0] * a[1], a[1] * b[1]] : o === '*' ? [a[0] * b[0], a[1] * b[1]] : o === '/' && b[0] !== 0 ? [a[0] * b[1], a[1] * b[0]] : null);
const hi = o => o === '*' || o === '/';
// 식의 값(자연수가 아니면 null). 괄호가 없으면 곱셈·나눗셈 먼저
export function evalE(dice, e) {
  const d = arr(e && e.d), o = arr(e && e.o); if (d.length < 2 || d.length > 3 || o.length !== d.length - 1 || new Set(d).size !== d.length || !d.every(i => i >= 0 && i < 3) || !o.every(x => '+-*/'.includes(x) && x.length === 1)) return null;
  const v = d.map(i => [dice[i], 1]); let r;
  if (d.length === 2) r = ap(v[0], o[0], v[1]);
  else { const g = e.g || (hi(o[1]) && !hi(o[0]) ? 2 : 1); r = g === 2 ? ap(v[0], o[0], ap(v[1], o[1], v[2])) : ap(ap(v[0], o[0], v[1]), o[1], v[2]); }
  if (!r || r[1] === 0 || r[0] % r[1] !== 0) return null; return r[0] / r[1];
}
export const textE = (dice, e) => { const d = arr(e.d), o = arr(e.o), S = { '+': '+', '-': '−', '*': '×', '/': '÷' }, x = d.map(i => dice[i]); return d.length === 2 ? `${x[0]} ${S[o[0]]} ${x[1]}` : e.g === 1 ? `(${x[0]} ${S[o[0]]} ${x[1]}) ${S[o[1]]} ${x[2]}` : e.g === 2 ? `${x[0]} ${S[o[0]]} (${x[1]} ${S[o[1]]} ${x[2]})` : `${x[0]} ${S[o[0]]} ${x[1]} ${S[o[1]]} ${x[2]}`; };
// 이 주사위로 만들 수 있는 수 → 식 하나씩
export function reach(dice) {
  const m = new Map(), ops = ['+', '-', '*', '/'], put = e => { const v = evalE(dice, e); if (v != null && v > 0 && !m.has(v)) m.set(v, e); };
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { if (a === b) continue; for (const o of ops) put({ d: [a, b], o: [o], g: 0 }); const c = 3 - a - b; for (const o1 of ops) for (const o2 of ops) for (const g of [0, 1, 2]) put({ d: [a, b, c], o: [o1, o2], g }); }
  return m;
}
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// 판을 편다: 빈 자리를 채우고, 사람 수 + 1 장 이상은 만들 수 있게 주사위를 굴린다(쉬운 층은 만들 수 있는 수로 채운다)
function setup(o) {
  for (let k = 0; k < 40; k++) { o.d = SIDES.map(x => rnd(1, x)); const R = [...reach(o.d).keys()];
    o.t = o.t.map((v, i) => { if (v) return v; const [, , lo, up] = LEVELS[levelOf(i)], pool = R.filter(x => x >= lo && x <= up && !o.t.includes(x)); return pool.length && Math.random() < 0.7 ? pool[rnd(0, pool.length - 1)] : (() => { let x; do x = rnd(lo, Math.min(up, lo + 80)); while (o.t.includes(x)); return x; })(); });
    if (o.t.filter(v => R.includes(v)).length >= Math.min(6, o.sc.length + 1)) break; }
  o.got = o.sc.map(() => 0); delete o.ft; return o;
}
export function init(n) { return setup({ t: Array(10).fill(0), sc: Array(n).fill(0), rd: 0, n: 0 }); }
const nextRound = o => { o.rd++; if (o.rd >= ROUNDS) return finish(o, o.sc, 'score'); o.t = o.t.map(v => (v < 0 ? 0 : v)); return setup(o); };
export function move(s, seat, mv, now) {
  if (!s || s.win != null || !mv) return null;
  const o = { d: [...arr(s.d)], t: Array.from({ length: 10 }, (_, i) => arr(s.t)[i] || 0), sc: [...arr(s.sc)], got: s.sc.map ? arr(s.sc).map((_, i) => arr(s.got)[i] || 0) : [], rd: s.rd || 0, n: s.n + 1 };
  if (s.ft != null) o.ft = s.ft;
  if (mv.k === 'next') { if (mv.rd !== o.rd) return null; o.last = { k: 'next' }; return nextRound(o); }
  if (mv.k !== 'take' || seat < 0 || o.got[seat] || !(o.t[mv.i] > 0) || evalE(o.d, mv.e) !== o.t[mv.i]) return null;
  o.sc[seat] += pointOf(mv.i); o.got[seat] = 1; o.last = { k: 'take', seat, i: mv.i, v: o.t[mv.i], tx: textE(o.d, mv.e), p: pointOf(mv.i) }; o.t[mv.i] = -1;
  if (o.got.every(x => x)) return nextRound(o);
  o.ta = s.ta; if (o.ft == null) o.ft = now != null ? now : (s.ta || 0);   // 시계는 그대로, 첫 사람이 가져간 때부터 20초
  return o;
}
export const turn = () => -1;
export const endsAt = (s, sec) => Math.min((s.ta || 0) + sec * 1000, s.ft != null ? s.ft + RUSH : Infinity);
export const sec = (s, base) => (s.ft != null ? Math.max(1, Math.min(base, (s.ft + RUSH - (s.ta || 0)) / 1000)) : base);
export const tick = (s, now, sec) => (now > endsAt(s, sec) ? { k: 'next', rd: s.rd || 0 } : null);
// 봇: 조금 있다가 만들 수 있는 타일 가운데 하나(자리마다 뜸 들이는 시간이 다르다)
export function bots(s, list, now) {
  const got = arr(s.got), who = list.filter(i => !got[i]); if (!who.length) return undefined;
  const k = who[0], idx = list.indexOf(k); if (now < (s.ta || 0) + 9000 + idx * 5000) return null;
  const R = reach(arr(s.d)), T = arr(s.t), can = T.map((v, i) => (v > 0 && R.has(v) ? i : -1)).filter(i => i >= 0); if (!can.length) return null;
  const i = can[((s.rd || 0) + idx * 2) % can.length]; return { seat: k, mv: { k: 'take', i, e: R.get(T[i]) } };
}
export const info = (s, seat) => (arr(s.sc)[seat] || 0) + '점' + (arr(s.got)[seat] ? ' ✅' : '');
export const stat = s => ['판', Math.min(ROUNDS, (s.rd || 0) + 1) + ' / ' + ROUNDS];
