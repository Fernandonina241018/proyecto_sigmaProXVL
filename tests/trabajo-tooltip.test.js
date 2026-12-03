// Regresión: el tooltip de estadísticas de columna quedaba visible al
// cambiar de hoja, porque la tabla se re-renderiza y el mouseleave del th
// eliminado no siempre llega. loadPage debe ocultarlo antes de re-renderizar.
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const core = join(__dirname, '..', 'js', 'core');
const ui = readFileSync(join(core, 'indexx-ui.js'), 'utf-8');
const trabajo = readFileSync(join(core, 'indexx-trabajo.js'), 'utf-8');

describe('tooltip de columna al cambiar de hoja', () => {
  test('loadPage oculta el tooltip antes de re-renderizar', () => {
    const start = ui.indexOf('function loadPage(');
    expect(start).toBeGreaterThan(-1);
    expect(ui.slice(start, start + 400)).toContain('hideColStatsForRender()');
  });

  test('el re-render suprime el reingreso del mouse y oculta', () => {
    const start = trabajo.indexOf('function hideColStatsForRender()');
    expect(start).toBeGreaterThan(-1);
    const body = trabajo.slice(start, start + 300);
    expect(body).toContain('_colStatsSuppressUntil');
    expect(body).toMatch(/classList\.remove\(['"]visible['"]\)|hideColStats\(\)/);
  });

  test('hideColStats quita la clase visible', () => {
    const start = trabajo.indexOf('function hideColStats()');
    expect(start).toBeGreaterThan(-1);
    expect(trabajo.slice(start, start + 200)).toMatch(/classList\.remove\(['"]visible['"]\)/);
  });
});
