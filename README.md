<p align="center"><img src="public/brand/share.png" alt="EventManager. Your event. Your members. One place." width="720"></p>

# EventManager

A website for clubs, associations and schools that run events. Make an event, bring in the participants from Google Forms or Excel, send everybody an invitation, plan the day, keep the accounts, and print a two-sided card for each person. Everything works in English and Bangla.

It is made with **Next.js** (App Router), **React**, **TypeScript** and **Tailwind CSS**, and runs on the free plan of Cloudflare: the pages, the Worker and the database.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.19 or newer.

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. Your settings are in the file `.env`; the first start makes it when it is missing. Write the name, email and password of the super admin there and save.

On your computer the website uses a small test database (in the folder `.wrangler`). Nothing goes online.

## Put it online

You need a free account at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up). Everything after that goes through **Wrangler**, the tool of Cloudflare. It is already part of this project, so there is nothing to install.

**1. Connect Wrangler with your account**

```bash
npx wrangler login
npx wrangler whoami
```

The first command opens your browser: log in and press "Allow". The second one shows your email and the name of your account. You do this once on each computer.

**2. Fill in the file `.env`**

Write your own `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

**3. Send the website**

```bash
npm run deploy
```

It makes the database, sends the website, tests it and shows the address, for example `https://eventmanager.your-name.workers.dev`. The first time, Cloudflare asks which `your-name` you want.

After a change, run `npm run deploy` again. The data stays.

**Useful commands**

| Command | What it does |
| --- | --- |
| `npx wrangler whoami` | shows the account that is connected |
| `npx wrangler logout` | disconnects this computer |
| `npx wrangler tail eventmanager` | shows live what happens on the website, also errors |
| `npx wrangler deployments list --name eventmanager` | the last versions that were sent |
| `npx wrangler rollback --name eventmanager` | goes back to the version before |
| `npx wrangler secret list --name eventmanager` | the names of the stored secrets, never their values |

Everything is also in the dashboard, under Workers & Pages, `eventmanager`. The official guide is [developers.cloudflare.com/workers/wrangler](https://developers.cloudflare.com/workers/wrangler/).

## Your own domain

The free address works for ever. A domain of your own costs a yearly fee at the shop where you buy it; Cloudflare asks nothing for using it. A part of a domain, such as `events.example.com`, is the best choice when `example.com` already shows another website: that one stays as it is.

**1. Bring the domain to Cloudflare** (once for each domain)

1. In the dashboard of Cloudflare choose Domains, then "Onboard a domain". Write the domain without anything before it (`example.com`) and take the Free plan.
2. Cloudflare lists the DNS records it has found. **Compare them with the list at the shop where the domain was bought**, above all the ones for the present website and for email (MX, SPF, DKIM). Add what is missing, or email stops arriving.
3. If DNSSEC is switched on at the shop, switch it off there and wait a day before the next step.
4. Cloudflare shows two nameservers. Write them into the settings of the domain at the shop, in place of the old ones.
5. Wait until the domain says "Active". That can take up to 24 hours, and Cloudflare sends you an email.

**2. Connect it with the website**

Write the address into `.env` and send the website once more:

```bash
DOMAIN=events.example.com
```

```bash
npm run deploy
```

Cloudflare makes the DNS record and the certificate for https by itself. If a record with this name is there already, Wrangler asks before it replaces it. The free address keeps working beside the new one, so cards that are already printed can still be scanned.

**Later**

- *Another address:* change `DOMAIN` and run `npm run deploy`.
- *No own domain any more:* remove it in the dashboard under Workers & Pages, `eventmanager`, Settings, Domains & Routes. Then leave `DOMAIN` and `APP_URL` in `.env` empty and run `npm run deploy`.
- *With and without www:* `example.com` and `www.example.com` are two addresses. Connect one, and send the other one there with a redirect rule in the dashboard.
- *Emails from your domain:* see "Email for forgotten passwords", Resend.

The official pages: [bringing a domain to Cloudflare](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/) and [custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

## The file .env

| Name | What it is |
| --- | --- |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The super admin. To change them, change them here and run `npm run deploy`. |
| `AUTH_SECRET` | Belongs to every password. The script makes it. Keep a copy, and never change it: all passwords would stop working. |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Sends the emails through Gmail, see below. |
| `BREVO_API_KEY` or `RESEND_API_KEY`, with `MAIL_FROM` | Two other ways to send emails. |
| `DOMAIN` | A domain of your own, for example `events.example.com`. Empty means the free address. |
| `APP_URL` | The full address of the website. `npm run deploy` fills it in. |
| `SPACE_MB` | Room for pictures for each organisation, in MB. Empty means 60. |

`.env` stays on your computer and never goes into Git. `npm run deploy` stores the values at Cloudflare as secrets, which nobody can read there again.

## Email for forgotten passwords

Without email the website works too: whoever forgets the password appears under Settings, "Accounts and sign-up", and you send them a link yourself.

To let the website send the links, fill in **one** of these and run `npm run deploy`. Then press "Send me a test" under Settings, "Accounts and sign-up".

- **Gmail**, the easiest way. Turn on 2-Step Verification in your Google account, make an app password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords), and write your address and the 16 letters into `GMAIL_USER` and `GMAIL_APP_PASSWORD`. Best take a Gmail address that is only for this website.
- **[Brevo](https://www.brevo.com)**: write the API key into `BREVO_API_KEY`, and the address that you confirmed there into `MAIL_FROM`.
- **[Resend](https://resend.com)**: needs a domain of your own. Write the API key into `RESEND_API_KEY`, and an address of that domain into `MAIL_FROM`.

## Put the project on GitHub

Make an empty repository on GitHub. A private one is fine. Then:

```bash
git init
git add .
git status
git commit -m "EventManager 4.0.0"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/eventmanager.git
git push -u origin main
```

`git status` must not list `.env`. If it does, stop and check the file `.gitignore`.

GitHub then checks every change by itself (`.github/workflows/website.yml`). It can also put every change on `main` online: make an API token at Cloudflare with the template "Edit Cloudflare Workers", add the permission Account, D1, Edit, and save it in the repository under Settings, Secrets and variables, Actions, as `CLOUDFLARE_API_TOKEN`. The first deploy has to come from your computer.

## Backup

| For | How |
| --- | --- |
| One organisation | On the website: Settings, Backup, "Download a backup". The same file also moves everything to another account. |
| Everything | `npm run backup` saves the online database into the folder `backups`, checks the file, and shows the command that puts it back. |
| Undoing a mistake | Cloudflare keeps the last 7 days: `npx wrangler d1 time-travel restore DB --timestamp=2027-01-08T10:00:00+06:00` |

A backup holds personal data. Keep it private.

## What is inside

- **Website settings.** Under Settings the super admin sees a second group, "Website (super admin)". Nobody else gets it, and the server checks that again. It holds the name and logo, the active languages, the design (colours, fonts, corners, text size), the home page, the contact and footer, and what the policies need to know. A change reaches every visitor within a minute, without a new deploy.
- **Privacy policy and terms** stand at `/privacy` and `/terms`, in Bangla at `/bn/privacy` and `/bn/terms`. Before going online, fill in who is responsible (Settings, "Privacy and terms") and a contact (Settings, "Contact and footer"). The texts are in `src/site/policy.ts` and describe what this program does with data. They are not legal advice: have them checked by a lawyer, and compare them with the official text of the law.
- **Accounts.** Anybody can sign up. Every organisation has its own events, people, designs and money, and can add its team. The super admin sees who uses the website and how much room is taken, but no members. Sign-up can be closed there.
- **People.** Excel and CSV upload that finds the columns and corrects spelling, adding by hand, photos (a whole folder, together with the Excel file or later, matched by file name such as `26800123.jpg`), search and filters.
- **Invitations.** A message for each person with a link of their own, sent through your WhatsApp, email or as a text message. The person answers on a small page without an account, and the list shows who is coming.
- **Cards.** 44 designs with front and back, in English, Bangla or both. An editor for colours, texts and parts. After "Generate", the finished cards stand in one window, with the buttons for printing and saving. Print sheets with cutting marks as PDF, single pictures, or all cards in a folder.
- **Schedule.** Programme and to-do list. Share the programme as a picture, PDF, text, calendar entry or a page for members.
- **Money.** Budget, income, costs, and who still has to pay.
- **QR codes.** A scanned card tells strangers only that it is real. Somebody of the organisation who is logged in can also mark who has arrived.

## How data is kept safe

- Everything that belongs to an organisation carries its number, and every question to the database names the organisation of the person who is logged in. The tests call every function as a stranger from another club.
- Passwords are never stored. The browser turns a password into a key (600,000 rounds of PBKDF2), and the website stores only a salted fingerprint of it, mixed with `AUTH_SECRET`. A stolen copy of the database opens nothing.
- The login is a cookie that programs in the page cannot read, and that travels only over https. The database holds only its fingerprint. A new password logs out all other devices.
- Links for new passwords work for one hour and only once. After several wrong tries the login stops for 15 minutes.
- Photos open only for the organisation they belong to. The pages may load nothing from other websites.

## What the free plan allows

As of December 2026. Please look at the official pages for [Workers](https://developers.cloudflare.com/workers/platform/limits/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/), as this can change.

| | Free |
| --- | --- |
| Pictures, fonts and programs of the website | without limit |
| Pages, and requests that need the database | 100,000 a day |
| Database | 500 MB, 5 million rows read and 100,000 rows written a day |

If a daily limit is used up, the website works again at midnight UTC, which is 6 in the morning in Bangladesh. Settings, "Accounts and sign-up", shows how full the database is.

## For developers

| Command | |
| --- | --- |
| `npm run dev` | Next.js at <http://localhost:3000>, with changes shown at once, and the Worker beside it |
| `npm run build` | makes the pages, into the folder `out` |
| `npm run preview` | builds, and shows the finished website as Cloudflare will send it |
| `npm run check` | checks the types |
| `npm test` | builds the website and tries it with an empty database, about two minutes |
| `npm run deploy` | puts it on Cloudflare, or brings it up to date |
| `npm run backup` | saves the online database into a file |

```text
src/app                     the pages and routes of Next.js
  layout.tsx                the one <html> of all pages, so moving between them never loads the page again
  (english), (bangla)       the first page, the privacy policy and the terms, at / and at /bn
  (portal)                  the app: login, events, card designs, settings, account
  art, guest.css            files that are made while building: the drawings, the style sheet of the guest pages
src/components/site         the parts of the public pages
src/components/app          the parts of the app
src/components/guest        event page, invitation, registration form and card check, for people without an account
src/styles                  Tailwind: theme.css holds the colours, letters and corners that all pages share, globals.css puts
                            the styles of the public pages (site.css) and of the app (app.css) into one file
src/client                  what runs in the browser beside the components: questions to the API, navigation, settings
src/site                    the words of the public pages and the texts of the policies
src/art                     all pictures: people, things and scenes, drawn as code
src/cards, src/excel        card designs and print files; reading and writing lists
src/server                  the Worker at Cloudflare: accounts, data, API, guest pages
src/lib                     what the pages and the Worker share
migrations                  the tables of the database
scripts, tests              dev, deploy and backup; what "npm test" runs
```

**How the two halves work together.** `next build` makes every page as a file (`output: 'export'` in `next.config.ts`). Cloudflare sends these files, and the Worker in `src/server` answers what needs the database: `/api`, pictures, invitations. The API is not in Next.js route handlers on purpose. The free plan gives each request 10 milliseconds of computing time, and starting the server of Next.js for each question can take more than that.

- **A new page:** add a folder with a `page.tsx` under `src/app/(portal)`, and its address to `run_worker_first` in `wrangler.jsonc`, to `ONE` in `src/server/site.ts` and to `MINE` in `src/components/app/Portal.tsx`.
- **A new question to the database:** write the function in `src/server`, add its form to `src/lib/api.ts` and its name to one of the lists in `src/server/api.ts`. The list decides who may call it.
- **Links:** use `Link`, never a plain `<a>`, for pages of the website: `next/link` on the public pages, `@/client/router` in the app. The guest pages (`/e`, `/i`, `/r`, `/c`) come from the Worker and keep plain links. The name of the organisation stands in front of them (`/iTechEys/i/CODE`); make such links with `pathOf` in `src/lib/link.ts`.
- **Widths:** the public pages change at `phone`, `tablet` and `desk` (`max-tablet:hidden`), the app at `sm`, `md` and `lg`.
- **Colours and corners:** use the names from `src/styles/theme.css`, such as `bg-ocean`, `text-soft` or `rounded-xl`. Then the choice of the super admin reaches the new part too.

- To change the tables, add a new file such as `migrations/0003_name.sql`. Never change an old one. `npm run dev` and `npm run deploy` apply it.
- To rename the website at Cloudflare, change `name` and `database_name` in `wrangler.jsonc` before the first deploy.
- To move from a version before 3, make a backup there under Settings, log in here, and put it back under Settings, Backup.

The people and scenes in the pictures are drawn for this project and belong to it. The fonts are under the SIL Open Font License (`public/fonts/OFL.txt`), HarfBuzz under the MIT licence (`public/vendor/harfbuzz/LICENSE`).
