// Double Take celebration effects: a transparent overlay canvas that sits above
// the game picture and never intercepts input. It adds three layers of feedback
// on top of the existing game without touching its logic:
//
//   1. Ambient motes  - a few slow drifting specks of light for atmosphere.
//   2. Find bursts    - a ring pulse plus a spray of sparks where the player
//                       just clicked, fired when the live status line reports
//                       that a difference was found. Bigger streaks throw
//                       more sparks and add a warm flame halo.
//   3. Finale         - confetti and a handful of fireworks when the status
//                       line reports the round is complete.
//
// The module initialises itself when loaded from index.html, and also exports
// init/burst/celebrate so other code can drive it directly if it wants to.
// Everything is drawn with plain canvas paths; there are no image assets.

const PALETTE = ['#ffd166', '#ffb703', '#8ecae6', '#90e0a8', '#ff8fa3', '#f4f1de'];
const FLAME = ['#ff9e00', '#ff6d00', '#ffd166', '#fff3b0'];
const MAX_PARTICLES = 420;

let canvas = null;
let ctx = null;
let width = 0;
let height = 0;
let dpr = 1;
let rafId = 0;
let lastFrame = 0;
let reducedMotion = false;
let started = false;

const sparks = [];
const rings = [];
const motes = [];
const rockets = [];
const lastPointer = { x: 0, y: 0, seen: false };

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function resize() {
  if (!canvas) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seedMotes();
}

function seedMotes() {
  motes.length = 0;
  if (reducedMotion) return;
  const count = Math.max(14, Math.min(42, Math.round((width * height) / 52000)));
  for (let i = 0; i < count; i++) {
    motes.push({
      x: rand(0, width),
      y: rand(0, height),
      r: rand(0.8, 2.4),
      drift: rand(4, 14),
      sway: rand(0.4, 1.4),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.05, 0.16),
    });
  }
}

function addSpark(x, y, angle, speed, life, size, color, gravity) {
  if (sparks.length >= MAX_PARTICLES) sparks.shift();
  sparks.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    age: 0,
    life,
    size,
    color,
    gravity,
    spin: rand(-6, 6),
    tilt: rand(0, Math.PI * 2),
  });
}

// A ring pulse plus a radial spray of sparks at (x, y). `streak` scales the
// celebration: from three finds in a row the spray turns flame-coloured and a
// second, slower halo ring joins in.
export function burst(x, y, streak = 1) {
  if (!ctx) return;
  const hot = streak >= 3;
  const count = reducedMotion ? 10 : Math.min(26 + streak * 9, 84);
  rings.push({ x, y, age: 0, life: 0.55, maxR: hot ? 92 : 64, color: hot ? '#ff9e00' : '#ffd166', width: hot ? 5 : 3.5 });
  if (hot) rings.push({ x, y, age: -0.12, life: 0.8, maxR: 128, color: '#ff6d00', width: 2.5 });
  for (let i = 0; i < count; i++) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(60, hot ? 340 : 250);
    addSpark(x, y, angle, speed, rand(0.45, 1.05), rand(1.6, hot ? 4.2 : 3.4), pick(hot ? FLAME : PALETTE), hot ? -40 : 150);
  }
  // A short fountain of star glints straight up, so a find reads even in
  // peripheral vision while the eyes stay on the other picture.
  for (let i = 0; i < (reducedMotion ? 3 : 9); i++) {
    addSpark(x + rand(-8, 8), y, -Math.PI / 2 + rand(-0.35, 0.35), rand(120, 230), rand(0.5, 0.9), rand(1.2, 2.2), '#fff8e1', 220);
  }
}

// Round-complete celebration: confetti rain from the top edge plus staggered
// fireworks. Safe to call more than once; each call adds one volley.
export function celebrate() {
  if (!ctx) return;
  const confetti = reducedMotion ? 24 : 130;
  for (let i = 0; i < confetti; i++) {
    addSpark(rand(0, width), rand(-height * 0.25, -10), Math.PI / 2 + rand(-0.3, 0.3), rand(50, 150), rand(1.8, 3.2), rand(2.4, 4.6), pick(PALETTE), 60);
  }
  const volleys = reducedMotion ? 2 : 6;
  for (let i = 0; i < volleys; i++) {
    rockets.push({
      x: rand(width * 0.15, width * 0.85),
      y: height + 12,
      vy: rand(-640, -480),
      fuse: rand(0.55, 1.15) + i * 0.22,
      color: pick(PALETTE),
    });
  }
}

function explode(rocket) {
  const count = reducedMotion ? 22 : 64;
  rings.push({ x: rocket.x, y: rocket.y, age: 0, life: 0.7, maxR: 110, color: rocket.color, width: 2.5 });
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
    addSpark(rocket.x, rocket.y, angle, rand(110, 300), rand(0.7, 1.4), rand(1.4, 3), Math.random() < 0.7 ? rocket.color : '#fff8e1', 130);
  }
}

function stepMotes(dt, now) {
  for (const mote of motes) {
    mote.y -= mote.drift * dt;
    mote.x += Math.sin(now * 0.001 * mote.sway + mote.phase) * 9 * dt;
    if (mote.y < -6) {
      mote.y = height + 6;
      mote.x = rand(0, width);
    }
    if (mote.x < -6) mote.x = width + 6;
    if (mote.x > width + 6) mote.x = -6;
    ctx.globalAlpha = mote.alpha * (0.7 + 0.3 * Math.sin(now * 0.002 + mote.phase));
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function stepRings(dt) {
  for (let i = rings.length - 1; i >= 0; i--) {
    const ring = rings[i];
    ring.age += dt;
    if (ring.age < 0) continue;
    const t = ring.age / ring.life;
    if (t >= 1) {
      rings.splice(i, 1);
      continue;
    }
    const eased = 1 - Math.pow(1 - t, 3);
    ctx.globalAlpha = (1 - t) * 0.9;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.width * (1 - t * 0.6);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, 6 + eased * ring.maxR, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function stepSparks(dt) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const spark = sparks[i];
    spark.age += dt;
    if (spark.age >= spark.life) {
      sparks.splice(i, 1);
      continue;
    }
    spark.vy += spark.gravity * dt;
    spark.vx *= 1 - 1.6 * dt;
    spark.vy *= 1 - 0.7 * dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.tilt += spark.spin * dt;
    const fade = 1 - spark.age / spark.life;
    ctx.globalAlpha = Math.min(1, fade * 1.6);
    ctx.fillStyle = spark.color;
    ctx.save();
    ctx.translate(spark.x, spark.y);
    ctx.rotate(spark.tilt);
    const s = spark.size * (0.5 + fade * 0.5);
    ctx.fillRect(-s, -s * 0.45, s * 2, s * 0.9);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function stepRockets(dt) {
  for (let i = rockets.length - 1; i >= 0; i--) {
    const rocket = rockets[i];
    rocket.fuse -= dt;
    rocket.y += rocket.vy * dt;
    rocket.vy += 260 * dt;
    addSpark(rocket.x + rand(-2, 2), rocket.y + 8, Math.PI / 2, rand(20, 60), rand(0.25, 0.5), rand(1, 2), '#ffd166', 40);
    if (rocket.fuse <= 0 || rocket.vy > -60) {
      rockets.splice(i, 1);
      explode(rocket);
    }
  }
}

function frame(now) {
  rafId = requestAnimationFrame(frame);
  const dt = Math.min(0.05, lastFrame ? (now - lastFrame) / 1000 : 0.016);
  lastFrame = now;
  ctx.clearRect(0, 0, width, height);
  stepMotes(dt, now);
  stepRockets(dt);
  stepRings(dt);
  stepSparks(dt);
}

// The game announces finds and round endings through its polite live region
// (#status). Watching that text keeps this layer fully decoupled: no game
// code changes, and screen-reader announcements stay the single source of
// truth for what just happened.
function watchStatus() {
  const status = document.getElementById('status');
  if (!status || typeof MutationObserver === 'undefined') return;
  let previous = '';
  const observer = new MutationObserver(() => {
    const text = (status.textContent || '').trim();
    if (!text || text === previous) return;
    previous = text;
    const lower = text.toLowerCase();
    if (/(complete|finished|well done|you win|all .* found|round over|congratulations)/.test(lower)) {
      celebrate();
      return;
    }
    if (/(found|correct|nice|got it|that's one|difference spotted)/.test(lower)) {
      const streakMatch = lower.match(/streak\D{0,6}(\d+)|(\d+)\s*(?:in a row|streak)/);
      const streak = streakMatch ? Number(streakMatch[1] || streakMatch[2]) || 1 : 1;
      const x = lastPointer.seen ? lastPointer.x : width / 2;
      const y = lastPointer.seen ? lastPointer.y : height / 2;
      burst(x, y, streak);
    }
  });
  observer.observe(status, { childList: true, characterData: true, subtree: true });
}

export function init() {
  if (started || typeof document === 'undefined') return;
  started = true;
  reducedMotion = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  canvas = document.createElement('canvas');
  canvas.id = 'effects-overlay';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;';
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  if (!ctx) return;
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointerdown', (event) => {
    lastPointer.x = event.clientX;
    lastPointer.y = event.clientY;
    lastPointer.seen = true;
  }, { passive: true });
  watchStatus();
  rafId = requestAnimationFrame(frame);
}

export function stop() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
  sparks.length = 0;
  rings.length = 0;
  rockets.length = 0;
  if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
  canvas = null;
  ctx = null;
  started = false;
}

if (typeof window !== 'undefined') {
  window.DoubleTakeEffects = { init, burst, celebrate, stop };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
