// ⚽ 병뚜껑 축구 화면 — 잔디 구장과 양쪽 골대. 튕기기·그리기는 ../flick/view.js
import { mountFlick } from '../flick/view.js';
import { W, H, WORLD, GOAL_Y0, GOAL_Y1, discs } from './rules.js';
export const mount = mountFlick({ id: 'capsoc', W, H, pad: 9, world: WORLD, flip: false, tip: '내 병뚜껑을 뒤로 당겼다 놓아서 공을 상대 골대에 넣어요!',
  discs, mine: (d, seat) => d.o === seat,
  deco(g, d, x, y, r) { if (d.o < 0) { g.fillStyle = '#2b2540'; g.beginPath(); g.arc(x, y, r * 0.38, 0, 7); g.fill(); } else { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, r * 0.08); g.beginPath(); g.arc(x, y, r * 0.62, 0, 7); g.stroke(); } },
  board(g, k) { const s = k.scale, p = k.pad * s, w = W * s, h = H * s, gy0 = p + GOAL_Y0 * s, gh = (GOAL_Y1 - GOAL_Y0) * s;
    g.fillStyle = '#2f8f4e'; g.fillRect(p, p, w, h); for (let i = 0; i < 8; i += 2) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(p + w * i / 8, p, w / 8, h); }
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeRect(p, p, w, h); g.beginPath(); g.moveTo(p + w / 2, p); g.lineTo(p + w / 2, p + h); g.stroke(); g.beginPath(); g.arc(p + w / 2, p + h / 2, 13 * s, 0, 7); g.stroke();
    g.strokeRect(p, p + 22 * s, 24 * s, 56 * s); g.strokeRect(p + w - 24 * s, p + 22 * s, 24 * s, 56 * s);
    // 골대: 왼쪽은 1번 자리가 지키고(0번 자리가 넣는 곳은 오른쪽)
    [[0, 0], [1, 1]].forEach(([side, def]) => { const x = side ? p + w : 0; g.fillStyle = k.flash > 0 ? 'rgba(255,217,74,.9)' : 'rgba(255,255,255,.25)'; g.fillRect(x, gy0, p, gh); g.lineWidth = 3; g.strokeStyle = k.colors[side ? 1 : 0] || '#fff'; g.strokeRect(x + 1.5, gy0, p - 3, gh); }); } });
