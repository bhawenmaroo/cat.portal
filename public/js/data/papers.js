// The exam format of each CAT from 2007 to 2026, and where to read the actual paper.
// Section parts: [kind, questions]; kind is QA, DILR, DI, LR or VARC. minutes: 0 means one clock for the whole paper.
const three = (v, d, q, m, tita = true) => [
  { sec: 'VARC', minutes: m, parts: [['VARC', v]] }, { sec: 'DILR', minutes: m, parts: [['DILR', d]] }, { sec: 'QA', minutes: m, parts: [['QA', q]] },
].map((s) => ({ ...s, tita }));
const two = (qa, di, va, lr, m) => [
  { sec: 'QA', name: 'Quant & DI', minutes: m, tita: false, parts: [['QA', qa], ['DI', di]] },
  { sec: 'VARC', name: 'Verbal & LR', minutes: m, tita: false, parts: [['VARC', va], ['LR', lr]] },
];
const CK = (y, slot = 'slot-1') => `https://cracku.in/cat-${y}-${slot}-question-paper-solved`, OLD = 'https://catking.in/cat-past-papers-and-solutions';
const era = (from, to, make) => Array.from({ length: to - from + 1 }, (_, i) => ({ year: from + i, right: 3, wrong: 1, ...make(from + i) }));
const VARIED = 'Sources disagree on some details of this year’s format. This is the version most often described.';
const SPLIT = 'The split inside each section changed between sittings, so it is approximate here.';

export const PAPERS = [
  ...era(2007, 2007, (y) => ({ minutes: 150, right: 4, sections: three(25, 25, 25, 0, false), link: `https://cracku.in/cat-${y}-question-paper-solved`, note: 'The real paper had five options for each question; this one has four.' })),
  ...era(2008, 2008, (y) => ({ minutes: 150, right: 4, sections: three(40, 25, 25, 0, false), link: `https://cracku.in/cat-${y}-question-paper-solved`, note: 'The real paper had five options for each question; this one has four.' })),
  ...era(2009, 2010, () => ({ minutes: 135, sections: three(20, 20, 20, 0, false), link: OLD, note: VARIED })),
  ...era(2011, 2013, () => ({ minutes: 140, sections: two(21, 9, 21, 9, 70), link: OLD, note: SPLIT })),
  ...era(2014, 2014, () => ({ minutes: 170, sections: two(34, 16, 34, 16, 0), link: OLD, note: SPLIT })),
  ...era(2015, 2019, (y) => ({ minutes: 180, sections: three(34, 32, 34, 60), link: y < 2017 ? OLD : CK(y, y === 2017 ? 'shift-1' : undefined) })),
  ...era(2020, 2020, (y) => ({ minutes: 120, sections: three(26, 24, 26, 40), link: CK(y) })),
  ...era(2021, 2023, (y) => ({ minutes: 120, rated: true, sections: three(24, 20, 22, 40), link: CK(y) })),
  ...era(2024, 2026, (y) => ({ minutes: 120, rated: true, sections: three(24, 22, 22, 40), link: CK(y) })),
];
export const PAPER = Object.fromEntries(PAPERS.map((p) => [p.year, p]));
export const questionsIn = (p) => p.sections.reduce((a, s) => a + s.parts.reduce((b, x) => b + x[1], 0), 0);

// Sites that carry the actual papers. Links only: none of them gives a licence to copy the questions.
export const SOURCES = [
  { name: '2IIM', url: 'https://online.2iim.com/CAT-question-paper/', years: '2017 to 2025', what: 'Solved section by section. The site says no login is needed.' },
  { name: 'Cracku', url: 'https://cracku.in/cat-previous-papers/', years: '1990s to 2008, 2017 to 2026', what: 'Solved papers by slot, with an online test version.' },
  { name: 'CATKing', url: 'https://catking.in/cat-past-papers-and-solutions', years: '1992 to 1999, 2007 to 2023', what: 'PDFs, and the only one here that covers 2009 to 2016.' },
  { name: 'Career Launcher', url: 'https://www.careerlauncher.com/cat-mba/question-paper/', years: '2017 to 2025', what: 'Every slot, with solutions.' },
  { name: 'Hitbullseye', url: 'https://mba.hitbullseye.com/cat/cat-question-papers.php', years: '2017 to 2025', what: 'PDFs by slot, with answer keys from 2021.' },
  { name: 'Official CAT site', url: 'https://iimcat.ac.in', years: 'Current year', what: 'Notices, the exam date and the official format. Check here first.' },
];
