/**
 * input.js — pure, framework-free slingshot input logic.
 *
 * This module contains NO DOM and NO physics-engine calls, so every rule that
 * decides when a shot is grabbed, aimed, cancelled or fired can be unit-tested
 * in isolation (see input.test.js). main.js is a thin adapter that feeds it
 * hand landmarks or mouse events and applies the results to Matter.js.
 *
 * Two small state machines:
 *   PinchDetector — turns a thumb/index distance into a stable pinch boolean,
 *                   measured RELATIVE to hand size so it works at any distance
 *                   from the camera, with hysteresis to stop flicker.
 *   Slingshot — grab / aim / release, draw clamping and dropout handling.
 */

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clampVec = (x, y, max) => {
  const d = Math.hypot(x, y);
  return d > max ? { x: (x * max) / d, y: (y * max) / d } : { x, y };
};

/**
 * Pinch as a ratio of hand size, with engage/release hysteresis AND a debounce:
 * the state only flips after the new reading holds for `confirm` frames. Together
 * these stop the pinch from flickering — which otherwise fires shots by itself on
 * a single noisy frame or when tracking briefly drops and comes back.
 */
export class PinchDetector {
  constructor({ engage = 0.45, release = 0.62, confirm = 3 } = {}) {
    this.engage = engage;
    this.release = release;
    this.confirm = confirm;
    this.pinching = false;
    this.cand = false; // candidate state awaiting confirmation
    this.count = 0; // frames the candidate has held
  }
  reset() {
    this.pinching = false;
    this.cand = false;
    this.count = 0;
  }

  ratioOf(tipGap, handSpan) {
    return tipGap / Math.max(1, handSpan);
  }

  /** Re-sync to the current reading WITHOUT emitting a down/up edge. Used when the
   *  hand reappears after a tracking gap, so a stale state can't fire a shot. */
  sync(tipGap, handSpan) {
    const ratio = this.ratioOf(tipGap, handSpan);
    this.pinching = ratio < this.engage;
    this.cand = this.pinching;
    this.count = 0;
    return { pinching: this.pinching, down: false, up: false, ratio };
  }

  /**
   * @param {number} tipGap   thumb-tip ↔ index-tip distance (px)
   * @param {number} handSpan a stable hand-size reference, e.g. wrist ↔ knuckle (px)
   * @returns {{pinching:boolean, down:boolean, up:boolean, ratio:number}}
   */
  update(tipGap, handSpan) {
    const prev = this.pinching;
    const ratio = this.ratioOf(tipGap, handSpan);
    // Desired state under hysteresis (easy to keep a pinch, harder to start one).
    const want = this.pinching ? ratio < this.release : ratio < this.engage;
    if (want === this.pinching) {
      this.cand = want;
      this.count = 0;
    } else {
      if (this.cand === want) this.count++;
      else {
        this.cand = want;
        this.count = 1;
      }
      if (this.count >= this.confirm) {
        this.pinching = want;
        this.cand = want;
        this.count = 0;
      }
    }
    return { pinching: this.pinching, down: this.pinching && !prev, up: !this.pinching && prev, ratio };
  }
}

export const S = { READY: 'ready', AIM: 'aim', FLYING: 'flying' };

/**
 * The slingshot state machine. Positions are in world pixels. It never touches
 * the physics engine — on release it simply reports the launch velocity to use.
 */
export class Slingshot {
  constructor(cfg) {
    this.sling = { x: cfg.sling.x, y: cfg.sling.y };
    this.maxDraw = cfg.maxDraw;
    this.minDraw = cfg.minDraw;
    this.power = cfg.power;
    this.gain = cfg.gain ?? 1; // hand-draw amplification
    this.grabRadius = cfg.grabRadius ?? Infinity;
    this.grace = cfg.grace ?? 14; // frames of hand-loss tolerated mid-aim
    this.reset();
  }

  reset() {
    this.state = S.READY;
    this.anchor = null; // where the hand/pointer was when it grabbed
    this.mode = 'hand';
    this.draw = { x: 0, y: 0 }; // current draw offset from the sling (clamped)
    this.lost = 0;
  }

  /** Bird's current rest position (follows the draw while aiming). */
  birdPos() {
    return { x: this.sling.x + this.draw.x, y: this.sling.y + this.draw.y };
  }
  drawLen() {
    return Math.hypot(this.draw.x, this.draw.y);
  }

  _setDraw(offx, offy) {
    this.draw = clampVec(offx, offy, this.maxDraw);
  }

  /** Begin an aim. mode 'hand' amplifies from the anchor; 'mouse' is absolute. */
  grab(pos, mode = 'hand') {
    if (this.state !== S.READY) return false;
    if (mode === 'mouse' && dist(pos, this.sling) > this.grabRadius) return false;
    this.state = S.AIM;
    this.mode = mode;
    this.anchor = { x: pos.x, y: pos.y };
    this.draw = { x: 0, y: 0 };
    this.lost = 0;
    return true;
  }

  /** Update the aim with the pointer's current position. */
  aim(pos) {
    if (this.state !== S.AIM) return;
    if (this.mode === 'hand')
      this._setDraw((pos.x - this.anchor.x) * this.gain, (pos.y - this.anchor.y) * this.gain);
    else this._setDraw(pos.x - this.sling.x, pos.y - this.sling.y);
  }

  /** The pull a release fires from: the current draw for BOTH modes. The release
   *  frame does not re-aim (the opening hand never moves the shot), and opening
   *  the fingers keeps the thumb/index midpoint roughly still, so the current
   *  draw is exactly what the dotted guide showed — predictable, no surprises. */
  launchPull() {
    return this.draw;
  }

  /**
   * Release. Returns the launch, or null if the pull was too small (the bird is
   * not spent — the aim is simply cancelled).
   * @returns {{from:{x,y}, vx:number, vy:number} | null}
   */
  release() {
    if (this.state !== S.AIM) return null;
    const pull = this.launchPull();
    if (Math.hypot(pull.x, pull.y) < this.minDraw) {
      this.cancel();
      return null;
    }
    const from = { x: this.sling.x + pull.x, y: this.sling.y + pull.y };
    const launch = { from, vx: -pull.x * this.power, vy: -pull.y * this.power };
    this.state = S.FLYING;
    this.anchor = null;
    return launch;
  }

  cancel() {
    this.state = S.READY;
    this.anchor = null;
    this.draw = { x: 0, y: 0 };
  }

  /** Called when the shot resolves and the next bird loads. */
  ready() {
    this.reset();
  }

  /**
   * One frame of hand input. Pass present=false on a tracking dropout.
   * @returns {'none'|'grab'|'aim'|'release'|'cancel'|'tooshort'|'hold'} and, for
   *          release, the launch is available via the second return value.
   */
  stepHand({ present, down, up, pos }) {
    if (this.state === S.AIM && this.mode !== 'hand') return { action: 'none' };
    if (!present) {
      this.lost++;
      // Hold the aim through brief dropouts instead of snapping back.
      if (this.state === S.AIM && this.lost <= this.grace) return { action: 'hold' };
      if (this.state === S.AIM) {
        this.cancel();
        return { action: 'cancel' };
      }
      return { action: 'none' };
    }
    this.lost = 0;
    if (down && this.state === S.READY) {
      this.grab(pos, 'hand');
      return { action: 'grab' };
    }
    if (this.state === S.AIM && !up) {
      this.aim(pos);
      return { action: 'aim' };
    }
    if (up && this.state === S.AIM) {
      const launch = this.release();
      return { action: launch ? 'release' : 'tooshort', launch }; // tooshort: pulled too little to fire
    }
    return { action: 'none' };
  }
}
