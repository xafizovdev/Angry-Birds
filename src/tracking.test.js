import { it, expect } from 'vitest';
import { Tracker, projection } from './tracking.js';
import { Slingshot } from './input.js';
import { SLING, MAX, MIN, POWER } from './physics.js';
function sample(x, y, gap, scale = 1) {
  const p = (u, v) => ({ x: 1 - (x + u * scale) / 1280, y: (y + v * scale) / 720 });
  const pts = Array.from({ length: 21 }, () => p(0, 0));
  pts[0] = p(0, 165);
  pts[9] = p(0, 65);
  pts[5] = p(-36, 65);
  pts[17] = p(32, 65);
  pts[4] = p(-gap / 2, 0);
  pts[8] = p(gap / 2, 0);
  return pts;
}
it('uses the same mirrored cover crop for 4:3 cameras', () => {
  const map = projection(640, 480);
  expect(map({ x: 0.75, y: 0.125 })).toEqual({ x: 320, y: 0 });
  expect(map({ x: 0.5, y: 0.5 })).toEqual({ x: 640, y: 360 });
});
for (const s of [0.45, 1, 2])
  it('opens exactly once despite a gap and a recoil at scale ' + s, () => {
    const t = new Tracker(),
      ctrl = new Slingshot({ sling: SLING, maxDraw: MAX, minDraw: MIN, power: POWER });
    const launches = [];
    let now = 0;
    function drive(frame) {
      const p = t.read(frame, 1280, 720, (now += 36));
      if (!p) return;
      if (p.down) ctrl.grab(p.anchor, 'hand');
      if (p.pinching && !p.opening) ctrl.aim(p.pos);
      if (p.up) launches.push(ctrl.release());
    }
    drive(sample(600, 300, 12, s));
    expect(t.pinch.pinching).toBe(false);
    drive(sample(600, 300, 12, s));
    for (let i = 0; i < 6; i++) drive(sample(470, 345, 12, s));
    const pull = ctrl.birdPos();
    drive(null);
    drive(null);
    drive(sample(590, 295, 95, s));
    drive(sample(606, 291, 92, s));
    drive(sample(606, 291, 90, s));
    expect(launches).toHaveLength(1);
    expect(launches[0].from).toEqual(pull);
    expect(launches[0].vx).toBeGreaterThan(16);
    expect(launches[0].vy).toBeLessThan(0);
  });
it('a long loss resets without an open edge', () => {
  const t = new Tracker();
  for (const time of [100, 130]) t.read(sample(400, 300, 12), 1280, 720, time);
  expect(t.pinch.pinching).toBe(true);
  expect(t.read(null, 1280, 720, 640)).toEqual({ lost: true });
  expect(t.read(sample(400, 300, 100), 1280, 720, 672).up).toBe(false);
});
it('mirrored hand stays aligned with the cover video in the added side margins', () => {
  const width = (1920 * 720) / 929;
  const project = projection(1280, 720, width);
  const left = project({ x: 1, y: 0.5 }),
    right = project({ x: 0, y: 0.5 });
  expect(left.x).toBeCloseTo(-(width - 1280) / 2);
  expect(right.x).toBeCloseTo(1280 + (width - 1280) / 2);
  expect(project({ x: 0.5, y: 0.5 })).toEqual({ x: 640, y: 360 });
});
