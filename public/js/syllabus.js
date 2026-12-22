// The full CAT syllabus as a work breakdown structure: section > module > topic > subtopic > task.
// Task ids are saved in people's progress, so keep ids stable when editing.
import { OMET_TOPICS } from './data/omet.js';
import { READS, GENRES } from './data/reads.js';

export const SECTIONS = {
  VARC: { name: 'Verbal Ability & Reading Comprehension', short: 'VARC', easy: 'English', n: 1 },
  DILR: { name: 'Data Interpretation & Logical Reasoning', short: 'DILR', easy: 'Puzzles and data', n: 2 },
  QA: { name: 'Quantitative Ability', short: 'Quant', easy: 'Maths', n: 3 },
};

// [id, name, weight in recent papers (1-3), [subtopics], question bank for topics that are not passages, sets or sums]
// New modules go at the end of a section, so that existing topic codes stay the same.
const TREE = {
  VARC: {
    'Reading comprehension': [
      ['rc-main', 'Main idea & primary purpose', 3, ['Finding the thesis', 'Mapping each paragraph', 'Title and purpose questions', 'Too broad / too narrow traps', 'Reading speed and choosing passages']],
      ['rc-inference', 'Inference & implication', 3, ['Stated vs implied', '"Must be true" test', 'Strengthen and weaken', 'Applying the author’s logic elsewhere', 'Assumptions and flaws']],
      ['rc-detail', 'Detail, EXCEPT & NOT questions', 2, ['Locating evidence fast', 'EXCEPT / NOT routines', 'Paraphrase matching']],
      ['rc-tone', 'Tone, attitude & style', 1, ['Tone vocabulary', 'Author vs quoted voices', 'Irony and qualification', 'Literary devices']],
      ['rc-structure', 'Structure & vocabulary in context', 2, ['Role of an example or paragraph', 'Words in context', 'Argument maps', 'Linking words and signposts']],
    ],
    'Verbal ability': [
      ['va-jumble', 'Para jumbles', 3, ['Openers and closers', 'Pronoun and noun links', 'Time and logic chains', 'TITA jumbles without options']],
      ['va-cloze', 'Cloze paragraphs', 3, ['Reading the whole paragraph first', 'Word partners and shades of meaning', 'Logic words and contrast', 'Checking the four-digit answer']],
      ['va-odd', 'Odd sentence out', 1, ['Finding the common thread', 'Same topic, different point', 'Five-sentence sets']],
      ['va-summary', 'Para summary', 3, ['Core claim plus qualifier', 'Distortion and omission traps', 'Choosing between two close options']],
      ['va-place', 'Sentence placement & completion', 1, ['Before-and-after linkage', 'Finding the gap', 'Paragraph completion']],
    ],
    'Critical reasoning & language': [
      ['vr-critical', 'Critical reasoning', 2, ['Conclusions and assumptions', 'Strengthen and weaken arguments', 'Spotting the flaw'], 'or-critical'],
      ['vr-grammar', 'Grammar & usage', 1, ['Agreement and tenses', 'Modifiers and parallel structure', 'Prepositions and idioms'], 'ol-grammar'],
      ['vr-vocab', 'Vocabulary', 1, ['Meaning from context', 'Word roots', 'Opposites and shades of meaning'], 'ol-vocab'],
      ['vr-pairs', 'Word pairs & analogies', 1, ['Naming the relationship', 'Degree and part–whole pairs'], 'ol-analogy'],
    ],
  },
  DILR: {
    'Data interpretation': [
      ['di-table', 'Tables & caselets', 3, ['Reading tables quickly', 'Growth, share and ratio', 'Missing-data tables', 'Caselets into tables']],
      ['di-chart', 'Bar & line charts', 2, ['Grouped and stacked bars', 'Line trends and slopes', 'Approximation that is safe', 'Scatter and bubble charts', 'Radar charts']],
      ['di-pie', 'Pie charts & percentage data', 1, ['Angles and shares', 'Two-pie comparison', 'Mixed charts']],
      ['di-quant', 'Number-based logic', 3, ['Distinct-value puzzles', 'Bounds and extremes', 'Cubes and painted faces', 'Coins, scores and tokens']],
      ['di-suff', 'Data sufficiency', 2, ['The answer-choice routine', 'Testing each statement alone', 'Combining statements'], 'or-enough'],
    ],
    'Logical reasoning': [
      ['lr-linear', 'Linear arrangements', 2, ['Single row', 'Fixing the anchor clue', 'Counting possible cases', 'Two rows']],
      ['lr-circular', 'Circular arrangements', 1, ['Facing the centre', 'Opposites and neighbours', 'Rotation without repetition']],
      ['lr-grid', 'Grids & matching', 3, ['Two-way grids', 'Three-way matching', 'Negative clues', 'Day-wise schedules']],
      ['lr-rank', 'Ranking & ordering', 2, ['Single ranking', 'Two rankings at once', 'Partial orders']],
      ['lr-venn', 'Venn diagrams & sets', 2, ['Two sets', 'Three sets', 'Minimum and maximum overlap']],
      ['lr-games', 'Games & tournaments', 3, ['Round-robin points tables', 'Knockouts and seeds', 'Reconstructing results', 'Rule games and winning moves']],
      ['lr-network', 'Routes & networks', 2, ['Counting routes', 'Cheapest route', 'Closures and capacity']],
      ['lr-teams', 'Team selection & conditions', 2, ['If–then rules', 'Either–or and at-least rules', 'Counting valid teams', 'Sharing out and distribution']],
      ['lr-truth', 'Truth-teller puzzle sets', 1, ['Truth-tellers and liars', 'One true and one false statement', 'Testing case by case']],
      ['lr-family', 'Family, direction & machine sets', 1, ['Family trees', 'Directions and distances', 'Step-by-step machines']],
    ],
    'Reasoning puzzles': [
      ['rs-binary', 'Truth-tellers & liars', 2, ['Testing one assumption', 'Statements about each other', 'Same type or different'], 'truth'],
      ['rs-syllogism', 'Syllogisms & deductions', 2, ['All, some and no', 'Drawing the circles', 'Definite and possible conclusions'], 'or-syllogism'],
      ['rs-family', 'Blood relations', 1, ['Drawing the family tree', 'Pointing-at-a-photo puzzles'], 'or-family'],
      ['rs-direction', 'Directions & distances', 1, ['Turns and final position', 'Shortest distance'], 'or-direction'],
      ['rs-series', 'Number & letter series', 1, ['Differences and ratios', 'Alternating series', 'Letter positions'], 'or-series'],
      ['rs-code', 'Coding & decoding', 1, ['Letter shifts', 'Number codes', 'Word-for-word codes'], 'or-code'],
      ['rs-calendar', 'Clocks & calendars', 1, ['Angles between hands', 'Days of the week', 'Odd days'], 'or-calendar'],
    ],
  },
  QA: {
    Arithmetic: [
      ['percent', 'Percentages', 3, ['Fractions and multipliers', 'Successive change', 'Population and voting problems', 'Percentage points vs percent', 'Keeping one part constant']],
      ['pl', 'Profit, loss & discount', 3, ['Cost, marked and selling price', 'Successive discounts', 'False weights', 'Mixed-lot profit']],
      ['interest', 'Simple & compound interest', 2, ['SI and CI basics', 'CI–SI difference', 'Instalments', 'Growth, depreciation and half-years']],
      ['ratio', 'Ratio, proportion & partnership', 3, ['Combining ratios', 'Income and expenditure', 'Partnership', 'Variation']],
      ['average', 'Averages', 2, ['Total-first method', 'Deviation method', 'Joining and leaving', 'Weighted averages and extremes']],
      ['mixture', 'Mixtures & alligation', 3, ['Alligation cross', 'Replacement', 'Combining mixtures']],
      ['work', 'Time & work, pipes', 3, ['LCM method', 'Alternate days', 'Men–days', 'Pipes and leaks', 'Sharing wages']],
      ['tsd', 'Time, speed & distance', 3, ['Average speed', 'Relative speed', 'Early and late', 'Meeting points']],
      ['races', 'Trains, boats, races & clocks', 2, ['Trains', 'Boats and streams', 'Races and circular tracks', 'Clocks', 'Escalators', 'Calendars']],
    ],
    Algebra: [
      ['linear', 'Linear equations', 3, ['Two and three variables', 'Integer solutions', 'Consistency of systems', 'Ages, coins and word problems']],
      ['quadratic', 'Quadratic equations', 3, ['Roots and coefficients', 'Nature of roots', 'Integer roots', 'Nested and disguised quadratics', 'Higher-degree equations']],
      ['ineq', 'Inequalities & modulus', 3, ['Sign charts', 'Modulus as distance', 'AM–GM']],
      ['functions', 'Functions & graphs', 2, ['Composition', 'Functional equations', 'Max and min of functions', 'Greatest integer and modulus functions', 'Domain and range']],
      ['logs', 'Logarithms', 3, ['Laws of logs', 'Change of base', 'Log equations and domains', 'Digits and characteristic']],
      ['surds', 'Surds & indices', 2, ['Index laws', 'Nested roots', 'Exponential equations', 'Rationalising and x + 1/x']],
      ['progressions', 'Progressions & series', 3, ['AP', 'GP and infinite GP', 'Common terms', 'Telescoping sums', 'Special series', 'Harmonic progression and means']],
      ['maxima', 'Maxima, minima & polynomials', 2, ['Fixed-sum products', 'Quadratic optimisation', 'Remainder and factor theorem']],
    ],
    'Number system': [
      ['factors', 'Divisibility & factors', 2, ['Divisibility rules', 'Counting factors', 'Factorials and zeros', 'Difference of squares and factor pairs']],
      ['hcf', 'HCF & LCM', 1, ['HCF and LCM basics', 'Same-remainder problems', 'Pairs with given HCF or LCM']],
      ['remainders', 'Remainders & cyclicity', 2, ['Cyclicity', 'Fermat and Euler', 'Chinese remainder', 'Products, factorials and last two digits']],
      ['base', 'Digits & base systems', 1, ['Base conversion', 'Digit reversal', 'Digit counting']],
      ['numbers', 'Integers, primes & decimals', 2, ['Odd, even and signs', 'Primes', 'Fractions and recurring decimals', 'Consecutive numbers', 'Fast calculation']],
    ],
    Geometry: [
      ['triangles', 'Triangles', 3, ['Similarity', 'Area ratios', 'Centres and special lines', 'Integer-sided triangles', 'Pythagoras and area formulas']],
      ['circles', 'Circles', 2, ['Chords', 'Tangents', 'Angles and cyclic quadrilaterals', 'Arcs and sectors']],
      ['polygons', 'Quadrilaterals & polygons', 2, ['Parallelogram family', 'Trapezium', 'Regular polygons']],
      ['coord', 'Coordinate geometry', 2, ['Lines and slopes', 'Areas', 'Modulus graphs and lattice points', 'Circles on the plane']],
      ['mensuration', 'Mensuration', 2, ['Cubes and cuboids', 'Cylinders, cones, spheres', 'Melting and cutting', 'Prisms, pyramids and frustums', 'Paths and plane areas']],
      ['trig', 'Trigonometry basics', 1, ['Ratios and identities', 'Heights and distances']],
    ],
    'Modern maths': [
      ['pnc', 'Permutations & combinations', 2, ['Counting principles', 'Arrangements', 'Selections', 'Identical objects', 'Grid paths, circles and derangements', 'Rank of a word', 'Binomial expansion']],
      ['prob', 'Probability', 1, ['Basic probability', 'Independent events', 'Conditional probability', 'Expected value']],
      ['sets', 'Set theory', 1, ['Two and three sets', 'Minimum and maximum', 'Counting with inclusion–exclusion', 'Subsets']],
    ],
  },
};

// TOPICS are the CAT syllabus. TOPIC also names the topics that only other exams ask.
export const TOPICS = [];
export const TOPIC = Object.fromEntries(OMET_TOPICS.map((t) => [t.id, t]));
for (const [sec, modules] of Object.entries(TREE)) {
  Object.entries(modules).forEach(([module, topics], m) => {
    topics.forEach(([id, name, weight, subs, bank], t) => {
      TOPICS.push((TOPIC[id] = { id, name, weight, subs, bank, sec, module, code: `${SECTIONS[sec].n}.${m + 1}.${t + 1}` }));
    });
  });
}

// ---------- tasks ----------
const T = (id, sec, topic, kind, title, min, qs, go) => ({ id, sec, topic, kind, title, min, qs, go });
const learn = {}, revise = {}, polish = {};
for (const sec of Object.keys(SECTIONS)) { learn[sec] = []; revise[sec] = []; polish[sec] = []; }

for (const t of TOPICS) {
  const { sec, id } = t;
  t.subs.forEach((sub, i) => {
    learn[sec].push(T(`${id}.${i}.learn`, sec, id, 'learn', `Read the lesson: ${sub}`, sec === 'QA' ? 40 : 30, 0, `#/topic/${id}/${i}`));
    if (sec === 'QA') learn[sec].push(T(`${id}.${i}.drill`, sec, id, 'practice', `Answer 12 questions: ${sub}`, 40, 12, `sub:${id}.${i}:12`));
    if (sec === 'DILR' && t.bank) {
      learn[sec].push(T(`${id}.${i}.a`, sec, id, 'practice', `Answer 10 questions: ${sub}`, 30, 10, `practice:${id}:10`));
    } else if (sec === 'DILR') {
      learn[sec].push(T(`${id}.${i}.a`, sec, id, 'practice', `Solve 2 puzzles, no time limit: ${sub}`, 35, 10, `sub:${id}.${i}:10`));
      learn[sec].push(T(`${id}.${i}.b`, sec, id, 'practice', `Solve 2 puzzles in 24 minutes: ${sub}`, 30, 10, `sub:${id}.${i}:10`));
    }
    if (sec === 'VARC') {
      learn[sec].push(T(`${id}.${i}.a`, sec, id, 'practice', `Answer 8 questions: ${sub}`, 35, 8, `practice:${id}:8`));
      learn[sec].push(T(`${id}.${i}.b`, sec, id, 'review', `Fix your mistakes: ${sub}`, 25, 0, '#/mistakes'));
    }
  });
  const n = sec === 'QA' ? 12 : sec === 'DILR' ? 10 : 8;
  learn[sec].push(T(`${id}.test`, sec, id, 'test', `Take the chapter test: ${t.name}`, 35, n, `test:${id}:${n}`));
  revise[sec].push(T(`${id}.rev1`, sec, id, 'revise', `Revise ${t.name}: check your notes, then answer ${n} questions`, sec === 'QA' ? 50 : 40, n, `drill:${id}:${n}`));
  if (sec === 'QA') polish[sec].push(T(`${id}.rev2`, sec, id, 'revise', `Quick revision of ${t.name}: write the formulas, then answer 8 questions`, 25, 8, `drill:${id}:8`));
}
// Reading is a habit, so it is threaded evenly through all of VARC.
const reading = Array.from({ length: 150 }, (_, i) =>
  T(`read.${i + 1}`, 'VARC', null, 'read', `Read a short essay: “${READS[i % READS.length][0]}”`, 30, 0, `#/read/${i + 1}`));
for (let i = 0; i < 30; i++) revise.VARC.push(T(`varc.mix.${i + 1}`, 'VARC', null, 'practice', `Read 2 passages and answer 8 questions (set ${i + 1})`, 40, 8, 'mix:VARC:8'));
for (let i = 0; i < 70; i++) revise.DILR.push(T(`dilr.mix.${i + 1}`, 'DILR', null, 'practice', `Look at 4 puzzles and solve the 2 easiest (set ${i + 1})`, 45, 10, 'mix:DILR:20'));
for (let i = 0; i < 25; i++) revise.QA.push(T(`qa.mix.${i + 1}`, 'QA', null, 'practice', `Answer 15 mixed maths questions (set ${i + 1})`, 40, 15, 'mix:QA:15'));

function interleave(a, b) {
  const out = [];
  let j = 0;
  a.forEach((x, i) => {
    out.push(x);
    while (j < b.length && (j + 0.5) / b.length <= (i + 1) / a.length) out.push(b[j++]);
  });
  return out.concat(b.slice(j));
}
const mixed = (sec) => {
  const topicRev = revise[sec].filter((t) => t.topic), mix = revise[sec].filter((t) => !t.topic);
  return topicRev.length >= mix.length ? interleave(topicRev, mix) : interleave(mix, topicRev);
};
export const TASKS = [
  ...interleave([...learn.VARC, ...mixed('VARC')], reading),
  ...learn.DILR, ...mixed('DILR'),
  ...learn.QA, ...mixed('QA'), ...polish.QA,
];

// ---------- tests: `at` is the position in the plan, 0 = first day, 1 = last day ----------
const mockAt = [0, 0.13, 0.24, 0.33, 0.41, 0.48, 0.54, 0.59, 0.63, 0.665, 0.69, 0.715, 0.74, 0.765, 0.79, 0.81, 0.835, 0.86, 0.88, 0.905, 0.93, 0.955, 0.975];
export const TESTS = [];
mockAt.forEach((at, i) => {
  const n = i + 1;
  TESTS.push({ ...T(`mock.${n}`, 'TEST', null, 'mock', i ? `Take full mock test ${n}` : 'Take your first full mock test, to see where you stand', 120, 68, `mock:${n}`), at });
  TESTS.push({ ...T(`mock.${n}.fix`, 'TEST', null, 'review', `Go over mock ${n}: solve what you got wrong`, 90, 0, '#/tests'), at: Math.min(1, at + 0.008) });
});
for (let i = 0; i < 36; i++) {
  const sec = ['QA', 'DILR', 'VARC'][i % 3], n = Math.floor(i / 3) + 1;
  TESTS.push({ ...T(`sect.${sec}.${n}`, 'TEST', null, 'sectional', `Take a 40-minute ${SECTIONS[sec].easy} test (number ${n})`, 40, sec === 'VARC' ? 24 : 22, `sectional:${sec}:${n}`), at: 0.2 + (0.76 * i) / 35 });
}
TESTS.sort((a, b) => a.at - b.at);

export const ALL = [...TASKS, ...TESTS];
export const TASK = Object.fromEntries(ALL.map((t) => [t.id, t]));
