// Builds public/js/data/open.js from the AQuA-RAT files (Apache-2.0, https://github.com/google-deepmind/AQuA).
// Only questions that were solved again by hand are listed; the explanations are our own.
// Usage: node scripts/import-open.mjs <folder with test.json and dev.json>
import fs from 'node:fs';
import path from 'node:path';
const KEEP = {
  t3: ['prob', 'It is largest when one event sits inside the other. The chance that at least one occurs is then 0.74, leaving 0.26.'],
  t8: ['sets', 'At least 45% attended the prom, so at most 55% did neither. This is reached if every debater also attended: 55% of 200 = 110.'],
  t11: ['percent', '72 is 2% of the non-defective staplers, so there were 3,600 of those. They are 90% of the total: 4,000.'],
  t22: ['mixture', 'Tea left = 50% × 0.85 × 0.85 × 0.90 = 32.51%.'],
  t23: ['hcf', 'The total must be a multiple of LCM(16, 10, 8) = 80. The largest four-digit multiple is 9920 and the smallest 1040: difference 8880.'],
  t28: ['tsd', 'D/4 − D/6 = 12, so D/12 = 12 and D = 144 km.'],
  t30: ['pl', '1.6 × 0.8 = 1.28 of cost, which is 28% more.'],
  t36: ['pl', 'The extra 2% discount costs ₹15, so 1% is ₹7.50 and the marked price is ₹750.'],
  t37: ['linear', '7/8 − 7/18 = 35/72. So the number is 770 × 72/35 = 1584.'],
  t39: ['tsd', 'For equal distances: 4 ÷ (1/200 + 1/400 + 1/600 + 1/800) = 384 km/h.'],
  t41: ['work', 'A works 5 hours in all and fills 5/8. B fills the other 3/8 in 3 hours, so B needs 8 hours alone.'],
  t44: ['sets', '80% of swimmers are also chess members. 0.8 × S = 24%, so S = 30%.'],
  t57: ['percent', '90% are vanilla, and 10% of those are not squashed: 9%.'],
  t58: ['progressions', 'The net gain is 1 m a day. After 27 days the frog is at 27 m, and on day 28 it jumps out.'],
  t63: ['average', 'If n innings were played earlier, 51n + 78 = 54(n + 1), so n = 8. Total 9.'],
  t65: ['quadratic', 'b(4b + 1) = 150 gives b = 6 and length 25. Perimeter = 62 m.'],
  t71: ['ratio', 'With train fare T, 6 people by bus pay 3 × 4T/3 = 4T and 8 by train pay 8T. 12T = 1512, T = 126.'],
  t75: ['tsd', 'While the plane covers 10 units the ship covers 1. The gap of 180 is 9 units, so they meet at 200 miles.'],
  t83: ['quadratic', 'The rectangle has area 140 = s(s − 4), so s = 14 and the perimeter was 56.'],
  t85: ['base', '99(a − c) + 396c = 990 gives a + 3c = 10. With a > c and M over 300: (7, 1) and (4, 2). b is free: 2 × 10 = 20.'],
  t93: ['sets', 'The overlap cannot exceed the smaller group, which is 20 fiction books.'],
  t95: ['quadratic', '96/(n − 4) − 96/n = 4 gives n = 12, so 8 attended.'],
  t97: ['ratio', 'If a nephew gets x: 25x + 16x + 2x = 43x = 8600, x = 200. Each daughter gets ₹800.'],
  t101: ['progressions', 'n/2 × [14 + (n − 1)/4] = 250 gives n² + 55n = 2000, so n = 25.'],
  t105: ['linear', 'M + J/2 = 75 and J + M/3 = 75. Substituting, J = 60.'],
  t109: ['circles', 'AB = BC = 80°. Arc ABD = 80 + 150 = 230°, so minor arc AD = 360 − 230 = 130°.'],
  t110: ['sets', 'At least one vacation: 80%. Less winter 75% leaves 5% for summer only.'],
  t113: ['mensuration', '300 rpm for half a minute is 150 turns of 2π × 10 cm: 3000π cm.'],
  t116: ['ratio', 'C’s share is 2/5. 120x = 0.4(480 + 600 + 120x) gives x = 6 months, so C joined after 6 months, which is 4 after B.'],
  t120: ['ratio', '(64 + x)/(40 + x) = 4/3 gives x = 32. Total = 96 + 72 = 168.'],
  t126: ['mixture', 'Zinc = 40 × 6/15 + 60 × 7/18 = 16 + 23⅓ = 39⅓ of 100. Zinc : copper = 59 : 91.'],
  t134: ['linear', 'The extra ₹24,000 came at ₹60 each: 400 employees.'],
  t136: ['linear', '4a + 5b = 68. For the fewest copper coins, a = 2 and b = 12.'],
  t141: ['triangles', 'Similar triangles: 17.5/40.25 = h/28.75, so h = 12.5 m.'],
  t143: ['prob', 'P(neither) = 0.04 = 0.4 × P(not B), so P(not B) = 0.1 and P(B) = 0.9.'],
  t145: ['pnc', 'Pigeonhole: five colours, so five ties could all differ. The sixth must match one.'],
  t149: ['tsd', 'By 7 am M has covered half. The rest closes at 1/4 + 2/7 = 15/28 per hour: 14/15 hour = 56 minutes.'],
  t156: ['pnc', 'There were 10 × 5 = 50 choices, two from each student: 25 students.'],
  t158: ['pnc', 'In any arrangement the three named speakers appear in one of 3! orders, and only one is allowed: 10!/6.'],
  t161: ['mixture', 'Remove x kg: 0.3(10 − x) + x = 5, so 0.7x = 2 and x = 20/7.'],
  t163: ['hcf', 'HCF(28, 98) = 14 bouquets.'],
  t179: ['percent', 'Biographies: 66%/3 = 22%. 34/22 ≈ 1.5.'],
  t186: ['races', 'The train needs 3 s to get its own length past a point. The front takes 30 s to cover the mile, and the tail 3 s more: 33 s.'],
};
const dir = process.argv[2], rows = fs.readFileSync(path.join(dir, 'test.json'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\s+/g, ' ').trim();
const out = Object.entries(KEEP).map(([id, [topic, sol]]) => {
  const r = rows[+id.slice(1)], opts = r.options.map((o) => esc(o.replace(/^[A-E]\)\s*/, ''))), right = opts['ABCDE'.indexOf(r.correct)];
  return [topic, esc(r.question), [right, ...opts.filter((o) => o !== right)], sol, id];
});
fs.writeFileSync('public/js/data/open.js', `// Generated by scripts/import-open.mjs. Questions from AQuA-RAT, copyright 2017 Google Inc., Apache License 2.0.\n// Explanations rewritten. [topic, question, [right, ...wrong], explanation, source id]\nexport const OPEN = ${JSON.stringify(out, null, 1)};\n`);
console.log(out.length, 'questions written');
