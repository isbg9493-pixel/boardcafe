// ☕ 보드게임 카페 — 학생(아이패드) 화면
// 들어가기(카페 번호 → 이름) → 대기실 → 상대 찾기(큐) → 테이블(게임) → 결과 → 자동으로 다음 상대
import { connect } from './fb.js';
import { $, h, clear, store, sfx, confetti, toast, unlockAudio, teamColor } from './util.js';
import { GAMES, MODES, P, GRACE_MS, cfgOf, seatsOf, seekMatch, leaveQueue, openTable, play, endTable, saveResult, rank, board, teamBoard } from './core.js';
import { mountBoard } from './games/four/view.js';

const VIEWS = { four: mountBoard };
const app = $('#app');
const ME = {
  api: null, code: '', name: '', cafe: { status: 'open', cfg: null }, players: {}, res: {}, wait: {}, m: {},
  phase: 'lobby',            // lobby | wait | table
  g: 'four', waitAt: 0, seeking: false, waitOff: null, waitTick: null, last: '',
  tid: '', table: null, seat: 0, view: null, tableOff: null, tick: null, autoN: -1, claimN: -1, ended: false, nextTimer: null,
};
const path = (p = '') => P(ME.code, p);
const cfg = () => cfgOf(ME.cafe);
const fbq = () => { const f = new URLSearchParams(location.search).get('fb'); return f ? '&fb=' + encodeURIComponent(f) : ''; };
const demoQ = () => { const q = new URLSearchParams(location.search); return q.get('demo') ? '&demo=1&u=' + (q.get('u') || '') : ''; };

/* ---------- 들어가기 ---------- */
start();
async function start() {
  const q = new URLSearchParams(location.search);
  const code = (q.get('c') || '').replace(/\D/g, '').slice(0, 4);
  if (code.length !== 4) return intro();
  ME.code = code;
  clear(app).append(h('div', { class: 'center-box' }, h('div', { class: 'panel narrow' }, h('h2', {}, '☕ 카페 문을 여는 중…'))));
  try { ME.api = await connect(); }
  catch (e) { return intro(e && e.message === 'NO_CODE' ? '이 기기는 아직 연결되지 않았어요. 선생님 화면의 QR로 들어와요.' : '연결하지 못했어요. 와이파이를 확인하고 다시 해 봐요.'); }
  const host = await ME.api.get(path('hostUid')).catch(() => null);
  if (!host) return intro(code + '번 카페를 찾지 못했어요. 번호를 다시 확인해요.');
  const saved = store('bc_me_' + code);
  if (saved) join(saved); else nameForm();
}

function intro(msg) {
  const inp = h('input', { class: 'inp big', inputmode: 'numeric', maxlength: 4, placeholder: '카페 번호 4자리', autocomplete: 'off' });
  const go = e => { e.preventDefault(); const c = inp.value.replace(/\D/g, ''); if (c.length !== 4) return toast('카페 번호 4자리를 넣어요'); location.href = 'index.html?c=' + c + fbq() + demoQ(); };
  clear(app).append(h('div', { class: 'center-box' }, h('form', { class: 'panel narrow intro', onsubmit: go },
    h('div', { class: 'logo' }, '☕🎲'), h('h1', {}, '우리 반 보드게임 카페'),
    h('p', { class: 'hint' }, '선생님 화면에 보이는 카페 번호를 넣어요.'),
    msg ? h('p', { class: 'warn' }, msg) : null, inp,
    h('button', { class: 'btn pri big wide', type: 'submit' }, '들어가기'))));
}

function nameForm() {
  const inp = h('input', { class: 'inp big', maxlength: 12, placeholder: '내 이름', autocomplete: 'off' });
  const go = e => { e.preventDefault(); const n = inp.value.trim(); if (!n) return toast('이름을 써요'); unlockAudio(); join(n); };
  clear(app).append(h('div', { class: 'center-box' }, h('form', { class: 'panel narrow intro', onsubmit: go },
    h('div', { class: 'logo' }, '☕'), h('h1', {}, ME.code + '번 카페'),
    h('p', { class: 'hint' }, '친구들이 알아볼 수 있게 내 이름을 써요.'), inp,
    h('button', { class: 'btn pri big wide', type: 'submit' }, '입장하기'))));
  setTimeout(() => inp.focus(), 30);
}

async function join(name) {
  const api = ME.api; ME.name = name; store('bc_me_' + ME.code, name);
  const mine = path('players/' + api.uid);
  await api.update(mine, { n: name, on: true, at: api.now() });
  // 끊기면 '나감' 표시, 다시 붙으면 '있음' (와이파이가 잠깐 끊겼다 붙는 일이 흔하다)
  api.onConn(on => { if (!on) return; api.onDisconnectSet(mine + '/on', false); api.update(mine, { on: true }); });
  api.on(path('status'), v => { ME.cafe.status = v || 'closed'; draw(); });
  api.on(path('cfg'), v => { ME.cafe.cfg = v; draw(); });
  api.on(path('players'), v => { ME.players = v || {}; if (!ME.players[api.uid]) return kicked(); draw(); });
  api.on(path('res'), v => { ME.res = v || {}; draw(); });
  for (const g of Object.keys(GAMES)) {
    api.on(path('q/' + g + '/m/' + api.uid), tid => { ME.m[g] = tid || ''; if (tid && ME.phase !== 'table') enterTable(tid, g); });
    api.on(path('q/' + g + '/w'), v => { ME.wait[g] = v || {}; if (ME.phase === 'wait' && ME.g === g) trySeek(); draw(); });
  }
  // 새로 고침했을 때: 하던 테이블로 돌아간다
  const tb = await api.get(mine + '/tb').catch(() => null);
  const there = tb ? await api.get(path('tables/' + tb + '/at')).catch(() => null) : null;
  if (tb && !there) api.update(mine, { tb: null }).catch(() => { });   // 그 테이블은 이미 치워졌다
  if (there && ME.phase !== 'table') enterTable(tb, null);
  else draw();
}
function kicked() { store('bc_me_' + ME.code, null); location.href = 'index.html?c=' + ME.code + fbq() + demoQ(); }

/* ---------- 대기실 ---------- */
function draw() {
  if (ME.phase === 'table') return;
  const c = cfg(), open = ME.cafe.status === 'open', me = ME.players[ME.api.uid] || {};
  const top = h('header', { class: 'bar' }, h('b', { class: 'bar-t' }, '☕ 보드게임 카페'), h('span', { class: 'code-pill' }, '카페 ', h('b', {}, ME.code)), h('span', { class: 'me-pill' }, '🙂 ' + ME.name));
  if (!open) return void clear(app).append(top, h('div', { class: 'center-box' }, h('div', { class: 'panel narrow intro' }, h('div', { class: 'logo' }, '🌙'), h('h2', {}, '오늘 카페는 문을 닫았어요'), h('p', { class: 'hint' }, '선생님이 다시 열면 들어올 수 있어요.'))));
  if (ME.phase === 'wait') return void clear(app).append(top, waitBox());
  const modeMsg = c.mode === 'free' ? '하고 싶은 게임을 골라 상대를 찾아요. 한 판이 끝나면 다른 친구와 또 만나요.'
    : c.mode === 'league' ? '리그전이에요. 선생님이 라운드를 시작하면 상대가 정해져요.'
      : '팀 대 팀이에요. 선생님이 라운드를 시작하면 다른 팀 친구와 겨뤄요.';
  const banner = h('div', { class: 'panel mode m-' + c.mode }, h('b', {}, MODES[c.mode]), h('span', {}, modeMsg),
    c.mode === 'team' && me.t != null ? h('span', { class: 'tchip', style: { '--tc': teamColor(me.t, c.teamN) } }, '우리 팀: ' + (me.t + 1) + '팀') : null);
  const cards = h('div', { class: 'games' }, Object.values(GAMES).map(g => {
    const n = Object.keys(ME.wait[g.id] || {}).length;
    return h('div', { class: 'panel game' }, h('div', { class: 'g-ic' }, g.icon), h('div', { class: 'g-tx' }, h('h2', {}, g.name), h('p', { class: 'hint' }, g.sub)),
      c.mode === 'free' ? h('button', { class: 'btn gold big', onclick: () => { unlockAudio(); seek(g.id); } }, '▶ 상대 찾기' + (n ? ' (기다리는 친구 ' + n + '명)' : ''))
        : h('span', { class: 'hint' }, '⏳ 라운드 시작을 기다려요'));
  }));
  clear(app).append(top, h('main', { class: 'lobby' }, banner, cards, c.mode === 'team' ? teamPanel() : null, rankPanel(), friendsPanel()));
}

function waitBox() {
  const g = GAMES[ME.g], n = Object.keys(ME.wait[ME.g] || {}).filter(u => u !== ME.api.uid).length;
  return h('div', { class: 'center-box' }, h('div', { class: 'panel narrow intro' },
    h('div', { class: 'logo spin' }, '🎲'), h('h2', {}, g.name + ' 상대를 찾는 중…'),
    h('p', { class: 'hint' }, n ? '곧 시작해요!' : '다른 친구가 판을 마치면 바로 만나요.'),
    h('button', { class: 'btn', onclick: cancelSeek }, '그만 찾기')));
}

function rankPanel() {
  const rows = board(rank(ME.res), ME.players);
  return h('section', { class: 'panel' }, h('h3', {}, '🏆 순위표'),
    rows.some(r => r.n) ? h('table', { class: 'rank' }, h('thead', {}, h('tr', {}, ['', '이름', '승', '무', '패', '승점'].map(t => h('th', {}, t)))),
      h('tbody', {}, rows.map((r, i) => h('tr', { class: r.uid === ME.api.uid ? 'me' : '' }, h('td', {}, i + 1), h('td', { class: 'nm' }, r.name), h('td', {}, r.w), h('td', {}, r.d), h('td', {}, r.l), h('td', { class: 'pt' }, r.pt)))))
      : h('p', { class: 'hint' }, '아직 끝난 판이 없어요. 이기면 3점, 비기면 1점!'));
}
function teamPanel() {
  const c = cfg(), rows = teamBoard(ME.res, ME.players, c.teamN).sort((a, b) => b.pt - a.pt);
  return h('section', { class: 'panel' }, h('h3', {}, '🚩 팀 점수'), h('div', { class: 'teams' }, rows.map(r => h('div', { class: 'tcard', style: { '--tc': teamColor(r.t, c.teamN) } }, h('b', {}, (r.t + 1) + '팀'), h('span', { class: 'tpt' }, r.pt + '점'), h('small', {}, r.w + '승 ' + r.d + '무 ' + r.l + '패')))));
}
function friendsPanel() {
  const c = cfg(), list = Object.entries(ME.players).sort((a, b) => String(a[1].n).localeCompare(String(b[1].n), 'ko'));
  return h('section', { class: 'panel' }, h('h3', {}, '👋 카페에 있는 친구 ' + list.filter(e => e[1].on).length + '명'),
    h('div', { class: 'chips' }, list.map(([u, p]) => h('span', { class: 'fchip' + (p.on ? '' : ' off') + (u === ME.api.uid ? ' me' : ''), style: c.mode === 'team' && p.t != null ? { '--tc': teamColor(p.t, c.teamN) } : null },
      (p.tb ? '🎮 ' : '') + p.n))));
}

/* ---------- 상대 찾기 (자유 큐) ---------- */
function seek(g) {
  if (ME.phase !== 'lobby' || cfg().mode !== 'free' || ME.cafe.status !== 'open') return;
  ME.phase = 'wait'; ME.g = g; ME.waitAt = Date.now();
  ME.api.onDisconnectSet(path('q/' + g + '/w/' + ME.api.uid), null);
  clearInterval(ME.waitTick); ME.waitTick = setInterval(trySeek, 2000);   // 방금 한 상대만 남았으면 6초 뒤에는 다시 만난다
  draw(); trySeek();
}
async function trySeek() {
  if (ME.phase !== 'wait' || ME.seeking) return;
  if (cfg().mode !== 'free' || ME.cafe.status !== 'open') return cancelSeek();
  ME.seeking = true;
  try {
    const g = ME.g, made = await seekMatch(ME.api, ME.code, g, ME.last, Date.now() - ME.waitAt > 6000);
    if (made) await openTable(ME.api, ME.code, g, [made.opp, ME.api.uid], [(ME.players[made.opp] || {}).n, ME.name], { tid: made.tid, md: 'free' });
  } catch (e) { console.warn('[seek]', e); }
  ME.seeking = false;
}
function stopSeek() {
  clearInterval(ME.waitTick); ME.waitTick = null;
  const p = path('q/' + ME.g + '/w/' + ME.api.uid);
  ME.api.onDisconnectCancel(p); return leaveQueue(ME.api, ME.code, ME.g).catch(() => { });
}
function cancelSeek() { if (ME.phase !== 'wait') return; stopSeek(); ME.phase = 'lobby'; draw(); }

/* ---------- 테이블 ---------- */
function enterTable(tid, g) {
  const api = ME.api;
  if (ME.phase === 'wait') stopSeek();
  clearTimeout(ME.nextTimer);
  ME.phase = 'table'; ME.tid = tid; ME.table = null; ME.view = null; ME.ended = false; ME.autoN = -1; ME.claimN = -1;
  if (g) api.remove(path('q/' + g + '/m/' + api.uid)).catch(() => { });
  api.update(path('players/' + api.uid), { tb: tid }).catch(() => { });
  clear(app).append(h('div', { class: 'center-box' }, h('div', { class: 'panel narrow intro' }, h('div', { class: 'logo spin' }, '🎲'), h('h2', {}, '테이블로 가는 중…'))));
  // 상대 기기가 테이블을 만들다 꺼졌으면 8초 뒤 대기실로
  const lost = setTimeout(() => { if (ME.tid === tid && !ME.table) leaveTable(true); }, 8000);
  ME.tableOff = api.on(path('tables/' + tid), t => {
    if (ME.tid !== tid) return;
    if (!t || !t.s || !t.u || t.u[api.uid] == null) { if (ME.table) { clearTimeout(lost); leaveTable(false); } return; }   // 아직 안 만들어졌으면 기다리고, 있다가 사라졌으면(선생님이 치움) 나간다
    clearTimeout(lost);
    const first = !ME.table; ME.table = t; ME.seat = t.u[api.uid];
    if (first) buildTable();
    paintTable();
    if (t.s.win != null && !ME.ended) finish();
  });
  clearInterval(ME.tick); ME.tick = setInterval(tickTable, 250);
}

function buildTable() {
  const t = ME.table, mount = VIEWS[t.g];
  ME.view = mount({ onMove: col => { sfx.tick(); play(ME.api, ME.code, ME.tid, t.g, ME.seat, col).catch(() => toast('다시 눌러 봐요')); } });
  ME.els = {
    p: [0, 1].map(i => h('div', { class: 'pl p' + (i + 1) }, h('i', { class: 'stone s' + (i + 1) }), h('b', {}, t.nm[i]), i === ME.seat ? h('small', {}, '나') : null)),
    msg: h('div', { class: 'f-msg', 'aria-live': 'polite' }), bar: h('i'),
  };
  clear(app).append(h('main', { class: 'table' },
    h('div', { class: 'f-top' }, ME.els.p[0], h('span', { class: 'vs' }, 'VS'), ME.els.p[1]),
    ME.els.msg, h('div', { class: 'f-time' }, ME.els.bar), ME.view.el));
}

function paintTable() {
  const t = ME.table, s = t.s, mine = s.turn === ME.seat, over = s.win != null, ready = ME.api.now() < s.ta && s.n === 0;
  ME.view.update(s, mine && !over && !ready);
  ME.els.p.forEach((el, i) => el.classList.toggle('on', over ? s.win === i : s.turn === i));
  if (!over) { ME.els.msg.textContent = ready ? '준비… 곧 시작해요!' : mine ? '내 차례! 돌을 넣을 줄을 눌러요 👇' : t.nm[s.turn] + ' 차례예요'; ME.els.msg.className = 'f-msg' + (mine && !ready ? ' mine' : ''); }
}

function tickTable() {
  const t = ME.table; if (!t || ME.phase !== 'table' || t.s.win != null) return;
  const s = t.s, sec = cfg().sec, now = ME.api.now(), left = s.ta + sec * 1000 - now, mine = s.turn === ME.seat;
  if (now < s.ta) { ME.els.bar.style.width = '100%'; return; }
  if (s.n === 0 && ME.els.msg.textContent.startsWith('준비')) paintTable();
  ME.els.bar.style.width = Math.max(0, Math.min(100, left / (sec * 10))) + '%';
  ME.els.bar.classList.toggle('low', left < 5000);
  // 내 시간이 다 되면 둘 수 있는 줄 중 하나에 저절로 떨어진다
  if (mine && left <= 0 && ME.autoN !== s.n) {
    ME.autoN = s.n; const cols = GAMES[t.g].rules.validCols(s.b);
    play(ME.api, ME.code, ME.tid, t.g, ME.seat, cols[Math.floor(Math.random() * cols.length)]).catch(() => { ME.autoN = -1; });
    toast('시간이 다 돼서 돌이 저절로 떨어졌어요');
  }
  // 상대가 시간이 지나도 한참 안 두면(끊김·화면 꺼짐) 내가 이긴다
  if (!mine && left < -GRACE_MS && ME.claimN !== s.n) { ME.claimN = s.n; endTable(ME.api, ME.code, ME.tid, ME.seat, s.n, 'time').catch(() => { ME.claimN = -1; }); }
}

function finish() {
  const t = ME.table, s = t.s, api = ME.api;
  ME.ended = true; clearInterval(ME.tick);
  saveResult(api, ME.code, ME.tid, t);
  api.update(path('players/' + api.uid), { tb: null }).catch(() => { });
  ME.last = seatsOf(t).find(u => u !== api.uid) || '';
  if (s.why === 'host') { toast('선생님이 이 판을 끝냈어요'); return leaveTable(false); }
  const win = s.win === ME.seat, drawn = s.win === -1;
  ME.els.bar.style.width = '0%';
  ME.els.msg.className = 'f-msg';
  ME.els.msg.textContent = drawn ? '판이 꽉 찼어요. 비겼어요!' : (t.nm[s.win] + ' 승리!' + (s.why === 'time' ? ' (시간 초과)' : ''));
  if (win) { sfx.fanfare(); confetti(); } else if (drawn) sfx.ok(); else sfx.no();
  const free = cfg().mode === 'free' && ME.cafe.status === 'open';
  let left = 6;
  const cnt = h('p', { class: 'hint' }), tidNow = ME.tid;
  const say = () => { cnt.textContent = free ? left + '초 뒤에 다음 상대를 찾아요' : left + '초 뒤에 대기실로 가요'; };
  const box = h('div', { class: 'f-end panel ' + (win ? 'win' : drawn ? 'draw' : 'lose') },
    h('h2', {}, win ? '🎉 이겼어요! +3점' : drawn ? '🤝 비겼어요! +1점' : '😢 졌어요. 다음 판엔 이겨요!'), cnt,
    h('div', { class: 'row c' }, h('button', { class: 'btn', onclick: () => leaveTable(false) }, '대기실로'), free ? h('button', { class: 'btn gold', onclick: () => leaveTable(true) }, '▶ 바로 다음 상대') : null));
  $('.table', app).append(box); say();
  const step = () => { if (ME.tid !== tidNow || ME.phase !== 'table') return; left--; if (left <= 0) return leaveTable(free); say(); ME.nextTimer = setTimeout(step, 1000); };
  ME.nextTimer = setTimeout(step, 1000);
}

function leaveTable(again) {
  clearTimeout(ME.nextTimer); clearInterval(ME.tick);
  if (ME.tableOff) { ME.tableOff(); ME.tableOff = null; }
  if (!ME.ended) ME.api.update(path('players/' + ME.api.uid), { tb: null }).catch(() => { });
  const g = (ME.table && ME.table.g) || ME.g;
  ME.phase = 'lobby'; ME.tid = ''; ME.table = null; ME.view = null;
  const next = Object.keys(ME.m).find(k => ME.m[k]);   // 결과를 보는 사이 선생님이 다음 판을 잡아 줬으면 그리로
  if (next) return enterTable(ME.m[next], next);
  if (again && cfg().mode === 'free' && ME.cafe.status === 'open') seek(g); else draw();
}
