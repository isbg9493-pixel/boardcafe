// 🎉 다 같이 하는 게임 화면(윷놀이 · 주제 빙고) — TV(진행 화면)와 학생 아이패드가 같은 화면을 쓴다. 계산은 yut.js · bingo.js
// update(p, ctx): p = cafe/{code}/party 그대로 · ctx = { key(내 참가 열쇠 — 팀이면 't0', 개인이면 uid, 구경이면 ''), host(진행 화면이면 true), now }
import { h, clear, modal } from '../util.js';
import * as Y from './yut.js';
import * as B from './bingo.js';
import * as V from './seven.js';
import * as X from './six.js';
import * as M from './mask.js';
import { mount3d } from './mask3d.js';

const A = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
export // 📖 방법 창: 하는 방법(번호 단계) + 💡 잘하는 요령
const howTo = (title, steps, tips) => modal(title, h('div', { class: 'hp' }, h('ol', { class: 'hp-steps' }, steps.map(t => h('li', {}, h('p', {}, t)))), h('h3', { class: 'hp-tips-h' }, '💡 잘하는 요령'), h('ul', { class: 'hp-tips' }, tips.map(t => h('li', {}, t)))));
const TEAMC = ['#ff6a4d', '#3d8bff', '#36c98a', '#ffb020'];
export const orderOf = p => Object.keys((p && p.units) || {}).sort((a, b) => (p.units[a].i || 0) - (p.units[b].i || 0));
const put = (el, ...kids) => { clear(el).append(...kids.flat(Infinity).filter(k => k != null && k !== false)); return el; };   // null 은 빼고 붙인다
const S = (tag, attrs, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) e.setAttribute(k, v); for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); return e; };

/* ───────── 🎋 윷놀이 ───────── */
// 윷판 칸 좌표(600×600): 0 = 오른쪽 아래(출발·도착), 반시계 방향
const XY = (() => { const a = 540, b = 60, st = 96, p = {};
  for (let i = 0; i <= 5; i++) p[i] = [a, a - st * i]; for (let i = 1; i <= 5; i++) p[5 + i] = [a - st * i, b];
  for (let i = 1; i <= 5; i++) p[10 + i] = [b, b + st * i]; for (let i = 1; i <= 4; i++) p[15 + i] = [b + st * i, a];
  p[20] = [460, 140]; p[21] = [380, 220]; p[22] = [300, 300]; p[23] = [220, 380]; p[24] = [140, 460]; p[25] = [140, 140]; p[26] = [220, 220]; p[27] = [380, 380]; p[28] = [460, 460];
  return p; })();
const BIG = new Set([0, 5, 10, 15, 22]);
export const YUT_TIPS = ['상대 말이 내 말 바로 뒤(1~3칸)에 있으면 잡히기 쉬워요. 멀리 달아나거나, 내가 먼저 잡아요.', '큰 칸(모서리·가운데)에 딱 서면 지름길로 갈 수 있어요. 지름길이 훨씬 빨라요.', '말을 업으면 한 번에 같이 가서 빨라요. 하지만 잡히면 둘 다 집으로 돌아가요.', '상대 말을 잡으면 한 번 더 던져요. 잡을 수 있으면 잡는 게 좋아요.', '윷·모가 나오면 한 번 더! 모아 둔 것 가운데 무엇을 먼저 쓸지 잘 골라요.'];
export const YUT_GUIDE = ['팀끼리 돌아가며 윷을 던져요. 도는 1칸, 개는 2칸, 걸은 3칸, 윷은 4칸, 모는 5칸을 가요.', '윷이나 모가 나오면 한 번 더 던져요. 상대 말이 있는 칸에 딱 도착하면 그 말을 잡고, 또 한 번 더 던져요.', '잡힌 말은 처음(집)으로 돌아가요.', '우리 팀 말이 있는 칸에 도착하면 업혀서 같이 다녀요. 빨리 가지만, 잡히면 같이 잡혀요.', '모퉁이 칸(큰 동그라미)이나 가운데 칸에 딱 멈추면, 다음에는 지름길로 갈 수 있어요.', '빽도가 나오면 말 하나가 뒤로 한 칸 가요.', '출발한 칸으로 돌아와서 한 걸음 더 나가면 그 말은 들어온 거예요. 말 네 개를 먼저 다 들여보낸 팀이 이겨요!'];

export function mountYut({ onMove }) {
  const boardEl = h('div', { class: 'yt-board' }), teamsEl = h('div', { class: 'yt-under' }), side = h('div', { class: 'yt-side' }), el = h('div', { class: 'yt' }, h('div', { class: 'yt-left' }, boardEl, teamsEl), side);
  let pi = 0, lastCnt = -1, sig = '', shownCnt = -1;
  const MARK = ['●', '▲', '■', '★'];   // 색을 구별하기 어려운 친구도 알아보게 팀마다 무늬
  // 말 하나(겹친 말은 쌓아 올려 그린다)
  function token(t, cnt, col, extra) {
    const g = S('g', { class: 'yt-pc ' + (extra || '') }), k = Math.min(cnt, 4);
    g.append(S('ellipse', { cx: 0, cy: 12, rx: 22, ry: 9, class: 'yt-sh' }));
    for (let j = 0; j < k; j++) { const y = -j * 7; g.append(S('ellipse', { cx: 0, cy: y + 5, rx: 21, ry: 13, fill: col, class: 'yt-pe' }), S('ellipse', { cx: 0, cy: y, rx: 21, ry: 13, fill: col, class: 'yt-pb' }), S('ellipse', { cx: -5, cy: y - 4, rx: 10, ry: 4.5, class: 'yt-hl' })); }
    g.append(S('text', { y: -(k - 1) * 7 + 6, class: 'yt-n' }, MARK[t % 4]));
    if (cnt > 1) g.append(S('circle', { cx: 19, cy: -(k - 1) * 7 - 13, r: 11, class: 'yt-bd' }), S('text', { x: 19, y: -(k - 1) * 7 - 8, class: 'yt-bn' }, cnt));
    return g;
  }
  function update(p, ctx) {
    const s = p.s, order = orderOf(p), n = s.n, me = order.indexOf(ctx.key), can = s.win == null && (ctx.host || me === s.turn), team = s.turn;
    if (s.cnt !== lastCnt) { pi = 0; lastCnt = s.cnt; }
    const now = JSON.stringify([s, ctx.key, can, pi, Object.keys(p.units || {})]); if (now === sig) return; sig = now;   // 달라진 게 없으면 다시 그리지 않는다(1초마다 불려도 깜박이지 않게)
    const fresh = s.cnt !== shownCnt; shownCnt = s.cnt;   // 방금 일어난 일만 한 번 움직여 보여 준다
    const pend = A(s.pend), L = can && s.ph === 'move' ? Y.legal(s, team) : []; if (pi >= pend.length) pi = 0;
    const opts = L.filter(m => m.pi === pi), col = t => TEAMC[t % TEAMC.length], name = t => (p.units[order[t]] || {}).n || (t + 1) + '팀';
    // ── 윷판
    const svg = S('svg', { viewBox: '0 0 600 600', class: 'yt-svg', role: 'img', 'aria-label': '윷판' });
    svg.append(S('defs', {},
      S('linearGradient', { id: 'ytw', x1: 0, y1: 0, x2: 1, y2: 1 }, S('stop', { offset: 0, 'stop-color': '#c9995c' }), S('stop', { offset: .5, 'stop-color': '#a8733f' }), S('stop', { offset: 1, 'stop-color': '#8a5a2b' })),
      S('radialGradient', { id: 'ytm', cx: .5, cy: .42, r: .75 }, S('stop', { offset: 0, 'stop-color': '#fff6dc' }), S('stop', { offset: 1, 'stop-color': '#f1d79c' })),
      S('radialGradient', { id: 'ytc', cx: .4, cy: .35, r: .8 }, S('stop', { offset: 0, 'stop-color': '#fff3b8' }), S('stop', { offset: 1, 'stop-color': '#ffc83d' }))));
    svg.append(S('rect', { x: 4, y: 4, width: 592, height: 592, rx: 40, fill: 'url(#ytw)', class: 'yt-frame' }), S('rect', { x: 22, y: 22, width: 556, height: 556, rx: 28, fill: 'url(#ytm)', class: 'yt-mat' }));
    const line = (a, b) => S('line', { x1: XY[a][0], y1: XY[a][1], x2: XY[b][0], y2: XY[b][1], class: 'yt-ln' });
    svg.append(line(0, 5), line(5, 10), line(10, 15), line(15, 0), line(5, 15), line(10, 0));
    // 가는 방향 화살표(출발 칸에서 위로 · 반시계 방향)
    svg.append(S('path', { d: 'M572 470 L572 400 M562 414 L572 398 L582 414', class: 'yt-arrow' }), S('path', { d: 'M470 28 L400 28 M414 18 L398 28 L414 38', class: 'yt-arrow' }), S('path', { d: 'M28 130 L28 200 M18 186 L28 202 L38 186', class: 'yt-arrow' }), S('path', { d: 'M130 572 L200 572 M186 562 L202 572 L186 582', class: 'yt-arrow' }));
    for (let i = 0; i <= 28; i++) { const big = BIG.has(i), [x, y] = XY[i];
      svg.append(S('circle', { cx: x, cy: y + 3, r: big ? 31 : 19, class: 'yt-nsh' }), S('circle', { cx: x, cy: y, r: big ? 31 : 19, class: 'yt-nd' + (big ? ' big' : ''), fill: big ? 'url(#ytc)' : '#fffdf5' }));
      if (big) svg.append(S('circle', { cx: x, cy: y, r: 22, class: 'yt-nin' })); }
    svg.append(S('g', { transform: `translate(${XY[0][0]} ${XY[0][1]})` }, S('text', { y: 5, class: 'yt-go' }, '출발')), S('text', { x: XY[22][0], y: XY[22][1] + 6, class: 'yt-go' }, '★'));
    const lm = s.lm;
    for (const m of opts) if (m.to !== Y.DONE) svg.append(S('circle', { cx: XY[m.to][0], cy: XY[m.to][1], r: BIG.has(m.to) ? 39 : 28, class: 'yt-to', style: 'stroke:' + col(team) }));
    if (opts.some(m => m.to === Y.DONE)) svg.append(S('g', { class: 'yt-fin', transform: 'translate(540 498)' }, S('rect', { x: -44, y: -16, width: 88, height: 30, rx: 15, fill: col(team) }), S('text', { y: 5 }, '🏁 들어와요')));
    for (let t = 0; t < n; t++) { const by = {}; A(A(s.pos)[t]).forEach((x, i) => { if (x >= 0 && x !== Y.DONE) (by[x] = by[x] || []).push(i); });
      for (const [node, list] of Object.entries(by)) { const [x, y] = XY[node], m = opts.find(o => t === team && list.includes(o.i)), moved = fresh && lm && lm.team === t && lm.to === +node;
        const g = token(t, list.length, col(t), (m ? 'can ' : '') + (moved ? 'moved' : '')), wrap = S('g', { transform: `translate(${x} ${y - 4})` }, g);
        if (m) wrap.addEventListener('click', () => onMove({ k: 'move', pi: m.pi, i: m.i }));
        svg.append(wrap); } }
    if (fresh && lm && lm.cap) svg.append(S('text', { x: XY[lm.to][0], y: XY[lm.to][1] - 44, class: 'yt-boom' }, '💥 잡았다!'));
    clear(boardEl).append(svg);
    // ── 옆: 윷가락 · 지금 할 일 · 팀 현황
    const last = s.last, rolled = fresh && last && !lm;
    const sticks = h('div', { class: 'yt-sticks' + (rolled ? ' roll' : '') }, last ? [h('div', { class: 'yt-st' }, A(last.st).map((f, i) => h('i', { class: (f ? 'flat' : 'round') + (i === 0 ? ' mark' : ''), style: { '--d': i } }, f ? h('span', {}, i === 0 ? '✕' : '✕✕✕') : null))),
      h('b', { class: 'yt-res', style: { '--tc': col(last.by) } }, Y.NAME[last.r], h('small', {}, last.r > 0 ? last.r + '칸' : '뒤로 1칸'))] : h('span', { class: 'yt-wait' }, '🎋 윷을 던져 시작해요'));
    const act = h('div', { class: 'yt-act', style: { '--tc': col(s.win != null ? s.win : team) } });
    const add = (...k) => act.append(...k.flat().filter(x => x != null && x !== false));
    if (s.win != null) add(h('h3', {}, '🎉 ' + name(s.win) + ' 승리!'));
    else { add(h('h3', {}, h('i', { class: 'yt-dot' }), name(team) + ' 차례', me === team ? h('em', {}, p.mode === 'solo' ? '나!' : '우리 팀!') : null));
      if (s.ph === 'throw') add(can ? h('button', { class: 'btn gold big yt-throw', type: 'button', onclick: () => onMove({ k: 'throw' }) }, '🎋 윷 던지기') : h('p', {}, '윷을 던지는 중…'), s.bonus ? h('small', {}, '💥 잡아서 한 번 더 던져요!') : null, pend.length ? h('small', {}, '모아 둔 것: ' + pend.map(r => Y.NAME[r]).join(' · ') + ' → 한 번 더!') : null);
      else { add(h('div', { class: 'yt-pend' }, pend.map((r, i) => h('button', { class: 'yt-chip' + (i === pi ? ' on' : ''), type: 'button', disabled: !can, onclick: () => { pi = i; update(p, ctx); } }, h('b', {}, Y.NAME[r]), h('small', {}, r > 0 ? r + '칸' : '뒤로')))),
        can ? h('p', {}, pend.length > 1 ? '① 쓸 것을 고르고 ② 반짝이는 말을 눌러요' : '반짝이는 말을 눌러요. 점선 동그라미가 도착하는 곳!') : h('p', {}, '어느 말을 움직일지 고르는 중…'));
        const fr = opts.find(o => A(s.pos[team])[o.i] === Y.HOME);
        if (can && fr) add(h('button', { class: 'btn yt-new', type: 'button', onclick: () => onMove({ k: 'move', pi: fr.pi, i: fr.i }) }, '🏠 새 말 내보내기', h('small', {}, fr.to === Y.DONE ? '' : ' → ' + Y.NAME[pend[pi]] + ' 자리')));
        if (can && !opts.length) add(h('small', {}, '이것으로는 움직일 말이 없어요. 다른 것을 골라요.')); } }
    const lmTxt = lm ? name(lm.team) + ' · ' + Y.NAME[lm.r] + (lm.n > 1 ? ' (말 ' + lm.n + '개 업고)' : '') + (lm.to === Y.DONE ? ' → 🏁 들어왔어요!' : '') + (lm.cap ? ' → 💥 상대 말 ' + lm.cap + '개를 잡았어요!' : '') : '';
    const mini = (t, kind) => h('i', { class: 'yt-mini ' + kind, style: { '--tc': col(t) } }, kind === 'done' ? '🏁' : MARK[t % 4]);
    const teams = h('div', { class: 'yt-teams' }, order.map((k, t) => { const hc = Y.homeCount(s, t), dc = Y.doneCount(s, t), on = s.k - hc - dc;
      return h('div', { class: 'yt-team' + (t === s.turn && s.win == null ? ' on' : '') + (t === me ? ' me' : '') + (s.win === t ? ' win' : ''), style: { '--tc': col(t) } },
        h('b', {}, mini(t, 'home'), name(t), t === me ? h('em', {}, p.mode === 'solo' ? '나' : '우리 팀') : null),
        h('div', { class: 'yt-row' }, h('small', {}, '집'), h('span', {}, hc ? Array.from({ length: hc }, () => mini(t, 'home')) : h('small', {}, '없음')), h('small', { class: 'yt-on' }, '판 위 ' + on + '개')),
        h('div', { class: 'yt-row' }, h('small', {}, '들어옴'), h('span', {}, Array.from({ length: dc }, () => mini(t, 'done')), Array.from({ length: s.k - dc }, () => h('i', { class: 'yt-mini slot' })))));
    }));
    teamsEl.style.setProperty('--n', n); put(teamsEl, teams);
    put(side, sticks, act, lmTxt ? h('p', { class: 'yt-log' }, lmTxt) : null, !ctx.host && me < 0 ? h('p', { class: 'yt-log' }, '팀이 정해지지 않아 구경만 할 수 있어요') : null,
      h('button', { class: 'btn small', type: 'button', onclick: () => howTo('🎋 윷놀이 하는 방법', YUT_GUIDE, YUT_TIPS) }, '📖 방법'));
  }
  return { el, update };
}

/* ───────── 🔤 주제 빙고 ───────── */
export const BINGO_TIPS = ['친구들도 쓸 것 같은 흔한 낱말을 많이 적어요. 남이 불러도 내 칸이 칠해지니까요.', '흔한 낱말은 가운데와 대각선에 놓아요. 줄이 여러 개 지나가는 자리예요.', '내 차례에는 줄이 거의 다 된 칸의 낱말을 불러요.', '아무도 안 쓸 것 같은 낱말은 내 차례에만 칠할 수 있어요. 너무 많이 쓰면 불리해요.'];
export const BINGO_GUIDE = ['선생님이 주제를 알려 줘요. 예: 과일', '시간 안에 내 빙고판 칸마다 주제에 맞는 낱말을 하나씩 적어요. 같은 낱말을 두 번 적으면 손해예요.', '시간이 끝나면 한 명씩 돌아가며 자기 판의 낱말 하나를 불러요.', '누가 부른 낱말이 내 판에도 있으면 그 칸에 색이 칠해져요.', '가로, 세로, 대각선으로 한 줄이 다 칠해지면 1줄 빙고!', '정해진 줄 수를 먼저 만든 사람(팀)이 이겨요. 친구들이 많이 적었을 것 같은 낱말을 적는 게 요령이에요.'];
// 낱말 길이(한글 1 · 영문/숫자 0.6) → 칸 너비에 한 줄로 들어가는 글자 크기를 CSS 가 계산한다(--len)
const wlen = w => Math.max(2, [...String(w || '')].reduce((a, c) => a + (c.charCodeAt(0) < 128 ? 0.62 : 1), 0));
export function mountBingo({ onWord, onCall, onSkip }) {
  const head = h('div', { class: 'bg-head' }), main = h('div', { class: 'bg-main' }), el = h('div', { class: 'bg' }, head, main);
  let inputs = [], shownKey = '', pick = '';
  const left = (t, now) => Math.max(0, Math.ceil((t - now) / 1000));
  function update(p, ctx) {
    const s = p.s || {}, n = p.n, order = orderOf(p), set = B.calledSet(s), boards = p.b || {}, mine = ctx.key && p.units[ctx.key] ? ctx.key : '', my = boards[mine], now = ctx.now, name = k => (p.units[k] || {}).n || '?';
    const cur = s.ph === 'call' ? A(s.order)[s.turn % A(s.order).length] : '', myTurn = !!mine && cur === mine;
    const timer = s.ph === 'fill' ? left(p.endAt, now) : s.ph === 'call' ? left((s.ta || now) + p.sec * 1000, now) : 0;
    put(head, h('div', { class: 'bg-topic' }, h('small', {}, '주제'), h('b', {}, p.topic)),
      h('div', { class: 'bg-ph' }, s.ph === 'fill' ? '✏️ 낱말을 채워요' : s.ph === 'call' ? '📣 ' + name(cur) + ' 차례' : '🏁 끝!'),
      s.ph !== 'end' ? h('div', { class: 'bg-time' + (timer <= 10 ? ' hot' : '') }, h('small', {}, '남은 시간'), h('b', {}, Math.floor(timer / 60) + ':' + String(timer % 60).padStart(2, '0'))) : null,
      h('div', { class: 'bg-goal' }, h('small', {}, '목표'), h('b', {}, p.goal + '줄')),
      h('button', { class: 'btn small', type: 'button', onclick: () => howTo('🔤 주제 빙고 하는 방법', BINGO_GUIDE, BINGO_TIPS) }, '📖 방법'));
    const key = s.ph + ':' + mine + ':' + (ctx.host ? 'h' : 's') + ':' + n;
    // 내 빙고판(학생) — 채우는 동안은 입력 칸을 다시 만들지 않는다(글자를 치는 중에 지워지지 않게)
    if (!ctx.host && mine && s.ph === 'fill') {
      if (key !== shownKey) { shownKey = key; inputs = Array.from({ length: n * n }, (_, i) => { const inp = h('input', { class: 'bg-in', maxlength: '12', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': (i + 1) + '번 칸' }); inp.addEventListener('input', () => inp.parentNode && inp.parentNode.style.setProperty('--len', wlen(inp.value))); inp.addEventListener('change', () => onWord(i, inp.value.trim())); inp.addEventListener('blur', () => onWord(i, inp.value.trim())); return inp; });
        clear(main).append(h('p', { class: 'bg-tip' }), h('div', { class: 'bg-grid', style: { '--n': n } }, inputs.map(inp => h('div', { class: 'bg-w' }, inp)))); }
      const cells = B.cellsOf(my, n), dup = B.dupes(my, n);
      inputs.forEach((inp, i) => { if (document.activeElement !== inp && inp.value !== cells[i]) inp.value = cells[i]; inp.classList.toggle('dup', dup.has(i)); inp.parentNode.style.setProperty('--len', wlen(inp.value)); });
      main.querySelector('.bg-tip').textContent = '「' + p.topic + '」에 맞는 낱말을 칸마다 하나씩 적어요. ' + B.filled(my, n) + ' / ' + n * n + '칸' + (dup.size ? ' · 빨간 칸은 같은 낱말이에요(한 번만 칠해져요)' : '');
      return;
    }
    shownKey = key;
    const wall = h('div', { class: 'bg-wall' }, h('small', {}, '부른 낱말 ' + A(s.called).length + '개'), h('div', {}, A(s.called).slice().reverse().map((c, i) => h('span', { class: i === 0 ? 'new' : '' }, c.w))));
    const rk = (s.ph === 'end' && A(s.rank).length ? A(s.rank) : B.ranking(boards, order, n, set));
    const score = h('div', { class: 'bg-score' }, rk.map((r, i) => h('div', { class: 'bg-row' + (r.key === cur ? ' on' : '') + (r.key === mine ? ' me' : '') + (r.lines >= p.goal ? ' win' : '') }, h('i', {}, s.ph === 'fill' ? '✏️' : i + 1), h('b', {}, name(r.key)), s.ph === 'fill' ? h('span', {}, B.filled(boards[r.key], n) + ' / ' + n * n + '칸') : h('span', {}, '🎯 ' + r.lines + '줄 · ' + r.hit + '칸'))));
    if (ctx.host || !mine) {   // TV(또는 구경): 큰 현황판 — 낱말판 내용은 보여 주지 않는다(전략이니까)
      put(main, s.ph === 'fill' ? h('div', { class: 'bg-big' }, h('h2', {}, '주제: ' + p.topic), h('p', {}, n + '×' + n + ' 빙고판에 낱말을 채우는 중…')) : s.ph === 'end' ? h('div', { class: 'bg-big' }, h('h2', {}, '🎉 ' + (rk[0] ? name(rk[0].key) : '') + ' 빙고!')) : wall, score,
        !ctx.host && !mine ? h('p', { class: 'bg-tip' }, s.ph === 'fill' ? '곧 참가돼요…' : '이번 판은 구경해요. 다음 판부터 같이 해요!') : null);
      return;
    }
    const cells = B.cellsOf(my, n), mk = B.marks(my, n, set), mylines = B.lines(my, n, set);
    if (!cells.includes(pick) || set.has(B.norm(pick))) pick = '';
    const grid = h('div', { class: 'bg-grid show', style: { '--n': n } }, cells.map((w, i) => h('div', { class: 'bg-w', style: { '--len': wlen(w) } }, h('button', { class: 'bg-c' + (mk[i] ? ' hit' : '') + (!w ? ' empty' : '') + (pick && w === pick ? ' pick' : ''), type: 'button', disabled: !myTurn || mk[i] || !w || s.ph !== 'call', onclick: () => { pick = w; update(p, ctx); } }, w || '·'))));
    const can = B.callable(my, n, set);
    put(main, h('p', { class: 'bg-tip' + (myTurn ? ' turn' : '') }, s.ph === 'end' ? '끝! 내 빙고는 ' + mylines + '줄이에요.' : myTurn ? (can.length ? '내 차례! 부를 낱말 칸을 누르고 「부르기」를 눌러요.' : '부를 낱말이 없어요. 「넘기기」를 눌러요.') : name(cur) + '이(가) 낱말을 고르는 중… (내 빙고 ' + mylines + ' / ' + p.goal + '줄)'),
      grid, myTurn && s.ph === 'call' ? h('div', { class: 'row c' }, can.length ? h('button', { class: 'btn gold big', type: 'button', disabled: !pick, onclick: () => { const w = pick; pick = ''; onCall(w); } }, pick ? '📣 「' + pick + '」 부르기' : '📣 부르기') : h('button', { class: 'btn', type: 'button', onclick: onSkip }, '⏭ 넘기기')) : null, wall, score);
  }
  return { el, update };
}

/* ───────── 🃏 플립 7 ───────── */
export const SEVEN_TIPS = ['카드가 많아질수록 같은 숫자가 나오기 쉬워요. 큰 숫자(10·11·12)를 갖고 있으면 더 위험해요.', '점수가 15점쯤 넘으면 멈출지 생각해 봐요. 꽝이 되면 0점이에요.', '🛟 구명조끼가 있으면 한 번은 안전해요. 그때는 한 장 더 받아 볼 만해요.', '❄️ 얼음은 점수가 높은 친구를 멈추게 할 때 써요. 내가 불안하면 나에게 써서 점수를 지켜도 돼요.', '🎁 세 장 더는 카드가 많은 친구에게 주면 꽝이 되기 쉬워요.', 'TV 로 이미 나온 숫자를 봐요. 많이 나온 숫자는 다시 나오기 어려워요.'];
export const SEVEN_GUIDE = ['내 차례가 오면 둘 중 하나를 골라요. 「한 장 더」 아니면 「멈추기」.', '숫자 카드를 받으면 내 앞에 놓여요. 멈추면 내 숫자를 모두 더한 만큼 점수를 받아요.', '조심! 내가 가진 숫자가 또 나오면 꽝이에요. 꽝이면 이번 판은 0점이에요. (⭕ 3, 7, 10 → 5 를 받음: 괜찮아요  ❌ 3, 7, 10 → 7 을 받음: 꽝!)', '큰 숫자는 점수가 크지만 카드가 많아서 또 나오기 쉬워요. 12 는 12장, 3 은 3장, 1 은 1장뿐이에요.', '서로 다른 숫자 7장을 모으면 15점을 더 받고, 그 판은 바로 끝나요.', '점수 카드: +2 ~ +10 은 그만큼 더해요. ×2 는 숫자를 더한 값을 두 배로 만들어요.', '❄️ 얼음: 한 친구를 골라 멈추게 해요(그 친구는 지금 점수를 받고 쉬어요). 🎁 세 장 더: 한 친구를 골라 카드 세 장을 받게 해요. 🛟 구명조끼: 꽝을 한 번 막아 줘요.', '판을 여러 번 해서 목표 점수에 먼저 닿으면 이겨요.'];
const cardEl = (c, cls) => h('i', { class: 'sv-c ' + (typeof c === 'number' ? 'n n' + c : c === 'x2' ? 'mod x2' : 'mod') + (cls ? ' ' + cls : '') }, typeof c === 'number' ? c : c === 'x2' ? '×2' : c);
export function mountSeven({ onMove }) {
  const head = h('div', { class: 'bg-head' }), act = h('div', { class: 'sv-act' }), grid = h('div', { class: 'sv-grid' }), el = h('div', { class: 'sv' }, head, act, grid);
  let sig = '', timeEl = null, shown = -1;
  function update(p, ctx) {
    const s = p.s || {}, order = orderOf(p), me = order.indexOf(ctx.key), name = i => (p.units[order[i]] || {}).n || (i + 1) + '번', who = V.actor(s), can = (s.ph === 'turn' || s.ph === 'pick') && (ctx.host || me === who);
    const left = s.ph === 'turn' || s.ph === 'pick' ? Math.max(0, Math.ceil(((s.ta || 0) + (p.sec || 20) * 1000 - ctx.now) / 1000)) : null;
    const now = JSON.stringify([s, ctx.key, Object.keys(p.units || {})]);
    if (now === sig) { if (timeEl && left != null) { timeEl.firstChild.textContent = left + '초'; timeEl.parentNode.classList.toggle('hot', left <= 5); } return; }
    sig = now; const fresh = s.cnt !== shown; shown = s.cnt;
    const P = order.map((_, i) => V.pl(s, i)), tot = A(s.tot), deckN = A(s.deck).length, pm = i => (p.mode === 'team' ? TEAMC[i % TEAMC.length] : null);
    timeEl = h('b', {}, left != null ? left + '초' : '–');
    put(head, h('div', { class: 'bg-topic' }, h('small', {}, '판'), h('b', {}, s.rd || 1)), h('div', {}, h('small', {}, '목표'), h('b', {}, (s.goal || 0) + '점')), h('div', {}, h('small', {}, '남은 카드'), h('b', {}, deckN + '장')), h('div', { class: 'bg-time' }, h('small', {}, '남은 시간'), timeEl),
      h('button', { class: 'btn small', type: 'button', onclick: () => howTo('🃏 플립 7 하는 방법', SEVEN_GUIDE, SEVEN_TIPS) }, '📖 방법'));
    // 방금 일어난 일
    const say = e => { const n = name(e.who); return e.t === 'num' ? n + ': ' + e.c + ' 받음' : e.t === 'mod' ? n + ': 점수 카드 ' + (e.c === 'x2' ? '×2' : e.c) : e.t === 'bust' ? '💥 ' + n + ': ' + e.c + ' 가 또 나와서 꽝!' : e.t === 'save' ? '🛟 ' + n + ': ' + e.c + ' 가 또 나왔지만 구명조끼로 살았어요' : e.t === 'stay' ? '✋ ' + n + ': 멈추고 ' + e.v + '점' : e.t === 'sc' ? '🛟 ' + n + ': 구명조끼를 받음' : e.t === 'scx' ? '🛟 구명조끼를 줄 친구가 없어 버렸어요' : e.t === 'act' ? (e.c === 'F' ? '❄️ ' : '🎁 ') + n + ': ' + (e.c === 'F' ? '얼음' : '세 장 더') + ' 카드를 뽑음' : e.t === 'freeze' ? '❄️ ' + n + ': 얼어서 멈춤 (' + e.v + '점)' : e.t === 'three' ? '🎁 ' + n + ': 세 장을 받아요' : e.t === 'f7' ? '🌈 ' + n + ': 일곱 장 완성! +15점' : ''; };
    const evs = A(s.ev).map(say).filter(Boolean), log = evs.length ? h('p', { class: 'sv-log' + (fresh ? ' new' : '') }, evs.slice(-4).map((t, i, a) => h('span', { class: i === a.length - 1 ? 'last' : '' }, t))) : null;
    const btn = (t, fn, cls, dis) => h('button', { class: 'btn ' + (cls || ''), type: 'button', disabled: !!dis, onclick: fn }, t);
    const kids = [];
    if (s.ph === 'turn') { const q = P[who] || {}, has = q.nums.length || q.mods.length, v = V.score(q), r = Math.round(V.risk(s, who) * 100);
      kids.push(h('h3', {}, name(who) + ' 차례', me === who ? h('em', {}, p.mode === 'team' ? '우리 팀!' : '내 차례!') : null));
      if (can) kids.push(h('div', { class: 'sv-btns' }, btn('🃏 한 장 더!', () => onMove({ k: 'hit' }), 'pri big sv-hit'), btn(has ? '✋ 멈추기 · ' + v + '점 챙기기' : '✋ 멈추기', () => onMove({ k: 'stay' }), 'gold big sv-stay', !has)),
        p.odds && q.nums.length ? h('div', { class: 'sv-risk', role: 'img', 'aria-label': '꽝 가능성 ' + r + '%' }, h('i', { style: { width: Math.max(3, r) + '%' } })) : null,
        p.odds && q.nums.length ? h('small', {}, '지금 한 장 더 받으면 꽝일 가능성: 남은 ' + deckN + '장 가운데 ' + Math.round(V.risk(s, who) * deckN) + '장 (약 ' + r + '%)' + (q.sc ? ' · 🛟 구명조끼 있음' : '')) : !has ? h('small', {}, '카드가 없을 때는 한 장을 받아야 해요') : null);
      else kids.push(h('p', {}, '한 장 더 받을지, 멈출지 고르는 중…')); }
    else if (s.ph === 'pick') { const q = A(s.pq)[0], F = q.c === 'F';
      kids.push(h('h3', {}, (F ? '❄️ 얼음 카드! ' : '🎁 세 장 더 카드! ') + name(who) + (F ? ' — 누구를 멈추게 할까요?' : ' — 누가 세 장을 받을까요?')));
      if (can) kids.push(h('div', { class: 'sv-btns pick' }, V.ins(s).map(i => btn([name(i), i === who ? ' (나)' : '', h('small', {}, ' ' + V.score(P[i]) + '점 · ' + P[i].nums.length + '장')], () => onMove({ k: 'give', to: i }), i === who ? '' : 'gold'))), h('small', {}, F ? '얼음을 받은 친구는 지금 점수를 받고 이번 판을 쉬어요. 나에게 써도 돼요.' : '세 장을 받다가 같은 숫자가 나오면 꽝이에요. 나에게 써도 돼요.'));
      else kids.push(h('p', {}, '누구에게 줄지 고르는 중…')); }
    else if (s.ph === 'rdend' || s.ph === 'end') { const rs = A(s.rs), rk = V.ranking(s);
      kids.push(h('h3', {}, s.ph === 'end' ? '🎉 ' + name(s.win) + ' 승리! (' + tot[s.win] + '점)' : (s.rd || 1) + '번째 판 끝!' + (s.f7 != null ? ' 🌈 ' + name(s.f7) + ' 일곱 장 완성' : '')),
        h('div', { class: 'sv-rank' }, rk.map((r, k) => h('span', { class: k === 0 ? 'top' : '' }, (k + 1) + '. ' + name(r.i) + ' ', h('b', {}, r.v + '점'), rs[r.i] != null ? h('small', {}, ' (+' + rs[r.i] + ')') : null))));
      if (s.ph === 'rdend') kids.push(btn('▶ 다음 판', () => onMove({ k: 'next' }), 'gold')); }
    put(act, log, kids); act.className = 'sv-act' + (can ? ' mine' : '') + (s.ph === 'end' ? ' end' : '');
    // 모두의 카드(TV 로 다 보인다 — 누가 위험한지, 어떤 숫자가 많이 나왔는지가 정보)
    grid.style.setProperty('--cols', Math.min(6, Math.ceil(Math.sqrt(order.length * 1.6))));
    const card = i => { const q = P[i], v = V.score(q), on = (s.ph === 'turn' || s.ph === 'pick') && i === who, lastEv = A(s.ev).filter(e => e.who === i && (e.t === 'num' || e.t === 'mod')).map(e => e.c);
      const stt = q.st === 'bust' ? ['꽝', 'bust'] : q.st === 'stay' ? ['멈춤 ' + v + '점', 'stay'] : q.st === 'froze' ? ['❄️ 얼음 ' + v + '점', 'stay'] : q.nums.length >= 7 ? ['🌈 일곱 장!', 'f7'] : [v + '점', 'in'];
      return h('div', { class: 'sv-p ' + q.st + (on ? ' on' : '') + (i === me ? ' me' : '') + (s.f7 === i ? ' f7' : ''), style: pm(i) ? { '--tc': pm(i) } : {} },
        h('div', { class: 'sv-ph' }, h('b', {}, name(i), i === me ? h('em', {}, p.mode === 'team' ? '우리' : '나') : null), h('span', { class: 'sv-tot' }, (tot[i] || 0) + '점')),
        h('div', { class: 'sv-cards' }, q.nums.map(c => cardEl(c, fresh && lastEv.includes(c) ? 'new' : '')), q.st === 'bust' && q.dup != null ? cardEl(q.dup, 'dup') : null, q.mods.map(c => cardEl(c, fresh && lastEv.includes(c) ? 'new' : '')), q.sc ? h('i', { class: 'sv-c sc' }, '🛟') : null, !q.nums.length && !q.mods.length && !q.sc ? h('small', { class: 'sv-none' }, '아직 카드 없음') : null),
        h('div', { class: 'sv-st ' + stt[1] }, stt[0], q.st === 'in' && q.nums.length < 7 ? h('small', {}, ' · 숫자 ' + q.nums.length + '/7') : null)); };
    // 6명(팀)까지는 탁자에 둘러앉은 모양(나는 아래 · 친구는 왼쪽·위·오른쪽), 더 많으면 바둑판
    const ring = order.length <= 6; el.classList.toggle('ring', ring);
    if (ring) { const n = order.length, base = me >= 0 ? me : 0, oth = Array.from({ length: n - 1 }, (_, k) => (base + 1 + k) % n), m = oth.length;
      put(grid, h('div', { class: 'sv-top' }, (m === 1 ? oth : oth.slice(1, m - 1)).map(card)), h('div', { class: 'sv-left' }, m >= 2 ? card(oth[0]) : null), h('div', { class: 'sv-right' }, m >= 2 ? card(oth[m - 1]) : null), h('div', { class: 'sv-bot' }, card(base))); }
    else put(grid, order.map((_, i) => card(i)));
    if (!ctx.host && me < 0) grid.append(h('p', { class: 'yt-log' }, '이번 게임은 구경만 할 수 있어요'));
  }
  return { el, update };
}

/* ───────── 🐮 젝스님트 ───────── */
export const SIX_TIPS = ['줄 끝의 수보다 조금만 큰 카드가 가장 안전해요. 바로 옆에 붙으니까요.', '카드가 5장 찬 줄은 위험해요. 그 줄에 붙을 카드는 피해요.', '아주 작은 카드는 소머리가 적은 줄이 있을 때 일찍 써요. 줄을 골라 가져가도 벌점이 적어요.', '55 와 11·22·33 같은 카드는 소머리가 많아요. 그런 카드가 있는 줄은 가져가지 않게 조심해요.', '다른 친구들도 같은 줄을 노려요. 내 카드가 여섯 번째가 될 수 있다는 걸 생각해요.'];
export const SIX_GUIDE = ['모두 동시에 내 카드 가운데 한 장을 골라요. 다른 친구가 뭘 골랐는지는 몰라요.', '다 고르면 작은 수부터 차례로 줄에 붙여요. 내 카드보다 작으면서 가장 가까운 수 옆에 붙어요. (줄 끝이 20, 35, 60 일 때 → 내 카드 40 은 35 옆에)', '조심! 한 줄에 카드는 5장까지예요. 내 카드가 여섯 번째가 되면 그 줄 5장을 내가 다 가져가요. 내 카드는 새 줄의 첫 장이 돼요.', '가져간 카드의 소머리(🐮) 수가 벌점이에요. 소머리가 많은 카드: 55 는 7개, 11·22·33… 은 5개, 10·20·30… 은 3개, 5·15·25… 는 2개.', '내 카드가 모든 줄 끝보다 작으면, 줄 하나를 골라서 가져가야 해요. 소머리가 적은 줄을 골라요.', '카드를 다 쓰면 끝! 벌점(소머리)이 가장 적은 사람이 이겨요.'];
const sixCard = (c, cls, d) => h('i', { class: 'sx-c h' + X.heads(c) + (cls ? ' ' + cls : ''), style: d ? { '--d': d } : null }, h('b', {}, c), h('small', {}, '🐮 ', h('u', {}, X.heads(c))));
export function mountSix({ onPick, onTake }) {
  const head = h('div', { class: 'bg-head' }), tip = h('p', { class: 'bg-tip' }), rowsEl = h('div', { class: 'sx-rows' }), logEl = h('div', { class: 'sx-log' }), handEl = h('div', { class: 'sx-hand' }), score = h('div', { class: 'sx-score' }), el = h('div', { class: 'sx' }, head, tip, rowsEl, logEl, handEl, score);
  let sig = '', timeEl = null, shown = -1;
  function update(p, ctx) {
    const s = p.s || {}, order = orderOf(p), me = order.indexOf(ctx.key), name = i => (p.units[order[i]] || {}).n || (i + 1) + '번', pk = p.pk || {}, picked = i => { const x = pk[order[i]]; return x && x.t === (s.cnt || 0) ? x.c : null; };
    const left = s.ph === 'pick' || s.ph === 'choose' ? Math.max(0, Math.ceil(((s.ta || 0) + (p.sec || 30) * 1000 - ctx.now) / 1000)) : null;
    const now = JSON.stringify([s, ctx.key, pk, Object.keys(p.units || {})]);
    if (now === sig) { if (timeEl && left != null) { timeEl.textContent = left + '초'; timeEl.parentNode.classList.toggle('hot', left <= 5); } return; }
    sig = now; const fresh = s.cnt !== shown; shown = s.cnt;
    const rows = A(s.rows).map(A), hand = me >= 0 ? X.handOf(s, me) : [], mine = me >= 0 ? picked(me) : null, choosing = s.ph === 'choose', canTake = choosing && (ctx.host || me === s.who), log = A(s.log), q = A(s.q);
    timeEl = h('b', {}, left != null ? left + '초' : '–');
    put(head, h('div', { class: 'bg-topic' }, h('small', {}, '판'), h('b', {}, s.rounds ? (s.rd || 1) + ' / ' + s.rounds : (s.rd || 1) + '판째 · 66점까지')), h('div', {}, h('small', {}, '차례'), h('b', {}, Math.min(s.t || 1, s.hs || 1) + ' / ' + (s.hs || 1))), h('div', { class: 'bg-time' }, h('small', {}, '남은 시간'), timeEl),
      h('button', { class: 'btn small', type: 'button', onclick: () => howTo('🐮 젝스님트 하는 방법', SIX_GUIDE, SIX_TIPS) }, '📖 방법'));
    const waitN = order.filter((_, i) => X.handOf(s, i).length && picked(i) == null).length;
    tip.className = 'bg-tip' + ((s.ph === 'pick' && me >= 0 && mine == null) || canTake ? ' turn' : '');
    tip.textContent = s.ph === 'end' ? '🎉 끝! ' + name(s.win) + ' 승리 — 소머리(벌점)가 가장 적어요 (🐮 ' + ((s.pen || {})[s.win] || 0) + ')'
      : choosing ? '⚠️ ' + name(s.who) + '의 카드 ' + (q[0] || {}).c + ' 는 모든 줄보다 작아요. ' + (canTake ? '가져갈 줄을 눌러요!' : '가져갈 줄을 고르는 중…')
        : me >= 0 && mine == null ? '낼 카드 한 장을 골라요. 다 고르면 한꺼번에 공개돼요.' : me >= 0 ? '골랐어요! (' + mine + ') 바꾸고 싶으면 다른 카드를 눌러요. 아직 ' + waitN + '명이 고르는 중…' : '카드를 고르는 중… 아직 ' + waitN + '명';
    rowsEl.style.setProperty('--R', rows.length);
    put(rowsEl, rows.map((row, r) => { const hs = X.rowHeads(row), newC = fresh ? log.filter(e => e.r === r).map(e => e.c) : [];
      const kids = [h('span', { class: 'sx-rn' }, (r + 1) + '번 줄'), row.map(c => sixCard(c, newC.includes(c) ? 'new' : '', log.findIndex(e => e.c === c) + 1)), Array.from({ length: 5 - row.length }, () => h('i', { class: 'sx-c slot' })), h('i', { class: 'sx-c boom' }, '💥', h('small', {}, '여섯 번째')), h('span', { class: 'sx-rh' + (row.length >= 5 ? ' full' : '') }, '🐮 ' + hs)];
      return canTake ? h('button', { class: 'sx-row take', type: 'button', onclick: () => onTake(r) }, kids, h('em', {}, '이 줄 가져가기')) : h('div', { class: 'sx-row' + (row.length >= 5 ? ' full' : '') }, kids); }));
    put(logEl, log.length ? [h('small', {}, '방금:'), log.map(e => h('span', { class: e.took ? 'took' : '' }, name(e.by) + ' ' + e.c + (e.took ? ' → 💥 ' + (e.r + 1) + '번 줄 가져감 (🐮 ' + e.took + ')' : ' → ' + (e.r + 1) + '번 줄'))), q.length ? h('span', { class: 'wait' }, '기다리는 카드: ' + q.map(x => x.c).join(', ')) : null] : null);
    put(handEl, me >= 0 && s.ph !== 'end' ? [h('small', {}, hand.length ? '내 카드' : '카드를 다 썼어요'), h('div', {}, hand.map(c => { const b = h('button', { class: 'sx-hb' + (mine === c ? ' on' : ''), type: 'button', disabled: s.ph !== 'pick', onclick: () => onPick(c, s.cnt || 0) }, sixCard(c)); return b; }))] : null);
    const rk = X.ranking(s);
    put(score, rk.map((r, k) => h('span', { class: 'sx-u' + (r.i === me ? ' me' : '') + (s.ph === 'end' && k === 0 ? ' top' : '') + (choosing && r.i === s.who ? ' on' : ''), style: p.mode === 'team' ? { '--tc': TEAMC[r.i % TEAMC.length] } : {} }, h('b', {}, name(r.i)), ' 🐮 ' + r.v, s.ph === 'pick' && X.handOf(s, r.i).length ? h('i', { class: picked(r.i) != null ? 'ok' : '' }, picked(r.i) != null ? '✔' : '…') : null)));
    if (!ctx.host && me < 0) score.append(h('p', { class: 'yt-log' }, '이번 게임은 구경만 할 수 있어요'));
  }
  return { el, update };
}

/* ───────── 🎭 에메랄드 스컬 ───────── */
export const MASK_TIPS = ['아래층(1·2·3)부터 놓으면 안전해요. 4 나 5 를 일찍 놓으면 아래층을 못 써서 꽝이 되기 쉬워요.', '남은 주사위가 1~2개면 「그만」을 생각해요. 적을수록 놓을 게 안 나오기 쉬워요.', '주사위를 다 놓으면 점수가 커져요. 석상은 2점이 5점으로, 보석은 3점이 5점으로 올라요.', '⭐ 별은 보석을 놓아 끝낼 때만 점수가 돼요. 「그만」이나 「다 놓음」이면 0점이에요.', '3층은 점수 대신 🔄 표를 줘요. 표가 있으면 꽝을 한 번 피할 수 있어요.', '주사위를 더 사려면 점수를 내야 해요(4개 1점 · 5개 3점 · 6개 6점 · 7개 10점). 점수가 적을 때는 3개가 좋아요.', '예측은 굴리기 전마다 걸 수 있어요. 처음에 한 개, 지켜보다가 한 개 걸어도 돼요. 대신 먼저 건 사람이 더 많이 받아요.', '예측은 틀려도 잃지 않아요. 두 개 다 걸어요.'];
export const MASK_GUIDE = ['한 명이 주사위를 굴려요(굴리는 사람). 나머지는 "어떻게 끝날까?"를 예측해요.', '굴리는 사람: 먼저 주사위를 몇 개 굴릴지 골라요. 3개는 공짜예요. 더 많이 굴리려면 점수를 내요.', '주사위를 굴린 뒤, 한 층을 골라 그 눈을 놓아요. 1·2·3 은 돌계단, 4 는 석상(2개까지), 5 는 꼭대기 보석(1개)이에요. 한 번에 한 층만 놓아요.', '조심! 한 번 놓으면 그보다 아래층에는 못 놓아요. (⭕ 2 를 놓은 뒤 4 를 놓기  ❌ 4 를 놓은 뒤 2 를 놓기)', '⭐ 별(6)은 만능이에요. 아무 층에나 놓을 수 있어요.', '놓은 뒤에는 남은 주사위를 또 굴리거나, 「그만」 하고 점수를 받아요. 굴렸는데 놓을 게 하나도 없으면 꽝! 0점이에요.', '보석을 놓으면 바로 끝나요. 주사위를 하나도 안 남기고 다 놓으면 점수를 더 많이 받아요.', '점수: 1층 1점, 2층 1점, 석상 2점, 보석 3점. 다 놓았을 때는 2층 2점, 석상 5점, 보석 5점. 3층은 점수 대신 🔄 표 1장.', '🔄 표를 내면 주사위 하나를 더 받아서 다시 굴려요. 「돌 빼기」는 3층에 놓아 둔 주사위 하나를 빼서 다시 굴리는 거예요(한 차례에 2번).', '예측하는 사람: 굴리는 사람이 굴리기 전에 칩을 걸어요. 한 차례에 2개까지예요. 맞으면 점수를 받고, 틀려도 잃지 않아요. 먼저 건 사람이 더 많이 받아요.', '예측 여덟 가지: 돌 빼고 꽝(돌 빼기를 한 뒤 꽝) · 별만으로 보석(⭐ 만 놓고 보석) · 1·2층만 가득(1·2층에만 놓고 다 놓음) · 완전한 피라미드(1·2층 3개, 3층 1개, 석상 2개, 보석) · 꽝 또는 그만 · 보석 완성 · 다 놓음 · 완벽(다 놓고 보석까지). 「보석 완성」과 「다 놓음」은 완벽일 때도 맞아요.', '끝: 가운데 점수 더미가 다 떨어지면 끝나요(선생님이 바퀴 수를 정했으면 그만큼 돌고 끝). 점수가 가장 많은 사람이 이겨요. 같으면 🔄 표가 많은 사람이 이겨요.'];
const OUTN = { bust: ['💥', '꽝', ''], stop: ['✋', '그만', ''], gem: ['💎', '보석 완성', ''], run: ['🎲', '다 놓음', ''], dbl: ['🌟', '완벽', ''] };
const BETN = { pick: ['🧱', '돌 빼고 꽝', '돌 빼기를 한 뒤에 꽝'], mad: ['⭐', '별만으로 보석', '⭐ 만 놓아서 보석 완성'], grin: ['🦷', '1·2층만 가득', '1·2층에만 놓고 다 놓음'], full: ['🏛️', '완전한 피라미드', '1·2층 3 · 3층 1 · 석상 2 · 보석'], fowl: ['💥', '꽝 또는 그만', '꽝이거나 주사위를 남기고 멈춤'], gem: ['💎', '보석 완성', '보석을 놓음 · 완벽도 맞음'], run: ['🎲', '다 놓음', '주사위를 다 놓음 · 완벽도 맞음'], dbl: ['🌟', '완벽', '다 놓고 보석까지'] };
const TIER = [[5, '💎 보석', '3점 · 다 놓으면 5'], [4, '🗿 석상', '2점 · 다 놓으면 5'], [3, '🧱 돌계단 3층', '🔄 표 1장'], [2, '🧱 돌계단 2층', '1점 · 다 놓으면 2'], [1, '🧱 돌계단 1층', '1점']];
const iga = n => { const c = String(n).charCodeAt(String(n).length - 1); return n + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '이' : '가'); };   // 받침에 맞는 이/가
const die = (d, cls) => h('i', { class: 'mk-d' + (d === 6 ? ' w' : '') + (cls ? ' ' + cls : '') }, d === 6 ? '⭐' : d);
export function mountMask({ onMove }) {
  const head = h('div', { class: 'bg-head' }), ttl = h('h4', {}), stage = h('div', { class: 'mk-3d' }), tiersEl = h('div', { class: 'mk-tiers' }), board = h('div', { class: 'mk-board' }, ttl, stage, tiersEl), act = h('div', { class: 'mk-act' }), bets = h('div', { class: 'mk-bets' }), score = h('div', { class: 'sx-score' }), el = h('div', { class: 'mk' }, head, h('div', { class: 'mk-main' }, board, act, bets), score);
  let g3 = null, last3 = null;   // 3D 가 켜지면(WebGL) 피라미드는 3D 로 보여 주고, 층은 아래 단추로 누른다. 못 켜면 CSS 피라미드 그대로
  mount3d(stage, el).then(g => { g3 = g; board.classList.add('three'); if (last3) g.update(last3); }).catch(e => { console.warn('[3d]', e); stage.remove(); });
  let sig = '', timeEl = null, shown = -1, sel = [], selCnt = -1;
  function update(p, ctx) {
    const s = p.s || {}, order = orderOf(p), me = order.indexOf(ctx.key), name = i => (p.units[order[i]] || {}).n || (i + 1) + '번', T = s.turn || 0, mine = ctx.host || me === T, betting = s.ph === 'bet', open = M.betOpen(s);
    const lim = betting ? s.bs : s.ph === 'out' ? 7 : p.sec || 30, left = s.ph !== 'end' ? Math.max(0, Math.ceil(((s.ta || 0) + lim * 1000 - ctx.now) / 1000)) : null;
    if (selCnt !== s.cnt) { sel = []; selCnt = s.cnt; }
    const now = JSON.stringify([s, ctx.key, sel, betting && left === 0, Object.keys(p.units || {})]);
    if (now === sig) { if (timeEl && left != null) { timeEl.textContent = left + '초'; timeEl.parentNode.classList.toggle('hot', left <= 5 && s.ph !== 'out'); } return; }
    sig = now; const fresh = s.cnt !== shown; shown = s.cnt;
    const roll = A(s.roll), placed = A(s.put), bl = A(s.bets), pts = i => (s.pts && s.pts[i]) || 0, rr = i => (s.rr && s.rr[i]) || 0;
    const btn = (t, fn, cls, dis) => h('button', { class: 'btn ' + (cls || ''), type: 'button', disabled: !!dis, onclick: fn }, t);
    timeEl = h('b', {}, left != null ? left + '초' : '–');
    put(head, h('div', { class: 'bg-topic' }, s.laps ? [h('small', {}, '바퀴'), h('b', {}, (s.lap || 1) + ' / ' + s.laps)] : [h('small', {}, '남은 점수 더미'), h('b', {}, '⚙ ' + (s.sup || 0))]), h('div', {}, h('small', {}, '굴리는 사람'), h('b', {}, s.ph === 'end' ? '–' : name(T))), h('div', { class: 'bg-time' }, h('small', {}, betting ? '예측 시간' : '남은 시간'), timeEl),
      h('button', { class: 'btn small', type: 'button', onclick: () => howTo('🎭 에메랄드 스컬 하는 방법', MASK_GUIDE, MASK_TIPS) }, '📖 방법'));
    // 피라미드(다섯 층)
    ttl.textContent = '🔺 ' + (s.ph === 'end' ? '보석 피라미드' : name(T) + '의 피라미드');
    last3 = { put: placed, out: s.ph === 'out' ? s.out : null, go: s.ph === 'place' && mine ? [1, 2, 3, 4, 5].filter(v => M.canPut(s, v, sel)) : [] }; if (g3) g3.update(last3);
    put(tiersEl, TIER.map(([v, n, d]) => { const here = placed.filter(x => x.v === v), ok = s.ph === 'place' && mine && M.canPut(s, v, sel), low = s.ph !== 'dice' && s.ph !== 'bet' && v < (s.hi || 0);
      const kids = [h('span', { class: 'mk-tn' }, h('b', {}, v), n, h('small', {}, d)), h('span', { class: 'mk-td' }, here.map(x => die(x.w ? 6 : v, 'on')), v === 4 || v === 5 ? Array.from({ length: Math.max(0, M.CAP[v] - here.length) }, () => h('i', { class: 'mk-d slot' })) : null)];
      return ok ? h('button', { class: 'mk-tier go', type: 'button', onclick: () => onMove({ k: 'put', v, idx: sel.slice() }) }, kids, h('em', {}, '여기에 놓기')) : h('div', { class: 'mk-tier' + (low ? ' low' : '') }, kids); }));
    // 가운데: 지금 할 일
    const kids = [];
    if (s.ph === 'dice') { kids.push(h('h3', {}, name(T) + ' — 주사위를 몇 개 굴릴까요?')); if (mine) kids.push(h('div', { class: 'sv-btns' }, [3, 4, 5, 6, 7].map(n => btn(['🎲 ' + n + '개', h('small', {}, M.COST[n] ? ' (' + M.COST[n] + '점 내기)' : ' (공짜)')], () => onMove({ k: 'dice', n }), n === 3 ? 'gold' : '', pts(T) < M.COST[n]))), h('small', {}, '많이 굴리면 많이 놓을 수 있지만, 점수를 먼저 내야 해요.')); else kids.push(h('p', {}, '고르는 중…')); }
    else if (betting) { const ready = M.allBet(s) || left === 0; kids.push(h('h3', {}, '🔮 예측 시간! 주사위 ' + s.nd + '개'), h('p', {}, iga(name(T)) + ' 어떻게 끝날까요? 칩을 걸어요.')); if (mine) kids.push(btn('🎲 굴리기', () => onMove({ k: 'roll', force: ctx.host }), 'gold big', !ready && !ctx.host), !ready ? h('small', {}, '친구들이 예측할 시간을 줘요') : null); }
    else if (s.ph === 'place') { const any = M.canPlace(s);
      kids.push(h('h3', {}, mine ? (any ? '① 같은 눈 주사위를 누르고 ② 놓을 층을 눌러요' : '놓을 수 있는 주사위가 없어요!') : iga(name(T)) + ' 고르는 중…'),
        h('div', { class: 'mk-roll' + (fresh ? ' new' : '') }, roll.map((d, i) => { const e = die(d, sel.includes(i) ? 'sel' : ''); if (!mine) return e; const b = h('button', { class: 'mk-db', type: 'button', onclick: () => { sel = sel.includes(i) ? sel.filter(x => x !== i) : [...sel.filter(x => roll[x] === 6 || d === 6 || roll[x] === d), i]; update(p, ctx); } }, e); return b; })));
      if (mine) kids.push(h('div', { class: 'sv-btns' }, M.canAgain(s) ? btn('🔄 표 쓰고 다시 굴리기 (' + rr(T) + '장)', () => onMove({ k: 'again' })) : null, M.canNose(s) ? btn('🧱 돌 빼기 — 3층에서 하나 빼고 다시', () => onMove({ k: 'nose' })) : null, !any ? btn('💥 꽝 받아들이기', () => onMove({ k: 'bust' }), 'red') : null), any && (s.hi || 0) > 1 ? h('small', {}, (s.hi) + '층보다 아래에는 이제 못 놓아요') : null); }
    else if (s.ph === 'roll') { const r = M.gain(s, 'stop'), g = r.g + '점' + (r.cube ? ' · 🔄 ' + r.cube + '장' : '');
      kids.push(h('h3', {}, s.must ? (mine ? '다시 굴려요!' : iga(name(T)) + ' 다시 굴려요') : mine ? '또 굴릴까요, 그만할까요?' : iga(name(T)) + ' 고민하는 중…'), h('p', {}, '굴릴 주사위 ' + s.free + '개' + (!mine && me >= 0 && M.betsOf(s, me) < 2 ? ' · 지금 예측을 걸 수 있어요' : '')));
      if (mine) kids.push(h('div', { class: 'sv-btns' }, btn('🎲 남은 ' + s.free + '개 굴리기', () => onMove({ k: 'roll' }), 'gold big'), s.must ? null : btn('✋ 그만 · ' + g + ' 받기', () => onMove({ k: 'stop' }), 'big'))); }
    else if (s.ph === 'out') { const o = OUTN[s.out] || ['', '', ''], pay = A(s.pay), J = { mad: '⭐ 별만으로 보석 완성! 대박', grin: '🦷 1·2층만 가득! 대박', full: '🏛️ 완전한 피라미드! 대박' };
      kids.push(h('h3', { class: 'mk-out ' + s.out }, o[0] + ' ' + o[1] + '!'), h('p', {}, name(T) + ' +' + (s.gain || 0) + '점' + (s.cube ? ' · 🔄 표 +' + s.cube : '') + (s.jack ? ' · ' + J[s.jack] : '')), s.dry ? h('p', {}, '⚙ 점수 더미가 다 떨어졌어요. 게임 끝!') : null, h('p', {}, pay.length ? '예측 성공: ' + Object.entries(pay.reduce((a, x) => { a[x.by] = (a[x.by] || 0) + x.v; return a; }, {})).map(([i, v]) => name(+i) + ' +' + v).join(' · ') : '예측을 맞힌 친구가 없어요'), btn('▶ 다음 사람', () => onMove({ k: 'next' }), 'gold')); }
    else if (s.ph === 'end') { const rk = M.ranking(s); kids.push(h('h3', {}, '🎉 ' + name(s.win) + ' 승리! (' + pts(s.win) + '점)'), h('div', { class: 'sv-rank' }, rk.map((r, k) => h('span', { class: k === 0 ? 'top' : '' }, (k + 1) + '. ' + name(r.i) + ' ', h('b', {}, r.v + '점'))))); }
    put(act, kids); act.className = 'mk-act' + (mine && s.ph !== 'out' && s.ph !== 'end' ? ' mine' : '') + (s.ph === 'out' ? ' out' : '');
    // 예측판
    const myBets = me >= 0 ? M.betsOf(s, me) : 2, player = !ctx.host && me >= 0 && me !== T;
    const done = me >= 0 && M.betDone(s, me), waitN = open ? Array.from({ length: s.n || 0 }, (_, i) => i).filter(i => i !== T && !M.betDone(s, i)).length : 0;
    put(bets, s.ph === 'dice' || s.ph === 'end' ? null : [h('h4', {}, '🔮 예측판', open && player ? h('small', {}, done ? ' 예측 끝 ✔' : ' 내 칩 ' + (2 - myBets) + '개 남음') : open && waitN ? h('small', {}, ' 예측 중 ' + waitN + '명') : null),
      open && player && !done ? h('button', { class: 'btn small mk-ready', type: 'button', onclick: () => onMove({ k: 'ready' }) }, myBets ? '✔ 예측 끝' : '✔ 이번엔 예측 안 해요') : null, M.BET_ORDER.map(o => { const list = bl.filter(b => b.o === o), n = BETN[o], ok = s.ph === 'out' && M.hit(o, s.out, s), can = player && M.canBet(s, me, o), full = M.slotsLeft(s, o) <= 0;
      const kids2 = [h('span', { class: 'mk-bn' }, n[0] + ' ', h('b', {}, n[1]), h('small', {}, n[2])), s.ph === 'out' ? h('span', { class: 'mk-bp' }, ok ? '⭕ 맞음' : '') : h('span', { class: 'mk-bp' }, full ? '자리 없음' : '+' + M.betPay(o, list.length)), h('span', { class: 'mk-chips' }, list.map((b, k) => h('i', { class: b.by === me ? 'me' : '', title: name(b.by) }, name(b.by).slice(0, 3), h('small', {}, '+' + M.betPay(o, k)))))];
      return can ? h('button', { class: 'mk-bet go', type: 'button', onclick: () => onMove({ k: 'bet', o }) }, kids2) : h('div', { class: 'mk-bet' + (ok ? ' hit' : s.ph === 'out' ? ' miss' : '') }, kids2); })]);
    const rk = M.ranking(s);
    put(score, rk.map(r => h('span', { class: 'sx-u' + (r.i === me ? ' me' : '') + (s.ph !== 'end' && r.i === T ? ' on' : '') + (s.ph === 'end' && r.i === s.win ? ' top' : ''), style: p.mode === 'team' ? { '--tc': TEAMC[r.i % TEAMC.length] } : {} }, h('b', {}, name(r.i)), ' ' + r.v + '점', rr(r.i) ? h('i', {}, '🔄' + rr(r.i)) : null)));
    if (!ctx.host && me < 0) score.append(h('p', { class: 'yt-log' }, '이번 게임은 구경만 할 수 있어요'));
  }
  return { el, update };
}
