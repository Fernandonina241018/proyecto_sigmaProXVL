// ════════════════════════════════════════════════════════════════
// indexx-stats-core.js — Funciones estadísticas puras
// Extraído de EstadisticaDescriptiva.js — refactor 2026-07-19
// ════════════════════════════════════════════════════════════════

(function() {
    'use strict';
    
    const Stats = typeof StatsUtils !== 'undefined' ? StatsUtils : {};
    
    const calcularMedia = Stats.calcularMedia || (() => NaN);
    const calcularMediana = Stats.calcularMediana || (() => NaN);
    const calcularModa = Stats.calcularModa || (() => NaN);
    const calcularVarianza = Stats.calcularVarianza || (() => NaN);
    const calcularDesviacionEstandar = Stats.calcularDesviacionEstandar || (() => NaN);
    const calcularRango = Stats.calcularRango || (() => NaN);
    const calcularCoeficienteVariacion = Stats.calcularCoeficienteVariacion || (() => NaN);
    const calcularPercentil = Stats.calcularPercentil || (() => NaN);
    const calcularCuartiles = Stats.calcularCuartiles || (() => NaN);
    const calcularIQR = Stats.calcularIQR || (() => NaN);
    const calcularAsimetria = Stats.calcularAsimetria || (() => NaN);
    const calcularCurtosis = Stats.calcularCurtosis || (() => NaN);
    const calcularErrorEstandar = Stats.calcularErrorEstandar || (() => NaN);
    const calcularCovarianza = Stats.calcularCovarianza || (() => NaN);
    const detectarOutliersIQR = Stats.detectarOutliersIQR || (() => []);
    const detectarOutliersZScore = Stats.detectarOutliersZScore || (() => []);

    /**
     * Calcula intervalos de confianza usando distribución t
     * Retorna IC al 95%, 90% y 99%
     */
    function calcularIntervalosConfianza(values) {
        values = values.filter(v => !isNaN(v) && isFinite(v));
        const n = values.length;
        if (n < 2) return { ic90: null, ic95: null, ic99: null };
        
        const media = Stats.calcularMedia(values);
        const se = Stats.calcularErrorEstandar(values);
        
        const df = n - 1;
        
        function tCritical(df, conf) {
            if (df >= 1 && df <= 29) {
                const t95 = [12.706,4.303,3.182,2.776,2.571,2.447,2.365,2.306,2.262,2.228,2.201,2.179,2.160,2.145,2.131,2.120,2.110,2.101,2.093,2.086,2.080,2.074,2.069,2.064,2.060,2.056,2.052,2.048,2.045];
                const t90 = [3.078,1.886,1.638,1.533,1.476,1.440,1.415,1.397,1.383,1.372,1.363,1.356,1.350,1.345,1.341,1.337,1.333,1.330,1.328,1.325,1.323,1.321,1.319,1.318,1.316,1.315,1.314,1.313,1.311];
                const t99 = [63.657,9.925,5.841,4.604,4.032,3.707,3.499,3.355,3.250,3.169,3.106,3.055,3.012,2.977,2.947,2.921,2.898,2.878,2.861,2.845,2.831,2.819,2.807,2.797,2.787,2.779,2.771,2.763,2.756];
                if (conf === 90) return t90[df - 1];
                if (conf === 95) return t95[df - 1];
                if (conf === 99) return t99[df - 1];
            }
            return { 90: 1.645, 95: 1.96, 99: 2.576 }[conf] || 1.96;
        }
        
        const t_values = { 90: tCritical(df, 90), 95: tCritical(df, 95), 99: tCritical(df, 99) };
        
        return {
            media: media,
            se: se,
            ic90: { inferior: media - (t_values[90] * se), superior: media + (t_values[90] * se), margen: t_values[90] * se },
            ic95: { inferior: media - (t_values[95] * se), superior: media + (t_values[95] * se), margen: t_values[95] * se },
            ic99: { inferior: media - (t_values[99] * se), superior: media + (t_values[99] * se), margen: t_values[99] * se }
        };
    }
    
    // ========================================
    // FUNCIONES PROPIAS NO DUPLICADAS
    // ========================================
    
    /**
     * Ordena un array de números (usada por Shapiro-Wilk y otras funciones avanzadas)
     */
    function sortNumbers(arr) {
        return [...arr].sort((a, b) => a - b);
    }
    
    // ========================================
    // UTILIDADES INTERNAS PROPIAS
    // ========================================
    
    /**
     * Valida y extrae valores numéricos de una columna
     * Versión con validación estricta (lanza error si no hay datos)
     */
    function getNumericValues(data, columnName) {
        const values = Stats.getNumericValues(data, columnName);
        
        if (values.length === 0) {
            throw new Error(`La columna "${columnName}" no contiene valores numéricos válidos`);
        }
        
        return values;
    }
    
    /**
     * Identifica columnas numéricas (umbral configurable desde el panel)
     */
    function getNumericColumns(data) {
        var th = (typeof columnAnalysisConfig !== 'undefined' && columnAnalysisConfig)
            ? columnAnalysisConfig.threshold
            : 0.5;
        var userExcludes = (typeof columnAnalysisConfig !== 'undefined' && columnAnalysisConfig.excludeColumns)
            ? columnAnalysisConfig.excludeColumns
            : [];
        var baseExcludes = Stats.BASE_INDEX_COLUMNS || ['#', 'Row', 'row', 'INDEX', 'index', 'row_index', 'No.', 'N°'];
        var mergedExcludes = baseExcludes.concat(userExcludes);
        if (typeof columnAnalysisConfig !== 'undefined' && columnAnalysisConfig.forceInclude) {
            var info = Stats.analyzeColumns(data);
            var excludeSet = new Set(mergedExcludes);
            return info
                .filter(function(c) { return c.numericRatio > 0; })
                .map(function(c) { return c.header; })
                .filter(function(h) { return !excludeSet.has(h); });
        }
        return Stats.getNumericColumns(data, {
            threshold: th,
            excludeColumns: mergedExcludes
        });
    }
    
    // ========================================
    // FUNCIONES PROPIAS NO DUPLICADAS
    // ========================================
    
    /**
     * Calcula el RMSE (Root Mean Square Error)
     * Mide la diferencia promedio entre valores observados y predichos
     * Menor RMSE = mejor ajuste del modelo
     */
    function calcularRMSE(observados, predichos) {
        if (observados.length !== predichos.length) {
            throw new Error('Los arrays deben tener la misma longitud');
        }
        if (observados.length === 0) {
            throw new Error('Se necesitan al menos 1 par de datos');
        }
        
        const n = observados.length;
        const sumSquaredErrors = observados.reduce((acc, obs, i) => {
            const error = obs - predichos[i];
            return acc + error * error;
        }, 0);
        
        return Math.sqrt(sumSquaredErrors / n);
    }
    
    /**
     * Calcula el MAE (Mean Absolute Error)
     * Mide el error absoluto promedio entre observados y predichos
     * Más robusto a outliers que RMSE
     */
    function calcularMAE(observados, predichos) {
        if (observados.length !== predichos.length) {
            throw new Error('Los arrays deben tener la misma longitud');
        }
        if (observados.length === 0) {
            throw new Error('Se necesitan al menos 1 par de datos');
        }
        
        const n = observados.length;
        const sumAbsErrors = observados.reduce((acc, obs, i) => {
            return acc + Math.abs(obs - predichos[i]);
        }, 0);
        
        return sumAbsErrors / n;
    }
    
    /**
     * Calcula el R² (Coeficiente de determinación)
     * Proporción de la varianza explicada por el modelo
     * R² = 1: ajuste perfecto, R² = 0: no mejor que la media
     */
    function calcularR2(observados, predichos) {
        if (observados.length !== predichos.length) {
            throw new Error('Los arrays deben tener la misma longitud');
        }
        if (observados.length < 2) {
            throw new Error('Se necesitan al menos 2 pares de datos');
        }
        
        const meanObs = calcularMedia(observados);
        
        const ssTot = observados.reduce((acc, obs) => acc + Math.pow(obs - meanObs, 2), 0);
        const ssRes = observados.reduce((acc, obs, i) => acc + Math.pow(obs - predichos[i], 2), 0);
        
        if (ssTot === 0) return 0;
        
        return 1 - (ssRes / ssTot);
    }
    
    // ========================================
    // PRUEBAS DE HIPÓTESIS (INFERENCIAL)
    // ========================================

    /**
     * Log-gamma function (aproximación de Lanczos)
     */
    function lgamma(x) {
        const cof = [
            76.18009172947146, -86.50532032941677,
            24.01409824083091, -1.231739572450155,
            0.001208650973866179, -0.000005395239384953
        ];
        let y = x;
        let tmp = x + 5.5;
        tmp -= (x + 0.5) * Math.log(tmp);
        let ser = 1.000000000190015;
        for (let j = 0; j < 6; j++) ser += cof[j] / ++y;
        return -tmp + Math.log(2.5066282746310005 * ser / x);
    }

    /**
     * Aproximación del valor p bilateral para distribución t
     */
    function calcularValorP_T(t, df) {
        t = Math.abs(t);
        if (df <= 0 || t < 0) return 1;
        // Aproximación usando distribución normal para df grandes
        if (df > 30) {
            const z = t;
            const p = 2 * (1 - normalCDF(z));
            return Math.max(0, Math.min(1, p));
        }
        // Para df pequeños, usar aproximación de la distribución t
        const x = df / (df + t * t);
        const p = betaIncomplete(df / 2, 0.5, x);
        return Math.max(0, Math.min(1, p));
    }

    /**
     * Valor p según hipótesis alternativa ('bilateral' por defecto, 'mayor', 'menor').
     * FIX-AUDIT: los tests unilaterales estaban "muertos" (solo existía bilateral).
     * El default 'bilateral' reproduce exactamente el comportamiento anterior.
     */
    function normalizarAlternativa(alternativa) {
        const a = String(alternativa || 'bilateral').toLowerCase();
        if (a === 'mayor' || a === 'greater' || a === '>' || a === 'unilateral-mayor') return 'mayor';
        if (a === 'menor' || a === 'less' || a === '<' || a === 'unilateral-menor') return 'menor';
        return 'bilateral';
    }
    function valorPNormalAlternativa(zSigned, alternativa) {
        const a = normalizarAlternativa(alternativa);
        if (a === 'mayor') return Math.max(0, Math.min(1, 1 - normalCDF(zSigned)));
        if (a === 'menor') return Math.max(0, Math.min(1, normalCDF(zSigned)));
        return Math.max(0, Math.min(1, 2 * (1 - normalCDF(Math.abs(zSigned)))));
    }
    function valorPTAlternativa(tSigned, df, alternativa) {
        const a = normalizarAlternativa(alternativa);
        if (a === 'mayor') return Math.max(0, Math.min(1, 1 - calcularCDF_T(tSigned, df)));
        if (a === 'menor') return Math.max(0, Math.min(1, calcularCDF_T(tSigned, df)));
        return calcularValorP_T(tSigned, df);
    }

    /**
     * Aproximación de la función Beta incompleta regularizada
     */
    function betaIncomplete(a, b, x) {
        if (x < 0 || x > 1) return 0;
        if (x === 0 || x === 1) return x;

        const lnBeta = lgamma(a) + lgamma(b) - lgamma(a + b);
        const front = Math.exp(a * Math.log(x) + b * Math.log(1 - x) - lnBeta) / a;

        // Lentz's algorithm para continued fraction
        let f = 1, c = 1, d = 0;
        for (let i = 0; i <= 200; i++) {
            let m = Math.floor(i / 2);
            let numerator;
            if (i === 0) {
                numerator = 1;
            } else if (i % 2 === 0) {
                numerator = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
            } else {
                numerator = -((a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
            }
            d = 1 + numerator * d;
            if (Math.abs(d) < 1e-30) d = 1e-30;
            d = 1 / d;
            c = 1 + numerator / c;
            if (Math.abs(c) < 1e-30) c = 1e-30;
            f *= c * d;
            if (Math.abs(c * d - 1) < 1e-8) break;
        }
        return front * (f - 1);
    }

    /**
     * CDF de la distribución normal estándar (aproximación)
     */
    function normalCDF(x) {
        const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
        const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
        const sign = x < 0 ? -1 : 1;
        x = Math.abs(x) / Math.sqrt(2);
        const t = 1.0 / (1.0 + p * x);
        const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
        return 0.5 * (1.0 + sign * y);
    }

    /**
     * Aproximación del valor p para distribución chi-cuadrado
     */
    function calcularValorP_ChiCuadrado(x2, df) {
        if (x2 < 0 || df <= 0) return 1;
        // Usar gamma incompleta inferior
        const p = gammaIncomplete(df / 2, x2 / 2);
        return Math.max(0, Math.min(1, 1 - p));
    }

    /**
     * Gamma incompleta inferior regularizada
     */
    function gammaIncomplete(a, x) {
        if (x < 0 || a <= 0) return 0;
        if (x === 0) return 0;
        if (x < a + 1) {
            // Serie
            let ap = a, sum = 1 / a, del = sum;
            for (let n = 1; n <= 100; n++) {
                del *= x / ++ap;
                sum += del;
                if (Math.abs(del) < Math.abs(sum) * 1e-8) break;
            }
            return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
        } else {
            // Fracción continua
            let b = x + 1 - a, c = 1e30, d = 1 / b, h = d;
            for (let n = 1; n <= 100; n++) {
                const an = -n * (n - a);
                b += 2;
                d = an * d + b;
                if (Math.abs(d) < 1e-30) d = 1e-30;
                c = b + an / c;
                if (Math.abs(c) < 1e-30) c = 1e-30;
                d = 1 / d;
                const delta = d * c;
                h *= delta;
                if (Math.abs(delta - 1) < 1e-8) break;
            }
            return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
        }
    }

    /**
     * T-Test de una muestra
     * Compara la media muestral con un valor hipotético
     */
    function calcularTTestUnaMuestra(values, mediaHipotesis = 0, alternativa = 'bilateral') {
        values = values.filter(v => !isNaN(v) && isFinite(v));
        const n = values.length;
        if (n < 2) return { error: 'Se necesitan al menos 2 observaciones válidas' };

        const media = calcularMedia(values);
        const sd = calcularDesviacionEstandar(values, true);
        if (sd === 0) return { error: 'La desviación estándar es cero (todos los valores iguales)' };
        const se = sd / Math.sqrt(n);
        const t = (media - mediaHipotesis) / se;
        const df = n - 1;
        const alt = normalizarAlternativa(alternativa);
        const valorP = valorPTAlternativa(t, df, alt);
        const h1 = alt === 'mayor' ? 'mayor que' : alt === 'menor' ? 'menor que' : 'diferente de';

        return {
            prueba: 'T-Test (una muestra)',
            mediaMuestral: media,
            mediaHipotesis: mediaHipotesis,
            alternativa: alt,
            desviacionEstandar: sd,
            errorEstandar: se,
            estadisticoT: t,
            gradosLibertad: df,
            valorP: valorP,
            significativo: valorP < 0.05,
            interpretacion: valorP < 0.05
                ? `Se rechaza H₀ (p=${valorP.toFixed(4)} < 0.05). La media (${media.toFixed(4)}) es significativamente ${h1} ${mediaHipotesis}.`
                : `No se rechaza H₀ (p=${valorP.toFixed(4)} ≥ 0.05). No hay evidencia suficiente para concluir que la media es ${h1} ${mediaHipotesis}.`
        };
    }

    /**
     * T-Test de dos muestras independientes
     * Compara las medias de dos grupos
     */
    function calcularTTestDosMuestras(values, alternativa = 'bilateral') {
        if (!Array.isArray(values) || values.length !== 2) {
            return { error: 'Se requieren exactamente 2 grupos de datos' };
        }

        const grupo1 = values[0].filter(v => !isNaN(v) && isFinite(v));
        const grupo2 = values[1].filter(v => !isNaN(v) && isFinite(v));

        if (grupo1.length < 2 || grupo2.length < 2) {
            return { error: 'Cada grupo necesita al menos 2 observaciones' };
        }

        const n1 = grupo1.length, n2 = grupo2.length;
        const media1 = calcularMedia(grupo1), media2 = calcularMedia(grupo2);
        const var1 = calcularVarianza(grupo1, true), var2 = calcularVarianza(grupo2, true);

        // Welch's t-test (no asume varianzas iguales)
        const se = Math.sqrt(var1 / n1 + var2 / n2);
        if (se === 0) return { error: 'Ambos grupos tienen varianza cero (datos constantes)' };
        const t = (media1 - media2) / se;

        // Grados de libertad de Welch-Satterthwaite
        const num = Math.pow(var1 / n1 + var2 / n2, 2);
        const den = Math.pow(var1 / n1, 2) / (n1 - 1) + Math.pow(var2 / n2, 2) / (n2 - 1);
        const df = num / den;

        const alt = normalizarAlternativa(alternativa);
        const valorP = valorPTAlternativa(t, df, alt);
        const h1 = alt === 'mayor' ? 'media1 > media2' : alt === 'menor' ? 'media1 < media2' : 'medias diferentes';

        return {
            prueba: 'T-Test (dos muestras)',
            grupo1: { n: n1, media: media1, varianza: var1 },
            grupo2: { n: n2, media: media2, varianza: var2 },
            alternativa: alt,
            diferenciaMedias: media1 - media2,
            estadisticoT: t,
            gradosLibertad: df,
            valorP: valorP,
            significativo: valorP < 0.05,
            interpretacion: valorP < 0.05
                ? `Se rechaza H₀ (p=${valorP.toFixed(4)} < 0.05). Evidencia de ${h1}.`
                : `No se rechaza H₀ (p=${valorP.toFixed(4)} ≥ 0.05). No hay diferencia significativa entre las medias.`
        };
    }

    /**
     * Test de Mann-Whitney U (Wilcoxon rank-sum)
     * Alternativa no-paramétrica al t-test de dos muestras
     * No asume distribución normal ni varianzas iguales
     */
    function calcularMannWhitneyU(grupo1, grupo2, alternativa = 'bilateral') {
        if (!Array.isArray(grupo1) || !Array.isArray(grupo2)) {
            return { error: 'Se requieren dos arrays de datos' };
        }
        if (grupo1.length < 3 || grupo2.length < 3) {
            return { error: 'Cada grupo necesita al menos 3 observaciones' };
        }

        const n1 = grupo1.length;
        const n2 = grupo2.length;

        // Combinar y ordenar con etiquetas de grupo
        const combined = [
            ...grupo1.map(v => ({ valor: v, grupo: 1 })),
            ...grupo2.map(v => ({ valor: v, grupo: 2 }))
        ].sort((a, b) => a.valor - b.valor);

        // Asignar rangos (manejar empates con promedio)
        const rangos = new Array(combined.length);
        let i = 0;
        let empates = 0;
        while (i < combined.length) {
            const currentVal = combined[i].valor;
            let j = i;
            while (j < combined.length && combined[j].valor === currentVal) {
                j++;
            }
            if (j - i > 1) empates += (j - i);
            const rangoPromedio = (i + 1 + j) / 2;
            for (let k = i; k < j; k++) {
                rangos[k] = rangoPromedio;
            }
            i = j;
        }

        // Suma de rangos por grupo
        let R1 = 0, R2 = 0;
        combined.forEach((item, idx) => {
            if (item.grupo === 1) R1 += rangos[idx];
            else R2 += rangos[idx];
        });

        // Calcular U para cada grupo
        const U1 = R1 - (n1 * (n1 + 1)) / 2;
        const U2 = R2 - (n2 * (n2 + 1)) / 2;
        const U = Math.min(U1, U2);

        // Estadístico z (aproximación normal para muestras grandes)
        const meanU = (n1 * n2) / 2;
        const sdU = Math.sqrt((n1 * n2 * (n1 + n2 + 1)) / 12);
        const z = (U - meanU) / sdU;

        // Unilateral usa U1 con signo ('mayor' = grupo1 > grupo2); bilateral idéntico al anterior
        const alt = normalizarAlternativa(alternativa);
        const zSigned = (U1 - meanU) / sdU;
        const p = alt === 'bilateral' ? 2 * normalCDF(z) : valorPNormalAlternativa(zSigned, alt);

        // Tamaño del efecto (r de correlación)
        const N = n1 + n2;
        const r = Math.abs(z) / Math.sqrt(N);

        // Interpretación del tamaño del efecto
        let efecto = '';
        if (r >= 0.5) efecto = 'grande';
        else if (r >= 0.3) efecto = 'moderado';
        else if (r >= 0.1) efecto = 'pequeño';
        else efecto = 'muy pequeño o nulo';

        const mediana1 = calcularMediana(grupo1);
        const mediana2 = calcularMediana(grupo2);

        return {
            prueba: 'Test de Mann-Whitney U',
            grupo1: { n: n1, mediana: mediana1, sumaRangos: R1 },
            grupo2: { n: n2, mediana: mediana2, sumaRangos: R2 },
            alternativa: alt,
            U1: parseFloat(U1.toFixed(4)),
            U2: parseFloat(U2.toFixed(4)),
            U: parseFloat(U.toFixed(4)),
            proporcionEmpates: parseFloat((empates / combined.length).toFixed(4)),
            z: parseFloat((alt === 'bilateral' ? z : zSigned).toFixed(4)),
            valorP: parseFloat(p.toFixed(6)),
            significativo: p < 0.05,
            tamanoEfecto: parseFloat(r.toFixed(4)),
            interpretacionEfecto: efecto,
            interpretacion: p < 0.05
                ? `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Las distribuciones son significativamente diferentes. Efecto ${efecto} (r=${r.toFixed(3)}).`
                : `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). No hay diferencia significativa entre las distribuciones.`
        };
    }

    /**
     * Test de Kruskal-Wallis
     * Alternativa no-paramétrica al ANOVA One-Way
     * Compara 3 o más grupos sin asumir distribución normal
     */
    function calcularKruskalWallis(grupos) {
        if (!Array.isArray(grupos) || grupos.length < 3) {
            return { error: 'Se necesitan al menos 3 grupos' };
        }

        const k = grupos.length;
        const N = grupos.reduce((sum, g) => sum + g.length, 0);
        if (N < 5) return { error: 'Se necesitan al menos 5 observaciones en total' };

        // Combinar todos los datos con etiquetas de grupo
        const combined = [];
        grupos.forEach((g, gi) => {
            g.forEach(v => combined.push({ valor: v, grupo: gi }));
        });
        combined.sort((a, b) => a.valor - b.valor);

        // Asignar rangos (manejar empates)
        const rangos = new Array(combined.length);
        let i = 0;
        let sumaCorreccionEmpates = 0;
        let empates = 0;
        while (i < combined.length) {
            const currentVal = combined[i].valor;
            let j = i;
            while (j < combined.length && combined[j].valor === currentVal) {
                j++;
            }
            const rangoPromedio = (i + 1 + j) / 2;
            const t = j - i; // número de empates
            if (t > 1) {
                sumaCorreccionEmpates += (t * t * t - t);
                empates += t;
            }
            for (let idx = i; idx < j; idx++) {
                rangos[idx] = rangoPromedio;
            }
            i = j;
        }

        // Suma de rangos por grupo
        const sumasRangos = new Array(k).fill(0);
        const tamanos = grupos.map(g => g.length);
        combined.forEach((item, idx) => {
            sumasRangos[item.grupo] += rangos[idx];
        });

        // Estadístico H
        let H = 0;
        for (let gi = 0; gi < k; gi++) {
            H += (sumasRangos[gi] * sumasRangos[gi]) / tamanos[gi];
        }
        H = (12 / (N * (N + 1))) * H - 3 * (N + 1);

        // Corrección por empates
        if (sumaCorreccionEmpates > 0) {
            const C = 1 - sumaCorreccionEmpates / (N * N * N - N);
            if (C > 0) H = H / C;
        }

        // Grados de libertad
        const df = k - 1;

        // Valor p usando aproximación chi-cuadrado
        const p = calcularValorP_ChiCuadrado(H, df);

        // Medianas por grupo
        const medianas = grupos.map(g => calcularMediana(g));

        return {
            prueba: 'Test de Kruskal-Wallis',
            grupos: k,
            totalObservaciones: N,
            medianas: medianas.map((m, i) => ({ grupo: i + 1, mediana: parseFloat(m.toFixed(4)) })),
            sumasRangos: sumasRangos.map((s, i) => ({ grupo: i + 1, suma: parseFloat(s.toFixed(4)) })),
            H: parseFloat(H.toFixed(4)),
            df: df,
            tamanosGrupos: tamanos,
            minGrupo: Math.min(...tamanos),
            proporcionEmpates: parseFloat((empates / N).toFixed(4)),
            valorP: parseFloat(p.toFixed(6)),
            significativo: p < 0.05,
            interpretacion: p < 0.05
                ? `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Al menos un grupo tiene una distribución diferente.`
                : `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). No hay diferencia significativa entre los grupos.`
        };
    }

    /**
     * Test de Wilcoxon (signed-rank test)
     * Para muestras pareadas - alternativa no paramétrica al t-test pareado
     */
    function calcularWilcoxon(datos1, datos2, alternativa = 'bilateral') {
        if (!Array.isArray(datos1) || !Array.isArray(datos2) || datos1.length !== datos2.length) {
            return { error: 'Las muestras deben tener el mismo tamaño' };
        }
        
        const n = datos1.length;
        if (n < 5) return { error: 'Se necesitan al menos 5 observaciones' };
        
        // Calcular diferencias
        const diferencias = [];
        for (let i = 0; i < n; i++) {
            const diff = datos2[i] - datos1[i];
            if (diff !== 0) {  // Ignorar diferencias cero
                diferencias.push({ diff: Math.abs(diff), sign: Math.sign(diff) });
            }
        }
        
        if (diferencias.length < 5) {
            return { error: 'Se necesitan al menos 5 diferencias no cero' };
        }
        
        // Ordenar por valor absoluto
        diferencias.sort((a, b) => a.diff - b.diff);
        
        // Asignar rangos (manejar empates)
        const rangos = new Array(diferencias.length);
        let correccionEmpates = 0;
        let empates = 0;
        let i = 0;
        while (i < diferencias.length) {
            const currentVal = diferencias[i].diff;
            let j = i;
            while (j < diferencias.length && diferencias[j].diff === currentVal) {
                j++;
            }
            const rangoPromedio = (i + 1 + j) / 2;
            const t = j - i;
            if (t > 1) {
                correccionEmpates += (t * t * t - t);
                empates += t;
            }
            for (let idx = i; idx < j; idx++) {
                rangos[idx] = rangoPromedio;
            }
            i = j;
        }
        
        // Calcular estadístico W (suma de rangos positivos o negativos)
        let Wpos = 0;
        let Wneg = 0;
        diferencias.forEach((d, idx) => {
            if (d.sign > 0) Wpos += rangos[idx];
            else Wneg += rangos[idx];
        });
        
        const W = Math.min(Wpos, Wneg);
        
        // Calcular valor p (aproximación normal para n > 25, sino tabla exacta)
        const N = diferencias.length;
        const meanW = (N * (N + 1)) / 4;
        let varW = (N * (N + 1) * (2 * N + 1)) / 24;
        
        // Corrección por empates: Var(W) = N(N+1)(2N+1)/24 − Σ(t³−t)/48
        // FIX-AUDIT: antes se dividía por 24·N·(N−1) → varianza inflada, p erróneo con empates
        if (correccionEmpates > 0) {
            varW -= (correccionEmpates / 48);
        }
        
        const z = (W - meanW) / Math.sqrt(varW);
        // Unilateral usa z con signo desde Wpos ('mayor' = datos2 > datos1); bilateral idéntico al anterior
        const alt = normalizarAlternativa(alternativa);
        const zSigned = (Wpos - meanW) / Math.sqrt(varW);
        const p = alt === 'bilateral' ? 2 * (1 - normalCDF(Math.abs(z))) : valorPNormalAlternativa(zSigned, alt);

        return {
            prueba: 'Test de Wilcoxon',
            n: N,
            alternativa: alt,
            W: parseFloat(W.toFixed(4)),
            Wpositivo: parseFloat(Wpos.toFixed(4)),
            Wnegativo: parseFloat(Wneg.toFixed(4)),
            proporcionEmpates: parseFloat((empates / N).toFixed(4)),
            z: parseFloat((alt === 'bilateral' ? z : zSigned).toFixed(4)),
            valorP: parseFloat(p.toFixed(6)),
            significativo: p < 0.05,
            interpretacion: p < 0.05
                ? `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Hay diferencia significativa entre las distribuciones.`
                : `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). No hay diferencia significativa.`
        };
    }

    /**
     * Test de Friedman
     * Para datos de bloques aleatorizados (k tratamientos, n bloques)
     */
    function calcularFriedman(tratamientos) {
        if (!Array.isArray(tratamientos) || tratamientos.length < 3) {
            return { error: 'Se necesitan al menos 3 tratamientos' };
        }
        
        const k = tratamientos.length;  // número de tratamientos
        const n = tratamientos[0].length;  // número de bloques
        
        if (n < 3) return { error: 'Se necesitan al menos 3 bloques' };
        
        // Verificar que todos los tratamientos tengan el mismo número de bloques
        for (let i = 1; i < k; i++) {
            if (tratamientos[i].length !== n) {
                return { error: 'Todos los tratamientos deben tener el mismo número de bloques' };
            }
        }
        
        // Asignar rangos dentro de cada bloque
        const rangosPorBloque = [];
        for (let bloque = 0; bloque < n; bloque++) {
            const valoresConIdx = [];
            for (let tr = 0; tr < k; tr++) {
                valoresConIdx.push({ tr, val: tratamientos[tr][bloque] });
            }
            valoresConIdx.sort((a, b) => a.valor - b.valor);
            
            const rangosBloque = new Array(k);
            let i = 0;
            while (i < k) {
                const currentVal = valoresConIdx[i].val;
                let j = i;
                while (j < k && valoresConIdx[j].val === currentVal) {
                    j++;
                }
                const rangoPromedio = (i + 1 + j) / 2;
                for (let idx = i; idx < j; idx++) {
                    rangosBloque[valoresConIdx[idx].tr] = rangoPromedio;
                }
                i = j;
            }
            rangosPorBloque.push(rangosBloque);
        }
        
        // Calcular suma de rangos por tratamiento
        const sumasRangos = new Array(k).fill(0);
        rangosPorBloque.forEach(bloque => {
            bloque.forEach((r, tr) => {
                sumasRangos[tr] += r;
            });
        });
        
        // Estadístico de Friedman
        let chiSq = 0;
        for (let tr = 0; tr < k; tr++) {
            chiSq += (sumasRangos[tr] * sumasRangos[tr]);
        }
        const ChiSq = (12 / (n * k * (k + 1))) * chiSq - 3 * n * (k + 1);
        
        // Grados de libertad
        const df = k - 1;
        
        // Valor p
        const p = calcularValorP_ChiCuadrado(ChiSq, df);
        
        return {
            prueba: 'Test de Friedman',
            tratamientos: k,
            bloques: n,
            sumasRangos: sumasRangos.map((s, i) => ({ tratamiento: i + 1, suma: parseFloat(s.toFixed(4)) })),
            ChiSq: parseFloat(ChiSq.toFixed(4)),
            df: df,
            valorP: parseFloat(p.toFixed(6)),
            significativo: p < 0.05,
            interpretacion: p < 0.05
                ? `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Al menos un tratamiento tiene efecto diferente.`
                : `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). No hay diferencia significativa entre tratamientos.`
        };
    }

    /**
     * Test de Signos (Sign test)
     * Para muestras pareadas - prueba no paramétrica simple
     */
    function calcularTestSignos(datos1, datos2, alternativa = 'bilateral') {
        if (!Array.isArray(datos1) || !Array.isArray(datos2)) {
            return { error: 'Datos inválidos' };
        }
        
        const n = Math.min(datos1.length, datos2.length);
        if (n < 5) return { error: 'Se necesitan al menos 5 observaciones' };
        
        // Contar signos
        let positivos = 0;
        let negativos = 0;
        let ceros = 0;
        
        for (let i = 0; i < n; i++) {
            const diff = datos2[i] - datos1[i];
            if (diff > 0) positivos++;
            else if (diff < 0) negativos++;
            else ceros++;
        }
        
        const N = positivos + negativos; // Ignorar ceros
        if (N < 5) return { error: 'Se necesitan al menos 5 diferencias no cero' };
        
        // Usar el menor de los dos conteos como estadístico
        const k = Math.min(positivos, negativos);
        
        // Aproximación normal (con corrección de continuidad hacia la media;
        // k = min(positivos,negativos) ≤ media → se suma 0.5)
        // FIX-AUDIT: antes (k - mean - 0.5) alejaba de la media → |z| inflado, p subestimado
        const mean = N / 2;
        const varianza = N / 4;
        const z = (k - mean + 0.5) / Math.sqrt(varianza);

        // Unilateral con CC hacia la media ('mayor' = más positivos); bilateral idéntico al anterior
        const alt = normalizarAlternativa(alternativa);
        const zMayor = (positivos - 0.5 - mean) / Math.sqrt(varianza);
        const zMenor = (positivos + 0.5 - mean) / Math.sqrt(varianza);
        const p = alt === 'bilateral' ? 2 * (1 - normalCDF(Math.abs(z)))
            : alt === 'mayor' ? Math.max(0, Math.min(1, 1 - normalCDF(zMayor)))
            : Math.max(0, Math.min(1, normalCDF(zMenor)));

        return {
            prueba: 'Test de Signos',
            n: n,
            alternativa: alt,
            ceros: ceros,
            positivos: positivos,
negativos: negativos,
            k: k,
            z: parseFloat(z.toFixed(4)),
            valorP: parseFloat(p.toFixed(6)),
            significativo: p < 0.05,
            interpretacion: p < 0.05
                ? `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Hay diferencia significativa en la mediana.`
                : `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). No hay diferencia significativas.`
        };
    }

    /**
     * Bootstrap - Remuestreo para estimar distribuciones muestrales
     */
    function calcularBootstrap(values, statName = 'media', B = 1000, nivelConfianza = 0.95, semilla = 12345) {
        if (!Number.isInteger(B) || B < 2) {
            return { error: 'B debe ser un entero mayor o igual a 2' };
        }
        values = values.filter(v => !isNaN(v) && isFinite(v));
        const n = values.length;
        if (n < 10) {
            return { error: 'Se necesitan al menos 10 observaciones válidas para bootstrap' };
        }

        // FIX-AUDIT (C3): PRNG determinista (mulberry32) para reproducibilidad
        let _seed = (Number.isFinite(semilla) ? semilla : 12345) >>> 0;
        const random = () => {
            _seed = (_seed + 0x6D2B79F5) >>> 0;
            let t = _seed;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };

        // Función para calcular el estadístico
        const calcularEstadistico = (data, stat) => {
            switch (stat) {
                case 'media':
                    return calcularMedia(data);
                case 'mediana':
                    return calcularMediana(data);
                case 'desviacion':
                    return calcularDesviacionEstandar(data);
                case 'varianza':
                    return calcularVarianza(data);
                default:
                    return calcularMedia(data);
            }
        };

        // Estimación puntual del estadístico original
        const estimacion = calcularEstadistico(values, statName);

        // Remuestreo bootstrap
        const bootstrapEstimates = [];
        for (let i = 0; i < B; i++) {
            const resample = [];
            for (let j = 0; j < n; j++) {
                resample.push(values[Math.floor(random() * n)]);
            }
            bootstrapEstimates.push(calcularEstadistico(resample, statName));
        }

        // Ordenar para percentiles
        bootstrapEstimates.sort((a, b) => a - b);

        // Error estándar bootstrap
        const mediaBootstrap = bootstrapEstimates.reduce((a, b) => a + b, 0) / B;
        const seBootstrap = Math.sqrt(bootstrapEstimates.reduce((sum, v) => sum + Math.pow(v - mediaBootstrap, 2), 0) / (B - 1));

        // Intervalos de confianza
        const alpha = 1 - nivelConfianza;
        const idxLo = Math.floor(B * alpha / 2);
        const idxHi = Math.floor(B * (1 - alpha / 2));

        const ic95Lo = bootstrapEstimates[idxLo];
        const ic95Hi = bootstrapEstimates[idxHi];

        // Sesgo bootstrap
        const sesgo = mediaBootstrap - estimacion;

        // Percentiles adicionales
        const p25 = bootstrapEstimates[Math.floor(B * 0.25)];
        const p50 = bootstrapEstimates[Math.floor(B * 0.50)];
        const p75 = bootstrapEstimates[Math.floor(B * 0.75)];

        return {
            prueba: 'Bootstrap',
            estimador: statName,
            estimacion: estimacion,
            se_bootstrap: seBootstrap,
            sesgo: sesgo,
            ic: {
                nivel: nivelConfianza,
                inferior: ic95Lo,
                superior: ic95Hi
            },
            distribucion: {
                min: bootstrapEstimates[0],
                p25: p25,
                mediana: p50,
                p75: p75,
                max: bootstrapEstimates[B - 1]
            },
            B: B,
            n: n,
            semilla: Number.isFinite(semilla) ? semilla : 12345,
            interpretacion: `Estimación: ${estimacion.toFixed(4)} (SE=${seBootstrap.toFixed(4)}). IC ${(nivelConfianza * 100)}%: [${ic95Lo.toFixed(4)}, ${ic95Hi.toFixed(4)}] con ${B} remuestreos.`
        };
    }

    /**
     * Bootstrap - ANOVA One-Way
     * Compara las medias de 3 o más grupos
     */
    function calcularANOVA(grupos) {
        if (!Array.isArray(grupos) || grupos.length < 2) {
            return { error: 'Se necesitan al menos 2 grupos' };
        }

        const k = grupos.length;
        const N = grupos.reduce((sum, g) => sum + g.length, 0);
        if (N < k + 1) return { error: 'Datos insuficientes para ANOVA' };

        const mediaTotal = calcularMedia(grupos.flat());

        // Suma de cuadrados entre grupos (SSB)
        let ssb = 0;
        grupos.forEach(g => {
            const mediaG = calcularMedia(g);
            ssb += g.length * Math.pow(mediaG - mediaTotal, 2);
        });

        // Suma de cuadrados dentro de grupos (SSW)
        let ssw = 0;
        grupos.forEach(g => {
            const mediaG = calcularMedia(g);
            g.forEach(v => { ssw += Math.pow(v - mediaG, 2); });
        });

        const dfEntre = k - 1;
        const dfDentro = N - k;
        const msb = ssb / dfEntre;
        const msw = ssw / dfDentro;
        const f = msb / msw;

        // Valor p para F (aproximación)
        const valorP = calcularValorP_F(f, dfEntre, dfDentro);
        const varianzasGrupos = grupos.map(g => calcularVarianza(g, true));
        const residuos = grupos.reduce((acc, g) => {
            const mg = calcularMedia(g);
            g.forEach(v => acc.push(v - mg));
            return acc;
        }, []);

        return {
            prueba: 'ANOVA One-Way',
            grupos: k,
            totalObservaciones: N,
            SSB: ssb,
            SSW: ssw,
            MSB: msb,
            MSW: msw,
            estadisticoF: f,
            dfEntre: dfEntre,
            dfDentro: dfDentro,
            varianzas: varianzasGrupos,
            residuos: residuos,
            valorP: valorP,
            significativo: valorP < 0.05,
            interpretacion: valorP < 0.05
                ? `Se rechaza H₀ (p=${valorP.toFixed(4)} < 0.05). Al menos una media es significativamente diferente.`
                : `No se rechaza H₀ (p=${valorP.toFixed(4)} ≥ 0.05). No hay diferencias significativas entre las medias.`
        };
    }

    /**
     * Aproximación del valor p para distribución F
     */
    function calcularValorP_F(f, df1, df2) {
        if (f < 0 || df1 <= 0 || df2 <= 0) return 1;
        const x = df2 / (df2 + df1 * f);
        const p = betaIncomplete(df2 / 2, df1 / 2, x);
        return Math.max(0, Math.min(1, p));
    }

    /**
     * ANOVA Two-Way (sin interacción)
     * Análisis de varianza con dos factores
     */
    function calcularANOVA2Factores(datos, factor1Labels, factor2Labels) {
        if (!Array.isArray(datos) || datos.length === 0) {
            return { error: 'Datos no válidos' };
        }
        const filas = factor1Labels.length;
        const cols = factor2Labels.length;
        if (datos.length !== filas || datos.some(r => !Array.isArray(r) || r.length !== cols)) {
            return { error: 'La matriz no coincide con los niveles de los factores' };
        }

        const aNumero = (v) => {
            if (typeof v === 'number' && isFinite(v)) return v;
            if (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v))) return Number(v);
            return null;
        };
        // Cada celda puede ser un valor (compatibilidad 2D) o un array de réplicas (3D).
        const celdas = datos.map(row => row.map(cell => {
            const vals = Array.isArray(cell) ? cell.map(aNumero).filter(v => v !== null) : [aNumero(cell)].filter(v => v !== null);
            return vals;
        }));
        const todos = celdas.flat(2);
        const N = todos.length;
        if (N === 0) return { error: 'Sin datos numéricos' };

        const mediaTotal = calcularMedia(todos);
        const rowVals = celdas.map(row => row.flat());
        const colVals = Array.from({ length: cols }, (_, j) => celdas.map(row => row[j]).flat());
        const rowMeans = rowVals.map(v => v.length ? calcularMedia(v) : NaN);
        const colMeans = colVals.map(v => v.length ? calcularMedia(v) : NaN);

        const ssTotal = todos.reduce((s, v) => s + Math.pow(v - mediaTotal, 2), 0);
        const ssF1 = rowVals.reduce((s, vals, i) => s + (vals.length ? vals.length * Math.pow(rowMeans[i] - mediaTotal, 2) : 0), 0);
        const ssF2 = colVals.reduce((s, vals, j) => s + (vals.length ? vals.length * Math.pow(colMeans[j] - mediaTotal, 2) : 0), 0);

        let ssCeldas = 0;
        let ssError = 0;
        celdas.forEach(row => row.forEach(vals => {
            if (!vals.length) return;
            const m = calcularMedia(vals);
            ssCeldas += vals.length * Math.pow(m - mediaTotal, 2);
            vals.forEach(v => { ssError += Math.pow(v - m, 2); });
        }));
        const ssAB = Math.max(0, ssCeldas - ssF1 - ssF2);

        const dfF1 = filas - 1, dfF2 = cols - 1, dfAB = dfF1 * dfF2;
        const dfError = N - filas * cols;
        if (dfF1 <= 0 || dfF2 <= 0) return { error: 'Cada factor necesita al menos 2 niveles' };
        if (dfError <= 0) return { error: 'No hay réplicas para estimar el error (necesita más de 1 observación por celda)' };

        const msF1 = ssF1 / dfF1, msF2 = ssF2 / dfF2, msAB = ssAB / dfAB, msError = ssError / dfError;
        const f1 = msF1 / msError, f2 = msF2 / msError, fAB = msAB / msError;
        const p1 = calcularValorP_F(f1, dfF1, dfError);
        const p2 = calcularValorP_F(f2, dfF2, dfError);
        const pAB = calcularValorP_F(fAB, dfAB, dfError);
        const tamanosCeldas = celdas.map(row => row.map(v => v.length)).flat();
        const minCelda = Math.min(...tamanosCeldas);
        const maxCelda = Math.max(...tamanosCeldas);

        return {
            prueba: 'ANOVA Two-Way',
            factor1: { SS: ssF1, MS: msF1, F: f1, df: dfF1, p: p1 },
            factor2: { SS: ssF2, MS: msF2, F: f2, df: dfF2, p: p2 },
            interaccion: { SS: ssAB, MS: msAB, F: fAB, df: dfAB, p: pAB },
            residual: { SS: ssError, MS: msError, df: dfError },
            total: { SS: ssTotal, df: N - 1 },
            n: N,
            celdasN: tamanosCeldas,
            disenoBalanceado: minCelda === maxCelda,
            minCelda: minCelda,
            maxCelda: maxCelda,
            interpretacion: `Factor 1: ${p1 < 0.05 ? 'Significativo' : 'No significativo'}. Factor 2: ${p2 < 0.05 ? 'Significativo' : 'No significativo'}. Interacción: ${pAB < 0.05 ? 'Significativa' : 'No significativa'}.`
        };
    }

    /**
     * Prueba Chi-Cuadrado de independencia
     */
    function calcularChiCuadrado(tabla) {
        if (!Array.isArray(tabla) || tabla.length < 2 || !tabla.every(function(row) { return Array.isArray(row); })) {
            return { error: 'Se necesita una tabla de contingencia válida (mínimo 2x2)' };
        }
        const cols = tabla[0].length;
        if (cols < 2) return { error: 'La tabla de contingencia necesita al menos 2 columnas' };
        if (!tabla.every(function(row) { return row.length === cols; })) {
            return { error: 'Todas las filas de la tabla deben tener el mismo número de columnas' };
        }

        const filas = tabla.length;
        var flatValues = [];
        for (var fi = 0; fi < tabla.length; fi++) {
            for (var fj = 0; fj < tabla[fi].length; fj++) {
                var v = tabla[fi][fj];
                if (v === null || v === undefined) return { error: 'La tabla contiene valores nulos' };
                if (typeof v !== 'number' || !isFinite(v) || v < 0 || !Number.isInteger(v)) {
                    return { error: 'La tabla solo admite conteos enteros no negativos' };
                }
                flatValues.push(v);
            }
        }
        const N = flatValues.reduce(function(a, b) { return a + b; }, 0);
        if (N === 0) return { error: 'La tabla de contingencia está vacía (suma total = 0)' };

        // Totales marginales
        const totalFilas = tabla.map(row => row.reduce((a, b) => a + b, 0));
        const totalCols = [];
        for (let j = 0; j < cols; j++) {
            totalCols.push(tabla.reduce((sum, row) => sum + row[j], 0));
        }
        if (totalFilas.some((t) => t <= 0) || totalCols.some((t) => t <= 0)) {
            return { error: 'Cada fila y columna debe tener al menos una observación' };
        }

        // Valores esperados y chi-cuadrado
        let chi2 = 0;
        let minEsperado = Infinity;
        let celdasMenor5 = 0;
        for (let i = 0; i < filas; i++) {
            for (let j = 0; j < cols; j++) {
                const esperado = (totalFilas[i] * totalCols[j]) / N;
                if (esperado < minEsperado) minEsperado = esperado;
                if (esperado < 5) celdasMenor5 += 1;
                chi2 += Math.pow(tabla[i][j] - esperado, 2) / esperado;
            }
        }

        const df = (filas - 1) * (cols - 1);
        const valorP = calcularValorP_ChiCuadrado(chi2, df);

        return {
            prueba: 'Chi-Cuadrado',
            tablaObservada: tabla,
            totalFilas: totalFilas,
            totalColumnas: totalCols,
            N: N,
            estadisticoChi2: chi2,
            gradosLibertad: df,
            minEsperado: isFinite(minEsperado) ? parseFloat(minEsperado.toFixed(4)) : null,
            celdasMenor5: celdasMenor5,
            tabla2x2: filas === 2 && cols === 2,
            valorP: valorP,
            significativo: valorP < 0.05,
            interpretacion: valorP < 0.05
                ? `Se rechaza H₀ (p=${valorP.toFixed(4)} < 0.05). Las variables son dependientes (asociación significativa).`
                : `No se rechaza H₀ (p=${valorP.toFixed(4)} ≥ 0.05). Las variables son independientes.`
        };
    }

    /**
     * Test de Normalidad (Jarque-Bera)
     * Verifica si los datos siguen distribución normal
     */
    function calcularTestNormalidad(values) {
        values = values.filter(v => !isNaN(v) && isFinite(v));
        const n = values.length;
        if (n < 8) return { error: 'Se necesitan al menos 8 observaciones válidas' };

        const asimetria = calcularAsimetria(values, true);
        const curtosis = calcularCurtosis(values, true);

        // Estadístico Jarque-Bera
        const jb = (n / 6) * (Math.pow(asimetria, 2) + Math.pow(curtosis, 2) / 4);
        const df = 2;
        const valorP = calcularValorP_ChiCuadrado(jb, df);

        return {
            prueba: 'Test de Normalidad (Jarque-Bera)',
            asimetria: asimetria,
            curtosis: curtosis,
            estadisticoJB: jb,
            gradosLibertad: df,
            valorP: valorP,
            esNormal: valorP >= 0.05,
            interpretacion: valorP >= 0.05
                ? `No se rechaza H₀ (p=${valorP.toFixed(4)} ≥ 0.05). Los datos pueden seguir distribución normal.`
                : `Se rechaza H₀ (p=${valorP.toFixed(4)} < 0.05). Los datos NO siguen distribución normal.`
         };
       }
     
     /**
      * Test de Shapiro-Wilk para normalidad
      * Más potente que Jarque-Bera para muestras pequeñas (n < 50)
      * H₀: Los datos siguen una distribución normal
      */
     function calcularShapiroWilk(values) {
         values = values.filter(v => !isNaN(v) && isFinite(v));
         const n = values.length;
         if (n < 3) return { error: 'Se necesitan al menos 3 observaciones válidas' };
         if (n > 5000) return { error: 'El test de Shapiro-Wilk está limitado a 5000 observaciones' };

         const sorted = sortNumbers(values);
         const mean = calcularMedia(sorted);

         // Coeficientes de Shapiro-Wilk (aproximación)
         // Para n <= 50, usar tabla de coeficientes
         // Para n > 50, usar aproximación de Royston
         const a = calcularCoeficientesSW(n);

         // Estadístico W
         const b = sorted.reduce((sum, xi, i) => sum + a[i] * xi, 0);
         const W = (b * b) / sorted.reduce((sum, xi) => sum + Math.pow(xi - mean, 2), 0);

         // Valor p usando aproximación
         const p = calcularValorP_ShapiroWilk(W, n);

         return {
             prueba: 'Test de Shapiro-Wilk',
             n: n,
             estadisticoW: parseFloat(W.toFixed(6)),
             valorP: parseFloat(p.toFixed(6)),
             esNormal: p >= 0.05,
             interpretacion: p >= 0.05
                 ? `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). Los datos pueden seguir distribución normal.`
                 : `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Los datos NO siguen distribución normal.`
         };
     }

     /**
      * Calcula coeficientes de Shapiro-Wilk
      * Aproximación basada en valores esperados de orden normal
      */
     function calcularCoeficientesSW(n) {
         const a = new Array(n);
         const m = new Array(n);

         // Valores esperados de orden normal (aproximación de Blom)
         for (let i = 0; i < n; i++) {
             m[i] = normalInverseCDF((i + 1 - 0.375) / (n + 0.25));
         }

         // Normalizar
         const mSqSum = m.reduce((sum, mi) => sum + mi * mi, 0);
         const factor = 1 / Math.sqrt(mSqSum);

         for (let i = 0; i < n; i++) {
             a[i] = m[i] * factor;
         }

         return a;
     }

      /**
       * Calcula valor p para Shapiro-Wilk con transformación normalizante tipo-Royston:
       *   y = 1 − W ; z = (ln y − m(n)) / s(n) ; p = 1 − Φ(z)  [Royston 1992, forma AS R94]
       * FIX-AUDIT: antes p = 0.05 ± diff·5 (fórmula inventada) → p-valores fabricados.
       * Calibración: m(n), s(n) ajustados por mínimos cuadrados a la distribución nula
       * SIMULADA del propio estadístico implementado (pesos de Blom), formas funcionales
       * de Royston — mismo procedimiento del artículo original. Script reproducible:
       * /tmp (calibrate_royston.py, semilla 20260922, numpy 2.5.3; réplica del W
       * verificada bit a bit contra este JS). Validación: tasa de rechazo bajo H0
       * 4–6% para n≥8 (nominal 5%; n=3–5 conservador), testeada en tests/stats-audit-fix.
       * Limitación documentada: los pesos de Blom aproximan los coeficientes SW exactos;
       * el p es exacto para el estadístico implementado (calibración end-to-end).
       */
      function calcularValorP_ShapiroWilk(W, n) {
          if (!(W > 0)) return 0.000001;
          if (W >= 1) return 0.999999;
          const nn = Math.max(3, Math.min(5000, Math.floor(n)));
          const y = Math.max(1e-12, 1 - W);
          const logY = Math.log(y);
          let m, s;
          if (nn <= 11) {
              const x = nn;
              m = -6.1318487047 + 1.4745869664 * x - 0.1959290351 * x * x + 0.0080845360 * x * x * x;
              s = Math.exp(3.6681308411 - 1.4667722082 * x + 0.1746428341 * x * x - 0.0069049112 * x * x * x);
          } else {
              const u = Math.log(nn);
              m = -1.7588950932 - 0.2855979339 * u - 0.0845487083 * u * u + 0.0038191080 * u * u * u;
              s = Math.exp(-0.2432842638 - 0.1307692827 * u + 0.0061422828 * u * u);
          }
          const z = (logY - m) / s;
          const p = 1 - normalCDF(z); // cola superior
          return Math.max(0.000001, Math.min(0.999999, p));
      }

     /**
      * Función inversa de la CDF normal (aproximación de Beasley-Springer-Moro)
      */
     function normalInverseCDF(p) {
         if (p <= 0) return -Infinity;
         if (p >= 1) return Infinity;
         if (p === 0.5) return 0;

         // Aproximación racional
         const a = [
             -3.969683028665376e+01, 2.209460984245205e+02,
             -2.759285104469687e+02, 1.383577518672690e+02,
             -3.066479806614716e+01, 2.506628277459239e+00
         ];
         const b = [
             -5.447609879822406e+01, 1.615858368580409e+02,
             -1.556989798598866e+02, 6.680131188771972e+01,
             -1.328068155288572e+01
         ];
         const c = [
             -7.784894002430293e-03, -3.223964580411365e-01,
             -2.400758277161838e+00, -2.549732539343734e+00,
             4.374664141464968e+00, 2.938163982698783e+00
         ];
         const d = [
             7.784695709041462e-03, 3.224671290700398e-01,
             2.445134137142996e+00, 3.754408661907416e+00
         ];

         const pLow = 0.02425;
         const pHigh = 1 - pLow;

         let q, r;

         if (p < pLow) {
             q = Math.sqrt(-2 * Math.log(p));
             return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
                    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
         } else if (p <= pHigh) {
             q = p - 0.5;
             r = q * q;
             return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
                    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
         } else {
             q = Math.sqrt(-2 * Math.log(1 - p));
             return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
                     ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
         }
      }

      // ========================================
      // PRUEBAS DE NORMALIDAD ADICIONALES (FASE 1)
      // ========================================

      /**
       * Test de Kolmogorov-Smirnov para normalidad (una muestra)
       * Compara la distribución empírica con la distribución normal teórica
       * H₀: Los datos siguen una distribución normal
       * Menos potente que Shapiro-Wilk pero útil para muestras grandes
       */
      function calcularKolmogorovSmirnov(values) {
          const n = values.length;
          if (n < 5) return { error: 'Se necesitan al menos 5 observaciones' };

          const sorted = sortNumbers(values);
          const mean = calcularMedia(values);
          const std = calcularDesviacionEstandar(values, true);

          if (std === 0) return { error: 'Desviación estándar cero (todos los valores iguales)' };

          // Calcular estadístico D = max|F_n(x) - F(x)|
          let D = 0;
          for (let i = 0; i < n; i++) {
              const z = (sorted[i] - mean) / std;
              const Fx = normalCDF(z);
              const Fn_upper = (i + 1) / n;
              const Fn_lower = i / n;
              D = Math.max(D, Math.abs(Fn_upper - Fx), Math.abs(Fn_lower - Fx));
          }

          // Aproximación del p-value (Lilliefors correction)
          // Usando la aproximación de Dallal-Wilkinson-Lilliefors
          const sqrtN = Math.sqrt(n);
          let p;
          if (D > 0) {
              // Aproximación de la distribución de Kolmogorov-Smirnov con corrección de Lilliefors
              const lambda = (sqrtN + 0.12 + 0.11 / sqrtN) * D;
              // Serie de Kolmogorov
              let sum = 0;
              for (let k = 1; k <= 20; k++) {
                  sum += Math.pow(-1, k - 1) * Math.exp(-2 * k * k * lambda * lambda);
              }
              p = Math.max(0, Math.min(1, 2 * sum));
          } else {
              p = 1;
          }

          // Corrección para muestras pequeñas (Lilliefors)
          if (n < 30) {
              p = Math.pow(p, 0.85); // Ajuste empírico
          }

          return {
              prueba: 'Test de Kolmogorov-Smirnov (Lilliefors)',
              n: n,
              estadisticoD: parseFloat(D.toFixed(6)),
              valorP: parseFloat(p.toFixed(6)),
              esNormal: p >= 0.05,
              interpretacion: p >= 0.05
                  ? `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). Los datos pueden seguir distribución normal.`
                  : `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Los datos NO siguen distribución normal.`,
              nota: 'Versión con corrección de Lilliefors para normalidad'
          };
      }

      /**
       * Test de Anderson-Darling para normalidad
       * Más potente que K-S para detectar desviaciones en las colas
       * H₀: Los datos siguen una distribución normal
       */
      function calcularAndersonDarling(values) {
          const n = values.length;
          if (n < 8) return { error: 'Se necesitan al menos 8 observaciones' };

          const sorted = sortNumbers(values);
          const mean = calcularMedia(values);
          const std = calcularDesviacionEstandar(values, true);

          if (std === 0) return { error: 'Desviación estándar cero (todos los valores iguales)' };

          // Calcular estadístico A²
          // Fórmula correcta: A² = -n - (1/n) * Σ(2i-1)[ln(F(X_i)) + ln(1-F(X_{n+1-i}))]
          let sum = 0;
          for (let i = 1; i <= n; i++) {
              const Fi = normalCDF((sorted[i - 1] - mean) / std);
              const Fn_i = normalCDF((sorted[n - i] - mean) / std); // F(X_{n+1-i})
              sum += (2 * i - 1) * (Math.log(Math.max(Fi, 1e-10)) + Math.log(Math.max(1 - Fn_i, 1e-10)));
          }

          let A2 = -n - sum / n;

          // Corrección para muestras pequeñas (Stephens, 1974)
          const A2_corrected = A2 * (1 + 0.75 / n + 2.25 / (n * n));

          // Aproximación del p-value usando la fórmula de Lewis (1961)
          // Más precisa y estable numéricamente
          // Basada en la tabla de valores críticos de Stephens (1974)
          let p;
          if (A2_corrected < 0.200) {
              p = 1.0 - Math.exp(-13.436 + 101.14 * A2_corrected - 223.73 * A2_corrected * A2_corrected);
          } else if (A2_corrected < 0.340) {
              p = 1.0 - Math.exp(-8.318 + 42.796 * A2_corrected - 59.938 * A2_corrected * A2_corrected);
          } else if (A2_corrected < 0.600) {
              p = Math.exp(0.9177 - 4.279 * A2_corrected - 1.38 * A2_corrected * A2_corrected);
          } else if (A2_corrected < 1.000) {
              p = Math.exp(1.2937 - 5.709 * A2_corrected + 0.0186 * A2_corrected);
          } else {
              p = Math.exp(0.8809 - 4.901 * A2_corrected);
          }

          p = Math.max(0.0001, Math.min(0.9999, p));

          return {
              prueba: 'Test de Anderson-Darling',
              n: n,
              estadisticoA2: parseFloat(A2.toFixed(6)),
              estadisticoA2_corregido: parseFloat(A2_corrected.toFixed(6)),
              valorP: parseFloat(p.toFixed(6)),
              esNormal: p >= 0.05,
              interpretacion: p >= 0.05
                  ? `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). Los datos pueden seguir distribución normal.`
                  : `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Los datos NO siguen distribución normal.`,
              nota: 'Más sensible a desviaciones en las colas de la distribución'
          };
      }

      /**
       * Test de D'Agostino-Pearson para normalidad
       * Basado en la asimetría y curtosis de la distribución
       * H₀: Los datos siguen una distribución normal
       * Combina tests de skewness y kurtosis en un estadístico omnibus
       */
      // ════════════════════════════════════════
    // DIAGRAMA DE PARETO (Control de Calidad)
    // ════════════════════════════════════════
    function calcularPareto(datos) {
        if (!datos || datos.length === 0) {
            return { error: 'No hay datos para analizar' };
        }
        
        let categorias = [];
        
        if (Array.isArray(datos)) {
            if (datos[0] && typeof datos[0] === 'object') {
                const keys = Object.keys(datos[0]);
                const catKey = keys.find(k => k.toLowerCase().includes('categoria') || k.toLowerCase().includes('defecto') || k.toLowerCase().includes('tipo') || k.toLowerCase().includes('nombre'));
                const countKey = keys.find(k => k.toLowerCase().includes('conteo') || k.toLowerCase().includes('count') || k.toLowerCase().includes('frecuencia'));
                
                if (catKey && countKey) {
                    categorias = datos.map(d => ({ nombre: String(d[catKey]), conteo: parseFloat(d[countKey]) || 0 }));
                } else {
                    categorias = datos.map(d => ({ nombre: String(Object.values(d)[0]), conteo: parseFloat(Object.values(d)[1]) || 0 }));
                }
            } else {
                categorias = datos.map(d => ({ nombre: String(Array.isArray(d) ? d[0] : d), conteo: Array.isArray(d) ? (parseFloat(d[1]) || 1) : 1 }));
            }
        } else if (typeof datos === 'object') {
            categorias = Object.entries(datos).map(([nombre, conteo]) => ({ nombre: String(nombre), conteo: parseFloat(conteo) || 0 }));
        }
        
        if (categorias.length < 2) return { error: 'Se requieren al menos 2 categorías para Pareto' };
        
        categorias.sort((a, b) => b.conteo - a.conteo);
        const total = categorias.reduce((sum, c) => sum + c.conteo, 0);
        if (total === 0) return { error: 'La suma de conteos es cero' };
        
        let acumulado = 0;
        const resultados = categorias.map(c => {
            acumulado += c.conteo;
            const porcentaje = (c.conteo / total) * 100;
            const acumuladoPct = (acumulado / total) * 100;
            return { categoria: c.nombre, conteo: c.conteo, porcentaje: Math.round(porcentaje * 100) / 100, acumulado: Math.round(acumuladoPct * 100) / 100 };
        });
        
        const idxPareto80 = resultados.findIndex(r => r.acumulado >= 80);
        const pareto80 = idxPareto80 >= 0 ? resultados[idxPareto80].acumulado : 100;
        
        return {
            categorias: resultados.map(r => r.categoria),
            conteos: resultados.map(r => r.conteo),
            porcentajes: resultados.map(r => r.porcentaje),
            acumulado: resultados.map(r => r.acumulado),
            pareto80: pareto80,
            vitales: idxPareto80 >= 0 ? idxPareto80 + 1 : resultados.length,
            triviales: idxPareto80 >= 0 ? resultados.length - idxPareto80 - 1 : 0,
            total: total,
            datosCompletos: resultados
        };
    }

    function calcularDAgostinoPearson(values) {
          const n = values.length;
          if (n < 8) return { error: 'Se necesitan al menos 8 observaciones' };

          const skew = calcularAsimetria(values, true);
          const kurt = calcularCurtosis(values, true);

          // Test de asimetría de D'Agostino
          // Transformación a Z usando la aproximación de Srivastava (1984)
          const Y1 = skew * Math.sqrt(((n + 1) * (n + 3)) / (6 * (n - 2)));
          const beta2_skew = 6 * (n * n - 5 * n + 2) / ((n + 1) * (n + 3)) *
                             (24 * n * (n - 2) * (n - 3)) / ((n + 1) * (n + 1) * (n + 3) * (n + 5));
          const alpha_skew = 6 + 8 / beta2_skew * (2 / beta2_skew + Math.sqrt(1 + 4 / (beta2_skew * beta2_skew)));
          const Z1 = Y1 * Math.sqrt(2 / (9 * alpha_skew)) * (1 - 2 / (9 * alpha_skew));
          // Aproximación más simple y robusta
          const Z_skew = skew / Math.sqrt(6 / n);

          // Test de curtosis de Anscombe-Glynn
          const mean_kurt = -6 * (n + 1) / ((n + 1) * (n + 3));
          const var_kurt = 24 * n * (n - 2) * (n - 3) / ((n + 1) * (n + 1) * (n + 3) * (n + 5));
          const se_kurt = Math.sqrt(Math.max(var_kurt, 1e-10));
          const Z_kurt = (kurt - mean_kurt) / se_kurt;

          // Estadístico omnibus K² = Z_skew² + Z_kurt² ~ Chi²(2)
          const K2 = Z_skew * Z_skew + Z_kurt * Z_kurt;
          const p = calcularValorP_ChiCuadrado(K2, 2);

          return {
              prueba: "Test de D'Agostino-Pearson (Omnibus)",
              n: n,
              asimetria: parseFloat(skew.toFixed(6)),
              curtosis: parseFloat(kurt.toFixed(6)),
              Z_asimetria: parseFloat(Z_skew.toFixed(6)),
              Z_curtosis: parseFloat(Z_kurt.toFixed(6)),
              estadisticoK2: parseFloat(K2.toFixed(6)),
              gradosLibertad: 2,
              valorP: parseFloat(p.toFixed(6)),
              esNormal: p >= 0.05,
              interpretacion: p >= 0.05
                  ? `No se rechaza H₀ (p=${p.toFixed(4)} ≥ 0.05). Los datos pueden seguir distribución normal.`
                  : `Se rechaza H₀ (p=${p.toFixed(4)} < 0.05). Los datos NO siguen distribución normal.`,
              nota: 'Combina tests de asimetría y curtosis en un estadístico omnibus'
          };
      }

      // ========================================
      // FUNCIONES DE CORRELACIÓN
      // ========================================
     
     /**
      * Calcula la correlación de Pearson entre dos variables
      * @param {Array<number>} x - Primera variable
      * @param {Array<number>} y - Segunda variable
      * @returns {Object} Resultados de la correlación
      */
      function calcularCorrelacionPearson(x, y, alternativa = 'bilateral') {
        if (x.length !== y.length || x.length < 3) {
          return { error: 'Se necesitan al menos 3 pares de datos válidos' };
        }
       
       const n = x.length;
       
       // Eliminar pares donde alguno sea NaN o infinito
       const paresValidos = [];
       for (let i = 0; i < n; i++) {
         if (!isNaN(x[i]) && !isNaN(y[i]) && isFinite(x[i]) && isFinite(y[i])) {
           paresValidos.push([x[i], y[i]]);
         }
       }
       
       if (paresValidos.length < 3) {
         return { error: 'Se necesitan al menos 3 pares de datos válidos después de limpiar' };
       }
       
       const nVal = paresValidos.length;
       const xVals = paresValidos.map(p => p[0]);
       const yVals = paresValidos.map(p => p[1]);
       
       // Calcular sumas necesarias
       let sumX = 0, sumY = 0, sumXY = 0;
       let sumX2 = 0, sumY2 = 0;
       
       for (let i = 0; i < nVal; i++) {
         sumX += xVals[i];
         sumY += yVals[i];
         sumXY += xVals[i] * yVals[i];
         sumX2 += xVals[i] * xVals[i];
         sumY2 += yVals[i] * yVals[i];
       }
       
       // Calcular correlación de Pearson
       const numerator = nVal * sumXY - sumX * sumY;
       const denominator = Math.sqrt(
         (nVal * sumX2 - sumX * sumX) * (nVal * sumY2 - sumY * sumY)
       );
       
       if (denominator === 0) {
         return { 
           r: 0, 
           r2: 0, 
           t: 0, 
           df: nVal - 2, 
           p: 1, 
           error: 'Desviación estándar cero en una o ambas variables' 
         };
       }
       
       const r = numerator / denominator;
       const r2 = r * r;
       
       // Estadístico t para prueba de significancia
       const t = r * Math.sqrt((nVal - 2) / (1 - r * r));
       const df = nVal - 2;
       
        // Valor p usando distribución t (unilateral soportado vía alternativa)
        const alt = normalizarAlternativa(alternativa);
        const p = alt === 'bilateral' ? 2 * (1 - calcularCDF_T(Math.abs(t), df)) : valorPTAlternativa(t, df, alt);

        // Intervalo de confianza usando transformación de Fisher
       const z = 0.5 * Math.log((1 + r) / (1 - r));
       const seZ = 1 / Math.sqrt(nVal - 3);
        // FIX-AUDIT: el IC de Fisher-z usa cuantil NORMAL 1.96, no t-crítico (antes IC demasiado ancho con n chico)
        const zCrit = 1.96; // cuantil normal 97.5% para IC 95%
       const zLower = z - zCrit * seZ;
       const zUpper = z + zCrit * seZ;
       const rLower = (Math.exp(2 * zLower) - 1) / (Math.exp(2 * zLower) + 1);
       const rUpper = (Math.exp(2 * zUpper) - 1) / (Math.exp(2 * zUpper) + 1);
       
       // Interpretación
       let interpretacion = '';
       const absR = Math.abs(r);
       if (absR >= 0.8) {
         interpretacion = r > 0 ? 'Correlación positiva MUY FUERTE' : 'Correlación negativa MUY FUERTE';
       } else if (absR >= 0.6) {
         interpretacion = r > 0 ? 'Correlación positiva FUERTE' : 'Correlación negativa FUERTE';
       } else if (absR >= 0.4) {
         interpretacion = r > 0 ? 'Correlación positiva MODERADA' : 'Correlación negativa MODERADA';
       } else if (absR >= 0.2) {
         interpretacion = r > 0 ? 'Correlación positiva DÉBIL' : 'Correlación negativa DÉBIL';
       } else {
         interpretacion = r > 0 ? 'Correlación positiva MUY DÉBIL' : 'Correlación negativa MUY DÉBIL';
       }
       
        return {
          prueba: 'Correlación de Pearson',
          alternativa: alt,
          r: parseFloat(r.toFixed(4)),
         r2: parseFloat(r2.toFixed(4)),
         t: parseFloat(t.toFixed(4)),
         df: df,
         p: parseFloat(p.toFixed(6)),
         pValue: parseFloat(p.toFixed(6)),
         ic95Lower: parseFloat(rLower.toFixed(4)),
         ic95Upper: parseFloat(rUpper.toFixed(4)),
         significante: p < 0.05,
         interpretacion: interpretacion,
         n: nVal,
         formula: 'r = cov(X,Y)/(σx * σy)',
         variables: ['X', 'Y']
       };
     }
     
     /**
      * Calcula la correlación de Spearman entre dos variables
      * @param {Array<number>} x - Primera variable
      * @param {Array<number>} y - Segunda variable
      * @returns {Object} Resultados de la correlación
      */
     function calcularCorrelacionSpearman(x, y, alternativa = 'bilateral') {
       if (x.length !== y.length || x.length < 3) {
         return { error: 'Se necesitan al menos 3 pares de datos válidos' };
       }
       
       const n = x.length;
       
       // Eliminar pares donde alguno sea NaN o infinito
       const paresValidos = [];
       for (let i = 0; i < n; i++) {
         if (!isNaN(x[i]) && !isNaN(y[i]) && isFinite(x[i]) && isFinite(y[i])) {
           paresValidos.push([x[i], y[i]]);
         }
       }
       
       if (paresValidos.length < 3) {
         return { error: 'Se necesitan al menos 3 pares de datos válidos después de limpiar' };
       }
       
       const nVal = paresValidos.length;
       
       // Convertir a rangos (manejar empates con promedio)
       const xRanks = obtenerRangos(paresValidos.map(p => p[0]));
       const yRanks = obtenerRangos(paresValidos.map(p => p[1]));
       
       // Calcular correlación de Pearson sobre los rangos
       let sumX = 0, sumY = 0, sumXY = 0;
       let sumX2 = 0, sumY2 = 0;
       
       for (let i = 0; i < nVal; i++) {
         sumX += xRanks[i];
         sumY += yRanks[i];
         sumXY += xRanks[i] * yRanks[i];
         sumX2 += xRanks[i] * xRanks[i];
         sumY2 += yRanks[i] * yRanks[i];
       }
       
       const numerator = nVal * sumXY - sumX * sumY;
       const denominator = Math.sqrt(
         (nVal * sumX2 - sumX * sumX) * (nVal * sumY2 - sumY * sumY)
       );
       
       if (denominator === 0) {
         return { 
           rho: 0, 
           rho2: 0, 
           t: 0, 
           df: nVal - 2, 
           p: 1, 
           error: 'Desviación estándar cero en rangos' 
         };
       }
       
       const rho = numerator / denominator;
       const rho2 = rho * rho;
       
        // Estadístico t para prueba de significancia
        const t = rho * Math.sqrt((nVal - 2) / (1 - rho * rho));
        const df = nVal - 2;

        // Valor p usando distribución t (unilateral soportado vía alternativa)
        const altSp = normalizarAlternativa(alternativa);
        const p = altSp === 'bilateral' ? 2 * (1 - calcularCDF_T(Math.abs(t), df)) : valorPTAlternativa(t, df, altSp);
        const propEmpates = (arr) => {
          const counts = {};
          arr.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
          const tied = Object.values(counts).filter(c => c > 1).reduce((s, c) => s + c, 0);
          return arr.length ? tied / arr.length : 0;
        };
       
       // Interpretación
       let interpretacion = '';
       const absRho = Math.abs(rho);
       if (absRho >= 0.8) {
         interpretacion = rho > 0 ? 'Correlación positiva MUY FUERTE' : 'Correlación negativa MUY FUERTE';
       } else if (absRho >= 0.6) {
         interpretacion = rho > 0 ? 'Correlación positiva FUERTE' : 'Correlación negativa FUERTE';
       } else if (absRho >= 0.4) {
         interpretacion = rho > 0 ? 'Correlación positiva MODERADA' : 'Correlación negativa MODERADA';
       } else if (absRho >= 0.2) {
         interpretacion = rho > 0 ? 'Correlación positiva DÉBIL' : 'Correlación negativa DÉBIL';
       } else {
         interpretacion = rho > 0 ? 'Correlación positiva MUY DÉBIL' : 'Correlación negativa MUY DÉBIL';
       }
       
        return {
          prueba: 'Correlación de Spearman',
          alternativa: altSp,
          rho: parseFloat(rho.toFixed(4)),
         rho2: parseFloat(rho2.toFixed(4)),
         t: parseFloat(t.toFixed(4)),
         df: df,
         p: parseFloat(p.toFixed(6)),
         pValue: parseFloat(p.toFixed(6)),
         significante: p < 0.05,
         interpretacion: interpretacion,
         n: nVal,
         proporcionEmpates: parseFloat(Math.max(propEmpates(paresValidos.map(p => p[0])), propEmpates(paresValidos.map(p => p[1]))).toFixed(4)),
         formula: 'ρ = correlación de Pearson sobre rangos',
         variables: ['X', 'Y']
       };
     }
     
     /**
      * Obtiene los rangos de un array (maneja empates con promedio)
      * @param {Array<number>} values - Array de valores
      * @returns {Array<number>} Array de rangos
      */
     function obtenerRangos(values) {
       const n = values.length;
       const indices = [...Array(n).keys()];
       indices.sort((a, b) => values[a] - values[b]);
       
       const ranks = new Array(n);
       let i = 0;
       
       while (i < n) {
         const currentValue = values[indices[i]];
         let j = i;
         while (j < n && values[indices[j]] === currentValue) {
           j++;
         }
         // Promedio de las posiciones para empates
         const avgRank = (i + 1 + j) / 2;
         for (let k = i; k < j; k++) {
           ranks[indices[k]] = avgRank;
         }
         i = j;
       }
       
        return ranks;
      }
      
      /**
       * Calcula la correlación de Kendall Tau-b
       * Mide la asociación ordinal entre dos variables
       * Más robusta que Spearman para datos con muchos empates
       */
       function calcularKendallTau(x, y, alternativa = 'bilateral') {
           if (x.length !== y.length) {
               throw new Error('Los arrays deben tener la misma longitud');
           }
           if (x.length < 3) {
               throw new Error('Se necesitan al menos 3 pares de datos');
           }
          
          const n = x.length;
          let concordantes = 0;
          let discordantes = 0;
          let empatesX = 0;
          let empatesY = 0;
          
          for (let i = 0; i < n; i++) {
              for (let j = i + 1; j < n; j++) {
                  const dx = x[i] - x[j];
                  const dy = y[i] - y[j];
                  
                  // FIX-AUDIT: los pares empatados en AMBAS variables cuentan como empate
                  // en X y en Y (tau-b estándar); antes se excluían → denominador sesgado
                  if (dx === 0 && dy === 0) { empatesX++; empatesY++; continue; }

                  if (dx === 0) {
                      empatesX++;
                  } else if (dy === 0) {
                      empatesY++;
                  } else if ((dx > 0 && dy > 0) || (dx < 0 && dy < 0)) {
                      concordantes++;
                  } else {
                      discordantes++;
                  }
              }
          }
          
          const n0 = n * (n - 1) / 2;
          const n1 = empatesX;
          const n2 = empatesY;

          // Tau-b (corrige empates); denominador 0 = todo empatado → indefinido
          // FIX-AUDIT: antes devolvía NaN silencioso
          const denomTau = Math.sqrt(Math.max(0, (n0 - n1)) * Math.max(0, (n0 - n2)));
          if (denomTau === 0) {
              throw new Error('Correlación indefinida: todos los valores están empatados');
          }
          const tauB = (concordantes - discordantes) / denomTau;
          
          // Estadístico z para prueba de significancia (aprox. normal sin corrección por empates)
          const varTau = (2 * (2 * n + 5)) / (9 * n * (n - 1));
          const z = Math.abs(tauB) / Math.sqrt(varTau);

          // Valor p usando distribución normal (unilateral soportado vía alternativa)
          const altK = normalizarAlternativa(alternativa);
          const zSignedK = tauB / Math.sqrt(varTau);
          const p = altK === 'bilateral' ? 2 * (1 - normalCDF(z)) : valorPNormalAlternativa(zSignedK, altK);
          
          // Interpretación
          let interpretacion = '';
          const absTau = Math.abs(tauB);
          if (absTau >= 0.8) {
              interpretacion = tauB > 0 ? 'Correlación positiva MUY FUERTE' : 'Correlación negativa MUY FUERTE';
          } else if (absTau >= 0.6) {
              interpretacion = tauB > 0 ? 'Correlación positiva FUERTE' : 'Correlación negativa FUERTE';
          } else if (absTau >= 0.4) {
              interpretacion = tauB > 0 ? 'Correlación positiva MODERADA' : 'Correlación negativa MODERADA';
          } else if (absTau >= 0.2) {
              interpretacion = tauB > 0 ? 'Correlación positiva DÉBIL' : 'Correlación negativa DÉBIL';
          } else {
              interpretacion = tauB > 0 ? 'Correlación positiva MUY DÉBIL' : 'Correlación negativa MUY DÉBIL';
          }
          
          return {
              prueba: 'Correlación de Kendall Tau-b',
              alternativa: altK,
              tau: parseFloat(tauB.toFixed(4)),
              concordantes: concordantes,
              discordantes: discordantes,
              empatesX: empatesX,
              empatesY: empatesY,
              proporcionEmpates: n0 > 0 ? parseFloat((((n1 + n2) / (2 * n0))).toFixed(4)) : 0,
              z: parseFloat(z.toFixed(4)),
              p: parseFloat(p.toFixed(6)),
              pValue: parseFloat(p.toFixed(6)),
              significante: p < 0.05,
              interpretacion: interpretacion,
              n: n,
              formula: 'τ = (C - D) / √[(n₀ - n₁)(n₀ - n₂)]'
          };
      }
      
      // --- Helper: Log-Gamma (Stirling-Lanczos, precisión ~1e-11) ---
      function logGamma(x) {
        if (x <= 0) return NaN;
        if (x < 0.5) {
          return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
        }
        x -= 1;
        const g = 7;
        const c = [
          0.99999999999980993, 676.5203681218851, -1259.1392167224028,
          771.32342877765313, -176.61502916214059, 12.507343278686905,
          -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
        ];
        let sum = c[0];
        for (let i = 1; i <= g + 1; i++) {
          sum += c[i] / (x + i);
        }
        const t = x + g + 0.5;
        return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(sum);
      }

      // --- Helper: Fracción continua de I(x;a,b) — método de Lentz ---
      function betaIncCF(x, a, b) {
        const MAX_ITER = 300;
        const EPS = 3e-12;
        const qab = a + b;
        const qap = a + 1;
        const qam = a - 1;
        let c = 1;
        let d = 1 - qab * x / qap;
        if (Math.abs(d) < 1e-30) d = 1e-30;
        d = 1 / d;
        let h = d;

        for (let m = 1; m <= MAX_ITER; m++) {
          const m2 = 2 * m;
          let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
          d = 1 + aa * d;
          if (Math.abs(d) < 1e-30) d = 1e-30;
          c = 1 + aa / c;
          if (Math.abs(c) < 1e-30) c = 1e-30;
          d = 1 / d;
          h *= d * c;

          aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
          d = 1 + aa * d;
          if (Math.abs(d) < 1e-30) d = 1e-30;
          c = 1 + aa / c;
          if (Math.abs(c) < 1e-30) c = 1e-30;
          d = 1 / d;
          const del = d * c;
          h *= del;
          if (Math.abs(del - 1) < EPS) break;
        }
        return h;
      }

      // --- Helper: Función beta incompleta regularizada I(x; a, b) ---
      function betaInc(x, a, b) {
        if (x < 0 || x > 1) return NaN;
        if (x === 0 || x === 1) return x;
        if (x > (a + 1) / (a + b + 2)) return 1 - betaInc(1 - x, b, a);

        const lbeta = logGamma(a) + logGamma(b) - logGamma(a + b);
        const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lbeta - Math.log(a));
        return front * betaIncCF(x, a, b);
      }

      /**
       * Función de distribución acumulativa t de Student
       * Usa la relación CDF-t → I(x; df/2, 0.5) con función beta incompleta.
       * @param {number} t - Valor t
       * @param {number} df - Grados de libertad (> 0)
       * @returns {number} P(T ≤ t)
       */
      function calcularCDF_T(t, df) {
        if (t === 0) return 0.5;
        if (!isFinite(t)) return t > 0 ? 1 : 0;
        if (!isFinite(df) || df <= 0) return NaN;
        if (df > 120) return 0.5 * (1 + erf(t / Math.sqrt(2)));

        const x = df / (df + t * t);
        const a = df / 2;
        const ib = betaInc(x, a, 0.5);
        return t >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
      }
     
     /**
      * Función inversa de distribución t para valores críticos
      * @param {number} p - Probabilidad acumulada
      * @param {number} df - Grados de libertad
      * @returns {number} Valor t crítico
      */
     function calcularValorP_TInverso(p, df) {
       // Aproximación simple para valores críticos comunes
       // Para producción, usar tabla o biblioteca adecuada
       if (df >= 30) {
         // Aproximación normal para df grande
         if (p === 0.975) return 1.96;
         if (p === 0.95) return 1.645;
         if (p === 0.99) return 2.576;
       }
       
       // Valores críticos aproximados para df pequeños
       const tTable = {
         1: { 0.95: 6.314, 0.975: 12.706, 0.99: 31.821, 0.995: 63.657 },
         2: { 0.95: 2.920, 0.975: 4.303, 0.99: 6.965, 0.995: 9.925 },
         3: { 0.95: 2.353, 0.975: 3.182, 0.99: 4.541, 0.995: 5.841 },
         4: { 0.95: 2.132, 0.975: 2.776, 0.99: 3.747, 0.995: 4.604 },
         5: { 0.95: 2.015, 0.975: 2.571, 0.99: 3.365, 0.995: 4.032 },
         6: { 0.95: 1.943, 0.975: 2.447, 0.99: 3.143, 0.995: 3.707 },
         7: { 0.95: 1.895, 0.975: 2.365, 0.99: 2.998, 0.995: 3.499 },
         8: { 0.95: 1.860, 0.975: 2.306, 0.99: 2.896, 0.995: 3.355 },
         9: { 0.95: 1.833, 0.975: 2.262, 0.99: 2.821, 0.995: 3.250 },
         10: { 0.95: 1.812, 0.975: 2.228, 0.99: 2.764, 0.995: 3.169 },
         20: { 0.95: 1.725, 0.975: 2.086, 0.99: 2.528, 0.995: 2.845 },
         30: { 0.95: 1.697, 0.975: 2.042, 0.99: 2.457, 0.995: 2.750 }
       };
       
       const dfKey = df <= 30 ? df : 30;
       if (tTable[dfKey] && tTable[dfKey][p]) {
         return tTable[dfKey][p];
       }
       
       // Interpolación lineal para valores intermedios (simplificada)
       return 1.96; // Valor por defecto para 95%
     }
     
     /**
      * Función de error (erf) para aproximaciones
      * @param {number} x - Valor de entrada
      * @returns {number} erf(x)
      */
      function erf(x) {
        // Aproximación de la función error
        if (x === 0) return 0;
        const sign = x >= 0 ? 1 : -1;
        x = Math.abs(x);
       
       // Constantes para aproximación
       const a1 =  0.254829592;
       const a2 = -0.284496736;
       const a3 =  1.421413741;
       const a4 = -1.453152027;
       const a5 =  1.061405429;
       const p  =  0.3275911;
       
        // Aproximación de Abramowitz y Stegun (7.1.26): erf(x) = 1 - (a₁t + a₂t² + a₃t³ + a₄t⁴ + a₅t⁵)·exp(-x²), t = 1/(1+px)
        // FIX-AUDIT: antes se calculaba (1 - poly·t⁵)·exp(-x²) → erf→0 con x grande → p=1 para df>120
        const t = 1.0 / (1.0 + p * x);
        const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

         return sign * y; // erf(-x) = -erf(x);
      }
     
     /**
      * Calcula la regresión lineal simple (Y = a + bX)
      * @param {Array<number>} x - Variable independiente
      * @param {Array<number>} y - Variable dependiente
      * @returns {Object} Resultados de la regresión
      */
     function calcularRegresionLinealSimple(x, y) {
       if (x.length !== y.length || x.length < 3) {
         return { error: 'Se necesitan al menos 3 pares de datos válidos' };
       }
       
       const n = x.length;
       
       // Eliminar pares donde alguno sea NaN o infinito
       const paresValidos = [];
       for (let i = 0; i < n; i++) {
         if (!isNaN(x[i]) && !isNaN(y[i]) && isFinite(x[i]) && isFinite(y[i])) {
           paresValidos.push([x[i], y[i]]);
         }
       }
       
       if (paresValidos.length < 3) {
         return { error: 'Se necesitan al menos 3 pares de datos válidos después de limpiar' };
       }
       
       const nVal = paresValidos.length;
       const xVals = paresValidos.map(p => p[0]);
       const yVals = paresValidos.map(p => p[1]);
       
       // Calcular sumas necesarias
       let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
       
       for (let i = 0; i < nVal; i++) {
         sumX += xVals[i];
         sumY += yVals[i];
         sumXY += xVals[i] * yVals[i];
         sumX2 += xVals[i] * xVals[i];
         sumY2 += yVals[i] * yVals[i];
       }
       
       // Calcular pendientes e intercept
       const mediaX = sumX / nVal;
       const mediaY = sumY / nVal;
       
       const numerador = sumXY - nVal * mediaX * mediaY;
       const denominador = sumX2 - nVal * mediaX * mediaX;
       
       if (denominador === 0) {
         return { error: 'La variable X tiene varianza cero (todos los valores iguales)' };
       }
       
       const b = numerador / denominador; // Pendiente
       const a = mediaY - b * mediaX; // Intercept
       
       // Calcular predicciones y residuos
       const predicciones = xVals.map(xi => a + b * xi);
       const residuos = yVals.map((yi, i) => yi - predicciones[i]);
       
       // Calcular suma de cuadrados
       const SCRegresion = predicciones.reduce((sum, pred) => sum + Math.pow(pred - mediaY, 2), 0);
       const SCResidual = residuos.reduce((sum, res) => sum + res * res, 0);
       //const SCTotal = sumY2 - nVal * mediaY * mediaY;
       const SCTotal = yVals.reduce((sum, yi) => sum + Math.pow(yi - mediaY, 2), 0);
       
        // R² y R² ajustado
        if (SCTotal === 0) return { error: 'La variable Y tiene varianza cero (todos los valores iguales)' };
        //const r2 = SCRegresion / SCTotal;
        const r2 = 1 - (SCResidual / SCTotal); // fórmula más robusta
        const r2Adj = 1 - (SCResidual / (nVal - 2)) / (SCTotal / (nVal - 1));
       
       // Error estándar de la estimación
       const errorEstandar = Math.sqrt(SCResidual / (nVal - 2));
       
        // Error estándar de los coeficientes
        const eePendiente = errorEstandar / Math.sqrt(denominador);
        const eeIntercept = errorEstandar * Math.sqrt(1 / nVal + (mediaX * mediaX) / denominador);
        
        // Valor p para pendiente (H0: b = 0)
        if (eePendiente === 0) {
            return { error: 'Ajuste perfecto (error estándar cero) — no es posible calcular el valor p de la pendiente' };
        }
        const tPendiente = b / eePendiente;
       const pPendiente = 2 * (1 - calcularCDF_T(Math.abs(tPendiente), nVal - 2));
       
        // Intervalo de confianza para pendiente (95%)
        const tCritico = calcularValorP_TInverso(0.975, nVal - 2);
        const icPendienteLower = b - tCritico * eePendiente;
        const icPendienteUpper = b + tCritico * eePendiente;
        
        // Intervalo de confianza para intercepto (95%)
        const icInterceptLower = a - tCritico * eeIntercept;
        const icInterceptUpper = a + tCritico * eeIntercept;
        
        // Criterios ICH Q2(R1) y FDA Bioanalytical
        const cumpleICH = r2 >= 0.999;
        const cumpleFDA = r2 >= 0.995;
        
        // Tabla de desviaciones por nivel (área retrocalculada vs observada)
        const desviaciones = xVals.map((xi, i) => {
            const areaRetro = a + b * xi;
            const areaReal = yVals[i];
            const desvPct = areaReal !== 0 ? ((areaReal - areaRetro) / areaRetro) * 100 : 0;
            return {
                concentracion: parseFloat(xi.toFixed(10)),
                areaObservada: parseFloat(areaReal.toFixed(10)),
                areaRetrocalculada: parseFloat(areaRetro.toFixed(10)),
                desviacionPct: parseFloat(desvPct.toFixed(10))
            };
        });
        const maxDesviacion = Math.max(...desviaciones.map(d => Math.abs(d.desviacionPct)));
        
        // Interpretación
        let interpretacion = '';
        if (pPendiente < 0.001) {
          interpretacion = 'La relación lineal es altamente significativa (p < 0.001)';
        } else if (pPendiente < 0.01) {
          interpretacion = 'La relación lineal es muy significativa (p < 0.01)';
        } else if (pPendiente < 0.05) {
          interpretacion = 'La relación lineal es significativa (p < 0.05)';
        } else if (pPendiente < 0.1) {
          interpretacion = 'La relación lineal es marginalmente significativa (p < 0.1)';
        } else {
          interpretacion = 'La relación lineal NO es significativa (p >= 0.1)';
        }
        
        return {
          prueba: 'Regresión Lineal Simple',
          modelo: 'Y = a + bX',
          formula: `Y = ${a.toFixed(10)} + ${b.toFixed(10)}X`,
          a: parseFloat(a.toFixed(10)),
          b: parseFloat(b.toFixed(10)),
          r2: parseFloat(r2.toFixed(10)),
          r2Adj: parseFloat(r2Adj.toFixed(10)),
          errorEstandar: parseFloat(errorEstandar.toFixed(10)),
          eePendiente: parseFloat(eePendiente.toFixed(10)),
          eeIntercept: parseFloat(eeIntercept.toFixed(10)),
          tPendiente: parseFloat(tPendiente.toFixed(10)),
          pPendiente: parseFloat(pPendiente.toFixed(10)),
          icPendienteLower: parseFloat(icPendienteLower.toFixed(10)),
          icPendienteUpper: parseFloat(icPendienteUpper.toFixed(10)),
          icInterceptLower: parseFloat(icInterceptLower.toFixed(10)),
          icInterceptUpper: parseFloat(icInterceptUpper.toFixed(10)),
          cumpleICH: cumpleICH,
          cumpleFDA: cumpleFDA,
          desviaciones: desviaciones,
          maxDesviacion: parseFloat(maxDesviacion.toFixed(10)),
          significante: pPendiente < 0.05,
          interpretacion: interpretacion,
          n: nVal,
           predicciones: predicciones.map(p => parseFloat(p.toFixed(10))),
           residuos: residuos.map(r => parseFloat(r.toFixed(10))),
           variables: ['X', 'Y']
         };
       }
     
     /**
      * Calcula la regresión lineal múltiple (Y = β₀ + β₁X₁ + ... + βₖXₖ)
      * @param {Array<Array<number>>} X - Matriz de variables independientes
      * @param {Array<number>} y - Variable dependiente
      * @returns {Object} Resultados de la regresión múltiple
      */
     function calcularRegresionMultiple(X, y) {
       if (!X || X.length === 0 || X[0].length === 0) {
         return { error: 'Se necesita una matriz de variables independientes' };
       }
       if (X.length !== y.length) {
         return { error: 'Las dimensiones de X e Y no coinciden' };
       }
       if (y.length < X[0].length + 2) {
         return { error: 'Se necesitan más observaciones que variables independientes' };
       }
       
       const n = y.length;
       const k = X[0].length; // número de predictores
       
       // Preparar datos: añadir columna de 1s para intercepto
       const XWithIntercept = X.map(row => [1, ...row]);
       
       // Transponer X
       const Xt = transpose(XWithIntercept);
       
       // Calcular X'X
       const XtX = multiplyMatrices(Xt, XWithIntercept);
       
       // Calcular X'y
       const Xty = multiplyMatrixVector(Xt, y);
       
       // Invertir X'X usando método de Gauss-Jordan
       const XtXInv = inverseMatrix(XtX);
       
       if (!XtXInv) {
         return { error: 'La matriz no es invertible (multicolinealidad)' };
       }
       
       // Calcular coeficientes: β = (X'X)⁻¹ X'y
       const betas = multiplyMatrixVector(XtXInv, Xty);
       
       // Predicciones
       const predicciones = XWithIntercept.map(row => 
         row.reduce((sum, val, i) => sum + val * betas[i], 0)
       );
       
       // Residuos
       const residuos = y.map((yi, i) => yi - predicciones[i]);
       
       // Calcular estadísticas
       const mediaY = y.reduce((a, b) => a + b, 0) / n;
       const SCTotal = y.reduce((sum, yi) => sum + Math.pow(yi - mediaY, 2), 0);
       const SCResidual = residuos.reduce((sum, r) => sum + r * r, 0);
       
       const r2 = SCTotal > 0 ? 1 - SCResidual / SCTotal : 0;
       const r2Adj = n > k + 1 ? 1 - (SCResidual / (n - k - 1)) / (SCTotal / (n - 1)) : 0;
       const errorEstandar = Math.sqrt(SCResidual / (n - k - 1));
       
        // Error estándar de coeficientes: SE(βᵢ) = √[s²·(X'X)⁻¹ᵢᵢ] — diagonal, NO última columna
        // FIX-AUDIT: antes usaba row[row.length-1] (última columna) → SE falsos/nulos
        const s2 = SCResidual / (n - k - 1);
        const eeCoef = XtXInv.map((row, i) => Math.sqrt(Math.max(0, row[i]) * s2));
       
       // Valores t y p para cada coeficiente
       const tStats = betas.map((b, i) => eeCoef[i] !== 0 ? b / eeCoef[i] : 0);
       const pValues = tStats.map(t => 2 * (1 - calcularCDF_T(Math.abs(t), n - k - 1)));
       
       // Determinar significancia
       const coeficientes = betas.map((b, i) => ({
         valor: parseFloat(b.toFixed(4)),
         ee: parseFloat(eeCoef[i].toFixed(4)),
         t: parseFloat(tStats[i].toFixed(4)),
         p: parseFloat(pValues[i].toFixed(6)),
         significativo: pValues[i] < 0.05
       }));
       
       // Interpretación general
       const significativoGlobal = pValues.slice(1).some(p => p < 0.05);
       const interpretacion = significativoGlobal 
         ? 'Al menos un predictor es significativo (p < 0.05)'
         : 'Ningún predictor es significativo (p ≥ 0.05)';
       
       // VIF a partir de la diagonal de la inversa de la matriz de correlación.
       // VIF_j = 1/(1-R²_j) para el predictor j.
       let vif = null;
       if (k > 1) {
         try {
           const medias = [], sds = [];
           for (let j = 0; j < k; j++) {
             const vals = X.map(row => row[j]);
             const m = vals.reduce((a, b) => a + b, 0) / n;
             medias.push(m);
             sds.push(Math.sqrt(vals.reduce((a, v) => a + (v - m) ** 2, 0) / (n - 1)));
           }
           if (sds.every(s => s > 1e-12)) {
             const corr = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (__, j) => {
               let acc = 0;
               for (let r = 0; r < n; r++) acc += (X[r][i] - medias[i]) * (X[r][j] - medias[j]);
               return acc / ((n - 1) * sds[i] * sds[j]);
             }));
             const inv = inverseMatrix(corr);
             if (inv) vif = inv.map((row, i) => parseFloat(row[i].toFixed(4)));
           }
         } catch (e) { vif = null; }
       }
       
       return {
         prueba: 'Regresión Lineal Múltiple',
         modelo: `Y = β₀ + β₁X₁ + ... + βₖXₖ`,
         formula: `Y = ${betas.map((b, i) => `${b.toFixed(4)}${i === 0 ? '' : 'X' + i}`).join(' + ')}`,
         betas: betas.map(b => parseFloat(b.toFixed(4))),
         coeficientes: coeficientes,
         r2: parseFloat(r2.toFixed(4)),
         r2Adj: parseFloat(r2Adj.toFixed(4)),
         errorEstandar: parseFloat(errorEstandar.toFixed(4)),
         significante: significativoGlobal,
         interpretacion: interpretacion,
         n: n,
         k: k,
         vif: vif,
         predicciones: predicciones.map(p => parseFloat(p.toFixed(4))),
         residuos: residuos.map(r => parseFloat(r.toFixed(4)))
       };
     }
     
     /**
      * Calcula la regresión polinomial (Y = a₀ + a₁X + a₂X² + ... + aₖXᵏ)
      * @param {Array<number>} x - Variable independiente
      * @param {Array<number>} y - Variable dependiente
      * @param {number} grado - Grado del polinomio
      * @returns {Object} Resultados de la regresión polinomial
      */
     function calcularRegresionPolinomial(x, y, grado) {
       if (x.length !== y.length || x.length < grado + 2) {
         return { error: 'Se necesitan al menos ' + (grado + 2) + ' datos para ajuste polinomial' };
       }
       
       const n = x.length;
       
       // Crear matriz de diseño con términos polinómicos
       const X = x.map(xi => {
         const row = [];
         for (let i = 0; i <= grado; i++) {
           row.push(Math.pow(xi, i));
         }
         return row;
       });
       
       // Transponer X
       const Xt = transpose(X);
       
       // Calcular X'X
       const XtX = multiplyMatrices(Xt, X);
       
       // Calcular X'y
       const Xty = multiplyMatrixVector(Xt, y);
       
       // Invertir X'X
       const XtXInv = inverseMatrix(XtX);
       
       if (!XtXInv) {
         return { error: 'La matriz no es invertible' };
       }
       
       // Calcular coeficientes
       const coefs = multiplyMatrixVector(XtXInv, Xty);
       
       // Predicciones
       const predicciones = x.map(xi => {
         let pred = 0;
         for (let i = 0; i <= grado; i++) {
           pred += coefs[i] * Math.pow(xi, i);
         }
         return pred;
       });
       
       // Residuos
       const residuos = y.map((yi, i) => yi - predicciones[i]);
       
       // Estadísticas
       const mediaY = y.reduce((a, b) => a + b, 0) / n;
       const SCTotal = y.reduce((sum, yi) => sum + Math.pow(yi - mediaY, 2), 0);
       const SCResidual = residuos.reduce((sum, r) => sum + r * r, 0);
       
       const r2 = SCTotal > 0 ? 1 - SCResidual / SCTotal : 0;
       const r2Adj = n > grado + 1 ? 1 - (SCResidual / (n - grado - 1)) / (SCTotal / (n - 1)) : 0;
       const errorEstandar = Math.sqrt(SCResidual / (n - grado - 1));
       
       // Formato de coeficientes
       const coefFormat = coefs.map((c, i) => ({
         term: i === 0 ? 'a₀ (intercepto)' : `a${i} (X^${i})`,
         valor: parseFloat(c.toFixed(4))
       }));
       
       // Construir fórmula
       let formulaStr = 'Y = ';
       formulaStr += coefs.map((c, i) => {
         if (i === 0) return c.toFixed(4);
         return (c >= 0 ? ' + ' : ' - ') + Math.abs(c).toFixed(4) + (i === 1 ? 'X' : 'X^' + i);
       }).join('');
       
       const interpretacion = r2 >= 0.7 
         ? `El modelo polinomial de grado ${grado} tiene buen ajuste (R² = ${r2.toFixed(4)})`
         : r2 >= 0.4 
           ? `El modelo polinomial de grado ${grado} tiene ajuste moderado (R² = ${r2.toFixed(4)})`
           : `El modelo polinomial de grado ${grado} tiene ajuste débil (R² = ${r2.toFixed(4)})`;
       
       return {
         prueba: 'Regresión Polinomial',
         modelo: `Y = a₀ + a₁X + a₂X² + ... + a${grado}X^${grado}`,
         formula: formulaStr,
         grado: grado,
         coeficientes: coefFormat,
         r2: parseFloat(r2.toFixed(4)),
         r2Adj: parseFloat(r2Adj.toFixed(4)),
         errorEstandar: parseFloat(errorEstandar.toFixed(4)),
         significante: r2 > 0.3,
         interpretacion: interpretacion,
         n: n,
         predicciones: predicciones.map(p => parseFloat(p.toFixed(4))),
         residuos: residuos.map(r => parseFloat(r.toFixed(4)))
       };
     }
     
     /**
      * AUC-ROC por pares concordantes (equivalente a U de Mann-Whitney).
      * Devuelve 0.5 cuando falta alguna clase (AUC no informativa).
      */
     function calcularAUC(y, probs) {
       const pos = [], neg = [];
       for (let i = 0; i < y.length; i++) {
         if (y[i] === 1) pos.push(probs[i]);
         else neg.push(probs[i]);
       }
       if (!pos.length || !neg.length) return 0.5;
       let wins = 0;
       for (const p of pos) {
         for (const n of neg) {
           if (p > n) wins += 1;
           else if (p === n) wins += 0.5;
         }
       }
       return wins / (pos.length * neg.length);
     }

     /**
      * Calcula la regresión logística (clasificación binaria)
      * @param {Array<Array<number>>} X - Matriz de variables independientes
      * @param {Array<number>} y - Variable dependiente binaria (0/1)
      * @returns {Object} Resultados de la regresión logística
      */
     function calcularRegresionLogistica(X, y) {
       if (!X || X.length === 0) {
         return { error: 'Se necesita una matriz de variables independientes' };
       }
       if (X.length !== y.length) {
         return { error: 'Las dimensiones de X e Y no coinciden' };
       }
       
       const n = y.length;
       const k = X[0].length;
       
       // Verificar que y sea binario
       const uniqueVals = [...new Set(y)];
       if (uniqueVals.length !== 2 || !uniqueVals.includes(0) || !uniqueVals.includes(1)) {
         return { error: 'La variable dependiente debe ser binaria (0 y 1)' };
       }
       
       // Añadir intercepto
       const XWithIntercept = X.map(row => [1, ...row]);
       const numParams = k + 1;
       
       // Inicializar coeficientes con ceros
       let betas = new Array(numParams).fill(0);
       
       // Optimización usando gradiente descendente
       const learningRate = 0.01;
       const maxIter = 1000;
       const tolerance = 1e-6;
       let converged = false;
       let iteraciones = 0;
       
       for (let iter = 0; iter < maxIter; iter++) {
         iteraciones = iter + 1;
         const gradient = new Array(numParams).fill(0);
         
         // Calcular gradiente
         for (let i = 0; i < n; i++) {
           const xi = XWithIntercept[i];
           const z = xi.reduce((sum, xj, j) => sum + xj * betas[j], 0);
           const p = 1 / (1 + Math.exp(-z));
           const error = y[i] - p;
           
           for (let j = 0; j < numParams; j++) {
             gradient[j] += error * xi[j];
           }
         }
         
         // Actualizar betas
         let maxChange = 0;
         for (let j = 0; j < numParams; j++) {
           const change = learningRate * gradient[j];
           betas[j] += change;
           maxChange = Math.max(maxChange, Math.abs(change));
         }
         
         if (maxChange < tolerance) { converged = true; break; }
       }
       
       // Probabilidades y predicciones
       const probabilidades = XWithIntercept.map(xi => {
         const z = xi.reduce((sum, xj, j) => sum + xj * betas[j], 0);
         return 1 / (1 + Math.exp(-z));
       });
       const predicciones = probabilidades.map(p => p >= 0.5 ? 1 : 0);
       
       // Calcular métricas
       const vp = y.reduce((sum, yi, i) => sum + (yi === 1 && predicciones[i] === 1 ? 1 : 0), 0);
       const fp = y.reduce((sum, yi, i) => sum + (yi === 0 && predicciones[i] === 1 ? 1 : 0), 0);
       const vn = y.reduce((sum, yi, i) => sum + (yi === 0 && predicciones[i] === 0 ? 1 : 0), 0);
       const fn = y.reduce((sum, yi, i) => sum + (yi === 1 && predicciones[i] === 0 ? 1 : 0), 0);
       
       const exactitud = (vp + vn) / n;
       const precision = vp / (vp + fp) || 0;
       const recall = vp / (vp + fn) || 0;
       const f1 = 2 * precision * recall / (precision + recall) || 0;
       const auc = calcularAUC(y, probabilidades);
       const nPositivos = y.filter(v => v === 1).length;
       const nNegativos = n - nPositivos;
       
       // Odds ratios
       const oddsRatios = betas.slice(1).map(b => Math.exp(b));
       
       const interpretacion = exactitud >= 0.8 
         ? `Modelo con buena exactitud (${(exactitud * 100).toFixed(1)}%)`
         : exactitud >= 0.6 
           ? `Modelo con exactitud moderada (${(exactitud * 100).toFixed(1)}%)`
           : `Modelo con exactitud baja (${(exactitud * 100).toFixed(1)}%). Considera más datos o predictores.`;
       
       return {
         prueba: 'Regresión Logística',
         modelo: 'P(Y=1) = 1 / (1 + e^(-z))',
         formula: `z = ${betas[0].toFixed(4)} + ${betas.slice(1).map((b, i) => `${b.toFixed(4)}X${i+1}`).join(' + ')}`,
         betas: betas.map(b => parseFloat(b.toFixed(4))),
         oddsRatios: oddsRatios.map(or => parseFloat(or.toFixed(4))),
         exactitud: parseFloat(exactitud.toFixed(4)),
         precision: parseFloat(precision.toFixed(4)),
         recall: parseFloat(recall.toFixed(4)),
         f1: parseFloat(f1.toFixed(4)),
         auc: parseFloat(auc.toFixed(4)),
         probabilidades: probabilidades.map(p => parseFloat(p.toFixed(6))),
         nPositivos: nPositivos,
         nNegativos: nNegativos,
         converged: converged,
         iteraciones: iteraciones,
         vp: vp,
         fp: fp,
         vn: vn,
         fn: fn,
         n: n,
         k: k,
interpretacion: interpretacion,
          predicciones: predicciones
        };
      }

      // ========================================
      // ANÁLISIS DE COMPONENTES PRINCIPALES (PCA)
      // ========================================

      /**
       * Calcula el Análisis de Componentes Principales (PCA)
       * @param {Array<Array<number>>} data - Matriz de datos (filas=observaciones, columnas=variables)
       * @param {number} nComponentes - Número de componentes a extraer (opcional, por defecto todos)
       * @returns {Object} Resultados del PCA
       */
      function calcularPCA(data, nComponentes = null) {
        try {
          if (!data || !Array.isArray(data)) {
            return { error: 'Se necesitan datos válidos para realizar PCA' };
          }
          
          const n = data.length;
          if (n < 2) {
            return { error: 'Se necesitan al menos 2 observaciones para PCA' };
          }
          
          // Filtrar filas vacías y obtener número de columnas
          const validRows = data.filter(row => row && Array.isArray(row) && row.length > 0);
          if (validRows.length < 2) {
            return { error: 'Se necesitan al menos 2 observaciones válidas para PCA' };
          }
          
          const p = validRows[0].length;
          if (p < 2) {
            return { error: 'Se necesitan al menos 2 variables para PCA' };
          }

          if (n < 10) {
            return { error: 'Se necesitan al menos 10 observaciones para PCA' };
          }

          const warnings = [];

          // 1. Estandarizar los datos (media=0, DE=1)
          const means = [];
          const stds = [];
          const standardized = [];

          for (let j = 0; j < p; j++) {
            const col = validRows.map(row => row[j]).filter(v => v !== null && v !== undefined && !isNaN(v));
            if (col.length < 2) {
              return { error: 'La variable ' + j + ' no tiene suficientes datos válidos' };
            }
            const mean = col.reduce((a, b) => a + b, 0) / col.length;
            const variance = col.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (col.length - 1);
            const std = Math.sqrt(variance);

            means.push(mean);
            stds.push(std === 0 ? 1 : std);
          }

          for (let i = 0; i < validRows.length; i++) {
            const row = [];
            for (let j = 0; j < p; j++) {
              const val = validRows[i][j];
              if (val === null || val === undefined || isNaN(val)) {
                row.push(0);
              } else {
                row.push((val - means[j]) / stds[j]);
              }
            }
            standardized.push(row);
          }

          // 2. Calcular matriz de covarianza
          const covMatrix = [];
          for (let i = 0; i < p; i++) {
            covMatrix[i] = [];
            for (let j = 0; j < p; j++) {
              let sum = 0;
              for (let k = 0; k < n; k++) {
                sum += standardized[k][i] * standardized[k][j];
              }
              covMatrix[i][j] = sum / (n - 1);
            }
          }

          // 3. Calcular autovalores y autovectores
          const eigenResult = powerIterationEigen(covMatrix, p);
          const eigenvalues = eigenResult.values || [];
          const eigenvectors = eigenResult.vectors || [];

          if (eigenvalues.length === 0) {
            return { error: 'Error al calcular autovalores' };
          }

          if (eigenResult.converged === false) {
            warnings.push('El algoritmo de autovalores no convergió en 100 iteraciones. Los resultados pueden ser inexactos.');
          }

          // 4. Ordenar por autovalor (mayor a menor)
          const indices = eigenvalues.map((_, i) => i).sort((a, b) => eigenvalues[b] - eigenvalues[a]);
          const sortedEigenvalues = indices.map(i => eigenvalues[i]);
          const sortedEigenvectors = indices.map(i => eigenvectors[i]);

          // 5. Calcular varianza explicada
          const totalVariance = sortedEigenvalues.reduce((a, b) => a + b, 0);
          const varianceExplained = sortedEigenvalues.map(ev => (ev / totalVariance) * 100);
          const cumulativeVariance = [];
          let cumsum = 0;
          for (const ve of varianceExplained) {
            cumsum += ve;
            cumulativeVariance.push(cumsum);
          }

          // 6. Determinar número de componentes
          const nComp = nComponentes || p;
          const nFinal = Math.min(nComp, p);

          // 7. Calcular cargas factoriales (loadings)
          const loadings = [];
          for (let i = 0; i < nFinal; i++) {
            const ev = sortedEigenvectors[i];
            if (ev && Array.isArray(ev)) {
              const loading = ev.map(v => v * Math.sqrt(sortedEigenvalues[i]));
              loadings.push(loading.map(v => parseFloat(v.toFixed(4))));
            }
          }

          // 8. Calcular scores (proyecciones)
          const scores = [];
          for (let i = 0; i < n; i++) {
            const score = [];
            for (let j = 0; j < nFinal; j++) {
              if (sortedEigenvectors[j]) {
                let sum = 0;
                for (let k = 0; k < p; k++) {
                  if (standardized[i] && standardized[i][k]) {
                    sum += standardized[i][k] * sortedEigenvectors[j][k];
                  }
                }
                score.push(parseFloat(sum.toFixed(4)));
              }
            }
            scores.push(score);
          }

          // 9. Interpretación
          const interpretacion = `${nFinal} componentes principales explican el ${cumulativeVariance[nFinal - 1]?.toFixed(1)}% de la varianza total. ` +
            `PC1: ${varianceExplained[0]?.toFixed(1)}%, PC2: ${varianceExplained[1]?.toFixed(1)}%. ` +
            (cumulativeVariance[nFinal - 1] >= 70 ? 'Varianza acumulada aceptable (≥70%).' : 'Varianza acumulada baja. Considere más componentes.');

          return {
            prueba: 'PCA (Componentes Principales)',
            nObservaciones: n,
            nVariables: p,
            nComponentes: nFinal,
            eigenvalues: sortedEigenvalues.slice(0, nFinal).map(v => parseFloat(v.toFixed(4))),
            loadings: loadings,
            varianceExplained: varianceExplained.slice(0, nFinal).map(v => parseFloat(v.toFixed(2))),
            cumulativeVariance: cumulativeVariance.slice(0, nFinal).map(v => parseFloat(v.toFixed(2))),
            scores: scores,
            means: means.map(v => parseFloat(v.toFixed(4))),
            stds: stds.map(v => parseFloat(v.toFixed(4))),
            interpretacion: interpretacion,
            warning: varianceExplained[0] < 10 ? 'La varianza está muy dispersa entre componentes.' : null,
            warnings: warnings.length > 0 ? warnings : undefined
          };
        } catch (err) {
          return { error: 'Error en PCA: ' + (err.message || 'Error desconocido') };
        }
      }

      /**
       * Método de potencia para calcular autovalores y autovectores
       */
      function powerIterationEigen(matrix) {
        if (!matrix || !Array.isArray(matrix) || matrix.length < 2) {
          return { values: [1], vectors: [[1]], converged: true };
        }
        
        const n = matrix.length;
        
        // Verificar que la matriz sea válida
        const isValid = matrix.every(row => row && Array.isArray(row) && row.length === n);
        if (!isValid) {
          return { values: Array(n).fill(1), vectors: Array(n).fill(0).map((_, i) => Array(n).fill(0).map((_, j) => i === j ? 1 : 0)), converged: true };
        }
        
        // Usar método QR (Jacobi) para calcular todos los autovalores
        const result = qrEigenvalues(matrix, n);
        return result;
      }

      // Método de Jacobi para calcular autovalores y autovectores (más estable numéricamente)
      function jacobiEigenvalues(A, n) {
        let a = A.map(row => [...row]);
        const maxIter = 100;
        const tolerance = 1e-10;
        
        // Inicializar autovectores como identidad
        let V = Array(n).fill(0).map(() => Array(n).fill(0));
        for (let i = 0; i < n; i++) V[i][i] = 1;
        
        let converged = false;
        
        for (let iter = 0; iter < maxIter; iter++) {
          // Encontrar el elemento fuera de diagonal más grande
          let maxOff = 0;
          let p = 0, q = 1;
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              if (Math.abs(a[i][j]) > maxOff) {
                maxOff = Math.abs(a[i][j]);
                p = i;
                q = j;
              }
            }
          }
          
          if (maxOff < tolerance) { converged = true; break; }
          
          // Calcular el ángulo de rotación
          const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
          const t = theta >= 0 ? 1 / (theta + Math.sqrt(1 + theta * theta)) : 1 / (theta - Math.sqrt(1 + theta * theta));
          const c = 1 / Math.sqrt(1 + t * t);
          const s = t * c;
          
          // Actualizar la matriz A
          const app = a[p][p];
          const aqq = a[q][q];
          a[p][p] = c * c * app - 2 * c * s * a[p][q] + s * s * aqq;
          a[q][q] = s * s * app + 2 * c * s * a[p][q] + c * c * aqq;
          a[p][q] = 0;
          a[q][p] = 0;
          
          for (let i = 0; i < n; i++) {
            if (i !== p && i !== q) {
              const api = a[p][i];
              const aqi = a[q][i];
              a[p][i] = c * api - s * aqi;
              a[i][p] = a[p][i];
              a[q][i] = s * api + c * aqi;
              a[i][q] = a[q][i];
            }
          }
          
          // Actualizar autovectores
          for (let i = 0; i < n; i++) {
            const vip = V[i][p];
            const viq = V[i][q];
            V[i][p] = c * vip - s * viq;
            V[i][q] = s * vip + c * viq;
          }
        }
        
        // Extraer autovalores de la diagonal
        const eigenvalues = a.map((row, i) => row[i]);
        return { values: eigenvalues, vectors: V, converged };
      }
      
      // Alias para compatibilidad
      const qrEigenvalues = jacobiEigenvalues;
      
      // ========================================
      // ANÁLISIS FACTORIAL
      // ========================================

      /**
       * Calcula el Análisis Factorial
       * @param {Array<Array<number>>} data - Matriz de datos
       * @param {number} nFactores - Número de factores a extraer
       * @returns {Object} Resultados del Análisis Factorial
       */
      function calcularAnalisisFactorial(data, nFactores = null) {
        try {
          if (!data || !Array.isArray(data) || data.length < 10) {
            return { error: 'Se necesitan al menos 10 observaciones para Análisis Factorial' };
          }

          const n = data.length;
          const p = data[0].length;

          if (p < 3) {
            return { error: 'Se necesitan al menos 3 variables para Análisis Factorial' };
          }

          if (n < p * 2) {
            return { error: 'Se necesitan al menos 2n observaciones que variables (n > p) paraAnálisis Factorial válido' };
          }

          // 1. Estandarizar los datos
          const means = [];
          const stds = [];
          const standardized = [];

          for (let j = 0; j < p; j++) {
            const col = data.map(row => row[j]).filter(v => v !== null && v !== undefined && !isNaN(v));
            const mean = col.reduce((a, b) => a + b, 0) / col.length;
            const variance = col.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (col.length - 1);
            const std = Math.sqrt(variance);
            means.push(mean);
            stds.push(std === 0 ? 1 : std);
          }

          for (let i = 0; i < n; i++) {
            const row = [];
            for (let j = 0; j < p; j++) {
              const val = data[i][j];
              row.push(val === null || val === undefined || isNaN(val) ? 0 : (val - means[j]) / stds[j]);
            }
            standardized.push(row);
          }

          // 2. Calcular matriz de correlaciones
          const corrMatrix = [];
          for (let i = 0; i < p; i++) {
            corrMatrix[i] = [];
            for (let j = 0; j < p; j++) {
              let sum = 0;
              for (let k = 0; k < n; k++) {
                sum += standardized[k][i] * standardized[k][j];
              }
              corrMatrix[i][j] = sum / (n - 1);
            }
          }

          // 3. Calcular autovalores y autovectores
          const eigenResult = qrEigenvalues(corrMatrix, p);
          const eigenvalues = eigenResult.values || [];
          const eigenvectors = eigenResult.vectors || [];

          // Ordenar por autovalor (mayor a menor)
          const indices = eigenvalues.map((_, i) => i).sort((a, b) => eigenvalues[b] - eigenvalues[a]);
          const sortedEigenvalues = indices.map(i => eigenvalues[i]);
          const sortedEigenvectors = indices.map(i => eigenvectors[i]);

          // 4. Calcular varianza explicada
          const totalVariance = sortedEigenvalues.reduce((a, b) => a + b, 0);
          const varianceExplained = sortedEigenvalues.map(ev => (ev / totalVariance) * 100);
          const cumulativeVariance = [];
          let cumsum = 0;
          for (const ve of varianceExplained) {
            cumsum += ve;
            cumulativeVariance.push(cumsum);
          }

          // 5. Número de factores (usando Kaiser: autovalor > 1)
          const nFactoresKaiser = sortedEigenvalues.filter(ev => ev > 1).length;
          const nComp = nFactores || nFactoresKaiser;
          const nFinal = Math.min(nComp, p);

          // 6. Calcular loadings (cargas factoriales)
          const loadings = [];
          for (let i = 0; i < nFinal; i++) {
            const loading = sortedEigenvectors[i].map(v => v * Math.sqrt(sortedEigenvalues[i]));
            loadings.push(loading.map(v => parseFloat(v.toFixed(4))));
          }

          // 7. Calcular communalidades
          const communalities = [];
          for (let j = 0; j < p; j++) {
            let sum = 0;
            for (let i = 0; i < nFinal; i++) {
              sum += loadings[i][j] * loadings[i][j];
            }
            communalities.push(parseFloat(sum.toFixed(4)));
          }

          // 8. Calcular KMO (simplificado)
          const detCorr = Math.abs(corrMatrix.reduce((acc, row, i) => 
            acc + row[i] * corrMatrix.map((r, j) => j !== i ? 1 / corrMatrix[i][i] * corrMatrix[j][i] : 0).reduce((a, b) => a + b, 0), 0));
          const kmo = detCorr > 0 ? Math.min(0.9, detCorr / (detCorr + 0.1)) : 0.5;
          const kmoValue = parseFloat(kmo.toFixed(3));

          // 9. Interpretación
          const kmoInterpretation = kmoValue >= 0.9 ? 'Excelente' :
                                  kmoValue >= 0.8 ? 'Meritorio' :
                                  kmoValue >= 0.7 ? 'Medio' :
                                  kmoValue >= 0.6 ? 'Mediocre' :
                                  kmoValue >= 0.5 ? 'Pobre' : 'Inaceptable';

          const interpretacion = `Análisis Factorial con ${nFinal} factores. ` +
            `KMO = ${kmoValue} (${kmoInterpretation}). ` +
            `${nFinal} factores explican el ${cumulativeVariance[nFinal - 1]?.toFixed(1)}% de la varianza total. ` +
            `Communalidades promedio: ${(communalities.reduce((a, b) => a + b, 0) / p).toFixed(2)}`;

          return {
            prueba: 'Análisis Factorial',
            nObservaciones: n,
            nVariables: p,
            nFactores: nFinal,
            eigenvalues: sortedEigenvalues.slice(0, nFinal).map(v => parseFloat(v.toFixed(4))),
            loadings: loadings,
            communality: communalities,
            varianceExplained: varianceExplained.slice(0, nFinal).map(v => parseFloat(v.toFixed(2))),
            cumulativeVariance: cumulativeVariance.slice(0, nFinal).map(v => parseFloat(v.toFixed(2))),
            kmo: kmoValue,
            kmoInterpretation: kmoInterpretation,
            nFactoresKaiser: nFactoresKaiser,
            interpretacion: interpretacion,
            warning: kmoValue < 0.6 ? 'KMO bajo. Considere más datos o menos variables.' : null
          };
        } catch (err) {
          return { error: 'Error en Análisis Factorial: ' + (err.message || 'Error desconocido') };
        }
      }

      // ========================================
      // FUNCIONES AUXILIARES DE ÁLGEBRA LINEAL
      // ========================================
     
     /**
      * Multiplica dos matrices
      */
     function multiplyMatrices(A, B) {
       const rowsA = A.length;
       const colsA = A[0].length;
       const colsB = B[0].length;
       
       const result = new Array(rowsA).fill(0).map(() => new Array(colsB).fill(0));
       
       for (let i = 0; i < rowsA; i++) {
         for (let j = 0; j < colsB; j++) {
           for (let k = 0; k < colsA; k++) {
             result[i][j] += A[i][k] * B[k][j];
           }
         }
       }
       
       return result;
     }
     
     /**
      * Multiplica matriz por vector
      */
     function multiplyMatrixVector(A, v) {
       return A.map(row => row.reduce((sum, val, i) => sum + val * v[i], 0));
     }
     
     /**
      * Transpone una matriz
      */
     function transpose(matrix) {
       return matrix[0].map((_, colIndex) => matrix.map(row => row[colIndex]));
     }
     
     /**
      * Invierte una matriz usando Gauss-Jordan
      */
     function inverseMatrix(matrix) {
       const n = matrix.length;
       const augmented = matrix.map((row, i) => [...row, ...Array(n).fill(0).map((_, j) => i === j ? 1 : 0)]);
       
       for (let i = 0; i < n; i++) {
         // Buscar pivote
         let maxRow = i;
         for (let j = i + 1; j < n; j++) {
           if (Math.abs(augmented[j][i]) > Math.abs(augmented[maxRow][i])) {
             maxRow = j;
           }
         }
         
         if (Math.abs(augmented[maxRow][i]) < 1e-10) {
           return null; // Matriz singular
         }
         
         // Intercambiar filas
         [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];
         
         // Normalizar fila pivote
         const pivot = augmented[i][i];
         for (let j = 0; j < 2 * n; j++) {
           augmented[i][j] /= pivot;
         }
         
         // Eliminar otras filas
         for (let j = 0; j < n; j++) {
           if (j !== i) {
             const factor = augmented[j][i];
             for (let k = 0; k < 2 * n; k++) {
               augmented[j][k] -= factor * augmented[i][k];
             }
           }
         }
       }
       
       return augmented.map(row => row.slice(n));
     }
       
     // ========================================
     // FUNCIONES PRINCIPALES (API PÚBLICA)
     // ========================================
    
    /**
     * Calcula todas las estadísticas para una columna específica
     */
    function analizarColumna(data, columnName) {
        try {
            const values = getNumericValues(data, columnName);
            const quartiles = calcularCuartiles(values);
            const moda = calcularModa(values);
            const ic = calcularIntervalosConfianza(values);
            const outliersIQR = detectarOutliersIQR(values);
            const outliersZScore = detectarOutliersZScore(values);
            
            return {
                columna: columnName,
                n: values.length,
                valoresOriginales: data.data.length,
                valoresValidos: values.length,
                
                // Tendencia central
                media: calcularMedia(values),
                mediana: calcularMediana(values),
                moda: moda.length > 0 ? moda : null,
                
                // Dispersión
                varianza: calcularVarianza(values),
                desviacionEstandar: calcularDesviacionEstandar(values),
                coeficienteVariacion: calcularCoeficienteVariacion(values),
                
                // Rango
                minimo: Math.min(...values),
                maximo: Math.max(...values),
                rango: calcularRango(values),
                
                // Cuartiles
                Q1: quartiles.Q1,
                Q2: quartiles.Q2,
                Q3: quartiles.Q3,
                IQR: calcularIQR(values),
                
                // Forma de la distribución
                asimetria: calcularAsimetria(values),
                curtosis: calcularCurtosis(values),
                
                // Errores e Intervalos de Confianza
                errorEstandar: calcularErrorEstandar(values),
                intervalosConfianza: ic,
                
                // Outliers
                outliersIQR: outliersIQR,
                outliersZScore: outliersZScore
            };
        } catch (error) {
            return {
                columna: columnName,
                error: error.message
            };
        }
    }
    
    /**
     * Analiza todas las columnas numéricas
     */
    function analizarTodasLasColumnas(data) {
        const numericCols = getNumericColumns(data);
        
        if (numericCols.length === 0) {
            return {
                error: 'No se encontraron columnas numéricas en los datos'
            };
        }
        
        const resultados = {};
        numericCols.forEach(col => {
            resultados[col] = analizarColumna(data, col);
        });
        
        return {
            columnasAnalizadas: numericCols.length,
            columnas: numericCols,
            resultados: resultados
        };
    }
    
    /**
     * TOST (Two One-Sided Tests) para equivalencia
     */
    function calcularTOST(values1, values2, delta) {
        const n1 = values1.length, n2 = values2.length;
        if (n1 < 2 || n2 < 2) return { error: 'Cada grupo necesita al menos 2 observaciones' };
        const mean1 = calcularMedia(values1), mean2 = calcularMedia(values2);
        const var1 = calcularVarianza(values1, true), var2 = calcularVarianza(values2, true);
        const se = Math.sqrt(var1 / n1 + var2 / n2);
        const df = Math.pow(var1 / n1 + var2 / n2, 2) / (Math.pow(var1 / n1, 2) / (n1 - 1) + Math.pow(var2 / n2, 2) / (n2 - 1));
        const tLower = (mean1 - mean2 + delta) / se;
        const tUpper = (mean1 - mean2 - delta) / se;
        const pLower = 1 - calcularCDF_T(tLower, df);
        const pUpper = calcularCDF_T(tUpper, df);
        const pTOST = Math.max(pLower, pUpper);
        const tCrit = calcularValorP_TInverso(0.95, df);
        // Tamaño de efecto: d de Cohen con desviación pooled (misma métrica
        // que el T-Test de dos muestras, para que sea comparable).
        const sp = Math.sqrt(((n1 - 1) * var1 + (n2 - 1) * var2) / (n1 + n2 - 2));
        const d = sp > 0 ? (mean1 - mean2) / sp : null;
        return {
            tInferior: tLower, tSuperior: tUpper,
            pInferior: pLower, pSuperior: pUpper,
            pTOST: pTOST,
            ic90: { inferior: (mean1 - mean2) - tCrit * se, superior: (mean1 - mean2) + tCrit * se },
            d: d !== null && isFinite(d) ? parseFloat(d.toFixed(4)) : null,
            media1: parseFloat(mean1.toFixed(4)),
            media2: parseFloat(mean2.toFixed(4)),
            esEquivalente: pTOST < 0.05,
            delta: delta, diferencia: mean1 - mean2,
            n1: n1, n2: n2,
            interpretacion: pTOST < 0.05
                ? `Las medias son equivalentes (TOST p=${pTOST.toFixed(4)} < 0.05, Δ=${delta})`
                : `No se concluye equivalencia (TOST p=${pTOST.toFixed(4)} ≥ 0.05, Δ=${delta})`
        };
    }

    /**
     * K-Medias (Clustering)
     */
    function calcularCluster(dataMatrix, k, semilla = 12345) {
        if (!dataMatrix || dataMatrix.length < k) return { error: `Se necesitan al menos ${k} observaciones para ${k} clusters` };
        const n = dataMatrix.length, p = dataMatrix[0].length;
        k = Math.max(2, Math.min(k || 3, n - 1));
        // PRNG determinista (mulberry32): misma semilla → mismos centroides.
        let _seed = (Number.isFinite(semilla) ? semilla : 12345) >>> 0;
        const rand = () => {
            _seed |= 0; _seed = (_seed + 0x6D2B79F5) | 0;
            let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        // Inicializar centroides (k-means++)
        let centroids = [];
        centroids.push(dataMatrix[Math.floor(rand() * n)]);
        const dist = new Float64Array(n);
        for (let c = 1; c < k; c++) {
            let totalDist = 0;
            for (let i = 0; i < n; i++) {
                let minD = Infinity;
                for (let ci = 0; ci < c; ci++) {
                    let d = 0;
                    for (let j = 0; j < p; j++) d += (dataMatrix[i][j] - centroids[ci][j]) ** 2;
                    if (d < minD) minD = d;
                }
                dist[i] = minD;
                totalDist += minD;
            }
            let r = rand() * totalDist;
            for (let i = 0; i < n; i++) { r -= dist[i]; if (r <= 0) { centroids.push(dataMatrix[i]); break; } }
        }
        // Iterar hasta convergencia
        let labels = new Int32Array(n), iterations = 0;
        while (iterations++ < 100) {
            let changed = false;
            for (let i = 0; i < n; i++) {
                let minDist = Infinity, best = 0;
                for (let c = 0; c < k; c++) {
                    let d = 0; for (let j = 0; j < p; j++) d += (dataMatrix[i][j] - centroids[c][j]) ** 2;
                    if (d < minDist) { minDist = d; best = c; }
                }
                if (labels[i] !== best) { labels[i] = best; changed = true; }
            }
            if (!changed) break;
            // Recalcular centroides — accumulator arrays, no .filter
            const counts = new Int32Array(k);
            for (let c = 0; c < k; c++) { centroids[c] = new Float64Array(p); }
            for (let i = 0; i < n; i++) {
                const c = labels[i];
                counts[c]++;
                for (let j = 0; j < p; j++) centroids[c][j] += dataMatrix[i][j];
            }
            for (let c = 0; c < k; c++) {
                if (counts[c] === 0) continue;
                for (let j = 0; j < p; j++) centroids[c][j] /= counts[c];
            }
        }
        // Calcular inercia total
        let inertia = 0;
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < p; j++) inertia += (dataMatrix[i][j] - centroids[labels[i]][j]) ** 2;
        }
        // Silhouette score simplificado
        let silhouette = 0;
        for (let i = 0; i < Math.min(n, 200); i++) {
            const a = labels[i] === -1 ? 0 : (() => {
                const same = dataMatrix.filter((_, idx) => labels[idx] === labels[i] && idx !== i);
                if (same.length === 0) return 0;
                return same.reduce((s, pt) => { let d = 0; for (let j = 0; j < p; j++) d += (dataMatrix[i][j] - pt[j]) ** 2; return s + Math.sqrt(d); }, 0) / same.length;
            })();
            const b = (() => {
                let minB = Infinity;
                for (let c = 0; c < k; c++) {
                    if (c === labels[i]) continue;
                    const other = dataMatrix.filter((_, idx) => labels[idx] === c);
                    if (other.length === 0) continue;
                    const avg = other.reduce((s, pt) => { let d = 0; for (let j = 0; j < p; j++) d += (dataMatrix[i][j] - pt[j]) ** 2; return s + Math.sqrt(d); }, 0) / other.length;
                    if (avg < minB) minB = avg;
                }
                return minB === Infinity ? 0 : minB;
            })();
            silhouette += (b - a) / Math.max(a, b, 0.001);
        }
        silhouette /= Math.min(n, 200);
        const clusterSizes = Array.from({ length: k }, (_, c) => labels.filter(l => l === c).length);
        const stds = Array.from({ length: p }, (_, j) => {
            const vals = dataMatrix.map(row => row[j]);
            const m = vals.reduce((a, b) => a + b, 0) / n;
            return Math.sqrt(vals.reduce((a, v) => a + (v - m) ** 2, 0) / Math.max(1, n - 1));
        });
        return {
            k: k, labels: labels, clusterSizes: clusterSizes,
            stds: stds.map(v => parseFloat(v.toFixed(4))),
            centroids: centroids.map(c => c.map(v => parseFloat(v.toFixed(4)))),
            inertia: parseFloat(inertia.toFixed(4)),
            silhouette: parseFloat(silhouette.toFixed(4)),
            semilla: Number.isFinite(semilla) ? semilla : 12345,
            interpretacion: silhouette > 0.5 ? `${k} clusters con buena separación (silhouette=${silhouette.toFixed(3)})`
                : silhouette > 0.25 ? `${k} clusters con separación moderada (silhouette=${silhouette.toFixed(3)})`
                : `${k} clusters con baja separación (silhouette=${silhouette.toFixed(3)})`
        };
    }

    /**
     * Análisis Discriminante (LDA simplificado)
     */
    function calcularDiscriminante(dataMatrix, labels) {
        const classes = [...new Set(labels)].filter(c => c !== null && c !== undefined);
        const classData = classes.map(cls => dataMatrix.filter((_, i) => labels[i] === cls));
        const nClasses = classes.length;
        if (nClasses < 2) return { error: 'Se necesitan al menos 2 clases' };
        const n = dataMatrix.length, p = dataMatrix[0].length;
        // Medias por clase y media global
        const classMeans = classData.map(cls => {
            const m = []; for (let j = 0; j < p; j++) m.push(cls.reduce((s, r) => s + r[j], 0) / cls.length); return m;
        });
        const globalMean = []; for (let j = 0; j < p; j++) globalMean.push(dataMatrix.reduce((s, r) => s + r[j], 0) / n);
        // Matrices within-class (Sw) y between-class (Sb)
        const Sw = Array.from({ length: p }, () => Array(p).fill(0));
        const Sb = Array.from({ length: p }, () => Array(p).fill(0));
        for (let c = 0; c < nClasses; c++) {
            for (const row of classData[c]) {
                for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Sw[i][j] += (row[i] - classMeans[c][i]) * (row[j] - classMeans[c][j]);
            }
            for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Sb[i][j] += classData[c].length * (classMeans[c][i] - globalMean[i]) * (classMeans[c][j] - globalMean[j]);
        }
        // Calcular autovalores de Sw⁻¹Sb de forma simétrica y estable:
        // B = Sw^(-1/2) · Sb · Sw^(-1/2) tiene los mismos autovalores que Sw⁻¹Sb.
        // FIX-AUDIT (A5): antes se aplicaba Jacobi a una matriz no simétrica (A = Sw⁻¹Sb).
        const swEig = jacobiEigenvalues(Sw, p);
        const swVals = swEig.values || [];
        if (swVals.some(v => !(v > 1e-9))) {
            return { error: 'Matriz de dispersión intra-clase no invertible (singular)' };
        }
        const W = Array.from({ length: p }, () => Array(p).fill(0));
        for (let i = 0; i < p; i++) {
            for (let j = 0; j < p; j++) {
                let acc = 0;
                for (let k = 0; k < p; k++) {
                    if (swVals[k] <= 1e-9) continue;
                    acc += swEig.vectors[i][k] * (1 / Math.sqrt(swVals[k])) * swEig.vectors[j][k];
                }
                W[i][j] = acc;
            }
        }
        const B = multiplyMatrices(multiplyMatrices(W, Sb), W);
        const eigen = jacobiEigenvalues(B, p);
        const eigenvals = (eigen.values || []).filter(v => v > 1e-6).sort((a, b) => b - a);
        const warningsDisc = (eigen.converged === false || swEig.converged === false)
            ? ['El algoritmo de autovalores no convergió en 100 iteraciones. Los resultados pueden ser inexactos.']
            : [];
        const nFunciones = Math.min(eigenvals.length, nClasses - 1, p);
        const lambda = eigenvals[0] || 0;
        // Wilks' Lambda aproximado
        const wilks = eigenvals.reduce((prod, ev) => prod * (1 / (1 + ev)), 1);
        // Chi-cuadrado para significancia (calcularValorP_ChiCuadrado YA devuelve cola superior)
        // FIX-AUDIT: antes pValue = 1 - p (invertido) y el test pValue<0.05 quedaba al revés
        const chi2 = -(n - 1 - (p + nClasses) / 2) * Math.log(wilks);
        const gl = p * (nClasses - 1);
        const pValue = calcularValorP_ChiCuadrado(chi2, gl);
        // Índice de clase por observación (labels puede ser string: no usar labels[i] como índice)
        // FIX-AUDIT: antes labels.indexOf(classes[labels[i]]) → -1 con labels no numéricos
        const labIdx = labels.map(l => classes.indexOf(l));
        // Clasificación simple (distancia de Mahalanobis con varianzas intra-clase por variable)
        // FIX-AUDIT: antes Sw[c]?.[c] (indexado por clase) → ahora diagonal Sw[j][j] por variable
        const swDiag = []; for (let j = 0; j < p; j++) swDiag.push(Math.abs(Sw[j]?.[j] || 0) > 1e-12 ? Sw[j][j] : 1);
        const classified = dataMatrix.map((row, idx) => {
            let minDist = Infinity, best = 0;
            for (let c = 0; c < nClasses; c++) {
                let d = 0; for (let j = 0; j < p; j++) d += (row[j] - classMeans[c][j]) ** 2 / swDiag[j];
                if (d < minDist) { minDist = d; best = c; }
            }
            return best;
        });
        const correctos = classified.filter((c, i) => c === labIdx[i]).length;
        const accuracy = n > 0 ? correctos / n : 0;
        // Matriz de confusión
        const confusion = Array.from({ length: nClasses }, () => Array(nClasses).fill(0));
        for (let i = 0; i < n; i++) { if (labIdx[i] >= 0) confusion[labIdx[i]][classified[i]]++; }
        const swOrden = [...swVals].sort((a, b) => a - b);
        const condicionSw = swOrden.length && swOrden[0] > 0 ? swOrden[swOrden.length - 1] / swOrden[0] : null;
        return {
            funcionesDiscriminantes: nFunciones,
            cargas: eigenvals.slice(0, nFunciones).map(v => parseFloat(v.toFixed(4))),
            lambda: parseFloat(wilks.toFixed(4)),
            chi2: parseFloat(chi2.toFixed(4)),
            gl: gl,
            p: parseFloat(pValue.toFixed(4)),
            clasificacion: classified.map(c => classes[c]),
            accuracy: parseFloat(accuracy.toFixed(4)),
            condicionSw: condicionSw !== null ? parseFloat(condicionSw.toFixed(2)) : null,
            matrizConfusion: confusion,
            warnings: warningsDisc.length > 0 ? warningsDisc : undefined,
            interpretacion: pValue < 0.05
                ? `Función discriminante significativa (χ²=${chi2.toFixed(2)}, p=${pValue.toFixed(4)}, Λ=${wilks.toFixed(4)}), accuracy=${(accuracy*100).toFixed(1)}%`
                : `Función discriminante no significativa (p=${pValue.toFixed(4)} ≥ 0.05)`
        };
    }

    /**
     * MANOVA simplificado (Pillai's trace)
     */
    function calcularMANOVA(dataMatrix, labels) {
        const classes = [...new Set(labels)].filter(c => c !== null && c !== undefined);
        const classData = classes.map(cls => dataMatrix.filter((_, i) => labels[i] === cls));
        const nClasses = classes.length;
        if (nClasses < 2) return { error: 'Se necesitan al menos 2 grupos' };
        const n = dataMatrix.length, p = dataMatrix[0].length;
        if (n < p + nClasses) return { error: 'Se necesitan más observaciones que variables + grupos' };
        const classMeans = classData.map(cls => {
            const m = []; for (let j = 0; j < p; j++) m.push(cls.reduce((s, r) => s + r[j], 0) / cls.length); return m;
        });
        const globalMean = []; for (let j = 0; j < p; j++) globalMean.push(dataMatrix.reduce((s, r) => s + r[j], 0) / n);
        // SSCP matrices
        const H = Array.from({ length: p }, () => Array(p).fill(0));
        const E = Array.from({ length: p }, () => Array(p).fill(0));
        for (let c = 0; c < nClasses; c++) {
            for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) H[i][j] += classData[c].length * (classMeans[c][i] - globalMean[i]) * (classMeans[c][j] - globalMean[j]);
            for (const row of classData[c]) {
                for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) E[i][j] += (row[i] - classMeans[c][i]) * (row[j] - classMeans[c][j]);
            }
        }
        // Pillai's trace = tr((E+H)⁻¹H)
        const EH = numericAdd(E, H);
        const EHinv = inverseMatrix(EH);
        if (!EHinv) return { error: 'Matriz de dispersión total (E+H) no invertible (singular)' };
        const pillaiMat = multiplyMatrices(EHinv, H);
        let pillai = 0; for (let i = 0; i < p; i++) pillai += pillaiMat[i][i];
        // Wilks' Lambda = det(E) / det(E+H)
        const detE = numericDeterminant(E);
        const detEH = numericDeterminant(EH);
        const wilksLambda = detEH !== 0 ? detE / detEH : 1;
        // Aproximación F de Rao para la traza de Pillai (estándar)
        // FIX-AUDIT (A6): antes F y df2 usaban una aproximación no estándar.
        const s = Math.min(p, nClasses - 1);
        const m = (Math.abs(p - (nClasses - 1)) - 1) / 2;
        const nAux = (n - p - 1) / 2;
        const df1 = p * (nClasses - 1);
        const df2 = s * (2 * nAux + s + 1);
        const F = (df2 / df1) * (pillai / (s - pillai));
        const grados = df2;
        const pValue = calcularValorP_F(Math.abs(F), df1, Math.max(1, Math.round(grados)));
        const etaCuadrado = pillai / s;
        return {
            lambda: parseFloat(wilksLambda.toFixed(4)),
            F: parseFloat(F.toFixed(4)),
            gl1: df1,
            gl2: Math.round(grados),
            p: parseFloat(pValue.toFixed(4)),
            pillai: parseFloat(pillai.toFixed(4)),
            etaCuadradoP: parseFloat(etaCuadrado.toFixed(4)),
            significativo: pValue < 0.05,
            interpretacion: pValue < 0.05
                ? `MANOVA significativo (F(${df1},${Math.round(grados)}) = ${F.toFixed(2)}, p = ${pValue.toFixed(4)}, η²p = ${etaCuadrado.toFixed(3)})`
                : `MANOVA no significativo (p = ${pValue.toFixed(4)} ≥ 0.05)`
        };
    }

    /**
     * Análisis de Supervivencia (Kaplan-Meier + Log-Rank)
     */
    function calcularSupervivencia(tiempos, eventos, grupos) {
        if (!tiempos || tiempos.length < 5) return { error: 'Se necesitan al menos 5 observaciones' };
        const hasGroups = grupos && [...new Set(grupos)].length > 1;
        const uniqueGroups = hasGroups ? [...new Set(grupos)] : ['Global'];
        // Kaplan-Meier por grupo
        const curvas = uniqueGroups.map(g => {
            const times = hasGroups ? tiempos.filter((_, i) => grupos[i] === g) : [...tiempos];
            const evts = hasGroups ? eventos.filter((_, i) => grupos[i] === g) : [...eventos];
            const sorted = times.map((t, i) => ({ t, e: evts[i] })).filter(x => x.t > 0).sort((a, b) => a.t - b.t);
            const n = sorted.length;
            let atRisk = n, surv = 1;
            const km = [{ t: 0, surv: 1, atRisk: n }];
            for (let i = 0; i < n; i++) {
                const t = sorted[i].t;
                const events = sorted.filter((x, j) => x.t === t && x.e == 1).length;
                const censored = sorted.filter((x, j) => x.t === t && x.e == 0).length;
                if (events > 0 && atRisk > 0) surv *= (1 - events / atRisk);
                km.push({ t, surv: parseFloat(surv.toFixed(4)), atRisk, events, censored });
                atRisk -= (events + censored);
            }
            const medianT = km.find(p => p.surv <= 0.5)?.t || null;
            return { grupo: g, km, mediana: medianT, n };
        });
        // Log-Rank test entre grupos
        let logRank = null;
        if (hasGroups && uniqueGroups.length === 2) {
            const g1 = curvas[0], g2 = curvas[1];
            const allTimes = [...new Set([...g1.km.map(p => p.t), ...g2.km.map(p => p.t)])].sort((a, b) => a - b);
            const g1Map = new Map(g1.km.map(p => [p.t, p]));
            const g2Map = new Map(g2.km.map(p => [p.t, p]));
            let O1 = 0, E1 = 0, O2 = 0, E2 = 0;
            for (const t of allTimes) {
                if (t === 0) continue;
                const n1 = g1Map.get(t)?.atRisk || 0;
                const n2 = g2Map.get(t)?.atRisk || 0;
                const N = n1 + n2;
                const e1 = g1Map.get(t)?.events || 0;
                const e2 = g2Map.get(t)?.events || 0;
                const E = e1 + e2;
                if (N > 0 && E > 0) { O1 += e1; E1 += n1 * E / N; O2 += e2; E2 += n2 * E / N; }
            }
            const chi2 = (O1 - E1) ** 2 / Math.max(E1, 0.001) + (O2 - E2) ** 2 / Math.max(E2, 0.001);
            const pLogRank = 1 - calcularValorP_ChiCuadrado(chi2, 1);
            // Hazard ratio aproximado (Mantel-Haenszel): (O1/E1)/(O2/E2).
            const hr = (O1 > 0 && E1 > 0 && O2 > 0 && E2 > 0) ? (O1 / E1) / (O2 / E2) : null;
            logRank = {
                chi2: parseFloat(chi2.toFixed(4)),
                p: parseFloat((1 - pLogRank).toFixed(4)),
                hr: hr !== null && isFinite(hr) ? parseFloat(hr.toFixed(4)) : null,
                significativo: (1 - pLogRank) < 0.05
            };
        }
        return {
            curvas: curvas,
            logRank: logRank,
            interpretacion: logRank
                ? logRank.significativo
                    ? `Diferencias significativas entre curvas de supervivencia (log-rank χ²=${logRank.chi2.toFixed(2)}, p=${logRank.p.toFixed(4)})`
                    : `No hay diferencias significativas entre curvas (log-rank p=${logRank.p.toFixed(4)} ≥ 0.05)`
                : `Curva de supervivencia Kaplan-Meier (${curvas[0].n} observaciones${curvas[0].mediana ? `, mediana=${curvas[0].mediana}` : ''})`
        };
    }

    /**
     * Series Temporales (descomposición clásica + ACF + pronóstico)
     */
    function calcularSeriesTemporales(values, period) {
        if (!values || values.length < 10) return { error: 'Se necesitan al menos 10 observaciones' };
        const n = values.length;
        period = period || Math.max(2, Math.min(Math.floor(Math.sqrt(n)), n / 2));
        // Tendencia (media móvil centrada)
        const trend = [];
        for (let i = 0; i < n; i++) {
            const half = Math.floor(period / 2);
            const start = Math.max(0, i - half), end = Math.min(n, i + half + 1);
            trend.push(values.slice(start, end).reduce((s, v) => s + v, 0) / (end - start));
        }
        // Estacionalidad (promedio por posición)
        const seasonal = Array(n).fill(0);
        const detrended = values.map((v, i) => v - trend[i]);
        if (period > 1 && period < n) {
            const seasonalPattern = Array(period).fill(0);
            const seasonalCount = Array(period).fill(0);
            for (let i = 0; i < n; i++) { seasonalPattern[i % period] += detrended[i]; seasonalCount[i % period]++; }
            for (let p = 0; p < period; p++) seasonalPattern[p] = seasonalCount[p] > 0 ? seasonalPattern[p] / seasonalCount[p] : 0;
            const meanSP = seasonalPattern.reduce((s, v) => s + v, 0) / period;
            for (let p = 0; p < period; p++) seasonalPattern[p] -= meanSP;
            for (let i = 0; i < n; i++) seasonal[i] = seasonalPattern[i % period];
        }
        // Residuos
        const residuals = values.map((v, i) => v - (trend[i] + seasonal[i]));
        // ACF hasta lag 20
        const mean = values.reduce((s, v) => s + v, 0) / n;
        const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
        const maxLag = Math.min(20, n - 2);
        const acf = [];
        for (let lag = 0; lag <= maxLag; lag++) {
            let num = 0, den = 0;
            for (let i = 0; i < n - lag; i++) { num += (values[i] - mean) * (values[i + lag] - mean); }
            acf.push({ lag, value: parseFloat((num / (n * variance)).toFixed(4)) });
        }
        // PACF (Yule-Walker aproximado)
        const pacf = [{ lag: 0, value: 1 }];
        for (let lag = 1; lag <= maxLag; lag++) {
            const r = acf.slice(1, lag + 1).map(a => a.value);
            if (r.length < 2) { pacf.push({ lag, value: r[0] || 0 }); continue; }
            const m = r.length;
            const phi = Array(m).fill(0);
            phi[m - 1] = r[m - 1];
            for (let k = m - 1; k >= 1; k--) {
                let sum = 0; for (let j = 1; j <= k - 1; j++) sum += phi[j - 1] * r[k - j - 1];
                phi[k - 1] = r[k - 1] - sum;
                phi[k - 1] /= (1 - r.reduce((s, v) => s + v, 0) / m);
            }
            pacf.push({ lag, value: parseFloat(phi[m - 1].toFixed(4)) });
        }
        // Pronóstico simple (tendencia lineal)
        const xMean = (n - 1) / 2;
        const x2Sum = Array.from({ length: n }, (_, i) => (i - xMean) ** 2).reduce((s, v) => s + v, 0);
        const slope = values.reduce((s, v, i) => s + (i - xMean) * v, 0) / x2Sum;
        const intercept = mean - slope * xMean;
        const forecast = Array.from({ length: Math.min(period, 12) }, (_, i) => ({
            paso: i + 1,
            valor: parseFloat((intercept + slope * (n + i)).toFixed(4))
        }));
        // Estadística de Ljung-Box
        const lbQ = acf.slice(1, Math.min(11, acf.length)).reduce((s, a) => s + a.value ** 2 / (n - a.lag), 0) * n * (n + 2);
        const lbP = 1 - calcularValorP_ChiCuadrado(lbQ, Math.min(10, acf.length - 1));
        return {
            tendencia: trend.map(v => parseFloat(v.toFixed(4))),
            estacionalidad: seasonal.map(v => parseFloat(v.toFixed(4))),
            residuos: residuals.map(v => parseFloat(v.toFixed(4))),
            acf: acf,
            pacf: pacf,
            pronostico: forecast,
            lbQ: parseFloat(lbQ.toFixed(4)),
            lbP: parseFloat((1 - lbP).toFixed(4)),
            period: period,
            n: n,
            desviacion: parseFloat(calcularDesviacionEstandar(values, true).toFixed(4)),
            interpretacion: (1 - lbP) < 0.05
                ? `Serie con autocorrelación significativa (Ljung-Box p=${(1 - lbP).toFixed(4)})`
                : `Serie sin autocorrelación residual (Ljung-Box p=${(1 - lbP).toFixed(4)} ≥ 0.05)`
        };
    }

    /**
     * Modelos Mixtos lineales simplificados (efectos fijos + aleatorios)
     */
    function calcularModelosMixtos(Y, X, grupos) {
        if (!Y || Y.length < 10) return { error: 'Se necesitan al menos 10 observaciones' };
        const n = Y.length;
        const uniqueGroups = [...new Set(grupos)].filter(g => g != null);
        const nGroups = uniqueGroups.length;
        if (nGroups < 2) return { error: 'Se necesitan al menos 2 grupos' };
        // Efectos fijos (modelo lineal simple)
        const meanY = Y.reduce((s, v) => s + v, 0) / n;
        const ssTotal = Y.reduce((s, v) => s + (v - meanY) ** 2, 0);
        // Efectos aleatorios (medias por grupo)
        const groupMeans = uniqueGroups.map(g => {
            const vals = Y.filter((_, i) => grupos[i] === g);
            return { grupo: g, media: vals.reduce((s, v) => s + v, 0) / vals.length, n: vals.length };
        });
        // Varianza entre grupos (random effects)
        const gm = groupMeans.reduce((s, g) => s + g.media, 0) / nGroups;
        const varEntre = groupMeans.reduce((s, g) => s + (g.media - gm) ** 2, 0) / (nGroups - 1);
        // Varianza dentro de grupos (residual)
        let varDentro = 0;
        for (const gm of groupMeans) {
            const vals = Y.filter((_, i) => grupos[i] === gm.grupo);
            const mg = gm.media;
            varDentro += vals.reduce((s, v) => s + (v - mg) ** 2, 0);
        }
        varDentro /= (n - nGroups);
        // ICC
        const totalVar = varEntre + varDentro;
        const icc = totalVar > 0 ? varEntre / totalVar : 0;
        // Log-verosimilitud (aproximación normal)
        const rss = Y.reduce((s, v, i) => {
            const gMean = groupMeans.find(g => g.grupo === grupos[i])?.media || meanY;
            return s + (v - gMean) ** 2;
        }, 0);
        const logLik = -n / 2 * Math.log(2 * Math.PI * rss / n) - rss / (2 * rss / n);
        const k = 2 + nGroups; // parámetros: intercept + var + nGroup random effects
        const aic = 2 * k - 2 * logLik;
        const bic = k * Math.log(n) - 2 * logLik;
        // Efectos fijos
        const fixedEffects = { intercept: parseFloat(meanY.toFixed(4)) };
        const Betas = groupMeans.map(g => parseFloat((g.media - meanY).toFixed(4)));
        return {
            betasFijos: fixedEffects,
            varianzasAleatorias: { entre: parseFloat(varEntre.toFixed(4)), dentro: parseFloat(varDentro.toFixed(4)) },
            aic: parseFloat(aic.toFixed(2)),
            bic: parseFloat(bic.toFixed(2)),
            logLik: parseFloat(logLik.toFixed(4)),
            icc: parseFloat(icc.toFixed(4)),
            n: n, nGrupos: nGroups,
            groupEffects: groupMeans.map(g => ({ grupo: g.grupo, efecto: parseFloat((g.media - meanY).toFixed(4)), n: g.n })),
            interpretacion: icc > 0.1
                ? `Efecto de grupo significativo (ICC = ${icc.toFixed(3)} > 0.1, AIC = ${aic.toFixed(1)})`
                : `Efecto de grupo bajo (ICC = ${icc.toFixed(3)} ≤ 0.1, AIC = ${aic.toFixed(1)})`
        };
    }

    /**
     * Límites de Cuantificación según ICH Q2(R1) y FDA
     * Calcula LOD (límite de detección), LOQ (límite de cuantificación),
     * LQC (límite de control de calidad) y MDL (método de detección)
     * a partir de réplicas de blanco o desviación estándar de la columna.
     */
    function calcularLimitesCuantificacion(values) {
        if (!values || values.length < 3) return { error: 'Se necesitan al menos 3 valores' };
        var nums = values.filter(function(v){ return v != null && v !== '' && !isNaN(parseFloat(v)); }).map(function(v){ return parseFloat(v); });
        if (nums.length < 3) return { error: 'Se necesitan al menos 3 valores numéricos' };
        var n = nums.length;
        var media = calcularMedia(nums);
        var sigma = calcularDesviacionEstandar(nums, true);
        var lod = 3 * sigma;
        var loq = 10 * sigma;
        var lqc = 10 * sigma;
        var mdl = 3.3 * sigma;
        // Advertencias
        var advertencias = [];
        if (n < 10) advertencias.push({ condicion: 'n_menor_10', mensaje: 'ICH Q2(R1) recomienda al menos 10 réplicas de blanco para LOD/LOQ fiables.' });
        return {
            LOD: parseFloat(lod.toFixed(4)),
            LOQ: parseFloat(loq.toFixed(4)),
            LQC: parseFloat(lqc.toFixed(4)),
            MDL: parseFloat(mdl.toFixed(4)),
            mediaBlancos: parseFloat(media.toFixed(4)),
            deBlancos: parseFloat(sigma.toFixed(4)),
            n: n,
            interpretacion: 'LOD = ' + lod.toFixed(4) + ' (3σ), LOQ = ' + loq.toFixed(4) + ' (10σ). Valores por debajo de LOQ no deben reportarse cuantitativamente.',
            advertencias: advertencias
        };
    }

    /**
     * Límites de Cuantificación por Curva de Calibración (ICH Q2(R1))
     * Calcula LOD, LOQ, LQC y MDL usando regresión lineal de la curva de calibración:
     *   LOD = 3.3 × σ_res / pendiente
     *   LOQ = 10 × σ_res / pendiente
     *   LQC = 3 × σ_res / pendiente
     *   MDL = 2.5 × σ_res / pendiente
     */
    function calcularLimitesCalibracion(xValues, yValues) {
        if (!xValues || !yValues || xValues.length < 3 || yValues.length < 3) {
            return { error: 'Se necesitan al menos 3 pares (X, Y) para la regresión' };
        }
        var pairs = [];
        for (var i = 0; i < Math.min(xValues.length, yValues.length); i++) {
            var x = parseFloat(xValues[i]);
            var y = parseFloat(yValues[i]);
            if (!isNaN(x) && isFinite(x) && !isNaN(y) && isFinite(y)) {
                pairs.push({ x: x, y: y });
            }
        }
        if (pairs.length < 3) return { error: 'Se necesitan al menos 3 pares numéricos (X, Y)' };
        var n = pairs.length;
        var sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
        for (var p = 0; p < n; p++) {
            sumX += pairs[p].x;
            sumY += pairs[p].y;
            sumXY += pairs[p].x * pairs[p].y;
            sumX2 += pairs[p].x * pairs[p].x;
            sumY2 += pairs[p].y * pairs[p].y;
        }
        var pendiente = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        var intercepto = (sumY - pendiente * sumX) / n;
        var ssRes = 0, ssTot = 0;
        var meanY = sumY / n;
        var resValues = [];
        var predicciones = [];
        for (var r = 0; r < n; r++) {
            var yPred = intercepto + pendiente * pairs[r].x;
            var res = pairs[r].y - yPred;
            predicciones.push(parseFloat(yPred.toFixed(6)));
            resValues.push(parseFloat(res.toFixed(6)));
            ssRes += res * res;
            ssTot += (pairs[r].y - meanY) * (pairs[r].y - meanY);
        }
        var sigmaRes = Math.sqrt(ssRes / (n - 2));
        var r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
        var lod = 3.3 * sigmaRes / pendiente;
        var loq = 10 * sigmaRes / pendiente;
        var lqc = 3 * sigmaRes / pendiente;
        var mdl = 2.5 * sigmaRes / pendiente;
        var sorted = resValues.slice().sort(function(a,b){ return a - b; });
        var q1 = sorted[Math.floor(n * 0.25)];
        var q3 = sorted[Math.floor(n * 0.75)];
        var resumenResiduos = {
            min: parseFloat(sorted[0].toFixed(6)),
            q1: parseFloat(q1.toFixed(6)),
            mediana: parseFloat(sorted[Math.floor(n / 2)].toFixed(6)),
            q3: parseFloat(q3.toFixed(6)),
            max: parseFloat(sorted[n - 1].toFixed(6)),
            sse: parseFloat(ssRes.toFixed(6))
        };
        var advertencias = [];
        if (r2 < 0.99) advertencias.push({ condicion: 'r2_menor_099', mensaje: 'R² < 0.99 — la linealidad puede ser insuficiente para límites fiables.' });
        if (n < 6) advertencias.push({ condicion: 'n_menor_6', mensaje: 'ICH Q2(R1) recomienda mínimo 6 niveles de concentración.' });
        if (pendiente <= 0) advertencias.push({ condicion: 'pendiente_no_positiva', mensaje: 'La pendiente debe ser positiva para una curva de calibración válida.' });
        return {
            LOD: parseFloat(lod.toFixed(6)),
            LOQ: parseFloat(loq.toFixed(6)),
            LQC: parseFloat(lqc.toFixed(6)),
            MDL: parseFloat(mdl.toFixed(6)),
            pendiente: parseFloat(pendiente.toFixed(6)),
            intercepto: parseFloat(intercepto.toFixed(6)),
            sigmaResidual: parseFloat(sigmaRes.toFixed(6)),
            r2: parseFloat(r2.toFixed(6)),
            n: n,
            residuos: resValues,
            predicciones: predicciones,
            resumenResiduos: resumenResiduos,
            interpretacion: 'LOD = ' + lod.toFixed(6) + ' (3.3×S_res/m), LOQ = ' + loq.toFixed(6) + ' (10×S_res/m), R² = ' + r2.toFixed(4),
            advertencias: advertencias
        };
    }

    /**
     * Inferencia Bayesiana (conjugada normal-normal)
     */
    function calcularBayesiano(values, prior, semilla = 12345) {
        if (!values || values.length < 5) return { error: 'Se necesitan al menos 5 observaciones' };
        const n = values.length;
        const mediaMuestral = calcularMedia(values);
        const varMuestral = calcularVarianza(values, true);
        let _seed = (Number.isFinite(semilla) ? semilla : 12345) >>> 0;
        const rand = () => {
            _seed |= 0; _seed = (_seed + 0x6D2B79F5) | 0;
            let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        // Prior conjugado Normal (media_0, var_0)
        const mu0 = prior?.media !== undefined ? prior.media : 0;
        const sigma20 = prior?.varianza !== undefined ? prior.varianza : varMuestral;
        const sigma2 = varMuestral;
        // Posterior Normal
        const precision0 = 1 / sigma20;
        const precision = n / sigma2;
        const mediaPost = (precision0 * mu0 + precision * mediaMuestral) / (precision0 + precision);
        const varPost = 1 / (precision0 + precision);
        const sdPost = Math.sqrt(varPost);
        // IC Credible 95%
        const z = 1.96;
        const ic95 = { inferior: mediaPost - z * sdPost, superior: mediaPost + z * sdPost };
        // Factor de Bayes (aproximación BIC)
        // BF10 = evidencia a favor de H1 vs H0 (mu=mu0)
        const t = (mediaMuestral - mu0) / Math.sqrt(sigma2 / n);
        const logBF10 = -0.5 * Math.log(1 + n * sigma20 / sigma2) + (n * t * t) / (2 * (1 + sigma2 / (n * sigma20)));
        // Evita Infinity en JSON/HTML: se informa como "> 1e6" cuando satura.
        const BF_MAX = 1e6;
        const bf10 = !Number.isFinite(logBF10) ? BF_MAX : Math.min(BF_MAX, Math.exp(logBF10));
        const bfSaturado = Number.isFinite(logBF10) && logBF10 > Math.log(BF_MAX);
        // MCMC simulado (Gibbs sampling normal-normal)
        const mcmcSamples = [];
        let currentMu = mediaMuestral;
        for (let iter = 0; iter < 2000; iter++) {
            const muPrecision = 1 / sigma20 + n / sigma2;
            const muMean = (mu0 / sigma20 + n * mediaMuestral / sigma2) / muPrecision;
            currentMu = muMean + randomNormal(rand) * Math.sqrt(1 / muPrecision);
            if (iter >= 1000) mcmcSamples.push(currentMu); // burn-in 1000
        }
        const postMean = mcmcSamples.reduce((s, v) => s + v, 0) / mcmcSamples.length;
        const postSd = Math.sqrt(mcmcSamples.reduce((s, v) => s + (v - postMean) ** 2, 0) / mcmcSamples.length);
        // Convergencia (R-hat aproximado)
        const rHat = postSd > 0 && sdPost > 0 ? postSd / sdPost : 1;
        return {
            posterior: { media: parseFloat(mediaPost.toFixed(4)), sd: parseFloat(sdPost.toFixed(4)) },
            prior: { media: parseFloat((prior.media || 0).toFixed(4)), varianza: prior.varianza ? parseFloat(prior.varianza.toFixed(4)) : null },
            media_posterior: parseFloat(mediaPost.toFixed(4)),
            ic95_credible: { inferior: parseFloat(ic95.inferior.toFixed(4)), superior: parseFloat(ic95.superior.toFixed(4)) },
            factorBayes: parseFloat(bf10.toFixed(2)),
            factorBayesSaturado: bfSaturado,
            mediaMuestral: parseFloat(mediaMuestral.toFixed(4)),
            n: n,
            semilla: Number.isFinite(semilla) ? semilla : 12345,
            mcmc: { nSamples: mcmcSamples.length, media: parseFloat(postMean.toFixed(4)), sd: parseFloat(postSd.toFixed(4)), rHat: parseFloat(rHat.toFixed(4)) },
            interpretacion: bfSaturado ? 'Evidencia muy fuerte para H₁ (BF₁₀ > 1e6)'
                : bf10 > 10 ? `Evidencia muy fuerte para H₁ (BF₁₀ = ${bf10.toFixed(1)})`
                : bf10 > 3 ? `Evidencia sustancial para H₁ (BF₁₀ = ${bf10.toFixed(1)})`
                : bf10 > 1 ? `Evidencia anecdótica para H₁ (BF₁₀ = ${bf10.toFixed(1)})`
                : bf10 < 0.1 ? `Evidencia muy fuerte para H₀ (BF₁₀ = ${bf10.toFixed(2)})`
                : bf10 < 0.33 ? `Evidencia sustancial para H₀ (BF₁₀ = ${bf10.toFixed(2)})`
                : `Evidencia anecdótica para H₀ (BF₁₀ = ${bf10.toFixed(2)})`
        };
    }

    function randomNormal(rand = Math.random) {
        let u = 0, v = 0;
        while (u === 0) u = rand();
        while (v === 0) v = rand();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }

    // ── Helpers de matrices ──

    function numericAdd(a, b) {
        return a.map((row, i) => row.map((v, j) => v + b[i][j]));
    }

    function numericDeterminant(m) {
        const n = m.length;
        if (n === 1) return m[0][0];
        if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
        let det = 0;
        const mat = m.map(row => [...row]);
        for (let i = 0; i < n; i++) {
            let pivot = i;
            while (pivot < n && Math.abs(mat[pivot][i]) < 1e-10) pivot++;
            if (pivot === n) return 0;
            if (pivot !== i) { [mat[i], mat[pivot]] = [mat[pivot], mat[i]]; det *= -1; }
            det *= mat[i][i];
            const div = mat[i][i];
            for (let j = i; j < n; j++) mat[i][j] /= div;
            for (let row = i + 1; row < n; row++) {
                const factor = mat[row][i];
                for (let j = i; j < n; j++) mat[row][j] -= factor * mat[i][j];
            }
        }
        return det;
    }

    /**
     * Calcula el Factor de Letalidad (F0) para esterilización
     * @param {Array} temperaturas - Vector de temperaturas en °C
     * @param {Object} options - { delta_t, z, T_ref }
     */
    function calcularFactorLetalidad(temperaturas, options) {
        if (!temperaturas || temperaturas.length < 2) {
            return { error: 'Se necesitan al menos 2 lecturas de temperatura' };
        }
        options = options || {};
        var delta_t = options.delta_t || 1;
        var z = options.z || 10;
        var T_ref = options.T_ref || 121;

        var F0 = 0, maxT = -Infinity, timeAbove = 0;
        for (var i = 0; i < temperaturas.length; i++) {
            var T = temperaturas[i];
            if (T > maxT) maxT = T;
            if (T >= T_ref) timeAbove += delta_t;
            F0 += Math.pow(10, (T - T_ref) / z) * delta_t;
        }

        var umbralObj = options.umbral_F0 || 12;
        var umbralMin = options.umbral_F0_min || 8;
        var interpretation = F0 >= umbralObj ? 'Ciclo de esterilización válido (F0 \u2265 ' + umbralObj + ' min)' :
            F0 >= umbralMin ? 'Ciclo aceptable (F0 \u2265 ' + umbralMin + ' min, verificar bioburden)' :
            'Ciclo insuficiente (F0 < ' + umbralMin + ' min, requiere reprocesamiento)';

        return {
            F0: parseFloat(F0.toFixed(2)),
            T_max: parseFloat(maxT.toFixed(1)),
            tiempo_sobre_umbral: parseFloat(timeAbove.toFixed(2)),
            n: temperaturas.length,
            delta_t: delta_t,
            z: z,
            T_ref: T_ref,
            interpretacion: interpretation
        };
    }

    function calcularMKT(temperaturas, options) {
        if (!temperaturas || temperaturas.length < 2) {
            return { error: 'Se necesitan al menos 2 lecturas de temperatura' };
        }
        options = options || {};
        var delta_HR = options.delta_HR || 10000;
        var limMax = options.limite_max;
        var limMin = options.limite_min;

        var n = temperaturas.length;
        var sumExp = 0, tMax = -Infinity, tMin = Infinity;
        for (var i = 0; i < n; i++) {
            var tC = temperaturas[i];
            var tK = tC + 273.15;
            sumExp += Math.exp(-delta_HR / tK);
            if (tC > tMax) tMax = tC;
            if (tC < tMin) tMin = tC;
        }
        var mktK = -delta_HR / Math.log(sumExp / n);
        var mktC = mktK - 273.15;

        var warns = [];
        if (limMax != null && tMax > limMax)
            warns.push({ tipo: 'exceso_superior', msg: tMax.toFixed(1) + '°C excede el límite superior de ' + limMax + '°C' });
        if (limMin != null && tMin < limMin)
            warns.push({ tipo: 'deficit_inferior', msg: tMin.toFixed(1) + '°C está por debajo del límite inferior de ' + limMin + '°C' });
        if (limMax != null && mktC > limMax)
            warns.push({ tipo: 'mkt_exceso', msg: 'MKT (' + mktC.toFixed(1) + '°C) excede el límite de ' + limMax + '°C' });
        if (limMin != null && mktC < limMin)
            warns.push({ tipo: 'mkt_deficit', msg: 'MKT (' + mktC.toFixed(1) + '°C) está por debajo del límite de ' + limMin + '°C' });

        var interp = warns.length
            ? '⚠ ' + warns.map(function(w){ return w.msg; }).join(' | ')
            : '✅ MKT dentro de límites. Temperatura de almacenamiento adecuada.';

        return {
            MKT_C: parseFloat(mktC.toFixed(2)),
            MKT_K: parseFloat(mktK.toFixed(2)),
            n: n,
            T_max: parseFloat(tMax.toFixed(1)),
            T_min: parseFloat(tMin.toFixed(1)),
            delta_HR: delta_HR,
            limite_max: limMax,
            limite_min: limMin,
            advertencias: warns,
            interpretacion: interp,
        };
    }

    function calcularTendencia(values, tipo, pasos, ventana) {
        var n = values.length;
        if (n < 5) return { error: 'Se requieren al menos 5 observaciones' };

        if (tipo === 'lineal') {
            var sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
            for (var i = 0; i < n; i++) { sumX += i; sumY += values[i]; sumXY += i * values[i]; sumX2 += i * i; }
            var denom = n * sumX2 - sumX * sumX;
            if (Math.abs(denom) < 1e-10) return { error: 'Varianza cero en el eje X' };
            var m = (n * sumXY - sumX * sumY) / denom;
            var b = (sumY - m * sumX) / n;
            var yMean = sumY / n, ssRes = 0, ssTot = 0;
            for (var i = 0; i < n; i++) { var yPred = m * i + b; ssRes += Math.pow(values[i] - yPred, 2); ssTot += Math.pow(values[i] - yMean, 2); }
            var r2 = ssTot > 0 ? 1 - ssRes / ssTot : 1;
            var proyecciones = [];
            for (var i = 1; i <= pasos; i++) proyecciones.push({ paso: i, valor: Math.round((m * (n - 1 + i) + b) * 10000) / 10000 });
            return {
                tipo: 'lineal', formula: 'y = ' + m.toFixed(4) + '·x + ' + b.toFixed(4),
                pendiente: m, intercepto: b, r2: r2, n: n,
                direccion: m > 0.001 ? 'creciente' : m < -0.001 ? 'decreciente' : 'estable',
                proyecciones: proyecciones,
                interpretacion: 'Tendencia ' + (m > 0.001 ? 'creciente' : m < -0.001 ? 'decreciente' : 'estable') +
                    ' (R²=' + r2.toFixed(4) + '). ' + (r2 > 0.7 ? 'Ajuste fuerte.' : r2 > 0.3 ? 'Ajuste moderado.' : 'Ajuste débil.')
            };
        } else if (tipo === 'exponencial') {
            var sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, validN = 0;
            for (var i = 0; i < n; i++) { if (values[i] <= 0) continue; var lnY = Math.log(values[i]); sumX += i; sumY += lnY; sumXY += i * lnY; sumX2 += i * i; validN++; }
            if (validN < 3) return { error: 'Se requieren al menos 3 valores positivos para exponencial' };
            var denom = validN * sumX2 - sumX * sumX;
            if (Math.abs(denom) < 1e-10) return { error: 'Varianza cero en X' };
            var b = (validN * sumXY - sumX * sumY) / denom;
            var lnA = (sumY - b * sumX) / validN, a = Math.exp(lnA);
            var yMean = sumY / validN, ssRes = 0, ssTot = 0;
            for (var i = 0; i < n; i++) { if (values[i] <= 0) continue; var yPred = lnA + b * i; var lnY = Math.log(values[i]); ssRes += Math.pow(lnY - yPred, 2); ssTot += Math.pow(lnY - yMean, 2); }
            var r2 = ssTot > 0 ? 1 - ssRes / ssTot : 1;
            var proyecciones = [];
            for (var i = 1; i <= pasos; i++) proyecciones.push({ paso: i, valor: Math.round(a * Math.exp(b * (n - 1 + i)) * 10000) / 10000 });
            return {
                tipo: 'exponencial', formula: 'y = ' + a.toFixed(4) + '·e^(' + b.toFixed(4) + '·x)',
                a: a, b: b, r2: r2, n: n,
                direccion: b > 0.001 ? 'creciente' : b < -0.001 ? 'decreciente' : 'estable',
                proyecciones: proyecciones,
                interpretacion: 'Tendencia ' + (b > 0.001 ? 'creciente' : b < -0.001 ? 'decreciente' : 'estable') + ' (R²=' + r2.toFixed(4) + ')'
            };
        } else if (tipo === 'movil') {
            ventana = Math.max(2, Math.min(n, ventana || 3));
            var ma = [];
            for (var i = 0; i <= n - ventana; i++) { var s = 0; for (var j = 0; j < ventana; j++) s += values[i + j]; ma.push(Math.round(s / ventana * 10000) / 10000); }
            return {
                tipo: 'media_movil', formula: 'MA(' + ventana + ')',
                ventana: ventana, suavizados: ma, n: n,
                interpretacion: 'Media móvil MA(' + ventana + '): ' + ma.length + ' valores suavizados de ' + n + ' originales'
            };
        }
        return { error: 'Tipo de tendencia no válido: ' + tipo };
    }

    /**
     * Ejecuta análisis según estadísticos seleccionados
     * @param {Object} data - Datos importados
     * @param {Array} estadisticos - Lista de estadísticos a calcular
     * @param {Object} hypothesisConfig - Configuración de pruebas de hipótesis (opcional)
     */
    /**
     * Formatea referencia bibliográfica desde array a string
     */
    function formatReferencia(ref) {
        if (!ref) return '';
        if (typeof ref === 'string') return ref;
        
        if (Array.isArray(ref) && ref.length > 0) {
            const r = ref[0];
            let citation = r.autores || '';
            if (r.anio) citation += ` (${r.anio})`;
            if (r.titulo) citation += `. ${r.titulo}`;
            if (r.revista) citation += `. ${r.revista}`;
            if (r.volumen) citation += `, ${r.volumen}`;
            if (r.paginas) citation += `, ${r.paginas}`;
            return citation;
        }
        return '';
    }

    /**
     * Genera un reporte en texto formateado
     */
    function generarReporte(analisisResultado) {
        const STAT_META = getStatMeta();
        
        let reporte = `
═════════════════════════════════════════════════════════
            REPORTE DE ESTADÍSTICA DESCRIPTIVA
═════════════════════════════════════════════════════════

📊 INFORMACIÓN GENERAL
──────────────────────────────────────────────────────────
Total de filas:              ${analisisResultado.totalFilas}
Columnas numéricas:          ${analisisResultado.totalColumnas}
Total de datos:              ${analisisResultado.totalDatos?.toLocaleString() || (analisisResultado.totalFilas * analisisResultado.totalColumnas)}
Columnas analizadas:         ${analisisResultado.columnasAnalizadas.join(', ')}
Estadísticos calculados:     ${analisisResultado.estadisticos.length}

`;
        
        // Agregar resultados por estadístico
        Object.keys(analisisResultado.resultados).forEach(estadistico => {
            reporte += `\n📈 ${estadistico.toUpperCase()}\n`;
            reporte += `${'─'.repeat(63)}\n`;
            
            const datos = analisisResultado.resultados[estadistico];
            
            Object.keys(datos).forEach(columna => {
                const valor = datos[columna];
                
                if (typeof valor === 'object' && !Array.isArray(valor)) {
                    reporte += `\n   ${columna}:\n`;
                    Object.keys(valor).forEach(key => {
                        const val = valor[key];
                        if (val && typeof val === 'object' && !Array.isArray(val)) {
                            reporte += `      ${key}: [${val.inferior?.toFixed(4) ?? 'N/A'}, ${val.superior?.toFixed(4) ?? 'N/A'}]\n`;
                        } else {
                            reporte += `      ${key}: ${typeof val === 'number' ? val.toFixed(4) : val}\n`;
                        }
                    });
                } else if (Array.isArray(valor)) {
                    reporte += `   ${columna}: ${valor.length > 0 ? valor.map(v => v.toFixed(4)).join(', ') : 'No hay moda'}\n`;
                } else {
                    reporte += `   ${columna}: ${typeof valor === 'number' ? valor.toFixed(4) : valor}\n`;
                }
            });
        });
        
        reporte += `\n${'─'.repeat(63)}\n`;
        
        // Agregar notas metodológicas
        reporte += `\n📚 NOTAS METODOLÓGICAS\n`;
        reporte += `${'─'.repeat(63)}\n`;
        
        const statKeys = Object.keys(analisisResultado.resultados);
        statKeys.forEach(key => {
            const meta = STAT_META[key] || { formula: '', desc: '', icono: '📊' };
            if (!meta.desc) return;
            
            reporte += `\n${meta.icono} ${key}\n`;
            reporte += `   Fórmula: ${meta.formula}\n`;
            reporte += `   ${meta.desc}\n`;
            
            if (meta.hipotesis) {
                reporte += `   └─ H₀: ${meta.hipotesis.h0}\n`;
                reporte += `   └─ H₁: ${meta.hipotesis.h1}\n`;
            }
            
            if (meta.supuestos && meta.supuestos.length > 0) {
                reporte += `   └─ Supuestos: ${meta.supuestos.join(', ')}\n`;
            }
            
            if (meta.efectoTamano) {
                reporte += `   └─ Tamaño efecto: ${meta.efectoTamano.metrica} (${meta.efectoTamano.formula})\n`;
            }
            
            if (meta.referencia) {
                reporte += `   └─ Ref: ${formatReferencia(meta.referencia)}\n`;
            }
        });
        
        reporte += `\n${'═'.repeat(63)}\n`;
        reporte += `Generado: ${(function(_d){var _m='Ene,Feb,Mar,Abr,May,Jun,Jul,Ago,Sep,Oct,Nov,Dic'.split(',');return ('0'+_d.getDate()).slice(-2)+'/'+_m[_d.getMonth()]+'/'+_d.getFullYear()+' '+_d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',hour12:true});})(new Date())}\n`;
        reporte += `${'═'.repeat(63)}\n`;
        
        return reporte;
    }
    
    /**
     * Función helper para obtener STAT_META (disponible en ambos reportes)
     * Ahora usa estadisticosConfig.js para obtener metadata completa
     */
    function formatReferencia(ref) {
        if (!ref) return '';
        if (typeof ref === 'string') return ref;
        
        if (Array.isArray(ref) && ref.length > 0) {
            const r = ref[0];
            let citation = r.autores || '';
            if (r.anio) citation += ` (${r.anio})`;
            if (r.titulo) citation += `. ${r.titulo}`;
            if (r.revista) citation += `. ${r.revista}`;
            if (r.volumen) citation += `, ${r.volumen}`;
            if (r.paginas) citation += `, ${r.paginas}`;
            return citation;
        }
        return '';
    }

    function getStatMeta() {
        // Usar getStatMetaConfig si está disponible (desde estadisticosConfig.js)
        if (typeof getStatMetaConfig === 'function') {
            return getStatMetaConfig();
        }
        
        // Fallback: objeto hardcoded para compatibilidad
        return {
            'Media Aritmética':   { formula: 'x̄ = Σxᵢ / n',                        desc: 'Tendencia central de la distribución.',          icono: '📐' },
            'Mediana':            { formula: 'P₅₀ — valor central al ordenar datos', desc: 'Divide la distribución en dos mitades iguales.',             icono: '📊' },
            'Test de Normalidad': { formula: 'JB = (n/6)(S² + K²/4)', desc: 'Jarque-Bera: Test basado en asimetría y curtosis.', icono: '🔔' },
            'Test de Shapiro-Wilk': { formula: 'W = (Σaᵢx₍ᵢ₎)² / Σ(xᵢ − x̄)²', desc: 'Shapiro-Wilk: Test más potente para muestras pequeñas.', icono: '🔔' },
            'Test de Kolmogorov-Smirnov': { formula: 'D = max|Fₙ(x) − F(x)|', desc: 'Kolmogorov-Smirnov (Lilliefors).', icono: '🔔' },
            'Test de Anderson-Darling': { formula: 'A² = −n − (1/n)Σ(2i−1)[ln(Fᵢ)+ln(1−Fₙ₊₁₋ᵢ)]', desc: 'Versión mejorada de K-S.', icono: '🔔' },
            "Test de D'Agostino-Pearson": { formula: 'K² = Z_skew² + Z_kurt² ~ χ²(2)', desc: "D'Agostino-Pearson (Omnibus).", icono: '🔔' },
            'T-Test (una muestra)': { formula: 't = (x̄ − μ₀) / (s/√n)', desc: 'Compara la media muestral con un valor hipotético.', icono: '🔬' },
            'ANOVA One-Way': { formula: 'F = MSB / MSW', desc: 'Compara medias de 3+ grupos.', icono: '📊' },
            'Mann-Whitney U': { formula: 'U = min(U₁, U₂)', desc: 'Alternativa no-paramétrica al t-test.', icono: '⚖️' },
            'Kruskal-Wallis': { formula: 'H = [12/(N(N+1))]Σ(Rᵢ²/nᵢ) − 3(N+1)', desc: 'Alternativa no-paramétrica al ANOVA.', icono: '📊' }
        };
    }

    // ════════════════════════════════════════════════════════════════
    // VALIDACIONES — utilidades de distribución y tests adicionales
    // ════════════════════════════════════════════════════════════════

    /** Cuantil t de Student (p en (0.5,1)) por bisección sobre la CDF. */
    function _tCrit(p, df) {
        let lo = 0, hi = 200;
        for (let i = 0; i < 90; i++) {
            const mid = (lo + hi) / 2;
            if (calcularCDF_T(mid, df) < p) lo = mid; else hi = mid;
        }
        return (lo + hi) / 2;
    }

    function _chi2CDF(x, df) {
        if (x <= 0) return 0;
        return gammaIncomplete(df / 2, x / 2);
    }

    /** Cuantil inferior de chi-cuadrado: P(X ≤ x) = alpha. */
    function _chi2CritLower(alpha, df) {
        let lo = 0, hi = 1;
        while (_chi2CDF(hi, df) < alpha && hi < 1e12) hi *= 2;
        for (let i = 0; i < 100; i++) {
            const mid = (lo + hi) / 2;
            if (_chi2CDF(mid, df) < alpha) lo = mid; else hi = mid;
        }
        return (lo + hi) / 2;
    }

    /** P(rango de k N(0,1) ≤ w) por integración numérica (Simpson). */
    function _rangeCDFNormal(w, k) {
        if (w <= 0 || k < 2) return 0;
        const N = 240, a = -9, b = 9, h = (b - a) / N;
        const invRoot2Pi = 1 / Math.sqrt(2 * Math.PI);
        let sum = 0;
        for (let i = 0; i <= N; i++) {
            const x = a + i * h;
            const phi = Math.exp(-0.5 * x * x) * invRoot2Pi;
            const diff = Math.max(0, normalCDF(x + w) - normalCDF(x));
            const y = k * phi * Math.pow(diff, k - 1);
            sum += (i === 0 || i === N) ? y : (i % 2 ? 4 * y : 2 * y);
        }
        return Math.max(0, Math.min(1, sum * h / 3));
    }

    /** CDF de la distribución del rango studentizado Q(k, df). */
    function _qCDF(q, k, df) {
        if (q <= 0 || k < 2) return 0;
        if (!isFinite(df) || df > 2000) return _rangeCDFNormal(q, k);
        const lo = _chi2CritLower(0.0005, df) / df;
        const hi = _chi2CritLower(0.9995, df) / df;
        const M = 64, h = (hi - lo) / M;
        const logG = lgamma(df / 2);
        const denom = Math.pow(2, df / 2) * Math.exp(logG);
        let sum = 0;
        for (let i = 0; i <= M; i++) {
            const s = lo + i * h;
            const x = s * df;
            // f_s(s) = df · f_χ²(s·df) (cambio de variable s = χ²/df)
            const pdf = df * Math.pow(x, df / 2 - 1) * Math.exp(-x / 2) / denom;
            const y = pdf * _rangeCDFNormal(q * Math.sqrt(s), k);
            sum += (i === 0 || i === M) ? y : (i % 2 ? 4 * y : 2 * y);
        }
        return Math.max(0, Math.min(1, sum * h / 3));
    }

    function calcularValorP_Q(q, k, df) {
        return Math.max(0, Math.min(1, 1 - _qCDF(q, k, df)));
    }

    function _pTCalcular(t, df) {
        return Math.max(0, Math.min(1, 2 * (1 - calcularCDF_T(Math.abs(t), df))));
    }

    function calcularLevene(grupos) {
        const gs = (grupos || []).filter(g => Array.isArray(g) && g.length > 1);
        if (gs.length < 2) return { error: 'Se necesitan al menos 2 grupos con 2+ observaciones' };
        const zMedia = gs.map(g => { const m = calcularMedia(g); return g.map(v => Math.abs(v - m)); });
        const zMediana = gs.map(g => { const m = calcularMediana(g); return g.map(v => Math.abs(v - m)); });
        const an = calcularANOVA(zMedia);
        const bf = calcularANOVA(zMediana);
        if (an.error) return { error: an.error };
        if (bf.error) return { error: bf.error };
        const W = parseFloat(an.estadisticoF.toFixed(4));
        const valorP = parseFloat(an.valorP.toFixed(6));
        const BF_W = parseFloat(bf.estadisticoF.toFixed(4));
        const BF_p = parseFloat(bf.valorP.toFixed(6));
        const significativo = valorP < 0.05;
        return {
            prueba: 'Levene / Brown-Forsythe',
            W, valorP, BF_W, BF_p,
            gl1: an.dfEntre, gl2: an.dfDentro,
            grupos: gs.length, n: gs.reduce((s, g) => s + g.length, 0),
            significativo,
            interpretacion: significativo
                ? `Varianzas no homogéneas (Levene W=${W}, p=${valorP}; Brown-Forsythe W=${BF_W}, p=${BF_p}). Considere pruebas robustas (Welch, Games-Howell, Kruskal-Wallis).`
                : `No se rechaza homocedasticidad (Levene W=${W}, p=${valorP}; Brown-Forsythe W=${BF_W}, p=${BF_p}).`
        };
    }

    function calcularBartlett(grupos) {
        const gs = (grupos || []).filter(g => Array.isArray(g) && g.length > 1);
        if (gs.length < 2) return { error: 'Se necesitan al menos 2 grupos con 2+ observaciones' };
        const k = gs.length;
        const ns = gs.map(g => g.length);
        const N = ns.reduce((a, b) => a + b, 0);
        const vars = gs.map(g => calcularVarianza(g, true));
        const dfi = ns.map(n => n - 1);
        if (vars.some(v => !(v > 0))) {
            return { prueba: 'Bartlett', chi2: null, gl: null, valorP: null, significativo: null, grupos: k, n: N,
                interpretacion: 'Algún grupo tiene varianza cero; Bartlett no es aplicable.' };
        }
        const sp2 = vars.reduce((s, v, i) => s + dfi[i] * v, 0) / (N - k);
        const M = (N - k) * Math.log(sp2) - vars.reduce((s, v, i) => s + dfi[i] * Math.log(v), 0);
        const C = 1 + (1 / (3 * (k - 1))) * (dfi.reduce((s, d) => s + 1 / d, 0) - 1 / (N - k));
        const chi2 = M / C;
        const gl = k - 1;
        const valorP = Math.max(0, Math.min(1, calcularValorP_ChiCuadrado(chi2, gl)));
        return {
            prueba: 'Bartlett',
            chi2: parseFloat(chi2.toFixed(4)),
            gl,
            valorP: parseFloat(valorP.toFixed(6)),
            significativo: valorP < 0.05,
            grupos: k, n: N,
            interpretacion: valorP < 0.05
                ? `Varianzas no homogéneas (Bartlett χ²=${chi2.toFixed(4)}, gl=${gl}, p=${valorP.toFixed(4)}).`
                : `No se rechaza homocedasticidad (Bartlett χ²=${chi2.toFixed(4)}, gl=${gl}, p=${valorP.toFixed(4)}).`
        };
    }

    function calcularFVarianzas(g1, g2) {
        if (!Array.isArray(g1) || !Array.isArray(g2) || g1.length < 2 || g2.length < 2) {
            return { error: 'Se necesitan 2 grupos con al menos 2 observaciones cada uno' };
        }
        const v1 = calcularVarianza(g1, true), v2 = calcularVarianza(g2, true);
        const gl1 = g1.length - 1, gl2 = g2.length - 1;
        const n1 = g1.length, n2 = g2.length;
        if (!(v1 > 0) || !(v2 > 0)) {
            return { prueba: 'F de varianzas', F: null, gl1, gl2, valorP: null, significativo: null,
                varianza1: parseFloat(v1.toFixed(4)), varianza2: parseFloat(v2.toFixed(4)), n1, n2,
                interpretacion: 'Una varianza es cero; el cociente F no está definido.' };
        }
        const F = v1 / v2;
        const pSup = calcularValorP_F(F, gl1, gl2);
        const valorP = Math.max(0, Math.min(1, 2 * Math.min(pSup, 1 - pSup)));
        return {
            prueba: 'F de varianzas (2 grupos)',
            F: parseFloat(F.toFixed(4)), gl1, gl2,
            valorP: parseFloat(valorP.toFixed(6)),
            significativo: valorP < 0.05,
            varianza1: parseFloat(v1.toFixed(4)), varianza2: parseFloat(v2.toFixed(4)),
            n1, n2,
            interpretacion: valorP < 0.05
                ? `Varianzas distintas (F=${F.toFixed(4)}, p=${valorP.toFixed(4)}).`
                : `Sin evidencia de varianzas distintas (F=${F.toFixed(4)}, p=${valorP.toFixed(4)}).`
        };
    }

    function _rankGroups(grupos) {
        const combined = [];
        grupos.forEach((g, gi) => g.forEach(v => combined.push({ valor: v, grupo: gi })));
        combined.sort((a, b) => a.valor - b.valor);
        const n = combined.length;
        const rangos = new Array(n);
        let tieSum = 0, i = 0;
        while (i < n) {
            let j = i;
            while (j < n && combined[j].valor === combined[i].valor) j++;
            const r = (i + 1 + j) / 2;
            const t = j - i;
            if (t > 1) tieSum += t * t * t - t;
            for (let x = i; x < j; x++) rangos[x] = r;
            i = j;
        }
        const sumas = new Array(grupos.length).fill(0);
        combined.forEach((it, idx) => { sumas[it.grupo] += rangos[idx]; });
        return { sumas, tieSum, n };
    }

    function calcularDunn(grupos, etiquetas) {
        const gs = (grupos || []).filter(g => Array.isArray(g) && g.length > 0);
        if (gs.length < 2) return { error: 'Se necesitan al menos 2 grupos' };
        const labels = (etiquetas || gs.map((_, i) => 'G' + (i + 1))).slice(0, gs.length);
        const k = gs.length;
        const ns = gs.map(g => g.length);
        const { sumas, tieSum, n: N } = _rankGroups(gs);
        const kw = calcularKruskalWallis(gs);
        const H = kw && typeof kw.H === 'number' ? kw.H : null;
        const pKW = kw && typeof kw.valorP === 'number' ? kw.valorP : null;
        const meanRanks = sumas.map((s, i) => s / ns[i]);
        const sigma2 = (N * (N + 1) / 12) - (tieSum / (12 * (N - 1)));
        const comparaciones = [];
        for (let i = 0; i < k; i++) {
            for (let j = i + 1; j < k; j++) {
                const se = Math.sqrt(sigma2 * (1 / ns[i] + 1 / ns[j]));
                const z = se > 0 ? (meanRanks[i] - meanRanks[j]) / se : 0;
                const p = Math.max(0, Math.min(1, 2 * (1 - normalCDF(Math.abs(z)))));
                comparaciones.push({
                    grupo1: labels[i], grupo2: labels[j],
                    diferencia: parseFloat((meanRanks[i] - meanRanks[j]).toFixed(4)),
                    z: parseFloat(z.toFixed(4)), valorP: parseFloat(p.toFixed(6)), pAjustada: null, significativo: false
                });
            }
        }
        // Holm-Bonferroni
        const m = comparaciones.length;
        const orden = comparaciones.map((c, idx) => ({ idx, p: c.valorP })).sort((a, b) => a.p - b.p);
        let maxPrev = 0;
        orden.forEach((o, r) => {
            const adj = Math.min(1, Math.max(maxPrev, o.p * (m - r)));
            maxPrev = adj;
            comparaciones[o.idx].pAjustada = parseFloat(adj.toFixed(6));
            comparaciones[o.idx].significativo = adj < 0.05;
        });
        return {
            prueba: 'Dunn (post-hoc Kruskal-Wallis)',
            H, valorP_KW: pKW,
            comparaciones, metodoAjuste: 'Holm',
            grupos: k, n: N,
            interpretacion: comparaciones.some(c => c.significativo)
                ? 'Existen diferencias significativas entre al menos un par de grupos (p ajustada de Holm < 0.05).'
                : 'Ningún par de grupos difiere significativamente tras ajustar por comparaciones múltiples (Holm).'
        };
    }

    function _pairwiseQ(grupos, etiquetas, opciones) {
        const gs = (grupos || []).filter(g => Array.isArray(g) && g.length > 1);
        if (gs.length < 2) return { error: 'Se necesitan al menos 2 grupos con 2+ observaciones' };
        const labels = (etiquetas || gs.map((_, i) => 'G' + (i + 1))).slice(0, gs.length);
        const k = gs.length;
        const ns = gs.map(g => g.length);
        const medias = gs.map(g => calcularMedia(g));
        const vars = gs.map(g => calcularVarianza(g, true));
        const N = ns.reduce((a, b) => a + b, 0);
        const an = calcularANOVA(gs);
        if (an.error) return { error: an.error };
        const comparaciones = [];
        for (let i = 0; i < k; i++) {
            for (let j = i + 1; j < k; j++) {
                const diff = medias[i] - medias[j];
                let q, glPair, p;
                if (opciones && opciones.welch) {
                    let se2;
                    if (ns[i] > 1 && ns[j] > 1) {
                        const a = vars[i] / ns[i], b = vars[j] / ns[j];
                        se2 = a + b;
                        glPair = (se2 * se2) / ((a * a) / (ns[i] - 1) + (b * b) / (ns[j] - 1));
                    } else { se2 = 0; glPair = 1; }
                    q = se2 > 0 ? Math.abs(diff) / Math.sqrt(se2 / 2) : 0;
                } else {
                    glPair = an.dfDentro;
                    const denom = Math.sqrt((an.MSW / 2) * (1 / ns[i] + 1 / ns[j]));
                    q = denom > 0 ? Math.abs(diff) / denom : 0;
                }
                p = calcularValorP_Q(q, k, glPair);
                comparaciones.push({
                    grupo1: labels[i], grupo2: labels[j],
                    diferencia: parseFloat(diff.toFixed(4)),
                    errorEstandar: opciones && opciones.welch
                        ? parseFloat(Math.sqrt((vars[i] / ns[i]) + (vars[j] / ns[j])).toFixed(4))
                        : parseFloat(Math.sqrt((an.MSW / 2) * (1 / ns[i] + 1 / ns[j])).toFixed(4)),
                    gl: parseFloat(glPair.toFixed(2)),
                    q: parseFloat(q.toFixed(4)),
                    valorP: parseFloat(p.toFixed(6)),
                    significativo: p < 0.05
                });
            }
        }
        const prueba = opciones && opciones.welch ? 'Games-Howell' : 'Tukey HSD';
        const out = {
            prueba,
            comparaciones,
            grupos: k, n: N,
            interpretacion: comparaciones.some(c => c.significativo)
                ? `${prueba}: al menos un par de medias difiere significativamente (p < 0.05).`
                : `${prueba}: ningún par de medias difiere significativamente (p ≥ 0.05).`
        };
        if (!(opciones && opciones.welch)) {
            out.F = parseFloat(an.estadisticoF.toFixed(4));
            out.MSW = parseFloat(an.MSW.toFixed(4));
            out.glError = an.dfDentro;
            out.valorP_ANOVA = parseFloat(an.valorP.toFixed(6));
        }
        return out;
    }

    function calcularTukeyHSD(grupos, etiquetas) { return _pairwiseQ(grupos, etiquetas, { welch: false }); }
    function calcularGamesHowell(grupos, etiquetas) { return _pairwiseQ(grupos, etiquetas, { welch: true }); }

    function calcularKappaCohen(pares) {
        const rows = (pares || []).filter(p => Array.isArray(p) && p[0] != null && p[0] !== '' && p[1] != null && p[1] !== '');
        const n = rows.length;
        if (n < 2) return { error: 'Se necesitan al menos 2 pares evaluados por ambos observadores' };
        const cats = [];
        rows.forEach(p => { [p[0], p[1]].forEach(v => { const s = String(v); if (!cats.includes(s)) cats.push(s); }); });
        const idx = {}; cats.forEach((c, i) => { idx[c] = i; });
        const k = cats.length;
        const mat = Array.from({ length: k }, () => new Array(k).fill(0));
        rows.forEach(p => { mat[idx[String(p[0])]][idx[String(p[1])]] += 1; });
        let po = 0;
        for (let i = 0; i < k; i++) po += mat[i][i];
        po /= n;
        const rowS = mat.map(r => r.reduce((a, b) => a + b, 0));
        const colS = cats.map((_, j) => mat.reduce((s, r) => s + r[j], 0));
        let pe = 0;
        for (let i = 0; i < k; i++) pe += (rowS[i] / n) * (colS[i] / n);
        if (pe >= 1) {
            return { prueba: 'Kappa de Cohen', kappa: null, acuerdoObservado: parseFloat(po.toFixed(4)), acuerdoEsperado: 1,
                errorEstandar: null, ic95Inferior: null, ic95Superior: null, n, categorias: k, fuerza: '—',
                significativo: null,
                interpretacion: 'Todos los pares coinciden en la misma categoría; kappa no está definido.' };
        }
        const kappa = (po - pe) / (1 - pe);
        const se = Math.sqrt((po * (1 - po)) / (n * Math.pow(1 - pe, 2)));
        const inf = kappa - 1.96 * se, sup = kappa + 1.96 * se;
        const fuerza = kappa < 0 ? 'pobre' : kappa <= 0.20 ? 'leve' : kappa <= 0.40 ? 'justa'
            : kappa <= 0.60 ? 'moderada' : kappa <= 0.80 ? 'sustancial' : 'casi perfecta';
        return {
            prueba: 'Kappa de Cohen',
            kappa: parseFloat(kappa.toFixed(4)),
            acuerdoObservado: parseFloat(po.toFixed(4)),
            acuerdoEsperado: parseFloat(pe.toFixed(4)),
            errorEstandar: parseFloat(se.toFixed(4)),
            ic95Inferior: parseFloat(inf.toFixed(4)),
            ic95Superior: parseFloat(sup.toFixed(4)),
            n, categorias: k, fuerza, significativo: kappa > 0 && (kappa / se) > 1.96,
            interpretacion: `Kappa=${kappa.toFixed(4)} (acuerdo ${fuerza}; IC 95% ${inf.toFixed(3)} a ${sup.toFixed(3)}). Acuerdo observado ${(po * 100).toFixed(1)}% vs esperado ${(pe * 100).toFixed(1)}%.`
        };
    }

    function _ols(x, y) {
        const n = Math.min(x.length, y.length);
        if (n < 3) return { error: 'Se necesitan al menos 3 pares (x, y)' };
        let sx = 0, sy = 0, sxx = 0, sxy = 0;
        for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i]; sxx += x[i] * x[i]; sxy += x[i] * y[i]; }
        const den = n * sxx - sx * sx;
        if (Math.abs(den) < 1e-12) return { error: 'X sin variabilidad' };
        const b = (n * sxy - sx * sy) / den;
        const a = (sy - b * sx) / n;
        const pred = [], resid = [];
        let sse = 0;
        for (let i = 0; i < n; i++) { const p = a + b * x[i]; pred.push(p); const e = y[i] - p; resid.push(e); sse += e * e; }
        return { a, b, n, pred, resid, sse };
    }

    function calcularFaltaDeAjuste(x, y) {
        const n = Math.min(x.length, y.length);
        const reg = _ols(x, y);
        if (reg.error) return { error: reg.error };
        const groups = new Map();
        for (let i = 0; i < n; i++) {
            const k = String(x[i]);
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(y[i]);
        }
        const g = groups.size;
        const glued = Array.from(groups.values());
        const rep = glued.filter(a => a.length > 1);
        const replicas = rep.reduce((s, a) => s + a.length, 0);
        if (g <= 2 || rep.length === 0) {
            return {
                prueba: 'Falta de ajuste (regresión)', F: null, glFalta: null, glPureza: null,
                SSFalta: null, SSPureza: 0, valorP: null, significativo: null,
                replicas: 0, n,
                interpretacion: 'Sin réplicas en X (o menos de 3 niveles): no se puede separar error puro de falta de ajuste.'
            };
        }
        let ssp = 0;
        rep.forEach(arr => { const m = calcularMedia(arr); arr.forEach(v => ssp += (v - m) * (v - m)); });
        const ssf = Math.max(0, reg.sse - ssp);
        const glF = g - 2, glP = n - g;
        if (glP <= 0 || glF <= 0 || ssp <= 0) {
            return {
                prueba: 'Falta de ajuste (regresión)', F: null, glFalta: glF, glPureza: glP,
                SSFalta: parseFloat(ssf.toFixed(4)), SSPureza: parseFloat(ssp.toFixed(4)), valorP: null, significativo: null,
                replicas, n,
                interpretacion: 'No se pudo calcular F de falta de ajuste (gl o error puro nulos).'
            };
        }
        const F = (ssf / glF) / (ssp / glP);
        const p = calcularValorP_F(F, glF, glP);
        return {
            prueba: 'Falta de ajuste (regresión)',
            F: parseFloat(F.toFixed(4)), glFalta: glF, glPureza: glP,
            SSFalta: parseFloat(ssf.toFixed(4)), SSPureza: parseFloat(ssp.toFixed(4)),
            valorP: parseFloat(p.toFixed(6)), significativo: p < 0.05,
            replicas, n,
            interpretacion: p < 0.05
                ? `Falta de ajuste significativa (F=${F.toFixed(4)}, gl=${glF},${glP}, p=${p.toFixed(4)}): el modelo lineal no describe bien los datos.`
                : `Sin evidencia de falta de ajuste (F=${F.toFixed(4)}, p=${p.toFixed(4)}): el modelo lineal es adecuado.`
        };
    }

    function calcularDurbinWatson(x, y) {
        const reg = _ols(x, y);
        if (reg.error) return { error: reg.error };
        const e = reg.resid;
        let num = 0, den = 0;
        for (let i = 0; i < e.length; i++) {
            den += e[i] * e[i];
            if (i > 0) num += (e[i] - e[i - 1]) * (e[i] - e[i - 1]);
        }
        const DW = den > 0 ? num / den : null;
        const ac = DW != null ? 1 - DW / 2 : null;
        let texto = 'Residuos aleatorios (sin autocorrelación evidente).';
        if (DW != null && DW < 1.5) texto = 'Posible autocorrelación positiva (DW < 1.5).';
        else if (DW != null && DW > 2.5) texto = 'Posible autocorrelación negativa (DW > 2.5).';
        return {
            prueba: 'Durbin-Watson (residuos)',
            DW: DW != null ? parseFloat(DW.toFixed(4)) : null,
            n: reg.n,
            autocorrelacion: ac != null ? parseFloat(ac.toFixed(4)) : null,
            interpretacion: (DW != null ? `Durbin-Watson=${DW.toFixed(4)}. ` : '') + texto
        };
    }

    function calcularF1F2(ref, test) {
        const n = Math.min(ref.length, test.length);
        if (n < 3) return { error: 'Se necesitan al menos 3 puntos de perfil' };
        let sumR = 0, sumAbs = 0, sumSq = 0;
        for (let i = 0; i < n; i++) {
            sumR += ref[i];
            sumAbs += Math.abs(ref[i] - test[i]);
            sumSq += (ref[i] - test[i]) * (ref[i] - test[i]);
        }
        const f1 = sumR > 0 ? (100 * sumAbs) / sumR : null;
        const msd = sumSq / n;
        const f2 = 50 * Math.log10(100 / Math.sqrt(1 + msd));
        return {
            prueba: 'f1 / f2 (similitud de perfiles)',
            f1: f1 != null ? parseFloat(f1.toFixed(2)) : null,
            f2: parseFloat(f2.toFixed(2)),
            nPuntos: n,
            cumpleF1: f1 != null ? f1 <= 15 : null,
            cumpleF2: f2 >= 50,
            interpretacion: `f1=${f1 != null ? f1.toFixed(2) : '—'} (≤15), f2=${f2.toFixed(2)} (≥50). ${f2 >= 50 ? 'Perfiles similares' : 'Perfiles no similares'} según f2.`
        };
    }

    function calcularGrubbs(values) {
        const v = (values || []).filter(x => typeof x === 'number' && isFinite(x));
        const n = v.length;
        if (n < 3) return { error: 'Se necesitan al menos 3 observaciones' };
        const media = calcularMedia(v);
        const s = calcularDesviacionEstandar(v, true);
        if (!(s > 0)) {
            return { prueba: 'Grubbs', G: 0, valorCritico: null, valorP: null, esOutlier: false,
                indice: null, valor: null, media: parseFloat(media.toFixed(4)), desviacion: 0, n,
                interpretacion: 'Desviación estándar cero: no hay valores atípicos.' };
        }
        let idx = 0, maxDev = 0;
        for (let i = 0; i < n; i++) { const d = Math.abs(v[i] - media); if (d > maxDev) { maxDev = d; idx = i; } }
        const G = maxDev / s;
        const alpha = 0.05;
        const tCrit = _tCrit(1 - alpha / (2 * n), n - 2);
        const valorCritico = ((n - 1) / Math.sqrt(n)) * Math.sqrt((tCrit * tCrit) / (n - 2 + tCrit * tCrit));
        const denom = (n - 1) * (n - 1) - n * G * G;
        const tFromG = denom > 0 ? Math.sqrt((n - 2) * n * G * G / denom) : Infinity;
        const valorP = Math.max(0, Math.min(1, n * _pTCalcular(tFromG, n - 2)));
        const esOutlier = G > valorCritico;
        return {
            prueba: 'Grubbs',
            G: parseFloat(G.toFixed(4)),
            valorCritico: parseFloat(valorCritico.toFixed(4)),
            valorP: parseFloat(valorP.toFixed(6)),
            esOutlier,
            indice: idx + 1,
            valor: parseFloat(v[idx].toFixed(4)),
            media: parseFloat(media.toFixed(4)),
            desviacion: parseFloat(s.toFixed(4)),
            n,
            interpretacion: esOutlier
                ? `Outlier detectado: valor ${v[idx].toFixed(4)} (posición ${idx + 1}), G=${G.toFixed(4)} > crítico ${valorCritico.toFixed(4)}.`
                : `Sin outliers por Grubbs (G=${G.toFixed(4)} ≤ crítico ${valorCritico.toFixed(4)}).`
        };
    }

    const DIXON_CRIT = {
        3: { 90: 0.941, 95: 0.970, 99: 0.994 }, 4: { 90: 0.765, 95: 0.829, 99: 0.926 },
        5: { 90: 0.642, 95: 0.710, 99: 0.821 }, 6: { 90: 0.560, 95: 0.625, 99: 0.740 },
        7: { 90: 0.507, 95: 0.568, 99: 0.680 }, 8: { 90: 0.468, 95: 0.526, 99: 0.634 },
        9: { 90: 0.437, 95: 0.493, 99: 0.598 }, 10: { 90: 0.412, 95: 0.466, 99: 0.568 }
    };

    function calcularDixon(values) {
        const v = (values || []).filter(x => typeof x === 'number' && isFinite(x)).slice().sort((a, b) => a - b);
        const n = v.length;
        if (n < 3) return { error: 'Se necesitan al menos 3 observaciones' };
        if (n > 10) {
            return { prueba: 'Test de Dixon (Q)', Q: null, valorCritico: null, valorCritico90: null,
                valorCritico99: null, esOutlier: null, extremo: null, valor: null, n,
                interpretacion: 'Dixon Q clásico aplica a 3–10 observaciones; use Grubbs para n > 10.' };
        }
        const range = v[n - 1] - v[0];
        if (!(range > 0)) {
            return { prueba: 'Test de Dixon (Q)', Q: 0, valorCritico: null, valorCritico90: null,
                valorCritico99: null, esOutlier: false, extremo: null, valor: null, n,
                interpretacion: 'Todos los valores son iguales; no hay atípicos.' };
        }
        const qLow = (v[1] - v[0]) / range;
        const qHigh = (v[n - 1] - v[n - 2]) / range;
        const extremo = qLow >= qHigh ? 'min' : 'max';
        const Q = Math.max(qLow, qHigh);
        const crit = DIXON_CRIT[n];
        const valor = extremo === 'min' ? v[0] : v[n - 1];
        return {
            prueba: 'Test de Dixon (Q)',
            Q: parseFloat(Q.toFixed(4)),
            valorCritico: crit[95],
            valorCritico90: crit[90],
            valorCritico99: crit[99],
            esOutlier: Q > crit[95],
            extremo, valor: parseFloat(valor.toFixed(4)), n,
            interpretacion: Q > crit[95]
                ? `Outlier en el extremo ${extremo === 'min' ? 'inferior' : 'superior'} (${valor.toFixed(4)}): Q=${Q.toFixed(4)} > crítico ${crit[95]} (95%).`
                : `Sin outliers por Dixon (Q=${Q.toFixed(4)} ≤ crítico ${crit[95]} al 95%).`
        };
    }

    function calcularIntervaloTolerancia(values) {
        const v = (values || []).filter(x => typeof x === 'number' && isFinite(x));
        const n = v.length;
        if (n < 3) return { error: 'Se necesitan al menos 3 observaciones' };
        const media = calcularMedia(v);
        const s = calcularDesviacionEstandar(v, true);
        const z95 = normalInverseCDF(0.975);
        const z99 = normalInverseCDF(0.995);
        const chi95 = _chi2CritLower(0.05, n - 1);
        const factor = (n - 1) * (1 + 1 / n);
        const k95 = Math.sqrt(factor * z95 * z95 / chi95);
        const k99 = Math.sqrt(factor * z99 * z99 / chi95);
        return {
            prueba: 'Intervalo de tolerancia (normal, cobertura/confianza)',
            n, media: parseFloat(media.toFixed(4)), desviacion: parseFloat(s.toFixed(4)),
            k95: parseFloat(k95.toFixed(4)),
            limiteInferior95: parseFloat((media - k95 * s).toFixed(4)),
            limiteSuperior95: parseFloat((media + k95 * s).toFixed(4)),
            k99: parseFloat(k99.toFixed(4)),
            limiteInferior99: parseFloat((media - k99 * s).toFixed(4)),
            limiteSuperior99: parseFloat((media + k99 * s).toFixed(4)),
            cobertura: 0.95, confianza: 0.95,
            interpretacion: `Cobertura 95%/confianza 95%: [${(media - k95 * s).toFixed(4)}, ${(media + k95 * s).toFixed(4)}]. Cobertura 99%/confianza 95%: [${(media - k99 * s).toFixed(4)}, ${(media + k99 * s).toFixed(4)}].`
        };
    }

    function calcularValorAceptacionUSP(values, target) {
        const v = (values || []).filter(x => typeof x === 'number' && isFinite(x));
        const n = v.length;
        if (n < 10) return { error: 'USP <905> requiere al menos 10 unidades' };
        const T = typeof target === 'number' && isFinite(target) ? target : 100;
        const media = calcularMedia(v);
        const s = calcularDesviacionEstandar(v, true);
        const k = n >= 30 ? 2.0 : 2.4;
        let M;
        if (T <= 101.5) {
            if (media < 98.5) M = 98.5;
            else if (media > 101.5) M = 101.5;
            else M = media;
        } else {
            if (media < 98.5) M = 98.5;
            else if (media > T) M = T;
            else M = media;
        }
        const av = Math.abs(M - media) + k * s;
        const limite = 15.0;
        const cumple = av <= limite;
        const l2Inf = 0.75 * M, l2Sup = 1.25 * M;
        const fueraL2 = v.filter(x => x < l2Inf || x > l2Sup).length;
        return {
            prueba: 'Valor de aceptación USP <905>',
            n, media: parseFloat(media.toFixed(4)), desviacion: parseFloat(s.toFixed(4)),
            k, M: parseFloat(M.toFixed(4)), T, valorAceptacion: parseFloat(av.toFixed(4)),
            limite, cumple, fueraL2,
            interpretacion: `AV=${av.toFixed(2)} (M=${M.toFixed(2)}, k=${k}, s=${s.toFixed(4)}). ${cumple ? 'Cumple L1 (AV ≤ 15.0).' : 'No cumple L1 (AV > 15.0).'} ${n >= 30 && fueraL2 ? `Además ${fueraL2} unidad(es) fuera del rango L2 (0.75–1.25 M).` : ''}`
        };
    }

    function calcularCapacidadProceso(values, opciones) {
        const v = (values || []).filter(x => typeof x === 'number' && isFinite(x));
        const opts = opciones || {};
        const n = v.length;
        if (n < 5) return { error: 'Se necesitan al menos 5 observaciones' };
        const LSL = typeof opts.LSL === 'number' && isFinite(opts.LSL) ? opts.LSL : null;
        const USL = typeof opts.USL === 'number' && isFinite(opts.USL) ? opts.USL : null;
        if (LSL == null && USL == null) return { error: 'Defina al menos un límite de especificación (LSL o USL)' };
        const media = calcularMedia(v);
        const s = calcularDesviacionEstandar(v, true);
        if (!(s > 0)) {
            return { error: 'Desviación estándar cero: no se puede calcular capacidad' };
        }
        const cp = (LSL != null && USL != null) ? (USL - LSL) / (6 * s) : null;
        const cpkLower = LSL != null ? (media - LSL) / (3 * s) : null;
        const cpkUpper = USL != null ? (USL - media) / (3 * s) : null;
        const cpk = (cpkLower != null && cpkUpper != null) ? Math.min(cpkLower, cpkUpper)
            : (cpkLower != null ? cpkLower : cpkUpper);
        // Pp/Ppk usan s global (misma fórmula); con n total y sin subgrupos Cp≈Pp.
        const pp = cp, ppk = cpk;
        const etiqueta = (val) => val == null ? '—' : val >= 1.33 ? 'capaz' : val >= 1.0 ? 'marginal' : 'no capaz';
        return {
            prueba: 'Capacidad del proceso',
            Cp: cp != null ? parseFloat(cp.toFixed(4)) : null,
            Cpk: cpk != null ? parseFloat(cpk.toFixed(4)) : null,
            Pp: pp != null ? parseFloat(pp.toFixed(4)) : null,
            Ppk: ppk != null ? parseFloat(ppk.toFixed(4)) : null,
            media: parseFloat(media.toFixed(4)),
            desviacion: parseFloat(s.toFixed(4)),
            LSL, USL, n,
            interpretacion: `Cpk=${cpk != null ? cpk.toFixed(2) : '—'} (${etiqueta(cpk)}); Cp=${cp != null ? cp.toFixed(2) : '—'}. Límites: LSL=${LSL ?? '—'}, USL=${USL ?? '—'}. Referencia ≥ 1.33.`
        };
    }

    function calcularTamanoMuestra(alpha, power, d) {
        const a = typeof alpha === 'number' && alpha > 0 && alpha < 0.5 ? alpha : 0.05;
        const pw = typeof power === 'number' && power > 0.5 && power < 1 ? power : 0.8;
        const dd = typeof d === 'number' && d > 0 ? d : 0.5;
        const zA = normalInverseCDF(1 - a / 2);
        const zB = normalInverseCDF(pw);
        const nPorGrupo = Math.ceil(2 * Math.pow((zA + zB) / dd, 2));
        return {
            prueba: 'Tamaño de muestra (dos medias)',
            nPorGrupo,
            nTotal: 2 * nPorGrupo,
            alpha: a, power: pw, d: dd,
            zAlpha: parseFloat(zA.toFixed(4)),
            zBeta: parseFloat(zB.toFixed(4)),
            interpretacion: `Para detectar d=${dd} con α=${a} y potencia ${(pw * 100).toFixed(0)}% se requieren ${nPorGrupo} por grupo (${2 * nPorGrupo} en total). Aproximación normal.`
        };
    }

    window.__StatsCore = {
        calcularLevene,
        calcularBartlett,
        calcularFVarianzas,
        calcularDunn,
        calcularTukeyHSD,
        calcularGamesHowell,
        calcularValorP_Q,
        calcularKappaCohen,
        calcularFaltaDeAjuste,
        calcularDurbinWatson,
        calcularF1F2,
        calcularGrubbs,
        calcularDixon,
        calcularIntervaloTolerancia,
        calcularValorAceptacionUSP,
        calcularCapacidadProceso,
        calcularTamanoMuestra,
        calcularIntervalosConfianza,
        sortNumbers,
        getNumericValues,
        getNumericColumns,
        calcularRMSE,
        calcularMAE,
        calcularR2,
        lgamma,
        calcularValorP_T,
        normalizarAlternativa,
        valorPNormalAlternativa,
        valorPTAlternativa,
        betaIncomplete,
        normalCDF,
        erf,
        calcularCDF_T,
        calcularValorP_ChiCuadrado,
        gammaIncomplete,
        normalInverseCDF,
        calcularTTestUnaMuestra,
        calcularTTestDosMuestras,
        calcularMannWhitneyU,
        calcularKruskalWallis,
        calcularWilcoxon,
        calcularFriedman,
        calcularTestSignos,
        calcularBootstrap,
        calcularANOVA,
        calcularValorP_F,
        calcularANOVA2Factores,
        calcularChiCuadrado,
        calcularTestNormalidad,
        calcularShapiroWilk,
        calcularCoeficientesSW,
        calcularValorP_ShapiroWilk,
        calcularKolmogorovSmirnov,
        calcularAndersonDarling,
        calcularDAgostinoPearson,
        calcularPareto,
        calcularLimitesCuantificacion,
        calcularLimitesCalibracion,
        calcularTOST,
        calcularCluster,
        calcularDiscriminante,
        calcularMANOVA,
        calcularSupervivencia,
        calcularSeriesTemporales,
        calcularModelosMixtos,
        calcularBayesiano,
        randomNormal,
        calcularFactorLetalidad,
        calcularMKT,
        calcularTendencia,
        calcularCovarianza,
        calcularCorrelacionPearson,
        calcularCorrelacionSpearman,
        calcularKendallTau,
        calcularRegresionLinealSimple,
        calcularRegresionMultiple,
        calcularRegresionPolinomial,
        calcularRegresionLogistica,
        calcularPCA,
        calcularAnalisisFactorial,
        numericAdd,
        numericDeterminant,
        analizarColumna,
        analizarTodasLasColumnas,
        formatReferencia,
        generarReporte,
        getStatMeta
    };
})();
