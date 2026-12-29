const assert = require('node:assert/strict');
const { test } = require('node:test');
const trackHandler = require('../api/track');

const ENV_KEYS = [
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'ANALYTICS_TOKEN',
  'TRACK_ALLOWED_ORIGINS',
  'CONTACT_ALLOWED_ORIGINS',
];

function createResponse() {
  return {
    headers: {},
    statusCode: null,
    body: null,
    sent: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    send(payload) { this.sent = payload; return this; },
  };
}

async function invoke(overrides = {}) {
  const req = {
    method: 'POST',
    url: '/api/track',
    headers: { origin: 'https://www.sbmtech.pe', 'content-type': 'application/json' },
    body: { event: 'whatsapp', source: 'xians-hotel' },
    ...overrides,
  };
  const res = createResponse();
  await trackHandler(req, res);
  return res;
}

async function withEnvironment(values, callback) {
  const original = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
  const originalFetch = global.fetch;
  for (const key of ENV_KEYS) delete process.env[key];
  Object.assign(process.env, values);
  try {
    await callback();
  } finally {
    for (const key of ENV_KEYS) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
    global.fetch = originalFetch;
  }
}

test('ping del medidor responde sin configuración', async () => {
  await withEnvironment({}, async () => {
    const res = await invoke({ method: 'GET', url: '/api/track?ping=1' });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.configured, false);
  });
});

test('registra clic de WhatsApp sin Redis como best-effort (202)', async () => {
  await withEnvironment({}, async () => {
    const res = await invoke();
    assert.equal(res.statusCode, 202);
    assert.equal(res.body.stored, false);
  });
});

test('rechaza eventos inválidos y métodos no permitidos', async () => {
  await withEnvironment({}, async () => {
    const bad = await invoke({ body: { event: 'hack', source: 'x' } });
    assert.equal(bad.statusCode, 400);
    const del = await invoke({ method: 'DELETE' });
    assert.equal(del.statusCode, 405);
    const origin = await invoke({ headers: { origin: 'https://evil.example', 'content-type': 'application/json' } });
    assert.equal(origin.statusCode, 403);
  });
});

test('con Upstash incrementa el contador por evento y demo', async () => {
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options, body: JSON.parse(options.body) });
    return { ok: true, json: async () => [{ result: 1 }, { result: 1 }, { result: 1 }] };
  };
  await withEnvironment({ UPSTASH_REDIS_REST_URL: 'https://redis.example', UPSTASH_REDIS_REST_TOKEN: 'secret' }, async () => {
    const res = await invoke({ body: { event: 'whatsapp', source: 'Hotel Xian\'s / demo' } });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.stored, true);
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /\/pipeline$/);
    assert.equal(calls[0].options.headers.Authorization, 'Bearer secret');
    assert.deepEqual(calls[0].body[0], ['HINCRBY', 'sbm:track:total', 'whatsapp:hotel-xian-s-demo', '1']);
    assert.match(calls[0].body[1][1], /^sbm:track:day:\d{4}-\d{2}-\d{2}$/);
  });
});

test('estadísticas protegidas por token y formato JSON', async () => {
  global.fetch = async () => ({
    ok: true,
    json: async () => [
      { result: ['whatsapp:xians-hotel', '3', 'whatsapp:anuncios', '2'] },
      ...Array.from({ length: 14 }, (_, i) => ({ result: i === 0 ? ['whatsapp:xians-hotel', '1'] : [] })),
    ],
  });
  await withEnvironment({
    UPSTASH_REDIS_REST_URL: 'https://redis.example',
    UPSTASH_REDIS_REST_TOKEN: 'secret',
    ANALYTICS_TOKEN: 'token-123',
  }, async () => {
    const denied = await invoke({ method: 'GET', url: '/api/track?stats=1' });
    assert.equal(denied.statusCode, 401);
    const ok = await invoke({ method: 'GET', url: '/api/track?stats=1&format=json&token=token-123' });
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.body.total['whatsapp:xians-hotel'], 3);
    assert.equal(ok.body.total['whatsapp:anuncios'], 2);
    assert.equal(Object.values(ok.body.byDay)[0], 1);
    const html = await invoke({ method: 'GET', url: '/api/track?stats=1&token=token-123' });
    assert.equal(html.statusCode, 200);
    assert.match(html.sent, /Métricas de clics de WhatsApp/);
    assert.match(html.sent, /whatsapp:xians-hotel/);
  });
});
