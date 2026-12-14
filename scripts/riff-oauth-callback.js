(function () {
  'use strict';
  var API_ORIGIN = 'https://92.5.154.152.nip.io';
  var SESSION_KEY = 'riff_web_session_v1';
  var OAUTH_KEY = 'riff_web_oauth_v1';
  var status = document.getElementById('status');
  function show(message) { if (status) status.textContent = message; }
  function finish(ok, state, message) {
    if (window.opener) {
      try { window.opener.postMessage({ type: 'riff-oauth', ok: ok, state: state || '', message: message || '' }, location.origin); } catch (_) {}
      if (ok) setTimeout(function () { window.close(); }, 800);
    }
    show(message || (ok ? 'Вход завершён. Это окно можно закрыть.' : 'Не удалось войти. Вернись в Riff и попробуй ещё раз.'));
  }
  (async function () {
    var query = new URLSearchParams(location.search);
    var code = query.get('code') || '';
    var state = query.get('state') || '';
    var error = query.get('error_description') || query.get('error') || '';
    history.replaceState(null, '', location.pathname);
    if (error) return finish(false, state, error);
    if (!code || !state) return finish(false, '', 'Код входа не найден. Вернись в Riff и попробуй ещё раз.');
    try {
      var saved = JSON.parse(localStorage.getItem(OAUTH_KEY) || 'null');
      if (!saved || Date.now() - saved.created > 600000 || state !== saved.state) throw new Error('Ссылка входа устарела. Запусти вход ещё раз.');
      var response = await fetch(API_ORIGIN + '/auth/v1/token?grant_type=pkce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({ auth_code: code, code_verifier: saved.verifier })
      });
      var value = await response.json().catch(function () { return {}; });
      if (!response.ok || !value.access_token || !value.user) throw new Error(value.msg || value.error_description || 'Сервер не подтвердил вход.');
      value.expires_at = Math.floor(Date.now() / 1000) + Number(value.expires_in || 3600);
      localStorage.setItem(SESSION_KEY, JSON.stringify(value));
      localStorage.removeItem(OAUTH_KEY);
      finish(true, state, 'Вход выполнен — возвращаемся в Riff.');
    } catch (error) {
      finish(false, state, error && error.message || 'Не удалось подтвердить вход.');
    }
  })();
})();
