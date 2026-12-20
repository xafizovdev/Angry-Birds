/**
 * storage.js — persists per-level progress (stars earned + best score) in
 * localStorage so the player keeps their results between sessions.
 */
const KEY = 'handSlingshot.progress.v1';

export const Progress = {
  load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  },

  save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }
  },

  /** Record a result, keeping the best stars/score seen for that level. */
  record(levelIndex, stars, score) {
    const data = this.load();
    const prev = data[levelIndex] || { stars: 0, score: 0 };
    data[levelIndex] = {
      stars: Math.max(prev.stars, stars),
      score: Math.max(prev.score, score),
    };
    this.save(data);
    return data[levelIndex];
  },

  stars(levelIndex) {
    return (this.load()[levelIndex] || {}).stars || 0;
  },
  best(levelIndex) {
    return (this.load()[levelIndex] || {}).score || 0;
  },

  /** A level is unlocked if it's the first one or the previous one is cleared. */
  isUnlocked(levelIndex) {
    if (levelIndex === 0) return true;
    return this.stars(levelIndex - 1) > 0;
  },

  totalStars() {
    const data = this.load();
    return Object.values(data).reduce((s, v) => s + (v.stars || 0), 0);
  },
};
