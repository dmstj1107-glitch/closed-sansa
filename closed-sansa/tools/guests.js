// 혼자서 시험할 때 쓰는 가상 방문객.  npm run guests -- 30
import WebSocket from 'ws';
const count = Number(process.argv[2]) || 10;
const port = Number(process.argv[3]) || 3000;
for (let i = 0; i < count; i++) {
  setTimeout(() => {
    const ws = new WebSocket(`ws://localhost:${port}/ws`);
    ws.on('open', () => setInterval(() => {
      if (Math.random() < 0.15) ws.send(JSON.stringify({ act: Math.random() < 0.5 ? 'bow' : 'hapjang' }));
    }, 4000));
    ws.on('error', () => { console.error('서버에 연결할 수 없습니다. 먼저 npm start를 실행하세요.'); process.exit(1); });
  }, i * 60);
}
console.log(`가상 방문객 ${count}명이 들어갑니다. Ctrl + C를 누르면 모두 나갑니다.`);
