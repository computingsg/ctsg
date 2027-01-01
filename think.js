// The interactive part of the Sorting, Networks and Rules activities. The helpers (el, btn, say, tell, rounds) are in play.js.
const inOrder = a => a.every((v, i) => !i || a[i - 1] <= v);
const mixed = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const S = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;

/* ---------- Sorting ---------- */

// Things in a row with a swap button between neighbours. size(item) is what must end up small to big.
const swapsNeeded = a => a.reduce((t, v, i) => t + a.slice(i + 1).filter(w => w < v).length, 0);
PLAY['sorting-1'] = (box, done) => {
  const kid = (k, n, h) => ({ v: h, n, draw: () => el('img', { src: `art/${k}-p.webp`, alt: '', style: `--h:${h}px` }) });
  const L = [
    { say: 'Put the friends in order, from the shortest to the tallest. Tap ⇄ to swap two who stand next to each other.', items: [kid('aisyah', 'Aisyah', 150), kid('robot', 'Robot', 80), kid('weiming', 'Wei Ming', 175), kid('chloe', 'Chloe', 125)] },
    { say: 'Now do six pencils, from the shortest to the longest. Can you use only 8 swaps?', items: [4, 2, 6, 1, 5, 3].map((v, i) => ({ v, n: ['Red', 'Blue', 'Green', 'Pink', 'Orange', 'Purple'][i], draw: () => el('i', { class: 'pencil', style: `height:${v * 22 + 26}px;--c:${['#e8432f', '#2f7be8', '#1f9a55', '#f078b4', '#f08a1d', '#8a5be0'][i]}` }) })) },
    { say: 'You cannot see inside these bags. Tap two bags to weigh them. Then put all four in order, from the lightest to the heaviest.', hidden: true, items: [[3, 'Red', '#e8432f'], [1, 'Blue', '#2f7be8'], [4, 'Green', '#1f9a55'], [2, 'Yellow', '#ffc93c']].map(([v, n, c]) => ({ v, n, draw: () => el('i', { class: 'sack', style: `--c:${c}` }) })) },
  ];
  rounds(box, ['Friends', 'Pencils', 'Secret bags'], (i, pane, won) => {
    const { say: words, hidden, items } = L[i], best = swapsNeeded(items.map(t => t.v)), out = say(), line = el('div', { class: 'lineup' + (i === 1 ? ' thin' : '') }), count = el('p', { class: 'quiet' });
    let a = [...items], n = 0, held = null, over = false;
    const weigh = t => {
      if (!held || held === t) { held = held ? null : t; draw(); return tell(out, held ? `${t.n} is on the scale. Tap another bag.` : ''); }
      tell(out, `${(held.v > t.v ? held : t).n} is heavier than ${(held.v > t.v ? t : held).n}.`); held = null; draw();
    };
    const check = () => {
      if (inOrder(a.map(t => t.v))) { over = true; tell(out, n === best ? `In order! You used ${S(n, 'swap')}. Nobody can do it with fewer.` : `In order! You used ${S(n, 'swap')}. It can be done with ${best}. Want to try again?`, 'good'); won(); }
      else if (hidden) { const k = a.findIndex((t, j) => j && a[j - 1].v > t.v); tell(out, `Not yet. Weigh ${a[k - 1].n} and ${a[k].n} again.`, 'try'); }
    };
    const draw = () => {
      line.replaceChildren(...a.flatMap((t, k) => [
        k ? btn('⇄', () => { if (over) return; [a[k - 1], a[k]] = [a[k], a[k - 1]]; n++; tell(out, ''); draw(); if (!hidden) check(); }, 'card swapper', { 'aria-label': `Swap ${a[k - 1].n} and ${t.n}`, disabled: over }) : null,
        hidden ? btn([t.draw(), el('b', {}, t.n)], () => weigh(t), 'who' + (held === t ? ' held' : ''), { 'aria-label': `Weigh ${t.n}` }) : el('div', { class: 'who' }, t.draw(), el('b', {}, t.n))]).filter(Boolean));
      count.textContent = `Swaps: ${n}`;
    };
    pane.append(el('p', {}, words), line, count, el('div', { class: 'row' }, hidden ? btn('Check', check) : '', btn('Start again', () => { a = [...items]; n = 0; held = null; over = false; tell(out, ''); draw(); }, 'btn alt')), out);
    draw();
  }, done);
};

const TICKETS = [47, 12, 35, 41, 17, 32, 15, 44];
const byDigit = (a, d) => [...Array(10).keys()].flatMap(k => a.filter(v => Math.floor(v / d) % 10 === k));
PLAY['sorting-2'] = (box, done) => {
  const ticket = v => el('span', { class: 'ticket' }, v), row = a => el('div', { class: 'tickets' }, a.map(ticket));
  // Drop each ticket of `list` into the tray for one digit, then call then(gathered list).
  const trays = (pane, list, d, then) => {
    const name = d === 10 ? 'tens' : 'ones', keys = d === 10 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6, 7], got = {}, out = say(), hand = el('div', { class: 'tickets' }), now = el('p', { class: 'big' }), wrap = el('div', { class: 'traybox' });
    let k = 0; keys.forEach(t => (got[t] = []));
    const draw = () => {
      now.textContent = k < list.length ? `Next ticket: ${list[k]}` : 'All in trays'; hand.replaceChildren(...list.slice(k).map((v, j) => { const t = ticket(v); if (!j) t.classList.add('now'); return t; }));
      wrap.replaceChildren(...keys.map(t => btn([el('b', {}, d === 10 ? t * 10 + 's' : 'ends in ' + t), el('span', { class: 'tickets' }, got[t].map(ticket))], () => {
        if (k >= list.length) return; const v = list[k], right = Math.floor(v / d) % 10;
        if (t !== right) return tell(out, `Look at the ${name} digit of ${v}.`, 'try');
        got[t].push(v); k++; tell(out, ''); draw(); if (k === list.length) then(byDigit(list, d), out);
      }, 'tray', { 'aria-label': `Tray ${d === 10 ? t * 10 + 's' : 'ends in ' + t}. ${got[t].length ? 'Holds ' + got[t].join(', ') : 'Empty'}` })));
    };
    pane.append(now, hand, wrap, out); draw();
  };
  rounds(box, ['Trays of ten', 'The ones-first trick', 'Break the trick'], (i, pane, won) => {
    if (i === 0) {
      pane.append(el('p', {}, 'Eight customers left their queue tickets in a mess. Tap the right tray for each ticket.'));
      trays(pane, TICKETS, 10, () => {
        const sorted = [...TICKETS].sort((a, b) => a - b), out = say(), line = el('div', { class: 'tickets' }), pool = el('div', { class: 'pad' }); let k = 0;
        const draw = () => { line.replaceChildren(...sorted.slice(0, k).map(ticket)); pool.replaceChildren(...byDigit(TICKETS, 10).filter(v => !sorted.slice(0, k).includes(v)).map(v => btn(v, () => {
          if (v !== sorted[k]) return tell(out, `Take from the smallest tray that still has tickets. Is there a smaller ticket than ${v}?`, 'try');
          k++; tell(out, ''); draw(); if (k === sorted.length) { tell(out, 'In order. The trays did most of the work, so you only compared a few tickets each time.', 'good'); won(); }
        }, 'card'))); };
        pane.append(el('p', {}, el('b', {}, 'Now call the customers. Tap the tickets from the smallest to the biggest.')), pool, line, out); draw();
      });
    } else if (i === 1) {
      const first = el('div'), second = el('div');
      pane.append(el('p', {}, 'This time, use the ones digit first. It looks strange, but wait and see.'), first, second);
      trays(first, TICKETS, 1, got => {
        second.append(el('p', {}, el('b', {}, 'Pick up the trays from left to right. The tickets now look like this. Use the tens trays next.')));
        trays(second, got, 10, (end, out) => { second.append(el('p', {}, 'Pick up the trays from left to right again:'), row(end)); tell(out, 'Sorted! You never asked which of two tickets was bigger.', 'good'); won(); });
      });
    } else {
      const out = say(), show = el('div');
      pane.append(el('p', {}, 'What if you use the tens trays first and the ones trays last? Guess, then run it.'), row(TICKETS), el('div', { class: 'row' }, btn('Run tens, then ones', () => {
        const a = byDigit(TICKETS, 10), b = byDigit(a, 1);
        show.replaceChildren(el('p', {}, 'After the tens trays:'), row(a), el('p', {}, 'After the ones trays:'), row(b), el('p', {}, el('b', {}, 'It is not in order. Which digit must be sorted last?')), el('div', { class: 'row' }, btn('The tens digit', () => { tell(out, 'Yes. The last trays decide the main order, so they must use the digit that matters most.', 'good'); won(); }, 'btn alt'), btn('The ones digit', () => tell(out, 'That is what we just did. Look: 41 came before 12.', 'try'), 'btn alt')));
      })), show, out);
    }
  }, done);
};

// Eight cats: every mix of hat, glasses and scarf. The computer always answers so that more cats are left.
const CATS = ['Mochi', 'Kopi', 'Teh', 'Milo', 'Ondeh', 'Pandan', 'Satay', 'Kaya'].map((n, i) => ({ n, hat: !!(i & 1), glasses: !!(i & 2), scarf: !!(i & 4) }));
const catSvg = c => `<svg viewBox="0 0 80 84" aria-hidden="true" stroke="#16213f" stroke-width="3" stroke-linejoin="round"><path d="M14 40 12 14l16 10a34 34 0 0 1 24 0l16-10-2 26a26 24 0 1 1-52 0z" fill="#ffb45e"/>${c.scarf ? '<path d="M18 60q22 14 44 0l3 11q-25 14-50 0z" fill="#17a398"/><path d="M50 69l4 14 10-4-5-14z" fill="#17a398"/>' : ''}<circle cx="30" cy="42" r="3" fill="#16213f"/><circle cx="50" cy="42" r="3" fill="#16213f"/><path d="M36 51q4 4 8 0" fill="none"/>${c.glasses ? '<g fill="#fff" fill-opacity=".45"><circle cx="29" cy="42" r="9"/><circle cx="51" cy="42" r="9"/></g><path d="M38 42h4"/>' : ''}${c.hat ? '<path d="M20 22q20-34 40 0z" fill="#e8432f"/><path d="M13 23h54" stroke-width="6"/>' : ''}</svg>`;
const unlucky = (left, test) => { const yes = left.filter(test), no = left.filter(x => !test(x)); return yes.length > no.length ? [true, yes] : [false, no]; };
const weighing = (C, L, R) => [['left', C.filter(x => L.includes(x))], ['right', C.filter(x => R.includes(x))], ['level', C.filter(x => !L.includes(x) && !R.includes(x))]].reduce((a, b) => (b[1].length > a[1].length ? b : a));
PLAY['sorting-3'] = (box, done) => rounds(box, ['Which cat?', 'Which number?', 'The light parcel'], (i, pane, won) => {
  const out = say(), left = el('p', { class: 'quiet' });
  if (i < 2) {
    const all = i ? [...Array(16)].map((_, k) => k + 1) : CATS, max = i ? 4 : 3, show = el('div', { class: i ? 'numgrid' : 'cats' }), log = el('ol', { class: 'plain' });
    let C = [...all], used = 0;
    const draw = () => { show.replaceChildren(...all.map(x => (i ? el('span', { class: C.includes(x) ? '' : 'gone' }, x) : el('figure', { class: C.includes(x) ? '' : 'gone', html: catSvg(x) + `<figcaption>${x.n}</figcaption>` })))); left.textContent = `${S(C.length, i ? 'number' : 'cat')} left. ${S(max - used, 'question')} left.`; };
    const ask = (q, test) => {
      if (used >= max || C.length === 1) return tell(out, 'Press Start again for another go.');
      const was = C.length, [ans, rest] = unlucky(C, test); used++; C = rest; log.append(el('li', {}, `${q} ${ans ? 'Yes.' : 'No.'}`)); draw();
      if (C.length === 1) { tell(out, `It is ${i ? C[0] : C[0].n}. ${S(used, 'question')} was enough, even with the worst luck, because each one cut the group in half.`.replace('questions was', 'questions were'), 'good'); won(); }
      else if (used === max) tell(out, `${C.length} are still left. Look for questions that split the group into two equal halves.`, 'try');
      else tell(out, `${ans ? 'Yes' : 'No'}. ${was - C.length} gone, ${C.length} left.`);
    };
    const again = btn('Start again', () => { C = [...all]; used = 0; log.replaceChildren(); tell(out, ''); draw(); }, 'btn alt');
    if (!i) pane.append(el('p', {}, 'One cat is hiding your key. Find it in 3 questions. The computer gives you the worst luck: it always keeps the bigger group.'), show, left, el('div', { class: 'pad' }, [['Does it wear a hat?', c => c.hat], ['Does it wear glasses?', c => c.glasses], ['Does it wear a scarf?', c => c.scarf], ['Is it Mochi?', c => c.n === 'Mochi'], ['Does it wear a hat and a scarf?', c => c.hat && c.scarf]].map(([q, t]) => btn(q, () => ask(q, t), 'card'))));
    else { const n = el('input', { type: 'number', id: 'so3n', min: 1, max: 15, value: 3 });
      pane.append(el('p', {}, 'Find a secret number from 1 to 16 in 4 questions. The computer still gives you the worst luck.'), show, left, el('form', { class: 'row', onsubmit: e => { e.preventDefault(); const v = parseInt(n.value, 10); if (!(v >= 1 && v <= 15)) return tell(out, 'Use a number from 1 to 15.', 'try'); ask(`Is it more than ${v}?`, x => x > v); } }, el('label', { for: 'so3n' }, 'Is it more than'), n, el('button', { class: 'btn' }, 'Ask')), el('div', { class: 'row' }, btn('Is it an even number?', () => ask('Is it even?', x => x % 2 === 0), 'card'), btn('Is it in the 5 times table?', () => ask('Is it in the 5 times table?', x => x % 5 === 0), 'card'))); }
    pane.append(log, el('div', { class: 'row' }, again), out); draw();
  } else {
    let C, used, put; const wrap = el('div', { class: 'parcels' }), pans = el('p', { class: 'big' }), log = el('ol', { class: 'plain' }), names = [...'ABCDEFGHI'];
    const side = s => names.filter(n => put[n] === s).join(' ') || 'empty';
    const draw = () => { wrap.replaceChildren(...names.map(n => btn([el('b', {}, n), el('small', {}, { '': 'on the table', left: 'left pan', right: 'right pan' }[put[n]])], () => { put[n] = { '': 'left', left: 'right', right: '' }[put[n]]; draw(); }, `parcel ${put[n]}` + (C.includes(n) ? '' : ' gone'), { 'aria-label': `Parcel ${n}, ${{ '': 'on the table', left: 'in the left pan', right: 'in the right pan' }[put[n]]}${C.includes(n) ? '' : ', cleared'}` }))); pans.textContent = `${side('left')}  ⚖  ${side('right')}`; left.textContent = `${S(2 - used, 'weighing')} left. ${S(C.length, 'parcel')} could still be the light one.`; };
    const fresh = () => { C = [...names]; used = 0; put = Object.fromEntries(names.map(n => [n, ''])); log.replaceChildren(); tell(out, ''); draw(); };
    pane.append(el('p', {}, 'Nine parcels look the same, but one is lighter. Find it with only 2 weighings. Tap a parcel to move it: left pan, right pan, table. The luck is still bad!'), wrap, pans, left, el('div', { class: 'row' }, btn('Weigh', () => {
      const L = names.filter(n => put[n] === 'left'), R = names.filter(n => put[n] === 'right');
      if (used === 2 || C.length === 1) return tell(out, 'Press Start again for another go.');
      if (!L.length || L.length !== R.length) return tell(out, 'Put the same number of parcels in each pan. If the numbers differ, the scale tells you nothing useful.', 'try');
      const [res, rest] = weighing(C, L, R); used++; C = rest; const words = res === 'level' ? 'The pans are level.' : `The ${res} pan is lighter.`; log.append(el('li', {}, words)); names.forEach(n => (put[n] = '')); draw();
      if (C.length === 1) { tell(out, `${words} It must be parcel ${C[0]}. A scale has three answers, so each weighing can cut the group to a third.`, 'good'); won(); }
      else tell(out, used === 2 ? `${words} ${C.length} parcels are still possible. How could you split nine into three equal groups?` : `${words} ${C.length} parcels are left.`, used === 2 ? 'try' : '');
    }), btn('Start again', fresh, 'btn alt')), log, out); fresh();
  }
}, done);

// Sorting methods that count their comparisons.
const COUNT = {
  selection: n => n * (n - 1) / 2,
  insertion: a => { const b = [...a]; let c = 0; for (let i = 1; i < b.length; i++) for (let j = i; j > 0; j--) { c++; if (b[j - 1] <= b[j]) break; [b[j - 1], b[j]] = [b[j], b[j - 1]]; } return c; },
  merge: a => { let c = 0; const go = x => { if (x.length < 2) return x; const m = x.length >> 1, l = go(x.slice(0, m)), r = go(x.slice(m)), o = []; let i = 0, j = 0; while (i < l.length && j < r.length) { c++; o.push(l[i] <= r[j] ? l[i++] : r[j++]); } return o.concat(l.slice(i), r.slice(j)); }; go(a); return c; },
};
const nearly = n => { const a = [...Array(n).keys()]; for (let k = 5; k < n - 1; k += 20) [a[k], a[k + 1]] = [a[k + 1], a[k]]; return a; };
const countBars = rows => { const top = Math.max(...rows.map(r => r[1])); return el('div', { class: 'bars' }, rows.map(([t, v]) => el('div', { class: 'barrow' }, el('span', {}, t), el('div', {}, el('i', { style: `width:${v / top * 100}%` })), el('b', {}, v.toLocaleString())))); };
PLAY['sorting-4'] = (box, done) => rounds(box, ['Merge by hand', 'The race', 'The upset'], (i, pane, won) => {
  const out = say();
  if (i === 0) {
    const P = [[3, 8, 12, 20], [5, 6, 15, 18]]; let a, b, got, c;
    const piles = el('div', { class: 'pairbox' }), res = el('div', { class: 'tickets' }), cnt = el('p', { class: 'quiet' });
    const take = k => {
      if (!a.length || !b.length) return; const [x, y] = [a[0], b[0]]; if ((k ? y : x) > (k ? x : y)) return tell(out, `${k ? x : y} is smaller, so it goes first.`, 'try');
      c++; got.push((k ? b : a).shift()); tell(out, '');
      if (!a.length || !b.length) { const rest = a.length + b.length; got.push(...a, ...b); a = []; b = []; draw(); tell(out, `Merged with ${c} comparisons. When one pile ran out, the last ${rest > 1 ? rest + ' cards' : 'card'} followed without any.`, 'good'); won(); } else draw();
    };
    const draw = () => { piles.replaceChildren(...[a, b].map((p, k) => el('div', {}, el('b', {}, k ? 'Pile 2' : 'Pile 1'), el('div', { class: 'tickets' }, p.length ? p.map((v, j) => (j ? el('span', { class: 'ticket' }, v) : btn(v, () => take(k), 'card small'))) : el('span', { class: 'quiet' }, 'empty'))))); res.replaceChildren(...got.map(v => el('span', { class: 'ticket' }, v))); cnt.textContent = `Comparisons: ${c}`; };
    const fresh = () => { [a, b] = P.map(p => [...p]); got = []; c = 0; tell(out, ''); draw(); };
    pane.append(el('p', {}, 'Each pile is already sorted. Compare the two front cards and tap the smaller one. Merge sort does this again and again, starting with piles of one card.'), piles, el('p', {}, el('b', {}, 'Merged pile')), res, cnt, el('div', { class: 'row' }, btn('Start again', fresh, 'btn alt')), out); fresh();
  } else if (i === 1) {
    const ns = [10, 100, 1000, 5000], seen = new Set(), res = el('div'), inp = el('input', { id: 'so4x', inputmode: 'numeric', size: 5, autocomplete: 'off' });
    pane.append(el('p', {}, 'Selection sort looks through every card left to find the smallest, then does it again. Race it against merge sort on shuffled cards. The bars count comparisons.'), el('div', { class: 'pad' }, ns.map(n => btn(`${n.toLocaleString()} cards`, () => { seen.add(n); res.replaceChildren(el('p', {}, el('b', {}, `${n.toLocaleString()} cards`)), countBars([['Selection', COUNT.selection(n)], ['Merge', COUNT.merge(mixed([...Array(n).keys()]))]])); }, 'card'))), res, el('form', { class: 'row', onsubmit: e => { e.preventDefault(); if (seen.size < 2) return tell(out, 'Race at least two sizes first.', 'try'); const v = +inp.value.replace(/,/g, ''); if (v >= 95 && v <= 105) { tell(out, 'Yes. 10 times the cards means about 10 × 10 = 100 times the work for selection sort. Merge sort needs only about 16 times as much.', 'good'); won(); } else tell(out, 'Compare 100 cards with 1,000 cards. Divide the two selection sort counts.', 'try'); } }, el('label', { for: 'so4x' }, 'With 10 times as many cards, selection sort does about how many times the work?'), inp, el('button', { class: 'btn' }, 'Check')), out);
  } else {
    const N = 200, lists = { 'Shuffled cards': () => mixed([...Array(N).keys()]), 'Cards in reverse order': () => [...Array(N).keys()].reverse(), 'Nearly sorted: a few neighbours swapped': () => nearly(N) }, res = el('div');
    pane.append(el('p', {}, 'Insertion sort takes one card at a time and slides it back to its place, as you do with a hand of cards. Which list of 200 cards lets it beat merge sort? Decide, then test.'), el('div', { class: 'pad' }, Object.entries(lists).map(([t, f]) => btn(t, () => { const a = f(), x = COUNT.insertion(a), y = COUNT.merge(a); res.replaceChildren(el('p', {}, el('b', {}, t)), countBars([['Insertion', x], ['Merge', y]])); if (x < y) { tell(out, 'Insertion sort wins. Each card is already close to its place, so it hardly moves. The best method depends on the data.', 'good'); won(); } else tell(out, 'Merge sort wins on this list. What kind of list would leave insertion sort with little to do?', 'try'); }, 'card'))), res, out);
  }
}, done);

// A small table to question, with the matching SQL. The unbooked sessions at 17 and 18 show a wrong test at the edge, and no other column picks the same rooms.
const AIRCON = [['Lab 1', 3, 9, 4, 'yes'], ['Room 2A', 2, 19, 6, 'no'], ['Hall', 1, 18, 9, 'yes'], ['Room 3C', 3, 20, 5, 'no'], ['Library', 2, 14, 7, 'yes'], ['Room 3A', 3, 11, 3, 'yes'], ['Music room', 4, 19, 8, 'no'], ['Room 4B', 4, 17, 4, 'no'], ['Lab 2', 3, 18, 4, 'yes'], ['Dance studio', 1, 18, 10, 'no'], ['Art room', 4, 10, 6, 'yes'], ['Room 2C', 2, 21, 3, 'no']].map(([room, level, hour, units, booked]) => ({ room, level, hour, units, booked }));
const OPS = { '=': (a, b) => a === b, '>': (a, b) => a > b, '>=': (a, b) => a >= b, '<': (a, b) => a < b };
const query = ({ where = [], sort = '', desc = false }) => { const r = AIRCON.filter(t => where.every(([c, o, v]) => OPS[o](t[c], v))); if (sort) r.sort((a, b) => (a[sort] > b[sort] ? 1 : a[sort] < b[sort] ? -1 : 0) * (desc ? -1 : 1)); return r; };
PLAY['sorting-5'] = (box, done) => {
  const Q = [
    { ask: 'Case 1. A technician is going to level 3. Show only the rooms on level 3.', want: { where: [['level', '=', 3]] }, good: 'Four rooms. One condition was enough.', hint: 'You need one condition: which column holds the level?' },
    { ask: 'Case 2. From 6 pm, the air-con was on in some rooms that nobody had booked. Flag them for a check: show every unbooked room from hour 18 onwards.', want: { where: [['hour', '>=', 18], ['booked', '=', 'no']] }, good: 'Five rooms are flagged for a check. Both conditions must be true, so you joined them with AND. A room with no booking may still have people in it, so ask before you call it waste.', hint: 'You need two conditions: one on hour and one on booked. Does hour 18 itself count?' },
    { ask: 'Case 3. Which unbooked room used the most units? Show all the unbooked rooms in order, from the most units to the fewest.', want: { where: [['booked', '=', 'no']] }, order: true, good: 'The Dance studio comes first, with 10 units, so check it first. Sorting put the answer in the first row.', hint: 'Filter on booked first. Then sort by units, with the biggest first.' },
  ];
  rounds(box, ['Case 1', 'Case 2', 'Case 3'], (i, pane, won) => {
    const c = Q[i], out = say(), id = k => 'so5' + k, sel = (k, label, opts) => el('select', { id: id(k), 'aria-label': label, onchange: () => draw() }, opts.map(([v, t]) => el('option', { value: v }, t)));
    const cols = ['level', 'hour', 'units', 'booked'], f = [0, 1].map(k => ({ col: sel('c' + k, `Condition ${k + 1}: column`, [['', 'no condition'], ...cols.map(x => [x, x])]), op: sel('o' + k, `Condition ${k + 1}: test`, Object.keys(OPS).map(o => [o, o])), val: el('input', { id: id('v' + k), size: 5, autocomplete: 'off', 'aria-label': `Condition ${k + 1}: value`, oninput: () => draw() }) }));
    const sort = sel('s', 'Sort by', [['', 'no sorting'], ...cols.slice(0, 3).map(x => [x, x])]), dir = sel('d', 'Order', [['', 'smallest first'], ['1', 'biggest first']]), sql = el('pre', {}), tbl = el('div', { class: 'scroll' });
    const read = () => ({ where: f.filter(x => x.col.value).map(x => { const t = x.val.value.trim().toLowerCase(); return [x.col.value, x.op.value, x.col.value === 'booked' ? t : t === '' ? NaN : +t]; }), sort: sort.value, desc: !!dir.value });
    const table = rows => el('table', { class: 'data' }, el('thead', {}, el('tr', {}, ['room', ...cols].map(h => el('th', { scope: 'col' }, h)))), el('tbody', {}, rows.length ? rows.map(r => el('tr', {}, ['room', ...cols].map(h => el('td', {}, r[h])))) : el('tr', {}, el('td', { colspan: 5 }, 'No rows fit.'))));
    const draw = () => { const q = read(); sql.textContent = 'SELECT * FROM aircon' + q.where.map(([a, b, v], k) => `\n${k ? 'AND' : 'WHERE'} ${a} ${b} ${a === 'booked' ? `'${v}'` : Number.isNaN(v) ? '…' : v}`).join('') + (q.sort ? `\nORDER BY ${q.sort}${q.desc ? ' DESC' : ''}` : '') + ';'; tbl.replaceChildren(table(query(q))); tell(out, ''); };
    pane.append(el('p', {}, el('b', {}, c.ask)), el('div', { class: 'program wide' }, f.map((x, k) => el('div', { class: 'row' }, el('span', {}, k ? 'and' : 'Show rows where'), x.col, x.op, x.val)), el('div', { class: 'row' }, el('span', {}, 'Sort by'), sort, dir)), el('p', { class: 'quiet' }, 'The same question in SQL, the language most databases use:'), sql, tbl, el('div', { class: 'row' }, btn('Check my answer', () => {
      // The reply names one row that should not be there, or one that is missing, so that it is about this attempt.
      const q = read(), got = query(q), want = query(c.want), about = r => `${r.room} (level ${r.level}, hour ${r.hour}, ${r.booked === 'yes' ? 'booked' : 'not booked'})`, extra = got.find(r => !want.includes(r)), missing = want.find(r => !got.includes(r)), no = t => tell(out, t, 'try');
      if (q.where.some(([, , v]) => v === '' || Number.isNaN(v))) return no('Type a value for each condition.');
      if (q.where.some(([a, , v]) => a === 'booked' && !['yes', 'no'].includes(v))) return no('The booked column holds yes or no.');
      if (q.where.length < c.want.where.length) return no(`You have ${S(got.length, 'row')}. ${c.hint}`);
      if (extra) return no(`Look at ${about(extra)}. Does it answer the question?`);
      if (missing) return no(`${about(missing)} is not in your table. Should it be?`);
      if (c.order && got.some((r, k) => k && r.units > got[k - 1].units)) return no('These are the right rooms. ' + (q.sort === 'units' ? 'The fewest units are at the top. Turn the order round.' : q.sort ? `They are sorted by ${q.sort}. Which column holds the power that each room used?` : 'Now sort them, with the most units at the top.'));
      tell(out, c.good, 'good'); won();
    })), out);
    draw();
  }, done);
};

/* ---------- Networks ---------- */

// N: { id: [x, y, name, emoji] } on a 100 by 64 board. E: [from, to, cost]. Places and links can both be buttons.
function network(N, E, { place, link, unit = '' } = {}) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), wrap = el('div', { class: 'net' }), lines = [], links = [], places = {};
  svg.setAttribute('viewBox', '0 0 100 64'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true'); wrap.append(svg);
  E.forEach(([a, b, w], k) => {
    const l = document.createElementNS(NS, 'line'); [['x1', N[a][0]], ['y1', N[a][1]], ['x2', N[b][0]], ['y2', N[b][1]]].forEach(([t, v]) => l.setAttribute(t, v)); svg.append(l); lines.push(l);
    if (w == null && !link) return;
    const at = `left:${(N[a][0] + N[b][0]) / 2}%;top:${(N[a][1] + N[b][1]) / 2 / .64}%`, text = w == null ? '✂' : unit === '$' ? '$' + w : w;
    const t = link ? btn(text, () => link(k), 'tag', { style: at, 'aria-pressed': 'false', 'aria-label': `Link ${N[a][2]} to ${N[b][2]}${w == null ? '' : ', ' + (unit === '$' ? '$' + w : w + ' ' + unit)}` }) : el('span', { class: 'tag', style: at }, text);
    wrap.append(t); links[k] = t;
  });
  for (const [id, [x, y, name, icon]] of Object.entries(N)) { const kids = [el('i', { 'aria-hidden': 'true' }, icon), el('b', {}, name), el('small', {})], at = { style: `left:${x}%;top:${y / .64}%` }; places[id] = place ? btn(kids, () => place(id), 'place', at) : el('div', { class: 'place', ...at }, kids); wrap.append(places[id]); }
  return { wrap, line: (k, c) => { lines[k].setAttribute('class', c); links[k]?.classList.toggle('on', c.includes('on')); if (link) links[k].setAttribute('aria-pressed', String(c.includes('on'))); }, mark: (id, c, note = '') => { places[id].className = 'place ' + c; places[id].lastChild.textContent = note; } };
}
const joined = (E, a, b) => E.findIndex(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
// Shortest distance from one place to every other. Links without a cost count as 1.
const distances = (N, E, from) => { const d = Object.fromEntries(Object.keys(N).map(n => [n, Infinity])), left = new Set(Object.keys(N)); d[from] = 0; while (left.size) { const u = [...left].reduce((a, b) => (d[b] < d[a] ? b : a)); left.delete(u); E.forEach(([a, b, w = 1]) => { for (const [p, q] of [[a, b], [b, a]]) if (p === u && d[u] + w < d[q]) d[q] = d[u] + w; }); } return d; };
const pieces = (ids, E) => { const g = Object.fromEntries(ids.map(i => [i, i])), f = x => (g[x] === x ? x : f(g[x])); E.forEach(([a, b]) => (g[f(a)] = f(b))); return new Set(ids.map(f)).size; };

// Walk from place to place. R: { N, E, from, to, via, words, unit, best, win(cost) }.
function walk(pane, won, R) {
  const { N, E, from, to, via } = R, out = say(), info = el('p', { class: 'big' }); let trip;
  const cost = () => trip.slice(1).reduce((t, p, i) => t + (E[joined(E, trip[i], p)][2] ?? 1), 0), here = () => trip.at(-1);
  const g = network(N, E, { unit: R.unit, place: id => {
    if (id === here()) return; if (joined(E, here(), id) < 0) return tell(out, `No ${R.path || 'path'} goes straight from ${N[here()][2]} to ${N[id][2]}. Follow a line.`, 'try');
    trip.push(id); tell(out, ''); draw();
    if (id !== to) return;
    if (via && !trip.includes(via)) return tell(out, `You are there, but you missed ${N[via][2]}. Undo, or start again.`, 'try');
    if (cost() <= R.best) { tell(out, R.good(cost()), 'good'); won(); } else tell(out, R.more(cost()), 'try');
  } });
  const draw = () => { E.forEach((e, k) => g.line(k, trip.some((p, i) => i && joined([e], trip[i - 1], p) === 0) ? 'on' : '')); Object.keys(N).forEach(id => g.mark(id, id === here() ? 'now' : trip.includes(id) ? 'seen' : id === to ? 'end' : '')); info.textContent = R.count(cost()); };
  const fresh = () => { trip = [from]; tell(out, ''); draw(); };
  pane.append(el('p', {}, R.words), g.wrap, info, el('div', { class: 'row' }, btn('Undo', () => { if (trip.length > 1) trip.pop(); tell(out, ''); draw(); }, 'btn alt'), btn('Start again', fresh, 'btn alt')), out); fresh();
}
const ESTATE = { h: [10, 34, 'Home', '🏠'], s: [30, 12, 'Shop', '🏪'], p: [32, 54, 'Park', '🌳'], l: [53, 34, 'Library', '📚'], f: [70, 10, 'Food', '🍜'], c: [68, 55, 'Chloe', '👧'], x: [90, 33, 'School', '🏫'] };
const WAYS = [
  [['h', 's'], ['h', 'p'], ['s', 'f'], ['p', 'l'], ['p', 'c'], ['l', 'f'], ['f', 'x'], ['c', 'x']],
  [['h', 's'], ['h', 'p'], ['s', 'l'], ['p', 'l'], ['p', 'c'], ['s', 'f'], ['l', 'x'], ['f', 'x'], ['c', 'l']],
  [['h', 's'], ['h', 'p'], ['s', 'f'], ['s', 'l'], ['p', 'l'], ['l', 'f'], ['l', 'c'], ['f', 'x'], ['c', 'x']],
];
PLAY['networks-1'] = (box, done) => rounds(box, ['Go to school', 'Path closed', 'Fetch Chloe'], (i, pane, won) => {
  const E = i === 1 ? WAYS[1].filter(e => e.join() !== 'l,x') : WAYS[i], best = i === 0 ? 99 : i === 2 ? distances(ESTATE, E, 'h').c + distances(ESTATE, E, 'c').x : distances(ESTATE, E, 'h').x;
  walk(pane, won, { N: ESTATE, E, from: 'h', to: 'x', via: i === 2 && 'c', best,
    words: ['Help Arjun to walk from home to school. Tap the next place. You can only follow the lines.', 'The path from the library to school is closed today. Find a way that uses only 3 paths.', 'Fetch Chloe first, then go to school together. Use as few paths as you can.'][i],
    count: c => `Paths used: ${c}`, good: c => [`You are at school! You used ${S(c, 'path')}. Is there another way?`, `Yes! ${c} paths is the shortest way today.`, `You both made it in ${c} paths. Nobody can do it with fewer.`][i], more: c => `You are at school with ${c} paths. A shorter way uses ${best}.` });
}, done);

const ROADS = [
  { N: { a: [14, 12, 'A', '📮'], b: [14, 52, 'B', '📮'], c: [50, 32, 'C', '📮'], d: [86, 12, 'D', '📮'], e: [86, 52, 'E', '📮'] }, E: [['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd'], ['d', 'e'], ['e', 'c']], ok: true, words: 'Walk along every street once, and never twice. Tap a corner to start, then tap the next corner.' },
  { N: { a: [50, 8, 'A', '📮'], b: [24, 28, 'B', '📮'], c: [76, 28, 'C', '📮'], d: [24, 56, 'D', '📮'], e: [76, 56, 'E', '📮'] }, E: [['a', 'b'], ['a', 'c'], ['b', 'c'], ['b', 'd'], ['c', 'e'], ['d', 'e'], ['b', 'e']], ok: true, words: 'Not every corner works as a start here. Where should Wei Ming begin?' },
  { N: { a: [50, 8, 'A', '📮'], b: [16, 56, 'B', '📮'], c: [84, 56, 'C', '📮'], d: [50, 38, 'D', '📮'] }, E: [['a', 'b'], ['b', 'c'], ['c', 'a'], ['a', 'd'], ['b', 'd'], ['c', 'd']], ok: false, words: 'Try this one. If you think nobody can do it, say so, and be ready to explain why.' },
];
const oddCorners = R => Object.keys(R.N).filter(n => R.E.filter(e => e.includes(n)).length % 2);
PLAY['networks-2'] = (box, done) => rounds(box, ['Estate 1', 'Estate 2', 'Estate 3'], (i, pane, won) => {
  const R = ROADS[i], out = say(), info = el('p', { class: 'big' }), more = el('div'); let at, used;
  const g = network(R.N, R.E, { place: id => {
    if (!at) { at = id; tell(out, ''); return draw(); } if (at === id) return;
    const k = joined(R.E, at, id); if (k < 0) return tell(out, 'No street joins those two corners.', 'try'); if (used.has(k)) return tell(out, 'You have already walked along that street.', 'try');
    used.add(k); at = id; tell(out, ''); draw();
    if (used.size === R.E.length) { tell(out, i ? `Every street once! The corners with an odd number of streets are ${oddCorners(R).map(n => n.toUpperCase()).join(' and ')}. One is the start and the other is the end.` : 'Every street once! Here you could start at any corner, because each one has an even number of streets.', 'good'); won(); }
    else if (!R.E.some((e, j) => !used.has(j) && e.includes(at))) tell(out, `Stuck at corner ${at.toUpperCase()} with ${S(R.E.length - used.size, 'street')} left. Try a different start or a different turn.`, 'try');
  } });
  const draw = () => { R.E.forEach((_, k) => g.line(k, used.has(k) ? 'on' : '')); Object.keys(R.N).forEach(id => g.mark(id, id === at ? 'now' : '')); info.textContent = `Streets walked: ${used.size} of ${R.E.length}`; };
  const fresh = () => { at = null; used = new Set(); tell(out, ''); more.replaceChildren(); draw(); };
  pane.append(el('p', {}, R.words), g.wrap, info, el('div', { class: 'row' }, btn('Start again', fresh, 'btn alt'), i ? btn('Nobody can do it', () => {
    if (R.ok) return tell(out, 'It can be done. Count the streets at each corner. Start where the number is odd.', 'try');
    const n = el('input', { id: 'n2odd', inputmode: 'numeric', size: 4, autocomplete: 'off' }); tell(out, 'You may be right. Now give a reason.');
    more.replaceChildren(el('form', { class: 'row', onsubmit: e => { e.preventDefault(); if (+n.value === 4) { tell(out, 'That is why. Each time you pass through a corner, you use 2 streets. Only the start and the end can have an odd number, so 4 odd corners are too many.', 'good'); won(); } else tell(out, 'Count the streets that meet at A, B, C and D, one corner at a time.', 'try'); } }, el('label', { for: 'n2odd' }, 'How many corners have an odd number of streets?'), n, el('button', { class: 'btn' }, 'Check')));
  }, 'btn alt') : ''), more, out); fresh();
}, done);

// The cheapest set of links that joins every place.
const cheapest = (N, E) => { const ids = Object.keys(N), got = []; [...E].sort((a, b) => a[2] - b[2]).forEach(e => { if (pieces(ids, [...got, e]) < pieces(ids, got)) got.push(e); }); return got.reduce((t, e) => t + e[2], 0); };
const BLOCKS = [
  { N: { a: [14, 16, 'Block 1', '🏢'], b: [50, 9, 'Block 2', '🏢'], c: [86, 18, 'Block 3', '🏢'], d: [28, 54, 'Block 4', '🏢'], e: [72, 54, 'Block 5', '🏢'] }, E: [['a', 'b', 4], ['b', 'c', 6], ['a', 'd', 3], ['b', 'd', 5], ['b', 'e', 7], ['c', 'e', 2], ['d', 'e', 8]], words: 'Join all five blocks with sheltered walkways so that nobody gets wet. Prices are in thousands of dollars. Spend as little as you can.' },
  { N: { a: [10, 32, 'Block 1', '🏢'], b: [32, 9, 'MRT', '🚇'], c: [34, 55, 'Block 2', '🏢'], d: [55, 31, 'Market', '🧺'], e: [74, 9, 'Clinic', '🏥'], f: [76, 55, 'Block 3', '🏢'], g: [92, 32, 'School', '🏫'] }, E: [['a', 'b', 7], ['a', 'c', 5], ['b', 'c', 8], ['b', 'd', 6], ['c', 'd', 9], ['b', 'e', 11], ['d', 'e', 4], ['d', 'f', 3], ['c', 'f', 12], ['e', 'g', 10], ['f', 'g', 8]], words: 'Seven places this time. Try a rule: always look at the cheapest link next. Take it, unless it makes a loop.' },
  { N: { a: [12, 14, 'Block 1', '🏢'], b: [50, 9, 'Block 2', '🏢'], c: [88, 14, 'Block 3', '🏢'], d: [12, 52, 'Block 4', '🏢'], e: [50, 45, 'Hub', '🏬'], f: [88, 52, 'Block 5', '🏢'] }, E: [['a', 'b', 3], ['b', 'c', 9], ['a', 'd', 6], ['a', 'e', 7], ['b', 'e', 4], ['c', 'e', 5], ['c', 'f', 2], ['d', 'e', 8], ['e', 'f', 6]], words: 'A helper made this plan. It joins everything, but it costs too much. Take out one link and see if a cheaper one can do its job.' },
];
PLAY['networks-3'] = (box, done) => rounds(box, ['Five blocks', 'Seven places', 'Fix the plan'], (i, pane, won) => {
  const R = BLOCKS[i], ids = Object.keys(R.N), out = say(), info = el('p', { class: 'big' }), start = i === 2 ? [0, 1, 2, 4, 6] : []; let on = new Set(start);
  const g = network(R.N, R.E, { unit: '$', link: k => { on.has(k) ? on.delete(k) : on.add(k); tell(out, ''); draw(); } }), now = () => [...on].map(k => R.E[k]), sum = () => now().reduce((t, e) => t + e[2], 0);
  const draw = () => { R.E.forEach((_, k) => g.line(k, on.has(k) ? 'on' : '')); ids.forEach(id => g.mark(id, now().some(e => e.includes(id)) ? 'seen' : '')); info.textContent = `${S(on.size, 'link')}. Cost: $${sum()},000`.replace('$0,000', '$0'); };
  pane.append(el('p', {}, R.words), el('p', { class: 'quiet' }, 'Tap a price to add the link or take it out.'), g.wrap, info, el('div', { class: 'row' }, btn('Check my plan', () => {
    const p = pieces(ids, now()), best = cheapest(R.N, R.E);
    if (p > 1) return tell(out, `Not everything is joined yet. You have ${p} separate groups.`, 'try');
    if (on.size >= ids.length) return tell(out, 'Everything is joined, but there is a loop. Take one link out of the loop and it still works.', 'try');
    if (sum() === best) { tell(out, `$${best},000 is the cheapest plan. ${ids.length} places need exactly ${ids.length - 1} links.`, 'good'); won(); } else tell(out, `It works and has no loop, but it costs $${sum() - best},000 too much. Is there an unused link that is cheaper than one you chose?`, 'try');
  }), btn('Start again', () => { on = new Set(start); tell(out, ''); draw(); }, 'btn alt')), out); draw();
}, done);

const TRAINS = {
  N: { h: [12, 34, 'Harbour', '⚓'], g: [30, 11, 'Garden', '🌺'], m: [30, 55, 'Market', '🧺'], c: [52, 33, 'Central', '🚉'], t: [72, 10, 'Temple', '🛕'], b: [72, 55, 'Beach', '🏖️'], z: [91, 33, 'Zoo', '🐘'] },
  E: [['h', 'g', 4], ['h', 'm', 3], ['h', 'c', 12], ['g', 'c', 6], ['m', 'c', 8], ['g', 't', 13], ['m', 'b', 14], ['c', 't', 5], ['c', 'b', 4], ['t', 'z', 3], ['c', 'z', 11], ['b', 'z', 6]],
};
PLAY['networks-4'] = (box, done) => rounds(box, ['Find it yourself', 'Find it like a machine', 'Signal fault'], (i, pane, won) => {
  if (i !== 1) {
    const E = TRAINS.E.map(e => (i && e.join().startsWith('c,t') ? ['c', 't', 11] : e)), best = distances(TRAINS.N, E, 'h').z;
    return walk(pane, won, { N: TRAINS.N, E, from: 'h', to: 'z', best, unit: 'minutes', path: 'line', words: i ? 'A signal fault makes Central to Temple take 11 minutes, not 5. Which way is quickest now?' : 'Priya wants the quickest ride from Harbour to the Zoo. The numbers are minutes. Tap the next station. This is a made-up map.',
      count: c => `Time so far: ${c} minutes`, good: c => (i ? `${c} minutes through Beach. Only one number changed, and the best route moved.` : `${c} minutes is the quickest. It has more stops than the direct line through Central.`), more: c => `${c} minutes. A quicker way takes ${best}. Fewer stops does not always mean less time.` });
  }
  const { N, E } = TRAINS, best = distances(N, E, 'h'), out = say(), info = el('p', { class: 'quiet' }); let d, fixed;
  const open = () => Object.keys(N).filter(n => !fixed.includes(n) && d[n] < Infinity);
  const settle = id => { fixed.push(id); E.forEach(([a, b, w]) => { for (const [p, q] of [[a, b], [b, a]]) if (p === id && !fixed.includes(q)) d[q] = Math.min(d[q], d[id] + w); }); };
  const g = network(N, E, { unit: 'minutes', place: id => {
    if (fixed.includes(id)) return tell(out, `${N[id][2]} is already locked at ${d[id]} minutes.`); if (d[id] === Infinity) return tell(out, `You have no time for ${N[id][2]} yet. Lock a station next to it first.`, 'try');
    const m = Math.min(...open().map(n => d[n])); if (d[id] > m) return tell(out, `${N[id][2]} shows ${d[id]}, but another open station shows less. A shorter way to ${N[id][2]} could still turn up.`, 'try');
    settle(id); draw(); if (fixed.length === Object.keys(N).length) { tell(out, `All locked. The Zoo takes ${best.z} minutes, and you also know the quickest time to every other station.`, 'good'); won(); } else tell(out, `${N[id][2]} is locked at ${d[id]}. Its neighbours have new times.`);
  } });
  const draw = () => { Object.keys(N).forEach(n => g.mark(n, fixed.includes(n) ? 'seen' : d[n] < Infinity ? 'now' : '', d[n] < Infinity ? `${d[n]} min` : '?')); info.textContent = `Locked: ${fixed.map(n => N[n][2]).join(', ')}`; };
  const fresh = () => { d = Object.fromEntries(Object.keys(N).map(n => [n, Infinity])); d.h = 0; fixed = []; settle('h'); tell(out, ''); draw(); };
  pane.append(el('p', {}, 'A map app cannot see the whole picture. It uses a rule: of the stations with a time, lock the one with the smallest time. Then update its neighbours. Tap the station to lock next.'), g.wrap, info, el('div', { class: 'row' }, btn('Start again', fresh, 'btn alt')), out, el('details', {}, el('summary', {}, 'See this rule in Python'), el('pre', {}, 'time = {start: 0}\nlocked = set()\nwhile len(locked) < len(stations):\n    here = min((s for s in time if s not in locked), key=time.get)\n    locked.add(here)\n    for there, minutes in links[here]:\n        if time[here] + minutes < time.get(there, float("inf")):\n            time[there] = time[here] + minutes'))); fresh();
}, done);

const NET = { N: { a: [9, 33, 'You', '📱'], b: [36, 11, 'Router 1', '📡'], c: [36, 55, 'Router 2', '📡'], d: [66, 11, 'Router 3', '📡'], e: [66, 55, 'Router 4', '📡'], f: [91, 33, 'Friend', '💻'] }, E: [['a', 'b'], ['a', 'c'], ['b', 'c'], ['b', 'd'], ['c', 'e'], ['d', 'e'], ['d', 'f'], ['e', 'f']] };
const carry = (hop, down) => { const trip = ['a']; let at = 'a'; while (at !== 'f') { const to = hop[at]; if (!to) return { trip, why: 'none' }; if (down.has(joined(NET.E, at, to))) return { trip, why: 'down', to }; if (trip.includes(to)) return { trip: [...trip, to], why: 'loop' }; trip.push(to); at = to; } return { trip, why: '' }; };
PLAY['networks-5'] = (box, done) => rounds(box, ['Put it together', 'Lost packets', 'Pass it on'], (i, pane, won) => {
  const out = say();
  if (i === 0) {
    const words = ['CCA is ', 'cancelled', ' today. ', 'Meet at ', 'the canteen', ' at 3 pm.'], came = [4, 1, 6, 2, 4, 5, 3]; let got, left;
    const pool = el('div', { class: 'pad' }), line = el('p', { class: 'cipher' });
    const draw = () => { pool.replaceChildren(...left.map((n, k) => btn(`#${n}  ${words[n - 1].trim()}`, () => {
      if (got.includes(n)) { left.splice(k, 1); draw(); tell(out, `Packet ${n} came twice, so the copy is thrown away.`); return end(); }
      if (n !== got.length + 1) return tell(out, `You need packet ${got.length + 1} next.`, 'try'); got.push(n); left.splice(k, 1); tell(out, ''); draw(); end();
    }, 'card'))); line.textContent = got.map(n => words[n - 1]).join('') || 'The message goes here.'; };
    const end = () => { if (got.length === 6 && !left.length) { tell(out, 'The message is whole again. The numbers fixed the order and gave away the copy.', 'good'); won(); } else if (got.length === 6) tell(out, 'The message is whole, but one packet is left over. What should happen to it?', 'try'); };
    const fresh = () => { got = []; left = [...came]; tell(out, ''); draw(); };
    pane.append(el('p', {}, 'Your friend’s message was cut into 6 numbered packets. They took different routes, so they arrived out of order. Tap them in the right order.'), pool, line, el('div', { class: 'row' }, btn('Start again', fresh, 'btn alt')), out); fresh();
  } else if (i === 1) {
    let have, ask, sent, turn; const grid = el('div', { class: 'parcels' }), info = el('p', { class: 'big' }), all = [1, 2, 3, 4, 5, 6, 7, 8];
    const draw = () => { grid.replaceChildren(...all.map(n => btn([el('b', {}, '#' + n), el('small', {}, have.has(n) ? 'arrived' : ask.has(n) ? 'ask again' : 'missing')], () => { ask.has(n) ? ask.delete(n) : ask.add(n); draw(); }, 'parcel' + (ask.has(n) ? ' left' : have.has(n) ? ' seen' : ''), { 'aria-pressed': String(ask.has(n)) }))); info.textContent = `Packets sent so far: ${sent}`; };
    const fresh = () => { have = new Set([1, 2, 4, 5, 7, 8]); ask = new Set(); sent = 8; turn = 0; tell(out, ''); draw(); };
    pane.append(el('p', {}, 'A photo was sent in 8 packets, but the Wi-Fi is weak and some were lost. Tap the packets to ask for again, then press Ask. Get the whole photo with as few packets as possible.'), grid, info, el('div', { class: 'row' }, btn('Ask', () => {
      if (have.size === 8) return tell(out, 'The photo is complete. Press Start again for another go.'); if (!ask.size) return tell(out, 'Choose at least one packet.', 'try');
      sent += ask.size; const lost = !turn++ && ask.has(6) ? 6 : 0; ask.forEach(n => { if (n !== lost) have.add(n); }); ask.clear(); draw();
      if (have.size === 8) { const ok = sent === 11; tell(out, ok ? 'Complete with 11 packets. You asked only for what was missing, and you kept checking.' : `Complete, but ${sent} packets were sent. It can be done with 11. Which ones did you not need?`, ok ? 'good' : 'try'); if (ok) won(); }
      else tell(out, lost ? 'Packet 6 was lost again! No reply came back for it, so the sender knows.' : 'Something is still missing.', 'try');
    }), btn('Start again', fresh, 'btn alt')), out); fresh();
  } else {
    const down = new Set([joined(NET.E, 'd', 'f')]), g = network(NET.N, NET.E), near = id => NET.E.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])), first = { a: 'b', b: 'd', c: 'a', d: 'f', e: 'c' };
    const S5 = Object.fromEntries('abcde'.split('').map(id => [id, el('select', { id: 'n5' + id }, near(id).map(t => el('option', { value: t, selected: first[id] === t }, NET.N[t][2])))]));
    const paint = trip => { NET.E.forEach((e, k) => g.line(k, down.has(k) ? 'cut' : trip.some((p, j) => j && joined([e], trip[j - 1], p) === 0) ? 'on' : '')); Object.keys(NET.N).forEach(id => g.mark(id, trip.includes(id) ? 'seen' : id === 'f' ? 'end' : '')); };
    pane.append(el('p', {}, 'No router knows the whole way. Each one only knows where to pass a packet next. The link from Router 3 to your friend is broken. Change the tables so that the message gets through.'), g.wrap, el('div', { class: 'fields' }, Object.entries(S5).flatMap(([id, s]) => [el('label', { for: 'n5' + id }, `${NET.N[id][2]}: pass to`), s])), el('div', { class: 'row' }, btn('Send a packet', () => {
      const r = carry(Object.fromEntries(Object.entries(S5).map(([k, s]) => [k, s.value])), down); paint(r.trip); const name = id => NET.N[id][2];
      if (!r.why) { tell(out, `Delivered: ${r.trip.map(name).join(', ')}. Real routers tell each other about broken links and update these tables by themselves.`, 'good'); won(); }
      else tell(out, r.why === 'down' ? `Stopped at ${name(r.trip.at(-1))}. Its link to ${name(r.to)} is broken.` : `The packet is going round in a loop: ${r.trip.map(name).join(', ')}. Which table sends it back?`, 'try');
    })), out); paint(['a']);
  }
}, done);

const CABLE = {
  N: { a: [13, 14, 'Bedok', '🏙️'], b: [13, 54, 'Tampines', '🏙️'], c: [30, 34, 'Hub 1', '🖧'], d: [60, 34, 'Hub 2', '🖧'], e: [80, 11, 'Jurong', '🏙️'], f: [78, 56, 'Clementi', '🏙️'], g: [94, 34, 'Tuas', '🏙️'] },
  E: [['a', 'b'], ['a', 'c'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['d', 'f'], ['e', 'f'], ['e', 'g']],
};
const weakLinks = (N, E) => E.map((_, k) => k).filter(k => pieces(Object.keys(N), E.filter((_, j) => j !== k)) > 1);
const twoRoutes = p => 1 - (1 - p * p) ** 2;
PLAY['networks-6'] = (box, done) => rounds(box, ['Find the weak links', 'Add one link', 'Work out the chance'], (i, pane, won) => {
  const out = say(), { N, E } = CABLE;
  if (i === 0) {
    const on = new Set(), g = network(N, E, { link: k => { on.has(k) ? on.delete(k) : on.add(k); g.line(k, on.has(k) ? 'cut on' : ''); tell(out, ''); } });
    pane.append(el('p', {}, 'If one cable breaks, can everyone still reach everyone? Mark every cable whose failure would split the network. The layout is made up.'), g.wrap, el('div', { class: 'row' }, btn('Check', () => {
      const w = weakLinks(N, E), extra = [...on].find(k => !w.includes(k));
      if (extra != null) return tell(out, `If ${N[E[extra][0]][2]} to ${N[E[extra][1]][2]} breaks, there is still a way round. That cable is part of a loop.`, 'try');
      if (on.size < w.length) return tell(out, on.size ? `Right so far. ${S(w.length - on.size, 'weak link')} still to find.` : 'Mark at least one cable.', 'try');
      tell(out, 'Those two are bridges. A link is a bridge exactly when it is not part of any loop.', 'good'); won();
    })), out);
  } else if (i === 1) {
    let pick = [], extra = null, g; const hold = el('div');
    const draw = () => { const L = extra ? [...E, extra] : E, w = weakLinks(N, L); g = network(N, L, { place: id => { if (extra) { extra = null; pick = []; } pick = pick.includes(id) ? [] : [...pick, id]; if (pick.length === 2) { if (joined(E, ...pick) >= 0) { tell(out, 'Those two are already joined.', 'try'); pick = []; } else { extra = pick; pick = []; draw(); const left = weakLinks(N, [...E, extra]); if (!left.length) { tell(out, `Now every cable is part of a loop. Any single cable can break and all seven places stay joined.`, 'good'); won(); } else tell(out, `${S(left.length, 'weak link')} left, shown dashed. The new cable must make a loop that goes round both of them.`, 'try'); return; } } else tell(out, pick.length ? `From ${N[id][2]} to…` : ''); draw(); } });
      L.forEach((e, k) => g.line(k, extra && k === E.length ? 'on' : w.includes(k) ? 'cut' : '')); pick.forEach(id => g.mark(id, 'now')); hold.replaceChildren(g.wrap); };
    pane.append(el('p', {}, 'You can afford one more cable. Tap two places to join them, so that no single break can split the network. Weak links are dashed.'), hold, out); draw();
  } else {
    const M = { a: [10, 32, 'School', '🏫'], b: [50, 10, 'Hub 1', '🖧'], c: [50, 54, 'Hub 2', '🖧'], d: [90, 32, 'Internet', '☁️'] }, L = [['a', 'b', .9], ['b', 'd', .9], ['a', 'c', .9], ['c', 'd', .9]], g = network(M, L), inp = el('input', { id: 'n6p', inputmode: 'decimal', size: 7, autocomplete: 'off' }), sim = el('p', { class: 'big' }), sl = el('input', { type: 'range', id: 'n6r', min: 50, max: 99, value: 90, 'aria-label': 'Chance that one link works' }), cmp = el('div');
    const draw = () => { const p = sl.value / 100; cmp.replaceChildren(el('p', {}, 'Each link works with probability ', el('b', {}, p.toFixed(2))), ...[['One route', p * p], ['Two routes', twoRoutes(p)]].map(([t, v]) => el('div', { class: 'barrow' }, el('span', {}, t), el('div', {}, el('i', { style: `width:${v * 100}%` })), el('b', {}, v.toFixed(4))))); };
    sl.addEventListener('input', draw);
    pane.append(el('p', {}, 'Each link works with probability 0.9, independently of the others. The school is online if at least one whole route works. What is the probability?'), g.wrap, el('form', { class: 'row', onsubmit: e => { e.preventDefault(); const v = +inp.value; if (Math.abs(v - .9639) < .0006) { tell(out, '1 − (1 − 0.9²)² = 1 − 0.19² = 0.9639. One route alone gives only 0.81.', 'good'); won(); } else tell(out, Math.abs(v - .81) < .001 ? 'That is one route. The school is offline only if both routes fail.' : 'First find the probability that one route works. Then find the probability that both routes fail.', 'try'); } }, el('label', { for: 'n6p' }, 'Probability, to 4 decimal places'), inp, el('button', { class: 'btn' }, 'Check')), out,
      el('div', { class: 'row' }, btn('Simulate 10,000 days', () => { let ok = 0; const w = () => Math.random() < .9; for (let k = 0; k < 10000; k++) { const p = [w(), w(), w(), w()]; ok += (p[0] && p[1]) || (p[2] && p[3]); } sim.textContent = `Online on ${ok.toLocaleString()} of 10,000 days`; }, 'btn alt')), sim, el('h3', {}, 'Change the links'), sl, cmp); draw();
  }
}, done);

/* ---------- Rules ---------- */

const HUE = { red: '#e8432f', blue: '#2f7be8', yellow: '#ffc93c' };
const shapeSvg = ([c, s]) => `<svg viewBox="0 0 60 60" aria-hidden="true" fill="${HUE[c]}" stroke="#16213f" stroke-width="3.500" stroke-linejoin="round">${{ circle: '<circle cx="30" cy="30" r="24"/>', square: '<rect x="8" y="8" width="44" height="44" rx="3"/>', triangle: '<path d="M30 6 56 52H4z"/>' }[s]}</svg>`;
const RULES1 = [
  { say: 'The rule: if it is red, it goes in the star box. If not, it goes in the moon box.', test: ([c]) => c === 'red', items: [['red', 'circle'], ['blue', 'square'], ['red', 'triangle'], ['yellow', 'circle'], ['red', 'square'], ['blue', 'triangle']], hint: 'Is it red?' },
  { say: 'A new rule: if it is red and it is a circle, it goes in the star box. If not, it goes in the moon box.', test: ([c, s]) => c === 'red' && s === 'circle', items: [['red', 'circle'], ['red', 'square'], ['blue', 'circle'], ['red', 'triangle'], ['yellow', 'square'], ['red', 'circle']], hint: 'It must be red and a circle. Both!' },
];
PLAY['rules-1'] = (box, done) => rounds(box, ['One question', 'Two questions', 'The secret rule'], (i, pane, won) => {
  const out = say(), shape = t => el('span', { class: 'shape', html: shapeSvg(t), role: 'img', 'aria-label': t.join(' ') });
  if (i < 2) {
    const R = RULES1[i]; let k = 0; const hand = el('div', { class: 'shapenow' }), in_ = { star: [], moon: [] }, boxes = el('div', { class: 'opts two' });
    const draw = () => { hand.replaceChildren(k < R.items.length ? shape(R.items[k]) : el('b', {}, 'All done!')); boxes.replaceChildren(...[['star', '⭐'], ['moon', '🌙']].map(([b, e]) => btn([el('b', {}, `${e} ${b} box`), el('span', { class: 'shapes' }, in_[b].map(shape))], () => {
      if (k >= R.items.length) return; if ((b === 'star') !== R.test(R.items[k])) return tell(out, `${R.hint} This one is a ${R.items[k].join(' ')}.`, 'try');
      in_[b].push(R.items[k]); k++; tell(out, ''); draw(); if (k === R.items.length) { tell(out, i ? 'Every shape follows the rule. A red square goes in the moon box, because only one part is true.' : 'Every shape is in the right box. You followed the rule like a machine.', 'good'); won(); }
    }, 'bin'))); };
    pane.append(el('p', { class: 'hook' }, R.say), hand, boxes, out); draw();
  } else {
    const yes = [['blue', 'square'], ['red', 'square'], ['yellow', 'square']], no = [['blue', 'circle'], ['red', 'triangle'], ['yellow', 'circle']];
    pane.append(el('p', { class: 'hook' }, 'The robot used a secret rule. Look in the boxes. What is the rule?'), el('div', { class: 'opts two' }, el('div', { class: 'bin' }, el('b', {}, '⭐ star box'), el('span', { class: 'shapes' }, yes.map(shape))), el('div', { class: 'bin' }, el('b', {}, '🌙 moon box'), el('span', { class: 'shapes' }, no.map(shape)))), el('div', { class: 'pad' }, [['If it is blue, star box', 'There is a blue circle in the moon box, so it cannot be that.'], ['If it is a square, star box', ''], ['If it is red, star box', 'There is a red triangle in the moon box, so it cannot be that.']].map(([t, no_]) => btn(t, () => { if (no_) return tell(out, no_, 'try'); tell(out, 'Yes! Every square is in the star box, and no square is in the moon box.', 'good'); won(); }, 'card'))), out);
  }
}, done);

// A machine is a table: next[state][event] = state.
const STATES = [['Red man', '🔴🧍', 'Do not cross'], ['Red man, button lit', '🔴🔘', 'Do not cross yet'], ['Green man', '🟢🚶', 'Cross now'], ['Flashing green man', '🟢⚡', 'Finish crossing. Do not start.']];
const CROSSING = [{ press: 1, timer: 0 }, { press: 1, timer: 2 }, { press: 2, timer: 3 }, { press: 3, timer: 0 }];
const EVENT = { press: 'Someone presses the button', timer: 'The timer rings' };
PLAY['rules-2'] = (box, done) => {
  const face = (k, on) => [el('i', { 'aria-hidden': 'true' }, STATES[k][1]), el('b', {}, STATES[k][0]), el('small', {}, STATES[k][2])];
  rounds(box, ['Be the crossing', 'Mend the crossing', 'One-button fan'], (i, pane, won) => {
    const out = say();
    if (i === 0) {
      const ev = ['press', 'press', 'timer', 'timer', 'press', 'timer']; let at = 0, k = 0; const now = el('p', { class: 'big' }), cards = el('div', { class: 'states' });
      const draw = () => { now.textContent = k < ev.length ? `${k + 1}. ${EVENT[ev[k]]}.` : 'Finished'; cards.replaceChildren(...STATES.map((_, s) => btn(face(s), () => { if (k >= ev.length) return; const to = CROSSING[at][ev[k]]; if (s !== to) return tell(out, `The crossing shows “${STATES[at][0]}” now. Find that row in the table, then look under “${ev[k] === 'press' ? 'Button' : 'Timer'}”.`, 'try'); const same = to === at; at = to; k++; draw(); tell(out, same ? 'Yes. It stays the same this time.' : ''); if (k === ev.length) { tell(out, 'You ran the machine. It only needed to know two things: what it shows now, and what just happened.', 'good'); won(); } }, 'state' + (s === at ? ' on' : ''), { 'aria-label': `${STATES[s][0]}${s === at ? ', showing now' : ''}` }))); };
      pane.append(el('p', {}, 'You are the crossing. Read what happens, use the table, and tap what the crossing shows next. It may stay the same.'), el('div', { class: 'scroll' }, el('table', { class: 'data' }, el('thead', {}, el('tr', {}, ['Showing now', 'Button', 'Timer'].map(h => el('th', { scope: 'col' }, h)))), el('tbody', {}, CROSSING.map((r, s) => el('tr', {}, el('th', { scope: 'row' }, STATES[s][0]), el('td', {}, STATES[r.press][0]), el('td', {}, STATES[r.timer][0])))))), now, cards, out); draw();
    } else {
      const fan = i === 2, names = fan ? ['Off', 'Slow', 'Medium', 'Fast'] : STATES.map(s => s[0]), evs = fan ? ['press'] : ['press', 'timer'], start = fan ? [{ press: 0 }, { press: 0 }, { press: 0 }, { press: 0 }] : [{ press: 2, timer: 0 }, { press: 1, timer: 2 }, { press: 2, timer: 0 }, { press: 3, timer: 0 }], want = fan ? [{ press: 1 }, { press: 2 }, { press: 3 }, { press: 0 }] : CROSSING;
      const pick = start.map((r, s) => Object.fromEntries(evs.map(e => [e, el('select', { 'aria-label': `${names[s]}: ${fan ? 'after a press' : e === 'press' ? 'after the button' : 'after the timer'}` }, names.map((n, k) => el('option', { value: k, selected: r[e] === k }, n)))])));
      const log = el('p', { class: 'cipher' });
      pane.append(el('p', {}, fan ? 'A fan has one button. The first press makes it slow, then medium, then fast. One more press turns it off. Fill in what each press does, then test it.' : 'Someone set this crossing wrongly, and it is not safe. The green man comes on at once, and it never flashes to warn people. Find the two wrong boxes.'), el('div', { class: 'scroll' }, el('table', { class: 'data' }, el('thead', {}, el('tr', {}, ['Showing now', ...(fan ? ['Next press'] : ['Button', 'Timer'])].map(h => el('th', { scope: 'col' }, h)))), el('tbody', {}, names.map((n, s) => el('tr', {}, el('th', { scope: 'row' }, n), evs.map(e => el('td', {}, pick[s][e]))))))), el('div', { class: 'row' }, btn(fan ? 'Press five times' : 'Test it', () => {
        const T = pick.map(r => Object.fromEntries(evs.map(e => [e, +r[e].value]))); let at = 0; const trip = [names[0]]; for (const e of fan ? ['press', 'press', 'press', 'press', 'press'] : ['press', 'timer', 'timer', 'timer']) { at = T[at][e]; trip.push(names[at]); } log.textContent = trip.join(' → ');
        const bad = T.flatMap((r, s) => evs.filter(e => r[e] !== want[s][e]).map(e => [s, e]));
        if (!bad.length) { tell(out, fan ? 'It goes round and round: a loop of four states with one button.' : 'Safe again. Cars get time to stop, and people get a warning before the red man.', 'good'); won(); }
        else tell(out, fan ? `Look at “${names[bad[0][0]]}”. What should the next press do?` : `${S(bad.length, 'box is', 'boxes are')} still wrong. Cars need time to stop before the green man. People need a flashing warning after it.`, 'try');
      })), log, out);
    }
  }, done);
};

const RIDERS = [['Ali', 130, 10, false], ['Bee Lian', 120, 8, false], ['Chitra', 119, 12, true], ['Devi', 125, 7, true], ['Ethan', 125, 7, false], ['Farah', 120, 6, true], ['Gopal', 100, 5, true], ['Hui Min', 150, 8, true]].map(([n, h, a, w]) => ({ n, h, a, w }));
const mayRide = r => r.h >= 120 && (r.a >= 8 || r.w);
const FARES = { young: ['Under 7 years old: free', p => p.a < 7, 0], senior: ['60 or older: $2', p => p.a >= 60, 2], student: ['Has a student card: $3', p => p.s, 3], all: ['Everyone else: $5', () => true, 5] };
const VISITORS = [['Kai, 6, student card', 6, true, 0], ['Mdm Tan, 68, student card', 68, true, 2], ['Siti, 15, student card', 15, true, 3], ['Raj, 30', 30, false, 5], ['Baby Lin, 1', 1, false, 0]].map(([n, a, s, f]) => ({ n, a, s, f }));
const fare = (order, p) => FARES[order.find(k => FARES[k][1](p))][2];
PLAY['rules-3'] = (box, done) => rounds(box, ['The ride', 'The ticket price', 'Break the rule'], (i, pane, won) => {
  const out = say();
  if (i === 0) {
    const sel = (l, o) => el('select', { 'aria-label': l }, o.map(([v, t]) => el('option', { value: v }, t))), H = sel('Height test', [['>', 'more than 120 cm'], ['>=', '120 cm or more']]), A = sel('Age test', [['>', 'older than 8'], ['>=', '8 or older']]), J1 = sel('First joining word', [['or', 'OR'], ['and', 'AND']]), J2 = sel('Second joining word', [['and', 'AND'], ['or', 'OR']]), tbl = el('div', { class: 'scroll' });
    const run = r => { const h = H.value === '>' ? r.h > 120 : r.h >= 120, a = A.value === '>' ? r.a > 8 : r.a >= 8, g = J2.value === 'and' ? a && r.w : a || r.w; return J1.value === 'and' ? h && g : h || g; };
    pane.append(el('p', {}, 'The sign says: “You must be at least 120 cm tall. You must also be at least 8 years old, or ride with an adult.” Build a rule for the gate that does exactly this.'), el('div', { class: 'program wide' }, el('div', { class: 'row' }, el('b', {}, 'Open the gate if height is'), H), el('div', { class: 'row' }, J1), el('div', { class: 'loop row' }, el('span', {}, 'age is'), A, J2, el('span', {}, 'with an adult'))), el('div', { class: 'row' }, btn('Test on 8 visitors', () => {
      let bad = 0; tbl.replaceChildren(el('table', { class: 'data' }, el('thead', {}, el('tr', {}, ['Visitor', 'Height', 'Age', 'With adult', 'Your gate'].map(h => el('th', { scope: 'col' }, h)))), el('tbody', {}, RIDERS.map(r => { const g = run(r), ok = g === mayRide(r); bad += !ok; return el('tr', { class: ok ? '' : 'bad' }, el('th', { scope: 'row' }, r.n), el('td', {}, r.h), el('td', {}, r.a), el('td', {}, r.w ? 'yes' : 'no'), el('td', {}, (g ? 'opens' : 'stays shut') + (ok ? ' ✓' : ' ✗'))); }))));
      if (!bad) { tell(out, 'All 8 are right, even the ones exactly on 120 cm and exactly 8 years old.', 'good'); won(); } else tell(out, `${S(bad, 'visitor')} got the wrong answer. Look at the rows marked ✗. What is special about them?`, 'try');
    })), tbl, out);
  } else if (i === 1) {
    let order = ['student', 'all', 'young', 'senior']; const list = el('ol', { class: 'ordered' }), res = el('ul', { class: 'plain' });
    const draw = () => list.replaceChildren(...order.map((k, j) => el('li', {}, el('span', {}, FARES[k][0]), btn('↑', () => { if (!j) return; [order[j - 1], order[j]] = [order[j], order[j - 1]]; draw(); tell(out, ''); }, 'card small', { 'aria-label': `Move up: ${FARES[k][0]}`, disabled: !j }))));
    pane.append(el('p', {}, 'The ticket machine reads its rules from the top and stops at the first one that fits. Each visitor should pay the lowest price they are allowed. Put the rules in the right order.'), list, el('div', { class: 'row' }, btn('Test on 5 visitors', () => {
      let bad = 0; res.replaceChildren(...VISITORS.map(p => { const f = fare(order, p), ok = f === p.f; bad += !ok; const m = v => (v ? '$' + v : 'free'); return el('li', {}, `${p.n}: ${m(f)} ${ok ? '✓' : `✗ should be ${m(p.f)}`}`); }));
      if (!bad) { tell(out, 'All correct. “Everyone else” must come last, or nobody gets past it.', 'good'); won(); } else tell(out, `${S(bad, 'visitor')} paid the wrong price. Which rule caught them too early?`, 'try');
    })), res, out); draw();
  } else {
    const h = el('input', { type: 'range', id: 'r3h', min: 100, max: 160, value: 135 }), a = el('input', { type: 'range', id: 'r3a', min: 4, max: 15, value: 10 }), w = el('input', { type: 'checkbox', id: 'r3w' }), who = el('p', { class: 'big' });
    const draw = () => { who.textContent = `${h.value} cm, ${a.value} years old, ${w.checked ? 'with an adult' : 'alone'}`; tell(out, ''); }; [h, a, w].forEach(x => x.addEventListener('input', draw));
    pane.append(el('p', {}, 'Another park has the same sign, but its gate has a small mistake. You cannot see the rule. Send in a visitor who gets the wrong answer.'), el('div', { class: 'fields' }, el('label', { for: 'r3h' }, 'Height'), h, el('label', { for: 'r3a' }, 'Age'), a, el('label', { for: 'r3w' }, 'With an adult'), w), who, el('div', { class: 'row' }, btn('Send them in', () => {
      const r = { h: +h.value, a: +a.value, w: w.checked }, gate = r.h > 120 && (r.a >= 8 || r.w), right = mayRide(r);
      if (gate !== right) { tell(out, 'Found it! At exactly 120 cm the gate stays shut, but the sign says “at least 120 cm”. The rule used “more than”.', 'good'); won(); } else tell(out, `The gate ${gate ? 'opens' : 'stays shut'}, and that is correct. Mistakes like to hide at the edges. Which height sits right on the edge?`, 'try');
    })), out); draw();
  }
}, done);

const ROWS2 = [[0, 0], [0, 1], [1, 0], [1, 1]];
PLAY['rules-4'] = (box, done) => rounds(box, ['Meet the gates', 'Seat belt alarm', 'Staircase light'], (i, pane, won) => {
  const out = say(), lamp = v => (v ? '1 (on)' : '0 (off)');
  if (i === 0) {
    const on = [0, 0], live = el('div', { class: 'gates' }), sw = ['A', 'B'].map((n, k) => btn('', () => { on[k] ^= 1; draw(); }, 'tab')), ans = [0, 0, 0, 0];
    const draw = () => { sw.forEach((b, k) => { b.textContent = `Switch ${'AB'[k]}: ${on[k] ? 'on' : 'off'}`; b.setAttribute('aria-pressed', String(!!on[k])); }); live.replaceChildren(...[['A AND B', on[0] & on[1]], ['A OR B', on[0] | on[1]], ['NOT A', 1 - on[0]]].map(([t, v]) => el('div', { class: 'gate' + (v ? ' lit' : '') }, el('b', {}, t), el('span', {}, v ? 'lamp on' : 'lamp off')))); };
    const cells = ROWS2.map((r, k) => btn('0', e => { ans[k] ^= 1; e.currentTarget.textContent = ans[k]; e.currentTarget.setAttribute('aria-pressed', String(!!ans[k])); tell(out, ''); }, 'tab', { 'aria-pressed': 'false', 'aria-label': `A is ${r[0]}, B is ${r[1]}. Lamp` }));
    pane.append(el('p', {}, 'Flip the switches and watch the three lamps.'), el('div', { class: 'row' }, sw), live, el('p', {}, el('b', {}, 'Now predict the lamp for “A AND NOT B”. '), 'Tap each answer to change it. 1 means on and 0 means off.'), el('table', { class: 'data small' }, el('thead', {}, el('tr', {}, ['A', 'B', 'A AND NOT B'].map(h => el('th', { scope: 'col' }, h)))), el('tbody', {}, ROWS2.map((r, k) => el('tr', {}, el('td', {}, r[0]), el('td', {}, r[1]), el('td', {}, cells[k]))))), el('div', { class: 'row' }, btn('Check', () => { const bad = ROWS2.findIndex(([a, b], k) => (a & (1 - b)) !== ans[k]); if (bad < 0) { tell(out, 'Right. Only one row turns the lamp on: A is on and B is off.', 'good'); won(); } else tell(out, `Look at the row where A is ${ROWS2[bad][0]} and B is ${ROWS2[bad][1]}. First flip B, then use AND.`, 'try'); })), out); draw();
  } else {
    const alarm = i === 1, want = alarm ? (e, b) => e & (1 - b) : (a, b) => a ^ b, heads = alarm ? ['Engine on', 'Belt fastened', 'Alarm'] : ['Switch A', 'Switch B', 'Light'], sel = (l, o) => el('select', { 'aria-label': l }, o.map((t, k) => el('option', { value: k }, t))), neg = n => [n, 'NOT ' + n], [x, y] = alarm ? ['engine', 'belt'] : ['A', 'B'];
    const parts = (alarm ? [0] : [0, 1]).map(k => [sel(`Part ${k + 1}, first input`, neg(x)), sel(`Part ${k + 1}, gate`, ['AND', 'OR']), sel(`Part ${k + 1}, second input`, neg(y))]), mid = sel('Gate between the parts', ['AND', 'OR']), tbl = el('div');
    const part = ([p, g, q], a, b) => { const u = +p.value ? 1 - a : a, v = +q.value ? 1 - b : b; return +g.value ? u | v : u & v; }, run = (a, b) => (alarm ? part(parts[0], a, b) : +mid.value ? part(parts[0], a, b) | part(parts[1], a, b) : part(parts[0], a, b) & part(parts[1], a, b));
    pane.append(el('p', {}, alarm ? 'A car should beep when the engine is on and the belt is not fastened. Build the rule.' : 'A staircase has one light and two switches, one on each floor. Flipping either switch must always change the light. With both switches off, the light is off. Build the rule from two parts.'), el('div', { class: 'program wide' }, el('div', { class: 'loop row' }, parts[0]), alarm ? '' : [el('div', { class: 'row' }, mid), el('div', { class: 'loop row' }, parts[1])]), el('div', { class: 'row' }, btn('Test every case', () => {
      let bad = 0; tbl.replaceChildren(el('table', { class: 'data small' }, el('thead', {}, el('tr', {}, [...heads, 'Should be'].map(h => el('th', { scope: 'col' }, h)))), el('tbody', {}, ROWS2.map(([a, b]) => { const g = run(a, b), w = want(a, b); bad += g !== w; return el('tr', { class: g === w ? '' : 'bad' }, [a, b, lamp(g), lamp(w)].map(v => el('td', {}, v))); }))));
      if (!bad) { tell(out, alarm ? 'It beeps in exactly one case out of four. Testing every case proves it.' : 'It works. The light is on when exactly one switch is on. Engineers call this XOR, or “exclusive or”.', 'good'); won(); } else tell(out, alarm ? `${S(bad, 'case is', 'cases are')} wrong. Say the sentence aloud and listen for “and” and “not”.` : `${S(bad, 'case is', 'cases are')} wrong. The light should be on when A is on and B is off, or the other way round. Each part can cover one of these.`, 'try');
    })), tbl, out);
  }
}, done);

// A tiny reader for expressions such as “A and (B or not C)”. The order is not, and, or: the same as in Python.
const readRule = text => {
  const t = (text.toUpperCase().match(/\(|\)|[A-Z]+|\S/g) || []); let k = 0; const fail = m => { throw new Error(m); };
  const atom = () => { const w = t[k++]; if (w === 'NOT') { const f = atom(); return v => !f(v); } if (w === '(') { const f = or(); if (t[k++] !== ')') fail('A bracket is not closed.'); return f; } if (['A', 'B', 'C'].includes(w)) return v => v[w]; return fail(w ? `“${w.toLowerCase()}” is not expected there. Use A, B, C, and, or, not, and brackets.` : 'The rule stops too early.'); };
  const and = () => { let f = atom(); while (t[k] === 'AND') { k++; const g = f, h = atom(); f = v => g(v) && h(v); } return f; };
  const or = () => { let f = and(); while (t[k] === 'OR') { k++; const g = f, h = and(); f = v => g(v) || h(v); } return f; };
  const f = or(); if (k < t.length) fail(`Check the part near “${t[k].toLowerCase()}”. Is a joining word missing?`); return f;
};
const ROWS3 = [...Array(8)].map((_, i) => ({ A: !!(i & 4), B: !!(i & 2), C: !!(i & 1) }));
PLAY['rules-5'] = (box, done) => rounds(box, ['The manager', 'Two of three', 'Find the loophole'], (i, pane, won) => {
  const out = say(), keysOf = v => 'ABC'.split('').filter(k => v[k]).join(' and ') || 'no keys';
  if (i < 2) {
    const want = i ? v => v.A + v.B + v.C >= 2 : v => v.A && (v.B || v.C), inp = el('input', { id: 'r5x', class: 'rulebox', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), tbl = el('div');
    const add = w => { inp.value = (inp.value.trimEnd() + ' ' + w).trimStart().replace(/\( /g, '(').replace(/ \)/g, ')'); inp.focus(); };
    pane.append(el('p', {}, i ? 'Three friends share a locker. It must open for any two of them, but never for one alone. Write the rule.' : 'A clinic’s medicine cupboard has three keys. Key A is the manager’s. Keys B and C belong to two nurses. It must open for the manager together with at least one nurse. Write the rule.'), el('form', { onsubmit: e => {
      e.preventDefault(); let f; try { f = readRule(inp.value); } catch (x) { tbl.replaceChildren(); return tell(out, x.message, 'try'); }
      let bad = 0; tbl.replaceChildren(el('table', { class: 'data small' }, el('thead', {}, el('tr', {}, ['A', 'B', 'C', 'Your lock', 'Should'].map(h => el('th', { scope: 'col' }, h)))), el('tbody', {}, ROWS3.map(v => { const g = !!f(v), w = !!want(v); bad += g !== w; return el('tr', { class: g === w ? '' : 'bad' }, [+v.A, +v.B, +v.C, g ? 'open' : 'shut', w ? 'open' : 'shut'].map(x => el('td', {}, x))); }))));
      if (!bad) { tell(out, i ? 'All 8 cases are right. A shorter rule that also works is: A and (B or C) or B and C.' : 'All 8 cases are right. The brackets matter: without them, C alone could open it.', 'good'); won(); } else tell(out, `${S(bad, 'case is', 'cases are')} wrong out of 8. ${i ? 'List the pairs that may open it, then join them.' : 'Which words in the sentence mean “and”? Which mean “or”?'}`, 'try');
    } }, el('label', { for: 'r5x' }, el('b', {}, 'Open if')), inp, el('div', { class: 'pad' }, ['A', 'B', 'C', 'and', 'or', 'not', '(', ')'].map(w => btn(w, () => add(w), 'card small'))), el('div', { class: 'row' }, el('button', { class: 'btn' }, 'Test all 8 cases'), btn('Clear', () => { inp.value = ''; tbl.replaceChildren(); tell(out, ''); }, 'btn alt'))), tbl, out);
  } else {
    const on = { A: false, B: false, C: false }, keys = 'ABC'.split('').map(k => btn(`Key ${k}`, e => { on[k] = !on[k]; e.currentTarget.setAttribute('aria-pressed', String(on[k])); tell(out, ''); }, 'tab', { 'aria-pressed': 'false' }));
    pane.append(el('p', {}, 'Another clinic wants the same lock: the manager and at least one nurse. A programmer forgot something. Find keys that open the door when they should not.'), el('pre', {}, 'if A and B or C:\n    open_door()'), el('div', { class: 'row' }, keys), el('div', { class: 'row' }, btn('Try the door', () => {
      const f = readRule('A and B or C')(on), w = on.A && (on.B || on.C); if (f && !w) { tell(out, `It opened with ${keysOf(on)}, and no manager. Python does “and” before “or”, so it read (A and B) or C. The fix is A and (B or C).`, 'good'); won(); } else tell(out, `With ${keysOf(on)}, the door ${f ? 'opens' : 'stays shut'}. That is correct. Which part of the rule works without A?`, 'try');
    })), out);
  }
}, done);

const smallFactor = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return 0; };
const PROOF = ['At the start, best holds the first value. It is the largest value seen so far.', 'Now suppose best holds the largest of the first k values.', 'Look at value k + 1. If it is larger, the program copies it into best. If not, best stays the same.', 'Either way, best now holds the largest of the first k + 1 values.', 'So this is true after every pass. When the loop ends, best holds the largest value in the whole list.'];
PLAY['rules-6'] = (box, done) => rounds(box, ['One is enough', 'It cannot be done', 'Build a proof'], (i, pane, won) => {
  const out = say();
  if (i === 0) {
    const inp = el('input', { id: 'r6n', inputmode: 'numeric', size: 5, autocomplete: 'off' }), log = el('ul', { class: 'plain' });
    pane.append(el('p', {}, 'Claim: for every whole number n from 0, the value of n² + n + 41 is prime. Try some values. Can you break it?'), el('form', { class: 'row', onsubmit: e => {
      e.preventDefault(); const n = inp.value.trim() === '' ? NaN : +inp.value; if (!Number.isInteger(n) || n < 0 || n > 9999) return tell(out, 'Type a whole number from 0 to 9999.', 'try'); const v = n * n + n + 41, d = smallFactor(v); log.prepend(el('li', {}, `n = ${n}: ${v.toLocaleString()} ${d ? `= ${d} × ${(v / d).toLocaleString()}, not prime` : 'is prime'}`)); inp.value = ''; inp.focus();
      if (d) { tell(out, `Broken at n = ${n}. ${n === 40 ? 'That is the first failure, after 40 successes in a row.' : 'The first 40 values, from n = 0 to n = 39, all work.'} Many examples are not a proof.`, 'good'); won(); } else tell(out, 'Prime. The claim is still alive. Think: which n would make 41 a factor of the whole expression?', 'try');
    } }, el('label', { for: 'r6n' }, 'n ='), inp, el('button', { class: 'btn' }, 'Test')), out, log);
  } else if (i === 1) {
    let on, sel, moves; const row = el('div', { class: 'lamps' }), info = el('p', { class: 'big' }), why = el('div');
    const draw = () => { row.replaceChildren(...on.map((v, k) => btn([el('i'), el('span', {}, k + 1)], () => { sel = sel.includes(k) ? [] : [...sel, k]; if (sel.length === 2) { sel.forEach(j => (on[j] ^= 1)); sel = []; moves++; } draw(); }, 'lamp' + (sel.includes(k) ? ' held' : ''), { 'aria-pressed': String(!!v), 'aria-label': `Lamp ${k + 1}, ${v ? 'on' : 'off'}` }))); info.textContent = `Lamps on: ${on.reduce((a, b) => a + b)}. Moves: ${moves}`; };
    const fresh = () => { on = [1, 0, 1, 1, 0]; sel = []; moves = 0; why.replaceChildren(); tell(out, ''); draw(); };
    pane.append(el('p', {}, 'A move flips exactly two lamps. Tap two lamps to make a move. Can you turn all five off? If not, prove it.'), row, info, el('div', { class: 'row' }, btn('Nobody can do it', () => {
      if (moves < 3) return tell(out, 'Make at least 3 moves first, and watch the number of lamps that are on.', 'try'); tell(out, 'Which of these proves it?');
      why.replaceChildren(el('div', { class: 'opts' }, [['I tried many moves and it never worked.', 'You may have missed something. Trying is not proving.'], ['Each move changes the number of lamps that are on by −2, 0 or 2. It starts at 3, so it is always odd and can never be 0.', ''], ['There are too many ways to check them all.', 'With 5 lamps there are only 32 patterns, so you could check them all. But there is a shorter reason.']].map(([t, no]) => btn(t, () => { if (no) return tell(out, no, 'try'); tell(out, 'Proved. Something that never changes, here “the number is odd”, is called an invariant.', 'good'); won(); }, 'opt'))));
    }, 'btn alt'), btn('Start again', fresh, 'btn alt')), why, out); fresh();
  } else {
    const spare = 'We ran the program on 100 random lists and the answer was right every time.', order = [3, 0, 5, 2, 4, 1], all = [...PROOF, spare]; let k = 0; const line = el('ol', { class: 'ordered' }), pool = el('div', { class: 'opts' });
    const draw = () => { line.replaceChildren(...PROOF.slice(0, k).map(t => el('li', {}, t))); pool.replaceChildren(...order.filter(j => j >= k).map(j => btn(all[j], () => { if (j === 5) return tell(out, 'That is evidence, not proof. It says nothing about the next list.', 'try'); if (j !== k) return tell(out, k ? 'Not yet. Does this line use something you have not shown?' : 'Start with what is true before the loop runs.', 'try'); k++; tell(out, ''); draw(); if (k === PROOF.length) { tell(out, 'A complete proof. The statement about best is a loop invariant: true at the start, and kept true by every pass.', 'good'); won(); } }, 'opt'))); };
    pane.append(el('p', {}, 'Prove that this program always finds the largest value. Tap the lines in order. One line does not belong.'), el('pre', {}, 'best = values[0]\nfor v in values[1:]:\n    if v > best:\n        best = v'), line, pool, out); draw();
  }
}, done);
if (typeof module !== 'undefined') module.exports = { swapsNeeded, byDigit, TICKETS, distances, WAYS, ESTATE, TRAINS, ROADS, oddCorners, cheapest, BLOCKS, weakLinks, CABLE, twoRoutes, readRule, COUNT, nearly, mayRide, fare, VISITORS };
