// ☕ 보드게임 카페 — 학생(아이패드) 화면
// 들어가기(카페 번호 → 이름) → 대기실(게임 선반) → 방 만들기/친구 방 들어가기 → 준비 완료 → 테이블(게임) → 결과 → 대기실
// 테이블 화면 = 나무 테두리(이름표·시간·판 정보) + 가운데 초록 천(게임 판). 게임마다 다른 건 가운데뿐이다
import { connect } from './fb.js';
import { $, h, clear, store, sfx, confetti, toast, ask, unlockAudio, teamColor } from './util.js';
import { GAMES, MODES, MD_NAME, SEATC, P, GRACE_MS, cfgOf, secFor, peopleText, newId, botCount, botMove, makeRoom, joinRoom, readyRoom, leaveRoom, startRoom, roomReady, roomFull, roomUids, openTable, play, endTable, saveResult, rank, board, teamBoard, myPts, CATS } from './core.js';
import { VIEWS, partyHow } from './games/views.js';
import { openGuide, askHelper, newCoach, coachSay } from './helper.js';
import { mountYut, mountBingo, mountSeven, mountSix, mountMask, orderOf } from './party/view.js';
import * as X from './party/six.js';
import * as M from './party/mask.js';
import * as V from './party/seven.js';
import * as Y from './party/yut.js';
import * as B from './party/bingo.js';
import { connectHub, dayStr, hmStr, myPasses, passState, passFor, nextFlip } from './pass.js';
const app = $('#app');
const ME = {
  api: null, code: '', name: '', cafe: { status: 'open', cfg: null }, players: {}, res: {}, rooms: {}, m: {},
  phase: 'lobby',            // lobby | room(방에서 기다림) | table
  g: 'four', room: null /* { g, rid } */, starting: false,
  tid: '', table: null, seat: 0, view: null, els: null, tableOff: null, tick: null, autoN: -1, claimN: -1, ended: false, nextTimer: null,
};
const path = (p = '') => P(ME.code, p);
const cfg = () => cfgOf(ME.cafe);
const keep = () => { const q = new URLSearchParams(location.search), f = q.get('fb'); return (f ? '&fb=' + encodeURIComponent(f) : '') + (q.get('demo') ? '&demo=1&u=' + (q.get('u') || '') : ''); };
const myScore = () => (rank(ME.res)[ME.api.uid] || { pt: 0 }).pt;

/* ---------- 들어가기 ---------- */
start();
async function start() {
  const code = (new URLSearchParams(location.search).get('c') || '').replace(/\D/g, '').slice(0, 4);
  if (code.length !== 4) return intro();
  ME.code = code;
  door(h('div', { class: 'logo spin' }, '🎲'), h('h2', {}, '카페 문을 여는 중…'));
  try { ME.api = await connect(); }
  catch (e) { return intro(e && e.message === 'NO_CODE' ? '이 기기는 아직 연결되지 않았어요. 선생님 화면의 QR로 들어와요.' : '연결하지 못했어요. 와이파이를 확인하고 다시 해 봐요.'); }
  const host = await ME.api.get(path('hostUid')).catch(() => null);
  if (!host) return intro(code + '번 카페를 찾지 못했어요. 번호를 다시 확인해요.');
  const saved = store('bc_me_' + code);
  // 🎟️ 이용권이 필요한 자율 카페: 처음 오는 기기는 닉네임 대신 체크보드 이름 + 비밀번호로 들어온다
  const c0 = await ME.api.get(path('cfg')).catch(() => null) || {};
  if (saved) join(saved); else if (c0.stay && c0.pass) idForm(true); else nameForm();
}

// 들어가기 화면 틀: 나무 탁자 위에 놓인 보드게임 상자 뚜껑
function door(...kids) {
  clear(app).append(h('div', { class: 'door' }, h('div', { class: 'lid' },
    h('div', { class: 'lid-art', 'aria-hidden': 'true' }, h('span', {}, '🎲'), h('span', {}, '♟️'), h('span', {}, '🃏'), h('span', {}, '🧩')),
    h('div', { class: 'lid-in' }, kids))));
}

function intro(msg) {
  const boxes = [0, 1, 2, 3].map(i => h('input', { class: 'digit', inputmode: 'numeric', maxlength: 1, autocomplete: 'off', 'aria-label': '카페 번호 ' + (i + 1) + '번째 숫자' }));
  boxes.forEach((b, i) => {
    b.addEventListener('input', () => { b.value = b.value.replace(/\D/g, '').slice(-1); if (b.value && boxes[i + 1]) boxes[i + 1].focus(); });
    b.addEventListener('keydown', e => { if (e.key === 'Backspace' && !b.value && boxes[i - 1]) boxes[i - 1].focus(); });
    b.addEventListener('paste', e => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4); if (!t) return; e.preventDefault(); boxes.forEach((x, k) => { x.value = t[k] || ''; }); boxes[Math.min(3, t.length)].focus(); });
  });
  const go = e => { e.preventDefault(); const c = boxes.map(b => b.value).join(''); if (c.length !== 4) return toast('카페 번호 4자리를 넣어요'); location.href = 'index.html?c=' + c + keep(); };
  door(h('p', { class: 'lid-kicker' }, '우리 반'), h('h1', {}, '보드게임 카페'),
    h('form', { class: 'lid-form', onsubmit: go }, h('label', { class: 'lid-label' }, '카페 번호'), h('div', { class: 'digits' }, boxes),
      msg ? h('p', { class: 'warn' }, msg) : h('p', { class: 'hint' }, '선생님 화면에 보이는 번호 4자리를 넣어요.'),
      h('button', { class: 'btn gold big wide', type: 'submit' }, '들어가기')));
  setTimeout(() => boxes[0].focus(), 30);
}

function nameForm() {
  const inp = h('input', { class: 'inp big tag', maxlength: 12, placeholder: '내 이름', autocomplete: 'off', 'aria-label': '내 이름' });
  const go = async e => {
    e.preventDefault(); const n = inp.value.trim(); if (!n) return toast('이름을 써요'); unlockAudio();
    // 지금 들어와 있는 친구와 같은 이름은 막는다(나갔다가 다른 기기로 다시 오는 아이는 막지 않게, 접속 중인 이름만)
    const ps = await ME.api.get(path('players')).catch(() => null) || {};
    if (Object.keys(ps).some(u => u !== ME.api.uid && ps[u] && ps[u].on && String(ps[u].n || '').trim() === n)) return toast('이미 있는 이름이에요. 다른 이름을 써요');
    join(n);
  };
  door(h('p', { class: 'lid-kicker' }, ME.code + '번 카페'), h('h1', {}, '이름표 만들기'),
    h('form', { class: 'lid-form', onsubmit: go }, h('label', { class: 'lid-label' }, '내 이름'), inp,
      h('p', { class: 'hint' }, '친구들이 알아볼 수 있게 써요.'), h('button', { class: 'btn gold big wide', type: 'submit' }, '입장하기')));
  setTimeout(() => inp.focus(), 30);
}

async function join(name) {
  const api = ME.api; ME.name = name; store('bc_me_' + ME.code, name);
  const mine = path('players/' + api.uid);
  await api.update(mine, { n: name, on: true, at: api.now() });
  // 끊기면 '나감' 표시, 다시 붙으면 '있음' (와이파이가 잠깐 끊겼다 붙는 일이 흔하다)
  api.onConn(on => { if (!on) return; api.onDisconnectSet(mine + '/on', false); api.update(mine, { on: true }); });
  api.on(path('status'), v => { ME.cafe.status = v || 'closed'; draw(); });
  api.on(path('cfg'), v => { ME.cafe.cfg = v; if (needPass()) initPass(); draw(); });
  api.on(path('players'), v => { ME.players = v || {}; if (!ME.players[api.uid]) return kicked(); draw(); });
  api.on(path('res'), v => { ME.res = v || {}; draw(); });
  api.on(path('qs'), v => { ME.qs = v || null; });
  api.on(path('party'), v => { ME.party = v || null; if (v && ME.phase === 'room') quitRoom(); draw(); });   // 🎉 다 같이 하는 게임(윷놀이·주제 빙고)   // 선생님이 고른 문제 묶음(부루마블의 건물·통행료 문제)
  for (const g of Object.keys(GAMES)) {
    api.on(path('q/' + g + '/m/' + api.uid), tid => { ME.m[g] = tid || ''; if (tid && ME.phase !== 'table') enterTable(tid, g); });
    api.on(path('q/' + g + '/r'), v => { ME.rooms[g] = v || {}; roomChanged(g); draw(); });
  }
  // 새로 고침했을 때: 하던 테이블로 돌아간다
  const tb = await api.get(mine + '/tb').catch(() => null);
  const there = tb ? await api.get(path('tables/' + tb + '/at')).catch(() => null) : null;
  if (tb && !there) api.update(mine, { tb: null }).catch(() => { });   // 그 테이블은 이미 치워졌다
  if (there && ME.phase !== 'table') enterTable(tb, null);
  else draw();
}
/* ---------- 🎟️ 이용권(체크보드 MKL 상점) — 자율 카페에서만 ---------- */
// PASS: hub(체크보드 연결) · sid(본인 확인한 학생) · all(오늘 이용권 전부) · st: ''(아직) | 'wait' | 'ok' | 'err'
const PASS = { hub: null, sid: '', all: {}, st: '', day: '', timer: 0 };
const needPass = () => { const c = cfg(); return !!(c.stay && c.pass) && c.mode === 'free'; };
const mine = () => myPasses(PASS.all, PASS.sid);
const okGame = g => !needPass() || !!passFor(mine(), g, hmStr());
const noPass = () => toast('🎟️ 지금 쓸 수 있는 이용권이 없어요');
async function initPass() {
  if (PASS.st) return; PASS.st = 'wait';
  try {
    PASS.hub = await connectHub(); PASS.sid = await PASS.hub.me() || ''; PASS.day = dayStr();
    PASS.hub.onPasses(PASS.day, v => { PASS.all = v || {}; PASS.st = v ? 'ok' : 'err'; passTick(); draw(); });
  } catch (e) { console.warn('[pass]', e); PASS.st = 'err'; draw(); }
}
// 이용권이 열리고 닫히는 시각에 대기실을 다시 그린다(날이 바뀌면 새로 고침)
function passTick() {
  clearTimeout(PASS.timer);
  const ms = nextFlip(mine()); if (ms) PASS.timer = setTimeout(() => { if (dayStr() !== PASS.day) return location.reload(); passTick(); draw(); }, ms);
}
// 본인 확인: 체크보드 명단에서 이름 → 비밀번호 4자리. first = 카페에 처음 들어오는 길(끝나면 그 이름으로 입장)
async function idForm(first) {
  door(h('div', { class: 'logo spin' }, '🎟️'), h('h2', {}, '명단을 불러오는 중…'));
  let hub, list;
  try { hub = await connectHub(); list = await hub.roster(); } catch (e) { console.warn('[pass]', e); list = null; }
  const back = () => (first ? nameForm() : draw());
  if (!list || !list.length) return door(h('h2', {}, '체크보드에 연결하지 못했어요'), h('p', { class: 'hint' }, '와이파이를 확인하고 다시 해 봐요.'), h('button', { class: 'btn gold big wide', onclick: () => idForm(first) }, '다시 하기'), first ? h('button', { class: 'btn wide', onclick: nameForm }, '이름만 쓰고 구경하기') : h('button', { class: 'btn wide', onclick: back }, '돌아가기'));
  const pick = () => door(h('p', { class: 'lid-kicker' }, '🎟️ 이용권 확인'), h('h1', {}, '내 이름을 골라요'),
    h('div', { class: 'id-list' }, list.map(r => h('button', { class: 'id-btn', type: 'button', onclick: () => pin(r) }, h('small', {}, String(r.no)), r.name))),
    h('p', { class: 'hint' }, '체크보드에서 쓰는 내 이름이에요.'), first ? h('button', { class: 'btn wide', onclick: nameForm }, '이용권 없이 구경하기') : h('button', { class: 'btn wide', onclick: back }, '돌아가기'));
  const pin = r => {
    const inp = h('input', { class: 'inp big tag', type: 'password', inputmode: 'numeric', maxlength: 4, autocomplete: 'off', placeholder: '● ● ● ●', 'aria-label': '체크보드 비밀번호 4자리' });
    const msg = h('p', { class: 'hint' }, '체크보드에 들어갈 때 쓰는 비밀번호 4자리예요.');
    const go = async e => {
      e.preventDefault(); const v = inp.value.replace(/\D/g, ''); if (v.length !== 4) return toast('숫자 4자리를 넣어요'); unlockAudio();
      const r2 = await hub.login(r.sid, v).catch(() => 'bad');
      if (r2 === 'nopin') { msg.className = 'warn'; msg.textContent = '체크보드에서 비밀번호를 먼저 정해요. 그다음에 다시 와요.'; return; }
      if (r2 !== 'ok') { msg.className = 'warn'; msg.textContent = '비밀번호가 달라요. 다시 넣어 봐요.'; inp.value = ''; inp.focus(); return; }
      PASS.sid = r.sid; ME.name = r.name; store('bc_me_' + ME.code, r.name);
      if (first) return join(r.name);
      ME.api.update(path('players/' + ME.api.uid), { n: r.name }).catch(() => { }); passTick(); draw();
    };
    door(h('p', { class: 'lid-kicker' }, '🎟️ 이용권 확인'), h('h1', {}, r.name),
      h('form', { class: 'lid-form', onsubmit: go }, h('label', { class: 'lid-label' }, '체크보드 비밀번호'), inp, msg, h('button', { class: 'btn gold big wide', type: 'submit' }, '확인'), h('button', { class: 'btn wide', type: 'button', onclick: pick }, '← 이름 다시 고르기')));
    setTimeout(() => inp.focus(), 30);
  };
  pick();
}
// 대기실 맨 위 안내판: 본인 확인 단추 또는 오늘 내 이용권(지금 쓸 수 있는지·몇 시에 열리는지)
function passPanel() {
  const box = (...k) => h('section', { class: 'panel pass' }, h('h3', {}, '🎟️ 이용권 카페'), k);
  if (PASS.st === 'err') return box(h('p', { class: 'warn' }, '이용권을 확인하지 못했어요. 와이파이를 확인하고 새로 고침 해 봐요.'));
  if (PASS.st !== 'ok') return box(h('p', { class: 'hint' }, '이용권을 확인하는 중…'));
  if (!PASS.sid) return box(h('p', {}, '지금은 ', h('b', {}, '이용권이 있는 친구만'), ' 게임을 할 수 있어요. 먼저 내가 누구인지 확인해요.'), h('button', { class: 'btn gold', onclick: () => idForm(false) }, '🎟️ 내 이름 확인하기'));
  const list = mine(), hm = hmStr(), ST = { on: '✅ 지금 할 수 있어요', soon: '⏳ 아직이에요', done: '끝났어요' };
  if (!list.length) return box(h('p', {}, h('b', {}, ME.name), ' 친구는 오늘 쓸 수 있는 이용권이 없어요.'), h('p', { class: 'hint' }, '체크보드 💰 MKL 상점에서 「☕ 보드게임 카페 이용권」을 사고, 선생님 승인을 받아요. 친구가 나를 함께할 친구로 골라도 돼요.'));
  return box(h('div', { class: 'pass-list' }, list.map(p => { const st = passState(p, hm), g = GAMES[p.g] || { icon: '🎲', name: p.g };
    return h('div', { class: 'pass-tk ' + st }, h('b', {}, g.icon + ' ' + g.name), h('span', {}, (p.sn ? p.sn + ' ' : '') + p.from + ' ~ ' + p.to), h('em', {}, st === 'soon' ? '⏳ ' + p.from + '에 열려요' : ST[st])); })),
    h('p', { class: 'hint' }, '이용권에 적힌 게임만, 적힌 시간에만 할 수 있어요. 하던 판은 끝까지 해도 돼요.'));
}

function kicked() { store('bc_me_' + ME.code, null); location.href = 'index.html?c=' + ME.code + keep(); }

/* ---------- 대기실 ---------- */
function draw() {
  if (ME.phase === 'table') return;
  const c = cfg(), open = ME.cafe.status === 'open', me = ME.players[ME.api.uid] || {};
  const top = h('header', { class: 'bar' }, h('b', { class: 'bar-t' }, '☕ ', h('span', {}, '보드게임 카페')), h('span', { class: 'code-pill' }, '카페 ', h('b', {}, ME.code)), h('span', { class: 'me-pill' }, '🙂 ' + ME.name + ' · ' + myScore() + '점'));
  if (open && ME.party && ME.phase === 'lobby') return drawParty(top, me);
  ME.pv = null; clearInterval(ME.ptick); ME.ptick = 0;
  if (!open) return void clear(app).append(top, h('div', { class: 'center-box' }, h('div', { class: 'panel narrow intro' }, h('div', { class: 'logo' }, '🌙'), h('h2', {}, '오늘 카페는 문을 닫았어요'), h('p', { class: 'hint' }, '선생님이 다시 열면 들어올 수 있어요.'))));
  if (ME.phase === 'room') { if (c.mode !== 'free') return void quitRoom(); return void clear(app).append(top, roomBox()); }
  const modeMsg = c.mode === 'free' ? '하고 싶은 게임의 방을 만들거나, 친구가 만든 방에 들어가요. 모두 준비되면 시작해요.'
    : c.mode === 'league' ? '리그전이에요. 선생님이 라운드를 시작하면 상대가 정해져요.'
      : '팀 대 팀이에요. 선생님이 라운드를 시작하면 다른 팀 친구와 겨뤄요.';
  const banner = h('div', { class: 'panel mode' }, h('b', {}, MODES[c.mode]), h('span', {}, modeMsg),
    c.mode === 'team' && me.t != null ? h('span', { class: 'tchip', style: { '--tc': teamColor(me.t, c.teamN) } }, '우리 팀: ' + (me.t + 1) + '팀') : null);
  const cat = c.mode === 'free' ? ME.cat || 'all' : 'all', inCat = g => cat === 'all' || (' ' + (g.cat || '') + ' ').includes(' ' + cat + ' ');
  const tabs = c.mode === 'free' ? h('div', { class: 'cats', role: 'tablist' }, CATS.map(([id, nm]) => h('button', { class: 'cat' + (cat === id ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': cat === id ? 'true' : 'false', onclick: () => { ME.cat = id; draw(); } }, nm, h('small', {}, String(Object.values(GAMES).filter(g => id === 'all' || (' ' + (g.cat || '') + ' ').includes(' ' + id + ' ')).length))))) : null;
  const np = needPass(), ok = {}; Object.keys(GAMES).forEach(g => { ok[g] = !np || okGame(g); });
  const shelf = h('div', { class: 'shelf' }, Object.values(GAMES).filter(inCat).sort((a, b) => ok[b.id] - ok[a.id]).map(g => {   // 이용권 카페에서는 할 수 있는 게임이 앞에
    const now = c.mode !== 'free' && c.game === g.id, rooms = c.mode === 'free' && ok[g.id] ? roomList(g.id) : [];
    return h('div', { class: 'gbox g-' + g.id + (now ? ' now' : '') + (ok[g.id] ? '' : ' locked') },
      h('div', { class: 'gbox-art' }, h('img', { src: 'img/box/' + g.id + '.svg?v=4', alt: '', draggable: 'false' }), h('em', {}, '👥 ' + peopleText(g))),
      h('div', { class: 'gbox-tx' }, h('h2', {}, g.name), h('p', {}, g.sub)),
      h('div', { class: 'gbox-sub' }, h('button', { class: 'btn small gbox-bot', onclick: g.party ? partyHow(g.id) : () => openGuide(g.id, VIEWS) }, g.party ? '📖 방법 보기' : '🦉 방법 보기'),
        c.mode === 'free' && !g.nobot && ok[g.id] ? h('button', { class: 'btn small gbox-bot', onclick: () => { unlockAudio(); playBots(g.id); } }, '🤖 봇과 하기') : null),   // 리그전·팀전 중에는 라운드 배정에서 빠지지 않게 숨긴다
      !ok[g.id] ? h('p', { class: 'gbox-wait' }, '🎟️ 이용권이 있어야 해요')
        : c.mode === 'free' ? [rooms.length ? h('div', { class: 'gbox-rooms' }, rooms.map(roomBtn)) : null, h('button', { class: 'btn gold wide', onclick: () => { unlockAudio(); openRoom(g.id); } }, '🚪 방 만들기')]
        : h('p', { class: 'gbox-wait' }, now ? '⏳ 라운드 시작을 기다려요' : '이번 라운드 게임이 아니에요'));
  }));
  // 다 같이 하는 게임: 선생님이 TV(진행 화면)에서 시작하면 모두 그 게임으로 들어간다 — 여기서는 어떤 게임이 있는지만 보여 준다
  const PARTY = [['yut', '🎋', '윷놀이', '팀으로 윷을 던져 말을 먼저 들여보내요'], ['bingo', '🔤', '주제 빙고', '주제에 맞는 낱말을 채우고 돌아가며 불러요'], ['seven', '🃏', '플립 7', '한 장 더? 멈춰? 같은 숫자가 나오면 꽝!'], ['six', '🐮', '젝스님트', '여섯 번째 카드가 되면 줄을 가져가요'], ['mask', '🎭', '에메랄드 스컬', '주사위로 피라미드를 쌓고, 결과를 예측해요']];
  const pshelf = h('div', { class: 'pshelf' }, PARTY.map(([id, ic, nm, sub]) => h('div', { class: 'pbox p-' + id }, h('div', { class: 'pbox-art' }, h('i', {}, ic), h('em', {}, '📺 TV · 반 전체')), h('div', { class: 'pbox-tx' }, h('h3', {}, nm), h('p', {}, sub)))));
  const sec = (t, sub) => h('h2', { class: 'lobby-h' }, t, h('small', {}, sub));
  // 지금 열려 있는 방을 맨 위에 모아 보여 준다 — 친구 방을 골라 들어가기 쉽게
  const all = c.mode === 'free' ? Object.keys(GAMES).filter(g => ok[g]).flatMap(roomList) : [];
  const openRooms = all.length ? h('section', { class: 'panel rooms' }, h('h3', {}, '🚪 친구를 기다리는 방 ' + all.length + '개'), h('div', { class: 'rooms-list' }, all.map(r => roomBtn(r, true)))) : null;
  clear(app).append(top, h('main', { class: 'lobby' }, np ? passPanel() : banner, openRooms, sec('테이블 게임 (' + Object.keys(GAMES).length + '종)', ' — 방을 만들거나 봇과 겨뤄요'), tabs, shelf,
    sec('학급 단체전', ' — 선생님이 TV에서 시작하면 반 전체가 함께 해요(위의 테이블 게임도 팀으로 나눠 단체전을 할 수 있어요)'), pshelf, c.mode === 'team' ? teamPanel() : null, rankPanel(), friendsPanel()));
}

// 방 목록(오래된 방부터) · 방 단추 · 방 안 화면
const roomList = g => Object.entries(ME.rooms[g] || {}).filter(([, r]) => r && r.host && r.u && r.u[r.host]).sort((a, b) => (a[1].at || 0) - (b[1].at || 0)).map(([rid, r]) => ({ g, rid, r }));
function roomBtn({ g, rid, r }, withGame) {
  const G = GAMES[g], n = roomUids(r).length, full = n >= G.max;
  return h('button', { class: 'room-btn' + (full ? ' full' : ''), type: 'button', disabled: full, onclick: () => { unlockAudio(); enterRoom(g, rid); } },
    withGame === true ? h('i', {}, G.icon) : null, h('b', {}, r.u[r.host].n + '의 방' + (withGame === true ? ' · ' + G.name : '')), h('span', {}, n + '/' + G.max + '명'), h('em', {}, full ? '꽉 참' : '들어가기'));
}
function roomBox() {
  const { g, rid } = ME.room, G = GAMES[g], r = (ME.rooms[g] || {})[rid], me = ME.api.uid;
  if (!r || !r.u) return h('div', { class: 'center-box' }, h('div', { class: 'panel narrow intro' }, h('div', { class: 'logo spin' }, G.icon), h('h2', {}, '방으로 가는 중…')));
  const us = roomUids(r), host = r.host === me, mine = r.u[me] || {}, ready = roomReady(g, r), need = G.min - us.length, waitFor = us.filter(u => u !== r.host && !r.u[u].r).length;
  const msg = need > 0 ? '친구가 ' + need + '명 더 들어오면 시작할 수 있어요.' : waitFor ? '친구 ' + waitFor + '명이 「준비 완료」를 누르면 시작해요.' : host ? (roomFull(g, r) ? '모두 준비됐어요. 곧 시작해요!' : '모두 준비됐어요. 「시작」을 누르거나, 친구를 더 기다려요. (' + G.max + '명까지)') : '모두 준비됐어요. 방장이 시작하기를 기다려요.';
  return h('div', { class: 'center-box' }, h('div', { class: 'panel narrow intro room' },
    h('div', { class: 'logo' }, G.icon), h('h2', {}, G.name + ' · ' + r.u[r.host].n + '의 방'), h('p', { class: 'hint' }, peopleText(G) + '이 하는 게임 · 지금 ' + us.length + '명'),
    h('div', { class: 'room-us' }, us.map(u => h('span', { class: 'room-u' + (u === r.host || r.u[u].r ? ' ok' : '') + (u === me ? ' me' : '') }, u === r.host ? '👑 ' : r.u[u].r ? '✅ ' : '⏳ ', r.u[u].n, h('small', {}, u === r.host ? '방장' : r.u[u].r ? '준비 완료' : '준비 중')))),
    h('p', { class: 'room-msg' }, msg),
    h('div', { class: 'row c' }, h('button', { class: 'btn', onclick: quitRoom }, host ? '방 닫기' : '나가기'),
      host ? h('button', { class: 'btn gold big', disabled: !ready || ME.starting, onclick: beginRoom }, '▶ 시작')
        : h('button', { class: 'btn big ' + (mine.r ? '' : 'gold'), onclick: () => readyRoom(ME.api, ME.code, g, rid, !mine.r).catch(() => toast('다시 눌러 봐요')) }, mine.r ? '준비 취소' : '✅ 준비 완료'))));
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

/* ---------- 방 (자유 매칭) ---------- 먼저 만든 사람이 방장, 친구는 방을 골라 들어와 「준비 완료」 → 시작 */
const roomRef = (g, rid) => path('q/' + g + '/r/' + rid);
const canRoom = () => ME.phase === 'lobby' && cfg().mode === 'free' && ME.cafe.status === 'open' && !ME.opening;
async function openRoom(g) {
  if (!canRoom()) return; if (!okGame(g)) return noPass(); ME.opening = true;
  try { const rid = await makeRoom(ME.api, ME.code, g, ME.name); ME.api.onDisconnectSet(roomRef(g, rid), null); if (ME.phase === 'lobby') { ME.phase = 'room'; ME.room = { g, rid }; ME.g = g; } else ME.api.remove(roomRef(g, rid)).catch(() => { }); }
  catch (e) { console.warn('[room]', e); toast('방을 만들지 못했어요. 다시 눌러 봐요'); }
  ME.opening = false; draw();
}
async function enterRoom(g, rid) {
  if (!canRoom()) return; if (!okGame(g)) return noPass(); ME.opening = true;
  try {
    if (await joinRoom(ME.api, ME.code, g, rid, ME.name)) { ME.api.onDisconnectSet(roomRef(g, rid) + '/u/' + ME.api.uid, null); if (ME.phase === 'lobby') { ME.phase = 'room'; ME.room = { g, rid }; ME.g = g; } }
    else toast('방이 꽉 찼거나 없어졌어요. 다른 방을 골라요');
  } catch (e) { console.warn('[room]', e); toast('들어가지 못했어요. 다시 눌러 봐요'); }
  ME.opening = false; draw();
}
// 방에서 나온다(기기 쪽 정리). gone = 방이 이미 없어짐(시작됐거나 방장이 닫음)
function dropRoom(gone) {
  const R = ME.room; if (!R) return; const r = (ME.rooms[R.g] || {})[R.rid], api = ME.api;
  api.onDisconnectCancel(roomRef(R.g, R.rid)); api.onDisconnectCancel(roomRef(R.g, R.rid) + '/u/' + api.uid);
  if (!gone && r) leaveRoom(api, ME.code, R.g, R.rid, r).catch(() => { });
  ME.room = null; ME.starting = false;
}
function quitRoom() { if (ME.phase !== 'room') return; dropRoom(false); ME.phase = 'lobby'; draw(); }
async function beginRoom() {
  const R = ME.room; if (!R || ME.starting) return; const r = (ME.rooms[R.g] || {})[R.rid];
  if (!r || r.host !== ME.api.uid || !roomReady(R.g, r)) return;
  ME.starting = true; draw();
  try { await startRoom(ME.api, ME.code, R.g, R.rid, r); } catch (e) { console.warn('[start]', e); toast('시작하지 못했어요. 다시 눌러 봐요'); }
  ME.starting = false;
}
// 방 정보가 바뀔 때마다: 내 방이 없어졌으면 대기실로(시작된 경우에는 곧 테이블 번호가 온다 — 잠깐 기다려 본다), 방장이고 꽉 찼고 모두 준비됐으면 저절로 시작
function roomChanged(g) {
  const R = ME.room; if (ME.phase !== 'room' || !R || R.g !== g) return;
  const r = (ME.rooms[g] || {})[R.rid];
  if (!r || !r.u || !r.u[ME.api.uid]) { const rid = R.rid; return void setTimeout(() => { if (ME.phase === 'room' && ME.room && ME.room.rid === rid) { dropRoom(true); ME.phase = 'lobby'; toast('방이 닫혔어요'); draw(); } }, 1500); }
  if (r.host === ME.api.uid && roomFull(g, r) && roomReady(g, r)) beginRoom();
}

// 🤖 봇전: 나 혼자 + 봇으로 테이블을 연다(순위표에는 안 들어간다). 봇의 수는 내 기기가 대신 둔다
async function playBots(g) {
  if (!okGame(g)) return noPass();
  if (ME.phase !== 'lobby' || ME.cafe.status !== 'open' || ME.opening) return;   // 여는 동안 또 눌러도 판이 하나만 생기게
  const tid = newId(); ME.opening = true;
  try { await openTable(ME.api, ME.code, g, [ME.api.uid], [ME.name], { tid, md: 'bot', bots: botCount(GAMES[g]) }); if (ME.phase === 'lobby') enterTable(tid, null); else ME.api.remove(path('tables/' + tid)).catch(() => { }); }
  catch (e) { console.warn('[bot]', e); toast('봇 판을 열지 못했어요. 다시 눌러 봐요'); }
  finally { ME.opening = false; }
}

/* ---------- 테이블 ---------- */
function enterTable(tid, g) {
  const api = ME.api;
  if (ME.phase === 'room') dropRoom(true);
  clearTimeout(ME.nextTimer);
  ME.phase = 'table'; ME.tid = tid; ME.table = null; ME.view = null; ME.ended = false; ME.autoN = -1; ME.claimN = -1;
  if (g) api.remove(path('q/' + g + '/m/' + api.uid)).catch(() => { });
  api.update(path('players/' + api.uid), { tb: tid }).catch(() => { });
  clear(app).append(h('div', { class: 'tbl' }, h('div', { class: 'felt wide' }, h('div', { class: 'felt-msg' }, h('div', { class: 'logo spin' }, '🎲'), '테이블로 가는 중…'))));
  // 테이블을 만들던 기기가 꺼졌으면 8초 뒤 다시 줄 선다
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

const namesOf = t => Object.values(t.nm || {});
// 나무 테두리: 위 = 친구 이름표 · 왼쪽 = 판 정보 · 오른쪽 = 시간·내 승점 · 아래 = 내 이름표와 안내
function buildTable() {
  const t = ME.table, G = GAMES[t.g], names = namesOf(t);
  ME.view = VIEWS[t.g]({ onMove: mv => { sfx.tick(); play(ME.api, ME.code, ME.tid, t.g, ME.seat, mv).catch(() => toast('다시 눌러 봐요')); }, onLeave: () => { if (ME.phase === 'table' && !ME.ended) leaveTable(false); } });   // onLeave: 판 도중에 나가기(부루마블 파산 뒤)
  const plate = i => { const info = h('small'); return { i, info, el: h('div', { class: 'plate' + (i === ME.seat ? ' me' : ''), style: { '--sc': SEATC[i % SEATC.length] } }, h('i', { class: 'dot' }), h('b', {}, names[i]), i === ME.seat ? h('em', {}, t.md === 'class' ? '우리 팀' : '나') : null, info) }; };
  const stat = (label, val) => { const l = h('small', {}, label), v = h('b', {}, val); return { l, v, el: h('div', { class: 'stat' }, l, v) }; };
  const E = ME.els = {
    plates: names.map((_, i) => plate(i)), msg: h('div', { class: 'tmsg', 'aria-live': 'polite' }),
    game: stat('게임', G.icon + ' ' + G.name), mode: stat('방식', t.md === 'bot' ? '🤖 봇전' : MD_NAME[t.md || 'free'] + (t.rd ? ' ' + t.rd + 'R' : '')), extra: stat('', ''), cafe: stat('카페', ME.code),
    sec: h('b', { class: 'clock-n' }, ''), bar: h('i'), score: stat('오늘 내 승점', myScore() + '점'),
    rmT: h('b'), rmB: h('span'), rm: h('div', { class: 'coach', role: 'status', 'aria-live': 'polite', hidden: true }),
  };
  // 🦉 룰마스터: 이 기기에서 그 게임을 처음 세 판 하는 동안만 저절로 나온다(그 뒤에는 🦉 도우미 → 「룰마스터 부르기」). 같은 판에 새로 고침해도 한 번만 센다
  const seen = store('bc_rm_' + t.g) || { n: 0, tid: '' }, same = seen.tid === ME.tid;
  ME.rm = same || seen.n < 3 ? newCoach() : null; ME.rmSig = '';
  if (ME.rm && !same) store('bc_rm_' + t.g, { n: seen.n + 1, tid: ME.tid });
  E.rm.append(h('i', { class: 'coach-owl', 'aria-hidden': 'true' }, '🦉'), h('div', { class: 'coach-tx' }, h('small', {}, '룰마스터'), E.rmT, E.rmB), h('button', { class: 'coach-x', type: 'button', 'aria-label': '룰마스터 닫기', onclick: () => { if (ME.rm) ME.rm.done = true; rmPaint(); } }, '✕'));
  const callRm = () => (ME.rm && !ME.rm.done ? [] : [{ label: '🦉 룰마스터 부르기', kind: 'gold', fn: () => { ME.rm = newCoach(); ME.rmSig = ''; rmPaint(); } }]);
  // 위 띠 = 게임·방식·인원 + 안내 + 시간 / 양옆 = 이름표(나부터, 인원수에 따라 반씩 나눈다 — 7명부터는 작게) / 가운데 = 천
  const n = names.length, order = [ME.seat, ...names.map((_, i) => i).filter(i => i !== ME.seat)], half = Math.ceil(n / 2);
  clear(app).append(h('main', { class: 'tbl g-' + t.g + ' n' + n + (n >= 7 ? ' many' : '') },
    h('header', { class: 'tbar' }, h('b', { class: 'tbar-t' }, '☕ ', h('span', {}, '보드게임 카페')),
      h('span', { class: 'tbar-g' }, G.icon + ' ' + G.name, h('small', {}, ' · ' + E.mode.v.textContent + ' · ' + n + (t.md === 'class' ? '팀' : '명'))),
      E.msg,
      h('div', { class: 'tclock' }, '⏱ ', E.sec, h('div', { class: 'clock-bar' }, E.bar)),
      G.party ? h('button', { class: 'btn small hp-btn', type: 'button', onclick: partyHow(t.g) }, '📖', h('span', {}, ' 방법')) : h('button', { class: 'btn small hp-btn', type: 'button', onclick: () => askHelper(t.g, ME.table && ME.table.s, ME.seat, callRm()) }, '🦉', h('span', {}, ' 도우미')),
      t.md === 'bot' ? h('button', { class: 'btn small hp-btn', type: 'button', onclick: quitBot }, '🚪', h('span', {}, ' 나가기')) : null,
      E.rm),
    h('div', { class: 'rail left' }, order.slice(0, half).map(i => E.plates[i].el), E.extra.el),
    h('div', { class: 'felt' }, ME.view.el),
    h('div', { class: 'rail right' }, order.slice(half).map(i => E.plates[i].el), E.score.el)));
}

function paintTable() {
  const t = ME.table, s = t.s, R = GAMES[t.g].rules, E = ME.els, names = namesOf(t), turn = R.turn(s);
  const over = s.win != null, ready = ME.api.now() < s.ta && s.n === 0, mine = turn < 0 || turn === ME.seat;
  ME.view.update(s, { canPlay: mine && !over && !ready, seat: ME.seat, names, colors: SEATC, qs: ME.qs, now: ME.api.now(), sec: secFor(ME.cafe, t.g, s) });
  const pts = over ? names.map((_, i) => myPts(s, i)) : null, top = over ? Math.max(...pts) : 0;
  E.plates.forEach(p => { p.el.classList.toggle('on', over ? top > 0 && pts[p.i] === top : turn === p.i); p.info.textContent = R.info(s, p.i); });
  const st = R.stat(s); E.extra.l.textContent = st[0]; E.extra.v.textContent = st[1];
  if (!over) { E.msg.textContent = ready ? '준비… 곧 시작해요!' : mine ? (t.md === 'class' && turn >= 0 ? '우리 팀 차례! 팀원 누구나 둘 수 있어요' : (R.hint && R.hint(s, ME.seat)) || GAMES[t.g].hint) : names[turn] + ' 차례예요'; E.msg.className = 'tmsg' + (mine && !ready ? ' mine' : ''); }
  rmPaint();
}
// 🦉 룰마스터 한마디(위 띠 아래 한 줄): 말이 바뀔 때만 다시 그리고 톡 튀어나온다. 물러나면 줄이 사라져 판이 다시 넓어진다
function rmPaint() {
  const t = ME.table, E = ME.els; if (!t || !E || !E.rm) return;
  const s = t.s, say = coachSay(t.g, s, ME.seat, namesOf(t), ME.rm, ME.api.now() < s.ta && s.n === 0), sig = say ? say.k + say.t + say.b : '';
  if (sig === ME.rmSig) return; ME.rmSig = sig;
  E.rm.hidden = !say; if (!say) return;
  E.rm.className = 'coach ' + say.k; E.rmT.textContent = say.t; E.rmB.textContent = say.b;
  E.rm.classList.remove('pop'); void E.rm.offsetWidth; E.rm.classList.add('pop');
}

function tickTable() {
  const t = ME.table; if (!t || ME.phase !== 'table' || t.s.win != null) return;
  const s = t.s, R = GAMES[t.g].rules, E = ME.els, sec = secFor(ME.cafe, t.g, s), now = ME.api.now(), left = s.ta + sec * 1000 - now, turn = R.turn(s);
  if (now < s.ta) { E.bar.style.width = '100%'; E.sec.textContent = Math.ceil((s.ta - now) / 1000); return; }
  if (s.n === 0 && E.msg.textContent.startsWith('준비')) paintTable();
  E.bar.style.width = Math.max(0, Math.min(100, left / (sec * 10))) + '%';
  E.bar.classList.toggle('low', left < 5000); E.sec.textContent = Math.max(0, Math.ceil(left / 1000));
  const go = mv => play(ME.api, ME.code, ME.tid, t.g, turn < 0 ? ME.seat : turn, mv);
  if (t.bot && !ME.botBusy && Date.now() - (ME.botAt || 0) > 1200) {   // 봇 차례(또는 봇이 낼 것)가 있으면 내 기기가 대신 둔다
    const b = botMove(t.g, s, Object.values(t.bot), now);
    if (b && b.mv != null) { ME.botBusy = true; ME.botAt = Date.now(); play(ME.api, ME.code, ME.tid, t.g, b.seat, b.mv).catch(() => { }).then(() => { ME.botBusy = false; }); }
  }
  if (turn < 0) {   // 모두 동시에 하는 게임: 시간이 다 되면 누구든 다음으로 넘긴다
    const mv = R.tick && R.tick(s, now, sec); if (mv && ME.autoN !== s.n) { ME.autoN = s.n; go(mv).catch(() => { ME.autoN = -1; }); }
    return;
  }
  // 학급 단체전: 같은 팀 기기가 한꺼번에 '저절로 두기'를 하지 않게, 팀에서 접속해 있는 친구 가운데 한 명(uid 가 가장 앞선 친구)만 맡는다
  const cap = seat => { const us = Object.keys(t.u).filter(u => t.u[u] === seat && (ME.players[u] || {}).on).sort(); return !us.length || us[0] === ME.api.uid; };
  if (t.md === 'class' && !cap(ME.seat)) return;
  // 내 시간이 다 되면 저절로 둔다
  if (turn === ME.seat && left <= 0 && ME.autoN !== s.n) {
    ME.autoN = s.n; const mv = R.auto(s, ME.seat);
    if (mv != null) go(mv).catch(() => { ME.autoN = -1; });
    toast('시간이 다 돼서 저절로 넘어갔어요');
  }
  // 친구가 시간이 지나도 한참 안 두면(끊김·화면 꺼짐): 둘이 하는 판은 내가 이기고, 여럿이 하는 판은 대신 넘겨 준다
  if (turn !== ME.seat && left < -GRACE_MS && ME.claimN !== s.n) {
    ME.claimN = s.n;
    if (namesOf(t).length === 2 && t.md !== 'class') endTable(ME.api, ME.code, ME.tid, ME.seat, s.n, 'time').catch(() => { ME.claimN = -1; });
    else { const mv = R.auto(s, turn); if (mv != null) go(mv).catch(() => { ME.claimN = -1; }); }
  }
}

function finish() {
  const t = ME.table, s = t.s, api = ME.api, names = namesOf(t), E = ME.els;
  ME.ended = true; clearInterval(ME.tick);
  saveResult(api, ME.code, ME.tid, t);
  api.update(path('players/' + api.uid), { tb: null }).catch(() => { });
  if (s.why === 'host') { toast('선생님이 이 판을 끝냈어요'); return leaveTable(false); }
  const pts = names.map((_, i) => myPts(s, i)), mine = pts[ME.seat], top = Math.max(...pts), flat = pts.every(v => v === pts[0]);
  const win = !flat && mine === top, winners = names.filter((_, i) => pts[i] === top);
  E.bar.style.width = '0%'; E.sec.textContent = '끝'; E.msg.className = 'tmsg';
  E.msg.textContent = flat ? '비겼어요!' : winners.join(', ') + ' 승리!' + (s.why === 'time' ? ' (시간 초과)' : '');
  if (win) { sfx.fanfare(); confetti(); } else if (flat) sfx.ok(); else sfx.no();
  let left = t.bot ? 8 : 6;
  const cnt = h('p', { class: 'hint' }), tidNow = ME.tid;
  const say = () => { cnt.textContent = left + '초 뒤에 대기실로 가요'; };
  const box = h('div', { class: 'tend ' + (win ? 'win' : flat ? 'draw' : 'lose') },
    h('h2', {}, (win ? '🎉 이겼어요!' : flat ? '🤝 비겼어요!' : mine > 0 ? '👏 잘했어요!' : '😢 아쉬워요. 다음 판엔 이겨요!') + (mine ? ' +' + mine + '점' : '')), cnt,
    t.bot ? h('p', { class: 'hint' }, '🤖 봇과 한 판은 순위표에 들어가지 않아요') : null,
    h('div', { class: 'row c' }, h('button', { class: 'btn', onclick: () => leaveTable(false) }, '대기실로'), t.bot ? h('button', { class: 'btn gold', onclick: () => { const g = t.g; leaveTable(false); playBots(g); } }, '🤖 한 판 더') : null));
  $('.felt', app).append(box); say();
  const step = () => { if (ME.tid !== tidNow || ME.phase !== 'table') return; left--; if (left <= 0) return leaveTable(false); say(); ME.nextTimer = setTimeout(step, 1000); };
  ME.nextTimer = setTimeout(step, 1000);
}

// 🎉 다 같이 하는 게임: TV(진행 화면)가 공용 판. 내 열쇠 = 팀이면 't팀번호', 한 사람씩이면 내 uid
function partyKey(p, me) { if (p.g === 'yut' || p.mode === 'team') return me.t != null && p.units && p.units['t' + me.t] ? 't' + me.t : ''; return ME.api.uid; }
function drawParty(top, me) {
  const p = ME.party, key = partyKey(p, me), stx = fn => ME.api.tx(path('party/s'), s => (s == null ? null : (fn(s) ?? undefined))).catch(() => toast('다시 눌러 봐요'));
  if (p.g === 'bingo' && p.mode !== 'team' && (p.s || {}).ph === 'fill' && !(p.units || {})[key] && !ME.joining) { ME.joining = true; ME.api.set(path('party/units/' + key), { n: ME.name, i: 1000 + Math.floor(Math.random() * 9000) }).catch(() => { }).then(() => { ME.joining = false; }); }   // 늦게 온 친구도 채우는 동안에는 참가
  if (!ME.pv || ME.pvAt !== p.at) {
    ME.pvAt = p.at;
    ME.pv = p.g === 'yut' ? mountYut({ onMove: mv => { sfx.tick(); const k = partyKey(ME.party, ME.players[ME.api.uid] || {}); stx(s => Y.move(s, orderOf(ME.party).indexOf(k), mv)); } })
      : p.g === 'seven' ? mountSeven({ onMove: mv => { sfx.tick(); const k = partyKey(ME.party, ME.players[ME.api.uid] || {}); stx(s => V.move(s, mv.k === 'next' ? 0 : orderOf(ME.party).indexOf(k), mv, ME.api.now())); } })
      : p.g === 'six' ? mountSix({ onPick: (c, t) => { sfx.tick(); const k = partyKey(ME.party, ME.players[ME.api.uid] || {}); if (k) ME.api.set(path('party/pk/' + k), { c, t }).catch(() => toast('다시 눌러 봐요')); },
        onTake: r => { const k = partyKey(ME.party, ME.players[ME.api.uid] || {}); stx(s => X.move(s, orderOf(ME.party).indexOf(k), { k: 'take', r }, ME.api.now())); } })
      : p.g === 'mask' ? mountMask({ onMove: mv => { sfx.tick(); const k = partyKey(ME.party, ME.players[ME.api.uid] || {}); stx(s => M.move(s, orderOf(ME.party).indexOf(k), mv, ME.api.now())); } })
      : mountBingo({ onWord: (i, w) => { const k = partyKey(ME.party, ME.players[ME.api.uid] || {}); if (k) ME.api.set(path('party/b/' + k + '/' + i), w || null).catch(() => { }); },
        onCall: w => { const k = partyKey(ME.party, ME.players[ME.api.uid] || {}); stx(s => B.call(s, { k: 'call', w, by: k }, ME.api.now())); }, onSkip: () => { const k = partyKey(ME.party, ME.players[ME.api.uid] || {}); stx(s => B.skip(s, k, ME.api.now())); } });
    clear(app).append(top, h('main', { class: 'pt-stu pt-' + p.g }, ME.pv.el));
    clearInterval(ME.ptick); ME.ptick = setInterval(() => { if (ME.party && ME.pv && ME.phase === 'lobby') ME.pv.update(ME.party, { key: partyKey(ME.party, ME.players[ME.api.uid] || {}), host: false, now: ME.api.now() }); }, 1000);
  }
  ME.pv.update(p, { key, host: false, now: ME.api.now() });
}
// 🤖 봇전에서 나가기: 혼자 하는 판이라 언제든 그만둘 수 있다. 판은 지운다(순위표와 상관없다)
async function quitBot() {
  const tid = ME.tid, t = ME.table;
  if (!tid || !t || t.md !== 'bot') return;
  if (!ME.ended && !(await ask('봇과 하던 판을 그만두고 대기실로 갈까요?'))) return;
  if (ME.tid !== tid) return;
  leaveTable(false);
  ME.api.remove(path('tables/' + tid)).catch(() => { });
}
function leaveTable(again) {
  clearTimeout(ME.nextTimer); clearInterval(ME.tick);
  if (ME.tableOff) { ME.tableOff(); ME.tableOff = null; }
  if (!ME.ended) ME.api.update(path('players/' + ME.api.uid), { tb: null }).catch(() => { });
  ME.phase = 'lobby'; ME.tid = ''; ME.table = null; ME.view = null;
  const next = Object.keys(ME.m).find(k => ME.m[k]);   // 결과를 보는 사이 선생님이 다음 판을 잡아 줬으면 그리로
  if (next) return enterTable(ME.m[next], next);
  draw();
}
