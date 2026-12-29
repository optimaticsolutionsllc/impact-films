'use strict';
const el=s=>document.querySelector(s), video=el('video'),statusLine=el('p'),retry=el('footer button');
window.onhashchange=()=>location.reload();
retry.onclick=()=>location.reload();
function failed(){
 statusLine.textContent='Unable to open this film. Check your connection and reopen the full link from the proposal.';
 retry.hidden=false;
}
async function openFilm(){
 const match=/^#([123])-([a-f0-9]{64})$/.exec(location.hash);
 if(!match)return;
 const [,id,hex]=match;
 statusLine.textContent='Opening private screening…';
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(hex.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['decrypt']);
 async function read(ext){
  const response=await fetch(id+ext,{credentials:'omit',redirect:'error'});
  if(!response.ok)throw Error();
  const bytes=new Uint8Array(await response.arrayBuffer());
  return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:new TextEncoder().encode(id+ext)},key,bytes.subarray(12));
 }
 const info=JSON.parse(new TextDecoder().decode(await read('.info')));
 el('h1').textContent=info.title;
 video.poster='data:image/png;base64,'+info.poster;
 video.hidden=false;
 statusLine.textContent='Loading captioned film…';
 video.onerror=failed;
 video.onloadedmetadata=()=>{
  statusLine.textContent='Captions included  ·  Please keep this link private.';
  el('details').hidden=false;
 };
 video.src=URL.createObjectURL(new Blob([await read('.bin')],{type:'video/mp4'}));
 for(const cue of info.text.split(/\r?\n\r?\n/)){
  const parts=cue.match(/(\d\d:)?(\d\d):(\d\d)\.(\d+) --> .*\r?\n([\s\S]+)/);
  if(!parts)continue;
  const line=document.createElement('p'),button=document.createElement('button');
  button.textContent=parts[2]+':'+parts[3];
  button.onclick=()=>{video.currentTime=Number(parts[2])*60+Number(parts[3])+Number('0.'+parts[4]);video.scrollIntoView({block:'center'});video.play()};
  line.append(button,parts[5].trim());el('article').append(line);
 }
}
openFilm().catch(failed);
