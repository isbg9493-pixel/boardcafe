// 🐮 젝스님트 — 테이블 게임용 껍데기(방에서 2~8명 · 리그전 · 팀 대 팀). 규칙 계산은 party/six.js
// 테이블 상태 S = { p: 젝스님트 상태, x?: { 자리: 고른 카드 }(이번 차례에 고른 것 — 화면에서만 가린다), n, ta, win?, pts?, why? }
// 모두 고르면 바로 공개, 시간이 다 되면 tick 의 reveal 로 공개(안 고른 사람은 가장 작은 카드)
import * as X from '../../party/six.js';
import { finish, arr } from '../place.js';
export const init = n => ({ p: X.init(n, 1, 0), n: 0 });
const done = (S, p, now) => { const out = { p, n: (S.n || 0) + 1 }; if (now != null) out.ta = now; return p.ph === 'end' ? finish(out, Array.from({ length: p.n }, (_, i) => -(arr(p.pen)[i] || 0)), 'score') : out; };
export function move(S, seat, mv, now) {
  if (!S || S.win != null || !mv) return null; const p = S.p, x = Object.assign({}, S.x);
  if (p.ph === 'pick') {
    if (mv.k === 'pick') { if (!X.handOf(p, seat).includes(mv.c) || x[seat] === mv.c) return null; x[seat] = mv.c; }
    else if (mv.k !== 'reveal' || (now != null && now < (S.ta || 0) + 3000)) return null;
    const need = Array.from({ length: p.n }, (_, i) => i).filter(i => X.handOf(p, i).length);
    if (mv.k === 'reveal' || need.every(i => x[i] != null)) { const q = X.reveal(p, x, p.cnt || 0, now); return q ? done(S, q, now) : null; }
    const w = { p, x, n: (S.n || 0) + 1 }; if (S.ta != null) w.ta = S.ta; return w;   // 다른 친구를 기다린다(시계는 그대로)
  }
  if (p.ph !== 'choose') return null;
  const q = X.move(p, seat, mv, now); return q ? done(S, q, now) : null;
}
export const turn = S => (S.p.ph === 'choose' ? S.p.who : -1);
export const auto = S => { const a = X.auto(S.p); return a ? a.mv : null; };
export const tick = (S, now, sec) => (S.p.ph === 'pick' && now > (S.ta || 0) + sec * 1000 ? { k: 'reveal' } : null);
// 봇: 고르는 중이면 아직 안 고른 봇이 한 장(가장 작은 카드) — 줄 고르기는 차례제로(auto)
export function bots(S, list, now) { if (S.p.ph !== 'pick') return undefined; if (now < (S.ta || 0) + 1500) return null; const seat = list.find(i => X.handOf(S.p, i).length && (S.x || {})[i] == null); return seat == null ? null : { seat, mv: { k: 'pick', c: X.handOf(S.p, seat)[0] } }; }
export const info = (S, seat) => '🐮 ' + (arr(S.p.pen)[seat] || 0);
export const stat = S => ['남은 카드', X.handOf(S.p, 0).length + '장'];
