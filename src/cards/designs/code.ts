import type { Design } from '../types';
import { bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// A code editor: the member is written down the way a programmer would, and the pass type is the status bar.
const window = (title: string) => [
  box('screen', -3, -3, 60, 92, 'c1', { bleed: true, name: bi('Screen', 'পর্দা') }),
  box('bar', -3, -3, 60, 14, 'c2', { bleed: true, name: bi('Title bar', 'শিরোনামের অংশ') }),
  ...['#ff6159', '#ffbd2e', '#2ac940'].map((c, i) => disc(`dot${i + 1}`, 5 + i * 3.2, 6.2, 1.05, c, { name: bi('Window button', 'জানালার বোতাম') })),
  text('event', 15.6, 1.8, 34.8, 8.8, [v(title, 2.9, 'white', { weight: 600, width: 87.5, max: 2, second: 0.84, leading: 1.12 })], { valign: 'middle' }),
];
const status = (left: string, right: string) => [
  box('status', -3, 79.6, 60, 9.4, 'pass', { bleed: true, name: bi('Pass type band', 'পাসের ধরনের ফিতা') }),
  text('pass', 4, 79.6, 29, 6.4, [v(left, 3.4, 'onpass', { weight: 700, width: 87.5 })], { valign: 'middle' }),
  text('sl', 34, 79.6, 16, 6.4, [t(right, right.replace('SL', 'ক্রম'), 3, 'onpass', { weight: 600, width: 87.5 })], { align: 'right', valign: 'middle' }),
];

export const code: Design = {
  id: 'code',
  name: bi('Code editor', 'কোড এডিটর'),
  note: bi('The member written as code, for programmers', 'সদস্যের পরিচয় কোডের মতো লেখা, প্রোগ্রামারদের জন্য'),
  w: 54, h: 86, font: 'anek',
  colors: { c1: '#141a2e', c2: '#28325a', white: '#ffffff', dim: '#98a4d3', string: '#86e6a9', number: '#ffd479', key: '#8bcbff', word: '#ff8fc0' },
  front: [
    ...window('{{event}}'),
    photo('photo', 4, 14.6, 25, 27.4, { mask: 'rect', radius: 1.4, fill: 'c2', figure: 'c2+38' }),
    disc('logo-back', 40.6, 24.4, 9.4, 'white', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 32.4, 16.2, 16.4),
    text('org', 31, 35.6, 19.2, 6, [v('// {{org_short}}', 3, 'dim', { weight: 600, width: 87.5, second: 0 })], { align: 'center', valign: 'middle' }),
    text('open', 4, 44.6, 46, 3.6, [{ text: bi('member = {'), size: 2.8, weight: 600, color: 'word' }], { valign: 'middle' }),
    text('who', 6.4, 48, 43.6, 12.6, [v('"{{name}}"', 5.9, 'string', { weight: 700, width: 87.5, max: 2, second: 0.76, leading: 1.04 })], { valign: 'middle' }),
    rows('facts', 6.4, 61, 43.6, 13.6, {
      fields: ['department', 'year', 'member_id', 'blood'], layout: 'side', labelWidth: 16.4, gap: 0.2, valign: 'middle',
      label: { size: 2.7, weight: 500, width: 87.5, color: 'key' }, value: { size: 2.9, weight: 700, width: 87.5, color: 'number' },
    }),
    text('close', 4, 74.8, 20, 3.6, [{ text: bi('}'), size: 2.8, weight: 600, color: 'word' }], { valign: 'middle' }),
    ...status('{{pass}}', 'SL {{sl}}'),
  ],
  back: [
    ...window('{{org_short}}'),
    text('prompt', 4, 13, 46, 4, [{ text: bi('> event'), size: 2.9, weight: 700, color: 'string' }], { valign: 'middle' }),
    rows('plan', 4, 17.4, 46, 21, {
      fields: ['date', 'time', 'venue', 'persons', 'paid', 'contact'], layout: 'side', labelWidth: 13, gap: 0.5, valign: 'middle',
      label: { size: 2.5, weight: 500, width: 87.5, color: 'key' }, value: { size: 2.8, weight: 700, width: 87.5, color: 'number', max: 2 },
    }),
    box('qr-back', 4, 40.4, 20.6, 20.6, 'white', { radius: 1.2, name: bi('White square', 'সাদা ঘর') }),
    qr('qr', 5.7, 42.1, 17.2, 'c1'),
    lost(27, 40.4, 23.2, 20.6, 'white', 'dim', { align: 'left' }),
    box('panel', 4, 63.4, 46, 14, 'white', { radius: 1.2, name: bi('Signature panel', 'স্বাক্ষরের ঘর') }),
    ...signs(4, 63.4, 46, 14, 'c1'),
    ...status('{{date_short}}', '{{time}}'),
  ],
};
