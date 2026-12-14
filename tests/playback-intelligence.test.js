"use strict";
const assert=require("node:assert/strict"),p=require("../shared-verified-identity.js"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
function mock(){const props={path:"https://example.invalid/video?token=secret","playlist/0/id":"3"};return {props,getString:k=>props[k]||"",getNumber:k=>k==="duration"?1800:0,set:(k,v)=>props[k]=v};}
const m=mock(),other=mock(),t=1000000,id={kind:"episode",tmdb:32,imdb:"tt1234567",season:2,episode:3},source=p.snapshot(m);
const value={identity:id,provenance:"fresh-verified",state:"protected",resumePercent:42};
assert(p.publishStatus(m,source,value,t));
assert.deepEqual(p.readStatus(m,id,t+1),{state:"protected",provenance:"fresh-verified",resumePercent:42});
assert.equal(p.readStatus(m,{...id,episode:4},t+1).state,"conflict");
assert.equal(p.readStatus(m,{...id,episode:4},t+1).resumePercent,null);
assert.equal(p.readStatus(m,null,t+1),null);
assert.equal(p.readStatus(m,id,t+8000),null);
assert.equal(p.readStatus(other,id,t+1),null);
assert.equal(p.read(m,"trakt",t+1),null,"Status is never an import claim");
assert(!JSON.stringify(m.props["user-data/iina-plus-status-v1/trakt"]).includes("secret"));
m.props["playlist/0/id"]="4";assert.equal(p.readStatus(m,id,t+1),null);
assert(!p.publishStatus(m,source,value,t+1));
m.props["playlist/0/id"]="3";assert(!p.publishStatus(m,source,{...value,provenance:"unverified"},t+1));
assert(p.publishStatus(m,source,{...value,resumePercent:"42"},t+1));
assert.equal(p.readStatus(m,id,t+2).resumePercent,null);
p.clearStatus(m);assert.equal(p.readStatus(m,id,t+2),null);
const main=fs.readFileSync(path.join(__dirname,"../main.js"),"utf8");
console.log("PASS: advisory status exact identity, expiry, conflict, player isolation, no import claim");

assert(main.includes('resume=currentResumeStatus()'));
assert(main.includes('if(currentMedia.manuallyCorrected)'));
assert(main.includes('id=confirmed?confirmed.identity:null;'));
assert(main.includes('publishPeerStatus();'));
assert(main.includes('generation===peerStatusGeneration'));
const a=main.indexOf("var peerStatusActive="),b=main.indexOf("function refreshPeerPreview(",a);assert(a>=0&&b>a);
let sent=[],clears=0;
const ctx=vm.createContext({currentMedia:{source:{path:"video"},freshState:"verified",mediaInfo:{type:"episode",tmdb:32,imdb:"tt1234567",season:2,episode:3}},iptvPlayback:null,
 iina:{mpv:{getString:()=> "video"}},peerIdentity:{identity:p.identity,snapshot:()=>({entry:"3"}),publishStatus:(m,s,v)=>{sent.push(v);return true;},clearStatus:()=>clears++,read:()=>null},
 currentResumeStatus:()=>({status:"protected",blocked:true,resumePercent:42}),trakt:{getAuthStatus:()=>({connected:true}),getApiStatus:()=>({mode:"online"})},isScrobblingEnabled:()=>true});
vm.runInContext(main.slice(a,b),ctx);
ctx.peerStatusActive=true;ctx.publishPeerStatus();assert.equal(sent.at(-1).state,"protected");
ctx.currentMedia.manuallyCorrected=true;ctx.publishPeerStatus();assert.equal(sent.length,1);assert.equal(clears,1);
ctx.currentMedia.manuallyCorrected=false;ctx.iptvPlayback={};ctx.publishPeerStatus();assert.equal(sent.length,1);
ctx.iptvPlayback=null;ctx.stopPeerStatus();ctx.publishPeerStatus();assert.equal(sent.length,1);assert.equal(clears,1,"stop must not call native clear");
console.log("PASS: publisher refuses IPTV, stale lifecycle and unproved manual selection");

 // After teardown, any mpv call would be a native fatal error, not a JS exception.
 // Count invocations as well as throwing so try/catch cannot mask a regression.
 let nativeCalls=0;
 const dead={getString(){nativeCalls++;throw Error("destroyed");},getNumber(){nativeCalls++;throw Error("destroyed");},set(){nativeCalls++;throw Error("destroyed");}};
 p.suspend();
 p.clear(dead,"trakt");p.clearStatus(dead);
 assert.equal(p.snapshot(dead),null);
 assert.equal(p.read(dead,"trakt",t+1),null);
 assert.equal(p.readStatus(dead,id,t+1),null);
 assert.equal(p.publish(dead,"trakt",source,id,t+1),false);
 assert.equal(p.publishStatus(dead,source,value,t+1),false);
 assert.equal(p.preview(dead,"episode",id,t+1).status,"unavailable");
 assert.equal(nativeCalls,0,"no native calls after suspension");
 p.resume();assert(p.publishStatus(m,p.snapshot(m),value,t+2));
 assert.equal(p.readStatus(m,id,t+3).state,"protected");
 assert(main.includes('peerIdentity.suspend();'));
 assert(main.includes('peerIdentity.resume();'));
 console.log("PASS: no native property reads or writes after teardown; file-loaded can resume transport");

assert(p.publishStatus(m,p.snapshot(m),{...value,provenance:"preflight-verified"},t+4));
assert.equal(p.readStatus(m,id,t+5).provenance,"preflight-verified");
const noWrite=mock();noWrite.set=()=>{};
assert.equal(p.publishStatus(noWrite,p.snapshot(noWrite),value,t+4),false,"silent native rejection must not report success");

ctx.iptvPlayback=null;ctx.peerStatusActive=true;
const ordinary=ctx.currentMedia;ordinary.freshState="";ordinary.manuallyCorrected=false;ordinary.resumeGate={};ordinary.resumeVerifiedTraktId=91;
ordinary.peerStatusProof={gate:ordinary.resumeGate,info:ordinary.mediaInfo,traktId:91,identity:id};
ctx.publishPeerStatus();assert.equal(sent.at(-1).provenance,"preflight-verified");
const count=sent.length;ordinary.resumeGate={};ctx.publishPeerStatus();assert.equal(sent.length,count,"old preflight must not publish after new gate");
ordinary.peerStatusProof=null;
let releaseLookup;ctx.trakt.getPlaybackStatusIdentity=()=>new Promise(r=>releaseLookup=r);
(async()=>{
 const gate=ordinary.resumeGate,info=ordinary.mediaInfo;
 const lookup=ctx.resolvePreflightStatus(ordinary,gate,info,91);
 ordinary.resumeGate={};releaseLookup(id);await lookup;
 assert.equal(ordinary.peerStatusProof,null,"late preflight result discarded");
 const valid=ctx.resolvePreflightStatus(ordinary,ordinary.resumeGate,info,91);releaseLookup(id);await valid;
 assert.equal(ordinary.peerStatusProof.identity.tmdb,32);
 console.log("PASS: ordinary matched playback telemetry and stale preflight protection");
})().catch(e=>{console.error(e);process.exitCode=1});

const diag=mock();
assert.equal(p.inspectStatus(diag,id,t).reason,"no-peer-record");
assert.equal(p.inspectStatus(diag,null,t).reason,"local-identity-unavailable");
assert(p.publishStatus(diag,p.snapshot(diag),value,t));
assert.equal(p.inspectStatus(diag,id,t+1).reason,"received");
assert.equal(p.inspectStatus(diag,{...id,episode:5},t+1).reason,"identity-conflict");
assert.equal(p.inspectStatus(diag,id,t+8000).reason,"record-expired");
diag.props["playlist/0/id"]="9";
assert.equal(p.inspectStatus(diag,id,t+1).reason,"different-playback-entry");
p.suspend();assert.equal(p.inspectStatus(dead,id,t).reason,"transport-suspended");assert.equal(nativeCalls,0);p.resume();
console.log("PASS: bounded receiver diagnostics preserve identity and teardown safeguards");
assert(main.includes('peerStatusDiagnostic=peerStatusPublished?"published":"mpv-write-not-confirmed"'));
assert(main.includes('peerStatusDiagnostic: peerStatusDiagnostic'));

 // Real mpv NODE getString serializes string nodes as JSON strings.
 const node=mock(),nativeGet=node.getString;
 node.getString=k=>k.startsWith("user-data/")&&Object.hasOwn(node.props,k)?JSON.stringify(node.props[k]):nativeGet(k);
 assert(p.publishStatus(node,p.snapshot(node),value,t));
 assert.equal(p.inspectStatus(node,id,t+1).reason,"received");
 assert.equal(p.readStatus(node,id,t+1).resumePercent,42);
 assert(p.publish(node,"episode",p.snapshot(node),{...id,label:'Unicode 漢字 "quote" \\ slash'},t));
 assert.equal(p.read(node,"episode",t+1).identity.tmdb,32);
 assert.equal(p.read(node,"episode",t+1).label,'Unicode 漢字 "quote" \\ slash');
 assert.equal(p.readStatus(node,id,t+8000),null);
 assert.equal(p.readStatus(node,{...id,episode:99},t+1).state,"conflict");
 node.props["user-data/iina-plus-status-v1/trakt"]=JSON.stringify(node.props["user-data/iina-plus-status-v1/trakt"]);
 assert.equal(p.inspectStatus(node,id,t+1).reason,"invalid-record","reject nested encoding beyond one wire layer");
 p.clearStatus(node);assert.equal(p.inspectStatus(node,id,t+1).reason,"no-peer-record");
 p.clear(node,"episode");assert.equal(p.read(node,"episode",t+1),null);
 console.log("PASS: real mpv NODE serialized string transport, readback, Unicode, expiry, conflict and clear");

const rcSidebar=fs.readFileSync(path.join(__dirname,"../sidebar.html"),"utf8");
assert(rcSidebar.includes('id="peer-transport-diagnostic"'));
assert(rcSidebar.includes('setText("peer-transport-diagnostic",playback.peerStatusDiagnostic||"Unavailable")'));
assert(!rcSidebar.includes('p.label+(playback.peerStatusDiagnostic'));
console.log("PASS: RC sender diagnostics are separate from match provenance");
