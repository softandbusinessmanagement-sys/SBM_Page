const { createHmac, randomBytes } = require('node:crypto');
const { isIP } = require('node:net');

const RATE_LIMIT = 5;
const RATE_WINDOW_SECONDS = 3600;
const MAX_BODY_BYTES = 16_000;
const CLAIM_RETENTION_SECONDS = 60 * 60 * 24 * 365 * 5;
const DEFAULT_ORIGINS = ['https://sbmtech.pe', 'https://www.sbmtech.pe'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOCUMENT_TYPES = new Set(['DNI', 'CE', 'pasaporte']);
const CLAIM_TYPES = new Set(['queja', 'reclamo']);
const GOODS_TYPES = new Set(['producto', 'servicio']);
const RECEIPT_TYPES = new Set(['', 'Boleta', 'Factura', 'Ticket', 'Sin comprobante']);
const REASONS = new Set([
  'Calidad del producto o servicio',
  'Atención al consumidor',
  'Cobro o facturación',
  'Entrega o cumplimiento',
  'Información o publicidad',
  'Otro',
]);
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function respond(res, status, payload) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(payload);
}

function getAllowedOrigins() {
  const configuredOrigins = process.env.CLAIMS_ALLOWED_ORIGINS || process.env.CONTACT_ALLOWED_ORIGINS;
  return (configuredOrigins ? configuredOrigins.split(',') : DEFAULT_ORIGINS)
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function parseBody(req) {
  const contentLength = Number(req.headers['content-length']);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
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

  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > MAX_BODY_BYTES) {
    return null;
  }

  return body;
}

function cleanField(value, maxLength, { required = false } = {}) {
  if (value === undefined || value === null) {
    return required ? null : '';
  }
  if (typeof value !== 'string') {
    return null;
  }
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length > maxLength) {
    return null;
  }
  if (required && cleaned.length === 0) {
    return null;
  }
  return cleaned;
}

function cleanOptionalDate(value) {
  const cleaned = cleanField(value ?? '', 10);
  if (cleaned === null) return null;
  if (cleaned === '') return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return null;
  const date = new Date(`${cleaned}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== cleaned) {
    return null;
  }
  return cleaned;
}

function cleanPhone(value, maxLength = 20) {
  const phone = cleanField(value ?? '', maxLength);
  if (phone === null) return null;
  if (phone !== '' && !/^[+()\d\s-]{7,20}$/.test(phone)) return null;
  return phone;
}

function validateSubmission(body) {
  const consumerType = cleanField(body.consumerType, 10, { required: true });
  if (!['natural', 'juridica'].includes(consumerType)) return null;

  const isMinor = body.isMinor === true || body.isMinor === 'yes';
  if (isMinor && consumerType !== 'natural') return null;

  let consumer;
  if (consumerType === 'natural') {
    const documentType = cleanField(body.documentType, 12, { required: true });
    const documentNumber = cleanField(body.documentNumber, 20, { required: true });
    const firstName = cleanField(body.firstName, 80, { required: true });
    const lastName = cleanField(body.lastName, 80, { required: true });
    const phone = cleanPhone(body.phone ?? '');
    const email = cleanField(body.email, 254, { required: true });
    const district = cleanField(body.district, 80, { required: true });
    const address = cleanField(body.address, 180, { required: true });
    if (
      !DOCUMENT_TYPES.has(documentType) ||
      !documentNumber || !/^[A-Za-z0-9-]{4,20}$/.test(documentNumber) ||
      !firstName || firstName.length < 2 ||
      !lastName || lastName.length < 2 ||
      phone === null ||
      !email || !EMAIL_PATTERN.test(email) ||
      !district || district.length < 2 ||
      !address || address.length < 5
    ) {
      return null;
    }
    consumer = {
      consumerType,
      isMinor,
      documentType,
      documentNumber,
      firstName,
      lastName,
      phone,
      email,
      district,
      address,
      guardianName: '',
      guardianDocument: '',
    };
    if (isMinor) {
      const guardianName = cleanField(body.guardianName, 120, { required: true });
      const guardianDocument = cleanField(body.guardianDocument, 20, { required: true });
      if (!guardianName || guardianName.length < 3 || !guardianDocument || !/^[A-Za-z0-9-]{4,20}$/.test(guardianDocument)) {
        return null;
      }
      consumer.guardianName = guardianName;
      consumer.guardianDocument = guardianDocument;
    }
  } else {
    const companyRuc = cleanField(body.companyRuc, 11, { required: true });
    const companyName = cleanField(body.companyName, 120, { required: true });
    const representative = cleanField(body.representative, 120, { required: true });
    const companyEmail = cleanField(body.companyEmail, 254, { required: true });
    const companyPhone = cleanPhone(body.companyPhone ?? '');
    const companyDistrict = cleanField(body.companyDistrict, 80, { required: true });
    const companyAddress = cleanField(body.companyAddress, 180, { required: true });
    if (
      !companyRuc || !/^\d{11}$/.test(companyRuc) ||
      !companyName || companyName.length < 2 ||
      !representative || representative.length < 2 ||
      !companyEmail || !EMAIL_PATTERN.test(companyEmail) ||
      companyPhone === null ||
      !companyDistrict || companyDistrict.length < 2 ||
      !companyAddress || companyAddress.length < 5
    ) {
      return null;
    }
    consumer = {
      consumerType,
      isMinor: false,
      companyRuc,
      companyName,
      representative,
      companyEmail,
      companyPhone,
      companyDistrict,
      companyAddress,
      email: companyEmail,
    };
  }

  const goodsType = cleanField(body.goodsType, 12, { required: true });
  const purchaseDate = cleanOptionalDate(body.purchaseDate);
  const consumptionDate = cleanOptionalDate(body.consumptionDate);
  const expiryDate = cleanOptionalDate(body.expiryDate);
  const receiptType = cleanField(body.receiptType ?? '', 30);
  const receiptNumber = cleanField(body.receiptNumber ?? '', 40);
  const goodsDescription = cleanField(body.goodsDescription ?? '', 600, { required: false });
  const claimType = cleanField(body.claimType, 12, { required: true });
  const reason = cleanField(body.reason, 80, { required: true });
  const details = cleanField(body.details, 2000, { required: true });
  const request = cleanField(body.request, 1200, { required: true });
  const website = cleanField(body.website ?? '', 200);

  let amount = '';
  if (body.amount !== undefined && body.amount !== null && String(body.amount).trim() !== '') {
    const parsed = Number(String(body.amount).replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1_000_000_000) return null;
    amount = Number(parsed.toFixed(2));
  }

  if (
    !GOODS_TYPES.has(goodsType) ||
    purchaseDate === null || consumptionDate === null || expiryDate === null ||
    receiptType === null || !RECEIPT_TYPES.has(receiptType) ||
    receiptNumber === null ||
    goodsDescription === null ||
    !CLAIM_TYPES.has(claimType) ||
    !REASONS.has(reason) ||
    !details || details.length < 10 ||
    !request || request.length < 5 ||
    website !== '' ||
    !(body.dataConsent === 'yes' || body.dataConsent === true)
  ) {
    return null;
  }

  return {
    ...consumer,
    goodsType,
    purchaseDate,
    consumptionDate,
    expiryDate,
    receiptType,
    receiptNumber,
    amount,
    goodsDescription,
    claimType,
    reason,
    details,
    request,
    dataConsent: true,
  };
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

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error('Redis is not configured.');
  }
  return { url: url.replace(/\/+$/, ''), token };
}

async function applyRateLimit(ipAddress) {
  if (!ipAddress) {
    throw new Error('Rate limiting requires a client address.');
  }
  const { url, token } = getRedisConfig();
  const ipHash = createHmac('sha256', token).update(ipAddress).digest('hex').slice(0, 32);
  const key = `claims:rate:${ipHash}`;
  const response = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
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

function generateClaimCode(now = new Date()) {
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const bytes = randomBytes(6);
  let suffix = '';
  for (let index = 0; index < 6; index += 1) {
    suffix += CODE_ALPHABET[bytes[index] % CODE_ALPHABET.length];
  }
  return `SBM-${datePart}-${suffix}`;
}

async function storeClaim(record) {
  const { url, token } = getRedisConfig();
  const response = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['SET', `claims:${record.code}`, JSON.stringify(record), 'EX', CLAIM_RETENTION_SECONDS],
      ['RPUSH', 'claims:index', record.code],
    ]),
  });
  if (!response.ok) {
    throw new Error(`Claims storage returned ${response.status}.`);
  }
  const results = await response.json();
  if (!Array.isArray(results) || results.some((entry) => entry?.error)) {
    throw new Error('Claims storage returned an invalid response.');
  }
}

function getEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CLAIMS_FROM_EMAIL || process.env.CONTACT_FROM_EMAIL;
  const to = process.env.CLAIMS_TO_EMAIL || process.env.CONTACT_TO_EMAIL || 'sbm.tech.eirl@gmail.com';
  if (!apiKey || !from || !EMAIL_PATTERN.test(from) || !EMAIL_PATTERN.test(to)) {
    return null;
  }
  return { apiKey, from, to };
}

function claimConsumerSummary(record) {
  if (record.consumerType === 'juridica') {
    return [
      `Razón social: ${record.companyName}`,
      `RUC: ${record.companyRuc}`,
      `Representante: ${record.representative}`,
    ].join('\n');
  }
  const lines = [
    `${record.firstName} ${record.lastName}`,
    `${record.documentType}: ${record.documentNumber}`,
    `Correo: ${record.email}`,
    `Teléfono: ${record.phone || 'No indicado'}`,
    `Distrito: ${record.district}`,
    `Dirección: ${record.address}`,
  ];
  if (record.isMinor) {
    lines.push(`Padre/madre/apoderado: ${record.guardianName} (${record.guardianDocument})`);
  }
  return lines.join('\n');
}

function claimConsumerEmail(record) {
  return record.consumerType === 'juridica' ? record.companyEmail : record.email;
}

function buildClaimSummary(record) {
  return [
    `Código: ${record.code}`,
    `Fecha de registro: ${record.receivedAt}`,
    `Tipo: ${record.claimType}`,
    '',
    'Consumidor:',
    claimConsumerSummary(record),
    '',
    `Bien contratado: ${record.goodsType}`,
    `Descripción: ${record.goodsDescription || 'No indicada'}`,
    `Comprobante: ${record.receiptType || 'No indicado'} ${record.receiptNumber || ''}`.trim(),
    `Monto reclamado: ${record.amount === '' ? 'No indicado' : `S/ ${record.amount}`}`,
    `Motivo: ${record.reason}`,
    '',
    'Detalle:',
    record.details,
    '',
    'Pedido del consumidor:',
    record.request,
  ].join('\n');
}

async function sendClaimEmails(record, emailConfig) {
  const consumerEmail = claimConsumerEmail(record);
  const summary = buildClaimSummary(record);
  const [adminResult, consumerResult] = await Promise.allSettled([
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${emailConfig.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailConfig.from,
        to: [emailConfig.to],
        reply_to: consumerEmail,
        subject: `Libro de Reclamaciones SBM TECH - ${record.code} - ${record.claimType}`,
        text: summary,
      }),
    }),
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${emailConfig.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailConfig.from,
        to: [consumerEmail],
        reply_to: emailConfig.to,
        subject: `Constancia de ${record.claimType} ${record.code} - SBM TECH`,
        text: [
          'SBM TECH E.I.R.L. - Libro de Reclamaciones virtual',
          'RUC 20616631528 - Carretera Central s/n, Hualhuas, Huancayo, Perú',
          '',
          'Hemos registrado tu comunicación. Esta es tu constancia:',
          '',
          summary,
          '',
          'SBM TECH responderá en el plazo legal aplicable.',
          'La formulación de una reclamación no impide acudir a otras vías de solución de controversias.',
        ].join('\n'),
      }),
    }),
  ]);

  if (adminResult.status === 'rejected' || !adminResult.value?.ok) {
    console.error('Claims admin email failed:', adminResult.reason?.message || adminResult.value?.status);
  }
  if (consumerResult.status === 'rejected' || !consumerResult.value?.ok) {
    console.error('Claims constancia email failed:', consumerResult.reason?.message || consumerResult.value?.status);
  }
  return adminResult.status === 'fulfilled' && adminResult.value?.ok &&
    consumerResult.status === 'fulfilled' && consumerResult.value?.ok;
}

module.exports = async function complaintsHandler(req, res) {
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

  const emailConfig = getEmailConfig();
  if (!emailConfig) {
    console.error('Claims email service is not configured.');
    return respond(res, 503, { error: 'claims_temporarily_unavailable' });
  }

  try {
    const requestCount = await applyRateLimit(getClientIp(req));
    if (requestCount > RATE_LIMIT) {
      res.setHeader('Retry-After', String(RATE_WINDOW_SECONDS));
      return respond(res, 429, { error: 'rate_limit_exceeded' });
    }
  } catch (error) {
    console.error('Claims rate limiter unavailable:', error.message);
    return respond(res, 503, { error: 'claims_temporarily_unavailable' });
  }

  const receivedAt = new Date();
  const record = {
    code: generateClaimCode(receivedAt),
    receivedAt: receivedAt.toISOString(),
    status: 'received',
    ...submission,
  };

  try {
    await storeClaim(record);
  } catch (error) {
    console.error('Claims storage failed:', error.message);
    return respond(res, 503, { error: 'claims_temporarily_unavailable' });
  }

  const emailSent = await sendClaimEmails(record, emailConfig);

  return respond(res, 201, {
    received: true,
    code: record.code,
    receivedAt: record.receivedAt,
    emailSent,
  });
};
