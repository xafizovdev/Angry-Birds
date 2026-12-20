import { Round, SLING, MAX, MIN, POWER, W, H, STEP } from './physics.js';
import { Slingshot, S } from './input.js';
import { Tracker } from './tracking.js';
import { Camera } from './camera.js';
import { AudioEngine } from './audio.js';
import { Particles } from './particles.js';
import { Progress } from './storage.js';
import { LEVELS } from './levels.js';
import { SKILL } from './birds.js';
import { renderer } from './art.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game'),
  view = { width: W, margin: 0 },
  render = renderer(canvas, view),
  audio = new AudioEngine(),
  fx = new Particles();
const tracker = new Tracker();
const ctrl = new Slingshot({
  sling: SLING,
  maxDraw: MAX,
  minDraw: MIN,
  power: POWER,
  gain: 1.24,
  grabRadius: 91,
});
let round,
  modal = '',
  rings = [],
  shake = 0,
  pointer = null,
  notice = '',
  until = 0,
  lastHover = null,
  debug = false;
const camera = new Camera($('cam'), handFrame, (message) => {
  if (!camera.active) {
    tracker.reset();
    unhover();
    $('cursor').hidden = true;
    if (isHandAim()) cancel();
  }
  $('camera').classList.toggle('on', camera.active);
  $('camera').querySelector('span').textContent = camera.active
    ? 'Kamerani o‘chirish'
    : camera.busy
      ? 'Yuklanmoqda…'
      : 'Kamerani yoqish';
  flash(message, camera.busy ? Infinity : 6000);
});
function flash(msg, ms = 1700) {
  notice = msg;
  until = performance.now() + ms;
}
function isHandAim() {
  return ctrl.state === S.AIM && ctrl.mode === 'hand';
}
function cancel() {
  ctrl.ready();
  pointer = null;
  round.hold(SLING);
}
function event(type, p) {
  switch (type) {
    case 'ready':
      ctrl.ready();
      pointer = null;
      break;
    case 'launch':
      audio.launch();
      fx.burst(p.x, p.y, { count: 9, speed: 3, life: 16 });
      break;
    case 'hit':
      if (p.type === 'glass') audio.hitGlass();
      else if (p.type === 'wood') audio.hitWood();
      else audio.hitStone();
      break;
    case 'skill':
      audio.pop();
      fx.burst(p.x, p.y, { count: 20, speed: 5, life: 20 });
      break;
    case 'break':
      if (p.pig) {
        audio.pop();
        shake = 4;
      }
      fx.burst(p.x, p.y, { count: 15, color: p.color || '#a8e651', speed: 5, size: 7, life: 37 });
      fx.text(p.x, p.y - 22, '+' + p.points, p.pig ? '#fff789' : '#fff', p.pig ? 30 : 23);
      break;
    case 'blast':
      shake = 13;
      audio.explode();
      rings.push({ ...p, life: 30 });
      for (const color of ['#ff9d32', '#ffe657', '#fff'])
        fx.burst(p.x, p.y, { color, count: 19, speed: 10, size: 9 });
  }
}
function start(index) {
  closePanel();
  fx.clear();
  rings = [];
  shake = 0;
  round = new Round(index, event);
  $('number').textContent = index + 1;
  $('levelName').textContent = round.level.name;
  if (!camera.busy) flash('');
}
function grab(pos, mode) {
  if (round.phase !== 'ready' || ctrl.state !== S.READY) return false;
  if (!ctrl.grab(pos, mode)) return false;
  audio.stretch();
  flash('');
  return true;
}
function aim(pos) {
  if (ctrl.state !== S.AIM || round.phase !== 'ready') return;
  ctrl.aim(pos);
  // Restrict the pouch to the draw side and keep it off the ground.
  ctrl.draw.x = Math.min(0, ctrl.draw.x);
  ctrl.draw.y = Math.min(141, ctrl.draw.y);
  round.hold(ctrl.birdPos());
}
function release() {
  if (ctrl.state !== S.AIM || round.phase !== 'ready') return;
  if (ctrl.draw.x > -MIN) {
    cancel();
    flash('Chapga biroz ko‘proq torting');
    return;
  }
  const launch = ctrl.release();
  if (launch) round.launch(launch);
}
function lost() {
  tracker.reset();
  $('cursor').hidden = true;
  unhover();
  if (isHandAim()) {
    cancel();
    flash('Qo‘l ko‘rinmay qoldi. Qush saqlandi.');
  }
}
function handFrame(frame, width, height, t) {
  if (document.hidden) return;
  const p = tracker.read(frame, width, height, t, view.width);
  if (!p) return;
  if (p.lost) {
    lost();
    return;
  }
  if (modal) {
    menuHand(p);
    return;
  }
  if (pointer !== null) return;
  if (round.phase === 'flight') {
    if (p.down) round.ability();
    return;
  }
  if (p.down) {
    // Match the band directly near the fork. Amplify a remote grip slightly.
    ctrl.gain = Math.hypot(tracker.mid.x - SLING.x, tracker.mid.y - SLING.y) < 83 ? 1 : 1.24;
    grab(p.anchor, 'hand');
  }
  if (!isHandAim()) return;
  if (p.up) release();
  else if (p.pinching && !p.opening) aim(p.pos);
}
function unhover() {
  lastHover?.classList.remove('hover');
  lastHover = null;
}
function menuHand(p) {
  const { x, y } = tracker.points[8],
    r = canvas.getBoundingClientRect();
  const cursor = $('cursor');
  cursor.hidden = false;
  const u = (x + view.margin) / view.width;
  cursor.style.left = u * 100 + '%';
  cursor.style.top = (y / H) * 100 + '%';
  const el = document
    .elementFromPoint(r.left + u * r.width, r.top + (y / H) * r.height)
    ?.closest('button:not(:disabled)');
  if (p.down && lastHover) {
    lastHover.click();
    return;
  }
  if (!p.pinching && p.ratio > 0.48) {
    if (el !== lastHover) {
      unhover();
      lastHover = el;
      el?.classList.add('hover');
    }
  }
}
function pos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * view.width) / r.width - view.margin,
    y: ((e.clientY - r.top) * H) / r.height,
  };
}
canvas.onpointerdown = (e) => {
  if (modal || pointer !== null || e.button !== 0) return;
  audio.init();
  if (round.phase === 'flight') {
    round.ability();
    return;
  }
  if (grab(pos(e), 'mouse')) {
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
  }
};
canvas.onpointermove = (e) => {
  if (e.pointerId === pointer) aim(pos(e));
};
canvas.onpointerup = (e) => {
  if (e.pointerId === pointer) {
    pointer = null;
    aim(pos(e));
    release();
  }
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (e.pointerId === pointer) cancel();
};
function stars(n) {
  return '<strong>' + '★'.repeat(n) + '</strong>' + '★'.repeat(3 - n);
}
function closePanel() {
  modal = '';
  $('overlay').hidden = true;
  $('cursor').hidden = true;
  unhover();
}
function button(label, action, gold = false) {
  const b = document.createElement('button');
  b.textContent = label;
  if (gold) b.className = 'gold';
  b.onclick = () => {
    audio.click();
    action();
  };
  return b;
}
function panel(kind, title, details, buttons, count = 0) {
  cancel();
  unhover();
  modal = kind;
  $('overlay').hidden = false;
  $('title').textContent = title;
  $('details').textContent = details;
  $('stars').innerHTML = count ? stars(count) : '';
  $('buttons').replaceChildren(...buttons);
  $('grid').hidden = kind !== 'levels';
}
function levels() {
  panel('levels', 'Bosqichlar', '★  ' + Progress.totalStars() + ' / ' + LEVELS.length * 3, [
    button(
      round.outcome ? 'Qayta o‘ynash' : 'Davom etish',
      () => (round.outcome ? start(round.index) : closePanel()),
      true,
    ),
  ]);
  $('grid').replaceChildren(
    ...LEVELS.map((l, i) => {
      const b = button('', () => start(i), round.index === i);
      b.disabled = !Progress.isUnlocked(i);
      b.innerHTML = '<b>' + (i + 1) + '</b>' + l.name + '<span>' + stars(Progress.stars(i)) + '</span>';
      return b;
    }),
  );
}
function pause() {
  if (modal === 'pause') {
    closePanel();
    return;
  }
  if (modal) return;
  panel(
    'pause',
    'Tanaffus',
    'Bosh va ko‘rsatkich barmoqlaringizni birlashtiring.\nChapga va biroz pastga torting, so‘ng barmoqlarni oching.\nUchish paytida yana qisib, qush qobiliyatini ishlating.',
    [button('Davom etish', closePanel, true), button('Bosqichlar', levels)],
  );
}
function finish() {
  const win = round.outcome === 'win',
    i = round.index,
    actions = [];
  const count = win ? (round.left >= Math.ceil(round.level.birds / 2) ? 3 : round.left ? 2 : 1) : 0;
  if (win) {
    round.score += round.left * 500;
    Progress.record(i, count, round.score);
    audio.win();
    if (i < LEVELS.length - 1) actions.push(button('Keyingi bosqich', () => start(i + 1), true));
  } else audio.fail();
  actions.push(
    button('Qaytadan', () => start(i), !actions.length),
    button('Bosqichlar', levels),
  );
  panel(
    'result',
    win ? (i === LEVELS.length - 1 ? 'O‘yin yakunlandi!' : 'G‘alaba!') : 'Qushlar tugadi',
    round.score +
      ' ball' +
      (win ? '   •   Rekord ' + Progress.best(i) : '   •   ' + round.targets + ' ta nishon qoldi'),
    actions,
    count,
  );
}
$('levels').onclick = levels;
$('pause').onclick = pause;
$('restart').onclick = () => start(round.index);
$('mute').onclick = () => {
  audio.init();
  audio.setMuted(!audio.muted);
  $('sound').setAttribute('d', audio.muted ? 'M17 9l5 6m0-6-5 6' : 'M17 8q4 4 0 8M20 5q7 7 0 14');
};
$('camera').onclick = () => {
  audio.init();
  if (camera.active || camera.busy) camera.stop();
  else camera.start();
};
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    flash('Brauzerda to‘liq ekran mavjud emas.');
  }
};
document.addEventListener('pointerdown', () => audio.init(), { once: true });
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === 'Space' && !modal) {
    e.preventDefault();
    if (isHandAim()) release();
    else round.ability();
    return;
  }
  switch (e.key.toLowerCase()) {
    case 'r':
      start(round.index);
      break;
    case 'escape':
      if (ctrl.state === S.AIM) cancel();
      else if (modal && !round.outcome) closePanel();
      else levels();
      break;
    case 'p':
      pause();
      break;
    case 'd':
      debug = !debug;
      break;
    case 'c':
      if (!modal) $('camera').click();
      break;
    case 'f':
      $('full').click();
      break;
    case 'm':
      $('mute').click();
      break;
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !modal) pause();
});
window.addEventListener('blur', () => {
  if (ctrl.state === S.AIM) cancel();
});
window.addEventListener('pagehide', () => camera.stop());
function put(id, value) {
  if ($(id).textContent !== String(value)) $(id).textContent = value;
}
function hud(now) {
  put('score', round.score);
  put('targets', round.targets);
  const hand = camera.active,
    seen = tracker.last !== null && now - tracker.last < 250;
  let mode = hand ? (seen ? 'Qo‘l aniqlandi' : 'Kamera') : 'Sichqoncha';
  let hint = hand
    ? seen
      ? 'Bosh va ko‘rsatkich barmoqlarni qising, chapga tortib oching'
      : 'Kaftingizni kameraga ko‘rsating'
    : 'Qushni chapga va biroz pastga tortib, qo‘yib yuboring';
  if (!hand && matchMedia('(pointer:coarse)').matches) mode = 'Sensor';
  if (ctrl.state === S.AIM) {
    mode = 'Kuch ' + Math.round((ctrl.drawLen() / MAX) * 100) + '%';
    hint =
      ctrl.draw.x > -MIN
        ? 'Chapga torting'
        : isHandAim()
          ? 'Otish uchun barmoqlarni oching'
          : 'Otish uchun qo‘yib yuboring';
  }
  if (round.phase === 'flight') {
    mode = SKILL[round.type];
    hint = round.used
      ? 'Qobiliyat ishlatildi'
      : hand
        ? 'Barmoqlarni yana qising'
        : 'Ekranni bosing yoki Space tugmasini bosing';
  }
  if (round.phase === 'won') {
    mode = 'G‘alaba!';
    hint = 'Barcha nishonlar urildi';
  }
  put('mode', mode);
  put('hint', hint);
  $('notice').hidden = !notice || now > until;
  put('notice', notice);
  $('debug').hidden = !debug;
  if (debug)
    put(
      'debug',
      'hand ' +
        seen +
        '   pinch ' +
        (tracker.ratio?.toFixed(2) ?? '-') +
        '   ' +
        ctrl.state +
        '\ndraw ' +
        Math.round(ctrl.drawLen()) +
        '   ' +
        round.type +
        '   birds ' +
        round.left +
        '   shots ' +
        round.shots.length,
    );
  if (canvas.dataset.phase !== round.phase) canvas.dataset.phase = round.phase;
}
let last = performance.now(),
  acc = 0;
function frame(t) {
  if (tracker.expired(t)) lost();
  if (tracker.last !== null && t - tracker.last > 170) {
    $('cursor').hidden = true;
    unhover();
  }
  acc += Math.min(100, Math.max(0, t - last));
  last = t;
  round.margin = view.margin;
  while (acc >= STEP) {
    acc -= STEP;
    if (modal) continue;
    round.tick();
    if (round.time % 2 === 0) {
      fx.update();
      shake *= 0.84;
      rings = rings.filter((r) => --r.life > 0);
    }
    if (round.outcome) finish();
  }
  hud(t);
  render(round, tracker, camera.active, ctrl.state === S.AIM ? ctrl.draw : null, fx, shake, rings);
  requestAnimationFrame(frame);
}
start(0);
requestAnimationFrame(frame);
