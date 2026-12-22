// 🔤 주제 빙고 규칙(반 전체 · 개인 또는 팀) — 화면과 상관없는 계산만
// 흐름: fill(주제가 나오면 제한 시간 동안 각자 빙고판에 낱말 채우기) → call(차례로 돌아가며 자기 판의 낱말 하나를 부른다. 같은 낱말이 있는 판은 모두 표시) → end(먼저 goal 줄을 만든 쪽이 승리)
// 낱말판은 cafe/{code}/party/b/{참가 열쇠}/{칸 번호} 에 따로 둔다(채우는 동안 서로 덮어쓰지 않게). 상태 s 는 부르기 진행만 맡는다
// 상태 s = { ph: fill | call | end, order[참가 열쇠…], turn(order 번호), called[{ w(부른 낱말), k(다듬은 낱말), by }…], ta(이 차례가 시작된 때), rank?[{ key, lines }] }
const A = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
// 낱말 다듬기: 띄어쓰기·대소문자·문장부호 차이는 같은 낱말로 본다("바 나나" = "바나나")
export const norm = w => String(w == null ? '' : w).toLowerCase().replace(/[\s·.,!?'"~\-_/()]/g, '');
export const cellsOf = (board, n) => Array.from({ length: n * n }, (_, i) => String((board && board[i]) || '').trim().slice(0, 12));
export const calledSet = s => new Set(A(s && s.called).map(c => c.k));
// 표시된 칸: 낱말이 있고, 그 낱말이 불렸다
export const marks = (board, n, set) => cellsOf(board, n).map(w => !!norm(w) && set.has(norm(w)));
// 완성한 줄 수(가로 n + 세로 n + 대각선 2)
export function lines(board, n, set) {
  const m = marks(board, n, set); let c = 0;
  for (let r = 0; r < n; r++) if (Array.from({ length: n }, (_, k) => m[r * n + k]).every(Boolean)) c++;
  for (let k = 0; k < n; k++) if (Array.from({ length: n }, (_, r) => m[r * n + k]).every(Boolean)) c++;
  if (Array.from({ length: n }, (_, i) => m[i * n + i]).every(Boolean)) c++;
  if (Array.from({ length: n }, (_, i) => m[i * n + (n - 1 - i)]).every(Boolean)) c++;
  return c;
}
export const filled = (board, n) => cellsOf(board, n).filter(w => norm(w)).length;
// 같은 판에 두 번 적은 낱말(칸 번호들) — 한 번만 표시되니 손해라고 알려 준다
export function dupes(board, n) { const seen = {}, out = new Set(); cellsOf(board, n).forEach((w, i) => { const k = norm(w); if (!k) return; if (seen[k] != null) { out.add(i); out.add(seen[k]); } else seen[k] = i; }); return out; }
// 부르기: mv = { k: 'call', w, by(참가 열쇠 · 진행자가 대신 부르면 지금 차례의 열쇠) } → 다음 차례로
export function call(s, mv, now) {
  if (!s || s.ph !== 'call' || !mv || mv.k !== 'call') return null;
  const order = A(s.order), cur = order[s.turn % order.length], k = norm(mv.w);
  if (!k || mv.by !== cur || calledSet(s).has(k)) return null;
  return { ph: 'call', order, turn: (s.turn + 1) % order.length, called: [...A(s.called), { w: String(mv.w).trim().slice(0, 12), k, by: cur }], ta: now };
}
// 차례 넘기기(부를 낱말이 없을 때)
export function skip(s, by, now) { if (!s || s.ph !== 'call') return null; const order = A(s.order); if (order[s.turn % order.length] !== by) return null; return { ph: 'call', order, turn: (s.turn + 1) % order.length, called: A(s.called), ta: now }; }
// 아직 안 불린 내 낱말들(부를 수 있는 것)
export const callable = (board, n, set) => [...new Set(cellsOf(board, n).filter(w => norm(w) && !set.has(norm(w))))];
// 순위: 줄 수 많은 순, 같으면 표시한 칸이 많은 순
export function ranking(boards, keys, n, set) { return keys.map(key => ({ key, lines: lines(boards[key], n, set), hit: marks(boards[key], n, set).filter(Boolean).length })).sort((a, b) => b.lines - a.lines || b.hit - a.hit); }
export const TOPICS = ['과일', '동물', '나라 이름', '우리나라 도시', '음식', '직업', '운동 경기', '탈것', '학교에 있는 것', '채소', '색깔', '악기', '바다 생물', '곤충', '꽃과 나무', '과자·간식', '몸의 부분', '역사 인물', '우리 반 친구 이름'];
