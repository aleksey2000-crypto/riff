const fs=require('fs'), base='dist/riff-pages/';
function edit(file,fn){let p=base+file;fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8').replaceAll('\r\n','\n')))}
edit('app.js',s=>s.replaceAll("localStorage.getItem('riff_library_enabled') !== '0' ? 'rifflibrary' : state.platform", "'ytmusic'"))
edit('mobile-web.js',s=>s.replace(/  function keepFull[^]*?(?=  var audio)/,''))
edit('riff-web-bridge.js',s=>s.replace('  async function accessToken() {','  var refreshing; async function accessToken(){return refreshing || (refreshing=renew().finally(()=>{refreshing=null}))} async function renew(){')
.replace("credentials: 'omit' }","credentials: 'omit', signal: options.signal || AbortSignal.timeout(12000) }")
.replace("if (!res.ok) throw", "if(res.status===401 && url==='/auth/v1/user') saveSession(null); if (!res.ok) throw")
.replace("return originalFetch(target, init);", [
"if(!init.signal) init.signal=AbortSignal.timeout(30000);",
"var response=await originalFetch(target, init);",
"if(response.status===402){notifySubscriptionRequired(await response.clone().json().catch(function(){return {};}));return response;}",
"if(url.pathname!=='/api/stream-info'||!response.ok)return response;",
"var data=await response.json();",
"for(const k of ['streamUrl','proxyUrl','firstSegUrl'])if(data[k])data[k]=new URL(data[k],API_ORIGIN).href;",
"return new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}});"
].join('\n')))
edit('app.js',s=>s
.replace(/function initRiffDiskStorageDaemon\(\) \{[^]*?\n\}\)\(\);/,'function initRiffDiskStorageDaemon() {})();')
.replace('...(window.__RIFF_STORAGE_MAP__ || {}), devsize_favorites:', 'devsize_history: state.history, devsize_favorites:')
.replace("audioEngine.init(el.nativeAudio);", "if (!(window.AudioContext||window.webkitAudioContext) || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || navigator.platform==='MacIntel' && navigator.maxTouchPoints>1) return; audioEngine.init(el.nativeAudio);")
.replaceAll("window.Hls && Hls.isSupported()", "window.Hls && Hls.isSupported() && (!el.nativeAudio.canPlayType('application/vnd.apple.mpegurl') || /Android/i.test(navigator.userAgent))")
.replace("preloadedUrl.includes('.m3u8')", "(/\\.m3u8|audio-proxy\\/hls/.test(preloadedUrl))")
.replaceAll("parseInt(localStorage.getItem('riff_crossfade') || '0', 10)", '0')
.replace("queue: (state.queue || []).slice(0, 40)", "queue: state.queue || []")
.replace("track: state.currentTrack,\n        currentTime:", "track: state.currentTrack,\n        currentTime: state._pendingResumeTime ||")
.replace("queueIndex: state.queueIndex\n      }));", "queueIndex: state.queueIndex\n      }, (key,value)=>key.startsWith('_preloaded') ? undefined : value));")
.replaceAll('navigator.mediaSession.setActionHandler(', 'bindAction(')
.replace("const MEDIA_GROUP =", "const bindAction=(name,fn)=>{try{navigator.mediaSession.setActionHandler(name,fn)}catch{}}; const MEDIA_GROUP =")
.replace('if (!state.isPlaying) playSmooth();', 'if (!state.isPlaying) togglePlayPause();')
.replace('      code.focus();', '      if (innerWidth>760) code.focus();')
.replace('      gate.remove();', '      gate.remove(); const _hadLocalTaste = Boolean(state.history?.length || state.favorites?.length); window.__riffHadLocalTaste = _hadLocalTaste; if (_hadLocalTaste) { window.__riffMusicReady = true; window.dispatchEvent(new Event("riff-library")); } window.openRiffLink?.(playTrack); window.riffMobile?.(state, {playTrack,playNext,playPrev,togglePlayPause,toggleFavoriteTrack,toggleBlockTrack,isTrackBlocked,toggleBlockArtist,isArtistBlocked,collectDislikeTracks,refreshDevices,switchDevice,getTrackThumbUrl,openSettingsModal,isSameTrack,fetchPersonalVibe,switchView,recordSearchTaste,rememberStartedWaveKeys,startTrackWaveRadio,createPlaylist,mergeLocalFiles,matchSpotifyTracks,renderPlaylistsList}); if (_hadLocalTaste) { renderTrending(); fetchPersonalVibe(Boolean(window.__riffNeedFreshTabWave !== false)); }')
.replace('  async function loadHomePage(isRefresh = false) {', '  async function loadHomePage(isRefresh = false) { if (!window.__riffMusicReady) return false;')
.replace(/if \(uniqueTracks.length < 5\) \{\s*try \{\s*const hotRes[^]*?(?=if \(uniqueTracks.length === 0\))/, '')
.replace('      Promise.resolve().then(() => window.__riffMusicSnapshot?.() || window.__RIFF_STORAGE_MAP__ || {}).then(snapshot => window.electronAPI.cloudSyncFavorites(snapshot))', '      window.__riffSyncPromise = Promise.resolve().then(() => window.__riffMusicSnapshot?.() || window.__RIFF_STORAGE_MAP__ || {}).then(snapshot => window.electronAPI.cloudSyncFavorites(snapshot))')
.replace('.then((synced) => window.__riffApplySharedMusic?.(synced))', '.then((synced) => {window.__riffApplySharedMusic?.(synced); window.__riffMusicReady=true; window.dispatchEvent(new Event("riff-library")); if ((!window.__riffHadLocalTaste || !(state.vibeTracks && state.vibeTracks.length)) && (state.history?.length || state.favorites?.length)) fetchPersonalVibe(true);})')
.replace("      window.__riffAccountProfile = profile;", [
"const prior = localStorage.getItem('riff_web_owner');",
"localStorage.setItem('riff_web_owner',profile.id);",
"if(prior && prior!==profile.id){for(const k of EXCLUDED_PERSONAL_KEYS)localStorage.removeItem(k);location.reload();return false;}",
"window.__riffAccountProfile = profile;"
].join('\n')))
edit('index.html',s=>s.replaceAll('<link rel="stylesheet" href="https://fonts.googleapis.com','<link rel="stylesheet" media="print" onload="this.media=\'all\'" href="https://fonts.googleapis.com')
.replace('</head>','<script>if(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||""))document.documentElement.classList.add("riff-mobile-start")</script><style>html.riff-web.riff-mobile-start :is(#playbar,.sidebar,.app-layout,.top-nav){display:none!important}@media(max-width:760px){html.riff-web :is(#playbar,.sidebar,.app-layout,.top-nav){display:none!important}}</style></head>')
.replace('</head>',"<script>if(!AbortSignal.timeout)AbortSignal.timeout=ms=>{let c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal}</script></head>"))
for(const ext of ['js','css'])edit('mobile-web.'+ext,s=>s+'\n'+fs.readFileSync('scripts/riff-handset.'+ext,'utf8'))
edit('app.js',s=>s.replace(/async function renderTrending\(\) \{[^]*?(?=  function renderTrendingCards)/, 
"async function renderTrending(){const sec=document.getElementById('sp-trend-sec'),row=document.getElementById('sp-trend');if(!sec||!row)return;const tracks=state.vibeTracks?.length?state.vibeTracks:state.history?.length?state.history:state.favorites||[];sec.hidden=!tracks.length;if(tracks.length)renderTrendingCards(row,tracks.slice(0,18));}\n")
.replace(".catch((error) => console.warn('[Riff account] background sync failed:', error?.message || error));",".catch(()=>{ if (!(state.history?.length || state.favorites?.length)) window.__riffMusicReady='error'; });")
.replace('window.__riffApplySharedMusic?.(result);','window.__riffApplySharedMusic?.(result);window.__riffMusicReady=true;'))
edit('index.html',s=>s.replace(/(src|href)="(?:\.\/)?(app\.js|riff-web-bridge\.js|mobile-web\.js|mobile-web\.css)(?:\?v=[^"]+)?"/g,'$1="./$2?v=1219share1"'))
edit('app.js',s=>s.replace('checkToolsStatus(true);','checkToolsStatus(false);')
.replace('await HomeCache.init();',"if (!localStorage.riff_web_owner) { localStorage.removeItem('riff_my_wave_cache');localStorage.removeItem('riff_daily_mixes'); } await HomeCache.init(); if (!localStorage.riff_web_owner && HomeCache.store) { delete HomeCache.store.home_vibe; delete HomeCache.store.daily_mixes; } try { window.__riffNeedFreshTabWave = navigator.onLine !== false; const rolling = safeJson('riff_web_seen_waves_v1', []); const freshRolling = Array.isArray(rolling) ? rolling.filter(x => x && (!x.ts || Date.now() - Number(x.ts) < 12 * 3600 * 1000)).slice(0, 50) : []; const prevW = safeJson('riff_my_wave_cache', null)?.tracks || HomeCache.store?.home_vibe?.value || []; const combined = [...(Array.isArray(prevW) ? prevW.slice(0, 24) : []), ...freshRolling].slice(0, 50); if (combined.length) window.__riffPrevWaveAvoid = combined; if (navigator.onLine !== false) { if (HomeCache.store) delete HomeCache.store.home_vibe; localStorage.removeItem('riff_my_wave_cache'); } } catch (_) {}")
.replace('const cachedVibe = !forceRefresh', 'if (!(state.history?.length||state.favorites?.length) || (window.__riffMusicReady!==true && !localStorage.riff_web_owner)) return false; if (window.__riffNeedFreshTabWave && navigator.onLine !== false) forceRefresh = true; const cachedVibe = !forceRefresh'))
edit('app.js',s=>s.replace(/async function checkToolsStatus\(promptUser = false\) \{[^]*?(?=  const toolsModal =)/,"async function checkToolsStatus() {}\n"))
edit('app.js',s=>s
.replace('  async function playTrack(track,',()=>['riff-player-clock','riff-youtube'].map(n=>fs.readFileSync('scripts/'+n+'.js','utf8')).join('\n')+'\n  async function playTrack(track,')
.replace('    state.loadToken++;','    closeTvYT();tvSongId="";state.loadToken++;')
.replace('      if (!data || !data.success || !data.streamUrl) {', "      tvSongId=data?.resolvedId||resolvedId; if(data?.player==='youtube'&&startTvYT(tvSongId,currentToken))return; if (!data || !data.success || !data.streamUrl) {")
.replace("function togglePlayPause() {","function togglePlayPause() {if(tvYT)return toggleTvYT();")
.replace("el.nativeAudio.addEventListener('pause', () => {","el.nativeAudio.addEventListener('pause', () => {if(tvYT)return;")
.replace("el.nativeAudio.addEventListener('error', () => {","el.nativeAudio.addEventListener('error', () => {if(tvYT)return;if(el.nativeAudio.getAttribute('src')&&state.currentTrack?.platform?.startsWith('yt')&&startTvYT(tvSongId,state.loadToken))return;")
.replace("if (d && d.success && d.streamUrl) {","if(d?.player==='youtube'&&startTvYT(d.resolvedId,myToken))return; if (d && d.success && d.streamUrl) {"))
edit('riff-web-bridge.js',s=>s.replace("var target = PREFIX + '/engine'", "var target = PREFIX + '/engine'")
.replace("init.credentials = 'omit';", [
"init.credentials = 'omit';",
"if(url.pathname==='/api/vibe'||url.pathname==='/api/search'||url.pathname==='/api/track-radio'||(url.pathname==='/api/stream-info'&&url.searchParams.get('forceYtDlp')!=='1'&&['','ytmusic','youtube','ytmix'].includes((url.searchParams.get('platform')||'').toLowerCase()))){",
"var edgeTok='';try{edgeTok=await fetchEdgeToken(false);}catch(tokErr){return new Response(JSON.stringify({code:'SUBSCRIPTION_REQUIRED',error:(tokErr&&tokErr.message)||'Подписка Riff не активна.'}),{status:402,headers:{'Content-Type':'application/json'}});}",
"try{",
"var edgeHeaders=new Headers();",
"edgeHeaders.set('Authorization','Bearer '+edgeTok);",
"if(url.pathname==='/api/stream-info' && (/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1))){url.searchParams.set('nativeHls','1');url.searchParams.set('seg0','0');}",
"if(init.headers&&init.headers.get&&init.headers.get('Content-Type'))edgeHeaders.set('Content-Type',init.headers.get('Content-Type'));",
"if(url.pathname==='/api/stream-info'&&!/[?&]seg0=/.test(url.search)&&window.Hls&&Hls.isSupported()&&(!document.createElement('audio').canPlayType('application/vnd.apple.mpegurl')||/Android/i.test(navigator.userAgent))){url.searchParams.set('seg0','1');}" +
"var edgeRes=await originalFetch('https://riff-music-edge.alekseyrazdobreev2000.workers.dev'+url.pathname+url.search,{method:init.method||'GET',headers:edgeHeaders,body:init.body,cache:'no-store',credentials:'omit',signal:init.signal||AbortSignal.timeout(url.pathname==='/api/stream-info'?9500:12000)});",
"if(edgeRes&&edgeRes.status===401){try{edgeTok=await fetchEdgeToken(true);edgeHeaders.set('Authorization','Bearer '+edgeTok);edgeRes=await originalFetch('https://riff-music-edge.alekseyrazdobreev2000.workers.dev'+url.pathname+url.search,{method:init.method||'GET',headers:edgeHeaders,body:init.body,cache:'no-store',credentials:'omit',signal:init.signal||AbortSignal.timeout(url.pathname==='/api/stream-info'?9500:12000)});}catch(e2){return new Response(JSON.stringify({code:'SUBSCRIPTION_REQUIRED',error:(e2&&e2.message)||'Подписка Riff не активна.'}),{status:402,headers:{'Content-Type':'application/json'}});}}",
"if(edgeRes&&edgeRes.status===402){notifySubscriptionRequired(await edgeRes.clone().json().catch(function(){return {};}));return edgeRes;}",
"if(edgeRes&&edgeRes.ok)return edgeRes;",
"if(edgeRes.status===502 && url.pathname==='/api/stream-info' && url.searchParams.get('nativeHls')==='1' && !url.searchParams.has('bust') && !init.signal?.aborted){",
"  url.searchParams.set('bust',String(Date.now()));",
"  var retryController=new AbortController();",
"  var cancelRetry=()=>retryController.abort();",
"  var retryTimer=setTimeout(cancelRetry,3000);",
"  init.signal?.addEventListener('abort',cancelRetry,{once:true});",
"  try {",
"    var retryResponse=await originalFetch('https://riff-music-edge.alekseyrazdobreev2000.workers.dev'+url.pathname+url.search,{headers:edgeHeaders,cache:'no-store',credentials:'omit',signal:retryController.signal});",
"    if(retryResponse.ok)return retryResponse;",
"  } finally {clearTimeout(retryTimer);init.signal?.removeEventListener('abort',cancelRetry);}",
"}",
"}catch(_){}",
"}",
"if(url.pathname==='/api/search'){url.searchParams.set('platform','ytmusic');var q=url.searchParams.get('q')||'';var map={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};if(/[А-Яа-яЁё]/.test(q))url.searchParams.set('q',q.replace(/[А-Яа-яЁё]/g,c=>map[c.toLowerCase()]||c).toLowerCase());} if(url.pathname==='/api/vibe'&&init.method==='POST'&&init.body){try{var payload=JSON.parse(init.body);payload.source='ytmusic';init.body=JSON.stringify(payload)}catch(_){}} if(url.pathname==='/api/stream-info'){url.searchParams.set('riffClient','pages');if(!/[?&]riffClient=/.test(target))target+=(target.includes('?')?'&':'?')+'riffClient=pages';}"
].join(' ')))
edit('app.js',s=>s
.replace("state.currentTrack?.platform?.startsWith('yt')", "['youtube','ytmusic'].includes(state.currentTrack?.platform)")
.replace("function pauseSmooth() {","function pauseSmooth() {if(tvYT){tvYT.player?.pauseVideo?.();return;}")
.replace("tvSongId=data?.resolvedId||resolvedId;", "tvSongId=resolvedId;")
.replace("if(data?.player==='youtube'&&startTvYT(tvSongId,currentToken))", "if((data?.player==='youtube'||(!data?.streamUrl&&res.ok&&['youtube','ytmusic'].includes(track.platform)))&&startTvYT(data?.resolvedId||tvSongId,currentToken))")
.replace('if (!window.__riffMusicReady) return false;', 'if (!(state.history?.length||state.favorites?.length) || (window.__riffMusicReady!==true && !localStorage.riff_web_owner))return false;')
.replace('if(prior && prior!==profile.id)', 'if(prior && prior!==String(profile.id))')
.replace('if ((!window.__riffHadLocalTaste || !(state.vibeTracks && state.vibeTracks.length)) && (state.history?.length || state.favorites?.length)) fetchPersonalVibe(true);','renderTrending();if ((!window.__riffHadLocalTaste || !(state.vibeTracks && state.vibeTracks.length)) && (state.history?.length || state.favorites?.length)) fetchPersonalVibe(Boolean(window.__riffNeedFreshTabWave || !(state.vibeTracks && state.vibeTracks.length)));'))
edit('index.html',s=>s.replaceAll('1215a','1215c'))
edit('app.js',s=>s.replace("(context === 'search' || context === 'history' || context === 'favorites');","(!queueList?.length && (context === 'search' || context === 'history'));"))
edit('defaults.json',s=>JSON.stringify({...JSON.parse(s),riff_repeat:'0',riff_shuffle:'0'}))
edit('app.js',s=>s.replace("isRepeat: localStorage.getItem('riff_repeat') === '1',","isRepeat: localStorage.getItem('riff_repeat_web') === '1',").replace("localStorage.setItem('riff_repeat', state.isRepeat","localStorage.setItem('riff_repeat_web', state.isRepeat"))
edit('app.js',s=>s.replace(/const listenersStr = track\.listenersText \|\| .*?;/,"const listenersStr = track.listenersText;").replace('if (isSpTrend) {','if (isSpTrend && track.listenersText) {')
)
edit('index.html',s=>s.replace('<span data-i18n>Trending now</span>','<span>На основе твоей музыки</span>').replaceAll('1215c','1215d'))
edit('riff-web-bridge.js',s=>s.replace('body: JSON.stringify({ changes: changes.slice(i, i + 100) })',"body: JSON.stringify({ changes: changes.slice(i, i + 100) },(key,value)=>key.startsWith('_preloaded')?undefined:value)"))
edit('app.js',s=>s
.replace('  function isTrackBlocked(track) {', [
  '  const __RIFF_UNOFFICIAL_RE = /(?:^|[^\\p{L}\\p{N}])(remix|re[- ]?mix|reworked?|bootleg|mashup|nightcore|daycore|sped(?:[ -]?up)?|speed[ -]?(?:up|down|ver(?:sion|\\.)?|верси[яюи]|edit|mix)|slowed(?:[ -]?down)?|slow[ -]?down|reverb(?:ed)?|pitch(?:ed)?[ -]?(?:up|down)|chipmunk|bass[ -]?boost(?:ed)?|lo[- ]?fi\\s+(?:remix|version|ver|edit|cover)|8d(?:\\s+audio)?|3d\\s+audio|instrumental|karaoke|tribute|acapella|ремикс|ремейк|переделка|кавер|машап|мэшап|ускорен[а-яё]*|замедлен[а-яё]*|спид[ -]?ап|слоу|реверб|минус(?:овка)?|инструментал[а-яё]*|караоке|акапелла|нейросет[а-яё]*|8д|ai[ -]?(?:cover|version)|suno)(?![\\p{L}\\p{N}])|[\\[(]\\s*(?:live|acoustic|cover|edit|flip|blend|speed|slowed|down|ver\\.?)\\b[^\\])]*[\\])]|[-–—]\\s*(?:live|acoustic|cover|speed|slowed|sped\\s*up|remix)\\s*$|speed\\s*(?:верси[яюи]|ver\\.?|version|up|down)?\\s*$/iu;',
  '  const __RIFF_SPAM_ARTIST_RE = /(?:^|[^\\p{L}\\p{N}])(remix|cover|nightcore|sped|speed|slowed|reverb|karaoke|instrumental|tribute|lyrics?|8d|suno|ai[ -]?(?:cover|music|bot|artist)|ремикс|кавер|ускорен[а-яё]*|замедлен[а-яё]*|минус(?:овка)?|инструментал[а-яё]*|караоке|нейросет[а-яё]*|неизвестн[а-яё]*\\s+исполнител[а-яё]*|unknown\\s+artist|various\\s+artists?)(?![\\p{L}\\p{N}])/iu;',
  '  window.__riffIsOriginalTrack = function(track) {',
  '    if (!track) return false;',
  '    if (track.musicVideoType === "MUSIC_VIDEO_TYPE_UGC" || track.isOfficialArtist === false) return false;',
  '    const title = String(track.title || track.name || "");',
  '    const artist = String(track.artist || "").replace(/\\s*-\\s*Topic$/i, "").trim();',
  '    if (!artist || artist.length < 2 || __RIFF_SPAM_ARTIST_RE.test(artist)) return false;',
  '    const parts = artist.split(/[,;&\\/]|\\bfeat\\.?\\b|\\bft\\.?\\b/i).map(x => x.trim()).filter(Boolean);',
  '    for (const part of parts) {',
  '      if (/^ai\\.[\\p{L}\\p{N}_-]+$/iu.test(part)) return false;',
  '      if (/^[\\p{Ll}]{1,3}\\.[\\p{Ll}]{2,}[\\p{L}\\p{N}._-]*$/u.test(part)) return false;',
  '      if (/^[\\p{Ll}\\p{N}]{1,3}(?:\\.[\\p{Ll}\\p{N}]{1,4}){2,}$/u.test(part)) return false;',
  '    }',
  '    if (__RIFF_UNOFFICIAL_RE.test(title) || __RIFF_UNOFFICIAL_RE.test(artist)) return false;',
  '    return true;',
  '  };',
  '  function __riffExtractYtId(item){try{if(!item)return "";if(typeof item==="string"){const s=item.trim().replace(/^ytm:|^yt:/,"");return /^[A-Za-z0-9_-]{11}$/.test(s)?s:"";}const u=String(item.url||item.uri||"");if(u){const m=u.match(/[?&]v=([A-Za-z0-9_-]{11})|youtu\\.be\\/([A-Za-z0-9_-]{11})/);if(m)return m[1]||m[2]||"";}const raw=String(item.id||item.videoId||"").trim().replace(/^ytm:|^yt:/,"");return /^[A-Za-z0-9_-]{11}$/.test(raw)?raw:raw;}catch{return ""}}',
  '  function isSharedDislikedTrack(track){try{if(!track)return false;const v=__riffExtractYtId(track);const ta=String(track.artist||"").replace(/\\s*-\\s*Topic$/i,"").toLowerCase().replace(/ё/g,"е").replace(/[^\\p{L}\\p{N}]+/gu,"");const tt=String(track.title||track.name||"").toLowerCase().replace(/ё/g,"е").replace(/[^\\p{L}\\p{N}]+/gu,"");const k=ta+"|"+tt;const fk=ta+tt;const nk=typeof getTrackNormalizedKey==="function"&&track.artist&&track.title?getTrackNormalizedKey(track.artist,track.title):"";const fb=typeof getMixFeedback==="function"?getMixFeedback():null;const list=[...(window.__riffSharedApkTaste?.dislikes||[]),...safeJson("riff_apk_dislikes_v1",[]),...safeJson("riff_blocked_tracks",[]),...(Array.isArray(fb?.dislikedTracks)?fb.dislikedTracks:[])];return list.some(d=>{if(!d)return false;if(typeof d==="string"){const dv=__riffExtractYtId(d);if(v&&dv&&v===dv)return true;const ds=d.toLowerCase().replace(/ё/g,"е").replace(/[^\\p{L}\\p{N}]+/gu,"");return (fk.length>2&&ds===fk)||(nk&&d===nk);}const dv=__riffExtractYtId(d);if(v&&dv&&v===dv)return true;if(track.key&&d.key&&track.key===d.key)return true;if(nk&&d.key&&nk===d.key)return true;const da=String(d.artist||"").replace(/\\s*-\\s*Topic$/i,"").toLowerCase().replace(/ё/g,"е").replace(/[^\\p{L}\\p{N}]+/gu,"");const dt=String(d.title||d.name||"").toLowerCase().replace(/ё/g,"е").replace(/[^\\p{L}\\p{N}]+/gu,"");const dk=da+"|"+dt;if(k.length>2&&k===dk)return true;if(typeof isDuplicateOrVariantTrack==="function"&&d.artist&&d.title&&track.artist&&track.title&&isDuplicateOrVariantTrack(track,d))return true;return false;});}catch{return false}}',
  '  function isTrackBlocked(track) {',
  '    if (isSharedDislikedTrack(track)) return true;'
].join('\n'))
.replace('      const tracks = wave.tracks.map(t => ({ id: String(t.id || \'\').replace(/^ytm:/, \'\'), url: t.uri || t.url || \'\', title: t.title, artist: t.artist,\n        platform: (t.source === \'youtube\' ? \'ytmusic\' : (t.source || t.platform || \'ytmusic\')), thumbnail: t.artwork || t.thumbnail || \'\', duration: t.duration, _isRecommended: true }));\n      state.vibeTracks = tracks;', '      const tracks = wave.tracks.map(t => ({ id: String(t.id || \'\').replace(/^ytm:/, \'\'), url: t.uri || t.url || \'\', title: t.title, artist: t.artist, platform: (t.source === \'youtube\' ? \'ytmusic\' : (t.source || t.platform || \'ytmusic\')), thumbnail: t.artwork || t.thumbnail || \'\', duration: t.duration, _isRecommended: true })).filter(t => window.__riffIsOriginalTrack(t) && !isTrackBlocked(t) && !isArtistBlocked(t.artist));\n      if (window.__riffNeedFreshTabWave || sessionStorage.getItem(\'riff_web_tab_wave_v1\')) {\n        window.__riffPrevWaveAvoid = [...(window.__riffPrevWaveAvoid || []), ...tracks].slice(0, 60);\n        if (navigator.onLine !== false || (state.vibeTracks && state.vibeTracks.length)) return;\n      }\n      state.vibeTracks = tracks;')
.replace('        refreshWave: Boolean(refresh || previousWaveKeys.length),\n        rotateSeeds: Boolean(refresh || previousWaveKeys.length)', '        previousMixKeys: (window.__riffPrevWaveAvoid || []).map(apkTrackKey).filter(Boolean),\n        refreshWave: Boolean(refresh || previousWaveKeys.length || window.__riffNeedFreshTabWave || (window.__riffPrevWaveAvoid || []).length),\n        rotateSeeds: Boolean(refresh || previousWaveKeys.length || window.__riffNeedFreshTabWave || (window.__riffPrevWaveAvoid || []).length)')
.replace('state.vibeTracks = cachedVibe.filter(t => !isTrackBlocked(t) && !isArtistBlocked(t.artist) && !isTrackFailedOrUnavailable(t) && Boolean(getTrackThumbUrl(t)));', 'state.vibeTracks = cachedVibe.filter(t => !isTrackBlocked(t) && !isArtistBlocked(t.artist) && !isTrackFailedOrUnavailable(t) && window.__riffIsOriginalTrack(t) && Boolean(getTrackThumbUrl(t)));')
.replace('if (isTrackBlocked(t) || isArtistBlocked(t.artist) || isTrackFailedOrUnavailable(t) || !getTrackThumbUrl(t)) continue;', 'if (isTrackBlocked(t) || isArtistBlocked(t.artist) || isTrackFailedOrUnavailable(t) || !window.__riffIsOriginalTrack(t) || !getTrackThumbUrl(t)) continue;')
.replace('            state.vibeTracks = uniqueTracks;\n            try { localStorage.setItem(\'riff_my_wave_cache\', JSON.stringify({ ts: Date.now(), origin: isWebClient ? \'web\' : \'desktop\', tracks: state.vibeTracks })); } catch (_) {}', '            state.vibeTracks = uniqueTracks;\n            try { sessionStorage.setItem(\'riff_web_tab_wave_v1\', \'1\'); window.__riffNeedFreshTabWave = false; const nowTs = Date.now(); const seenAdd = uniqueTracks.slice(0, 12).map(x => ({ id: x.id || \'\', artist: x.artist || \'\', title: x.title || \'\', ts: nowTs })); const prevSeen = Array.isArray(window.__riffPrevWaveAvoid) ? window.__riffPrevWaveAvoid : []; const nextRolling = [...seenAdd, ...prevSeen].slice(0, 24); window.__riffPrevWaveAvoid = nextRolling; localStorage.setItem(\'riff_web_seen_waves_v1\', JSON.stringify(nextRolling)); localStorage.setItem(\'riff_my_wave_cache\', JSON.stringify({ ts: nowTs, origin: isWebClient ? \'web\' : \'desktop\', tracks: state.vibeTracks })); window.dispatchEvent(new Event("riff-library")); } catch (_) {}')
.replace('      action: () => {\n        toggleBlockTrack(track);\n      }', '      action: () => {\n        const wasBlocked = isTrackBlocked(track);\n        toggleBlockTrack(track);\n        if (!wasBlocked) {\n          state.vibeTracks = (state.vibeTracks || []).filter(t => !isTrackBlocked(t) && !isArtistBlocked(t.artist));\n          if (Array.isArray(state.queue)) state.queue = state.queue.filter((t, i) => i === state.queueIndex || (!isTrackBlocked(t) && !isArtistBlocked(t.artist)));\n          try { localStorage.removeItem("riff_my_wave_cache"); if (window.HomeCache?.store) delete window.HomeCache.store.home_vibe; } catch (_) {}\n          collectDislikeTracks();\n          if (window.__riffMusicSnapshot && window.electronAPI?.cloudSyncFavorites) window.__riffMusicSnapshot(false).then(snap => window.electronAPI.cloudSyncFavorites(snap)).catch(() => {});\n          if (state.currentTrack && isSameTrack(state.currentTrack, track)) playNext();\n        }\n      }')
.replace('        action: () => {\n          toggleBlockArtist(track.artist);\n        }', '        action: () => {\n          const wasBlocked = isArtistBlocked(track.artist);\n          toggleBlockArtist(track.artist);\n          if (!wasBlocked) {\n            state.vibeTracks = (state.vibeTracks || []).filter(t => !isTrackBlocked(t) && !isArtistBlocked(t.artist));\n            if (Array.isArray(state.queue)) state.queue = state.queue.filter((t, i) => i === state.queueIndex || (!isTrackBlocked(t) && !isArtistBlocked(t.artist)));\n            try { localStorage.removeItem("riff_my_wave_cache"); if (window.HomeCache?.store) delete window.HomeCache.store.home_vibe; } catch (_) {}\n            if (state.currentTrack && isArtistBlocked(state.currentTrack.artist)) playNext();\n          }\n        }')
.replace('if (forceRefresh && _vibeLastForceAt && (Date.now() - _vibeLastForceAt < 5000) && Array.isArray(state.vibeTracks) && state.vibeTracks.length > 0)', 'if (forceRefresh && _vibeLastForceAt && (Date.now() - _vibeLastForceAt < 5000) && Array.isArray(state.vibeTracks) && state.vibeTracks.length >= 6)')
.replace('      state.queueIndex = nextIdx;\n      recordPlayedIndex(nextIdx);\n      playTrack(state.queue[nextIdx], state.queue, nextIdx, state.currentTrackContext);', '      if (attempts >= state.queue.length) { state.isPlaying = false; if (el.nativeAudio) el.nativeAudio.pause(); return; }\n      state.queueIndex = nextIdx;\n      recordPlayedIndex(nextIdx);\n      playTrack(state.queue[nextIdx], state.queue, nextIdx, state.currentTrackContext);')
.replace('        for (const t of data.tracks) {\n          if (!t) continue;\n          const cid =', '        for (const t of data.tracks) {\n          if (!t || isTrackBlocked(t) || isArtistBlocked(t.artist) || isTrackFailedOrUnavailable(t) || !window.__riffIsOriginalTrack(t)) continue;\n          const cid =')
.replace('    if (idx >= 0) {\n      list.splice(idx, 1);\n      blocked = false;\n    } else {\n      list.push({ key: trackKey, id: trackId, title, artist });\n      blocked = true;\n    }\n    localStorage.setItem(\'riff_blocked_tracks\', JSON.stringify(list));\n    if (typeof collectDislikeTracks === \'function\') collectDislikeTracks();', [
  '    if (idx >= 0) {',
  '      list.splice(idx, 1);',
  '      blocked = false;',
  '      const dropMatch = x => { if (!x) return false; if (trackId && x.id && String(x.id).replace(/^ytm:/,"") === String(trackId).replace(/^ytm:/,"")) return true; if (trackKey && x.key && x.key === trackKey) return true; const ax = apkTrackKey(x), at = apkTrackKey(track); return Boolean(ax && at && ax === at); };',
  '      try { const mf = safeJson("riff_mix_feedback", {}); if (Array.isArray(mf.dislikedTracks)) { mf.dislikedTracks = mf.dislikedTracks.filter(x => !dropMatch(x)); localStorage.setItem("riff_mix_feedback", JSON.stringify(mf)); } } catch (_) {}',
  '      try { if (Array.isArray(window.__riffSharedApkTaste?.dislikes)) window.__riffSharedApkTaste.dislikes = window.__riffSharedApkTaste.dislikes.filter(x => !dropMatch(x)); } catch (_) {}',
  '      try { const ad = safeJson("riff_apk_dislikes_v1", []); if (Array.isArray(ad)) localStorage.setItem("riff_apk_dislikes_v1", JSON.stringify(ad.filter(x => !dropMatch(x)))); } catch (_) {}',
  '    } else {',
  '      list.unshift({ key: trackKey, id: trackId, title, artist });',
  '      blocked = true;',
  '    }',
  '    localStorage.setItem("riff_blocked_tracks", JSON.stringify(list));',
  '    if (typeof collectDislikeTracks === "function") collectDislikeTracks();'
].join('\n'))
.replace('    const feedback = typeof getMixFeedback === \'function\' ? getMixFeedback() : null;\n    (feedback?.dislikedTracks || []).forEach(add);\n    (typeof getBlockedTracks === \'function\' ? getBlockedTracks() : []).forEach(add);\n    (window.__riffSharedApkTaste?.dislikes || []).forEach(add);\n    try { localStorage.setItem(\'riff_apk_dislikes_v1\', JSON.stringify(out.slice(0, 200))); } catch (_) {}', [
  '    (typeof getBlockedTracks === "function" ? getBlockedTracks() : []).forEach(add);',
  '    const feedback = typeof getMixFeedback === "function" ? getMixFeedback() : null;',
  '    (feedback?.dislikedTracks || []).forEach(add);',
  '    (window.__riffSharedApkTaste?.dislikes || []).forEach(add);',
  '    try { localStorage.setItem("riff_apk_dislikes_v1", JSON.stringify(out.slice(0, 250))); } catch (_) {}'
].join('\n'))
.replace('    if (Array.isArray(shared.dislikes) || Array.isArray(shared.playlistTaste)) {\n      window.__riffSharedApkTaste = {\n        dislikes: Array.isArray(shared.dislikes) ? shared.dislikes : (window.__riffSharedApkTaste?.dislikes || []),\n        playlistTaste: Array.isArray(shared.playlistTaste) ? shared.playlistTaste : (window.__riffSharedApkTaste?.playlistTaste || [])\n      };\n    }', [
  '    if (Array.isArray(shared.dislikes) || Array.isArray(shared.playlistTaste)) {',
  '      window.__riffSharedApkTaste = {',
  '        dislikes: Array.isArray(shared.dislikes) ? shared.dislikes : (window.__riffSharedApkTaste?.dislikes || []),',
  '        playlistTaste: Array.isArray(shared.playlistTaste) ? shared.playlistTaste : (window.__riffSharedApkTaste?.playlistTaste || [])',
  '      };',
  '      if (typeof collectDislikeTracks === "function") collectDislikeTracks();',
  '      if (Array.isArray(state.vibeTracks)) state.vibeTracks = state.vibeTracks.filter(t => !isTrackBlocked(t) && !isArtistBlocked(t.artist));',
  '      if (Array.isArray(myWaveCurrentTracks)) myWaveCurrentTracks = myWaveCurrentTracks.filter(t => !isTrackBlocked(t) && !isArtistBlocked(t.artist));',
  '      if (Array.isArray(state.queue)) state.queue = state.queue.filter((t, i) => i === state.queueIndex || (!isTrackBlocked(t) && !isArtistBlocked(t.artist)));',
  '      window.dispatchEvent(new Event("riff-library"));',
  '    }'
].join('\n'))
.replace('    state.localTracks = state.localFiles;\n    const serialized = JSON.stringify(state.localFiles);', [
  '    state.localTracks = state.localFiles;',
  '    try {',
  '      const tasteList = safeJson("riff_local_taste_v1", []);',
  '      const seenTaste = new Set((Array.isArray(tasteList) ? tasteList : []).map(x => String(x?.artist || "").toLowerCase() + "|" + String(x?.title || "").toLowerCase()));',
  '      for (const t of newTracks) {',
  '        if (!t || !t.artist || !t.title) continue;',
  '        const a = String(t.artist).trim(), ttl = String(t.title).trim();',
  '        if (!a || a === "Локальный файл" || a === "Unknown Artist" || !ttl || /^(?:track|audio|sound|recording|voice)?[\\s_-]*\\d+$/i.test(ttl)) continue;',
  '        const tk = a.toLowerCase() + "|" + ttl.toLowerCase();',
  '        if (seenTaste.has(tk)) continue;',
  '        seenTaste.add(tk);',
  '        tasteList.unshift({ artist: a, title: ttl, addedAt: Date.now() });',
  '      }',
  '      localStorage.setItem("riff_local_taste_v1", JSON.stringify(tasteList.slice(0, 60)));',
  '    } catch (_) {}',
  '    const serialized = JSON.stringify(state.localFiles);'
].join('\n'))
.replace('    if (Array.isArray(window.__riffSharedApkTaste?.playlistTaste)) {\n      sources.push(...window.__riffSharedApkTaste.playlistTaste);\n    }', [
  '    for (const lt of safeJson("riff_local_taste_v1", [])) {',
  '      if (lt && lt.artist && lt.title) sources.push({ artist: lt.artist, title: lt.title, platform: "ytmusic", source: "ytmusic", _fromLocalImport: true });',
  '    }',
  '    if (Array.isArray(window.__riffSharedApkTaste?.playlistTaste)) {',
  '      sources.push(...window.__riffSharedApkTaste.playlistTaste);',
  '    }'
].join('\n'))
.replace(
  "  function warmUpNextAudioBuffer(streamUrl) {\n    if (document.documentElement.classList.contains('riff-web')) return;\n    if (!streamUrl || typeof streamUrl !== 'string' || /\\.m3u8|\\/audio-proxy\\/hls/i.test(streamUrl)) return;\n    fetch(streamUrl, { headers: { 'Range': 'bytes=0-262143' } }).catch(() => {});\n  }",
  [
    "  function hlsBlobUrlFor(manifest, fallbackUrl, firstSegUrl, firstSegB64) {",
    "    if (manifest && typeof manifest === 'string' && manifest.includes('#EXTM3U')) {",
    "      try {",
    "        let finalManifest = manifest;",
    "        if (firstSegB64 && firstSegUrl && finalManifest.includes(firstSegUrl)) {",
    "          try {",
    "            const bin = atob(firstSegB64);",
    "            const bytes = new Uint8Array(bin.length);",
    "            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);",
    "            const segBlob = URL.createObjectURL(new Blob([bytes], { type: 'video/mp2t' }));",
    "            finalManifest = finalManifest.replace(firstSegUrl, segBlob);",
    "            setTimeout(() => { try { URL.revokeObjectURL(segBlob); } catch (_) {} }, 900000);",
    "          } catch (_) {}",
    "        }",
    "        const u = URL.createObjectURL(new Blob([finalManifest], { type: 'application/vnd.apple.mpegurl' }));",
    "        setTimeout(() => { try { URL.revokeObjectURL(u); } catch (_) {} }, 900000);",
    "        return u;",
    "      } catch (_) {}",
    "    }",
    "    return fallbackUrl;",
    "  }",
    "  function warmUpNextAudioBuffer(streamUrl, firstSegUrl, firstSegB64) {",
    "    if (firstSegB64) return;",
    "    if (firstSegUrl && typeof firstSegUrl === 'string') {",
    "      fetch(firstSegUrl, { mode: 'cors' }).catch(() => {});",
    "      return;",
    "    }",
    "    if (document.documentElement.classList.contains('riff-web')) return;",
    "    if (!streamUrl || typeof streamUrl !== 'string' || /\\.m3u8|\\/audio-proxy\\/hls/i.test(streamUrl)) return;",
    "    fetch(streamUrl, { headers: { 'Range': 'bytes=0-262143' } }).catch(() => {});",
    "  }"
  ].join('\n')
)
.replace(
  "    track._preloadedStreamUrl = cached.streamUrl;\n    track._preloadedAt = cached.preloadedAt;\n    track._preloadedStreamQuality = cached.quality;",
  "    track._preloadedStreamUrl = cached.streamUrl;\n    track._preloadedHlsManifest = cached.hlsManifest || '';\n    track._preloadedFirstSegUrl = cached.firstSegUrl || '';\n    track._preloadedFirstSegB64 = cached.firstSegB64 || '';\n    track._preloadedAt = cached.preloadedAt;\n    track._preloadedStreamQuality = cached.quality;"
)
.replaceAll(
  'if (warmAudio) warmUpNextAudioBuffer(nextTrack._preloadedStreamUrl);',
  'if (warmAudio) warmUpNextAudioBuffer(nextTrack._preloadedStreamUrl, nextTrack._preloadedFirstSegUrl, nextTrack._preloadedFirstSegB64);'
)
.replace(
  "&quality=${qQuality}${isRiffStream}${exactSource}`;\n      const res = await fetch(fetchUrl);",
  "&quality=${qQuality}${isRiffStream}${exactSource}${warmAudio ? '&seg0=1' : '&seg0=0'}`;\n      const res = await fetch(fetchUrl);"
)
.replace(
  "        const now = Date.now();\n        nextTrack._preloadedStreamUrl = data.streamUrl;\n        nextTrack._preloadedAt = now;\n        nextTrack._preloadedStreamQuality = curQuality;",
  "        const now = Date.now();\n        nextTrack._preloadedStreamUrl = data.streamUrl;\n        nextTrack._preloadedHlsManifest = data.hlsManifest || '';\n        nextTrack._preloadedFirstSegUrl = data.firstSegUrl || '';\n        nextTrack._preloadedFirstSegB64 = data.firstSegB64 || '';\n        nextTrack._preloadedAt = now;\n        nextTrack._preloadedStreamQuality = curQuality;"
)
.replace(
  "          streamPrefetchCache.set(key, {\n            streamUrl: data.streamUrl,\n            isHls: !!data.isHls,",
  "          streamPrefetchCache.set(key, {\n            streamUrl: data.streamUrl,\n            hlsManifest: data.hlsManifest || '',\n            firstSegUrl: data.firstSegUrl || '',\n            firstSegB64: data.firstSegB64 || '',\n            isHls: !!data.isHls,"
)
.replace(
  '        if (warmAudio) warmUpNextAudioBuffer(data.streamUrl);',
  '        if (warmAudio) warmUpNextAudioBuffer(data.streamUrl, data.firstSegUrl, data.firstSegB64);'
)
.replace(
  "      if (track._preloadedStreamUrl && !(track._errorRetryStage > 0)) {\n        const preloadedUrl = track._preloadedStreamUrl;\n        delete track._preloadedStreamUrl;\n        delete track._preloadedAt;",
  "      if (track._preloadedStreamUrl && !(track._errorRetryStage > 0)) {\n        const preloadedUrl = track._preloadedStreamUrl;\n        const preloadedHlsManifest = track._preloadedHlsManifest || '';\n        const preloadedFirstSegUrl = track._preloadedFirstSegUrl || '';\n        const preloadedFirstSegB64 = track._preloadedFirstSegB64 || '';\n        delete track._preloadedStreamUrl;\n        delete track._preloadedHlsManifest;\n        delete track._preloadedFirstSegUrl;\n        delete track._preloadedFirstSegB64;\n        delete track._preloadedAt;"
)
.replace(
  "    if (applyCachedStreamToTrack(track, curQuality)) {\n      if (warmAudio) warmUpNextAudioBuffer(track._preloadedStreamUrl);\n      return Promise.resolve();\n    }\n    const pendingObj = nextTrackPreloadPromises.get(track);\n    if (pendingObj) return pendingObj;\n    const key = getStreamCacheKey(track, curQuality);\n    const pendingKey = key ? streamPrefetchPromises.get(key) : null;\n    if (pendingKey) {\n      const chained = pendingKey.then(() => { applyCachedStreamToTrack(track, curQuality); });",
  "    if (applyCachedStreamToTrack(track, curQuality)) {\n      if (warmAudio) warmUpNextAudioBuffer(track._preloadedStreamUrl, track._preloadedFirstSegUrl, track._preloadedFirstSegB64);\n      return Promise.resolve();\n    }\n    const pendingObj = nextTrackPreloadPromises.get(track);\n    if (pendingObj) return warmAudio ? pendingObj.then(() => { warmUpNextAudioBuffer(track._preloadedStreamUrl, track._preloadedFirstSegUrl, track._preloadedFirstSegB64); }) : pendingObj;\n    const key = getStreamCacheKey(track, curQuality);\n    const pendingKey = key ? streamPrefetchPromises.get(key) : null;\n    if (pendingKey) {\n      const chained = pendingKey.then(() => { if (applyCachedStreamToTrack(track, curQuality) && warmAudio) warmUpNextAudioBuffer(track._preloadedStreamUrl, track._preloadedFirstSegUrl, track._preloadedFirstSegB64); });"
)
.replace("else if (cmd === 'pause') { if (state.isPlaying) pauseSmooth(); }", "else if (cmd === 'pause') { if (state.isPlaying || (el.nativeAudio && !el.nativeAudio.paused)) pauseSmooth(); }")
.replace("else if (cmd === 'stop') { if (state.isPlaying) pauseSmooth(); }", "else if (cmd === 'stop') { if (state.isPlaying || (el.nativeAudio && !el.nativeAudio.paused)) pauseSmooth(); }")
.replace("if (isAppClosing || !audio || audio.paused) {", "if (isAppClosing || !audio || audio.paused || !(audioEngine && audioEngine.fadeGain && audioEngine.ctx)) {")
.replace("      if (audio) {\n        try { audio.pause(); } catch (e) {}\n      }", "      if (audio) {\n        try { audio.pause(); } catch (e) {}\n      }\n      if ('mediaSession' in navigator) { try { navigator.mediaSession.playbackState = 'paused'; } catch (_) {} }")
.replaceAll('hlsInstance = new Hls({ enableWorker: true, lowLatencyMode: true, startFragPrefetch: true, maxBufferLength: 8, maxMaxBufferLength: 16, maxBufferSize: 3 * 1024 * 1024 });', 'hlsInstance = new Hls({ enableWorker: false, lowLatencyMode: false, startFragPrefetch: true, maxBufferLength: 90, maxMaxBufferLength: 180, maxBufferSize: 16 * 1024 * 1024, backBufferLength: 15 }); hlsInstance._errCount = 0;')
.replace(/hlsInstance\.on\(Hls\.Events\.ERROR, \(_, errData\) => \{\s*if \(errData && errData\.fatal\) \{\s*if \(errData\.type === Hls\.ErrorTypes\.NETWORK_ERROR\) hlsInstance\.startLoad\(\);\s*else if \(errData\.type === Hls\.ErrorTypes\.MEDIA_ERROR\) hlsInstance\.recoverMediaError\(\);\s*\}\s*\}\);/g, "hlsInstance.on(Hls.Events.ERROR, (_, errData) => {\n          if (errData && errData.fatal) {\n            hlsInstance._errCount = (hlsInstance._errCount || 0) + 1;\n            if (hlsInstance._errCount >= 2) { try { hlsInstance.destroy(); } catch (_) {} hlsInstance = null; recoverCurrentStream(el.nativeAudio?.currentTime || 0); return; }\n            if (errData.type === Hls.ErrorTypes.NETWORK_ERROR) hlsInstance.startLoad();\n            else if (errData.type === Hls.ErrorTypes.MEDIA_ERROR) hlsInstance.recoverMediaError();\n          }\n        });")
.replace('  function handleVisibilityChange(visible) {\n    state.isWindowVisible = visible;', '  function handleVisibilityChange(visible) {\n    state.isWindowVisible = visible;\n    if (!visible && el.nativeAudio && !el.nativeAudio.paused) {\n      if (hlsInstance) { try { hlsInstance.startLoad(); } catch (_) {} }\n      if (\'mediaSession\' in navigator) { try { navigator.mediaSession.playbackState = \'playing\'; updateMediaPositionState(); } catch (_) {} }\n    }')
.replace('hlsInstance.loadSource(preloadedUrl);', 'hlsInstance.loadSource(hlsBlobUrlFor(preloadedHlsManifest, preloadedUrl, preloadedFirstSegUrl, preloadedFirstSegB64));')
.replace('hlsInstance.loadSource(data.streamUrl);', 'hlsInstance.loadSource(hlsBlobUrlFor(data.hlsManifest, data.streamUrl, data.firstSegUrl, data.firstSegB64));')
)
for (const [file,markers] of Object.entries({'app.js':['connectVideoClock(run)','window.riffMobile?.(state','if (isSpTrend && track.listenersText)','riff_repeat_web','hlsBlobUrlFor(preloadedHlsManifest, preloadedUrl, preloadedFirstSegUrl','hlsBlobUrlFor(data.hlsManifest, data.streamUrl, data.firstSegUrl','enableWorker: false','maxBufferLength: 90','hlsInstance._errCount >= 2','!(audioEngine && audioEngine.fadeGain && audioEngine.ctx)','!el.nativeAudio.paused)) pauseSmooth()','window.__riffIsOriginalTrack','riff_web_tab_wave_v1','/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)','warmUpNextAudioBuffer(data.streamUrl, data.firstSegUrl, data.firstSegB64)','warmUpNextAudioBuffer(track._preloadedStreamUrl, track._preloadedFirstSegUrl, track._preloadedFirstSegB64)',"&seg0=1' : '&seg0=0'"],'riff-web-bridge.js':["set('riffClient','pages')",'new URL(data[k],API_ORIGIN)',"'firstSegUrl'","set('seg0','1')"],'mobile-web.js':['window.riffMobile=function','const shouldWarm=prefetchWarm<3','IntersectionObserver','glideLyricsTo']})){
 const body=fs.readFileSync(base+file,'utf8')
 for(const m of markers)if(!body.includes(m))throw Error('Pages hook missing: '+m)
}
edit('app.js',s=>s.replace('http://127.0.0.1:${state.serverPort}/api/image-proxy?', 'https://92.5.154.152.nip.io/api/riff/tv/engine/api/image-proxy?'))
edit('index.html',s=>s.replaceAll('1215d','mobile7').replaceAll('mobile6','mobile7'))
edit('index.html',s=>s.replaceAll('mobile7','mobile8'))
edit('index.html',s=>s.replaceAll('mobile8','mobile9'))
edit('index.html',s=>s.replaceAll('mobile9','mobile10'))
edit('index.html',s=>s.replaceAll('mobile10','mobile11'))
edit('index.html',s=>s.replaceAll('mobile11','mobile12'))
edit('riff-web-bridge.js',s=>s+'\n(function(){function showSub(msg){try{var a=document.querySelectorAll("audio,video");for(var i=0;i<a.length;i++){a[i].pause();a[i].removeAttribute("src");a[i].load();}}catch(_){}if(document.getElementById("riff-sub-gate"))return;var d=document.createElement("div");d.id="riff-sub-gate";d.setAttribute("style","position:fixed;inset:0;z-index:2147483647;background:#0b0b0e;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:-apple-system,BlinkMacSystemFont,sans-serif");d.innerHTML="<div style=\\"max-width:460px;background:#17171c;border:1px solid #30303a;border-radius:20px;padding:28px\\"><h1 style=\\"margin:0 0 12px;font-size:24px\\">Подписка Riff не активна</h1><p id=\\"riff-sub-msg\\" style=\\"margin:0 0 20px;color:#c4c4cc;line-height:1.5\\"></p><a href=\\"https://t.me/Rifflrc_bot\\" target=\\"_blank\\" rel=\\"noopener\\" style=\\"display:inline-block;margin:6px;padding:12px 18px;border-radius:12px;background:#7c3aed;color:#fff;text-decoration:none;font-weight:700\\">Открыть @Rifflrc_bot</a><button id=\\"riff-sub-retry\\" style=\\"margin:6px;padding:12px 18px;border-radius:12px;border:0;background:#27272f;color:#fff;font-weight:700;cursor:pointer\\">Проверить снова</button><button id=\\"riff-sub-out\\" style=\\"margin:6px;padding:12px 18px;border-radius:12px;border:0;background:#27272f;color:#fda4af;font-weight:700;cursor:pointer\\">Выйти</button></div>";(document.body||document.documentElement).appendChild(d);var m=document.getElementById("riff-sub-msg");if(m)m.textContent=msg||"Доступ к музыке и кино приостановлен. Оформи или продли подписку в @Rifflrc_bot.";document.getElementById("riff-sub-retry").onclick=function(){location.reload();};document.getElementById("riff-sub-out").onclick=function(){window.electronAPI.cloudLogout().finally(function(){location.reload();});};}window.addEventListener("riff:subscription-required",function(e){showSub(e&&e.detail&&e.detail.message);});function verifySub(){if(!window.electronAPI||!window.electronAPI.cloudCheckSubscription)return;window.electronAPI.cloudAccountStatus().then(function(st){if(!st||!st.signedIn)return;window.electronAPI.cloudCheckSubscription().then(function(r){if(!r||!r.subscription||!r.subscription.active)showSub();}).catch(function(){});}).catch(function(){});}setTimeout(verifySub,1500);setInterval(verifySub,180000);})();\n');
edit('index.html',s=>s.replaceAll('mobile12','mobile14').replaceAll('mobile14','mobile15'))
// Avoid blocking startup on a synchronous settings request or remote fonts.
const startupDefaults=JSON.parse(fs.readFileSync(base+'defaults.json','utf8'))
edit('app.js',s=>s.replace(/function getDefaultsJsonSync\(\)\s*\{[^]*?return null;\s*\}/,()=> 'function getDefaultsJsonSync(){return JSON.parse('+JSON.stringify(JSON.stringify(startupDefaults))+')}' ))
edit('styles.css',s=>s.replace(/^@import url\('https:\/\/fonts.googleapis.com[^\n]+\n/,''))
edit('index.html',s=>s.replace(/(<link href="https:\/\/fonts.googleapis.com[^"]+" rel="stylesheet")>/g,`$1 media="print" onload="this.media='all'">`).replace(/<script src="/g,'<script defer src="').replaceAll('1219share1','speed58').replace('href="styles.css"','href="styles.css?v=speed58"'))
const hash=require('crypto').createHash('sha256')
for(const f of fs.readdirSync(base))if(fs.statSync(base+f).isFile())hash.update(fs.readFileSync(base+f))
edit('sw.js',s=>s.split("self.addEventListener('fetch'")[0].replace(/shell-v\d+/,'shell-'+hash.digest('hex').slice(0,12)).replace('cache.addAll(SHELL)',"cache.addAll(SHELL.map(p=>new Request(p,{cache:'reload'})))")+
"self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||!u.href.startsWith(self.registration.scope)||u.pathname.startsWith('/s/')||u.pathname.endsWith('/oauth-callback.html'))return;const key=r.mode==='navigate'?'./index.html':r;const isShell=r.mode==='navigate'||/\\/(?:index\\.html|mobile-web\\.(?:js|css)|app\\.js|riff-web-bridge\\.js|styles\\.css)?$/.test(u.pathname);e.respondWith(caches.open(CACHE).then(async c=>{if(isShell){try{const net=await fetch(r.mode==='navigate'?new Request('./index.html',{cache:'no-cache'}):r);if(net&&net.ok)c.put(key,net.clone()).catch(()=>{});return net;}catch(_){return await c.match(key,{ignoreSearch:true})||Response.error();}}return await c.match(key,{ignoreSearch:true})||fetch(r);}));});")
