import { emptyDesign, item } from './form';
import { bi } from './text';
import type { FormDesign, FormItem, FormKind } from './types';

// Finished forms to start from. Everything in them can be changed afterwards.

type Template = { id: string; name: ReturnType<typeof bi>; about: ReturnType<typeof bi>; design: FormDesign };
const list = (...o: [string, string][]) => o.map(([en, bn]) => bi(en, bn));
const own = (key: string, kind: FormKind, en: string, bn: string, more: Partial<FormItem> = {}) => item(key, { kind, label: bi(en, bn), ...more });
const must = (key: string) => item(key, { must: true });
const who = () => [item('name'), item('mobile')];
const SHIRT = () => own('shirt_size', 'choice', 'T-shirt size', 'টি-শার্টের মাপ', { options: list(['S', 'এস'], ['M', 'এম'], ['L', 'এল'], ['XL', 'এক্সএল'], ['XXL', 'ডাবল এক্সএল']) });
const FOOD = () => own('food', 'choice', 'Food', 'খাবার', { options: list(['Everything', 'সব খাই'], ['Vegetarian', 'নিরামিষ'], ['No beef', 'গরুর মাংস ছাড়া']) });
const URGENT = () => own('emergency', 'text', 'Emergency contact', 'জরুরি যোগাযোগ', { hint: bi('Name and mobile of a relative', 'একজন আত্মীয়ের নাম ও মোবাইল') });

export const TEMPLATES: Template[] = [
  { id: 'short', name: bi('Short form', 'সংক্ষিপ্ত ফর্ম'), about: bi('Name, mobile and number of persons', 'নাম, মোবাইল ও মোট জন'), design: emptyDesign([...who(), item('persons')]) },
  {
    id: 'reunion', name: bi('Reunion', 'পুনর্মিলনী'), about: bi('Department, passing year, T-shirt and guests', 'বিভাগ, পাসের বছর, টি-শার্ট ও অতিথি'),
    design: { ...emptyDesign([...who(), must('department'), must('year'), item('blood'), item('persons'), SHIRT(), own('memory', 'long', 'A memory to share', 'একটি স্মৃতি লিখুন')]), color: '#0f766e', intro: bi('Meet your old friends again. Please register so that we can prepare for everybody.', 'পুরোনো বন্ধুদের সঙ্গে আবার দেখা হোক। সবার জন্য প্রস্তুতি নিতে অনুগ্রহ করে নিবন্ধন করুন।'), thanks: bi('Thank you! See you at the reunion.', 'ধন্যবাদ! পুনর্মিলনীতে দেখা হবে।') },
  },
  {
    id: 'meeting', name: bi('Meeting of members', 'সদস্য সভা'), about: bi('Member ID, email and a question for the committee', 'সদস্য আইডি, ইমেইল ও কমিটির কাছে প্রশ্ন'),
    design: { ...emptyDesign([...who(), must('member_id'), item('department'), item('email'), own('question', 'long', 'Question or proposal for the meeting', 'সভার জন্য প্রশ্ন বা প্রস্তাব')]), color: '#334155', intro: bi('Please let us know that you are coming.', 'আপনার উপস্থিতি আমাদের জানান।') },
  },
  {
    id: 'training', name: bi('Workshop or training', 'কর্মশালা বা প্রশিক্ষণ'), about: bi('Email, workplace, experience and topics', 'ইমেইল, প্রতিষ্ঠান, অভিজ্ঞতা ও বিষয়'),
    design: { ...emptyDesign([...who(), must('email'), own('workplace', 'text', 'Institute or company', 'প্রতিষ্ঠান বা কোম্পানি'), own('experience', 'choice', 'Your experience', 'আপনার অভিজ্ঞতা', { must: true, options: list(['Beginner', 'নতুন'], ['Some experience', 'কিছু অভিজ্ঞতা আছে'], ['Experienced', 'অভিজ্ঞ']) }), own('laptop', 'choice', 'Will you bring a laptop?', 'ল্যাপটপ আনবেন কি?', { options: list(['Yes', 'হ্যাঁ'], ['No', 'না']) }), own('expects', 'long', 'What would you like to learn?', 'কী শিখতে চান?')]), color: '#3730a3', button: bi('Book my seat', 'আসন নিশ্চিত করুন'), check: true, thanks: bi('Thank you. Your request has been received.', 'ধন্যবাদ। আপনার আবেদন পাওয়া গেছে।'), after: bi('Seats are limited. We will contact you to confirm yours.', 'আসন সীমিত। আপনার আসন নিশ্চিত করতে আমরা যোগাযোগ করব।') },
  },
  {
    id: 'picnic', name: bi('Picnic or tour', 'পিকনিক বা ভ্রমণ'), about: bi('Persons, food, pick-up point and emergency contact', 'মোট জন, খাবার, ওঠার জায়গা ও জরুরি যোগাযোগ'),
    design: { ...emptyDesign([...who(), item('persons'), FOOD(), own('pickup', 'text', 'Where will you get on the bus?', 'বাসে কোথা থেকে উঠবেন?'), URGENT(), own('rules_ok', 'tick', 'I will follow the instructions of the organisers', 'আমি আয়োজকদের নির্দেশনা মেনে চলব', { must: true })]), color: '#166534', button: bi('Join the trip', 'ভ্রমণে যোগ দিন') },
  },
  {
    id: 'contest', name: bi('Sports or contest', 'খেলা বা প্রতিযোগিতা'), about: bi('Events to enter, team, date of birth and rules', 'বিভাগ, দল, জন্মতারিখ ও নিয়ম'),
    design: { ...emptyDesign([...who(), own('games', 'many', 'What will you take part in?', 'কোন কোন বিভাগে অংশ নেবেন?', { must: true, options: list(['Cricket', 'ক্রিকেট'], ['Football', 'ফুটবল'], ['Badminton', 'ব্যাডমিন্টন'], ['Quiz', 'কুইজ']) }), own('team', 'text', 'Team name', 'দলের নাম'), own('born', 'date', 'Date of birth', 'জন্মতারিখ'), SHIRT(), URGENT(), own('rules_ok', 'tick', 'I have read the rules and accept them', 'আমি নিয়মগুলো পড়েছি এবং মেনে নিচ্ছি', { must: true })]), color: '#9f1239' },
  },
  {
    id: 'volunteer', name: bi('Volunteers', 'স্বেচ্ছাসেবক'), about: bi('Skills, free time and T-shirt', 'দক্ষতা, সময় ও টি-শার্ট'),
    design: { ...emptyDesign([...who(), item('department'), item('blood'), own('helps_with', 'many', 'Where would you like to help?', 'কোথায় সাহায্য করতে চান?', { must: true, options: list(['Registration desk', 'নিবন্ধন ডেস্ক'], ['Food', 'খাবার'], ['Stage', 'মঞ্চ'], ['Photography', 'ছবি তোলা'], ['Anywhere', 'যেকোনো জায়গায়']) }), SHIRT()]), color: '#6b21a8', button: bi('I want to help', 'আমি সাহায্য করতে চাই'), check: true },
  },
  { id: 'blank', name: bi('Empty form', 'খালি ফর্ম'), about: bi('Only name and mobile. Add the rest yourself.', 'শুধু নাম ও মোবাইল। বাকিটা নিজে যোগ করুন।'), design: emptyDesign() },
];
