# Changes

## Not released yet

- **The name of the organisation in links and QR codes.** Invitations, cards, the page of an event and the registration form now have addresses such as `/iTechEys/i/CODE`. Links and printed QR codes from before keep working. The preview in WhatsApp shows the logo of the organisation instead of the picture of this website. To replace the first part of the address as well, connect a domain of your own (`DOMAIN` in `.env`).
- **Registration form.** People → Registration form gives a link with which people put themselves into the list, without an account. The committee chooses what it asks for. This adds the file `migrations/0003_registration.sql`, which `npm run deploy` applies.
- **Designing the registration form.** Eight finished forms to start from; boxes of your own (text, number, date, choices, consent), their order, texts, colour and the message after sending, beside a preview of the real page. Settings: last day, number of places, checking each registration first. This adds `migrations/0004_form_design.sql`.
- **Payments with the registration form.** Every form of an event with a fee also asks how much was paid, how, the transaction ID and a receipt (JPG, PNG or PDF), unless this is turned off for the form. Cash, bKash, Rocket and Bank Transfer are there from the start; only the numbers have to be written. Less than the fee × persons is refused; more is welcome. The committee checks each one under Money, and the member sees the result, or corrects a rejected payment, with a private link. Payments are now part of a backup. This adds `migrations/0008_payment_backup.sql`.
- **Registration form:** one to four columns, a width for each field, a preview of the real page, and deleting the form. People and payments stay when a form is deleted.
- **Several registration forms for one event,** each with its own link, settings and number of places. "New form" no longer replaces the form that is there. Fee and payment methods can be set in the form builder. This adds `migrations/0009_many_forms.sql`.
- **Short links with the name of the organisation**, `is.gd/iTechEys_CODE`, in invitations, the registration form, the page of an event and the QR codes. They are made by the free service is.gd when they are first needed, and can be turned off under Settings → Website address. This adds `migrations/0005_short_links.sql`.
- When the website address itself is the name of the organisation (`itecheys.com`), links do not repeat it: `itecheys.com/i/CODE`.
- **Status in the list of people:** participating or not. Whoever does not take part stays in the list, but gets no card and no invitation and is not counted in the money. It can be read from a column of the Excel file, or changed for one or many people in the list.
- **Card size:** the usual sizes and a custom one stand side by side, in millimetres or inches. Sizes can be typed freely; the same goes for the measures in the print window.
- **Cards stand apart on the sheet,** 4 mm by default, also in events from before. The gap can be changed under Print → Paper and cutting.
- `npm test` also finishes on Windows.
- **Photos together with the Excel file.** After choosing the list, choose the folder with the photos. Each file goes to the person whose ID stands in its name (also mobile number, name or SL), and the list shows every photo before anything is saved. Uploading the same list again with a folder adds only the photos.
- Photos are saved in small parts and tried again when the connection breaks. What is still missing can be repeated with one button.

- **No loading between the public pages and the app.** The first page, the policies, the login and the events now share one root layout, and all links between them use `next/link`. The app asks for its data as soon as somebody points at a link into it.
- One style sheet for both. The basic rules of each area count only inside it, and the public pages have names of their own for their widths: `phone`, `tablet`, `desk`.
- Building on Windows: the parts of a page that are fetched in advance now have the names that the browser asks for.

## 4.0.0

The website is now a Next.js project with Tailwind CSS. It looks and works as before, and the database does not change.

- **Next.js 16 with the App Router.** Every page has its own folder under `src/app`. Moving between pages uses `next/link`; the tabs of an event still change at once.
- **Tailwind CSS on all pages.** The first page, the policies and the guest pages, which had style sheets of their own, are now components with Tailwind classes. All share one theme (`src/styles/theme.css`), so the design settings of the super admin reach everything.
- **Guest pages in React.** The event page, the invitation and the card check are components in `src/components/guest`.
- **Cloudflare stays, and stays free.** Next.js makes the pages while building; a small Worker answers what needs the database.
- `npm run dev` starts Next.js and the Worker together. `npm run preview` shows the finished website.
- Vite is gone.

**To update:** put your own `.env` file into the new folder, run `npm install` and `npm run deploy`. All data, links and QR codes stay as they are.

## 3.2.0, December 2026

- **Website settings** for the super admin, under Settings: name and logo, active languages, colours, fonts, corners, text size, home page, contact, footer and policies. A new look is tried out on your own screen first and then applied for everybody.
- **Privacy policy and terms of use**, in English and Bangla, written for what this website does.
- **One language switch**, small, in the bar of the public pages and on the login pages. In the app it is in the menu of the account. Forms no longer have language tabs: a text box recognises the language, and the settings show both languages beside each other.
- **Home page**: the section about member data has its lectern back, the questions stand beside a drawing of the information desk, and the footer has columns for the product, the account, the policies and the contact.
- **Texts** rewritten on the home page, the login pages, the app, the guest pages and in the emails.
- The page "Super admin" is now Settings, "Accounts and sign-up". The old address still leads there.
- No change of the database is needed.

## 3.1.0, December 2026

- **First page** drawn anew: a speaker, a full hall and the people who do the work at the desk. It shows all of EventManager, from creating events to the accounts, and how it works stands in one view with real screens.
- **Pictures of its own** on the login pages, on pages where nothing is yet, on the programme for members and on the card "Front desk". They take the place of the speech bubbles.
- **Language switch** with both languages side by side, on every page. The page stays where it was.
- **Invitations**, a new tab: a message with a personal link for everybody, answers with one tap, and a list of who is coming. This adds the file `migrations/0002_invitations.sql`.
- **Generate cards** opens a window that shows the cards as they are made, says when they are ready and offers printing and saving. "See the cards" brings it back at any time.
- **One standard** for letters, fields, buttons and windows. The windows for a new event and for a person take about a third less height, and the list of events shows one small group of buttons.
- **Event details, settings and account** with a menu at the side. Every fact stands in one row, is changed where it stands, and the card beside it shows the change at once.
- Texts in two languages need one box instead of two, with a mark for a language that is still missing.
- The list of people shows who has arrived.
- **Your own domain**: write it into `.env` as `DOMAIN`, and `npm run deploy` connects it.

## 3.0.0, December 2026

The website is now EventManager: for every club, not only for one.

- **Cloudflare.** Pages, program and database run on the free plan of Cloudflare. `npm run deploy` sets everything up. The program is a small Worker instead of a Next.js server, because the free plan gives each request only about 10 ms of computing.
- **Accounts.** Sign-up, login, forgotten password, confirmed email addresses, a team for each organisation, and separate data for every organisation.
- **Super admin** from the file `.env`: who uses the website, how much room is taken, pausing and removing accounts, links for new passwords, closing sign-up.
- **First page** in English and Bangla that shows how it works.
- **Brand.** The colours, letters and symbol of the EventManager brand guide everywhere. One new card design, "Front desk", and one new look for the programme, "Full room". Without a logo, cards show the initials of the organisation.
- A sample event to look around in.
- Backups of version 2 can be put back under Settings, Backup.

## 2.2.0

- 13 more card designs, barcodes, and invitations with the programme on the back.
- Schedule: programme of the day, to-do list, sharing as a picture, text or page for members.
- Money: budget, income, costs, and fees that are still to be paid.
- Smaller buttons in the list of people, and a correct print file for lines that mix English and Bangla.

## Before that

- Signatures as pictures, the type of event as a text box, one navigation, a clear page of events, 30 card designs sorted by kind of event.
- The first version: events, Excel upload, list of people, card editor, print sheets and export into a folder.
