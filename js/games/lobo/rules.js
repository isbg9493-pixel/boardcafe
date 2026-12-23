// 🤖 로보 77 규칙 — 원작 룰북 대조(2026-12-23): 55장 = 0 ×4 · -10 ×4 · ×2 ×4 · 방향 바꾸기 ×5 · 11·22·33·44·55·66 한 장씩 · 10 ×8 · 2~9 세 장씩. 칩 3개, 손패 5장(내면 바로 한 장 뽑는다)
// 차례마다 카드 한 장을 내고 합을 말한다. 합이 11의 배수(11·22…66)가 되면 칩 하나를 잃고, 77 이상이 되면 칩 하나를 잃고 그 판이 끝난다(합 0 에서 새로 나눠 줌)
// 칩이 0개여도 아직 살아 있다('헤엄치는 중'). 그 상태에서 또 잃으면 탈락. 마지막까지 남으면 승리
// 카드: 숫자는 그 값(-10 포함) · REV = 방향 바꾸기(합 그대로) · X2 = 다음 사람이 두 장을 낸다(합 그대로 · ×2 를 받은 사람은 첫 장으로 ×2 를 못 낸다 — 손패가 전부 ×2 일 때만 빼고)
// 상태 s = { h, dk, sum, turn, dir, two(이번 차례에 더 내야 하는 장 수 0~2), x2?(방금 ×2 를 받았다), lf[자리별 칩], out[자리별 탈락 순서 0 = 살아 있음], oc(탈락 수), n, last?, win?, pts?, why? }
// 77 이상일 때 '칩 전부'라고 옮긴 자료도 있으나 여러 판본 설명이 '칩 하나'라 그쪽을 따랐다
import { finish, shuffle, arr, at } from '../place.js';
export const REV = 100, X2 = 200, CHIPS = 3, HAND = 5, MAXN = 600;
export const FULL = [0, 0, 0, 0, -10, -10, -10, -10, X2, X2, X2, X2, REV, REV, REV, REV, REV, 11, 22, 33, 44, 55, 66, ...Array(8).fill(10), ...[2, 3, 4, 5, 6, 7, 8, 9].flatMap(v => [v, v, v])];
export const isNum = c => c < REV, hands = s => arr(s.lf).map((_, i) => at(s.h, i));
const alive = o => o.out.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
const nextOf = (o, seat) => { const n = o.h.length; let t = seat; do t = ((t + o.dir) % n + n) % n; while (o.out[t] && t !== seat); return t; };
function refill(o) { if (o.dk.length) return; const left = [...FULL]; for (const c of o.h.flat()) { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1); } o.dk = shuffle(left); }
function deal(o) { o.dk = shuffle(FULL); o.h = o.h.map((_, i) => (o.out[i] ? [] : o.dk.splice(0, HAND))); o.sum = 0; o.two = 0; delete o.x2; }
export function init(n) { const o = { h: Array.from({ length: n }, () => []), out: Array(n).fill(0), oc: 0, lf: Array(n).fill(CHIPS), turn: 0, dir: 1, n: 0 }; deal(o); return o; }
const scores = o => o.out.map((v, i) => (v ? v : 100 + o.lf[i]));
export function move(s, seat, mv) {
  if (!s || s.win != null || !mv || seat !== s.turn || mv.k !== 'play') return null;
  const o = { h: hands(s).map(x => [...x]), dk: [...arr(s.dk)], sum: s.sum || 0, turn: seat, dir: s.dir, two: s.two || 0, lf: [...arr(s.lf)], out: [...arr(s.out)], oc: s.oc || 0, n: s.n + 1 }, H = o.h[seat];
  const i = H.indexOf(mv.c); if (i < 0) return null; const c = mv.c;
  if (c === X2 && s.x2 && H.some(x => x !== X2)) return null;
  H.splice(i, 1); refill(o); if (o.dk.length) H.push(o.dk.pop());
  o.last = { seat, c, from: o.sum }; let lose = false, end = false;
  if (isNum(c)) { o.sum += c; if (o.sum >= 77) { lose = end = true; } else if (c !== 0 && o.sum > 0 && o.sum % 11 === 0) lose = true; }
  else if (c === REV) o.dir = -o.dir;
  o.last.sum = o.sum;
  if (lose) { o.last.lose = 1; if (o.lf[seat] > 0) o.lf[seat]--; else { o.out[seat] = ++o.oc; o.h[seat] = []; o.last.dead = 1; } }
  const A = alive(o);
  if (A.length <= 1) return finish(o, scores(o), 'last');
  if (end) { o.last.end = 1; deal(o); o.turn = nextOf(o, seat); }
  else if (o.out[seat]) { o.two = 0; o.turn = nextOf(o, seat); }
  else if (c === X2) { o.two = 2; o.x2 = 1; o.turn = nextOf(o, seat); }
  else if (o.two > 1) { o.two = 1; }   // 두 장 가운데 한 장을 냈다 → 한 장 더
  else { o.two = 0; o.turn = nextOf(o, seat); }
  if (o.n >= MAXN) finish(o, scores(o), 'count');
  return o;
}
export const turn = s => s.turn;
const okX2 = (s, H, c) => !(c === X2 && s.x2 && H.some(x => x !== X2));
// 그 카드를 내면 칩을 잃는가(0 안전 · 1 칩 하나 · 2 판까지 끝남)
export const risk = (s, c) => { if (!isNum(c)) return 0; const t = (s.sum || 0) + c; return t >= 77 ? 2 : c !== 0 && t > 0 && t % 11 === 0 ? 1 : 0; };
export function auto(s, seat) { const H = hands(s)[seat].filter(c => okX2(s, H0(s, seat), c)); const safe = H.filter(c => risk(s, c) === 0); return { k: 'play', c: (safe.length ? safe : H.sort((a, b) => risk(s, a) - risk(s, b)))[0] }; }
const H0 = (s, seat) => hands(s)[seat];
// 봇: 안전한 숫자 가운데 큰 것부터(특수 카드는 위험할 때 쓰려고 아껴 둔다)
export function think(s, seat) {
  const H = H0(s, seat).filter(c => okX2(s, H0(s, seat), c)), safe = H.filter(c => risk(s, c) === 0), nums = safe.filter(c => isNum(c) && c > 0).sort((a, b) => b - a);
  if (nums.length) return { k: 'play', c: nums[0] };
  if (safe.length) return { k: 'play', c: safe.sort((a, b) => (a === 0 ? -1 : 0) - (b === 0 ? -1 : 0))[0] };
  return auto(s, seat);
}
export const info = (s, seat) => (arr(s.out)[seat] ? '탈락' : arr(s.lf)[seat] > 0 ? '칩 ' + '●'.repeat(arr(s.lf)[seat]) : '🏊 마지막 기회');
export const stat = s => ['지금 합', s.sum || 0];
