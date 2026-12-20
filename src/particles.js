/**
 * particles.js — a lightweight particle system for debris, pig "poofs",
 * explosions and floating score text. Pure canvas, no dependencies.
 */
export class Particles {
  constructor() {
    this.items = []; // visual debris
    this.texts = []; // floating score popups
  }

  /** Spawn a radial burst of debris chips. */
  burst(
    x,
    y,
    {
      count = 12,
      color = '#fff',
      speed = 6,
      size = 4,
      gravity = 0.25,
      life = 40,
      spread = Math.PI * 2,
    } = {},
  ) {
    for (let i = 0; i < count; i++) {
      const a =
        spread === Math.PI * 2
          ? Math.random() * Math.PI * 2
          : -Math.PI / 2 + (Math.random() - 0.5) * spread;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.items.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 1,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        gravity,
        life,
        maxLife: life,
        spin: (Math.random() - 0.5) * 0.4,
        rot: Math.random() * Math.PI,
      });
    }
  }

  /** Floating score text that drifts up and fades. */
  text(x, y, str, color = '#ffe14d', size = 26) {
    this.texts.push({ x, y, str, color, size, life: 55, maxLife: 55 });
  }

  update() {
    this.items = this.items.filter((p) => p.life > 0);
    for (const p of this.items) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rot += p.spin;
      p.life--;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const t of this.texts) {
      t.y -= 0.7;
      t.life--;
    }
  }

  draw(ctx) {
    for (const p of this.items) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, t.life / 28);
      ctx.fillStyle = t.color;
      ctx.font = `bold ${t.size}px "Trebuchet MS", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,.5)';
      ctx.strokeText(t.str, t.x, t.y);
      ctx.fillText(t.str, t.x, t.y);
      ctx.restore();
    }
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  clear() {
    this.items = [];
    this.texts = [];
  }
}
