/**
 * oneEuroFilter.js — the "1€ filter" (Casiez, Roussel & Vogel, 2012).
 *
 * An adaptive low-pass filter for noisy, interactive signals. At low speed it
 * smooths hard to kill jitter (the trembling hand); at high speed it loosens up
 * so fast, deliberate motion stays responsive. We run one filter per coordinate
 * (x and y of every hand landmark) to steady the whole skeleton and the aim.
 *
 * Reference: https://cristal.univ-lille.fr/~casiez/1euro/
 */
class LowPass {
  constructor() {
    this.y = null;
    this.s = null;
  }
  filter(x, alpha) {
    this.s = this.y === null ? x : alpha * x + (1 - alpha) * this.s;
    this.y = x;
    return this.s;
  }
}

export class OneEuro {
  /**
   * @param {number} minCutoff  lower → more smoothing (less jitter, more lag)
   * @param {number} beta       higher → more responsive to speed (less lag on fast moves)
   * @param {number} dCutoff    cutoff for the derivative
   */
  constructor({ minCutoff = 1.2, beta = 0.02, dCutoff = 1.0 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.xFilter = new LowPass();
    this.dxFilter = new LowPass();
    this.lastTime = null;
  }

  _alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  filter(value, timestamp) {
    let dt = 1 / 60;
    if (this.lastTime != null && timestamp > this.lastTime) {
      dt = (timestamp - this.lastTime) / 1000;
    }
    this.lastTime = timestamp;

    const prev = this.xFilter.y;
    const dx = prev == null ? 0 : (value - prev) / dt;
    const edx = this.dxFilter.filter(dx, this._alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    return this.xFilter.filter(value, this._alpha(cutoff, dt));
  }
}

/** A filtered 2D point (x, y share settings but have independent filters). */
export class FilteredPoint {
  constructor(opts) {
    this.fx = new OneEuro(opts);
    this.fy = new OneEuro(opts);
  }
  filter(x, y, t) {
    return { x: this.fx.filter(x, t), y: this.fy.filter(y, t) };
  }
}
