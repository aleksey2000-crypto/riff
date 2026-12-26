window.riffMobile=function(s,p){
 if(document.getElementById('handset'))return;
 const audio=document.getElementById('native-audio'),root=document.createElement('section');
 root.id='handset';
 root.innerHTML=`<header id="rmTopbar"><button id="rmGear" aria-label="Профиль"><img src="./assets/riff-web-mark.png" alt="Riff"></button><div class="rmTopActions"><button id="rmHistoryBtn" class="rmGlassBtn" aria-label="История"></button><button id="rmEqBtn" class="rmGlassBtn" aria-label="Звук"></button></div></header>
 <main><div class="rmTitle"><button id="rmUpBtn" class="rmCircle" aria-label="Назад"></button><h1></h1><div id="rmSubActions" class="rmTopActions"></div></div><form hidden><input type="search" placeholder="Трек, исполнитель, альбом" required maxlength="120"></form><section id="rmRows"></section></main>
 <div id="rmBar" hidden><button id="rmOpen"><img alt=""><span></span></button><button id="rmMiniLike" aria-label="Мне нравится"></button><div class="rmMiniPlayRing"><button data-action="play" aria-label="Воспроизведение"></button></div><button id="rmMiniQueue" aria-label="Очередь"></button></div>
 <nav><button>Главная</button><button>Медиатека</button><button>Поиск</button><button>Профиль</button></nav>
 <section id="rmFull" hidden>
  <header><button id="rmClose" aria-label="Свернуть"></button><div class="rmHeaderCenter"><small class="rmNowLabel">СЕЙЧАС ИГРАЕТ</small><div class="rmSourceRow"><span id="rmSource">YouTube Music</span><span id="rmHeadBars" class="rmBars" hidden><b></b><b></b><b></b></span></div></div><button id="rmShare" aria-label="Поделиться"></button><button id="rmQueue" aria-label="Очередь"></button></header>
  <div class="rmSegToggle"><button id="rmSegTrack" aria-pressed="true">Трек</button><button id="rmSegText" aria-pressed="false">Текст</button></div>
  <img id="rmArt" alt=""><div id="rmLyrics" hidden></div>
  <div id="rmMeta"><div><h2></h2><small></small></div><button id="rmHeart" aria-label="Мне нравится"></button></div>
  <div id="rmSeek"><input type="range" aria-label="Перемотка" min="0" step=".1" value="0"><small id="rmTime"><span>0:00</span><span>0:00</span></small></div>
  <div id="rmTransport"><button id="rmBan" aria-label="Не нравится"></button><button data-action="prev" aria-label="Предыдущий"></button><button data-action="play" aria-label="Воспроизведение"></button><button data-action="next" aria-label="Следующий"></button><button id="rmWaveBtn" aria-label="Новая волна"></button></div>
  <div id="rmTools"><button id="rmText" aria-label="Текст песни"></button><button id="rmOutput" aria-label="Устройство воспроизведения"></button><button id="rmSoundPill" aria-label="Звук"></button></div>
  <dialog id="rmSheet"><section></section><button>Закрыть</button></dialog>
 </section>`;
 document.body.appendChild(root);

 const $=sel=>root.querySelector(sel),main=$('main'),bar=$('#rmBar'),full=$('#rmFull'),list=$('#rmRows'),lyrics=$('#rmLyrics'),seek=$('#rmSeek input[type=range]');
 const tabs=[...root.querySelectorAll('nav button')];
 // Internal tab ids: 0=Home, 1=Search, 2=Library, 3=Profile, 4=Queue, 5=Trends, 6=List, 7=Settings
 // Bottom nav bar matches APK order: Главная (0), Медиатека (2), Поиск (1), Профиль (3)
 const navOrder=[0,2,1,3];
 let tab=0,serial=0,cur,lines,active,drag=false,signature='',waveRefreshPromise=null,waveRefreshAgain=false,waveRenderAfter=false,wasWaveActive=!!s.myWaveActive,prefetchBudget=6,prefetchQueue=[],prefetchActive=0,prefetchGen=0,prefetchWarm=0,lastWaveAt=0;
 let libCat='Треки',favPage=false,favGenre='',selectedPlaylist=null;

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
 const isAllowed=(t,ctx)=>!t?false:(ctx==='favorites'||ctx==='playlist'||(!p.isTrackBlocked?.(t)&&!p.isArtistBlocked?.(t.artist)&&((ctx!=='wave'&&ctx!=='chart')||!window.__riffIsOriginalTrack||window.__riffIsOriginalTrack(t))));
 const cover=t=>p.getTrackThumbUrl(t)||t.artwork||'./assets/icon.png';
 const trackKey=t=>String(t?.id||'')+'|'+String(t?.title||'').toLowerCase()+'|'+String(t?.artist||'').toLowerCase();
 function artwork(img,t){
   const sources=[cover(t)];
   if(/^[\w-]{11}$/.test(t?.id||''))sources.push('https://i.ytimg.com/vi/'+t.id+'/hqdefault.jpg');
   sources.push('./assets/icon.png');
   const queue=[...new Set(sources)];
   img.referrerPolicy='no-referrer';
   img.onerror=()=>{
     if(queue.length){img.src=queue.shift();return}
     img.onerror=null;
     img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#202020"/><path fill="#f5f5f7" d="M20 14l15-3v21a5 5 0 1 1-3-4.6V17l-9 2v15a5 5 0 1 1-3-4.6z"/></svg>')
   };
   img.src=queue.shift();
 }
 function item(tag,text,parent=list){let n=document.createElement(tag);if(text)n.textContent=text;parent.appendChild(n);return n}
 function node(tag,cls,parent=list,text=''){const el=item(tag,text,parent);el.className=cls;return el}
 function button(text,fn,parent=list){let b=item('button',text,parent);b.type='button';b.onclick=fn;return b}
 function action(parent,cls,text,fn,icon){
   const b=node('button',cls,parent);b.type='button';b.onclick=fn;
   if(icon===false){if(text)b.setAttribute('aria-label',text)}
   else if(icon){b.innerHTML=svg(icon);b.setAttribute('aria-label',text)}
   else b.textContent=text;
   return b
 }

 const icons={
  rmClose:'M4 8l8 8 8-8',
  rmDevices:'M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm4 15h8m-4-3v3',
  rmQueue:'M4 6h12M4 11h12M4 16h8m6-2v6m-3-3h6',
  rmShare:'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11A2.99 2.99 0 0 0 21 5a3 3 0 1 0-5.83 1L8.12 10.1a3 3 0 1 0 0 3.8l7.05 4.11c-.05.2-.08.42-.08.64A2.92 2.92 0 1 0 18 16.08z',
  rmMore:'M5 12h.01M12 12h.01M19 12h.01',
  rmBan:'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2a2 2 0 0 0 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5a2 2 0 0 0-2-2zm4 0v12h4V3h-4z',
  prev:'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  next:'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
  rmWaveBtn:'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  rmRepeat:'M3 15V8a3 3 0 0 1 3-3h10m-3-3 3 3-3 3M21 9v7a3 3 0 0 1-3 3H8m3-3-3 3 3 3',
  rmText:'M4 6h16M4 11h12M4 16h8M16 14v5l4-2.5z',
  check:'M4 12l6 6L20 5',
  plus:'M12 4v16M4 12h16',
  music:'M9 17V5l12-3v12M9 8l12-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 14a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  library:'M4 6h2v12H4zm4-2h2v16H8zm4 3l8-2v12l-8 2z',
  search:'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  heart:'M12 20.5 3.6 12A5.8 5.8 0 0 1 12 4.6 5.8 5.8 0 0 1 20.4 12Z',
  user:'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  home:'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  play:'M8 5v14l11-7z',
  pause:'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  clock:'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  adjust:'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
  eq:'M7 18h2V6H7v12zm4 4h2V2h-2v20zm-8-8h2v-4H3v4zm12 4h2V6h-2v12zm4-8v4h2v-4h-2z',
  back:'M15 5l-7 7 7 7',
  go:'M9 5l7 7-7 7',
  clear:'M6 6l12 12M18 6 6 18',
  sync:'M20 10A8 8 0 0 0 6 6L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  exit:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
  wave:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
  import:'M12 3v12m-4-4 4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
  chart:'M16 11V3H8v6H2v12h20V11h-6zm-6-6h4v14h-4V5zm-6 6h4v8H4v-8zm16 8h-4v-6h4v6z'
 };
 const filledIcons=new Set(['play','pause','prev','next','home','library','user','chart','rmWaveBtn','rmBan','eq','clock']);
 const svg=k=>'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" '+(filledIcons.has(k)?'fill="currentColor" stroke="none"':'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"')+'><path d="'+icons[k]+'"/></svg>';

 $('#rmHistoryBtn').innerHTML=svg('clock');$('#rmHistoryBtn').onclick=()=>openList('История',s.history,'history');
 $('#rmEqBtn').innerHTML=svg('eq');$('#rmEqBtn').onclick=openSoundModal;
 $('#rmMiniQueue').innerHTML=svg('rmQueue');$('#rmMiniQueue').onclick=()=>{closePlayer();show(4)};
 $('#rmMiniLike').innerHTML=svg('heart');$('#rmMiniLike').onclick=()=>$('#rmHeart').click();

 for(const id of ['rmClose','rmQueue','rmShare','rmBan','rmWaveBtn'])$('#'+id).innerHTML=svg(id);
 for(const key of ['prev','next'])$('[data-action='+key+']').innerHTML=svg(key);
 $('#rmHeart').innerHTML=svg('heart');
 $('#rmText').innerHTML=svg('rmText')+'<span>Текст</span>';
 $('#rmOutput').innerHTML=svg('rmDevices')+'<span id="rmOutputName">Устройства</span>';
 $('#rmSoundPill').innerHTML=svg('adjust')+'<span>Звук</span>';

 const sheet=$('#rmSheet'),content=$('#rmSheet section');
 root.append(sheet);$('#rmSheet>button').onclick=()=>sheet.close();
 function menu(title){content.replaceChildren();item('h2',title,content);sheet.showModal()}
 function option(text,fn,cls=''){const b=item('button',text,content);b.type='button';if(cls)b.className=cls;b.onclick=()=>{sheet.close();fn()};return b}

 function openSoundModal(){
   menu('Звук и параметры');
   const q=node('div','rmQuality',content);
   item('strong','Качество аудио',q);item('small','Применится со следующего трека',q);
   const opts=node('div','rmOptions',q);
   ['low','medium','high','max'].forEach((k,i)=>{
     const b=action(opts,'',['Эконом','Обычное','Высокое','Макс.'][i],()=>{
       localStorage.setItem('riff_audio_quality',k);
       opts.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
     });
     b.setAttribute('aria-pressed',String((localStorage.getItem('riff_audio_quality')||'medium')===k));
   });
   option(s.isRepeat?'Выключить повтор трека':'Повторять этот трек',()=>{window.toggleRepeat?.();update()});
   option('Открыть настройки звука / ПК',()=>{sheet.close();closePlayer();show(7)});
 }
 $('#rmSoundPill').onclick=openSoundModal;

 function tracks(rows,context,limit){
   const isChart=context==='chart';
   const listRows=limit?(rows||[]).slice(0,limit):(rows||[]);
   const q=listRows.filter(t=>isAllowed(t,context)).map(t=>({...t,...(isChart?{_chartRecording:true}:{}),platform:t.platform||t.source||'ytmusic',url:t.url||t.uri||'',thumbnail:cover(t)}));
   const fullQueue=(rows||[]).filter(t=>isAllowed(t,context)).map(t=>({...t,...(isChart?{_chartRecording:true}:{}),platform:t.platform||t.source||'ytmusic',url:t.url||t.uri||'',thumbnail:cover(t)}));
   const prefetchLimit=Math.min(q.length,Math.max(0,prefetchBudget));
   prefetchBudget-=prefetchLimit;
   const col=node('div','rmRowsCol',list);
   q.forEach((t,i)=>{
     if(i<prefetchLimit){t._riffQueued=true;queuePrefetch(t)}
     const wrap=node('div','rmRowWrap',col);
     wrap._riffTrack=t;wrap._riffKey=trackKey(t);
     if(io&&i>=prefetchLimit)io.observe(wrap);
     const active=s.currentTrack&&p.isSameTrack?.(s.currentTrack,t);
     if(active)wrap.classList.add('active');
     const playFn=()=>{
       if(tab===1&&field.value.trim())remember(field.value.trim());
       const leavingWave=s.myWaveActive;
       p.playTrack(t,fullQueue,i,context);
       wasWaveActive=!!s.myWaveActive;
       if(leavingWave)setTimeout(()=>refreshWave(tab===0),2500);
       bar.hidden=false;
     };
     const b=action(wrap,'rmRow','',playFn);
     b.addEventListener('pointerdown',()=>warmSpeculative(t),{passive:true});
     if(isChart){
       const rk=node('span','rmRank',b,String(i+1));
       if(active&&s.isPlaying)rk.innerHTML='<span class="rmBars"><b></b><b></b><b></b></span>';
     }
     const img=item('img','',b);img.loading='lazy';img.alt='';artwork(img,t);
     const meta=item('span','',b);
     item('b',label(t),meta);
     const sub=t.artist||'YouTube Music';
     item('small',sub.includes('YouTube')?sub:(sub+' · YouTube Music'),meta);
     if(!isChart&&active&&s.isPlaying)node('span','rmBars',wrap).innerHTML='<b></b><b></b><b></b>';
     if(s.favorites?.some(f=>p.isSameTrack?.(f,t))){
       const h=node('span','rmRowHeart',wrap);h.innerHTML=svg('heart');
     }
     const m=action(wrap,'rmRowMenu','Меню',()=>openTrackMenu(t,fullQueue,i,context),'rmMore');
   });
   return q.length;
 }

 function openTrackMenu(t,queue,index,context){
   menu(label(t));
   option('Воспроизвести',()=>{p.playTrack(t,queue,index,context);bar.hidden=false});
   const liked=s.favorites?.some(f=>p.isSameTrack?.(f,t));
   option(liked?'Убрать из любимых':'Добавить в любимые',()=>{p.toggleFavoriteTrack(t);update();if(tab===2)show(2,false,true)});
   const blocked=p.isTrackBlocked?.(t);
   option(blocked?'Убрать дизлайк':'Не нравится · исключить',async()=>{
     p.toggleBlockTrack(t);
     if(!blocked){
       try{
         const mf=JSON.parse(localStorage.getItem('riff_mix_feedback')||'{}');
         mf.dislikedTracks=Array.isArray(mf.dislikedTracks)?mf.dislikedTracks:[];
         if(!mf.dislikedTracks.some(x=>p.isSameTrack?.(x,t)))mf.dislikedTracks.unshift({id:t.id||'',url:t.url||'',title:t.title||'',artist:t.artist||''});
         localStorage.setItem('riff_mix_feedback',JSON.stringify(mf));
       }catch{}
       s.vibeTracks=(s.vibeTracks||[]).filter(x=>!p.isSameTrack?.(x,t)&&!p.isTrackBlocked?.(x)&&!p.isArtistBlocked?.(x?.artist));
       if(Array.isArray(s.queue)){
         const curIdx=s.queueIndex||0;
         s.queue=s.queue.filter((x,i)=>i===curIdx||(!p.isSameTrack?.(x,t)&&!p.isTrackBlocked?.(x)&&!p.isArtistBlocked?.(x?.artist)));
       }
       try{localStorage.removeItem('riff_my_wave_cache')}catch{}
       try{if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
       p.collectDislikeTracks?.();
       syncImportedState();
       if(s.currentTrack&&p.isSameTrack?.(s.currentTrack,t))await p.playNext?.();
       refreshWave(tab===0);
     }else{
       try{localStorage.removeItem('riff_my_wave_cache')}catch{}
       try{if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
       p.collectDislikeTracks?.();
     }
     update();if(tab===0||tab===4||tab===5)show(tab,false,true);
   });
   if(t.artist){
     option('Перейти к исполнителю',()=>find(t.artist));
   }
   option('Поделиться',()=>shareTrack(t));
 }

 function shareTrack(t){
   if(t)return shareBundle('track',label(t),[t]);
 }

 async function shareBundle(kind,title,rows){
   if(!rows?.length)return;
   menu('Создаём ссылку…');
   const pending=content.firstChild;
   const current=()=>sheet.open&&content.firstChild===pending;
   const controller=new AbortController();
   const timer=setTimeout(()=>controller.abort(),12000);
   try{
     const payload={
       k:kind,u:account.name||'Пользователь Riff',t:title,
       items:rows.slice(0,1000).map(x=>({i:x.id||'',r:x.url||'',n:label(x),a:x.artist||''}))
     };
     // The link endpoint accepts JSON but does not handle OPTIONS preflight.
     const res=await fetch('https://92.5.154.152.nip.io/r-links',{
       method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
       body:JSON.stringify(payload),signal:controller.signal
     });
     const id=(await res.text()).trim();
     if(!res.ok||!/^[\w-]{12}$/.test(id))throw Error();
     if(!current())return;
     const url='https://rifflrc.xyz/?s='+id;
     const caption=kind==='track'&&rows[0].artist?title+' — '+rows[0].artist:title;
     menu(caption);
     const field=item('input','',content);
     field.readOnly=true;
     field.value=url;
     field.setAttribute('aria-label','Ссылка Riff');
     field.style.cssText='box-sizing:border-box;width:100%;font-size:16px;color:white;background:#101014;border:1px solid #444;border-radius:12px;padding:10px;user-select:text;-webkit-user-select:text';
     field.onclick=()=>field.select();
     const status=item('p','',content);
     status.setAttribute('aria-live','polite');
     function button(text,fn){
       const b=item('button',text,content);
       b.type='button';b.onclick=fn;
     }
     button('Скопировать ссылку',async()=>{
       try{await navigator.clipboard.writeText(url);status.textContent='Ссылка скопирована'}
       catch{field.focus();field.select();status.textContent='Скопируйте выделенную ссылку'}
     });
     // Keep native sharing inside a fresh user gesture on iOS.
     if(navigator.share)button('Поделиться',async()=>{
       try{await navigator.share({title:caption,text:caption,url})}
       catch(e){if(e?.name!=='AbortError')status.textContent='Скопируйте ссылку ниже'}
     });
   }catch{
     if(!current())return;
     menu('Не удалось создать ссылку');
     option('Повторить',()=>shareBundle(kind,title,rows));
   }finally{clearTimeout(timer)}
 }

 async function get(path){
   const r=await fetch('http://127.0.0.1:38472/api/'+path,{signal:AbortSignal.timeout(16000)});
   if(!r.ok)throw Error();return (await r.json()).tracks||[];
 }
 function heading(text,more,fn,isIcon=false){
   const head=node('div','rmHeading',list);item('h2',text,head);
   if(more)action(head,isIcon?'rmIconMore':'',more,fn,isIcon?more:null);
   return head
 }
 function face(parent,t,icon){
   if(!t){let i=item('i','',parent);i.innerHTML=svg(icon);return}
   let img=item('img','',parent);img.alt='';artwork(img,t)
 }

 function refreshWave(renderAfter=false){
   waveRenderAfter=waveRenderAfter||renderAfter;
   if(waveRefreshPromise){waveRefreshAgain=true;return waveRefreshPromise}
   lastWaveAt=Date.now();
   const hadWaveBefore=Boolean((s.vibeTracks||[]).length);
   waveRefreshPromise=(async()=>{
     if(!(s.history?.length||s.favorites?.length)&&window.__riffSyncPromise){
       await Promise.resolve(window.__riffSyncPromise).catch(()=>{});
     }
     let result=false,passes=0;
     do{
       waveRefreshAgain=false;
       result=await Promise.resolve().then(()=>p.fetchPersonalVibe?.(true)).catch(()=>false);
       if(s.myWaveActive&&s.currentTrack){
         const remaining=Math.max(0,(s.queue?.length||0)-1-(s.queueIndex||0));
         const fresh=(s.vibeTracks||[]).filter(t=>isAllowed(t,'wave')&&!p.isSameTrack(t,s.currentTrack)&&!(s.queue||[]).some(q=>p.isSameTrack(q,t))).map(t=>({...t,_isRecommended:true}));
         if(remaining<2&&fresh.length){s.queue=[...(s.queue||[]),...fresh]}
       }
       passes++;
     }while(waveRefreshAgain&&passes<2);
     if((waveRenderAfter||(!hadWaveBefore&&(s.vibeTracks||[]).length))&&tab===0){const y=main.scrollTop;show(0,false,true);main.scrollTop=y}
     return result;
   })().finally(()=>{waveRefreshPromise=null;waveRefreshAgain=false;waveRenderAfter=false});
   return waveRefreshPromise;
 }

 const devIcon=plat=>plat==='android'?'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18.5h4"/></svg>':plat==='tizen-tv'?'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8"/></svg>':'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="3.5" width="19" height="13" rx="2"/><path d="M8 21h8M12 16.5V21"/></svg>';
 const syncOutName=()=>{
   const localId=String(window.__riffLocalDeviceId||'');
   const selId=String(localStorage.getItem('riff_remote_target_device')||localId||'');
   const listDev=Array.isArray(window.__riffRemoteDevices)?window.__riffRemoteDevices:[];
   const cur=listDev.find(x=>x.id===selId);
   const elName=$('#rmOutputName');
   if(!elName)return;
   if(cur&&cur.id!==localId)elName.textContent=String(cur.name||'Устройство').replace(/\s*[·•].*$/,'');
   else elName.textContent='Устройства';
 };
 async function openDevicesSheet(silent=false){
   if(!silent){menu('Устройства');}
   else{content.replaceChildren();item('h2','Устройства',content);}
   const hint=item('p','Ищем устройства…',content);
   const body=node('div','rmDevList',content);
   const paint=()=>{
     if(!body.isConnected)return;
     body.replaceChildren();
     const localId=String(window.__riffLocalDeviceId||'');
     const selId=String(localStorage.getItem('riff_remote_target_device')||localId||'');
     const all=(Array.isArray(window.__riffRemoteDevices)?window.__riffRemoteDevices:[]).slice()
       .sort((a,b)=>Number(b.id===selId)-Number(a.id===selId)||Number(b.online)-Number(a.online)||Number(b.id===localId)-Number(a.id===localId)||String(a.name||'').localeCompare(String(b.name||'')));
     const activeDev=all.find(x=>x.id===selId);
     const isRemote=Boolean(localId&&selId&&selId!==localId);
     hint.textContent=isRemote&&activeDev
       ? `Играет на: ${activeDev.name}`
       : all.some(x=>x.id!==localId&&x.online)?'Нажми на устройство, чтобы перенести трек':'Открой Riff на ПК, ТВ или телефоне — он появится здесь';
     if(isRemote&&activeDev){
       const ctrl=node('div','rmDevCtrl',body);
       const pb=action(ctrl,'rmDevCtrlBtn','Предыдущий',()=>p.playPrev(),'prev');
       const pl=action(ctrl,'rmDevCtrlBtn',s.isPlaying?'Пауза':'Играть',()=>{p.togglePlayPause();setTimeout(paint,80)},s.isPlaying?'pause':'play');
       const nx=action(ctrl,'rmDevCtrlBtn','Следующий',()=>p.playNext(),'next');
       pb.dataset.ctrl='prev';pl.dataset.ctrl='play';nx.dataset.ctrl='next';
     }
     for(const d of all){
       const isLocal=d.id===localId;
       const isSel=d.id===selId;
       const online=Boolean(d.online||isLocal);
       const rowBtn=node('button','rmDevRow'+(isSel?' active':'')+(online?'':' offline'),body);
       rowBtn.type='button';
       rowBtn.disabled=!online;
       const ic=node('span','rmDevIcon',rowBtn);ic.innerHTML=devIcon(d.platform);
       const meta=node('span','rmDevMeta',rowBtn);
       item('strong',isLocal?`${d.name||'Этот телефон'} (здесь)`:(d.name||'Устройство'),meta);
       const tr=d.playback?.track;
       const sub=tr?`${tr.title||''}${tr.artist?' · '+tr.artist:''}`:(isLocal?'Воспроизведение на этом устройстве':online?'В сети · готово к переключению':'Не в сети');
       item('small',sub,meta);
       node('span','rmDevState',rowBtn,isSel?'✓':online?'Выбрать':'Офлайн');
       rowBtn.onclick=async()=>{
         if(isSel)return;
         rowBtn.disabled=true;
         hint.textContent=`Подключаюсь к ${d.name||'устройству'}…`;
         const res=await p.switchDevice(d.id);
         if(res&&res.ok===false){hint.textContent=res.error||'Не удалось переключиться';rowBtn.disabled=false;return;}
         syncOutName();
         update();
         paint();
       };
     }
     if(!all.length){
       const sel=document.getElementById('riff-device-target');
       const opts=[...(sel?.options||[])].filter(o=>o.value);
       for(const o of opts){
         option(o.text,async()=>{await p.switchDevice(o.value);syncOutName();update()});
       }
     }
     const refreshBtn=node('button','rmDevRefresh',body,'Обновить список');
     refreshBtn.type='button';
     refreshBtn.onclick=()=>openDevicesSheet(true);
     syncOutName();
   };
   if(Array.isArray(window.__riffRemoteDevices)&&window.__riffRemoteDevices.length)paint();
   try{await p.refreshDevices();paint();}
   catch{if(hint.isConnected)hint.textContent='Не удалось получить список устройств';}
 }
 $('#rmOutput').onclick=()=>openDevicesSheet(false);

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

 $('#rmShare').onclick=()=>shareTrack(s.currentTrack);
 $('#rmWaveBtn').onclick=async()=>{
   const wavePool=(s.vibeTracks||[]).filter(t=>isAllowed(t,'wave'));
   if(!wavePool.length){await refreshWave(false)}
   const fresh=(s.vibeTracks||[]).filter(t=>isAllowed(t,'wave')).map(t=>({...t,_isRecommended:true}));
   if(!fresh.length)return;
   s.myWaveActive=true;p.rememberStartedWaveKeys?.(fresh);
   await p.playTrack(fresh[0],fresh,0,'wave');update();
   setTimeout(()=>refreshWave(false),1800);
 };

 // APK-style white dot-matrix sine wave canvas (`MyWaveHero`)
 let frame;
 function dotWave(canvas){
   const ctx=canvas.getContext('2d');if(!ctx)return;
   const reduced=prefs.still||matchMedia('(prefers-reduced-motion: reduce)').matches;
   let last=-100;
   function draw(ms){
     if(!canvas.isConnected)return;
     const live=!!(s.myWaveActive&&s.isPlaying&&!reduced&&tab===0&&full.hidden&&!root.hidden);
     if(live)frame=requestAnimationFrame(draw);
     if(last>0&&ms-last<48)return;
     last=ms;
     const w=Math.max(300,Math.round(canvas.clientWidth||360)),h=Math.round(w/1.58);
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
     ctx.clearRect(0,0,w,h);
     const t=live?(ms*0.0012):0.45;
     const step=Math.max(4.5,w/72);
     for(let col=0;col<=w/step;col++){
       const x=(col*step)/w;
       const crest=Math.sin(x*6.1-1.8+0.26*Math.sin(t));
       const center=0.53-0.235*crest+0.035*Math.sin(10*x+t);
       const width=0.19+0.06*Math.sin(x*9-t);
       const edge=Math.min(1,Math.max(0,Math.sin(x*Math.PI)*3));
       for(let row=0;row<=h/step;row++){
         const d=(row*step/h-center)/width;
         const intensity=Math.max(0,1-d*d)*edge;
         if(intensity>0.025){
           ctx.fillStyle='rgba(255,255,255,'+intensity.toFixed(3)+')';
           ctx.beginPath();
           ctx.arc(col*step,row*step,step*(0.13+0.31*intensity),0,Math.PI*2);
           ctx.fill();
         }
       }
     }
   }
   draw(performance.now());
 }

 function home(){
   const fav=s.favorites||[],recent=(s.history||[]).filter(t=>isAllowed(t,'history')),wave=(s.vibeTracks||[]).filter(t=>isAllowed(t,'wave'));
   const wavePending=Boolean(navigator.onLine!==false&&(window.__riffNeedFreshTabWave||(!wave.length&&!window.__riffMusicReady))&&!wave.length);
   const wavePool=wave.length?wave:(fav.filter(t=>isAllowed(t,'wave')).length?fav.filter(t=>isAllowed(t,'wave')):recent);

   // 1. MyWaveHero (APK Dot Wave + "Моя волна" + white circle Play/Pause)
   const heroBtn=action(list,'rmWaveCard','Моя волна',async()=>{
     if(s.myWaveActive&&s.currentTrack){p.togglePlayPause();update();return}
     if(heroBtn.dataset.busy==='1')return;
     heroBtn.dataset.busy='1';
     const sub=heroBtn.querySelector('.rmWaveText small');
     if(sub)sub.textContent='Подбираем свежую волну…';
     try{
       if(!(s.history?.length||s.favorites?.length)&&window.__riffSyncPromise){
         await Promise.resolve(window.__riffSyncPromise).catch(()=>{});
       }
       const curWave=(s.vibeTracks||[]).filter(t=>isAllowed(t,'wave'));
       if((window.__riffNeedFreshTabWave||!curWave.length)&&navigator.onLine!==false){
         await refreshWave(false);
       }
       const freshWave=(s.vibeTracks||[]).filter(t=>isAllowed(t,'wave'));
       const activePool=freshWave.length?freshWave:(fav.filter(t=>isAllowed(t,'wave')).length?fav.filter(t=>isAllowed(t,'wave')):recent);
       if(!activePool.length){show(window.__riffMusicReady==='error'?3:1);return}
       const q=activePool.slice().map(t=>({...t,_isRecommended:true}));
       s.myWaveActive=true;p.rememberStartedWaveKeys?.(q);
       await p.playTrack(q[0],q,0,'wave');update();
       setTimeout(()=>refreshWave(false),1800);
     }finally{
       delete heroBtn.dataset.busy;
       if(sub&&sub.isConnected){
         const nowPending=Boolean(navigator.onLine!==false&&window.__riffNeedFreshTabWave&&!(s.vibeTracks||[]).filter(t=>isAllowed(t,'wave')).length);
         sub.textContent=(s.myWaveActive&&s.isPlaying)?'Играет для тебя':nowPending?'Собираем свежую волну…':'Музыка по твоему вкусу';
       }
     }
   },false);
   heroBtn.addEventListener('pointerdown',()=>{if(wave[0])warmSpeculative(wave[0])},{passive:true});
   const cvs=item('canvas','',heroBtn);dotWave(cvs);
   const foot=node('div','rmWaveFoot',heroBtn);
   const wText=node('div','rmWaveText',foot);
   item('strong','Моя волна',wText);
   item('small',(s.myWaveActive&&s.isPlaying)?'Играет для тебя':wavePending?'Собираем свежую волну…':'Музыка по твоему вкусу',wText);
   const playCir=node('span','rmWavePlay',foot);
   playCir.innerHTML=svg((s.myWaveActive&&s.isPlaying)?'pause':'play');

   if(!wavePool.length){
     const hintText=window.__riffMusicReady==='error'?'Синхронизация недоступна · Войти в профиль':window.__riffMusicReady?'Найти первые треки для волны':'Подключаем медиатеку…';
     button(hintText,()=>show(window.__riffMusicReady==='error'?3:1),list).className='rmWaveHint';
   }

   // 2. Quick 2x2 Grid ("Любимые треки" + up to 3 recent tracks)
   const seenQuick=new Set(),quickRecent=[];
   for(const t of recent){const k=trackKey(t);if(!seenQuick.has(k)){seenQuick.add(k);quickRecent.push(t);if(quickRecent.length>=3)break}}
   const qGrid=node('div','rmQuickGrid',list);
   const favQuick=action(qGrid,'rmQuickTile','Любимые треки',()=>{favPage=true;show(2)},false);
   node('span','rmQuickHeart',favQuick).innerHTML=svg('heart');
   item('span','Любимые треки',favQuick);
   for(const qt of quickRecent){
     const tb=action(qGrid,'rmQuickTile',label(qt),()=>{p.playTrack(qt,[qt],0,'history');bar.hidden=false},false);
     tb.addEventListener('pointerdown',()=>warmSpeculative(qt),{passive:true});
     const im=item('img','',tb);im.alt='';artwork(im,qt);
     item('span',label(qt),tb);
   }

   // 3. Подборки для вас (MixMosaic cards)
   const mixesRaw=[];
   if(wave.length>=4){
     mixesRaw.push({title:'Микс дня 1',tracks:wave.slice(0,18)});
     if(wave.length>=12)mixesRaw.push({title:'Микс дня 2',tracks:wave.slice(6,24)});
   }else if(wavePool.length&&!wavePending){
     mixesRaw.push({title:'Микс дня 1',tracks:wavePool.slice(0,18)});
   }
   if(fav.length>=4)mixesRaw.push({title:'Твой топ',tracks:fav.slice(0,18)});
   if(recent.length>=4)mixesRaw.push({title:'Недавний ритм',tracks:recent.slice(0,18)});

   if(mixesRaw.length||wavePending){
     heading('Подборки для вас','sync',()=>refreshWave(true),true);
     const mRail=node('div','rmMixRail',list);
     if(wavePending&&wave.length<4){
       for(const nm of ['Микс дня 1','Микс дня 2']){
         const card=node('div','rmMixCard rmMixLoading',mRail);
         const box=node('div','rmMosaic',card);
         for(let i=0;i<4;i++)node('div','rmMixPh',box);
         node('span','rmMixBadge',box,'MIX');
         box.onclick=()=>{if(!waveRefreshPromise)refreshWave(true)};
         item('strong',nm,card);
         item('small','Собираем свежую подборку…',card);
       }
     }
     mixesRaw.forEach((mx,idx)=>{
       const card=node('div','rmMixCard',mRail);
       const box=node('div','rmMosaic',card);
       for(let i=0;i<4;i++){
         const im=item('img','',box);im.loading='lazy';im.alt='';artwork(im,mx.tracks[i]||mx.tracks[0]);
       }
       node('span','rmMixBadge',box,'MIX 0'+(idx+1));
       const sb=action(box,'rmMixShare','Поделиться миксом',e=>{e.stopPropagation();shareBundle('mix',mx.title,mx.tracks)},'rmShare');
       box.onclick=()=>{
         const leaving=s.myWaveActive;s.myWaveActive=false;
         const q=mx.tracks.map(t=>({...t,platform:t.platform||t.source||'ytmusic'}));
         p.playTrack(q[0],q,0,'playlist');bar.hidden=false;
         if(leaving)setTimeout(()=>refreshWave(false),2500);
       };
       item('strong',mx.title,card);
       const arts=[...new Set(mx.tracks.map(t=>t.artist).filter(Boolean))].slice(0,2).join(' · ');
       item('small',arts||'Персональная подборка',card);
     });
   }

   // 4. Для вас Rail (142px cards matching APK)
   if(wavePool.length){
     heading('Для вас','Ещё',()=>refreshWave(true));
     const rail=node('div','rmRail',list);
     const picks=wavePool.slice(0,18).map(t=>wave.length?{...t,_isRecommended:true}:t);
     picks.forEach((t,i)=>{
       if(i<3){t._riffQueued=true;queuePrefetch(t)}
       const card=action(rail,'rmRailCard',label(t),()=>{
         const leaving=s.myWaveActive;p.playTrack(t,picks,i,wave.length?'wave':'playlist');bar.hidden=false;
         if(leaving)setTimeout(()=>refreshWave(false),2500);
       },false);
       card.addEventListener('pointerdown',()=>warmSpeculative(t),{passive:true});
       const box=node('div','rmRailBox',card);
       const im=item('img','',box);im.loading='lazy';im.alt='';artwork(im,t);
       if(s.currentTrack&&p.isSameTrack?.(s.currentTrack,t)&&s.isPlaying){
         node('div','rmRailLive',box).innerHTML='<span class="rmBars"><b></b><b></b><b></b></span>';
       }
       item('strong',label(t),card);
       item('small',t.artist||'YouTube Music',card);
     });
     action(list,'rmOutlineBtn','Загрузить ещё рекомендации',()=>refreshWave(true));
   }

   // 5. Недавнее + Тренды
   if(recent.length){
     heading('Недавнее','Все',()=>openList('История',s.history,'history'));
     tracks(recent,'history',4);
   }
   heading('Чарты','Все',()=>show(5));
   const cb=node('div','rmChartBanner',list);
   node('div','rmChartIcon',cb).innerHTML=svg('chart');
   const cText=node('div','',cb);
   item('strong','Чарт дня',cText);item('small','Популярные треки прямо сейчас',cText);
   cb.style.cursor='pointer';cb.onclick=()=>show(5);

   update();
 }

 const account=window.__riffAccountProfile||{};
 const storageKey='riff.handset.'+(account.id||'guest');
 let prefs={};
 try{prefs=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
 const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch{}};
 function applyPrefs(){root.classList.toggle('compact',!!prefs.compact);root.classList.toggle('still',!!prefs.still)}
 applyPrefs();

 const titlebar=$('.rmTitle'),up=$('#rmUpBtn'),subActions=$('#rmSubActions');
 up.innerHTML=svg('back');
 up.onclick=()=>{
   if(tab===2&&favPage){favPage=false;show(2);return}
   if(tab===7){show(3);return}
   show(0);
 };
 const form=$('form'),field=$('form input');
 const glass=node('i','',form);glass.innerHTML=svg('search');form.prepend(glass);
 const clear=action(form,'rmClear','Очистить запрос',()=>{field.value='';show(1);field.focus()},'clear');clear.hidden=true;
 const submit=item('button','',form);submit.type='submit';submit.innerHTML=svg('go');submit.setAttribute('aria-label','Найти');

 let delay,searchTab=0;
 function find(q){field.value=q;searchTab=0;show(1,true)}
 function remember(q){
   if(prefs.private)return;
   prefs.terms=[q,...(prefs.terms||[]).filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,10);save();
 }
 field.oninput=()=>{
   clearTimeout(delay);serial++;searchTab=0;clear.hidden=!field.value;
   if(!field.value.trim()){show(1);return}
   list.replaceChildren();item('p','Ищем…');
   delay=setTimeout(()=>show(1),360);
 };

 function searchHome(){
   if(prefs.terms?.length&&!prefs.private){
     heading('Недавние запросы','Очистить',()=>{prefs.terms=[];save();show(1)});
     const strip=node('div','rmPills',list);
     for(const term of prefs.terms)action(strip,'',term,()=>find(term));
   }
   heading('Категории');
   const grid=node('div','rmGenres',list);
   [
     ['Поп','#0a3d3f','#1aa6a6'],['Хип-хоп','#542047','#d43e72'],
     ['Рок','#0d1b2a','#1b4965'],['Электроника','#151a5e','#7a1fa2'],
     ['Инди','#283618','#606c38'],['R&B','#8c1c5a','#e84393'],
     ['Лоу-фай','#803925','#dd8152'],['Дэнс','#932f48','#ee5885']
   ].forEach(([name,c1,c2])=>{
     const b=action(grid,'',name,()=>find(name));
     b.style.setProperty('--c1',c1);b.style.setProperty('--c2',c2);
     node('div','rmDisc',b).setAttribute('aria-hidden','true');
   });
   if(s.history?.length){heading('Недавно слушали');tracks(s.history,'history',6)}
 }

 async function search(id,submitted){
   const q=field.value.trim();clear.hidden=!field.value;
   if(!q)return searchHome();
   if(submitted)remember(q);
   item('p','Ищем…');
   let rows=[];
   try{rows=await get('search?platform=ytmusic&limit=30&q='+encodeURIComponent(q))}
   catch{if(id===serial){list.replaceChildren();item('p','Не удалось загрузить результаты.');action(list,'rmOutlineBtn','Повторить',()=>show(1))}return}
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
       for(const [name,t] of artists){
         const b=action(list,'rmPlRow rmArtist','',()=>find(name));
         face(b,t,'user');
         const tx=item('div','',b);item('strong',name,tx);item('small','Исполнитель',tx);
       }
       if(!artists.size)item('p','Исполнители не найдены.');
     }else if(!tracks(searchTab===2?mine:rows,'search')){
       item('p',searchTab===2?'В любимых совпадений нет.':'Ничего не найдено. Проверь название.');
     }
   }
   render();
 }

 function group(){return node('div','rmGroup',list)}
 function row(parent,key,title,desc,fn){
   const b=action(parent,'rmSetting',title,fn);
   b.textContent='';node('i','',b).innerHTML=svg(key);
   const name=item('span','',b);item('b',title,name);if(desc)item('small',desc,name);
   node('i','',b).innerHTML=svg('go');return b;
 }
 function vinylAction(parent,icon,title,desc,fn,light=false,danger=false){
   const b=action(parent,'rmVinylAction'+(light?' light':'')+(danger?' rmDanger':''),title,fn,false);
   node('span','rmActIcon',b).innerHTML=svg(icon);
   const tx=item('span','',b);item('b',title,tx);item('small',desc,tx);
   node('i','',b).innerHTML=svg('go');
   return b;
 }

 let syncing=false;
 async function doSync(statusEl){
   if(syncing)return;
   syncing=true;if(statusEl)statusEl.textContent='Синхронизируем…';
   try{
     const snap=window.__riffMusicSnapshot?await window.__riffMusicSnapshot():{};
     const synced=await electronAPI.cloudSyncFavorites(snap);
     window.__riffApplySharedMusic?.(synced);window.__riffMusicReady=true;
     if(tab===3||tab===7)show(tab,false,true);
   }catch{
     if(statusEl)statusEl.textContent='Ошибка связи. Повторить';
   }finally{syncing=false}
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
 function saveImportedPlaylist(name,tracksList,coverImg,extra={}){
   if(typeof p.createPlaylist==='function'){
     const created=p.createPlaylist(name,tracksList,coverImg,{skipOpen:true,...extra});
     if(created)return created;
   }
   const pl={id:'pl_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:(name||'Импорт').trim(),tracks:tracksList,cover:coverImg||'',importedAt:Date.now(),...extra};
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
       let trks=data.tracks;
       if(typeof p.matchSpotifyTracks==='function')trks=await p.matchSpotifyTracks(data.tracks,data.name||'Импорт',null,{playlistCover:data.cover||'',silent:true});
       trks=(trks||[]).map(normalizeImportedTrack).filter(Boolean);
       if(!trks.length){status.textContent='Треки не распознаны';go.disabled=false;return}
       if(toFav){
         s.favorites=Array.isArray(s.favorites)?s.favorites:[];
         const fresh=trks.filter(t=>!s.favorites.some(f=>p.isSameTrack?.(f,t)));
         s.favorites=[...fresh.map(t=>({...t,addedAt:Date.now()})),...s.favorites];
         try{localStorage.setItem('devsize_favorites',JSON.stringify(s.favorites))}catch{}
         await syncImportedState();
         try{localStorage.removeItem('riff_my_wave_cache');if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
         refreshWave(false);sheet.close();favPage=true;show(2);
         return;
       }
       const pl=saveImportedPlaylist(data.name||'Импортированный плейлист',trks,data.cover||'',{importedPlatform:plat,syncUrl:raw,syncPlatform:plat});
       try{localStorage.removeItem('riff_my_wave_cache');if(window.HomeCache?.store)delete window.HomeCache.store.home_vibe}catch{}
       refreshWave(false);sheet.close();openList(pl.name,pl.tracks,'playlist');
     }catch(e){status.textContent=e?.message||'Ошибка сети при импорте';go.disabled=false}
   };
   go.onclick=submitImport;
   urlInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submitImport()}};
   if(!sheet.open)sheet.showModal();
   setTimeout(()=>urlInput.focus(),40);
 }
 function openImport(){
   menu('Импортировать треки');
   option('Плейлист по ссылке (Яндекс, Spotify, Apple, VK)',openLinkImport,'rmPrimaryBtn');
   option('Аудиофайлы с устройства (MP3, FLAC, WAV)',pickDeviceFiles);
 }

 function library(){
   const fav=s.favorites||[],pls=s.playlists||[],hist=s.history||[];
   if(favPage){
     const liked=fav.filter(t=>{
       const txt=((t.genre||'')+' '+label(t)+' '+(t.artist||'')).toLowerCase();
       if(favGenre==='Рэп')return /(rap|рэп|hip.?hop|хип-хоп)/.test(txt);
       if(favGenre==='Поп')return /(pop|поп)/.test(txt);
       if(favGenre==='Любовь')return /(love|любов|сердц)/.test(txt);
       if(favGenre==='Грусть')return /(sad|груст|печал)/.test(txt);
       return true;
     });
     const hero=node('div','rmFavHero',list);
     item('small',fav.length+' треков в медиатеке',hero);
     item('h2','Любимые треки',hero);
     const act=node('div','rmFavActions',hero);
     const shBtn=action(act,'rmGlassPill','Поделиться',()=>shareBundle('favorites','Любимые треки',liked));
     shBtn.innerHTML=svg('rmShare')+'<span>Поделиться</span>';
     node('span','rmSpacer',act);
     const shuf=action(act,'rmGlassBtn','Перемешать',()=>{if(liked.length){const sh=[...liked].sort(()=>Math.random()-.5);p.playTrack(sh[0],sh,0,'favorites');bar.hidden=false}},'rmWaveBtn');
     shuf.style.background='transparent';shuf.style.border='0';
     const hp=action(act,'rmHeroPlay','Воспроизвести',()=>{if(liked.length){p.playTrack(liked[0],liked,0,'favorites');bar.hidden=false}},'play');

     const gp=node('div','rmPills',list);
     ['Все','Рэп','Поп','Любовь','Грусть'].forEach(g=>{
       action(gp,(favGenre===g||(g==='Все'&&!favGenre))?'active':'',g,()=>{favGenre=(g==='Все'?'':g);show(2,false,true)});
     });
     if(!tracks(liked,'favorites'))item('p','Здесь появятся треки, отмеченные сердцем.');
     return;
   }

   const favCard=action(list,'rmFavCard','Любимые треки',()=>{favPage=true;show(2)},false);
   node('span','rmFavArt',favCard).innerHTML=svg('heart');
   const fc=item('div','',favCard);
   item('strong','Любимые треки',fc);item('small','Плейлист · '+fav.length+' треков',fc);

   const pills=node('div','rmPills',list);
   ['Треки','Плейлисты','Исполнители'].forEach(c=>{
     action(pills,libCat===c?'active':'',c,()=>{libCat=c;selectedPlaylist=null;show(2,false,true)});
   });

   const recLink=action(list,'rmRecentLink','Недавние',()=>openList('История',hist,'history'));
   recLink.innerHTML=svg('clock')+'<span>Недавние</span>'+svg('go');

   if(libCat==='Плейлисты'){
     for(const pl of pls){
       const b=action(list,'rmPlRow','',()=>openList(pl.name,pl.tracks,'playlist'));
       face(b,pl.tracks?.[0],'music');
       const tx=item('div','',b);item('strong',pl.name,tx);item('small','Плейлист · '+(pl.tracks?.length||0)+' треков',tx);
     }
     if(!pls.length)item('p','Плейлисты появятся после импорта или сохранения.');
   }else if(libCat==='Исполнители'){
     const seen=new Set();
     for(const t of [...fav,...hist]){
       const a=(t.artist||'').trim();if(!a||seen.has(a.toLowerCase()))continue;seen.add(a.toLowerCase());
       const b=action(list,'rmPlRow rmArtist',a,()=>find(a),false);
       face(b,t,'user');
       const tx=item('div','',b);item('strong',a,tx);item('small','Исполнитель',tx);
     }
     if(!seen.size)item('p','Исполнители появятся после прослушиваний.');
   }else{
     if(!tracks(fav,'favorites'))item('p','Добавляй треки в любимые или импортируй плейлисты.');
   }

   const bento=node('div','rmBentoPair',list);
   const bi1=action(bento,'rmBentoTile','Импорт плейлиста',openLinkImport,false);
   node('i','',bi1).innerHTML=svg('import');
   const bt1=item('div','',bi1);item('strong','Импорт плейлиста',bt1);item('small','По ссылке',bt1);
   const bi2=action(bento,'rmBentoTile','Файлы с телефона',pickDeviceFiles,false);
   node('i','',bi2).innerHTML=svg('plus');
   const bt2=item('div','',bi2);item('strong','Файлы с устройства',bt2);item('small','Локальный звук',bt2);
 }

 function profile(){
   const card=node('div','rmProfile',list);
   const av=node('div','rmAvatar',card);
   const avIn=node('div','rmAvatarInner',av,/^https:\/\//.test(account.avatar)?'':(account.name||'R').slice(0,1).toUpperCase());
   if(/^https:\/\//.test(account.avatar)){const img=item('img','',avIn);img.alt='';img.onerror=()=>img.remove();img.src=account.avatar}
   item('h2',account.name||'Твой Riff',card);
   const stText=window.__riffMusicReady===true?'Всё синхронизировано':window.__riffMusicReady==='error'?'Нет связи с облаком':(account.username?'@'+account.username:'Аккаунт Riff');
   const subEl=item('small',stText,card);
   const stats=node('div','rmStats',card);
   [['лайков',s.favorites,()=>openList('Мне нравится',s.favorites,'favorites')],['плейлистов',s.playlists,()=>{favPage=false;libCat='Плейлисты';show(2)}],['недавних',s.history,()=>openList('История',s.history,'history')]].forEach(([lbl,rows,fn])=>{
     const b=action(stats,'','',fn);
     item('strong',String(rows?.length||0),b);item('small',lbl,b);
   });
   action(card,'rmProfileBtn','Синхронизировать',()=>doSync(subEl));

   node('div','rmSectionCap',list,'ЗВУК И НАСТРОЙКИ');
   const stack=node('div','rmActionStack',list);
   vinylAction(stack,'eq','Эквалайзер и звук','Качество, повтор и параметры',openSoundModal,true);
   vinylAction(stack,'adjust','Все настройки','Внешний вид, поиск, импорт',()=>show(7));
   vinylAction(stack,'sync','Обновить волну и рекомендации','Пересобрать подборку YouTube Music',()=>refreshWave(true));
   vinylAction(stack,'import','Импортировать треки','По ссылке или файлы с устройства',openImport);
   vinylAction(stack,'exit','Выйти','Завершить сеанс Riff',()=>{menu('Выйти из Riff?');option('Выйти',async()=>{try{await window.electronAPI.cloudLogout();location.reload()}catch{menu('Не удалось выйти')}},'rmPrimaryBtn')},false,true);
 }

 function toggle(g,icon,title,key){
   const b=row(g,icon,title,'',()=>{prefs[key]=!prefs[key];save();applyPrefs();b.setAttribute('aria-checked',String(!!prefs[key]))});
   b.setAttribute('role','switch');b.setAttribute('aria-checked',String(!!prefs[key]));b.lastChild.replaceChildren();
 }
 function preferences(){
   heading('Звук');
   let g=group();let q=node('div','rmQuality',g);
   item('strong','Качество аудио',q);item('small','Применится со следующего трека',q);
   let opts=node('div','rmOptions',q);
   ['low','medium','high','max'].forEach((k,i)=>{
     const b=action(opts,'',['Эконом','Обычное','Высокое','Макс.'][i],()=>{
       localStorage.setItem('riff_audio_quality',k);
       opts.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
     });
     b.setAttribute('aria-pressed',String((localStorage.getItem('riff_audio_quality')||'medium')===k));
   });
   heading('Оформление');g=group();
   toggle(g,'rmQueue','Компактные списки','compact');toggle(g,'wave','Отключить анимацию волны','still');
   heading('Поиск');g=group();toggle(g,'search','Не сохранять запросы','private');
   const clean=row(g,'clock','Очистить историю поиска','На этом устройстве',()=>{prefs.terms=[];save();clean.querySelector('small').textContent='История очищена'});
   heading('Аккаунт');g=group();
   const sr=row(g,'sync','Синхронизация',window.__riffMusicReady===true?'Медиатека подключена':'Обновить медиатеку',()=>doSync(sr.querySelector('small')));
   row(g,'exit','Выйти из аккаунта','',()=>{menu('Выйти из Riff?');option('Выйти',async()=>{try{await window.electronAPI.cloudLogout();location.reload()}catch{menu('Не удалось выйти')}},'rmPrimaryBtn')}).classList.add('rmDanger');
 }

 function openList(title,rows,context){
   show(6);$('h1').textContent=title;
   if(!tracks(rows,context))item('p','Здесь пока нет треков.');
 }

 async function show(n,submitted=false,skipWaveRefresh=false){
   prefetchGen++;prefetchQueue=[];prefetchWarm=0;visibleSet.clear();clearTimeout(ioTimer);if(io)io.disconnect();
   prefetchBudget=n===0?8:n===1?6:8;
   clearTimeout(delay);root.dataset.page=n;
   cancelAnimationFrame(frame);
   root.classList.toggle('home',n===0);root.classList.toggle('charts',n===5);
   tab=n;let id=++serial;list.replaceChildren();
   main.classList.remove('rmPageIn');void main.offsetWidth;main.classList.add('rmPageIn');
   main.scrollTop=0;form.hidden=n!==1;

   titlebar.hidden=(n===0);
   up.hidden=!(n===7||n===6||n===5||n===4||(n===2&&favPage));
   subActions.replaceChildren();
   if(n===2&&!favPage){
     action(subActions,'rmGlassBtn','Поиск',()=>show(1),'search');
     action(subActions,'rmGlassBtn','Добавить музыку',openImport,'plus');
   }else if(n===3){
     action(subActions,'rmGlassBtn','Настройки',()=>show(7),'adjust');
   }

   tabs.forEach((b,idx)=>{
     const target=navOrder[idx];
     const isSel=n===target||(n===7&&target===3)||(n===6&&target===2);
     b.classList.toggle('selected',isSel);
     const ico=['home','library','search','user'][idx];
     b.innerHTML=svg(ico);b.setAttribute('aria-label',['Главная','Медиатека','Поиск','Профиль'][idx]);
   });

   const titles={0:'',1:'Поиск',2:favPage?'Любимые треки':'Медиатека',3:'Профиль',4:'Очередь',5:'Чарты',6:'',7:'Настройки'};
   if(n!==6)$('h1').textContent=titles[n]||'Riff';

   if(n===0){home();if(!skipWaveRefresh&&!s.vibeTracks?.length)refreshWave(true)}
   else if(n===7){preferences()}
   else if(n===5){item('p','Загрузка…');try{let rows=await get('top-chart?country=ru');if(id===serial){list.replaceChildren();if(!tracks(rows,'chart'))item('p','Чарт пока пуст')}}catch{if(id===serial)item('p','Чарт сейчас недоступен')}}
   else if(n===6)return;
   else if(n===1){await search(id,submitted)}
   else if(n===2){library()}
   else if(n===3){profile()}
   else{if(!tracks(s.queue,'queue'))item('p','Очередь пока пуста')}
 }

 const back=document.createElement('button');back.id='rmBack';back.hidden=true;back.textContent='↩ Мобильный вид';back.onclick=()=>{root.hidden=false;back.hidden=true};document.body.appendChild(back);
 tabs.forEach((b,idx)=>b.onclick=()=>{
   const target=navOrder[idx];
   if(target===2)favPage=false;
   if(target===1&&tab===1)field.focus();
   else show(target);
 });
 form.onsubmit=e=>{e.preventDefault();field.blur();searchTab=0;show(1,true)};

 const closePlayer=()=>{if(!full.hidden){full.classList.remove('rmOpening');full.classList.add('rmClosing')}};
 full.addEventListener('animationend',e=>{if(e.target===full&&e.animationName==='rmPlayerClose'){full.hidden=true;full.classList.remove('rmClosing')}});
 $('#rmGear').onclick=()=>show(3);
 $('#rmOpen').onclick=()=>{full.classList.remove('rmClosing');full.hidden=false;full.classList.remove('rmOpening');void full.offsetWidth;full.classList.add('rmOpening');update()};
 $('#rmClose').onclick=closePlayer;
 $('#rmQueue').onclick=()=>{closePlayer();show(4)};

 function setKaraoke(opening){
   lyrics.hidden=!opening;full.classList.toggle('karaoke',opening);
   const hasLines=!!s.syncedLyrics?.some(line=>line.text?.trim());
   $('#rmArt').hidden=opening&&hasLines;
   lyrics.classList.toggle('rmLyricsEmpty',opening&&!hasLines);
   $('#rmText').setAttribute('aria-pressed',String(opening));
   $('#rmSegText').setAttribute('aria-pressed',String(opening));
   $('#rmSegTrack').setAttribute('aria-pressed',String(!opening));
   $('#rmFull .rmNowLabel').textContent=opening?'ТЕКСТ ПЕСНИ':'СЕЙЧАС ИГРАЕТ';
   active=-2;lyricsBrowseUntil=0;lyrics.classList.remove('rmLyricsBrowsing');
   update();if(opening&&!audio.paused)startKaraokeRaf();
 }
 $('#rmText').onclick=()=>setKaraoke(lyrics.hidden);
 $('#rmSegTrack').onclick=()=>{if(!lyrics.hidden)setKaraoke(false)};
 $('#rmSegText').onclick=()=>{if(lyrics.hidden)setKaraoke(true)};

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
 if(swipeCover&&!swipeCover.dataset.riffSwipe){
   swipeCover.dataset.riffSwipe='1';swipeCover.style.touchAction='pan-y';
   let sx=0,sy=0,tracking=false;
   swipeCover.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;sx=e.clientX;sy=e.clientY;tracking=true;try{swipeCover.setPointerCapture(e.pointerId)}catch{}},{passive:true});
   swipeCover.addEventListener('pointerup',e=>{if(!tracking)return;tracking=false;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)<36||Math.abs(dx)<Math.abs(dy)*1.15){if(Math.abs(dx)<12&&Math.abs(dy)<12)setKaraoke(true);return}dx<0?p.playNext():p.playPrev()},{passive:true});
   swipeCover.addEventListener('pointercancel',()=>{tracking=false},{passive:true});
 }

 $('#rmHeart').onclick=()=>{p.toggleFavoriteTrack(s.currentTrack);update();if(tab===2)show(2,false,true)};
 $('#rmMeta small').onclick=()=>{if(s.currentTrack?.artist){closePlayer();find(s.currentTrack.artist)}};
 root.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>({play:p.togglePlayPause,next:p.playNext,prev:p.playPrev}[b.dataset.action])());

 const time=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
 seek.onpointerdown=()=>{drag=true};
 seek.oninput=()=>{drag=true;const dur=Number(seek.max)||0,value=Math.max(0,Math.min(dur,Number(seek.value)||0));$('#rmTime span').textContent=time(value);seek.style.setProperty('--played',100*value/(dur||1)+'%')};
 const commitSeek=()=>{if(!drag)return;const dur=Number(seek.max)||0,value=Math.max(0,Math.min(dur,Number(seek.value)||0));drag=false;s._pendingResumeTime=0;if(window.__riffOutputIsRemote?.()){window.__riffSendOutputCommand?.('seek',{positionMs:Math.round(value*1000)})}else{try{audio.currentTime=value}catch{}}seek.value=value;update()};
 const cancelSeek=()=>{if(!drag)return;drag=false;update()};
 seek.onchange=commitSeek;seek.onpointerup=commitSeek;seek.onpointercancel=cancelSeek;seek.onblur=cancelSeek;seek.onkeyup=e=>{if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))commitSeek()};
 window.addEventListener('pointerup',commitSeek,{passive:true});window.addEventListener('touchend',commitSeek,{passive:true});

 function update(){
   const waveActive=!!s.myWaveActive;if(wasWaveActive&&!waveActive)setTimeout(()=>refreshWave(false),2500);wasWaveActive=waveActive;
   const t=s.currentTrack;bar.hidden=!t;
   const glyph=s.isPlaying?'pause':'play';
   const wp=$('.rmWavePlay');
   if(wp){const k=(s.myWaveActive&&s.isPlaying)?'pause':'play';if(wp.dataset.k!==k){wp.dataset.k=k;wp.innerHTML=svg(k)}}
   if(!t){cur=null;drag=false;return}
   if(t!==cur){
     cur=t;drag=false;artwork($('#rmOpen img'),t);artwork($('#rmArt'),t);
     const bg='url('+JSON.stringify(cover(t))+')';
     lyrics.style.setProperty('--karaoke-cover',bg);full.style.setProperty('--karaoke-cover',bg);
     lyricsBrowseUntil=0;lyrics.scrollTop=0;
     const openSpan=$('#rmOpen span');openSpan.replaceChildren();item('b',label(t),openSpan);item('small',t.artist||'',openSpan);
     $('#rmMeta h2').textContent=label(t);$('#rmMeta small').textContent=t.artist||'';
   }
   root.querySelectorAll('[data-action=play]').forEach(b=>{const v=s.isLoadingTrack?'loading':glyph;if(b.dataset.icon!==v){b.dataset.icon=v;b.innerHTML=v==='loading'?'…':svg(v)}});
   full.classList.toggle('isPlaying',!!s.isPlaying);
   $('#rmHeadBars').hidden=!s.isPlaying;
   const liked=s.favorites.some(f=>p.isSameTrack(f,t));$('#rmMiniLike').setAttribute('aria-pressed',String(liked));
   const rem=window.__riffOutputIsRemote?.()?s._remotePlayback:null;
   let dur=rem?(rem.durationMs>0?rem.durationMs/1000:(+t.duration||0)):((Number.isFinite(audio.duration)&&audio.duration>0)?audio.duration:(+t.duration||0));
   let pos=rem?Math.max(0,Math.min(dur||Infinity,((rem.positionMs||0)+(rem.isPlaying?Math.max(0,Date.now()-(rem.updatedAt||Date.now())):0))/1000)):((audio.currentTime>0||!audio.paused||s.isPlaying||s.isLoadingTrack||!s._pendingResumeTime)?(audio.currentTime||0):(s._pendingResumeTime||0));
   $('.rmMiniPlayRing').style.setProperty('--progress',Math.min(100,100*pos/(dur||Infinity))+'%');
   seek.max=dur;if(!drag)seek.value=pos;
   syncOutName();
   if(full.hidden)return;
   $('#rmSource').textContent=rem&&rem.deviceName?`Играет на · ${rem.deviceName}`:(s.myWaveActive?'Моя волна · YouTube Music':'YouTube Music');
   $('#rmHeart').setAttribute('aria-pressed',String(liked));
   $('#rmBan').setAttribute('aria-pressed',String(p.isTrackBlocked(t)));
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
           line.onclick=()=>{const at=Number(line.dataset.time);if(!Number.isFinite(at))return;s._pendingResumeTime=0;lyricsBrowseUntil=0;lyrics.classList.remove('rmLyricsBrowsing');if(window.__riffOutputIsRemote?.()){window.__riffSendOutputCommand?.('seek',{positionMs:Math.round(Math.max(0,at)*1000)});if(!s.isPlaying)p.togglePlayPause?.();}else{audio.currentTime=Math.max(0,at);if(audio.paused)p.togglePlayPause?.();}update()};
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
   syncOutName();
 }
 setInterval(()=>{if(document.hidden||root.hidden||!root.offsetWidth)return;update();let key=[s.vibeTracks?.[0]?.id,s.vibeTracks.length,s.favorites.length,s.history.length,s.playlists?.length,s.history[0]?.id,window.__riffMusicReady,Boolean(window.__riffNeedFreshTabWave)].join();if(key!==signature){signature=key;if(tab===0||tab===2||tab===3){const y=main.scrollTop;show(tab,false,true);main.scrollTop=y}}},600);
 window.addEventListener('riff-library',()=>{if(document.hidden||root.hidden||!root.offsetWidth)return;let key=[s.vibeTracks?.[0]?.id,s.vibeTracks.length,s.favorites.length,s.history.length,s.playlists?.length,s.history[0]?.id,window.__riffMusicReady,Boolean(window.__riffNeedFreshTabWave)].join();if(key!==signature){signature=key;if(tab===0||tab===2||tab===3){const y=main.scrollTop;show(tab,false,true);main.scrollTop=y}}});
 ['playing','pause','seeked','loadedmetadata','durationchange','timeupdate','loadstart'].forEach(e=>audio.addEventListener(e,update));
 show(0);update();
}
window.openRiffLink=async play=>{
 const id=location.hash.match(/^#riff=([A-Za-z0-9_-]{12})$/)?.[1];
 if(!id)return;
 const d=document.createElement('dialog');
 d.style.cssText='background:#18181c;color:white;padding:22px;border:1px solid rgba(255,255,255,.1);border-radius:24px;width:min(86vw,420px);max-height:75vh;overflow:auto';
 function add(tag,text,click){
   const el=document.createElement(tag);el.textContent=text;
   if(click){el.onclick=click;el.style.cssText='display:block;width:100%;padding:13px 14px;text-align:left;background:#202020;color:white;border:1px solid rgba(255,255,255,.08);border-radius:14px;margin:6px 0;cursor:pointer;font-weight:600'}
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
