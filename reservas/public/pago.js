/* SBM Reservas · página de estado y pago de una reserva */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'S/ ' + Number(n || 0).toFixed(2);
  const params = new URLSearchParams(location.search);
  const code = (params.get('code') || '').trim().toUpperCase();
  let config = { hotelName: 'Hotel Samay Demo', demoMode: true, payment: null, whatsapp: '' };
  let reservation = null;

  function setAlert(el, msg, cls) { el.textContent = msg || ''; el.className = 'r-alert' + (cls ? ' ' + cls : ''); }
  async function api(path, options) {
    const res = await fetch(path, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Error de conexión');
    return data;
  }

  function renderReservation() {
    const r = reservation;
    if (!r) { $('resBody').innerHTML = '<p class="r-alert bad">Reserva no encontrada. Revisa el enlace o vuelve a reservar.</p>'; return; }
    $('resCode').textContent = r.code;
    $('resBody').innerHTML = '<div class="r-summary">' +
      '<div><span>Huésped</span><strong>' + esc(r.guestName) + '</strong></div>' +
      '<div><span>Habitación</span><strong>' + esc(r.roomName) + '</strong></div>' +
      '<div><span>Total</span><strong>' + esc(money(r.total)) + '</strong></div>' +
      '<div><span>Llegada</span><strong>' + esc(r.checkin) + '</strong></div>' +
      '<div><span>Salida</span><strong>' + esc(r.checkout) + '</strong></div>' +
      '<div><span>Estado</span><strong id="resStatus">' + esc(r.status) + '</strong></div>' +
      '</div>' +
      (r.paymentReport ? '<p class="r-alert info">Pago reportado: ' + esc(r.paymentReport.method) + ' · operación ' + esc(r.paymentReport.reference) + '. El hotel lo verificará y confirmará la reserva.</p>' : '');
    const statusMsg = r.status === 'Confirmada' ? 'Reserva confirmada. ¡Gracias!' : r.status === 'Pago reportado' ? 'Recibimos tu aviso de pago. El hotel verificará y confirmará.' : r.status === 'Cancelada' ? 'La reserva fue cancelada.' : 'Reserva pendiente de pago.';
    setAlert($('pageAlert'), statusMsg, r.status === 'Cancelada' ? 'bad' : r.status === 'Confirmada' ? 'ok' : 'info');
    const disabled = ['Confirmada', 'Cancelada', 'Completada'].includes(r.status);
    $('payMethod').disabled = disabled;
    $('payRef').disabled = disabled;
    $('reportForm').querySelector('button').disabled = disabled;
  }

  function renderPayInfo() {
    const box = $('payInfo');
    const p = config.payment;
    if (p && (p.yape || p.bcp || p.cci)) {
      let html = '<p class="r-hint">Transfiere el total y luego reporta el pago con tu número de operación.</p>';
      if (p.yape) html += '<div class="r-pay-box"><h3>Yape</h3><p>Titular: ' + esc(p.holder || config.hotelName) + '</p><div class="r-copy-row"><span>' + esc(p.yape) + '</span><button class="r-btn sm ghost" type="button" data-copy="' + esc(p.yape) + '">Copiar</button></div></div>';
      if (p.bcp) html += '<div class="r-pay-box"><h3>Cuenta BCP soles</h3><p>Titular: ' + esc(p.holder || config.hotelName) + '</p><div class="r-copy-row"><span>' + esc(p.bcp) + '</span><button class="r-btn sm ghost" type="button" data-copy="' + esc(p.bcp) + '">Copiar</button></div></div>';
      if (p.cci) html += '<div class="r-pay-box"><h3>CCI interbancario</h3><div class="r-copy-row"><span>' + esc(p.cci) + '</span><button class="r-btn sm ghost" type="button" data-copy="' + esc(p.cci) + '">Copiar</button></div></div>';
      box.innerHTML = html;
      box.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => {
        if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(() => { b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar'; }, 1500); }).catch(() => {});
      }));
    } else {
      box.innerHTML = '<p class="r-alert warn">Modo demostración: este hotel aún no configuró sus medios de pago. En una instalación real aquí aparecen su Yape, cuenta BCP o link de pago.</p>' +
        '<p class="r-hint">Puedes probar el flujo de pago con el formulario de la derecha (no se cobra dinero real).</p>';
    }
  }

  async function load() {
    try { config = await api('/api/config'); } catch (err) { /* demo */ }
    renderPayInfo();
    if (!code) { $('resBody').innerHTML = '<p class="r-alert warn">Falta el código de reserva en el enlace. Vuelve a la página de reservas para crear una.</p>'; return; }
    try {
      const data = await api('/api/reservations/' + encodeURIComponent(code));
      reservation = data.reservation;
      renderReservation();
    } catch (err) {
      $('resBody').innerHTML = '<p class="r-alert bad">' + esc(err.message) + '</p>';
    }
  }

  $('reportForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!code) return;
    const alert = $('reportAlert');
    setAlert(alert, 'Enviando reporte…');
    try {
      const data = await api('/api/reservations/' + encodeURIComponent(code) + '/report', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: $('payMethod').value, reference: $('payRef').value })
      });
      reservation = data.reservation;
      setAlert(alert, 'Pago reportado. El hotel revisará y confirmará la reserva.', 'ok');
      renderReservation();
    } catch (err) { setAlert(alert, err.message, 'bad'); }
  });

  $('refreshBtn').addEventListener('click', load);
  document.addEventListener('DOMContentLoaded', load);
}());
