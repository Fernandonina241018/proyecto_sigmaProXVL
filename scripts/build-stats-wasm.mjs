#!/usr/bin/env node
// Compila el núcleo Rust a wasm32 y copia el artefacto servible a js/wasm/.
// Uso: npm run wasm:build
import { spawnSync } from 'child_process';
import { copyFileSync, mkdirSync, statSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CRATE = join(ROOT, 'wasm', 'stats-core');
const ARTIFACT = join(CRATE, 'target', 'wasm32-unknown-unknown', 'release', 'stats_core.wasm');
const DEST = join(ROOT, 'js', 'wasm', 'stats_core.wasm');

const build = spawnSync(
    'cargo',
    ['build', '--release', '--target', 'wasm32-unknown-unknown'],
    { cwd: CRATE, stdio: 'inherit' }
);

if (build.error) {
    console.error('No se pudo ejecutar cargo: ' + build.error.message);
    process.exit(1);
}
if (build.status !== 0) {
    process.exit(build.status || 1);
}

mkdirSync(dirname(DEST), { recursive: true });
copyFileSync(ARTIFACT, DEST);

const bytes = statSync(DEST).size;
console.log(`✅ ${DEST} (${bytes} bytes)`);
