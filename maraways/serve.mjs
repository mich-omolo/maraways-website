/* Local preview server. No dependencies, no npx.
   Run from the maraways folder:   node serve.mjs
   Then open http://localhost:3000                                      */

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";

const ROOT = "dist";
const PORT = Number(process.argv[2]) || 3000;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif",
  ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8", ".ico": "image/x-icon"
};

async function find(urlPath) {
  // strip the query string, decode, and refuse anything climbing out of dist/
  const clean = normalize(decodeURIComponent(urlPath.split("?")[0]))
    .replace(/^(\.\.[/\\])+/, "").replace(/\\/g, "/");
  const base = join(ROOT, clean);
  const tries = clean.endsWith("/") || extname(clean) === ""
    ? [join(base, "index.html"), base + ".html", base]
    : [base];
  for (const p of tries) {
    try { if ((await stat(p)).isFile()) return p; } catch {}
  }
  return null;
}

createServer(async (req, res) => {
  const file = await find(req.url);
  if (!file) {
    let body = "Not found";
    try { body = await readFile(join(ROOT, "404.html")); } catch {}
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(body);
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      "Content-Type": TYPES[extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    res.end(body);
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Server error: " + e.message);
  }
}).listen(PORT, () => {
  console.log(`\n  Maraways preview running`);
  console.log(`  http://localhost:${PORT}\n`);
  console.log(`  Ctrl+C to stop. Rebuild with: node build.mjs\n`);
});
