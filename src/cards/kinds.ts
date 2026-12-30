import type { Bi } from './types';

/**
 * Kinds of event, for sorting the card designs. Nobody has to choose one: it is read from the words in the name of an event,
 * and only decides which designs are offered first. The type that people read is a text of their own, in the event details.
 */
export type Kind = { id: string; label: Bi; /** A ready name, offered while a new event is being named. */ title: Bi; words: RegExp; designs: string[] };
export const KINDS: Kind[] = [
  { id: 'meeting', label: { en: 'Yearly meeting', bn: 'বার্ষিক সভা' }, title: { en: 'Yearly Meeting', bn: 'বার্ষিক সভা' }, words: /meeting|\bagm\b|conference|seminar|iftar|lunch|dinner|সভা|সম্মেলন|সেমিনার|ইফতার|ভোজ/, designs: ['desk', 'arc', 'gala', 'table', 'invitation', 'ticket', 'bigname', 'inksaver', 'golden', 'dawat', 'bigcircle', 'orbit'] },
  { id: 'reunion', label: { en: 'Reunion', bn: 'পুনর্মিলনী' }, title: { en: 'Reunion', bn: 'পুনর্মিলনী' }, words: /reunion|alumni|\bbatch\b|get.?together|পুনর্মিলনী|মিলনমেলা|ব্যাচ/, designs: ['batch', 'desk', 'album', 'portrait', 'alpona', 'padma', 'party', 'orbit', 'jamdani'] },
  { id: 'rover', label: { en: 'Rover camp', bn: 'রোভার ক্যাম্প' }, title: { en: 'Rover Camp', bn: 'রোভার ক্যাম্প' }, words: /rover|scout|\bcamp|\bmoot\b|\bhik(e|ing)\b|রোভার|স্কাউট|ক্যাম্প|মুট|হাইক/, designs: ['camp', 'trail', 'badge', 'gate', 'scarf', 'member', 'medal'] },
  { id: 'tech', label: { en: 'Tech event', bn: 'প্রযুক্তি অনুষ্ঠান' }, title: { en: 'Tech Event', bn: 'প্রযুক্তি অনুষ্ঠান' }, words: /\btech|hackathon|program?ming|\bcod(e|ing)\b|robot|computer|\bict\b|প্রযুক্তি|হ্যাকাথন|প্রোগ্রামিং|রোবট|কম্পিউটার/, designs: ['circuit', 'code', 'robot', 'pixel', 'bigname', 'bigcircle', 'slant'] },
  { id: 'student', label: { en: 'Student ID', bn: 'স্টুডেন্ট আইডি' }, title: { en: 'Student ID Cards', bn: 'স্টুডেন্ট আইডি কার্ড' }, words: /\bid\b|identity|student|membership|আইডি|পরিচয়পত্র|স্টুডেন্ট|শিক্ষার্থী/, designs: ['campus', 'campuswide', 'number', 'wave', 'wallet', 'portrait', 'inksaver', 'member', 'slant', 'greenleaf'] },
  { id: 'poly', label: { en: 'Polytechnic', bn: 'পলিটেকনিক' }, title: { en: 'Polytechnic Event', bn: 'পলিটেকনিক অনুষ্ঠান' }, words: /polytechnic|engineer|workshop|sports|diploma|পলিটেকনিক|প্রকৌশল|কর্মশালা|ক্রীড়া|ডিপ্লোমা/, designs: ['blueprint', 'workshop', 'gears', 'circuit', 'swoosh', 'medal', 'slant'] },
  { id: 'festival', label: { en: 'Picnic, festival', bn: 'পিকনিক, উৎসব' }, title: { en: 'Picnic', bn: 'পিকনিক' }, words: /picnic|festival|\btour\b|boishakh|\beid\b|পিকনিক|বনভোজন|উৎসব|বৈশাখ|ঈদ|ভ্রমণ/, designs: ['mango', 'padma', 'alpona', 'ticket', 'stage', 'party', 'shapla', 'jamdani'] },
];
/** Two more ways to look through the designs in the gallery. */
export const SORTS: Pick<Kind, 'id' | 'label' | 'designs'>[] = [
  { id: 'badge', label: { en: 'Event badges', bn: 'ইভেন্ট ব্যাজ' }, designs: ['desk', 'orbit', 'stage', 'bigcircle', 'party', 'jamdani', 'swoosh', 'greenleaf', 'medal', 'shapla', 'slant', 'member'] },
  { id: 'invite', label: { en: 'Invitations', bn: 'দাওয়াতপত্র' }, designs: ['golden', 'dawat', 'invitation', 'gala'] },
];
export const kindOf = (id?: string) => KINDS.find(k => k.id === id);

// The narrowest first: "Rover Reunion at Rajshahi Polytechnic" is a reunion.
const ORDER = ['student', 'reunion', 'festival', 'tech', 'rover', 'meeting', 'poly'];
/** The kind an event seems to be, from its name. */
export const kindFor = (name: Bi) => { const s = `${name.en} ${name.bn}`.normalize('NFC').toLowerCase(); return ORDER.map(kindOf).find(k => k!.words.test(s)); };
