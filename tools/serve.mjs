// Tiny static server for local testing. usage: node tools/serve.mjs [dir=game] [port=8080]
// Must be served from localhost so the CrazyGames SDK runs in "local" mode.
import http from "http";
import fs from "fs";
import path from "path";
const dir = path.resolve(process.argv[2] || "game");
const port = +(process.argv[3] || 8080);
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".svg": "image/svg+xml" };
http
  .createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(dir, p);
    if (!f.startsWith(dir)) return res.writeHead(403).end();
    fs.readFile(f, (err, data) => {
      if (err) return res.writeHead(404).end("not found");
      res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(data);
    });
  })
  .listen(port, "127.0.0.1", () => console.log(`serving ${dir} on http://localhost:${port}/`));
