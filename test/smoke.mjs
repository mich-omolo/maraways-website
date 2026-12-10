/* Executes dist/js/app.js against a stub DOM so that runtime errors in the
   map, globe and scenery code surface here instead of in someone's browser.
   Run:  node test/smoke.mjs                                               */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

/* ---- a canvas 2D context that accepts anything ---- */
const ctx2d = new Proxy({}, {
  get(t, k) {
    if (k === "createImageData" || k === "getImageData")
      return (w = 1, h = 1) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
    if (k === "createLinearGradient" || k === "createRadialGradient" || k === "createPattern")
      return () => ({ addColorStop() {} });
    if (k === "measureText") return () => ({ width: 10 });
    if (k in t) return t[k];
    return (...a) => undefined;
  },
  set() { return true; }
});

const makeEl = (tag = "div") => {
  const el = {
    tagName: String(tag).toUpperCase(), style: {}, dataset: {}, children: [],
    className: "", id: "", textContent: "", innerHTML: "", value: "", href: "",
    width: 300, height: 150, clientWidth: 1440, clientHeight: 900, files: null,
    classList: { add() {}, remove() {}, toggle: () => false, contains: () => false },
    getContext: (kind) => (kind === "2d" ? ctx2d : { getExtension: () => null, getParameter: () => 0 }),
    toDataURL: () => "data:image/jpeg;base64,AA==",
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c) { this.children.unshift(c); return c; },
    removeChild() {}, remove() {}, setAttribute() {}, getAttribute: () => null,
    addEventListener() {}, removeEventListener() {}, focus() {}, click() {},
    querySelector: () => null, querySelectorAll: () => [],
    getBoundingClientRect: () => ({ top: 2000, bottom: 3000, left: 0, right: 1440, width: 1440, height: 1000 }),
    scrollIntoView() {}, closest: () => null
  };
  return el;
};

/* the ids the page actually provides, so the code takes its real branches */
const ids = ["stage", "fallback", "labels", "boot", "triplist", "detail", "f-trip",
  "f-date", "f-ad", "f-ch", "go-wa", "go-mail", "note", "m-ea", "m-world",
  "rates", "photo-fab", "photo-bar", "photo-msg", "photo-clear", "photo-input", "navtoggle"];
const byId = Object.fromEntries(ids.map(i => [i, Object.assign(makeEl(), { id: i })]));
byId["f-trip"].options = [{ text: "x" }]; byId["f-trip"].selectedIndex = 0;
byId["f-trip"].querySelector = () => makeEl("option");

const slots = [1, 2, 3].map(() => Object.assign(makeEl("figure"), { dataset: { kind: "mara", src: "/images/x.jpg" } }));

global.document = {
  body: makeEl("body"), documentElement: makeEl("html"),
  getElementById: (i) => byId[i] || null,
  createElement: (t) => makeEl(t),
  createElementNS: (_ns, t) => makeEl(t),
  querySelector: () => null,
  querySelectorAll: (sel) => (sel.includes("data-kind") ? slots : []),
  addEventListener() {}
};
global.window = {
  innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1, scrollY: 0,
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, scrollTo() {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  WebGLRenderingContext: function () {}
};
global.localStorage = window.localStorage;
try { Object.defineProperty(global, "navigator", { value: { userAgent: "node" }, configurable: true }); } catch {}
global.requestAnimationFrame = () => 0;   /* one pass only, no render loop */
global.cancelAnimationFrame = () => {};
global.Image = class { set src(_) { if (this.onerror) this.onerror(); } };
global.FileReader = class { readAsDataURL() {} };
global.self = global;

/* ---- three.js, with the GPU parts stubbed out ---- */
global.THREE = require("../src/assets/js/three.min.js");
const R = THREE.WebGLRenderer;
THREE.WebGLRenderer = function () {
  return {
    domElement: makeEl("canvas"), setPixelRatio() {}, setSize() {}, setClearColor() {},
    render() {}, outputEncoding: 0, shadowMap: {}
  };
};
THREE.WebGLRenderer.prototype = R ? R.prototype : {};

/* ---- run the real bundle ---- */
let failed = null;
const origWarn = console.warn;
console.warn = (m) => { if (String(m).startsWith("[map]")) failed = m; origWarn(m); };

try {
  const code = readFileSync(new URL("../dist/js/app.js", import.meta.url), "utf8");
  new Function(code)();
} catch (e) {
  console.error("\n  FAILED while loading app.js:\n  " + e.message + "\n");
  process.exit(1);
}

/* build() runs inside a setTimeout, so wait for it */
setTimeout(() => {
  if (failed) {
    console.error("\n  FAILED — the map reported: " + failed.replace("[map] ", "") + "\n");
    process.exit(1);
  }
  console.log("\n  PASS — terrain, globe, routes and scenery all built without error.\n");
}, 400);
