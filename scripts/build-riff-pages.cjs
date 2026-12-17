'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.resolve(root, 'dist', 'riff-pages');
const renderer = path.join(root, 'src', 'renderer');
const assets = path.join(root, 'assets');
const bridgeSource = path.join(__dirname, 'riff-web-bridge-base.js');

if (!output.startsWith(root + path.sep)) throw new Error('Refusing to write outside the repository.');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const name of ['index.html', 'app.js', 'audio.js', 'defaults.json', 'lyrics-rtl.js', 'shapes.js', 'styles.css', 'track-sort.js']) {
  fs.copyFileSync(path.join(renderer, name), path.join(output, name));
}
fs.cpSync(assets, path.join(output, 'assets'), { recursive: true });
for (const name of ['icon.png', 'icon-512x512.png', 'icon-1024.png']) {
  fs.copyFileSync(path.join(assets, 'riff-web-mark.png'), path.join(output, 'assets', name));
}
fs.copyFileSync(path.join(assets, 'riff-app-icon-v2.png'), path.join(output, 'assets', 'riff-app-icon-v2.png'));

const replaceRequired = (value, search, replacement, label) => {
  if (!value.includes(search)) throw new Error('Could not prepare ' + label + ': source pattern not found.');
  return value.replace(search, replacement);
};

let html = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
html = html.replace('<html lang="en">', '<html lang="ru" class="riff-web">');
html = replaceRequired(html, '<title>Riff</title>', '<title>Riff Music</title>', 'page title');
html = replaceRequired(html,
  '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
  '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1, user-scalable=no">',
  'iOS safe-area viewport');
html = replaceRequired(html,
  '<audio id="native-audio" crossorigin="anonymous" preload="auto"></audio>',
  '<audio id="native-audio" crossorigin="anonymous" preload="auto" playsinline webkit-playsinline></audio>',
  'single inline audio player');
html = html.replace('</head>', [
  '  <meta name="description" content="Riff Music — музыка, плейлисты, тексты и рекомендации.">',
  '  <meta name="theme-color" content="#0b0b0e">',
  '  <meta name="apple-mobile-web-app-capable" content="yes">',
  '  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  '  <meta name="apple-mobile-web-app-title" content="Riff Music">',
  '  <link rel="manifest" href="./manifest.webmanifest?v=19">',
  '  <link rel="icon" href="./assets/riff-app-icon-v2.png">',
  '  <link rel="apple-touch-icon" href="./assets/riff-app-icon-v2.png">',
  '  <link rel="stylesheet" href="./mobile-web.css?v=19">',
  '  <script>document.documentElement.lang="ru";document.documentElement.classList.add("riff-web");try{if(!localStorage.getItem("riff_ui_lang"))localStorage.setItem("riff_ui_lang","ru");localStorage.setItem("riff_platform","ytmusic");if(!localStorage.getItem("riff_sidebar_width"))localStorage.setItem("riff_sidebar_width","84");if(!localStorage.getItem("riff_home_next_to_search"))localStorage.setItem("riff_home_next_to_search","0")}catch(_){}</script>',
  '</head>'
].join('\n'));
html = html.replaceAll('../../assets/', './assets/');
html = html.replaceAll('./assets/riff.svg', './assets/riff-web-mark.png');
html = replaceRequired(html, '  <script src="app.js"></script>', '  <script src="riff-web-bridge.js?v=19"></script>\n  <script src="app.js?v=19"></script>\n  <script src="mobile-web.js?v=19"></script>', 'web bridge');
fs.writeFileSync(path.join(output, 'index.html'), html);

for (const name of ['app.js', 'styles.css']) {
  const file = path.join(output, name);
  let contents = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').replaceAll('../../assets/', './assets/').replaceAll('./assets/riff.svg', './assets/riff-web-mark.png');
  if (name === 'app.js') {
    contents = replaceRequired(contents,
      '  function startCrossfadeTailFromCurrent(fadeSec) {\n    if (!el.nativeAudio || !el.nativeAudio.src || el.nativeAudio.paused) return;',
      '  function startCrossfadeTailFromCurrent(fadeSec) {\n    if (document.documentElement.classList.contains(\'riff-web\')) return;\n    if (!el.nativeAudio || !el.nativeAudio.src || el.nativeAudio.paused) return;',
      'single-element iOS playback');
    contents = replaceRequired(contents,
      '    const isMini = window.innerWidth <= 520;',
      '    const isMini = !document.documentElement.classList.contains(\'riff-web\') && window.innerWidth <= 520;',
      'mobile app layout');
    contents = replaceRequired(contents,
      '  async function importLocalFiles() {\n    if (!window.electronAPI || !window.electronAPI.importAudioFiles) return;',
      '  async function importLocalFiles() {\n    if (document.documentElement.classList.contains(\'riff-web\')) return;\n    if (!window.electronAPI || !window.electronAPI.importAudioFiles) return;',
      'browser local-file metadata scan');
    const savePattern = /  function saveLastPlaybackState\(\) \{[\s\S]*?\n  \}/;
    if (!savePattern.test(contents)) throw new Error('Could not prepare playback state persistence.');
    contents = contents.replace(savePattern, match => match + [
      '',
      "  if (document.documentElement.classList.contains('riff-web') && !window.__riffWebPlaybackPersistenceBound) {",
      '    window.__riffWebPlaybackPersistenceBound = true;',
      "    window.addEventListener('pagehide', () => { saveLastPlaybackState(); try { if (el.nativeAudio && !el.nativeAudio.paused) pauseSmooth(); } catch (_) {} }, { capture: true });",
      "    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveLastPlaybackState(); }, { capture: true });",
      '  }'
    ].join('\n'));
  }
  if (name === 'app.js') {
    contents = replaceRequired(contents,
      "  function setPlatform(platform, triggerSearch = true) {\n    if (platform === 'youtube')",
      "  function setPlatform(platform, triggerSearch = true) {\n    if (document.documentElement.classList.contains('riff-web')) platform = 'ytmusic';\n    if (platform === 'youtube')",
      'YouTube Music only source');
    const recommendationSourceCount = (contents.match(/platform: 'youtube',/g) || []).length;
    if (recommendationSourceCount !== 6) throw new Error('Expected 6 YouTube recommendation payloads; found ' + recommendationSourceCount);
    contents = contents.replaceAll("platform: 'youtube',", "platform: 'ytmusic',");
  }
  fs.writeFileSync(file, contents);
}

let bridge = fs.readFileSync(bridgeSource, 'utf8').replace(/\r\n/g, '\n');
bridge = replaceRequired(bridge, "  var PREFIX = '/api/riff/tv';", "  var API_ORIGIN = 'https://92.5.154.152.nip.io';\n  var PREFIX = API_ORIGIN + '/api/riff/tv';\n  var CALLBACK_URL = new URL('./oauth-callback.html', location.href).toString();", 'API address');
bridge = bridge.replaceAll("'riff_tv_session_v1'", "'riff_web_session_v1'").replaceAll("'riff_tv_device_id_v1'", "'riff_web_device_id_v1'").replaceAll("'riff_tv_oauth_v1'", "'riff_web_oauth_v1'");
bridge = replaceRequired(bridge,
  "  function baseHeaders(extra) { var h = new Headers(extra || {}); if (session && session.access_token) h.set('Authorization', 'Bearer ' + session.access_token); return h; }",
  "  function baseHeaders(extra) { var h = new Headers(extra || {}); var explicitAuthorization = extra && Object.prototype.hasOwnProperty.call(extra, 'Authorization'); if (!explicitAuthorization && session && session.access_token) h.set('Authorization', 'Bearer ' + session.access_token); return h; }",
  'authorization headers');
bridge = replaceRequired(bridge,
  "    var res = await fetch(url, Object.assign({}, options, { headers: headers, cache: 'no-store' }));",
  "    var res = await fetch(new URL(url, API_ORIGIN).toString(), Object.assign({}, options, { headers: headers, cache: 'no-store', credentials: 'omit' }));",
  'API requests');
bridge = bridge.replace("platform: 'tizen-tv'", "platform: 'web'").replace("'tv_' + randomId()", "'web_' + randomId()");
bridge = bridge.replace("platform: 'tizen-tv',", "platform: 'web',");
bridge = bridge.replace("platform: 'tizen-tv' })", "platform: 'web' })");
bridge = bridge.replace("name: 'Riff TV', platform: 'web'", "name: /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'Riff Music · iPhone' : 'Riff Music · Web', platform: 'web'");
bridge = replaceRequired(bridge,
  "    storageSaveSync: function (data) { try { rawClear.call(localStorage); Object.keys(data || {}).forEach(function (k) { rawSet.call(localStorage, k, String(data[k])); }); rawSet.call(localStorage, token, JSON.stringify(session)); rawSet.call(localStorage, deviceKey, deviceId); return true; } catch (_) { return false; } },",
  "    storageSaveSync: function (data) { try { Object.keys(data || {}).forEach(function (k) { if (k !== token && k !== deviceKey && k !== 'riff_web_oauth_v1') rawSet.call(localStorage, k, String(data[k])); }); return true; } catch (_) { return false; } },",
  'browser storage');
bridge = bridge.replace("platform: 'tizen-tv', isWindows: false", "platform: 'web', isWindows: false");
bridge = bridge.replace("new URL('/auth/v1/authorize', location.origin)", "new URL('/auth/v1/authorize', API_ORIGIN)");

const loginPattern = /    cloudGithubLogin: async function \(\) \{[\s\S]*?\n    \},\n    cloudLogout:/;
if (!loginPattern.test(bridge)) throw new Error('Could not prepare GitHub sign-in.');
bridge = bridge.replace(loginPattern, [
  "    cloudGithubLogin: async function () {",
  "      var popup = window.open('about:blank', 'riff-github-login', 'popup,width=650,height=760');",
  "      if (!popup) throw new Error('Разреши всплывающие окна для входа в Riff.');",
  "      try {",
  "        var settings = await request('/auth/v1/settings');",
  "        if (!settings.external || settings.external.github !== true) throw new Error('Вход через GitHub выключен на сервере.');",
  "        var random = new Uint8Array(32); crypto.getRandomValues(random);",
  "        var verifier = btoa(String.fromCharCode.apply(null, random)).replace(/=/g, '').replace(/\\+/g, '-').replace(/\\//g, '_');",
  "        var digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));",
  "        var challenge = btoa(String.fromCharCode.apply(null, new Uint8Array(digest))).replace(/=/g, '').replace(/\\+/g, '-').replace(/\\//g, '_');",
  "        var state = Array.from(crypto.getRandomValues(new Uint8Array(24))).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');",
  "        rawSet.call(localStorage, 'riff_web_oauth_v1', JSON.stringify({ verifier: verifier, state: state, created: Date.now() }));",
  "        var url = new URL('/auth/v1/authorize', API_ORIGIN); url.searchParams.set('provider', 'github'); url.searchParams.set('redirect_to', CALLBACK_URL); url.searchParams.set('code_challenge', challenge); url.searchParams.set('code_challenge_method', 's256'); url.searchParams.set('state', state);",
  "        oauthPopup = popup; popup.location.href = url.toString();",
  "        return { opened: true };",
  "      } catch (error) { try { popup.close(); } catch (_) {} throw error; }",
  "    },",
  "    cloudLogout:"
].join('\n'));
bridge = bridge.replace("  var callbacks = { auth: [], favorites: [], visibility: [], media: [], youtube: [] };", "  var callbacks = { auth: [], favorites: [], visibility: [], media: [], youtube: [] };\n  var oauthPopup = null;\n  if (!rawGet.call(localStorage, 'riff_ui_lang')) rawSet.call(localStorage, 'riff_ui_lang', 'ru');\n  rawSet.call(localStorage, 'riff_platform', 'ytmusic');");
bridge = bridge.replace("  window.addEventListener('message', async function (eventMessage) {\n    if (eventMessage.origin !== location.origin || !eventMessage.data || eventMessage.data.type !== 'riff-oauth') return;", "  window.addEventListener('message', async function (eventMessage) {\n    if (eventMessage.origin !== location.origin || eventMessage.source !== oauthPopup || !eventMessage.data || eventMessage.data.type !== 'riff-oauth') return;");
const messagePattern = /  window\.addEventListener\('message', async function \(eventMessage\) \{[\s\S]*?\n  \}\);/;
if (!messagePattern.test(bridge)) throw new Error('Could not prepare the GitHub callback listener.');
bridge = bridge.replace(messagePattern, [
  "  window.addEventListener('message', async function (eventMessage) {",
  "    if (eventMessage.origin !== location.origin || eventMessage.source !== oauthPopup || !eventMessage.data || eventMessage.data.type !== 'riff-oauth') return;",
  "    try {",
  "      if (!eventMessage.data.ok) throw new Error(eventMessage.data.message || 'Не удалось войти через GitHub.');",
  "      var saved = JSON.parse(rawGet.call(localStorage, 'riff_web_oauth_v1') || 'null');",
  "      if (!saved || Date.now() - saved.created > 600000 || eventMessage.data.state !== saved.state) throw new Error('Проверка GitHub-входа не прошла.');",
  "      session = JSON.parse(rawGet.call(localStorage, token) || 'null');",
  "      if (!session || !session.access_token || !session.user) throw new Error('Сервер не сохранил данные входа.');",
  "      rawRemove.call(localStorage, 'riff_web_oauth_v1');",
  "      event('auth', { ok: true, profile: profile(session.user) });",
  "    } catch (error) { event('auth', { ok: false, error: error.message || 'Не удалось войти через GitHub.' }); }",
  "  });"
].join('\n'));
bridge = bridge.replace("var target = PREFIX + '/engine' + url.pathname + url.search;", "var target = PREFIX + '/engine' + url.pathname + url.search;");
bridge = bridge.replace("init.credentials = 'same-origin';", "init.credentials = 'omit';");
bridge = replaceRequired(bridge,
  "  setInterval(function () { callbacks.visibility.forEach(function (fn) { try { fn(!document.hidden); } catch (_) {} }); }, 15000);",
  "  window.addEventListener('storage', function (change) { if (change.key !== token) return; try { session = JSON.parse(change.newValue || 'null'); accountStatus().then(function (value) { if (value.signedIn) event('auth', { ok: true, profile: value.profile }); }); } catch (_) {} });\n  setInterval(function () { callbacks.visibility.forEach(function (fn) { try { fn(!document.hidden); } catch (_) {} }); }, 15000);",
  'cross-tab sign-in');

const noops = [
  "  var unsupported = ['minimizeWindow','maximizeWindow','closeWindow','setZoomFactor','setWindowButtonsVisible','discordRpcSetEnabled','discordRpcUpdate','discordRpcClear','discordRpcReconnect','setTrayOnClose','getMultiInstance','setMultiInstance','getGlobalShortcuts','setGlobalShortcuts','setMediaKeys','mediaKeysActive','toggleMiniWindow','setMiniLyrics','installLauncher','updateAction','installUpdateNow','restartApp','setAppProxy','openLogsFolder','clearCache','getCacheSize','getDataDir','getDownloadDir','pickDataDir','pickDownloadDir','setDataDir','setDownloadDir','resetDownloadDir','savePlaylistsJson','accountExport','accountImport','googleLogin','googleLogout','googleImportLibrary','youtubePlaybackLogout','youtubePlaybackStatus','youtubePlaybackLogin'];",
  "  unsupported.forEach(function (name) { if (!api[name]) api[name] = function () { return Promise.resolve(false); }; });",
  "  api.getAppVersion = function () { return Promise.resolve('Riff Music Web'); };",
  "  api.getAudioOutputInfo = function () { return Promise.resolve({ deviceName: 'Системный выход браузера', deviceId: 'default' }); };",
  "  api.getDiagnostics = function () { return Promise.resolve('Riff Music Web'); };",
  "  api.readCacheFile = function () { return Promise.resolve(null); }; api.writeCacheFile = function () {};",
  "  api.pickLocalFiles = function () { return new Promise(function (resolve) { var input = document.createElement('input'); input.type = 'file'; input.accept = 'audio/*,.mp3,.m4a,.aac,.flac,.wav,.ogg,.opus'; input.multiple = true; function parseName(raw) { var base = String(raw || '').replace(/\\.[^.]+$/, '').replace(/\\s+/g, ' ').trim(); if (!base) return { artist: 'Локальный файл', title: 'Трек' }; var noUnder = base.indexOf(' ') >= 0 ? base : base.replace(/_/g, ' ').trim(); var stripped = noUnder.replace(/^\\d{1,3}(?:\\.|\\)|\\s*-\\s+)\\s*/, function (m) { var rest = noUnder.slice(m.length); return /\\s[-–—]\\s/.test(rest) ? '' : m; }).trim(); var m = stripped.match(/^(.{2,80}?)\\s+[-–—]\\s+(.{1,160})$/); if (m && !/^\\d+$/.test(m[1].trim())) return { artist: m[1].trim(), title: m[2].trim() }; return { artist: 'Локальный файл', title: stripped || base }; } async function readId3(file) { try { var buf = await file.slice(0, Math.min(file.size || 0, 131072)).arrayBuffer(); var u8 = new Uint8Array(buf); if (u8.length < 10 || u8[0] !== 73 || u8[1] !== 68 || u8[2] !== 51) return null; var ver = u8[3]; if (ver < 3 || ver > 4) return null; var tagSize = ((u8[6] & 0x7f) << 21) | ((u8[7] & 0x7f) << 14) | ((u8[8] & 0x7f) << 7) | (u8[9] & 0x7f); var pos = 10, end = Math.min(u8.length, 10 + tagSize); if ((u8[5] & 0x40) && pos + 4 <= end) { var ext = ver === 4 ? (((u8[pos] & 0x7f) << 21) | ((u8[pos + 1] & 0x7f) << 14) | ((u8[pos + 2] & 0x7f) << 7) | (u8[pos + 3] & 0x7f)) : ((u8[pos] << 24) | (u8[pos + 1] << 16) | (u8[pos + 2] << 8) | u8[pos + 3]); pos += ext + (ver === 4 ? 0 : 4); } function decText(enc, bytes) { if (!bytes.length) return ''; var out = ''; if (enc === 1 && bytes.length >= 2) { var le = bytes[0] === 0xff && bytes[1] === 0xfe; var be = bytes[0] === 0xfe && bytes[1] === 0xff; out = new TextDecoder(be ? 'utf-16be' : 'utf-16le').decode((le || be) ? bytes.subarray(2) : bytes); } else if (enc === 2) { out = new TextDecoder('utf-16be').decode(bytes); } else if (enc === 3) { out = new TextDecoder('utf-8').decode(bytes); } else { try { out = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (_) { try { out = new TextDecoder('windows-1251').decode(bytes); } catch (__) { out = new TextDecoder('latin1').decode(bytes); } } } return out.replace(/\\u0000+/g, '').trim(); } var meta = {}; while (pos + 10 <= end) { var id = String.fromCharCode(u8[pos], u8[pos + 1], u8[pos + 2], u8[pos + 3]); if (!/^[A-Z0-9]{4}$/.test(id)) break; var fsize = ver === 4 ? (((u8[pos + 4] & 0x7f) << 21) | ((u8[pos + 5] & 0x7f) << 14) | ((u8[pos + 6] & 0x7f) << 7) | (u8[pos + 7] & 0x7f)) : (((u8[pos + 4] & 0xff) << 24) | ((u8[pos + 5] & 0xff) << 16) | ((u8[pos + 6] & 0xff) << 8) | (u8[pos + 7] & 0xff)); if (fsize <= 0 || pos + 10 + fsize > u8.length) break; if ((id === 'TIT2' || id === 'TPE1' || id === 'TALB') && fsize > 1) { meta[id] = decText(u8[pos + 10], u8.subarray(pos + 11, pos + 10 + fsize)); } pos += 10 + fsize; } return (meta.TIT2 || meta.TPE1 || meta.TALB) ? meta : null; } catch (_) { return null; } } input.onchange = async function () { var files = Array.from(input.files || []); var out = await Promise.all(files.map(async function (file, index) { var url = URL.createObjectURL(file); var fromName = parseName(file.name); var tags = await readId3(file); var title = (tags && tags.TIT2) || fromName.title; var artist = (tags && tags.TPE1) || fromName.artist; var album = (tags && tags.TALB) || ''; return { id: 'web-local-' + file.lastModified + '-' + index, name: title, title: title, artist: artist, album: album, path: url, filePath: url, url: url, platform: 'local', source: 'local', isLocal: true, _parsedTaste: !!(artist && artist !== 'Локальный файл'), size: file.size, mimeType: file.type }; })); resolve(out); }; input.click(); }); };",
  "  api.pickLocalFolder = function () { return Promise.resolve([]); }; api.importAudioFiles = function () { return Promise.resolve([]); }; api.rescanLocalMetadata = function () { return Promise.resolve([]); };",
  "  api.pickMedia = function () { return new Promise(function (resolve) { var input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*,video/*'; input.onchange = function () { resolve(input.files && input.files[0] ? URL.createObjectURL(input.files[0]) : null); }; input.click(); }); };",
  "  api.listThemes = function () { return Promise.resolve([]); }; api.listPlugins = function () { return Promise.resolve([]); }; api.getAppCss = function () { return Promise.resolve(''); };",
  "  api.onWelcomeResult = function () {}; api.onUpdateAvailable = function () {}; api.onUpdateDownloaded = function () {}; api.onUpdateProgress = function () {}; api.onUpdateReady = function () {}; api.onUpdateError = function () {}; api.onUpdateNotAvailable = function () {};",
  "  if ('serviceWorker' in navigator && location.protocol === 'https:') { var hadSwCtrl = !!navigator.serviceWorker.controller, swReloaded = false; navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadSwCtrl && !swReloaded) { swReloaded = true; location.reload(); } }); navigator.serviceWorker.register('./sw.js?v=34', { scope: './', updateViaCache: 'none' }).then(function (reg) { try { reg.update(); } catch (_) {} }).catch(function (error) { console.warn('[Riff] Offline shell unavailable', error); }); }"
].join('\n');
bridge = replaceRequired(bridge, "  window.addEventListener('riff-tv-media', function (eventMessage) {", noops + "\n  window.addEventListener('riff-tv-media', function (eventMessage) {", 'web capabilities');
fs.writeFileSync(path.join(output, 'riff-web-bridge.js'), bridge);

fs.writeFileSync(path.join(output, 'mobile-web.css'), fs.readFileSync(path.join(__dirname, 'riff-mobile-web.css'), 'utf8'));
fs.appendFileSync(path.join(output, 'mobile-web.css'), [
  '',
  'html.riff-web #platform-yt, html.riff-web #platform-sc, html.riff-web #engine-api-menu .m3-dropdown-option[data-value="youtube"], html.riff-web #engine-api-menu .m3-dropdown-option[data-value="soundcloud"], html.riff-web #select-engine-api option[value="youtube"], html.riff-web #select-engine-api option[value="soundcloud"], html.riff-web #setting-show-yt-platform, html.riff-web #card-yt-import, html.riff-web #card-sc-import, html.riff-web .btn-open-link-import[data-platform="youtube"], html.riff-web .btn-open-link-import[data-platform="soundcloud"], html.riff-web .cpm-service-row[data-platform="youtube"], html.riff-web .cpm-service-row[data-platform="soundcloud"] { display: none !important; }',
  'html.riff-web #platform-ytm { display: flex !important; }'
].join('\n'));

fs.writeFileSync(path.join(output, 'mobile-web.js'), fs.readFileSync(path.join(__dirname, 'riff-mobile-web.js'), 'utf8'));
fs.writeFileSync(path.join(output, 'oauth-callback.html'), fs.readFileSync(path.join(__dirname, 'riff-oauth-callback.html'), 'utf8'));
fs.writeFileSync(path.join(output, 'oauth-callback.js'), fs.readFileSync(path.join(__dirname, 'riff-oauth-callback.js'), 'utf8'));
fs.writeFileSync(path.join(output, 'manifest.webmanifest'), JSON.stringify({
  id: './', name: 'Riff Music', short_name: 'Riff', description: 'Музыка, плейлисты и тексты песен.',
  start_url: './', scope: './', display: 'standalone', orientation: 'portrait', background_color: '#0b0b0e', theme_color: '#0b0b0e',
  icons: [{ src: './assets/riff-app-icon-v2.png?v=19', sizes: '1024x1024', type: 'image/png', purpose: 'any maskable' }]
}, null, 2));
fs.writeFileSync(path.join(output, 'sw.js'), [
  "'use strict';",
  "var CACHE = 'riff-music-shell-v33';",
  "var SHELL = ['./', './index.html', './styles.css', './mobile-web.css', './app.js', './audio.js', './defaults.json', './lyrics-rtl.js', './shapes.js', './track-sort.js', './riff-web-bridge.js', './mobile-web.js', './oauth-callback.html', './oauth-callback.js', './manifest.webmanifest', './assets/hls.min.js', './assets/riff-web-mark.png', './assets/riff-app-icon-v2.png'];",
  "self.addEventListener('install', function (event) { event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });",
  "self.addEventListener('activate', function (event) { event.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (key) { return key.indexOf('riff-music-shell-') === 0 && key !== CACHE; }).map(function (key) { return caches.delete(key); })); }).then(function () { return self.clients.claim(); })); });",
  "self.addEventListener('fetch', function (event) { var request = event.request; var url = new URL(request.url); if (request.method !== 'GET' || url.origin !== self.location.origin) return; if (request.mode === 'navigate') { event.respondWith(fetch(request).then(function (response) { var copy = response.clone(); caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); }); return response; }).catch(function () { return caches.match('./index.html'); })); return; } if (url.pathname.indexOf(new URL('./', self.registration.scope).pathname) !== 0) return; event.respondWith(caches.match(request).then(function (cached) { return cached || fetch(request).then(function (response) { if (response.ok) { var copy = response.clone(); caches.open(CACHE).then(function (cache) { cache.put(request, copy); }); } return response; }); })); });"
].join('\n'));

console.log('Built Riff Music web app at ' + path.relative(root, output));
require('./riff-pages-finalize.cjs');
for (const d of ['s','.well-known']) fs.mkdirSync(path.join(output,d),{recursive:true});
fs.writeFileSync(path.join(output,'.well-known/assetlinks.json'),JSON.stringify([{"relation": ["delegate_permission/common.handle_all_urls"], "target": {"namespace": "android_app", "package_name": "io.github.rootscripts.riff.android", "sha256_cert_fingerprints": ["61:D6:A5:50:C7:49:2B:88:60:CA:1C:D3:37:46:5C:D4:68:1A:44:C3:6B:F8:EC:DA:A5:D5:C9:02:1F:DD:96:1A"]}}]));
fs.writeFileSync(path.join(output,'s/index.html'),`<!doctype html><meta charset=utf-8><title>Riff Music</title><body style="background:black"><script>location.replace('/#riff='+location.search.slice(1))</script>`);

