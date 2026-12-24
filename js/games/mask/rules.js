// 🎭 에메랄드 스컬 — 테이블 게임용 껍데기(방에서 2~6명 · 리그전 · 팀 대 팀). 규칙 계산은 party/mask.js(원작 규칙)
// 테이블 상태 S = { p: 에메랄드 스컬 상태, n, ta, win?, pts?, why? }. 끝은 원작대로 점수 더미(사람 수 × 40)가 떨어질 때
// 예측은 굴리는 사람이 아니어도 낼 수 있다(차례와 상관없이 move 가 받는다). 결과 화면(out)은 6초 뒤 tick 이 넘긴다
import * as M from '../../party/mask.js';
import { finish, arr } from '../place.js';
export const NEXT_MS = 6000;
export const init = n => ({ p: M.init(n, 0, 15, 0), n: 0 });
export function move(S, seat, mv, now) {
  if (!S || S.win != null || !mv) return null;
  const p = M.move(S.p, seat, mv, now); if (!p) return null;
  const out = { p, n: (S.n || 0) + 1 }; if (now != null) out.ta = p.ta || now;
  return p.ph === 'end' ? finish(out, Array.from({ length: p.n }, (_, i) => (arr(p.pts)[i] || 0) * 100 + (arr(p.rr)[i] || 0)), 'score') : out;
}
export const turn = S => (S.p.ph === 'out' ? -1 : S.p.turn || 0);
export const auto = S => { const a = M.auto(S.p); return a ? a.mv : null; };
export const tick = (S, now) => (S.p.ph === 'out' && now > (S.ta || 0) + NEXT_MS ? { k: 'next' } : null);
// 봇이 굴릴 차례: 사람 친구가 예측을 고르는 동안 기다린다(2026-12-24 — 2.2초 만에 굴려 버려서 예측을 고르다 말았다)
// 처음 굴리기 전에는 예측 시간(bs 초)까지, 또 굴리기 전에는 7초까지. 사람들이 모두 끝냈으면(칩 2개 또는 「예측 끝」) 바로
export const BET_WAIT = 7000;
export function bots(S, list, now) {
  const p = S.p; if (p.ph === 'out') return null;   // 결과 화면은 tick 이 넘긴다
  const T = p.turn || 0; if (!list.includes(T) || !M.betOpen(p)) return undefined;
  const waiting = Array.from({ length: p.n }, (_, i) => i).some(i => i !== T && !list.includes(i) && !M.betDone(p, i) && M.BET_ORDER.some(o => M.canBet(p, i, o)));
  return waiting && now < (S.ta || 0) + (p.ph === 'bet' ? (p.bs || 15) * 1000 : BET_WAIT) ? null : undefined;
}
export const info = (S, seat) => (arr(S.p.pts)[seat] || 0) + '점' + ((arr(S.p.rr)[seat] || 0) ? ' · 🔄' + arr(S.p.rr)[seat] : '');
export const stat = S => ['남은 점수 더미', '⚙ ' + (S.p.sup || 0)];
export const hint = (S, seat) => (S.p.ph === 'out' ? '결과를 봐요. 곧 다음 사람 차례예요' : seat !== (S.p.turn || 0) ? (M.betOpen(S.p) && seat >= 0 && !M.betDone(S.p, seat) ? '예측 칩을 걸어요. 다 했으면 「예측 끝」!' : '굴리는 친구를 지켜봐요') : '');
