// ☕ 보드게임 카페 — 진행(교사·TV) 화면
// 카페 열기 → QR·번호 → 모드(자유 매칭 / 리그전 / 팀 대 팀) → 진행 중 테이블 중계 · 순위표
import { connect } from './fb.js';
import { $, h, clear, store, toast, ask, modal, shuffle, teamColor } from './util.js';
import { GAMES, MODES, SEATC, P, cfgOf, secFor, newId, peopleText, openTable, openClassTable, play, endTable, rank, board, teamBoard, groupUp, myPts } from './core.js';
import { VIEWS } from './games/views.js';
import { miniBoard } from './games/four/view.js';
import { SUBJECTS, listUnits, build as buildQs } from './bank.js';
import { mountYut, mountBingo, mountSeven, mountSix, mountMask, orderOf } from './party/view.js';
import * as X from './party/six.js';
import * as M from './party/mask.js';
import * as V from './party/seven.js';
import * as Y from './party/yut.js';
import * as B from './party/bingo.js';

const MINI = { four: miniBoard };   // 작은 판이 따로 없는 게임은 이름·한마디만 보인다
const app = $('#app');
const H = { api: null, code: '', cafe: null, off: null, sweep: null, busy: false };
const path = (p = '') => P(H.code, p);
const cfg = () => cfgOf(H.cafe);
const players = () => (H.cafe && H.cafe.players) || {};
const tables = () => (H.cafe && H.cafe.tables) || {};
const demoQ = () => (/[?&]demo=1/.test(location.search) ? '&demo=1' : '');

start();
async function start() {
  clear(app).append(h('div', { class: 'center-box' }, h('div', { class: 'panel narrow' }, h('h2', {}, '☕ 연결하는 중…'))));
  try { H.api = await connect({ manual: true }); }
  catch (e) {
    return void clear(app).append(h('div', { class: 'center-box' }, h('div', { class: 'panel narrow intro' }, h('h2', {}, '아직 연결되지 않았어요'),
      h('p', { class: 'hint' }, e && e.message === 'NO_CODE' ? 'Firebase 연결 코드가 없어요. 연결 안내를 따라 한 번만 설정해요.' : '연결하지 못했어요. 인터넷을 확인하고 새로 고침해요.'),
      h('a', { class: 'btn pri', href: 'setup.html' }, '🔧 연결 안내'))));
  }
  resume();
}
// 내 카페 찾기: 이 기기에 적어 둔 번호 → (구글 로그인이면) 내 계정에 적어 둔 번호. 주인이 나일 때만 연다
// 🔒 카페는 "관리자 구글 계정"만 연다(학생이 선생님 없이 카페를 못 열게). 맨 처음 구글로 로그인한 계정이 관리자로 등록된다(admin = uid)
// H.lock: ok(내가 관리자) · other(다른 계정이 관리자) · norule(보안 규칙이 아직 옛것 — 잠금이 서버에서 지켜지지 않는다)
async function checkAdmin() {
  if (H.api.demo) return (H.lock = 'ok');
  if (!H.api.user || H.api.user.anon) return (H.lock = 'anon');
  let a; try { a = await H.api.get('admin'); } catch (e) { return (H.lock = 'norule'); }
  if (!a) { try { await H.api.set('admin', H.api.uid); a = H.api.uid; toast('🔒 이 구글 계정을 관리자로 등록했어요. 이제 이 계정만 카페를 열 수 있어요'); } catch (e) { return (H.lock = 'norule'); } }
  return (H.lock = a === H.api.uid ? 'ok' : 'other');
}
async function resume() {
  if (!H.api.user) return welcome();
  await checkAdmin();
  const mine = async code => (code && (await H.api.get(P(code, 'hostUid')).catch(() => null)) === H.api.uid ? code : null);
  const code = (await mine(store('bc_host'))) || (H.api.user.anon ? null : await mine(await H.api.get('owner/' + H.api.uid).catch(() => null)));
  if (code) { store('bc_host', code); return open(code); }
  welcome();
}
async function login() {
  try { await H.api.google(); toast('👋 ' + (H.api.user.name || H.api.user.email) + ' 선생님, 어서 오세요'); resume(); }
  catch (e) { loginErr(e); }
}
// 카페를 연 채로 구글 계정 연결: 익명 계정에 이어 붙으면 uid 가 그대로라 카페도 그대로. 이미 쓰던 구글 계정이면 그 계정으로 바뀌므로 그 계정의 카페를 찾는다
async function linkNow() {
  const before = H.api.uid;
  try { await H.api.google(); } catch (e) { return loginErr(e); }
  await checkAdmin();
  if (H.api.uid === before) { H.api.set('owner/' + H.api.uid, H.code).catch(() => { }); toast('구글 계정을 연결했어요. 이제 다른 기기에서도 이 카페를 이어서 진행할 수 있어요'); return draw(); }
  if (H.off) { H.off(); H.off = null; } clearInterval(H.sweep); store('bc_host', null);
  toast('이미 쓰던 구글 계정이라 그 계정으로 들어왔어요. 방금 카페는 이어받을 수 없어요'); resume();
}
function loginErr(e) {
  {
    const c = (e && e.code) || '';
    if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return;
    modal('구글 로그인이 안 됐어요', h('div', { class: 'hp' }, h('p', {}, c === 'auth/operation-not-allowed' ? 'Firebase 에서 구글 로그인이 아직 꺼져 있어요.' : c === 'auth/unauthorized-domain' ? '이 주소가 Firebase 의 「승인된 도메인」에 없어요.' : c === 'auth/popup-blocked' ? '브라우저가 로그인 창을 막았어요. 팝업을 허용하고 다시 눌러요.' : '잠시 뒤 다시 해 봐요. (' + (c || (e && e.message) || '알 수 없는 오류') + ')'),
      h('p', {}, h('a', { href: 'setup.html#google' }, '🔧 연결 안내 — 구글 로그인 켜기'), ' 를 따라 한 번만 설정하면 돼요.')));
  }
}
async function logout() { if (!(await ask('로그아웃할까요? 카페는 그대로 남아 있고, 다시 로그인하면 이어서 진행할 수 있어요.'))) return; if (H.off) H.off(); H.off = null; clearInterval(H.sweep); await H.api.logout().catch(() => { }); welcome(); }

function welcome() {
  clear(app).append(h('div', { class: 'center-box' }, h('div', { class: 'panel narrow intro h-wel' },
    h('div', { class: 'h-wel-art' }, Object.values(GAMES).map(g => h('span', { class: 'g-' + g.id }, h('img', { src: 'img/box/' + g.id + '.svg?v=4', alt: '' })))),
    h('h1', {}, '☕ 우리 반 보드게임 카페'),
    h('p', { class: 'hint' }, '카페를 열면 번호와 QR이 나와요. 학생들은 아이패드로 들어와서 방을 만들거나 친구 방에 들어가 게임을 해요.'),
    H.api.user && !H.api.user.anon || H.api.demo ? [H.api.demo ? null : h('p', { class: 'h-who' }, '👤 ', h('b', {}, H.api.user.name || '선생님'), ' ', h('small', {}, H.api.user.email)),
      H.lock === 'other' ? h('p', { class: 'h-lock' }, '🔒 이 계정은 카페를 열 수 없어요. 카페는 관리자로 등록된 선생님 계정만 열 수 있어요.') : h('button', { class: 'btn gold big wide', onclick: create }, '☕ 카페 열기'),
      H.lock === 'norule' ? h('p', { class: 'h-lock' }, '⚠️ 보안 규칙이 아직 옛것이라 잠금이 완성되지 않았어요. ', h('a', { href: 'setup.html#google' }, '연결 안내 7단계 ③'), '대로 규칙을 다시 게시해요.') : null,
      H.api.demo ? null : h('button', { class: 'btn small', onclick: logout }, '로그아웃')]
      : [h('button', { class: 'btn big wide h-g', onclick: login }, h('i', { class: 'g-ico' }, 'G'), ' 선생님 구글 계정으로 로그인'),
        h('p', { class: 'hint' }, '🔒 카페는 선생님 구글 계정으로만 열 수 있어요. 학생은 로그인 없이 카페 번호로 들어와요.')])));
}

async function create() {
  for (let i = 0; i < 8; i++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    if (await H.api.get(P(code, 'hostUid'))) continue;
    try { await H.api.set(P(code), { hostUid: H.api.uid, at: H.api.now(), status: 'open', cfg: cfgOf(null) }); }
    catch (e) { return void toast('🔒 이 계정으로는 카페를 열 수 없어요'); }
    store('bc_host', code); if (!H.api.user.anon) H.api.set('owner/' + H.api.uid, code).catch(() => { });   // 내 계정에 카페 번호를 적어 둔다(다른 기기에서 이어서)
    return open(code);
  }
  toast('카페 번호를 만들지 못했어요. 다시 눌러 주세요.');
}

function open(code) {
  H.code = code;
  if (H.off) H.off();
  H.off = H.api.on(path(), v => { H.cafe = v; if (!v) { store('bc_host', null); return welcome(); } guard(); draw(); });
  clearInterval(H.sweep); H.sweep = setInterval(sweep, 5000);
  if (!H.connOff) H.connOff = H.api.onConn(on => { H.conn = on; H.armed = null; if (on && H.cafe) guard(); });   // 다시 이어지면 문지기를 새로 건다
}
// 🚪 문지기: 진행 화면이 꺼지면(끊기면) 카페 문이 저절로 닫힌다 — 선생님이 없을 때 학생끼리 못 하게. cfg.stay(자율 카페)를 켜면 문을 열어 둔다
// 저절로 닫힌 문(away)은 진행 화면이 돌아오면 다시 열린다. 선생님이 직접 닫은 문은 그대로 닫혀 있다
function guard() {
  if (!H.cafe || !H.conn || H.api.demo) return;
  const stay = !!cfgOf(H.cafe).stay, want = stay ? 'stay' : 'guard:' + H.code;
  if (H.armed !== want) {
    H.armed = want;
    if (stay) { H.api.onDisconnectCancel(path('status')).catch(() => { }); H.api.onDisconnectCancel(path('away')).catch(() => { }); }
    else if (H.cafe.status === 'open' || H.cafe.away) { H.api.onDisconnectSet(path('status'), 'closed').catch(() => { }); H.api.onDisconnectSet(path('away'), true).catch(() => { }); }
    else H.armed = null;   // 직접 닫아 둔 문에는 걸 게 없다(다시 열 때 건다)
  }
  if (H.cafe.away) H.api.update(path(), { status: 'open', away: null }).catch(() => { });
}

// ⏹ 모두 끝내기: 하고 있는 판을 한꺼번에 끝내고(점수에 안 넣음 — 학생 화면에 "선생님이 이 판을 끝냈어요"), 열려 있는 방도 닫는다. 모두 대기실로 돌아온다
async function endAll() {
  const live = Object.entries(tables()).filter(e => e[1] && e[1].s && e[1].s.win == null);
  if (!(await ask('하고 있는 판 ' + live.length + '곳을 모두 끝낼까요?\n점수에는 넣지 않고, 학생들은 대기실로 돌아가요. 열려 있는 방도 닫혀요.'))) return;
  const up = {}; for (const g of Object.keys(GAMES)) up['q/' + g + '/r'] = null;
  for (const [tid, t] of live) { up['tables/' + tid + '/s/win'] = -1; up['tables/' + tid + '/s/why'] = 'host'; }
  try { await H.api.update(path(), up); toast('모두 끝냈어요'); } catch (e) { console.warn('[endAll]', e); toast('끝내지 못했어요. 다시 눌러 봐요'); }
}
// 끝난 지 20초 지난 테이블은 치운다(결과는 res 에 남아 있다)
function sweep() {
  const now = H.api.now(), up = {};
  const ps = (H.cafe && H.cafe.players) || {};
  for (const [tid, t] of Object.entries(tables())) {
    if (t && t.s && t.s.win != null && now - (t.s.ta || t.at) > 20000 && (t.md !== 'class' || t.s.why === 'host')) up['tables/' + tid] = null;   // 단체전 결과 화면은 선생님이 닫을 때까지 둔다
    // 주인 없는 봇 판(「봇과 하기」를 여러 번 눌러 생긴 판 · 새로 고침으로 버려진 판)도 치운다: 그 학생이 지금 그 테이블에 앉아 있지 않거나, 접속이 끊긴 지 2분이 넘었을 때
    else if (t && t.md === 'bot' && now - (t.at || 0) > 15000) { const p = ps[Object.keys(t.u || {})[0]]; if (!p || p.tb !== tid || (!p.on && now - ((t.s && t.s.ta) || t.at || 0) > 120000)) up['tables/' + tid] = null; }
  }
  if (Object.keys(up).length) H.api.update(path(), up).catch(() => { });
}

/* ---------- 화면 ---------- */
function draw() {
  if (H.cafe.party) return drawParty();
  H.pv = null; clearInterval(H.ptick); H.ptick = 0;
  const cls = Object.entries(tables()).find(e => e[1] && e[1].md === 'class' && e[1].s && e[1].u);
  if (cls) return drawClass(cls[0], cls[1]);
  H.cv = null; clearInterval(H.ctick); H.ctick = 0;
  const c = cfg(), isOpen = H.cafe.status === 'open';
  const url = location.origin + location.pathname.replace(/[^/]*$/, '') + 'index.html?c=' + H.code + (H.api.fbParam ? '&fb=' + encodeURIComponent(H.api.fbParam) : '') + demoQ();
  if (!H.qr || H.qrUrl !== url) {   // QR 은 한 번만 만든다(수가 놓일 때마다 화면을 다시 그리므로)
    H.qr = h('div', { class: 'qr' }); H.qrUrl = url;
    try { new window.QRCode(H.qr, { text: url, width: 220, height: 220, correctLevel: window.QRCode.CorrectLevel.M }); } catch (e) { H.qr.textContent = '번호로 들어와요'; }
  }
  const qr = H.qr;

  const side = h('aside', { class: 'h-side' },
    h('section', { class: 'panel join' }, h('div', { class: 'join-top' }, '🎟️ 카페 번호'), h('div', { class: 'bigcode' }, [...String(H.code)].map(d => h('b', {}, d))), h('div', { class: 'qr-frame' }, qr),
      h('p', { class: 'hint' }, isOpen ? 'QR을 찍거나 번호를 넣고 들어와요' : '🌙 지금은 문을 닫았어요')),
    h('section', { class: 'panel' }, h('h3', {}, '진행 방식'),
      h('div', { class: 'chips' }, Object.entries(MODES).map(([k, n]) => h('button', { class: 'chip hmode' + (c.mode === k ? ' on' : ''), onclick: () => setMode(k) }, h('i', {}, { free: '🎲', league: '🏆', team: '🤝' }[k] || ''), n))),
      h('p', { class: 'hint' }, c.mode === 'free' ? '학생이 방을 만들면 친구들이 골라 들어가요. 모두 「준비 완료」를 누르면 시작해요.' : c.mode === 'league' ? '라운드마다 덜 만난 친구끼리 짝을 지어 줘요.' : '팀을 나누고, 라운드마다 다른 팀 친구와 겨뤄요. 팀원이 딴 승점을 더해요.'),
      c.mode === 'team' ? h('div', { class: 'row' }, h('span', {}, '팀 수'), [2, 3, 4].map(n => h('button', { class: 'chip sm' + (c.teamN === n ? ' on' : ''), onclick: () => H.api.update(path('cfg'), { teamN: n }) }, n)), h('button', { class: 'btn small', onclick: makeTeams }, '🎲 팀 나누기')) : null,
      c.mode !== 'free' ? h('div', { class: 'gpick' }, Object.values(GAMES).map(g => h('button', { class: 'gpick-b g-' + g.id + (c.game === g.id ? ' on' : ''), type: 'button', onclick: () => H.api.update(path('cfg'), { game: g.id }) }, boxArt(g), h('span', {}, g.name)))) : null,
      c.mode !== 'free' ? h('button', { class: 'btn gold big wide', disabled: !isOpen, onclick: startRound }, '▶ ' + ((H.cafe.rd || 0) + 1) + '라운드 시작 (' + GAMES[c.game].name + ')') : null),
    h('section', { class: 'panel' }, h('h3', {}, '🏫 학급 단체전'), h('p', { class: 'hint' }, '반 전체가 이 화면(TV)을 보며 하는 게임이에요. 이 화면에서도, 자기 아이패드에서도 조작할 수 있어요. (이 다섯 게임은 학생들이 방을 만들어 몇 명이 따로 할 수도 있어요.)'),
      h('div', { class: 'row' }, h('button', { class: 'btn gold', disabled: !isOpen, onclick: setupYut }, '🎋 윷놀이'), h('button', { class: 'btn gold', disabled: !isOpen, onclick: setupBingo }, '🔤 주제 빙고'), h('button', { class: 'btn gold', disabled: !isOpen, onclick: setupSeven }, '🃏 플립 7'), h('button', { class: 'btn gold', disabled: !isOpen, onclick: setupSix }, '🐮 젝스님트'), h('button', { class: 'btn gold', disabled: !isOpen, onclick: setupMask }, '🎭 에메랄드 스컬')),
      h('p', { class: 'hint' }, '테이블 게임도 반 전체가 팀으로 나눠 이 화면 한 판에서 겨룰 수 있어요. 차례인 팀은 팀원 누구나 자기 아이패드로 둬요.'),
      h('button', { class: 'btn gold wide', disabled: !isOpen, onclick: setupClass }, '🏫 테이블 게임 단체전')),
    h('section', { class: 'panel' }, h('h3', {}, '📝 문제 범위'), h('p', { class: 'hint' }, '부루마블에서 건물을 짓거나 통행료를 깎을 때 푸는 문제예요.'),
      h('p', {}, h('b', {}, H.cafe.qlabel || '기본 문제(두 자리 × 한 자리)'), H.cafe.qs ? ' · ' + Object.keys(H.cafe.qs).length + '문제' : ''),
      h('button', { class: 'btn small', onclick: pickQs }, '문제 고르기')),
    h('section', { class: 'panel' }, h('h3', {}, '🚪 내가 없을 때'),
      h('div', { class: 'chips' }, [[false, '🔒 문 닫기'], [true, '🔓 열어 두기']].map(([v, n]) => h('button', { class: 'chip hmode' + (!!c.stay === v ? ' on' : ''), onclick: () => H.api.update(path('cfg'), { stay: v || null, pass: v || null }) }, n))),
      // 🎟️ 자율 카페는 기본으로 '이용권 있어야'(체크보드 MKL 상점의 ☕ 보드게임 카페 이용권 — 선생님이 승인한 게임·시간만)
      c.stay ? h('div', { class: 'chips' }, [[true, '🎟️ 이용권 있어야'], [false, '🙌 누구나']].map(([v, n]) => h('button', { class: 'chip hmode' + (!!c.pass === v ? ' on' : ''), onclick: () => H.api.update(path('cfg'), { pass: v || null }) }, n))) : null,
      c.stay && c.pass ? h('p', { class: 'hint' }, '🎟️ 체크보드에서 승인한 이용권이 있는 학생만, 이용권에 적힌 게임을 적힌 시간에 할 수 있어요. 학생은 체크보드 이름과 비밀번호로 본인 확인을 해요. (자유 매칭일 때만 — 내가 수업에서 쓸 때는 「누구나」로 바꿔요.)') : null,
      h('p', { class: 'hint' }, c.stay ? '자율 카페: 이 화면을 꺼도 문이 열려 있어요. 학생끼리 자유 매칭과 봇전을 할 수 있어요(리그전·팀전은 이 화면이 있어야 해요). 끝낼 때 「문 닫기」를 눌러요.' : '이 화면을 끄면(또는 인터넷이 끊기면) 카페 문이 저절로 닫혀요. 하던 판은 끝까지 하고, 새 판은 못 시작해요. 다시 켜면 문이 열려요.')),
    h('section', { class: 'panel' }, h('h3', {}, '한 수 시간'),
      h('div', { class: 'chips' }, [10, 20, 30].map(n => h('button', { class: 'chip sm' + (c.sec === n ? ' on' : ''), onclick: () => H.api.update(path('cfg'), { sec: n }) }, n + '초'))),
      h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: resetScores }, '🧹 점수 지우기'),
        h('button', { class: 'btn small', onclick: () => { H.armed = null; H.api.onDisconnectCancel(path('status')).catch(() => { }); H.api.onDisconnectCancel(path('away')).catch(() => { }); H.api.update(path(), { status: isOpen ? 'closed' : 'open', away: null }); } }, isOpen ? '🌙 문 닫기' : '☀️ 문 열기'),
        h('button', { class: 'btn small', onclick: newCafe }, '새 카페'))));

  const live = Object.entries(tables()).filter(e => e[1] && e[1].s).sort((a, b) => a[1].at - b[1].at);
  const playing = live.filter(e => e[1].s.win == null).length, on = Object.values(players()).filter(p => p.on).length;
  const roomN = Object.values(H.cafe.q || {}).reduce((a, q) => a + Object.keys((q && q.r) || {}).length, 0);
  const mid = h('section', { class: 'h-live' }, h('h3', {}, '🎮 지금 테이블 ', h('b', {}, playing), '곳', roomN ? h('small', {}, ' · 친구를 기다리는 방 ' + roomN + '개') : null,
    playing || roomN ? h('button', { class: 'btn small h-endall', type: 'button', onclick: endAll }, '⏹ 모두 끝내기') : null),
    live.length ? h('div', { class: 'tgrid' }, live.map(([tid, t]) => tableCard(tid, t)))
      : h('div', { class: 'h-empty' }, h('div', { class: 'h-empty-art' }, ['four', 'dobble', 'marble'].map(g => h('img', { src: 'img/box/' + g + '.svg?v=2', alt: '' }))),
        h('p', {}, c.mode === 'free' ? '학생들이 방에서 게임을 시작하면 여기에 테이블이 생겨요.' : '「라운드 시작」을 누르면 테이블이 차려져요.')));
  const top = h('header', { class: 'bar hbar' }, h('h1', { class: 'bar-t' }, '☕ 보드게임 카페', h('small', {}, ' 진행 화면')),
    h('span', { class: 'hstat' + (isOpen ? ' ok' : '') }, isOpen ? '☀️ 문 열림' : '🌙 문 닫힘'), h('span', { class: 'hstat' }, MODES[c.mode] + ((H.cafe.rd || 0) && c.mode !== 'free' ? ' · ' + H.cafe.rd + 'R' : '')),
    h('span', { class: 'hstat' }, '👋 ', h('b', {}, on), '명'), h('span', { class: 'hstat' }, '🎮 ', h('b', {}, playing), '곳'), h('span', { class: 'bar-code' }, h('small', {}, '카페'), H.code),
    H.api.demo ? null : H.api.user.anon ? h('button', { class: 'hstat hacct', type: 'button', title: '구글 계정을 연결하면 다른 기기에서도 이 카페를 이어서 진행할 수 있어요', onclick: linkNow }, h('i', { class: 'g-ico' }, 'G'), ' 계정 연결')
      : h('button', { class: 'hstat hacct', type: 'button', title: H.api.user.email + ' · 누르면 로그아웃', onclick: logout }, '👤 ' + (H.api.user.name || H.api.user.email)));
  clear(app).append(top, h('main', { class: 'host' }, side, mid, h('aside', { class: 'h-right' }, c.mode === 'team' ? teamPanel() : null, rankPanel(), peoplePanel())));
}

// 게임 상자 그림(다 같이 하는 게임 다섯 가지는 그림 대신 이모지)
const boxArt = G => h('img', { src: 'img/box/' + G.id + '.svg?v=4', alt: '' });   // 다 같이 하는 게임 다섯도 그림이 있다(2026-12-24 — 그림이 없어 들어가기 화면에서 깨져 보였다)

/* ---------- 🏫 학급 단체전(테이블 게임): 반 전체가 팀으로 나눠 이 화면(TV) 한 판에서. 자리 = 팀, 차례인 팀은 팀원 누구나 자기 아이패드로 둔다 ---------- */
function setupClass() {
  const list = Object.values(GAMES).filter(g => !g.party), ids = onIds(), o = { g: 'four', n: 2 }, box = h('div', { class: 'hp' });
  const range = () => { const G = GAMES[o.g], lo = G.min, hi = Math.min(G.max, 6, Math.max(G.min, ids.length)); return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i); };
  function paint() {
    const r = range(); if (!r.includes(o.n)) o.n = r[0];
    clear(box).append(h('p', {}, '반 전체가 팀으로 나눠 한 판을 해요. 같은 팀은 같은 화면(패)을 보고, 차례가 오면 팀원 누구나 둘 수 있어요. 점수는 순위표에 넣지 않아요.'),
      h('h4', {}, '게임'), h('div', { class: 'gpick' }, list.map(g => h('button', { class: 'gpick-b g-' + g.id + (o.g === g.id ? ' on' : ''), type: 'button', onclick: () => { o.g = g.id; paint(); } }, boxArt(g), h('span', {}, g.name)))),
      h('h4', {}, '팀 수'), h('div', { class: 'chips' }, r.map(n => h('button', { class: 'chip sm' + (o.n === n ? ' on' : ''), type: 'button', onclick: () => { o.n = n; paint(); } }, n + '팀'))),
      h('p', { class: 'hint' }, '지금 들어온 학생 ' + ids.length + '명 → 한 팀에 ' + (ids.length ? Math.floor(ids.length / o.n) + '~' + Math.ceil(ids.length / o.n) : 0) + '명. ' + (ids.length < o.n ? '학생이 팀 수보다 적어서 시작할 수 없어요.' : '「팀 나누기」로 나눈 팀이 있고 팀 수가 같으면 그 팀 그대로, 아니면 새로 섞어요.')));
  }
  paint();
  modal('🏫 테이블 게임 단체전', box, [{ label: '닫기' }, { label: '▶ 시작', kind: 'pri', fn: () => startClass(o.g, o.n) }]);
}
async function startClass(g, n) {
  const ids = onIds(); if (ids.length < n) return toast('학생이 팀 수보다 적어요');
  const { up } = teamUp(n, false), tOf = u => (up['players/' + u + '/t'] != null ? up['players/' + u + '/t'] : players()[u].t), teams = Array.from({ length: n }, () => []);
  ids.forEach(u => teams[tOf(u)].push(u));
  if (teams.some(t => !t.length)) return toast('팀을 다시 나눠야 해요. 한 번 더 눌러 봐요');
  try {
    // 하던 판·열린 방은 닫고(점수에 안 넣음) 모두 이 테이블로 부른다
    for (const [tid, t] of Object.entries(tables())) if (t && t.s && t.s.win == null) { up['tables/' + tid + '/s/win'] = -1; up['tables/' + tid + '/s/why'] = 'host'; }
    for (const k of Object.keys(GAMES)) up['q/' + k + '/r'] = null;
    const tid = await openClassTable(H.api, H.code, g, teams);
    for (const u of ids) up['q/' + g + '/m/' + u] = tid;
    await H.api.update(path(), up);
  } catch (e) { console.warn('[class]', e); toast('시작하지 못했어요. 다시 눌러 봐요'); }
}
function drawClass(tid, t) {
  const G = GAMES[t.g], R = G.rules, s = t.s, names = Object.values(t.nm || {}), n = names.length, over = s.win != null, turn = R.turn(s), now = H.api.now(), sec = secFor(H.cafe, t.g, s);
  if (!H.cv || H.cvTid !== tid) {   // 판 화면은 한 번만 만든다. TV 는 구경하는 자리(-1)라 숨긴 패는 안 보인다
    H.cvTid = tid; H.cv = VIEWS[t.g]({ onMove: mv => { const x = tables()[tid]; if (x && x.s) play(H.api, H.code, tid, t.g, Math.max(0, GAMES[t.g].rules.turn(x.s)), mv).catch(() => { }); }, onLeave: () => { } });
    const plate = i => { const info = h('small'), mem = h('span', { class: 'cl-mem' }); return { i, info, mem, el: h('div', { class: 'plate', style: { '--sc': SEATC[i % SEATC.length] } }, h('i', { class: 'dot' }), h('b', {}, names[i]), info, mem) }; };
    const E = H.ce = { plates: names.map((_, i) => plate(i)), msg: h('div', { class: 'tmsg', 'aria-live': 'polite' }), sec: h('b', { class: 'clock-n' }, ''), bar: h('i'), ctl: h('div', { class: 'cl-ctl' }) }, half = Math.ceil(n / 2);
    clear(app).append(h('main', { class: 'tbl cl-host g-' + t.g + ' n' + n },
      h('header', { class: 'tbar' }, h('b', { class: 'tbar-t' }, '☕ ', h('span', {}, '보드게임 카페')), h('span', { class: 'tbar-g' }, G.icon + ' ' + G.name, h('small', {}, ' · 학급 단체전 · ' + n + '팀')), E.msg,
        h('div', { class: 'tclock' }, '⏱ ', E.sec, h('div', { class: 'clock-bar' }, E.bar)), E.ctl),
      h('div', { class: 'rail left' }, E.plates.slice(0, half).map(p => p.el)), h('div', { class: 'felt' }, H.cv.el), h('div', { class: 'rail right' }, E.plates.slice(half).map(p => p.el))));
    clearInterval(H.ctick); H.ctick = setInterval(() => { const x = tables()[H.cvTid]; if (x && x.s && H.ce) clock(x); }, 500);
  }
  const E = H.ce, pts = over ? names.map((_, i) => myPts(s, i)) : null, top = over ? Math.max(...pts) : 0, flat = over && pts.every(v => v === pts[0]);
  H.cv.update(s, { canPlay: false, seat: -1, names, colors: SEATC, qs: H.cafe.qs || null, now, sec });
  E.plates.forEach(p => { p.el.classList.toggle('on', over ? !flat && pts[p.i] === top : turn === p.i); p.info.textContent = R.info(s, p.i); p.mem.textContent = Object.keys(t.u).filter(u => t.u[u] === p.i).map(u => (players()[u] || {}).n || '').filter(Boolean).join(' · '); });
  E.msg.textContent = over ? (s.why === 'host' ? '✋ 끝냈어요' : flat ? '🤝 비겼어요!' : '🏆 ' + names.filter((_, i) => pts[i] === top).join(', ') + ' 승리!') : turn >= 0 ? names[turn] + ' 차례예요' : '모두 함께!';
  E.msg.className = 'tmsg' + (over ? ' mine' : '');
  const btn = (txt, fn, cls) => h('button', { class: 'btn small ' + (cls || ''), type: 'button', onclick: fn }, txt);
  clear(E.ctl).append(...(over ? [btn('🔁 한 판 더', async () => { const teams = names.map((_, i) => Object.keys(t.u).filter(u => t.u[u] === i)); await H.api.remove(path('tables/' + tid)); const up = {}, nt = await openClassTable(H.api, H.code, t.g, teams); teams.flat().forEach(u => { up['q/' + t.g + '/m/' + u] = nt; }); H.api.update(path(), up); }, 'gold'), btn('✖ 카페로', () => H.api.remove(path('tables/' + tid)), 'red')]
    : [btn('🤖 대신 두기', () => { const mv = turn >= 0 ? R.auto(s, turn) : R.tick && R.tick(s, now + 1e7, 1); if (mv != null) play(H.api, H.code, tid, t.g, Math.max(0, turn), mv).catch(() => { }); }),
      btn('✖ 끝내기', async () => { if (await ask('이 단체전을 끝낼까요?')) endTable(H.api, H.code, tid, -1, s.n, 'host'); }, 'red')]));
  clock(t);
  function clock(x) { const st = x.s, left = (st.ta || 0) + secFor(H.cafe, x.g, st) * 1000 - H.api.now(); if (st.win != null) { E.sec.textContent = '끝'; E.bar.style.width = '0%'; return; } E.sec.textContent = Math.max(0, Math.ceil((H.api.now() < st.ta ? st.ta - H.api.now() : left) / 1000)); E.bar.style.width = Math.max(0, Math.min(100, left / (secFor(H.cafe, x.g, st) * 10))) + '%'; }
}

function tableCard(tid, t) {
  const s = t.s, G = GAMES[t.g], R = G.rules, over = s.win != null, names = Object.values(t.nm || {}), turn = R.turn(s);
  const pts = over ? names.map((_, i) => myPts(s, i)) : [], top = Math.max(0, ...pts), flat = over && pts.every(v => v === pts[0]);
  return h('div', { class: 'tcard2' + (over ? ' over' : '') },
    h('div', { class: 'tc-art g-' + t.g }, boxArt(G), h('b', {}, G.name), t.md === 'bot' ? h('em', {}, '🤖 봇전') : t.rd ? h('em', {}, t.rd + 'R') : null),
    h('div', { class: 'tnames' }, names.map((n, i) => h('span', { class: 'tn' + (!over && turn === i ? ' on' : '') + (over && !flat && pts[i] === top ? ' won' : '') }, h('i', { class: 'stone', style: { background: SEATC[i % SEATC.length] } }), n, h('small', {}, R.info(s, i))))),
    MINI[t.g] ? MINI[t.g](s) : null,
    over ? h('small', {}, s.why === 'host' ? '✋ 선생님이 끝냄' : flat ? '🤝 비김' : '🏆 ' + names.filter((_, i) => pts[i] === top).join(', ') + ' 승')
      : h('button', { class: 'x', title: '이 판 끝내기', onclick: async () => { if (await ask(names.join(' : ') + '\n이 판을 끝낼까요? (점수에 넣지 않아요)')) endTable(H.api, H.code, tid, -1, s.n, 'host'); } }, '✕ 끝내기'));
}

function rankPanel() {
  const rows = board(rank(H.cafe.res), players());
  return h('section', { class: 'panel' }, h('h3', {}, '🏆 순위표'),
    rows.some(r => r.n) ? h('table', { class: 'rank' }, h('thead', {}, h('tr', {}, ['', '이름', '승', '무', '패', '승점'].map(t => h('th', {}, t)))),
      h('tbody', {}, rows.map((r, i) => h('tr', { class: r.n && i < 3 ? 'top' + (i + 1) : '' }, h('td', { class: 'no' }, r.n && i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1), h('td', { class: 'nm' }, r.name), h('td', {}, r.w), h('td', {}, r.d), h('td', {}, r.l), h('td', { class: 'pt' }, r.pt)))))
      : h('p', { class: 'hint' }, '아직 끝난 판이 없어요. 승 3점 · 무 1점'));
}
function teamPanel() {
  const c = cfg(), rows = teamBoard(H.cafe.res, players(), c.teamN).sort((a, b) => b.pt - a.pt);
  return h('section', { class: 'panel' }, h('h3', {}, '🚩 팀 점수'), h('div', { class: 'teams' }, rows.map(r => h('div', { class: 'tcard', style: { '--tc': teamColor(r.t, c.teamN) } }, h('b', {}, (r.t + 1) + '팀 (' + r.mem + '명)'), h('span', { class: 'tpt' }, r.pt + '점'), h('small', {}, r.w + '승 ' + r.d + '무 ' + r.l + '패')))));
}
function peoplePanel() {
  const c = cfg(), list = Object.entries(players()).sort((a, b) => String(a[1].n).localeCompare(String(b[1].n), 'ko'));
  const waiting = new Set(Object.values((H.cafe.q) || {}).flatMap(q => Object.values((q && q.r) || {}).flatMap(r => Object.keys((r && r.u) || {}))));   // 방에서 친구를 기다리는 학생
  return h('section', { class: 'panel' }, h('h3', {}, '👋 들어온 학생 ' + list.filter(e => e[1].on).length + '명'),
    h('div', { class: 'chips' }, list.map(([u, p]) => h('span', { class: 'fchip' + (p.on ? '' : ' off'), style: c.mode === 'team' && p.t != null ? { '--tc': teamColor(p.t, c.teamN) } : null },
      (p.tb ? '🎮 ' : waiting.has(u) ? '⏳ ' : '') + p.n,
      h('button', { class: 'x', title: '내보내기', onclick: async () => { if (await ask(p.n + ' 학생을 내보낼까요?')) kick(u); } }, '✕')))),
    h('p', { class: 'hint' }, '🎮 게임 중 · ⏳ 상대 찾는 중 · 흐린 이름은 접속이 끊긴 학생'));
}

/* ---------- 진행 ---------- */
async function setMode(mode) {
  if (mode === cfg().mode) return;
  // 모드를 바꾸면 기다리던 줄은 비운다(진행 중인 판은 그대로 끝까지)
  const up = { 'cfg/mode': mode, rd: null }; for (const g of Object.keys(GAMES)) up['q/' + g + '/r'] = null;
  await H.api.update(path(), up);
  if (mode === 'team' && !Object.values(players()).some(p => p.t != null)) makeTeams();
}

function makeTeams() {
  const c = cfg(), ids = shuffle(Object.keys(players()).filter(u => players()[u].on)), up = {};
  for (const u of Object.keys(players())) up['players/' + u + '/t'] = null;
  ids.forEach((u, i) => { up['players/' + u + '/t'] = i % c.teamN; });
  H.api.update(path(), up).then(() => toast('🎲 ' + c.teamN + '팀으로 나눴어요'));
}

// 지금 쉬고 있는(접속 중 · 게임 안 하는) 학생끼리 짝을 지어 테이블을 연다
async function startRound() {
  if (H.busy) return; H.busy = true;
  try {
    const c = cfg(), ps = players(), g = c.game, team = c.mode === 'team';
    const ids = Object.keys(ps).filter(u => ps[u].on && !ps[u].tb && (!team || ps[u].t != null));
    const { groups, rest } = groupUp(ids, H.cafe.res, GAMES[g], team ? u => ps[u].t : null);
    if (!groups.length) return toast(team ? '겨룰 다른 팀 친구가 없어요. 팀을 나눴는지 확인해요.' : GAMES[g].name + '은(는) ' + peopleText(GAMES[g]) + '이 필요해요. 쉬고 있는 학생이 모자라요.');
    const rd = (H.cafe.rd || 0) + 1, up = { rd };
    for (const grp of groups) {
      const tid = newId();
      await openTable(H.api, H.code, g, grp, grp.map(u => ps[u].n), { tid, md: c.mode, rd });
      for (const u of grp) up['q/' + g + '/m/' + u] = tid;
    }
    await H.api.update(path(), up);
    toast(rd + '라운드: ' + groups.length + '판 시작!' + (rest.length ? ' 이번에 쉬는 친구: ' + rest.map(u => ps[u].n).join(', ') : ''), 5000);
  } finally { H.busy = false; }
}

async function resetScores() { if (await ask('순위표의 점수를 모두 지울까요?')) H.api.update(path(), { res: null, rd: null }); }
function kick(u) {
  const up = { ['players/' + u]: null }; for (const g of Object.keys(GAMES)) up['q/' + g + '/m/' + u] = null;
  H.api.update(path(), up);
}
async function newCafe() {
  if (!(await ask('지금 카페를 지우고 새 번호로 열까요?\n학생들은 새 번호로 다시 들어와야 해요.'))) return;
  if (H.off) { H.off(); H.off = null; }
  clearInterval(H.sweep);
  await H.api.remove(path()); store('bc_host', null); if (!H.api.user.anon) H.api.remove('owner/' + H.api.uid).catch(() => { }); welcome();
}

/* ---------- 문제 범위(원리 원정대 엔진 · 골든벨 · 어휘 · 상식 — relay 와 같은 bank.js) ---------- */
function pickQs() {
  const st = { sub: 'math', grade: 5, sel: new Set(), units: [], msg: '불러오는 중…' }, box = h('div', { class: 'qpick' });
  const load = async () => { st.units = []; st.msg = '불러오는 중…'; paint(); try { st.units = await listUnits(st.sub, st.grade); st.msg = st.units.length ? '' : '이 범위에는 문제가 없어요.'; } catch (e) { st.msg = '문제를 불러오지 못했어요. 인터넷을 확인해요.'; } paint(); };
  function paint() {
    const S = SUBJECTS.filter(x => x.id !== 'my'), cur = S.find(x => x.id === st.sub);
    clear(box).append(h('div', { class: 'chips' }, S.map(x => h('button', { class: 'chip sm' + (st.sub === x.id ? ' on' : ''), onclick: () => { st.sub = x.id; if (x.grades.length && !x.grades.includes(st.grade)) st.grade = x.grades[0]; load(); } }, x.icon + ' ' + x.name))),
      cur.grades.length ? h('div', { class: 'chips' }, cur.grades.map(g => h('button', { class: 'chip sm' + (st.grade === g ? ' on' : ''), onclick: () => { st.grade = g; load(); } }, g + '학년'))) : h('span'),
      h('p', { class: 'hint' }, st.msg || '단원을 눌러 고르면(여러 개 가능) 60문제를 섞어 담아요. 고른 단원: ' + st.sel.size + '개'),
      h('div', { class: 'chips qunits' }, st.units.map(u => h('button', { class: 'chip sm' + (st.sel.has(u.id) ? ' on' : ''), onclick: () => { st.sel.has(u.id) ? st.sel.delete(u.id) : st.sel.add(u.id); paint(); } }, (typeof u.term === 'number' ? u.term + '학기 ' : '') + u.name))));
  }
  const names = () => { const all = new Map(st.units.map(u => [u.id, u.name])); return [...st.sel].map(id => all.get(id) || '').filter(Boolean); };
  modal('📝 문제 범위 고르기', box, [{ label: '기본 문제로(곱셈)', fn: () => H.api.update(path(), { qs: null, qlabel: null }) }, { label: '닫기' },
    { label: '이 범위로 담기', kind: 'pri', fn: async () => {
      if (!st.sel.size) return toast('단원을 하나 이상 골라요');
      const label = names().slice(0, 3).join(', ') + (st.sel.size > 3 ? ' 외 ' + (st.sel.size - 3) : '');
      try { const qs = await buildQs([...st.sel], 60); if (!qs.length) return toast('문제를 만들지 못했어요'); await H.api.update(path(), { qs, qlabel: label }); toast('📝 ' + qs.length + '문제를 담았어요'); } catch (e) { console.warn(e); toast('문제를 담지 못했어요'); }
    } }]);
  load();
}


/* ---------- 🎉 다 같이 하는 게임(윷놀이 · 주제 빙고 · 플립 7 · 젝스님트 · 에메랄드 스컬) — cafe/{code}/party. 이 화면(TV)이 공용 판이자 심판이다 ---------- */
const onIds = () => Object.keys(players()).filter(u => players()[u].on).sort((a, b) => String(players()[a].n).localeCompare(String(players()[b].n), 'ko'));
// 팀 나누기(아직 안 나눴거나 팀 수가 다르면 새로) → { 업데이트할 값, 팀별 인원 }
function teamUp(n, fresh) {
  const ids = onIds(), up = {}, ok = !fresh && ids.length && ids.every(u => players()[u].t != null && players()[u].t < n) && new Set(ids.map(u => players()[u].t)).size === Math.min(n, ids.length);
  if (!ok) { for (const u of Object.keys(players())) up['players/' + u + '/t'] = null; shuffle(ids).forEach((u, i) => { up['players/' + u + '/t'] = i % n; }); up['cfg/teamN'] = n; }
  const units = {}; for (let t = 0; t < n; t++) units['t' + t] = { n: (t + 1) + '팀', i: t };
  return { up, units };
}
const pick = (label, list, get, set) => h('div', { class: 'row' }, h('span', {}, label), list.map(([v, t]) => { const b = h('button', { class: 'chip sm' + (get() === v ? ' on' : ''), type: 'button', onclick: () => { set(v); [...b.parentNode.querySelectorAll('.chip')].forEach(x => x.classList.toggle('on', x === b)); } }, t); return b; }));
function setupYut() {
  const o = { n: Math.min(4, Math.max(2, cfg().teamN || 2)), k: 4, fresh: false };
  modal('🎋 윷놀이 시작하기', h('div', { class: 'hp' }, h('p', {}, '반을 팀으로 나눠서 해요. 차례인 팀은 자기 아이패드에서, 또는 앞에 나와 이 화면에서 윷을 던지고 말을 골라요.'),
    pick('팀 수', [[2, '2팀'], [3, '3팀'], [4, '4팀']], () => o.n, v => { o.n = v; }), pick('말 수', [[2, '2개(빨리)'], [3, '3개'], [4, '4개']], () => o.k, v => { o.k = v; }),
    pick('팀', [[false, '지금 팀 그대로'], [true, '새로 섞기']], () => o.fresh, v => { o.fresh = v; })),
    [{ label: '🎋 시작', kind: 'gold', fn: () => { const t = teamUp(o.n, o.fresh); H.api.update(path(), Object.assign(t.up, { party: { g: 'yut', at: H.api.now(), units: t.units, s: Y.init(o.n, o.k) } })).catch(() => toast('시작하지 못했어요 — 보안 규칙을 새로 게시했는지 확인해요')); } }, { label: '취소' }]);
}
function setupBingo() {
  const o = { topic: B.TOPICS[0], n: 4, goal: 3, fill: 180, sec: 20, mode: 'solo', teams: Math.min(4, Math.max(2, cfg().teamN || 2)) };
  const inp = h('input', { class: 'inp', value: o.topic, maxlength: '20', placeholder: '주제를 적어요 (예: 과일)' }); inp.addEventListener('input', () => { o.topic = inp.value.trim(); });
  modal('🔤 주제 빙고 시작하기', h('div', { class: 'hp' }, h('p', {}, '주제가 나오면 시간 안에 빙고판을 낱말로 채우고, 돌아가며 낱말을 불러요. 같은 낱말이 있는 판은 모두 칠해져요.'),
    h('div', { class: 'row' }, h('span', {}, '주제'), inp), h('div', { class: 'chips' }, B.TOPICS.map(t => h('button', { class: 'chip sm', type: 'button', onclick: () => { inp.value = t; o.topic = t; } }, t))),
    pick('판 크기', [[3, '3×3'], [4, '4×4'], [5, '5×5']], () => o.n, v => { o.n = v; }), pick('이기는 줄 수', [[1, '1줄'], [2, '2줄'], [3, '3줄'], [5, '5줄']], () => o.goal, v => { o.goal = v; }),
    pick('채우는 시간', [[120, '2분'], [180, '3분'], [300, '5분']], () => o.fill, v => { o.fill = v; }), pick('부르는 시간', [[15, '15초'], [20, '20초'], [30, '30초']], () => o.sec, v => { o.sec = v; }),
    pick('참가', [['solo', '한 사람씩'], ['team', '팀으로']], () => o.mode, v => { o.mode = v; }), pick('팀 수(팀으로 할 때)', [[2, '2팀'], [3, '3팀'], [4, '4팀']], () => o.teams, v => { o.teams = v; })),
    [{ label: '🔤 시작', kind: 'gold', fn: () => {
      if (!o.topic) return toast('주제를 적어 주세요');
      let up = {}, units = {};
      if (o.mode === 'team') { const t = teamUp(o.teams, false); up = t.up; units = t.units; } else onIds().forEach((u, i) => { units[u] = { n: players()[u].n, i }; });
      const now = H.api.now();
      H.api.update(path(), Object.assign(up, { party: { g: 'bingo', at: now, topic: o.topic, n: o.n, goal: Math.min(o.goal, o.n * 2 + 2), sec: o.sec, endAt: now + o.fill * 1000, mode: o.mode, units, s: { ph: 'fill' } } })).catch(() => toast('시작하지 못했어요 — 보안 규칙을 새로 게시했는지 확인해요'));
    } }, { label: '취소' }]);
}
function setupSeven() {
  const o = { goal: 100, sec: 20, mode: 'solo', teams: Math.min(4, Math.max(2, cfg().teamN || 2)), odds: false };
  modal('🃏 플립 7 시작하기', h('div', { class: 'hp' }, h('p', {}, '차례마다 「한 장 더」 아니면 「멈추기」. 같은 숫자가 또 나오면 꽝! 모두의 카드가 이 화면에 보여요.'),
    pick('참가', [['solo', '한 사람씩'], ['team', '팀으로']], () => o.mode, v => { o.mode = v; }), pick('팀 수(팀으로 할 때)', [[2, '2팀'], [3, '3팀'], [4, '4팀']], () => o.teams, v => { o.teams = v; }),
    pick('목표 점수', [[50, '50점(빨리)'], [100, '100점'], [200, '200점(원래 규칙)']], () => o.goal, v => { o.goal = v; }), pick('고르는 시간', [[15, '15초'], [20, '20초'], [30, '30초']], () => o.sec, v => { o.sec = v; }),
    pick('꽝 가능성 알려 주기', [[false, '끄기'], [true, '켜기(가능성 공부)']], () => o.odds, v => { o.odds = v; })),
    [{ label: '🃏 시작', kind: 'gold', fn: () => {
      let up = {}, units = {};
      if (o.mode === 'team') { const t = teamUp(o.teams, false); up = t.up; units = t.units; } else shuffle(onIds()).forEach((u, i) => { units[u] = { n: players()[u].n, i }; });
      const n = Object.keys(units).length; if (n < 2) return toast('두 명(두 팀)부터 할 수 있어요');
      const now = H.api.now();
      H.api.update(path(), Object.assign(up, { party: { g: 'seven', at: now, sec: o.sec, mode: o.mode, odds: o.odds, units, s: V.init(n, o.goal, now) } })).catch(() => toast('시작하지 못했어요 — 보안 규칙을 새로 게시했는지 확인해요'));
    } }, { label: '취소' }]);
}
// 참가 단위 만들기(한 사람씩 또는 팀) → { up, units, n }
function unitsFor(o) { let up = {}, units = {}; if (o.mode === 'team') { const t = teamUp(o.teams, false); up = t.up; units = t.units; } else shuffle(onIds()).forEach((u, i) => { units[u] = { n: players()[u].n, i }; }); return { up, units, n: Object.keys(units).length }; }
const startParty = (up, party) => H.api.update(path(), Object.assign(up, { party })).catch(() => toast('시작하지 못했어요 — 보안 규칙을 새로 게시했는지 확인해요'));
function setupSix() {
  const o = { rounds: 1, sec: 30, mode: 'solo', teams: Math.min(4, Math.max(2, cfg().teamN || 2)) };
  modal('🐮 젝스님트 시작하기', h('div', { class: 'hp' }, h('p', {}, '모두 동시에 카드 한 장을 골라요. 작은 수부터 줄에 붙이고, 여섯 번째가 되면 그 줄을 가져가요(벌점). 10명이 넘으면 줄 수를 늘려서 해요.'),
    pick('참가', [['solo', '한 사람씩'], ['team', '팀으로']], () => o.mode, v => { o.mode = v; }), pick('팀 수(팀으로 할 때)', [[2, '2팀'], [3, '3팀'], [4, '4팀']], () => o.teams, v => { o.teams = v; }),
    pick('언제 끝낼까', [[1, '1판'], [2, '2판'], [3, '3판'], [0, '원작대로(누가 벌점 66점이 될 때까지)']], () => o.rounds, v => { o.rounds = v; }), pick('고르는 시간', [[20, '20초'], [30, '30초'], [45, '45초']], () => o.sec, v => { o.sec = v; })),
    [{ label: '🐮 시작', kind: 'gold', fn: () => { const u = unitsFor(o); if (u.n < 2) return toast('두 명(두 팀)부터 할 수 있어요'); const now = H.api.now(); startParty(u.up, { g: 'six', at: now, sec: o.sec, mode: o.mode, units: u.units, s: X.init(u.n, o.rounds, now) }); } }, { label: '취소' }]);
}
function setupMask() {
  const o = { laps: 0, sec: 30, bs: 15, mode: 'solo', teams: Math.min(4, Math.max(2, cfg().teamN || 2)) };
  modal('🎭 에메랄드 스컬 시작하기', h('div', { class: 'hp' }, h('p', {}, '한 명이 주사위를 굴려 피라미드를 쌓고, 나머지는 굴리기 전에 "어떻게 끝날지" 예측해요. 틀려도 점수를 잃지 않아요.'), h('p', { class: 'hint' }, '원작대로 하면 점수 더미(한 사람에 40점)가 떨어질 때까지 해요. 사람이 많으면 오래 걸리니, 반 전체가 한 사람씩 할 때는 바퀴 수를 고르는 쪽이 좋아요.'),
    pick('참가', [['solo', '한 사람씩'], ['team', '팀으로']], () => o.mode, v => { o.mode = v; }), pick('팀 수(팀으로 할 때)', [[2, '2팀'], [3, '3팀'], [4, '4팀']], () => o.teams, v => { o.teams = v; }),
    pick('언제 끝낼까', [[0, '원작대로(점수 더미가 떨어질 때까지)'], [1, '1바퀴'], [2, '2바퀴'], [3, '3바퀴']], () => o.laps, v => { o.laps = v; }), pick('예측 시간', [[10, '10초'], [15, '15초'], [20, '20초']], () => o.bs, v => { o.bs = v; }), pick('굴리는 사람 시간', [[20, '20초'], [30, '30초'], [45, '45초']], () => o.sec, v => { o.sec = v; })),
    [{ label: '🎭 시작', kind: 'gold', fn: () => { const u = unitsFor(o); if (u.n < 2) return toast('두 명(두 팀)부터 할 수 있어요'); const now = H.api.now(); startParty(u.up, { g: 'mask', at: now, sec: o.sec, mode: o.mode, units: u.units, s: M.init(u.n, o.laps, o.bs, now) }); } }, { label: '취소' }]);
}
const maskAuto = () => ptx(x => { const a = M.auto(x); return a ? M.move(x, a.seat, a.mv, H.api.now()) : null; });
const sixAuto = () => ptx(x => { const a = X.auto(x); return a ? X.move(x, a.seat, a.mv, H.api.now()) : null; });
function sixReveal() {   // 고른 카드를 모아 한꺼번에 공개한다(안 고른 친구는 가장 작은 카드)
  const p = H.cafe.party, s = p && p.s; if (!s || s.ph !== 'pick') return;
  const t = s.cnt || 0, picks = {}; orderOf(p).forEach((k, i) => { const x = (p.pk || {})[k]; if (x && x.t === t) picks[i] = x.c; });
  ptx(x => X.reveal(x, picks, t, H.api.now())).then(() => H.api.remove(path('party/pk')).catch(() => { }));
}
const sevenAuto = () => ptx(x => { const a = V.auto(x); return a ? V.move(x, a.seat, a.mv, H.api.now()) : null; });
const ptx = fn => H.api.tx(path('party/s'), s => (s == null ? null : (fn(s) ?? undefined))).catch(() => { });
async function endParty() { if (await ask('다 같이 하는 게임을 끝내고 카페 화면으로 돌아갈까요?')) H.api.remove(path('party')); }
function bingoStartCall() {
  const p = H.cafe.party; if (!p || p.g !== 'bingo' || (p.s || {}).ph !== 'fill') return;
  const all = orderOf(p), order = all.filter(k => B.filled((p.b || {})[k], p.n) > 0);
  if (!order.length) return void toast('아직 낱말을 적은 친구가 없어요');
  H.api.update(path('party'), { endAt: H.api.now(), s: { ph: 'call', order, turn: 0, ta: H.api.now() } });
}
function bingoCall(word) {   // 지금 차례 대신 부른다(word 가 없으면 그 친구 판에서 아무거나, 없으면 넘기기)
  const p = H.cafe.party, s = p && p.s; if (!s || s.ph !== 'call') return;
  const ord = Object.values(s.order || {}), cur = ord[s.turn % ord.length], can = B.callable((p.b || {})[cur], p.n, B.calledSet(s)), w = word || can[Math.floor(Math.random() * can.length)];
  ptx(x => (w ? B.call(x, { k: 'call', w, by: Object.values(x.order || {})[x.turn % Object.values(x.order || {}).length] }, H.api.now()) : B.skip(x, cur, H.api.now())));
}
// 1초마다: 채우기 시간이 끝나면 부르기로, 부르기 시간이 끝나면 대신 부르고, 목표 줄이 나오면 끝낸다
function partyTick() {
  const p = H.cafe && H.cafe.party; if (!p) return;
  if (p.g === 'bingo') {
    const s = p.s || {}, now = H.api.now();
    if (s.ph === 'fill' && now >= p.endAt) bingoStartCall();
    else if (s.ph === 'call') {
      const ord = Object.values(s.order || {}), set = B.calledSet(s), rk = B.ranking(p.b || {}, orderOf(p), p.n, set), left = ord.some(k => B.callable((p.b || {})[k], p.n, set).length);
      if ((rk[0] && rk[0].lines >= p.goal) || !left) H.api.update(path('party/s'), { ph: 'end', rank: rk });
      else if (now > (s.ta || 0) + p.sec * 1000 + 1500 && now - (H.lastAuto || 0) > 2500) { H.lastAuto = now; bingoCall(); }
    }
  }
  if (p.g === 'seven') {   // 고르는 시간이 지나면 대신 두고, 판이 끝나면 8초 뒤 다음 판
    const s = p.s || {}, now = H.api.now(), wait = s.ph === 'rdend' ? 8000 : s.ph === 'turn' || s.ph === 'pick' ? p.sec * 1000 + 1500 : 0;
    if (wait && now > (s.ta || 0) + wait && now - (H.lastAuto || 0) > 2500) { H.lastAuto = now; sevenAuto(); }
  }
  if (p.g === 'six') {   // 모두 골랐거나 시간이 지나면 공개 · 줄 고르기 시간이 지나면 대신 고른다
    const s = p.s || {}, now = H.api.now(), ok = now - (H.lastAuto || 0) > 2500, late = now > (s.ta || 0) + p.sec * 1000 + 1500;
    if (s.ph === 'pick') { const all = orderOf(p).every((k, i) => !X.handOf(s, i).length || ((p.pk || {})[k] || {}).t === (s.cnt || 0)); if ((all || late) && ok) { H.lastAuto = now; sixReveal(); } }
    else if (s.ph === 'choose' && late && ok) { H.lastAuto = now; sixAuto(); }
  }
  if (p.g === 'mask') {   // 예측 시간이 끝나면(모두 걸었으면) 굴리고, 굴리는 사람이 가만있으면 대신 두고, 결과는 7초 뒤 다음 사람
    const s = p.s || {}, now = H.api.now(), ok = now - (H.lastAuto || 0) > 2500, el = now - (s.ta || 0);
    const go = s.ph === 'bet' ? el > s.bs * 1000 + 1000 || (M.allBet(s) && el > 1500) : s.ph === 'out' ? el > 7000 : s.ph !== 'end' && el > p.sec * 1000 + 1500;
    if (go && ok) { H.lastAuto = now; maskAuto(); }
  }
  if (H.pv) H.pv.update(H.cafe.party, { key: '', host: true, now: H.api.now() });
}
function drawParty() {
  const p = H.cafe.party, G = p.g === 'yut' ? '🎋 윷놀이' : p.g === 'seven' ? '🃏 플립 7' : p.g === 'six' ? '🐮 젝스님트' : p.g === 'mask' ? '🎭 에메랄드 스컬' : '🔤 주제 빙고', s = p.s || {};
  if (!H.pv || H.pvAt !== p.at) {   // 판 화면은 한 번만 만든다(1초마다 다시 그리니까)
    H.pvAt = p.at;
    H.pv = p.g === 'yut' ? mountYut({ onMove: mv => ptx(x => Y.move(x, x.turn, mv)) }) : p.g === 'seven' ? mountSeven({ onMove: mv => ptx(x => V.move(x, mv.k === 'next' ? 0 : V.actor(x), mv, H.api.now())) })
      : p.g === 'six' ? mountSix({ onPick: () => { }, onTake: r => ptx(x => X.move(x, x.who, { k: 'take', r }, H.api.now())) }) : p.g === 'mask' ? mountMask({ onMove: mv => ptx(x => M.move(x, x.turn, mv, H.api.now())) }) : mountBingo({});
    H.pbar = h('div', { class: 'pt-ctl' });
    const top = h('header', { class: 'bar hbar' }, h('h1', { class: 'bar-t' }, G, h('small', {}, ' 다 같이')), h('span', { class: 'hstat' }, '👋 ', h('b', {}, onIds().length), '명'), h('span', { class: 'bar-code' }, h('small', {}, '카페'), H.code));
    clear(app).append(top, h('main', { class: 'pt-host pt-' + p.g }, H.pv.el, H.pbar));
    clearInterval(H.ptick); H.ptick = setInterval(partyTick, 1000);
  }
  H.pv.update(p, { key: '', host: true, now: H.api.now() });
  const btn = (t, fn, cls) => h('button', { class: 'btn ' + (cls || ''), type: 'button', onclick: fn }, t), again = () => (p.g === 'yut' ? setupYut() : p.g === 'seven' ? setupSeven() : p.g === 'six' ? setupSix() : p.g === 'mask' ? setupMask() : setupBingo());
  clear(H.pbar).append(...(p.g === 'yut'
    ? [s.win == null ? btn('🤖 이 차례 대신 두기', () => ptx(x => { const mv = Y.auto(x, x.turn); return mv ? Y.move(x, x.turn, mv) : null; })) : btn('🎋 한 판 더', again, 'gold')]
    : p.g === 'seven' ? [s.ph === 'end' ? btn('🃏 한 판 더', again, 'gold') : btn(s.ph === 'rdend' ? '▶ 다음 판' : '🤖 이 차례 대신 하기', sevenAuto)]
    : p.g === 'six' ? [s.ph === 'end' ? btn('🐮 한 판 더', again, 'gold') : s.ph === 'pick' ? btn('📣 지금 공개하기', sixReveal) : btn('🤖 대신 줄 고르기', sixAuto)]
    : p.g === 'mask' ? [s.ph === 'end' ? btn('🎭 한 판 더', again, 'gold') : btn(s.ph === 'bet' ? '🎲 예측 마감하고 굴리기' : s.ph === 'out' ? '▶ 다음 사람' : '🤖 이 차례 대신 하기', maskAuto)]
    : [s.ph === 'fill' ? btn('⏱ 30초 더', () => H.api.update(path('party'), { endAt: Math.max(p.endAt, H.api.now()) + 30000 })) : null, s.ph === 'fill' ? btn('📣 지금 부르기 시작', bingoStartCall, 'gold') : null,
      s.ph === 'call' ? btn('🤖 이 차례 대신 부르기', () => bingoCall()) : null,
      s.ph === 'call' ? btn('✍️ 낱말 직접 부르기', async () => { const { askText } = await import('./util.js'); const w = await askText('지금 차례 친구가 말한 낱말을 적어요'); if (w) bingoCall(String(w).trim()); }) : null,
      s.ph === 'end' ? btn('🔤 한 판 더', again, 'gold') : null].filter(Boolean)), btn('✖ 끝내고 카페로', endParty, 'red'));
}
