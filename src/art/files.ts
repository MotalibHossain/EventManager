import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { audience } from './audience';
import { box, fill, markup, put, type Pic } from './draw';
import { C } from './people';
import { DESKS, group, help, seats, stage, type DeskName } from './scenes';
import * as T from './things';

// Pictures as files under /art, for the login pages, for pages where nothing is yet and for the end of the first page.
// They are made while building (src/app/art/[file]/route.ts) from the same drawings as everything else, so nothing is drawn twice.

const moves = () => readFileSync(join(process.cwd(), 'src/art/moves.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
const svg = (w: number, h: number, body: string, live = true) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${live ? `<style>${moves()}</style>` : ''}<g${live ? ' class="live"' : ''}>${body}</g></svg>`;

/** A person at the desk, with a piece of the desk. */
const station = (k: DeskName) => svg(440, 348, `<g class="k-${k}">${markup(DESKS[k]())}</g>${markup([fill(C.aqua, box(0, 329, 440, 19, 9.500))])}`);

/** The speaker, a full hall and marigolds, for the side of the login pages. */
function hall() {
  const w = 900, h = 1000, rows = [{ y: 620, s: 0.900, step: 108, far: true }, { y: 716, s: 1.240, step: 156 }, { y: 852, s: 1.760, step: 224 }];
  const top: Pic = [...T.garland([-30, -8], [300, -8], 58, 12), ...T.garland([300, -8], [630, -8], 58, 12, 9), ...T.garland([630, -8], [960, -8], 58, 12, 5)];
  return svg(w, h, `<path fill="${C.ocean}" d="M0 0h${w}v${h}H0z"/>${markup(top)}<g class="p-stage">${markup(put(stage().pic, { x: 170, y: 96 }))}</g>${audience(seats(w, rows, 12))}`);
}

export const files = (): Record<string, string> => {
  const g = group(), a = help();
  return {
    'hall.svg': hall(), 'flowers.svg': svg(330, 64, markup(T.garland([0, -8], [330, -8], 56, 11.5, 7)), false), 'group.svg': svg(g.w, g.h, markup(g.pic), false), 'help.svg': svg(a.w, a.h, markup(a.pic)),
    ...Object.fromEntries((Object.keys(DESKS) as DeskName[]).map(k => [`desk-${k}.svg`, station(k)])),
  };
};
