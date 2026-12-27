// Pages, questions and progress. Content is in content.js; the interactive parts are in play.js.
{
  const main = document.getElementById('main'), KEY = 'sg-computing-thinkers';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage is off: carry on without it */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* same */ } };
  const rec = id => (saved[id] ||= { play: false, q: {} });
  // Stars: one for solving the activity, one for answering every question, one for getting them right first time.
  const stars = id => { const r = saved[id], n = ACTIVITIES[id].qs.length; if (!r) return 0; const a = Object.values(r.q); return +r.play + +(a.length === n) + +(a.length === n && a.every(v => v === 1)); };
  const starText = id => '★'.repeat(stars(id)) + '☆'.repeat(3 - stars(id));
  const ref = id => { const [m, b] = id.split('-'); const idea = MAP.find(x => x.id === m); return { idea, band: BANDS[b - 1], title: idea.titles[b - 1], b: +b }; };
  const ids = BANDS.flatMap(b => MAP.map(m => `${m.id}-${b.id}`)).filter(id => ACTIVITIES[id]), link = id => ({ href: '#' + id });

  // Recorded voice clips: voice/<id>.mp3 for the opening, <id>-q1..3 for questions, <id>-idea for the summary.
  const player = new Audio(); let talking = null;
  const quiet = () => { player.pause(); if (talking) { talking.setAttribute('aria-pressed', 'false'); talking = null; } };
  player.addEventListener('ended', quiet);
  const voice = (clip, label = 'Listen', cls = 'listen') => btn([el('span', { 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' }), el('span', {}, label)], e => {
    const me = e.currentTarget, same = talking === me; quiet(); if (same) return;
    talking = me; me.setAttribute('aria-pressed', 'true'); player.src = `voice/${clip}.mp3`;
    player.play().catch(() => { quiet(); me.replaceChildren('Sound is not available here'); me.disabled = true; });
  }, cls, { 'aria-pressed': 'false' });
  const host = id => { const r = ref(id), who = HOSTS[r.idea.id][r.b - 1]; return { who, name: NAMES[who], src: `art/${who}-${AGE(r.b)}.webp` }; };

  // A level is a journey: its big-idea activities and its subject labs, taken in turn.
  const labIds = Object.keys(LABS), LABTIME = 10;
  const path = b => { const main_ = ids.filter(id => id.endsWith('-' + b) && ACTIVITIES[id]), labs = labIds.filter(id => LABS[id].b === b), out = []; for (let i = 0; i < Math.max(main_.length, labs.length); i++) out.push(main_[i], labs[i]); return out.filter(Boolean); };
  const isLab = id => id in LABS, levelOf = id => (isLab(id) ? LABS[id].b : ref(id).b), titleOf = id => (isLab(id) ? LABS[id].title : ref(id).title), done = id => (isLab(id) ? !!saved[id] : stars(id) > 0);
  const kindOf = id => (isLab(id) ? LABS[id].subject : `Big idea: ${ref(id).idea.name}`), timeOf = id => (isLab(id) ? LABTIME : ACTIVITIES[id].time);
  const badge = id => (isLab(id) ? el('i', { class: 'got', role: 'img', 'aria-label': done(id) ? 'Done' : 'Not done yet' }, done(id) ? '★' : '☆') : el('i', { class: 'got', role: 'img', 'aria-label': `${stars(id)} of 3 stars` }, starText(id)));
  const picture = id => el('span', { class: 'pic' }, el('img', { src: `art/${isLab(id) ? id : 'act-' + id}.webp`, alt: '', loading: 'lazy' }));
  const KIDS = [['weiming-p', 'aisyah-p'], ['chloe-p', 'arjun-p'], ['aisyah-p', 'chloe-p'], ['priya-s', 'arjun-s'], ['aisyah-s', 'chloe-s'], ['priya-j', 'chloe-j']];
  const toLevel = b => ({ href: '#level-' + b });
  const strip = id => { const b = levelOf(id); return el('nav', { class: `band trail b${b}`, 'aria-label': `${BANDS[b - 1].name}, in order` }, el('ol', {}, path(b).map((n, i) => el('li', { class: n === id ? 'here' : done(n) ? 'done' : '' }, el('a', { ...link(n), 'aria-current': n === id ? 'step' : false }, el('b', {}, done(n) && n !== id ? '★' : i + 1), el('span', {}, titleOf(n))))))); };
  const onward = id => { const b = levelOf(id), p = path(b), n = p[p.indexOf(id) + 1]; return el('section', { class: `band onward b${b}` }, n ? el('a', { class: 'nextcard', ...link(n) }, picture(n), el('span', {}, el('small', {}, `Next in ${BANDS[b - 1].name}`), el('b', {}, titleOf(n)), el('span', {}, kindOf(n)))) : el('a', { class: 'nextcard', ...(b < 6 ? toLevel(b + 1) : { href: '#journey' }) }, el('span', { class: 'pic' }, el('img', { src: 'art/friends.webp', alt: '', loading: 'lazy' })), el('span', {}, el('small', {}, `You have reached the end of ${BANDS[b - 1].name}`), el('b', {}, b < 6 ? `Move up to ${BANDS[b].name}` : 'See the end of the journey'))), el('p', {}, el('a', toLevel(b), `Back to all of ${BANDS[b - 1].name}`))); };

  function level(b) {
    const B = BANDS[b - 1], p = path(b), n = p.filter(done).length, first = p.find(id => !done(id)), later = MAP.filter(m => !ACTIVITIES[`${m.id}-${b}`]).map(m => m.titles[b - 1]);
    document.title = B.name;
    main.replaceChildren(el('section', { class: `band top scene s${b} b${b}` }, el('p', { class: 'crumb' }, el('a', { href: '#home' }, 'All levels'), ` / ${B.name}`),
        el('div', { class: 'meet' }, el('div', { class: 'pairup' }, KIDS[b - 1].map(k => el('img', { class: 'host', src: `art/${k}.webp`, alt: '' }))), el('div', { class: 'bubble' }, el('h1', {}, B.name), el('p', { class: 'hook' }, 'Follow the path from 1. Each big idea builds a computational thinking skill. Subject labs show the same thinking in your other lessons.'), first ? el('a', { class: 'btn', ...link(first) }, n ? `Carry on: ${titleOf(first)}` : `Start: ${titleOf(first)}`) : ''))),
      el('section', { class: `band b${b}` }, el('h2', {}, `Your path: ${n} of ${p.length} done`), el('ol', { class: 'path' }, p.map((id, i) => el('li', {}, el('a', { class: 'stopcard' + (isLab(id) ? ' lab' : ''), ...link(id) }, picture(id), el('span', { class: 'num', 'aria-hidden': 'true' }, i + 1), el('span', { class: 'words' }, el('small', {}, `${kindOf(id)} · ${timeOf(id)} min`), el('b', {}, titleOf(id)), badge(id)))))),
        later.length ? el('p', { class: 'quiet' }, `Coming later: ${later.join(', ')}.`) : '',
        b < 6 ? el('p', {}, el('a', { class: 'btn', ...toLevel(b + 1) }, `Next level: ${BANDS[b].name}`)) : el('p', {}, el('a', { class: 'btn', href: '#journey' }, 'See the end of the journey'))));
  }

  function lab(id) {
    const L = LABS[id], stage = el('div', { class: 'stage' }), kin = L.kin && ACTIVITIES[L.kin] ? L.kin : ''; document.title = L.title;
    main.replaceChildren(el('section', { class: `band top labtop b${L.b}` }, el('p', { class: 'crumb' }, el('a', toLevel(L.b), BANDS[L.b - 1].name), ` / ${L.subject}`),
        el('div', { class: 'labhead' }, el('img', { src: `art/${id}.webp`, alt: '' }), el('div', { class: 'bubble' }, el('h1', {}, L.title), el('p', { class: 'hook' }, L.hook), voice(id, 'Read it to me')))),
      strip(id), el('section', { class: `band play b${L.b}` }, stage),
      el('section', { class: 'band' }, el('div', { class: 'cols' }, el('div', { class: 'keep' }, el('h2', {}, 'What the computer did'), el('p', {}, L.how), voice(id + '-how'), CT[id] ? el('p', { class: 'thinkline' }, el('b', {}, `Your computational thinking: ${skill(id)[0].toLowerCase()}. `), CT[id][1]) : ''), el('div', {}, el('h2', {}, `In the ${L.subject} lesson`), el('p', {}, L.teach), kin ? el('p', {}, 'More on this idea: ', el('a', link(kin), titleOf(kin)), ` (${ref(kin).band.short})`) : ''))),
      onward(id));
    L.make(stage, () => { if (!saved[id]) { saved[id] = 1; save(); document.querySelector('.trail .here')?.classList.add('done'); } });
  }

  // One activity to show each thinking skill on the home page, spread across the levels.
  const TRY = { break: 'sorting-2', pattern: 'steps-2', focus: 'networks-1', steps: 'networks-4', reason: 'rules-3', check: 'learning-5' };
  const skill = id => SKILLS[CT[id][0]];

  function home() {
    document.title = 'SG computing thinkers';
    const floors = BANDS.map(b => el('div', { class: 'floor' }, el('span', { class: 'level' }, b.short), MAP.map(m => {
      const id = `${m.id}-${b.id}`, t = m.titles[b.id - 1];
      return ACTIVITIES[id] ? el('a', { class: 'win lit', ...link(id), 'aria-label': `${t}. ${b.name}. ${stars(id)} of 3 stars` }, el('span', {}, t), el('i', { 'aria-hidden': 'true' }, starText(id))) : el('div', { class: 'win' }, el('span', {}, t), el('small', {}, 'Coming soon'));
    })));
    const live = b => ids.filter(id => id.endsWith('-' + b.id)), cast = ['aisyah-p', 'weiming-p', 'chloe-p', 'arjun-s', 'aisyah-s', 'priya-j'], tall = [150, 176, 200, 232, 246, 258];
    const labCard = id => el('a', { class: `subject b${LABS[id].b}`, ...link(id) }, el('img', { src: `art/${id}.webp`, alt: '', loading: 'lazy' }), el('span', {}, el('small', {}, `${LABS[id].subject} · ${BANDS[LABS[id].b - 1].short}`), el('b', {}, LABS[id].title)));
    const stage3 = [['Primary', [1, 2, 3]], ['Secondary', [4, 5]], ['JC', [6]]];
    main.replaceChildren(
      el('section', { class: 'hero' }, el('img', { src: 'art/hero.webp', alt: 'Aisyah points the way while Chloe repairs a friendly robot. Arjun holds arrow cards and Wei Ming brings a toolbox.', width: 1672, height: 941 }),
        el('div', { class: 'intro' }, el('h1', {}, 'Computing for every student'), el('p', {}, 'Puzzles, code and AI projects to develop computational thinking and informatics for Primary 1 to JC 2. Free, and no experience needed.'), el('a', { class: 'btn', href: '#levels', onclick: e => { e.preventDefault(); document.getElementById('levels').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }, 'Pick your level'))),
      el('section', { class: 'band', id: 'levels' }, el('h2', {}, 'Pick your level'), el('p', {}, 'Stay in one level and finish its path before you move up. New to computing? Start one level lower.'), el('div', { class: 'levels' }, BANDS.map((b, i) => el('article', { class: 'level-card b' + b.id }, el('a', { class: 'lead', ...toLevel(b.id), 'aria-label': b.name }, el('h3', {}, b.name.replace(/ (?=\d|to )/g, '\u00a0').replace('\u00a0', ' ')), KIDS[i].map(k => el('img', { src: `art/${k}.webp`, alt: '', loading: 'lazy' }))), live(b).map(id => el('a', { class: 'go', ...link(id) }, el('b', {}, ref(id).title), el('small', {}, `${ref(id).idea.name} · ${ACTIVITIES[id].time} min`), badge(id))), el('a', { class: 'go labs', ...toLevel(b.id) }, el('b', {}, 'Subject labs'), el('small', {}, labIds.filter(id => LABS[id].b === b.id).map(id => LABS[id].subject).join(', '))), el('div', { class: 'startrow' }, el('a', { class: 'btn', ...toLevel(b.id) }, `${path(b.id).some(done) ? 'Carry on' : 'Start'}: ${b.short}`)))))),
      el('section', { class: 'band thinkband', id: 'thinking' }, el('h2', {}, 'What is computational thinking?'), el('p', { class: 'hook' }, 'It is a way to solve problems so clearly that a person or a computer could follow your plan. This site builds six of its skills. You can use them anywhere, with or without a computer.'),
        el('ul', { class: 'skills' }, Object.entries(SKILLS).map(([k, [n, , d]]) => el('li', {}, el('b', {}, n), el('span', {}, d), el('a', link(TRY[k]), `Try it: ${ref(TRY[k]).title} (${ref(TRY[k]).band.short})`))))),
      el('section', { class: 'band subjects', id: 'subjects' }, el('div', { class: 'subjecttop' }, el('div', {}, el('h2', {}, 'Computing is in every subject'), el('p', { class: 'hook' }, 'How does a drum machine keep a beat? Why does a search miss half of history? Each lab starts with a question from a real lesson. Try your favourite subject first.')), el('img', { src: 'art/friends.webp', alt: 'The friends paint, make music, run, do an experiment and code with their robot.', loading: 'lazy' })), stage3.map(([n, bs]) => [el('h3', {}, n), el('div', { class: 'subjectgrid' }, labIds.filter(id => bs.includes(LABS[id].b)).map(labCard))]).flat()),
      el('section', { class: 'band cff' }, el('div', { class: 'cffrow' }, el('div', {}, el('h2', {}, 'Learn AI by making something good'), el('p', {}, 'Make a storybook. Train a recycling helper. Test an alarm that keeps seniors safe. At every step you also learn where AI goes wrong, and who should decide.'), el('a', { class: 'btn', href: '#code-for-fun' }, 'See the AI projects')), el('div', { class: 'trio', 'aria-hidden': 'true' }, ['aisyah-p', 'robot-p', 'priya-s'].map(k => el('img', { src: `art/${k}.webp`, alt: '', loading: 'lazy' }))))),
      el('section', { class: 'band mapband' }, el('h2', {}, 'See how ideas grow'), el('p', {}, 'Start at the top with Primary 1 to 2 and read down to JC. Every column is one big idea that comes back, a little deeper, at each level.'),
        el('div', { class: 'hdb', role: 'group', 'aria-label': 'Activity map' }, el('div', { class: 'floor deck' }, el('span', { class: 'level' }, 'Level'), MAP.map(m => el('b', {}, m.name))), floors)),
      el('section', { class: 'band journey', id: 'journey' }, el('h2', {}, 'The end of the journey'), el('p', {}, 'From guiding a robot in Primary 1 to proving a plan in JC 2. The friends grew up, and so did their questions. What will you make next?'),
        el('div', { class: 'platform' }, BANDS.map((b, k) => el('a', { class: 'board', ...toLevel(b.id), 'aria-label': b.name }, el('img', { src: `art/${cast[k]}.webp`, alt: '', loading: 'lazy', style: `--h:${tall[k]}` }), el('i', { class: 'dot' }), el('b', {}, b.short))))));
  }

  // The Code for Fun track: AI projects for primary and secondary, with responsible use built in.
  function codeForFun() {
    document.title = 'AI for good';
    const card = (id, line) => el('a', { class: 'proj b' + ref(id).b, ...link(id) }, el('img', { src: host(id).src, alt: '' }), el('div', {}, el('small', {}, ref(id).band.name), el('b', {}, ref(id).title), el('span', {}, line)));
    const unit = (title, who, need, rows, end) => el('details', { class: 'notes unit' }, el('summary', {}, title), el('p', {}, who), el('p', {}, el('b', {}, 'You need: '), need), el('ol', {}, rows.map(([h, t]) => el('li', {}, el('b', {}, h + ' '), t))), el('p', {}, el('b', {}, 'Show and tell: '), end));
    main.replaceChildren(el('section', { class: 'band top b3' }, el('h1', {}, 'AI for good'), el('p', { class: 'hook' }, 'Three questions run through every project. How does it learn? What can we make with it? What could go wrong, and who decides?')),
      el('section', { class: 'band' }, el('h2', {}, 'Primary: learn how AI works, then make a storybook'), el('div', { class: 'projs' }, card('learning-1', 'Show a robot examples, and see how it gets mixed up.'), card('learning-2', 'Be a next-word machine. Then make it fair.'), card('learning-3', 'Edit an AI draft into a picture book of your own.')),
        el('h2', {}, 'Secondary: use AI to solve a real problem'), el('div', { class: 'projs' }, card('learning-4', 'Train and test a helper for the blue recycling bin.'), card('learning-5', 'Tune a fall alarm, then check who it fails.'), card('learning-6', 'JC extension: see the maths inside machine learning.'))),
      el('section', { class: 'band keepband' }, el('h2', {}, 'Four checks before you trust an AI'), el('ol', { class: 'checks' }, [['Is it true?', 'Look it up in a book or on a site you trust.'], ['Is it fair?', 'Ask who is missing and who might be hurt.'], ['Is it private?', 'Never share names, faces, addresses or phone numbers.'], ['Is it mine?', 'Say what the AI did and what you did.']].map(([h, t]) => el('li', {}, el('b', {}, h), el('span', {}, t))))),
      el('section', { class: 'band' }, el('h2', {}, 'Project plans for teachers'), el('p', {}, 'Each plan starts with the activities on this site. A real AI tool is optional. If you use one, choose a tool your school has approved, and stay with the class.'),
        unit('Primary 5 to 6: our neighbourhood storybook (5 lessons of 1 hour)', 'Pupils make a digital picture book for a real reader, such as a Primary 1 buddy.', 'one device for each pair, and paper. A slides app works well for the final book.', [
          ['How machines write.', 'Do “The story machine”. Pupils explain in one sentence how it picks a word.'], ['Find a story.', 'Interview the P1 buddies: what do they like, and what worries them? Plan a hero, a place, a problem and an ending on paper.'],
          ['Draft and edit.', 'Do “AI storybook studio”. Then use the four checks on a new draft of the pair’s own story, from the teacher or an approved tool.'], ['Make the pictures.', 'Draw, photograph objects, or build scenes. Do not use photos of classmates in AI tools.'], ['Test and share.', 'Read it to the buddy, watch their face, and improve one page. Add a page that says who did what.']], 'the book, one page that changed after testing, and one thing the AI got wrong.'),
        unit('Secondary 1 to 3: a small AI for a real need (8 lessons of 1 hour)', 'Teams choose a problem near them: recycling, food waste in the canteen, lost items, or help for seniors.', 'one device for each team, and data the team collects itself without personal details.', [
          ['Meet the user.', 'Talk to the people who have the problem. Write: who, what goes wrong, how often.'], ['Does it need AI?', 'List three ideas without AI first, such as a sign, a checklist or a timetable. Choose AI only if a pattern is hard to write as a rule.'],
          ['Learn from examples.', 'Do “Blue bin helper”. Discuss what makes a good set of examples.'], ['Collect data.', 'Gather at least 40 varied examples and set 10 aside for testing.'], ['Build.', 'Train a simple model, or use the nearest-neighbour method on paper or in a spreadsheet.'],
          ['Test.', 'Do “The fall alarm”. Then count each kind of mistake for each group of users.'], ['Plan for harm.', 'Decide what happens when the AI is unsure, who is responsible, and how people agree to take part or say no.'], ['Pitch.', 'Give a three-minute demo to a real user. Include one failure.']], 'a demo, a table of mistakes, and a decision: use it, change it, or do not use AI.'),
        el('h2', {}, 'Right for each age'), el('ul', { class: 'plain' }, [['P1 to P3:', 'pupils do not use AI tools. They learn on paper or with the class screen that machines learn from examples and make mistakes.'], ['P4 to P6:', 'pupils use only tools made for education, with a teacher present. The storybook helper on this site is a practice helper that runs on the page and sends nothing out.'], ['Secondary and JC:', 'students may use AI in set tasks. They say where they used it, and check it.']].map(([b, t]) => el('li', {}, el('b', {}, b + ' '), t))),
        el('p', {}, 'These follow ', el('a', { href: 'https://www.moe.gov.sg/news/forum-letter-replies/20260413-schools-introduce-ai-in-approach-that-is-age-and-development-appropriate' }, 'MOE’s approach to AI by age'), '. The projects respond to the ', el('a', { href: 'https://www.mddi.gov.sg/newsroom/-speech-by-mos-rahayu-mahzam-at-the-committee-of-supply-debate-2026/' }, '2027 update to Code for Fun'), ', which adds AI skills. They are community ideas, not official Code for Fun lessons.')));
  }

  function question(id, q, i) {
    const box = el('div', { class: 'q' }), out = say(), again = el('div', { class: 'row' }); let tries = 0, over = false;
    const mark = ok => {
      if (over) return; tries++;
      if (ok) { over = true; tell(out, 'Correct. ' + q.why, 'good'); if (!rec(id).q[i] || tries === 1) rec(id).q[i] = tries === 1 ? 1 : 2; save(); refresh(id); return; }
      tell(out, tries === 1 ? 'Not yet. Hint: ' + q.hint : 'Here is how: ' + q.why + ' Now try it yourself.', 'try');
    };
    box.append(el('div', { class: 'askrow' }, el('p', { class: 'ask' }, `${i + 1}. ${q.q}`), voice(`${id}-q${i + 1}`, 'Listen', 'listen mini')));
    if (q.opts) {
      // A fixed rotation, so the right answer is not always first.
      const n = q.opts.length, turn = (i * 2 + id.length + ref(id).b) % n, order = q.opts.map((_, k) => (k + turn) % n);
      const bs = order.map(k => btn(q.opts[k], () => { if (over) return; bs.forEach(b => b.classList.remove('right', 'wrong')); bs[order.indexOf(k)].classList.add(k === q.a ? 'right' : 'wrong'); mark(k === q.a); }, 'opt'));
      box.append(el('div', { class: 'opts' }, bs));
    } else {
      const inp = el('input', { id: `${id}-q${i}`, inputmode: 'numeric', size: 6, autocomplete: 'off' });
      box.append(el('form', { class: 'row', onsubmit: e => { e.preventDefault(); const v = inp.value.trim(); if (!/^-?\d+$/.test(v)) return over || tell(out, 'Type a whole number.', 'try'); mark(+v === q.num); } }, el('label', { for: inp.id }, 'Answer'), inp, el('button', { class: 'btn' }, 'Check')));
    }
    box.append(out, again); return box;
  }
  const refresh = id => { const s = document.getElementById('stars'); if (s) { s.textContent = starText(id); s.setAttribute('aria-label', `${stars(id)} of 3 stars`); } };

  const notes = id => { const t = ACTIVITIES[id].teach; return [el('p', {}, el('b', {}, 'Aim: '), t.aim), el('p', {}, el('b', {}, `Computational thinking: ${skill(id)[0]} (${skill(id)[1]}). `), `Students read: “${CT[id][1]}”`), el('h4', {}, `Lesson plan (${ACTIVITIES[id].time} minutes)`), el('ol', {}, t.lesson.map(x => el('li', {}, x))), el('h4', {}, 'Without devices'), el('p', {}, t.unplugged), el('h4', {}, 'Ask'), el('ul', {}, t.ask.map(x => el('li', {}, x))), el('h4', {}, 'Watch for'), el('p', {}, t.watch), el('h4', {}, `21st Century Competencies: ${E21[CC[id][0]][0]}`), el('p', {}, el('b', {}, 'Together: '), CC[id][1]), el('p', {}, el('b', {}, 'Look for: '), CC[id][2]), el('h4', {}, 'Answers'), el('ol', {}, ACTIVITIES[id].qs.map(q => el('li', {}, `${q.opts ? q.opts[q.a] : q.num}. ${q.why}`)))]; };
  const nearby = id => { const a = ACTIVITIES[id], m = MEETS[id], labs = labIds.filter(l => LABS[l].kin === id); return [el('p', {}, el('b', {}, 'Maths in this: '), a.maths + '.', a.links.length ? [' Practise: ', ...a.links.flatMap(([u, n], i) => [i ? ', ' : '', el('a', { href: MATHS + u }, n)]), '.'] : ''), m ? el('p', {}, el('b', {}, `You may know this from ${m[0]}: `), m[1]) : '', labs.length ? el('p', {}, el('b', {}, 'Same idea in a subject lab: '), ...labs.flatMap((l, i) => [i ? ', ' : '', el('a', link(l), `${LABS[l].title} (${LABS[l].subject}, ${BANDS[LABS[l].b - 1].short})`)])) : '']; };

  const syllabus = id => ACTIVITIES[id].syl ? el('div', { class: 'syl' }, el('b', {}, 'Fit with JC Maths (2027 syllabuses)'), el('ul', {}, ACTIVITIES[id].syl.map(t => el('li', {}, t)))) : '';

  function activity(id) {
    const a = ACTIVITIES[id], r = ref(id), stage = el('div', { class: 'stage' });
    document.title = r.title;
    const near = d => { const n = `${r.idea.id}-${r.b + d}`; return ACTIVITIES[n] && n; }, down = near(-1), up = near(1);
    const h = host(id);
    main.replaceChildren(el('section', { class: `band top scene s${r.b} b${r.b}` }, el('p', { class: 'crumb' }, el('a', toLevel(r.b), r.band.name), ` / Big idea: ${r.idea.name}`),
        el('div', { class: 'meet' }, el('img', { class: 'host', src: h.src, alt: h.name }), el('div', { class: 'bubble' }, el('div', { class: 'row spread' }, el('h1', {}, r.title), el('span', { id: 'stars', role: 'img', 'aria-label': `${stars(id)} of 3 stars` }, starText(id))), el('p', { class: 'hook' }, a.hook), voice(id, 'Read it to me')))),
      strip(id), el('section', { class: `band play b${r.b}` }, stage),
      el('section', { class: 'band' }, el('div', { class: 'cols' }, el('div', {}, el('h2', {}, 'Check your thinking'), a.qs.map((q, i) => question(id, q, i))),
        el('div', { class: 'side' }, el('div', { class: 'keep' }, el('h2', {}, 'Remember'), el('p', {}, a.idea), voice(id + '-idea')), el('div', { class: 'thinkbox' }, el('h2', {}, 'Your computational thinking'), el('p', {}, el('b', {}, `${skill(id)[0]}. `), CT[id][1]), voice(id + '-ct')), el('h2', {}, 'How this idea grows'), down ? el('p', {}, 'Before this: ', el('a', link(down), ref(down).title), ` (${ref(down).band.short})`) : '', el('p', {}, a.next, up ? [' ', el('a', link(up), ref(up).title), ` (${ref(up).band.short})`] : ''), ...nearby(id), syllabus(id)))),
      el('section', { class: `band cc ${CC[id][0]}` }, el('div', { class: 'ccrow' }, el('div', {}, el('h2', {}, 'Try it together'), el('p', { class: 'hook' }, CC[id][1]), voice(id + '-together')), el('p', { class: 'cctag' }, el('b', {}, E21[CC[id][0]][0]), E21[CC[id][0]][1]))),
      el('section', { class: 'band' }, el('details', { class: 'notes' }, el('summary', {}, 'Teacher notes and answers'), notes(id))), onward(id));
    PLAY[id](stage, () => { if (!rec(id).play) { rec(id).play = true; save(); refresh(id); } });
  }

  const SYLLABUS = 'https://moe.gov.sg/-/media/files/secondary/fsbb/syllabus/2024-g3-computing-syllabus.pdf';
  function teachers() {
    document.title = 'For teachers';
    main.replaceChildren(el('section', { class: 'band top' }, el('h1', {}, 'For teachers'), el('p', { class: 'hook' }, 'You do not need a computing background. Every activity has a lesson plan and a version that needs no devices. The subject labs are for teachers of every subject.')),
      el('section', { class: 'band' }, el('h2', {}, 'Three ways to use it'), el('div', { class: 'levels' }, [['Ten-minute starter', 'Open the interactive part on the class screen. Ask students to predict before anyone taps.'], ['One lesson', 'Follow the lesson plan in the notes. Students work in pairs on one device and take turns.'], ['At home', 'Students follow the path for their level. Hints and worked answers let them carry on alone.']].map(([h, t]) => el('article', {}, el('h3', {}, h), el('p', {}, t)))),
        el('h2', {}, 'Computational thinking'), el('p', {}, 'Each activity names the one skill it practises most. Read a list from the top to see how the skill grows from Primary 1 to JC. The first four skills are the ones named in ', el('a', { href: SYLLABUS }, 'MOE’s G3 Computing syllabus'), '. We added logical reasoning and evaluation, which are often taught with them. The matching is ours, not MOE’s.'),
        el('div', { class: 'levels' }, Object.entries(SKILLS).map(([k, [n, term, d]]) => el('article', { class: 'skillbox' }, el('h3', {}, n), el('p', {}, el('b', {}, term[0].toUpperCase() + term.slice(1) + '. '), d), el('ul', { class: 'plain' }, ids.filter(i => CT[i][0] === k).map(i => el('li', {}, el('a', link(i), ref(i).title), ` (${ref(i).band.short})`)))))),
        el('h2', {}, '21st Century Competencies'), el('p', {}, 'Every activity ends with a challenge to do with other people, away from the screen. Each one practises one of ', el('a', { href: 'https://www.moe.gov.sg/education-in-sg/21st-century-competencies' }, 'MOE’s emerging 21st Century Competencies'), ', and the notes say what to look for. The matching is ours, not MOE’s.'),
        el('div', { class: 'levels' }, Object.entries(E21).map(([k, [n, d]]) => el('article', { class: 'ccbox ' + k }, el('h3', {}, n), el('p', {}, d), el('ul', { class: 'plain' }, ids.filter(i => CC[i][0] === k).sort((x, y) => ref(x).b - ref(y).b).map(i => el('li', {}, el('a', link(i), ref(i).title), ` (${ref(i).band.short})`)))))),
        el('h2', {}, 'Find your subject'), el('p', {}, 'Each lab takes about ten minutes and starts from something your subject already teaches. Use it as a starter, then go back to your lesson.'),
        labIds.map(id => el('details', { class: 'notes' }, el('summary', {}, `${LABS[id].subject}: ${LABS[id].title} · ${BANDS[LABS[id].b - 1].short}`), el('p', {}, el('a', link(id), 'Open the lab')), el('p', {}, el('b', {}, 'In your lesson: '), LABS[id].teach), el('p', {}, el('b', {}, 'The computing: '), LABS[id].how), CT[id] ? el('p', {}, el('b', {}, 'The thinking skill: '), `${skill(id)[0]} (${skill(id)[1]}). Students read: “${CT[id][1]}”`) : '')),
        el('h2', {}, 'How the spiral works'), el('p', {}, 'Students work through one level at a time, and each big idea returns at the next level. A student who finds an activity hard can go back one level in the same big idea. An older student who is new to computing can start lower without missing anything.'),
        el('h2', {}, 'All lesson notes'), BANDS.flatMap(b => [el('h3', {}, b.name), ...ids.filter(i => i.endsWith('-' + b.id)).map(id => el('details', { class: 'notes' }, el('summary', {}, `${ref(id).title} · ${ref(id).idea.name} · ${ACTIVITIES[id].time} min`), el('p', {}, el('a', link(id), 'Open the activity')), ...nearby(id), syllabus(id), notes(id)))])));
  }

  function route(first) {
    const h = location.hash.slice(1);
    if (h === 'main') return main.focus();
    quiet();
    const lv = /^level-([1-6])$/.exec(h);
    if (ACTIVITIES[h]) activity(h); else if (LABS[h]) lab(h); else if (lv) level(+lv[1]); else if (h === 'teachers') teachers(); else if (h === 'code-for-fun') codeForFun(); else home();
    document.querySelectorAll('nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + (['teachers', 'code-for-fun', 'subjects'].includes(h) ? h : 'home')));
    const spot = ['subjects', 'levels', 'journey'].includes(h) && document.getElementById(h);
    if (first !== true) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
    if (spot) spot.scrollIntoView();
  }
  addEventListener('hashchange', route); route(true);
}
