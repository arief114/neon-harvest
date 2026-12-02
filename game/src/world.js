// Neon Harvest — the whole game state: the basket, the falling things, the combo,
// the fever, the waves, the score. No drawing here; render.js does that.
import { CONFIG, WAVE_MIX } from './config.js';
import { makeRoller } from './random.js';

const CATCHABLE = new Set(['star', 'plum', 'pearl']);
const HAZARD = new Set(['meteor', 'comet', 'ember']);

export class World {
  constructor(seed) {
    this.seed = seed;
    this.roller = makeRoller(seed);
    this.reset();
  }

  reset() {
    this.state = 'title'; // title | playing | paused | gameover
    this.time = 0;
    this.player = { x: CONFIG.width / 2, vx: 0, invulnerableUntil: -1 };
    this.entities = [];
    this.particles = [];
    this.popups = [];
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.lives = CONFIG.lives;
    this.wave = 1;
    this.waveSpawned = 0;
    this.waveQuota = CONFIG.wave.quotaBase;
    this.spawnTimer = 0.4;
    this.breather = 0; // seconds of no spawns between waves
    this.feverUntil = -1;
    this.starsCaught = 0;
    this.closeCalls = 0;
    this.shakeUntil = -1;
    this.banner = null; // { text, until }
    this.best = 0; // best score of this page session
    this.events = []; // sound hooks the main loop drains: 'catch' | 'plum' | 'pearl' | 'hurt' ...
  }

  get mult() {
    return Math.min(1 + Math.floor(this.combo / CONFIG.combo.perLevel), CONFIG.combo.maxMult);
  }

  get fever() { return this.time < this.feverUntil; }

  get waveProgress() {
    return Math.min(1, this.waveSpawned / this.waveQuota);
  }

  startGame() {
    const keepBest = this.best;
    this.reset();
    this.best = keepBest;
    this.state = 'playing';
    this.showBanner('WAVE 1 — CATCH THE STARS!', 1.6);
  }

  showBanner(text, seconds) {
    this.banner = { text, until: this.time + seconds };
  }

  // ---- spawning ----
  waveMix() {
    return WAVE_MIX[Math.min(this.wave - 1, WAVE_MIX.length - 1)];
  }

  spawnInterval() {
    const base = CONFIG.spawn.baseInterval * Math.pow(CONFIG.spawn.perWave, this.wave - 1);
    const interval = Math.max(CONFIG.spawn.minInterval, base);
    return this.fever ? interval * 0.8 : interval;
  }

  pickKind() {
    const mix = this.waveMix();
    const roll = this.roller.next();
    let acc = 0;
    for (const kind of ['star', 'plum', 'pearl', 'meteor', 'comet', 'ember']) {
      acc += mix[kind] || 0;
      if (roll <= acc) return kind;
    }
    return 'star';
  }

  spawnOne() {
    const kind = this.pickKind();
    const r = this.roller;
    const waveScale = 1 + (this.wave - 1) * 0.09;
    const e = {
      kind,
      x: r.range(50, CONFIG.width - 50),
      y: -30,
      vy: 0,
      sway: 0,
      phase: r.range(0, Math.PI * 2),
      rot: r.range(0, Math.PI * 2),
      vr: r.range(-1.6, 1.6),
      size: 20,
      grazed: false,
      dead: false,
    };
    if (kind === 'star') {
      e.vy = CONFIG.fall.starBase * waveScale * r.range(0.9, 1.15);
      e.sway = r.range(12, 30);
      e.size = 20;
    } else if (kind === 'plum') {
      e.vy = CONFIG.fall.starBase * 1.25 * waveScale;
      e.sway = r.range(8, 18);
      e.size = 17;
    } else if (kind === 'pearl') {
      e.vy = CONFIG.fall.starBase * 0.7 * waveScale;
      e.sway = 10;
      e.size = 26;
    } else if (kind === 'meteor') {
      e.vy = CONFIG.fall.meteorBase * waveScale * r.range(0.9, 1.2);
      e.size = 24;
    } else if (kind === 'comet') {
      e.vy = CONFIG.fall.meteorBase * 0.85 * waveScale;
      e.sway = r.range(60, 110);
      e.size = 18;
    } else { // ember
      e.vy = CONFIG.fall.meteorBase * 1.5 * waveScale;
      e.size = 11;
    }
    this.entities.push(e);
    this.waveSpawned++;
  }

  // ---- scoring ----
  addScore(base, x, y, label) {
    const points = base * this.mult * (this.fever ? 2 : 1);
    this.score += points;
    this.popups.push({ x, y, text: `+${points}${label ? ' ' + label : ''}`, life: 0.9, max: 0.9 });
    return points;
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = this.roller.range(0, Math.PI * 2);
      const v = this.roller.range(speed * 0.3, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: this.roller.range(0.3, 0.7),
        max: 0.7,
        color,
        size: this.roller.range(2, 5),
      });
    }
  }

  catchItem(e) {
    e.dead = true;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.starsCaught++;
    const nearGround = e.y > CONFIG.groundY - CONFIG.lastSecondPx;
    if (e.kind === 'star') {
      this.addScore(CONFIG.scoring.star, e.x, e.y - 14, '');
      this.burst(e.x, e.y, '#ffd23f', 10, 160);
      this.events.push('catch');
    } else if (e.kind === 'plum') {
      this.addScore(CONFIG.scoring.plum, e.x, e.y - 14, '');
      this.burst(e.x, e.y, '#f472b6', 14, 200);
      this.events.push('plum');
    } else {
      this.addScore(CONFIG.scoring.pearl, e.x, e.y - 14, 'PEARL!');
      this.burst(e.x, e.y, '#fff7d6', 18, 240);
      this.events.push('pearl');
    }
    // Risk pays: a catch a finger above the ground is worth five stars.
    if (nearGround) {
      const bonus = CONFIG.scoring.lastSecond * this.mult * (this.fever ? 2 : 1);
      this.score += bonus;
      this.popups.push({ x: e.x, y: e.y - 40, text: `LAST-SECOND +${bonus}!`, life: 1.1, max: 1.1 });
      this.events.push('lastSecond');
    }
    // Ten in a row without a miss lights the fever.
    if (this.combo === CONFIG.combo.feverAt && !this.fever) {
      this.feverUntil = this.time + CONFIG.combo.feverSeconds;
      this.showBanner('FEVER! DOUBLE POINTS!', 1.4);
      this.events.push('fever');
    }
  }

  hurtPlayer(e) {
    e.dead = true;
    this.lives--;
    this.combo = 0;
    this.player.invulnerableUntil = this.time + CONFIG.invulnerableSeconds;
    this.shakeUntil = this.time + 0.22;
    this.burst(e.x, e.y, '#ff4d6d', 22, 260);
    this.burst(this.player.x, CONFIG.playerY, '#ff7a18', 14, 200);
    this.showBanner('METEOR HIT!', 0.9);
    this.events.push('hurt');
    if (this.lives <= 0) this.endGame();
  }

  missItem(e) {
    e.dead = true;
    if (CATCHABLE.has(e.kind)) {
      // A star that hits the ground ends the streak — the combo is the skill.
      if (this.combo >= 5) {
        this.popups.push({ x: e.x, y: CONFIG.groundY - 24, text: 'DROPPED!', life: 0.8, max: 0.8 });
      }
      this.combo = 0;
      this.burst(e.x, CONFIG.groundY, '#8b84ad', 6, 90);
    } else {
      this.burst(e.x, CONFIG.groundY, '#5c5478', 4, 60);
    }
  }

  clearWave() {
    this.score += CONFIG.scoring.waveClear;
    this.wave++;
    this.waveSpawned = 0;
    this.waveQuota = CONFIG.wave.quotaBase + (this.wave - 1) * CONFIG.wave.quotaPerWave;
    this.breather = CONFIG.wave.breatherSeconds;
    this.showBanner(`WAVE ${this.wave} — FASTER!  +100`, 1.6);
    this.events.push('waveClear');
  }

  endGame() {
    this.state = 'gameover';
    this.best = Math.max(this.best, this.score);
    this.events.push('gameOver');
  }

  // ---- per-frame update ----
  update(dt, input) {
    this.time += dt;

    // The basket: keys steer with acceleration, the mouse sets a target.
    const p = this.player;
    const axis = input.axis();
    if (axis !== 0) {
      p.vx += axis * CONFIG.playerAccel * dt;
      input.pointerX = null; // keys take over until the mouse moves again
    } else if (input.hasPointer()) {
      const target = Math.max(70, Math.min(CONFIG.width - 70, input.pointerX));
      p.vx = (target - p.x) * 14;
    } else {
      p.vx *= Math.pow(0.0001, dt); // coast to a stop
    }
    p.vx = Math.max(-CONFIG.playerSpeed, Math.min(CONFIG.playerSpeed, p.vx));
    p.x = Math.max(70, Math.min(CONFIG.width - 70, p.x + p.vx * dt));

    // Spawning, with a breather between waves.
    if (this.breather > 0) {
      this.breather -= dt;
    } else {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnOne();
        this.spawnTimer = this.spawnInterval() * this.roller.range(0.75, 1.25);
        if (this.waveSpawned >= this.waveQuota) this.clearWave();
      }
    }

    // Falling things: sway, spin, drift, and the basket test.
    const mouthTop = CONFIG.playerY - 26;
    const mouthBottom = CONFIG.playerY + 16;
    const half = CONFIG.playerWidth / 2 - 6;
    for (const e of this.entities) {
      e.y += e.vy * dt;
      e.rot += e.vr * dt;
      if (e.sway > 0) e.x += Math.sin(this.time * 2.2 + e.phase) * e.sway * dt;
      e.x = Math.max(24, Math.min(CONFIG.width - 24, e.x));

      const dx = Math.abs(e.x - p.x);
      const inMouth = e.y > mouthTop && e.y < mouthBottom && dx < half;
      if (inMouth && !e.dead) {
        if (CATCHABLE.has(e.kind)) this.catchItem(e);
        else if (this.time > p.invulnerableUntil) this.hurtPlayer(e);
        else e.dead = true; // blinked through a hazard while invulnerable
        continue;
      }
      // A hazard that grazes past the basket pays for the nerve.
      if (!e.dead && HAZARD.has(e.kind) && !e.grazed && e.y > CONFIG.playerY + 30) {
        if (dx < CONFIG.grazePx + half) {
          e.grazed = true;
          this.closeCalls++;
          const bonus = CONFIG.scoring.closeCall * this.mult;
          this.score += bonus;
          this.popups.push({ x: e.x, y: CONFIG.playerY - 44, text: `CLOSE CALL +${bonus}`, life: 0.9, max: 0.9 });
          this.events.push('closeCall');
        }
      }
      if (e.y > CONFIG.groundY + 10 && !e.dead) this.missItem(e);
    }
    this.entities = this.entities.filter((e) => !e.dead);

    // Particles and popups fade on their own clocks.
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const pp of this.popups) {
      pp.life -= dt;
      pp.y -= 42 * dt;
    }
    this.popups = this.popups.filter((pp) => pp.life > 0);

    if (this.state === 'gameover') return;
  }
}
