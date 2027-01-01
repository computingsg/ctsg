// Pages, questions and progress. Content is in content.js; the interactive parts are in play.js.
{
  const main = document.getElementById('main'), KEY = 'sg-computing-thinkers';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage is off: carry on without it */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* same */ } };
  // A second tab keeps its own copy. Take in what it saves, so that neither tab writes over the other's stars.
  addEventListener('storage', e => { if (e.key === KEY) try { saved = JSON.parse(e.newValue) || {}; } catch { /* keep what we have */ } });
  const rec = id => (saved[id] ||= { play: false, q: {} });
  // Each star has its own place and its own meaning: the activity is solved, every question is answered, every answer came without a hint.
  // A student who comes back can still earn the last one.
  const starsOf = id => { const r = saved[id] || { q: {} }, a = Object.values(r.q), all = a.length === ACTIVITIES[id].qs.length; return [!!r.play, all, all && a.every(v => v === 1)]; };
  const stars = id => starsOf(id).filter(Boolean).length, starText = id => starsOf(id).map(on => (on ? '★' : '☆')).join('');
  const starRow = id => el('ul', { id: 'stars', 'aria-label': 'Stars' }, starsOf(id).map((on, i) => el('li', { class: on ? 'won' : '' }, el('b', { 'aria-hidden': 'true' }, on ? '★' : '☆'), ['Solve it', `${ACTIVITIES[id].qs.length} questions`, 'No hints'][i], el('span', { class: 'sr' }, on ? ' (done)' : ' (not done yet)'))));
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
  const isLab = id => id in LABS, levelOf = id => (isLab(id) ? LABS[id].b : ref(id).b), titleOf = id => (isLab(id) ? LABS[id].title : ref(id).title), done = id => (isLab(id) ? !!saved[id] : !!saved[id]?.play);
  const kindOf = id => (isLab(id) ? LABS[id].subject : `Big idea: ${ref(id).idea.name}`), timeOf = id => (isLab(id) ? LABTIME : ACTIVITIES[id].time);
  const badge = id => (isLab(id) ? el('i', { class: 'got', role: 'img', 'aria-label': done(id) ? 'Done' : 'Not done yet' }, done(id) ? '★' : '☆') : el('i', { class: 'got', role: 'img', 'aria-label': `${stars(id)} of 3 stars` }, starText(id)));
  const picture = id => el('span', { class: 'pic' }, el('img', { src: `art/${isLab(id) ? id : 'act-' + id}.webp`, alt: '', loading: 'lazy' }));
  const KIDS = [['weiming-p', 'aisyah-p'], ['chloe-p', 'arjun-p'], ['aisyah-p', 'chloe-p'], ['priya-s', 'arjun-s'], ['aisyah-s', 'chloe-s'], ['priya-j', 'chloe-j']];
  const toLevel = b => ({ href: '#level-' + b }), forLevel = b => ({ href: '#teachers-' + b });
  // The trail of a level, in order. On a phone it folds to one line, such as "1 of 9", which opens a list of the names.
  const trail = (b, label, what, all, id, won, name) => {
    const nav = el('nav', { class: `band trail b${b}`, 'aria-label': label }), fold = btn(el('span', {}, el('b', {}, `${all.indexOf(id) + 1} of ${all.length}`), ' ' + what), () => fold.setAttribute('aria-expanded', String(nav.classList.toggle('open'))), 'fold', { 'aria-expanded': 'false' });
    nav.append(fold, el('ol', {}, all.map((n, i) => el('li', { class: n === id ? 'here' : won(n) ? 'done' : '' }, el('a', { ...link(n), 'aria-current': n === id ? 'step' : false }, el('b', {}, won(n) && n !== id ? '★' : i + 1), el('span', {}, name(n)))))));
    return nav;
  };
  const strip = id => { const b = levelOf(id), name = BANDS[b - 1].name; return trail(b, `${name}, in order`, `in ${name}`, path(b), id, done, titleOf); };
  // On a phone the game starts below the first screen. This button goes there.
  const playNow = (b, stage) => btn(b < 4 ? 'Play now' : 'Start', () => { stage.focus({ preventScroll: true }); bringUp(stage); }, 'btn playnow');
  const gameBox = () => el('div', { class: 'stage', tabindex: '-1', role: 'group', 'aria-label': 'The activity' });
  // The card at the end of a page: the next stop, or after the last stop the first one that is not done yet. A level ends only when every stop is done.
  const after = b => (b < 6 ? [toLevel(b + 1), `Move up to ${BANDS[b].name}`] : [{ href: '#journey' }, 'See the end of the journey']);
  const onward = id => {
    const b = levelOf(id), name = BANDS[b - 1].name, p = path(b), i = p.indexOf(id) + 1, n = p[i] || p.find(x => x !== id && !done(x)), [up, words] = after(b);
    return el('section', { class: `band onward b${b}` }, n ? el('a', { class: 'nextcard', ...link(n) }, picture(n), el('span', {}, el('small', {}, `${i < p.length ? 'Next' : 'Still to do'} in ${name}`), el('b', {}, titleOf(n)), el('span', {}, kindOf(n))))
      : el('a', { class: 'nextcard', ...up }, el('span', { class: 'pic' }, el('img', { src: 'art/friends.webp', alt: '', loading: 'lazy' })), el('span', {}, el('small', {}, done(id) ? `You have finished ${name}` : `Solve this one to finish ${name}`), el('b', {}, words))),
      el('p', {}, el('a', toLevel(b), `Back to all of ${name}`), ...(n && i === p.length ? [' or ', el('a', up, words[0].toLowerCase() + words.slice(1))] : [])));
  };
  const settle = id => document.querySelector('.onward')?.replaceWith(onward(id));

  // Endless practice. ids is one activity, or every activity of a level for mixed practice.
  const HARD = ['Easy', 'Medium', 'Hard'];
  const solved = id => saved['p:' + id] || [0, 0, 0];
  // What was typed, without commas, spaces or a percent sign. A percentage typed as a decimal gets a reply that says how to change it.
  const typed = inp => inp.value.trim().replace(/[−–]/, '-').replace(/[,\s]|%$/g, ''), whole = q => 'Type a whole number.' + (/percent/.test(q) ? ' As a percentage, 0.5 is 50.' : '');
  function drill(ids_) {
    const mixed = ids_.length > 1, box = el('div', { class: 'drill stage' }), bar = el('div', { class: 'rounds' }), pane = el('div'); let d = 1, run = 0, last = '';
    const label = k => { const n = ids_.reduce((t, id) => t + solved(id)[k], 0); return `${HARD[k]}${n ? ` · ${n} solved` : ''}`; };
    const tabs = () => bar.replaceChildren(...HARD.map((_, k) => btn(label(k), () => { d = k + 1; run = 0; fresh(); }, 'tab', { 'aria-pressed': String(k + 1 === d) })), el('span', { class: 'streak', role: 'status' }, run ? `${run} in a row ${'★'.repeat(Math.min(run, 5))}` : ''));
    // A mixed puzzle changes the activity each time. "Another one like it" stays on the activity, with new numbers and the same kind of question where there is one.
    const kind = p => p.q.replace(/\d[\d.,]*|True|False/g, '#').split(' ').slice(0, 5).join(' ');
    function fresh(focus, again) {
      quiet(); tabs(); let id, p, k = 0; do { const pool = again && last ? [last] : mixed ? ids_.filter(x => x !== last) : ids_; id = pool[Math.floor(Math.random() * pool.length)]; p = GEN[id](d); } while ((JSON.stringify(p) === fresh.was || (again === fresh.d && kind(p) !== fresh.kind)) && k++ < 40); last = id; fresh.was = JSON.stringify(p); fresh.kind = kind(p); fresh.d = d;
      const out = say(), after = el('div', { class: 'row' }), ask_ = el('p', { class: 'ask', tabindex: '-1' }, p.q); let tries = 0, over = false;
      const next = cls => btn(mixed ? 'Next mixed puzzle' : 'Next puzzle', () => fresh(true), cls);
      const mark = (ok, tip) => {
        if (over) return; tries++;
        if (!ok) { if (tries === 1) run = 0; tabs(); tell(out, tries === 1 ? 'Not yet. ' + (tip || p.hint) : tries === 2 ? 'Not yet. ' + (tip ? tip + ' ' : '') + p.hint : 'Here is how: ' + p.why, 'try'); if (tries === 3) after.replaceChildren(...[btn('Try another one like it', () => fresh(true, d)), d > 1 && btn(`Try ${HARD[d - 2]}`, () => { d--; fresh(true, d); }, 'btn alt'), mixed && next('btn alt'), mixed && el('a', { class: 'btn alt', ...link(id) }, `Go back to ${titleOf(id)}`)].filter(Boolean)); return; }
        over = true; tell(out, 'Correct. ' + p.why, 'good');
        if (tries === 1) { run++; const c = [...solved(id)]; c[d - 1]++; saved['p:' + id] = c; save(); } tabs();
        after.replaceChildren(next('btn'), run >= 3 && d < 3 ? btn(`Ready for ${HARD[d]}?`, () => { d++; run = 0; fresh(true); }, 'btn alt') : '');
        after.firstChild.focus({ preventScroll: true });
      };
      const parts = [el('div', { class: 'askrow' }, ask_, id in STEMS ? voice(`${id}-p${d}`, 'Listen', 'listen mini') : ''), mixed ? el('p', { class: 'quiet' }, `From ${titleOf(id)}`) : '', p.fig ? el('div', { class: 'pfig', html: p.fig }) : ''];
      if (p.opts) { const order = p.opts.map((o, i) => [Math.random(), o, i]).sort((x, y) => x[0] - y[0]), pics = p.opts.some(o => o[0].h); const bs = order.map(([, [t, tip], i]) => btn('', () => { if (over) return; bs.forEach(b => b.classList.remove('wrong')); bs[order.findIndex(o => o[2] === i)].classList.add(i ? 'wrong' : 'right'); mark(!i, tip); }, 'opt')); order.forEach(([, [t]], k_) => { if (t.h) bs[k_].innerHTML = t.h; else bs[k_].textContent = t; }); parts.push(el('div', { class: 'opts' + (pics ? ' pics' : ' short') }, bs)); }
      else { const inp = el('input', { id: 'drill-in', inputmode: id === 'learning-6' ? 'text' : 'numeric', size: 7, autocomplete: 'off' }); parts.push(el('form', { class: 'row', onsubmit: e => { e.preventDefault(); const v = typed(inp); if (!/^-?\d+$/.test(v)) return over || tell(out, whole(p.q), 'try'); mark(+v === p.num, (p.traps.find(t => t[0] === +v) || [])[1]); } }, el('label', { for: 'drill-in' }, 'Answer'), inp, el('button', { class: 'btn' }, 'Check'))); }
      pane.replaceChildren(...parts.filter(Boolean), out, after); if (focus) ask_.focus({ preventScroll: true });
    }
    box.append(bar, pane); fresh(); return box;
  }
  function mix(b) {
    const B = BANDS[b - 1]; document.title = `Mixed practice: ${B.name}`;
    main.replaceChildren(el('section', { class: `band top b${b}` }, el('p', { class: 'crumb' }, el('a', toLevel(b), B.name), ' / Mixed practice'), el('h1', {}, 'Mixed practice'), el('p', { class: 'hook' }, `Fresh puzzles from all six big ideas in ${B.name}. They never run out. Work out which idea you need, then solve it.`)),
      el('section', { class: `band play b${b}` }, drill(ids.filter(id => ref(id).b === b))), el('section', { class: `band b${b}` }, el('p', {}, el('a', toLevel(b), `Back to all of ${B.name}`))));
  }

  // Coding missions and the free playground.
  const codeIds = Object.keys(MISSIONS), codeAt = b => codeIds.filter(id => id.startsWith(`code-${b}-`)), missionPic = id => (MISSIONS[id].pic || (MISSIONS[id].kind === 'draw' || MISSIONS[id].drawFn ? `${id}.svg` : `act-${MISSIONS[id].kin}.webp`));
  const KIND = b => (b < 3 ? 'Blocks' : b === 3 ? 'Blocks or Python' : 'Python');
  const missionCard = id => { const b = +id[5]; return el('li', {}, el('a', { class: `stopcard b${b}`, ...link(id) }, el('span', { class: 'pic' }, el('img', { src: 'art/' + missionPic(id), alt: '', loading: 'lazy' })), el('span', { class: 'num', 'aria-hidden': 'true' }, id[7]), el('span', { class: 'words' }, el('small', {}, `Coding mission · ${KIND(b)}`), el('b', {}, MISSIONS[id].title), el('i', { class: 'got', role: 'img', 'aria-label': saved[id] ? 'Done' : 'Not done yet' }, saved[id] ? '★' : '☆')))); };
  // The story of a mission. What the program should print stands on a line of its own, so that nobody copies a full stop.
  const storyOf = m => [m.story, m.shows ? el('code', { class: 'shows' }, m.shows) : ''];
  const missionNotes = id => { const m = MISSIONS[id]; return [el('p', {}, el('b', {}, 'Teaching point: '), m.teach), el('p', {}, el('b', {}, 'Look for: '), m.look), el('p', {}, el('b', {}, `Computational thinking: `), `${SKILLS[m.skill][0]} (${SKILLS[m.skill][1]}).`), el('p', {}, el('b', {}, 'One way to do it: ')), el('pre', {}, m.solution)]; };
  function mission(id) {
    const m = MISSIONS[id], b = +id[5], B = BANDS[b - 1], all = codeAt(b), nxt = codeIds[codeIds.indexOf(id) + 1], up = nxt && nxt[5] !== id[5]; document.title = m.title;
    const who = KIDS[b - 1][+id[7] % 2], stage = gameBox(), ending = () => (codeIds.every(x => saved[x]) ? 'You finished every mission' : 'This is the last mission');
    main.replaceChildren(el('section', { class: `band top scene s${b} b${b}` }, el('p', { class: 'crumb' }, el('a', toLevel(b), B.name), ' / Coding mission'), el('div', { class: 'meet' }, el('img', { class: 'host', src: `art/${who}.webp`, alt: '' }), el('div', { class: 'bubble' }, el('h1', {}, m.title), el('p', { class: 'hook' }, storyOf(m)), el('div', { class: 'starts' }, voice(id, 'Read it to me'), playNow(b, stage))))),
      trail(b, `Coding missions, ${B.name}`, 'coding missions', all, id, x => saved[x], x => MISSIONS[x].title),
      el('section', { class: `band play b${b}` }, el('h2', { class: 'sr' }, 'The activity'), stage),
      el('section', { class: 'band' }, el('p', {}, el('b', {}, `Your computational thinking: ${SKILLS[m.skill][0].toLowerCase()}. `), SKILLS[m.skill][2]), el('p', {}, 'Same idea: ', el('a', link(m.kin), titleOf(m.kin)), ` (${ref(m.kin).band.short}). `, el('a', { href: '#code' }, 'Make your own program')), el('details', { class: 'notes' }, el('summary', {}, 'Teacher notes and answer'), printRow(id), missionNotes(id))),
      el('section', { class: `band onward b${b}` }, nxt ? el('a', { class: 'nextcard', ...link(nxt) }, el('span', { class: 'pic' }, el('img', { src: 'art/' + missionPic(nxt), alt: '', loading: 'lazy' })), el('span', {}, el('small', {}, up ? `Next level: ${BANDS[b].name}` : 'Next mission'), el('b', {}, MISSIONS[nxt].title), el('span', {}, KIND(+nxt[5])))) : el('a', { class: 'nextcard', href: '#code' }, el('span', { class: 'pic' }, el('img', { src: 'art/friends.webp', alt: '', loading: 'lazy' })), el('span', {}, el('small', { class: 'ending' }, ending()), el('b', {}, 'Make your own program'))), el('p', {}, el('a', toLevel(b), `Back to all of ${B.name}`))));
    coder(stage, { id, mission: m, level: b, done: () => { if (!saved[id]) { saved[id] = 1; save(); } document.querySelector('.trail .here')?.classList.add('done'); const e = document.querySelector('.ending'); if (e) e.textContent = ending(); } });
  }
  function playground() {
    document.title = 'Code playground'; const stage = el('div', { class: 'stage' });
    main.replaceChildren(el('section', { class: 'band top b3' }, el('h1', {}, 'Code playground'), el('p', { class: 'hook' }, 'Make anything you like. Start with blocks and watch them turn into Python, or type Python yourself. It runs on this page, with no login, and your work stays on this device.')),
      el('section', { class: 'band play b3' }, stage),
      el('section', { class: 'band' }, el('h2', {}, 'Coding missions'), el('p', {}, 'Four for each level. The page checks your work and helps when something goes wrong. New to coding? Start with the first one, whatever your age.'), BANDS.flatMap(b => [el('h3', {}, `${b.name}: ${KIND(b.id).toLowerCase().replace('python', 'Python')}`), el('ol', { class: 'path missions' }, codeAt(b.id).map(missionCard))])));
    coder(stage, { id: 'mine', level: 4, done() {} });
  }

  // #level-3 is the whole page. #level-3-labs opens it at the subject labs, and #level-3-code at the coding missions.
  function level(b, part) {
    const B = BANDS[b - 1], p = path(b), first = p.find(id => !done(id)), later = MAP.filter(m => !ACTIVITIES[`${m.id}-${b}`]).map(m => m.titles[b - 1]), only = part === 'labs', shown = only ? p.filter(isLab) : p, [up, words] = after(b);
    document.title = B.name;
    main.replaceChildren(el('section', { class: `band top scene s${b} b${b}` }, el('p', { class: 'crumb' }, el('a', { href: '#home' }, 'All levels'), ` / ${B.name}`),
        el('div', { class: 'meet' }, el('div', { class: 'pairup' }, KIDS[b - 1].map(k => el('img', { class: 'host', src: `art/${k}.webp`, alt: '' }))), el('div', { class: 'bubble' }, el('h1', {}, B.name), el('p', { class: 'hook' }, 'Follow the path from 1. Each big idea builds a computational thinking skill. Subject labs show the same thinking in your other lessons.'), first ? el('a', { class: 'btn', ...link(first) }, `${p.some(done) ? 'Carry on' : 'Start'}: ${titleOf(first)}`) : el('a', { class: 'btn', ...up }, words)))),
      el('section', { class: `band b${b}`, id: 'path' }, el('h2', {}, `${only ? 'Subject labs' : 'Your path'}: ${shown.filter(done).length} of ${shown.length} done`), el('p', {}, only ? 'Each lab has one star. ' : 'Each activity has three stars: solve it, answer its three questions, and answer them with no hints. Each subject lab has one star. You can come back for a star that you missed.', only ? el('a', toLevel(b), 'See the whole path') : ''),
        el('ol', { class: 'path' }, shown.map(id => el('li', {}, el('a', { class: 'stopcard' + (isLab(id) ? ' lab' : ''), ...link(id) }, picture(id), el('span', { class: 'num', 'aria-hidden': 'true' }, p.indexOf(id) + 1), el('span', { class: 'words' }, el('small', {}, `${kindOf(id)} · ${timeOf(id)} min`), el('b', {}, titleOf(id)), badge(id)))))),
        later.length ? el('p', { class: 'quiet' }, `Coming later: ${later.join(', ')}.`) : ''),
      el('section', { class: `band codeband b${b}`, id: 'coding' }, el('h2', {}, 'Write your own code'), el('p', {}, b < 3 ? 'Join blocks to move the robot. The Python for your blocks appears beside them.' : b === 3 ? 'Build with blocks, then switch to Python when you are ready.' : 'Type real Python. The page runs it, checks it and explains mistakes.'), el('ol', { class: 'path missions' }, codeAt(b).map(missionCard))),
      el('section', { class: `band b${b}` }, el('h2', {}, 'Practise as much as you like'), el('p', {}, 'Every activity has fresh puzzles at three levels, near the end of its page. Mixed practice takes them from all six big ideas.'), el('p', {}, el('a', { class: 'btn', href: '#mix-' + b }, 'Start mixed practice')),
        b < 6 ? el('p', {}, el('a', { class: 'btn', ...toLevel(b + 1) }, `Next level: ${BANDS[b].name}`)) : el('p', {}, el('a', { class: 'btn', href: '#journey' }, 'See the end of the journey')), el('p', {}, 'For teachers: ', el('a', forLevel(b), `outcomes and lesson notes for ${B.name}`))));
  }

  function lab(id) {
    const L = LABS[id], stage = gameBox(), kin = L.kin && ACTIVITIES[L.kin] ? L.kin : ''; document.title = L.title;
    main.replaceChildren(el('section', { class: `band top labtop b${L.b}` }, el('p', { class: 'crumb' }, el('a', toLevel(L.b), BANDS[L.b - 1].name), ` / ${L.subject}`),
        el('div', { class: 'labhead' }, el('img', { src: `art/${id}.webp`, alt: '' }), el('div', { class: 'bubble' }, el('h1', {}, L.title), el('p', { class: 'hook' }, L.hook), el('div', { class: 'starts' }, voice(id, 'Read it to me'), playNow(L.b, stage))))),
      strip(id), el('section', { class: `band play b${L.b}` }, el('h2', { class: 'sr' }, 'The activity'), stage),
      el('section', { class: 'band' }, el('div', { class: 'cols' }, el('div', { class: 'keep' }, el('h2', {}, 'What the computer did'), el('p', {}, L.how), voice(id + '-how'), CT[id] ? el('p', { class: 'thinkline' }, el('b', {}, `Your computational thinking: ${skill(id)[0].toLowerCase()}. `), CT[id][1]) : ''), el('div', {}, el('h2', {}, `In the ${L.subject} lesson`), el('p', {}, L.teach), printRow(id), kin ? el('p', {}, 'More on this idea: ', el('a', link(kin), titleOf(kin)), ` (${ref(kin).band.short})`) : ''))),
      onward(id));
    L.make(stage, () => { if (!saved[id]) { saved[id] = 1; save(); document.querySelector('.trail .here')?.classList.add('done'); settle(id); } });
  }

  // One activity to show each thinking skill on the home page, spread across the levels.
  const TRY = { break: 'sorting-2', pattern: 'steps-2', focus: 'networks-1', steps: 'networks-4', reason: 'rules-3', check: 'learning-5' };
  const skill = id => SKILLS[CT[id][0]];

  function home() {
    document.title = 'SG Computing Thinkers';
    const floors = BANDS.map(b => el('div', { class: 'floor' }, el('span', { class: 'level' }, b.short), MAP.map(m => {
      const id = `${m.id}-${b.id}`, t = m.titles[b.id - 1];
      return ACTIVITIES[id] ? el('a', { class: 'win lit', ...link(id), 'aria-label': `${t}. ${b.name}. ${stars(id)} of 3 stars` }, el('span', {}, t), el('i', { 'aria-hidden': 'true' }, starText(id))) : el('div', { class: 'win' }, el('span', {}, t), el('small', {}, 'Coming soon'));
    })));
    const live = b => ids.filter(id => id.endsWith('-' + b.id)), cast = ['aisyah-p', 'weiming-p', 'chloe-p', 'arjun-s', 'aisyah-s', 'priya-j'], tall = [150, 176, 200, 232, 246, 258];
    const labCard = id => el('a', { class: `subject b${LABS[id].b}`, ...link(id) }, el('img', { src: `art/${id}.webp`, alt: '', loading: 'lazy' }), el('span', {}, el('small', {}, `${LABS[id].subject} · ${BANDS[LABS[id].b - 1].short}`), el('b', {}, LABS[id].title)));
    const stage3 = [['Primary', [1, 2, 3]], ['Secondary', [4, 5]], ['JC', [6]]];
    main.replaceChildren(
      el('section', { class: 'hero' }, el('img', { src: 'art/hero.webp', alt: 'Aisyah points the way while Chloe repairs a friendly robot. Arjun holds arrow cards and Wei Ming brings a toolbox.', width: 1672, height: 941 }),
        el('div', { class: 'intro' }, el('h1', {}, 'Computing for every student'), el('p', {}, 'Puzzles, code and AI projects to develop computational thinking and informatics for Primary 1 to JC 2. Free, and no experience needed.'), el('a', { class: 'btn', href: '#levels', onclick: e => { e.preventDefault(); bringUp(document.getElementById('levels')); } }, 'Pick your level'))),
      el('section', { class: 'band', id: 'levels' }, el('h2', {}, 'Pick your level'), el('p', {}, 'Stay in one level and finish its path before you move up. New to computing? Start one level lower.'), el('div', { class: 'levels' }, BANDS.map((b, i) => el('article', { class: 'level-card b' + b.id }, el('a', { class: 'lead', ...toLevel(b.id), 'aria-label': b.name }, el('h3', {}, b.name.replace(/ (?=\d|to )/g, '\u00a0').replace('\u00a0', ' ')), KIDS[i].map(k => el('img', { src: `art/${k}.webp`, alt: '', loading: 'lazy' }))), live(b).map(id => el('a', { class: 'go', ...link(id) }, el('b', {}, ref(id).title), el('small', {}, `${ref(id).idea.name} · ${ACTIVITIES[id].time} min`), badge(id))), el('a', { class: 'go labs', href: `#level-${b.id}-labs` }, el('b', {}, 'Subject labs'), el('small', {}, labIds.filter(id => LABS[id].b === b.id).map(id => LABS[id].subject).join(', '))), el('a', { class: 'go labs', href: `#level-${b.id}-code` }, el('b', {}, 'Coding missions'), el('small', {}, codeAt(b.id).map(id => MISSIONS[id].title).join(', '))), el('div', { class: 'startrow' }, el('a', { class: 'btn', ...toLevel(b.id) }, `${path(b.id).some(done) ? 'Carry on' : 'Start'}: ${b.short}`)))))),
      el('section', { class: 'band thinkband', id: 'thinking' }, el('h2', {}, 'What is computational thinking?'), el('p', { class: 'hook' }, 'It is a way to solve problems so clearly that a person or a computer could follow your plan. This site builds six of its skills. You can use them anywhere, with or without a computer.'),
        el('ul', { class: 'skills' }, Object.entries(SKILLS).map(([k, [n, , d]]) => el('li', {}, el('b', {}, n), el('span', {}, d), el('a', link(TRY[k]), `Try it: ${ref(TRY[k]).title} (${ref(TRY[k]).band.short})`))))),
      el('section', { class: 'band codehome' }, el('div', { class: 'subjecttop' }, el('div', {}, el('h2', {}, 'Write and run your own code'), el('p', { class: 'hook' }, 'Snap blocks together and see them turn into real Python. Draw, ask questions, build games and test your ideas. If something goes wrong, the page tells you why in plain words.'), el('p', {}, el('a', { class: 'btn', href: '#code' }, 'Open the playground'), ' ', el('a', { class: 'btn alt', ...link('code-1-1') }, 'Try the first mission'))), el('img', { src: 'art/code-2-3.svg', alt: 'A flower made of six squares, drawn by a program.', loading: 'lazy' }))),
      el('section', { class: 'band subjects', id: 'subjects' }, el('div', { class: 'subjecttop' }, el('div', {}, el('h2', {}, 'Computing is in every subject'), el('p', { class: 'hook' }, 'How does a drum machine keep a beat? Why does a search miss half of history? Each lab starts with a question from a real lesson. Try your favourite subject first.')), el('img', { src: 'art/friends.webp', alt: 'The friends paint, make music, run, do an experiment and code with their robot.', loading: 'lazy' })), stage3.map(([n, bs]) => [el('h3', {}, n), el('div', { class: 'subjectgrid' }, labIds.filter(id => bs.includes(LABS[id].b)).map(labCard))]).flat()),
      el('section', { class: 'band cff' }, el('div', { class: 'cffrow' }, el('div', {}, el('h2', {}, 'Learn AI by making something good'), el('p', {}, 'Make a storybook. Train a recycling helper. Test an alarm that keeps seniors safe. At every step you also learn where AI goes wrong, and who should decide.'), el('a', { class: 'btn', href: '#code-for-fun' }, 'See the AI projects')), el('div', { class: 'trio', 'aria-hidden': 'true' }, ['aisyah-p', 'robot-p', 'priya-s'].map(k => el('img', { src: `art/${k}.webp`, alt: '', loading: 'lazy' }))))),
      el('section', { class: 'band mapband' }, el('h2', {}, 'See how ideas grow'), el('p', {}, 'Start at the top with Primary 1 to 2 and read down to JC. Every column is one big idea that comes back, a little deeper, at each level.'),
        el('div', { class: 'hdb', role: 'group', 'aria-label': 'Activity map' }, el('div', { class: 'floor deck' }, el('span', { class: 'level' }, 'Level'), MAP.map(m => el('b', {}, m.name))), floors)),
      el('section', { class: 'band journey', id: 'journey' }, el('h2', {}, 'The end of the journey'), el('p', {}, 'From guiding a robot in Primary 1 to proving a plan in JC 2. The friends grew up, and so did their questions. What will you make next?'),
        el('div', { class: 'platform' }, BANDS.map((b, k) => el('a', { class: 'board', ...toLevel(b.id), 'aria-label': b.name }, el('img', { src: `art/${cast[k]}.webp`, alt: '', loading: 'lazy', style: `--h:${tall[k]}` }), el('i', { class: 'dot' }), el('b', {}, b.short))))));
  }

  // ---------- Build with AI ----------
  // One studio for each level, from STUDIOS: plan on paper, build, test, change, then a check without AI.
  const cap = t => t[0].toUpperCase() + t.slice(1), studioOf = id => (/^studio-[1-6]$/.test(id) ? STUDIOS[id[7] - 1] : null);
  // A request for an AI tool, shown so that it can be copied word for word.
  const request = (text, label) => { const pre = el('pre', { class: 'request' }, text), said = el('span', { class: 'quiet', role: 'status' }); return el('div', { class: 'askbox' }, pre, el('div', { class: 'row' }, btn('Copy', async () => { try { await navigator.clipboard.writeText(text); tell(said, 'Copied.'); } catch { getSelection().selectAllChildren(pre); tell(said, 'Selected. Now copy it.'); } }, 'btn alt', { 'aria-label': label }), said)); };
  const doFirst = s => s.after.flatMap((id, k) => [k ? ' and ' : '', '“', el('a', link(id), nameOf(id)), '”']);
  const studioSteps = (s, b, check) => el('ol', {}, el('li', {}, el('b', {}, 'Plan on paper. '), s.plan), el('li', {}, el('b', {}, 'Build. '), s.build, request(s.ask, 'Copy the request'), s.run || ''), el('li', {}, el('b', {}, 'Test. '), s.test), el('li', {}, el('b', {}, 'Change. '), s.alter, request(s.change, 'Copy the change request'), s.then),
    el('li', {}, el('b', {}, `Check each ${b < 4 ? 'pupil' : 'student'} alone, without AI. `), check));
  const studioEnd = s => [el('p', {}, el('b', {}, 'Without an AI tool: '), s.paper), el('p', {}, el('b', {}, 'Keep: '), s.keep)];
  const studio = (s, i) => el('details', { class: 'notes unit', id: `studio-${i + 1}` }, el('summary', {}, `${BANDS[i].name}: ${s.title} (${s.time})`), printRow(`studio-${i + 1}`), el('p', {}, s.what, ' Do ', ...doFirst(s), ' first.'),
    el('p', {}, el('b', {}, 'Learning outcome: '), s.aim), el('p', {}, el('b', {}, 'You need: '), s.need), studioSteps(s, i + 1, s.check), ...studioEnd(s));
  const studioCard = (b, small) => { const s = STUDIOS[b - 1], id = 'studio-' + b; return el('article', { class: 'lesson b' + b, 'data-card': id }, cover(el('span', { class: 'pic right' }, el('img', { src: `art/scene-${b}.webp`, alt: '', loading: 'lazy' })), small, el('a', { href: '#' + id }, s.title), s.time, ['Before it: ', ...doFirst(s)]), outcheckOf(s), printRow(id),
    el('details', { class: 'notes' }, el('summary', {}, 'Studio plan and the words to type'), el('p', {}, s.what), el('p', {}, el('b', {}, 'You need: '), s.need), studioSteps(s, b, 'Use the check above.'), ...studioEnd(s))); };

  // The Code for Fun track: AI projects for primary and secondary, with responsible use built in.
  function codeForFun() {
    document.title = 'AI for good';
    const card = (id, line) => el('a', { class: 'proj b' + ref(id).b, ...link(id) }, el('img', { src: host(id).src, alt: '' }), el('div', {}, el('small', {}, ref(id).band.name), el('b', {}, ref(id).title), el('span', {}, line)));
    const unit = (title, who, need, rows, end) => el('details', { class: 'notes unit' }, el('summary', {}, title), el('p', {}, who), el('p', {}, el('b', {}, 'You need: '), need), el('ol', {}, rows.map(([h, t]) => el('li', {}, el('b', {}, h + ' '), t))), el('p', {}, el('b', {}, 'Show and tell: '), end));
    main.replaceChildren(el('section', { class: 'band top b3' }, el('h1', {}, 'AI for good'), el('p', { class: 'hook' }, 'Three questions run through every project. How does it learn? What can we make with it? What could go wrong, and who decides?')),
      el('section', { class: 'band' }, el('h2', {}, 'Primary: learn how AI works, then make a storybook'), el('div', { class: 'projs' }, card('learning-1', 'Show a robot examples, and see how it gets mixed up.'), card('learning-2', 'Be a next-word machine. Then make it fair.'), card('learning-3', 'Edit an AI draft into a picture book of your own.')),
        el('h2', {}, 'Secondary: use AI to solve a real problem'), el('div', { class: 'projs' }, card('learning-4', 'Train and test a helper for the blue recycling bin.'), card('learning-5', 'Tune a fall alarm, then check who it fails.'), card('learning-6', 'JC extension: see the maths inside machine learning.'))),
      el('section', { class: 'band keepband' }, el('h2', {}, 'Four checks before you trust an AI'), el('ol', { class: 'checks' }, [['Is it true?', 'Look it up in a book or on a site you trust.'], ['Is it fair?', 'Ask who is missing and who might be hurt.'], ['Is it private?', 'Never share names, faces, addresses or phone numbers.'], ['Is it mine?', 'Say what the AI did and what you did.']].map(([h, t]) => el('li', {}, el('b', {}, h), el('span', {}, t))))),
      el('section', { class: 'band', id: 'projects' }, el('h2', {}, 'Project plans for teachers'), el('p', {}, 'Each plan starts with the activities on this site. A real AI tool is optional. If you use one, choose a tool your school has approved, and stay with the class.'),
        unit('Primary 5 to 6: our neighbourhood storybook (5 lessons of 1 hour)', 'Pupils make a digital picture book for a real reader, such as a Primary 1 buddy.', 'one device for each pair, and paper. A slides app works well for the final book.', [
          ['How machines write.', 'Do “The story machine”. Pupils explain in one sentence how it picks a word.'], ['Find a story.', 'Interview the P1 buddies: what do they like, and what worries them? Plan a hero, a place, a problem and an ending on paper.'],
          ['Draft and edit.', 'Do “AI storybook studio”. Then use the four checks on a new draft of the pair’s own story, from the teacher or an approved tool.'], ['Make the pictures.', 'Draw, photograph objects, or build scenes. Do not use photos of classmates in AI tools.'], ['Test and share.', 'Read it to the buddy, watch their face, and improve one page. Add a page that says who did what.']], 'the book, one page that changed after testing, and one thing the AI got wrong.'),
        unit('Secondary 1 to 3: a small AI for a real need (8 lessons of 1 hour)', 'Teams choose a problem near them: recycling, food waste in the canteen, lost items, or help for seniors.', 'one device for each team, and data the team collects itself without personal details.', [
          ['Meet the user.', 'Talk to the people who have the problem. Write: who, what goes wrong, how often.'], ['Does it need AI?', 'List three ideas without AI first, such as a sign, a checklist or a timetable. Choose AI only if a pattern is hard to write as a rule.'],
          ['Learn from examples.', 'Do “Blue bin helper”. Discuss what makes a good set of examples.'], ['Collect data.', 'Gather at least 40 varied examples and set 10 aside for testing.'], ['Build.', 'Train a simple model, or use the nearest-neighbour method on paper or in a spreadsheet.'],
          ['Test.', 'Do “The fall alarm”. Then count each kind of mistake for each group of users.'], ['Plan for harm.', 'Decide what happens when the AI is unsure, who is responsible, and how people agree to take part or say no.'], ['Pitch.', 'Give a three-minute demo to a real user. Include one failure.']], 'a demo, a table of mistakes, and a decision: use it, change it, or do not use AI.'),
        el('h2', { id: 'studios' }, 'Build with AI: a studio for each level'), el('p', {}, 'In a studio, the class plans a small program on paper and an AI tool builds it. The class tests it, asks for one change and tests again. Each student then does a check alone, without AI.'),
        el('ul', { class: 'plain' }, [['Who works the AI tool:', 'from Primary 1 to Primary 6, the teacher does, on the class screen, and pupils say what to type. From Secondary 1, students may work a tool that the school has approved for their age. If there is none, the teacher works it.'],
          ['What goes in:', 'only the made-up data in the plan. Nobody gives the tool a real name, a photo or any other personal detail.'], ['Predict first:', 'before each test, students say what they expect to see. Then they compare.'],
          ['If the first build works:', 'go on to the change, then run one earlier test again to see that nothing else broke.'],
          ['The requests:', 'each one has been run in one AI tool, and the program it built passed the tests in its plan. Another tool, or another run, can build something different, so run the request yourself before the lesson.'],
          ['Python:', ['the plans for Secondary 1 to 2 and JC 1 to 2 give Python programs. They run in Python 3, and on this site’s ', el('a', { href: '#code' }, 'Code page'), '.']],
          ['No AI tool:', 'every plan has a paper version that needs no device.']].map(([b, t]) => el('li', {}, el('b', {}, b + ' '), t))),
        STUDIOS.map(studio),
        el('h2', {}, 'Right for each age'), el('ul', { class: 'plain' }, [['P1 to P3:', 'pupils do not use AI tools. They learn on paper or with the class screen that machines learn from examples and make mistakes.'], ['P4 to P6:', 'pupils use only tools made for education, with a teacher present. The storybook helper on this site is a practice helper that runs on the page and sends nothing out.'], ['Secondary and JC:', 'students may use AI in set tasks. They say where they used it, and check it.']].map(([b, t]) => el('li', {}, el('b', {}, b + ' '), t))),
        el('p', {}, 'In a studio, the teacher is the one who uses the AI tool at every primary level.'),
        el('p', {}, 'The two primary lines follow ', el('a', { href: 'https://www.moe.gov.sg/news/forum-letter-replies/20260413-schools-introduce-ai-in-approach-that-is-age-and-development-appropriate' }, 'MOE’s approach to AI by age'), '. The line for secondary and JC is this site’s own suggestion. The projects respond to the ', el('a', { href: 'https://www.mddi.gov.sg/newsroom/-speech-by-mos-rahayu-mahzam-at-the-committee-of-supply-debate-2026/' }, '2027 update to Code for Fun'), ', which adds AI skills. They are community ideas, not official Code for Fun lessons.')));
  }

  // The options in a fixed rotation, so that the right answer is not always first.
  const optsOrder = (id, q, i) => { const n = q.opts.length, turn = (i * 2 + id.length + ref(id).b) % n; return q.opts.map((_, k) => (k + turn) % n); };
  function question(id, q, i) {
    const box = el('div', { class: 'q' }), out = say(), again = el('div', { class: 'row' }); let tries = 0, over = false;
    const mark = ok => {
      if (over) return; tries++;
      if (ok) { over = true; tell(out, 'Correct. ' + q.why, 'good'); if (!rec(id).q[i] || tries === 1) rec(id).q[i] = tries === 1 ? 1 : 2; save(); refresh(id); return; }
      tell(out, tries === 1 ? 'Not yet. Hint: ' + q.hint : 'Here is how: ' + q.why + ' Now try it yourself.', 'try');
    };
    box.append(el('div', { class: 'askrow' }, el('p', { class: 'ask' }, `${i + 1}. ${q.q}`), voice(`${id}-q${i + 1}`, 'Listen', 'listen mini')));
    if (q.opts) {
      const order = optsOrder(id, q, i);
      const bs = order.map(k => btn(q.opts[k], () => { if (over) return; bs.forEach(b => b.classList.remove('right', 'wrong')); bs[order.indexOf(k)].classList.add(k === q.a ? 'right' : 'wrong'); mark(k === q.a); }, 'opt'));
      box.append(el('div', { class: 'opts' }, bs));
    } else {
      // A phone's number pad has no minus sign, so a question with a negative answer gets the full keyboard.
      const inp = el('input', { id: `${id}-q${i}`, inputmode: q.num < 0 ? 'text' : 'numeric', size: 6, autocomplete: 'off' });
      box.append(el('form', { class: 'row', onsubmit: e => { e.preventDefault(); const v = typed(inp); if (!/^-?\d+$/.test(v)) return over || tell(out, whole(q.q), 'try'); mark(+v === q.num); } }, el('label', { for: inp.id }, 'Answer'), inp, el('button', { class: 'btn' }, 'Check')));
    }
    box.append(out, again); return box;
  }
  const refresh = id => document.getElementById('stars')?.replaceWith(starRow(id));

  // A learning outcome and its check, told apart at a glance: what a student can do, and a task on a new case that shows it.
  const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M6.5 4h12l-3.2 4.2 3.2 4.3h-12z" fill="currentColor"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M7.5 12.3l3.2 3.2 6-7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const aimOf = t => el('div', { class: 'aim' }, el('h4', { html: FLAG + 'Learning outcome' }), el('p', {}, t.aim));
  // The check is a question on a new case, from checks.js, such as CHECKS['steps-4'] or CHECKS['coding-4']. It has three places:
  // the teacher's card, with its answers in a fold; the class screen (#check-steps-4), which keeps each answer until the teacher asks for it; and paper.
  const rich = t => [t].flat().flatMap(x => (x.pre ? el('pre', { tabindex: 0 }, x.pre) : x.split('`').map((s, i) => (i % 2 ? el('code', {}, s) : s))));
  const figure = html => (html ? el('div', { class: 'qfig', html }) : null), LETTER = 'abcd', levelAt = id => +id.split('-')[1], coding = id => id.startsWith('coding-'), aimFor = id => (coding(id) ? CODING[levelAt(id) - 1] : ACTIVITIES[id].teach), checkName = id => (coding(id) ? 'Coding missions' : titleOf(id));
  const partsOf = (c, more) => el('ol', { class: 'qparts' }, c.parts.map((p, i) => el('li', {}, el('b', { class: 'let' }, LETTER[i]), el('div', {}, el('p', {}, rich(p[0])), figure(p[2]), more?.(p, i)))));
  const questionOf = (c, more) => el('div', { class: c.fig ? 'qbody withfig' : 'qbody' }, c.case ? el('p', { class: 'qcase' }, rich(c.case)) : null, figure(c.fig), partsOf(c, more));
  const forTeacher = c => [el('p', {}, el('b', {}, 'If it goes wrong: '), rich(c.slip)), el('p', {}, el('b', {}, 'Another case: '), rich(c.again)), el('p', {}, el('b', {}, 'To make time: '), rich(c.fit))];
  const checkBox = id => { const c = CHECKS[id], name = checkName(id), who = learner(levelAt(id)); return el('div', { class: 'check' }, el('h4', { html: TICK + 'Check with a new case' }), questionOf(c),
    el('div', { class: 'row checkrow' }, el('a', { class: 'btn', href: '#check-' + id, 'aria-label': `Show to the class: ${name}` }, 'Show to the class'), self === top ? btn('Print slips', () => printSlips(id), 'btn alt', { 'aria-label': `Print slips for ${who}s: ${name}` }) : null),
    el('details', { class: 'notes' }, el('summary', {}, 'Answers and another case'), el('ol', { class: 'qparts' }, c.parts.map((p, i) => el('li', {}, el('b', { class: 'let' }, LETTER[i]), el('div', {}, rich(p[1]))))), forTeacher(c))); };
  const outcheck = id => el('div', { class: 'outcheck' }, aimOf(aimFor(id)), checkBox(id));
  // A studio keeps its check in STUDIOS, as one piece of text for the teacher.
  const outcheckOf = s => el('div', { class: 'outcheck' }, aimOf(s), el('div', { class: 'check' }, el('h4', { html: TICK + 'Check with a new case' }), el('p', {}, s.check)));
  // Each question with its answer and the reason. The letters are the ones on the printed sheet for pupils.
  const answersOf = id => el('ol', { class: 'answers' }, ACTIVITIES[id].qs.map((q, i) => el('li', {}, q.q, ' ', el('b', {}, q.opts ? `${'ABC'[optsOrder(id, q, i).indexOf(q.a)]}. ${q.opts[q.a]}.` : `${q.num}.`), ' ', q.why)));
  const stepsOf = id => (SHORT[id].length > 1 ? 'steps ' : 'step ') + SHORT[id].join(' and ');
  const shortOf = id => (SHORT[id] ? el('p', {}, el('b', {}, 'Only ten minutes? '), SHORT[id].length > 1 ? `S${stepsOf(id).slice(1)} work on their own.` : `S${stepsOf(id).slice(1)} works on its own.`) : '');
  const plan = id => { const t = ACTIVITIES[id].teach; return [el('p', {}, el('b', {}, `Computational thinking: ${skill(id)[0]} (${skill(id)[1]}). `), `Students read: “${CT[id][1]}”`), el('h4', {}, `Lesson plan (${ACTIVITIES[id].time} minutes)`), el('ol', {}, t.lesson.map(x => el('li', {}, x))), shortOf(id), el('h4', {}, 'Without devices'), el('p', {}, t.unplugged), el('h4', {}, 'Ask'), el('ul', {}, t.ask.map(x => el('li', {}, x))), el('h4', {}, 'Watch for'), el('p', {}, t.watch), el('h4', {}, `21st Century Competencies: ${E21[CC[id][0]][0]}`), el('p', {}, el('b', {}, 'Together: '), CC[id][1]), el('p', {}, el('b', {}, 'Look for: '), CC[id][2]), el('h4', {}, 'Questions and answers'), answersOf(id)]; };
  const nearby = id => { const a = ACTIVITIES[id], m = MEETS[id], labs = labIds.filter(l => LABS[l].kin === id); return [el('p', {}, el('b', {}, 'Maths in this: '), a.maths + '.', a.links.length ? [' Practise: ', ...a.links.flatMap(([u, n], i) => [i ? ', ' : '', el('a', { href: MATHS + u }, n)]), '.'] : ''), m ? el('p', {}, el('b', {}, `You may know this from ${m[0]}: `), m[1]) : '', labs.length ? el('p', {}, el('b', {}, 'Same idea in a subject lab: '), ...labs.flatMap((l, i) => [i ? ', ' : '', el('a', link(l), `${LABS[l].title} (${LABS[l].subject}, ${BANDS[LABS[l].b - 1].short})`)])) : '']; };

  const syllabus = id => ACTIVITIES[id].syl ? el('div', { class: 'syl' }, el('b', {}, 'Fit with JC Maths (2027 syllabuses)'), el('ul', {}, ACTIVITIES[id].syl.map(t => el('li', {}, t)))) : '';

  // ---------- Printing ----------
  // A sheet that only the printer shows. The sheet for the teacher has the notes and the answers. The sheet for pupils has the questions and room to write, and no answers.
  // It stays until the next tap or key, because a phone draws its print preview after print() has returned.
  const SIGN = { EQ: '=', NEQ: '≠', LT: '<', LTE: '≤', GT: '>', GTE: '≥' };
  const said = v => (typeof v === 'string' ? `“${v}”` : typeof v === 'number' ? String(v) : v.v || (v[0] === 'cmp' ? `${said(v[2])} ${SIGN[v[1]]} ${said(v[3])}` : /^ask/.test(v[0]) ? `ask “${v[1].trim()}” and get ${v[0] === 'ask' ? 'text' : 'a number'}` : `${v[0] === 'whole' ? 'whole part' : 'remainder'} of ${said(v[1])} ÷ ${said(v[2])}`));
  const SAYS = { go: () => 'go forward', rt: () => 'turn right', lt: () => 'turn left', fd: x => `go forward ${said(x)}`, left: x => `turn left ${x} degrees`, right: x => `turn right ${x} degrees`, col: x => `use ${x}`, set: (x, y) => `set ${x} to ${said(y)}`, chg: (x, y) => `change ${x} by ${said(y)}`, print: x => `print ${said(x)}`, print2: (x, y) => `print ${said(x)} and then ${said(y)}`, rep: x => `repeat ${x} times`, for: (x, y, z) => `count ${x} from ${y} to ${z}` };
  const inWords = list => el('ul', { class: 'inwords' }, list.flatMap(([t, ...a]) => (t === 'if' ? [el('li', {}, `if ${said(a[0])}`, inWords(a[1])), el('li', {}, 'else', inWords(a[2]))] : [el('li', {}, SAYS[t](...a), t === 'rep' ? inWords(a[1]) : t === 'for' ? inWords(a[3]) : '')])));
  const lines = n => el('div', { class: 'lines' }, Array.from({ length: n }, () => el('i'))), room = mm => el('div', { class: 'room', style: `height:${mm}mm` });
  const levelIs = id => (MISSIONS[id] ? +id[5] : studioOf(id) ? +id[7] : levelOf(id)), nameOf = id => (MISSIONS[id] || studioOf(id))?.title || titleOf(id);
  function sheet(id, forPupils) {
    const a = ACTIVITIES[id], L = LABS[id], m = MISSIONS[id], S = studioOf(id), b = levelIs(id), who = learner(b), site = el('b', {}, `computing.sg/ctsg/#${id}`), p = (...t) => el('p', {}, ...t), part = (t, ...kids) => [el('h2', {}, t), ...kids], cols = (...parts) => el('div', { class: 'sheetcols' }, parts.map(x => el('div', {}, ...x)));
    const kind = a ? `Big idea: ${ref(id).idea.name}` : S ? 'Build with AI' : L ? `${L.subject} lab` : `Coding mission ${id[7]} of 4 (${KIND(b)})`, time = a ? `${a.time} minutes` : S ? S.time : L ? 'About 10 minutes' : '';
    const top_ = el('div', { class: 'sheettop' }, el('div', {}, forPupils ? el('div', { class: 'whose' }, ['Name', 'Class', 'Date'].map(t => el('span', {}, t))) : '', el('small', {}, [BANDS[b - 1].name, kind, time].filter(Boolean).join(' · ')), el('h1', {}, nameOf(id)), el('p', { class: 'story' }, S ? S.what : m ? storyOf(m) : (a || L).hook)), el('img', { src: 'art/' + (S ? `scene-${b}.webp` : m ? missionPic(id) : L ? id + '.webp' : `act-${id}.webp`), alt: '', class: S ? 'right' : null }));
    const sides = forPupils ? pupilSides() : teacherSides(); sides[0].unshift(top_); sides.at(-1).push(el('p', { class: 'sheetfoot' }, 'SG Computing Thinkers, computing.sg/ctsg. Free to share and adapt for non-commercial use, with credit, under CC BY-NC-SA 4.0.'));
    return el('div', { class: `sheet b${b} ${forPupils ? 'forpupils' + (b < 3 ? ' young' : '') : 'forteacher'}` }, sides.map(x => el('div', { class: 'side' }, ...x)));

    function pupilSides() {
      const draw = b < 4;
      if (a) return [[...part('1. Play', p('Open ', site, ' with a partner. Take turns, and say what you think will happen before you tap.')),
        ...part('2. Check your thinking'), el('ol', { class: 'asks' }, a.qs.map((q, i) => el('li', {}, p(q.q), q.opts ? el('div', { class: 'letters' }, optsOrder(id, q, i).map((k, j) => el('span', {}, el('b', {}, 'ABC'[j]), ' ', q.opts[k]))) : el('p', { class: 'answer' }, 'Answer: ', el('i')), p(draw ? 'Draw or write how you know.' : 'How do you know?'), draw ? room(b < 3 ? 24 : 22) : lines(b < 6 ? 3 : 4))))],
      [...part('3. Try it together', p(CC[id][1]), draw ? room(108) : lines(11)), ...part('4. Remember', p(draw ? 'Draw or write one thing you learned.' : 'Write the big idea of this lesson in your own words.'), draw ? room(62) : lines(6))]];
      if (L) return [[...part('1. Guess first', p('What do you think the answer is? Say why.'), lines(3)), ...part('2. Try it', p('Open ', site, '. What did you do, and what did you see?'), room(50)), ...part('3. Explain it', p('What did the computer do? Was your guess right?'), lines(4)), ...part('4. Use it', p(`Where else in ${L.subject} could this help?`), lines(2))]];
      return [[...part('1. Plan it', p(draw ? 'Draw or write your steps in order before you open the page.' : 'Write your plan in plain words before you type.'), room(draw ? 96 : 52)), ...(m.start ? part('2. Build it', p('Open ', site, '. The program starts like this. Write the lines that you will add.'), el('pre', {}, m.start), lines(7)) : part('2. Build it', p('Open ', site, '. Press Run. Is it what you wanted? Write what you see.'), lines(4)))],
      [...part('3. Test it', el('table', {}, el('tr', {}, ['What I tried', 'What I expected', 'What happened'].map(t => el('th', {}, t))), [1, 2, 3, 4].map(() => el('tr', {}, el('td'), el('td'), el('td'))))), ...part('4. Explain it', p('What did you change to make it work, and why?'), lines(7))]];
    }
    function teacherSides() {
      if (S) return [[outcheckOf(S), cols(part('You need', p(cap(S.need)), p('Do ', ...doFirst(S), ' first.')), part('1. Plan on paper', p(S.plan)), part('Without an AI tool', p(S.paper)), part('Keep', p(cap(S.keep)))), ...part('2. Build', p(S.build), el('pre', {}, S.ask), S.run ? p(S.run) : ''), ...part('3. Test', p(S.test)), ...part('4. Change', p(S.alter), el('pre', {}, S.change), p(S.then)), ...part(`5. Check each ${who} alone, without AI`, p('Use the new case at the top of this plan.'))]];
      const needs = a ? p('One device for each pair, open at ', site, `. A ${who} sheet and a pencil for each ${who}. There is no login.`) : L ? p('The class screen, or one device for each pair, open at ', site, '. There is no login.') : p(`One device for each ${who} or pair, open at `, site, '. The first run downloads about 6 MB, so open it once on each device before the lesson.');
      if (a) { const t = a.teach; return [[aimOf(t), cols(part('You need', needs), part(`Lesson plan (${a.time} minutes)`, el('ol', {}, t.lesson.map(x => el('li', {}, x))), shortOf(id)), part('Without devices', p(t.unplugged)), part('Ask', el('ul', {}, t.ask.map(x => el('li', {}, x)))), part('Watch for', p(t.watch)), part('Computational thinking', p(el('b', {}, `${skill(id)[0]} (${skill(id)[1]}). `), CT[id][1])), part(`Try it together: ${E21[CC[id][0]][0]}`, p(CC[id][1]), p(el('b', {}, 'Look for: '), CC[id][2])), part('Maths in this', p(a.maths + '.'), syllabus(id))),
        ...part('Questions and answers', answersOf(id)), ...part('Remember', p(a.idea))], checkSide(id)]; }
      if (L) return [[cols(part('You need', needs), part('Start', p(`Read out the question at the top. Ask each ${who} to write a guess before anyone taps.`)), part(`In your ${L.subject} lesson`, p(L.teach)), ...(CT[id] ? [part('Computational thinking', p(el('b', {}, `${skill(id)[0]} (${skill(id)[1]}). `), CT[id][1]))] : [])), ...part('Answer: what the computer did', p(L.how))]];
      const last = id[7] === '4'; return [[aimOf(CODING[b - 1]), p('This outcome is for the four missions of this level together. ', last ? 'Its check is on the next page.' : `Its check is printed with the notes of the last mission, “${MISSIONS[`code-${b}-4`].title}”.`), cols(part('You need', needs), part('Teaching point', p(m.teach)), part('Look for', p(m.look)), part('Computational thinking', p(el('b', {}, `${SKILLS[m.skill][0]} (${SKILLS[m.skill][1]}). `), SKILLS[m.skill][2])), part('Hints on the page', el('ol', {}, m.hints.map(x => el('li', {}, x)))), ...(m.answer ? [part('Answer in blocks', inWords(m.answer))] : []), part(m.answer ? 'The same in Python' : 'One way to do it', el('pre', {}, m.solution)))], ...(last ? [checkSide('coding-' + b)] : [])];
    }
    // The second page for the teacher: the check, with its answers.
    function checkSide(k) { const c = CHECKS[k]; return [el('div', { class: 'checkside' }, el('p', { class: 'where' }, `${BANDS[b - 1].name} · ${checkName(k)}`), el('h2', {}, 'Check with a new case'), questionOf(c, x => el('div', { class: 'ans' }, rich(x[1]))), forTeacher(c), p('For the class screen: ', el('b', {}, `computing.sg/ctsg/#check-${k}`)))]; }
  }
  // The check as slips for the class, with no answers: two to a page, or one if it is long. The lines to write on share the room that is left.
  function slips(id) {
    const c = CHECKS[id], b = levelAt(id), draw = b < 3, room = p => p[3] ?? 2, slip = () => {
      const body = questionOf(c, p => (room(p) ? el('div', { class: draw ? 'box' : 'rule', style: `--n:${room(p)}` }, draw ? null : Array.from({ length: room(p) }, () => el('i'))) : null));
      body.querySelectorAll('.qparts>li').forEach((li, i) => { li.style.flexGrow = room(c.parts[i]); });
      return el('div', { class: 'slip' }, el('div', { class: 'whose' }, ['Name', 'Class', 'Date'].map(t => el('span', {}, t))), el('p', { class: 'where' }, el('b', {}, 'Try a new case'), ` ${BANDS[b - 1].name} · ${checkName(id)}`), body, el('p', { class: 'slipfoot' }, 'SG Computing Thinkers, computing.sg/ctsg. CC BY-NC-SA 4.0.'));
    };
    return el('div', { class: `sheet slips b${b}${draw ? ' young' : ''}` }, el('div', { class: 'side' }, slip(), slip()));
  }
  // A paper pack (packs.js): a page for the teacher, then the pages for a class with no devices.
  function pack(id) {
    const k = PACKS[id], a = ACTIVITIES[id], t = a.teach, b = levelOf(id), part = (name, ...kids) => el('div', {}, el('h2', {}, name), ...kids), p = (...x) => el('p', {}, ...x), bullets = list => el('ul', {}, list.map(x => el('li', {}, x))), sides = k.sides();
    const guide = [el('div', { class: 'sheettop' }, el('div', {}, el('small', {}, `${BANDS[b - 1].name} · ${k.label || 'Paper pack, no devices'} · ${a.time} minutes`), el('h1', {}, titleOf(id)), el('p', { class: 'story' }, k.hook || a.hook)), el('img', { src: `art/act-${id}.webp`, alt: '' })), aimOf(t),
      el('div', { class: 'sheetcols' }, part('Print', el('table', { class: 'pk' }, el('tr', {}, ['Page', 'What it is', 'Copies'].map(x => el('th', {}, x))), k.pages.map(r => el('tr', {}, r.map(x => el('td', {}, x))))), p(k.how)), part('Bring', p(k.need)), k.before ? part('Before the lesson', p(k.before)) : '', part(`Lesson (${a.time} minutes)`, el('ol', {}, k.lesson.map(([name, min, x]) => el('li', {}, el('b', {}, `${name} (${min} min). `), x)))), part('Ask', bullets(t.ask)), part('If it goes wrong', p(k.wrong)),
        part('Check with a new case', p('The check needs no device. On the page for teachers, “Print slips” prints it for the class, and “Print this lesson” prints the answers.'))), part('Answers', k.answers())];
    return el('div', { class: `sheet pack b${b}` }, [guide, ...sides].map((x, i) => el('div', { class: 'side' + (i ? '' : ' pk-guide') }, ...x, el('p', { class: 'pk-foot' }, el('span', {}, 'SG Computing Thinkers, computing.sg/ctsg. CC BY-NC-SA 4.0.'), el('b', {}, `${titleOf(id)}, paper pack, page ${i + 1} of ${sides.length + 1}`)))));
  }
  // The class list: a record on paper, because the site has no logins. The front has a row for each learner and two boxes for each check, now and about a week later.
  // The back has room for the mistakes that the teacher saw, and the thing to look for in each coding mission.
  const MARKS = [['S', 'Needs support', who => `The ${who} cannot answer yet, even with a prompt.`], ['P', 'With a prompt', who => `The ${who} answers after one question or hint from you.`], ['I', 'Independent', who => `The ${who} answers alone and can say why.`]];
  function classList(b) {
    const who = learner(b), level = BANDS[b - 1].name, checks = [...ids.filter(id => ref(id).b === b), 'coding-' + b], p = (...x) => el('p', {}, ...x), th = (t, more) => el('th', more || {}, t), empty = n => Array.from({ length: n }, () => el('td')), cols = (...w) => el('colgroup', {}, w.map(x => el('col', { style: `width:${x}mm` })));
    const head = (title, ...more) => el('div', { class: 'cl-head' }, el('h1', {}, title), el('b', {}, level), ...more);
    const front = [head('Class list', el('div', { class: 'whose' }, ['Class', 'Teacher', 'Year'].map(t => el('span', {}, t)))),
      el('dl', { class: 'cl-key' }, MARKS.map(([k, name, means]) => el('div', {}, el('dt', {}, el('i', {}, k), name), el('dd', {}, means(who))))),
      p(el('b', {}, 'Now'), ' is for the check, after the lesson. ', el('b', {}, 'Later'), ` is for another case, about a week after that. It is printed with the answers to the check. Leave a box empty until the ${who} has tried.`),
      el('table', { class: 'pk cl-names' }, cols(7, 52, ...Array(14).fill(9)), el('thead', {}, el('tr', {}, th('No.', { rowspan: 2 }), th('Name', { rowspan: 2 }), checks.map(k => th(checkName(k), { colspan: 2 }))), el('tr', {}, checks.flatMap(() => [th('Now'), th('Later')]))), el('tbody', {}, Array.from({ length: 40 }, (_, i) => el('tr', {}, el('td', {}, String(i + 1)), empty(15)))))];
    const back = [head('Notes for the next lesson'), el('h2', {}, 'After each check'), p('Sort the slips into three piles, S, P and I, and fill in one column of the list. Then note what to do next.'),
      el('table', { class: 'pk cl-after' }, cols(36, 73, 50, 26), el('tr', {}, ['Check', 'Mistake that we saw, and what helped', 'Who to help next', 'Another case on'].map(x => th(x))), checks.map(k => el('tr', {}, el('td', {}, checkName(k)), empty(3)))),
      el('h2', {}, 'During the coding missions'), el('table', { class: 'pk cl-look' }, cols(36, 99, 50), el('tr', {}, ['Mission', 'Look for', 'Who needs another try'].map(x => th(x))), codeAt(b).map(id => el('tr', {}, el('td', {}, MISSIONS[id].title), el('td', {}, MISSIONS[id].look), el('td'))))];
    return el('div', { class: `sheet pack list b${b}` }, [front, back].map((x, i) => el('div', { class: 'side' }, ...x, el('p', { class: 'pk-foot' }, el('span', {}, 'SG Computing Thinkers, computing.sg/ctsg. CC BY-NC-SA 4.0.'), el('b', {}, `Class list, ${level}, page ${i + 1} of 2`)))));
  }
  let paper = null, tabTitle = '';
  const putAway = () => { if (!paper) return; paper.remove(); paper = null; delete document.body.dataset.print; document.title = tabTitle; };
  for (const t of ['pointerdown', 'keydown', 'hashchange']) addEventListener(t, putAway, true);
  async function printOut(made, title) {
    putAway(); paper = made; tabTitle = document.title; document.title = title; document.body.append(paper); document.body.dataset.print = '';
    await Promise.race([Promise.all([...paper.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), new Promise(go => setTimeout(go, 2500))]); if (!paper) return;
    // A side that is a little too long for A4 is made a little smaller. One that is much too long runs on to the next page.
    paper.classList.add('measure'); const sides = [...paper.children], high = 272 * 96 / 25.4, pair = paper.matches('.slips') && sides[0];
    if (pair && pair.firstChild.scrollHeight - pair.firstChild.clientHeight > 1) { pair.lastChild.remove(); paper.classList.add('long'); for (const r of pair.querySelectorAll('.rule')) r.append(...[...r.children].map(i => i.cloneNode())); }
    for (const side of sides) { for (const x of sides) x.hidden = x !== side; for (let z = 1; paper.offsetHeight > high && z > .82;) { z -= .02; side.style.zoom = z; } if (paper.offsetHeight > high) side.style.zoom = ''; }
    for (const x of sides) x.hidden = false; paper.classList.remove('measure'); print();
  }
  const printSheet = (id, forPupils) => printOut(sheet(id, forPupils), `${nameOf(id)} (${forPupils ? learner(levelIs(id)) + ' sheet' : 'for the teacher'})`), printSlips = id => printOut(slips(id), `${checkName(id)} (slips for the class)`);
  const printRow = id => { const S = studioOf(id), who = learner(levelIs(id)), t = `Print this ${S ? 'plan' : MISSIONS[id] ? 'mission' : isLab(id) ? 'lab' : 'lesson'}`; return self === top ? el('div', { class: 'row printrow' }, btn(t, () => printSheet(id), 'btn alt', { 'aria-label': `${t}: ${nameOf(id)}` }), S ? '' : btn(`Print ${who} sheet`, () => printSheet(id, true), 'btn alt', { 'aria-label': `Print ${who} sheet: ${nameOf(id)}` }), PACKS[id] ? btn('Print paper pack', () => printOut(pack(id), `${nameOf(id)} (paper pack)`), 'btn alt', { 'aria-label': `Print paper pack: ${nameOf(id)}` }) : '') : ''; };

  function activity(id) {
    const a = ACTIVITIES[id], r = ref(id), stage = gameBox();
    document.title = r.title;
    const near = d => { const n = `${r.idea.id}-${r.b + d}`; return ACTIVITIES[n] && n; }, down = near(-1), up = near(1);
    const h = host(id);
    main.replaceChildren(el('section', { class: `band top scene s${r.b} b${r.b}` }, el('p', { class: 'crumb' }, el('a', toLevel(r.b), r.band.name), ` / Big idea: ${r.idea.name}`),
        el('div', { class: 'meet' }, el('img', { class: 'host', src: h.src, alt: h.name }), el('div', { class: 'bubble' }, el('h1', {}, r.title), el('p', { class: 'hook' }, a.hook), el('div', { class: 'starts' }, voice(id, 'Read it to me'), playNow(r.b, stage)), starRow(id)))),
      strip(id), el('section', { class: `band play b${r.b}` }, el('h2', { class: 'sr' }, 'The activity'), stage),
      el('section', { class: 'band' }, el('div', { class: 'cols' }, el('div', {}, el('h2', {}, 'Check your thinking'), a.qs.map((q, i) => question(id, q, i))),
        el('div', { class: 'side' }, el('div', { class: 'keep' }, el('h2', {}, 'Remember'), el('p', {}, a.idea), voice(id + '-idea')), el('div', { class: 'thinkbox' }, el('h2', {}, 'Your computational thinking'), el('p', {}, el('b', {}, `${skill(id)[0]}. `), CT[id][1]), voice(id + '-ct')), el('h2', {}, 'How this idea grows'), down ? el('p', {}, 'Before this: ', el('a', link(down), ref(down).title), ` (${ref(down).band.short})`) : '', el('p', {}, a.next, up ? [' ', el('a', link(up), ref(up).title), ` (${ref(up).band.short})`] : ''), ...nearby(id), syllabus(id)))),
      el('section', { class: `band play drillband b${r.b}` }, el('h2', {}, 'Keep practising'), el('p', {}, 'Fresh puzzles that never run out. Get three right in a row, then try a harder level.'), drill([id])),
      el('section', { class: `band cc ${CC[id][0]}` }, el('div', { class: 'ccrow' }, el('div', {}, el('h2', {}, 'Try it together'), el('p', { class: 'hook' }, CC[id][1]), voice(id + '-together')), el('p', { class: 'cctag' }, el('b', {}, E21[CC[id][0]][0]), E21[CC[id][0]][1]))),
      el('section', { class: `band b${r.b}` }, el('details', { class: 'notes' }, el('summary', {}, 'Teacher notes and answers'), printRow(id), aimOf(a.teach), el('p', {}, 'To check it with a new case, see ', el('a', { ...forLevel(r.b), onclick: () => { asked = id; } }, `the ${r.band.name} lessons for teachers`), '.'), el('div', { class: 'plan' }, plan(id)))), onward(id));
    PLAY[id](stage, () => { if (!rec(id).play) { rec(id).play = true; save(); refresh(id); settle(id); } });
  }

  const SYLLABUS = 'https://moe.gov.sg/-/media/files/secondary/fsbb/syllabus/2024-g3-computing-syllabus.pdf';
  // ---------- For teachers ----------
  // teachers(0) is the guide, with each big idea from Primary 1 to JC. teachers(3) is everything a Primary 5 to 6 teacher needs.
  // A level picked from the tiles is kept on this device, so that the page opens there the next time.
  const minutes = id => `${ACTIVITIES[id].time} minutes`, learner = b => (b < 4 ? 'pupil' : 'student');
  const pick = b => () => { saved.teacher = b; save(); };
  const picker = (b, name = 'The level you teach') => el('nav', { class: 'picker' + (b ? ' slim' : ''), 'aria-label': name }, BANDS.map(B => el('a', { class: 'b' + B.id, ...forLevel(B.id), onclick: pick(B.id), 'aria-current': b === B.id && 'page' }, el('b', {}, el('span', {}, B.name), b ? el('i', {}, B.short) : ''), b ? '' : el('img', { src: `art/${KIDS[B.id - 1][1]}.webp`, alt: '' }))), el('a', { class: 'every', href: '#teachers-all', onclick: pick(0), 'aria-current': !b && 'page' }, el('b', {}, el('span', {}, 'All levels'), b ? el('i', {}, 'All') : ''), b ? '' : el('img', { src: 'art/friends.webp', alt: '' })));
  // One lesson or one set of missions: a cover in the colour of the level, the outcome above its check, and the notes to open.
  const cover = (pics, small, title, ...lines) => el('div', { class: 'cover' }, pics, el('div', {}, el('small', {}, small), el('h3', {}, title), lines.map(x => el('p', {}, x))));
  const lesson = (id, small) => { const r = ref(id), near = d => { const n = `${r.idea.id}-${r.b + d}`; return ACTIVITIES[n] ? [el('a', link(n), ref(n).title), ` (${ref(n).band.short})`] : ''; }, down = near(-1), up = near(1);
    return el('article', { class: 'lesson b' + r.b, 'data-card': id }, cover(picture(id), small, el('a', link(id), r.title), minutes(id), `Thinking skill: ${skill(id)[0].toLowerCase()}`), outcheck(id), printRow(id),
      el('details', { class: 'notes' }, el('summary', {}, 'Lesson plan, questions and answers'), el('div', { class: 'plan' }, plan(id)), ...nearby(id), syllabus(id), el('p', {}, down ? ['Before this: ', ...down, up ? '. ' : '.'] : '', up ? ['After this: ', ...up, '.'] : ''))); };
  const missionsOf = (b, small) => el('article', { class: 'lesson b' + b, 'data-card': 'coding-' + b }, cover(el('span', { class: 'four' }, codeAt(b).map(id => el('img', { src: 'art/' + missionPic(id), alt: '', loading: 'lazy' }))), small, 'Four missions', codeAt(b).flatMap((id, i) => [i ? ', ' : '', el('a', link(id), MISSIONS[id].title)])), outcheck('coding-' + b),
    self === top ? el('div', { class: 'printfour' }, el('h4', {}, 'Print a mission'), codeAt(b).map(id => el('div', {}, el('b', {}, MISSIONS[id].title), el('div', { class: 'row printrow' }, btn('Teacher notes', () => printSheet(id), 'btn alt', { 'aria-label': `Print the teacher notes: ${MISSIONS[id].title}` }), btn(b < 4 ? 'Pupil sheet' : 'Student sheet', () => printSheet(id, true), 'btn alt', { 'aria-label': `Print the ${learner(b)} sheet: ${MISSIONS[id].title}` }))))) : '',
    el('details', { class: 'notes' }, el('summary', {}, 'Teaching points and answers'), el('div', { class: 'plan' }, codeAt(b).map(id => el('div', {}, el('h4', {}, el('a', link(id), MISSIONS[id].title)), el('p', {}, storyOf(MISSIONS[id])), missionNotes(id))))));
  const labNotes = id => [el('p', {}, el('b', {}, 'In your lesson: '), LABS[id].teach), el('p', {}, el('b', {}, 'The computing: '), LABS[id].how), CT[id] ? el('p', {}, el('b', {}, 'The thinking skill: '), `${skill(id)[0]} (${skill(id)[1]}). Students read: “${CT[id][1]}”`) : ''];

  // Each lesson has an address on the teacher pages. #teachers-4-learning opens its plan on the page for that level, and #teachers-all-learning-4 opens it in the guide.
  // What was open and the link that was pressed stay with the page in the browser's history, so that Back returns to the same place.
  const TOPICS = [...MAP.map(m => m.id), 'coding', 'studio'], folds = () => [...main.querySelectorAll('details')], planIn = card => (card.matches('details') ? card : card.querySelector(':scope>details')); let topic = 0;
  const moveTo = hash => { now = hash; history.replaceState(null, '', '#' + hash); };
  const planAt = id => { const b = /^teachers-([1-6])/.exec(now)?.[1]; return b ? `teachers-${b}-${id.replace(/-\d$/, '')}` : 'teachers-all-' + id; };
  const keepPlace = a => history.replaceState({ topic, open: folds().flatMap((d, i) => (d.open ? [i] : [])), link: [...main.querySelectorAll('a')].indexOf(a), top: a.getBoundingClientRect().top }, '');
  function backToPlace({ open, link, top }) {
    folds().forEach((d, i) => { d.open = open.includes(i); });
    const a = main.querySelectorAll('a')[link]; if (!a) return;
    a.focus({ preventScroll: true }); scrollBy({ top: a.getBoundingClientRect().top - Math.min(Math.max(top, 0), innerHeight * .8), behavior: 'instant' });
  }
  main.addEventListener('click', e => {
    const d = e.target.closest('summary')?.parentElement;
    if (studioOf(d?.id)) return moveTo(d.open ? 'studios' : d.id);
    if (!/^teachers/.test(now)) return;
    const a = e.target.closest('a'), card = d && (d.dataset.card ? d : d.parentElement), id = card?.dataset.card;
    if (a) keepPlace(a); else if (id && !d.open) moveTo(planAt(id)); else if (id && now === planAt(id)) moveTo(/^teachers-[1-6]/.test(now) ? now.slice(0, 10) : LABS[id] ? 'teachers-subjects' : 'teachers-all-' + id.replace(/-\d$/, ''));
  }, true);

  function teachers(b, k) {
    if (b) return teachLevel(b);
    document.title = 'For teachers';
    // Learning outcomes, one big idea at a time.
    const tabs = el('div', { class: 'rounds' }), pane = el('div', { class: 'lessons' }), show = k => {
      const m = MAP[k]; topic = k; tabs.replaceChildren(...[...MAP.map(x => x.name), 'Coding', 'Build with AI'].map((n, i) => btn(n, () => { show(i); moveTo('teachers-all-' + TOPICS[i]); }, 'tab', { 'aria-pressed': String(i === k) })));
      const cards = BANDS.map(B => (m ? lesson(`${m.id}-${B.id}`, B.name) : k === 6 ? missionsOf(B.id, B.name) : studioCard(B.id, B.name)));
      pane.replaceChildren(el('div', {}, el('p', { class: 'hook' }, m ? m.ask : k === 6 ? 'How do we write a program, test it and mend it?' : 'How do we plan a program, let an AI tool build it, and check what it built?'), el('div', { class: 'stairs' }, BANDS.map((B, i) => btn([el('small', {}, B.short), el('b', {}, m ? m.titles[i] : k === 6 ? KIND(B.id) : STUDIOS[i].title)], () => { cards[i].scrollIntoView(); cards[i].querySelector('a').focus({ preventScroll: true }); }, 'b' + B.id)))), ...cards);
    };
    show(Math.max(0, k));
    main.replaceChildren(el('section', { class: 'band top teachtop' }, el('h1', {}, 'For teachers'), el('p', { class: 'hook' }, 'You do not need a computing background. Each of the 36 lessons has a plan and a version that needs no devices. One lesson at each level also has a paper pack to print. The subject labs are for teachers of every subject.'),
        el('h2', {}, 'Which level do you teach?'), el('p', {}, 'Pick it to see only the lessons, labs and missions for your class. This page opens there the next time, on this device.'), picker(0),
        el('p', {}, 'Or go straight to ', el('a', { href: '#teachers-subjects' }, 'your subject'), ', ', el('a', { href: '#teachers-coding' }, 'the coding missions'), ' or ', el('a', { href: '#projects' }, 'the AI projects'), '.')),
      el('section', { class: 'band' }, el('h2', {}, 'Three ways to use it'), el('div', { class: 'levels ways' }, [['Ten-minute starter', 'Open the interactive part on the class screen. Ask students to predict before anyone taps. The page for your level lists what fits in ten minutes.'], ['One lesson', 'Follow the lesson plan in the notes. Students work in pairs on one device and take turns.'], ['At home', 'Students follow the path for their level. Hints and worked answers let them carry on alone.']].map(([h, t]) => el('article', {}, el('h3', {}, h), el('p', {}, t)))),
        el('h2', {}, 'How the spiral works'), el('p', {}, 'Students work through one level at a time, and each big idea returns at the next level. A student who finds an activity hard can go back one level in the same big idea. An older student who is new to computing can start lower without missing anything.'),
        el('h2', { id: 'outcomes' }, 'Learning outcomes'), el('p', {}, 'Each activity has one learning outcome: what a student can do after it. Each outcome comes with a check, a question on a case the student has not met before. A student who can answer it alone and explain it is ready to move on. Stars show what was done on a device, with or without help, so they do not replace the check. A level is a place to start, not a deadline.'), el('p', {}, 'Show the check on the class screen, where each answer stays hidden until you ask for it, or print it as slips. Students can answer in speech, in a drawing or in writing. The other case is for a second try. Each level’s page has a class list to print, where you can mark who needs support, who answers with a prompt and who is independent.'), el('p', {}, 'Pick a big idea to see how it grows from Primary 1 to JC 2.'), tabs, pane),
      el('section', { class: 'band tinted' }, el('h2', {}, 'Computational thinking'), el('p', {}, 'Each activity names the one skill it practises most. Read a list from the top to see how the skill grows from Primary 1 to JC. The first four skills are the ones named in ', el('a', { href: SYLLABUS }, 'MOE’s G3 Computing syllabus'), '. We added logical reasoning and evaluation, which are often taught with them. The matching is ours, not MOE’s.'),
        el('div', { class: 'levels' }, Object.entries(SKILLS).map(([k, [n, term, d]]) => el('article', { class: 'skillbox' }, el('h3', {}, n), el('p', {}, el('b', {}, term[0].toUpperCase() + term.slice(1) + '. '), d), el('ul', { class: 'plain' }, ids.filter(i => CT[i][0] === k).map(i => el('li', {}, el('a', link(i), ref(i).title), ` (${ref(i).band.short})`))))))),
      el('section', { class: 'band' }, el('h2', {}, '21st Century Competencies'), el('p', {}, 'Every activity ends with a challenge to do with other people, away from the screen. Each one practises one of ', el('a', { href: 'https://www.moe.gov.sg/education-in-sg/21st-century-competencies' }, 'MOE’s emerging 21st Century Competencies'), ', and the notes say what to look for. The matching is ours, not MOE’s.'),
        el('div', { class: 'levels' }, Object.entries(E21).map(([k, [n, d]]) => el('article', { class: 'ccbox ' + k }, el('h3', {}, n), el('p', {}, d), el('ul', { class: 'plain' }, ids.filter(i => CC[i][0] === k).sort((x, y) => ref(x).b - ref(y).b).map(i => el('li', {}, el('a', link(i), ref(i).title), ` (${ref(i).band.short})`)))))),
        el('h2', { id: 'bysubject' }, 'Find your subject'), el('p', {}, 'Each lab takes about ten minutes and starts from something your subject already teaches. Use it as a starter, then go back to your lesson.'),
        el('div', { class: 'folds' }, labIds.map(id => el('details', { class: 'notes b' + LABS[id].b, 'data-card': id }, el('summary', {}, el('span', {}, el('b', {}, LABS[id].subject), ` ${LABS[id].title}`), el('b', { class: 'lv' }, BANDS[LABS[id].b - 1].short)), el('p', {}, el('a', link(id), 'Open the lab')), labNotes(id), printRow(id))))),
      el('section', { class: 'band tinted' }, el('div', { class: 'cols' }, el('div', {}, el('h2', { id: 'bycoding' }, 'Coding missions'), el('p', {}, 'There are four missions for each level. Primary pupils build with blocks and see the Python beside them. From Secondary 1, students type Python 3, the real language. Nothing needs installing, and nothing is sent anywhere. The first run downloads about 6 MB, so open one mission on each device before a lesson.'), el('p', {}, '“Step by step” shows each line as it runs and what the variables hold, for up to 12 variables and 600 steps. Use it on the class screen, and ask what will change next. The notes name one thing to look for in each mission.')),
          el('div', {}, el('h2', {}, 'Endless practice'), el('p', {}, 'Every activity makes fresh puzzles at three levels, so no two students need to get the same ones. A wrong answer gets a hint about that mistake, such as counting the gaps instead of the lamps. After three tries the page shows the working and offers a new puzzle.'), el('p', {}, 'Mixed practice for each level: ', ...BANDS.flatMap((x, i) => [i ? ', ' : '', el('a', { href: '#mix-' + x.id }, x.short)]), '.'))),
        el('h2', {}, 'Lesson notes for your level'), el('p', {}, 'Each level has its own page, with the lesson plans, the questions to ask, what to watch for and the answers.'), picker(0, 'Lesson notes for your level')));
  }
  // ---------- The check on the class screen ----------
  // The question alone, in large type. One button shows the answers, a part at a time, when the teacher asks for them.
  function classCheck(id) {
    const c = CHECKS[id], b = levelAt(id), n = c.parts.length, back = '#' + (was === 'teachers' ? 'teachers-all' : /^teachers-/.test(was) ? was : 'teachers-' + b); let shown = 0;
    const screen = (answer, more) => el('section', { class: `band classview b${b}` }, el('div', { class: 'qtop' }, el('h1', {}, 'Try a new case'), el('p', {}, checkName(id)), el('a', { href: back }, 'Back to the teacher’s notes')), questionOf(c, answer), el('div', { class: 'qbar' }, more));
    const reply = i => el('div', {}, rich(c.parts[i][1])), label = () => (shown < n ? `Show the answer to ${LETTER[shown]}` : 'Hide the answers'), more = btn(label(), () => {
      if (shown === n) { shown = 0; for (const a of answers) a.replaceChildren(); } else { const a = answers[shown]; a.replaceChildren(el('span', { class: 'sr' }, `Answer to ${LETTER[shown]}: `), reply(shown)); shown += 1; a.closest('li').scrollIntoView({ block: 'nearest' }); }
      more.textContent = label(); });
    const view = screen(() => el('div', { class: 'ans', role: 'status' }), more), answers = [...view.querySelectorAll('.ans')];
    document.title = `Try a new case: ${checkName(id)}`; main.replaceChildren(view);
    // The type is as large as it can be while the question and all its answers fit in the window. If that makes it too small for a class, only the question has to fit.
    const fit = () => {
      if (!view.isConnected) return removeEventListener('resize', fit);
      const trial = screen((p, i) => el('div', { class: 'ans' }, reply(i)), btn(label())), high = innerHeight, good = Math.max(19, Math.min(innerWidth * .0205, high * .035)), fits = q => { trial.style.setProperty('--q', q + 'px'); return trial.offsetHeight <= high; }; let q = Math.min(innerWidth * .032, high * .06);
      trial.classList.add('trial'); main.append(trial); while (q > good && !fits(q)) q -= 1;
      if (q <= good) { q = good; if (!fits(q)) { for (const a of trial.querySelectorAll('.ans')) a.remove(); while (q > 19 && !fits(q)) q -= .5; } }
      trial.remove(); view.style.setProperty('--q', q + 'px');
    };
    fit(); addEventListener('resize', fit); document.fonts?.ready.then(fit);
  }

  // What fits in ten minutes, in one lesson and in several. Each line goes to its card below and opens the lesson plan.
  const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const PROJECT = { 3: ['Our neighbourhood storybook', 5], 4: ['A small AI for a real need', 8], 5: ['A small AI for a real need', 8] };
  function byTime(b, mine, labs, cards) {
    const go = (id, more) => el('li', {}, btn([el('b', {}, id === 'code' ? 'Coding' : id === 'studio' ? STUDIOS[b - 1].title : titleOf(id)), ' ', el('small', {}, more)], () => { const c = cards[id], d = (ACTIVITIES[id] || id === 'studio') && c.querySelector(':scope>details'); if (d) { d.open = true; moveTo(planAt(id)); } c.scrollIntoView(); c.querySelector('h3 a,a').focus({ preventScroll: true }); }, 'pickline'));
    const all = [...mine, ...labs].reduce((t, id) => t + timeOf(id), 0), box = (title, ...kids) => el('article', {}, el('h3', {}, title), ...kids), part = mine.filter(id => SHORT[id]), P = PROJECT[b];
    return el('div', { class: 'levels times' },
      box('Ten minutes', el('p', {}, 'A lab, to start a lesson in another subject:'), el('ul', {}, labs.map(id => go(id, LABS[id].subject))), el('p', {}, 'Or part of a computing lesson:'), el('ul', {}, part.map(id => go(id, stepsOf(id))))),
      box('One lesson', el('ul', {}, mine.map(id => go(id, minutes(id))), go('studio', `AI studio, ${STUDIOS[b - 1].time}`)), el('p', {}, 'The minutes are for the lesson plan. Keep some more for the three questions and the check. Each check says what to leave out if time is short.')),
      el('div', {}, box('Several lessons', el('p', {}, `All six lessons and ${COUNT[labs.length]} labs take ${all} minutes, so allow at least ${COUNT[Math.ceil(all / 40)]} periods of 40 minutes.`),
        el('ul', {}, go('code', 'four missions'), P ? el('li', {}, el('a', { class: 'pickline', href: '#projects' }, el('b', {}, P[0]), ' ', el('small', {}, `AI project, ${P[1]} hours`))) : '')),
        box('No devices', el('p', {}, 'Print the paper pack for this lesson. It has the pages for your class and a guide for you:'), el('ul', {}, mine.filter(id => PACKS[id]).map(id => go(id, 'paper pack'))), el('p', {}, 'Each of the other lessons has an idea under “Without devices” in its plan.'))));
  }
  // One level, for its teacher.
  function teachLevel(b) {
    const B = BANDS[b - 1], mine = ids.filter(id => ref(id).b === b), labs = labIds.filter(id => LABS[id].b === b), N = COUNT[labs.length], who = learner(b), cards = { code: missionsOf(b, KIND(b)), studio: studioCard(b, 'Build with AI') }; document.title = `For teachers: ${B.name}`;
    for (const id of mine) cards[id] = lesson(id, ref(id).idea.name);
    for (const id of labs) cards[id] = el('article', { class: `lablet b${b}`, 'data-card': id }, el('a', { class: 'lablink', ...link(id) }, picture(id), el('small', {}, LABS[id].subject), el('b', {}, LABS[id].title)), el('p', {}, el('b', {}, 'In your lesson: '), LABS[id].teach), el('details', { class: 'notes' }, el('summary', {}, 'The computing in it'), labNotes(id).slice(1)), printRow(id));
    main.replaceChildren(el('section', { class: `band top scene teachtop s${b} b${b}` }, el('p', { class: 'crumb' }, el('a', { href: '#teachers-all' }, 'For teachers'), ` / ${B.name}`),
        el('div', { class: 'meet' }, el('div', { class: 'pairup' }, KIDS[b - 1].map(k => el('img', { class: 'host', src: `art/${k}.webp`, alt: '' }))), el('div', { class: 'bubble' }, el('h1', {}, `Teaching ${B.name}`), el('p', { class: 'hook' }, `Your level on one page: six lessons, four coding missions, one AI studio and ${N} subject labs.`)))),
      el('section', { class: 'band pickband' }, picker(b)),
      el('section', { class: 'band timeband' }, el('h2', {}, 'How much time do you have?'), byTime(b, mine, labs, cards)),
      el('section', { class: 'band' }, el('h2', {}, 'Six lessons'), el('p', {}, `The outcome says what a ${who} can do after the lesson. The check is a question on a case the ${who} has not met before. A ${who} who can answer it alone and explain it is ready to move on. The stars on the ${who}s’ pages show what was done on that device, with or without help, so they do not replace the check.`), el('p', {}, `Show the check on the class screen, where each answer stays hidden until you ask for it, or print it as slips.${b === 1 ? ' Read it aloud to pupils who cannot read it yet.' : ''} A ${who} can answer in speech, in a drawing or in writing.`),
        el('p', {}, `The site has no logins, so keep your record on paper. The class list has a row for each ${who}. Mark each check as `, el('b', {}, 'needs support'), ', ', el('b', {}, 'with a prompt'), ' or ', el('b', {}, 'independent'), ', and try another case about a week later.'), self === top ? el('div', { class: 'row printrow' }, btn('Print class list', () => printOut(classList(b), `Class list: ${B.name}`), 'btn alt')) : '', el('div', { class: 'lessons' }, mine.map(id => cards[id])),
        el('h2', {}, 'Coding'), el('p', {}, b < 3 ? 'Pupils build with blocks and see the Python beside them.' : b === 3 ? 'Pupils build with blocks, and can switch to Python when they are ready.' : 'Students type Python 3, the real language. Nothing needs installing.', ' The first run downloads about 6 MB, so open one mission on each device before the lesson.'), el('div', { class: 'lessons' }, cards.code),
        el('h2', {}, 'Build with AI'), el('p', {}, b < 4 ? 'One studio. You work the AI tool on the class screen, and pupils tell you what to type.' : 'One studio. Students may work an AI tool that your school has approved for their age. If there is none, you work it on the class screen.', ' ', el('a', { href: '#studios' }, 'Read the rules for a studio'), ' first. There is a version without an AI tool.'), el('div', { class: 'lessons' }, cards.studio)),
      el('section', { class: 'band tinted' }, el('h2', {}, 'Labs for other subjects'), el('p', {}, 'Each lab takes about ten minutes. Use it as a starter, then go back to your lesson.'), el('div', { class: 'levels' }, labs.map(id => cards[id])),
        el('h2', {}, 'More for this level'), el('p', {}, el('a', { href: '#mix-' + b }, 'Mixed practice'), ` gives fresh puzzles from all six big ideas. `, el('a', toLevel(b), `The ${who}s’ page`), ' shows the path that they follow. ', el('a', { href: '#teachers-all' }, 'The guide for all levels'), ' shows how each big idea grows from Primary 1 to JC 2.'), el('p', {}, 'An open lesson plan has its own address in the browser, so you can bookmark it or send it to a colleague.')));
  }

  // Many games draw their buttons again after a press, and the browser then forgets where the focus was. Give it to the new button with the same name,
  // or else to the one in the same place, so that a keyboard or a screen reader can go on from there.
  let held = null; const keysIn = stage => [...stage.querySelectorAll('button:not(:disabled),select,input,summary')], nameIn = x => x.tagName + (x.getAttribute('aria-label') || x.textContent), adrift = () => document.activeElement === document.body;
  main.addEventListener('focusin', e => { const stage = e.target.closest('.stage'); held = stage && e.target !== stage ? { x: e.target, stage, i: keysIn(stage).indexOf(e.target) } : null; });
  main.addEventListener('focusout', e => { const h = held; if (h && !e.relatedTarget) setTimeout(() => { if (held === h && h.x.isConnected && !h.x.disabled && adrift()) held = null; }); });
  new MutationObserver(() => {
    if (!held || !held.stage.isConnected) return;
    const { x, stage } = held, all = keysIn(stage), near = list => list.sort((a, b) => Math.abs(all.indexOf(a) - held.i) - Math.abs(all.indexOf(b) - held.i))[0];
    if (!x.isConnected) { if (adrift()) (near(all.filter(y => nameIn(y) === nameIn(x))) || near(all.filter(y => y.tagName === 'BUTTON')) || stage).focus({ preventScroll: true }); return; }
    if (x.disabled) { held.off = true; return; }
    held.i = all.indexOf(x); if (held.off) { held.off = false; if (adrift()) x.focus({ preventScroll: true }); }
  }).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });

  let now = '', was = '', asked = '';
  function route(first) {
    const h = location.hash.slice(1);
    if (h === 'main') return main.focus();
    quiet(); was = now;
    const ck = /^check-((?:steps|codes|sorting|networks|rules|learning|coding)-[1-6])$/.exec(h)?.[1], from = asked || /^check-(.+)$/.exec(was)?.[1]; asked = '';
    const lv = /^level-([1-6])(?:-(labs|code))?$/.exec(h), mx = /^mix-([1-6])$/.exec(h), tl = /^teachers(?:-([1-6]|all|subjects|coding)(?:-(.+))?)?$/.exec(h), st = /^studios$|^studio-[1-6]$/.test(h), own = tl?.[2] && [tl[2], `${tl[2]}-${tl[1]}`].find(x => CHECKS[x] || LABS[x] || studioOf(x)), left = tl && history.state?.open && history.state;
    now = h; document.body.toggleAttribute('data-class', !!CHECKS[ck]);
    if (CHECKS[ck]) classCheck(ck); else if (ACTIVITIES[h]) activity(h); else if (LABS[h]) lab(h); else if (MISSIONS[h]) mission(h); else if (h === 'code') playground(); else if (mx) mix(+mx[1]); else if (lv) level(+lv[1], lv[2]); else if (tl) { const b = tl[1]?.length > 1 ? 0 : +(tl[1] || saved.teacher || 0); if (!tl[1]) history.replaceState(null, '', '#teachers-' + (b || 'all')); teachers(b, left ? left.topic : TOPICS.indexOf((from || tl[2] || '').split('-')[0])); now = location.hash.slice(1); } else if (h === 'code-for-fun' || h === 'projects' || st) codeForFun(); else home();
    document.querySelectorAll('header nav a').forEach(a => { if (a.hash === '#' + (tl ? 'teachers' : st || h === 'projects' ? 'code-for-fun' : ['code-for-fun', 'subjects'].includes(h) ? h : h === 'code' || MISSIONS[h] ? 'code' : 'home')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const spot = document.getElementById(lv?.[2] ? { labs: 'path', code: 'coding' }[lv[2]] : tl ? { subjects: 'bysubject', coding: 'bycoding' }[tl[1]] : st || ['subjects', 'levels', 'journey', 'projects'].includes(h) ? h : '');
    if (first !== true) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
    if (spot) { const fold = spot.tagName === 'DETAILS'; if (fold) spot.open = true; else spot.tabIndex = -1; spot.scrollIntoView(); (fold ? spot.querySelector('summary') : spot).focus({ preventScroll: true }); }
    if (left) return backToPlace(left);
    const cardOf = id => tl && id && main.querySelector(`[data-card="${id}"]`), card = cardOf(from) || cardOf(own); if (cardOf(own)) planIn(cardOf(own)).open = true;
    if (card) { card.scrollIntoView(); ((cardOf(from) && card.querySelector('.checkrow a')) || card.querySelector('summary,a')).focus({ preventScroll: true }); }
  }
  addEventListener('hashchange', route); route(true);
}
