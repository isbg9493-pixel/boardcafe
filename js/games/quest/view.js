// ⚔️ 아발론 원정대 화면 — 원정 5칸 · 내 역할 카드 · 지금 할 일(원정대 고르기 / 찬반 / 성공·실패 / 멀린 지목)
import { h, clear } from '../../util.js';
import { ROLE, isEvil, need, failsNeeded } from './rules.js';
import { arr } from '../place.js';

const FACE = { g: '🛡️', m: '🧙', e: '😈', a: '🗡️' };   // 역할 카드 얼굴
export function mount({ onMove }) {
  const track = h('div', { class: 'qs-track' }), role = h('div', { class: 'qs-role' }), now = h('div', { class: 'qs-now' }), last = h('div', { class: 'qs-last' });
  const el = h('div', { class: 'qs' }, track, role, now, last);
  let S = null, C = null, pick = [], hide = false, lastN = -1;
  const chip = (i, on, fn) => h(fn ? 'button' : 'span', { class: 'qs-chip' + (on ? ' on' : ''), type: fn ? 'button' : null, style: { '--sc': C.colors[i % C.colors.length] }, onclick: fn }, C.names[i]);
  const has = (o, i) => o != null && o[i] != null;
  const add = (el, ...kids) => el.append(...kids.flat().filter(k => k != null && k !== false));   // 없는 칸(null)은 건너뛴다
  function draw() {
    const s = S, c = C, me = c.seat, roles = arr(s.roles), n = roles.length, my = roles[me], team = arr(s.team), hist = arr(s.hist), over = s.win != null;
    clear(track).append(...[0, 1, 2, 3, 4].map(q => h('div', { class: 'qs-q' + (hist[q] === 's' ? ' s' : hist[q] === 'f' ? ' f' : q === s.q && !over ? ' cur' : '') },
      h('b', {}, hist[q] === 's' ? '⭕' : hist[q] === 'f' ? '❌' : (q + 1) + '차'), h('small', {}, '👥 ' + need({ roles, q }) + (failsNeeded({ roles, q }) === 2 ? ' · 실패 2장' : '')))),
      h('div', { class: 'qs-rj' }, '부결 ' + s.rj + '/5'));
    // 내 역할(옆자리가 못 보게 가릴 수 있다)
    const pals = roles.map((r, i) => (i !== me && isEvil(r) ? c.names[i] : null)).filter(Boolean);
    const know = my === 'm' ? '하수인은 ' + pals.join(', ') + ' (들키지 않게 기사를 도와요)' : isEvil(my) ? '같은 편 하수인: ' + (pals.join(', ') || '없음') + (my === 'a' ? ' · 기사가 이기면 멀린을 맞혀 역전!' : '') : '누가 하수인인지 몰라요. 투표와 결과로 추리해요';
    clear(role).append(h('button', { class: 'qs-card ' + (isEvil(my) ? 'evil' : 'good') + (hide ? ' hide' : ''), type: 'button', onclick: () => { hide = !hide; draw(); } },
      hide ? h('b', {}, '🙈 눌러서 내 역할 보기') : [h('i', { class: 'qs-face', 'aria-hidden': 'true' }, FACE[my]), h('b', {}, '나는 ' + ROLE[my]), h('span', {}, know), h('small', {}, '눌러서 가리기')]));
    clear(now);
    if (over) add(now, h('h3', {}, s.ew ? '🗡️ 하수인 승리!' : '⚔️ 기사 승리!'), h('p', {}, s.why === 'kill' ? '암살자가 ' + c.names[s.kt] + '을(를) 지목 — ' + (s.ew ? '멀린이 맞았어요!' : '멀린이 아니었어요!') : s.why === 'reject' ? '원정대가 5번 연속 부결됐어요' : '원정이 3번 실패했어요'),
      h('div', { class: 'qs-chips' }, roles.map((r, i) => h('span', { class: 'qs-chip' + (isEvil(r) ? ' evil' : ''), style: { '--sc': c.colors[i % c.colors.length] } }, c.names[i] + ' · ' + ROLE[r]))));
    else if (s.ph === 'pick') {
      const k = need(s);
      if (s.ld === me) { pick = pick.filter(i => i < n); add(now, h('h3', {}, '👑 내가 대장! 원정 갈 ' + k + '명을 골라요'), h('div', { class: 'qs-chips' }, roles.map((_, i) => chip(i, pick.includes(i), () => { pick = pick.includes(i) ? pick.filter(x => x !== i) : pick.length < k ? [...pick, i] : pick; draw(); }))),
        h('button', { class: 'btn gold', type: 'button', disabled: pick.length !== k, onclick: () => { const t = pick; pick = []; onMove({ k: 'team', t }); } }, '⚔️ 이 원정대로 제안 (' + pick.length + '/' + k + ')')); }
      else add(now, h('h3', {}, '👑 ' + c.names[s.ld] + ' 대장이 원정대 ' + k + '명을 고르는 중…'));
    } else if (s.ph === 'vote') {
      const done = has(s.votes, me), cntV = Object.values(s.votes || {}).filter(v => v != null).length;
      add(now, h('h3', {}, c.names[s.ld] + ' 대장의 원정대'), h('div', { class: 'qs-chips' }, team.map(i => chip(i, true))),
        done ? h('p', {}, '투표했어요. 기다리는 중… (' + cntV + '/' + n + ')') : h('div', { class: 'row c' }, h('button', { class: 'btn big qs-yes', type: 'button', onclick: () => onMove({ k: 'v', y: 1 }) }, '👍 찬성'), h('button', { class: 'btn big qs-no', type: 'button', onclick: () => onMove({ k: 'v', y: 0 }) }, '👎 반대')));
    } else if (s.ph === 'quest') {
      const on = team.includes(me), done = has(s.qv, me);
      add(now, h('h3', {}, '⚔️ 원정 중'), h('div', { class: 'qs-chips' }, team.map(i => chip(i, true))),
        on && !done ? h('div', { class: 'row c' }, h('button', { class: 'btn big qs-yes', type: 'button', onclick: () => onMove({ k: 'q', ok: 1 }) }, '⭕ 성공'), isEvil(my) ? h('button', { class: 'btn big qs-no', type: 'button', onclick: () => onMove({ k: 'q', ok: 0 }) }, '❌ 실패') : null)
          : h('p', {}, on ? '냈어요. 기다리는 중…' : '원정대가 몰래 성공·실패를 내는 중…'), on && !done && !isEvil(my) ? h('p', {}, '기사는 성공만 낼 수 있어요') : null);
    } else if (s.ph === 'kill') {
      if (my === 'a') add(now, h('h3', {}, '🗡️ 마지막 기회! 멀린은 누구일까요?'), h('div', { class: 'qs-chips' }, roles.map((r, i) => (isEvil(r) ? null : chip(i, false, () => onMove({ k: 'kill', to: i }))))));
      else add(now, h('h3', {}, '기사가 원정 3번 성공!'), h('p', {}, '하지만 암살자 ' + c.names[roles.indexOf('a')] + '이(가) 멀린을 맞히면 하수인이 이겨요…'));
    }
    const lv = s.lv; clear(last);
    if (lv && !over) add(last, h('small', {}, '지난 투표  '), ...roles.map((_, i) => h('span', { class: 'qs-v' + (lv[i] ? ' y' : ' n') }, (lv[i] ? '👍' : '👎') + c.names[i])), s.lf != null && s.ph !== 'quest' && s.ph !== 'vote' ? h('small', {}, '  · 지난 원정 실패표 ' + s.lf + '장') : null);
  }
  function update(s, ctx) { if (s.n !== lastN) { lastN = s.n; if (s.ph !== 'pick') pick = []; } S = s; C = ctx; draw(); }
  return { el, update };
}
