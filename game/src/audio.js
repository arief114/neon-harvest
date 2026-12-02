// Neon Harvest — every sound is synthesised with WebAudio: no audio files, no network.
// The context starts on the first user gesture, so headless screenshots stay silent.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Call from a click or key press. Safe to call twice.
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // One short oscillator blip with a pitch slide and a fast decay.
  blip(freqFrom, freqTo, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  // Catch: the pitch climbs with the combo, so a hot streak sounds hot.
  playCatch(combo) {
    const step = Math.min(combo, 12);
    this.blip(520 + step * 36, 880 + step * 36, 0.09, 'sine', 0.22);
  }

  playPlum() { this.blip(660, 1320, 0.12, 'triangle', 0.22); }
  playPearl() {
    this.blip(880, 1760, 0.18, 'sine', 0.22);
    setTimeout(() => this.blip(1320, 2093, 0.16, 'sine', 0.14), 70);
  }

  // Hurt: a low buzz that says exactly why a life is gone.
  playHurt() {
    this.blip(220, 55, 0.28, 'sawtooth', 0.3);
    this.blip(110, 40, 0.32, 'square', 0.16);
  }

  playCloseCall() { this.blip(980, 1240, 0.07, 'sine', 0.14); }
  playLastSecond() { this.blip(740, 1480, 0.14, 'triangle', 0.2); }

  // Fever: a rising four-note arpeggio, then a brighter catch pitch while it lasts.
  playFever() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.blip(f, f * 1.01, 0.12, 'triangle', 0.2), i * 70);
    });
  }

  playWaveClear() {
    [392, 523, 659].forEach((f, i) => {
      setTimeout(() => this.blip(f, f, 0.14, 'triangle', 0.2), i * 90);
    });
  }

  playGameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.blip(f, f * 0.94, 0.22, 'sawtooth', 0.16), i * 140);
    });
  }

  playClick() { this.blip(440, 660, 0.06, 'sine', 0.16); }
}
