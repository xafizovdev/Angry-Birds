import Matter from 'matter-js';
import { it, expect } from 'vitest';
import { Round, POWER, SLING, predict } from './physics.js';
import { LEVELS } from './levels.js';
function wait(r, n) {
  for (let i = 0; i < n; i++) r.tick();
}
function shoot(r, x, y) {
  const from = { x: SLING.x - x, y: SLING.y + y };
  r.hold(from);
  return r.launch({ from, vx: x * POWER, vy: -y * POWER });
}
it('wakes a sleeping, loaded body and matches the guide after a long aim', () => {
  const r = new Round(0);
  wait(r, 420);
  expect(r.bird.body.isSleeping).toBe(true);
  expect(shoot(r, 124, 42)).toBe(true);
  expect(r.bird.body.isSleeping).toBe(false);
  const guide = predict({ x: -124, y: 42 });
  for (let i = 0; i < 46; i++) {
    r.tick();
    const target = guide.next().value;
    expect(r.bird.body.position.x).toBeCloseTo(target.x, 5);
    expect(r.bird.body.position.y).toBeCloseTo(target.y, 5);
  }
  expect(r.bird.body.position.x).toBeGreaterThan(490);
  expect(r.left).toBe(3);
});
it('splits into three real bodies just once without spending a second bird', () => {
  const r = new Round(0);
  shoot(r, 131, 41);
  wait(r, 26);
  expect(r.ability()).toBe(true);
  expect(r.ability()).toBe(false);
  wait(r, 15);
  expect(r.shots).toHaveLength(3);
  expect(r.shots[2].body.position.y - r.shots[1].body.position.y).toBeGreaterThan(40);
  expect(r.left).toBe(3);
});
it('resolves misses and waits for a fresh shot', () => {
  const r = new Round(0);
  for (let i = 0; i < 4; i++) {
    wait(r, 240);
    expect(shoot(r, 26, 1)).toBe(true);
    wait(r, 850);
    expect(r.left).toBe(3 - i);
  }
  expect(r.outcome).toBe('lose');
});
const clears = [
  [[135, 28, 40]],
  [
    [125, 20, 0],
    [135, 28, 40],
  ],
  [
    [157, 12, 76],
    [120, 18, 0],
  ],
  [
    [127, 35, 40],
    [135, 28, 0],
  ],
  [
    [135, 28, 0],
    [135, 28, 88],
  ],
  [
    [155, 24, 88],
    [120, 18, 40],
  ],
  [
    [140, 42, 0],
    [135, 28, 0],
    [125, 20, 40],
  ],
  [
    [135, 48, 0],
    [157, 12, 40],
  ],
];
LEVELS.forEach((l, i) =>
  it(l.name + ' starts stable and can be cleared within budget', () => {
    const r = new Round(i);
    wait(r, 180);
    expect(r.targets).toBe(l.pigs.length);
    expect(r.score).toBe(0);
    for (const [x, y, when] of clears[i]) {
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(160);
      expect(shoot(r, x, y)).toBe(true);
      for (let t = 0; t < 930 && r.phase !== 'ready' && !r.outcome; t++) {
        if (t === when) r.ability();
        r.tick();
      }
    }
    expect(r.outcome).toBe('win');
  }),
);

function settledFortress() {
  const r = new Round(2);
  wait(r, 420);
  const top = r.pigs.find((p) => p.body.position.y < 400);
  const beam = r.blocks.find((b) => b.type === 'stone' && b.body.position.y < 420);
  const columns = r.blocks.filter((b) => b.type === 'wood' && b.h > 95 && b.body.position.y < 500);
  return { r, top, beam, columns };
}
it('a pig falls as soon as the platform under it breaks, even after waiting', () => {
  const { r, top, beam } = settledFortress(),
    y = top.body.position.y;
  r.damage(beam, Infinity);
  wait(r, 30);
  expect(top.body.position.y).toBeGreaterThan(y + 25);
});
it('both the cap stone and its passenger fall when both posts disappear', () => {
  const { r, top, beam, columns } = settledFortress();
  expect(columns.length).toBe(2);
  const y = top.body.position.y,
    roof = beam.body.position.y;
  columns.forEach((b) => r.damage(b, Infinity));
  wait(r, 30);
  expect(beam.body.position.y).toBeGreaterThan(roof + 25);
  expect(top.body.position.y).toBeGreaterThan(y + 25);
  wait(r, 240);
  expect(beam.body.position.y).toBeGreaterThan(roof + 90);
});
it('a pig survives a small drop and breaks after a hard fall', () => {
  for (const [height, dead] of [
    [8, false],
    [105, true],
  ]) {
    const r = new Round(0),
      p = r.pigs[0];
    Matter.Body.setPosition(p.body, { x: 550, y: 650 - p.r - height });
    wait(r, 150);
    expect(!!p.dead).toBe(dead);
  }
});
it('a heavy beam resting on a pig crushes it without an initial hard hit', () => {
  const r = new Round(0),
    p = r.pigs[0];
  const board = r.blocks.find((b) => b.type === 'wood' && b.body.position.x > 1050);
  Matter.Body.setPosition(p.body, { x: 550, y: 650 - p.r });
  Matter.Body.setPosition(board.body, { x: 550, y: 650 - p.r * 2 - board.h / 2 - 2 });
  wait(r, 15);
  expect(p.dead).toBeFalsy();
  wait(r, 90);
  expect(p.dead).toBe(true);
});
it('a solid hit by the bird is sufficient and scores once', () => {
  const r = new Round(0),
    p = r.pigs[0];
  Matter.Body.setPosition(p.body, { x: 500, y: 485 });
  shoot(r, 66, 3);
  wait(r, 100);
  expect(p.dead).toBe(true);
  expect(r.score).toBe(1000);
});
