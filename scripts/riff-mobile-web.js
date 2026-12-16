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
