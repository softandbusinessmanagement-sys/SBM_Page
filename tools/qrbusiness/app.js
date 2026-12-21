(function () {
  'use strict';
  const root = document.getElementById('toolRoot');
  if (!root || !window.SBM) return;
  const { escape: esc } = SBM;
  const L = window.SBMToolLogic;
  const DRAFT_KEY = 'sbm_qrbusiness_v2';
  const MAX_BATCH = 20;

  const MODES = {
    url: { label: 'Enlace o menú', icon: 'fa-link', hint: 'Web, catálogo o carta digital' },
    whatsapp: { label: 'WhatsApp', icon: 'fa-whatsapp', brand: true, hint: 'Abre un chat con mensaje' },
    text: { label: 'Texto libre', icon: 'fa-font', hint: 'Cualquier texto corto' },
    phone: { label: 'Teléfono o SMS', icon: 'fa-phone', hint: 'Llamar o preparar un mensaje' },
    email: { label: 'Correo', icon: 'fa-envelope', hint: 'Abre un correo con asunto' },
    wifi: { label: 'WiFi', icon: 'fa-wifi', hint: 'Conecta a una red inalámbrica' },
    vcard: { label: 'Contacto vCard', icon: 'fa-address-card', hint: 'Guarda tus datos en el teléfono' },
    batch: { label: 'Por lotes', icon: 'fa-layer-group', hint: 'Hasta 20 QR en una hoja' },
  };

  const defaultState = () => ({
    mode: 'url',
    url: '', text: '', waPhone: '', waMessage: '',
    phone: '', phoneSms: false, smsMessage: '',
    emailTo: '', emailSubject: '', emailBody: '',
    wifiSsid: '', wifiPass: '', wifiSecurity: 'WPA',
    vcName: '', vcCompany: '', vcRole: '', vcPhone: '', vcEmail: '', vcWeb: '',
    batchType: 'url', batchText: '', batchCols: '2',
    dark: '#0b1220', light: '#ffffff', size: '512', margin: '2', ecc: 'M', logoScale: '22',
  });

  let state = defaultState();
  const saved = SBM.store.get(DRAFT_KEY, null);
  if (saved && typeof saved === 'object') {
    state = { ...state, ...saved };
    if (!MODES[state.mode]) state.mode = 'url';
    if (!/^#[0-9a-f]{6}$/i.test(state.dark)) state.dark = '#0b1220';
    if (!/^#[0-9a-f]{6}$/i.test(state.light)) state.light = '#ffffff';
    if (!['256', '512', '1024'].includes(String(state.size))) state.size = '512';
    if (!['0', '1', '2', '4'].includes(String(state.margin))) state.margin = '2';
    if (!['L', 'M', 'Q', 'H'].includes(String(state.ecc))) state.ecc = 'M';
    if (!['2', '3', '4'].includes(String(state.batchCols))) state.batchCols = '2';
    if (!Number.isFinite(Number(state.logoScale))) state.logoScale = '22';
  }
  let logoDataUrl = '';
  let logoImage = null;

  const saveDraft = SBM.debounce(() => SBM.store.set(DRAFT_KEY, state), 250);
  let previewToken = 0;
  let lastPreview = { items: [], error: '', warning: '' };

  function parseBatch(text) {
    const rows = String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!rows.length) return { items: [], error: 'Agrega al menos una línea en el lote.' };
    if (rows.length > MAX_BATCH) return { items: [], error: `El máximo es ${MAX_BATCH} códigos por hoja. Divide la lista en varios lotes.` };
    const items = [];
    const problems = [];
    rows.forEach((row, index) => {
      const parts = row.split('|');
      let label = '';
      let value = row;
      if (parts.length > 1) {
        label = parts[0].trim();
        value = parts.slice(1).join('|').trim();
      }
      try {
        const payload = state.batchType === 'url'
          ? L.buildQrPayload({ type: 'url', url: value })
          : L.buildQrPayload({ type: 'text', text: value });
        items.push({ label: label || `Código ${index + 1}`, value, payload });
      } catch (error) {
        problems.push(`Línea ${index + 1}: ${error.message}`);
      }
    });
    if (problems.length) return { items: [], error: problems.slice(0, 3).join(' ') + (problems.length > 3 ? ` (+${problems.length - 3} más)` : '') };
    return { items, error: '' };
  }

  function singleInput() {
    if (state.mode === 'url') return { type: 'url', url: state.url };
    if (state.mode === 'text') return { type: 'text', text: state.text };
    if (state.mode === 'whatsapp') return { type: 'whatsapp', phone: state.waPhone, message: state.waMessage };
    if (state.mode === 'phone') return state.phoneSms
      ? { type: 'sms', phone: state.phone, message: state.smsMessage }
      : { type: 'phone', phone: state.phone };
    if (state.mode === 'email') return { type: 'email', email: state.emailTo, subject: state.emailSubject, body: state.emailBody };
    if (state.mode === 'wifi') return { type: 'wifi', ssid: state.wifiSsid, password: state.wifiPass, security: state.wifiSecurity };
    if (state.mode === 'vcard') return {
      type: 'vcard', name: state.vcName, company: state.vcCompany, role: state.vcRole,
      phone: state.vcPhone, email: state.vcEmail, website: state.vcWeb,
    };
    return { type: 'text', text: state.text };
  }

  function currentItems() {
    if (state.mode === 'batch') {
      const parsed = parseBatch(state.batchText);
      return { items: parsed.items, error: parsed.error };
    }
    try {
      const payload = L.buildQrPayload(singleInput());
      return { items: [{ label: MODES[state.mode].label, value: payload, payload }], error: '' };
    } catch (error) {
      return { items: [], error: error.message };
    }
  }

  function qrOptions(size, withLogo) {
    const dark = /^#[0-9a-f]{6}$/i.test(state.dark) ? state.dark : '#0b1220';
    const light = /^#[0-9a-f]{6}$/i.test(state.light) ? state.light : '#ffffff';
    return {
      width: size,
      margin: Number(state.margin),
      errorCorrectionLevel: withLogo ? 'H' : state.ecc,
      color: { dark, light },
    };
  }

  function logoWarning() {
    if (!logoImage) return '';
    try {
      const ratio = L.contrastRatio(L.convertColor(state.dark).rgb, L.convertColor(state.light).rgb);
      if (ratio < 4) return 'El color del código y el fondo tienen poco contraste; el QR podría fallar al escanear.';
    } catch (error) { /* colores ya validados */ }
    return '';
  }

  function drawLogoOnCanvas(canvas, boxFraction) {
    if (!logoImage) return canvas;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const fraction = Math.min(0.32, Math.max(0.12, Number(boxFraction) / 100 || 0.22));
    const box = Math.round(size * fraction);
    const x = Math.round((size - box) / 2);
    const y = Math.round((size - box) / 2);
    const pad = Math.max(2, Math.round(box * 0.12));
    ctx.save();
    ctx.fillStyle = state.light || '#ffffff';
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x - pad, y - pad, box + pad * 2, box + pad * 2, Math.max(4, Math.round(box * 0.14)));
      ctx.fill();
    } else {
      ctx.fillRect(x - pad, y - pad, box + pad * 2, box + pad * 2);
    }
    ctx.drawImage(logoImage, x, y, box, box);
    ctx.restore();
    return canvas;
  }

  function renderFields() {
    const mode = state.mode;
    const field = (label, key, placeholder, opts = {}) => {
      const value = state[key] == null ? '' : state[key];
      const type = opts.type || 'text';
      const cls = opts.mono ? ' sbm-input sbm-mono' : ' sbm-input';
      if (opts.textarea) {
        return `<label class="sbm-field${opts.full ? ' sbm-full' : ''}">${esc(label)}<textarea class="sbm-textarea" rows="${opts.rows || 3}" data-bind="${key}" placeholder="${esc(placeholder)}">${esc(value)}</textarea>${opts.hint ? `<small>${esc(opts.hint)}</small>` : ''}</label>`;
      }
      return `<label class="sbm-field${opts.full ? ' sbm-full' : ''}">${esc(label)}<input class="${cls.trim()}" type="${type}" data-bind="${key}" value="${esc(value)}" placeholder="${esc(placeholder)}"${opts.inputmode ? ` inputmode="${opts.inputmode}"` : ''}>${opts.hint ? `<small>${esc(opts.hint)}</small>` : ''}</label>`;
    };
    let html = '';
    if (mode === 'url') {
      html = field('URL de destino', 'url', 'https://www.sbmtech.pe', { full: true, type: 'url', hint: 'Sirve para tu web, catálogo, carta digital o formulario de reservas.' });
    } else if (mode === 'text') {
      html = field('Texto a codificar', 'text', 'Escribe un mensaje breve o dato de referencia', { full: true, textarea: true, rows: 4, hint: 'Los códigos muy largos tienen más módulos y son más difíciles de escanear.' });
    } else if (mode === 'whatsapp') {
      html = field('Número con código de país', 'waPhone', '51973012326', { type: 'tel', inputmode: 'tel', hint: 'Perú: 51 + número. Sin espacios ni guiones.' })
        + field('Mensaje inicial (opcional)', 'waMessage', 'Hola, quiero información sobre sus servicios', { full: true, textarea: true, rows: 3 });
    } else if (mode === 'phone') {
      html = field('Número de teléfono', 'phone', '+51 973 012 326', { type: 'tel', inputmode: 'tel', full: true })
        + `<label class="sbm-check sbm-full"><input type="checkbox" data-bind="phoneSms"${state.phoneSms ? ' checked' : ''}> Enviar un SMS en lugar de iniciar llamada</label>`
        + (state.phoneSms ? field('Mensaje SMS', 'smsMessage', 'Hola, necesito información', { full: true, textarea: true, rows: 2 }) : '');
    } else if (mode === 'email') {
      html = field('Correo destinatario', 'emailTo', 'ventas@empresa.com', { type: 'email', full: true })
        + field('Asunto', 'emailSubject', 'Consulta de servicios', { full: true })
        + field('Cuerpo (opcional)', 'emailBody', 'Hola, quisiera conocer más sobre...', { full: true, textarea: true, rows: 3 });
    } else if (mode === 'wifi') {
      html = field('Nombre de la red (SSID)', 'wifiSsid', 'MiNegocio_WiFi')
        + `<label class="sbm-field">Seguridad<select class="sbm-select" data-bind="wifiSecurity">
            <option value="WPA"${state.wifiSecurity === 'WPA' ? ' selected' : ''}>WPA / WPA2 / WPA3</option>
            <option value="WEP"${state.wifiSecurity === 'WEP' ? ' selected' : ''}>WEP (red antigua)</option>
            <option value="nopass"${state.wifiSecurity === 'nopass' ? ' selected' : ''}>Sin contraseña</option>
          </select></label>`
        + (state.wifiSecurity !== 'nopass' ? field('Contraseña', 'wifiPass', 'Contraseña de la red', { type: 'text', hint: 'Se muestra para que puedas verificarla. Queda solo en este dispositivo.' }) : '');
    } else if (mode === 'vcard') {
      html = field('Nombre completo', 'vcName', 'Joseph Huatuco', { full: true })
        + field('Empresa', 'vcCompany', 'SBM TECH')
        + field('Cargo', 'vcRole', 'Gerente de tecnología')
        + field('Teléfono', 'vcPhone', '+51 973 012 326', { type: 'tel' })
        + field('Correo', 'vcEmail', 'contacto@empresa.com', { type: 'email' })
        + field('Sitio web', 'vcWeb', 'https://www.sbmtech.pe', { type: 'url', full: true });
    } else if (mode === 'batch') {
      html = `<label class="sbm-field">Contenido de cada línea<select class="sbm-select" data-bind="batchType">
          <option value="url"${state.batchType === 'url' ? ' selected' : ''}>URLs (se validan y normalizan)</option>
          <option value="text"${state.batchType === 'text' ? ' selected' : ''}>Texto libre</option>
        </select></label>`
        + `<label class="sbm-field">Columnas de la hoja<select class="sbm-select" data-bind="batchCols">
            <option value="2"${state.batchCols === '2' ? ' selected' : ''}>2 columnas</option>
            <option value="3"${state.batchCols === '3' ? ' selected' : ''}>3 columnas</option>
            <option value="4"${state.batchCols === '4' ? ' selected' : ''}>4 columnas</option>
          </select></label>`
        + field('Lista de códigos', 'batchText', 'Mesa 1 | https://carta.mi-restaurante.pe/mesa-1\nMesa 2 | https://carta.mi-restaurante.pe/mesa-2', {
          full: true, textarea: true, rows: 8,
          hint: 'Una entrada por línea. Puedes escribir «Etiqueta | contenido» para mostrar un título debajo de cada QR. Máximo 20 por hoja.',
        });
    }
    const wrap = root.querySelector('#qrFields');
    if (wrap) wrap.innerHTML = html;
  }

  function renderOptionsSummary() {
    const chip = root.querySelector('#qrEccChip');
    if (chip) chip.textContent = logoImage ? 'Corrección H (logo activo)' : `Corrección ${state.ecc}`;
    const logoBox = root.querySelector('#qrLogoStatus');
    if (logoBox) {
      logoBox.innerHTML = logoDataUrl
        ? `<div class="sbm-row"><img src="${esc(logoDataUrl)}" alt="Logo cargado" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:#fff;padding:3px"><button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="remove-logo"><i class="fa-solid fa-xmark"></i> Quitar logo</button></div>`
        : '<small>Opcional. PNG, JPG o WebP de hasta 2 MB. Se mantiene solo durante esta sesión.</small>';
    }
  }

  async function buildPreviewCanvas(payload, width) {
    const canvas = await QRCodeLib.toCanvas(payload, qrOptions(width, Boolean(logoImage)));
    if (logoImage) drawLogoOnCanvas(canvas, state.logoScale);
    return canvas;
  }

  async function renderPreview() {
    const token = ++previewToken;
    const stage = root.querySelector('#qrPreview');
    const info = root.querySelector('#qrInfo');
    const errorBox = root.querySelector('#qrError');
    if (!stage) return;
    const { items, error } = currentItems();
    lastPreview = { items, error, warning: '' };
    if (errorBox) {
      errorBox.hidden = !error;
      errorBox.className = 'sbm-note sbm-warning';
      errorBox.textContent = error ? `Revisa los datos: ${error}` : '';
    }
    const payloadBox = root.querySelector('#qrPayloadBox');
    const payloadText = root.querySelector('#qrPayloadText');
    if (payloadBox && payloadText) {
      if (!error && items.length === 1) {
        payloadBox.hidden = false;
        payloadText.textContent = items[0].payload;
      } else if (!error && items.length > 1) {
        payloadBox.hidden = false;
        payloadText.textContent = `${items.length} códigos en el lote. Descarga la hoja en PNG o SVG.`;
      } else {
        payloadBox.hidden = true;
      }
    }
    const downloadButtons = root.querySelectorAll('[data-action="download-png"], [data-action="download-svg"]');
    downloadButtons.forEach((b) => { b.disabled = Boolean(error) || !items.length; });
    if (info) info.textContent = error ? 'Completa los datos para ver la vista previa.' : items.length === 1 ? '1 código listo para descargar.' : `${items.length} códigos listos para la hoja.`;
    const logoWarn = logoWarning();
    if (logoWarn && !error) lastPreview.warning = logoWarn;

    if (!window.QRCodeLib) {
      stage.innerHTML = '<p class="sbm-empty"><i class="fa-solid fa-triangle-exclamation"></i>No se pudo cargar el generador QR. Recarga la página.</p>';
      return;
    }
    if (error) {
      stage.innerHTML = '<div class="sbm-empty"><i class="fa-solid fa-qrcode"></i>La vista previa aparecerá cuando completes los datos.</div>';
      return;
    }
    try {
      if (items.length === 1) {
        const previewSize = 260;
        const canvas = await buildPreviewCanvas(items[0].payload, previewSize);
        if (token !== previewToken) return;
        canvas.style.maxWidth = '100%';
        canvas.style.height = 'auto';
        canvas.style.borderRadius = '10px';
        const frame = document.createElement('div');
        frame.className = 'qr-frame';
        frame.appendChild(canvas);
        stage.replaceChildren(frame);
        if (lastPreview.warning) info.textContent = lastPreview.warning;
      } else {
        const visible = items.slice(0, 6);
        const wrap = document.createElement('div');
        wrap.className = 'qr-mini-grid';
        for (let i = 0; i < visible.length; i += 1) {
          const canvas = await buildPreviewCanvas(visible[i].payload, 132);
          if (token !== previewToken) return;
          const cell = document.createElement('div');
          cell.className = 'qr-mini-cell';
          canvas.style.display = 'block';
          canvas.style.borderRadius = '8px';
          cell.appendChild(canvas);
          const caption = document.createElement('span');
          caption.textContent = visible[i].label;
          cell.appendChild(caption);
          wrap.appendChild(cell);
        }
        stage.replaceChildren(wrap);
        if (items.length > visible.length) {
          const more = document.createElement('p');
          more.className = 'sbm-small sbm-muted';
          more.textContent = `Vista previa de ${visible.length} de ${items.length} códigos. La hoja descargada incluye todos.`;
          stage.appendChild(more);
        }
        if (lastPreview.warning) info.textContent = lastPreview.warning;
      }
    } catch (renderError) {
      if (token !== previewToken) return;
      stage.innerHTML = '<p class="sbm-empty"><i class="fa-solid fa-triangle-exclamation"></i>No se pudo generar la vista previa del QR. Revisa los datos e inténtalo otra vez.</p>';
    }
  }
  const schedulePreview = SBM.debounce(renderPreview, 220);

  function svgLogoMarkup(viewBoxSize) {
    if (!logoImage || !logoDataUrl) return '';
    const fraction = Math.min(0.32, Math.max(0.12, Number(state.logoScale) / 100 || 0.22));
    const box = viewBoxSize * fraction;
    const x = (viewBoxSize - box) / 2;
    const y = (viewBoxSize - box) / 2;
    const pad = box * 0.16;
    const light = /^#[0-9a-f]{6}$/i.test(state.light) ? state.light : '#ffffff';
    return `<rect x="${(x - pad).toFixed(2)}" y="${(y - pad).toFixed(2)}" width="${(box + pad * 2).toFixed(2)}" height="${(box + pad * 2).toFixed(2)}" rx="${(box * 0.16).toFixed(2)}" fill="${light}"/>`
      + `<image href="${esc(logoDataUrl)}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${box.toFixed(2)}" height="${box.toFixed(2)}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  async function qrSvgParts(payload, size) {
    const raw = await QRCodeLib.toString(payload, qrOptions(size, Boolean(logoImage)));
    const viewBoxMatch = raw.match(/viewBox="([^"]+)"/);
    const viewBox = viewBoxMatch ? viewBoxMatch[1] : `0 0 ${size} ${size}`;
    const parts = viewBox.trim().split(/\s+/).map(Number);
    const vbSize = parts[2] || size;
    const body = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    return { viewBox, vbSize, body };
  }

  async function singleSvg(payload, size) {
    const { viewBox, vbSize, body } = await qrSvgParts(payload, size);
    const light = /^#[0-9a-f]{6}$/i.test(state.light) ? state.light : '#ffffff';
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}" viewBox="${viewBox}">`
      + `<rect width="100%" height="100%" fill="${light}"/>${body}${svgLogoMarkup(vbSize)}</svg>`;
  }

  function xml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  }

  async function batchSvg(items, size) {
    const cols = Number(state.batchCols) || 2;
    const rows = Math.ceil(items.length / cols);
    const pad = 22;
    const captionH = 54;
    const cellW = size + pad * 2;
    const cellH = size + pad * 2 + captionH;
    const totalW = cols * cellW;
    const totalH = rows * cellH;
    const light = /^#[0-9a-f]{6}$/i.test(state.light) ? state.light : '#ffffff';
    let inner = '';
    for (let i = 0; i < items.length; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = col * cellW + pad;
      const y = row * cellH + pad;
      const { viewBox, vbSize, body } = await qrSvgParts(items[i].payload, size);
      inner += `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${viewBox}"><rect width="100%" height="100%" fill="${light}"/>${body}${svgLogoMarkup(vbSize)}</svg>`;
      const captionX = x + size / 2;
      const label = items[i].label;
      const rawValue = items[i].value.length > 64 ? `${items[i].value.slice(0, 61)}...` : items[i].value;
      const labelSize = Math.max(13, Math.round(size * 0.055));
      inner += `<text x="${captionX}" y="${y + size + labelSize + 8}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="${labelSize}" font-weight="700" fill="#162033">${xml(label)}</text>`;
      inner += `<text x="${captionX}" y="${y + size + labelSize + 8 + Math.round(labelSize * 1.35)}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="${Math.max(10, Math.round(labelSize * 0.78))}" fill="#4b5c70">${xml(rawValue)}</text>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">`
      + `<rect width="100%" height="100%" fill="${light}"/>${inner}</svg>`;
  }

  function drawCaption(ctx, text, centerX, y, maxWidth, font, color) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    let value = String(text || '');
    if (ctx.measureText(value).width > maxWidth) {
      while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1);
      value = `${value}…`;
    }
    ctx.fillText(value, centerX, y);
    ctx.restore();
  }

  async function downloadPng() {
    const { items, error } = currentItems();
    if (error) { SBM.toast(error, 'error'); return; }
    if (!window.QRCodeLib) { SBM.toast('El generador QR no está disponible. Recarga la página.', 'error'); return; }
    try {
      const size = Number(state.size) || 512;
      const light = /^#[0-9a-f]{6}$/i.test(state.light) ? state.light : '#ffffff';
      if (items.length === 1) {
        const canvas = await buildPreviewCanvas(items[0].payload, size);
        SBM.downloadDataUrl(`${SBM.slugify(state.mode === 'batch' ? 'qr' : items[0].label)}-qr.png`, canvas.toDataURL('image/png'));
        SBM.toast('QR descargado en PNG.', 'ok');
        return;
      }
      const cols = Number(state.batchCols) || 2;
      const rows = Math.ceil(items.length / cols);
      const qrSize = Math.min(size, 512);
      const pad = 22;
      const captionH = 54;
      const cellW = qrSize + pad * 2;
      const cellH = qrSize + pad * 2 + captionH;
      const canvas = document.createElement('canvas');
      canvas.width = cols * cellW;
      canvas.height = rows * cellH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const labelSize = Math.max(13, Math.round(qrSize * 0.055));
      for (let i = 0; i < items.length; i += 1) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = col * cellW + pad;
        const y = row * cellH + pad;
        const qrCanvas = await buildPreviewCanvas(items[i].payload, qrSize);
        ctx.drawImage(qrCanvas, x, y, qrSize, qrSize);
        drawCaption(ctx, items[i].label, x + qrSize / 2, y + qrSize + labelSize + 8, qrSize + 20, `700 ${labelSize}px Arial, Helvetica, sans-serif`, '#162033');
        drawCaption(ctx, items[i].value, x + qrSize / 2, y + qrSize + labelSize + 8 + Math.round(labelSize * 1.35), qrSize + 20, `${Math.max(10, Math.round(labelSize * 0.78))}px Arial, Helvetica, sans-serif`, '#4b5c70');
      }
      SBM.downloadDataUrl('hoja-codigos-qr.png', canvas.toDataURL('image/png'));
      SBM.toast(`Hoja con ${items.length} códigos descargada en PNG.`, 'ok');
    } catch (downloadError) {
      console.error('Error al descargar PNG:', downloadError);
      SBM.toast('No se pudo generar el PNG. Prueba con un tamaño menor.', 'error');
    }
  }

  async function downloadSvg() {
    const { items, error } = currentItems();
    if (error) { SBM.toast(error, 'error'); return; }
    if (!window.QRCodeLib) { SBM.toast('El generador QR no está disponible. Recarga la página.', 'error'); return; }
    try {
      const size = Math.min(Number(state.size) || 512, 1024);
      const svg = items.length === 1 ? await singleSvg(items[0].payload, size) : await batchSvg(items, Math.min(size, 512));
      const filename = items.length === 1 ? `${SBM.slugify(items[0].label)}-qr.svg` : 'hoja-codigos-qr.svg';
      SBM.download(filename, svg, 'image/svg+xml;charset=utf-8');
      SBM.toast(items.length === 1 ? 'QR descargado en SVG.' : `Hoja con ${items.length} códigos descargada en SVG.`, 'ok');
    } catch (downloadError) {
      console.error('Error al descargar SVG:', downloadError);
      SBM.toast('No se pudo generar el SVG.', 'error');
    }
  }

  function applyModeUI() {
    root.querySelectorAll('[data-mode]').forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const hint = root.querySelector('#qrModeHint');
    if (hint) hint.textContent = MODES[state.mode].hint;
    renderFields();
    renderOptionsSummary();
    schedulePreview();
  }

  function renderShell() {
    root.innerHTML = `
      <div class="sbm-stack">
        <section class="sbm-panel">
          <div class="sbm-panel-head">
            <div><h2><span class="sbm-step">1</span> ¿Qué quieres codificar?</h2><p>Elige un tipo de QR; las opciones de color, tamaño y logo se aplican a todos.</p></div>
          </div>
          <div class="sbm-cards" role="group" aria-label="Tipo de código QR">
            ${Object.entries(MODES).map(([id, m]) => `<button type="button" class="sbm-card-option${state.mode === id ? ' is-active' : ''}" data-mode="${id}" aria-pressed="${state.mode === id ? 'true' : 'false'}">
              <i class="${m.brand ? 'fa-brands' : 'fa-solid'} ${m.icon}" aria-hidden="true"></i>
              <strong>${esc(m.label)}</strong><small>${esc(m.hint)}</small>
            </button>`).join('')}
          </div>
        </section>

        <div class="sbm-layout sbm-layout-wide">
          <div class="sbm-stack">
            <section class="sbm-panel">
              <div class="sbm-panel-head">
                <div><h2><span class="sbm-step">2</span> Contenido del QR</h2><p id="qrModeHint"></p></div>
              </div>
              <div id="qrError" class="sbm-note sbm-warning sbm-mb" role="alert" hidden></div>
              <div id="qrFields" class="sbm-form-grid"></div>
            </section>

            <section class="sbm-panel">
              <div class="sbm-panel-head">
                <div><h2><span class="sbm-step">3</span> Diseño y logo</h2><p>Un buen contraste y un logo moderado mejoran la lectura.</p></div>
                <span class="sbm-chip" id="qrEccChip">Corrección M</span>
              </div>
              <div class="sbm-form-grid">
                <label class="sbm-field">Color del código<input type="color" class="sbm-color-input" data-bind="dark" value="${esc(state.dark)}"></label>
                <label class="sbm-field">Color de fondo<input type="color" class="sbm-color-input" data-bind="light" value="${esc(state.light)}"></label>
                <label class="sbm-field">Tamaño de descarga<select class="sbm-select" data-bind="size">
                  <option value="256"${String(state.size) === '256' ? ' selected' : ''}>256 px</option>
                  <option value="512"${String(state.size) === '512' ? ' selected' : ''}>512 px</option>
                  <option value="1024"${String(state.size) === '1024' ? ' selected' : ''}>1024 px</option>
                </select></label>
                <label class="sbm-field">Margen (módulos)<select class="sbm-select" data-bind="margin">
                  <option value="0"${String(state.margin) === '0' ? ' selected' : ''}>Sin margen</option>
                  <option value="1"${String(state.margin) === '1' ? ' selected' : ''}>1</option>
                  <option value="2"${String(state.margin) === '2' ? ' selected' : ''}>2 (recomendado)</option>
                  <option value="4"${String(state.margin) === '4' ? ' selected' : ''}>4</option>
                </select></label>
                <label class="sbm-field">Corrección de errores<select class="sbm-select" data-bind="ecc">
                  <option value="L"${state.ecc === 'L' ? ' selected' : ''}>L · 7%</option>
                  <option value="M"${state.ecc === 'M' ? ' selected' : ''}>M · 15%</option>
                  <option value="Q"${state.ecc === 'Q' ? ' selected' : ''}>Q · 25%</option>
                  <option value="H"${state.ecc === 'H' ? ' selected' : ''}>H · 30%</option>
                </select></label>
                <label class="sbm-field">Logo en el centro<input type="file" class="sbm-input" id="qrLogoInput" accept="image/png,image/jpeg,image/webp" style="padding:.42rem"></label>
                <div class="sbm-field sbm-full" id="qrLogoStatus"></div>
                <label class="sbm-field sbm-full">Tamaño del logo: <span id="qrLogoScaleLabel">${esc(state.logoScale)}%</span>
                  <input type="range" min="14" max="30" step="1" value="${esc(state.logoScale)}" data-bind="logoScale" style="width:100%;accent-color:var(--sbm-cyan)">
                  <small>Con logo se fuerza corrección H. Mantén el logo por debajo del 25% del ancho y prueba el código antes de imprimir.</small>
                </label>
              </div>
            </section>
          </div>

          <aside class="sbm-sticky">
            <section class="sbm-panel">
              <div class="sbm-panel-head">
                <div><h2><span class="sbm-step">4</span> Vista previa y descarga</h2><p id="qrInfo">Completa los datos para ver la vista previa.</p></div>
                <span class="sbm-chip"><i class="fa-solid fa-eye"></i> En vivo</span>
              </div>
              <div id="qrPreview" class="qr-preview" aria-live="polite"></div>
              <div id="qrPayloadBox" class="sbm-mt" hidden>
                <div class="sbm-divider-label">Contenido codificado</div>
                <div class="sbm-input-group">
                  <code class="sbm-code" id="qrPayloadText" style="max-height:90px;flex:1"></code>
                  <button type="button" class="sbm-btn sbm-btn-secondary sbm-btn-icon" data-action="copy-payload" aria-label="Copiar contenido" title="Copiar contenido"><i class="fa-solid fa-copy"></i></button>
                </div>
              </div>
              <hr class="sbm-divider">
              <div class="sbm-row">
                <button type="button" class="sbm-btn sbm-btn-primary" data-action="download-png" disabled><i class="fa-solid fa-download"></i> PNG</button>
                <button type="button" class="sbm-btn sbm-btn-secondary" data-action="download-svg" disabled><i class="fa-solid fa-download"></i> SVG</button>
                <span class="sbm-spacer"></span>
                <button type="button" class="sbm-btn sbm-btn-ghost sbm-btn-sm" data-action="reset"><i class="fa-solid fa-eraser"></i> Limpiar</button>
              </div>
              <p class="sbm-app-footer-note">Los QR son estáticos: si cambias la URL, debes generar e imprimir uno nuevo. Verifica cada código con la cámara de un teléfono antes de imprimir. Todo el procesamiento ocurre en tu navegador.</p>
            </section>
          </aside>
        </div>
      </div>`;
    applyModeUI();
  }

  root.addEventListener('click', (event) => {
    const modeBtn = event.target.closest('[data-mode]');
    if (modeBtn) {
      state.mode = modeBtn.dataset.mode;
      saveDraft();
      applyModeUI();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    const act = action.dataset.action;
    if (act === 'download-png') downloadPng();
    if (act === 'download-svg') downloadSvg();
    if (act === 'copy-payload') {
      const text = root.querySelector('#qrPayloadText')?.textContent || '';
      if (text) SBM.copy(text, 'Contenido copiado al portapapeles.');
    }
    if (act === 'remove-logo') {
      logoDataUrl = '';
      logoImage = null;
      const input = root.querySelector('#qrLogoInput');
      if (input) input.value = '';
      renderOptionsSummary();
      renderPreview();
    }
    if (act === 'reset') {
      if (!confirm('¿Limpiar los datos y opciones de QR BUSINESS?')) return;
      const keepLogo = false;
      state = defaultState();
      if (!keepLogo) { logoDataUrl = ''; logoImage = null; }
      SBM.store.remove(DRAFT_KEY);
      renderShell();
      SBM.toast('Formulario reiniciado.', 'ok');
    }
  });

  root.addEventListener('input', (event) => {
    const target = event.target;
    if (!target.dataset || !target.dataset.bind) return;
    const key = target.dataset.bind;
    if (target.type === 'checkbox') {
      state[key] = target.checked;
      if (key === 'phoneSms') {
        renderFields();
      }
    } else {
      state[key] = target.value;
      if (key === 'wifiSecurity') renderFields();
      if (key === 'logoScale') {
        const label = root.querySelector('#qrLogoScaleLabel');
        if (label) label.textContent = `${target.value}%`;
      }
    }
    saveDraft();
    schedulePreview();
  });
  root.addEventListener('change', (event) => {
    const target = event.target;
    if (target.id === 'qrLogoInput') {
      const file = target.files && target.files[0];
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
        SBM.toast('Usa una imagen PNG, JPG o WebP.', 'error');
        target.value = '';
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        SBM.toast('El logo supera 2 MB. Elige una imagen más pequeña.', 'error');
        target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          logoDataUrl = String(reader.result);
          logoImage = img;
          renderOptionsSummary();
          renderPreview();
          SBM.toast('Logo cargado. Recuerda probar el código antes de imprimir.', 'ok');
        };
        img.onerror = () => SBM.toast('No se pudo leer la imagen del logo.', 'error');
        img.src = String(reader.result);
      };
      reader.onerror = () => SBM.toast('No se pudo leer el archivo.', 'error');
      reader.readAsDataURL(file);
      return;
    }
    if (target.dataset && target.dataset.bind) {
      if (target.type === 'color') {
        state[target.dataset.bind] = target.value;
        saveDraft();
        schedulePreview();
      }
    }
  });

  renderShell();
})();
