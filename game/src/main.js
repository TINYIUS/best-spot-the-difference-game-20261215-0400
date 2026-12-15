// Double Take — a spot-the-difference game. Two near-identical hand-drawn
// pictures sit side by side; click either one where it differs from its
// twin. Four pictures, 8–10 differences each, hints, a clock, a score,
// keyboard magnifier play, generated sound, and no network or assets.

import { BEST_KEY, FIELD, FONT, FRAME, PALETTE, PANELS, SCENE, SCORE, UNLOCK_KEY } from './config.js';
import { SCENES } from './scenes.js';
import { Sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sfx = new Sfx();
const params = new URLSearchParams(location.search);

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function rr(x, y, w, h, r, col) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = col; ctx.fill();
}
function circ(x, y, r, col) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
}
function text(str, x, y, size, col, { align = 'left', weight = 700, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col;
  ctx.fillText(str, x, y);
  ctx.restore();
}

class Game {
  constructor() {
    this.screen = 'title'; // title | play | pause | done | win
    this.level = 0;
    this.score = 0;
    this.scoreAtLevelStart = 0;
    this.best = Number(localStorage.getItem(BEST_KEY)) || 0;
    this.unlocked = Math.min(3, Number(localStorage.getItem(UNLOCK_KEY)) || 0);
    this.frozen = false;
    this.t = 0;
    this.buttons = [];
    this.cursor = { panel: 0, x: 280, y: 220, visible: false };
    this.toast = null;
    this.floaters = [];
    this.particles = [];
    this.wrongMarks = [];
    this.shakeUntil = 0;
    this.shakePanel = 0;
    this.startLevel(0);
    this.screen = 'title';
  }

  get scene() { return SCENES[this.level]; }
  get remaining() { return this.scene.diffs.length - this.found.size; }

  startLevel(i) {
    this.level = i;
    this.found = new Set();
    this.foundAt = new Map();
    this.mistakes = 0;
    this.hintsLeft = SCORE.hintsPerLevel;
    this.hintIdx = -1;
    this.hintUntil = 0;
    this.levelTime = 0;
    this.lastFindAt = 0;
    this.scoreAtLevelStart = this.score;
    this.wrongMarks = [];
    this.floaters = [];
    this.toast = null;
    this.screen = 'play';
    this.announce(`${this.scene.name}. ${this.scene.diffs.length} differences to find.`);
  }

  announce(msg) { statusEl.textContent = msg; }

  say(msg, col = PALETTE.ink) {
    this.toast = { msg, col, until: this.t + 2.6 };
  }

  /** Claim difference i as found. Returns points earned. */
  claim(i, { silent = false, staged = false, panel = 0 } = {}) {
    if (this.found.has(i)) return 0;
    this.found.add(i);
    this.foundAt.set(i, staged ? -10 : this.t);
    let pts = SCORE.find;
    if (!staged && this.levelTime - this.lastFindAt <= SCORE.swiftWindow && this.found.size > 1) {
      pts += SCORE.swiftBonus;
    }
    this.lastFindAt = this.levelTime;
    this.score += pts;
    const d = this.scene.diffs[i];
    if (!silent) {
      sfx.found(this.found.size - 1);
      this.say(`Found ${d.label}!  +${pts}`, PALETTE.goodDark);
      this.announce(`Found ${d.label}. ${this.remaining} remaining.`);
      const p = PANELS[panel];
      this.floaters.push({ x: p.x + d.x, y: p.y + d.y - 30, msg: `+${pts}`, born: this.t, col: PALETTE.good });
      for (let k = 0; k < 22; k++) {
        const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
        this.particles.push({
          x: p.x + d.x, y: p.y + d.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
          born: this.t, life: 0.7 + Math.random() * 0.4,
          col: ['#22c55e', '#ffd93d', '#fb7185', '#7bf1d3'][k % 4], r: 3 + Math.random() * 3.5,
        });
      }
    }
    if (this.remaining === 0 && !staged) this.finishLevel();
    return pts;
  }

  finishLevel() {
    let bonus = SCORE.levelBonus;
    if (this.mistakes === 0 && this.hintsLeft === SCORE.hintsPerLevel) bonus += SCORE.flawlessBonus;
    this.score += bonus;
    this.levelBonus = bonus;
    this.stars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
    if (this.level < 3) {
      this.unlocked = Math.max(this.unlocked, this.level + 1);
      localStorage.setItem(UNLOCK_KEY, String(this.unlocked));
      this.screen = 'done';
      sfx.levelDone();
    } else {
      this.screen = 'win';
      sfx.win();
      if (this.score > this.best) {
        this.best = this.score;
        localStorage.setItem(BEST_KEY, String(this.best));
      }
      for (let k = 0; k < 130; k++) {
        this.particles.push({
          x: Math.random() * FIELD.width, y: -20 - Math.random() * 240,
          vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130,
          born: this.t, life: 2.6 + Math.random() * 1.6,
          col: ['#ffd93d', '#fb7185', '#22c55e', '#7bf1d3', '#b388eb'][k % 5],
          r: 3.5 + Math.random() * 4,
        });
      }
    }
    this.announce(`Picture complete in ${fmtTime(this.levelTime)}. Score ${this.score}.`);
  }

  /** A click/tap/Enter at scene coords (x,y) on panel 0 or 1. */
  guess(panel, x, y) {
    if (this.screen !== 'play') return;
    const diffs = this.scene.diffs;
    let best = -1, bestDist = Infinity;
    diffs.forEach((d, i) => {
      const dist = Math.hypot(x - d.x, y - d.y);
      if (dist <= d.r && dist < bestDist) { best = i; bestDist = dist; }
    });
    if (best >= 0 && !this.found.has(best)) {
      if (best === this.hintIdx) this.hintIdx = -1;
      this.claim(best, { panel });
      return;
    }
    if (best >= 0) { this.say('Already found that one!', PALETTE.muted); sfx.click(); return; }
    // Wrong: penalty, shake, red X.
    this.mistakes++;
    this.score = Math.max(0, this.score + SCORE.wrong);
    this.levelTime += SCORE.wrongTime;
    this.shakePanel = panel;
    this.shakeUntil = this.t + 0.42;
    this.wrongMarks.push({ panel, x, y, until: this.t + 0.9 });
    sfx.wrong();
    this.say(`No difference there — ${SCORE.wrong} pts, +${SCORE.wrongTime}s`, PALETTE.bad);
    this.announce(`Wrong. ${this.remaining} differences remaining.`);
  }

  useHint({ staged = false } = {}) {
    if (this.screen !== 'play' || this.remaining === 0) return;
    if (!staged) {
      if (this.hintsLeft <= 0) { this.say('No hints left on this picture!', PALETTE.bad); return; }
      this.hintsLeft--;
      this.score = Math.max(0, this.score + SCORE.hint);
      sfx.hint();
    } else {
      this.hintsLeft--;
    }
    const open = this.scene.diffs.map((d, i) => i).filter((i) => !this.found.has(i));
    this.hintIdx = open[Math.floor(Math.random() * open.length)];
    this.hintUntil = staged ? Infinity : this.t + 2.8;
    if (!staged) this.say(`Hint: look for ${this.scene.diffs[this.hintIdx].label} (${SCORE.hint} pts)`, '#b45309');
  }

  restartLevel() {
    this.score = this.scoreAtLevelStart;
    this.startLevel(this.level);
  }

  update(dt) {
    if (this.frozen) return;
    this.t += dt;
    if (this.screen === 'play') this.levelTime += dt;
    this.floaters = this.floaters.filter((f) => this.t - f.born < 1.15);
    this.particles = this.particles.filter((p) => this.t - p.born < p.life);
    this.wrongMarks = this.wrongMarks.filter((m) => this.t < m.until);
    if (this.hintIdx >= 0 && this.t > this.hintUntil) this.hintIdx = -1;
  }

  /* ------------------------------ drawing ------------------------------ */

  button(id, x, y, w, h, label, { fill = PALETTE.chip, col = '#fff', size = 17, edge = PALETTE.chipEdge } = {}) {
    rr(x, y, w, h, h / 2, fill);
    ctx.beginPath(); ctx.roundRect(x + 1, y + 1, w - 2, h - 2, h / 2);
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 1, size, col, { align: 'center' });
    this.buttons.push({ id, x, y, w, h });
  }

  draw() {
    this.buttons = [];
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.backdrop2);
    g.addColorStop(1, PALETTE.backdrop);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // faint polka dots on the backdrop
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let x = 24; x < FIELD.width; x += 48) {
      for (let y = 20; y < FIELD.height; y += 48) {
        ctx.beginPath(); ctx.arc(x + ((y / 48) % 2) * 24, y, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    this.drawHeader();
    this.drawPanel(0);
    this.drawPanel(1);
    this.drawCentreCounter();
    this.drawBottom();
    this.drawFx();
    if (this.screen === 'title') this.drawTitle();
    else if (this.screen === 'pause') this.drawPause();
    else if (this.screen === 'done') this.drawDone();
    else if (this.screen === 'win') this.drawWin();
  }

  drawHeader() {
    // Magnifier logo
    circ(46, 44, 21, PALETTE.accent);
    circ(46, 44, 15, '#bfe9ff');
    circ(40, 38, 5, 'rgba(255,255,255,0.85)');
    ctx.beginPath(); ctx.moveTo(60, 58); ctx.lineTo(76, 74);
    ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.stroke();
    text('DOUBLE TAKE', 92, 36, 34, '#ffffff', { weight: 900 });
    text('spot the difference', 94, 66, 17, PALETTE.muted, { weight: 600 });
    // Level pill
    rr(430, 22, 420, 56, 28, 'rgba(255,255,255,0.09)');
    text(this.scene.name, 640, 42, 25, '#ffffff', { align: 'center', weight: 900 });
    text(this.scene.sub, 640, 66, 14.5, PALETTE.muted, { align: 'center', weight: 600 });
    // Stats
    const stat = (x, label, value, col = '#fff') => {
      rr(x, 22, 118, 56, 14, 'rgba(255,255,255,0.09)');
      text(label, x + 59, 38, 12.5, PALETTE.muted, { align: 'center', weight: 800 });
      text(value, x + 59, 62, 24, col, { align: 'center', weight: 900 });
    };
    stat(880, 'SCORE', String(this.score), PALETTE.accent);
    stat(1008, 'TIME', fmtTime(this.levelTime));
    stat(1136, 'MISTAKES', String(this.mistakes), this.mistakes ? '#fda4af' : '#fff');
  }

  drawPanel(panel) {
    const p = PANELS[panel];
    let dx = 0;
    if (this.t < this.shakeUntil && this.shakePanel === panel) {
      dx = Math.sin((this.shakeUntil - this.t) * 55) * 6;
    }
    ctx.save();
    ctx.translate(dx, 0);
    // Frame with soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    rr(p.frameX, p.frameY, FRAME.width, FRAME.height, 18, PALETTE.panel);
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(p.frameX + 1, p.frameY + 1, FRAME.width - 2, FRAME.height - 2, 17);
    ctx.strokeStyle = '#e5d9bd'; ctx.lineWidth = 2; ctx.stroke();
    // Scene, clipped to the inner window
    ctx.save();
    ctx.beginPath(); ctx.roundRect(p.x, p.y, SCENE.width, SCENE.height, 10); ctx.clip();
    ctx.translate(p.x, p.y);
    this.scene.draw(ctx, panel, this.frozen ? 1.3 : this.t);
    ctx.restore();
    // Found markers on both pictures
    this.found.forEach((i) => this.drawMarker(panel, i));
    // Hint ring
    if (this.hintIdx >= 0 && this.screen === 'play') {
      const d = this.scene.diffs[this.hintIdx];
      const pulse = 1 + Math.sin(this.t * 6) * 0.1;
      ctx.beginPath();
      ctx.arc(p.x + d.x, p.y + d.y, d.r * 0.85 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5; ctx.setLineDash([12, 9]); ctx.stroke();
      ctx.setLineDash([]);
    }
    // Wrong-click X marks
    this.wrongMarks.filter((m) => m.panel === panel).forEach((m) => {
      const a = Math.min(1, (m.until - this.t) / 0.4);
      ctx.save(); ctx.globalAlpha = a;
      ctx.strokeStyle = PALETTE.bad; ctx.lineWidth = 6; ctx.lineCap = 'round';
      const r = 15;
      ctx.beginPath();
      ctx.moveTo(p.x + m.x - r, p.y + m.y - r); ctx.lineTo(p.x + m.x + r, p.y + m.y + r);
      ctx.moveTo(p.x + m.x + r, p.y + m.y - r); ctx.lineTo(p.x + m.x - r, p.y + m.y + r);
      ctx.stroke();
      ctx.restore();
    });
    // Keyboard / mouse magnifier cursor
    if (this.cursor.visible && this.cursor.panel === panel && this.screen === 'play') {
      const cx = p.x + this.cursor.x, cy = p.y + this.cursor.y;
      circ(cx, cy, 24, 'rgba(191,233,255,0.20)');
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34,48,77,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 17, cy + 17); ctx.lineTo(cx + 32, cy + 32);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
      circ(cx, cy, 2.6, '#ffffff');
    }
    ctx.restore();
  }

  drawMarker(panel, i) {
    const p = PANELS[panel];
    const d = this.scene.diffs[i];
    const age = this.t - (this.foundAt.get(i) ?? 0);
    const pop = age < 0.32 ? 0.5 + (age / 0.32) * 0.62 - Math.max(0, age - 0.22) * 1.2 : 1;
    const r = Math.max(24, d.r * 0.66) * pop;
    const x = p.x + d.x, y = p.y + d.y;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.good; ctx.lineWidth = 4.6; ctx.stroke();
    // Check badge
    const bx = x + r * 0.78, by = y - r * 0.78;
    circ(bx, by, 13, PALETTE.good);
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + 0.5); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 6.5, by - 5);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }

  drawCentreCounter() {
    const cx = 640, cy = 336;
    // Found pill above
    rr(cx - 38, cy - 128, 76, 34, 17, 'rgba(255,255,255,0.10)');
    text(`${this.found.size}/${this.scene.diffs.length}`, cx, cy - 110, 19, '#fff', { align: 'center', weight: 900 });
    text('FOUND', cx, cy - 142, 12, PALETTE.muted, { align: 'center', weight: 800 });
    // Big remaining counter — the heart of the HUD
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    circ(cx, cy, 37, this.remaining ? PALETTE.accent : PALETTE.good);
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, 37, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3.4; ctx.stroke();
    text(String(this.remaining), cx, cy - 7, 42, PALETTE.ink, { align: 'center', weight: 900 });
    text(this.remaining === 1 ? 'LEFT!' : 'LEFT', cx, cy + 20, 14, PALETTE.ink, { align: 'center', weight: 900 });
    text('differences', cx, cy + 62, 13, PALETTE.muted, { align: 'center', weight: 700 });
    text('remaining', cx, cy + 80, 13, PALETTE.muted, { align: 'center', weight: 700 });
    // Progress dots down the centre column
    this.scene.diffs.forEach((d, i) => {
      circ(cx, cy + 116 + i * 17, 5.5, this.found.has(i) ? PALETTE.good : 'rgba(255,255,255,0.28)');
    });
  }

  drawBottom() {
    // Checklist chips: found differences are named, the rest stay "?"
    const chips = this.scene.diffs.map((d, i) => ({
      label: this.found.has(i) ? `✓ ${d.label}` : '? ? ?',
      found: this.found.has(i),
    }));
    ctx.font = `700 14.5px ${FONT}`;
    const widths = chips.map((ch) => ctx.measureText(ch.label).width + 26);
    const rows = [[]];
    let rowW = 0;
    chips.forEach((ch, i) => {
      if (rowW + widths[i] > 660 && rows[rows.length - 1].length) { rows.push([]); rowW = 0; }
      rows[rows.length - 1].push(i);
      rowW += widths[i] + 8;
    });
    rows.forEach((row, ri) => {
      const total = row.reduce((s, i) => s + widths[i] + 8, -8);
      let x = 575 - total / 2;
      const y = 592 + ri * 38;
      row.forEach((i) => {
        rr(x, y, widths[i], 30, 15, chips[i].found ? 'rgba(34,197,94,0.22)' : 'rgba(255,255,255,0.08)');
        text(chips[i].label, x + widths[i] / 2, y + 16, 14.5,
          chips[i].found ? '#86efac' : PALETTE.muted, { align: 'center' });
        x += widths[i] + 8;
      });
    });
    text('Click either picture where it differs · Arrows + Enter also work · H hint · P pause · M sound',
      575, 592 + rows.length * 38 + 14, 15, PALETTE.muted, { align: 'center', weight: 600 });
    // Toast
    if (this.toast && (this.frozen || this.t < this.toast.until)) {
      ctx.font = `800 19px ${FONT}`;
      const w = ctx.measureText(this.toast.msg).width + 44;
      rr(575 - w / 2, 540, w, 38, 19, 'rgba(253,246,233,0.96)');
      text(this.toast.msg, 575, 560, 19, this.toast.col, { align: 'center', weight: 800 });
    }
    // Buttons, bottom right
    this.button('hint', 916, 596, 156, 46, `Hint ×${this.hintsLeft}`,
      { fill: this.hintsLeft ? '#b45309' : PALETTE.chip, edge: '#d97706', size: 18 });
    this.button('pause', 1084, 596, 80, 46, '❚❚', { size: 17 });
    this.button('mute', 1176, 596, 80, 46, sfx.muted ? '♪ off' : '♪ on', { size: 19 });
    this.button('restart', 916, 654, 156, 42, '↺ Restart', { size: 16 });
    this.button('menu', 1084, 654, 172, 42, '☰ Pictures', { size: 16 });
    // Picture picker, bottom left
    text('PICTURE', 28, 606, 12, PALETTE.muted, { weight: 800 });
    SCENES.forEach((s, i) => {
      const x = 24 + i * 52, y = 620;
      const locked = i > this.unlocked;
      circ(x + 22, y + 22, 22, i === this.level ? PALETTE.accent : 'rgba(255,255,255,0.10)');
      text(locked ? '–' : String(i + 1), x + 22, y + 23, locked ? 15 : 20,
        i === this.level ? PALETTE.ink : '#fff', { align: 'center', weight: 900 });
      if (!locked) this.buttons.push({ id: `level${i}`, x, y, w: 44, h: 44 });
    });
  }

  drawFx() {
    this.particles.forEach((p) => {
      const age = this.t - p.born;
      const x = p.x + p.vx * age, y = p.y + p.vy * age + 130 * age * age;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / p.life);
      circ(x, y, p.r, p.col);
      ctx.restore();
    });
    this.floaters.forEach((f) => {
      const age = this.t - f.born;
      text(f.msg, f.x, f.y - age * 46, 26, f.col,
        { align: 'center', weight: 900, alpha: Math.max(0, 1 - age / 1.15) });
    });
  }

  overlayCard(w, h) {
    ctx.fillStyle = 'rgba(10,16,32,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const x = (FIELD.width - w) / 2, y = (FIELD.height - h) / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 12;
    rr(x, y, w, h, 26, PALETTE.panel);
    ctx.restore();
    return { x, y };
  }

  drawTitle() {
    const { x, y } = this.overlayCard(640, 500);
    text('DOUBLE TAKE', 640, y + 64, 56, PALETTE.ink, { align: 'center', weight: 900 });
    text('spot the difference', 640, y + 104, 22, '#b45309', { align: 'center', weight: 800 });
    const lines = [
      'Two pictures that look the same… but aren\'t.',
      'Click either picture on every spot where they differ.',
      'Find them all to move on — 4 pictures, trickier each time.',
      '',
      '✓  +100 per find, swift finds earn a bonus',
      '✗  Wrong clicks cost 25 pts and add 5 seconds',
      '◉  3 hints per picture · arrows + Enter work too',
    ];
    lines.forEach((ln, i) =>
      text(ln, 640, y + 152 + i * 31, 19, i < 3 ? '#44557a' : PALETTE.ink, { align: 'center', weight: i < 3 ? 600 : 700 }));
    this.button('play', 640 - 130, y + 388, 260, 60, '▶  Start spotting',
      { fill: PALETTE.good, edge: PALETTE.goodDark, size: 23 });
    if (this.best) text(`Best total score: ${this.best}`, 640, y + 472, 16, '#8a7a55', { align: 'center', weight: 700 });
    void x;
  }

  drawPause() {
    const { y } = this.overlayCard(440, 340);
    text('Paused', 640, y + 66, 42, PALETTE.ink, { align: 'center', weight: 900 });
    text(`${this.scene.name} · ${this.remaining} differences remaining`, 640, y + 108, 18, '#44557a', { align: 'center', weight: 600 });
    this.button('resume', 640 - 120, y + 140, 240, 54, '▶  Keep spotting', { fill: PALETTE.good, edge: PALETTE.goodDark, size: 20 });
    this.button('restart', 640 - 120, y + 206, 240, 48, '↺  Restart picture', { size: 18 });
    this.button('menu', 640 - 120, y + 264, 240, 48, '☰  All pictures', { size: 18 });
  }

  drawDone() {
    const { y } = this.overlayCard(540, 420);
    text('Picture complete!', 640, y + 58, 40, PALETTE.ink, { align: 'center', weight: 900 });
    for (let i = 0; i < 3; i++) {
      text('★', 640 + (i - 1) * 64, y + 116, 54, i < this.stars ? PALETTE.accent : '#ddd2b8', { align: 'center', weight: 900 });
    }
    const rows = [
      [`${this.scene.name} solved in`, fmtTime(this.levelTime)],
      ['Mistakes', String(this.mistakes)],
      ['Completion bonus', `+${this.levelBonus}`],
      ['Score so far', String(this.score)],
    ];
    rows.forEach(([k, val], i) => {
      text(k, 640 - 150, y + 172 + i * 34, 19, '#44557a', { weight: 600 });
      text(val, 640 + 150, y + 172 + i * 34, 19, PALETTE.ink, { align: 'right', weight: 900 });
    });
    this.button('next', 640 - 140, y + 322, 280, 58, `Next: ${SCENES[this.level + 1].name} ▶`,
      { fill: PALETTE.good, edge: PALETTE.goodDark, size: 20 });
  }

  drawWin() {
    const { y } = this.overlayCard(580, 440);
    text('★  Eagle Eye!  ★', 640, y + 66, 48, PALETTE.ink, { align: 'center', weight: 900 });
    text('You spotted every difference in all four pictures.', 640, y + 112, 19, '#44557a', { align: 'center', weight: 600 });
    text('FINAL SCORE', 640, y + 168, 15, '#b45309', { align: 'center', weight: 900 });
    text(String(this.score), 640, y + 216, 72, PALETTE.ink, { align: 'center', weight: 900 });
    text(this.score >= this.best ? 'A new best score!' : `Best score: ${this.best}`,
      640, y + 266, 18, '#44557a', { align: 'center', weight: 700 });
    this.button('again', 640 - 130, y + 300, 260, 58, '↺  Play again',
      { fill: PALETTE.good, edge: PALETTE.goodDark, size: 21 });
    this.button('menu', 640 - 130, y + 370, 260, 46, '☰  All pictures', { size: 17 });
  }

  /* ------------------------------ input ------------------------------ */

  press(id) {
    sfx.ensure();
    if (id === 'play') { this.score = 0; this.startLevel(0); sfx.click(); }
    else if (id === 'again') { this.score = 0; this.startLevel(0); }
    else if (id === 'next') this.startLevel(this.level + 1);
    else if (id === 'resume') this.screen = 'play';
    else if (id === 'pause') { if (this.screen === 'play') this.screen = 'pause'; }
    else if (id === 'restart') this.restartLevel();
    else if (id === 'menu') { this.screen = 'title'; }
    else if (id === 'hint') this.useHint();
    else if (id === 'mute') { sfx.muted = !sfx.muted; if (!sfx.muted) sfx.click(); }
    else if (id.startsWith('level')) {
      const i = Number(id.slice(5));
      if (i !== this.level) { this.score = 0; this.startLevel(i); }
    }
  }
}

const game = new Game();
if (params.has('shot')) stageShot(game, params);

/* Canvas sizing: letterbox the 1280x720 field into the window. */
let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  view.ox = (canvas.width - FIELD.width * view.scale) / 2;
  view.oy = (canvas.height - FIELD.height * view.scale) / 2;
}
addEventListener('resize', resize);
resize();

function toField(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}
function panelAt(x, y) {
  for (let i = 0; i < 2; i++) {
    const p = PANELS[i];
    if (x >= p.x && x < p.x + SCENE.width && y >= p.y && y < p.y + SCENE.height) {
      return { panel: i, x: x - p.x, y: y - p.y };
    }
  }
  return null;
}

canvas.addEventListener('pointermove', (e) => {
  const f = toField(e);
  const hit = panelAt(f.x, f.y);
  if (hit) game.cursor = { panel: hit.panel, x: hit.x, y: hit.y, visible: true };
  else game.cursor.visible = false;
});
canvas.addEventListener('pointerdown', (e) => {
  sfx.ensure();
  const f = toField(e);
  // Buttons first (drawn last frame), topmost last.
  for (let i = game.buttons.length - 1; i >= 0; i--) {
    const b = game.buttons[i];
    if (f.x >= b.x && f.x < b.x + b.w && f.y >= b.y && f.y < b.y + b.h) {
      game.press(b.id);
      return;
    }
  }
  const hit = panelAt(f.x, f.y);
  if (hit) {
    game.cursor = { panel: hit.panel, x: hit.x, y: hit.y, visible: true };
    game.guess(hit.panel, hit.x, hit.y);
  }
});

addEventListener('keydown', (e) => {
  sfx.ensure();
  const k = e.key.toLowerCase();
  if (k === 'm') { sfx.muted = !sfx.muted; return; }
  if (game.screen === 'title' && (k === 'enter' || k === ' ')) { game.press('play'); return; }
  if (game.screen === 'done' && k === 'enter') { game.press('next'); return; }
  if (game.screen === 'win' && k === 'enter') { game.press('again'); return; }
  if (k === 'p' || k === 'escape') {
    if (game.screen === 'play') game.screen = 'pause';
    else if (game.screen === 'pause') game.screen = 'play';
    return;
  }
  if (game.screen !== 'play') return;
  const step = e.shiftKey ? 4 : 16;
  const cur = game.cursor;
  cur.visible = true;
  if (k === 'arrowleft') cur.x = Math.max(0, cur.x - step);
  else if (k === 'arrowright') cur.x = Math.min(SCENE.width, cur.x + step);
  else if (k === 'arrowup') cur.y = Math.max(0, cur.y - step);
  else if (k === 'arrowdown') cur.y = Math.min(SCENE.height, cur.y + step);
  else if (k === 'tab') { cur.panel = 1 - cur.panel; }
  else if (k === 'enter' || k === ' ') game.guess(cur.panel, cur.x, cur.y);
  else if (k === 'h') game.useHint();
  else if (k === 'r') game.restartLevel();
  else return;
  e.preventDefault();
});

let last = performance.now();
let frozenFrames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  game.draw();
  // Screenshot staging is frozen: draw a few frames, then stop, so headless
  // screenshot tools can tell the page is finished.
  if (!game.frozen || ++frozenFrames < 6) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
