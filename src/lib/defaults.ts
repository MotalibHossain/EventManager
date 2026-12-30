import { firstPlans } from './plans';
import { PRINT_DEFAULTS } from '@/cards/types';
import { bi } from './text';
import type { CardSize, EventData, Field, PassType, Settings, Word } from './types';

// First values for a new organisation. They live here and not in the database: only what somebody changes is saved.

const words = (list: string): Word[] =>
  list.trim().split('\n').map(row => { const [en, bn, also] = row.split('|').map(s => s.trim()); return { en, bn, ...(also ? { also: also.split(',').map(s => s.trim()) } : {}) }; });

const departments = words(`
  Civil | সিভিল
  Computer | কম্পিউটার | CMT, CST, Computer Science
  Electrical | ইলেকট্রিক্যাল | ইলেক্ট্রিক্যাল
  Electro-Medical | ইলেকট্রোমেডিক্যাল | ইলেকট্রোমেডিকেল, Electromedical
  Electronics | ইলেকট্রনিক্স | ইলেক্ট্রনিক্স
  Mechanical | মেকানিক্যাল
  Mechatronics | মেকাট্রনিক্স
  Power | পাওয়ার
`);

const districts = words(`
  Bagerhat | বাগেরহাট
  Bandarban | বান্দরবান
  Barguna | বরগুনা
  Barishal | বরিশাল | Barisal
  Bhola | ভোলা
  Bogura | বগুড়া | Bogra
  Brahmanbaria | ব্রাহ্মণবাড়িয়া
  Chandpur | চাঁদপুর
  Chapainawabganj | চাঁপাইনবাবগঞ্জ | Nawabganj, চাঁপাই নবাবগঞ্জ
  Chattogram | চট্টগ্রাম | Chittagong
  Chuadanga | চুয়াডাঙ্গা
  Cox's Bazar | কক্সবাজার
  Cumilla | কুমিল্লা | Comilla
  Dhaka | ঢাকা
  Dinajpur | দিনাজপুর
  Faridpur | ফরিদপুর
  Feni | ফেনী
  Gaibandha | গাইবান্ধা
  Gazipur | গাজীপুর
  Gopalganj | গোপালগঞ্জ
  Habiganj | হবিগঞ্জ
  Jamalpur | জামালপুর
  Jashore | যশোর | Jessore
  Jhalokati | ঝালকাঠি | Jhalokathi
  Jhenaidah | ঝিনাইদহ
  Joypurhat | জয়পুরহাট
  Khagrachhari | খাগড়াছড়ি
  Khulna | খুলনা
  Kishoreganj | কিশোরগঞ্জ
  Kurigram | কুড়িগ্রাম
  Kushtia | কুষ্টিয়া
  Lakshmipur | লক্ষ্মীপুর
  Lalmonirhat | লালমনিরহাট
  Madaripur | মাদারীপুর
  Magura | মাগুরা
  Manikganj | মানিকগঞ্জ
  Meherpur | মেহেরপুর
  Moulvibazar | মৌলভীবাজার
  Munshiganj | মুন্সিগঞ্জ
  Mymensingh | ময়মনসিংহ
  Naogaon | নওগাঁ
  Narail | নড়াইল
  Narayanganj | নারায়ণগঞ্জ
  Narsingdi | নরসিংদী
  Natore | নাটোর
  Netrokona | নেত্রকোণা
  Nilphamari | নীলফামারী
  Noakhali | নোয়াখালী
  Pabna | পাবনা
  Panchagarh | পঞ্চগড়
  Patuakhali | পটুয়াখালী
  Pirojpur | পিরোজপুর
  Rajbari | রাজবাড়ী
  Rajshahi | রাজশাহী
  Rangamati | রাঙ্গামাটি
  Rangpur | রংপুর
  Satkhira | সাতক্ষীরা
  Shariatpur | শরীয়তপুর
  Sherpur | শেরপুর
  Sirajganj | সিরাজগঞ্জ
  Sunamganj | সুনামগঞ্জ
  Sylhet | সিলেট
  Tangail | টাঙ্গাইল
  Thakurgaon | ঠাকুরগাঁও
`);

const others = words(`
  Job holder | চাকরিজীবী
  Business | ব্যবসায়ী
  Student | ছাত্র/ছাত্রী
  Freelancer | ফ্রিল্যান্সার
  Retired | অবসরপ্রাপ্ত
  Other | অন্যান্য
`);

export const PASS_TYPES: PassType[] = [
  { id: 'member', label: bi('Member', 'সদস্য'), color: '#2f70b5' },
  { id: 'participant', label: bi('Participant', 'অংশগ্রহণকারী'), color: '#c45c00' },
  { id: 'speaker', label: bi('Speaker', 'বক্তা'), color: '#0b3c6f' },
  { id: 'guest', label: bi('Guest', 'অতিথি'), color: '#7152a2' },
  { id: 'committee', label: bi('Committee', 'কমিটি'), color: '#b3125b' },
  { id: 'volunteer', label: bi('Volunteer', 'স্বেচ্ছাসেবক'), color: '#3cc4b5' },
];

export const FIELDS: Field[] = [
  { key: 'member_id', label: bi('ID', 'আইডি'), list: true },
  { key: 'name', label: bi('Name', 'নাম'), list: true },
  { key: 'name_bn', label: bi('Name in Bangla', 'বাংলায় নাম'), list: false },
  { key: 'department', label: bi('Department', 'বিভাগ'), list: true },
  { key: 'year', label: bi('Passing year', 'পাসের বছর'), list: true },
  { key: 'blood', label: bi('Blood group', 'রক্তের গ্রুপ'), list: true },
  { key: 'district', label: bi('Home district', 'নিজ জেলা'), list: false },
  { key: 'mobile', label: bi('Mobile', 'মোবাইল'), list: true },
  { key: 'email', label: bi('Email', 'ইমেইল'), list: false },
  { key: 'persons', label: bi('Persons', 'মোট জন'), list: true },
  { key: 'paid', label: bi('Paid', 'পরিশোধ'), list: true },
];
/** Details every person has. The committee may rename them but not remove them. */
export const CORE_FIELDS = FIELDS.map(f => f.key);

export const CARD_SIZES: (CardSize & { label: ReturnType<typeof bi> })[] = [
  { id: 'id', w: 54, h: 86, r: 3, label: bi('ID card, 54 × 86 mm', 'আইডি কার্ড, ৫৪ × ৮৬ মিমি') },
  { id: 'badge', w: 70, h: 100, r: 3, label: bi('Event badge, 70 × 100 mm', 'ইভেন্ট ব্যাজ, ৭০ × ১০০ মিমি') },
  { id: 'large', w: 86, h: 124, r: 4, label: bi('Large badge, 86 × 124 mm', 'বড় ব্যাজ, ৮৬ × ১২৪ মিমি') },
  { id: 'a6', w: 105, h: 148, r: 4, label: bi('A6, 105 × 148 mm', 'এ৬, ১০৫ × ১৪৮ মিমি') },
];

export const DEFAULT_SETTINGS: Settings = {
  publicUrl: '',
  org: bi(),
  orgShort: bi(),
  address: bi(),
  email: '',
  site: '',
  logo: null,
  signers: [
    { name: bi(), title: bi('General Secretary', 'সাধারণ সম্পাদক'), file: null },
    { name: bi(), title: bi('President', 'সভাপতি'), file: null },
  ],
  greeting: bi('Dear member, you are cordially invited!', 'প্রিয় সদস্য, আপনাকে আন্তরিক আমন্ত্রণ!'),
  quote: bi(),
  found: bi('If found, please return this card to', 'কার্ডটি পাওয়া গেলে অনুগ্রহ করে ফেরত দিন'),
  passTypes: PASS_TYPES,
  fields: FIELDS,
  departments,
  districts,
  words: others,
};

const shared = (s: Settings) => ({
  org: s.org, orgShort: s.orgShort, address: s.address, email: s.email, site: s.site, logo: s.logo, signers: s.signers,
  greeting: s.greeting, quote: s.quote, found: s.found, passTypes: s.passTypes, fields: s.fields,
});

/** A new, empty event that starts with the organisation's own texts, logo and signatures. */
export const newEvent = (s: Settings): EventData => ({
  ...shared(s),
  title: bi(), type: bi(), date: '', time: '', venue: bi(), fee: 0, contact: '', payment: bi(),
  lang: 'en', size: { id: 'id', w: 54, h: 86, r: 3 }, top: 0, qr: '{{link}}', print: PRINT_DEFAULTS, ...firstPlans(),
});
