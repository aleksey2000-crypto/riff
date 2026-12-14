(function () {
  'use strict';
  document.documentElement.classList.add('riff-web');
  document.documentElement.lang = 'ru';

  var audio = document.querySelector('audio');
  if (audio) {
    audio.setAttribute('playsinline', '');
    audio.setAttribute('webkit-playsinline', '');
  }

  window.addEventListener('pageshow', function () {
    document.documentElement.classList.add('riff-web');
  });

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    window.__riffInstallPrompt = event;
  });
})();
