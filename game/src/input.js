// Neon Harvest — keyboard + mouse in one place. The basket answers in the same frame:
// keys give an axis, the pointer gives a target x, and presses are consumed once.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pointerX = null; // null until the mouse actually moves over the game
    this.pressQueue = []; // 'start' presses: Space, Enter, or a click
    this.toggleQueue = []; // 'pause' | 'mute' presses, consumed once each
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space' || e.code === 'Enter') this.pressQueue.push('start');
      if (e.code === 'KeyP' || e.code === 'Escape') this.toggleQueue.push('pause');
      if (e.code === 'KeyM') this.toggleQueue.push('mute');
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      this.pointerX = (e.clientX - rect.left) * scale;
    });
    canvas.addEventListener('pointerdown', () => this.pressQueue.push('start'));
    document.getElementById('overlay').addEventListener('pointerdown', () => {
      this.pressQueue.push('start');
    });
  }

  // -1 (left) .. +1 (right) from the held keys.
  axis() {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  hasPointer() { return this.pointerX !== null; }

  consumePress() { return this.pressQueue.shift() ?? null; }
  consumeToggle() { return this.toggleQueue.shift() ?? null; }
}
