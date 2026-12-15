let tvYT=null,tvYTLoader=null,tvSongId='';
function closeTvYT(){
 const run=tvYT;if(run?.disconnect)run.disconnect();tvYT=null;
 if(!run)return;
 clearTimeout(run.timer);
 try{if(run.player)run.player.destroy()}catch(_){}
 run.panel.remove();
}
function loadTvYT(){
 if(window.YT&&window.YT.Player)return Promise.resolve();
 if(!tvYTLoader)tvYTLoader=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   const timeout=setTimeout(()=>{tag.remove();reject(Error('timeout'))},9000);
   window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);resolve()};
   tag.onerror=()=>{clearTimeout(timeout);reject(Error('script'))};
   tag.src='https://www.youtube.com/iframe_api';document.head.appendChild(tag);
 }).catch(e=>{tvYTLoader=null;throw e});
 return tvYTLoader;
}
function startTvYT(id,token){
 if(token!==state.loadToken||!/^[-_a-zA-Z0-9]{11}$/.test(id)||riffOutputIsRemote())return false;
 if(tvYT)return true;
 
 if(hlsInstance){hlsInstance.destroy();hlsInstance=null}
 const panel=document.createElement('div'),mount=document.createElement('div');
 panel.id='riff-video-panel';
 panel.appendChild(mount);document.body.appendChild(panel);
 mount.textContent='Открываем трек в YouTube…';
 const run=tvYT={panel,token};
 const active=()=>tvYT===run&&state.loadToken===token;
 const report=(message)=>{if(window.__riffReportClientDiagnostic)window.__riffReportClientDiagnostic({type:'youtube-player',message,source:'tv'})};
 function status(playing){
   state.isLoadingTrack=false;state.isPlaying=playing;
   if(el.trackLoadingOverlay)el.trackLoadingOverlay.classList.add('hidden');
   document.body.classList.toggle('is-playing',playing);
   updatePlayPauseButton(playing,false);setPlayPauseState(playing,false);
 }
 function fail(reason){
   if(!active())return;
   report(reason);closeTvYT();status(false);
   showToast('YouTube не запустил запись. Нажми ▶ для повтора или ⏭ для следующей.','error');
 }
 function blocked(){
   if(!active())return;
   clearTimeout(run.timer);status(false);report('autoplay-blocked');
   showToast('Нажми ▶ для запуска YouTube','info');
 }
 el.nativeAudio.pause();el.nativeAudio.removeAttribute('src');el.nativeAudio.load();
 status(false);
 run.timer=setTimeout(()=>fail('timeout'),16000);
 loadTvYT().then(()=>{
   if(!active())return;
   run.player=new window.YT.Player(mount,{width:'100%',height:'100%',videoId:id,
     playerVars:{autoplay:1,playsinline:1,origin:location.origin},
     events:{
      onReady(evt){if(active()){run.ready=true;connectVideoClock(run);evt.target.playVideo()}},
      onAutoplayBlocked:blocked,
      onError(evt){fail('error-'+evt.data)},
      onStateChange(evt){
        if(!active())return;
        if(evt.data===1){clearTimeout(run.timer);state._playbackStartedLoadToken=token;status(true);report('playing')}
        if(evt.data===2){clearTimeout(run.timer);status(false)}
        if(evt.data===0){status(false);closeTvYT();state._isNaturalEnding=true;try{playNext()}finally{state._isNaturalEnding=false}}
      }
     }});
 }).catch(()=>fail('api-load'));
 return true;
}
function toggleTvYT(){
 if(!tvYT||!tvYT.ready)return;
 if(tvYT.player.getPlayerState()===1)tvYT.player.pauseVideo();
 else tvYT.player.playVideo();
}
