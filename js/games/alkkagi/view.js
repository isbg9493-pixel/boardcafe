// ⚪ 알까기 화면 — 바둑판 위의 알. 튕기기·그리기는 ../flick/view.js
import { mountFlick } from '../flick/view.js';
import { W, H, R, WORLD, stones } from './rules.js';
export const mount = mountFlick({ id: 'alkkagi', W, H, pad: 13, world: WORLD, flip: true, tip: '내 알을 뒤로 당겼다 놓아요. 판 밖으로 나가면 죽어요!',
  discs: s => stones(s), mine: (d, seat) => d.o === seat,
  board(g, k) { const s = k.scale, p = k.pad * s, w = W * s, h = H * s;
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, w + p * 2, h + p * 2);
    const gr = g.createLinearGradient(p, p, p + w, p + h); gr.addColorStop(0, '#e9c98a'); gr.addColorStop(1, '#d2a660'); g.fillStyle = gr; g.fillRect(p, p, w, h); g.lineWidth = 3; g.strokeStyle = '#5a3a1a'; g.strokeRect(p, p, w, h);
    g.lineWidth = 1; g.strokeStyle = 'rgba(90,58,26,.45)'; g.beginPath(); for (let i = 1; i < 10; i++) { g.moveTo(p + w * i / 10, p + 6); g.lineTo(p + w * i / 10, p + h - 6); g.moveTo(p + 6, p + h * i / 10); g.lineTo(p + w - 6, p + h * i / 10); } g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 ' + Math.max(11, 3.2 * s) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('판 밖 = 아웃', p + w / 2, p * 0.62); } });
