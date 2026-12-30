// ⚪ 알까기 3D — 탁자 위 바둑판과 도톰한 알. 내 알을 손가락으로 잡고 뒤로 당겼다 놓으면 튕긴다. 판 밖으로 나간 알은 아래로 떨어진다. 자리 1 은 건너편에서 본다
// 계산은 rules.js · 움직임은 2D 화면과 같은 물리(flick/phys.js)로 s.last 를 다시 돌려 보여 준다
import { h, sfx } from '../../util.js';
import { W, H, WORLD, stones } from './rules.js';
import { step, clampV, MAX_V } from '../flick/phys.js';
import { stage3d } from '../stage3d.js';
const K = 0.08, PULL = 0.16, MIN_PULL = 4;   // 판 좌표 100 = 3D 8칸 · 당긴 거리 × PULL = 속도(평면 화면과 같다)
export async function mount3d({ onMove }) {
  const stage = h('div', { class: 'v3-stage' }), tip = h('p', { class: 'fk-tip' }), el = h('div', { class: 'fk f3' }, stage, tip);
  const st = await stage3d(stage, { dist: 15, pol: 0.78, look: [0, 0, 0.3], polMin: 0.2, polMax: 1.3, shadow: 8 }), { T, scene, mat } = st, L = st.look;
  const top = st.tex((g, w, hh) => { const gr = g.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, '#ecd096'); gr.addColorStop(1, '#d3a862'); g.fillStyle = gr; g.fillRect(0, 0, w, hh); for (let k = 0; k < 70; k++) { const y = (k * 97 % 512) + 0.5, a = 0.03 + (k * 37 % 10) / 140; g.strokeStyle = 'rgba(110,70,25,' + a + ')'; g.lineWidth = 1 + (k % 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (k % 7) - 3, w * 0.7, y - (k % 5) + 2, w, y + (k % 4) - 2); g.stroke(); }   // 나뭇결
    g.strokeStyle = 'rgba(70,44,18,.7)'; g.lineWidth = 2; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(i * w / 10, 14); g.lineTo(i * w / 10, hh - 14); g.moveTo(14, i * hh / 10); g.lineTo(w - 14, i * hh / 10); g.stroke(); } g.lineWidth = 8; g.strokeStyle = '#5a3a1a'; g.strokeRect(0, 0, w, hh); }, 512, 512);
  const side = L.wood('#b98a4a'), topM = L.wood('#ffffff', { map: top, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 }), board = new T.Mesh(L.rbox(W * K, 0.6, H * K, 0.07, 2), [side, side, topM, side, side, side]); board.position.y = -0.3; board.castShadow = board.receiveShadow = true; scene.add(board);
  const X = x => (x - W / 2) * K, Z = y => (y - H / 2) * K, meshes = [], arrow = new T.Group();
  const shaft = new T.Mesh(new T.BoxGeometry(0.14, 0.05, 1), new T.MeshBasicMaterial({ color: '#ffb02e' })), head = new T.Mesh(new T.ConeGeometry(0.28, 0.55, 16), shaft.material); shaft.position.z = 0.5; head.rotation.x = Math.PI / 2; arrow.add(shaft, head); arrow.visible = false; scene.add(arrow);
  let S = null, C = null, lastN = -1, anim = null, drag = null, seatSet = null;
  const D0 = () => stones(S), sync = D => D.forEach((d, i) => { let m = meshes[i]; if (!m) { const col = C.colors[d.o] || '#888'; m = meshes[i] = new T.Mesh(new T.SphereGeometry(d.r * K, 40, 24), L.gloss(col, { roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2, emissive: col, emissiveIntensity: 0 })); m.scale.y = 0.45; m.castShadow = true; m.userData.i = i; scene.add(m); m.position.y = d.r * K * 0.45; }
    m.userData.out = !!d.out; if (!d.out) { m.visible = true; m.position.set(X(d.x), d.r * K * 0.45, Z(d.y)); } else if (m.position.y > -6 && m.visible && !m.userData.fall) { m.userData.fall = 1; m.position.x = X(d.x); m.position.z = Z(d.y); } });
  const shot = p => { const d = D0()[drag.i], dx = d.x - p[0], dy = d.y - p[1]; return Math.hypot(dx, dy) < MIN_PULL ? [0, 0] : clampV(dx * PULL, dy * PULL); };
  const at = e => { const p = st.ground(e, 0.2); return p ? [p.x / K + W / 2, p.z / K + H / 2] : null; };
  st.api.grab = e => { if (!S || !C || !C.canPlay || anim || S.win != null) return false; const m = st.hit(e, meshes.filter(m => m && !m.userData.out)); if (!m || D0()[m.userData.i].o !== C.seat) return false; drag = { i: m.userData.i, p: at(e) }; return true; };
  st.api.drag = e => { if (!drag) return; const p = at(e); if (p) drag.p = p; };
  st.api.drop = e => { if (!drag) return; const [vx, vy] = e && drag.p ? shot(drag.p) : [0, 0], i = drag.i; drag = null; arrow.visible = false; if (vx || vy) onMove({ i, vx: Math.round(vx * 1000) / 1000, vy: Math.round(vy * 1000) / 1000 }); };
  st.each.push((dt, t) => {
    if (anim) { for (let k = 0; k < 2 && anim; k++) { const r = step(WORLD, anim.D); anim.n++; if (!r.moving || anim.n > 620) anim = null; } sync(anim ? anim.D : D0()); }
    meshes.forEach(m => { if (!m) return; if (m.userData.fall) { m.userData.fall += dt * 14; m.position.y -= m.userData.fall * dt; if (m.position.y < -6) { m.visible = false; m.userData.fall = 0; } }
      const mine = S && C && C.canPlay && !anim && !drag && S.win == null && !m.userData.out && D0()[m.userData.i].o === C.seat; m.material.emissiveIntensity = mine ? 0.25 + 0.2 * Math.sin(t * 5) : 0; });
    if (drag && drag.p) { const d = D0()[drag.i], [vx, vy] = shot(drag.p), pw = Math.hypot(vx, vy) / MAX_V; arrow.visible = pw > 0; if (pw > 0) { const len = 0.8 + pw * 3; arrow.position.set(X(d.x), 0.5, Z(d.y)); arrow.rotation.y = Math.atan2(vx, vy); shaft.scale.z = len; shaft.position.z = len / 2; head.position.z = len + 0.2; shaft.material.color.set(pw > 0.8 ? '#ff5b3a' : pw > 0.45 ? '#ffb02e' : '#ffe27a'); } }
  });
  function update(s, ctx) {
    const first = lastN < 0; S = s; C = ctx; drag = null; arrow.visible = false;
    if (seatSet !== ctx.seat) { seatSet = ctx.seat; st.view({ az: ctx.seat === 1 ? Math.PI : 0 }); }
    if (!first && s.n !== lastN && s.last && s.last.from) { const base = D0(), D = Object.values(s.last.from).map((f, i) => Object.assign({}, base[i], { x: f[0], y: f[1], out: f[2] ? 1 : 0, vx: 0, vy: 0 })); if (D[s.last.i]) { D[s.last.i].vx = s.last.vx; D[s.last.i].vy = s.last.vy; anim = { D, n: 0 }; sfx.tick(); } }
    if (!anim) sync(D0()); lastN = s.n; tip.textContent = s.win != null ? '' : ctx.canPlay ? '내 알을 잡고 뒤로 당겼다 놓아요. 판 밖으로 나가면 죽어요! (빈 곳을 끌면 판이 돌아가요)' : '';
  }
  return { el, update, reset: st.reset };
}
