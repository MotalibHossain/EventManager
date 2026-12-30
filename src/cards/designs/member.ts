import type { Design } from '../types';
import { art, bars, bi, box, disc, logo, lost, photo, qr, rows, signs, t, text, v } from './kit';

// A plain membership card, lying sideways: band with the name of the organisation, photo with the ID under it, all details on the back.
const drop = (x: number, y: number, h: number) => { const w = h * 0.38; return `M${x} ${y}C${x + w * 0.5} ${y + h * 0.28} ${x + w} ${y + h * 0.44} ${x + w} ${y + h * 0.64}C${x + w} ${y + h * 0.86} ${x + w * 0.56} ${y + h} ${x} ${y + h}C${x - w * 0.56} ${y + h} ${x - w} ${y + h * 0.86} ${x - w} ${y + h * 0.64}C${x - w} ${y + h * 0.44} ${x - w * 0.5} ${y + h * 0.28} ${x} ${y}Z`; };

export const member: Design = {
  id: 'member',
  name: bi('Membership card', 'সদস্য কার্ড'),
  note: bi('Sideways, with the blood group in a drop and all details on the back', 'আড়াআড়ি, রক্তের গ্রুপ ফোঁটার ভেতরে, সব তথ্য পেছনে'),
  w: 86, h: 54, font: 'anek',
  colors: { c1: '#2d53a4', c2: '#ed1e79', blood: '#d3182b', paper: '#ffffff', pale: '#edf1fa', ink: '#171d33', soft: '#545b72' },
  front: [
    box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('head', -3, -3, 92, 17, 'c1', { bleed: true, name: bi('Top band', 'উপরের অংশ') }),
    box('head-line', -3, 14, 92, 1.5, 'c2', { bleed: true, name: bi('Pink line', 'গোলাপি রেখা') }),
    disc('logo-back', 9, 7, 5.6, 'paper', { name: bi('Logo circle', 'লোগোর বৃত্ত') }),
    logo('logo', 4, 2, 10),
    text('org', 17, 1.4, 53, 11.4, [t('{{org}}', '{{org}}', 3.7, 'paper', { weight: 700, max: 2, second: 0.9, leading: 1.1 })], { valign: 'middle' }),
    art('drop', drop(77.4, 1.6, 11.6), { fill: 'blood', stroke: 'paper', strokeWidth: 0.6, showIf: 'blood', stick: 'right', name: bi('Drop of blood', 'রক্তের ফোঁটা') }),
    text('blood', 72.8, 6, 9.2, 5.6, [v('{{blood}}', 3.4, 'paper', { weight: 800 })], { align: 'center', valign: 'middle', stick: 'right' }),
    box('photo-frame', 4, 18.4, 20.4, 23, 'paper', { stroke: 'c1', strokeWidth: 0.35, name: bi('Photo frame', 'ছবির ফ্রেম') }),
    photo('photo', 4.8, 19.2, 18.8, 21.4, { mask: 'rect', fill: 'c1+76', figure: 'c1+38' }),
    box('id-back', 4, 43.6, 20.4, 6.6, 'c2-14', { radius: 3.3, name: bi('ID label', 'আইডির ঘর') }),
    text('id', 5.4, 43.6, 17.6, 6.6, [v('{{member_id}}', 3.7, 'paper', { weight: 800 }), t('SL {{sl}}', 'ক্রম {{sl}}', 3.7, 'paper', { weight: 800, unless: 'member_id' })], { align: 'center', valign: 'middle' }),
    text('who', 28.4, 18, 53.6, 21.6, [v('{{name}}', 6.2, 'ink', { weight: 800, width: 87.5, max: 2, second: 0.74, leading: 1.02 }), v('{{pass}}', 3.5, 'c2-14', { weight: 700, gap: 0.6 }), v('{{department}}, {{year}}', 3.5, 'c1', { weight: 700, gap: 0.3 })], { valign: 'middle' }),
    text('event', 28.4, 41.6, 53.6, 8.8, [v('{{event}}', 2.8, 'soft', { weight: 600, max: 2, second: 0 }), v('{{date_plain}}', 2.8, 'ink', { weight: 700, gap: 0.2 })], { valign: 'middle' }),
  ],
  back: [
    box('paper', -3, -3, 92, 60, 'paper', { bleed: true, name: bi('Background', 'পটভূমি') }),
    box('head', -3, -3, 92, 6, 'c1', { bleed: true, name: bi('Top band', 'উপরের অংশ') }),
    box('head-line', -3, 3, 92, 1, 'c2', { bleed: true, name: bi('Pink line', 'গোলাপি রেখা') }),
    rows('facts', 4, 6.4, 53, 19.4, { fields: ['mobile', 'department', 'year', 'district', 'email', 'sl'], layout: 'stack', cols: 2, gap: 0.8, valign: 'middle', label: { size: 2.3, weight: 500, color: 'soft' }, value: { size: 3, weight: 700, color: 'ink' } }),
    qr('qr', 62, 7, 20, 'ink'),
    ...signs(4, 27, 53, 13.8, 'ink', 2.2),
    bars('bars', 61, 29, 21.4, 11.4, 'ink', { digits: 0 }),
    box('foot', -3, 43, 92, 14, 'pale', { bleed: true, name: bi('Pale band', 'হালকা অংশ') }),
    lost(4, 43.6, 78, 7.4, 'ink', 'soft'),
  ],
};
