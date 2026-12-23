"use strict";
// The whole app in Node, on a page of its own (dom.js): every script of the page in its order, and elements that can be
// found, read and tapped, without layout or styles. For the tests in this folder, which play the app without a browser
// (tools/check.py runs a short round in a real one too).
//
//   const page = require("./page");
//   const app = page("suguru");                 // or page("suguru", { lang: "da", storage, hidden }), storage: a Map kept from another page
//   page("suguru", { claude })                 // window.claude, as an artifact has it
//   app.run("input(3)");                        // code in the app's own scope; what it returns
//   app.read("meta.moves");                     // the same, as plain data
//   await app.until("view === 'game'");
//   app.later();                                // the waits of a second or more, which never run by themselves: a hint
//                                               // that has been open for its three seconds, say
//   app.tap("#rtReplay"); app.key("ArrowUp");   // a tap on the first element that fits, a key; false if nothing took it
//   app.text("#rpCount"); app.all(".rpstrip button"); // what it says; every element that fits
//   app.errors                                  // what went wrong on the way
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const dom = require("./dom");

const WEB = path.join(__dirname, "../../web/");
const LONG = 1000; // ms: a timer this long waits for later()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function page(game, { lang = "en", storage = new Map(), seed = 1, claude, hidden } = {}) {
  const html = fs.readFileSync(WEB + game + "/index.html", "utf8"),
    errors = [],
    later = new Map(); // the long timers that wait: id -> function
  const failed = (what, e) => errors.push(what + ": " + String((e && e.stack) || e).split("\n").slice(0, 4).join(" ~ "));
  const guarded = (f, ...a) => {
    try {
      return f(...a);
    } catch (e) {
      failed("in a timer or an event", e);
    }
  };

  // ---------- The page, and the browser around it
  const document = dom({ failed, later: (f) => setTimeout(() => guarded(f), 0) });
  document.write(html);
  if (hidden) document.visibilityState = "hidden";
  const localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
    key: (i) => [...storage.keys()][i] ?? null,
    get length() {
      return storage.size;
    },
  };
  class None {
    observe() {}
    disconnect() {}
  }
  const timer = (f, ms) => {
    if (!(ms >= LONG)) return setTimeout(() => guarded(f), 0); // a shorter wait is only for the eye
    const id = Symbol("long timer");
    later.set(id, f);
    return id;
  };
  const scope = {
    document,
    localStorage,
    console: { log() {}, warn: (...a) => failed("warning", a.join(" ")), error: (...a) => failed("error", a.join(" ")) },
    navigator: { language: lang, clipboard: { writeText: async () => {} }, onLine: true, userAgent: "" },
    location: { hash: "", pathname: "/", search: "", protocol: "http:", origin: "http://test", href: "http://test/", reload: () => void app.reloads++ },
    history: { replaceState() {}, pushState() {}, back() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    requestAnimationFrame: (f) => timer(f, 0),
    cancelAnimationFrame() {},
    setTimeout: timer,
    clearTimeout: (id) => (typeof id === "symbol" ? later.delete(id) : clearTimeout(id)),
    setInterval: () => 0,
    clearInterval() {},
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    innerWidth: 390,
    innerHeight: 800,
    devicePixelRatio: 2,
    NodeFilter: { SHOW_TEXT: 4 },
    IntersectionObserver: None,
    ResizeObserver: None,
    Blob: class {},
    FileReader: class {},
    URL: { createObjectURL: () => "", revokeObjectURL() {} },
    // no helpers and no network: the app then does the work in the page
    Worker: class {
      constructor() {
        throw Error("no workers here");
      }
    },
    fetch: async () => {
      throw Error("no network here");
    },
    performance,
    TextEncoder,
    TextDecoder,
    Response,
    CompressionStream: globalThis.CompressionStream,
    DecompressionStream: globalThis.DecompressionStream,
    structuredClone,
    atob,
    btoa,
    crypto: globalThis.crypto,
  };
  const app = { errors, storage, reloads: 0 }; // reloads: how often the app asked for the page again
  if (claude) scope.claude = claude;
  scope.window = scope.top = scope.self = scope.globalThis = scope;
  vm.createContext(scope);
  vm.runInContext(`{ let s = ${seed}; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }`, scope);
  for (const m of html.matchAll(/<script(?: src="([^"]+)")?[^>]*>([\s\S]*?)<\/script>/g)) {
    const file = m[1] && path.join(WEB, game, m[1]);
    try {
      vm.runInContext(file ? fs.readFileSync(file, "utf8") : m[2], scope, { filename: file || "index.html" });
    } catch (e) {
      failed("loading " + (file || "a script in the page"), e);
    }
  }

  Object.assign(app, {
    run(code) {
      try {
        return vm.runInContext(code, scope);
      } catch (e) {
        failed(code.slice(0, 80), e);
      }
    },
    read(code) {
      const s = app.run("JSON.stringify(" + code + ")");
      return s === undefined ? undefined : JSON.parse(s);
    },
    later() {
      const all = [...later.values()];
      later.clear();
      all.forEach((f) => guarded(f));
    },
    all: (s) => document.querySelectorAll(s),
    text: (s) => (document.querySelector(s) ? document.querySelector(s).textContent.replace(/\s+/g, " ").trim() : null),
    tap: (s) => ((el) => !!el && el.click())(typeof s === "string" ? document.querySelector(s) : s),
    key: (key, more) => !document.body.tell("keydown", Object.assign({ key }, more)), // true: the app took it
    async until(cond, ms = 40000) {
      for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(3)) if (app.run("!!(" + cond + ")")) return true;
      failed("waited in vain for", cond);
      return false;
    },
  });
  return app;
}
module.exports = page;
