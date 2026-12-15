// 으스스한 분위기: 낡은 질감과 밤의 소리. 그림 파일 없이 코드로 만든다.
function noise(g, w, h, count, colors, sw, sh) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = colors[i % colors.length];
    g.fillRect(Math.random() * w, Math.random() * h, Math.random() * sw + 1, Math.random() * sh + 1);
  }
}
function stains(g, w, h, count, rgb, max) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * max;
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, `rgba(${rgb},${0.15 + Math.random() * 0.35})`);
    f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
function cracks(g, w, h, count) {
  g.strokeStyle = 'rgba(0,0,0,.55)';
  for (let i = 0; i < count; i++) {
    let x = Math.random() * w, y = Math.random() * h;
    g.lineWidth = Math.random() * 1.2 + 0.4;
    g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 6; j++) { x += Math.random() * 16 - 8; y += Math.random() * 16 - 3; g.lineTo(x, y); }
    g.stroke();
  }
}
export function texture(kind, base, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  if (kind === 'wood') {
    noise(g, size, size, 1400, ['rgba(0,0,0,.28)', 'rgba(255,220,170,.07)'], 2, 60);
    stains(g, size, size, 24, '0,0,0', 40); cracks(g, size, size, 10);
  } else if (kind === 'stone') {
    noise(g, size, size, 5000, ['rgba(0,0,0,.3)', 'rgba(255,255,255,.12)'], 3, 3);
    stains(g, size, size, 30, '20,30,20', 36); stains(g, size, size, 12, '90,110,70', 22); cracks(g, size, size, 12);
  } else if (kind === 'tile') {
    for (let x = 0; x < size; x += 16) {
      const f = g.createLinearGradient(x, 0, x + 16, 0);
      f.addColorStop(0, 'rgba(0,0,0,.8)'); f.addColorStop(0.5, 'rgba(150,170,180,.22)'); f.addColorStop(1, 'rgba(0,0,0,.8)');
      g.fillStyle = f; g.fillRect(x, 0, 16, size);
    }
    for (let y = 20; y < size; y += 32) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, y, size, 3); }
    stains(g, size, size, 14, '60,80,50', 30);
  } else { // 얼룩진 벽
    noise(g, size, size, 3000, ['rgba(0,0,0,.16)', 'rgba(255,255,255,.06)'], 2, 2);
    stains(g, size, size, 34, '10,8,4', 56); cracks(g, size, size, 14);
    for (let i = 0; i < 26; i++) { // 흘러내린 자국
      const x = Math.random() * size, y = Math.random() * size * 0.5, len = 40 + Math.random() * 110;
      const f = g.createLinearGradient(0, y, 0, y + len);
      f.addColorStop(0, 'rgba(15,10,5,.45)'); f.addColorStop(1, 'rgba(15,10,5,0)');
      g.fillStyle = f; g.fillRect(x, y, 1 + Math.random() * 4, len);
    }
  }
  return c;
}

// 낮게 웅웅거리는 소리와, 이따금 들리는 먼 소리
export function eerie(ac, out, on = () => true) {
  const gain = ac.createGain(); gain.gain.value = 0.09; gain.connect(out);
  for (const hz of [55, 58.3, 110.7]) {
    const o = ac.createOscillator(); o.frequency.value = hz; o.connect(gain); o.start();
  }
  const voice = (from, to, at, len, vol, type = 'sine') => {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(from, t); o.frequency.linearRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len);
  };
  const SOUNDS = [
    () => { voice(390, 340, 0, 0.5, 0.06); voice(380, 320, 0.7, 0.9, 0.05); },          // 부엉이
    () => { for (const hz of [146, 293, 441]) voice(hz, hz - 2, 0, 5, 0.035); },        // 먼 종
    () => { voice(160, 70, 0, 0.12, 0.1, 'triangle'); voice(150, 65, 0.35, 0.12, 0.07, 'triangle'); }, // 문 두드림
    () => voice(900, 520, 0, 2.6, 0.012, 'sawtooth'),                                    // 삐걱임
  ];
  const later = () => setTimeout(() => {
    if (on() && !document.hidden) SOUNDS[Math.floor(Math.random() * SOUNDS.length)]();
    later();
  }, 9000 + Math.random() * 14000);
  later();
}
