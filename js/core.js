// ☕ 보드게임 카페 — 화면 없는 공통 로직 (학생·진행·시험이 같이 쓴다)
// 큐 매칭 · 테이블 열기 · 수 두기 · 기권 · 결과 저장 · 순위 · 라운드 짝짓기
import * as four from './games/four/rules.js';
import * as dobble from './games/dobble/rules.js';
import * as davinci from './games/davinci/rules.js';
import * as blocks from './games/blocks/rules.js';
import * as quest from './games/quest/rules.js';
import * as rummy from './games/rummy/rules.js';
import * as marble from './games/marble/rules.js';
import * as baseball from './games/baseball/rules.js';
import * as bluff from './games/bluff/rules.js';
import * as alkkagi from './games/alkkagi/rules.js';
import * as halli from './games/halli/rules.js';
import * as quoridor from './games/quoridor/rules.js';
import * as setg from './games/setg/rules.js';
import * as dixit from './games/dixit/rules.js';
import * as uno from './games/uno/rules.js';
import * as lobo from './games/lobo/rules.js';
import * as pharaoh from './games/pharaoh/rules.js';
import * as yut from './games/yut/rules.js';
import * as bingo from './games/bingo/rules.js';
import * as seven from './games/seven/rules.js';
import * as six from './games/six/rules.js';
import * as mask from './games/mask/rules.js';

// 게임 선반: 새 게임은 여기에 한 줄 + js/games/{id}/rules.js·view.js
// min~max = 한 테이블 인원 · tm = 한 수 시간 배수 · hint = 내 차례에 보이는 말
export const GAMES = {
  four: { id: 'four', cat: 'think', name: '사목', icon: '🔴', sub: '돌 4개를 먼저 이으면 승리!', min: 2, max: 2, tm: 1, hint: '내 차례! 돌을 넣을 줄을 눌러요 👇', rules: four },
  baseball: { id: 'baseball', cat: 'think math', name: '숫자 야구', icon: '⚾', sub: '친구의 비밀 숫자 3개를 스트라이크·볼로 추리해요', min: 2, max: 2, tm: 1.5, hint: '숫자판에서 숫자 3개를 골라요', rules: baseball },
  dobble: { id: 'dobble', cat: 'quick', name: '도블', icon: '🎯', sub: '두 카드에 똑같은 그림은 딱 하나. 먼저 찾아 눌러요!', min: 2, max: 6, tm: 1, hint: '내 카드에서 가운데 카드와 같은 그림을 눌러요!', rules: dobble },
  davinci: { id: 'davinci', cat: 'think', name: '다빈치 코드', icon: '🕵️', sub: '친구가 숨긴 숫자 타일을 추리해서 맞혀요', min: 2, max: 4, tm: 1.5, hint: '내 차례! 친구의 숨긴 타일을 눌러 숫자를 추리해요', rules: davinci },
  blocks: { id: 'blocks', cat: 'think', name: '블로커스', icon: '🟦', sub: '조각을 꼭짓점끼리 이어 붙여 땅을 넓혀요', min: 2, max: 4, tm: 2, hint: '내 차례! 조각을 고르고 판을 눌러 자리를 잡아요', rules: blocks },
  bluff: { id: 'bluff', cat: 'card', name: '바퀴벌레 포커', icon: '🪳', sub: '참일까 뻥일까? 표정을 읽고 벌레 카드를 떠넘겨요', min: 2, max: 6, tm: 1.5, hint: '내 차례! 가운데에서 골라요', rules: bluff },
  rummy: { id: 'rummy', cat: 'think card math', name: '루미큐브', icon: '🔢', sub: '숫자 타일로 묶음을 만들어 먼저 다 털어 내요', min: 2, max: 4, tm: 4, hint: '내 차례! 타일을 골라 묶음을 만들거나 한 장 뽑아요', rules: rummy },
  quest: { id: 'quest', cat: 'think', name: '아발론', icon: '⚔️', sub: '원탁의 기사들 속에 숨은 악의 하수인을 찾아라! 멀린과 암살자의 눈치 싸움', min: 5, max: 10, tm: 2, hint: '가운데 판에서 골라요', rules: quest },
  // 단순한 게임 둘(2026-12-23): 튕기기(물리 flick/phys.js) + 순발력. 상자 그림은 아직 이모지(emo)
  alkkagi: { id: 'alkkagi', cat: 'quick board', name: '알까기', icon: '⚪', sub: '내 알을 튕겨서 상대 알을 판 밖으로!', min: 2, max: 2, tm: 1.5, hint: '내 차례! 내 알을 뒤로 당겼다 놓아요', rules: alkkagi },
  halli: { id: 'halli', cat: 'quick card', name: '할리갈리', icon: '🔔', sub: '같은 과일이 딱 5개면 종을 쳐요!', min: 2, max: 6, tm: 0.4, hint: '내 차례! 카드를 뒤집어요', rules: halli },
  // 교사 추천 목록에서 고른 다섯(2026-12-23)
  quoridor: { id: 'quoridor', cat: 'think', name: '쿼리도', icon: '🧱', sub: '벽으로 길을 막고, 내 말을 건너편 끝까지!', min: 2, max: 2, tm: 1.5, hint: '내 차례! 말을 움직이거나 벽을 놓아요', rules: quoridor },
  dixit: { id: 'dixit', cat: 'card', name: '딕싯', icon: '🎨', sub: '그림 한 장과 힌트 한마디. 이야기꾼의 카드를 찾아요', min: 3, max: 6, tm: 1, hint: '그림과 힌트를 잘 봐요', rules: dixit },
  setg: { id: 'setg', cat: 'quick', name: '세트', icon: '🔺', sub: '모두 같거나 모두 다른 카드 세 장을 먼저 찾아요!', min: 2, max: 6, tm: 3, hint: '세트가 되는 카드 세 장을 눌러요!', rules: setg },
  uno: { id: 'uno', cat: 'card', name: '우노', icon: '🟥', sub: '색이나 숫자가 같은 카드를 내서 손을 먼저 비워요', min: 2, max: 6, tm: 1, hint: '내 차례! 카드를 내거나 한 장 뽑아요', rules: uno },
  lobo: { id: 'lobo', cat: 'card math', name: '로보 77', icon: '🤖', sub: '카드를 내며 더해요. 11의 배수와 77은 피해요!', min: 2, max: 6, tm: 1, hint: '내 차례! 카드 한 장을 내요', rules: lobo },
  pharaoh: { id: 'pharaoh', cat: 'math quick', name: '파라오 코드', icon: '🏜️', sub: '주사위 수로 식을 만들어 보물 타일을 가져가요', min: 2, max: 5, tm: 3, hint: '주사위로 식을 만들어 타일의 수를 맞혀요!', rules: pharaoh },
  // 아래 다섯은 '다 같이 하는 게임'(반 전체 · TV)과 같은 규칙·화면을 테이블에서도 쓴다(party: true — 봇전 없음, 방법은 📖 방법 창, 상자 그림 대신 이모지)
  yut: { id: 'yut', cat: 'board', name: '윷놀이', icon: '🎋', sub: '윷을 던져 내 말 2개를 먼저 들여보내요', min: 2, max: 4, tm: 1.5, hint: '내 차례! 윷을 던지고 말을 골라요', rules: yut, party: true },
  bingo: { id: 'bingo', cat: 'board', name: '주제 빙고', icon: '🔤', sub: '주제에 맞는 낱말을 채우고 돌아가며 불러요', min: 2, max: 6, tm: 1.5, hint: '내 차례! 내 판의 낱말 하나를 불러요', rules: bingo, party: true },
  seven: { id: 'seven', cat: 'card', name: '플립 7', icon: '🃏', sub: '한 장 더? 멈춰? 같은 숫자가 나오면 꽝!', min: 2, max: 6, tm: 1, hint: '내 차례! 한 장 더 받거나 멈춰요', rules: seven, party: true },
  six: { id: 'six', cat: 'card', name: '젝스님트', icon: '🐮', sub: '여섯 번째 카드가 되면 줄을 가져가요', min: 2, max: 8, tm: 1.5, hint: '카드 한 장을 골라요', rules: six, party: true },
  mask: { id: 'mask', cat: 'board', name: '에메랄드 스컬', icon: '🎭', sub: '주사위로 피라미드를 쌓고, 결과를 예측해요', min: 2, max: 6, tm: 1.5, hint: '판 아래 단추를 눌러요', rules: mask, party: true },
  marble: { id: 'marble', botMs: s => (s.mvd ? 5200 : 2600), cat: 'board', name: '부루마블', icon: '🌍', sub: '세계 수도를 돌며 땅을 사고, 문제를 맞혀 건물을 지어요 (3D)', min: 2, max: 4, tm: 1.5, hint: '내 차례! 단추를 눌러요', rules: marble },
};
export const SEATC = ['#ff6a4d', '#ffc21a', '#36d99a', '#6f8cff', '#c77dff', '#ff8fc0'];   // 자리 색
export const secOf = (cafe, g) => Math.round(cfgOf(cafe).sec * (GAMES[g].tm || 1));
export const peopleText = G => (G.min === G.max ? G.min + '명' : G.min + '~' + G.max + '명');
export const DEFAULT_CFG = { mode: 'free', game: 'four', sec: 20, teamN: 2 };   // mode: free(자유 매칭) | league(리그전) | team(팀 대 팀)
// 대기실에서 골라 보는 갈래(GAMES 의 cat — 한 게임이 여러 갈래에 들 수 있다)
export const CATS = [['all', '전체'], ['think', '🧠 머리 쓰기'], ['quick', '⚡ 빨리 찾기'], ['card', '🃏 카드'], ['math', '🔢 수·계산'], ['board', '🎲 판·주사위']];
export const MODES = { free: '자유 매칭', league: '리그전', team: '팀 대 팀' };
export const MD_NAME = Object.assign({ class: '학급 단체전', bot: '봇전' }, MODES);   // 테이블에 붙는 방식 이름
export const PT = { w: 3, d: 1, l: 0 };
const BOT_NAMES = ['콩이', '밤이', '솔이', '달이', '별이'];
// 봇전 인원: 둘이 하는 게임은 봇 1, 여럿이 하는 게임은 모두 3명(원정대는 최소 인원 5명)
export const secFor = (cafe, g, s) => { const base = secOf(cafe, g), R = GAMES[g].rules; return R.sec ? R.sec(s, base) : base; };   // 게임이 단계마다 시간을 달리 줄 때(빙고의 채우기 시간)
export const botCount = G => Math.max(G.min, Math.min(G.max, 3)) - 1;
export const READY_MS = 3000;   // 테이블이 열리고 첫 수까지 준비 시간
export const GRACE_MS = 8000;   // 시간이 지나도 안 두면(끊김·화면 꺼짐) 상대가 이기기까지 기다리는 시간

export const P = (code, p = '') => 'cafe/' + code + (p ? '/' + p : '');
export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
export const cfgOf = cafe => Object.assign({}, DEFAULT_CFG, (cafe && cafe.cfg) || {});
export const seatsOf = t => Object.entries(t.u || {}).sort((a, b) => a[1] - b[1]).map(e => e[0]);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 방(자유 매칭 · 2026-12-23 부터) ----------
   q/{g}/r/{rid} = { at, host: 방장 uid, u: { uid: { n 이름, r 준비(1/0), at } } }   방장은 늘 준비된 것으로 친다
   q/{g}/m/{uid} = tid   시작됨 → 그 테이블로 간다(리그전·팀전 라운드 배정도 같은 자리)
   먼저 「방 만들기」를 누른 사람이 방장. 다른 친구는 대기실에 보이는 방을 골라 들어가 「준비 완료」.
   모두 준비되고 사람이 꽉 차면 저절로, 덜 찼어도 min 명 이상이면 방장이 「시작」을 눌러 시작한다. 테이블은 방장 기기가 만든다.
   들어가기·준비는 transaction(기기에 미리 적용하지 않음 — 미리 적용하면 낡은 정보로 '들어간 것처럼' 보인다). 방이 없으면 null 을 돌려준다(undefined 는 서버 확인 없이 취소되므로). */
const RP = (code, g, rid) => P(code, 'q/' + g + '/r/' + rid);
export const roomUids = room => Object.entries((room && room.u) || {}).sort((a, b) => (a[1].at || 0) - (b[1].at || 0) || (a[0] < b[0] ? -1 : 1)).map(e => e[0]);
export const roomReady = (g, room) => { const us = roomUids(room); return !!room && us.length >= GAMES[g].min && us.every(u => u === room.host || room.u[u].r); };
export const roomFull = (g, room) => roomUids(room).length >= GAMES[g].max;
export async function makeRoom(api, code, g, name) {
  const rid = newId();
  await api.set(RP(code, g, rid), { at: api.now(), host: api.uid, u: { [api.uid]: { n: name || '친구', r: 1, at: api.now() } } });
  return rid;
}
// 들어갔으면 true. 방이 없어졌거나 꽉 찼으면 false
export async function joinRoom(api, code, g, rid, name) {
  let ok = false;
  await api.tx(RP(code, g, rid), room => {
    ok = false;
    if (!room || !room.host || !room.u) return null;
    if (!room.u[api.uid]) { if (Object.keys(room.u).length >= GAMES[g].max) return room; room.u[api.uid] = { n: name || '친구', r: 0, at: api.now() }; }
    ok = true; return room;
  }, false);
  return ok;
}
export const readyRoom = (api, code, g, rid, on) => api.tx(RP(code, g, rid), room => { if (!room || !room.host || !room.u) return null; if (room.u[api.uid]) room.u[api.uid].r = on ? 1 : 0; return room; }, false);
// 방장이 나가면 방이 없어진다
export const leaveRoom = (api, code, g, rid, room) => api.remove(room && room.host === api.uid ? RP(code, g, rid) : RP(code, g, rid) + '/u/' + api.uid);
// 방장 기기: 테이블을 만들고, 방을 치우면서 모두에게 테이블 번호를 알린다
export async function startRoom(api, code, g, rid, room) {
  if (!room || room.host !== api.uid || !roomReady(g, room)) return null;
  const uids = roomUids(room), tid = await openTable(api, code, g, uids, uids.map(u => room.u[u].n), { md: 'free' }), up = { ['r/' + rid]: null };
  for (const u of uids) up['m/' + u] = tid;
  await api.update(P(code, 'q/' + g), up);
  return tid;
}

/* ---------- 테이블 ----------
   tables/{tid} = { g, md(free|league|team), rd?, at, u: { uid: 자리 }, nm: [자리별 이름], s: 게임 상태 + ta(이 차례가 시작된 서버 시각) } */
export async function openTable(api, code, g, uids, names, extra = {}) {
  const nb = extra.bots || 0, total = uids.length + nb;   // 봇 자리(uid 없음): 그 판의 사람 기기가 대신 둔다
  const tid = extra.tid || newId(), order = shuffle(Array.from({ length: total }, (_, i) => i)), u = {}, nm = [], bot = [];
  order.forEach((i, seat) => { if (i < uids.length) { u[uids[i]] = seat; nm[seat] = names[i] || '친구'; } else { bot.push(seat); nm[seat] = '🤖 ' + BOT_NAMES[(i - uids.length) % BOT_NAMES.length]; } });
  const t = { g, md: extra.md || 'free', at: api.now(), u, nm, s: Object.assign(GAMES[g].rules.init(total), { ta: api.now() + READY_MS }) };
  if (bot.length) t.bot = bot.sort((a, b) => a - b);
  if (extra.rd) t.rd = extra.rd;
  await api.set(P(code, 'tables/' + tid), t);
  return tid;
}
// 🏫 학급 단체전: 반 전체가 한 테이블(TV 가 공용 판). 자리 = 팀 — 같은 팀 학생은 모두 그 자리의 화면을 보고, 차례가 오면 팀원 누구나 둔다
// teams = [[uid…], …] (자리 순서). 결과는 순위표에 넣지 않는다(자리가 사람이 아니라 팀이라서)
export async function openClassTable(api, code, g, teams) {
  const tid = newId(), u = {}; teams.forEach((us, seat) => us.forEach(x => { u[x] = seat; }));
  await api.set(P(code, 'tables/' + tid), { g, md: 'class', at: api.now(), u, nm: teams.map((_, i) => (i + 1) + '팀'), s: Object.assign(GAMES[g].rules.init(teams.length), { ta: api.now() + READY_MS }) });
  return tid;
}
// 수 두기 — 규칙에 맞을 때만 판이 바뀐다 (!s 면 null 을 돌려줘야 서버 값으로 다시 돈다)
export const play = (api, code, tid, g, seat, mv) => api.tx(P(code, 'tables/' + tid + '/s'), s => {
  if (!s) return s;
  const r = GAMES[g].rules.move(s, seat, mv, api.now()); if (!r) return;
  if (r.ta == null) r.ta = api.now();   // 규칙이 ta 를 들고 오면(모두가 차례로 내는 투표 중) 시계를 다시 돌리지 않는다
  return r;
});
// 판 끝내기(시간 초과 기권 · 진행자 중단) — 그 사이 수가 놓였으면(n 이 다르면) 아무 일도 없다
export const endTable = (api, code, tid, win, n, why) => api.tx(P(code, 'tables/' + tid + '/s'), s => {
  if (!s) return s;
  if (s.win != null || s.n !== n) return;
  return Object.assign({}, s, { win, why });
});
// 결과 한 줄 — 테이블당 한 번만 써진다(보안 규칙). 두 사람이 다 불러도 된다. 진행자가 중단한 판은 남기지 않는다
export function saveResult(api, code, tid, t) {
  if (!t || !t.s || t.s.win == null || t.s.why === 'host' || t.bot || t.md === 'class') return Promise.resolve();   // 봇과 한 판·학급 단체전은 순위표에 넣지 않는다
  const r = { g: t.g, md: t.md || 'free', p: seatsOf(t), w: t.s.win, at: api.now() };
  if (t.s.pts) r.pt = t.s.pts;   // 여러 명 게임: 자리별 승점
  if (t.rd) r.rd = t.rd;
  return api.set(P(code, 'res/' + tid), r).catch(() => { });
}

/* ---------- 순위 ---------- */
// res → { uid: { w, d, l, pt, n } }
export function rank(res, filter) {
  const sc = {};
  for (const r of Object.values(res || {})) {
    if (!r || !r.p || (filter && !filter(r))) continue;
    const pt = r.pt ? Object.values(r.pt) : null, top = pt ? Math.max(...pt) : 0, flat = pt ? pt.every(v => v === pt[0]) : false;
    Object.values(r.p).forEach((u, seat) => {
      const o = sc[u] || (sc[u] = { w: 0, d: 0, l: 0, pt: 0, n: 0 });
      o.n++;
      if (pt) { o.pt += pt[seat] || 0; if (flat) o.d++; else if (pt[seat] === top) o.w++; else o.l++; }
      else if (r.w === -1) { o.d++; o.pt += PT.d; } else if (r.w === seat) { o.w++; o.pt += PT.w; } else { o.l++; o.pt += PT.l; }
    });
  }
  return sc;
}
// 순위표 줄: 승점 → 승률 → 이름
export function board(sc, players) {
  return Object.keys(players || {}).filter(u => sc[u] || players[u].on).map(u => Object.assign({ uid: u, name: players[u].n, t: players[u].t }, sc[u] || { w: 0, d: 0, l: 0, pt: 0, n: 0 }))
    .sort((a, b) => b.pt - a.pt || (b.n ? b.w / b.n : 0) - (a.n ? a.w / a.n : 0) || String(a.name).localeCompare(String(b.name), 'ko'));
}
// 팀 점수: 팀 대 팀 판(md team)에서 팀원이 딴 승점의 합
export function teamBoard(res, players, teamN) {
  const sc = rank(res, r => r.md === 'team'), out = Array.from({ length: teamN }, (_, i) => ({ t: i, pt: 0, w: 0, d: 0, l: 0, mem: 0 }));
  for (const [u, p] of Object.entries(players || {})) {
    const o = out[p.t]; if (!o) continue;
    o.mem++; const s = sc[u]; if (s) { o.pt += s.pt; o.w += s.w; o.d += s.d; o.l += s.l; }
  }
  return out;
}

/* ---------- 라운드 짝짓기 (리그전·팀 대 팀) ---------- */
// 덜 만난 사람끼리 먼저. teamOf 가 있으면 다른 팀끼리만. → { pairs: [[a, b]…], rest: [쉬는 사람…] }
export function pairUp(ids, res, teamOf) {
  const key = (a, b) => (a < b ? a + '|' + b : b + '|' + a), met = {};
  for (const r of Object.values(res || {})) { if (r && r.p) { const k = key(r.p[0], r.p[1]); met[k] = (met[k] || 0) + 1; } }
  const pool = shuffle(ids), pairs = [], rest = [];
  while (pool.length) {
    const a = pool.shift(); let best = -1, bm = Infinity;
    pool.forEach((b, i) => { if (teamOf && teamOf(a) === teamOf(b)) return; const m = met[key(a, b)] || 0; if (m < bm) { bm = m; best = i; } });
    if (best < 0) rest.push(a); else pairs.push([a, pool.splice(best, 1)[0]]);
  }
  return { pairs, rest };
}
// 라운드 테이블 짜기: 2명 게임은 pairUp, 여러 명 게임은 max 명씩 고르게(팀이 있으면 팀이 섞이게) → { groups, rest }
export function groupUp(ids, res, G, teamOf) {
  if (G.max === 2) { const r = pairUp(ids, res, teamOf); return { groups: r.pairs, rest: r.rest }; }
  const pool = shuffle(ids); if (teamOf) pool.sort((a, b) => teamOf(a) - teamOf(b));
  const k = Math.ceil(pool.length / G.max), gs = Array.from({ length: k }, () => []);
  pool.forEach((u, i) => gs[i % k].push(u));
  return { groups: gs.filter(x => x.length >= G.min), rest: gs.filter(x => x.length < G.min).flat() };
}
// 이 자리의 이번 판 승점(끝난 상태에서)
export const myPts = (s, seat) => (s.pts ? Object.values(s.pts)[seat] || 0 : s.win === seat ? PT.w : s.win === -1 ? PT.d : PT.l);

/* ---------- 봇 ---------- */
// 지금 봇이 둘 수 → { seat, mv } 또는 null. 게임 규칙에 bots(s, 봇 자리들, now) 가 있으면 그것부터(동시 진행·특수 상황), 없거나 undefined 면 차례인 봇이 think(없으면 auto)로 둔다
export const BOT_MS = 2200;   // 봇이 한 수 두기 전에 뜸 들이는 시간(1.3초는 너무 빨라서 무슨 일이 일어났는지 못 따라갔다 — 2026-12-23)
export function botMove(g, s, bots, now) {
  const R = GAMES[g].rules;
  if (R.bots) { const r = R.bots(s, bots, now); if (r !== undefined) return r; }
  const t = R.turn(s); if (!bots.includes(t) || now < (s.ta || 0) + (typeof GAMES[g].botMs === 'function' ? GAMES[g].botMs(s) : BOT_MS)) return null;
  return { seat: t, mv: (R.think || R.auto)(s, t) };
}
