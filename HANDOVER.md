# Handover from the claude.ai chat (9 Dec. 2026)

This work moved here from a long claude.ai chat. CLAUDE.md has the standing rules and routines. This file covers only
the move, so read it once and delete it when it no longer helps.

## Where things stand
- **Build 2026-12-09a** is published to both artifacts: Suguru version `1796807677-6a49` and Sudoku `1796807694-7d0a`,
  with 56 files each. CHANGELOG.md has no `## Next build` yet; add it at the top with the first change.
- **Nothing is half done.** The next planned work is "Next: training (talk of 3 Dec.)" in TODO.md. The numbers still
  waiting for data are in TUNING.md.
- **Git:** the folder is a repository (GitHub `arnum/SuguruTutor`, branch `main`); commit when the user asks. The
  folder is a Windows folder, which Claude Code's Linux side sees as root's, so git there needs
  `-c safe.directory=*` (the user's own git on Windows does not).

## The saved games
- **The apps keep their games in the browser** where they are played, in each artifact's own storage. Moving the
  development here does not touch them, and a new build keeps them.
- **`exports/` holds copies:** every Suguru export the user sent, from 12 Nov. to 9 Dec. 2026. Together they are 405
  games, the last one played on 8 Dec. Games played later need a new export from the app (Settings → Data → Export
  statistics), saved here as `exports/suguru-DATE.json`.
- **No Sudoku export was ever sent.** Export from the Sudoku app if its games should be analysed too.
- **Storage belongs to one address.** The GitHub Pages copy of the app (see Publishing) starts with no games. Import an
  export there to bring them along.

## Local only (in .gitignore)
- `exports/`: the game data, kept out of git because a repository can become public. For Claude Code on the web,
  which works from a GitHub repository, use a private repository and remove the line from .gitignore, or upload the
  exports in that session.
- `scratch/`: one-off scripts from the chat. Run them from the repository root.
  - `shots.py` takes phone-size screenshots of an app with the newest export imported, for example
    `python3 scratch/shots.py 'home:document.title'`. Its options are listed in its header.
  - `pick_colour.py` holds the OKLab helpers (ΔE, contrast) used to choose colours against `tools/look/look.json`.
  - `an/` holds the analyses of 7–9 Dec.: the grading experiments (candidate density, first use), interruptions, and
    the shape of the time. Their results are in TUNING.md and CHANGELOG.md, so these are only for redoing them.
- `tools/grade/hodoku/hodoku.jar`: HoDoKu, a third-party program that `compare.py` uses for the Sudoku check.

## What the tools need
- `python3` and `node`.
- For `tools/check.py`'s headless run: Playwright for Python (`pip install playwright`) and a Chrome or Chromium.
  Either set `CHROME=/path/to/chrome`, have `/usr/bin/google-chrome`, or run `playwright install chromium`.
  `--static` skips the browser.
- A JDK for `java/` and for HoDoKu.

## Publishing
Step 4 of "Releasing" in CLAUDE.md uses claude.ai's artifact tools. If this session does not have them, it stops
after the zip, and there are two ways on from there:
- **The artifacts:** upload `suguru-repo.zip` to a claude.ai chat that has the artifact tools, and publish from there.
  The games stay where they are.
- **GitHub Pages:** push to `main`. The workflow publishes `web/` once the checks pass. It is a new address, so its
  games start empty (see above).
