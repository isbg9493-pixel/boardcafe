// 🔴 사목 3D — 세워 놓은 파란 틀에 돌이 위에서 떨어진다. 줄(틀의 세로 칸)을 톡 누르면 그 줄에 넣는다. 계산은 rules.js
import { h } from '../../util.js';
import { W, H, dropRow } from './rules.js';
import { stage3d } from '../stage3d.js';
export async function mount3d({ onMove }) {
  const el = h('div', { class: 'v3-stage' }), st = await stage3d(el, { dist: 13.6, pol: 1.34, look: [0, 3.2, 0], azRange: 0.75, polMin: 0.95, polMax: 1.5, shadow: 7 }), { T, scene, mat } = st;
  // 구멍 뚫린 앞판·뒤판
  const plate = st.tex((g, w, hh) => { g.fillStyle = '#4b7df0'; g.fillRect(0, 0, w, hh); const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(0,0,40,.2)'); g.fillStyle = gr; g.fillRect(0, 0, w, hh);
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { g.beginPath(); g.arc((c + 0.5) * w / W, (r + 0.5) * hh / H, w / W * 0.4, 0, 7); g.fill(); } }, 700, 600);
  for (const z of [0.17, -0.17]) { const p = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: plate, transparent: true, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.45, emissive: '#2b55c8', emissiveIntensity: 0.55 })); p.position.set(0, H / 2 + 0.3, z); scene.add(p); }
  const blue = mat('#3d68d8', { emissive: '#1f3f9a', emissiveIntensity: 0.35 }), box = (w, hh, d, x, y, z, m = blue) => { const b = new T.Mesh(new T.BoxGeometry(w, hh, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
  box(0.3, H + 0.5, 0.7, -W / 2 - 0.15, H / 2 + 0.25, 0); box(0.3, H + 0.5, 0.7, W / 2 + 0.15, H / 2 + 0.25, 0); box(W + 0.6, 0.3, 0.7, 0, 0.15, 0); box(W + 1.6, 0.3, 2.4, 0, -0.15, 0, mat('#274a9e'));
  const geo = new T.CylinderGeometry(0.41, 0.41, 0.24, 36); geo.rotateX(Math.PI / 2);
  const cols = [], arrows = [], discs = {}, cone = new T.ConeGeometry(0.26, 0.5, 20); cone.rotateX(Math.PI);
  for (let c = 0; c < W; c++) { const hb = new T.Mesh(new T.BoxGeometry(1, H + 1.6, 1.2), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.position.set(c - (W - 1) / 2, H / 2 + 0.6, 0); hb.userData.c = c; scene.add(hb); cols.push(hb);
    const a = new T.Mesh(cone, mat('#ffd94a', { emissive: '#a86b00', emissiveIntensity: 0.5 })); a.position.set(c - (W - 1) / 2, H + 1.15, 0); scene.add(a); arrows.push(a); }
  let S = null, C = null, prev = '', line = new Set();
  const yOf = i => H - 1 - Math.floor(i / W) + 0.8, xOf = i => (i % W) - (W - 1) / 2;
  st.api.tap = e => { const o = st.hit(e, cols); if (o && S && C && C.canPlay && dropRow(S.b, o.userData.c) >= 0) onMove(o.userData.c); };
  st.each.push((dt, t) => {
    for (const i in discs) { const d = discs[i]; if (d.userData.vy != null) { d.userData.vy -= 38 * dt; d.position.y += d.userData.vy * dt; const y = yOf(+i); if (d.position.y <= y) { d.position.y = y; if (Math.abs(d.userData.vy) > 3) d.userData.vy = -d.userData.vy * 0.28; else d.userData.vy = null; } }
      d.material.emissiveIntensity = line.has(+i) ? 0.55 + 0.4 * Math.sin(t * 7) : 0.32; }
    arrows.forEach((a, c) => { a.visible = !!(S && C && C.canPlay && S.win == null && dropRow(S.b, c) >= 0); a.position.y = H + 1.15 + Math.sin(t * 4 + c * 0.5) * 0.12; });
  });
  function update(s, ctx) {
    S = s; C = ctx; line = new Set(Object.values(s.line || {}));
    for (let i = 0; i < W * H; i++) { const v = s.b[i]; if (v === '0' || discs[i]) continue; const col = ctx.colors[+v - 1] || '#888', d = new T.Mesh(geo, mat(col, { roughness: 0.35, emissive: col })); d.castShadow = true;
      d.position.set(xOf(i), i === s.last && prev && s.b !== prev ? H + 1.4 : yOf(i), 0); if (d.position.y > yOf(i)) d.userData.vy = 0; scene.add(d); discs[i] = d; }
    prev = s.b;
  }
  return { el, update, reset: st.reset };
}
