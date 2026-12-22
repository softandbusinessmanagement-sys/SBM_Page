document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('#claimsForm');
  if (!form) return;

  const status = form.querySelector('[data-claims-status]');
  const receipt = form.querySelector('[data-claims-receipt]');
  const consumerOptions = form.querySelectorAll('input[name="consumerType"]');
  const minorCheckbox = form.querySelector('#consumerMinor');
  const minorFields = form.querySelector('[data-minor-fields]');
  const submitButton = form.querySelector('button[type="submit"]');
  const LIVE_ENDPOINT = '/api/complaints';

  function setGroupVisibility(group, visible) {
    if (!group) return;
    group.hidden = !visible;
    group.querySelectorAll('[data-required]').forEach((field) => {
      field.required = visible;
    });
  }

  function updateConsumerFields() {
    const selectedType = form.querySelector('input[name="consumerType"]:checked')?.value;
    form.querySelectorAll('[data-consumer-fields]').forEach((group) => {
      setGroupVisibility(group, group.dataset.consumerFields === selectedType);
    });

    const showMinorFields = selectedType === 'natural' && minorCheckbox?.checked;
    setGroupVisibility(minorFields, Boolean(showMinorFields));
    if (minorCheckbox) minorCheckbox.disabled = selectedType !== 'natural';
  }

  consumerOptions.forEach((option) => option.addEventListener('change', updateConsumerFields));
  minorCheckbox?.addEventListener('change', updateConsumerFields);
  updateConsumerFields();

  function showStatus(message, kind = 'info') {
    if (!status) return;
    status.textContent = message;
    status.dataset.kind = kind;
    status.hidden = false;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[char]));
  }

  function buildPayload() {
    const values = Object.fromEntries(new FormData(form).entries());
    return {
      consumerType: values.consumerType,
      isMinor: values.isMinor === 'yes',
      documentType: values.documentType,
      documentNumber: values.documentNumber,
      firstName: values.firstName,
      lastName: values.lastName,
      phone: values.phone,
      email: values.email,
      district: values.district,
      address: values.address,
      companyRuc: values.companyRuc,
      companyName: values.companyName,
      representative: values.representative,
      companyEmail: values.companyEmail,
      companyPhone: values.companyPhone,
      companyDistrict: values.companyDistrict,
      companyAddress: values.companyAddress,
      guardianName: values.guardianName,
      guardianDocument: values.guardianDocument,
      goodsType: values.goodsType,
      purchaseDate: values.purchaseDate,
      consumptionDate: values.consumptionDate,
      expiryDate: values.expiryDate,
      receiptType: values.receiptType,
      receiptNumber: values.receiptNumber,
      amount: values.amount,
      goodsDescription: values.goodsDescription,
      claimType: values.claimType,
      reason: values.reason,
      details: values.details,
      request: values.request,
      dataConsent: values.dataConsent,
      website: values.website,
    };
  }

  function claimTypeLabel(type) {
    return type === 'reclamo' ? 'Reclamo' : 'Queja';
  }

  function buildReceipt(payload, data) {
    if (!receipt) return;
    receipt.replaceChildren();

    const heading = document.createElement('h2');
    heading.textContent = 'Constancia de registro';
    const intro = document.createElement('p');
    intro.textContent = `Tu ${claimTypeLabel(payload.claimType).toLowerCase()} quedó registrada. Guarda este código para cualquier consulta.`;

    const list = document.createElement('dl');
    const rows = [
      ['Código', data.code],
      ['Fecha de registro', data.receivedAt ? new Date(data.receivedAt).toLocaleString('es-PE', { timeZone: 'America/Lima' }) : new Date().toLocaleString('es-PE', { timeZone: 'America/Lima' })],
      ['Tipo', claimTypeLabel(payload.claimType)],
      ['Consumidor', payload.consumerType === 'juridica' ? payload.companyName : `${payload.firstName || ''} ${payload.lastName || ''}`.trim()],
      ['Correo', payload.consumerType === 'juridica' ? payload.companyEmail : payload.email],
      ['Motivo', payload.reason],
    ];
    rows.forEach(([label, value]) => {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value || '—';
      list.append(dt, dd);
    });

    const actions = document.createElement('div');
    actions.className = 'claims-receipt-actions';
    const printButton = document.createElement('button');
    printButton.type = 'button';
    printButton.textContent = 'Imprimir / guardar constancia';
    printButton.addEventListener('click', () => printReceipt(payload, data));
    const newButton = document.createElement('button');
    newButton.type = 'button';
    newButton.textContent = 'Registrar otra reclamación';
    newButton.addEventListener('click', resetForNewClaim);
    actions.append(printButton, newButton);

    receipt.append(heading, intro, list, actions);
    receipt.hidden = false;
  }

  function printReceipt(payload, data) {
    const receivedAt = data.receivedAt ? new Date(data.receivedAt) : new Date();
    const consumerName = payload.consumerType === 'juridica'
      ? payload.companyName
      : `${payload.firstName || ''} ${payload.lastName || ''}`.trim();
    const consumerEmail = payload.consumerType === 'juridica' ? payload.companyEmail : payload.email;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showStatus('Permite las ventanas emergentes para imprimir la constancia o guarda una captura de esta pantalla.', 'warning');
      return;
    }
    printWindow.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Constancia ${escapeHtml(data.code)} - SBM TECH</title><style>body{font:14px Arial,sans-serif;color:#162033;max-width:760px;margin:36px auto;padding:0 20px;line-height:1.55}h1{color:#075985;margin-bottom:4px}h2{font-size:16px;margin-bottom:2px}.muted{color:#5b6b82;font-size:12px}dl{display:grid;grid-template-columns:170px 1fr;gap:7px 14px;margin:22px 0}dt{color:#5b6b82}dd{margin:0;overflow-wrap:anywhere}.box{border:1px solid #cbd8e8;border-radius:8px;padding:14px 16px;margin-top:14px}button{padding:9px 16px;margin-top:18px}@media print{button{display:none}body{margin:12mm auto}}</style></head><body><h1>SBM TECH E.I.R.L.</h1><p class="muted">RUC 20616631528 · Carretera Central s/n, Hualhuas, Huancayo, Perú · Libro de Reclamaciones virtual</p><h2>Constancia de registro</h2><dl><dt>Código de reclamo</dt><dd><strong>${escapeHtml(data.code)}</strong></dd><dt>Fecha y hora</dt><dd>${escapeHtml(receivedAt.toLocaleString('es-PE', { timeZone: 'America/Lima' }))}</dd><dt>Tipo</dt><dd>${escapeHtml(claimTypeLabel(payload.claimType))}</dd><dt>Consumidor</dt><dd>${escapeHtml(consumerName)}</dd><dt>Correo</dt><dd>${escapeHtml(consumerEmail)}</dd><dt>Motivo</dt><dd>${escapeHtml(payload.reason)}</dd></dl><div class="box"><strong>Detalle</strong><p>${escapeHtml(payload.details)}</p><strong>Pedido del consumidor</strong><p>${escapeHtml(payload.request)}</p></div><p class="muted">Esta constancia acredita el registro de la queja o reclamo. SBM TECH responderá en el plazo legal aplicable. La formulación de una reclamación no impide acudir a otras vías de solución de controversias.</p><button type="button" data-print>Imprimir / guardar como PDF</button></body></html>`);
    printWindow.document.close();
    printWindow.document.querySelector('[data-print]')?.addEventListener('click', () => printWindow.print());
    printWindow.focus();
  }

  function resetForNewClaim() {
    form.reset();
    updateConsumerFields();
    if (receipt) {
      receipt.hidden = true;
      receipt.replaceChildren();
    }
    if (status) status.hidden = true;
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = 'Enviar reclamación';
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const payload = buildPayload();
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Enviando…';
    }
    if (status) status.hidden = true;
    if (receipt) receipt.hidden = true;

    try {
      const response = await fetch(LIVE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        credentials: 'same-origin',
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.error || 'request_failed');
        error.status = response.status;
        throw error;
      }
      if (!data.code) throw new Error('invalid_response');

      form.querySelector('.claims-submit')?.setAttribute('disabled', '');
      showStatus(`Reclamación registrada correctamente. Código: ${data.code}. Recibirás una copia de la constancia en el correo indicado si el servicio de correo está disponible.`);
      buildReceipt(payload, data);
    } catch (error) {
      let message = 'No se pudo registrar tu reclamación. Inténtalo de nuevo más tarde.';
      if (error.status === 429) message = 'Se alcanzó el límite temporal de envíos. Inténtalo de nuevo más tarde.';
      else if (error.status === 503) message = 'El servicio de recepción no está disponible en este momento. Inténtalo más tarde o escribe a sbm.tech.eirl@gmail.com.';
      else if (error.status === 400) message = 'Revisa los datos ingresados: hay campos obligatorios incompletos o con formato inválido.';
      showStatus(message, 'error');
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = 'Enviar reclamación';
      }
    }
  });
});
