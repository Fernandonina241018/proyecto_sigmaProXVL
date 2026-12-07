#!/usr/bin/env node
// Gate de tokens CSS: falla si un var(--x) sin fallback no está definido en
// CSS ni se setea dinámicamente desde JS/HTML.
import { readdirSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CSS_DIR = join(ROOT, 'css');
const JS_DIR = join(ROOT, 'js');

function walk(dir, ext, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, ext, out);
    else if (full.endsWith(ext)) out.push(full);
  }
  return out;
}

const defined = new Set();
const dynamic = new Set();
const used = new Map();

for (const file of walk(CSS_DIR, '.css')) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/(--[A-Za-z0-9_-]+)\s*:/g)) defined.add(m[1]);
  // Solo usos sin fallback: var(--x, ...) no puede romper el render.
  for (const m of text.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)\s*\)/g)) {
    if (!used.has(m[1])) used.set(m[1], new Set());
    used.get(m[1]).add(file);
  }
}

for (const file of walk(JS_DIR, '.js')) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/setProperty\(\s*['"](--[A-Za-z0-9_-]+)['"]/g)) dynamic.add(m[1]);
  for (const m of text.matchAll(/['";](--[A-Za-z0-9_-]+)\s*:/g)) dynamic.add(m[1]);
}

const missing = [...used.keys()]
  .filter((token) => !defined.has(token) && !dynamic.has(token))
  .sort();

if (missing.length) {
  console.error('❌ Tokens CSS sin definir:');
  for (const token of missing) {
    console.error(`  ${token} → ${[...used.get(token)].join(', ')}`);
  }
  process.exit(1);
}

console.log(`✅ Tokens CSS OK (${defined.size} definidos, ${used.size} usados)`);
