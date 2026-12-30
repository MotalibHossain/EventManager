// Everything on a card is data. All positions and sizes are millimetres on the design's own card size.

/** A text that exists in English and Bangla. */
export type Bi = { en: string; bn: string };
export type Lang = 'en' | 'bn';
/** Language of a printed card. "both" prints English first with Bangla under it. */
export type CardLang = Lang | 'both';

/** A palette name ("c1", "ink", "pass"), a hex colour, or a blend of two. */
export type Paint = string | { from: string; to: string; via?: string; angle?: number };

export type FontId = 'anek' | 'hind' | 'notoserif' | 'baloo' | 'tiro' | 'galada';

type Base = {
  id: string;
  /** Shown in the editor's list of parts. */
  name?: Bi;
  x: number;
  y: number;
  w: number;
  h: number;
  rotate?: number;
  opacity?: number;
  hidden?: boolean;
  /** Print this part only when the person has this detail, e.g. "member_id". */
  showIf?: string;
  /** Leave this part out when the person or event has this detail. */
  hideIf?: string;
  /** Backgrounds stretch to the card edge on every card size; other parts keep their shape. */
  bleed?: boolean;
  /** Take the extra height of a taller picture instead of staying in the middle of it. */
  grow?: boolean;
  /** Stay beside this edge when the card is wider than the design. */
  stick?: 'left' | 'right';
  /** Stands on this line of the design, so a picture made of many parts stays together on every size. */
  stand?: number;
};

export type ShapeEl = Base & {
  type: 'shape';
  kind: 'rect' | 'ellipse' | 'path';
  radius?: number;
  /** Path drawn in its own box of `box[0]` by `box[1]`, using absolute M L C Q Z only. */
  d?: string;
  box?: [number, number];
  fill?: Paint;
  stroke?: string;
  strokeWidth?: number;
  dash?: number[];
};

export type Line = {
  text: Bi;
  size: number;
  weight?: number;
  /** Letter width in percent: 75, 87.5, 100, 112.5 or 125 (Anek only). */
  width?: number;
  font?: FontId;
  color: string;
  /** Most lines this text may wrap to before it shrinks. */
  max?: number;
  /** Space above this line. */
  gap?: number;
  leading?: number;
  /** Extra space between letters, in ems. Ignored for Bangla, where letters must join. */
  track?: number;
  upper?: boolean;
  /** On two-language cards, repeat this line in Bangla at this share of the size. 0 = never. */
  second?: number;
  showIf?: string;
  /** Print this line only when that detail is missing. */
  unless?: string;
};

export type TextEl = Base & {
  type: 'text';
  lines: Line[];
  align?: 'left' | 'center' | 'right';
  valign?: 'top' | 'middle' | 'bottom';
};

export type RowsEl = Base & {
  type: 'rows';
  /** Which details to list. Empty ones are skipped and the rest close up. */
  fields: string[];
  layout: 'side' | 'stack';
  cols?: number;
  /** Width of the label column when labels sit beside the value. */
  labelWidth?: number;
  label: Omit<Line, 'text'>;
  value: Omit<Line, 'text'>;
  gap?: number;
  rule?: string;
  valign?: 'top' | 'middle' | 'bottom';
  align?: 'left' | 'center';
};

export type PhotoEl = Base & {
  type: 'photo';
  mask: 'rect' | 'ellipse' | 'path';
  radius?: number;
  d?: string;
  box?: [number, number];
  /** Shown behind, and instead of, a missing photo. */
  fill: Paint;
  figure: string;
  stroke?: string;
  strokeWidth?: number;
};

export type ImageEl = Base & {
  type: 'image';
  /** "logo" or an uploaded file id. */
  src: string;
  fit?: 'contain' | 'cover';
};

export type QrEl = Base & { type: 'qr'; color: string; back?: string; pad?: number };

/** Bars that every shop scanner can read, with the same number written under them. */
export type BarcodeEl = Base & { type: 'barcode'; /** Which detail it holds. */ field: string; color: string; back?: string; pad?: number; /** Size of the number under the bars. 0 = none. */ digits?: number };

/** A list with one row for each moment of the day (or each sum of money). It shrinks or spreads to fill its place. */
export type PlanEl = Base & {
  type: 'plan';
  /** Width of the column in front, and of the one at the end. */
  lead: number;
  end?: number;
  time: Omit<Line, 'text'>;
  text: Omit<Line, 'text'>;
  note: Omit<Line, 'text'>;
  gap?: number;
  rule?: string;
  /** A line with a dot for each row, between the time and the text. */
  dot?: string;
  head?: string;
};

/** One signature: the picture, a line, the name and the post. */
export type SignEl = Base & {
  type: 'sign';
  index: number;
  color: string;
  font?: FontId;
  size: number;
  align?: 'left' | 'center' | 'right';
};

export type El = ShapeEl | TextEl | RowsEl | PhotoEl | ImageEl | QrEl | BarcodeEl | PlanEl | SignEl;
export type Side = 'front' | 'back';

export type Design = {
  id: string;
  name: Bi;
  /** One line that helps the committee choose. */
  note: Bi;
  /** Size the design was drawn at. */
  w: number;
  h: number;
  font: FontId;
  colors: Record<string, string>;
  front: El[];
  back: El[];
};

/** Changed settings by part id. A part that is not in the design is an extra part. */
export type Patches = { colors?: Record<string, string>; front?: Record<string, Partial<El>>; back?: Record<string, Partial<El>> };
/** Changes for one person's card only, kept apart from the shared design and per design, so switching loses nothing. */
export type CardEdit = { design?: string; parts?: Record<string, Patches> };

/** A row of the programme. `head` starts a new part of the list, `strong` is a total. */
export type PlanRow = { lead: Bi; text: Bi; note?: Bi; end?: Bi; head?: boolean; strong?: boolean };

export type Photo = { id: string; w: number; h: number };
/** Centre of interest (0-1 across the photo) and zoom. */
export type Crop = { x: number; y: number; z: number };

/** What the card engine needs to know about one person and their event, already in both languages. */
export type CardData = {
  values: Record<string, Bi>;
  labels: Record<string, Bi>;
  pass: string;
  photo: Photo | null;
  crop: Crop;
  logo: string;
  signers: { name: Bi; title: Bi; file?: Photo | null }[];
  qr: string;
  plan: PlanRow[];
  lang: CardLang;
};

// ---- Drawing instructions: the one result that the screen, picture and PDF writers all draw from ----

export type Gradient = { x1: number; y1: number; x2: number; y2: number; stops: [number, string][] };
export type Op =
  | { k: 'path'; d: string; fill?: string | Gradient; stroke?: string; sw?: number; dash?: number[]; clip?: string }
  | { k: 'text'; s: string; x: number; y: number; size: number; font: FontId; weight: number; width: number; fill: string; anchor: 'start' | 'middle' | 'end'; track: number }
  | { k: 'image'; src: string; x: number; y: number; w: number; h: number; clip?: string; fit?: 'contain' };

export type Layer = {
  id: string;
  box: { x: number; y: number; w: number; h: number };
  rotate: number;
  opacity: number;
  ops: Op[];
};

export type PrintSettings = {
  paper: 'a4' | 'a3' | 'letter' | 'card' | 'custom';
  paperW: number;
  paperH: number;
  sides: 'both' | 'front' | 'back';
  /** How the printer turns the paper over. */
  flip: 'long' | 'short';
  /** "pairs": front, back, front, back. "stacks": all fronts, then all backs, for turning the pile by hand. */
  order: 'pairs' | 'stacks';
  bleed: number;
  gap: number;
  /** The gap was chosen since cards stand apart, so a 0 is meant. */
  spaced?: boolean;
  margin: number;
  marks: 'cut' | 'outline' | 'none';
  /** Nudge the backs, in millimetres, for a printer that feeds a little off centre. */
  shiftX: number;
  shiftY: number;
  /** Outline of the slot for a badge clip. */
  punch: boolean;
};
export const PRINT_DEFAULTS: PrintSettings = { paper: 'a4', paperW: 210, paperH: 297, sides: 'both', flip: 'long', order: 'pairs', bleed: 2, gap: 4, spaced: true, margin: 6, marks: 'cut', shiftX: 0, shiftY: 0, punch: false };
