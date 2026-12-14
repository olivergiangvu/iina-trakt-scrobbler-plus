"use strict";
// In-memory, per-mpv-player exchange. Not an authenticated provider or a
// source of automatic scrobble authorization. Peers independently verify IDs.
const {sha256}=require("./aio-identity-sidecar.js");
const prefix="user-data/iina-plus-identity-v1/";
const ttl=300000;
// Each IINA player plugin instance owns its transport lifecycle. A native
// null mpv handle cannot be caught by JS try/catch. Suspend without I/O.
let suspended=false;
function suspend(){suspended=true;}
function resume(){suspended=false;}
function integer(v,min,max){return Number.isSafeInteger(v)&&v>=min&&v<=max;}
function snapshot(mpv){
  if(suspended)return null;
  try{
    const path=mpv.getString("path"),pos=mpv.getNumber("playlist-playing-pos");
    if(typeof path!=="string"||!path||!integer(pos,0,1000000)||!(mpv.getNumber("duration")>0))return null;
    const entry=String(mpv.getString("playlist/"+pos+"/id")||"");
    const digest=sha256(path);
    return /^[0-9]+$/.test(entry)&&digest?{digest,entry}:null;
  }catch(e){return null;}
}
function same(a,b){return !!(a&&b&&a.digest===b.digest&&a.entry===b.entry);}
function identity(x){
  if(!x||!["episode","movie"].includes(x.kind)||!integer(x.tmdb,1,999999999))return null;
  const imdb=String(x.imdb||"").toLowerCase();
  if(imdb&&!/^tt\d{6,10}$/.test(imdb))return null;
  if(x.kind==="episode"&&(!integer(x.season,1,100)||!integer(x.episode,1,9999)))return null;
  if(x.year!=null&&!integer(x.year,1900,2100))return null;
  return {kind:x.kind,tmdb:x.tmdb,imdb,year:x.year||null,season:x.kind==="episode"?x.season:null,episode:x.kind==="episode"?x.episode:null};
}
// mpv user-data has NODE type. getString() can JSON-serialize its
// string value (including quotes). Unwrap exactly one transport layer.
function readWire(mpv,key){
  if(suspended)return null;
  const raw=mpv.getString(key);
  if(typeof raw!=="string"||raw.length>8192)return null;
  if(raw.charAt(0)!=='"')return raw;
  try{const inner=JSON.parse(raw);return typeof inner==="string"?inner:null;}catch(e){return null;}
}
function slot(peer){return ["episode","trakt"].includes(peer)?prefix+peer:null;}
function clear(mpv,peer){if(suspended)return;try{const key=slot(peer);if(key)mpv.set(key,"");}catch(e){}}
function safeLabel(s){return typeof s==="string"?s.replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,180):"";}
function publish(mpv,peer,source,x,now=Date.now()){
  const key=slot(peer),v=identity(x);
  if(!key||!v||!same(source,snapshot(mpv)))return false;
  try{
    const raw=JSON.stringify({schema:1,provenance:"user-confirmed",peer,source,issued:now,expires:now+ttl,identity:v,label:safeLabel(x.label)});
    mpv.set(key,raw);
    return readWire(mpv,key)===raw;
  }catch(e){return false;}
}
function read(mpv,peer,now=Date.now()){
  if(suspended)return null;
  try{
    const key=slot(peer),raw=key&&readWire(mpv,key);
    if(typeof raw!=="string"||raw.length>2048||!raw)return null;
    const r=JSON.parse(raw);
    if(!r||r.schema!==1||r.peer!==peer||r.provenance!=="user-confirmed"||
       !integer(r.issued,0,Number.MAX_SAFE_INTEGER)||r.issued>now||r.expires!==r.issued+ttl||
       r.expires<=now||!same(r.source,snapshot(mpv)))return null;
    const v=identity(r.identity);
    return v?{identity:v,source:r.source,issued:r.issued,label:safeLabel(r.label)}:null;
  }catch(e){return null;}
}

// Read-only preview: no provider request, no raw media path, no writer.
function claimKey(p){
  return p&&p.source&&p.identity?sha256(JSON.stringify([p.source.digest,p.source.entry,p.issued,p.identity])):"";
}
function conflict(a,b){
  if(!a||!b)return false;
  return a.kind!==b.kind||a.tmdb!==b.tmdb||!!(a.imdb&&b.imdb&&a.imdb!==b.imdb)||
    !!(a.year&&b.year&&a.year!==b.year)||(a.kind==="episode"&&(a.season!==b.season||a.episode!==b.episode));
}
function preview(mpv,peer,local,now=Date.now()){
  const p=read(mpv,peer,now);
  if(!p)return {status:"unavailable",key:"",label:""};
  const v=p.identity, own=identity(local);
  const label=(p.label?p.label+" · ":"")+(v.kind==="episode"?"TV · S"+String(v.season).padStart(2,"0")+"E"+String(v.episode).padStart(2,"0"):"Movie")+
    (v.year?" · "+v.year:"")+" · TMDB "+v.tmdb;
  return {status:own?(conflict(own,v)?"conflict":"same"):"available",key:claimKey(p),label};
}

// Advisory playback status is separate from confirmed identity claims.
// It cannot authorize any import, scrobble, seek or cache override.
const statusSlot="user-data/iina-plus-status-v1/trakt";
const statusTtl=8000;
function clearStatus(mpv){if(suspended)return;try{mpv.set(statusSlot,"");}catch(e){}}
function statusValue(x){
  if(!x||!["fresh-verified","manual","preflight-verified"].includes(x.provenance))return null;
  const id=identity(x.identity);
  if(!id||!["disabled","disconnected","protected","checking","queued","deferred","failed","ready"].includes(x.state))return null;
  const p=x.resumePercent;
  return {identity:id,provenance:x.provenance,state:x.state,
    resumePercent:typeof p==="number"&&Number.isFinite(p)&&p>=0&&p<=100?p:null};
}
function publishStatus(mpv,source,x,now=Date.now()){
  const v=statusValue(x);
  if(!v||!same(source,snapshot(mpv))){clearStatus(mpv);return false;}
  try{const raw=JSON.stringify({schema:1,source,issued:now,expires:now+statusTtl,value:v});mpv.set(statusSlot,raw);return readWire(mpv,statusSlot)===raw;}catch(e){return false;}
}
// Bounded diagnostics contain no path, token, raw property or provider IDs.
function inspectStatus(mpv,local,now=Date.now()){
  const missing=reason=>({status:null,reason});
  if(suspended)return missing("transport-suspended");
  try{
    const own=identity(local);
    if(!own)return missing("local-identity-unavailable");
    const snap=snapshot(mpv);
    if(!snap)return missing("playback-entry-unavailable");
    const raw=readWire(mpv,statusSlot);
    if(typeof raw!=="string"||!raw)return missing("no-peer-record");
    if(raw.length>2048)return missing("invalid-record");
    let r;try{r=JSON.parse(raw);}catch(e){return missing("invalid-record");}
    if(!r||r.schema!==1||!integer(r.issued,0,Number.MAX_SAFE_INTEGER)||r.issued>now||r.expires!==r.issued+statusTtl)return missing("invalid-record");
    if(r.expires<=now)return missing("record-expired");
    if(!same(r.source,snap))return missing("different-playback-entry");
    const v=statusValue(r.value);
    if(!v)return missing("invalid-status");
    if(conflict(own,v.identity))return {status:{state:"conflict",provenance:v.provenance,resumePercent:null},reason:"identity-conflict"};
    return {status:{state:v.state,provenance:v.provenance,resumePercent:v.resumePercent},reason:"received"};
  }catch(e){return missing("read-failed");}
}
function readStatus(mpv,local,now=Date.now()){return inspectStatus(mpv,local,now).status;}
module.exports={snapshot,same,identity,clear,publish,read,claimKey,conflict,preview,publishStatus,readStatus,inspectStatus,clearStatus,suspend,resume};
