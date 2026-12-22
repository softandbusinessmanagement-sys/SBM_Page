const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

test('toda tabla de las migraciones de Supabase activa Row Level Security', () => {
  const dir = path.join(root, 'supabase', 'migrations');
  const sql = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const tables = [...sql.matchAll(/create table if not exists public\.(\w+)/gi)].map((m) => m[1]);
  assert.ok(tables.length > 10);
  for (const table of tables) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, 'i'), `${table} sin RLS`);
  }
});

test('las migraciones no conceden escritura a anon', () => {
  const dir = path.join(root, 'supabase', 'migrations');
  for (const file of fs.readdirSync(dir)) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.doesNotMatch(sql, /grant\s+(insert|update|delete|all)[^;]*\bto\b[^;]*\banon\b/i, `${file} da escritura a anon`);
  }
});

test('la CSP no permite scripts en línea', () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const csp = config.headers
    .flatMap((rule) => rule.headers)
    .filter((h) => h.key === 'Content-Security-Policy')
    .map((h) => h.value);
  assert.ok(csp.length > 0);
  for (const value of csp) {
    const scriptSrc = value.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src'));
    if (scriptSrc) assert.doesNotMatch(scriptSrc, /unsafe-inline|unsafe-eval/);
  }
});

test('ninguna página HTML usa scripts ni manejadores de eventos en línea', () => {
  const offenders = [];
  for (const file of walk(root).filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(file, 'utf8');
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (!/\bsrc=/.test(m[1]) && !/ld\+json|importmap/.test(m[1])) offenders.push(`${path.relative(root, file)}: script en línea`);
    }
    if (/\son[a-z]+\s*=\s*["']/i.test(html)) offenders.push(`${path.relative(root, file)}: manejador en línea`);
    if (/href\s*=\s*["']javascript:/i.test(html)) offenders.push(`${path.relative(root, file)}: URL javascript:`);
  }
  assert.deepEqual(offenders, []);
});

test('inline-actions delega acciones data-on* y solo llama funciones globales declaradas', () => {
  const listeners = {};
  const calls = [];
  const context = {
    document: {
      addEventListener: (type, fn) => { listeners[type] = fn; },
      getElementById: (id) => ({ click: () => calls.push(['click', id]) }),
    },
    calls,
  };
  context.window = context;
  context.ok = (...args) => calls.push(['ok', ...args]);
  vm.runInNewContext(fs.readFileSync(path.join(root, 'tools/shared/inline-actions.js'), 'utf8'), context);

  const node = (action) => ({
    getAttribute: () => action,
  });
  const fire = (type, action) => {
    const n = node(action);
    listeners[type]({ target: { closest: () => n } });
    return n;
  };

  const n = fire('click', "ok(this, 'a')");
  fire('click', "ok('x')");
  fire('input', 'ok()');
  fire('click', "document.getElementById('f').click()");
  fire('click', 'alert(1)');
  fire('click', "ok(document.cookie)");

  assert.deepEqual(calls, [['ok', n, 'a'], ['ok', 'x'], ['ok'], ['click', 'f']]);
});
