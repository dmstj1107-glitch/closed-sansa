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
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  add(buddha, G.ball, M.gold, [0.28, 0.2, 0.28], [Math.cos(a) * 1.6, 0.4, Math.sin(a) * 1.2]);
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

M.kidRobe = mat(0xd9a441, { emissive: 0x5a3a08 });
M.kidGlow = new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
G.ring = new THREE.TorusGeometry(1, 0.06, 8, 28);
function makeFigure(kid) {
  const figure = new THREE.Group();
  figure.scale.setScalar(kid ? 0.82 : 1);
  const body = new THREE.Group(); // 절할 때 앞으로 숙이는 부분
  figure.add(body);
  const robe = kid ? M.kidRobe : M.robe, r = kid ? 0.29 : 0.23;
  add(figure, G.ball, robe, [0.56, 0.2, 0.42], [0, 0.33, 0]);           // 다리
  add(body, G.cone, robe, [0.36, 0.72, 0.28], [0, 0.72, 0.05]);         // 몸
  add(body, G.ball, M.skin, [r, r * 1.08, r], [0, kid ? 1.32 : 1.28, 0.03]); // 머리
  if (kid) {
    add(body, G.ball, M.kidRobe, [0.1, 0.1, 0.1], [-0.22, 1.62, 0.03]); // 쌍상투
    add(body, G.ball, M.kidRobe, [0.1, 0.1, 0.1], [0.22, 1.62, 0.03]);
    add(body, G.ring, M.kidGlow, [0.3, 0.3, 0.3], [0, 1.78, 0.03]).rotation.x = Math.PI / 2; // 머리 위 빛
    add(body, G.box, M.red, [0.62, 0.07, 0.4], [0, 0.55, 0.05]);        // 붉은 띠
  }
  const rest = add(body, G.ball, M.skin, [0.17, 0.08, 0.12], [0, 0.55, -0.34]); // 무릎 위 손
  const palms = add(body, G.ball, M.skin, [0.07, 0.2, 0.08], [0, 0.93, -0.33]); // 합장한 손
  palms.visible = false;
  return { figure, body, rest, palms };
}
function sit(person, mine) {
  const root = new THREE.Group();
  root.position.copy(seats[person.seat]);
  const { figure, body, rest, palms } = makeFigure(person.skin === 'dongja');
  root.add(figure);
  const name = label(person.name, mine);
  name.position.y = 1.85;
  root.add(name);
  scene.add(root);
  if (mine) cushions[person.seat].material = M.mine;
  people.set(person.id, { root, body, rest, palms, name, seat: person.seat, act: null, start: 0, info: person, mine });
}
function setSkin(id, skin) {
  const p = people.get(id);
  if (!p || p.info.skin === skin) return;
  const info = { ...p.info, skin };
  leave(id);
  sit(info, p.mine);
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
  if (act === 'moktak') { moktak(); note('똑.'); offer(act); return; }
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
      $('skinBtn').hidden = !skinSave.unlocked;
      if (skinSave.unlocked && skinSave.skin === 'dongja') { setSkin(myId, 'dongja'); socket.send(JSON.stringify({ skin: 'dongja' })); }
      $('myName').textContent = m.me.name;
      lookAtSeat(m.me.seat);
      note(`안개가 걷힙니다. ${m.me.name} 님의 방석은 금빛입니다.`);
      $('mist').classList.add('clear');
    }
    if (m.type === 'join') sit(m.person, false);
    if (m.type === 'leave') leave(m.id);
    if (m.type === 'act') perform(m.id, m.act);
    if (m.type === 'skin') setSkin(m.id, m.skin);
    if (m.type === 'lantern') {
      const p = people.get(m.id);
      if (p) floatLantern(String(m.text || '').slice(0, 20), { x: p.root.position.x, z: p.root.position.z, name: `${p.info.name} 님` });
    }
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
const HALL_KEY = 'closed-sansa-hall';
let step = 0; // 0 예 올리기, 1 지나온 길, 2 목탁 박자, 3 경전함 숫자, 4 내려놓기, 5 새벽
try { step = Number(localStorage.getItem(HALL_KEY)) || 0; } catch (e) {}
// 시험용: /hall.html?preview&step=5 처럼 열면 그 단계부터 볼 수 있다 (5=새벽, 6=동자)
if (location.search.includes('preview')) { const q = new URLSearchParams(location.search).get('step'); if (q !== null) step = Math.max(0, Math.min(6, Number(q) || 0)); }
const keep = () => { try { localStorage.setItem(HALL_KEY, step); } catch (e) {} };
let acts = [], path = [], hint = 0, burden = '', eggGuess = 0;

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

// 3단계: 경전함
const chest = new THREE.Group();
add(chest, G.box, M.red, [1.4, 0.7, 0.9], [0, 0.35, 0]);
add(chest, G.box, M.gold, [1.46, 0.08, 0.96], [0, 0.74, 0]);
add(chest, G.box, M.gold, [0.18, 0.22, 0.05], [0, 0.45, 0.47]);
chest.position.set(0, 0, -8.1);
const chestTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: words('경전함', 128, 64, 40, '#fff3d6'), transparent: true, depthTest: false }));
chestTag.scale.set(0.95, 0.47, 1);
chestTag.position.set(0, 1.35, -8.1);
chest.children[0].userData.chest = chestTag.userData.chest = true;
chest.visible = chestTag.visible = false;
scene.add(chest, chestTag);

/* ---------- 새벽 뒤의 비밀: 황금 알, 다시 열리는 법당 문, 동자 ---------- */
const SKIN_KEY = 'closed-sansa-skin';
let skinSave = { unlocked: false, skin: 'base' };
try { Object.assign(skinSave, JSON.parse(localStorage.getItem(SKIN_KEY) || '{}')); } catch (e) {}
const keepSkin = () => { try { localStorage.setItem(SKIN_KEY, JSON.stringify(skinSave)); } catch (e) {} };

const GOLD_EGGS = 7;
const EGG_SPOTS = [ // x, y, z, 황금이면 1
  [-3.4, 2.0, -11.2, 1], [3.5, 2.0, -12.3, 1], [0, 3.1, -11.35, 1],
  [-10.6, 0.22, -13.8, 1], [10.6, 0.22, -6, 1], [-10.5, 0.22, 2.5, 1], [7.2, 0.22, 8.45, 1],
  [-1.9, 2.0, -10.8, 0], [-5.4, 0.22, -5.15, 0],
];
const eggMat = {
  1: new THREE.MeshStandardMaterial({ color: 0xe8b45a, emissive: 0xb07a18, emissiveIntensity: 1.2, metalness: 0.5, roughness: 0.3 }),
  0: new THREE.MeshStandardMaterial({ color: 0xc9d3d6, emissive: 0x4a5a5e, emissiveIntensity: 1, metalness: 0.5, roughness: 0.3 }),
};
const eggs = new THREE.Group();
const eggList = EGG_SPOTS.map(([x, y, z, gold]) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  add(g, G.ball, eggMat[gold], [0.21, 0.29, 0.21], [0, 0, 0]);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistMat.map, color: gold ? 0xffc860 : 0xbfd0d8, transparent: true, opacity: gold ? 0.75 : 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(1.3, 1.3, 1);
  g.add(glow);
  eggs.add(g);
  return { g, gold, home: new THREE.Vector3(x, y, z) };
});
eggs.visible = false;
scene.add(eggs);

// 뒷벽의 법당 문
const doorGroup = new THREE.Group();
doorGroup.position.set(0, 0, 12.88);
const leaves = [-1, 1].map(side => add(doorGroup, G.box, M.red, [1.2, 4.4, 0.14], [side * 0.62, 2.2, 0]));
add(doorGroup, G.box, M.teal, [3.0, 0.3, 0.3], [0, 4.55, 0]);
for (const x of [-1.45, 1.45]) add(doorGroup, G.box, M.teal, [0.25, 4.5, 0.3], [x, 2.25, 0]);
const dawnMap = (() => {
  const c = document.createElement('canvas'); c.width = 8; c.height = 128;
  const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 128);
  f.addColorStop(0, '#fff3d0'); f.addColorStop(0.55, '#ffd890'); f.addColorStop(1, '#f2a85a');
  g.fillStyle = f; g.fillRect(0, 0, 8, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 4.4), new THREE.MeshBasicMaterial({ map: dawnMap, fog: false }));
doorGlow.position.set(0, 2.2, 0.07);
doorGlow.rotation.y = Math.PI;
doorGroup.add(doorGlow);
scene.add(doorGroup);
const doorLight = new THREE.PointLight(0xffe2a0, 0, 26);
doorLight.position.set(0, 2.2, 11);
scene.add(doorLight);
let doorP = 0;
function setDoor(p) {
  doorP = p;
  leaves.forEach((leaf, i) => { leaf.position.x = (i ? 1 : -1) * (0.62 + 1.15 * p); });
  doorGlow.visible = p > 0;
  doorLight.intensity = 40 * p;
}
setDoor(0);

// 문으로 걸어오는 동자
const kid = new THREE.Group();
{ const f = makeFigure(true); kid.add(f.figure); add(kid, G.cyl, M.gold, [0.6, 0.08, 0.6], [0, 0.08, 0]); f.figure.position.y = 0.12; }
const kidLight = new THREE.PointLight(0xffd890, 12, 8);
kidLight.position.set(0, 1.4, 0.4);
kid.add(kidLight);
kid.visible = false;
scene.add(kid);

const hatchLight = new THREE.PointLight(0xffe0a0, 0, 30);
hatchLight.position.set(0, 3, -9);
scene.add(hatchLight);
const nest = new THREE.Vector3(0, 2.3, -10.9);
let flight = null, hatchAt = 0, opening = null, kidStart = 0, loopLast = 0;
const faceDoor = () => { view.target.set(0, 2.2, 13); view.yaw = Math.PI; view.pitch = 0.18; view.dist = 11; };

function offerEggs(n) {
  if (flight || opening) return;
  if (n !== GOLD_EGGS) {
    ring([110], 0.8);
    note(n < GOLD_EGGS ? '불단의 빛이 흔들립니다. 아직 더 있는 듯합니다.' : '없는 알까지 올리려 하자 불단의 빛이 꺼집니다.');
    return;
  }
  close();
  step = 6; keep();
  skinSave.unlocked = true; keepSkin();
  flight = { t0: performance.now() };
  faceAltar();
  ring([262, 392, 523], 3);
  note('황금 알들이 불단으로 날아오릅니다.');
}
function hatch(now) {
  hatchAt = now;
  eggs.visible = false;
  ring([523, 784, 1046], 4);
  note('알들이 하나로 모여 금빛으로 갈라집니다.');
  setTimeout(() => {
    faceDoor();
    opening = { t0: performance.now() };
    ring([98, 147, 196], 3.5);
    note('닫혀 있던 법당 문이 천천히 열립니다.');
  }, 1800);
}
function greetKid() {
  $('panel').innerHTML = '<p>문틈의 빛 속에서 작은 동자가 둥실 떠 걸어옵니다.<br>황금 알이 갈라진 자리에서 태어난 아이입니다.</p><p>"오래 기다렸어요. 이제 저도 곁에 앉을게요."</p><div><button id="join">동자의 모습으로 앉기</button><button id="shut">나중에</button></div>';
  $('panel').hidden = false;
  $('shut').onclick = () => { close(); kid.visible = false; $('skinBtn').hidden = false; };
  $('join').onclick = () => {
    close(); kid.visible = false;
    $('skinBtn').hidden = false;
    toggleSkin('dongja');
    const mine = people.get(myId);
    if (mine) lookAtSeat(mine.seat);
  };
}
function toggleSkin(to) {
  skinSave.skin = to ?? (skinSave.skin === 'dongja' ? 'base' : 'dongja');
  keepSkin();
  setSkin(myId, skinSave.skin);
  if (socket?.readyState === 1) socket.send(JSON.stringify({ skin: skinSave.skin }));
  note(skinSave.skin === 'dongja' ? '황금빛 동자의 모습으로 앉았습니다.' : '원래 모습으로 앉았습니다.');
}
$('skinBtn').onclick = () => toggleSkin();
$('lanternBtn').onclick = () => letGo(false);

function tickBonus(now) {
  if (eggs.visible) eggList.forEach((e, i) => e.g.children[1].scale.setScalar(1.3 + Math.sin(now / 420 + i) * 0.16));
  if (flight) {
    const k = Math.min(1, (now - flight.t0) / 2600), e = k * k * (3 - 2 * k);
    for (const egg of eggList) if (egg.gold) {
      egg.g.position.lerpVectors(egg.home, nest, e);
      egg.g.position.y += Math.sin(Math.PI * e) * 1.4;
      egg.g.scale.setScalar(1 - 0.5 * e);
    }
    if (k >= 1) { flight = null; hatch(now); }
  }
  if (hatchAt) {
    const k = (now - hatchAt) / 2400;
    hatchLight.intensity = k < 1 ? 180 * Math.pow(1 - k, 1.5) : 0;
    if (k >= 1) hatchAt = 0;
  }
  if (opening) {
    const k = Math.min(1, (now - opening.t0) / 3000);
    setDoor(k * k * (3 - 2 * k));
    if (k >= 1) { opening = null; kid.visible = true; kidStart = now; }
  }
  if (kidStart) {
    const k = Math.min(1, (now - kidStart) / 5000);
    kid.position.set(Math.sin(k * 3) * 0.25, 0.55 + Math.abs(Math.sin(now / 260)) * 0.06, 12.2 - 4.5 * k);
    if (k >= 1) { kidStart = 0; greetKid(); }
  }
}

function apply() {
  for (const m of memory) {
    m.lamp.visible = m.tag.visible = step >= 1 && step <= 3;
    m.lamp.material = step >= 2 && m.key !== 'shadow' ? m.on : m.off;
  }
  chest.visible = chestTag.visible = step === 3;
  eggs.visible = step === 5;
  $('lanternBtn').hidden = step < 5;
  if (!flight && !opening && !kidStart) setDoor(step >= 6 ? 1 : 0);
  halo.material.emissive.set(step >= 2 ? 0xc88a20 : 0x2a1a02);
  if (step >= 5) { scene.background.set(0x8a6a72); scene.fog.color.set(0xb08a80); scene.fog.far = 50; air.intensity = 2; }
}
const faceAltar = () => { view.target.set(0, 2.6, -10); view.yaw = 0; view.pitch = 0.22; view.dist = 10; };

function offer(act) {
  if (step === 2 && act === 'moktak') return beat();
  if (step !== 0) return;
  acts = [...acts, act].slice(-5);
  if (acts.join() !== 'hapjang,bow,bow,bow,moktak') return;
  step = 1; hint = 0; keep(); apply(); faceAltar();
  ring([330, 495, 660], 2.5);
  note('불단 앞에 다섯 개의 등이 내려왔습니다.');
}

// 2단계: 스님의 목탁 박자 (가깝게 두 번, 그 두 배만큼 쉬고 한 번)
let taps = [];
function playBeat() { moktak(); setTimeout(moktak, 450); setTimeout(moktak, 1350); note('스님의 박자를 들어 보세요.'); }
function beat() {
  const now = performance.now();
  if (taps.length && now - taps[taps.length - 1] > 2600) taps = [];
  taps.push(now);
  if (taps.length < 3) return;
  const a = taps[1] - taps[0], b = taps[2] - taps[1];
  taps = [];
  if (a > 250 && a < 800 && b > a * 1.6 && b < a * 2.7) {
    step = 3; hint = 0; keep(); apply(); ring([330, 495, 660], 3);
    note('불단 앞에서 경전함이 나직이 울립니다.');
    setTimeout(riddle, 1500);
  } else note('박자가 어긋났습니다. 다시 들어 보세요.');
}

function close() { $('panel').hidden = true; $('panel').innerHTML = ''; }
function riddle() {
  const PAGES = [
    { text: '주련의 글<br>"흩어진 마음을 하나로 모으고,<br>삼세의 부처께 몸을 낮춘 뒤,<br>잠든 산은 단 한 번만 깨워라."', hints: ['삼세는 과거·현재·미래입니다. 아래 세 버튼으로 풉니다.', '버튼을 순서대로 누르세요. 절은 한 번 끝난 뒤에 다시 합니다.', '합장 1번 → 절하기 3번 → 목탁 1번'] },
    { text: '"돌아보아라. 가장 가까운 걸음부터 처음까지 등을 밝히되,<br>너를 쫓아온 것에는 불을 주지 마라."', hints: ['산문에서 지나온 관문을 거꾸로 떠올리세요. 그림자 등은 누르지 않습니다.', '석탑, 범종각, 천왕문, 일주문 순서입니다.', '탑 → 북 → 검 → 기둥 순서로 누르세요.'] },
    { text: '목탁에 새겨진 글<br>"가깝게 두 번, 그 사이의 두 배만큼 쉬고 한 번.<br>들은 대로 쳐 보아라."', hints: ['먼저 박자를 들어 보세요. 아래 목탁 버튼으로 칩니다.', '똑 똑 … (그 두 배만큼 쉬고) … 똑. 천천히 세 번.', '첫 두 번은 반 초 간격, 마지막은 한 박 더 쉬고 칩니다.'],
      extra: '<div><button id="listen">박자 들어보기</button></div>', bind() { $('listen').onclick = playBeat; } },
    { text: '경전함의 자물쇠 글<br>"산문에서 종을 모두 몇 번 울렸는가,<br>탑을 모두 몇 바퀴 돌았는가,<br>천왕은 몇 분이셨는가.<br>그 수를 이어 적어라."', hints: ['걸어온 길에서 한 일들을 세어 보세요.', '종은 1+2+3+4번, 탑은 시계 방향과 반대 방향을 모두 돌았습니다.', '10 · 4 · 4. 정답은 1044입니다.'],
      extra: '<form id="codeForm"><input id="code" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="숫자"><div><button>열어 보기</button></div></form>',
      bind() {
        $('codeForm').onsubmit = e => {
          e.preventDefault();
          if ($('code').value.replace(/\D/g, '') === '1044') {
            close(); step = 4; hint = 0; keep(); apply(); ring([330, 495, 660, 990], 3);
            note('자물쇠가 풀리고 빈 두루마리 한 장이 나옵니다.');
            setTimeout(() => letGo(true), 1800);
          } else { ring([110], 0.7); note('자물쇠가 꿈쩍도 하지 않습니다.'); }
        };
      } },
    null, // 4단계(내려놓기)는 쪽지 없이 letGo()가 맡는다
    { text: '새벽빛이 스며들자 법당 곳곳에 금빛이 어른거립니다.<br>"황금빛 알은 모두 몇 개인가.<br>은빛은 세지 말고, 센 만큼만 불단에 올려라."',
      hints: ['불단 주변만이 아니라 기둥 아래와 구석 바닥도 살펴보세요. 은빛 알은 세지 않습니다.', '화면을 돌려 보세요. 불단 위에 둘, 불상의 손 위에 하나, 나머지는 바닥 구석에 있습니다.', '황금빛 알은 일곱 개입니다.'],
      extra: '<form id="eggForm"><div class="stepper"><button type="button" id="dec">−</button><output id="eggN">0</output><button type="button" id="inc">+</button></div><div><button>불단에 올리기</button><button type="button" id="replay">엔딩 다시 보기</button></div></form>',
      bind() {
        const out = $('eggN'); out.textContent = eggGuess;
        $('inc').onclick = () => { eggGuess = Math.min(12, eggGuess + 1); out.textContent = eggGuess; };
        $('dec').onclick = () => { eggGuess = Math.max(0, eggGuess - 1); out.textContent = eggGuess; };
        $('eggForm').onsubmit = e => { e.preventDefault(); offerEggs(eggGuess); };
        $('replay').onclick = ending;
      } },
    { text: '법당 문이 다시 열려 있습니다.<br>황금 알에서 태어난 동자가 곁에 앉을 수 있습니다.', hints: [],
      extra: '<div><button type="button" id="swap">모습 바꾸기</button><button type="button" id="replay">엔딩 다시 보기</button></div>',
      bind() { $('swap').onclick = () => { close(); toggleSkin(); }; $('replay').onclick = ending; } },
  ];
  const page = PAGES[step];
  if (!page) return step === 4 ? letGo(true) : ending();
  $('panel').innerHTML = `<p>${page.text}</p>${page.extra || ''}${hint ? `<p>힌트 ${hint}/3: ${page.hints[hint - 1]}</p>` : ''}<div>${page.hints.length && hint < 3 ? '<button id="more">힌트</button>' : ''}<button id="shut">닫기</button></div>`;
  $('panel').hidden = false;
  $('shut').onclick = close;
  if ($('more')) $('more').onclick = () => { hint++; riddle(); };
  page.bind?.();
}
// 적은 글은 이 화면에만 그려지고, 저장하지도 보내지도 않는다.
// 적은 글은 이 화면에만 그려지고, 저장하지도 보내지도 않는다. 연등은 몇 번이든 날릴 수 있다.
const skies = [];
function floatLantern(text, other) { // other: 다른 사람의 연등(그 사람의 자리와 이름)
  const lamp = new THREE.Group();
  add(lamp, G.ball, mat(other ? 0xf0c878 : 0xe8b45a, { emissive: 0xb06a20 }), other ? [0.45, 0.52, 0.45] : [0.7, 0.8, 0.7], [0, 0, 0]);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: words(text, 640, 80, 30, '#fff3d6'), transparent: true, depthTest: false }));
  tag.scale.set(other ? 4.2 : 4.8, other ? 0.52 : 0.6, 1);
  tag.position.y = other ? -0.95 : -1.2;
  if (other) { // 누구의 연등인지 이름을 아래에 작게 적는다
    const who = new THREE.Sprite(new THREE.SpriteMaterial({ map: words(other.name, 640, 80, 22, '#cdbf9c'), transparent: true, depthTest: false }));
    who.scale.set(3.2, 0.4, 1);
    who.position.y = -1.5;
    lamp.add(who);
  }
  lamp.add(tag);
  if (other) lamp.position.set(other.x, 1.7, other.z); else lamp.position.set((Math.random() - 0.5) * 5, 2.2, -7.5 - Math.random() * 3);
  lamp.userData.sway = Math.random() * 6;
  scene.add(lamp);
  skies.push(lamp);
  if (skies.length > 60) { const old = skies.shift(); scene.remove(old); }
}
function letGo(first = true) {
  $('panel').innerHTML = `<p>${first ? '마지막입니다. ' : ''}오늘 내려놓고 싶은 것을 한 줄 적으세요.<br>적은 글은 저장되지 않지만, 지금 이 법당에 있는 모든 사람의 화면에 연등으로 떠오릅니다.</p><form id="release"><input id="burden" maxlength="20" autocomplete="off" aria-label="내려놓고 싶은 것"><div><button>띄워 보내기</button><button type="button" id="shut">닫기</button></div></form>`;
  $('panel').hidden = false;
  $('shut').onclick = close;
  $('burden').focus();
  $('release').onsubmit = e => {
    e.preventDefault();
    const text = $('burden').value.trim();
    if (!text) return;
    burden = text;
    close();
    floatLantern(text);
    if (socket?.readyState === 1) socket.send(JSON.stringify({ lantern: text })); // 같은 법당 사람에게 글을 전한다
    ring([262, 392, 523, 784], first ? 5 : 3);
    if (first) {
      step = 5; keep(); apply(); faceAltar();
      note('글자가 연등이 되어 떠오릅니다.');
      setTimeout(ending, 6000);
    } else note('또 하나의 마음이 연등이 되어 떠오릅니다.');
  };
}
function ending() {
  close();
  const box = $('epilogue');
  box.className = '';
  box.innerHTML = '';
  const lines = [
    '새벽이 밝았습니다.',
    '밤새 당신을 가둔 것은 산문도, 법당의 문도 아니었습니다.',
    '쥐고 있던 것을 하나씩 내려놓을 때마다 문은 조금씩 열렸고,',
    '마지막에는 문보다 먼저 숨이 열렸습니다.',
    burden ? `'${burden}' 은 이제 작은 등이 되어 천천히 멀어집니다.` : '내려놓은 마음은 작은 등이 되어 천천히 멀어집니다.',
    '쫓아오던 그림자는 오래 외면해 온 당신의 마음이었는지도 모릅니다. 이제 그것도 곁에 나란히 앉아 있습니다.',
    '닫혀 있던 것은 산사가 아니라 마음이었고,',
    '마음에도 새벽은 옵니다.',
  ];
  lines.forEach((text, i) => {
    const p = document.createElement('p');
    p.textContent = text;
    if (i >= lines.length - 2) p.className = 'end';
    p.style.animationDelay = `${0.6 + i * 2.8}s`;
    box.appendChild(p);
  });
  const row = document.createElement('div');
  row.innerHTML = '<button id="stayHere">법당에 머물기</button><button id="moreLantern">연등 하나 더</button><button id="again">법당 수수께끼 다시</button>';
  row.style.animationDelay = `${0.6 + lines.length * 2.8}s`;
  box.appendChild(row);
  box.hidden = false;
  box.onclick = () => box.classList.add('all'); // 화면을 누르면 한 번에 보인다
  $('moreLantern').onclick = () => { box.hidden = true; letGo(false); };
  $('stayHere').onclick = () => { box.hidden = true; if (step === 5) note('새벽빛 속에서 법당 구석구석에 금빛이 어른거립니다.'); };
  $('again').onclick = () => { step = 0; keep(); location.reload(); };
}

const ray = new THREE.Raycaster();
let down;
canvas.addEventListener('pointerdown', e => { down = fingers.size === 1 ? { x: e.clientX, y: e.clientY } : null; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  const targets = [...boards, ...(chest.visible ? [chest.children[0], chestTag] : []), ...memory.filter(m => m.lamp.visible).flatMap(m => [m.lamp, m.tag])];
  const found = ray.intersectObjects(targets)[0]?.object;
  if (!found) return;
  if (found.userData.board || found.userData.chest) return riddle();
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
    note('광배가 환하게 빛납니다.');
    setTimeout(riddle, 1500);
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
  const dtS = Math.min(0.05, (now - (loopLast || now)) / 1000); loopLast = now;
  for (let k = skies.length - 1; k >= 0; k--) { // 연등은 하늘 끝으로 올라가 사라진다
    const lamp = skies[k];
    lamp.position.y += 0.9 * dtS;
    lamp.position.x += Math.sin(now / 900 + lamp.userData.sway) * 0.3 * dtS;
    if (lamp.position.y > 11) { scene.remove(lamp); skies.splice(k, 1); }
  }
  tickBonus(now);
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
