// 🎉 다 같이 하는 게임 화면(윷놀이 · 주제 빙고) — TV(진행 화면)와 학생 아이패드가 같은 화면을 쓴다. 계산은 yut.js · bingo.js
// update(p, ctx): p = cafe/{code}/party 그대로 · ctx = { key(내 참가 열쇠 — 팀이면 't0', 개인이면 uid, 구경이면 ''), host(진행 화면이면 true), now }
import { h, clear, modal } from '../util.js';
import * as Y from './yut.js';
import * as B from './bingo.js';

const A = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : []);
export const TEAMC = ['#ff6a4d', '#3d8bff', '#36c98a', '#ffb020'];
export const orderOf = p => Object.keys((p && p.units) || {}).sort((a, b) => (p.units[a].i || 0) - (p.units[b].i || 0));
const put = (el, ...kids) => { clear(el).append(...kids.flat().filter(k => k != null && k !== false)); return el; };   // null 은 빼고 붙인다
const S = (tag, attrs, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) e.setAttribute(k, v); for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); return e; };

/* ───────── 🎋 윷놀이 ───────── */
// 윷판 칸 좌표(600×600): 0 = 오른쪽 아래(출발·도착), 반시계 방향
const XY = (() => { const a = 540, b = 60, st = 96, p = {};
  for (let i = 0; i <= 5; i++) p[i] = [a, a - st * i]; for (let i = 1; i <= 5; i++) p[5 + i] = [a - st * i, b];
  for (let i = 1; i <= 5; i++) p[10 + i] = [b, b + st * i]; for (let i = 1; i <= 4; i++) p[15 + i] = [b + st * i, a];
  p[20] = [460, 140]; p[21] = [380, 220]; p[22] = [300, 300]; p[23] = [220, 380]; p[24] = [140, 460]; p[25] = [140, 140]; p[26] = [220, 220]; p[27] = [380, 380]; p[28] = [460, 460];
  return p; })();
const BIG = new Set([0, 5, 10, 15, 22]);
export const YUT_GUIDE = ['팀끼리 돌아가며 윷을 던져요. 도는 1칸, 개는 2칸, 걸은 3칸, 윷은 4칸, 모는 5칸을 가요.', '윷이나 모가 나오면 한 번 더 던져요. 상대 말이 있는 칸에 딱 도착하면 그 말을 잡고, 또 한 번 더 던져요.', '잡힌 말은 처음(집)으로 돌아가요.', '우리 팀 말이 있는 칸에 도착하면 업혀서 같이 다녀요. 빨리 가지만, 잡히면 같이 잡혀요.', '모퉁이 칸(큰 동그라미)이나 가운데 칸에 딱 멈추면, 다음에는 지름길로 갈 수 있어요.', '빽도가 나오면 말 하나가 뒤로 한 칸 가요.', '출발한 칸으로 돌아와서 한 걸음 더 나가면 그 말은 들어온 거예요. 말 네 개를 먼저 다 들여보낸 팀이 이겨요!'];

export function mountYut({ onMove }) {
  const boardEl = h('div', { class: 'yt-board' }), side = h('div', { class: 'yt-side' }), el = h('div', { class: 'yt' }, boardEl, side);
  let pi = 0, lastCnt = -1;
  function update(p, ctx) {
    const s = p.s, order = orderOf(p), n = s.n, me = order.indexOf(ctx.key), can = s.win == null && (ctx.host || me === s.turn), team = s.turn;
    if (s.cnt !== lastCnt) { pi = 0; lastCnt = s.cnt; }
    const pend = A(s.pend), L = can && s.ph === 'move' ? Y.legal(s, team) : []; if (pi >= pend.length) pi = 0;
    const opts = L.filter(m => m.pi === pi), col = t => TEAMC[t % TEAMC.length], name = t => (p.units[order[t]] || {}).n || (t + 1) + '팀';
    // 판
    const svg = S('svg', { viewBox: '0 0 600 600', class: 'yt-svg', role: 'img', 'aria-label': '윷판' });
    const line = (a, b) => S('line', { x1: XY[a][0], y1: XY[a][1], x2: XY[b][0], y2: XY[b][1], class: 'yt-ln' });
    svg.append(S('rect', { x: 14, y: 14, width: 572, height: 572, rx: 34, class: 'yt-mat' }), line(0, 5), line(5, 10), line(10, 15), line(15, 0), line(5, 15), line(10, 0));
    for (let i = 0; i <= 28; i++) svg.append(S('circle', { cx: XY[i][0], cy: XY[i][1], r: BIG.has(i) ? 30 : 19, class: 'yt-nd' + (BIG.has(i) ? ' big' : '') }));
    svg.append(S('text', { x: XY[0][0] - 8, y: XY[0][1] + 44, class: 'yt-lb' }, '출발·도착'));
    const lm = s.lm;
    if (lm && lm.to !== Y.DONE && lm.to >= 0) svg.append(S('circle', { cx: XY[lm.to][0], cy: XY[lm.to][1], r: BIG.has(lm.to) ? 38 : 28, class: 'yt-last' }));
    for (const m of opts) if (m.to !== Y.DONE) svg.append(S('circle', { cx: XY[m.to][0], cy: XY[m.to][1], r: BIG.has(m.to) ? 36 : 26, class: 'yt-to', style: 'stroke:' + col(team) }));
    // 말: 칸마다 (팀, 개수)
    for (let t = 0; t < n; t++) { const by = {}; A(A(s.pos)[t]).forEach((x, i) => { if (x >= 0 && x !== Y.DONE) (by[x] = by[x] || []).push(i); });
      for (const [node, list] of Object.entries(by)) { const [x, y] = XY[node], m = opts.find(o => t === team && list.includes(o.i)), g = S('g', { class: 'yt-pc' + (m ? ' can' : ''), transform: `translate(${x} ${y})` });
        g.append(S('circle', { r: 21, cy: 4, class: 'yt-sh' }), S('circle', { r: 21, fill: col(t), class: 'yt-pb' }), S('circle', { r: 12, cy: -4, class: 'yt-hl' }), list.length > 1 ? S('text', { y: 7, class: 'yt-n' }, '×' + list.length) : S('text', { y: 7, class: 'yt-n' }, String(t + 1)));
        if (m) g.addEventListener('click', () => onMove({ k: 'move', pi: m.pi, i: m.i }));
        svg.append(g); } }
    clear(boardEl).append(svg);
    // 옆: 방금 나온 윷 · 지금 할 일 · 팀 현황
    const last = s.last, sticks = last ? h('div', { class: 'yt-sticks' }, A(last.st).map((f, i) => h('i', { class: (f ? 'flat' : 'round') + (i === 0 ? ' mark' : '') }, f ? (i === 0 ? '✕·' : '✕✕✕') : '')), h('b', { style: { color: col(last.by) } }, Y.NAME[last.r] + '!')) : h('div', { class: 'yt-sticks' }, h('span', {}, '아직 안 던졌어요'));
    const act = h('div', { class: 'yt-act' });
    const add = (...k) => act.append(...k.flat().filter(x => x != null && x !== false));
    if (s.win != null) add(h('h3', {}, '🎉 ' + name(s.win) + ' 승리!'));
    else { add(h('h3', { style: { '--tc': col(team) } }, h('i', { class: 'yt-dot' }), name(team) + ' 차례'));
      if (s.ph === 'throw') add(can ? h('button', { class: 'btn gold big', type: 'button', onclick: () => onMove({ k: 'throw' }) }, '🎋 윷 던지기') : h('p', {}, '윷을 던지는 중…'), s.bonus ? h('small', {}, '잡아서 한 번 더! (남은 더 던지기 ' + s.bonus + ')') : null, pend.length ? h('small', {}, '모아 둔 것: ' + pend.map(r => Y.NAME[r]).join(' · ') + ' — 한 번 더 던져요') : null);
      else { add(h('div', { class: 'yt-pend' }, pend.map((r, i) => h('button', { class: 'chip' + (i === pi ? ' on' : ''), type: 'button', disabled: !can, onclick: () => { pi = i; update(p, ctx); } }, Y.NAME[r] + (r > 0 ? ' ' + r + '칸' : ' 뒤로 1칸')))),
        can ? h('p', {}, pend.length > 1 ? '쓸 것을 고르고, 움직일 말을 눌러요' : '움직일 말을 눌러요 (점선 동그라미 = 가는 곳)') : h('p', {}, '어느 말을 움직일지 고르는 중…'));
        const fresh = opts.find(o => A(s.pos[team])[o.i] === Y.HOME), fin = opts.filter(o => o.to === Y.DONE);
        if (can && fresh) add(h('button', { class: 'btn', type: 'button', onclick: () => onMove({ k: 'move', pi: fresh.pi, i: fresh.i }) }, '🏠 새 말 내보내기 (' + Y.homeCount(s, team) + '개 남음)'));
        if (can && fin.length) add(h('small', {}, '🏁 판 위의 말을 누르면 들어올 수 있는 말이 있어요!')); } }
    const lmTxt = lm ? name(lm.team) + ': ' + Y.NAME[lm.r] + (lm.n > 1 ? ' (말 ' + lm.n + '개 같이)' : '') + (lm.to === Y.DONE ? ' → 🏁 들어왔어요!' : '') + (lm.cap ? ' → 💥 상대 말 ' + lm.cap + '개를 잡았어요!' : '') : '';
    const teams = h('div', { class: 'yt-teams' }, order.map((k, t) => h('div', { class: 'yt-team' + (t === s.turn && s.win == null ? ' on' : '') + (t === me ? ' me' : ''), style: { '--tc': col(t) } }, h('b', {}, h('i', { class: 'yt-dot' }), name(t), t === me ? h('em', {}, '우리 팀') : null),
      h('span', {}, '집 ' + '●'.repeat(Y.homeCount(s, t)) + '○'.repeat(0)), h('span', {}, '🏁 ' + Y.doneCount(s, t) + ' / ' + s.k))));
    put(side, sticks, act, lmTxt ? h('p', { class: 'yt-log' }, lmTxt) : null, teams, !ctx.host && me < 0 ? h('p', { class: 'yt-log' }, '팀이 정해지지 않아 구경만 할 수 있어요') : null,
      h('button', { class: 'btn small', type: 'button', onclick: () => modal('🎋 윷놀이 하는 방법', h('ol', { class: 'hp-steps' }, YUT_GUIDE.map(t => h('li', {}, h('p', {}, t))))) }, '📖 방법'));
  }
  return { el, update };
}

/* ───────── 🔤 주제 빙고 ───────── */
export const BINGO_GUIDE = ['선생님이 주제를 알려 줘요. 예: 과일', '시간 안에 내 빙고판 칸마다 주제에 맞는 낱말을 하나씩 적어요. 같은 낱말을 두 번 적으면 손해예요.', '시간이 끝나면 한 명씩 돌아가며 자기 판의 낱말 하나를 불러요.', '누가 부른 낱말이 내 판에도 있으면 그 칸에 색이 칠해져요.', '가로, 세로, 대각선으로 한 줄이 다 칠해지면 1줄 빙고!', '정해진 줄 수를 먼저 만든 사람(팀)이 이겨요. 친구들이 많이 적었을 것 같은 낱말을 적는 게 요령이에요.'];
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
      h('button', { class: 'btn small', type: 'button', onclick: () => modal('🔤 주제 빙고 하는 방법', h('ol', { class: 'hp-steps' }, BINGO_GUIDE.map(t => h('li', {}, h('p', {}, t))))) }, '📖 방법'));
    const key = s.ph + ':' + mine + ':' + (ctx.host ? 'h' : 's') + ':' + n;
    // 내 빙고판(학생) — 채우는 동안은 입력 칸을 다시 만들지 않는다(글자를 치는 중에 지워지지 않게)
    if (!ctx.host && mine && s.ph === 'fill') {
      if (key !== shownKey) { shownKey = key; inputs = Array.from({ length: n * n }, (_, i) => { const inp = h('input', { class: 'bg-in', maxlength: '12', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': (i + 1) + '번 칸' }); inp.addEventListener('change', () => onWord(i, inp.value.trim())); inp.addEventListener('blur', () => onWord(i, inp.value.trim())); return inp; });
        clear(main).append(h('p', { class: 'bg-tip' }), h('div', { class: 'bg-grid', style: { '--n': n } }, inputs)); }
      const cells = B.cellsOf(my, n), dup = B.dupes(my, n);
      inputs.forEach((inp, i) => { if (document.activeElement !== inp && inp.value !== cells[i]) inp.value = cells[i]; inp.classList.toggle('dup', dup.has(i)); });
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
    const grid = h('div', { class: 'bg-grid show', style: { '--n': n } }, cells.map((w, i) => h('button', { class: 'bg-c' + (mk[i] ? ' hit' : '') + (!w ? ' empty' : '') + (pick && w === pick ? ' pick' : ''), type: 'button', disabled: !myTurn || mk[i] || !w || s.ph !== 'call', onclick: () => { pick = w; update(p, ctx); } }, w || '·')));
    const can = B.callable(my, n, set);
    put(main, h('p', { class: 'bg-tip' + (myTurn ? ' turn' : '') }, s.ph === 'end' ? '끝! 내 빙고는 ' + mylines + '줄이에요.' : myTurn ? (can.length ? '내 차례! 부를 낱말 칸을 누르고 「부르기」를 눌러요.' : '부를 낱말이 없어요. 「넘기기」를 눌러요.') : name(cur) + '이(가) 낱말을 고르는 중… (내 빙고 ' + mylines + ' / ' + p.goal + '줄)'),
      grid, myTurn && s.ph === 'call' ? h('div', { class: 'row c' }, can.length ? h('button', { class: 'btn gold big', type: 'button', disabled: !pick, onclick: () => { const w = pick; pick = ''; onCall(w); } }, pick ? '📣 「' + pick + '」 부르기' : '📣 부르기') : h('button', { class: 'btn', type: 'button', onclick: onSkip }, '⏭ 넘기기')) : null, wall, score);
  }
  return { el, update };
}
