"use strict";
const assert=require("node:assert/strict"),p=require("../shared-verified-identity.js"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const mpvMock=()=>{let props={path:"https://example.invalid/v?token=private","playlist/0/id":"1"};return {props,getString:k=>props[k]||"",getNumber:k=>k==="duration"?1800:0,set:(k,v)=>props[k]=v}};
const mpv=mpvMock(),other=mpvMock(),now=1000000,identity={kind:"episode",tmdb:42,imdb:"tt1234567",year:2020,season:2,episode:3};
assert.equal(p.preview(mpv,"episode",null,now).status,"unavailable");
assert(p.publish(mpv,"episode",p.snapshot(mpv),{...identity,label:"Example title"},now));
const preview=p.preview(mpv,"episode",null,now+1);
assert.equal(preview.status,"available");assert(preview.label.includes("Example title"));assert(preview.label.includes("S02E03"));assert(preview.key);
assert.equal(p.preview(mpv,"episode",identity,now+1).status,"same");
assert.equal(p.preview(mpv,"episode",{...identity,tmdb:43},now+1).status,"conflict");
assert.equal(p.preview(mpv,"episode",{...identity,episode:4},now+1).status,"conflict");
assert.equal(p.preview(mpv,"episode",{...identity,year:2021},now+1).status,"conflict");
assert.equal(p.preview(other,"episode",null,now+1).status,"unavailable","separate players");
assert(!JSON.stringify(preview).includes("private"));assert(!JSON.stringify(preview).includes("example.invalid"));
assert.equal(p.preview(mpv,"episode",null,now+300000).status,"unavailable");
assert(p.publish(mpv,"episode",p.snapshot(mpv),identity,now+2));
assert.notEqual(p.preview(mpv,"episode",null,now+3).key,preview.key,"new claim invalidates old action");
let raw=JSON.parse(mpv.props["user-data/iina-plus-identity-v1/episode"]);delete raw.label;
mpv.props["user-data/iina-plus-identity-v1/episode"]=JSON.stringify(raw);
assert.equal(p.preview(mpv,"episode",null,now+3).status,"available","stable protocol compatibility");
mpv.props["playlist/0/id"]="2";assert.equal(p.preview(mpv,"episode",null,now+3).status,"unavailable");
const main=fs.readFileSync(path.join(__dirname,"../main.js"),"utf8"),sidebar=fs.readFileSync(path.join(__dirname,"../sidebar.html"),"utf8");
for(const script of sidebar.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
assert(sidebar.includes('id="peer-assist-use"'));
assert(main.includes("peerIdentity.preview"));
assert(main.includes("if(peerBusy)return;"));
assert(!main.includes("setInterval(useEpisodePeer"));assert(!main.includes("setInterval(useTraktPeer"));
console.log("PASS: assisted local preview, claim renewal, conflict, TTL, separate players, legacy compatibility and UI contract");

const trakt=fs.readFileSync(path.join(__dirname,"../trakt.js"),"utf8");
assert(main.includes('reviewAtClick!==String(peerReview&&peerReview.key||"")'));
assert(main.includes('peerIdentity.claimKey(peerIdentity.read(iina.mpv,"episode"))===review.key'));
assert(main.includes('review?function(){return reviewCurrent()&&shareTarget===currentMedia;}:undefined'));
assert(sidebar.includes('peerReviewKey: correction.peerReviewKey || ""'));
const start=trakt.indexOf("async function applyMatchOverride("),end=trakt.indexOf("// Fresh explicit external-ID resolution.",start);
assert(start>=0&&end>start);
let release,commits=0,current=true;
const ctx=vm.createContext({loadSearchCache:()=>({show:{},movie:{}}),mediaCacheKey:()=>"test",
verifyEpisodeCandidate:()=>new Promise(r=>release=r),createVerifiedEpisodeCacheEntry:()=>({trakt:1}),
saveSearchCache:()=>commits++,learnConfirmedTraktShow:async()=>{},log:()=>{}});
vm.runInContext(trakt.slice(start,end),ctx);
(async()=>{
const pending=ctx.applyMatchOverride({type:"episode",showTitle:"Example",season:2,episode:3},1,()=>current);
current=false;release(true);await assert.rejects(pending,/expired|changed/);assert.equal(commits,0,"expired reviewed claim must never commit");
current=true;const valid=ctx.applyMatchOverride({type:"episode",showTitle:"Example",season:2,episode:3},1,()=>current);
release(true);await valid;assert.equal(commits,1);
console.log("PASS: stale peer review prevented before local override cache write");
})().catch(e=>{console.error(e);process.exitCode=1});
