// Adapt the existing seek controls and lyric renderer to the active IFrame API clock.
function connectVideoClock(run){
 const a=el.nativeAudio, player=run.player;
 if(!a || !player || run.disconnect)return;
 const time=()=>Number(player.getCurrentTime())||0;
 const duration=()=>Number(player.getDuration())||0;
 const oldTime=Object.getOwnPropertyDescriptor(a,'currentTime'),oldDuration=Object.getOwnPropertyDescriptor(a,'duration');
 function restore(key,d){if(d)Object.defineProperty(a,key,d);else delete a[key]}
 Object.defineProperties(a,{
   currentTime:{configurable:true,get:time,set:sec=>{if(Number.isFinite(sec))player.seekTo(Math.max(0,sec),true)}},
   duration:{configurable:true,get:duration}
 });
 const interval=setInterval(()=>{
   if(run!==tvYT || !run.ready)return;
   if(run.token!==state.loadToken){closeTvYT();return}
   if(duration()>0)a.dispatchEvent(new Event('timeupdate'));
 },300);
 run.disconnect=()=>{clearInterval(interval);restore('currentTime',oldTime);restore('duration',oldDuration)};
 a.dispatchEvent(new Event('loadedmetadata'));
}
