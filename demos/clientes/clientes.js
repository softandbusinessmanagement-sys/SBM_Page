/* SBM TECH · Interacciones comunes de las demos para clientes */
(function () {
  'use strict';

  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) => Array.from((scope || document).querySelectorAll(selector));

  function setupNav() {
    const toggle = $('.nav-toggle');
    const nav = $('.client-nav');
    if (!toggle || !nav) return;
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function setupYear() {
    $$('[data-year]').forEach((node) => { node.textContent = String(new Date().getFullYear()); });
  }

  function whatsapp(number, message) {
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }

  /* Formularios de reserva: arman el mensaje con lo que eligió la persona. */
  function setupBookings() {
    $$('form[data-booking]').forEach((form) => {
      const status = $('.booking-status', form);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const data = new FormData(form);
        const lines = [];
        for (const [name, value] of data.entries()) {
          const text = String(value || '').trim();
          if (!text) continue;
          const field = form.elements.namedItem(name);
          const label = field && field.dataset && field.dataset.label
            ? field.dataset.label
            : (field && field.labels && field.labels[0] ? field.labels[0].textContent.trim() : name);
          lines.push(`• ${label}: ${text}`);
        }
        const intro = form.dataset.intro || 'Hola, quiero reservar.';
        const message = `${intro}\n\n${lines.join('\n')}\n\n(Enviado desde su página de demostración)`;
        const number = form.dataset.whatsapp;
        if (!number) return;
        window.open(whatsapp(number, message), '_blank', 'noopener');
        if (status) {
          status.className = 'booking-status is-visible is-ok';
          status.textContent = 'Abrimos WhatsApp con tu solicitud lista para enviar. Si no se abrió, escríbenos directamente al mismo número.';
        }
      });
    });
  }

  /* Botones "consultar" de una habitación o servicio. */
  function setupInquiries() {
    $$('[data-inquire]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        const number = button.dataset.whatsapp;
        const item = button.dataset.inquire;
        if (!number) return;
        window.open(whatsapp(number, `Hola, vi su página y quiero consultar por: ${item}. ¿Me comparten disponibilidad y tarifa?`), '_blank', 'noopener');
      });
    });
  }

  /* QR de la carta digital (solo si la librería local está disponible). */
  function setupQr() {
    const canvas = $('#menuQr');
    if (!canvas) return;
    const holder = canvas.closest('.qr-card');
    const fallback = $('.qr-fallback', holder || document);
    const draw = () => {
      if (!window.QRCodeLib || typeof window.QRCodeLib.toCanvas !== 'function') return false;
      const url = `${location.href.split('#')[0]}#carta`;
      window.QRCodeLib.toCanvas(canvas, url, { width: 264, margin: 1, color: { dark: '#2c231d', light: '#ffffff' } })
        .then(() => {
          canvas.style.width = '132px';
          canvas.style.height = '132px';
          canvas.hidden = false;
          if (fallback) fallback.hidden = true;
        })
        .catch(() => {});
      return true;
    };
    if (!draw()) {
      window.setTimeout(() => { if (draw() && canvas.width === 0) canvas.hidden = true; }, 0);
    }
  }

  /* Pestañas de la carta: muestran los platos de una categoría. */
  function setupMenu() {
    const tabs = $$('[data-menu-tab]');
    if (!tabs.length) return;
    const items = $$('[data-menu-cat]');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const category = tab.dataset.menuTab;
        tabs.forEach((other) => {
          const active = other === tab;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        items.forEach((item) => {
          item.hidden = category !== 'todo' && item.dataset.menuCat !== category;
        });
      });
    });
  }

  /* Galería con visor ampliado (si el navegador admite <dialog>). */
  function setupGallery() {
    const dialog = $('.photo-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const image = $('.photo-dialog-img', dialog);
    const caption = $('.photo-dialog-caption', dialog);
    const closeButton = $('.photo-dialog-close', dialog);
    const close = () => { if (dialog.open) dialog.close(); };
    $$('[data-lightbox]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const thumb = $('img', link);
        if (image) {
          image.src = link.getAttribute('href') || '';
          image.alt = (thumb && thumb.alt) || link.dataset.caption || '';
        }
        if (caption) caption.textContent = link.dataset.caption || (thumb && thumb.alt) || '';
        dialog.showModal();
      });
    });
    if (closeButton) closeButton.addEventListener('click', close);
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close();
    });
  }

  function init() {
    setupNav();
    setupYear();
    setupMenu();
    setupBookings();
    setupInquiries();
    setupQr();
    setupGallery();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
