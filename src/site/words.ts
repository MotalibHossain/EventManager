// All words of the first page, in both languages. The super admin can replace the headline and the introduction in the settings
// of the website. The name EventManager becomes the name that was chosen there (src/server/site.ts).

const en = {
  title: 'EventManager: event management for clubs and associations',
  about: 'Registration, invitations, programme, budget and ID cards in one system. Free of charge, in English and Bangla, for clubs, alumni associations and institutions.',
  skip: 'Skip to the content', nav: 'Main navigation', menu: 'Menu', language: 'Language',
  features: 'Features', how: 'How it works', uses: 'Event types', questions: 'Questions',
  login: 'Log in', mine: 'My events', create: 'Create event',

  headline: 'Organise every event from one place.',
  lead: 'EventManager brings registration, invitations, programme, budget and ID cards into one system, so your committee always knows who is coming, what it costs and what happens next.',
  start: 'Create your first event', see: 'See how it works', free: 'Free of charge. Available in English and Bangla.', stage: 'A speaker at the EventManager lectern in front of a full hall',

  featuresTitle: 'Everything a committee needs, in one system',
  desks: [
    ['event', 'Event setup', 'Set the name, date, venue and fee. Copy last year’s event, and its programme, budget and card design come along.'],
    ['people', 'Participant records', 'Import your list from Excel or Google Forms. Names, IDs and mobile numbers are checked, and duplicates are flagged.'],
    ['invite', 'Invitations and replies', 'Invite each person by WhatsApp, text message or email. Replies are recorded automatically, so you can plan with real numbers.'],
    ['plan', 'Programme and tasks', 'Build the schedule hour by hour, assign responsibilities and share the programme as a web page, a picture or a message.'],
    ['money', 'Budget and accounts', 'Plan the costs, record fees, sponsors and expenses with their receipts, and see the balance at any time.'],
    ['cards', 'ID cards and entry', 'Print double-sided cards from 44 designs. The QR code verifies each card at the entrance and records attendance.'],
  ] as [string, string, string][],

  howTitle: 'A clear path from planning to final accounts',
  steps: [
    { when: 'Weeks before', title: 'Plan and invite', text: 'Set the date, import the participants and send the invitations. Replies and payments are tracked in the same list.', screen: 'The invitations of an event, with everybody’s reply', phone: 'An invitation on a phone' },
    { when: 'Days before', title: 'Prepare the cards', text: 'Generate every card at once, with photo, name, ID and QR code. Print on A4 with front and back aligned, or export the files for a print shop.', screen: 'All cards of an event, ready to print', phone: 'The programme of the day on a phone' },
    { when: 'On the day', title: 'Welcome your guests', text: 'Your team scans a card with any phone to verify it and record the arrival. Participants follow the programme on their own phones.', screen: 'The list of participants, with everybody who has arrived', phone: 'A card is verified with a phone' },
    { when: 'Afterwards', title: 'Report with confidence', text: 'Income and expenses are totalled automatically. Share the final statement with the committee as a picture or an Excel file.', screen: 'Income and expenses of an event', phone: 'The accounts of an event on a phone' },
  ],

  usesTitle: 'Built for the events you organise',
  uses8: [
    ['batch', 'Reunions', 'Batches, families and guests, with the passing year on the card'], ['gala', 'Annual meetings', 'Members, guests and the statement of accounts for the year'], ['circuit', 'Technology events', 'Separate passes for speakers, participants and volunteers'], ['camp', 'Camps and training', 'A detailed programme for each day of a multi-day event'],
    ['campus', 'Student ID cards', 'Department, ID number and blood group, with a code for verification'], ['mango', 'Picnics and festivals', 'Fees, transport and catering in one cost plan'], ['medal', 'Sports events', 'Badges for players, officials and volunteers'], ['golden', 'Formal dinners', 'Invitation cards that carry the name of each guest'],
  ],

  careTitle: 'Simple to use, and careful with member data',
  care: [
    ['Separate, private accounts', 'Each organisation works in an account of its own. No other organisation can see your members, photos or finances.'],
    ['Minimal public information', 'Scanning a card shows only the name, the event and the pass type. Contact details and payments stay with your team.'],
    ['Full control of your data', 'Download everything in one backup file whenever you like, and restore it when you need it.'],
    ['Deletion on request', 'When the owner closes the account, its events, members, photos and accounts are deleted with it.'],
  ],
  careLink: 'Read the privacy policy',

  askTitle: 'Frequently asked questions',
  askLead: 'What committees usually want to know before their first event.',
  askArt: 'Two people at an information desk help a visitor', askMore: 'Do you have another question?',
  ask: [
    ['What does EventManager cost?', 'Nothing. All features are included free of charge. There is no trial period and no paid plan.'],
    ['Who is it for?', 'Clubs, alumni associations, student groups and institutions that organise events for members or guests. No technical knowledge is required, and a sample event lets you try everything first.'],
    ['Which files can I import?', 'Excel (.xlsx) and CSV files with one row for each person. The responses of a Google Form can be uploaded as they are, and people can also be added by hand.'],
    ['How are the invitations sent?', 'From your own WhatsApp, phone or email. EventManager prepares a personal message for each person, and you press send. Guests reply on a small web page and need no account.'],
    ['Can the cards be printed in Bangla?', 'Yes. Cards can be printed in Bangla, in English or in both languages.'],
    ['What is needed to print the cards?', 'A colour printer, A4 paper and a laminator. Print at 100% and cut along the marks. A print shop can use the same PDF file.'],
    ['Can several people work together?', 'Yes. The owner of the account adds team members in Settings. Everyone has a separate login and works on the same events.'],
    ['What if I forget my password?', 'Choose “Forgot password?” on the login page to request a link for a new one.'],
  ],

  endTitle: 'Your next event starts here.',
  endText: 'Create a free account and set up your first event today.',
  tagline: 'Your event. Your members. One place.',
  footText: 'Event management for clubs, associations and institutions, from the first registration to the final accounts.',
  product: 'Product', account: 'Account', legal: 'Legal', contact: 'Contact',
  signup: 'Create account', forgot: 'Forgot password', privacy: 'Privacy policy', terms: 'Terms of use', rights: 'All rights reserved.', runBy: 'Operated by', top: 'Back to top',
  updated: 'Last updated', contents: 'On this page', whatsapp: 'WhatsApp',
};
export type Words = typeof en;

const bn: Words = {
  title: 'ইভেন্টম্যানেজার: ক্লাব ও সংগঠনের অনুষ্ঠান ব্যবস্থাপনা',
  about: 'নিবন্ধন, আমন্ত্রণ, অনুষ্ঠানসূচি, বাজেট ও আইডি কার্ড এক ব্যবস্থাপনায়। ক্লাব, অ্যালামনাই সংগঠন ও প্রতিষ্ঠানের জন্য বিনামূল্যে, বাংলা ও ইংরেজিতে।',
  skip: 'মূল লেখায় যান', nav: 'প্রধান মেনু', menu: 'মেনু', language: 'ভাষা',
  features: 'সুবিধাসমূহ', how: 'যেভাবে কাজ করে', uses: 'অনুষ্ঠানের ধরন', questions: 'জিজ্ঞাসা',
  login: 'লগ ইন', mine: 'আমার অনুষ্ঠান', create: 'অনুষ্ঠান তৈরি করুন',

  headline: 'পুরো অনুষ্ঠান সামলান এক জায়গা থেকেই।',
  lead: 'নিবন্ধন, আমন্ত্রণ, অনুষ্ঠানসূচি, বাজেট ও আইডি কার্ড, সবই এক ব্যবস্থাপনায়। কে আসছেন, কত খরচ হচ্ছে আর এরপর কী করণীয়, কমিটি সব সময় জানে।',
  start: 'প্রথম অনুষ্ঠান তৈরি করুন', see: 'কীভাবে কাজ করে দেখুন', free: 'সম্পূর্ণ বিনামূল্যে। বাংলা ও ইংরেজিতে।', stage: 'ভরা হলরুমের সামনে মঞ্চের ডেস্কে একজন বক্তা',

  featuresTitle: 'কমিটির যা যা প্রয়োজন, সব এক ব্যবস্থায়',
  desks: [
    ['event', 'অনুষ্ঠান প্রস্তুতি', 'নাম, তারিখ, স্থান ও ফি নির্ধারণ করুন। গত বছরের অনুষ্ঠান কপি করলে সূচি, বাজেট ও কার্ডের নকশাও সঙ্গে আসে।'],
    ['people', 'অংশগ্রহণকারীর তথ্য', 'এক্সেল বা গুগল ফর্ম থেকে তালিকা আনুন। নাম, আইডি ও মোবাইল নম্বর যাচাই হয়, একই ব্যক্তি দুবার থাকলে চিহ্নিত হয়।'],
    ['invite', 'আমন্ত্রণ ও উত্তর', 'হোয়াটসঅ্যাপ, এসএমএস বা ইমেইলে প্রত্যেককে আমন্ত্রণ জানান। উত্তর স্বয়ংক্রিয়ভাবে জমা হয়, তাই সঠিক সংখ্যা ধরে পরিকল্পনা করা যায়।'],
    ['plan', 'সূচি ও দায়িত্ব', 'ঘণ্টা ধরে অনুষ্ঠানসূচি সাজান, দায়িত্ব ভাগ করে দিন এবং ওয়েব পাতা, ছবি বা বার্তা হিসেবে সবাইকে জানান।'],
    ['money', 'বাজেট ও হিসাব', 'খরচের পরিকল্পনা করুন, ফি, স্পনসর ও ব্যয় রসিদসহ লিখে রাখুন এবং যেকোনো সময় স্থিতি দেখুন।'],
    ['cards', 'আইডি কার্ড ও প্রবেশ', '৪৪টি নকশা থেকে দুই পিঠের কার্ড ছাপুন। প্রবেশপথে কিউআর কোডে কার্ড যাচাই হয় এবং উপস্থিতি নথিভুক্ত হয়।'],
  ],

  howTitle: 'পরিকল্পনা থেকে চূড়ান্ত হিসাব, ধাপে ধাপে',
  steps: [
    { when: 'কয়েক সপ্তাহ আগে', title: 'পরিকল্পনা ও আমন্ত্রণ', text: 'তারিখ ঠিক করুন, অংশগ্রহণকারীদের তালিকা আনুন এবং আমন্ত্রণ পাঠান। উত্তর ও ফি একই তালিকায় দেখা যায়।', screen: 'একটি অনুষ্ঠানের আমন্ত্রণ, সবার উত্তরসহ', phone: 'ফোনে একটি আমন্ত্রণ' },
    { when: 'কয়েক দিন আগে', title: 'কার্ড প্রস্তুত করুন', text: 'ছবি, নাম, আইডি ও কিউআর কোডসহ সব কার্ড একসঙ্গে তৈরি হয়। দুই পিঠ মিলিয়ে এ৪ কাগজে ছাপুন, অথবা প্রেসের জন্য ফাইল নিন।', screen: 'একটি অনুষ্ঠানের সব কার্ড, ছাপার জন্য প্রস্তুত', phone: 'ফোনে দিনের অনুষ্ঠানসূচি' },
    { when: 'অনুষ্ঠানের দিন', title: 'অতিথিদের স্বাগত জানান', text: 'আপনার দল যেকোনো ফোনে কার্ড স্ক্যান করে যাচাই ও উপস্থিতি নিশ্চিত করে। অংশগ্রহণকারীরা নিজের ফোনেই অনুষ্ঠানসূচি দেখেন।', screen: 'অংশগ্রহণকারীদের তালিকা, যাঁরা উপস্থিত হয়েছেন তাঁদেরসহ', phone: 'ফোনে কার্ড যাচাই' },
    { when: 'অনুষ্ঠানের পরে', title: 'নির্ভুল হিসাব দিন', text: 'আয় ও ব্যয়ের যোগফল স্বয়ংক্রিয়ভাবে হয়। চূড়ান্ত হিসাব ছবি বা এক্সেল ফাইল হিসেবে কমিটিকে পাঠান।', screen: 'একটি অনুষ্ঠানের আয় ও ব্যয়', phone: 'ফোনে অনুষ্ঠানের হিসাব' },
  ],

  usesTitle: 'আপনার যেকোনো আয়োজনের জন্য',
  uses8: [
    ['batch', 'পুনর্মিলনী', 'ব্যাচ, পরিবার ও অতিথি, কার্ডে পাসের বছরসহ'], ['gala', 'বার্ষিক সভা', 'সদস্য, অতিথি ও বছরের হিসাব বিবরণী'], ['circuit', 'প্রযুক্তি অনুষ্ঠান', 'বক্তা, অংশগ্রহণকারী ও স্বেচ্ছাসেবকের আলাদা পাস'], ['camp', 'ক্যাম্প ও প্রশিক্ষণ', 'একাধিক দিনের আয়োজনে প্রতিদিনের বিস্তারিত সূচি'],
    ['campus', 'স্টুডেন্ট আইডি কার্ড', 'বিভাগ, আইডি নম্বর ও রক্তের গ্রুপ, সঙ্গে যাচাইয়ের কোড'], ['mango', 'পিকনিক ও উৎসব', 'ফি, পরিবহন ও খাবার এক খরচ পরিকল্পনায়'], ['medal', 'ক্রীড়া অনুষ্ঠান', 'খেলোয়াড়, কর্মকর্তা ও স্বেচ্ছাসেবকের ব্যাজ'], ['golden', 'আনুষ্ঠানিক ভোজ', 'প্রত্যেক অতিথির নামসহ আমন্ত্রণপত্র'],
  ],

  careTitle: 'ব্যবহারে সহজ, সদস্যদের তথ্যে যত্নশীল',
  care: [
    ['প্রতিটি সংগঠনের আলাদা অ্যাকাউন্ট', 'প্রতিটি সংগঠন নিজস্ব অ্যাকাউন্টে কাজ করে। অন্য কোনো সংগঠন আপনার সদস্য, ছবি বা হিসাব দেখতে পারে না।'],
    ['প্রকাশ্যে ন্যূনতম তথ্য', 'কার্ড স্ক্যান করলে শুধু নাম, অনুষ্ঠান ও পাসের ধরন দেখা যায়। যোগাযোগের তথ্য ও টাকার হিসাব থাকে আপনার দলের কাছে।'],
    ['তথ্যের পূর্ণ নিয়ন্ত্রণ', 'যখন প্রয়োজন সব তথ্য এক ব্যাকআপ ফাইলে নামিয়ে রাখুন, দরকার হলে ফিরিয়ে আনুন।'],
    ['চাইলেই মুছে ফেলা যায়', 'মালিক অ্যাকাউন্ট বন্ধ করলে তার অনুষ্ঠান, সদস্য, ছবি ও লগ ইনগুলোও মুছে যায়।'],
  ],
  careLink: 'গোপনীয়তা নীতি পড়ুন',

  askTitle: 'সচরাচর জিজ্ঞাসা',
  askLead: 'প্রথম অনুষ্ঠানের আগে কমিটি সাধারণত যা জানতে চায়।',
  askArt: 'তথ্যকেন্দ্রে দুজন একজন দর্শনার্থীকে সাহায্য করছেন', askMore: 'আরও কিছু জানতে চান?',
  ask: [
    ['ব্যবহারের খরচ কত?', 'কোনো খরচ নেই। সব সুবিধা বিনামূল্যে, কোনো ট্রায়ালের মেয়াদ বা পেইড প্ল্যান নেই।'],
    ['এটি কাদের জন্য?', 'ক্লাব, অ্যালামনাই সংগঠন, শিক্ষার্থীদের সংগঠন ও প্রতিষ্ঠান, যারা সদস্য বা অতিথিদের জন্য অনুষ্ঠান আয়োজন করে। কোনো কারিগরি জ্ঞান লাগে না, আর নমুনা অনুষ্ঠানে আগে সবকিছু দেখে নেওয়া যায়।'],
    ['কোন ধরনের ফাইল আপলোড করা যায়?', 'এক্সেল (.xlsx) ও CSV ফাইল, প্রতিজনের জন্য এক সারি। গুগল ফর্মের উত্তর যেমন আছে তেমনই আপলোড করা যায়, চাইলে হাতেও নাম যোগ করা যায়।'],
    ['আমন্ত্রণ কীভাবে পাঠানো হয়?', 'আপনার নিজের হোয়াটসঅ্যাপ, ফোন বা ইমেইল থেকে। প্রত্যেকের জন্য আলাদা বার্তা প্রস্তুত থাকে, আপনি শুধু পাঠিয়ে দেন। অতিথিরা একটি ছোট পাতায় উত্তর দেন, অ্যাকাউন্ট লাগে না।'],
    ['কার্ড কি বাংলায় ছাপা যায়?', 'হ্যাঁ। কার্ড বাংলায়, ইংরেজিতে বা দুই ভাষায় ছাপা যায়।'],
    ['কার্ড ছাপতে কী কী লাগে?', 'রঙিন প্রিন্টার, এ৪ কাগজ ও লেমিনেটর। ১০০% মাপে ছেপে দাগ ধরে কাটুন। একই PDF ফাইল প্রেসেও দেওয়া যায়।'],
    ['কয়েকজন মিলে কাজ করা যায়?', 'হ্যাঁ। অ্যাকাউন্টের মালিক সেটিংস থেকে দলের সদস্য যোগ করেন। প্রত্যেকের আলাদা লগ ইন থাকে, সবাই একই অনুষ্ঠানে কাজ করেন।'],
    ['পাসওয়ার্ড ভুলে গেলে কী করব?', 'লগ ইন পাতায় “পাসওয়ার্ড ভুলে গেছেন?” বেছে নিয়ে নতুন পাসওয়ার্ডের লিংক চেয়ে নিন।'],
  ],

  endTitle: 'আপনার পরবর্তী অনুষ্ঠান শুরু হোক এখান থেকেই।',
  endText: 'বিনামূল্যে অ্যাকাউন্ট খুলে আজই প্রথম অনুষ্ঠান তৈরি করুন।',
  tagline: 'ইভেন্ট ও সদস্য এক জায়গায়',
  footText: 'ক্লাব, সংগঠন ও প্রতিষ্ঠানের অনুষ্ঠান ব্যবস্থাপনা, প্রথম নিবন্ধন থেকে চূড়ান্ত হিসাব পর্যন্ত।',
  product: 'পরিচিতি', account: 'অ্যাকাউন্ট', legal: 'নীতিমালা', contact: 'যোগাযোগ',
  signup: 'অ্যাকাউন্ট খুলুন', forgot: 'পাসওয়ার্ড ভুলে গেছেন', privacy: 'গোপনীয়তা নীতি', terms: 'ব্যবহারের শর্তাবলি', rights: 'সর্বস্বত্ব সংরক্ষিত।', runBy: 'পরিচালনায়', top: 'উপরে ফিরুন',
  updated: 'সর্বশেষ হালনাগাদ', contents: 'এই পাতায়', whatsapp: 'হোয়াটসঅ্যাপ',
};
export const WORDS = { en, bn };
