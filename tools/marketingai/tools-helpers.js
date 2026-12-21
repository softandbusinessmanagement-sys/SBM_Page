/* SBM TECH · MARKETING AI · Utilidades compartidas por las plantillas locales */
(function () {
  'use strict';
  const M = {};
  M.tools = {};
  M.TONE = [['claro', 'Claro y directo'], ['cercano', 'Cercano y amable'], ['profesional', 'Profesional'], ['comercial', 'Comercial'], ['tecnico', 'Técnico']];
  M.F = (key, label, type = 'text', def = '', extra = {}) => ({ key, label, type, def, ...extra });
  M.register = (id, tool) => { M.tools[id] = tool; };
  M.trim = (v) => String(v == null ? '' : v).trim();
  M.lines = (v) => M.trim(v).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  M.num = (v, fallback = 0) => (window.SBM ? window.SBM.num(v, fallback) : Number(v) || fallback);
  M.pct = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : `${Number(n).toFixed(2)}%`);
  M.money = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : window.SBM.money(Number(n)));
  M.mdCell = (v) => String(v == null ? '' : v).replace(/\|/g, '/').replace(/\r?\n/g, ' ');
  M.mdTable = (headers, rows) => [
    `| ${headers.map(M.mdCell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(M.mdCell).join(' | ')} |`),
  ].join('\n');
  M.csv = (headers, rows) => {
    const cell = (value) => {
      const s = String(value == null ? '' : value);
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return `\uFEFF${[headers, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}`;
  };
  M.esc = (v) => window.SBM.escape(v);
  M.kpi = (items) => `<div class="sbm-kpi-grid sbm-mb">${items.map(([label, value, cls]) => `<div class="sbm-kpi"><span>${M.esc(label)}</span><strong class="${cls || 'is-accent'}">${M.esc(value)}</strong></div>`).join('')}</div>`;
  M.chip = (ok, okText = 'Aprobado', badText = 'Revisar') => `<span class="sbm-chip ${ok ? 'sbm-chip-ok' : 'sbm-chip-warn'}">${M.esc(ok ? okText : badText)}</span>`;
  M.stamp = () => `Generado localmente el ${window.SBM.formatDate(window.SBM.today())} · SBM TECH`;
  M.checkTable = (checks) => `<div class="sbm-table-wrap"><table class="sbm-table"><thead><tr><th>Control</th><th>Estado</th><th>Detalle</th></tr></thead><tbody>${checks.map((c) => `<tr><td>${M.esc(c.label)}</td><td>${M.chip(c.ok)}</td><td>${M.esc(c.detail || '')}</td></tr>`).join('')}</tbody></table></div>`;
  window.SBM_MKT = M;
})();
