// 튕기기 물리(알까기 · 병뚜껑 축구가 같이 쓴다) — 화면과 상관없는 계산만. 같은 입력이면 어느 기기에서나 같은 결과가 나오게 더하기·곱하기·제곱근만 쓴다
// 원판 d = { x, y, r, m(무게), vx?, vy?, out?(판 밖으로 나감) }. 한 걸음씩(step) 움직이고, 모두 멈추면 끝.
// world = { w, h, wall(벽이 있나 — 없으면 판 밖으로 나가면 out), goal?{ y0, y1, only(이 번호 원판만 골대를 지나간다) } }
// run(world, discs, onStep?) → { discs(멈춘 뒤), goal?('L' | 'R' — only 원판이 그쪽 골대에 들어감), steps }
export const FRICTION = 0.94, STOP = 0.05, REST = 0.9, MAX_STEPS = 600, MAX_V = 9;   // 가장 세게 튕기면 약 150 만큼 굴러간다(속도 ÷ (1 − 마찰))
export const reach = v => v / (1 - FRICTION), speedFor = dist => dist * (1 - FRICTION);
export const clampV = (vx, vy) => { const v = Math.sqrt(vx * vx + vy * vy); return v > MAX_V ? [vx * MAX_V / v, vy * MAX_V / v] : [vx, vy]; };
export function step(world, D) {
  let moving = false, goal = null;
  for (const d of D) { if (d.out || (!d.vx && !d.vy)) continue; d.x += d.vx; d.y += d.vy; d.vx *= FRICTION; d.vy *= FRICTION; if (d.vx * d.vx + d.vy * d.vy < STOP * STOP) { d.vx = 0; d.vy = 0; } else moving = true; }
  // 원판끼리 부딪힘(무게를 따져 튕긴다)
  for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const a = D[i], b = D[j]; if (a.out || b.out) continue;
    const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= rr * rr || d2 === 0) continue;
    const dist = Math.sqrt(d2), nx = dx / dist, ny = dy / dist, ov = rr - dist, ma = a.m || 1, mb = b.m || 1, tot = ma + mb;
    a.x -= nx * ov * mb / tot; a.y -= ny * ov * mb / tot; b.x += nx * ov * ma / tot; b.y += ny * ov * ma / tot;
    const rel = ((b.vx || 0) - (a.vx || 0)) * nx + ((b.vy || 0) - (a.vy || 0)) * ny; if (rel >= 0) continue;
    const imp = -(1 + REST) * rel / (1 / ma + 1 / mb); a.vx = (a.vx || 0) - imp / ma * nx; a.vy = (a.vy || 0) - imp / ma * ny; b.vx = (b.vx || 0) + imp / mb * nx; b.vy = (b.vy || 0) + imp / mb * ny; moving = true; }
  D.forEach((d, i) => { if (d.out) return;
    if (!world.wall) { if (d.x < 0 || d.x > world.w || d.y < 0 || d.y > world.h) { d.out = 1; d.vx = 0; d.vy = 0; } return; }
    const g = world.goal, inMouth = g && i === g.only && d.y > g.y0 + d.r * 0.3 && d.y < g.y1 - d.r * 0.3;
    if (inMouth && d.x < 0) { goal = 'L'; return; } if (inMouth && d.x > world.w) { goal = 'R'; return; }
    if (!inMouth) { if (d.x < d.r) { d.x = d.r; d.vx = Math.abs(d.vx || 0) * REST; } if (d.x > world.w - d.r) { d.x = world.w - d.r; d.vx = -Math.abs(d.vx || 0) * REST; } }
    if (d.y < d.r) { d.y = d.r; d.vy = Math.abs(d.vy || 0) * REST; } if (d.y > world.h - d.r) { d.y = world.h - d.r; d.vy = -Math.abs(d.vy || 0) * REST; } });
  return { moving, goal };
}
export function run(world, discs, onStep) {
  const D = discs.map(d => Object.assign({}, d)); let steps = 0, goal = null;
  while (steps++ < MAX_STEPS) { const r = step(world, D); if (onStep) onStep(D, steps); if (r.goal) { goal = r.goal; break; } if (!r.moving) break; }
  for (const d of D) { d.vx = 0; d.vy = 0; d.x = Math.round(d.x * 100) / 100; d.y = Math.round(d.y * 100) / 100; }
  return { discs: D, goal, steps };
}
