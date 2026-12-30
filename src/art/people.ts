import { bone, box, disc, fill, flat, move, put, see, shade, stroke } from './draw';
import type { Pic, Place, XY } from './draw';

// The people of EventManager. Nobody real is among them.
// A head is drawn around its centre, about 40 wide and 51 high. A body begins at the hollow of the neck, 34 below that.

export const SKIN = { fair: '#e3b08a', warm: '#d0956b', tan: '#b97c55', brown: '#9c6242', deep: '#7f4c33' };
export const HAIR = { black: '#1d2130', dark: '#33211d', grey: '#c3cad4', silver: '#dfe4ea', red: '#6b2f1f' };
export const C = { ocean: '#0b3c6f', night: '#072c54', deep: '#124a85', sky: '#2f70b5', pale: '#a9cde8', light: '#ebf5f9', white: '#ffffff', aqua: '#3cc4b5', mint: '#a9e4dc', gold: '#f6b43c', orange: '#ee8434', rose: '#e2607a', leaf: '#3a9a6b' };

export type HeadStyle = 'short' | 'side' | 'curly' | 'bald' | 'grey' | 'glasses' | 'beard' | 'topi' | 'cap' | 'long' | 'bun' | 'tail' | 'elder' | 'hijab' | 'boy' | 'girl';
export type Head = { style: HeadStyle; skin?: string; hair?: string; /** Colour of a scarf or cap. */ cloth?: string; beard?: boolean; glasses?: boolean; /** Where the face looks: -1 left, 0 to us, 1 right. */ look?: number; mood?: 'smile' | 'laugh' | 'talk' | 'calm'; tilt?: number; bindi?: boolean };

/** Pieces drawn on a paper of 200 by 200, brought to the size of a head. */
const on = (...p: Pic): Pic => put(p, { x: -50, y: -44, s: 0.5 });
const WOMEN: HeadStyle[] = ['long', 'bun', 'tail', 'elder', 'hijab', 'girl'];

/** What lies behind the neck and the shoulders: long hair, the back of a scarf. */
export function headBehind(h: Head): Pic {
  const hair = h.hair ?? HAIR.black, cloth = h.cloth ?? C.aqua;
  if (h.style === 'long') return on(fill(hair, 'M50 96C44 40 74 22 101 22s58 16 52 72c-3 30 8 52 14 78 -18 12-114 12-132 0 6-26 17-46 15-76z'));
  if (h.style === 'tail') return on(fill(hair, 'M128 46c26 0 36 22 34 48 -2 24 6 40 0 62 -12-4-22-16-24-34 -2-22-2-50-10-76z'));
  if (h.style === 'hijab') return on(fill(shade(cloth, -0.16), 'M44 100c-2-46 22-72 56-72s58 26 56 72c0 26 10 44 20 62H24c10-18 20-36 20-62z'));
  return [];
}

/** With `live`, the mouth is a piece of its own that can move while somebody speaks. */
export function head(h: Head, live = false): Pic {
  const { style, look = 0, mood = 'smile' } = h, skin = h.skin ?? SKIN.warm, hair = h.hair ?? (style === 'grey' || style === 'elder' ? HAIR.grey : HAIR.black), cloth = h.cloth ?? C.aqua, dark = shade(skin, -0.2), woman = WOMEN.includes(style), kid = style === 'boy' || style === 'girl', ink = hair === HAIR.grey || hair === HAIR.silver ? '#6f7784' : HAIR.black;
  const sx = look * 9, near = 1 - Math.abs(look) * 0.12, X = (x: number) => 100 + (x - 100) * near + sx, out: Pic = [];
  // hair that stands behind the face
  if (style === 'bun') out.push(fill(hair, disc(100 - look * 14, 26, 18)), fill(hair, 'M56 100C50 52 70 32 100 32s50 20 44 68z'));
  if (style === 'elder') out.push(fill(hair, disc(100 - look * 26, 40, 17)), fill(hair, 'M57 98C51 54 70 35 100 35s49 19 43 63z'));
  if (style === 'grey') out.push(fill(hair, 'M58 106C46 82 50 54 68 46h64c18 8 22 36 10 60z'));
  if (style === 'girl') out.push(fill(hair, disc(56, 56, 17), disc(144, 56, 17)), fill(hair, 'M56 100C50 52 70 32 100 32s50 20 44 68z'), fill(C.gold, disc(66, 60, 6), disc(134, 60, 6)));
  if (['short', 'side', 'glasses', 'beard', 'boy', 'curly', 'tail', 'topi', 'cap'].includes(style)) out.push(fill(hair, 'M57 102C51 54 70 34 100 34s49 20 43 68z'));
  // ears and face
  if (style !== 'hijab') out.push(fill(skin, disc(60.500 + (look > 0 ? -look * 1.500 : -look * 6), 95, 8.500, 9.500), disc(139.500 + (look < 0 ? -look * 1.500 : -look * 6), 95, 8.500, 9.500)));
  out.push(fill(skin, kid ? 'M59 90c0-30 17-46 41-46s41 16 41 46c0 30-18 50-41 50S59 120 59 90z' : woman ? 'M60 88c0-30 16-46 40-46s40 16 40 46c0 30-19 57-40 57S60 118 60 88z' : 'M60 88c0-30 16-46 40-46s40 16 40 46c0 34-17 57-40 57S60 122 60 88z'));
  // beard under the mouth
  if (h.beard || style === 'beard' || style === 'topi') { const b = style === 'topi' && !h.hair ? HAIR.black : hair; out.push(fill(b, 'M60 92c3 12 6 19 15 19 9-7 41-7 50 0 9 0 12-7 15-19 3 36-15 58-40 58S57 128 60 92z')); }
  // eyes, brows, nose and mouth move with the look
  const eye = kid ? 5.400 : 4.500, brow = kid ? 79 : 80;
  out.push(fill('#1d2130', disc(X(83), 94, eye, eye + 0.700), disc(X(117), 94, eye, eye + 0.700)), see(0.900, fill('#ffffff', disc(X(84.500), 92, 1.400), disc(X(118.500), 92, 1.400))));
  if (woman) out.push(stroke('#1d2130', 2.400, `M${X(76)} 90.500q-3-1-4.500-3.500`, `M${X(124)} 90.500q3-1 4.500-3.500`));
  if (style !== 'cap') out.push(stroke(ink, 3.400, `M${X(75)} ${brow + 2}q8-5.500 16-2`, `M${X(109)} ${brow}q8-3.500 16 2`));
  out.push(stroke(dark, 3, `M${X(100) + look * 2} 98q${3 + look * 2} 7 ${-1 + look} 9.500`));
  if (!h.beard && style !== 'beard' && style !== 'topi') out.push(see(kid ? 0.300 : 0.200, fill('#e4573d', disc(X(74), 109, 8, 5.500), disc(X(126), 109, 8, 5.500))));
  if (h.bindi) out.push(fill(C.rose, disc(X(100), 77, 2.800)));
  const from = out.length, lip = woman ? '#a63b3d' : h.beard || style === 'beard' || style === 'topi' ? '#f0c4ab' : '#7a3b2a';
  if (style === 'grey') out.push(fill(hair, `M${X(78)} 118c8-9 15-7 22-3 7-4 14-6 22 3-9 4-15 4.500-22 .5-7 4-13 3.500-22-.5z`));
  if (mood === 'laugh') out.push(fill('#6a2322', `M${X(86)} 115.500q14 4 28 0c-.500 10-6 15.500-14 15.500s-13.500-5.500-14-15.500z`), fill('#ffffff', `M${X(88.500)} 116.300q11.500 3 23 0q-.6 4.500-2 5.500q-9.500 2-19 0q-1.500-1.500-2-5.500z`));
  else if (mood === 'talk') out.push(fill('#6a2322', `M${X(89)} 117q11 2.500 22 0c.500 8-4 12.500-11 12.500s-11.500-4.500-11-12.500z`), fill('#ffffff', `M${X(91)} 117.500q9 2 18 0q-.200 2.800-1.200 3.600q-7.800 1.500-15.600 0q-1-.8-1.200-3.600z`), fill('#d9756b', `M${X(93)} 126.800q7-3.600 14 0q-3 2.700-7 2.700t-7-2.700z`.replace('t-7-2.700z', 'q-4 0-7-2.700z')));
  else if (mood === 'calm') out.push(stroke(lip, 3.600, `M${X(90)} ${style === 'grey' ? 126 : 121}q10 3 20 0`));
  else out.push(stroke(lip, 3.800, `M${X(87)} ${style === 'grey' ? 124 : 118}q13 ${style === 'grey' ? 6 : 9} 26 0`));
  if (live) { const mouth = out.splice(from); out.push(move('m-mouth', mouth, [X(100), 117])); }
  // hair, scarf or cap over the forehead
  const over: Record<HeadStyle, Pic> = {
    short: [fill(hair, 'M56 90C48 46 74 27 104 27c31 0 47 21 40 61-3-15-9-24-17-29-19 9-42 9-55 3-9 6-14 14-16 28z')],
    boy: [fill(hair, 'M55 92C46 46 74 24 102 25c32 0 50 22 43 66-4-10-7-17-13-22-8 4-16 3-22-2-8 6-18 6-26 2-10 3-22 9-29 23z')],
    side: [fill(hair, 'M56 92C46 46 72 24 106 26c30 1 46 24 39 64-3-14-8-22-13-27-24 1-46-4-56-15-3 14-14 24-20 44z')],
    glasses: [fill(hair, 'M56 90C49 45 75 26 101 28c32 0 49 22 43 61-3-12-6-20-12-26-26 2-48-6-56-14-9 8-17 22-20 41z')],
    curly: [fill(hair, ...([[62, 74, 13], [66, 56, 14], [78, 42, 14], [94, 33, 15], [112, 33, 15], [128, 43, 14], [137, 58, 14], [139, 76, 12], [100, 48, 17], [82, 54, 12], [120, 54, 13]] as const).map(([x, y, r]) => disc(x, y, r)))],
    bald: [],
    grey: [fill(hair, 'M58 94c-3-16-2-30 5-39 3 8 3 13 2 19-4 6-6 12-7 20z', 'M142 94c3-16 2-30-5-39-3 8-3 13-2 19 4 6 6 12 7 20z')],
    beard: [fill(hair, 'M56 92C49 44 76 27 102 27s49 18 42 62c-4-14-9-22-15-26-20 4-44 2-56-4-8 6-14 18-17 33z')],
    topi: [fill(cloth, 'M57 74C54 44 74 26 100 26s46 18 43 48c-27-8-59-8-86 0z'), fill(shade(cloth, -0.1), 'M56 76c28-10 60-10 88 0l0-9c-28-10-60-10-88 0z')],
    cap: [fill(cloth, 'M56 80c0-36 18-53 44-53s44 17 44 53c-28-9-60-9-88 0z'), fill(shade(cloth, -0.28), 'M49 83c30-15 72-15 102 0 4 3 2 8-3 7-31-8-65-8-96 0-5 1-7-4-3-7z'), fill(C.gold, disc(100, 54, 8.500))],
    long: [fill(hair, 'M55 100C49 50 72 30 102 30c30 0 47 22 43 68-15-8-27-24-33-38-11 18-35 34-57 40z')],
    bun: [fill(hair, 'M56 94c-5-38 14-58 44-58s49 20 44 58c-6-20-16-32-27-38-18 14-45 18-61 38z')],
    tail: [fill(hair, 'M56 92C48 46 74 28 102 28c30 0 48 20 42 62-8-10-14-20-17-31-20 12-50 12-71 33z')],
    elder: [fill(hair, 'M57 96c-6-38 13-58 43-58s49 20 43 58c-4-22-20-34-43-46-23 12-39 24-43 46z')],
    girl: [fill(hair, 'M56 92C50 50 72 31 100 31s50 19 44 61c-5-14-10-20-16-24-18 5-38 5-56 0-6 4-11 10-16 24z')],
    hijab: [fill(cloth, 'M46 96c-2-44 22-68 54-68s56 24 54 68c-1 26 5 40 12 54 -20 24-112 24-132 0 7-14 13-28 12-54zM100 46c-22 0-37 16-37 43 0 30 18 53 37 53s37-23 37-53c0-27-15-43-37-43z'), fill(shade(cloth, -0.12), 'M58 126c10 22 24 26 42 26s32-4 42-26c4 28-14 44-42 44s-46-16-42-44z')],
  };
  out.push(...over[style]);
  if (style === 'elder') out.push(stroke(shade(hair, -0.180), 2, 'M100 38v13'));
  if (h.glasses || style === 'glasses') out.push(stroke('#1d2130', 3.200, disc(X(82), 94, 13.500, 12.500), disc(X(118), 94, 13.500, 12.500), `M${X(95.500)} 92q4.500-3 9 0`, `M${X(68.500)} 91L61 88`, `M${X(131.500)} 91L139 88`));
  return put(on(...out), { turn: h.tilt ?? 0 });
}

// ---- Bodies ----

export type Top = { kind: 'shirt' | 'polo' | 'panjabi' | 'blazer' | 'tee' | 'kameez' | 'sari' | 'coat'; color: string; /** Second colour: the shawl, the border of a sari, the shirt under a blazer. */ second?: string; third?: string; short?: boolean };
export type Hand = 'open' | 'fist' | 'point' | 'flat' | 'hold' | 'none';
/** An arm goes from its shoulder over the elbow to the wrist. `way` turns the hand away from the direction of the forearm. */
export type Arm = { elbow: XY; wrist: XY; hand?: Hand; way?: number; front?: boolean };
export type Person = { head: Head; top: Top; left?: Arm; right?: Arm; card?: boolean | string; woman?: boolean; long?: number; lean?: number };

/** A hand that begins at the wrist and points to the right. */
export function hand(kind: Hand, skin: string): Pic {
  const dark = shade(skin, -0.16);
  if (kind === 'none') return [];
  if (kind === 'fist' || kind === 'hold') return [fill(skin, bone([1, 0], [9, 0], 6.200, 8)), stroke(dark, 1.300, 'M8 -3.500q5 -1 7.500 1', 'M8.500 .8q5 -.6 7.500 1')];
  if (kind === 'point') return [fill(skin, bone([1, 0], [8, 0.500], 6, 7.200), bone([9, -4], [24, -5], 3, 2.500), bone([5, -4], [11, -9], 3, 2.500))];
  if (kind === 'flat') return [fill(skin, bone([0, 0], [10, 1], 6, 6), bone([10, -0.500], [22, 1.500], 5, 2.800), bone([4, -3], [13, -6.500], 3, 2.300))];
  return [fill(skin, bone([0, 0], [9, 0], 5.800, 7.200), bone([11, -5], [22, -9], 2.900, 2.300), bone([12, -1.800], [25.500, -3], 2.900, 2.300), bone([12, 1.800], [25, 3], 2.900, 2.300), bone([10.500, 5], [21, 8], 2.700, 2.100), bone([4, -5], [9, -14], 3.100, 2.400))];
}

const SH: XY = [33.500, 22];
function arm(a: Arm, side: 1 | -1, top: Top, skin: string, dim = 0): Pic {
  const S: XY = [SH[0] * side, SH[1]], { elbow: E, wrist: W } = a, cloth = dim ? shade(top.color, dim) : top.color, out: Pic = [], turn = (Math.atan2(W[1] - E[1], W[0] - E[0]) * 180) / Math.PI + (a.way ?? 0);
  const bare = top.short || top.kind === 'tee' || top.kind === 'polo' || top.kind === 'sari', sleeve = top.kind === 'sari' ? top.third ?? shade(top.color, -0.250) : cloth, wide = top.kind === 'panjabi' || top.kind === 'kameez' ? 1.600 : 0;
  const palm = put(hand(a.hand ?? 'open', skin), { x: W[0], y: W[1], turn, flip: false });
  if (bare) {
    out.push(...palm, fill(dim ? shade(skin, dim) : skin, bone(S, E, 10.500, 9), bone(E, W, 9, 6)));
    const k = 0.620, M: XY = [S[0] + (E[0] - S[0]) * k, S[1] + (E[1] - S[1]) * k]; out.push(fill(sleeve, bone(S, M, 13, 12.800)));
  } else {
    const l = Math.hypot(W[0] - E[0], W[1] - E[1]) || 1, u: XY = [(W[0] - E[0]) / l, (W[1] - E[1]) / l], end: XY = [W[0] - u[0] * 2, W[1] - u[1] * 2], in2: XY = [W[0] - u[0] * 5, W[1] - u[1] * 5];
    out.push(...palm, fill(cloth, bone(S, E, 13, 10.800 + wide), bone(E, end, 10.800 + wide, 7.600 + wide)));
    if (top.kind === 'blazer') out.push(fill(top.second ?? C.white, bone([W[0] - u[0] * 1, W[1] - u[1] * 1], [W[0], W[1]], 7.200, 7)), fill(cloth, bone(E, [W[0] - u[0] * 7, W[1] - u[1] * 7], 10.800, 8.200)));
    else if (top.kind === 'shirt') out.push(stroke(shade(top.color, -0.180), 1.800, `M${in2[0] - u[1] * 7.600} ${in2[1] + u[0] * 7.600}L${in2[0] + u[1] * 7.600} ${in2[1] - u[0] * 7.600}`));
    else if (top.second && top.kind !== 'coat') out.push(stroke(top.second, 2.400, `M${in2[0] - u[1] * (7.800 + wide)} ${in2[1] + u[0] * (7.800 + wide)}L${in2[0] + u[1] * (7.800 + wide)} ${in2[1] - u[0] * (7.800 + wide)}`));
  }
  return out;
}

/** Neck, clothes, card. `long` is how far the body goes down. */
export function torso(top: Top, skin: string, woman = false, long = 170, card: boolean | string = false): Pic {
  const c = top.color, dark = shade(c, -0.140), w = woman ? 0.900 : 1, X = (v: number) => v * w, out: Pic = [], under = `M-10 -14h20v16c0 7-4 12-10 12s-10-5-10-12z`;
  const shape = `M${-X(11)} -5C${-X(14)} 3 ${-X(27)} 4.500 ${-X(36)} 8.500C${-X(45)} 12.500 ${-X(48)} 20 ${-X(47.500)} 32C${-X(46)} 58 ${-X(38)} 74 ${-X(37)} 96L${-X(woman ? 44 : 40)} ${long}L${X(woman ? 44 : 40)} ${long}L${X(37)} 96C${X(38)} 74 ${X(46)} 58 ${X(47.500)} 32C${X(48)} 20 ${X(45)} 12.500 ${X(36)} 8.500C${X(27)} 4.500 ${X(14)} 3 ${X(11)} -5C${X(7)} 4 ${-X(7)} 4 ${-X(11)} -5Z`;
  out.push(fill(c, shape), fill(shade(skin, -0.180), under));
  if (top.kind === 'shirt' || top.kind === 'polo') out.push(fill(shade(skin, -0.180), 'M-9 -4L9 -4L0 15z'), fill(top.second ?? shade(c, 0.300), 'M-11 -7L-15 1L-6 15L1 9z', 'M11 -7L15 1L6 15L-1 9z'), stroke(dark, 1.600, top.kind === 'polo' ? 'M0 11V34' : `M0 11V${long}`), fill(dark, ...(top.kind === 'polo' ? [disc(0, 22, 1.500), disc(0, 31, 1.500)] : [30, 52, 74, 96, 118].map(y => disc(0, y, 1.700)))));
  if (top.kind === 'panjabi') out.push(fill(top.second ?? dark, 'M-11 -7C-9 3-4 7 0 8L0 1C-5 0-8 -4-9.500 -9z', 'M11 -7C9 3 4 7 0 8L0 1C5 0 8 -4 9.500 -9z'), fill(top.second ?? dark, box(-4.500, 5, 9, 52, 2)), fill(c, box(-1.200, 6, 2.400, 50, 1)), fill(top.third ?? '#ffffff', disc(0, 16, 1.600), disc(0, 28, 1.600), disc(0, 40, 1.600), disc(0, 51, 1.600)));
  if (top.kind === 'blazer') out.push(fill(top.second ?? C.white, `M-10 -6L10 -6L15 6L2 ${72}L-2 72L-15 6z`), fill(shade(skin, -0.180), 'M-9 -5L9 -5L0 9z'), fill(shade(top.second ?? C.white, -0.080), 'M-10.500 -7L-14 1L-6 14L0 8z', 'M10.500 -7L14 1L6 14L0 8z'), ...(woman ? [] : [fill(top.third ?? C.aqua, 'M-3.500 9L3.500 9L2.500 15L5.500 56L0 64L-5.500 56L-2.500 15z')]), fill(dark, `M-13 -2L-25 12L-18 20L-24 25L-1.500 78L-1.500 70z`, `M13 -2L25 12L18 20L24 25L1.500 78L1.500 70z`), stroke(dark, 1.600, `M0 78V${long}`), fill(shade(c, 0.350), disc(4, 92, 2), disc(4, 112, 2)));
  if (top.kind === 'tee') out.push(fill(shade(skin, -0.180), 'M-11 -8C-9 7 9 7 11 -8z'), stroke(dark, 2.600, 'M-11.500 -5C-8 8 8 8 11.500 -5'));
  if (top.kind === 'coat') out.push(fill(top.second ?? C.white, 'M-10 -6L10 -6L8 170L-8 170z'), fill(shade(skin, -0.180), 'M-9 -5L9 -5L0 9z'), fill(dark, `M-13 -4L-21 8L-8 60L-8 ${long}L-13 ${long}L-15 60z`, `M13 -4L21 8L8 60L8 ${long}L13 ${long}L15 60z`));
  if (top.kind === 'kameez') { const k = top.second ?? C.gold; out.push(fill(shade(skin, -0.180), 'M-11 -8C-9 9 9 9 11 -8z'), stroke(top.third ?? dark, 2.200, 'M-11.500 -5C-8 10 8 10 11.500 -5'), fill(k, `M${-X(30)} 5C${-X(26)} 34 ${-X(12)} 50 0 50C${X(12)} 50 ${X(26)} 34 ${X(30)} 5L${X(45)} 12C${X(42)} 52 ${X(20)} 70 0 70C${-X(20)} 70 ${-X(42)} 52 ${-X(45)} 12z`), stroke(shade(k, -0.180), 1.800, `M${-X(37)} 9C${-X(33)} 44 ${-X(15)} 60 0 60C${X(15)} 60 ${X(33)} 44 ${X(37)} 9`)); }
  if (top.kind === 'sari') {
    const k = top.second ?? C.gold, blouse = top.third ?? shade(c, -0.250);
    // the blouse shows on one shoulder, the sari runs from the other one down to the waist
    out.push({ ...fill(blouse, `M${-X(11)} -5C${-X(14)} 3 ${-X(27)} 4.500 ${-X(36)} 8.500C${-X(45)} 12.500 ${-X(48)} 20 ${-X(47)} 34L${-X(38)} 82L10 60L${X(20)} 4C${X(15)} 2 ${X(13)} 0 ${X(11)} -5z`), s: blouse, w: 1.800 }, fill(shade(skin, -0.180), under), fill(shade(skin, -0.180), 'M-12 -5C-9 14 9 14 12 -5z'),
      fill(c, `M${X(14)} 0C${X(24)} 3 ${X(33)} 6 ${X(39)} 10C${X(47)} 14 ${X(48)} 24 ${X(47)} 36C${X(46)} 60 ${X(38)} 76 ${X(37)} 96L${X(44)} ${long}L${-X(44)} ${long}L${-X(39)} 104C${-X(20)} 82 ${X(4)} 50 ${X(14)} 0z`),
      stroke(k, 4.500, `M${X(15)} 1C${X(5)} 50 ${-X(18)} 82 ${-X(38)} 103`), stroke(shade(c, -0.140), 1.600, `M${X(24)} 5C${X(16)} 58 ${-X(6)} 96 ${-X(38)} 124`, `M${X(33)} 8C${X(28)} 66 ${X(6)} 110 ${-X(36)} 146`));
  }
  if (card) out.push(...lanyard(typeof card === 'string' ? card : C.aqua));
  return out;
}

/** The event card on its strap. */
export const lanyard = (strap = C.aqua, y = 52): Pic => [
  fill(strap, flat([-12, -6], [-8.500, -7], [2.500, y], [-2, y]), flat([12, -6], [8.500, -7], [-2.500, y], [2, y])),
  see(0.160, fill('#04203f', box(-14.200, y + 2.500, 28.400, 39, 4))), fill('#9fb7c8', box(-3, y - 2, 6, 5, 1)), fill(C.white, box(-13, y + 2, 26, 37, 3)), fill(C.ocean, box(-13, y + 2, 26, 12, 3)), fill(C.ocean, box(-13, y + 8, 26, 7)),
  fill(C.aqua, disc(0, y + 16, 7)), fill(C.white, disc(0, y + 16, 5.600)), fill(C.ocean, disc(0, y + 14.500, 2), `M-3.600 ${y + 20}c0-4 7.200-4 7.200 0z`), fill('#c2d7e4', box(-8, y + 26, 16, 2.600, 1.300), box(-5.500, y + 31, 11, 2.200, 1.100)),
];

/** The part of a forearm that lies before the body throws a little shadow on it, or white on white would melt into one. */
const under = ({ elbow: [ex, ey], wrist: [wx, wy] }: Arm): Pic => {
  const edge = 35 * Math.sign(ex || 1), k = Math.abs(ex) > 35 && ex !== wx ? (edge - ex) / (wx - ex) : 0;
  return k < 0 || k >= 1 ? [] : [see(0.140, fill('#04203f', bone([ex + (wx - ex) * k, ey + (wy - ey) * k + 4], [wx, wy + 4], 9, 7.500)))];
};
const HANG = (side: 1 | -1): Arm => ({ elbow: [47 * side, 74], wrist: [44 * side, 124], hand: 'open', way: 0 });
/** One person from the head down. The point 0, 0 is the hollow of the neck. */
export function person(p: Person, live = false): Pic {
  const skin = p.head.skin ?? SKIN.warm, woman = p.woman ?? WOMEN.includes(p.head.style), out: Pic = [], l = p.left ?? HANG(-1), r = p.right ?? HANG(1);
  const joint = (side: 1 | -1): XY => [SH[0] * side, SH[1]], limb = (a: Arm, side: 1 | -1, dim = 0): Pic => (live ? [move(side < 0 ? 'm-left' : 'm-right', arm(a, side, p.top, skin, dim), joint(side))] : arm(a, side, p.top, skin, dim));
  const face = put(head(p.head, live), { y: -34 }), behind = put(headBehind(p.head), { y: -34 });
  out.push(...(live && behind.length ? [move('m-head', behind, [0, -8])] : behind));
  for (const [a, s] of [[l, -1], [r, 1]] as const) if (!a.front) out.push(...limb(a, s, -0.060));
  out.push(...torso(p.top, skin, woman, p.long, p.card), fill(shade(skin, -0.180), 'M-9.500 -22h19v18c0 4-4 7-9.500 7s-9.500-3-9.500-7z'), ...(live ? [move('m-head', face, [0, -8])] : face));
  for (const [a, s] of [[l, -1], [r, 1]] as const) if (a.front) out.push(...under(a), ...limb(a, s));
  return p.lean ? put(out, { turn: p.lean }) : out;
}
export const at = (p: Person, where: Place, live = false) => put(person(p, live), where);

// ---- Seen from behind: the audience ----

export function headBack(h: Head): Pic {
  const { style } = h, skin = h.skin ?? SKIN.warm, hair = h.hair ?? (style === 'grey' || style === 'elder' ? HAIR.grey : HAIR.black), cloth = h.cloth ?? C.aqua, out: Pic = [], ears = fill(shade(skin, -0.060), disc(60, 95, 8, 9.500), disc(140, 95, 8, 9.500)), nape = fill(shade(skin, -0.080), 'M62 86h76c0 26-10 50-22 58H84c-12-8-22-32-22-58z');
  const kid = style === 'boy' || style === 'girl', skull = kid ? 'M55 88C52 48 72 26 100 26s48 22 45 62c-2 20-10 34-18 41-16 7-38 7-54 0-8-7-16-21-18-41z' : 'M56 88C52 48 72 27 100 27s48 21 44 61c-2 22-8 34-16 42-17 8-39 8-56 0-8-8-14-20-16-42z';
  if (style !== 'hijab') out.push(nape, ears);
  if (['short', 'side', 'glasses', 'beard', 'boy'].includes(style)) out.push(fill(hair, skull), stroke(shade(hair, 0.140), 2.200, style === 'side' ? 'M112 34C96 44 86 60 82 82' : 'M96 48c-8 8-12 18-13 30'));
  if (style === 'curly') out.push(fill(hair, ...([[64, 84, 15], [62, 64, 15], [74, 46, 15], [92, 35, 15], [112, 35, 15], [128, 47, 15], [138, 65, 15], [136, 85, 15], [100, 62, 30], [80, 100, 18], [100, 106, 20], [120, 100, 18], [88, 118, 12], [112, 118, 12]] as const).map(([x, y, r]) => disc(x, y, r))));
  if (style === 'grey') out.push(fill(skin, 'M58 88C54 50 74 31 100 31s46 19 42 57z'), fill(hair, 'M56 84c10 16 78 16 88 0 1 24-7 38-16 46-17 8-39 8-56 0-9-8-17-22-16-46z'));
  if (style === 'bald') out.push(fill(skin, skull));
  if (style === 'topi') out.push(fill(hair, 'M57 80h86c1 24-6 40-15 48-17 8-39 8-56 0-9-8-16-24-15-48z'), fill(cloth, 'M55 84C52 46 74 27 100 27s48 19 45 57c-28 9-62 9-90 0z'), fill(shade(cloth, -0.100), 'M55 84c28 9 62 9 90 0l0-9c-28 9-62 9-90 0z'));
  if (style === 'cap') out.push(fill(hair, 'M57 80h86c1 24-6 40-15 48-17 8-39 8-56 0-9-8-16-24-15-48z'), fill(cloth, 'M55 90C52 46 74 27 100 27s48 19 45 63c-28 7-62 7-90 0z'), fill(shade(cloth, -0.200), disc(100, 28, 4)), fill(hair, 'M84 92c0-20 32-20 32 0z'), stroke(shade(cloth, -0.180), 1.800, 'M100 30v42', 'M78 34C66 50 62 70 62 90', 'M122 34c12 16 16 36 16 56'));
  if (style === 'bun') out.push(fill(hair, skull), fill(shade(hair, 0.080), disc(100, 92, 23, 21)), stroke(shade(hair, 0.220), 2.200, 'M86 90c4-10 22-12 28-2', 'M88 100c8 6 18 5 24-2'), fill(C.gold, ...[0, 1, 2, 3, 4].map(i => disc(80 + i * 10, 72 - Math.sin((i / 4) * Math.PI) * 6, 5))));
  if (style === 'elder') out.push(fill(hair, skull), fill(shade(hair, -0.070), disc(100, 94, 20, 18)));
  if (style === 'long') out.push(fill(hair, 'M54 92C50 48 72 26 100 26s50 22 46 66c0 34 8 60 10 92-30 12-82 12-112 0 2-32 10-58 10-92z'), stroke(shade(hair, 0.120), 2.400, 'M84 60c-8 34-10 74-14 118', 'M114 56c10 40 12 80 14 122'));
  if (style === 'tail') out.push(fill(hair, skull), fill(shade(hair, 0.070), 'M88 66c-6 30-14 74 0 112 8 6 18 6 24-2 12-38 6-80 0-110z'), fill(C.aqua, box(87, 62, 26, 11, 5)));
  if (style === 'girl') out.push(fill(hair, skull, 'M58 104c-22 6-26 30-20 54 12-4 26-24 28-46z', 'M142 104c22 6 26 30 20 54-12-4-26-24-28-46z'), fill(C.gold, disc(61, 108, 7), disc(139, 108, 7)));
  if (style === 'hijab') out.push(fill(cloth, 'M46 96c-2-46 22-70 54-70s56 24 54 70c0 30 14 48 30 66-30 26-138 26-168 0 16-18 30-36 30-66z'), stroke(shade(cloth, -0.150), 2.600, 'M100 60c-4 40-24 80-52 108', 'M116 70c4 40 18 72 40 96', 'M84 44c-10 20-14 40-15 60'));
  return put(on(...out), { turn: h.tilt ?? 0 });
}
/** Somebody in the audience, from behind, with the strap of the card around the neck. */
export function back(p: Person): Pic {
  const skin = p.head.skin ?? SKIN.warm, woman = p.woman ?? WOMEN.includes(p.head.style), out: Pic = [], t = p.top, dark = shade(t.color, -0.130), long = p.long ?? 170, w = woman ? 0.900 : 1, X = (v: number) => v * w, covered = ['hijab', 'long'].includes(p.head.style);
  for (const [a, s] of [[p.left, -1], [p.right, 1]] as const) if (a && !a.front) out.push(...arm(a, s, t, skin, -0.050));
  out.push(fill(shade(skin, -0.140), 'M-10 -20h20v22c0 5-4 8-10 8s-10-3-10-8z'));
  out.push(fill(t.color, `M${-X(11)} -4C${-X(15)} 3 ${-X(27)} 4.500 ${-X(36)} 8.500C${-X(46)} 12.500 ${-X(50)} 22 ${-X(50)} 34L${-X(47)} ${long}L${X(47)} ${long}L${X(50)} 34C${X(50)} 22 ${X(46)} 12.500 ${X(36)} 8.500C${X(27)} 4.500 ${X(15)} 3 ${X(11)} -4C${X(6)} -1 ${-X(6)} -1 ${-X(11)} -4Z`));
  if (t.kind === 'sari') out.push(fill(t.third ?? shade(t.color, -0.250), `M${-X(11)} -4C${-X(15)} 3 ${-X(27)} 4.500 ${-X(36)} 8.500C${-X(46)} 12.500 ${-X(50)} 22 ${-X(50)} 34L${-X(49)} 60C${-X(20)} 50 ${X(6)} 26 ${X(14)} 1C${X(8)} 0 ${-X(8)} 0 ${-X(11)} -4Z`), stroke(t.second ?? C.gold, 4, `M${X(15)} 2C${X(6)} 28 ${-X(20)} 52 ${-X(49)} 62`), stroke(dark, 1.800, `M${X(30)} 7C${X(24)} 60 ${X(8)} 110 ${-X(20)} ${long}`));
  else if (t.kind === 'kameez') { const k = t.second ?? C.gold; for (const m of [-1, 1]) out.push(fill(k, `M${X(18) * m} 3.500C${X(16) * m} 40 ${X(15) * m} 80 ${X(13) * m} 118L${X(33) * m} 122C${X(37) * m} 84 ${X(39) * m} 44 ${X(38) * m} 9.500C${X(32) * m} 6.500 ${X(25) * m} 4.500 ${X(18) * m} 3.500Z`), stroke(shade(k, -0.160), 1.800, `M${X(28) * m} 7C${X(27) * m} 46 ${X(25) * m} 80 ${X(23) * m} 112`), stroke(shade(k, -0.160), 2.400, `M${X(13.500) * m} 112L${X(33) * m} 116`)); }
  else if (t.kind === 'blazer') out.push(stroke(dark, 1.800, `M0 40V${long}`), fill(t.second ?? C.white, 'M-12 -9C-5 -4 5 -4 12 -9L13 -3C6 3 -6 3 -13 -3Z'), fill(dark, 'M-13 -4C-6 3 6 3 13 -4L16 1C7 9 -7 9 -16 1Z'));
  else if (t.kind === 'tee') out.push(stroke(dark, 2.600, 'M-12 -3C-6 4 6 4 12 -3'));
  else out.push(fill(t.kind === 'panjabi' ? t.second ?? dark : t.second ?? shade(t.color, 0.250), 'M-12 -10C-5 -6 5 -6 12 -10L14 -1C6 4 -6 4 -14 -1Z'), stroke(dark, 1.600, 'M-38 26C-18 20 18 20 38 26'));
  out.push(see(0.550, stroke(dark, 1.800, `M${-X(38)} 54C${-X(39)} 92 ${-X(37.500)} 130 ${-X(36.500)} ${long}`, `M${X(38)} 54C${X(39)} 92 ${X(37.500)} 130 ${X(36.500)} ${long}`)));
  if (p.card !== false && !covered) out.push(stroke(typeof p.card === 'string' ? p.card : C.aqua, 3.600, `M-14 2.500C-10 -5 -5 -8 0 -8C5 -8 10 -5 14 2.500`));
  out.push(...put(headBack(p.head), { y: -34 }));
  for (const [a, s] of [[p.left, -1], [p.right, 1]] as const) if (a?.front) out.push(...arm(a, s, t, skin));
  return p.lean ? put(out, { turn: p.lean }) : out;
}
