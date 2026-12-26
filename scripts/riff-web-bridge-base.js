/* Oracle/Electron compatibility bridge for the original desktop renderer. */
(function () {
  'use strict';
  var PREFIX = '/api/riff/tv';
  var rawGet = Storage.prototype.getItem;
  var rawSet = Storage.prototype.setItem;
  var rawRemove = Storage.prototype.removeItem;
  var rawClear = Storage.prototype.clear;
  var token = 'riff_tv_session_v1';
  var deviceKey = 'riff_tv_device_id_v1';
  var callbacks = { auth: [], favorites: [], visibility: [], media: [], youtube: [] };
  function randomId() { var bytes = new Uint8Array(16); crypto.getRandomValues(bytes); return Array.from(bytes).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
  var deviceId = rawGet.call(localStorage, deviceKey) || ('tv_' + randomId());
  rawSet.call(localStorage, deviceKey, deviceId);
  var session = null;
  try { session = JSON.parse(rawGet.call(localStorage, token) || 'null'); } catch (_) {}

  var edgeState = { token: '', expiresAt: 0, pending: null };
  function clearEdgeToken() { edgeState.token = ''; edgeState.expiresAt = 0; edgeState.pending = null; }
  function notifySubscriptionRequired(body) {
    clearEdgeToken();
    window.dispatchEvent(new CustomEvent('riff:subscription-required', { detail: { message: (body && body.error) || 'Подписка Riff не активна. Оформи или продли доступ в @Rifflrc_bot.' } }));
  }
  function saveSession(value) { session = value || null; if (!session) clearEdgeToken(); if (session) rawSet.call(localStorage, token, JSON.stringify(session)); else rawRemove.call(localStorage, token); }
  function baseHeaders(extra) { var h = new Headers(extra || {}); if (session && session.access_token) h.set('Authorization', 'Bearer ' + session.access_token); return h; }
  async function request(url, options) {
    options = options || {};
    var headers = baseHeaders(options.headers);
    if (options.body != null && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    var res = await fetch(url, Object.assign({}, options, { headers: headers, cache: 'no-store' }));
    var body = await res.json().catch(function () { return {}; });
    if (res.status === 402 || (body && body.code === 'SUBSCRIPTION_REQUIRED' && res.status === 402)) { notifySubscriptionRequired(body); }
    if (!res.ok) throw new Error(body.msg || body.error_description || body.message || body.error || ('HTTP ' + res.status));
    return body;
  }
  async function fetchEdgeToken(force) {
    if (!force && edgeState.token && edgeState.expiresAt - Date.now() > 45000) return edgeState.token;
    if (!force && edgeState.pending) return edgeState.pending;
    edgeState.pending = (async function () {
      var access = await accessToken();
      if (!access) throw new Error('Войди в аккаунт Riff.');
      var data = await request('/api/riff/edge-token', { headers: { Authorization: 'Bearer ' + access } });
      if (!data || !data.edgeToken) { notifySubscriptionRequired(data); throw new Error('Подписка Riff не активна.'); }
      edgeState.token = data.edgeToken;
      edgeState.expiresAt = Number(data.edgeTokenExpiresAt || (Date.now() + 240000));
      return edgeState.token;
    })().finally(function () { edgeState.pending = null; });
    return edgeState.pending;
  }
  function profile(user) {
    if (!user || !user.id) return null;
    var m = user.user_metadata || {};
    return { id: user.id, name: m.full_name || m.name || [m.first_name, m.last_name].filter(Boolean).join(' ') || m.username || user.email || 'Riff', username: m.username || m.user_name || '', avatar: m.avatar_url || m.photo_url || '', provider: user.app_metadata && user.app_metadata.provider || 'account' };
  }
  async function accessToken() {
    if (!session || !session.access_token) return null;
    if (Number(session.expires_at || 0) <= Date.now() / 1000 + 60 && session.refresh_token) {
      var updated = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { Authorization: '' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
      updated.expires_at = Math.floor(Date.now() / 1000) + Number(updated.expires_in || 3600);
      saveSession(Object.assign({}, session, updated, { user: updated.user || session.user }));
    }
    return session && session.access_token;
  }
  async function accountStatus() {
    var access = await accessToken();
    if (!access) return { signedIn: false, profile: null };
    try {
      var user = await request('/auth/v1/user');
      session.user = user; saveSession(session);
      return { signedIn: true, profile: profile(user) };
    } catch (e) {
      if (session && session.user) return { signedIn: true, profile: profile(session.user), offline: true };
      return { signedIn: false, profile: null };
    }
  }
  async function syncFavorites(storage) {
    if (!await accessToken()) throw new Error('Войди в аккаунт Riff.');
    storage = storage || {};
    async function readRows() {
      var rows = [];
      var pageSize = 500;
      for (var offset = 0; ; offset += pageSize) {
        var page = (await request('/api/riff/sync?limit=' + pageSize + '&offset=' + offset)).rows || [];
        rows = rows.concat(page);
        if (page.length < pageSize) return rows;
      }
    }
    var remote = await readRows();
    var byKey = new Map(remote.map(function (r) { return [r.key, r.value]; }));
    var favorites = Array.isArray(storage.devsize_favorites) ? storage.devsize_favorites : [];
    var edits = Array.isArray(storage.riff_favorite_changes) ? storage.riff_favorite_changes : [];
    var owner = session && session.user && session.user.id;
    var changes = [];
    function parseStorage(key) { try { var value = storage[key]; return typeof value === 'string' ? JSON.parse(value) : value; } catch (_) { return null; } }
    async function keyFor(track, prefix) {
      var artist = String(track.artist || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]/gu, '');
      var title = String(track.title || '').toLowerCase().replace(/ё/g, 'е').replace(/\.(mp3|m4a|flac|wav|ogg)$/i, '').replace(/[^\p{L}\p{N}]/gu, '');
      var bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(artist + '\n' + title));
      return prefix + Array.from(new Uint8Array(bytes)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
    }
    for (var track of favorites.slice(-250)) {
      if (!track || !track.title || track.isLocal || track.platform === 'local') continue;
      var key = await keyFor(track, 'favorite:');
      if (byKey.get(key) && byKey.get(key).selected === true) continue;
      changes.push({ key: key, value: { title: track.title, artist: track.artist || '', selected: true, addedAt: Number(track.addedAt || Date.now()), track: track } });
    }
    for (var edit of edits) {
      var item = edit && edit.track;
      if (!item || !item.title || typeof edit.selected !== 'boolean') continue;
      if (owner && edit.owner && edit.owner !== owner) continue;
      var editKey = await keyFor(item, 'favorite:');
      if (byKey.get(editKey) && byKey.get(editKey).selected === edit.selected) continue;
      changes.push({ key: editKey, value: { title: item.title, artist: item.artist || '', selected: edit.selected, addedAt: edit.selected ? Number(edit.addedAt || Date.now()) : undefined, track: item } });
    }
    var history = Array.isArray(storage.devsize_history) ? storage.devsize_history : [];
    for (var played of history.slice(0, 80)) {
      if (!played || !played.title || !played.artist || played.isLocal || played.platform === 'local') continue;
      var playKey = await keyFor(played, 'play:');
      var forTaste = played.forTaste !== false;
      var existingPlay = byKey.get(playKey);
      if (!existingPlay || (existingPlay.forTaste === false && forTaste)) {
        changes.push({ key: playKey, value: { track: played, playedAt: Number(played.playedAt || played.timestamp || Date.now()), forTaste: forTaste } });
      }
    }
    var localDislikes = parseStorage('riff_apk_dislikes_v1');
    if (Array.isArray(localDislikes)) {
      for (var disliked of localDislikes.slice(0, 200)) {
        if (!disliked || !disliked.title || !disliked.artist || disliked.isLocal || disliked.platform === 'local') continue;
        var ratingKey = await keyFor(disliked, 'rating:');
        var favPeerKey = ratingKey.replace(/^rating:/, 'favorite:');
        if (byKey.get(favPeerKey) && byKey.get(favPeerKey).selected === true) continue;
        if (byKey.get(ratingKey) && Number(byKey.get(ratingKey).value) === -1) continue;
        changes.push({ key: ratingKey, value: { value: -1, track: disliked } });
      }
    }
    var localSearches = parseStorage('riff_search_taste_v1');
    var remoteSearches = byKey.get('recommendation:searches');
    var remoteSearchItems = Array.isArray(remoteSearches && remoteSearches.items) ? remoteSearches.items : [];
    if (localSearches && Array.isArray(localSearches.items) && localSearches.items.length) {
      var searchMap = new Map();
      localSearches.items.concat(remoteSearchItems).forEach(function (entry) {
        if (!entry || !entry.query) return;
        var qKey = String(entry.query).trim().replace(/\s+/g, ' ').toLowerCase();
        var prev = searchMap.get(qKey);
        if (!prev || Number(entry.at || 0) > Number(prev.at || 0)) searchMap.set(qKey, entry);
      });
      var mergedSearches = Array.from(searchMap.values()).sort(function (a, b) { return Number(b.at || 0) - Number(a.at || 0); }).slice(0, 24);
      if (!remoteSearchItems.length || Number(mergedSearches[0] && mergedSearches[0].at || 0) > Number(remoteSearchItems[0] && remoteSearchItems[0].at || 0)) {
        changes.push({ key: 'recommendation:searches', value: { items: mergedSearches } });
      }
    }
    var wave = null;
    try { wave = typeof storage.riff_my_wave_cache === 'string' ? JSON.parse(storage.riff_my_wave_cache) : storage.riff_my_wave_cache; } catch (_) {}
    if (wave && Array.isArray(wave.tracks) && wave.tracks.length && Number(wave.ts) > Number(byKey.get('music:wave') && byKey.get('music:wave').generatedAt || 0)) {
      changes.push({ key: 'music:wave', value: { generatedAt: Number(wave.ts), origin: wave.origin || (api.platform === 'web' ? 'web' : 'desktop'), tracks: wave.tracks.slice(0, 50) } });
    }
    var daily = parseStorage('riff_daily_mixes');
    var oldDaily = byKey.get('music:daily-mixes');
    if (daily && daily.owner === owner && /^\d{4}-\d{2}-\d{2}$/.test(daily.day || '') && daily.day >= String(oldDaily && oldDaily.day || '') && Number(daily.generatedAt) > Number(oldDaily && oldDaily.generatedAt || 0) && Array.isArray(daily.mixes)) {
      var dailyValue = { day: daily.day, generatedAt: Number(daily.generatedAt), mixes: daily.mixes.map(function (mix) { return { id: mix.id, title: mix.title, artists: mix.artists, tracks: (mix.tracks || []).filter(function (t) { return t && t.title && t.artist && !t.isLocal && t.platform !== 'local' && t.source !== 'local'; }).slice(0, 40) }; }).filter(function (mix) { return mix.tracks.length; }) };
      if (dailyValue.mixes.length && JSON.stringify(dailyValue).length < 60000) changes.push({ key: 'music:daily-mixes', value: dailyValue });
    }
    var context = parseStorage('riff_recommendation_context');
    if (context && context.profile && Array.isArray(context.profile.seeds)) changes.push({ key: 'recommendation:context', value: { profile: context.profile, avoid: context.avoid || { ids: [], keys: [], artists: [] } } });
    ['riff_platform', 'riff_lyrics_source'].forEach(function (key) {
      var value = storage[key];
      if (typeof value === 'string') changes.push({ key: key === 'riff_platform' ? 'setting:source' : 'setting:karaokeProvider', value: { value: value } });
    });
    var sharedLyrics = parseStorage('riff_shared_lyrics');
    if (sharedLyrics && sharedLyrics.track && sharedLyrics.track.title && Array.isArray(sharedLyrics.lines) && sharedLyrics.lines.length) {
      var lyricsKey = await keyFor(sharedLyrics.track, 'lyrics:');
      changes.push({ key: lyricsKey, value: { provider: sharedLyrics.provider || 'auto', lines: sharedLyrics.lines.slice(0, 500), track: sharedLyrics.track } });
    }
    changes = changes.filter(function (change) { try { return JSON.stringify(change.value).length < 60000; } catch (_) { return false; } });
    for (var i = 0; i < changes.length; i += 100) await request('/api/riff/sync', { method: 'POST', body: JSON.stringify({ changes: changes.slice(i, i + 100) }) });
    if (changes.length) remote = await readRows();
    var remoteByKey = new Map(remote.map(function (r) { return [r.key, r.value]; }));
    var favoriteRows = remote.filter(function (r) { return r.key.indexOf('favorite:') === 0 && r.value && r.value.selected === true; }).map(function (r) { return Object.assign({}, r.value.track || {}, { title: r.value.title || r.value.track && r.value.track.title, artist: r.value.artist || r.value.track && r.value.track.artist, addedAt: Number(r.value.addedAt || r.value.track && r.value.track.addedAt || 0) }); });
    var historyRows = remote.filter(function (r) { return r.key.indexOf('play:') === 0; }).map(function (r) { return Object.assign({}, r.value.track || {}, { playedAt: r.value.playedAt, forTaste: r.value.forTaste !== false }); }).sort(function (a, b) { return Number(b.playedAt) - Number(a.playedAt); }).slice(0, 80);
    var dislikeRows = remote.filter(function (r) { return r.key.indexOf('rating:') === 0 && r.value && Number(r.value.value) === -1 && r.value.track && !(remoteByKey.get(r.key.replace(/^rating:/, 'favorite:')) || {}).selected; }).map(function (r) { return r.value.track; });
    var searchRow = remote.find(function (r) { return r.key === 'recommendation:searches'; });
    var searchTasteItems = Array.isArray(searchRow && searchRow.value && searchRow.value.items) ? searchRow.value.items : [];
    var playlistArtistSeen = new Set();
    var playlistTasteRows = [];
    remote.filter(function (r) { return r.key.indexOf('playlist:') === 0 || r.key.indexOf('playlist-part:') === 0; }).forEach(function (r) {
      var list = Array.isArray(r.value && r.value.tracks) ? r.value.tracks : [];
      for (var j = 0; j < list.length && playlistTasteRows.length < 40; j++) {
        var tr = list[j];
        if (!tr || !tr.artist || !tr.title || tr.source === 'local' || tr.platform === 'local') continue;
        var aKey = String(tr.artist).trim().toLowerCase();
        if (!aKey || playlistArtistSeen.has(aKey)) continue;
        playlistArtistSeen.add(aKey);
        playlistTasteRows.push(tr);
      }
    });
    var waveRow = remote.find(function (r) { return r.key === 'music:wave'; });
    var dailyRow = remote.find(function (r) { return r.key === 'music:daily-mixes'; });
    var contextRow = remote.find(function (r) { return r.key === 'recommendation:context'; });
    var lyrics = remote.filter(function (r) { return r.key.indexOf('lyrics:') === 0; }).map(function (r) { return r.value; });
    if (dailyRow && dailyRow.value && dailyRow.value.mixes) {
      try { localStorage.setItem('riff_daily_mixes', JSON.stringify(Object.assign({}, dailyRow.value, { owner: owner }))); window.HomeCache && window.HomeCache.set('daily_mixes', Object.assign({}, dailyRow.value, { owner: owner })); } catch (_) {}
    }
    return { owner: owner, favorites: favoriteRows, count: favoriteRows.length, history: historyRows, dislikes: dislikeRows, searchTaste: searchTasteItems, playlistTaste: playlistTasteRows, recommendationContext: contextRow && contextRow.value, favoriteEditIds: edits.map(function (e) { return e.id; }), wave: waveRow && waveRow.value, dailyMixes: dailyRow && dailyRow.value, source: (remote.find(function (r) { return r.key === 'setting:source'; }) || {}).value && (remote.find(function (r) { return r.key === 'setting:source'; }) || {}).value.value, karaokeProvider: (remote.find(function (r) { return r.key === 'setting:karaokeProvider'; }) || {}).value && (remote.find(function (r) { return r.key === 'setting:karaokeProvider'; }) || {}).value.value, lyrics: lyrics };
  }
  function event(name, value) { (callbacks[name] || []).forEach(function (fn) { try { fn(value); } catch (_) {} }); }
  var api = window.electronAPI = {
    platform: 'tizen-tv', isWindows: false, serverToken: 'oracle-tv-bridge',
    getServerPort: function () { return Promise.resolve(38472); },
    storageInitSync: function () { var out = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k !== token && k !== deviceKey) out[k] = rawGet.call(localStorage, k); } return out; },
    storageSaveSync: function (data) { try { rawClear.call(localStorage); Object.keys(data || {}).forEach(function (k) { rawSet.call(localStorage, k, String(data[k])); }); rawSet.call(localStorage, token, JSON.stringify(session)); rawSet.call(localStorage, deviceKey, deviceId); return true; } catch (_) { return false; } },
    storageSaveBatch: function (data) { return api.storageSaveSync(data); },
    cloudAccountStatus: accountStatus,
    cloudTelegramLogin: async function (code) {
      var redeemed = await request('/functions/v1/redeem-telegram-code', { method: 'POST', body: JSON.stringify({ code: String(code || '') }) });
      if (!redeemed.token_hash) throw new Error('Не удалось получить подтверждение Telegram. Запроси новый код.');
      var value = await request('/auth/v1/verify', { method: 'POST', headers: { Authorization: '' }, body: JSON.stringify({ token_hash: redeemed.token_hash, type: redeemed.type || 'magiclink' }) });
      if (!value.access_token || !value.user) throw new Error('Сервер не вернул данные аккаунта.');
      value.expires_at = Math.floor(Date.now() / 1000) + Number(value.expires_in || 3600); saveSession(value); return profile(value.user);
    },
    cloudGithubLogin: async function () {
      var settings = await request('/auth/v1/settings');
      if (!settings.external || settings.external.github !== true) throw new Error('Вход через GitHub выключен на сервере.');
      var random = new Uint8Array(32); crypto.getRandomValues(random);
      var verifier = btoa(String.fromCharCode.apply(null, random)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
      var digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      var challenge = btoa(String.fromCharCode.apply(null, new Uint8Array(digest))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
      var state = Array.from(crypto.getRandomValues(new Uint8Array(24))).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
      rawSet.call(localStorage, 'riff_tv_oauth_v1', JSON.stringify({ verifier: verifier, state: state, created: Date.now() }));
      var url = new URL('/auth/v1/authorize', location.origin); url.searchParams.set('provider', 'github'); url.searchParams.set('redirect_to', location.origin + PREFIX + '/auth/callback'); url.searchParams.set('code_challenge', challenge); url.searchParams.set('code_challenge_method', 's256'); url.searchParams.set('state', state);
      var popup = window.open(url.toString(), 'riff-github-login', 'popup,width=650,height=760');
      if (!popup) location.href = url.toString();
      return { opened: true };
    },
    cloudLogout: async function () { try { if (session && session.access_token) await request('/auth/v1/logout?scope=local', { method: 'POST' }); } catch (_) {} saveSession(null); return true; },
    cloudCheckSubscription: function () { return request('/api/riff/subscription'); },
    cloudGetEdgeToken: function (force) { return fetchEdgeToken(Boolean(force)); },
    cloudSyncFavorites: syncFavorites,
    onCloudAuthResult: function (fn) { callbacks.auth.push(fn); },
    onCloudFavoritesChanged: function (fn) { callbacks.favorites.push(fn); },
    cloudRegisterDevice: async function () { return request('/api/riff/devices', { method: 'POST', body: JSON.stringify({ id: deviceId, name: 'Riff TV', platform: 'tizen-tv' }) }); },
    cloudListDevices: async function () { var value = await request('/api/riff/devices'); return { deviceId: deviceId, devices: value.devices || [] }; },
    cloudSendControl: function (action, target, payload) { return request('/api/riff/devices/' + encodeURIComponent(target) + '/commands', { method: 'POST', body: JSON.stringify({ id: randomId(), action: action, payload: payload || undefined, senderId: deviceId }) }); },
    cloudPollRemoteControl: async function (opts) { var qs = []; if (opts && Number(opts.waitMs) > 0) qs.push('waitMs=' + encodeURIComponent(Math.min(25000, Math.max(500, Math.round(Number(opts.waitMs)))))); if (opts && opts.sinceState !== undefined && opts.sinceState !== null) qs.push('sinceState=' + encodeURIComponent(String(opts.sinceState))); var suffix = qs.length ? ('?' + qs.join('&')) : ''; var value = await request('/api/riff/devices/' + encodeURIComponent(deviceId) + '/commands' + suffix, opts && Number(opts.waitMs) > 0 ? { signal: AbortSignal.timeout(Math.min(35000, Number(opts.waitMs) + 10000)) } : undefined); return { command: value.command || null, devices: value.devices || [], stateVersion: value.stateVersion }; },
    cloudPublishPlayback: function (playback) { return request('/api/riff/devices/' + encodeURIComponent(deviceId) + '/playback', { method: 'POST', body: JSON.stringify(playback || {}) }); },
    cloudAckRemoteControl: function (id) { return request('/api/riff/devices/' + encodeURIComponent(deviceId) + '/commands/' + encodeURIComponent(id) + '/ack', { method: 'POST', body: '{}' }); },
    openExternal: function (url) { window.open(url, '_blank', 'noopener'); }, logError: function (level, message) { console.warn('[Riff]', level, message); },
    onWindowVisibility: function (fn) { callbacks.visibility.push(fn); }, onMediaCommand: function (fn) { callbacks.media.push(fn); }, onMediaControl: function (fn) { callbacks.media.push(fn); },
    onYoutubePlaybackAuth: function (fn) { callbacks.youtube.push(fn); },
  };
  window.addEventListener('riff-tv-media', function (eventMessage) {
    if (eventMessage.detail === 'stop') {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'MediaStop', code: 'MediaStop', bubbles: true }));
      return;
    }
    callbacks.media.forEach(function (fn) { try { fn(eventMessage.detail); } catch (_) {} });
  });

  window.addEventListener('message', async function (eventMessage) {
    if (eventMessage.origin !== location.origin || !eventMessage.data || eventMessage.data.type !== 'riff-oauth') return;
    try {
      if (eventMessage.data.error) throw new Error(eventMessage.data.error);
      var saved = JSON.parse(rawGet.call(localStorage, 'riff_tv_oauth_v1') || 'null');
      if (!saved || Date.now() - saved.created > 600000 || eventMessage.data.state !== saved.state) throw new Error('Проверка GitHub-входа не прошла.');
      var value = await request('/auth/v1/token?grant_type=pkce', { method: 'POST', headers: { Authorization: '' }, body: JSON.stringify({ auth_code: eventMessage.data.code, code_verifier: saved.verifier }) });
      value.expires_at = Math.floor(Date.now() / 1000) + Number(value.expires_in || 3600); saveSession(value); rawRemove.call(localStorage, 'riff_tv_oauth_v1');
      event('auth', { ok: true, profile: profile(value.user) });
    } catch (error) { event('auth', { ok: false, error: error.message || 'Не удалось войти через GitHub.' }); }
  });

  var originalFetch = window.fetch.bind(window);
  window.fetch = async function (input, options) {
    var raw = typeof input === 'string' ? input : input && input.url || '';
    if (/^https?:\/\/127\.0\.0\.1:\d+\/api\//i.test(raw)) {
      var url = new URL(raw); var target = PREFIX + '/engine' + url.pathname + url.search;
      var init = Object.assign({}, options || {}); init.headers = new Headers(init.headers || input && input.headers || {}); init.headers.set('X-Riff-Token', api.serverToken);
      init.credentials = 'same-origin';
      try {
        var storedSession = JSON.parse(rawGet.call(localStorage, token) || 'null');
        if (storedSession && storedSession.access_token && (!session || !session.access_token || session.access_token !== storedSession.access_token)) session = Object.assign({}, session || {}, storedSession);
      } catch (_) {}
      var access = null;
      try { access = await accessToken(); } catch (_) { access = session && session.access_token || null; }
      if (access) {
        init.headers.set('Authorization', 'Bearer ' + access);
        init.headers.set('X-Riff-Access-Token', access);
      }
      return originalFetch(target, init);
    }
    return originalFetch(input, options);
  };

  function callbackPage() {
    var query = new URLSearchParams(location.search); var code = query.get('code') || ''; var state = query.get('state') || ''; var error = query.get('error_description') || query.get('error') || '';
    if (window.opener) window.opener.postMessage({ type: 'riff-oauth', code: code, state: state, error: error }, location.origin);
    document.body.innerHTML = '<main style="font:16px sans-serif;color:#fff;background:#111;height:100vh;display:grid;place-content:center;text-align:center"><b>' + (error ? 'Не удалось войти через GitHub' : 'Вход выполнен. Можно закрыть окно.') + '</b></main>';
    setTimeout(function () { window.close(); }, 500);
  }
  if (location.pathname === PREFIX + '/auth/callback') callbackPage();
  setInterval(function () { callbacks.visibility.forEach(function (fn) { try { fn(!document.hidden); } catch (_) {} }); }, 15000);
})();
