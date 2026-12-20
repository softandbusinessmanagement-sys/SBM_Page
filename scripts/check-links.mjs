#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skippedParts = new Set(['.git', 'node_modules', '.github', 'docs', 'tests', 'scripts', 'coverage']);
const skippedPrefixes = ['Sistemas Excel/ontable/dashboard'];

const normalizePath = (value) => value.split(sep).join('/');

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
    if (stats.isDirectory()) {
      walk(fullPath, results);
    } else if (stats.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function getIds(html) {
  const ids = new Set();
  for (const match of html.matchAll(/\b(?:id|name)\s*=\s*["']([^"']+)["']/gi)) {
    ids.add(match[1]);
  }
  return ids;
}

function decodeHtmlEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function isIgnoredTarget(raw) {
  const value = raw.trim();
  if (!value) return true;
  if (/^(?:https?:|mailto:|tel:|data:|javascript:|blob:|whatsapp:|sms:|\/\/)/i.test(value)) return true;
  if (value === '#') return true;
  return false;
}

const errors = [];
const checked = { files: 0, links: 0 };
const files = walk(root);
const htmlFiles = files.filter((file) => extname(file).toLowerCase() === '.html');
const htmlCache = new Map();
const idCache = new Map();

function getHtml(file) {
  if (!htmlCache.has(file)) htmlCache.set(file, readFileSync(file, 'utf8'));
  return htmlCache.get(file);
}
function getFileIds(file) {
  if (!idCache.has(file)) idCache.set(file, getIds(getHtml(file)));
  return idCache.get(file);
}

function resolveLocalReference(sourceFile, rawValue, attribute) {
  const value = decodeHtmlEntities(rawValue.trim());
  if (isIgnoredTarget(value)) return;
  checked.links += 1;

  const [beforeHash, ...hashParts] = value.split('#');
  const hash = hashParts.join('#');
  const pathPart = beforeHash.split('?')[0];

  if (pathPart === '' && hash) {
    const ids = getFileIds(sourceFile);
    if (!ids.has(decodeURIComponent(hash))) {
      errors.push(`${normalizePath(relative(root, sourceFile))}: ancla #${hash} no encontrada (${attribute}="${rawValue}")`);
    }
    return;
  }

  let targetPath;
  if (pathPart.startsWith('/')) {
    if (pathPart.startsWith('/api/')) return;
    targetPath = resolve(root, `.${decodeURIComponent(pathPart)}`);
  } else {
    targetPath = resolve(dirname(sourceFile), decodeURIComponent(pathPart));
  }

  if (!targetPath.startsWith(root)) {
    errors.push(`${normalizePath(relative(root, sourceFile))}: referencia fuera del repositorio (${attribute}="${rawValue}")`);
    return;
  }

  if (existsSync(targetPath) && statSync(targetPath).isDirectory()) {
    targetPath = join(targetPath, 'index.html');
  }

  if (!existsSync(targetPath)) {
    errors.push(`${normalizePath(relative(root, sourceFile))}: destino inexistente (${attribute}="${rawValue}")`);
    return;
  }

  if (hash && extname(targetPath).toLowerCase() === '.html') {
    const ids = getFileIds(targetPath);
    if (!ids.has(decodeURIComponent(hash))) {
      errors.push(`${normalizePath(relative(root, sourceFile))}: ancla #${hash} no encontrada en ${normalizePath(relative(root, targetPath))}`);
    }
  }
}

const attributePattern = /(?:^|\s)(href|src|action|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi;
const tagPattern = /<([a-zA-Z][\w:-]*)\b([^>]*)>/g;

for (const file of htmlFiles) {
  checked.files += 1;
  const html = getHtml(file);
  const relativeFile = normalizePath(relative(root, file));

  // Check script src attributes before stripping script bodies.
  for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
    for (const attr of match[1].matchAll(attributePattern)) {
      if (attr[1].toLowerCase() === 'src') {
        resolveLocalReference(file, attr[2] ?? attr[3] ?? attr[4] ?? '', 'src');
      }
    }
  }

  const withoutCode = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  for (const tagMatch of withoutCode.matchAll(tagPattern)) {
    const attrs = tagMatch[2];
    for (const attr of attrs.matchAll(attributePattern)) {
      const name = attr[1].toLowerCase();
      const value = attr[2] ?? attr[3] ?? attr[4] ?? '';
      resolveLocalReference(file, value, name);
    }
    // Check srcset candidates if present.
    const srcset = attrs.match(/(?:^|\s)srcset\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (srcset) {
      const raw = srcset[1] ?? srcset[2] ?? '';
      for (const candidate of raw.split(',')) {
        const url = candidate.trim().split(/\s+/)[0];
        if (url) resolveLocalReference(file, url, 'srcset');
      }
    }
  }
}

// Verify local assets referenced from CSS url(...)
for (const file of files.filter((item) => extname(item).toLowerCase() === '.css')) {
  const css = readFileSync(file, 'utf8');
  const relativeFile = normalizePath(relative(root, file));
  for (const match of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]+))\s*\)/gi)) {
    const value = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    if (isIgnoredTarget(value)) continue;
    checked.links += 1;
    const pathPart = value.split('#')[0].split('?')[0];
    let targetPath = pathPart.startsWith('/') ? resolve(root, `.${decodeURIComponent(pathPart)}`) : resolve(dirname(file), decodeURIComponent(pathPart));
    if (!existsSync(targetPath)) {
      errors.push(`${relativeFile}: recurso CSS inexistente (url("${value}"))`);
    }
  }
}

console.log(`Enlaces revisados: ${checked.links} referencias locales en ${checked.files} páginas HTML.`);
if (errors.length) {
  console.error(`\nSe encontraron ${errors.length} problema(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log('Sin enlaces locales rotos.');
