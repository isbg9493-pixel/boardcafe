// 🔴 사목 규칙 — 화면과 상관없는 계산만 (학생·진행·시험이 같이 쓴다)
// 판 b = 42글자 문자열(가로 7 × 세로 6, 윗줄부터). '0' 빈칸 · '1' 0번 자리 돌 · '2' 1번 자리 돌
// 상태 s = { b, turn(둘 차례인 자리 0|1), n(둔 수), last?(마지막에 둔 칸), win?(이긴 자리 · 비기면 -1), line?[이어진 칸], why?(four|full|time|host) }
export const W = 7, H = 6;

export const init = () => ({ b: '0'.repeat(W * H), turn: 0, n: 0 });

// 그 줄(col)에 돌을 넣으면 떨어지는 행. 꽉 찼으면 -1
export function dropRow(b, col) {
  for (let r = H - 1; r >= 0; r--) if (b[r * W + col] === '0') return r;
  return -1;
}
export const validCols = b => Array.from({ length: W }, (_, c) => c).filter(c => b[c] === '0');

// idx 칸을 지나며 같은 돌이 4개 이상 이어진 줄(칸 번호들). 없으면 null
export function findLine(b, idx) {
  const v = b[idx]; if (!v || v === '0') return null;
  const r0 = Math.floor(idx / W), c0 = idx % W;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [idx];
    for (const sg of [1, -1]) {
      let r = r0 + dr * sg, c = c0 + dc * sg;
      while (r >= 0 && r < H && c >= 0 && c < W && b[r * W + c] === v) { cells.push(r * W + c); r += dr * sg; c += dc * sg; }
    }
    if (cells.length >= 4) return cells.sort((a, z) => a - z);
  }
  return null;
}

// seat 자리가 col 줄에 둔다 → 새 상태. 둘 수 없으면 null (차례 아님 · 꽉 찬 줄 · 끝난 판)
export function move(s, seat, col) {
  if (!s || s.win != null || s.turn !== seat || !Number.isInteger(col) || col < 0 || col >= W) return null;
  const r = dropRow(s.b, col); if (r < 0) return null;
  const i = r * W + col, b = s.b.slice(0, i) + (seat + 1) + s.b.slice(i + 1);
  const out = { b, turn: 1 - seat, n: s.n + 1, last: i };
  const line = findLine(b, i);
  if (line) { out.win = seat; out.line = line; out.why = 'four'; }
  else if (out.n === W * H) { out.win = -1; out.why = 'full'; }
  return out;
}

// --- 공통 규격(모든 게임이 같은 이름으로 낸다)
export const turn = s => s.turn;                                   // 지금 둘 자리(-1 이면 모두 동시에)
export const auto = s => { const c = validCols(s.b); return c[Math.floor(Math.random() * c.length)]; };   // 시간 초과 때 대신 둘 수
export const info = () => '';                                      // 이름표 옆 한마디
export const stat = s => ['놓은 돌', s.n + '개'];                   // 테두리에 보일 값

export function think(s, seat) {
  const cols = validCols(s.b), wins = (st, who, c) => { const r = move(Object.assign({}, st, { turn: who }), who, c); return r && r.win === who ? r : null; };
  for (const c of cols) if (wins(s, seat, c)) return c;
  for (const c of cols) if (wins(s, 1 - seat, c)) return c;
  const safe = cols.filter(c => { const r = move(s, seat, c); return !validCols(r.b).some(d => wins(r, 1 - seat, d)); }), pool = safe.length ? safe : cols;
  return pool.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3) + (Math.random() - 0.5) * 1.5)[0];
}
