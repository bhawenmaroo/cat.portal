# cat.portal

A CAT 2027 preparation portal: a day-by-day plan from 22 January to 10 November 2027, chapter tests, sectionals, full mocks, and a progress review. Each person has their own login and their own saved progress.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run dev
```

Open http://localhost:8787 and create an account. Edit any file in `public/` or `src/` and the page reloads by itself. Accounts made here stay on your computer, in `.wrangler/`; the live site has its own database.

On Windows, keep the project in a short path such as `C:\code\cat.portal`. The local database fails with "internal error" when the full path is very long.

## Exams without an account

Anyone can open `/#/exam`, pick a paper and sit it. Send that link to friends. Guest results stay on their own device, and move into their account if they create one. This works on the live site even while sign-up is closed.

## Put it on Cloudflare

Do this once:

1. `npx wrangler login`
2. `npx wrangler d1 create cat-portal`, then copy the `database_id` it prints into `wrangler.jsonc`.
3. `npm run db:remote` to create the tables.
4. `npm run deploy`, which runs the tests and then publishes. It prints your address, ending in `workers.dev`.
5. `npx wrangler secret put SIGNUP_CODE` and type an invite code. Share the code with friends. Until you set one, nobody can sign up on the live site.

After that, `npm run deploy` publishes each change.

## How it works

| Where | What |
|---|---|
| `public/js/syllabus.js` | The syllabus: sections, modules, topics, tasks and the test calendar |
| `public/js/scheduler.js` | Turns the syllabus into days, and handles missed work |
| `public/js/engine.js` | Builds tests, marks them, estimates percentiles |
| `public/js/data/` | Questions, passages and notes |
| `public/js/exam.js` | The exam hall: choosing a paper and checking in |
| `public/js/data/papers.js` | The format of each CAT from 2007 to 2026, and links to the actual papers |
| `src/worker.js` | Accounts and saved progress |
| `migrations/` | Database tables |
| `tests/` | `npm test` |

Missed work is either divided over the days left or added to the next day. Each person chooses in Settings.

If someone forgets their password, the recovery code shown at sign-up is the only way back in. There are no emails.

## Where the questions come from

- Quant and DILR questions are written as templates with fresh numbers each time. The code computes every answer, and the tests check them.
- Reading passages and verbal questions were written for this portal.
- 43 questions come from [AQuA-RAT](https://github.com/google-deepmind/AQuA) (Apache 2.0). They are labelled, and the licence is in `public/js/data/open.LICENSE.txt`.
- Real CAT papers belong to the IIMs, and candidates agree not to share the questions, so they are not copied here. The 20 yearly papers use each year's format with original questions, and the Exams page links to sites that carry the actual papers. You can log outside scores or add your own questions.
- Formats for 2009 and 2010, and the split inside sections from 2011 to 2014, are the versions most often described; sources disagree on the details.

Percentiles are estimates from public score reports, not official figures. The CAT 2027 date in Settings is a guess until it is announced.

Fonts: Archivo and Literata, under the SIL Open Font License (see `public/fonts/`).
