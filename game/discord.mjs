import { DiscordSDK } from "@discord/embedded-app-sdk";

const params = new URLSearchParams(window.location.search);

if (window.parent !== window && params.has("frame_id")) {
  const discord = new DiscordSDK("1587340293370282069");
  discord.ready().then(() => {
    document.documentElement.dataset.discordReady = "true";
  }).catch((error) => {
    console.error("Discord Activity initialization failed", error);
  });
}
