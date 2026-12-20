import Matter from 'matter-js';
import { LEVELS, MATERIALS, PIG_SCORE, SMALL_PIG_SCORE } from './levels.js';
import { birdTypeAt } from './birds.js';
const { Bodies, Body, Composite, Engine, Events, Sleeping } = Matter;
export const W = 1280,
  H = 720,
  GROUND = 650,
  SLING = { x: 274, y: 480 },
  MAX = 160,
  POWER = 0.157,
  MIN = 21;
export const STEP = 1000 / 120;
const DRAG = 0.002,
  G = 1.13,
  radius = 22;
// Keep supports dynamic even after a long wait. A removed support may never
// generate another collision, so a sleeping pig or plank would remain suspended.
const PIG_HP = 29;
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

// Matter.js 0.19 leaves the sleeping flag intact after setStatic(false).
export function launchBody(body, { from, vx, vy }) {
  Body.setStatic(body, false);
  Sleeping.set(body, false);
  Body.setPosition(body, from);
  Body.setVelocity(body, { x: vx, y: vy });
}
export function* predict(draw, margin = 0) {
  let x = SLING.x + draw.x,
    y = SLING.y + draw.y;
  const dt = STEP / (1000 / 60),
    air = 1 - DRAG * dt;
  let vx = -draw.x * POWER * dt,
    vy = -draw.y * POWER * dt;
  for (let i = 0; i < 330; i++) {
    vx *= air;
    vy = vy * air + G * 0.001 * STEP * STEP;
    x += vx;
    y += vy;
    yield { x, y };
    if (y >= GROUND - radius || x > W + margin || x < -margin) break;
  }
}

// At collisionStart the velocities still represent a single physics substep.
// Use only the closing speed along the normal, so a grazing hit does less harm.
function pigImpact({ bodyA: a, bodyB: b, collision: { normal: n, supports } }) {
  const along = (body, pt) => {
    const dx = pt.x - body.position.x,
      dy = pt.y - body.position.y;
    return (
      n.x * (body.velocity.x - body.angularVelocity * dy) +
      n.y * (body.velocity.y + body.angularVelocity * dx)
    );
  };
  let speed = 0;
  for (const pt of supports) speed = Math.max(speed, along(b, pt) - along(a, pt));
  return (speed * (1000 / 60)) / STEP;
}

export class Round {
  constructor(index, emit = () => {}) {
    this.index = index;
    this.margin = 0;
    this.level = LEVELS[index];
    this.emit = emit;
    this.engine = Engine.create({ enableSleeping: true, positionIterations: 9, velocityIterations: 7 });
    this.engine.gravity.y = G;
    this.score = 0;
    this.left = this.level.birds;
    this.time = 0;
    this.pending = [];
    this.shots = [];
    this.outcome = null;
    this.add(Bodies.rectangle(W / 2, GROUND + 45, W * 4, 90, { isStatic: true, label: 'ground' }));
    this.blocks = this.level.blocks.map(({ x, y, w, h, type }) => {
      const mat = MATERIALS[type];
      const body = Bodies.rectangle(x, y, w, h, {
        density: mat.density,
        friction: 0.64,
        restitution: mat.restitution,
        label: 'block',
        sleepThreshold: 0,
      });
      return this.add(body, { w, h, type, mat, hp: mat.hp });
    });
    this.pigs = this.level.pigs.map(({ x, y, r }) =>
      this.add(
        Bodies.circle(x, y, r, {
          density: 0.0019,
          friction: 0.55,
          restitution: 0.18,
          label: 'pig',
          sleepThreshold: 0,
        }),
        { r, hp: PIG_HP, pressure: 0 },
      ),
    );
    this.spawn();
    Events.on(this.engine, 'collisionStart', ({ pairs }) => {
      for (const pair of pairs) {
        const { bodyA: a, bodyB: b } = pair;
        const speed = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
        // A rotating board may hit with its tip even when its centre barely moves.
        const impact = a.label === 'pig' || b.label === 'pig' ? pigImpact(pair) : 0;
        if (speed < 2.9 && impact < 3) continue;
        this.pending.push(() => {
          this.hit(a, b, speed, impact);
          this.hit(b, a, speed, impact);
        });
      }
    });
  }
  // Sustained compression requires both a weight above and support below.
  // Resting next to a block, or rolling along the ground, is harmless.
  compression() {
    for (const p of this.pigs) {
      p.load = 0;
      p.supported = false;
    }
    for (const pair of this.engine.pairs.list) {
      if (!pair.isActive) continue;
      const {
        bodyA: a,
        bodyB: b,
        collision: { normal },
      } = pair;
      const isA = a.label === 'pig';
      if (!isA && b.label !== 'pig') continue;
      const p = (isA ? a : b).plugin.item,
        other = isA ? b : a;
      if (p.dead || other.plugin.item.dead) continue;
      const ny = isA ? normal.y : -normal.y;
      if (ny < -0.52) p.supported = true;
      if (ny > 0.52 && other.label === 'block') p.load += other.mass * ny;
    }
    for (const p of this.pigs) {
      if (p.dead) continue;
      const load = p.load / p.body.mass;
      if (!p.supported || load < 1.45) {
        p.pressure = 0;
        continue;
      }
      p.pressure += STEP;
      if (p.pressure > 140) this.damage(p, (Math.min(2.2, load * 0.38) * STEP) / 16.667);
    }
  }
  add(body, props = {}) {
    const entry = { body, ...props };
    body.plugin.item = entry;
    Composite.add(this.engine.world, body);
    return entry;
  }
  projectile(x, y, r = radius) {
    const b = Bodies.circle(x, y, r, {
      density: 0.0056,
      frictionAir: DRAG,
      friction: 0.62,
      restitution: 0.31,
      label: 'bird',
      collisionFilter: { group: -1 },
    });
    const s = this.add(b, { r, trail: [] });
    this.shots.push(s);
    return s;
  }
  spawn() {
    this.shots.forEach((s) => Composite.remove(this.engine.world, s.body));
    this.shots = [];
    this.type = birdTypeAt(this.level, this.level.birds - this.left);
    this.bird = this.projectile(SLING.x, SLING.y);
    Body.setStatic(this.bird.body, true);
    this.phase = 'ready';
    this.used = false;
    this.flight = 0;
    this.quiet = 0;
    this.emit('ready');
  }
  hold(pos) {
    if (this.phase === 'ready') Body.setPosition(this.bird.body, pos);
  }
  launch(l) {
    if (this.phase !== 'ready' || !l) return false;
    launchBody(this.bird.body, l);
    this.pull = { x: l.from.x - SLING.x, y: l.from.y - SLING.y };
    this.left--;
    this.phase = 'flight';
    this.emit('launch', l.from);
    return true;
  }
  ability() {
    if (this.phase !== 'flight' || this.used || this.bird.dead) return false;
    const b = this.bird.body,
      { x, y } = b.position,
      { x: vx, y: vy } = b.velocity;
    if (x > W + this.margin + 25 || y > GROUND + 25 || x < -this.margin) return false;
    this.used = true;
    Sleeping.set(b, false);
    switch (this.type) {
      case 'blue':
        Body.scale(b, 0.72, 0.72);
        this.bird.r = radius * 0.72;
        for (const sign of [-1, 1]) {
          const s = this.projectile(x, y + sign * 12, 15);
          Body.setVelocity(s.body, { x: vx * 0.99, y: vy + sign * 3.25 });
        }
        break;
      case 'yellow':
        Body.setVelocity(b, { x: clamp(vx * 1.65, 14, 34), y: vy * 0.75 });
        break;
      case 'white':
        Body.setVelocity(b, { x: vx * 0.32, y: 23 });
        break;
      case 'black':
        this.remove(this.bird);
        this.blast(x, y, 184, 145);
        break;
      case 'red':
        this.blast(x + 32, y, 153, 86);
        break;
    }
    this.emit('skill', { x, y });
    return true;
  }
  remove(item) {
    item.dead = true;
    Composite.remove(this.engine.world, item.body);
  }
  hit(target, other, speed, impact) {
    const item = target.plugin.item;
    if (!item || item.dead) return;
    if (target.label === 'pig') {
      if (impact < 3) return;
      const factor =
        other.label === 'bird'
          ? 1.26
          : other.label === 'block'
            ? clamp(Math.sqrt(other.mass / target.mass) * 0.71, 0.83, 1.22)
            : 1;
      item.lastHit = this.time;
      this.damage(item, 0.65 * impact * impact * factor);
      return;
    }
    if (speed < 2.9) return;
    if (target.label === 'bird') {
      if (this.type === 'black' && !this.used) this.ability();
      if (this.type === 'white' && this.used && !item.impacted) {
        item.impacted = true;
        this.blast(target.position.x, target.position.y, 148, 110);
      }
      if (!item.hit) this.emit('hit', { ...target.position, type: 'stone' });
      item.hit = true;
      return;
    }
    if (target.label === 'ground') return;
    const direct = other.label === 'bird';
    const boost =
      direct &&
      ((this.type === 'yellow' && item.type === 'wood') ||
        (this.type === 'blue' && item.type === 'glass'))
        ? 1.8
        : 1;
    const damage = speed * (direct ? 5.2 : 2.65) * boost;
    if (speed > 4 && item.mat) this.emit('hit', { ...target.position, type: item.type });
    this.damage(item, damage);
  }
  damage(item, dmg) {
    if (item.dead) return;
    item.hp -= dmg;
    if (item.hp > 0) return;
    this.remove(item);
    const { x, y } = item.body.position;
    const points = item.mat ? item.mat.points : item.r <= 19 ? SMALL_PIG_SCORE : PIG_SCORE;
    this.score += points;
    this.emit('break', { x, y, points, color: item.mat?.fill, pig: !item.mat });
    if (item.mat?.explosive) this.pending.push(() => this.blast(x, y, 173, 127));
  }
  blast(x, y, range, power) {
    this.emit('blast', { x, y, range });
    for (const item of [...this.pigs, ...this.blocks]) {
      if (item.dead) continue;
      const b = item.body,
        dx = b.position.x - x,
        dy = b.position.y - y;
      const d = Math.hypot(dx, dy) || 1,
        ratio = 1 - d / range;
      if (ratio <= 0) continue;
      Sleeping.set(b, false);
      Body.setVelocity(b, {
        x: b.velocity.x + (dx / d) * ratio * 12,
        y: b.velocity.y + (dy / d - 0.62) * ratio * 10,
      });
      this.damage(item, power * ratio);
    }
  }
  get targets() {
    return this.pigs.filter((p) => !p.dead).length;
  }
  tick() {
    if (this.outcome) return;
    this.time++;
    Engine.update(this.engine, STEP);
    // Remove struck bodies only after Matter has finished resolving each pair.
    while (this.pending.length) this.pending.shift()();
    // A pig can fall together with its platform. They stay in contact, so
    // collisionStart alone misses the jolt when the platform lands.
    for (const p of this.pigs) {
      if (p.dead) continue;
      const vy = p.body.velocity.y;
      if (p.dropSpeed > 4 && vy < p.dropSpeed * 0.48 && this.time - (p.lastHit ?? -10) > 3) {
        this.damage(p, 0.65 * (p.dropSpeed - Math.max(0, vy)) ** 2);
        p.lastHit = this.time;
      }
      p.dropSpeed = vy;
    }
    this.compression();
    for (const p of this.pigs) {
      const { x, y } = p.body.position;
      if (!p.dead && (x < -p.r - this.margin || x > W + this.margin + p.r || y > H + 35))
        this.damage(p, Infinity);
    }
    if (this.phase === 'won') {
      if (++this.finishTime >= 115) this.outcome = 'win';
      return;
    }
    if (!this.targets) {
      this.phase = 'won';
      this.finishTime = 0;
      return;
    }
    if (this.phase !== 'flight') return;
    this.flight++;
    const moving = (item) => {
      const { position: p, speed, isSleeping } = item.body;
      return (
        !item.dead &&
        p.x > -55 - this.margin &&
        p.x < W + this.margin + 55 &&
        p.y < H + 80 &&
        !isSleeping &&
        speed > 0.72
      );
    };
    for (const s of this.shots) {
      if (this.time % 3 === 0 && !s.dead) {
        s.trail.push({ ...s.body.position });
        if (s.trail.length > 18) s.trail.shift();
      }
    }
    const active =
      this.shots.some(moving) ||
      this.pigs.some((p) => moving(p) || (!p.dead && p.pressure > 0)) ||
      this.blocks.some(moving);
    this.quiet = active ? 0 : this.quiet + 1;
    if ((this.flight > 115 && this.quiet > 63) || this.flight > 740) {
      if (this.left > 0) this.spawn();
      else this.outcome = 'lose';
    }
  }
}
