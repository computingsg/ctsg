// The interactive part of each activity. PLAY[id](box, done): draw into box, call done() once solved.
const PLAY = {};
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null).map(k => (k instanceof Node ? k : String(k))));
  return e;
};
const btn = (label, onclick, cls = 'btn', attrs = {}) => el('button', { type: 'button', class: cls, onclick, ...attrs }, label);
const say = () => el('p', { class: 'say', role: 'status' });
const tell = (s, text, kind = '') => { s.textContent = text; s.dataset.kind = kind; };
const bringUp = e => e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 60) : ms));
const ROBOT = '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#16213f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M24 13V7"/><circle cx="24" cy="5.5" r="3.4" fill="#ff6b5b"/><path d="M8 38V24a13 13 0 0 1 13-13h6a13 13 0 0 1 13 13v14z" fill="#fff"/><path d="M13 32h22v6H13z" fill="#17a398"/><rect x="11.5" y="17" width="25" height="13" rx="5" fill="#16213f"/><path d="M16 25q2.500-4 5 0M27 25q2.500-4 5 0" stroke="#46f0ea" fill="none"/><circle cx="12" cy="40" r="5.500" fill="#17a398" stroke-width="3.400"/><circle cx="36" cy="40" r="5.500" fill="#17a398" stroke-width="3.400"/></svg>';
const DIR = { up: ['↑', 0, -1], down: ['↓', 0, 1], left: ['←', -1, 0], right: ['→', 1, 0] };

// Tabs for activities with several rounds. draw(i, pane, solved) fills each one.
function rounds(box, names, draw, done) {
  const won = new Set(), bar = el('div', { class: 'rounds' }), pane = el('div');
  const open = i => {
    bar.replaceChildren(...names.map((n, k) => btn(n + (won.has(k) ? ' ✓' : ''), () => open(k), 'tab', { 'aria-pressed': String(k === i) })));
    pane.replaceChildren();
    draw(i, pane, () => {
      won.add(i); bar.children[i].textContent = names[i] + ' ✓';
      if (won.size === names.length) done();
      else if (!pane.querySelector('.nextround')) { const n = names.findIndex((_, k) => !won.has(k)); pane.append(btn('Next: ' + names[n], () => { open(n); bar.children[n].focus({ preventScroll: true }); if (bar.getBoundingClientRect().top < 0) bringUp(box.closest('.stage') || box); }, 'btn alt nextround')); }
    });
  };
  box.append(bar, pane); open(0);
}

// Robot on a grid. map: '.' floor, '#' wall, 'R' robot, 'G' goal. A screen reader gets the map in words, row by row, and the robot's place after every run.
const COLS = a => (a.length === 1 ? `column ${a[0]}` : a.length > 2 && a[a.length - 1] - a[0] === a.length - 1 ? `columns ${a[0]} to ${a[a.length - 1]}` : `columns ${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const mapWords = (map, goalName) => map.map((row, y) => {
  const at = c => [...row].flatMap((t, x) => (t === c ? [x + 1] : [])), walls = at('#');
  const parts = [at('R').length && `the robot starts in column ${at('R')[0]}`, at('G').length && `the ${goalName} is in column ${at('G')[0]}`, walls.length && `${COLS(walls)} ${walls.length > 1 ? 'are' : 'is'} blocked`].filter(Boolean);
  return `Row ${y + 1}: ${parts.length ? parts.join(', and ') : 'every square is free'}.`;
});
function robotGrid(map, goalName, walls = 'hedge', icon = '') {
  const w = map[0].length, cells = [], start = {}, now = { x: 0, y: 0 }, grid = el('div', { class: 'grid ' + walls, style: `--w:${w}`, 'aria-hidden': 'true' });
  const where = el('p'), words = el('div', { class: 'sr', role: 'group', 'aria-label': 'The map in words' }, el('p', {}, `The map has ${w} columns and ${map.length} rows. Row 1 is at the top.`), mapWords(map, goalName).map(t => el('p', {}, t)), where);
  map.forEach((row, y) => [...row].forEach((c, x) => {
    const t = el('div', { class: 'cell' + (c === '#' ? ' wall' : c === 'G' ? ' goal' : '') }, c === 'G' ? [el('span', { class: 'flag', 'aria-hidden': 'true' }, icon), goalName] : c === 'R' ? el('small', {}, 'start') : '');
    if (c === 'R') Object.assign(start, { x, y });
    cells.push(t); grid.append(t);
  }));
  const bot = el('div', { class: 'bot', html: ROBOT }); grid.append(bot);
  const spot = () => `The robot is in row ${now.y + 1}, column ${now.x + 1}.`;
  const place = p => { Object.assign(now, { x: p.x, y: p.y }); bot.style.setProperty('--x', p.x); bot.style.setProperty('--y', p.y); where.textContent = spot(); };
  place(start);
  return { grid, view: el('div', { class: 'mapbox' }, grid, words), spot, start, place, at: (x, y) => (map[y] && map[y][x]) || '#' };
}
async function runRobot(g, list, onStep) {
  let p = { ...g.start }; g.place(p); await wait(250);
  for (let i = 0; i < list.length; i++) {
    if (!g.grid.isConnected) return { ok: false };
    onStep(list[i], i);
    const [, dx, dy] = DIR[list[i].d], n = { x: p.x + dx, y: p.y + dy };
    if (g.at(n.x, n.y) === '#') { await wait(250); return { ok: false, bump: i + 1 }; }
    p = n; g.place(p); await wait(330);
  }
  return { ok: g.at(p.x, p.y) === 'G' };
}
const tellAt = (g, out, text, kind) => { tell(out, text, kind); out.append(el('span', { class: 'sr' }, ' ' + g.spot())); };
const aside = () => el('p', { class: 'sr', role: 'status' });
const arrowPad = add => el('div', { class: 'pad' }, Object.entries(DIR).map(([d, a]) => btn([a[0] + ' ' + d], () => add(d), 'card')));

const TRAYMAPS = [
  { map: ['.....', '.....', 'R..G.'], prog: [] },
  { map: ['...G.', '..#..', 'R.#..'], prog: [] },
  { map: ['....G', '.##..', 'R....'], prog: ['right', 'right', 'right', 'right', 'up', 'right'], note: 'A friend wrote these cards, but one is wrong. Find it. Tap a card to take it out, then add the right one.' },
];
PLAY['steps-1'] = (box, done) => {
  const L = TRAYMAPS;
  rounds(box, ['Map 1', 'Map 2', 'Map 3'], (i, pane, won) => {
    const g = robotGrid(L[i].map, 'tray return', 'hedge', '🍽️'), out = say(), heard = aside(), strip = el('div', { class: 'strip', role: 'group', 'aria-label': 'Your cards' });
    let prog = [...L[i].prog], busy = false;
    const draw = () => strip.replaceChildren(...(prog.length ? prog.map((d, k) => btn(DIR[d][0], () => { if (!busy) { prog.splice(k, 1); draw(); } }, 'card small', { 'aria-label': `Step ${k + 1}: ${d}. Tap to remove.` })) : [el('span', { class: 'quiet' }, 'Your cards go here.')]));
    const go = btn('Go', async () => {
      if (busy || !prog.length) return; busy = true; go.disabled = true; tell(out, '');
      const r = await runRobot(g, prog.map(d => ({ d })), (_, k) => { [...strip.children].forEach((c, j) => c.classList.toggle('now', j === k)); });
      busy = false; go.disabled = false;
      if (r.ok) { tellAt(g, out, `The tray is back. You used ${prog.length} cards.`, 'good'); won(); }
      else tellAt(g, out, r.bump ? `Bump! Step ${r.bump} walks into something. Tap that card to take it out.` : 'The robot stopped before the tray return. Check your last few cards.', 'try');
    });
    pane.append(L[i].note ? el('p', {}, L[i].note) : '', el('div', { class: 'duo' }, g.view, el('div', {}, strip,
      arrowPad(d => { if (!busy && prog.length < 14) { prog.push(d); draw(); tell(heard, `Card ${prog.length}: ${d}.`); } }),
      el('div', { class: 'row' }, go, btn('Clear', () => { if (!busy) { prog = []; g.place(g.start); draw(); tell(out, ''); tell(heard, 'No cards.'); } }, 'btn alt')), out, heard)));
    draw();
  }, done);
};

PLAY['steps-2'] = (box, done) => {
  const L = [
    { map: ['###G', '##..', '#..#', 'R.##'], max: 2 },
    { map: ['######G', '####...', '##...##', 'R..####'], max: 3 },
    { map: ['######.G', '###....#', 'R...####'], max: 5 },
  ];
  rounds(box, ['Stair 1', 'Stair 2', 'Stair 3'], (i, pane, won) => {
    const g = robotGrid(L[i].map, 'door', 'brick', '🚪'), out = say(), heard = aside();
    let n = 2, into = 'loop', busy = false; const p = { loop: [], after: [] };
    const zone = { loop: el('div', { class: 'strip', role: 'group', 'aria-label': 'Cards to repeat' }), after: el('div', { class: 'strip', role: 'group', 'aria-label': 'Cards for afterwards' }) }, count = el('b', { class: 'big' }), left = el('p', { class: 'quiet' }), pick = el('div', { class: 'row' });
    const draw = () => {
      count.textContent = n; left.textContent = `Cards used: ${p.loop.length + p.after.length} of ${L[i].max}`;
      for (const z of ['loop', 'after']) zone[z].replaceChildren(...(p[z].length ? p[z].map((d, k) => btn(DIR[d][0], () => { if (!busy) { p[z].splice(k, 1); draw(); } }, 'card small', { 'aria-label': `${d}. Tap to remove.` })) : [el('span', { class: 'quiet' }, z === 'loop' ? 'Cards to repeat' : 'Cards for afterwards')]));
      pick.replaceChildren(el('span', {}, 'Add cards to:'), ...[['loop', 'the loop'], ['after', 'after the loop']].map(([z, t]) => btn(t, () => { into = z; draw(); }, 'tab', { 'aria-pressed': String(into === z) })));
    };
    const go = btn('Go', async () => {
      const list = [...Array(n)].flatMap((_, r) => p.loop.map((d, k) => ({ d, z: 'loop', k, r }))).concat(p.after.map((d, k) => ({ d, z: 'after', k })));
      if (busy || !list.length) return; busy = true; go.disabled = true;
      const r = await runRobot(g, list, s => { for (const z of ['loop', 'after']) [...zone[z].children].forEach((c, j) => c.classList.toggle('now', z === s.z && j === s.k)); tell(out, s.z === 'loop' ? `Round ${s.r + 1} of ${n}` : 'After the loop'); });
      busy = false; go.disabled = false;
      if (r.ok) { tellAt(g, out, `You made ${list.length} moves with only ${p.loop.length + p.after.length} cards.`, 'good'); won(); }
      else tellAt(g, out, r.bump ? `Bump on move ${r.bump}. Trace one stair with your finger. What repeats?` : 'Not at the door yet. Check the number of rounds and what is left over.', 'try');
    });
    pane.append(el('div', { class: 'duo' }, g.view, el('div', {}, el('div', { class: 'loop' }, el('div', { class: 'row' }, 'Repeat', btn('−', () => { if (!busy && n > 1) { n--; draw(); } }, 'card small', { 'aria-label': 'Fewer rounds' }), count, btn('+', () => { if (!busy && n < 6) { n++; draw(); } }, 'card small', { 'aria-label': 'More rounds' }), 'times'), zone.loop), el('p', { class: 'then' }, 'Then'), zone.after, pick,
      arrowPad(d => { if (busy) return; if (p.loop.length + p.after.length >= L[i].max) return tell(out, `Only ${L[i].max} cards for this stair. Tap a card to remove it.`, 'try'); p[into].push(d); draw(); tell(heard, `${into === 'loop' ? 'In the loop' : 'After the loop'}, card ${p[into].length}: ${d}.`); }), left, el('div', { class: 'row' }, go), out, heard)));
    draw();
  }, done);
};

// One program, three corridors. Each slot holds a block or nothing.
function clean(corridor, slots) {
  const wet = [...corridor].map(c => c === 'w'), log = []; let x = 0, waste = 0;
  const act = b => {
    if (b === 'step') { if (x === wet.length - 1) return 'bump'; x++; }
    if (b === 'mop' || (b === 'if' && wet[x])) { if (!wet[x]) waste++; wet[x] = false; }
    log.push({ x, wet: [...wet] }); return null;
  };
  const run = bs => { for (const b of bs.filter(Boolean)) if (act(b)) return true; return false; };
  let bump = run(slots.before), stuck = false;
  for (let t = 0; !bump && x < wet.length - 1; t++) { if (t > 40) { stuck = true; break; } const was = x; bump = run(slots.loop); if (!bump && x === was) { stuck = true; break; } }
  if (!bump && !stuck) bump = run(slots.after);
  const left = wet.map((w, k) => (w ? k + 1 : 0)).filter(Boolean);
  return { log, bump, stuck, waste, left, ok: !bump && !stuck && !waste && !left.length };
}
const CORRIDORS = ['..w.ww..', 'w..w....', '...w...w'];
PLAY['steps-3'] = (box, done) => {
  const out = say(), rows = CORRIDORS.map((c, i) => {
    const tiles = [...c].map(t => el('div', { class: 'tile' + (t === 'w' ? ' wet' : '') })), bot = el('div', { class: 'bot', html: ROBOT }), res = el('span', { class: 'quiet' }, 'Not tested yet');
    const lane = el('div', { class: 'lane', style: '--w:8', role: 'img', 'aria-label': 'Corridor ' + (i + 1) + ': wet tiles at ' + [...c].map((t, k) => t === 'w' ? k + 1 : 0).filter(Boolean).join(', ') }, tiles, bot);
    return { c, tiles, bot, res, node: el('div', { class: 'corridor' }, el('div', { class: 'row spread' }, el('b', {}, 'Corridor ' + (i + 1)), res), lane) };
  });
  const names = { '': 'nothing', step: 'move one tile', mop: 'mop', if: 'if wet: mop' };
  const slot = (id, label, val) => el('select', { id, 'aria-label': label }, Object.entries(names).map(([v, t]) => el('option', { value: v, selected: v === val }, t)));
  const S = { b: slot('s3before', 'Before the loop', ''), l1: slot('s3loop1', 'First block in the loop', 'step'), l2: slot('s3loop2', 'Second block in the loop', 'mop'), a: slot('s3after', 'After the loop', '') };
  let busy = false;
  const go = btn('Test all three', async () => {
    if (busy) return; busy = true; go.disabled = true; let good = 0; tell(out, '');
    for (const r of rows) {
      const R = clean(r.c, { before: [S.b.value], loop: [S.l1.value, S.l2.value], after: [S.a.value] });
      r.res.textContent = 'Running…'; r.bot.style.setProperty('--x', 0); [...r.c].forEach((t, k) => r.tiles[k].classList.toggle('wet', t === 'w'));
      for (const s of R.log) { if (!box.isConnected) return; r.bot.style.setProperty('--x', s.x); s.wet.forEach((w, k) => r.tiles[k].classList.toggle('wet', w)); await wait(110); }
      r.res.textContent = R.ok ? 'Clean ✓' : R.stuck ? 'Never reaches the end' : R.bump ? 'Hits the wall' : R.left.length ? `Tile ${R.left.join(', ')} still wet` : `Mopped ${R.waste} dry tile${R.waste > 1 ? 's' : ''}`;
      good += R.ok;
    }
    busy = false; go.disabled = false;
    if (good === 3) { tell(out, 'All three are clean. Your program handles the first tile, the last tile and everything between.', 'good'); done(); }
    else tell(out, `${good} of 3 corridors work. Look at where the others fail: the start, the middle or the end?`, 'try');
  });
  box.append(el('div', {}, rows.map(r => r.node)), el('div', { class: 'program' }, el('label', { for: 's3before' }, 'First'), S.b, el('div', { class: 'loop' }, el('b', {}, 'Repeat until the end wall'), S.l1, S.l2), el('label', { for: 's3after' }, 'Last'), S.a), el('div', { class: 'row' }, go), out);
};

// Each line of the program, in words and in Python.
const BUSES = [2, 9, 11, 23], BUSCODE = [
  ['set times to 2, 9, 11, 23', 'times = [2, 9, 11, 23]'], ['set longest to 0', 'longest = 0'], ['for each bus after the first', 'for i in range(1, len(times)):'],
  ['set gap to this bus − bus before', '    gap = times[i] - times[i-1]'], ['if gap > longest', '    if gap > longest:'], ['set longest to gap', '        longest = gap'], ['say longest', 'print(longest)'],
];
PLAY['steps-4'] = (box, done) => {
  const T = BUSES, code = BUSCODE, W = m => (m / 24 * 100) + '%';
  const line = (extra) => el('div', { class: 'time', role: 'img', 'aria-label': 'Buses at minutes ' + T.join(', ') }, T.map((t, i) => el('span', { class: 'bus', 'data-i': i, style: `left:${W(t)}` }, t)), extra);
  // Each entry is a line and the values after it has run. “gap” keeps its value from the round before until it is worked out again.
  const trace = [[0, {}], [1, { longest: 0 }]]; let best = 0, was;
  for (let i = 1; i < T.length; i++) { const gap = T[i] - T[i - 1]; trace.push([2, { i, gap: was, longest: best }], [3, { i, gap, longest: best }], [4, { i, gap, longest: best }]); if (gap > best) { best = gap; trace.push([5, { i, gap, longest: best }]); } was = gap; }
  trace.push([6, { i: T.length - 1, gap: was, longest: best }]);
  let at = -1, traced = false, placed = false, guess = null;
  const list = el('ol', { class: 'code' }, code.map(([b, p]) => el('li', {}, el('span', { class: 'block', style: `--in:${p.match(/^ */)[0].length / 4}` }, b), el('code', {}, p))));
  const vars = el('div', { class: 'vars' }), out = say(), tl = line();
  const show = () => {
    [...list.children].forEach((l, k) => l.classList.toggle('now', at >= 0 && trace[at][0] === k));
    const v = at >= 0 ? trace[at][1] : {};
    vars.replaceChildren(...['i', 'gap', 'longest'].map(n => el('div', {}, el('span', {}, n), el('b', {}, v[n] ?? '–'))));
    tl.querySelectorAll('.bus').forEach(b => b.classList.toggle('now', at >= 0 && trace[at][0] > 1 && trace[at][0] < 6 && (+b.dataset.i === v.i || +b.dataset.i === v.i - 1)));
  };
  const input = el('input', { id: 's4guess', inputmode: 'numeric', autocomplete: 'off', size: 4 });
  const step = btn('Next line', () => {
    if (guess === null) { guess = parseInt(input.value, 10); if (isNaN(guess)) { guess = null; tell(out, 'Write your prediction first. A wrong guess is fine.', 'try'); return input.focus(); } input.disabled = true; }
    if (at < trace.length - 1) at++; show();
    const [ln, v] = trace[at];
    if (ln === 4) tell(out, `Is ${v.gap} more than ${v.longest}? ${v.gap > v.longest ? 'Yes, so the next line runs.' : 'No, so skip the next line.'}`);
    else if (at === trace.length - 1) { tell(out, `It prints ${best}. ${guess === best ? 'You predicted it.' : `You predicted ${guess}. Which gap did you miss?`}`, 'good'); traced = true; step.disabled = true; if (placed) done(); }
    else tell(out, '');
  });
  const reset = btn('Start again', () => { at = -1; guess = null; input.disabled = false; input.value = ''; step.disabled = false; tell(out, ''); show(); }, 'btn alt');
  const sl = el('input', { type: 'range', id: 's4bus', min: 1, max: 22, value: 5 }), mark = el('span', { class: 'bus extra' }), out2 = say(), lab = el('b');
  const longest = x => { const a = [...T, x].sort((p, q) => p - q); return Math.max(...a.slice(1).map((t, i) => t - a[i])); };
  const move = () => { mark.style.left = W(+sl.value); mark.textContent = sl.value; lab.textContent = `Extra bus at minute ${sl.value}. Longest gap: ${longest(+sl.value)} minutes.`; };
  sl.addEventListener('input', move);
  box.append(el('h3', {}, 'Follow the program'), tl, el('div', { class: 'row' }, el('label', { for: 's4guess' }, 'Predict: what will it print?'), input), el('div', { class: 'scroll' }, list), vars, el('p', { class: 'quiet' }, 'The boxes show the values after the marked line has run.'), el('div', { class: 'row' }, step, reset), out,
    el('h3', {}, 'Add one bus'), el('p', {}, 'Place one extra bus so that the longest gap is as short as possible.'), line(mark), sl, lab,
    el('div', { class: 'row' }, btn('Check', () => { const b = Math.min(...[...Array(22)].map((_, k) => longest(k + 1))), v = longest(+sl.value); if (v === b) { placed = true; tell(out2, `Yes. Nothing beats ${b} minutes, because the gap from 2 to 9 is still there.` + (traced ? '' : ' Now finish stepping through the program above.'), 'good'); if (traced) done(); } else tell(out2, 'It can be shorter. Which gap is the longest right now?', 'try'); })), out2);
  sl.setAttribute('aria-label', 'Minute for the extra bus'); show(); move();
};

const looks = n => Math.ceil(Math.log2(n + 1));
PLAY['steps-5'] = (box, done) => {
  let lo, hi, secret, tries; const out = say(), bar = el('div', { class: 'range' }, el('i')), txt = el('p', { class: 'big' }), hist = el('p', { class: 'quiet' });
  const input = el('input', { id: 's5guess', inputmode: 'numeric', autocomplete: 'off', size: 6 });
  const paint = () => { txt.textContent = `${lo.toLocaleString()} to ${hi.toLocaleString()}`; bar.firstChild.style.left = (lo - 1) / 10 + '%'; bar.firstChild.style.width = Math.max(.4, (hi - lo + 1) / 10) + '%'; };
  const fresh = () => { lo = 1; hi = 1000; secret = 1 + Math.floor(Math.random() * 1000); tries = []; hist.textContent = 'No guesses yet'; tell(out, ''); input.value = ''; paint(); };
  const guess = e => {
    e.preventDefault(); const g = parseInt(input.value, 10);
    if (!(g >= 1 && g <= 1000)) return tell(out, 'Type a whole number from 1 to 1,000.', 'try');
    if (tries.at(-1) === secret) return tell(out, 'You already found it. Press New number to play again.');
    tries.push(g); hist.textContent = `Guesses (${tries.length}): ${tries.join(', ')}`; input.value = ''; input.focus();
    if (g === secret) { lo = hi = g; paint(); if (tries.length <= 10) { tell(out, `Found in ${tries.length}. Halving always finds it in 10 or fewer.`, 'good'); done(); } else tell(out, `Found in ${tries.length}. Play again: can you throw away half the numbers each time?`, 'try'); return; }
    if (g < secret) lo = Math.max(lo, g + 1); else hi = Math.min(hi, g - 1);
    tell(out, `${g < secret ? 'Higher' : 'Lower'}. ${(hi - lo + 1).toLocaleString()} number${hi === lo ? '' : 's'} left.`); paint();
  };
  const sizes = [10, 100, 1000, 10000, 100000, 1000000], sl = el('input', { type: 'range', id: 's5size', min: 0, max: 5, value: 2, 'aria-label': 'Size of the list' }), cmp = el('div', { class: 'bars' });
  const compare = () => { const n = sizes[sl.value], h = looks(n); cmp.replaceChildren(el('p', {}, 'Most looks needed to find one name in a sorted list of ', el('b', {}, n.toLocaleString())), ...[['One by one', n, 100], ['Halving', h, Math.max(.5, h / n * 100)]].map(([t, v, w]) => el('div', { class: 'barrow' }, el('span', {}, t), el('div', {}, el('i', { style: `width:${w}%` })), el('b', {}, v.toLocaleString())))); };
  sl.addEventListener('input', compare);
  box.append(el('p', { class: 'quiet' }, 'The number is somewhere from'), txt, bar, el('form', { class: 'row', onsubmit: guess }, el('label', { for: 's5guess' }, 'Your guess'), input, el('button', { class: 'btn' }, 'Guess'), btn('New number', fresh, 'btn alt')), out, hist, el('h3', {}, 'Compare two methods'), sl, cmp);
  fresh(); compare();
};

// Interval scheduling helpers. A booking is [start, end].
const clash = (a, b) => a[0] < b[1] && b[0] < a[1];
const STRAT = { 'Shortest first': (a, b) => (a[1] - a[0]) - (b[1] - b[0]) || a[0] - b[0], 'Earliest start first': (a, b) => a[0] - b[0] || a[1] - b[1], 'Earliest finish first': (a, b) => a[1] - b[1] || a[0] - b[0] };
const greedy = (B, s) => { const got = []; [...B].sort(STRAT[s]).forEach(b => { if (!got.some(g => clash(g, b))) got.push(b); }); return got; };
const score = (set, goal) => goal === 'count' ? set.length : set.reduce((t, b) => t + b[1] - b[0], 0);
const optimum = (B, goal) => { const s = [...B].sort((a, b) => a[1] - b[1]), best = [0]; s.forEach((b, i) => { let j = i; while (j > 0 && s[j - 1][1] > b[0]) j--; best.push(Math.max(best[i], best[j] + score([b], goal))); }); return best.at(-1); };
PLAY['steps-6'] = (box, done) => {
  let B = [[9, 11], [10, 14], [11, 12], [11, 15], [12, 14], [13, 16], [14, 17], [16, 18]], pick = new Set(), goal = 'count', solved = false, countered = false;
  const area = el('div', { class: 'bookings' }), rows = el('ul'), out = say(), out2 = say(), goals = el('div', { class: 'row' });
  const unit = () => goal === 'count' ? 'bookings' : 'hours';
  const turn = i => { pick.has(i) ? pick.delete(i) : pick.add(i); draw(); tell(out, ''); };
  const draw = () => {
    const on = B.filter((_, i) => pick.has(i)), bad = b => on.includes(b) && on.some(o => o !== b && clash(o, b));
    area.replaceChildren(el('div', { class: 'hours', 'aria-hidden': 'true' }, [9, 11, 13, 15, 17].map(h => el('span', { style: `left:${(h - 9) / 9 * 100}%` }, h + ':00'))), ...B.map((b, i) => el('div', { class: 'lane2' }, btn(el('span', {}, `${b[0]}–${b[1]}`), () => turn(i), 'booking' + (bad(b) ? ' bad' : '') + (b[1] - b[0] > 1 ? '' : b[1] > 16 ? ' short end' : ' short'), { style: `left:${(b[0] - 9) / 9 * 100}%;width:${(b[1] - b[0]) / 9 * 100}%`, 'aria-pressed': String(pick.has(i)), 'aria-label': `${b[0]}:00 to ${b[1]}:00${bad(b) ? ', clashes' : ''}` }))));
    rows.replaceChildren(...B.map((b, i) => el('li', {}, el('label', { class: bad(b) ? 'bad' : null }, el('input', { type: 'checkbox', checked: pick.has(i), onchange: () => turn(i) }), el('span', {}, `${b[0]}:00 to ${b[1]}:00`), el('small', {}, `${b[1] - b[0]} hour${b[1] - b[0] > 1 ? 's' : ''}${bad(b) ? ', clashes' : ''}`)))));
    goals.replaceChildren(el('span', {}, 'Goal:'), ...[['count', 'most bookings'], ['hours', 'most hours used']].map(([g, t]) => btn(t, () => { goal = g; draw(); tell(out, ''); tell(out2, ''); }, 'tab', { 'aria-pressed': String(goal === g) })));
  };
  const fin = () => { if (solved && countered) done(); };
  const check = btn('Check my plan', () => {
    const on = B.filter((_, i) => pick.has(i));
    if (!on.length) return tell(out, 'Tap bookings to accept them.', 'try');
    if (on.some((a, i) => on.some((b, j) => j > i && clash(a, b)))) return tell(out, 'Two accepted bookings clash. They are shown in red.', 'try');
    const v = score(on, goal), o = optimum(B, goal);
    if (v === o) { solved = true; tell(out, `${v} ${unit()} is the best possible.` + (countered ? '' : ' Now find a counterexample below.'), 'good'); fin(); } else tell(out, `${v} ${unit()} fit. A better plan exists.`, 'try');
  });
  const sel = el('select', { id: 's6strategy' }, Object.keys(STRAT).map(s => el('option', {}, s)));
  const run = () => { const g = greedy(B, sel.value); pick = new Set(g.map(b => B.indexOf(b))); draw(); const v = score(g, goal), o = optimum(B, goal); tell(out2, `${sel.value} gives ${v} ${unit()}. ${v === o ? 'That is the best possible for this set.' : `The best possible is ${o}.`}`, v === o ? 'good' : 'try'); return v < o; };
  const hunt = () => {
    for (let t = 0; t < 3000; t++) {
      const X = [...Array(6)].map(() => { const s = 9 + Math.floor(Math.random() * 8), e = Math.min(18, s + 1 + Math.floor(Math.random() * 5)); return [s, e]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      if (new Set(X.map(String)).size === 6 && score(greedy(X, sel.value), goal) < optimum(X, goal)) { B = X; run(); countered = true; fin(); return; }
    }
    tell(out2, `No counterexample in 3,000 random sets. That is a hint, not a proof. Can you argue why ${sel.value.toLowerCase()} always works here?`, 'good');
  };
  const src = 'def plan(bookings):\n    accepted = []\n    free_from = 0\n    for start, end in sorted(bookings, key=lambda b: b[1]):\n        if start >= free_from:\n            accepted.append((start, end))\n            free_from = end\n    return accepted';
  box.append(goals, area, el('details', { class: 'aslist' }, el('summary', {}, 'See the bookings as a list'), rows), el('div', { class: 'row' }, check, btn('Clear', () => { pick.clear(); draw(); tell(out, ''); }, 'btn alt')), out, el('h3', {}, 'Let a strategy choose'), el('p', {}, 'Run a strategy on this set. Then look for a set of requests where it does badly.'), el('div', { class: 'row' }, el('label', { for: 's6strategy' }, 'Strategy'), sel, btn('Run it', run), btn('Find a counterexample', hunt, 'btn alt')), out2, el('details', {}, el('summary', {}, 'See “earliest finish first” in Python'), el('pre', {}, src)));
  draw();
};

PLAY['codes-1'] = (box, done) => {
  const P = [['010010', '111111', '111111', '011110', '001100', '000000'], ['001000', '001100', '001110', '001000', '111111', '011110']], name = ['a heart', 'a sailing boat'];
  rounds(box, ['Picture 1', 'Picture 2', 'Make your own'], (i, pane, won) => {
    const own = i === 2, on = Array.from({ length: 6 }, () => Array(6).fill(0)), out = say(), codes = [];
    const wrap = el('div', { class: 'pix' });
    for (let y = 0; y < 6; y++) {
      codes[y] = el('code', {}, (own ? '000000' : P[i][y]).split('').join(' '));
      wrap.append(codes[y], el('div', { class: 'pixrow' }, on[y].map((_, x) => btn('', e => { on[y][x] ^= 1; e.currentTarget.setAttribute('aria-pressed', String(!!on[y][x])); if (own) codes[y].textContent = on[y].join(' '); tell(out, ''); }, 'px', { 'aria-pressed': 'false', 'aria-label': `Row ${y + 1}, square ${x + 1}` }))));
    }
    pane.append(own ? el('p', {}, 'Colour any picture. Read the numbers to a friend and see if they draw the same thing.') : '', wrap, el('div', { class: 'row' }, btn(own ? 'My picture is ready' : 'Check', () => {
      if (own) { if (on.flat().some(Boolean)) { tell(out, 'Now read each row aloud, from left to right.', 'good'); won(); } else tell(out, 'Colour some squares first.', 'try'); return; }
      const bad = P[i].findIndex((r, y) => r !== on[y].join(''));
      if (bad < 0) { tell(out, `You made ${name[i]}!`, 'good'); won(); } else tell(out, `Look at row ${bad + 1} again.`, 'try');
    })), out);
  }, done);
};

const lampRow = (vals, on, change) => el('div', { class: 'lamps' }, vals.map((v, k) => btn([el('i'), el('span', {}, v)], e => { on[k] ^= 1; e.currentTarget.setAttribute('aria-pressed', String(!!on[k])); change(); }, 'lamp', { 'aria-pressed': 'false', 'aria-label': `Lamp worth ${v}` })));
PLAY['codes-2'] = (box, done) => {
  const T = [5, 12, 19, 30];
  rounds(box, T.map(t => 'Floor ' + t), (i, pane, won) => {
    const vals = [16, 8, 4, 2, 1], on = [0, 0, 0, 0, 0], sum = el('p', { class: 'big' }), out = say();
    const upd = () => { const s = vals.filter((_, k) => on[k]); sum.textContent = s.length ? `${s.join(' + ')}${s.length > 1 ? ' = ' + s.reduce((a, b) => a + b) : ''}` : 'All lamps off: 0'; tell(out, ''); };
    pane.append(el('p', {}, 'Show floor ', el('b', {}, T[i]), '.'), lampRow(vals, on, upd), sum, el('div', { class: 'row' }, btn('Check', () => { const s = vals.reduce((a, v, k) => a + v * on[k], 0); if (s === T[i]) { tell(out, `Yes. Floor ${T[i]} is ${on.join(' ')} in on and off.`, 'good'); won(); } else tell(out, s < T[i] ? `That is ${s}. You need ${T[i] - s} more.` : `That is ${s}, which is ${s - T[i]} too many.`, 'try'); })), out);
    upd();
  }, done);
};

PLAY['codes-3'] = (box, done) => {
  rounds(box, ['Find it 1', 'Find it 2', 'Set the checks'], (i, pane, won) => {
    const own = i === 2, N = 5, g = Array.from({ length: N }, () => Array.from({ length: N }, () => +(Math.random() < .5))), out = say();
    const fix = () => { for (let r = 0; r < N - 1; r++) g[r][N - 1] = g[r].slice(0, N - 1).reduce((a, b) => a ^ b); for (let c = 0; c < N; c++) g[N - 1][c] = g.slice(0, N - 1).reduce((a, r) => a ^ r[c], 0); };
    fix(); const right = g.map(r => [...r]); let fr = Math.floor(Math.random() * 4), fc = Math.floor(Math.random() * 4);
    if (own) { for (let k = 0; k < N; k++) g[k][N - 1] = g[N - 1][k] = 0; } else g[fr][fc] ^= 1;
    const cards = g.map((r, y) => r.map((v, x) => { const chk = x === N - 1 || y === N - 1; return btn('', e => {
      if (own) { if (!chk) return tell(out, 'Only the check cards, with the dashed edge, can turn.', 'try'); g[y][x] ^= 1; e.currentTarget.classList.toggle('dark'); e.currentTarget.setAttribute('aria-label', label(y, x)); return tell(out, ''); }
      if (y === fr && x === fc) { e.currentTarget.classList.add('found'); tell(out, `Yes. Row ${y + 1} and column ${x + 1} were both odd.`, 'good'); won(); }
      else tell(out, `Not that one. Count the dark cards in row ${y + 1}: ${g[y].reduce((a, b) => a + b)}. In column ${x + 1}: ${g.reduce((a, r) => a + r[x], 0)}. Look for odd counts.`, 'try');
    }, 'flip' + (v ? ' dark' : '') + (chk ? ' chk' : '')); }));
    const label = (y, x) => `Row ${y + 1}, column ${x + 1}, ${g[y][x] ? 'dark' : 'light'}`;
    cards.forEach((r, y) => r.forEach((c, x) => c.setAttribute('aria-label', label(y, x))));
    pane.append(el('p', {}, own ? 'Now you set the trap. Turn the dashed check cards so that every row and every column has an even number of dark cards.' : 'Before the flip, every row and every column had an even number of dark cards. Tap the card that flipped.'), el('div', { class: 'flips' }, cards.flat()));
    if (own) pane.append(el('div', { class: 'row' }, btn('Check', () => { const bad = []; for (let k = 0; k < N; k++) { if (g[k].reduce((a, b) => a + b) % 2) bad.push('row ' + (k + 1)); if (g.reduce((a, r) => a + r[k], 0) % 2) bad.push('column ' + (k + 1)); } if (!bad.length) { tell(out, 'Every count is even. Any single flip will now give itself away.', 'good'); won(); } else tell(out, `Still odd: ${bad.join(', ')}.`, 'try'); })));
    pane.append(out);
  }, done);
};

const shift = (s, k) => s.replace(/[A-Z]/g, c => String.fromCharCode((c.charCodeAt(0) - 65 + k + 260) % 26 + 65));
PLAY['codes-4'] = (box, done) => {
  const KEY = 7, secret = shift('MEET ME AT THE HAWKER CENTRE AT SEVEN', KEY), out = say(), res = el('p', { class: 'cipher' }), lab = el('b');
  const sl = el('input', { type: 'range', id: 'c4shift', min: 0, max: 25, value: 0, 'aria-label': 'Letters to move back' });
  const n = [...Array(26)].map((_, i) => secret.split(String.fromCharCode(65 + i)).length - 1), top = Math.max(...n);
  const chart = el('div', { class: 'freq', role: 'img', 'aria-label': 'Letter counts. Most common letter in the secret note: ' + String.fromCharCode(65 + n.indexOf(top)) }, n.map((v, i) => el('div', {}, el('b', {}, v || ''), el('i', { style: `height:${v / top * 72}px` }), el('span', {}, String.fromCharCode(65 + i)))));
  const upd = () => { res.textContent = shift(secret, -sl.value); lab.textContent = `Move every letter back by ${sl.value}`; tell(out, ''); };
  sl.addEventListener('input', upd);
  const msg = el('input', { id: 'c4msg', value: 'SEE YOU AT THE LIBRARY', maxlength: 60, autocomplete: 'off' }), k2 = el('input', { id: 'c4key', type: 'number', min: 1, max: 25, value: 3 }), enc = el('p', { class: 'cipher' });
  const upd2 = () => { enc.textContent = shift(msg.value.toUpperCase(), Math.trunc(+k2.value || 0) % 26); };
  msg.addEventListener('input', upd2); k2.addEventListener('input', upd2);
  box.append(el('p', { class: 'quiet' }, 'The secret note'), el('p', { class: 'cipher' }, secret), el('p', { class: 'quiet' }, 'How often each letter appears in it. In English, E is usually the most common.'), chart, lab, sl, res,
    el('div', { class: 'row' }, btn('I can read it', () => { if (+sl.value === KEY) { tell(out, `Cracked with a shift of ${KEY}. L stood for E, and L is 7 letters after E.`, 'good'); done(); } else tell(out, 'Not English yet. Find the tallest bar. How far is that letter from E?', 'try'); })), out,
    el('h3', {}, 'Write your own'), el('div', { class: 'fields' }, el('label', { for: 'c4msg' }, 'Message'), msg, el('label', { for: 'c4key' }, 'Shift (1 to 25)'), k2), enc);
  upd(); upd2();
};

const eanSum = d => d.slice(0, 12).reduce((t, x, i) => t + x * (i % 2 ? 3 : 1), 0);
const eanCheck = d => (10 - eanSum(d) % 10) % 10;
PLAY['codes-5'] = (box, done) => {
  rounds(box, ['Find the check digit', 'Beat the till'], (i, pane, won) => {
    const base = i ? [8, 8, 8, 1, 6, 4, 2, 0, 3, 5, 9, 4] : [8, 8, 8, 5, 0, 1, 2, 3, 4, 0, 7, 2]; base.push(eanCheck(base));
    const d = [...base], out = say(), calc = el('p'), row = el('div', { class: 'digits' });
    const draw = () => {
      const s = eanSum(d);
      row.replaceChildren(...d.map((v, k) => el('div', { class: 'digit' + (d[k] !== base[k] && i ? ' changed' : '') }, el('small', {}, k < 12 ? (k % 2 ? '×3' : '×1') : 'check'), i || k < 12 ? el('b', {}, v) : el('b', {}, '?'), i && k < 12 ? btn('⇄', () => { [d[k], d[k + 1]] = [d[k + 1], d[k]]; draw(); test(k); }, 'swap', { 'aria-label': `Swap digit ${k + 1} (${v}) with digit ${k + 2} (${d[k + 1]})`, disabled: k > 10 }) : '')));
      calc.textContent = `Weighted total of the first 12 digits: ${s}` + (i ? `. Check digit needed: ${eanCheck(d)}. Printed: ${d[12]}.` : '');
    };
    const test = k => {
      if (d.join() === base.join()) return tell(out, 'The code is unchanged. Swap two different neighbours.');
      if (eanCheck(d) === d[12]) { tell(out, `The till missed it. You swapped ${d[k]} and ${d[k + 1]}. How far apart are they?`, 'good'); won(); }
      else tell(out, 'Beep! The till caught that swap. Undo it and try another pair.', 'try');
    };
    if (!i) {
      const inp = el('input', { id: 'c5check', inputmode: 'numeric', size: 3, autocomplete: 'off' });
      pane.append(el('p', {}, 'Multiply the digits by 1, 3, 1, 3 and so on, then add. The check digit brings the total up to a multiple of 10. This barcode is made up.'), row, calc, el('form', { class: 'row', onsubmit: e => { e.preventDefault(); if (inp.value.trim() === String(base[12])) { tell(out, `Yes. ${eanSum(base)} + ${base[12]} = ${eanSum(base) + base[12]}.`, 'good'); won(); } else tell(out, `The total is ${eanSum(base)}. What takes it to the next multiple of 10?`, 'try'); } }, el('label', { for: 'c5check' }, 'Check digit'), inp, el('button', { class: 'btn' }, 'Check')), out);
    } else pane.append(el('p', {}, 'Swap two neighbouring digits. Most swaps are caught. Find one that the till misses.'), row, calc, el('div', { class: 'row' }, btn('Undo swaps', () => { d.splice(0, 13, ...base); draw(); tell(out, ''); }, 'btn alt')), out);
    draw();
  }, done);
};

function huffman(text) {
  const f = {}; [...text].forEach(c => { f[c] = (f[c] || 0) + 1; });
  let q = Object.entries(f).map(([c, n]) => ({ n, s: c, set: [c] })); const code = Object.fromEntries(q.map(o => [o.s, '']));
  if (q.length === 1) code[q[0].s] = '0';
  while (q.length > 1) { q.sort((a, b) => a.n - b.n || (a.s < b.s ? -1 : 1)); const [a, b] = q.splice(0, 2); a.set.forEach(c => { code[c] = '1' + code[c]; }); b.set.forEach(c => { code[c] = '0' + code[c]; }); q.push({ n: a.n + b.n, s: a.s < b.s ? a.s : b.s, set: [...a.set, ...b.set] }); }
  const L = text.length, bits = Object.keys(f).reduce((t, c) => t + f[c] * code[c].length, 0), H = -Object.values(f).reduce((t, n) => t + n / L * Math.log2(n / L), 0) || 0;
  return { f, code, bits, avg: L ? bits / L : 0, H, fixed: Math.max(1, Math.ceil(Math.log2(Object.keys(f).length || 1))) };
}
PLAY['codes-6'] = (box, done) => {
  const inp = el('input', { id: 'c6msg', value: 'BANANA PANCAKES', maxlength: 60, autocomplete: 'off', spellcheck: 'false' }), figs = el('div', { class: 'vars' }), table = el('div', { class: 'huff' }), won = [false, false];
  const goals = [el('li', {}, 'Write a message of 12 or more characters, using at least 3 different ones, that averages under 1.8 bits.'), el('li', {}, 'Write a message with 8 different characters where the short codes save nothing.')];
  const upd = () => {
    const t = inp.value.toUpperCase(), h = huffman(t), k = Object.keys(h.f).length;
    figs.replaceChildren(...[['Fixed-length code', h.fixed + ' bits'], ['Average with short codes', h.avg.toFixed(2) + ' bits'], ['Entropy', h.H.toFixed(2) + ' bits'], ['Whole message', `${h.bits} bits, not ${h.fixed * t.length}`]].map(([a, b]) => el('div', {}, el('span', {}, a), el('b', {}, b))));
    table.replaceChildren(...Object.entries(h.f).sort((a, b) => b[1] - a[1]).map(([c, n]) => el('div', { class: 'barrow' }, el('span', {}, c === ' ' ? 'space' : c), el('div', {}, el('i', { style: `width:${n / t.length * 100}%` })), el('code', {}, h.code[c]))));
    if (t.length >= 12 && k >= 3 && h.avg < 1.8) won[0] = true;
    if (k === 8 && h.avg === h.fixed) won[1] = true;
    goals.forEach((g, i) => g.classList.toggle('ok', won[i]));
    if (won[0] && won[1]) done();
  };
  inp.addEventListener('input', upd);
  box.append(el('div', { class: 'fields' }, el('label', { for: 'c6msg' }, 'Your message'), inp), figs, el('p', { class: 'quiet' }, 'Each bar shows how common a character is. Its code is on the right.'), table, el('h3', {}, 'Two challenges'), el('ol', { class: 'goals' }, goals));
  upd();
};
if (typeof module !== 'undefined') module.exports = { clean, CORRIDORS, looks, greedy, optimum, score, shift, eanCheck, eanSum, huffman };
