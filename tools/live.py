#!/usr/bin/env python3
"""May web/ be published? Not when it differs from the live site under the same build: phones keep a build until APP_BUILD changes.

  python3 tools/live.py https://name.github.io/repository/ [something new for each run]     exit code 1: not to be published
"""
import re, sys, time, urllib.error, urllib.request
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "web"
BUILD = "shared/js/build.js"


def fetch(url):
    """The file on the site, or None where there is none"""
    for wait in (2, 5, 10, None):
        try:
            with urllib.request.urlopen(url, timeout=20) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            err = e
        except OSError as e:
            err = e
        if wait is None:
            sys.exit(f"The live site cannot be read, so the build is not compared. Run the job again.\n  {url}: {err}")
        time.sleep(wait)


def differs(site, new=""):
    """The files that differ from the site's while the build is the same"""
    build = lambda b: re.search(rb'APP_BUILD = "([^"]+)"', b).group(1)
    live = fetch(site + BUILD + "?" + new)
    if live is None or build(live) != build((WEB / BUILD).read_bytes()):
        return []
    files = sorted(p.relative_to(WEB).as_posix() for p in WEB.rglob("*") if p.is_file())
    return [f for f in files if fetch(site + f + "?" + new) != (WEB / f).read_bytes()]


if __name__ == "__main__":
    bad = differs(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "")
    if bad:
        sys.exit("web/ has changed, but APP_BUILD in web/shared/js/build.js has not:\n  " + "\n  ".join(bad[:20]))
    print("Ready to publish.")
