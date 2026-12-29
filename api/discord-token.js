// Server-only OAuth exchange for the Discord Activity. Never log codes or tokens.
const CLIENT_ID = "1587340293370282069";
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const secret = process.env.DISCORD_CLIENT_SECRET;
  if (req.method === "GET") return res.status(200).json({ configured: Boolean(secret) });
  if (req.method !== "POST") { res.setHeader("Allow", "GET, POST"); return res.status(405).json({ error: "Method not allowed" }); }
  if (!secret) return res.status(503).json({ error: "Discord identity unavailable" });
  const code = req.body?.code;
  if (typeof code !== "string" || !code || code.length > 512 || !/^[A-Za-z0-9_-]+$/.test(code)) return res.status(400).json({ error: "Invalid authorization code" });
  try {
    const upstream = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: secret, grant_type: "authorization_code", code }),
      signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) return res.status(401).json({ error: "Discord authorization failed" });
    const data = await upstream.json();
    if (typeof data.access_token !== "string" || !data.access_token || !String(data.scope || "").split(" ").includes("identify")) return res.status(401).json({ error: "Discord identity unavailable" });
    return res.status(200).json({ access_token: data.access_token });
  } catch {
    return res.status(502).json({ error: "Discord token exchange unavailable" });
  }
};
