// İç sayfa girişindeki yıldırım çizimi (viewBox: 0 0 600 1000). Biçim tohumla üretilir, her yüklemede aynıdır.

type Point = [number, number];

export interface Channel {
  /** Kanalın orta çizgisi; hale bu çizgiden üretilir. */
  line: string;
  /** Uca doğru incelen dolgulu gövde. */
  body: string;
  /** 0 ana kanal, 1 dal, 2 ince filiz. */
  level: 0 | 1 | 2;
}

/** Yıldırımın çarptığı yakalama ucu. */
export const STRIKE_POINT = { x: 330, y: 730 };

function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Parçayı art arda ortadan bölüp dik yönde kaydırarak kırıklı bir hat üretir. */
function jag(from: Point, to: Point, depth: number, random: () => number): Point[] {
  if (depth === 0) return [from, to];
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const shift = (random() - 0.5) * 0.36;
  const middle: Point = [(from[0] + to[0]) / 2 - dy * shift, (from[1] + to[1]) / 2 + dx * shift];
  return [...jag(from, middle, depth - 1, random), ...jag(middle, to, depth - 1, random).slice(1)];
}

const format = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

function toChannel(points: Point[], start: number, end: number, level: Channel['level']): Channel {
  const left: Point[] = [];
  const right: Point[] = [];
  points.forEach((point, index) => {
    const previous = points[Math.max(index - 1, 0)];
    const next = points[Math.min(index + 1, points.length - 1)];
    const length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1;
    const half = (start + (end - start) * (index / (points.length - 1))) / 2;
    const nx = (-(next[1] - previous[1]) / length) * half;
    const ny = ((next[0] - previous[0]) / length) * half;
    left.push([point[0] + nx, point[1] + ny]);
    right.push([point[0] - nx, point[1] - ny]);
  });
  return {
    line: `M${points.map(format).join(' L')}`,
    body: `M${[...left, ...right.reverse()].map(format).join(' L')} Z`,
    level,
  };
}

function createChannels(seed: number): Channel[] {
  const random = createRandom(seed);
  const main = jag([470, -40], [STRIKE_POINT.x, STRIKE_POINT.y], 7, random);
  const channels = [toChannel(main, 5.5, 2.6, 0)];

  // Dalların ana kanaldan ayrıldığı yer (0..1), yönü ve boyu.
  const forks = [
    { at: 0.14, side: -1, reach: 250 },
    { at: 0.27, side: 1, reach: 150 },
    { at: 0.43, side: -1, reach: 190 },
    { at: 0.58, side: 1, reach: 130 },
    { at: 0.72, side: -1, reach: 90 },
  ];

  for (const { at, side, reach } of forks) {
    const origin = main[Math.round(at * (main.length - 1))];
    const tip: Point = [
      origin[0] + side * reach * (0.55 + random() * 0.3),
      origin[1] + reach * (0.6 + random() * 0.45),
    ];
    const branch = jag(origin, tip, 5, random);
    channels.push(toChannel(branch, 2.4, 0.2, 1));

    for (const share of [0.35, 0.68]) {
      const root = branch[Math.round(share * (branch.length - 1))];
      const twig: Point = [
        root[0] + side * reach * (random() * 0.45 - 0.1),
        root[1] + reach * (0.22 + random() * 0.26),
      ];
      channels.push(toChannel(jag(root, twig, 4, random), 1.1, 0.1, 2));
    }
  }

  return channels;
}

export const CHANNELS = createChannels(11);
