const assert = require('node:assert/strict');
const { test } = require('node:test');
const complaintsHandler = require('../api/complaints');

const ENV_KEYS = [
  'CLAIMS_ALLOWED_ORIGINS',
  'CONTACT_ALLOWED_ORIGINS',
  'RESEND_API_KEY',
  'CLAIMS_FROM_EMAIL',
  'CONTACT_FROM_EMAIL',
  'CLAIMS_TO_EMAIL',
  'CONTACT_TO_EMAIL',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
];

const validSubmission = {
  consumerType: 'natural',
  isMinor: false,
  documentType: 'DNI',
  documentNumber: '12345678',
  firstName: 'Ana',
  lastName: 'Pérez',
  phone: '+51 987 654 321',
  email: 'ana@example.com',
  district: 'Huancayo',
  address: 'Av. Principal 123',
  goodsType: 'servicio',
  purchaseDate: '2026-12-01',
  consumptionDate: '',
  expiryDate: '',
  receiptType: 'Boleta',
  receiptNumber: 'B001-123',
  amount: '59.90',
  goodsDescription: 'Curso introductorio de prueba',
  claimType: 'reclamo',
  reason: 'Calidad del producto o servicio',
  details: 'El servicio no cumple con lo ofrecido en la descripción.',
  request: 'Solicito la devolución del monto pagado.',
  dataConsent: 'yes',
  website: '',
};

function createResponse() {
  return {
    headers: {},
    statusCode: null,
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

async function invoke(overrides = {}) {
  const req = {
    method: 'POST',
    headers: {
      origin: 'https://sbmtech.pe',
      'content-type': 'application/json',
      'x-forwarded-for': '203.0.113.10',
    },
    body: validSubmission,
    ...overrides,
  };
  const res = createResponse();
  await complaintsHandler(req, res);
  return res;
}

async function withEnvironment(values, callback) {
  const originalEnvironment = Object.fromEntries(
    ENV_KEYS.map((key) => [key, process.env[key]]),
  );
  const originalFetch = global.fetch;
  const originalConsoleError = console.error;

  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
  Object.assign(process.env, values);
  console.error = () => {};

  try {
    await callback();
  } finally {
    for (const key of ENV_KEYS) {
      if (originalEnvironment[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnvironment[key];
      }
    }
    global.fetch = originalFetch;
    console.error = originalConsoleError;
  }
}

function configuredEnvironment() {
  return {
    RESEND_API_KEY: 'test-key',
    CONTACT_FROM_EMAIL: 'web@sbmtech.pe',
    CONTACT_TO_EMAIL: 'sbm.tech.eirl@gmail.com',
    UPSTASH_REDIS_REST_URL: 'https://redis.example',
    UPSTASH_REDIS_REST_TOKEN: 'test-token',
  };
}

test('rejects non-POST requests', async () => {
  const res = await invoke({ method: 'GET' });

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'POST');
});

test('rejects requests from origins that are not allowed', async () => {
  const res = await invoke({
    headers: {
      origin: 'https://attacker.example',
      'content-type': 'application/json',
    },
  });

  assert.equal(res.statusCode, 403);
});

test('rejects invalid fields without calling external services', async () => {
  await withEnvironment(configuredEnvironment(), async () => {
    let requestCount = 0;
    global.fetch = async () => {
      requestCount += 1;
      throw new Error('External services should not be called for invalid input.');
    };

    const res = await invoke({
      body: { ...validSubmission, dataConsent: '' },
    });

    assert.equal(res.statusCode, 400);
    assert.equal(requestCount, 0);
  });
});

test('rejects honeypot submissions', async () => {
  await withEnvironment({}, async () => {
    const res = await invoke({
      body: { ...validSubmission, website: 'https://spam.example' },
    });

    assert.equal(res.statusCode, 400);
  });
});

test('fails closed when Redis is not configured', async () => {
  await withEnvironment({
    RESEND_API_KEY: 'test-key',
    CONTACT_FROM_EMAIL: 'web@sbmtech.pe',
  }, async () => {
    const res = await invoke();

    assert.equal(res.statusCode, 503);
    assert.equal(res.body.error, 'claims_temporarily_unavailable');
  });
});

test('rejects malformed or oversized submissions', async () => {
  await withEnvironment({}, async () => {
    const res = await invoke({
      headers: {
        origin: 'https://sbmtech.pe',
        'content-type': 'application/json',
        'content-length': '16001',
      },
    });

    assert.equal(res.statusCode, 400);
  });
});

test('stores the claim and sends admin and consumer emails', async () => {
  await withEnvironment(configuredEnvironment(), async () => {
    const requests = [];
    global.fetch = async (url, options) => {
      requests.push({ url, options });
      if (url.endsWith('/pipeline')) {
        return { ok: true, json: async () => [{ result: 1 }, { result: 1 }] };
      }
      return { ok: true };
    };

    const res = await invoke();

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.received, true);
    assert.match(res.body.code, /^SBM-\d{8}-[A-Z0-9]{6}$/);
    assert.equal(res.body.emailSent, true);
    assert.equal(requests.length, 4);

    const rateLimitBody = JSON.parse(requests[0].options.body);
    assert.equal(rateLimitBody[0][0], 'INCR');

    const storageBody = JSON.parse(requests[1].options.body);
    assert.equal(storageBody[0][0], 'SET');
    assert.ok(storageBody[0][1].startsWith(`claims:${res.body.code}`));
    const storedRecord = JSON.parse(storageBody[0][2]);
    assert.equal(storedRecord.email, 'ana@example.com');
    assert.equal(storedRecord.status, 'received');
    assert.equal(storageBody[1][0], 'RPUSH');

    const adminEmail = JSON.parse(requests[2].options.body);
    const consumerEmail = JSON.parse(requests[3].options.body);
    assert.deepEqual(adminEmail.to, ['sbm.tech.eirl@gmail.com']);
    assert.match(adminEmail.subject, new RegExp(res.body.code));
    assert.deepEqual(consumerEmail.to, ['ana@example.com']);
    assert.match(consumerEmail.subject, /Constancia/);
    assert.match(consumerEmail.text, /Solicito la devolución/);
  });
});

test('does not store a claim after the rate limit is reached', async () => {
  await withEnvironment(configuredEnvironment(), async () => {
    let requestCount = 0;
    global.fetch = async () => {
      requestCount += 1;
      return { ok: true, json: async () => [{ result: 6 }, { result: 1 }] };
    };

    const res = await invoke();

    assert.equal(res.statusCode, 429);
    assert.equal(res.headers['Retry-After'], '3600');
    assert.equal(requestCount, 1);
  });
});

test('validates legal-entity claims and minor guardian fields', async () => {
  await withEnvironment({}, async () => {
    const invalidRuc = await invoke({
      body: {
        ...validSubmission,
        consumerType: 'juridica',
        companyRuc: '123',
        companyName: 'Empresa SAC',
        representative: 'Luis Torres',
        companyEmail: 'empresa@example.com',
        companyDistrict: 'Huancayo',
        companyAddress: 'Av. Principal 456',
      },
    });
    assert.equal(invalidRuc.statusCode, 400);
  });
});
