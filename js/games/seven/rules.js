// 🃏 플립 7 — 테이블 게임용 껍데기(방에서 2~6명 · 리그전 · 팀 대 팀). 규칙 계산은 다 같이 하는 게임과 같은 party/seven.js 가 한다
// 테이블 상태 S = { p: 플립 7 상태(party/seven.js 의 s), n(지나간 수 — 테이블 틀이 쓴다), ta, win?, pts?, why? }
import * as V from '../../party/seven.js';
import { finish, arr } from '../place.js';
export const GOAL = 50, NEXT_MS = 6000;   // 목표 50점(짧은 판) · 한 판이 끝나면 6초 뒤 다음 판
export const init = n => ({ p: V.init(n, GOAL, 0), n: 0 });
export function move(S, seat, mv, now) {   // now 가 없으면(시험·방법 보기) ta 는 비워 둔다 → play 가 채운다
  if (!S || S.win != null || !mv) return null;
  const p = V.move(S.p, mv.k === 'next' ? 0 : seat, mv, now); if (!p) return null;
  const out = { p, n: (S.n || 0) + 1 }; if (now != null) out.ta = now;
  return p.ph === 'end' ? finish(out, Array.from({ length: p.n }, (_, i) => arr(p.tot)[i] || 0), 'score') : out;
}
export const turn = S => V.actor(S.p);   // 판 사이(rdend)에는 -1 → tick 이 다음 판으로 넘긴다
export const auto = S => { const a = V.auto(S.p); return a ? a.mv : null; };
export const tick = (S, now) => (S.p.ph === 'rdend' && now > (S.ta || 0) + NEXT_MS ? { k: 'next' } : null);
export const bots = S => (S.p.ph === 'rdend' ? null : undefined);   // 판 사이에는 tick 이 넘긴다
export const info = (S, seat) => (arr(S.p.tot)[seat] || 0) + '점';
export const stat = S => ['목표 ' + S.p.goal + '점', (S.p.rd || 1) + '판째'];
export const hint = S => (S.p.ph === 'rdend' ? '이번 판 끝! 곧 다음 판이 시작돼요' : S.p.ph === 'pick' ? '특수 카드를 누구에게 줄지 골라요' : '');   // 위 띠 안내(없으면 GAMES 의 hint)
