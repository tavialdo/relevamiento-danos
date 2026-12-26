/* Se ejecuta antes que todo: tema y manifiesto.
   En iPhone NO se agrega el manifiesto: así, al "Agregar a inicio", el ícono guarda el enlace completo
   (con la invitación). iOS no comparte la memoria de Safari con la app instalada. */
(function () {
  var t = null; try { t = localStorage.getItem('tema'); } catch (e) { }
  if (t) document.documentElement.dataset.tema = t;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios) { var l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l); }
})();
