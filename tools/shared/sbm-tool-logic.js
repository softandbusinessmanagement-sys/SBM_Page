/* SBM TECH · Lógica pura y reutilizable para herramientas locales.
   Funciona en navegador (window.SBMToolLogic) y en Node (module.exports). */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SBMToolLogic = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ---------- PRECIOPRO ---------- */
  function calculatePricing(input = {}) {
    const cost = Number(input.cost) || 0;
    const extra = Number(input.extra) || 0;
    const overhead = Number(input.overhead) || 0;
    const margin = Number(input.margin);
    const igvRate = input.igv === undefined || input.igv === '' ? 18 : Number(input.igv);
    if (cost < 0 || extra < 0 || overhead < 0) throw new Error('Los costos no pueden ser negativos.');
    const base = cost + extra + overhead;
    if (!(base > 0)) throw new Error('El costo total debe ser mayor que cero.');
    if (!Number.isFinite(margin) || margin < 0 || margin >= 100) throw new Error('El margen debe estar entre 0% y 99.99%.');
    if (!Number.isFinite(igvRate) || igvRate < 0 || igvRate > 100) throw new Error('El IGV debe estar entre 0% y 100%.');
    const net = base / (1 - margin / 100);
    const igv = net * (igvRate / 100);
    const gross = net + igv;
    const profit = net - base;
    return {
      base: round2(base), net: round2(net), igv: round2(igv), gross: round2(gross),
      profit: round2(profit), margin: round2((profit / net) * 100),
      markup: round2((profit / base) * 100), igvRate,
    };
  }

  function pricingFromGross(input = {}) {
    const cost = Number(input.cost) || 0;
    const extra = Number(input.extra) || 0;
    const overhead = Number(input.overhead) || 0;
    const gross = Number(input.gross);
    const igvRate = input.igv === undefined || input.igv === '' ? 18 : Number(input.igv);
    if (!(gross > 0)) throw new Error('El precio final debe ser mayor que cero.');
    if (!Number.isFinite(igvRate) || igvRate < 0 || igvRate > 100) throw new Error('El IGV debe estar entre 0% y 100%.');
    const base = cost + extra + overhead;
    const net = gross / (1 + igvRate / 100);
    const igv = gross - net;
    const profit = net - base;
    return {
      base: round2(base), net: round2(net), igv: round2(igv), gross: round2(gross),
      profit: round2(profit), margin: net > 0 ? round2((profit / net) * 100) : 0,
      markup: base > 0 ? round2((profit / base) * 100) : 0, igvRate,
    };
  }

  /* ---------- STOCKCALC ---------- */
  function calculateInventory(input = {}) {
    const daily = Number(input.daily);
    const lead = Number(input.lead);
    const safety = Number(input.safety) || 0;
    const stock = Number(input.stock) || 0;
    const unitCost = Number(input.unitCost) || 0;
    const sold = Number(input.sold) || 0;
    const average = Number(input.average) || 0;
    const period = Number(input.period) || 0;
    const reviewDays = input.reviewDays === undefined ? 7 : Number(input.reviewDays);
    const orderCost = Number(input.orderCost) || 0;
    const holdRate = Number(input.holdRate) || 0;
    if (!Number.isFinite(daily) || daily < 0) throw new Error('Las ventas diarias deben ser un número igual o mayor a cero.');
    if (!Number.isFinite(lead) || lead <= 0) throw new Error('Los días de reposición deben ser mayores que cero.');
    if (!Number.isFinite(safety) || safety < 0) throw new Error('Los días de seguridad no pueden ser negativos.');
    if (!Number.isFinite(reviewDays) || reviewDays < 0) throw new Error('Los días de revisión no pueden ser negativos.');
    if (stock < 0) throw new Error('El stock actual no puede ser negativo.');
    if (unitCost < 0) throw new Error('El costo unitario no puede ser negativo.');
    const reorderPoint = Math.ceil(daily * (lead + safety) - 1e-9);
    const targetStock = Math.ceil(daily * (lead + safety + reviewDays) - 1e-9);
    const suggestedPurchase = Math.max(0, targetStock - stock);
    const coverage = daily > 0 ? stock / daily : null;
    const turnover = average > 0 && period > 0 ? sold / average * (365 / period) : null;
    const annualDemand = daily * 365;
    const eoq = orderCost > 0 && holdRate > 0 && unitCost > 0 && annualDemand > 0
      ? Math.sqrt((2 * annualDemand * orderCost) / (unitCost * (holdRate / 100)))
      : null;
    return {
      reorderPoint, targetStock, suggestedPurchase, coverage,
      turnover, stockValue: round2(stock * unitCost),
      annualDemand: Math.ceil(annualDemand),
      eoq: eoq === null ? null : Math.ceil(eoq),
    };
  }

  /* ---------- NEGOCIAI ---------- */
  function calculateBreakEven(input = {}) {
    const price = Number(input.price);
    const variable = Number(input.variable);
    const fixed = Number(input.fixed) || 0;
    const targetProfit = Number(input.targetProfit) || 0;
    if (!(price > 0)) throw new Error('El precio promedio debe ser mayor que cero.');
    if (!Number.isFinite(variable) || variable < 0) throw new Error('El costo variable no puede ser negativo.');
    if (!Number.isFinite(fixed) || fixed < 0) throw new Error('Los gastos fijos no pueden ser negativos.');
    const contribution = price - variable;
    const marginPct = contribution / price * 100;
    if (contribution <= 0) {
      return { contribution: round2(contribution), marginPct: round2(marginPct), units: null, revenue: null, targetUnits: null, targetRevenue: null, viable: false };
    }
    const units = Math.ceil(fixed / contribution - 1e-9);
    const targetUnits = Math.ceil((fixed + targetProfit) / contribution - 1e-9);
    return {
      contribution: round2(contribution), marginPct: round2(marginPct),
      units: Math.max(0, units), revenue: round2(Math.max(0, units) * price),
      targetUnits: Math.max(0, targetUnits), targetRevenue: round2(Math.max(0, targetUnits) * price), viable: true,
    };
  }

  /* ---------- LINKPRO / BIOPRO ---------- */
  function normalizePhone(value) {
    return String(value || '').replace(/\D/g, '');
  }
  function buildWhatsAppUrl(phone, message) {
    const digits = normalizePhone(phone);
    if (!digits) return '';
    return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
  }
  function encodeVCard(data = {}) {
    const clean = (value) => String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').replace(/([,;\\])/g, '\\$1').trim();
    const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${clean(data.name || 'Sin nombre')}`];
    if (data.role) lines.push(`TITLE:${clean(data.role)}`);
    if (data.company) lines.push(`ORG:${clean(data.company)}`);
    if (data.phone) lines.push(`TEL;TYPE=CELL:${clean(data.phone)}`);
    if (data.email) lines.push(`EMAIL;TYPE=INTERNET:${clean(data.email)}`);
    if (data.website) lines.push(`URL:${clean(data.website)}`);
    if (data.address) lines.push(`ADR;TYPE=WORK:;;${clean(data.address)};;;;`);
    if (data.note) lines.push(`NOTE:${clean(data.note)}`);
    lines.push('END:VCARD');
    return lines.join('\r\n');
  }

  /* ---------- ESTUDIAI ---------- */
  function parseFlashcards(text, separator = '|') {
    const cards = [];
    const seen = new Set();
    String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const sep = separator === 'auto' ? (trimmed.includes('|') ? '|' : trimmed.includes('::') ? '::' : '\t') : separator;
      const idx = trimmed.indexOf(sep);
      if (idx < 1) return;
      const q = trimmed.slice(0, idx).trim();
      const a = trimmed.slice(idx + sep.length).trim();
      if (!q || !a) return;
      const key = `${q.toLowerCase()}::${a.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      cards.push({ q, a });
    });
    return cards;
  }
  function shuffleCards(cards, rng = Math.random) {
    const copy = cards.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /* ---------- WEBTOOLS / CODERAI ---------- */
  function analyzeText(text) {
    const source = String(text == null ? '' : text);
    const trimmed = source.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = source ? source.split(/\r?\n/).length : 0;
    const sentences = trimmed ? (trimmed.match(/[.!?…]+(?:\s|$)/g) || []).length || 1 : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
    return {
      characters: source.length,
      charactersNoSpaces: source.replace(/\s/g, '').length,
      words, lines, sentences, paragraphs,
      readingMinutes: words ? Math.max(1, Math.ceil(words / 200)) : 0,
    };
  }
  function encodeBase64Utf8(text) {
    const bytes = new TextEncoder().encode(String(text == null ? '' : text));
    let binary = '';
    bytes.forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }
  function decodeBase64Utf8(text) {
    const cleaned = String(text || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!cleaned) return '';
    const padded = cleaned + '='.repeat((4 - cleaned.length % 4) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
  function convertColor(hexInput) {
    const raw = String(hexInput || '').trim().replace(/^#/, '');
    if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) throw new Error('Ingresa un color HEX válido de 3 o 6 dígitos.');
    const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h /= 6;
    }
    return {
      hex: `#${full.toUpperCase()}`,
      rgb: [r, g, b],
      rgbCss: `rgb(${r}, ${g}, ${b})`,
      hsl: [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)],
      hslCss: `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
    };
  }
  function relativeLuminance(rgb) {
    const [r, g, b] = rgb.map((value) => {
      const channel = value / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrastRatio(rgbA, rgbB) {
    const a = relativeLuminance(rgbA), b = relativeLuminance(rgbB);
    const lighter = Math.max(a, b), darker = Math.min(a, b);
    return (lighter + 0.05) / (darker + 0.05);
  }
  function parseJsonWithError(text) {
    const source = String(text == null ? '' : text);
    if (!source.trim()) throw new Error('Pega un JSON para validar.');
    try {
      return { value: JSON.parse(source) };
    } catch (error) {
      const match = /position (\d+)/.exec(error.message);
      let line = null, column = null, excerpt = '';
      if (match) {
        const pos = Number(match[1]);
        const before = source.slice(0, pos);
        line = before.split(/\n/).length;
        column = pos - before.lastIndexOf('\n');
        excerpt = source.split(/\r?\n/)[line - 1] || '';
      }
      const clean = error.message.replace(/\s*in JSON at position \d+.*$/i, '').replace(/^JSON\.parse: /, '');
      throw new Error(line ? `JSON inválido (línea ${line}, columna ${column}): ${clean}` : `JSON inválido: ${clean}`);
    }
  }
  function testRegex(pattern, flags, text) {
    if (!pattern) throw new Error('Escribe una expresión regular.');
    const safeFlags = Array.from(new Set(String(flags || '').replace(/[^dgimsuvy]/g, '').split(''))).join('');
    let regex;
    try { regex = new RegExp(pattern, safeFlags.includes('g') ? safeFlags : `${safeFlags}g`); }
    catch (error) { throw new Error(`Expresión regular inválida: ${error.message}`); }
    const matches = [];
    const source = String(text == null ? '' : text);
    let match;
    let guard = 0;
    while ((match = regex.exec(source)) !== null && guard < 500) {
      matches.push({ text: match[0], index: match.index, groups: match.slice(1) });
      if (match[0] === '') regex.lastIndex += 1;
      guard += 1;
    }
    return { matches, count: matches.length, truncated: guard >= 500 };
  }
  function decodeJwt(token) {
    const parts = String(token || '').trim().split('.');
    if (parts.length < 2) throw new Error('El token JWT debe tener al menos header.payload.firma.');
    const decodePart = (part) => {
      try {
        const json = decodeBase64Utf8(part);
        return JSON.parse(json);
      } catch (error) { throw new Error('Una sección del JWT no contiene JSON Base64URL válido.'); }
    };
    const header = decodePart(parts[0]);
    const payload = decodePart(parts[1]);
    const now = Math.floor(Date.now() / 1000);
    const exp = typeof payload.exp === 'number' ? payload.exp : null;
    return {
      header, payload,
      algorithm: header.alg || 'desconocido',
      expiresAt: exp ? new Date(exp * 1000) : null,
      expired: exp ? exp <= now : null,
      issuedAt: typeof payload.iat === 'number' ? new Date(payload.iat * 1000) : null,
      signaturePresent: Boolean(parts[2]),
    };
  }
  function buildSql(input = {}) {
    const action = String(input.action || 'select').toLowerCase();
    const rawTable = String(input.table || '').trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(rawTable)) throw new Error('Escribe un nombre de tabla válido (letras, números y guion bajo).');
    const columns = String(input.columns || '').split(',').map((c) => c.trim()).filter(Boolean);
    columns.forEach((c) => { if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(c)) throw new Error(`Columna inválida: ${c}`); });
    const q = `"${rawTable}"`;
    if (action === 'select') {
      return `SELECT ${columns.length ? columns.map((c) => `"${c}"`).join(', ') : '*'}\nFROM ${q}\nLIMIT 100;`;
    }
    if (!columns.length) throw new Error('Indica al menos una columna para esta operación.');
    if (action === 'insert') {
      return `INSERT INTO ${q} (${columns.map((c) => `"${c}"`).join(', ')})\nVALUES (${columns.map(() => '?').join(', ')});`;
    }
    if (action === 'update') {
      return `UPDATE ${q}\nSET ${columns.map((c) => `"${c}" = ?`).join(', ')}\nWHERE id = ?;`;
    }
    if (action === 'delete') {
      return `DELETE FROM ${q}\nWHERE id = ?;`;
    }
    throw new Error('Operación SQL no compatible.');
  }

  /* ---------- CONSTRUCALC ---------- */
  function positiveNumber(value, label) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) throw new Error(`${label} debe ser mayor que cero.`);
    return n;
  }
  function nonNegativeNumber(value, label, fallback = 0) {
    if (value === undefined || value === null || value === '') return fallback;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) throw new Error(`${label} no puede ser negativo.`);
    return n;
  }
  function calculateMortar(input = {}) {
    const area = positiveNumber(input.area, 'El área');
    const thickness = positiveNumber(input.thickness, 'El espesor');
    const waste = Math.min(50, nonNegativeNumber(input.waste, 'El desperdicio', 10));
    const parts = String(input.mix || '1:4').split(':').map(Number);
    const sandPart = parts.length === 2 && parts[0] === 1 ? parts[1] : 4;
    if (!Number.isFinite(sandPart) || sandPart <= 0 || sandPart > 10) throw new Error('La mezcla debe tener el formato 1:4, 1:5 o 1:6.');
    const volume = area * thickness / 100;
    const dryVolume = volume * 1.33 * (1 + waste / 100);
    const cementVol = dryVolume / (1 + sandPart);
    const sandVol = dryVolume * sandPart / (1 + sandPart);
    const bags = cementVol / 0.035;
    const water = bags * 42.5 * 0.55;
    return {
      volume: round2(volume), dryVolume: round2(dryVolume),
      cementM3: round2(cementVol), sandM3: round2(sandVol),
      cementBags: Math.ceil(bags - 1e-9), waterL: Math.round(water),
    };
  }
  function calculateConcrete(input = {}) {
    const area = positiveNumber(input.area, 'El área');
    const thickness = positiveNumber(input.thickness, 'El espesor');
    const waste = Math.min(50, nonNegativeNumber(input.waste, 'El desperdicio', 10));
    const parts = String(input.mix || '1:2:3').split(':').map(Number);
    const valid = parts.length === 3 && parts[0] === 1 && parts[1] > 0 && parts[2] > 0;
    const [, sandPart, stonePart] = valid ? parts : [1, 2, 3];
    const volume = area * thickness / 100;
    const dryVolume = volume * 1.54 * (1 + waste / 100);
    const total = 1 + sandPart + stonePart;
    const cementVol = dryVolume / total;
    const bags = cementVol / 0.0325;
    const water = bags * 42.5 * 0.5;
    return {
      volume: round2(volume), dryVolume: round2(dryVolume),
      cementM3: round2(cementVol), sandM3: round2(dryVolume * sandPart / total),
      stoneM3: round2(dryVolume * stonePart / total),
      cementBags: Math.ceil(bags - 1e-9), waterL: Math.round(water),
    };
  }
  function calculateBricks(input = {}) {
    const area = positiveNumber(input.area, 'El área del muro');
    const perM2 = positiveNumber(input.perM2 === undefined ? 39 : input.perM2, 'Las unidades por m²');
    const waste = Math.min(50, nonNegativeNumber(input.waste, 'El desperdicio', 5));
    const mortarPerM2 = nonNegativeNumber(input.mortarPerM2, 'El mortero por m²', 0.022);
    return {
      units: Math.ceil(area * perM2 * (1 + waste / 100) - 1e-9),
      perM2, area,
      mortarM3: round2(area * mortarPerM2 * (1 + waste / 100)),
    };
  }
  function calculatePaint(input = {}) {
    const area = positiveNumber(input.area, 'El área a pintar');
    const coats = positiveNumber(input.coats === undefined ? 2 : input.coats, 'El número de manos');
    const yieldPerLiter = positiveNumber(input.yieldPerLiter === undefined ? 8 : input.yieldPerLiter, 'El rendimiento (m²/L)');
    const waste = Math.min(50, nonNegativeNumber(input.waste, 'El desperdicio', 10));
    const liters = area * coats / yieldPerLiter * (1 + waste / 100);
    const rounded = round2(liters);
    return {
      liters: rounded,
      gallons: round2(rounded / 3.78541),
      buckets19L: Math.ceil(rounded / 19 - 1e-9),
    };
  }
  function calculateFlooring(input = {}) {
    const area = positiveNumber(input.area, 'El área del piso');
    const boxCoverage = positiveNumber(input.boxCoverage, 'La cobertura por caja');
    const waste = Math.min(50, nonNegativeNumber(input.waste, 'El desperdicio', 10));
    const pricePerBox = nonNegativeNumber(input.pricePerBox, 'El precio por caja', 0);
    const boxes = Math.ceil(area * (1 + waste / 100) / boxCoverage - 1e-9);
    return {
      boxes, coverage: round2(boxes * boxCoverage),
      cost: round2(boxes * pricePerBox), pricePerBox,
    };
  }
  function calculateBudget(input = {}) {
    const applyIgv = input.applyIgv !== false;
    const taxRate = input.taxRate === undefined ? 18 : nonNegativeNumber(input.taxRate, 'La tasa de IGV', 18);
    const items = Array.isArray(input.items) ? input.items : [];
    let subtotal = 0;
    const rows = items.map((item) => {
      const description = String(item && item.description || '').trim();
      const quantity = nonNegativeNumber(item && item.quantity, 'La cantidad', 0);
      const unitPrice = nonNegativeNumber(item && item.unitPrice, 'El precio unitario', 0);
      const amount = quantity * unitPrice;
      if (description || amount > 0) subtotal += amount;
      return { description: description || 'Partida sin descripción', unit: String(item && item.unit || '').trim() || 'und', quantity, unitPrice, amount: round2(amount) };
    });
    subtotal = round2(subtotal);
    const igv = applyIgv ? round2(subtotal * taxRate / 100) : 0;
    return { rows, subtotal, igv, total: round2(subtotal + igv), taxRate, applyIgv };
  }

  /* ---------- DOCUPRO ---------- */
  function calculateDocumentTotals(input = {}) {
    const items = Array.isArray(input.items) ? input.items : [];
    const taxRate = input.taxRate === undefined || input.taxRate === '' ? 18 : Number(input.taxRate);
    const globalDiscount = input.globalDiscount === undefined || input.globalDiscount === '' ? 0 : Number(input.globalDiscount);
    const pricesIncludeTax = Boolean(input.pricesIncludeTax);
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) throw new Error('La tasa de impuesto debe estar entre 0% y 100%.');
    if (!Number.isFinite(globalDiscount) || globalDiscount < 0 || globalDiscount >= 100) throw new Error('El descuento debe estar entre 0% y 99.99%.');
    let subtotal = 0;
    const lines = items.map((item) => {
      const description = String(item && item.description || '').trim();
      const quantity = nonNegativeNumber(item && item.quantity, 'La cantidad', 0);
      const unitPrice = nonNegativeNumber(item && item.unitPrice, 'El precio unitario', 0);
      const amount = round2(quantity * unitPrice);
      if (description || amount > 0) subtotal += amount;
      return { description: description || 'Concepto', unit: String(item && item.unit || '').trim() || 'und', quantity, unitPrice, amount };
    }).filter((line) => line.description !== 'Concepto' || line.amount > 0);
    subtotal = round2(subtotal);
    const discountAmount = round2(subtotal * globalDiscount / 100);
    const base = round2(subtotal - discountAmount);
    let net, tax, total;
    if (pricesIncludeTax) {
      total = base;
      net = round2(total / (1 + taxRate / 100));
      tax = round2(total - net);
    } else {
      net = base;
      tax = round2(net * taxRate / 100);
      total = round2(net + tax);
    }
    return { lines, subtotal, discountAmount, net, tax, total, taxRate, globalDiscount, pricesIncludeTax };
  }

  /* ---------- QRBUSINESS ---------- */
  function escapeWifi(value) {
    return String(value == null ? '' : value).replace(/([\\;,:"])/g, '\\$1');
  }
  function buildQrPayload(input = {}) {
    const type = String(input.type || 'url').toLowerCase();
    const str = (value) => String(value == null ? '' : value).trim();
    if (type === 'url') {
      const raw = str(input.url);
      if (!raw) throw new Error('Ingresa una URL.');
      const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
      let parsed;
      try { parsed = new URL(candidate); } catch (error) { throw new Error('La URL no es válida.'); }
      if (!/^https?:$/i.test(parsed.protocol) || !parsed.hostname.includes('.')) throw new Error('Usa una URL http(s) con un dominio válido.');
      return parsed.toString();
    }
    if (type === 'text') {
      const text = str(input.text);
      if (!text) throw new Error('Escribe el texto que quieres codificar.');
      return text;
    }
    if (type === 'phone') {
      const raw = str(input.phone);
      const digits = normalizePhone(raw);
      if (digits.length < 6) throw new Error('Ingresa un número de teléfono válido.');
      return `tel:${raw.startsWith('+') ? '+' : ''}${digits}`;
    }
    if (type === 'whatsapp') {
      const digits = normalizePhone(input.phone);
      if (digits.length < 7) throw new Error('Ingresa el número de WhatsApp con código de país.');
      const message = str(input.message);
      return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
    }
    if (type === 'email') {
      const to = str(input.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new Error('Ingresa un correo electrónico válido.');
      const params = [];
      if (str(input.subject)) params.push(`subject=${encodeURIComponent(str(input.subject))}`);
      if (str(input.body)) params.push(`body=${encodeURIComponent(str(input.body))}`);
      return `mailto:${to}${params.length ? `?${params.join('&')}` : ''}`;
    }
    if (type === 'sms') {
      const raw = str(input.phone);
      const digits = normalizePhone(raw);
      if (digits.length < 6) throw new Error('Ingresa un número de teléfono válido.');
      return `SMSTO:${raw.startsWith('+') ? '+' : ''}${digits}:${str(input.message)}`;
    }
    if (type === 'wifi') {
      const ssid = str(input.ssid);
      if (!ssid) throw new Error('Ingresa el nombre de la red WiFi.');
      const security = ['WPA', 'WEP', 'nopass'].includes(input.security) ? input.security : 'WPA';
      const password = String(input.password == null ? '' : input.password);
      if (security !== 'nopass' && !password) throw new Error('Ingresa la contraseña de la red o marca «Sin contraseña».');
      if (security === 'nopass') return `WIFI:T:nopass;S:${escapeWifi(ssid)};;`;
      return `WIFI:T:${security};S:${escapeWifi(ssid)};P:${escapeWifi(password)};;`;
    }
    if (type === 'vcard') {
      if (!str(input.name)) throw new Error('Ingresa al menos el nombre para la vCard.');
      return encodeVCard({
        name: str(input.name), company: str(input.company), role: str(input.role),
        phone: str(input.phone), email: str(input.email), website: str(input.website),
        address: str(input.address), note: str(input.note),
      });
    }
    throw new Error('Tipo de QR no compatible.');
  }

  /* ---------- MARKETINGAI ---------- */
  function analyzeSeoText(input = {}) {
    const title = String(input.title || '').trim();
    const description = String(input.description || '').trim();
    const text = String(input.text || '').trim();
    const keyword = String(input.keyword || '').trim().toLowerCase();
    const stats = analyzeText(text);
    let keywordCount = 0;
    if (keyword) {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matches = text.toLowerCase().match(new RegExp(escaped, 'g'));
      keywordCount = matches ? matches.length : 0;
    }
    const keywordWords = keyword ? keyword.split(/\s+/).length : 0;
    const keywordDensity = stats.words && keywordCount ? round2((keywordCount * keywordWords / stats.words) * 100) : 0;
    const firstChunk = text.split(/\s+/).slice(0, 100).join(' ').toLowerCase();
    const checks = [
      { label: 'Título entre 30 y 60 caracteres', ok: title.length >= 30 && title.length <= 60, detail: `${title.length} caracteres` },
      { label: 'Descripción entre 70 y 160 caracteres', ok: description.length >= 70 && description.length <= 160, detail: `${description.length} caracteres` },
      { label: 'Palabra clave presente en el título', ok: Boolean(keyword) && title.toLowerCase().includes(keyword), detail: keyword ? `«${keyword}»` : 'Define una palabra clave' },
      { label: 'Palabra clave en los primeros 100 términos', ok: Boolean(keyword) && firstChunk.includes(keyword), detail: keyword ? `${keywordCount} apariciones en el texto` : 'Define una palabra clave' },
      { label: 'Densidad de palabra clave entre 0.5% y 3%', ok: keywordDensity >= 0.5 && keywordDensity <= 3, detail: `${keywordDensity}%` },
      { label: 'Contenido de al menos 300 palabras', ok: stats.words >= 300, detail: `${stats.words} palabras` },
      { label: 'Texto con al menos 2 párrafos', ok: stats.paragraphs >= 2, detail: `${stats.paragraphs} párrafos` },
    ];
    return {
      words: stats.words, characters: stats.characters, paragraphs: stats.paragraphs,
      titleLength: title.length, descriptionLength: description.length,
      keywordCount, keywordDensity, checks,
      passed: checks.filter((c) => c.ok).length, total: checks.length,
    };
  }
  function calculateMarketingMetrics(input = {}) {
    const n = (key) => nonNegativeNumber(input[key], key, 0);
    const impressions = n('impressions'), clicks = n('clicks'), leads = n('leads');
    const sales = n('sales'), revenue = n('revenue'), spend = n('spend');
    const ratio = (a, b, factor = 1) => (b > 0 ? round2((a / b) * factor) : null);
    return {
      impressions, clicks, leads, sales, revenue: round2(revenue), spend: round2(spend),
      ctr: ratio(clicks, impressions, 100),
      clickToLead: ratio(leads, clicks, 100),
      leadToSale: ratio(sales, leads, 100),
      cpl: ratio(spend, leads),
      cpa: ratio(spend, sales),
      roas: ratio(revenue, spend),
      ticket: ratio(revenue, sales),
    };
  }

  /* ---------- XLSX/CSV helper ---------- */
  function detectCsvDelimiter(text) {
    const sample = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).slice(0, 8).join('\n');
    const candidates = [',', ';', '\t'];
    let best = ',', bestScore = -1;
    candidates.forEach((delimiter) => {
      let score = 0, inQuotes = false;
      for (const ch of sample) {
        if (ch === '"') inQuotes = !inQuotes;
        else if (!inQuotes && ch === delimiter) score += 1;
      }
      if (score > bestScore) { best = delimiter; bestScore = score; }
    });
    return best;
  }

  return {
    round2, calculatePricing, pricingFromGross, calculateInventory, calculateBreakEven,
    normalizePhone, buildWhatsAppUrl, encodeVCard, parseFlashcards, shuffleCards,
    analyzeText, encodeBase64Utf8, decodeBase64Utf8, convertColor, contrastRatio,
    parseJsonWithError, testRegex, decodeJwt, buildSql, detectCsvDelimiter,
    calculateMortar, calculateConcrete, calculateBricks, calculatePaint, calculateFlooring, calculateBudget,
    calculateDocumentTotals, buildQrPayload, analyzeSeoText, calculateMarketingMetrics,
  };
});
