// ⚾ 숫자 야구 규칙(2명) — 서로 다른 숫자 3개로 비밀 수를 정하고, 번갈아 상대 수를 추리한다. 자리·숫자 다 맞으면 스트라이크, 숫자만 맞으면 볼
// 3스트라이크를 먼저 내면 승리. 먼저 던지는 쪽이 유리하지 않게, 0번 자리가 맞히면 1번 자리도 마지막 한 번을 던진다(둘 다 맞히면 비김). MAXG 번씩 던져도 못 맞히면 비김
// 상태 s = { sec['', ''](비밀 수), ph: set(둘이 동시에 정함) | play, turn, n(던진 횟수), log['자리:수:S:B'…], hit0?(0번이 먼저 맞힘 1), win?, why? }
import { arr } from '../place.js';
export const MAXG = 10;
export const okNum = v => /^\d{3}$/.test(v) && new Set(v).size === 3;
export const judge = (sec, v) => { let st = 0, b = 0; for (let i = 0; i < 3; i++) { if (v[i] === sec[i]) st++; else if (sec.includes(v[i])) b++; } return [st, b]; };
const rnd = () => { const d = '0123456789'.split('').sort(() => Math.random() - 0.5); return d.slice(0, 3).join(''); };
export const init = () => ({ sec: ['', ''], ph: 'set', turn: 0, n: 0 });
export function move(s, seat, mv) {
  if (!s || s.win != null || !mv) return null;
  const sec = [...arr(s.sec)], o = { sec, ph: s.ph, turn: s.turn, n: s.n, log: [...arr(s.log)], ...(s.hit0 ? { hit0: 1 } : {}) };
  if (s.ph === 'set') {
    if (mv.k === 'fill') { for (let i = 0; i < 2; i++) if (!sec[i]) sec[i] = rnd(); }   // 시간이 다 되면 안 정한 사람은 아무 수로
    else if (mv.k === 'set' && !sec[seat] && okNum(String(mv.v))) sec[seat] = String(mv.v);
    else return null;
    if (sec[0] && sec[1]) { o.ph = 'play'; o.turn = 0; } else o.ta = s.ta;
    return o;
  }
  if (mv.k !== 'g' || s.turn !== seat || !okNum(String(mv.v))) return null;
  const [st, b] = judge(sec[1 - seat], String(mv.v)); o.log.push(seat + ':' + mv.v + ':' + st + ':' + b); o.n++; o.turn = 1 - seat;
  if (st === 3) { if (seat === 0) o.hit0 = 1; else { o.win = s.hit0 ? -1 : 1; o.why = 'hit'; return o; } }
  else if (seat === 1 && s.hit0) { o.win = 0; o.why = 'hit'; return o; }
  if (o.n >= MAXG * 2) { o.win = -1; o.why = 'max'; }
  return o;
}
export const turn = s => (s.ph === 'set' ? -1 : s.turn);
export const tick = (s, now, sec) => (s.ph === 'set' && now > s.ta + sec * 1000 ? { k: 'fill' } : null);
export const auto = () => ({ k: 'g', v: rnd() });
export const info = (s, seat) => (s.ph === 'set' ? (arr(s.sec)[seat] ? '정함 ✔' : '정하는 중') : arr(s.log).filter(x => x[0] === String(seat)).length + '번 던짐');
export const stat = s => ['남은 기회', (MAXG - Math.ceil(s.n / 2)) + '번'];

export function think(s, seat) {
  const mine = arr(s.log).filter(x => x[0] === String(seat)).map(x => x.split(':')), all = [];
  for (let n = 12; n <= 987; n++) { const v = String(n).padStart(3, '0'); if (okNum(v) && mine.every(([, g, st, b]) => { const j = judge(v, g); return j[0] === +st && j[1] === +b; })) all.push(v); }
  return { k: 'g', v: all.length ? all[Math.floor(Math.random() * all.length)] : rnd() };
}
export function bots(s, list, now) { if (s.ph !== 'set') return undefined; const b = list.find(i => !arr(s.sec)[i]); return b == null || now < s.ta + 1500 ? null : { seat: b, mv: { k: 'set', v: rnd() } }; }
