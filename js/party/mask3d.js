// 🔺 에메랄드 스컬 3D 피라미드(three.js) — 보여 주기만 한다. 누르는 것은 아래 HTML 층 단추가 한다(세계 한 바퀴 3D 판과 같은 약속).
// mount3d(stage, rootEl) → Promise<{ update({ put: [{ v, w }], go: [놓을 수 있는 층…], hi, out }) }> · WebGL 을 못 켜면 reject → 화면은 CSS 피라미드를 그대로 쓴다.
// 층 v(1~5)는 아래부터. 놓은 주사위는 그 층 앞쪽 턱에 나란히 놓인다(많으면 오른쪽 턱으로 이어진다). 5층은 꼭대기 신전 앞의 보석 자리.
export async function mount3d(stage, root) {
  const T = await import('../../vendor/three.module.min.js');
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.1, 100), rd = new T.WebGLRenderer({ antialias: true, alpha: true });
  rd.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap; stage.append(rd.domElement);
  const tex = (draw, w = 256, hh = 256) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  scene.add(new T.HemisphereLight(0xfff6e0, 0x3a5a44, 1.05));
  const sun = new T.DirectionalLight(0xfff0d0, 1.9); sun.position.set(-6, 11, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -4 }); scene.add(sun);
  // 돌 벽돌 무늬
  const brick = (base, line) => tex((g, w, hh) => { g.fillStyle = base; g.fillRect(0, 0, w, hh); g.strokeStyle = line; g.lineWidth = 3;
    for (let r = 0; r < 2; r++) { const y = r * hh / 2; g.strokeRect(-4, y, w + 8, hh / 2); for (let x = (r ? 0 : 32); x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + hh / 2); g.stroke(); } }
    for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(${k % 2 ? 255 : 90},${k % 2 ? 250 : 70},${k % 2 ? 230 : 40},.06)`; g.fillRect(Math.random() * w, Math.random() * hh, 3, 3); } }, 256, 128);
  const W = [7.2, 6.05, 4.9, 3.75, 2.6], H = 0.72, tiers = [];
  const ground = new T.Mesh(new T.CircleGeometry(7.6, 48), new T.ShadowMaterial({ opacity: 0.32 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; scene.add(ground);
  for (let i = 0; i < 5; i++) {
    const side = brick('#e3cf9f', '#a98f5e'); side.wrapS = T.RepeatWrapping; side.repeat.set(Math.max(1, Math.round(W[i] / 1.6)), 1);
    const mats = [0, 1, 2, 3, 4, 5].map(k => new T.MeshStandardMaterial({ color: k === 2 ? 0xf1e2b8 : 0xffffff, map: k === 2 || k === 3 ? null : side, roughness: 0.92 }));
    const m = new T.Mesh(new T.BoxGeometry(W[i], H, W[i]), mats); m.position.y = H / 2 + i * H; m.castShadow = true; m.receiveShadow = true; scene.add(m); tiers.push({ m, mats });
    // 가운데 계단(앞)
    const st = new T.Mesh(new T.BoxGeometry(0.95, H * 0.5, 0.42), new T.MeshStandardMaterial({ color: 0xcdb685, roughness: 0.95 })); st.position.set(0, i * H + H * 0.25, W[i] / 2 + 0.2); st.castShadow = true; st.receiveShadow = true; scene.add(st);
    // 층 번호 표(왼쪽 앞 모서리 벽)
    const lb = new T.Mesh(new T.PlaneGeometry(0.62, 0.5), new T.MeshBasicMaterial({ transparent: true, map: tex((g, w, hh) => { g.fillStyle = 'rgba(58,36,19,.82)'; g.beginPath(); g.roundRect(8, 8, w - 16, hh - 16, 22); g.fill(); g.fillStyle = '#ffe9a6'; g.font = '900 78px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, w / 2, hh / 2 + 4); }, 128, 104) }));
    lb.position.set(-W[i] / 2 + 0.5, i * H + H / 2, W[i] / 2 + 0.012); scene.add(lb);
  }
  // 꼭대기 신전 + 보석 받침
  const topY = 5 * H, tm = new T.MeshStandardMaterial({ color: 0xd8c391, roughness: 0.9 });
  const shrine = new T.Mesh(new T.BoxGeometry(1.25, 0.8, 1.05), tm); shrine.position.set(0, topY + 0.4, -0.45); shrine.castShadow = true; scene.add(shrine);
  const roof = new T.Mesh(new T.BoxGeometry(1.55, 0.2, 1.3), new T.MeshStandardMaterial({ color: 0xc2aa74, roughness: 0.9 })); roof.position.set(0, topY + 0.9, -0.45); roof.castShadow = true; scene.add(roof);
  const door = new T.Mesh(new T.PlaneGeometry(0.42, 0.55), new T.MeshBasicMaterial({ color: 0x2a1c0e })); door.position.set(0, topY + 0.28, 0.08); scene.add(door);
  const socket = new T.Mesh(new T.CylinderGeometry(0.3, 0.36, 0.12, 20), new T.MeshStandardMaterial({ color: 0xa98f5e, roughness: 0.8 })); socket.position.set(0, topY + 0.06, 0.72); scene.add(socket);
  const gem = new T.Mesh(new T.OctahedronGeometry(0.34), new T.MeshStandardMaterial({ color: 0x21d07f, emissive: 0x0a7a44, emissiveIntensity: 0.9, metalness: 0.25, roughness: 0.15, flatShading: true })); gem.position.set(0, topY + 0.55, 0.72); gem.visible = false; gem.castShadow = true; scene.add(gem);
  const glow = new T.PointLight(0x4dffa6, 0, 5); glow.position.copy(gem.position); scene.add(glow);
  // 주사위(돌): 눈 숫자 · 만능은 별
  const faceTex = {}, face = v => faceTex[v] || (faceTex[v] = tex((g, w, hh) => { const gr = g.createLinearGradient(0, 0, w, hh); gr.addColorStop(0, v === 6 ? '#d7f7e5' : '#fbf3dc'); gr.addColorStop(1, v === 6 ? '#8fdcb2' : '#d9cba8'); g.fillStyle = gr; g.fillRect(0, 0, w, hh); g.strokeStyle = 'rgba(90,70,40,.55)'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, hh - 10);
    g.fillStyle = v === 6 ? '#c98a0e' : '#4a3a22'; g.font = '900 150px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v === 6 ? '★' : v, w / 2, hh / 2 + 8); }));
  const diceGeo = new T.BoxGeometry(0.5, 0.5, 0.5), dice = [];
  const slot = (v, k) => {   // v층의 k번째 자리: 그 층 윗면의 앞 턱(가운데 계단을 피해 오른쪽·왼쪽 번갈아) → 넘치면 오른쪽 턱을 따라 뒤로
    if (v === 5) return [0, 5 * H + 0.24, 0.72];
    const i = v - 1, y = v * H + 0.25, zc = (W[i] + W[i + 1]) / 4, per = Math.max(1, Math.floor((W[i] / 2 - 0.3 - 0.85) / 0.5) + 1);
    if (k < per * 2) { const side = k % 2 ? -1 : 1, step = Math.floor(k / 2); return [side * (0.85 + step * 0.5), y, zc]; }
    return [zc, y, W[i] / 2 - 1.0 - (k - per * 2) * 0.5];
  };
  const fit = () => { const w = stage.clientWidth || 420, hh = stage.clientHeight || 380; rd.setSize(w, hh); cam.aspect = w / hh; const far = w / hh < 0.9 ? 1.6 : w / hh < 1.15 ? 1.38 : w / hh < 1.5 ? 1.24 : 1.12; cam.position.set(6.6 * far, 8.4 * far, 11.8 * far); cam.lookAt(0, 1.45, 0); cam.updateProjectionMatrix(); };
  fit(); new ResizeObserver(fit).observe(stage);
  let go = [], out = null, started = false; const clock = new T.Clock();
  const loop = () => {
    if (!root.isConnected && started) { rd.dispose(); return; } if (root.isConnected) started = true;
    requestAnimationFrame(loop); const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, pulse = 0.5 + 0.5 * Math.sin(t * 5);
    tiers.forEach((tr, i) => { const on = go.includes(i + 1); tr.mats.forEach(m => { m.emissive.setHex(on ? 0xf6b21a : 0x000000); m.emissiveIntensity = on ? 0.25 + 0.35 * pulse : 0; }); });
    for (const d of dice) { if (d.s < 1) { d.s = Math.min(1, d.s + dt * 3.2); const e = 1 - Math.pow(1 - d.s, 3); d.m.scale.setScalar(0.2 + 0.8 * e); d.m.position.y = d.y + (1 - e) * 1.6; d.m.rotation.y = (1 - e) * 3; } }
    if (gem.visible) { gem.rotation.y = t * 1.6; gem.position.y = topY + 0.55 + Math.sin(t * 2.4) * 0.06; glow.intensity = 1.6 + pulse; } else glow.intensity = 0;
    scene.rotation.y = Math.sin(t * 0.35) * 0.06 + (out === 'bust' ? Math.sin(t * 30) * 0.004 : 0);
    rd.render(scene, cam);
  };
  loop();
  let sig = '';
  return { update(st) {
    go = st.go || []; out = st.out || null;
    const put = st.put || [], s2 = JSON.stringify(put); if (s2 === sig) return; const fresh = sig !== ''; sig = s2;
    const cnt = {}, want = put.map(d => { const k = cnt[d.v] = (cnt[d.v] || 0) + 1; return { key: d.v + ':' + (k - 1) + ':' + (d.w ? 6 : d.v), v: d.v, k: k - 1, f: d.w ? 6 : d.v }; });
    for (let i = dice.length - 1; i >= 0; i--) if (!want.some(w => w.key === dice[i].key)) { scene.remove(dice[i].m); dice.splice(i, 1); }
    for (const w of want) { if (dice.some(d => d.key === w.key)) continue; if (w.v === 5) continue;
      const mat = new T.MeshStandardMaterial({ map: face(w.f), roughness: 0.55 }), m = new T.Mesh(diceGeo, mat), [x, y, z] = slot(w.v, w.k); m.position.set(x, y, z); m.castShadow = true; m.rotation.y = 0; scene.add(m); dice.push({ key: w.key, m, y, s: fresh ? 0 : 1 }); if (!fresh) m.scale.setScalar(1); }
    gem.visible = put.some(d => d.v === 5);
  } };
}
