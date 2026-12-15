window.riffMobile=function(s,p){
 if(document.getElementById('handset'))return;
 const audio=document.getElementById('native-audio'),root=document.createElement('section');
 root.id='handset';
 root.innerHTML=`<header id="rmTopbar"><button id="rmGear" aria-label="Профиль"><img src="./assets/icon.png" alt=""></button><strong>Riff <svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 0v24M0 12h24M6 1.6l12 20.8M1.6 6l20.8 12M1.6 18L22.4 6M6 22.4l12-20.8"/></svg> Музыка</strong><div><button id="rmFor">Для вас</button><button id="rmTop">Тренды</button></div><button id="rmFind" aria-label="Поиск"></button></header>
 <main><h1></h1><form hidden><input type="search" placeholder="Трек или исполнитель" required maxlength="120"><button>Найти</button></form><section id="rmRows"></section></main>
 <div id="rmBar" hidden><button id="rmOpen"><img alt=""><span></span></button><button id="rmMiniLike" aria-label="Мне нравится"></button><button data-action="play" aria-label="Воспроизведение"></button></div>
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
 function artwork(img,t){
   const sources=[cover(t)];
   if(/^[\w-]{11}$/.test(t.id))sources.push('https://i.ytimg.com/vi/'+t.id+'/hqdefault.jpg');
   sources.push('./assets/icon.png');
   const queue=[...new Set(sources)];
   img.referrerPolicy='no-referrer';
   img.onerror=()=>{if(queue.length)img.src=queue.shift()};
   img.src=queue.shift();
 }
 function item(tag,text,parent=list){let n=document.createElement(tag);n.textContent=text;parent.appendChild(n);return n}
 function button(text,fn){let b=item('button',text);b.onclick=fn;return b}
 function tracks(rows,context){
   const q=(rows||[]).filter(Boolean).map(t=>({...t,platform:t.platform||t.source||'ytmusic',url:t.url||t.uri||'',thumbnail:cover(t)}));
   q.forEach((t,i)=>{
     const b=button('',()=>{p.playTrack(t,q,i,context);bar.hidden=false});
     b.className='rmRow';let img=item('img','',b);img.loading='lazy';img.alt='';artwork(img,t);
     let name=item('span',label(t),b);item('small',t.artist||'',name);item('i','▶',b);
   });return q.length
 }
 async function get(path){
   const r=await fetch('http://127.0.0.1:38472/api/'+path,{signal:AbortSignal.timeout(16000)});
   if(!r.ok)throw Error();return (await r.json()).tracks||[];
 }
 const icons={
  music:'M9 17V5l12-3v12M9 8l12-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 14a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  heart:'M12 20.5 3.6 12A5.8 5.8 0 0 1 12 4.6 5.8 5.8 0 0 1 20.4 12Z',
  user:'M17 7A5 5 0 1 1 7 7a5 5 0 1 1 10 0M3 22c0-10 18-10 18 0',
  play:'M6 3v18L21 12Z',pause:'M5 4h4v16H5ZM15 4h4v16h-4Z',
  clock:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 6v6l4 2',
  adjust:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
 };
 const svg=k=>'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'"><path d="'+icons[k]+'"/></svg>';
 const names=tabs.map(b=>b.textContent);
 tabs.forEach((b,i)=>{b.setAttribute('aria-label',names[i]);b.innerHTML=svg(['music','search','heart','user'][i])});
 $('#rmFind').innerHTML=svg('search');$('#rmFind').onclick=()=>show(1);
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
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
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
   const fav=s.favorites||[],recent=s.history||[],wave=s.vibeTracks||[];
   const groups=[wave.length?wave:fav.length?fav:recent,fav,recent];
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
   start.onclick=async()=>{
     if(s.myWaveActive&&s.currentTrack&&s.handsetMode===mode){p.togglePlayPause();return}
     if(!groups[mode].length){show(window.__riffMusicReady==='error'?3:1);return}
     const queue=groups[mode].slice();
     s.handsetMode=mode;s.myWaveActive=true;
     await p.playTrack(queue[0],queue,0);update()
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
       b.onclick=()=>{s.myWaveActive=false;p.playTrack(q[0],q,0,'playlist')};
     }
   };
   if(!pools[filter].length)filter=0;
   ['Топ','Артисты','Недавние'].forEach((name,i)=>{
     if(!pools[i].length)return;
     const b=item('button',name,mix);b.classList.toggle('selected',i===filter);
     b.onclick=()=>{filter=i;mix.querySelectorAll('button').forEach(n=>n.classList.toggle('selected',n===b));refresh()}
   });
   if(groups[0].length){refresh();item('h2','Для вас');tracks(groups[0].slice(0,15),'playlist')}
   else {mix.hidden=true;ribbon.hidden=true}
   button('Тренды  ›',()=>show(5));update()
 }
 async function show(n){
   cancelAnimationFrame(frame);
   root.classList.toggle('home',n===0);root.classList.toggle('charts',n===5);root.classList.remove('scrolled');
   $('h1').hidden=n===0;
   tab=n;let id=++serial;list.replaceChildren();$('main').scrollTop=0;$('form').hidden=n!==1;
   tabs.forEach((b,i)=>b.classList.toggle('selected',n===i));$('h1').textContent=names[n]||'Очередь';
   if(n===0)home();
   else if(n===5){$('h1').textContent='Тренды';item('p','Загрузка…');try{let rows=await get('top-chart?country=ru');if(id===serial){list.replaceChildren();if(!tracks(rows,'chart'))item('p','Чарт пока пуст')}}catch{if(id===serial)list.textContent='Чарт сейчас недоступен'}}
   else if(n===6)return;
   else if(n===1){
     const query=$('input').value.trim();if(!query){$('input').focus();return}
     item('p','Ищем…');try{const rows=await get('search?platform=ytmusic&limit=30&q='+encodeURIComponent(query));if(id!==serial)return;list.replaceChildren();if(!tracks(rows,'search'))item('p','Ничего не найдено')}catch{if(id===serial)list.textContent='Поиск недоступен. Нажми «Найти» ещё раз.'}
   }else if(n===2){
     for(const pl of s.playlists||[])button(pl.name,()=>openList(pl.name,pl.tracks,'playlist'));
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
   let t=s.currentTrack;bar.hidden=!t;
   const glyph=s.isPlaying?'pause':'play',waveIcon=$('#rmStart i');
   if(waveIcon){const k=s.myWaveActive&&s.handsetMode===mode?glyph:'play';if(waveIcon.dataset.k!==k){waveIcon.dataset.k=k;waveIcon.innerHTML=svg(k)}}if(!t){cur=null;return}
   if(t!==cur){cur=t;artwork($('#rmOpen img'),t);artwork($('#rmArt'),t);$('#rmOpen span').textContent=$('#rmMeta h2').textContent=label(t);item('small',t.artist,$('#rmOpen span'));$('#rmMeta small').textContent=t.artist}
   root.querySelectorAll('[data-action=play]').forEach(b=>{const v=s.isLoadingTrack?'loading':glyph;if(b.dataset.icon!==v){b.dataset.icon=v;b.innerHTML=v==='loading'?'…':svg(v)}});
   const liked=s.favorites.some(f=>p.isSameTrack(f,t));$('#rmMiniLike').setAttribute('aria-pressed',String(liked));
   bar.style.setProperty('--progress',Math.min(100,100*(audio.currentTime||0)/(audio.duration||+t.duration||Infinity))+'%');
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
 setInterval(()=>{if(document.hidden||root.hidden||!root.offsetWidth)return;update();let key=[s.vibeTracks?.[0]?.id,s.vibeTracks.length,s.favorites.length,s.history.length,window.__riffMusicReady].join();if(key!==signature){signature=key;if(tab===0||tab===2){const y=main.scrollTop;show(tab);main.scrollTop=y}}},600);
 ['playing','pause','seeked','loadedmetadata'].forEach(e=>audio.addEventListener(e,update));
 show(0);update();
}
