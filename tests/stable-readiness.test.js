"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../main.js"),"utf8");
let a=src.indexOf("var pendingPeerReview=null"),b=src.indexOf("function invalidatePeer()",a);
assert(a>=0&&b>a);
let target={},claim={issued:123,identity:{kind:"episode",tmdb:123,season:2,episode:3},source:{digest:"a",entry:"7"}};
let latest=claim;
let ctx=vm.createContext({currentMedia:target,iptvPlayback:null,iina:{mpv:{}},peerIdentity:{read:()=>latest,same:(a,b)=>a.digest===b.digest&&a.entry===b.entry}});
vm.runInContext(src.slice(a,b),ctx);
let review={target,claim,trakt:10};
ctx.pendingPeerReview=review;assert(ctx.peerReviewCurrent(review));
latest=null;assert(!ctx.peerReviewCurrent(review));
latest={...claim,source:{digest:"a",entry:"8"}};assert(!ctx.peerReviewCurrent(review));
latest=claim;ctx.currentMedia={};assert(!ctx.peerReviewCurrent(review));
ctx.currentMedia=target;ctx.iptvPlayback={};assert(!ctx.peerReviewCurrent(review));
ctx.iptvPlayback=null;ctx.clearPeerReview();assert(!ctx.peerReviewCurrent(review));
const code=fs.readFileSync(path.join(__dirname,"../trakt.js"),"utf8");
a=code.indexOf("async function applyMatchOverride(");b=code.indexOf("// Fresh explicit external-ID resolution",a);
assert(a>=0&&b>a);
let active=true,saves=0,cache={show:{},movie:{}};
let c=vm.createContext({loadSearchCache:()=>cache,mediaCacheKey:()=>"key",
 verifyEpisodeCandidate:async()=>{active=false;return true},createVerifiedEpisodeCacheEntry:()=>({trakt:10}),
 saveSearchCache:()=>saves++,learnConfirmedTraktShow:async()=>{},log:()=>{}});
vm.runInContext(code.slice(a,b),c);
(async()=>{
 await assert.rejects(c.applyMatchOverride({type:"episode"},10,()=>active),/changed/);
 assert.equal(saves,0);assert.deepEqual(cache.show,{});
 active=true;await c.applyMatchOverride({type:"movie"},10,()=>active);assert.equal(saves,1);
 assert(src.includes("reviewEpoch!==peerReviewEpoch"));
 assert(src.includes("await trakt.applyMatchOverride(mediaInfo, chosenId, canApply)"));
 console.log("PASS: expired/replaced peer claim, window/playlist isolation and stale cache-write guard");
})().catch(e=>{console.error(e);process.exitCode=1});
