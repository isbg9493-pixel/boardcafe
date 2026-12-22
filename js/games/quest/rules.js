// ⚔️ 아발론 원정대 규칙(아발론류, 5~10명) — 기사(선) 대 하수인(악). 원정 5번 중 3번을 성공시키면 기사, 3번 실패시키면 하수인 승
// 역할: g 기사 · m 멀린(하수인이 누군지 안다) · e 하수인 · a 암살자(하수인, 기사가 이겨도 멀린을 맞히면 역전)
// 흐름: pick(대장이 원정대 고름) → vote(모두 찬반) → 통과면 quest(원정대가 성공/실패 냄) → … → 기사 3승이면 kill(암살자가 멀린 지목)
// 상태 s = { roles[], ph, ld(대장), q(몇 번째 원정 0~4), rj(연속 부결), hist['s'|'f'…], team?[], votes?{자리:1|0}, qv?{자리:1|0}, lv?{지난 투표}, lf?(지난 원정 실패표), n, ew?(하수인 승 1), win?, pts?, why? }
import { shuffle, arr } from '../place.js';
const GOOD = { 5: 3, 6: 4, 7: 4, 8: 5, 9: 6, 10: 6 };
const TEAM = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
export const isEvil = r => r === 'e' || r === 'a';
export const ROLE = { g: '기사', m: '멀린', e: '하수인', a: '암살자' };
const N = s => arr(s.roles).length;
export const need = s => TEAM[N(s)][s.q];
export const failsNeeded = s => (N(s) >= 7 && s.q === 3 ? 2 : 1);
const cnt = o => Object.values(o || {}).filter(v => v != null).length;
const has = (o, i) => o != null && o[i] != null;

export function init(n) {
  const g = GOOD[n], roles = shuffle(['m', ...Array(g - 1).fill('g'), 'a', ...Array(n - g - 1).fill('e')]);
  return { roles, ph: 'pick', ld: Math.floor(Math.random() * n), q: 0, rj: 0, hist: [], n: 0 };
}
const base = s => ({ roles: arr(s.roles), ph: s.ph, ld: s.ld, q: s.q, rj: s.rj, hist: [...arr(s.hist)], n: s.n + 1, ...(s.lv ? { lv: s.lv } : {}), ...(s.lf != null ? { lf: s.lf } : {}) });
function end(o, evilWin, why) { o.ew = evilWin ? 1 : 0; o.pts = o.roles.map(r => (isEvil(r) === evilWin ? 3 : 0)); o.win = -1; o.why = why; o.ph = 'end'; return o; }
const nextLd = o => { o.ld = (o.ld + 1) % o.roles.length; o.ph = 'pick'; return o; };

export function move(s, seat, mv) {
  if (!s || s.win != null || !mv) return null;
  const n = N(s), o = base(s), team = arr(s.team);
  if (mv.k === 'fill') {   // 시간이 다 됨: 안 낸 사람은 찬성 / 성공으로
    if (s.ph === 'vote') { let cur = s; for (let i = 0; i < n; i++) if (!has(cur.votes, i)) cur = move(cur, i, { k: 'v', y: 1 }); return cur === s ? null : cur; }
    if (s.ph === 'quest') { let cur = s; for (const i of team) if (!has(cur.qv, i)) cur = move(cur, i, { k: 'q', ok: 1 }); return cur === s ? null : cur; }
    return null;
  }
  if (s.ph === 'pick' && mv.k === 'team') {
    const t = [...new Set(arr(mv.t))]; if (seat !== s.ld || t.length !== need(s) || t.some(i => !Number.isInteger(i) || i < 0 || i >= n)) return null;
    o.ph = 'vote'; o.team = t.sort((a, b) => a - b); return o;
  }
  if (s.ph === 'vote' && mv.k === 'v') {
    if (has(s.votes, seat)) return null;
    o.team = team; o.votes = Object.assign({}, s.votes, { [seat]: mv.y ? 1 : 0 });
    if (cnt(o.votes) < n) { o.ta = s.ta; return o; }
    const yes = Object.values(o.votes).filter(v => v === 1).length; o.lv = o.votes; delete o.votes;
    if (yes * 2 > n) { o.ph = 'quest'; o.rj = 0; return o; }
    delete o.team; o.rj++; if (o.rj >= 5) return end(o, true, 'reject');
    return nextLd(o);
  }
  if (s.ph === 'quest' && mv.k === 'q') {
    if (!team.includes(seat) || has(s.qv, seat)) return null;
    o.team = team; o.qv = Object.assign({}, s.qv, { [seat]: mv.ok || !isEvil(o.roles[seat]) ? 1 : 0 });   // 기사는 실패를 낼 수 없다
    if (cnt(o.qv) < team.length) { o.ta = s.ta; return o; }
    const fails = Object.values(o.qv).filter(v => v === 0).length; o.lf = fails; delete o.qv; delete o.team;
    o.hist.push(fails >= failsNeeded(s) ? 'f' : 's');
    if (o.hist.filter(x => x === 'f').length >= 3) return end(o, true, 'quest');
    if (o.hist.filter(x => x === 's').length >= 3) { o.ph = 'kill'; return o; }
    o.q++; return nextLd(o);
  }
  if (s.ph === 'kill' && mv.k === 'kill') {
    if (o.roles[seat] !== 'a' || !Number.isInteger(mv.to) || isEvil(o.roles[mv.to] || 'e')) return null;
    o.kt = mv.to; return end(o, o.roles[mv.to] === 'm', 'kill');
  }
  return null;
}
export const turn = s => (s.ph === 'pick' ? s.ld : s.ph === 'kill' ? arr(s.roles).indexOf('a') : -1);
export const tick = (s, now, sec) => ((s.ph === 'vote' || s.ph === 'quest') && now > s.ta + sec * 1000 ? { k: 'fill' } : null);
export function auto(s, seat) {
  const n = N(s), all = shuffle(Array.from({ length: n }, (_, i) => i));
  if (s.ph === 'pick') return { k: 'team', t: [seat, ...all.filter(i => i !== seat)].slice(0, need(s)) };
  if (s.ph === 'kill') return { k: 'kill', to: all.find(i => !isEvil(arr(s.roles)[i])) };
  return null;
}
export const info = (s, seat) => (s.ph === 'end' ? ROLE[arr(s.roles)[seat]] : (s.ld === seat ? '👑' : '') + (arr(s.team).includes(seat) ? '⚔️' : ''));
export const stat = s => ['원정', arr(s.hist).map(x => (x === 's' ? '⭕' : '❌')).join('') + ' ' + Math.min(5, s.q + 1) + '/5'];

export function bots(s, list, now) {
  if (s.ph !== 'vote' && s.ph !== 'quest') return undefined;
  if (now < s.ta + 1500) return null;
  const roles = arr(s.roles), team = arr(s.team);
  if (s.ph === 'vote') { const b = list.find(i => !has(s.votes, i)); return b == null ? null : { seat: b, mv: { k: 'v', y: team.includes(b) || Math.random() < 0.65 ? 1 : 0 } }; }
  const b = list.find(i => team.includes(i) && !has(s.qv, i)); return b == null ? null : { seat: b, mv: { k: 'q', ok: isEvil(roles[b]) && Math.random() < 0.7 ? 0 : 1 } };
}
