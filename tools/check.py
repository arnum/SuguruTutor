"""The checks that keep the foundations as they are (28 Nov. 2026). Run before a build; the deploy runs them too.

    python3 tools/check.py            everything: the static checks and a short headless run of both apps (about a minute)
    python3 tools/check.py --static   the static checks only (seconds, no browser)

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
Headless (Playwright for Python and Chrome): in both apps, a board per mode is made and played to the end, every
statistics tab opens, a guest's game and one in test mode leave your record unchanged, and export → import → export gives the same data. The
history is made in the run itself, so no one's own data is needed.
Exit code 1 if anything fails.
"""
import json, os, re, shutil, socket, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "web")
GAMES = ("suguru", "sudoku")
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

    # export → import on a new device → export
    e1 = A.evaluate("JSON.stringify(dataExport())")
    B = page(b, url, errs, game + " (new device)")
    B.evaluate("(t) => { dataImport(JSON.parse(t), (g) => typicalTimes(isMicro(g))); regradeOld() || statReset(); }", e1)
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
    if "--static" not in sys.argv:
        headless()
    print(f"\n{len(FAILS)} failed" if FAILS else "\nall checks pass")
    sys.exit(1 if FAILS else 0)


if __name__ == "__main__":
    main()
