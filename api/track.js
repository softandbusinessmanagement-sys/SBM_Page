/*
 * SBM TECH · medidor de clics de WhatsApp
 * - POST /api/track  { event: 'whatsapp', source: 'xians-hotel' }  -> suma 1 en Upstash Redis.
 * - GET  /api/track?ping=1                                          -> estado del servicio.
 * - GET  /api/track?stats=1&token=TOKEN                             -> panel simple de conteos.
 * Variables de entorno: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, ANALYTICS_TOKEN.
 * Si falta Upstash, responde 202 y no rompe la navegación del visitante.
 */
const DEFAULT_ORIGINS = ['https://sbmtech.pe', 'https://www.sbmtech.pe'];
const ALLOWED_EVENTS = new Set(['whatsapp', 'form', 'pago', 'llamada', 'pageview']);
const KEY_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
const VISITOR_PATTERN = /^[a-f0-9]{16,40}$/i;

function respond(res, status, payload) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(payload);
}

function getAllowedOrigins() {
  const raw = process.env.TRACK_ALLOWED_ORIGINS || process.env.CONTACT_ALLOWED_ORIGINS || '';
  const configured = raw ? raw.split(',') : DEFAULT_ORIGINS;
  return configured.map((origin) => origin.trim()).filter(Boolean);
}

function originAllowed(origin) {
  if (!origin) return true;
  if (getAllowedOrigins().includes(origin)) return true;
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  } catch {
    return false;
  }
}

function parseBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > 2000) return null;
    try { body = JSON.parse(body); } catch { return null; }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > 2000) return null;
  return body;
}

function cleanSource(value) {
  const raw = String(value || '').trim().toLowerCase()
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/\.html?$/i, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return KEY_PATTERN.test(raw) ? raw : 'otro';
}

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

async function redisPipeline(commands) {
  const config = redisConfig();
  if (!config) return { configured: false, data: null };
  const response = await fetch(`${config.url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!response.ok) throw new Error(`Upstash respondió ${response.status}`);
  return { configured: true, data: await response.json().catch(() => null) };
}

function dayKey(date) {
  return `sbm:track:day:${date}`;
}

function lastDays(count) {
  const days = [];
  const now = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function parseHash(result) {
  const out = {};
  if (!Array.isArray(result)) return out;
  for (let i = 0; i < result.length; i += 2) {
    out[result[i]] = Number(result[i + 1]) || 0;
  }
  return out;
}

function visitorKey(date) {
  return `sbm:track:visitors:${date}`;
}

async function recordClick(event, source, visitor) {
  const date = new Date().toISOString().slice(0, 10);
  const counterKey = `${event}:${source}`;
  const commands = [
    ['HINCRBY', 'sbm:track:total', counterKey, '1'],
    ['HINCRBY', dayKey(date), counterKey, '1'],
    ['EXPIRE', dayKey(date), '5184000'],
  ];
  if (event === 'pageview' && visitor) {
    commands.push(['PFADD', visitorKey(date), visitor], ['EXPIRE', visitorKey(date), '5184000']);
  }
  const result = await redisPipeline(commands);
  return result.configured;
}

async function fetchStats() {
  const days = lastDays(14);
  const commands = [['HGETALL', 'sbm:track:total']];
  days.forEach((day) => {
    commands.push(['HGETALL', dayKey(day)], ['PFCOUNT', visitorKey(day)]);
  });
  const result = await redisPipeline(commands);
  if (!result.configured) return { configured: false, data: null };
  const rows = Array.isArray(result.data) ? result.data : [];
  const total = parseHash(rows[0] && rows[0].result);
  const byDay = {};
  const uniqueByDay = {};
  days.forEach((day, idx) => {
    const hash = parseHash(rows[1 + idx * 2] && rows[1 + idx * 2].result);
    const sum = Object.values(hash).reduce((a, b) => a + b, 0);
    if (sum > 0) byDay[day] = sum;
    const uniques = Number(rows[2 + idx * 2] && rows[2 + idx * 2].result) || 0;
    if (uniques > 0) uniqueByDay[day] = uniques;
  });
  return { configured: true, total, byDay, uniqueByDay };
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderDashboard(stats) {
  const entries = Object.entries(stats.total || {}).sort((a, b) => b[1] - a[1]);
  const rows = entries.length
    ? entries.map(([key, count]) => `<tr><td>${escapeHtml(key)}</td><td>${count}</td></tr>`).join('')
    : '<tr><td colspan="2">Todavía no hay clics registrados.</td></tr>';
  const dayRows = Object.entries(stats.byDay || {}).sort((a, b) => b[0].localeCompare(a[0]))
    .map(([day, count]) => `<tr><td>${escapeHtml(day)}</td><td>${count}</td><td>${Number((stats.uniqueByDay || {})[day]) || 0}</td></tr>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Métricas de clics · SBM TECH</title></head><body>` +
    '<h1>Métricas de visitas y clics</h1>' +
    '<p>Conteo por evento y demo. Solo se guarda el nombre de la página, el tipo de evento y un identificador anónimo para contar visitantes únicos por día; no se almacenan datos personales.</p>' +
    '<h2>Totales por demo</h2><table border="1" cellpadding="6"><thead><tr><th>Demo / evento</th><th>Total</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    (dayRows ? '<h2>Últimos 14 días</h2><table border="1" cellpadding="6"><thead><tr><th>Fecha (UTC)</th><th>Eventos</th><th>Visitantes únicos</th></tr></thead><tbody>' + dayRows + '</tbody></table>' : '') +
    '</body></html>';
}

module.exports = async function trackHandler(req, res) {
  const method = req.method || 'GET';

  if (method === 'GET') {
    const url = new URL(req.url || '/api/track', 'https://www.sbmtech.pe');
    if (url.searchParams.get('ping') === '1') {
      return respond(res, 200, { ok: true, service: 'sbm-track', configured: Boolean(redisConfig()) });
    }
    if (url.searchParams.get('stats') === '1') {
      const expected = process.env.ANALYTICS_TOKEN;
      const provided = url.searchParams.get('token') || req.headers['x-analytics-token'] || '';
      if (!expected) return respond(res, 503, { error: 'analytics_token_not_configured' });
      if (provided !== expected) return respond(res, 401, { error: 'unauthorized' });
      if (!redisConfig()) return respond(res, 503, { error: 'redis_not_configured' });
      try {
        const stats = await fetchStats();
        if (url.searchParams.get('format') === 'json') return respond(res, 200, stats);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).send(renderDashboard(stats));
        return;
      } catch (error) {
        return respond(res, 502, { error: 'stats_unavailable' });
      }
    }
    res.setHeader('Allow', 'POST, GET');
    return respond(res, 405, { error: 'method_not_allowed' });
  }

  if (method !== 'POST') {
    res.setHeader('Allow', 'POST, GET');
    return respond(res, 405, { error: 'method_not_allowed' });
  }

  if (!originAllowed(req.headers.origin)) {
    return respond(res, 403, { error: 'origin_not_allowed' });
  }

  const body = parseBody(req);
  if (!body) return respond(res, 400, { error: 'invalid_body' });
  const event = String(body.event || 'whatsapp').toLowerCase();
  if (!ALLOWED_EVENTS.has(event)) return respond(res, 400, { error: 'invalid_event' });
  const source = cleanSource(body.source || body.page || 'otro');
  const visitor = typeof body.visitor === 'string' && VISITOR_PATTERN.test(body.visitor) ? body.visitor.toLowerCase() : '';
  if (!redisConfig()) return respond(res, 202, { ok: true, stored: false });

  try {
    const stored = await recordClick(event, source, visitor);
    return respond(res, 200, { ok: true, stored });
  } catch (error) {
    console.error('Track error:', error.message);
    return respond(res, 202, { ok: true, stored: false });
  }
};
