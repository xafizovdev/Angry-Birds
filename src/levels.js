// World units match the 1280 × 720 camera stage. Every base sits at y = 650.
export const MATERIALS = {
  wood: { fill: '#d78b40', density: 0.0032, hp: 49, points: 100, restitution: 0.11 },
  stone: { fill: '#95a8be', density: 0.0062, hp: 112, points: 200, restitution: 0.04 },
  glass: { fill: '#8be8ff', density: 0.0017, hp: 23, points: 150, restitution: 0.17 },
  tnt: { fill: '#e64e32', density: 0.0038, hp: 24, points: 500, restitution: 0.08, explosive: true },
};
export const PIG_SCORE = 1000,
  SMALL_PIG_SCORE = 1500;
const floor = 650;
function level(name, birdTypes, build) {
  const blocks = [],
    pigs = [];
  const box = (x, base, w, h, type = 'wood') => blocks.push({ x, y: base - h / 2, w, h, type });
  const pig = (x, base, r = 21) => pigs.push({ x, y: base - r, r });
  function tower(x, tiers, width = 118, base = floor) {
    for (const [post, roof, occupant = true, height = 90] of tiers) {
      for (const side of [-1, 1]) box(x + side * (width / 2 - 17), base, 28, height, post);
      if (occupant === 'tnt') box(x, base, 52, 52, 'tnt');
      else if (occupant) pig(x, base, 20);
      base -= height;
      box(x, base, width, 26, roof);
      base -= 26;
    }
    return base;
  }
  build({ box, pig, tower });
  return { name, birds: birdTypes.length, birdTypes, blocks, pigs };
}
export const LEVELS = [
  level('Yashil vodiy', ['blue', 'red', 'yellow', 'black'], ({ tower, pig, box }) => {
    const top = tower(
      981,
      [
        ['wood', 'wood', true, 101],
        ['glass', 'wood', false, 84],
      ],
      138,
    );
    pig(981, top, 25);
    box(832, floor, 106, 26, 'stone');
    box(832, 624, 58, 58, 'tnt');
    box(1130, floor, 110, 28, 'stone');
    box(1130, 622, 86, 26, 'wood');
  }),
  level('Muzli darvoza', ['yellow', 'blue', 'black', 'red'], ({ tower, pig }) => {
    pig(839, tower(839, [['glass', 'wood']]));
    pig(1060, tower(1060, [['wood', 'glass', 'tnt']]));
  }),
  // Three towers, as in the supplied camera demonstration.
  level('Qal’a', ['red', 'blue', 'yellow', 'red', 'blue'], ({ tower, pig, box }) => {
    tower(786, [
      ['stone', 'stone', true, 101],
      ['glass', 'glass', true, 78],
    ]);
    pig(
      951,
      tower(951, [
        ['wood', 'wood', true, 104],
        ['wood', 'stone', true, 104],
      ]),
      19,
    );
    box(1126, floor, 116, 30, 'stone');
    box(1126, 620, 116, 30, 'stone');
    tower(1126, [['glass', 'wood', true, 100]], 116, 590);
  }),
  level('Shisha saroy', ['blue', 'blue', 'yellow', 'white'], ({ tower, pig, box }) => {
    for (const x of [810, 958, 1106]) tower(x, [['glass', 'glass']], 138);
    box(958, 534, 378, 20, 'wood');
    pig(958, tower(958, [['glass', 'glass', false]], 120, 514));
  }),
  level('Portlash', ['black', 'white', 'yellow', 'blue'], ({ pig, tower, box }) => {
    for (const x of [834, 1096]) pig(x, tower(x, [['stone', 'wood']]));
    box(964, 650, 64, 64, 'tnt');
    box(964, 586, 64, 64, 'tnt');
  }),
  level('Balandlik', ['white', 'yellow', 'red', 'blue', 'black'], ({ tower, pig }) => {
    pig(774, tower(774, [['wood', 'glass']]));
    pig(
      940,
      tower(940, [
        ['glass', 'wood', 'tnt'],
        ['wood', 'stone'],
      ]),
    );
    pig(1112, tower(1112, [['stone', 'wood']]));
  }),
  level('Ko‘prik', ['yellow', 'black', 'blue', 'white', 'red'], ({ tower, pig, box }) => {
    for (const x of [802, 1098]) tower(x, [['stone', 'wood']]);
    box(950, 534, 394, 24, 'stone');
    pig(950, 650);
    pig(
      950,
      tower(
        950,
        [
          ['wood', 'glass', 'tnt'],
          ['glass', 'wood'],
        ],
        130,
        510,
      ),
    );
    for (const x of [804, 1096]) pig(x, 510);
  }),
  level('So‘nggi dovon', ['blue', 'yellow', 'black', 'white', 'red', 'black'], ({ tower, pig }) => {
    pig(
      759,
      tower(759, [
        ['wood', 'glass'],
        ['glass', 'wood', false],
      ]),
    );
    pig(
      938,
      tower(938, [
        ['stone', 'stone', 'tnt'],
        ['wood', 'wood'],
        ['glass', 'wood'],
      ]),
    );
    pig(
      1117,
      tower(1117, [
        ['glass', 'wood'],
        ['wood', 'stone'],
      ]),
    );
  }),
];
