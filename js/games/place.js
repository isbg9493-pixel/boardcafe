// 여러 명 게임의 승점: 점수(클수록 좋음) 순위대로. 2명 [3,0] · 3명 [3,1,0] · 4명 이상 [3,2,1,0…] · 모두 같으면 1점씩
export function placePts(scores) {
  const n = scores.length, tbl = n === 2 ? [3, 0] : n === 3 ? [3, 1, 0] : [3, 2, 1, 0, 0, 0];
  if (scores.every(v => v === scores[0])) return scores.map(() => 1);
  return scores.map(v => tbl[scores.filter(x => x > v).length] || 0);
}
// 끝난 상태에 win(혼자 1등인 자리, 아니면 -1)·pts 를 붙인다
export function finish(s, scores, why) {
  const top = Math.max(...scores), tops = scores.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0);
  s.win = tops.length === 1 ? tops[0] : -1; s.pts = placePts(scores); s.why = why;
  return s;
}
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 자리별 묶음(v[자리])을 읽는다 — 빈 묶음은 DB 에서 사라지고 배열이 객체로 바뀌므로 arr(v)[자리] 로 읽으면 자리가 밀린다
export const at = (v, i) => arr(v == null ? null : v[i]);
export const arr = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
