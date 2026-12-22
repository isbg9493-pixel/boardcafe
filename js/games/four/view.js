// 🔴 사목 화면 — 판 그리기·줄 누르기. 계산은 rules.js, 여기서는 받은 상태만 그린다
import { h } from '../../util.js';
import { W, H, dropRow } from './rules.js';

// 판을 만든다. onMove(col) = 내 차례에 줄을 눌렀을 때. → { el, update(s, canPlay) }
export function mount({ onMove }) {
  const cells = [], cols = [];
  const el = h('div', { class: 'f-board' });
  for (let c = 0; c < W; c++) {
    const col = h('button', { class: 'f-col', type: 'button', 'aria-label': (c + 1) + '번째 줄', onclick: () => { if (!col.classList.contains('can')) return; onMove(c); } },
      h('span', { class: 'f-arrow', 'aria-hidden': 'true' }, '▼'));
    for (let r = 0; r < H; r++) { const cell = h('span', { class: 'f-cell' }, h('i')); cells[r * W + c] = cell; col.append(cell); }
    cols.push(col); el.append(col);
  }
  let prev = '';
  function update(s, ctx) {
    const canPlay = ctx.canPlay;
    const line = new Set(Object.values(s.line || {}));
    for (let i = 0; i < W * H; i++) {
      const v = s.b[i], cell = cells[i];
      cell.className = 'f-cell' + (v !== '0' ? ' s' + v : '') + (i === s.last && s.b !== prev ? ' drop' : '') + (i === s.last ? ' last' : '') + (line.has(i) ? ' win' : '');
      if (i === s.last) cell.style.setProperty('--row', Math.floor(i / W));
    }
    cols.forEach((col, c) => { const ok = canPlay && dropRow(s.b, c) >= 0; col.classList.toggle('can', ok); col.classList.toggle('full', dropRow(s.b, c) < 0); });
    prev = s.b;
  }
  // 꽉 찬 줄을 눌렀을 때 살짝 흔든다
  el.addEventListener('click', e => { const col = e.target.closest('.f-col.full'); if (col) { col.classList.remove('shake'); void col.offsetWidth; col.classList.add('shake'); } });
  return { el, update };
}

// 진행 화면용 작은 판
export function miniBoard(s) {
  const line = new Set(Object.values((s && s.line) || {}));
  return h('div', { class: 'f-mini' }, Array.from({ length: W * H }, (_, i) => h('i', { class: 's' + ((s && s.b[i]) || '0') + (line.has(i) ? ' win' : '') })));
}
