import { describe, it, expect } from 'vitest';
import { LEVELS, MATERIALS, PIG_SCORE, SMALL_PIG_SCORE } from './levels.js';
import { BIRD_TYPES, birdTypeAt, DEFAULT_SEQUENCE } from './birds.js';

const W = 1280,
  H = 720,
  GROUND_Y = 640;

describe('level data integrity', () => {
  it('ships a non-empty list of levels', () => {
    expect(LEVELS.length).toBeGreaterThanOrEqual(8);
  });

  LEVELS.forEach((lvl, i) => {
    describe(`Level ${i + 1} (${lvl.name})`, () => {
      it('has a name, at least one bird and at least one pig (is winnable)', () => {
        expect(typeof lvl.name).toBe('string');
        expect(lvl.birds).toBeGreaterThanOrEqual(1);
        expect(lvl.pigs.length).toBeGreaterThanOrEqual(1);
      });

      it('only uses bird types that exist', () => {
        (lvl.birdTypes || []).forEach((t) => expect(BIRD_TYPES[t], `bird "${t}"`).toBeDefined());
      });

      it('only uses materials that exist', () => {
        lvl.blocks.forEach((b) => expect(MATERIALS[b.type], `material "${b.type}"`).toBeDefined());
      });

      it('places every pig on the field and above the ground', () => {
        lvl.pigs.forEach((p) => {
          expect(p.r).toBeGreaterThan(0);
          expect(p.x).toBeGreaterThan(0);
          expect(p.x).toBeLessThan(W);
          expect(p.y).toBeLessThanOrEqual(GROUND_Y + 2);
          expect(p.y).toBeGreaterThan(0);
        });
      });

      it('places every block within the field', () => {
        lvl.blocks.forEach((b) => {
          expect(b.w).toBeGreaterThan(0);
          expect(b.h).toBeGreaterThan(0);
          expect(b.x).toBeGreaterThan(0);
          expect(b.x).toBeLessThan(W);
          expect(b.y).toBeLessThanOrEqual(H);
        });
      });

      it('leaves the slingshot area (left of x=430) clear of blocks and pigs', () => {
        lvl.blocks.forEach((b) => expect(b.x).toBeGreaterThan(430));
        lvl.pigs.forEach((p) => expect(p.x).toBeGreaterThan(430));
      });
    });
  });
});

describe('bird line-up', () => {
  it('scores are sane', () => {
    expect(PIG_SCORE).toBeGreaterThan(0);
    expect(SMALL_PIG_SCORE).toBeGreaterThan(PIG_SCORE);
  });

  it('every bird type has the colours the renderer needs', () => {
    Object.values(BIRD_TYPES).forEach((t) => {
      expect(typeof t.color).toBe('string');
      expect(typeof t.stroke).toBe('string');
      expect(typeof t.belly).toBe('string');
    });
  });

  it('birdTypeAt always returns a valid type, even past the end', () => {
    const lvl = LEVELS[0];
    for (let i = 0; i < lvl.birds + 3; i++) {
      expect(BIRD_TYPES[birdTypeAt(lvl, i)]).toBeDefined();
    }
    expect(BIRD_TYPES[birdTypeAt({ birdTypes: [] }, 0)]).toBeDefined(); // falls back
    expect(DEFAULT_SEQUENCE.every((t) => BIRD_TYPES[t])).toBe(true);
  });
});
