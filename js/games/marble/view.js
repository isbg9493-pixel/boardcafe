// 🌍 세계 한 바퀴 화면(모두의마블풍: 밝은 하늘색 판 · 나라 깃발 칸 · 별장/빌딩/호텔) — three.js 3D 판(칸 24개 · 말 · 집 · 주사위) + 아래 단추. 계산은 rules.js, 여기서는 받은 상태만 그린다
import { h, clear } from '../../util.js';
import { TILES, toll, buildCost, OFF } from './rules.js';
import { check } from '../../check.js';

// 문제 묶음(선생님이 고른 범위)이 없을 때 쓰는 기본 문제: 두 자리 × 한 자리
const basicQ = qi => { const a = 11 + (qi % 79), b = 2 + (Math.floor(qi / 79) % 8); return { t: a + ' × ' + b + ' = ?', a: String(a * b) }; };
const pickQ = (qs, qi) => { const list = Object.values(qs || {}); return list.length ? list[qi % list.length] : basicQ(qi); };
import { arr } from '../place.js';

const GC = ['#ff9f7a', '#ffd55a', '#7fd9a8', '#8fb0ff'], N = 7, SZ = 1.5;   // 구역 색 · 한 변 칸 수 · 칸 크기
const xy = i => { const m = N - 1, k = i % 24, s = Math.floor(k / m), o = k % m, e = (m * SZ) / 2;   // 칸 번호 → 판 위 좌표(오른쪽 아래에서 시계 방향)
  return s === 0 ? [e - o * SZ, e] : s === 1 ? [-e, e - o * SZ] : s === 2 ? [-e + o * SZ, -e] : [e, -e + o * SZ]; };

export function mount({ onMove }) {
  const stage = h('div', { class: 'mb-stage' }), log = h('div', { class: 'mb-log', 'aria-live': 'polite' }), ctl = h('div', { class: 'mb-ctl' }), quiz = h('div', { class: 'mb-quiz' });
  const el = h('div', { class: 'mb' }, h('div', { class: 'mb-wrap' }, stage, quiz), log, ctl);
  let T = null, G = null, S = null, C = null, lastN = -1;
  import('../../../vendor/three.module.min.js').then(m => { T = m; try { G = build(); if (S) paint(); } catch (e) { console.warn('[3d]', e); stage.textContent = '이 기기에서는 3D 판을 켤 수 없어요. 아래 글과 단추로 할 수 있어요.'; } });

  function tex(draw, w = 256, hh = 256) { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  function build() {
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 100), rd = new T.WebGLRenderer({ antialias: true, alpha: true });
    rd.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); rd.shadowMap.enabled = true; stage.append(rd.domElement);
    cam.position.set(8.8, 12.8, 8.8); cam.lookAt(0, 0, 0);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a6a45, 1.15));
    const sun = new T.DirectionalLight(0xfff2d6, 1.6); sun.position.set(5, 12, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); scene.add(sun);
    const base = new T.Mesh(new T.BoxGeometry(N * SZ + 0.9, 0.5, N * SZ + 0.9), new T.MeshStandardMaterial({ color: 0x2f6fd0, roughness: 0.45 })); base.position.y = -0.3; base.receiveShadow = true; scene.add(base);
    const mid = new T.Mesh(new T.BoxGeometry((N - 2) * SZ - 0.1, 0.12, (N - 2) * SZ - 0.1), new T.MeshStandardMaterial({ roughness: 0.9, map: tex((g, w, hh) => { const gr = g.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, '#bfe9ff'); gr.addColorStop(1, '#6fc3f7'); g.fillStyle = gr; g.fillRect(0, 0, w, hh); g.textAlign = 'center'; g.translate(w / 2, hh / 2); g.rotate(-Math.PI / 4); g.translate(-w / 2, -hh / 2); g.font = '150px sans-serif'; g.globalAlpha = 0.9; g.fillText('🌍', w / 2, hh / 2 + 10); g.globalAlpha = 1; g.lineWidth = 12; g.strokeStyle = '#fff'; g.fillStyle = '#1f4fa8'; g.font = '700 58px Jua, sans-serif'; g.strokeText('세계 한 바퀴', w / 2, 96); g.fillText('세계 한 바퀴', w / 2, 96); }, 512, 512) })); mid.position.y = 0.02; scene.background = null; mid.receiveShadow = true; scene.add(mid);
    const ICON = { start: '🚩', key: '🔑', island: '🏝️', bonus: '🏅', ferry: '🚀', tax: '💝' };
    TILES.forEach((t, i) => {
      const [x, z] = xy(i), top = tex((g, w, hh) => {
        g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, hh);
        g.fillStyle = t.t === 'land' ? GC[t.g] : '#e9e2d0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.7, 0); g.lineTo(0, hh * 0.7); g.fill();
        g.strokeStyle = '#26233a'; g.lineWidth = 10; g.strokeRect(0, 0, w, hh);
        g.translate(w / 2, hh / 2); g.rotate(-Math.PI / 4); g.fillStyle = '#26233a'; g.textAlign = 'center';   // 여기부터 화면 기준 가로 글
        g.font = '64px sans-serif'; g.fillText(t.t === 'land' ? t.flag : ICON[t.t], 0, -52);
        g.font = '700 ' + (t.name.length > 4 ? 40 : t.name.length > 3 ? 48 : 56) + 'px Jua, sans-serif'; g.fillText(t.name, 0, 14);
        if (t.t === 'land') { g.font = '700 38px sans-serif'; g.fillText(t.price + '만', 0, 62); }
      });
      const side = new T.MeshStandardMaterial({ color: 0xefe6d2, roughness: 0.7 }), mesh = new T.Mesh(new T.BoxGeometry(SZ - 0.06, 0.22, SZ - 0.06), [side, side, new T.MeshStandardMaterial({ map: top, roughness: 0.6 }), side, side, side]);
      mesh.position.set(x, 0.05, z); mesh.receiveShadow = true; mesh.castShadow = true; scene.add(mesh);
    });
    const pawns = [], houses = TILES.map(() => []), marks = TILES.map(() => null), dice = [0, 1].map(k => {
      const face = n => new T.MeshStandardMaterial({ roughness: 0.35, map: tex((g, w, hh) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.fillStyle = n === 1 ? '#e2492b' : '#26233a'; const P = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.28, .28], [.72, .28], [.5, .5], [.28, .72], [.72, .72]], 6: [[.28, .25], [.72, .25], [.28, .5], [.72, .5], [.28, .75], [.72, .75]] }[n]; for (const [a, b] of P) { g.beginPath(); g.arc(a * w, b * hh, n === 1 ? 34 : 24, 0, 7); g.fill(); } }, 128, 128) });
      const d = new T.Mesh(new T.BoxGeometry(0.8, 0.8, 0.8), [face(3), face(4), face(1), face(6), face(2), face(5)]);   // +x 3 · −x 4 · +y 1 · −y 6 · +z 2 · −z 5
      d.position.set(k ? 2.3 : 1.2, 0.55, k ? 1.2 : 2.3); d.castShadow = true; scene.add(d); return d; });
    const TOP = { 1: [0, 0, 0], 2: [-Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2], 5: [Math.PI / 2, 0, 0], 6: [Math.PI, 0, 0] };   // 그 눈이 위로 오는 회전
    const g = { scene, cam, rd, pawns, houses, marks, dice, TOP, roll: 0, shown: [], alive: true };
    const fit = () => { const w = stage.clientWidth || 600, hh = stage.clientHeight || 420; rd.setSize(w, hh); cam.aspect = w / hh; const far = w / hh < 1.05 ? 1.45 : w / hh < 1.4 ? 1.15 : 1; cam.position.set(8.8 * far, 12.8 * far, 8.8 * far); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); };
    fit(); new ResizeObserver(fit).observe(stage);
    const clock = new T.Clock();
    (function loop() {
      if (!el.isConnected && g.started) { rd.dispose(); return; } if (el.isConnected) g.started = true;
      requestAnimationFrame(loop); const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
      pawns.forEach((p, i) => { if (!p) return;   // 한 칸씩 통통 뛰어서 간다
        if (p.at !== p.to) { p.k += dt * 6; if (p.k >= 1) { p.k = 0; p.at = (p.at + 1) % 24; } }
        const a = xy(p.at), b = xy(p.at === p.to ? p.at : p.at + 1), off = [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]][i];
        p.m.position.set(a[0] + (b[0] - a[0]) * p.k + off[0], 0.16 + Math.sin(p.k * Math.PI) * 0.7 + (g.turn === i ? Math.abs(Math.sin(t * 4)) * 0.12 : 0), a[1] + (b[1] - a[1]) * p.k + off[1]); });
      if (g.roll > 0) { g.roll -= dt; dice.forEach((d, k) => { d.rotation.x += dt * (14 + k * 3); d.rotation.z += dt * (11 - k * 2); d.position.y = 0.55 + Math.abs(Math.sin(g.roll * 9)) * 0.9; if (g.roll <= 0) { d.rotation.set(...TOP[g.shown[k] || 1]); d.position.y = 0.55; } }); }
      rd.render(scene, cam);
    })();
    return g;
  }
  function paint() {
    const s = S, c = C, g = G, n = arr(s.pos).length;
    arr(s.pos).forEach((p, i) => {
      if (!g.pawns[i]) { const col = new T.Color(c.colors[i]), mat = new T.MeshStandardMaterial({ color: col, roughness: 0.35 }), grp = new T.Group();
        const body = new T.Mesh(new T.ConeGeometry(0.26, 0.62, 20), mat), head = new T.Mesh(new T.SphereGeometry(0.19, 20, 14), mat), foot = new T.Mesh(new T.CylinderGeometry(0.3, 0.32, 0.1, 20), mat);
        body.position.y = 0.36; head.position.y = 0.75; foot.position.y = 0.05; [body, head, foot].forEach(m => { m.castShadow = true; grp.add(m); }); g.scene.add(grp); g.pawns[i] = { m: grp, at: p, to: p, k: 0 }; }
      g.pawns[i].to = p; if (arr(s.out)[i]) g.pawns[i].m.visible = false;
      if ((p - g.pawns[i].at + 24) % 24 > 12) g.pawns[i].at = p;   // 열쇠·여객선으로 멀리 옮겨질 땐 바로
    });
    g.turn = s.win == null ? s.turn : -1;
    const d = arr(s.dice); if (d.length === 2 && s.n !== lastN) { g.shown = d; g.roll = 0.7; } else if (d.length === 2 && g.roll <= 0) g.dice.forEach((m, k) => m.rotation.set(...g.TOP[d[k]]));
    lastN = s.n;
    arr(s.own).forEach((o, i) => {   // 주인 표시(깃발 판) + 집
      const lv = o >= 0 ? arr(s.lv)[i] : 0, [x, z] = xy(i), key = o + ':' + lv; if (g.marks[i] && g.marks[i].key === key) return;
      if (g.marks[i]) { g.scene.remove(g.marks[i].m); g.houses[i].forEach(m => g.scene.remove(m)); g.houses[i] = []; g.marks[i] = null; }
      if (o < 0) return;
      const mat = new T.MeshStandardMaterial({ color: new T.Color(c.colors[o]), roughness: 0.4 }), dir = [Math.sign(x) * (Math.abs(x) > Math.abs(z) - 0.01 ? 1 : 0), Math.sign(z) * (Math.abs(z) >= Math.abs(x) - 0.01 ? 1 : 0)];
      const bar = new T.Mesh(new T.BoxGeometry(SZ - 0.2, 0.08, 0.16), mat); bar.position.set(x + (dir[0] && !dir[1] ? dir[0] * 0.6 : 0), 0.2, z + (dir[1] ? dir[1] * 0.6 : 0)); if (dir[0] && !dir[1]) bar.rotation.y = Math.PI / 2; g.scene.add(bar); g.marks[i] = { m: bar, key };
      if (lv > 0) {   // 1 별장(작은 집) · 2 빌딩(높은 건물) · 3 호텔(넓고 빨간 지붕)
        const hs = new T.Group(), dim = [[0.34, 0.26, 0.34], [0.36, 0.7, 0.36], [0.62, 0.5, 0.44]][lv - 1], wall = new T.Mesh(new T.BoxGeometry(...dim), lv === 2 ? new T.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 0.3 }) : mat);
        const roof = lv === 2 ? new T.Mesh(new T.BoxGeometry(dim[0] + 0.06, 0.07, dim[2] + 0.06), mat) : new T.Mesh(new T.ConeGeometry(dim[0] * 0.85, 0.24, 4), new T.MeshStandardMaterial({ color: lv === 3 ? 0xe2492b : 0x26233a }));
        wall.position.y = dim[1] / 2; roof.position.y = dim[1] + (lv === 2 ? 0.035 : 0.12); if (lv !== 2) { roof.rotation.y = Math.PI / 4; if (lv === 3) roof.scale.set(1.25, 1, 0.9); }
        wall.castShadow = roof.castShadow = true; hs.add(wall, roof); hs.position.set(x - 0.3, 0.16, z - 0.3); g.scene.add(hs); g.houses[i].push(hs);
      }
    });
  }
  function update(s, ctx) {
    S = s; C = ctx; if (G) paint();
    const me = ctx.seat, i = arr(s.pos)[me], t = TILES[i];
    log.textContent = s.log || (s.n ? '' : '주사위를 굴려 세계를 한 바퀴! 땅을 사고, 문제를 맞혀 건물을 지으면 통행료를 받아요.');
    clear(ctl); clear(quiz); quiz.classList.toggle('on', s.ph === 'quiz' && s.win == null);
    if (s.ph === 'quiz' && s.qz && s.win == null) {
      const z = s.qz, q = pickQ(ctx.qs, z.qi), mine = ctx.canPlay, send = v => onMove({ k: 'ans', ok: check(q, v) ? 1 : 0, a: q.a });
      const body = h('div', { class: 'mb-qt' }); body.innerHTML = (q.v || '') + q.t;
      const inp = h('input', { class: 'inp', autocomplete: 'off', inputmode: /^[\d\s./-]+$/.test(q.a) ? 'decimal' : 'text', placeholder: q.h ? '초성: ' + q.h : '답 쓰기', 'aria-label': '답' });
      quiz.append(...[h('small', {}, z.why === 'build' ? '🔨 맞히면 ' + TILES[z.i].name + '에 건물을 지어요' : '🎫 맞힐 때마다 통행료 ' + OFF + '% 할인 · 지금 ' + z.off + '% · 남은 문제 ' + z.left), body,
        !mine ? h('p', { class: 'mb-wait' }, ctx.names[s.turn] + ' 푸는 중…')
          : q.o ? h('div', { class: 'mb-opts' }, Object.values(q.o).map(o => { const b = h('button', { class: 'btn', type: 'button', onclick: () => send(o) }); b.innerHTML = o; return b; }))
            : h('form', { class: 'mb-ans', onsubmit: e => { e.preventDefault(); if (inp.value.trim()) send(inp.value); } }, inp, h('button', { class: 'btn gold', type: 'submit' }, '확인')),
        mine && z.why === 'toll' ? h('button', { class: 'link', type: 'button', onclick: () => onMove({ k: 'pay' }) }, z.off ? '여기까지! ' + z.off + '% 할인받고 내기' : '문제 안 풀고 그냥 내기') : null].filter(Boolean));
      if (mine && !q.o) setTimeout(() => inp.focus(), 50);
      return;
    }
    if (!ctx.canPlay) return;
    if (s.ph === 'roll') ctl.append(h('button', { class: 'btn gold big', type: 'button', onclick: () => onMove({ k: 'roll' }) }, arr(s.isl)[me] > 0 ? '🏝️ 무인도에서 쉬기' : '🎲 주사위 굴리기'));
    else ctl.append(h('span', { class: 'mb-q' }, s.ph === 'buy' ? t.flag + ' ' + t.name + ' · 값 ' + t.price + '만 · 통행료 ' + toll(i, 0) + '만' : t.name + ' ' + ['별장', '빌딩', '호텔'][arr(s.lv)[i]] + ' 짓기 ' + buildCost(i) + '만 · 통행료 ' + toll(i, arr(s.lv)[i]) + '만 → ' + toll(i, arr(s.lv)[i] + 1) + '만'),
      h('button', { class: 'btn gold', type: 'button', onclick: () => onMove({ k: 'yes' }) }, s.ph === 'buy' ? '🏠 살래요' : arr(s.miss)[me] >= 3 ? '🔨 지을래요 (문제 없이)' : '📝 문제 풀고 지을래요'), h('button', { class: 'btn', type: 'button', onclick: () => onMove({ k: 'no' }) }, '그냥 지나가기'));
  }
  return { el, update };
}
