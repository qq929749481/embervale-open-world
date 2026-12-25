'use strict';
/* Embervale — an original tiny open-world game.
   Explore a hand-seeded valley on foot or by ember-cart, follow the
   festival quest chain across five landmarks, gather ember shards,
   meet the villagers, and light the Lantern Festival. No assets,
   no network: everything is drawn and synthesised in code. */
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 720;
const WORLD = { w: 4800, h: 3600 };
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = parseInt(params.get('seed') || '7', 10) || 7;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function rr(a, b) { return a + rnd() * (b - a); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------- landmarks ---------- */
const PLACES = [
  { id: 'town', name: 'Ember Town', x: 900, y: 2500, color: '#ffb454' },
  { id: 'mill', name: 'Windmill Hill', x: 1500, y: 900, color: '#ffe9a8' },
  { id: 'lake', name: 'Mirror Lake', x: 3200, y: 1500, color: '#7fd4ff' },
  { id: 'falls', name: 'Singing Falls', x: 3900, y: 650, color: '#a8ecff' },
  { id: 'grove', name: 'Old Grove', x: 2400, y: 2900, color: '#9fe870' },
  { id: 'light', name: 'Lantern Lighthouse', x: 4300, y: 2900, color: '#ff8a7a' },
  { id: 'farm', name: 'Sunfield Farm', x: 700, y: 1200, color: '#ffd76a' },
];
const place = id => PLACES.find(p => p.id === id);

/* river: a smooth polyline from the falls to the lake to the sea corner */
const RIVER = [[3900, 420], [3720, 900], [3450, 1250], [3200, 1500], [3450, 2050], [3900, 2500], [4300, 3050], [4750, 3500]];
function riverDist(x, y) {
  let best = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)));
  }
  return best;
}
/* roads connect the landmarks */
const ROADS = [['town', 'farm'], ['farm', 'mill'], ['mill', 'lake'], ['lake', 'falls'],
  ['town', 'grove'], ['grove', 'light'], ['lake', 'light'], ['mill', 'grove']];
function roadDist(x, y) {
  let best = 1e9;
  for (const [a, b] of ROADS) {
    const A = place(a), B = place(b);
    const mx = (A.x + B.x) / 2 + Math.sin(A.x * 0.01 + B.y) * 160;
    const my = (A.y + B.y) / 2 + Math.cos(B.x * 0.01 + A.y) * 160;
    for (let t = 0; t <= 1; t += 0.05) {
      const px = (1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * mx + t * t * B.x;
      const py = (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * my + t * t * B.y;
      best = Math.min(best, Math.hypot(x - px, y - py));
    }
  }
  return best;
}

/* ---------- world dressing (seeded, deterministic) ---------- */
const trees = [], rocks = [], flowers = [], houses = [], lamps = [];
for (let i = 0; i < 900; i++) {
  const x = rr(60, WORLD.w - 60), y = rr(60, WORLD.h - 60);
  if (riverDist(x, y) < 120 || roadDist(x, y) < 70) continue;
  if (PLACES.some(p => Math.hypot(x - p.x, y - p.y) < 260)) continue;
  trees.push({ x, y, s: rr(0.7, 1.5), hue: rr(-14, 18), pine: rnd() < 0.45 });
}
for (let i = 0; i < 160; i++) rocks.push({ x: rr(40, WORLD.w - 40), y: rr(40, WORLD.h - 40), s: rr(6, 22) });
for (let i = 0; i < 700; i++) {
  const x = rr(30, WORLD.w - 30), y = rr(30, WORLD.h - 30);
  if (riverDist(x, y) < 90) continue;
  flowers.push({ x, y, c: ['#ffd1e8', '#fff3a6', '#c3b2ff', '#ffffff'][i % 4] });
}
const ROOFS = ['#c65b4e', '#b07a45', '#7a9e7e', '#5b7fa6', '#a65b8f'];
for (const p of PLACES) {
  const n = p.id === 'town' ? 12 : p.id === 'farm' ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rr(-0.3, 0.3), d = rr(120, 300);
    houses.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * 0.8, w: rr(64, 104), h: rr(52, 80), roof: ROOFS[i % ROOFS.length], town: p.id });
  }
  for (let i = 0; i < 6; i++) lamps.push({ x: p.x + rr(-320, 320), y: p.y + rr(-240, 240) });
}
const sheep = [];
for (let i = 0; i < 26; i++) sheep.push({ x: 700 + rr(-420, 420), y: 1200 + rr(-320, 320), a: rr(0, 6.28), t: rr(0, 9) });

/* ---------- people ---------- */
const NPC_DEFS = [
  { name: 'Elder Mara', home: 'town', color: '#8e5bd6', line: 'The festival lanterns need ember shards, dear.' },
  { name: 'Baker Tobin', home: 'town', color: '#d68a5b', line: 'Fresh ember-buns! Mind the cart, it bites.' },
  { name: 'Fisher Wren', home: 'lake', color: '#5b8fd6', line: 'Mirror Lake shows you who you were yesterday.' },
  { name: 'Miller Pip', home: 'mill', color: '#d6c25b', line: 'Windmill turns, grain becomes gold. Almost.' },
  { name: 'Keeper Sol', home: 'light', color: '#d65b5b', line: 'A lit lighthouse is a promise kept.' },
  { name: 'Gardener Ivy', home: 'grove', color: '#5bd67a', line: 'The Old Grove remembers every footstep.' },
  { name: 'Farmer June', home: 'farm', color: '#d65ba8', line: 'Sheep counted: twenty-six. Again. Always.' },
];
const npcs = NPC_DEFS.map(d => {
  const p = place(d.home);
  return { ...d, x: p.x + rr(-140, 140), y: p.y + rr(-110, 110), a: rr(0, 6.28), t: rr(0, 9), phase: rr(0, 6.28) };
});

/* ---------- quest chain ---------- */
const QUESTS = [
  { text: 'Talk to Elder Mara in Ember Town', target: () => npcs[0], kind: 'talk' },
  { text: 'Gather 5 ember shards around the valley', target: null, kind: 'gather' },
  { text: 'Bring the shards to Keeper Sol at the Lantern Lighthouse', target: () => npcs[4], kind: 'talk' },
  { text: 'Fetch festival grain from Miller Pip at Windmill Hill', target: () => npcs[3], kind: 'talk' },
  { text: 'Return to Ember Town and light the Lantern Festival', target: () => place('town'), kind: 'place' },
];
let shards = [];
function scatterShards() {
  shards = [];
  const spots = [[1500, 900], [3200, 1500], [3900, 650], [2400, 2900], [700, 1200], [4300, 2900], [2400, 1800]];
  for (const [x, y] of spots) shards.push({ x: x + rr(-260, 260), y: y + rr(-200, 200), got: false, phase: rr(0, 6.28) });
}
scatterShards();

/* ---------- state ---------- */
const S = {
  mode: 'title', // title | play | done
  quest: 0, shardCount: 0, time: 0, dayT: 0.32, started: 0, finished: 0,
  toast: '', toastT: 0, dialog: '', dialogT: 0, mapOpen: false,
  particles: [], discovered: new Set(['town']),
};
const player = { x: 900, y: 2620, vx: 0, vy: 0, a: -Math.PI / 2, walk: 0, inCart: false, color: '#ffcf5c' };
const cart = { x: 1010, y: 2620, a: 0, speed: 0 };
const cam = { x: player.x, y: player.y };
const keys = {};
let mouse = { x: W / 2, y: H / 2, down: false };
let waypoint = null;

/* ---------- sound (synthesised, optional) ---------- */
let AC = null;
function beep(freq, dur, type, vol) {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.06, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
  } catch (e) { /* silent */ }
}
const sfx = {
  pickup() { beep(880, 0.18, 'sine', 0.07); setTimeout(() => beep(1320, 0.22, 'sine', 0.06), 90); },
  quest() { [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.07), i * 120)); },
  talk() { beep(440, 0.12, 'triangle', 0.05); },
  cart() { beep(160, 0.25, 'sawtooth', 0.03); },
  win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.4, 'triangle', 0.08), i * 160)); },
};

/* ---------- input ---------- */
addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  if (S.mode === 'title' && (e.key === 'Enter' || e.key === ' ')) startGame();
  else if (S.mode === 'done' && e.key === 'Enter') location.reload();
  else if (S.mode === 'play') {
    if (e.key.toLowerCase() === 'e') tryInteract();
    if (e.key.toLowerCase() === 'm') S.mapOpen = !S.mapOpen;
  }
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
cv.addEventListener('mousemove', e => {
  const r = cv.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * W / r.width;
  mouse.y = (e.clientY - r.top) * H / r.height;
});
cv.addEventListener('mousedown', e => {
  mouse.down = true;
  if (S.mode === 'title') { startGame(); return; }
  if (S.mode === 'play') {
    waypoint = { x: cam.x + mouse.x - W / 2, y: cam.y + mouse.y - H / 2 };
    burst(waypoint.x, waypoint.y, '#ffffff', 8);
    beep(660, 0.1, 'sine', 0.04);
  }
});
addEventListener('mouseup', () => { mouse.down = false; });

function startGame() {
  if (S.mode !== 'title') return;
  S.mode = 'play'; S.started = performance.now();
  toast('Welcome to Embervale! Follow the golden arrow.');
  sfx.quest();
}
function toast(t) { S.toast = t; S.toastT = 4.5; }
function say(t) { S.dialog = t; S.dialogT = 5; }
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, v = 40 + Math.random() * 130;
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.9, color, r: 2 + Math.random() * 3 });
  }
}

function nearestNpc() {
  let best = null, bd = 95;
  for (const n of npcs) { const d = dist(player, n); if (d < bd) { bd = d; best = n; } }
  return best;
}
function tryInteract() {
  if (player.inCart) {
    player.inCart = false;
    player.x = cart.x + Math.cos(cart.a + Math.PI / 2) * 46;
    player.y = cart.y + Math.sin(cart.a + Math.PI / 2) * 46;
    toast('You hop off the ember-cart.');
    return;
  }
  if (dist(player, cart) < 95) {
    player.inCart = true; sfx.cart();
    toast('Driving the ember-cart! WASD to drive, E to hop off.');
    return;
  }
  const n = nearestNpc();
  if (n) talkTo(n);
}
function talkTo(n) {
  sfx.talk();
  const q = QUESTS[S.quest];
  if (q && q.kind === 'talk' && q.target() === n) {
    advanceQuest(n.name + ': "' + questLine(S.quest) + '"');
  } else {
    say(n.name + ': "' + n.line + '"');
  }
}
function questLine(i) {
  return [
    'Ah, a willing pair of feet! Gather 5 ember shards scattered by the landmarks, then take them to Keeper Sol at the lighthouse.',
    '',
    'Shards! Splendid. The lanterns will glow again. Now fetch festival grain from Miller Pip on Windmill Hill — the cart is faster than feet.',
    'Grain for the festival, coming up. Take it home to Ember Town and light the lanterns!',
    '',
  ][i] || '';
}
function advanceQuest(msg) {
  if (msg) say(msg);
  S.quest++;
  sfx.quest();
  if (S.quest >= QUESTS.length) finishGame();
  else toast('Quest updated: ' + QUESTS[S.quest].text);
}
function finishGame() {
  S.mode = 'done'; S.finished = performance.now();
  sfx.win();
  for (let i = 0; i < 5; i++) {
    setTimeout(() => burst(player.x + rr(-260, 260), player.y + rr(-220, 60),
      ['#ffb454', '#ff8a7a', '#7fd4ff', '#9fe870', '#ffd1e8'][i], 42), i * 220);
  }
}

/* ---------- update ---------- */
function update(dt) {
  S.time += dt;
  S.dayT = (S.dayT + dt / 240) % 1; // a full day every 4 minutes
  if (S.toastT > 0) S.toastT -= dt;
  if (S.dialogT > 0) S.dialogT -= dt;
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt; }
  S.particles = S.particles.filter(p => p.life > 0);
  // villagers stroll around their home landmark
  for (const n of npcs) {
    n.t -= dt;
    if (n.t <= 0) { n.t = rr(2, 6); n.a = rr(0, 6.28); }
    const home = place(n.home);
    if (Math.hypot(n.x - home.x, n.y - home.y) > 300) n.a = Math.atan2(home.y - n.y, home.x - n.x);
    n.x += Math.cos(n.a) * 34 * dt; n.y += Math.sin(n.a) * 34 * dt;
  }
  for (const s of sheep) {
    s.t -= dt;
    if (s.t <= 0) { s.t = rr(2, 7); s.a = rr(0, 6.28); }
    if (Math.hypot(s.x - 700, s.y - 1200) > 520) s.a = Math.atan2(1200 - s.y, 700 - s.x);
    s.x += Math.cos(s.a) * 22 * dt; s.y += Math.sin(s.a) * 22 * dt;
  }
  if (S.mode !== 'play') { cam.x += (player.x - cam.x) * 0.05; cam.y += (player.y - cam.y) * 0.05; return; }

  let mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
  let my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
  if (player.inCart) {
    const accel = my !== 0 ? -my * 520 : 0;
    cart.speed += accel * dt;
    cart.speed *= Math.pow(0.35, dt);
    cart.speed = clamp(cart.speed, -260, 560);
    if (Math.abs(cart.speed) > 8) cart.a += mx * 1.9 * dt * Math.sign(cart.speed);
    cart.x = clamp(cart.x + Math.cos(cart.a) * cart.speed * dt, 50, WORLD.w - 50);
    cart.y = clamp(cart.y + Math.sin(cart.a) * cart.speed * dt, 50, WORLD.h - 50);
    player.x = cart.x; player.y = cart.y; player.a = cart.a;
    if (Math.abs(cart.speed) > 220 && Math.random() < 0.5)
      S.particles.push({ x: cart.x - Math.cos(cart.a) * 34, y: cart.y - Math.sin(cart.a) * 34, vx: rr(-20, 20), vy: rr(-40, -5), life: 0.6, color: '#ffb454', r: 3 });
  } else {
    if (mx === 0 && my === 0 && waypoint) {
      const d = dist(player, waypoint);
      if (d < 16) waypoint = null;
      else { mx = (waypoint.x - player.x) / d; my = (waypoint.y - player.y) / d; }
    } else if (mx !== 0 || my !== 0) waypoint = null;
    const len = Math.hypot(mx, my) || 1;
    let speed = keys['shift'] ? 345 : 225;
    if (riverDist(player.x, player.y) < 62) speed *= 0.45; // wading
    if (mx !== 0 || my !== 0) {
      player.x = clamp(player.x + mx / len * speed * dt, 40, WORLD.w - 40);
      player.y = clamp(player.y + my / len * speed * dt, 40, WORLD.h - 40);
      player.a = Math.atan2(my, mx);
      player.walk += dt * (keys['shift'] ? 13 : 9);
    }
  }
  cam.x += (player.x - cam.x) * Math.min(1, dt * 5);
  cam.y += (player.y - cam.y) * Math.min(1, dt * 5);

  // discover landmarks
  for (const p of PLACES) {
    if (!S.discovered.has(p.id) && dist(player, p) < 340) {
      S.discovered.add(p.id);
      toast('Discovered: ' + p.name + '  (' + S.discovered.size + '/' + PLACES.length + ')');
      sfx.pickup();
    }
  }
  // gather shards
  for (const sh of shards) {
    if (!sh.got && dist(player, sh) < 58) {
      sh.got = true; S.shardCount++;
      burst(sh.x, sh.y, '#ffb454', 26); sfx.pickup();
      toast('Ember shard ' + S.shardCount + ' / 5');
      if (S.quest === 1 && S.shardCount >= 5) advanceQuest('You hold five warm shards. To the lighthouse!');
    }
  }
  // final delivery
  if (S.quest === 4 && dist(player, place('town')) < 260) {
    advanceQuest('The lanterns rise over Ember Town...');
  }
}

/* ---------- drawing helpers ---------- */
function dayLight() { // 0 night .. 1 noon
  return clamp(Math.sin(S.dayT * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.62, 0.12, 1);
}
function shadow(x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,40,25,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size, color, align, weight) {
  ctx.font = (weight || 600) + ' ' + size + 'px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

function drawWorld() {
  const ox = W / 2 - cam.x, oy = H / 2 - cam.y;
  const view = { x0: cam.x - W / 2 - 160, y0: cam.y - H / 2 - 160, x1: cam.x + W / 2 + 160, y1: cam.y + H / 2 + 160 };
  const vis = o => o.x > view.x0 && o.x < view.x1 && o.y > view.y0 && o.y < view.y1;
  // meadow base with soft patchwork
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7fb85c'); g.addColorStop(1, '#5d9c48');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(ox, oy);
  for (let gx = Math.floor(view.x0 / 400) * 400; gx < view.x1; gx += 400) {
    for (let gy = Math.floor(view.y0 / 400) * 400; gy < view.y1; gy += 400) {
      const n = Math.sin(gx * 0.013 + gy * 0.017) * 0.5 + 0.5;
      ctx.fillStyle = 'rgba(' + (140 + n * 60) + ',' + (190 + n * 40) + ',90,0.16)';
      ctx.beginPath(); ctx.ellipse(gx + 200, gy + 200, 300, 210, n, 0, 6.29); ctx.fill();
    }
  }
  // sunfield wheat + grove moss tints
  ctx.fillStyle = 'rgba(240,205,105,0.35)';
  ctx.beginPath(); ctx.ellipse(700, 1200, 560, 400, 0.3, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(46,110,66,0.35)';
  ctx.beginPath(); ctx.ellipse(2400, 2900, 620, 440, -0.2, 0, 6.29); ctx.fill();
  // roads
  ctx.lineCap = 'round';
  for (const [a, b] of ROADS) {
    const A = place(a), B = place(b);
    const mx = (A.x + B.x) / 2 + Math.sin(A.x * 0.01 + B.y) * 160;
    const my = (A.y + B.y) / 2 + Math.cos(B.x * 0.01 + A.y) * 160;
    for (const [wdt, col] of [[46, '#c9a86a'], [36, '#dec084']]) {
      ctx.strokeStyle = col; ctx.lineWidth = wdt;
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo(mx, my, B.x, B.y); ctx.stroke();
    }
  }
  // river + lake
  ctx.strokeStyle = '#4fa8d8'; ctx.lineWidth = 118;
  ctx.beginPath(); ctx.moveTo(RIVER[0][0], RIVER[0][1]);
  for (let i = 1; i < RIVER.length - 1; i++) {
    const xc = (RIVER[i][0] + RIVER[i + 1][0]) / 2, yc = (RIVER[i][1] + RIVER[i + 1][1]) / 2;
    ctx.quadraticCurveTo(RIVER[i][0], RIVER[i][1], xc, yc);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,235,255,0.55)'; ctx.lineWidth = 30; ctx.stroke();
  const lg = ctx.createRadialGradient(3200, 1500, 60, 3200, 1500, 460);
  lg.addColorStop(0, '#8fd8f2'); lg.addColorStop(1, '#4fa8d8');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.ellipse(3200, 1500, 470, 340, 0.25, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const a = S.time * 0.25 + i * 0.9;
    ctx.beginPath();
    ctx.ellipse(3200 + Math.cos(a) * 220, 1500 + Math.sin(a) * 150, 66, 14, 0.2, 0, 6.29); ctx.stroke();
  }
  // falls
  ctx.fillStyle = '#9aa5ad';
  ctx.beginPath(); ctx.moveTo(3720, 640); ctx.lineTo(3900, 330); ctx.lineTo(4090, 640); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(220,245,255,0.9)';
  ctx.fillRect(3878, 400, 44, 250);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 9; i++) {
    const fx = 3860 + (i * 37) % 90, fy = 640 + Math.sin(S.time * 5 + i) * 8;
    ctx.beginPath(); ctx.ellipse(fx, fy, 26, 10, 0, 0, 6.29); ctx.fill();
  }
  // flowers & rocks
  for (const f of flowers) if (vis(f)) { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 3.4, 0, 6.29); ctx.fill(); }
  for (const r of rocks) if (vis(r)) {
    shadow(r.x, r.y + r.s * 0.5, r.s, r.s * 0.4);
    ctx.fillStyle = '#98a0a6'; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.s, r.s * 0.75, 0.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#b7bfc6'; ctx.beginPath(); ctx.ellipse(r.x - r.s * 0.25, r.y - r.s * 0.25, r.s * 0.55, r.s * 0.4, 0.4, 0, 6.29); ctx.fill();
  }
  // houses
  for (const hse of houses) if (vis(hse)) drawHouse(hse);
  drawWindmill(); drawLighthouse(); drawTownHall();
  // trees sorted by y for depth
  const sortedTrees = trees.filter(vis).sort((a, b) => a.y - b.y);
  for (const t of sortedTrees) if (t.y < player.y) drawTree(t);
  for (const s of sheep) if (vis(s)) drawSheep(s);
  for (const n of npcs) if (vis(n)) drawPerson(n.x, n.y, n.color, n.a, S.time * 6 + n.phase, n.name);
  drawCart();
  if (!player.inCart) drawPerson(player.x, player.y, player.color, player.a, player.walk, 'You', true);
  for (const t of sortedTrees) if (t.y >= player.y) drawTree(t);
  // lamps
  for (const l of lamps) if (vis(l)) {
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x, l.y - 34); ctx.stroke();
    const glow = ctx.createRadialGradient(l.x, l.y - 40, 2, l.x, l.y - 40, 46);
    glow.addColorStop(0, 'rgba(255,190,90,0.95)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(l.x, l.y - 40, 46, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(l.x, l.y - 40, 6, 0, 6.29); ctx.fill();
  }
  // shards
  for (const sh of shards) if (!sh.got && vis(sh)) {
    const bob = Math.sin(S.time * 2.6 + sh.phase) * 7;
    const glow = ctx.createRadialGradient(sh.x, sh.y + bob, 2, sh.x, sh.y + bob, 52);
    glow.addColorStop(0, 'rgba(255,170,70,0.9)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sh.x, sh.y + bob, 52, 0, 6.29); ctx.fill();
    ctx.save(); ctx.translate(sh.x, sh.y + bob); ctx.rotate(S.time * 1.6 + sh.phase);
    ctx.fillStyle = '#ffb454';
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(11, 0); ctx.lineTo(0, 17); ctx.lineTo(-11, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe2ae';
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 0); ctx.lineTo(0, 10); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // quest beacon
  const tgt = questTarget();
  if (tgt && S.mode === 'play') {
    const pulse = 30 + Math.sin(S.time * 4) * 8;
    ctx.strokeStyle = 'rgba(255,200,80,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y + 16, pulse, pulse * 0.42, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffc850';
    const by = tgt.y - 74 + Math.sin(S.time * 3.4) * 7;
    ctx.beginPath(); ctx.moveTo(tgt.x, by + 20); ctx.lineTo(tgt.x - 13, by); ctx.lineTo(tgt.x + 13, by); ctx.closePath(); ctx.fill();
  }
  if (waypoint) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(waypoint.x, waypoint.y, 13 + Math.sin(S.time * 6) * 3, 0, 6.29); ctx.stroke();
  }
  for (const p of S.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // landmark name plates
  for (const p of PLACES) if (vis(p)) {
    ctx.font = '700 21px system-ui, sans-serif';
    const wdt = ctx.measureText(p.name).width + 30;
    ctx.fillStyle = 'rgba(24,38,28,0.72)';
    roundRect(p.x - wdt / 2, p.y - 196, wdt, 34, 17); ctx.fill();
    text(p.name, p.x, p.y - 178, 21, '#fff6e0', 'center', 700);
  }
  ctx.restore();
  // day / night tint + vignette
  const dl = dayLight();
  if (dl < 0.98) { ctx.fillStyle = 'rgba(18,24,64,' + ((1 - dl) * 0.52) + ')'; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,20,14,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function drawHouse(hse) {
  shadow(hse.x, hse.y + hse.h * 0.55, hse.w * 0.62, 15);
  ctx.fillStyle = '#f3e4c8';
  ctx.fillRect(hse.x - hse.w / 2, hse.y - hse.h / 2, hse.w, hse.h);
  ctx.fillStyle = hse.roof;
  ctx.beginPath();
  ctx.moveTo(hse.x - hse.w / 2 - 12, hse.y - hse.h / 2 + 4);
  ctx.lineTo(hse.x, hse.y - hse.h / 2 - 40);
  ctx.lineTo(hse.x + hse.w / 2 + 12, hse.y - hse.h / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(hse.x, hse.y - hse.h / 2 - 40);
  ctx.lineTo(hse.x + hse.w / 2 + 12, hse.y - hse.h / 2 + 4);
  ctx.lineTo(hse.x, hse.y - hse.h / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(hse.x - 10, hse.y + hse.h / 2 - 34, 20, 34);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(hse.x - hse.w / 2 + 12, hse.y - 12, 16, 16);
  ctx.fillRect(hse.x + hse.w / 2 - 28, hse.y - 12, 16, 16);
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2;
  ctx.strokeRect(hse.x - hse.w / 2 + 12, hse.y - 12, 16, 16);
  ctx.strokeRect(hse.x + hse.w / 2 - 28, hse.y - 12, 16, 16);
}
function drawWindmill() {
  const p = place('mill');
  shadow(p.x, p.y + 66, 74, 18);
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath(); ctx.moveTo(p.x - 46, p.y + 66); ctx.lineTo(p.x - 26, p.y - 96);
  ctx.lineTo(p.x + 26, p.y - 96); ctx.lineTo(p.x + 46, p.y + 66); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b07a45';
  ctx.beginPath(); ctx.moveTo(p.x - 38, p.y - 92); ctx.lineTo(p.x, p.y - 142); ctx.lineTo(p.x + 38, p.y - 92); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(p.x, p.y - 92); ctx.rotate(S.time * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f7efda';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(15, -104); ctx.lineTo(38, -104); ctx.lineTo(12, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a8875e'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.arc(p.x, p.y - 92, 10, 0, 6.29); ctx.fill();
  ctx.fillRect(p.x - 12, p.y + 26, 24, 40);
}
function drawLighthouse() {
  const p = place('light');
  shadow(p.x, p.y + 76, 66, 17);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f4efe4' : '#d65b5b';
    const w0 = 54 - i * 5, y0 = p.y + 76 - i * 42;
    ctx.beginPath();
    ctx.moveTo(p.x - w0, y0); ctx.lineTo(p.x - w0 + 5, y0 - 42);
    ctx.lineTo(p.x + w0 - 5, y0 - 42); ctx.lineTo(p.x + w0, y0);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#33404d'; ctx.fillRect(p.x - 30, p.y - 162, 60, 34);
  const beam = S.time * 0.7;
  const bg = ctx.createRadialGradient(p.x, p.y - 145, 4, p.x, p.y - 145, 90);
  bg.addColorStop(0, 'rgba(255,225,150,0.95)'); bg.addColorStop(1, 'rgba(255,225,150,0)');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(p.x, p.y - 145, 90, 0, 6.29); ctx.fill();
  ctx.save(); ctx.translate(p.x, p.y - 145); ctx.rotate(beam);
  ctx.fillStyle = 'rgba(255,232,170,0.20)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(560, -66); ctx.lineTo(560, 66); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(p.x, p.y - 145, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#33404d';
  ctx.beginPath(); ctx.moveTo(p.x - 38, p.y - 160); ctx.lineTo(p.x, p.y - 198); ctx.lineTo(p.x + 38, p.y - 160); ctx.closePath(); ctx.fill();
}
function drawTownHall() {
  const p = place('town');
  shadow(p.x, p.y + 60, 110, 20);
  ctx.fillStyle = '#f6ead2'; ctx.fillRect(p.x - 92, p.y - 58, 184, 118);
  ctx.fillStyle = '#c65b4e';
  ctx.beginPath(); ctx.moveTo(p.x - 108, p.y - 52); ctx.lineTo(p.x, p.y - 128); ctx.lineTo(p.x + 108, p.y - 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6a44'; ctx.fillRect(p.x - 15, p.y - 168, 30, 52);
  ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(p.x, p.y - 146, 15, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 146); ctx.lineTo(p.x, p.y - 157);
  ctx.moveTo(p.x, p.y - 146); ctx.lineTo(p.x + 9, p.y - 142); ctx.stroke();
  ctx.fillStyle = '#7a5230'; ctx.fillRect(p.x - 18, p.y + 12, 36, 48);
  ctx.fillStyle = '#ffe9a8';
  for (const dx of [-66, -40, 40, 66]) ctx.fillRect(p.x + dx - 10, p.y - 26, 20, 26);
  // festival bunting
  for (let i = 0; i < 12; i++) {
    const bx = p.x - 150 + i * 27, by = p.y - 108 + Math.sin(i / 11 * Math.PI) * 20;
    ctx.fillStyle = ['#ff8a7a', '#ffd76a', '#7fd4ff', '#9fe870'][i % 4];
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 20, by); ctx.lineTo(bx + 10, by + 22); ctx.closePath(); ctx.fill();
  }
}
function drawTree(t) {
  shadow(t.x, t.y + 8 * t.s, 26 * t.s, 9 * t.s);
  ctx.fillStyle = '#6e4f30';
  ctx.fillRect(t.x - 4 * t.s, t.y - 20 * t.s, 8 * t.s, 26 * t.s);
  if (t.pine) {
    ctx.fillStyle = 'hsl(' + (138 + t.hue) + ',42%,30%)';
    for (let i = 0; i < 3; i++) {
      const wdt = (46 - i * 11) * t.s, y0 = t.y - (18 + i * 26) * t.s;
      ctx.beginPath(); ctx.moveTo(t.x - wdt / 2, y0); ctx.lineTo(t.x, y0 - 44 * t.s); ctx.lineTo(t.x + wdt / 2, y0); ctx.closePath(); ctx.fill();
    }
  } else {
    const cols = ['hsl(' + (104 + t.hue) + ',48%,34%)', 'hsl(' + (96 + t.hue) + ',52%,42%)', 'hsl(' + (88 + t.hue) + ',56%,50%)'];
    const blobs = [[0, -52, 34], [-24, -36, 25], [24, -36, 25], [0, -30, 28]];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = cols[i % 3];
      ctx.beginPath(); ctx.arc(t.x + dx * t.s, t.y + dy * t.s, r * t.s, 0, 6.29); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,220,0.20)';
    ctx.beginPath(); ctx.arc(t.x - 12 * t.s, t.y - 60 * t.s, 15 * t.s, 0, 6.29); ctx.fill();
  }
}
function drawSheep(s) {
  shadow(s.x, s.y + 10, 20, 7);
  const bob = Math.sin(S.time * 5 + s.x) * 1.6;
  ctx.fillStyle = '#f6f2e8';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + bob, 21, 15, 0, 0, 6.29); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(s.x - 14 + i * 7, s.y - 9 + bob, 8, 0, 6.29); ctx.fill();
  }
  const hx = s.x + Math.cos(s.a) * 22, hy = s.y + Math.sin(s.a) * 10 + bob;
  ctx.fillStyle = '#4a423c'; ctx.beginPath(); ctx.ellipse(hx, hy, 8, 7, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + 3, hy - 2, 2, 0, 6.29); ctx.fill();
}
function drawPerson(x, y, color, angle, walkPhase, name, isPlayer) {
  shadow(x, y + 17, 17, 6);
  const bob = Math.abs(Math.sin(walkPhase)) * 3;
  const swing = Math.sin(walkPhase) * 9;
  ctx.strokeStyle = '#3d4a57'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + 2 - bob); ctx.lineTo(x - 6 + swing * 0.5, y + 17); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 2 - bob); ctx.lineTo(x + 6 - swing * 0.5, y + 17); ctx.stroke();
  // cloak / tunic
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 8 - bob); ctx.quadraticCurveTo(x - 15, y - 20 - bob, x, y - 24 - bob);
  ctx.quadraticCurveTo(x + 15, y - 20 - bob, x + 13, y + 8 - bob);
  ctx.quadraticCurveTo(x, y + 14 - bob, x - 13, y + 8 - bob);
  ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x - 11, y - 14 - bob); ctx.lineTo(x - 17, y + 2 - bob + swing * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 11, y - 14 - bob); ctx.lineTo(x + 17, y + 2 - bob - swing * 0.4); ctx.stroke();
  // head + hood/hat
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 32 - bob, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = isPlayer ? '#e2724f' : color;
  ctx.beginPath(); ctx.arc(x, y - 36 - bob, 12, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 14, y - 38 - bob, 28, 5);
  const ex = Math.cos(angle) * 4, ey = Math.sin(angle) * 2;
  ctx.fillStyle = '#33302c';
  ctx.beginPath(); ctx.arc(x - 4 + ex, y - 31 - bob + ey, 1.8, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4 + ex, y - 31 - bob + ey, 1.8, 0, 6.29); ctx.fill();
  if (isPlayer) {
    ctx.fillStyle = '#ffb454';
    ctx.beginPath(); ctx.arc(x + 15, y - 6 - bob, 5, 0, 6.29); ctx.fill(); // lantern
    const glow = ctx.createRadialGradient(x + 15, y - 6 - bob, 2, x + 15, y - 6 - bob, 42);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x + 15, y - 6 - bob, 42, 0, 6.29); ctx.fill();
  }
  if (name && !isPlayer) {
    ctx.font = '600 14px system-ui, sans-serif';
    const wdt = ctx.measureText(name).width + 16;
    ctx.fillStyle = 'rgba(24,38,28,0.66)';
    roundRect(x - wdt / 2, y - 74 - bob, wdt, 22, 11); ctx.fill();
    text(name, x, y - 63 - bob, 14, '#fff6e0', 'center', 600);
  }
}
function drawCart() {
  ctx.save(); ctx.translate(cart.x, cart.y); ctx.rotate(cart.a);
  shadow(0, 16, 46, 14);
  ctx.fillStyle = '#8a5a34'; roundRect(-42, -24, 84, 48, 10); ctx.fill();
  ctx.fillStyle = '#a87444'; roundRect(-36, -18, 72, 36, 8); ctx.fill();
  ctx.fillStyle = '#6e4f30';
  for (const [wx, wy] of [[-26, -27], [26, -27], [-26, 27], [26, 27]]) {
    ctx.beginPath(); ctx.arc(wx, wy, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c9a86a'; ctx.beginPath(); ctx.arc(wx, wy, 4.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#6e4f30';
  }
  // ember engine glow at the back, grain sacks
  const glow = ctx.createRadialGradient(-40, 0, 2, -40, 0, 40);
  glow.addColorStop(0, 'rgba(255,160,60,0.95)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-40, 0, 40, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8cf9a';
  ctx.beginPath(); ctx.ellipse(22, -9, 15, 11, 0.3, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(22, 10, 15, 11, -0.3, 0, 6.29); ctx.fill();
  ctx.restore();
  if (player.inCart) drawPerson(cart.x - Math.cos(cart.a) * 4, cart.y - Math.sin(cart.a) * 4 - 8, player.color, cart.a, 0, '', true);
  else if (dist(player, cart) < 150) {
    ctx.font = '600 15px system-ui, sans-serif';
    const label = 'Ember-cart — press E to drive';
    const wdt = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(24,38,28,0.75)';
    roundRect(cart.x - wdt / 2, cart.y - 84, wdt, 26, 13); ctx.fill();
    text(label, cart.x, cart.y - 71, 15, '#ffe9a8', 'center', 600);
  }
}

function questTarget() {
  const q = QUESTS[S.quest];
  if (!q) return null;
  if (q.kind === 'gather') {
    let best = null, bd = 1e9;
    for (const sh of shards) if (!sh.got) { const d = dist(player, sh); if (d < bd) { bd = d; best = sh; } }
    return best;
  }
  return q.target();
}
function drawHUD() {
  // quest panel
  const q = QUESTS[S.quest];
  ctx.fillStyle = 'rgba(20,34,26,0.78)';
  roundRect(18, 18, 470, q ? 86 : 58, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,110,0.55)'; ctx.lineWidth = 2;
  roundRect(18, 18, 470, q ? 86 : 58, 14); ctx.stroke();
  text('✦ EMBERVALE', 38, 44, 19, '#ffc878', 'left', 800);
  if (q) {
    text(q.text, 38, 74, 17, '#fff6e0', 'left', 600);
    const tgt = questTarget();
    if (tgt) text(Math.round(dist(player, tgt) / 10) + ' m', 462, 44, 17, '#9fe870', 'right', 700);
  }
  // status chips
  const chips = [
    '◆ Shards ' + S.shardCount + '/5',
    '⌖ Places ' + S.discovered.size + '/' + PLACES.length,
    (dayLight() > 0.55 ? '☀ Day' : '☾ Night'),
    player.inCart ? '🛺 Driving' : '👣 On foot',
  ];
  let cx = 18;
  ctx.font = '600 15px system-ui, sans-serif';
  for (const c of chips) {
    const wdt = ctx.measureText(c).width + 26;
    ctx.fillStyle = 'rgba(20,34,26,0.72)';
    roundRect(cx, 116, wdt, 32, 16); ctx.fill();
    text(c, cx + wdt / 2, 133, 15, '#eaf6df', 'center', 600);
    cx += wdt + 10;
  }
  // controls footer
  ctx.fillStyle = 'rgba(20,34,26,0.62)';
  roundRect(18, H - 46, 760, 32, 16); ctx.fill();
  text('WASD / arrows move · Shift run · E talk / drive cart · Click set waypoint · M map', 38, H - 29, 15, '#dfeeda', 'left', 600);
  // golden route arrow toward target
  const tgt = questTarget();
  if (tgt && S.mode === 'play' && dist(player, tgt) > 130) {
    const a = Math.atan2(tgt.y - player.y, tgt.x - player.x);
    const ax = W / 2 + Math.cos(a) * 118, ay = H / 2 + Math.sin(a) * 118;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
    ctx.fillStyle = 'rgba(255,200,80,0.95)';
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -11); ctx.lineTo(-5, 0); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // interact prompt
  if (S.mode === 'play' && !player.inCart) {
    const n = nearestNpc();
    if (n) prompt('Press E — talk to ' + n.name);
    else if (dist(player, cart) < 95) prompt('Press E — drive the ember-cart');
  }
  if (S.toastT > 0) {
    ctx.font = '700 20px system-ui, sans-serif';
    const wdt = ctx.measureText(S.toast).width + 44;
    ctx.globalAlpha = clamp(S.toastT, 0, 1);
    ctx.fillStyle = 'rgba(24,38,28,0.86)';
    roundRect(W / 2 - wdt / 2, 30, wdt, 42, 21); ctx.fill();
    text(S.toast, W / 2, 52, 20, '#ffe9a8', 'center', 700);
    ctx.globalAlpha = 1;
  }
  if (S.dialogT > 0) {
    ctx.fillStyle = 'rgba(255,248,232,0.96)';
    roundRect(W / 2 - 430, H - 138, 860, 74, 16); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
    roundRect(W / 2 - 430, H - 138, 860, 74, 16); ctx.stroke();
    wrapText(S.dialog, W / 2, H - 101, 800, 19, '#3d3428');
  }
  drawMinimap(S.mapOpen);
}
function prompt(label) {
  ctx.font = '700 18px system-ui, sans-serif';
  const wdt = ctx.measureText(label).width + 40;
  ctx.fillStyle = 'rgba(24,38,28,0.88)';
  roundRect(W / 2 - wdt / 2, H - 104, wdt, 40, 20); ctx.fill();
  text(label, W / 2, H - 83, 18, '#ffe9a8', 'center', 700);
}
function wrapText(str, x, y, maxW, size, color) {
  ctx.font = '600 ' + size + 'px system-ui, sans-serif';
  const words = str.split(' '); const lines = []; let line = '';
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { lines.push(line); line = ''; }
    line += w + ' ';
  }
  lines.push(line);
  lines.forEach((l, i) => text(l.trim(), x, y + (i - (lines.length - 1) / 2) * (size + 5), size, color, 'center', 600));
}
function drawMinimap(big) {
  const mw = big ? 760 : 216, mh = mw * WORLD.h / WORLD.w;
  const mx = big ? W / 2 - mw / 2 : W - mw - 18, my = big ? H / 2 - mh / 2 : 18;
  ctx.fillStyle = 'rgba(24,44,32,0.88)';
  roundRect(mx - 8, my - 8, mw + 16, mh + 16, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,110,0.6)'; ctx.lineWidth = 2;
  roundRect(mx - 8, my - 8, mw + 16, mh + 16, 16); ctx.stroke();
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  ctx.save();
  roundRect(mx, my, mw, mh, 10); ctx.clip();
  ctx.fillStyle = '#6da653'; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = big ? 5 : 2.5; ctx.lineCap = 'round';
  for (const [a, b] of ROADS) {
    const A = place(a), B = place(b);
    ctx.beginPath(); ctx.moveTo(mx + A.x * sx, my + A.y * sy);
    ctx.lineTo(mx + B.x * sx, my + B.y * sy); ctx.stroke();
  }
  ctx.strokeStyle = '#4fa8d8'; ctx.lineWidth = big ? 10 : 5;
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => i ? ctx.lineTo(mx + x * sx, my + y * sy) : ctx.moveTo(mx + x * sx, my + y * sy));
  ctx.stroke();
  ctx.fillStyle = '#8fd8f2';
  ctx.beginPath(); ctx.ellipse(mx + 3200 * sx, my + 1500 * sy, 470 * sx, 340 * sy, 0.25, 0, 6.29); ctx.fill();
  for (const sh of shards) if (!sh.got) {
    ctx.fillStyle = '#ffb454';
    ctx.beginPath(); ctx.arc(mx + sh.x * sx, my + sh.y * sy, big ? 6 : 3.5, 0, 6.29); ctx.fill();
  }
  for (const p of PLACES) {
    ctx.fillStyle = S.discovered.has(p.id) ? p.color : 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, big ? 8 : 5, 0, 6.29); ctx.fill();
    if (big) text(p.name, mx + p.x * sx, my + p.y * sy - 18, 17, '#fff6e0', 'center', 700);
  }
  const tgt = questTarget();
  if (tgt) {
    ctx.strokeStyle = '#ffc850'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx + tgt.x * sx, my + tgt.y * sy, (big ? 16 : 10) + Math.sin(S.time * 4) * 3, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mx + player.x * sx, my + player.y * sy, big ? 8 : 5.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#e2724f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  if (big) text('EMBERVALE — press M to close', W / 2, my - 30, 22, '#ffe9a8', 'center', 800);
}
function drawTitle() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(16,34,26,0.18)'); g.addColorStop(1, 'rgba(16,34,26,0.72)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '800 96px Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(30,50,36,0.55)';
  ctx.fillText('EMBERVALE', W / 2 + 4, 176);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('EMBERVALE', W / 2, 172);
  text('a tiny open world · one valley, seven landmarks, one festival', W / 2, 228, 24, '#ffe2ae', 'center', 600);
  const lines = [
    'Explore on foot or by ember-cart. Follow the golden arrow,',
    'gather the ember shards, help the villagers,',
    'and light the Lantern Festival before the valley sleeps.',
  ];
  lines.forEach((l, i) => text(l, W / 2, 300 + i * 34, 21, '#f2f7e8', 'center', 500));
  const pulse = 1 + Math.sin(S.time * 3.2) * 0.03;
  ctx.save(); ctx.translate(W / 2, 486); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e2724f'; roundRect(-190, -34, 380, 68, 34); ctx.fill();
  ctx.fillStyle = '#ffb454'; roundRect(-190, -34, 380, 30, 15); ctx.fill();
  text('▶  Begin the journey', 0, 2, 27, '#ffffff', 'center', 800);
  ctx.restore();
  text('WASD move · Shift run · E talk / drive · Click waypoint · M map', W / 2, 566, 18, '#dfeeda', 'center', 600);
  text('Enter or click to start', W / 2, 602, 16, 'rgba(255,246,224,0.8)', 'center', 500);
}
function drawDone() {
  ctx.fillStyle = 'rgba(18,30,24,0.55)'; ctx.fillRect(0, 0, W, H);
  // rising festival lanterns
  for (let i = 0; i < 26; i++) {
    const lx = (i * 197) % W + Math.sin(S.time * 0.8 + i) * 22;
    const ly = H - ((S.time * 34 + i * 83) % (H + 160)) + 60;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 40);
    glow.addColorStop(0, 'rgba(255,190,90,0.95)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 40, 0, 6.29); ctx.fill();
    ctx.fillStyle = ['#ffb454', '#ff8a7a', '#ffd76a'][i % 3];
    ctx.beginPath(); ctx.ellipse(lx, ly, 13, 17, 0, 0, 6.29); ctx.fill();
  }
  ctx.font = '800 72px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('The Lanterns Rise!', W / 2, 196);
  text('Embervale glows again — festival saved, valley crossed, friends made.', W / 2, 252, 23, '#ffe2ae', 'center', 600);
  const secs = Math.max(1, Math.round((S.finished - S.started) / 1000));
  const stats = [
    '◆ Ember shards gathered: ' + S.shardCount + ' / 5',
    '⌖ Landmarks discovered: ' + S.discovered.size + ' / ' + PLACES.length,
    '⏱ Journey time: ' + Math.floor(secs / 60) + 'm ' + (secs % 60) + 's',
  ];
  ctx.fillStyle = 'rgba(20,34,26,0.82)';
  roundRect(W / 2 - 300, 300, 600, 168, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,110,0.6)'; ctx.lineWidth = 2;
  roundRect(W / 2 - 300, 300, 600, 168, 18); ctx.stroke();
  stats.forEach((s, i) => text(s, W / 2, 344 + i * 46, 24, '#fff6e0', 'center', 700));
  text('Press Enter to wander again', W / 2, 536, 20, '#dfeeda', 'center', 600);
}

/* ---------- screenshot scenes (?shot=start|play|end) ---------- */
if (SHOT === 'start') {
  player.x = 1180; player.y = 2380; cart.x = 1300; cart.y = 2430; cart.a = -0.4;
  cam.x = 1050; cam.y = 2350; S.dayT = 0.30; S.time = 2.4;
} else if (SHOT === 'play') {
  S.mode = 'play'; S.quest = 1; S.shardCount = 2; S.started = performance.now() - 240000;
  player.inCart = true;
  cart.x = 2380; cart.y = 1330; cart.a = -0.18; cart.speed = 380;
  player.x = cart.x; player.y = cart.y;
  cam.x = 2520; cam.y = 1280; S.dayT = 0.36; S.time = 5.2;
  S.discovered = new Set(['town', 'farm', 'mill', 'grove']);
  toast('Ember shard 2 / 5');
} else if (SHOT === 'end') {
  S.mode = 'done'; S.quest = QUESTS.length; S.shardCount = 5;
  S.started = performance.now() - 512000; S.finished = performance.now();
  player.x = 900; player.y = 2620; cam.x = 900; cam.y = 2480;
  S.dayT = 0.78; S.time = 9.6;
  S.discovered = new Set(PLACES.map(p => p.id));
}

/* ---------- main loop ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  else { S.time += dt * 0.35; } // gentle life in screenshot scenes
  drawWorld();
  if (S.mode === 'play') drawHUD();
  else if (S.mode === 'title') { drawMinimap(false); drawTitle(); }
  else if (S.mode === 'done') drawDone();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
