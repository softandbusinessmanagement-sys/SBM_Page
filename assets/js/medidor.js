/* SBM TECH · medidor de clics de WhatsApp (sin cookies ni datos personales)
   Envía un evento a /api/track cuando el visitante abre WhatsApp desde un enlace o ventana.
   Si la URL trae utm_source / utm_campaign (por ejemplo ?utm_source=tiktok), los agrega al origen
   para saber qué red trajo el clic. Solo se envía si el visitante aceptó la medición. */
(function () {
  'use strict';

  var utmCache;
  function readUtm() {
    if (utmCache !== undefined) return utmCache;
    utmCache = null;
    try {
      var params = new URLSearchParams(location.search);
      function clean(value) {
        return String(value || '').toLowerCase().trim()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 24);
      }
      var source = clean(params.get('utm_source'));
      var campaign = clean(params.get('utm_campaign'));
      if (source) utmCache = { source: source, campaign: campaign };
    } catch (err) { utmCache = null; }
    return utmCache;
  }

  function getSource() {
    var explicit = document.documentElement.getAttribute('data-medidor')
      || (document.body && document.body.getAttribute('data-medidor'));
    var base;
    if (explicit) {
      base = explicit.slice(0, 40);
    } else {
      var path = String(location.pathname || '/').replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
      base = (path === '/' || path === '')
        ? 'inicio'
        : path.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9-]+/g, '-').slice(0, 40).toLowerCase() || 'inicio';
    }
    var utm = readUtm();
    if (!utm) return base;
    var suffix = '-' + utm.source + (utm.campaign ? '-' + utm.campaign : '');
    return (base + suffix).slice(0, 40);
  }

  var lastSent = {};
  function hasConsent() {
    return !!(window.SBMCookies && typeof window.SBMCookies.canMeasure === 'function' && window.SBMCookies.canMeasure());
  }
  function track(event) {
    if (!hasConsent()) return;
    try {
      var source = getSource();
      var key = event + ':' + source;
      var now = Date.now();
      if (lastSent[key] && now - lastSent[key] < 3500) return;
      lastSent[key] = now;
      var payload = JSON.stringify({ event: event, source: source, page: location.pathname });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
      } else if (window.fetch) {
        window.fetch('/api/track', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true
        }).catch(function () {});
      }
    } catch (err) { /* la medición nunca debe bloquear la navegación */ }
  }

  function isWhatsApp(url) {
    return /(?:wa\.me\/|api\.whatsapp\.com|whatsapp\.com\/send|web\.whatsapp\.com\/send)/i.test(String(url || ''));
  }

  document.addEventListener('click', function (e) {
    var target = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (target && isWhatsApp(target.getAttribute('href'))) track('whatsapp');
  }, true);

  /* Los formularios y botones dinámicos usan window.open(url de WhatsApp) */
  var originalOpen = window.open;
  window.open = function (url) {
    if (isWhatsApp(url)) track('whatsapp');
    return originalOpen.apply(this, arguments);
  };
}());
