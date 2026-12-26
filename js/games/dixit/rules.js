// 🎨 딕싯 (딕싯류, 3~6명) — 규칙은 2014년판 설명서대로(사용자가 준 번역본 대조, 2026-12-25). 그림 카드 84장은 cards.js 가 새로 그린다.
// 한 판(라운드): ① tell 이야기꾼이 카드 한 장 + 힌트 → ② give 나머지가 힌트에 맞는 카드 한 장씩(3명이면 두 장씩) → ③ vote 섞어서 펼친 카드 가운데 이야기꾼 카드를 맞히기
//   → ④ show 점수: 모두 맞히거나 모두 틀리면 이야기꾼 0 · 나머지 2점 / 아니면 이야기꾼과 맞힌 사람 3점 / 이야기꾼이 아닌 사람은 자기 카드가 받은 표마다 +1
//   → 쓴 카드를 버리고 6장(3명은 7장)으로 채움, 다음 사람이 이야기꾼. 누가 30점이 되거나 카드 더미가 모자라면 끝.
// 2인 협력 규칙은 넣지 않았다(3명부터). 힌트는 글로 쓴다(24자까지 — 말·몸짓·노래 대신). 봇은 카드에 붙은 낱말(tags)로 힌트를 내고 고른다.
// 상태: { ph, st(이야기꾼), hands[자리][], dk[], clue, pick(이야기꾼 카드), gv{ p자리: [카드] }, line[카드], own[줄 순서별 자리], vt{ p자리: 줄 번호 }, sc[], gain[], rd, n }
//   gv·vt 는 열쇠가 글자('p0')인 묶음 — 배열로 두면 빈 자리 때문에 DB 에서 모양이 바뀐다. 손패는 at() 으로 읽는다.
import { arr, at, shuffle, finish } from '../place.js';
import { COUNT, tagsOf } from './cards.js';
export const GOAL = 30, SHOW_MS = 18000;
export const handSize = n => (n === 3 ? 7 : 6), giveN = n => (n === 3 ? 2 : 1);
const N = s => arr(s.sc).length, K = i => 'p' + i;
const others = s => arr(s.sc).map((_, i) => i).filter(i => i !== s.st);
export const given = (s, i) => arr((s.gv || {})[K(i)]);
export const voted = (s, i) => (s.vt || {})[K(i)];
const copy = s => ({ ph: s.ph, st: s.st, hands: arr(s.sc).map((_, i) => [...at(s.hands, i)]), dk: [...arr(s.dk)], clue: s.clue || '', pick: s.pick, gv: Object.fromEntries(Object.entries(s.gv || {}).map(([k, v]) => [k, [...arr(v)]])), line: [...arr(s.line)], own: [...arr(s.own)], vt: Object.assign({}, s.vt || {}), sc: [...arr(s.sc)], gain: [...arr(s.gain)], rd: s.rd || 1, n: s.n || 0 });
export function init(n) {
  const dk = shuffle(Array.from({ length: COUNT }, (_, i) => i)), hands = Array.from({ length: n }, () => dk.splice(0, handSize(n)));
  return { ph: 'tell', st: Math.floor(Math.random() * n), hands, dk, clue: '', sc: Array(n).fill(0), gain: Array(n).fill(0), rd: 1, n: 0 };
}
// 봇·시간 초과가 쓰는 힌트: 그 카드에 붙은 낱말 하나
export const botClue = c => { const t = tagsOf(c); return t.length ? t[Math.floor(Math.random() * t.length)] : '꿈'; };
const cleanClue = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, 24);
// 힌트(낱말)에 맞는 카드를 고른다: 낱말이 붙은 카드가 있으면 그 가운데, 없으면 아무거나
const fitPick = (cards, clue, k) => { const good = shuffle(cards.filter(c => tagsOf(c).some(t => clue.includes(t)))), rest = shuffle(cards.filter(c => !good.includes(c))); return [...good, ...rest].slice(0, k); };
function score(o) {
  const n = N(o), vs = others(o), right = vs.filter(i => o.own[o.vt[K(i)]] === o.st), g = Array(n).fill(0);
  if (right.length === 0 || right.length === vs.length) vs.forEach(i => { g[i] += 2; }); else { g[o.st] += 3; right.forEach(i => { g[i] += 3; }); }
  vs.forEach(i => { const w = o.own[o.vt[K(i)]]; if (w !== o.st && w !== i) g[w] += 1; });   // 내 카드가 받은 표마다 +1
  o.gain = g; o.sc = o.sc.map((v, i) => v + g[i]);
}
// 점수를 왜 받았는지(결과 화면용): { all: 'all'|'none'|'some', rows: [자리별 [{ t: 까닭, p: 점수 }]] } — 상태(st·own·vt)만으로 다시 계산한다
export function why(s, nm = i => '친구 ' + (i + 1)) {
  const n = N(s), vs = others(s), own = arr(s.own), pickOf = i => own[(s.vt || {})[K(i)]], right = vs.filter(i => pickOf(i) === s.st);
  const all = right.length === vs.length ? 'all' : right.length === 0 ? 'none' : 'some', same = all !== 'some';
  const rows = Array.from({ length: n }, () => []);
  rows[s.st].push(all === 'all' ? { t: '모두 맞혔어요. 힌트가 너무 쉬웠어요', p: 0 } : all === 'none' ? { t: '아무도 못 맞혔어요. 힌트가 너무 어려웠어요', p: 0 } : { t: '몇 명만 맞혔어요 (' + right.map(nm).join(', ') + ')', p: 3 });
  vs.forEach(i => {
    const ok = pickOf(i) === s.st;
    if (same) rows[i].push({ t: all === 'all' ? '모두 맞혀서 이야기꾼만 빼고 받아요' : '아무도 못 맞혀서 이야기꾼만 빼고 받아요', p: 2 });
    else rows[i].push(ok ? { t: '이야기꾼 카드를 맞혔어요', p: 3 } : { t: nm(pickOf(i)) + ' 카드에 속았어요', p: 0 });
    const fooled = vs.filter(j => j !== i && pickOf(j) === i);
    if (fooled.length) rows[i].push({ t: '내 카드에 ' + fooled.length + '명이 투표했어요 (' + fooled.map(nm).join(', ') + ')', p: fooled.length });
  });
  return { all, rows };
}
export function move(s, seat, mv) {
  if (!s || s.win != null || !mv) return null;
  const o = copy(s), n = N(o), need = giveN(n);
  if (mv.k === 'tell') {
    if (o.ph !== 'tell' || seat !== o.st || !o.hands[seat].includes(mv.c)) return null;
    const t = cleanClue(mv.t); if (!t) return null;
    o.pick = mv.c; o.clue = t; o.hands[seat] = o.hands[seat].filter(c => c !== mv.c); o.gv = {}; o.vt = {}; o.line = []; o.own = []; o.ph = 'give';
  } else if (mv.k === 'give') {
    const c = arr(mv.c); if (o.ph !== 'give' || seat === o.st || seat < 0 || seat >= n || given(o, seat).length || c.length !== need || new Set(c).size !== need || !c.every(x => o.hands[seat].includes(x))) return null;
    o.gv[K(seat)] = c; o.hands[seat] = o.hands[seat].filter(x => !c.includes(x)); o.ta = s.ta;
  } else if (mv.k === 'vote') {
    if (o.ph !== 'vote' || seat === o.st || seat < 0 || seat >= n || voted(o, seat) != null || !(mv.i >= 0 && mv.i < o.line.length) || o.own[mv.i] === seat) return null;
    o.vt[K(seat)] = mv.i; o.ta = s.ta;
  } else if (mv.k === 'fill') {   // 시간 초과: 안 낸 사람·안 고른 사람 것을 채운다(아무 기기나)
    if (mv.n !== s.n || (o.ph !== 'give' && o.ph !== 'vote')) return null;
    for (const i of others(o)) {
      if (o.ph === 'give' && !given(o, i).length) { const c = fitPick(o.hands[i], o.clue, need); o.gv[K(i)] = c; o.hands[i] = o.hands[i].filter(x => !c.includes(x)); }
      if (o.ph === 'vote' && voted(o, i) == null) { const can = o.line.map((_, k) => k).filter(k => o.own[k] !== i); o.vt[K(i)] = can[Math.floor(Math.random() * can.length)]; }
    }
  } else if (mv.k === 'next') {
    if (mv.n !== s.n || o.ph !== 'show') return null;
    const hs = handSize(n);
    if (Math.max(...o.sc) >= GOAL) return finish(o, o.sc, 'goal');
    if (o.dk.length < o.hands.reduce((a, h) => a + (hs - h.length), 0)) return finish(o, o.sc, 'deck');
    o.hands = o.hands.map(h => [...h, ...o.dk.splice(0, hs - h.length)]);
    o.st = (o.st + 1) % n; o.rd++; o.ph = 'tell'; o.clue = ''; o.pick = null; o.gv = {}; o.vt = {}; o.line = []; o.own = []; o.n++;
    return o;
  } else return null;
  // 모두 냈으면 섞어서 펼치고, 모두 골랐으면 점수
  if (o.ph === 'give' && others(o).every(i => given(o, i).length)) {
    const all = shuffle([[o.pick, o.st], ...others(o).flatMap(i => given(o, i).map(c => [c, i]))]);
    o.line = all.map(x => x[0]); o.own = all.map(x => x[1]); o.ph = 'vote'; delete o.ta;
  } else if (o.ph === 'vote' && others(o).every(i => voted(o, i) != null)) { score(o); o.ph = 'show'; delete o.ta; }
  o.n++;
  return o;
}
export const turn = s => (s.ph === 'tell' ? s.st : -1);
export const auto = (s, seat) => { if (s.ph !== 'tell' || seat !== s.st) return null; const c = at(s.hands, seat)[0]; return { k: 'tell', c, t: botClue(c) }; };
export const sec = (s, base) => (s.ph === 'show' ? SHOW_MS / 1000 : s.ph === 'tell' ? base * 4 : base * 3);
export const tick = (s, now, sc) => (now > (s.ta || 0) + sc * 1000 ? { k: s.ph === 'show' ? 'next' : 'fill', n: s.n } : null);
// 봇: 이야기꾼이면 4초 뒤 힌트, 카드 내기·고르기는 5초 뒤부터 한 명씩. 힌트에 붙은 낱말이 있는 카드를 좋아한다(가끔은 아무거나)
export function bots(s, list, now) {
  const t0 = s.ta || 0;
  if (s.ph === 'tell') { if (!list.includes(s.st)) return null; return now < t0 + 4000 ? null : { seat: s.st, mv: auto(s, s.st) }; }
  if (s.ph === 'show') return null;
  const todo = list.filter(i => i !== s.st && (s.ph === 'give' ? !given(s, i).length : voted(s, i) == null));
  if (!todo.length || now < t0 + 5000 + (list.length - todo.length) * 1500) return null;
  const i = todo[0];
  if (s.ph === 'give') return { seat: i, mv: { k: 'give', c: fitPick(at(s.hands, i), s.clue, giveN(N(s))) } };
  const can = arr(s.line).map((_, k) => k).filter(k => arr(s.own)[k] !== i), hit = can.filter(k => tagsOf(arr(s.line)[k]).some(t => s.clue.includes(t)));
  const from = hit.length && Math.random() < .75 ? hit : can;
  return { seat: i, mv: { k: 'vote', i: from[Math.floor(Math.random() * from.length)] } };
}
export const info = (s, seat) => (arr(s.sc)[seat] || 0) + '점' + (s.st === seat ? ' · 📖 이야기꾼' : '');
export const stat = s => ['라운드', (s.rd || 1) + ' · ' + GOAL + '점까지'];
export function hint(s, seat) {
  if (s.ph === 'tell') return seat === s.st ? '내가 이야기꾼! 카드 한 장을 고르고 힌트를 써요' : '이야기꾼이 힌트를 생각하고 있어요';
  if (s.ph === 'give') return seat === s.st ? '친구들이 카드를 내고 있어요' : given(s, seat).length ? '다른 친구를 기다려요' : '힌트에 어울리는 내 카드를 내요';
  if (s.ph === 'vote') return seat === s.st ? '친구들이 내 카드를 찾고 있어요' : voted(s, seat) != null ? '다른 친구를 기다려요' : '이야기꾼의 카드를 찾아요!';
  return '결과를 봐요. 곧 다음 판이에요';
}
