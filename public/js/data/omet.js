// Exams other than CAT: their formats, and the short tests on what they ask beyond CAT.
// Formats as reported for the 2026-27 season; check each exam's own site before you sit it.
// A part is [kind, questions]; engine.js knows how to write each kind.
export const OMET_TOPICS = [
  ['or-series', 'Number and letter series', 'Reasoning'], ['or-code', 'Coding and decoding', 'Reasoning'], ['or-family', 'Family relations', 'Reasoning'], ['or-direction', 'Directions', 'Reasoning'], ['or-order', 'Order and ranking', 'Reasoning'],
  ['or-syllogism', 'Statements and conclusions', 'Reasoning'], ['or-enough', 'Data sufficiency', 'Reasoning'], ['or-calendar', 'Clocks and calendars', 'Reasoning'], ['or-figure', 'Figure series', 'Reasoning'], ['or-critical', 'Critical reasoning', 'Reasoning'],
  ['ol-vocab', 'Vocabulary', 'Language'], ['ol-grammar', 'Grammar and usage', 'Language'], ['ol-analogy', 'Word pairs', 'Language'],
  ['gk-biz', 'Business and economy', 'General awareness'], ['gk-india', 'India', 'General awareness'], ['gk-world', 'The world', 'General awareness'], ['gk-sci', 'Science and technology', 'General awareness'],
  ['ob-startup', 'Innovation and entrepreneurship', 'Management'], ['ob-ethics', 'Ethics and values', 'Management'], ['ob-decision', 'Decision making', 'Management'],
].map(([id, name, module]) => ({ id, name, module, sec: 'OMET', subs: [name], weight: 1 }));

const S = (name, parts, minutes = 0) => ({ sec: 'OMET', name, minutes, parts });
export const OMETS = {
  snap: { name: 'SNAP', for: 'Symbiosis institutes', papers: 15, extra: 4, minutes: 60, right: 1, wrong: 0.25, sections: [S('General English', [['english', 10]]), S('Analytical and logical reasoning', [['reason', 17], ['critical', 3]]), S('Quant, DI and data sufficiency', [['quick', 14], ['enough', 2], ['di', 4]]), S('Ethics, morality and values', [['ethics', 10]])], about: 'SNAP added the ethics section in 2026.' },
  xat: { name: 'XAT', for: 'XLRI and others', papers: 10, extra: 4, minutes: 170, right: 1, wrong: 0.25, skip: [12, 0.1], sections: [S('Verbal and logical ability', [['rc', 12], ['critical', 6], ['va', 4], ['english', 4]]), S('Decision making', [['cases', 15], ['ethics', 6]]), S('Quant and data interpretation', [['quant', 20], ['di', 8]])], about: 'This is Part 1. Part 2 is 20 general knowledge questions in 10 minutes, which do not count towards the percentile: take a general awareness test for it. Sources differ on how many blanks are free (8 or 12); this uses the newer 12. The real paper has five options a question.' },
  nmat: { name: 'NMAT', for: 'NMIMS and others', papers: 10, minutes: 120, right: 3, wrong: 0, sections: [S('Language skills', [['rc', 8], ['va', 8], ['english', 20]], 28), S('Quantitative skills', [['quick', 22], ['di', 10], ['enough', 4]], 52), S('Logical reasoning', [['reason', 22], ['critical', 6], ['lr', 8]], 40)], about: 'The real test adjusts its difficulty as you answer, and lets you choose the order of the sections. This one does neither.' },
  cmat: { name: 'CMAT', for: 'AICTE-approved colleges', papers: 10, minutes: 180, right: 4, wrong: 1, sections: [S('Quantitative techniques and DI', [['quick', 15], ['di', 5]]), S('Logical reasoning', [['reason', 15], ['lr', 5]]), S('Language comprehension', [['rc', 8], ['english', 12]]), S('General awareness', [['gk', 20]]), S('Innovation and entrepreneurship', [['startup', 20]])], about: 'General awareness here keeps to settled facts, so read the news as well.' },
  cet: { name: 'MAH-CET', for: 'colleges in Maharashtra', papers: 10, minutes: 120, right: 1, wrong: 0, sections: [S('Logical reasoning', [['reason', 34], ['critical', 6], ['lr', 20]]), S('Abstract reasoning', [['figure', 10]]), S('Quantitative aptitude', [['quick', 30], ['di', 10]]), S('Verbal ability and reading', [['rc', 16], ['english', 20], ['va', 4]])], about: 'The 2027 pattern was reported as cut to 150 questions in 120 minutes. The real paper has five options a question.' },
  mat: { name: 'MAT', for: 'many private B-schools', papers: 10, minutes: 120, right: 1, wrong: 0.25, sections: [S('Language comprehension', [['rc', 12], ['english', 14], ['va', 4]]), S('Mathematical skills', [['quick', 30]]), S('Data analysis and sufficiency', [['di', 20], ['enough', 10]]), S('Intelligence and critical reasoning', [['reason', 20], ['critical', 5], ['lr', 5]]), S('Economic and business environment', [['business', 30]])], about: 'Sources disagree on the length of this test; most say 120 minutes.' },
};

const K = (name, papers, minutes, parts, about, wrong = 0.25) => ({ name, papers, about, minutes, right: 1, wrong, sections: [S(name, parts, minutes)] });
export const SKILLS = {
  ga: K('General awareness', 5, 15, [['gk', 25]], 'Business, India, the world and science. No question appears in two of these tests.'),
  reasoning: K('Reasoning', 40, 20, [['reason', 20]], 'Series, codes, families, directions, ranking, conclusions and calendars.'),
  figures: K('Abstract reasoning', 20, 10, [['figure', 10]], 'Find the figure that comes next.', 0),
  sufficiency: K('Data sufficiency', 20, 15, [['enough', 10]], 'Decide whether the facts are enough. You need not find the answer.'),
  english: K('Vocabulary and grammar', 5, 12, [['english', 20]], 'Meanings, opposites, usage and word pairs.'),
  critical: K('Critical reasoning', 2, 18, [['critical', 12]], 'Assumptions, flaws, and what strengthens or weakens an argument.'),
  decisions: K('Decision making', 3, 30, [['cases', 15]], 'Five short cases, as in XAT.'),
  ethics: K('Ethics and values', 2, 12, [['ethics', 12]], 'Choose the best action in a situation, as in SNAP.'),
  startup: K('Innovation and entrepreneurship', 2, 15, [['startup', 20]], 'The CMAT section on start-ups, funding and ideas.'),
};

// Tests on one topic at the easier end, and hard ones on a whole area.
export const FOUNDATION = { QA: [5, 10, 20], DILR: [5, 10, 25], VARC: [2, 8, 16] };   // papers, questions, minutes
export const ADVANCED = { QA: ['Quant', 'QA', 40, 22, 40], DI: ['Data interpretation', 'DILR', 20, 20, 30], LR: ['Logical reasoning', 'DILR', 20, 20, 30], VARC: ['Reading', 'VARC', 10, 16, 26] };   // name, section, papers, questions, minutes

// Dated mocks: a new one every second Sunday from 24 January, then every Sunday from August. Each stays open for four days.
const plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const LIVE = [...Array.from({ length: 14 }, (_, i) => plus('2027-01-24', 14 * i)), ...Array.from({ length: 14 }, (_, i) => plus('2027-08-01', 7 * i))].map((from, i) => ({ n: i + 1, from, to: plus(from, 3) }));
