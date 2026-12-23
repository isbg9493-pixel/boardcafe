// 🐮 젝스님트 규칙(젝스님트류 · 반 전체, 한 사람씩 또는 팀) — 화면과 상관없는 계산만
// 모두 동시에 카드 한 장을 고른다 → 작은 수부터 차례로 줄에 붙인다(내 카드보다 작으면서 가장 가까운 줄 끝). 줄의 여섯 번째 카드가 되면 그 줄 다섯 장을 가져가고(소머리 = 벌점) 내 카드가 새 줄이 된다.
// 내 카드가 모든 줄 끝보다 작으면 가져갈 줄을 내가 고른다. 벌점이 가장 적은 쪽이 이긴다.
// 카드 1~104, 소머리 수: 55 → 7 · 11의 배수 → 5 · 10의 배수 → 3 · 5의 배수 → 2 · 나머지 1
// 끝: rounds 판을 하고 끝. rounds = 0 이면 원작대로 한 판이 끝났을 때 누군가 벌점 66점 이상이면 끝.
// 10명(팀)까지는 원래대로 줄 4개·10장씩. 더 많으면 줄을 늘리고(사람 수 ÷ 2.5) 카드는 나눌 수 있는 만큼.
// 고른 카드는 cafe/{code}/party/pk/{참가 열쇠} = { c, t(그때의 s.cnt) } 에 따로 둔다(동시에 골라도 서로 덮어쓰지 않게). 진행 화면이 모아서 reveal 한다.
// 상태 s = { n, R(줄 수), hs(한 사람 카드 수), rd, rounds, t(이 판의 몇 번째 차례), ph: pick | choose(줄 고르기) | end, rows[[…]], hand[[…]], pen[벌점], q[{ c, by }](아직 못 놓은 카드), who?, log[{ c, by, r, took?(가져간 소머리 수), low? }], win?, cnt, ta }
const A = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
export const GOAL = 66;
export const heads = c => (c === 55 ? 7 : c % 11 === 0 ? 5 : c % 10 === 0 ? 3 : c % 5 === 0 ? 2 : 1);
export const rowHeads = row => A(row).reduce((a, c) => a + heads(c), 0);
export const handOf = (s, i) => A(s && s.hand && s.hand[i]);
function deal(s, rnd) {
  const d = Array.from({ length: 104 }, (_, i) => i + 1); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  s.rows = Array.from({ length: s.R }, () => [d.pop()]).sort((a, b) => a[0] - b[0]); s.hand = Array.from({ length: s.n }, () => d.splice(0, s.hs).sort((a, b) => a - b)); s.t = 1;
}
export function init(n, rounds, now, rnd = Math.random) {
  const R = n <= 10 ? 4 : Math.ceil(n / 2.5), s = { n, R, hs: Math.min(10, Math.floor((104 - R) / n)), rd: 1, rounds, ph: 'pick', pen: Array(n).fill(0), cnt: 0, ta: now || 0 };
  deal(s, rnd); return s;
}
const norm = s0 => { const s = JSON.parse(JSON.stringify(s0)); s.rows = A(s0.rows).map(A); s.hand = Array.from({ length: s.n }, (_, i) => handOf(s0, i)); s.pen = Array.from({ length: s.n }, (_, i) => (s0.pen && s0.pen[i]) || 0); s.q = A(s0.q); s.log = A(s0.log); return s; };
function run(s, now, rnd) {
  while (s.q.length) {
    const { c, by } = s.q[0]; let r = -1;
    s.rows.forEach((row, i) => { const l = row[row.length - 1]; if (l < c && (r < 0 || l > s.rows[r][s.rows[r].length - 1])) r = i; });
    if (r < 0) { s.ph = 'choose'; s.who = by; s.ta = now || 0; s.cnt++; return s; }   // 모든 줄 끝보다 작다 → 가져갈 줄을 고른다
    if (s.rows[r].length >= 5) { const h = rowHeads(s.rows[r]); s.pen[by] += h; s.rows[r] = [c]; s.log.push({ c, by, r, took: h }); } else { s.rows[r].push(c); s.log.push({ c, by, r }); }
    s.q.shift();
  }
  delete s.who; s.cnt++; s.ta = now || 0;
  if (s.hand.every(h => !h.length)) {
    if (s.rounds ? s.rd < s.rounds : Math.max(...s.pen) < GOAL) { s.rd++; deal(s, rnd); s.ph = 'pick'; }   // rounds = 0 → 원작대로 누가 벌점 66점이 될 때까지
    else { s.ph = 'end'; s.win = s.pen.indexOf(Math.min(...s.pen)); }
  } else { s.t++; s.ph = 'pick'; }
  return s;
}
// 모두 골랐을 때(또는 시간이 다 됐을 때) 진행 화면이 부른다. picks = { 자리: 카드 } — 안 고른 자리는 가장 작은 카드. t = 고를 때의 s.cnt(늦게 온 호출을 막는다)
export function reveal(s0, picks, t, now, rnd = Math.random) {
  if (!s0 || s0.ph !== 'pick' || (s0.cnt || 0) !== t) return null;
  const s = norm(s0), plays = [];
  for (let i = 0; i < s.n; i++) { const hand = s.hand[i]; if (!hand.length) continue; let c = picks && picks[i]; if (!hand.includes(c)) c = hand[0]; hand.splice(hand.indexOf(c), 1); plays.push({ c, by: i }); }
  s.q = plays.sort((a, b) => a.c - b.c); s.log = [];
  return run(s, now, rnd);
}
// mv = { k: 'take', r }(줄 고르기) — 못 두면 null
export function move(s0, seat, mv, now, rnd = Math.random) {
  if (!s0 || s0.ph !== 'choose' || seat !== s0.who || !mv || mv.k !== 'take') return null;
  const s = norm(s0); if (!s.rows[mv.r] || !s.q.length) return null;
  const { c, by } = s.q[0], h = rowHeads(s.rows[mv.r]); s.pen[by] += h; s.rows[mv.r] = [c]; s.log.push({ c, by, r: mv.r, took: h, low: 1 }); s.q.shift();
  return run(s, now, rnd);
}
// 시간이 다 됐을 때: 소머리가 가장 적은 줄을 가져간다
export function auto(s) { if (!s || s.ph !== 'choose') return null; const rows = A(s.rows); let r = 0; rows.forEach((row, i) => { if (rowHeads(row) < rowHeads(rows[r])) r = i; }); return { seat: s.who, mv: { k: 'take', r } }; }
export const ranking = s => Array.from({ length: s.n }, (_, i) => ({ i, v: (s.pen && s.pen[i]) || 0 })).sort((a, b) => a.v - b.v);
