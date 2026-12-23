// 🟥 우노 규칙 — 108장. 가운데 카드와 색이나 숫자(기호)가 같은 카드를 낸다. 손패를 먼저 다 내면 승리
// 카드 = 색(0 빨강 · 1 노랑 · 2 초록 · 3 파랑) × 20 + 값(0~9 숫자 · 10 건너뛰기 · 11 거꾸로 · 12 두 장 먹어) / 80 색 바꾸기 · 81 색 바꾸고 네 장 먹어
// 상태 s = { h[자리별 손패], dk[더미], top(가운데 카드), col(지금 색), turn, dir(1 | -1), dw?(이번 차례에 한 장 뽑았다), n, last?, win?, pts?, why? }
// 수 mv = { k: 'play', c, col?(색 바꾸기 카드일 때) } · { k: 'draw' } 한 장 뽑기(낼 수 있는 카드면 그 카드만 낼 수 있고, 아니면 차례가 넘어간다) · { k: 'pass' } 뽑은 카드를 안 내고 넘기기
// 원작과 다른 점(교실용): "우노!" 외치기 없음 · 먹는 카드 겹치기 없음 · 한 판으로 끝(점수 계산 없음)
import { finish, shuffle, arr, at } from '../place.js';
export const MAXN = 400, WILD = 80, WILD4 = 81;
export const colOf = c => (c >= 80 ? -1 : Math.floor(c / 20)), valOf = c => (c >= 80 ? c : c % 20);
export const FULL = (() => { const d = []; for (let col = 0; col < 4; col++) { d.push(col * 20); for (let v = 1; v <= 12; v++) d.push(col * 20 + v, col * 20 + v); } for (let i = 0; i < 4; i++) d.push(WILD, WILD4); return d; })();
export const hands = s => { const n = Array.isArray(s.h) ? s.h.length : Math.max(-1, ...Object.keys(s.h || {}).map(Number)) + 1; return Array.from({ length: n }, (_, i) => at(s.h, i)); };
export const canPlay = (s, c) => c >= 80 || colOf(c) === s.col || (s.top < 80 && valOf(c) === valOf(s.top));
// 더미가 떨어지면: 전체에서 손패와 가운데 카드를 뺀 나머지를 다시 섞는다
function refill(o) { if (o.dk.length) return; const left = [...FULL]; for (const c of [o.top, ...o.h.flat()]) { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1); } o.dk = shuffle(left); }
const draw = (o, seat, k) => { for (let i = 0; i < k; i++) { refill(o); if (!o.dk.length) return; o.h[seat].push(o.dk.pop()); } };
const nextOf = (o, seat, step = 1) => { const n = o.h.length; return ((seat + o.dir * step) % n + n) % n; };
export function init(n) {
  const dk = shuffle(FULL), h = Array.from({ length: n }, () => dk.splice(0, 7)); let i = dk.findIndex(c => c < 80 && valOf(c) <= 9); const top = dk.splice(i, 1)[0];
  return { h, dk, top, col: colOf(top), turn: 0, dir: 1, n: 0 };
}
export function move(s, seat, mv) {
  if (!s || s.win != null || !mv || seat !== s.turn) return null;
  const o = { h: hands(s).map(x => [...x]), dk: [...arr(s.dk)], top: s.top, col: s.col, turn: s.turn, dir: s.dir, n: s.n + 1 }, H = o.h[seat];
  if (mv.k === 'draw') { if (s.dw) return null; const before = H.length; draw(o, seat, 1); const c = H[H.length - 1]; o.last = { seat, k: 'draw' };
    if (H.length > before && canPlay(o, c)) o.dw = 1; else o.turn = nextOf(o, seat); }
  else if (mv.k === 'pass') { if (!s.dw) return null; o.turn = nextOf(o, seat); o.last = { seat, k: 'pass' }; }
  else if (mv.k === 'play') {
    const c = mv.c, i = s.dw ? (H[H.length - 1] === c ? H.length - 1 : -1) : H.indexOf(c); if (i < 0 || !canPlay(s, c)) return null;
    if (c >= 80 && !(mv.col >= 0 && mv.col <= 3)) return null;
    H.splice(i, 1); o.top = c; o.col = c >= 80 ? mv.col : colOf(c); o.last = { seat, k: 'play', c };
    if (!H.length) return finish(o, o.h.map(x => -x.length), 'out');
    const v = valOf(c), two = o.h.length === 2; let step = 1;
    if (v === 11) { o.dir = -o.dir; if (two) step = 2; } else if (v === 10) step = 2;
    else if (v === 12 || c === WILD4) { const t = nextOf(o, seat); draw(o, t, c === WILD4 ? 4 : 2); o.last.hit = t; step = 2; }
    o.turn = nextOf(o, seat, step);
  } else return null;
  if (o.n >= MAXN) finish(o, o.h.map(x => -x.length), 'count');
  return o;
}
export const turn = s => s.turn;
const bestCol = H => { const k = [0, 0, 0, 0]; for (const c of H) if (c < 80) k[colOf(c)]++; return k.indexOf(Math.max(...k)); };
export function auto(s, seat) { const H = hands(s)[seat]; if (s.dw) { const c = H[H.length - 1]; return { k: 'play', c, col: bestCol(H) }; } return { k: 'draw' }; }
// 봇: 낼 수 있으면 낸다(먹이는 카드 먼저, 색 바꾸기는 아껴 둔다)
export function think(s, seat) {
  const H = hands(s)[seat]; if (s.dw) return auto(s, seat);
  const ok = H.filter(c => canPlay(s, c)); if (!ok.length) return { k: 'draw' };
  const rank = c => (c >= 80 ? 0 : valOf(c) >= 10 ? 2 : 1), c = ok.sort((a, b) => rank(b) - rank(a))[0];
  return { k: 'play', c, col: bestCol(H.filter(x => x !== c)) };
}
export const info = (s, seat) => { const k = (hands(s)[seat] || []).length; return k === 1 ? '🔥 우노! 1장' : '카드 ' + k + '장'; };
export const stat = s => ['더미', arr(s.dk).length + '장'];
