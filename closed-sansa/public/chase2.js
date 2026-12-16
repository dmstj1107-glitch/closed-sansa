// 추격전 둘째·셋째: 숨죽이기(천왕문), 마당 쫓기(석탑 마당)
const rand = (a, b) => a + Math.random() * (b - a);

function make(pad) {
  const root = document.createElement('div');
  root.id = 'chase';
  root.innerHTML = `<canvas></canvas><div class="card"></div>${pad}`;
  document.body.appendChild(root);
  const v = { root, canvas: root.querySelector('canvas'), card: root.querySelector('.card'), W: 0, H: 0 };
  v.g = v.canvas.getContext('2d');
  v.size = () => {
    const r = Math.min(devicePixelRatio, 2);
    v.W = root.clientWidth; v.H = root.clientHeight;
    v.canvas.width = v.W * r; v.canvas.height = v.H * r;
    v.g.setTransform(r, 0, 0, r, 0, 0);
  };
  v.show = html => { v.card.innerHTML = html; v.card.hidden = false; };
  v.size();
  return v;
}
function hud(v, left, life, ratio) {
  const { g, W } = v;
  g.fillStyle = '#e9e1cd'; g.font = '14px serif'; g.textAlign = 'left';
  g.fillText(left, 16, 34);
  g.textAlign = 'right'; g.fillText('●'.repeat(life) + '○'.repeat(3 - life), W - 16, 34);
  g.fillStyle = '#3a4956'; g.fillRect(16, 44, W - 32, 4);
  g.fillStyle = '#e8b45a'; g.fillRect(16, 44, (W - 32) * Math.max(0, Math.min(1, ratio)), 4);
}

/* ---------- 숨죽이기: 눈이 감긴 동안만 앞으로 간다 ---------- */
export function hide({ sound, onWin }) {
  const v = make('<div class="pad"><button id="hold">누르는 동안 앞으로</button></div>');
  const GOAL = 12; // 걸어야 하는 시간(초)
  let state, frame, fails = 0, held = false;
  const fresh = () => ({ run: true, pos: 0, life: 3, phase: 'closed', t: 0, until: rand(1.6, 2.6), hurt: 0, beat: 0, last: performance.now() });

  function draw(now) {
    const { g, W, H } = v, vx = W / 2, vy = H * 0.4;
    g.fillStyle = '#040506'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#15191b'; g.beginPath(); g.moveTo(vx - 30, vy + 20); g.lineTo(vx + 30, vy + 20); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = '#0a0c0d'; g.beginPath(); g.moveTo(vx - 30, vy - 20); g.lineTo(vx + 30, vy - 20); g.lineTo(W, 0); g.lineTo(0, 0); g.fill();
    const ks = Array.from({ length: 9 }, (_, i) => (i / 9 + state.pos * 3) % 1).sort((a, b) => a - b);
    for (const k of ks) {
      const s = 0.05 + 0.95 * k * k, w = 40 * s + 3;
      for (const side of [-1, 1]) {
        const x = vx + side * vx * 0.88 * s;
        g.fillStyle = '#2a1713'; g.fillRect(x - w / 2, vy - vy * s, w, vy * s + (H - vy) * s);
        g.fillStyle = 'rgba(168,67,47,.35)'; g.fillRect(x - w / 2, vy - vy * s, Math.max(1, w * 0.18), vy * s + (H - vy) * s);
      }
    }
    // 복도 끝에 선 것
    const size = 40 + state.pos * 150;
    const body = g.createRadialGradient(vx, vy, 0, vx, vy, size * 1.7);
    body.addColorStop(0, '#000'); body.addColorStop(0.7, 'rgba(0,0,0,.95)'); body.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = body; g.fillRect(vx - size * 2, vy - size * 2, size * 4, size * 4);
    const open = state.phase === 'open', warn = state.phase === 'warn';
    const eyeH = open ? size * 0.13 : warn ? 2 + Math.random() * size * 0.08 : 2;
    g.fillStyle = open ? '#ff3b22' : warn ? `rgba(255,70,40,${0.35 + Math.random() * 0.5})` : 'rgba(120,20,10,.5)';
    g.shadowColor = '#ff3b22'; g.shadowBlur = open ? 24 : 0;
    for (const dx of [-1, 1]) { g.beginPath(); g.ellipse(vx + dx * size * 0.38, vy - size * 0.1, size * 0.2, eyeH, dx * 0.25, 0, 7); g.fill(); }
    g.shadowBlur = 0;
    const glow = g.createRadialGradient(vx, H * 0.88, 0, vx, H * 0.88, 170);
    glow.addColorStop(0, 'rgba(255,170,70,.3)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = glow; g.fillRect(0, H * 0.5, W, H * 0.5);
    if (state.hurt > 0) { g.fillStyle = `rgba(150,0,0,${Math.min(0.4, state.hurt * 0.35)})`; g.fillRect(0, 0, W, H); }
    g.textAlign = 'center'; g.font = '17px serif';
    g.fillStyle = open ? '#ff6a4a' : warn ? '#e8b45a' : '#9fb4a8';
    g.fillText(open ? '눈을 떴다. 멈춰!' : warn ? '눈꺼풀이 떨린다…' : '눈이 감겨 있다.', W / 2, H * 0.64);
    hud(v, `법당 쪽 문까지 ${Math.max(0, Math.ceil((1 - state.pos) * 40))}걸음`, state.life, state.pos);
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now; state.t += dt; state.hurt -= dt; state.beat -= dt;
    if (held) state.pos += dt / GOAL;
    if (state.phase === 'closed' && state.t >= state.until) { state.phase = 'warn'; state.t = 0; }
    else if (state.phase === 'warn' && state.t >= 0.75) { state.phase = 'open'; state.t = 0; state.until = rand(1.1, 2); sound('open'); }
    else if (state.phase === 'open' && state.t >= state.until) { state.phase = 'closed'; state.t = 0; state.until = rand(1.5, 2.8); }
    if (state.phase === 'open' && held && state.t > 0.2 && state.hurt <= 0) {
      state.life--; state.hurt = 1.2; state.pos = Math.max(0, state.pos - 0.08); sound('hit'); navigator.vibrate?.(200);
    }
    if (state.beat <= 0) { sound('heart'); state.beat = state.phase === 'closed' ? 1.1 : 0.5; }
    draw(now);
    if (state.life <= 0) return lose();
    if (state.pos >= 1) return win();
    frame = requestAnimationFrame(tick);
  }
  function start() {
    v.card.hidden = true; held = false;
    state = fresh(); v.root.chaseState = state;
    frame = requestAnimationFrame(tick);
  }
  function lose() {
    state.run = false; held = false; fails++; sound('caught');
    v.show(`<h2>눈이 마주쳤습니다</h2><p>붉은 눈이 당신을 똑바로 봅니다. 정신을 차리니 다시 천왕문 안입니다.</p>
      <button id="retry">다시 걷기</button>${fails >= 3 ? '<button id="skip">건너뛰기</button>' : ''}`);
    v.card.querySelector('#retry').onclick = start;
    const skip = v.card.querySelector('#skip'); if (skip) skip.onclick = leave;
  }
  function win() {
    state.run = false; held = false; sound('safe');
    v.show('<h2>지나갔습니다</h2><p>눈이 다시 감겼습니다. 뒤에서 낮은 숨소리만 따라옵니다.</p><button id="on">범종각으로</button>');
    v.card.querySelector('#on').onclick = leave;
  }
  function leave() {
    cancelAnimationFrame(frame);
    removeEventListener('keydown', keydown); removeEventListener('keyup', keyup); removeEventListener('resize', v.size);
    v.root.remove(); onWin();
  }
  const keydown = e => { if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); held = !!state?.run; } };
  const keyup = e => { if (e.key === ' ' || e.key === 'ArrowUp') held = false; };
  addEventListener('keydown', keydown); addEventListener('keyup', keyup); addEventListener('resize', v.size);
  const btn = v.root.querySelector('#hold');
  btn.addEventListener('pointerdown', () => { held = !!state?.run; });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(t, () => { held = false; });
  btn.addEventListener('contextmenu', e => e.preventDefault());
  state = fresh(); draw(performance.now()); state.run = false;
  v.show('<h2>천왕의 눈이 떠집니다</h2><p>사천왕의 눈이 감겨 있을 때만 <b>버튼을 누르고</b> 앞으로 가세요.<br>눈꺼풀이 떨리면 손을 떼고 숨을 죽이세요.<br>눈이 뜬 채로 움직이면 들킵니다.</p><button id="go">걷기</button>');
  v.card.querySelector('#go').onclick = start;
}

/* ---------- 마당 쫓기: 탑을 끼고 돌며 도깨비불 세 점을 모은다 ---------- */
export function yard({ sound, onWin }) {
  const v = make('');
  let state, frame, fails = 0, target = null;
  const keys = new Set();
  const U = () => Math.min(v.W, v.H);
  const fresh = () => {
    const { W, H } = v;
    return { run: true, t: 0, life: 3, inv: 0, stun: 1.4, R: U() * 0.1, cx: W / 2, cy: H * 0.5, px: W / 2, py: H * 0.86, sx: W / 2, sy: H * 0.2, last: performance.now(),
      lights: [[W * 0.18, H * 0.3], [W * 0.84, H * 0.5], [W * 0.28, H * 0.78]].map(([x, y]) => ({ x, y, got: false })) };
  };
  const out = (s, key, r) => { // 탑 안으로 들어가지 못한다
    const dx = s[key[0]] - s.cx, dy = s[key[1]] - s.cy, d = Math.hypot(dx, dy) || 1, min = s.R + r;
    if (d < min) { s[key[0]] = s.cx + dx / d * min; s[key[1]] = s.cy + dy / d * min; }
  };

  function draw(now) {
    const { g, W, H } = v, s = state;
    g.fillStyle = '#080a0b'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(143,160,168,.14)'; g.lineWidth = 1;
    for (let r = s.R * 1.8; r < Math.max(W, H); r += s.R * 1.4) { g.beginPath(); g.arc(s.cx, s.cy, r, 0, 7); g.stroke(); }
    // 탑 (위에서 본 모습)
    g.fillStyle = '#59656c'; g.fillRect(s.cx - s.R, s.cy - s.R, s.R * 2, s.R * 2);
    g.fillStyle = '#7b878d'; g.fillRect(s.cx - s.R * 0.68, s.cy - s.R * 0.68, s.R * 1.36, s.R * 1.36);
    g.fillStyle = '#9aa6aa'; g.fillRect(s.cx - s.R * 0.36, s.cy - s.R * 0.36, s.R * 0.72, s.R * 0.72);
    for (const l of s.lights) if (!l.got) {
      const p = 0.6 + Math.sin(now / 220 + l.x) * 0.25;
      const f = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, 36);
      f.addColorStop(0, `rgba(190,240,230,${p})`); f.addColorStop(1, 'rgba(90,190,170,0)');
      g.fillStyle = f; g.fillRect(l.x - 36, l.y - 36, 72, 72);
    }
    // 그림자
    const near = 3 - s.life;
    const body = g.createRadialGradient(s.sx, s.sy, 0, s.sx, s.sy, 46 + near * 6);
    body.addColorStop(0, '#000'); body.addColorStop(0.65, 'rgba(0,0,0,.95)'); body.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = body; g.fillRect(s.sx - 70, s.sy - 70, 140, 140);
    g.fillStyle = '#ff3b22'; g.shadowColor = '#ff3b22'; g.shadowBlur = 14;
    for (const dx of [-8, 8]) { g.beginPath(); g.arc(s.sx + dx, s.sy - 4, 3.4, 0, 7); g.fill(); }
    g.shadowBlur = 0;
    // 사람과 등불
    if (s.inv <= 0 || Math.floor(now / 90) % 2) {
      const f = g.createRadialGradient(s.px, s.py, 0, s.px, s.py, 90);
      f.addColorStop(0, 'rgba(255,170,70,.35)'); f.addColorStop(1, 'rgba(255,170,70,0)');
      g.fillStyle = f; g.fillRect(s.px - 90, s.py - 90, 180, 180);
      g.fillStyle = '#9a9c96'; g.beginPath(); g.arc(s.px, s.py, 12, 0, 7); g.fill();
      g.fillStyle = '#d9ac84'; g.beginPath(); g.arc(s.px, s.py, 7, 0, 7); g.fill();
      g.fillStyle = '#e8b45a'; g.beginPath(); g.arc(s.px + 13, s.py - 3, 4, 0, 7); g.fill();
    }
    if (s.inv > 1.2) { g.fillStyle = `rgba(150,0,0,${(s.inv - 1.2) * 0.8})`; g.fillRect(0, 0, W, H); }
    const got = s.lights.filter(l => l.got).length;
    hud(v, `도깨비불 ${got}/3`, s.life, got / 3);
    if (s.t < 4) { g.fillStyle = '#9fb4a8'; g.font = '14px serif'; g.textAlign = 'center'; g.fillText('누른 채 끌면 그쪽으로 걷습니다', W / 2, H - 22); }
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - state.last) / 1000), s = state;
    s.last = now; s.t += dt; s.inv -= dt; s.stun -= dt;
    const sp = U() * 0.38, ss = U() * (0.27 + Math.min(0.1, s.t * 0.003));
    let dx = 0, dy = 0;
    if (target) { dx = target.x - s.px; dy = target.y - s.py; const d = Math.hypot(dx, dy); if (d > 6) { dx /= d; dy /= d; } else dx = dy = 0; }
    if (keys.size) {
      dx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      dy = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
      const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    }
    s.px += dx * sp * dt; s.py += dy * sp * dt;
    if (s.stun <= 0) {
      const d = Math.hypot(s.px - s.sx, s.py - s.sy) || 1;
      let ax = (s.px - s.sx) / d, ay = (s.py - s.sy) / d;
      // 탑이 길을 막으면 한쪽으로 돌아간다 (정반대에 서 있어도 걸리지 않게)
      const cx = s.cx - s.sx, cy = s.cy - s.sy, along = cx * ax + cy * ay, off = cx * -ay + cy * ax;
      if (along > 0 && along < d && Math.abs(off) < s.R + 28) {
        s.side = s.side || (off >= 0 ? -1 : 1);
        const px = -((s.py - s.sy) / d) * s.side * 1.3, py = ((s.px - s.sx) / d) * s.side * 1.3;
        ax = (s.px - s.sx) / d + px; ay = (s.py - s.sy) / d + py;
        const n = Math.hypot(ax, ay) || 1; ax /= n; ay /= n;
      } else s.side = 0;
      s.sx += ax * ss * dt; s.sy += ay * ss * dt;
    }
    out(s, ['px', 'py'], 12); out(s, ['sx', 'sy'], 18);
    s.px = Math.max(16, Math.min(v.W - 16, s.px)); s.py = Math.max(64, Math.min(v.H - 16, s.py));
    s.sx = Math.max(16, Math.min(v.W - 16, s.sx)); s.sy = Math.max(64, Math.min(v.H - 16, s.sy));
    for (const l of s.lights) if (!l.got && Math.hypot(s.px - l.x, s.py - l.y) < 26) { l.got = true; sound('pick'); }
    if (s.inv <= 0 && Math.hypot(s.px - s.sx, s.py - s.sy) < 30) {
      s.life--; s.inv = 1.6; s.stun = 1.2; sound('hit'); navigator.vibrate?.(200);
      const corners = [[20, 70], [v.W - 20, 70], [20, v.H - 20], [v.W - 20, v.H - 20]];
      corners.sort((a, b) => Math.hypot(b[0] - s.px, b[1] - s.py) - Math.hypot(a[0] - s.px, a[1] - s.py));
      [s.sx, s.sy] = corners[0];
    }
    draw(now);
    if (s.life <= 0) return lose();
    if (s.lights.every(l => l.got)) return win();
    frame = requestAnimationFrame(tick);
  }
  function start() { v.card.hidden = true; target = null; state = fresh(); v.root.chaseState = state; frame = requestAnimationFrame(tick); }
  function lose() {
    state.run = false; fails++; sound('caught');
    v.show(`<h2>그림자에 삼켜졌습니다</h2><p>발밑이 어두워지더니, 다시 탑 앞마당입니다.</p><button id="retry">다시 달리기</button>${fails >= 3 ? '<button id="skip">건너뛰기</button>' : ''}`);
    v.card.querySelector('#retry').onclick = start;
    const skip = v.card.querySelector('#skip'); if (skip) skip.onclick = leave;
  }
  function win() {
    state.run = false; sound('safe');
    v.show('<h2>마당이 밝아졌습니다</h2><p>도깨비불 세 점이 모이자 그림자가 탑 아래로 스며들어 사라집니다.</p><button id="on">법당 문으로</button>');
    v.card.querySelector('#on').onclick = leave;
  }
  function leave() {
    cancelAnimationFrame(frame);
    removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', v.size);
    v.root.remove(); onWin();
  }
  const kd = e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); keys.add(e.key); } };
  const ku = e => keys.delete(e.key);
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('resize', v.size);
  const aim = e => { const r = v.canvas.getBoundingClientRect(); target = { x: e.clientX - r.left, y: e.clientY - r.top }; };
  v.canvas.addEventListener('pointerdown', e => { if (state?.run) { v.canvas.setPointerCapture?.(e.pointerId); aim(e); } });
  v.canvas.addEventListener('pointermove', e => { if (target) aim(e); });
  for (const t of ['pointerup', 'pointercancel']) v.canvas.addEventListener(t, () => { target = null; });
  state = fresh(); draw(performance.now()); state.run = false;
  v.show('<h2>마당에서 그림자가 일어납니다</h2><p>탑을 끼고 돌며 그림자를 따돌리세요.<br>마당에 떠 있는 <b>푸른 도깨비불 세 점</b>을 모두 모으면 길이 열립니다.<br>세 번 닿으면 삼켜집니다.</p><button id="go">시작</button>');
  v.card.querySelector('#go').onclick = start;
}
