(function () {
  'use strict';
  document.documentElement.classList.add('riff-web');
  document.documentElement.lang = 'ru';

  function keepFullAppLayout() {
    if (!document.body) return;
    document.body.classList.remove('mini', 'mini-lyrics-on');
  }
  keepFullAppLayout();
  window.addEventListener('resize', keepFullAppLayout, { passive: true });
  if (document.body && 'MutationObserver' in window) {
    new MutationObserver(keepFullAppLayout).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  var audio = document.querySelector('audio');
  if (audio) {
    audio.setAttribute('playsinline', '');
    audio.setAttribute('webkit-playsinline', '');
    audio.preload = 'auto';
  }

  function addWebImportButtons() {
    var actions = document.getElementById('top-nav-profile-actions');
    if (actions && !document.getElementById('btn-web-top-import')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btn-web-top-import';
      btn.className = 'top-import-btn';
      btn.title = 'Импортировать треки и плейлисты';
      btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-4-4 4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg><span>Импорт</span>';
      btn.addEventListener('click', function () {
        var promoOpen = document.getElementById('btn-sb-import-promo-open');
        if (promoOpen) { promoOpen.click(); return; }
        var fallbackBtn = document.getElementById('btn-open-spotify-import');
        if (fallbackBtn) fallbackBtn.click();
      });
      actions.prepend(btn);
    }
    var cpmPane = document.getElementById('cpm-pane-import');
    if (cpmPane && !document.getElementById('btn-cpm-local-files')) {
      var row = document.createElement('button');
      row.type = 'button';
      row.id = 'btn-cpm-local-files';
      row.className = 'cpm-service-row';
      row.innerHTML = '<div style="display:flex;align-items:center;gap:12px;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:#ffda35;"><path d="M12 3v12m-4-4 4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg><span>Файлы с устройства</span></div><span class="cpm-chevron" aria-hidden="true">›</span>';
      row.addEventListener('click', function () {
        var cpm = document.getElementById('create-playlist-modal');
        if (cpm) cpm.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        var cancelBtn = document.getElementById('btn-cancel-new-playlist');
        if (cpm && !cpm.classList.contains('hidden') && cancelBtn) cancelBtn.click();
        var navLocal = document.getElementById('nav-local');
        if (navLocal) navLocal.click();
        var addLocal = document.getElementById('btn-add-local');
        if (addLocal) addLocal.click();
      });
      cpmPane.appendChild(row);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addWebImportButtons, { once: true });
  else addWebImportButtons();

  function bindCoverSwipe() {
    var cover = document.getElementById('playbar-artwork-wrapper');
    if (!cover || cover.dataset.riffSwipeBound === '1') return;
    cover.dataset.riffSwipeBound = '1';
    var startX = 0;
    var startY = 0;
    var pointerId = null;
    cover.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' || event.button !== 0) return;
      startX = event.clientX;
      startY = event.clientY;
      pointerId = event.pointerId;
    }, { passive: true });
    cover.addEventListener('pointerup', function (event) {
      if (pointerId === null || event.pointerId !== pointerId) return;
      pointerId = null;
      var dx = event.clientX - startX;
      var dy = event.clientY - startY;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      var target = document.getElementById(dx < 0 ? 'btn-next' : 'btn-prev');
      if (target && !target.disabled) target.click();
    }, { passive: true });
    cover.addEventListener('pointercancel', function () { pointerId = null; }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindCoverSwipe, { once: true });
  else bindCoverSwipe();

  function addIosInstallHint() {
    var ua = navigator.userAgent || '';
    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua);
    var isStandalone = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    if (!isIOS || !isSafari || isStandalone) return;
    try { if (sessionStorage.getItem('riff-ios-install-hint-dismissed') === '1') return; } catch (_) {}

    var hint = document.createElement('aside');
    hint.className = 'riff-ios-install-hint';
    hint.setAttribute('role', 'note');
    hint.innerHTML = '<span class="riff-ios-install-hint-text">Нажми <strong>Поделиться</strong> → <strong>На экран «Домой»</strong>, чтобы установить Riff как приложение.</span><button class="riff-ios-install-hint-close" type="button" aria-label="Закрыть подсказку">×</button>';
    hint.querySelector('button').addEventListener('click', function () {
      hint.hidden = true;
      try { sessionStorage.setItem('riff-ios-install-hint-dismissed', '1'); } catch (_) {}
    });
    document.body.appendChild(hint);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addIosInstallHint, { once: true });
  else addIosInstallHint();

  window.addEventListener('pageshow', function () {
    document.documentElement.classList.add('riff-web');
  });

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    window.__riffInstallPrompt = event;
  });
})();
