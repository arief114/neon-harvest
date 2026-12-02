// Neon Harvest — everything the eye sees: the night sky, the falling things, the basket,
// the particles, the shake. It reads the World and never changes it.
import { CONFIG, COLORS } from './config.js';
import { makeRoller } from './random.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // A fixed starfield: three parallax layers, twinkling on the world clock.
    const r = makeRoller(20261202);
    this.stars = [];
    for (let i = 0; i < 130; i++) {
      this.stars.push({
        x: r.range(0, CONFIG.width),
        y: r.range(0, CONFIG.height),
        size: r.range(0.6, 2.2),
        twinkle: r.range(0.6, 2.4),
        phase: r.range(0, Math.PI * 2),
        layer: r.int(1, 3),
      });
    }
    this.nebulae = [
      { x: 210, y: 150, r: 260, color: 'rgba(34, 211, 238, 0.10)' },
      { x: 1080, y: 260, r: 300, color: 'rgba(244, 114, 182, 0.10)' },
      { x: 640, y: 90, r: 220, color: 'rgba(255, 210, 63, 0.07)' },
    ];
  }

  draw(world) {
    const ctx = this.ctx;
    ctx.save();
    // Screen shake: a short random offset while the shake clock runs.
    if (world.time < world.shakeUntil) {
      const m = 7;
      ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
    }
    this.drawSky(ctx, world);
    this.drawGround(ctx, world);
    for (const e of world.entities) this.drawEntity(ctx, e, world);
    this.drawPlayer(ctx, world);
    this.drawParticles(ctx, world);
    this.drawPopups(ctx, world);
    if (world.fever) this.drawFeverRim(ctx, world);
    ctx.restore();
  }

  drawSky(ctx, world) {
    const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
    g.addColorStop(0, COLORS.bgTop);
    g.addColorStop(1, COLORS.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(-12, -12, CONFIG.width + 24, CONFIG.height + 24);
    for (const n of this.nebulae) {
      const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      rg.addColorStop(0, n.color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const s of this.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(world.time * s.twinkle + s.phase));
      ctx.globalAlpha = a * (0.5 + s.layer * 0.18);
      ctx.fillStyle = '#dfe6ff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  drawGround(ctx, world) {
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 2;
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, CONFIG.groundY);
    ctx.lineTo(CONFIG.width, CONFIG.groundY);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(157, 143, 208, 0.55)';
    ctx.font = '11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DANGER LINE — a star below this is lost', 14, CONFIG.groundY + 20);
  }

  starPath(ctx, x, y, rOuter, rInner, points) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  drawEntity(ctx, e, world) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.kind === 'star') {
      ctx.shadowColor = COLORS.gold;
      ctx.shadowBlur = 16;
      ctx.fillStyle = COLORS.gold;
      this.starPath(ctx, 0, 0, e.size, e.size * 0.45, 5);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff7d6';
      this.starPath(ctx, 0, 0, e.size * 0.45, e.size * 0.2, 5);
      ctx.fill();
    } else if (e.kind === 'plum') {
      ctx.shadowColor = COLORS.magenta;
      ctx.shadowBlur = 14;
      ctx.fillStyle = COLORS.magenta;
      ctx.beginPath();
      ctx.arc(0, 0, e.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(-5, -6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, -e.size + 2);
      ctx.quadraticCurveTo(12, -e.size - 8, 18, -e.size - 4);
      ctx.stroke();
    } else if (e.kind === 'pearl') {
      ctx.shadowColor = '#fff7d6';
      ctx.shadowBlur = 26;
      ctx.fillStyle = COLORS.pearl;
      ctx.beginPath();
      ctx.arc(0, 0, e.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.size - 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = COLORS.gold;
      this.starPath(ctx, 0, 0, 7, 3, 4);
      ctx.fill();
    } else if (e.kind === 'meteor') {
      ctx.rotate(e.rot);
      ctx.shadowColor = COLORS.orange;
      ctx.shadowBlur = 18;
      const spikes = 8;
      ctx.fillStyle = '#e2483d';
      ctx.beginPath();
      for (let i = 0; i < spikes; i++) {
        const a = (i * Math.PI * 2) / spikes;
        const r = e.size * (i % 2 === 0 ? 1 : 0.72);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff9d5c';
      ctx.beginPath();
      ctx.arc(-4, -4, e.size * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'comet') {
      const tail = 46;
      const grad = ctx.createLinearGradient(0, 0, -tail, 0);
      grad.addColorStop(0, 'rgba(34, 211, 238, 0.9)');
      grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-tail, 10);
      ctx.stroke();
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#e8feff';
      ctx.beginPath();
      ctx.arc(0, 0, e.size * 0.62, 0, Math.PI * 2);
      ctx.fill();
    } else { // ember
      ctx.shadowColor = COLORS.red;
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ff6b4a';
      ctx.beginPath();
      ctx.arc(0, 0, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawPlayer(ctx, world) {
    const p = world.player;
    const blink = world.time < p.invulnerableUntil && Math.floor(world.time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(p.x, CONFIG.playerY);
    if (blink) ctx.globalAlpha = 0.35;
    // Thruster glow under the basket.
    const moving = Math.abs(p.vx) > 40;
    if (moving) {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 26, 26 + Math.abs(p.vx) * 0.02, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The basket: a woven trapezoid with a glowing rim and a star emblem.
    ctx.shadowColor = world.fever ? '#ff9d00' : COLORS.cyan;
    ctx.shadowBlur = world.fever ? 26 : 14;
    ctx.fillStyle = '#1d2f6e';
    ctx.beginPath();
    ctx.moveTo(-CONFIG.playerWidth / 2, -14);
    ctx.lineTo(CONFIG.playerWidth / 2, -14);
    ctx.lineTo(CONFIG.playerWidth / 2 - 16, 22);
    ctx.lineTo(-CONFIG.playerWidth / 2 + 16, 22);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#3b5bdb';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 22, -14);
      ctx.lineTo(i * 16, 22);
      ctx.stroke();
    }
    ctx.strokeStyle = world.fever ? '#ff9d00' : COLORS.cyan;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-CONFIG.playerWidth / 2, -14);
    ctx.lineTo(CONFIG.playerWidth / 2, -14);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    this.starPath(ctx, 0, 4, 10, 4.5, 5);
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, world) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.restore();
  }

  drawPopups(ctx, world) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px "Arial Black", system-ui, sans-serif';
    for (const pp of world.popups) {
      ctx.globalAlpha = Math.max(0, pp.life / pp.max);
      ctx.fillStyle = '#fff';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 6;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.restore();
  }

  drawFeverRim(ctx, world) {
    const pulse = 0.5 + 0.3 * Math.sin(world.time * 6);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 157, 0, ${pulse})`;
    ctx.lineWidth = 10;
    ctx.shadowColor = '#ff9d00';
    ctx.shadowBlur = 24;
    ctx.strokeRect(5, 5, CONFIG.width - 10, CONFIG.height - 10);
    ctx.restore();
  }
}
