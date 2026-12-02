// Loads the apps' pure layers for the tools, as the page and the worker load them (web/files.json, 28 Nov 2026): one
// scope, with stand-ins for the browser's storage and language. Instead of each tool keeping its own list of files.
//
//   const { load } = require("../lib/load");
//   const A = load("suguru", "return { E: engineFactory(), TT, createTutor };", { lang: "en" });
//
// Options: lang (the language, default "en"); layers (default the worker's: base, data, core); replace ({ "suguru/js/
// statprof.js": "/path/to/other.js" }, a file read from elsewhere); source ({ "suguru/js/gradew.js": "const GW = …" },
// a file's text given directly); extra (more files after the layers, e.g. ["shared/js/data.js"] for the data's
// version steps); before (code run first, e.g. other stand-ins).
const fs = require("fs");
const path = require("path");

const WEB = path.join(__dirname, "../../web/");
const MANIFEST = JSON.parse(fs.readFileSync(WEB + "files.json", "utf8"));

function files(game, layers = MANIFEST.worker) {
  return MANIFEST.layers.filter((l) => layers.includes(l.id)).flatMap((l) => l.files.map((p) => p.replace("{game}", game)));
}

function load(game, ret, opts = {}) {
  const lang = opts.lang || "en";
  const stub =
    "var localStorage={_m:{},getItem(k){return this._m[k]==null?null:this._m[k]},setItem(k,v){this._m[k]=String(v)},removeItem(k){delete this._m[k]}};" +
    `var navigator={language:${JSON.stringify(lang)}};` +
    `localStorage.setItem(${JSON.stringify(game + ".settings")},${JSON.stringify(JSON.stringify({ lang }))});` +
    (opts.before || "");
  const src = files(game, opts.layers)
    .concat(opts.extra || [])
    .map((p) => (opts.source && opts.source[p] != null ? opts.source[p] : fs.readFileSync((opts.replace && opts.replace[p]) || WEB + p, "utf8")))
    .join("\n");
  return new Function(stub + src + "\n" + ret)();
}

module.exports = { load, files, WEB };
