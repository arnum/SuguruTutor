// Service worker for Sudoku (sudoku/): a build is served as a whole, from the phone, with or without a network.
// A new build is stored next to the old one, every file or none, and takes over when the app says so (home.js takeBuild: on the
// home screen, with nothing going on). Never file by file: an old page with a new script does not start (23 Dec. 2026: before,
// each file came from the network when it answered in time, else from the phone).
// tools/files.py writes this from web/shared/js/build.js
const BUILD = "2026-12-23a";
const CACHE = "sudoku-" + BUILD;
const FONTS = "sudoku-fonts";
// tools/files.py writes this from web/files.json
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "../shared/css/app.css",
  "./js/app.js",
  "../shared/js/build.js",
  "../shared/js/lang/da.js",
  "../shared/js/i18n.js",
  "../shared/js/lz.js",
  "../shared/js/icons.js",
  "./js/game.js",
  "./js/gradew.js",
  "./js/statref.js",
  "./js/statprof.js",
  "../shared/js/kit.js",
  "./js/engine.js",
  "../shared/js/tutor.js",
  "../shared/js/grade.js",
  "../shared/js/rating.js",
  "./js/code.js",
  "../shared/js/route.js",
  "../shared/js/statmodel.js",
  "../shared/js/focus.js",
  "../shared/js/skill.js",
  "../shared/js/perf.js",
  "../shared/js/curios.js",
  "../shared/js/character.js",
  "../shared/js/trytask.js",
  "../shared/js/traingen.js",
  "../shared/js/data.js",
  "../shared/js/core.js",
  "../shared/js/calib.js",
  "../shared/js/store.js",
  "../shared/js/home.js",
  "../shared/js/newgame.js",
  "../shared/js/board.js",
  "../shared/js/draw.js",
  "../shared/js/play.js",
  "../shared/js/stats.js",
  "../shared/js/analysis.js",
  "../shared/js/statui.js",
  "../shared/js/curiosui.js",
  "../shared/js/takeaway.js",
  "../shared/js/replay.js",
  "../shared/js/campaign.js",
  "../shared/js/trial.js",
  "../shared/js/train.js",
  "../shared/js/chains.js",
  "../shared/js/suppose.js",
  "../shared/js/autopen.js",
  "./js/guidedata.js",
  "../shared/js/guide.js",
  "../shared/js/toolguide.js",
  "../shared/js/debug.js",
  "../shared/js/settings.js",
  "../shared/js/main.js",
  "./js/worker.js",
  "../shared/js/lzworker.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  // straight from the server, past the browser's own cache
  const all = caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))));
  // up to 2026-12-18b the worker (sw.js?b=<build>) could mix two builds, and a page that does not start says nothing: such a one
  // is replaced at once
  const was = self.registration.active;
  e.waitUntil(was && was.scriptURL.includes("?b=") ? all.then(() => self.skipWaiting()) : all);
});
self.addEventListener("message", (e) => {
  if (e.data === "go") self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      // only Sudoku's own old caches: Suguru lives at the same address and has its own
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sudoku-") && k !== CACHE && k !== FONTS).map((k) => caches.delete(k)))),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fonts from Google: use the stored copy, and update in the background
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(
      caches.open(FONTS).then(async (c) => {
        const hit = await c.match(req);
        const net = fetch(req)
          .then((r) => {
            if (r.ok || r.type === "opaque") c.put(req, r.clone());
            return r;
          })
          .catch(() => hit);
        return hit || net;
      }),
    );
    return;
  }
  if (url.origin !== location.origin) return;
  // only Sudoku's own files and the shared files (../shared/); the rest of the address belongs to the other app
  const own = new URL("./", self.registration.scope).pathname,
    shared = new URL("../shared/", self.registration.scope).pathname;
  if (!url.pathname.startsWith(own) && !url.pathname.startsWith(shared)) return;

  e.respondWith(
    (async () => {
      const c = await caches.open(CACHE),
        hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      // not one of the build's files: from the network; without one, any address here opens the app
      return fetch(req).catch(async () => (req.mode === "navigate" && (await c.match("./index.html"))) || Response.error());
    })(),
  );
});
