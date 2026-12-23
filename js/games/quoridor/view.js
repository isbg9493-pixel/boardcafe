// 🧱 쿼리도 화면 — 9×9 판(칸과 벽 홈이 번갈아 있는 격자). 아래 단추로 '말 움직이기 / 가로 벽 / 세로 벽'을 고르고 칸을 누른다. 벽은 미리 보기 뒤 한 번 더 눌러야 놓인다. 계산은 rules.js
import { h, clear, sfx } from '../../util.js';
import { N, steps, canWall, walls, pos, dist } from './rules.js';
import { arr } from '../place.js';
export function mount({ onMove }) {
  const board = h('div', { class: 'qd-board' }), said = h('p', { class: 'qd-said' }), bar = h('div', { class: 'qd-bar' }), el = h('div', { class: 'qd' }, board, h('div', { class: 'qd-side' }, bar, said));
  let S = null, C = null, mode = 'm', ghost = null, lastN = -1, note = '';
  const flip = () => !!(C && C.seat === 1), dc = (r, c) => (flip() ? [N - 1 - r, N - 1 - c] : [r, c]), da = (r, c) => (flip() ? [N - 2 - r, N - 2 - c] : [r, c]);
  const wallEl = (code, cls) => { const o = code[0], [R, Cc] = da(+code[1], +code[2]); return h('i', { class: 'qd-wall ' + o + (cls ? ' ' + cls : ''), style: o === 'h' ? { gridRow: 2 * R + 2, gridColumn: (2 * Cc + 1) + ' / span 3' } : { gridColumn: 2 * Cc + 2, gridRow: (2 * R + 1) + ' / span 3' } }); };
  function tap(R, Cc) {
    if (!C.canPlay) return; const me = C.seat;
    if (mode === 'm') { const [r, c] = dc(R, Cc); if (steps(S, me).some(([a, b]) => a === r && b === c)) onMove({ k: 'm', r, c }); else { note = '거기는 못 가요. 초록 칸을 눌러요.'; draw(); } return; }
    const [r, c] = da(Math.min(R, N - 2), Math.min(Cc, N - 2));
    if (ghost && ghost.o === mode && ghost.r === r && ghost.c === c) { ghost = null; onMove({ k: 'w', o: mode, r, c }); return; }
    if (!canWall(S, me, mode, r, c)) { ghost = null; note = arr(S.w)[me] <= 0 ? '벽을 다 썼어요.' : '거기는 벽을 못 놓아요. (겹치거나, 길을 완전히 막아요)'; sfx.no(); } else { ghost = { o: mode, r, c }; note = '한 번 더 누르면 벽이 놓여요.'; }
    draw();
  }
  function draw() {
    if (!S) return; const P = pos(S), me = C.seat, can = C.canPlay && S.win == null, go = can && mode === 'm' ? steps(S, me) : [], W = new Set(walls(S)), kids = [];
    for (let R = 0; R < N; R++) for (let Cc = 0; Cc < N; Cc++) { const [r, c] = dc(R, Cc), pw = P.findIndex(p => p[0] === r && p[1] === c), ok = go.some(([a, b]) => a === r && b === c);
      kids.push(h('button', { class: 'qd-cell' + (ok ? ' go' : '') + (R === 0 ? ' goal' : R === N - 1 ? ' home' : ''), type: 'button', style: { gridRow: 2 * R + 1, gridColumn: 2 * Cc + 1 }, 'aria-label': (R + 1) + '줄 ' + (Cc + 1) + '칸', onclick: () => tap(R, Cc) },
        pw >= 0 ? h('b', { class: 'qd-pawn' + (pw === S.turn && S.win == null ? ' on' : ''), style: { '--sc': C.colors[pw] } }) : null)); }
    for (const w of W) kids.push(wallEl(w, S.last && S.last.w === w ? 'new' : ''));
    if (ghost && can) kids.push(wallEl(ghost.o + ghost.r + ghost.c, 'ghost'));
    clear(board).append(...kids);
    const left = arr(S.w)[me >= 0 ? me : 0] || 0, mk = (m, label) => h('button', { class: 'btn qd-mode' + (mode === m ? ' on' : ''), type: 'button', disabled: !can || (m !== 'm' && left <= 0), onclick: () => { mode = m; ghost = null; note = ''; draw(); } }, label);
    clear(bar); if (me >= 0) bar.append(mk('m', '🚶 말 움직이기'), mk('h', '━ 가로 벽'), mk('v', '┃ 세로 벽'), h('span', { class: 'qd-left' }, '내 벽 ', h('b', {}, left), '개'));
    const Ws = new Set(walls(S)), d = [0, 1].map(i => dist(Ws, P[i][0], P[i][1], i));
    said.textContent = S.win != null ? '' : note || (can ? (mode === 'm' ? '초록 칸을 눌러 말을 움직여요. 맨 윗줄에 닿으면 승리!' : '벽을 놓을 칸을 눌러요. 벽은 두 칸 길이예요.') : C.names.map((n, i) => n + ' ' + d[i] + '걸음 남음').join(' · '));
  }
  function update(s, ctx) { S = s; C = ctx; if (s.n !== lastN) { if (lastN >= 0) (s.last && s.last.k === 'w' ? sfx.go : sfx.tick)(); ghost = null; note = ''; if (!ctx.canPlay) mode = 'm'; lastN = s.n; } draw(); }
  return { el, update };
}
