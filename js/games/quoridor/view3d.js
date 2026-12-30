// 🧱 쿼리도 3D — 나무 판 위에 말과 세워진 벽. 초록 칸을 톡 누르면 말이 가고, 벽은 아래 단추로 고른 뒤 칸을 누른다(미리 보기 → 한 번 더). 자리 1 은 판 건너편에서 본다. 계산은 rules.js
import { h, clear, sfx } from '../../util.js';
import { N, WALLS, steps, canWall, walls, pos, dist } from './rules.js';
import { arr } from '../place.js';
import { stage3d } from '../stage3d.js';
export async function mount3d({ onMove }) {
  const stage = h('div', { class: 'v3-stage' }), bar = h('div', { class: 'qd-bar' }), said = h('p', { class: 'qd-said' }), el = h('div', { class: 'qd q3' }, stage, h('div', { class: 'qd-side' }, bar, said));
  const st = await stage3d(stage, { fov: 26, dist: 20.5, pol: 0.52, look: [0, 0, 0.1], polMin: 0.15, polMax: 1.25, shadow: 8 }), { T, scene, mat } = st, L = st.look;
  const base = new T.Mesh(L.rbox(9.9, 0.56, 9.9, 0.16, 2), L.wood('#7a4e28')); base.position.y = -0.25; base.castShadow = base.receiveShadow = true; scene.add(base);
  const tg = L.rbox(0.82, 0.2, 0.82, 0.05, 1), tiles = [], M = { plain: L.wood('#e9cf9c', { clearcoat: 0.2 }), goal: L.wood('#f8e2a0', { clearcoat: 0.2 }), go: mat('#7ed889', { emissive: '#1f8f3e', emissiveIntensity: 0.5 }) };
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const t = new T.Mesh(tg, M.plain); t.position.set(c - 4, 0.06, r - 4); t.receiveShadow = true; t.castShadow = true; t.userData = { r, c }; scene.add(t); tiles.push(t); }
  const wm = L.wood('#f0b23a', { roughness: 0.4, clearcoat: 0.6 }), gm = new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, emissive: '#ffffff', emissiveIntensity: 0.4 });
  const wallMesh = (code, m) => { const o = code[0], r = +code[1], c = +code[2], w = new T.Mesh(L.rbox(o === 'h' ? 1.82 : 0.15, 0.75, o === 'h' ? 0.15 : 1.82, 0.035, 1), m); w.position.set(c - 3.5, 0.5, r - 3.5); w.castShadow = true; return w; };
  const placed = {}, ghostM = { m: null }, pawns = [], stock = [[], []];
  const stockG = L.rbox(0.15, 0.75, 0.7, 0.035, 1), pawnG = L.pawn(0.3, 1.1, 32);
  // 아직 안 쓴 벽은 저마다 자기 쪽 판 밖에 세워 둔다
  for (let i = 0; i < 2; i++) for (let k = 0; k < WALLS; k++) { const w = new T.Mesh(stockG, wm); w.position.set((k - 4.5) * 0.9, 0.12, i === 0 ? 5.5 : -5.5); w.castShadow = true; scene.add(w); stock[i].push(w); }
  let S = null, C = null, mode = 'm', ghost = null, lastN = -1, note = '', seatSet = null;
  const mkPawn = col => { const g = new T.Group(), a = new T.Mesh(pawnG, L.gloss(col, { roughness: 0.28 })); a.position.y = 0.02; a.castShadow = true; g.add(a); scene.add(g); return g; };   // 돌려 깎은 말(받침·잘록한 몸·목 띠·머리)
  st.api.tap = e => {
    if (!S || !C || !C.canPlay) return; const t = st.hit(e, tiles); if (!t) return; const me = C.seat, { r, c } = t.userData;
    if (mode === 'm') { if (steps(S, me).some(([a, b]) => a === r && b === c)) onMove({ k: 'm', r, c }); else { note = '거기는 못 가요. 초록 칸을 눌러요.'; draw(); } return; }
    const ar = me === 1 ? Math.max(r - 1, 0) : Math.min(r, N - 2), ac = me === 1 ? Math.max(c - 1, 0) : Math.min(c, N - 2);
    if (ghost && ghost.o === mode && ghost.r === ar && ghost.c === ac) { ghost = null; onMove({ k: 'w', o: mode, r: ar, c: ac }); return; }
    if (!canWall(S, me, mode, ar, ac)) { ghost = null; note = arr(S.w)[me] <= 0 ? '벽을 다 썼어요.' : '거기는 벽을 못 놓아요. (겹치거나, 길을 완전히 막아요)'; sfx.no(); } else { ghost = { o: mode, r: ar, c: ac }; note = '한 번 더 누르면 벽이 놓여요.'; }
    draw();
  };
  st.each.push((dt, t) => { pawns.forEach((p, i) => { const g = p.userData.to; if (g) { p.position.x += (g[0] - p.position.x) * Math.min(1, dt * 9); p.position.z += (g[1] - p.position.z) * Math.min(1, dt * 9); const d = Math.hypot(g[0] - p.position.x, g[1] - p.position.z); p.position.y = 0.16 + Math.sin(Math.min(1, d) * Math.PI) * 0.5 + (S && S.turn === i && S.win == null ? Math.abs(Math.sin(t * 3)) * 0.08 : 0); } });
    M.go.emissiveIntensity = 0.35 + 0.3 * Math.sin(t * 5); gm.opacity = 0.5 + 0.3 * Math.sin(t * 8);
    for (const k in placed) { const w = placed[k]; if (w.position.y > 0.5) w.position.y = Math.max(0.5, w.position.y - dt * 9); } });
  function draw() {
    if (!S) return; const P = pos(S), me = C.seat, can = C.canPlay && S.win == null, go = can && mode === 'm' ? steps(S, me) : [], goal = me === 1 ? N - 1 : 0;
    tiles.forEach(t => { const { r, c } = t.userData; t.material = go.some(([a, b]) => a === r && b === c) ? M.go : r === goal ? M.goal : M.plain; });
    for (const w of walls(S)) if (!placed[w]) { const m = wallMesh(w, wm); if (lastN >= 0 && S.last && S.last.w === w) m.position.y = 3; scene.add(m); placed[w] = m; }
    if (ghostM.m) { scene.remove(ghostM.m); ghostM.m = null; } if (ghost && can) { ghostM.m = wallMesh(ghost.o + ghost.r + ghost.c, gm); scene.add(ghostM.m); }
    P.forEach((p, i) => { if (!pawns[i]) { pawns[i] = mkPawn(C.colors[i]); pawns[i].position.set(p[1] - 4, 0.16, p[0] - 4); } pawns[i].userData.to = [p[1] - 4, p[0] - 4]; });
    stock.forEach((list, i) => list.forEach((w, k) => { w.visible = k < (arr(S.w)[i] || 0); }));
    const left = arr(S.w)[me >= 0 ? me : 0] || 0, mk = (m, label) => h('button', { class: 'btn qd-mode' + (mode === m ? ' on' : ''), type: 'button', disabled: !can || (m !== 'm' && left <= 0), onclick: () => { mode = m; ghost = null; note = ''; draw(); } }, label);
    clear(bar); if (me >= 0) bar.append(mk('m', '🚶 말 움직이기'), mk('h', '━ 가로 벽'), mk('v', '┃ 세로 벽'), h('span', { class: 'qd-left' }, '내 벽 ', h('b', {}, left), '개'));
    const Ws = new Set(walls(S)), d = [0, 1].map(i => dist(Ws, P[i][0], P[i][1], i));
    said.textContent = S.win != null ? '' : note || (can ? (mode === 'm' ? '초록 칸을 눌러 말을 움직여요. 건너편 끝 줄에 닿으면 승리!' : '벽을 놓을 칸을 눌러요. 벽은 두 칸 길이예요.') : C.names.map((n, i) => n + ' ' + d[i] + '걸음 남음').join(' · '));
  }
  function update(s, ctx) { S = s; C = ctx; if (seatSet !== ctx.seat) { seatSet = ctx.seat; st.view({ az: ctx.seat === 1 ? Math.PI : 0 }); }
    if (s.n !== lastN) { if (lastN >= 0) (s.last && s.last.k === 'w' ? sfx.go : sfx.tick)(); ghost = null; note = ''; if (!ctx.canPlay) mode = 'm'; } draw(); lastN = s.n; }
  return { el, update, reset: st.reset };
}
