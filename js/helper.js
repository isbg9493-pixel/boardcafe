// 🦉 게임 도우미 — 서버·AI 없이: ① 방법 세 줄 ② 자주 묻는 질문 ③ 지금 상황 한마디(tip) ④ 진행 시뮬레이션(봇들이 진짜 판·진짜 규칙으로 한 수씩)
// 게임마다 HELP[id] = { how[], faq[[질문, 답]], tip(s, seat) → 지금 이 자리가 할 일·조언, did(mv, s 뒤 상태, names, seat) → 방금 일어난 일 }
import { GAMES, SEATC, botCount, botMove } from './core.js';
import { h, clear, modal } from './util.js';
import { arr } from './games/place.js';
import * as F from './games/four/rules.js';
import { KINDS, LOSE } from './games/bluff/rules.js';
import { isEvil, ROLE, need } from './games/quest/rules.js';
import * as U from './games/rummy/rules.js';

const J = (name, a, b) => name + ((name.charCodeAt(name.length - 1) - 0xAC00) % 28 > 0 && /[가-힣]$/.test(name) ? a : b);   // 받침에 따라 조사 고르기(이/가 · 을/를)
const iga = n => (n === '나' ? '내가' : J(n, '이', '가'));

export const HELP = {
  four: {
    how: ['번갈아 돌을 한 개씩, 고른 줄의 맨 아래로 떨어뜨려요.', '가로·세로·대각선으로 내 돌 4개를 먼저 이으면 승리!', '판이 꽉 차면 비겨요.'],
    faq: [['어디를 눌러요?', '돌을 넣고 싶은 세로줄 아무 곳이나 누르면 그 줄 맨 아래 빈칸으로 떨어져요.'], ['시간 안에 못 두면?', '아무 줄에나 저절로 놓여요. 지지는 않지만 손해예요.'], ['잘하는 요령은?', '가운데 줄을 먼저 차지하면 이을 길이 많아요. 상대 돌이 3개 이어지면 꼭 막아요.']],
    tip(s, seat) {
      const cols = F.validCols(s.b), wins = p => cols.some(c => { const r = F.move(Object.assign({}, s, { turn: p }), p, c); return r && r.win === p; });
      if (wins(seat)) return '한 수로 4개가 이어지는 자리가 있어요! 가로·세로·대각선을 찬찬히 봐요 👀';
      if (wins(1 - seat)) return '위험! 상대가 다음에 4개를 이을 수 있어요. 그 자리를 먼저 막아요.';
      return s.n < 6 ? '처음에는 가운데 줄이 좋아요. 이을 수 있는 길이 가장 많거든요.' : '내 돌 2~3개가 이어진 곳을 늘리되, 그 수를 둔 뒤 상대가 바로 위에 놓아 이기지 않는지도 봐요.';
    },
    did: (mv, s, nm, seat) => iga(nm[seat]) + ' ' + (mv + 1) + '번째 줄에 돌을 떨어뜨렸어요.' + (s.win === seat ? ' 4개 완성! 🎉' : ''),
  },
  baseball: {
    how: ['서로 다른 숫자 3개로 비밀 수를 정해요(예: 4 0 7).', '번갈아 상대 수를 추리해요. 숫자와 자리가 다 맞으면 스트라이크(S), 숫자만 맞으면 볼(B).', '3스트라이크를 먼저 내면 승리! 10번씩 던져요.'],
    faq: [['아웃은 뭐예요?', '스트라이크도 볼도 아닌 숫자예요. 1S 1B 1O 이면 하나는 자리까지 맞고, 하나는 숫자만 맞고, 하나는 아예 없다는 뜻이에요. 3O(아웃!)이면 세 숫자가 모두 없어요.'], ['메모장은 어떻게 써요?', '칸을 누르면 ✕(이 자리에 이 숫자는 아님) → ○(맞음) → 지움 순서로 바뀌어요. 위쪽 숫자를 누르면 그 숫자는 아예 없다고 세 자리에 ✕가 쳐져요. 메모는 나만 보여요.'], ['먼저 던지는 사람이 유리해요?', '아니요. 먼저 던진 친구가 맞히면 뒤 친구도 마지막으로 한 번 더 던져요. 둘 다 맞히면 비겨요.'], ['같은 숫자를 두 번 써도 돼요?', '안 돼요. 세 숫자가 모두 달라야 해요. 0은 쓸 수 있어요.']],
    tip(s, seat) {
      if (s.ph === 'set') return arr(s.sec)[seat] ? '상대가 비밀 수를 정하기를 기다려요.' : '서로 다른 숫자 3개로 비밀 수를 정해요. 1 2 3처럼 뻔한 수는 피해요.';
      const mine = arr(s.log).map(x => x.split(':')).filter(x => +x[0] === seat), last = mine[mine.length - 1];
      if (!last) return '첫 수는 아무거나! 서로 다른 숫자 3개를 던져 단서를 모아요.';
      if (last[2] === '0' && last[3] === '0') return '방금 던진 ' + last[1] + '의 숫자 세 개는 정답에 없어요. 모두 빼고 생각해요.';
      return '지난 결과와 어긋나지 않는 수만 던져요. 볼(B)은 숫자는 맞으니 자리를 바꿔 보고, 스트라이크(S)는 그 자리에 그대로 둬요.';
    },
    did: (mv, s, nm, seat) => { if (mv.k !== 'g') return s.ph === 'set' ? iga(nm[seat]) + ' 비밀 수를 정했어요(상대에게는 안 보여요).' : '둘 다 비밀 수를 정했어요. 이제 번갈아 추리해요.'; const l = arr(s.log), x = (l[l.length - 1] || '').split(':'); return iga(nm[seat]) + ' ' + mv.v + '을(를) 던짐 → ' + x[2] + '스트라이크 ' + x[3] + '볼'; },
  },
  dobble: {
    how: ['가운데 카드와 내 카드에는 똑같은 그림이 딱 하나 있어요.', '먼저 찾아서 내 카드의 그 그림을 누르면 1점!', '15판 뒤 점수가 높은 순서로 순위가 정해져요.'],
    faq: [['틀리게 누르면?', '2초 동안 못 눌러요. 확실할 때 눌러요.'], ['아무도 못 찾으면?', '시간이 지나면 카드가 저절로 넘어가요.'], ['그림 크기가 달라요!', '크기와 방향이 달라도 같은 그림이면 정답이에요. 속지 마세요.']],
    tip: () => '가운데 카드의 그림 하나를 정하고 내 카드에서 찾기보다, 두 카드를 번갈아 훑어요. 크기가 달라도 같은 그림이에요. 틀리면 2초 쉬어요.',
    did: (mv, s, nm, seat) => (mv.skip ? '아무도 못 찾아서 카드가 넘어갔어요.' : iga(nm[seat]) + ' 같은 그림을 먼저 찾았어요! +1점'),
  },
  davinci: {
    how: ['내 타일은 작은 수가 왼쪽으로 줄을 서요(같은 수면 검정이 왼쪽).', '내 차례에 타일을 하나 뽑고, 친구의 숨긴 타일 하나를 골라 숫자를 맞혀요.', '맞히면 그 타일이 공개되고 한 번 더 할 수 있어요. 틀리면 방금 뽑은 내 타일이 공개돼요. 끝까지 남으면 승리!'],
    faq: [['어떻게 추리해요?', '타일은 순서대로 서 있어요. 공개된 3과 7 사이의 타일은 4·5·6 가운데 하나예요. 내 타일에 있는 숫자·색은 빼요.'], ['맞힌 뒤 멈춰도 돼요?', '네. 「멈추기」를 누르면 뽑은 타일을 숨긴 채 내 줄에 넣어요. 자신 없으면 멈추는 게 안전해요.'], ['검정과 하양은 뭐가 달라요?', '0~11이 색마다 하나씩 있어요. 같은 숫자면 검정이 왼쪽에 서요.']],
    tip: s => (s.ph === 'm' ? '맞혔어요! 한 번 더 추리할 수 있지만, 틀리면 방금 뽑은 내 타일이 공개돼요. 확실하지 않으면 멈춰요.' : '공개된 타일 바로 옆이나 사이의 타일이 맞히기 쉬워요. 맨 왼쪽은 작은 수, 맨 오른쪽은 큰 수일 때가 많아요. 내가 가진 타일은 후보에서 빼요.'),
    did: (mv, s, nm, seat) => (mv.k === 'stop' ? iga(nm[seat]) + ' 멈추고 차례를 넘겼어요.' : nm[seat] + ': ' + nm[mv.to] + '의 타일을 ' + mv.v + '(이)라고 추리 → ' + (s.lg && s.lg.ok ? '맞음! 타일 공개' : '틀림! 자기 타일 하나가 공개돼요')),
  },
  blocks: {
    how: ['조각을 하나 골라 판에 놓아요(돌리기·뒤집기 가능).', '첫 조각은 내 시작 칸을 덮고, 그다음부터는 내 조각의 꼭짓점에만 닿게! 변끼리 닿으면 안 돼요.', '아무도 더 못 놓으면 끝. 놓은 칸 수가 많은 사람이 이겨요.'],
    faq: [['왜 「놓기」가 안 눌려요?', '내 조각과 변이 닿았거나, 꼭짓점이 어디에도 안 닿았거나, 다른 조각과 겹쳤어요. 자리를 옮기거나 돌려 봐요.'], ['다른 친구 조각과는 닿아도 돼요?', '네! 다른 색과는 변이 닿아도 괜찮아요. 내 색끼리만 꼭짓점 규칙이에요.'], ['놓을 곳이 없으면?', '저절로 차례가 넘어가요. 남은 친구들은 계속 놓아요.']],
    tip(s, seat) {
      const used = (arr(s.used)[seat] || '').split('').filter(c => c === '1').length;
      return used === 0 ? '첫 조각은 표시된 내 시작 칸을 덮어야 해요. 큰 조각으로 가운데 쪽을 향해 놓아요.' : used < 8 ? '큰 조각(5칸)부터 쓰고 가운데로 뻗어요. 작은 조각은 나중에 좁은 틈에 쓸 수 있어요.' : '상대가 들어올 꼭짓점을 막으면서 내 꼭짓점은 여러 개 남겨 둬요. 이제 작은 조각으로 틈을 채워요.';
    },
    did: (mv, s, nm, seat) => iga(nm[seat]) + ' 조각을 놓았어요. 꼭짓점끼리만 닿은 게 보이죠?',
  },
  bluff: {
    how: ['내 차례에 카드 한 장을 친구에게 엎어서 주며 "이건 ○○야!" 하고 말해요. 참이어도 뻥이어도 돼요.', '받은 친구는 참·뻥을 맞히거나, 몰래 보고 다른 친구에게 넘겨요.', '맞히면 건넨 사람이, 틀리면 받은 사람이 그 카드를 받아요. 같은 벌레 ' + LOSE + '장이 모인 사람이 져요.'],
    faq: [['넘기면 뭐가 좋아요?', '맞힐 자신이 없을 때 위험을 다른 친구에게 넘겨요. 대신 카드를 본 사람에게는 다시 못 넘겨요.'], ['누가 이겨요?', '이기는 사람을 뽑지 않고 지는 한 명만 정해요. 진 사람 0점, 나머지는 모두 2점.'], ['같은 친구에게 계속 줘도 돼요?', '3명 이상이면 방금 건넸던 친구에게 연달아 또 줄 수 없어요.']],
    tip(s, seat) {
      const up = (arr(s.up)[seat] || ''), hot = [...up].findIndex(c => +c >= LOSE - 1);
      const warn = hot >= 0 ? ' ⚠️ 내 앞에 ' + KINDS[hot][1] + ' ' + up[hot] + '장! 한 장 더 받으면 져요.' : '';
      if (s.ph === 'start') return '카드 한 장을 골라 친구에게 건네요. 같은 벌레가 많이 쌓인 친구에게 그 벌레를 보내면 좋아요. 가끔은 참을 말해야 뻥이 통해요.' + warn;
      return '참일까 뻥일까? 건넨 친구가 지금까지 어떻게 말했는지 떠올려요. 자신 없으면 몰래 보고 다른 친구에게 넘겨요.' + warn;
    },
    did(mv, s, nm, seat) {
      if (mv.k === 'give') return nm[seat] + ' → ' + nm[mv.to] + ': "이건 ' + KINDS[mv.claim][1] + '야!"';
      if (mv.k === 'pass') return iga(nm[seat]) + ' 몰래 보고 ' + nm[mv.to] + '에게 넘겼어요: "이건 ' + KINDS[mv.claim][1] + '야!"';
      const l = s.lg; return l ? nm[seat] + ': "' + (l.said ? '참' : '뻥') + '이야!" → 진짜는 ' + KINDS[l.c][0] + KINDS[l.c][1] + '. ' + iga(nm[l.taker]) + ' 카드를 받았어요.' : '';
    },
  },
  quest: {
    how: ['기사 편과 하수인 편으로 몰래 나뉘어요. 내 역할 카드는 나만 봐요.', '대장이 원정대를 고르면 모두 찬반 투표 → 통과하면 원정대만 몰래 성공·실패를 내요. 실패가 한 장이라도 나오면 그 원정은 실패!', '5번 중 3번 성공하면 기사 승, 3번 실패하면 하수인 승. 단, 기사가 이겨도 암살자가 멀린을 맞히면 역전!'],
    faq: [['멀린은 뭘 해요?', '멀린은 누가 하수인인지 알아요. 기사들을 슬쩍 도와야 하지만, 너무 티가 나면 마지막에 암살자에게 들켜요.'], ['투표가 계속 부결되면?', '대장이 옆 친구로 넘어가요. 5번 연속 부결되면 하수인이 바로 이겨요.'], ['기사가 실패를 낼 수 있어요?', '아니요. 기사는 성공만 낼 수 있어요. 실패는 하수인만 낼 수 있어요.'], ['말은 어떻게 해요?', '화면에는 채팅이 없어요. 교실에서 직접 말로 설득하고 의심해요. 그게 이 게임의 재미예요!']],
    tip(s, seat) {
      const r = arr(s.roles)[seat], ev = isEvil(r), k = s.ph !== 'kill' && s.ph !== 'end' ? need(s) : 0, inTeam = arr(s.team).includes(seat);
      const me = '(나는 ' + ROLE[r] + ') ';
      if (s.ph === 'pick') return s.ld !== seat ? me + '대장이 원정대를 고르고 있어요. 누구를 넣는지 잘 봐 둬요. 그것도 단서예요.' : me + (ev ? k + '명을 골라요. 하수인을 한 명 끼워 넣되 티 나지 않게 해요.' : r === 'm' ? k + '명을 골라요. 하수인이 아닌 친구만 넣되, 너무 딱 맞히면 멀린인 게 들켜요.' : k + '명을 골라요. 나를 넣고, 실패가 나온 원정대에 있던 친구는 빼 봐요.');
      if (s.ph === 'vote') return me + (ev ? '우리 편이 들어간 원정대면 찬성해요. 다만 혼자만 다르게 투표하면 의심받아요.' : '원정대가 믿을 만하면 찬성, 의심스러우면 반대. 5번 연속 부결되면 하수인이 이기니 무조건 반대는 위험해요.');
      if (s.ph === 'quest') return me + (!inTeam ? '원정대가 몰래 성공·실패를 내는 중이에요. 결과가 나오면 누가 수상한지 따져 봐요.' : ev ? '실패를 내면 원정이 실패해요. 하지만 원정대가 적을 때 실패를 내면 금방 들켜요. 때로는 성공을 내서 믿음을 사요.' : '기사는 성공만 낼 수 있어요.');
      if (s.ph === 'kill') return r === 'a' ? '기사가 3번 성공했어요. 마지막 기회! 하수인을 유난히 잘 피하던 친구가 멀린이에요.' : '암살자가 멀린을 찾는 중이에요…';
      return '';
    },
    did(mv, s, nm, seat) {
      if (mv.k === 'team') return '👑 대장 ' + iga(nm[seat]) + ' 원정대를 제안했어요: ' + arr(mv.t).map(i => nm[i]).join(', ') + '. 이제 모두 찬반 투표!';
      if (mv.k === 'v') return s.ph === 'vote' ? nm[seat] + ' 투표 완료(모두 내면 한꺼번에 공개돼요).' : s.ph === 'quest' ? '투표 통과! 원정대가 몰래 성공·실패를 내요.' : '투표 부결! 대장이 다음 친구로 넘어가요.';
      if (mv.k === 'q') return s.ph === 'quest' ? nm[seat] + ' 냈어요(누가 무엇을 냈는지는 비밀).' : '원정 결과가 나왔어요: ' + (arr(s.hist)[arr(s.hist).length - 1] === 's' ? '⭕ 성공' : '❌ 실패(실패 ' + s.lf + '장)');
      if (mv.k === 'kill') return '암살자가 ' + J(nm[mv.to], '을', '를') + ' 지목했어요!';
      return '시간이 다 되어 안 낸 사람은 찬성·성공으로 처리됐어요.';
    },
  },
  rummy: {
    how: ['숫자 타일 14장으로 시작해요. 묶음은 두 가지: 같은 숫자·다른 색 3~4장, 또는 같은 색·이어진 숫자 3장 이상.', '내 차례에 묶음을 내려놓거나 한 장 뽑아요. 처음 내려놓을 때는 내 타일만으로 합 ' + U.OPEN + ' 이상이어야 해요(첫 등록).', '등록한 뒤에는 판 위 묶음에 붙이거나 다시 짜도 돼요. 타일을 먼저 다 털면 승리!'],
    faq: [['타일은 어떻게 옮겨요?', '타일을 눌러 고르고(여러 장 가능), 「새 묶음」을 누르면 새 묶음이 되고 묶음 끝의 ＋를 누르면 그 묶음에 붙어요. 잘못 놓았으면 「되돌리기」.'], ['첫 등록이 뭐예요?', '처음 내려놓을 때만 있는 문턱이에요. 내 타일만으로 만든 묶음의 숫자 합이 ' + U.OPEN + ' 이상이어야 해요. 예: 10·11·12(합 33). 그 전에는 판 위 묶음을 건드릴 수 없어요.'], ['★은 뭐예요?', '조커예요. 아무 타일 대신 쓸 수 있어요. 끝까지 손에 남으면 벌점이 30이라 아끼다 못 쓰면 손해예요.'], ['판 위 묶음을 다시 짜도 돼요?', '등록한 뒤에는 돼요. 판 위 타일을 골라 다른 묶음으로 옮겨도 되지만, 「내려놓기」를 누를 때 모든 묶음이 맞아야 하고 판의 타일을 손으로 가져올 수는 없어요.'], ['낼 게 없으면?', '한 장 뽑고 차례를 넘겨요. 시간이 다 되어도 저절로 한 장 뽑아요.']],
    tip(s, seat) {
      const mine = arr(arr(s.racks)[seat]), fresh = U.findSets(mine), sum = fresh.reduce((a, x) => a + U.check(x).sum, 0);
      if (!arr(s.open)[seat]) return fresh.length ? (sum >= U.OPEN ? '손에 묶음이 있고 합이 ' + sum + '이에요! 골라서 「새 묶음」으로 내려놓으면 첫 등록 성공.' : '손에 묶음은 있지만 합이 ' + sum + '뿐이라 ' + U.OPEN + '에 모자라요. 큰 숫자 묶음을 더 모으거나 한 장 뽑아요.') : '아직 손에 묶음이 없어요. 같은 숫자 3장이나 같은 색으로 이어진 3장을 노리며 한 장 뽑아요.';
      if (fresh.length) return '손에 바로 내려놓을 수 있는 묶음이 있어요. 「숫자 순」「색깔 순」으로 바꿔 보면 잘 보여요.';
      if (mine.some(t => arr(s.table).some(x => U.check([...arr(x), t]).ok))) return '판 위 묶음에 붙일 수 있는 타일이 있어요. 이어진 묶음의 양 끝이나 3장짜리 같은 수 묶음을 봐요.';
      return '바로 낼 건 안 보여요. 판 위 묶음을 쪼개 다시 짜면 길이 생길 수도 있어요. 없으면 한 장 뽑아요.';
    },
    did: (mv, s, nm, seat) => (mv.k === 'play' ? iga(nm[seat]) + ' 타일 ' + (s.lg ? s.lg.c : '') + '장을 내려놓았어요.' + (s.win === seat ? ' 다 털었어요! 🎉' : '') : iga(nm[seat]) + ' 낼 게 없어서 한 장 뽑았어요.'),
  },
  marble: {
    how: ['주사위 2개를 굴려 세계 수도 24칸을 돌아요. 출발 칸을 지나면 월급을 받아요.', '빈 땅에 서면 살 수 있고, 산 자리에서 바로 별장·빌딩·호텔 가운데 골라 지어요(문제를 맞혀야 해요). 남의 땅에 서면 통행료를 내요(문제를 맞히면 할인).', '한 사람이 12번 굴리면 끝. 돈 + 땅값 + 건물값이 많은 순서로 순위!'],
    faq: [['건물은 뭐가 달라요?', '별장·빌딩·호텔 세 가지예요. 비쌀수록 통행료가 많이 올라요. 한 땅에 종류별로 하나씩, 올 때마다 하나를 지을 수 있어서 세 채를 다 지으면 통행료가 가장 커요.'], ['문제를 틀리면?', '그 건물은 못 지어요. 연달아 3번 틀리면 다음에는 문제 없이 지을 수 있어요.'], ['통행료 할인은?', '남의 땅에 걸리면 문제를 최대 3개 풀 수 있고, 맞힐 때마다 15%씩 깎여요. 안 풀고 그냥 낼 수도 있어요.'], ['돈이 다 떨어지면?', '파산이에요. 재기 문제(3문제 연속 정답 → 50만으로 부활, 한 판에 한 번)에 도전하거나 대기실로 나갈 수 있어요.'], ['판을 돌려 볼 수 있어요?', '한 손가락으로 돌리고 기울이고, 두 손가락으로 확대해요. 「처음 각도」로 되돌아가요.']],
    tip(s, seat) {
      const m = arr(s.money)[seat];
      if (arr(s.out)[seat]) return '파산했어요. 재기 문제에 도전하면 3문제 연속 정답으로 50만을 받고 돌아올 수 있어요.';
      if (s.ph === 'roll') return '주사위를 굴려요! 남은 돈 ' + m + '만.' + (m < 40 ? ' 돈이 적으니 다음 땅은 지나치는 것도 방법이에요.' : '');
      if (s.ph === 'buy') return '땅을 살까요? 비싼 땅일수록 통행료도 커요. 사고 나서도 30만쯤은 남겨 둬야 남의 땅에 걸려도 버텨요. (지금 ' + m + '만)';
      if (s.ph === 'build') return '별장 < 빌딩 < 호텔 순서로 비싸고 통행료도 커요. 문제를 맞혀야 지어요. 돈을 30만쯤 남길 수 있는 건물을 골라요. 내 땅에 다시 오면 다른 건물을 하나 더 지을 수 있어요.';
      if (s.ph === 'quiz') return s.qz && s.qz.why === 'toll' ? '문제를 맞힐 때마다 통행료가 15%씩 깎여요. 틀려도 손해는 없으니 풀어 봐요.' : '문제를 맞히면 건물 완성! 틀려도 연달아 3번이면 다음엔 그냥 지어요.';
      return '';
    },
    did: (mv, s, nm, seat) => nm[seat] + ': ' + (mv.k === 'roll' && s.dice ? '🎲 ' + arr(s.dice).join(' + ') + ' → ' : '') + (s.log || (mv.k === 'no' ? '그냥 지나가요.' : '')),
  },
};

// 지금 이 자리에 해 줄 한마디(판 중 도우미)
export function tipOf(g, s, seat) {
  if (!s || s.win != null) return '판이 끝났어요.';
  const t = GAMES[g].rules.turn(s);
  if (t >= 0 && t !== seat && g !== 'quest') return '지금은 친구 차례예요. 친구가 어디에 두는지 보면서 내 다음 수를 미리 생각해요.';
  return HELP[g].tip(s, seat) || '';
}

const howBox = g => h('ol', { class: 'hp-how' }, HELP[g].how.map(x => h('li', {}, x)));
const faqBox = g => h('div', { class: 'hp-faq' }, HELP[g].faq.map(([q, a]) => h('details', {}, h('summary', {}, q), h('p', {}, a))));

// 판 중에: 지금 상황 조언 + 방법 + 질문
export function askHelper(g, s, seat) {
  const G = GAMES[g];
  modal('🦉 도우미 — ' + G.icon + ' ' + G.name, h('div', { class: 'hp' }, h('div', { class: 'hp-tip' }, h('b', {}, '💡 지금은'), h('p', {}, tipOf(g, s, seat))), h('h4', {}, '하는 방법'), howBox(g), h('h4', {}, '궁금한 것을 눌러 봐요'), faqBox(g)));
}

// 대기실에서: 진행 시뮬레이션(봇들이 한 수씩 두고, 수마다 설명이 붙는다) — 진짜 규칙·진짜 화면을 쓴다. DB 는 건드리지 않는다
export function openGuide(g, VIEWS) {
  const G = GAMES[g], R = G.rules, n = botCount(G) + 1, all = Array.from({ length: n }, (_, i) => i);
  const names = ['나', '콩이', '밤이', '솔이', '달이', '별이'].slice(0, n);
  let s, now, timer = 0, steps;
  const view = VIEWS[g]({ onMove: () => { }, onLeave: () => { } });
  const said = h('p', { class: 'hp-said' }), tip = h('p', { class: 'hp-now' }), cnt = h('small');
  const bNext = h('button', { class: 'btn gold', type: 'button', onclick: () => step() }, '▶ 다음 수'), bAuto = h('button', { class: 'btn', type: 'button', onclick: () => auto() }, '⏩ 자동');
  const paint = () => {
    view.update(s, { canPlay: false, seat: 0, names, colors: SEATC, qs: [] });
    const over = s.win != null, t = over ? -1 : R.turn(s);
    tip.textContent = over ? '🏁 판이 끝났어요! ' + (s.win >= 0 && names[s.win] ? iga(names[s.win]) + ' 이겼어요. ' : '') + '「처음부터」로 다시 볼 수 있어요.'
      : (t > 0 ? '👉 ' + names[t] + ' 차례 — ' : t === 0 ? '👉 내 차례 — ' : '👉 모두 함께 — ') + HELP[g].tip(s, t > 0 ? t : 0);
    cnt.textContent = steps + '번째 수'; bNext.disabled = over; bAuto.disabled = over;
  };
  const reset = () => { clearInterval(timer); timer = 0; bAuto.textContent = '⏩ 자동'; s = Object.assign(R.init(n), { ta: 0 }); now = 0; steps = 0; said.textContent = '시뮬레이션이에요. 「다음 수」를 누르면 한 수씩 진행돼요. (나 + 봇 ' + (n - 1) + '명)'; paint(); };
  function step() {
    if (s.win != null) return;
    now += 8000; s = JSON.parse(JSON.stringify(s));
    let b = botMove(g, s, all, now);
    if (!b || b.mv == null) { const tk = R.tick && R.tick(s, now + 1e7, 1); if (!tk) return; b = { seat: 0, mv: tk }; }
    const r = R.move(s, b.seat, b.mv); if (!r) return;
    if (r.ta == null) r.ta = now;
    s = r; steps++; said.textContent = HELP[g].did(b.mv, s, names, b.seat); paint();
    if (s.win != null) { clearInterval(timer); timer = 0; bAuto.textContent = '⏩ 자동'; }
  }
  function auto() { if (timer) { clearInterval(timer); timer = 0; bAuto.textContent = '⏩ 자동'; } else { timer = setInterval(step, 1600); bAuto.textContent = '⏸ 멈춤'; step(); } }
  const close = () => { clearInterval(timer); ov.remove(); };
  const ov = h('main', { class: 'tbl sim g-' + g },
    h('div', { class: 'rail top' }, h('div', { class: 'tmsg' }, '🦉 ' + G.icon + ' ' + G.name + ' — 이렇게 진행돼요'), names.slice(1).map((nm, i) => h('div', { class: 'plate', style: { '--sc': SEATC[(i + 1) % SEATC.length], opacity: 1 } }, h('i', { class: 'dot' }), h('b', {}, '🤖 ' + nm)))),
    h('div', { class: 'rail left' }, h('div', { class: 'stat hp-rail' }, h('small', {}, '하는 방법'), howBox(g))),
    h('div', { class: 'felt' }, view.el),
    h('div', { class: 'rail right' }, bNext, bAuto, h('button', { class: 'btn', type: 'button', onclick: reset }, '↺ 처음부터'),
      h('button', { class: 'btn', type: 'button', onclick: () => modal('❓ ' + G.name + ' — 궁금한 것을 눌러 봐요', h('div', { class: 'hp' }, faqBox(g))) }, '❓ 궁금해요'),
      h('button', { class: 'btn red', type: 'button', onclick: close }, '✖ 닫기'), cnt),
    h('div', { class: 'rail bottom' }, h('div', { class: 'hp-cap' }, said, tip)));
  document.body.append(ov); reset();
}
