// 🔔 할리갈리 화면 — 사람마다 펼친 카드 한 장과 엎어 놓은 더미, 가운데에 종. 계산은 rules.js
import { h, clear, sfx } from '../../util.js';
import { FRUITS, fruitOf, numOf, topOf, deckN, five } from './rules.js';
import { arr } from '../place.js';
const card = c => (c == null ? h('div', { class: 'hg-card none' }, h('small', {}, '아직 없음')) : h('div', { class: 'hg-card f' + fruitOf(c) + ' k' + numOf(c) }, Array.from({ length: numOf(c) }, () => h('i', {}, FRUITS[fruitOf(c)][0]))));
export function mount({ onMove }) {
  const seats = h('div', { class: 'hg-seats' }), bell = h('button', { class: 'hg-bell', type: 'button', 'aria-label': '종 치기', onclick: () => { bell.classList.remove('hit'); void bell.offsetWidth; bell.classList.add('hit'); onMove({ k: 'bell' }); } }, '🔔', h('small', {}, '딱 5개면 쳐요!')),
    said = h('p', { class: 'hg-said' }), flip = h('button', { class: 'btn gold big hg-flip', type: 'button', onclick: () => onMove({ k: 'flip' }) }, '🃏 내 카드 뒤집기'), el = h('div', { class: 'hg' }, seats, h('div', { class: 'hg-mid' }, bell, said, flip));
  let lastN = -1;
  function update(s, ctx) {
    const n = ctx.names.length, me = ctx.seat, out = arr(s.out), over = s.win != null, L = s.last, nm = i => ctx.names[i];
    el.style.setProperty('--n', n);
    clear(seats).append(...ctx.names.map((name, i) => h('div', { class: 'hg-p' + (i === s.turn && !over ? ' on' : '') + (i === me ? ' me' : '') + (out[i] ? ' out' : ''), style: { '--sc': ctx.colors[i % ctx.colors.length] } },
      h('b', {}, name, i === me ? h('em', {}, '나') : null), card(topOf(s, i)), h('span', { class: 'hg-deck' }, out[i] ? '빠짐' : '엎은 카드 ' + deckN(s, i) + '장'))));
    said.className = 'hg-said' + (L && L.k === 'bell' ? (L.ok ? ' ok' : ' no') : '');
    said.textContent = !L ? '차례대로 카드를 한 장씩 뒤집어요. 한 가지 과일이 딱 5개가 되면 종!' : L.k === 'bell' ? (L.ok ? '🔔 ' + nm(L.seat) + ' 정답! ' + FRUITS[L.fruit][1] + ' 5개 → 카드 ' + L.got + '장을 가져가요' : '❌ ' + nm(L.seat) + ' 땡! 5개가 아니에요 → 친구들에게 한 장씩 줘요') : L.k === 'out' ? nm(L.seat) + ' 카드가 다 떨어져서 빠졌어요' : nm(L.seat) + ' 뒤집었어요';
    bell.disabled = over || me < 0 || !!out[me]; flip.hidden = over || !(ctx.canPlay && s.turn === me);
    if (s.n !== lastN && lastN >= 0 && L) { if (L.k === 'bell') (L.ok ? sfx.ok : sfx.no)(); else sfx.tick(); }
    lastN = s.n;
  }
  return { el, update };
}
