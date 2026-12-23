// 🔺 세트 규칙 — 카드 81장, 속성 네 가지(모양·색·개수·무늬)가 저마다 '모두 같거나 모두 다른' 카드 세 장 = 세트. 모두 동시에 찾는다
// 카드 = 0~80 (3진수 네 자리: 모양 · 색 · 개수 · 무늬). 상태 s = { dk[남은 더미], b[펼친 카드 12장~], sc[자리별], n(지나간 판), last?, win?, pts?, why? }
// 수 mv = { k: 'set', c: [카드, 카드, 카드] } 맞으면 +1 · 틀리면 -1(0 아래로는 안 내려감) / { k: 'skip', n } 시간이 다 돼 세트 하나를 치우고 넘긴다
import { finish, shuffle, arr } from '../place.js';
export const GOAL = 12, SHOW = 12;
export const attrs = c => [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9) % 3, Math.floor(c / 27) % 3];   // [개수-1, 색, 모양, 무늬]
export const isSet = (a, b, c) => { const A = attrs(a), B = attrs(b), C = attrs(c); return A.every((v, i) => (v + B[i] + C[i]) % 3 === 0); };
export function findSet(b) { for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) for (let k = j + 1; k < b.length; k++) if (isSet(b[i], b[j], b[k])) return [b[i], b[j], b[k]]; return null; }
// 세트가 없으면 세 장씩 더 편다
function fill(o) { while (o.b.length < SHOW && o.dk.length) o.b.push(o.dk.pop()); while (!findSet(o.b) && o.dk.length) for (let i = 0; i < 3 && o.dk.length; i++) o.b.push(o.dk.pop()); return o; }
export function init(n) { return fill({ dk: shuffle(Array.from({ length: 81 }, (_, i) => i)), b: [], sc: Array(n).fill(0), n: 0 }); }
export function move(s, seat, mv) {
  if (!s || s.win != null || !mv) return null;
  const o = { dk: [...arr(s.dk)], b: [...arr(s.b)], sc: [...arr(s.sc)], n: s.n };
  if (mv.k === 'skip') { if (mv.n !== s.n) return null; const f = findSet(o.b); if (!f) return null; o.b = o.b.filter(c => !f.includes(c)); o.n++; o.last = { seat: -1, c: f, ok: 1 }; }
  else if (mv.k === 'set') {
    const c = arr(mv.c); if (c.length !== 3 || new Set(c).size !== 3 || !c.every(x => o.b.includes(x)) || seat < 0) return null;
    if (isSet(c[0], c[1], c[2])) { o.sc[seat]++; o.n++; o.last = { seat, c, ok: 1 };
      // 맞힌 자리에 새 카드를 끼워 넣어 다른 카드가 움직이지 않게 한다
      if (o.b.length <= SHOW && o.dk.length >= 3) o.b = o.b.map(x => (c.includes(x) ? o.dk.pop() : x)); else o.b = o.b.filter(x => !c.includes(x)); }
    else { o.sc[seat] = Math.max(0, o.sc[seat] - 1); o.last = { seat, c, ok: 0, t: (s.last && s.last.t || 0) + 1 }; o.ta = s.ta; }   // 틀려도 시계는 그대로
  } else return null;
  fill(o);
  if (o.n >= GOAL || !findSet(o.b)) finish(o, o.sc, 'score');
  return o;
}
export const turn = () => -1;
export const tick = (s, now, sec) => (now > (s.ta || 0) + sec * 1000 ? { k: 'skip', n: s.n } : null);
export function bots(s, list, now) { if (!list.length) return undefined; const i = s.n % list.length; if (now < (s.ta || 0) + 9000 + i * 1200) return null; const f = findSet(arr(s.b)); return f ? { seat: list[i], mv: { k: 'set', c: f } } : null; }
export const info = (s, seat) => (arr(s.sc)[seat] || 0) + '세트';
export const stat = s => ['남은 판', Math.max(0, GOAL - s.n)];
