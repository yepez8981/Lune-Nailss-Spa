(function () {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  navigator.serviceWorker.register('./service-worker.js', { scope: './' }).catch(function (error) {
    console.warn('No se pudo activar el modo instalable de Lune.', error);
  });

  var installPrompt = null;
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installPrompt = event;
    if (document.getElementById('luneInstallApp')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.id = 'luneInstallApp';
    button.className = 'pwa-install-button';
    button.textContent = 'Instalar Lune';
    button.setAttribute('aria-label', 'Instalar Lune Academia en este dispositivo');
    document.body.appendChild(button);
    button.addEventListener('click', function () {
      if (!installPrompt) return;
      installPrompt.prompt();
      installPrompt.userChoice.finally(function () { installPrompt = null; button.remove(); });
    });
  });
  window.addEventListener('appinstalled', function () {
    var button = document.getElementById('luneInstallApp');
    if (button) button.remove();
  });
})();
