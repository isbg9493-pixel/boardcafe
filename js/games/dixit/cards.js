// 🎨 딕싯 그림 카드 84장 — **원작 그림을 쓰지 않고 새로 그린다**(SVG, 파일 없음). 도형 낱개(SHAPES)와 배경(BGS)을 틀(짜임새)에 넣어
// 정해진 씨앗으로 84장을 만든다 → 어느 기기에서나 같은 번호는 같은 그림. 카드마다 떠올릴 만한 낱말(tags)이 붙는다(봇의 힌트·고르기·투표에 씀).
// 그림은 일부러 '뜻이 여러 가지로 읽히게': 아주 큰 것과 아주 작은 사람, 갇힌 것, 길 끝에 있는 것, 여럿 가운데 다른 하나, 물에 비친 것, 실려 가는 것, 나란한 둘.
const INK = '#2b2540';
// 도형: (채움색 c, 덧색 a) → 원점 가운데, 대략 ±40 안에 그린 SVG 조각. [그리기, 낱말들]
const SHAPES = {
  moon: [(c) => `<path d="M8-36a36 36 0 1 0 28 54a30 30 0 1 1-28-54z" fill="${c}"/>`, ['밤', '꿈', '외로움']],
  sun: [(c, a) => `<g stroke="${a}" stroke-width="5" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(d => `<line x1="0" y1="-30" x2="0" y2="-40" transform="rotate(${d})"/>`).join('')}</g><circle r="24" fill="${c}"/>`, ['희망', '아침', '따뜻함']],
  star: [(c) => `<path d="M0-36 9-11 36-11 14 5 22 32 0 16-22 32-14 5-36-11-9-11z" fill="${c}"/>`, ['소원', '꿈', '반짝임']],
  cloud: [(c) => `<g fill="${c}"><circle cx="-18" cy="4" r="16"/><circle cx="2" cy="-8" r="20"/><circle cx="22" cy="4" r="15"/><rect x="-18" y="2" width="40" height="18" rx="9"/></g>`, ['하늘', '포근함', '떠돌기']],
  tree: [(c, a) => `<rect x="-5" y="4" width="10" height="34" rx="3" fill="${a}"/><g fill="${c}"><circle cx="-14" cy="-6" r="17"/><circle cx="14" cy="-6" r="17"/><circle cy="-22" r="19"/></g>`, ['자람', '쉼', '오래됨']],
  house: [(c, a) => `<rect x="-24" y="-6" width="48" height="42" fill="${c}"/><path d="M-32-4 0-36 32-4z" fill="${a}"/><rect x="-7" y="12" width="14" height="24" rx="2" fill="${INK}"/><rect x="10" y="4" width="10" height="10" fill="#ffe08a"/>`, ['집', '가족', '그리움']],
  door: [(c, a) => `<path d="M-20 38V-18a20 20 0 0 1 40 0v56z" fill="${c}"/><path d="M-12 38V-16a12 14 0 0 1 24 0v54z" fill="${a}"/><circle cx="7" cy="8" r="3" fill="${INK}"/>`, ['시작', '비밀', '선택']],
  key: [(c) => `<g fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"><circle cy="-22" r="12"/><path d="M0-10v46M0 22h12M0 34h9"/></g>`, ['비밀', '답', '열림']],
  bird: [(c, a) => `<ellipse rx="22" ry="14" fill="${c}"/><circle cx="20" cy="-10" r="10" fill="${c}"/><path d="M29-10l11 3-11 4z" fill="${a}"/><path d="M-6-4c-16-22-30-14-30-14 8 2 12 12 20 18z" fill="${a}"/><circle cx="23" cy="-12" r="2" fill="${INK}"/>`, ['자유', '소식', '떠남']],
  boat: [(c, a) => `<path d="M-34 10h68l-12 22h-44z" fill="${c}"/><rect x="-2" y="-34" width="4" height="46" fill="${INK}"/><path d="M4-32 28 6H4z" fill="${a}"/><path d="M-4-24-22 6h18z" fill="#fff"/>`, ['여행', '모험', '떠남']],
  fish: [(c, a) => `<ellipse rx="26" ry="14" fill="${c}"/><path d="M-22 0-40-14v28z" fill="${a}"/><circle cx="14" cy="-4" r="3" fill="${INK}"/>`, ['물', '조용함', '헤엄']],
  whale: [(c, a) => `<path d="M-38 6c0-24 22-32 44-30 22 2 32 16 32 30 0 10-12 18-38 18s-38-6-38-18z" fill="${c}"/><path d="M34-4c6-12 2-22 10-28 0 12 6 14 0 28z" fill="${c}"/><circle cx="-20" cy="2" r="3" fill="${INK}"/><path d="M-6-26c0-10-8-12-10-14M-6-26c0-10 8-12 10-14" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>`, ['거대함', '깊음', '신비']],
  lighthouse: [(c, a) => `<path d="M-12 38-8-18h16l4 56z" fill="${c}"/><path d="M-10 6h20l1 12h-22z" fill="${a}"/><rect x="-11" y="-30" width="22" height="13" fill="#ffe08a"/><path d="M-14-30 0-42l14 12z" fill="${a}"/><path d="M11-24 44-36v24z" fill="#ffe08a" opacity=".5"/>`, ['길잡이', '기다림', '빛']],
  clock: [(c, a) => `<circle r="32" fill="${c}"/><circle r="26" fill="#fff8e7"/><path d="M0 0V-18M0 0l12 8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle r="3" fill="${a}"/>`, ['시간', '기다림', '서두름']],
  umbrella: [(c, a) => `<path d="M-36 0a36 36 0 0 1 72 0z" fill="${c}"/><path d="M-12 0a12 30 0 0 1 24 0z" fill="${a}"/><path d="M0 0v30a7 7 0 0 0 14 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`, ['비', '보호', '숨기']],
  balloon: [(c, a) => `<path d="M0-40c20 0 28 16 28 28 0 16-16 26-22 34h-12c-6-8-22-18-22-34 0-12 8-28 28-28z" fill="${c}"/><path d="M0-40c8 0 10 16 10 28 0 16-4 26-6 34h-8c-2-8-6-18-6-34 0-12 2-28 10-28z" fill="${a}"/><rect x="-8" y="28" width="16" height="12" rx="2" fill="#8a5a2b"/>`, ['모험', '설렘', '높이']],
  stairs: [(c) => `<path d="M-36 38v-14h18v-14h18v-14h18v-14h18v56z" fill="${c}"/>`, ['올라감', '노력', '한 걸음']],
  ladder: [(c) => `<g stroke="${c}" stroke-width="5" stroke-linecap="round"><path d="M-12 40V-40M12 40V-40"/><path d="M-12-28h24M-12-12h24M-12 4h24M-12 20h24M-12 34h24"/></g>`, ['도전', '오르기', '닿고 싶음']],
  book: [(c, a) => `<path d="M0-18c-12-8-26-8-36-4v44c10-4 24-4 36 4 12-8 26-8 36-4v-44c-10-4-24-4-36 4z" fill="${c}"/><path d="M0-18v44" stroke="${INK}" stroke-width="3"/><path d="M-28-6c8-2 14-2 22 2M-28 6c8-2 14-2 22 2M6-4c8-4 14-4 22-2" stroke="${a}" stroke-width="3" fill="none"/>`, ['이야기', '배움', '상상']],
  candle: [(c, a) => `<rect x="-9" y="-6" width="18" height="44" rx="3" fill="${c}"/><path d="M0-38c10 10 10 20 0 28-10-8-10-18 0-28z" fill="${a}"/><path d="M0-26c4 5 4 9 0 13-4-4-4-8 0-13z" fill="#fff4b0"/>`, ['기도', '작은 빛', '조용함']],
  crown: [(c, a) => `<path d="M-32 24-36-18l18 16L0-30l18 28 18-16-4 42z" fill="${c}"/><circle cx="0" cy="10" r="5" fill="${a}"/><circle cx="-18" cy="12" r="3" fill="${a}"/><circle cx="18" cy="12" r="3" fill="${a}"/>`, ['왕', '욕심', '자랑']],
  heart: [(c) => `<path d="M0 34C-40 6-36-28-16-28c8 0 14 6 16 12 2-6 8-12 16-12 20 0 24 34-16 62z" fill="${c}"/>`, ['사랑', '마음', '두근거림']],
  eye: [(c, a) => `<path d="M-38 0c16-24 60-24 76 0-16 24-60 24-76 0z" fill="#fff8e7"/><circle r="15" fill="${c}"/><circle r="7" fill="${INK}"/><circle cx="4" cy="-4" r="3" fill="#fff"/><path d="M-38 0c16-24 60-24 76 0" stroke="${a}" stroke-width="4" fill="none"/>`, ['지켜봄', '비밀', '궁금함']],
  mask: [(c, a) => `<path d="M-28-30h56v30c0 22-14 36-28 36s-28-14-28-36z" fill="${c}"/><ellipse cx="-12" cy="-8" rx="7" ry="5" fill="${INK}"/><ellipse cx="12" cy="-8" rx="7" ry="5" fill="${INK}"/><path d="M-12 14c8 8 16 8 24 0" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round"/>`, ['숨김', '거짓', '연극']],
  cat: [(c, a) => `<path d="M-18 38c-6-20-4-36 4-46l-6-18 12 8c4-2 12-2 16 0l12-8-6 18c8 10 10 26 4 46z" fill="${c}"/><circle cx="-6" cy="-10" r="3" fill="${a}"/><circle cx="8" cy="-10" r="3" fill="${a}"/><path d="M18 34c16 0 18-14 12-22" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>`, ['호기심', '혼자', '몰래']],
  person: [(c) => `<circle cy="-26" r="10" fill="${c}"/><path d="M-14 38-8-12h16l6 50z" fill="${c}"/>`, ['아이', '작음', '혼자']],
  mountain: [(c, a) => `<path d="M-40 38 0-38l40 76z" fill="${c}"/><path d="M-10-20 0-38l10 18-5 6-5-6-5 6z" fill="${a}"/>`, ['도전', '멀리', '높음']],
  window: [(c, a) => `<rect x="-26" y="-34" width="52" height="68" rx="4" fill="${c}"/><rect x="-19" y="-27" width="38" height="54" fill="${a}"/><path d="M0-27v54M-19 0h38" stroke="${c}" stroke-width="5"/>`, ['바깥', '기다림', '엿보기']],
  cage: [(c) => `<g fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"><path d="M-28 36V-6a28 30 0 0 1 56 0v42z"/><path d="M-14 36V-28M0 36V-36M14 36V-28"/><path d="M-30 36h60"/><circle cy="-40" r="4"/></g>`, ['갇힘', '답답함', '보호']],
  kite: [(c, a) => `<path d="M0-38 24-6 0 26-24-6z" fill="${c}"/><path d="M0-38v64M-24-6h48" stroke="${a}" stroke-width="3"/><path d="M0 26c8 6-6 10 2 16" stroke="${INK}" stroke-width="2.5" fill="none"/>`, ['바람', '놀이', '놓아줌']],
  flower: [(c, a) => `<path d="M0 6v34" stroke="#3d8b4f" stroke-width="5" stroke-linecap="round"/><g fill="${c}">${[0, 60, 120, 180, 240, 300].map(d => `<ellipse cy="-20" rx="9" ry="14" transform="translate(0 -6) rotate(${d} 0 0)"/>`).join('')}</g><circle cy="-6" r="8" fill="${a}"/>`, ['봄', '선물', '피어남']],
  mushroom: [(c, a) => `<path d="M-34-2a34 30 0 0 1 68 0z" fill="${c}"/><rect x="-10" y="-2" width="20" height="38" rx="8" fill="#fff8e7"/><circle cx="-14" cy="-16" r="5" fill="${a}"/><circle cx="10" cy="-20" r="6" fill="${a}"/><circle cx="20" cy="-8" r="3" fill="${a}"/>`, ['숲', '이상함', '마법']],
  cup: [(c, a) => `<path d="M-24-4h48v14a24 24 0 0 1-48 0z" fill="${c}"/><path d="M24 0c14 0 14 18 0 18" stroke="${c}" stroke-width="5" fill="none"/><path d="M-8-14c-6-8 6-10 0-20M8-14c-6-8 6-10 0-20" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>`, ['쉼', '수다', '따뜻함']],
  pawn: [(c) => `<circle cy="-24" r="12" fill="${c}"/><path d="M-10-12h20l6 34h-32z" fill="${c}"/><rect x="-22" y="22" width="44" height="12" rx="4" fill="${c}"/>`, ['작전', '차례', '희생']],
  lamp: [(c, a) => `<rect x="-3" y="-14" width="6" height="52" fill="${c}"/><path d="M-12-14h24l-5-20h-14z" fill="${a}"/><circle cy="-22" r="18" fill="${a}" opacity=".28"/><rect x="-10" y="34" width="20" height="5" fill="${c}"/>`, ['밤길', '기다림', '혼자']],
  butterfly: [(c, a) => `<g fill="${c}"><path d="M0 0c-30-34-44-10-30 6-12 8-2 28 30 4z"/><path d="M0 0c30-34 44-10 30 6 12 8 2 28-30 4z"/></g><rect x="-2.5" y="-14" width="5" height="34" rx="2.5" fill="${INK}"/><circle cx="-18" cy="-4" r="4" fill="${a}"/><circle cx="18" cy="-4" r="4" fill="${a}"/>`, ['변화', '가벼움', '봄']],
  feather: [(c, a) => `<path d="M-20 36C-26-6 0-38 26-38c2 30-14 60-46 74z" fill="${c}"/><path d="M-22 40C-8 12 8-10 24-34" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>`, ['가벼움', '글', '떨어짐']],
  anchor: [(c) => `<g fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"><circle cy="-30" r="7"/><path d="M0-22v56M-16-8h32M-28 12c2 16 14 22 28 22s26-6 28-22"/></g>`, ['멈춤', '무거움', '붙잡음']],
  bottle: [(c, a) => `<path d="M-8-40h16v14c12 6 16 14 16 24v34a6 6 0 0 1-6 6h-36a6 6 0 0 1-6-6V-2c0-10 4-18 16-24z" fill="${c}" opacity=".55"/><rect x="-9" y="-44" width="18" height="8" rx="2" fill="${a}"/>`, ['편지', '가둠', '간직함']],
  snail: [(c, a) => `<path d="M-36 30c0-10 10-12 18-12h44c8 0 10 12 0 12z" fill="${a}"/><circle cx="-2" cy="6" r="22" fill="${c}"/><path d="M-2 6a8 8 0 1 1 8 8" stroke="${INK}" stroke-width="3" fill="none"/><path d="M26 20c4-10 4-18 10-24M22 20c2-10 0-16 2-24" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>`, ['느림', '끈기', '집']],
  drop: [(c) => `<path d="M0-38c18 24 26 36 26 50a26 26 0 0 1-52 0c0-14 8-26 26-50z" fill="${c}"/><path d="M-12 12a12 12 0 0 0 8 12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`, ['눈물', '비', '슬픔']],
};
// 배경: [위 색, 아래 색, 땅(종류·색), 물체 기본 색들, 낱말들]
const BGS = {
  night: ['#16214f', '#3a3f8f', ['hill', '#1c2b4a'], ['#ffe08a', '#f4f1ff', '#ff9fb2', '#8fd3ff'], ['밤', '고요']],
  dawn: ['#ffb38a', '#ffe7b8', ['hill', '#7a5ea8'], ['#5b3f9c', '#e2507a', '#fff8e7', '#2f6f8f'], ['새벽', '시작']],
  sunset: ['#ff7a59', '#ffd27a', ['hill', '#5a2a4a'], ['#3a1f4a', '#fff8e7', '#b0235f', '#215a6f'], ['저녁', '끝']],
  sea: ['#8fd9ff', '#e4f7ff', ['sea', '#2b7fb8'], ['#ff6b5e', '#ffd04a', '#fff', '#254a8f'], ['바다', '넓음']],
  forest: ['#bfe8a8', '#f1f9d0', ['hill', '#2f7d4f'], ['#c2452f', '#7a4a2a', '#fff8e7', '#3b4fa8'], ['숲', '숨음']],
  desert: ['#ffe4a0', '#fff3d2', ['dune', '#e0a45a'], ['#b5442e', '#3b6ea8', '#5a3a7a', '#2f7d6f'], ['사막', '목마름']],
  snow: ['#cfe6ff', '#f6fbff', ['hill', '#ffffff'], ['#2f5fa8', '#d6455f', '#3a3a5a', '#e89a2a'], ['겨울', '차가움']],
  dream: ['#7a4fd0', '#f3a6d8', ['none', ''], ['#fff8e7', '#ffe08a', '#7fe0d0', '#2b2540'], ['꿈', '이상함']],
  cave: ['#2a2238', '#5a4a6a', ['floor', '#1a1524'], ['#ffd04a', '#7fe0d0', '#ff8a6b', '#f4f1ff'], ['어둠', '두려움']],
  sky: ['#4fa8ff', '#c8ecff', ['none', ''], ['#fff', '#ffd04a', '#ff6b8a', '#1f3f8f'], ['하늘', '자유']],
  storm: ['#3d4a5f', '#8a97a8', ['sea', '#27384f'], ['#ffe08a', '#f4f1ff', '#ff6b5e', '#8fd3ff'], ['폭풍', '걱정']],
  gold: ['#f2b233', '#fff0b8', ['floor', '#b8741f'], ['#7a2f1f', '#2b2540', '#fff8e7', '#2f7d6f'], ['보물', '따뜻함']],
};
// 씨앗 있는 무작위(어느 기기에서나 같은 그림)
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const put = (k, x, y, sc, c, a, extra = '') => `<g transform="translate(${x} ${y}) scale(${sc})" ${extra}>${SHAPES[k][0](c, a)}</g>`;
const SK = Object.keys(SHAPES), BK = Object.keys(BGS);
const BIG = ['moon', 'whale', 'clock', 'eye', 'tree', 'door', 'heart', 'mask', 'key', 'crown', 'mushroom', 'book', 'cat', 'lighthouse', 'mountain'];
const SMALL = ['bird', 'fish', 'star', 'heart', 'butterfly', 'flower', 'candle', 'key', 'person', 'cat', 'moon', 'drop', 'feather'];
const TOP = ['moon', 'sun', 'star', 'cloud', 'door', 'key', 'crown', 'heart', 'window', 'house', 'clock', 'eye'];
const LIFT = ['balloon', 'bird', 'kite', 'umbrella', 'cloud', 'butterfly'];
const LOAD = ['house', 'person', 'book', 'anchor', 'heart', 'key', 'cat', 'boat', 'clock'];
// 틀 여덟 가지: (r, 팔레트) → { 그림 조각, 쓰인 도형들, 틀의 낱말 }
const FRAMES = [
  (r, P, pk) => { const A = pk(BIG); return { g: put(A, 100, 128, 2.3, P[0], P[1]) + put('person', 100, 252, .55, P[3], P[3]), sh: [A], t: ['거대함', '두려움', '마주 봄'] }; },
  (r, P, pk) => { const A = pk(TOP), B = pk(['tree', 'house', 'person', 'boat', 'cat', 'lamp', 'flower', 'lighthouse']); return { g: put(A, 100, 80, 1.25, P[0], P[1]) + `<path d="M100 122V200" stroke="${P[2]}" stroke-width="2.5" stroke-dasharray="4 7"/>` + put(B, 100, 232, 1.05, P[2], P[3]), sh: [A, B], t: ['이어짐', '그리움', '멀리'] }; },
  (r, P, pk) => { const C = pk(['cage', 'bottle', 'window']), A = pk(SMALL); return { g: (C === 'cage' ? '' : put(C, 100, 150, 2.5, P[1], '#fff8e7')) + put(A, 100, C === 'bottle' ? 172 : 156, .95, P[0], P[2]) + (C === 'cage' ? put(C, 100, 150, 2.4, P[3], P[3]) : ''), sh: [C, A], t: ['갇힘', '간직함', '꺼내 줘'] }; },
  (r, P, pk) => { const L = pk(['ladder', 'stairs']), A = pk(TOP); return { g: put(A, L === 'ladder' ? 100 : 150, 64, 1.1, P[0], P[1]) + (L === 'ladder' ? put(L, 100, 196, 1.9, P[2], P[2]) : put(L, 92, 214, 2.1, P[2], P[2])) + put('person', L === 'ladder' ? 100 : 44, L === 'ladder' ? 262 : 222, .42, P[3], P[3]), sh: [L, A], t: ['닿고 싶음', '노력', '꿈'] }; },
  (r, P, pk) => { const A = pk(SMALL.filter(x => x !== 'person')), n = 6, odd = Math.floor(r() * n); let g = ''; for (let i = 0; i < n; i++) g += put(A, 50 + (i % 2) * 100 + (r() - .5) * 18, 62 + Math.floor(i / 2) * 84 + (r() - .5) * 14, .82, i === odd ? P[2] : P[0], i === odd ? P[0] : P[1], `opacity="${i === odd ? 1 : .92}"`); return { g, sh: [A], t: ['다름', '혼자', '무리'] }; },
  (r, P, pk) => { const A = pk(['moon', 'tree', 'house', 'boat', 'lighthouse', 'mountain', 'bird', 'balloon', 'crown', 'person']), B = pk(SK.filter(x => x !== A && !['ladder', 'stairs', 'cage', 'bottle', 'window', 'person'].includes(x))); return { g: put(A, 100, 108, 1.5, P[0], P[1]) + `<rect x="0" y="170" width="200" height="130" fill="${P[3]}" opacity=".22"/>` + `<g transform="translate(100 232) scale(1.5 -1.5)" opacity=".5">${SHAPES[B][0](P[2], P[1])}</g>`, sh: [A, B], t: ['다른 모습', '속마음', '비침'] }; },
  (r, P, pk) => { const A = pk(LIFT), B = pk(LOAD); return { g: put(A, 100, 76, 1.45, P[0], P[1]) + `<path d="M100 132V196" stroke="${P[3]}" stroke-width="2.5"/>` + put(B, 100, 226, .95, P[2], P[3]), sh: [A, B], t: ['실려 감', '떠남', '가벼워짐'] }; },
  (r, P, pk) => { const A = pk(SK.filter(x => !['ladder', 'stairs', 'cage', 'bottle', 'window'].includes(x))), B = pk(SK.filter(x => x !== A && !['ladder', 'stairs', 'cage', 'bottle', 'window'].includes(x))); return { g: put(A, 64, 168, 1.35, P[0], P[1]) + put(B, 146, 206, .8, P[2], P[3]) + put('star', 150, 60, .35, P[1], P[1]) + put('star', 44, 44, .22, P[1], P[1]), sh: [A, B], t: ['친구', '어울림', '서로 다름'] }; },
];
const ground = ([k, c]) => (k === 'hill' ? `<path d="M0 250c40-26 70-26 100-8s70 6 100-14v72H0z" fill="${c}"/>` : k === 'sea' ? `<path d="M0 232c20-8 30 8 50 0s30 8 50 0 30 8 50 0 30 8 50 0v68H0z" fill="${c}"/>` : k === 'dune' ? `<path d="M0 262c50-30 90-10 120 4s60-4 80-14v48H0z" fill="${c}"/>` : k === 'floor' ? `<rect y="256" width="200" height="44" fill="${c}"/>` : '');
// 84장을 한 번만 만들어 둔다
export const COUNT = 84;
const MADE = (() => {
  const out = [], seen = new Set();
  for (let seed = 1; out.length < COUNT && seed < 4000; seed++) {
    const r = rng(seed * 7919), pk = a => a[Math.floor(r() * a.length)], bk = BK[(out.length + Math.floor(r() * 3)) % BK.length], B = BGS[bk], fi = (out.length * 3 + Math.floor(r() * 2)) % FRAMES.length;
    const P = [...B[3]].sort(() => r() - .5), f = FRAMES[fi](r, P, pk), sig = fi + ':' + f.sh.join('+');
    if (seen.has(sig)) continue; seen.add(sig);
    const dots = Array.from({ length: 9 }, () => `<circle cx="${Math.round(r() * 200)}" cy="${Math.round(r() * 150)}" r="${(1 + r() * 1.8).toFixed(1)}" fill="#fff" opacity="${(.25 + r() * .4).toFixed(2)}"/>`).join('');
    const tags = [...new Set([...f.sh.flatMap(k => SHAPES[k][1]), ...B[4], ...f.t])];
    out.push({ svg: `<defs><linearGradient id="dxg${out.length}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B[0]}"/><stop offset="1" stop-color="${B[1]}"/></linearGradient></defs><rect width="200" height="300" fill="url(#dxg${out.length})"/>${dots}${ground(B[2])}${f.g}`, tags, sh: f.sh, bg: bk });
  }
  return out;
})();
export const tagsOf = c => (MADE[c] ? MADE[c].tags : []);
export const cardSvg = c => `<svg class="dx-art" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="그림 카드 ${c + 1}번" xmlns="http://www.w3.org/2000/svg">${MADE[c] ? MADE[c].svg : ''}</svg>`;
// 두 카드가 얼마나 닮았나(같이 가진 낱말 수) — 봇이 힌트에 맞는 카드를 고를 때
export const fit = (c, word) => (tagsOf(c).includes(word) ? 1 : 0);
