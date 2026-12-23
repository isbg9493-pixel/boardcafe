// 🎯 도블 규칙 — 어느 두 카드를 골라도 같은 그림은 딱 하나(그림 57종 · 카드 57장 · 한 장에 8개)
// 그림 세트 여러 벌(SETS) 중 하나를 판마다 고르고(set), 그림 배치도 판마다 바꾼다(sd)
// 상태 s = { set, sd, deck[57], di(다음에 뽑을 곳), c(가운데 카드), h[자리별 내 카드], sc[자리별 점수], n(지나간 판), got?(방금 맞힌 자리, 넘김은 -1), win?, pts?, why? }
// 가운데 카드와 내 카드에 같이 있는 그림을 먼저 누르면 1점 → 내 카드가 가운데로 가고 새 카드를 받는다
import { finish, shuffle, arr } from '../place.js';
export const ROUNDS = 15;
export const CARDS = (() => {
  const n = 7, cards = [];
  for (let i = 0; i <= n; i++) cards.push([0, ...Array.from({ length: n }, (_, j) => j + 1 + i * n)]);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cards.push([i + 1, ...Array.from({ length: n }, (_, k) => n + 1 + n * k + ((i * k + j) % n))]);
  return cards;
})();
// 그림 세트(각 57종) — 판마다 하나를 무작위로 고른다. 글자 하나가 여러 코드로 된 이모지(국기 등)도 있어 낱자 단위로 자른다
const cut = str => [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(str)].map(x => x.segment);
export const SETS = [
  { name: '이것저것', syms: ['🍎', '🚗', '🐶', '⭐', '🌈', '🎈', '🍕', '⚽', '🐱', '🌙', '🔥', '🎁', '🍩', '🚀', '🐸', '🌻', '❄️', '🎵', '🍉', '🚲', '🐧', '☂️', '⚡', '🔑', '🍦', '✈️', '🦋', '🌵', '💎', '🎨', '🍔', '⛵', '🐢', '🍄', '🧲', '📚', '🍓', '🚌', '🐝', '🌍', '🕰️', '🎯', '🥕', '🚁', '🐙', '🍀', '🔔', '✏️', '🍌', '🚂', '🦊', '☀️', '🧩', '👑', '🥨', '⚓', '🐳'] },
  // 서로 닮은 그림(햄스터·병아리·물고기 둘·호랑이 둘)은 다른 동물로 바꿨다(2026-12-23)
  { name: '동물', syms: cut('🐶🐱🐭🦌🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦🦩🦆🦅🦉🦇🐺🐗🐴🦄🐝🐛🦋🐌🐞🐜🐢🐍🦎🐙🦑🦐🦀🐡🦞🦜🐬🐳🦈🐊🦃🦓🦍🐘🦛🦏🐪🦒🦘🦔') },
  { name: '먹을거리', syms: cut('🍎🍐🍊🍋🍌🍉🍇🍓🍈🍒🍑🥭🍍🥥🥝🍅🍆🥑🥦🥬🥒🌽🥕🧄🧅🥔🍠🥐🍞🥖🥨🧀🥚🍳🥞🧇🥓🍗🍖🌭🍔🍟🍕🥪🌮🌯🥗🍝🍜🍣🍤🍙🍚🍩🍪🎂🍭') },
  // 국기는 돌리면 다른 나라 국기와 똑같아 보이는 것이 있어서(인도네시아 ↔ 폴란드, 오스트리아 ↔ 페루 …) 늘 바로 세워서 그린다(upright). 바로 세워도 헷갈리는 폴란드·아일랜드는 뺐다(2026-12-23)
  { name: '세계 국기', upright: true, syms: cut('🇰🇷🇯🇵🇨🇳🇺🇸🇬🇧🇫🇷🇩🇪🇮🇹🇪🇸🇨🇦🇧🇷🇦🇺🇮🇳🇷🇺🇲🇽🇹🇭🇻🇳🇵🇭🇮🇩🇲🇾🇸🇬🇹🇷🇪🇬🇿🇦🇳🇬🇰🇪🇦🇷🇨🇱🇵🇪🇨🇴🇨🇺🇯🇲🇸🇪🇳🇴🇫🇮🇩🇰🇳🇱🇧🇪🇨🇭🇦🇹🇰🇿🇬🇷🇵🇹🇱🇰🇺🇦🇨🇿🇭🇺🇸🇦🇦🇪🇮🇱🇮🇷🇵🇰🇧🇩🇳🇵🇲🇳🇳🇿🇲🇦') },
];
export const SYMS = SETS[0].syms;

export function init(n) {
  const deck = shuffle(CARDS.map((_, i) => i));
  return { deck, di: n + 1, h: deck.slice(0, n), c: deck[n], sc: Array(n).fill(0), n: 0, set: Math.floor(Math.random() * SETS.length), sd: 1 + Math.floor(Math.random() * 99999) };   // set = 그림 세트 · sd = 이번 판의 그림 배치 씨앗(같은 카드라도 판마다 배치가 다르다)
}
export const common = (a, b) => CARDS[a].find(x => CARDS[b].includes(x));

// mv = { sym, c } 그림을 눌렀다 · { skip: true, c } 시간이 다 돼 넘긴다. c = 누를 때 본 가운데 카드(그 사이 바뀌었으면 무효)
export function move(s, seat, mv) {
  if (!s || s.win != null || !mv || mv.c !== s.c) return null;
  const deck = arr(s.deck), h = arr(s.h), sc = arr(s.sc), out = { deck, di: s.di + 1, h: [...h], sc: [...sc], c: s.c, n: s.n + 1, set: s.set || 0, sd: s.sd || 0 };
  if (mv.skip) { out.c = deck[s.di]; out.got = -1; }
  else {
    if (h[seat] == null || !CARDS[s.c].includes(mv.sym) || !CARDS[h[seat]].includes(mv.sym)) return null;
    out.sc[seat]++; out.c = h[seat]; out.h[seat] = deck[s.di]; out.got = seat;
  }
  if (out.n >= ROUNDS || out.di >= deck.length) finish(out, out.sc, 'score');
  return out;
}
export const turn = () => -1;
export const tick = (s, now, sec) => (now > s.ta + sec * 1000 ? { skip: true, c: s.c } : null);   // 아무도 못 찾으면 가운데 카드를 넘긴다
export const info = (s, seat) => (arr(s.sc)[seat] || 0) + '점';
export const stat = s => [SETS[s.set || 0].name + ' · 남은 판', Math.max(0, ROUNDS - s.n)];

export function bots(s, list, now) { if (now < s.ta + 3500 + ((s.n * 977 + s.c * 131) % 3500)) return null; const seat = list[(s.n + s.c) % list.length]; return { seat, mv: { sym: common(s.c, arr(s.h)[seat]), c: s.c } }; }
