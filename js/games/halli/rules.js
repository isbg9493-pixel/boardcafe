// 🔔 할리갈리 규칙(2~6명) — 화면과 상관없는 계산만
// 카드 56장: 과일 4가지(0 딸기 · 1 바나나 · 2 레몬 · 3 포도) × 14장(1개 5장 · 2개 3장 · 3개 3장 · 4개 2장 · 5개 1장). 카드 c = 과일 × 10 + 개수
// 똑같이 나눠 엎어 놓는다. 차례대로 내 더미 맨 위 카드를 내 앞에 펼친다(전에 펼친 카드는 덮인다).
// 펼쳐진 맨 위 카드들을 모두 봤을 때 **한 가지 과일이 딱 5개**면 종을 친다 — 가장 먼저 맞게 친 사람이 펼쳐진 카드를 모두 가져간다(내 더미 밑으로).
// 틀리게 치면 다른 사람 모두에게 내 카드를 한 장씩 준다. 차례가 왔는데 엎어 놓은 카드가 없으면 그 사람은 빠진다(펼쳐 둔 카드는 남는다).
// 끝: 한 사람만 남았을 때, 또는 뒤집기를 FLIPS 번 했을 때 — 가진 카드(엎어 놓은 것)가 많은 순서. 종은 차례가 아니어도 친다(move 가 자리와 상관없이 받는다).
// 상태 s = { dk[[카드…]](엎어 놓은 더미 · 맨 앞이 위), op[[카드…]](펼친 더미 · 맨 끝이 위), turn, n, fl(뒤집은 횟수), out[], last?{ k: flip | bell, seat, ok?, fruit?, got? }, win?, pts?, why? }
import { finish, shuffle, arr } from '../place.js';
export const FRUITS = [['🍓', '딸기'], ['🍌', '바나나'], ['🍋', '레몬'], ['🍇', '포도']], FLIPS = 90;
const COUNTS = [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5];
export const fruitOf = c => Math.floor(c / 10), numOf = c => c % 10;
const A2 = (v, n) => Array.from({ length: n }, (_, i) => [...arr(arr(v)[i])]);
const N = s => arr(s.out).length;
export const topOf = (s, seat) => { const p = arr(arr(s.op)[seat]); return p.length ? p[p.length - 1] : null; };
export const deckN = (s, seat) => arr(arr(s.dk)[seat]).length;
// 지금 보이는 과일별 개수 → 딱 5개인 과일(없으면 -1)
export function five(s) { const t = [0, 0, 0, 0]; for (let i = 0; i < N(s); i++) { const c = topOf(s, i); if (c != null) t[fruitOf(c)] += numOf(c); } return t.indexOf(5); }
export function init(n) {
  const deck = shuffle(FRUITS.flatMap((_, f) => COUNTS.map(k => f * 10 + k))), per = Math.floor(deck.length / n);
  return { dk: Array.from({ length: n }, (_, i) => deck.slice(i * per, (i + 1) * per)), op: Array.from({ length: n }, () => []), turn: 0, n: 0, fl: 0, out: Array(n).fill(0) };
}
const nextTurn = (o, from) => { const n = o.out.length; for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (!o.out[i]) return i; } return from; };
function settle(o) {
  const n = o.out.length, live = o.out.filter(v => !v).length;
  if (live <= 1 || o.fl >= FLIPS) return finish(o, Array.from({ length: n }, (_, i) => o.dk[i].length), live <= 1 ? 'last' : 'flips');
  return o;
}
// mv = { k: 'flip' }(내 차례) · { k: 'bell' }(누구나, 빠진 사람도 종은 못 친다)
export function move(s, seat, mv) {
  if (!s || s.win != null || !mv || !(seat >= 0 && seat < N(s))) return null;
  const n = N(s), o = { dk: A2(s.dk, n), op: A2(s.op, n), turn: s.turn, n: (s.n || 0) + 1, fl: s.fl || 0, out: [...arr(s.out)] };
  if (mv.k === 'flip') {
    if (seat !== s.turn || o.out[seat]) return null;
    if (!o.dk[seat].length) { o.out[seat] = 1; o.last = { k: 'out', seat }; o.turn = nextTurn(o, seat); return settle(o); }
    o.op[seat].push(o.dk[seat].shift()); o.fl++; o.last = { k: 'flip', seat }; o.turn = nextTurn(o, seat);
    return settle(o);
  }
  if (mv.k !== 'bell' || o.out[seat] || !o.op.some(p => p.length)) return null;   // 펼친 카드가 하나도 없을 때의 종은 못 들은 걸로
  const f = five(s);
  if (f >= 0) { let got = 0; for (let i = 0; i < n; i++) { got += o.op[i].length; o.dk[seat].push(...o.op[i]); o.op[i] = []; } o.last = { k: 'bell', seat, ok: 1, fruit: f, got }; o.turn = seat; if (o.out[seat]) o.out[seat] = 0; }
  else { let gave = 0; for (let i = 0; i < n; i++) if (i !== seat && !o.out[i] && o.dk[seat].length) { o.dk[i].push(o.dk[seat].shift()); gave++; } o.last = { k: 'bell', seat, ok: 0, got: gave }; }
  return settle(o);
}
export const turn = s => s.turn;
export const auto = () => ({ k: 'flip' });
// 봇: 딱 5개가 보이면 조금 있다가 종을 친다(자리마다 반응 시간이 다르다) — 뒤집기는 차례제로(auto)
export function bots(s, list, now) { if (five(s) < 0) return undefined; const seat = list.find(i => !arr(s.out)[i]); if (seat == null) return undefined; return now > (s.ta || 0) + 1500 + seat * 250 ? { seat, mv: { k: 'bell' } } : null; }
export const info = (s, seat) => (arr(s.out)[seat] ? '빠짐' : '카드 ' + deckN(s, seat) + '장');
export const stat = s => ['남은 뒤집기', Math.max(0, FLIPS - (s.fl || 0)) + '번'];
