// The four hand-drawn pictures of Double Take. Every scene is procedural
// canvas art in a 560x440 space, drawn twice: variant 0 (left) and variant 1
// (right). The variants differ ONLY at the listed difference spots, so the
// game is always fair — click either picture on a spot to claim it.
// `t` is seconds of gentle ambient motion (drifting clouds, sparkling
// water); both variants receive the same t, so motion never fakes a spot.

/** Deterministic pseudo-random in [0,1) from an integer seed. */
function rnd(seed) {
  let x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function rr(c, x, y, w, h, r, col) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = col;
  c.fill();
}
function circ(c, x, y, r, col) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill();
}
function ell(c, x, y, rx, ry, col, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fillStyle = col; c.fill();
}
function tri(c, x1, y1, x2, y2, x3, y3, col) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
  c.fillStyle = col; c.fill();
}
function poly(c, pts, col) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fillStyle = col; c.fill();
}
function line(c, x1, y1, x2, y2, col, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function vgrad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}
function cloud(c, x, y, s, col = 'rgba(255,255,255,0.92)') {
  ell(c, x, y, 34 * s, 15 * s, col);
  ell(c, x - 24 * s, y + 5 * s, 24 * s, 11 * s, col);
  ell(c, x + 26 * s, y + 5 * s, 26 * s, 12 * s, col);
  ell(c, x + 2 * s, y - 9 * s, 22 * s, 13 * s, col);
}
function bird(c, x, y, s, col = '#33415e') {
  c.beginPath();
  c.arc(x - 7 * s, y, 7 * s, Math.PI * 1.15, Math.PI * 1.95);
  c.arc(x + 7 * s, y, 7 * s, Math.PI * 1.05, Math.PI * 1.85);
  c.strokeStyle = col; c.lineWidth = 2.2 * s; c.lineCap = 'round'; c.stroke();
}
function pine(c, x, y, s, col = '#1e5c46', trunk = '#5b3a29') {
  rr(c, x - 4 * s, y - 16 * s, 8 * s, 18 * s, 2, trunk);
  tri(c, x - 26 * s, y - 12 * s, x + 26 * s, y - 12 * s, x, y - 58 * s, col);
  tri(c, x - 20 * s, y - 38 * s, x + 20 * s, y - 38 * s, x, y - 80 * s, col);
  tri(c, x - 14 * s, y - 62 * s, x + 14 * s, y - 62 * s, x, y - 98 * s, col);
}
function flower(c, x, y, s, petal, centre = '#ffd93d') {
  line(c, x, y, x, y - 12 * s, '#2e7d4f', 2.4 * s);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    circ(c, x + Math.cos(a) * 6 * s, y - 16 * s + Math.sin(a) * 6 * s, 5.2 * s, petal);
  }
  circ(c, x, y - 16 * s, 4.4 * s, centre);
}
function lantern(c, x, y, s, col, lit = true) {
  line(c, x, y - 16 * s, x, y - 8 * s, '#3a2c22', 2);
  if (lit) circ(c, x, y, 17 * s, 'rgba(255,190,80,0.28)');
  ell(c, x, y, 11 * s, 13 * s, col);
  rr(c, x - 6 * s, y - 15 * s, 12 * s, 4 * s, 2, '#3a2c22');
  rr(c, x - 6 * s, y + 11 * s, 12 * s, 4 * s, 2, '#3a2c22');
  line(c, x, y + 15 * s, x, y + 22 * s, '#e8b13c', 2.4);
}
function star(c, x, y, r, col = '#ffe9a3') {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = col; c.fill();
}
function windowPane(c, x, y, w, h, lit) {
  rr(c, x - 3, y - 3, w + 6, h + 6, 3, '#fff7e6');
  rr(c, x, y, w, h, 2, lit ? '#ffd166' : '#7fb3d5');
  line(c, x + w / 2, y, x + w / 2, y + h, '#fff7e6', 3);
  line(c, x, y + h / 2, x + w, y + h / 2, '#fff7e6', 3);
  if (lit) circ(c, x + w / 2, y + h / 2, w * 0.75, 'rgba(255,200,90,0.20)');
}

/* ------------------------------------------------------------------ */
/* 1. Harbor Dawn — 8 differences                                      */
/* ------------------------------------------------------------------ */
function drawHarbor(c, v, t) {
  c.fillStyle = vgrad(c, 0, 270, [[0, '#7ec3e8'], [0.55, '#cdeef5'], [0.85, '#ffe3b3'], [1, '#ffc98f']]);
  c.fillRect(0, 0, 560, 270);
  // Sun (difference: size and colour)
  const sunR = v ? 25 : 35;
  circ(c, 472, 66, sunR + 16, 'rgba(255,210,110,0.35)');
  circ(c, 472, 66, sunR, v ? '#ff8c42' : '#ffd93d');
  cloud(c, 130 + Math.sin(t * 0.11) * 6, 52, 1);
  cloud(c, 330 + Math.sin(t * 0.09 + 2) * 7, 38, 0.75);
  cloud(c, 520, 130, 0.6, 'rgba(255,255,255,0.75)');
  // Gulls (difference: one gull missing)
  bird(c, 205, 84, 1); bird(c, 250, 64, 0.8); bird(c, 390, 104, 0.9);
  if (!v) bird(c, 300, 118, 1.05);
  // Distant headland
  poly(c, [[330, 262], [420, 196], [492, 232], [560, 206], [560, 270], [330, 270]], '#6d9db8');
  poly(c, [[400, 262], [478, 214], [560, 244], [560, 270], [400, 270]], '#59879f');
  // Sea
  c.fillStyle = vgrad(c, 262, 440, [[0, '#3fa7c4'], [0.5, '#2b87ab'], [1, '#1d6a8c']]);
  c.fillRect(0, 262, 560, 178);
  for (let i = 0; i < 90; i++) {
    const x = rnd(i * 3 + 1) * 560, y = 272 + rnd(i * 3 + 2) * 150;
    const tw = 0.35 + 0.3 * Math.sin(t * 2 + i * 1.7);
    line(c, x, y, x + 10 + rnd(i) * 16, y, `rgba(255,255,255,${tw})`, 2);
  }
  // Sun glitter path
  for (let i = 0; i < 26; i++) {
    const y = 272 + i * 6.4, w = 12 + i * 1.6;
    line(c, 472 - w / 2 + Math.sin(t * 2.4 + i) * 5, y, 472 + w / 2, y, 'rgba(255,214,120,0.5)', 2.6);
  }
  // Shore houses
  const houses = [
    { x: 128, y: 196, w: 62, h: 66, wall: '#fdf0d5', roof: '#c75146' },
    { x: 198, y: 182, w: 54, h: 80, wall: '#d9edf7', roof: '#38618c' },
    { x: 258, y: 204, w: 48, h: 58, wall: '#fde8e0', roof: '#e07a5f' },
  ];
  houses.forEach((hs, i) => {
    rr(c, hs.x, hs.y, hs.w, hs.h, 3, hs.wall);
    tri(c, hs.x - 6, hs.y + 2, hs.x + hs.w + 6, hs.y + 2, hs.x + hs.w / 2, hs.y - 30, hs.roof);
    windowPane(c, hs.x + 9, hs.y + 14, 15, 18, i === 1);
    // Difference: middle house's second window lit / dark
    if (i === 0) windowPane(c, hs.x + hs.w - 24, hs.y + 14, 15, 18, !v);
    else windowPane(c, hs.x + hs.w - 24, hs.y + 14, 15, 18, i === 2);
    rr(c, hs.x + hs.w / 2 - 8, hs.y + hs.h - 28, 16, 28, 3, '#7a4a35');
  });
  // Flag on the tall house (difference: flag colour)
  line(c, 225, 152, 225, 124, '#5b4636', 3);
  poly(c, [[225, 124], [249, 130], [225, 137]], v ? '#2a9d8f' : '#e63946');
  // Lighthouse on rocks (difference: lamp lit / dark)
  poly(c, [[8, 330], [52, 292], [118, 292], [150, 330], [150, 352], [8, 352]], '#6b7c8d');
  poly(c, [[30, 330], [70, 302], [118, 318], [132, 340], [30, 344]], '#7e92a6');
  for (let i = 0; i < 5; i++) {
    const y = 150 + i * 29, wTop = 21 - i * 0.8, wBot = 24 - i * 0.8;
    poly(c, [[80 - wTop, y], [80 + wTop, y], [80 + wBot, y + 29], [80 - wBot, y + 29]],
      i % 2 ? '#f4f1ea' : '#e63946');
  }
  rr(c, 58, 138, 44, 12, 3, '#33415e');
  if (!v) {
    circ(c, 80, 124, 30, 'rgba(255,220,120,0.45)');
    poly(c, [[92, 116], [210, 92], [210, 150], [92, 134]], 'rgba(255,226,140,0.30)');
  }
  rr(c, 66, 110, 28, 28, 3, v ? '#5a6b82' : '#ffd166');
  tri(c, 60, 112, 100, 112, 80, 90, '#33415e');
  circ(c, 80, 84, 5, '#e63946');
  windowPane(c, 73, 196, 14, 17, true);
  rr(c, 71, 262, 18, 30, 7, '#4a3226');
  // Big sailboat (difference: sail colour)
  const bx = 330, by = 330 + Math.sin(t * 1.3) * 2.5;
  line(c, bx, by - 6, bx, by - 108, '#5b4636', 4);
  tri(c, bx + 5, by - 104, bx + 5, by - 14, bx + 58, by - 14, v ? '#2a9d8f' : '#e63946');
  tri(c, bx - 5, by - 96, bx - 5, by - 14, bx - 44, by - 14, '#fdf6e9');
  poly(c, [[bx - 52, by], [bx + 62, by], [bx + 44, by + 24], [bx - 34, by + 24]], '#8a5a3b');
  rr(c, bx - 52, by - 5, 114, 8, 3, '#6e452b');
  circ(c, bx - 18, by + 11, 5, '#ffd93d'); circ(c, bx + 6, by + 11, 5, '#ffd93d'); circ(c, bx + 30, by + 11, 5, '#ffd93d');
  poly(c, [[bx, by - 108], [bx + 20, by - 102], [bx, by - 96]], '#ffd93d');
  ell(c, bx + 4, by + 32, 58, 6, 'rgba(255,255,255,0.35)');
  // Small rowing boat + buoy (difference: buoy colour)
  const rx = 478, ry = 356 + Math.sin(t * 1.6 + 1) * 2;
  poly(c, [[rx - 36, ry], [rx + 38, ry], [rx + 26, ry + 16], [rx - 24, ry + 16]], '#38618c');
  rr(c, rx - 36, ry - 5, 74, 7, 3, '#2c4f73');
  line(c, rx + 6, ry - 4, rx + 34, ry - 22, '#8a5a3b', 4);
  circ(c, rx - 8, ry - 14, 8, '#f2c49b');
  rr(c, rx - 16, ry - 8, 16, 12, 4, '#e07a5f');
  circ(c, 512, 312 + Math.sin(t * 1.8) * 2, 11, v ? '#ffd93d' : '#e63946');
  rr(c, 505, 292 + Math.sin(t * 1.8) * 2, 14, 9, 2, '#f4f1ea');
  // Dock with crates and barrels (difference: one barrel missing)
  c.fillStyle = '#9a6a45'; c.fillRect(0, 398, 560, 42);
  for (let x = 0; x < 560; x += 46) line(c, x, 398, x - 10, 440, '#7d5434', 3);
  line(c, 0, 398, 560, 398, '#7d5434', 4);
  [40, 180, 330, 500].forEach((x) => rr(c, x, 386, 12, 40, 3, '#6e452b'));
  rr(c, 150, 362, 40, 38, 3, '#c68b59'); line(c, 150, 362, 190, 400, '#a06c3e', 4); line(c, 190, 362, 150, 400, '#a06c3e', 4);
  rr(c, 196, 374, 32, 27, 3, '#b57e4e'); line(c, 196, 374, 228, 401, '#96683c', 3);
  const barrel = (x) => {
    rr(c, x, 364, 28, 37, 8, '#8a5a3b');
    line(c, x, 374, x + 28, 374, '#5e3d26', 4); line(c, x, 390, x + 28, 390, '#5e3d26', 4);
  };
  barrel(408);
  if (!v) barrel(444);
  // Coiled rope + gull on a post
  ell(c, 286, 408, 20, 8, 'none'); c.beginPath(); c.ellipse(286, 408, 20, 8, 0, 0, Math.PI * 2);
  c.strokeStyle = '#d9b380'; c.lineWidth = 5; c.stroke();
  ell(c, 46, 376, 13, 9, '#ffffff'); circ(c, 57, 368, 7, '#ffffff');
  tri(c, 63, 368, 73, 371, 63, 374, '#f4a259'); circ(c, 59, 366, 1.8, '#22304d');
}

/* ------------------------------------------------------------------ */
/* 2. Market Morning — 8 differences                                   */
/* ------------------------------------------------------------------ */
function drawMarket(c, v, t) {
  c.fillStyle = vgrad(c, 0, 300, [[0, '#8fd0f2'], [0.7, '#d8f2fb'], [1, '#fff3d6']]);
  c.fillRect(0, 0, 560, 440);
  circ(c, 56, 50, 44, 'rgba(255,217,61,0.35)'); circ(c, 56, 50, 28, '#ffd93d');
  cloud(c, 190 + Math.sin(t * 0.1) * 6, 44, 0.9);
  cloud(c, 430, 66, 0.7);
  bird(c, 300, 92, 0.85); bird(c, 345, 76, 0.7);
  // Buildings
  const blds = [
    { x: 6, y: 128, w: 118, h: 196, wall: '#f7c8a0', roof: '#b5523c' },
    { x: 132, y: 104, w: 104, h: 220, wall: '#fdeec9', roof: '#38618c' },
    { x: 330, y: 116, w: 104, h: 208, wall: '#f9d5d3', roof: '#7d4f8c' },
    { x: 442, y: 136, w: 112, h: 188, wall: '#d8ecd2', roof: '#2e7d4f' },
  ];
  blds.forEach((b, i) => {
    rr(c, b.x, b.y, b.w, b.h, 4, b.wall);
    tri(c, b.x - 8, b.y + 4, b.x + b.w + 8, b.y + 4, b.x + b.w / 2, b.y - 38, b.roof);
    windowPane(c, b.x + 16, b.y + 30, 22, 28, false);
    windowPane(c, b.x + b.w - 38, b.y + 30, 22, 28, i === 2);
    windowPane(c, b.x + 16, b.y + 84, 22, 28, i === 0);
    windowPane(c, b.x + b.w - 38, b.y + 84, 22, 28, false);
  });
  // Flower box under a window (difference: flowers / empty box)
  rr(c, 448, 250, 40, 12, 3, '#8a5a3b');
  if (!v) { flower(c, 458, 252, 0.85, '#fb7185'); flower(c, 470, 254, 0.8, '#e63946'); flower(c, 482, 252, 0.85, '#f4a259'); }
  // Clock tower (difference: time on the clock)
  rr(c, 248, 92, 66, 232, 4, '#f4e3c2');
  tri(c, 240, 96, 322, 96, 281, 44, '#38618c');
  circ(c, 281, 40, 6, '#ffd93d');
  circ(c, 281, 138, 30, '#fffdf5');
  c.beginPath(); c.arc(281, 138, 30, 0, Math.PI * 2); c.strokeStyle = '#38618c'; c.lineWidth = 5; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, 281 + Math.sin(a) * 23, 138 - Math.cos(a) * 23, 281 + Math.sin(a) * 27, 138 - Math.cos(a) * 27, '#38618c', 2.4);
  }
  const hourA = (v ? 4.15 : 10.1) / 12 * Math.PI * 2;
  const minA = (v ? 9 : 2) / 60 * Math.PI * 2;
  line(c, 281, 138, 281 + Math.sin(hourA) * 15, 138 - Math.cos(hourA) * 15, '#22304d', 4.5);
  line(c, 281, 138, 281 + Math.sin(minA) * 22, 138 - Math.cos(minA) * 22, '#22304d', 3);
  circ(c, 281, 138, 3.6, '#e63946');
  windowPane(c, 268, 196, 26, 36, true);
  rr(c, 264, 272, 34, 52, 14, '#7a4a35');
  // Bunting across the square (difference: one flag's colour)
  const buntCols = ['#e63946', '#ffd93d', '#2a9d8f', '#fb7185', '#4361ee'];
  const bunt = (x0, y0, x1, y1, sag, seedOff) => {
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
    c.strokeStyle = '#5b4636'; c.lineWidth = 2; c.stroke();
    for (let i = 1; i < 9; i++) {
      const u = i / 9;
      const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * (x0 + x1) / 2 + u * u * x1;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (Math.max(y0, y1) + sag) + u * u * y1;
      let col = buntCols[(i + seedOff) % buntCols.length];
      if (seedOff === 0 && i === 5) col = v ? '#111111' : '#ffd93d';
      tri(c, x - 9, y, x + 9, y, x, y + 20, col);
    }
  };
  bunt(10, 150, 250, 128, 44, 0);
  bunt(312, 128, 552, 156, 44, 2);
  // Ground
  c.fillStyle = '#e8d3ac'; c.fillRect(0, 324, 560, 116);
  for (let i = 0; i < 40; i++) {
    ell(c, rnd(i * 7 + 3) * 560, 332 + rnd(i * 7 + 4) * 100, 16, 5, 'rgba(190,155,105,0.5)');
  }
  // Stalls
  const stall = (x, awnA, awnB, goods) => {
    rr(c, x, 330, 150, 12, 3, '#8a5a3b');
    rr(c, x + 6, 342, 12, 62, 3, '#6e452b'); rr(c, x + 132, 342, 12, 62, 3, '#6e452b');
    rr(c, x + 4, 386, 142, 20, 3, '#a06c3e');
    for (let i = 0; i < 6; i++) {
      poly(c, [[x - 8 + i * 28, 296], [x + 20 + i * 28, 296], [x + 26 + i * 28, 330], [x - 2 + i * 28, 330]],
        i % 2 ? awnB : awnA);
    }
    line(c, x + 4, 296, x + 4, 404, '#6e452b', 5);
    line(c, x + 146, 296, x + 146, 404, '#6e452b', 5);
    goods();
  };
  // Left stall: fruit (difference: apple pile colour)
  stall(22, '#e63946', '#fdf6e9', () => {
    const pile = (cx, col) => {
      [[-18, 0], [0, 0], [18, 0], [-9, -13], [9, -13], [0, -25]].forEach(([dx, dy]) => {
        circ(c, cx + dx, 322 + dy, 10, col);
        line(c, cx + dx, 314 + dy, cx + dx + 3, 307 + dy, '#5b3a29', 2);
      });
    };
    pile(58, v ? '#8ac926' : '#e63946');
    pile(112, '#f4a259');
    pile(152, '#ffd93d');
  });
  // Middle stall: bread and jars
  stall(205, v ? '#f4a259' : '#2a9d8f', '#fdf6e9', () => {
    [232, 262, 292].forEach((x) => { ell(c, x, 318, 17, 10, '#e0a458'); line(c, x - 8, 312, x - 2, 318, '#b57e4e', 2.4); line(c, x + 2, 312, x + 8, 318, '#b57e4e', 2.4); });
    [322, 342].forEach((x, i) => { rr(c, x - 9, 300, 18, 26, 4, i ? '#fb7185' : '#ffd93d'); rr(c, x - 10, 294, 20, 8, 3, '#8a5a3b'); });
  });
  // Right stall: flowers (difference: hanging lantern missing)
  stall(388, '#7d4f8c', '#fdf6e9', () => {
    [420, 456, 492].forEach((x, i) => {
      poly(c, [[x - 13, 326], [x + 13, 326], [x + 9, 296], [x - 9, 296]], '#38618c');
      flower(c, x - 8, 300, 1, ['#fb7185', '#ffd93d', '#e63946'][i]);
      flower(c, x + 8, 302, 0.9, ['#e63946', '#fb7185', '#f4a259'][i]);
      flower(c, x, 296, 1.05, ['#f4a259', '#e63946', '#fb7185'][i]);
    });
  });
  lantern(c, 196, 268, 1, '#e63946');
  if (!v) lantern(c, 368, 268, 1, '#ffd93d');
  lantern(c, 540, 262, 0.9, '#2a9d8f');
  // Shop sign (difference: sun / moon symbol)
  rr(c, 140, 238, 52, 40, 5, '#38618c');
  rr(c, 145, 243, 42, 30, 4, '#fdf6e9');
  if (v) {
    circ(c, 166, 258, 10, '#ffd93d'); circ(c, 172, 254, 8.5, '#fdf6e9');
    star(c, 152, 250, 4, '#4361ee');
  } else {
    circ(c, 166, 258, 9, '#ffd93d');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(c, 166 + Math.cos(a) * 12, 258 + Math.sin(a) * 12, 166 + Math.cos(a) * 16, 258 + Math.sin(a) * 16, '#f4a259', 2.6);
    }
  }
  // Cat on a crate (difference: cat present / absent)
  rr(c, 486, 398, 46, 34, 3, '#c68b59');
  line(c, 486, 398, 532, 432, '#a06c3e', 4); line(c, 532, 398, 486, 432, '#a06c3e', 4);
  if (!v) {
    ell(c, 508, 388, 17, 12, '#f4a259');
    circ(c, 524, 378, 10, '#f4a259');
    tri(c, 517, 372, 519, 361, 524, 370, '#f4a259');
    tri(c, 526, 370, 532, 361, 533, 373, '#f4a259');
    circ(c, 521, 377, 1.8, '#22304d'); circ(c, 529, 377, 1.8, '#22304d');
    c.beginPath(); c.arc(490, 384, 12, Math.PI * 0.9, Math.PI * 1.9);
    c.strokeStyle = '#f4a259'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke();
    line(c, 500, 380, 500, 394, '#d97f36', 3); line(c, 510, 379, 510, 395, '#d97f36', 3);
  }
  // Crates and sacks in front
  rr(c, 30, 404, 42, 30, 3, '#b57e4e'); line(c, 30, 404, 72, 434, '#96683c', 3.4); line(c, 72, 404, 30, 434, '#96683c', 3.4);
  ell(c, 248, 418, 22, 16, '#d9b380'); ell(c, 286, 422, 18, 13, '#c8a26e');
  circ(c, 248, 404, 7, '#b57e4e');
}

/* ------------------------------------------------------------------ */
/* 3. Garden Cottage — 9 differences                                   */
/* ------------------------------------------------------------------ */
function drawGarden(c, v, t) {
  c.fillStyle = vgrad(c, 0, 280, [[0, '#79c7ec'], [0.7, '#cdeffd'], [1, '#eafbe7']]);
  c.fillRect(0, 0, 560, 440);
  circ(c, 500, 54, 46, 'rgba(255,217,61,0.35)'); circ(c, 500, 54, 29, '#ffd93d');
  cloud(c, 120 + Math.sin(t * 0.1) * 6, 48, 0.95);
  cloud(c, 330, 36, 0.7);
  bird(c, 250, 84, 0.85); bird(c, 292, 66, 0.7);
  // Rolling hills and lawn
  ell(c, 90, 300, 260, 90, '#8fd07a');
  ell(c, 480, 310, 260, 96, '#7cc46a');
  c.fillStyle = vgrad(c, 300, 440, [[0, '#69b857'], [1, '#4c9440']]);
  c.fillRect(0, 322, 560, 118);
  for (let i = 0; i < 70; i++) {
    const x = rnd(i * 5 + 1) * 560, y = 330 + rnd(i * 5 + 2) * 104;
    line(c, x, y, x + 3, y - 7, 'rgba(30,90,40,0.45)', 2);
  }
  // Cottage
  rr(c, 96, 188, 172, 128, 5, '#fdf3dc');
  for (let y = 204; y < 312; y += 18) line(c, 100, y, 264, y, 'rgba(190,160,110,0.35)', 2);
  tri(c, 82, 194, 282, 194, 182, 108, '#b5523c');
  tri(c, 104, 192, 260, 192, 182, 122, '#c9644c');
  // Chimney (difference: smoke rings present / absent)
  rr(c, 226, 104, 26, 52, 3, '#9a6a5a');
  rr(c, 222, 98, 34, 12, 3, '#7d5447');
  if (!v) {
    const puff = (x, y, r, a) => circ(c, x, y, r, `rgba(255,255,255,${a})`);
    puff(240, 82, 11, 0.85); puff(252, 62, 15, 0.7); puff(268, 40, 19, 0.5);
  }
  // Round attic window (difference: curtain colour)
  circ(c, 182, 162, 21, '#fff7e6');
  circ(c, 182, 162, 17, v ? '#fb7185' : '#7fb3d5');
  line(c, 182, 145, 182, 179, '#fff7e6', 3.4); line(c, 165, 162, 199, 162, '#fff7e6', 3.4);
  windowPane(c, 116, 222, 34, 42, false);
  windowPane(c, 216, 222, 34, 42, true);
  // Door with wreath
  rr(c, 166, 240, 40, 76, 16, '#2e7d6b');
  circ(c, 186, 266, 12, 'rgba(0,0,0,0)'); c.beginPath(); c.arc(186, 266, 12, 0, Math.PI * 2);
  c.strokeStyle = '#2e7d4f'; c.lineWidth = 6; c.stroke();
  circ(c, 178, 258, 3.4, '#e63946'); circ(c, 194, 258, 3.4, '#e63946'); circ(c, 186, 278, 3.4, '#ffd93d');
  circ(c, 198, 284, 3.6, '#ffd93d');
  // Flower boxes and bushes
  rr(c, 112, 268, 42, 11, 3, '#8a5a3b'); rr(c, 212, 268, 42, 11, 3, '#8a5a3b');
  flower(c, 122, 270, 0.8, '#fb7185'); flower(c, 134, 272, 0.75, '#ffd93d'); flower(c, 146, 270, 0.8, '#e63946');
  flower(c, 222, 270, 0.8, '#f4a259'); flower(c, 234, 272, 0.75, '#fb7185'); flower(c, 246, 270, 0.8, '#ffd93d');
  ell(c, 96, 316, 34, 18, '#3e8e4f'); ell(c, 272, 318, 36, 18, '#357f45');
  // Big apple tree (difference: one big red apple / green)
  poly(c, [[438, 330], [452, 330], [448, 252], [442, 252]], '#7a4a35');
  line(c, 445, 272, 408, 238, '#7a4a35', 9); line(c, 446, 262, 486, 232, '#7a4a35', 9);
  circ(c, 445, 196, 66, '#3e8e4f'); circ(c, 392, 226, 44, '#357f45'); circ(c, 498, 226, 46, '#459a57');
  circ(c, 418, 160, 40, '#4da862'); circ(c, 478, 164, 38, '#3e8e4f');
  const apples = [[404, 196], [438, 172], [472, 196], [420, 232], [492, 238], [452, 214], [388, 238], [500, 200]];
  apples.forEach(([x, y], i) => {
    const col = i === 5 ? (v ? '#8ac926' : '#e63946') : '#e63946';
    const r = i === 5 ? 10 : 7.5;
    circ(c, x, y, r, col);
    ell(c, x + 4, y - r - 2, 5, 3, '#2e7d4f', -0.5);
  });
  // Tree swing (difference: swing seat colour)
  line(c, 408, 238, 398, 306, '#8a6a45', 3); line(c, 424, 246, 418, 306, '#8a6a45', 3);
  rr(c, 390, 306, 38, 9, 3, v ? '#4361ee' : '#e07a5f');
  // Picket fence (difference: one picket missing)
  for (let x = 8; x < 540; x += 34) {
    if (x > 280 && x < 330) continue; // garden gate gap
    if (v && x === 450) continue;
    poly(c, [[x, 348], [x + 16, 348], [x + 16, 316], [x + 8, 306], [x, 316]], '#fdf6e9');
  }
  line(c, 0, 330, 282, 330, '#e8dcc2', 6); line(c, 330, 330, 560, 330, '#e8dcc2', 6);
  // Stone path
  [[186, 332, 26], [182, 360, 32], [190, 392, 40], [184, 426, 48]].forEach(([x, y, w]) =>
    ell(c, x, y, w, 11, '#cfc4ae'));
  // Pond with duck (difference: second duckling present / absent)
  ell(c, 442, 398, 104, 34, '#5db9d6');
  ell(c, 442, 394, 92, 27, '#79cbe4');
  for (let i = 0; i < 8; i++) {
    const x = 380 + rnd(i * 3) * 120, y = 384 + rnd(i * 3 + 1) * 26;
    line(c, x, y, x + 16, y, 'rgba(255,255,255,0.55)', 2.2);
  }
  const duck = (x, y, s) => {
    ell(c, x, y, 17 * s, 11 * s, '#ffffff');
    circ(c, x + 14 * s, y - 9 * s, 8 * s, '#ffffff');
    tri(c, x + 20 * s, y - 10 * s, x + 30 * s, y - 7 * s, x + 20 * s, y - 5 * s, '#f4a259');
    circ(c, x + 16 * s, y - 11 * s, 1.7 * s, '#22304d');
    tri(c, x - 16 * s, y - 3 * s, x - 24 * s, y - 10 * s, x - 12 * s, y + 3 * s, '#eef2f5');
  };
  duck(424, 392, 1);
  duck(462, 404, 0.55);
  if (!v) duck(490, 390, 0.55);
  // Reeds, lily pads
  [356, 368, 522].forEach((x) => {
    line(c, x, 404, x - 4, 366, '#2e7d4f', 4); line(c, x + 8, 404, x + 12, 372, '#357f45', 4);
    ell(c, x - 5, 362, 4, 10, '#8a5a3b');
  });
  ell(c, 392, 410, 15, 6, '#3e8e4f'); flower(c, 392, 412, 0.7, '#fb7185');
  // Sunflowers (difference: tall sunflower head colour)
  const sunflower = (x, y, s, petal) => {
    line(c, x, y, x, y - 52 * s, '#2e7d4f', 4.4 * s);
    ell(c, x - 10 * s, y - 26 * s, 10 * s, 5 * s, '#3e8e4f', -0.6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ell(c, x + Math.cos(a) * 15 * s, y - 62 * s + Math.sin(a) * 15 * s, 9 * s, 4.6 * s, petal, a);
    }
    circ(c, x, y - 62 * s, 11 * s, '#7a4a21');
    circ(c, x - 4 * s, y - 65 * s, 1.8 * s, '#5e3a17'); circ(c, x + 4 * s, y - 60 * s, 1.8 * s, '#5e3a17');
  };
  sunflower(52, 404, 1, '#ffd93d');
  sunflower(84, 412, 0.8, v ? '#fb7185' : '#ffd93d');
  // Beehive and watering can
  ell(c, 318, 300, 20, 24, '#f4c542');
  [286, 296, 306, 316].forEach((y) => line(c, 300, y, 336, y, '#d9a62e', 3.4));
  circ(c, 318, 308, 5, '#7a4a21');
  line(c, 318, 276, 318, 258, '#8a6a45', 3);
  // Butterfly (difference: present / absent)
  if (!v) {
    const bx = 300 + Math.sin(t * 1.7) * 5, by = 168 + Math.cos(t * 2.3) * 4;
    ell(c, bx - 11, by - 5, 12, 8, '#b388eb', -0.6);
    ell(c, bx + 11, by - 5, 12, 8, '#b388eb', 0.6);
    ell(c, bx - 9, by + 7, 9, 6, '#fb7185', 0.5);
    ell(c, bx + 9, by + 7, 9, 6, '#fb7185', -0.5);
    ell(c, bx, by, 3.4, 11, '#33415e');
    line(c, bx, by - 10, bx - 8, by - 20, '#33415e', 2);
    line(c, bx, by - 10, bx + 8, by - 20, '#33415e', 2);
  }
  // Flower beds
  const bed = (cx, cy, cols) => {
    ell(c, cx, cy + 8, 52, 13, '#7a4a35');
    cols.forEach((col, i) => flower(c, cx - 36 + i * 18, cy + 8, 0.95, col));
  };
  bed(66, 428, ['#fb7185', '#ffd93d', '#e63946', '#f4a259', '#fb7185']);
  bed(300, 430, ['#e63946', '#fb7185', '#ffd93d', '#e63946', '#fb7185']);
  // Mushrooms by the path (difference: extra mushroom)
  const shroom = (x, y, s) => {
    rr(c, x - 4 * s, y - 10 * s, 8 * s, 12 * s, 3, '#fdf6e9');
    c.beginPath(); c.arc(x, y - 9 * s, 12 * s, Math.PI, 0); c.fillStyle = '#e63946'; c.fill();
    circ(c, x - 5 * s, y - 15 * s, 2.4 * s, '#fff'); circ(c, x + 5 * s, y - 18 * s, 2 * s, '#fff');
  };
  shroom(238, 398, 1);
  if (v) shroom(262, 406, 0.8);
  // Watering can
  rr(c, 128, 382, 30, 24, 5, '#2a9d8f');
  poly(c, [[128, 390], [106, 376], [102, 384], [128, 400]], '#238276');
  c.beginPath(); c.arc(143, 382, 13, Math.PI, 0); c.strokeStyle = '#238276'; c.lineWidth = 5; c.stroke();
}

/* ------------------------------------------------------------------ */
/* 4. Starlight Camp — 10 differences                                  */
/* ------------------------------------------------------------------ */
function drawNight(c, v, t) {
  c.fillStyle = vgrad(c, 0, 320, [[0, '#101a38'], [0.6, '#1d2c56'], [1, '#33477c']]);
  c.fillRect(0, 0, 560, 440);
  for (let i = 0; i < 110; i++) {
    const x = rnd(i * 11 + 1) * 560, y = rnd(i * 11 + 2) * 250;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i * 2.1));
    circ(c, x, y, rnd(i * 11 + 3) * 1.7 + 0.6, `rgba(255,244,200,${tw})`);
  }
  // Constellation (difference: one star missing)
  const con = [[356, 62], [392, 44], [428, 66], [452, 40], [486, 58]];
  for (let i = 0; i < con.length - 1; i++) {
    if (v && i >= 2) continue;
    line(c, con[i][0], con[i][1], con[i + 1][0], con[i + 1][1], 'rgba(190,215,255,0.55)', 1.8);
  }
  con.forEach(([x, y], i) => { if (!(v && i === 3)) star(c, x, y, 6.5); });
  // Moon (difference: full / crescent)
  circ(c, 82, 70, 52, 'rgba(255,240,190,0.16)');
  circ(c, 82, 70, 34, '#fdf0c0');
  if (v) circ(c, 100, 60, 30, '#16224a');
  else {
    circ(c, 70, 60, 7, '#ecd9a0'); circ(c, 94, 82, 5.4, '#ecd9a0'); circ(c, 66, 86, 4.4, '#ecd9a0');
  }
  cloud(c, 210 + Math.sin(t * 0.08) * 7, 58, 0.8, 'rgba(70,90,150,0.55)');
  cloud(c, 480, 118, 0.65, 'rgba(70,90,150,0.45)');
  // Shooting star (difference: present / absent)
  if (!v) {
    line(c, 238, 118, 292, 88, 'rgba(255,255,255,0.9)', 3.4);
    line(c, 252, 126, 292, 88, 'rgba(190,215,255,0.5)', 6);
    star(c, 294, 87, 7, '#ffffff');
  }
  // Mountains and forest silhouette
  poly(c, [[0, 300], [90, 196], [168, 268], [250, 186], [340, 276], [430, 204], [560, 292], [560, 330], [0, 330]], '#24365f');
  poly(c, [[78, 212], [90, 196], [104, 214], [94, 220], [86, 214]], '#dfeaf7');
  poly(c, [[238, 202], [250, 186], [264, 204], [254, 210], [246, 204]], '#dfeaf7');
  c.fillStyle = vgrad(c, 316, 440, [[0, '#2c4a3e'], [1, '#1d352b']]);
  c.fillRect(0, 316, 560, 124);
  pine(c, 26, 356, 1.25, '#173d2e'); pine(c, 66, 344, 0.95, '#1b4734');
  pine(c, 520, 352, 1.3, '#173d2e'); pine(c, 478, 340, 0.9, '#1b4734');
  pine(c, 300, 338, 0.8, '#1b4734'); pine(c, 340, 344, 0.65, '#173d2e');
  // Tent (difference: stripe colour)
  poly(c, [[66, 402], [196, 402], [131, 296]], '#e07a5f');
  poly(c, [[66, 402], [131, 402], [131, 296]], '#d96c4f');
  poly(c, [[104, 402], [158, 402], [131, 330]], '#5b3226');
  poly(c, [[114, 402], [148, 402], [131, 344]], '#ffd9a0');
  line(c, 88, 368, 174, 368, v ? '#4361ee' : '#ffd93d', 9);
  line(c, 131, 296, 131, 282, '#8a6a45', 3.4);
  poly(c, [[131, 282], [152, 287], [131, 293]], '#fb7185');
  line(c, 66, 402, 44, 420, '#c9b18a', 2.4); line(c, 196, 402, 220, 420, '#c9b18a', 2.4);
  // String lights between two pines (difference: one bulb dark)
  const bulbCols = ['#ffd93d', '#fb7185', '#7bf1d3', '#f4a259', '#b388eb'];
  c.beginPath(); c.moveTo(196, 300);
  c.quadraticCurveTo(330, 348, 470, 296);
  c.strokeStyle = '#0f1c30'; c.lineWidth = 2.4; c.stroke();
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const x = (1 - u) * (1 - u) * 196 + 2 * (1 - u) * u * 330 + u * u * 470;
    const y = (1 - u) * (1 - u) * 300 + 2 * (1 - u) * u * 348 + u * u * 296;
    const dark = v && i === 6;
    if (!dark) circ(c, x, y + 9, 13, 'rgba(255,205,110,0.30)');
    line(c, x, y, x, y + 5, '#0f1c30', 2.4);
    circ(c, x, y + 10, 6, dark ? '#3a4a6b' : bulbCols[i % bulbCols.length]);
  }
  // Campfire (difference: flame size)
  ell(c, 322, 420, 86, 17, 'rgba(255,150,60,0.20)');
  const flick = Math.sin(t * 9) * 2.2;
  const fh = v ? 30 : 52;
  poly(c, [[322, 414 - fh - flick], [300, 408], [312, 420], [332, 420], [344, 408]], '#f4842c');
  poly(c, [[322, 414 - fh * 0.68 - flick], [308, 410], [316, 420], [330, 420], [336, 410]], '#ffb703');
  poly(c, [[322, 414 - fh * 0.4], [314, 412], [318, 420], [328, 420], [330, 412]], '#ffe9a3');
  line(c, 292, 424, 352, 414, '#6e452b', 9); line(c, 352, 424, 292, 414, '#7d5434', 9);
  [282, 300, 322, 344, 362].forEach((x) => ell(c, x, 428, 13, 8, '#5a6b82'));
  for (let i = 0; i < 10; i++) {
    const sx = 306 + rnd(i * 13) * 34, sy = 400 - ((t * 26 + i * 17) % 56);
    circ(c, sx + Math.sin(t * 3 + i) * 4, sy, 2, 'rgba(255,190,90,0.9)');
  }
  // Logs to sit on, mug and marshmallow stick
  rr(c, 228, 414, 64, 17, 8, '#7d5434'); circ(c, 232, 422, 8, '#c8a26e');
  rr(c, 368, 414, 60, 17, 8, '#7d5434'); circ(c, 424, 422, 8, '#c8a26e');
  rr(c, 246, 396, 15, 17, 3, '#4361ee'); line(c, 261, 400, 268, 404, '#4361ee', 3.4);
  line(c, 376, 408, 340, 384, '#8a6a45', 3.4);
  rr(c, 330, 372, 17, 15, 6, '#fff6ec'); ell(c, 338, 386, 8, 4, '#e8c39a');
  // Owl on a branch (difference: eyes open / asleep)
  line(c, 452, 262, 540, 246, '#4a3226', 8);
  ell(c, 502, 226, 20, 25, '#8a6a9e');
  ell(c, 502, 234, 13, 16, '#cdb4dd');
  tri(c, 486, 208, 490, 194, 498, 206, '#8a6a9e');
  tri(c, 518, 208, 514, 194, 506, 206, '#8a6a9e');
  if (v) {
    line(c, 490, 222, 498, 222, '#22304d', 3); line(c, 506, 222, 514, 222, '#22304d', 3);
  } else {
    circ(c, 494, 221, 6.4, '#fff'); circ(c, 510, 221, 6.4, '#fff');
    circ(c, 494, 221, 3.2, '#22304d'); circ(c, 510, 221, 3.2, '#22304d');
  }
  tri(c, 498, 228, 506, 228, 502, 234, '#f4a259');
  line(c, 494, 250, 494, 256, '#f4a259', 3); line(c, 510, 250, 510, 256, '#f4a259', 3);
  // Fox by the fire (difference: tail tip colour)
  ell(c, 452, 408, 30, 17, '#e07a3f');
  circ(c, 482, 394, 15, '#e07a3f');
  tri(c, 472, 384, 474, 368, 482, 382, '#e07a3f');
  tri(c, 488, 382, 496, 368, 497, 385, '#e07a3f');
  poly(c, [[492, 400], [508, 404], [492, 410]], '#fdf6e9');
  circ(c, 486, 392, 2.4, '#22304d');
  ell(c, 420, 402, 20, 11, '#e07a3f', -0.5);
  ell(c, 405, 394, 10, 7, v ? '#33415e' : '#fdf6e9', -0.5);
  line(c, 438, 420, 438, 434, '#c9642f', 7); line(c, 468, 420, 468, 434, '#c9642f', 7);
  // Signpost (difference: arrow direction)
  rr(c, 36, 356, 9, 66, 3, '#6e452b');
  if (v) poly(c, [[20, 362], [66, 362], [78, 371], [66, 380], [20, 380]], '#a06c3e');
  else poly(c, [[62, 362], [16, 362], [4, 371], [16, 380], [62, 380]], '#a06c3e');
  star(c, 41, 371, 6, '#ffd93d');
  // Lantern on the ground (difference: lit / unlit)
  lantern(c, 214, 392, 1.05, v ? '#5a6b82' : '#ffb703', !v);
  // Backpack
  rr(c, 150, 398, 34, 38, 10, '#2a9d8f');
  rr(c, 158, 412, 18, 18, 5, '#238276');
  c.beginPath(); c.arc(167, 400, 11, Math.PI, 0); c.strokeStyle = '#238276'; c.lineWidth = 5; c.stroke();
}

/** The four pictures, in play order, with every difference spot. */
export const SCENES = [
  {
    id: 'harbor', name: 'Harbor Dawn', sub: 'Picture 1 of 4 · a sleepy port wakes up',
    draw: drawHarbor,
    diffs: [
      { x: 472, y: 66, r: 44, label: 'the sun' },
      { x: 300, y: 118, r: 30, label: 'a gull' },
      { x: 159, y: 219, r: 30, label: 'a lit window' },
      { x: 237, y: 130, r: 30, label: 'the house flag' },
      { x: 80, y: 124, r: 38, label: 'the lighthouse lamp' },
      { x: 360, y: 272, r: 46, label: 'the big sail' },
      { x: 512, y: 306, r: 30, label: 'the buoy' },
      { x: 458, y: 382, r: 32, label: 'a barrel' },
    ],
  },
  {
    id: 'market', name: 'Market Morning', sub: 'Picture 2 of 4 · stalls, bunting and one cat',
    draw: drawMarket,
    diffs: [
      { x: 281, y: 138, r: 40, label: 'the clock' },
      { x: 166, y: 258, r: 36, label: 'the shop sign' },
      { x: 58, y: 306, r: 42, label: 'the apples' },
      { x: 280, y: 313, r: 48, label: 'the middle awning' },
      { x: 368, y: 268, r: 34, label: 'a lantern' },
      { x: 468, y: 244, r: 34, label: 'the flower box' },
      { x: 508, y: 382, r: 40, label: 'the cat' },
      { x: 150, y: 168, r: 34, label: 'a bunting flag' },
    ],
  },
  {
    id: 'garden', name: 'Garden Cottage', sub: 'Picture 3 of 4 · apples, a duck and a swing',
    draw: drawGarden,
    diffs: [
      { x: 252, y: 58, r: 42, label: 'chimney smoke' },
      { x: 182, y: 162, r: 34, label: 'the round window' },
      { x: 300, y: 168, r: 38, label: 'the butterfly' },
      { x: 452, y: 214, r: 34, label: 'one apple' },
      { x: 409, y: 308, r: 36, label: 'the swing seat' },
      { x: 458, y: 330, r: 32, label: 'a fence picket' },
      { x: 490, y: 390, r: 34, label: 'a duckling' },
      { x: 84, y: 362, r: 40, label: 'a sunflower' },
      { x: 250, y: 396, r: 36, label: 'a mushroom' },
    ],
  },
  {
    id: 'night', name: 'Starlight Camp', sub: 'Picture 4 of 4 · the trickiest, by firelight',
    draw: drawNight,
    diffs: [
      { x: 82, y: 70, r: 46, label: 'the moon' },
      { x: 452, y: 40, r: 34, label: 'a constellation star' },
      { x: 266, y: 102, r: 42, label: 'a shooting star' },
      { x: 131, y: 368, r: 48, label: 'the tent stripe' },
      { x: 398, y: 330, r: 34, label: 'a string-light bulb' },
      { x: 322, y: 392, r: 44, label: 'the campfire' },
      { x: 502, y: 222, r: 40, label: 'the owl' },
      { x: 412, y: 398, r: 36, label: "the fox's tail" },
      { x: 41, y: 371, r: 38, label: 'the signpost' },
      { x: 214, y: 392, r: 36, label: 'the lantern' },
    ],
  },
];
