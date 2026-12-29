export const DISCORD_CLIENT_ID = "1587340293370282069";
const TOKEN_URL = "/.proxy/api/discord-token";

export function discordPlayerLabel(user) {
  const clean = value => Array.from(String(value || "").replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "").trim()).slice(0, 40).join("");
  const username = clean(user?.username);
  const displayName = clean(user?.global_name);
  if (!username) throw new Error("Discord returned no username");
  return displayName && displayName !== username ? displayName + " (@" + username + ")" : "@" + username;
}

export async function identifyDiscordPlayer(discord, request = fetch) {
  await discord.ready();
  const status = await request(TOKEN_URL, { method: "GET", cache: "no-store" });
  if (!status.ok || !(await status.json()).configured) return null;
  const { code } = await discord.commands.authorize({
    client_id: DISCORD_CLIENT_ID, response_type: "code", state: "", prompt: "none", scope: ["identify"],
  });
  if (typeof code !== "string" || !code) throw new Error("Discord authorization did not return a code");
  const response = await request(TOKEN_URL, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), cache: "no-store",
  });
  if (!response.ok) throw new Error("Discord token exchange failed");
  const { access_token } = await response.json();
  if (typeof access_token !== "string" || !access_token) throw new Error("Discord token unavailable");
  const auth = await discord.commands.authenticate({ access_token });
  // The code, access token and user ID are not persisted or exposed to the game.
  return discordPlayerLabel(auth?.user);
}
