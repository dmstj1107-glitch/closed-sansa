import http from 'node:http';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const root = path.dirname(fileURLToPath(import.meta.url));
const arg = (name, fallback) => {
  const found = process.argv.find(a => a.startsWith(`--${name}=`));
  return found ? Number(found.split('=')[1]) : fallback;
};
const PORT = arg('port', Number(process.env.PORT) || 3000);
// 방석이 100개이므로 한 법당은 최대 100명. --max=2 처럼 줄여서 방 나누기를 시험할 수 있다.
const MAX = Math.min(100, Math.max(1, arg('max', 100)));

/* ---------- 파일 보내기 ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const DIRS = { '/vendor/': path.join(root, 'node_modules/three/build'), '/': path.join(root, 'public') };

const server = http.createServer(async (req, res) => {
  try {
    let url = decodeURIComponent(req.url.split('?')[0]);
    if (url === '/') url = '/index.html';
    const prefix = url.startsWith('/vendor/') ? '/vendor/' : '/';
    const file = path.join(DIRS[prefix], url.slice(prefix.length));
    if (!file.startsWith(DIRS[prefix] + path.sep)) throw new Error('outside');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('없는 페이지입니다.');
  }
});

/* ---------- 함께 앉기 ---------- */
const ADJ = ['느긋한','고요한','맑은','따뜻한','은은한','잔잔한','포근한','청아한','소박한','너른','푸른','깊은','환한','순한','담담한','향긋한','넉넉한','차분한','해맑은','그윽한'];
const NOUN = ['구름','바람','달빛','소나무','시냇물','연꽃','새벽','노을','바위','이슬','대숲','산새','별빛','안개','햇살','솔방울','옹달샘','눈송이','단풍','메아리'];

const rooms = new Map(); // 방 번호 -> Map(자리 번호 -> 사람)
let nextId = 1;

function findRoom() {
  for (const n of [...rooms.keys()].sort((a, b) => a - b)) if (rooms.get(n).size < MAX) return n;
  let n = 1;
  while (rooms.has(n)) n++;
  rooms.set(n, new Map());
  return n;
}
function makeName(room) {
  const used = new Set([...room.values()].map(p => p.name));
  const free = ADJ.flatMap(a => NOUN.map(b => `${a} ${b}`)).filter(n => !used.has(n));
  return free[Math.floor(Math.random() * free.length)];
}
const SKINS = new Set(['base', 'dongja']);
const pub = p => ({ id: p.id, seat: p.seat, name: p.name, skin: p.skin });
function broadcast(room, message, except) {
  const data = JSON.stringify(message);
  for (const p of room.values()) if (p !== except && p.ws.readyState === 1) p.ws.send(data);
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 });
wss.on('error', () => {}); // 시작 오류는 아래 server.on('error')에서 안내한다.

wss.on('connection', ws => {
  const roomNo = findRoom();
  const room = rooms.get(roomNo);
  let seat = 0;
  while (room.has(seat)) seat++;
  const me = { id: nextId++, seat, name: makeName(room), ws, lastAct: 0, lastSkin: 0, lastLantern: 0, skin: 'base' };
  room.set(seat, me);

  ws.send(JSON.stringify({ type: 'welcome', me: pub(me), room: roomNo, max: MAX, people: [...room.values()].map(pub) }));
  broadcast(room, { type: 'join', person: pub(me) }, me);

  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('error', () => {});
  // 받는 것은 합장·절 동작, 정해진 모습 이름, 연등에 적은 짧은 글(20자)뿐. 대화 기능은 없다. 글자를 주고받는 통로는 없다.
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m && typeof m.lantern === 'string') { // 연등: 같은 법당 사람에게 글을 전한다. 서버에는 저장하지 않는다.
      const text = Array.from(m.lantern.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()).slice(0, 20).join('');
      if (!text || Date.now() - me.lastLantern < 2000) return;
      me.lastLantern = Date.now();
      broadcast(room, { type: 'lantern', id: me.id, text }, me);
      return;
    }
    if (m && typeof m.skin === 'string' && SKINS.has(m.skin)) {
      if (Date.now() - me.lastSkin < 1000) return;
      me.lastSkin = Date.now();
      me.skin = m.skin;
      broadcast(room, { type: 'skin', id: me.id, skin: me.skin }, me);
      return;
    }
    if (!m || (m.act !== 'hapjang' && m.act !== 'bow')) return;
    if (Date.now() - me.lastAct < 800) return;
    me.lastAct = Date.now();
    broadcast(room, { type: 'act', id: me.id, act: m.act }, me);
  });
  ws.on('close', () => {
    room.delete(me.seat);
    broadcast(room, { type: 'leave', id: me.id });
    if (room.size === 0) rooms.delete(roomNo);
  });
});

// 화면이 꺼지거나 와이파이가 끊긴 사람의 자리를 비운다.
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 15000);

server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `${PORT}번 포트를 이미 쓰고 있습니다. npm start -- --port=3001 로 실행하세요.` : e.message);
  process.exit(1);
});
server.listen(PORT, () => {
  console.log(`\n닫힌 산사가 열렸습니다. (법당 정원 ${MAX}명)`);
  console.log(`  이 컴퓨터:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces()))
    for (const n of list || [])
      if (n.family === 'IPv4' && !n.internal) console.log(`  휴대폰:     http://${n.address}:${PORT}  (같은 와이파이)`);
  console.log('\n끝내려면 Ctrl + C\n');
});
