# cat.portal

A CAT 2027 preparation portal: a day-by-day plan from 22 January to 10 November 2027, 251 short lessons that cover the syllabus, 48 essays, chapter tests, sectionals, full mocks, and a progress review. Each person has their own login and their own saved progress.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run dev
```

Open http://localhost:8787 and create an account. Edit any file in `public/` or `src/` and the page reloads by itself. Accounts made here stay on your computer, in `.wrangler/`; the live site has its own database.

On Windows, keep the project in a short path such as `C:\code\cat.portal`. The local database fails with "internal error" when the full path is very long.

## What a day looks like

The Today page shows one task at a time in plain words, with two or three steps, a score to aim for and one button. The rest of the day's tasks are listed under it. Once they are all ticked, a button brings forward the next day's tasks; work finished early is counted as done ahead. A countdown shows when the list next updates (midnight on your device), and another counts down to the CAT date in Settings. Every task opens something inside the portal: a lesson, practice on that one concept, an essay or a test.

The IIMs publish no official syllabus. The one here is built from what past papers have asked, up to CAT 2026. The paragraphs with four blanks that appeared in 2026 are included. The pattern of 2026 comes from published analyses of the paper, and 2027 is not announced yet; the CAT guide in the portal says which facts are which.

## Exams without an account

Anyone can open `/#/exam`, pick a paper and sit it. Send that link to friends. Guest results stay on their own device, and move into their account if they create one. This works on the live site even while sign-up is closed.

| Exam | Papers | Size |
|---|---|---|
| Full mocks | 200 | 68 questions, 2 hours |
| Mini mocks | 50 | 33 questions, 1 hour |
| Quant and DILR sectionals | 100 each | 22 questions, 40 minutes |
| VARC sectionals | 20 | 24 questions, 40 minutes |
| Quant, DI and LR tests | 40 for each of 7 areas | 15 to 20 questions, 30 to 40 minutes |
| Reading and verbal tests | 10 each | 16 questions, 25 to 35 minutes |
| Scheduled mocks | 28, on Sundays from 24 January to 31 October 2027 | 68 questions, 2 hours; each opens for four days |
| Foundation tests | 5 for each Quant and DILR topic, 2 for each VARC topic | 8 or 10 questions, 16 to 25 minutes |
| Advanced tests | Quant 40, DI 20, LR 20, reading 10 | 16 to 22 questions, 26 to 40 minutes |
| SNAP, XAT, NMAT, CMAT, MAH-CET and MAT mocks | 15, 10, 10, 10, 10, 10 | As in that exam |
| Additional SNAP and XAT mocks | 4 each | As in that exam |
| General awareness tests | 5, with no repeats | 25 questions, 15 minutes |
| Tests on other skills | 94 in 8 areas | 10 to 20 questions, 10 to 30 minutes |
| Year formats, 2007 to 2026 | 20 | As in that year |
| Daily exam | 1 a day, the same for everyone | 12 questions, 25 minutes |

A numbered paper has the same questions for everyone. Quant and DILR have new numbers and arrangements in every paper, built from a fixed set of patterns. Reading passages and verbal questions are limited: mocks 1 to 6 share none, and later papers repeat them. Adding new question types changes the numbered papers from then on; results already saved keep the questions that were asked.

The formats of the other exams are those reported for the 2026–27 season on coaching and news sites, not taken from official notices. Check the exam's own site before you sit it. Set the dates of the scheduled mocks in `public/js/data/omet.js`.

## After the exam

The Interviews and essays page covers group discussion, timed writing and interviews. Essays, interview notes and experiences are saved to the person's account, and only they can see them.

## Ask Claude

People with an account can ask Claude about any question they have finished, a topic, or their preparation. It opens as a small window over the page, and closing it leaves you where you were. It never appears during a timed exam. It is off until you add an API key.

1. Create a key in the [Claude Console](https://platform.claude.com). Set a low monthly spend limit there first.
2. On your computer, make a file called `.dev.vars` beside `package.json` with one line, `ANTHROPIC_API_KEY=your-key`, then restart `npm run dev`. Git ignores this file.
3. For the live site, run `npx wrangler secret put ANTHROPIC_API_KEY` and paste the key when it asks.

Never put the key in the code, in `wrangler.jsonc` or in a chat. It stays on the server and is never sent to a browser.

These optional settings go in the same places:

| Name | Default | What it does |
|---|---|---|
| `ASK_PER_DAY` | 30 | Questions one person can ask in a day |
| `ASK_TOTAL_PER_DAY` | 200 | Questions everyone together can ask in a day |
| `ASK_MODEL` | `claude-opus-5-6` | The model. `claude-sonnet-5-6` costs half as much, `claude-haiku-5-5` far less |

The question, its solution and the conversation are sent to Anthropic. Names and usernames are not. Conversations are not saved in the portal. The default model requires Anthropic to keep requests for 30 days.

## The owner's page

Create your own account, then set `ADMIN_USERNAME` to its username (on Cloudflare: the Worker's Settings, Variables and Secrets, type Secret). That account gets an **Admin** link showing every account, when it last saved, tasks ticked and recent test scores. It does not show essays, notes or answers, and passwords cannot be seen by anyone. The owner can delete other accounts from that page, or give one a temporary password.

## Put it on Cloudflare

Do this once:

1. `npx wrangler login`
2. `npm run deploy`, which runs the tests and then publishes. It prints your address, ending in `workers.dev`.
3. `npx wrangler secret put SIGNUP_CODE` and type an invite code. Share the code with friends. Until you set one, nobody can sign up on the live site.

The database and its tables are created automatically. After that, `npm run deploy` publishes each change. If the repository is connected to Cloudflare Workers Builds, pushing to `main` publishes too; add `SIGNUP_CODE` under the Worker's Settings, Variables and Secrets.

## How it works

| Where | What |
|---|---|
| `public/js/syllabus.js` | The syllabus: sections, modules, topics, tasks and the test calendar |
| `public/js/guide.js` | The steps, button and goal of each daily task |
| `public/js/learn.js` | Lessons, essays, the CAT guide, the formula sheet and search |
| `public/js/data/lessons-*.js` | One lesson for each concept, in syllabus order |
| `public/js/data/subs.js` | Which question patterns belong to which concept |
| `public/js/scheduler.js` | Turns the syllabus into days, and handles missed work |
| `public/js/engine.js` | Builds tests, marks them, estimates percentiles |
| `public/js/data/` | Questions, passages and notes |
| `public/js/exam.js` | The exam hall: choosing a paper and checking in |
| `public/js/data/papers.js` | The format of each CAT from 2007 to 2026, and links to the actual papers |
| `public/js/data/omet.js` | Formats of the other exams, skill tests and the dates of scheduled mocks |
| `public/js/data/reason.js` | Templates for single reasoning questions |
| `public/js/gwpi.js` | The GWPI briefcase |
| `public/js/tutor.js` | The Ask Claude pop-up |
| `src/ask.js` | Sends questions to Claude; holds the instructions it follows |
| `src/worker.js` | Accounts and saved progress |
| `migrations/` | Database tables |
| `tests/` | `npm test` |

Missed work is either divided over the days left or added to the next day. Each person chooses in Settings.

If someone forgets their password, the recovery code shown at sign-up is the only way back in. There are no emails.

## Where the questions come from

- Quant and DILR questions are written as templates with fresh numbers each time. The code computes every answer, and the tests check them.
- Lessons, essays, reading passages and verbal questions were written for this portal.
- General awareness, grammar, reasoning, ethics and decision-making questions were written for this portal too. General awareness keeps to settled facts, so it does not cover the news.
- 43 questions come from [AQuA-RAT](https://github.com/google-deepmind/AQuA) (Apache 2.0). They are labelled, and the licence is in `public/js/data/open.LICENSE.txt`.
- Real CAT papers belong to the IIMs, and candidates agree not to share the questions, so they are not copied here. The 20 yearly papers use each year's format with original questions, and the Exams page links to sites that carry the actual papers. You can log outside scores or add your own questions.
- Formats for 2009 and 2010, and the split inside sections from 2011 to 2014, are the versions most often described; sources disagree on the details.

Percentiles are estimates from public score reports, not official figures. The CAT 2027 date in Settings is a guess until it is announced.

Fonts: Archivo and Literata, under the SIL Open Font License (see `public/fonts/`).
