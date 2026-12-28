"use strict";
// ================= PLATFORM (CrazyGames SDK v3, with safe fallbacks) =================
// Everything the game needs from the host goes through PLAT, so the game runs the same
// on CrazyGames, on localhost (SDK "local" mode) and on any other host (SDK "disabled").
const PLAT = {
  sdk: null,
  env: "none", // "crazygames" | "local" | "disabled" | "none"
  ready: false,
  basicLaunch: true,
  playing: false, // last gameplayStart/Stop we reported
  adActive: false,
  useData: false,

  async init() {
    const sdkTag = document.getElementById("cg-sdk");
    if(sdkTag && !(window.CrazyGames && window.CrazyGames.SDK)) await new Promise(resolve=>{let done=false; const finish=()=>{if(!done){done=true;resolve();}}; sdkTag.addEventListener("load",finish,{once:true});sdkTag.addEventListener("error",finish,{once:true});setTimeout(finish,3000);});
    const CG = window.CrazyGames && window.CrazyGames.SDK;
    if (CG) {
      try {
        await Promise.race([CG.init(), new Promise((_, rej) => setTimeout(() => rej(new Error("sdk init timeout")), 6000))]);
        this.env = CG.environment;
        if (this.env !== "disabled") this.sdk = CG;
      } catch (e) {
        console.warn("[encore] CrazyGames SDK unavailable:", e && e.message);
      }
    }
    if (this.sdk) {
      const s = this.sdk;
      this.call(() => s.game.loadingStart());
      // Data module (progress save). Fall back to localStorage if it is not enabled for this game.
      try {
        s.data.getItem("__probe");
        this.useData = true;
      } catch (e) {
        this.useData = false;
      }
      // Site settings: muteAudio overrides our own toggle
      const apply = (st) => setMute("sdk", !!(st && st.muteAudio));
      this.call(() => apply(s.game.settings));
      this.call(() => s.game.addSettingsChangeListener(apply));
      // Device type from the SDK, not touch detection (many laptops have touch screens)
      this.call(() => {
        const dev = s.user && s.user.systemInfo && s.user.systemInfo.device && s.user.systemInfo.device.type;
        if (dev === "mobile" || dev === "tablet") touchMode = true;
      });
    }
    loadMeta();
    this.ready = true;
    if (this.sdk) this.call(() => this.sdk.game.loadingStop());
  },
  call(fn) {
    try {
      return fn();
    } catch (e) {
      console.warn("[encore] SDK call failed:", e && e.message);
    }
  },
  // ---- storage ----
  get(k) {
    if (this.useData) {
      const v = this.call(() => this.sdk.data.getItem(k));
      if (v !== undefined && v !== null) return v;
    }
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    if (this.useData) this.call(() => this.sdk.data.setItem(k, v));
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
  remove(k) {
    if (this.useData) this.call(() => this.sdk.data.removeItem(k));
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
  // ---- gameplay events: called every frame; reports only stable changes ----
  // Level-up cards count as gameplay (they pop up constantly); pause, menus, map, shop, ads and hidden tabs don't.
  // A short hysteresis avoids start/stop churn (the SDK throttles calls closer than 1 s).
  syncT: 0,
  sync(dt) {
    const want = (G.state === "play" || G.state === "card") && !G.gridOpen && !this.adActive && !document.hidden;
    if (want === this.playing) {
      this.syncT = 0;
      return;
    }
    this.syncT += dt || 0.016;
    if (this.syncT < (want ? 0.05 : 0.6)) return;
    this.syncT = 0;
    this.playing = want;
    if (!this.sdk) return;
    this.call(() => (want ? this.sdk.game.gameplayStart() : this.sdk.game.gameplayStop()));
  },
  happytime() {
    if (this.sdk) this.call(() => this.sdk.game.happytime());
  },
  // ---- rewarded ad: the player opts in; `onReward` runs only if the ad finished ----
  canReward() {
    return !this.basicLaunch && !!(this.sdk && this.sdk.ad) && !this.adActive;
  },
  rewarded(onReward) {
    if (!this.canReward()) return;
    let finished = false;
    const finish = (ok) => {
      if (finished) return;
      finished = true;
      this.adActive = false;
      setMute("ad", false);
      releaseAll();
      if (ok && onReward) onReward();
    };
    let started = false;
    this.adActive = true;
    try {
      this.sdk.ad.requestAd("rewarded", {
        adStarted: () => {
          started = true;
          setMute("ad", true);
        },
        adFinished: () => finish(true),
        adError: () => finish(false),
      });
    } catch (e) {
      finish(false);
    }
    setTimeout(() => {
      if (!started) finish(false);
    }, 10000);
  },
  // ---- midgame ad at a natural break; `done` always runs exactly once ----
  midgame(done) {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      this.adActive = false;
      setMute("ad", false);
      releaseAll();
      if (done) done();
    };
    if (this.basicLaunch || !this.sdk || !this.sdk.ad) return finish(); // Basic Launch: no ads.
    let started = false;
    this.adActive = true; // pause the game while the ad is requested
    try {
      this.sdk.ad.requestAd("midgame", {
        adStarted: () => {
          started = true;
          setMute("ad", true);
        },
        adFinished: finish,
        adError: finish,
      });
    } catch (e) {
      return finish();
    }
    // never leave the player stuck if the SDK never answers the request
    setTimeout(() => {
      if (!started) finish();
    }, 8000);
  },
};
