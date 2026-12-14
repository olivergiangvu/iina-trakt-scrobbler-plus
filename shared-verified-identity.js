"use strict";
// In-memory, per-mpv-player exchange. Not an authenticated provider or a
// source of automatic scrobble authorization. Peers independently verify IDs.
const {sha256}=require("./aio-identity-sidecar.js");
const prefix="user-data/iina-plus-identity-v1/";
const ttl=300000;
function integer(v,min,max){return Number.isSafeInteger(v)&&v>=min&&v<=max;}
function snapshot(mpv){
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
function slot(peer){return ["episode","trakt"].includes(peer)?prefix+peer:null;}
function clear(mpv,peer){try{const key=slot(peer);if(key)mpv.set(key,"");}catch(e){}}
function safeLabel(s){return typeof s==="string"?s.replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,180):"";}
function publish(mpv,peer,source,x,now=Date.now()){
  const key=slot(peer),v=identity(x);
  if(!key||!v||!same(source,snapshot(mpv)))return false;
  try{
    const raw=JSON.stringify({schema:1,provenance:"user-confirmed",peer,source,issued:now,expires:now+ttl,identity:v,label:safeLabel(x.label)});
    mpv.set(key,raw);
    return mpv.getString(key)===raw;
  }catch(e){return false;}
}
function read(mpv,peer,now=Date.now()){
  try{
    const key=slot(peer),raw=key&&mpv.getString(key);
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
module.exports={snapshot,same,identity,clear,publish,read,claimKey,conflict,preview};
