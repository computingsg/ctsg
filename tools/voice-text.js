// Writes the words for each voice clip as JSON: { "steps-1": "...", "steps-1-q1": "...", "steps-1-idea": "..." }.
// Usage: node tools/voice-text.js > clips.json
const fs = require('fs'), path = require('path');
const { ACTIVITIES, CC, CT, LABS, SKILLS, STEMS, MISSIONS } = new Function(['content.js', 'labs.js', 'practice.js', 'missions.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n') + ';return { ACTIVITIES, CC, CT, LABS, SKILLS, STEMS, MISSIONS };')();
const speak = t => t.replace(/ŷ = a \+ bx/g, 'y hat equals a, plus b x,').replace(/n² \+ n \+ 41/g, 'n squared plus n plus 41').replace(/hour >= 18/g, 'hour is at least 18').replace(/\(not A\) and \(not B\)/g, 'not A, and not B').replace(/“not \(A or B\)”/g, 'not, open bracket, A or B, close bracket').replace(/\$(\d+)/g, '$1 dollars').replace(/(\d) cm\b/g, '$1 centimetres').replace(/y − ŷ/g, 'y minus y hat').replace(/ − /g, ' minus ').replace(/HDB/g, 'H D B').replace(/妈妈, menulis or மீன்/g, 'Chinese, Malay or Tamil').replace(/Syonan-to/g, 'Show-nan toe').replace(/comes A again/g, 'comes A, again').replace(/\bsatay\b/g, 'sah-tay').replace(/\bGIS\b/g, 'G I S').replace(/18\/24/g, '18 out of 24').replace(/ŷ = 20 \+ 3x/g, 'y hat equals 20 plus 3 x').replace(/y − ŷ/g, 'y minus y hat')
  .replace(/\(10, 47\)/g, '10, 47').replace(/−p log₂ p/g, 'minus p, log base 2 of p').replace(/n log₂ n/g, 'n, log base 2 of n').replace(/log₂/g, 'log base 2 of').replace(/49 \+ 48 \+ … \+ 1/g, '49 plus 48, and so on, plus 1')
  .replace(/r = 0\.9/g, 'r equals 0.9').replace(/n = /g, 'n equals ').replace(/([A-D]) = 0\b/g, '$1 is zero').replace(/B = 10,/g, 'B is one zero,').replace(/C = 110/g, 'C is one one zero').replace(/D = 111/g, 'D is one one one').replace(/B = 01/g, 'B is zero one').replace(/C = 1\b/g, 'C is one')
  .replace(/AAAABBCD/g, 'the message A, A, A, A, B, B, C, D').replace(/“longest = gap”/g, '“longest equals gap”').replace(/(\d)°C/g, '$1 degrees').replace(/0s and 1s/g, 'zeros and ones').replace(/\b0 1 1 0\b/g, 'zero, one, one, zero').replace(/\b1 0 0 1\b/g, 'one, zero, zero, one').replace(/\b1 1 0 0\b/g, 'one, one, zero, zero').replace(/…/g, '...').replace(/\bZ\b/g, 'zed').replace(/\bA(?=,| (?:is|becomes|to|and|or|AND)\b)/g, 'eigh').replace(/[“”]/g, '"').replace(/’/g, "'");
const out = {};
for (const [id, a] of Object.entries(ACTIVITIES)) {
  const b = +id.split('-')[1];
  out[id] = speak(a.hook);
  a.qs.forEach((q, i) => {
    let t = q.q;
    // Younger pupils also hear the choices, in the order shown on the page.
    if (b <= 2 && q.opts) { const n = q.opts.length, turn = (i * 2 + id.length + b) % n; t += ' ' + q.opts.map((_, k) => q.opts[(k + turn) % n]).map((o, k) => (k === n - 1 ? 'Or: ' : '') + o + '.').join(' '); }
    out[`${id}-q${i + 1}`] = speak(t);
  });
  out[id + '-idea'] = speak(a.idea);
  out[id + '-together'] = speak(CC[id][1]);
  out[id + '-ct'] = speak(`${SKILLS[CT[id][0]][0]}. ${CT[id][1]}`);
}
for (const [id, l] of Object.entries(LABS)) { out[id] = speak(l.hook); out[id + '-how'] = speak(l.how); }
for (const [id, a] of Object.entries(STEMS)) a.forEach((q, i) => { out[`${id}-p${i + 1}`] = speak(q); });
for (const [id, m] of Object.entries(MISSIONS)) out[id] = speak(m.shows ? `${m.story} ${m.shows}.` : m.story);
// Lab names have no number, so voice.py needs the level: it reads "_slow".
out._slow = Object.keys(LABS).filter(id => LABS[id].b <= 2);
console.log(JSON.stringify(out, null, 1));
