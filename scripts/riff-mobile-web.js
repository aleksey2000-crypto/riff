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
