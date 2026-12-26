"use strict";
/* Embervale II — The Lantern Vale. A tiny open world, drawn entirely in code.
   Explore a living valley: 8 landmarks, a 6-step festival quest, sword combat,
   crystal collecting, a drivable ember-cart, villagers, sheep, slimes,
   day/night, rain, fireflies and fireworks. No assets, no network. */
const cv = document.getElementById("game"), ctx = cv.getContext("2d");
const W = 1280, H = 720;
const WORLD = { w: 5200, h: 3900 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;
let seed = 20261226;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const rr = (a, b) => a + rnd() * (b - a);
const pick = arr => arr[Math.floor(rnd() * arr.length)];

/* ---------------- world layout ---------------- */
const LANDMARKS = [
  { id: "village", name: "Ember Village", x: 1500, y: 2300, icon: "⌂", color: "#ffb347" },
  { id: "windmill", name: "Gale Windmill", x: 900, y: 1200, icon: "✦", color: "#ffd166" },
  { id: "lake", name: "Mirror Lake", x: 3300, y: 1500, icon: "≈", color: "#6fd3ff" },
  { id: "forest", name: "Whisperwood", x: 700, y: 3000, icon: "♣", color: "#7ee08a" },
  { id: "castle", name: "Vale Castle", x: 4200, y: 900, icon: "♜", color: "#c9b8ff" },
  { id: "ruins", name: "Sunken Ruins", x: 3600, y: 3000, icon: "Ω", color: "#ff9d76" },
  { id: "peak", name: "Lantern Peak", x: 2600, y: 550, icon: "▲", color: "#ffffff" },
  { id: "ember", name: "Ember Hollow", x: 4600, y: 3300, icon: "♨", color: "#ff6b4a" },
];
const lake = { x: 3300, y: 1500, rx: 620, ry: 380 };
const river = [[2600, 700], [2900, 1100], [3150, 1350], [3450, 1900], [3300, 2500], [3600, 3100], [3950, 3900]];
const roads = [
  [[1500, 2300], [1200, 1750], [900, 1200]],
  [[1500, 2300], [2200, 2100], [2850, 1800], [3300, 1500]],
  [[1500, 2300], [1100, 2700], [700, 3000]],
  [[3300, 1500], [3800, 1200], [4200, 900]],
  [[3300, 1500], [2600, 1000], [2600, 550]],
  [[1500, 2300], [2500, 2700], [3600, 3000], [4600, 3300]],
];
const houses = [];
for (let i = 0; i < 9; i++) houses.push({ x: 1500 + rr(-420, 420), y: 2300 + rr(-300, 300), w: rr(90, 140), hue: pick(["#b5654a", "#a0522d", "#c47b58", "#8f5a44"]), roof: pick(["#7a3b2e", "#5d6e8c", "#8c4a3a", "#4a6e5d"]) });
houses.push({ x: 3900, y: 2900, w: 110, hue: "#9a7b5f", roof: "#6e4a3a" }, { x: 1150, y: 1050, w: 100, hue: "#b5654a", roof: "#7a3b2e" });
const trees = [], pines = [], rocks = [], flowers = [], grassTufts = [];
for (let i = 0; i < 260; i++) { const x = rr(80, WORLD.w - 80), y = rr(80, WORLD.h - 80); if (Math.hypot((x - lake.x) / lake.rx, (y - lake.y) / lake.ry) < 1.15) continue; (y < 1100 || x < 1300 && y > 2400 ? pines : trees).push({ x, y, s: rr(.7, 1.5), ph: rr(0, 6) }); }
for (let i = 0; i < 90; i++) rocks.push({ x: rr(60, WORLD.w - 60), y: rr(60, WORLD.h - 60), s: rr(.5, 1.6) });
for (let i = 0; i < 700; i++) flowers.push({ x: rr(40, WORLD.w - 40), y: rr(40, WORLD.h - 40), c: pick(["#ff8fab", "#ffd166", "#ffffff", "#c9b8ff", "#ff9d76"]), ph: rr(0, 6) });
for (let i = 0; i < 900; i++) grassTufts.push({ x: rr(20, WORLD.w - 20), y: rr(20, WORLD.h - 20), ph: rr(0, 6) });
const crystals = [];
for (let i = 0; i < 14; i++) crystals.push({ x: rr(300, WORLD.w - 300), y: rr(300, WORLD.h - 300), got: false, ph: rr(0, 6) });
const lanterns = LANDMARKS.slice(0, 6).map(l => ({ x: l.x + 130, y: l.y + 90, lit: false, name: l.name }));
const npcs = [
  { name: "Elder Mira", x: 1560, y: 2220, color: "#8e44ad", line: "The Lantern Festival is tonight, traveler. Help us light the vale!", home: [1560, 2220] },
  { name: "Fisher Bram", x: 2850, y: 1650, color: "#2471a3", line: "Mirror Lake crystals glow brightest after rain.", home: [2850, 1650] },
  { name: "Miller June", x: 980, y: 1320, color: "#b7950b", line: "The Gale Windmill turns even when the air is still. Magic, probably.", home: [980, 1320] },
  { name: "Guard Theo", x: 4080, y: 1050, color: "#616a6b", line: "Slimes nest near the ruins. Swing with SPACE or J.", home: [4080, 1050] },
  { name: "Herbalist Ana", x: 820, y: 2880, color: "#1e8449", line: "Whisperwood herbs mend hearts. Rest by a lantern.", home: [820, 2880] },
  { name: "Smith Orin", x: 1420, y: 2420, color: "#935116", line: "That ember-cart? Press E to drive. She flies.", home: [1420, 2420] },
  { name: "Kid Pip", x: 1650, y: 2380, color: "#e74c3c", line: "I hid crystals EVERYWHERE. Bet you can't find five!", home: [1650, 2380] },
];
const sheep = Array.from({ length: 26 }, () => ({ x: rr(600, 2600), y: rr(1700, 3200), ph: rr(0, 6), vx: 0, vy: 0, t: rr(0, 4) }));
const slimes = Array.from({ length: 12 }, () => ({ x: 3300 + rr(-500, 700), y: 3000 + rr(-450, 450), hp: 3, ph: rr(0, 6), vx: 0, vy: 0, dead: false, hue: pick(["#58d68d", "#5dade2", "#af7ac5"]) }));
const cart = { x: 1380, y: 2520, angle: -0.6, speed: 0 };
const particles = [], floaters = [], fireflies = Array.from({ length: 60 }, () => ({ x: rr(0, WORLD.w), y: rr(0, WORLD.h), ph: rr(0, 6) }));
const clouds = Array.from({ length: 14 }, () => ({ x: rr(0, WORLD.w), y: rr(0, WORLD.h), s: rr(180, 420), v: rr(6, 16) }));

/* ---------------- state ---------------- */
const S = {
  mode: "title", time: 0.32, day: 1, weather: "clear", weatherT: 40,
  cam: { x: 1500, y: 2300 }, shake: 0, msg: "", msgT: 0, dialog: null,
  quest: 0, crystalsGot: 0, slimesBeat: 0, lanternsLit: 0, coins: 0, xp: 0, level: 1,
  discovered: new Set(), waypoint: null, showMap: false, driving: false, won: false, t: 0,
};
const P = { x: 1500, y: 2480, vx: 0, vy: 0, dir: 1, walk: 0, hp: 6, maxHp: 6, atk: 0, atkCd: 0, hurt: 0 };
const QUESTS = [
  { text: "Talk to Elder Mira in Ember Village", target: () => npcs[0] },
  { text: "Collect 5 glow crystals", target: () => crystals.find(c => !c.got) },
  { text: "Defeat 3 slimes at the Sunken Ruins", target: () => ({ x: 3600, y: 3000 }) },
  { text: "Drive the ember-cart to Gale Windmill", target: () => LANDMARKS[1] },
  { text: "Light 4 festival lanterns (press E)", target: () => lanterns.find(l => !l.lit) },
  { text: "Climb Lantern Peak and light the beacon", target: () => LANDMARKS[6] },
  { text: "Festival complete — free roam!", target: null },
];
const keys = {};
addEventListener("keydown", e => { keys[e.key.toLowerCase()] = true; if ([" ", "arrowup", "arrowdown"].includes(e.key.toLowerCase())) e.preventDefault(); audio(); onKey(e.key.toLowerCase()); });
addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);
let mouse = { x: 0, y: 0 };
cv.addEventListener("mousemove", e => { const r = cv.getBoundingClientRect(); mouse.x = (e.clientX - r.left) * W / r.width; mouse.y = (e.clientY - r.top) * H / r.height; });
cv.addEventListener("click", () => {
  audio();
  if (S.mode === "title") { S.mode = "play"; say("Welcome to Embervale. Follow the golden quest marker!"); return; }
  if (S.mode === "play") S.waypoint = { x: S.cam.x + mouse.x - W / 2, y: S.cam.y + mouse.y - H / 2 };
});
function onKey(k) {
  if (S.mode === "title" && (k === "enter" || k === " ")) { S.mode = "play"; say("Welcome to Embervale. Follow the golden quest marker!"); return; }
  if (k === "m") S.showMap = !S.showMap;
  if (k === "p" || k === "escape") S.mode = S.mode === "pause" ? "play" : "pause";
  if (k === "e" && S.mode === "play") interact();
  if ((k === " " || k === "j") && S.mode === "play") attack();
}
function say(m) { S.msg = m; S.msgT = 4.5; }
function floater(x, y, text, color) { floaters.push({ x, y, text, color: color || "#fff", t: 0 }); }
function burst(x, y, color, n, spd) { for (let i = 0; i < n; i++) { const a = rr(0, 6.28), v = rr(spd * .3, spd); particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: rr(.4, 1.1), color, s: rr(2, 5) }); } }

/* ---------------- audio ---------------- */
let AC = null, musicT = 0, noteI = 0;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === "suspended") AC.resume(); }
function tone(f, d, type, vol, slide) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type || "sine"; o.frequency.value = f; if (slide) o.frequency.exponentialRampToValueAtTime(slide, AC.currentTime + d); g.gain.setValueAtTime(vol || .08, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d); }
const sfx = { pickup: () => { tone(880, .15, "sine", .1); setTimeout(() => tone(1320, .2, "sine", .1), 70); }, hit: () => tone(220, .12, "square", .06, 90), hurt: () => tone(160, .25, "sawtooth", .08, 70), quest: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .3, "triangle", .1), i * 110)), talk: () => tone(660, .08, "triangle", .06) };
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
function music(dt) { if (!AC) return; musicT -= dt; if (musicT <= 0) { musicT = .42; const n = SCALE[[0, 2, 4, 7, 4, 2, 5, 4][noteI++ % 8]]; tone(n, .5, "triangle", .035); if (noteI % 4 === 0) tone(n / 2, 1.2, "sine", .04); } }

/* ---------------- terrain (pre-rendered) ---------------- */
const terrain = document.createElement("canvas"); terrain.width = WORLD.w / 2; terrain.height = WORLD.h / 2;
(function paintTerrain() {
  const g = terrain.getContext("2d"); g.scale(.5, .5);
  const grad = g.createLinearGradient(0, 0, 0, WORLD.h);
  grad.addColorStop(0, "#8fae7a"); grad.addColorStop(.35, "#6fae5f"); grad.addColorStop(.7, "#57a05a"); grad.addColorStop(1, "#3f7d4e");
  g.fillStyle = grad; g.fillRect(0, 0, WORLD.w, WORLD.h);
  // biome washes: snow north, ember south-east, sand by lake, deep forest west
  const wash = (x, y, r, c) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); };
  wash(2600, 300, 1300, "rgba(240,246,255,.85)"); wash(4600, 3400, 1100, "rgba(90,50,40,.8)");
  wash(700, 3100, 1100, "rgba(30,80,45,.55)"); wash(3300, 1500, 950, "rgba(232,213,160,.7)");
  wash(1500, 2300, 800, "rgba(255,214,140,.35)"); wash(4200, 900, 800, "rgba(150,140,190,.4)");
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${40 + rnd() * 60 | 0},${110 + rnd() * 70 | 0},${50 + rnd() * 40 | 0},.25)`; g.beginPath(); g.ellipse(rr(0, WORLD.w), rr(0, WORLD.h), rr(20, 130), rr(12, 60), rr(0, 3), 0, 7); g.fill(); }
  // roads
  g.lineCap = "round"; g.lineJoin = "round";
  for (const road of roads) { for (const [wdt, col] of [[46, "#a98a5f"], [36, "#c9ab77"], [24, "#dec493"]]) { g.strokeStyle = col; g.lineWidth = wdt; g.beginPath(); road.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } }
  // river + lake
  for (const [wdt, col] of [[90, "#3d7ea6"], [64, "#57a8cf"], [36, "#8fd0ee"]]) { g.strokeStyle = col; g.lineWidth = wdt; g.beginPath(); river.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  const lg = g.createRadialGradient(lake.x - 150, lake.y - 100, 60, lake.x, lake.y, lake.rx);
  lg.addColorStop(0, "#aee6ff"); lg.addColorStop(.6, "#57a8cf"); lg.addColorStop(1, "#2f6f96");
  g.fillStyle = lg; g.beginPath(); g.ellipse(lake.x, lake.y, lake.rx, lake.ry, 0, 0, 7); g.fill();
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 5; g.beginPath(); g.ellipse(lake.x, lake.y, lake.rx - 14, lake.ry - 14, 0, 0, 7); g.stroke();
  // peak + castle hill + ruins plaza
  const hill = (x, y, r, c1, c2) => { const rg = g.createRadialGradient(x, y - r * .3, r * .1, x, y, r); rg.addColorStop(0, c1); rg.addColorStop(1, c2); g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, 7); g.fill(); };
  hill(2600, 560, 520, "#ffffff", "#b9c9d9"); hill(4200, 950, 480, "#9aa3b8", "#6d7690"); hill(3600, 3000, 460, "#cbb693", "#9a8560"); hill(4600, 3300, 420, "#7a4a3a", "#4a2c22");
  g.fillStyle = "rgba(255,120,60,.8)"; g.beginPath(); g.ellipse(4600, 3300, 130, 80, 0, 0, 7); g.fill();
  g.fillStyle = "#ffd166"; g.beginPath(); g.ellipse(4600, 3300, 70, 42, 0, 0, 7); g.fill();
})();

/* ---------------- drawing helpers ---------------- */
const camX = () => clamp(S.cam.x - W / 2, 0, WORLD.w - W) + (S.shake ? rr(-S.shake, S.shake) : 0);
const camY = () => clamp(S.cam.y - H / 2, 0, WORLD.h - H) + (S.shake ? rr(-S.shake, S.shake) : 0);
function shadow(x, y, rx) { ctx.fillStyle = "rgba(20,40,25,.3)"; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * .36, 0, 0, 7); ctx.fill(); }
function glow(x, y, r, color, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
function label(x, y, text, color) { ctx.font = "bold 15px Georgia,serif"; ctx.textAlign = "center"; ctx.fillStyle = "rgba(0,0,0,.45)"; const w = ctx.measureText(text).width + 16; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 14, w, 22, 11); ctx.fill(); ctx.fillStyle = color || "#fff"; ctx.fillText(text, x, y + 2); }

function drawTree(t, pine) {
  const sway = Math.sin(S.t * 1.3 + t.ph) * 3 * t.s;
  shadow(t.x, t.y, 34 * t.s);
  ctx.fillStyle = "#6b4a2f"; ctx.fillRect(t.x - 5 * t.s, t.y - 34 * t.s, 10 * t.s, 36 * t.s);
  if (pine) { for (let i = 0; i < 3; i++) { const wdt = (52 - i * 13) * t.s, yy = t.y - (30 + i * 34) * t.s; ctx.fillStyle = ["#2d6a4f", "#35855f", "#40916c"][i]; ctx.beginPath(); ctx.moveTo(t.x - wdt + sway * i * .4, yy); ctx.lineTo(t.x + wdt + sway * i * .4, yy); ctx.lineTo(t.x + sway * i * .4, yy - 52 * t.s); ctx.fill(); } }
  else { const cols = ["#2f7d3a", "#3da34a", "#57b95e", "#7cc96f"]; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + t.ph, bx = t.x + Math.cos(a) * 26 * t.s + sway, by = t.y - 72 * t.s + Math.sin(a) * 16 * t.s; ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.arc(bx, by, 34 * t.s, 0, 7); ctx.fill(); } ctx.fillStyle = "#8fd07a"; ctx.beginPath(); ctx.arc(t.x - 12 * t.s + sway, t.y - 92 * t.s, 22 * t.s, 0, 7); ctx.fill(); }
}
function drawHouse(h) {
  shadow(h.x, h.y + 8, h.w * .62);
  ctx.fillStyle = h.hue; ctx.fillRect(h.x - h.w / 2, h.y - h.w * .62, h.w, h.w * .62);
  ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fillRect(h.x - h.w / 2, h.y - h.w * .62, h.w * .3, h.w * .62);
  ctx.fillStyle = h.roof; ctx.beginPath(); ctx.moveTo(h.x - h.w * .62, h.y - h.w * .6); ctx.lineTo(h.x, h.y - h.w * 1.18); ctx.lineTo(h.x + h.w * .62, h.y - h.w * .6); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.moveTo(h.x, h.y - h.w * 1.18); ctx.lineTo(h.x + h.w * .62, h.y - h.w * .6); ctx.lineTo(h.x, h.y - h.w * .6); ctx.fill();
  ctx.fillStyle = "#5d4037"; ctx.fillRect(h.x - 13, h.y - 44, 26, 44);
  const night = darkness() > .25;
  for (const dx of [-h.w * .32, h.w * .32]) { ctx.fillStyle = night ? "#ffd166" : "#bfe8ff"; ctx.fillRect(h.x + dx - 11, h.y - h.w * .45, 22, 22); ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 3; ctx.strokeRect(h.x + dx - 11, h.y - h.w * .45, 22, 22); if (night) glow(h.x + dx, h.y - h.w * .34, 60, "rgba(255,190,80,.8)", .5); }
  ctx.fillStyle = "#8d8d8d"; ctx.fillRect(h.x + h.w * .28, h.y - h.w * 1.05, 16, 34);
  if (Math.random() < .25) particles.push({ x: h.x + h.w * .28 + 8, y: h.y - h.w * 1.08, vx: rr(4, 12), vy: rr(-26, -16), t: 0, life: rr(1.4, 2.4), color: "rgba(255,255,255,.7)", s: rr(5, 10), smoke: true });
}
function drawWindmill(x, y) {
  shadow(x, y + 10, 90);
  ctx.fillStyle = "#e8dcc3"; ctx.beginPath(); ctx.moveTo(x - 55, y); ctx.lineTo(x - 34, y - 190); ctx.lineTo(x + 34, y - 190); ctx.lineTo(x + 55, y); ctx.fill();
  ctx.fillStyle = "#7a3b2e"; ctx.beginPath(); ctx.moveTo(x - 48, y - 185); ctx.lineTo(x, y - 250); ctx.lineTo(x + 48, y - 185); ctx.fill();
  ctx.fillStyle = "#5d4037"; ctx.fillRect(x - 16, y - 58, 32, 58);
  ctx.fillStyle = "#ffd166"; ctx.fillRect(x - 12, y - 150, 24, 28);
  const a = S.t * .7;
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(x, y - 205); ctx.rotate(a + i * Math.PI / 2); ctx.fillStyle = "rgba(255,248,225,.92)"; ctx.fillRect(8, -13, 118, 26); ctx.fillStyle = "#a98a5f"; ctx.fillRect(0, -3, 126, 6); ctx.restore(); }
  ctx.fillStyle = "#7a3b2e"; ctx.beginPath(); ctx.arc(x, y - 205, 13, 0, 7); ctx.fill();
}
function drawCastle(x, y) {
  shadow(x, y + 14, 190);
  const wall = (wx, wy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(wx, wy, w, h); ctx.fillStyle = "rgba(255,255,255,.13)"; ctx.fillRect(wx, wy, w * .28, h); };
  wall(x - 150, y - 150, 300, 150, "#8b93a7");
  for (const dx of [-170, 110]) { wall(x + dx, y - 260, 62, 260, "#7c8499"); ctx.fillStyle = "#4a4e8c"; ctx.beginPath(); ctx.moveTo(x + dx - 8, y - 258); ctx.lineTo(x + dx + 31, y - 340); ctx.lineTo(x + dx + 70, y - 258); ctx.fill(); ctx.fillStyle = "#e74c3c"; ctx.beginPath(); ctx.moveTo(x + dx + 31, y - 340); ctx.lineTo(x + dx + 31 + 34 + Math.sin(S.t * 4 + dx) * 5, y - 330); ctx.lineTo(x + dx + 31, y - 318); ctx.fill(); }
  wall(x - 45, y - 300, 90, 300, "#98a0b5");
  ctx.fillStyle = "#5d5fa8"; ctx.beginPath(); ctx.moveTo(x - 58, y - 298); ctx.lineTo(x, y - 400); ctx.lineTo(x + 58, y - 298); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.moveTo(x, y - 400); ctx.lineTo(x + 42 + Math.sin(S.t * 4) * 6, y - 388); ctx.lineTo(x, y - 374); ctx.fill();
  ctx.fillStyle = "#3a2e4a"; ctx.beginPath(); ctx.arc(x, y, 34, Math.PI, 0); ctx.fillRect(x - 34, y - 2, 68, 4); ctx.fill();
  for (const [dx, dy] of [[-140, -220], [140, -220], [0, -250], [-90, -110], [90, -110]]) { ctx.fillStyle = darkness() > .25 ? "#ffd166" : "#2c3550"; ctx.fillRect(x + dx - 8, y + dy, 16, 26); }
}
function drawRuins(x, y) {
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, px = x + Math.cos(a) * 190, py = y + Math.sin(a) * 120, hgt = [150, 90, 170, 60, 140, 110][i]; shadow(px, py, 36); ctx.fillStyle = "#cbb693"; ctx.fillRect(px - 20, py - hgt, 40, hgt); ctx.fillStyle = "#a98f66"; ctx.fillRect(px - 26, py - hgt - 14, 52, 16); ctx.fillRect(px - 26, py - 12, 52, 12); ctx.strokeStyle = "rgba(90,70,40,.4)"; ctx.lineWidth = 2; for (let yy = py - hgt + 26; yy < py - 16; yy += 26) { ctx.beginPath(); ctx.moveTo(px - 20, yy); ctx.lineTo(px + 20, yy); ctx.stroke(); } }
  glow(x, y - 30, 150, "rgba(255,157,118,.7)", .35 + Math.sin(S.t * 2) * .1);
  ctx.fillStyle = "#ff9d76"; ctx.beginPath(); ctx.moveTo(x, y - 90 + Math.sin(S.t * 2) * 8); ctx.lineTo(x + 26, y - 30); ctx.lineTo(x, y + 6); ctx.lineTo(x - 26, y - 30); ctx.fill();
}
function drawPeak(x, y) {
  ctx.fillStyle = "#aebfd2"; ctx.beginPath(); ctx.moveTo(x - 300, y + 190); ctx.lineTo(x, y - 330); ctx.lineTo(x + 300, y + 190); ctx.fill();
  ctx.fillStyle = "#8fa5bd"; ctx.beginPath(); ctx.moveTo(x, y - 330); ctx.lineTo(x + 300, y + 190); ctx.lineTo(x + 40, y + 190); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(x - 92, y - 168); ctx.lineTo(x, y - 330); ctx.lineTo(x + 92, y - 168); ctx.lineTo(x + 40, y - 196); ctx.lineTo(x, y - 158); ctx.lineTo(x - 46, y - 200); ctx.fill();
  const lit = S.won;
  ctx.fillStyle = "#6b4a2f"; ctx.fillRect(x - 6, y - 392, 12, 66);
  glow(x, y - 410, lit ? 260 : 90, "rgba(255,180,70,.95)", lit ? .9 : .45);
  ctx.fillStyle = lit ? "#ffe9a8" : "#ffb347"; ctx.beginPath(); ctx.arc(x, y - 410, lit ? 26 : 15, 0, 7); ctx.fill();
  ctx.strokeStyle = "#7a3b2e"; ctx.lineWidth = 4; ctx.strokeRect(x - 20, y - 434, 40, 48);
}
function drawPerson(x, y, color, dir, walk, name, isPlayer) {
  shadow(x, y + 4, 20);
  const bob = Math.abs(Math.sin(walk)) * 4, leg = Math.sin(walk) * 10;
  ctx.strokeStyle = "#3a3a4a"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y - 22 - bob); ctx.lineTo(x - leg * .7, y); ctx.moveTo(x, y - 22 - bob); ctx.lineTo(x + leg * .7, y); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - 15, y - 18 - bob); ctx.quadraticCurveTo(x - 18, y - 58 - bob, x, y - 62 - bob); ctx.quadraticCurveTo(x + 18, y - 58 - bob, x + 15, y - 18 - bob); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.moveTo(x, y - 62 - bob); ctx.quadraticCurveTo(x + 18, y - 58 - bob, x + 15, y - 18 - bob); ctx.lineTo(x, y - 18 - bob); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.fillRect(x - 14, y - 34 - bob, 28, 6);
  ctx.fillStyle = "#f2c79b"; ctx.beginPath(); ctx.arc(x, y - 74 - bob, 13, 0, 7); ctx.fill();
  ctx.fillStyle = isPlayer ? "#e67e22" : "#5d4037"; ctx.beginPath(); ctx.arc(x, y - 80 - bob, 13, Math.PI, 0); ctx.fill();
  if (isPlayer) { ctx.fillStyle = "#e67e22"; ctx.beginPath(); ctx.moveTo(x - 13, y - 82 - bob); ctx.lineTo(x + 4 * dir, y - 108 - bob); ctx.lineTo(x + 13, y - 82 - bob); ctx.fill(); }
  ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(x + 5 * dir, y - 73 - bob, 2.2, 0, 7); ctx.fill();
  if (name) label(x, y - 112 - bob, name, isPlayer ? "#ffd166" : "#fff");
}
function drawPlayer() {
  if (P.hurt > 0 && Math.floor(S.t * 14) % 2) ctx.globalAlpha = .45;
  drawPerson(P.x, P.y, "#2471a3", P.dir, P.walk, null, true);
  // sword
  const sw = P.atk > 0 ? (0.22 - P.atk) / 0.22 : 0;
  ctx.save(); ctx.translate(P.x + 14 * P.dir, P.y - 46); ctx.rotate(P.dir * (P.atk > 0 ? -2 + sw * 2.6 : .5));
  ctx.fillStyle = "#dfe6ee"; ctx.fillRect(0, -3, 42, 6); ctx.beginPath(); ctx.moveTo(42, -3); ctx.lineTo(54, 0); ctx.lineTo(42, 3); ctx.fill();
  ctx.fillStyle = "#7a3b2e"; ctx.fillRect(-10, -3, 10, 6); ctx.fillStyle = "#ffd166"; ctx.fillRect(0, -8, 5, 16); ctx.restore();
  if (P.atk > 0) { ctx.strokeStyle = "rgba(180,230,255,.75)"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(P.x, P.y - 40, 58, P.dir > 0 ? -1.2 + sw * 2 : 2.2 - sw * 2, P.dir > 0 ? -.2 + sw * 2 : 3.2 - sw * 2); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function drawCart() {
  ctx.save(); ctx.translate(cart.x, cart.y); ctx.rotate(cart.angle);
  shadow(0, 16, 52);
  ctx.fillStyle = "#8a5a33"; ctx.beginPath(); ctx.roundRect(-52, -30, 104, 60, 14); ctx.fill();
  ctx.fillStyle = "#a9713f"; ctx.beginPath(); ctx.roundRect(-46, -24, 92, 48, 10); ctx.fill();
  ctx.fillStyle = "#e74c3c"; ctx.beginPath(); ctx.roundRect(-30, -34, 62, 20, 9); ctx.fill();
  glow(52, 0, 70, "rgba(255,150,60,.9)", .8);
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(56, 0, 10, 0, 7); ctx.fill();
  for (const [dx, dy] of [[-34, -34], [34, -34], [-34, 34], [34, 34]]) { ctx.fillStyle = "#4a3220"; ctx.beginPath(); ctx.arc(dx, dy, 13, 0, 7); ctx.fill(); ctx.strokeStyle = "#c9ab77"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dx, dy, 7, 0, 7); ctx.stroke(); }
  ctx.restore();
  if (!S.driving && dist(P, cart) < 130) label(cart.x, cart.y - 78, "E — drive ember-cart", "#ffd166");
}
function drawSlime(s) {
  if (s.dead) return;
  const sq = 1 + Math.sin(S.t * 6 + s.ph) * .14;
  shadow(s.x, s.y + 6, 30);
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(sq, 2 - sq > 1.2 ? 1 / sq : 1);
  const g = ctx.createRadialGradient(-10, -26, 6, 0, -14, 40); g.addColorStop(0, "#ffffff"); g.addColorStop(.25, s.hue); g.addColorStop(1, s.hue);
  ctx.globalAlpha = .92; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -14, 30, Math.PI, 0); ctx.quadraticCurveTo(30, 8, 0, 8); ctx.quadraticCurveTo(-30, 8, -30, -14); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = "#17301f"; ctx.beginPath(); ctx.arc(-10, -20, 4, 0, 7); ctx.arc(10, -20, 4, 0, 7); ctx.fill();
  ctx.strokeStyle = "#17301f"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -10, 8, .2, Math.PI - .2); ctx.stroke();
  ctx.restore();
  if (s.hp < 3) { ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(s.x - 24, s.y - 62, 48, 7); ctx.fillStyle = "#58d68d"; ctx.fillRect(s.x - 24, s.y - 62, 48 * s.hp / 3, 7); }
}
function darkness() { const t = S.time; return clamp(Math.max(0, .32 - Math.min(t, 1 - t)) / .32, 0, 1) * .78; }

/* ---------------- gameplay ---------------- */
function gainXp(n) { S.xp += n; if (S.xp >= S.level * 60) { S.xp = 0; S.level++; P.maxHp += 2; P.hp = P.maxHp; floater(P.x, P.y - 130, "LEVEL UP! Lv " + S.level, "#ffd166"); burst(P.x, P.y - 50, "#ffd166", 36, 220); sfx.quest(); } }
function advanceQuest() { S.quest++; sfx.quest(); say("Quest complete! " + (QUESTS[S.quest] ? QUESTS[S.quest].text : "")); gainXp(40); }
function attack() {
  if (P.atkCd > 0 || S.driving) return; P.atk = .22; P.atkCd = .38; tone(500, .1, "triangle", .05, 180);
  for (const s of slimes) if (!s.dead && dist(P, s) < 105) {
    s.hp--; s.vx = (s.x - P.x) * 4; s.vy = (s.y - P.y) * 4; burst(s.x, s.y - 24, s.hue, 14, 200); sfx.hit(); S.shake = 5;
    if (s.hp <= 0) { s.dead = true; S.slimesBeat++; S.coins += 15; floater(s.x, s.y - 70, "+15 coins", "#ffd166"); burst(s.x, s.y - 20, "#ffd166", 30, 260); gainXp(25); if (S.quest === 2 && S.slimesBeat >= 3) advanceQuest(); }
    else floater(s.x, s.y - 66, "Hit!", "#fff");
  }
}
function interact() {
  if (S.driving) { S.driving = false; P.x = cart.x + 70; P.y = cart.y + 30; say("Parked the ember-cart."); return; }
  if (dist(P, cart) < 120) { S.driving = true; say("Driving! WASD to steer, E to hop out."); return; }
  for (const n of npcs) if (dist(P, n) < 110) {
    S.dialog = { name: n.name, line: n.line }; sfx.talk();
    if (S.quest === 0 && n.name === "Elder Mira") advanceQuest();
    return;
  }
  for (const l of lanterns) if (!l.lit && dist(P, l) < 110) {
    l.lit = true; S.lanternsLit++; burst(l.x, l.y - 70, "#ffb347", 34, 200); floater(l.x, l.y - 130, l.name + " lantern lit!", "#ffd166"); sfx.quest(); gainXp(20);
    if (S.quest === 4 && S.lanternsLit >= 4) advanceQuest();
    return;
  }
  if (dist(P, LANDMARKS[6]) < 260 && S.quest === 5) win();
}
function win() {
  S.won = true; S.quest = 6; S.time = .82; sfx.quest();
  say("The beacon blazes — the Lantern Festival begins!");
  for (let i = 0; i < 8; i++) setTimeout(() => burst(P.x + rr(-420, 420), P.y - rr(260, 480), pick(["#ffd166", "#ff8fab", "#6fd3ff", "#7ee08a", "#c9b8ff"]), 60, 340), i * 320);
}
function update(dt) {
  S.t += dt;
  if (S.mode !== "play") { updateAmbient(dt); return; }
  music(dt);
  S.time += dt / 240; if (S.time > 1) { S.time -= 1; S.day++; }
  S.weatherT -= dt; if (S.weatherT <= 0) { S.weatherT = rr(35, 70); S.weather = Math.random() < .3 ? "rain" : "clear"; if (S.weather === "rain") say("Rain sweeps the vale..."); }
  if (S.msgT > 0) S.msgT -= dt;
  P.atkCd = Math.max(0, P.atkCd - dt); P.atk = Math.max(0, P.atk - dt); P.hurt = Math.max(0, P.hurt - dt);
  S.shake = Math.max(0, S.shake - dt * 26);
  const L = keys.a || keys.arrowleft, R = keys.d || keys.arrowright, U = keys.w || keys.arrowup, D = keys.s || keys.arrowdown;
  if (S.driving) {
    if (L) cart.angle -= 2.4 * dt; if (R) cart.angle += 2.4 * dt;
    cart.speed = lerp(cart.speed, U ? 560 : D ? -200 : 0, dt * 2.2);
    cart.x = clamp(cart.x + Math.cos(cart.angle) * cart.speed * dt, 70, WORLD.w - 70);
    cart.y = clamp(cart.y + Math.sin(cart.angle) * cart.speed * dt, 70, WORLD.h - 70);
    P.x = cart.x; P.y = cart.y;
    if (Math.abs(cart.speed) > 120 && Math.random() < .8) particles.push({ x: cart.x - Math.cos(cart.angle) * 56, y: cart.y - Math.sin(cart.angle) * 56, vx: rr(-30, 30), vy: rr(-50, -10), t: 0, life: .6, color: "#ffb347", s: rr(3, 7) });
    if (S.quest === 3 && dist(cart, LANDMARKS[1]) < 300) advanceQuest();
  } else {
    const run = keys.shift ? 1.65 : 1, spd = 265 * run;
    let mx = (R ? 1 : 0) - (L ? 1 : 0), my = (D ? 1 : 0) - (U ? 1 : 0);
    const m = Math.hypot(mx, my) || 1;
    P.vx = lerp(P.vx, mx / m * spd * (mx || my ? 1 : 0), dt * 10);
    P.vy = lerp(P.vy, my / m * spd * (mx || my ? 1 : 0), dt * 10);
    P.x = clamp(P.x + P.vx * dt, 50, WORLD.w - 50); P.y = clamp(P.y + P.vy * dt, 50, WORLD.h - 50);
    if (mx) P.dir = mx > 0 ? 1 : -1;
    if (Math.hypot(P.vx, P.vy) > 30) P.walk += dt * (keys.shift ? 13 : 9);
  }
  S.cam.x = lerp(S.cam.x, P.x, dt * 4); S.cam.y = lerp(S.cam.y, P.y, dt * 4);
  // discoveries
  for (const l of LANDMARKS) if (!S.discovered.has(l.id) && dist(P, l) < 340) { S.discovered.add(l.id); floater(P.x, P.y - 140, "Discovered: " + l.name, l.color); gainXp(15); sfx.pickup(); }
  // crystals
  for (const c of crystals) if (!c.got && dist(P, c) < 62) { c.got = true; S.crystalsGot++; S.coins += 10; burst(c.x, c.y - 30, "#6fd3ff", 26, 220); floater(c.x, c.y - 80, "Glow crystal " + S.crystalsGot + "/5", "#6fd3ff"); sfx.pickup(); gainXp(12); if (S.quest === 1 && S.crystalsGot >= 5) advanceQuest(); }
  // slimes AI + damage
  for (const s of slimes) {
    if (s.dead) continue;
    const d = dist(P, s);
    if (d < 380 && !S.driving) { s.vx += (P.x - s.x) / d * 260 * dt; s.vy += (P.y - s.y) / d * 260 * dt; }
    s.vx *= .92; s.vy *= .92; s.x += s.vx * dt; s.y += s.vy * dt;
    if (d < 56 && P.hurt <= 0 && !S.driving) { P.hp--; P.hurt = 1; S.shake = 8; sfx.hurt(); floater(P.x, P.y - 120, "-1 HP", "#ff6b6b"); if (P.hp <= 0) { P.hp = P.maxHp; P.x = 1500; P.y = 2480; say("You wake in Ember Village, patched up by Ana."); } }
  }
  // npc wander + sheep
  for (const n of npcs) { n.x = n.home[0] + Math.sin(S.t * .25 + n.home[0]) * 46; n.y = n.home[1] + Math.cos(S.t * .2 + n.home[1]) * 26; }
  for (const sh of sheep) { sh.t -= dt; if (sh.t <= 0) { sh.t = rr(1.5, 4); sh.vx = rr(-34, 34); sh.vy = rr(-22, 22); } sh.x += sh.vx * dt; sh.y += sh.vy * dt; }
  if (S.quest === 5 && dist(P, LANDMARKS[6]) < 200) say("Press E to light the beacon!");
  updateAmbient(dt);
}
function updateAmbient(dt) {
  for (const p of particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.smoke) p.vy += 260 * dt; }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].t > particles[i].life) particles.splice(i, 1);
  for (const f of floaters) { f.t += dt; f.y -= 42 * dt; }
  for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].t > 2.2) floaters.splice(i, 1);
  for (const c of clouds) { c.x += c.v * dt; if (c.x - c.s > WORLD.w) c.x = -c.s; }
}

/* ---------------- render ---------------- */
function render() {
  const cx = camX(), cy = camY();
  ctx.drawImage(terrain, cx / 2, cy / 2, W / 2, H / 2, 0, 0, W, H);
  ctx.save(); ctx.translate(-cx, -cy);
  // lake sparkle + bridge
  ctx.fillStyle = "rgba(255,255,255,.35)";
  for (let i = 0; i < 26; i++) { const a = i * 2.4 + S.t * .6, lx = lake.x + Math.cos(a) * lake.rx * .72, ly = lake.y + Math.sin(a) * lake.ry * .7; ctx.fillRect(lx, ly + Math.sin(S.t * 3 + i) * 3, 26, 3); }
  ctx.fillStyle = "#8a5a33"; ctx.save(); ctx.translate(2980, 1620); ctx.rotate(-.5); ctx.fillRect(-130, -22, 260, 44); ctx.fillStyle = "#a9713f"; for (let i = -120; i < 130; i += 30) ctx.fillRect(i, -22, 8, 44); ctx.restore();
  // flowers + grass (visible only)
  for (const f of flowers) if (f.x > cx - 30 && f.x < cx + W + 30 && f.y > cy - 30 && f.y < cy + H + 30) { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x + Math.sin(S.t * 2 + f.ph) * 2, f.y, 4, 0, 7); ctx.fill(); }
  ctx.strokeStyle = "rgba(30,90,40,.55)"; ctx.lineWidth = 2;
  for (const gt of grassTufts) if (gt.x > cx - 20 && gt.x < cx + W + 20 && gt.y > cy - 20 && gt.y < cy + H + 20) { const sw = Math.sin(S.t * 2.4 + gt.ph) * 3; ctx.beginPath(); ctx.moveTo(gt.x, gt.y); ctx.lineTo(gt.x + sw, gt.y - 13); ctx.moveTo(gt.x + 5, gt.y); ctx.lineTo(gt.x + 5 - sw, gt.y - 10); ctx.stroke(); }
  // crystals + lanterns
  for (const c of crystals) if (!c.got) { const bob = Math.sin(S.t * 2.4 + c.ph) * 8; glow(c.x, c.y - 34 + bob, 74, "rgba(111,211,255,.9)", .55); ctx.fillStyle = "#6fd3ff"; ctx.beginPath(); ctx.moveTo(c.x, c.y - 72 + bob); ctx.lineTo(c.x + 17, c.y - 34 + bob); ctx.lineTo(c.x, c.y - 4 + bob); ctx.lineTo(c.x - 17, c.y - 34 + bob); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.moveTo(c.x, c.y - 72 + bob); ctx.lineTo(c.x + 8, c.y - 34 + bob); ctx.lineTo(c.x, c.y - 16 + bob); ctx.fill(); }
  for (const l of lanterns) { ctx.fillStyle = "#6b4a2f"; ctx.fillRect(l.x - 4, l.y - 86, 8, 86); if (l.lit) glow(l.x, l.y - 104, 130, "rgba(255,170,60,.95)", .75); ctx.fillStyle = l.lit ? "#ffd166" : "#8a7a5f"; ctx.beginPath(); ctx.ellipse(l.x, l.y - 104, 19, 25, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#7a3b2e"; ctx.lineWidth = 3; ctx.stroke(); if (!l.lit && dist(P, l) < 150) label(l.x, l.y - 150, "E — light lantern", "#ffd166"); }
  // y-sorted world
  const ents = [];
  for (const t of trees) ents.push({ y: t.y, f: () => drawTree(t, false) });
  for (const t of pines) ents.push({ y: t.y, f: () => drawTree(t, true) });
  for (const h of houses) ents.push({ y: h.y, f: () => drawHouse(h) });
  for (const r of rocks) ents.push({ y: r.y, f: () => { shadow(r.x, r.y, 26 * r.s); ctx.fillStyle = "#8d99ae"; ctx.beginPath(); ctx.moveTo(r.x - 28 * r.s, r.y); ctx.lineTo(r.x - 12 * r.s, r.y - 30 * r.s); ctx.lineTo(r.x + 14 * r.s, r.y - 36 * r.s); ctx.lineTo(r.x + 30 * r.s, r.y); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.moveTo(r.x - 12 * r.s, r.y - 30 * r.s); ctx.lineTo(r.x + 14 * r.s, r.y - 36 * r.s); ctx.lineTo(r.x + 4 * r.s, r.y); ctx.fill(); } });
  ents.push({ y: 1200, f: () => drawWindmill(900, 1200) });
  ents.push({ y: 950, f: () => drawCastle(4200, 950) });
  ents.push({ y: 3000, f: () => drawRuins(3600, 3000) });
  ents.push({ y: 760, f: () => drawPeak(2600, 560) });
  for (const n of npcs) ents.push({ y: n.y, f: () => drawPerson(n.x, n.y, n.color, Math.sin(S.t * .5 + n.home[0]) > 0 ? 1 : -1, S.t * 3 + n.home[0], n.name, false) });
  for (const sh of sheep) ents.push({ y: sh.y, f: () => { shadow(sh.x, sh.y + 4, 24); ctx.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(sh.x - 16 + i * 9, sh.y - 20 + Math.sin(S.t * 3 + sh.ph + i) * 2, 13, 0, 7); ctx.fill(); } ctx.fillStyle = "#4a4a4a"; ctx.beginPath(); ctx.arc(sh.x + 26, sh.y - 22, 9, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(sh.x + 24, sh.y - 30, 6, 0, 7); ctx.fill(); } });
  for (const s of slimes) ents.push({ y: s.y, f: () => drawSlime(s) });
  ents.push({ y: cart.y + (S.driving ? 1 : 0), f: drawCart });
  if (!S.driving) ents.push({ y: P.y, f: drawPlayer });
  else ents.push({ y: P.y + 2, f: () => drawPerson(P.x, P.y - 6, "#2471a3", 1, 0, null, true) });
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) if (e.y > cy - 460 && e.y < cy + H + 120) e.f();
  // landmark nameplates
  for (const l of LANDMARKS) if (dist(P, l) < 620 || S.mode === "title") label(l.x, l.y - (l.id === "peak" ? 470 : l.id === "castle" ? 440 : 300), l.icon + " " + l.name, l.color);
  // waypoint + quest marker
  if (S.waypoint) { ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(S.waypoint.x, S.waypoint.y, 16 + Math.sin(S.t * 5) * 4, 0, 7); ctx.stroke(); }
  const qt = QUESTS[S.quest] && QUESTS[S.quest].target && QUESTS[S.quest].target();
  if (qt && S.mode === "play") { const bob = Math.sin(S.t * 4) * 9; glow(qt.x, qt.y - 150 + bob, 60, "rgba(255,209,102,.95)", .8); ctx.fillStyle = "#ffd166"; ctx.font = "bold 44px Georgia,serif"; ctx.textAlign = "center"; ctx.fillText("!", qt.x, qt.y - 132 + bob); }
  // particles + floaters
  for (const p of particles) { ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.smoke ? p.s + p.t * 9 : p.s, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.font = "bold 19px Georgia,serif"; ctx.textAlign = "center";
  for (const f of floaters) { ctx.globalAlpha = clamp(2.2 - f.t, 0, 1); ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillText(f.text, f.x + 2, f.y + 2); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y); }
  ctx.globalAlpha = 1;
  // cloud shadows
  ctx.fillStyle = "rgba(20,40,60,.13)";
  for (const c of clouds) { ctx.beginPath(); ctx.ellipse(c.x, c.y, c.s, c.s * .36, 0, 0, 7); ctx.fill(); }
  ctx.restore();
  // night + weather + vignette
  const dk = darkness();
  if (dk > 0) { ctx.fillStyle = `rgba(10,16,48,${dk})`; ctx.fillRect(0, 0, W, H); for (const f of fireflies) { const fx = f.x - cx + Math.sin(S.t + f.ph) * 30, fy = f.y - cy + Math.cos(S.t * 1.3 + f.ph) * 20; if (fx > 0 && fx < W && fy > 0 && fy < H) glow(fx, fy, 22, "rgba(255,240,150,1)", .5 + Math.sin(S.t * 3 + f.ph) * .4); } }
  const dawn = clamp(1 - Math.abs(S.time - .28) * 9, 0, 1) + clamp(1 - Math.abs(S.time - .74) * 9, 0, 1);
  if (dawn > 0) { ctx.fillStyle = `rgba(255,140,70,${dawn * .16})`; ctx.fillRect(0, 0, W, H); }
  if (S.weather === "rain" && S.mode === "play") { ctx.strokeStyle = "rgba(170,210,255,.55)"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 130; i++) { const rx = (i * 173 + S.t * 620) % W, ry = (i * 271 + S.t * 980) % H; ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 22); } ctx.stroke(); ctx.fillStyle = "rgba(60,80,110,.16)"; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .42, W / 2, H / 2, H * .95);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(8,18,14,.42)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

/* ---------------- HUD / screens ---------------- */
function panel(x, y, w, h, a) { ctx.fillStyle = `rgba(14,26,22,${a || .78})`; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.strokeStyle = "rgba(255,209,102,.55)"; ctx.lineWidth = 2; ctx.stroke(); }
function hud() {
  if (S.mode === "title") return;
  panel(16, 14, 330, 92);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd166"; ctx.font = "bold 19px Georgia,serif";
  ctx.fillText("♥".repeat(Math.ceil(P.hp / 2)) + "♡".repeat(Math.ceil((P.maxHp - P.hp) / 2)), 32, 44);
  ctx.fillStyle = "#fff"; ctx.font = "16px Georgia,serif";
  ctx.fillText(`Lv ${S.level}   ◆ ${S.crystalsGot} crystals   ● ${S.coins} coins`, 32, 70);
  ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.fillRect(32, 80, 290, 9);
  ctx.fillStyle = "#7ee08a"; ctx.fillRect(32, 80, 290 * S.xp / (S.level * 60), 9);
  // quest tracker
  panel(16, 118, 372, 64);
  ctx.fillStyle = "#ffd166"; ctx.font = "bold 15px Georgia,serif"; ctx.fillText("QUEST " + Math.min(S.quest + 1, 6) + " / 6", 32, 142);
  ctx.fillStyle = "#fff"; ctx.font = "17px Georgia,serif"; ctx.fillText(QUESTS[S.quest].text, 32, 166);
  // clock + weather
  panel(W - 212, 14, 196, 58);
  const hh = Math.floor(S.time * 24), mm = Math.floor((S.time * 24 % 1) * 60);
  ctx.fillStyle = "#fff"; ctx.font = "bold 18px Georgia,serif"; ctx.textAlign = "center";
  ctx.fillText(`${S.time > .28 && S.time < .74 ? "☀" : "☾"} Day ${S.day}  ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`, W - 114, 40);
  ctx.font = "14px Georgia,serif"; ctx.fillStyle = "#bfe8ff"; ctx.fillText(S.weather === "rain" ? "🌧 rain over the vale" : "clear skies", W - 114, 62);
  // minimap
  const mx = W - 212, my = 84, mw = 196, mh = 147;
  panel(mx - 6, my - 6, mw + 12, mh + 12, .85);
  ctx.save(); ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.clip();
  ctx.fillStyle = "#3f7d4e"; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = "#57a8cf"; ctx.beginPath(); ctx.ellipse(mx + lake.x / WORLD.w * mw, my + lake.y / WORLD.h * mh, lake.rx / WORLD.w * mw, lake.ry / WORLD.h * mh, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(222,196,147,.8)"; ctx.lineWidth = 2;
  for (const road of roads) { ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(mx + x / WORLD.w * mw, my + y / WORLD.h * mh) : ctx.moveTo(mx + x / WORLD.w * mw, my + y / WORLD.h * mh)); ctx.stroke(); }
  ctx.font = "13px Georgia,serif"; ctx.textAlign = "center";
  for (const l of LANDMARKS) { ctx.fillStyle = l.color; ctx.fillText(l.icon, mx + l.x / WORLD.w * mw, my + l.y / WORLD.h * mh + 4); }
  const qt = QUESTS[S.quest] && QUESTS[S.quest].target && QUESTS[S.quest].target();
  if (qt) { ctx.fillStyle = "#ffd166"; ctx.font = "bold 17px Georgia,serif"; ctx.fillText("!", mx + qt.x / WORLD.w * mw, my + qt.y / WORLD.h * mh + 5); }
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(mx + P.x / WORLD.w * mw, my + P.y / WORLD.h * mh, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = "#2471a3"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  // controls hint
  ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.font = "14px Georgia,serif";
  ctx.fillText("WASD move · Shift run · SPACE sword · E talk / drive / light · M map · click waypoint", W / 2, H - 14);
  if (S.msgT > 0) { panel(W / 2 - 340, H - 92, 680, 46); ctx.fillStyle = "#ffe9a8"; ctx.font = "18px Georgia,serif"; ctx.fillText(S.msg, W / 2, H - 63); }
  if (S.dialog) { panel(190, H - 196, 900, 92, .92); ctx.textAlign = "left"; ctx.fillStyle = "#ffd166"; ctx.font = "bold 19px Georgia,serif"; ctx.fillText(S.dialog.name, 226, H - 160); ctx.fillStyle = "#fff"; ctx.font = "19px Georgia,serif"; ctx.fillText("“" + S.dialog.line + "”", 226, H - 128); }
  if (S.showMap) bigMap();
  if (S.mode === "pause") { ctx.fillStyle = "rgba(8,16,14,.6)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#ffd166"; ctx.font = "bold 54px Georgia,serif"; ctx.textAlign = "center"; ctx.fillText("Paused", W / 2, H / 2); ctx.fillStyle = "#fff"; ctx.font = "20px Georgia,serif"; ctx.fillText("Press P to keep exploring", W / 2, H / 2 + 44); }
  if (S.won) { panel(W / 2 - 330, 96, 660, 104, .9); ctx.textAlign = "center"; ctx.fillStyle = "#ffd166"; ctx.font = "bold 34px Georgia,serif"; ctx.fillText("🏮 The Lantern Festival Begins! 🏮", W / 2, 142); ctx.fillStyle = "#fff"; ctx.font = "18px Georgia,serif"; ctx.fillText(`Vale lit on Day ${S.day} · ${S.discovered.size}/8 landmarks · ${S.crystalsGot} crystals · Lv ${S.level}`, W / 2, 176); }
}
function bigMap() {
  panel(190, 60, 900, 600, .94);
  ctx.fillStyle = "#ffd166"; ctx.font = "bold 30px Georgia,serif"; ctx.textAlign = "center"; ctx.fillText("Map of Embervale", W / 2, 108);
  const mx = 250, my = 130, mw = 780, mh = 480;
  ctx.save(); ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 12); ctx.clip();
  ctx.drawImage(terrain, 0, 0, WORLD.w / 2, WORLD.h / 2, mx, my, mw, mh);
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3;
  for (const road of roads) { ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(mx + x / WORLD.w * mw, my + y / WORLD.h * mh) : ctx.moveTo(mx + x / WORLD.w * mw, my + y / WORLD.h * mh)); ctx.stroke(); }
  ctx.font = "bold 16px Georgia,serif"; ctx.textAlign = "center";
  for (const l of LANDMARKS) { const x = mx + l.x / WORLD.w * mw, y = my + l.y / WORLD.h * mh; ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillText(l.icon + " " + l.name, x + 1, y + 1); ctx.fillStyle = S.discovered.has(l.id) ? l.color : "#cfd8dc"; ctx.fillText(l.icon + " " + l.name, x, y); }
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(mx + P.x / WORLD.w * mw, my + P.y / WORLD.h * mh, 8, 0, 7); ctx.fill(); ctx.strokeStyle = "#e74c3c"; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#fff"; ctx.font = "16px Georgia,serif"; ctx.fillText("Press M to close · golden ! is your quest", W / 2, 640);
}
function titleScreen() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "rgba(10,24,40,.25)"); g.addColorStop(.55, "rgba(10,24,40,.08)"); g.addColorStop(1, "rgba(8,18,14,.72)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.font = "bold 96px Georgia,serif"; ctx.fillText("EMBERVALE", W / 2 + 4, 164);
  const tg = ctx.createLinearGradient(0, 80, 0, 170); tg.addColorStop(0, "#fff3c4"); tg.addColorStop(.55, "#ffd166"); tg.addColorStop(1, "#ff8c42");
  ctx.fillStyle = tg; ctx.fillText("EMBERVALE", W / 2, 160);
  ctx.fillStyle = "#fff"; ctx.font = "italic 27px Georgia,serif";
  ctx.fillText("— The Lantern Vale · a tiny open world —", W / 2, 206);
  panel(W / 2 - 330, 452, 660, 168, .82);
  ctx.fillStyle = "#ffe9a8"; ctx.font = "19px Georgia,serif";
  ctx.fillText("8 landmarks · 6-step festival quest · sword & slimes", W / 2, 492);
  ctx.fillText("drive the ember-cart · crystals · day, night & rain", W / 2, 522);
  ctx.fillStyle = "#fff"; ctx.font = "16px Georgia,serif";
  ctx.fillText("WASD move · Shift run · SPACE sword · E interact · M map", W / 2, 556);
  ctx.fillStyle = "#ffd166"; ctx.font = "bold 25px Georgia,serif";
  if (Math.floor(S.t * 1.6) % 2 === 0) ctx.fillText("▶  Click or press Enter to explore", W / 2, 600);
}

/* ---------------- screenshot scenes (?shot=) ---------------- */
const shot = new URLSearchParams(location.search).get("shot");
function setupShot() {
  if (!shot) return;
  S.mode = "play"; S.discovered = new Set(LANDMARKS.map(l => l.id));
  if (shot === "start") { S.mode = "title"; S.time = .36; S.cam = { x: 2100, y: 2050 }; P.x = 1900; P.y = 2250; }
  if (shot === "play") { S.time = .4; S.quest = 1; S.crystalsGot = 3; S.coins = 85; S.level = 3; P.x = 2750; P.y = 1850; S.cam = { x: 2750, y: 1750 }; cart.x = 2620; cart.y = 1980; lanterns[0].lit = lanterns[2].lit = true; S.lanternsLit = 2; }
  if (shot === "battle") { S.time = .68; S.quest = 2; S.slimesBeat = 2; S.coins = 140; S.level = 4; P.x = 3520; P.y = 2980; P.atk = .12; S.cam = { x: 3580, y: 2920 }; slimes.forEach((s, i) => { s.x = 3520 + [120, 190, -140, 80][i % 4]; s.y = 2980 + [-60, 40, 30, 110][i % 4]; if (i > 5) s.dead = true; }); burst(3640, 2920, "#58d68d", 22, 220); }
  if (shot === "end") { S.quest = 6; S.won = true; S.time = .84; S.crystalsGot = 9; S.coins = 320; S.level = 6; P.x = 2600; P.y = 980; S.cam = { x: 2600, y: 900 }; lanterns.forEach(l => l.lit = true); for (let i = 0; i < 5; i++) burst(2600 + rr(-460, 460), 560 + rr(-120, 160), pick(["#ffd166", "#ff8fab", "#6fd3ff", "#7ee08a"]), 46, 320); }
  S.t = 3.2;
}
setupShot();
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (shot) { S.t += dt; updateAmbient(dt); if (shot === "battle") P.atk = .12; }
  else update(dt);
  if (S.mode === "title" && !shot) { S.t += dt; S.cam.x = 2100 + Math.sin(S.t * .07) * 700; S.cam.y = 2050 + Math.cos(S.t * .05) * 380; updateAmbient(dt); }
  render();
  if (S.mode === "title") titleScreen(); else hud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
