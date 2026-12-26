// 🎨 딕싯 화면: 위 = 힌트 판 · 가운데 = 펼친 카드(투표·결과) 또는 누가 냈는지 · 아래 = 내 손패. 계산은 rules.js.
// 카드를 누르면 '골라 둠'(커짐) → 아래 단추로 확정한다(잘못 눌러도 바로 나가지 않게). 구경 자리(seat −1, TV)는 손패 없이 가운데만.
import { h, clear, sfx } from '../../util.js';
import { arr, at } from '../place.js';
import { cardSvg } from './cards.js';
import { given, voted, giveN, why } from './rules.js';
const card = (c, o = {}) => { const el = h(o.onclick ? 'button' : 'div', { class: 'dx-card' + (o.cls || ''), type: o.onclick ? 'button' : null, disabled: o.disabled || null, onclick: o.onclick || null, 'aria-pressed': o.sel != null ? String(!!o.sel) : null }); el.innerHTML = c == null ? '<div class="dx-back">?</div>' : cardSvg(c); if (o.kids) el.append(...o.kids); return el; };
export function mount({ onMove }) {
  const head = h('div', { class: 'dx-head' }), mid = h('div', { class: 'dx-mid' }), act = h('div', { class: 'dx-act' }), hand = h('div', { class: 'dx-hand' }), el = h('div', { class: 'dx' }, head, mid, act, hand);
  let key = '', sel = [], vsel = null, clue = '', S = null, C = null, lastPh = '';
  const redraw = () => { if (S) draw(S, C); };
  function draw(s, ctx) {
    el.classList.toggle('show', s.ph === 'show');   // 결과를 볼 때는 손패를 접어 점수 까닭이 다 보이게
    const me = ctx.seat, n = ctx.names.length, st = s.st, nm = i => ctx.names[i], iAm = me === st, need = giveN(n), others = ctx.names.map((_, i) => i).filter(i => i !== st);
    const H = me >= 0 ? at(s.hands, me) : [], line = arr(s.line), own = arr(s.own), myGiven = me >= 0 ? given(s, me) : [], myVote = me >= 0 ? voted(s, me) : null, over = s.win != null;
    // 힌트 판
    clear(head).append(h('span', { class: 'dx-st' }, '📖 이야기꾼 ', h('b', {}, nm(st))), s.clue ? h('p', { class: 'dx-clue' }, '“' + s.clue + '”') : h('p', { class: 'dx-clue wait' }, iAm ? '카드 한 장을 고르고, 그 그림에 어울리는 힌트를 써요.' : '힌트를 생각하고 있어요…'));
    // 가운데
    clear(mid); clear(act);
    if (s.ph === 'tell' || s.ph === 'give') {
      mid.append(h('div', { class: 'dx-who' }, ctx.names.map((x, i) => h('span', { class: 'dx-chip' + (i === st ? ' teller' : s.ph === 'give' && given(s, i).length ? ' ok' : '') }, (i === st ? '📖 ' : s.ph === 'give' && given(s, i).length ? '✔ ' : '… ') + x))));
      if (s.ph === 'give') mid.append(h('div', { class: 'dx-line back' }, [0, ...others.flatMap(i => given(s, i))].map(() => card(null))));
    } else {
      const show = s.ph === 'show' || over, gain = arr(s.gain);
      mid.append(h('div', { class: 'dx-line n' + line.length }, line.map((c, k) => {
        const mine = own[k] === me, votes = others.filter(i => voted(s, i) === k), isSt = own[k] === st;
        const kids = [h('i', { class: 'dx-no' }, String(k + 1))];
        if (show) kids.push(h('div', { class: 'dx-tag' + (isSt ? ' teller' : '') }, (isSt ? '📖 ' : '') + nm(own[k])), votes.length ? h('div', { class: 'dx-votes' }, votes.map(i => h('span', {}, nm(i)))) : null);
        else if (mine) kids.push(h('div', { class: 'dx-tag' }, '내 카드'));
        const can = !show && ctx.canPlay && me >= 0 && !iAm && myVote == null && !mine;
        return card(c, { cls: (show && isSt ? ' right' : '') + (vsel === k && can ? ' sel' : '') + (myVote === k ? ' voted' : ''), onclick: can ? () => { vsel = vsel === k ? null : k; sfx.tick(); redraw(); } : null, sel: can ? vsel === k : null, kids: kids.filter(Boolean) });
      })));
      if (show && own.length) {
        const w = why(s, nm);
        mid.append(h('p', { class: 'dx-sum' }, w.all === 'all' ? '😮 모두 맞혔어요 → 이야기꾼 0점, 나머지 +2' : w.all === 'none' ? '🤔 아무도 못 맞혔어요 → 이야기꾼 0점, 나머지 +2' : '🎯 몇 명만 맞혔어요 → 이야기꾼과 맞힌 사람 +3'));
        mid.append(h('div', { class: 'dx-gain' }, ctx.names.map((x, i) => h('div', { class: 'dx-row' + (gain[i] ? ' up' : '') + (i === me ? ' me' : '') },
          h('div', { class: 'dx-rh' }, h('span', { class: 'dx-rn' }, (i === st ? '📖 ' : '') + x), h('b', {}, '+' + (gain[i] || 0)), h('span', { class: 'dx-rs' }, '→ ' + (arr(s.sc)[i] || 0) + '점')),
          h('ul', {}, w.rows[i].map(r => h('li', { class: r.p ? 'plus' : 'zero' }, h('i', {}, r.p ? '+' + r.p : '0'), r.t)))))));
      }
    }
    // 할 일 단추
    if (!over && me >= 0 && ctx.canPlay) {
      if (s.ph === 'tell' && iAm) {
        const inp = h('input', { class: 'inp dx-inp', maxlength: 24, placeholder: '힌트 (낱말이나 짧은 말)', value: clue, 'aria-label': '힌트', oninput: e => { clue = e.target.value; ok.disabled = !(sel.length === 1 && clue.trim()); } });
        const ok = h('button', { class: 'btn gold', type: 'button', disabled: !(sel.length === 1 && clue.trim()), onclick: () => { const c = sel[0], t = clue.trim(); if (c == null || !t) return; sel = []; clue = ''; onMove({ k: 'tell', c, t }); } }, '힌트 내기');
        act.append(h('span', { class: 'dx-todo' }, sel.length ? '② 힌트를 써요' : '① 아래에서 카드를 골라요'), inp, ok);
      } else if (s.ph === 'give' && !iAm && !myGiven.length) {
        act.append(h('span', { class: 'dx-todo' }, '힌트에 어울리는 카드 ' + need + '장을 골라요 (' + sel.length + '/' + need + ')'), h('button', { class: 'btn gold', type: 'button', disabled: sel.length !== need, onclick: () => { const c = [...sel]; sel = []; onMove({ k: 'give', c }); } }, '이 카드 내기'));
      } else if (s.ph === 'vote' && !iAm && myVote == null) {
        act.append(h('span', { class: 'dx-todo' }, vsel == null ? '이야기꾼의 카드라고 생각하는 그림을 눌러요' : (vsel + 1) + '번을 골랐어요'), h('button', { class: 'btn gold', type: 'button', disabled: vsel == null, onclick: () => { const i = vsel; vsel = null; onMove({ k: 'vote', i }); } }, '이 카드에 투표'));
      } else act.append(h('span', { class: 'dx-todo wait' }, s.ph === 'show' ? '곧 다음 판이 시작돼요' : '다른 친구를 기다려요'));
    }
    // 내 손패
    clear(hand);
    if (me < 0) return;
    const picking = !over && ctx.canPlay && ((s.ph === 'tell' && iAm) || (s.ph === 'give' && !iAm && !myGiven.length)), lim = s.ph === 'tell' ? 1 : need;
    hand.classList.toggle('my', picking);
    hand.append(...H.map(c => card(c, { cls: sel.includes(c) && picking ? ' sel' : '', sel: picking ? sel.includes(c) : null, onclick: picking ? () => { sel = sel.includes(c) ? sel.filter(x => x !== c) : lim === 1 ? [c] : sel.length < lim ? [...sel, c] : sel; sfx.tick(); redraw(); } : null })));
  }
  function update(s, ctx) {
    const k = s.ph + ':' + s.rd;
    if (k !== key) { key = k; sel = []; vsel = null; if (lastPh && s.ph === 'show') sfx.tick(); lastPh = s.ph; }
    S = s; C = ctx;
    if (el.contains(document.activeElement) && document.activeElement.classList.contains('dx-inp') && s.ph === 'tell') return;   // 힌트를 쓰는 중에는 다시 그리지 않는다(글자가 날아가지 않게)
    draw(s, ctx);
  }
  return { el, update };
}
