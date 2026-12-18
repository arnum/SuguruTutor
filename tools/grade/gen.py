#!/usr/bin/env python3
"""Write the difficulty's numbers into the games' code.

  Suguru: tools/grade/weights.json -> web/suguru/js/gradew.js and java/src/SuguruGrade.java
  Sudoku: tools/grade/sudoku.json  -> web/sudoku/js/gradew.js
  Both:   tools/grade/techniques.json (the technique table) and tools/grade/techs.js (its questions, TT) -> the same files

The numbers sit between the markers "<gen:weights>" and "</gen:weights>"; nothing else in the files is touched.
To calibrate: edit weights.json (raise "fit"), run this script, run the parity test (JS and Java must give the same grade).

  python3 tools/grade/gen.py            write both files
  python3 tools/grade/gen.py --check    exit with an error if the files do not match weights.json
  python3 tools/grade/gen.py --zero trial,built   (only for testing) set the difference for the named pencil terms to 0
                                                  (with pencil then costs as much as without, for those terms)
  python3 tools/grade/gen.py --print-js [--weights file.json]   write only the JS block (used by features.js)
  python3 tools/grade/gen.py --game sudoku   only the one game (default: both)

The pencil terms are in weights.json as none and diff (per technique) and are written here as two rows:
  with pencil    = none - diff
  without pencil = none
(Until 17 Dec. 2026 a third row, as you used to play, was the base both were derived from with an anchor per technique.)
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "tools", "grade", "weights.json")
JS = os.path.join(ROOT, "web", "suguru", "js", "gradew.js")
JAVA = os.path.join(ROOT, "java", "src", "SuguruGrade.java")
# game -> (weight file, JS file, Java file or None)
GAMES = {
    "suguru": (SRC, JS, JAVA),
    "sudoku": (os.path.join(ROOT, "tools", "grade", "sudoku.json"), os.path.join(ROOT, "web", "sudoku", "js", "gradew.js"), None),
}
TECHS_SRC = os.path.join(ROOT, "tools", "grade", "techniques.json")
TECHS_JS = os.path.join(ROOT, "tools", "grade", "techs.js")
NTECH = 21
SCALARS = ["cap", "mem", "inner", "vis", "shapeSize", "shapeSizeCap", "shapeBent", "open", "openMid", "workPer", "workMid", "workLo", "workHi",
           "len", "loadOver", "loadTechRepeat", "loadScale", "loadWeight", "loadCountScale", "early",
           "singlesK", "singlesOptsW", "singlesOptsMid", "singlesOptsSpan", "singlesNarrowW", "singlesNarrowSpan",
           "singlesFirst", "singlesNakedW", "singlesNakedSpan"]
PEN = ["mem", "tech", "multi", "trial", "built", "repeat", "partial", "len"]


def num(x):
    if isinstance(x, bool):
        raise ValueError("bool")
    if float(x) == int(x) and not isinstance(x, float):
        return str(int(x))
    r = repr(float(x))
    return r[:-2] if r.endswith(".0") else r


def load(zero=(), src=SRC):
    w = json.load(open(src, encoding="utf-8"))
    assert len(w["recog"]) == NTECH and len(w["spot"]) == 5
    r = lambda x: round(x, 6) + 0.0
    P = w["pencil"]
    for k in PEN:
        none = P.get("none", {}).get(k, [0] * NTECH)
        d = [0] * NTECH if k in zero else P["diff"][k]
        assert len(none) == NTECH and len(d) == NTECH, k
        P[k] = [[r(a - x) for a, x in zip(none, d)], [r(a) for a in none]]
    # the aid model "price": a price per technique (unit, by its id in the technique table), the same for its methods;
    # rows [with pencil, without pencil] as for the pencil terms. Techniques not listed: 0.
    units = {u["id"]: u["methods"] for u in json.load(open(TECHS_SRC, encoding="utf-8"))["units"]}

    def per_method(d):
        out = [0.0] * NTECH
        for uid, v in d.items():
            assert uid in units, f"aidPrice: no technique {uid} in the technique table"
            for m in units[uid]:
                out[m] = v
        return out
    A = w.get("aidPrice", {})
    none, d = per_method(A.get("none", {})), per_method(A.get("diff", {}))
    w["aidPrice"] = [[r(a - x) for a, x in zip(none, d)], [r(a) for a in none]]
    return w


def load_techs():
    t = json.load(open(TECHS_SRC, encoding="utf-8"))
    codes = [u["code"] for u in t["units"]]
    assert len(set(codes)) == len(codes) and t["guess"] not in codes, "unit codes must be unique and not the guess code"
    ms = [m for u in t["units"] for m in u["methods"]]
    assert sorted(ms) == list(range(NTECH)), "every method belongs to exactly one unit"
    assert [m["m"] for m in t["methods"]] == list(range(NTECH)), "methods are listed in order 0..NTECH-1"
    for m in t["methods"]:
        if "within" in m:
            assert m["within"] in codes
    for game in GAMES:
        tx = t["texts"][game]
        for u in t["units"]:
            if game in u.get("games", list(GAMES)):
                assert u["id"] in tx["units"] and tx["units"][u["id"]].get("name"), f"{game}: unit {u['id']} needs a name"
                assert game in u.get("band", {}), f"{game}: unit {u['id']} needs a band"
    return t


def game_of(src):
    return next((g for g, (s, _, _) in GAMES.items() if os.path.abspath(s) == os.path.abspath(src)), "suguru")


def read_da():
    """the app's Danish texts, {English: Danish} (web/shared/js/lang/da.js)"""
    src = open(os.path.join(ROOT, "web", "shared", "js", "lang", "da.js"), encoding="utf-8").read()
    return {json.loads('"' + a + '"'): json.loads('"' + b + '"') for a, b in re.findall(r'^\s*"((?:[^"\\]|\\.)*)":\s*"((?:[^"\\]|\\.)*)",?\s*$', src, re.M)}


def techs_js(t, game):
    """the table as compact JS data for one game (the _about and _fields notes left out): each unit with its band and the
    game's texts (name, info, tip), each method with its texts (label, desc); followed by the questions (techs.js)"""
    tx = t["texts"][game]
    units = []
    for u in t["units"]:
        o = {k: v for k, v in u.items() if k != "band"}
        if game in u.get("band", {}):
            o["band"] = u["band"][game]
        o.update(tx["units"].get(u["id"], {}))
        units.append(o)
    methods = [dict({k: v for k, v in m.items() if k != "m"}, **tx["methods"].get(m["id"], {})) for m in t["methods"]]
    data = json.dumps({"guess": t["guess"], "guessText": tx["guess"], "units": units, "methods": methods}, ensure_ascii=False, separators=(", ", ": "))
    return ["// The technique table, from tools/grade/techniques.json:", "const TECHS = " + data + ";"] + open(TECHS_JS, encoding="utf-8").read().rstrip("\n").split("\n")


def js_block(w, src=SRC):
    arr = lambda a: "[" + ", ".join(num(x) for x in a) + "]"
    L = [f"// <gen:weights> Written by tools/grade/gen.py from tools/grade/{os.path.basename(src)}. Edit there, not here.",
         "// Pencil terms: [with pencil, without pencil], each a list per technique (without pencil = none, with pencil = none - diff).",
         "const GW = {",
         f"  fit: {w['fit']},",
         f"  aidModel: {json.dumps(w['aidModel'])},",
         f"  aidPrice: [{arr(w['aidPrice'][0])}, {arr(w['aidPrice'][1])}],",
         f"  recog: {arr(w['recog'])},",
         f"  link: {arr(w.get('link', [0] * NTECH))},",
         f"  spot: {arr(w['spot'])},"]
    for k in SCALARS:
        L.append(f"  {k}: {num(w[k])},")
    L.append("  pencil: {")
    for k in PEN:
        L.append(f"    {k}: [{arr(w['pencil'][k][0])}, {arr(w['pencil'][k][1])}],")
    L.append(f"    multiCap: {num(w['pencil']['multiCap'])},")
    L.append("  },")
    L.append("};")
    L += techs_js(load_techs(), game_of(src))
    L.append("// </gen:weights>")
    return "\n".join(L)


def java_block(w):
    # Java (the booklets) mirrors the aid models in SuguruGrade.aidWeights; a new one needs its Java first
    assert w["aidModel"] in ("terms", "price"), "java/src/SuguruGrade.java knows the aid models 'terms' and 'price'"
    arr = lambda a: "{" + ", ".join(num(x) for x in a) + "}"
    L = ["    // <gen:weights> Written by tools/grade/gen.py from tools/grade/weights.json. Edit there, not here.",
         "    // Pencil terms: [0] with pencil, [1] without pencil; each a list per technique (without pencil = none, with pencil = none - diff).",
         f"    static final int FIT = {w['fit']};",
         f"    static final String AID_MODEL = {json.dumps(w['aidModel'])};",
         f"    static final double[][] AID_PRICE = {{{arr(w['aidPrice'][0])}, {arr(w['aidPrice'][1])}}};",
         f"    static final double[] RECOG = {arr(w['recog'])};",
         f"    static final double[] LINK = {arr(w.get('link', [0] * NTECH))};",
         f"    static final double[] SPOT = {arr(w['spot'])};"]
    for k in SCALARS:
        L.append(f"    static final double W_{k} = {num(w[k])};")
    for k in PEN:
        L.append(f"    static final double[][] P_{k} = {{{arr(w['pencil'][k][0])}, {arr(w['pencil'][k][1])}}};")
    L.append(f"    static final double P_multiCap = {num(w['pencil']['multiCap'])};")
    t = load_techs()
    ia = lambda a: "{" + ", ".join(str(int(x)) for x in a) + "}"
    ba = lambda a: "{" + ", ".join("true" if x else "false" for x in a) + "}"
    unit_of = [0] * NTECH
    for u in t["units"]:
        for m in u["methods"]:
            unit_of[m] = u["code"]
    M = t["methods"]
    L += ["    // The technique table, from tools/grade/techniques.json: units in teaching order (codes never change; the order",
          "    // is the only order), and per method (technique number) its unit and flags. See rank() below.",
          f"    static final int GUESS = {t['guess']};",
          f"    static final int[] UNIT_ORDER = {ia([u['code'] for u in t['units']])};",
          "    static final int[][] UNIT_METHODS = {" + ", ".join(ia(u["methods"]) for u in t["units"]) + "};",
          "    static final String[] UNIT_ID = {" + ", ".join('"' + u["id"] + '"' for u in t["units"]) + "};",
          "    static final String[] UNIT_FAMILY = {" + ", ".join('"' + u["family"] + '"' for u in t["units"]) + "};",
          "    static final String[] UNIT_GAMES = {" + ", ".join('"' + ",".join(u.get("games", [])) + '"' for u in t["units"]) + "};",
          f"    static final int[] METHOD_UNIT = {ia(unit_of)};",
          f"    static final int[] METHOD_WEIGHT = {ia([m['weight'] for m in M])};",
          f"    static final boolean[] METHOD_PATTERN = {ba([m.get('pattern') for m in M])};",
          f"    static final boolean[] METHOD_INNER = {ba([m.get('inner') for m in M])};",
          f"    static final boolean[] METHOD_CHAIN = {ba([m.get('chain') for m in M])};",
          f"    static final boolean[] METHOD_BYLENGTH = {ba([m.get('byLength') for m in M])};",
          f"    static final int[] METHOD_WITHIN = {ia([m.get('within', 0) for m in M])};",
          f"    static final boolean[] METHOD_NAKED = {ba([m.get('naked') for m in M])};"]
    # the table's Suguru texts (15 Dec. 2026; before, written by hand in Java), and their Danish from the app's, so the
    # booklet names a technique as the app does. A text's "|context" is only for the translation.
    tx, da = t["texts"]["suguru"], read_da()
    shown = lambda s: s.split("|")[0]
    js = lambda s: json.dumps(shown(s), ensure_ascii=False)
    texts = [tx["units"].get(u["id"], {}).get("name", "") for u in t["units"]] + [tx["guess"]["name"]]
    texts += [tx["methods"].get(m["id"], {}).get(k, "") for m in M for k in ("label", "desc")]
    L += ["    // The table's texts for Suguru (names, labels, descriptions) and their Danish from web/shared/js/lang/da.js.",
          f"    static final String GUESS_NAME = {js(tx['guess']['name'])};",
          "    static final String[] UNIT_NAME = {" + ", ".join(js(tx["units"].get(u["id"], {}).get("name", "")) for u in t["units"]) + "};",
          f"    static final int[] UNIT_BAND = {ia([u.get('band', {}).get('suguru', 0) for u in t['units']])};",
          f"    static final boolean[] UNIT_VARIANT = {ba([u.get('variant') for u in t['units']])};",
          "    static final String[] METHOD_LABEL = {" + ", ".join(js(tx["methods"].get(m["id"], {}).get("label", "")) for m in M) + "};",
          "    static final String[] METHOD_DESC = {" + ", ".join(js(tx["methods"].get(m["id"], {}).get("desc", "")) for m in M) + "};",
          "    static final String[][] TEXT_DA = {"]
    pairs = [(shown(s), da[s]) for s in dict.fromkeys(texts) if s and s in da]
    L += [f"        {{{json.dumps(a, ensure_ascii=False)}, {json.dumps(b, ensure_ascii=False)}}}," for a, b in pairs] + ["    };"]
    L.append("    // </gen:weights>")
    return "\n".join(L)


def splice(path, block, indent):
    s = open(path, encoding="utf-8").read()
    pat = re.compile(r"^" + indent + r"// <gen:weights>.*?// </gen:weights>$", re.S | re.M)
    if not pat.search(s):
        sys.exit(f"markers missing in {path}")
    return s, pat.sub(lambda m: block, s, count=1)


def main():
    zero = ()
    if "--zero" in sys.argv:
        zero = tuple(sys.argv[sys.argv.index("--zero") + 1].split(","))
    if "--print-js" in sys.argv:
        src = sys.argv[sys.argv.index("--weights") + 1] if "--weights" in sys.argv else SRC
        print(js_block(load(zero, src), src))
        return
    only = sys.argv[sys.argv.index("--game") + 1] if "--game" in sys.argv else None
    changed = []
    for game, (src, js, java) in GAMES.items():
        if only and game != only:
            continue
        if not os.path.exists(src):
            continue
        w = load(zero, src)
        targets = [(js, js_block(w, src), "")] + ([(java, java_block(w), "    ")] if java else [])
        for path, block, ind in targets:
            old, new = splice(path, block, ind)
            if old != new:
                changed.append(os.path.relpath(path, ROOT))
                if "--check" not in sys.argv:
                    open(path, "w", encoding="utf-8").write(new)
    if "--check" in sys.argv:
        if changed:
            sys.exit("not up to date: " + ", ".join(changed))
        print("the weight files match the sources")
    else:
        print("written: " + (", ".join(changed) if changed else "nothing changed"))


if __name__ == "__main__":
    main()
