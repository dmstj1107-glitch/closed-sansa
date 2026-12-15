import * as THREE from '/vendor/three.module.js';
import { texture, eerie } from './mood.js';

// 산문의 다섯 관문을 지나야 법당에 들 수 있다. 시험할 때는 /hall.html?preview
try {
  const journey = JSON.parse(localStorage.getItem('closed-sansa-v2') || '{}');
  if (journey.stage !== 5 && !location.search.includes('preview')) location.replace('/');
} catch (e) {}

const $ = id => document.getElementById(id);
const note = text => { $('note').firstElementChild.textContent = text; };

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
} catch (e) {
  note('이 브라우저에서는 3D 화면(WebGL)을 켤 수 없습니다.');
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070a);
scene.fog = new THREE.Fog(0x0b1014, 9, 36); // 먼 곳은 어둠에 잠긴다
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 200);

const air = new THREE.HemisphereLight(0x7f93b0, 0x1a100a, 0.75);
scene.add(air);
const sun = new THREE.DirectionalLight(0x6f8fc0, 0.55);
sun.position.set(6, 12, 8);
scene.add(sun);
const candle = new THREE.PointLight(0xffa860, 16, 22);
candle.position.set(0, 3.4, -9.2);
scene.add(candle);
const flames = [-3, 3].map(x => {
  const light = new THREE.PointLight(0xff8a30, 9, 12);
  light.position.set(x, 3.1, -10.9);
  scene.add(light);
  return light;
});
// 아래에서 비춘 불빛이 불상의 커다란 그림자를 뒷벽에 드리운다.
const under = new THREE.SpotLight(0xff9a48, 130, 26, 0.62, 0.6);
under.position.set(1.6, 0.6, -6.6);
under.target.position.set(0, 4.2, -13);
under.castShadow = true;
under.shadow.mapSize.set(1024, 1024);
under.shadow.bias = -0.002;
scene.add(under, under.target);

const mat = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
function skin(kind, base, rx = 1, ry = 1) {
  const map = new THREE.CanvasTexture(texture(kind, base, 512));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: 0.92 });
}
const M = {
  floor: skin('wood', '#4a3424', 5, 6), plank: mat(0x120d09), wall: skin('plaster', '#6d6654', 3, 1), red: skin('wood', '#6e2a20'), teal: skin('wood', '#24504a', 4, 1),
  gold: new THREE.MeshStandardMaterial({ color: 0xb08640, metalness: 0.65, roughness: 0.45, emissive: 0x171002 }), dark: mat(0x2a211c), cushion: mat(0x6e2f24), mine: mat(0xe8b45a, { emissive: 0x4a3208 }),
  robe: mat(0x8d8f8a), skin: mat(0xd9ac84), flame: new THREE.MeshBasicMaterial({ color: 0xffd27a }),
};
// 연화대를 두른 금빛 알: 수수께끼 중에는 은은히 빛난다.
const BEADS = 14;
M.bead = new THREE.MeshStandardMaterial({ color: 0xb08640, metalness: 0.65, roughness: 0.45, emissive: 0x171002 });
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.SphereGeometry(1, 20, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
  cone: new THREE.CylinderGeometry(0.55, 1, 1, 20),
};
function add(parent, geo, material, [sx, sy, sz], [x, y, z]) {
  const m = new THREE.Mesh(geo, material);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

/* ---------- 법당 ---------- */
// 벽은 안쪽 면만 그려서, 시점이 벽 밖으로 나가도 안이 가려지지 않는다.
function wall(w, h, x, y, z, ry, material = M.wall) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.receiveShadow = true;
  scene.add(m);
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), M.floor);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
floor.position.z = -1;
scene.add(floor);
for (let x = -11; x <= 11; x += 1.1) add(scene, G.box, M.plank, [0.04, 0.01, 28], [x, 0.005, -1]);
wall(24, 9, 0, 4.5, -15, 0);
wall(28, 9, -12, 4.5, -1, Math.PI / 2);
wall(28, 9, 12, 4.5, -1, -Math.PI / 2);
wall(24, 9, 0, 4.5, 13, Math.PI);
for (const x of [-11.4, 11.4]) for (const z of [-14.4, -8, -1, 6, 12.4]) {
  add(scene, G.cyl, M.red, [0.4, 8, 0.4], [x, 4, z]);
  add(scene, G.box, M.teal, [1.2, 0.5, 1.2], [x, 8.1, z]);
}
add(scene, G.box, M.teal, [23, 0.6, 0.6], [0, 8.4, -14.4]);
add(scene, G.box, M.red, [23, 0.3, 0.5], [0, 7.9, -14.4]);

/* 수미단과 불상 */
add(scene, G.box, M.red, [8, 1.6, 3], [0, 0.8, -12]);
add(scene, G.box, M.gold, [8.2, 0.18, 3.2], [0, 1.65, -12]);
add(scene, G.box, M.teal, [7.2, 0.7, 0.1], [0, 0.8, -10.45]);
const buddha = new THREE.Group();
buddha.position.set(0, 1.75, -12.2);
scene.add(buddha);
add(buddha, G.cyl, M.teal, [1.7, 0.35, 1.3], [0, 0.18, 0]);
for (let i = 0; i < BEADS; i++) {
  const a = (i / BEADS) * Math.PI * 2;
  add(buddha, G.ball, M.bead, [0.28, 0.2, 0.28], [Math.cos(a) * 1.6, 0.4, Math.sin(a) * 1.2]);
}
add(buddha, G.ball, M.gold, [1.45, 0.45, 1.0], [0, 0.75, 0]);      // 결가부좌
add(buddha, G.cone, M.gold, [0.85, 1.7, 0.6], [0, 1.75, 0]);       // 몸
add(buddha, G.ball, M.gold, [0.34, 0.22, 0.3], [0, 1.15, 0.8]);    // 손
add(buddha, G.ball, M.gold, [0.52, 0.62, 0.5], [0, 3.1, 0]);       // 머리
add(buddha, G.ball, M.gold, [0.22, 0.2, 0.22], [0, 3.75, 0]);      // 육계
const halo = add(buddha, G.cyl, mat(0x9a6a24, { emissive: 0x2a1a02 }), [1.5, 0.08, 1.5], [0, 3.0, -0.75]);
halo.rotation.x = Math.PI / 2;
for (const x of [-3, 3]) {
  add(scene, G.cyl, M.wall, [0.14, 0.9, 0.14], [x, 2.2, -11.3]);
  add(scene, G.ball, M.flame, [0.1, 0.2, 0.1], [x, 2.85, -11.3]);
}

for (const part of buddha.children) part.castShadow = true;

/* ---------- 산사의 밤: 연등, 창밖의 달, 낮게 깔린 안개 ---------- */
const flat = color => new THREE.MeshBasicMaterial({ color, fog: false });
const lanternColors = [flat(0xc8563c), flat(0x3f8a7c), flat(0xe8b45a)];
for (const x of [-9.8, 9.8]) for (let i = 0; i < 9; i++) {
  const z = -12 + i * 2.8;
  add(scene, G.cyl, M.dark, [0.015, 2, 0.015], [x, 7.2, z]);
  add(scene, G.ball, lanternColors[i % 3], [0.34, 0.4, 0.34], [x, 5.9, z]);
  add(scene, G.cyl, M.gold, [0.16, 0.08, 0.16], [x, 6.32, z]);
}
for (const x of [-2.9, 2.9]) { // 불단 양옆의 연등
  add(scene, G.cyl, M.dark, [0.015, 3, 0.015], [x, 6.6, -10.8]);
  add(scene, G.ball, lanternColors[x < 0 ? 0 : 1], [0.38, 0.45, 0.38], [x, 4.7, -10.8]);
  add(scene, G.cyl, M.gold, [0.18, 0.09, 0.18], [x, 5.17, -10.8]);
}
for (const x of [-7.8, 7.8]) { // 달이 비치는 둥근 창
  const frame = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), M.dark);
  const sky = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), flat(0x223246));
  frame.position.set(x, 4.6, -14.96);
  sky.position.set(x, 4.6, -14.94);
  scene.add(frame, sky);
}
const moon = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), flat(0xe9e1cd));
moon.position.set(7.4, 5, -14.92);
scene.add(moon);

const puff = document.createElement('canvas');
puff.width = puff.height = 128;
const pg = puff.getContext('2d');
const fade = pg.createRadialGradient(64, 64, 0, 64, 64, 64);
fade.addColorStop(0, 'rgba(195,206,210,.55)');
fade.addColorStop(1, 'rgba(195,206,210,0)');
pg.fillStyle = fade;
pg.fillRect(0, 0, 128, 128);
const mistMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(puff), transparent: true, opacity: 0.22, depthWrite: false });
const mists = [[-9, -9], [9, -7], [-10, 3], [10, 6], [-4, -13], [5, 11]].map(([x, z]) => {
  const s = new THREE.Sprite(mistMat);
  s.scale.set(11, 2.6, 1);
  s.position.set(x, 0.7, z);
  s.userData.x = x;
  scene.add(s);
  return s;
});
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 향 연기와 떠다니는 먼지
const smoke = Array.from({ length: 14 }, (_, i) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistMat.map, transparent: true, depthWrite: false }));
  s.userData.at = i / 14;
  scene.add(s);
  return s;
});
add(scene, G.cyl, M.dark, [0.28, 0.3, 0.28], [1.9, 1.9, -10.9]);
const dustAt = new Float32Array(900);
for (let i = 0; i < 900; i += 3) dustAt.set([(Math.random() - 0.5) * 20, Math.random() * 7, -13 + Math.random() * 22], i);
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustAt, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xd8c8a8, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
scene.add(dust);

/* ---------- 방석 100개: 불단 가까운 가운데 자리부터 채운다 ---------- */
const seats = [];
for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) seats.push(new THREE.Vector3((c - 4.5) * 1.8, 0, -6 + r * 1.7));
seats.sort((a, b) => Math.hypot(a.x, (a.z + 6) * 1.6) - Math.hypot(b.x, (b.z + 6) * 1.6));
const cushions = seats.map(p => add(scene, G.box, M.cushion, [1.3, 0.16, 1.25], [p.x, 0.09, p.z]));

/* ---------- 앉아 있는 사람 ---------- */
function label(text, mine) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 30px serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = '#14100d'; g.strokeText(text, 128, 32);
  g.fillStyle = mine ? '#ffd27a' : '#f3ecd9'; g.fillText(text, 128, 32);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set(1.5, 0.375, 1);
  return s;
}

const people = new Map(); // id -> 앉은 모습
let myId = null;

function sit(person, mine) {
  const root = new THREE.Group();
  root.position.copy(seats[person.seat]);
  const body = new THREE.Group(); // 절할 때 앞으로 숙이는 부분
  root.add(body);
  add(root, G.ball, M.robe, [0.56, 0.2, 0.42], [0, 0.33, 0]);          // 다리
  add(body, G.cone, M.robe, [0.36, 0.72, 0.28], [0, 0.72, 0.05]);      // 몸
  add(body, G.ball, M.skin, [0.23, 0.25, 0.23], [0, 1.28, 0.03]);      // 머리
  const rest = add(body, G.ball, M.skin, [0.17, 0.08, 0.12], [0, 0.55, -0.34]); // 무릎 위 손
  const palms = add(body, G.ball, M.skin, [0.07, 0.2, 0.08], [0, 0.93, -0.33]); // 합장한 손
  palms.visible = false;
  const name = label(person.name, mine);
  name.position.y = 1.85;
  root.add(name);
  scene.add(root);
  if (mine) cushions[person.seat].material = M.mine;
  people.set(person.id, { root, body, rest, palms, name, seat: person.seat, act: null, start: 0 });
}
function leave(id) {
  const p = people.get(id);
  if (!p) return;
  scene.remove(p.root);
  p.name.material.map.dispose();
  p.name.material.dispose();
  cushions[p.seat].material = M.cushion;
  people.delete(id);
}
const clearAll = () => { for (const id of [...people.keys()]) leave(id); };

const DURATION = { hapjang: 2.2, bow: 3.2 };
function perform(id, act) {
  const p = people.get(id);
  if (p) { p.act = act; p.start = performance.now(); }
}
function pose(p, now) {
  let t = p.act ? (now - p.start) / 1000 / DURATION[p.act] : 1;
  if (t >= 1) { p.act = null; t = 0; }
  // 0에서 시작해 잠시 머물렀다가 0으로 돌아온다.
  const k = p.act ? Math.min(1, Math.sin(Math.PI * t) * 1.6) : 0;
  p.palms.visible = !!p.act;
  p.rest.visible = !p.act;
  const lean = p.act === 'bow' ? k * 1.35 : p.act === 'hapjang' ? k * 0.2 : 0;
  p.body.rotation.x = -lean;
  p.body.position.set(0, 0.35 * (1 - Math.cos(lean)), -0.35 * Math.sin(lean) * 0.3);
}

/* ---------- 시점: 끌면 둘러보기, 두 손가락이면 확대·축소 ---------- */
const view = { yaw: 0, pitch: 0.62, dist: 9.5, target: new THREE.Vector3(0, 1.4, -6) };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function lookAtSeat(seat) {
  const s = seats[seat];
  view.target.set(s.x * 0.7, 1.8, s.z - 1.8);
  view.yaw = 0; view.pitch = 0.62; view.dist = 9.5;
}
function placeCamera() {
  const c = Math.cos(view.pitch) * view.dist;
  camera.position.set(
    clamp(view.target.x + Math.sin(view.yaw) * c, -11, 11),
    view.target.y + Math.sin(view.pitch) * view.dist,
    clamp(view.target.z + Math.cos(view.yaw) * c, -9.5, 12.5));
  camera.lookAt(view.target);
}
const zoom = factor => { view.dist = clamp(view.dist * factor, 3, 18); };

const canvas = $('view');
const fingers = new Map();
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const before = [...fingers.values()].map(v => ({ ...v }));
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  f.x = e.clientX; f.y = e.clientY;
  if (fingers.size === 1) {
    view.yaw -= dx * 0.006;
    view.pitch = clamp(view.pitch + dy * 0.004, 0.05, 1.25);
  } else if (fingers.size === 2) {
    const now = [...fingers.values()];
    const gap = list => Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
    if (gap(now) > 0) zoom(gap(before) / gap(now));
  }
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  canvas.addEventListener(type, e => fingers.delete(e.pointerId));
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });

/* ---------- 목탁: 소리 파일 없이 만든다 ---------- */
let ac;
function moktak() {
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  const t = ac.currentTime;
  // 속이 빈 나무: 빠르게 떨어지는 두 음
  for (const [from, to, vol, len] of [[820, 520, 0.6, 0.16], [1650, 1180, 0.22, 0.07]]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + 0.04);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + len);
  }
}

for (const b of document.querySelectorAll('button[data-act]')) b.addEventListener('click', () => {
  const act = b.dataset.act;
  if (act === 'moktak') { moktak(); note('똑.'); offer(act); tapRhythm(); return; }
  if (act === 'bow' && people.get(myId)?.act === 'bow') return; // 한 번의 절을 마친 뒤에
  perform(myId, act);
  if (socket?.readyState === 1) socket.send(JSON.stringify({ act }));
  note(act === 'bow' ? '마음을 낮추고 절합니다.' : '두 손을 모읍니다.');
  offer(act);
});

/* ---------- 서버 연결 ---------- */
let socket, max = 100, roomNo = 1, wait = 1000;
const showCount = () => { $('count').innerHTML = `제${roomNo}법당 <b>${people.size}/${max}</b>`; };
function connect() {
  socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  socket.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'welcome') {
      clearAll();
      wait = 1000;
      myId = m.me.id; max = m.max; roomNo = m.room;
      for (const p of m.people) sit(p, p.id === myId);
      $('myName').textContent = m.me.name;
      lookAtSeat(m.me.seat);
      note(`안개가 걷힙니다. ${m.me.name} 님의 방석은 금빛입니다.`);
      $('mist').classList.add('clear');
    }
    if (m.type === 'join') sit(m.person, false);
    if (m.type === 'leave') leave(m.id);
    if (m.type === 'act') perform(m.id, m.act);
    showCount();
  };
  socket.onclose = () => {
    clearAll();
    $('count').textContent = `–/${max}`;
    $('myName').textContent = '자리를 찾는 중';
    note('연결이 끊겼습니다. 다시 찾아가는 중입니다.');
    setTimeout(connect, wait);
    wait = Math.min(wait * 2, 10000);
  };
}

/* ---------- 법당의 수수께끼 (각자 따로 푼다) ---------- */
// 단계: 0 예 올리기 → 1 지나온 길 → 2 연등 → 3 목탁 장단 → 4 금빛 알 → 5 내려놓기 → 6 새벽
const HALL_KEY = 'closed-sansa-hall-v2';
const LAST = 6;
let step = 0;
try {
  const saved = localStorage.getItem(HALL_KEY);
  if (saved !== null) step = Number(saved) || 0;
  else {
    // 예전 기록(0~3)을 새 단계로 옮긴다. 예전의 3(새벽)은 새 6.
    const old = Number(localStorage.getItem('closed-sansa-hall')) || 0;
    step = old >= 3 ? LAST : old;
  }
} catch (e) {}
step = Math.min(LAST, Math.max(0, step));
const keep = () => { try { localStorage.setItem(HALL_KEY, step); } catch (e) {} };
let acts = [], path = [], glow = [], taps = [], hint = 0;

function ring(freqs, dur = 1.6) {
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  for (const hz of freqs) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + dur);
  }
}
function words(text, w, h, size, color, vertical) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.font = `bold ${size}px serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color;
  if (vertical) [...text].forEach((ch, i) => g.fillText(ch, w / 2, (i + 0.7) * size * 1.15));
  else g.fillText(text, w / 2, h / 2);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// 주련: 첫 번째 단서
const boards = [[-2.15, '모으고낮추고'], [2.15, '울려깨워라']].map(([x, text]) => {
  const board = add(scene, G.box, mat(0x1b2318), [0.66, 3.2, 0.12], [x, 3.9, -10.6]);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 2.9), new THREE.MeshBasicMaterial({ map: words(text, 96, 480, 62, '#e8b45a', true), transparent: true }));
  face.position.set(x, 3.9, -10.52);
  face.userData.board = board.userData.board = true;
  scene.add(face);
  return face;
});

// 지나온 길의 등: 두 번째 수수께끼
const memory = [['drum', '북', -2.4], ['pagoda', '탑', -1.2], ['shadow', '그림자', 0], ['pillar', '기둥', 1.2], ['sword', '검', 2.4]].map(([key, text, x]) => {
  const off = mat(0x4a4038), on = mat(0xe8b45a, { emissive: 0xa06a18 });
  const lamp = add(scene, G.ball, off, [0.4, 0.48, 0.4], [x, 1.5, -9.4]);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: words(text, 128, 64, 40, '#fff3d6'), transparent: true, depthTest: false }));
  tag.scale.set(0.95, 0.47, 1);
  tag.position.set(x, 1.5, -8.85);
  scene.add(tag);
  lamp.userData.lamp = tag.userData.lamp = key;
  return { key, lamp, tag, off, on };
});

// 벽의 연등과 같은 세 빛깔: 세 번째 수수께끼. 벽의 연등이 돌아가는 차례를 읽어야 한다.
const LANTERN = { red: 0xc8563c, teal: 0x3f8a7c, gold: 0xe8b45a };
const lanterns = [['teal', -1.5], ['gold', 0], ['red', 1.5]].map(([key, x]) => {
  const off = mat(new THREE.Color(LANTERN[key]).multiplyScalar(0.3).getHex());
  const on = mat(LANTERN[key], { emissive: new THREE.Color(LANTERN[key]).multiplyScalar(0.6).getHex() });
  const orb = add(scene, G.ball, off, [0.42, 0.5, 0.42], [x, 3.0, -9.4]);
  orb.userData.lantern = key;
  return { key, orb, off, on };
});
const LANTERN_ANSWER = ['gold', 'red', 'teal']; // 불단에서 가장 먼 등은 금빛 → 이어서 붉음, 푸름

let skies = []; // 내려놓은 마음마다 하나씩 떠오르는 연등
function apply() {
  for (const m of memory) {
    m.lamp.visible = m.tag.visible = step === 1 || step === 2;
    m.lamp.material = step >= 2 ? m.on : m.off;
  }
  for (const l of lanterns) { l.orb.visible = step === 2; l.orb.material = l.off; }
  M.bead.emissive.set(step === 4 ? 0x7a5410 : 0x171002);
  halo.material.emissive.set(step >= 2 ? 0xc88a20 : 0x2a1a02);
  if (step >= LAST) { scene.background.set(0x8a6a72); scene.fog.color.set(0xb08a80); scene.fog.far = 50; air.intensity = 2; }
}
const faceAltar = () => { view.target.set(0, 2.6, -10); view.yaw = 0; view.pitch = 0.22; view.dist = 10; };
const faceBase = () => { view.target.set(0, 2.2, -12); view.yaw = 0; view.pitch = 0.5; view.dist = 6; };

function offer(act) {
  if (step !== 0) return;
  acts = [...acts, act].slice(-5);
  if (acts.join() !== 'hapjang,bow,bow,bow,moktak') return;
  step = 1; hint = 0; keep(); apply(); faceAltar();
  ring([330, 495, 660], 2.5);
  note('불단 앞에 다섯 개의 등이 내려왔습니다.');
}

// 세 번째: 불단 위에 내려온 세 연등을 밝힌다.
function pressLantern(orb) {
  if (step !== 2) return;
  const chosen = lanterns.find(l => l.orb === orb);
  glow.push(chosen.key);
  chosen.orb.material = chosen.on;
  ring([392 + glow.length * 110]);
  if (glow.some((k, i) => k !== LANTERN_ANSWER[i])) {
    glow = []; apply(); note('바람에 연등이 흔들렸습니다. 처음부터 다시.');
  } else if (glow.length === LANTERN_ANSWER.length) {
    glow = []; step = 3; hint = 0; keep(); apply();
    ring([330, 495, 660], 3);
    note('세 등이 한꺼번에 환해지고, 어디선가 장단이 들려옵니다.');
  }
}

// 네 번째: 목탁으로 장단을 친다. 길게, 길게, 짧게, 짧게 (똑 …… 똑 …… 똑똑똑)
function tapRhythm() {
  if (step !== 3) return;
  taps = [...taps, performance.now()].slice(-5);
  if (taps.length < 5) return;
  const d = taps.slice(1).map((t, i) => (t - taps[i]) / 1000);
  if (d[0] >= 0.9 && d[0] <= 6 && d[1] >= 0.9 && d[1] <= 6 && d[2] <= 0.5 && d[3] <= 0.5) {
    taps = []; step = 4; hint = 0; keep(); apply(); faceBase();
    ring([262, 392, 523], 3);
    note('장단이 법당에 번지고, 연화대의 금빛 알이 은은히 빛납니다.');
  }
}

function close() { $('panel').hidden = true; $('panel').innerHTML = ''; }
function riddle() {
  const typed = $('num')?.value ?? '';
  const PAGES = [
    { text: '주련의 글<br>"흩어진 마음을 하나로 모으고,<br>삼세의 부처께 몸을 낮춘 뒤,<br>잠든 산은 단 한 번만 깨워라."', hints: ['삼세는 과거·현재·미래입니다. 아래 세 버튼으로 풉니다.', '버튼을 순서대로 누르세요. 절은 한 번 끝난 뒤에 다시 합니다.', '합장 1번 → 절하기 3번 → 목탁 1번'] },
    { text: '"돌아보아라. 가장 가까운 걸음부터 처음까지 등을 밝히되,<br>너를 쫓아온 것에는 불을 주지 마라."', hints: ['산문에서 지나온 관문을 거꾸로 떠올리세요. 그림자 등은 누르지 않습니다.', '석탑, 범종각, 천왕문, 일주문 순서입니다.', '탑 → 북 → 검 → 기둥 순서로 누르세요.'] },
    { text: '"법당 벽의 연등은 한 줄로 돌고 돈다.<br>불단에서 가장 먼 끝에 걸린 등의 빛이 첫째,<br>그 빛에서 이어지는 차례대로 세 등을 밝혀라."', hints: ['벽을 따라 걸린 연등을 불단에서 입구 쪽으로 훑어보세요. 같은 색이 되풀이됩니다.', '돌아가는 차례는 붉음 → 푸름 → 금빛 → 다시 붉음… 입구에 가장 가까운 등은 금빛입니다.', '금빛 → 붉음 → 푸름 순서로 누르세요.'] },
    { text: '"한 번 울리고 숨을 고르고,<br>또 한 번 울리고 숨을 고른 뒤,<br>이번엔 서둘러 세 번."', hints: ['아래 목탁 버튼으로 장단을 칩니다. 천천히 칠 곳과 빠르게 칠 곳이 있습니다.', '모두 다섯 번 칩니다. 앞의 두 번은 사이를 1초쯤 두고, 뒤의 세 번은 재빨리 이어 칩니다.', '똑 …… 똑 …… 똑똑똑'] },
    { text: '"연화대를 둘러 놓인 금빛 알을 헤아려라.<br>그 수를 적어 올려라."', hints: ['불상 아래 연화대를 빙 둘러 작은 금빛 알이 놓여 있습니다. 가까이 확대해서 세어 보세요.', '열 개는 넘고 스무 개는 안 됩니다.', '열네 개입니다.'], number: true },
  ];
  if (step === 5) return letGo();
  if (step >= LAST) return ending();
  const page = PAGES[step];
  const form = page.number ? '<form id="count"><input id="num" type="number" inputmode="numeric" min="0" max="99" autocomplete="off" aria-label="금빛 알의 수"><div><button>올리기</button></div></form>' : '';
  $('panel').innerHTML = `<p>${page.text}</p>${hint ? `<p>힌트 ${hint}/3: ${page.hints[hint - 1]}</p>` : ''}${form}<div>${hint < 3 ? '<button id="more">힌트</button>' : ''}<button id="shut">닫기</button></div>`;
  $('panel').hidden = false;
  $('shut').onclick = close;
  if ($('more')) $('more').onclick = () => { hint++; riddle(); };
  if (page.number) {
    $('num').value = typed;
    $('count').onsubmit = e => {
      e.preventDefault();
      if ($('num').value === '') return;
      const n = Number($('num').value);
      if (n !== BEADS) return note(n < BEADS ? '알이 더 많습니다. 다시 세어 보세요.' : '알이 그렇게 많지는 않습니다. 다시 세어 보세요.');
      $('num').blur();
      close();
      step = 5; hint = 0; keep(); apply(); faceAltar();
      ring([330, 495, 660, 990], 3);
      note('금빛 알이 하나둘 잦아들고, 법당이 고요해집니다.');
      setTimeout(letGo, 1500);
    };
  }
}

// 적은 글은 이 화면에만 그려지고, 저장하지도 보내지도 않는다. 몇 번이든 적을 수 있다.
let released = 0;
function floatLantern(text) {
  const lamp = new THREE.Group();
  add(lamp, G.ball, mat(0xe8b45a, { emissive: 0xb06a20 }), [0.7, 0.8, 0.7], [0, 0, 0]);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: words(text, 640, 80, 30, '#fff3d6'), transparent: true, depthTest: false }));
  tag.scale.set(3.6, 0.45, 1);
  tag.position.y = -1.1;
  lamp.add(tag);
  const n = skies.length, col = n % 3, row = Math.floor(n / 3) % 3, lap = Math.floor(n / 9);
  const x = (col - 1) * 3.8 + (Math.random() - 0.5) * 0.6;
  lamp.position.set(x, 2.2, -7.5 - lap * 0.8 - row * 0.3);
  lamp.userData = { baseX: x, top: 4.4 + row * 1.7, phase: Math.random() * 6 };
  scene.add(lamp);
  skies.push(lamp);
}
function letGo() {
  $('panel').innerHTML = `<p>마지막입니다. 오늘 내려놓고 싶은 것을 한 줄 적으세요.<br>마음이 비워질 때까지 몇 번이든 적어도 좋습니다.<br>적은 글은 저장하거나 보내지 않습니다.</p>
    <form id="release"><input id="burden" maxlength="20" autocomplete="off" aria-label="내려놓고 싶은 것">
    <p id="released" role="status">${released ? `${released}개를 띄워 보냈습니다. 더 있다면 계속 적어도 좋습니다.` : ''}</p>
    <div><button>띄워 보내기</button><button type="button" id="finish"${released ? '' : ' disabled'}>다 내려놓았습니다</button><button type="button" id="shut">닫기</button></div></form>`;
  $('panel').hidden = false;
  $('shut').onclick = () => { $('burden')?.blur(); close(); };
  $('finish').onclick = finishRelease;
  $('release').onsubmit = e => {
    e.preventDefault();
    const text = $('burden').value.trim();
    if (!text) return;
    floatLantern(text);
    released++;
    $('burden').value = '';
    $('released').textContent = `${released}개를 띄워 보냈습니다. 더 있다면 계속 적어도 좋습니다.`;
    $('finish').disabled = false;
    $('burden').focus();
    ring([262 + (released % 4) * 66, 523], 3);
    note('글자가 연등이 되어 떠오릅니다.');
  };
}
function finishRelease() {
  if (!released) return;
  $('burden')?.blur();
  close();
  step = LAST; hint = 0; keep(); apply(); faceAltar();
  ring([262, 392, 523, 784], 5);
  note('내려놓은 마음들이 새벽빛 속으로 떠오릅니다.');
  setTimeout(ending, 6000);
}
function ending() {
  const lines = [
    '새벽이 밝았습니다.',
    '밤새 닫혀 있던 것은 산사의 문이 아니었습니다.',
    '놓지 못해 꼭 쥐고 있던, 당신의 마음이었습니다.',
    '손을 펴자 그 자리로 새벽빛이 들어옵니다.',
    released ? `띄워 보낸 ${released}개의 마음은 연등이 되어 산 너머로 오릅니다.` : '내려놓은 마음은 연등이 되어 산 너머로 오릅니다.',
    '이제 산문은 언제든 열려 있습니다.<br>가벼워진 걸음으로, 천천히 내려가세요.',
  ];
  $('panel').innerHTML = `<p class="end">${lines.map((t, i) => `<span style="animation-delay:${i * 1.4}s">${t}</span>`).join('')}</p><div><button id="stayHere">법당에 머물기</button><button id="again">법당 수수께끼 다시</button></div>`;
  $('panel').hidden = false;
  $('stayHere').onclick = close;
  $('again').onclick = () => { step = 0; keep(); location.reload(); };
}

const ray = new THREE.Raycaster();
let down;
canvas.addEventListener('pointerdown', e => { down = fingers.size === 1 ? { x: e.clientX, y: e.clientY } : null; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  const targets = [...boards, ...memory.filter(m => m.lamp.visible).flatMap(m => [m.lamp, m.tag]), ...lanterns.filter(l => l.orb.visible).map(l => l.orb)];
  const found = ray.intersectObjects(targets)[0]?.object;
  if (!found) return;
  if (found.userData.board) return riddle();
  if (found.userData.lantern) return pressLantern(found);
  if (step !== 1) return;
  const chosen = memory.find(m => m.key === found.userData.lamp);
  path.push(chosen.key);
  chosen.lamp.material = chosen.on;
  ring([440 + path.length * 110]);
  if (chosen.key === 'shadow') ring([73, 77], 2);
  const answer = ['pagoda', 'drum', 'sword', 'pillar']; // 들어온 길을 거꾸로, 그림자는 빼고
  if (path.some((k, i) => k !== answer[i])) {
    path = []; apply(); note('바람에 등이 꺼졌습니다. 처음부터 다시.');
  } else if (path.length === 4) {
    step = 2; hint = 0; keep(); apply(); ring([330, 495, 660], 3);
    note('광배가 환하게 빛나고, 불단 위로 세 개의 연등이 내려옵니다.');
  }
});
$('riddleBtn').onclick = () => $('panel').hidden ? riddle() : close();
apply();

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
connect();

renderer.setAnimationLoop(() => {
  const now = performance.now();
  placeCamera();
  for (const [id, p] of people) {
    pose(p, now);
    const far = camera.position.distanceTo(p.root.position);
    p.name.visible = id === myId || (far > 6 && far < 13); // 너무 가깝거나 먼 이름은 숨긴다
  }
  const flick = calm ? 0 : Math.sin(now / 130) + Math.sin(now / 47) * 0.6 + (Math.sin(now / 1700) > 0.985 ? -5 : 0);
  candle.intensity = 16 + flick * 1.6;
  flames.forEach((f, i) => { f.intensity = 9 + flick * (i ? 1.4 : 1); });
  if (!calm) {
    for (const s of smoke) {
      const k = (s.userData.at + now / 9000) % 1;
      s.position.set(1.9 + Math.sin(k * 9 + now / 2000) * 0.35 * k, 2.1 + k * 3.6, -10.9);
      s.scale.set(0.15 + k * 1.1, 0.3 + k * 0.9, 1);
      s.material.opacity = 0.35 * (1 - k);
    }
    dust.rotation.y = Math.sin(now / 20000) * 0.12;
    dust.position.y = Math.sin(now / 6000) * 0.25;
  }
  if (!calm) for (const m of mists) m.position.x = m.userData.x + Math.sin(now / 9000 + m.userData.x) * 2.2;
  for (const s of skies) {
    const u = s.userData;
    if (s.position.y < u.top) s.position.y += 0.012;
    s.position.x = u.baseX + Math.sin(now / 900 + u.phase) * 0.3;
  }
  renderer.render(scene, camera);
});

/* ---------- 배경 소리: 처음 화면을 누를 때 시작한다 ---------- */
addEventListener('pointerdown', () => {
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  // 산문에서 소리를 껐다면 여기서도 배경 소리를 내지 않는다.
  let quiet = false;
  try { quiet = JSON.parse(localStorage.getItem('closed-sansa-v2') || '{}').sound === false; } catch (e) {}
  if (!quiet) eerie(ac, ac.destination);
}, { once: true });
