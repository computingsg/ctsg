// Runs a student's Python away from the page, so that a program that never ends cannot freeze it.
// The page sends { id, job } and gets { id, res } back. code.js stops this worker if a program takes too long.
import { loadPyodide } from './vendor/pyodide/pyodide.mjs';

const HARNESS = `
import sys, json, math, types, random, traceback, ast

class NeedInput(BaseException): pass
class TooMuch(BaseException): pass

COLOURS = set('''black white red green blue yellow orange purple pink brown gray grey cyan magenta gold navy teal
lime maroon olive silver turquoise violet indigo coral salmon crimson tomato skyblue lightblue darkblue lightgreen
darkgreen darkred darkorange khaki beige tan chocolate plum orchid hotpink deeppink royalblue steelblue forestgreen
seagreen limegreen lavender ivory slategray dimgray lightgray lightgrey darkgray'''.split())

class Page:
    """What the turtles have drawn: a list of simple commands for the page to paint."""
    def __init__(self): self.cmds, self.bg = [], 'white'
    def add(self, *c):
        if len(self.cmds) > 20000: raise TooMuch('draw')
        self.cmds.append(c)

page = Page()

def colour(*c):
    if len(c) == 1 and isinstance(c[0], (tuple, list)): c = tuple(c[0])
    if len(c) == 3:
        k = 1 if max(c) > 1 else 255
        return '#%02x%02x%02x' % tuple(max(0, min(255, round(v * k))) for v in c)
    s = c[0]
    if isinstance(s, str):
        t = s.lower().replace(' ', '')
        if t in COLOURS: return t
        if len(t) in (4, 7) and t[0] == '#' and all(x in '0123456789abcdef' for x in t[1:]): return t
    raise ValueError(f'bad color string: {s}')

def number(n):
    if isinstance(n, bool) or not isinstance(n, (int, float)): raise TypeError(f'the turtle needs a number, not {n!r}')
    return n

class Turtle:
    def __init__(self, *a, **k):
        self.x = self.y = self.h = 0.0
        self.down, self.pen, self.fill, self.size, self.path, self.start, self.seen = True, 'black', 'black', 3, None, 0, True
    def _go(self, x, y):
        page.add('l' if self.down else 'm', round(self.x, 3), round(self.y, 3), round(x, 3), round(y, 3), self.pen, self.size, self.h)
        self.x, self.y = round(x, 9) + 0.0, round(y, 9) + 0.0
        if self.path is not None: self.path.append((round(x, 3), round(y, 3)))
    def forward(self, d): number(d); r = math.radians(self.h); self._go(self.x + d * math.cos(r), self.y + d * math.sin(r))
    def backward(self, d): self.forward(-number(d))
    def left(self, a): self.h = (self.h + number(a)) % 360; page.add('h', self.x, self.y, self.x, self.y, '', 0, self.h)
    def right(self, a): self.left(-number(a))
    def goto(self, x, y=None):
        if y is None: x, y = x
        self._go(float(number(x)), float(number(y)))
    def setx(self, x): self.goto(x, self.y)
    def sety(self, y): self.goto(self.x, y)
    def setheading(self, a): self.h = number(a) % 360; page.add('h', self.x, self.y, self.x, self.y, '', 0, self.h)
    def home(self): self.goto(0, 0); self.setheading(0)
    def penup(self): self.down = False
    def pendown(self): self.down = True
    def isdown(self): return self.down
    def pensize(self, w=None):
        if w is None: return self.size
        self.size = number(w)
    def pencolor(self, *c):
        if not c: return self.pen
        self.pen = colour(*c)
    def fillcolor(self, *c):
        if not c: return self.fill
        self.fill = colour(*c)
    def color(self, *c):
        if not c: return self.pen, self.fill
        if len(c) == 2: self.pen, self.fill = colour(c[0]), colour(c[1])
        else: self.pen = self.fill = colour(*c)
    def begin_fill(self): self.path, self.start = [(round(self.x, 3), round(self.y, 3))], len(page.cmds)
    def end_fill(self):
        if self.path: page.add('f', self.path, self.fill, self.start)
        self.path = None
    def circle(self, r, extent=360, steps=None):
        number(r); n = steps or max(8, min(72, int(abs(extent) / 6)))
        turn = extent / n; side = 2 * r * math.sin(math.radians(turn / 2))
        self.h += turn / 2
        for _ in range(n): self.forward(side); self.h += turn
        self.h = (self.h - turn / 2) % 360
    def dot(self, size=8, *c): page.add('d', round(self.x, 3), round(self.y, 3), number(size), colour(*c) if c else self.pen)
    def write(self, text, move=False, align='left', font=('Arial', 14, 'normal')): page.add('t', round(self.x, 3), round(self.y, 3), str(text), self.pen, font[1] if len(font) > 1 else 14, align)
    def clear(self): page.cmds.clear()
    def reset(self): self.clear(); self.__init__()
    def position(self): return self.x, self.y
    def xcor(self): return self.x
    def ycor(self): return self.y
    def heading(self): return self.h
    def towards(self, x, y): return math.degrees(math.atan2(y - self.y, x - self.x)) % 360
    def distance(self, x, y): return math.hypot(x - self.x, y - self.y)
    def hideturtle(self): self.seen = False; page.add('v', 0)
    def showturtle(self): self.seen = True; page.add('v', 1)
    def speed(self, *a): pass
    def shape(self, *a): pass
    fd, bk, back, lt, rt = forward, backward, backward, left, right
    setpos = setposition = goto
    seth, pu, up, pd, down_ = setheading, penup, penup, pendown, pendown
    width, pos, ht, st = pensize, position, hideturtle, showturtle

class Screen:
    def bgcolor(self, *c): page.bg = colour(*c)
    def __getattr__(self, n): return lambda *a, **k: None

def fresh_turtle():
    m, t = types.ModuleType('turtle'), Turtle()
    for n in dir(Turtle):
        if n[0] != '_' and callable(getattr(Turtle, n)): setattr(m, 'down' if n == 'down_' else n, getattr(t, n))
    m.Turtle, m.Pen, m.Screen, m.bgcolor = Turtle, Turtle, Screen, Screen().bgcolor
    for n in ('done', 'mainloop', 'exitonclick', 'tracer', 'update', 'title', 'setup', 'delay'): setattr(m, n, lambda *a, **k: None)
    sys.modules['turtle'] = m

class Out:
    def __init__(self): self.s = ''
    def write(self, t):
        self.s += t
        if len(self.s) > 20000: raise TooMuch('print')
        return len(t)
    def flush(self): pass

class Counted(list):
    """A list that counts how often a program looks inside it."""
    looks = 0
    def __getitem__(self, i): Counted.looks += 1; return super().__getitem__(i)
    def __iter__(self): Counted.looks += len(self); return super().__iter__()
    def __contains__(self, v): Counted.looks += len(self); return super().__contains__(v)
    def index(self, *a): Counted.looks += len(self); return super().index(*a)

def show(v):
    try: r = repr(v)
    except Exception: r = '?'
    return r if len(r) < 90 else r[:86] + ' ...'

def run(code, inputs=(), trace=False, seed=1, calls=(), silent=False):
    """Runs one program and reports what it printed and drew, and the line of any mistake."""
    global page
    page = Page(); fresh_turtle(); random.seed(seed)
    out, given, steps, res = Out(), list(inputs), [], dict(err=None, need=None)
    def ask(prompt=''):
        if not given:
            res['need'] = str(prompt); raise NeedInput()
        v = given.pop(0)
        if not silent: out.write(f'{prompt}{v}\\n')
        return v
    ns = {'__name__': '__main__', 'input': ask}
    def tracer(f, ev, arg):
        if f.f_code.co_filename != 'main.py': return None
        if ev == 'line':
            if len(steps) >= 600: res['cut'] = True; sys.settrace(None); return None
            vs = {k: show(v) for k, v in f.f_locals.items() if k[0] != '_' and k != 'input' and not isinstance(v, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, types.MethodType, type))}
            steps.append([f.f_lineno, f.f_code.co_name if f.f_code.co_name != '<module>' else '', list(vs.items())[:12], len(out.s), len(page.cmds)])
        return tracer
    old, sys.stdout = sys.stdout, out
    try:
        prog = compile(code, 'main.py', 'exec')
        if trace: sys.settrace(tracer)
        try: exec(prog, ns)
        finally: sys.settrace(None)
        res['calls'] = []
        for c in calls:
            page.cmds.clear(); Counted.looks = 0
            if trace: sys.settrace(tracer)
            try: v = eval(c, {**ns, 'Counted': Counted})
            finally: sys.settrace(None)
            res['calls'].append(dict(call=c, got=show(v), full=repr(v)[:3000], looks=Counted.looks, draw=list(page.cmds)))
    except NeedInput: pass
    except TooMuch as e: res['err'] = dict(type='TooMuch', msg=str(e), line=None)
    except SystemExit: pass
    except BaseException as e:
        line = getattr(e, 'lineno', None) if isinstance(e, SyntaxError) else None
        if line is None:
            for f in traceback.extract_tb(e.__traceback__):
                if f.filename == 'main.py': line = f.lineno
        msg = ''.join(traceback.TracebackException(type(e), e, e.__traceback__).format_exception_only()).strip().split('\\n')[-1]
        res['err'] = dict(type=type(e).__name__, msg=msg.split(': ', 1)[-1], line=line)
    finally: sys.stdout = old
    res.update(out=out.s, draw=page.cmds, bg=page.bg, steps=steps)
    return res

def work(job):
    j = json.loads(job)
    return json.dumps([run(**r) for r in j])
`;

const ready = loadPyodide({ indexURL: new URL('./vendor/pyodide/', import.meta.url).href }).then(py => { py.runPython(HARNESS); return py.globals.get('work'); });
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e) }));
onmessage = async ({ data: { id, job } }) => { const work = await ready; postMessage({ started: id }); postMessage({ id, res: JSON.parse(work(JSON.stringify(job))) }); };
