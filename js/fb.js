// Firebase 연결 (모듈) — 연결 코드(apiKey.projectId.region) 하나로 연다. 다른 파일은 connect()가 돌려준 api 만 쓴다.
// 코드 찾는 순서: 주소 ?fb= → 이 기기 저장(bc_fb) → js/config.js 의 DEFAULT_FB
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const KEY = 'bc_fb';

export function configFromCode(code) {
  const p = String(code || '').trim().split('.');
  if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return null;
  const [apiKey, projectId, region] = p;
  const databaseURL = region === 'us-central1'
    ? 'https://' + projectId + '-default-rtdb.firebaseio.com'
    : 'https://' + projectId + '-default-rtdb.' + region + '.firebasedatabase.app';
  return { apiKey, authDomain: projectId + '.firebaseapp.com', projectId, databaseURL };
}

export function findCode() {
  const q = new URLSearchParams(location.search).get('fb');
  if (q && configFromCode(q)) { try { localStorage.setItem(KEY, q); } catch (e) { } return q; }
  let s = ''; try { s = localStorage.getItem(KEY) || ''; } catch (e) { }
  if (configFromCode(s)) return s;
  const d = window.DEFAULT_FB || '';
  return configFromCode(d) ? d : '';
}
export function saveCode(code) { try { localStorage.setItem(KEY, code); } catch (e) { } }

let ready = null;
export const isDemo = () => !!window.FORCE_DEMO || /[?&]demo=1/.test(location.search);
// opt.manual(진행 화면): 저절로 익명 로그인하지 않는다 — 이미 로그인돼 있으면(구글·익명) 그대로 쓰고, 아니면 api.user 가 null 인 채로 돌려준다(화면이 google()/anon() 을 부른다)
export function connect(opt = {}) {
  if (ready) return ready;
  const demo = isDemo();
  const code = demo ? 'demo.demo.asia-southeast1' : findCode();
  if (!code) return Promise.reject(new Error('NO_CODE'));
  ready = (async () => {
    const [A, Au, D] = demo ? await import('./demo-fb.js').then(m => [m, m, m]) : await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js')]);
    const app = A.initializeApp(configFromCode(code));
    const auth = Au.getAuth(app);
    let user = await new Promise(res => { const off = Au.onAuthStateChanged(auth, u => { off(); res(u); }); });   // 이 기기에 남아 있는 로그인(구글이면 다른 기기에서도 같은 uid)
    if (!user && !(opt.manual && !demo)) user = (await Au.signInAnonymously(auth)).user;
    const who = u => (u ? { uid: u.uid, anon: !!u.isAnonymous || demo, name: u.displayName || '', email: u.email || '' } : null);
    const db = D.getDatabase(app);
    const R = p => D.ref(db, p);
    let offset = 0;
    D.onValue(R('.info/serverTimeOffset'), s => { offset = Number(s.val()) || 0; });
    const api = {
      uid: user ? user.uid : '', user: who(user), demo, code,
      fbParam: code === (window.DEFAULT_FB || '') ? '' : code,
      now: () => Date.now() + offset,
      get: async p => (await D.get(R(p))).val(),
      set: (p, v) => D.set(R(p), v),
      update: (p, v) => D.update(R(p), v),
      remove: p => D.remove(R(p)),
      tx: (p, fn, local = true) => D.runTransaction(R(p), fn, { applyLocally: local }),   // local = false: 서버가 확정한 결과만 기기에 알린다(매칭 큐 — 미리 적용하면 '가짜 매칭'이 보인다)
      on: (p, cb) => D.onValue(R(p), s => cb(s.val()), err => { console.warn('[fb]', p, err); }),
      onConn: cb => D.onValue(R('.info/connected'), s => cb(!!s.val())),
      onDisconnectSet: (p, v) => D.onDisconnect(R(p)).set(v),
      onDisconnectCancel: p => D.onDisconnect(R(p)).cancel(),
      // 교사 로그인: 구글(익명으로 쓰던 기기면 그 계정에 구글을 이어 붙여 uid·카페를 그대로 지킨다. 이미 있는 구글 계정이면 그 계정으로 바꿔 들어간다)
      async google() {
        const prov = new Au.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
        let u;
        if (auth.currentUser && auth.currentUser.isAnonymous) {
          try { u = (await Au.linkWithPopup(auth.currentUser, prov)).user; }
          catch (e) { if (e && e.code === 'auth/credential-already-in-use') u = (await Au.signInWithCredential(auth, Au.GoogleAuthProvider.credentialFromError(e))).user; else throw e; }
        } else u = (await Au.signInWithPopup(auth, prov)).user;
        await u.getIdToken(true).catch(() => { });   // 이어 붙인 직후에도 규칙이 구글 계정(메일 확인됨)으로 알아보게 표를 새로 받는다
        api.uid = u.uid; api.user = who(u); return api.user;
      },
      async anon() { const u = auth.currentUser || (await Au.signInAnonymously(auth)).user; api.uid = u.uid; api.user = who(u); return api.user; },
      async logout() { await Au.signOut(auth); api.uid = ''; api.user = null; },
    };
    return api;
  })();
  ready.catch(() => { ready = null; });
  return ready;
}
