// The privacy policy and the terms of use, in both languages. They describe what this website really does: whoever changes how
// data is kept (src/server) has to change them too. {owner}, {email} … are filled in from the settings of the website.

/** A text, a list, or a table with its headings in the first row. A text may begin with "if owner:" or "unless owner:". */
export type Block = string | { list: string[] } | { table: string[][] };
export type Policy = { title: string; lead: string; parts: { id: string; title: string; body: Block[] }[] };
type Both = Record<'en' | 'bn', Policy>;

export const PRIVACY: Both = {
  en: {
    title: 'Privacy policy',
    lead: 'This policy explains which personal data EventManager processes, why, for how long, who can see it and which rights you have.',
    parts: [
      { id: 'summary', title: 'Summary', body: [{ list: [
        'We process only the data that is needed to run an account and to organise an event.',
        'Each organisation sees only its own members, photos and accounts.',
        'We do not sell personal data, show advertising or use tracking or analytics services.',
        'You can ask for access to your data, for a correction or for its deletion at any time.',
      ] }] },
      { id: 'responsible', title: 'Who is responsible', body: [
        'if owner:EventManager is operated by {owner} (“we”). We are responsible for the data of the people who hold an account.',
        'unless owner:EventManager is operated by the administrator of this website (“we”). We are responsible for the data of the people who hold an account.',
        'The organisation that prepares an event (“the organiser”) decides which data about its members and guests is collected and for what purpose. The organiser is responsible for that data. We store and process it on the organiser’s behalf only.',
        'If you received an invitation or an ID card, please contact the organiser first. We help the organiser to answer your request.',
      ] },
      { id: 'data', title: 'Data we process', body: [{ table: [
        ['Who', 'Data', 'Purpose'],
        ['Account holders', 'Name, email address, organisation, role, and the dates of sign-up and last use. The password is stored only as a salted hash and cannot be read by anyone.', 'To provide the account and keep it secure'],
        ['Members and guests of an event', 'What the organiser enters, or what you write in the registration form of an event: usually name, ID number, mobile number, email, department, passing year, blood group, home district, number of persons, fee paid and photo. Also the reply to an invitation and the time of arrival.', 'To invite people, print ID cards, manage fees and check entry'],
        ['Organisation and event', 'Programme, tasks, budget, income, expenses, receipts, logo, and the names and signatures of signatories.', 'To plan and document the event'],
        ['Visitors and security', 'After a failed login or a similar request: the email address used and a shortened, salted fingerprint of the internet address.', 'To stop attempts to guess passwords'],
      ] }, 'Blood group is health information and is optional. Organisers should ask for it only when the event needs it, for example at a camp.'] },
      { id: 'basis', title: 'Legal basis', body: [
        'We process account data because it is necessary to provide the service you asked for. We process security data because we have to protect the accounts.',
        'The organiser needs a valid basis, normally your consent, before entering your data. You may withdraw your consent at any time by telling the organiser.',
      ] },
      { id: 'cookies', title: 'Cookies', body: ['EventManager sets only the cookies it needs to work. There are no advertising or analytics cookies.', { table: [
        ['Cookie', 'Purpose', 'Kept for'],
        ['__Host-em', 'Keeps you logged in. It cannot be read by programs on the page.', '30 days, renewed while you use the website'],
        ['em_in', 'Shows “My events” instead of “Log in” on the home page.', '30 days, renewed when you log in'],
        ['lang', 'Remembers the language you chose.', '1 year'],
      ] }] },
      { id: 'recipients', title: 'Who receives data', body: [
        { list: [
          'Cloudflare, Inc. hosts the website and its database and processes the data on our behalf. The data is encrypted in transit and at rest.',
          'If the website sends emails, for example a link for a new password, the email service in use (Google Gmail, Brevo or Resend) receives the name and address of the recipient and the message.',
          'When an organiser sends an invitation or a reminder by WhatsApp, text message or email, it leaves from the organiser’s own account with that service, under that service’s terms.',
          'Links in invitations, forms and QR codes may be shortened with the free service is.gd. It learns the address behind the link, which holds the name of the organisation and a random code, but no name or number of a person. When you open such a link, is.gd receives your internet address and passes you on.',
          'A “Map” button opens Google Maps. Google receives data only when you press it.',
        ] },
        'We disclose data to authorities only when the law requires it.',
      ] },
      { id: 'visible', title: 'What other people can see', body: [{ list: [
        'Scanning the QR code of a card shows the name, the event, its date and the pass type. All other details are shown only to the organiser’s team after login.',
        'The page of a personal invitation shows your name, the event, a contact number of the organiser if one is given, and your reply. Please do not pass this link on.',
        'The registration form of an event, if the organiser opens it, shows the event, the fee and how to pay. It never shows who has registered.',
        'The public programme of an event, if the organiser opens it, contains no list of members.',
        'Photos of members are shown only to the organiser’s team, and on the cards that the team prints or shares.',
        'The administrator of the website sees the accounts, and the number of events and people in each. The administration pages show no member lists.',
      ] }] },
      { id: 'location', title: 'Where data is stored', body: ['The database is hosted by Cloudflare, normally in the Asia-Pacific region and therefore outside Bangladesh. Cloudflare operates a worldwide network, so data may pass through other countries while a page is being loaded.'] },
      { id: 'retention', title: 'How long data is kept', body: [{ table: [
        ['Data', 'Kept until'],
        ['Account and organisation', 'The account is closed. When the only owner closes it, all data of the organisation is deleted at the same time.'],
        ['Events, people and payments removed by the organiser', '60 days after removal, so that a mistake can be undone. Pictures that are no longer used are deleted in the clean-up after that.'],
        ['Login sessions', 'You log out, or 30 days without use'],
        ['Links sent by email', 'Used, or 1 hour (new password) and 7 days (email confirmation)'],
        ['Records of failed logins', 'The nightly clean-up, at most about 2 days'],
        ['Recovery copies and technical logs at Cloudflare', 'Up to 30 days, depending on the plan in use'],
      ] }, 'Backup files that an organiser has downloaded are kept by the organiser.'] },
      { id: 'security', title: 'Security', body: [
        'Connections are encrypted. Passwords are converted into a salted hash and are never stored in readable form. Every request is limited to the organisation of the person who is logged in, and repeated wrong passwords are blocked.',
        'No system is completely secure. If a breach is likely to cause you significant harm, we will inform the people and authorities concerned as the law requires.',
      ] },
      { id: 'children', title: 'Children', body: ['Accounts are intended for adults. An organiser who enters data about a person under 18 needs the consent of a parent or legal guardian.'] },
      { id: 'rights', title: 'Your rights', body: [
        'You may ask for access to your data, for a copy of it, for the correction of errors, for its deletion, and you may withdraw your consent.',
        { list: [
          'Members and guests: please write to the organiser of the event.',
          'Account holders: change your name and password, or close your account, under “My account”. Owners can download all data under Settings, “Backup”.',
          'if reach:For any other request, use the contact details at the end of this page.',
        ] },
        'In Bangladesh, the Personal Data Protection Act 2026 governs these rights. If you are not satisfied with our answer, you may contact the authority responsible for data protection.',
      ] },
      { id: 'changes', title: 'Changes and contact', body: [
        'We update this policy when the website or the law changes. The date at the top shows the current version.',
        'if owner:Responsible: {owner}', 'if address:Address: {address}', 'if email:Email: {email}', 'if phone:Phone: {phone}', 'if whatsapp:WhatsApp: {whatsapp}',
        'unless reach:Please contact the administrator who gave you access to this website, or the organiser of your event.',
        'if more:{more}',
      ] },
    ],
  },
  bn: {
    title: 'গোপনীয়তা নীতি',
    lead: 'ইভেন্টম্যানেজার কোন ব্যক্তিগত তথ্য, কেন ও কত দিন ব্যবহার করে, কে তা দেখতে পারেন এবং আপনার কী কী অধিকার আছে, এই নীতিতে তা ব্যাখ্যা করা হয়েছে।',
    parts: [
      { id: 'summary', title: 'সারসংক্ষেপ', body: [{ list: [
        'অ্যাকাউন্ট চালানো ও অনুষ্ঠান আয়োজনের জন্য যতটুকু প্রয়োজন, শুধু ততটুকু তথ্য ব্যবহার করা হয়।',
        'প্রতিটি সংগঠন শুধু নিজের সদস্য, ছবি ও হিসাব দেখতে পারে।',
        'আমরা ব্যক্তিগত তথ্য বিক্রি করি না, বিজ্ঞাপন দেখাই না এবং কোনো ট্র্যাকিং বা অ্যানালিটিকস সেবা ব্যবহার করি না।',
        'যেকোনো সময় নিজের তথ্য দেখতে, সংশোধন করতে বা মুছে ফেলতে অনুরোধ করতে পারেন।',
      ] }] },
      { id: 'responsible', title: 'কে দায়বদ্ধ', body: [
        'if owner:ইভেন্টম্যানেজার পরিচালনা করে {owner} (“আমরা”)। যাঁদের অ্যাকাউন্ট আছে, তাঁদের তথ্যের জন্য আমরা দায়বদ্ধ।',
        'unless owner:ইভেন্টম্যানেজার পরিচালনা করেন এই ওয়েবসাইটের প্রশাসক (“আমরা”)। যাঁদের অ্যাকাউন্ট আছে, তাঁদের তথ্যের জন্য আমরা দায়বদ্ধ।',
        'সদস্য ও অতিথিদের কোন তথ্য, কী উদ্দেশ্যে নেওয়া হবে তা ঠিক করে অনুষ্ঠানের আয়োজক সংগঠন (“আয়োজক”)। সেই তথ্যের জন্য আয়োজক দায়বদ্ধ। আমরা কেবল আয়োজকের পক্ষে তা সংরক্ষণ ও প্রক্রিয়াকরণ করি।',
        'আপনি আমন্ত্রণ বা আইডি কার্ড পেয়ে থাকলে আগে আয়োজকের সঙ্গে যোগাযোগ করুন। আপনার অনুরোধের উত্তর দিতে আমরা আয়োজককে সহায়তা করি।',
      ] },
      { id: 'data', title: 'যেসব তথ্য ব্যবহার করা হয়', body: [{ table: [
        ['কার', 'তথ্য', 'উদ্দেশ্য'],
        ['অ্যাকাউন্টধারী', 'নাম, ইমেইল ঠিকানা, সংগঠন, ভূমিকা এবং অ্যাকাউন্ট খোলা ও সর্বশেষ ব্যবহারের তারিখ। পাসওয়ার্ড কেবল সুরক্ষিত হ্যাশ হিসেবে থাকে, কেউ তা পড়তে পারে না।', 'অ্যাকাউন্টের সেবা দেওয়া ও সুরক্ষিত রাখা'],
        ['অনুষ্ঠানের সদস্য ও অতিথি', 'আয়োজক যা লেখেন, অথবা অনুষ্ঠানের নিবন্ধন ফর্মে আপনি যা লেখেন: সাধারণত নাম, আইডি নম্বর, মোবাইল নম্বর, ইমেইল, বিভাগ, পাসের বছর, রক্তের গ্রুপ, নিজ জেলা, মোট জন, পরিশোধিত ফি ও ছবি। এ ছাড়া আমন্ত্রণের উত্তর ও উপস্থিতির সময়।', 'আমন্ত্রণ জানানো, আইডি কার্ড ছাপা, ফি ব্যবস্থাপনা ও প্রবেশ যাচাই'],
        ['সংগঠন ও অনুষ্ঠান', 'সূচি, করণীয়, বাজেট, আয়, ব্যয়, রসিদ, লোগো এবং স্বাক্ষরকারীদের নাম ও স্বাক্ষর।', 'অনুষ্ঠানের পরিকল্পনা ও হিসাব রাখা'],
        ['দর্শনার্থী ও নিরাপত্তা', 'লগ ইন ব্যর্থ হলে বা এ ধরনের অনুরোধে: ব্যবহৃত ইমেইল ঠিকানা এবং ইন্টারনেট ঠিকানার একটি সংক্ষিপ্ত, সুরক্ষিত ছাপ।', 'পাসওয়ার্ড অনুমানের চেষ্টা ঠেকানো'],
      ] }, 'রক্তের গ্রুপ স্বাস্থ্যসংক্রান্ত তথ্য এবং এটি দেওয়া ঐচ্ছিক। ক্যাম্পের মতো প্রয়োজন থাকলেই কেবল আয়োজকদের এটি চাওয়া উচিত।'] },
      { id: 'basis', title: 'আইনি ভিত্তি', body: [
        'আপনার চাওয়া সেবা দিতে প্রয়োজন বলেই আমরা অ্যাকাউন্টের তথ্য ব্যবহার করি। অ্যাকাউন্ট সুরক্ষিত রাখতে নিরাপত্তার তথ্য ব্যবহার করি।',
        'আপনার তথ্য যোগ করার আগে আয়োজকের একটি বৈধ ভিত্তি, সাধারণত আপনার সম্মতি, থাকতে হবে। আয়োজককে জানিয়ে যেকোনো সময় সম্মতি প্রত্যাহার করতে পারেন।',
      ] },
      { id: 'cookies', title: 'কুকি', body: ['কেবল কাজের জন্য প্রয়োজনীয় কুকি ব্যবহার করা হয়। বিজ্ঞাপন বা অ্যানালিটিকসের কোনো কুকি নেই।', { table: [
        ['কুকি', 'উদ্দেশ্য', 'মেয়াদ'],
        ['__Host-em', 'আপনাকে লগ ইন রাখে। পাতার কোনো প্রোগ্রাম এটি পড়তে পারে না।', '৩০ দিন, ব্যবহার করলে নবায়ন হয়'],
        ['em_in', 'প্রথম পাতায় “লগ ইন”-এর বদলে “আমার অনুষ্ঠান” দেখায়।', '৩০ দিন, লগ ইন করলে নবায়ন হয়'],
        ['lang', 'আপনার বেছে নেওয়া ভাষা মনে রাখে।', '১ বছর'],
      ] }] },
      { id: 'recipients', title: 'তথ্য কারা পায়', body: [
        { list: [
          'Cloudflare, Inc. ওয়েবসাইট ও ডাটাবেস হোস্ট করে এবং আমাদের পক্ষে তথ্য প্রক্রিয়াকরণ করে। আদান-প্রদান ও সংরক্ষণ, উভয় সময়ে তথ্য এনক্রিপ্ট করা থাকে।',
          'ওয়েবসাইট ইমেইল পাঠালে, যেমন নতুন পাসওয়ার্ডের লিংক, ব্যবহৃত ইমেইল সেবা (Google Gmail, Brevo বা Resend) প্রাপকের নাম, ঠিকানা ও বার্তা পায়।',
          'আয়োজক হোয়াটসঅ্যাপ, এসএমএস বা ইমেইলে আমন্ত্রণ বা স্মরণবার্তা পাঠালে তা আয়োজকের নিজের অ্যাকাউন্ট থেকে, সেই সেবার শর্ত অনুযায়ী যায়।',
          'আমন্ত্রণ, ফর্ম ও কিউআর কোডের লিংক বিনা মূল্যের is.gd সেবা দিয়ে ছোট করা হতে পারে। সেবাটি লিংকের পেছনের ঠিকানা জানে, যাতে সংগঠনের নাম ও একটি এলোমেলো কোড থাকে, কিন্তু কোনো ব্যক্তির নাম বা নম্বর থাকে না। এমন লিংক খুললে is.gd আপনার ইন্টারনেট ঠিকানা পায় এবং আপনাকে মূল পাতায় পাঠিয়ে দেয়।',
          '“ম্যাপ” বোতাম Google Maps খোলে। আপনি চাপলে তবেই Google তথ্য পায়।',
        ] },
        'আইন অনুযায়ী বাধ্য হলে কেবল তখনই কর্তৃপক্ষকে তথ্য দেওয়া হয়।',
      ] },
      { id: 'visible', title: 'অন্যরা কী দেখতে পারেন', body: [{ list: [
        'কার্ডের কিউআর কোড স্ক্যান করলে নাম, অনুষ্ঠান, তারিখ ও পাসের ধরন দেখা যায়। বাকি তথ্য লগ ইন করা আয়োজক দলই কেবল দেখতে পারে।',
        'ব্যক্তিগত আমন্ত্রণের পাতায় আপনার নাম, অনুষ্ঠান, দেওয়া থাকলে আয়োজকের যোগাযোগ নম্বর এবং আপনার উত্তর থাকে। লিংকটি অন্য কাউকে দেবেন না।',
        'আয়োজক চালু করলে অনুষ্ঠানের নিবন্ধন ফর্মে অনুষ্ঠান, ফি ও পেমেন্টের তথ্য থাকে। কে কে নিবন্ধন করেছেন তা কখনো দেখানো হয় না।',
        'আয়োজক চালু করলে অনুষ্ঠানসূচির একটি প্রকাশ্য পাতা থাকে, তাতে সদস্যদের কোনো তালিকা থাকে না।',
        'সদস্যদের ছবি কেবল আয়োজক দল দেখতে পারে, আর থাকে তাদের ছাপা বা পাঠানো কার্ডে।',
        'ওয়েবসাইটের প্রশাসক অ্যাকাউন্টগুলো এবং প্রতিটিতে কতটি অনুষ্ঠান ও কতজন আছেন তা দেখেন। প্রশাসনের পাতায় সদস্যদের তালিকা থাকে না।',
      ] }] },
      { id: 'location', title: 'তথ্য কোথায় থাকে', body: ['ডাটাবেস Cloudflare-এ থাকে, সাধারণত এশিয়া-প্রশান্ত মহাসাগরীয় অঞ্চলে, অর্থাৎ বাংলাদেশের বাইরে। Cloudflare-এর নেটওয়ার্ক বিশ্বজুড়ে, তাই পাতা খোলার সময় তথ্য অন্য দেশের মধ্য দিয়েও যেতে পারে।'] },
      { id: 'retention', title: 'তথ্য কত দিন থাকে', body: [{ table: [
        ['তথ্য', 'যত দিন থাকে'],
        ['অ্যাকাউন্ট ও সংগঠন', 'অ্যাকাউন্ট বন্ধ করা পর্যন্ত। একমাত্র মালিক বন্ধ করলে সংগঠনের সব তথ্য একই সঙ্গে মুছে যায়।'],
        ['আয়োজকের মুছে ফেলা অনুষ্ঠান, ব্যক্তি ও লেনদেন', 'মোছার পর ৬০ দিন, যাতে ভুল হলে ফেরানো যায়। অব্যবহৃত ছবি এর পরের পরিষ্কারের সময় মুছে যায়।'],
        ['লগ ইন সেশন', 'লগ আউট করা পর্যন্ত, অথবা ব্যবহার না করলে ৩০ দিন'],
        ['ইমেইলে পাঠানো লিংক', 'ব্যবহার করা পর্যন্ত, অথবা ১ ঘণ্টা (নতুন পাসওয়ার্ড) ও ৭ দিন (ইমেইল নিশ্চিতকরণ)'],
        ['ব্যর্থ লগ ইনের তথ্য', 'রাতের পরিষ্কার পর্যন্ত, সর্বোচ্চ প্রায় ২ দিন'],
        ['Cloudflare-এর পুনরুদ্ধার কপি ও কারিগরি লগ', 'ব্যবহৃত প্ল্যান অনুযায়ী সর্বোচ্চ ৩০ দিন'],
      ] }, 'আয়োজকের নামানো ব্যাকআপ ফাইল আয়োজকের কাছেই থাকে।'] },
      { id: 'security', title: 'নিরাপত্তা', body: [
        'সংযোগ এনক্রিপ্ট করা। পাসওয়ার্ড সুরক্ষিত হ্যাশে রূপান্তর করা হয়, পড়ার মতো অবস্থায় কখনো রাখা হয় না। প্রতিটি অনুরোধ লগ ইন করা ব্যক্তির নিজের সংগঠনে সীমাবদ্ধ, আর বারবার ভুল পাসওয়ার্ড দিলে আটকে দেওয়া হয়।',
        'কোনো ব্যবস্থাই সম্পূর্ণ নিরাপদ নয়। তথ্য ফাঁসে আপনার উল্লেখযোগ্য ক্ষতির আশঙ্কা থাকলে আইন অনুযায়ী সংশ্লিষ্ট ব্যক্তি ও কর্তৃপক্ষকে জানানো হবে।',
      ] },
      { id: 'children', title: 'শিশু-কিশোর', body: ['অ্যাকাউন্ট প্রাপ্তবয়স্কদের জন্য। ১৮ বছরের কম বয়সী কারও তথ্য যোগ করতে আয়োজকের অভিভাবকের সম্মতি লাগবে।'] },
      { id: 'rights', title: 'আপনার অধিকার', body: [
        'আপনি নিজের তথ্য দেখতে, কপি নিতে, ভুল সংশোধন করাতে, মুছে ফেলতে অনুরোধ করতে এবং সম্মতি প্রত্যাহার করতে পারেন।',
        { list: [
          'সদস্য ও অতিথি: অনুষ্ঠানের আয়োজককে লিখুন।',
          'অ্যাকাউন্টধারী: “আমার অ্যাকাউন্ট” থেকে নাম ও পাসওয়ার্ড বদলান বা অ্যাকাউন্ট বন্ধ করুন। মালিকরা সেটিংসের “ব্যাকআপ” থেকে সব তথ্য নামাতে পারেন।',
          'if reach:অন্য যেকোনো অনুরোধে এই পাতার শেষে দেওয়া ঠিকানায় যোগাযোগ করুন।',
        ] },
        'বাংলাদেশে এই অধিকারগুলো ব্যক্তিগত উপাত্ত সুরক্ষা আইন, ২০২৬ দ্বারা নির্ধারিত। আমাদের উত্তরে সন্তুষ্ট না হলে উপাত্ত সুরক্ষার দায়িত্বপ্রাপ্ত কর্তৃপক্ষের সঙ্গে যোগাযোগ করতে পারেন।',
      ] },
      { id: 'changes', title: 'পরিবর্তন ও যোগাযোগ', body: [
        'ওয়েবসাইট বা আইন বদলালে এই নীতি হালনাগাদ করা হয়। উপরের তারিখটি বর্তমান সংস্করণের।',
        'if owner:দায়িত্বে: {owner}', 'if address:ঠিকানা: {address}', 'if email:ইমেইল: {email}', 'if phone:ফোন: {phone}', 'if whatsapp:হোয়াটসঅ্যাপ: {whatsapp}',
        'unless reach:যে প্রশাসক আপনাকে এই ওয়েবসাইট ব্যবহারের সুযোগ দিয়েছেন তাঁর সঙ্গে, অথবা অনুষ্ঠানের আয়োজকের সঙ্গে যোগাযোগ করুন।',
        'if more:{more}',
      ] },
    ],
  },
};

export const TERMS: Both = {
  en: {
    title: 'Terms of use',
    lead: 'These terms apply to everyone who uses EventManager. By creating an account you accept them.',
    parts: [
      { id: 'service', title: 'The service', body: [
        'if owner:EventManager is operated by {owner} (“we”). It helps organisations to manage events, participants, invitations, budgets and ID cards.',
        'unless owner:EventManager is operated by the administrator of this website (“we”). It helps organisations to manage events, participants, invitations, budgets and ID cards.',
        'The service is free of charge. We may improve, change or end parts of it, and give reasonable notice of changes that affect your data.',
      ] },
      { id: 'account', title: 'Your account', body: [{ list: [
        'You must be at least 18 years old and entitled to act for the organisation you register.',
        'Please give correct details and keep your password secret. You are responsible for what happens under your login.',
        'The owner of an account decides who joins the team and is responsible for removing people who no longer need access.',
      ] }] },
      { id: 'duties', title: 'Duties of organisers', body: [{ list: [
        'Collect only the data your event needs, tell people what it is used for, and obtain their consent, or that of a parent or guardian for anyone under 18.',
        'Use names, photos, logos and signatures only with permission.',
        'Keep the details correct, and answer requests for access, correction and deletion.',
        'Send invitations and reminders only to people who expect to hear from you.',
      ] }] },
      { id: 'forbidden', title: 'What is not allowed', body: [{ list: [
        'Producing forged, misleading or official-looking identity documents, or cards in the name of an organisation you do not represent.',
        'Uploading content that is unlawful, offensive or harmful, or that infringes the rights of others.',
        'Trying to reach other accounts, disturbing the service or circumventing its limits.',
      ] }] },
      { id: 'cards', title: 'ID cards', body: ['A card made with EventManager confirms only that the organiser has entered this person for this event. It is not a government identity document. The organiser is responsible for everything printed on it.'] },
      { id: 'content', title: 'Your content', body: ['Your data, pictures and texts remain yours. You allow us to store and process them only as far as this is needed to provide the service. The privacy policy explains the details.'] },
      { id: 'availability', title: 'Limits, availability and backups', body: ['Storage space and the number of requests per day are limited. We aim for a reliable service but cannot guarantee that it is always available. Please download a backup under Settings before and after each important event.'] },
      { id: 'ending', title: 'Ending the use', body: ['You may close your account at any time under “My account”. We may suspend or delete an account that breaches these terms, and tell its owner the reason where this is possible.'] },
      { id: 'liability', title: 'Liability', body: ['The service is provided free of charge and as it is. As far as the law permits, we are not liable for indirect damage, for lost data that a backup would have preserved, or for the content of organisers. Rights that cannot be excluded by law remain unaffected.'] },
      { id: 'law', title: 'Law, changes and contact', body: [
        'These terms are governed by the laws of Bangladesh. When we change them, we publish the new version here with its date. By continuing to use the service you accept it.',
        'if owner:Responsible: {owner}', 'if address:Address: {address}', 'if email:Email: {email}', 'if phone:Phone: {phone}',
      ] },
    ],
  },
  bn: {
    title: 'ব্যবহারের শর্তাবলি',
    lead: 'ইভেন্টম্যানেজার ব্যবহারকারী সবার জন্য এই শর্তগুলো প্রযোজ্য। অ্যাকাউন্ট খুললে আপনি এগুলো মেনে নিচ্ছেন।',
    parts: [
      { id: 'service', title: 'সেবা', body: [
        'if owner:ইভেন্টম্যানেজার পরিচালনা করে {owner} (“আমরা”)। এটি সংগঠনকে অনুষ্ঠান, অংশগ্রহণকারী, আমন্ত্রণ, বাজেট ও আইডি কার্ড ব্যবস্থাপনায় সহায়তা করে।',
        'unless owner:ইভেন্টম্যানেজার পরিচালনা করেন এই ওয়েবসাইটের প্রশাসক (“আমরা”)। এটি সংগঠনকে অনুষ্ঠান, অংশগ্রহণকারী, আমন্ত্রণ, বাজেট ও আইডি কার্ড ব্যবস্থাপনায় সহায়তা করে।',
        'সেবাটি বিনামূল্যে। আমরা এর কোনো অংশ উন্নত, পরিবর্তন বা বন্ধ করতে পারি এবং আপনার তথ্যে প্রভাব ফেলে এমন পরিবর্তন আগে জানাব।',
      ] },
      { id: 'account', title: 'আপনার অ্যাকাউন্ট', body: [{ list: [
        'আপনার বয়স অন্তত ১৮ বছর হতে হবে এবং যে সংগঠনের নামে অ্যাকাউন্ট খুলছেন তার পক্ষে কাজ করার অধিকার থাকতে হবে।',
        'সঠিক তথ্য দিন এবং পাসওয়ার্ড গোপন রাখুন। আপনার লগ ইন দিয়ে যা করা হয় তার দায় আপনার।',
        'দলে কে থাকবেন তা অ্যাকাউন্টের মালিক ঠিক করেন। যাঁদের আর প্রয়োজন নেই তাঁদের বাদ দেওয়ার দায়িত্বও মালিকের।',
      ] }] },
      { id: 'duties', title: 'আয়োজকের দায়িত্ব', body: [{ list: [
        'অনুষ্ঠানের জন্য যা প্রয়োজন কেবল সেই তথ্য নিন, কী কাজে লাগবে তা জানান এবং সম্মতি নিন। ১৮ বছরের কম বয়সীদের ক্ষেত্রে অভিভাবকের সম্মতি লাগবে।',
        'নাম, ছবি, লোগো ও স্বাক্ষর কেবল অনুমতি নিয়ে ব্যবহার করুন।',
        'তথ্য সঠিক রাখুন এবং দেখা, সংশোধন ও মোছার অনুরোধের উত্তর দিন।',
        'যাঁরা আপনার বার্তা প্রত্যাশা করেন কেবল তাঁদের আমন্ত্রণ ও স্মরণবার্তা পাঠান।',
      ] }] },
      { id: 'forbidden', title: 'যা করা যাবে না', body: [{ list: [
        'জাল, বিভ্রান্তিকর বা সরকারি নথির মতো দেখতে পরিচয়পত্র তৈরি, অথবা যে সংগঠনের প্রতিনিধি আপনি নন তার নামে কার্ড তৈরি।',
        'বেআইনি, আপত্তিকর বা ক্ষতিকর, কিংবা অন্যের অধিকার লঙ্ঘন করে এমন কিছু আপলোড করা।',
        'অন্যের অ্যাকাউন্টে ঢোকার চেষ্টা, সেবায় বিঘ্ন ঘটানো বা এর সীমা এড়ানোর চেষ্টা।',
      ] }] },
      { id: 'cards', title: 'আইডি কার্ড', body: ['এখানে তৈরি কার্ড কেবল নিশ্চিত করে যে আয়োজক এই ব্যক্তিকে এই অনুষ্ঠানের তালিকায় রেখেছেন। এটি সরকারি পরিচয়পত্র নয়। কার্ডে যা ছাপা হয় তার দায় আয়োজকের।'] },
      { id: 'content', title: 'আপনার তথ্য ও লেখা', body: ['আপনার তথ্য, ছবি ও লেখা আপনারই থাকে। সেবা দিতে যতটুকু প্রয়োজন, কেবল ততটুকু সংরক্ষণ ও প্রক্রিয়াকরণের অনুমতি আপনি আমাদের দেন। বিস্তারিত গোপনীয়তা নীতিতে আছে।'] },
      { id: 'availability', title: 'সীমা, প্রাপ্যতা ও ব্যাকআপ', body: ['জায়গা ও দৈনিক অনুরোধের সংখ্যা সীমিত। আমরা নির্ভরযোগ্য সেবা দিতে চেষ্টা করি, তবে সব সময় চালু থাকার নিশ্চয়তা দিতে পারি না। গুরুত্বপূর্ণ অনুষ্ঠানের আগে ও পরে সেটিংস থেকে ব্যাকআপ নামিয়ে রাখুন।'] },
      { id: 'ending', title: 'ব্যবহার বন্ধ করা', body: ['“আমার অ্যাকাউন্ট” থেকে যেকোনো সময় অ্যাকাউন্ট বন্ধ করতে পারেন। শর্ত ভঙ্গ হলে আমরা অ্যাকাউন্ট স্থগিত বা মুছে ফেলতে পারি এবং সম্ভব হলে মালিককে কারণ জানাই।'] },
      { id: 'liability', title: 'দায়বদ্ধতা', body: ['সেবাটি বিনামূল্যে এবং যেমন আছে তেমনভাবে দেওয়া হয়। আইন যতটুকু অনুমতি দেয়, পরোক্ষ ক্ষতি, ব্যাকআপ থাকলে রক্ষা পেত এমন তথ্য হারানো বা আয়োজকদের বিষয়বস্তুর জন্য আমরা দায়ী নই। আইনে যে অধিকার বাদ দেওয়া যায় না তা বহাল থাকে।'] },
      { id: 'law', title: 'আইন, পরিবর্তন ও যোগাযোগ', body: [
        'এই শর্তাবলি বাংলাদেশের আইন অনুযায়ী পরিচালিত। পরিবর্তন হলে নতুন সংস্করণ তারিখসহ এখানে প্রকাশ করা হয়। এরপর সেবা ব্যবহার করলে আপনি তা মেনে নিচ্ছেন।',
        'if owner:দায়িত্বে: {owner}', 'if address:ঠিকানা: {address}', 'if email:ইমেইল: {email}', 'if phone:ফোন: {phone}',
      ] },
    ],
  },
};
