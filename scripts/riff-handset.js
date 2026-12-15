window.riffMobile=function(s,p){
 if(document.getElementById('handset'))return;
 const audio=document.getElementById('native-audio'),root=document.createElement('section');
 root.id='handset';
 root.innerHTML=`<header><img src="./assets/icon.png" alt="">Riff <button id="rmGear" aria-label="Настройки">⚙</button></header>
 <main><h1></h1><form hidden><input type="search" placeholder="Трек или исполнитель" required maxlength="120"><button>Найти</button></form><section id="rmRows"></section></main>
 <div id="rmBar" hidden><button id="rmOpen"><img alt=""><span></span></button><button data-action="play"></button><button data-action="next">⏭</button></div>
 <nav><button>Главная</button><button>Поиск</button><button>Медиатека</button><button>Профиль</button></nav>
 <section id="rmFull" hidden><header><button id="rmClose" aria-label="Свернуть">⌄</button>Сейчас играет<button id="rmQueue" aria-label="Очередь">☷</button></header>
 <img id="rmArt" alt=""><div id="rmLyrics" hidden></div><div id="rmMeta"><button id="rmHeart">♡</button><h2></h2><small></small></div>
 <input type="range" aria-label="Перемотка" min="0" step=".1" value="0"><small id="rmTime"></small>
 <div class="rmControls"><button data-action="prev">⏮</button><button data-action="play"></button><button data-action="next">⏭</button></div><div class="rmControls"><button id="rmText">Текст песни</button><button id="rmRepeat" aria-label="Повторять трек">↻</button></div></section>`;
 document.body.appendChild(root);
 const $=sel=>root.querySelector(sel),bar=$('#rmBar'),full=$('#rmFull'),list=$('#rmRows'),lyrics=$('#rmLyrics'),seek=$('input[type=range]');
 const tabs=[...root.querySelectorAll('nav button')];
 let tab=0,serial=0,cur,lines,active,drag=false,signature='';
 const label=t=>t.title||t.name||'Без названия';
 const cover=t=>p.getTrackThumbUrl(t)||t.artwork||'./assets/icon.png';
 function item(tag,text,parent=list){let n=document.createElement(tag);n.textContent=text;parent.appendChild(n);return n}
 function button(text,fn){let b=item('button',text);b.onclick=fn;return b}
 function tracks(rows,context){
   const q=(rows||[]).filter(Boolean).map(t=>({...t,platform:t.platform||t.source||'ytmusic',url:t.url||t.uri||'',thumbnail:cover(t)}));
   q.forEach((t,i)=>{
     const b=button('',()=>{p.playTrack(t,q,i,context);bar.hidden=false});
     b.className='rmRow';let img=item('img','',b);img.loading='lazy';img.alt='';img.src=t.thumbnail;
     let name=item('span',label(t),b);item('small',t.artist||'',name);item('i','▶',b);
   });return q.length
 }
 async function get(path){
   const r=await fetch('http://127.0.0.1:38472/api/'+path,{signal:AbortSignal.timeout(16000)});
   if(!r.ok)throw Error();return (await r.json()).tracks||[];
 }
 async function show(n){
   tab=n;let id=++serial;list.replaceChildren();$('main').scrollTop=0;$('form').hidden=n!==1;
   tabs.forEach((b,i)=>b.classList.toggle('selected',n===i));$('h1').textContent=tabs[n]?.textContent||'Очередь';
   if(n===0){
     const wave=button('▶   Моя волна',async()=>{
       if(!s.vibeTracks.length){wave.textContent='Подбираем музыку…';await p.fetchPersonalVibe(true).catch(()=>{});}
       if(s.vibeTracks.length){s.myWaveActive=true;p.playTrack(s.vibeTracks[0],s.vibeTracks,0);wave.textContent='▶   Моя волна'}
       else wave.textContent='Нет подборки · Повторить'
     });wave.className='rmWave';
     item('h2','Для тебя');
     if(!tracks((s.vibeTracks.length?s.vibeTracks:s.favorites?.length?s.favorites:s.history||[]).slice(0,15),'playlist'))item('p',window.__riffMusicReady==='error'?'Не удалось загрузить медиатеку. Повтори синхронизацию в профиле.':window.__riffMusicReady?'Добавь любимые треки, чтобы настроить волну.':'Подключаем медиатеку…');
     if(s.history?.length){item('h2','Недавно слушали');tracks(s.history.slice(0,10),'history')}
     button('Чарт треков',async()=>{try{const rows=await get('top-chart?country=ru');if(id===serial){list.replaceChildren();$('h1').textContent='Чарт треков';tracks(rows,'chart')}}catch{if(id===serial)item('p','Чарт сейчас недоступен')}});
   }else if(n===1){
     const query=$('input').value.trim();if(!query){$('input').focus();return}
     item('p','Ищем…');try{const rows=await get('search?platform=ytmusic&limit=30&q='+encodeURIComponent(query));if(id!==serial)return;list.replaceChildren();if(!tracks(rows,'search'))item('p','Ничего не найдено')}catch{if(id===serial)list.textContent='Поиск недоступен. Нажми «Найти» ещё раз.'}
   }else if(n===2){
     for(const pl of s.playlists||[])button(pl.name,()=>{list.replaceChildren();$('h1').textContent=pl.name;tracks(pl.tracks,'playlist')});
     item('h2','Любимые треки');if(!tracks(s.favorites,'favorites'))item('p','Здесь появятся треки, отмеченные сердцем.')
   }else if(n===3){
     item('h2',window.__riffAccountProfile.name);button('Настройки',()=>p.openSettingsModal('account'));
     button('Открыть полный интерфейс',()=>{root.hidden=true;back.hidden=false});
     button('Синхронизировать',async()=>{try{window.__riffApplySharedMusic(await electronAPI.cloudSyncFavorites(await window.__riffMusicSnapshot()));window.__riffMusicReady=true;show(0)}catch{item('p','Не удалось синхронизировать. Проверь подключение.')}})
   }else tracks(s.queue,'queue')
 }
 const back=document.createElement('button');back.id='rmBack';back.hidden=true;back.textContent='↩ Мобильный вид';back.onclick=()=>{root.hidden=false;back.hidden=true};document.body.appendChild(back);
 tabs.forEach((b,i)=>b.onclick=()=>show(i));$('form').onsubmit=e=>{e.preventDefault();show(1)};
 $('#rmGear').onclick=()=>show(3);$('#rmOpen').onclick=()=>{full.hidden=false;update()};$('#rmClose').onclick=()=>full.hidden=true;
 $('#rmQueue').onclick=()=>{full.hidden=true;show(4)};
 $('#rmText').onclick=()=>{$('#rmArt').hidden=!$('#rmArt').hidden;lyrics.hidden=!lyrics.hidden;$('#rmText').textContent=lyrics.hidden?'Текст песни':'Обложка';active=-2;update()};
 $('#rmRepeat').onclick=()=>{window.toggleRepeat();update()};
 $('#rmHeart').onclick=()=>{p.toggleFavoriteTrack(s.currentTrack);update();if(tab===2)show(2)};
 root.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>({play:p.togglePlayPause,next:p.playNext,prev:p.playPrev}[b.dataset.action])());
 const time=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
 seek.oninput=()=>drag=true;seek.onchange=()=>{audio.currentTime=+seek.value;drag=false};
 function update(){
   let t=s.currentTrack;bar.hidden=!t;if(!t)return;
   if(t!==cur){cur=t;$('#rmOpen img').src=$('#rmArt').src=cover(t);$('#rmOpen span').textContent=$('#rmMeta h2').textContent=label(t);item('small',t.artist,$('#rmOpen span'));$('#rmMeta small').textContent=t.artist}
   root.querySelectorAll('[data-action=play]').forEach(b=>{const v=s.isLoadingTrack?'…':s.isPlaying?'Ⅱ':'▶';if(b.textContent!==v)b.textContent=v});
   if(full.hidden)return;
   $('#rmRepeat').classList.toggle('selected',s.isRepeat);
   $('#rmRepeat').setAttribute('aria-pressed',String(s.isRepeat));
   $('#rmHeart').textContent=s.favorites.some(f=>p.isSameTrack(f,t))?'♥':'♡';
   let dur=Number.isFinite(audio.duration)?audio.duration:+t.duration||0,pos=s._pendingResumeTime||audio.currentTime||0;
   if(!drag){seek.max=dur;seek.value=pos}$('#rmTime').textContent=time(pos)+'   /   '+time(dur);
   if(!lyrics.hidden){
     if(lines!==s.syncedLyrics||!lyrics.childNodes.length){lines=s.syncedLyrics;lyrics.replaceChildren();active=-2;for(let l of lines||[])item('p',l.text,lyrics);if(!lines?.length)lyrics.textContent='Текст пока недоступен'}
     let i=(lines||[]).reduce((a,l,j)=>l.time>=0&&l.time<=pos?j:a,-1);if(i!==active){lyrics.children[active]?.classList.remove('selected');active=i;let target=lyrics.children[i];if(target){target.classList.add('selected');lyrics.scrollTop=target.offsetTop-lyrics.clientHeight*.4}}
   }
 }
 setInterval(()=>{if(document.hidden||root.hidden||!root.offsetWidth)return;update();let key=[s.vibeTracks?.[0]?.id,s.vibeTracks.length,s.favorites.length,s.history.length,window.__riffMusicReady].join();if(key!==signature){signature=key;if(tab===0||tab===2)show(tab)}},600);
 ['playing','pause','seeked','loadedmetadata'].forEach(e=>audio.addEventListener(e,update));
 show(0);update();
}
