// Neon Harvest — the loop: read input, step the world, draw it, keep the HUD honest.
// A ?shot=start|play|fever|end URL freezes one deterministic frame for screenshots.
import { CONFIG } from './config.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import { buildShotState } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7');

const canvas = document.getElementById('game');
const world = new World(seed);
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sound = new SoundEngine();

const el = {
  score: document.getElementById('hud-score'),
  combo: document.getElementById('hud-combo'),
  hearts: document.getElementById('hearts'),
  waveNum: document.getElementById('hud-wave-num'),
  waveFill: document.getElementById('hud-wave-fill'),
  feverPill: document.getElementById('fever-pill'),
  banner: document.getElementById('banner'),
  overlay: document.getElementById('overlay'),
};

let frozen = false; // screenshot mode: render one built state, never advance it
if (shot) {
  buildShotState(world, shot, seed);
  frozen = true;
  syncHud();
  showOverlayFor(world.state);
} else {
  showOverlayFor('title');
}

// ---- HUD: the score at the top, lives in a corner, the wave number, the combo ----
function syncHud() {
  el.score.textContent = world.score.toLocaleString('en-US');
  el.score.classList.toggle('fever', world.fever);
  const filled = '♥'.repeat(Math.max(0, world.lives));
  const empty = '♡'.repeat(Math.max(0, 3 - world.lives));
  el.hearts.innerHTML = filled + `<span class="dead">${empty}</span>`;
  el.waveNum.textContent = String(world.wave);
  el.waveFill.style.width = `${Math.round(world.waveProgress * 100)}%`;
  if (world.fever) {
    const left = Math.max(0, world.feverUntil - world.time).toFixed(1);
    el.combo.textContent = `COMBO ×${world.combo} · ×${world.mult} · FEVER ${left}s`;
    el.combo.classList.add('fever');
    el.feverPill.classList.add('on');
  } else if (world.combo >= 2) {
    el.combo.textContent = `COMBO ×${world.combo} · ×${world.mult}`;
    el.combo.classList.remove('fever');
    el.feverPill.classList.remove('on');
  } else {
    el.combo.textContent = '';
    el.combo.classList.remove('fever');
    el.feverPill.classList.remove('on');
  }
  if (world.banner && world.time < world.banner.until) {
    el.banner.textContent = world.banner.text;
    el.banner.classList.add('show');
  } else {
    el.banner.classList.remove('show');
  }
}

// ---- overlays: title, pause, game over ----
function showOverlayFor(state) {
  if (state === 'title') {
    el.overlay.innerHTML = `
      <h1>NEON HARVEST</h1>
      <div class="sub">Catch the starfruit. Dodge the meteors. Chase the fever.</div>
      <div class="rules">
        <b>★ +10</b> starfruit &nbsp;·&nbsp; <b style="color:#f472b6">● +25</b> ruby plum &nbsp;·&nbsp; <b>◉ +50</b> moon pearl<br>
        <i>☄ meteors cost a life</i> &nbsp;·&nbsp; 10 catches in a row lights <b>FEVER ×2</b><br>
        Catch a star at the last second: <b>LAST-SECOND +50</b> &nbsp;·&nbsp; graze a meteor: <b>CLOSE CALL +25</b>
      </div>
      <div class="go">PRESS SPACE OR CLICK TO START</div>`;
    el.overlay.classList.remove('hidden');
  } else if (state === 'paused') {
    el.overlay.innerHTML = `
      <h1>PAUSED</h1>
      <div class="sub">The stars wait for no one — except now.</div>
      <div class="go">PRESS P TO RESUME</div>`;
    el.overlay.classList.remove('hidden');
  } else if (state === 'gameover') {
    el.overlay.innerHTML = `
      <h1 class="red">GAME OVER</h1>
      <div class="sub">FINAL SCORE</div>
      <div id="final-score">${world.score.toLocaleString('en-US')}</div>
      <div id="final-stats">
        <div class="stat"><b>${world.bestCombo}</b><span>BEST COMBO</span></div>
        <div class="stat"><b>${world.wave}</b><span>WAVES</span></div>
        <div class="stat"><b>${world.starsCaught}</b><span>STARS CAUGHT</span></div>
        <div class="stat"><b>${world.closeCalls}</b><span>CLOSE CALLS</span></div>
      </div>
      <div class="go">PRESS SPACE OR CLICK TO PLAY AGAIN</div>`;
    el.overlay.classList.remove('hidden');
  } else {
    el.overlay.classList.add('hidden');
    el.overlay.innerHTML = '';
  }
}

function drainSoundEvents() {
  for (const e of world.events.splice(0)) {
    if (e === 'catch') sound.playCatch(world.combo);
    else if (e === 'plum') sound.playPlum();
    else if (e === 'pearl') sound.playPearl();
    else if (e === 'hurt') sound.playHurt();
    else if (e === 'closeCall') sound.playCloseCall();
    else if (e === 'lastSecond') sound.playLastSecond();
    else if (e === 'fever') sound.playFever();
    else if (e === 'waveClear') sound.playWaveClear();
    else if (e === 'gameOver') sound.playGameOver();
  }
}

function startPlaying() {
  sound.init();
  sound.playClick();
  world.startGame();
  showOverlayFor('playing');
}

// ---- the loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;

  if (!frozen) {
    const toggle = input.consumeToggle();
    if (toggle === 'pause' && (world.state === 'playing' || world.state === 'paused')) {
      world.state = world.state === 'playing' ? 'paused' : 'playing';
      showOverlayFor(world.state);
      sound.playClick();
    } else if (toggle === 'mute') {
      sound.toggleMute();
    }

    const press = input.consumePress();
    if (press === 'start') {
      if (world.state === 'title' || world.state === 'gameover') startPlaying();
      else if (world.state === 'paused') {
        world.state = 'playing';
        showOverlayFor('playing');
      }
    }

    if (world.state === 'playing') {
      world.update(dt, input);
      drainSoundEvents();
      if (world.state === 'gameover') showOverlayFor('gameover');
    }
    syncHud();
  }

  renderer.draw(world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
