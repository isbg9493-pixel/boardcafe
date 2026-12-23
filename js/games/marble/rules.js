// 🌍 부루마블 규칙(부루마블류, 2~4명) — 주사위 2개로 24칸(세계 수도)을 돌며 땅을 사고 건물을 지어 통행료를 받는다
// 📝 문제: 건물을 지으려면 문제를 맞혀야 한다(연달아 3번 틀리면 다음에는 문제 없이 짓는다). 남의 땅에 걸리면 문제를 맞힐 때마다 통행료 15% 할인(최대 3문제)
// 한 사람당 TURNS 번 굴리면 끝(재산 = 돈 + 땅값 + 지은 값이 많은 순). 돈이 모자라면 파산(땅은 주인 없는 땅으로)
// 상태 s = { pos[], money[], own[24](주인 자리, 없으면 -1), lv[24](건물 0~3), turn, ph: roll | buy | build | quiz, n(굴린 횟수), out[], isl[](무인도 남은 쉼), miss[](건물 문제 연속 오답), ord[](파산 순서),
//           qz?{ why: build|toll, i(칸), qi(문제 번호 — 화면이 문제 묶음에서 qi 번째를 보여 준다), off(할인 %), left(남은 문제) }, dice?[a, b], log?, win?, pts?, why? }
// 정답인지는 화면(check.js)이 판정해 mv.ok 로 알려 준다 — 규칙은 문제 내용을 모른다
import { finish, arr } from '../place.js';
export const TURNS = 12, START = 150, SALARY = 20, OFF = 15, TOLLQ = 3, FREE_AFTER = 3, REVIVE_Q = 3, REVIVE_MONEY = 50;
// 💸 파산하면 고른다(한 판에 한 번): A 재기 문제 — REVIVE_Q 문제를 연달아 맞히면 REVIVE_MONEY 만으로 부활(다른 친구들은 그동안 계속 한다) · D 대기실로 나가기
// rv[자리]: 0 아직 안 씀 · 1 재기 도전 중 · 2 끝(부활했거나 나감) / rs[자리] 연속 정답 / rq[자리] 재기 문제 번호
const L = (name, flag, price, g) => ({ t: 'land', name, flag, price, g });
export const TILES = [
  { t: 'start', name: '출발' }, L('타이베이', '🇹🇼', 20, 0), L('마닐라', '🇵🇭', 22, 0), { t: 'key', name: '황금열쇠' }, L('방콕', '🇹🇭', 26, 0), L('싱가포르', '🇸🇬', 28, 0),
  { t: 'island', name: '무인도' }, L('카이로', '🇪🇬', 30, 1), L('아테네', '🇬🇷', 32, 1), L('로마', '🇮🇹', 36, 1), L('베를린', '🇩🇪', 38, 1), L('마드리드', '🇪🇸', 40, 1),
  { t: 'bonus', name: '올림픽' }, L('오타와', '🇨🇦', 44, 2), L('브라질리아', '🇧🇷', 46, 2), { t: 'key', name: '황금열쇠' }, L('캔버라', '🇦🇺', 50, 2), L('도쿄', '🇯🇵', 54, 2),
  { t: 'ferry', name: '우주여행' }, L('파리', '🇫🇷', 58, 3), L('런던', '🇬🇧', 62, 3), { t: 'tax', name: '기부금' }, L('워싱턴', '🇺🇸', 68, 3), L('서울', '🇰🇷', 76, 3),
];
// 🔑 황금열쇠 카드 [제목, 설명, 종류, 값] — 종류: money 돈 받기/내기 · start 출발 칸으로(월급) · island 무인도로 · back 뒤로 값만큼 · go 그 칸으로 가기 · esc 무인도 탈출권(보관) · free 통행료 우대권(보관) · fix 건물 하나에 값만큼 수리비 · bday 모두에게서 값만큼 받기
// 보관하는 카드(esc·free)는 필요한 순간에 저절로 쓰인다. 뽑은 카드는 s.kc = { i, seat, n } 로 남겨 화면이 카드를 펼쳐 보여 준다
export const KEYS = [
  ['사진 대회 우승', '세계 여행 사진 대회에서 우승했어요!', 'money', 20], ['봉사 상금', '관광 안내 봉사로 상금을 받았어요.', 'money', 15], ['용돈', '할머니께 용돈을 받았어요.', 'money', 10], ['복권 당첨', '복권에 당첨됐어요!', 'money', 30],
  ['기념품', '친구들에게 줄 기념품을 샀어요.', 'money', -10], ['비행기 놓침', '비행기를 놓쳐 표를 다시 샀어요.', 'money', -15], ['과속 벌금', '너무 빨리 달렸어요. 벌금을 내요.', 'money', -10],
  ['세계 일주', '출발 칸으로 가서 월급을 받아요!', 'start', 0], ['태풍', '태풍을 만나 무인도로 가요…', 'island', 0], ['뒤로 세 칸', '길을 잘못 들었어요. 뒤로 세 칸 가요.', 'back', 3], ['서울 초대장', '서울로 초대받았어요. 서울로 가요!', 'go', 23], ['올림픽 구경', '올림픽 칸으로 가요!', 'go', 12],
  ['무인도 탈출권', '무인도에 가도 바로 나올 수 있어요. (보관)', 'esc', 1], ['통행료 우대권', '다음 통행료를 한 번 안 내요. (보관)', 'free', 1],
  ['건물 수리', '내 건물 하나에 5만씩 수리비를 내요.', 'fix', 5], ['생일 축하', '친구들 모두에게 5만씩 선물을 받아요!', 'bday', 5],
];
// lv[칸] = 지은 건물 묶음(비트): 1 별장 · 2 빌딩 · 4 호텔 — 한 땅에 종류별로 하나씩
export const hasB = (lv, k) => ((lv >> (k - 1)) & 1) === 1;
export const toll = (i, lv) => Math.round(TILES[i].price * (0.4 + (hasB(lv, 1) ? 0.6 : 0) + (hasB(lv, 2) ? 1 : 0) + (hasB(lv, 3) ? 1.5 : 0)));   // 땅만 0.4배 · 별장 +0.6 · 빌딩 +1 · 호텔 +1.5
export const buildCost = i => Math.round(TILES[i].price / 2);
export const assets = (s, seat) => arr(s.money)[seat] + arr(s.own).reduce((a, o, i) => a + (o === seat ? TILES[i].price + [1, 2, 3].reduce((b, k) => b + (hasB(arr(s.lv)[i], k) ? cost(i, k) : 0), 0) : 0), 0);

export function init(n) { return { pos: Array(n).fill(0), money: Array(n).fill(START), own: Array(24).fill(-1), lv: Array(24).fill(0), turn: 0, ph: 'roll', n: 0, out: Array(n).fill(0), isl: Array(n).fill(0), miss: Array(n).fill(0), rv: Array(n).fill(0), rs: Array(n).fill(0), rq: Array(n).fill(0), esc: Array(n).fill(0), free: Array(n).fill(0) }; }
const copy = s => ({ pos: [...arr(s.pos)], money: [...arr(s.money)], own: [...arr(s.own)], lv: [...arr(s.lv)], turn: s.turn, ph: s.ph, n: s.n, out: [...arr(s.out)], isl: [...arr(s.isl)], miss: [...arr(s.miss)], rv: [...arr(s.rv)], rs: [...arr(s.rs)], rq: [...arr(s.rq)], ord: [...arr(s.ord)], esc: arr(s.pos).map((_, i) => arr(s.esc)[i] || 0), free: arr(s.pos).map((_, i) => arr(s.free)[i] || 0), ...(s.dice ? { dice: arr(s.dice) } : {}), ...(s.rvn ? { rvn: s.rvn } : {}) });
function done(s, why) { const n = s.pos.length; return finish(s, s.pos.map((_, i) => (s.out[i] ? -100 + s.ord.indexOf(i) : assets(s, i))), why); }
function next(s) {
  const n = s.pos.length; s.ph = 'roll'; delete s.qz;
  if (s.out.filter((o, i) => !(o && s.rv[i] === 2)).length <= 1 || s.out.every(o => o)) return done(s, 'last');   // 재기를 고를 수 있는 사람이 있으면 아직 안 끝난다
  if (s.n >= TURNS * n) return done(s, 'turns');
  do { s.turn = (s.turn + 1) % n; } while (s.out[s.turn]);
  return s;
}
function pay(s, seat, amt, to) {   // 돈이 모자라면 가진 만큼만 주고 파산
  const give = Math.min(amt, Math.max(0, s.money[seat])); s.money[seat] -= amt; if (to != null) s.money[to] += give;
  if (s.money[seat] < 0) { s.out[seat] = 1; s.ord.push(seat); s.own = s.own.map(o => (o === seat ? -1 : o)); s.lv = s.lv.map((v, i) => (s.own[i] === -1 ? 0 : v)); s.log += ' 💸 돈이 모자라 파산!'; }
}
const QI = () => Math.floor(Math.random() * 1e6);
export const BUILD = ['', '별장', '빌딩', '호텔'];
export const cost = (i, k) => buildCost(i) * k;   // 별장 = 땅값의 반 · 빌딩 = 땅값 · 호텔 = 땅값의 1.5배
const cheapest = (s, i) => { const k = [1, 2, 3].find(x => !hasB(s.lv[i], x)); return k ? cost(i, k) : Infinity; };   // 아직 안 지은 것 중 가장 싼 값(다 지었으면 못 지음)
const lvOf = (s, i, mv) => { const k = Number.isInteger(mv.lv) ? mv.lv : [1, 2, 3].find(x => !hasB(s.lv[i], x)); return k >= 1 && k <= 3 && !hasB(s.lv[i], k) ? k : 0; };   // 고른 건물(1 별장 · 2 빌딩 · 3 호텔). 안 고르면 안 지은 것 중 가장 작은 것
function doBuild(s, seat, i, k) { s.money[seat] -= cost(i, k); s.lv[i] |= 1 << (k - 1); s.miss[seat] = 0; s.log += TILES[i].name + '에 ' + BUILD[k] + '을(를) 지었어요!'; }
const toIsland = (s, seat) => { if (s.esc[seat] > 0) { s.esc[seat]--; s.log += '🎫 탈출권을 써서 바로 나와요!'; } else { s.isl[seat] = 2; s.log += '두 번 쉬어요.'; } };
function land(s, seat) {   // 도착한 칸의 효과. 고를 일이 생기면 ph 를 buy/build 로 두고 돌아온다
  const i = s.pos[seat], T = TILES[i];
  if (T.t === 'land') {
    const o = s.own[i];
    if (o === -1) { if (s.money[seat] >= T.price) { s.ph = 'buy'; s.log += T.name + '에 도착! 살까요? (' + T.price + '만)'; return s; } s.log += T.name + ' 도착. 돈이 모자라 못 사요.'; }
    else if (o === seat) { if (s.money[seat] >= cheapest(s, i)) { s.ph = 'build'; s.log += '내 땅 ' + T.name + '! 건물을 하나 더 지을까요? (' + (s.miss[seat] >= FREE_AFTER ? ' · 이번엔 문제 없이!' : ' · 문제를 맞혀야 해요') + ')'; return s; } s.log += '내 땅 ' + T.name + '에서 쉬어요.'; }
    else if (s.free[seat] > 0) { s.free[seat]--; s.log += T.name + ' 통행료 ' + toll(i, s.lv[i]) + '만… 🎟️ 우대권을 써서 안 내요!'; }
    else { s.ph = 'quiz'; s.qz = { why: 'toll', i, qi: QI(), off: 0, left: TOLLQ }; s.log += T.name + ' 통행료 ' + toll(i, s.lv[i]) + '만! 문제를 맞히면 ' + OFF + '%씩 깎아 줘요.'; return s; }
  } else if (T.t === 'key') {
    const ki = Math.floor(Math.random() * KEYS.length), [nm, tx, kind, v] = KEYS[ki]; s.kc = { i: ki, seat, n: s.n }; s.log += '🔑 황금열쇠 「' + nm + '」 ' + tx + ' ';
    if (kind === 'money') { if (v > 0) { s.money[seat] += v; s.log += '+' + v + '만'; } else { s.log += v + '만'; pay(s, seat, -v); } }
    else if (kind === 'start') { s.pos[seat] = 0; s.money[seat] += SALARY; s.log += '월급 +' + SALARY + '만'; }
    else if (kind === 'island') { s.pos[seat] = 6; toIsland(s, seat); }
    else if (kind === 'back' || kind === 'go') { s.pos[seat] = kind === 'go' ? v : (i - v + 24) % 24; if (TILES[s.pos[seat]].t !== 'key') return land(s, seat); }   // 옮겨 간 칸의 일을 한다
    else if (kind === 'esc') s.esc[seat]++;
    else if (kind === 'free') s.free[seat]++;
    else if (kind === 'fix') { const k = s.own.reduce((a, o, j) => a + (o === seat ? [1, 2, 3].filter(x => hasB(s.lv[j], x)).length : 0), 0); if (k) { s.log += '건물 ' + k + '채 −' + k * v + '만'; pay(s, seat, k * v); } else s.log += '건물이 없어서 안 내요!'; }
    else if (kind === 'bday') { let got = 0; s.pos.forEach((_, j) => { if (j !== seat && !s.out[j]) { const g = Math.min(v, Math.max(0, s.money[j])); pay(s, j, v, seat); got += g; } }); s.log = s.log.replace(/ 💸 돈이 모자라 파산!/g, '') + '+' + got + '만'; }
  } else if (T.t === 'island') { s.log += '🏝️ 무인도! '; toIsland(s, seat); }
  else if (T.t === 'bonus') { s.money[seat] += 15; s.log += '🏅 올림픽 메달 상금 +15만'; }
  else if (T.t === 'tax') { s.log += '💝 기부금 10만'; pay(s, seat, 10); }
  else if (T.t === 'ferry') { s.pos[seat] = 0; s.money[seat] += SALARY; s.log += '🚀 우주여행을 하고 출발 칸으로! 월급 +' + SALARY + '만'; }
  else s.log += '출발 칸 도착!';
  return next(s);
}
// mv = { k: 'roll' } 주사위 · { k: 'yes' } / { k: 'no' } 사기·짓기
export function move(s0, seat, mv) {
  if (!s0 || s0.win != null || !mv) return null;
  if (mv.k === 'rvgo' || mv.k === 'rv' || mv.k === 'quit') {   // 파산한 사람의 선택 — 차례와 상관없이, 시계도 그대로
    if (!arr(s0.out)[seat] || arr(s0.rv)[seat] === 2) return null;
    const r = copy(s0); r.ta = s0.ta; if (s0.qz) r.qz = s0.qz; r.log = s0.log || '';
    if (mv.k === 'quit') { r.rv[seat] = 2; if (r.out.filter((o, i) => !(o && r.rv[i] === 2)).length <= 1) { delete r.ta; return done(r, 'last'); } return r; }
    if (mv.k === 'rvgo') { if (r.rv[seat] !== 0) return null; r.rv[seat] = 1; r.rs[seat] = 0; r.rq[seat] = QI(); return r; }
    if (r.rv[seat] !== 1) return null;
    r.rq[seat] = QI(); r.rs[seat] = mv.ok ? r.rs[seat] + 1 : 0;
    if (r.rs[seat] >= REVIVE_Q) { r.rv[seat] = 2; r.out[seat] = 0; r.money[seat] = REVIVE_MONEY; r.ord = r.ord.filter(x => x !== seat); r.rvn = (s0.rvn || 0) + 1; r.log = '🎉 재기 성공! ' + REVIVE_MONEY + '만으로 다시 시작해요.'; }
    return r;
  }
  if (s0.turn !== seat) return null;
  const s = copy(s0); s.log = '';
  if (s.ph === 'roll' && mv.k === 'roll') {
    s.n++;
    if (s.isl[seat] > 0) { s.isl[seat]--; s.log = '🏝️ 무인도에서 쉬는 중… (남은 쉼 ' + s.isl[seat] + '번)'; delete s.dice; return next(s); }
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6); s.dice = [a, b];
    const to = s.pos[seat] + a + b; if (to >= 24) { s.money[seat] += SALARY; s.log = '출발 칸을 지나 월급 +' + SALARY + '만. '; }
    s.pos[seat] = to % 24; s.mvd = 1; return land(s, seat);   // mvd: 방금 말이 움직였다(화면이 다 보여 줄 때까지 봇이 기다린다 — 다음 수에서는 저절로 사라진다)
  }
  if ((s.ph === 'buy' || s.ph === 'build') && (mv.k === 'yes' || mv.k === 'no')) {
    const i = s.pos[seat], T = TILES[i];
    if (mv.k === 'yes') {
      if (s.ph === 'buy') { if (s.own[i] !== -1 || s.money[seat] < T.price) return null; s.money[seat] -= T.price; s.own[i] = seat; s.log = T.name + '을(를) 샀어요! −' + T.price + '만';
        if (s.money[seat] >= buildCost(i)) { s.ph = 'build'; s.log += ' 건물도 지을까요?' + (s.miss[seat] >= FREE_AFTER ? ' (이번엔 문제 없이!)' : ' (문제를 맞혀야 해요)'); return s; } }   // 원작처럼 산 자리에서 바로 지을 수 있다
      else {
        const k = lvOf(s, i, mv); if (s.own[i] !== seat || !k || s.money[seat] < cost(i, k)) return null;
        if (s.miss[seat] < FREE_AFTER) { s.ph = 'quiz'; s.qz = { why: 'build', i, qi: QI(), to: k }; s.log = '📝 문제를 맞히면 ' + BUILD[k] + '을(를) 지어요!'; return s; }
        doBuild(s, seat, i, k);
      }
    } else s.log = '그냥 지나가요.';
    return next(s);
  }
  if (s.ph === 'quiz' && s0.qz && (mv.k === 'ans' || mv.k === 'pay')) {
    const z = Object.assign({}, s0.qz), i = z.i, ans = mv.a ? ' (정답: ' + String(mv.a).slice(0, 30) + ')' : '';
    if (z.why === 'build') {
      if (mv.k !== 'ans') return null;
      if (mv.ok) { s.log = '⭕ 정답! '; doBuild(s, seat, i, lvOf(s, i, { lv: z.to }) || lvOf(s, i, {})); }
      else { s.miss[seat]++; s.log = '❌ 땡!' + ans + ' 건물을 못 지었어요.' + (s.miss[seat] >= FREE_AFTER ? ' 연달아 ' + FREE_AFTER + '번 틀려서 다음엔 문제 없이 지을 수 있어요.' : ''); }
      return next(s);
    }
    if (mv.k === 'ans' && mv.ok) { z.off += OFF; z.left--; s.log = '⭕ 정답! 통행료 ' + z.off + '% 할인. '; if (z.left > 0) { z.qi = QI(); s.qz = z; s.log += '한 문제 더 도전하거나 그냥 내요.'; return s; } }
    else s.log = mv.k === 'pay' ? '' : '❌ 땡!' + ans + ' ';
    const t = Math.round(toll(i, s.lv[i]) * (100 - z.off) / 100); s.log += TILES[i].name + ' 통행료 ' + t + '만' + (z.off ? ' (' + z.off + '% 할인)' : '') + '을 냈어요.'; pay(s, seat, t, s.own[i]);
    return next(s);
  }
  return null;
}
export const turn = s => s.turn;
export const auto = s => (s.ph === 'roll' ? { k: 'roll' } : s.ph === 'quiz' ? (s.qz && s.qz.why === 'toll' ? { k: 'pay' } : { k: 'ans', ok: 0 }) : { k: 'no' });
export const info = (s, seat) => (arr(s.out)[seat] ? '파산' : arr(s.money)[seat] + '만' + (arr(s.esc)[seat] > 0 ? ' 🎫' : '') + (arr(s.free)[seat] > 0 ? ' 🎟️' : ''));
export const stat = s => ['남은 차례', Math.max(0, TURNS * arr(s.pos).length - s.n) + '번'];

export function think(s, seat) {
  const i = arr(s.pos)[seat], m = arr(s.money)[seat];
  if (s.ph === 'buy') return { k: m >= TILES[i].price + 25 ? 'yes' : 'no' };
  if (s.ph === 'build') { const lv = arr(s.lv)[i]; for (let k = 3; k >= 1; k--) if (!hasB(lv, k) && m >= cost(i, k) + 40) return { k: 'yes', lv: k }; return { k: 'no' }; }   // 돈이 되는 가장 큰 건물
  if (s.ph === 'quiz') return s.qz.why === 'toll' && s.qz.off >= OFF ? { k: 'pay' } : { k: 'ans', ok: Math.random() < 0.6 ? 1 : 0 };
  return { k: 'roll' };
}
export function bots(s, list) { const b = list.find(i => arr(s.out)[i] && arr(s.rv)[i] !== 2); return b == null ? undefined : { seat: b, mv: { k: 'quit' } }; }
