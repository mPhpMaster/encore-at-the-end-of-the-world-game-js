// Turns the JSON-wrapped data URL saved by the cover export into a PNG file.
// usage: node tools/decode-cover.mjs store/cover-1920x1080.json  -> store/cover-1920x1080.png
import fs from "fs";
for (const f of process.argv.slice(2)) {
  const raw = fs.readFileSync(f, "utf8");
  const m = /data:image\/png;base64,([A-Za-z0-9+/=]+)/.exec(raw);
  if (!m) throw new Error("no png data in " + f);
  const out = f.replace(/\.json$/, ".png");
  fs.writeFileSync(out, Buffer.from(m[1], "base64"));
  fs.unlinkSync(f);
  console.log("wrote", out);
}
