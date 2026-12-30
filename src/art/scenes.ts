import { box, dice, disc, fill, move, put, stroke } from './draw';
import type { Pic, XY } from './draw';
import { at, back, C, HAIR, head, person, SKIN } from './people';
import type { Person } from './people';
import * as T from './things';

// The pictures of the website, put together from the people and the things.

export type Scene = { w: number; h: number; pic: Pic };

// ---- What everybody sees: the speaker at the desk ----

/** The speaker in the spotlight, in a box of 560 by 560. */
export const stage = (): Scene => ({
  w: 560, h: 560, pic: [
    fill(C.white, disc(280, 280, 250)),
    move('p-far', [...put(T.pot(0, 0), { x: 78, y: 470, s: 1.700 }), ...put(T.pot(0, 0), { x: 484, y: 470, s: 1.700, flip: true })]),
    move('p-speaks', at({ head: { style: 'bun', skin: SKIN.tan, mood: 'talk', bindi: true, look: -0.350, tilt: -2 }, top: { kind: 'sari', color: C.orange, second: C.gold, third: C.ocean }, left: { elbow: [-60, 58], wrist: [-88, 14], hand: 'open', way: 8 }, right: { elbow: [52, 66], wrist: [38, 104], hand: 'flat', way: 60, front: true } }, { x: 280, y: 176, s: 1.920 }, true), [280, 420]),
    move('p-voice', [[44, 25], [80, 44], [116, 63]].map(([, l], i) => stroke(C.aqua, 7, `M${388 + i * 14} ${112 - i * 32}q${l * 0.720} ${l * 0.280} ${l} ${l}`))),
    ...put([...T.mic(), ...T.desk()], { x: 280 - 97.500 * 1.950, y: 172, s: 1.950 }),
  ],
});

// ---- The audience, from behind ----

const up = (side: 1 | -1, bend = 0): Person['left'] => ({ elbow: [(56 + bend) * side, -12], wrist: [(50 + bend * 1.600) * side, -64], hand: 'open' });
const clap: Partial<Person> = { left: { elbow: [-52, -6], wrist: [-15, -52], hand: 'open', way: 14 }, right: { elbow: [52, -6], wrist: [15, -52], hand: 'open', way: -14 } };
export const AUDIENCE: Person[] = [
  { head: { style: 'short', skin: SKIN.warm }, top: { kind: 'shirt', color: C.sky } },
  { head: { style: 'hijab', cloth: C.gold }, top: { kind: 'kameez', color: C.aqua, second: C.gold } },
  { head: { style: 'grey', skin: SKIN.tan }, top: { kind: 'panjabi', color: C.white, second: C.pale } },
  { head: { style: 'tail', skin: SKIN.fair }, top: { kind: 'tee', color: C.rose }, right: up(1) },
  { head: { style: 'topi', cloth: C.white, skin: SKIN.warm }, top: { kind: 'panjabi', color: C.pale, second: C.sky } },
  { head: { style: 'bun', skin: SKIN.tan }, top: { kind: 'sari', color: C.leaf, second: C.gold, third: C.ocean } },
  { head: { style: 'curly', skin: SKIN.brown }, top: { kind: 'tee', color: C.gold }, ...clap },
  { head: { style: 'long', hair: HAIR.dark, skin: SKIN.fair }, top: { kind: 'kameez', color: C.white, second: C.rose } },
  { head: { style: 'cap', cloth: C.orange, skin: SKIN.deep }, top: { kind: 'polo', color: C.white, second: C.orange } },
  { head: { style: 'side', skin: SKIN.fair }, top: { kind: 'blazer', color: C.deep } },
  { head: { style: 'hijab', cloth: C.aqua }, top: { kind: 'kameez', color: C.sky, second: C.aqua }, left: up(-1, 4) },
  { head: { style: 'short', skin: SKIN.brown }, top: { kind: 'shirt', color: C.mint } },
  { head: { style: 'elder', skin: SKIN.tan }, top: { kind: 'sari', color: C.white, second: C.sky, third: C.sky } },
  { head: { style: 'boy', skin: SKIN.warm }, top: { kind: 'tee', color: C.orange }, left: up(-1), right: up(1) },
];
/** Everybody in one colour, for the rows far away. */
export const mono = (pic: Pic, color: string): Pic => pic.flatMap((p): Pic => ('g' in p ? mono(p.g, color) : p.s ? (p.w! > 6 ? [{ ...p, s: color }] : []) : p.o !== undefined && p.o < 1 ? [] : [{ d: p.d, f: color }]));
export type Seat = { who: number; x: number; y: number; s: number; far: boolean; wait: number; flip: boolean };
/** Who sits where. Neighbours are never the same person. */
export function seats(width: number, rows: { y: number; s: number; step: number; far?: boolean }[], seed = 5): Seat[] {
  const roll = dice(seed), out: Seat[] = [];
  rows.forEach(({ y, s, step, far }, row) => {
    const last: number[] = [], all = AUDIENCE.length;
    for (let i = 0, x = (row % 2 ? step * 0.500 : 0) - step * 0.200; x < width + step * 0.600; i++, x += step) { let who: number; do who = Math.floor(roll() * all); while (last.includes(who)); last.push(who); if (last.length > 5) last.shift(); out.push({ who, x: Math.round(x + (roll() - 0.500) * step * 0.120), y: Math.round(y + (roll() - 0.500) * 14 * s), s, far: !!far, wait: Math.round(Math.abs(x - width / 2) * 0.350 + roll() * 260 + row * 120), flip: roll() > 0.500 }); }
  });
  return out;
}
export const guest = (i: number): Pic => back({ ...AUDIENCE[i], long: 150 });

// ---- What nobody sees: the work at the desk. Each picture is 440 by 330 and stands on the desk with its lower edge. ----

/** A dotted line behind something that flies. */
const dots = (from: XY, bend: XY, to: XY, n: number): Pic => [fill(C.sky, ...Array.from({ length: n }, (_, i) => { const t = i / n, u = 1 - t; return disc(u * u * from[0] + 2 * u * t * bend[0] + t * t * to[0], u * u * from[1] + 2 * u * t * bend[1] + t * t * to[1], 1.500 + t * 1.300); }))];
const face = (h: Parameters<typeof head>[0], s = 0.390) => put(head(h), { y: 32, s });
export type DeskName = 'event' | 'people' | 'invite' | 'plan' | 'money' | 'cards' | 'gate';
export const DESKS: Record<DeskName, () => Pic> = {
  event: () => [
    ...put(T.calendar(), { x: 232, y: 52, s: 1.420 }),
    ...at({ head: { style: 'side', skin: SKIN.warm, look: 0.600 }, top: { kind: 'panjabi', color: C.mint, second: C.ocean, third: C.white }, right: { elbow: [68, 66], wrist: [92, 26], hand: 'point', way: 10, front: true }, left: { elbow: [-52, 74], wrist: [-34, 122], hand: 'flat', way: -30, front: true } }, { x: 142, y: 146, s: 1.260 }, true),
    ...put(T.pot(0, 0), { x: 392, y: 331, s: 0.920 }),
  ],
  people: () => [
    move('d-list', put(T.roll(), { x: 268, y: 44, s: 1.400 })),
    ...at({ head: { style: 'hijab', cloth: C.aqua, skin: SKIN.fair, look: 0.500 }, top: { kind: 'kameez', color: C.deep, second: C.sky }, right: { elbow: [62, 60], wrist: [92, 34], hand: 'open', way: 14, front: true }, left: { elbow: [-52, 72], wrist: [-22, 112], hand: 'flat', front: true } }, { x: 146, y: 150, s: 1.260 }, true),
    ...put(T.laptop(), { x: 134, y: 331, s: 1.080 }),
  ],
  invite: () => [
    move('d-trail', dots([274, 116], [300, 176], [354, 82], 13)), move('d-plane', put(T.plane(1.250, C.sky), { x: 382, y: 64 })),
    move('d-letter', put(T.letter(66), { x: 392, y: 184, turn: 9, s: 1.050 }), undefined, 0), move('d-letter', put(T.letter(66, C.gold), { x: 54, y: 92, turn: -12, s: 1.050 }), undefined, 1),
    ...at({ head: { style: 'curly', skin: SKIN.brown, look: 0.600, mood: 'laugh' }, top: { kind: 'tee', color: C.gold }, card: true, right: { elbow: [66, 34], wrist: [84, -14], hand: 'open', way: 10 }, left: { elbow: [-54, 74], wrist: [-46, 126], hand: 'flat', way: -20 } }, { x: 160, y: 150, s: 1.260 }, true),
    ...[0, 1, 2].flatMap(i => put([fill('#c2d7e4', box(-38, -2, 76, 7, 2)), fill(C.white, box(-38, -5, 76, 7, 2))], { x: 314 + [2, -4, 3][i], y: 328 - i * 8 })), ...put(T.letter(76, C.aqua), { x: 312, y: 278 }),
  ],
  plan: () => [
    ...put(T.clock(34), { x: 62, y: 74, s: 1.100 }), ...put(T.board(116, 132, 2), { x: 262, y: 50, s: 1.300 }),
    ...at({ head: { style: 'long', hair: HAIR.dark, skin: SKIN.fair, look: 0.500 }, top: { kind: 'kameez', color: C.rose, second: C.light, third: C.white }, right: { elbow: [66, 60], wrist: [92, 22], hand: 'point', way: 6, front: true }, left: { elbow: [-54, 70], wrist: [-18, 92], hand: 'fist', front: true } }, { x: 160, y: 150, s: 1.260 }, true),
  ],
  money: () => [
    move('d-slip', put(T.slip(60, 8), { x: 296, y: 96, s: 1.420, turn: 3 }), [300, 100]),
    ...at({ head: { style: 'grey', skin: SKIN.tan, glasses: true, look: 0.300 }, top: { kind: 'shirt', color: C.sky, second: C.pale }, right: { elbow: [64, 62], wrist: [86, 22], hand: 'hold', front: true }, left: { elbow: [-60, 68], wrist: [-46, 118], hand: 'flat', way: -24, front: true } }, { x: 172, y: 150, s: 1.260 }, true),
    ...put(T.note(), { x: 74, y: 312, s: 1.050 }), ...put(T.note(74, '#5bb489'), { x: 82, y: 300, s: 1.050, turn: -5 }), move('d-coins', [...T.coins(256, 331, 5, 17), ...T.coins(292, 331, 3, 17), ...T.coins(328, 331, 6, 17)]),
  ],
  cards: () => {
    const pr = T.printer(150), paper = [fill(C.white, box(-46, 0, 92, 100, 3)), ...put(T.eventCard(34, put(head({ style: 'short', skin: SKIN.warm }), { y: 20.500, s: 0.250 })), { x: -21, y: 9 }), ...put(T.eventCard(34, put(head({ style: 'long', hair: HAIR.dark, skin: SKIN.fair }), { y: 20.500, s: 0.250 })), { x: 21, y: 9 })];
    return [
      ...put(pr.behind, { x: 104, y: 331 }), move('d-out', put(paper, { x: 104, y: 212 })),
      ...at({ head: { style: 'tail', skin: SKIN.brown, look: 0.300, mood: 'laugh' }, top: { kind: 'polo', color: C.aqua, second: C.ocean }, card: C.gold, right: { elbow: [66, 44], wrist: [92, -4], hand: 'hold', front: true }, left: { elbow: [-52, 74], wrist: [-34, 116], hand: 'flat', way: 0, front: true } }, { x: 214, y: 150, s: 1.260 }, true),
      ...put(pr.before, { x: 104, y: 331 }),
      move('d-card', [stroke(C.gold, 5, 'M329 142L350 196', 'M337 142L354 196'), ...put(T.eventCard(52, face({ style: 'hijab', cloth: C.gold, skin: SKIN.fair })), { x: 352, y: 192, s: 1.280 })], [333, 140]),
    ];
  },
  gate: () => [
    ...at({ head: { style: 'cap', cloth: C.ocean, skin: SKIN.tan, look: 0.600 }, top: { kind: 'tee', color: C.aqua }, right: { elbow: [60, 66], wrist: [84, 28], hand: 'hold', front: true }, left: { elbow: [-54, 72], wrist: [-40, 118], hand: 'open' } }, { x: 118, y: 150, s: 1.260 }, true),
    ...at({ head: { style: 'hijab', cloth: C.gold, skin: SKIN.fair, look: -0.500, mood: 'laugh' }, top: { kind: 'kameez', color: C.leaf, second: C.gold }, left: { elbow: [-60, 64], wrist: [-58, 22], hand: 'hold', front: true } }, { x: 330, y: 158, s: 1.200 }, true),
    move('d-phone', put(T.phone(38), { x: 228, y: 166, turn: 8 }), [228, 200]), move('d-seen', put(T.eventCard(40, put(head({ style: 'hijab', cloth: C.gold, skin: SKIN.fair }), { y: 24.500, s: 0.300 })), { x: 262, y: 146, turn: -6 }), [262, 146]),
  ],
};

/** The information desk beside the questions: two people who help and a visitor with a letter in her hand. 560 by 470. */
export const help = (): Scene => ({
  w: 560, h: 470, pic: [
    ...T.garland([24, 6], [280, 6], 46, 9.500), ...T.garland([280, 6], [536, 6], 46, 9.500, 9),
    ...at({ head: { style: 'hijab', cloth: C.aqua, skin: SKIN.fair, look: 0.500, mood: 'laugh' }, top: { kind: 'kameez', color: C.deep, second: C.sky }, card: true, right: { elbow: [52, 74], wrist: [26, 116], hand: 'flat', way: 20, front: true }, left: { elbow: [-58, 60], wrist: [-72, 14], hand: 'open', way: -6 } }, { x: 166, y: 172, s: 1.260 }, true),
    ...at({ head: { style: 'glasses', skin: SKIN.warm, look: 0.300 }, top: { kind: 'shirt', color: C.gold, second: C.white }, card: true, right: { elbow: [52, 74], wrist: [22, 112], hand: 'flat', way: 20, front: true }, left: { elbow: [-52, 74], wrist: [-26, 114], hand: 'flat', way: -20, front: true } }, { x: 318, y: 184, s: 1.220 }, true),
    ...put(T.laptop(104), { x: 318, y: 364 }),
    ...put(T.pot(0, 0), { x: 60, y: 364, s: 1.050 }),
    // The desk with its front, on which the sign for information stands.
    fill(C.aqua, box(0, 362, 560, 24, 12)), fill(C.white, 'M26 386H534L512 470H48Z'), fill(C.ocean, disc(150, 428, 24)), fill(C.white, disc(150, 417, 3.600), box(146.600, 424, 6.800, 17, 3)), fill(C.pale, box(192, 416, 128, 8, 4), box(192, 433, 88, 8, 4)),
    ...at({ head: { style: 'bun', skin: SKIN.tan, look: -0.700, mood: 'talk' }, top: { kind: 'sari', color: C.rose, second: C.gold, third: C.ocean }, left: { elbow: [-50, 70], wrist: [-64, 44], hand: 'hold', front: true }, right: { elbow: [50, 74], wrist: [44, 128], hand: 'open' }, long: 230 }, { x: 482, y: 196, s: 1.300 }, true),
    move('d-letter', put(T.letter(52, C.gold), { x: 398, y: 232, turn: -8 }), undefined, 0),
  ],
});

// ---- The last item on every programme: the group photo ----

export const GROUP: { p: Person; x: number; y: number; s: number }[] = [
  // back row
  { p: { head: { style: 'cap', cloth: C.sky, skin: SKIN.brown }, top: { kind: 'polo', color: C.white, second: C.sky }, card: true, left: { elbow: [-60, -8], wrist: [-66, -62], hand: 'open' } }, x: 150, y: 176, s: 1.180 },
  { p: { head: { style: 'glasses', skin: SKIN.fair }, top: { kind: 'blazer', color: C.deep }, card: true }, x: 300, y: 150, s: 1.180 },
  { p: { head: { style: 'long', hair: HAIR.dark, skin: SKIN.fair, mood: 'laugh' }, top: { kind: 'kameez', color: C.white, second: C.rose }, card: true }, x: 440, y: 164, s: 1.180 },
  { p: { head: { style: 'curly', skin: SKIN.brown, mood: 'laugh' }, top: { kind: 'tee', color: C.gold }, card: true, left: { elbow: [-60, -6], wrist: [-58, -60], hand: 'open' }, right: { elbow: [60, -6], wrist: [58, -60], hand: 'open' } }, x: 590, y: 146, s: 1.180 },
  { p: { head: { style: 'grey', skin: SKIN.tan, glasses: true }, top: { kind: 'shirt', color: C.sky, second: C.pale }, card: true }, x: 742, y: 158, s: 1.180 },
  { p: { head: { style: 'beard', skin: SKIN.warm }, top: { kind: 'shirt', color: C.mint }, card: true }, x: 886, y: 148, s: 1.180 },
  { p: { head: { style: 'tail', skin: SKIN.brown, mood: 'laugh' }, top: { kind: 'polo', color: C.aqua, second: C.ocean }, card: C.gold, right: { elbow: [60, -8], wrist: [68, -60], hand: 'open' } }, x: 1034, y: 172, s: 1.180 },
  // front row
  { p: { head: { style: 'side', skin: SKIN.warm }, top: { kind: 'panjabi', color: C.white, second: C.aqua }, card: true }, x: 222, y: 296, s: 1.360 },
  { p: { head: { style: 'hijab', cloth: C.aqua, skin: SKIN.fair, mood: 'laugh' }, top: { kind: 'kameez', color: C.ocean, second: C.sky }, card: true }, x: 374, y: 302, s: 1.360 },
  { p: { head: { style: 'elder', skin: SKIN.tan }, top: { kind: 'sari', color: C.white, second: C.sky, third: C.sky }, card: true }, x: 520, y: 312, s: 1.300 },
  { p: { head: { style: 'bun', skin: SKIN.tan, bindi: true }, top: { kind: 'sari', color: C.orange, second: C.gold, third: C.ocean }, card: true }, x: 664, y: 300, s: 1.360 },
  { p: { head: { style: 'topi', cloth: C.white, skin: SKIN.warm }, top: { kind: 'panjabi', color: C.pale, second: C.sky }, card: true }, x: 812, y: 296, s: 1.360 },
  { p: { head: { style: 'hijab', cloth: C.gold, skin: SKIN.brown }, top: { kind: 'kameez', color: C.leaf, second: C.gold }, card: true }, x: 962, y: 304, s: 1.360 },
  // the children in front
  { p: { head: { style: 'girl', skin: SKIN.warm, mood: 'laugh' }, top: { kind: 'tee', color: C.rose }, card: true, left: { elbow: [-54, 0], wrist: [-52, -48], hand: 'open' } }, x: 592, y: 420, s: 1.040 },
  { p: { head: { style: 'boy', skin: SKIN.tan, mood: 'laugh' }, top: { kind: 'tee', color: C.aqua }, card: C.gold }, x: 742, y: 424, s: 1.040 },
];
export const group = (): Scene => ({ w: 1184, h: 520, pic: GROUP.map(({ p, x, y, s }, i) => move('p-joins', at({ ...p, long: 240 }, { x, y, s }, true), [x, 520] as XY, i)) });
