"use strict";
// A small page for the tests (page.js): the HTML the app writes becomes elements that can be found, read and tapped, as in a
// browser. No layout and no styles: every box is the same. A selector or a tag that does not close is an error, not a guess.
const VOID = new Set(["area", "br", "col", "hr", "img", "input", "link", "meta", "source", "wbr"]);
const RAW = new Set(["script", "style"]); // their content is not HTML
const FLAGS = ["hidden", "disabled", "checked", "inert", "selected", "readonly"]; // attributes that are there or not
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
const decode = (s) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (all, e) => (e[0] === "#" ? String.fromCodePoint(/x/i.test(e[1]) ? parseInt(e.slice(2), 16) : +e.slice(1)) : (NAMED[e] ?? all)));
const encode = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const dashed = (s) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

// ---------- Selectors: tag, #id, .class, [attribute], [attribute="value"], :not(…), :scope, a space or > between, and a list
function compound(text) {
  const tests = [];
  let rest = text;
  const take = (re, make) => {
    const m = re.exec(rest);
    if (!m) return false;
    rest = rest.slice(m[0].length);
    tests.push(make(m));
    return true;
  };
  while (rest)
    if (
      !take(/^\*/, () => () => true) &&
      !take(/^:scope/, () => (el, scope) => el === scope) &&
      !take(/^:not\(([^()]*)\)/, ([, s]) => ((no) => (el, scope) => !no(el, scope))(selector(s))) &&
      !take(/^#([\w-]+)/, ([, id]) => (el) => el.id === id) &&
      !take(/^\.([\w-]+)/, ([, c]) => (el) => el.classList.contains(c)) &&
      !take(/^\[([\w-]+)(?:="?([^"\]]*)"?)?\]/, ([, a, v]) => (el) => el.hasAttribute(a) && (v === undefined || el.getAttribute(a) === v)) &&
      !take(/^[a-z][\w-]*/i, ([tag]) => (el) => el.tagName === tag.toUpperCase())
    )
      throw Error("the test page does not know the selector " + text);
  return (el, scope) => tests.every((f) => f(el, scope));
}
const KNOWN = new Map();
function selector(text) {
  if (KNOWN.has(text)) return KNOWN.get(text);
  const any = text.split(",").map((one) => {
    const parts = one.trim().replace(/\s*>\s*/g, " > ").split(/\s+/),
      fits = (el, k, scope) => {
        if (!compoundOf(parts[k])(el, scope)) return false;
        if (k === 0) return true;
        const child = parts[k - 1] === ">",
          j = child ? k - 2 : k - 1;
        for (let up = el.parentElement; up; up = child ? null : up.parentElement) if (fits(up, j, scope)) return true;
        return false;
      };
    return (el, scope) => fits(el, parts.length - 1, scope);
  });
  const f = (el, scope) => any.some((one) => one(el, scope));
  KNOWN.set(text, f);
  return f;
}
const COMPOUNDS = new Map();
const compoundOf = (text) => COMPOUNDS.get(text) || (COMPOUNDS.set(text, compound(text)), COMPOUNDS.get(text));

// failed(what, error): something went wrong in a handler or in the HTML; later(f): soon, as the browser would
function dom({ failed, later }) {
  const ids = new Map(), // id -> the element made last with it
    unread = new Set(); // elements with HTML nobody has asked into yet
  const BOX = { left: 0, top: 0, x: 0, y: 0, width: 390, height: 390, right: 390, bottom: 390 };

  class Text {
    constructor(text) {
      this.nodeType = 3;
      this.nodeName = "#text";
      this.nodeValue = text;
      this.parentNode = null;
    }
    get textContent() {
      return this.nodeValue;
    }
    set textContent(t) {
      this.nodeValue = String(t);
    }
    splitText(at) {
      const rest = new Text(this.nodeValue.slice(at)),
        all = this.parentNode.childNodes;
      this.nodeValue = this.nodeValue.slice(0, at);
      this.parentNode.insertBefore(rest, all[all.indexOf(this) + 1] || null);
      return rest;
    }
    get html() {
      return encode(this.nodeValue).replace(/&quot;/g, '"');
    }
  }
  class Element {
    constructor(tag, attrs = new Map()) {
      this.nodeType = 1;
      this.tagName = this.nodeName = tag.toUpperCase();
      this.attrs = attrs;
      this.parentNode = null;
      this.nodes = [];
      this.written = null; // HTML set and not read yet
      this.heard = []; // [type, function, capture]
      this.scrollTop = 0;
      this.offsetWidth = this.clientWidth = 390;
      this.style = new Proxy({}, { get: (o, k) => (k === "setProperty" ? (a, v) => (o[a] = v) : k === "removeProperty" ? (a) => delete o[a] : (o[k] ?? "")), set: (o, k, v) => ((o[k] = v), true) });
      this.dataset = new Proxy(
        {},
        {
          get: (_, k) => (typeof k === "string" && attrs.has("data-" + dashed(k)) ? attrs.get("data-" + dashed(k)) : undefined),
          set: (_, k, v) => (attrs.set("data-" + dashed(k), String(v)), true),
          deleteProperty: (_, k) => (attrs.delete("data-" + dashed(k)), true),
          has: (_, k) => attrs.has("data-" + dashed(k)),
          ownKeys: () => [...attrs.keys()].filter((a) => a.startsWith("data-")).map((a) => camel(a.slice(5))),
          getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
        },
      );
      const classes = () => (attrs.get("class") || "").split(/\s+/).filter(Boolean),
        put = (l) => attrs.set("class", l.join(" "));
      this.classList = {
        contains: (c) => classes().includes(c),
        add: (...c) => put([...new Set(classes().concat(c))]),
        remove: (...c) => put(classes().filter((x) => !c.includes(x))),
        toggle(c, force) {
          const on = force === undefined ? !this.contains(c) : !!force;
          on ? this.add(c) : this.remove(c);
          return on;
        },
      };
      if (attrs.has("value")) this.value = attrs.get("value");
      else this.value = "";
      if (attrs.has("id")) ids.set(attrs.get("id"), this);
    }

    // ---------- Attributes
    getAttribute(a) {
      return this.attrs.has(a) ? this.attrs.get(a) : null;
    }
    setAttribute(a, v) {
      this.attrs.set(a, String(v));
      if (a === "id") ids.set(String(v), this);
    }
    hasAttribute(a) {
      return this.attrs.has(a);
    }
    removeAttribute(a) {
      this.attrs.delete(a);
    }
    toggleAttribute(a, on = !this.attrs.has(a)) {
      on ? this.attrs.set(a, "") : this.attrs.delete(a);
      return on;
    }
    get id() {
      return this.attrs.get("id") || "";
    }
    set id(v) {
      this.setAttribute("id", v);
    }
    get className() {
      return this.attrs.get("class") || "";
    }
    set className(v) {
      this.attrs.set("class", String(v));
    }
    // a fold tells when it is opened or closed, whoever does it
    get open() {
      return this.attrs.has("open");
    }
    set open(on) {
      if (this.open === !!on) return;
      this.toggleAttribute("open", !!on);
      if (this.tagName === "DETAILS") later(() => this.tell("toggle", {}, false));
    }

    // ---------- What is in it
    get childNodes() {
      if (this.written !== null) {
        const html = this.written;
        this.written = null;
        unread.delete(this);
        this.put(parse(html));
      }
      return this.nodes;
    }
    put(nodes) {
      for (const n of this.nodes) n.parentNode = null;
      for (const n of nodes) n.parentNode = this;
      this.nodes = nodes;
    }
    get innerHTML() {
      return this.written !== null ? this.written : this.nodes.map((n) => n.html).join("");
    }
    set innerHTML(html) {
      this.put([]);
      this.written = String(html);
      unread.add(this);
    }
    get html() {
      const tag = this.tagName.toLowerCase(),
        attrs = [...this.attrs].map(([a, v]) => (v === "" ? " " + a : ` ${a}="${encode(v)}"`)).join("");
      return `<${tag}${attrs}>` + (VOID.has(tag) ? "" : this.innerHTML + `</${tag}>`);
    }
    get outerHTML() {
      return this.html;
    }
    get textContent() {
      return this.childNodes.map((n) => n.textContent).join("");
    }
    set textContent(t) {
      this.written = null;
      unread.delete(this);
      this.put(t === "" || t == null ? [] : [new Text(String(t))]);
    }
    get children() {
      return this.childNodes.filter((n) => n.nodeType === 1);
    }
    get firstChild() {
      return this.childNodes[0] || null;
    }
    get lastChild() {
      return this.childNodes[this.childNodes.length - 1] || null;
    }
    get firstElementChild() {
      return this.children[0] || null;
    }
    get lastElementChild() {
      return this.children[this.children.length - 1] || null;
    }
    get parentElement() {
      return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
    }
    beside(d) {
      const all = this.parentNode ? this.parentNode.children : [];
      return all[all.indexOf(this) + d] || null;
    }
    get nextElementSibling() {
      return this.beside(1);
    }
    get previousElementSibling() {
      return this.parentNode && this.parentNode.children.indexOf(this) > 0 ? this.beside(-1) : null;
    }
    remove() {
      if (!this.parentNode) return;
      const p = this.parentNode;
      p.nodes = p.childNodes.filter((n) => n !== this);
      this.parentNode = null;
    }
    insertAt(k, nodes) {
      const made = nodes.map((n) => (typeof n === "object" ? n : new Text(String(n))));
      for (const n of made) if (n.parentNode) (n.parentNode.nodes = n.parentNode.childNodes.filter((x) => x !== n)), (n.parentNode = null);
      this.childNodes.splice(k, 0, ...made);
      for (const n of made) n.parentNode = this;
    }
    append(...nodes) {
      this.insertAt(this.childNodes.length, nodes);
    }
    appendChild(n) {
      this.append(n);
      return n;
    }
    prepend(...nodes) {
      this.insertAt(0, nodes);
    }
    insertBefore(n, ref) {
      this.insertAt(ref ? this.childNodes.indexOf(ref) : this.childNodes.length, [n]);
      return n;
    }
    replaceChildren(...nodes) {
      this.textContent = "";
      this.append(...nodes);
    }
    replaceWith(...nodes) {
      const p = this.parentNode;
      if (!p) return;
      const k = p.childNodes.indexOf(this);
      this.remove();
      p.insertAt(k, nodes);
    }
    insertAdjacentHTML(where, html) {
      const nodes = parse(html),
        p = this.parentNode;
      if (where === "afterbegin") this.insertAt(0, nodes);
      else if (where === "beforeend") this.append(...nodes);
      else if (p) p.insertAt(p.childNodes.indexOf(this) + (where === "afterend" ? 1 : 0), nodes);
    }
    cloneNode(deep) {
      const c = new Element(this.tagName, new Map(this.attrs));
      if (deep) c.innerHTML = this.innerHTML;
      return c;
    }
    contains(el) {
      for (; el; el = el.parentNode) if (el === this) return true;
      return false;
    }

    // ---------- Finding
    matches(s) {
      return selector(s)(this, this);
    }
    closest(s) {
      for (let el = this; el && el.nodeType === 1; el = el.parentNode) if (el.matches(s)) return el;
      return null;
    }
    querySelectorAll(s) {
      const fits = selector(s),
        out = [];
      const walk = (el) => {
        for (const c of el.children) {
          if (fits(c, this)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(s) {
      return this.querySelectorAll(s)[0] || null;
    }

    // ---------- What happens to it
    addEventListener(type, f, how) {
      this.heard.push([type, f, how === true || !!(how && how.capture)]);
    }
    removeEventListener(type, f) {
      this.heard = this.heard.filter(([t, g]) => t !== type || g !== f);
    }
    // on its way down to the element and back up; returns false if somebody said preventDefault
    tell(type, more = {}, bubbles = true) {
      let stopped = false,
        prevented = false;
      const e = Object.assign({ type, target: this, detail: 0, preventDefault: () => (prevented = true), stopPropagation: () => (stopped = true) }, more);
      const path = [];
      for (let el = this; el; el = el.parentNode) path.push(el);
      const hear = (el, capture) => {
        if (stopped) return;
        e.currentTarget = el;
        try {
          if (!capture && typeof el["on" + type] === "function") el["on" + type](e);
          for (const [t, f, c] of el.heard.slice()) if (t === type && c === capture) f(e);
        } catch (x) {
          failed("in a handler for " + type, x);
        }
      };
      for (const el of path.slice().reverse()) hear(el, true);
      for (const el of bubbles ? path : [this]) hear(el, false);
      return !prevented;
    }
    // A tap, with what the browser does by itself: nothing on what is off, covered or not to be seen, a fold opens, a box is
    // ticked. Returns whether there was something to tap
    click() {
      if (this.disabled || this.closest("[inert]") || this.closest("[hidden]")) return false;
      const box = this.tagName === "INPUT" && /^(checkbox|radio)$/.test(this.getAttribute("type"));
      if (box) this.checked = this.getAttribute("type") === "radio" || !this.checked;
      if (this.tell("click")) {
        const fold = this.closest("summary");
        if (fold && fold.parentElement) fold.parentElement.open = !fold.parentElement.open;
        if (box) this.tell("change");
      }
      return true;
    }
    normalize() {
      // texts side by side are one again
      for (const n of [...this.childNodes]) {
        const all = this.childNodes,
          before = all[all.indexOf(n) - 1];
        if (n.nodeType !== 3 || !before || before.nodeType !== 3) continue;
        before.nodeValue += n.nodeValue;
        n.parentNode.nodes = all.filter((x) => x !== n);
      }
    }
    focus() {}
    select() {}
    blur() {}
    scrollIntoView() {}
    setPointerCapture() {}
    getContext() {
      return null;
    }
    animate() {
      return { finished: Promise.resolve() };
    }
    getBoundingClientRect() {
      return BOX;
    }
  }
  for (const a of FLAGS)
    Object.defineProperty(Element.prototype, a, {
      get() {
        return this.attrs.has(a);
      },
      set(on) {
        this.toggleAttribute(a, !!on);
      },
    });
  for (const a of ["title", "type", "name", "placeholder", "href", "src", "alt"])
    Object.defineProperty(Element.prototype, a, {
      get() {
        return this.attrs.get(a) || "";
      },
      set(v) {
        this.attrs.set(a, String(v));
      },
    });

  // ---------- HTML into elements
  function parse(html) {
    const top = new Element("root"),
      open = [top],
      tag = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/gi;
    let at = 0;
    const last = () => open[open.length - 1],
      words = (t) => {
        if (t) last().nodes.push(Object.assign(new Text(decode(t)), { parentNode: last() }));
      };
    for (let m; (m = tag.exec(html)); ) {
      words(html.slice(at, m.index));
      at = tag.lastIndex;
      if (!m[2]) continue; // a comment
      const name = m[2].toLowerCase();
      if (m[1]) {
        if (last().tagName.toLowerCase() === name) open.pop();
        else failed("HTML that does not close", Error(`</${name}> inside <${last().tagName.toLowerCase()}>: …${html.slice(Math.max(0, m.index - 90), at)}`));
        continue;
      }
      const attrs = new Map();
      for (const [, a, x, y, z] of m[3].matchAll(/([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g)) attrs.set(a, decode(x ?? y ?? z ?? ""));
      const el = new Element(name, attrs);
      el.parentNode = last();
      last().nodes.push(el);
      if (m[4] || VOID.has(name)) continue;
      if (RAW.has(name)) {
        const end = html.indexOf("</" + name, at);
        el.nodes.push(Object.assign(new Text(html.slice(at, end)), { parentNode: el }));
        at = tag.lastIndex = html.indexOf(">", end) + 1;
        continue;
      }
      open.push(el);
    }
    words(html.slice(at));
    if (open.length > 1) failed("HTML that does not close", Error(`<${last().tagName.toLowerCase()}> in: ${html.slice(0, 160)}`));
    return top.nodes;
  }

  // ---------- The document
  const document = new Element("#document");
  document.nodeType = 9;
  const inPage = (el) => {
    while (el.parentNode) el = el.parentNode;
    return el === document;
  };
  Object.assign(document, {
    getElementById(id) {
      const el = ids.get(id);
      if (el && el.id === id && inPage(el)) return el;
      for (const x of [...unread]) {
        if (!inPage(x)) unread.delete(x);
        else if (x.written.includes(`id="${id}"`)) {
          x.childNodes; // read it: its elements get their names
          const found = ids.get(id);
          if (found && inPage(found)) return found;
        }
      }
      return null;
    },
    createElement: (t) => new Element(t),
    createElementNS: (_, t) => new Element(t),
    // (only the texts are walked)
    createTreeWalker(root) {
      const all = [],
        walk = (n) => (n.nodeType === 3 ? all.push(n) : n.childNodes.forEach(walk));
      walk(root);
      let k = -1;
      return { nextNode: () => all[++k] || null };
    },
    visibilityState: "visible",
    fonts: { ready: Promise.resolve() },
    activeElement: null,
  });
  document.write = (html) => {
    document.put(parse(html));
    document.documentElement = document.querySelector("html");
    document.head = document.querySelector("head");
    document.body = document.querySelector("body");
  };
  return document;
}
module.exports = dom;
