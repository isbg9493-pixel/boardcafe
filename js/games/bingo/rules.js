// 🔤 주제 빙고 — 테이블 게임용 껍데기(방에서 2~6명 · 리그전 · 팀 대 팀). 규칙 계산은 party/bingo.js
// 테이블 상태 S = { p: 빙고 상태({ ph: fill | call | end, order['k자리'…], turn, called[] }), x: { topic(주제), size(3), goal(2줄), b: { 자리: { 칸: 낱말 } } }, n, ta, win?, pts?, why? }
// 흐름: 채우기(FILL 초 · 모두 다 채우면 바로) → 돌아가며 부르기 → 누가 goal 줄을 만들면 끝(더 부를 낱말이 아무에게도 없어도 끝). 주제는 무작위
import * as B from '../../party/bingo.js';
import { finish, arr } from '../place.js';
export const FILL = 90, SIZE = 3, LINES = 2;
// 주제마다 봇이 쓸 낱말(흔한 것부터) — 테이블판 주제는 여기 있는 것 가운데 고른다('우리 반 친구 이름'처럼 봇이 모르는 주제는 뺐다)
export const WORDS = {
  '과일': '사과 배 포도 딸기 수박 바나나 귤 복숭아 참외 감 키위 망고 자두 파인애플 체리 멜론', '동물': '강아지 고양이 토끼 호랑이 사자 코끼리 기린 원숭이 곰 돼지 소 말 여우 늑대 판다 다람쥐',
  '나라 이름': '한국 미국 일본 중국 영국 프랑스 독일 캐나다 호주 인도 브라질 러시아 이탈리아 스페인 베트남 태국', '우리나라 도시': '서울 부산 대구 인천 광주 대전 울산 제주 통영 창원 진주 수원 전주 춘천 경주 여수',
  '음식': '김치 비빔밥 불고기 떡볶이 라면 김밥 피자 치킨 햄버거 짜장면 돈가스 냉면 만두 된장찌개 삼겹살 파스타', '직업': '선생님 의사 경찰 소방관 요리사 가수 간호사 과학자 화가 운동선수 판사 농부 기자 배우 군인 조종사',
  '운동 경기': '축구 야구 농구 배구 수영 태권도 달리기 탁구 배드민턴 골프 테니스 양궁 스케이트 유도 피구 줄넘기', '탈것': '자동차 버스 기차 비행기 배 자전거 지하철 택시 오토바이 트럭 헬리콥터 킥보드 소방차 구급차 요트 로켓',
  '학교에 있는 것': '칠판 책상 의자 교과서 연필 지우개 급식실 운동장 도서관 사물함 시계 컴퓨터 분필 실내화 필통 텔레비전', '채소': '배추 무 당근 오이 양파 감자 고구마 시금치 상추 파 마늘 고추 호박 브로콜리 가지 토마토',
  '색깔': '빨강 파랑 노랑 초록 주황 보라 분홍 하양 검정 회색 갈색 하늘색 연두 남색 금색 은색', '악기': '피아노 기타 바이올린 드럼 리코더 장구 북 플루트 트럼펫 첼로 하모니카 꽹과리 탬버린 실로폰 가야금 단소',
  '바다 생물': '고래 상어 문어 오징어 돌고래 거북 게 새우 해파리 불가사리 조개 멸치 고등어 가오리 해마 물개', '곤충': '나비 벌 개미 잠자리 매미 메뚜기 무당벌레 사슴벌레 장수풍뎅이 모기 파리 귀뚜라미 사마귀 반딧불이 나방 방아깨비',
  '꽃과 나무': '장미 튤립 해바라기 무궁화 벚꽃 민들레 개나리 진달래 소나무 은행나무 단풍나무 코스모스 국화 동백 대나무 백합', '과자·간식': '초콜릿 사탕 젤리 아이스크림 쿠키 케이크 떡 빵 팝콘 도넛 와플 붕어빵 호떡 핫도그 과자 푸딩',
  '몸의 부분': '머리 눈 코 입 귀 손 발 팔 다리 어깨 무릎 배 등 목 손가락 발가락', '역사 인물': '세종대왕 이순신 유관순 안중근 김구 신사임당 장영실 광개토대왕 김유신 정약용 이황 이이 윤봉길 안창호 왕건 강감찬',
};
Object.keys(WORDS).forEach(k => { WORDS[k] = WORDS[k].split(' '); });
export const init = n => ({ p: { ph: 'fill' }, x: { topic: Object.keys(WORDS)[Math.floor(Math.random() * Object.keys(WORDS).length)], size: SIZE, goal: LINES, seats: n }, n: 0 });
export const boardOf = (S, seat) => ((S.x && S.x.b) || {})[seat] || {};
export const sec = (S, base) => (S.p.ph === 'fill' ? FILL : base);   // 이 단계의 제한 시간(테이블 시계가 쓴다)
const seatOf = key => +String(key).slice(1);
const allFull = S => Array.from({ length: S.x.seats }, (_, i) => B.filled(boardOf(S, i), S.x.size)).every(v => v >= S.x.size * S.x.size);
function settle(S, p, now) {
  const x = S.x, set = B.calledSet(p), seats = Array.from({ length: x.seats }, (_, i) => i), ln = seats.map(i => B.lines(boardOf(S, i), x.size, set));
  const out = { p, x, n: (S.n || 0) + 1 }; if (now != null) out.ta = now;
  if (Math.max(...ln) >= x.goal || seats.every(i => !B.callable(boardOf(S, i), x.size, set).length)) { p.ph = 'end'; return finish(out, seats.map(i => ln[i] * 100 + B.marks(boardOf(S, i), x.size, set).filter(Boolean).length), 'score'); }
  return out;
}
// mv = { k: 'w', i, w }(칸에 낱말 쓰기) · { k: 'start' }(채우기 끝) · { k: 'call', w } · { k: 'skip' }
export function move(S, seat, mv, now) {
  if (!S || S.win != null || !mv || !S.x) return null; const p = S.p, x = S.x;
  if (p.ph === 'fill') {
    if (mv.k === 'w') {
      if (!(mv.i >= 0 && mv.i < x.size * x.size)) return null; const w = String(mv.w == null ? '' : mv.w).trim().slice(0, 12), b = Object.assign({}, x.b), mine = Object.assign({}, b[seat]);
      if ((mine[mv.i] || '') === w) return null; if (w) mine[mv.i] = w; else delete mine[mv.i]; b[seat] = mine;
      const o = { p, x: Object.assign({}, x, { b }), n: (S.n || 0) + 1 }; if (S.ta != null) o.ta = S.ta; return o;
    }
    if (mv.k !== 'start' || !(now == null || now > (S.ta || 0) + FILL * 1000 || allFull(S))) return null;
    return settle(S, { ph: 'call', order: Array.from({ length: x.seats }, (_, i) => 'k' + i), turn: 0, called: [] }, now);
  }
  if (p.ph !== 'call') return null;
  const q = mv.k === 'call' ? B.call(p, { k: 'call', w: mv.w, by: 'k' + seat }, now) : mv.k === 'skip' ? B.skip(p, 'k' + seat, now) : null;
  return q ? settle(S, q, now) : null;
}
export const turn = S => (S.p.ph === 'call' ? seatOf(arr(S.p.order)[(S.p.turn || 0) % arr(S.p.order).length]) : -1);
export function auto(S, seat) { const w = B.callable(boardOf(S, seat), S.x.size, B.calledSet(S.p)); return w.length ? { k: 'call', w: w[Math.floor(Math.random() * w.length)] } : { k: 'skip' }; }
export const tick = (S, now) => (S.p.ph === 'fill' && (now > (S.ta || 0) + FILL * 1000 || (allFull(S) && now > (S.ta || 0) + 3000)) ? { k: 'start' } : null);
// 봇: 채우는 동안 빈 칸을 하나씩 채운다(그 주제의 낱말 가운데 아직 안 쓴 것, 흔한 낱말을 더 자주). 다 채웠으면 사람을 기다린다. 부르기는 차례제(auto)
export function bots(S, list, now) {
  if (S.p.ph !== 'fill') return undefined; if (now < (S.ta || 0) + 1200) return null;
  for (const seat of list) { const b = boardOf(S, seat), have = new Set(B.cellsOf(b, S.x.size).map(B.norm)), i = B.cellsOf(b, S.x.size).findIndex(w => !B.norm(w)); if (i < 0) continue;
    const pool = (WORDS[S.x.topic] || []).filter(w => !have.has(B.norm(w))); if (!pool.length) continue;
    return { seat, mv: { k: 'w', i, w: pool[Math.floor(Math.random() * Math.random() * pool.length)] } }; }
  return null;
}
export const info = (S, seat) => (S.p.ph === 'fill' ? B.filled(boardOf(S, seat), S.x.size) + '칸 채움' : B.lines(boardOf(S, seat), S.x.size, B.calledSet(S.p)) + '줄');
export const stat = S => ['주제', S.x.topic];
export const hint = S => (S.p.ph === 'fill' ? '주제에 맞는 낱말을 칸마다 채워요' : '');
