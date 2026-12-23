// 튕기기 화면(알까기가 쓴다 — 병뚜껑 축구는 2026-12-23 뺌, 벽·골 처리는 phys.js 에 남아 있다) — canvas 에 판과 원판을 그리고, 내 원판을 뒤로 당겼다 놓으면 onMove({ i, vx, vy })
// 계산은 규칙이 한다. 여기서는 방금 튕긴 것(s.last)을 같은 물리(phys.js)로 다시 돌려 움직임을 보여 준 뒤, 받은 상태(s)대로 놓는다.
// kind = { W, H, pad(판 둘레 여백), world, radius(o), mass(o), mine(d, seat)(내가 튕길 수 있는 원판인가), board(g, k)(판 그리기), flip(자리 1 은 판을 돌려서 본다) }
import { h, sfx } from '../../util.js';
import { step, clampV, MAX_V } from './phys.js';
const PULL = 0.16, MIN_PULL = 4;   // 당긴 거리 × PULL = 속도 · 이보다 덜 당기면 취소
export function mountFlick(kind) {
  return ({ onMove }) => {
    const cv = h('canvas', { class: 'fk-cv' }), tip = h('p', { class: 'fk-tip' }), el = h('div', { class: 'fk fk-' + kind.id }, cv, tip), g = cv.getContext('2d');
    let S = null, C = null, lastN = -1, anim = null, drag = null, raf = 0, scale = 1, seen = false, flash = 0;
    const VW = kind.W + kind.pad * 2, VH = kind.H + kind.pad * 2;
    const flipped = () => !!(kind.flip && C && C.seat === 1);
    const toPx = (x, y) => (flipped() ? [(kind.W - x + kind.pad) * scale, (kind.H - y + kind.pad) * scale] : [(x + kind.pad) * scale, (y + kind.pad) * scale]);
    const fromPx = (px, py) => { const x = px / scale - kind.pad, y = py / scale - kind.pad; return flipped() ? [kind.W - x, kind.H - y] : [x, y]; };
    function fit() { const w = el.clientWidth || 600, maxH = Math.max(260, (el.parentElement ? el.parentElement.clientHeight : 600) - 46), s = Math.min(w / VW, maxH / VH), dpr = Math.min(2, window.devicePixelRatio || 1);
      scale = s; cv.style.width = VW * s + 'px'; cv.style.height = VH * s + 'px'; cv.width = Math.round(VW * s * dpr); cv.height = Math.round(VH * s * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); }
    const discsOf = s => kind.discs(s);
    function disc(d, i, hot) {
      if (d.out) return; const [x, y] = toPx(d.x, d.y), r = d.r * scale, col = d.o < 0 ? '#ffffff' : (C.colors[d.o] || '#888');
      g.beginPath(); g.ellipse(x + r * 0.12, y + r * 0.22, r, r * 0.92, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill();
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, col); gr.addColorStop(1, shade(col));
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = gr; g.fill(); g.lineWidth = Math.max(1.5, r * 0.09); g.strokeStyle = '#3a2413'; g.stroke();
      if (kind.deco) kind.deco(g, d, x, y, r);
      if (hot) { g.beginPath(); g.arc(x, y, r + 4 + Math.sin(Date.now() / 180) * 2, 0, 7); g.lineWidth = 3; g.strokeStyle = '#ffd94a'; g.stroke(); }
    }
    function draw() {
      if (!S || !C) return; g.clearRect(0, 0, VW * scale, VH * scale); kind.board(g, { scale, pad: kind.pad, toPx, flipped: flipped(), colors: C.colors, flash });
      const D = anim ? anim.D : discsOf(S), can = C.canPlay && !anim && S.win == null;
      D.forEach((d, i) => disc(d, i, can && !drag && kind.mine(d, C.seat)));
      if (drag) { const d = D[drag.i], [x, y] = toPx(d.x, d.y), [vx, vy] = shot(), pw = Math.sqrt(vx * vx + vy * vy) / MAX_V, [ax, ay] = toPx(d.x + vx * 9, d.y + vy * 9), [px, py] = toPx(drag.x, drag.y);
        g.setLineDash([6, 6]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(x, y); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
        if (pw > 0) { g.lineWidth = 5 + pw * 5; g.lineCap = 'round'; g.strokeStyle = pw > 0.8 ? '#ff5b3a' : pw > 0.45 ? '#ffb02e' : '#ffe27a'; g.beginPath(); g.moveTo(x, y); g.lineTo(ax, ay); g.stroke();
          const an = Math.atan2(ay - y, ax - x), hs = 12 + pw * 8; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax - Math.cos(an - 0.5) * hs, ay - Math.sin(an - 0.5) * hs); g.lineTo(ax - Math.cos(an + 0.5) * hs, ay - Math.sin(an + 0.5) * hs); g.closePath(); g.fillStyle = g.strokeStyle; g.fill(); } }
    }
    const shade = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c); if (!m) return c; const n = parseInt(m[1], 16); return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * 0.62)).join(',') + ')'; };
    // 당긴 만큼 반대쪽으로 튕긴다
    function shot() { const d = discsOf(S)[drag.i], dx = d.x - drag.x, dy = d.y - drag.y, len = Math.sqrt(dx * dx + dy * dy); if (len < MIN_PULL) return [0, 0]; return clampV(dx * PULL, dy * PULL); }
    function loop() {
      raf = 0; if (!el.isConnected) { if (seen) return; } else seen = true;
      if (anim) { for (let k = 0; k < 2 && anim; k++) { const r = step(kind.world, anim.D); anim.n++; if (r.goal || !r.moving || anim.n > 620) { if (r.goal) { flash = 30; sfx.ok(); } anim = null; } } }
      if (flash > 0) flash--;
      draw(); if (anim || drag || flash > 0 || (C && C.canPlay && S && S.win == null)) raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const pos = e => { const b = cv.getBoundingClientRect(); return fromPx(e.clientX - b.left, e.clientY - b.top); };
    cv.addEventListener('pointerdown', e => {
      if (!S || !C || !C.canPlay || anim || S.win != null) return; const [x, y] = pos(e), D = discsOf(S); let best = -1, bq = 1e9;
      D.forEach((d, i) => { if (d.out || !kind.mine(d, C.seat)) return; const q = (d.x - x) * (d.x - x) + (d.y - y) * (d.y - y); if (q < bq && q < (d.r * 2.4) * (d.r * 2.4)) { bq = q; best = i; } });
      if (best < 0) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); drag = { i: best, x, y }; kick();
    });
    cv.addEventListener('pointermove', e => { if (!drag) return; e.preventDefault(); const [x, y] = pos(e); drag.x = x; drag.y = y; });
    const up = e => { if (!drag) return; const [vx, vy] = shot(), i = drag.i; drag = null; if (vx || vy) onMove({ i, vx: Math.round(vx * 1000) / 1000, vy: Math.round(vy * 1000) / 1000 }); draw(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; draw(); });
    new ResizeObserver(fit).observe(el);
    function update(s, ctx) {
      const first = lastN < 0; S = s; C = ctx; drag = null;
      if (!first && s.n !== lastN && s.last && s.last.from) {   // 방금 튕긴 것을 다시 돌려 보여 준다
        const base = discsOf(s), from = Object.values(s.last.from), D = from.map((f, i) => Object.assign({}, base[i], { x: f[0], y: f[1], out: f[2] ? 1 : 0, vx: 0, vy: 0 }));
        if (D[s.last.i]) { D[s.last.i].vx = s.last.vx; D[s.last.i].vy = s.last.vy; anim = { D, n: 0 }; sfx.tick(); }
      }
      lastN = s.n; tip.textContent = s.win != null ? '' : ctx.canPlay ? kind.tip : ''; if (!scale || first) fit(); draw(); kick();
    }
    return { el, update };
  };
}
