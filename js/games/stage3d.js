// 🧊 3D 무대(three.js) — 작은 판 게임들이 같이 쓰는 뼈대: 그리는 틀·불빛·그림자 + 손가락으로 돌리기·확대 + 톡 누르기(tap)·끌기(grab)
// stage3d(host, 옵션) → { T, scene, cam, mat, tex, look{ gloss, wood, rbox, lathe, disc, pawn — look3d.js }, hit(e, 물체들), ground(e, y), each[매 프레임 함수], api{ tap, grab, drag, drop }, reset(), view(바꿀 값) }
// 각도: az = 옆으로 돈 각, pol = 위에서 내려다보는 각(0 이면 바로 위). WebGL 을 못 켜면 throw → with3d 가 평면 화면으로 바꾼다
// with3d(id, 평면 mount, 3D mount) → 같은 규격의 mount. 「평면으로 보기 / 입체로 보기」를 기기에 기억한다(bc_3d_{id})
// 부루마블·에메랄드 스컬(보여 주기만)과 달리 여기 게임들은 판을 직접 눌러야 해서 3D 판을 누른다 — 대신 언제든 평면으로 바꿀 수 있다
import { h, clear, store } from '../util.js';
import { polish, guard, gloss, wood, rbox, lathe, disc, pawn, gfxOn, setGfx } from './look3d.js';
export async function stage3d(host, { fov = 34, dist = 13, az = 0, pol = 1, look = [0, 0, 0], polMin = 0.25, polMax = 1.45, azRange = Infinity, zoom = [0.6, 1.6], shadow = 9 } = {}) {
  const T = await import('../../vendor/three.module.min.js');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, 0.1, 200), rd = new T.WebGLRenderer({ antialias: true, alpha: true });
  rd.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); rd.domElement.className = 'v3-cv'; host.append(rd.domElement);
  const lk = polish(T, rd, scene, { range: shadow });   // 빛·반사·색 보정은 look3d.js 한 곳에서(사실감 묶음)
  const floor = new T.Mesh(new T.CircleGeometry(shadow * 1.4, 40), new T.ShadowMaterial({ opacity: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.31; floor.receiveShadow = true; scene.add(floor);
  const mat = (color, o = {}) => new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.05 }, o));
  const tex = (draw, w = 256, hh = 256) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const V = { az, pol, dist }, home = { az, pol, dist }, target = new T.Vector3(...look), each = [], api = {};
  const place = () => { V.pol = Math.max(polMin, Math.min(polMax, V.pol)); V.az = Math.max(home.az - azRange, Math.min(home.az + azRange, V.az)); V.dist = Math.max(home.dist * zoom[0], Math.min(home.dist * zoom[1], V.dist));
    cam.position.set(target.x + V.dist * Math.sin(V.pol) * Math.sin(V.az), target.y + V.dist * Math.cos(V.pol), target.z + V.dist * Math.sin(V.pol) * Math.cos(V.az)); cam.lookAt(target); };
  const ray = new T.Raycaster(), ndc = e => { const b = rd.domElement.getBoundingClientRect(); return new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); };
  const hit = (e, list) => { ray.setFromCamera(ndc(e), cam); const r = ray.intersectObjects(list.filter(o => o.visible), false); return r.length ? r[0].object : null; };
  const ground = (e, y = 0) => { ray.setFromCamera(ndc(e), cam); const p = new T.Vector3(); return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), p) ? p : null; };
  // 손가락: 하나 = 돌리기(또는 게임이 잡은 끌기) · 둘 = 확대 · 거의 안 움직이고 떼면 톡 누르기
  const P = new Map(); let mode = '', moved = 0, pinch = 0, cv = rd.domElement;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
    if (P.size === 2) { const [a, b] = [...P.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); if (mode === 'grab' && api.drop) api.drop(null); mode = 'pinch'; }
    else mode = api.grab && api.grab(e) ? 'grab' : 'orbit'; });
  cv.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, [e.clientX, e.clientY]);
    if (mode === 'grab') { if (api.drag) api.drag(e); } else if (mode === 'orbit') { if (moved > 8) { V.az -= dx * 0.006; V.pol -= dy * 0.005; place(); } }
    else if (mode === 'pinch' && P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { V.dist *= pinch / d; place(); } pinch = d; } });
  const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (mode === 'grab') { if (api.drop) api.drop(e.type === 'pointercancel' ? null : e); } else if (mode === 'orbit' && moved <= 8 && e.type === 'pointerup' && api.tap) api.tap(e); if (!P.size) mode = ''; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); V.dist *= e.deltaY > 0 ? 1.08 : 0.93; place(); }, { passive: false });
  const fit = () => { const w = host.clientWidth, hh = host.clientHeight; if (!w || !hh) return; rd.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); };
  new ResizeObserver(fit).observe(host);
  let seen = false, t0 = performance.now(); const slow = guard(rd, lk.lite);
  (function loop(now) { if (host.isConnected) seen = true; else if (seen) { rd.dispose(); return; } const raw = (now - t0) / 1000 || 0.016, dt = Math.min(0.05, raw); t0 = now; slow(raw); for (const f of each) f(dt, now / 1000); rd.render(scene, cam); requestAnimationFrame(loop); })(t0);
  place(); fit();
  const kit = { gloss: (c, o) => gloss(T, c, o), wood: (c, o) => wood(T, c, o), rbox: (...a) => rbox(T, ...a), lathe: (...a) => lathe(T, ...a), disc: (...a) => disc(T, ...a), pawn: (...a) => pawn(T, ...a), on: gfxOn() };
  return { T, scene, cam, mat, tex, look: kit, hit, ground, each, api, reset() { Object.assign(V, home); place(); }, view(o) { Object.assign(home, o); Object.assign(V, home); place(); } };
}
export function with3d(id, mount2d, mount3d) {
  return opts => {
    const key = 'bc_3d_' + id, box = h('div', { class: 'v3' }); let cur = null, last = null, flat = store(key) === '0', failed = false, token = 0;
    const tog = h('button', { class: 'btn small v3-tog', type: 'button', onclick: () => { flat = !flat; store(key, flat ? '0' : '1'); build(); } }), home = h('button', { class: 'btn small', type: 'button', onclick: () => cur && cur.reset && cur.reset() }, '↺ 처음 각도');
    const fx = h('button', { class: 'btn small v3-fx', type: 'button', title: '판이 느리면 꺼요', onclick: () => { setGfx(!gfxOn()); build(); } });   // ✨ 빛·반사·재질(look3d.js) — 느린 기기는 끈다
    const bar = h('div', { class: 'v3-bar' }, home, fx, tog);
    async function build() {
      const my = ++token; clear(box); cur = null; let v = null;
      if (!flat && !failed) { try { v = await mount3d(opts); } catch (e) { failed = true; } if (my !== token) return; }
      if (!v) v = mount2d(opts);
      cur = v; tog.textContent = v.reset ? '▦ 평면으로 보기' : '🧊 입체로 보기'; home.hidden = fx.hidden = !v.reset; fx.textContent = gfxOn() ? '✨ 고급 그래픽 켬' : '✨ 고급 그래픽 끔'; box.classList.toggle('flat', !v.reset); box.append(v.el); if (!failed) box.append(bar); if (last) v.update(...last);
    }
    build();
    return { el: box, update(s, ctx) { last = [s, ctx]; if (cur) cur.update(s, ctx); } };
  };
}
