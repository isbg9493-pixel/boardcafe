// 🌍 부루마블 화면(모두의마블풍: 밝은 하늘색 판 · 나라 깃발 칸 · 별장/빌딩/호텔) — three.js 3D 판(칸 24개 · 말 · 집 · 주사위) + 아래 단추. 계산은 rules.js, 여기서는 받은 상태만 그린다
import { h, clear, sfx } from '../../util.js';
import { TILES, toll, cost, hasB, BUILD, OFF, REVIVE_Q, REVIVE_MONEY, KEYS, assets } from './rules.js';
import { check } from '../../check.js';

// 문제 묶음(선생님이 고른 범위)이 없을 때 쓰는 기본 문제: 두 자리 × 한 자리
const basicQ = qi => { const a = 11 + (qi % 79), b = 2 + (Math.floor(qi / 79) % 8); return { t: a + ' × ' + b + ' = ?', a: String(a * b) }; };
const pickQ = (qs, qi) => { const list = Object.values(qs || {}); return list.length ? list[qi % list.length] : basicQ(qi); };
import { arr } from '../place.js';
import { polish, guard, gloss, wood, rbox, pawn as pawnGeo, gfxOn } from '../look3d.js';

const GC = ['#ff9f7a', '#ffd55a', '#7fd9a8', '#8fb0ff'], N = 7, SZ = 1.5;   // 구역 색 · 한 변 칸 수 · 칸 크기
const xy = i => { const m = N - 1, k = i % 24, s = Math.floor(k / m), o = k % m, e = (m * SZ) / 2;   // 칸 번호 → 판 위 좌표(오른쪽 아래에서 시계 방향)
  return s === 0 ? [e - o * SZ, e] : s === 1 ? [-e, e - o * SZ] : s === 2 ? [-e + o * SZ, -e] : [e, -e + o * SZ]; };

export function mount({ onMove, onLeave }) {
  const stage = h('div', { class: 'mb-stage' }), log = h('div', { class: 'mb-log', 'aria-live': 'polite' }), ctl = h('div', { class: 'mb-ctl' }), quiz = h('div', { class: 'mb-quiz' }), keyCard = h('div', { class: 'mb-key', hidden: true, 'aria-live': 'polite' }), wallet = h('div', { class: 'mb-wallet', hidden: true }), rank = h('div', { class: 'mb-rank' }); let logT = 0, logLast = null, prevTurn = null; let walletM = null; let keyN = -1, keyT = 0, seenN = -1;
  const reset = h('button', { class: 'mb-reset', type: 'button', title: '처음 각도로', onclick: () => { if (G) { Object.assign(G.orb, { th: Math.PI / 4, ph: 0.77, zoom: 1 }); G.setCam(); } } }, '↺ 처음 각도');
  const el = h('div', { class: 'mb' }, h('div', { class: 'mb-wrap' }, stage, reset, h('small', { class: 'mb-tip' }, '한 손가락: 돌리기·기울이기 · 두 손가락: 확대'), quiz, keyCard), log, ctl, wallet, rank);
  let T = null, G = null, S = null, C = null, lastN = -1;
  import('../../../vendor/three.module.min.js').then(m => { T = m; try { G = build(); if (S) paint(); } catch (e) { console.warn('[3d]', e); stage.textContent = '이 기기에서는 3D 판을 켤 수 없어요. 아래 글과 단추로 할 수 있어요.'; } });

  function tex(draw, w = 256, hh = 256) { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  function build() {
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 100), rd = new T.WebGLRenderer({ antialias: true, alpha: true });
    rd.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); stage.append(rd.domElement);
    const orb = { th: Math.PI / 4, ph: 0.77, zoom: 1, far: 1 }, R0 = 17.9;   // th 돌리기 · ph 기울기(0 = 바로 위) · zoom 확대
    const setCam = () => { const r = R0 * orb.far / orb.zoom, sp = Math.sin(orb.ph); cam.position.set(r * sp * Math.sin(orb.th), r * Math.cos(orb.ph), r * sp * Math.cos(orb.th)); const k = 0.95 * orb.far / orb.zoom; cam.lookAt(Math.sin(orb.th) * k, 0, Math.cos(orb.th) * k); };   // 판이 화면 한가운데 오게 조금 앞쪽을 본다(앞 모서리가 잘리지 않게)
    setCam();
    const lk = polish(T, rd, scene, { sunPos: [5, 12, 6], range: 8, ground: 0x8a6a45 });   // 빛·반사·색 보정(look3d.js)
    const FX = gfxOn();
    const base = new T.Mesh(rbox(T, N * SZ + 0.9, 0.5, N * SZ + 0.9, 0.14, 2), wood(T, 0x8a5a2e)); base.position.y = -0.3; base.receiveShadow = true; base.castShadow = true; scene.add(base);
    const mid = new T.Mesh(new T.BoxGeometry((N - 2) * SZ - 0.1, 0.12, (N - 2) * SZ - 0.1), new T.MeshStandardMaterial({ roughness: 0.9, map: tex((g, w, hh) => { const gr = g.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, '#bfe9ff'); gr.addColorStop(1, '#6fc3f7'); g.fillStyle = gr; g.fillRect(0, 0, w, hh); g.textAlign = 'center'; g.translate(w / 2, hh / 2); g.rotate(-Math.PI / 4); g.translate(-w / 2, -hh / 2); g.font = '150px sans-serif'; g.globalAlpha = 0.9; g.fillText('🌍', w / 2, hh / 2 + 10); g.globalAlpha = 1; g.lineWidth = 12; g.strokeStyle = '#fff'; g.fillStyle = '#1f4fa8'; g.font = '700 58px Jua, sans-serif'; g.strokeText('부루마블', w / 2, 96); g.fillText('부루마블', w / 2, 96); }, 512, 512) })); mid.position.y = 0.02; scene.background = null; mid.receiveShadow = true; scene.add(mid);
    const ICON = { start: '🚩', key: '🔑', island: '🏝️', bonus: '🏅', ferry: '🚀', tax: '💝' };
    const tileG = rbox(T, SZ - 0.06, 0.22, SZ - 0.06, 0.045, 1), tileSide = new T.MeshStandardMaterial({ color: 0xefe6d2, roughness: 0.7 });
    TILES.forEach((t, i) => {
      const [x, z] = xy(i), top = tex((g, w, hh) => {
        g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, hh);
        g.fillStyle = t.t === 'land' ? GC[t.g] : '#e9e2d0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.7, 0); g.lineTo(0, hh * 0.7); g.fill();
        g.strokeStyle = '#6b4a26'; g.lineWidth = 8; g.strokeRect(0, 0, w, hh);
        g.translate(w / 2, hh / 2); g.rotate(-Math.PI / 4); g.fillStyle = '#3a2413'; g.textAlign = 'center';   // 여기부터 화면 기준 가로 글
        g.font = '64px sans-serif'; g.fillText(t.t === 'land' ? t.flag : ICON[t.t], 0, -52);
        g.font = '700 ' + (t.name.length > 4 ? 40 : t.name.length > 3 ? 48 : 56) + 'px Jua, sans-serif'; g.fillText(t.name, 0, 14);
        if (t.t === 'land') { g.font = '700 38px sans-serif'; g.fillText(t.price + '만', 0, 62); }
      });
      const mesh = new T.Mesh(tileG, [tileSide, tileSide, new T.MeshStandardMaterial({ map: top, roughness: FX ? 0.42 : 0.6 }), tileSide, tileSide, tileSide]);
      mesh.position.set(x, 0.05, z); mesh.receiveShadow = true; mesh.castShadow = true; scene.add(mesh);
    });
    const pawns = [], houses = TILES.map(() => []), marks = TILES.map(() => null), dice = [0, 1].map(k => {
      const face = n => gloss(T, 0xffffff, { roughness: 0.25, map: tex((g, w, hh) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.fillStyle = n === 1 ? '#e2492b' : '#26233a'; const P = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.28, .28], [.72, .28], [.5, .5], [.28, .72], [.72, .72]], 6: [[.28, .25], [.72, .25], [.28, .5], [.72, .5], [.28, .75], [.72, .75]] }[n]; for (const [a, b] of P) { g.beginPath(); g.arc(a * w, b * hh, n === 1 ? 34 : 24, 0, 7); g.fill(); } }, 128, 128) });
      const d = new T.Mesh(rbox(T, 0.8, 0.8, 0.8, 0.12, 3), [face(3), face(4), face(1), face(6), face(2), face(5)]);   // +x 3 · −x 4 · +y 1 · −y 6 · +z 2 · −z 5
      d.position.set(k ? 2.3 : 1.2, 0.55, k ? 1.2 : 2.3); d.castShadow = true; scene.add(d); return d; });
    const TOP = { 1: [0, 0, 0], 2: [-Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2], 5: [Math.PI / 2, 0, 0], 6: [Math.PI, 0, 0] };   // 그 눈이 위로 오는 회전
    const g = { scene, cam, rd, pawns, houses, marks, dice, TOP, roll: 0, hold: 0, shown: [], orb, setCam, fx: [] };
    // 손가락(마우스) 조작
    const cv = rd.domElement, pts = new Map(); cv.style.touchAction = 'none'; let pinch = 0;
    cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) { } pinch = 0; });
    cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 1) { orb.th -= (e.clientX - p[0]) * 0.008; orb.ph = Math.max(0.12, Math.min(1.3, orb.ph - (e.clientY - p[1]) * 0.006)); }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) orb.zoom = Math.max(0.6, Math.min(2.6, orb.zoom * d / pinch)); pinch = d; }
      setCam(); });
    const up = e => { pts.delete(e.pointerId); pinch = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); orb.zoom = Math.max(0.6, Math.min(2.6, orb.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); setCam(); }, { passive: false });
    // 이펙트: 떠오르는 글(+20만 / −12만) · 날아가는 동전 · 건물이 솟는 모습
    g.float = (text, color, pos) => { const sp = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, map: tex((c, w, hh) => { c.font = '700 84px Jua, sans-serif'; c.textAlign = 'center'; c.lineWidth = 14; c.strokeStyle = '#fff'; c.strokeText(text, w / 2, 96); c.fillStyle = color; c.fillText(text, w / 2, 96); }, 512, 128) })); sp.scale.set(3.6, 0.9, 1); sp.position.set(pos.x, 1.6, pos.z); sp.renderOrder = 9; scene.add(sp); g.fx.push({ m: sp, t: 0, life: 1.5, kind: 'float' }); };
    g.coins = (from, to) => { for (let k = 0; k < 7; k++) { const c = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.05, 14), new T.MeshStandardMaterial({ color: 0xffc928, metalness: FX ? 0.9 : 0.5, roughness: 0.3 })); c.position.copy(from); scene.add(c); g.fx.push({ m: c, t: -k * 0.07, life: 0.75, kind: 'coin', from: from.clone(), to: to.clone() }); } };
    g.pop = m => { m.scale.setScalar(0.01); g.fx.push({ m, t: 0, life: 0.5, kind: 'pop' }); };
    const fit = () => { const w = stage.clientWidth || 600, hh = stage.clientHeight || 420; rd.setSize(w, hh); cam.aspect = w / hh; orb.far = w / hh < 1.05 ? 1.45 : w / hh < 1.4 ? 1.15 : 1.04; setCam(); cam.updateProjectionMatrix(); };
    fit(); new ResizeObserver(fit).observe(stage);
    const clock = new T.Clock(), slow = guard(rd, lk.lite);
    (function loop() {
      if (!el.isConnected && g.started) { rd.dispose(); return; } if (el.isConnected) g.started = true;
      requestAnimationFrame(loop); const raw = clock.getDelta(), dt = Math.min(0.05, raw), t = clock.elapsedTime; slow(raw);
      pawns.forEach((p, i) => { if (!p) return;   // 한 칸씩 통통 뛰어서 간다
        if (p.at !== p.to && g.roll <= 0 && g.hold <= 0) { p.k += dt * 4.2; if (p.k >= 1) { p.k = 0; p.at = (p.at + 1) % 24; } }   // 주사위가 멈추고(roll) 눈을 볼 틈(hold)이 지난 뒤에 출발
        const a = xy(p.at), b = xy(p.at === p.to ? p.at : p.at + 1), off = [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]][i];
        p.m.position.set(a[0] + (b[0] - a[0]) * p.k + off[0], 0.16 + Math.sin(p.k * Math.PI) * 0.7 + (g.turn === i ? Math.abs(Math.sin(t * 4)) * 0.12 : 0), a[1] + (b[1] - a[1]) * p.k + off[1]); });
      if (g.roll <= 0 && g.hold > 0) g.hold -= dt;
      if (g.roll > 0) { g.roll -= dt; if (g.roll <= 0) g.hold = 0.55; dice.forEach((d, k) => { d.rotation.x += dt * (14 + k * 3); d.rotation.z += dt * (11 - k * 2); d.position.y = 0.55 + Math.abs(Math.sin(g.roll * 9)) * 0.9; if (g.roll <= 0) { d.rotation.set(...TOP[g.shown[k] || 1]); d.position.y = 0.55; } }); }
      for (const f of g.fx) { f.t += dt; const k = Math.max(0, Math.min(1, f.t / f.life));
        if (f.kind === 'float') { f.m.position.y = 1.6 + k * 1.8; f.m.material.opacity = 1 - k * k; }
        else if (f.kind === 'coin') { f.m.visible = f.t >= 0; f.m.position.lerpVectors(f.from, f.to, k); f.m.position.y = 0.5 + Math.sin(k * Math.PI) * 2.2; f.m.rotation.x += dt * 14; }
        else if (f.kind === 'pop') { const e = 1 + Math.sin(k * Math.PI) * 0.35; f.m.scale.setScalar(k < 1 ? k * e : 1); }
        if (f.t >= f.life && f.kind !== 'pop') scene.remove(f.m); }
      g.fx = g.fx.filter(f => f.t < f.life);
      rd.render(scene, cam); pump();
    })();
    return g;
  }
  function paint() {
    const s = S, c = C, g = G, n = arr(s.pos).length;
    arr(s.pos).forEach((p, i) => {
      if (!g.pawns[i]) { const grp = new T.Group(), body = new T.Mesh(g.pawnG || (g.pawnG = pawnGeo(T, 0.31, 0.95, 32)), gloss(T, new T.Color(c.colors[i]), { roughness: 0.3 })); body.castShadow = true; grp.add(body);   // 돌려 깎은 말
        g.scene.add(grp); g.pawns[i] = { m: grp, at: p, to: p, k: 0 }; }
      g.pawns[i].to = p; g.pawns[i].m.visible = !arr(s.out)[i];
      if ((p - g.pawns[i].at + 24) % 24 > 12) g.pawns[i].at = p;   // 열쇠·여객선으로 멀리 옮겨질 땐 바로
    });
    g.turn = s.win == null ? s.turn : -1;
    const money = arr(s.money), pm = g.money; g.money = money;
    if (pm) { const d = money.map((v, i) => v - (pm[i] || 0)), lose = d.findIndex(v => v < 0), gain = d.findIndex(v => v > 0);
      d.forEach((v, i) => { if (v && g.pawns[i]) g.float((v > 0 ? '+' : '−') + Math.abs(v) + '만', v > 0 ? '#1fb86a' : '#f0435a', g.pawns[i].m.position); });
      if (lose >= 0 && gain >= 0 && g.pawns[lose] && g.pawns[gain]) g.coins(g.pawns[lose].m.position, g.pawns[gain].m.position);
      if (d[c.seat] > 0) sfx.ok(); else if (d[c.seat] < 0) sfx.slip(); }
    const d = arr(s.dice); if (d.length === 2 && s.n !== lastN) { g.shown = d; if (lastN >= 0 && g.prevPh === 'roll') { g.roll = 1.25; g.hold = 0; sfx.whistle(); } else if (g.roll <= 0) g.dice.forEach((m, k) => m.rotation.set(...g.TOP[d[k]])); } else if (d.length === 2 && g.roll <= 0) g.dice.forEach((m, k) => m.rotation.set(...g.TOP[d[k]]));   // 굴린 수일 때만 굴린다(사기·짓기 같은 수에는 다시 안 굴림). 1.25초 구르고 → 0.55초 눈을 본 뒤 → 말이 출발
    lastN = s.n; g.prevPh = s.ph;
    arr(s.own).forEach((o, i) => {   // 주인 표시(깃발 판) + 집
      const lv = o >= 0 ? arr(s.lv)[i] : 0, [x, z] = xy(i), key = o + ':' + lv; if (g.marks[i] && g.marks[i].key === key) return;
      const had = g.marks[i] && g.marks[i].o === o ? g.marks[i].lv : 0;   // 전에 서 있던 건물(새로 선 것만 솟아오르게)
      if (g.marks[i]) { g.scene.remove(g.marks[i].m); g.houses[i].forEach(m => g.scene.remove(m)); g.houses[i] = []; g.marks[i] = null; }
      if (o < 0) return;
      const mat = new T.MeshStandardMaterial({ color: new T.Color(c.colors[o]), roughness: 0.4 }), dir = [Math.sign(x) * (Math.abs(x) > Math.abs(z) - 0.01 ? 1 : 0), Math.sign(z) * (Math.abs(z) >= Math.abs(x) - 0.01 ? 1 : 0)];
      const bar = new T.Mesh(new T.BoxGeometry(SZ - 0.2, 0.08, 0.16), mat); bar.position.set(x + (dir[0] && !dir[1] ? dir[0] * 0.6 : 0), 0.2, z + (dir[1] ? dir[1] * 0.6 : 0)); if (dir[0] && !dir[1]) bar.rotation.y = Math.PI / 2; g.scene.add(bar); g.marks[i] = { m: bar, key, o, lv };
      // 건물 벽: 창문·문을 그려 넣는다(별장은 창 둘과 문, 빌딩은 층층이 창)
      const wallMat = k => (g.wallM || (g.wallM = {}))[k] || (g.wallM[k] = new T.MeshStandardMaterial({ roughness: 0.45, map: tex((q, w, hh) => { q.fillStyle = k === 2 ? '#f4f7ff' : '#fff3d6'; q.fillRect(0, 0, w, hh); q.fillStyle = '#7fb6e8'; q.strokeStyle = '#5a4a3a'; q.lineWidth = 3;
        if (k === 2) { for (let r = 0; r < 5; r++) for (let cc = 0; cc < 2; cc++) { q.fillRect(14 + cc * 56, 10 + r * 24, 36, 15); q.strokeRect(14 + cc * 56, 10 + r * 24, 36, 15); } }
        else { q.fillRect(12, 34, 34, 34); q.strokeRect(12, 34, 34, 34); q.fillRect(82, 34, 34, 34); q.strokeRect(82, 34, 34, 34); q.fillStyle = '#a8703a'; q.fillRect(52, 60, 24, 68); q.strokeRect(52, 60, 24, 68); } }, 128, 128) }));
      const side = dir[0] && !dir[1];   // 옆 변의 칸은 건물을 세로로 늘어놓는다
      [1, 2, 3].filter(k => hasB(lv, k)).forEach(k => {   // 1 별장(작은 집) · 2 빌딩(높은 건물) · 3 호텔(넓고 빨간 지붕) — 한 칸에 종류별로 하나씩 나란히
        const hs = new T.Group(), dim = [[0.36, 0.28, 0.36], [0.36, 0.8, 0.36], [0.5, 0.5, 0.4]][k - 1], wall = new T.Mesh(rbox(T, ...dim, 0.03, 1), k === 3 ? mat : wallMat(k));
        const roof = k === 2 ? new T.Mesh(new T.BoxGeometry(dim[0] + 0.06, 0.07, dim[2] + 0.06), mat) : new T.Mesh(new T.ConeGeometry(dim[0] * 0.85, 0.22, 4), k === 3 ? new T.MeshStandardMaterial({ color: 0xe2492b }) : mat);
        wall.position.y = dim[1] / 2; roof.position.y = dim[1] + (k === 2 ? 0.035 : 0.11); if (k !== 2) { roof.rotation.y = Math.PI / 4; if (k === 3) roof.scale.set(1.2, 1, 0.9); }
        const off = (k - 2) * 0.46, IN = 1.02;   // 칸 글자를 가리지 않게 칸 바로 안쪽(판 가운데 가장자리)에 세운다
        wall.castShadow = roof.castShadow = true; hs.add(wall, roof); hs.position.set(side ? x - dir[0] * IN : x + off, 0.16, side ? z + off : z - dir[1] * IN); g.scene.add(hs); g.houses[i].push(hs);
        if (g.money && !hasB(had, k)) { g.pop(hs); if (o === c.seat) sfx.done(); }
      });
    });
  }
  // 받은 상태를 차례대로 보여 준다(2026-12-23): 주사위가 멈추고 말이 도착한 뒤에야 그 수의 글·단추(살까요? 등)가 뜨고, 그다음 수는 그 뒤에 시작한다
  // — 예전에는 상태가 오는 대로 바로 그려서, 말이 가는 중에 '살까요?'가 뜨고 다음 사람(봇) 말이 같이 움직였다
  ctl.addEventListener('click', e => { const bt = e.target.closest('button'); if (bt && ctl.contains(bt)) clear(ctl); });   // 단, 누르자마자 새 단추가 그려졌으면(누른 단추가 이미 화면에 없으면) 건드리지 않는다 — 안 그러면 방금 뜬 '지을까요?'를 지워 버린다   // 누른 단추는 바로 치운다(두 번 누르기 방지)
  const Q = []; let cur = null, shown = true, restUntil = 0, lastKey = '', due = 0;   // due: 느린 기기에서 움직임이 너무 오래 걸리면 기다리지 않고 보여 준다
  const busy = () => !!G && (G.roll > 0 || G.hold > 0 || G.pawns.some(p => p && p.at !== p.to));
  function pump() {
    if (!shown) { if (busy() && performance.now() < due) return; ui(cur[0], cur[1]); shown = true; restUntil = performance.now() + (Q.length > 1 ? 250 : 1100); }   // 도착 → 글·단추를 보여 주고 잠깐 숨 고르기
    if (!Q.length || performance.now() < restUntil) return;
    cur = Q.shift(); S = cur[0]; C = cur[1]; clear(ctl); quiz.classList.remove('on'); if (G) paint(); shown = false; due = performance.now() + 6500; pump();
  }
  function update(s, ctx) {
    const key = JSON.stringify(s);
    if (key === lastKey) { const last = Q.length ? Q[Q.length - 1] : cur; if (last) last[1] = ctx; if (!Q.length && shown && cur) { C = ctx; ui(cur[0], ctx); } return; }   // 같은 상태(시계만 흐름)는 줄 세우지 않는다
    lastKey = key; if (Q.length > 6) Q.splice(0, Q.length - 2);   // 너무 밀리면(화면을 꺼 뒀다 켬) 건너뛴다
    Q.push([s, ctx]); if (!cur) restUntil = 0; pump();
  }
  function ui(s, ctx) {
    // 🔑 황금열쇠: 뽑은 카드를 가운데에 펼쳐 보여 준다(말이 도착할 즈음에 뜨고 잠깐 뒤 사라진다)
    if (s.kc && s.kc.n !== keyN) { keyN = s.kc.n; const K = KEYS[s.kc.i] || ['', ''], who = ctx.names[s.kc.seat], fresh = seenN >= 0; clearTimeout(keyT);
      keyT = setTimeout(() => { clear(keyCard).append(h('small', {}, '🔑 황금열쇠 · ' + who), h('b', {}, K[0]), h('p', {}, K[1])); keyCard.hidden = false; keyCard.classList.remove('in'); void keyCard.offsetWidth; keyCard.classList.add('in'); if (fresh) sfx.fanfare(); keyT = setTimeout(() => { keyCard.hidden = true; }, 3600); }, 0); }
    seenN = s.n;
    const me = ctx.seat, i = arr(s.pos)[me], t = TILES[i];
    { const tx = s.log || (s.n ? '' : '주사위를 굴려 세계를 한 바퀴! 땅을 사고, 문제를 맞혀 건물을 지으면 통행료를 받아요.'), who = s.ph === 'roll' ? prevTurn : s.turn;   // 누구 일인지: 굴릴 차례로 넘어온 글은 바로 앞 사람 것
      clear(log); if (s.log && who != null && who >= 0 && ctx.names[who]) log.append(h('b', { class: 'mb-who', style: { '--sc': ctx.colors[who % ctx.colors.length] } }, ctx.names[who])); log.append(tx); prevTurn = s.turn; }
    // 진행 글은 판 가운데 위쪽에 떴다가 사라진다(2026-12-24 — 왼쪽 아래는 잘 안 봐서). 같은 글이면 다시 띄우지 않는다
    if (log.textContent !== logLast) { logLast = log.textContent; log.classList.remove('show'); void log.offsetWidth; log.classList.add('show'); clearTimeout(logT); logT = setTimeout(() => log.classList.remove('show'), 4600); }
    // 🏆 왼쪽 아래: 재산 순위(이기는 기준 = 돈 + 땅 + 건물) + 내 앞길 주의
    { const N = ctx.names.length, own = arr(s.own), lvs = arr(s.lv), out = arr(s.out), rows = ctx.names.map((nm, k) => ({ k, nm, a: Math.round(assets(s, k)), land: own.filter(o => o === k).length, bd: own.reduce((x, o, j) => x + (o === k ? [1, 2, 3].filter(b => hasB(lvs[j], b)).length : 0), 0), out: !!out[k] })).sort((x, y) => (x.out - y.out) || (y.a - x.a)), top = Math.max(1, ...rows.map(r => r.a));
      let warn = null; if (me >= 0 && !out[me] && s.win == null) { const p = arr(s.pos)[me], risk = []; for (let d = 2; d <= 12; d++) { const j = (p + d) % 24, o = own[j]; if (o != null && o >= 0 && o !== me && !out[o]) risk.push([toll(j, lvs[j]), TILES[j].name, d]); }
        risk.sort((x, y) => y[0] - x[0]); warn = risk.length ? h('p', { class: 'mb-warn' }, '⚠️ 앞 12칸에 남의 땅 ' + risk.length + '곳 · 가장 비싼 곳 ', h('b', {}, risk[0][1] + ' ' + risk[0][0] + '만'), ' (' + risk[0][2] + '칸 앞)') : h('p', { class: 'mb-warn ok' }, '✅ 앞 12칸에는 남의 땅이 없어요'); }
      clear(rank).append(h('small', { class: 'mb-rh' }, '🏆 재산 순위 ', h('i', {}, '돈 + 땅 + 건물')), ...rows.map((r, x) => h('div', { class: 'mb-rr' + (r.k === me ? ' me' : '') + (r.out ? ' out' : ''), style: { '--sc': ctx.colors[r.k % ctx.colors.length], '--w': Math.max(4, Math.round(r.a / top * 100)) + '%' } },
        h('em', {}, r.out ? '💸' : String(x + 1)), h('span', {}, r.nm), h('small', {}, r.out ? '파산' : '땅 ' + r.land + ' · 건물 ' + r.bd), h('b', {}, r.out ? '—' : r.a + '만'))), ...(warn ? [warn] : [])); }
    clear(ctl); clear(quiz); quiz.classList.toggle('on', s.ph === 'quiz' && s.win == null);
    ctl.classList.toggle('mid', !!ctx.canPlay && s.win == null && (s.ph === 'buy' || s.ph === 'build'));
    if (ctl.classList.contains('mid')) log.classList.remove('show');   // 가운데 창이 같은 말을 하니 진행 글은 겹쳐 띄우지 않는다   // 살까요? · 지을까요? 는 가운데에 크게(오른쪽 아래에서는 잘 안 보였다)
    // 💵 내 지갑: 가진 돈을 지폐(50만 · 10만 · 5만 · 1만)로 보여 준다
    { const m = me >= 0 && !arr(s.out)[me] ? Math.round(arr(s.money)[me] || 0) : null; wallet.hidden = m == null;
      if (m != null && m !== walletM) { let left = Math.max(0, m); const diff = walletM == null ? 0 : m - walletM;
        clear(wallet).append(h('div', { class: 'mb-wh' }, h('small', {}, '💵 내 지갑'), h('b', {}, m + '만'), diff ? h('em', { class: diff > 0 ? 'up' : 'down' }, (diff > 0 ? '+' : '') + diff + '만') : ''),
          h('div', { class: 'mb-bills' }, m <= 0 ? h('small', {}, '텅 비었어요…') : [[50, 'b50'], [10, 'b10'], [5, 'b5'], [1, 'b1']].map(([v, c]) => { const k = Math.floor(left / v); left -= k * v; const show = Math.min(k, 5);
            return k ? h('span', { class: 'mb-stack', title: v + '만 원 ' + k + '장' }, Array.from({ length: show }, (_, j) => h('i', { class: 'mb-bill ' + c, style: { '--j': j } }, j === show - 1 ? h('b', {}, String(v)) : '')), h('em', {}, '×' + k)) : ''; })));
        if (diff) { wallet.classList.remove('up', 'down'); void wallet.offsetWidth; wallet.classList.add(diff > 0 ? 'up' : 'down'); clearTimeout(wallet._t); wallet._t = setTimeout(() => { const e = wallet.querySelector('.mb-wh em'); if (e) e.remove(); }, 5000); } walletM = m; } }
    if (arr(s.out)[me] && s.win == null) {   // 💸 파산: 재기 문제(A) 또는 나가기(D)를 고른다 — 차례와 상관없이
      const rv = arr(s.rv)[me]; quiz.classList.add('on');
      if (rv === 0) quiz.append(h('div', { class: 'mb-qt' }, '💸 파산했어요!'), h('small', {}, '어떻게 할까요?'),
        h('button', { class: 'btn gold wide', type: 'button', onclick: () => onMove({ k: 'rvgo' }) }, '📝 재기 문제 도전 — ' + REVIVE_Q + '문제 연속 정답이면 ' + REVIVE_MONEY + '만으로 부활'),
        h('button', { class: 'btn wide', type: 'button', onclick: () => { onMove({ k: 'quit' }); setTimeout(() => onLeave && onLeave(), 400); } }, '🚪 대기실로 나가서 다른 게임 하기'));
      else if (rv === 1) { const q = pickQ(ctx.qs, arr(s.rq)[me]), send = v => { const ok = check(q, v); if (ok) sfx.ok(); else sfx.no(); onMove({ k: 'rv', ok: ok ? 1 : 0 }); };
        const body = h('div', { class: 'mb-qt' }); body.innerHTML = (q.v || '') + q.t; const inp = h('input', { class: 'inp', autocomplete: 'off', placeholder: q.h ? '초성: ' + q.h : '답 쓰기', 'aria-label': '답' });
        quiz.append(h('small', {}, '📝 재기 문제 · 연속 정답 ' + arr(s.rs)[me] + ' / ' + REVIVE_Q + ' (틀리면 처음부터)'), body,
          q.o ? h('div', { class: 'mb-opts' }, Object.values(q.o).map(o => { const b = h('button', { class: 'btn', type: 'button', onclick: () => send(o) }); b.innerHTML = o; return b; }))
            : h('form', { class: 'mb-ans', onsubmit: e => { e.preventDefault(); if (inp.value.trim()) send(inp.value); } }, inp, h('button', { class: 'btn gold', type: 'submit' }, '확인')),
          h('button', { class: 'link', type: 'button', onclick: () => { onMove({ k: 'quit' }); setTimeout(() => onLeave && onLeave(), 400); } }, '그만하고 대기실로 나가기'));
        if (!q.o) setTimeout(() => inp.focus(), 50); }
      else quiz.classList.remove('on');
      return;
    }
    if (s.ph === 'quiz' && s.qz && s.win == null) {
      const z = s.qz, q = pickQ(ctx.qs, z.qi), mine = ctx.canPlay, send = v => onMove({ k: 'ans', ok: check(q, v) ? 1 : 0, a: q.a });
      const body = h('div', { class: 'mb-qt' }); body.innerHTML = (q.v || '') + q.t;
      const inp = h('input', { class: 'inp', autocomplete: 'off', inputmode: /^[\d\s./-]+$/.test(q.a) ? 'decimal' : 'text', placeholder: q.h ? '초성: ' + q.h : '답 쓰기', 'aria-label': '답' });
      quiz.append(...[h('small', {}, z.why === 'build' ? '🔨 맞히면 ' + TILES[z.i].name + '에 건물을 지어요' : '🎫 ' + TILES[z.i].name + ' 통행료 ' + toll(z.i, arr(s.lv)[z.i]) + '만 · 맞힐 때마다 ' + OFF + '% 할인 · 지금 ' + z.off + '% · 남은 문제 ' + z.left), body,
        !mine ? h('p', { class: 'mb-wait' }, ctx.names[s.turn] + ' 푸는 중…')
          : q.o ? h('div', { class: 'mb-opts' }, Object.values(q.o).map(o => { const b = h('button', { class: 'btn', type: 'button', onclick: () => send(o) }); b.innerHTML = o; return b; }))
            : h('form', { class: 'mb-ans', onsubmit: e => { e.preventDefault(); if (inp.value.trim()) send(inp.value); } }, inp, h('button', { class: 'btn gold', type: 'submit' }, '확인')),
        mine && z.why === 'toll' ? h('button', { class: 'link', type: 'button', onclick: () => onMove({ k: 'pay' }) }, z.off ? '여기까지! ' + z.off + '% 할인받고 내기' : '문제 안 풀고 그냥 내기') : null].filter(Boolean));
      if (mine && !q.o) setTimeout(() => inp.focus(), 50);
      return;
    }
    if (!ctx.canPlay) return;
    if (s.ph === 'roll') ctl.append(h('button', { class: 'btn gold big', type: 'button', onclick: () => onMove({ k: 'roll' }) }, arr(s.isl)[me] > 0 ? '🏝️ 무인도에서 쉬기' : '🎲 주사위 굴리기'));
    else if (s.ph === 'buy') ctl.append(h('b', { class: 'mb-ask' }, t.flag + ' ' + t.name + '에 도착! 살까요?'), h('span', { class: 'mb-q' }, '값 ' + t.price + '만 · 통행료 ' + toll(i, 0) + '만'),
      h('button', { class: 'btn gold', type: 'button', onclick: () => onMove({ k: 'yes' }) }, '🏠 살래요'), h('button', { class: 'btn', type: 'button', onclick: () => onMove({ k: 'no' }) }, '그냥 지나가기'));
    else { const lv = arr(s.lv)[i], money = arr(s.money)[me], free = arr(s.miss)[me] >= 3, have = [1, 2, 3].filter(k => hasB(lv, k)).map(k => BUILD[k]).join('·');   // 별장·빌딩·호텔 — 한 땅에 종류별로 하나씩, 올 때마다 하나
      ctl.append(h('b', { class: 'mb-ask' }, t.flag + ' ' + t.name + '에 건물을 지을까요?'), h('span', { class: 'mb-q' }, (have ? '지은 것: ' + have + ' · ' : '') + (free ? '🔨 이번엔 문제 없이 지어요' : '📝 문제를 맞히면 지어요')),
        h('div', { class: 'mb-builds' }, [1, 2, 3].map(k => { const c = cost(i, k), done = hasB(lv, k); return h('button', { class: 'btn gold mb-build', type: 'button', disabled: done || money < c, onclick: () => onMove({ k: 'yes', lv: k }) }, h('b', {}, ['', '🏠', '🏢', '🏨'][k] + ' ' + BUILD[k]), h('small', {}, done ? '지었어요 ✔' : c + '만 · 통행료 +' + (toll(i, lv | (1 << (k - 1))) - toll(i, lv)) + '만')); })),
        h('button', { class: 'btn', type: 'button', onclick: () => onMove({ k: 'no' }) }, '안 지을래요')); }
  }
  return { el, update };
}
