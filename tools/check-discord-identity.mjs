import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { identifyDiscordPlayer, discordPlayerLabel } from "../game/discord-identity.mjs";
const require=createRequire(import.meta.url);
const handler=require("../api/discord-token.js");
test("auth gets identify only and displays the authenticated Discord user",async()=>{
  const calls=[];
  const sdk={ready:async()=>calls.push("ready"),commands:{
    authorize:async args=>{calls.push(args);return {code:"test-code"};},
    authenticate:async args=>{assert.deepEqual(args,{access_token:"mock-token"});return {user:{id:"not-persisted",username:"test_player",global_name:"Test Player"}};}
  }};
  const fetcher=async (url,opt)=>{assert.equal(url,"/.proxy/api/discord-token");if(opt.method==="GET")return new Response(JSON.stringify({configured:true}));assert.equal(opt.body,JSON.stringify({code:"test-code"}));return new Response(JSON.stringify({access_token:"mock-token"}));};
  assert.equal(await identifyDiscordPlayer(sdk,fetcher),"Test Player (@test_player)");
  assert.deepEqual(calls[1].scope,["identify"]);
  assert.equal(discordPlayerLabel({username:"my-user"}),"@my-user");
  assert.equal(discordPlayerLabel({username:"\u202emy-user"}),"@my-user");
});
test("unconfigured environment does not request profile permission",async()=>{
  const sdk={ready:async()=>{},commands:{authorize:async()=>assert.fail("no authorization without config")}};
  assert.equal(await identifyDiscordPlayer(sdk,async()=>new Response(JSON.stringify({configured:false}))),null);
});
test("invalid and rejected OAuth exchange never authenticates",async()=>{
  const sdk={ready:async()=>{},commands:{authorize:async()=>({code:"example"}),authenticate:async()=>assert.fail("must not authenticate")}};
  await assert.rejects(identifyDiscordPlayer(sdk,async(_url,opt)=>opt.method==="GET"?new Response(JSON.stringify({configured:true})):new Response("Bad code",{status:401})),/exchange failed/);
});
test("token handler keeps secrets server-only and rejects bad input",async()=>{
  const old=process.env.DISCORD_CLIENT_SECRET;
  const prevFetch=globalThis.fetch;
  const results=[];
  const res={setHeader(){},status(code){this.code=code;return this;},json(value){results.push([this.code,value]);return this;}};
  try {
    delete process.env.DISCORD_CLIENT_SECRET;
    await handler({method:"GET"},res);
    assert.deepEqual(results.pop(),[200,{configured:false}]);
    await handler({method:"POST",body:{code:"abc"}},res);
    assert.equal(results.pop()[0],503);
    process.env.DISCORD_CLIENT_SECRET="mock-secret";
    await handler({method:"POST",body:{code:"wrong code"}},res);
    assert.equal(results.pop()[0],400);
    globalThis.fetch=async(url,opt)=>{assert.equal(url,"https://discord.com/api/oauth2/token");assert.equal(opt.body.get("client_secret"),"mock-secret");assert.equal(opt.body.get("code"),"abc");return new Response(JSON.stringify({access_token:"token",refresh_token:"never-returned",scope:"identify"}));};
    await handler({method:"POST",body:{code:"abc"}},res);
    assert.deepEqual(results.pop(),[200,{access_token:"token"}]);
  } finally {
    if(old===undefined)delete process.env.DISCORD_CLIENT_SECRET;else process.env.DISCORD_CLIENT_SECRET=old;
    globalThis.fetch=prevFetch;
  }
});
