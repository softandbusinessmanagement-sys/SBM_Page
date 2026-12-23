const assert = require('node:assert/strict');
const { test } = require('node:test');
const contactHandler = require('../api/contact');

const ENV_KEYS = [
  'CONTACT_ALLOWED_ORIGINS',
  'RESEND_API_KEY',
  'CONTACT_FROM_EMAIL',
  'CONTACT_TO_EMAIL',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
];

const validSubmission = {
  nombre: 'Ana Pérez',
  email: 'ana@example.com',
  phone: '+51 987 654 321',
  subject: 'consulta',
  mensaje: 'Necesito más información sobre sus servicios.',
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
  await contactHandler(req, res);
  return res;
}

async function withEnvironment(values, callback) {
  const originalEnvironment = Object.fromEntries(
    ENV_KEYS.map((key) => [key, process.env[key]]),
  );
  const originalFetch = global.fetch;

  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
  Object.assign(process.env, values);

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
  }
}

function configuredEnvironment() {
  return {
    RESEND_API_KEY: 'test-key',
    CONTACT_FROM_EMAIL: 'web@sbmtech.pe',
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

test('fails closed when the rate limiter is not configured', async () => {
  await withEnvironment({}, async () => {
    const res = await invoke();

    assert.equal(res.statusCode, 503);
    assert.equal(res.body.error, 'contact_temporarily_unavailable');
  });
});

test('sends validated submissions only after rate limiting succeeds', async () => {
  await withEnvironment(configuredEnvironment(), async () => {
    const requests = [];
    global.fetch = async (url, options) => {
      requests.push({ url, options });
      return url.endsWith('/pipeline')
        ? { ok: true, json: async () => [{ result: 1 }, { result: 1 }] }
        : { ok: true };
    };

    const res = await invoke();

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.sent, true);
    assert.equal(requests.length, 2);
    assert.match(JSON.parse(requests[1].options.body).text, /Necesito más información/);
  });
});

test('does not deliver email after the rate limit is reached', async () => {
  await withEnvironment(configuredEnvironment(), async () => {
    let requestCount = 0;
    global.fetch = async () => {
      requestCount += 1;
      return { ok: true, json: async () => [{ result: 6 }, { result: 1 }] };
    };

    const res = await invoke();

    assert.equal(res.statusCode, 429);
    assert.equal(res.headers['Retry-After'], '60');
    assert.equal(requestCount, 1);
  });
});

test('rejects malformed or oversized submissions', async () => {
  await withEnvironment({}, async () => {
    const res = await invoke({
      headers: {
        origin: 'https://sbmtech.pe',
        'content-type': 'application/json',
        'content-length': '12001',
      },
    });

    assert.equal(res.statusCode, 400);
  });
});

test('rejects invalid fields without calling external services', async () => {
  await withEnvironment(configuredEnvironment(), async () => {
    let requestCount = 0;
    global.fetch = async () => {
      requestCount += 1;
      throw new Error('External services should not be called for invalid input.');
    };

    const res = await invoke({
      body: { ...validSubmission, email: 'ana@example.com\r\nBcc: attacker@example.com' },
    });

    assert.equal(res.statusCode, 400);
    assert.equal(requestCount, 0);
  });
});

test('accepts submissions with only nombre, WhatsApp y mensaje', async () => {
  await withEnvironment(configuredEnvironment(), async () => {
    const requests = [];
    global.fetch = async (url, options) => {
      requests.push({ url, options });
      return url.endsWith('/pipeline')
        ? { ok: true, json: async () => [{ result: 1 }, { result: 1 }] }
        : { ok: true };
    };

    const res = await invoke({
      body: {
        nombre: 'Ana Pérez',
        phone: '+51 987 654 321',
        mensaje: 'Quiero una página para mi restaurante.',
        website: '',
      },
    });

    assert.equal(res.statusCode, 200);
    const email = JSON.parse(requests[1].options.body);
    assert.match(email.text, /WhatsApp: \+51 987 654 321/);
    assert.equal('reply_to' in email, false);
  });
});
