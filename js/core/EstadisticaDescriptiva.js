// ========================================
// MÓDULO DE ESTADÍSTICA DESCRIPTIVA
// StatAnalyzer Pro v2.2 — REFACTORIZADO CON STATSUTILS
//
// REF-1: Funciones estadísticas básicas delegadas a StatsUtils.js
// REF-2: Se mantienen pruebas de hipótesis, correlaciones avanzadas,
//         regresiones y generación de reportes como lógica propia.
// ========================================

const EstadisticaDescriptiva = (() => {
    
    // ========================================
    // REF-1: Delegación a StatsUtils
    // ========================================
    
    const Stats = StatsUtils;

    // Aliases para mantener compatibilidad con la API pública existente
    const calcularMedia = Stats.calcularMedia;
    const calcularMediana = Stats.calcularMediana;
    const calcularModa = Stats.calcularModa;
    const calcularVarianza = Stats.calcularVarianza;
    const calcularDesviacionEstandar = Stats.calcularDesviacionEstandar;
    const calcularRango = Stats.calcularRango;
    const calcularCoeficienteVariacion = Stats.calcularCoeficienteVariacion;
    const calcularPercentil = Stats.calcularPercentil;
    const calcularCuartiles = Stats.calcularCuartiles;
    const calcularIQR = Stats.calcularIQR;
    const calcularAsimetria = Stats.calcularAsimetria;
    const calcularCurtosis = Stats.calcularCurtosis;
    const calcularErrorEstandar = Stats.calcularErrorEstandar;
    const calcularCovarianza = Stats.calcularCovarianza;
    const detectarOutliersIQR = Stats.detectarOutliersIQR;
    const detectarOutliersZScore = Stats.detectarOutliersZScore;
    
    
    // ========================================
    // REF-2: Importar funciones del módulo core
    // ========================================
    const __core = window.__StatsCore;
    const {
        sortNumbers, getNumericValues, getNumericColumns,
        calcularIntervalosConfianza, calcularRMSE, calcularMAE, calcularR2,
        lgamma, calcularValorP_T, betaIncomplete, normalCDF,
        calcularValorP_ChiCuadrado, gammaIncomplete, normalInverseCDF,
        calcularTTestUnaMuestra, calcularTTestDosMuestras,
        calcularMannWhitneyU, calcularKruskalWallis,
        calcularWilcoxon, calcularFriedman, calcularTestSignos,
        calcularBootstrap, calcularANOVA, calcularValorP_F,
        calcularANOVA2Factores, calcularChiCuadrado,
        calcularTestNormalidad, calcularShapiroWilk,
        calcularCoeficientesSW, calcularValorP_ShapiroWilk,
        calcularKolmogorovSmirnov, calcularAndersonDarling,
        calcularDAgostinoPearson,
        calcularPareto, calcularLimitesCuantificacion,
        calcularLimitesCalibracion, calcularTOST,
        calcularCluster, calcularDiscriminante, calcularMANOVA,
        calcularSupervivencia, calcularSeriesTemporales,
        calcularModelosMixtos, calcularBayesiano, randomNormal,
        calcularFactorLetalidad, calcularMKT, calcularTendencia,
        calcularCorrelacionPearson, calcularCorrelacionSpearman, calcularKendallTau,
        calcularRegresionLinealSimple, calcularRegresionMultiple,
        calcularRegresionPolinomial, calcularRegresionLogistica,
        calcularPCA, calcularAnalisisFactorial,
        numericAdd, numericDeterminant,
        analizarColumna, analizarTodasLasColumnas,
        formatReferencia, generarReporte, getStatMeta,
        calcularLevene, calcularBartlett, calcularFVarianzas,
        calcularDunn, calcularTukeyHSD, calcularGamesHowell,
        calcularKappaCohen, calcularFaltaDeAjuste, calcularDurbinWatson,
        calcularF1F2, calcularGrubbs, calcularDixon, calcularIntervaloTolerancia,
        calcularValorAceptacionUSP, calcularCapacidadProceso, calcularTamanoMuestra
    } = __core;

    // FIX-AUDIT (pairing por filas): extrae columnas ALINEADAS por fila — conserva solo
    // las filas donde TODAS las columnas son numéricas válidas (misma semántica parseFloat
    // + isFinite que Stats.getNumericValues). Reemplaza el patrón
    // getNumericValues(col) + slice(0, minLength), que desalineaba pares cuando había
    // NaN/vacíos en posiciones distintas por columna.
    function getPairedValues(data, cols) {
        if (!data || !data.headers || !data.data || !Array.isArray(cols) || cols.length === 0) return [];
        const idxs = cols.map(c => data.headers.indexOf(c));
        if (idxs.some(i => i === -1)) return [];
        const out = cols.map(() => []);
        for (const row of data.data) {
            const vals = cols.map((c, k) => parseFloat(Array.isArray(row) ? row[idxs[k]] : row[c]));
            if (vals.every(v => !isNaN(v) && isFinite(v))) vals.forEach((v, k) => out[k].push(v));
        }
        return out;
    }

    function calcularAjusteDistribucion(values, distribucion, alpha) {
        if (typeof AjusteDistribuciones === 'undefined') {
            return { error: 'Módulo de ajuste de distribuciones no cargado' };
        }
        return AjusteDistribuciones.ajustar(values, distribucion, alpha);
    }
    
    function ejecutarAnalisis(data, estadisticos, hypothesisConfig = {}) {
        // Traza de la auditoría (EST-08/EST-09): nunca imputar el dataset del
        // llamador y dejar constancia de celdas y exclusiones de parseo.
        let imputacion = null;
        Stats.clearExclusionesParseo();
        if (typeof columnAnalysisConfig !== 'undefined' && columnAnalysisConfig && columnAnalysisConfig.imputeMissing) {
            const metodo = columnAnalysisConfig.imputeMethod || 'media';
            data = Object.assign({}, data, {
                data: data.data.map(function(row) {
                    return Array.isArray(row) ? row.slice() : Object.assign({}, row);
                }),
            });
            let celdasImputadas = 0;
            data.headers.forEach(function(h) {
                const r = Stats.imputeColumn(data, h, metodo);
                if (r) celdasImputadas += r.celdasImputadas;
            });
            imputacion = { metodo: metodo, celdasImputadas: celdasImputadas };
        }
        
        const numericCols = getNumericColumns(data);
        const soloPareto = estadisticos.length > 0 && estadisticos.every(s => s === 'Diagrama de Pareto');

        // Arma grupos (etiquetas + vectores) desde la config de un test con
        // columna categórica + columna numérica.
        const _gruposDesdeCfg = (cfg) => {
            const catCol = cfg && Array.isArray(cfg.categoricalCols) ? cfg.categoricalCols[0] : null;
            const numCol = cfg && cfg.numericCol;
            if (!catCol || !numCol || data.headers.indexOf(catCol) === -1 || data.headers.indexOf(numCol) === -1) return null;
            const iCat = data.headers.indexOf(catCol), iNum = data.headers.indexOf(numCol);
            const map = new Map();
            data.data.forEach(row => {
                const k = Array.isArray(row) ? row[iCat] : row[catCol];
                const raw = Array.isArray(row) ? row[iNum] : row[numCol];
                const v = parseFloat(raw);
                if (k == null || k === '' || isNaN(v) || !isFinite(v)) return;
                const key = String(k);
                if (!map.has(key)) map.set(key, []);
                map.get(key).push(v);
            });
            const labels = Array.from(map.keys());
            return { labels, grupos: labels.map(k => map.get(k)) };
        };
        const _alfa = (cfg) => {
            const a = cfg && parseFloat(cfg.nivelAlfa);
            return isFinite(a) && a > 0 && a < 1 ? a : 0.05;
        };

        if (numericCols.length === 0 && !soloPareto) {
            throw new Error('No se encontraron columnas numéricas para analizar');
        }
        
        const resultados = {};
        const contarObservacionesValidas = (cfg) => {
            const cols = [];
            const add = (v) => { if (v && typeof v === 'string') cols.push(v); };
            ['numericCol', 'columnaX', 'columnaY', 'columnaObservada', 'columnaPredicha', 'columnaTiempo']
                .forEach(k => add(cfg && cfg[k]));
            ['columnas', 'columnasX', 'numericCols'].forEach(k => {
                if (cfg && Array.isArray(cfg[k])) cfg[k].forEach(add);
            });
            // Columnas configuradas que ya no existen (config de otro dataset):
            // se ignoran para no bloquear el test antes de su detección automática.
            const validCols = cols.filter(c => data.headers.indexOf(c) !== -1);
            if (!validCols.length) return Array.isArray(data.data) ? data.data.length : 0;
            const counts = validCols.map(c => Stats.getNumericValues(data, c).length).filter(n => n > 0);
            return counts.length ? Math.min(...counts) : 0;
        };
        const alternativaDe = (cfg) => {
            const t = cfg && (cfg.tipoTest || cfg.alternativa);
            if (t === 'unilateral-mayor' || t === 'mayor') return 'mayor';
            if (t === 'unilateral-menor' || t === 'menor') return 'menor';
            return 'bilateral';
        };
        const agregarEfectoTamano = (stat, res) => {
            if (!res || res.error || typeof res !== 'object') return;
            const set = (obj, metrica, valor, formula) => {
                if (obj && typeof obj === 'object' && typeof valor === 'number' && isFinite(valor)) {
                    obj.efectoTamano = { metrica, valor: parseFloat(valor.toFixed(4)), formula };
                }
            };
            const enHijos = (fn) => {
                Object.values(res).forEach(v => { if (v && typeof v === 'object' && !Array.isArray(v)) fn(v); });
            };
            switch (stat) {
                case 'Test de Shapiro-Wilk':
                    enHijos(r => set(r, 'W de Shapiro-Wilk', r.estadisticoW, 'W ∈ [0, 1]; cercano a 1 = normalidad'));
                    break;
                case 'T-Test (una muestra)':
                    enHijos(r => {
                        if (r.desviacionEstandar) {
                            set(r, 'd de Cohen', (r.mediaMuestral - r.mediaHipotesis) / r.desviacionEstandar, 'd = (x̄ − μ₀) / s');
                        }
                    });
                    break;
                case 'T-Test (dos muestras)':
                    enHijos(r => {
                        if (!r.grupo1 || !r.grupo2) return;
                        const n1 = r.grupo1.n, n2 = r.grupo2.n;
                        const sp = Math.sqrt(((n1 - 1) * r.grupo1.varianza + (n2 - 1) * r.grupo2.varianza) / (n1 + n2 - 2));
                        if (sp > 0) set(r, 'd de Cohen', (r.grupo1.media - r.grupo2.media) / sp, 'd = (x̄₁ − x̄₂) / s_pooled');
                    });
                    break;
                case 'Test TOST (Equivalencia)':
                    set(res, 'd de Cohen', res.d, 'd = (x̄₁ − x̄₂) / s_pooled');
                    break;
                case 'ANOVA One-Way':
                    if (typeof res.SSB === 'number') {
                        set(res, 'η²', res.SSB / (res.SSB + res.SSW), 'η² = SSB / SST');
                    }
                    break;
                case 'ANOVA Two-Way': {
                    const sse = res.residual && res.residual.SS;
                    if (typeof sse === 'number' && sse > 0) {
                        if (res.factor1) set(res.factor1, 'η² parcial (Factor 1)', res.factor1.SS / (res.factor1.SS + sse), 'η²p = SSfactor / (SSfactor + SSerror)');
                        if (res.factor2) set(res.factor2, 'η² parcial (Factor 2)', res.factor2.SS / (res.factor2.SS + sse), 'η²p = SSfactor / (SSfactor + SSerror)');
                        if (res.interaccion) set(res.interaccion, 'η² parcial (Interacción)', res.interaccion.SS / (res.interaccion.SS + sse), 'η²p = SSAB / (SSAB + SSerror)');
                    }
                    break;
                }
                case 'Chi-Cuadrado':
                    if (res.tablaObservada) {
                        const r = res.tablaObservada.length, c = res.tablaObservada[0]?.length || 0;
                        if (r > 1 && c > 1 && res.N > 0) {
                            set(res, 'V de Cramér', Math.sqrt(res.estadisticoChi2 / (res.N * Math.min(r - 1, c - 1))), 'V = √(χ² / (n·min(r−1,c−1)))');
                        }
                    }
                    break;
                case 'Correlación Pearson': set(res, 'r de Pearson', res.r, 'r ∈ [−1, 1]'); break;
                case 'Correlación Spearman': set(res, 'ρ de Spearman', res.rho, 'ρ ∈ [−1, 1]'); break;
                case 'Correlación Kendall Tau': set(res, 'τ de Kendall', res.tau, 'τ ∈ [−1, 1]'); break;
                case 'Regresión Lineal Simple': set(res, 'R²', res.r2, 'R² = 1 − SSres/SStot'); break;
                case 'Regresión Lineal Múltiple':
                case 'Regresión Polinomial':
                    set(res, 'R² ajustado', res.r2Adj, 'R²adj = 1 − (1−R²)(n−1)/(n−k−1)');
                    break;
                case 'Regresión Logística': set(res, 'AUC-ROC', res.auc, 'AUC ∈ [0.5, 1]; 0.5 = azar'); break;
                case 'Mann-Whitney U': set(res, 'r (rank-biserial)', res.tamanoEfecto, 'r = |Z| / √N'); break;
                case 'Kruskal-Wallis':
                    if (typeof res.H === 'number' && res.totalObservaciones > res.grupos) {
                        set(res, 'η² (Kruskal-Wallis)', Math.max(0, (res.H - res.grupos + 1) / (res.totalObservaciones - res.grupos)), 'η² = (H − k + 1) / (n − k)');
                    }
                    break;
                case 'Wilcoxon':
                    if (typeof res.z === 'number' && res.n > 0) set(res, 'r (rank-biserial)', res.z / Math.sqrt(res.n), 'r = Z / √n');
                    break;
                case 'Friedman':
                    if (typeof res.ChiSq === 'number' && res.bloques > 0 && res.tratamientos > 1) {
                        set(res, 'W de Kendall', res.ChiSq / (res.bloques * (res.tratamientos - 1)), 'W = χ²_r / (n(k−1))');
                    }
                    break;
                case 'Test de Signos': {
                    const N = (res.positivos || 0) + (res.negativos || 0);
                    if (N > 0) set(res, 'r (binomial)', (res.positivos - res.negativos) / N, 'r = (n₊ − n₋) / N');
                    break;
                }
                case 'PCA (Componentes Principales)':
                    if (Array.isArray(res.varianceExplained) && res.varianceExplained.length) {
                        set(res, 'Varianza explicada (CP1)', res.varianceExplained[0], 'VE₁ = λ₁/Σλ × 100');
                    }
                    break;
                case 'Análisis de Cluster': set(res, 'Coeficiente de Silhouette', res.silhouette, 's(i) = (b−a)/max(a,b)'); break;
                case 'Análisis Discriminante': set(res, 'Lambda de Wilks (Λ)', res.lambda, 'Λ = |W|/|T| ∈ [0,1]'); break;
                case 'M-ANOVA': set(res, 'η² parcial multivariado (Pillai)', res.etaCuadradoP, 'η²p = Pillai / s'); break;
                case 'Bootstrap':
                    if (res.ic && typeof res.ic.inferior === 'number' && typeof res.ic.superior === 'number') {
                        set(res, 'Amplitud del IC bootstrap', res.ic.superior - res.ic.inferior, 'Amplitud = θ*_(sup) − θ*_(inf)');
                    }
                    break;
                case 'Análisis de Supervivencia':
                    if (res.logRank && typeof res.logRank.hr === 'number') {
                        set(res, 'Hazard Ratio (Mantel-Haenszel)', res.logRank.hr, 'HR = (O₁/E₁)/(O₂/E₂)');
                    }
                    break;
                case 'Modelos Mixtos': set(res, 'ICC', res.icc, 'ICC = τ²/(τ²+σ²)'); break;
                case 'Análisis Bayesiano': set(res, 'Factor de Bayes (BF₁₀)', res.factorBayes, 'BF₁₀ = P(D|H₁)/P(D|H₀)'); break;
                default: break;
            }
        };
        const evaluarAdvertencias = (stat, cfg, res, hypothesis, data) => {
            if (!res || res.error || !cfg || !Array.isArray(cfg.advertencias) || !cfg.advertencias.length) return;
            const hyp = hypothesis || {};
            const encontradas = [];
            const agregar = (cond) => {
                const item = cfg.advertencias.find(a => a.condicion === cond);
                if (item && !encontradas.some(x => x.condicion === cond)) encontradas.push({ condicion: cond, mensaje: item.mensaje });
            };
            const tiene = (cond) => cfg.advertencias.some(a => a.condicion === cond);
            const cond = (name, test) => { if (test && tiene(name)) agregar(name); };

            // Objetos anidados (resultado principal y un nivel de columnas/factores).
            const objetos = [];
            const recorrer = (obj, depth) => {
                if (!obj || typeof obj !== 'object' || Array.isArray(obj) || depth > 2) return;
                if (objetos.includes(obj)) return;
                objetos.push(obj);
                Object.values(obj).forEach(v => recorrer(v, depth + 1));
            };
            recorrer(res, 0);

            // Columnas configuradas y sus valores reales.
            const cols = [];
            const addCol = (v) => { if (v && typeof v === 'string') cols.push(v); };
            ['numericCol', 'columnaX', 'columnaY', 'columnaObservada', 'columnaPredicha', 'columnaTiempo']
                .forEach(k => addCol(hyp[k]));
            ['columnas', 'columnasX', 'numericCols'].forEach(k => { if (Array.isArray(hyp[k])) hyp[k].forEach(addCol); });
            // Ignorar columnas configuradas que ya no existen (config de otro dataset).
            const series = cols
                .filter(c => data.headers.indexOf(c) !== -1)
                .map(c => Stats.getNumericValues(data, c))
                .filter(v => v && v.length);
            const todos = series.flat();

            // ── Umbrales de n genéricos ──
            const ns = objetos
                .map(o => o.n ?? o.totalObservaciones ?? o.N ?? o.nObservaciones)
                .filter(v => typeof v === 'number');
            const nsEval = ns.length ? ns : series.map(v => v.length);
            const umbrales = {
                n_menor_5: 5, n_menor_6: 6, n_menor_8: 8, n_menor_10: 10,
                n_menor_20: 20, n_menor_30: 30, n_menor_50: 50,
                n_mayor_50: 50, n_mayor_2000: 2000, n_mayor_5000: 5000,
            };
            Object.keys(umbrales).forEach(c => {
                if (!tiene(c) || !nsEval.length) return;
                if (c.startsWith('n_menor') && nsEval.some(n => n < umbrales[c])) agregar(c);
                if (c.startsWith('n_mayor') && nsEval.some(n => n > umbrales[c])) agregar(c);
            });

            // ── Condiciones genéricas por objeto ──
            objetos.forEach(o => {
                if (typeof o.r2 === 'number' && o.r2 < 0.99) agregar('r2_menor_099');
                if (typeof o.B === 'number' && o.B < 1000) agregar('b_menor_1000');
                if (typeof o.k === 'number' && o.k < 3 && tiene('k_menor_3')) agregar('k_menor_3');
                if (o.converged === false || (Array.isArray(o.warnings) && o.warnings.some(w => /converg/i.test(String(w))))) agregar('no_convergencia');
                if (typeof o.rHat === 'number' && o.rHat > 1.01) agregar('no_convergencia');
            });

            // ── Helpers estadísticos ──
            const sd = (arr) => {
                if (!Array.isArray(arr) || arr.length < 2) return 0;
                const m = arr.reduce((a, b) => a + b, 0) / arr.length;
                return Math.sqrt(arr.reduce((a, v) => a + (v - m) ** 2, 0) / (arr.length - 1));
            };
            const esNoNormal = (vals) => {
                if (!Array.isArray(vals) || vals.length < 3 || vals.length > 5000) return false;
                try {
                    const r = calcularShapiroWilk(vals);
                    return !!(r && !r.error && r.valorP < 0.05);
                } catch (e) { return false; }
            };
            const ratioVarianzas = (arr) => {
                const v = (arr || []).filter(x => typeof x === 'number' && isFinite(x) && x >= 0);
                if (v.length < 2) return 1;
                const max = Math.max(...v), min = Math.min(...v);
                if (min === 0) return max > 0 ? Infinity : 1;
                return max / min;
            };
            const ratioStds = (arr) => {
                const v = (arr || []).filter(x => typeof x === 'number' && isFinite(x) && x > 0);
                return v.length > 1 ? Math.max(...v) / Math.min(...v) : 1;
            };
            const gruposCategoria = () => {
                const cat = Array.isArray(hyp.categoricalCols) ? hyp.categoricalCols[0] : null;
                const num = hyp.numericCol;
                if (!cat || !num || !data || !Array.isArray(data.data)) return [];
                const idxCat = Array.isArray(data.headers) ? data.headers.indexOf(cat) : -1;
                const idxNum = Array.isArray(data.headers) ? data.headers.indexOf(num) : -1;
                const map = new Map();
                data.data.forEach(row => {
                    const g = Array.isArray(row) ? row[idxCat] : row[cat];
                    const raw = Array.isArray(row) ? row[idxNum] : row[num];
                    const v = parseFloat(raw);
                    if (g === undefined || g === null || !isFinite(v)) return;
                    if (!map.has(g)) map.set(g, []);
                    map.get(g).push(v);
                });
                return [...map.values()].filter(g => g.length);
            };
            // Levene (centrado en la mediana, Brown-Forsythe) sobre los grupos.
            const leveneP = (grupos) => {
                if (!Array.isArray(grupos) || grupos.length < 2) return null;
                const z = grupos.map(g => {
                    const med = calcularMediana(g);
                    return g.map(v => Math.abs(v - med));
                });
                const a = calcularANOVA(z);
                return a && !a.error ? a.valorP : null;
            };

            // ── Descriptiva ──
            cond('asimetria_alta', series.some(v => Math.abs(calcularAsimetria(v, true)) > 1));
            cond('distribucion_asimetrica', series.some(v => Math.abs(calcularAsimetria(v, true)) > 1));
            cond('outliers_detectados', series.some(v => detectarOutliersIQR(v).length > 0));
            cond('media_cercana_cero', series.some(v => {
                const m = calcularMedia(v), s = calcularDesviacionEstandar(v, true);
                return s > 0 && Math.abs(m) < 0.1 * s;
            }));
            cond('valores_negativos', series.some(v => v.some(x => x < 0)));
            cond('unidades_cuadradas', stat === 'Varianza');
            cond('unidades_diferentes', stat === 'Covarianza');
            cond('moda_multiple', stat === 'Moda' && Object.values(res).some(v => Array.isArray(v) && v.length > 1));

            // ── Normalidad y homocedasticidad ──
            cond('no_normalidad', (
                (stat === 'T-Test (una muestra)' || stat === 'Intervalos de Confianza') && series.some(esNoNormal)
            ) || (stat === 'ANOVA One-Way' && esNoNormal(res.residuos)));
            cond('no_normalidad_alguno', stat === 'T-Test (dos muestras)' && (() => {
                const gs = gruposCategoria();
                return gs.length >= 2 ? gs.some(esNoNormal) : series.some(esNoNormal);
            })());
            cond('no_normalidad_residuos', [
                'Regresión Lineal Simple', 'Regresión Lineal Múltiple', 'Regresión Polinomial',
            ].includes(stat) && esNoNormal(res.residuos));
            cond('no_homocedasticidad', stat === 'ANOVA One-Way' && (() => {
                const p = leveneP(gruposCategoria());
                return p !== null ? p < 0.05 : ratioVarianzas(res.varianzas) > 4;
            })());
            cond('heterocedasticidad', [
                'Regresión Lineal Simple', 'Regresión Lineal Múltiple',
            ].includes(stat) && (() => {
                if (!Array.isArray(res.predicciones) || !Array.isArray(res.residuos)) return false;
                const abs = res.residuos.map(Math.abs);
                const c = calcularCorrelacionPearson(res.predicciones, abs);
                return !!(c && !c.error && Math.abs(c.r) > 0.3);
            })());
            cond('outliers_influyentes', [
                'Regresión Lineal Simple', 'Regresión Lineal Múltiple',
            ].includes(stat) && (() => {
                if (!Array.isArray(res.residuos)) return false;
                const s = sd(res.residuos);
                return s > 0 && res.residuos.some(r => Math.abs(r) > 3 * s);
            })());

            // ── Regresión múltiple / polinomial ──
            cond('n_a_predictores', stat === 'Regresión Lineal Múltiple'
                && typeof res.n === 'number' && typeof res.k === 'number' && res.n < 10 * res.k);
            cond('vif_alto', stat === 'Regresión Lineal Múltiple'
                && Array.isArray(res.vif) && res.vif.length && Math.max(...res.vif) > 10);
            cond('r2_alto_sin_sentido', stat === 'R² (Coef. Determinación)'
                && typeof res.r2 === 'number' && res.r2 > 0.9);
            cond('grado_alto', stat === 'Regresión Polinomial' && res.grado > 4);

            // ── Regresión logística ──
            cond('clase_desbalanceada', stat === 'Regresión Logística'
                && typeof res.nPositivos === 'number' && res.n > 0
                && (Math.min(res.nPositivos, res.nNegativos) / res.n) < 0.2);
            cond('separacion_perfecta', stat === 'Regresión Logística' && res.exactitud === 1);

            // ── Tests no paramétricos y correlaciones ──
            cond('muchos_empates', [
                'Mann-Whitney U', 'Kruskal-Wallis', 'Wilcoxon', 'Correlación Spearman', 'Correlación Kendall Tau',
            ].includes(stat) && typeof res.proporcionEmpates === 'number' && res.proporcionEmpates > 0.2);
            cond('n_muy_desigual', stat === 'T-Test (dos muestras)' && res.grupo1 && res.grupo2
                && Math.max(res.grupo1.n, res.grupo2.n) / Math.min(res.grupo1.n, res.grupo2.n) > 2);
            cond('n_por_grupo_menor_5', stat === 'Kruskal-Wallis'
                && typeof res.minGrupo === 'number' && res.minGrupo < 5);
            cond('k_menor_3', stat === 'Friedman' && typeof res.tratamientos === 'number' && res.tratamientos < 3);
            cond('n_menor_5', stat === 'Friedman' && typeof res.bloques === 'number' && res.bloques < 5);
            cond('potencia_baja', stat === 'Test de Signos' && typeof res.n === 'number' && res.n < 20);
            cond('no_linealidad', stat === 'Correlación Pearson' && series.length >= 2 && (() => {
                const sp = calcularCorrelacionSpearman(series[0], series[1]);
                return !!(sp && !sp.error && Math.abs(Math.abs(res.r) - Math.abs(sp.rho)) > 0.2);
            })());

            // ── Chi-cuadrado, K-S, Pareto y TOST ──
            cond('frec_esperada_menor_5', stat === 'Chi-Cuadrado'
                && typeof res.minEsperado === 'number' && res.minEsperado < 5);
            cond('tabla_2x2', stat === 'Chi-Cuadrado' && res.tabla2x2 && res.N < 20);
            cond('datos_discretos', stat === 'Test de Kolmogorov-Smirnov' && series.some(v => {
                const unicos = new Set(v);
                return v.length > 0 && (unicos.size / v.length) < 0.5;
            }));
            cond('pocos_datos', stat === 'Diagrama de Pareto'
                && Array.isArray(res.datosCompletos) && res.datosCompletos.length < 5);
            cond('delta_no_justificado', stat === 'Test TOST (Equivalencia)'
                && (hyp.delta === undefined || hyp.delta === null || hyp.delta === ''));
            cond('n_insuficiente', stat === 'Test TOST (Equivalencia)'
                && (res.n1 < 10 || res.n2 < 10));

            // ── ANOVA Two-Way ──
            cond('interaccion_significativa', stat === 'ANOVA Two-Way'
                && res.interaccion && res.interaccion.p < (hyp.nivelAlfa || 0.05));
            cond('diseno_desbalanceado', stat === 'ANOVA Two-Way' && res.disenoBalanceado === false);

            // ── Multivariado ──
            cond('escala_diferente', ['PCA (Componentes Principales)', 'Análisis de Cluster'].includes(stat)
                && ratioStds(res.stds) > 10);
            cond('variables_no_correlacionadas', stat === 'PCA (Componentes Principales)'
                && Array.isArray(res.varianceExplained) && res.varianceExplained[0] < 20);
            cond('k_no_especificado', stat === 'Análisis de Cluster' && !hyp.k);
            cond('multicolinealidad', stat === 'Análisis Discriminante'
                && typeof res.condicionSw === 'number' && res.condicionSw > 30);

            // ── Supervivencia, series, mixtos y Bayes ──
            cond('pocos_eventos', stat === 'Análisis de Supervivencia' && (() => {
                if (!Array.isArray(res.curvas)) return false;
                const eventos = res.curvas.reduce((s, c) => s + (c.km || []).reduce((a, p) => a + (p.events || 0), 0), 0);
                return eventos < 10 * Math.max(1, res.curvas.length);
            })());
            cond('no_estacionaria', stat === 'Series Temporales' && Array.isArray(res.tendencia)
                && res.tendencia.length > 1 && typeof res.desviacion === 'number' && res.desviacion > 0
                && Math.abs(res.tendencia[res.tendencia.length - 1] - res.tendencia[0]) > 0.5 * res.desviacion);
            cond('icc_muy_bajo', stat === 'Modelos Mixtos' && typeof res.icc === 'number' && res.icc < 0.05);
            cond('n_grupos_insuficiente', stat === 'Modelos Mixtos'
                && typeof res.nGrupos === 'number' && res.nGrupos < 10);
            cond('prior_influyente', stat === 'Análisis Bayesiano' && typeof res.n === 'number' && res.n < 30);

            // ── Métricas de error ──
            if (stat === 'RMSE' && hyp.columnaObservada && hyp.columnaPredicha) {
                const [obs, pred] = getPairedValues(data, [hyp.columnaObservada, hyp.columnaPredicha]);
                const resid = obs.map((v, i) => v - pred[i]);
                const s = sd(resid);
                cond('outliers_residuos', s > 0 && resid.some(r => Math.abs(r) > 3 * s));
            }
            if (stat === 'MAE' && hyp.columnaObservada && hyp.columnaPredicha) {
                const [obs, pred] = getPairedValues(data, [hyp.columnaObservada, hyp.columnaPredicha]);
                const mae = calcularMAE(obs, pred);
                const rmse = calcularRMSE(obs, pred);
                cond('comparar_con_rmse', rmse > 0 && mae < 0.5 * rmse);
            }

            // ── Calidad: F0 y MKT ──
            cond('f0_bajo_minimo', stat === 'Factor de Letalidad (F0)'
                && hyp.umbral_F0_min !== undefined
                && objetos.some(o => typeof o.F0 === 'number' && o.F0 < parseFloat(hyp.umbral_F0_min)));
            cond('mkt_fuera_limites', stat === 'MKT (Mean Kinetic Temperature)'
                && objetos.some(o => typeof o.MKT_C === 'number'
                    && ((hyp.limite_max !== undefined && o.MKT_C > parseFloat(hyp.limite_max))
                        || (hyp.limite_min !== undefined && o.MKT_C < parseFloat(hyp.limite_min)))));

            // ── Pareto: distribución uniforme (sin causas vitales) ──
            if (stat === 'Diagrama de Pareto' && Array.isArray(res.datosCompletos) && res.datosCompletos.length > 1) {
                const vals = res.datosCompletos.map(d => d.conteo);
                const media = vals.reduce((s, v) => s + v, 0) / vals.length;
                const desv = Math.sqrt(vals.reduce((s, v) => s + (v - media) ** 2, 0) / vals.length);
                cond('distribucion_uniforme', media > 0 && desv / media < 0.1);
            }

            if (encontradas.length) res.advertencias = encontradas;
        };
        const aplicarNivelAlfa = (obj, alfa, seen) => {
            if (!obj || typeof obj !== 'object') return;
            seen = seen || new WeakSet();
            if (seen.has(obj)) return;
            seen.add(obj);
            const p = obj.valorP !== undefined ? obj.valorP : (obj.pValue !== undefined ? obj.pValue : obj.p);
            if (typeof p === 'number' && isFinite(p)) {
                if (typeof obj.significativo === 'boolean') obj.significativo = p < alfa;
                if (typeof obj.significante === 'boolean') obj.significante = p < alfa;
                if (typeof obj.esNormal === 'boolean') obj.esNormal = p >= alfa;
                if (typeof obj.interpretacion === 'string') {
                    obj.interpretacion = obj.interpretacion.replace(/0\.05/g, String(alfa));
                }
            }
            Object.keys(obj).forEach(k => aplicarNivelAlfa(obj[k], alfa, seen));
        };
        
        estadisticos.forEach(stat => {
            try {
            // FIX-AUDIT (A1): respetar minMuestra/maxMuestra del catálogo también en batch.
            const statCfg = (typeof ESTADISTICOS_CONFIG !== 'undefined') ? ESTADISTICOS_CONFIG[stat] : null;
            if (statCfg) {
                const nValidos = contarObservacionesValidas(hypothesisConfig[stat]);
                if (statCfg.minMuestra && nValidos < statCfg.minMuestra) {
                    resultados[stat] = { error: `${stat} requiere al menos ${statCfg.minMuestra} observaciones válidas (hay ${nValidos}).` };
                    return;
                }
                if (statCfg.maxMuestra && nValidos > statCfg.maxMuestra) {
                    resultados[stat] = { error: `${stat} admite como máximo ${statCfg.maxMuestra} observaciones válidas (hay ${nValidos}).` };
                    return;
                }
            }
            switch (stat) {
                case 'Media Aritmética':
                    resultados['Media Aritmética'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Media Aritmética'][col] = calcularMedia(values);
                    });
                    break;
                    
                case 'Mediana':
                    resultados['Mediana'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Mediana'][col] = calcularMediana(values);
                    });
                    break;
                
                case 'Moda':
                    resultados['Moda'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Moda'][col] = calcularModa(values);
                    });
                    break;
                
                case 'Mediana y Moda':
                    resultados['Mediana'] = {};
                    resultados['Moda'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Mediana'][col] = calcularMediana(values);
                        resultados['Moda'][col] = calcularModa(values);
                    });
                    break;
                    
                case 'Desviación Estándar':
                    resultados['Desviación Estándar'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Desviación Estándar'][col] = calcularDesviacionEstandar(values);
                    });
                    break;
                    
                case 'Varianza':
                    resultados['Varianza'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Varianza'][col] = calcularVarianza(values);
                    });
                    break;
                    
                case 'Percentiles':
                    resultados['Percentiles'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Percentiles'][col] = {
                            P10: calcularPercentil(values, 10),
                            P25: calcularPercentil(values, 25),
                            P50: calcularPercentil(values, 50),
                            P75: calcularPercentil(values, 75),
                            P90: calcularPercentil(values, 90)
                        };
                    });
                    break;
                    
                case 'Rango y Amplitud':
                    resultados['Rango y Amplitud'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Rango y Amplitud'][col] = {
                            minimo: Math.min(...values),
                            maximo: Math.max(...values),
                            rango: calcularRango(values),
                            amplitud: calcularRango(values)
                        };
                    });
                    break;

                case 'Asimetría (Skewness)':
                    resultados['Asimetría (Skewness)'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Asimetría (Skewness)'][col] = calcularAsimetria(values);
                    });
                    break;

                case 'Curtosis (Kurtosis)':
                    resultados['Curtosis (Kurtosis)'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Curtosis (Kurtosis)'][col] = calcularCurtosis(values);
                    });
                    break;

                case 'Error Estándar':
                    resultados['Error Estándar'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Error Estándar'][col] = calcularErrorEstandar(values);
                    });
                    break;

                case 'Intervalos de Confianza':
                    resultados['Intervalos de Confianza'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Intervalos de Confianza'][col] = calcularIntervalosConfianza(values);
                    });
                    break;

                case 'Detección de Outliers':
                    resultados['Detección de Outliers'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Detección de Outliers'][col] = {
                            IQR: detectarOutliersIQR(values, { detailed: true }),
                            ZScore: detectarOutliersZScore(values, { detailed: true })
                        };
                    });
                    break;

                case 'Coeficiente de Variación':
                    resultados['Coeficiente de Variación'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Coeficiente de Variación'][col] = calcularCoeficienteVariacion(values);
                    });
                    break;

                case 'T-Test (una muestra)':
                    {
                        // FIX-AUDIT (C4): μ₀ y alternativa configurables (antes μ₀ siempre 0).
                        const cfg = hypothesisConfig['T-Test (una muestra)'] || {};
                        const mu = parseFloat(cfg.mediaHipotesis);
                        const mediaHipotesis = isFinite(mu) ? mu : 0;
                        const alternativa = alternativaDe(cfg);
                        const cols = cfg.numericCol ? [cfg.numericCol] : numericCols;
                        resultados['T-Test (una muestra)'] = {};
                        cols.forEach(col => {
                            const values = getNumericValues(data, col);
                            const res = calcularTTestUnaMuestra(values, mediaHipotesis, alternativa);
                            if (!res.error) res.columna = col;
                            resultados['T-Test (una muestra)'][col] = res;
                        });
                    }
                    break;

                case 'T-Test (dos muestras)':
                    // Usar configuración de hipótesis si está disponible
                    if (hypothesisConfig['T-Test (dos muestras)'] && hypothesisConfig['T-Test (dos muestras)'].categoricalCols?.length >= 1) {
                        const cfg = hypothesisConfig['T-Test (dos muestras)'];
                        const catCol = cfg.categoricalCols[0];
                        const numCol = cfg.numericCol;
                        
                        // Obtener los 2 grupos únicos
                        const gruposUnicos = [...new Set(data.data.map(row => row[catCol]).filter(v => v !== null && v !== ''))];
                        
                        if (gruposUnicos.length !== 2) {
                            resultados['T-Test (dos muestras)'] = { error: `Se requieren exactamente 2 grupos. Se encontraron ${gruposUnicos.length} en "${catCol}".` };
                        } else {
                            const grupo1 = gruposUnicos[0];
                            const grupo2 = gruposUnicos[1];
                            
                            const values1 = data.data
                                .filter(row => row[catCol] === grupo1)
                                .map(row => parseFloat(row[numCol]))
                                .filter(v => !isNaN(v) && isFinite(v));
                            
                            const values2 = data.data
                                .filter(row => row[catCol] === grupo2)
                                .map(row => parseFloat(row[numCol]))
                                .filter(v => !isNaN(v) && isFinite(v));
                            
                            resultados['T-Test (dos muestras)'] = {
                                [`${grupo1} vs ${grupo2}`]: calcularTTestDosMuestras([values1, values2], alternativaDe(hypothesisConfig['T-Test (dos muestras)']))
                            };
                            resultados['T-Test (dos muestras)'].columnaAgrupacion = catCol;
                            resultados['T-Test (dos muestras)'].columnaValores = numCol;
                            resultados['T-Test (dos muestras)'].grupo1 = grupo1;
                            resultados['T-Test (dos muestras)'].grupo2 = grupo2;
                        }
                    } else if (numericCols.length >= 2) {
                        // Fallback: usar columnas numéricas (comportamiento anterior)
                        const values1 = getNumericValues(data, numericCols[0]);
                        const values2 = getNumericValues(data, numericCols[1]);
                        resultados['T-Test (dos muestras)'] = {
                            [`${numericCols[0]} vs ${numericCols[1]}`]: calcularTTestDosMuestras([values1, values2], alternativaDe(hypothesisConfig['T-Test (dos muestras)']))
                        };
                    }
                    break;

                case 'ANOVA One-Way':
                    // Usar configuración de hipótesis si está disponible
                    if (hypothesisConfig['ANOVA One-Way'] && hypothesisConfig['ANOVA One-Way'].categoricalCols?.length >= 1) {
                        const cfg = hypothesisConfig['ANOVA One-Way'];
                        const catCol = cfg.categoricalCols[0];
                        const numCol = cfg.numericCol;
                        
                        // Obtener grupos únicos
                        const gruposUnicos = [...new Set(data.data.map(row => row[catCol]).filter(v => v !== null && v !== ''))];
                        
                        // Crear grupos con valores numéricos
                        const grupos = gruposUnicos.map(grupo => {
                            const values = data.data
                                .filter(row => row[catCol] === grupo)
                                .map(row => parseFloat(row[numCol]))
                                .filter(v => !isNaN(v) && isFinite(v));
                            return values;
                        });
                        
                        resultados['ANOVA One-Way'] = calcularANOVA(grupos);
                        resultados['ANOVA One-Way'].columnaAgrupacion = catCol;
                        resultados['ANOVA One-Way'].columnaValores = numCol;
                        // FIX-AUDIT (A4): no sobrescribir `grupos` (nº de grupos); etiquetas aparte
                        resultados['ANOVA One-Way'].etiquetasGrupos = gruposUnicos;
                    } else if (numericCols.length >= 2) {
                        // Fallback: usar columnas numéricas como grupos (comportamiento anterior)
                        const grupos = numericCols.map(col => getNumericValues(data, col));
                        resultados['ANOVA One-Way'] = calcularANOVA(grupos);
                        resultados['ANOVA One-Way'].etiquetasGrupos = numericCols;
                    }
                    break;

                case 'Chi-Cuadrado':
                    // Usar configuración de hipótesis si está disponible
                    if (hypothesisConfig['Chi-Cuadrado'] && hypothesisConfig['Chi-Cuadrado'].categoricalCols?.length >= 2) {
                        const cfg = hypothesisConfig['Chi-Cuadrado'];
                        const catCol1 = cfg.categoricalCols[0];
                        const catCol2 = cfg.categoricalCols[1];
                        
                        // Obtener valores únicos de cada columna categórica
                        const valores1 = [...new Set(data.data.map(row => row[catCol1]).filter(v => v !== null && v !== ''))];
                        const valores2 = [...new Set(data.data.map(row => row[catCol2]).filter(v => v !== null && v !== ''))];
                        
                        // Crear tabla de contingencia
                        const tabla = valores1.map(v1 => 
                            valores2.map(v2 => 
                                data.data.filter(row => row[catCol1] === v1 && row[catCol2] === v2).length
                            )
                        );
                        
                        resultados['Chi-Cuadrado'] = calcularChiCuadrado(tabla);
                        resultados['Chi-Cuadrado'].columna1 = catCol1;
                        resultados['Chi-Cuadrado'].columna2 = catCol2;
                        resultados['Chi-Cuadrado'].valores1 = valores1;
                        resultados['Chi-Cuadrado'].valores2 = valores2;
                    } else if (numericCols.length >= 2) {
                        // Fallback: usar columnas numéricas con binning (pareadas por fila)
                        // FIX-AUDIT: antes dos filtros independientes + col2[i] desalineado
                        const [col1, col2] = getPairedValues(data, [numericCols[0], numericCols[1]]);
                        const bins = 4;
                        const min1 = Math.min(...col1), max1 = Math.max(...col1);
                        const min2 = Math.min(...col2), max2 = Math.max(...col2);
                        const step1 = (max1 - min1) / bins, step2 = (max2 - min2) / bins;
                        if (step1 === 0 || step2 === 0) {
                            resultados['Chi-Cuadrado'] = { error: 'No se puede calcular Chi-Cuadrado: una o más columnas tienen varianza cero (todos los valores iguales)' };
                        } else {
                            const tabla = Array(bins).fill(null).map(() => Array(bins).fill(0));
                            col1.forEach((v, i) => {
                                const r = Math.min(Math.floor((v - min1) / step1), bins - 1);
                                const c = Math.min(Math.floor((col2[i] - min2) / step2), bins - 1);
                                tabla[r][c]++;
                            });
                            resultados['Chi-Cuadrado'] = calcularChiCuadrado(tabla);
                        }
                    }
                    break;

                case 'Tendencia':
                    resultados['Tendencia'] = {};
                    var tenCfg = hypothesisConfig['Tendencia'] || {};
                    var tenTipo = tenCfg.tipo || 'lineal';
                    var tenPasos = parseInt(tenCfg.pasos) || 5;
                    var tenVentana = parseInt(tenCfg.ventana) || 3;
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Tendencia'][col] = calcularTendencia(values, tenTipo, tenPasos, tenVentana);
                    });
                    break;

                // ── Validaciones: homocedasticidad, post-hoc, acuerdo, regresión ──
                case 'Test de Levene (homocedasticidad)':
                case 'Test de Bartlett (homocedasticidad)': {
                    const cfg = hypothesisConfig[stat] || {};
                    const gr = _gruposDesdeCfg(cfg);
                    if (!gr) {
                        resultados[stat] = { error: 'Configure la columna de agrupación y la columna numérica' };
                    } else {
                        const res = stat.indexOf('Levene') !== -1 ? calcularLevene(gr.grupos) : calcularBartlett(gr.grupos);
                        if (res && !res.error) {
                            res.columnaAgrupacion = cfg.categoricalCols[0];
                            res.columnaValores = cfg.numericCol;
                            res.etiquetasGrupos = gr.labels;
                        }
                        resultados[stat] = res;
                    }
                    break;
                }
                case 'Test F de varianzas (2 grupos)': {
                    const cfg = hypothesisConfig[stat] || {};
                    const gr = _gruposDesdeCfg(cfg);
                    if (!gr) {
                        resultados[stat] = { error: 'Configure la columna de agrupación (2 niveles) y la numérica' };
                    } else if (gr.grupos.length !== 2) {
                        resultados[stat] = { error: 'La columna de grupo debe tener exactamente 2 niveles' };
                    } else {
                        const res = calcularFVarianzas(gr.grupos[0], gr.grupos[1]);
                        if (res && !res.error) {
                            res.columnaAgrupacion = cfg.categoricalCols[0];
                            res.columnaValores = cfg.numericCol;
                            res.etiquetasGrupos = gr.labels;
                        }
                        resultados[stat] = res;
                    }
                    break;
                }
                case 'Post-hoc de Dunn (Kruskal-Wallis)':
                case 'Tukey HSD (comparaciones)':
                case 'Games-Howell (comparaciones)': {
                    const cfg = hypothesisConfig[stat] || {};
                    const gr = _gruposDesdeCfg(cfg);
                    if (!gr) {
                        resultados[stat] = { error: 'Configure la columna de agrupación y la columna numérica' };
                    } else {
                        let res;
                        if (stat.indexOf('Dunn') !== -1) res = calcularDunn(gr.grupos, gr.labels);
                        else if (stat.indexOf('Tukey') !== -1) res = calcularTukeyHSD(gr.grupos, gr.labels);
                        else res = calcularGamesHowell(gr.grupos, gr.labels);
                        if (res && !res.error) {
                            res.columnaAgrupacion = cfg.categoricalCols[0];
                            res.columnaValores = cfg.numericCol;
                            res.etiquetasGrupos = gr.labels;
                        }
                        resultados[stat] = res;
                    }
                    break;
                }
                case 'Kappa de Cohen (acuerdo)': {
                    const cfg = hypothesisConfig[stat] || {};
                    const cats = Array.isArray(cfg.categoricalCols) ? cfg.categoricalCols : [];
                    if (cats.length < 2 || data.headers.indexOf(cats[0]) === -1 || data.headers.indexOf(cats[1]) === -1) {
                        resultados[stat] = { error: 'Seleccione dos columnas categóricas (observador 1 y 2)' };
                    } else {
                        const i1 = data.headers.indexOf(cats[0]), i2 = data.headers.indexOf(cats[1]);
                        const pares = data.data.map(row => [
                            Array.isArray(row) ? row[i1] : row[cats[0]],
                            Array.isArray(row) ? row[i2] : row[cats[1]]
                        ]);
                        const res = calcularKappaCohen(pares);
                        if (res && !res.error) res.columnas = cats;
                        resultados[stat] = res;
                    }
                    break;
                }
                case 'Falta de ajuste (regresión)':
                case 'Durbin-Watson (residuos)': {
                    const cfg = hypothesisConfig[stat] || {};
                    if (!cfg.columnaX || !cfg.columnaY || data.headers.indexOf(cfg.columnaX) === -1 || data.headers.indexOf(cfg.columnaY) === -1) {
                        resultados[stat] = { error: 'Seleccione columna X (concentración/tiempo) y columna Y (respuesta)' };
                    } else {
                        const [xVals, yVals] = getPairedValues(data, [cfg.columnaX, cfg.columnaY]);
                        const res = stat.indexOf('Falta') !== -1 ? calcularFaltaDeAjuste(xVals, yVals) : calcularDurbinWatson(xVals, yVals);
                        if (res && !res.error) {
                            res.columnaX = cfg.columnaX;
                            res.columnaY = cfg.columnaY;
                        }
                        resultados[stat] = res;
                    }
                    break;
                }
                case 'f1 / f2 (similitud de perfiles)': {
                    const cfg = hypothesisConfig[stat] || {};
                    if (!cfg.columnaX || !cfg.columnaY || data.headers.indexOf(cfg.columnaX) === -1 || data.headers.indexOf(cfg.columnaY) === -1) {
                        resultados[stat] = { error: 'Seleccione columna de referencia (X) y columna de prueba (Y)' };
                    } else {
                        const [refVals, testVals] = getPairedValues(data, [cfg.columnaX, cfg.columnaY]);
                        const res = calcularF1F2(refVals, testVals);
                        if (res && !res.error) {
                            res.columnaReferencia = cfg.columnaX;
                            res.columnaPrueba = cfg.columnaY;
                        }
                        resultados[stat] = res;
                    }
                    break;
                }
                case 'Test de Grubbs (outliers)':
                case 'Test de Dixon (outliers)':
                case 'Intervalo de tolerancia (95/99 %)':
                case 'Valor de aceptación USP <905>':
                    resultados[stat] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        if (stat === 'Test de Grubbs (outliers)') {
                            if (values.length >= 3) resultados[stat][col] = calcularGrubbs(values);
                        } else if (stat === 'Test de Dixon (outliers)') {
                            if (values.length >= 3) resultados[stat][col] = calcularDixon(values);
                        } else if (stat === 'Intervalo de tolerancia (95/99 %)') {
                            if (values.length >= 3) resultados[stat][col] = calcularIntervaloTolerancia(values);
                        } else {
                            if (values.length >= 10) resultados[stat][col] = calcularValorAceptacionUSP(values, 100);
                        }
                    });
                    break;
                case 'Capacidad del proceso (Cp/Cpk/Pp/Ppk)': {
                    resultados[stat] = {};
                    const cfg = hypothesisConfig[stat] || {};
                    const cols = cfg.columna && data.headers.indexOf(cfg.columna) !== -1 ? [cfg.columna] : numericCols;
                    const LSL = parseFloat(cfg.LSL), USL = parseFloat(cfg.USL);
                    const opts = { LSL: isFinite(LSL) ? LSL : null, USL: isFinite(USL) ? USL : null };
                    cols.forEach(col => {
                        const values = getNumericValues(data, col);
                        if (values.length >= 5) resultados[stat][col] = calcularCapacidadProceso(values, opts);
                    });
                    break;
                }
                case 'Tamaño de muestra (dos medias)': {
                    const cfg = hypothesisConfig[stat] || {};
                    resultados[stat] = calcularTamanoMuestra(parseFloat(cfg.alpha), parseFloat(cfg.power), parseFloat(cfg.d));
                    break;
                }

                case 'Ajuste de Distribución (MLE)': {
                    const cfgAjuste = hypothesisConfig[stat] || {};
                    const distsRaw = Array.isArray(cfgAjuste.distribuciones) && cfgAjuste.distribuciones.length
                        ? cfgAjuste.distribuciones
                        : (cfgAjuste.distribucion ? [cfgAjuste.distribucion] : ['normal']);
                    const distsUnicas = new Set();
                    const dists = [];
                    distsRaw.forEach(d => { if (d && !distsUnicas.has(d)) { distsUnicas.add(d); dists.push(d); } });
                    const modoAjuste = cfgAjuste.modoDistribucion === 'por-columna' ? 'por-columna' : 'global';
                    const headersSet = new Set(data.headers);
                    const colsCfg = Array.isArray(cfgAjuste.columnas)
                        ? cfgAjuste.columnas.filter(c => headersSet.has(c))
                        : null;
                    const colUnica = cfgAjuste.columna || cfgAjuste.numericCol;
                    const colsAjuste = colsCfg && colsCfg.length
                        ? colsCfg
                        : (colUnica && headersSet.has(colUnica) ? [colUnica] : (numericCols.length ? [numericCols[0]] : []));
                    resultados[stat] = {};
                    colsAjuste.forEach(col => {
                        const values = getNumericValues(data, col);
                        let distsCol = dists;
                        if (modoAjuste === 'por-columna') {
                            const mapa = cfgAjuste.distribucionesPorColumna || {};
                            const dcol = mapa[col] || cfgAjuste.distribucion || 'normal';
                            distsCol = Array.isArray(dcol) ? dcol : [dcol];
                        }
                        const fits = distsCol.map(d => calcularAjusteDistribucion(values, d, _alfa(cfgAjuste)));
                        resultados[stat][col] = fits.length === 1 ? fits[0] : { distribuciones: fits };
                    });
                    break;
                }

                case 'Test de Normalidad':
                    resultados['Test de Normalidad'] = {};
                    numericCols.forEach(col => {
                        const values = getNumericValues(data, col);
                        resultados['Test de Normalidad'][col] = calcularTestNormalidad(values);
                    });
                    break;

                 case 'LOD (Curva de Calibración)':
                 case 'LOQ (Curva de Calibración)':
                 case 'LQC (Curva de Calibración)':
                 case 'MDL (Curva de Calibración)':
                     const calibKey = stat;
                     const calibCfg = hypothesisConfig[calibKey];
                     if (!calibCfg || !calibCfg.columnaX || !calibCfg.columnaY) {
                         resultados[calibKey] = { error: 'Configuración de curva de calibración incompleta. Seleccione columnaX (concentración) y columnaY (señal).' };
                         break;
                     }
                     // FIX-AUDIT (C6): pares X/Y alineados por fila
                     const [xVals, yVals] = getPairedValues(data, [calibCfg.columnaX, calibCfg.columnaY]);
                     if (xVals.length < 6 || yVals.length < 6) {
                         resultados[calibKey] = { error: 'Se necesitan al menos 6 pares de valores numéricos (X, Y).' };
                         break;
                     }
                     const calib = calcularLimitesCalibracion(xVals, yVals);
                     if (calib.error) {
                         resultados[calibKey] = calib;
                         break;
                     }
                      const calibKeyMap = {
                          'LOD (Curva de Calibración)': 'LOD',
                          'LOQ (Curva de Calibración)': 'LOQ',
                          'LQC (Curva de Calibración)': 'LQC',
                          'MDL (Curva de Calibración)': 'MDL'
                      };
                      const calibOutKey = calibKeyMap[calibKey];
                      resultados[calibKey] = {
                          valor: calib[calibOutKey],
                          pendiente: calib.pendiente,
                          intercepto: calib.intercepto,
                          sigmaResidual: calib.sigmaResidual,
                          r2: calib.r2,
                          n: calib.n,
                          columnaX: calibCfg.columnaX,
                          columnaY: calibCfg.columnaY,
                          residuos: calib.residuos || [],
                          predicciones: calib.predicciones || [],
                          resumenResiduos: calib.resumenResiduos || null,
                          interpretacion: calibOutKey + ' = ' + calib[calibOutKey] + ' (S_res=' + calib.sigmaResidual + ', pendiente=' + calib.pendiente + ', R²=' + calib.r2 + ')'
                      };
                      break;

                case 'ANOVA Two-Way':
                    // Usar configuración de hipótesis si está disponible
                    if (hypothesisConfig['ANOVA Two-Way'] && hypothesisConfig['ANOVA Two-Way'].categoricalCols && hypothesisConfig['ANOVA Two-Way'].categoricalCols.length >= 2) {
                        const cfg = hypothesisConfig['ANOVA Two-Way'];
                        const catCol1 = cfg.categoricalCols[0];
                        const catCol2 = cfg.categoricalCols[1];
                        const numCol = cfg.numericCol;
                        
                        // Obtener valores únicos de cada factor
                        const factor1Labels = [...new Set(data.data.map(row => row[catCol1]).filter(v => v !== null && v !== ''))];
                        const factor2Labels = [...new Set(data.data.map(row => row[catCol2]).filter(v => v !== null && v !== ''))];
                        
                        // Crear estructura 3D: por celda, todas las réplicas.
                        const datos = factor1Labels.map(f1 =>
                            factor2Labels.map(f2 => {
                                return data.data
                                    .filter(row => row[catCol1] === f1 && row[catCol2] === f2)
                                    .map(row => parseFloat(row[numCol]))
                                    .filter(v => !isNaN(v) && isFinite(v));
                            })
                        );
                        
                        const resultadoANOVA2 = calcularANOVA2Factores(datos, factor1Labels, factor2Labels);
                        if (!resultadoANOVA2.error) {
                            resultadoANOVA2.factor1Nombre = catCol1;
                            resultadoANOVA2.factor2Nombre = catCol2;
                            resultadoANOVA2.columnaValores = numCol;
                        }
                        resultados['ANOVA Two-Way'] = resultadoANOVA2;
                    } else {
                        resultados['ANOVA Two-Way'] = { error: 'Configure dos factores categóricos y una columna numérica.' };
                    }
                    break;

                 case 'LOD (Límite de Detección)':
                 case 'LOQ (Límite de Cuantificación)':
                 case 'LQC (Límite de Control de Calidad)':
                 case 'MDL (Mínimo Detectable)':
                     const limiteKey = stat;
                     if (!resultados[limiteKey]) resultados[limiteKey] = {};
                     numericCols.forEach(col => {
                         const values = getNumericValues(data, col);
                         if (values.length < 3) {
                             resultados[limiteKey][col] = { error: 'Se necesitan al menos 3 valores numéricos' };
                             return;
                         }
                         const calc = calcularLimitesCuantificacion(values);
                         if (calc.error) {
                             resultados[limiteKey][col] = calc;
                             return;
                         }
                         const keyMap = {
                             'LOD (Límite de Detección)': 'LOD',
                             'LOQ (Límite de Cuantificación)': 'LOQ',
                             'LQC (Límite de Control de Calidad)': 'LQC',
                             'MDL (Mínimo Detectable)': 'MDL'
                         };
                         const outKey = keyMap[limiteKey];
                         resultados[limiteKey][col] = {
                             valor: calc[outKey],
                             sigma: calc.deBlancos,
                             mediaBlancos: calc.mediaBlancos,
                             n: calc.n,
                             interpretacion: outKey + ' = ' + calc[outKey] + ' (' + (outKey === 'MDL' ? '3.3' : outKey === 'LOD' ? '3' : '10') + 'σ)'
                         };
                     });
                     break;

                 case 'Límites de Cuantificación':
                     if (hypothesisConfig['Límites de Cuantificación']) {
                         const cfg = hypothesisConfig['Límites de Cuantificación'];
                         const col = cfg.columna;
                         const lsl = parseFloat(cfg.lsl);
                         const usl = parseFloat(cfg.usl);
                         const norma = cfg.norma;
                         const nivelConfianza = parseFloat(cfg.nivelConfianza);
 
                         const values = getNumericValues(data, col);
                         if (values.length === 0) {
                             resultados['Límites de Cuantificación'] = { error: `No se encontraron valores numéricos en "${col}".` };
                         } else {
                             const n = values.length;
                             const media = calcularMedia(values);
                             const std = calcularDesviacionEstandar(values);
                             const min = Math.min(...values);
                             const max = Math.max(...values);
 
                             const dentro = values.filter(v => v >= lsl && v <= usl);
                             const fuera = values.filter(v => v < lsl || v > usl);
                             const fueraSuperior = values.filter(v => v > usl);
                             const fueraInferior = values.filter(v => v < lsl);
 
                             const cp = std > 0 ? (usl - lsl) / (6 * std) : Infinity;
 
                             const cpk = std > 0 ?
                                 Math.min(
                                     (usl - media) / (3 * std),
                                     (media - lsl) / (3 * std)
                                 ) : Infinity;
 
                             resultados['Límites de Cuantificación'] = {
                                 columna: col,
                                 lsl: lsl,
                                 usl: usl,
                                 norma: norma,
                                 nivelConfianza: nivelConfianza,
                                 n: n,
                                 media: parseFloat(media.toFixed(4)),
                                 std: parseFloat(std.toFixed(4)),
                                 min: min,
                                 max: max,
                                 dentro: dentro.length,
                                 fuera: fuera.length,
                                 fueraSuperior: fueraSuperior.length,
                                 fueraInferior: fueraInferior.length,
                                 porcentajeDentro: parseFloat(((dentro.length / n) * 100).toFixed(2)),
                                 porcentajeFuera: parseFloat(((fuera.length / n) * 100).toFixed(2)),
                                 cp: isFinite(cp) ? parseFloat(cp.toFixed(4)) : 'N/A',
                                 cpk: isFinite(cpk) ? parseFloat(cpk.toFixed(4)) : 'N/A'
                             };
                         }
                     } else {
resultados['Límites de Cuantificación'] = { error: 'Configuración no encontrada. Seleccione columna, LSL, USL y norma.' };
                      }
                      break;
                  
                  case 'Diagrama de Pareto':
                      if (hypothesisConfig['Diagrama de Pareto']) {
                          const cfg = hypothesisConfig['Diagrama de Pareto'];
                          const colCategorias = cfg.columnaCategoria;
                          const colConteo = cfg.columnaConteo;
                          
                          if (!colCategorias || !data.data || !data.data[0] || !data.data[0].hasOwnProperty(colCategorias)) {
                              resultados['Diagrama de Pareto'] = { error: 'Seleccione columna de categorías' };
                          } else {
                              // Preparar datos para Pareto
                              const conteos = {};
                              data.data.forEach(row => {
                                  const cat = String(row[colCategorias] || '').trim();
                                  if (cat) {
                                      const rawConteo = colConteo ? row[colConteo] : null;
                                      const conteo = colConteo
                                          ? (rawConteo === '' || rawConteo == null ? 0 : (parseFloat(rawConteo) || 0))
                                          : 1;
                                      conteos[cat] = (conteos[cat] || 0) + conteo;
                                  }
                              });
                              
                              const resultadoPareto = calcularPareto(conteos);
                              
                              if (resultadoPareto.error) {
                                  resultados['Diagrama de Pareto'] = { error: resultadoPareto.error };
                              } else {
                                  resultados['Diagrama de Pareto'] = resultadoPareto;
                              }
                          }
                      } else {
                          resultados['Diagrama de Pareto'] = { error: 'Configure las columnas de categorías y conteo' };
                      }
                       break;

                     case 'Factor de Letalidad (F0)':
                        resultados['Factor de Letalidad (F0)'] = {};
                        var f0Cfg = hypothesisConfig['Factor de Letalidad (F0)'] || {};
                        // Config persistida de otro dataset: si sus columnas ya no
                        // existen se ignora y se vuelve a la detección automática.
                        var f0Wanted = (f0Cfg.columnas || []).filter(function(c) { return data.headers.indexOf(c) !== -1; });
                        var f0Cols = f0Wanted.length ? f0Wanted : numericCols;
                        if (!f0Cols.length) break;
                        var f0Opts = {};
                        if (f0Cfg.delta_t) f0Opts.delta_t = parseFloat(f0Cfg.delta_t);
                        if (f0Cfg.z) f0Opts.z = parseFloat(f0Cfg.z);
                        if (f0Cfg.T_ref) f0Opts.T_ref = parseFloat(f0Cfg.T_ref);
                        if (f0Cfg.umbral_F0) f0Opts.umbral_F0 = parseFloat(f0Cfg.umbral_F0);
                        if (f0Cfg.umbral_F0_min) f0Opts.umbral_F0_min = parseFloat(f0Cfg.umbral_F0_min);
                        f0Cols.forEach(function(col) {
                            var f0Values = Stats.getNumericValues(data, col);
                            if (f0Values.length < 2) {
                                // En automático se omite (p. ej. una columna de IDs);
                                // si el usuario la eligió, se avisa.
                                if (f0Wanted.length) resultados['Factor de Letalidad (F0)'][col] = { error: 'Se necesitan al menos 2 lecturas de temperatura' };
                            } else {
                                resultados['Factor de Letalidad (F0)'][col] = calcularFactorLetalidad(f0Values, f0Opts);
                            }
                        });
                        break;

                     case 'MKT (Mean Kinetic Temperature)':
                        resultados['MKT (Mean Kinetic Temperature)'] = {};
                        var mktCfg = hypothesisConfig['MKT (Mean Kinetic Temperature)'] || {};
                        var mktWanted = (mktCfg.columnas || []).filter(function(c) { return data.headers.indexOf(c) !== -1; });
                        var mktCols = mktWanted.length ? mktWanted : numericCols;
                        if (!mktCols.length) break;
                        var mktOpts = {};
                        if (mktCfg.delta_HR) mktOpts.delta_HR = parseFloat(mktCfg.delta_HR);
                        if (mktCfg.limite_max != null) mktOpts.limite_max = parseFloat(mktCfg.limite_max);
                        if (mktCfg.limite_min != null) mktOpts.limite_min = parseFloat(mktCfg.limite_min);
                        mktCols.forEach(function(col) {
                            var mktValues = Stats.getNumericValues(data, col);
                            if (mktValues.length < 2) {
                                if (mktWanted.length) resultados['MKT (Mean Kinetic Temperature)'][col] = { error: 'Se necesitan al menos 2 lecturas de temperatura' };
                            } else {
                                resultados['MKT (Mean Kinetic Temperature)'][col] = calcularMKT(mktValues, mktOpts);
                            }
                        });
                        break;

                   case 'Correlación Pearson':
                     if (hypothesisConfig['Correlación Pearson']) {
                         const cfg = hypothesisConfig['Correlación Pearson'];
                         const colX = cfg.columnaX;
                         const colY = cfg.columnaY;
                         
                         if (!colX || !colY) {
                             resultados['Correlación Pearson'] = { error: 'Seleccione ambas columnas X e Y' };
                         } else if (colX === colY) {
                             resultados['Correlación Pearson'] = { error: 'Las columnas X e Y deben ser diferentes' };
                          } else {
                              // FIX-AUDIT: pares alineados por fila (antes slice por longitud mínima desalineaba con NaN)
                              const [xValues, yValues] = getPairedValues(data, [colX, colY]);

                              if (xValues.length === 0 || yValues.length === 0) {
                                  resultados['Correlación Pearson'] = { error: 'Una o ambas columnas no tienen valores numéricos válidos' };
                              } else {
                                  resultados['Correlación Pearson'] = calcularCorrelacionPearson(xValues, yValues, alternativaDe(cfg));
                                  resultados['Correlación Pearson'].columnaX = colX;
                                  resultados['Correlación Pearson'].columnaY = colY;
                              }
                          }
                     } else {
                         resultados['Correlación Pearson'] = { error: 'Configuración no encontrada. Configure la correlación en el menú de hipótesis.' };
                     }
                     break;
                 case 'Correlación Spearman':
                     if (hypothesisConfig['Correlación Spearman']) {
                         const cfg = hypothesisConfig['Correlación Spearman'];
                         const colX = cfg.columnaX;
                         const colY = cfg.columnaY;
                         
                         if (!colX || !colY) {
                             resultados['Correlación Spearman'] = { error: 'Seleccione ambas columnas X e Y' };
                         } else if (colX === colY) {
                             resultados['Correlación Spearman'] = { error: 'Las columnas X e Y deben ser diferentes' };
                          } else {
                              // FIX-AUDIT: pares alineados por fila
                              const [xValues, yValues] = getPairedValues(data, [colX, colY]);

                              if (xValues.length === 0 || yValues.length === 0) {
                                  resultados['Correlación Spearman'] = { error: 'Una o ambas columnas no tienen valores numéricos válidos' };
                              } else {
                                  resultados['Correlación Spearman'] = calcularCorrelacionSpearman(xValues, yValues, alternativaDe(cfg));
                                  resultados['Correlación Spearman'].columnaX = colX;
                                  resultados['Correlación Spearman'].columnaY = colY;
                              }
                          }
                     } else {
                         resultados['Correlación Spearman'] = { error: 'Configuración no encontrada. Configure la correlación en el menú de hipótesis.' };
                     }
                     break;
                 case 'Regresión Lineal Simple':
                     if (hypothesisConfig['Regresión Lineal Simple']) {
                         const cfg = hypothesisConfig['Regresión Lineal Simple'];
                         const colX = cfg.columnaX;
                         const colY = cfg.columnaY;
                         
                         if (!colX || !colY) {
                             resultados['Regresión Lineal Simple'] = { error: 'Seleccione columnas X e Y' };
                         } else if (colX === colY) {
                             resultados['Regresión Lineal Simple'] = { error: 'Las columnas X e Y deben ser diferentes' };
                          } else {
                              // FIX-AUDIT: pares alineados por fila
                              const [xValues, yValues] = getPairedValues(data, [colX, colY]);

                              if (xValues.length === 0 || yValues.length === 0) {
                                  resultados['Regresión Lineal Simple'] = { error: 'Una o ambas columnas no tienen valores numéricos válidos' };
                              } else {
                                  resultados['Regresión Lineal Simple'] = calcularRegresionLinealSimple(xValues, yValues);
                                  resultados['Regresión Lineal Simple'].columnaX = colX;
                                  resultados['Regresión Lineal Simple'].columnaY = colY;
                              }
                          }
                      } else {
                          resultados['Regresión Lineal Simple'] = { error: 'Configure la regresión en el menú de correlación.' };
                      }
                      break;
                  case 'Regresión Lineal Múltiple':
                      if (hypothesisConfig['Regresión Lineal Múltiple']) {
                          const cfg = hypothesisConfig['Regresión Lineal Múltiple'];
                          const colY = cfg.columnaY;
                          const colsX = cfg.columnasX;
                          
                          if (!colY || !colsX || colsX.length === 0) {
                              resultados['Regresión Lineal Múltiple'] = { error: 'Seleccione variable Y y al menos una X' };
                          } else {
                              // FIX-AUDIT: filas completas alineadas en Y + todas las X (antes slice por longitud mínima desalineaba)
                              const paired = getPairedValues(data, [colY, ...colsX]);
                              const ySlice = paired[0] || [];
                              const xCols = paired.slice(1);

                              if (ySlice.length === 0 || xCols.some(arr => arr.length === 0)) {
                                  resultados['Regresión Lineal Múltiple'] = { error: 'Una o más columnas no tienen valores numéricos válidos' };
                              } else {
                                  // CORRECCIÓN: Transponer X para que cada array interno sea una observación
                                  const xTransposed = [];
                                  for (let i = 0; i < ySlice.length; i++) {
                                      const row = xCols.map(arr => arr[i]);
                                      xTransposed.push(row);
                                  }
                                  
                                  if (xTransposed.length !== ySlice.length) {
                                      resultados['Regresión Lineal Múltiple'] = { error: 'Las dimensiones de X e Y no coinciden: ' + xTransposed.length + ' vs ' + ySlice.length };
                                  } else {
                                      resultados['Regresión Lineal Múltiple'] = calcularRegresionMultiple(xTransposed, ySlice);
                                      resultados['Regresión Lineal Múltiple'].columnaY = colY;
                                      resultados['Regresión Lineal Múltiple'].columnasX = colsX;
                                  }
                              }
                          }
                      } else {
                          resultados['Regresión Lineal Múltiple'] = { error: 'Configure la regresión múltiple en el menú.' };
                      }
                      break;
                  case 'Regresión Polinomial':
                      if (hypothesisConfig['Regresión Polinomial']) {
                          const cfg = hypothesisConfig['Regresión Polinomial'];
                          const colX = cfg.columnaX;
                          const colY = cfg.columnaY;
                          const grado = cfg.grado || 2;
                          
                          if (!colX || !colY) {
                              resultados['Regresión Polinomial'] = { error: 'Seleccione columnas X e Y' };
                          } else if (colX === colY) {
                              resultados['Regresión Polinomial'] = { error: 'Las columnas X e Y deben ser diferentes' };
                          } else {
                              // FIX-AUDIT (C6): pares alineados por fila
                              const [xValues, yValues] = getPairedValues(data, [colX, colY]);

                              if (xValues.length === 0 || yValues.length === 0) {
                                  resultados['Regresión Polinomial'] = { error: 'Una o ambas columnas no tienen valores numéricos válidos' };
                              } else {
                                  resultados['Regresión Polinomial'] = calcularRegresionPolinomial(xValues, yValues, grado);
                                  resultados['Regresión Polinomial'].columnaX = colX;
                                  resultados['Regresión Polinomial'].columnaY = colY;
                              }
                          }
                      } else {
                          resultados['Regresión Polinomial'] = { error: 'Configure la regresión polinomial en el menú.' };
                      }
                      break;
                  case 'Regresión Logística':
                      if (hypothesisConfig['Regresión Logística']) {
                          const cfg = hypothesisConfig['Regresión Logística'];
                          const colY = cfg.columnaY;
                          const colsX = cfg.columnasX;
                          
                          if (!colY || !colsX || colsX.length === 0) {
                              resultados['Regresión Logística'] = { error: 'Seleccione variable Y y al menos una X' };
                          } else {
                              // FIX-AUDIT (C6): filas completas alineadas en Y + todas las X
                              const paired = getPairedValues(data, [colY, ...colsX]);
                              const ySlice = paired[0] || [];
                              const xCols = paired.slice(1);

                              if (ySlice.length === 0 || xCols.some(arr => arr.length === 0)) {
                                  resultados['Regresión Logística'] = { error: 'Una o más columnas no tienen valores numéricos válidos' };
                              } else {
                                  // Verificar que Y sea binario
                                  const uniqueY = [...new Set(ySlice)];
                                  const isBinary = uniqueY.length === 2 && uniqueY.includes(0) && uniqueY.includes(1);

                                  if (!isBinary) {
                                      resultados['Regresión Logística'] = { error: 'La variable Y debe ser binaria (solo 0 y 1)' };
                                  } else {
                                      // Transponer X para que cada array interno sea una observación
                                      const xTransposed = [];
                                      for (let i = 0; i < ySlice.length; i++) {
                                          xTransposed.push(xCols.map(arr => arr[i]));
                                      }

                                      resultados['Regresión Logística'] = calcularRegresionLogistica(xTransposed, ySlice);
                                      resultados['Regresión Logística'].columnaY = colY;
                                      resultados['Regresión Logística'].columnasX = colsX;
                                  }
                              }
                          }
                      } else {
                          resultados['Regresión Logística'] = { error: 'Configure la regresión logística en el menú.' };
                      }
                       break;

                  case 'Test de Shapiro-Wilk':
                      resultados['Test de Shapiro-Wilk'] = {};
                      numericCols.forEach(col => {
                          const values = getNumericValues(data, col);
                          resultados['Test de Shapiro-Wilk'][col] = calcularShapiroWilk(values);
                      });
                      break;

                  case 'Test de Kolmogorov-Smirnov':
                      resultados['Test de Kolmogorov-Smirnov'] = {};
                      numericCols.forEach(col => {
                          const values = getNumericValues(data, col);
                          resultados['Test de Kolmogorov-Smirnov'][col] = calcularKolmogorovSmirnov(values);
                      });
                      break;

                  case 'Test de Anderson-Darling':
                      resultados['Test de Anderson-Darling'] = {};
                      numericCols.forEach(col => {
                          const values = getNumericValues(data, col);
                          resultados['Test de Anderson-Darling'][col] = calcularAndersonDarling(values);
                      });
                      break;

                  case "Test de D'Agostino-Pearson":
                      resultados["Test de D'Agostino-Pearson"] = {};
                      numericCols.forEach(col => {
                          const values = getNumericValues(data, col);
                          resultados["Test de D'Agostino-Pearson"][col] = calcularDAgostinoPearson(values);
                      });
                      break;

                  case 'Covarianza':
                     if (hypothesisConfig['Covarianza']) {
                         const cfg = hypothesisConfig['Covarianza'];
                         const colX = cfg.columnaX;
                         const colY = cfg.columnaY;
                         if (!colX || !colY) {
                             resultados['Covarianza'] = { error: 'Seleccione ambas columnas X e Y' };
                         } else if (colX === colY) {
                             resultados['Covarianza'] = { error: 'Las columnas X e Y deben ser diferentes' };
                          } else {
                              // FIX-AUDIT: pares alineados por fila
                              const [xValues, yValues] = getPairedValues(data, [colX, colY]);
                              const minLength = xValues.length;
                              const cov = calcularCovarianza(xValues, yValues);
                             resultados['Covarianza'] = {
                                 covarianza: cov,
                                 columnaX: colX,
                                 columnaY: colY,
                                 n: minLength
                             };
                         }
                     } else {
                         resultados['Covarianza'] = { error: 'Configuración no encontrada. Seleccione dos columnas numéricas.' };
                     }
                     break;

                 case 'Correlación Kendall Tau':
                     if (hypothesisConfig['Correlación Kendall Tau']) {
                         const cfg = hypothesisConfig['Correlación Kendall Tau'];
                         const colX = cfg.columnaX;
                         const colY = cfg.columnaY;
                         if (!colX || !colY) {
                             resultados['Correlación Kendall Tau'] = { error: 'Seleccione ambas columnas X e Y' };
                         } else if (colX === colY) {
                             resultados['Correlación Kendall Tau'] = { error: 'Las columnas X e Y deben ser diferentes' };
                          } else {
                              // FIX-AUDIT: pares alineados por fila
                              const [xValues, yValues] = getPairedValues(data, [colX, colY]);
                              resultados['Correlación Kendall Tau'] = calcularKendallTau(xValues, yValues, alternativaDe(cfg));
                             resultados['Correlación Kendall Tau'].columnaX = colX;
                             resultados['Correlación Kendall Tau'].columnaY = colY;
                         }
                     } else {
                         resultados['Correlación Kendall Tau'] = { error: 'Configuración no encontrada. Seleccione dos columnas numéricas.' };
                     }
                     break;

                 case 'RMSE':
                     if (hypothesisConfig['RMSE']) {
                         const cfg = hypothesisConfig['RMSE'];
                         const colObs = cfg.columnaObservada;
                         const colPred = cfg.columnaPredicha;
                         const indexColumns = ['#', 'A', 'Row', 'row', 'INDEX', 'index', 'row_index'];
                         if (!colObs || !colPred) {
                             resultados['RMSE'] = { error: 'Seleccione ambas columnas (observada y predicha)' };
                         } else if (indexColumns.includes(colObs) || indexColumns.includes(colPred)) {
                             resultados['RMSE'] = { error: 'Las columnas seleccionadas no son válidas. Reconfigure las métricas de error.' };
                         } else if (colObs === colPred) {
                             resultados['RMSE'] = { error: 'Las columnas deben ser diferentes' };
                          } else {
                              // FIX-AUDIT: pares alineados por fila
                              const [obs, pred] = getPairedValues(data, [colObs, colPred]);
                              const minLength = obs.length;
                              resultados['RMSE'] = {
                                  rmse: calcularRMSE(obs, pred),
                                 columnaObservada: colObs,
                                 columnaPredicha: colPred,
                                 n: minLength
                             };
                         }
                     } else {
                         resultados['RMSE'] = { error: 'Configuración no encontrada. Seleccione columnas observada y predicha.' };
                     }
                     break;

                 case 'MAE':
                     if (hypothesisConfig['MAE']) {
                         const cfg = hypothesisConfig['MAE'];
                         const colObs = cfg.columnaObservada;
                         const colPred = cfg.columnaPredicha;
                         const indexColumns = ['#', 'A', 'Row', 'row', 'INDEX', 'index', 'row_index'];
                         if (!colObs || !colPred) {
                             resultados['MAE'] = { error: 'Seleccione ambas columnas (observada y predicha)' };
                         } else if (indexColumns.includes(colObs) || indexColumns.includes(colPred)) {
                             resultados['MAE'] = { error: 'Las columnas seleccionadas no son válidas. Reconfigure las métricas de error.' };
                         } else if (colObs === colPred) {
                             resultados['MAE'] = { error: 'Las columnas deben ser diferentes' };
                         } else {
                             // FIX-AUDIT (C6): pares alineados por fila
                             const [obs, pred] = getPairedValues(data, [colObs, colPred]);
                             const minLength = obs.length;
                             resultados['MAE'] = {
                                 mae: calcularMAE(obs, pred),
                                 columnaObservada: colObs,
                                 columnaPredicha: colPred,
                                 n: minLength
                             };
                         }
                     } else {
                         resultados['MAE'] = { error: 'Configuración no encontrada. Seleccione columnas observada y predicha.' };
                     }
                     break;

                 case 'R² (Coef. Determinación)':
                     if (hypothesisConfig['R² (Coef. Determinación)']) {
                         const cfg = hypothesisConfig['R² (Coef. Determinación)'];
                         const colObs = cfg.columnaObservada;
                         const colPred = cfg.columnaPredicha;
                         const indexColumns = ['#', 'A', 'Row', 'row', 'INDEX', 'index', 'row_index'];
                         if (!colObs || !colPred) {
                             resultados['R² (Coef. Determinación)'] = { error: 'Seleccione ambas columnas (observada y predicha)' };
                         } else if (indexColumns.includes(colObs) || indexColumns.includes(colPred)) {
                             resultados['R² (Coef. Determinación)'] = { error: 'Las columnas seleccionadas no son válidas. Reconfigure las métricas de error.' };
                         } else if (colObs === colPred) {
                             resultados['R² (Coef. Determinación)'] = { error: 'Las columnas deben ser diferentes' };
                         } else {
                             // FIX-AUDIT (C6): pares alineados por fila
                             const [obs, pred] = getPairedValues(data, [colObs, colPred]);
                             const minLength = obs.length;
                             resultados['R² (Coef. Determinación)'] = {
                                 r2: calcularR2(obs, pred),
                                 columnaObservada: colObs,
                                 columnaPredicha: colPred,
                                 n: minLength
                             };
                         }
                     } else {
                         resultados['R² (Coef. Determinación)'] = { error: 'Configuración no encontrada. Seleccione columnas observada y predicha.' };
                     }
                     break;

                 case 'Mann-Whitney U':
                     if (hypothesisConfig['Mann-Whitney U'] && hypothesisConfig['Mann-Whitney U'].categoricalCols?.length >= 1) {
                         const cfg = hypothesisConfig['Mann-Whitney U'];
                         const catCol = cfg.categoricalCols[0];
                         const numCol = cfg.numericCol;
                         if (!catCol || !numCol) {
                             resultados['Mann-Whitney U'] = { error: 'Seleccione columna categórica y numérica' };
                         } else {
                             const groups = {};
                             data.data.forEach(row => {
                                 const g = row[catCol];
                                 const v = parseFloat(row[numCol]);
                                 if (g !== null && g !== '' && !isNaN(v) && isFinite(v)) {
                                     if (!groups[g]) groups[g] = [];
                                     groups[g].push(v);
                                 }
                             });
                             const groupKeys = Object.keys(groups);
                             if (groupKeys.length !== 2) {
                                 resultados['Mann-Whitney U'] = { error: `Se necesitan exactamente 2 grupos (encontrados: ${groupKeys.length})` };
                             } else {
                                 resultados['Mann-Whitney U'] = calcularMannWhitneyU(groups[groupKeys[0]], groups[groupKeys[1]], alternativaDe(hypothesisConfig['Mann-Whitney U']));
                                 resultados['Mann-Whitney U'].columnaAgrupacion = catCol;
                                 resultados['Mann-Whitney U'].columnaValores = numCol;
                                 resultados['Mann-Whitney U'].grupos = groupKeys;
                             }
                         }
                     } else {
                         resultados['Mann-Whitney U'] = { error: 'Configuración no encontrada. Seleccione columna categórica (2 grupos) y numérica.' };
                     }
                     break;

                 case 'Kruskal-Wallis':
                     if (hypothesisConfig['Kruskal-Wallis'] && hypothesisConfig['Kruskal-Wallis'].categoricalCols?.length >= 1) {
                         const cfg = hypothesisConfig['Kruskal-Wallis'];
                         const catCol = cfg.categoricalCols[0];
                         const numCol = cfg.numericCol;
                         if (!catCol || !numCol) {
                             resultados['Kruskal-Wallis'] = { error: 'Seleccione columna categórica y numérica' };
                         } else {
                             const groups = {};
                             data.data.forEach(row => {
                                 const g = row[catCol];
                                 const v = parseFloat(row[numCol]);
                                 if (g !== null && g !== '' && !isNaN(v) && isFinite(v)) {
                                     if (!groups[g]) groups[g] = [];
                                     groups[g].push(v);
                                 }
                             });
                             const groupKeys = Object.keys(groups);
                             if (groupKeys.length < 3) {
                                 resultados['Kruskal-Wallis'] = { error: `Se necesitan al menos 3 grupos (encontrados: ${groupKeys.length})` };
                             } else {
                                 const grupos = groupKeys.map(k => groups[k]);
                                 resultados['Kruskal-Wallis'] = calcularKruskalWallis(grupos);
                                 resultados['Kruskal-Wallis'].columnaAgrupacion = catCol;
                                 resultados['Kruskal-Wallis'].columnaValores = numCol;
                                 resultados['Kruskal-Wallis'].etiquetasGrupos = groupKeys;
                             }
                         }
                     } else {
                         resultados['Kruskal-Wallis'] = { error: 'Configuración no encontrada. Seleccione columna categórica (3+ grupos) y numérica.' };
                      }
                      break;

                  // ========================================
                  // NO PARAMÉTRICOS - Tests adicionales
                  // ========================================

                  case 'Wilcoxon':
                      if (hypothesisConfig['Wilcoxon']) {
                          const cfg = hypothesisConfig['Wilcoxon'];
                          const col1 = cfg.numericCols?.[0];
                          const col2 = cfg.numericCols?.[1];
                          if (!col1 || !col2) {
                              resultados['Wilcoxon'] = { error: 'Seleccione dos columnas numéricas pareadas' };
                           } else {
                               // FIX-AUDIT: pareo por fila (antes dos filtros independientes desalineaban + error de tamaño)
                               const [values1, values2] = getPairedValues(data, [col1, col2]);
                               if (values1.length < 5 || values2.length < 5) {
                                   resultados['Wilcoxon'] = { error: 'Se necesitan al menos 5 pares completos' };
                               } else {
                                   resultados['Wilcoxon'] = calcularWilcoxon(values1, values2, alternativaDe(hypothesisConfig['Wilcoxon']));
                                   resultados['Wilcoxon'].columna1 = col1;
                                   resultados['Wilcoxon'].columna2 = col2;
                               }
                           }
                      } else {
                          resultados['Wilcoxon'] = { error: 'Seleccione dos columnas numéricas pareadas' };
                      }
                      break;

                  case 'Friedman':
                      if (hypothesisConfig['Friedman']) {
                          const cfg = hypothesisConfig['Friedman'];
                          const catCol = cfg.categoricalCols?.[0];
                          const numCol = cfg.numericCol;
                          if (!catCol || !numCol) {
                              resultados['Friedman'] = { error: 'Seleccione columna de bloques y columna de tratamientos' };
                          } else {
                              const grupos = {};
                              data.data.forEach(row => {
                                  const g = row[catCol];
                                  const v = parseFloat(row[numCol]);
                                  if (g !== null && g !== '' && !isNaN(v)) {
                                      if (!grupos[g]) grupos[g] = [];
                                      grupos[g].push(v);
                                  }
                              });
                              const blockKeys = Object.keys(grupos);
                              if (blockKeys.length < 3) {
                                  resultados['Friedman'] = { error: 'Se necesitan al menos 3 bloques' };
                              } else {
                                  const k = grupos[blockKeys[0]].length;
                                  if (k < 3) {
                                      resultados['Friedman'] = { error: 'Se necesitan al menos 3 tratamientos por bloque' };
                                  } else {
                                      const treatments = [];
                                      for (let i = 0; i < k; i++) {
                                          treatments.push(blockKeys.map(b => grupos[b][i]));
                                      }
                                      resultados['Friedman'] = calcularFriedman(treatments);
                                      resultados['Friedman'].bloques = blockKeys.length;
                                      resultados['Friedman'].tratamientos = k;
                                  }
                              }
                          }
                      } else {
                          resultados['Friedman'] = { error: 'Seleccione columna de bloques (mínimo 3) y numérica' };
                      }
                      break;

                  case 'Test de Signos':
                      if (hypothesisConfig['Test de Signos']) {
                          const cfg = hypothesisConfig['Test de Signos'];
                          const col1 = cfg.numericCols?.[0];
                          const col2 = cfg.numericCols?.[1];
                          if (!col1 || !col2) {
                              resultados['Test de Signos'] = { error: 'Seleccione dos columnas numéricas pareadas' };
                           } else {
                               // FIX-AUDIT: pareo por fila
                               const [values1, values2] = getPairedValues(data, [col1, col2]);
                               if (values1.length < 5) {
                                   resultados['Test de Signos'] = { error: 'Se necesitan al menos 5 pares completos' };
                               } else {
                                   resultados['Test de Signos'] = calcularTestSignos(values1, values2, alternativaDe(hypothesisConfig['Test de Signos']));
resultados['Test de Signos'].columna1 = col1;
                                    resultados['Test de Signos'].columna2 = col2;
                                }
                            }
                        } else {
                            resultados['Test de Signos'] = { error: 'Seleccione dos columnas numéricas pareadas' };
                        }
                        break;

                    // ============================================================
                    // BOOTSTRAP
                    // ============================================================
                    case 'Bootstrap':
                        if (hypothesisConfig['Bootstrap']) {
                            const cfg = hypothesisConfig['Bootstrap'];
                            const statName = cfg.estadistico || 'media';
                            const B = parseInt(cfg.iteraciones, 10) || 1000;
                            const nivelConfianza = parseFloat(cfg.nivelConfianza) || 0.95;
                            const semilla = parseInt(cfg.semilla, 10);
                            // FIX-AUDIT (C3): una columna explícita (antes el bucle dejaba solo la última)
                            const col = cfg.numericCol || numericCols[0];
                            const values = getNumericValues(data, col);
                            if (values.length < 10) {
                                resultados['Bootstrap'] = { error: `Se necesitan al menos 10 observaciones válidas en "${col}"` };
                            } else {
                                const res = calcularBootstrap(values, statName, B, nivelConfianza, isFinite(semilla) ? semilla : 12345);
                                res.columna = col;
                                resultados['Bootstrap'] = res;
                            }
                        } else {
                            resultados['Bootstrap'] = { error: 'Configure el estimador y número de remuestreos en el menú de hipótesis' };
                        }
                        break;

                    // ============================================================
                    // MULTIVARIADO - PCA
                    // ============================================================
                    case 'PCA (Componentes Principales)':
                    case 'PCA':
                        // Obtener columnas configuradas o usar todas las numéricas
                        let pcaColumns = numericCols;
                        if (hypothesisConfig['PCA (Componentes Principales)'] && hypothesisConfig['PCA (Componentes Principales)'].columnas) {
                            pcaColumns = hypothesisConfig['PCA (Componentes Principales)'].columnas;
                        }
                        
                        debugLog('[PCA] pcaColumns:', pcaColumns);
                        
                        if (pcaColumns.length < 2) {
                            resultados['PCA (Componentes Principales)'] = { error: 'Seleccione al menos 2 columnas para PCA en la configuración' };
                        } else {
                            const dataMatrix = [];
                            const lengths = pcaColumns.map(col => getNumericValues(data, col).length);
                            const validLengths = lengths.filter(l => l > 0);
                            
                            debugLog('[PCA] validLengths:', validLengths);
                            
                            if (validLengths.length < 2) {
                                resultados['PCA (Componentes Principales)'] = { error: 'No hay suficientes datos válidos en las columnas seleccionadas' };
                            } else {
                                // Usar solo filas completas: un NaN no debe convertirse en 0.
                                const allData = data.data || [];
                                for (let i = 0; i < allData.length; i++) {
                                    const row = [];
                                    let completa = true;
                                    for (let j = 0; j < pcaColumns.length; j++) {
                                        const val = parseFloat(allData[i][pcaColumns[j]]);
                                        if (!isFinite(val)) { completa = false; break; }
                                        row.push(val);
                                    }
                                    if (completa) dataMatrix.push(row);
                                }
                                
                                debugLog('[PCA] dataMatrix.length:', dataMatrix.length, 'dataMatrix[0]:', dataMatrix[0]);
                                
                                if (dataMatrix.length < 10) {
                                    resultados['PCA (Componentes Principales)'] = { error: 'Se necesitan al menos 10 observaciones para PCA' };
                                } else {
                                    const pcaResult = calcularPCA(dataMatrix, pcaColumns.length);
                                    debugLog('[PCA] resultado:', pcaResult);
                                    resultados['PCA (Componentes Principales)'] = pcaResult;
                                    resultados['PCA (Componentes Principales)'].columnas = pcaColumns;
                                }
                            }
}
                         break;

                    // ============================================================
                    // MULTIVARIADO - ANÁLISIS FACTORIAL
                    // ============================================================
                    case 'Análisis Factorial':
                        // Obtener columnas configuradas o usar todas las numéricas
                        let afColumns = numericCols;
                        if (hypothesisConfig['Análisis Factorial'] && hypothesisConfig['Análisis Factorial'].columnas) {
                            afColumns = hypothesisConfig['Análisis Factorial'].columnas;
                        }
                        
                        if (afColumns.length < 3) {
                            resultados['Análisis Factorial'] = { error: 'Seleccione al menos 3 columnas para Análisis Factorial' };
                        } else {
                            const afDataMatrix = [];
                            const afLengths = afColumns.map(col => getNumericValues(data, col).length);
                            const afValidLengths = afLengths.filter(l => l > 0);
                            
                            if (afValidLengths.length < 3) {
                                resultados['Análisis Factorial'] = { error: 'No hay suficientes datos válidos en las columnas seleccionadas' };
                            } else {
                                // Construir la matriz solo con filas completas.
                                const allData = data.data || [];
                                for (let i = 0; i < allData.length; i++) {
                                    const row = [];
                                    let completa = true;
                                    for (let j = 0; j < afColumns.length; j++) {
                                        const val = parseFloat(allData[i][afColumns[j]]);
                                        if (!isFinite(val)) { completa = false; break; }
                                        row.push(val);
                                    }
                                    if (completa) afDataMatrix.push(row);
                                }

                                if (afDataMatrix.length < afColumns.length * 2) {
                                    resultados['Análisis Factorial'] = { error: `Se necesitan al menos ${afColumns.length * 2} observaciones completas. Actualmente hay ${afDataMatrix.length}.` };
                                } else {
                                    const afResult = calcularAnalisisFactorial(afDataMatrix);
                                    resultados['Análisis Factorial'] = afResult;
                                    resultados['Análisis Factorial'].columnas = afColumns;
                                }
                            }
                        }
                        break;
                    
                    // ============================================================
                    // HIPÓTESIS - TOST (Equivalencia)
                    // ============================================================
                    case 'Test TOST (Equivalencia)':
                        if (hypothesisConfig['Test TOST (Equivalencia)'] && hypothesisConfig['Test TOST (Equivalencia)'].columnaX && hypothesisConfig['Test TOST (Equivalencia)'].columnaY) {
                            const cfg = hypothesisConfig['Test TOST (Equivalencia)'];
                            // FIX-AUDIT (C6): pares X/Y alineados por fila
                            const [values1, values2] = getPairedValues(data, [cfg.columnaX, cfg.columnaY]);
                            const delta = parseFloat(cfg.delta) || 0.5;
                            if (values1.length < 2 || values2.length < 2) {
                                resultados['Test TOST (Equivalencia)'] = { error: 'Ambas columnas necesitan al menos 2 valores numéricos' };
                            } else {
                                const res = calcularTOST(values1, values2, delta);
                                res.columnaX = cfg.columnaX;
                                res.columnaY = cfg.columnaY;
                                resultados['Test TOST (Equivalencia)'] = res;
                            }
                        } else {
                            resultados['Test TOST (Equivalencia)'] = { error: 'Configure los parámetros de TOST en el menú' };
                        }
                        break;

                    // ============================================================
                    // MULTIVARIADO - CLUSTER (K-Medias)
                    // ============================================================
                    case 'Análisis de Cluster':
                        {
                            let clusterColumns = numericCols;
                            if (hypothesisConfig['Análisis de Cluster'] && hypothesisConfig['Análisis de Cluster'].columnas) {
                                clusterColumns = hypothesisConfig['Análisis de Cluster'].columnas;
                            }
                            const k = hypothesisConfig['Análisis de Cluster']?.k || 3;
                            if (clusterColumns.length < 2) {
                                resultados['Análisis de Cluster'] = { error: 'Seleccione al menos 2 columnas numéricas' };
                            } else {
                                const dataMatrix = [];
                                const minLen = Math.min(...clusterColumns.map(col => getNumericValues(data, col).length));
                                for (let i = 0; i < minLen; i++) {
                                    const row = clusterColumns.map(col => { const n = Stats.parseNumeric(data.data[i]?.[col]); return n == null ? NaN : n; });
                                    if (row.some(v => isNaN(v))) continue;
                                    dataMatrix.push(row);
                                }
                                if (dataMatrix.length < 5) {
                                    resultados['Análisis de Cluster'] = { error: 'Se necesitan al menos 5 observaciones completas' };
                                } else {
                                    const semilla = parseInt(hypothesisConfig['Análisis de Cluster']?.semilla, 10);
                                    const res = calcularCluster(dataMatrix, k, isFinite(semilla) ? semilla : 12345);
                                    res.columnas = clusterColumns;
                                    resultados['Análisis de Cluster'] = res;
                                }
                            }
                        }
                        break;

                    // ============================================================
                    // MULTIVARIADO - ANÁLISIS DISCRIMINANTE (LDA)
                    // ============================================================
                    case 'Análisis Discriminante':
                        {
                            const cfg = hypothesisConfig['Análisis Discriminante'];
                            const catCol = cfg?.categoricalCols?.[0];
                            const numCols = cfg?.columnas || numericCols;
                            if (!catCol) {
                                resultados['Análisis Discriminante'] = { error: 'Seleccione una columna de grupo y columnas numéricas' };
                            } else if (numCols.length < 2) {
                                resultados['Análisis Discriminante'] = { error: 'Seleccione al menos 2 columnas numéricas' };
                            } else {
                                const dataMatrix = [];
                                const labels = [];
                                for (let i = 0; i < data.data.length; i++) {
                                    const row = numCols.map(col => { const n = Stats.parseNumeric(data.data[i]?.[col]); return n == null ? NaN : n; });
                                    if (row.some(v => isNaN(v))) continue;
                                    dataMatrix.push(row);
                                    labels.push(data.data[i][catCol]);
                                }
                                if (dataMatrix.length < 10) {
                                    resultados['Análisis Discriminante'] = { error: 'Se necesitan al menos 10 observaciones completas' };
                                } else {
                                    const res = calcularDiscriminante(dataMatrix, labels);
                                    res.categoricalCol = catCol;
                                    res.columnas = numCols;
                                    resultados['Análisis Discriminante'] = res;
                                }
                            }
                        }
                        break;

                    // ============================================================
                    // MULTIVARIADO - MANOVA
                    // ============================================================
                    case 'M-ANOVA':
                        {
                            const cfg = hypothesisConfig['M-ANOVA'];
                            const catCol = cfg?.categoricalCols?.[0];
                            const numCols = cfg?.columnas || numericCols;
                            if (!catCol) {
                                resultados['M-ANOVA'] = { error: 'Seleccione una columna de grupo y columnas dependientes' };
                            } else if (numCols.length < 2) {
                                resultados['M-ANOVA'] = { error: 'Seleccione al menos 2 variables dependientes' };
                            } else {
                                const dataMatrix = [];
                                const labels = [];
                                for (let i = 0; i < data.data.length; i++) {
                                    const row = numCols.map(col => { const n = Stats.parseNumeric(data.data[i]?.[col]); return n == null ? NaN : n; });
                                    if (row.some(v => isNaN(v))) continue;
                                    dataMatrix.push(row);
                                    labels.push(data.data[i][catCol]);
                                }
                                if (dataMatrix.length < 10) {
                                    resultados['M-ANOVA'] = { error: 'Se necesitan al menos 10 observaciones completas' };
                                } else {
                                    const res = calcularMANOVA(dataMatrix, labels);
                                    res.categoricalCol = catCol;
                                    res.columnas = numCols;
                                    resultados['M-ANOVA'] = res;
                                }
                            }
                        }
                        break;

                    // ============================================================
                    // EXTRAS - SERIES TEMPORALES
                    // ============================================================
                    case 'Series Temporales':
                        {
                            const cfg = hypothesisConfig['Series Temporales'];
                            const col = cfg?.numericCol || numericCols[0];
                            const period = cfg?.periodo || Math.max(2, Math.floor(Math.sqrt(data.data.length)));
                            const values = getNumericValues(data, col);
                            if (values.length < 20) {
                                resultados['Series Temporales'] = { error: 'Se necesitan al menos 20 observaciones' };
                            } else {
                                const res = calcularSeriesTemporales(values, period);
                                res.columna = col;
                                resultados['Series Temporales'] = res;
                            }
                        }
                        break;

                    // ============================================================
                    // EXTRAS - ANÁLISIS DE SUPERVIVENCIA
                    // ============================================================
                    case 'Análisis de Supervivencia':
                        {
                            const cfg = hypothesisConfig['Análisis de Supervivencia'];
                            const tiempoCol = cfg?.columnaTiempo;
                            const eventoCol = cfg?.columnaEvento;
                            const grupoCol = cfg?.columnaGrupo;
                            if (!tiempoCol || !eventoCol) {
                                resultados['Análisis de Supervivencia'] = { error: 'Seleccione columna de tiempo y evento' };
                            } else {
                                // FIX-AUDIT (C6): tiempo/evento/grupo alineados por fila
                                const tiempos = [];
                                const eventos = [];
                                const gruposArr = [];
                                const parseEvento = (v) => {
                                    if (typeof v === 'number') return v ? 1 : 0;
                                    if (typeof v === 'string') return ['1', 'si', 'sí', 'yes', 'true'].includes(v.toLowerCase()) ? 1 : 0;
                                    return 0;
                                };
                                data.data.forEach(row => {
                                    const t = parseFloat(row[tiempoCol]);
                                    if (isNaN(t) || !isFinite(t)) return;
                                    tiempos.push(t);
                                    eventos.push(parseEvento(row[eventoCol]));
                                    if (grupoCol) gruposArr.push(row[grupoCol]);
                                });
                                const grupos = grupoCol ? gruposArr : null;
                                if (tiempos.length < 20) {
                                    resultados['Análisis de Supervivencia'] = { error: 'Se necesitan al menos 20 observaciones' };
                                } else {
                                    const res = calcularSupervivencia(tiempos, eventos, grupos);
                                    res.columnaTiempo = tiempoCol;
                                    res.columnaEvento = eventoCol;
                                    if (grupoCol) res.columnaGrupo = grupoCol;
                                    resultados['Análisis de Supervivencia'] = res;
                                }
                            }
                        }
                        break;

                    // ============================================================
                    // EXTRAS - MODELOS MIXTOS
                    // ============================================================
                    case 'Modelos Mixtos':
                        {
                            const cfg = hypothesisConfig['Modelos Mixtos'];
                            const numCol = cfg?.numericCol;
                            const catCol = cfg?.categoricalCols?.[0];
                            if (!numCol || !catCol) {
                                resultados['Modelos Mixtos'] = { error: 'Seleccione columna numérica (Y) y columna de grupo' };
                            } else {
                                // FIX-AUDIT (C6): Y y grupo alineados por fila
                                const Y = [];
                                const grupos = [];
                                data.data.forEach(row => {
                                    const v = parseFloat(row[numCol]);
                                    if (isNaN(v) || !isFinite(v)) return;
                                    Y.push(v);
                                    grupos.push(row[catCol]);
                                });
                                if (Y.length < 20) {
                                    resultados['Modelos Mixtos'] = { error: 'Se necesitan al menos 20 observaciones' };
                                } else {
                                    const res = calcularModelosMixtos(Y, null, grupos);
                                    res.columnaY = numCol;
                                    res.columnaGrupo = catCol;
                                    resultados['Modelos Mixtos'] = res;
                                }
                            }
                        }
                        break;

                    // ============================================================
                    // EXTRAS - ANÁLISIS BAYESIANO
                    // ============================================================
                    case 'Análisis Bayesiano':
                        {
                            const cfg = hypothesisConfig['Análisis Bayesiano'];
                            const col = cfg?.numericCol || numericCols[0];
                            const prior = {
                                media: parseFloat(cfg?.priorMedia) || 0,
                                varianza: parseFloat(cfg?.priorVarianza) || null
                            };
                            const values = getNumericValues(data, col);
                            if (values.length < 15) {
                                resultados['Análisis Bayesiano'] = { error: 'Se necesitan al menos 15 observaciones' };
                            } else {
                                if (!prior.varianza) prior.varianza = calcularVarianza(values, true);
                                const semillaBayes = parseInt(cfg?.semilla, 10);
                                const res = calcularBayesiano(values, prior, isFinite(semillaBayes) ? semillaBayes : 12345);
                                res.columna = col;
                                resultados['Análisis Bayesiano'] = res;
                            }
                        }
                        break;
                }
                const alfaStat = (hypothesisConfig[stat] && hypothesisConfig[stat].nivelAlfa) ||
                    (statCfg && statCfg.nivelAlfa) || 0.05;
                aplicarNivelAlfa(resultados[stat], alfaStat);
                agregarEfectoTamano(stat, resultados[stat]);
                evaluarAdvertencias(stat, statCfg, resultados[stat], hypothesisConfig[stat], data);
            } catch (e) {
                resultados[stat] = { error: e.message || 'Error desconocido al ejecutar ' + stat };
            }
        });
        
        // Auto-training: el modelo aprende de los tests seleccionados
        try {
            if (typeof MLStatsManager !== 'undefined' && data && data.headers) {
                MLStatsManager.autoTrainFromAnalisis(estadisticos, data);
            }
        } catch (e) {
            console.warn('[EstadisticaDescriptiva] Error en auto-training:', e.message);
        }
        
        // Contar registros válidos por columna (valores numéricos, no-null)
        const registrosPorColumna = {};
        numericCols.forEach(col => {
            const values = getNumericValues(data, col);
            registrosPorColumna[col] = values.length;
        });

        return {
            columnasAnalizadas: numericCols,
            totalColumnas: numericCols.length,
            totalFilas: data.rowCount || (Array.isArray(data.data) ? data.data.length : 0),
            totalDatos: (data.rowCount || (Array.isArray(data.data) ? data.data.length : 0)) * numericCols.length,
            registrosPorColumna: registrosPorColumna,
            estadisticos: estadisticos,
            imputacion: imputacion,
            parseo: { exclusiones: Stats.getExclusionesParseo() },
            resultados: resultados
        };
    }
    
    
    /**
     * Genera resultados en formato HTML para mostrar en la interfaz
     */
/**
 * Genera el HTML completo de los resultados estadísticos en formato acordeón.
 * @param {Object} analisisResultado - Resultado devuelto por ejecutarAnalisis()
 * @returns {string} HTML listo para inyectar en el DOM
 */
/**
 * Genera el HTML completo de los resultados estadísticos en formato acordeón.
 * @param {Object} analisisResultado - Resultado devuelto por ejecutarAnalisis()
 * @returns {string} HTML listo para inyectar en el DOM
 */
function generarHTML(analisisResultado) {
    const STAT_META = getStatMeta();
    const statKeys = Object.keys(analisisResultado.resultados);
    const cols = analisisResultado.columnasAnalizadas;
    const hasParams = typeof ParametrosManager !== 'undefined';

    // ============================================================
    // FUNCIONES INTERNAS AUXILIARES (kpiCards, hypothesisKpiCards, etc.)
    // ============================================================
    
    function escapeHtml(str) {
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    }

    function fmtP(p) {
        return (p == null || !isFinite(p)) ? '—' : (p < 0.0001 ? '<0.0001' : Number(p).toFixed(4));
    }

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

    // ── KPI cards para estadísticos simples ─────────────────────
    function kpiCards(statKey) {
        const data = analisisResultado.resultados[statKey];
        if (!data) return '';
        // null = estadístico no calculable (p. ej. varianza con n<2): se dice,
        // no se imprime "null" ni NaN.
        const fmtVal = (v) => v === null ? 'No calculable' : (typeof v === 'number' ? v.toFixed(4) : String(v));

        // Si es prueba de hipótesis, usar vista especial.
        // PCA y Análisis Factorial tienen renderer propio más abajo.
        const esMultivariadoDirecto = statKey === 'PCA (Componentes Principales)' ||
            statKey === 'PCA' || statKey === 'Análisis Factorial';
        const esNormalidadDirecta = statKey === 'Test de Kolmogorov-Smirnov' ||
            statKey === 'Test de Anderson-Darling' || statKey === "Test de D'Agostino-Pearson" ||
            statKey === 'Test de Normalidad' || statKey === 'Test de Shapiro-Wilk' ||
            statKey === 'Ajuste de Distribución (MLE)';
        if ((HYPOTHESIS_SET.has(statKey) || esNormalidadDirecta) && !esMultivariadoDirecto) {
            return hypothesisKpiCards(statKey, data);
        }

        // Si es PCA (estadístico multivariado)
        if (statKey === 'PCA (Componentes Principales)' || statKey === 'PCA') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const cols = data.columnas || [];
            const nComp = data.nComponentes || 0;
            const varExp = data.varianceExplained || [];
            const cumVar = data.cumulativeVariance || [];
            const eigenvalues = data.eigenvalues || [];
            return `
                <div class="ar-kpi-card" style="margin-bottom:16px;max-width:100%;overflow:hidden;">
                    <div class="ar-kpi-col-label" style="font-size:0.95rem;margin-bottom:10px;">📊 PCA - Análisis de Componentes Principales</div>
                    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;font-size:0.8rem;">
                        <div style="background:var(--item-bg);padding:8px;border-radius:4px;text-align:center;">
                            <div style="color:var(--text-faint);font-size:0.7rem;">Observaciones</div>
                            <div style="font-weight:bold;font-size:0.95rem;">${data.nObservaciones || '—'}</div>
                        </div>
                        <div style="background:var(--item-bg);padding:8px;border-radius:4px;text-align:center;">
                            <div style="color:var(--text-faint);font-size:0.7rem;">Variables</div>
                            <div style="font-weight:bold;font-size:0.95rem;">${data.nVariables || '—'}</div>
                        </div>
                        <div style="background:var(--item-bg);padding:8px;border-radius:4px;text-align:center;">
                            <div style="color:var(--text-faint);font-size:0.7rem;">Componentes</div>
                            <div style="font-weight:bold;font-size:0.95rem;">${nComp}</div>
                        </div>
                        <div style="background:rgba(110,231,183,.12);padding:8px;border-radius:4px;text-align:center;">
                            <div style="color:var(--accent-alt);font-size:0.7rem;">Varianza Total</div>
                            <div style="font-weight:bold;font-size:0.95rem;color:var(--accent-alt);">${cumVar[cumVar.length - 1]?.toFixed(1) || '—'}%</div>
                        </div>
                    </div>
                </div>
                <div class="ar-kpi-card" style="margin-bottom:16px;overflow-x:auto;">
                    <div class="ar-kpi-col-label" style="font-size:0.85rem;margin-bottom:8px;">📈 Varianza Explicada por Componente</div>
                    <table style="width:100%;min-width:280px;border-collapse:collapse;font-size:0.7rem;table-layout:fixed;">
                        <thead><tr style="background:var(--bg-accent);"><th style="padding:5px;text-align:center;width:50px;">PC</th><th style="padding:5px;text-align:right;">Autovalor</th><th style="padding:5px;text-align:right;">% Var</th><th style="padding:5px;text-align:right;">% Acum</th></tr></thead>
                        <tbody>
                            ${eigenvalues.slice(0, Math.min(10, nComp)).map((ev, i) => `
                                <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px;text-align:center;font-weight:bold;">PC${i + 1}</td>
                                <td style="padding:4px;text-align:right;">${ev?.toFixed(3) || '—'}</td>
                                <td style="padding:4px;text-align:right;">${varExp[i]?.toFixed(1) || '—'}%</td>
                                <td style="padding:4px;text-align:right;font-weight:bold;">${cumVar[i]?.toFixed(1) || '—'}%</td></tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                <div class="ar-kpi-card" style="margin-bottom:16px;overflow-x:auto;">
                    <div class="ar-kpi-col-label" style="font-size:0.85rem;margin-bottom:8px;">📋 Cargas Factoriales (Loadings)</div>
                    <table style="width:100%;min-width:250px;border-collapse:collapse;font-size:0.7rem;table-layout:fixed;">
                        <thead><tr style="background:rgba(110,231,183,.12);"><th style="padding:5px;text-align:left;width:60px;">Variable</th>${Array.from({length: Math.min(3, nComp)}, (_, i) => `<th style="padding:5px;text-align:right;">PC${i + 1}</th>`).join('')}</tr></thead>
                        <tbody>
                            ${cols.slice(0, 10).map((col, i) => {
                                const loadings = data.loadings || [];
                                const cargasFactor = loadings.map(f => f[i]);
                                return `<tr style="border-bottom:1px solid var(--border);"><td style="padding:4px;font-weight:500;font-size:0.7rem;">${escapeHtml(col)}</td>
                                        ${Array.from({length: Math.min(3, nComp)}, (_, j) => `<td style="padding:4px;text-align:right;">${cargasFactor[j]?.toFixed(3) || '—'}</td>`).join('')}
                                    </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
                ${data.interpretacion ? `<div class="ar-formula" style="margin-top:12px;padding:10px;background:var(--bg-warning);border-radius:6px;border-left:4px solid #ff9800;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc" style="font-size:0.8rem;line-height:1.4;">${escapeHtml(data.interpretacion)}</div></div></div>` : ''}
            `;
        }

        // Si es Análisis Factorial
        if (statKey === 'Análisis Factorial') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const cols = data.columnas || [];
            const nFact = data.nFactores || 0;
            const loadings = data.loadings || [];
            const communality = data.communality || [];
            const kmo = data.kmo || 0;
            const bartlett = data.Bartlett || {};
            return `
                <div class="ar-kpi-card" style="margin-bottom:16px;max-width:100%;overflow:hidden;">
                    <div class="ar-kpi-col-label" style="font-size:0.95rem;margin-bottom:10px;">📊 Análisis Factorial - Resumen</div>
                    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;font-size:0.8rem;">
                        <div style="background:var(--item-bg);padding:8px;border-radius:4px;text-align:center;"><div style="color:var(--text-faint);font-size:0.7rem;">Observaciones</div><div style="font-weight:bold;font-size:0.95rem;">${data.nObservaciones || '—'}</div></div>
                        <div style="background:var(--item-bg);padding:8px;border-radius:4px;text-align:center;"><div style="color:var(--text-faint);font-size:0.7rem;">Variables</div><div style="font-weight:bold;font-size:0.95rem;">${data.nVariables || '—'}</div></div>
                        <div style="background:var(--item-bg);padding:8px;border-radius:4px;text-align:center;"><div style="color:var(--text-faint);font-size:0.7rem;">Factores</div><div style="font-weight:bold;font-size:0.95rem;">${nFact}</div></div>
                        <div style="background:rgba(110,231,183,.12);padding:8px;border-radius:4px;text-align:center;"><div style="color:var(--accent-alt);font-size:0.7rem;">KMO</div><div style="font-weight:bold;font-size:0.95rem;">${kmo > 0 ? kmo.toFixed(3) : '—'}</div></div>
                    </div>
                </div>
                ${bartlett && bartlett.chi2 ? `<div class="ar-kpi-card" style="margin-top:8px;"><div class="ar-kpi-col-label" style="font-size:0.9rem;">📐 Test de Bartlett</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:0.8rem;"><div style="background:var(--item-bg);padding:6px;border-radius:4px;text-align:center;"><div style="color:var(--text-faint);font-size:0.7rem;">χ²</div><div style="font-weight:bold;">${bartlett.chi2?.toFixed(2) || '—'}</div></div><div style="background:var(--item-bg);padding:6px;border-radius:4px;text-align:center;"><div style="color:var(--text-faint);font-size:0.7rem;">gl</div><div style="font-weight:bold;">${bartlett.df || '—'}</div></div><div style="background:rgba(110,231,183,.12);padding:6px;border-radius:4px;text-align:center;"><div style="color:var(--accent-alt);font-size:0.7rem;">Valor p</div><div style="font-weight:bold;">${fmtP(bartlett.pValue)}</div></div></div></div>` : ''}
                <div class="ar-kpi-card" style="margin-top:8px;overflow-x:auto;">
                    <div class="ar-kpi-col-label" style="font-size:0.9rem;">📈 Matriz de Cargas Factoriales</div>
                    <table style="width:100%;border-collapse:collapse;font-size:0.75rem;min-width:300px;">
                        <tr style="background:var(--item-bg);"><th style="padding:4px;text-align:left;">Variable</th>${Array.from({length: Math.min(3, nFact)}, (_, i) => `<th style="padding:4px;text-align:right;">F${i+1}</th>`).join('')}<th style="padding:4px;text-align:right;">h²</th></tr>
                        ${cols.slice(0, 12).map((col, i) => {
                            const loadings = data.loadings || [];
                            const comun = data.communality || [];
                            const cargasFactor = loadings.map(f => f[i]);
                            return `<tr style="${i%2===0?'background:transparent':''}"><td style="padding:3px;font-size:0.7rem;">${escapeHtml(col.substring(0,12))}</td>
                                    ${Array.from({length: Math.min(3, nFact)}, (_, j) => `<td style="padding:3px;text-align:right;">${cargasFactor[j]?.toFixed(3) || '—'}</td>`).join('')}
                                    <td style="padding:3px;text-align:right;font-weight:bold;">${comun[i]?.toFixed(3) || '—'}</td></tr>`;
                        }).join('')}
                    </table>
                </div>
                ${data.interpretacion ? `<div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion)}</div></div></div>` : ''}
            `;
        }

        // F0 — Factor de Letalidad
        if (statKey === 'Factor de Letalidad (F0)') {
            var f0Cols = Object.keys(data).filter(function(c) { return data[c] && !data[c].error; });
            if (!f0Cols.length) return '<p class="ar-error">Sin resultados</p>';
            return f0Cols.map(function(col) {
                var val = data[col];
                var umbralObj = val.umbral_F0 || 12;
                var umbralMin = val.umbral_F0_min || 8;
                var badgeClass = val.F0 >= umbralObj ? 'ar-badge-ok' : val.F0 >= umbralMin ? 'ar-badge-warn' : 'ar-badge-danger';
                var badgeText = val.interpretacion || '';
                return '<div class="ar-kpi-card ar-kpi-multi">' +
                    '<div class="ar-kpi-col-label">🔥 ' + escapeHtml(col) + '</div>' +
                    '<div class="ar-kpi-sub-grid" style="grid-template-columns:1fr 1fr">' +
                        '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">F0</span><span class="ar-kpi-sub-v" style="font-size:1.2rem;font-weight:700">' + (val.F0 ?? '—') + '</span></div>' +
                        '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">T máx</span><span class="ar-kpi-sub-v">' + (val.T_max ?? '—') + '°C</span></div>' +
                        '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Tiempo sobre umbral</span><span class="ar-kpi-sub-v">' + (val.tiempo_sobre_umbral ?? '—') + ' min</span></div>' +
                        '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">' + (val.n ?? '—') + '</span></div>' +
                    '</div>' +
                    '<div class="ar-kpi-badge ' + badgeClass + '">' + escapeHtml(badgeText) + '</div>' +
                    '<div class="ar-formula" style="margin-top:8px"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">F0 = ' + (val.F0 ?? '—') + ' min (Δt=' + (val.delta_t ?? '?') + ', z=' + (val.z ?? '?') + ', T_ref=' + (val.T_ref ?? '?') + '°C)</div></div></div>' +
                '</div>';
            }).join('');
        }

        if (statKey === 'Tendencia') {
            var tenCols = Object.keys(data).filter(function(c) { return data[c] && !data[c].error; });
            if (!tenCols.length) return '<p class="ar-error">Sin resultados</p>';
            return tenCols.map(function(col) {
                var val = data[col];
                if (val.error) return '<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">' + escapeHtml(col) + '</div><p class="ar-error">' + escapeHtml(val.error) + '</p></div>';
                var proyHtml = '';
                if (val.proyecciones && val.proyecciones.length > 0) {
                    proyHtml = '<div style="margin-top:10px"><div class="ar-kpi-col-label" style="font-size:0.8rem">🔮 Proyecciones</div>' +
                        '<table style="width:100%;border-collapse:collapse;font-size:0.75rem;margin-top:4px">' +
                        '<tr style="background:rgba(124,58,237,.1)"><th style="padding:4px;text-align:center">Paso</th><th style="padding:4px;text-align:right">Valor</th></tr>';
                    val.proyecciones.forEach(function(p) {
                        proyHtml += '<tr style="border-bottom:.5px solid var(--border)"><td style="padding:3px;text-align:center">' + p.paso + '</td><td style="padding:3px;text-align:right;font-weight:500">' + p.valor + '</td></tr>';
                    });
                    proyHtml += '</table></div>';
                }
                var suavHtml = '';
                if (val.suavizados && val.suavizados.length > 0) {
                    suavHtml = '<div style="margin-top:10px;max-height:200px;overflow-y:auto"><div class="ar-kpi-col-label" style="font-size:0.8rem">📊 Serie suavizada (MA)</div>' +
                        '<table style="width:100%;border-collapse:collapse;font-size:0.7rem;margin-top:4px">' +
                        '<tr style="background:rgba(124,58,237,.1)"><th style="padding:3px;text-align:center">#</th><th style="padding:3px;text-align:right">Valor</th></tr>';
                    val.suavizados.forEach(function(s, i) {
                        suavHtml += '<tr style="border-bottom:.5px solid var(--border)"><td style="padding:2px;text-align:center">' + (i + 1) + '</td><td style="padding:2px;text-align:right">' + s + '</td></tr>';
                    });
                    suavHtml += '</table></div>';
                }
                return '<div class="ar-kpi-card ar-kpi-multi">' +
                    '<div class="ar-kpi-col-label">📈 ' + escapeHtml(col) + ' (' + (val.tipo === 'lineal' ? 'Lineal' : val.tipo === 'exponencial' ? 'Exponencial' : 'Media Móvil') + ')</div>' +
                    '<div class="ar-kpi-sub-grid" style="grid-template-columns:1fr 1fr">' +
                        '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Fórmula</span><span class="ar-kpi-sub-v" style="font-size:0.8rem">' + escapeHtml(val.formula || '—') + '</span></div>' +
                        (val.r2 !== undefined ? '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R²</span><span class="ar-kpi-sub-v">' + val.r2.toFixed(4) + '</span></div>' : '') +
                        (val.pendiente !== undefined ? '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Pendiente</span><span class="ar-kpi-sub-v">' + val.pendiente.toFixed(4) + '</span></div>' : '') +
                        (val.intercepto !== undefined ? '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Intercepto</span><span class="ar-kpi-sub-v">' + val.intercepto.toFixed(4) + '</span></div>' : '') +
                        (val.direccion ? '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Dirección</span><span class="ar-kpi-sub-v">' + escapeHtml(val.direccion) + '</span></div>' : '') +
                        '<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">' + val.n + '</span></div>' +
                    '</div>' +
                    (val.interpretacion ? '<div class="ar-formula" style="margin-top:8px"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">' + escapeHtml(val.interpretacion) + '</div></div></div>' : '') +
                    proyHtml + suavHtml +
                '</div>';
            }).join('');
        }

        // Tamaño de muestra (diseño, sin columnas de datos)
        if (statKey === 'Tamaño de muestra (dos medias)') {
            const sd = data || {};
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🧮 Tamaño de muestra (dos medias)</div>
                <div class="ar-kpi-sub-grid">
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n por grupo</span><span class="ar-kpi-sub-v">${sd.nPorGrupo ?? '—'}</span></div>
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n total</span><span class="ar-kpi-sub-v">${sd.nTotal ?? '—'}</span></div>
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">α</span><span class="ar-kpi-sub-v">${sd.alpha ?? '—'}</span></div>
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Potencia</span><span class="ar-kpi-sub-v">${sd.power ?? '—'}</span></div>
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">d</span><span class="ar-kpi-sub-v">${sd.d ?? '—'}</span></div>
                </div>
                <div class="ar-formula" style="margin-top:8px"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(sd.interpretacion || '')}</div></div></div></div>`;
        }

        // Caso genérico: iterar sobre columnas
        return cols.map(col => {
            const val = data[col];
            if (val === undefined) return '';
            if (val === null) {
                return `<div class="ar-kpi-card"><div class="ar-kpi-col-label">COLUMNA ${escapeHtml(col)}</div><div class="ar-kpi-val">${fmtVal(val)}</div></div>`;
            }

            const compliance = null; // (código original omitido)
            let dispersionEval = null;
            const dispersionStats = {
                'Desviación Estándar': 'Desviación Estándar',
                'Varianza': 'Varianza',
                'Coeficiente de Variación': 'Coeficiente de Variación',
                'Intervalos de Confianza': 'Intervalos de Confianza'
            };
            if (hasParams && dispersionStats[statKey]) {
                const numVal = typeof val === 'number' ? val : null;
                if (numVal !== null) {
                    dispersionEval = ParametrosManager.evaluarDispersion(dispersionStats[statKey], numVal, col);
                }
            }
            const dispersionBadgeHTML = dispersionEval && dispersionEval.status
                ? `<div class="ar-kpi-badge ar-badge-dispersion ar-badge-${dispersionEval.status}">
                    ${dispersionEval.status === 'ok' ? '🟢' : dispersionEval.status === 'warn' ? '🟡' : '🔴'} ${dispersionEval.label}
                   </div>` : '';
            const dispersionLimitsHTML = dispersionEval && dispersionEval.umbral
                ? `<div class="ar-kpi-badge ar-badge-dispersion" style="opacity:0.85;font-size:0.65rem;">
                    📐 Límites: &lt;${dispersionEval.umbral.alerta} (ok) | ${dispersionEval.umbral.alerta}-${dispersionEval.umbral.critico} (⚠️) | ≥${dispersionEval.umbral.critico} (🔴)
                   </div>` : '';

            // Objeto (percentiles, rango)
            if (typeof val === 'object' && !Array.isArray(val)) {
                // Caso especial: Detección de Outliers
                if (val.IQR && val.ZScore) {
                    const renderOutlierMethod = (methodObj) => {
                        if (!methodObj || typeof methodObj !== 'object') return '<div>—</div>';
                        const cantidad = methodObj.cantidad ?? methodObj.cantidadOutliers ?? 0;
                        const pct = methodObj.porcentaje ?? methodObj.porcentajeOutliers ?? 0;
                        const hasLimits = methodObj.limiteInferior !== undefined && methodObj.limiteSuperior !== undefined && 
                                         methodObj.limiteInferior !== null && methodObj.limiteSuperior !== null;
                        const hasUmbral = methodObj.umbralZScore !== undefined && methodObj.umbralZScore !== null;
                        let limitsDisplay = '—';
                        if (hasLimits) limitsDisplay = `[${methodObj.limiteInferior.toFixed(4)}, ${methodObj.limiteSuperior.toFixed(4)}]`;
                        else if (hasUmbral) limitsDisplay = `±${methodObj.umbralZScore.toFixed(4)}`;
                        return `<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Cantidad</span><span class="ar-kpi-sub-v">${cantidad}</span></div>
                                <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">%</span><span class="ar-kpi-sub-v">${typeof pct === 'number' ? pct.toFixed(2) : pct}%</span></div>
                                <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Límites</span><span class="ar-kpi-sub-v">${limitsDisplay}</span></div>`;
                    };
                    return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div>
                            <div class="ar-kpi-sub-grid" style="margin-bottom:8px;"><div style="font-weight:600;color:var(--text-danger);grid-column:1/-1;">IQR</div>${renderOutlierMethod(val.IQR)}</div>
                            <div class="ar-kpi-sub-grid"><div style="font-weight:600;color:#3498db;grid-column:1/-1;">Z-Score</div>${renderOutlierMethod(val.ZScore)}</div>
                            ${dispersionBadgeHTML}${dispersionLimitsHTML}
                            </div>`;
                }
                const rows = Object.entries(val).map(([k, v]) => {
                    if (Array.isArray(v)) return `<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">${k}</span><span class="ar-kpi-sub-v">${v.length} valores</span></div>`;
                    if (v && typeof v === 'object' && !Array.isArray(v)) {
                        const lower = v.inferior?.toFixed(4) ?? v.limiteInferior?.toFixed(4) ?? '—';
                        const upper = v.superior?.toFixed(4) ?? v.limiteSuperior?.toFixed(4) ?? '—';
                        const margen = v.margen?.toFixed(4) ?? '';
                        const display = margen ? `[${lower}, ${upper}] ±${margen}` : `[${lower}, ${upper}]`;
                        return `<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">${k}</span><span class="ar-kpi-sub-v">${display}</span></div>`;
                    }
                    return `<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">${k}</span><span class="ar-kpi-sub-v">${fmtVal(v)}</span></div>`;
                }).join('');
                return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div><div class="ar-kpi-sub-grid">${rows}</div>${dispersionBadgeHTML}${dispersionLimitsHTML}</div>`;
            }

            // Array (moda)
            if (Array.isArray(val)) {
                const display = val.length > 0 ? val.map(v => fmtVal(v)).join(', ') : '—';
                return `<div class="ar-kpi-card"><div class="ar-kpi-col-label">${escapeHtml(col)}</div><div class="ar-kpi-val ar-kpi-val-sm">${display}</div>${dispersionBadgeHTML}${dispersionLimitsHTML}</div>`;
            }

            // Escalar simple
            const display = fmtVal(val);
            return `<div class="ar-kpi-card"><div class="ar-kpi-col-label">COLUMNA ${escapeHtml(col)}</div><div class="ar-kpi-val">${display}</div>${dispersionBadgeHTML}${dispersionLimitsHTML}</div>`;
        }).join('');
    }

    // ── KPI cards para pruebas de hipótesis ─────────────────
    function hypothesisKpiCards(statKey, data) {
        // Regresión Lineal Simple (formato rico: ICH/FDA, desviaciones, residuales)
        if (statKey === 'Regresión Lineal Simple') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const desvRows = (data.desviaciones || []).map(d => `
                <tr>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${d.concentracion}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${d.areaObservada}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${d.areaRetrocalculada}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right;${Math.abs(d.desviacionPct) > 5 ? 'color:var(--text-danger);font-weight:600' : ''}">${d.desviacionPct}%</td>
                </tr>`).join('');
            const resRows = (data.residuos || []).map((r, i) => {
                return `
                <tr>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${i + 1}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.desviaciones?.[i]?.areaObservada ?? '—'}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.predicciones?.[i] ?? '—'}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${r.toFixed(4)}</td>
                </tr>`}).join('');
            const icInterText = data.icInterceptLower != null
                ? `[${data.icInterceptLower}, ${data.icInterceptUpper}]`
                : '—';
            const ichLabel = data.cumpleICH
                ? '✓ Cumple ICH Q2(R1) — Linealidad aceptada (R² ≥ 0.999)'
                : '✗ No cumple ICH — R² < 0.999';
            const ichClass = data.cumpleICH ? 'ar-badge-ok' : 'ar-badge-danger';
            const fdaLabel = data.cumpleFDA
                ? '✓ Cumple FDA Bioanalytical (R² ≥ 0.995)'
                : data.r2 >= 0.99
                    ? '⚠ Cumple parcialmente FDA (R² ≥ 0.99)'
                    : '✗ No cumple FDA (R² < 0.995)';
            const fdaClass = data.cumpleFDA ? 'ar-badge-ok' : 'ar-badge-warn';
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📈 Y = f(${data.columnaX || 'X'})</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Intercepto (a)</span><span class="ar-kpi-sub-v">${data.a ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Pendiente (b)</span><span class="ar-kpi-sub-v">${data.b ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R²</span><span class="ar-kpi-sub-v">${data.r2 ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R² Ajustado</span><span class="ar-kpi-sub-v">${data.r2Adj ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Error Estándar</span><span class="ar-kpi-sub-v">${data.errorEstandar ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p-valor (b)</span><span class="ar-kpi-sub-v">${data.pPendiente?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">IC 95% pendiente</span><span class="ar-kpi-sub-v">[${data.icPendienteLower ?? '—'}, ${data.icPendienteUpper ?? '—'}]</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">IC 95% intercepto</span><span class="ar-kpi-sub-v">${icInterText}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Máx % desviación</span><span class="ar-kpi-sub-v">${data.maxDesviacion ?? '—'}%</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significante ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significante ? '★ Modelo significativo' : '✓ Modelo no significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">${data.formula || `Y = ${data.a} + ${data.b}X`}</div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>
                    <div class="ar-kpi-card ar-kpi-multi" style="margin-top:8px">
                        <div class="ar-kpi-col-label">📋 Validación ICH Q2(R1)</div>
                        <div class="ar-kpi-sub-grid">
                            <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Criterio ICH</span><span class="ar-kpi-sub-v">R² ≥ 0.999</span></div>
                            <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R² actual</span><span class="ar-kpi-sub-v">${data.r2?.toFixed(4) ?? '—'}</span></div>
                            <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">IC 95% intercepto</span><span class="ar-kpi-sub-v">${icInterText}</span></div>
                            <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Máx desviación</span><span class="ar-kpi-sub-v">${data.maxDesviacion ?? '—'}%</span></div>
                        </div>
                        <div class="ar-kpi-badge ${ichClass}">${ichLabel}</div>
                        <div class="ar-kpi-badge ${fdaClass}" style="margin-top:4px">${fdaLabel}</div>
                    </div>
                    ${data.desviaciones?.length ? `<details style="margin-top:8px">
                        <summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📊 Ver tabla de desviaciones por nivel</summary>
                        <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                            <thead><tr style="background:var(--item-bg)">
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Conc.</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Área obs.</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Área retro.</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">% Desv.</th>
                            </tr></thead>
                            <tbody>${desvRows}</tbody>
                        </table>
                    </details>` : ''}
                    ${data.residuos?.length ? `<details style="margin-top:8px">
                        <summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📉 Ver residuales</summary>
                        <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                            <thead><tr style="background:var(--item-bg)">
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">#</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Observado</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Predicho</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Residual</th>
                            </tr></thead>
                            <tbody>${resRows}</tbody>
                        </table>
                    </details>` : ''}`;
        }
        // Regresión Lineal Múltiple
        if (statKey === 'Regresión Lineal Múltiple') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const coefRows = (data.coeficientes || []).map((c, i) => `
                <tr>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:left">${escapeHtml(c.variable || 'X' + (i+1))}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${c.valor?.toFixed(4) ?? '—'}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${c.ee?.toFixed(4) ?? '—'}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${c.t?.toFixed(4) ?? '—'}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right;${(c.significativo !== undefined ? c.significativo : c.p < 0.05) ? 'color:var(--text-danger);font-weight:600' : ''}">${fmtP(c.p)}</td>
                </tr>`).join('');
            const resRows = (data.residuos || []).map((r, i) => `
                <tr>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${i + 1}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.predicciones?.[i]?.toFixed(4) ?? '—'}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${r.toFixed(4)}</td>
                </tr>`).join('');
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📊 Y = f(${data.columnasX?.join(', ') || 'X₁,...,Xₖ'})</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R²</span><span class="ar-kpi-sub-v">${data.r2 ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R² Ajustado</span><span class="ar-kpi-sub-v">${data.r2Adj ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Error Estándar</span><span class="ar-kpi-sub-v">${data.errorEstandar ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Predictores (k)</span><span class="ar-kpi-sub-v">${data.k ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significante ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significante ? '★ Modelo significativo' : '✓ Modelo no significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">${data.formula || data.modelo || ''}</div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>
                    ${coefRows ? `<details style="margin-top:8px">
                        <summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📋 Ver coeficientes del modelo</summary>
                        <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                            <thead><tr style="background:var(--item-bg)">
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:left;color:var(--text-primary)">Variable</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">β</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">EE</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">t</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">p</th>
                            </tr></thead>
                            <tbody>${coefRows}</tbody>
                        </table>
                    </details>` : ''}
                    ${data.residuos?.length ? `<details style="margin-top:8px">
                        <summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📉 Ver residuales</summary>
                        <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                            <thead><tr style="background:var(--item-bg)">
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">#</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Predicho</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Residual</th>
                            </tr></thead>
                            <tbody>${resRows}</tbody>
                        </table>
                    </details>` : ''}`;
        }
        // Regresión Polinomial
        if (statKey === 'Regresión Polinomial') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const coefRows = (data.coeficientes || []).map((c, i) => `
                <tr>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:center">${i === 0 ? 'x⁰ (cte)' : 'x' + 'ⁱ'.repeat(i)}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${(typeof c === 'number' ? c : c.valor)?.toFixed(4) ?? '—'}</td>
                </tr>`).join('');
            const resRows = (data.residuos || []).map((r, i) => `
                <tr>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${i + 1}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.predicciones?.[i]?.toFixed(4) ?? '—'}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${r.toFixed(4)}</td>
                </tr>`).join('');
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📈 Y = f(${data.columnaX || 'X'}) - Grado ${data.grado || 2}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R²</span><span class="ar-kpi-sub-v">${data.r2 ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R² Ajustado</span><span class="ar-kpi-sub-v">${data.r2Adj ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Error Estándar</span><span class="ar-kpi-sub-v">${data.errorEstandar ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Grado</span><span class="ar-kpi-sub-v">${data.grado ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significante ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significante ? '★ Modelo significativo' : '✓ Modelo no significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">${data.formula || data.modelo || ''}</div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>
                    ${coefRows ? `<details style="margin-top:8px">
                        <summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📋 Ver coeficientes polinomiales</summary>
                        <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                            <thead><tr style="background:var(--item-bg)">
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:center;color:var(--text-primary)">Término</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Coeficiente</th>
                            </tr></thead>
                            <tbody>${coefRows}</tbody>
                        </table>
                    </details>` : ''}
                    ${data.residuos?.length ? `<details style="margin-top:8px">
                        <summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📉 Ver residuales</summary>
                        <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                            <thead><tr style="background:var(--item-bg)">
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">#</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Predicho</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Residual</th>
                            </tr></thead>
                            <tbody>${resRows}</tbody>
                        </table>
                    </details>` : ''}`;
        }
        // Regresión Logística
        if (statKey === 'Regresión Logística') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const confMat = data.vp != null ? `
                <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                    <thead><tr style="background:var(--item-bg)">
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:center;color:var(--text-primary)"></th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:center;color:var(--text-primary)">Real +</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:center;color:var(--text-primary)">Real −</th>
                    </tr></thead>
                    <tbody>
                        <tr><td style="padding:4px 8px;border:1px solid var(--border);font-weight:600">Pred +</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:center;background:rgba(110,231,183,.12);color:var(--accent-alt)">${data.vp}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:center;background:rgba(248,113,113,.12);color:var(--accent-error)">${data.fp}</td></tr>
                        <tr><td style="padding:4px 8px;border:1px solid var(--border);font-weight:600">Pred −</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:center;background:rgba(248,113,113,.12);color:var(--accent-error)">${data.fn}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:center;background:rgba(110,231,183,.12);color:var(--accent-alt)">${data.vn}</td></tr>
                    </tbody>
                </table>` : '';
            const classRows = (data.clasificacion || []).map((c, i) => `
                <tr>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${i + 1}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${c.real}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${c.probabilidad?.toFixed(4) ?? '—'}</td>
                    <td style="padding:4px 8px;border:1px solid var(--border);text-align:right;${c.clasificado === c.real ? 'color:var(--accent-alt)' : 'color:var(--accent-error);font-weight:600'}">${c.clasificado}</td>
                </tr>`).join('');
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🔐 Clasificación: Y = f(${data.columnasX?.join(', ') || 'X₁,...,Xₖ'})</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Exactitud</span><span class="ar-kpi-sub-v">${((data.exactitud || 0) * 100).toFixed(1)}%</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Precisión</span><span class="ar-kpi-sub-v">${((data.precision || 0) * 100).toFixed(1)}%</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Recall</span><span class="ar-kpi-sub-v">${((data.recall || 0) * 100).toFixed(1)}%</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">F1-Score</span><span class="ar-kpi-sub-v">${((data.f1 || 0) * 100).toFixed(1)}%</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">VP/FP/VN/FN</span><span class="ar-kpi-sub-v">${data.vp}/${data.fp}/${data.vn}/${data.fn}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.exactitud >= 0.7 ? 'ar-badge-ok' : 'ar-badge-warn'}">${data.exactitud >= 0.8 ? '✓ Excelente' : data.exactitud >= 0.6 ? '⚠ Aceptable' : '✗ Bajo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">${data.formula || data.modelo || ''}</div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>
                    ${confMat ? `<details style="margin-top:8px">
                        <summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📊 Matriz de confusión</summary>${confMat}</details>` : ''}
                    ${classRows ? `<details style="margin-top:8px">
                        <summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📋 Clasificación por observación</summary>
                        <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                            <thead><tr style="background:var(--item-bg)">
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">#</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Real</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Prob.</th>
                                <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Clasif.</th>
                            </tr></thead>
                            <tbody>${classRows}</tbody>
                        </table>
                    </details>` : ''}`;
        }
        // T-Test (dos muestras)
        if (statKey === 'T-Test (dos muestras)') {
            const keys = Object.keys(data).filter(k => k !== 'columnaAgrupacion' && k !== 'columnaValores' && k !== 'grupo1' && k !== 'grupo2');
            const groupKey = keys[0];
            if (!groupKey || !data[groupKey]) return '<p>No hay resultados</p>';
            const result = data[groupKey];
            const g1 = result.grupo1 || {};
            const g2 = result.grupo2 || {};
            const dCohen = (g1.media != null && g2.media != null && g1.varianza != null && g2.varianza != null && g1.n > 0 && g2.n > 0)
                ? ((g1.media - g2.media) / Math.sqrt(((g1.n - 1) * g1.varianza + (g2.n - 1) * g2.varianza) / (g1.n + g2.n - 2)))
                : null;
            const cohenLabel = dCohen != null
                ? (Math.abs(dCohen) >= 0.8 ? '✓ Grande' : Math.abs(dCohen) >= 0.5 ? '⚠ Medio' : '○ Pequeño')
                : '—';
            const se = (g1.varianza != null && g2.varianza != null && g1.n > 0 && g2.n > 0)
                ? Math.sqrt(g1.varianza / g1.n + g2.varianza / g2.n) : null;
            const icLower = (result.diferenciaMedias != null && se != null) ? (result.diferenciaMedias - 1.96 * se).toFixed(4) : '—';
            const icUpper = (result.diferenciaMedias != null && se != null) ? (result.diferenciaMedias + 1.96 * se).toFixed(4) : '—';
            const groupRows = (g1.n != null && g2.n != null) ? `
                <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                    <thead><tr style="background:var(--item-bg)">
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:left;color:var(--text-primary)">Grupo</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">n</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Media</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Varianza</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">DE</th>
                    </tr></thead>
                    <tbody>
                        <tr><td style="padding:4px 8px;border:1px solid var(--border)">Grupo 1</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${g1.n ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${g1.media?.toFixed(4) ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${g1.varianza?.toFixed(4) ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${Math.sqrt(g1.varianza || 0).toFixed(4)}</td></tr>
                        <tr><td style="padding:4px 8px;border:1px solid var(--border)">Grupo 2</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${g2.n ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${g2.media?.toFixed(4) ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${g2.varianza?.toFixed(4) ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${Math.sqrt(g2.varianza || 0).toFixed(4)}</td></tr>
                    </tbody>
                </table>` : '';
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${groupKey}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Estadístico t</span><span class="ar-kpi-sub-v">${result.estadisticoT?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Grados de libertad</span><span class="ar-kpi-sub-v">${result.gradosLibertad?.toFixed(2) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(result.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Diferencia medias</span><span class="ar-kpi-sub-v">${result.diferenciaMedias?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">IC 95% dif.</span><span class="ar-kpi-sub-v">[${icLower}, ${icUpper}]</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">d de Cohen</span><span class="ar-kpi-sub-v">${dCohen?.toFixed(4) ?? '—'} (${cohenLabel})</span></div>
                    </div>
                    <div class="ar-kpi-badge ${result.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${result.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    </div>
                    ${groupRows ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📊 Estadísticos por grupo</summary>${groupRows}</details>` : ''}
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(result.interpretacion || '')}</div></div></div>`;
        }
        // ANOVA One-Way
        if (statKey === 'ANOVA One-Way') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const gruposLabel = Array.isArray(data.etiquetasGrupos) ? data.etiquetasGrupos.join(', ') : (data.grupos != null ? data.grupos : 'Grupos');
            const etaSq = (data.SSB != null && data.SSW != null && (data.SSB + data.SSW) > 0)
                ? (data.SSB / (data.SSB + data.SSW)).toFixed(4) : '—';
            const etaSqLabel = etaSq !== '—' ? (parseFloat(etaSq) >= 0.14 ? '✓ Grande' : parseFloat(etaSq) >= 0.06 ? '⚠ Medio' : '○ Pequeño') : '—';
            const ssRows = (data.SSB != null) ? `
                <table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem">
                    <thead><tr style="background:var(--item-bg)">
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:left;color:var(--text-primary)">Fuente</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">SS</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">gl</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">MS</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">F</th>
                        <th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">p</th>
                    </tr></thead>
                    <tbody>
                        <tr><td style="padding:4px 8px;border:1px solid var(--border)">Entre grupos</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.SSB.toFixed(4)}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.dfEntre}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.MSB?.toFixed(4) ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right;font-weight:600">${data.estadisticoF?.toFixed(4) ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right;${data.significativo ? 'color:var(--text-danger);font-weight:600' : ''}">${fmtP(data.valorP)}</td></tr>
                        <tr><td style="padding:4px 8px;border:1px solid var(--border)">Dentro grupos</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.SSW.toFixed(4)}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.dfDentro}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.MSW?.toFixed(4) ?? '—'}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right"></td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right"></td></tr>
                        <tr style="background:var(--item-bg)"><td style="padding:4px 8px;border:1px solid var(--border);font-weight:600">Total</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right;font-weight:600">${(data.SSB + data.SSW).toFixed(4)}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${data.dfEntre + data.dfDentro}</td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right"></td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right"></td>
                            <td style="padding:4px 8px;border:1px solid var(--border);text-align:right"></td></tr>
                    </tbody>
                </table>` : '';
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${gruposLabel}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Estadístico F</span><span class="ar-kpi-sub-v">${data.estadisticoF?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(data.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">η² (Eta-cuadrado)</span><span class="ar-kpi-sub-v">${etaSq} (${etaSqLabel})</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Grupos</span><span class="ar-kpi-sub-v">${(data.etiquetasGrupos || []).length || data.grupos || '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Total obs.</span><span class="ar-kpi-sub-v">${data.totalObservaciones ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">df entre</span><span class="ar-kpi-sub-v">${data.dfEntre ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">df dentro</span><span class="ar-kpi-sub-v">${data.dfDentro ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    </div>
                    ${ssRows ? `<details open style="margin-top:8px"><summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📋 Tabla ANOVA</summary>${ssRows}</details>` : ''}
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Chi-Cuadrado
        if (statKey === 'Chi-Cuadrado') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${data.columna1 || ''} vs ${data.columna2 || ''}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Estadístico χ²</span><span class="ar-kpi-sub-v">${data.estadisticoChi2?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(data.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Grados de libertad</span><span class="ar-kpi-sub-v">${data.gradosLibertad ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">N</span><span class="ar-kpi-sub-v">${data.N ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significativo ? '✗ Asociación significativa' : '✓ Independientes'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // ANOVA Two-Way
        if (statKey === 'ANOVA Two-Way') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const f1Val = data.factor1 && typeof data.factor1 === 'object' ? data.factor1.F : '—';
            const p1Val = data.factor1 && typeof data.factor1 === 'object' ? data.factor1.p : '—';
            const f2Val = data.factor2 && typeof data.factor2 === 'object' ? data.factor2.F : '—';
            const p2Val = data.factor2 && typeof data.factor2 === 'object' ? data.factor2.p : '—';
            const fABVal = data.interaccion && typeof data.interaccion === 'object' ? data.interaccion.F : '—';
            const pABVal = data.interaccion && typeof data.interaccion === 'object' ? data.interaccion.p : '—';
            const nomF1 = data.factor1Nombre || 'Factor 1';
            const nomF2 = data.factor2Nombre || 'Factor 2';
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(nomF1)} + ${escapeHtml(nomF2)}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">F ${escapeHtml(nomF1)}</span><span class="ar-kpi-sub-v">${typeof f1Val === 'number' ? f1Val.toFixed(4) : f1Val}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p ${escapeHtml(nomF1)}</span><span class="ar-kpi-sub-v">${typeof p1Val === 'number' ? p1Val.toFixed(4) : p1Val}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">F ${escapeHtml(nomF2)}</span><span class="ar-kpi-sub-v">${typeof f2Val === 'number' ? f2Val.toFixed(4) : f2Val}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p ${escapeHtml(nomF2)}</span><span class="ar-kpi-sub-v">${typeof p2Val === 'number' ? p2Val.toFixed(4) : p2Val}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">F Interacción</span><span class="ar-kpi-sub-v">${typeof fABVal === 'number' ? fABVal.toFixed(4) : fABVal}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p Interacción</span><span class="ar-kpi-sub-v">${typeof pABVal === 'number' ? pABVal.toFixed(4) : pABVal}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Residual SS</span><span class="ar-kpi-sub-v">${data.residual?.SS?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Test de Normalidad (Jarque-Bera)
        if (statKey === 'Test de Normalidad') {
            return Object.entries(data).filter(([k]) => k !== 'error').map(([col, result]) => `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">JB</span><span class="ar-kpi-sub-v">${result.estadisticoJB?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(result.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Asimetría</span><span class="ar-kpi-sub-v">${result.asimetria?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Curtosis</span><span class="ar-kpi-sub-v">${result.curtosis?.toFixed(4) ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${result.esNormal ? 'ar-badge-ok' : 'ar-badge-danger'}">${result.esNormal ? '✓ Distribución normal' : '✗ No normal'}</div>
                    </div>`).join('');
        }
        // T-Test una muestra
        if (statKey === 'T-Test (una muestra)') {
            return Object.entries(data).filter(([k]) => k !== 'error').map(([col, result]) => `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">t</span><span class="ar-kpi-sub-v">${result.estadisticoT?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(result.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Media</span><span class="ar-kpi-sub-v">${result.media?.toFixed(4) ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${result.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${result.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    </div>`).join('');
        }
        // LOD / LOQ / LQC / MDL individuales
        if (statKey === 'LOD (Límite de Detección)' || statKey === 'LOQ (Límite de Cuantificación)' ||
            statKey === 'LQC (Límite de Control de Calidad)' || statKey === 'MDL (Mínimo Detectable)') {
            const labels = {
                'LOD (Límite de Detección)': 'LOD',
                'LOQ (Límite de Cuantificación)': 'LOQ',
                'LQC (Límite de Control de Calidad)': 'LQC',
                'MDL (Mínimo Detectable)': 'MDL'
            };
            const label = labels[statKey];
            return Object.entries(data).filter(([k]) => k !== 'error').map(([col, result]) => {
                if (result.error) return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div><p class="ar-error">${escapeHtml(result.error)}</p></div>`;
                return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📐 ${escapeHtml(col)}</div>
                        <div class="ar-kpi-sub-grid">
                            <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">${label}</span><span class="ar-kpi-sub-v">${result.valor?.toFixed(4) ?? '—'}</span></div>
                            <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">σ</span><span class="ar-kpi-sub-v">${result.sigma?.toFixed(4) ?? '—'}</span></div>
                            <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Media blancos</span><span class="ar-kpi-sub-v">${result.mediaBlancos?.toFixed(4) ?? '—'}</span></div>
                            <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${result.n ?? '—'}</span></div>
                        </div>
                        <div class="ar-formula" style="margin-top:8px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(result.interpretacion || '')}</div></div></div>
                        </div>`;
            }).join('');
        }
        // LOD / LOQ / LQC / MDL por Curva de Calibración
        if (statKey === 'LOD (Curva de Calibración)' || statKey === 'LOQ (Curva de Calibración)' ||
            statKey === 'LQC (Curva de Calibración)' || statKey === 'MDL (Curva de Calibración)') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const calibLabels = {
                'LOD (Curva de Calibración)': 'LOD',
                'LOQ (Curva de Calibración)': 'LOQ',
                'LQC (Curva de Calibración)': 'LQC',
                'MDL (Curva de Calibración)': 'MDL'
            };
            const calibLabel = calibLabels[statKey];
            const r2Class = data.r2 >= 0.999 ? 'ar-badge-ok' : data.r2 >= 0.99 ? 'ar-badge-warn' : 'ar-badge-danger';
            const r2Text = data.r2 >= 0.999 ? '✓ Excelente (R² ≥ 0.999)' : data.r2 >= 0.99 ? '⚠ Aceptable (R² ≥ 0.99)' : '✗ Bajo (R² < 0.99)';
            const rr = data.resumenResiduos;
            const resRows = (data.residuos || []).map(function(r, i) {
                return '<tr><td style="padding:4px 8px;border:1px solid var(--border);text-align:right">' + (i + 1) + '</td>' +
                    '<td style="padding:4px 8px;border:1px solid var(--border);text-align:right">' + (data.predicciones?.[i]?.toFixed(6) ?? '—') + '</td>' +
                    '<td style="padding:4px 8px;border:1px solid var(--border);text-align:right">' + r.toFixed(6) + '</td></tr>';
            }).join('');
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📈 Curva: ${escapeHtml(data.columnaX || 'X')} → ${escapeHtml(data.columnaY || 'Y')}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">${calibLabel}</span><span class="ar-kpi-sub-v">${data.valor?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Pendiente (m)</span><span class="ar-kpi-sub-v">${data.pendiente?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Intercepto (b)</span><span class="ar-kpi-sub-v">${data.intercepto?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">S_res (σ residual)</span><span class="ar-kpi-sub-v">${data.sigmaResidual?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R²</span><span class="ar-kpi-sub-v">${data.r2?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n (pares)</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${r2Class}">${r2Text}</div>
                    <div class="ar-formula" style="margin-top:8px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>
                    ${rr ? '<details style="margin-top:8px"><summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📉 Resumen de residuos</summary><table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem"><thead><tr style="background:var(--item-bg)"><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Mín</th><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Q1</th><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Mediana</th><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Q3</th><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Máx</th><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">SSE</th></tr></thead><tbody><tr><td style="padding:4px 8px;border:1px solid var(--border);text-align:right">' + rr.min + '</td><td style="padding:4px 8px;border:1px solid var(--border);text-align:right">' + rr.q1 + '</td><td style="padding:4px 8px;border:1px solid var(--border);text-align:right">' + rr.mediana + '</td><td style="padding:4px 8px;border:1px solid var(--border);text-align:right">' + rr.q3 + '</td><td style="padding:4px 8px;border:1px solid var(--border);text-align:right">' + rr.max + '</td><td style="padding:4px 8px;border:1px solid var(--border);text-align:right;font-weight:bold">' + rr.sse + '</td></tr></tbody></table><div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px;text-align:right">Residuo total (SSE) = ' + rr.sse + '</div></details>' : ''}
                    ${data.residuos?.length ? '<details style="margin-top:8px"><summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📋 Ver residuales por observación</summary><table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem"><thead><tr style="background:var(--item-bg)"><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">#</th><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Predicho</th><th style="padding:4px 8px;border:1px solid var(--border);text-align:right;color:var(--text-primary)">Residual</th></tr></thead><tbody>' + resRows + '</tbody></table></details>' : ''}
                    </div>`;
        }
        // Límites de Cuantificación
        if (statKey === 'Límites de Cuantificación') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const cpkClass = data.cpk === 'N/A' ? 'ar-badge-info' : (data.cpk >= 1.33 ? 'ar-badge-ok' : (data.cpk >= 1.0 ? 'ar-badge-warn' : 'ar-badge-danger'));
            const cpkText = data.cpk === 'N/A' ? 'N/A' : (data.cpk >= 1.33 ? '✓ Capable (Cpk ≥ 1.33)' : (data.cpk >= 1.0 ? '⚠️ Marginal (1.0 ≤ Cpk < 1.33)' : '✗ Not Capable (Cpk < 1.0)'));
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📐 ${data.columna} — ${data.norma}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">LSL</span><span class="ar-kpi-sub-v">${data.lsl}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">USL</span><span class="ar-kpi-sub-v">${data.usl}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">N total</span><span class="ar-kpi-sub-v">${data.n}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Media</span><span class="ar-kpi-sub-v">${data.media}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">DE</span><span class="ar-kpi-sub-v">${data.std}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Mínimo</span><span class="ar-kpi-sub-v">${data.min}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Máximo</span><span class="ar-kpi-sub-v">${data.max}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Dentro límites</span><span class="ar-kpi-sub-v">${data.dentro} (${data.porcentajeDentro}%)</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">OOS</span><span class="ar-kpi-sub-v">${data.fuera} (${data.porcentajeFuera}%)</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Cp</span><span class="ar-kpi-sub-v">${data.cp}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Cpk</span><span class="ar-kpi-sub-v">${data.cpk}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${cpkClass}">${cpkText}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">Cp = (USL - LSL) / (6 × σ) &nbsp;&nbsp;|&nbsp;&nbsp; Cpk = min((USL - μ) / (3 × σ), (μ - LSL) / (3 × σ))</div><div class="ar-formula-desc" style="margin-top:8px;">Fuera superior: ${data.fueraSuperior} | Fuera inferior: ${data.fueraInferior}</div></div></div>`;
        }
        // Correlación Pearson
        if (statKey === 'Correlación Pearson') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📊 ${data.columnaX || 'X'} vs ${data.columnaY || 'Y'}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Coeficiente r</span><span class="ar-kpi-sub-v">${data.r ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R²</span><span class="ar-kpi-sub-v">${data.r2 ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">t</span><span class="ar-kpi-sub-v">${data.t?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">gl</span><span class="ar-kpi-sub-v">${data.df ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${data.pValue?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">IC 95%</span><span class="ar-kpi-sub-v">[${data.ic95Lower ?? '—'}, ${data.ic95Upper ?? '—'}]</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significante ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significante ? '★ Significativo' : '✓ No significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">${data.formula || 'r = cov(X,Y) / (σx × σy)'}</div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Correlación Spearman
        if (statKey === 'Correlación Spearman') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📊 ${data.columnaX || 'X'} vs ${data.columnaY || 'Y'}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Coeficiente ρ</span><span class="ar-kpi-sub-v">${data.rho ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">ρ²</span><span class="ar-kpi-sub-v">${data.rho2 ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${data.pValue?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significante ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significante ? '★ Significativo' : '✓ No significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">${data.formula || 'ρ = correlación de Pearson sobre rangos'}</div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Test de Shapiro-Wilk
        if (statKey === 'Test de Shapiro-Wilk') {
            return Object.entries(data).filter(([k]) => k !== 'error').map(([col, result]) => `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">W</span><span class="ar-kpi-sub-v">${result.estadisticoW?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(result.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${result.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${result.esNormal ? 'ar-badge-ok' : 'ar-badge-danger'}">${result.esNormal ? '✓ Distribución normal' : '✗ No normal'}</div>
                    </div>`).join('');
        }
        // Test de Kolmogorov-Smirnov
        if (statKey === 'Test de Kolmogorov-Smirnov') {
            return Object.entries(data).filter(([k]) => k !== 'error').map(([col, result]) => `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">D</span><span class="ar-kpi-sub-v">${result.estadisticoD?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(result.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${result.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${result.esNormal ? 'ar-badge-ok' : 'ar-badge-danger'}">${result.esNormal ? '✓ Distribución normal' : '✗ No normal'}</div>
                    </div>`).join('');
        }
        // Test de Anderson-Darling
        if (statKey === 'Test de Anderson-Darling') {
            return Object.entries(data).filter(([k]) => k !== 'error').map(([col, result]) => `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">A²</span><span class="ar-kpi-sub-v">${result.estadisticoA2?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">A² corr.</span><span class="ar-kpi-sub-v">${result.estadisticoA2_corregido?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(result.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${result.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${result.esNormal ? 'ar-badge-ok' : 'ar-badge-danger'}">${result.esNormal ? '✓ Distribución normal' : '✗ No normal'}</div>
                    </div>`).join('');
        }
        // Test de D'Agostino-Pearson
        if (statKey === "Test de D'Agostino-Pearson") {
            return Object.entries(data).filter(([k]) => k !== 'error').map(([col, result]) => `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">${escapeHtml(col)}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">K²</span><span class="ar-kpi-sub-v">${result.estadisticoK2?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Z skew</span><span class="ar-kpi-sub-v">${result.Z_asimetria?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Z kurt</span><span class="ar-kpi-sub-v">${result.Z_curtosis?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(result.valorP)}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${result.esNormal ? 'ar-badge-ok' : 'ar-badge-danger'}">${result.esNormal ? '✓ Distribución normal' : '✗ No normal'}</div>
                    </div>`).join('');
        }
        // Diagrama de Pareto
        if (statKey === 'Diagrama de Pareto') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const filasPareto = (data.datosCompletos || []).map(d => `<tr>
                <td style="padding:4px 8px;border-bottom:1px solid var(--border)">${escapeHtml(d.categoria)}</td>
                <td style="padding:4px 8px;border-bottom:1px solid var(--border);text-align:right">${d.conteo}</td>
                <td style="padding:4px 8px;border-bottom:1px solid var(--border);text-align:right">${d.porcentaje}%</td>
                <td style="padding:4px 8px;border-bottom:1px solid var(--border);text-align:right">${d.acumulado}%</td>
            </tr>`).join('');
            return `<div class="ar-kpi-card ar-kpi-multi">
                <div class="ar-kpi-col-label">📊 Diagrama de Pareto — 80/20</div>
                <div class="ar-kpi-sub-grid">
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Vitales</span><span class="ar-kpi-sub-v">${data.vitales ?? '—'}</span></div>
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Triviales</span><span class="ar-kpi-sub-v">${data.triviales ?? '—'}</span></div>
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Acumulado 80%</span><span class="ar-kpi-sub-v">${data.pareto80 ?? '—'}%</span></div>
                    <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Total</span><span class="ar-kpi-sub-v">${data.total ?? '—'}</span></div>
                </div>
                <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:10px">
                    <thead><tr>
                        <th style="text-align:left;padding:4px 8px">Categoría</th>
                        <th style="text-align:right;padding:4px 8px">Conteo</th>
                        <th style="text-align:right;padding:4px 8px">%</th>
                        <th style="text-align:right;padding:4px 8px">Acum.</th>
                    </tr></thead>
                    <tbody>${filasPareto}</tbody>
                </table>
                <div class="ar-formula" style="margin-top:10px"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.vitales + ' categorías concentran el ' + data.pareto80 + '% de los efectos.')}</div></div></div>
            </div>`;
        }
        // Covarianza
        if (statKey === 'Covarianza') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const covVal = data.covarianza;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📐 ${data.columnaX || 'X'} vs ${data.columnaY || 'Y'}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Covarianza</span><span class="ar-kpi-sub-v">${typeof covVal === 'number' ? covVal.toFixed(4) : '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">Cov(X,Y) = Σ(xi−x̄)(yi−ȳ) / (n−1)</div><div class="ar-formula-desc">${covVal > 0 ? 'Covarianza positiva: X e Y tienden a moverse juntas' : covVal < 0 ? 'Covarianza negativa: X e Y tienden a moverse en direcciones opuestas' : 'Covarianza cero: sin relación lineal'}</div></div></div>`;
        }
        // Correlación Kendall Tau
        if (statKey === 'Correlación Kendall Tau') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📊 ${data.columnaX || 'X'} vs ${data.columnaY || 'Y'}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Tau (τ)</span><span class="ar-kpi-sub-v">${data.tau ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Concordantes</span><span class="ar-kpi-sub-v">${data.concordantes ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Discordantes</span><span class="ar-kpi-sub-v">${data.discordantes ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${data.pValue?.toFixed(6) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significante ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significante ? '★ Significativo' : '✓ No significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">${data.formula || 'τ = (C − D) / √[(n₀−n₁)(n₀−n₂)]'}</div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // RMSE
        if (statKey === 'RMSE') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📏 ${data.columnaObservada || 'Obs'} vs ${data.columnaPredicha || 'Pred'}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">RMSE</span><span class="ar-kpi-sub-v">${data.rmse?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">RMSE = √[Σ(obs−pred)²/n]</div><div class="ar-formula-desc">Menor RMSE = mejor ajuste. RMSE=0 indica ajuste perfecto.</div></div></div>`;
        }
        // MAE
        if (statKey === 'MAE') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📏 ${data.columnaObservada || 'Obs'} vs ${data.columnaPredicha || 'Pred'}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">MAE</span><span class="ar-kpi-sub-v">${data.mae?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">MAE = Σ|obs−pred|/n</div><div class="ar-formula-desc">Menor MAE = mejor ajuste. Más robusto a outliers que RMSE.</div></div></div>`;
        }
        // R²
        if (statKey === 'R² (Coef. Determinación)') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const r2 = data.r2;
            const r2Class = r2 >= 0.9 ? 'ar-badge-ok' : r2 >= 0.7 ? 'ar-badge-warn' : 'ar-badge-danger';
            const r2Text = r2 >= 0.9 ? '✓ Excelente ajuste' : r2 >= 0.7 ? '⚠ Ajuste moderado' : '✗ Ajuste pobre';
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📊 ${data.columnaObservada || 'Obs'} vs ${data.columnaPredicha || 'Pred'}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R²</span><span class="ar-kpi-sub-v">${r2?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${r2Class}">${r2Text}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">📐</span><div><div class="ar-formula-eq">R² = 1 − SSres/SStot</div><div class="ar-formula-desc">Proporción de la varianza explicada por el modelo.</div></div></div>`;
        }
        // Mann-Whitney U
        if (statKey === 'Mann-Whitney U') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">⚖️ ${data.columnaAgrupacion || ''} → ${data.columnaValores || ''}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">U</span><span class="ar-kpi-sub-v">${data.U ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">z</span><span class="ar-kpi-sub-v">${data.z ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(data.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Efecto (r)</span><span class="ar-kpi-sub-v">${data.tamanoEfecto ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Grupos</span><span class="ar-kpi-sub-v">${(data.grupos || []).join(' vs ')}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Kruskal-Wallis
        if (statKey === 'Kruskal-Wallis') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📊 ${data.columnaAgrupacion || ''} → ${data.columnaValores || ''}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">H</span><span class="ar-kpi-sub-v">${data.H ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(data.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">df</span><span class="ar-kpi-sub-v">${data.df ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Grupos</span><span class="ar-kpi-sub-v">${(data.etiquetasGrupos || []).length || data.grupos?.length || '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Total obs.</span><span class="ar-kpi-sub-v">${data.totalObservaciones ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Wilcoxon
        if (statKey === 'Wilcoxon') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">⚖️ ${data.columna1 || ''} vs ${data.columna2 || ''} (muestras pareadas)</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">W</span><span class="ar-kpi-sub-v">${data.W ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">W⁺</span><span class="ar-kpi-sub-v">${data.Wpositivo ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">W⁻</span><span class="ar-kpi-sub-v">${data.Wnegativo ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">z</span><span class="ar-kpi-sub-v">${data.z?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(data.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Friedman
        if (statKey === 'Friedman') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const tratamientosInfo = (data.sumasRangos || []).map(t => `T${t.tratamiento}: ${t.suma.toFixed(2)}`).join(', ');
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📊 Friedman: ${data.tratamientos} tratamientos, ${data.bloques} bloques</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">χ²_r</span><span class="ar-kpi-sub-v">${data.ChiSq ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">df</span><span class="ar-kpi-sub-v">${data.df ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(data.valorP)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Tratamientos</span><span class="ar-kpi-sub-v">${data.tratamientos ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Bloques</span><span class="ar-kpi-sub-v">${data.bloques ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    <div style="margin-top:8px;font-size:0.75rem;color:var(--text-faint);">Rangos: ${tratamientosInfo}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Test de Signos
        if (statKey === 'Test de Signos') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">✚ ${data.columna1 || ''} vs ${data.columna2 || ''} (muestras pareadas)</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">(+)</span><span class="ar-kpi-sub-v">${data.positivos ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">(−)</span><span class="ar-kpi-sub-v">${data.negativos ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">(0)</span><span class="ar-kpi-sub-v">${data.ceros ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">k</span><span class="ar-kpi-sub-v">${data.k ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">z</span><span class="ar-kpi-sub-v">${data.z?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Valor p</span><span class="ar-kpi-sub-v">${fmtP(data.valorP)}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // Bootstrap
        if (statKey === 'Bootstrap') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🔄 ${data.columna || ''}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Estimador</span><span class="ar-kpi-sub-v">${data.estimador ?? 'media'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Estimación</span><span class="ar-kpi-sub-v">${data.estimacion?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">SE Bootstrap</span><span class="ar-kpi-sub-v">${data.se_bootstrap?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Sesgo</span><span class="ar-kpi-sub-v">${data.sesgo?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">B (remuestreos)</span><span class="ar-kpi-sub-v">${data.B ?? '—'}</span></div>
                    </div>
                    </div>
                    <div class="ar-kpi-card ar-kpi-multi" style="margin-top:8px;"><div class="ar-kpi-col-label">📊 Intervalo de Confianza ${((data.ic?.nivel ?? 0.95) * 100)}%</div>
                    <div class="ar-kpi-sub-grid"><div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Inferior</span><span class="ar-kpi-sub-v">${data.ic?.inferior?.toFixed(4) ?? '—'}</span></div><div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Superior</span><span class="ar-kpi-sub-v">${data.ic?.superior?.toFixed(4) ?? '—'}</span></div></div>
                    </div>
                    <div class="ar-kpi-card ar-kpi-multi" style="margin-top:8px;"><div class="ar-kpi-col-label">📦 Distribución Bootstrap</div>
                    <div class="ar-kpi-sub-grid"><div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Mín</span><span class="ar-kpi-sub-v">${data.distribucion?.min?.toFixed(4) ?? '—'}</span></div><div class="ar-kpi-sub"><span class="ar-kpi-sub-k">P25</span><span class="ar-kpi-sub-v">${data.distribucion?.p25?.toFixed(4) ?? '—'}</span></div><div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Mediana</span><span class="ar-kpi-sub-v">${data.distribucion?.mediana?.toFixed(4) ?? '—'}</span></div><div class="ar-kpi-sub"><span class="ar-kpi-sub-k">P75</span><span class="ar-kpi-sub-v">${data.distribucion?.p75?.toFixed(4) ?? '—'}</span></div><div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Máx</span><span class="ar-kpi-sub-v">${data.distribucion?.max?.toFixed(4) ?? '—'}</span></div></div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div>`;
        }
        // TOST (Equivalencia)
        if (statKey === 'Test TOST (Equivalencia)') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🔄 ${data.columnaX || 'X'} vs ${data.columnaY || 'Y'} (Δ=${data.delta})</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">t inferior</span><span class="ar-kpi-sub-v">${data.tInferior?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">t superior</span><span class="ar-kpi-sub-v">${data.tSuperior?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p TOST</span><span class="ar-kpi-sub-v">${data.pTOST?.toFixed(4) ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">IC 90%</span><span class="ar-kpi-sub-v">[${data.ic90?.inferior?.toFixed(4) ?? '—'}, ${data.ic90?.superior?.toFixed(4) ?? '—'}]</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Diferencia</span><span class="ar-kpi-sub-v">${data.diferencia?.toFixed(4) ?? '—'}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.esEquivalente ? 'ar-badge-ok' : 'ar-badge-danger'}">${data.esEquivalente ? '✓ Equivalente' : '✗ No equivalente'}</div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div></div>`;
        }
        // Cluster K-Medias
        if (statKey === 'Análisis de Cluster') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🧩 K-Medias (k=${data.k})</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Clusters</span><span class="ar-kpi-sub-v">${data.k}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Inercia</span><span class="ar-kpi-sub-v">${data.inertia}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Silhouette</span><span class="ar-kpi-sub-v">${data.silhouette}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Tamaños</span><span class="ar-kpi-sub-v">${data.clusterSizes?.join(', ') || '—'}</span></div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div></div>`;
        }
        // Análisis Discriminante (LDA)
        if (statKey === 'Análisis Discriminante') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🎯 Análisis Discriminante</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Funciones</span><span class="ar-kpi-sub-v">${data.funcionesDiscriminantes}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Λ de Wilks</span><span class="ar-kpi-sub-v">${data.lambda}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">χ²</span><span class="ar-kpi-sub-v">${data.chi2}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p</span><span class="ar-kpi-sub-v">${data.p}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Accuracy</span><span class="ar-kpi-sub-v">${((data.accuracy||0)*100).toFixed(1)}%</span></div>
                    </div>
                    <div class="ar-kpi-badge ${(data.significativo !== undefined ? data.significativo : data.p < 0.05) ? 'ar-badge-danger' : 'ar-badge-ok'}">${(data.significativo !== undefined ? data.significativo : data.p < 0.05) ? '✗ Significativo' : '✓ No significativo'}</div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div></div>`;
        }
        // MANOVA
        if (statKey === 'M-ANOVA') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📊 MANOVA</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Λ de Wilks</span><span class="ar-kpi-sub-v">${data.lambda}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">F aproximado</span><span class="ar-kpi-sub-v">${data.F}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">gl</span><span class="ar-kpi-sub-v">${data.gl1}, ${data.gl2}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p</span><span class="ar-kpi-sub-v">${data.p}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">η²p</span><span class="ar-kpi-sub-v">${data.etaCuadradoP}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Pillai</span><span class="ar-kpi-sub-v">${data.pillai}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.significativo ? '✗ Significativo' : '✓ No significativo'}</div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div></div>`;
        }
        // Series Temporales
        if (statKey === 'Series Temporales') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📈 ${data.columna || ''} (periodo=${data.period})</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Periodo</span><span class="ar-kpi-sub-v">${data.period}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Ljung-Box Q</span><span class="ar-kpi-sub-v">${data.lbQ}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p (LB)</span><span class="ar-kpi-sub-v">${data.lbP}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Pronóstico</span><span class="ar-kpi-sub-v">${data.pronostico?.slice(0,3).map(p => `${p.paso}:${p.valor}`).join(', ') || '—'}</span></div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div></div>`;
        }
        // Análisis de Supervivencia
        if (statKey === 'Análisis de Supervivencia') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const curvasInfo = data.curvas?.map(c => `${c.grupo}: n=${c.n}, mediana=${c.mediana || '—'}`).join(' | ');
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">⏱️ Supervivencia</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Curvas</span><span class="ar-kpi-sub-v">${curvasInfo || '—'}</span></div>
                        ${data.logRank ? `<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Log-rank χ²</span><span class="ar-kpi-sub-v">${data.logRank.chi2}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p (log-rank)</span><span class="ar-kpi-sub-v">${data.logRank.p}</span></div>` : ''}
                    </div>
                    ${data.logRank ? `<div class="ar-kpi-badge ${data.logRank.significativo ? 'ar-badge-danger' : 'ar-badge-ok'}">${data.logRank.significativo ? '✗ Diferencias significativas' : '✓ Sin diferencias'}</div>` : ''}
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div></div>`;
        }
        // Modelos Mixtos
        if (statKey === 'Modelos Mixtos') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🔀 Modelos Mixtos</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">ICC</span><span class="ar-kpi-sub-v">${data.icc}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">AIC</span><span class="ar-kpi-sub-v">${data.aic}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">BIC</span><span class="ar-kpi-sub-v">${data.bic}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">LogLik</span><span class="ar-kpi-sub-v">${data.logLik}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n grupos</span><span class="ar-kpi-sub-v">${data.nGrupos}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n total</span><span class="ar-kpi-sub-v">${data.n}</span></div>
                    </div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div></div>`;
        }
        // Análisis Bayesiano
        if (statKey === 'Análisis Bayesiano') {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">🎲 ${data.columna || ''}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Media posterior</span><span class="ar-kpi-sub-v">${data.media_posterior}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">IC 95% credible</span><span class="ar-kpi-sub-v">[${data.ic95_credible?.inferior}, ${data.ic95_credible?.superior}]</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">BF₁₀</span><span class="ar-kpi-sub-v">${data.factorBayes}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Media muestral</span><span class="ar-kpi-sub-v">${data.mediaMuestral}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${data.n}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">R̂ (MCMC)</span><span class="ar-kpi-sub-v">${data.mcmc?.rHat}</span></div>
                    </div>
                    <div class="ar-kpi-badge ${data.factorBayes > 3 ? 'ar-badge-ok' : 'ar-badge-info'}">${data.factorBayes > 3 ? '★ Evidencia sustancial' : '○ Evidencia débil'}</div>
                    <div class="ar-formula" style="margin-top:12px;"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion || '')}</div></div></div></div>`;
        }
        // Ajuste de Distribución (MLE)
        if (statKey === 'Ajuste de Distribución (MLE)') {
            const entriesA = Object.entries(data || {}).filter(([k]) => k !== 'error');
            if (!entriesA.length) return `<p class="ar-error">${escapeHtml((data && data.error) || 'Sin resultados')}</p>`;
            const celdasA = [];
            entriesA.forEach(([col, r]) => {
                if (r && Array.isArray(r.distribuciones)) r.distribuciones.forEach(x => celdasA.push({ col, r: x }));
                else celdasA.push({ col, r });
            });
            const fmtANum = (v) => (v == null || !isFinite(v)) ? '—' : Number(v).toFixed(4);
            const cardsA = celdasA.map(({ col, r }) => {
                if (!r || r.error) return `<div class="ar-kpi-card ar-kpi-multi" style="min-width:0"><div class="ar-kpi-col-label">📐 ${escapeHtml(col)}</div><p class="ar-error">${escapeHtml((r && r.error) || 'Sin resultado')}</p></div>`;
                const esDiscA = r.familia === 'discreta';
                const paramsRows = (r.parametros || []).map(p => `<tr><td style="padding:3px 8px;border-bottom:.5px solid var(--border)">${escapeHtml(p.parametro)}</td><td style="padding:3px 8px;border-bottom:.5px solid var(--border);text-align:right">${fmtANum(p.valor)}</td></tr>`).join('');
                const bondadHTML = esDiscA
                    ? `<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">χ²</span><span class="ar-kpi-sub-v">${fmtANum(r.estadisticoChi2)}</span></div>
                       <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">gl</span><span class="ar-kpi-sub-v">${r.glChi2 ?? '—'}</span></div>
                       <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p (χ²)</span><span class="ar-kpi-sub-v">${fmtP(r.valorPChi2)}</span></div>`
                    : `<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">KS D</span><span class="ar-kpi-sub-v">${fmtANum(r.estadisticoKS)}</span></div>
                       <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p (KS)</span><span class="ar-kpi-sub-v">${fmtP(r.valorPKS)}</span></div>
                       <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">AD A²</span><span class="ar-kpi-sub-v">${fmtANum(r.estadisticoAD)}</span></div>
                       <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">p (AD)</span><span class="ar-kpi-sub-v">${fmtP(r.valorPAD)}</span></div>`;
                return `<div class="ar-kpi-card ar-kpi-multi" style="min-width:0">
                    <div class="ar-kpi-col-label">📐 ${escapeHtml(col)} · ${escapeHtml(r.nombreDistribucion || r.distribucion || '')}</div>
                    <div class="ar-kpi-sub-grid">
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">Familia</span><span class="ar-kpi-sub-v">${escapeHtml(r.familia || '—')}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">n</span><span class="ar-kpi-sub-v">${r.n ?? '—'}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">logLik</span><span class="ar-kpi-sub-v">${fmtANum(r.logLik)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">AIC</span><span class="ar-kpi-sub-v">${fmtANum(r.aic)}</span></div>
                        <div class="ar-kpi-sub"><span class="ar-kpi-sub-k">BIC</span><span class="ar-kpi-sub-v">${fmtANum(r.bic)}</span></div>
                        ${bondadHTML}
                    </div>
                    ${paramsRows ? `<table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem"><thead><tr style="background:var(--item-bg)"><th style="padding:3px 8px;text-align:left">Parámetro MLE</th><th style="padding:3px 8px;text-align:right">Valor</th></tr></thead><tbody>${paramsRows}</tbody></table>` : ''}
                    ${r.grafico ? `<div class="ar-fit-chart" style="margin-top:10px;border-top:.5px solid var(--border);padding-top:8px">${r.grafico}</div>` : ''}
                    <div class="ar-kpi-badge ${r.ajusteAceptado ? 'ar-badge-ok' : 'ar-badge-danger'}">${r.ajusteAceptado ? '✓ Ajuste no rechazado' : '✗ Ajuste rechazado'}</div>
                    <div class="ar-formula" style="margin-top:8px"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(r.interpretacion || '')}${r.nota ? ' ' + escapeHtml(r.nota) : ''}</div></div></div>
                </div>`;
            }).join('');
            return `<div class="ar-fit-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;align-items:start">${cardsA}</div>`;
        }
        // Fallback genérico para tests de validaciones sin renderer propio.
        if (data && typeof data === 'object' && !Array.isArray(data)) {
            if (data.error) return `<p class="ar-error">${escapeHtml(data.error)}</p>`;
            const fmtG = (v) => {
                if (v === null || v === undefined) return '—';
                if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(4);
                if (typeof v === 'boolean') return v ? 'Sí' : 'No';
                return String(v);
            };
            const kv = [];
            const tablas = [];
            Object.entries(data).forEach(([k, v]) => {
                if (k === 'interpretacion' || k === 'prueba' || k === 'etiquetasGrupos' || k === 'columnas') return;
                if (v === null || v === undefined || typeof v !== 'object') {
                    kv.push([k, fmtG(v)]);
                } else if (Array.isArray(v)) {
                    if (v.length && typeof v[0] === 'object' && v[0] !== null) tablas.push([k, v]);
                    else if (v.length) kv.push([k, v.map(fmtG).join(', ')]);
                } else if (typeof v === 'object') {
                    kv.push([k, fmtG(v.valor !== undefined ? v.valor : '')]);
                }
            });
            const grid = kv.length ? `<div class="ar-kpi-sub-grid">${kv.map(([k, v]) => `<div class="ar-kpi-sub"><span class="ar-kpi-sub-k">${escapeHtml(k)}</span><span class="ar-kpi-sub-v">${escapeHtml(v)}</span></div>`).join('')}</div>` : '';
            const tblHtml = tablas.map(([k, rows]) => {
                const cols = Array.from(new Set(rows.flatMap(r => Object.keys(r))));
                const head = cols.map(c => `<th style="padding:4px 8px;border:1px solid var(--border);text-align:left">${escapeHtml(c)}</th>`).join('');
                const body = rows.map(r => `<tr>${cols.map(c => `<td style="padding:4px 8px;border:1px solid var(--border);text-align:right">${escapeHtml(fmtG(r[c]))}</td>`).join('')}</tr>`).join('');
                return `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:0.85rem;color:var(--text-muted)">📋 ${escapeHtml(k)} (${rows.length})</summary><div style="overflow-x:auto"><table style="width:100%;margin-top:8px;border-collapse:collapse;font-size:0.8rem"><thead><tr style="background:var(--item-bg)">${head}</tr></thead><tbody>${body}</tbody></table></div></details>`;
            }).join('');
            const badge = data.significativo === true ? '<div class="ar-kpi-badge ar-badge-danger">✗ Significativo</div>'
                : data.significativo === false ? '<div class="ar-kpi-badge ar-badge-ok">✓ No significativo</div>' : '';
            return `<div class="ar-kpi-card ar-kpi-multi"><div class="ar-kpi-col-label">📋 ${escapeHtml(data.prueba || statKey)}</div>${grid}${badge}${tblHtml}${data.interpretacion ? `<div class="ar-formula" style="margin-top:8px"><span class="ar-formula-icon">💬</span><div><div class="ar-formula-desc">${escapeHtml(data.interpretacion)}</div></div></div>` : ''}</div>`;
        }
        return '<p>Tipo de prueba no reconocido</p>';
    }

    // ============================================================
    // FIN DE FUNCIONES INTERNAS
    // ============================================================

    // ────────────────────────────────────────────────────────────────────────────
    // 1. KPIs GLOBALES (resumen rápido)
    // ────────────────────────────────────────────────────────────────────────────
    function buscarEfectoTamano(obj, depth) {
        if (!obj || typeof obj !== 'object' || depth > 2) return null;
        if (obj.efectoTamano) return obj.efectoTamano;
        for (const k of Object.keys(obj)) {
            const found = buscarEfectoTamano(obj[k], (depth || 0) + 1);
            if (found) return found;
        }
        return null;
    }
    function effectSizeHTML(statKey) {
        const ef = buscarEfectoTamano(analisisResultado.resultados[statKey], 0);
        if (!ef) return '';
        return `<div style="margin-top:8px;padding:8px 10px;border-left:3px solid var(--accent);background:var(--item-bg);font-size:11px;line-height:1.45">
            📏 <strong>Tamaño de efecto:</strong> ${escapeHtml(ef.metrica)} = <strong>${ef.valor}</strong>
            ${ef.formula ? `<div style="color:var(--text-faint);margin-top:2px">${escapeHtml(ef.formula)}</div>` : ''}
        </div>`;
    }

    function buscarAdvertencias(obj, depth) {
        if (!obj || typeof obj !== 'object' || depth > 2) return [];
        let out = Array.isArray(obj.advertencias) ? obj.advertencias.slice() : [];
        for (const k of Object.keys(obj)) {
            if (k === 'advertencias') continue;
            const found = buscarAdvertencias(obj[k], (depth || 0) + 1);
            if (found.length) out = out.concat(found);
        }
        return out;
    }
    function warningsHTML(statKey) {
        const list = buscarAdvertencias(analisisResultado.resultados[statKey], 0);
        const unique = [];
        list.forEach(a => { if (a && a.mensaje && !unique.some(x => x.mensaje === a.mensaje)) unique.push(a); });
        if (!unique.length) return '';
        return `<div style="margin-top:8px;padding:8px 10px;border-left:3px solid var(--warn);background:rgba(251,191,36,.08);font-size:11px;line-height:1.45">
            ⚠️ <strong>Advertencias:</strong>
            <ul style="margin:4px 0 0 16px;padding:0">${unique.map(a => `<li>${escapeHtml(a.mensaje)}</li>`).join('')}</ul>
        </div>`;
    }

    let html = `
    <div class="resultados-globales" style="background:transparent; border-radius:10px; padding:12px; margin-bottom:20px;">
        <div style="display:flex; gap:24px; flex-wrap:wrap; align-items:center;">
            <div><span style="color:var(--text-faint);">📊 Columnas numéricas</span><br><strong style="font-size:20px;color:var(--text-primary);">${cols.length}</strong></div>
            <div><span style="color:var(--text-faint);">📈 Estadísticos ejecutados</span><br><strong style="font-size:20px;color:var(--text-primary);">${statKeys.length}</strong></div>
            <div><span style="color:var(--text-faint);">🔬 Filas analizadas</span><br><strong style="font-size:20px;color:var(--text-primary);">${analisisResultado.totalFilas}</strong></div>
            <div><span style="color:var(--text-faint);">📦 Total de datos</span><br><strong style="font-size:20px;color:var(--text-primary);">${analisisResultado.totalDatos?.toLocaleString() || (analisisResultado.totalFilas * cols.length)}</strong></div>
        </div>
    </div>`;

    // Mostrar registros válidos por columna (excluye valores faltantes/nulos)
    if (analisisResultado.registrosPorColumna && Object.keys(analisisResultado.registrosPorColumna).length > 0) {
        html += `
    <div style="margin-bottom:20px;">
        <h4 style="color:var(--text-primary); font-size:12px; text-transform:uppercase; letter-spacing:1px; margin-bottom:8px;">📋 Registros válidos por columna</h4>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:8px; font-size:11px;">
        `;
        Object.entries(analisisResultado.registrosPorColumna).forEach(([col, count]) => {
            const total = analisisResultado.totalFilas;
            const pct = ((count / total) * 100).toFixed(1);
            html += `<div style="background:var(--item-bg); padding:8px; border-left:2px solid #c8a951; border-radius:3px;">
                <span style="color:var(--text-faint);">${col}</span><br>
                <strong style="color:var(--text-primary);">${count}</strong> / ${total} (${pct}%)
            </div>`;
        });
        html += `</div>
    </div>`;
    }

    // ────────────────────────────────────────────────────────────────────────────
    // 2. ACORDEÓN: un bloque por cada estadístico seleccionado
    // ────────────────────────────────────────────────────────────────────────────
    html += `<div class="analisis-acordeon">`;
    
    for (const key of statKeys) {
        const meta = STAT_META[key] || { 
            icono: '📊', 
            formula: '', 
            desc: '', 
            hipotesis: null, 
            supuestos: [], 
            efectoTamano: null,
            referencia: null
        };
        
        let badgeText = '';
        const data = analisisResultado.resultados[key];
        if (typeof data === 'object' && !Array.isArray(data)) {
            const numItems = Object.keys(data).length;
            badgeText = `${numItems} columna${numItems !== 1 ? 's' : ''}`;
        } else {
            badgeText = 'detalle';
        }
        
        html += `
        <div class="acordeon-item">
            <button class="acordeon-header" onclick="toggleAcordeon(this)">
                <span class="icono">${meta.icono}</span>
                <span class="titulo">${escapeHtml(key)}</span>
                <span class="badge">${badgeText}</span>
                <span class="flecha">▼</span>
            </button>
            <div class="acordeon-contenido">
                <!-- Tarjetas KPI del estadístico -->
                <div class="ar-kpis-grid">
                    ${kpiCards(key)}
                </div>
                ${effectSizeHTML(key)}
                ${warningsHTML(key)}
                <!-- Nota metodológica específica de este estadístico -->
                <div class="acordeon-nota-metodologica">
                    ${meta.formula ? `<div class="ar-formula-eq">🧮 ${meta.formula}</div>` : ''}
                    ${meta.desc ? `<div class="ar-formula-desc">${meta.desc}</div>` : ''}
                    ${meta.hipotesis ? `
                        <div class="ar-nota-hipotesis">
                            <strong>📌 Hipótesis:</strong>
                            <div>H₀: ${meta.hipotesis.h0}</div>
                            <div>H₁: ${meta.hipotesis.h1}</div>
                        </div>
                    ` : ''}
                    ${meta.supuestos && meta.supuestos.length ? `
                        <div class="ar-nota-supuestos">
                            <strong>📋 Supuestos:</strong>
                            <ul>${meta.supuestos.map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
                        </div>
                    ` : ''}
                    ${meta.efectoTamano ? `
                        <div class="ar-nota-efecto">
                            <strong>📏 Tamaño de efecto:</strong> ${meta.efectoTamano.metrica} 
                            <span class="ar-formula-eq">${meta.efectoTamano.formula}</span>
                        </div>
                    ` : ''}
                    ${meta.referencia ? `
                        <div class="ar-nota-referencia">
                            <strong>📚 Referencia:</strong> ${formatReferencia(meta.referencia)}
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>`;
    }
    
    html += `</div>`; // cierre .analisis-acordeon
    
    // ────────────────────────────────────────────────────────────────────────────
    // 3. SECCIÓN GENERAL FINAL (notas metodológicas globales, glosario)
    // ────────────────────────────────────────────────────────────────────────────
    html += `
    <div class="ar-notes-section" style="margin-top:24px; padding-top:16px; border-top:0.5px solid var(--border);">
        <div class="ar-notes-title">📚 Notas metodológicas generales</div>
        <div class="ar-notes-grid">
            <div class="ar-note-card">
                <div class="ar-note-header"><span class="ar-note-icon">🔍</span> <span>Interpretación de p‑valor</span></div>
                <div class="ar-note-desc">Un p‑valor < 0.05 indica evidencia estadística significativa en contra de la hipótesis nula (H₀). En los resultados se marca con <span class="ar-badge-danger" style="display:inline-block; padding:0 4px;">✗ Significativo</span>.</div>
            </div>
            <div class="ar-note-card">
                <div class="ar-note-header"><span class="ar-note-icon">⚙️</span> <span>Tests de normalidad</span></div>
                <div class="ar-note-desc">Se aplican Jarque‑Bera (n≥3), Shapiro‑Wilk (3≤n≤5000), Kolmogorov‑Smirnov (n≥5), Anderson‑Darling (n≥8) y D'Agostino‑Pearson (n≥8). El consenso se determina por mayoría.</div>
            </div>
            <div class="ar-note-card">
                <div class="ar-note-header"><span class="ar-note-icon">📐</span> <span>Estadísticos de dispersión</span></div>
                <div class="ar-note-desc">Si configuraste umbrales en <strong>Parámetros → Dispersión</strong>, se mostrarán semáforos 🟢/🟡/🔴 junto a los valores.</div>
            </div>
        </div>
        <div style="margin-top:12px; font-size:10px; color:var(--text-faint); text-align:center;">
            Reporte generado automáticamente por StatLab · ${(function(_d){var _m='Ene,Feb,Mar,Abr,May,Jun,Jul,Ago,Sep,Oct,Nov,Dic'.split(',');return ('0'+_d.getDate()).slice(-2)+'/'+_m[_d.getMonth()]+'/'+_d.getFullYear()+' '+_d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',hour12:true});})(new Date())}
        </div>
    </div>`;
    
    return html;
}
    
    // =======================================
    // API PÚBLICA
    // =======================================
    
    return {
        // Funciones individuales - Tendencia Central
        calcularMedia,
        calcularMediana,
        calcularModa,
        
        // Funciones individuales - Dispersión
        calcularVarianza,
        calcularDesviacionEstandar,
        calcularRango,
        calcularCoeficienteVariacion,
        calcularCovarianza,
        calcularRMSE,
        calcularMAE,
        calcularR2,
        
        // Funciones individuales - Percentiles
        calcularPercentil,
        calcularCuartiles,
        calcularIQR,
        
        // Funciones individuales - Forma
        calcularAsimetria,
        calcularCurtosis,
        
        // Funciones individuales - Errores e IC
        calcularErrorEstandar,
        calcularIntervalosConfianza,
        
// Funciones individuales - Outliers
        detectarOutliersIQR,
        detectarOutliersZScore,
        // Funciones de calidad
        calcularPareto,
        calcularLimitesCuantificacion,
        calcularLimitesCalibracion,
        
        
        // Funciones individuales - Pruebas de Hipótesis
        calcularTTestUnaMuestra,
        calcularTTestDosMuestras,
        calcularMannWhitneyU,
        calcularANOVA,
        calcularKruskalWallis,
        calcularANOVA2Factores,
        calcularChiCuadrado,
        calcularTestNormalidad,
        calcularShapiroWilk,
        calcularKolmogorovSmirnov,
        calcularAndersonDarling,
        calcularDAgostinoPearson,
        calcularAjusteDistribucion,
        // Funciones de calidad
        calcularPareto,
        // Funciones individuales - Correlación
        calcularCorrelacionPearson,
        calcularCorrelacionSpearman,
        calcularKendallTau,
        
        // Funciones de análisis
        analizarColumna,
        analizarTodasLasColumnas,
        ejecutarAnalisis,
        
        // Generación de reportes
        generarReporte,
        generarHTML,
        
        // Utilidades
        getNumericColumns,
        getPairedValues, // FIX-AUDIT: pareo por filas para análisis de dos+ columnas
        
        // ════════════════════════════════════════════════════════════════════════════════
        // FUNCIONES DE CALIDAD
        // ════════════════════════════════════════════════════════════════════════════════
        calcularPareto
    };
})();

// Exportar si se usan módulos
// export default EstadisticaDescriptiva;

// Exponer al ámbito global para uso en index.html
if (typeof window !== 'undefined') {
    window.EstadisticaDescriptiva = EstadisticaDescriptiva;
}

