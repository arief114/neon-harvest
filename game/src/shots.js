// Neon Harvest — deterministic screenshot states. A URL like ?shot=play&seed=7 builds the
// exact same frame every time, so the screenshots are real renders of the game's own code.
import { CONFIG } from './config.js';
import { makeRoller } from './random.js';

// Place one entity by hand: kind, x, y, and the speed it falls at.
function place(world, kind, x, y, vy) {
  const r = world.roller;
  world.entities.push({
    kind,
    x, y, vy,
    sway: kind === 'star' ? 18 : kind === 'comet' ? 80 : 0,
    phase: r.range(0, Math.PI * 2),
    rot: r.range(0, Math.PI * 2),
    vr: r.range(-1.2, 1.2),
    size: kind === 'pearl' ? 26 : kind === 'meteor' ? 24 : kind === 'ember' ? 11 : 20,
    grazed: false,
    dead: false,
  });
}

function ambientFall(world, count) {
  // A few slow starfruit drifting down behind the title screen.
  for (let i = 0; i < count; i++) {
    place(world, 'star', world.roller.range(60, CONFIG.width - 60),
      world.roller.range(40, CONFIG.height - 120), 55);
  }
}

function burstAt(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = world.roller.range(0, Math.PI * 2);
    const v = world.roller.range(50, 200);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: 0.55, max: 0.7,
      color,
      size: world.roller.range(2, 5),
    });
  }
}

// Build the world for one named shot. Returns the state main.js renders frozen.
export function buildShotState(world, shot, seed) {
  world.seed = seed;
  world.roller = makeRoller(seed);
  world.reset();
  world.time = 12.4; // mid-twinkle, so the starfield is lit

  if (shot === 'start') {
    world.state = 'title';
    world.player.x = CONFIG.width / 2;
    ambientFall(world, 7);
    return world;
  }

  if (shot === 'play') {
    world.state = 'playing';
    world.wave = 2;
    world.waveSpawned = 19;
    world.waveQuota = 40;
    world.score = 1240;
    world.combo = 4;
    world.bestCombo = 7;
    world.lives = 3;
    world.starsCaught = 31;
    world.player.x = 640;
    world.player.vx = 120;
    place(world, 'star', 300, 150, 170);
    place(world, 'star', 520, 260, 175);
    place(world, 'star', 700, 120, 165);
    place(world, 'star', 880, 300, 180);
    place(world, 'star', 1050, 190, 172);
    place(world, 'plum', 430, 340, 200);
    place(world, 'plum', 980, 90, 195);
    place(world, 'pearl', 760, 70, 110);
    place(world, 'meteor', 240, 420, 250);
    place(world, 'meteor', 1120, 380, 260);
    place(world, 'comet', 580, 210, 220);
    place(world, 'ember', 830, 460, 330);
    burstAt(world, 640, 560, '#ffd23f', 12);
    world.popups.push({ x: 640, y: 520, text: '+10', life: 0.8, max: 0.9 });
    world.popups.push({ x: 430, y: 300, text: '+25', life: 0.8, max: 0.9 });
    return world;
  }

  if (shot === 'fever') {
    world.state = 'playing';
    world.wave = 3;
    world.waveSpawned = 22;
    world.waveQuota = 46;
    world.score = 2860;
    world.combo = 12;
    world.bestCombo = 12;
    world.lives = 2;
    world.starsCaught = 64;
    world.feverUntil = world.time + 5.2;
    world.player.x = 560;
    world.player.vx = -160;
    place(world, 'star', 220, 140, 175);
    place(world, 'star', 380, 260, 180);
    place(world, 'star', 500, 110, 170);
    place(world, 'star', 660, 300, 178);
    place(world, 'star', 820, 170, 172);
    place(world, 'star', 980, 320, 182);
    place(world, 'star', 1140, 210, 176);
    place(world, 'plum', 300, 380, 200);
    place(world, 'pearl', 900, 90, 110);
    place(world, 'meteor', 180, 430, 255);
    place(world, 'comet', 720, 240, 225);
    burstAt(world, 560, 540, '#ffd23f', 16);
    burstAt(world, 700, 480, '#fff7d6', 10);
    world.popups.push({ x: 560, y: 500, text: '+20', life: 0.8, max: 0.9 });
    world.popups.push({ x: 900, y: 120, text: 'PEARL!', life: 0.8, max: 0.9 });
    return world;
  }

  // 'end' — the game-over panel over a frozen field, final score on show.
  world.state = 'gameover';
  world.wave = 4;
  world.waveSpawned = 46;
  world.waveQuota = 52;
  world.score = 3410;
  world.combo = 0;
  world.bestCombo = 14;
  world.lives = 0;
  world.starsCaught = 87;
  world.closeCalls = 6;
  world.best = 3410;
  world.player.x = 640;
  place(world, 'star', 300, 200, 170);
  place(world, 'meteor', 520, 320, 250);
  place(world, 'meteor', 900, 240, 260);
  place(world, 'star', 1080, 160, 175);
  return world;
}
