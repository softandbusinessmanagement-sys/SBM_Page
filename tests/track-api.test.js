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

test('registra página vista con visitante anónimo usando HyperLogLog', async () => {
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options, body: JSON.parse(options.body) });
    return { ok: true, json: async () => [{ result: 1 }, { result: 1 }, { result: 1 }, { result: 1 }, { result: 1 }] };
  };
  await withEnvironment({ UPSTASH_REDIS_REST_URL: 'https://redis.example', UPSTASH_REDIS_REST_TOKEN: 'secret' }, async () => {
    const res = await invoke({ body: { event: 'pageview', source: 'inicio', visitor: 'A1B2C3D4E5F60718' } });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.stored, true);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].body[0], ['HINCRBY', 'sbm:track:total', 'pageview:inicio', '1']);
    assert.equal(calls[0].body[3][0], 'PFADD');
    assert.match(calls[0].body[3][1], /^sbm:track:visitors:\d{4}-\d{2}-\d{2}$/);
    assert.equal(calls[0].body[3][2], 'a1b2c3d4e5f60718');
    assert.equal(calls[0].body[4][0], 'EXPIRE');
    const badVisitor = await invoke({ body: { event: 'pageview', source: 'inicio', visitor: 'no-es-id' } });
    assert.equal(badVisitor.statusCode, 200);
    assert.equal(calls[1].body.length, 3);
  });
});

test('estadísticas protegidas por token y formato JSON', async () => {
  const rows = [{ result: ['whatsapp:xians-hotel', '3', 'whatsapp:anuncios', '2', 'pageview:inicio', '5'] }];
  for (let i = 0; i < 14; i += 1) {
    rows.push({ result: i === 0 ? ['whatsapp:xians-hotel', '1', 'pageview:inicio', '2'] : [] });
    rows.push({ result: i === 0 ? 4 : 0 });
  }
  global.fetch = async () => ({ ok: true, json: async () => rows });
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
    assert.equal(ok.body.total['pageview:inicio'], 5);
    assert.equal(Object.values(ok.body.byDay)[0], 3);
    assert.equal(Object.values(ok.body.uniqueByDay)[0], 4);
    const html = await invoke({ method: 'GET', url: '/api/track?stats=1&token=token-123' });
    assert.equal(html.statusCode, 200);
    assert.match(html.sent, /Métricas de visitas y clics/);
    assert.match(html.sent, /whatsapp:xians-hotel/);
    assert.match(html.sent, /Visitantes únicos/);
  });
});
