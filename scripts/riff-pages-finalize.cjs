const fs=require('fs'), base='dist/riff-pages/';
function edit(file,fn){let p=base+file;fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8').replaceAll('\r\n','\n')))}
edit('mobile-web.js',s=>s.replace(/  function keepFull[^]*?(?=  var audio)/,''))
edit('riff-web-bridge.js',s=>s.replace('  async function accessToken() {','  var refreshing; async function accessToken(){return refreshing || (refreshing=renew().finally(()=>{refreshing=null}))} async function renew(){')
.replace("credentials: 'omit' }","credentials: 'omit', signal: options.signal || AbortSignal.timeout(12000) }")
.replace("if (!res.ok) throw", "if(res.status===401 && url==='/auth/v1/user') saveSession(null); if (!res.ok) throw")
.replace("return originalFetch(target, init);", [
"if(!init.signal) init.signal=AbortSignal.timeout(30000);",
"var response=await originalFetch(target, init);",
"if(url.pathname!=='/api/stream-info'||!response.ok)return response;",
"var data=await response.json();",
"for(const k of ['streamUrl','proxyUrl'])if(data[k])data[k]=new URL(data[k],API_ORIGIN).href;",
"return new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}});"
].join('\n')))
edit('app.js',s=>s
.replace(/function initRiffDiskStorageDaemon\(\) \{[^]*?\n\}\)\(\);/,'function initRiffDiskStorageDaemon() {})();')
.replace('...(window.__RIFF_STORAGE_MAP__ || {}), devsize_favorites:', 'devsize_history: state.history, devsize_favorites:')
.replace("audioEngine.init(el.nativeAudio);", "if (!(window.AudioContext||window.webkitAudioContext) || /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform==='MacIntel' && navigator.maxTouchPoints>1) return; audioEngine.init(el.nativeAudio);")
.replaceAll("window.Hls && Hls.isSupported()", "window.Hls && Hls.isSupported() && !el.nativeAudio.canPlayType('application/vnd.apple.mpegurl')")
.replace("preloadedUrl.includes('.m3u8')", "(/\\.m3u8|audio-proxy\\/hls/.test(preloadedUrl))")
.replaceAll("parseInt(localStorage.getItem('riff_crossfade') || '0', 10)", '0')
.replace("queue: (state.queue || []).slice(0, 40)", "queue: state.queue || []")
.replace("track: state.currentTrack,\n        currentTime:", "track: state.currentTrack,\n        currentTime: state._pendingResumeTime ||")
.replace("queueIndex: state.queueIndex\n      }));", "queueIndex: state.queueIndex\n      }, (key,value)=>key.startsWith('_preloaded') ? undefined : value));")
.replaceAll('navigator.mediaSession.setActionHandler(', 'bindAction(')
.replace("const MEDIA_GROUP =", "const bindAction=(name,fn)=>{try{navigator.mediaSession.setActionHandler(name,fn)}catch{}}; const MEDIA_GROUP =")
.replace('if (!state.isPlaying) playSmooth();', 'if (!state.isPlaying) togglePlayPause();')
.replace('      code.focus();', '      if (innerWidth>760) code.focus();')
.replace('      gate.remove();', '      gate.remove(); window.riffMobile?.(state, {playTrack,playNext,playPrev,togglePlayPause,toggleFavoriteTrack,getTrackThumbUrl,openSettingsModal,isSameTrack,fetchPersonalVibe,switchView});')
.replace('  async function loadHomePage(isRefresh = false) {', '  async function loadHomePage(isRefresh = false) { if (!window.__riffMusicReady) return false;')
.replace(/if \(uniqueTracks.length < 5\) \{\s*try \{\s*const hotRes[^]*?(?=if \(uniqueTracks.length === 0\))/, '')
.replace('.then((synced) => window.__riffApplySharedMusic?.(synced))', '.then((synced) => {window.__riffApplySharedMusic?.(synced); window.__riffMusicReady=true; window.dispatchEvent(new Event("riff-library")); if (state.history?.length || state.favorites?.length) fetchPersonalVibe(true);})')
.replace("      window.__riffAccountProfile = profile;", [
"const prior = localStorage.getItem('riff_web_owner');",
"localStorage.setItem('riff_web_owner',profile.id);",
"if(prior && prior!==profile.id){for(const k of EXCLUDED_PERSONAL_KEYS)localStorage.removeItem(k);location.reload();return false;}",
"window.__riffAccountProfile = profile;"
].join('\n')))
edit('index.html',s=>s.replaceAll('<link rel="stylesheet" href="https://fonts.googleapis.com','<link rel="stylesheet" media="print" onload="this.media=\'all\'" href="https://fonts.googleapis.com')
.replace('</head>',"<script>if(!AbortSignal.timeout)AbortSignal.timeout=ms=>{let c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal};if(navigator.serviceWorker?.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(document.querySelector('audio')?.paused!==false)location.reload()},{once:true})</script></head>"))
for(const ext of ['js','css'])edit('mobile-web.'+ext,s=>s+'\n'+fs.readFileSync('scripts/riff-handset.'+ext,'utf8'))
edit('app.js',s=>s.replace(/async function renderTrending\(\) \{[^]*?(?=  function renderTrendingCards)/, 
"async function renderTrending(){const sec=document.getElementById('sp-trend-sec'),row=document.getElementById('sp-trend');if(!sec||!row)return;const tracks=state.vibeTracks?.length?state.vibeTracks:state.history?.length?state.history:state.favorites||[];sec.hidden=!tracks.length;if(tracks.length)renderTrendingCards(row,tracks.slice(0,18));}\n")
.replace(".catch((error) => console.warn('[Riff account] background sync failed:', error?.message || error));",".catch(()=>{window.__riffMusicReady='error';});")
.replace('window.__riffApplySharedMusic?.(result);','window.__riffApplySharedMusic?.(result);window.__riffMusicReady=true;'))
edit('index.html',s=>s.replace(/(src|href)="(?:\.\/)?(app\.js|riff-web-bridge\.js|mobile-web\.js|mobile-web\.css)"/g,'$1="./$2?v=1215a"'))
edit('app.js',s=>s.replace('checkToolsStatus(true);','checkToolsStatus(false);')
.replace('await HomeCache.init();',"if (!localStorage.riff_web_owner) { localStorage.removeItem('riff_my_wave_cache');localStorage.removeItem('riff_daily_mixes'); } await HomeCache.init(); if (!localStorage.riff_web_owner && HomeCache.store) { delete HomeCache.store.home_vibe; delete HomeCache.store.daily_mixes; }")
.replace('const cachedVibe = !forceRefresh', 'if(!window.__riffMusicReady || !(state.history?.length||state.favorites?.length))return false; const cachedVibe = !forceRefresh'))
edit('app.js',s=>s.replace(/async function checkToolsStatus\(promptUser = false\) \{[^]*?(?=  const toolsModal =)/,"async function checkToolsStatus() {}\n"))
const hash=require('crypto').createHash('sha256')
for(const f of fs.readdirSync(base))if(fs.statSync(base+f).isFile())hash.update(fs.readFileSync(base+f))
edit('sw.js',s=>s.split("self.addEventListener('fetch'")[0].replace('shell-v4','shell-'+hash.digest('hex').slice(0,12)).replace('cache.addAll(SHELL)',"cache.addAll(SHELL.map(p=>new Request(p,{cache:'reload'})))")+
"self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||!u.href.startsWith(self.registration.scope)||u.pathname.endsWith('/oauth-callback.html'))return;const key=r.mode==='navigate'?'./index.html':r;e.respondWith(caches.open(CACHE).then(async c=>await c.match(key,{ignoreSearch:true})||fetch(r)));});")
