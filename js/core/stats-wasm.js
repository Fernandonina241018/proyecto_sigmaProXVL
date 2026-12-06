// Puente JS ↔ Rust/WASM para el núcleo estadístico.
//
// Aislado a propósito: ningún estadístico lo llama todavía. Se carga con la
// app, pero el .wasm se descarga solo cuando alguien invoca bootstrapMean().
(function () {
    'use strict';

    const ABI_VERSION = 1;
    const DEFAULT_URL = 'js/wasm/stats_core.wasm';

    let instance = null;
    let loading = null;

    function attach(wasmInstance) {
        if (!wasmInstance || !wasmInstance.exports) {
            throw new Error('Instancia WASM inválida');
        }
        const version = wasmInstance.exports.stats_abi_version;
        if (typeof version !== 'function' || version() !== ABI_VERSION) {
            throw new Error('ABI de stats_core.wasm incompatible');
        }
        instance = wasmInstance;
        return api;
    }

    function load(url) {
        if (instance) return Promise.resolve(api);
        if (loading) return loading;

        const base = window.document.baseURI;
        const bust = window._CACHE_BUST ? '?v=' + window._CACHE_BUST : '';
        const target = new URL(url || DEFAULT_URL, base).href + bust;

        loading = fetch(target)
            .then(function (res) {
                if (!res.ok) {
                    throw new Error('No se pudo cargar ' + target + ' (' + res.status + ')');
                }
                return res.arrayBuffer();
            })
            .then(function (bytes) {
                return WebAssembly.instantiate(bytes, {});
            })
            .then(function (result) {
                return attach(result.instance);
            })
            .catch(function (err) {
                loading = null;
                throw err;
            });

        return loading;
    }

    function bootstrapMean(values, options) {
        options = options || {};
        const B = options.B == null ? 1000 : options.B;
        const seed = options.seed == null ? 12345 : options.seed;

        if (!Array.isArray(values) && !ArrayBuffer.isView(values)) {
            return Promise.reject(new TypeError('values debe ser un array o typed array'));
        }
        if (!Number.isInteger(B) || B < 2) {
            return Promise.reject(new RangeError('B debe ser un entero mayor o igual a 2'));
        }

        // Misma limpieza que calcularBootstrap(): fuera NaN/Infinity.
        const clean = [];
        for (let i = 0; i < values.length; i++) {
            const v = Number(values[i]);
            if (Number.isFinite(v)) clean.push(v);
        }
        if (clean.length < 10) {
            return Promise.reject(new RangeError('Se necesitan al menos 10 observaciones válidas'));
        }

        return (instance ? Promise.resolve(api) : load()).then(function () {
            const ex = instance.exports;
            const n = clean.length;
            const inPtr = ex.stats_alloc_f64(n);
            const outPtr = ex.stats_alloc_f64(B);
            if (!inPtr || !outPtr) {
                if (inPtr) ex.stats_free_f64(inPtr, n);
                if (outPtr) ex.stats_free_f64(outPtr, B);
                throw new Error('Sin memoria en stats_core.wasm');
            }

            try {
                // Las vistas se crean después de las dos reservas: una de ellas
                // pudo hacer crecer la memoria y desacoplar el buffer anterior.
                const input = new Float64Array(ex.memory.buffer, inPtr, n);
                for (let i = 0; i < n; i++) input[i] = clean[i];

                const rc = ex.bootstrap_mean(inPtr, n, B, (Number.isFinite(seed) ? seed : 12345) >>> 0, outPtr);
                if (rc !== 0) {
                    throw new Error('bootstrap_mean falló (código ' + rc + ')');
                }

                return new Float64Array(ex.memory.buffer, outPtr, B).slice();
            } finally {
                ex.stats_free_f64(inPtr, n);
                ex.stats_free_f64(outPtr, B);
            }
        });
    }

    const api = {
        abiVersion: ABI_VERSION,
        attach: attach,
        load: load,
        bootstrapMean: bootstrapMean,
    };

    window.StatsWasm = api;
})();
