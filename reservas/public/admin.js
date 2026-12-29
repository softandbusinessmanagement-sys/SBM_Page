/* SBM Reservas · panel de administración */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }));
  const money = (n) => 'S/ ' + Number(n || 0).toFixed(2);
  const TOKEN_KEY = 'sbm-admin-token';
  const ESTADOS = ['Pendiente', 'Pago reportado', 'Confirmada', 'Cancelada', 'Completada'];
  let token = sessionStorage.getItem(TOKEN_KEY) || '';

  function setAlert(el, msg, cls) { el.textContent = msg || ''; el.className = 'r-alert' + (cls ? ' ' + cls : ''); }
  async function api(path, options) {
    const opts = Object.assign({}, options || {});
    opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (token) opts.headers.Authorization = 'Bearer ' + token;
    const res = await fetch(path, opts);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { sessionStorage.removeItem(TOKEN_KEY); token = ''; showLogin('Sesión vencida o token incorrecto.'); throw new Error(data.error || 'No autorizado'); }
    if (!res.ok) throw new Error(data.error || 'Error de conexión');
    return data;
  }

  function showLogin(msg) {
    $('loginSection').classList.remove('r-hidden');
    $('adminSection').classList.add('r-hidden');
    $('logoutBtn').classList.add('r-hidden');
    if (msg) setAlert($('loginAlert'), msg, 'bad');
    $('tokenInput').focus();
  }
  function showAdmin() {
    $('loginSection').classList.add('r-hidden');
    $('adminSection').classList.remove('r-hidden');
    $('logoutBtn').classList.remove('r-hidden');
  }

  function renderStats(list) {
    const by = (fn) => list.filter(fn).length;
    const income = list.filter((r) => ['Confirmada', 'Completada'].includes(r.status)).reduce((a, r) => a + Number(r.total || 0), 0);
    const pending = list.filter((r) => r.status === 'Pago reportado').length;
    $('statsGrid').innerHTML =
      '<div class="r-stat"><span>Reservas</span><strong>' + list.length + '</strong></div>' +
      '<div class="r-stat"><span>Confirmadas</span><strong>' + by((r) => ['Confirmada', 'Completada'].includes(r.status)) + '</strong></div>' +
      '<div class="r-stat"><span>Pagos por revisar</span><strong>' + pending + '</strong></div>' +
      '<div class="r-stat"><span>Ingresos confirmados</span><strong>' + esc(money(income)) + '</strong></div>';
  }

  function renderTable(list) {
    const tbody = $('reservationsBody');
    $('resEmpty').hidden = list.length > 0;
    $('resHint').textContent = list.length + ' reserva' + (list.length === 1 ? '' : 's') + ' registrada' + (list.length === 1 ? '' : 's') + '.';
    tbody.innerHTML = list.map((r) => {
      const pay = r.paymentReport ? esc(r.paymentReport.method) + ' · ' + esc(r.paymentReport.reference) : '—';
      return '<tr>' +
        '<td><strong>' + esc(r.code) + '</strong><br><small>' + esc(String(r.createdAt || '').slice(0, 10)) + '</small></td>' +
        '<td>' + esc(r.guestName) + '<br><small>' + esc(r.phone) + (r.email ? ' · ' + esc(r.email) : '') + '</small>' + (r.notes ? '<br><small>' + esc(r.notes) + '</small>' : '') + '</td>' +
        '<td>' + esc(r.roomName) + '<br><small>' + r.guests + ' huésped' + (r.guests > 1 ? 'es' : '') + '</small></td>' +
        '<td>' + esc(r.checkin) + ' → ' + esc(r.checkout) + '<br><small>' + r.nights + ' noche' + (r.nights > 1 ? 's' : '') + '</small></td>' +
        '<td><strong>' + esc(money(r.total)) + '</strong></td>' +
        '<td>' + pay + '</td>' +
        '<td><select data-code="' + esc(r.code) + '" aria-label="Estado de la reserva ' + esc(r.code) + '">' +
        ESTADOS.map((e) => '<option value="' + e + '"' + (e === r.status ? ' selected' : '') + '>' + e + '</option>').join('') +
        '</select></td></tr>';
    }).join('');
    tbody.querySelectorAll('select[data-code]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const code = sel.dataset.code;
        const prev = list.find((x) => x.code === code);
        try {
          await api('/api/admin/reservations/' + encodeURIComponent(code) + '/status', { method: 'POST', body: JSON.stringify({ status: sel.value }) });
          if (prev) prev.status = sel.value;
          renderStats(list); renderTable(list);
        } catch (err) { alert(err.message); loadAll(); }
      });
    });
  }

  function renderRoomsEdit(rooms) {
    $('roomsEdit').innerHTML = rooms.map((r) => '<div class="r-room-edit" data-room="' + esc(r.id) + '"><strong>' + esc(r.name) + '</strong><div class="r-form-grid">' +
      '<label class="r-field">Tarifa por noche (S/)<input type="number" min="1" step="1" data-rate value="' + esc(r.rate) + '"></label>' +
      '<label class="r-field">Unidades<input type="number" min="0" max="99" step="1" data-units value="' + esc(r.units) + '"></label>' +
      '</div><div class="r-actions"><button class="r-btn sm" type="button" data-save-room="' + esc(r.id) + '">Guardar</button></div></div>').join('');
    $('roomsEdit').querySelectorAll('[data-save-room]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const box = btn.closest('[data-room]');
        const rate = box.querySelector('[data-rate]').value;
        const units = box.querySelector('[data-units]').value;
        try {
          await api('/api/admin/rooms/' + encodeURIComponent(btn.dataset.saveRoom), { method: 'POST', body: JSON.stringify({ rate: Number(rate), units: Number(units) }) });
          setAlert($('roomsAlert'), 'Habitación actualizada.', 'ok');
        } catch (err) { setAlert($('roomsAlert'), err.message, 'bad'); }
      });
    });
  }

  async function loadAll() {
    try {
      const data = await api('/api/admin/reservations');
      const cfg = await api('/api/config').catch(() => ({}));
      $('adminHotel').textContent = cfg.hotelName || 'Panel de reservas';
      showAdmin();
      renderStats(data.reservations);
      renderTable(data.reservations);
      renderRoomsEdit(data.rooms || []);
    } catch (err) {
      if (token) setAlert($('loginAlert'), err.message, 'bad');
    }
  }

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    token = $('tokenInput').value.trim();
    setAlert($('loginAlert'), 'Verificando…');
    try {
      const data = await api('/api/admin/reservations');
      sessionStorage.setItem(TOKEN_KEY, token);
      setAlert($('loginAlert'), '');
      $('adminHotel').textContent = 'Panel de reservas';
      renderStats(data.reservations);
      renderTable(data.reservations);
      renderRoomsEdit(data.rooms || []);
      showAdmin();
    } catch (err) { setAlert($('loginAlert'), err.message, 'bad'); }
  });
  $('logoutBtn').addEventListener('click', () => { sessionStorage.removeItem(TOKEN_KEY); token = ''; showLogin(''); });
  $('refreshBtn').addEventListener('click', loadAll);

  document.addEventListener('DOMContentLoaded', () => {
    if (token) loadAll(); else showLogin('');
  });
}());
