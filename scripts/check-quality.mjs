#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const normalizePath = (value) => value.split(sep).join('/');
const skippedParts = new Set(['.git', 'node_modules', '.github', 'docs', 'tests', 'scripts', 'coverage']);
const skippedPrefixes = ['sistemas/ontable/dashboard'];

function isSkipped(relativePath) {
  const normalized = normalizePath(relativePath);
  if (normalized.split('/').some((part) => skippedParts.has(part))) return true;
  return skippedPrefixes.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`));
}

function walk(directory, results = []) {
  for (const entry of readdirSync(directory)) {
    const fullPath = join(directory, entry);
    const relativePath = relative(root, fullPath);
    if (isSkipped(relativePath)) continue;
    const stats = statSync(fullPath);
    if (stats.isDirectory()) walk(fullPath, results);
    else if (stats.isFile()) results.push(fullPath);
  }
  return results;
}

const errors = [];
const files = walk(root);
const htmlFiles = files.filter((file) => extname(file).toLowerCase() === '.html');
const htmlByPath = new Map(htmlFiles.map((file) => [normalizePath(relative(root, file)), readFileSync(file, 'utf8')]));

const publicSeoPages = [
  'index.html',
  'servicios.html',
  'anuncios.html',
  'privacidad.html',
  'terminos.html',
  'cookies.html',
  'reembolsos.html',
  'libro-reclamaciones.html',
  'demos/demo-experience.html',
  'demos/inmobiliario/index.html',
  'demos/inventario-cpp/index.html',
  'demos/finca-madero/index.html',
  'demos/inmobiliario/plantillas/index.html',
  'demos/inmobiliario/plantillas/verde-corporativo.html',
  'demos/inmobiliario/plantillas/lotes-valle.html',
  'demos/inmobiliario/plantillas/residencial-violeta.html',
  'demos/rubros/plantillas/index.html',
  'demos/rubros/plantillas/lodge-wayra.html',
  'demos/rubros/plantillas/salon-villa-encanto.html',
  'demos/rubros/plantillas/hotel-qantu.html',
  'demos/rubros/plantillas/hotel-samay-booking.html',
  ...readdirSync(join(root, 'tools'))
    .filter((entry) => statSync(join(root, 'tools', entry)).isDirectory() && entry !== 'shared')
    .map((entry) => `tools/${entry}/index.html`)
    .filter((relativePath) => existsSync(join(root, relativePath))),
  'sistemas/farmacia-inventario/index.html',
  'sistemas/gimnasio-gestion/index.html',
  'sistemas/veterinaria-inventario/index.html',
  'sistemas/ontable/index.html',
  'sistemas/inventario-main/index.html',
  'sistemas/panel-sbm/index.html',
];

function stripCode(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
}

function metaContent(html, key) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const nameMatch = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i);
    if (!nameMatch || nameMatch[1].toLowerCase() !== key.toLowerCase()) continue;
    const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
    if (contentMatch) return contentMatch[1];
  }
  return '';
}

// Per-page structural checks
const titles = new Map();
const descriptions = new Map();
const canonicals = new Map();

for (const [relativePath, html] of htmlByPath) {
  const withoutCode = stripCode(html);

  if (!/<html\b[^>]*\blang\s*=\s*["']es["']/i.test(html)) {
    errors.push(`${relativePath}: falta lang="es" en <html>.`);
  }

  const ids = [...withoutCode.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map((match) => match[1]);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) errors.push(`${relativePath}: id duplicado "${id}".`);
    seen.add(id);
  }

  for (const match of withoutCode.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=/i.test(match[0])) {
      errors.push(`${relativePath}: <img> sin atributo alt.`);
    }
  }

  for (const match of withoutCode.matchAll(/<a\b[^>]*\btarget\s*=\s*["']_blank["'][^>]*>/gi)) {
    if (!/\brel\s*=\s*["'][^"']*noopener[^"']*noreferrer[^"']*["']/i.test(match[0])) {
      errors.push(`${relativePath}: enlace target="_blank" sin rel="noopener noreferrer".`);
    }
  }

  if (publicSeoPages.includes(relativePath)) {
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '';
    if (!title) errors.push(`${relativePath}: falta <title>.`);
    else {
      if (titles.has(title)) errors.push(`${relativePath}: título duplicado con ${titles.get(title)}.`);
      titles.set(title, relativePath);
    }

    const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1]?.trim()
      ?? html.match(/<meta\s+content=["']([^"']*)["']\s+name=["']description["']/i)?.[1]?.trim()
      ?? '';
    if (!description) errors.push(`${relativePath}: falta meta description.`);
    else {
      if (descriptions.has(description)) errors.push(`${relativePath}: meta description duplicada con ${descriptions.get(description)}.`);
      descriptions.set(description, relativePath);
    }

    const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1] ?? '';
    if (!canonical) errors.push(`${relativePath}: falta link canonical.`);
    else if (!canonical.startsWith('https://www.sbmtech.pe/')) errors.push(`${relativePath}: canonical no usa https://www.sbmtech.pe (${canonical}).`);
    else {
      if (canonicals.has(canonical)) errors.push(`${relativePath}: canonical duplicada con ${canonicals.get(canonical)}.`);
      canonicals.set(canonical, relativePath);
    }

    if (!/<meta\s+name=["']viewport["']/i.test(html)) errors.push(`${relativePath}: falta meta viewport.`);
    if (!/<meta\s+charset=["']?utf-8/i.test(html)) errors.push(`${relativePath}: falta meta charset UTF-8.`);
  }

  const ogImage = metaContent(html, 'og:image');
  if (publicSeoPages.includes(relativePath)) {
    for (const [key, label] of [
      ['og:title', 'título Open Graph'],
      ['og:description', 'descripción Open Graph'],
      ['og:url', 'URL Open Graph'],
      ['og:image', 'imagen Open Graph'],
      ['twitter:card', 'Twitter Card'],
      ['twitter:image', 'imagen de Twitter'],
    ]) {
      if (!metaContent(html, key)) errors.push(`${relativePath}: falta ${label} (${key}).`);
    }
  }

  if (ogImage) {
    if (!ogImage.startsWith('https://www.sbmtech.pe/')) {
      errors.push(`${relativePath}: og:image debe ser una URL absoluta de https://www.sbmtech.pe (${ogImage}).`);
    } else {
      const localImage = ogImage.replace('https://www.sbmtech.pe/', '').split(/[?#]/)[0];
      const imagePath = join(root, localImage);
      if (!existsSync(imagePath)) {
        errors.push(`${relativePath}: og:image apunta a un archivo inexistente (${localImage}).`);
      } else if (statSync(imagePath).size < 5000) {
        errors.push(`${relativePath}: og:image parece vacía o demasiado pequeña (${localImage}).`);
      }
    }
    if (metaContent(html, 'twitter:card') !== 'summary_large_image') {
      errors.push(`${relativePath}: twitter:card debe ser summary_large_image.`);
    }
    if (!metaContent(html, 'twitter:image')) {
      errors.push(`${relativePath}: falta twitter:image.`);
    }
  }
}

// Landing page specifics
const indexHtml = htmlByPath.get('index.html') ?? '';
for (const required of [
  ['<main id="main-content">', 'landmark <main>'],
  ['class="skip-link"', 'enlace para saltar al contenido'],
  ['application/ld+json', 'datos estructurados JSON-LD'],
  ['"@type": "Organization"', 'Organization en JSON-LD'],
  ['"@type": "WebSite"', 'WebSite en JSON-LD'],
  ['name="twitter:card"', 'Twitter Card'],
  ['property="og:image"', 'Open Graph image'],
  ['https://www.sbmtech.pe/assets/images/og-image.png', 'og:image absolutа en www'],
  ['class="footer-legal"', 'enlaces legales en el pie'],
  ['privacidad.html', 'enlace a Privacidad'],
  ['terminos.html', 'enlace a Términos'],
  ['cookies.html', 'enlace a Cookies'],
  ['reembolsos.html', 'enlace a Reembolsos'],
]) {
  if (!indexHtml.includes(required[0])) errors.push(`index.html: falta ${required[1]}.`);
}

// Legacy or unsafe patterns
const forbidden = [
  ['LOGO.png', 'referencia al logo PNG pesado'],
  ['assets/js/images.js', 'referencia a images.js eliminado'],
  ['#christmas-demos', 'ancla navideña rota'],
  ['AKfycb', 'URL de Apps Script expuesta'],
  ['1j4vfZHoaq2YqG63tAuz97gb79IWoOmJFPWlls1eZ64k', 'ID de Google Sheet expuesto'],
];
const scanExtensions = new Set(['.html', '.css', '.js', '.mjs', '.cjs', '.json']);
for (const file of files.filter((item) => scanExtensions.has(extname(item).toLowerCase()))) {
  const relativePath = normalizePath(relative(root, file));
  if (relativePath === 'vercel.json' || relativePath === 'package-lock.json') continue;
  const content = readFileSync(file, 'utf8');
  for (const [needle, label] of forbidden) {
    if (content.includes(needle)) errors.push(`${relativePath}: ${label} ("${needle}").`);
  }
}

// robots.txt, sitemap.xml and deployment config
const robotsPath = join(root, 'robots.txt');
const sitemapPath = join(root, 'sitemap.xml');
if (!existsSync(robotsPath)) errors.push('robots.txt: no existe.');
else if (!readFileSync(robotsPath, 'utf8').includes('Sitemap: https://www.sbmtech.pe/sitemap.xml')) {
  errors.push('robots.txt: no declara el sitemap.');
}

if (!existsSync(sitemapPath)) errors.push('sitemap.xml: no existe.');
else {
  const sitemap = readFileSync(sitemapPath, 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  if (!urls.length) errors.push('sitemap.xml: no contiene URLs.');
  for (const url of urls) {
    if (!url.startsWith('https://www.sbmtech.pe/')) {
      errors.push(`sitemap.xml: URL fuera del dominio canónico (${url}).`);
      continue;
    }
    let pathname = decodeURIComponent(new URL(url).pathname).replace(/^\//, '');
    if (pathname === '' || pathname.endsWith('/')) pathname += 'index.html';
    if (!existsSync(join(root, pathname))) errors.push(`sitemap.xml: la URL no corresponde a un archivo local (${url}).`);
  }
}

if (!existsSync(join(root, 'vercel.json'))) errors.push('vercel.json: no existe.');
else {
  try {
    const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
    const rewrites = (vercel.rewrites ?? []).some((rewrite) => rewrite.source === '/api/complaints' && rewrite.destination === '/api/complaints.js');
    if (!rewrites) errors.push('vercel.json: falta rewrite de /api/complaints.');
    const apiHeaders = JSON.stringify(vercel.headers ?? []);
    if (!apiHeaders.includes("default-src 'none'")) errors.push('vercel.json: falta CSP estricta para /api/(.*).');
  } catch (error) {
    errors.push(`vercel.json: JSON inválido (${error.message}).`);
  }
}

console.log(`Páginas HTML revisadas: ${htmlByPath.size}. Páginas públicas con SEO obligatorio: ${publicSeoPages.length}.`);
if (errors.length) {
  console.error(`\nSe encontraron ${errors.length} problema(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log('Sin problemas de SEO, accesibilidad estructural ni configuración.');
