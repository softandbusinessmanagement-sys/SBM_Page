/* SBM Reservas · página pública de reservas */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'S/ ' + Number(n || 0).toFixed(2);
  let availability = null;
  let selectedRoom = null;
  let config = { hotelName: 'Hotel Samay Demo', demoMode: true };

  function isoAdd(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function setAlert(el, msg, cls) {
    el.textContent = msg || '';
    el.className = 'r-alert' + (cls ? ' ' + cls : '');
  }
  async function api(path, options) {
    const res = await fetch(path, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Error de conexión');
    return data;
  }

  async function loadConfig() {
    try { config = await api('/api/config'); } catch (err) { /* usa demo */ }
    document.title = config.hotelName + ' · Reservas demo | SBM Reservas';
  }

  async function search(e) {
    if (e) e.preventDefault();
    const alert = $('searchAlert');
    setAlert(alert, '');
    const checkin = $('checkin').value;
    const checkout = $('checkout').value;
    if (!checkin || !checkout) { setAlert(alert, 'Elige fecha de llegada y salida.', 'bad'); return; }
    try {
      const data = await api('/api/availability?checkin=' + encodeURIComponent(checkin) + '&checkout=' + encodeURIComponent(checkout));
      availability = data;
      renderRooms(data);
      $('roomsSection').hidden = false;
      $('bookingSection').hidden = true;
      $('confirmation').hidden = true;
      $('roomsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) { setAlert(alert, err.message, 'bad'); }
  }

  function renderRooms(data) {
    const guests = Number($('guests').value) || 1;
    $('roomsHint').textContent = data.nights + ' noche' + (data.nights > 1 ? 's' : '') + ' · ' + checkinLabel(data) + ' · ' + guests + ' huésped' + (guests > 1 ? 'es' : '') + '. Precios totales por estadía.';
    const grid = $('roomsGrid');
    const rooms = data.rooms.filter((r) => r.capacity >= guests);
    if (!rooms.length) {
      grid.innerHTML = '<p class="r-alert warn">No hay habitaciones para ese número de huéspedes. Prueba con menos huéspedes o consulta por WhatsApp.</p>';
      return;
    }
    grid.innerHTML = rooms.map((r) => {
      const total = r.total;
      const pills = (r.features || []).map((f) => '<li>' + esc(f) + '</li>').join('');
      const action = r.available
        ? '<button class="r-btn" type="button" data-room="' + esc(r.id) + '">Reservar</button>'
        : '<span class="r-unavail">Sin disponibilidad</span>';
      return '<article class="r-room">' +
        '<div class="r-room-top"><span class="r-ico" aria-hidden="true">◈</span><h3>' + esc(r.name) + '</h3><small>Hasta ' + r.capacity + ' huéspedes · ' + esc(money(r.rate)) + ' por noche</small></div>' +
        '<div class="r-room-body"><p>' + esc(r.description) + '</p><ul class="r-pills">' + pills + '</ul>' +
        '<div class="r-room-foot"><span class="r-price">' + esc(money(total)) + '<small>' + data.nights + ' noche' + (data.nights > 1 ? 's' : '') + ' · impuestos incluidos</small></span>' +
        (r.available ? '<span class="r-pill-slot">' + (r.left > 1 ? '<small>' + r.left + ' disponibles</small> ' : '') + action + '</span>' : action) + '</div></div></article>';
    }).join('');
    grid.querySelectorAll('[data-room]').forEach((btn) => btn.addEventListener('click', () => openBooking(btn.dataset.room)));
  }
  function checkinLabel(data) {
    const a = new Date(data.checkin + 'T12:00:00');
    const b = new Date(data.checkout + 'T12:00:00');
    const fmt = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short' });
    return fmt.format(a) + ' → ' + fmt.format(b);
  }

  function openBooking(roomId) {
    selectedRoom = availability.rooms.find((r) => r.id === roomId);
    if (!selectedRoom) return;
    $('bookingHint').textContent = selectedRoom.name + ' · ' + checkinLabel(availability);
    $('bookingSummary').innerHTML = '<div><span>Habitación</span><strong>' + esc(selectedRoom.name) + '</strong></div>' +
      '<div><span>Estadía</span><strong>' + availability.nights + ' noche' + (availability.nights > 1 ? 's' : '') + '</strong></div>' +
      '<div><span>Total</span><strong>' + esc(money(selectedRoom.total)) + '</strong></div>';
    $('guestCount').value = $('guests').value;
    setAlert($('bookingAlert'), '');
    $('bookingSection').hidden = false;
    $('bookingSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function submitBooking(e) {
    e.preventDefault();
    if (!selectedRoom) return;
    const alert = $('bookingAlert');
    setAlert(alert, 'Registrando reserva…');
    try {
      const data = await api('/api/reservations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: selectedRoom.id, checkin: availability.checkin, checkout: availability.checkout,
          guests: Number($('guestCount').value) || 1, guestName: $('guestName').value,
          phone: $('guestPhone').value, email: $('guestEmail').value, notes: $('guestNotes').value
        })
      });
      const r = data.reservation;
      $('confirmation').hidden = false;
      $('bookingSection').hidden = true;
      $('confirmCode').textContent = r.code;
      $('confirmSummary').innerHTML = '<div><span>Huésped</span><strong>' + esc(r.guestName) + '</strong></div>' +
        '<div><span>Habitación</span><strong>' + esc(r.roomName) + '</strong></div>' +
        '<div><span>Total</span><strong>' + esc(money(r.total)) + '</strong></div>';
      $('payLink').href = data.paymentUrl;
      const msg = 'Hola, acabo de hacer la reserva ' + r.code + ' en ' + config.hotelName + ' para ' + r.checkin + ' al ' + r.checkout + ' (total ' + money(r.total) + ').';
      $('whatsappRoom').href = 'https://wa.me/51973012326?text=' + encodeURIComponent(msg);
      $('roomsSection').hidden = true;
      $('confirmation').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) { setAlert(alert, err.message, 'bad'); }
  }

  function resetAll() {
    $('confirmation').hidden = true;
    $('bookingSection').hidden = true;
    $('roomsSection').hidden = true;
    $('bookingForm').reset();
    setAlert($('searchAlert'), '');
    document.getElementById('searchForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('checkin').value = isoAdd(1);
    $('checkout').value = isoAdd(2);
    $('searchForm').addEventListener('submit', search);
    $('bookingForm').addEventListener('submit', submitBooking);
    $('cancelBooking').addEventListener('click', () => { $('bookingSection').hidden = true; $('roomsSection').scrollIntoView({ behavior: 'smooth' }); });
    $('newSearch').addEventListener('click', resetAll);
    loadConfig();
  });
}());
