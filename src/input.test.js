import { describe, it, expect, beforeEach } from 'vitest';
import { PinchDetector, Slingshot, S, dist } from './input.js';

/* ------------------------------------------------------------------ */
/*  PinchDetector — adaptive, hysteretic, debounced pinch              */
/* ------------------------------------------------------------------ */
describe('PinchDetector', () => {
  it('engages when fingers close and releases when they open (hysteresis)', () => {
    const p = new PinchDetector({ engage: 0.45, release: 0.62, confirm: 1 });
    const span = 200;
    expect(p.update(200, span).pinching).toBe(false); // ratio 1.0 → open
    expect(p.update(80, span).pinching).toBe(true); // ratio 0.40 → closes
    expect(p.update(100, span).pinching).toBe(true); // ratio 0.50 → stays (hysteresis gap)
    expect(p.update(130, span).pinching).toBe(false); // ratio 0.65 → opens
  });

  it('debounces: a single noisy frame never flips the state (no shots by itself)', () => {
    const p = new PinchDetector({ engage: 0.45, release: 0.62, confirm: 3 });
    const span = 200;
    p.update(200, span); // open
    expect(p.update(60, span).pinching).toBe(false); // 1 pinched frame — not yet
    expect(p.update(200, span).pinching).toBe(false); // noise gone, still open
    // need 3 consecutive pinched frames to actually engage
    p.update(60, span);
    p.update(60, span);
    expect(p.update(60, span).down).toBe(true);
  });

  it('reports exactly one down edge and one up edge per pinch', () => {
    const p = new PinchDetector({ engage: 0.45, release: 0.62, confirm: 2 });
    const span = 200;
    const gaps = [200, 80, 80, 80, 80, 140, 140, 140]; // open, hold pinch, hold open
    const seq = gaps.map((g) => p.update(g, span));
    expect(seq.filter((r) => r.down).length).toBe(1);
    expect(seq.filter((r) => r.up).length).toBe(1);
  });

  it('sync() re-syncs state WITHOUT an edge (used after a tracking gap)', () => {
    const p = new PinchDetector({ engage: 0.45, release: 0.62, confirm: 2 });
    const span = 200;
    // establish a pinch
    p.update(60, span);
    p.update(60, span);
    p.update(60, span);
    expect(p.pinching).toBe(true);
    // hand reappears OPEN — sync must NOT emit an up edge (would fire a shot)
    const r = p.sync(200, span);
    expect(r.up).toBe(false);
    expect(r.down).toBe(false);
    expect(p.pinching).toBe(false);
  });

  it('works the same for a small (far) hand and a large (near) hand', () => {
    const near = new PinchDetector({ confirm: 1 });
    const far = new PinchDetector({ confirm: 1 });
    expect(near.update(300, 400).pinching).toBe(false);
    expect(near.update(140, 400).pinching).toBe(true);
    expect(far.update(120, 160).pinching).toBe(false);
    expect(far.update(56, 160).pinching).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/*  Slingshot — grab / aim / release state machine                     */
/* ------------------------------------------------------------------ */
const CFG = {
  sling: { x: 320, y: 500 },
  maxDraw: 165,
  minDraw: 34,
  power: 0.255,
  gain: 2,
  grace: 14,
  grabRadius: 190,
};

describe('Slingshot (hand)', () => {
  let s;
  beforeEach(() => {
    s = new Slingshot(CFG);
  });

  it('starts READY and only grabs from READY', () => {
    expect(s.state).toBe(S.READY);
    expect(s.grab({ x: 200, y: 400 }, 'hand')).toBe(true);
    expect(s.state).toBe(S.AIM);
    expect(s.grab({ x: 0, y: 0 }, 'hand')).toBe(false);
  });

  it('amplifies hand movement by the gain and clamps to maxDraw', () => {
    s.grab({ x: 300, y: 500 }, 'hand');
    s.aim({ x: 260, y: 540 }); // (-40,+40) × gain 2 = (-80,+80)
    expect(s.draw.x).toBeCloseTo(-80);
    expect(s.draw.y).toBeCloseTo(80);
    s.aim({ x: 100, y: 500 }); // clamps to maxDraw
    expect(s.drawLen()).toBeCloseTo(165, 5);
  });

  it('launches opposite to the pull, proportional to power', () => {
    s.grab({ x: 300, y: 500 }, 'hand');
    s.aim({ x: 250, y: 500 }); // (-50,0)×2 = (-100,0)
    const l = s.release();
    expect(l).not.toBeNull();
    expect(l.vx).toBeCloseTo(100 * 0.255);
    expect(l.vy).toBeCloseTo(0);
    expect(s.state).toBe(S.FLYING);
  });

  it('does NOT spend the bird on a too-small pull (cancels instead)', () => {
    s.grab({ x: 300, y: 500 }, 'hand');
    s.aim({ x: 295, y: 500 }); // tiny draw < minDraw
    const l = s.release();
    expect(l).toBeNull();
    expect(s.state).toBe(S.READY);
  });

  it('fires from the CURRENT draw (what you last aimed), not a past deeper one', () => {
    s.grab({ x: 300, y: 500 }, 'hand');
    s.aim({ x: 240, y: 500 }); // momentarily deep: (-120,0)
    s.aim({ x: 280, y: 500 }); // settle at a shallower aim: (-40,0)
    const l = s.release();
    expect(l.vx).toBeCloseTo(40 * 0.255); // fires from the current (-40), not the -120 peak
  });
});

describe('Slingshot (mouse = absolute)', () => {
  it('draws from the slingshot directly, no amplification', () => {
    const s = new Slingshot(CFG);
    s.grab({ x: 320, y: 500 }, 'mouse');
    s.aim({ x: 220, y: 560 });
    expect(s.draw.x).toBeCloseTo(-100);
    expect(s.draw.y).toBeCloseTo(60);
  });

  it('rejects a mouse grab that starts outside the grab radius', () => {
    const s = new Slingshot(CFG);
    expect(s.grab({ x: 900, y: 500 }, 'mouse')).toBe(false);
    expect(s.state).toBe(S.READY);
  });
});

/* ------------------------------------------------------------------ */
/*  Full gesture simulation — the real webcam pipeline, frame by frame  */
/* ------------------------------------------------------------------ */
describe('full hand gesture → launch', () => {
  // Test the original standalone controller API. The camera adapter is covered in tracking.test.js.

  function makeDriver(det) {
    let wasPresent = false;
    return (s, { handX, handY, gap, span = 200, present = true }) => {
      if (!present) {
        wasPresent = false;
        return s.stepHand({ present: false });
      }
      const pinch = wasPresent ? det.update(gap, span) : det.sync(gap, span);
      wasPresent = true;
      return s.stepHand({ present: true, down: pinch.down, up: pinch.up, pos: { x: handX, y: handY } });
    };
  }

  it('pinch → pull back-left → open fires the bird up and to the right', () => {
    const s = new Slingshot(CFG);
    const drive = makeDriver(new PinchDetector({ confirm: 3 }));
    let launch = null;
    const script = [
      { handX: 300, handY: 480, gap: 200 }, // open, hovering
      { handX: 300, handY: 480, gap: 70 }, // pinch…
      { handX: 300, handY: 480, gap: 70 },
      { handX: 300, handY: 480, gap: 70 }, // …confirmed (grab here)
      { handX: 280, handY: 500, gap: 70 }, // pull back-down-left
      { handX: 255, handY: 522, gap: 70 },
      { handX: 240, handY: 535, gap: 70 }, // settle on the aim
      { handX: 240, handY: 535, gap: 170 }, // open…
      { handX: 240, handY: 535, gap: 170 },
      { handX: 240, handY: 535, gap: 170 }, // …confirmed (fires here)
    ];
    for (const f of script) {
      const r = drive(s, f);
      if (r.launch) launch = r.launch;
    }
    expect(launch).not.toBeNull();
    expect(launch.vx).toBeGreaterThan(5); // toward the pigs (right)
    expect(launch.vy).toBeLessThan(0); // and upward (an arc)
    expect(s.state).toBe(S.FLYING);
  });

  it('a brief tracking dropout mid-pull does NOT cancel the aim', () => {
    const s = new Slingshot(CFG);
    const drive = makeDriver(new PinchDetector({ confirm: 3 }));
    const pinch = { handX: 300, handY: 480, gap: 70 };
    drive(s, { handX: 300, handY: 480, gap: 200 });
    for (let i = 0; i < 3; i++) drive(s, pinch); // grab (confirmed)
    drive(s, { handX: 260, handY: 520, gap: 70 }); // pulling
    expect(s.state).toBe(S.AIM);
    for (let i = 0; i < 10; i++) s.stepHand({ present: false }); // brief dropout
    expect(s.state).toBe(S.AIM); // aim survives
  });

  it('a long dropout eventually cancels the aim without spending the bird', () => {
    const s = new Slingshot(CFG);
    const drive = makeDriver(new PinchDetector({ confirm: 3 }));
    drive(s, { handX: 300, handY: 480, gap: 200 });
    for (let i = 0; i < 3; i++) drive(s, { handX: 300, handY: 480, gap: 70 });
    drive(s, { handX: 250, handY: 520, gap: 70 });
    for (let i = 0; i < 20; i++) s.stepHand({ present: false }); // > grace
    expect(s.state).toBe(S.READY);
  });

  it('opening without pulling back enough does not fire (reports tooshort)', () => {
    const s = new Slingshot(CFG);
    const drive = makeDriver(new PinchDetector({ confirm: 3 }));
    drive(s, { handX: 300, handY: 490, gap: 200 });
    for (let i = 0; i < 3; i++) drive(s, { handX: 300, handY: 490, gap: 70 }); // grab, barely moved
    let last;
    for (let i = 0; i < 3; i++) last = drive(s, { handX: 300, handY: 490, gap: 170 }); // open
    expect(last.action).toBe('tooshort');
    expect(s.state).toBe(S.READY);
  });

  it('a pinch while a bird is flying cannot grab a second shot', () => {
    const s = new Slingshot(CFG);
    s.state = S.FLYING;
    const drive = makeDriver(new PinchDetector({ confirm: 3 }));
    let acts = [];
    drive(s, { handX: 500, handY: 300, gap: 200 });
    for (let i = 0; i < 4; i++) acts.push(drive(s, { handX: 500, handY: 300, gap: 70 }).action);
    expect(acts.every((a) => a === 'none')).toBe(true);
    expect(s.state).toBe(S.FLYING);
  });
});
