"""Read exports into one row per move, for the statistics model (Skill, Focus, Performance).

Several exports are merged; a game that appears more than once is taken from the export with the most detail
(full moves before the per-move summary `route.ctx`). Usage: from moves import load; rows, games = load(paths).

A row: game id, end time (unix s), cells, level (the technique the move needed, as `moveLevel` in route.js), time in s,
places (how many places the move could be made), fill (share of the board filled before the move), length (chains and
what-ifs; 0 when the export has none), index in the game (0 = first move, the opening look), and whether the row comes
from full moves.
"""
import json
import os
import subprocess
from datetime import datetime


def _level(m):
    cls = m.get('cls')
    own = lambda: m.get('direct') if m.get('aheadSlow') else min(m.get('direct') or 13, m.get('ahead') or 13)
    if cls == 'easy':
        return own() if m.get('early') else m.get('avail')
    if cls == 'ahead':
        return m.get('ahead')
    if cls == 'harder':
        return own()
    if cls == 'guess':
        return 13
    return 0


def load(paths):
    """The exports merged as the app imports them, by exports.js (the app's own steps for older exports; per game the
    version that kept the most, the newest export on a tie)."""
    out = subprocess.run(["node", "-e", "process.stdout.write(JSON.stringify(require(process.argv[1]).loadExports(process.argv.slice(2))))",
                          os.path.join(os.path.dirname(os.path.abspath(__file__)), "exports.js")] + list(paths),
                         check=True, capture_output=True, text=True).stdout
    rows, games = [], []
    for g in json.loads(out):
        rank = 2 if g.get('moves') else 1
        t = datetime.fromisoformat(g['end'].replace('Z', '+00:00')).timestamp()
        cells = g['rows'] * g['cols']
        given = cells - (g.get('empty') or 0)
        games.append(dict(id=g['id'], t=t, ms=g['ms'], cells=cells, grade=g.get('value') or 0, hints=g.get('hints', 0),
                          hintTechs=g.get('hintTechs') or [], full=rank == 2, revealed=bool(g.get('revealed'))))
        if rank == 2:
            j = 0
            for m in g['moves']:
                if m.get('cls') == 'wrong' or not m.get('dt'):
                    continue
                L = _level(m)
                if not L:
                    continue
                b = m.get('b') or ''
                fill = (sum(ch != "0" for ch in b) / cells) if b else min(1.0, (given + j) / cells)
                rows.append(dict(g=g['id'], t=t, cells=cells, L=L, dt=m['dt'] / 1000, places=m.get('nAvail') or 1,
                                 fill=fill, len=m.get('len') or 0, i=j, full=True, cls=m.get('cls'),
                                 grade=g.get('value') or 0))
                j += 1
        else:
            for j, e in enumerate(g['route']['ctx']):
                if e[1] <= 0:
                    continue
                rows.append(dict(g=g['id'], t=t, cells=cells, L=e[0], dt=e[1] / 10, places=e[2],
                                 fill=min(1.0, (given + j) / cells), len=e[3] if len(e) > 3 else 0, i=j, full=False, cls=None,
                                 grade=g.get('value') or 0))
    return rows, games
