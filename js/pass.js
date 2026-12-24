// 🎟️ 이용권 — 체크보드(classcheck) MKL 상점의 「☕ 보드게임 카페 이용권」과 잇는다 (2026-12-24)
// 자율 카페(cfg.stay)에서 cfg.pass 가 켜져 있으면: 학생은 체크보드 이름 + 비밀번호(PIN)로 본인 확인을 하고,
// 선생님이 승인한 이용권(체크보드 DB 의 bank/cafepass/{날짜}/{주문})에 적힌 게임을 적힌 시간에만 할 수 있다.
// 체크보드는 다른 Firebase 프로젝트라서 두 번째 연결(hub)을 연다 — 연결 코드는 js/config.js 의 HUB_FB.
// ⚠️ 막는 곳은 이 화면(기기)이다. 보드게임 카페의 보안 규칙은 체크보드 DB 를 못 읽어서, 개발자 도구까지 쓰면 뚫린다(교실용).
import { configFromCode, isDemo } from './fb.js';
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const p2 = n => String(n).padStart(2, '0');
export const dayStr = (d = new Date()) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
export const hmStr = (d = new Date()) => p2(d.getHours()) + ':' + p2(d.getMinutes());

/* ---------- 계산(화면 없음 — node 로 시험) ---------- */
// 그날 이용권 묶음(all = { 주문: { g, sn, from, to, o, m: { sid: true } } }) 가운데 내가 들어 있는 것, 이른 시간부터
export const myPasses = (all, sid) => Object.entries(all || {}).filter(([, p]) => p && sid && p.m && p.m[sid] && p.g && p.from && p.to).map(([id, p]) => Object.assign({ id }, p)).sort((a, b) => a.from.localeCompare(b.from));
export const passState = (p, hm) => (hm < p.from ? 'soon' : hm < p.to ? 'on' : 'done');   // 아직 · 지금 · 끝남
export const passFor = (list, g, hm) => list.find(p => p.g === g && passState(p, hm) === 'on') || null;
// 다음에 화면이 바뀔 때까지 남은 ms(이용권이 열리거나 닫히는 가장 가까운 시각) — 없으면 0
export function nextFlip(list, now = new Date()) {
  const hm = hmStr(now), ts = list.flatMap(p => [p.from, p.to]).filter(t => t > hm).sort();
  if (!ts.length) return 0;
  const [h, m] = ts[0].split(':').map(Number), at = new Date(now); at.setHours(h, m, 0, 0);
  return Math.max(1000, at - now + 500);
}

/* ---------- 체크보드 연결 ---------- */
let hub = null;
export function connectHub() {
  if (hub) return hub;
  hub = (async () => {
    const demo = isDemo(), cfg = configFromCode(window.HUB_FB || '');
    if (!demo && !cfg) throw new Error('NO_HUB');
    const [A, Au, D] = demo ? await import('./demo-fb.js').then(m => [m, m, m]) : await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js')]);
    const app = A.initializeApp(demo ? {} : cfg, 'hub');
    const auth = Au.getAuth(app);
    let user = await new Promise(res => { const off = Au.onAuthStateChanged(auth, u => { off(); res(u); }); });
    if (!user) user = (await Au.signInAnonymously(auth)).user;
    const db = D.getDatabase(app), pre = demo ? 'hubdemo/' : '', R = p => D.ref(db, pre + p);
    const get = async p => (await D.get(R(p))).val();
    if (demo) await seedDemo(get, (p, v) => D.set(R(p), v));
    return {
      uid: user.uid,
      // 이름 고르기용 명단(전학 간 학생 빼고, 번호순)
      roster: async () => Object.entries(await get('roster') || {}).filter(([, r]) => r && r.name && r.active !== false).map(([sid, r]) => ({ sid, no: r.no, name: r.name })).sort((a, b) => a.no - b.no),
      // 이 기기가 전에 본인 확인을 했으면 그 학생(비밀번호가 바뀌었으면 null) — 내 구매 신청을 읽어 본다(비밀번호가 맞는 기기만 읽힘)
      me: async () => {
        const b = await get('bind/' + user.uid).catch(() => null); if (!b || !b.s) return null;
        if (demo) return (await get('pins/' + b.s)) === b.p ? b.s : null;
        return get('bank/orders/' + b.s).then(() => b.s, () => null);
      },
      // 본인 확인: 체크보드 규칙이 비밀번호를 맞춰 보고, 맞을 때만 받아 준다 → 'ok' | 'nopin'(체크보드에서 아직 비밀번호를 안 정함) | 'bad'
      login: async (sid, pin) => {
        if (!(await get('pinset/' + sid).catch(() => null))) return 'nopin';
        if (demo) { if ((await get('pins/' + sid)) !== pin) return 'bad'; await D.set(R('bind/' + user.uid), { s: sid, p: pin }); return 'ok'; }
        return D.set(R('bind/' + user.uid), { s: sid, p: pin }).then(() => 'ok', () => 'bad');
      },
      logout: () => D.remove(R('bind/' + user.uid)).catch(() => { }),
      onPasses: (day, cb) => D.onValue(R('bank/cafepass/' + day), s => cb(s.val() || {}), () => cb(null)),
    };
  })();
  hub.catch(() => { hub = null; });
  return hub;
}

// 🤖 혼자 체험(demo)용 가짜 체크보드: 학생 6명(비밀번호 모두 2580), 오늘 이용권 2장 — 사목(하루 종일 · 하나+두리), 쿼리도(밤 11:58~11:59 · 세찌+네모)
async function seedDemo(get, set) {
  if (await get('roster')) return;
  const names = ['하나', '두리', '세찌', '네모', '다솜', '여울'], roster = {}, pins = {}, pinset = {};
  names.forEach((n, i) => { const sid = 's' + p2(i + 1); roster[sid] = { no: i + 1, name: n, active: true }; pins[sid] = '2580'; pinset[sid] = true; });
  await set('', { roster, pins, pinset, bank: { cafepass: { [dayStr()]: {
    d1: { g: 'four', sn: '하루 종일', from: '00:00', to: '23:59', o: 's01', m: { s01: true, s02: true } },
    d2: { g: 'quoridor', sn: '밤', from: '23:58', to: '23:59', o: 's03', m: { s03: true, s04: true } } } } } });
}
