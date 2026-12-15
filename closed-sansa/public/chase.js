// 추격전: 산사를 지나는 세 갈래 길에서 뒤쫓는 그림자를 따돌린다.
//   forest : 범종 소리에 깨어난 어둑시니를 따돌리고 석탑까지 (돌은 옆으로, 쓰러진 나무는 뛰어서)
//   bamboo : 안개 낀 대숲. 늘어진 대나무는 숙여서 지나간다.
//   stairs : 열린 법당 문으로 이어진 돌계단. 무너진 계단은 뛰고, 풍경 줄은 숙인다.
const VARIANTS = {
  forest: {
    length: 36, speed: 1, ducks: false,
    weights: { log: 0.3, rock: 0.7 },
    goal: n => `석탑까지 ${n}걸음`,
    sky: ['#030405', '#1b252c', '#0b0f10', '#050606'], moon: '#a8543f', road: '#1d211f', side: 'tree',
    rock: ['#67716f', '#b7c2bd'], log: ['#6b452a', '#c99a6a'], eyes: '#ff3b22',
    intro: '<h2>무언가 깨어났습니다</h2><p>종소리를 듣고 그림자가 쫓아옵니다.<br>돌은 <b>◀ ▶</b>로 피하고, 쓰러진 나무는 <b>뛰기</b>로 넘으세요.<br>세 번 부딪히면 붙잡힙니다.</p>',
    lose: '그림자가 발목을 감쌌습니다. 눈을 깜박이니 다시 범종각 앞입니다.',
    win: ['따돌렸습니다', '석탑의 그늘에 들어서자 그림자가 멈춰 섭니다.', '석탑 마당으로'],
  },
  bamboo: {
    length: 38, speed: 1.08, ducks: true,
    weights: { log: 0.22, rock: 0.4, hang: 0.38 },
    goal: n => `대숲 끝까지 ${n}걸음`,
    sky: ['#04070a', '#1a2c2a', '#0a1210', '#040807'], moon: '#c9d6c4', road: '#1a221d', side: 'bamboo',
    rock: ['#5d6b57', '#a9bba2'], log: ['#4f6a3a', '#b9d08a'], hang: ['#6f8a4d', '#cfe3a0'], eyes: '#9dff4a',
    intro: '<h2>대숲이 속삭입니다</h2><p>안개 속에서 무언가 대를 헤치며 따라옵니다.<br>돌은 <b>◀ ▶</b>, 쓰러진 대는 <b>뛰기</b>,<br>늘어진 대나무는 <b>숙이기</b>로 지나가세요.<br>세 번 부딪히면 붙잡힙니다.</p>',
    lose: '대나무 사이로 손이 뻗어 옷깃을 잡았습니다. 눈을 깜박이니 다시 대숲 입구입니다.',
    win: ['빠져나왔습니다', '대숲이 끝나고 달빛이 쏟아집니다. 그림자는 더 따라오지 못합니다.', '다음으로'],
  },
  stairs: {
    length: 34, speed: 1.18, ducks: true,
    weights: { log: 0.28, rock: 0.4, hang: 0.32 },
    goal: n => `법당까지 ${n}걸음`,
    sky: ['#06040a', '#2a1a22', '#120a0e', '#060306'], moon: '#d9ac84', road: '#241a1a', side: 'pillar',
    rock: ['#7a5a4c', '#d6b49a'], log: ['#2b2a2d', '#8b8a90'], hang: ['#8a3929', '#e8b45a'], eyes: '#ff9a3b',
    intro: '<h2>문이 열리자 그림자가 되돌아옵니다</h2><p>마지막 돌계단입니다. 법당까지 쉬지 말고 오르세요.<br>깨진 기왓장은 <b>◀ ▶</b>, 무너진 계단은 <b>뛰기</b>,<br>처마 풍경 줄은 <b>숙이기</b>로 지나갑니다.<br>세 번 부딪히면 붙잡힙니다.</p>',
    lose: '계단 아래로 끌려 내려갑니다. 눈을 깜박이니 다시 법당 문 앞입니다.',
    win: ['올랐습니다', '법당 문턱을 넘자 그림자가 문 밖에서 멈춰 섭니다.', '법당으로'],
  },
};

export function chase({ sound, onWin, variant = 'forest' }) {
  const V = VARIANTS[variant] || VARIANTS.forest;
  const LENGTH = V.length;
  const root = document.createElement('div');
  root.id = 'chase';
  root.innerHTML = `<canvas></canvas><div class="card"></div>
    <div class="pad"><button data-k="left" aria-label="왼쪽">◀</button><button data-k="jump">뛰기</button>${V.ducks ? '<button data-k="duck">숙이기</button>' : ''}<button data-k="right" aria-label="오른쪽">▶</button></div>`;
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
    return { run: true, t: 0, life: 3, lane: 1, x: 1, jump: 0, duck: 0, hurt: 0, next: 1.2, beat: 0, things: [], last: performance.now() };
  }
  function pick() {
    let r = Math.random();
    for (const [kind, w] of Object.entries(V.weights)) { if ((r -= w) <= 0) return kind; }
    return 'rock';
  }
  function spawn() {
    const hard = state.t / LENGTH; // 0 → 1 로 갈수록 빨라지고 촘촘해진다
    const kind = pick();
    let lanes = [0, 1, 2];
    if (kind === 'rock') {
      lanes = lanes.sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.35 + hard * 0.45 ? 2 : 1);
    }
    state.things.push({ kind, log: kind === 'log', lanes, z: 1, done: false, speed: (0.55 + hard * 0.3) * V.speed });
    state.next = (1.25 - hard * 0.45) / V.speed;
  }
  function press(k) {
    if (!state?.run) return;
    if (k === 'left') state.lane = Math.max(0, state.lane - 1);
    if (k === 'right') state.lane = Math.min(2, state.lane + 1);
    if (k === 'jump' && state.jump <= 0 && state.duck <= 0) { state.jump = 0.65; sound('step'); }
    if (k === 'duck' && V.ducks && state.duck <= 0 && state.jump <= 0) { state.duck = 0.6; sound('step'); }
  }

  const horizon = () => H * 0.34, feet = () => H * 0.72, gap = () => Math.min(W * 0.27, 130);
  const at = (z, lane) => {
    const k = (1 - z) ** 2;
    return { x: W / 2 + (lane - 1) * gap() * (0.12 + 0.88 * k), y: horizon() + (feet() - horizon()) * k, s: 0.12 + 0.88 * k };
  };

  function sideScenery() {
    for (let i = 0; i < 14; i++) {
      const z = 1 - ((state.t * 0.45 + i / 14) % 1), side = i % 2 ? 1 : -1;
      const p = at(z, 1 + side * 2.1);
      g.lineCap = 'round';
      if (V.side === 'bamboo') {
        g.strokeStyle = '#08130d'; g.lineWidth = 16 * p.s;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + side * 6 * p.s, p.y - 380 * p.s); g.stroke();
        g.strokeStyle = '#2f4a37'; g.lineWidth = 3 * p.s;
        for (let n = 1; n < 5; n++) { g.beginPath(); g.moveTo(p.x - 9 * p.s, p.y - n * 80 * p.s); g.lineTo(p.x + 9 * p.s, p.y - n * 80 * p.s); g.stroke(); }
      } else if (V.side === 'pillar') {
        g.strokeStyle = '#3a1812'; g.lineWidth = 30 * p.s;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, p.y - 300 * p.s); g.stroke();
        g.fillStyle = '#e8b45a';
        g.beginPath(); g.ellipse(p.x - side * 30 * p.s, p.y - 230 * p.s, 11 * p.s, 15 * p.s, 0, 0, 7); g.fill();
      } else {
        g.strokeStyle = '#020303'; g.lineWidth = 26 * p.s;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + side * 14 * p.s, p.y - 330 * p.s); g.stroke();
        g.lineWidth = 8 * p.s;
        g.beginPath(); g.moveTo(p.x + side * 8 * p.s, p.y - 190 * p.s); g.lineTo(p.x - side * 90 * p.s, p.y - 280 * p.s); g.stroke();
      }
    }
  }

  function draw(now) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, V.sky[0]); sky.addColorStop(0.34, V.sky[1]); sky.addColorStop(0.36, V.sky[2]); sky.addColorStop(1, V.sky[3]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = V.moon; g.beginPath(); g.arc(W * 0.78, H * 0.14, 24, 0, 7); g.fill();
    // 길
    g.fillStyle = V.road;
    g.beginPath(); g.moveTo(W / 2 - 24, horizon()); g.lineTo(W / 2 + 24, horizon()); g.lineTo(W / 2 + gap() * 2.6, H); g.lineTo(W / 2 - gap() * 2.6, H); g.fill();
    if (V.side === 'pillar') { // 계단의 가로 선
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const z = 1 - ((state.t * 0.9 + i / 12) % 1), a = at(z, -1.3), b = at(z, 3.3);
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
    }
    sideScenery();
    // 장애물
    for (const o of [...state.things].sort((a, b) => b.z - a.z)) {
      if (o.z < -0.12) continue;
      if (o.kind === 'log') {
        const a = at(o.z, -0.2), b = at(o.z, 2.2), c = V.log;
        g.strokeStyle = c[0]; g.lineCap = 'round'; g.lineWidth = 30 * a.s;
        g.beginPath(); g.moveTo(a.x, a.y - 14 * a.s); g.lineTo(b.x, b.y - 14 * b.s); g.stroke();
        g.strokeStyle = c[1]; g.lineWidth = 3 * a.s;
        g.beginPath(); g.moveTo(a.x, a.y - 26 * a.s); g.lineTo(b.x, b.y - 26 * b.s); g.stroke();
      } else if (o.kind === 'hang') {
        // 길을 가로질러 허리 높이에 걸린 것: 숙여야 지난다
        const a = at(o.z, -0.4), b = at(o.z, 2.4), c = V.hang;
        g.strokeStyle = c[0]; g.lineCap = 'round'; g.lineWidth = 14 * a.s;
        g.beginPath(); g.moveTo(a.x, a.y - 92 * a.s); g.lineTo(b.x, b.y - 92 * b.s); g.stroke();
        g.strokeStyle = c[1]; g.lineWidth = 2.5 * a.s;
        g.beginPath(); g.moveTo(a.x, a.y - 98 * a.s); g.lineTo(b.x, b.y - 98 * b.s); g.stroke();
        for (const lane of [0, 1, 2]) { // 매달린 것
          const p = at(o.z, lane);
          g.strokeStyle = c[0]; g.lineWidth = 2 * p.s;
          g.beginPath(); g.moveTo(p.x, p.y - 92 * p.s); g.lineTo(p.x, p.y - 66 * p.s); g.stroke();
          g.fillStyle = c[1]; g.beginPath(); g.ellipse(p.x, p.y - 58 * p.s, 7 * p.s, 10 * p.s, 0, 0, 7); g.fill();
        }
      } else for (const lane of o.lanes) {
        const p = at(o.z, lane), s = p.s;
        g.fillStyle = V.rock[0];
        g.beginPath(); g.moveTo(p.x - 46 * s, p.y); g.lineTo(p.x - 30 * s, p.y - 50 * s); g.lineTo(p.x + 4 * s, p.y - 68 * s); g.lineTo(p.x + 36 * s, p.y - 42 * s); g.lineTo(p.x + 48 * s, p.y); g.fill();
        g.strokeStyle = V.rock[1]; g.lineWidth = 2 * s; g.stroke();
      }
    }
    // 달리는 사람 (등불을 든 뒷모습)
    const lift = state.jump > 0 ? Math.sin((1 - state.jump / 0.65) * Math.PI) * 90 : 0;
    const crouch = state.duck > 0 ? 1 : 0;
    const x = W / 2 + (state.x - 1) * gap(), y = feet() - lift, bob = state.jump > 0 || crouch ? 0 : Math.abs(Math.sin(now / 90)) * 7;
    const glow = g.createRadialGradient(x, y - 40, 0, x, y - 40, 150);
    glow.addColorStop(0, 'rgba(255,170,70,.35)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = glow; g.fillRect(x - 150, y - 190, 300, 300);
    if (state.hurt <= 0 || Math.floor(now / 80) % 2) {
      const sq = crouch ? 0.55 : 1; // 숙이면 키가 줄어든다
      g.strokeStyle = '#8d8f8a'; g.lineWidth = 11;
      const step = state.jump > 0 || crouch ? 8 : Math.sin(now / 90) * 16;
      g.beginPath(); g.moveTo(x - 9, y - 34 * sq - bob); g.lineTo(x - 12, y - step / 2 - 6); g.moveTo(x + 9, y - 34 * sq - bob); g.lineTo(x + 12, y + step / 2 - 6); g.stroke();
      g.fillStyle = '#9a9c96'; g.beginPath(); g.moveTo(x - 24, y - 28 * sq - bob); g.lineTo(x - 13, y - 82 * sq - bob); g.lineTo(x + 13, y - 82 * sq - bob); g.lineTo(x + 24, y - 28 * sq - bob); g.fill();
      g.fillStyle = '#d9ac84'; g.beginPath(); g.arc(x, y - 96 * sq - bob + (crouch ? 6 : 0), 14, 0, 7); g.fill();
      g.fillStyle = '#e8b45a'; g.beginPath(); g.ellipse(x + 34, y - 46 * sq - bob, 9, 13, 0, 0, 7); g.fill();
    }
    // 뒤쫓는 그림자: 부딪힐수록 커진다
    const near = 3 - state.life, top = H - 165 - near * H * 0.07 - Math.sin(now / 260) * 10;
    const dark = g.createLinearGradient(0, top - 90, 0, H);
    dark.addColorStop(0, 'rgba(0,0,0,0)'); dark.addColorStop(0.4, 'rgba(0,0,0,.93)');
    g.fillStyle = dark; g.beginPath(); g.moveTo(0, H);
    for (let px = 0; px <= W + 30; px += 30) g.lineTo(px, top + Math.sin(px / 23 + now / 180) * 22 + Math.abs(px - W / 2) * 0.12);
    g.lineTo(W, H); g.fill();
    g.fillStyle = V.eyes; g.shadowColor = V.eyes; g.shadowBlur = 18;
    for (const dx of [-26, 26]) { g.beginPath(); g.ellipse(W / 2 + dx + Math.sin(now / 600) * 30, top + 34, 9 + near * 2, 4 + near, dx > 0 ? -0.3 : 0.3, 0, 7); g.fill(); }
    g.shadowBlur = 0;
    // 남은 거리와 기력
    g.fillStyle = '#e9e1cd'; g.font = '14px serif'; g.textAlign = 'left';
    g.fillText(V.goal(Math.max(0, Math.ceil((LENGTH - state.t) * 5))), 16, 34);
    g.textAlign = 'right'; g.fillText('●'.repeat(state.life) + '○'.repeat(3 - state.life), W - 16, 34);
    g.fillStyle = '#3a4956'; g.fillRect(16, 44, W - 32, 4);
    g.fillStyle = '#e8b45a'; g.fillRect(16, 44, (W - 32) * Math.min(1, state.t / LENGTH), 4);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    state.t += dt;
    state.jump -= dt; state.duck -= dt; state.hurt -= dt;
    state.x += (state.lane - state.x) * Math.min(1, dt * 18);
    if ((state.next -= dt) <= 0 && state.t < LENGTH - 2.5) spawn();
    if ((state.beat -= dt) <= 0) { sound('heart'); state.beat = 0.35 + state.life * 0.18; }
    for (const o of state.things) {
      o.z -= o.speed * dt;
      if (!o.done && o.z <= 0.03) {
        o.done = true;
        const hit = o.kind === 'log' ? state.jump <= 0
          : o.kind === 'hang' ? state.duck <= 0
          : o.lanes.includes(state.lane) && state.jump <= 0.0;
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
    show(`<h2>붙잡혔습니다</h2><p>${V.lose}</p>
      <button id="retry">다시 달리기</button>${fails >= 3 ? '<button id="skip">추격 건너뛰기</button>' : ''}`);
    card.querySelector('#retry').onclick = start;
    const skip = card.querySelector('#skip');
    if (skip) skip.onclick = leave;
  }
  function win() {
    state.run = false; sound('safe');
    show(`<h2>${V.win[0]}</h2><p>${V.win[1]}</p><button id="on">${V.win[2]}</button>`);
    card.querySelector('#on').onclick = leave;
  }
  function leave() {
    cancelAnimationFrame(frame);
    removeEventListener('keydown', key); removeEventListener('resize', size);
    root.remove();
    onWin();
  }
  const key = e => {
    const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ' ': 'jump', ArrowDown: 'duck' }[e.key];
    if (k && state?.run) { e.preventDefault(); press(k); }
  };
  addEventListener('keydown', key);
  addEventListener('resize', size);
  for (const b of root.querySelectorAll('[data-k]')) b.addEventListener('pointerdown', () => press(b.dataset.k));
  size();
  state = fresh();
  draw(performance.now());
  state.run = false;
  show(`${V.intro}<button id="go">달리기</button>`);
  card.querySelector('#go').onclick = start;
}
