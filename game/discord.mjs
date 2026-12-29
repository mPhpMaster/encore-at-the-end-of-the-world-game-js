import { DiscordSDK } from "@discord/embedded-app-sdk";
import { DISCORD_CLIENT_ID, identifyDiscordPlayer } from "./discord-identity.mjs";

const params = new URLSearchParams(window.location.search);
if (window.parent !== window && params.has("frame_id")) {
  const data = document.documentElement.dataset;
  data.discordIdentity = "loading";
  const discord = new DiscordSDK(DISCORD_CLIENT_ID);
  discord.ready().then(() => { data.discordReady = "true"; }).catch(() => {});
  identifyDiscordPlayer(discord).then(label => {
    if (label) data.discordUser = label;
    data.discordIdentity = label ? "ready" : "guest";
  }).catch(() => {
    // Permission denial, network failure or missing configuration does not block play.
    data.discordIdentity = "guest";
  });
}
