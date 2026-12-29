/* SBM Reservas · backend local sin dependencias (Node.js 20+)
   Motor de reservas para hoteles, lodges y salones. Datos en reservas/data/db.json. */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const CONFIG_FILE = path.join(ROOT, 'config.local.json');
const PORT = Number(process.env.PORT || 8787);

function loadJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { return fallback; }
}
const config = Object.assign({
  hotelName: 'Hotel Samay Demo',
  currency: 'PEN',
  adminToken: 'sbm-admin-2026',
  demoMode: true,
  whatsapp: '51973012326'
}, loadJson(CONFIG_FILE, {}), {
  PORT: process.env.PORT || '',
  adminToken: process.env.ADMIN_TOKEN || loadJson(CONFIG_FILE, {}).adminToken || 'sbm-admin-2026'
});
if (process.env.PORT) config.port = Number(process.env.PORT);

function seedDb() {
  return {
    rooms: [
      { id: 'ejecutiva', name: 'Habitación Ejecutiva', description: 'Cama matrimonial, baño privado, TV y Wi-Fi.', rate: 160, units: 2, capacity: 2, features: ['Matrimonial', 'TV', 'Wi-Fi', 'Desayuno opcional'] },
      { id: 'deluxe', name: 'Habitación Deluxe', description: 'Cama queen, terraza con vista a los jardines y baño moderno.', rate: 210, units: 1, capacity: 2, features: ['Queen', 'Terraza', 'Frigobar', 'Wi-Fi'] },
      { id: 'suite', name: 'Suite del Valle', description: 'Cama king, sala de estar y terraza privada con vista a la piscina.', rate: 320, units: 1, capacity: 4, features: ['King', 'Sala', 'Terraza privada', 'Tina'] },
      { id: 'twin', name: 'Habitación Doble Twin', description: 'Dos camas twin, ideal para amigos o compañeros de viaje.', rate: 175, units: 2, capacity: 2, features: ['2 camas twin', 'Baño privado', 'TV', 'Wi-Fi'] }
    ],
    reservations: []
  };
}
function readDb() {
  const db = loadJson(DB_FILE, null);
  if (!db || !Array.isArray(db.rooms) || !Array.isArray(db.reservations)) {
    const seeded = seedDb();
    writeDb(seeded);
    return seeded;
  }
  return db;
}
function writeDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function validDate(s) { return DATE_RE.test(String(s || '')) && !Number.isNaN(new Date(s + 'T12:00:00').getTime()); }
function nightsBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000); }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function overlaps(r, checkin, checkout) {
  return ['Pendiente', 'Confirmada'].includes(r.status) && checkin < r.checkout && checkout > r.checkin;
}
function availability(db, checkin, checkout) {
  const nights = nightsBetween(checkin, checkout);
  const result = db.rooms.map((room) => {
    const used = db.reservations.filter((r) => r.roomId === room.id && overlaps(r, checkin, checkout)).length;
    const left = Math.max(0, room.units - used);
    return Object.assign({}, room, { available: left > 0, left, nights, total: nights * room.rate });
  });
  return { nights, rooms: result };
}
function publicReservation(r, db) {
  const room = db.rooms.find((x) => x.id === r.roomId) || {};
  return {
    code: r.code, roomId: r.roomId, roomName: room.name || r.roomId, checkin: r.checkin, checkout: r.checkout,
    nights: r.nights, guests: r.guests, guestName: r.guestName, phone: r.phone, email: r.email || '',
    notes: r.notes || '', total: r.total, status: r.status, createdAt: r.createdAt, paymentReport: r.paymentReport || null
  };
}
function publicConfig() {
  return { hotelName: config.hotelName, demoMode: config.demoMode !== false, whatsapp: config.whatsapp || '', payment: config.publicPayment || null };
}

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}
function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 200000) { reject(new Error('Payload demasiado grande')); req.destroy(); }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (err) { reject(new Error('JSON inválido')); }
    });
    req.on('error', reject);
  });
}
function adminOk(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : (req.headers['x-admin-token'] || '');
  return Boolean(token) && token === config.adminToken;
}
function clean(s, max) { return String(s == null ? '' : s).trim().slice(0, max); }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;

  if (method === 'GET' && p === '/api/health') return json(res, 200, { ok: true, service: 'sbm-reservas' });
  if (method === 'GET' && p === '/api/config') return json(res, 200, publicConfig());
  if (method === 'GET' && p === '/api/rooms') return json(res, 200, readDb().rooms);

  if (method === 'GET' && p === '/api/availability') {
    const checkin = url.searchParams.get('checkin') || '';
    const checkout = url.searchParams.get('checkout') || '';
    if (!validDate(checkin) || !validDate(checkout)) return json(res, 400, { error: 'Fechas inválidas. Usa el formato YYYY-MM-DD.' });
    if (checkin < todayStr()) return json(res, 400, { error: 'La llegada no puede ser anterior a hoy.' });
    const nights = nightsBetween(checkin, checkout);
    if (nights < 1) return json(res, 400, { error: 'La salida debe ser posterior a la llegada.' });
    if (nights > 60) return json(res, 400, { error: 'Máximo 60 noches por reserva.' });
    return json(res, 200, Object.assign({ checkin, checkout }, availability(readDb(), checkin, checkout)));
  }

  if (method === 'POST' && p === '/api/reservations') {
    const b = await body(req);
    const roomId = clean(b.roomId, 40);
    const checkin = clean(b.checkin, 10);
    const checkout = clean(b.checkout, 10);
    const guestName = clean(b.guestName, 90);
    const phone = clean(b.phone, 30);
    const email = clean(b.email, 90);
    const notes = clean(b.notes, 300);
    const guests = Math.max(1, Math.min(12, Number(b.guests) || 1));
    if (!guestName || guestName.length < 2) return json(res, 400, { error: 'Escribe el nombre del huésped.' });
    if (phone.replace(/\D/g, '').length < 6) return json(res, 400, { error: 'Escribe un teléfono o WhatsApp válido.' });
    if (!validDate(checkin) || !validDate(checkout)) return json(res, 400, { error: 'Fechas inválidas.' });
    if (checkin < todayStr()) return json(res, 400, { error: 'La llegada no puede ser anterior a hoy.' });
    const nights = nightsBetween(checkin, checkout);
    if (nights < 1) return json(res, 400, { error: 'La salida debe ser posterior a la llegada.' });
    if (nights > 60) return json(res, 400, { error: 'Máximo 60 noches por reserva.' });
    const db = readDb();
    const room = db.rooms.find((x) => x.id === roomId);
    if (!room) return json(res, 400, { error: 'Habitación no encontrada.' });
    if (guests > room.capacity) return json(res, 400, { error: 'La habitación admite hasta ' + room.capacity + ' huéspedes.' });
    const used = db.reservations.filter((r) => r.roomId === roomId && overlaps(r, checkin, checkout)).length;
    if (used >= room.units) return json(res, 409, { error: 'Esa habitación ya no está disponible para esas fechas.' });
    const code = 'RSV-' + Date.now().toString(36).toUpperCase().slice(-5) + crypto.randomBytes(2).toString('hex').toUpperCase();
    const r = {
      code, roomId, checkin, checkout, nights, guests, guestName, phone, email, notes,
      total: nights * room.rate, status: 'Pendiente', createdAt: new Date().toISOString(), paymentReport: null
    };
    db.reservations.push(r);
    writeDb(db);
    return json(res, 201, { reservation: publicReservation(r, db), paymentUrl: '/pago.html?code=' + encodeURIComponent(code) });
  }

  const mRes = p.match(/^\/api\/reservations\/([A-Z0-9-]+)$/);
  if (method === 'GET' && mRes) {
    const db = readDb();
    const r = db.reservations.find((x) => x.code === mRes[1]);
    if (!r) return json(res, 404, { error: 'Reserva no encontrada.' });
    return json(res, 200, { reservation: publicReservation(r, db) });
  }

  const mReport = p.match(/^\/api\/reservations\/([A-Z0-9-]+)\/report$/);
  if (method === 'POST' && mReport) {
    const b = await body(req);
    const db = readDb();
    const r = db.reservations.find((x) => x.code === mReport[1]);
    if (!r) return json(res, 404, { error: 'Reserva no encontrada.' });
    const methodPay = clean(b.method, 30);
    const reference = clean(b.reference, 80);
    if (!methodPay || !reference) return json(res, 400, { error: 'Indica el método y número de operación o comprobante.' });
    r.paymentReport = { method: methodPay, reference, at: new Date().toISOString() };
    if (r.status === 'Pendiente') r.status = 'Pago reportado';
    writeDb(db);
    return json(res, 200, { reservation: publicReservation(r, db) });
  }

  if (p.startsWith('/api/admin/')) {
    if (!adminOk(req)) return json(res, 401, { error: 'Token de administrador incorrecto.' });

    if (method === 'GET' && p === '/api/admin/reservations') {
      const db = readDb();
      const list = db.reservations.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((r) => publicReservation(r, db));
      return json(res, 200, { reservations: list, rooms: db.rooms });
    }
    const mStatus = p.match(/^\/api\/admin\/reservations\/([A-Z0-9-]+)\/status$/);
    if (method === 'POST' && mStatus) {
      const b = await body(req);
      const allowed = ['Pendiente', 'Pago reportado', 'Confirmada', 'Cancelada', 'Completada'];
      if (!allowed.includes(b.status)) return json(res, 400, { error: 'Estado no válido.' });
      const db = readDb();
      const r = db.reservations.find((x) => x.code === mStatus[1]);
      if (!r) return json(res, 404, { error: 'Reserva no encontrada.' });
      r.status = b.status;
      writeDb(db);
      return json(res, 200, { reservation: publicReservation(r, db) });
    }
    const mRoom = p.match(/^\/api\/admin\/rooms\/([a-z0-9-]+)$/);
    if (method === 'POST' && mRoom) {
      const b = await body(req);
      const db = readDb();
      const room = db.rooms.find((x) => x.id === mRoom[1]);
      if (!room) return json(res, 404, { error: 'Habitación no encontrada.' });
      if (b.rate !== undefined) {
        const rate = Number(b.rate);
        if (!(rate > 0 && rate < 100000)) return json(res, 400, { error: 'Tarifa inválida.' });
        room.rate = Math.round(rate * 100) / 100;
      }
      if (b.units !== undefined) {
        const units = Math.floor(Number(b.units));
        if (!(units >= 0 && units <= 99)) return json(res, 400, { error: 'Unidades inválidas.' });
        room.units = units;
      }
      writeDb(db);
      return json(res, 200, { room });
    }
    return json(res, 404, { error: 'Ruta de administración no encontrada.' });
  }

  return json(res, 404, { error: 'Ruta no encontrada.' });
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  if (rel === '/admin') rel = '/admin.html';
  if (rel === '/pago') rel = '/pago.html';
  const file = path.resolve(PUBLIC_DIR, '.' + rel);
  if (!file.startsWith(PUBLIC_DIR + path.sep) && file !== PUBLIC_DIR) { res.writeHead(403); res.end('Prohibido'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, SEC_HEADERS)); res.end('No encontrado'); return; }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, Object.assign({ 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=300' }, SEC_HEADERS));
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch (err) { res.writeHead(400); res.end(); return; }
  if (url.pathname.startsWith('/api/')) {
    try { await handleApi(req, res, url); }
    catch (err) {
      if (!res.headersSent) json(res, err.message === 'JSON inválido' ? 400 : 500, { error: err.message || 'Error del servidor' });
      else res.end();
    }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end('Método no permitido'); return; }
  serveStatic(req, res, url);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('SBM Reservas escuchando en http://127.0.0.1:' + PORT);
  console.log('Admin: http://127.0.0.1:' + PORT + '/admin.html (token por defecto: ' + (config.adminToken === 'sbm-admin-2026' ? 'sbm-admin-2026' : 'configurado') + ')');
});
