import type { Design } from '../types';
import { desk } from './desk';
import { album } from './album';
import { alpona } from './alpona';
import { arc } from './arc';
import { badge } from './badge';
import { batch } from './batch';
import { bigname } from './bigname';
import { blueprint } from './blueprint';
import { camp } from './camp';
import { campus } from './campus';
import { campuswide } from './campuswide';
import { circuit } from './circuit';
import { code } from './code';
import { gala } from './gala';
import { gate } from './gate';
import { gears } from './gears';
import { inksaver } from './inksaver';
import { invitation } from './invitation';
import { mango } from './mango';
import { number } from './number';
import { padma } from './padma';
import { pixel } from './pixel';
import { portrait } from './portrait';
import { robot } from './robot';
import { scarf } from './scarf';
import { table12 } from './table';
import { ticket } from './ticket';
import { trail } from './trail';
import { wallet } from './wallet';
import { wave } from './wave';
import { workshop } from './workshop';
import { dawat } from './dawat';
import { golden } from './golden';
import { member } from './member';
import { shapla } from './shapla';
import { slant } from './slant';
import { jamdani } from './jamdani';
import { swoosh } from './swoosh';
import { stage } from './stage';
import { party } from './party';
import { orbit } from './orbit';
import { medal } from './medal';
import { greenleaf } from './leaf';
import { bigcircle } from './bigcircle';

/** The designs that come with the site. Edited copies are saved in the database; these stay as the originals. */
export const BUILTIN: Design[] = [
  desk, orbit, stage, bigcircle, party, jamdani, swoosh, greenleaf, medal,
  slant, member, dawat, golden, shapla,
  arc, gala, table12, invitation, ticket, bigname,
  camp, trail, badge, gate, scarf,
  circuit, code, pixel, robot,
  campus, campuswide, number, portrait, wallet, wave,
  blueprint, workshop, gears,
  batch, album,
  alpona, mango, padma, inksaver,
];
