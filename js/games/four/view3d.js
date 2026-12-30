// 🔴 사목 3D — 세워 놓은 파란 틀에 돌이 위에서 떨어진다. 줄(틀의 세로 칸)을 톡 누르면 그 줄에 넣는다. 계산은 rules.js
import { h } from '../../util.js';
import { W, H, dropRow } from './rules.js';
import { stage3d } from '../stage3d.js';
export async function mount3d({ onMove }) {
  const el = h('div', { class: 'v3-stage' }), st = await stage3d(el, { dist: 13.6, pol: 1.34, look: [0, 3.2, 0], azRange: 0.75, polMin: 0.95, polMax: 1.5, shadow: 7 }), { T, scene, mat } = st;
  const L = st.look, base0 = L.on ? 0.3 : 0.32;   // 고급 그래픽이면 돌이 스스로 빛나지 않아도 카페 불빛이 비친다
  // 구멍 뚫린 앞판·뒤판 — 진짜 두께가 있는 판(구멍 안쪽 벽이 보인다)
  const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.closePath();
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const hole = new T.Path(); hole.absarc(c - (W - 1) / 2, r + 0.5, 0.4, 0, Math.PI * 2, true); sh.holes.push(hole); }
  const plateG = new T.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 14 }), plateM = mat('#4a7cf0', { emissive: '#1f3f9a', emissiveIntensity: L.on ? 0.1 : 0.5, roughness: 0.24 });   // 넓은 면은 니스 층 없이(가볍게) — 반사는 환경 맵이 해 준다
  for (const z of [0.145, -0.235]) { const p = new T.Mesh(plateG, plateM); p.position.set(0, 0.3, z); p.castShadow = z > 0; scene.add(p); }
  const blue = mat('#4270e0', { emissive: '#1f3f9a', emissiveIntensity: L.on ? 0.08 : 0.35, roughness: 0.26 }), box = (w, hh, d, x, y, z, m = blue, r = 0.1) => { const b = new T.Mesh(L.rbox(w, hh, d, r, 2), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
  box(0.34, H + 0.6, 0.74, -W / 2 - 0.15, H / 2 + 0.25, 0); box(0.34, H + 0.6, 0.74, W / 2 + 0.15, H / 2 + 0.25, 0); box(W + 0.6, 0.3, 0.74, 0, 0.15, 0); box(W + 1.6, 0.3, 2.4, 0, -0.15, 0, mat('#274a9e', { roughness: 0.3 }), 0.12);
  for (const x of [-W / 2 - 0.15, W / 2 + 0.15]) { const cap = new T.Mesh(new T.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), blue); cap.position.set(x, H + 0.52, 0); cap.castShadow = true; scene.add(cap); }   // 기둥 머리
  const geo = L.disc(0.41, 0.24, 40); geo.rotateX(Math.PI / 2);
  const cols = [], arrows = [], discs = {}, cone = new T.ConeGeometry(0.26, 0.5, 20); cone.rotateX(Math.PI);
  for (let c = 0; c < W; c++) { const hb = new T.Mesh(new T.BoxGeometry(1, H + 1.6, 1.2), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.position.set(c - (W - 1) / 2, H / 2 + 0.6, 0); hb.userData.c = c; scene.add(hb); cols.push(hb);
    const a = new T.Mesh(cone, L.gloss('#ffd94a', { emissive: '#a86b00', emissiveIntensity: 0.5 })); a.position.set(c - (W - 1) / 2, H + 1.15, 0); scene.add(a); arrows.push(a); }
  let S = null, C = null, prev = '', line = new Set();
  const yOf = i => H - 1 - Math.floor(i / W) + 0.8, xOf = i => (i % W) - (W - 1) / 2;
  st.api.tap = e => { const o = st.hit(e, cols); if (o && S && C && C.canPlay && dropRow(S.b, o.userData.c) >= 0) onMove(o.userData.c); };
  st.each.push((dt, t) => {
    for (const i in discs) { const d = discs[i]; if (d.userData.vy != null) { d.userData.vy -= 38 * dt; d.position.y += d.userData.vy * dt; const y = yOf(+i); if (d.position.y <= y) { d.position.y = y; if (Math.abs(d.userData.vy) > 3) d.userData.vy = -d.userData.vy * 0.28; else d.userData.vy = null; } }
      d.material.emissiveIntensity = line.has(+i) ? 0.55 + 0.4 * Math.sin(t * 7) : base0; }
    arrows.forEach((a, c) => { a.visible = !!(S && C && C.canPlay && S.win == null && dropRow(S.b, c) >= 0); a.position.y = H + 1.15 + Math.sin(t * 4 + c * 0.5) * 0.12; });
  });
  function update(s, ctx) {
    S = s; C = ctx; line = new Set(Object.values(s.line || {}));
    for (let i = 0; i < W * H; i++) { const v = s.b[i]; if (v === '0' || discs[i]) continue; const col = ctx.colors[+v - 1] || '#888', d = new T.Mesh(geo, L.gloss(col, { roughness: 0.3, emissive: col, emissiveIntensity: base0 })); d.castShadow = true;
      d.position.set(xOf(i), i === s.last && prev && s.b !== prev ? H + 1.4 : yOf(i), 0); if (d.position.y > yOf(i)) d.userData.vy = 0; scene.add(d); discs[i] = d; }
    prev = s.b;
  }
  return { el, update, reset: st.reset };
}
