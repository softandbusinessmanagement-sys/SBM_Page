/* SBM TECH · Utilidades compartidas para herramientas locales (sin dependencias). */
(function (global) {
  'use strict';
  const SBM = {};
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  SBM.escape = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => entities[c]);
  };
  SBM.$ = (selector, root) => (root || document).querySelector(selector);
  SBM.$$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  SBM.num = function (value, fallback = 0) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
    const raw = String(value == null ? '' : value).trim().replace(/\s/g, '');
    if (!raw) return fallback;
    // Acepta 1,234.56 y 1.234,56
    let normalized = raw;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(raw)) normalized = raw.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d+,\d+$/.test(raw)) normalized = raw.replace(',', '.');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  SBM.money = function (value, currency = 'PEN', digits = 2) {
    const n = Number.isFinite(Number(value)) ? Number(value) : 0;
    try {
      return new Intl.NumberFormat('es-PE', {
        style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits,
      }).format(n);
    } catch (error) {
      return `${currency} ${n.toFixed(digits)}`;
    }
  };
  SBM.number = function (value, digits = 2) {
    const n = Number.isFinite(Number(value)) ? Number(value) : 0;
    return new Intl.NumberFormat('es-PE', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  };
  SBM.slugify = function (value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'archivo';
  };
  SBM.uid = function (prefix = 'id') {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') return global.crypto.randomUUID();
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  };
  SBM.debounce = function (fn, wait = 250) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  };
  SBM.bytes = function (value) {
    const bytes = Number(value) || 0;
    if (bytes < 1024) return `${bytes} B`;
    const units = ['KB', 'MB', 'GB'];
    let amount = bytes / 1024;
    let i = 0;
    while (amount >= 1024 && i < units.length - 1) { amount /= 1024; i += 1; }
    return `${amount.toFixed(amount >= 10 ? 1 : 2)} ${units[i]}`;
  };
  SBM.toast = function (message, type = 'info', duration = 3800) {
    if (typeof document === 'undefined') return;
    let region = document.getElementById('sbmToasts');
    if (!region) {
      region = document.createElement('div');
      region.id = 'sbmToasts';
      region.className = 'sbm-toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    const toast = document.createElement('div');
    toast.className = `sbm-toast${type === 'error' ? ' is-error' : type === 'ok' ? ' is-ok' : ''}`;
    const icon = document.createElement('i');
    icon.className = `fa-solid ${type === 'error' ? 'fa-circle-exclamation' : type === 'ok' ? 'fa-circle-check' : 'fa-circle-info'}`;
    icon.setAttribute('aria-hidden', 'true');
    const span = document.createElement('span');
    span.textContent = message;
    toast.append(icon, span);
    region.appendChild(toast);
    setTimeout(() => toast.remove(), duration);
  };
  SBM.copy = async function (text, okMessage = 'Copiado al portapapeles.') {
    const value = String(text == null ? '' : text);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        throw new Error('clipboard no disponible');
      }
      SBM.toast(okMessage, 'ok');
      return true;
    } catch (error) {
      try {
        const area = document.createElement('textarea');
        area.value = value;
        area.setAttribute('readonly', '');
        area.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        if (ok) { SBM.toast(okMessage, 'ok'); return true; }
      } catch (fallbackError) { /* sin portapapeles */ }
      SBM.toast('No se pudo copiar. Selecciona el texto y cópialo manualmente.', 'error');
      return false;
    }
  };
  SBM.download = function (filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  SBM.downloadDataUrl = function (filename, dataUrl) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };
  SBM.printHtml = function (title, bodyHtml, extraCss = '') {
    const win = global.open('', '_blank');
    if (!win) {
      SBM.toast('Permite ventanas emergentes para imprimir o guardar como PDF.', 'error');
      return false;
    }
    const doc = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${SBM.escape(title)}</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;padding:32px;color:#162033;background:#fff;font:13px/1.55 Arial,Helvetica,sans-serif}
  .print-sheet{max-width:820px;margin:0 auto}
  h1,h2,h3{line-height:1.22;color:#0f3d56}
  h1{font-size:22px;margin:0 0 8px}
  h2{font-size:15px;margin:18px 0 6px}
  h3{font-size:13px;margin:12px 0 4px}
  p{margin:6px 0}
  table{width:100%;border-collapse:collapse;margin:8px 0}
  th,td{padding:6px 8px;border-bottom:1px solid #dbe3ec;text-align:left;vertical-align:top}
  th{background:#f2f7fa;color:#23445c;font-size:11px;text-transform:uppercase;letter-spacing:.03em}
  .num{text-align:right;white-space:nowrap}
  .doc-muted{color:#5a6b80}
  .doc-disclaimer{margin-top:18px;padding-top:10px;border-top:1px solid #d7dfe8;color:#5a6b80;font-size:10.5px}
  .print-toolbar{max-width:820px;margin:0 auto 18px;display:flex;justify-content:flex-end;gap:8px}
  .print-toolbar button{padding:9px 14px;border:0;border-radius:8px;background:#0e7490;color:#fff;font:600 13px Arial;cursor:pointer}
  .print-toolbar button.secondary{background:#e2e8f0;color:#1e293b}
  @media print{body{padding:0}.print-toolbar{display:none}@page{margin:15mm}}
  ${extraCss}
</style></head><body>
<div class="print-toolbar"><button type="button" data-print>Imprimir / Guardar PDF</button><button type="button" class="secondary" data-close>Cerrar</button></div>
<div class="print-sheet">${bodyHtml}</div>
</body></html>`;
    win.document.open();
    win.document.write(doc);
    win.document.close();
    win.document.querySelector('[data-print]')?.addEventListener('click', () => win.print());
    win.document.querySelector('[data-close]')?.addEventListener('click', () => win.close());
    win.focus();
    return true;
  };
  SBM.store = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (error) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (error) { return false; }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (error) { /* almacenamiento bloqueado */ }
    },
  };
  SBM.safeUrl = function (value, allowed = ['http:', 'https:', 'mailto:', 'tel:']) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
      const url = new URL(raw);
      return allowed.includes(url.protocol) ? raw : '';
    } catch (error) {
      if (/^https?:\/\//i.test(raw)) return raw;
      return '';
    }
  };
  SBM.today = function () {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
  };
  SBM.formatDate = function (value, locale = 'es-PE') {
    if (!value) return '';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
  };
  SBM.bindCopyButtons = function (root) {
    if (!root) return;
    root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-sbm-copy]');
      if (!button) return;
      const value = button.dataset.sbmCopy;
      const custom = value && value !== 'true' ? value : button.dataset.copyValue;
      if (custom) SBM.copy(custom);
    });
  };
  global.SBM = SBM;
  if (typeof module !== 'undefined' && module.exports) module.exports = SBM;
})(typeof window !== 'undefined' ? window : globalThis);
