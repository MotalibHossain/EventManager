import type { Design } from '../types';
import { pieces, union } from '../../art/draw';
import { guest, mono } from '../../art/scenes';
import { garland } from '../../art/things';
import { mapPath } from '../path';
import { art, bi, box, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// The card from the EventManager brand guide: ocean blue on top, the photo in an aqua ring, and on the back a full hall under marigolds.

/** A row of the audience in one colour, seen from behind. */
const row = (who: number[], x: number, y: number, step: number, s: number) => union(...who.flatMap((g, i) => pieces(mono(guest(g), '#000000')).map(p => mapPath(p.d, (a, b) => [x + i * step + a * s, y + b * s]))));
const flowers = pieces([...garland([-4, -1.4], [27, -1.4], 5.2, 1.25), ...garland([27, -1.4], [58, -1.4], 5.2, 1.25, 9)]);
export const desk: Design = {
  id: 'desk',
  name: bi('Front desk', 'অভ্যর্থনা'),
  note: bi('Clear and calm: photo in a ring, big name, a full hall on the back', 'পরিষ্কার ও সহজ: বৃত্তে ছবি, বড় নাম, পেছনে ভরা হলরুম'),
  w: 54, h: 86, font: 'anek',
  colors: { ocean: '#0b3c6f', aqua: '#3cc4b5', sky: '#2f70b5', deep: '#124a85', light: '#ebf5f9', soft: '#48627d', white: '#ffffff' },
  front: [
    box('paper', -3, -3, 60, 92, 'white', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('top', -3, -3, 60, 33.8, 'ocean', { bleed: true, name: bi('Blue top', 'নীল অংশ') }),
    text('event', 4, 4.4, 46, 9.8, [v('{{event}}', 4.7, 'white', { weight: 800, max: 2, second: 0.74, leading: 1.06 })], { align: 'center', valign: 'middle' }),
    text('when', 4, 14, 46, 4, [v('{{date}}', 2.9, 'white', { weight: 600, second: 0 })], { align: 'center', valign: 'middle' }),
    photo('photo', 15.3, 19.4, 23.4, 23.4, { mask: 'ellipse', fill: 'light', figure: 'ocean', stroke: 'aqua', strokeWidth: 1.2 }),
    text('who', 3.6, 45.2, 46.8, 15, [v('{{name}}', 6, 'ocean', { weight: 800, width: 87.5, max: 2, second: 0.74, leading: 1.03 }), v('{{department}}, {{year}}', 3, 'soft', { weight: 600, gap: 0.5 })], { align: 'center', valign: 'middle' }),
    box('pass-back', 14, 61.6, 26, 5.8, 'pass', { radius: 2.9, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 15.6, 61.6, 22.8, 5.8, [v('{{pass}}', 3.2, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
    box('foot', -3, 71.4, 60, 17.6, 'light', { bleed: true, name: bi('Light foot', 'হালকা অংশ') }),
    logo('logo', 4, 73.6, 9.6),
    text('id', 16, 73.6, 34, 9.6, [t('ID {{member_id}}', 'আইডি {{member_id}}', 3.7, 'ocean', { weight: 800, second: 0, showIf: 'member_id' }), t('No. {{sl}}', 'ক্রম {{sl}}', 3.1, 'sky', { weight: 700, second: 0, gap: 0.2 })], { align: 'right', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'ocean', { bleed: true, name: bi('Background', 'পটভূমি') }),
    ...flowers.map((p, i) => art(`flowers${i}`, p.d, { fill: p.f, opacity: p.o, name: bi('Marigolds', 'গাঁদা ফুল') })),
    art('far', row([7, 0, 13, 5, 9, 1, 11, 6], -2, 14.6, 8.2, 0.08), { fill: 'deep', name: bi('Audience behind', 'পেছনের দর্শক') }),
    art('near', row([2, 10, 4, 3, 8, 12], 0.6, 19.2, 10.6, 0.105), { fill: 'sky', name: bi('Audience', 'দর্শক') }),
    box('floor', -3, 27.6, 60, 62, 'ocean', { bleed: true, name: bi('Background below', 'নিচের পটভূমি') }),
    box('panel', 4, 25, 46, 45.6, 'white', { radius: 2.6, name: bi('White panel', 'সাদা অংশ') }),
    rows('plan', 7, 27, 24, 23.4, { fields: ['date', 'time', 'venue', 'blood', 'persons'], layout: 'stack', gap: 0.7, valign: 'middle', label: { size: 2.3, weight: 600, color: 'sky' }, value: { size: 2.7, weight: 700, color: 'ocean', max: 2, leading: 1.08 } }),
    qr('qr', 32.6, 28.4, 15, 'ocean'),
    text('scan', 31.4, 44.2, 17.4, 5.4, [t('Scan to check this card', 'কার্ড যাচাই করতে স্ক্যান করুন', 2.3, 'soft', { weight: 600, max: 2, second: 0 })], { align: 'center', valign: 'top' }),
    box('rule', 7, 52, 40, 0.25, 'aqua', { name: bi('Line', 'রেখা') }),
    ...signs(5, 53, 44, 16.4, 'ocean', 2.2),
    lost(4, 71.6, 46, 11.6, 'white'),
  ],
};
