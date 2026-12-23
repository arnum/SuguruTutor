#!/usr/bin/env python3
"""The apps' file list (web/files.json) into the files that need it.

  python3 tools/files.py          write each app's index.html script block, sw.js build and file list, and worker.js imports
  python3 tools/files.py --check  exit 1 if any of them differs from what it would write, a listed file is missing,
                                  or a script in web/ is in no list (part of tools/check.py)

The list is by layer (base, data, core, app, ui, start); each layer may use only the layers before it. The worker loads
the pure layers (base, data, core), the same ones tools/lib/load.js loads for the tools. 28 Nov 2026.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, "web")
GAMES = ("suguru", "sudoku")


def manifest():
    with open(os.path.join(WEB, "files.json"), encoding="utf-8") as f:
        return json.load(f)


def scripts(m, game, layers=None):
    """The scripts of a game in load order, from web/ ({game} filled in)."""
    out = []
    for layer in m["layers"]:
        if layers is None or layer["id"] in layers:
            out += [p.replace("{game}", game) for p in layer["files"]]
    return out


def rel(p, game, depth):
    """A path from web/ as seen from web/<game>/ (depth 1) or web/<game>/js/ (depth 2)."""
    if p.startswith(game + "/"):
        p = p[len(game) + 1 :]
        return p[3:] if depth == 2 and p.startswith("js/") else p
    return "../" * depth + p


def blocks(m, game):
    """What files.py writes into each file of a game: [(path, pattern, replacement)]."""
    note = "tools/files.py writes this from web/files.json"
    tags = "\n".join(f'<script src="{rel(p, game, 1)}"></script>' for p in scripts(m, game))
    page = f"<!-- scripts: {note} -->\n{tags}\n<!-- /scripts -->"
    offline = m["offline"][game] + [w.replace("{game}", game) for w in m["workers"]] + [game + "/" + i for i in m["offline"]["icons"]]
    shell = ["./"] + ["./" + rel(p, game, 1) if p.startswith(game + "/") else rel(p, game, 1) for p in m["offline"][game]]
    shell += ["./" + rel(p, game, 1) if p.startswith(game + "/") else rel(p, game, 1) for p in scripts(m, game)]
    shell += ["./" + rel(w.replace("{game}", game), game, 1) if w.startswith("{game}") else rel(w, game, 1) for w in m["workers"]]
    shell += ["./" + i for i in m["offline"]["icons"]]
    sw = f"// {note}\nconst SHELL = [\n" + "".join(f'  "{s}",\n' for s in shell) + "];"
    with open(os.path.join(WEB, "shared", "js", "build.js"), encoding="utf-8") as f:
        build = re.search(r'const APP_BUILD = "([^"]+)"', f.read()).group(1)
    ver = f'// tools/files.py writes this from web/shared/js/build.js\nconst BUILD = "{build}";'
    imports = scripts(m, game, m["worker"])
    wk = f"// {note}: the pure layers\nimportScripts(\n" + "".join(f'  "{rel(p, game, 2)}",\n' for p in imports) + ");"
    return [
        (os.path.join(WEB, game, "index.html"), r"<!-- scripts: .*? -->\n.*?<!-- /scripts -->|(?:<script src=\"[^\"]*\"></script>\n)*<script src=\"[^\"]*main\.js\"></script>", page),
        (os.path.join(WEB, game, "sw.js"), r"// tools/files\.py writes this from web/shared/js/build\.js\nconst BUILD = \"[^\"]*\";", ver),
        (os.path.join(WEB, game, "sw.js"), r"(// tools/files\.py writes this from web/files\.json\n)?const SHELL = \[\n.*?\n\];", sw),
        (os.path.join(WEB, game, "js", "worker.js"), r"(// tools/files\.py writes this from web/files\.json: the pure layers\n)?importScripts\(\n.*?\n\);", wk),
    ], offline


def run(check):
    m = manifest()
    bad = []
    listed = set()
    for game in GAMES:
        todo, offline = blocks(m, game)
        listed |= set(scripts(m, game)) | {w.replace("{game}", game) for w in m["workers"]}
        for p in scripts(m, game) + offline:
            if not os.path.exists(os.path.join(WEB, p)):
                bad.append(f"listed but missing: web/{p}")
        for path, pattern, text in todo:
            with open(path, encoding="utf-8") as f:
                old = f.read()
            new, n = re.subn(pattern, lambda _: text, old, count=1, flags=re.S)
            if n != 1:
                bad.append(f"no block to write in {os.path.relpath(path, ROOT)}")
            elif new != old:
                if check:
                    bad.append(f"out of date: {os.path.relpath(path, ROOT)} (run python3 tools/files.py)")
                else:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(new)
                    print("wrote", os.path.relpath(path, ROOT))
    # every script in web/ is in a list (the service workers themselves excepted)
    for d, _, fs in os.walk(WEB):
        for fn in fs:
            p = os.path.relpath(os.path.join(d, fn), WEB).replace(os.sep, "/")
            if fn.endswith(".js") and fn != "sw.js" and p not in listed:
                bad.append(f"in no list: web/{p} (add it to web/files.json)")
    for b in bad:
        print(b)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(run("--check" in sys.argv))
