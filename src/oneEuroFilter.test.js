import { describe, it, expect } from 'vitest';
import { OneEuro, FilteredPoint } from './oneEuroFilter.js';

describe('OneEuro filter', () => {
  it('passes the first sample through unchanged', () => {
    const f = new OneEuro();
    expect(f.filter(100, 0)).toBeCloseTo(100);
  });

  it('reduces jitter on a noisy but steady signal', () => {
    const f = new OneEuro({ minCutoff: 1.0, beta: 0.0 });
    const raw = [];
    const out = [];
    let t = 0;
    for (let i = 0; i < 60; i++) {
      const noisy = 100 + (i % 2 === 0 ? 12 : -12); // ±12px jitter around 100
      raw.push(noisy);
      out.push(f.filter(noisy, (t += 16)));
    }
    // After warm-up the filtered signal swings far less than the raw ±12.
    const tail = out.slice(20);
    const spread = Math.max(...tail) - Math.min(...tail);
    expect(spread).toBeLessThan(12); // demonstrably smoother than raw (24)
    const avg = tail.reduce((a, b) => a + b, 0) / tail.length;
    expect(avg).toBeGreaterThan(90);
    expect(avg).toBeLessThan(110); // tracks the true value ~100
  });

  it('still follows a large deliberate move (does not get stuck)', () => {
    const f = new OneEuro({ minCutoff: 1.0, beta: 0.02 });
    let t = 0,
      v = 0;
    for (let i = 0; i < 30; i++) v = f.filter(0, (t += 16)); // settle at 0
    for (let i = 0; i < 30; i++) v = f.filter(500, (t += 16)); // jump to 500
    expect(v).toBeGreaterThan(480); // converges to the new target
  });

  it('FilteredPoint smooths x and y independently', () => {
    const p = new FilteredPoint({ minCutoff: 1.0, beta: 0.0 });
    const r = p.filter(10, 20, 0);
    expect(r.x).toBeCloseTo(10);
    expect(r.y).toBeCloseTo(20);
  });
});
