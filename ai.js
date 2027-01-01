// The Learning column: how machines learn, what they get wrong, and how people stay in charge.
// Nothing here calls an online AI service. Every small model runs, and can be inspected, on this page.

// ---------- P1–2: teach the robot what a fruit is ----------
// The robot compares colour, shape and stalk with the nearest examples it was shown.
const THINGS = {
  apple: ['🍎', 'red', 'round', 1, 1], strawberry: ['🍓', 'red', 'pointed', 1, 1], cherries: ['🍒', 'red', 'round', 1, 1], banana: ['🍌', 'yellow', 'long', 1, 1], pineapple: ['🍍', 'yellow', 'long', 1, 1],
  orange: ['🍊', 'orange', 'round', 1, 1], pear: ['🍐', 'green', 'pointed', 1, 1], melon: ['🍈', 'green', 'round', 1, 1],
  balloon: ['🎈', 'red', 'round', 0, 0], car: ['🚗', 'red', 'box', 0, 0], basketball: ['🏀', 'orange', 'round', 0, 0], pencil: ['✏️', 'yellow', 'long', 0, 0], bus: ['🚌', 'yellow', 'box', 0, 0], frog: ['🐸', 'green', 'round', 0, 0], shirt: ['👕', 'blue', 'box', 0, 0], book: ['📕', 'red', 'box', 0, 0],
};
const thingGap = (a, b) => (a[1] !== b[1] ? 2 : 0) + (a[2] !== b[2] ? 2 : 0) + (a[3] !== b[3] ? 1 : 0);
// Returns 1 (fruit), 0 (not fruit) or null when the nearest examples disagree.
function guessThing(name, taught) {
  const near = Object.entries(taught).filter(([n]) => n !== name).map(([n, lab]) => ({ n, lab, d: thingGap(THINGS[name], THINGS[n]) }));
  if (!near.length) return { lab: null, near: [] };
  const min = Math.min(...near.map(x => x.d)), best = near.filter(x => x.d === min), labs = new Set(best.map(x => x.lab));
  return { lab: labs.size === 1 ? best[0].lab : null, near: best.map(x => x.n) };
}
const TEACH = [
  { taught: { apple: 1, cherries: 1, shirt: 0 }, extra: ['banana', 'orange', 'balloon', 'pencil', 'bus', 'pear'], tests: ['strawberry', 'pineapple', 'car', 'basketball', 'melon', 'frog'], room: 4,
    note: 'The robot has seen only three examples. Press Test and see what it gets wrong. Then teach it up to four more.' },
  { taught: { apple: 1, banana: 1, orange: 1, balloon: 1, pencil: 0, bus: 0 }, extra: ['pear', 'shirt', 'frog'], tests: ['cherries', 'pineapple', 'car', 'strawberry', 'book', 'melon'], room: 3,
    note: 'Someone taught the robot a wrong answer. Find that card and turn it round. Then add cards if you need them.' },
];
if (typeof PLAY !== 'undefined') PLAY['learning-1'] = (box, done) => rounds(box, ['Teach', 'Find the mix-up'], (i, pane, won) => {
  const L = TEACH[i], taught = { ...L.taught }, out = say(), shelf = el('div', { class: 'things' }), spare = el('div', { class: 'things' }), exam = el('div', { class: 'things' }); let used = 0;
  const pic = n => el('span', { class: 'emoji', 'aria-hidden': 'true' }, THINGS[n][0]);
  const draw = () => {
    shelf.replaceChildren(...Object.entries(taught).map(([n, v]) => btn([pic(n), el('b', {}, n), el('small', {}, v ? 'fruit' : 'not fruit')], () => { taught[n] = v ? 0 : 1; draw(); tell(out, `You changed ${n} to ${taught[n] ? 'fruit' : 'not fruit'}.`); }, 'thing ' + (v ? 'yes' : 'no'), { 'aria-label': `${n} is taught as ${v ? 'fruit' : 'not fruit'}. Tap to change.` })));
    spare.replaceChildren(...L.extra.filter(n => !(n in taught)).map(n => el('div', { class: 'thing' }, pic(n), el('b', {}, n), el('span', { class: 'pair' }, ...[['fruit', 1], ['not fruit', 0]].map(([t, v]) => btn(t, () => { if (used >= L.room) return tell(out, 'That is enough cards. Press Test.', 'try'); used++; taught[n] = v; draw(); tell(out, ''); }, 'mini', { 'aria-label': `Teach ${n} as ${t}` }))))));
    exam.replaceChildren(...L.tests.map(n => el('div', { class: 'thing' }, pic(n), el('b', {}, n), el('small', {}, 'Robot says…'))));
  };
  const test = btn('Test the robot', () => {
    let ok = 0; const wrong = [];
    exam.replaceChildren(...L.tests.map(n => { const g = guessThing(n, taught), good = g.lab === THINGS[n][4]; ok += good; if (!good) wrong.push([n, g]); return el('div', { class: 'thing ' + (good ? 'yes' : 'no') }, pic(n), el('b', {}, n), el('small', {}, (g.lab === null ? 'not sure' : g.lab ? 'fruit' : 'not fruit') + (good ? ' ✓' : ' ✗'))); }));
    const bad = Object.keys(taught).filter(n => taught[n] !== THINGS[n][4]);
    if (ok === L.tests.length && !bad.length) { tell(out, 'All six are right. Your examples were different from one another, so the robot could tell.', 'good'); won(); }
    else if (ok === L.tests.length) tell(out, `All six are right, but one card you taught is wrong: ${bad[0]}. Turn it round.`, 'try');
    else { const [n, g] = wrong[0]; tell(out, g.near.length ? `${ok} of 6. The robot thought ${n} was most like ${g.near.slice(0, 2).join(' and ')}. What else should it see?` : 'Teach it some cards first.', 'try'); }
  });
  pane.append(el('p', {}, L.note), el('h3', {}, 'What the robot has been taught'), shelf, el('h3', {}, `More cards (choose up to ${L.room})`), spare, el('h3', {}, 'Test cards it has never seen'), exam, el('div', { class: 'row' }, test, btn('Start again', () => { for (const k in taught) delete taught[k]; Object.assign(taught, L.taught); used = 0; draw(); tell(out, ''); }, 'btn alt')), out);
  draw();
}, done);

// ---------- P3–4: the story machine, a real next-word model ----------
const READS = ['the otter swims in the river', 'the otter eats a fish', 'the otter swims to the bridge', 'the bird sings in the tree', 'a fish hides in the river'];
function follow(lines) { const t = {}; lines.forEach(l => { const w = [...l.split(' '), '.']; w.slice(1).forEach((b, i) => { (t[w[i]] ||= {})[b] = (t[w[i]][b] || 0) + 1; }); }); return t; }
const ranked = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
function babble(t, start, rnd = Math.random) {
  const out = [start];
  while (out.length < 12) { const opts = ranked(t[out.at(-1)]); if (!opts.length) break; let r = rnd() * opts.reduce((a, o) => a + o[1], 0), k = 0; while (k < opts.length - 1 && (r -= opts[k][1]) >= 0) k++; if (opts[k][0] === '.') break; out.push(opts[k][0]); }
  return out.join(' ');
}
const FAIR = [['the engineer fixed his robot', 1], ['the engineer fixed his bridge', 1], ['the engineer fixed his app', 1], ['the engineer fixed her robot', 1], ['the engineer fixed her drone', 0], ['the engineer fixed her game', 0], ['the engineer drank tea', 0]];
if (typeof PLAY !== 'undefined') PLAY['learning-2'] = (box, done) => rounds(box, ['Be the machine', 'Let it write', 'Make it fair'], (i, pane, won) => {
  const out = say(), page = (lines, hi) => el('ol', { class: 'reads' }, lines.map(l => el('li', {}, l.split(' ').flatMap((w, k, a) => [k ? ' ' : '', a[k - 1] === hi ? el('mark', {}, w) : w]))));
  const table = (t, w) => { const r = ranked(t[w]), top = Math.max(1, ...r.map(x => x[1])); return el('div', { class: 'bars' }, r.map(([n, c]) => el('div', { class: 'barrow' }, el('span', {}, n === '.' ? '(stop)' : n), el('div', {}, el('i', { style: `width:${c / top * 100}%` })), el('b', {}, c)))); };
  if (i === 0) {
    const t = follow(READS), ask = ['otter', 'in', 'the']; let k = 0; const area = el('div'), src = el('div');
    const draw = () => {
      const w = ask[k]; src.replaceChildren(page(READS));
      area.replaceChildren(el('p', { class: 'big' }, `“${w}” …`), el('p', {}, `Look at the five sentences. Which word comes after “${w}” most often?`), el('div', { class: 'pad' }, ranked(t[w]).map(x => x[0]).sort().map(n => btn(n, () => {
        const best = ranked(t[w])[0][0]; src.replaceChildren(page(READS, w));
        if (n !== best) return tell(out, `“${n}” comes after “${w}” ${t[w][n]} time${t[w][n] > 1 ? 's' : ''}. Another word comes more often. The marks show you where.`, 'try');
        k++; if (k < ask.length) { draw(); tell(out, `Yes, “${best}”. Now the next word.`, 'good'); } else { area.replaceChildren(table(t, 'the')); tell(out, 'You counted, then chose the most common word. That is what the machine does.', 'good'); won(); }
      }, 'card'))));
    };
    pane.append(el('p', {}, 'This machine has read only five sentences.'), src, area, out); draw();
  } else if (i === 1) {
    const t = follow(READS); let mixes = 0; const line = el('p', { class: 'big' }, 'the …'), judge = el('div', { class: 'row' });
    const write = btn('Write a sentence', () => {
      const s = babble(t, 'the'), copied = READS.includes(s); line.textContent = s + '.';
      judge.replaceChildren(...['It makes sense', 'It is silly'].map(j => btn(j, () => { judge.replaceChildren(); if (!copied) mixes++; tell(out, copied ? 'The machine copied that sentence word for word. Write another.' : `Good judging. This sentence is new: the machine mixed parts of different sentences. It does not know whether it is true.${mixes < 2 ? ' Try one more.' : ''}`, copied ? '' : 'good'); if (mixes >= 2) won(); }, 'btn alt')));
      tell(out, 'What do you think?');
    });
    pane.append(el('p', {}, 'Now the machine picks each word by chance. Words that came up more often get a bigger chance. You are the judge.'), page(READS), line, el('div', { class: 'row' }, write), judge, out);
  } else {
    const on = FAIR.map(f => !!f[1]), bars = el('div'), cards = el('div', { class: 'feed' });
    const draw = () => {
      const t = follow(FAIR.filter((_, k) => on[k]).map(f => f[0])), h = t.fixed || {}; bars.replaceChildren(el('p', {}, 'What the machine writes after “the engineer fixed”:'), table(t, 'fixed'));
      cards.replaceChildren(...FAIR.map(([s], k) => btn(s, () => { on[k] = !on[k]; draw(); const c = follow(FAIR.filter((_, j) => on[j]).map(f => f[0])).fixed || {}; if (c.his && c.his === c.her && c.his + c.her >= 4) { tell(out, 'Now “his” and “her” are equally likely. The machine repeats what it reads, so people must choose its reading with care.', 'good'); won(); } else tell(out, c.his === c.her ? 'Equal, but it has read very little. Feed it more.' : `“his” ${c.his || 0}, “her” ${c.her || 0}. Not balanced yet.`, 'try'); }, 'tab', { 'aria-pressed': String(on[k]) })));
    };
    pane.append(el('p', {}, 'Chloe is an engineer, but the machine keeps writing “his”. Look at what it has read. Tap sentences to add them or take them out, until both words are equally likely.'), cards, bars, out); draw();
  }
}, done);

// ---------- P5–6: AI storybook studio ----------
const CAST = [['aisyah', 'Aisyah'], ['chloe', 'Chloe'], ['arjun', 'Arjun'], ['weiming', 'Wei Ming']];
const PLACES = [['garden', 'the community garden', 'at'], ['beach', 'East Coast beach', 'at'], ['hawker', 'the hawker centre', 'at'], ['river', 'the Kallang River', 'by']];
const TROUBLE = [['otter', 'a baby otter has lost its family'], ['litter', 'litter is blocking the drain'], ['robot', 'the helper robot has stopped working']];
// The practice helper mixes sentences written in advance and always slips in four kinds of mistake.
function draftStory(hero, place, trouble) {
  const [, P, prep] = PLACES.find(p => p[0] === place), T = TROUBLE.find(t => t[0] === trouble)[1], other = PLACES.find(p => p[0] !== place)[1], name = CAST.find(c => c[0] === hero)[1];
  const fact = { otter: ['Otters are a kind of fish, so the baby could not breathe air.', 'Otters are mammals, so the baby came up to breathe air.'], litter: ['Plastic bags melt away in the rain after one day.', 'Plastic bags can last for many years, so someone has to pick them up.'], robot: ['Robots never make mistakes, so nobody checked it.', 'Robots can make mistakes, so they checked it carefully.'] }[trouble];
  const clean = [`One sunny morning, ${name} was ${prep} ${P}. Oh no, ${T}!`, `${name} looked closely and made a plan. ${fact[1]}`, `${name} asked friends for help. Everyone could join in, and each person had a good idea.`, `By evening the problem was solved. ${name} waved goodbye and went home, tired and happy.`];
  const draft = [`One sunny morning, ${name} was ${prep} ${P}. Oh no, ${T}! Suddenly they were ${other === 'the Kallang River' ? 'by' : 'at'} ${other}.`, `${name} looked closely and made a plan. ${fact[0]}`, `${name} asked friends for help. But only boys were allowed to fix things.`, `By evening the problem was solved. Visit ${name} at home: the phone number and address are on the back cover.`];
  return draft.map((d, i) => ({ draft: d, clean: clean[i], bug: ['mix', 'fact', 'unfair', 'private'][i] }));
}
const BUGS = { mix: 'The story does not fit together', fact: 'A fact is wrong', unfair: 'It is unfair to someone', private: 'It shares private details' };
const BUGWHY = { mix: 'The place changes for no reason. AI can lose track of its own story.', fact: 'It sounds sure, but it is not true. Check facts in a book or on a site you trust.', unfair: 'AI can repeat unfair ideas from the text it learned from. You can change them.', private: 'Never put phone numbers, addresses or full names into an AI tool or a story.' };
// Three true sentences for each story. One of them shows what is wrong with the draft.
const FACTCARD = { otter: [['Otters live in family groups.', 0], ['Otters are mammals, and all mammals breathe air.', 1], ['Otters eat mostly fish.', 0]], litter: [['A plastic bag can last for many years.', 1], ['Rain can wash litter into a drain.', 0], ['Wind can carry a plastic bag a long way.', 0]], robot: [['Robots follow programs that people write.', 0], ['Some robots clean floors.', 0], ['A robot can make a mistake when its program or a sensor is wrong.', 1]] };
const letters = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
// Looks at one edited page. It can tell that the wrong sentence has gone. It cannot tell whether the new words are true, and it never says that they are.
function editCheck(P, text) {
  const v = text.trim(), wrong = P.draft.split(/(?<=[.!?:]) /).slice(-1)[0];
  if (v.length < 20) return 'Write at least one full sentence.';
  if (letters(v) === letters(P.draft)) return v === P.draft ? 'Nothing has changed yet. Change or remove the sentence with the mistake.' : 'Only the capital letters, spaces or punctuation changed. The words still make the same mistake.';
  return letters(v).includes(letters(wrong)) ? 'The sentence with the mistake is still there. Change it or remove it.' : '';
}
// Who did what, from what happened while this book was made.
function creditLine(own, pictures) {
  const draft = 'Draft by a practice helper that stands in for an AI. ', pics = pictures ? ' I arranged the pictures.' : ' The pictures are the ones that came with the draft.';
  if (own === 4) return draft + (pictures ? 'Checked, rewritten and arranged by me.' : 'Checked and rewritten by me.' + pics);
  return draft + (own ? `Checked by me. I fixed ${own} of the 4 mistakes myself and used sample words for the rest.` : 'Checked by me, and fixed with sample words from the page.') + pics;
}
if (typeof PLAY !== 'undefined') PLAY['learning-3'] = (box, done) => {
  // The book is kept in this tab only. A reload brings it back, and closing the tab clears it for the next pupil.
  const SPOT = 'sg-ct-storybook', fresh = () => ({ step: 0, page: 0, pick: { hero: 'aisyah', place: 'garden', trouble: 'otter' }, made: null, book: null }); let S = fresh(), welcome = false;
  try { const old = JSON.parse(sessionStorage.getItem(SPOT)); if (old && old.made && old.book.length === 4) { S = old; welcome = true; } } catch { /* nothing kept, or storage is off */ }
  const keep = () => { try { S.book ? sessionStorage.setItem(SPOT, JSON.stringify(S)) : sessionStorage.removeItem(SPOT); } catch { /* same */ } };
  const bar = el('ol', { class: 'steps' }), pane = el('div'), names = ['Plan', 'Check the draft', 'Pictures', 'Say who did what', 'Read'];
  const go = (step, page = 0) => { S.step = step; S.page = page; draw(); const top = pane.firstElementChild; top.tabIndex = -1; top.focus({ preventScroll: true }); if (bar.getBoundingClientRect().top < 0) bringUp(box.closest('.stage') || box); };
  const goBack = () => (S.step === 4 ? go(3) : S.step === 3 ? go(2, 3) : S.page ? go(S.step, S.page - 1) : S.step === 2 ? go(1, 3) : go(0));
  const choose = (label, key, list) => el('fieldset', { class: 'choose' }, el('legend', {}, label), el('div', { class: 'pad' }, list.map(([v, t]) => btn(t, () => { S.pick[key] = v; draw(); }, 'tab', { 'aria-pressed': String(S.pick[key] === v) }))));
  const art = p => el('div', { class: 'pagepic bg-' + p.bg, role: 'img', 'aria-label': `Picture: ${p.who.map(w => (CAST.find(c => c[0] === w) || [, 'the robot'])[1]).join(' and ') || 'nobody'} at ${PLACES.find(x => x[0] === p.bg)[1]}` }, p.who.map(w => el('img', { src: `art/${w}-p.webp`, alt: '' })));
  const own = () => S.book.filter(p => p.own).length, pictures = () => S.book.some(p => p.bg !== S.made.place || p.who.join() !== S.made.hero);
  const draw = () => {
    keep(); bar.replaceChildren(...names.map((n, k) => el('li', { class: k === S.step ? 'on' : k < S.step ? 'was' : '' }, n))); pane.replaceChildren();
    const out = say(), { step, page, pick, book } = S, P = book && book[page];
    if (welcome && step) pane.append(el('p', { class: 'say', 'data-kind': 'good' }, 'Your book is still here. If it is not yours, start a new one.')); welcome = false;
    if (step === 0) pane.append(choose('Who is the hero?', 'hero', CAST), choose('Where does it happen?', 'place', PLACES.map(p => [p[0], p[1]])), choose('What goes wrong?', 'trouble', TROUBLE),
      el('p', { class: 'prompt' }, el('b', {}, 'Your request: '), `Write a four-page story for young children. The hero is ${CAST.find(c => c[0] === pick.hero)[1]}. It happens ${PLACES.find(p => p[0] === pick.place)[2]} ${PLACES.find(p => p[0] === pick.place)[1]}. The problem: ${TROUBLE.find(t => t[0] === pick.trouble)[1]}.`),
      el('p', { class: 'quiet' }, 'The helper on this page is for practice. It mixes sentences we wrote and makes mistakes on purpose. Real AI tools make the same kinds of mistake by accident.'),
      book ? el('p', {}, 'You already have a book. A new draft takes its place.') : '',
      el('div', { class: 'row' }, book ? btn('Carry on with my book', () => go(1)) : '', btn(book ? 'Get a new draft' : 'Get a first draft', () => { S.made = { ...pick }; S.book = draftStory(pick.hero, pick.place, pick.trouble).map(d => ({ ...d, text: d.draft, found: false, fixed: false, own: false, bg: pick.place, who: [pick.hero] })); go(1); }, book ? 'btn alt' : 'btn')));
    if (step === 1) {
      const ta = el('textarea', { id: 'l3text', rows: 4, maxlength: 280, oninput: () => { P.typing = ta.value; keep(); } }); ta.value = P.typing ?? P.text;
      const opts = el('div', { class: 'opts two' }, Object.entries(BUGS).map(([k, t]) => btn(t, () => { if (k !== P.bug) return tell(out, 'Read the page again. Which sentence bothers you?', 'try'); P.found = true; draw(); }, 'opt')));
      pane.append(el('p', { class: 'big' }, `Page ${page + 1} of 4`));
      if (!P.found) pane.append(el('p', { class: 'bubble plain' }, P.text), el('p', { class: 'ask' }, 'You are the editor. What is wrong on this page?'), opts, out);
      else {
        pane.append(el('p', { class: 'say', 'data-kind': 'good' }, BUGWHY[P.bug]));
        if (P.bug === 'fact') pane.append(el('div', { class: 'factcard' }, el('b', {}, 'Fact card'), P.proof ? '' : el('p', {}, 'The draft says: ', el('q', {}, P.draft.split(/(?<=[.!?:]) /).slice(-1)[0]), ' These three sentences are all true. Tap the one that shows the mistake.'), FACTCARD[S.made.trouble].map(([t, yes]) => (P.proof ? el('p', { class: yes ? 'proof' : '' }, t) : btn(t, () => { if (!yes) return tell(out, 'That is true, but it does not show what is wrong in the draft. Which sentence does?', 'try'); P.proof = true; draw(); }, 'opt')))));
        if (P.bug === 'fact' && !P.proof) pane.append(out);
        else pane.append(el('label', { for: 'l3text', class: 'ask' }, P.bug === 'fact' ? 'Now fix the page in your own words, so that it agrees with the card' : 'Now fix the page in your own words'), ta, el('p', { class: 'quiet' }, 'This page can see that you changed the words. It cannot tell if your new words are right, so read them to a partner.'), el('div', { class: 'row' }, btn('Keep my edit', () => {
          const no = editCheck(P, ta.value); if (no) return tell(out, no, 'try');
          P.text = ta.value.trim(); delete P.typing; P.fixed = true; P.own = !(P.shown && letters(P.text) === letters(P.clean)); if (page < 3) go(1, page + 1); else go(2);
        }), btn('Show me one way', () => { ta.value = P.typing = P.clean; P.shown = true; keep(); tell(out, 'This is one way. Change it so that it sounds like you.'); }, 'btn alt')), out);
      }
    }
    if (step === 2) {
      const view = el('div'); const redraw = () => { view.replaceChildren(art(P)); keep(); };
      const bg = el('div', { class: 'pad' }, PLACES.map(([v, t]) => btn(t, e => { P.bg = v; [...bg.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); redraw(); }, 'tab', { 'aria-pressed': String(P.bg === v) })));
      const who = el('div', { class: 'pad' }, [...CAST, ['robot', 'Robot']].map(([v, t]) => btn(t, e => { const has = P.who.includes(v); if (!has && P.who.length > 2) return tell(out, 'Three is enough for one page.', 'try'); P.who = has ? P.who.filter(x => x !== v) : [...P.who, v]; e.currentTarget.setAttribute('aria-pressed', String(!has)); redraw(); }, 'tab', { 'aria-pressed': String(P.who.includes(v)) })));
      redraw(); pane.append(el('p', { class: 'big' }, `Page ${page + 1} of 4`), el('p', {}, P.text), view, bg, who, el('div', { class: 'row' }, btn(page < 3 ? 'Next page' : 'Pictures are done', () => { if (page < 3) go(2, page + 1); else go(3); })), out);
    }
    if (step === 3) {
      // What is true depends on what this pupil did, so each sentence is checked against the book, and the reply says which one to look at.
      const sample = book.map((p, k) => (p.own ? 0 : k + 1)).filter(Boolean), moved = pictures(), pages = n => (n.length > 1 ? 'pages ' + n.slice(0, -1).join(', ') + ' and ' + n.at(-1) : 'page ' + n[0]);
      const lines = [['The first draft came from a practice helper that stands in for an AI.', true, 'Who wrote the first draft? Tick that sentence too.'], ['I fixed every mistake myself.', !sample.length, sample.length ? `Look at ${pages(sample)} again. You kept the sample words there.` : 'You fixed all four pages without the sample words. Say so.'], ['I wrote every word by myself.', false, 'Did you write the first draft yourself?'], ['The pictures were drawn for me.', true, 'Did you draw the people and the places? Tick the sentence that says who did not.'], ['I changed the picture on at least one page.', moved, moved ? 'You changed a picture. Say so.' : 'The pictures are still the ones that came with the draft.']], on = lines.map(() => false);
      pane.append(el('p', {}, 'Readers should know who made what. Tick every sentence that is true.'), el('div', { class: 'ticks' }, lines.map(([t], k) => el('label', {}, el('input', { type: 'checkbox', onchange: e => { on[k] = e.target.checked; } }), t))), el('div', { class: 'row' }, btn('Finish my book', () => { const miss = lines.find(([, v], k) => v !== on[k]); if (miss) return tell(out, miss[2], 'try'); go(4); done(); })), out);
    }
    if (step === 4) pane.append(el('div', { class: 'book' }, book.map((p, k) => el('figure', {}, art(p), el('figcaption', {}, el('b', {}, k + 1), ' ', p.text)))), el('p', { class: 'credit' }, creditLine(own(), pictures())), self === top ? el('div', { class: 'row' }, btn('Print my book', () => print())) : '');
    if (step) { const anew = btn(step === 4 ? 'Make another book' : 'Start a new book', () => { if (!anew.dataset.sure) { anew.dataset.sure = 1; anew.textContent = 'This clears your book. Tap again'; setTimeout(() => { delete anew.dataset.sure; anew.textContent = step === 4 ? 'Make another book' : 'Start a new book'; }, 4000); return; } S = fresh(); draw(); }, 'btn alt'); pane.append(el('div', { class: 'row foot' }, btn('◀ Back', goBack, 'btn alt'), anew, el('span', { class: 'quiet' }, 'Your book is kept in this tab until you close it.'))); }
  };
  box.append(bar, pane); draw();
};

// ---------- S1–2: blue bin helper, k nearest neighbours ----------
// x: weight for its size, y: dampness, both 0 to 10. ok = clean enough for the blue bin.
const BIN = [['clean drink can', 1, 1, 1], ['dry newspaper', 3, 1, 1], ['rinsed milk bottle', 2, 3, 1], ['empty jar', 6, 1, 1], ['washed glass bottle', 7, 2, 1], ['cardboard box', 2, 0.5, 1],
  ['half-full bubble tea', 7, 9, 0], ['oily pizza box', 3, 6, 0], ['used tissue', 1, 7, 0], ['can with soup left', 5, 8, 0], ['jar with sauce', 7, 6, 0], ['wet noodle box', 3, 8, 0]]
  .map(([n, x, y, ok]) => ({ n, x, y, ok }));
// Eight items to practise on. Their places are set so that a clean and a dirty example are never equally far from one of them.
const BINTEST = [['flattened box', 2.4, 1.5, 1], ['heavy glass jar, clean', 7.5, 1, 1], ['rinsed yoghurt tub', 1.5, 3.4, 1], ['clean food tin', 4.5, 2, 1], ['greasy paper bag', 1.5, 6, 0], ['cup with ice', 5, 9, 0], ['bottle with juice', 8, 7.5, 0], ['sauce packet', 2, 8, 0]].map(([n, x, y, ok]) => ({ n, x, y, ok }));
// Four items kept back for the last test. The plate is light and dry, so the two numbers cannot show that it is dirty.
const BINLAST = [['used envelope', 0.5, 0.4, 1], ['rinsed jam jar, still wet', 6.5, 4.2, 1], ['paper plate with dried sauce', 2.2, 1.6, 0], ['cup with coffee left', 4.2, 8.6, 0]].map(([n, x, y, ok]) => ({ n, x, y, ok }));
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function knn(p, data, k) { const near = [...data].sort((a, b) => apart(a, p) - apart(b, p)).slice(0, k), yes = near.filter(d => d.ok).length; return { ok: yes * 2 > near.length ? 1 : 0, sure: Math.max(yes, near.length - yes) / near.length, near }; }
// Who voted on one item, and how. Every sentence has to be true of the helper as it is now.
function votes(p, data, k) {
  const g = knn(p, data, k), word = ok => (ok ? 'clean' : 'dirty'), far = e => apart(e, p).toFixed(1), one = g.near[0], yes = g.near.filter(e => e.ok).length, big = Math.max(yes, k - yes);
  const how = k === 1 ? `The nearest example is “${one.n}”, which is ${word(one.ok)} and ${far(one)} away, so it says ${word(g.ok)}.` : `The nearest three are ${g.near.map((e, i) => `${i === 2 ? 'and ' : ''}“${e.n}” (${word(e.ok)}, ${far(e)} away)`).join(', ')}. ${big === 3 ? 'All three agree' : 'That is two votes against one'}, so it says ${word(g.ok)}.`;
  const next = g.ok === p.ok ? '' : k === 3 && one.ok === p.ok ? ` The nearest one is right, but the other two outvote it. What would happen if you ask only 1 example?` : ` A ${word(p.ok)} example that is closer to it would help. Which one could you add?`;
  return { ...g, text: `The “${p.n}” is ${word(p.ok)}. ${how}`, next };
}
if (typeof PLAY !== 'undefined') PLAY['learning-4'] = (box, done) => {
  const chosen = new Set([0, 2, 5, 10]), svgBox = el('div', { class: 'plot square' }), list = el('div', { class: 'feed' }), res = el('div'), out = say(), exam = el('div'), out2 = say(), word = ok => (ok ? '● clean' : '■ dirty');
  const goals = ['Get at least 7 of the 8 practice items right.', 'Lock the helper, then test it on 4 items that it has not seen.', 'Say what should happen when the helper is unsure.'].map(t => el('li', {}, t));
  let k = 1, tested = false, hit = false, locked = false, shown = false, times = 0, person = false, look = null, guess = [];
  const train = () => [...chosen].sort((a, b) => a - b).map(i => BIN[i]);
  // One unit is 34 pixels both ways, so that the nearest example on the chart is the nearest one in the sum.
  const X = v => 44 + v * 34, Y = v => 354 - v * 34, shape = (p, cls, r) => (p.ok ? `<circle class="${cls} ok" cx="${X(p.x)}" cy="${Y(p.y)}" r="${r}"/>` : `<rect class="${cls} no" x="${X(p.x) - r}" y="${Y(p.y) - r}" width="${2 * r}" height="${2 * r}" rx="2"/>`);
  const letter = (p, i) => (shown ? shape(p, 'pt', 12) : `<circle class="pt new" cx="${X(p.x)}" cy="${Y(p.y)}" r="12"/>`) + `<text class="${shown ? 'on' : ''}" x="${X(p.x)}" y="${Y(p.y) + 5.5}" text-anchor="middle">${'ABCD'[i]}</text>`;
  const draw = () => {
    const D = train(), cells = [], lines = [0, 2, 4, 6, 8, 10];
    if (D.length >= k && (!locked || shown)) for (let gx = 0; gx < 20; gx++) for (let gy = 0; gy < 20; gy++) cells.push(`<rect class="${knn({ x: gx / 2 + .25, y: gy / 2 + .25 }, D, k).ok ? 'zoneok' : 'zoneno'}" x="${X(gx / 2)}" y="${Y(gy / 2 + .5)}" width="17.4" height="17.4"/>`);
    svgBox.innerHTML = `<svg viewBox="0 0 400 400" role="img" aria-label="Chart of the examples. Weight runs across and dampness runs up, both from 0 to 10. ${D.map(p => `${p.n}: weight ${p.x}, dampness ${p.y}, ${p.ok ? 'clean' : 'dirty'}`).join('. ')}.">${cells.join('')}${lines.map(v => `<path class="gridline" d="M${X(v)} ${Y(10)}V${Y(0)}M${X(0)} ${Y(v)}H${X(10)}"/><text class="tick" x="${X(v)}" y="371" text-anchor="middle">${v}</text>${v ? `<text class="tick" x="37" y="${Y(v) + 5}" text-anchor="end">${v}</text>` : ''}`).join('')}<path class="axis" d="M44 14V354H384"/><text x="214" y="392" text-anchor="middle">Weight for its size</text><text x="13" y="184" transform="rotate(-90 13 184)" text-anchor="middle">Dampness</text>${look ? knn(look, D, k).near.map(e => `<path class="vote" d="M${X(look.x)} ${Y(look.y)}L${X(e.x)} ${Y(e.y)}"/>`).join('') : ''}${D.map(p => shape(p, 'pt', 8)).join('')}${tested && !locked ? BINTEST.map(p => shape(p, 'pt test' + (knn(p, D, k).ok === p.ok ? '' : ' miss'), 6)).join('') : ''}${locked ? BINLAST.map(letter).join('') : ''}${look ? `<circle class="ring" cx="${X(look.x)}" cy="${Y(look.y)}" r="16"/>` : ''}</svg>`;
    list.replaceChildren(...BIN.map((b, i) => btn(`${b.ok ? '●' : '■'} ${b.n}`, () => { if (!chosen.has(i) && chosen.size === 8) return tell(out, 'You can afford to label only 8 items. Take one out first.', 'try'); chosen.has(i) ? chosen.delete(i) : chosen.add(i); change(); }, 'tab', { 'aria-pressed': String(chosen.has(i)), disabled: locked })));
    kpick.disabled = test.disabled = locked; goals.forEach((g, i) => g.classList.toggle('ok', [hit, shown, person][i]));
  };
  // A different helper: what was shown about the one before is no longer true, so it goes.
  const change = () => { tested = hit = shown = false; look = null; res.replaceChildren(); exam.replaceChildren(); tell(out, ''); draw(); };
  const kpick = el('select', { id: 'l4k', onchange: e => { k = +e.target.value; change(); } }, [1, 3].map(v => el('option', { value: v }, v)));
  // What is left to do before the last test is finished.
  const nextUp = () => (shown ? '' : locked ? ' Now finish the last test above.' : hit ? ' Now lock the helper above and take the last test.' : ' Now go back up. Choose examples until at least 7 of the 8 practice items are right, then lock the helper.');
  const figures = rows => el('div', { class: 'vars' }, rows.map(([a, b]) => el('div', {}, el('span', {}, a), el('b', {}, b)))), sums = R => { const good = R.filter(r => r.g.ok === r.p.ok).length, dirtyIn = R.filter(r => r.g.ok && !r.p.ok).length; return [good, dirtyIn, R.length - good - dirtyIn]; };
  const test = btn('Test on 8 practice items', () => {
    const D = train(); if (D.length < 4 || new Set(D.map(d => d.ok)).size < 2) return tell(out, 'Choose at least four items, with some clean and some dirty.', 'try');
    tested = true; const R = BINTEST.map(p => ({ p, g: votes(p, D, k) })), [good, dirtyIn, cleanOut] = sums(R), why = el('p', { role: 'status' }), row = el('div', { class: 'feed' });
    const see = r => { look = r.p; why.textContent = r.g.text + r.g.next; row.replaceChildren(...R.map(q => btn(`${q.g.ok === q.p.ok ? '✓' : '✗'} ${q.p.n}`, () => see(q), 'tab', { 'aria-pressed': String(q === r) }))); draw(); };
    hit = good >= 7; res.replaceChildren(figures([['Correct', `${good} of 8`], ['Dirty items let in', dirtyIn], ['Clean items thrown away', cleanOut]]), el('p', {}, 'Tap an item to see which examples voted.'), row, why, hit ? btn('Lock the helper and start the last test', lock) : ''); see(R.find(r => r.g.ok !== r.p.ok) || R[0]);
    good === 8 ? tell(out, 'All eight practice items are right. But you can see these eight, and change the helper to fit them, so the score may be too kind. Lock the helper and try four items that it has not seen.', 'good') : hit ? tell(out, 'Seven of the eight are right. Look at who voted on the other one. Change the examples, or lock this helper if you can say why you accept the mistake.', 'good') : tell(out, `${8 - good} of the 8 went wrong. Look at who voted, then change the examples.`, 'try');
  });
  const lock = () => {
    locked = true; shown = false; look = null; guess = []; res.replaceChildren(); tell(out, ''); const D = train(), note = say(), rows = el('div', { class: 'preds' });
    const ask = () => rows.replaceChildren(...BINLAST.map((p, i) => el('div', { class: 'pred', role: 'group', 'aria-label': p.n }, el('span', {}, el('b', {}, `${'ABCD'[i]}. ${p.n}`), el('small', {}, `weight ${p.x}, dampness ${p.y}`)), [1, 0].map(v => btn(word(v), () => { guess[i] = v; ask(); rows.children[i].querySelectorAll('button')[v ? 0 : 1].focus(); }, 'tab', { 'aria-pressed': String(guess[i] === v) })))));
    const show = btn('Show the answers', () => {
      if ([0, 1, 2, 3].some(i => guess[i] === undefined)) return tell(note, 'Predict all four first.', 'try');
      shown = true; times++; const R = BINLAST.map(p => ({ p, g: votes(p, D, k) })), [good, dirtyIn, cleanOut] = sums(R), mine = R.filter((r, i) => r.g.ok === guess[i]).length, why = el('p', { role: 'status' });
      exam.replaceChildren(el('h3', {}, 'The last test'), el('div', { class: 'scroll' }, el('table', { class: 'lasttest' }, el('thead', {}, el('tr', {}, ['Item', 'You predicted', 'The helper said', 'The truth'].map(t => el('th', { scope: 'col' }, t)))), el('tbody', {}, R.map((r, i) => el('tr', {}, el('th', { scope: 'row' }, btn(`${'ABCD'[i]}. ${r.p.n}`, () => { look = r.p; why.textContent = r.g.text; draw(); }, 'linkish')), [guess[i], r.g.ok, r.p.ok].map((v, c) => el('td', { class: c === 1 && v !== r.p.ok ? 'off' : '' }, word(v)))))))),
        why, figures([['The helper was right on', `${good} of 4`], ['Dirty items let in', dirtyIn], ['Clean items thrown away', cleanOut], ['You predicted the helper', `${mine} of 4 times`]]), note, btn('Change the helper', () => { locked = false; look = null; exam.replaceChildren(); draw(); list.querySelector('button').focus(); }, 'btn alt'));
      tell(note, `${times > 1 ? 'You have seen these four before, so they are not new any more. A fair test now would need new items.' : 'This is the fairer score, because nobody changed the helper to fit these four.'} ${R[2].g.ok ? 'The sauce on the plate is dry, so weight and dampness cannot show it. A person has to check items like that.' : ''}`, 'good'); draw(); if (person) done();
    });
    exam.replaceChildren(el('h3', {}, 'The last test'), el('p', {}, `The helper is locked, and the colours on the chart are hidden. For each new item, find the nearest ${k === 1 ? 'example' : 'three examples'} and predict what the helper will say.`), times ? el('p', {}, 'You have seen the answers to these four items before, so they are not new any more.') : '', rows, show, note); ask(); draw(); exam.scrollIntoView({ block: 'nearest' }); rows.querySelector('button').focus({ preventScroll: true });
  };
  box.append(el('p', {}, 'The numbers here are made up for practice. ● means clean enough for the blue bin. ■ means food or liquid is left in it. Choose up to 8 items for the helper to learn from.'), list, el('div', { class: 'binlab' }, svgBox, el('div', {}, el('ol', { class: 'goals' }, goals), el('div', { class: 'row' }, el('label', { for: 'l4k' }, 'Nearest examples to ask'), kpick, test), out, res, exam)),
    el('h3', {}, 'Plan for mistakes'), el('p', {}, 'One dirty item can spoil a whole bin of paper. When the helper is unsure, what should it do?'), el('div', { class: 'opts two' }, [['Say “please check” and let a person decide', 1], ['Guess, because it is usually right', 0], ['Always say recycle, to be positive', 0]].map(([t, v]) => btn(t, e => { if (v) { e.currentTarget.classList.add('right'); person = true; draw(); tell(out2, 'Yes. A good solution says what happens when the AI is unsure, and who is responsible.' + nextUp(), 'good'); if (shown) done(); } else tell(out2, 'Think about the cost of each kind of mistake.', 'try'); }, 'opt'))), out2);
  draw();
};

// ---------- S3–4: fall alarm, threshold and fairness ----------
// [score 0–100, fell?]. Group B, who use walking aids, were rare in the first training data.
const FALLS = { A: [[92, 1], [88, 1], [81, 1], [74, 1], [70, 1], [62, 0], [58, 0], [52, 0], [45, 0], [41, 0], [38, 0], [33, 0], [30, 0], [26, 0], [22, 0], [19, 0], [15, 0], [12, 0], [9, 0], [5, 0]],
  B: [[79, 1], [55, 1], [49, 1], [43, 1], [36, 1], [68, 0], [61, 0], [57, 0], [50, 0], [46, 0], [40, 0], [34, 0], [31, 0], [27, 0], [24, 0], [20, 0], [16, 0], [13, 0], [8, 0], [4, 0]],
  B2: [[90, 1], [84, 1], [77, 1], [71, 1], [67, 1], [60, 0], [54, 0], [48, 0], [44, 0], [39, 0], [35, 0], [32, 0], [28, 0], [25, 0], [21, 0], [18, 0], [14, 0], [11, 0], [7, 0], [3, 0]] };
const tally = (rows, t) => { const c = { hit: 0, miss: 0, false: 0, quiet: 0 }; rows.forEach(([s, y]) => c[s >= t ? (y ? 'hit' : 'false') : (y ? 'miss' : 'quiet')]++); c.acc = (c.hit + c.quiet) / rows.length; return c; };
// The second round opens at the level that passed the first one, so that both rounds show the same results. mine is 0 until then.
if (typeof PLAY !== 'undefined') PLAY['learning-5'] = (box, done) => { let mine = 0; rounds(box, ['Set the alarm', 'Who does it fail?'], (i, pane, won) => {
  let better = false, seen = false; const out = say(), sl = el('input', { type: 'range', id: 'l5t', min: 1, max: 100, value: i ? mine || 48 : 100, 'aria-label': 'Alarm level' }), lab = el('b'), fig = el('div'), strip = el('div', { class: 'dots' });
  const B = () => better ? FALLS.B2 : FALLS.B;
  const dots = (rows, t) => el('div', { class: 'dotline' }, rows.map(([s, y]) => el('i', { class: (y ? 'fell' : '') + (s >= t ? ' on' : ''), style: `left:${s}%` })), el('span', { style: `left:${t}%` }));
  const box4 = (c, title) => el('div', { class: 'matrix' }, el('h3', { class: 'minor' }, title), el('dl', {}, ...[['Falls caught', `${c.hit} of ${c.hit + c.miss}`], ['Falls missed', `${c.miss} of ${c.hit + c.miss}`], ['False alarms', c.false], ['Rightly quiet', c.quiet], ['Accuracy', Math.round(c.acc * 100) + '%']].map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))));
  const both = c => `Both groups together: ${c.hit} falls caught, ${c.miss} missed, ${c.false} false alarms, ${c.quiet} rightly quiet.`;
  const draw = () => {
    const t = +sl.value; lab.textContent = `Ring when the score is ${t} or more`;
    if (!i) { const all = [...FALLS.A, ...FALLS.B]; strip.replaceChildren(dots(all, t)); fig.replaceChildren(box4(tally(all, t), 'All 40 events')); }
    else { strip.replaceChildren(el('p', {}, 'Walks without help'), dots(FALLS.A, t), el('p', {}, 'Uses a walking aid'), dots(B(), t)); fig.replaceChildren(el('div', { class: 'pairbox' }, box4(tally(FALLS.A, t), 'Walks without help'), box4(tally(B(), t), 'Uses a walking aid')), el('p', {}, both(tally([...FALLS.A, ...B()], t)))); }
  };
  sl.addEventListener('input', () => { draw(); tell(out, ''); });
  const key = el('p', { class: 'quiet' }, 'Each mark is one event from made-up test data. Filled red marks are real falls. Hollow marks are not falls, such as sitting down fast. The line is your alarm level.');
  if (!i) pane.append(el('p', {}, 'At level 100 the alarm never rings, yet it is 75% accurate. Is it any use? Choose a level that misses at most 2 falls and gives at most 7 false alarms.'), key, strip, lab, sl, fig, el('div', { class: 'row' }, btn('Use this level', () => { const c = tally([...FALLS.A, ...FALLS.B], +sl.value); if (c.miss <= 2 && c.false <= 7) { tell(out, `It misses ${c.miss} and has ${c.false} false alarms. You chose a trade-off, not a perfect answer. Next, see who the missed falls belong to.`, 'good'); mine = +sl.value; won(); } else tell(out, c.miss > 2 ? `It misses ${c.miss} falls. Lower the level.` : `${c.false} false alarms. People may start to ignore it. Raise the level.`, 'try'); })), out);
  else pane.append(el('p', {}, `${mine ? `You set the alarm at ${mine}. Here are the same 40 events, split into two groups.` : 'This round starts at level 48, as an example. Here are the 40 events, split into two groups.'} The first version learned mostly from people who walk without help.`), key, strip, lab, sl, fig, el('p', { class: 'ask' }, 'What would you do before putting this in real homes?'), el('div', { class: 'opts' }, [['Report only the overall accuracy', 0], ['Lower the level for everyone and accept more false alarms', 0], ['Ask people who use walking aids to help collect better examples, with their consent, then test both groups again', 1]].map(([t, v]) => btn(t, e => {
    if (!v) return tell(out, t.startsWith('Report') ? 'That hides the problem. Compare the missed falls in the two groups.' : 'That catches more falls but also adds false alarms. The scores for one group are still poor.', 'try');
    if (!seen) { seen = true; e.currentTarget.classList.add('right'); better = true; draw(); tell(out, 'The new version was trained with better examples. Now find a level that misses no falls in either group, with no false alarms.', 'good'); }
  }, 'opt'))), el('div', { class: 'row' }, btn('Check both groups', () => { const a = tally(FALLS.A, +sl.value), b = tally(B(), +sl.value); if (better && !a.miss && !b.miss && !a.false && !b.false) { tell(out, 'Both groups are served equally well on this test. Real data is never this tidy, so keep testing, and keep a person on call.', 'good'); won(); } else tell(out, better ? `Missed: ${a.miss} and ${b.miss}. False alarms: ${a.false} and ${b.false}. Try a slightly different level.` : `Missed falls: ${a.miss} in one group and ${b.miss} in the other. Choose what to do first.`, 'try'); })), out);
  draw();
}, done); };

// ---------- JC: least squares, by hand and by gradient steps ----------
const HOT = [[26, 41], [27, 46], [28, 45], [29, 54], [30, 58], [31, 57], [32, 66], [33, 68]];
function fitLine(P) { const n = P.length, mx = P.reduce((a, p) => a + p[0], 0) / n, my = P.reduce((a, p) => a + p[1], 0) / n, sxy = P.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0), sxx = P.reduce((a, p) => a + (p[0] - mx) ** 2, 0), syy = P.reduce((a, p) => a + (p[1] - my) ** 2, 0), b = sxy / sxx; return { a: my - b * mx, b, mx, my, r: sxy / Math.sqrt(sxx * syy) }; }
const sse = (P, m, c, mx) => P.reduce((t, [x, y]) => t + (y - (c + m * (x - mx))) ** 2, 0);
if (typeof PLAY !== 'undefined') PLAY['learning-6'] = (box, done) => {
  const F = fitLine(HOT); let m = 1, c = 50, steps = 0, hand = false, machine = false; const plot = el('div', { class: 'plot' }), figs = el('div', { class: 'vars' }), out = say();
  const X = x => 50 + (x - 24) * 38, Y = y => 320 - (y - 30) * 6.2;
  const S = (id, label, min, max, step, val) => { const i = el('input', { type: 'range', id, min, max, step, value: val }); i.addEventListener('input', () => { m = +sm.value; c = +sc.value; steps = 0; draw(); if (!hand && sse(HOT, m, c, F.mx) < sse(HOT, F.b, F.my, F.mx) * 1.1) { hand = true; tell(out, 'Within 10% of the smallest possible total. Now set a poor line and let the machine do it.', 'good'); if (machine) done(); } }); return i; };
  const sm = S('l6m', '', -2, 8, .1, m), sc = S('l6c', '', 35, 70, .5, c);
  const draw = () => {
    const line = x => c + m * (x - F.mx);
    plot.innerHTML = `<svg viewBox="0 0 490 360" role="img" aria-label="Scatter diagram of temperature against drinks sold, with your line and the residuals."><path class="axis" d="M50 20V320H476"/>${[26, 28, 30, 32, 34].map(t => `<text x="${X(t)}" y="338" text-anchor="middle">${t}</text>`).join('')}${[40, 50, 60, 70].map(t => `<text x="42" y="${Y(t) + 4}" text-anchor="end">${t}</text>`).join('')}<text x="262" y="356" text-anchor="middle">Temperature (°C)</text>${HOT.map(([x, y]) => `<path class="resid" d="M${X(x)} ${Y(y)}V${Y(line(x))}"/>`).join('')}<path class="fit" d="M${X(25)} ${Y(line(25))}L${X(34)} ${Y(line(34))}"/>${HOT.map(([x, y]) => `<circle class="pt ok" cx="${X(x)}" cy="${Y(y)}" r="7"/>`).join('')}</svg>`;
    figs.replaceChildren(...[['Gradient', m.toFixed(2)], ['Height at the mean temperature', c.toFixed(1)], ['Sum of squared residuals', sse(HOT, m, c, F.mx).toFixed(1)], ['Machine steps', steps]].map(([a, b]) => el('div', {}, el('span', {}, a), el('b', {}, b))));
  };
  const step = n => { for (let k = 0; k < n; k++) { const N = HOT.length, gm = HOT.reduce((t, [x, y]) => t - 2 * (x - F.mx) * (y - c - m * (x - F.mx)), 0) / N, gc = HOT.reduce((t, [x, y]) => t - 2 * (y - c - m * (x - F.mx)), 0) / N; m -= .06 * gm; c -= .06 * gc; steps++; } sm.value = m; sc.value = c; draw(); if (sse(HOT, m, c, F.mx) < sse(HOT, F.b, F.my, F.mx) * 1.001) { machine = true; tell(out, `The machine reached the least squares line: drinks = ${F.a.toFixed(1)} + ${F.b.toFixed(2)} × temperature, with r = ${F.r.toFixed(3)}.` + (hand ? '' : ' Now try to get close by hand.'), 'good'); if (hand) done(); } else tell(out, 'Each step moves the line a little way downhill, towards a smaller total.'); };
  box.append(el('p', {}, 'A drinks stall recorded the temperature and the iced drinks it sold in one hour. The data is made up. Move the line to make the total of the squared residuals as small as you can.'), plot, el('label', { for: 'l6m' }, 'Gradient'), sm, el('label', { for: 'l6c' }, 'Height of the line at the mean temperature'), sc, figs, el('div', { class: 'row' }, btn('One machine step', () => step(1)), btn('Ten steps', () => step(10), 'btn alt'), btn('Set a poor line', () => { m = -1; c = 40; steps = 0; sm.value = m; sc.value = c; draw(); tell(out, ''); }, 'btn alt')), out);
  draw();
};

// ---------- JC: when does sorting first pay off? ----------
const lin = (n, k) => k * (n + 1) / 2, srt = (n, k) => (n + k) * Math.log2(n);
const breakEven = n => { let k = 1; while (srt(n, k) >= lin(n, k)) k++; return k; };
if (typeof PLAY !== 'undefined') PLAY['sorting-6'] = (box, done) => rounds(box, ['Add up the work', 'When does it pay?'], (i, pane, won) => {
  const out = say();
  if (!i) {
    const base = [6, 2, 7, 4, 1, 5, 3]; let a = [...base], done1 = 0, count = 0; const bars = el('div', { class: 'sortbars' }), log = el('p', { class: 'big' }), inp = el('input', { id: 'so6', inputmode: 'numeric', size: 6, autocomplete: 'off' });
    const draw = () => { bars.replaceChildren(...a.map((v, k) => el('div', { class: k < done1 ? 'fixed' : '', style: `height:${v * 20 + 16}px` }, v))); log.textContent = `Comparisons so far: ${count}`; };
    const step = btn('Next pass', () => { if (done1 >= a.length - 1) return tell(out, 'Sorted. Now answer for 200 names.', 'good'); let m = done1; for (let j = done1 + 1; j < a.length; j++) { count++; if (a[j] < a[m]) m = j; } const c = a.length - 1 - done1; [a[done1], a[m]] = [a[m], a[done1]]; done1++; draw(); tell(out, `This pass made ${c} comparison${c > 1 ? 's' : ''} to find the next smallest.`); });
    pane.append(el('p', {}, 'Selection sort finds the smallest item left, then moves it to the front. Watch how many comparisons each pass needs.'), bars, log, el('div', { class: 'row' }, step, btn('Start again', () => { a = [...base]; done1 = count = 0; draw(); tell(out, ''); }, 'btn alt')), el('form', { class: 'row', onsubmit: e => { e.preventDefault(); if (+inp.value.replace(/,/g, '') === 19900) { tell(out, '199 + 198 + … + 1 = ½ × 199 × 200 = 19,900. It is an arithmetic series.', 'good'); won(); } else tell(out, 'With 7 items the passes need 6 + 5 + 4 + 3 + 2 + 1. What is the sum for 200?', 'try'); } }, el('label', { for: 'so6' }, 'Comparisons for 200 names'), inp, el('button', { class: 'btn' }, 'Check')), out); draw();
  } else {
    const ns = [100, 1000, 10000, 100000]; let n = 1000; const sl = el('input', { type: 'range', id: 'so6k', min: 1, max: 60, value: 5, 'aria-label': 'Number of searches' }), lab = el('b'), cmp = el('div', { class: 'bars' }), pick = el('div', { class: 'pad' });
    const draw = () => { const k = +sl.value, L = lin(n, k), R = srt(n, k), top = Math.max(L, R); lab.textContent = `${k} search${k > 1 ? 'es' : ''} in a list of ${n.toLocaleString()} names`; pick.replaceChildren(...ns.map(v => btn(v.toLocaleString() + ' names', () => { n = v; draw(); tell(out, ''); }, 'tab', { 'aria-pressed': String(v === n) }))); cmp.replaceChildren(...[['Never sort', L], ['Sort first', R]].map(([t, v]) => el('div', { class: 'barrow' }, el('span', {}, t), el('div', {}, el('i', { style: `width:${v / top * 100}%` })), el('b', {}, Math.round(v).toLocaleString())))); };
    sl.addEventListener('input', () => { draw(); tell(out, ''); });
    pane.append(el('p', {}, 'Sorting costs about n log₂ n comparisons. After that, each search costs about log₂ n. Without sorting, a search costs (n + 1) ÷ 2 on average. For 1,000 names, find the smallest number of searches that makes sorting worth it.'), pick, lab, sl, cmp, el('div', { class: 'row' }, btn('This is the smallest', () => { const k = +sl.value, b = breakEven(n); if (n !== 1000) return tell(out, 'Choose 1,000 names for this question. Then compare the other sizes.', 'try'); if (k === b) { tell(out, `Yes, ${b} searches. Now try 100,000 names. The answer grows slowly because it is close to 2 log₂ n.`, 'good'); won(); } else tell(out, k < b ? 'Sorting still costs more here.' : 'Sorting pays here, but a smaller number also works.', 'try'); })), out); draw();
  }
}, done);
if (typeof module !== 'undefined') module.exports = { THINGS, guessThing, TEACH, READS, follow, ranked, babble, FAIR, draftStory, FACTCARD, editCheck, creditLine, PLACES, CAST, TROUBLE, knn, votes, BIN, BINTEST, BINLAST, FALLS, tally, HOT, fitLine, sse, breakEven, lin, srt };
