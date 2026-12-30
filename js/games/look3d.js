// ✨ 사실감 묶음(three.js) — 3D 판들이 같이 쓰는 빛·반사·재질·모양. 계산·조작은 건드리지 않고 '보이는 것'만 바꾼다
// polish(T, rd, scene, 옵션) : 색 보정(tone mapping) + 카페 조명 반사(환경 맵) + 따뜻한 주 조명 / 차가운 보조 조명 + 부드러운 그림자 → { sun }
// gloss(T, 색, 옵션)   : 니스 칠한 플라스틱·돌(말·돌·주사위) — 표면에 카페 불빛이 비친다
// wood(T, 색, 옵션)    : 나뭇결이 있는 나무(판·벽·받침)
// rbox(T, w, h, d, r)  : 모서리를 둥글게 깎은 상자(BoxGeometry 와 같은 면 순서·같은 UV → 면마다 다른 재질·그림을 그대로 쓴다)
// lathe(T, 옆모습 점들) : 돌려 깎은 모양(말·돌·원판)
// 「✨ 고급 그래픽」을 끄면(기기에 기억 bc_gfx = '0' · 주소에 ?gfx=0) 예전처럼 가벼운 빛·재질로 그린다 — 느린 기기용. 모양(둥근 모서리)은 그대로다
import { store } from '../util.js';

try { const q = new URLSearchParams(location.search).get('gfx'); if (q === '0' || q === '1' || q === '2') store('bc_gfx', q); } catch (e) { }
export const gfxOn = () => store('bc_gfx') !== '0';
export const setGfx = on => store('bc_gfx', on ? '1' : '0');

// 카페 안 풍경을 작게 만들어 반사용으로 굽는다: 크림색 벽 · 어두운 나무 바닥 · 머리 위 따뜻한 등 셋 · 한쪽 벽의 푸르스름한 창
function cafeEnv(T, rd) {
  const room = new T.Scene(), basic = c => new T.MeshBasicMaterial({ color: c }), add = (w, h, d, x, y, z, c) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), basic(c)); m.position.set(x, y, z); room.add(m); };
  const shell = new T.Mesh(new T.BoxGeometry(20, 12, 20), [0x8a7c6c, 0x8a7c6c, 0x6b5e50, 0x44342a, 0x8a7c6c, 0x8a7c6c].map(c => new T.MeshBasicMaterial({ color: c, side: T.BackSide }))); shell.position.y = 3; room.add(shell);
  const lamp = new T.Color(0xffe2b0).multiplyScalar(9), win = new T.Color(0xbcd6ff).multiplyScalar(5);
  add(3.2, 0.2, 3.2, -3.5, 8.6, 2.5, lamp); add(2.4, 0.2, 2.4, 4, 8.6, -1, lamp); add(2, 0.2, 2, 0, 8.6, -5, lamp);
  add(0.2, 4.5, 7, 9.7, 4.5, 1, win); add(6, 3.5, 0.2, -2, 4.5, -9.7, new T.Color(0xfff1d8).multiplyScalar(2.2));
  const pm = new T.PMREMGenerator(rd), tex = pm.fromScene(room, 0.03).texture; pm.dispose();
  room.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  return tex;
}

export function polish(T, rd, scene, { sunPos = [-5, 12, 7], range = 9, exposure = 1, env = 0.55, key = 1.9, fill = 0.4, hemi = 0.5, ground = 0x35523f, far = 60 } = {}) {
  const on = gfxOn();
  rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap;
  if (on) { rd.toneMapping = T.NeutralToneMapping; rd.toneMappingExposure = exposure;   // 색은 지키면서 밝은 곳이 하얗게 날아가지 않게
    try { scene.environment = cafeEnv(T, rd); scene.environmentIntensity = env; } catch (e) { console.warn('[look3d] 반사 맵을 못 만들었어요', e); } }
  const lit = !!(on && scene.environment), hemiL = new T.HemisphereLight(0xfff6e0, ground, lit ? hemi : 1.1); scene.add(hemiL);
  const sun = new T.DirectionalLight(lit ? 0xfff0dc : 0xfff0d6, lit ? key : 1.9); sun.position.set(...sunPos); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, near: 1, far });
  if (on) { sun.shadow.radius = 3; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; }
  scene.add(sun);
  let cool = null; if (lit) { cool = new T.DirectionalLight(0xbcd2ff, fill); cool.position.set(-sunPos[0] * 1.2, sunPos[1] * 0.5, -sunPos[2] * 1.3); scene.add(cool); }   // 그늘 쪽은 창에서 드는 푸른빛
  // lite(): 켜 둔 채로 가볍게 — 반사 맵·보조 조명을 빼고 예전 밝기로(guard 가 느린 기기에서 부른다)
  const lite = () => { if (!scene.environment) return; scene.environment = null; hemiL.intensity = 1.1; sun.intensity = 1.9; sun.color.set(0xfff0d6); sun.shadow.radius = 1; if (cool) scene.remove(cool); };
  return { sun, on, lite };
}

export function gloss(T, color, o = {}) {
  if (!gfxOn()) return new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.35, metalness: 0.05 }, o));
  return new T.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 }, o));
}

// 나뭇결 그림(한 번 만들어 같이 쓴다): 긴 결 줄무늬 + 옹이 조금. 흰 바탕에 그려서 재질 색과 곱해진다
const grainOf = new WeakMap();
function grain(T) {
  if (grainOf.has(T)) return grainOf.get(T);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const y = rnd() * 256, a = 0.04 + rnd() * 0.1, wob = 2 + rnd() * 5, ph = rnd() * 6; g.strokeStyle = `rgba(70,40,15,${a})`; g.lineWidth = 0.6 + rnd() * 2.2; g.beginPath(); for (let x = -4; x <= 260; x += 8) { const yy = y + Math.sin(x / 40 + ph) * wob; x < 0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
  for (let k = 0; k < 3; k++) { const x = rnd() * 256, y = rnd() * 256; for (let r = 3; r < 16; r += 3) { g.strokeStyle = 'rgba(70,40,15,.09)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.7, 0, 0, 7); g.stroke(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; grainOf.set(T, t); return t;
}
export function wood(T, color, o = {}) {
  if (!gfxOn()) return new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.05 }, o));
  const { clearcoat, clearcoatRoughness, ...rest } = o;   // 나무는 넓은 면이라 니스 층(clearcoat) 계산을 하지 않는다 — 느린 기기에서 두 배 차이가 났다
  return new T.MeshStandardMaterial(Object.assign({ color, map: grain(T), roughness: clearcoat ? 0.38 : 0.5, metalness: 0 }, rest));
}

// 모서리가 둥근 상자. seg = 모서리를 몇 번 꺾어 둥글릴지(1 이면 비스듬히 깎은 모양)
export function rbox(T, w, h, d, r = 0.06, seg = 2) {
  r = Math.max(0.0001, Math.min(r, w / 2, h / 2, d / 2)); const n = seg * 2 + 1, geo = new T.BoxGeometry(1, 1, 1, n, n, n), P = geo.attributes.position, Nm = geo.attributes.normal, U = geo.attributes.uv;
  const half = 0.5 / n, bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r, per = (n + 1) * (n + 1), v = new T.Vector3();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), sx = Math.sign(x), sy = Math.sign(y), sz = Math.sign(z);
    v.set(x - sx * half, y - sy * half, z - sz * half).normalize();   // 가운데 한 칸이 평평한 면 전체가 되고, 나머지 칸이 모서리를 따라 휜다
    const X = bx * sx + v.x * r, Y = by * sy + v.y * r, Z = bz * sz + v.z * r; P.setXYZ(i, X, Y, Z); Nm.setXYZ(i, v.x, v.y, v.z);
    const f = Math.floor(i / per);   // 면 순서: +x −x +y −y +z −z (BoxGeometry 와 같은 방향의 UV)
    if (f === 0) U.setXY(i, 0.5 - Z / d, 0.5 + Y / h); else if (f === 1) U.setXY(i, 0.5 + Z / d, 0.5 + Y / h);
    else if (f === 2) U.setXY(i, 0.5 + X / w, 0.5 - Z / d); else if (f === 3) U.setXY(i, 0.5 + X / w, 0.5 + Z / d);
    else if (f === 4) U.setXY(i, 0.5 + X / w, 0.5 + Y / h); else U.setXY(i, 0.5 - X / w, 0.5 + Y / h);
  }
  geo.computeBoundingBox(); geo.computeBoundingSphere(); return geo;
}

// 돌려 깎기: pts = [[반지름, 높이], …] 아래에서 위로
export const lathe = (T, pts, seg = 28) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
// 가장자리가 둥근 원판(사목 돌·동전): 반지름 R, 두께 H, 가운데가 살짝 들어간 접시 모양
export function disc(T, R, H, seg = 36) {
  const e = Math.min(H / 2, R * 0.12), pts = [[0, -H / 2 + e * 0.35], [R * 0.72, -H / 2 + e * 0.35], [R * 0.8, -H / 2], [R - e, -H / 2]];
  for (let k = 1; k <= 5; k++) { const a = -Math.PI / 2 + k * Math.PI / 6; pts.push([R - e + Math.cos(a) * e, Math.sin(a) * e * (H / 2 / e)]); }
  pts.push([R - e, H / 2], [R * 0.8, H / 2], [R * 0.72, H / 2 - e * 0.35], [0, H / 2 - e * 0.35]);
  return lathe(T, pts, seg);
}
// 보드게임 말(폰): 넓은 받침 → 잘록한 몸 → 목 띠 → 둥근 머리. 높이 = hgt, 받침 반지름 = rad
export function pawn(T, rad = 0.3, hgt = 1, seg = 28) {
  const p = [[0, 0], [1, 0], [1.03, 0.04], [1, 0.1], [0.82, 0.14], [0.6, 0.2], [0.44, 0.34], [0.36, 0.5], [0.34, 0.6], [0.5, 0.63], [0.52, 0.66], [0.36, 0.69]];
  for (let k = 0; k <= 8; k++) { const a = -0.62 + k * (Math.PI / 2 + 0.62) / 8; p.push([Math.cos(a) * 0.5, 0.84 + Math.sin(a) * 0.16 * 1.0]); }
  return lathe(T, p.map(([x, y]) => [Math.max(0, x) * rad, y * hgt]), seg);
}

// 느린 기기 지키기: 처음 2초쯤 재 보고 1초에 24장을 못 그리면 ① 선명도(픽셀 비율)를 낮추고, 다시 재서 그래도 20장이 안 되면 ② lite() 로 반사·보조 조명을 뺀다
// 매 프레임 guard(dt) 를 부른다. bc_gfx = '2'(주소 ?gfx=2)면 낮추지 않는다(화면 사진 찍을 때)
export function guard(rd, lite) { let n = 0, sum = 0, step = store('bc_gfx') === '2' ? 9 : 0;
  return dt => { if (step > 1) return; n++; if (n <= 20) return; sum += dt; if (n < 110) return; const avg = sum / 90; n = 0; sum = 0;
    if (step === 0) { step = 1; if (avg > 1 / 24) { if (rd.getPixelRatio() > 1) rd.setPixelRatio(1); else { step = 2; if (lite) lite(); } } else step = 2; }
    else { step = 2; if (avg > 1 / 20 && lite) lite(); } }; }
