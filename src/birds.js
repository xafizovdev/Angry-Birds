export const BIRD_TYPES = {
  red: { color: '#e23b2e', stroke: '#8c1c14', belly: '#f4c9a0' },
  yellow: { color: '#f5c518', stroke: '#b38a00', belly: '#fff2b0' },
  blue: { color: '#39a0e0', stroke: '#1f6f9e', belly: '#dff1fb' },
  black: { color: '#3a3a3a', stroke: '#111111', belly: '#6a6a6a' },
  white: { color: '#f2f2f2', stroke: '#b9b9b9', belly: '#ffffff' },
};

/** Fallback sequence if a level doesn't specify its own bird line-up. */
export const DEFAULT_SEQUENCE = ['red', 'yellow', 'blue', 'black', 'white'];

export function birdTypeAt(level, index) {
  const seq = level.birdTypes && level.birdTypes.length ? level.birdTypes : DEFAULT_SEQUENCE;
  return seq[Math.min(index, seq.length - 1)] || 'red';
}

export const SKILL = {
  blue: 'Uchga bo‘linish',
  red: 'Zarba to‘lqini',
  yellow: 'Tezlanish',
  black: 'Portlash',
  white: 'Pastga sho‘ng‘ish',
};
