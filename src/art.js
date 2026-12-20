import { W, H, GROUND, SLING, MAX, MIN, predict } from './physics.js';
import { birdTypeAt } from './birds.js';
const TAU = Math.PI * 2;
let c;
function paint(fill, edge, width = 2) {
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke();
  }
}
function path(d, f, s, w) {
  const p = new Path2D(d);
  if (f) {
    c.fillStyle = f;
    c.fill(p);
  }
  if (s) {
    c.strokeStyle = s;
    c.lineWidth = w;
    c.stroke(p);
  }
}
function oval(x, y, rx, ry, f, s, w, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  paint(f, s, w);
}
function box(x, y, w, h, r, f, s, b) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(f, s, b);
}
function line(x, y, X, Y, s, w) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  paint(null, s, w);
}
function grad(a, b, ...colors) {
  const g = c.createLinearGradient(0, a, 0, b);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function at(x, y, scale, fn, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(scale, scale);
  fn();
  c.restore();
}
function random(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}
function cloud(x, y, s) {
  at(x, y, s, () => {
    path(
      'M-132 0 Q-152 -19 -114 -26 Q-100 -71 -51 -57 C-30 -132 79 -125 85 -56 Q136 -62 147 -23 Q188 -18 166 0Z',
      '#e2f8ff',
    );
    path(
      'M-135 -13 Q-138 -26 -110 -30 Q-94 -75 -51 -57 C-30 -132 79 -125 85 -56 Q136 -62 147 -23 Q116 -40 80 -34 Q45 -68 -8 -36 Q-60 -47 -82 -21Z',
      '#fffefa',
    );
  });
}
function pine(x, y, s, col, lit) {
  at(x, y, s, () => {
    path(
      'M-4 0V-26L-32 -22L-17 -49L-27 -45L-13 -73L-21 -70L0 -114L22 -72L13 -74L28 -45L18 -48L33 -22L5 -25L6 0Z',
      col,
    );
    if (lit) path('M0 -114L22 -72L9 -78L27 -46L9 -54L32 -22L3 -34L-8 -53L0 -49L-5 -74L1 -70Z', lit);
  });
}
function landscape(aspectScale = 1) {
  const rand = random(34);
  box(0, 0, W, H, 0, grad(0, 590, '#49baf4', '#8de0fa', '#fff5c4'));
  at(790, 168, 1, () => {
    c.scale(1 / aspectScale, 1);
    for (let i = 0; i < 22; i++) {
      c.rotate(TAU / 22);
      path('M-2 0L-75 -850L74 -850Z', '#fff8c519');
    }
    oval(0, 0, 91, 91, '#fffdc331');
    oval(0, 0, 72, 72, '#fffdd665');
    oval(0, 0, 58, 58, '#fffdd5');
  });
  cloud(69, 224, 1.15);
  cloud(495, 182, 0.45);
  cloud(1190, 202, 0.95);
  cloud(893, 280, 0.41);
  cloud(369, 330, 0.8);
  for (const [x, y, s] of [
    [60, 418, 0.52],
    [556, 288, 0.98],
    [734, 362, 0.76],
    [1295, 281, 1.24],
    [198, 280, 1.05],
    [390, 387, 0.74],
    [1044, 341, 1.03],
  ]) {
    at(x, y, s, () => {
      path('M-291 340L-150 166L-121 146L-22 16Q-3 -9 14 10L98 122L119 137L300 340Z', '#7ec4d9');
      path('M0 1L15 11L98 122L119 137L300 340H55L12 148L28 133L-5 86Z', '#a6e0e1');
      path(
        'M-112 135L-22 16Q-3 -9 14 10L96 120L48 93L50 111L13 77L-9 114L-22 92L-62 136L-56 106Z',
        '#f4ffff',
      );
      path('M-112 135L-22 16Q-10 1 0 1L-8 44L13 77L-9 114L-22 92L-62 136L-56 106Z', '#d6f3f9');
    });
  }
  path('M0 532Q130 375 333 463T685 426T982 480T1280 397V720H0Z', '#78cabb');
  for (let i = 0; i < 130; i++) {
    const x = i * 10,
      y = 488 + 35 * Math.sin(0.009 * x - 2);
    box(x - 6, y - 19, 13, 115, 0, '#62b9ae');
    pine(x, y, rand() * 0.53 + 0.34, '#62b9ae');
  }
  path('M0 458Q203 455 409 521T857 481Q1055 396 1280 477V720H0Z', '#51b1a1');
  path('M0 464Q209 543 470 552Q580 568 703 528Q1100 400 1280 502V720H0Z', '#87cf79');
  path('M0 488Q285 626 568 572T1036 496Q1150 476 1280 520V720H0Z', '#5fbc73');
  for (let i = 0; i < 58; i++) {
    const x = i * 24;
    pine(x, 610 - 75 * Math.cos(0.005 * x), rand() * 0.7 + 0.3, '#429f86', '#54b887');
  }
  path('M0 490Q182 525 343 601T806 572T1280 525V720H0Z', '#309686');
  for (const [x, y, s] of [
    [-6, 640, 2],
    [50, 617, 1.3],
    [112, 640, 1.42],
    [391, 659, 0.96],
    [642, 642, 1.01],
    [697, 646, 0.68],
    [1206, 633, 1.65],
    [1276, 648, 2.2],
  ])
    pine(x, y, s, '#217975', '#368f71');
  for (let i = 0; i < 45; i++) {
    const x = i * 31,
      y = 649 - 15 * Math.cos(0.011 * x);
    oval(x, y, rand() * 25 + 26, rand() * 28 + 27, '#266b62');
    oval(x + 3, y - 8, rand() * 18 + 24, rand() * 18 + 22, '#499b56');
  }
  for (let i = 0; i < 180; i++) {
    const x = rand() * W,
      y = 641 - rand() * 9;
    oval(x, y, 3, rand() * 10 + 4, '#a2dc3b', null, 0, rand() - 0.5);
    if (i % 9 === 0) {
      oval(x, y - 8, 4, 4, '#fffbe4');
      oval(x, y - 8, 2, 2, '#ffbf28');
    }
  }
  box(-10, GROUND, 1300, 100, 0, grad(GROUND, 720, '#b16939', '#6e3837'));
  for (let i = 0; i < 90; i++)
    oval(
      rand() * W,
      668 + rand() * 53,
      rand() * 10 + 3,
      rand() * 6 + 2,
      i % 2 ? '#59293955' : '#ffd08042',
      null,
      0,
      rand() - 0.5,
    );
  box(-8, GROUND + 2, 1300, 21, 5, '#694032');
  for (let i = -5; i < W + 20; i += 21) oval(i, 663, 17, rand() * 13 + 6, '#508127', '#4d5128', 3);
  box(-7, GROUND, 1300, 16, 3, '#7abe2c');
  line(0, GROUND + 2, W, GROUND + 2, '#dcf660', 6);
  for (let i = 0; i < 135; i++) oval(rand() * W, 655 + rand() * 9, rand() * 7 + 2, 2, '#b6de36');
}
function balloon(x, y, s) {
  at(x, y, s, () => {
    for (const i of [-1, 1]) line(i * 11, 20, i * 5, 36, '#9d5950', 1.7);
    box(-6, 34, 12, 9, 2, '#a46247');
    path('M0 26Q-34 0 -24 -20C-16 -42 16 -42 24 -20Q34 0 0 26Z', '#fa7061');
    path('M-4 24Q-34 -27 -4 -35Q-16 -16 0 24M4 24Q34 -27 4 -35Q16 -16 0 24', '#ffedbf');
    box(-7, 20, 14, 6, 2, '#c84842');
  });
}
// Paint at high resolution once. The same texture stays attached to the body
// when it spins, without generating fresh grain or feathers every frame.
const surfaces = new Map();
function stamp(key, w, h, draw) {
  if (!surfaces.has(key)) {
    const saved = c,
      layer = document.createElement('canvas');
    layer.width = Math.ceil(w * 4);
    layer.height = Math.ceil(h * 4);
    c = layer.getContext('2d');
    c.scale(4, 4);
    c.translate(w / 2, h / 2);
    c.lineCap = c.lineJoin = 'round';
    draw();
    c = saved;
    surfaces.set(key, layer);
  }
  c.imageSmoothingQuality = 'high';
  c.drawImage(surfaces.get(key), -w / 2, -h / 2, w, h);
}
function orb(x, y, r, ...tones) {
  const g = c.createRadialGradient(x, y, 0.2, x, y, r);
  tones.forEach((t, i) => g.addColorStop(i / (tones.length - 1), t));
  return g;
}
const plumage = {
  blue: ['#acebfa', '#3690b6', '#175476', '#0c263a'],
  red: ['#ffb18c', '#c83a29', '#8d231d', '#401615'],
  yellow: ['#fff4bb', '#efbe31', '#c17716', '#68321c'],
  white: ['#fffef1', '#f0e4cf', '#b1ada4', '#4d505a'],
  black: ['#919ba8', '#444e5e', '#222838', '#111523'],
};
function bird(type) {
  stamp(type, 84, 72, () => {
    const [light, base, dark, edge] = plumage[type];
    const rnd = random(83);
    for (let j = 0; j < 3; j++) {
      at(
        -16,
        2,
        1,
        () => {
          path('M3 -3Q-11 -6 -20 -2Q-15 4 2 3Z', grad(-4, 3, dark, edge, '#121b25'), '#18171c', 0.9);
          line(-5, 0, -17, -1, '#e8f1ff59', 0.52);
        },
        0.42 - j * 0.32,
      );
    }
    // Layered swept crest and a shaded breast.
    path(
      'M-10 -15Q-22 -19 -23 -25Q-10 -22 -5 -23L-14 -30Q-2 -30 8 -18Z',
      grad(-30, -15, light, base, dark),
      edge,
      1.2,
    );
    path('M-16 -24Q-9 -21 -5 -19M-10 -28Q-3 -26 1 -21', null, dark, 1.2);
    oval(0, 0, 22, 21.4, orb(-7, -14, 37, light, base, base, dark, edge), '#171921', 1.35);
    c.save();
    c.clip();
    path(
      'M-13 15 Q-5 10 -5 6L-2 7Q2 1 15 0L22 -3L26 23H-17Z',
      orb(11, 6, 24, '#fff6dc', '#e5ceb0', '#9b7f68', '#543e38'),
    );
    for (let i = 0; i < 260; i++) {
      const x = rnd() * 44 - 22,
        y = rnd() * 42 - 21;
      line(
        x,
        y,
        x - (1.1 + rnd() * 1.9),
        y + 1 - x * 0.055,
        i % 3 ? '#23151021' : '#fffbe536',
        0.38 + rnd() * 0.4,
      );
    }
    path('M-20 -5Q-14 -20 5 -20', null, '#fffde08c', 1.2);
    c.restore();
    // Individual flight feathers on the near wing.
    at(
      -10,
      5,
      1,
      () => {
        path('M7 -5Q9 11 -15 10Q-10 4 -10 -2Q-7 -9 7 -5Z', '#121a238c');
        for (let i = 0; i < 4; i++) {
          at(
            0,
            5 - i * 2.8,
            1,
            () => {
              path('M6 -2Q8 5 -15 2Q-10 -4 0 -5Q5 -5 6 -2Z', grad(-5, 3, base, dark, edge), edge, 0.5);
              path('M-13 1Q-8 -3 0 -4', null, light, 0.5);
            },
            -0.29 + i * 0.09,
          );
        }
        oval(0, -4, 6, 4, grad(-8, 0, base, base, dark), null, 0, 0.25);
      },
      -0.22,
    );
    // Horn beak with a slightly curved tip, near-side eye and brow.
    path('M10 1L28 4 Q22 13 15 12L11 9Z', grad(3, 12, '#ad5115', '#e78a19', '#8a3d0b'), '#462810', 1.2);
    path(
      'M10 4Q12 -4 20 -3Q30 -2 31 6L26 4L13 6Z',
      grad(-3, 6, '#fff3bb', '#ecaa32', '#bd5810'),
      '#402217',
      1.2,
    );
    path('M17 -1Q24 -2 28 2', null, '#fff6c4', 0.75);
    oval(18, 0.5, 1.5, 0.7, '#8b430f');
    oval(6, -6, 8, 7, edge, null, 0, -0.14);
    oval(6.7, -5.9, 6.5, 5.6, '#f9efdb', null, 0, -0.11);
    oval(8.5, -6, 4.45, 5, grad(-11, -1, '#2e2119', '#9f5c19', '#e9a42d'), '#17100b', 0.65);
    oval(9, -6.4, 3.35, 3.86, '#0a101a');
    oval(10.3, -7.4, 1.15, 1.05, '#fffefa');
    path('M-6 -15Q-1 -16 8 -12L16 -11L13 -7Q3 -8 -6 -15Z', grad(-15, -7, dark, edge, '#0d131b'));
    path('M-4 -15Q2 -15 10 -12', null, light, 0.75);
    for (let i = 0; i < 3; i++) line(-2 - i * 2.8, 2 + i, -4 - i * 2.6, 2.7 + i, '#28151d65', 0.9);
  });
}
function pig(p) {
  const { x, y } = p.body.position;
  const hurt = p.hp < 18;
  at(
    x,
    y,
    p.r / 22,
    () =>
      stamp('boar' + hurt, 64, 66, () => {
        const rnd = random(27),
          edge = '#1a2d18';
        const base = hurt ? '#9a9d40' : '#8ab83b';
        for (const i of [-1, 1]) {
          at(
            i * 13,
            -15,
            1,
            () => {
              c.scale(i, 1);
              path('M-5 4Q-10 -9 6 -11Q12 -1 3 6Z', grad(-10, 6, '#b0ca51', base, '#36591c'), edge, 1.3);
              path('M-3 -2Q-3 -7 5 -8Q8 -3 2 2Z', grad(-8, 3, '#39451a', '#927345', '#ac9559'));
            },
            0.13 * i,
          );
        }
        oval(0, 0, 22, 21.4, orb(-6, -12, 36, '#d7e888', base, base, '#548025', '#233c1b'), edge, 1.4);
        c.save();
        c.clip();
        for (let i = 0; i < 240; i++) {
          const x = rnd() * 44 - 22,
            y = rnd() * 44 - 22;
          line(x, y, x + x * 0.1, y + 1.6, i % 2 ? '#273b1536' : '#ffffcf47', rnd() * 0.55 + 0.35);
        }
        c.restore();
        for (let i = 0; i < 5; i++) line(-6 + 2 * i, -19, -4 + 2 * i, -22 - rnd() * 2, '#566d28', 1.35);
        for (const i of [-1, 1]) {
          oval(i * 10, -4.4, 6.3, 6.1, '#3b5f20', null, 0, i * 0.18);
          oval(i * 10, -4, 5.4, 4.9, grad(-9, 0, '#a2aa7d', '#fffce2', '#ded5b1'));
          oval(i * 9 - 1, -4.1, 3.4, 4.05, grad(-8, 0, '#111716', '#402512', '#925826'), '#1c1a13', 0.6);
          oval(i * 9 - 1, -4.2, 2.5, 3.2, '#101410');
          oval(i * 9 - 0.3, -5.5, 0.92, 0.98, '#fff');
          line(i * 5, -8, i * 14, hurt ? -7 : -11, '#2f431a', 2.1);
          line(i * 5, -9.5, i * 14, hurt ? -8.5 : -12.5, '#b9d961', 1.2);
          oval(i * 13, 6, 5.7, 5, orb(i * 12, 4, 8, '#d1d96886', '#98b44140', '#2b511722'));
        }
        path('M-11 11Q-1 19 11 11Q7 19 -2 18Q-9 17 -11 11Z', '#28341a');
        for (const i of [-1, 1]) {
          at(
            i * 10,
            12,
            1,
            () => {
              path(
                'M-2 2Q-4 -1 -2 -6Q0 -1 3 0Z',
                grad(-6, 2, '#fffce5', '#ecd9aa', '#aa944c'),
                '#504c27',
                0.7,
              );
            },
            i * 0.47,
          );
        }
        oval(-1, 6, 12.7, 8.8, '#20381894');
        oval(-1, 4.8, 11.8, 8.3, grad(-4, 13, '#e6ea8b', '#b8cd50', '#6f8f2e'), '#32491a', 1);
        for (const i of [-1, 1]) {
          oval(-1 + i * 4.8, 5.5, 2.55, 3.9, '#d3db67', null, 0, i * 0.18);
          oval(-1 + i * 4.8, 4.6, 2.58, 3.9, grad(1, 9, '#142011', '#394015'), null, 0, i * 0.18);
        }
        path('M-9 1Q-4 -3 5 -1', null, '#fffcb985', 1.35);
      }),
    p.body.angle,
  );
}
function plank(w, h, seed) {
  const r = random(seed);
  box(0, 1, w, h, 3, '#42240f77', '#28190f', 2);
  box(0, 0, w, h - 1, 2.5, grad(0, h, '#ffdda2', '#b87438', '#814217', '#522d19'), '#392210', 1.5);
  box(2, 1.8, w - 4, h - 6, 1.6, grad(0, h, '#efbc78', '#c68a49', '#d99d5a', '#ad652c'));
  c.save();
  c.clip();
  const knot = w * (0.3 + 0.37 * r()),
    cy = h * (0.35 + 0.2 * r());
  for (let i = 0; i < h * 2; i++) {
    const y = r() * (h - 4),
      amp = r() * 1.35,
      phase = r() * 6;
    c.beginPath();
    for (let x = 0; x <= w + 2; x += 2) {
      const swell = (y - cy) * Math.exp(-(((x - knot) / 14) ** 2 + ((y - cy) / 5.5) ** 2)) * 1.45;
      const dy = y + amp * Math.sin(x * 0.06 + phase) + 0.24 * Math.sin(x * 0.19 + phase) + swell;
      if (x) c.lineTo(x, dy);
      else c.moveTo(0, dy);
    }
    paint(null, i % 3 ? '#5d270e3b' : '#ffe4ab5e', r() * 0.62 + 0.18);
  }
  for (let i = 0; i < 20; i++) {
    const x = r() * w,
      y = r() * h;
    line(x, y, x + r() * 12, y - 0.3, '#60301259', 0.4);
  }
  for (let k = 3; k > 0; k--)
    oval(knot, cy, 2.65 * k, 1.12 * k, k === 1 ? '#73380f' : null, '#783c188f', 0.65, -0.06);
  c.restore();
  line(2.5, 1.6, w - 3, 1.6, '#ffe1ac', 1.4);
  line(3, h - 4, w - 3, h - 4, '#64361699', 1);
  for (const x of [9, w - 9]) {
    oval(x, h * 0.43 + 1, 3, 3, '#582e1c');
    oval(
      x,
      h * 0.43,
      2.65,
      2.65,
      grad(h * 0.43 - 3, h * 0.43 + 3, '#d8d6c4', '#817b6e', '#453f36'),
      '#3e2d1c',
      0.65,
    );
    line(x - 1.25, h * 0.43 + 1, x + 1.25, h * 0.43 - 1, '#2b2625', 0.9);
  }
}
function block({ body, type, w, h, hp, mat }) {
  const vertical = w < h;
  at(
    body.position.x,
    body.position.y,
    1,
    () => {
      if (vertical) {
        c.rotate(Math.PI / 2);
        [w, h] = [h, w];
      }
      if (type === 'wood') {
        const seed = body.id % 7;
        stamp('wood' + w + '/' + h + '/' + seed, w + 10, h + 10, () => {
          c.translate(-w / 2, -h / 2);
          plank(w, h, seed * 1009 + w * 3 + h * 7);
        });
        if (hp < mat.hp * 0.8)
          at(-w * 0.1, -h / 2, 1, () =>
            path('M0 0l8 7l-6 4l12 7l-5 8M8 7l11 -1', null, '#4e2a16', 1.65),
          );
        return;
      }
      c.translate(-w / 2, -h / 2);
      const glass = type === 'glass',
        stone = type === 'stone';
      const edge = stone ? '#364257' : glass ? '#256d89' : '#6a2031';
      const fill = stone
        ? ['#cdd9e1', '#98abc3', '#677997']
        : glass
          ? ['#d1ffffed', '#55c9ead9', '#42a6dbe8']
          : ['#ff7548', '#da2925', '#971f26'];
      box(0, 0, w, h, 4, grad(0, h, ...fill), edge, 3);
      box(3, 3, w - 6, h - 6, 3, null, '#ffffff56', 1.5);
      line(5, 3, w - 5, 3, '#ffffff83', 2.4);
      if (glass) {
        for (const x of [w * 0.21, w * 0.3, w * 0.69]) path('M' + x + ' 4l-12 18h6l12 -18Z', '#fff9');
      } else if (stone) {
        const rng = random(w * h);
        for (let i = 0; i < 18; i++)
          oval(
            6 + rng() * (w - 12),
            5 + rng() * (h - 10),
            rng() * 2 + 0.6,
            rng() * 1.4 + 0.5,
            i % 2 ? '#45506865' : '#fff6',
          );
        path('M22 1l6 7l-4 4l4 5', null, edge, 1.2);
      } else {
        for (const s of [1, -1])
          line(w / 2 - s * (w / 2 - 5), 5, w / 2 + s * (w / 2 - 5), h - 5, '#8b2527', 5);
        box(1, h * 0.29, w - 2, h * 0.43, 0, '#fff1c3', edge, 1);
        c.fillStyle = '#b72424';
        c.font = '20px "Lilita One",sans-serif';
        c.textAlign = 'center';
        c.fillText('TNT', w / 2, h * 0.5 + 7);
      }
      if (hp < mat.hp * 0.8)
        at(w * 0.4, 0, 1, () => path('M0 0l8 7l-6 4l12 7l-5 8M8 7l11 -1', null, edge, 2));
    },
    body.angle,
  );
}
function sling(front, rest) {
  at(SLING.x, SLING.y, 1, () => {
    const side = front ? 1 : -1;
    if (!front) {
      oval(1, 169, 43, 7, '#11223a49');
      for (const [col, width] of [
        ['#462533', 27],
        ['#a14d23', 21],
        ['#d4883d', 14],
      ])
        line(0, 162, 0, 50, col, width);
      line(-5, 157, -5, 57, '#ffc16a', 3);
      for (let i = 0; i < 4; i++) line(-11, 68 + i * 5, 11, 70 + i * 5, '#5c2f24', 4);
    }
    for (const [col, width] of [
      ['#452432', 24],
      ['#ab5526', 18],
      ['#e89943', 12],
    ])
      line(0, 52, side * 30, -9, col, width);
    line(-3, 47, side * 30 - 3, -10, '#ffd782', 3.5);
    for (let i = 0; i < 3; i++)
      line(side * 29 - 10, i * 5 - 8, side * 29 + 10, i * 5 - 8, '#572927', 4.3);
    if (rest) {
      const x = rest.x - SLING.x,
        y = rest.y - SLING.y;
      line(side * 30, -2, x, y + 5, '#362133', 11);
      line(side * 30, -4, x, y + 3, '#90503a', 4);
    }
  });
}
function guide(draw, round) {
  const distance = Math.hypot(draw.x, draw.y);
  if (distance < MIN) return;
  let gap = 0;
  for (const { x, y } of predict(draw, round.margin)) {
    if (
      x > 650 &&
      (round.pigs.some(
        (p) => !p.dead && Math.hypot(p.body.position.x - x, p.body.position.y - y) < p.r + 22,
      ) ||
        round.blocks.some((b) => {
          if (b.dead) return false;
          const dx = x - b.body.position.x,
            dy = y - b.body.position.y,
            a = b.body.angle;
          const u = Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) - b.w / 2;
          const v = Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) - b.h / 2;
          return Math.hypot(Math.max(u, 0), Math.max(v, 0)) < 22;
        }))
    )
      break;
    if (gap++ % 4 !== 3) continue;
    const r = Math.max(2.6, 5 - gap * 0.014);
    oval(x, y, r, r, '#fffef1', '#34415b8f', 1.4);
  }
  const x = SLING.x + draw.x,
    y = SLING.y + draw.y;
  c.beginPath();
  c.arc(x, y, 34, 0, TAU);
  paint(null, '#23172980', 5);
  c.beginPath();
  c.arc(x, y, 34, -Math.PI / 2, (TAU * distance) / MAX - Math.PI / 2);
  paint(null, '#ffde42', 4);
}
const bones = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];
function hand(t) {
  const pts = t.points;
  if (!pts || performance.now() - t.last > 160) return;
  c.save();
  c.shadowColor = '#17162b';
  c.shadowBlur = 3;
  for (const [i, j] of bones) line(pts[i].x, pts[i].y, pts[j].x, pts[j].y, '#ffffffb0', 2);
  pts.forEach(({ x, y }, i) => oval(x, y, 3.4, 3.4, i === 4 || i === 8 ? '#ffde30' : '#fff'));
  const { x, y } = t.mid;
  const color = t.pinch.pinching ? '#ffdd29' : 'white';
  oval(x, y, t.pinch.pinching ? 13 : 20, t.pinch.pinching ? 13 : 20, '#ffffff29', color, 3);
  if (t.pinch.pinching) oval(x, y, 6, 6, color);
  c.restore();
}
export function renderer(canvas, view) {
  // The stage gains equal playable margins on both sides. The original 1280
  // units stay centred and circles stay round even in a wide browser window.
  const bg = document.createElement('canvas');
  bg.width = W * 2;
  bg.height = H * 2;
  let lastAspect = 0;
  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!height) return;
    view.width = Math.max(W, (H * width) / height);
    view.margin = (view.width - W) / 2;
    const aspect = view.width / W;
    if (Math.abs(aspect - lastAspect) > 0.001) {
      lastAspect = aspect;
      c = bg.getContext('2d');
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.lineJoin = c.lineCap = 'round';
      landscape(aspect);
    }
    c = canvas.getContext('2d');
    const scale = Math.min(2, Math.max(1, (height * devicePixelRatio) / H));
    canvas.width = Math.round(view.width * scale);
    canvas.height = Math.round(H * scale);
    c.scale(canvas.width / view.width, canvas.height / H);
    c.translate(view.margin, 0);
    c.lineCap = c.lineJoin = 'round';
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  return (round, tracker, camera, draw, fx, shake, rings) => {
    const { margin, width } = view;
    c.clearRect(-margin, 0, width, H);
    const time = round.time / 120;
    if (!camera) {
      c.drawImage(bg, -margin, 0, width, H);
      balloon(328 + Math.sin(time * 0.21) * 15, 206 + Math.cos(time * 0.5) * 8, 0.94);
      balloon(1085 + Math.cos(time * 0.3) * 10, 291 + Math.sin(time * 0.6) * 6, 0.52);
    } else {
      box(-margin, GROUND, width, H - GROUND, 0, '#21172f4a');
      line(-margin, GROUND, W + margin, GROUND, '#fffd', 2);
    }
    c.save();
    if (shake > 0.3) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const ready = round.phase === 'ready';
    const rest = ready ? round.bird.body.position : null;
    const recoil =
      !ready && round.flight < 45 ? Math.exp(-round.flight / 10) * Math.cos(round.flight * 0.49) : 0;
    const pouch = rest || {
      x: SLING.x + (round.pull?.x || 0) * recoil,
      y: SLING.y + (round.pull?.y || 0) * recoil,
    };
    sling(false, pouch);
    sling(true, pouch);
    for (const b of round.blocks) if (!b.dead) block(b);
    for (const p of round.pigs) if (!p.dead) pig(p);
    for (let i = 0; i < round.left - (ready ? 1 : 0); i++) {
      const index = round.level.birds - round.left + i + (ready ? 1 : 0);
      const x = SLING.x - 69 - i * 32;
      oval(x, GROUND - 1, 16, 3, '#24203969');
      at(x, GROUND - 16 + Math.sin(time * 3 + i), 0.68, () => bird(birdTypeAt(round.level, index)));
    }
    if (draw) guide(draw, round);
    for (const s of round.shots) {
      if (s.dead) continue;
      const b = s.body,
        { x, y } = b.position;
      s.trail.forEach((p, i) => {
        const a = (i + 1) / s.trail.length;
        c.globalAlpha = a * 0.72;
        oval(p.x, p.y, 5 * a, 5 * a, '#fff');
      });
      c.globalAlpha = 1;
      const angle = ready
        ? draw
          ? Math.atan2(-draw.y, Math.max(30, -draw.x)) * 0.5
          : 0.05 * Math.sin(time * 3)
        : s.hit
          ? b.angle
          : Math.atan2(b.velocity.y, Math.max(1, b.velocity.x)) * 0.55;
      at(x, y, s.r / 22, () => bird(round.type), angle);
    }

    for (const r of rings) {
      c.globalAlpha = r.life / 30;
      const size = (1 - c.globalAlpha) * r.range;
      oval(r.x, r.y, size, size, '#ffdc4b38', '#fff3b7', 6);
    }
    c.globalAlpha = 1;
    fx.draw(c);
    c.restore();
    if (camera) hand(tracker);
  };
}
