"""Read exports into one row per move, for the statistics model (Skill, Focus, Performance).

Several exports are merged; a game that appears more than once is taken from the export with the most detail
(full moves, then the step log the app keeps when it clears them, then the per-move summary `route.ctx`). Every game is
read through its step log (exports.js loadSteps: the app's own smStepLog, made from the moves where there are moves), so
a move's level and time are the ones the statistics read (16 Dec. 2026: before, this file had its own copy of the
level rule, which took the codes for rungs, and read the times without the error marking).
Usage: from moves import load; rows, games = load(paths).

A row: game id, end time (unix s), cells, level (the technique the move needed, as `moveLevel` in route.js), time in s,
places (how many places the move could be made), fill (share of the board filled before the move), length (chains and
what-ifs; 0 when the export has none), index in the game (0 = first move, the opening look), and whether the row comes
from the moves or their step log (else the per-move summary).
"""
import json
import os
import subprocess
from datetime import datetime

# the guess's level (the technique table's "guess")
GUESS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'grade', 'techniques.json')))['guess']


def load(paths):
    """The exports merged as the app imports them, by exports.js (the app's own steps for older exports; per game the
    version that kept the most, the newest export on a tie)."""
    out = subprocess.run(["node", "-e", "process.stdout.write(JSON.stringify(require(process.argv[1]).loadSteps(process.argv.slice(2))))",
                          os.path.join(os.path.dirname(os.path.abspath(__file__)), "exports.js")] + list(paths),
                         check=True, capture_output=True, text=True).stdout
    rows, games = [], []
    for g in json.loads(out):
        log = g.get('stepLog')
        t = datetime.fromisoformat(g['end'].replace('Z', '+00:00')).timestamp()
        cells = g['rows'] * g['cols']
        given = cells - (g.get('empty') or 0)
        games.append(dict(id=g['id'], t=t, ms=g['ms'], cells=cells, grade=g.get('played') or 0, hints=g.get('hints', 0),
                          hintTechs=g.get('hintTechs') or [], full=bool(log), revealed=bool(g.get('revealed'))))
        if log:
            # [N, U, flags, t, own, wrong, places, len, filled, D] (statmodel.js smStepLog); a hint has no level of its
            # own (8), a guess is GUESS (16)
            j = 0
            for e in log:
                f, own = e[2], e[4]
                L = 0 if f & 8 else GUESS if f & 16 else e[1]
                if not own or not L:
                    continue
                rows.append(dict(g=g['id'], t=t, cells=cells, L=L, dt=own / 1000, places=e[6] or 1, fill=e[8] / cells,
                                 len=e[7] or 0, i=j, full=True, grade=g.get('played') or 0))
                j += 1
        else:
            for j, e in enumerate(g['route']['ctx']):
                if e[1] <= 0:
                    continue
                rows.append(dict(g=g['id'], t=t, cells=cells, L=e[0], dt=e[1] / 10, places=e[2],
                                 fill=min(1.0, (given + j) / cells), len=e[3] if len(e) > 3 else 0, i=j, full=False,
                                 grade=g.get('played') or 0))
    return rows, games
