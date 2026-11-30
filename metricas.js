/**
 * metricas.js — avisa a Google Analytics cuando alguien abre WhatsApp desde la página.
 *
 * Manda el evento "contacto_whatsapp" con:
 *   origen: de dónde lo tocó (boton-flotante, pie, carrito-catalogo, stkrWA, packs, servicios…)
 *   pagina: la página donde estaba (/, /catalogo.html, /trabajos.html)
 *
 * Cubre solo:
 *   - todos los links a wa.me (botón flotante, "Pedir", pie, modal de trabajos,
 *     "Enviar por WhatsApp" de la calculadora del inicio)
 *   - los window.open a WhatsApp, que llaman a window.agWhatsApp(origen)
 *     (carrito del catálogo y formulario de presupuesto)
 *
 * En Analytics: Administrar › Eventos › marcar "contacto_whatsapp" como evento clave.
 */
(function () {
  function avisar(origen) {
    if (typeof gtag !== 'function') return;
    gtag('event', 'contacto_whatsapp', { origen: origen, pagina: location.pathname });
  }
  window.agWhatsApp = avisar;

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (!a) return;
    var seccion = a.closest('section[id]');
    var origen = a.classList.contains('wa-float') ? 'boton-flotante'
      : a.id ? a.id
      : a.closest('footer') ? 'pie'
      : seccion ? seccion.id
      : 'otro';
    avisar(origen);
  }, true);
})();
