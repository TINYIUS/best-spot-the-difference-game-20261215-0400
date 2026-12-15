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
    this.streak = 0; // consecutive finds without a mistake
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
    this.streak++;
    let pts = SCORE.find;
    const swift = !staged && this.levelTime - this.lastFindAt <= SCORE.swiftWindow && this.found.size > 1;
    if (swift) pts += SCORE.swiftBonus;
    this.lastFindAt = this.levelTime;
    this.score += pts;
    const d = this.scene.diffs[i];
    if (!silent) {
      sfx.found(this.found.size - 1, swift);
      const streakNote = this.streak >= 3 ? `  ·  streak ×${this.streak}` : '';
      this.say(`Found ${d.label}!  +${pts}${swift ? ' swift!' : ''}${streakNote}`, PALETTE.goodDark);
      this.announce(`Found ${d.label}. ${this.remaining} remaining.`);
      const p = PANELS[panel];
      this.floaters.push({
        x: p.x + d.x, y: p.y + d.y - 30,
        msg: swift ? `SWIFT +${pts}` : `+${pts}`, born: this.t, col: swift ? PALETTE.accent : PALETTE.good,
      });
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
    // Wrong: penalty, shake, red X, streak broken.
    this.mistakes++;
    this.streak = 0;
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
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.42)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    rr(x, y, w, h, h / 2, fill);
    ctx.restore();
    // glossy top half + crisp rim, so buttons read as physical pills
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.clip();
    const sheen = ctx.createLinearGradient(0, y, 0, y + h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.30)');
    sheen.addColorStop(0.48, 'rgba(255,255,255,0.06)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.20)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(x + 1, y + 1, w - 2, h - 2, h / 2);
    ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(x + 3.5, y + 3.5, w - 7, h - 7, h / 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 1, size, col, { align: 'center' });
    this.buttons.push({ id, x, y, w, h });
  }

  draw() {
    this.buttons = [];
    const g = ctx.createLinearGradient(0, 0, FIELD.width, FIELD.height);
    g.addColorStop(0, '#2a4070');
    g.addColorStop(0.5, PALETTE.backdrop2);
    g.addColorStop(1, '#0c1529');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // ambient colour glows: teal top-left, rose top-right, gold low centre
    const glow = (x, y, r, col) => {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    glow(120, 40, 460, 'rgba(45,212,191,0.16)');
    glow(1180, 30, 440, 'rgba(251,113,133,0.14)');
    glow(640, 740, 560, 'rgba(255,183,3,0.12)');
    // faint polka dots + a sprinkle of tiny stars on the backdrop
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let x = 24; x < FIELD.width; x += 48) {
      for (let y = 20; y < FIELD.height; y += 48) {
        ctx.beginPath(); ctx.arc(x + ((y / 48) % 2) * 24, y, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (let i = 0; i < 46; i++) {
      const x = ((i * 173) % 1240) + 20, y = ((i * 97) % 680) + 16;
      const tw = this.frozen ? 0.5 : 0.3 + 0.5 * Math.abs(Math.sin(this.t * 1.3 + i * 1.7));
      ctx.fillStyle = `rgba(255,240,200,${tw * 0.55})`;
      ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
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

  /** A frosted-glass pill with a rim and top sheen. */
  glass(x, y, w, h, r) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6, r);
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(x + 5, y + 3, w - 10, h * 0.42, r * 0.8);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
  }

  drawHeader() {
    // Magnifier logo with a gold glow
    const lg = ctx.createRadialGradient(46, 44, 0, 46, 44, 52);
    lg.addColorStop(0, 'rgba(255,183,3,0.4)'); lg.addColorStop(1, 'rgba(255,183,3,0)');
    ctx.fillStyle = lg; ctx.fillRect(-6, -8, 104, 104);
    circ(46, 44, 21, PALETTE.accent);
    circ(46, 44, 15, '#bfe9ff');
    circ(40, 38, 5, 'rgba(255,255,255,0.9)');
    ctx.beginPath(); ctx.arc(46, 44, 18, Math.PI * 0.9, Math.PI * 1.55);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(60, 58); ctx.lineTo(76, 74);
    ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.stroke();
    // Title in a warm gradient, with a soft drop shadow
    ctx.save();
    ctx.font = `900 34px ${FONT}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    const tg = ctx.createLinearGradient(92, 18, 92, 54);
    tg.addColorStop(0, '#ffffff'); tg.addColorStop(1, '#ffd98a');
    ctx.fillStyle = tg;
    ctx.fillText('DOUBLE TAKE', 92, 36);
    ctx.restore();
    text('spot the difference', 94, 66, 17, PALETTE.muted, { weight: 600 });
    // Level pill
    this.glass(430, 22, 420, 56, 28);
    text(this.scene.name, 640, 42, 25, '#ffffff', { align: 'center', weight: 900 });
    text(this.scene.sub, 640, 66, 14.5, PALETTE.muted, { align: 'center', weight: 600 });
    // Stats
    const stat = (x, label, value, col = '#fff') => {
      this.glass(x, 22, 118, 56, 14);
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
    // Gallery frame: warm gradient mat, gold pinstripe, corner studs
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    const fg = ctx.createLinearGradient(p.frameX, p.frameY, p.frameX, p.frameY + FRAME.height);
    fg.addColorStop(0, '#fffaf0'); fg.addColorStop(0.55, PALETTE.panel); fg.addColorStop(1, '#ecd9ae');
    ctx.beginPath(); ctx.roundRect(p.frameX, p.frameY, FRAME.width, FRAME.height, 18);
    ctx.fillStyle = fg; ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(p.frameX + 1, p.frameY + 1, FRAME.width - 2, FRAME.height - 2, 17);
    ctx.strokeStyle = '#d9c48f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(p.x - 5, p.y - 5, SCENE.width + 10, SCENE.height + 10, 13);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.4; ctx.stroke();
    [[p.frameX + 13, p.frameY + 13], [p.frameX + FRAME.width - 13, p.frameY + 13],
     [p.frameX + 13, p.frameY + FRAME.height - 13],
     [p.frameX + FRAME.width - 13, p.frameY + FRAME.height - 13]].forEach(([x, y]) => {
      circ(x, y, 3.6, PALETTE.gold);
      circ(x - 1.2, y - 1.2, 1.4, '#fff3d6');
    });
    // Scene, clipped to the inner window
    ctx.save();
    ctx.beginPath(); ctx.roundRect(p.x, p.y, SCENE.width, SCENE.height, 10); ctx.clip();
    ctx.save();
    ctx.translate(p.x, p.y);
    this.scene.draw(ctx, panel, this.frozen ? 1.3 : this.t);
    ctx.restore();
    // inner bevel shadow + a whisper of glass sheen over the picture
    const bevel = ctx.createLinearGradient(0, p.y, 0, p.y + 26);
    bevel.addColorStop(0, 'rgba(20,28,50,0.20)'); bevel.addColorStop(1, 'rgba(20,28,50,0)');
    ctx.fillStyle = bevel; ctx.fillRect(p.x, p.y, SCENE.width, 26);
    ctx.beginPath();
    ctx.moveTo(p.x + 60, p.y + SCENE.height); ctx.lineTo(p.x + 300, p.y);
    ctx.lineTo(p.x + 420, p.y); ctx.lineTo(p.x + 180, p.y + SCENE.height);
    ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(p.x, p.y, SCENE.width, SCENE.height, 10);
    ctx.strokeStyle = 'rgba(90,70,40,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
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
      // gold-rimmed magnifier with glass shine and crosshair ticks
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 3;
      circ(cx, cy, 25, 'rgba(191,233,255,0.18)');
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(cx + 18, cy + 18); ctx.lineTo(cx + 35, cy + 35);
      ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 18, cy + 18); ctx.lineTo(cx + 35, cy + 35);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 25, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 25, Math.PI * 0.85, Math.PI * 1.6);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - 8, cy - 9, 9, Math.PI * 0.8, Math.PI * 1.5);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
      [[0, -31, 0, -25], [0, 25, 0, 31], [-31, 0, -25, 0], [25, 0, 31, 0]].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(cx + x1, cy + y1); ctx.lineTo(cx + x2, cy + y2);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.6; ctx.stroke();
      });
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
    // celebratory glow + a slowly turning dashed halo
    const mg = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.55);
    mg.addColorStop(0, 'rgba(34,197,94,0.20)'); mg.addColorStop(1, 'rgba(34,197,94,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(x, y, r * 1.55, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.frozen ? 0.6 : this.t * 0.7);
    ctx.beginPath(); ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,217,61,0.75)'; ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 9]); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.good; ctx.lineWidth = 4.6; ctx.stroke();
    // Check badge with a sparkle
    const bx = x + r * 0.78, by = y - r * 0.78;
    ctx.save();
    ctx.shadowColor = 'rgba(21,128,61,0.55)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    circ(bx, by, 13, PALETTE.good);
    ctx.restore();
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + 0.5); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 6.5, by - 5);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }

  drawCentreCounter() {
    const cx = 640, cy = 336;
    // Found pill above
    this.glass(cx - 38, cy - 128, 76, 34, 17);
    text(`${this.found.size}/${this.scene.diffs.length}`, cx, cy - 110, 19, '#fff', { align: 'center', weight: 900 });
    text('FOUND', cx, cy - 142, 12, PALETTE.muted, { align: 'center', weight: 800 });
    // Progress arc around the counter: gold as the picture fills in
    const frac = this.found.size / this.scene.diffs.length;
    ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 6; ctx.stroke();
    if (frac > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, 46, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.strokeStyle = PALETTE.good; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    }
    // Big remaining counter — the heart of the HUD
    ctx.save();
    ctx.shadowColor = this.remaining ? 'rgba(255,183,3,0.5)' : 'rgba(34,197,94,0.55)';
    ctx.shadowBlur = 22; ctx.shadowOffsetY = 5;
    const cg = ctx.createRadialGradient(cx - 12, cy - 14, 4, cx, cy, 40);
    if (this.remaining) { cg.addColorStop(0, '#ffe29a'); cg.addColorStop(1, '#f59e0b'); }
    else { cg.addColorStop(0, '#bbf7d0'); cg.addColorStop(1, PALETTE.good); }
    ctx.beginPath(); ctx.arc(cx, cy, 37, 0, Math.PI * 2);
    ctx.fillStyle = cg; ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, 37, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3.4; ctx.stroke();
    text(String(this.remaining), cx, cy - 7, 42, PALETTE.ink, { align: 'center', weight: 900 });
    text(this.remaining === 1 ? 'LEFT!' : 'LEFT', cx, cy + 20, 14, PALETTE.ink, { align: 'center', weight: 900 });
    text('differences', cx, cy + 66, 13, PALETTE.muted, { align: 'center', weight: 700 });
    text('remaining', cx, cy + 84, 13, PALETTE.muted, { align: 'center', weight: 700 });
    // Streak flame pill once three finds land in a row
    if (this.streak >= 3 && this.screen === 'play') {
      const pulse = this.frozen ? 1 : 1 + Math.sin(this.t * 7) * 0.05;
      ctx.save();
      ctx.translate(cx, cy + 112); ctx.scale(pulse, pulse);
      rr(-40, -15, 80, 30, 15, '#c2410c');
      ctx.beginPath(); ctx.roundRect(-40, -15, 80, 15, 15);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
      text(`STREAK ×${this.streak}`, 0, 1, 14.5, '#fff7ed', { align: 'center', weight: 900 });
      ctx.restore();
    }
    // Progress dots down the centre column
    this.scene.diffs.forEach((d, i) => {
      const y = cy + 140 + i * 11.5;
      if (this.found.has(i)) {
        circ(cx, y, 4.8, PALETTE.good);
        circ(cx - 1.6, y - 1.6, 1.7, 'rgba(255,255,255,0.8)');
      } else {
        ctx.beginPath(); ctx.arc(cx, y, 4.2, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.8; ctx.stroke();
      }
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
        rr(x, y, widths[i], 30, 15, chips[i].found ? 'rgba(34,197,94,0.24)' : 'rgba(255,255,255,0.07)');
        ctx.beginPath(); ctx.roundRect(x + 0.8, y + 0.8, widths[i] - 1.6, 28.4, 14);
        ctx.strokeStyle = chips[i].found ? 'rgba(134,239,172,0.55)' : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1.5; ctx.stroke();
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
    // Picture picker, bottom left: live miniatures of each picture
    text('PICTURE', 28, 602, 12, PALETTE.muted, { weight: 800 });
    SCENES.forEach((s, i) => {
      const x = 22 + i * 56, y = 614, w = 50, h = 42;
      const locked = i > this.unlocked;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      rr(x - 2.5, y - 2.5, w + 5, h + 5, 9, i === this.level ? PALETTE.accent : '#e8dcc2');
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.clip();
      ctx.translate(x, y);
      ctx.scale(w / SCENE.width, h / SCENE.height);
      s.draw(ctx, 0, 1.3);
      ctx.restore();
      if (locked) {
        rr(x, y, w, h, 7, 'rgba(16,24,46,0.68)');
        ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2 - 4, 6.5, Math.PI, 0);
        ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.4; ctx.stroke();
        rr(x + w / 2 - 8.5, y + h / 2 - 4, 17, 13, 3, '#ffd98a');
        circ(x + w / 2, y + h / 2 + 2.5, 2.6, PALETTE.ink);
      }
      circ(x + w - 2, y + 2, 10, i === this.level ? PALETTE.accent : PALETTE.chip);
      ctx.beginPath(); ctx.arc(x + w - 2, y + 2, 10, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.8; ctx.stroke();
      text(String(i + 1), x + w - 2, y + 3, 13,
        i === this.level ? PALETTE.ink : '#fff', { align: 'center', weight: 900 });
      if (!locked) this.buttons.push({ id: `level${i}`, x: x - 3, y: y - 3, w: w + 6, h: h + 6 });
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
    ctx.fillStyle = 'rgba(8,13,28,0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const x = (FIELD.width - w) / 2, y = (FIELD.height - h) / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 38; ctx.shadowOffsetY = 14;
    const cg = ctx.createLinearGradient(0, y, 0, y + h);
    cg.addColorStop(0, '#fffaf0'); cg.addColorStop(1, '#f3e3bd');
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 26);
    ctx.fillStyle = cg; ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 20);
    ctx.strokeStyle = 'rgba(201,154,74,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    // gold corner studs, matching the picture frames
    [[x + 20, y + 20], [x + w - 20, y + 20], [x + 20, y + h - 20], [x + w - 20, y + h - 20]]
      .forEach(([sx, sy]) => { circ(sx, sy, 4, PALETTE.gold); circ(sx - 1.3, sy - 1.3, 1.5, '#fff3d6'); });
    return { x, y };
  }

  drawTitle() {
    const { x, y } = this.overlayCard(860, 556);
    // magnifier badge beside the title
    circ(430, y + 56, 27, PALETTE.accent);
    circ(430, y + 56, 19, '#bfe9ff');
    circ(422, y + 48, 6.5, 'rgba(255,255,255,0.9)');
    ctx.beginPath(); ctx.moveTo(449, y + 75); ctx.lineTo(468, y + 94);
    ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.stroke();
    ctx.save();
    ctx.font = `900 58px ${FONT}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tg = ctx.createLinearGradient(0, y + 26, 0, y + 86);
    tg.addColorStop(0, '#31456e'); tg.addColorStop(1, PALETTE.ink);
    ctx.fillStyle = tg;
    ctx.fillText('DOUBLE TAKE', 488, y + 58);
    ctx.restore();
    text('spot the difference · two pictures, a handful of quiet lies', 640, y + 106, 20,
      '#b45309', { align: 'center', weight: 800 });
    // The four pictures as framed previews — click one to start there
    SCENES.forEach((s, i) => {
      const w = 186, h = 146, px = x + 34 + i * (w + 16), py = y + 132;
      const locked = i > this.unlocked;
      ctx.save();
      ctx.shadowColor = 'rgba(90,65,30,0.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
      rr(px - 5, py - 5, w + 10, h + 10, 12, '#fffaf0');
      ctx.restore();
      ctx.beginPath(); ctx.roundRect(px - 5, py - 5, w + 10, h + 10, 12);
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(px, py, w, h, 8); ctx.clip();
      ctx.translate(px, py);
      ctx.scale(w / SCENE.width, h / SCENE.height);
      s.draw(ctx, 0, this.frozen ? 1.3 : this.t);
      ctx.restore();
      if (locked) {
        rr(px, py, w, h, 8, 'rgba(16,24,46,0.55)');
        ctx.beginPath(); ctx.arc(px + w / 2, py + h / 2 - 8, 11, Math.PI, 0);
        ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 5; ctx.stroke();
        rr(px + w / 2 - 14, py + h / 2 - 8, 28, 21, 4, '#ffd98a');
        circ(px + w / 2, py + h / 2 + 2, 4, PALETTE.ink);
      }
      text(s.name, px + w / 2, py + h + 26, 17.5, PALETTE.ink, { align: 'center', weight: 900 });
      text(`${s.diffs.length} differences`, px + w / 2, py + h + 48, 14.5, '#8a7a55',
        { align: 'center', weight: 700 });
      if (!locked) this.buttons.push({ id: `level${i}`, x: px - 5, y: py - 5, w: w + 10, h: h + 10 });
    });
    const lines = [
      'Click either picture on every spot where they differ — find them all to move on.',
      '✓ +100 a find, swift bonus   ·   ✗ wrong click −25 pts, +5s   ·   ◉ 3 hints a picture',
    ];
    lines.forEach((ln, i) =>
      text(ln, 640, y + 378 + i * 30, 17, i ? PALETTE.ink : '#44557a',
        { align: 'center', weight: i ? 700 : 600 }));
    this.button('play', 640 - 150, y + 442, 300, 62, '▶  Start spotting',
      { fill: PALETTE.good, edge: PALETTE.goodDark, size: 24 });
    if (this.best) {
      text(`Best total score: ${this.best}`, 640, y + 530, 16, '#8a7a55',
        { align: 'center', weight: 700 });
    }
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
      const sx = 640 + (i - 1) * 68, sy = y + 118 + (i === 1 ? -8 : 4);
      if (i < this.stars) {
        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 40);
        sg.addColorStop(0, 'rgba(255,183,3,0.45)'); sg.addColorStop(1, 'rgba(255,183,3,0)');
        ctx.fillStyle = sg; ctx.fillRect(sx - 40, sy - 40, 80, 80);
      }
      text('★', sx, sy, i === 1 ? 62 : 52, i < this.stars ? PALETTE.accent : '#ddd2b8',
        { align: 'center', weight: 900 });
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
    // medal with ribbons above the headline
    ctx.beginPath(); ctx.moveTo(618, y + 6); ctx.lineTo(640, y + 44); ctx.lineTo(662, y + 6);
    ctx.lineTo(646, y + 6); ctx.lineTo(640, y + 30); ctx.lineTo(634, y + 6);
    ctx.closePath(); ctx.fillStyle = PALETTE.accent2; ctx.fill();
    const mg = ctx.createRadialGradient(628, y + 46, 2, 640, y + 58, 30);
    mg.addColorStop(0, '#ffe29a'); mg.addColorStop(1, '#f59e0b');
    ctx.beginPath(); ctx.arc(640, y + 58, 27, 0, Math.PI * 2);
    ctx.fillStyle = mg; ctx.fill();
    ctx.beginPath(); ctx.arc(640, y + 58, 27, 0, Math.PI * 2);
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2.6; ctx.stroke();
    text('★', 640, y + 59, 32, '#fff7ed', { align: 'center', weight: 900 });
    text('Eagle Eye!', 640, y + 118, 44, PALETTE.ink, { align: 'center', weight: 900 });
    text('You spotted every difference in all four pictures.', 640, y + 152, 19, '#44557a', { align: 'center', weight: 600 });
    text('FINAL SCORE', 640, y + 192, 15, '#b45309', { align: 'center', weight: 900 });
    text(String(this.score), 640, y + 236, 66, PALETTE.ink, { align: 'center', weight: 900 });
    text(this.score >= this.best ? 'A new best score!' : `Best score: ${this.best}`,
      640, y + 280, 18, '#44557a', { align: 'center', weight: 700 });
    this.button('again', 640 - 130, y + 304, 260, 54, '↺  Play again',
      { fill: PALETTE.good, edge: PALETTE.goodDark, size: 21 });
    this.button('menu', 640 - 130, y + 368, 260, 44, '☰  All pictures', { size: 17 });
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
      if (i !== this.level || this.screen !== 'play') { this.score = 0; this.startLevel(i); }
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
