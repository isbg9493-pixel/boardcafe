// 🚢 통영 한 바퀴 규칙(부루마블류, 2~4명) — 주사위 2개로 24칸을 돌며 땅을 사고 집을 지어 통행료를 받는다
// 한 사람당 TURNS 번 굴리면 끝(재산 = 돈 + 땅값 + 지은 값이 많은 순). 돈이 모자라면 파산(땅은 주인 없는 땅으로)
// 상태 s = { pos[], money[], own[24](주인 자리, 없으면 -1), lv[24](집 0~3), turn, ph: roll | buy | build, n(굴린 횟수), out[], isl[](무인도 남은 쉼), ord[](파산 순서), dice?[a, b], log?, win?, pts?, why? }
import { finish, arr } from '../place.js';
export const TURNS = 12, START = 150, SALARY = 20;
const L = (name, price, g) => ({ t: 'land', name, price, g });
export const TILES = [
  { t: 'start', name: '출발' }, L('서피랑', 20, 0), L('동피랑', 22, 0), { t: 'key', name: '황금열쇠' }, L('중앙시장', 26, 0), L('강구안', 28, 0),
  { t: 'island', name: '무인도' }, L('남망산', 30, 1), L('이순신공원', 32, 1), L('세병관', 36, 1), L('충렬사', 38, 1), L('해저터널', 40, 1),
  { t: 'bonus', name: '한산대첩축제' }, L('달아공원', 44, 2), L('박경리기념관', 46, 2), { t: 'key', name: '황금열쇠' }, L('옻칠미술관', 50, 2), L('루지', 54, 2),
  { t: 'ferry', name: '여객선' }, L('케이블카', 58, 3), L('욕지도', 62, 3), { t: 'tax', name: '세금' }, L('소매물도', 68, 3), L('한산도', 76, 3),
];
export const KEYS = [['굴 양식이 대풍! ', 20], ['꿀빵 가게가 대박! ', 15], ['충무김밥을 한턱 쐈어요. ', -10], ['배 수리비를 냈어요. ', -15], ['용돈을 받았어요. ', 10], ['출발 칸으로 가요! ', 'start'], ['풍랑을 만나 무인도로… ', 'island']];
export const toll = (i, lv) => Math.round(TILES[i].price * [0.4, 1, 2, 3.5][lv]);
export const buildCost = i => Math.round(TILES[i].price / 2);
export const assets = (s, seat) => arr(s.money)[seat] + arr(s.own).reduce((a, o, i) => a + (o === seat ? TILES[i].price + buildCost(i) * arr(s.lv)[i] : 0), 0);

export function init(n) { return { pos: Array(n).fill(0), money: Array(n).fill(START), own: Array(24).fill(-1), lv: Array(24).fill(0), turn: 0, ph: 'roll', n: 0, out: Array(n).fill(0), isl: Array(n).fill(0) }; }
const copy = s => ({ pos: [...arr(s.pos)], money: [...arr(s.money)], own: [...arr(s.own)], lv: [...arr(s.lv)], turn: s.turn, ph: s.ph, n: s.n, out: [...arr(s.out)], isl: [...arr(s.isl)], ord: [...arr(s.ord)], ...(s.dice ? { dice: arr(s.dice) } : {}) });
function done(s, why) { const n = s.pos.length; return finish(s, s.pos.map((_, i) => (s.out[i] ? -100 + s.ord.indexOf(i) : assets(s, i))), why); }
function next(s) {
  const n = s.pos.length; s.ph = 'roll';
  if (s.out.filter(o => !o).length <= 1) return done(s, 'last');
  if (s.n >= TURNS * n) return done(s, 'turns');
  do { s.turn = (s.turn + 1) % n; } while (s.out[s.turn]);
  return s;
}
function pay(s, seat, amt, to) {   // 돈이 모자라면 가진 만큼만 주고 파산
  const give = Math.min(amt, Math.max(0, s.money[seat])); s.money[seat] -= amt; if (to != null) s.money[to] += give;
  if (s.money[seat] < 0) { s.out[seat] = 1; s.ord.push(seat); s.own = s.own.map(o => (o === seat ? -1 : o)); s.lv = s.lv.map((v, i) => (s.own[i] === -1 ? 0 : v)); s.log += ' 💸 돈이 모자라 파산!'; }
}
function land(s, seat, depth = 0) {   // 도착한 칸의 효과. 고를 일이 생기면 ph 를 buy/build 로 두고 돌아온다
  const i = s.pos[seat], T = TILES[i];
  if (T.t === 'land') {
    const o = s.own[i];
    if (o === -1) { if (s.money[seat] >= T.price) { s.ph = 'buy'; s.log += T.name + '에 도착! 살까요? (' + T.price + '만)'; return s; } s.log += T.name + ' 도착. 돈이 모자라 못 사요.'; }
    else if (o === seat) { if (s.lv[i] < 3 && s.money[seat] >= buildCost(i)) { s.ph = 'build'; s.log += '내 땅 ' + T.name + '! 집을 지을까요? (' + buildCost(i) + '만)'; return s; } s.log += '내 땅 ' + T.name + '에서 쉬어요.'; }
    else { const t = toll(i, s.lv[i]); s.log += T.name + ' 통행료 ' + t + '만!'; pay(s, seat, t, o); }
  } else if (T.t === 'key') {
    const k = KEYS[Math.floor(Math.random() * KEYS.length)]; s.log += '🔑 ' + k[0];
    if (k[1] === 'start') { s.pos[seat] = 0; s.money[seat] += SALARY; s.log += '월급 +' + SALARY + '만'; }
    else if (k[1] === 'island') { s.pos[seat] = 6; s.isl[seat] = 2; }
    else if (k[1] > 0) { s.money[seat] += k[1]; s.log += '+' + k[1] + '만'; } else { s.log += k[1] + '만'; pay(s, seat, -k[1]); }
  } else if (T.t === 'island') { s.isl[seat] = 2; s.log += '🏝️ 무인도! 두 번 쉬어요.'; }
  else if (T.t === 'bonus') { s.money[seat] += 15; s.log += '🎉 축제 상금 +15만'; }
  else if (T.t === 'tax') { s.log += '🧾 세금 10만'; pay(s, seat, 10); }
  else if (T.t === 'ferry') { s.pos[seat] = 0; s.money[seat] += SALARY; s.log += '⛴️ 여객선을 타고 출발 칸으로! 월급 +' + SALARY + '만'; }
  else s.log += '출발 칸 도착!';
  return next(s);
}
// mv = { k: 'roll' } 주사위 · { k: 'yes' } / { k: 'no' } 사기·짓기
export function move(s0, seat, mv) {
  if (!s0 || s0.win != null || s0.turn !== seat || !mv) return null;
  const s = copy(s0); s.log = '';
  if (s.ph === 'roll' && mv.k === 'roll') {
    s.n++;
    if (s.isl[seat] > 0) { s.isl[seat]--; s.log = '🏝️ 무인도에서 쉬는 중… (남은 쉼 ' + s.isl[seat] + '번)'; delete s.dice; return next(s); }
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6); s.dice = [a, b];
    const to = s.pos[seat] + a + b; if (to >= 24) { s.money[seat] += SALARY; s.log = '출발 칸을 지나 월급 +' + SALARY + '만. '; }
    s.pos[seat] = to % 24; return land(s, seat);
  }
  if ((s.ph === 'buy' || s.ph === 'build') && (mv.k === 'yes' || mv.k === 'no')) {
    const i = s.pos[seat], T = TILES[i];
    if (mv.k === 'yes') {
      if (s.ph === 'buy') { if (s.own[i] !== -1 || s.money[seat] < T.price) return null; s.money[seat] -= T.price; s.own[i] = seat; s.log = T.name + '을(를) 샀어요! −' + T.price + '만'; }
      else { if (s.own[i] !== seat || s.lv[i] >= 3 || s.money[seat] < buildCost(i)) return null; s.money[seat] -= buildCost(i); s.lv[i]++; s.log = T.name + '에 집을 지었어요! (' + s.lv[i] + '채)'; }
    } else s.log = '그냥 지나가요.';
    return next(s);
  }
  return null;
}
export const turn = s => s.turn;
export const auto = s => (s.ph === 'roll' ? { k: 'roll' } : { k: 'no' });
export const info = (s, seat) => (arr(s.out)[seat] ? '파산' : arr(s.money)[seat] + '만');
export const stat = s => ['남은 차례', Math.max(0, TURNS * arr(s.pos).length - s.n) + '번'];
