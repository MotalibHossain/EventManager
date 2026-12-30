import type { Design } from '../types';
import { art, bars, bi, box, disc, logo, lost, qr, rows, signs, t, text, v } from './kit';
import { lily } from './ornaments';

// Water lilies on the colour of the pass, and one very large handwritten word. Needs no photo.
const POND: [number, number, number][] = [[5, 16, 15], [30, 11, 13], [50, 24, 16], [17, 36, 14], [40, 41, 13]];
const flowers = (id: string, list: [number, number, number][]) => [art(id, list.map(f => lily(...f)).join(''), { stroke: 'onpass', strokeWidth: 0.3, opacity: 0.34, name: bi('Water lilies', 'শাপলা ফুল') }), art(id + '-fill', list.map(f => lily(f[0], f[1], f[2] * 0.62)).join(''), { fill: 'onpass', opacity: 0.1, name: bi('Water lilies', 'শাপলা ফুল') })];

export const shapla: Design = {
  id: 'shapla',
  name: bi('Water lily', 'শাপলা'),
  note: bi('Takes the colour of the pass type. No photo needed', 'পাসের ধরন অনুযায়ী রং বদলায়, ছবি লাগে না'),
  w: 54, h: 86, font: 'anek',
  colors: { paper: '#ffffff', ink: '#1d1f2c', soft: '#5c5f70', pale: '#f3f4f8' },
  front: [
    box('ground', -3, -3, 60, 92, 'pass', { bleed: true, name: bi('Pass colour', 'পাসের রং') }),
    ...flowers('lilies', POND),
    disc('logo-back', 27, 9.4, 5.4, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 22.2, 4.6, 9.6),
    text('pass', 1, 15.6, 52, 20, [v('{{pass}}', 15, 'onpass', { font: 'galada', second: 0.6 })], { align: 'center', valign: 'middle', rotate: -7 }),
    text('event', 5, 36.4, 44, 6, [v('{{event}}', 2.9, 'onpass', { weight: 600, max: 2, second: 0 })], { align: 'center', valign: 'middle' }),
    box('panel', -3, 44, 60, 32, 'paper', { bleed: true, name: bi('White panel', 'সাদা অংশ') }),
    text('who', 4, 45.4, 46, 14.6, [v('{{name}}', 6.8, 'ink', { weight: 800, width: 87.5, max: 2, second: 0.72, leading: 1 }), v('{{department}}, {{year}}', 3, 'soft', { weight: 500, gap: 0.3 })], { align: 'center', valign: 'middle' }),
    bars('bars', 5, 61.6, 29, 12.4, 'ink'),
    box('count-back', 37.4, 61.6, 12.6, 12.4, 'pale', { radius: 1.6, name: bi('Number of persons', 'মোট জন') }),
    text('count', 38, 61.8, 11.4, 12, [v('{{label.persons}}', 2.2, 'soft', { weight: 500, showIf: 'persons' }), v('{{persons}}', 6.4, 'ink', { weight: 800 })], { align: 'center', valign: 'middle' }),
    text('sl', 4, 78, 46, 4.6, [t('SL {{sl}}', 'ক্রম {{sl}}', 3.2, 'onpass', { weight: 700 })], { align: 'center', valign: 'middle' }),
  ],
  back: [
    box('ground', -3, -3, 60, 92, 'pass', { bleed: true, name: bi('Pass colour', 'পাসের রং') }),
    ...flowers('lilies', [[46, 14, 15], [8, 20, 12], [4, 86, 15], [48, 88, 14]]),
    text('date', 4, 4, 46, 13, [v('{{event}}', 4, 'onpass', { weight: 800, max: 2, second: 0.72, leading: 1.04 }), v('{{date}}', 2.9, 'onpass', { weight: 600, gap: 0.5 })], { align: 'center', valign: 'middle' }),
    box('panel', 4, 19, 46, 47, 'paper', { radius: 2, name: bi('White panel', 'সাদা অংশ') }),
    qr('qr', 7.4, 22, 18.6, 'ink'),
    rows('plan', 28.4, 21.4, 19.6, 20, { fields: ['time', 'venue', 'member_id', 'blood'], layout: 'stack', gap: 0.7, valign: 'middle', label: { size: 2.2, weight: 500, color: 'soft' }, value: { size: 2.7, weight: 700, color: 'ink', max: 2, leading: 1.06 } }),
    ...signs(5, 46.6, 44, 17.6, 'ink', 2.2),
    lost(6, 68, 42, 13.4, 'onpass'),
  ],
};
