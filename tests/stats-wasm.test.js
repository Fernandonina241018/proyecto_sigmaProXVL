// Integración aislada del núcleo Rust/WASM.
// Fija el ABI y la paridad con el bootstrap actual; no lo conecta al motor.
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

function cargarWasm() {
    const bytes = readFileSync(join(ROOT, 'js', 'wasm', 'stats_core.wasm'));
    return new WebAssembly.Instance(new WebAssembly.Module(bytes), {});
}

function datos(n, seed) {
    let s = seed >>> 0;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        out[i] = 50 + (s / 4294967296) * 10;
    }
    return out;
}

// Mismo resumen que calcularBootstrap() para comparar contra el motor.
function resumen(muestras, estimacion) {
    const s = Float64Array.from(muestras).sort();
    const B = s.length;
    const media = s.reduce((a, b) => a + b, 0) / B;
    const se = Math.sqrt(s.reduce((sum, v) => sum + (v - media) ** 2, 0) / (B - 1));
    return {
        se_bootstrap: se,
        sesgo: media - estimacion,
        ic: {
            inferior: s[Math.floor(B * 0.025)],
            superior: s[Math.floor(B * 0.975)],
        },
        distribucion: {
            min: s[0],
            p25: s[Math.floor(B * 0.25)],
            mediana: s[Math.floor(B * 0.5)],
            p75: s[Math.floor(B * 0.75)],
            max: s[B - 1],
        },
    };
}

vm.runInThisContext(readFileSync(join(ROOT, 'js', 'core', 'stats-wasm.js'), 'utf-8'));

let wasm;

beforeAll(() => {
    wasm = cargarWasm();
    window.StatsWasm.attach(wasm);
});

test('ABI y memoria: attach válido y exportaciones esperadas', () => {
    expect(window.StatsWasm.abiVersion).toBe(1);
    expect(typeof wasm.exports.bootstrap_mean).toBe('function');
    expect(wasm.exports.memory).toBeInstanceOf(WebAssembly.Memory);
});

test('bootstrapMean coincide con calcularBootstrap del motor', async () => {
    const values = datos(200, 7);
    const B = 500;
    const seed = 12345;

    const rust = await window.StatsWasm.bootstrapMean(values, { B, seed });
    expect(rust).toBeInstanceOf(Float64Array);
    expect(rust.length).toBe(B);

    const motor = window.__StatsCore.calcularBootstrap(values, 'media', B, 0.95, seed);
    const propio = resumen(rust, motor.estimacion);

    expect(propio.ic.inferior).toBe(motor.ic.inferior);
    expect(propio.ic.superior).toBe(motor.ic.superior);
    expect(propio.distribucion).toEqual(motor.distribucion);
    expect(propio.se_bootstrap).toBeCloseTo(motor.se_bootstrap, 12);
    expect(propio.sesgo).toBeCloseTo(motor.sesgo, 12);
});

test('misma semilla = mismo resultado; semilla distinta = resultado distinto', async () => {
    const values = datos(100, 3);
    const a = await window.StatsWasm.bootstrapMean(values, { B: 200, seed: 42 });
    const b = await window.StatsWasm.bootstrapMean(values, { B: 200, seed: 42 });
    const c = await window.StatsWasm.bootstrapMean(values, { B: 200, seed: 43 });

    expect(Array.from(a)).toEqual(Array.from(b));
    expect(Array.from(a)).not.toEqual(Array.from(c));
});

test('valida entradas antes de tocar WASM', async () => {
    await expect(window.StatsWasm.bootstrapMean([], { B: 10 })).rejects.toThrow(/10 observaciones/);
    await expect(window.StatsWasm.bootstrapMean(datos(9, 1), { B: 10 })).rejects.toThrow(/10 observaciones/);
    await expect(window.StatsWasm.bootstrapMean(datos(20, 1), { B: 1 })).rejects.toThrow(/B debe/);
    expect(() => window.StatsWasm.attach({ exports: { stats_abi_version: () => 99 } })).toThrow(/ABI/);
});

test('el motor estadístico no importa el módulo (aislamiento)', () => {
    const core = readFileSync(join(ROOT, 'js', 'core', 'indexx-stats-core.js'), 'utf-8');
    expect(core).not.toContain('StatsWasm');
});
