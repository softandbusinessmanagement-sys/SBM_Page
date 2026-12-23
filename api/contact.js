const { createHmac } = require('node:crypto');
const { isIP } = require('node:net');

const RATE_LIMIT = 5;
const RATE_WINDOW_SECONDS = 60;
const SUBJECTS = {
  cotizacion: 'Solicitar cotización',
  consulta: 'Consulta general',
  soporte: 'Soporte técnico',
  colaboracion: 'Colaboración',
  otro: 'Otro',
};
const DEFAULT_ORIGINS = ['https://sbmtech.pe', 'https://www.sbmtech.pe'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function respond(res, status, payload) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(payload);
}

function getAllowedOrigins() {
  const configuredOrigins = process.env.CONTACT_ALLOWED_ORIGINS;
  return (configuredOrigins ? configuredOrigins.split(',') : DEFAULT_ORIGINS)
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function parseBody(req) {
  const contentLength = Number(req.headers['content-length']);
  if (Number.isFinite(contentLength) && contentLength > 12_000) {
    return null;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return null;
    }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return null;
  }

  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > 12_000) {
    return null;
  }

  return body;
}

function cleanField(value, maxLength) {
  if (typeof value !== 'string') {
    return null;
  }

  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  return cleaned.length <= maxLength ? cleaned : null;
}

function validateSubmission(body) {
  const nombre = cleanField(body.nombre, 50);
  const email = cleanField(body.email ?? '', 254);
  const phone = cleanField(body.phone ?? '', 20);
  const subject = cleanField(body.subject ?? 'consulta', 30);
  const mensaje = cleanField(body.mensaje, 1000);
  const website = cleanField(body.website ?? '', 200);

  if (
    !nombre || nombre.length < 2 ||
    email === null || (email && !EMAIL_PATTERN.test(email)) ||
    !phone || !/^[+()\d\s-]{7,20}$/.test(phone) ||
    !subject || !Object.hasOwn(SUBJECTS, subject) ||
    !mensaje || mensaje.length < 10 ||
    website === null || website !== ''
  ) {
    return null;
  }

  return { nombre: nombre.replace(/\s+/g, ' '), email, phone, subject, mensaje };
}

function getClientIp(req) {
  // Vercel sobrescribe estas cabeceras con la IP real del cliente; no las puede falsificar el visitante.
  for (const header of ['x-vercel-forwarded-for', 'x-real-ip']) {
    const value = req.headers[header];
    const candidate = typeof value === 'string' ? value.split(',')[0].trim() : '';
    if (candidate && isIP(candidate)) {
      return candidate;
    }
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  if (typeof forwardedFor !== 'string') {
    return '';
  }

  const addresses = forwardedFor.split(',').map((address) => address.trim());
  const trustedProxyAddress = addresses.at(-1);
  return trustedProxyAddress && isIP(trustedProxyAddress) ? trustedProxyAddress : '';
}

async function applyRateLimit(ipAddress) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!redisUrl || !redisToken || !ipAddress) {
    throw new Error('Rate limiting is not configured.');
  }

  const ipHash = createHmac('sha256', redisToken).update(ipAddress).digest('hex').slice(0, 32);
  const key = `contact:${ipHash}`;
  const response = await fetch(`${redisUrl.replace(/\/+$/, '')}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${redisToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['INCR', key],
      ['EXPIRE', key, RATE_WINDOW_SECONDS],
    ]),
  });

  if (!response.ok) {
    throw new Error(`Rate limiting service returned ${response.status}.`);
  }

  const results = await response.json();
  const count = results[0]?.result;
  if (!Number.isInteger(count)) {
    throw new Error('Rate limiting service returned an invalid response.');
  }

  return count;
}

async function sendEmail(submission) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL || 'sbm.tech.eirl@gmail.com';

  if (!apiKey || !from || !EMAIL_PATTERN.test(from) || !EMAIL_PATTERN.test(to)) {
    throw new Error('Contact email service is not configured.');
  }

  const mensaje = {
    from,
    to: [to],
    subject: `Contacto web SBM TECH - ${SUBJECTS[submission.subject]}`,
    text: [
      `Nombre: ${submission.nombre}`,
      `WhatsApp: ${submission.phone}`,
      ...(submission.email ? [`Email: ${submission.email}`] : []),
      `Asunto: ${SUBJECTS[submission.subject]}`,
      '',
      'Mensaje:',
      submission.mensaje,
    ].join('\n'),
  };
  if (submission.email) {
    mensaje.reply_to = submission.email;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(mensaje),
  });

  if (!response.ok) {
    throw new Error(`Email service returned ${response.status}.`);
  }
}

module.exports = async function contactHandler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { error: 'method_not_allowed' });
  }

  const origin = req.headers.origin;
  if (!origin || !getAllowedOrigins().includes(origin)) {
    return respond(res, 403, { error: 'origin_not_allowed' });
  }

  const contentType = req.headers['content-type'] || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return respond(res, 415, { error: 'unsupported_media_type' });
  }

  const body = parseBody(req);
  const submission = body && validateSubmission(body);
  if (!submission) {
    return respond(res, 400, { error: 'invalid_submission' });
  }

  try {
    const requestCount = await applyRateLimit(getClientIp(req));
    if (requestCount > RATE_LIMIT) {
      res.setHeader('Retry-After', String(RATE_WINDOW_SECONDS));
      return respond(res, 429, { error: 'rate_limit_exceeded' });
    }
  } catch (error) {
    console.error('Contact rate limiter unavailable:', error.message);
    return respond(res, 503, { error: 'contact_temporarily_unavailable' });
  }

  try {
    await sendEmail(submission);
  } catch (error) {
    console.error('Contact email delivery failed:', error.message);
    return respond(res, 502, { error: 'contact_delivery_failed' });
  }

  return respond(res, 200, { sent: true });
};
