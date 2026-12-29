/* SBM TECH · consentimiento de cookies y medición anónima de visitas
   Cookies propias:
   - sbm_consent: necesaria, recuerda si aceptaste o rechazaste (6 meses).
   - sbm_visitor: solo con consentimiento, identificador anónimo para contar visitantes únicos (6 meses).
   No se cargan cookies publicitarias ni píxeles de terceros. */
(function () {
  'use strict';

  var CONSENT_COOKIE = 'sbm_consent';
  var VISITOR_COOKIE = 'sbm_visitor';
  var CONSENT_DAYS = 180;
  var banner = null;

  function readCookie(name) {
    try {
      var prefix = name + '=';
      var parts = document.cookie ? document.cookie.split('; ') : [];
      for (var i = 0; i < parts.length; i += 1) {
        if (parts[i].indexOf(prefix) === 0) return decodeURIComponent(parts[i].slice(prefix.length));
      }
    } catch (error) { /* cookies bloqueadas */ }
    return '';
  }

  function writeCookie(name, value, days) {
    try {
      var maxAge = Math.round(days * 86400);
      var secure = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = name + '=' + encodeURIComponent(value) + '; Max-Age=' + maxAge + '; Path=/; SameSite=Lax' + secure;
    } catch (error) { /* cookies bloqueadas */ }
  }

  function eraseCookie(name) {
    try {
      document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax';
    } catch (error) { /* cookies bloqueadas */ }
  }

  function getConsent() {
    var value = readCookie(CONSENT_COOKIE);
    return value === 'accepted' || value === 'rejected' ? value : '';
  }

  function randomId() {
    try {
      var bytes = new Uint8Array(16);
      if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
        window.crypto.getRandomValues(bytes);
        return Array.prototype.map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      }
    } catch (error) { /* respaldo */ }
    var fallback = '';
    for (var i = 0; i < 32; i += 1) fallback += Math.floor(Math.random() * 16).toString(16);
    return fallback;
  }

  function ensureVisitor() {
    var current = readCookie(VISITOR_COOKIE);
    if (/^[a-f0-9]{16,40}$/i.test(current)) return current.toLowerCase();
    var created = randomId();
    writeCookie(VISITOR_COOKIE, created, CONSENT_DAYS);
    return created;
  }

  function pageSource() {
    var explicit = document.documentElement.getAttribute('data-medidor')
      || (document.body && document.body.getAttribute('data-medidor'));
    if (explicit) return String(explicit).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    var path = String(location.pathname || '/').replace(/\/index\.html$/i, '/').replace(/\.html?$/i, '');
    if (!path || path === '/') return 'inicio';
    return path.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9-]+/g, '-').slice(0, 40).toLowerCase() || 'inicio';
  }

  var pageviewSent = false;
  function trackPageview() {
    if (pageviewSent || getConsent() !== 'accepted') return;
    pageviewSent = true;
    try {
      var payload = JSON.stringify({
        event: 'pageview',
        source: pageSource(),
        visitor: ensureVisitor()
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
      } else if (window.fetch) {
        window.fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true
        }).catch(function () {});
      }
    } catch (error) { /* la medición nunca bloquea la página */ }
  }

  function hideBanner() {
    if (!banner) return;
    banner.hidden = true;
    document.body.classList.remove('cookie-banner-open');
  }

  function acceptCookies() {
    writeCookie(CONSENT_COOKIE, 'accepted', CONSENT_DAYS);
    ensureVisitor();
    hideBanner();
    trackPageview();
  }

  function rejectCookies() {
    writeCookie(CONSENT_COOKIE, 'rejected', CONSENT_DAYS);
    eraseCookie(VISITOR_COOKIE);
    hideBanner();
  }

  function buildBanner() {
    if (banner) return banner;
    banner = document.createElement('section');
    banner.id = 'cookieBanner';
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Preferencias de cookies');
    banner.hidden = true;
    banner.innerHTML = ''
      + '<div class="cookie-banner-inner">'
      + '  <div class="cookie-banner-copy">'
      + '    <p class="cookie-banner-kicker"><i class="fa-solid fa-cookie-bite" aria-hidden="true"></i> Cookies y medición</p>'
      + '    <h2>Tu elección sobre las cookies</h2>'
      + '    <p data-cookie-copy>Usamos una cookie necesaria para recordar tu decisión y, solo si aceptas, una cookie anónima para contar visitas y clics de forma agregada. No usamos publicidad ni píxeles de redes. <a href="/cookies.html">Ver política de cookies</a>.</p>'
      + '  </div>'
      + '  <div class="cookie-banner-actions">'
      + '    <button type="button" class="cookie-btn cookie-btn-primary" data-cookie-accept>Aceptar cookies</button>'
      + '    <button type="button" class="cookie-btn cookie-btn-secondary" data-cookie-reject>Solo necesarias</button>'
      + '    <a class="cookie-btn cookie-btn-link" href="/cookies.html">Política</a>'
      + '  </div>'
      + '</div>';
    document.body.appendChild(banner);
    var acceptBtn = banner.querySelector('[data-cookie-accept]');
    var rejectBtn = banner.querySelector('[data-cookie-reject]');
    if (acceptBtn) acceptBtn.addEventListener('click', acceptCookies);
    if (rejectBtn) rejectBtn.addEventListener('click', rejectCookies);
    return banner;
  }

  function showBanner() {
    var node = buildBanner();
    var current = getConsent();
    var copy = node.querySelector('[data-cookie-copy]');
    if (copy && current) {
      copy.innerHTML = current === 'accepted'
        ? 'Actualmente <strong>aceptaste</strong> las cookies de medición anónima. Puedes cambiar tu elección cuando quieras. No usamos publicidad ni píxeles de redes. <a href="/cookies.html">Ver política de cookies</a>.'
        : 'Actualmente usas <strong>solo las cookies necesarias</strong>. Puedes aceptar la medición anónima cuando quieras. No usamos publicidad ni píxeles de redes. <a href="/cookies.html">Ver política de cookies</a>.';
    }
    node.hidden = false;
    document.body.classList.add('cookie-banner-open');
  }

  function injectSettingsLinks() {
    var footers = document.querySelectorAll('footer');
    for (var i = 0; i < footers.length; i += 1) {
      var footer = footers[i];
      if (footer.querySelector('[data-cookie-settings]')) continue;
      var cookieLink = footer.querySelector('a[href$="cookies.html"]');
      if (!cookieLink) continue;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'cookie-settings-link';
      button.setAttribute('data-cookie-settings', '');
      button.textContent = 'Preferencias de cookies';
      cookieLink.insertAdjacentElement('afterend', button);
    }
  }

  function init() {
    injectSettingsLinks();
    if (!getConsent()) showBanner();
    trackPageview();
  }

  document.addEventListener('click', function (event) {
    var trigger = event.target && event.target.closest ? event.target.closest('[data-cookie-settings]') : null;
    if (!trigger) return;
    event.preventDefault();
    showBanner();
  });

  window.SBMCookies = {
    getConsent: getConsent,
    canMeasure: function () { return getConsent() === 'accepted'; },
    openSettings: showBanner,
    accept: acceptCookies,
    reject: rejectCookies
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
