/* Búsqueda de habitaciones de la plantilla Hotel Samay (demo). */
(function () {
  'use strict';
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  ready(function () {
    const form = document.querySelector('[data-booking-search]');
    if (!form) return;
    const status = form.querySelector('[data-booking-status]');
    const rooms = Array.from(document.querySelectorAll('[data-room]'));
    const fmt = function (iso) {
      if (!iso) return '';
      const d = new Date(iso + 'T12:00:00');
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const llegada = fmt(form.querySelector('[data-booking-arrival]').value);
      const salida = fmt(form.querySelector('[data-booking-departure]').value);
      const huespedes = form.querySelector('[data-booking-guests]').value;
      if (llegada && salida && new Date(salida) < new Date(llegada)) {
        if (status) status.textContent = 'La fecha de salida debe ser posterior a la de llegada.';
        return;
      }
      rooms.forEach(function (card) {
        const room = card.dataset.room;
        const btn = card.querySelector('[data-book-room]');
        if (!btn) return;
        const lines = ['Hola Hotel Samay, quiero reservar la ' + room + '.'];
        if (llegada) lines.push('Llegada: ' + llegada);
        if (salida) lines.push('Salida: ' + salida);
        lines.push('Huéspedes: ' + huespedes);
        btn.href = 'https://wa.me/51973012326?text=' + encodeURIComponent(lines.join('\n'));
      });
      if (status) {
        status.textContent = llegada && salida
          ? 'Fechas listas: ' + llegada + ' al ' + salida + '. Elige una habitación y pulsa «Seleccionar fechas».'
          : 'Elige una habitación disponible y pulsa «Seleccionar fechas» para consultar por WhatsApp.';
      }
      const target = document.getElementById('habitaciones');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}());
