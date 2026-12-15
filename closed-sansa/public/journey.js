// 산문 밖에서 법당 문 앞까지: 다섯 관문
import { texture, eerie } from './mood.js';
import { chase } from './chase.js';

(() => {
const KEY = 'closed-sansa-v2';
const HALL_KEY = 'closed-sansa-hall';
const fresh = () => ({ entered:false, stage:0, solved:false, lit:false, read:false, chased:false, chasedBamboo:false, chasedStairs:false, placed:[], hint:0, sound:true });
let S = fresh();
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const $ = id => document.getElementById(id);
const DONE = 5;
let selected = null;   // 손에 든 소지품
let seq = [];          // 누른 순서

/* ---------- 소리 (Web Audio) ---------- */
let ac, master;
function audio() {
  if (!S.sound) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.connect(ac.destination);
      const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = n.getChannelData(0);
      let v = 0; for (let i = 0; i < d.length; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v; }
      const src = ac.createBufferSource(); src.buffer = n; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      const g = ac.createGain(); g.gain.value = .35;
      src.connect(f).connect(g).connect(master); src.start();
      eerie(ac, master, () => S.sound);
    }
    ac.resume(); return ac;
  } catch (e) { return null; }
}
function tone(freqs, dur, vol, type = 'sine') {
  const a = audio(); if (!a) return;
  freqs.forEach((hz, i) => {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(vol / (i + 1), t);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  });
}
const tap = () => tone([320, 610], .15, .12);
const chime = () => tone([220, 441, 663, 1102], 3, .25);

/* ---------- 소지품 ---------- */
const icon = body => `<svg viewBox="0 0 44 44" aria-hidden="true">${body}</svg>`;
const ITEMS = {
  lamp: { name: () => S.lit ? '켜진 등불' : '꺼진 등불', icon: () => icon(`<rect x="12" y="8" width="20" height="4" fill="#8a3929"/><path d="M13 12h18l3 12-3 12H13l-3-12Z" fill="${S.lit ? '#e8b45a' : '#cfc6b0'}"/><path d="M22 12v24M16 12l-2 12 2 12M28 12l2 12-2 12" stroke="#8a3929" fill="none"/><rect x="14" y="36" width="16" height="4" fill="#8a3929"/>`) },
  mallet: { name: () => '나무 북채', icon: () => icon('<path d="M8 38 30 14" stroke="#b98a55" stroke-width="5" stroke-linecap="round"/><ellipse cx="32" cy="12" rx="8" ry="6" fill="#8a3929" transform="rotate(-45 32 12)"/>') },
  beads: { name: () => '염주', icon: () => icon(Array.from({ length: 14 }, (_, i) => `<circle cx="${22 + 13 * Math.cos(i / 14 * 6.283)}" cy="${19 + 13 * Math.sin(i / 14 * 6.283)}" r="3.4" fill="#b98a55"/>`).join('') + '<path d="M22 32v8" stroke="#a8432f" stroke-width="3"/>') },
};
const owned = () => {
  const list = [];
  if (S.stage > 0 || S.solved) list.push('lamp');
  if (S.stage > 1) list.push('mallet');
  if (S.stage > 2) list.push('beads');
  return list.filter(k => !S.placed.includes(k));
};

/* ---------- 말과 창 ---------- */
const say = t => { $('msg').textContent = t; };
const miss = () => { say('바람만 스쳐 갑니다.'); tap(); };
function closeSheet() { $('sheet').hidden = true; $('sheet').innerHTML = ''; }
function sheet(html) { const el = $('sheet'); el.innerHTML = html; el.hidden = false; }
function pulse(id) { const el = $(id); el.classList.remove('pulse'); el.getBoundingClientRect(); el.classList.add('pulse'); }

/* ---------- 장면 그림 ---------- */
const hot = (id, label, body, [x, y, w, h]) =>
  `<g class="hot" id="${id}" role="button" tabindex="0" aria-label="${label}">${body}<rect class="ring" x="${x}" y="${y}" width="${w}" height="${h}"/></g>`;
const text = (x, y, t, size = 13, color = '#e9e1cd') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}" font-family="'Noto Serif KR',serif">${t}</text>`;
const roof = (y, half = 158) =>
  `<path d="M${180 - half} ${y + 46}Q${230 - half} ${y + 42} ${255 - half} ${y}H${105 + half}Q${130 + half} ${y + 42} ${180 + half} ${y + 46}Q${162 + half} ${y + 56} ${142 + half} ${y + 50}H${218 - half}Q${198 - half} ${y + 56} ${180 - half} ${y + 46}Z" fill="#0c1014" stroke="#465560"/><path d="M${255 - half} ${y}H${105 + half}" stroke="#8fa0a8" stroke-width="6" stroke-linecap="round"/>`;

const GUARDS = {
  sword: ['검', '#6e2f24', '<path d="M-2-24h5v38h-5Z" fill="#cfd8dc"/><path d="M-10 14h21v5h-21Z" fill="#c99a4b"/>'],
  pagoda: ['탑', '#2f685e', '<path d="M-12 14h24v5h-24ZM-7 2h14v12h-14ZM-11-1h22l-5-7H-6ZM-4-15h8v7h-8ZM-7-15h14l-7-8Z" fill="#c99a4b"/>'],
  lute: ['비파', '#34506b', '<ellipse cx="-2" cy="8" rx="11" ry="14" fill="#b98a55" transform="rotate(35)"/><path d="M2 0 16-20" stroke="#b98a55" stroke-width="5"/>'],
  dragon: ['용', '#5a4668', '<path d="M-14 14C10 18 14 2-2 0S-10-18 10-18" fill="none" stroke="#3f8a7c" stroke-width="6" stroke-linecap="round"/><circle cx="12" cy="-18" r="5" fill="#3f8a7c"/><circle cx="13" cy="-19" r="1.5" fill="#e8b45a"/>'],
};
const guard = (key, x, y) => {
  const [name, color, item] = GUARDS[key];
  return hot('g-' + key, name + '을 든 천왕', `<g transform="translate(${x} ${y})">
    <rect x="-36" y="-62" width="72" height="128" fill="#171d22" stroke="#3a4956"/>
    <circle cy="-34" r="17" fill="none" stroke="#c99a4b" opacity=".6"/>
    <path d="M-28 42Q-26-14 0-18Q26-14 28 42Z" fill="${color}"/>
    <circle cy="-30" r="11" fill="#d9ac84"/><path d="M-12-38 0-52 12-38Z" fill="#c99a4b"/>
    <path d="M-5-30h3M3-30h3M-3-24h6" stroke="#3a241a" stroke-width="1.5"/>
    <g transform="translate(0 14)">${item}</g></g>`, [x - 40, y - 66, 80, 136]);
};

let seats = ['sword', 'pagoda', 'lute', 'dragon']; // 천왕이 선 자리
const SCENES = [
  { name: '일주문', enter: '일주문 앞입니다. 뒤에서 낙엽 밟는 소리가 들린 것 같습니다.', draw: () => $('t-ilju').innerHTML },
  { name: '천왕문', enter: '천왕문 안은 캄캄합니다. 네 쌍의 눈이 내려다봅니다.', draw: () => `
    <rect x="14" y="70" width="332" height="300" fill="#241a18"/>${roof(34, 176)}
    <rect x="14" y="88" width="332" height="12" fill="#2f685e"/>
    ${hot('wall', '벽', `<rect x="40" y="108" width="280" height="86" fill="#0d1114" stroke="#5a4230" stroke-width="3"/>
      <g visibility="${S.read ? 'visible' : 'hidden'}">${text(180, 128, '아침의 이는 줄을 고르고, 한낮의 이는 날을 세우며,', 12, '#e8b45a')}${text(180, 147, '저녁의 이는 비늘을 쥐고,', 12, '#e8b45a')}${text(180, 166, '해가 닿지 않는 곳의 이는 층을 받든다.', 12, '#e8b45a')}${text(180, 186, '해를 거슬러 걸어라.', 14, '#d4553a')}</g>`, [36, 104, 288, 94])}
    ${seats.map((k, i) => guard(k, 60 + i * 80, 272)).join('')}` },
  { name: '범종각', enter: '범종각입니다. 아무도 치지 않은 종이 아직 울리고 있습니다.', draw: () => `
    ${roof(40, 172)}<rect x="24" y="88" width="312" height="16" fill="#8a3929"/>
    <path d="M32 104h14v250H32ZM314 104h14v250h-14Z" fill="#6e2f24"/><path d="M20 352h320v16H20Z" fill="#59656c"/>
    ${hot('bell', '범종', '<path d="M180 104v18" stroke="#79868c" stroke-width="6"/><path d="M146 230Q146 122 180 122T214 230Z" fill="#5f7d70"/><path d="M149 208h62M148 218h64M156 150h48" stroke="#c99a4b" stroke-width="3"/>' + text(180, 248, '범종'), [140, 116, 80, 138])}
    ${hot('drum', '법고', '<path d="M60 232 46 290M108 232l14 58" stroke="#8a3929" stroke-width="7"/><circle cx="84" cy="206" r="36" fill="#d8ccb0" stroke="#8a3929" stroke-width="9"/><path d="M84 206c14-14 22 8 4 10s-22-20-4-24" fill="none" stroke="#2f685e" stroke-width="5"/>' + text(84, 308, '법고'), [42, 166, 86, 148])}
    ${hot('fish', '목어', '<path d="M242 150v32M308 150v30" stroke="#b98a55" stroke-width="2"/><path d="M230 196Q262 166 308 188L330 172v48l-22-14Q266 228 230 196Z" fill="#3f8a7c"/><circle cx="248" cy="190" r="5" fill="#e9e1cd"/><circle cx="248" cy="190" r="2" fill="#10151b"/><path d="M270 190q10 8 0 18M288 188q10 9 0 20" stroke="#c99a4b" fill="none" stroke-width="2"/>' + text(280, 244, '목어'), [224, 164, 112, 86])}
    ${hot('cloud', '운판', '<path d="M260 262v16M288 262v16" stroke="#b98a55" stroke-width="2"/><path d="M234 312q-6-22 18-20 4-20 22-12 20-10 24 12 22 0 16 22 4 20-22 18-16 12-32 0-28 4-26-20Z" fill="#8a7b5a" stroke="#c99a4b" stroke-width="2"/>' + text(274, 350, '운판'), [222, 270, 104, 86])}
    ${hot('note', '쪽지', '<path d="M140 378h80l-4 34h-80Z" fill="#e9e1cd"/><path d="M148 388h62M147 396h60M146 404h44" stroke="#5a4230" stroke-width="2"/>', [130, 374, 96, 42])}` },
  { name: '석탑 마당', enter: '붉은 달 아래 석탑이 서 있습니다. 그림자가 하나 더 있는 것 같습니다.', draw: () => `
    <ellipse cx="180" cy="300" rx="140" ry="70" fill="none" stroke="#8fa0a8" stroke-opacity=".3" stroke-dasharray="3 9"/>
    <g fill="#8d9a9f"><path d="M118 328h124v28H118ZM132 308h96v20h-96Z"/><path d="M148 262h64v46h-64ZM156 206h48v40h-48ZM163 158h34v32h-34Z"/></g>
    <g fill="#6d7a80"><path d="M122 262h116l-22-18h-72ZM134 206h92l-18-16h-56ZM144 158h72l-16-15h-40ZM174 120h12v23h-12Z"/><circle cx="180" cy="114" r="8"/></g>
    ${hot('stele', '비석', '<path d="M22 366v-54q22-18 44 0v54Z" fill="#59656c"/><path d="M34 320h20M34 332h20M34 344h20" stroke="#1a2025" stroke-width="3"/><path d="M16 366h56v10H16Z" fill="#46535a"/>', [12, 298, 64, 82])}
    <circle id="walker" r="10" fill="none" stroke="#b98a55" stroke-width="5" stroke-dasharray="3 2" visibility="hidden"/>
    <g id="turns">${text(180, 410, '', 15, '#e8b45a')}</g>` },
  { name: '법당 문', enter: '법당 문 앞입니다. 안에서 희미한 목탁 소리가 났다가 멎습니다.', draw: () => {
    const open = S.stage >= DONE;
    return `${roof(44, 174)}<rect x="30" y="92" width="300" height="270" fill="#4a2620"/><rect x="30" y="92" width="300" height="18" fill="#2f685e"/>
    ${hot('door', '법당 문', `<rect x="100" y="140" width="160" height="220" fill="${open ? '#e8b45a' : '#120e0c'}"/>
      <g class="door" style="transform:translateX(${open ? -74 : 0}px)"><rect x="100" y="140" width="80" height="220" fill="#7a3428" stroke="#2a1713" stroke-width="3"/><path d="M112 156h56v120h-56ZM126 156v120M140 156v120M154 156v120M112 186h56M112 216h56M112 246h56" stroke="#2f685e" stroke-width="3" fill="none"/></g>
      <g class="door" style="transform:translateX(${open ? 74 : 0}px)"><rect x="180" y="140" width="80" height="220" fill="#7a3428" stroke="#2a1713" stroke-width="3"/><path d="M192 156h56v120h-56ZM206 156v120M220 156v120M234 156v120M192 186h56M192 216h56M192 246h56" stroke="#2f685e" stroke-width="3" fill="none"/></g>`, [96, 136, 168, 228])}
    <path d="M42 110h26v252H42ZM292 110h26v252h-26Z" fill="#8a3929"/>
    ${hot('couplet', '주련', `<rect x="44" y="150" width="22" height="150" fill="#1b2318" stroke="#c99a4b"/>${[...'빈손이어야'].map((c, i) => text(55, 172 + i * 26, c, 14, '#e8b45a')).join('')}<rect x="294" y="150" width="22" height="150" fill="#1b2318" stroke="#c99a4b"/>${[...'들어온다'].map((c, i) => text(305, 178 + i * 30, c, 14, '#e8b45a')).join('')}`, [38, 144, 34, 162])}
    <path d="M20 362h320v16H20Z" fill="#59656c"/>
    ${S.placed.map((k, i) => `<g transform="translate(${112 + i * 48} 378)">${ITEMS[k].icon().replace('<svg ', '<svg width="40" height="40" ')}</g>`).join('')}`;
  } },
];
const stageIndex = () => Math.min(S.stage, SCENES.length - 1);

/* ---------- 낡은 질감: 단색으로 칠한 곳을 나무·돌·기와로 바꾼다 ---------- */
const SKINS = [
  ['wood', '#43201a', ['#6e2f24', '#8a3929', '#7a3428', '#4a2620', '#241a18']],
  ['wood', '#1f3f39', ['#2f685e']],
  ['stone', '#55605f', ['#59656c', '#8d9a9f', '#6d7a80', '#79868c', '#46535a', '#4b575e']],
  ['stone', '#3d5249', ['#5f7d70']],
  ['tile', '#0b0e12', ['#0c1014']],
];
const skinOf = new Map();
SKINS.forEach(([kind, base, colors], i) => {
  const pattern = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
  pattern.setAttribute('id', 'skin' + i);
  pattern.setAttribute('patternUnits', 'userSpaceOnUse');
  pattern.setAttribute('width', 128); pattern.setAttribute('height', 128);
  pattern.innerHTML = `<image href="${texture(kind, base).toDataURL()}" width="128" height="128"/>`;
  $('svg').querySelector('defs').appendChild(pattern);
  for (const c of colors) skinOf.set(c, `url(#skin${i})`);
});
function weather() {
  for (const el of $('scene').querySelectorAll('[fill]')) {
    const skin = skinOf.get(el.getAttribute('fill'));
    if (skin) el.setAttribute('fill', skin);
  }
}

/* ---------- 어둠: 손끝이 닿는 곳만 흐릿하게 밝다 ---------- */
const dark = $('dark');
const look = e => {
  const r = $('stage').getBoundingClientRect();
  dark.style.setProperty('--x', `${e.clientX - r.left}px`);
  dark.style.setProperty('--y', `${e.clientY - r.top}px`);
};
$('stage').addEventListener('pointerdown', look);
$('stage').addEventListener('pointermove', look);

function render() {
  const i = stageIndex(), scene = SCENES[i];
  $('scene').innerHTML = scene.draw();
  weather();
  dark.classList.toggle('lamp', S.lit);
  $('place').textContent = scene.name;
  $('step').textContent = `${i + 1}/5`;
  $('stage').classList.toggle('circle', i === 3);
  if (i === 0) {
    $('plaqueText').textContent = S.solved ? '一 柱 門' : '一 □ 門';
    $('bigGlow').setAttribute('opacity', S.lit ? '.6' : '.25');
  }
  const next = $('next');
  const ready = (i === 0 && S.lit) || (i > 0 && i < 4 && S.solved);
  next.hidden = !(ready || S.stage >= DONE);
  next.textContent = S.stage >= DONE ? '법당에 들기' : `${SCENES[i + 1]?.name}으로 가기`;
  $('hallLink').hidden = S.stage < DONE;
  const list = owned();
  if (!list.includes(selected)) selected = null;
  $('slots').innerHTML = (list.length ? list : [null]).map(k => k
    ? `<button class="slot" data-item="${k}" aria-pressed="${k === selected}" aria-label="${ITEMS[k].name()}">${ITEMS[k].icon()}</button>`
    : '<button class="slot" disabled aria-label="빈 칸"></button>').join('');
  $('itemName').textContent = selected ? ITEMS[selected].name() : '';
  $('soundBtn').textContent = S.sound ? '소리 켬' : '소리 끔';
  $('soundBtn').setAttribute('aria-pressed', S.sound);
}

function solve(message) {
  S.solved = true; S.hint = 0; seq = []; selected = null;
  save(); chime(); closeSheet(); render(); say(message);
}
function go() {
  // 문이 열린 뒤 법당으로 들어서기 전: 마지막 추격 (돌계단)
  if (S.stage >= DONE) {
    if (!S.chasedStairs) {
      closeSheet(); audio();
      return chase({ variant: 'stairs', sound: k => CHASE_SOUNDS[k](), onWin: () => { S.chasedStairs = true; save(); go(); } });
    }
    location.href = '/hall.html'; return;
  }
  if (S.stage === 2 && !S.chased) {
    closeSheet(); audio();
    return chase({ variant: 'forest', sound: k => CHASE_SOUNDS[k](), onWin: () => { S.chased = true; save(); go(); } });
  }
  // 석탑 마당을 떠나 법당 문으로 가는 길: 대숲 추격
  if (S.stage === 3 && !S.chasedBamboo) {
    closeSheet(); audio();
    return chase({ variant: 'bamboo', sound: k => CHASE_SOUNDS[k](), onWin: () => { S.chasedBamboo = true; save(); go(); } });
  }
  S.stage++; S.solved = false; S.hint = 0; selected = null; seq = [];
  save(); closeSheet(); render(); say(SCENES[stageIndex()].enter); tap();
  $('scene').classList.remove('scene-in'); $('scene').getBoundingClientRect(); $('scene').classList.add('scene-in');
}
function sequence(key, answer, onDone, progress) {
  seq.push(key);
  if (seq.some((k, i) => k !== answer[i])) { seq = []; setTimeout(() => say('바람만 스쳐 갑니다. 처음부터 다시.'), 0); return; }
  if (seq.length === answer.length) return onDone();
  say(progress(seq.length));
}

/* ---------- 관문별 동작 ---------- */
const CHASE_SOUNDS = {
  step: () => tone([300, 450], .12, .12, 'triangle'),
  heart: () => { tone([62, 90], .14, .6); setTimeout(() => tone([55, 80], .12, .4), 160); },
  hit: () => tone([90, 137, 61], .5, .5, 'sawtooth'),
  caught: () => tone([73, 77, 110], 2.5, .35, 'sawtooth'),
  safe: () => chime(),
};
function openAnswer() {
  sheet(`<p>현판의 가운데 글자가 지워져 있습니다. 한글 한 글자로 채우세요.</p>
   <form id="form" class="row"><input id="answer" maxlength="1" autocomplete="off" aria-label="빈칸의 글자"><button class="primary">새기기</button><button type="button" id="close">닫기</button></form>
   <p id="wrong" role="alert"></p>`);
  $('close').onclick = closeSheet;
  $('form').onsubmit = e => {
    e.preventDefault();
    const v = $('answer').value.trim();
    if (v === '주' || v === '柱') solve('"일주문(一柱門)". 현판 뒤에서 꺼진 등불이 떨어졌습니다.');
    else if (v) { $('wrong').textContent = '바람만 스쳐 갑니다.'; tap(); }
  };
  $('answer').focus();
}
const guardPress = key => () => {
  if (selected) return miss();
  if (S.solved) return say('천왕이 조용히 길을 내어 줍니다.');
  pulse('g-' + key); tap();
  sequence(key, ['pagoda', 'dragon', 'sword', 'lute'],
    () => solve('사방의 천왕이 길을 엽니다. 발치에서 나무 북채를 얻었습니다.'),
    n => `${GUARDS[key][0]}. (${n}/4)`);
  if (!seq.length && !S.solved) { // 틀리면 천왕들이 자리를 바꾼다
    const before = seats.join();
    while (seats.join() === before) seats = [...seats].sort(() => Math.random() - .5);
    setTimeout(() => { render(); say('눈을 깜박인 사이, 천왕들의 자리가 바뀌었습니다.'); }, 350);
  }
};
const SOUNDS = {
  drum: () => tone([95, 150], .7, .5, 'triangle'),
  fish: () => { tone([520, 800], .12, .25, 'square'); setTimeout(() => tone([520, 800], .12, .25, 'square'), 160); },
  cloud: () => tone([880, 1320, 2100], 1.4, .2, 'triangle'),
  bell: () => tone([110, 222, 335, 563], 4, .4),
};
const WORDS = { drum: '둥— 법고', fish: '딱, 딱 목어', cloud: '쨍— 운판', bell: '데엥— 범종' };
const strike = key => () => {
  if (selected !== 'mallet') return say('맨손으로는 울리지 않습니다. 소지품에서 북채를 드세요.');
  pulse(key); SOUNDS[key]();
  if (S.solved) return say(WORDS[key]);
  sequence(key, ['drum', 'fish', 'fish', 'cloud', 'cloud', 'cloud', 'bell', 'bell', 'bell', 'bell'],
    () => solve('네 소리가 산을 깨웁니다. 종 아래에서 염주를 얻었습니다.'),
    () => WORDS[key]); // 몇 번 남았는지는 알려 주지 않는다
};

const actions = {
  plaque() {
    if (selected) return miss();
    tap();
    if (S.solved) return say('一柱門. 기둥이 한 줄로 선 문.');
    say('낡은 현판입니다. "一 □ 門"'); openAnswer();
  },
  floor() { if (selected) return miss(); closeSheet(); tap(); say('닳은 돌의 글: "벽도 문짝도 없이, 지붕을 이고 한 줄로 선 것. 그 이름의 가운데를 채우라."'); },
  lantern() {
    closeSheet();
    if (selected === 'lamp' && !S.lit) { S.lit = true; selected = null; save(); chime(); render(); return say('등불에 불이 붙었습니다. 이제 안쪽으로 갈 수 있습니다.'); }
    if (selected) return miss();
    tap(); say(S.lit ? '석등은 조용히 타고 있습니다.' : '석등 안에 작은 불씨가 살아 있습니다.');
  },
  wall() {
    if (selected === 'lamp') { S.read = true; selected = null; save(); render(); tap(); return say('불빛에 글자가 떠오릅니다.'); }
    say(S.read ? '"해의 길을 따르라." 해는 어디에서 떠서 어디로 갈까요.' : '어두워서 보이지 않습니다. 불빛이 필요합니다.');
  },
  'g-sword': guardPress('sword'), 'g-pagoda': guardPress('pagoda'), 'g-lute': guardPress('lute'), 'g-dragon': guardPress('dragon'),
  drum: strike('drum'), fish: strike('fish'), cloud: strike('cloud'), bell: strike('bell'),
  note() { tap(); sheet('<p>"가죽을 벗어 준 이들을 먼저, 비늘 가진 이를 다음에,<br>날개 가진 이를 그다음에, 어둠에 갇힌 이를 끝으로 깨워라.<br>뒤에 깨우는 이일수록 잠이 깊으니, 한 번씩 더 불러라."</p><div class="row"><button id="close">닫기</button></div>'); $('close').onclick = closeSheet; },
  stele() { tap(); say('비문: "오른 어깨를 탑에 두고 층마다 한 바퀴. 돌아갈 때를 잊은 자는 한 번 거슬러라."'); },
  couplet() { tap(); say('주련: "빈손이어야 들어온다." 그 아래 작은 글씨: "늦게 쥔 것부터 놓아라."'); },
  door() {
    if (S.stage >= DONE) return go();
    if (!selected) { tap(); return say(S.placed.length ? '아직 손에 남은 것이 있습니다.' : '자물쇠도 열쇠 구멍도 없습니다.'); }
    if (selected !== ['beads', 'mallet', 'lamp'][S.placed.length]) {
      S.placed = []; selected = null; save(); render(); tone([73, 110], 1.2, .3, 'sawtooth');
      return say('문이 거칠게 덜컹거리고, 내려놓은 것들이 손으로 돌아옵니다.');
    }
    const name = ITEMS[selected].name();
    S.placed.push(selected); selected = null; tap();
    if (S.placed.length === 3) { S.stage = DONE; S.hint = 0; save(); chime(); render(); return say('빈손이 되자 문이 스스로 열립니다.'); }
    save(); render(); say(`${name}을(를) 문 앞에 내려놓았습니다.`);
  },
};
const act = e => {
  const el = e.target.closest('.hot');
  if (el && actions[el.id]) { actions[el.id](); return true; }
};
$('svg').addEventListener('click', act);
$('svg').addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && act(e)) e.preventDefault();
});

/* ---------- 탑돌이: 손가락으로 탑 둘레를 시계 방향으로 ---------- */
let turned = 0, last = null, back = false; // back: 세 바퀴 뒤 거꾸로 도는 중
function point(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('svg').getScreenCTM().inverse());
  return { a: Math.atan2((p.y - 270) * 2, p.x - 180), r: Math.hypot(p.x - 180, p.y - 270) };
}
const circling = () => stageIndex() === 3 && !S.solved;
function turn(delta) {
  turned = Math.max(0, turned + (back ? -delta : delta));
  const a = (back ? -turned : turned) - Math.PI / 2, w = $('walker');
  w.setAttribute('visibility', 'visible');
  w.setAttribute('cx', 180 + 140 * Math.cos(a)); w.setAttribute('cy', 300 + 70 * Math.sin(a));
  const laps = Math.floor(turned / (Math.PI * 2) + .001);
  if (laps > +w.dataset.laps || (!w.dataset.laps && laps)) { tone([440, 660], 1, .2); }
  w.dataset.laps = laps;
  $('turns').firstElementChild.textContent = back ? '' : `${laps}바퀴`;
  if (!back && laps >= 3) { back = true; turned = 0; w.dataset.laps = 0; say('탑이 낮게 웁니다. 그러나 길은 아직 보이지 않습니다.'); }
  else if (back && laps >= 1) { back = false; turned = 0; last = null; solve('어긋난 걸음이 제자리를 찾자 법당으로 가는 길이 드러납니다.'); }
}
$('svg').addEventListener('pointerdown', e => {
  if (!circling() || e.target.closest('.hot')) return;
  if (selected !== 'beads') return say('염주를 손에 들고 돌아야 할 것 같습니다.');
  $('svg').setPointerCapture(e.pointerId); last = point(e).a;
});
$('svg').addEventListener('pointermove', e => {
  if (last === null || !circling()) return;
  const { a, r } = point(e);
  let d = a - last; last = a;
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  if (r > 30 && Math.abs(d) < 1.5) turn(d);
});
for (const type of ['pointerup', 'pointercancel']) $('svg').addEventListener(type, () => { last = null; });
addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (d && circling() && selected === 'beads') turn(d * Math.PI / 6);
});

/* ---------- 도구 ---------- */
$('slots').addEventListener('click', e => {
  const b = e.target.closest('[data-item]'); if (!b) return;
  selected = selected === b.dataset.item ? null : b.dataset.item;
  closeSheet(); tap(); render();
  say(selected ? `${ITEMS[selected].name()}: 손에 들었습니다.` : '내려놓았습니다.');
});
$('next').onclick = go;
// 상단의 '법당' 링크도 마지막 추격을 거쳐 들어간다.
$('hallLink').addEventListener('click', e => { if (S.stage >= DONE && !S.chasedStairs) { e.preventDefault(); go(); } });

const HINTS = [
  () => S.solved ? ['등불에는 불이 필요합니다.', '소지품의 등불을 누른 뒤 불씨가 있는 곳을 누르세요.', '등불을 선택하고 석등을 누르세요.']
    : ['지금 서 있는 문의 생김새를 보세요.', '기둥이 한 줄로 선 문의 이름입니다. 가운데 글자는 기둥을 뜻합니다.', '정답은 "주"(柱)입니다.'],
  () => ['벽이 어둡습니다. 가진 것을 써 보세요.', '줄은 비파, 날은 검, 비늘은 용, 층은 탑. 해는 동 → 남 → 서로 움직입니다.', '탑 → 용 → 검 → 비파 순서로 누르세요.'],
  () => ['북채를 손에 들고 쪽지를 읽으세요.', '법고, 목어, 운판, 범종 순서입니다. 첫째는 한 번, 다음부터 하나씩 늘어납니다.', '법고 1번 → 목어 2번 → 운판 3번 → 범종 4번'],
  () => ['비석을 읽고 탑의 층을 세어 보세요.', '염주를 들고 시계 방향으로 층수만큼, 그다음 반대로 돕니다.', '시계 방향 3바퀴 → 반시계 방향 1바퀴'],
  () => ['양쪽 기둥의 글을 끝까지 읽으세요.', '마지막에 얻은 소지품부터 문 앞에 내려놓습니다.', '염주 → 북채 → 등불 순서로 선택하고 문을 누르세요.'],
];
$('hintBtn').onclick = () => {
  const i = stageIndex();
  if (S.stage >= DONE || (S.solved && i > 0) || (i === 0 && S.lit)) return say('이 관문은 풀었습니다. 다음으로 가세요.');
  S.hint = Math.min(S.hint + 1, 3); save();
  sheet(`<p>힌트 ${S.hint}/3</p><p>${HINTS[i]()[S.hint - 1]}</p><div class="row">${S.hint < 3 ? '<button id="more">다음 힌트</button>' : ''}<button id="close">닫기</button></div>`);
  $('close').onclick = closeSheet;
  if ($('more')) $('more').onclick = $('hintBtn').onclick;
};
$('soundBtn').onclick = () => {
  S.sound = !S.sound; save(); render();
  if (S.sound) { audio(); tap(); } else if (ac) ac.suspend();
};
function intro() {
  const v = $('veil');
  v.innerHTML = '<h2>닫힌 산사</h2><p>스님이 떠난 지 오래된 산사.<br>밤안개에 내려가는 길이 사라졌습니다.<br>다섯 관문을 지나 법당에 드세요.</p><p>물건을 눌러 살펴보고, 소지품은 선택한 뒤 사용합니다.</p><button class="primary" id="enter">산문에 들기</button>';
  v.hidden = false;
  $('enter').onclick = () => { S.entered = true; save(); v.hidden = true; chime(); say(SCENES[0].enter); };
}
$('resetBtn').onclick = () => {
  sheet('<p>처음부터 다시 시작할까요? 진행 상황이 지워집니다.</p><div class="row"><button class="primary" id="yes">다시 시작</button><button id="close">취소</button></div>');
  $('close').onclick = closeSheet;
  $('yes').onclick = () => {
    const sound = S.sound; S = fresh(); S.sound = sound; selected = null; seq = []; turned = 0;
    back = false; seats = ['sword', 'pagoda', 'lute', 'dragon'];
    try { localStorage.removeItem(HALL_KEY); } catch (e) {}
    save(); closeSheet(); render(); say(''); intro();
  };
};

render();
if (S.entered) { $('veil').hidden = true; say(S.stage >= DONE ? '문이 열려 있습니다.' : SCENES[stageIndex()].enter); } else intro();
document.addEventListener('pointerdown', () => audio(), { once: true });
})();
