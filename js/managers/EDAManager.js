/**
 * EDAManager.js - Exploratory Data Analysis Manager
 * StatAnalyzer Pro v2.2 — REFACTORIZADO CON STATSUTILS
 *
 * CAMBIOS PRINCIPALES (v2.2):
 *  REF-1: Eliminada duplicación de funciones estadísticas. Ahora delega
 *          en StatsUtils.js (módulo centralizado compartido).
 *  REF-2: getNumericColumns unificado con StatsUtils.getNumericColumns()
 *          manteniendo el umbral 30% específico de EDA.
 *  REF-3: Outliers usan StatsUtils con formato detallado consistente.
 *  REF-4: Correlación usa StatsUtils.calcularCorrelacionPearson().
 *
 * FIXES PREVIOS MANTENIDOS (v2.1):
 *  FIX-1  getNumericColumns corregido (índice original vs filtrado).
 *  FIX-2  missingCount solo cuenta celdas genuinamente vacías.
 *  FIX-3  XSS prevenido con escHtml() en nombres de columnas.
 *  FIX-4  renderDashboard reutiliza caché, no ejecuta EDA dos veces.
 *  FIX-5  Correlación con pares alineados por fila (getAlignedPairs).
 *  FIX-6  Test de normalidad renombrado a Jarque-Bera (no Shapiro-Wilk).
 *  FIX-7  ValuesCache construido una vez, reutilizado en todo el análisis.
 *  FIX-8  toggleSection actualiza ícono + max-height por JS.
 *  FIX-9  drawHeatmap usa MutationObserver en lugar de setTimeout.
 */

const EDAManager = (function () {
    'use strict';

    // ── Estado interno ────────────────────────────────────────────────────────
    let _edaResults = null;  // caché del último análisis ejecutado

    // ========================================
    // REF-1 : DELEGACIÓN A STATSUTILS
    // ========================================

    /**
     * Todas las funciones estadísticas genéricas se delegan a StatsUtils.
     * Esto elimina duplicación con EstadisticaDescriptiva.js y centraliza
     * la lógica estadística en un único módulo mantenible y testeable.
     *
     * Funciones delegadas:
     * - calcularMedia, calcularMediana, calcularDesviacionEstandar
     * - calcularPercentil, calcularAsimetria, calcularCurtosis
     * - calcularCorrelacionPearson
     * - detectarOutliersIQR, detectarOutliersZScore
     */

    const Stats = StatsUtils;

    // ========================================
    // FIX-1 / REF-2 : UTILIDADES BASE
    // ========================================

    /**
     * FIX-1 / REF-2: Usa StatsUtils.getNumericColumns con umbral 30%
     * específico para EDA (tolera datasets pequeños con algún nulo).
     * El umbral por defecto de StatsUtils es 80%, por eso se pasa options.
     */
    function getNumericColumns(data) {
        if (!data || !data.headers) return [];
        return Stats.getNumericColumns(data, {
            threshold: 0.3,
            excludeColumns: ['#', 'Row', 'row', 'INDEX', 'index', 'row_index', 'No.', 'N°']
        });
    }

    /**
     * FIX-7: caché de valores numéricos por columna.
     * Usa StatsUtils.getNumericValues internamente.
     */
    function buildValuesCache(data, numCols) {
        const cache = {};
        if (!data || !numCols) return cache;
        numCols.forEach(col => {
            cache[col] = Stats.getNumericValues(data, col);
        });
        return cache;
    }

    // ========================================
    // FIX-5 : CORRELACIÓN CON PARES ALINEADOS
    // ========================================

    /**
     * FIX-5: filtra las dos columnas juntas para que solo se incluyan
     * filas donde AMBAS tienen valor numérico válido.
     * Usa StatsUtils.calcularCorrelacionPearson para el cálculo.
     */
    function getAlignedPairs(data, col1, col2) {
        if (!data || !data.headers || !data.data) return { x: [], y: [] };
        const idx1 = data.headers.indexOf(col1);
        const idx2 = data.headers.indexOf(col2);
        if (idx1 === -1 || idx2 === -1) return { x: [], y: [] };
        const x = [], y = [];
        data.data.forEach(row => {
            const v1 = parseFloat(Array.isArray(row) ? row[idx1] : row[col1]);
            const v2 = parseFloat(Array.isArray(row) ? row[idx2] : row[col2]);
            if (!isNaN(v1) && isFinite(v1) && !isNaN(v2) && isFinite(v2)) {
                x.push(v1);
                y.push(v2);
            }
        });
        return { x, y };
    }

    // ========================================
    // FIX-6 : TEST DE NORMALIDAD (JARQUE-BERA)
    // ========================================

    /**
     * FIX-6: calcula Jarque-Bera usando StatsUtils para asimetría y curtosis.
     * Presentado honestamente como "JB" (no como W de Shapiro-Wilk).
     */
    function testNormalidadJB(values) {
        const n = values.length;
        if (n < 3) return { JB: 0, p: 1, esNormal: true, skew: 0, kurt: 0 };

        const skew = Stats.calcularAsimetria(values);
        const kurt = Stats.calcularCurtosis(values);

        // Estadístico Jarque-Bera: JB = (n/6) * (S² + K²/4)
        const jb = (n / 6) * (Math.pow(skew, 2) + Math.pow(kurt, 2) / 4);
        // Aproximación p-value con distribución chi-cuadrado(2 grados)
        const p = Math.exp(-jb / 2);

        return {
            JB:       parseFloat(jb.toFixed(4)),
            p:        parseFloat(Math.min(1, Math.max(0, p)).toFixed(4)),
            esNormal: p > 0.05,
            skew:     parseFloat(skew.toFixed(4)),
            kurt:     parseFloat(kurt.toFixed(4))
        };
    }

    // ========================================
    // FIX-2 / FIX-3 / FIX-7 : ANÁLISIS PRINCIPAL
    // ========================================

    function ejecutarEDA(data) {
        if (!data || !data.headers || !data.data || data.data.length === 0) {
            return { error: 'No hay datos disponibles para analizar.' };
        }

        const numericCols     = getNumericColumns(data);
        if (numericCols.length === 0) {
            return { error: 'No se encontraron columnas numéricas con suficientes datos válidos. Verifique que las columnas contengan números.' };
        }

        const valCache        = buildValuesCache(data, numericCols); // FIX-7
        const totalRows       = data.data.length;
        const totalCols       = data.headers.length;
        const categoricalCols = data.headers.filter(h => !numericCols.includes(h));

        // FIX-2: contar solo celdas genuinamente vacías
        let missingCount = 0;
        data.data.forEach(row => {
            data.headers.forEach((h, idx) => {
                const val = Array.isArray(row) ? row[idx] : row[h];
                if (val === null || val === undefined || String(val).trim() === '') {
                    missingCount++;
                }
            });
        });

        // ── Estadísticas descriptivas (usando StatsUtils) ──────────────────
        const descriptivas = {};
        numericCols.forEach(col => {
            const values = valCache[col];
            if (!values.length) return;
            descriptivas[col] = {
                n:        values.length,
                media:    parseFloat(Stats.calcularMedia(values).toFixed(4)),
                mediana:  parseFloat(Stats.calcularMediana(values).toFixed(4)),
                de:       parseFloat(Stats.calcularDesviacionEstandar(values).toFixed(4)),
                min:      parseFloat(Math.min(...values).toFixed(4)),
                max:      parseFloat(Math.max(...values).toFixed(4)),
                q1:       parseFloat(Stats.calcularPercentil(values, 25).toFixed(4)),
                q3:       parseFloat(Stats.calcularPercentil(values, 75).toFixed(4)),
                iqr:      parseFloat((Stats.calcularPercentil(values, 75) - Stats.calcularPercentil(values, 25)).toFixed(4)),
                asimetria:parseFloat(Stats.calcularAsimetria(values).toFixed(4)),
                curtosis: parseFloat(Stats.calcularCurtosis(values).toFixed(4))
            };
        });

        // ── Tests de normalidad (usando estadisticosConfig.js) ───────────────
        const edaTests = getEstadisticosEDA();
        const resultadosEDA = {};
        
        // Inicializar objetos para cada test con edaKey
        Object.entries(edaTests).forEach(([edaKey, nombre]) => {
            resultadosEDA[edaKey] = {};
        });
        
        // Ejecutar cada test según su configuración
        numericCols.forEach(col => {
            const values = valCache[col];
            const n = values.length;
            
            Object.entries(edaTests).forEach(([edaKey, nombre]) => {
                const config = getEstadisticoConfig(nombre);
                if (!config) return;
                
                const minN = config.minMuestra || 3;
                const maxN = config.maxMuestra || Infinity;
                
                if (n >= minN && n <= maxN) {
                    const calcular = EstadisticaDescriptiva[config.calcular];
                    if (calcular && typeof calcular === 'function') {
                        try {
                            resultadosEDA[edaKey][col] = calcular(values);
                        } catch (e) {
                            console.warn('[EDAManager] Error ejecutando ' + nombre + ' en ' + col + ':', e.message);
                        }
                    }
                }
            });
        });

        // Mantener compatibilidad: mapear al formato anterior
        const normalidad = resultadosEDA.normalidad || {};
        const normalidadShapiro = resultadosEDA.normalidadShapiro || {};
        const normalidadKS = resultadosEDA.normalidadKS || {};
        const normalidadAD = resultadosEDA.normalidadAD || {};
        const normalidadDP = resultadosEDA.normalidadDP || {};

        // ── Detección de outliers (usando StatsUtils) ──────────────────────
        const outliers    = {};
        let totalOutliers = 0;
        numericCols.forEach(col => {
            const values = valCache[col];
            if (!values.length) return;
            // REF-3: StatsUtils retorna array de objetos {index, value, method}
            const iqrOuts   = Stats.detectarOutliersIQR(values);
            const zOuts     = Stats.detectarOutliersZScore(values)
                .filter(z => !iqrOuts.some(i => i.index === z.index));
            outliers[col]   = [...iqrOuts, ...zOuts];
            totalOutliers  += outliers[col].length;
        });

        // ── Matriz de correlación (pares alineados) ─────────────────────── FIX-5
        const corrMatrix   = [];
        const corrFuertes  = [];

        for (let i = 0; i < numericCols.length; i++) {
            corrMatrix[i] = [];
            for (let j = 0; j < numericCols.length; j++) {
                if (i === j) {
                    corrMatrix[i][j] = 1;
                } else if (j < i) {
                    corrMatrix[i][j] = corrMatrix[j][i];
                } else {
                    const { x, y } = getAlignedPairs(data, numericCols[i], numericCols[j]);
                    // REF-4: delegar a StatsUtils
                    corrMatrix[i][j] = parseFloat(Stats.calcularCorrelacionPearson(x, y).toFixed(4));
                }
            }
        }

        for (let i = 0; i < numericCols.length; i++) {
            for (let j = i + 1; j < numericCols.length; j++) {
                const r = corrMatrix[i][j];
                if (Math.abs(r) >= 0.7) {
                    corrFuertes.push({ col1: numericCols[i], col2: numericCols[j], r });
                }
            }
        }

        // ── Recomendaciones ────────────────────────────────────────────────
        const recomendaciones = generarRecomendaciones({
            numericCols, normalidad, outliers,
            correlacionesFuertes: corrFuertes,
            descriptivas, missingCount, totalRows
        });

        // Contar registros válidos por columna
        const registrosPorColumna = {};
        numericCols.forEach(col => {
            const idx = data.headers.indexOf(col);
            const values = data.data.map(row => Array.isArray(row) ? row[idx] : row[col])
                .filter(v => v !== null && v !== '' && !isNaN(parseFloat(v)) && isFinite(parseFloat(v)));
            registrosPorColumna[col] = values.length;
        });

        _edaResults = {
            tipo: 'EDA',
            columnasAnalizadas: numericCols,
            totalFilas: totalRows,
            totalColumnas: totalCols,
            totalDatos: totalRows * totalCols,
            estadisticos: ['Análisis Exploratorio (EDA)'],
            resultados: {},
            resumen: {
                totalFilas:           totalRows,
                totalColumnas:        totalCols,
                totalDatos:           totalRows * totalCols,
                columnasNumericas:    numericCols.length,
                columnasCategoricas:  categoricalCols.length,
                valoresFaltantes:     missingCount,
                porcentajeFaltantes:  parseFloat(((missingCount / (totalRows * totalCols)) * 100).toFixed(2)),
                totalOutliers,
                correlacionesFuertes: corrFuertes.length,
                columnasNoNormales:   Object.values(normalidad).filter(n => !n.esNormal).length,
                registrosPorColumna:  registrosPorColumna
            },
            descriptivas,
            normalidad,
            normalidadShapiro,
            normalidadKS,
            normalidadAD,
            normalidadDP,
            outliers,
            correlaciones: {
                matrix:   corrMatrix,
                columnas: numericCols,
                fuertes:  corrFuertes
            },
            recomendaciones,
            timestamp: (function(_d){var _m='Ene,Feb,Mar,Abr,May,Jun,Jul,Ago,Sep,Oct,Nov,Dic'.split(',');return ('0'+_d.getDate()).slice(-2)+'/'+_m[_d.getMonth()]+'/'+_d.getFullYear()+' '+_d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',hour12:true});})(new Date())
        };

        // Hook: modelo estadistico (recomendaciones con ML)
        try {
            if (typeof MLStatsManager !== 'undefined') {
                MLStatsManager.init();
                var mlFeatures = MLStatsManager.extractFeatures(data);
                _edaResults.mlPredictions = MLStatsManager.predict(mlFeatures);
                _edaResults.mlFeatures = mlFeatures;
            }
        } catch (e) {
            console.warn('[EDAManager] Error en modelo estadistico:', e.message);
        }

        // Auto-training EDA: aprende de los tests de normalidad ejecutados
        try {
            if (typeof MLStatsManager !== 'undefined' && typeof getEstadisticosEDA === 'function') {
                var edaTestsMap = getEstadisticosEDA();
                var edaTestNames = Object.values(edaTestsMap);
                MLStatsManager.autoTrainFromAnalisis(edaTestNames, data);
            }
        } catch (e) {
            console.warn('[EDAManager] Error en auto-training EDA:', e.message);
        }

        return _edaResults;
    }

    // ========================================
    // FIX-3 : RECOMENDACIONES (nombres escapados)
    // ========================================

    function generarRecomendaciones({ numericCols, normalidad, outliers, correlacionesFuertes, descriptivas, missingCount, totalRows }) {
        const recs = [];

        const colsNormales    = [];
        const colsNoNormales  = [];
        Object.entries(normalidad).forEach(([col, result]) => {
            result.esNormal ? colsNormales.push(col) : colsNoNormales.push(col);
        });

        if (colsNormales.length > 0) {
            recs.push({
                tipo:  'success',
                icono: '✅',
                texto: `<strong>${colsNormales.map(escHtml).join(', ')}</strong> siguen distribución normal (p > 0.05). Puede usar pruebas paramétricas: T-Test, ANOVA, Pearson.`
            });
        }

        if (colsNoNormales.length > 0) {
            recs.push({
                tipo:  'warning',
                icono: '⚠️',
                texto: `<strong>${colsNoNormales.map(escHtml).join(', ')}</strong> NO siguen distribución normal (p ≤ 0.05). Use pruebas no-paramétricas: Mann-Whitney U, Kruskal-Wallis, Spearman.`
            });
        }

        const colsConOutliers = Object.entries(outliers)
            .filter(([, outs]) => outs.length > 0)
            .map(([col, outs]) => `${escHtml(col)} (${outs.length})`);

        if (colsConOutliers.length > 0) {
            recs.push({
                tipo:  'danger',
                icono: '🔴',
                texto: `<strong>Outliers detectados:</strong> ${colsConOutliers.join(', ')}. Revise si son errores de medición o datos legítimos antes de incluirlos en el análisis.`
            });
        }

        if (correlacionesFuertes.length > 0) {
            const details = correlacionesFuertes.map(c =>
                `${escHtml(c.col1)} ↔ ${escHtml(c.col2)} (r=${c.r.toFixed(3)})`
            ).join('; ');
            recs.push({
                tipo:  'info',
                icono: '🔗',
                texto: `<strong>Correlaciones fuertes detectadas:</strong> ${details}. Posible multicolinealidad. Considere eliminar una variable correlacionada en modelos de regresión.`
            });
        }

        if (missingCount > 0) {
            const pct = ((missingCount / (totalRows * numericCols.length)) * 100).toFixed(1);
            recs.push({
                tipo:  'warning',
                icono: '⚠️',
                texto: `<strong>${missingCount} valores faltantes</strong> (${pct}% del dataset). Considere imputación (media, mediana) o exclusión antes del análisis.`
            });
        }

        if (totalRows < 30) {
            recs.push({
                tipo:  'warning',
                icono: '📏',
                texto: `<strong>Muestra pequeña (n=${totalRows}).</strong> Los tests de normalidad pueden no ser confiables. Considere aumentar el tamaño de muestra.`
            });
        }

        if (recs.length === 0) {
            recs.push({
                tipo:  'success',
                icono: '✅',
                texto: '<strong>Dataset limpio.</strong> No se detectaron problemas significativos. Puede proceder con el análisis estadístico.'
            });
        }

        return recs;
    }

    // ========================================
    // FIX-4 : RENDER DASHBOARD (sin doble ejecución)
    // ========================================

    function renderDashboard(data) {
        const results = _edaResults || ejecutarEDA(data);

        if (results.error) {
            return `<div class="eda-loading">
                        <div class="eda-loading-text" style="color:#ef4444;">⚠️ ${escHtml(results.error)}</div>
                    </div>`;
        }

        const r = results.resumen;
        let html = '';

        // ── Header ──────────────────────────────────────────────────────────
        html += `
        <div class="eda-dashboard">
            <div class="eda-header">
                <div>
                    <div class="eda-header-title">
                        ${edaIcon('search')}
                        Análisis Exploratorio Completo
                    </div>
                    <div class="eda-header-info">
                        Generado: ${escHtml(results.timestamp)} &nbsp;|&nbsp; ${r.totalFilas} filas × ${r.totalColumnas} columnas &nbsp;|&nbsp; ${r.totalDatos?.toLocaleString() || (r.totalFilas * r.totalColumnas)} datos totales
                    </div>
                </div>
                <div class="eda-header-actions">
                    <button class="eda-btn-export" onclick="EDAManager.exportarResumen()">${edaIcon('download')} Exportar resumen</button>
                </div>
            </div>`;

        // ── KPIs ─────────────────────────────────────────────────────────────
        html += `
            <div class="eda-summary-kpis">
                <div class="eda-summary-kpi">
                    <div class="eda-kpi-icon">${edaIcon('numeric')}</div>
                    <div class="eda-kpi-val">${r.columnasNumericas}</div>
                    <div class="eda-kpi-label">Numéricas</div>
                </div>
                <div class="eda-summary-kpi">
                    <div class="eda-kpi-icon">${edaIcon('categorical')}</div>
                    <div class="eda-kpi-val">${r.columnasCategoricas}</div>
                    <div class="eda-kpi-label">Categóricas</div>
                </div>
                <div class="eda-summary-kpi ${r.valoresFaltantes > 0 ? 'eda-kpi-warn' : 'eda-kpi-ok'}">
                    <div class="eda-kpi-icon">${r.valoresFaltantes > 0 ? edaIcon('warn') : edaIcon('ok')}</div>
                    <div class="eda-kpi-val">${r.valoresFaltantes}</div>
                    <div class="eda-kpi-label">Faltantes</div>
                </div>
                <div class="eda-summary-kpi ${r.totalOutliers > 0 ? 'eda-kpi-warn' : 'eda-kpi-ok'}">
                    <div class="eda-kpi-icon">${r.totalOutliers > 0 ? edaIcon('outlier') : edaIcon('ok')}</div>
                    <div class="eda-kpi-val">${r.totalOutliers}</div>
                    <div class="eda-kpi-label">Outliers</div>
                </div>
                <div class="eda-summary-kpi ${r.correlacionesFuertes > 0 ? 'eda-kpi-info' : 'eda-kpi-ok'}">
                    <div class="eda-kpi-icon">${edaIcon('corr')}</div>
                    <div class="eda-kpi-val">${r.correlacionesFuertes}</div>
                    <div class="eda-kpi-label">Corr. Fuertes</div>
                </div>
            </div>`;

        // ── Secciones ────────────────────────────────────────────────────────
        html += renderDescriptivas(results);
        html += renderNormalidad(results);
        html += renderOutliers(results);
        html += renderCorrelacion(results);
        html += renderRecomendaciones(results);

        if (results.mlPredictions) {
            html += MLStatsManager.renderRecommendations(results.mlPredictions);
        }

        html += '</div>';

        // Bind feedback buttons after DOM insertion
        setTimeout(function () {
            try {
                if (typeof MLStatsManager !== 'undefined') {
                    var container = document.querySelector('.mlrec-wrap');
                    if (container) MLStatsManager.bindFeedbackButtons(container.parentNode);
                }
            } catch (e) { /* silent */ }
        }, 50);

        return html;
    }

    // ========================================
    // SECCIONES DE RENDER
    // ========================================

    function renderDescriptivas(results) {
        const cols = Object.keys(results.descriptivas);
        if (!cols.length) return '';

        let html = buildSectionHeader(edaIcon('section'), 'Estadísticas Descriptivas', `${cols.length} columnas`);
        html += `<div class="eda-section-content"><div style="overflow-x:auto;" tabindex="0">
                 <table class="eda-stats-table">
                     <thead><tr>
                         <th>Columna</th><th>N</th><th>Media</th><th>Mediana</th>
                         <th>DE</th><th>Mín</th><th>Máx</th><th>Q1</th><th>Q3</th>
                         <th>IQR</th><th>Asimetría</th><th>Curtosis</th>
                     </tr></thead><tbody>`;

        cols.forEach(col => {
            const d = results.descriptivas[col];
            html += `<tr>
                <td>${escHtml(col)}</td>
                <td>${d.n}</td><td>${d.media}</td><td>${d.mediana}</td>
                <td>${d.de}</td><td>${d.min}</td><td>${d.max}</td>
                <td>${d.q1}</td><td>${d.q3}</td><td>${d.iqr}</td>
                <td>${d.asimetria}</td><td>${d.curtosis}</td>
            </tr>`;
        });

        html += `</tbody></table></div></div></div>`;
        return html;
    }

    function renderNormalidad(results) {
        const cols = Object.keys(results.normalidad);
        if (!cols.length) return '';

        let html = buildSectionHeader(edaIcon('bell'), 'Tests de Normalidad (Comparativa)', `${cols.length} columnas`);
        html += `<div class="eda-section-content">
                 <p style="font-size:0.72rem;color:var(--text-muted);margin:0 0 12px;">
                     Se aplicaron 5 tests de normalidad. H₀: la distribución es normal. Rechazar si p ≤ 0.05.
                     <strong>Verde</strong> = Normal, <strong>Rojo</strong> = No Normal.
                 </p>
                 <div style="overflow-x:auto;" tabindex="0">
                 <table class="eda-stats-table" style="font-size:0.75rem;">
                     <thead><tr>
                         <th>Columna</th>
                         <th>Jarque-Bera (p)</th>
                         <th>Shapiro-Wilk (p)</th>
                         <th>Kolmogorov-Smirnov (p)</th>
                         <th>Anderson-Darling (p)</th>
                         <th>D'Agostino-Pearson (p)</th>
                         <th>Consenso</th>
                     </tr></thead><tbody>`;

        cols.forEach(col => {
            const jb = results.normalidad[col];
            const sw = results.normalidadShapiro?.[col];
            const ks = results.normalidadKS?.[col];
            const ad = results.normalidadAD?.[col];
            const dp = results.normalidadDP?.[col];

            // Calcular consenso (mayoría de tests dicen normal)
            const tests = [jb, sw, ks, ad, dp].filter(t => t && t.valorP !== undefined);
            const normalCount = tests.filter(t => t.esNormal).length;
            const totalTests = tests.length;
            const consensus = totalTests > 0 ? (normalCount / totalTests >= 0.5 ? 'normal' : 'no-normal') : 'unknown';

            const pValue = (t) => t ? (t.valorP !== undefined ? t.valorP.toFixed(4) : (t.p !== undefined ? t.p.toFixed(4) : '—')) : '—';
            const badgeClass = (t) => t ? (t.esNormal ? 'eda-kpi-ok' : 'eda-kpi-warn') : '';

            html += `<tr>
                <td><strong>${escHtml(col)}</strong></td>
                <td class="${badgeClass(jb)}">${pValue(jb)}${jb?.esNormal ? ' ✓' : ' ✗'}</td>
                <td class="${badgeClass(sw)}">${sw ? pValue(sw) + (sw.esNormal ? ' ✓' : ' ✗') : 'n/a'}</td>
                <td class="${badgeClass(ks)}">${ks ? pValue(ks) + (ks.esNormal ? ' ✓' : ' ✗') : 'n/a'}</td>
                <td class="${badgeClass(ad)}">${ad ? pValue(ad) + (ad.esNormal ? ' ✓' : ' ✗') : 'n/a'}</td>
                <td class="${badgeClass(dp)}">${dp ? pValue(dp) + (dp.esNormal ? ' ✓' : ' ✗') : 'n/a'}</td>
                <td style="text-align:center;">
                    <span class="eda-normality-badge ${consensus === 'normal' ? 'eda-normal' : 'eda-not-normal'}">
                        ${consensus === 'normal' ? '✓ Normal' : consensus === 'no-normal' ? '✗ No Normal' : '—'}
                    </span>
                </td>
            </tr>`;
        });

        html += `</tbody></table></div>
                 <p style="font-size:0.68rem;color:var(--text-muted);margin-top:8px;">
                     n/a = tamaño de muestra insuficiente para ese test.
                     Jarque-Bera: n≥3, Shapiro-Wilk: 3≤n≤5000, Kolmogorov-Smirnov: n≥5, Anderson-Darling/D'Agostino: n≥8.
                 </p>
                 </div></div>`;
        return html;
    }

    function renderOutliers(results) {
        const cols         = Object.keys(results.outliers);
        const totalOutliers = Object.values(results.outliers).reduce((s, o) => s + o.length, 0);
        if (!cols.length) return '';

        let html = buildSectionHeader('🔴', 'Detección de Outliers', `${totalOutliers} detectados`);
        html += `<div class="eda-section-content">`;

        if (totalOutliers === 0) {
            html += `<div class="eda-no-outliers">✅ No se detectaron outliers en ninguna columna.</div>`;
        } else {
            html += `<div class="eda-outliers-list">`;
            cols.forEach(col => {
                results.outliers[col].forEach(o => {
                    const zInfo = o.zScore ? ` (z=${o.zScore})` : '';
                    html += `
                    <div class="eda-outlier-item">
                        <span class="eda-outlier-icon">${edaIcon('warn')}</span>
                        <span class="eda-outlier-col">${escHtml(col)}</span>
                        <span class="eda-outlier-val">valor: ${o.value}${zInfo}</span>
                        <span class="eda-outlier-method">Fila ${o.index + 1} · ${o.method}</span>
                    </div>`;
                });
            });
            html += `</div>`;
        }

        html += `</div></div>`;
        return html;
    }

    function renderCorrelacion(results) {
        const cols   = results.correlaciones.columnas;
        const matrix = results.correlaciones.matrix;
        if (cols.length < 2) return '';

        const canvasId = `eda-heatmap-${Date.now()}`;

        let html = buildSectionHeader(edaIcon('corr'), 'Matriz de Correlación (Pearson)', `${cols.length}×${cols.length}`);
        html += `<div class="eda-section-content">
                 <div class="eda-heatmap-container">
                     <canvas id="${canvasId}" class="eda-heatmap-canvas"></canvas>
                     <div class="eda-heatmap-legend">
                         <span>−1.0 (Negativa)</span>
                         <div class="eda-heatmap-legend-bar"></div>
                         <span>+1.0 (Positiva)</span>
                     </div>
                 </div>
                 <div style="overflow-x:auto;margin-top:16px;" tabindex="0">
                 <table class="eda-corr-table">
                     <thead><tr><th></th>`;

        cols.forEach(col => { html += `<th>${escHtml(col)}</th>`; });
        html += `</tr></thead><tbody>`;

        for (let i = 0; i < cols.length; i++) {
            html += `<tr><th>${escHtml(cols[i])}</th>`;
            for (let j = 0; j < cols.length; j++) {
                const r   = matrix[i][j];
                let cls   = 'eda-corr-weak';
                if (i === j)       cls = 'eda-corr-diagonal';
                else if (r >= 0.7) cls = 'eda-corr-strong-pos';
                else if (r >= 0.4) cls = 'eda-corr-moderate-pos';
                else if (r <= -0.7)cls = 'eda-corr-strong-neg';
                else if (r <= -0.4)cls = 'eda-corr-moderate-neg';
                const sig = (Math.abs(r) >= 0.7 && i !== j) ? '**'
                          : (Math.abs(r) >= 0.4 && i !== j) ? '*' : '';
                html += `<td class="${cls}">${i === j ? '1.00' : r.toFixed(2)}${sig}</td>`;
            }
            html += `</tr>`;
        }

        html += `</tbody></table></div>
                 <p style="font-size:0.72rem;color:var(--text-muted);margin-top:8px;">* |r| ≥ 0.4 moderada &nbsp;|&nbsp; ** |r| ≥ 0.7 fuerte</p>
                 </div></div>`;

        _scheduleHeatmap(canvasId, cols, matrix);

        return html;
    }

    function renderRecomendaciones(results) {
        const recs = results.recomendaciones;
        if (!recs.length) return '';

        let html = buildSectionHeader('💡', 'Recomendaciones Inteligentes', `${recs.length}`);
        html += `<div class="eda-section-content"><div class="eda-recommendations">`;

        recs.forEach(rec => {
            html += `
                <div class="eda-rec-item eda-rec-${rec.tipo}">
                    <span class="eda-rec-icon">${rec.icono}</span>
                    <div class="eda-rec-text">${rec.texto}</div>
                </div>`;
        });

        html += `</div></div></div>`;
        return html;
    }

    // ========================================
    // FIX-8 : TOGGLE SECTION
    // ========================================

    function toggleSection(headerEl) {
        const section = headerEl.closest('.eda-section');
        if (!section) return;
        const content    = section.querySelector('.eda-section-content');
        const toggleIcon = headerEl.querySelector('.eda-section-toggle');
        const isNowCollapsed = section.classList.toggle('collapsed');

        if (content) {
            content.style.maxHeight = isNowCollapsed ? '0' : '';
            content.style.paddingTop    = isNowCollapsed ? '0' : '';
            content.style.paddingBottom = isNowCollapsed ? '0' : '';
        }
        if (toggleIcon) {
            toggleIcon.textContent = isNowCollapsed ? '▶' : '▼';
        }
    }

    // ========================================
    // FIX-9 : HEATMAP CON MUTATIONOBSERVER
    // ========================================

    function _scheduleHeatmap(canvasId, cols, matrix) {
        const existing = document.getElementById(canvasId);
        if (existing) {
            drawHeatmap(existing, cols, matrix);
            return;
        }

        const observer = new MutationObserver(() => {
            const canvas = document.getElementById(canvasId);
            if (canvas) {
                observer.disconnect();
                drawHeatmap(canvas, cols, matrix);
            }
        });

        const root = document.getElementById('eda-container') || document.body || document.documentElement;
        if (!root) return;
        observer.observe(root, { childList: true, subtree: true });
        setTimeout(() => observer.disconnect(), 5000);
    }

    function _edaIsLight() {
        try { return document.documentElement.getAttribute('data-theme') === 'light'; }
        catch (e) { return false; }
    }

    function drawHeatmap(canvas, cols, matrix) {
        if (!canvas || !canvas.getContext) return;
        const ctx       = canvas.getContext('2d');
        const n         = cols.length;
        const cellSize  = Math.min(60, Math.max(35, 500 / n));
        const labelW    = 110;
        const labelH    = 45;
        const isLight   = _edaIsLight();
        const gridColor = isLight ? '#cbd5e1' : '#3a3a3a';
        const cellHi    = '#ffffff';
        const cellLo    = isLight ? '#334155' : '#dcddde';
        const labelColor = isLight ? '#334155' : '#dcddde';

        canvas.width  = labelW + n * cellSize + 10;
        canvas.height = labelH + n * cellSize + 10;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                const x = labelW + j * cellSize;
                const y = labelH + i * cellSize;
                const r = matrix[i][j];

                ctx.fillStyle = _corrColor(r);
                ctx.fillRect(x, y, cellSize, cellSize);

                ctx.strokeStyle = gridColor;
                ctx.lineWidth   = 1;
                ctx.strokeRect(x, y, cellSize, cellSize);

                ctx.fillStyle  = Math.abs(r) > 0.5 ? cellHi : cellLo;
                ctx.font       = `bold 11px 'Segoe UI', monospace`;
                ctx.textAlign  = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(i === j ? '1.00' : r.toFixed(2), x + cellSize / 2, y + cellSize / 2);
            }
        }

        ctx.fillStyle    = labelColor;
        ctx.font         = `bold 10px 'Segoe UI', sans-serif`;
        ctx.textAlign    = 'left';
        ctx.textBaseline = 'middle';
        for (let j = 0; j < n; j++) {
            ctx.save();
            ctx.translate(labelW + j * cellSize + cellSize / 2, labelH / 2);
            ctx.rotate(-Math.PI / 4);
            ctx.fillText(_truncate(cols[j], 12), 0, 0);
            ctx.restore();
        }

        ctx.textAlign    = 'right';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < n; i++) {
            ctx.fillText(_truncate(cols[i], 12), labelW - 6, labelH + i * cellSize + cellSize / 2);
        }
    }

    function _corrColor(r) {
        // THEME-EDA: heatmap adaptado a tema: neutral→accent (positivo), neutral→rojo (negativo)
        const light = _edaIsLight();
        const neutral = light ? 230 : 30;
        if (r > 0) {
            const t = r;
            const R = Math.round(neutral + t * ((light ? 109 : 124) - neutral));
            const G = Math.round(neutral + t * ((light ? 90 : 106) - neutral));
            const B = Math.round(neutral + t * ((light ? 230 : 247) - neutral));
            return `rgb(${R},${G},${B})`;
        }
        const t = Math.abs(r);
        const R = Math.round(neutral + t * ((light ? 239 : 239) - neutral));
        const G = Math.round(neutral - t * (light ? neutral - 38 : neutral));
        const B = Math.round(neutral - t * (light ? neutral - 38 : neutral));
        return `rgb(${R},${G},${B})`;
    }

    function _truncate(str, max) {
        return str.length > max ? str.substring(0, max) + '…' : str;
    }

    // ========================================
    // UTILIDADES INTERNAS
    // ========================================

    function escHtml(str) {
        if (typeof escapeHtml === 'function') return escapeHtml(str);
        const d = document.createElement('div');
        d.textContent = String(str);
        return d.innerHTML;
    }

    function edaIcon(name) {
        const paths = {
            search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
            download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
            numeric: '<path d="M3 20V10M9 20V4M15 20v-7M21 20V7"/>',
            categorical: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>',
            warn: '<path d="M12 3 2 21h20L12 3z"/><path d="M12 9v5M12 18h.01"/>',
            ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
            outlier: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>',
            corr: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
            section: '<path d="M4 19V5M4 19h16"/><path d="M8 15l3-4 3 2 4-6"/>',
            bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'
        };
        return '<svg class="eda-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.section) + '</svg>';
    }

    function buildSectionHeader(icon, title, badge) {
        return `
        <div class="eda-section">
            <div class="eda-section-header" onclick="EDAManager.toggleSection(this)">
                <span class="eda-section-icon">${icon}</span>
                <span class="eda-section-title">${title}</span>
                <span class="eda-section-badge">${badge}</span>
                <span class="eda-section-toggle">▼</span>
            </div>`;
    }

    // ========================================
    // EXPORTAR RESUMEN
    // ========================================

    function exportarResumen() {
        if (!_edaResults) {
            if (typeof showToast === 'function') showToast('No hay resultados de EDA para exportar', 'warning');
            return;
        }

        const r   = _edaResults.resumen;
        let txt   = '══════════════════════════════════════════════════════════\n';
        txt      += '         ANÁLISIS EXPLORATORIO COMPLETO (EDA)\n';
        txt      += '══════════════════════════════════════════════════════════\n\n';
        txt      += `Generado: ${_edaResults.timestamp}\n\n`;

        txt += '📊 RESUMEN GENERAL\n───────────────────────────────────────────\n';
        txt += `Filas: ${r.totalFilas} | Columnas: ${r.totalColumnas} | Datos totales: ${r.totalDatos?.toLocaleString() || (r.totalFilas * r.totalColumnas)}\n`;
        txt += `Numéricas: ${r.columnasNumericas} | Categóricas: ${r.columnasCategoricas}\n`;
        txt += `Valores faltantes: ${r.valoresFaltantes} (${r.porcentajeFaltantes}%)\n`;
        txt += `Outliers: ${r.totalOutliers} | Corr. fuertes: ${r.correlacionesFuertes}\n\n`;

        txt += '📈 ESTADÍSTICAS DESCRIPTIVAS\n───────────────────────────────────────────\n';
        Object.entries(_edaResults.descriptivas).forEach(([col, d]) => {
            txt += `\n  ${col}:\n`;
            txt += `    Media: ${d.media}  Mediana: ${d.mediana}  DE: ${d.de}\n`;
            txt += `    Mín: ${d.min}  Máx: ${d.max}  Q1: ${d.q1}  Q3: ${d.q3}\n`;
            txt += `    Asimetría: ${d.asimetria}  Curtosis: ${d.curtosis}\n`;
        });

        txt += '\n🔔 TESTS DE NORMALIDAD (5 tests comparativos)\n───────────────────────────────────────────\n';
        const allNormalityCols = new Set([
            ...Object.keys(_edaResults.normalidad || {}),
            ...Object.keys(_edaResults.normalidadShapiro || {}),
            ...Object.keys(_edaResults.normalidadKS || {}),
            ...Object.keys(_edaResults.normalidadAD || {}),
            ...Object.keys(_edaResults.normalidadDP || {})
        ]);
        allNormalityCols.forEach(col => {
            const jb = _edaResults.normalidad?.[col];
            const sw = _edaResults.normalidadShapiro?.[col];
            const ks = _edaResults.normalidadKS?.[col];
            const ad = _edaResults.normalidadAD?.[col];
            const dp = _edaResults.normalidadDP?.[col];
            const pVal = (t) => t ? (t.valorP !== undefined ? t.valorP.toFixed(4) : (t.p !== undefined ? t.p.toFixed(4) : '—')) : 'n/a';
            const status = (t) => t ? (t.esNormal ? '✓' : '✗') : '—';
            txt += `  ${col}:\n`;
            txt += `    Jarque-Bera:       p=${pVal(jb)} ${status(jb)}\n`;
            txt += `    Shapiro-Wilk:      p=${pVal(sw)} ${status(sw)}\n`;
            txt += `    Kolmogorov-Smirnov: p=${pVal(ks)} ${status(ks)}\n`;
            txt += `    Anderson-Darling:  p=${pVal(ad)} ${status(ad)}\n`;
            txt += `    D'Agostino-Pearson: p=${pVal(dp)} ${status(dp)}\n`;
        });

        txt += '\n🔴 OUTLIERS\n───────────────────────────────────────────\n';
        Object.entries(_edaResults.outliers).forEach(([col, outs]) => {
            if (!outs.length) return;
            txt += `  ${col}: ${outs.length} outlier(s)\n`;
            outs.slice(0, 5).forEach(o => {
                txt += `    Fila ${o.index + 1}: valor=${o.value} (${o.method})\n`;
            });
            if (outs.length > 5) txt += `    … y ${outs.length - 5} más\n`;
        });

        txt += '\n🔗 CORRELACIONES FUERTES (|r| ≥ 0.7)\n───────────────────────────────────────────\n';
        if (_edaResults.correlaciones.fuertes.length === 0) {
            txt += '  Ninguna.\n';
        } else {
            _edaResults.correlaciones.fuertes.forEach(c => {
                txt += `  ${c.col1} ↔ ${c.col2}: r=${c.r.toFixed(4)}\n`;
            });
        }

        txt += '\n💡 RECOMENDACIONES\n───────────────────────────────────────────\n';
        const plano = (h) => { let o = '', d = 0; for (const ch of String(h == null ? '' : h)) { if (ch === '<') d++; else if (ch === '>' && d > 0) d--; else if (d === 0) o += ch; } return o; };
        _edaResults.recomendaciones.forEach(rec => {
            txt += `  ${rec.icono} ${plano(rec.texto)}\n`;
        });

        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href     = url;
        a.download = `EDA_Resumen_${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
        URL.revokeObjectURL(url);

        if (typeof showToast === 'function') showToast('Resumen EDA exportado exitosamente', 'success');
    }

    // ========================================
    // API PÚBLICA
    // ========================================

    return {
        ejecutarEDA,
        renderDashboard,
        toggleSection,
        exportarResumen,
        getResults: () => _edaResults,
        clearCache: () => { _edaResults = null; }
    };
})();
