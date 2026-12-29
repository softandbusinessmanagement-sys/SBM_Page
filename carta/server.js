/* SBM Carta · backend local sin dependencias (Node.js 20+)
   Carta digital con pedidos por mesa y panel de cocina. Datos en carta/data/db.json. */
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
const PORT = Number(process.env.PORT || 8788);

function loadJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { return fallback; }
}
const localConfig = loadJson(CONFIG_FILE, {});
const config = Object.assign({
  restaurantName: 'Restaurante El Mantaro Demo',
  address: 'Huancayo, Junín',
  hours: 'Lunes a domingo · 11:00 a 22:00',
  whatsapp: '51973012326',
  adminToken: 'sbm-carta-2026',
  tables: 12
}, localConfig, { adminToken: process.env.ADMIN_TOKEN || localConfig.adminToken || 'sbm-carta-2026' });

function seedDb() {
  return {
    categories: ['Entradas', 'Platos de fondo', 'Bebidas', 'Postres'],
    products: [
      { id: 'p1', category: 'Entradas', name: 'Papa a la huancaína', description: 'Papas amarillas con crema de ají amarillo y huevo.', price: 12, available: true },
      { id: 'p2', category: 'Entradas', name: 'Caldo de gallina', description: 'Caldo casero con gallina, papa, fideo y hierbabuena.', price: 15, available: true },
      { id: 'p3', category: 'Platos de fondo', name: 'Trucha frita', description: 'Trucha del valle con arroz, papas doradas y ensalada.', price: 28, available: true },
      { id: 'p4', category: 'Platos de fondo', name: 'Pollo a la brasa · 1/4', description: 'Con papas fritas, ensalada y salsas de la casa.', price: 19, available: true },
      { id: 'p5', category: 'Platos de fondo', name: 'Lomo saltado', description: 'Res salteada al wok con cebolla, tomate y papas fritas.', price: 28, available: true },
      { id: 'p6', category: 'Bebidas', name: 'Chicha morada', description: 'Jarra de chicha morada casera.', price: 6, available: true },
      { id: 'p7', category: 'Bebidas', name: 'Inca Kola', description: 'Botella personal.', price: 5, available: true },
      { id: 'p8', category: 'Postres', name: 'Arroz con leche', description: 'Postre casero con canela.', price: 8, available: true }
    ],
    orders: []
  };
}
function readDb() {
  const db = loadJson(DB_FILE, null);
  if (!db || !Array.isArray(db.products) || !Array.isArray(db.orders)) {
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
function clean(s, max) { return String(s == null ? '' : s).trim().slice(0, max); }
function publicConfig() {
  return { restaurantName: config.restaurantName, address: config.address, hours: config.hours, whatsapp: config.whatsapp, tables: config.tables };
}
function publicOrder(o, db, full) {
  const items = o.items.map((it) => {
    const p = db.products.find((x) => x.id === it.productId) || {};
    return { productId: it.productId, name: p.name || it.name || 'Producto', qty: it.qty, unitPrice: it.unitPrice, subtotal: it.subtotal, notes: it.notes || '' };
  });
  const base = { code: o.code, table: o.table, items, total: o.total, status: o.status, createdAt: o.createdAt };
  if (full) { base.customerName = o.customerName || ''; base.notes = o.notes || ''; }
  return base;
}

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(data));
}
function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; if (raw.length > 200000) { reject(new Error('Payload demasiado grande')); req.destroy(); } });
    req.on('end', () => { if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch (err) { reject(new Error('JSON inválido')); } });
    req.on('error', reject);
  });
}
function adminOk(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : (req.headers['x-admin-token'] || '');
  return Boolean(token) && token === config.adminToken;
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;

  if (method === 'GET' && p === '/api/health') return json(res, 200, { ok: true, service: 'sbm-carta' });
  if (method === 'GET' && p === '/api/menu') {
    const db = readDb();
    return json(res, 200, { config: publicConfig(), categories: db.categories, products: db.products.filter((x) => x.available) });
  }
  if (method === 'POST' && p === '/api/orders') {
    const b = await body(req);
    const table = clean(b.table, 20);
    const customerName = clean(b.customerName, 70);
    const notes = clean(b.notes, 300);
    if (!table) return json(res, 400, { error: 'Indica la mesa.' });
    if (!Array.isArray(b.items) || !b.items.length) return json(res, 400, { error: 'El pedido está vacío.' });
    const db = readDb();
    const items = [];
    let total = 0;
    for (const raw of b.items) {
      const productId = clean(raw.productId, 40);
      const qty = Math.floor(Number(raw.qty));
      const prod = db.products.find((x) => x.id === productId);
      if (!prod || !prod.available) return json(res, 400, { error: 'Un producto del pedido no está disponible.' });
      if (!(qty >= 1 && qty <= 50)) return json(res, 400, { error: 'Cantidad inválida.' });
      const subtotal = Math.round(prod.price * qty * 100) / 100;
      total = Math.round((total + subtotal) * 100) / 100;
      items.push({ productId, qty, unitPrice: prod.price, subtotal, notes: clean(raw.notes, 120) });
    }
    const code = 'PED-' + Date.now().toString(36).toUpperCase().slice(-5) + crypto.randomBytes(2).toString('hex').toUpperCase();
    const order = { code, table, customerName, notes, items, total, status: 'Recibido', createdAt: new Date().toISOString() };
    db.orders.push(order);
    writeDb(db);
    return json(res, 201, { order: publicOrder(order, db, true) });
  }
  const mOrder = p.match(/^\/api\/orders\/([A-Z0-9-]+)$/);
  if (method === 'GET' && mOrder) {
    const db = readDb();
    const o = db.orders.find((x) => x.code === mOrder[1]);
    if (!o) return json(res, 404, { error: 'Pedido no encontrado.' });
    return json(res, 200, { order: publicOrder(o, db, false) });
  }

  if (p.startsWith('/api/admin/')) {
    if (!adminOk(req)) return json(res, 401, { error: 'Token de administrador incorrecto.' });
    if (method === 'GET' && p === '/api/admin/data') {
      const db = readDb();
      return json(res, 200, {
        config: publicConfig(),
        categories: db.categories,
        products: db.products,
        orders: db.orders.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((o) => publicOrder(o, db, true))
      });
    }
    const mStatus = p.match(/^\/api\/admin\/orders\/([A-Z0-9-]+)\/status$/);
    if (method === 'POST' && mStatus) {
      const b = await body(req);
      const allowed = ['Recibido', 'En preparación', 'Listo', 'Entregado', 'Cancelado'];
      if (!allowed.includes(b.status)) return json(res, 400, { error: 'Estado no válido.' });
      const db = readDb();
      const o = db.orders.find((x) => x.code === mStatus[1]);
      if (!o) return json(res, 404, { error: 'Pedido no encontrado.' });
      o.status = b.status;
      writeDb(db);
      return json(res, 200, { order: publicOrder(o, db, true) });
    }
    if (method === 'POST' && p === '/api/admin/products') {
      const b = await body(req);
      const db = readDb();
      const name = clean(b.name, 90);
      const category = clean(b.category, 50);
      const price = Number(b.price);
      if (!name) return json(res, 400, { error: 'Escribe el nombre del plato.' });
      if (!category) return json(res, 400, { error: 'Elige una categoría.' });
      if (!(price > 0 && price < 100000)) return json(res, 400, { error: 'Precio inválido.' });
      if (!db.categories.includes(category)) db.categories.push(category);
      const id = 'p-' + Date.now().toString(36) + crypto.randomBytes(1).toString('hex');
      const product = { id, category, name, description: clean(b.description, 180), price: Math.round(price * 100) / 100, available: b.available !== false };
      db.products.push(product);
      writeDb(db);
      return json(res, 201, { product });
    }
    const mProd = p.match(/^\/api\/admin\/products\/([a-zA-Z0-9-]+)$/);
    if (method === 'POST' && mProd) {
      const b = await body(req);
      const db = readDb();
      const prod = db.products.find((x) => x.id === mProd[1]);
      if (!prod) return json(res, 404, { error: 'Producto no encontrado.' });
      if (b.name !== undefined) { const name = clean(b.name, 90); if (!name) return json(res, 400, { error: 'Nombre inválido.' }); prod.name = name; }
      if (b.description !== undefined) prod.description = clean(b.description, 180);
      if (b.category !== undefined) { const cat = clean(b.category, 50); if (cat) { prod.category = cat; if (!db.categories.includes(cat)) db.categories.push(cat); } }
      if (b.price !== undefined) { const price = Number(b.price); if (!(price > 0 && price < 100000)) return json(res, 400, { error: 'Precio inválido.' }); prod.price = Math.round(price * 100) / 100; }
      if (b.available !== undefined) prod.available = Boolean(b.available);
      writeDb(db);
      return json(res, 200, { product: prod });
    }
    if (method === 'POST' && p === '/api/admin/config') {
      const b = await body(req);
      if (b.restaurantName !== undefined) config.restaurantName = clean(b.restaurantName, 90) || config.restaurantName;
      if (b.address !== undefined) config.address = clean(b.address, 120);
      if (b.hours !== undefined) config.hours = clean(b.hours, 120);
      if (b.whatsapp !== undefined) config.whatsapp = clean(b.whatsapp, 30);
      if (b.tables !== undefined) { const t = Math.floor(Number(b.tables)); if (t >= 1 && t <= 100) config.tables = t; }
      return json(res, 200, { config: publicConfig(), note: 'Los cambios de configuración se mantienen mientras el servidor esté encendido; para persistirlos, copia los valores a carta/config.local.json.' });
    }
    return json(res, 404, { error: 'Ruta de administración no encontrada.' });
  }
  return json(res, 404, { error: 'Ruta no encontrada.' });
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  if (rel === '/admin') rel = '/admin.html';
  if (rel.startsWith('/mesa/')) {
    const rest = rel.slice('/mesa/'.length);
    rel = (/^\d+$/.test(rest) || rest === '') ? '/index.html' : '/' + rest;
  }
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
    catch (err) { if (!res.headersSent) json(res, err.message === 'JSON inválido' ? 400 : 500, { error: err.message || 'Error del servidor' }); else res.end(); }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end('Método no permitido'); return; }
  serveStatic(req, res, url);
});
server.listen(PORT, '127.0.0.1', () => {
  console.log('SBM Carta escuchando en http://127.0.0.1:' + PORT);
  console.log('Admin: http://127.0.0.1:' + PORT + '/admin.html (token por defecto: ' + (config.adminToken === 'sbm-carta-2026' ? 'sbm-carta-2026' : 'configurado') + ')');
});
