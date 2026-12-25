import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');
const mgr  = join(__dirname, '..', 'js', 'managers');

// Load vanilla JS modules into global scope via vm.runInThisContext
// (Functions use plain function declarations, no 'use strict', so they become globals)
vm.runInThisContext(readFileSync(join(core, 'utils.js'), 'utf-8'));
vm.runInThisContext(readFileSync(join(core, 'StatsUtils.js'), 'utf-8'));

// Catálogo: en el navegador es un `const` global; en vm hay que exponerlo.
vm.runInThisContext(readFileSync(join(core, 'estadisticosConfig.js'), 'utf-8') + '\n;globalThis.ESTADISTICOS_CONFIG = ESTADISTICOS_CONFIG;');

// StatsCore uses window.__StatsCore — polyfill for Node test environment
globalThis.window = globalThis;
vm.runInThisContext(readFileSync(join(core, 'indexx-stats-core.js'), 'utf-8'));
vm.runInThisContext(readFileSync(join(core, 'ajuste-distribuciones.js'), 'utf-8'));

vm.runInThisContext(readFileSync(join(core, 'StateManager.js'), 'utf-8'));

// EDAManager depends on estadisticosConfig (loaded in HTML head)
// Mock it minimally for testing
globalThis.getEstadisticosEDA = function() { return {}; };
globalThis.getEstadisticoConfig = function() { return null; };
globalThis.EstadisticaDescriptiva = {};
vm.runInThisContext(readFileSync(join(mgr, 'EDAManager.js'), 'utf-8'));
