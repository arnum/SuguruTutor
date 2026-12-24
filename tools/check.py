"""The checks that keep the foundations as they are (28 Nov. 2026). Run before a build; the deploy runs them too.

    python3 tools/check.py            everything: the static checks, the tests and a short headless run of both apps (about two minutes)
    python3 tools/check.py --static   without the browser: the static checks and the tests (about a minute)

Static:
  - the translations: every text has its Danish, none is left over (tools/check_lang.py)
  - the generated files match their sources: weights and the technique table (tools/grade/gen.py --check), the apps' file
    lists (tools/files.py --check)
  - the look: the colours, icons and key words are the ones in tools/look/look.json, each with one meaning
    (tools/look/gen.py --check)
  - the technique guide's boards: every position right, the pictures up to date (tools/guide/build.js --check; needs Node)
  - no technique code is put in order as a number (a code is a name; the order is the table's: TT.harder, TT.rank, ...)
  - every stored key is in the data registry (DATA_KEYS in web/shared/js/data.js), and storage is only reached through it
  - the pure core (the layers the worker loads: web/files.json) does not touch the page, the storage or the app's state
  - no two scripts of an app give the same name to something of theirs (they share one namespace)
Tests (tools/test, Node, no browser): both apps on a page of their own, whose buttons can be tapped (page.js, dom.js).
Each file says at its top what it tests; TESTS below is the list (and speed, which runs last), and each runs for both games.
Headless (Playwright for Python and Chrome): in both apps, a board per mode is made and played to the end, every
statistics tab opens, a pause stops the game and not only the clock, the buttons stay where they are, a new build takes over
whole or not at all, a guest's game and one in test mode leave your record unchanged, and export → import → export gives the same data. The
history is made in the run itself, so no one's own data is needed.
Exit code 1 if anything fails.
"""
from concurrent.futures import ThreadPoolExecutor
import glob, http.server, io, json, os, re, shutil, socket, subprocess, sys, tarfile, tempfile, threading, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "web")
GAMES = ("suguru", "sudoku")
TESTS = {"games": "whole games", "cases": "single cases", "character": "the character sheet", "curios": "the curiosities",
         "kit": "codes and puzzles", "draw": "the drawing", "data": "the stored data",
         "modes": "training, trials, campaign and modes", "after": "after a game", "screens": "the screens around a game",
         "campaign": "the campaign, played", "stats": "the statistics", "tools": "the board's tools",
         "home": "the home screen", "settings": "the settings", "practice": "practice, played", "trial": "the timed trial"}  # tools/test
FAILS = []


def report(ok, what, detail=""):
    print(("ok    " if ok else "FAIL  ") + what + (": " + detail if detail and not ok else ""))
    if not ok:
        FAILS.append(what)


def run(*cmd):
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    return r.returncode, (r.stdout + r.stderr).strip()


def strip_js(src):
    """Comments and strings blanked, lines kept (so line numbers still fit)."""
    out = re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), src, flags=re.S)
    out = re.sub(r"//[^\n]*", "", out)
    return re.sub(r"`(?:\\.|[^`\\])*`|\"(?:\\.|[^\"\\\n])*\"|'(?:\\.|[^'\\\n])*'", lambda m: '""' + "\n" * m.group(0).count("\n"), out)


def app_js():
    """The apps' own scripts (not the generated ones, nor the language files)."""
    out = []
    for d in ["shared/js"] + [g + "/js" for g in GAMES]:
        for f in sorted(os.listdir(os.path.join(WEB, d))):
            if f.endswith(".js") and f not in ("app.js", "gradew.js", "statref.js", "statprof.js"):
                out.append(d + "/" + f)
    return out


# ---------------------------------------------------------------- static
def check_lang():
    code, out = run(sys.executable, "tools/check_lang.py")
    m = re.search(r"(\d+) missing, (\d+) unused, (\d+) with wrong placeholders", out)
    report(code == 0 and m and m.groups() == ("0", "0", "0"), "translations complete", out[:400])


def check_generated():
    code, out = run(sys.executable, "tools/grade/gen.py", "--check")
    report(code == 0, "weights and technique table generated from their sources", out[-400:])
    code, out = run(sys.executable, "tools/files.py", "--check")
    report(code == 0, "file lists generated from web/files.json", out[-400:])
    code, out = run(sys.executable, "tools/look/gen.py", "--check")
    report(code == 0, "colours, icons and words as in tools/look/look.json", out[-1500:])
    if shutil.which("node"):
        code, out = run("node", "tools/guide/build.js", "--check")
        report(code == 0, "the guide's boards right and up to date", out[-800:])
    else:
        print("skip  the guide's boards (no Node here)")


# Expressions that hold a technique code. Their order is the table's, so they are compared with TT (harder, max, rank, ...),
# never with <, >, <=, >= or by subtraction. A line that must (an old numbering, say) says why with "numeric:" in a comment.
TECH = r"(?:moveLevel\([^()]*\)|\b(?:\w+\.)?(?:L|tech|direct|avail|must|startAt|hardestLevel|hardL)\b|rating\.level|TT\.code\([^()]*\))"
OP = r"(?:<=|>=|<(?!=)|>(?!=)|(?<![-+])-(?![-=>]))"
# a technique on either side of an order comparison (the other side a number, another technique or a name holding one)
NUMERIC = [re.compile(TECH + r"\s*" + OP + r"\s*[\w(]"), re.compile(r"[\w)]\s*" + OP + r"\s*" + TECH)]


def check_numeric():
    """the apps' scripts and the Java (its comments and strings are written as in JS, so the same blanking does)"""
    hits = []
    java = [os.path.join("..", "java", "src", f) for f in sorted(os.listdir(os.path.join(ROOT, "java", "src"))) if f.endswith(".java")]
    for f in app_js() + java:
        raw = open(os.path.join(WEB, f), encoding="utf-8").read().split("\n")
        for i, line in enumerate(strip_js("\n".join(raw)).split("\n")):
            if "numeric:" in raw[i]:
                continue
            for p in NUMERIC:
                m = p.search(line)
                if m:
                    hits.append(f"{os.path.relpath(os.path.join(WEB, f), ROOT)}:{i + 1} {m.group(0)}")
                    break
    report(not hits, "no technique code put in order as a number", "; ".join(hits[:6]))


def check_keys():
    data = open(os.path.join(WEB, "shared/js/data.js"), encoding="utf-8").read()
    block = data[data.index("const DATA_KEYS = {") : data.index("};", data.index("const DATA_KEYS = {"))]
    keys = set(re.findall(r"^\s*(\w+):\s*\{", block, re.M))
    used, raw = {}, []
    for f in app_js():
        src = open(os.path.join(WEB, f), encoding="utf-8").read()
        for m in re.finditer(r"(?:store\.(?:get|set|del|has|remove)|keyOf)\(\s*[\"']([^\"']+)[\"']", src):
            used.setdefault(m.group(1), f)
        # storage itself only in data.js (the registry) and i18n.js (the language, read before anything else)
        if f not in ("shared/js/data.js", "shared/js/i18n.js"):
            for i, line in enumerate(strip_js(src).split("\n")):
                if re.search(r"\blocalStorage\b", line):
                    raw.append(f"{f}:{i + 1}")
    missing = sorted(f"{k} ({f})" for k, f in used.items() if k not in keys)
    report(not missing, "every stored key in the data registry", ", ".join(missing))
    report(not raw, "storage reached only through the registry's keys", ", ".join(raw[:6]))


# The app's state and the page, by their own names. i18n.js reads the language setting and translates the page: the
# worker loads it for tr(), and only the page calls the parts that touch it.
PAGE = re.compile(r"(?<![.\w$])(document|window|localStorage|sessionStorage|games|settings|ui|meta|store)\b(?!\s*:)")
PAGE_OK = {"shared/js/i18n.js"}


def check_names():
    """the scripts of an app share one namespace: a function with a name that is taken replaces the other without a word"""
    man = json.load(open(os.path.join(WEB, "files.json"), encoding="utf-8"))
    hits = []
    for game in GAMES:
        owner = {}
        for f in [p.replace("{game}", game) for layer in man["layers"] for p in layer["files"]]:
            for name in re.findall(r"^(?:async )?(?:function\*?|const|let|var|class) ([\w$]+)", strip_js(open(os.path.join(WEB, f), encoding="utf-8").read()), re.M):
                if name in owner:
                    hits.append(f"{name} ({owner[name]}, {f})")
                owner[name] = f
    report(not hits, "every global name has one owner", "; ".join(sorted(set(hits))[:6]))


def check_core():
    man = json.load(open(os.path.join(WEB, "files.json"), encoding="utf-8"))
    hits = []
    for layer in man["layers"]:
        if layer["id"] not in man["worker"]:
            continue
        for f in layer["files"]:
            for p in sorted({f.replace("{game}", g) for g in GAMES}):
                if p in PAGE_OK:
                    continue
                for i, line in enumerate(strip_js(open(os.path.join(WEB, p), encoding="utf-8").read()).split("\n")):
                    m = PAGE.search(line)
                    if m:
                        hits.append(f"{p}:{i + 1} {m.group(1)}")
    report(not hits, "the pure core free of the page, storage and app state", "; ".join(hits[:6]))


# ---------------------------------------------------------------- tests
def check_tests():
    """every file for both games, as many at a time as there are processors: with more, each gets so little time that its waits run out"""
    if not shutil.which("node"):
        return report(False, "tests", "need Node")
    cpus = len(os.sched_getaffinity(0)) if hasattr(os, "sched_getaffinity") else os.cpu_count() or 2
    run = lambda job: subprocess.run(["node", f"tools/test/{job[0]}.js", job[1]], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    jobs = [(f, g) for f in TESTS for g in GAMES]
    with ThreadPoolExecutor(cpus) as pool:
        for (f, g), r in zip(jobs, pool.map(run, jobs)):
            report(r.returncode == 0, f"{g}: tests, {TESTS[f]}", r.stdout.strip()[-1500:])
    for g in GAMES:  # last and one at a time, so that nothing else takes the computer's time
        r = subprocess.run(["node", "tools/test/speed.js", g], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        report(r.returncode == 0, f"{g}: tests, the speed", r.stdout.strip()[-1500:])


# ---------------------------------------------------------------- headless
# Plays the board in progress to the end: each number where the tutor's easiest step puts it, with a human-like time.
AUTOPLAY = """async () => {
  const tu = createTutor(E.makeGeometry(P.rows, P.cols), P.region);
  const known = P.givens.map((v, i) => entries[i] || v);
  for (let k = 0; k < 400 && !solved; k++) {
    const h = tu.easiest(known);
    if (!h) break;
    clockAcc += 2500 + 2000 * TT.rank(h.hardestLevel);
    selected = h.cell;
    input(h.v);
    known[h.cell] = h.v;
    if (k % 8 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  return solved;
}"""


# what a finished board leaves behind
SAVED = "JSON.stringify([games.length, store.get('campaign', null), store.get('trials', null), store.get('training', null)])"


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def wait(pg, cond, secs):
    t0 = time.time()
    while time.time() - t0 < secs:
        try:
            if pg.evaluate(cond):
                return True
        except Exception:  # the page is (re)loading
            pass
        time.sleep(0.25)
    return False


def headless():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        report(False, "headless run", "needs Playwright for Python (pip install playwright)")
        return
    port = free_port()
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--directory", WEB], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    chrome = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"]) if chrome else p.chromium.launch()
            for game in GAMES:
                one_app(b, f"http://127.0.0.1:{port}/{game}/index.html", game)
                updates(b, game)
                windows(b, f"http://127.0.0.1:{port}/{game}/index.html", game)
                published(b, game)
            b.close()
    finally:
        srv.terminate()


def page(b, url, errs, tag):
    pg = b.new_context(viewport={"width": 400, "height": 860}, service_workers="block").new_page()
    pg.on("pageerror", lambda e: errs.append(f"{tag}: {e}"))
    pg.on("console", lambda m: errs.append(f"{tag}: {m.text}") if m.type == "error" and "Failed to load resource" not in m.text else None)
    pg.goto(url)
    wait(pg, "typeof go === 'function' && typeof games !== 'undefined'", 15)
    return pg


def places(pg, game):
    """the pencil and the colours move no button: a second tap meets what the first one did"""
    pg.evaluate("() => { importCode(P.code); if (noteMode) $('noteBtn').click(); }")
    where = "JSON.stringify([...document.querySelectorAll('#pad, #pad button, .tools button')].map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }))"
    size = pg.viewport_size
    for w, h in ((390, 664), (1000, 800), (844, 390)):  # a phone, a tablet, a phone on its side
        pg.set_viewport_size({"width": w, "height": h})
        pg.wait_for_timeout(400)  # the screen has slid in
        plain = pg.evaluate(where)
        for name, sel, bar in (("pencil", "#noteBtn", "#penBar"), ("colours", "#chainBtn", "#chainBar")):
            pg.evaluate(f"() => document.querySelector('{sel}').click()")
            on, shown = pg.evaluate(where), pg.evaluate(f"!document.querySelector('{bar}').hidden")
            pg.evaluate(f"() => document.querySelector('{sel}').click()")
            report(shown and on == plain, f"{game}: no button moves with the {name} at {w}×{h}", f"{plain[:160]} -> {on[:160]}")
    pg.set_viewport_size(size)


def suppose(b, url, game):
    """a Suppose begun by a finger anywhere on a number goes on, and nothing moves under it. With real touches: a click made by the
    script never meets what came up under the finger"""
    for lang in ("en", "da"):
        ctx = b.new_context(viewport={"width": 390, "height": 664}, has_touch=True, locale=lang)
        pg = ctx.new_page()
        pg.goto(url)
        wait(pg, "typeof go === 'function' && view === 'home'", 20)
        code = json.load(open(os.path.join(ROOT, "tools", "test", "boards.json"), encoding="utf-8"))[game][1]
        where = "JSON.stringify([...document.querySelectorAll('#pad, #pad button, .tools button')].map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }))"
        bad = []
        pg.evaluate("(c) => importCode(c)", code)
        pg.wait_for_timeout(400)  # the screen has slid in
        plain = pg.evaluate(where)
        for k in range(pg.evaluate("document.querySelectorAll('#pad button').length")):
            for part in (0.1, 0.5, 0.95):
                pg.evaluate("(c) => { importCode(c); selected = P.givens.findIndex((g, i) => !g && regionSize[i] === Math.max(...regionSize)); supArm(true); }", code)
                box = pg.evaluate("(k) => { const x = document.querySelectorAll('#pad button')[k], r = x.getBoundingClientRect(); return x.disabled ? null : [r.left + r.width / 2, r.top, r.height]; }", k)
                if not box:
                    continue
                pg.touchscreen.tap(box[0], box[1] + part * box[2])
                pg.wait_for_timeout(30)
                if not pg.evaluate("!!sup && sup.way === 1") or pg.evaluate(where) != plain:
                    bad.append((k + 1, part, pg.evaluate("$('msg').textContent")))
        report(not bad, f"{game}, {lang}: a Suppose begun with a finger goes on, and no button moves", str(bad[:4]))
        rows = "new Set([...document.querySelectorAll('#supBar button:not([hidden])')].map((x) => x.getBoundingClientRect().top)).size === 1 && [...document.querySelectorAll('#supBar button:not([hidden])')].every((x) => x.scrollWidth <= x.clientWidth) && $('msgLine').offsetHeight <= 22 && $('supBar').getBoundingClientRect().bottom <= 664"
        fits = [pg.evaluate(rows)]
        pg.evaluate("() => supOther()")
        fits += [pg.evaluate(rows)]
        pg.evaluate("() => { const i = entries.findIndex((v, i) => !v && !P.givens[i]); selected = i; input(1); }")
        fits += [pg.evaluate(rows)]
        report(all(fits), f"{game}, {lang}: how it ends is one row, on the screen of a small phone", str(fits))
        # what is said over the numbers during a game fits in its line (train.js's tasks have room for more)
        said = set()
        for f in sorted(glob.glob(os.path.join(WEB, "shared", "js", "*.js"))):
            if f.endswith("train.js"):
                continue
            src = open(f, encoding="utf-8").read()
            for m in re.finditer(r"setMsg\(", src):
                i = j = m.end()
                depth = 1
                while depth:
                    depth += {"(": 1, ")": -1}.get(src[j], 0)
                    j += 1
                said |= {json.loads('"' + t + '"') for t in re.findall(r'tr\(\s*"((?:[^"\\]|\\.)*)"', src[i:j])}
        long = pg.evaluate("""(said) => { supEnd('drop'); const v = { cell: 'b1', v: 4, d: 5, n: 12, k: 3, time: '12:34', flavour: 'Hardcore', tech: TT.lower(TT.code('pairs')), why: tr(APP.id === 'sudoku' ? 'The column already has {v} in {nb}.' : 'The region already has {v} in {nb}.', { v: 4, nb: 'b2' }) };
          return said.map((t) => (setMsg(tr(t, v), ''), $('msg').offsetHeight > 22 ? $('msg').textContent : '')).filter(Boolean); }""", sorted(said))
        report(len(said) > 15 and not long, f"{game}, {lang}: what is said during a game fits in one line", "; ".join(long[:5]))
        src = open(os.path.join(ROOT, "web/shared/js/train.js"), encoding="utf-8").read()
        asks = re.findall(r'tr\("([^"]+)"', src[src.index("function trainAsk") : src.index("function trainMarks")])
        tall = pg.evaluate("""(ks) => { const w = $('supWhat'); w.hidden = false; w.className = 'supwhat task'; w.innerHTML = '<i class="supdot"></i><span></span>';
          return ks.filter((k) => ((w.lastChild.textContent = tr(k, { v: 5 })), w.offsetHeight > 43)); }""", asks)
        report(len(asks) > 4 and not tall, f"{game}, {lang}: a training task fits in two lines", "; ".join(tall))
        ctx.close()


class Site:
    """web/ as a server gives it, in one build and then the next: root is the folder served, lost a file that does not come through"""

    def __init__(self, root):
        site = self
        self.root, self.lost, self.down = root, None, False
        self.asked = 0  # how often the lost file was asked for

        class Handler(http.server.SimpleHTTPRequestHandler):
            def translate_path(self, path):
                return os.path.join(site.root, path.split("?")[0].lstrip("/"))

            def end_headers(self):
                self.send_header("Cache-Control", "max-age=600")  # as GitHub Pages does
                super().end_headers()

            def do_GET(self):
                del self.headers["If-Modified-Since"]  # it goes by the second, and two builds can be made in the same one
                if site.lost and site.lost in self.path:
                    site.asked += 1
                    return self.connection.close()
                if site.down:
                    return self.connection.close()
                try:
                    super().do_GET()
                except OSError:  # the browser has gone on to another page
                    pass

            def log_message(self, *a):
                pass

        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.port = self.srv.server_port


def updates(b, game):
    """two builds after each other on one phone: the new one takes over whole, on the home screen, or the old one goes on"""
    tmp = tempfile.mkdtemp()
    try:
        for build in ("test-a", "test-b"):
            d = os.path.join(tmp, build)
            shutil.copytree(WEB, d)
            for f, name in (("shared/js/build.js", "APP_BUILD"), (game + "/sw.js", "BUILD")):
                with open(os.path.join(d, f), encoding="utf-8") as h:
                    src = h.read()
                with open(os.path.join(d, f), "w", encoding="utf-8") as h:
                    h.write(re.sub(rf'const {name} = "[^"]*"', f'const {name} = "{build}"', src))
        site = Site(os.path.join(tmp, "test-a"))
        ctx = b.new_context()
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        url = f"http://127.0.0.1:{site.port}/{game}/index.html"
        runs = lambda build: wait(pg, f"typeof APP_BUILD !== 'undefined' && APP_BUILD === '{build}' && view === 'home'", 10)
        stored = lambda build: wait(pg, f"caches.open('{game}-{build}').then((c) => c.keys()).then((k) => k.length > 50)", 10)
        pg.goto(url)
        ok = runs("test-a") and stored("test-a") and wait(pg, "navigator.serviceWorker.ready.then(() => true)", 5)
        site.down = True
        pg.goto(url)
        report(ok and runs("test-a"), f"{game}: opens without a network after the first visit", "; ".join(errs[:3]))
        site.down, site.lost, site.root = False, "kit.js", os.path.join(tmp, "test-b")
        site.asked = 0
        pg.goto(url)
        ok = wait(pg, "true", 5) and any(time.sleep(0.25) or site.asked for _ in range(40))
        pg.wait_for_timeout(500)
        report(ok and runs("test-a") and not errs and not pg.evaluate("!!SW_REG.waiting"), f"{game}: a new build with a file lost on the way leaves the old one running", "; ".join(errs[:3]))
        site.lost = None
        pg.goto(url)
        pg.evaluate("() => go('settings')")
        ok = wait(pg, "!!SW_REG && !!SW_REG.waiting", 15)
        pg.wait_for_timeout(300)
        report(ok and pg.evaluate("APP_BUILD") == "test-a", f"{game}: a new build waits until you are on the home screen")
        pg.evaluate("() => go('home')")
        report(runs("test-b") and not errs, f"{game}: and takes over there, whole", "; ".join(errs[:3]))
        pg.evaluate("() => (window.stays = 1)")
        pg.wait_for_timeout(700)
        site.down = True
        ok = pg.evaluate("window.stays") == 1
        pg.goto(url)
        report(ok and runs("test-b") and [k for k in pg.evaluate("caches.keys()") if not k.endswith("-fonts")] == [f"{game}-test-b"], f"{game}: loaded once, it is the only one on the phone", str(pg.evaluate("caches.keys()")))
        ctx.close()
        site.srv.shutdown()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


PLAY = "(n) => { P.solution.forEach((v, i) => { if (n && !solved && !value(i)) n--, (noteMode = false), (selected = i), input(v); }); saveCurrent(); }"
PLACED = "typeof entries !== 'undefined' ? entries.filter(Boolean).length : -1"


def boards(game):
    with open(os.path.join(ROOT, "tools", "test", "boards.json"), encoding="utf-8") as h:
        return json.load(h)[game]


def windows(b, url, game):
    """the app in two windows side by side: the one opened or tapped last is live, the other is covered, and no move is lost"""
    ctx = b.new_context(viewport={"width": 390, "height": 664}, service_workers="block", locale="en")
    errs, w = [], []
    for _ in range(2):
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(url)
        wait(pg, "typeof go === 'function' && view === 'home'", 15)
        w.append(pg)
        if len(w) == 1:
            pg.evaluate("(c) => importCode(c)", boards(game)[1])
            pg.evaluate(PLAY, 3)
    one, two = w
    covered = "!!document.getElementById('otherCover')"
    ok = wait(one, covered, 5) and not two.evaluate(covered) and two.evaluate(PLACED) == 3
    report(ok, f"{game}: a second window has the game as it is, and the first is covered")
    two.evaluate("() => go('game')")
    two.evaluate(PLAY, 2)
    one.keyboard.press("1")
    one.mouse.click(195, 300)  # anywhere: the whole window is the button
    ok = wait(one, "typeof view !== 'undefined' && view === 'game' && !document.getElementById('otherCover')", 10)
    report(ok and one.evaluate(PLACED) == 5 and wait(two, covered, 5), f"{game}: a tap goes on there, at the board, with the other's moves", str(one.evaluate(PLACED)))
    one.evaluate(PLAY, 1)
    two.evaluate("() => saveCurrent()")
    two.close()
    one.reload()
    wait(one, "typeof go === 'function' && view === 'home'", 10)
    report(one.evaluate(PLACED) == 6 and not errs, f"{game}: the covered one saves nothing", f"{one.evaluate(PLACED)} {errs[:3]}")
    ctx.close()


def published(b, game):
    """this version comes over the one last pushed, with a window of the old one still open and played in"""
    tmp = tempfile.mkdtemp()
    try:
        tar = subprocess.run(["git", "-c", "safe.directory=*", "archive", "origin/main", "web"], cwd=ROOT, capture_output=True)
        old, new = os.path.join(tmp, "old"), WEB
        if tar.returncode == 0:
            with tarfile.open(fileobj=io.BytesIO(tar.stdout)) as t:
                t.extractall(old)
        read = lambda d: open(os.path.join(d, "shared/js/build.js"), encoding="utf-8").read()
        if tar.returncode or read(os.path.join(old, "web")) == read(new):
            print(f"  --  {game}: the update from the version last pushed: there is none here to come from")
            return
        main = os.path.join(old, "web/shared/js/main.js")  # up to 2026-12-18b the worker was tried on localhost, now on 127.0.0.1
        with open(main, encoding="utf-8") as h:
            src = h.read()
        with open(main, "w", encoding="utf-8") as h:
            h.write(src.replace('location.hostname === "localhost"))', 'location.hostname === "127.0.0.1"))'))
        site = Site(os.path.join(old, "web"))
        ctx = b.new_context(viewport={"width": 390, "height": 664}, locale="en")
        errs = []
        build = re.search(r'"([^"]*)"', read(new)[read(new).index("APP_BUILD") :]).group(1)
        url = f"http://127.0.0.1:{site.port}/{game}/index.html"
        one = ctx.new_page()
        one.goto(url)
        wait(one, "typeof go === 'function' && view === 'home'", 15)
        wait(one, "navigator.serviceWorker.ready.then(() => true)", 10)
        one.evaluate("(c) => importCode(c)", boards(game)[1])
        one.evaluate(PLAY, 99)
        wait(one, "solved && games.length === 1 && !!games[0].moves", 15)
        one.wait_for_timeout(900)
        one.evaluate("(c) => { closeSheet(); importCode(c); }", boards(game)[0])
        one.evaluate(PLAY, 3)
        site.root = new
        two = ctx.new_page()
        two.on("pageerror", lambda e: errs.append(str(e)))
        two.goto(url)
        ok = wait(two, f"typeof APP_BUILD !== 'undefined' && APP_BUILD === '{build}' && view === 'home'", 20)
        ok = ok and wait(two, "navigator.serviceWorker.getRegistration().then((r) => !!r && !r.installing && !r.waiting && !!r.active && !r.active.scriptURL.includes('?b='))", 15)
        two.wait_for_timeout(1000)  # (the new worker has loaded the page again)
        errs.clear()  # (a first page mixed from two builds loads itself again: main.js)
        kept = "games.length === 1 && games[0].solved && !!games[0].moves"
        report(ok and wait(two, kept + " && !REGRADING", 20) and two.evaluate(PLACED) == 3 and not errs, f"{game}: comes over the published version with the games and the board", f"{ok} {two.evaluate(PLACED)} {errs[:3]}")
        was = one.evaluate("typeof APP_BUILD !== 'undefined' ? APP_BUILD : ''")
        # the old window goes on, in a Suppose: its game is saved in the old shape
        if was != build:
            one.evaluate("() => { if (view !== 'game') go('game'); const i = P.givens.findIndex((g, k) => !g && !entries[k]); supArm(true); selected = i; input(P.solution[i]); saveCurrent(); }")
        two.goto(url)
        wait(two, "typeof go === 'function' && view === 'home' && !REGRADING", 20)
        two.evaluate("() => { go('game'); if (sup) supEnd('drop'); }")
        report(two.evaluate(kept) and two.evaluate(PLACED) == 3 and not errs, f"{game}: a window of the old version, still played in, spoils nothing ({'left open' if was != build else 'it was loaded again'})", f"{two.evaluate(PLACED)} {errs[:3]}")
        ctx.close()
        site.srv.shutdown()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def pause(pg, game):
    """a pause: real taps and keys do nothing to the game until you tap the board, and it does not follow you to the next puzzle"""
    deal = "() => { importCode(P.code); const i = P.givens.findIndex((g) => !g); selected = i; renderAll(); }"
    state = "JSON.stringify([entries, notes, meta.moves, meta.hints, noteMode, chainOn(), !!meta.autoOn, supArmed, !!hint])"
    cover = "!!document.getElementById('pauseCover')"
    pg.set_default_timeout(5000)
    pg.evaluate(deal)
    pg.click("#timer")
    ok = pg.evaluate(cover)
    before = pg.evaluate(state)
    for sel in ("#pad button:not(:disabled)", "#noteBtn", "#chainBtn", "#supBtn", "#undoBtn", "#hintBtn"):
        box = pg.locator(sel).first.bounding_box()
        pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    for key in ("1", "2", "n", "Backspace", "Control+z"):
        pg.keyboard.press(key)
    pg.wait_for_timeout(100)
    after = pg.evaluate(state)
    report(ok and after == before, f"{game}: nothing is played during a pause", f"{before[-120:]} -> {after[-120:]}")
    pg.click("#pauseCover")
    pg.locator("#pad button:not(:disabled)").first.click()
    report(not pg.evaluate(cover) and pg.evaluate("entries.some(Boolean)"), f"{game}: after a pause the game goes on")
    pg.click("#timer")
    pg.click("#menuBtn")
    pg.click("#mCheck")
    report(not pg.evaluate(cover) and pg.evaluate("clockSince !== null"), f"{game}: Check for errors ends a pause")
    pg.evaluate("() => setPause(true)")
    ok = pg.evaluate(cover)
    pg.evaluate(deal)
    report(ok and not pg.evaluate(cover) and pg.evaluate("clockSince !== null"), f"{game}: the next puzzle is not covered by the last one's pause")
    pg.evaluate("() => { P = null; go('home'); }")


def one_app(b, url, game):
    errs = []
    A = page(b, url, errs, game)
    # small boards at the low bands, so the run takes seconds
    A.evaluate("() => { ui.sizeIdx = 0; ui.level = 2; store.set('ui', ui); }")

    def board(what, start, made="view === 'game' && !!P && !!P.solution && !solved", play=True):
        n0 = A.evaluate(SAVED)
        A.evaluate(start)
        ok = wait(A, made, 60)
        if ok and play:  # kept: in the history, or in the mode's own record (campaign, trials, training)
            ok = A.evaluate(AUTOPLAY) and wait(A, f"{SAVED} !== {json.dumps(n0)}", 10)
        report(ok, f"{game}: {what}" + (" made and played" if play else " made"))

    for mode in ("manual", "relax", "challenge", "learn"):
        board(mode, f"() => {{ go('new'); ui.mode = '{mode}'; renderNew(); document.getElementById('startBtn').click(); }}")
    board("daily puzzle", "() => startDaily()")
    board("timed trial", "() => { go('new'); ui.mode = 'trial'; renderNew(); document.getElementById('startBtn').click(); }")
    board("training", "() => trainStart(TT.code('pairs'))")
    board("campaign", "() => { go('camp'); campStart(); }")
    A.evaluate("() => go('practice')")
    report(wait(A, "view === 'practice' && document.querySelectorAll('#practiceBody [data-train]').length > 0", 10), f"{game}: the practice screen opens")

    # the guide: every technique opens with its pictures
    A.evaluate("() => { openGuide(3); document.querySelectorAll('.gd').forEach((d) => (d.open = true)); }")
    report(wait(A, "view === 'guide' && document.querySelectorAll('.gd').length > 10 && [...document.querySelectorAll('.gd')].every((d) => d.querySelectorAll('svg').length > 1)", 10), f"{game}: every technique in the guide opens")

    # the statistics: every tab opens
    A.evaluate("() => { go('stats'); }")
    ok = wait(A, "!REGRADING && !!statRec()", 60)
    tabs = A.evaluate("[...document.querySelectorAll('#statTabs button')].map((t) => t.dataset.k)")
    empty = []
    for t in tabs:  # each click rebuilds the bar, so each tab is looked up anew
        A.evaluate(f"() => document.querySelector('#statTabs button[data-k=\"{t}\"]').click()")
        if not wait(A, f"ui.statsTab === '{t}' && document.getElementById('statTabs').nextElementSibling !== null", 5):
            empty.append(t)
    report(ok and len(tabs) > 0 and not empty, f"{game}: every statistics tab opens ({len(tabs)} tabs)", "not shown: " + ", ".join(empty))

    # a guest plays: your games and record are untouched
    mine = A.evaluate("JSON.stringify([games.map((g) => g.id), store.get('statrec', null)])")
    A.evaluate("() => { store.set('guest', { on: true, last: Date.now() }); }")
    A.reload()
    wait(A, "typeof GUEST !== 'undefined' && GUEST && typeof go === 'function'", 15)
    ok = A.evaluate("GUEST && games.length === 0")
    board("guest game", "() => { go('new'); ui.mode = 'manual'; renderNew(); document.getElementById('startBtn').click(); }")
    # the band's own way out; it reloads the page, so the click comes after this call returns, and the wait is for the
    # new page (window.oldPage is gone)
    A.evaluate("() => { window.oldPage = true; endGuest(); setTimeout(() => document.getElementById('cOk').click(), 0); }")
    wait(A, "!window.oldPage && typeof GUEST !== 'undefined' && !GUEST && typeof statRec === 'function' && !!statRec()", 30)
    back = A.evaluate("JSON.stringify([games.map((g) => g.id), store.get('statrec', null)])")
    report(ok and back == mine, f"{game}: a guest's game leaves your games and record unchanged")
    report(A.evaluate("Object.keys(localStorage).filter((k) => k.includes('.guest.')).length") == 0, f"{game}: no guest data left")

    # test mode: everything on a copy, and your own keys are untouched to the letter
    own = f"JSON.stringify(Object.keys(localStorage).filter((k) => !/\\.test(\\.|$)/.test(k)).sort().map((k) => [k, localStorage.getItem(k)]))"
    n = A.evaluate("games.length")
    A.evaluate("() => { window.oldPage = true; startTest(); setTimeout(() => document.getElementById('cOk').click(), 0); }")
    wait(A, "!window.oldPage && typeof TEST !== 'undefined' && !!TEST && typeof go === 'function' && !!document.getElementById('modeBand')", 30)
    ok = A.evaluate("!!TEST && games.length") == n
    before = A.evaluate(own)
    board("test mode game", "() => { P = null; go('new'); ui.mode = 'manual'; renderNew(); document.getElementById('startBtn').click(); }")
    ok = ok and A.evaluate(own) == before and A.evaluate("games.length") == n + 1
    A.evaluate("() => { window.oldPage = true; endTest(); setTimeout(() => document.getElementById('cOk').click(), 0); }")
    wait(A, "!window.oldPage && typeof TEST !== 'undefined' && !TEST && typeof statRec === 'function' && !!statRec()", 30)
    back = A.evaluate("JSON.stringify([games.map((g) => g.id), store.get('statrec', null)])")
    report(ok and back == mine, f"{game}: a game in test mode leaves your own data unchanged")
    report(A.evaluate("Object.keys(localStorage).filter((k) => k.includes('.test')).length") == 0, f"{game}: no test data left")

    places(A, game)
    pause(A, game)
    suppose(b, url, game)

    # export → import on a new device → export
    e1 = A.evaluate("JSON.stringify(dataExport())")
    B = page(b, url, errs, game + " (new device)")
    B.evaluate("(t) => { dataImport(JSON.parse(t)); regradeOld() || statReset(); }", e1)
    wait(B, "!REGRADING && !!statRec()", 120)
    a, c = json.loads(e1), json.loads(B.evaluate("JSON.stringify(dataExport())"))
    same = []
    for k in a:
        if k in ("exported", "build"):
            continue
        x, y = a.get(k), c.get(k)
        if k == "history":
            x, y = sorted(json.dumps(g, sort_keys=True) for g in x), sorted(json.dumps(g, sort_keys=True) for g in y)
        if x != y:
            same.append(k)
    report(not same and len(a["history"]) > 0, f"{game}: export → import → export gives the same data ({len(a['history'])} games)", "differs: " + ", ".join(same))
    report(not errs, f"{game}: no errors on the page", "; ".join(errs[:4]))


def main():
    check_lang()
    check_generated()
    check_numeric()
    check_keys()
    check_core()
    check_names()
    check_tests()
    if "--static" not in sys.argv:
        headless()
    print(f"\n{len(FAILS)} failed" if FAILS else "\nall checks pass")
    sys.exit(1 if FAILS else 0)


if __name__ == "__main__":
    main()
