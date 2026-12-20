import { PinchDetector, dist } from './input.js';
import { FilteredPoint } from './oneEuroFilter.js';
import { W, H } from './physics.js';

// Same centre crop as object-fit: cover, followed by the selfie mirror.
export function projection(width, height, viewWidth = W) {
  const k = Math.max(viewWidth / width, H / height);
  return (p) => ({ x: W / 2 + (0.5 - p.x) * width * k, y: H / 2 + (p.y - 0.5) * height * k });
}

export class Tracker {
  constructor() {
    this.pinch = new PinchDetector({ engage: 0.39, release: 0.61, confirm: 2 });
    this.reset();
  }
  reset() {
    this.filters = Array.from({ length: 21 }, () => new FilteredPoint({ minCutoff: 3, beta: 0.025 }));
    this.motion = new FilteredPoint({ minCutoff: 1.65, beta: 0.018 });
    this.pinch.reset();
    this.last = null;
    this.span = null;
    this.points = null;
    this.ratio = null;
    this.first = null;
    this.mid = null;
  }
  // Run the timeout on the wall clock even if a camera stops producing frames.
  expired(t) {
    return this.last !== null && t - this.last > 480;
  }
  read(frame, width, height, t, viewWidth = W) {
    if (this.expired(t)) {
      this.reset();
      return { lost: true };
    }
    if (!frame || frame.length !== 21) return null;
    const raw = frame.map(projection(width, height, viewWidth));
    const span = Math.max(dist(raw[0], raw[9]), dist(raw[5], raw[17]), 0.93 * dist(raw[0], raw[5]));
    if (!Number.isFinite(span) || span < 32 || raw.some((p) => !Number.isFinite(p.x + p.y))) return null;
    this.points = raw.map((p, i) => this.filters[i].filter(p.x, p.y, t));
    this.last = t;
    // Keep the raw fingertip gap: opening must lock the aim before either tip moves it.
    this.span = this.span == null ? span : 0.65 * this.span + 0.35 * span;
    const p = this.pinch.update(dist(raw[4], raw[8]), this.span);
    this.ratio = p.ratio;
    this.mid = {
      x: (this.points[4].x + this.points[8].x) / 2,
      y: (this.points[4].y + this.points[8].y) / 2,
    };
    const axis = (k) => 0.36 * (raw[4][k] + raw[8][k]) + 0.14 * (raw[5][k] + raw[9][k]);
    const opening = p.up || (p.pinching && p.ratio > 0.51);
    if (!p.pinching && p.ratio >= this.pinch.engage) this.first = null;
    if (!opening) {
      if (!this.first) {
        this.motion = new FilteredPoint({ minCutoff: 1.65, beta: 0.018 });
        this.first = { x: axis('x'), y: axis('y') };
      }
      this.pos = this.motion.filter(axis('x'), axis('y'), t);
    }
    return { ...p, pos: this.pos, anchor: this.first, opening };
  }
}
