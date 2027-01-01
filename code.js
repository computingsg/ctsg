// The code editor: blocks or typed Python, a drawing page, a step-by-step view and the mission checks.
// coder(box, { id, mission, level, done }) draws one editor. Python runs in code-worker.js.
const coder = (() => {
  const STORE = 'sg-ct-code', V = document.currentScript.src.split('?')[1] || ''; let kept = {};
  try { kept = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* storage is off */ }
  // What another open tab saves is taken in here too, so that two tabs do not overwrite each other.
  addEventListener('storage', e => { if (e.key === STORE) try { kept = JSON.parse(e.newValue) || {}; } catch { /* keep what we have */ } });
  const keep = (id, v) => { kept[id] = { ...kept[id], ...v }; try { localStorage.setItem(STORE, JSON.stringify(kept)); } catch { /* same */ } };

  // ---------- Python, in a worker ----------
  let worker = null, up = null, next = 0; const waiting = new Map();
  const start = () => {
    worker = new Worker('code-worker.js?' + V, { type: 'module' });
    up = new Promise((yes, no) => {
      worker.onerror = e => { e.preventDefault(); no(Error('Python could not start.')); };
      worker.onmessage = ({ data: d }) => {
        if (d.ready) return yes(); if (d.failed) return no(Error(d.failed));
        const w = waiting.get(d.id ?? d.started); if (!w) return;
        if (d.started != null) { w.timer = setTimeout(() => { halt(); w.yes(null); }, 7000); return; }
        clearTimeout(w.timer); waiting.delete(d.id); w.yes(d.res);
      };
    });
    up.catch(() => { worker = null; });
    return up;
  };
  const halt = () => { if (worker) worker.terminate(); worker = null; for (const [id, w] of waiting) { clearTimeout(w.timer); waiting.delete(id); w.yes(null); } };
  // Runs a list of jobs. Gives null if the program had to be stopped.
  const run = async job => { if (!worker) start(); await up; return new Promise(yes => { const id = ++next; waiting.set(id, { yes }); worker.postMessage({ id, job }); }); };

  // ---------- Mistakes, in plain words ----------
  const TURTLE = /\b(forward|backward|left|right|penup|pendown|color|fillcolor|goto|circle|dot|pensize|begin_fill|end_fill|bgcolor)\s*\(/;
  function explain(e) {
    const m = e.msg, on = e.line ? `Line ${e.line}: ` : '', name = (/name '(\w+)'/.exec(m) || [])[1], meant = (/Did you mean: '(\w+)'/.exec(m) || [])[1];
    if (e.type === 'TooMuch') return m === 'draw' ? 'The robot drew more than 20,000 lines, so it was stopped. Does a loop ever end?' : 'The program printed too much, so it was stopped. Does a loop ever end?';
    if (/expected ':'/.test(m)) return on + 'this line needs a colon (:) at the end.';
    if (/was never closed/.test(m)) return on + `a bracket ${(/'(.)'/.exec(m) || [])[1] || ''} is open but never closed.`;
    if (/unmatched|does not match/.test(m)) return on + 'the brackets do not match. Count the opening and closing ones.';
    if (/unterminated/.test(m)) return on + 'some text is missing its closing quotation mark.';
    if (/expected an indented block/.test(m)) return on + 'this line belongs inside the line above, so it needs 4 spaces at the start.';
    if (/unindent|unexpected indent|inconsistent use/.test(m)) return on + 'the spaces at the start do not match the lines around it.';
    if (/'=='/.test(m)) return on + 'one = stores a value. Use == to compare two values.';
    if (e.type === 'SyntaxError') return on + 'Python cannot read this line. Look for a missing bracket, comma or quotation mark, here or just above.';
    if (name && e.type === 'NameError') return on + `Python does not know the name “${name}”. ` + (TURTLE.test(name + '(') ? 'Put “from turtle import *” on the first line.' : meant ? `Did you mean “${meant}”?` : 'Check the spelling. If it is a word to print, put it in quotation marks.');
    if (e.type === 'UnboundLocalError') return on + 'a function uses this name before it has a value. Give it a value inside the function first.';
    if (/invalid literal for int/.test(m)) return on + 'int() can only change digits into a number, and this text has something else in it.';
    if (/bad color/.test(m)) return on + `the robot has no colour called “${m.split(': ')[1]}”. Try red, blue, green, orange, purple or gold.`;
    if (/concatenate|unsupported operand|not supported between/.test(m)) return on + 'text and numbers are mixed. Use int(…) to make a number, or str(…) to make text.';
    if (/positional argument|required/.test(m)) return on + 'a function got too many or too few values in its brackets.';
    if (/not callable/.test(m)) return on + 'something that is not a function has brackets after it.';
    if (/not subscriptable|not iterable/.test(m)) return on + 'this value is not a list or text, so Python cannot look inside it.';
    return on + ({ ZeroDivisionError: 'you cannot divide by zero.', IndexError: 'the program looked past the end of a list. The first position is 0.', KeyError: 'the dictionary has no such key. Check the spelling.', RecursionError: 'the function calls itself for ever. It needs a case that stops.', AttributeError: 'this value has no such command. Check the spelling after the dot.', ModuleNotFoundError: 'this module is not available here. Try math or random.' }[e.type] || 'something went wrong. Read Python’s message below.');
  }

  // ---------- The drawing ----------
  const lines = d => d.filter(c => c[0] === 'l' && Math.hypot(c[3] - c[1], c[4] - c[2]) > .5);
  function paint(cv, cmds, bg, ghost, upto = cmds.length) {
    const g = cv.getContext('2d'), k = cv.width / 400, X = x => (x + 200) * k, Y = y => (200 - y) * k; let x = 0, y = 0, h = 0, seen = true;
    g.fillStyle = bg || 'white'; g.fillRect(0, 0, cv.width, cv.height); g.lineCap = g.lineJoin = 'round';
    if (ghost) { g.setLineDash([k * 2, k * 9]); g.strokeStyle = '#5b6a94'; g.lineWidth = 6 * k; for (const c of lines(ghost)) { g.beginPath(); g.moveTo(X(c[1]), Y(c[2])); g.lineTo(X(c[3]), Y(c[4])); g.stroke(); } g.setLineDash([]); }
    const stroke = c => { g.strokeStyle = c[5]; g.lineWidth = Math.max(1, c[6]) * k * 1.3; g.beginPath(); g.moveTo(X(c[1]), Y(c[2])); g.lineTo(X(c[3]), Y(c[4])); g.stroke(); };
    cmds.slice(0, upto).forEach((c, i) => {
      if (c[0] === 'l') stroke(c); if ('lmh'.includes(c[0])) { x = c[3]; y = c[4]; h = c[7]; }
      if (c[0] === 'v') seen = !!c[1];
      if (c[0] === 'd') { g.fillStyle = c[4]; g.beginPath(); g.arc(X(c[1]), Y(c[2]), c[3] / 2 * k, 0, 7); g.fill(); }
      if (c[0] === 't') { g.fillStyle = c[4]; g.font = `700 ${c[5] * k * 1.2}px Nunito, sans-serif`; g.textAlign = c[6]; g.fillText(c[3], X(c[1]), Y(c[2])); }
      if (c[0] === 'f') { g.fillStyle = c[2]; g.beginPath(); c[1].forEach((p, j) => (j ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.fill(); cmds.slice(c[3], i).filter(z => z[0] === 'l').forEach(stroke); }
    });
    if (seen) { g.save(); g.translate(X(x), Y(y)); g.rotate(-h * Math.PI / 180); g.lineWidth = 2.4 * k; g.strokeStyle = '#16213f'; g.fillStyle = '#5fd6bf'; g.beginPath(); g.moveTo(17 * k, 0); g.lineTo(5 * k, 9 * k); g.lineTo(5 * k, -9 * k); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 10 * k, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#16213f'; for (const s of [-4, 4]) { g.beginPath(); g.arc(4 * k, s * k, 2 * k, 0, 7); g.fill(); } g.restore(); }
    return cmds.slice(0, upto).some(c => 'lm'.includes(c[0]) && Math.max(Math.abs(c[3]), Math.abs(c[4])) > 203);
  }
  async function play(cv, cmds, bg, ghost, alive) {
    const n = cmds.length; if (n < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return paint(cv, cmds, bg, ghost);
    const ms = Math.min(2400, Math.max(500, n * 130)), t0 = performance.now(); let out = false;
    for (;;) { const t = Math.min(1, (performance.now() - t0) / ms); out = paint(cv, cmds, bg, ghost, Math.ceil(t * n)); if (t >= 1 || !alive()) return out; await new Promise(requestAnimationFrame); }
  }
  // Do two drawings cover the same lines? The order and direction of the lines do not matter.
  const far = (p, s) => { const [, a, b, c, d] = s, L = (c - a) ** 2 + (d - b) ** 2, t = L ? Math.max(0, Math.min(1, ((p[0] - a) * (c - a) + (p[1] - b) * (d - b)) / L)) : 0; return Math.hypot(p[0] - a - t * (c - a), p[1] - b - t * (d - b)); };
  const dots = L => L.flatMap(s => { const n = Math.max(1, Math.round(Math.hypot(s[3] - s[1], s[4] - s[2]) / 6)); return Array.from({ length: n + 1 }, (_, i) => [s[1] + (s[3] - s[1]) * i / n, s[2] + (s[4] - s[2]) * i / n]); });
  const missing = (A, B) => dots(A).filter(p => !B.some(s => far(p, s) < 2.5)).length;
  function compare(mine, goal) {
    const M = lines(mine), G = lines(goal); if (!M.length) return 'The robot has not drawn a line yet.';
    const gone = missing(G, M), extra = missing(M, G); if (!gone && !extra) return '';
    const flip = G.map(c => [c[0], c[1], -c[2], c[3], -c[4]]); if (!missing(flip, M) && !missing(M, flip)) return 'Nearly! Your picture is a mirror image. Turn the other way at each corner.';
    if (!extra) return 'Good so far. Part of the dotted picture is still missing.'; if (!gone) return 'The whole picture is there, but the robot drew an extra line. Which block or line is not needed?';
    return 'The robot left the dotted line. Use “Step by step” to see where it goes wrong.';
  }

  // ---------- Blocks ----------
  let loading = null;
  const script = src => new Promise((yes, no) => { const s = document.createElement('script'); s.src = src; s.onload = yes; s.onerror = () => no(Error('The blocks could not load.')); document.head.append(s); });
  const blocks = () => (loading ||= (async () => { for (const f of ['blockly_compressed', 'blocks_compressed', 'en', 'python_compressed']) await script(`vendor/blockly/${f}.js`); define(); })().catch(e => { loading = null; throw e; }));
  const INK = { move: '#2f6fd6', look: '#a03fc2', loop: '#b85c00', think: '#0b7f74', say: '#c23b5e', maths: '#2d7d3a', vars: '#a8481f', make: '#6a4bc4' };
  function define() {
    const P = python.pythonGenerator, O = python.Order, num = { type: 'input_value', name: 'N', check: 'Number' }, stmt = { previousStatement: null, nextStatement: null, inputsInline: true }, val = (b, n, or = '0', o = O.NONE) => P.valueToCode(b, n, o) || or;
    const D = [], add = (type, colour, message0, args0, code, extra = stmt) => { D.push({ type, colour, message0, ...(args0.length ? { args0 } : {}), ...extra }); P.forBlock[type] = code; };
    add('go', INK.move, 'go forward', [], () => 'forward(50)\n'); add('rt', INK.move, 'turn right ↱', [], () => 'right(90)\n'); add('lt', INK.move, 'turn left ↰', [], () => 'left(90)\n');
    for (const [t, m, f] of [['fd', 'go forward %1', 'forward'], ['bk', 'go back %1', 'backward'], ['right', 'turn right %1 degrees', 'right'], ['left', 'turn left %1 degrees', 'left'], ['circ', 'draw a circle of radius %1', 'circle'], ['dot', 'draw a dot of size %1', 'dot'], ['size', 'use a pen %1 wide', 'pensize']]) add(t, 'circ dot size'.includes(t) ? INK.look : INK.move, m, [num], b => `${f}(${val(b, 'N')})\n`);
    add('goto', INK.move, 'go to x %1 y %2', [{ ...num, name: 'X' }, { ...num, name: 'Y' }], b => `goto(${val(b, 'X')}, ${val(b, 'Y')})\n`);
    add('up', INK.look, 'lift the pen', [], () => 'penup()\n'); add('down', INK.look, 'put the pen down', [], () => 'pendown()\n');
    add('col', INK.look, 'use %1', [{ type: 'field_dropdown', name: 'C', options: ['red', 'orange', 'gold', 'green', 'blue', 'purple', 'hotpink', 'black'].map(c => [c === 'hotpink' ? 'pink' : c, c]) }], b => `color("${b.getFieldValue('C')}")\n`);
    add('rep', INK.loop, 'repeat %1 times %2 %3', [num, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], b => { let d = 0; for (let p = b.getSurroundParent(); p; p = p.getSurroundParent()) if (p.type === 'rep') d++; return `for count${d ? d + 1 : ''} in range(${val(b, 'N')}):\n${P.statementToCode(b, 'DO') || P.PASS || '    pass\n'}`; });
    add('forto', INK.loop, 'count %1 from %2 to %3 %4 %5', [{ type: 'field_variable', name: 'V', variable: 'i' }, { ...num, name: 'A' }, { ...num, name: 'B' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], b => { const e = val(b, 'B', '1', O.ADDITIVE); return `for ${P.getVariableName(b.getFieldValue('V'))} in range(${val(b, 'A', '1')}, ${/^-?\d+$/.test(e) ? +e + 1 : e + ' + 1'}):\n${P.statementToCode(b, 'DO') || '    pass\n'}`; });
    const any = n => ({ type: 'input_value', name: n });
    add('print', INK.say, 'print %1', [any('A')], b => `print(${val(b, 'A', '""')})\n`); add('print2', INK.say, 'print %1 and then %2', [any('A'), any('B')], b => `print(${val(b, 'A', '""')}, ${val(b, 'B', '""')})\n`);
    const out = o => ({ output: o, inputsInline: true }), quote = t => JSON.stringify(t);
    add('ask', INK.say, 'ask %1 and get text', [{ type: 'field_input', name: 'Q', text: 'Name? ' }], b => [`input(${quote(b.getFieldValue('Q'))})`, O.FUNCTION_CALL], out('String')); add('asknum', INK.say, 'ask %1 and get a number', [{ type: 'field_input', name: 'Q', text: 'How many? ' }], b => [`int(input(${quote(b.getFieldValue('Q'))}))`, O.FUNCTION_CALL], out('Number'));
    const AB = [{ ...num, name: 'A' }, { ...num, name: 'B' }], op = (s, o) => b => [`${val(b, 'A', '0', o)} ${s} ${val(b, 'B', '1', o)}`, o];
    add('whole', INK.maths, 'whole part of %1 ÷ %2', AB, op('//', O.MULTIPLICATIVE), out('Number')); add('rem', INK.maths, 'remainder of %1 ÷ %2', AB, op('%', O.MULTIPLICATIVE), out('Number'));
    add('dice', INK.maths, 'random number from %1 to %2', AB, b => { P.definitions_.import_random = 'import random'; return [`random.randint(${val(b, 'A', '1')}, ${val(b, 'B', '6')})`, O.FUNCTION_CALL]; }, out('Number'));
    add('chg', INK.vars, 'change %1 by %2', [{ type: 'field_variable', name: 'V', variable: 'number' }, num], b => { const v = P.getVariableName(b.getFieldValue('V')); return `${v} = ${v} + ${val(b, 'N', '1', O.ADDITIVE)}\n`; });
    Blockly.common.defineBlocksWithJsonArray(D); P.INDENT = '    '; P.PASS = '    pass\n';
    P.forBlock.text = b => [quote(b.getFieldValue('TEXT')), O.ATOMIC];
  }
  const shadow = n => ({ shadow: { type: 'math_number', fields: { NUM: n } } }), word = t => ({ shadow: { type: 'text', fields: { TEXT: t } } });
  // Short forms, such as [['rep', 4, [['go'], ['rt']]]], turned into Blockly's own format.
  const value = v => (typeof v === 'number' ? shadow(v) : typeof v === 'string' ? word(v) : { block: v.v ? { type: 'variables_get', fields: { VAR: { name: v.v } } } : v[0] === 'cmp' ? { type: 'logic_compare', fields: { OP: v[1] }, inputs: { A: value(v[2]), B: value(v[3]) } } : v[0] === 'ask' || v[0] === 'asknum' ? { type: v[0], fields: { Q: v[1] } } : { type: v[0], inputs: { A: value(v[1]), B: value(v[2]) } } });
  const chain = a => a.reduceRight((after, s) => {
    const [t, x, y, z, w] = s, b = { type: t };
    if (['fd', 'bk', 'right', 'left'].includes(t)) b.inputs = { N: value(x) }; if (t === 'col') b.fields = { C: x };
    if (t === 'rep') b.inputs = { N: value(x), DO: { block: chain(y) } }; if (t === 'for') { b.type = 'forto'; b.fields = { V: { name: x } }; b.inputs = { A: value(y), B: value(z), DO: { block: chain(w) } }; }
    if (t === 'set') { b.type = 'variables_set'; b.fields = { VAR: { name: x } }; b.inputs = { VALUE: value(y) }; } if (t === 'chg') { b.fields = { V: { name: x } }; b.inputs = { N: value(y) }; }
    if (t === 'print') b.inputs = { A: value(x) }; if (t === 'print2') b.inputs = { A: value(x), B: value(y) };
    if (t === 'if') { b.type = 'controls_if'; b.extraState = { hasElse: true }; b.inputs = { IF0: value(x), DO0: { block: chain(y) }, ELSE: { block: chain(z) } }; }
    if (after) b.next = { block: after }; return b;
  }, null);
  const load = (ws, list, x = 30) => {
    const names = [...new Set([...JSON.stringify(list).matchAll(/"(?:set|chg|for)","(\w+)"/g)].map(m => m[1]))], b = chain(list), fix = o => { if (o && typeof o === 'object') { for (const k of ['VAR', 'V']) if (o.fields?.[k]?.name) o.fields[k] = { id: o.fields[k].name }; Object.values(o).forEach(fix); } }; fix(b);
    Blockly.serialization.workspaces.load({ variables: names.map(n => ({ name: n, id: n })), blocks: { languageVersion: 0, blocks: [{ ...b, x, y: 30 }] } }, ws);
  };
  const k = (type, inputs) => ({ kind: 'block', type, ...(inputs ? { inputs } : {}) }), N = n => ({ N: shadow(n) }), AB = (a, b) => ({ A: shadow(a), B: shadow(b) }), cat = (name, colour, contents, custom) => ({ kind: 'category', name, colour, ...(custom ? { custom } : { contents }) });
  function toolbox(level) {
    if (level === 1) return { kind: 'flyoutToolbox', contents: [k('go'), k('rt'), k('lt'), k('rep', N(3)), k('col')] };
    const move = cat('Move', INK.move, [k('fd', N(50)), k('bk', N(50)), k('right', N(90)), k('left', N(90)), k('goto', { X: shadow(0), Y: shadow(0) })]), pen = cat('Pen', INK.look, [k('col'), k('size', N(5)), k('circ', N(40)), k('dot', N(20)), k('up'), k('down')]), vars = cat('Boxes', INK.vars, null, 'BOXES');
    if (level === 2) return { kind: 'categoryToolbox', contents: [move, pen, cat('Repeat', INK.loop, [k('rep', N(4))]), vars, cat('Numbers', INK.maths, [k('math_number'), k('math_arithmetic', AB(1, 1)), k('dice', AB(1, 6))])] };
    const think = cat('Decide', INK.think, [k('controls_if'), { kind: 'block', type: 'controls_if', extraState: { hasElse: true } }, k('logic_compare', AB(1, 1)), k('logic_operation'), k('logic_negate'), k('logic_boolean')]), talk = cat('Ask and print', INK.say, [k('print', { A: word('Hello') }), k('print2', { A: word('Hello'), B: word('') }), k('ask'), k('asknum'), k('text')]);
    const all = [talk, think, cat('Repeat', INK.loop, [k('rep', N(4)), k('forto', AB(1, 10)), k('controls_whileUntil')]), cat('Numbers', INK.maths, [k('math_number'), k('math_arithmetic', AB(1, 1)), k('whole', AB(20, 4)), k('rem', AB(20, 3)), k('dice', AB(1, 6))]), vars, move, pen, cat('My own blocks', INK.make, null, 'PROCEDURE')];
    return { kind: 'categoryToolbox', contents: level === 3 ? all.slice(0, 5) : [move, pen, ...all.slice(0, 5), all[7]] };
  }
  const toPython = ws => {
    let c = python.pythonGenerator.workspaceToCode(ws).replace(/^(?:\w+ = None\n)+/gm, '').replace(/^\s*global .*\n/gm, m => m).replace(/\n{3,}/g, '\n\n').trim();
    return (TURTLE.test(c) ? 'from turtle import *\n\n' : '') + c;
  };

  // ---------- Typing ----------
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const tint = t => esc(t).replace(/(#[^\n]*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|\b(def|return|for|in|while|if|elif|else|and|or|not|import|from|break|continue|pass|lambda|class|True|False|None|with|as|try|except)\b|\b(print|input|int|str|len|range|sum|min|max|sorted|round|list|dict|set|abs|zip|enumerate)(?=\()|\b(\d+(?:\.\d+)?)\b/g, (m, c, s, w, f, n) => `<i class="${c ? 'c' : s ? 's' : w ? 'k' : f ? 'f' : 'n'}">${m}</i>`);
  const listing = (code, at, mark = 'at') => el('div', { class: 'listing' }, code.split('\n').map((l, i) => el('div', { class: i + 1 === at ? mark : '' }, el('span', { 'aria-hidden': 'true' }, i + 1), el('code', { html: tint(l) || ' ' }))));
  function typing(onchange, label) {
    const area = el('textarea', { class: 'py', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': label }), back = el('pre', { 'aria-hidden': 'true' }), gut = el('div', { class: 'gut', 'aria-hidden': 'true' }); let bad = 0;
    const draw = () => { const n = area.value.split('\n').length; back.innerHTML = tint(area.value) + '\n '; gut.replaceChildren(...Array.from({ length: n }, (_, i) => el('span', { class: i + 1 === bad ? 'bad' : '' }, i + 1))); area.style.height = back.style.height = Math.max(13, n + 1) * 26 + 24 + 'px'; };
    const put = t => { area.focus(); if (!document.execCommand('insertText', false, t)) { area.setRangeText(t, area.selectionStart, area.selectionEnd, 'end'); area.dispatchEvent(new Event('input')); } };
    let tabOut = false;
    area.addEventListener('input', () => { bad = 0; draw(); onchange(); });
    area.addEventListener('keydown', e => {
      const at = area.selectionStart, before = area.value.slice(0, at), line = before.slice(before.lastIndexOf('\n') + 1);
      if (e.key === 'Escape') { tabOut = true; return; }
      if (e.key === 'Tab' && !tabOut && !e.shiftKey) { e.preventDefault(); put('    '); }
      else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.isComposing) { e.preventDefault(); put('\n' + /^ */.exec(line)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '')); }
      else if (e.key === 'Backspace' && at === area.selectionEnd && /^( {4})+$/.test(line)) { e.preventDefault(); area.setSelectionRange(at - 4, at); if (!document.execCommand('delete')) { area.setRangeText(''); area.dispatchEvent(new Event('input')); } }
      tabOut = false;
    });
    const keys = el('div', { class: 'keys' }, [['⇥', '    ', '4 spaces'], [':', ':'], ['( )', '()'], ['" "', '""'], ['=', ' = '], ['[ ]', '[]'], ['#', '# ']].map(([t, ins, l]) => btn(t, () => { put(ins); if (/^(\(\)|""|\[\])$/.test(ins)) area.setSelectionRange(area.selectionStart - 1, area.selectionStart - 1); }, 'key', { 'aria-label': `Type ${l || t}` })));
    return { node: el('div', { class: 'typing' }, el('div', { class: 'pybox' }, gut, el('div', { class: 'pyin' }, back, area)), keys), get: () => area.value, set: t => { area.value = t; bad = 0; draw(); }, mark: n => { bad = n || 0; draw(); }, focus: () => area.focus() };
  }

  // ---------- One editor ----------
  return function coder(box, { id, mission: M, level, done }) {
    const old = kept[id] || {}, typed = level > 3 && M, out = say(), cv = el('canvas', { class: 'page', width: 800, height: 800, role: 'img', 'aria-label': 'The robot’s drawing' }), printed = el('pre', { class: 'printed', role: 'log', 'aria-label': 'What the program printed' }), askbox = el('div'), detail = el('div'), stepper = el('div', { class: 'stepper' });
    let mode = typed ? 'python' : old.mode || 'blocks', ws = null, goal = null, busy = false, runNo = 0, fails = 0, solved = false;
    const alive = n => box.isConnected && n === runNo, draws = !M || M.kind === 'draw' || M.drawFn;
    const py = typing(() => { keep(id, { py: py.get() }); }, 'Your Python program'); py.set(old.py ?? M?.start ?? (M ? '' : EXAMPLES.Firework));
    const wsBox = el('div', { class: 'wsbox', tabindex: '-1' }), mirror = el('div', { class: 'mirror' }), pane = el('div', { class: 'pane' });
    const source = () => (mode === 'blocks' ? (ws ? toPython(ws) : '') : py.get());
    const refresh = () => { const c = source(); mirror.replaceChildren(el('p', { class: 'small-h' }, 'Your blocks in Python'), c ? listing(c) : el('p', { class: 'quiet' }, 'Drag a block onto the page. Its Python appears here.')); };
    async function openBlocks() {
      pane.replaceChildren(wsBox, mirror); if (ws) { Blockly.svgResize(ws); return refresh(); }
      wsBox.textContent = 'Getting the blocks ready…';
      try { await blocks(); } catch { wsBox.textContent = 'The blocks could not load. Check your connection and reload the page.'; return; }
      if (!box.isConnected || ws) return; wsBox.textContent = '';
      const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark') && matchMedia('(prefers-color-scheme: dark)').matches && document.documentElement.dataset.theme !== 'light';
      const css = dark ? { workspaceBackgroundColour: '#141c36', toolboxBackgroundColour: '#1f2a4d', toolboxForegroundColour: '#f2f6ff', flyoutBackgroundColour: '#2a3764', flyoutForegroundColour: '#f2f6ff', flyoutOpacity: 1, scrollbarColour: '#6f7fb3' } : { workspaceBackgroundColour: '#fffdf7', toolboxBackgroundColour: '#ffffff', toolboxForegroundColour: '#16213f', flyoutBackgroundColour: '#e2f6f2', flyoutForegroundColour: '#16213f', flyoutOpacity: 1, scrollbarColour: '#8b93ad' };
      const narrow = wsBox.clientWidth < 560;
      ws = Blockly.inject(wsBox, { toolbox: toolbox(M ? level : 4), renderer: 'zelos', theme: Blockly.Theme.defineTheme('ct' + dark, { name: 'ct' + dark, base: Blockly.Themes.Zelos, componentStyles: css, fontStyle: { family: 'Nunito, sans-serif', weight: '700', size: 12 } }), media: 'vendor/blockly/media/', sounds: false, comments: false, trashcan: true, horizontalLayout: narrow, zoom: { controls: true, wheel: false, startScale: narrow ? .72 : .85, minScale: .4, maxScale: 1.6 }, move: { scrollbars: true, drag: true, wheel: true }, grid: { spacing: 24, length: 2, colour: dark ? '#33426e' : '#e2dcc6', snap: false } });
      ws.registerButtonCallback('NEWBOX', () => nameBox()); ws.registerToolboxCategoryCallback('BOXES', w => { const v = w.getVariableMap().getAllVariables(), first = v[v.length - 1]; const f = n => ({ [n]: { id: first.getId() } }); return [{ kind: 'button', text: 'Make a new box', callbackkey: 'NEWBOX' }, ...(first ? [{ kind: 'block', type: 'variables_set', fields: f('VAR'), inputs: { VALUE: shadow(0) } }, { kind: 'block', type: 'chg', fields: f('V'), inputs: N(1) }, ...v.map(x => ({ kind: 'block', type: 'variables_get', fields: { VAR: { id: x.getId() } } }))] : [])]; });
      if (old.ws || kept[id]?.ws) try { Blockly.serialization.workspaces.load(kept[id].ws, ws); } catch { /* start with an empty page */ }
      else if (!M) load(ws, [['col', 'blue'], ['rep', 12, [['fd', 110], ['left', 150]]]], narrow ? 20 : 60);
      if (M && level === 2 && id === 'code-2-4' && !ws.getVariableMap().getAllVariables().length) ws.getVariableMap().createVariable('length');
      ws.addChangeListener(e => { if (e.isUiEvent) return; keep(id, { ws: Blockly.serialization.workspaces.save(ws) }); refresh(); }); refresh();
      new ResizeObserver(() => ws && box.isConnected && Blockly.svgResize(ws)).observe(wsBox);
    }
    const namer = el('div');
    const nameBox = () => { const inp = el('input', { id: id + '-box', maxlength: 20, size: 14, autocomplete: 'off' }); namer.replaceChildren(el('form', { class: 'row', onsubmit: e => { e.preventDefault(); const n = inp.value.trim().replace(/\s+/g, '_'); if (!/^[a-z_]\w*$/i.test(n)) return tell(out, 'Use letters for the name of a box, such as score.', 'try'); if (!ws.getVariableMap().getVariable(n)) ws.getVariableMap().createVariable(n); namer.replaceChildren(); ws.refreshToolboxSelection?.(); tell(out, `Your box “${n}” is ready under Boxes.`, 'good'); } }, el('label', { for: inp.id }, 'Name of the box'), inp, el('button', { class: 'btn' }, 'Make it'))); inp.focus(); };
    const tabs = el('div', { class: 'rounds' });
    const turn = m => { mode = m; keep(id, { mode }); tabs.replaceChildren(...[['blocks', 'Blocks'], ['python', 'Python']].map(([v, t]) => btn(t, () => { if (v === mode) return; if (v === 'python' && ws && (!py.get().trim() || (kept[id]?.from && kept[id].from === py.get()))) { const c = toPython(ws); py.set(c); keep(id, { py: c, from: c }); } turn(v); }, 'tab', { 'aria-pressed': String(v === m) })), m === 'python' && ws ? btn('Copy my blocks here', () => { const c = toPython(ws); py.set(c); keep(id, { py: c, from: c }); py.focus(); }, 'btn alt') : ''); if (m === 'blocks') openBlocks(); else pane.replaceChildren(py.node); };

    // The state of the page after a run
    const ghost = () => (M && draws ? goal?.show : null), clean = () => { printed.textContent = ''; askbox.replaceChildren(); detail.replaceChildren(); stepper.replaceChildren(); py.mark(0); };
    const target = async () => { if (!M || goal) return goal; const [r] = await run([{ code: M.solution, calls: M.calls || [], silent: true, inputs: (M.tests || [[]])[0] }]) || [{}]; if (!r.out && !r.draw) return null; goal = { ...r, show: M.drawFn ? r.calls[1].draw : r.draw }; return goal; };
    const ask = (prompt, go) => { const inp = el('input', { id: id + '-in', autocomplete: 'off', size: 16 }); askbox.replaceChildren(el('form', { class: 'row asker', onsubmit: e => { e.preventDefault(); go(inp.value); } }, el('label', { for: inp.id }, prompt || 'Type an answer'), inp, el('button', { class: 'btn' }, 'Enter'))); inp.focus({ preventScroll: true }); };
    const problem = (e, code) => { tell(out, explain(e), 'try'); if (mode === 'python') py.mark(e.line); else if (e.line) detail.append(listing(code, e.line)); if (e.type !== 'TooMuch') detail.append(el('p', { class: 'quiet' }, `Python says: ${e.type}: ${e.msg}`)); };
    const forever = () => tell(out, 'The program ran for 7 seconds without ending, so it was stopped. Is there a loop that never becomes false?', 'try');
    const buttons = on => { busy = on; go.disabled = step.disabled = on; stop.hidden = !on; go.lastChild.textContent = on ? 'Running…' : 'Run'; };
    async function launch(inputs = [], seed = 1 + Math.floor(Math.random() * 1e6)) {
      if (busy) return; const code = source(), n = ++runNo; clean();
      if (!code.trim()) return tell(out, mode === 'blocks' ? 'Drag some blocks onto the page first.' : 'Type a program first.', 'try');
      if (!worker) tell(out, 'Getting Python ready. This takes a few seconds the first time…'); else tell(out, ''); buttons(true);
      let R; try { await target(); R = await run([{ code, inputs, seed }]); } catch { buttons(false); return tell(out, 'Python could not start. Check your connection, then reload the page.', 'try'); }
      buttons(false); if (!alive(n)) return; if (!R) return forever();
      const [r] = R; tell(out, ''); printed.textContent = r.out; printed.hidden = !r.out;
      if (r.need != null) { if (draws) paint(cv, r.draw, r.bg, ghost()); return ask(r.need, v => launch([...inputs, v], seed)); }
      let off = false; if (draws) off = await play(cv, r.draw, r.bg, ghost(), () => alive(n)); if (!alive(n)) return;
      if (r.err) return problem(r.err, code);
      if (M) return judge(code, r, n);
      if (off) tell(out, 'Part of the drawing is outside the page. The page goes from −200 to 200 each way.', 'try'); else if (!r.out && !lines(r.draw).length && !r.draw.some(c => 'dtf'.includes(c[0]))) tell(out, 'The program ran, but it printed nothing and drew nothing.', 'try');
    }
    const win = () => { solved = true; tell(out, one(['You did it!', 'It works!', 'Well done!']) + ' ' + (M.kind === 'draw' ? 'The picture matches.' : 'Every check passed.'), 'good'); detail.replaceChildren(); done(); }, one = a => a[Math.floor(Math.random() * a.length)];
    const lose = t => { fails++; tell(out, t, 'try'); if (fails === 2) detail.append(el('p', { class: 'quiet' }, 'Stuck? Open a hint above, or use “Step by step”.')); };
    async function judge(code, r, n) {
      if (!goal) return; const need = () => { if (M.need && !r.built[M.need[0]]) { tell(out, M.need[1], 'try'); return false; } return true; };
      if (M.kind === 'draw') { const w = compare(r.draw, goal.draw); if (w) return lose(w); if (M.colour && !lines(r.draw).every(c => c[5] === M.colour)) return lose(`The shape is right. Now use the colour ${M.colour} before the robot moves.`); if (need()) win(); return; }
      buttons(true); const jobs = M.kind === 'io' ? M.tests.flatMap(t => [{ code, inputs: t, silent: true }, { code: M.solution, inputs: t, silent: true }]) : [{ code, calls: M.calls }, { code: M.solution, calls: M.calls }], T = await run(jobs); buttons(false); if (!alive(n)) return; if (!T) return forever();
      const trim = t => t.trim().split('\n').map(x => x.trim()).join('\n'); let rows, bad = null;
      if (M.kind === 'io') {
        rows = M.tests.map((t, i) => { const a = T[2 * i], b = T[2 * i + 1], ok = !a.err && a.need == null && trim(a.out) === trim(b.out); if (!ok && !bad) bad = a.err ? explain(a.err) : a.need != null ? 'The program asks more questions than it should.' : trim(a.out).toLowerCase().replace(/[^\w\n]/g, '') === trim(b.out).toLowerCase().replace(/[^\w\n]/g, '') ? 'The words are right. Check capital letters, spaces and full stops.' : t.length ? `When someone types ${t.join(' and then ')}, the result is not right yet.` : 'The list is not right yet. Compare it with the expected one.'; return [t.length ? t.join(', ') : 'Run', trim(b.out), a.err ? 'a mistake' : trim(a.out) || 'nothing', ok]; });
      } else {
        // A pair may come back as a list. The two numbers are what matters.
        const pair = t => (/^[[(]([-+.\de]+), ([-+.\de]+)[)\]]$/.exec(t) || []).slice(1).map(Number), same = (m, c) => m === c || (!!M.pair && pair(m).length === 2 && pair(m).every((v, i) => v === pair(c)[i]));
        const [a, b] = T; if (a.err && !a.calls?.length) return problem(a.err, code);
        rows = b.calls.map((c, i) => { const m = a.calls[i], slow = m && M.maxLooks && c.looks && m.looks > M.maxLooks, miss = m && M.drawFn ? compare(m.draw, c.draw) : m && !same(m.full, c.full) ? 'x' : '', ok = !!m && !miss && !slow; if (!ok && !bad) bad = !m ? explain(a.err || { type: '', msg: '' }) : slow ? (!miss && m.looks - m.copied <= M.maxLooks ? `Your search halves the list, but copying part of a list reads every item in that part. That made ${m.looks.toLocaleString('en')} looks. Keep the list as it is, and move low and high.` : `The answer is ${miss ? 'not right yet, and' : 'right, but'} the program took ${m.looks.toLocaleString('en')} looks at the items. Halving needs about 17 rounds.`) : M.drawFn ? miss : m.got === 'None' ? `${c.call.length > 50 ? 'The function' : c.call} gives nothing back. Does every path end in a return?` : `${c.call.length > 50 ? 'One check' : c.call} should give ${c.got}, but it gives ${m.got}.`; return [c.call.length > 64 ? c.call.slice(0, 60) + ' …' : c.call, M.drawFn ? 'the dotted picture' : c.got, !m ? 'a mistake' : M.drawFn ? (miss ? 'a different picture' : 'the same picture') : slow ? `${m.got}, too slowly` : m.got, ok]; });
        if (M.drawFn && bad) { const i = rows.findIndex(x => !x[3]); paint(cv, a.calls[i]?.draw || [], 'white', b.calls[i].draw); }
      }
      if (bad) lose(bad); else if (!need()) return; else win();
      detail.prepend(el('div', { class: 'scroll' }, el('table', { class: 'ptable checks2' }, el('tr', {}, [M.kind === 'io' ? 'Typed' : 'Check', 'Expected', 'Yours', ''].map(h => el('th', {}, h))), rows.slice(0, bad ? 9 : 4).map(([a, b, c, ok]) => el('tr', { class: ok ? 'ok' : 'no' }, el('td', {}, el('code', {}, a)), el('td', {}, el('code', {}, b)), el('td', {}, el('code', {}, c)), el('td', {}, ok ? '✓' : 'Not yet'))))));
    }
    async function slow() {
      if (busy) return; const code = source(), n = ++runNo; clean(); if (!code.trim()) return tell(out, 'Write a program first.', 'try');
      if (!worker) tell(out, 'Getting Python ready. This takes a few seconds the first time…'); buttons(true);
      let R; try { await target(); R = await run([{ code, trace: true, inputs: M?.tests?.[0] || ['7', '12', '10', '11'] }]); } catch { buttons(false); return tell(out, 'Python could not start. Check your connection, then reload the page.', 'try'); }
      buttons(false); if (!alive(n)) return; if (!R) return forever(); const [r] = R; if (r.err && !r.steps.length) return problem(r.err, code); if (!r.steps.length) return tell(out, 'There is nothing to step through yet.', 'try');
      // The last position is the end of the program: its last values, or the line that stopped it and the values at that moment.
      const S = r.steps, last = S.length, why = r.err ? explain(r.err).replace(/^Line (\d+): /, 'Line $1 stopped the program: ') : r.need != null ? `Line ${r.end[0]} is waiting for an answer${r.need.trim() ? ` to “${r.need.trim()}”` : ''}. This view has no more answers to fill in.` : '';
      const end = r.cut || [why ? r.end[0] : 0, r.end[1], r.end[2], r.out.length, r.draw.length], ending = r.cut ? `The view stops after 600 steps, before line ${r.cut[0]}. ${why ? 'Further on: ' + why : 'The program itself runs on to its end.'}` : why ? `${why} The boxes show the values at that moment.` : 'The program has ended.' + (end[2].length ? ' The boxes show the last values.' : '');
      const filled = r.used.length ? el('p', {}, r.used.length > 1 ? 'Your program asks for answers. This view fills them in: ' : 'Your program asks for an answer. This view fills it in: ', el('b', {}, r.used.join(', then ')), '.') : '';
      const view = el('div', { class: 'stepview' }), where = el('p', { class: 'quiet', role: 'status' }), range = el('input', { type: 'range', min: 0, max: last, value: 0, 'aria-label': 'Step', oninput: () => show(+range.value) }); let at = 0;
      const show = i => { at = Math.max(0, Math.min(last, i)); range.value = at; const s = S[at] || end, before = S.slice(0, at).reverse().find(x => x[1] === s[1]); where.textContent = at === last ? ending : `Step ${at + 1} of ${last}. Python is about to do line ${s[0]}${s[1] ? ` inside ${s[1]}` : ''}.`;
        view.replaceChildren(listing(code, s[0], at === last && why && !r.cut ? 'at stop' : 'at'), el('div', { class: 'boxes' }, el('p', { class: 'small-h' }, 'Boxes and their values'), s[2].length ? s[2].map(([a, b]) => { const was = before && before[2].find(x => x[0] === a); return el('div', { class: 'vbox' + (!was || was[1] !== b ? ' new' : '') }, el('b', {}, a), el('code', {}, b)); }) : el('p', { class: 'quiet' }, at === last ? 'None.' : 'No boxes yet.')));
        view.querySelector('.at')?.scrollIntoView({ block: 'nearest' }); printed.textContent = r.out.slice(0, s[3]); printed.hidden = !printed.textContent; if (draws) paint(cv, r.draw, r.bg, ghost(), s[4]); };
      stepper.replaceChildren(el('div', { class: 'row' }, btn('◀ Back', () => show(at - 1), 'btn alt'), btn('Next ▶', () => show(at + 1)), btn('Close', () => { stepper.replaceChildren(); }, 'btn alt')), filled, range, where, view); show(0); tell(out, '');
    }
    const go = btn([el('span', { 'aria-hidden': 'true' }, '▶ '), el('span', {}, 'Run')], () => launch(), 'btn run'), step = btn('Step by step', slow, 'btn alt'), stop = btn('Stop', () => { halt(); runNo++; buttons(false); tell(out, 'Stopped.'); }, 'btn alt', { hidden: true });
    const again = btn(M ? 'Start again' : 'Clear', () => { if (!again.dataset.sure) { again.dataset.sure = 1; again.textContent = 'Sure? Tap again'; setTimeout(() => { delete again.dataset.sure; again.textContent = M ? 'Start again' : 'Clear'; }, 3000); return; } clean(); tell(out, ''); if (mode === 'blocks') ws?.clear(); else py.set(M?.start || ''); keep(id, { py: py.get() }); if (draws) paint(cv, [], 'white', ghost()); }, 'btn alt');
    const save = btn('Save as a file', () => { const a = el('a', { href: URL.createObjectURL(new Blob([source() + '\n'], { type: 'text/x-python' })), download: `${id}.py` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }, 'btn alt');
    let hinted = 0; const hintBox = el('ol', { class: 'hints' }), hint = M ? btn('Give me a hint', () => { if (hinted < M.hints.length) { hintBox.append(el('li', {}, M.hints[hinted++])); hint.textContent = hinted < M.hints.length ? 'Another hint' : 'Show one way to do it'; return; } hint.hidden = true; const see = el('div', { class: 'oneway' }, el('p', {}, 'Here is one way. Read it, then close it and try from memory.'), M.answer && mode === 'blocks' ? btn('Put these blocks on my page', async () => { await blocks(); if (ws) { ws.clear(); load(ws, M.answer, 40); } }, 'btn alt') : '', listing(M.solution)); hintBox.after(see); }, 'btn alt') : '';
    const examples = !M ? el('div', { class: 'row' }, el('b', {}, 'Open an example:'), Object.entries(EXAMPLES).map(([n, c]) => btn(n, () => { py.set(c); keep(id, { py: c, from: c }); if (mode !== 'python') turn('python'); launch(); }, 'tab'))) : '';
    box.append(el('div', { class: 'coder' }, el('div', { class: 'left' }, typed ? '' : tabs, examples, pane, namer, el('div', { class: 'row' }, go, stop, step, again, save)), el('div', { class: 'right' }, draws ? cv : '', out, askbox, printed, detail, M ? el('div', { class: 'hintrow' }, hintBox, hint) : '')), stepper);
    printed.hidden = true; if (typed) pane.append(py.node); else turn(mode);
    if (draws) { paint(cv, [], 'white', null); if (M) target().then(() => { if (!runNo && box.isConnected) paint(cv, [], 'white', ghost()); }).catch(() => {}); } else start0();
    function start0() { if (!worker) start().catch(() => {}); }
  };
})();
