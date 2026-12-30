import { ellipse, line, rect } from '../path';
import type { Design } from '../types';
import { art, bi, box, disc, logo, lost, photo, qr, rows, signs, text, v } from './kit';

// A friendly robot that wears the member's photo as its face. Turn the card over and you see its back, with the QR in the battery door.
const bolt = (x: number, y: number) => ellipse(x, y, 1.1);
const slot = (x: number, y: number) => line([x - 0.55, y + 0.35], [x + 0.55, y - 0.35]);
const at = (f: (x: number, y: number) => string, ...p: [number, number][]) => p.map(q => f(...q)).join('');

export const robot: Design = {
  id: 'robot',
  name: bi('Robot', 'রোবট'),
  note: bi('A friendly robot with the photo as its face', 'হাসিখুশি রোবট, মুখের জায়গায় ছবি'),
  w: 54, h: 86, font: 'baloo',
  colors: { c1: '#ffcb45', c2: '#22315a', c3: '#ff5d45', c4: '#3ec6b8', shell: '#f1f4fa', white: '#ffffff' },
  front: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Background', 'পটভূমি') }),
    disc('logo-back', 9, 8.2, 5.1, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4.5, 3.7, 9),
    text('event', 16, 3.6, 34.4, 9.2, [v('{{event}}', 3.2, 'c2', { weight: 700, max: 2, second: 0.84, leading: 1.08 })], { valign: 'middle' }),
    art('neck', rect(20.6, 49, 12.8, 10, 1), { fill: 'c2+28', name: bi('Neck', 'ঘাড়') }),
    art('neck-lines', line([21.6, 53], [32.4, 53]) + line([21.6, 55.2], [32.4, 55.2]), { stroke: 'c2', strokeWidth: 0.5, name: bi('Neck lines', 'ঘাড়ের রেখা') }),
    art('antennas', line([15.6, 20], [13.6, 16.4]) + line([38.4, 20], [40.4, 16.4]), { stroke: 'c2', strokeWidth: 0.9, name: bi('Antennas', 'অ্যান্টেনা') }),
    art('tips', ellipse(13.6, 16, 1.5) + ellipse(40.4, 16, 1.5), { fill: 'c3', name: bi('Antenna tips', 'অ্যান্টেনার মাথা') }),
    art('ears', rect(4.6, 29.4, 6.4, 11, 2) + rect(43, 29.4, 6.4, 11, 2), { fill: 'c3', name: bi('Ears', 'কান') }),
    box('head', 8, 18.8, 38, 32.4, 'shell', { radius: 7, stroke: 'c2', strokeWidth: 0.9, name: bi('Head', 'মাথা') }),
    photo('photo', 12.4, 22.4, 29.2, 25.2, { mask: 'rect', radius: 4.4, fill: 'c4+66', figure: 'c4-14', stroke: 'c2', strokeWidth: 0.9 }),
    art('body', rect(-1, 56.6, 56, 38, 9), { bleed: true, fill: 'c2', name: bi('Body', 'শরীর') }),
    text('who', 5, 57.6, 44, 15, [
      v('{{name}}', 5.4, 'white', { weight: 800, max: 2, second: 0.78, leading: 1.02 }),
      v('{{department}}, {{year}}', 3, 'c1', { weight: 600, gap: 0.1 }),
    ], { align: 'center', valign: 'middle' }),
    art('lamp1', ellipse(6, 78.4, 1.3), { fill: 'c3', name: bi('Red lamp', 'লাল বাতি') }),
    art('lamp2', ellipse(9.8, 78.4, 1.3), { fill: 'c1', name: bi('Yellow lamp', 'হলুদ বাতি') }),
    art('lamp3', ellipse(13.6, 78.4, 1.3), { fill: 'c4', name: bi('Green lamp', 'সবুজ বাতি') }),
    text('id', 16.6, 74.6, 15.4, 7.6, [v('{{member_id}}', 3.2, 'white', { weight: 700 }), v('SL {{sl}}', 3.2, 'white', { weight: 700, unless: 'member_id' })], { valign: 'middle' }),
    box('pass-band', 32.8, 74.6, 17.4, 7.6, 'pass', { radius: 3.8, stroke: 'white', strokeWidth: 0.5, name: bi('Pass type label', 'পাসের ধরন') }),
    text('pass', 34.2, 74.6, 14.6, 7.6, [v('{{pass}}', 3.1, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('shell', 4, 4, 46, 78, 'c2', { radius: 7, name: bi('Body', 'শরীর') }),
    art('bolts', at(bolt, [8.4, 8.4], [45.6, 8.4], [8.4, 77.6], [45.6, 77.6]), { fill: 'c1', name: bi('Bolts', 'বোল্ট') }),
    art('slots', at(slot, [8.4, 8.4], [45.6, 8.4], [8.4, 77.6], [45.6, 77.6]), { stroke: 'c2', strokeWidth: 0.4, name: bi('Bolt slots', 'বোল্টের খাঁজ') }),
    box('door', 14.2, 7.4, 25.6, 25.6, 'shell', { radius: 2.4, stroke: 'c3', strokeWidth: 0.9, name: bi('Battery door', 'ব্যাটারির ঢাকনা') }),
    qr('qr', 17.4, 10.6, 19.2, 'c2'),
    rows('plan', 8, 35, 38, 20.4, { fields: ['date', 'time', 'venue', 'persons', 'contact'], layout: 'side', labelWidth: 12, gap: 0.5, valign: 'middle', label: { size: 2.4, weight: 500, color: 'c1' }, value: { size: 2.7, weight: 700, color: 'white', max: 2 } }),
    box('panel', 7, 57, 40, 12.6, 'shell', { radius: 1.6, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(7, 57, 40, 12.6, 'c2', 2),
    lost(11.4, 70.2, 31.2, 10.4, 'white'),
  ],
};
