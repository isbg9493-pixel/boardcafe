// ☕ 보드게임 카페 — 화면 없는 공통 로직 (학생·진행·시험이 같이 쓴다)
// 큐 매칭 · 테이블 열기 · 수 두기 · 기권 · 결과 저장 · 순위 · 라운드 짝짓기
import * as four from './games/four/rules.js';

// 게임 선반: 새 게임은 여기에 한 줄 + js/games/{id}/rules.js·view.js
export const GAMES = {
  four: { id: 'four', name: '사목', icon: '🔴', sub: '돌 4개를 먼저 이으면 승리!', seats: 2, rules: four },
};
export const DEFAULT_CFG = { mode: 'free', game: 'four', sec: 20, teamN: 2 };   // mode: free(자유 매칭) | league(리그전) | team(팀 대 팀)
export const MODES = { free: '자유 매칭', league: '리그전', team: '팀 대 팀' };
export const PT = { w: 3, d: 1, l: 0 };
export const READY_MS = 3000;   // 테이블이 열리고 첫 수까지 준비 시간
export const GRACE_MS = 8000;   // 시간이 지나도 안 두면(끊김·화면 꺼짐) 상대가 이기기까지 기다리는 시간

export const P = (code, p = '') => 'cafe/' + code + (p ? '/' + p : '');
export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
export const cfgOf = cafe => Object.assign({}, DEFAULT_CFG, (cafe && cafe.cfg) || {});
export const seatsOf = t => Object.entries(t.u || {}).sort((a, b) => a[1] - b[1]).map(e => e[0]);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 자유 큐 ----------
   q/{g}/w/{uid} = { at, last }  기다리는 사람(last = 방금 같이 한 상대)
   q/{g}/m/{uid} = tid           상대가 정해짐 → 그 테이블로 간다
   둘을 한 transaction 으로 바꿔서 동시에 눌러도 한 사람이 두 테이블에 잡히지 않는다. */
// 상대를 찾았으면 { tid, opp }, 못 찾았으면 대기 줄에 서고 null. relax = 방금 한 상대라도 받는다
export async function seekMatch(api, code, g, last, relax) {
  let made = null;
  const r = await api.tx(P(code, 'q/' + g), q => {
    made = null;
    q = q || {};
    const w = q.w || {}, m = q.m || {}, me = api.uid;
    if (m[me]) return;                                   // 이미 누가 나를 잡았다
    const others = Object.keys(w).filter(u => u !== me && !m[u]).sort((a, b) => (w[a].at || 0) - (w[b].at || 0));
    let pick = others.find(u => u !== last && w[u].last !== me);
    if (!pick && relax) pick = others[0];
    if (pick) {
      const tid = newId();
      delete w[pick]; delete w[me]; m[pick] = tid; m[me] = tid;
      made = { tid, opp: pick };
    } else {
      if (w[me]) return;                                 // 이미 줄 서 있다
      w[me] = { at: api.now(), last: last || '' };
    }
    return { w, m };
  });
  return r && r.committed ? made : null;
}
export const leaveQueue = (api, code, g) => api.remove(P(code, 'q/' + g + '/w/' + api.uid));

/* ---------- 테이블 ----------
   tables/{tid} = { g, md(free|league|team), rd?, at, u: { uid: 자리 }, nm: [자리별 이름], s: 게임 상태 + ta(이 차례가 시작된 서버 시각) } */
export async function openTable(api, code, g, uids, names, extra = {}) {
  const tid = extra.tid || newId(), order = shuffle(uids.map((u, i) => i)), u = {}, nm = [];
  order.forEach((i, seat) => { u[uids[i]] = seat; nm[seat] = names[i] || '친구'; });
  const t = { g, md: extra.md || 'free', at: api.now(), u, nm, s: Object.assign(GAMES[g].rules.init(), { ta: api.now() + READY_MS }) };
  if (extra.rd) t.rd = extra.rd;
  await api.set(P(code, 'tables/' + tid), t);
  return tid;
}
// 수 두기 — 규칙에 맞을 때만 판이 바뀐다 (!s 면 null 을 돌려줘야 서버 값으로 다시 돈다)
export const play = (api, code, tid, g, seat, mv) => api.tx(P(code, 'tables/' + tid + '/s'), s => {
  if (!s) return s;
  const r = GAMES[g].rules.move(s, seat, mv); if (!r) return;
  r.ta = api.now(); return r;
});
// 판 끝내기(시간 초과 기권 · 진행자 중단) — 그 사이 수가 놓였으면(n 이 다르면) 아무 일도 없다
export const endTable = (api, code, tid, win, n, why) => api.tx(P(code, 'tables/' + tid + '/s'), s => {
  if (!s) return s;
  if (s.win != null || s.n !== n) return;
  return Object.assign({}, s, { win, why });
});
// 결과 한 줄 — 테이블당 한 번만 써진다(보안 규칙). 두 사람이 다 불러도 된다. 진행자가 중단한 판은 남기지 않는다
export function saveResult(api, code, tid, t) {
  if (!t || !t.s || t.s.win == null || t.s.why === 'host') return Promise.resolve();
  const r = { g: t.g, md: t.md || 'free', p: seatsOf(t), w: t.s.win, at: api.now() };
  if (t.rd) r.rd = t.rd;
  return api.set(P(code, 'res/' + tid), r).catch(() => { });
}

/* ---------- 순위 ---------- */
// res → { uid: { w, d, l, pt, n } }
export function rank(res, filter) {
  const sc = {};
  for (const r of Object.values(res || {})) {
    if (!r || !r.p || (filter && !filter(r))) continue;
    Object.values(r.p).forEach((u, seat) => {
      const o = sc[u] || (sc[u] = { w: 0, d: 0, l: 0, pt: 0, n: 0 });
      o.n++;
      if (r.w === -1) { o.d++; o.pt += PT.d; } else if (r.w === seat) { o.w++; o.pt += PT.w; } else { o.l++; o.pt += PT.l; }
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
