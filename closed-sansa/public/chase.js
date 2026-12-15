// 추격전: 범종 소리에 깨어난 그림자(어둑시니)를 따돌리고 석탑까지 달린다.
const LENGTH = 36; // 버텨야 하는 시간(초)

export function chase({ sound, onWin }) {
  const root = document.createElement('div');
  root.id = 'chase';
  root.innerHTML = `<canvas></canvas><div class="card"></div>
    <div class="pad"><button data-k="left" aria-label="왼쪽">◀</button><button data-k="jump">뛰기</button><button data-k="right" aria-label="오른쪽">▶</button></div>`;
  document.body.appendChild(root);
  const canvas = root.querySelector('canvas'), card = root.querySelector('.card'), g = canvas.getContext('2d');
  let W, H, frame, state, fails = 0;

  function size() {
    const r = Math.min(devicePixelRatio, 2);
    W = root.clientWidth; H = root.clientHeight;
    canvas.width = W * r; canvas.height = H * r;
    g.setTransform(r, 0, 0, r, 0, 0);
  }
  function fresh() {
    return { run: true, t: 0, life: 3, lane: 1, x: 1, jump: 0, hurt: 0, next: 1.2, beat: 0, things: [], last: performance.now() };
  }
  function spawn() {
    const hard = state.t / LENGTH; // 0 → 1 로 갈수록 빨라지고 촘촘해진다
    const log = Math.random() < 0.3;
    let lanes = [0, 1, 2];
    if (!log) {
      lanes = lanes.sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.35 + hard * 0.45 ? 2 : 1);
    }
    state.things.push({ log, lanes, z: 1, done: false, speed: 0.55 + hard * 0.3 });
    state.next = 1.25 - hard * 0.45;
  }
  function press(k) {
    if (!state?.run) return;
    if (k === 'left') state.lane = Math.max(0, state.lane - 1);
    if (k === 'right') state.lane = Math.min(2, state.lane + 1);
    if (k === 'jump' && state.jump <= 0) { state.jump = 0.65; sound('step'); }
  }

  const horizon = () => H * 0.34, feet = () => H * 0.72, gap = () => Math.min(W * 0.27, 130);
  const at = (z, lane) => {
    const k = (1 - z) ** 2;
    return { x: W / 2 + (lane - 1) * gap() * (0.12 + 0.88 * k), y: horizon() + (feet() - horizon()) * k, s: 0.12 + 0.88 * k };
  };

  function draw(now) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#030405'); sky.addColorStop(0.34, '#1b252c'); sky.addColorStop(0.36, '#0b0f10'); sky.addColorStop(1, '#050606');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#a8543f'; g.beginPath(); g.arc(W * 0.78, H * 0.14, 24, 0, 7); g.fill();
    // 산길
    g.fillStyle = '#1d211f';
    g.beginPath(); g.moveTo(W / 2 - 24, horizon()); g.lineTo(W / 2 + 24, horizon()); g.lineTo(W / 2 + gap() * 2.6, H); g.lineTo(W / 2 - gap() * 2.6, H); g.fill();
    // 스쳐 가는 나무
    for (let i = 0; i < 14; i++) {
      const z = 1 - ((state.t * 0.45 + i / 14) % 1), side = i % 2 ? 1 : -1;
      const p = at(z, 1 + side * 2.1);
      g.strokeStyle = '#020303'; g.lineCap = 'round'; g.lineWidth = 26 * p.s;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + side * 14 * p.s, p.y - 330 * p.s); g.stroke();
      g.lineWidth = 8 * p.s;
      g.beginPath(); g.moveTo(p.x + side * 8 * p.s, p.y - 190 * p.s); g.lineTo(p.x - side * 90 * p.s, p.y - 280 * p.s); g.stroke();
    }
    // 장애물
    for (const o of [...state.things].sort((a, b) => b.z - a.z)) {
      if (o.z < -0.12) continue;
      if (o.log) {
        const a = at(o.z, -0.2), b = at(o.z, 2.2);
        g.strokeStyle = '#6b452a'; g.lineCap = 'round'; g.lineWidth = 30 * a.s;
        g.beginPath(); g.moveTo(a.x, a.y - 14 * a.s); g.lineTo(b.x, b.y - 14 * b.s); g.stroke();
        g.strokeStyle = '#c99a6a'; g.lineWidth = 3 * a.s;
        g.beginPath(); g.moveTo(a.x, a.y - 26 * a.s); g.lineTo(b.x, b.y - 26 * b.s); g.stroke();
      } else for (const lane of o.lanes) {
        const p = at(o.z, lane), s = p.s;
        g.fillStyle = '#67716f';
        g.beginPath(); g.moveTo(p.x - 46 * s, p.y); g.lineTo(p.x - 30 * s, p.y - 50 * s); g.lineTo(p.x + 4 * s, p.y - 68 * s); g.lineTo(p.x + 36 * s, p.y - 42 * s); g.lineTo(p.x + 48 * s, p.y); g.fill();
        g.strokeStyle = '#b7c2bd'; g.lineWidth = 2 * s; g.stroke();
      }
    }
    // 달리는 사람 (등불을 든 뒷모습)
    const lift = state.jump > 0 ? Math.sin((1 - state.jump / 0.65) * Math.PI) * 90 : 0;
    const x = W / 2 + (state.x - 1) * gap(), y = feet() - lift, bob = state.jump > 0 ? 0 : Math.abs(Math.sin(now / 90)) * 7;
    const glow = g.createRadialGradient(x, y - 40, 0, x, y - 40, 150);
    glow.addColorStop(0, 'rgba(255,170,70,.35)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = glow; g.fillRect(x - 150, y - 190, 300, 300);
    if (state.hurt <= 0 || Math.floor(now / 80) % 2) {
      g.strokeStyle = '#8d8f8a'; g.lineWidth = 11;
      const step = state.jump > 0 ? 8 : Math.sin(now / 90) * 16;
      g.beginPath(); g.moveTo(x - 9, y - 34 - bob); g.lineTo(x - 12, y - step / 2 - 6); g.moveTo(x + 9, y - 34 - bob); g.lineTo(x + 12, y + step / 2 - 6); g.stroke();
      g.fillStyle = '#9a9c96'; g.beginPath(); g.moveTo(x - 24, y - 28 - bob); g.lineTo(x - 13, y - 82 - bob); g.lineTo(x + 13, y - 82 - bob); g.lineTo(x + 24, y - 28 - bob); g.fill();
      g.fillStyle = '#d9ac84'; g.beginPath(); g.arc(x, y - 96 - bob, 14, 0, 7); g.fill();
      g.fillStyle = '#e8b45a'; g.beginPath(); g.ellipse(x + 34, y - 46 - bob, 9, 13, 0, 0, 7); g.fill();
    }
    // 뒤쫓는 그림자: 부딪힐수록 커진다
    const near = 3 - state.life, top = H - 165 - near * H * 0.07 - Math.sin(now / 260) * 10;
    const dark = g.createLinearGradient(0, top - 90, 0, H);
    dark.addColorStop(0, 'rgba(0,0,0,0)'); dark.addColorStop(0.4, 'rgba(0,0,0,.93)');
    g.fillStyle = dark; g.beginPath(); g.moveTo(0, H);
    for (let px = 0; px <= W + 30; px += 30) g.lineTo(px, top + Math.sin(px / 23 + now / 180) * 22 + Math.abs(px - W / 2) * 0.12);
    g.lineTo(W, H); g.fill();
    g.fillStyle = '#ff3b22'; g.shadowColor = '#ff3b22'; g.shadowBlur = 18;
    for (const dx of [-26, 26]) { g.beginPath(); g.ellipse(W / 2 + dx + Math.sin(now / 600) * 30, top + 34, 9 + near * 2, 4 + near, dx > 0 ? -0.3 : 0.3, 0, 7); g.fill(); }
    g.shadowBlur = 0;
    // 남은 거리와 기력
    g.fillStyle = '#e9e1cd'; g.font = '14px serif'; g.textAlign = 'left';
    g.fillText(`석탑까지 ${Math.max(0, Math.ceil((LENGTH - state.t) * 5))}걸음`, 16, 34);
    g.textAlign = 'right'; g.fillText('●'.repeat(state.life) + '○'.repeat(3 - state.life), W - 16, 34);
    g.fillStyle = '#3a4956'; g.fillRect(16, 44, W - 32, 4);
    g.fillStyle = '#e8b45a'; g.fillRect(16, 44, (W - 32) * Math.min(1, state.t / LENGTH), 4);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    state.t += dt;
    state.jump -= dt; state.hurt -= dt;
    state.x += (state.lane - state.x) * Math.min(1, dt * 18);
    if ((state.next -= dt) <= 0 && state.t < LENGTH - 2.5) spawn();
    if ((state.beat -= dt) <= 0) { sound('heart'); state.beat = 0.35 + state.life * 0.18; }
    for (const o of state.things) {
      o.z -= o.speed * dt;
      if (!o.done && o.z <= 0.03) {
        o.done = true;
        const hit = o.log ? state.jump <= 0 : o.lanes.includes(state.lane) && state.jump <= 0.0;
        if (hit) { state.life--; state.hurt = 0.8; sound('hit'); navigator.vibrate?.(180); }
      }
    }
    state.things = state.things.filter(o => o.z > -0.2);
    draw(now);
    if (state.life <= 0) return lose();
    if (state.t >= LENGTH) return win();
    frame = requestAnimationFrame(tick);
  }

  function show(html) { card.innerHTML = html; card.hidden = false; }
  function start() {
    card.hidden = true;
    state = fresh();
    root.chaseState = state; // 자동 시험용
    frame = requestAnimationFrame(tick);
  }
  function lose() {
    state.run = false; fails++; sound('caught');
    show(`<h2>붙잡혔습니다</h2><p>그림자가 발목을 감쌌습니다. 눈을 감았다 뜨니 다시 범종각 앞입니다.</p>
      <button id="retry">다시 달리기</button>${fails >= 3 ? '<button id="skip">추격 건너뛰기</button>' : ''}`);
    card.querySelector('#retry').onclick = start;
    const skip = card.querySelector('#skip');
    if (skip) skip.onclick = leave;
  }
  function win() {
    state.run = false; sound('safe');
    show('<h2>따돌렸습니다</h2><p>석탑의 그늘에 들어서자 그림자가 멈춰 섭니다.</p><button id="on">석탑 마당으로</button>');
    card.querySelector('#on').onclick = leave;
  }
  function leave() {
    cancelAnimationFrame(frame);
    removeEventListener('keydown', key); removeEventListener('resize', size);
    root.remove();
    onWin();
  }
  const key = e => {
    const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ' ': 'jump' }[e.key];
    if (k && state?.run) { e.preventDefault(); press(k); }
  };
  addEventListener('keydown', key);
  addEventListener('resize', size);
  for (const b of root.querySelectorAll('[data-k]')) b.addEventListener('pointerdown', () => press(b.dataset.k));
  size();
  state = fresh();
  draw(performance.now());
  state.run = false;
  show('<h2>무언가 깨어났습니다</h2><p>종소리를 듣고 그림자가 쫓아옵니다.<br>돌은 <b>◀ ▶</b>로 피하고, 쓰러진 나무는 <b>뛰기</b>로 넘으세요.<br>세 번 부딪히면 붙잡힙니다.</p><button id="go">달리기</button>');
  card.querySelector('#go').onclick = start;
}
