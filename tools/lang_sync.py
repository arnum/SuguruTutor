"""Keeps the Danish texts in step with the code (web/shared/js/lang/da.js).

    python3 tools/lang_sync.py [NEW.json]

Drops the translations that tools/check_lang.py reports as unused, adds the ones in NEW.json (a JSON object: English text
→ Danish text; texts already there are left as they are), and prints check_lang's report, so what is still missing shows.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DA = os.path.join(ROOT, "web", "shared", "js", "lang", "da.js")
CHECK = [sys.executable, os.path.join(ROOT, "tools", "check_lang.py")]
KEY = re.compile(r'^\s*("(?:[^"\\]|\\.)*")\s*:')


def main():
    add = json.load(open(sys.argv[1], encoding="utf-8")) if len(sys.argv) > 1 else {}
    report = subprocess.run(CHECK, capture_output=True, text=True).stdout
    unused = {l[len("  unused: ") :] for l in report.split("\n") if l.startswith("  unused: ")}
    keep = []
    for line in open(DA, encoding="utf-8").read().split("\n"):
        m = KEY.match(line)
        if m and json.loads(m.group(1)) in unused:
            continue
        keep.append(line)
    s = "\n".join(keep)
    have = {json.loads(m.group(1)) for m in re.finditer(KEY.pattern, s, re.M)}
    new = [(k, v) for k, v in add.items() if k not in have]
    i = s.rindex("};")
    s = s[:i] + "".join(f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},\n" for k, v in new) + s[i:]
    open(DA, "w", encoding="utf-8").write(s)
    print(f"{len(unused)} unused removed, {len(new)} added")
    print(subprocess.run(CHECK, capture_output=True, text=True).stdout[:3000])


if __name__ == "__main__":
    main()
