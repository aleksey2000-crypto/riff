window.riffMobile=function(s,p){
 if(document.getElementById('handset'))return;
 const audio=document.getElementById('native-audio'),root=document.createElement('section');
 root.id='handset';
 root.innerHTML=`<header id="rmTopbar"><button id="rmGear" aria-label="Профиль"><img src="./assets/icon.png" alt=""></button><strong>Riff <svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 0v24M0 12h24M6 1.6l12 20.8M1.6 6l20.8 12M1.6 18L22.4 6M6 22.4l12-20.8"/></svg> Музыка</strong><div><button id="rmFor">Для вас</button><button id="rmTop">Тренды</button></div><button id="rmFind" aria-label="Поиск"></button></header>
 <main><h1></h1><form hidden><input type="search" placeholder="Трек или исполнитель" required maxlength="120"><button>Найти</button></form><section id="rmRows"></section></main>
 <div id="rmBar" hidden><button id="rmOpen"><img alt=""><span></span></button><button id="rmMiniLike" aria-label="Мне нравится"></button><button data-action="play" aria-label="Воспроизведение"></button></div>
 <nav><button>Главная</button><button>Поиск</button><button>Медиатека</button><button>Профиль</button></nav>
 <section id="rmFull" hidden><header><button id="rmClose" aria-label="Свернуть"></button><b id="rmSource"></b><button id="rmQueue" aria-label="Очередь"></button></header>
 <img id="rmArt" alt=""><div id="rmLyrics" hidden></div>
 <div id="rmMeta"><div><h2></h2><small></small></div><button id="rmShare" aria-label="Поделиться"></button><button id="rmMore" aria-label="Ещё"></button></div>
 <div id="rmSeek"><input type="range" aria-label="Перемотка" min="0" step=".1" value="0"><small id="rmTime"><span></span><span></span></small></div>
 <div id="rmTransport"><button id="rmBan" aria-label="Не нравится"></button><button data-action="prev" aria-label="Предыдущий"></button><button data-action="play" aria-label="Воспроизведение"></button><button data-action="next" aria-label="Следующий"></button><button id="rmHeart" aria-label="Мне нравится"></button></div>
 <div id="rmTools"><button id="rmRepeat" aria-label="Повторять трек"></button><button id="rmText" aria-label="Текст песни"></button><button id="rmSave" aria-label="Добавить в медиатеку"></button></div>
 <div id="rmOutputRow"><button id="rmOutput" aria-label="Устройство воспроизведения"><i></i><span><small>Где слушать</small><strong id="rmOutputName">Это устройство</strong></span><b>›</b></button></div>
 <button id="rmSeed"><small></small><strong></strong></button>
 <dialog id="rmSheet"><section></section><button>Закрыть</button></dialog></section>`;
 document.body.appendChild(root);
 const $=sel=>root.querySelector(sel),bar=$('#rmBar'),full=$('#rmFull'),list=$('#rmRows'),lyrics=$('#rmLyrics'),seek=$('input[type=range]');
 const tabs=[...root.querySelectorAll('nav button')];
 let tab=0,serial=0,cur,lines,active,drag=false,signature='',waveRefreshPromise=null,waveRefreshAgain=false,waveRenderAfter=false,wasWaveActive=!!s.myWaveActive,prefetchBudget=6,prefetchQueue=[],prefetchActive=0,prefetchGen=0,prefetchWarm=0,lastWaveAt=0;
 const visibleSet=new Set();let ioTimer=0;
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
   for(const e of entries){if(e.isIntersecting)visibleSet.add(e.target);else visibleSet.delete(e.target)}
   clearTimeout(ioTimer);
   ioTimer=setTimeout(()=>{
     if(!root.isConnected)return;
     let sent=0;
     for(const b of visibleSet){
       if(sent>=2||prefetchBudget<=0)break;
       const t=b._riffTrack;
       if(!t||t._riffQueued)continue;
       t._riffQueued=true;prefetchBudget--;sent++;queuePrefetch(t);
     }
   },320);
 }):null;
 function warmSpeculative(t){
   if(!t||t.platform==='local'||navigator.onLine===false||!window.__riffPrefetchTrack)return;
   window.__riffPrefetchTrack(t,true).catch(()=>{})
 }
 function queuePrefetch(t){
   if(!t||t.platform==='local'||navigator.onLine===false||!window.__riffPrefetchTrack)return;
   prefetchQueue.push({t,gen:prefetchGen});
   pumpPrefetch()
 }
 async function pumpPrefetch(){
   while(prefetchActive<2&&prefetchQueue.length){
     const job=prefetchQueue.shift();
     if(!job||job.gen!==prefetchGen)continue;
     prefetchActive++;
     (async()=>{
       try{
         while(s.isLoadingTrack&&job.gen===prefetchGen){await new Promise(r=>setTimeout(r,300))}
         if(job.gen!==prefetchGen)return;
         const shouldWarm=prefetchWarm<3;if(shouldWarm)prefetchWarm++;
         await window.__riffPrefetchTrack(job.t,shouldWarm).catch(()=>{});
       }finally{
         prefetchActive--;
         if(prefetchQueue.length)setTimeout(pumpPrefetch,60)
       }
     })()
   }
 }
 const label=t=>t.title||t.name||'Без названия';
 const isAllowed=(t,ctx)=>!t?false:(ctx==='favorites'||ctx==='playlist'||(!p.isTrackBlocked?.(t)&&!p.isArtistBlocked?.(t.artist)));
 const cover=t=>p.getTrackThumbUrl(t)||t.artwork||'./assets/icon.png';
 function artwork(img,t){
   const sources=[cover(t)];
   if(/^[\w-]{11}$/.test(t.id))sources.push('https://i.ytimg.com/vi/'+t.id+'/hqdefault.jpg');
   sources.push('./assets/icon.png');
   const queue=[...new Set(sources)];
   img.referrerPolicy='no-referrer';
   img.onerror=()=>{
     if(queue.length){img.src=queue.shift();return}
     img.onerror=null;
     img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#29282a"/><path fill="#ffda35" d="M20 14l15-3v21a5 5 0 1 1-3-4.6V17l-9 2v15a5 5 0 1 1-3-4.6z"/></svg>')
   };
   img.src=queue.shift();
 }
 function item(tag,text,parent=list){let n=document.createElement(tag);n.textContent=text;parent.appendChild(n);return n}
 function button(text,fn){let b=item('button',text);b.onclick=fn;return b}
 function tracks(rows,context){
   const isChart=context==='chart';
   const q=(rows||[]).filter(t=>isAllowed(t,context)).map(t=>({...t,...(isChart?{_chartRecording:true}:{}),platform:t.platform||t.source||'ytmusic',url:t.url||t.uri||'',thumbnail:cover(t)}));
   const prefetchLimit=Math.min(q.length,Math.max(0,prefetchBudget));
   prefetchBudget-=prefetchLimit;
   q.forEach((t,i)=>{
     if(i<prefetchLimit){t._riffQueued=true;queuePrefetch(t)}
     const b=button('',()=>{if(tab===1&&field.value.trim())remember(field.value.trim());const leavingWave=s.myWaveActive;p.playTrack(t,q,i,context);wasWaveActive=!!s.myWaveActive;if(leavingWave)setTimeout(()=>refreshWave(tab===0),2500);bar.hidden=false});
     b._riffTrack=t;if(io&&i>=prefetchLimit)io.observe(b);
     b.addEventListener('pointerdown',()=>warmSpeculative(t),{passive:true});
     b.className='rmRow';let img=item('img','',b);img.loading='lazy';img.alt='';artwork(img,t);
     let name=item('span',label(t),b);item('small',t.artist||'',name);item('i','▶',b);
   });return q.length
 }
 async function get(path){
   const r=await fetch('http://127.0.0.1:38472/api/'+path,{signal:AbortSignal.timeout(16000)});
   if(!r.ok)throw Error();return (await r.json()).tracks||[];
 }
 const icons={
 rmClose:'M4 8l8 8 8-8',rmDevices:'M9 16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16M6 20h3M18 12c-6-5-9 3 0 9 9-6 6-14 0-9Z',
 rmQueue:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
 rmShare:'M12 15V2m-5 5 5-5 5 5M4 13v6q0 2 2 2h12q2 0 2-2v-6',
 rmMore:'M12 4v.1M12 12v.1M12 20v.1',
 rmBan:'M3 3l18 18M11 6q6-6 9 0 2 3-1 6M5 6q-4 4 1 9l6 6 4-5',
 prev:'M4 3h2v18H4zM20 3v18L7 12z',next:'M18 3h2v18h-2zM4 3v18l13-9z',
 rmRepeat:'M3 15V8a3 3 0 0 1 3-3h10m-3-3 3 3-3 3M21 9v7a3 3 0 0 1-3 3H8m3-3-3 3 3 3',
 rmText:'M3 4h11M8.5 4v12M13 9h8M13 14h8M8 19h13',
 check:'M4 12l6 6L20 5',plus:'M12 4v16M4 12h16',
  music:'M9 17V5l12-3v12M9 8l12-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 14a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  heart:'M12 20.5 3.6 12A5.8 5.8 0 0 1 12 4.6 5.8 5.8 0 0 1 20.4 12Z',
  user:'M17 7A5 5 0 1 1 7 7a5 5 0 1 1 10 0M3 22c0-10 18-10 18 0',
  play:'M6 3v18L21 12Z',pause:'M5 4h4v16H5ZM15 4h4v16h-4Z',
  clock:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 6v6l4 2',
  adjust:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
 };
 const svg=k=>'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="'+(['play','pause','prev','next'].includes(k)?'currentColor':'none')+'"><path d="'+icons[k]+'"/></svg>';
 for(const id of ['rmClose','rmQueue','rmShare','rmMore','rmBan','rmRepeat','rmText'])$('#'+id).innerHTML=svg(id);
 $('#rmOutput i').innerHTML=svg('rmDevices');
 for(const key of ['prev','next'])$('[data-action='+key+']').innerHTML=svg(key);
 $('#rmHeart').innerHTML=svg('heart');
 const sheet=$('#rmSheet'),content=$('#rmSheet section');
 root.append(sheet);$('#rmSheet button').onclick=()=>sheet.close();
 function menu(title){content.replaceChildren();item('h2',title,content);sheet.showModal()}
 function option(text,fn){item('button',text,content).onclick=()=>{sheet.close();fn()}}
 function refreshWave(renderAfter=false){
   waveRenderAfter=waveRenderAfter||renderAfter;
   if(waveRefreshPromise){waveRefreshAgain=true;return waveRefreshPromise}
   lastWaveAt=Date.now();
   waveRefreshPromise=(async()=>{
     let result=false,passes=0;
     do{
       waveRefreshAgain=false;
       result=await Promise.resolve().then(()=>p.fetchPersonalVibe?.(true)).catch(()=>false);
       if(s.myWaveActive&&s.handsetMode===0&&s.currentTrack){
         const remaining=Math.max(0,(s.queue?.length||0)-1-(s.queueIndex||0));
         const fresh=(s.vibeTracks||[]).filter(t=>!p.isSameTrack(t,s.currentTrack)&&!(s.queue||[]).some(q=>p.isSameTrack(q,t))).map(t=>({...t,_isRecommended:true}));
         if(remaining<2&&fresh.length){s.queue=[...(s.queue||[]),...fresh]}
       }
       passes++
     }while(waveRefreshAgain&&passes<2);
     if(waveRenderAfter&&tab===0)show(0,false,true);
     return result
   })().finally(()=>{waveRefreshPromise=null;waveRefreshAgain=false;waveRenderAfter=false});
   return waveRefreshPromise
 }
 $('#rmOutput').onclick=async()=>{
   menu('Устройства');const hint=item('p','Ищем устройства…',content);
   try{await p.refreshDevices();const devices=document.getElementById('riff-device-target');
    if(!hint.isConnected)return;
    const online=[...(devices?.options||[])].filter(d=>d.value&&!d.disabled&&!/не в сети|offline/i.test(d.textContent));
    hint.textContent=online.length?'Выбери, где слушать':'Нет устройств в сети';
    for(const d of online)option(d.text,async()=>{await p.switchDevice(d.value);$('#rmOutputName').textContent=d.text.replace(/\s*[·•].*$/,'')})
   }catch{hint.textContent='Не удалось получить список устройств'}
 };
 $('#rmBan').onclick=async()=>{
   const curTrack=s.currentTrack;if(!curTrack)return;
   const wasBlocked=!!p.isTrackBlocked?.(curTrack);
   p.toggleBlockTrack(curTrack);
   if(!wasBlocked){
     try{
       const mf=JSON.parse(localStorage.getItem('riff_mix_feedback')||'{}');
       mf.dislikedTracks=Array.isArray(mf.dislikedTracks)?mf.dislikedTracks:[];
       if(!mf.dislikedTracks.some(x=>p.isSameTrack?.(x,curTrack)))mf.dislikedTracks.unshift({id:curTrack.id||'',url:curTrack.url||'',title:curTrack.title||'',artist:curTrack.artist||''});
       localStorage.setItem('riff_mix_feedback',JSON.stringify(mf));
     }catch{}
     s.vibeTracks=(s.vibeTracks||[]).filter(x=>!p.isSameTrack?.(x,curTrack)&&!p.isTrackBlocked?.(x)&&!p.isArtistBlocked?.(x?.artist));
     if(Array.isArray(s.queue)){
       const curIdx=s.queueIndex||0;
       s.queue=s.queue.filter((x,i)=>i===curIdx||(!p.isSameTrack?.(x,curTrack)&&!p.isTrackBlocked?.(x)&&!p.isArtistBlocked?.(x?.artist)));
     }
     try{localStorage.removeItem('riff_my_wave_cache')}catch{}
     try{if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
     p.collectDislikeTracks?.();
     syncImportedState();
     const hasMore=(s.queue||[]).some((x,i)=>i>(s.queueIndex||0)&&!p.isTrackBlocked?.(x)&&!p.isArtistBlocked?.(x?.artist));
     if(hasMore){await p.playNext();refreshWave(tab===0)}
     else{const a=audio;if(a)a.pause();await refreshWave(tab===0);const fresh=(s.vibeTracks||[]).filter(x=>!p.isTrackBlocked?.(x)&&!p.isArtistBlocked?.(x?.artist));if(fresh.length){s.queue=fresh.map(x=>({...x,_isRecommended:true}));await p.playTrack(s.queue[0],s.queue,0,'wave')}}
   }
   update();
   if(tab===0||tab===4||tab===5)show(tab,false,true);
 };
 $('#rmSave').onclick=()=>$('#rmHeart').click();
 $('#rmShare').onclick=async()=>{
   const t=s.currentTrack, text=[t.artist,label(t)].filter(Boolean).join(' — ');let url=/^https:\/\/(music\.)?(www\.)?youtube\.com\//.test(t.url)?t.url:undefined;
   try{
     const r=await fetch('https://92.5.154.152.nip.io/r-links',{method:'POST',body:JSON.stringify({k:'track',u:'Riff',t:label(t),items:[{i:String(t.id||'').replace(/^ytm:/,''),n:label(t),a:t.artist||'',r:url}]})});
     if(!r.ok)throw Error();
     url='https://music.rifflrc.xyz/s/?'+await r.text()
   }catch{menu('Не удалось создать ссылку');return}
   try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(url||text);menu('Скопировано')}}catch(e){if(e.name!=='AbortError')menu(text)}
 };
 $('#rmMore').onclick=()=>{
   menu(label(s.currentTrack));
   if(s.currentTrack?.artist){
     const art=s.currentTrack.artist,artBlocked=!!p.isArtistBlocked?.(art);
     option(artBlocked?('Вернуть: '+art):('Не предлагать: '+art),async()=>{
       p.toggleBlockArtist?.(art);
       if(!artBlocked){
         s.vibeTracks=(s.vibeTracks||[]).filter(x=>!p.isArtistBlocked?.(x?.artist));
         if(Array.isArray(s.queue)){
           const curIdx=s.queueIndex||0;
           s.queue=s.queue.filter((x,i)=>i===curIdx||!p.isArtistBlocked?.(x?.artist));
         }
         try{localStorage.removeItem('riff_my_wave_cache')}catch{}
         try{if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
         const hasMore=(s.queue||[]).some((x,i)=>i>(s.queueIndex||0)&&!p.isTrackBlocked?.(x)&&!p.isArtistBlocked?.(x?.artist));
         if(hasMore){await p.playNext();refreshWave(tab===0)}
         else{const a=audio;if(a)a.pause();await refreshWave(tab===0);const fresh=(s.vibeTracks||[]).filter(x=>!p.isTrackBlocked?.(x)&&!p.isArtistBlocked?.(x?.artist));if(fresh.length){s.queue=fresh.map(x=>({...x,_isRecommended:true}));await p.playTrack(s.queue[0],s.queue,0,'wave')}}
       }
       update();if(tab===0||tab===4||tab===5)show(tab,false,true);
     });
   }
   option('Найти исполнителя',()=>{closePlayer();find(s.currentTrack.artist||'')});
   option('Очередь',()=>$('#rmQueue').click());
   option('Настройки',()=>{closePlayer();show(7)})
 };
 $('#rmSeed').onclick=()=>{const t=s.currentTrack;closePlayer();if(p.startTrackWaveRadio){p.startTrackWaveRadio(t);return}s.myWaveActive=true;s.handsetMode=0;refreshWave(false);p.playTrack(t,[t,...(s.vibeTracks||[]).filter(x=>!p.isSameTrack(x,t)).map(x=>({...x,_isRecommended:true}))],0,'wave')};
 const names=tabs.map(b=>b.textContent);
 tabs.forEach((b,i)=>{b.setAttribute('aria-label',names[i]);b.innerHTML=svg(['music','search','heart','user'][i])});
 $('#rmFind').innerHTML=svg('search');$('#rmFind').onclick=()=>{show(1);$('form input').focus()};
 $('#rmMiniLike').innerHTML=svg('heart');$('#rmMiniLike').onclick=()=>$('#rmHeart').click();
 $('#rmFor').onclick=()=>show(0);$('#rmTop').onclick=()=>show(5);
 const main=$('main');
 main.onscroll=()=>root.classList.toggle('scrolled',tab===0&&main.scrollTop>90);
 let frame,mode=0,filter=0;
 function aurora(canvas){
   const ctx=canvas.getContext('2d'),N=176;
   if(!ctx)return;
   canvas.width=canvas.height=N;
   const img=ctx.createImageData(N,N),pixels=img.data;
   const reduced=prefs.still||matchMedia('(prefers-reduced-motion: reduce)').matches;
   const points=[];
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const u=x/N*2-1,v=y/N*2-1;
     const a=Math.atan2(v,u);
     points.push([Math.hypot(u,v),v,Math.sin(3*a),Math.cos(3*a),Math.cos(5*a),Math.sin(5*a),Math.cos(8*a),Math.sin(8*a),Math.cos(a*2),Math.sin(a*2),Math.sin(a*4),Math.cos(a*4)])
   }
   let last=-100;
   function paint(ms){
     if(!canvas.isConnected)return;
     if(!reduced)frame=requestAnimationFrame(paint);
     if(ms-last<66||(!reduced&&last>0&&(main.scrollTop>canvas.clientHeight||!full.hidden||root.hidden||!root.offsetWidth)))return;
     last=ms;
     const t=ms*.00068;
     let j=0;
     const c=Math.cos(t),sn=Math.sin(t),c5=Math.cos(t*.8),s5=Math.sin(t*.8),c8=Math.cos(t*1.4),s8=Math.sin(t*1.4),c2=Math.cos(t*.5),s2=Math.sin(t*.5),c4=Math.cos(t*1.5),s4=Math.sin(t*1.5);
     for(const [r,y,A,B,C,D,E,F,G,H,I,J] of points){
       if(r>=1){j+=4;continue}
       const d=r+.072*(A*c+B*sn)+.061*(C*c5+D*s5)+.033*(E*c8-F*s8);
       const glow=Math.exp(-12*(d-.56)**2),edge=Math.exp(-180*(d-.63)**2);
       const core=1/(1+Math.exp(13*(d-.56)));
       const pink=(.5+.5*(G*c2-H*s2))**2;
       const green=Math.max(0,y*1.4)**3;
       const shine=.5+.5*(I*c4+J*s4);
       const mask=Math.min(1,Math.max(0,(1-r)*4));
       pixels[j++]=(core*21+glow*(16+pink*166+green*70)+edge*shine*51)*mask;
       pixels[j++]=(core*4+glow*(16+green*152+Math.max(0,-y)*142)+edge*shine*35)*mask;
       pixels[j++]=(core*178+glow*(130+Math.max(0,-y)*124-green*97)+edge*shine*42)*mask;
       pixels[j++]=255
     }
     ctx.putImageData(img,0,0)
   }
   paint(performance.now())
 }
 function openList(title,rows,context){
   show(6);$('h1').textContent=title;
   if(!tracks(rows,context))item('p','Здесь пока нет треков.')
 }
 function face(parent,t,icon){
   if(!t){let i=item('i','',parent);i.innerHTML=svg(icon);return}
   let img=item('img','',parent);img.alt='';artwork(img,t)
 }
 function home(){
   const fav=s.favorites||[],recent=(s.history||[]).filter(t=>isAllowed(t,'history')),wave=(s.vibeTracks||[]).filter(t=>isAllowed(t,'wave'));
   const groups=[wave.length?wave:fav.filter(t=>isAllowed(t,'wave')).length?fav.filter(t=>isAllowed(t,'wave')):recent,fav,recent];
   const titles=['Для вас','Мне нравится','История'];
   if(!groups[mode].length)mode=0;
   const hero=item('div','');hero.className='rmHero';
   aurora(item('canvas','',hero));
   const start=item('button','',hero);start.id='rmStart';
   start.innerHTML='<i></i>Моя волна';
   const choose=item('button','',hero);choose.id='rmChoose';choose.innerHTML=svg('adjust')+titles[mode];
   const notice=item('small','',hero);
   const panel=item('div','',hero);panel.hidden=true;
   choose.onclick=()=>panel.hidden=!panel.hidden;
   groups.forEach((g,i)=>{if(g.length||!i){let b=item('button',titles[i],panel);b.onclick=()=>{mode=i;show(0)}}});
   const info=()=>window.__riffMusicReady==='error'?'Синхронизация недоступна · Открыть профиль':window.__riffMusicReady?'Найти первые треки':'Подключаем медиатеку…';
   start.addEventListener('pointerdown',()=>{
     const source=mode===0?(s.vibeTracks?.length?s.vibeTracks:groups[0]):groups[mode];
     if(source?.[0])warmSpeculative(source[0])
   },{passive:true});
   start.onclick=async()=>{
     if(s.myWaveActive&&s.currentTrack&&s.handsetMode===mode){p.togglePlayPause();return}
     const source=mode===0?(s.vibeTracks?.length?s.vibeTracks:groups[0]):groups[mode];
     if(!source.length){show(window.__riffMusicReady==='error'?3:1);return}
     const ctx=mode===0?'wave':(mode===1?'favorites':'history');
     const queue=source.slice().map(t=>mode===0?{...t,_isRecommended:true}:t);
     s.handsetMode=mode;s.myWaveActive=mode===0;
     if(mode===0)p.rememberStartedWaveKeys?.(queue);
     await p.playTrack(queue[0],queue,0,ctx);update();
     if(mode===0)setTimeout(()=>refreshWave(false),1800)
   };
   if(!groups[0].length){notice.textContent=info();notice.onclick=start.onclick}
   const rail=item('div','');rail.className='rmRail';
   const artists=g=>[...new Set(g.map(t=>t.artist).filter(Boolean))].join(', ');
   for(const [i,g] of groups.entries()){
     if(i&&!g.length)continue;
     const b=item('button','',rail);b.onclick=()=>g.length?openList(titles[i],g,'playlist'):show(1);
     face(b,g[0],'music');if(g[1])face(b,g[1]);
     const title=item('span',titles[i],b);item('small',artists(g)||'Открыть поиск',title)
   }
   const pair=item('div','');pair.className='rmPair';
   [fav,recent].forEach((g,i)=>{
     const b=item('button','',pair);b.onclick=()=>i?openList('История',g,'history'):show(2);
     face(b,g[0],i?'clock':'heart');
     const title=item('span',titles[i+1],b);
     item('small',i?(artists(g)||'Пока пусто'):g.length+' '+new Intl.PluralRules('ru').select(g.length).replace('one','трек').replace('few','трека').replace('many','треков'),title)
   });
   const mix=item('div','');mix.className='rmMix';
   item('h2','Миксы',mix);
   const ribbon=item('div','');ribbon.className='rmRibbon';
   const pools=[groups[0],fav,recent];
   const refresh=()=>{
     ribbon.replaceChildren();
     const pool=pools[filter];
     const sets=filter===1?[...new Set(pool.map(t=>t.artist))].filter(Boolean).slice(0,8).map(a=>[a,pool.filter(t=>t.artist===a)]):[[filter===2?'Снова в эфире':'Микс дня',pool]];
     for(const [title,q] of sets){
       let b=item('button','',ribbon);
       item('small',filter===1?'По исполнителю':filter===2?'Из истории':'На основе твоей музыки',b);
       const name=item('span','',b);name.innerHTML=svg('play');name.append(title);
       b.addEventListener('pointerdown',()=>{if(q?.[0])warmSpeculative(q[0])},{passive:true});
       b.onclick=()=>{const leavingWave=s.myWaveActive;s.myWaveActive=false;p.playTrack(q[0],q,0,'playlist');wasWaveActive=false;if(leavingWave)setTimeout(()=>refreshWave(tab===0),2500)};
     }
   };
   if(!pools[filter].length)filter=0;
   ['Топ','Артисты','Недавние'].forEach((name,i)=>{
     if(!pools[i].length)return;
     const b=item('button',name,mix);b.classList.toggle('selected',i===filter);
     b.onclick=()=>{filter=i;mix.querySelectorAll('button').forEach(n=>n.classList.toggle('selected',n===b));refresh()}
   });
   if(groups[0].length){refresh();item('h2','Для вас');tracks(groups[0].slice(0,15).map(t=>wave.length?{...t,_isRecommended:true}:t),wave.length?'wave':'playlist');if(fav[0])queuePrefetch(fav[0]);if(recent[0])queuePrefetch(recent[0])}
   else {mix.hidden=true;ribbon.hidden=true}
   button('Тренды  ›',()=>show(5));update()
 }
 const account=window.__riffAccountProfile||{};
 const storageKey='riff.handset.'+(account.id||'guest');
 let prefs={};
 try{prefs=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
 const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch{}};
 function applyPrefs(){
   root.classList.toggle('compact',!!prefs.compact);
   root.classList.toggle('still',!!prefs.still);
 }
 applyPrefs();
 Object.assign(icons,{
  back:'M15 5l-7 7 7 7',go:'M9 5l7 7-7 7',clear:'M6 6l12 12M18 6 6 18',
  sync:'M20 10A8 8 0 0 0 6 6L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  disk:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12a7 7 0 0 1 7-7',
  exit:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
  desktop:'M2 4h20v13H2zM8 21h8m-4-4v4',
  wave:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
  import:'M12 3v12m-4-4 4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2'
 });
 const node=(tag,cls,parent,text='')=>{const el=item(tag,text,parent);el.className=cls;return el};
 function action(parent,cls,text,fn,icon){
   const b=node('button',cls,parent);b.type='button';b.onclick=fn;
   if(icon){b.innerHTML=svg(icon);b.setAttribute('aria-label',text)}else b.textContent=text;
   return b
 }
 const titlebar=node('div','rmTitle',main);
 main.prepend(titlebar);
 const up=action(titlebar,'rmCircle','Назад',()=>show(3),'back');
 titlebar.append($('h1'));
 const settings=action(titlebar,'rmCircle','Настройки',()=>show(7),'adjust');
 const form=$('form'),field=$('form input');
 field.placeholder='Трек или исполнитель';field.setAttribute('aria-label',field.placeholder);
 field.autocomplete='off';field.enterKeyHint='search';
 const glass=node('i','',form);glass.innerHTML=svg('search');form.prepend(glass);
 const submit=form.querySelector('button');submit.innerHTML=svg('go');submit.setAttribute('aria-label','Найти');
 const clear=action(form,'rmClear','Очистить запрос',()=>{field.value='';show(1);field.focus()},'clear');
 form.insertBefore(clear,submit);
 let delay,searchTab=0;
 function find(q){field.value=q;searchTab=0;show(1,true)}
 function remember(q){
   if(prefs.private)return;
   prefs.terms=[q,...(prefs.terms||[]).filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,10);save()
 }
 field.oninput=()=>{
   clearTimeout(delay);serial++;searchTab=0;clear.hidden=!field.value;
   if(!field.value.trim()){show(1);return}
   list.replaceChildren();item('p','Ищем…');
   delay=setTimeout(()=>show(1),360)
 };
 function heading(text,more,fn){
   const head=node('div','rmHeading',list);item('h2',text,head);
   if(more)action(head,'',more,fn)
 }
 function searchHome(){
   if(prefs.terms?.length&&!prefs.private){
     heading('Недавние запросы','Очистить',()=>{prefs.terms=[];save();show(1)});
     const strip=node('div','rmPills',list);
     for(const term of prefs.terms)action(strip,'',term,()=>find(term))
   }
   heading('По жанрам');
   const grid=node('div','rmGenres',list);
   ['Хип-хоп','Поп','Рок','Электроника','Инди','R&B','Джаз','Классика'].forEach((name,i)=>{
     const b=action(grid,'',name,()=>find(name));b.style.setProperty('--tone',['#9241ee','#f2486e','#f16b32','#3156ef','#148d71','#ad367f','#967039','#5261ad'][i]);
     const disc=node('div','rmDisc',b);disc.setAttribute('aria-hidden','true')
   });
   if(s.history?.length){heading('Недавно слушали');tracks(s.history.slice(0,6),'history')}
 }
 async function search(id,submitted){
   const q=field.value.trim();clear.hidden=!field.value;
   if(!q)return searchHome();
   if(submitted)remember(q);
   item('p','Ищем…');
   let rows=[];
   try{rows=await get('search?platform=ytmusic&limit=30&q='+encodeURIComponent(q))}
   catch{if(id===serial){list.replaceChildren();item('p','Не удалось загрузить результаты.');button('Повторить',()=>show(1))}return}
   if(id!==serial)return;
   if(rows.length&&q.length>=2)p.recordSearchTaste?.(q,rows);
   const mine=(s.favorites||[]).filter(t=>(label(t)+' '+t.artist).toLowerCase().includes(q.toLowerCase()));
   function render(){
     list.replaceChildren();
     const pills=node('div','rmPills',list);
     ['Треки','Исполнители','Любимые'].forEach((name,i)=>action(pills,i===searchTab?'active':'',name,()=>{searchTab=i;render()}));
     if(searchTab===1){
       const artists=new Map();
       for(const t of rows)if(t.artist&&!artists.has(t.artist))artists.set(t.artist,t);
       for(const [name,t] of artists){const b=button('',()=>find(name));b.className='rmRow rmArtist';face(b,t,'user');item('span',name,b);node('i','',b).innerHTML=svg('go')}
       if(!artists.size)item('p','Исполнители не найдены.')
     }else if(!tracks(searchTab===2?mine:rows,'search'))item('p',searchTab===2?'В любимых совпадений нет.':'Ничего не найдено. Проверь название.')
   }
   render()
 }
 function group(){return node('div','rmGroup',list)}
 function row(parent,key,title,desc,fn){
   const b=action(parent,'rmSetting',title,fn);
   b.textContent='';node('i','',b).innerHTML=svg(key);
   const name=item('span',title,b);if(desc)item('small',desc,name);
   node('i','',b).innerHTML=svg('go');return b
 }
 let syncing=false;
 function syncRow(parent){
   const status=window.__riffMusicReady===true?'Медиатека подключена':window.__riffMusicReady==='error'?'Нет связи с облаком':'Обновить медиатеку';
   const b=row(parent,'sync','Синхронизация',status,async()=>{
     if(syncing)return;
     syncing=b.disabled=true;b.querySelector('small').textContent='Синхронизируем…';
     try{window.__riffApplySharedMusic(await electronAPI.cloudSyncFavorites(await window.__riffMusicSnapshot()));window.__riffMusicReady=true;if(tab===3||tab===7)show(tab)}
     catch{b.querySelector('small').textContent='Ошибка связи. Повторить'}
     finally{syncing=b.disabled=false}
   })
 }
 function normalizeImportedTrack(t){
   if(!t)return null;
   if(t.platform==='local'||t.source==='local'||t.isLocal)return t;
   const id=String(t.id||'').trim();
   const title=String(t.title||t.name||'').trim();
   const artist=String(t.artist||t.artists||'Unknown Artist').trim();
   if(!title&&!id)return null;
   const cover=String(t.thumbnail||t.cover||t.image||t.artwork||(id&&!/^(cand_|dz_|it_|sp_|ym_|tt_)/i.test(id)?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':'')).trim();
   return {...t,id:id||('imp_'+Date.now()+'_'+Math.random().toString(36).slice(2,6)),title:title||'Трек',artist,cover,thumbnail:cover,platform:(t.platform==='youtube'||t.platform==='ytmusic')?t.platform:'ytmusic',url:t.url||(id&&!/^(cand_|dz_|it_|sp_|ym_|tt_)/i.test(id)?'https://music.youtube.com/watch?v='+id:'')};
 }
 async function syncImportedState(){
   try{
     if(window.__riffMusicSnapshot&&window.electronAPI?.cloudSyncFavorites){
       const synced=await window.electronAPI.cloudSyncFavorites(await window.__riffMusicSnapshot(false));
       window.__riffApplySharedMusic?.(synced);
     }
   }catch{}
 }
 function saveImportedPlaylist(name,tracks,cover,extra={}){
   if(typeof p.createPlaylist==='function'){
     const created=p.createPlaylist(name,tracks,cover,{skipOpen:true,...extra});
     if(created)return created;
   }
   const pl={id:'pl_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:(name||'Импорт').trim(),tracks,cover:cover||'',importedAt:Date.now(),...extra};
   s.playlists=Array.isArray(s.playlists)?[...s.playlists,pl]:[pl];
   try{localStorage.setItem('devsize_playlists',JSON.stringify(s.playlists))}catch{}
   p.renderPlaylistsList?.();
   return pl;
 }
 function pickDeviceFiles(){
   const req=window.electronAPI?.pickLocalFiles?.();
   sheet.close();
   Promise.resolve(req).then(picked=>{
     if(!Array.isArray(picked)||!picked.length)return;
     p.mergeLocalFiles?.(picked);
     const name='Локальные треки';
     s.playlists=Array.isArray(s.playlists)?s.playlists:[];
     let pl=s.playlists.find(x=>x&&x.name===name);
     if(pl){
       const seen=new Set((pl.tracks||[]).map(t=>t.id||t.url||t.title));
       const fresh=picked.filter(t=>!seen.has(t.id||t.url||t.title));
       pl.tracks=[...(pl.tracks||[]),...fresh];
       try{localStorage.setItem('devsize_playlists',JSON.stringify(s.playlists))}catch{}
       p.renderPlaylistsList?.();
     }else pl=saveImportedPlaylist(name,picked,'',{importedPlatform:'local'});
     try{localStorage.removeItem('riff_my_wave_cache');if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
     refreshWave(false);
     openList(pl.name,pl.tracks,'playlist');
   }).catch(()=>menu('Не удалось выбрать файлы'));
 }
 function openLinkImport(){
   content.replaceChildren();
   item('h2','Импорт по ссылке',content);
   const hint=item('small','Яндекс Музыка, Spotify, Apple Music, YT Music, VK, TikTok',content);hint.className='rmImportHint';
   const urlInput=item('input','',content);urlInput.className='rmImportInput';urlInput.type='url';urlInput.placeholder='https://…';urlInput.autocomplete='off';urlInput.autocapitalize='off';urlInput.spellcheck=false;
   let toFav=false;
   const targetWrap=node('div','rmPills rmImportTargets',content);
   const bPl=action(targetWrap,'active','Новый плейлист',()=>{toFav=false;bPl.classList.add('active');bFav.classList.remove('active')});
   const bFav=action(targetWrap,'','В «Мне нравится»',()=>{toFav=true;bFav.classList.add('active');bPl.classList.remove('active')});
   const status=item('p','',content);status.className='rmImportStatus';status.hidden=true;
   const go=item('button','Импортировать',content);go.className='rmPrimaryBtn';go.type='button';
   const backBtn=item('button','Назад',content);backBtn.type='button';backBtn.onclick=openImport;
   const submitImport=async()=>{
     let raw=urlInput.value.trim();
     if(!raw){status.hidden=false;status.textContent='Вставьте ссылку на плейлист';urlInput.focus();return}
     if(!/^https?:\/\//i.test(raw))raw='https://'+raw;
     let ep='/api/playlist-import?url='+encodeURIComponent(raw),plat='youtube';
     if(/spotify\.com/i.test(raw)){ep='/api/spotify-import?url='+encodeURIComponent(raw);plat='spotify'}
     else if(/music\.apple\.com/i.test(raw)){ep='/api/apple-import?url='+encodeURIComponent(raw);plat='apple'}
     else if(/yandex\./i.test(raw)){ep='/api/yandex-import?url='+encodeURIComponent(raw);plat='yandex'}
     else if(/tiktok\.com/i.test(raw)){ep='/api/tiktok-import?url='+encodeURIComponent(raw);plat='tiktok'}
     else if(/vk\.(com|ru)/i.test(raw)){ep='/api/vk-import?url='+encodeURIComponent(raw);plat='vk'}
     else if(/music\.youtube\.com/i.test(raw))plat='ytmusic';
     go.disabled=true;status.hidden=false;status.textContent='Загружаем треки…';
     try{
       const res=await fetch('http://127.0.0.1:38472'+ep);
       const data=await res.json().catch(()=>({}));
       if(!res.ok||!data||!data.success||!Array.isArray(data.tracks)||!data.tracks.length){
         status.textContent=data?.error||'Не удалось загрузить плейлист по этой ссылке';go.disabled=false;return
       }
       let tracks=data.tracks;
       if(typeof p.matchSpotifyTracks==='function')tracks=await p.matchSpotifyTracks(data.tracks,data.name||'Импорт',null,{playlistCover:data.cover||'',silent:true});
       tracks=(tracks||[]).map(normalizeImportedTrack).filter(Boolean);
       if(!tracks.length){status.textContent='Треки не распознаны';go.disabled=false;return}
       if(toFav){
         s.favorites=Array.isArray(s.favorites)?s.favorites:[];
         const fresh=tracks.filter(t=>!s.favorites.some(f=>p.isSameTrack?.(f,t)));
         s.favorites=[...fresh.map(t=>({...t,addedAt:Date.now()})),...s.favorites];
         try{localStorage.setItem('devsize_favorites',JSON.stringify(s.favorites))}catch{}
         await syncImportedState();
         try{localStorage.removeItem('riff_my_wave_cache');if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
         refreshWave(false);
         sheet.close();
         openList('Мне нравится',s.favorites,'favorites');
         return;
       }
       const pl=saveImportedPlaylist(data.name||'Импортированный плейлист',tracks,data.cover||'',{importedPlatform:plat,syncUrl:raw,syncPlatform:plat});
       try{localStorage.removeItem('riff_my_wave_cache');if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
       refreshWave(false);
       sheet.close();
       openList(pl.name,pl.tracks,'playlist');
     }catch(e){
       status.textContent=e?.message||'Ошибка сети при импорте';go.disabled=false
     }
   };
   go.onclick=submitImport;
   urlInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submitImport()}};
   if(!sheet.open)sheet.showModal();
   setTimeout(()=>urlInput.focus(),40);
 }
 function openImport(){
   menu('Импортировать треки');
   item('button','Плейлист по ссылке (Яндекс, Spotify, Apple, VK)',content).onclick=openLinkImport;
   item('button','Аудиофайлы с устройства (MP3, FLAC, WAV)',content).onclick=pickDeviceFiles;
 }
 function profile(){
   const card=node('div','rmProfile',list);
   const avatar=node('div','rmAvatar',card,(account.name||'R').slice(0,1).toUpperCase());
   if(/^https:\/\//.test(account.avatar)){const img=item('img','',avatar);img.alt='';img.onerror=()=>img.remove();img.src=account.avatar}
   item('h2',account.name||'Riff',card);
   item('small',account.username?'@'+account.username:({github:'GitHub',telegram:'Telegram'}[account.provider]||'Аккаунт Riff'),card);
   const stats=node('div','rmStats',card);
   [['Любимые',s.favorites,()=>openList('Мне нравится',s.favorites,'favorites')],['Плейлисты',s.playlists,()=>show(2)],['История',s.history,()=>openList('История',s.history,'history')]].forEach(([name,rows,fn])=>{
     const b=action(stats,'',String(rows?.length||0),fn);item('small',name,b)
   });
   const g=group();row(g,'adjust','Настройки','Звук, оформление и поиск',()=>show(7));syncRow(g);row(g,'import','Импортировать треки','Плейлист по ссылке или файлы',openImport);
   if(s.history?.length){heading('История','Все',()=>openList('История',s.history,'history'));tracks(s.history.slice(0,4),'history')}
 }
 function toggle(g,icon,title,key){
   const b=row(g,icon,title,'',()=>{prefs[key]=!prefs[key];save();applyPrefs();b.setAttribute('aria-checked',String(!!prefs[key]))});
   b.setAttribute('role','switch');b.setAttribute('aria-checked',String(!!prefs[key]));b.lastChild.replaceChildren()
 }
 function preferences(){
   heading('Звук');
   let g=group();let q=node('div','rmQuality',g);
   item('strong','Качество аудио',q);item('small','Применится со следующего трека',q);
   let opts=node('div','rmOptions',q);
   ['low','medium','high','max'].forEach((k,i)=>{
     const b=action(opts,'',['Эконом','Обычное','Высокое','Макс.'][i],()=>{
       localStorage.setItem('riff_audio_quality',k);
       opts.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
     });
     b.setAttribute('aria-pressed',String((localStorage.getItem('riff_audio_quality')||'medium')===k))
   });
   heading('Оформление');g=group();
   toggle(g,'rmQueue','Компактные списки','compact');toggle(g,'wave','Отключить анимацию волны','still');
   heading('Поиск');g=group();toggle(g,'search','Не сохранять запросы','private');
   const clean=row(g,'clock','Очистить историю поиска','На этом устройстве',()=>{prefs.terms=[];save();clean.querySelector('small').textContent='История очищена'});
   heading('Аккаунт');g=group();syncRow(g);
   row(g,'exit','Выйти из аккаунта','',()=>{menu('Выйти из Riff?');option('Выйти',async()=>{try{await window.electronAPI.cloudLogout();location.reload()}catch{menu('Не удалось выйти')}})}).classList.add('rmDanger')
 }

 async function show(n,submitted=false,skipWaveRefresh=false){
   prefetchGen++;prefetchQueue=[];prefetchWarm=0;visibleSet.clear();clearTimeout(ioTimer);if(io)io.disconnect();
   prefetchBudget=n===0?8:n===1?6:8;
   clearTimeout(delay);root.dataset.page=n;titlebar.hidden=n===0;up.hidden=n!==7;settings.hidden=n!==3;
   cancelAnimationFrame(frame);
   root.classList.toggle('home',n===0);root.classList.toggle('charts',n===5);root.classList.remove('scrolled');
   $('h1').hidden=n===0;
   tab=n;let id=++serial;list.replaceChildren();main.classList.remove('rmPageIn');void main.offsetWidth;main.classList.add('rmPageIn');$('main').scrollTop=0;$('form').hidden=n!==1;
   tabs.forEach((b,i)=>b.classList.toggle('selected',n===i));$('h1').textContent=names[n]||'Очередь';
   if(n===0){home();if(!skipWaveRefresh&&!s.vibeTracks?.length)refreshWave(true)}
   else if(n===7){$('h1').textContent='Настройки';tabs[3].classList.add('selected');preferences()}
   else if(n===5){$('h1').textContent='Тренды';item('p','Загрузка…');try{let rows=await get('top-chart?country=ru');if(id===serial){list.replaceChildren();if(!tracks(rows,'chart'))item('p','Чарт пока пуст')}}catch{if(id===serial)list.textContent='Чарт сейчас недоступен'}}
   else if(n===6)return;
   else if(n===1){await search(id,submitted)}else if(n===2){
     const ig=group();row(ig,'import','Импортировать треки','По ссылке или файлы с устройства',openImport);
     for(const pl of s.playlists||[])button(pl.name,()=>openList(pl.name,pl.tracks,'playlist'));
     item('h2','Любимые треки');if(!tracks(s.favorites,'favorites'))item('p','Здесь появятся треки, отмеченные сердцем.')
   }else if(n===3)profile();else tracks(s.queue,'queue')
 }
 const back=document.createElement('button');back.id='rmBack';back.hidden=true;back.textContent='↩ Мобильный вид';back.onclick=()=>{root.hidden=false;back.hidden=true};document.body.appendChild(back);
 tabs.forEach((b,i)=>b.onclick=()=>{if(i===1&&tab===1)field.focus();else show(i)});$('form').onsubmit=e=>{e.preventDefault();field.blur();searchTab=0;show(1,true)};
 const closePlayer=()=>{if(!full.hidden){full.classList.remove('rmOpening');full.classList.add('rmClosing')}};
 full.addEventListener('animationend',e=>{if(e.target===full&&e.animationName==='rmPlayerClose'){full.hidden=true;full.classList.remove('rmClosing')}});
 $('#rmGear').onclick=()=>show(3);$('#rmOpen').onclick=()=>{full.classList.remove('rmClosing');full.hidden=false;full.classList.remove('rmOpening');void full.offsetWidth;full.classList.add('rmOpening');update()};$('#rmClose').onclick=closePlayer;
 $('#rmQueue').onclick=()=>{closePlayer();show(4)};
 $('#rmText').onclick=()=>{const opening=lyrics.hidden;lyrics.hidden=!opening;full.classList.toggle('karaoke',opening);const hasLines=!!s.syncedLyrics?.some(line=>line.text?.trim());$('#rmArt').hidden=opening&&hasLines;lyrics.classList.toggle('rmLyricsEmpty',opening&&!hasLines);$('#rmText').setAttribute('aria-pressed',String(opening));$('#rmText').setAttribute('aria-label',opening?'Скрыть текст песни':'Показать текст песни');active=-2;lyricsBrowseUntil=0;lyrics.classList.remove('rmLyricsBrowsing');update();if(opening&&!audio.paused)startKaraokeRaf()};
 let lyricsBrowseUntil=0,lineEls=[],lyricsWaitEl=null,karaokeRaf=0,scrollGlideRaf=0;
 const cancelGlide=()=>{if(scrollGlideRaf){cancelAnimationFrame(scrollGlideRaf);scrollGlideRaf=0}};
 ['touchstart','wheel','pointerdown'].forEach(ev=>lyrics.addEventListener(ev,()=>{cancelGlide();lyricsBrowseUntil=Date.now()+3500;lyrics.classList.add('rmLyricsBrowsing');clearTimeout(lyrics._browseT);lyrics._browseT=setTimeout(()=>lyrics.classList.remove('rmLyricsBrowsing'),3500)},{passive:true}));
 function glideLyricsTo(targetTop){
   cancelGlide();
   const reduced=prefs.still||matchMedia('(prefers-reduced-motion: reduce)').matches;
   if(reduced){lyrics.scrollTop=targetTop;return}
   const from=lyrics.scrollTop,dist=targetTop-from;
   if(Math.abs(dist)<2){lyrics.scrollTop=targetTop;return}
   const start=performance.now(),dur=540;
   const step=now=>{
     const t=Math.min(1,(now-start)/dur),ease=1-Math.pow(1-t,3);
     lyrics.scrollTop=from+dist*ease;
     if(t<1)scrollGlideRaf=requestAnimationFrame(step);else scrollGlideRaf=0;
   };
   scrollGlideRaf=requestAnimationFrame(step);
 }
 function startKaraokeRaf(){
   if(karaokeRaf)return;
   const tick=()=>{
     karaokeRaf=0;
     if(full.hidden||lyrics.hidden||audio.paused||!lines?.length)return;
     const pos=audio.currentTime||0;
     const idx=lines.reduce((a,l,j)=>l.time>=0&&l.time<=pos?j:a,-1);
     if(idx!==active)update();
     karaokeRaf=requestAnimationFrame(tick);
   };
   karaokeRaf=requestAnimationFrame(tick);
 }
 const swipeCover=$('#rmArt');
 if(swipeCover&&!swipeCover.dataset.riffSwipe){swipeCover.dataset.riffSwipe='1';swipeCover.style.touchAction='pan-y';let sx=0,sy=0,tracking=false;
  swipeCover.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;sx=e.clientX;sy=e.clientY;tracking=true;try{swipeCover.setPointerCapture(e.pointerId)}catch{}},{passive:true});
  swipeCover.addEventListener('pointerup',e=>{if(!tracking)return;tracking=false;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)<36||Math.abs(dx)<Math.abs(dy)*1.15)return;dx<0?p.playNext():p.playPrev()},{passive:true});
  swipeCover.addEventListener('pointercancel',()=>{tracking=false},{passive:true});}
 $('#rmRepeat').onclick=()=>{window.toggleRepeat();update()};
 $('#rmHeart').onclick=()=>{p.toggleFavoriteTrack(s.currentTrack);update();if(tab===2)show(2)};
 root.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>({play:p.togglePlayPause,next:p.playNext,prev:p.playPrev}[b.dataset.action])());
 const time=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
 seek.onpointerdown=()=>{drag=true};
 seek.oninput=()=>{drag=true;const dur=Number(seek.max)||0,value=Math.max(0,Math.min(dur,Number(seek.value)||0));$('#rmTime span').textContent=time(value);seek.style.setProperty('--played',100*value/(dur||1)+'%')};
 const commitSeek=()=>{if(!drag)return;const dur=Number(seek.max)||0,value=Math.max(0,Math.min(dur,Number(seek.value)||0));drag=false;s._pendingResumeTime=0;try{audio.currentTime=value}catch{}seek.value=value;update()};
 const cancelSeek=()=>{if(!drag)return;drag=false;update()};
 seek.onchange=commitSeek;seek.onpointerup=commitSeek;seek.onpointercancel=cancelSeek;seek.onblur=cancelSeek;seek.onkeyup=e=>{if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))commitSeek()};
 window.addEventListener('pointerup',commitSeek,{passive:true});window.addEventListener('touchend',commitSeek,{passive:true});
 function update(){
   const waveActive=!!s.myWaveActive;if(wasWaveActive&&!waveActive)setTimeout(()=>refreshWave(false),2500);wasWaveActive=waveActive;
   let t=s.currentTrack;bar.hidden=!t;
   const glyph=s.isPlaying?'pause':'play',waveIcon=$('#rmStart i');
   if(waveIcon){const k=s.myWaveActive&&s.handsetMode===mode?glyph:'play';if(waveIcon.dataset.k!==k){waveIcon.dataset.k=k;waveIcon.innerHTML=svg(k)}}if(!t){cur=null;drag=false;return}
   if(t!==cur){cur=t;drag=false;artwork($('#rmOpen img'),t);artwork($('#rmArt'),t);const bg='url('+JSON.stringify(cover(t))+')';lyrics.style.setProperty('--karaoke-cover',bg);full.style.setProperty('--karaoke-cover',bg);lyricsBrowseUntil=0;lyrics.scrollTop=0;$('#rmOpen span').textContent=$('#rmMeta h2').textContent=label(t);item('small',t.artist,$('#rmOpen span'));$('#rmMeta small').textContent=t.artist}
   root.querySelectorAll('[data-action=play]').forEach(b=>{const v=s.isLoadingTrack?'loading':glyph;if(b.dataset.icon!==v){b.dataset.icon=v;b.innerHTML=v==='loading'?'…':svg(v)}});
   const liked=s.favorites.some(f=>p.isSameTrack(f,t));$('#rmMiniLike').setAttribute('aria-pressed',String(liked));
   let dur=(Number.isFinite(audio.duration)&&audio.duration>0)?audio.duration:(+t.duration||0);
   let pos=(audio.currentTime>0||!audio.paused||s.isPlaying||s.isLoadingTrack||!s._pendingResumeTime)?(audio.currentTime||0):(s._pendingResumeTime||0);
   bar.style.setProperty('--progress',Math.min(100,100*pos/(dur||Infinity))+'%');
   seek.max=dur;if(!drag)seek.value=pos;
   if(full.hidden)return;
   $('#rmRepeat').classList.toggle('selected',s.isRepeat);
   $('#rmRepeat').setAttribute('aria-pressed',String(s.isRepeat));
   $('#rmSource').textContent=s.myWaveActive?'Моя волна':({favorites:'Мне нравится',history:'История',search:'Поиск',chart:'Тренды',playlist:'Плейлист'})[s.currentTrackContext]||'Очередь';
   $('#rmHeart').setAttribute('aria-pressed',String(liked));
   $('#rmBan').setAttribute('aria-pressed',String(p.isTrackBlocked(t)));
   if($('#rmSave').dataset.liked!==String(liked)){$('#rmSave').dataset.liked=liked;$('#rmSave').innerHTML=svg(liked?'check':'plus');$('#rmSave').setAttribute('aria-label',liked?'Убрать из любимых':'Добавить в любимые')}
   $('#rmSeed small').textContent='Моя волна по треку';$('#rmSeed strong').textContent=label(t);
   $('#rmSeed').style.backgroundImage='linear-gradient(#0009,#000e),url('+JSON.stringify(cover(t))+')';
   $('#rmTime span').textContent=time(drag?+seek.value:pos);$('#rmTime span:last-child').textContent=time(dur);seek.style.setProperty('--played',100*(+seek.value)/(dur||1)+'%');
   if(!lyrics.hidden){
     if(lines!==s.syncedLyrics||!lyrics.childNodes.length){
       lines=s.syncedLyrics;lyrics.replaceChildren();lineEls=[];lyricsWaitEl=null;active=-2;cancelGlide();
       const hasText=!!lines?.some(l=>l.text?.trim());
       if(hasText){
         lyricsWaitEl=node('div','rmLyricsWait',lyrics);lyricsWaitEl.innerHTML='<i><b></b><b></b><b></b></i><span>Музыкальное вступление</span>';lyricsWaitEl.hidden=true;
         for(let l of lines){
           const txt=String(l.text||''),trimmed=txt.trim();
           const line=item('p',trimmed,lyrics);line.dataset.time=String(Number(l.time)||0);line.tabIndex=0;line.setAttribute('role','button');
           if(!trimmed){line.classList.add('rmLyricsBreak');line.innerHTML='<i><b></b><b></b><b></b></i>'}
           lineEls.push(line);
           line.onclick=()=>{const at=Number(line.dataset.time);if(!Number.isFinite(at))return;s._pendingResumeTime=0;lyricsBrowseUntil=0;lyrics.classList.remove('rmLyricsBrowsing');audio.currentTime=Math.max(0,at);if(audio.paused)p.togglePlayPause?.();update()};
           line.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();line.click()}}
         }
         lyrics.classList.remove('rmLyricsEmpty');
       }else{lyrics.textContent='Текста к сожалению нету, но скоро будет)';lyrics.classList.add('rmLyricsEmpty')}
     }
     const hasLines=!!lines?.some(l=>l.text?.trim());$('#rmArt').hidden=hasLines;lyrics.classList.toggle('rmLyricsEmpty',!hasLines);
     let i=hasLines?(lines||[]).reduce((a,l,j)=>l.time>=0&&l.time<=pos?j:a,-1):-1;
     if(lyricsWaitEl)lyricsWaitEl.hidden=!(hasLines&&i<0&&lines[0].time>1.2&&pos<lines[0].time-.1);
     if(i!==active){
       if(active>=0&&lineEls[active]){lineEls[active].classList.remove('selected');lineEls[active].removeAttribute('aria-current')}
       active=i;
       const target=lineEls[i];
       if(target){target.classList.add('selected');target.setAttribute('aria-current','true');if(Date.now()>lyricsBrowseUntil)glideLyricsTo(Math.max(0,target.offsetTop-lyrics.clientHeight*.4+target.offsetHeight*.5))}
     }
     for(let j=0;j<lineEls.length;j++){lineEls[j].classList.toggle('near',i>=0?Math.abs(j-i)===1:j===0);lineEls[j].classList.toggle('past',i>=0&&j<i)}
     if(!audio.paused&&hasLines)startKaraokeRaf();
   }
   const target=document.getElementById('riff-device-target');if(target?.selectedOptions?.[0])$('#rmOutputName').textContent=target.selectedOptions[0].textContent.replace(/\s*[·•].*$/,'');
 }
 setInterval(()=>{if(document.hidden||root.hidden||!root.offsetWidth)return;update();let key=[s.vibeTracks?.[0]?.id,s.vibeTracks.length,s.favorites.length,s.history.length,s.playlists?.length,s.history[0]?.id,window.__riffMusicReady].join();if(key!==signature){signature=key;if(tab===2||tab===3){const y=main.scrollTop;show(tab,false,true);main.scrollTop=y}}},600);
 ['playing','pause','seeked','loadedmetadata','durationchange','timeupdate','loadstart'].forEach(e=>audio.addEventListener(e,update));
 show(0);update();
}
window.openRiffLink=async play=>{
 const id=location.hash.match(/^#riff=([A-Za-z0-9_-]{12})$/)?.[1];
 if(!id)return;
 const d=document.createElement('dialog');
 d.style.cssText='background:#161616;color:white;padding:24px;border:none;border-radius:24px;width:min(82vw,420px);max-height:75vh;overflow:auto';
 function add(tag,text,click){
   const el=document.createElement(tag);el.textContent=text;
   if(click){el.onclick=click;el.style.cssText='display:block;width:100%;padding:14px;text-align:left;background:#252525;color:white;border:none;border-radius:14px;margin:6px 0;cursor:pointer'}
   d.append(el)
 }
 add('button','Закрыть',()=>d.close());document.body.append(d);d.showModal();
 try{
   const r=await fetch('https://92.5.154.152.nip.io/r-links/'+id);
   if(!r.ok)throw Error();
   const b=await r.json();add('h2',b.t);add('p','Поделился · '+b.u);
   const q=b.items.map(x=>({title:x.n,artist:x.a,source:x.s||'ytmusic',id:x.i,url:x.r||'https://music.youtube.com/watch?v='+x.i}));
   q.forEach((t,i)=>add('button','▶  '+t.title+' · '+t.artist,()=>{d.close();play(t,q,i,'playlist')}));
 }catch{add('p','Не удалось загрузить подборку. Откройте ссылку ещё раз.')}
}

