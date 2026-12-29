// Production build for CrazyGames.
//   node tools/build.mjs
// -> dist/crazygames/index.html  (single file: the SDK <script> tag + all game code minified inline)
// -> dist/encore-crazygames.zip  (index.html at the zip root, ready to upload)
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";
import { build } from "esbuild";
import { minify } from "terser";

const discordOnly = process.argv.includes("--discord-only");
const root = fileURLToPath(new URL("../", import.meta.url));
const game = path.join(root, "game");
const out = path.join(root, "dist", "crazygames");
fs.rmSync(path.join(root, "dist"), { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const html = fs.readFileSync(path.join(game, "index.html"), "utf8");
const block = /<!-- BUILD:SCRIPTS -->([\s\S]*?)<!-- \/BUILD:SCRIPTS -->/.exec(html);
if (!block) throw new Error("BUILD:SCRIPTS block not found");
const files = [...block[1].matchAll(/src="([^"]+)"/g)].map((m) => m[1]).filter((f) => !f.includes("20-cover")); // cover export is dev-only
// Classic scripts share one global scope, so concatenating them is behaviour-preserving.
// Each file starts with "use strict"; wrap the whole bundle in one strict block-free script.
let src = files.map((f) => fs.readFileSync(path.join(game, f), "utf8").replace(/^"use strict";\s*/, "")).join("\n");
src = '"use strict";\n' + src;
const min = await minify(src, {
  ecma: 2020,
  compress: { passes: 2, drop_debugger: true, pure_funcs: [] },
  mangle: { toplevel: false }, // globals are referenced across the bundle and by the SDK hooks
  format: { comments: false },
});
if (!min.code) throw new Error("terser produced no code");
const outHtml = html.replace(block[0], "<script>\n" + min.code + "\n</script>");
fs.writeFileSync(path.join(out, "index.html"), outHtml);

// sanity checks for the store rules
const bad = [/https?:\/\/(?!sdk\.crazygames\.com)[^"'\s)]+/g].flatMap((re) => outHtml.match(re) || []);
if (bad.length) console.warn("WARNING external URLs in build:", [...new Set(bad)].slice(0, 10));
if (!outHtml.includes("crazygames-sdk-v3.js")) throw new Error("SDK script tag missing");

// zip (index.html at the root)
const zip = path.join(root, "dist", "encore-crazygames.zip");
if (!discordOnly) execFileSync("tar", ["-a", "-cf", zip, "-C", out, "index.html"], { stdio: "inherit" });

const kb = (f) => (fs.statSync(f).size / 1024).toFixed(1) + " KB";
console.log(`built ${files.length} scripts -> ${path.relative(root, path.join(out, "index.html"))} (${kb(path.join(out, "index.html"))}), zip ${discordOnly ? "skipped" : kb(zip)}`);

// itch.io build: same game without the CrazyGames SDK (PLAT falls back to localStorage, no ads)
const itchDir = path.join(root, "dist", "itch");
fs.mkdirSync(itchDir, { recursive: true });
const itchHtml = outHtml.replace(/<script[^>]*src="https:\/\/sdk\.crazygames\.com\/crazygames-sdk-v3\.js"[^>]*><\/script>\s*/, "");
if (itchHtml.includes("crazygames-sdk")) throw new Error("itch build still references the CrazyGames SDK");
fs.writeFileSync(path.join(itchDir, "index.html"), itchHtml);
const itchZip = path.join(root, "dist", "encore-itch.zip");
if (!discordOnly) execFileSync("tar", ["-a", "-cf", itchZip, "-C", itchDir, "index.html"], { stdio: "inherit" });
console.log(`itch.io build -> dist/itch/index.html (${kb(path.join(itchDir, "index.html"))}), zip ${discordOnly ? "skipped" : kb(itchZip)}`);

const discordDir = path.join(root, "dist", "discord");
fs.mkdirSync(discordDir, { recursive: true });
await build({
  entryPoints: [path.join(game, "discord.mjs")],
  outfile: path.join(discordDir, "discord.js"),
  bundle: true,
  format: "esm",
  target: "es2020",
  minify: true,
});
const discordHtml = itchHtml.replace("</head>", '  <script type="module" src="./discord.js"></script>\n</head>');
fs.writeFileSync(path.join(discordDir, "index.html"), discordHtml);

for (const page of ["privacy.html", "terms.html"]) fs.copyFileSync(path.join(root, "web", page), path.join(discordDir, page));
