// 게임 화면 선반 — 학생 화면·진행 화면(단체전 TV)·방법 보기가 같이 쓴다. VIEWS[id]({ onMove, onLeave }) → { el, update(s, ctx) }
// 다 같이 하는 게임 다섯 가지(윷놀이·빙고·플립 7·젝스님트·에메랄드 스컬)는 테이블에서도 같은 화면(party/view.js)을 쓴다 — 아래 partyView 가 테이블 상태 S 를 그 화면이 아는 모양(p)으로 바꿔 준다
import { h } from '../util.js';
import { mount as four } from './four/view.js';
import { mount as dobble } from './dobble/view.js';
import { mount as davinci } from './davinci/view.js';
import { mount as blocks } from './blocks/view.js';
import { mount as quest } from './quest/view.js';
import { mount as marble } from './marble/view.js';
import { mount as baseball } from './baseball/view.js';
import { mount as bluff } from './bluff/view.js';
import { mount as rummy } from './rummy/view.js';
import { mount as alkkagi } from './alkkagi/view.js';
import { mount as halli } from './halli/view.js';
import { mount as quoridor } from './quoridor/view.js';
import { mount as setg } from './setg/view.js';
import { mount as dixit } from './dixit/view.js';
import { mount as uno } from './uno/view.js';
import { mount as lobo } from './lobo/view.js';
import { mount as pharaoh } from './pharaoh/view.js';
import { with3d } from './stage3d.js';
import { mount3d as four3d } from './four/view3d.js';
import { mount3d as quoridor3d } from './quoridor/view3d.js';
import { mount3d as alkkagi3d } from './alkkagi/view3d.js';
import { mountYut, mountBingo, mountSeven, mountSix, mountMask, howTo, YUT_GUIDE, YUT_TIPS, BINGO_GUIDE, BINGO_TIPS, SEVEN_GUIDE, SEVEN_TIPS, SIX_GUIDE, SIX_TIPS, MASK_GUIDE, MASK_TIPS } from '../party/view.js';
import { FILL } from './bingo/rules.js';

// make(onMove) → 그 게임의 party 화면 · shape(S, p) → 게임마다 더 필요한 것(p 에 덧붙인다)
function partyView(g, make, shape) {
  return ({ onMove }) => {
    const v = make(onMove), el = h('div', { class: 'pt-stu pt-' + g + ' pt-tbl' }, v.el);
    let last = null, off = 0, seen = false;
    const paint = () => { if (!last) return; const { S, ctx } = last, units = {}; ctx.names.forEach((n, i) => { units['k' + i] = { n, i }; });
      const p = { g, mode: 'solo', units, sec: ctx.sec || 20, s: Object.assign({}, S.p, { ta: S.ta }) }; if (shape) shape(S, p);
      v.update(p, { key: ctx.seat >= 0 ? 'k' + ctx.seat : '', host: ctx.seat < 0, now: Date.now() + off }); };
    // 남은 시간 같은 것은 1초마다 다시 그린다(화면에서 떨어지면 멈춘다)
    const tm = setInterval(() => { if (el.isConnected) { seen = true; paint(); } else if (seen) clearInterval(tm); }, 1000);
    return { el, update(S, ctx) { if (ctx.now) off = ctx.now - Date.now(); last = { S, ctx }; paint(); } };
  };
}
export const VIEWS = {
  four: with3d('four', four, four3d), alkkagi: with3d('alkkagi', alkkagi, alkkagi3d), quoridor: with3d('quoridor', quoridor, quoridor3d),   // 3D 판(못 켜면 평면) — 「평면으로 보기」로 바꿀 수 있다
  dobble, davinci, blocks, quest, marble, baseball, bluff, rummy, halli, setg, uno, lobo, pharaoh, dixit,
  yut: partyView('yut', onMove => mountYut({ onMove })),
  seven: partyView('seven', onMove => mountSeven({ onMove })),
  mask: partyView('mask', onMove => mountMask({ onMove })),
  six: partyView('six', onMove => mountSix({ onPick: c => onMove({ k: 'pick', c }), onTake: r => onMove({ k: 'take', r }) }),
    (S, p) => { p.pk = {}; for (const [i, c] of Object.entries(S.x || {})) if (c != null) p.pk['k' + i] = { c, t: S.p.cnt || 0 }; }),
  bingo: partyView('bingo', onMove => mountBingo({ onWord: (i, w) => onMove({ k: 'w', i, w }), onCall: w => onMove({ k: 'call', w }), onSkip: () => onMove({ k: 'skip' }) }),
    (S, p) => { const x = S.x || {}; p.n = x.size; p.goal = x.goal; p.topic = x.topic; p.endAt = (S.ta || 0) + FILL * 1000; p.b = {}; for (const [i, b] of Object.entries(x.b || {})) if (b) p.b['k' + i] = b; }),
};
// 📖 방법 창(다 같이 하는 게임 다섯 가지) — 테이블 게임 아홉 가지는 helper.js 의 도우미가 맡는다
const HOW = { yut: ['🎋 윷놀이', YUT_GUIDE, YUT_TIPS], bingo: ['🔤 주제 빙고', BINGO_GUIDE, BINGO_TIPS], seven: ['🃏 플립 7', SEVEN_GUIDE, SEVEN_TIPS], six: ['🐮 젝스님트', SIX_GUIDE, SIX_TIPS], mask: ['🎭 에메랄드 스컬', MASK_GUIDE, MASK_TIPS] };
export const partyHow = g => (HOW[g] ? () => howTo(HOW[g][0] + ' 하는 방법', HOW[g][1], HOW[g][2]) : null);
