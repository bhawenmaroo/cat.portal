// What to do in each daily task, in two or three short steps, and the score to aim for.
import { TOPIC } from './syllabus.js';
import { READS } from './data/reads.js';

const QUIZ = { QA: 4, DILR: 5, VARC: 4 };
// Topics with their own question bank, and all of VARC, are practised as a whole topic.
const whole = (t) => t.sec === 'VARC' || t.bank;
export const quickSpec = (t, i) => (whole(t) ? `practice:${t.id}:${QUIZ[t.sec]}` : `sub:${t.id}.${i}:${QUIZ[t.sec]}`);
export const practiceSpec = (t, i) => (whole(t) ? `practice:${t.id}:${t.sec === 'VARC' ? 8 : 10}` : `sub:${t.id}.${i}:${t.sec === 'QA' ? 12 : 10}`);
const start = (spec, text) => `<button type="button" class="link" data-act="start" data-spec="${spec}">${text}</button>`;
const lesson = (t, i, text = 'the lesson') => `<a href="#/topic/${t.id}/${i}">${text}</a>`;

// Each essay comes round three times, with a different exercise.
export const ROUNDS = [
  { name: 'Find the main point', steps: ['Read the essay once.', 'Without looking, write its main point in 3 lines.', 'Open the model answer and compare.'], done: 'your 3 lines say the same thing as the model answer.' },
  { name: 'Read it faster', steps: ['Read the essay once in about 90 seconds.', 'Without looking, write its main point in 3 lines.', 'Read it again slowly. Add what you missed.'], done: 'you caught the main point on the fast reading.' },
  { name: 'Disagree with it', steps: ['Read the essay once.', 'Write 2 lines on why the author could be wrong.', 'Write 1 line on how the author would reply.'], done: 'you have written both sides.' },
];
export const readOf = (n) => ({ essay: READS[(n - 1) % READS.length], index: (n - 1) % READS.length, round: Math.min(2, Math.floor((n - 1) / READS.length)) });

const right = (r, n) => `Goal: ${r} of ${n} right`;
const FIX = 'Read the solution of each one you got wrong.';
const PASS = { QA: [8, 12], DILR: [7, 10], VARC: [5, 8] };

function topicTask(t, rest) {
  const [a, b] = rest.split('.'), sec = t.sec, i = +a, [r, n] = PASS[sec], again = `Fewer? Read ${lesson(t, i)} again and retry tomorrow.`;
  if (b === 'learn') return { button: 'Read lesson', aim: '', steps: ['Read the lesson. It is one short page.', 'Try the 2 examples yourself before you open the solutions.', `Answer the ${start(quickSpec(t, i), `${QUIZ[sec]} check questions`)}.`], done: `you get ${QUIZ[sec] - 1} of the ${QUIZ[sec]} check questions right.` };
  if (b === 'drill') return { button: 'Start questions', aim: right(9, 12), steps: ['Answer 12 questions. There is no time limit.', 'Stuck for 4 minutes? Skip it.', FIX], done: `you get 9 right. ${again}` };
  if (sec === 'DILR' && b === 'a' && t.bank) return { button: 'Start questions', aim: right(8, 10), steps: ['Answer 10 short questions. There is no time limit.', 'Use pen and paper. Write each step.', FIX], done: `you get 8 right. ${again}` };
  if (sec === 'DILR' && b === 'a') return { button: 'Start puzzles', aim: right(8, 10), steps: ['Solve 2 puzzles with 5 questions each. There is no time limit.', 'Draw a table or picture first. Then answer.', FIX], done: `you get 8 right. ${again}` };
  if (sec === 'DILR') return { button: 'Start puzzles', aim: right(7, 10), steps: ['Solve 2 puzzles with 5 questions each.', 'Spend 12 minutes on each puzzle, then move on.', FIX], done: 'you get 7 right in 24 minutes.' };
  if (sec === 'VARC' && b === 'a') return { button: 'Start questions', aim: right(6, 8), steps: ['Answer 8 questions. There is no time limit.', t.bank ? 'Read all the options before you choose.' : 'Pick the answer you can prove from the text.', FIX], done: `you get 6 right. ${again}` };
  if (sec === 'VARC' && b === 'b') return { button: 'Open mistakes', aim: '', steps: ['Open the Mistakes page and answer what is due.', `Nothing there? Answer ${start(quickSpec(t, i), '4 new questions')} instead.`, 'Write one line: what will you do differently next time?'], done: 'no question is left due.' };
  if (a === 'test') return { button: 'Start test', aim: right(r, n), steps: [`Answer ${n} questions on the whole chapter. The clock is on.`, FIX], done: `you get ${r} right. Fewer? Read the <a href="#/topic/${t.id}">chapter</a> again and take the test once more.` };
  if (a === 'rev1') return { button: 'Start questions', aim: right(r, n), steps: [`Write down what you remember of this chapter. Check it against the <a href="#/topic/${t.id}">notes</a>.`, `Answer ${n} harder questions. The clock is on.`, FIX], done: `you get ${r} right.` };
  return { button: 'Start questions', aim: right(6, 8), steps: [`Write the formulas from memory. Check them against the <a href="#/topic/${t.id}">notes</a>.`, 'Answer 8 questions. The clock is on.'], done: 'you get 6 right.' };
}

export function guideFor(task) {
  const { id, topic, kind } = task;
  if (topic) return topicTask(TOPIC[topic], id.slice(topic.length + 1));
  if (kind === 'read') return { button: 'Read essay', aim: '', ...ROUNDS[readOf(+id.split('.')[1]).round] };
  if (id.startsWith('varc.mix')) return { button: 'Start reading', aim: right(6, 8), steps: ['Read 2 passages and answer 8 questions.', 'Spend 10 minutes on each passage.', FIX], done: 'you get 6 right in 20 minutes.' };
  if (id.startsWith('dilr.mix')) return { button: 'Start puzzles', aim: 'Goal: 2 puzzles fully right', steps: ['Look at all 4 puzzles for 5 minutes. Do not solve yet.', 'Solve the 2 that look easiest. Skip the other 2.', FIX], done: '2 puzzles are fully right.' };
  if (id.startsWith('qa.mix')) return { button: 'Start questions', aim: right(11, 15), steps: ['Answer the easy ones first.', 'Come back for the rest. Spend 2 minutes at most on each.', FIX], done: 'you get 11 right.' };
  if (kind === 'mock') return { button: 'Start mock', aim: '', steps: ['Keep 2 hours free, with paper and a pen.', 'Take the whole test in one sitting, like the real exam.'], done: 'you submit it. Look at the solutions in the next task.' };
  if (id.endsWith('.fix')) return { button: 'Open my tests', aim: '', steps: ['Open the mock from the list and press Review.', 'Solve each wrong or blank question again. Then read its solution.', 'Write 2 things you will do differently next time.'], done: 'you understand every question you missed.' };
  if (kind === 'sectional') return { button: 'Start test', aim: '', steps: ['Take one section of CAT: 40 minutes, no break.', FIX], done: 'you submit it and have read the solutions.' };
  return null;
}
