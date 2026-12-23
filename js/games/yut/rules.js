// 🎋 윷놀이 — 테이블 게임용 껍데기(방에서 2~4명 · 리그전 · 팀 대 팀). 규칙 계산은 party/yut.js. 말은 2개씩(짧은 판)
// 테이블 상태 S = { p: 윷놀이 상태, n, ta, win?, pts?, why? }
import * as Y from '../../party/yut.js';
export const PIECES = 2;
export const init = n => ({ p: Y.init(n, PIECES), n: 0 });
export function move(S, seat, mv, now) {
  if (!S || S.win != null || !mv) return null;
  const p = Y.move(S.p, seat, mv); if (!p) return null;
  const out = { p, n: (S.n || 0) + 1 }; if (now != null) out.ta = now;
  if (p.win != null) { out.win = p.win; out.pts = p.pts; out.why = p.why; }
  return out;
}
export const turn = S => S.p.turn || 0;
export const auto = (S, seat) => Y.auto(S.p, seat);
export const info = (S, seat) => '들어온 말 ' + Y.doneCount(S.p, seat) + '/' + S.p.k;
export const stat = S => ['말', S.p.k + '개씩'];
