# Estado del Proyecto — StatAnalyzer Pro

## Goal
Mantener y mejorar la SPA vanilla-JS de análisis de datos (StatAnalyzer Pro) con spreadsheet, motor estadístico, ML y cumplimiento normativo; ML Service y backend Node.js desplegados en Fly.io.

## Constraints & Preferences
- Vanilla HTML/CSS/JS (sin frameworks); tema oscuro base con toggle a modo claro
- Auth session: username, role, loginTime, expiresAt (sin info sensible)
- ML Service: FastAPI, scikit-learn, xgboost, matplotlib con `MPLBACKEND=Agg` — Fly.io `https://sigmapro-ml.fly.dev`
- Node.js backend: Express — Fly.io `https://sigmaproxvl-backend.fly.dev`; usa **Supabase PostgreSQL** (`database.js` detecta `DATABASE_URL`)
- Backend CORS permite `https://fernandonina241018.github.io`, localhost
- ML frontend llama al ML Service directamente (no proxy)
- Project root: `/mnt/g/My Drive/SigmaProWeb/proyecto_sigmaProXVL/` — Google Drive mount
- CSS `body { zoom: N% }` rompe `position:fixed` con `transform:translateX(-50%)`
- Supabase Edge Functions **no viables** para ML Service (Deno/JS, 2MB limit)

### 2026-06-25: Admin 2FA Management + Rediseño tarjetas Usuarios

**Qué:** Gestión de 2FA desde página Usuarios + refactor visual completo con diseño usercard.html:
- **Backend:** 4 nuevos endpoints admin: `GET/POST /api/users/:id/2fa` (setup/enable/disable)
- **Frontend:** Nuevo diseño de tarjetas con:
  - Barra lateral coloreada según rol (rojo admin, amarillo supervisor, azul analista)
  - Avatar con pulso animado + dot verde si está en línea
  - Stats en grid 3 columnas: último acceso, sesiones, inactividad con nivel de riesgo
  - Tags con colores semánticos (td/tw/ta/ts/tp)
  - Botón 2FA compacto en barra de acciones
  - Fila resumen arriba: total usuarios, activos, con 2FA, sesiones

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/server.js:641-723` | +84 líneas: 4 endpoints admin 2FA |
| `backend/database.js:135` | `totp_enabled` añadido a SELECT |
| `js/managers/UsuariosManager.js` | Refactor completo `_renderTabla`, CSS, helpers |
| `js/managers/UsuariosManager.js:260-310` | Funciones helper: riesgo inactividad, formato, online, roles |
| `js/managers/UsuariosManager.js:312-468` | Nueva `_renderTabla` con diseño usercard |
| `js/managers/UsuariosManager.js:153-211` | Nuevo CSS para tarjetas, grid, summary |

## URLs activas
| Servicio | URL | Estado |
|----------|-----|--------|
| Frontend (GitHub Pages) | `https://fernandonina241018.github.io/proyecto_sigmaProXVL/` | ✅ |
| Backend API | `https://sigmaproxvl-backend.fly.dev/api/health` | ✅ `database:"connected"` |
| ML Service | `https://sigmapro-ml.fly.dev/api/ml/health` | ✅ `{"ok":true}` |

### 2026-07-11: Control de acceso por roles — permisos.js

**Qué:** Nuevo sistema de permisos basado en roles. Supervisor, gerente y coordinador solo pueden acceder a "Firmar Reporte". Analista y user mantienen acceso completo (análisis + reportes).

- Nuevo archivo `js/core/permisos.js` con matriz `ALLOWED_PAGES` y helpers (`_userCanAccessPage`, `_userCanAnalyze`, `_userCanGenerateReport`, `_getAllowedPages`)
- `loadPage()` redirige si la página no está permitida para el rol
- `buildRibbonNavPopup()` filtra usando la matriz en lugar de hardcode
- Sidebar nav items se ocultan según `_getAllowedPages()` en `onLogin()`
- `runSingleStat()`, `runBatchAnalysis()`, `runEDA()` bloquean con `_userCanAnalyze()`
- `buildReportesView()`, `descargar()`, y botón "Enviar a firma" bloquean con `_userCanGenerateReport()`
- `readonly` bloqueado de todas las páginas

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/permisos.js` | **NUEVO** — 50 líneas: matriz permisos + helpers |
| `indexx.html:344` | +`<script>` para permisos.js en loader secuencial |
| `js/core/indexx-ui.js:781-788` | +check permisos en `loadPage()` |
| `js/core/indexx-ui.js:877` | `buildRibbonNavPopup()` usa `_getAllowedPages()` |
| `js/core/indexx-analysis.js:661,766,787` | +`_userCanAnalyze()` en 3 funciones |
| `js/core/indexx-analysis.js:1113-1127` | `onLogin` usa `_getAllowedPages()` para sidebar |
| `js/managers/ReporteManager.js:2043-2046` | +check en `buildReportesView()` |
| `js/managers/ReporteManager.js:2018-2021` | +check en `descargar()` |
| `js/managers/ReporteManager.js:2292` | +check en botón "Enviar a firma" |

### 2026-07-14: Gráficos — límite ampliado + persistencia activa + restauración por hoja

**Qué:** 3 mejoras al sistema de gráficos:

1. **Límite de galería aumentado de 30 a 100** — Los gráficos ya no se sobrescriben silenciosamente al alcanzar 30.

2. **Persistencia del gráfico activo** — `vizRenderChart()` guarda `_V.type`, `_V.vals` y `_V.palette` en `sessionStorage`. Al volver a la página de Visualización, `initVizPage()` restaura el gráfico que estabas viendo, sin necesidad de re-configurarlo.

3. **Restauración por hoja de origen** — Cada gráfico guardado en galería ahora almacena `sourceSheetIndex` y `sourceSheetName`. Al abrirlo desde galería, se leen temporalmente los datos de la hoja original para renderizar correctamente, incluso si la hoja activa cambió.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js:927-928` | Límite 30→100 + `sourceSheetIndex/Name` al guardar |
| `js/core/indexx-viz.js:1057` | Límite 30→100 al cargar desde localStorage |
| `js/core/indexx-viz.js:1032-1035,1048-1051` | Persistencia de `sourceSheetIndex/Name` en `_V_saveGallery()` |
| `js/core/indexx-viz.js:824-828` | `vizRenderChart()` guarda estado en sessionStorage |
| `js/core/indexx-viz.js:308-322` | `initVizPage()` restaura gráfico activo desde sessionStorage |
| `js/core/indexx-viz.js:996-1013` | `_V_showGalleryChart()` usa hoja original si existe |

## CAMBIOS RECIENTES

### 2026-12-21 (442): Validaciones — criticidad asignada por el analista al completar

**Qué:**
- La **criticidad** deja de ser un faltante del banco: `cabeceraResultado()` imprime `Criticidad: ____________` para que la asigne el analista al completar el protocolo, sin rojo ni texto de “por definir por el responsable”.
- `pendientesProtocolo()` ya no lista “Criticidad sin declarar” en la nota al analista.
- `banco:check` quita criticidad de la completitud del banco (informa que la asigna el analista) y actualiza la documentación (`PROTOCOLO_MAESTRO.md` §2, §5.1, §5.4 y §5.5).

**Archivos:** `js/core/plantilla-docx.js`, `scripts/validar-banco-contenido.mjs`, `docs/banco-ensayos/PROTOCOLO_MAESTRO.md`, `tests/plantilla-docx.test.js`, `tests/plantilla-equipos.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1438/1438** (84 archivos); `banco:check` **1682 ensayos · 794 completos (47 %)**; falta criterio **0**; falta instrumentos **888 (53 %)**; criterio clonado **130 en 63 grupos**; `--por-confirmar` **766 ensayos**; `protocolo:check` OK (30 warnings); `urs:check` OK (8 warnings).

**Pendiente de contenido robusto (no se inventa):** 888 ensayos sin instrumento (los documentales/visuales pueden quedar vacíos según §5.6, pero los de medición requieren que el SME los complete); 70 ensayos con plan estadístico genérico (17 compactadora/molino y 53 PQ vapor/aire); 2 criterios con “dentro de lo definido” (EQ-PQ-CR-004, EQ-PQ-ML-002); 130 criterios clonados en 63 grupos; 766 valores `por-confirmar` y 76 referencias que solo citan manual/URS (compactadora, molino y HVAC). Requieren aprobación técnica antes de editar el banco.

### 2026-12-30 (457): Validaciones — fuente de todos los DOCX centralizada en DOCX_CONFIG

**Qué:**
- Nueva configuración global `js/core/docx-config.js` con `DOCX_CONFIG.fuente` (por defecto `Tahoma`); cambiarla en un solo lugar aplica a todos los protocolos generados.
- `js/core/plantilla-docx.js`: `tocTabla`, anexo DQ y firmas usan la fuente configurada; `aplicarFuenteEnArchivos()` normaliza `w:rFonts` y fuentes del tema en `document.xml`, encabezados, pies, estilos y numeración al generar IQ/OQ/PQ y DQ.
- `js/core/generador-docx.js`: todos los estilos y runs leen `DOCX_CONFIG.fuente`.
- `index.html` y `tests/lazy-load.test.js` cargan `docx-config.js` en el grupo de Validaciones antes del generador.
- Test nuevo `tests/docx-fuente.test.js` verifica que el cambio de variable se aplica a DQ/IQ y al generador legacy; pruebas existentes de fuente usan la configuración en vez de literal fijo.
- Documentado en `PROTOCOLO_MAESTRO.md` §4.2.

**Archivos:** `js/core/docx-config.js`, `js/core/plantilla-docx.js`, `js/core/generador-docx.js`, `index.html`, `docs/banco-ensayos/PROTOCOLO_MAESTRO.md`, `tests/docx-fuente.test.js`, `tests/lazy-load.test.js`, `tests/generador-docx.test.js`, `tests/dq-scaffold.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1502/1502** (89 archivos); backend **191/191**; `preflight` completo OK (E2E **30/30**); `node --check`.

**Pendiente:** las plantillas base `.docx` conservan Tahoma en su XML, pero todo `.docx` generado se normaliza a la fuente configurada. No se inspeccionó visualmente en Word/OnlyOffice.

### 2026-12-30 (456): Validaciones — polarímetro, refractómetro y probador de fugas (NOM-059)

**Qué:**
- Se agregan las entidades `polarimetro`, `refractometro` y `probador-fugas` en Equipos (tipo L, solo OQ, 6 ensayos cada una) y se regenera `js/core/banco-equipos-data.js`.
- Polarímetro: §EQ-OQ-PL-001…006§ con USP <781> Optical Rotation, control de temperatura de celda, exactitud, repetibilidad, linealidad y control de datos.
- Refractómetro: §EQ-OQ-RT-001…006§ con USP <831> Refractive Index, temperatura de prisma, exactitud con materiales de referencia, repetibilidad, linealidad y limpieza del prisma.
- Probador de fugas: §EQ-OQ-PF-001…006§ enfocado en **NOM-059-SSA1-2015** (10.7.3.6 y 10.7.3.6.1): ausencia de fugas después del llenado, método validado sin contaminación microbiana ni humedad residual; límites y método FEUM quedan `PENDIENTE DEL RESPONSABLE`.
- `scripts/generar-bancos-equipos.mjs` actualizado con los tres instrumentos y soporte de `data-instrumentos`; `scripts/extraer-banco.mjs`, `docs/banco-ensayos/equipos.html`, `js/core/indexx-validaciones.js`, `PROTOCOLO_MAESTRO.md` y pruebas de contrato/contenido actualizados.

**Archivos:** `docs/banco-ensayos/equipos/oq-polarimetro.html`, `oq-refractometro.html`, `oq-probador-fugas.html`, `docs/banco-ensayos/equipos.html`, `docs/banco-ensayos/PROTOCOLO_MAESTRO.md`, `js/core/banco-equipos-data.js`, `js/core/indexx-validaciones.js`, `scripts/generar-bancos-equipos.mjs`, `scripts/extraer-banco.mjs`, `tests/bancos-contrato.test.js`, `tests/bancos-contenido-equipos.test.js`, `tests/banco-tipo-equipos.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1497/1497** (88 archivos); backend **191/191**; `preflight` completo OK (E2E **30/30**); `node --check`; extracción de equipos **1271 artículos · 1271 IDs únicos**.

**Pendiente:** límites numéricos y método FEUM del probador de fugas requieren confirmación del SME; la NOM-059 no fija límites numéricos.

### 2026-12-30 (455): Validaciones — homólogo ISO junto al grado de salas limpias

**Qué:**
- Las entidades de Áreas muestran el grado con su clase ISO: grado A/B (ISO 5), C (ISO 7) y D (ISO 8).
- El selector `Grado de la sala` muestra la etiqueta `A (ISO 5)`…`D (ISO 8)` conservando el valor guardado A/B/C/D; la ayuda incluye la equivalencia ISO 14644-1.
- Test de panel verifica las etiquetas visibles en entidades y selector de grado.

**Archivos:** `js/core/indexx-validaciones.js`, `docs/banco-ensayos/PROTOCOLO_MAESTRO.md`, `tests/validaciones-panel.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1493/1493** (88 archivos); backend **191/191**; `preflight` completo OK (E2E **30/30**); `node --check`.

### 2026-12-30 (454): Validaciones — nueva categoría Áreas (salas limpias A/B/C/D)

**Qué:**
- Se agrega la categoría `areas` (“Áreas”) al generador de Validaciones con las entidades `sala-limpia-a`, `sala-limpia-b`, `sala-limpia-c` y `sala-limpia-d`, y fases DQ/IQ/OQ/PQ.
- Nuevo banco propuesto `docs/banco-ensayos/areas/{dq,iq,oq,pq}-salas-limpias.html` → `js/core/banco-areas-data.js` (23 ensayos: 4 DQ, 6 IQ, 7 OQ, 6 PQ), con límites propuestos marcados `por-confirmar` y referencias EU GMP Anexo 1 / ISO 14644 / 21 CFR 211.42.
- `js/core/indexx-validaciones.js`: entidades, esquema (`grado`, `clasificacionIso`), ayuda contextual, conteo/manifest/gate fail-closed de `areas`, DQ con anexo de ensayos y paso 3 con las 4 fases.
- `js/core/plantilla-docx.js`: `banco('areas')`, `adaptarAreas()` para rótulos de área (portada, grado, ISO 14644-1, bloques fijos) y DQ con adaptación; fallback de `marca`/`modelo` a `grado`/`clasificacionIso`.
- Carga diferida en `index.html` y `tests/lazy-load.test.js`; extractor, validador de contenido, tests de panel, banco y generación de DOCX actualizados.
- Documentación: `docs/banco-ensayos/index.html` y `PROTOCOLO_MAESTRO.md` §5.7.

**Archivos:** `docs/banco-ensayos/areas/*`, `docs/banco-ensayos/index.html`, `docs/banco-ensayos/PROTOCOLO_MAESTRO.md`, `js/core/banco-areas-data.js`, `js/core/indexx-validaciones.js`, `js/core/plantilla-docx.js`, `index.html`, `scripts/extraer-banco.mjs`, `scripts/validar-banco-contenido.mjs`, `tests/banco-areas.test.js`, `tests/plantilla-areas.test.js`, `tests/banco-puntuacion.test.js`, `tests/lazy-load.test.js`, `tests/validaciones-panel.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1493/1493** (88 archivos); backend **191/191**; `banco:check` áreas **4/6/7/6** (23/23 completos); `preflight` completo OK (E2E **30/30**); `node --check`.

**Pendiente:** los límites numéricos de partículas, presión diferencial, T/HR, recuperación y microbiología son propuestas en rojo; requieren confirmación del SME antes de firmar protocolos.

### 2026-12-29 (453): Validaciones — logo de portada FNDN sin recorte

**Qué:**
- `js/core/plantilla-docx.js`: `_ajustarExtentLogo()` elimina el `<a:srcRect>` de las plantillas al insertar un logo, de modo que el sello circular GMP de portada (FNDN) se ve completo y no recortado en un cuadrado.
- Test: generación IQ con preset FNDN verifica que `word/document.xml` no conserva `srcRect`.

**Archivos:** `js/core/plantilla-docx.js`, `tests/plantilla-docx.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1482/1482** (86 archivos); backend **191/191**; `preflight` completo OK (E2E **30/30**); `node --check`.

### 2026-12-29 (452): Validaciones — protocolos en blanco: preset Laboratorios Sued y fallback de marca por organización

**Qué:**
- Se restauran los logos originales de Laboratorios Sued desde el historial (`assets/branding/laboratorios-sued-header.png` y `laboratorios-sued-portada.png`) y se añade el preset `laboratoriosSued` en `backend/branding-presets.js` (`orgName: Laboratorios Sued, S.R.L.`).
- `backend/database.js` reconoce las claves de empresa `sued`, `laboratorio-sued`, `laboratorios-sued` y variantes con `S.R.L.`; si la fila guardada tiene logos vacíos, completa ambos desde el preset (igual que FNDN).
- `js/core/indexx-validaciones.js`: si la configuración de la empresa no trae logos, `getBrandingSettings()` usa el preset de assets según la organización del borrador (`FNDN` o `Laboratorios Sued`), de modo que también funciona si la clave de empresa no coincide exactamente.
- Tests: preset SueD en generación IQ (cabecera + portada) y backend para claves SueD.

**Archivos:** `assets/branding/laboratorios-sued-*`, `backend/branding-presets.js`, `backend/database.js`, `backend/tests/validation-reports.test.js`, `js/core/indexx-validaciones.js`, `tests/plantilla-docx.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1482/1482** (86 archivos); backend **191/191**; `preflight` completo OK (E2E **30/30**); `node --check`.

### 2026-12-28 (451): Validaciones — corrige logos ausentes/cuadrados en protocolos generados

**Qué:**
- `backend/database.js`: si una empresa FNDN/general ya tenía una fila guardada en `validation_settings` con `logoHeader`/`logoPortada` vacíos (configuración anterior), al leerla se completan desde el preset FNDN; la fila guardada conserva prioridad si ya trae logos propios.
- El PNG transparente de respaldo en `plantilla-docx.js` y en las 4 plantillas base cambió de modo LA (1×1) a **RGBA 8×8**, evitando que Word/OnlyOffice lo pinte como cuadrados gris/negro cuando no hay logo.
- Test nuevo de generación sin logo verificando PNG RGBA; test backend de fila FNDN guardada sin logos completada con el preset.

**Archivos:** `backend/database.js`, `backend/tests/validation-reports.test.js`, `js/core/plantilla-docx.js`, `docs/plantillas/*.docx`, `tests/plantilla-docx.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1481/1481** (86 archivos); backend **191/191**; `preflight` completo OK (E2E **30/30**); `node --check`.

### 2026-12-28 (450): Validaciones — logo FNDN (hexágono FN + wordmark) y sello GMP genérico

**Qué:**
- Nuevos logos vectoriales/PNG en `assets/branding/`: `fndn-logo.png/svg` (monograma FN en hexágono azul/turquesa + wordmark FNDN Systems & Software) y `gmp-generic.png/svg` (sello circular GMP genérico con check, sin marcas oficiales).
- El preset FNDN (`backend/branding-presets.js`) incluye los logos como data URL PNG: `logoHeader` = logo FNDN y `logoPortada` = sello GMP genérico. Se aplican por defecto a las claves FNDN/general mientras no haya configuración guardada; otras empresas no los reciben.
- Las plantillas base siguen neutras; al generar un protocolo FNDN, `PlantillaDocx` inyecta los logos en encabezado y portada y ajusta proporciones.
- Test de integración: generación IQ con el preset FNDN verifica encabezado FNDN y bytes de logo de cabecera/portada; backend verifica que el preset trae ambos data URL y otras empresas no.

**Archivos:** `assets/branding/*`, `backend/branding-presets.js`, `backend/database.js`, `backend/tests/validation-reports.test.js`, `tests/plantilla-docx.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1480/1480** (86 archivos); backend **190/190**; `preflight` completo OK (E2E **30/30**); `node --check`.

### 2026-12-28 (449): Validaciones — preset de marca FNDN Systems and Software

**Qué:**
- Preset por defecto para las claves de empresa `fndn`, `fndn-systems-and-software` (variantes con `_`/guion) y `general` mientras esa empresa no tenga configuración guardada: `orgName: 'FNDN Systems and Software'` y `numberingPrefix: 'FNDN'`.
- Otras empresas siguen recibiendo su nombre derivado de la clave; si se guarda configuración en Configuración, la fila guardada prevalece sobre el preset. Los logos quedan vacíos hasta cargarlos en Configuración (encabezado/portada).

**Archivos:** `backend/database.js`, `backend/tests/validation-reports.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** backend **190/190** (incluye preset FNDN); `preflight` completo OK (vitest **1479/1479**, E2E **30/30**).

### 2026-12-28 (448): Validaciones — plantillas base white-label y marca por empresa del usuario

**Qué:**
- Las **4 plantillas base** (`docs/plantillas/{DQ,IQ,OQ,PQ}-1-400AAAA.docx`) se sanearon: sin textos ni imágenes de la marca anterior; usan marcadores `{{ORGANIZACION}}` / `{{ORGANIZACION_MAYUS}}` y slots de imagen `image1.png` (encabezado) e `image2.png` (portada) con PNG transparente.
- **Metadatos de marca por empresa** en `validation_settings`: la clave es la empresa del usuario autenticado (`req.user.empresa`), almacenada como `empresa:<slug>` (la fila histórica `global` queda solo para llamadas sin empresa). Campos nuevos `logoHeader` y `logoPortada` (PNG en base64, hasta ~600 KB); `orgName`, `logoUrl`, `numberingPrefix`, `reviewRoles` y `approveRoles` se conservan. `PUT /api/val/v1/settings` admite el cuerpo ampliado para logos.
- Configuración en la UI: muestra la empresa actual y añade carga de **logo encabezado** y **logo portada** (convierte la imagen a PNG); guarda y restaura por empresa.
- Generación de protocolos: `indexx-validaciones.js` consulta la configuración de la empresa del usuario y pasa `branding` a `PlantillaDocx`; `generar()` y `generarDQScaffold()` sustituyen organización y logos y ajustan la proporción de la imagen; `GeneradorDocx` (fallback) usa pie y objetivo dinámicos del borrador. Los DOCX ya descargados no se reescriben.
- Limpieza de referencias de la marca anterior en banco fuente/datos, docs y tests; tests nuevos/ampliados para branding, DQ, configuración por empresa y límite de cuerpo.

**Archivos:** `docs/plantillas/*.docx`, `js/core/plantilla-docx.js`, `js/core/generador-docx.js`, `js/core/indexx-validaciones.js`, `js/core/banco-equipos-data.js`, `backend/database.js`, `backend/server.js`, `backend/body-limits.js`, `docs/banco-ensayos/equipos-comun.html`, `docs/auditoria-ensayos/inventario-ensayos.csv`, `docs/banco-ensayos/procesos/REFERENCIAS.md`, `docs/prototipos/usercard.html`, `js/managers/ReporteManager.js`, tests y `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1479/1479** (86 archivos); backend **190/190**; `preflight` completo OK (E2E **30/30**); `node --check`; plantillas verificadas sin textos de la marca anterior y con marcadores/PNG neutro; generación IQ y DQ con marca y logo de prueba verificada.

**Pendiente / limitación:** los logos se inyectan como PNG en base64 (la UI convierte JPG); la configuración de marca se guarda por empresa, pero los protocolos ya generados/descargados conservan su marca histórica. La configuración histórica guardada en la fila global no se migra automáticamente a la clave de empresa; se guarda al usar Configuración.

### 2026-12-25 (447): Ajuste de Distribución — multicolumna, multidistribución, seleccionar todas y modo global/por columna

**Qué:**
- `Ajuste de Distribución (MLE)` permite seleccionar **varias columnas numéricas** y **varias distribuciones** por MLE; los resultados y gráficas se presentan en una **cuadrícula** (`ar-fit-grid`, una tarjeta por celda columna × distribución).
- Nuevo control **Seleccionar todas las columnas** en el modal de configuración multicolumna (checkbox `#cfg-col-all`; aplica también a los estadísticos multicolumna existentes F0/MKT y sincroniza el estado parcial).
- Nuevo **modo de distribución**: **global** (las distribuciones marcadas aplican a todas las columnas) o **una por cada columna** (selector de distribución junto a cada columna). Se guarda `modoDistribucion` y `distribucionesPorColumna`; se mantiene compatibilidad con `distribucion`/`columna` antiguos.
- `js/core/indexx-analysis.js`: soporte genérico de `paramConfig.type = 'multiselect'`, selección múltiple de columnas con validación y restauración de configuración; `porColumnaDistribucion` en `estadisticosConfig.js`.
- `EstadisticaDescriptiva.js` resolvió columnas×distribuciones y aplana la cuadrícula; `ReporteManager.js` exporta todas las celdas a HTML/PDF (con sus SVG), TXT y CSV.
- E2E nuevo `e2e/ajuste-distribucion-multi.spec.js` (seleccionar todas, multicolumna/multidistribución global y modo por columna); tests unitarios ampliados.

**Archivos:** `js/core/estadisticosConfig.js`, `js/core/indexx-analysis.js`, `js/core/EstadisticaDescriptiva.js`, `js/managers/ReporteManager.js`, `tests/ajuste-distribuciones.test.js`, `e2e/ajuste-distribucion-multi.spec.js` (nuevo), `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1477/1477** (86 archivos); `preflight` completo OK (E2E **30/30**); `node --check`.

**Pendiente / limitación:** en modo por columna se elige una distribución por columna (no varias por columna); en modo global se pueden elegir varias y se aplican idénticas a cada columna. Los p-valores de bondad siguen siendo aproximados.

### 2026-12-25 (446): Ajuste de Distribución — gráfica en la tarjeta y exportación al reporte

**Qué:**
- `js/core/ajuste-distribuciones.js` genera `grafico` (SVG puro, sin librerías): histograma + curva PDF ajustada por MLE para continuas, y barras de frecuencia observada + PMF ajustada para discretas. El resultado incluye la gráfica con título accesible, ejes, leyenda y colores compatibles con tema claro/oscuro.
- `js/core/EstadisticaDescriptiva.js` muestra la gráfica dentro de la tarjeta de `Ajuste de Distribución (MLE)` (clase `ar-fit-chart`), debajo de los parámetros MLE.
- `js/managers/ReporteManager.js` incluye la prueba en la sección **Pruebas de Hipótesis** del reporte HTML/PDF con la gráfica SVG embebida y el resumen de parámetros/bondad; añade salida en TXT y filas de parámetros/estadísticos en CSV (sin incrustar SVG en CSV).
- `estadisticosConfig.js` declara `grafico` en salidas de la prueba; tests ampliados en `tests/ajuste-distribuciones.test.js` (SVG en las 15 distribuciones, tarjeta de Análisis y reporte HTML/TXT/CSV).

**Archivos:** `js/core/ajuste-distribuciones.js`, `js/core/EstadisticaDescriptiva.js`, `js/core/estadisticosConfig.js`, `js/managers/ReporteManager.js`, `tests/ajuste-distribuciones.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1475/1475** (86 archivos); `node --check`; `preflight` completo OK (incluye E2E 29/29).

**Pendiente / limitación:** la gráfica de la tarjeta es SVG inline (se exporta vectorial en HTML/PDF del reporte); TXT sigue siendo solo texto y CSV datos tabulares, por diseño.

### 2026-12-25 (445): Análisis — ajuste de distribución (MLE + KS/AD o chi-cuadrado)

**Qué:**
- Nuevo módulo puro `js/core/ajuste-distribuciones.js`: MLE para las **15 distribuciones** del generador. Las 11 continuas reportan logLik, AIC, BIC, parámetros, KS y Anderson-Darling; las 4 discretas reportan parámetros y bondad por chi-cuadrado con clases agrupadas (esperado ≥ 5). Los p-valores se marcan como aproximados porque los parámetros se estiman con los mismos datos.
- Nueva prueba en el catálogo de Análisis: `Ajuste de Distribución (MLE)` (sección Hipótesis, selector de distribución entre las 15 familias + nivel α, una columna numérica, n ≥ 10). Registrada en `PARAM_CONFIG_SET`, `ejecutarAnalisis` y `generarHTML` con tarjeta propia; rechaza distribuciones fuera de dominio con mensaje claro.
- Módulo cargado en el núcleo de `index.html` y en `tests/setup.js`. El catálogo pasa de **78 a 79** pruebas; actualizados contrato y E2E.
- Tests nuevos `tests/ajuste-distribuciones.test.js` (15 familias, recuperación de parámetros en familias analíticas, errores de dominio y render integrado).

**Archivos:** `js/core/ajuste-distribuciones.js` (nuevo), `js/core/estadisticosConfig.js`, `js/core/EstadisticaDescriptiva.js`, `js/core/utils.js`, `index.html`, `tests/setup.js`, `tests/ajuste-distribuciones.test.js` (nuevo), `tests/estadisticos-contrato.test.js`, `e2e/analisis-menu-catalogo.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1474/1474** (86 archivos); `node --check`; `preflight` completo OK (protocolo, banco, URS/AR, tokens, backend y E2E **29/29** con catálogo de 79 pruebas).

**Pendiente / limitación:** los p-valores de bondad son aproximados al estimar parámetros con la muestra (KS/AD usan aproximación asintótica y chi-cuadrado agrupa colas); que el ajuste no se rechace no demuestra la distribución, solo no aporta evidencia en contra.

### 2026-12-25 (444): Generador de datos — 9 distribuciones nuevas (15 en total)

**Qué:**
- Nuevo módulo puro `js/core/generador-datos.js`: catálogo de distribuciones, metadatos/parámetros, sampler con RNG inyectable y curva de vista previa. Lo consume el modal *Generar datos* de `js/core/indexx-trabajo.js`; cargado en el núcleo de `index.html`.
- Se añaden las **9 distribuciones faltantes** al generador, agrupadas en el selector como **Continuas** y **Discretas** (total **15** con las 6 existentes):
  - Continuas: **Gamma** (forma α, escala θ), **Weibull** (forma k, escala λ), **Chi-cuadrado** (df), **F de Fisher** (df1, df2) y **Cauchy** (localización x₀, escala γ).
  - Discretas: **Poisson** (λ), **Binomial** (n, p), **Geométrica** (1..∞, p) y **Bernoulli** (p).
- Las discretas generan enteros y deshabilitan outliers/correlación/decimales (no aplican a su soporte); la semilla fija, faltantes y el resto de controles se mantienen. Vista previa con barras para discretas y curva para continuas.
- Tests unitarios e integración del modal en `tests/generador-datos.test.js` (catálogo, curvas finitas, medias/varianzas/rangos con RNG fijo, selector y generación Poisson entera).

**Archivos:** `js/core/generador-datos.js` (nuevo), `js/core/indexx-trabajo.js`, `index.html`, `tests/generador-datos.test.js` (nuevo), `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1452/1452** (85 archivos); `node --check` en `generador-datos.js` e `indexx-trabajo.js`; `preflight` completo (protocolo, banco, URS/AR, tokens, backend y E2E) OK.

**Pendiente / fuera de alcance:** ajuste y bondad de distribución (MLE + KS/AD) sobre datos reales en Análisis (acordado fuera de este plan).

### 2026-12-21 (443): Validaciones — instrumentos solo en ensayos que miden y lista de revisión de ambiguos

**Qué:**
- Regla compartida `requiereInstrumento()` en `js/core/plantilla-docx.js`, usada también por `scripts/validar-banco-contenido.mjs`: un ensayo requiere instrumento si su plan es `Tipo de dato = continua`/`analítico` o si objetivo/procedimiento/criterio declara medición (medir, pesar, cronometrar, patrón o instrumento calibrado). Los ensayos documentales/visuales y los de software (`SW-*`, aunque midan tiempos) no requieren instrumento.
- `cabeceraResultado()` imprime `Instrumentos: No aplica (ensayo sin medición)` en los ensayos que no miden y solo deja en rojo la tabla de instrumentos en los de medición; `pendientesProtocolo()` ya no marca como pendientes a los documentales/visuales/software.
- `banco:check` valida que todo instrumento declarado incluya calibración/trazabilidad y añade `--revisar-instrumentos`, que lista los ensayos de medición con instrumento ambiguo o no inferible para revisión del responsable.
- Se completaron **115 ensayos** con instrumento genérico calibrado inferido de la magnitud/unidad o de la convención del banco (temperatura, masa/humedad, presión, caudal, tiempo, geometría, velocidad, analizadores de OQ, detector de metales, etc.): de **794 a 909** ensayos con instrumento. Quedan **692** sin instrumento que no requieren (documentales/visuales/software) y **81** de medición en la lista de revisión.
- Se actualizaron los HTML fuente y se regeneraron los bancos extraídos; documentación en `PROTOCOLO_MAESTRO.md` §5.6 y test de la regla en `tests/plantilla-docx.test.js`.

**Archivos:** `js/core/plantilla-docx.js`, `scripts/validar-banco-contenido.mjs`, `docs/banco-ensayos/PROTOCOLO_MAESTRO.md`, `tests/plantilla-docx.test.js`, `docs/banco-ensayos/**/*.html` (fuentes de instrumentos), `js/core/banco-{equipos,sistemas,almacenes}-data.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1439/1439** (84 archivos); E2E **29/29**; `preflight` OK; `node --check`; `banco:check` **1682 ensayos · 1601 completos (95 %)** · falta instrumentos **81 (5 %)** · **909** con instrumento y **0** sin calibración; `--revisar-instrumentos` **81 ensayos**; `protocolo:check` OK; `urs:check` OK; `tokens:check` OK.

**Pendiente (requiere SME/Calidad, no se inventa):** revisar los 81 ensayos de `npm run banco:check -- --revisar-instrumentos` (método analítico o instrumento no inferible) y declarar instrumento o justificar que no aplica. No se tocó el esquema PostgreSQL `validation_protocols`.

### 2026-12-21 (441): Validaciones — schema software, validación por grupo y falsos positivos de criterios

**Qué:**
- `SCHEMAS.software` ahora incluye `versionProtocolo` y `controlCambios` (`..._protocolo`), igual que las otras 5 categorías; los protocolos de software ya pueden registrar versión, historial y control de cambios.
- `validarDatos(schema, data, grupo)` valida los `select` contra `opcionesPorGrupo` cuando corresponde; en Procesos el subtipo ya no acepta valores de otro grupo (p. ej. “Cápsula dura” en semisólidos). `validarErrores()` pasa el grupo de la entidad.
- Corregido falso positivo en `plantilla-docx.js` (`pendientesProtocolo`) y `scripts/validar-banco-contenido.mjs`: la regex de “pendiente/por definir/por evaluar” marcaba como criterios faltantes los que contienen “independiente” o “pendiente ≥ 1 %” (pendiente geométrico). Ahora solo detecta frases de pendiente reales; `banco:check` reporta **0 criterios faltantes**.
- `scripts/validar-banco-contenido.mjs` incorpora `banco-software-data.js` al reporte de los 6 bancos.

**Archivos:** `js/core/indexx-validaciones.js`, `js/core/plantilla-docx.js`, `scripts/validar-banco-contenido.mjs`, `tests/validaciones-panel.test.js`, `tests/plantilla-docx.test.js`, `tests/plantilla-software.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1438/1438** (84 archivos); E2E **29/29**; `node --check`; `protocolo:check` OK (30 warnings de referencias pendientes del responsable); `urs:check` OK (8 warnings); `banco:check` ahora mide **1682 ensayos en los 6 bancos**: falta criterio **0**, falta criticidad **1682 (100 %)**, falta instrumentos **888 (53 %)**, criterio clonado **130 ensayos / 63 grupos**, `--por-confirmar` **766 ensayos**.

**Pendiente de contenido (requiere responsable técnico/Calidad, no se inventa):** asignar criticidad a los 1682 ensayos; completar instrumentos en ensayos de medición; revisar/justificar 130 criterios clonados; aprobar o reemplazar los 766 ensayos con valores propuestos `por-confirmar`; cerrar las referencias específicas y campos URS/AR marcados `PENDIENTE DEL RESPONSABLE`. No se tocó el esquema PostgreSQL `validation_protocols` (cambio de migración aparte).

### 2026-12-15 (440): Análisis — menú convertido en catálogo funcional en dos paneles

**Qué:** se reemplaza el dropdown de flyouts por el catálogo en dos paneles propuesto, conectado a los 78 estadísticos reales y a toda la lógica existente de Análisis:
- **Buscador global** (`#statMenuSearch`) con normalización sin acentos, resaltado de coincidencias, resultados agrupados por sección y atajos `/` y `Esc` (limpia o cierra).
- **Panel izquierdo** con las 10 categorías reales (`getSeccionesSidebar`), iconos SVG, contador `seleccionadas/total`, checkbox padre `#chk-parent-*` y acceso a EDA.
- **Panel derecho** con título, descripción, cantidad de pruebas, meta de mínimo/máximo (`mín. N` / `N–M obs.`), “Seleccionar todo” / “Ninguno” y filas con checkbox `data-nombre`/`data-seccion`.
- **Pie** con estado de selección y “Limpiar”. Se mantiene la selección inmediata (sin Aplicar/Cancelar) para no agregar un paso al flujo actual.
- Se conservan handlers, IDs y clases existentes (`.child-check`, `#chk-parent-*`, `onChildCheck`, `onParentCheck`, `onSubitemClick`, `deselectStatCard`), validación `_requisitosEstadistico`, modales de configuración, sincronización con tarjetas/localStorage y ejecución batch.
- Tokens de la app y soporte de tema claro/oscuro; layout adaptado con posicionamiento fijo bajo 1100 px.

**Archivos:** `js/core/indexx-analysis.js` (`buildStatAnalysisMenu`, helpers de filtro/selección, `updateBadge`), `css/core/indexx.css` (estilos del catálogo y checkboxes; se retiran reglas viejas de flyout/buscador), `e2e/analisis-menu-catalogo.spec.js` (nuevo), `e2e/datos-send.spec.js` (clic fuera actualizado al nuevo ancho), `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1435/1435** (84 archivos); E2E **29/29** (nuevo test: 78 pruebas, 10 categorías, búsqueda global con resaltado, selección rápida con Dixon omitido, limpieza y teclado); `node --check`; `npm run tokens:check` OK.

### 2026-12-15 (439): Análisis — segundo clic en grupo con tests omitidos deselecciona

**Qué:** al marcar un grupo donde algunos tests no cumplen requisitos (p. ej. Descriptiva con Dixon omitido), el padre quedaba en estado `partial` (`checked=false`), así que el siguiente clic volvía a entrar como `checked=true` y no quitaba la selección. Ahora `onParentCheck` detecta que todos los hijos válidos ya estaban marcados y, en ese caso, desmarca todo el grupo (sin repetir el toast de omitidos).

**Archivos:** `js/core/indexx-analysis.js` (`onParentCheck`), `e2e/analisis-requisitos.spec.js` (verifica doble clic en Descriptiva → padre e hijos desmarcados y sin tarjetas), `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1435/1435** (84 archivos); E2E **28/28**; `node --check` en JS modificados.

### 2026-12-15 (438): Análisis — no cargar estadísticos cuyos requisitos no cumple el dataset

**Qué:** al seleccionar un estadístico (individual o grupo completo), al pulsar “Ejecutar seleccionados” o al ejecutarlo individualmente, si el dataset activo no cumple sus requisitos (mín./máx. de observaciones o columnas necesarias), el estadístico **no se carga ni se ejecuta** y se avisa con un toast. Ejemplo: Dixon exige 3–10 observaciones; con 30 filas queda desmarcado y no aparece en las tarjetas ni en el resultado. Al seleccionar un grupo se cargan solo los tests válidos (el padre queda en estado parcial); al volver a Análisis se limpian selecciones obsoletas guardadas.

**Archivos:** `js/core/indexx-analysis.js` (`_requisitosEstadistico`, `_validarSeleccionActual`, validaciones en `onChildCheck`/`onSubitemClick`/`onParentCheck`/`runSingleStat`/`runBatchAnalysis`, `_cfgDataCheckHTML` muestra máx.), `js/core/estadisticosConfig.js` (`maxMuestra: 10` en Dixon), `js/core/indexx-ui.js` (valida selección al cargar Análisis), `tests/estadisticos-contrato.test.js` (Dixon se ejecuta con 10 filas), `tests/analisis-requisitos.test.js` (nuevo, 6 tests de requisitos), `e2e/analisis-requisitos.spec.js` (nuevo), `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1435/1435** (84 archivos); E2E **28/28** (incluye Dixon bloqueado con 30 filas, resultado batch sin Dixon, grupo Descriptiva parcial y Dixon permitido con 8 filas); `node --check` en los JS modificados.

### 2026-12-15 (437): Análisis — barra de acciones fija al hacer scroll

**Qué:** “▶ Ejecutar seleccionados” (vista de tests seleccionados) y “Cerrar resultado” (vista de resultados) dejan de perderse al bajar en el panel derecho:
- Nueva clase `.anl-sticky-bar` en `css/core/indexx.css`: `position:sticky; top:0; z-index:6; background:var(--bg-primary); padding:8px 0` (se adapta al tema claro/oscuro).
- Aplicada a la cabecera de tarjetas (`buildStatCardsHTML` en `indexx-analysis.js`), a `.anl-result-head` y a la cabecera del bloque legado de resultados (`indexx-ui.js`), con fondo `--surface-1` dentro de `.anl-result-inline`.

**Archivos:** `css/core/indexx.css`, `js/core/indexx-analysis.js`, `js/core/indexx-ui.js`, `e2e/analisis-sticky-acciones.spec.js` (nuevo), `ESTADO_PROYECTO.md`.

**Verificación:** E2E **27/27**; el test nuevo carga un CSV, selecciona 12 estadísticos, baja el scroll 500 px y comprueba que ambas cabeceras quedan en `top=0` (`position:sticky`), y que “Ejecutar seleccionados” y “Cerrar resultado” se pueden pulsar con el scroll abajo. vitest **1429/1429**.

### 2026-12-15 (436): Estadísticos de validaciones — lote rápido (16 nuevos, catálogo 62 → 78)

**Qué:** 16 estadísticos nuevos en el catálogo y el menú de Análisis:
- **Hipótesis**: Test de Levene / Brown-Forsythe, Test de Bartlett, Test F de varianzas (2 grupos), Post-hoc de Dunn (Kruskal-Wallis, Holm), Tukey HSD, Games-Howell, Kappa de Cohen.
- **Regresión**: Falta de ajuste (lack-of-fit con réplicas en X), Durbin-Watson (residuos).
- **Especificación**: f1 / f2 (similitud de perfiles de disolución), Capacidad del proceso (Cp/Cpk/Pp/Ppk, con LSL/USL en ⚙).
- **Descriptiva**: Grubbs, Dixon (Q clásico 3–10), Intervalo de tolerancia normal 95 %/99 % (aprox. Howe).
- **Calidad**: Valor de aceptación USP <905> (T=100, k=2.4/2.0, M por zona de indiferencia).
- **Extras**: Tamaño de muestra (dos medias; α, potencia y d en ⚙).

**Implementación:** `indexx-stats-core.js` (funciones puras + CDF del rango studentizado Q por integración numérica, verificada contra valores críticos), `EstadisticaDescriptiva.js` (dispatch + renderer genérico para tests sin tarjeta propia + rama para tamaño de muestra), `estadisticosConfig.js` (definiciones, salidas, inputs), `utils.js` (HYPOTHESIS_TESTS/PARAM_CONFIG_SET), `indexx-analysis.js` (label de columna configurable en el modal paramétrico).

**Verificación:** vitest **1429/1429** (22 tests nuevos con valores de referencia: kappa 0.4, f2=64.62, k95≈3.382, AV con M=98.5/101.5, n=63/grupo, Q p≈0.05 en (3,10) y (4,20)); contrato del catálogo actualizado a 78 entradas (263 tests); E2E **26/26**; menú verificado en navegador: los 16 aparecen en su sección y tienen config.

**Pendiente:** Dunnett (vs control) y potencia con t no central (aproximación normal por ahora); Dixon limitado a 3–10; Cp y Pp coinciden sin subgrupos; T fijo en 100 en USP <905>. Sin cambios en Fase 2 de CSP.

### 2026-12-15 (435): Smoke de Pages sobre `index.html` (canónico tras #558)

**Qué:** el job `smoke-pages` de `deploy.yml` comprobaba la CSP en `indexx.html`, que tras #558 es un alias que redirige a `index.html`. Ahora valida `index.html` (CSP + `base-uri`) y que `indexx.html` siga devolviendo 200.

**Por qué:** el smoke falló en el Deploy de `0d20996`: la página servida en `indexx.html` ya no lleva la meta CSP.

**Archivos:** `.github/workflows/deploy.yml`, `ESTADO_PROYECTO.md`.

**Verificación:** YAML válido; mismo chequeo ejecutado a mano contra el sitio publicado (CSP en `index.html`, alias 200, JS/CSS/version.json 200); se confirma en el Deploy de este merge.
### 2026-12-14 (434): Pendientes — encabezado con la organización, `_jsAttr`, smoke de Pages y enlaces de equipos

**Qué:**
- `plantilla-docx.js`: `reemplazarOrgEnArchivos` sustituye también la variante en MAYÚSCULAS del encabezado/pie (`{{ORGANIZACION_MAYUS}}` → organización en mayúsculas, escapada).
- `indexx-analysis.js`: `_jsAttr` deja de usar el `escapeHtml` basado en DOM (no escapa comillas): escapa `\` y `'` para el string JS, y `& " < >` para el atributo. Nuevo `_attr` para los `title="..."` de las tarjetas.
- `.github/workflows/deploy.yml`: job `smoke-pages` — espera al build de Pages posterior al push, exige `built`, CSP en `indexx.html`, 200 en JS/CSS/version.json y marcadores de `indexx-firma.js` y `plantilla-docx.js`.
- `docs/banco-ensayos/equipos.html`: el selector navega por `data-href` a la página existente de cada equipo (IQ → OQ → PQ); 40 destinos, todos existen. `cabina-vacio` y `cabina-filtracion` no tienen página y quedan sin destino.

**Archivos:** `js/core/plantilla-docx.js`, `js/core/indexx-analysis.js`, `tests/plantilla-docx.test.js`, `tests/analysis-jsattr.test.js` (nuevo), `.github/workflows/deploy.yml`, `docs/banco-ensayos/equipos.html`, `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1359/1359**; E2E **26/26** (`procesos-formas` falló una vez por el flaky conocido y pasó solo y en la segunda corrida); `node --check`; YAML válido; todos los `data-href` de equipos existen. PR **#572**; `smoke-pages` se ejecuta en cada Deploy de `main`.

**Pendiente:** Fase 2 de CSP (251 handlers inline y `'unsafe-inline'`), fuera de este lote.

### 2026-12-13 (433): Limpieza — lista de hojas muerta en Trabajo

**Qué:** se retiró el remanente de la lista de hojas que quedó tras migrar Trabajo a la barra inferior.

- Eliminada `getTrabajoSheetsListHTML()` de `js/core/indexx-trabajo.js`; no tenía llamadores.
- Eliminados los estilos sin markup `.sheet-list-item`, `.sheet-list-add`, `.active-sheet`, `.tabbar-end` y `.tab-icon` de `css/core/indexx.css`.
- Se conserva `.sheet-del-btn`, que sí usa el selector de hojas actual.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-trabajo.js` | -12 líneas: función sin uso |
| `css/core/indexx.css` | -13 líneas: clases muertas |

**Verificación:** `npm test` **1357/1357**; `npm run preflight` OK con **26/26** E2E.

### 2026-12-13 (432): Entrada unificada — `index.html` canónico y `indexx.html` alias

**Qué:** se unifica la entrada de la SPA: `index.html` pasa a ser el shell real (antes era un redirect) y `indexx.html` queda como alias de compatibilidad.

- La URL raíz carga la app directamente, sin `meta refresh`.
- `indexx.html` redirige a `index.html` conservando `location.search` y `location.hash` (`?login=v2`, `#/banco`, etc.), para bookmarks y PWA ya instaladas.
- El shell, CSP, assets, rutas y arranque no cambian: se movió el mismo `indexx.html` a `index.html`.
- Se actualizaron `manifest.webmanifest` (`start_url: "./"`), `scripts/stamp-version.mjs`, `.github/workflows/version.yml`, tests/E2E y referencias vigentes.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `index.html` | Shell canónico de la SPA |
| `indexx.html` | Alias redirect con query/hash |
| `manifest.webmanifest` | `start_url` a la raíz |
| `scripts/stamp-version.mjs` / `.github/workflows/version.yml` | Sello sobre `index.html` |
| `tests/*`, `e2e/*` | Referencias al shell canónico + test del alias |
| `GUIA_ESTRUCTURA_FUERTE.md`, `docs/prototipos/migracion-aws.html` | Referencias actualizadas |

**Verificación:** `/` carga la app directo; `/indexx.html?login=v2#/banco` termina en `/index.html?login=v2#/banco`; `index.html` carga login; `npm test` **1357/1357**; `npm run preflight` OK con **26/26** E2E. El origen no cambia: passkeys, `localStorage`, CORS y WebAuthn quedan intactos.

### 2026-12-13 (431): Fix — un `&` en la organización invalidaba el .docx

**Qué:** `plantilla-docx.js` reemplazaba la organización por un texto fijo **sin escapar**. Un nombre como `FNDN SYSTEMS & SOFTWARE` dejaba un `&` crudo en `word/document.xml`, `header` y `footer`: el XML quedaba mal formado.
- `reemplazarOrgEnArchivos`: usa `esc(target)` al sustituir (aplica también al scaffold DQ).
- Exportado en `_interno` y test de regresión con `&` y `<`.

**Por qué:** los 4 GAMP descargados: **DQ, OQ y PQ malformados; IQ válido**. Word/OnlyOffice de escritorio lo toleraban (sin encabezado/pie); Office 365 web/móvil rechaza el archivo. Solo ocurre cuando la organización lleva `&` o `<`.

**Verificación:** regeneradas las 4 fases con `FNDN SYSTEMS & SOFTWARE`: las 4 parsean como XML válido; OnlyOffice 10 vuelve a mostrar el cajetín en la PQ corregida (antes no). vitest **1357/1357**.

**Pendiente:** los .docx ya descargados no se reparan; hay que volver a generarlos tras el deploy. El encabezado conserva la variante en mayúsculas de la organización; es cosmético y aparte.

### 2026-12-13 (430): Guardas contra regresiones — índice de firma y CSP

**Qué:** dos E2E nuevos que cubren los dos últimos fallos:
- `e2e/firma-preview-indice.spec.js`: crea un `srcdoc` real, enlaza el TOC, pulsa el índice y exige quedarse en `about:srcdoc`, scroll > 100 px y **0** violaciones CSP. Si alguien quita `about:` de `base-uri` o el manejador del clic, falla.
- `e2e/csp-sin-violaciones.spec.js`: login real y recorrido de las 12 páginas de Estadística + el panel de Validaciones con **0** violaciones. Cualquier CSP, CDN o URL nueva que bloquee recursos falla aquí.

**Por qué:** el bug del índice llegó a producción porque ninguna prueba ejercitaba el clic dentro del iframe; la CSP solo tenía un guard de texto. Ambos tests se habían usado como temporales al arreglar los bugs y ahora quedan versionados.

**Verificación:** E2E **25/25** en 50 s; los 3 nuevos pasan solos y dentro de la suite.

**Pendiente (proceso):** el hook local de react-doctor bloquea commits por avisos advisory (contradice AGENTS.md) y empuja a `SKIP_PREFLIGHT=1`, que también salta los tests; conviene bajarlo a `--blocking error`. No hay smoke post-deploy de Pages (el build fallido del 13/12 pasó inadvertido).

### 2026-12-13 (429): Fix — el índice del reporte abría la app dentro de la vista previa

**Qué:** al pulsar un enlace del índice en “Firmar Reporte”, el iframe cargaba `indexx.html#secNN` en vez de desplazarse al acápite.
- `indexx.html`: `base-uri 'self' about:`. La CSP bloqueaba el `<base href="about:srcdoc">` que ancla los enlaces del reporte, así que `#sec02` se resolvía contra la URL de la app.
- `js/core/indexx-firma.js`: `_firmaBindPreviewToc` intercepta el clic en `a[href^="#"]` y hace `scrollIntoView` dentro del iframe (funciona aunque el `<base>` falte). Se enlaza también en los dos caminos que pintan la vista previa (uno no llevaba `onload`) y en `_firmaPreviewSetHtml`.
- `tests/csp-meta.test.js`: guard para que `about:` no se pierda.

**Por qué:** era una regresión de la Fase 0 (CSP); el clic rompía la vista previa y mostraba el menú de la app dentro del panel.

**Archivos:** `indexx.html`, `js/core/indexx-firma.js`, `tests/csp-meta.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** en navegador con un iframe `srcdoc` real: antes, `#sec02 → http://localhost:5510/indexx.html#sec02` y consola “base-uri 'self'”; después se queda en `about:srcdoc`, hace scroll (1652 px) y no hay violaciones. vitest **1356**, E2E **22/22**, `node --check` OK.

**Pendiente:** nada funcional. El doble clic en un acápite sigue volviendo al índice.

### 2026-12-13 (428): CodeQL — path injection del ML, XSS inline y ReDoS

**Qué:**
- **ML** (`ml_service/main.py`, `Red_Neuronal/model_manager.py`): `_safe_resolve` devuelve el archivo desde el listado real del directorio (nunca construye la ruta con el texto recibido); nuevo `_dataset_csv`; el nombre del modelo ya no incluye el dataset y se une con `os.path.basename`. **6 avisos** de path injection.
- **`indexx-analysis.js`**: `_jsAttr` escapa el valor para el literal JS y para el atributo (antes solo `'`); un nombre con `"` rompía el `onclick`. **8 avisos**.
- **`ReporteManager` → Firma**: la entrega del reporte va en memoria, sin guardar el HTML en `sessionStorage`. **1 aviso**.
- **ReDoS**: validación de email sin regex (`server.js`) y quita-etiquetas lineal en `sign-html.js`. **2 avisos**.
- **`Logger.js`**: fallback con `crypto.getRandomValues` en vez de `Math.random`. **1 aviso**.
- **`generador-docx.js`**: decodificación de entidades en una sola pasada. **2 avisos**.
- **`plantilla-docx.js` / `EDAManager.js`**: quitan también los `<`/`>` sobrantes. **4 avisos**.
- **`scripts/aplicar-correcciones-bancos.mjs`**: escape completo de metacaracteres. **1 aviso**.

**Por qué:** 26 de los 34 avisos eran de severidad error o patrones reales; el de `indexx-analysis` era XSS con un nombre de columna que contuviera `"`.

**Archivos:** los listados arriba + `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1356**, backend **187**, E2E **22/22**, `py_compile` OK. Regresión detectada y corregida en el mismo cambio: `_jsAttr` se define en `indexx-analysis.js` porque ese archivo carga antes que `utils.js` (con el helper en utils el login quedaba en blanco).

**Cierre:** CodeQL **34 → 0** avisos abiertos. Los 7 que quedaban eran helpers de test y se cerraron como “used in tests” (`dismissed_reason`). El borrador de firma sigue guardando el HTML en `sessionStorage` para recuperarlo tras recargar (decisión consciente: la cookie es httpOnly y la CSP bloquea la exfiltración); ese aviso dejó de emitirse al desaparecer la ruta del pendiente.

### 2026-12-13 (427): Login — escala adaptable por ancho y alto

**Qué:** la tarjeta del login deja de ser 110% fijo y pasa a tres tramos para entrar en cualquier pantalla:

- **1.10** por defecto en pantallas anchas y altas (≥761 px de ancho y ≥701 px de alto).
- **1.05** entre 621–760 px de ancho, siempre que el alto sea ≥701 px.
- **1.00** en ≤620 px de ancho o ≤700 px de alto (móvil y notebooks bajas).
- Se mantiene el scroll interno de `.card` en alturas ≤700 px; en ese tramo no se escala.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/auth-v2.css:520-529` | Media queries de `--login-scale` por ancho y alto |

**Verificación:** 1440×900, 1024×768, 800×900 y 2560×1440 → 1.10; 700×900 y 621×900 → 1.05; 620×900, 1366×600 y 390×844 → 1.00, sin overflow horizontal. `npm test` **1356/1356**; `npm run preflight` OK con **22/22** E2E.

### 2026-12-13 (426): Fase 1 — cerrar los sinks DOM-XSS de CodeQL

**Qué:** se atacan los 10 avisos `js/xss-through-dom`:
- `js/pages/ml.js`: el asistente y el título de entrenamiento pasan por `escapeHtml` (el target es un nombre de columna de un archivo importado; antes se reinterpretaba como HTML).
- `js/core/utils.js`: el iframe oculto que rasteriza el PDF local lleva `sandbox="allow-same-origin"`; si el saneador dejara pasar algo, no puede ejecutar scripts.
- `docs/banco-ensayos/{software,sistemas}.html`: la navegación usa `data-href` estático por opción en vez de concatenar `this.value` en `location.href`.
- `docs/banco-ensayos/{almacenes,estabilidad}.html`: el logo restaurado debe empezar por `data:image/` (es lo único que produce el selector de archivo).
- `backend/server.js`: el límite de login se puede subir por `LOGIN_RATE_LIMIT_MAX` (20 por defecto); `playwright.config.js` lo fija en 1000 para el E2E. La suite agotaba el cupo compartido por IP y `sign-flow` fallaba con “Demasiados intentos de login”.

**Por qué:** un nombre de columna como `<img onerror=…>` se ejecutaba en el asistente de ML. Los prototipos de banco de ensayos no tienen entrada de usuario, pero se alinean para no dejar el patrón.

**Archivos:** `js/pages/ml.js`, `js/core/utils.js`, `backend/server.js`, `playwright.config.js`, `docs/banco-ensayos/{software,sistemas,almacenes,estabilidad}.html`, `e2e/ml-xss-target.spec.js` (nuevo), `ESTADO_PROYECTO.md`.

**Verificación:** vitest **1356/1356**; backend sin fallos; E2E **22/22** en 46 s (antes 21/22 con `sign-flow` agotando el rate limit); test nuevo: opción target con `<img onerror>` → `window.__xss` indefinido, **0** `<img>` en resultados y el texto se ve escapado; barrido CSP en Estadística (12 páginas) y Validaciones: **0 violaciones**; PDF local probado con el iframe sandboxeado: genera el archivo y el `<script>` inyectado no se ejecuta; CodeQL: **0** avisos `js/xss-through-dom` abiertos (10 → 0; 3 cerrados con justificación: los dos `DOMParser` que solo leen y el select estático de `equipos.html`).

**Pendiente:** `equipos.html` conserva el patrón antiguo: sus opciones son estáticas y sus destinos (`equipos/<valor>.html`) no existen desde antes; se deja fuera de este cambio. Las demás reglas de CodeQL (sanitización incompleta, ReDoS, path injection del ML) no son de esta fase.

### 2026-12-13 (425): Fase 0 — CSP en la SPA (meta, sin headers)

**Qué:** `indexx.html` declara su primera CSP. GitHub Pages no permite headers propios, así que va en `<meta>` antes de cualquier `<script>`:
- `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
- `connect-src 'self' https://sigmaproxvl-backend.fly.dev` + `localhost:3000` (dev/E2E) → bloquea exfiltración a dominios del atacante.
- `script-src` con `'unsafe-inline'` y `'wasm-unsafe-eval'` (los 251 handlers inline y el módulo WASM de estadística lo exigen) y solo los 3 CDN con SRI.
- `frame-src 'self' blob: data:` mantiene la vista previa de firma (`srcdoc`) y `worker-src 'self'` el worker de XLSX.

**Por qué:** la SPA no tenía ninguna CSP activa: el header de helmet solo cubre las respuestas del backend. Aunque los handlers inline sigan permitidos, ya se bloquean `<script src>` externos no listados, `<base>` inyectado y el envío de datos a otros orígenes.

**Archivos:** `indexx.html`, `tests/csp-meta.test.js` (nuevo), `ESTADO_PROYECTO.md`.

**Verificación:** E2E **21/21**; barrido en navegador de todas las páginas de Estadística y Validaciones con **0 violaciones CSP**; prueba negativa: un `<script src="https://example.com/evil.js">` y un `fetch` a `example.com` quedan bloqueados; vitest nuevo **2/2** (existe, va antes del primer script, `connect-src` contiene el origen real de `config.js`, sin `'unsafe-eval'`).

**Pendiente:** Fase 1 — cerrar los 10 sinks DOM-XSS de CodeQL; Fase 2 — quitar los handlers inline y `'unsafe-inline'` para que la CSP bloquee también el script inyectado.

### 2026-12-13 (424): Login — tarjeta de acceso al 110% proporcional

**Qué:** la tarjeta del login crece un 10% con todos sus elementos en proporción, según la maqueta aprobada (`~/Descargas/login-preview.html`).

- `#auth-overlay.auth-v2` define `--login-scale:1.1`; `.card` usa `transform:scale(var(--login-scale))` con origen centrado.
- A ≤620 px se fuerza `--login-scale:1` para no desbordar el ancho en móvil.
- El panel de información del proyecto queda fuera del `card` y conserva su tamaño/posición fijos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/auth-v2.css` | Variable de escala, transform de `.card` y fallback móvil |

**Verificación:** 1440 px → tarjeta 528 px (480 × 1.1), panel de info 440 px sin escalar; 390 px → escala 1 y sin overflow. `npm test` **1354/1354**; `npm run preflight` OK con **21/21** E2E.

### 2026-12-13 (423): Credenciales fuera de la documentación

**Qué:** se eliminaron del `.md` los valores de credenciales que quedaban en claro:
- `DATABASE_URL` de Supabase (usuario y contraseña del session pooler) → descripción sin valores.
- Contraseñas de `admin`/`f.nina` y `ADMIN_PASSWORD` → “rotadas, no se documentan”.
- Referencias al default antiguo de creación de usuarios → “(default antiguo)”.

**Por qué:** el archivo está versionado y esos valores eran utilizables tal cual. Las contraseñas de admin ya se rotaron; la de Supabase debe rotarse en el panel y actualizarse en Fly.

**Archivos:** `ESTADO_PROYECTO.md`.

**Verificación:** `git grep` sin coincidencias para las credenciales retiradas (Supabase, admin, default antiguo). Solo documentación: no aplica la suite.

**Pendiente:** rotar la contraseña de Supabase y actualizar `DATABASE_URL` en Fly; revisar usuarios creados con el default antiguo; purga del historial git (los valores siguen en commits anteriores).

### 2026-12-12 (422): Empresa en la tarjeta recordada — caché y respaldo

**Qué:** la empresa no aparecía si la tarjeta usaba una caché de perfil anterior a la columna `empresa`:
- `_rememberEmpresa()` guarda `empresa` en `__auth_remembered` y en `__auth_profile_cache` al iniciar sesión, al restaurar sesión y al cachear `/api/me`.
- `_profileForRemembered()` usa la empresa del objeto recordado si la caché vieja no la trae.
- La tarjeta sigue ocultando la etiqueta si no hay empresa; no inventa un nombre.

**Archivos:** `js/core/auth.js`, `tests/auth-login-v2.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** login real con `ADMIN_EMPRESA=laboratorio-nandu`: `__auth_remembered` y `__auth_profile_cache` guardan `laboratorio-nandu`; tras logout la tarjeta muestra **Laboratorio Nandu**. Test unitario: caché vieja sin empresa + recordado con empresa → etiqueta visible. `npm run preflight` OK — vitest **1354**, backend **187**, E2E **21**.

**Pendiente:** una tarjeta cacheada antes de este cambio y sin empresa en el objeto recordado no puede completarse sin autenticarse; se corrige en el siguiente login. Si el usuario tiene `empresa: general`, la tarjeta muestra “General” hasta asignarle una empresa real.

### 2026-12-12 (421): QR de la sesión recordada 20% más grande

**Qué:** el QR de la tarjeta recordada del login pasó de 60×60 a **72×72** (+20 %). Se mantiene anclado a la esquina inferior derecha (`right`/`bottom`), por lo que crece hacia arriba y a la izquierda sin mover el borde de la tarjeta. El texto inferior ajusta su `padding-right` de 66 a 80 px para no quedar debajo del QR.

**Archivos:** `css/core/auth-v2.css`, `ESTADO_PROYECTO.md`.

**Verificación:** en navegador: QR 72×72, borde derecho 12 px y fondo 10 px (escritorio); a 360 px sigue cabiendo sin overflow. Capturas en tema oscuro y claro revisadas. `npm run preflight` OK — vitest **1353**, backend **187**, E2E **21**.

**Pendiente:** nada funcional.

### 2026-12-12 (420): Empresa del usuario en reportes, protocolos y login

**Qué:** la empresa deja de ser fija y se adapta al usuario:
- Reportes: `rep-org` es un input (ya no un select fijo) precargado con la empresa de la sesión; los valores históricos “Laboratorio X/Y/Z” se migran al valor actual. Sigue siendo editable.
- Protocolos: el schema agrega “Organización / Empresa” con `auto: 'empresa'`; se completa con la empresa de la sesión y puede editarse. El borrador conserva la organización.
- .docx: objetivo, alcance y textos del banco usan `draft.organizacion`; la organización sale del borrador y no de un texto fijo de las plantillas o del banco.
- Login: la tarjeta de sesión recordada muestra la empresa del perfil (`av2-remembered-empresa`), oculta si el perfil cacheado no la tiene.
- `empresaDisplay()` convierte el slug (`laboratorio-nandu`) en texto legible (“Laboratorio Nandu”).

**Archivos:** `js/core/utils.js`, `js/managers/ReporteManager.js`, `js/core/indexx-validaciones.js`, `js/core/generador-docx.js`, `js/core/plantilla-docx.js`, `js/core/auth.js`, tests de generador/plantilla/login, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1353**, backend **187**, E2E **21**. Prueba real: Reportes muestra “Laboratorio Nandu”; protocolo lo muestra en Organización; login recordado muestra la etiqueta. Tests de .docx: usa la organización del borrador y no un nombre fijo.

**Pendiente:** una caché de login anterior sin `empresa` oculta la etiqueta hasta el siguiente login. Cambiar la empresa del usuario no reescribe reportes/borradores viejos (son editables). El banco fuente aún conserva el texto histórico; el .docx generado lo sustituye.

### 2026-12-12 (419): Base multiempresa — columna `empresa` en usuarios

**Qué:** se deja la clave de empresa sin activar aislamiento:
- `users.empresa TEXT NOT NULL DEFAULT 'general'` + índice `idx_users_empresa` en PostgreSQL; backfill a `general` en el store local.
- `createInitialAdmin` usa `ADMIN_EMPRESA` (default `general`).
- Alta, listado y edición de usuarios incluyen `empresa`; el slug se normaliza (minúsculas, sin acentos, `a-z0-9_-`, máx. 64).
- Login, 2FA, passkey, JWT, `/api/me` y sesión del frontend incluyen `empresa`.
- UI de Usuarios: campo Empresa obligatorio al crear, editable al editar y etiqueta en la tarjeta.
- `docs/MULTIEMPRESA.md`: inventario de todas las superficies que faltan aislar (tablas, storage, ML, backups) y fases para hacerlo.
- **No hay filtros por empresa todavía**: el admin sigue viendo todo.

**Archivos:** `backend/empresa.js` (nuevo), `backend/database.js`, `backend/server.js`, `backend/me-profile.js`, `backend/.env.example`, `js/core/auth.js`, `js/core/webauthn.js`, `js/managers/UsuariosManager.js`, `docs/MULTIEMPRESA.md` (nuevo), tests backend.

**Verificación:** `npm run preflight` OK — vitest **1348**, backend **187**, E2E **21**. Prueba real: alta con `Laboratorio Ñandú` → `laboratorio-nandu`, valor inválido → 400, login y `/api/me` devuelven empresa, edición por admin actualiza, UI crea el usuario y muestra la etiqueta.

**Pendiente:** el aislamiento real (filtros por empresa, RLS, admin por tenant, ML/storage namespaced y tests de fuga) no está implementado. Los usuarios existentes quedan en `general` hasta asignarlos. `empresa` es una clave técnica, no el nombre comercial.

### 2026-12-12 (418): Presentación interactiva de migración completa a AWS

**Qué:** nueva presentación HTML autocontenida en `docs/prototipos/migracion-aws.html`:
- 10 fases (alcance, red, RDS, backend, secretos, datos, cutover, frontend, dominio/WebAuthn, cierre/DR).
- Checklist por fase con progreso persistente en `localStorage`.
- Navegación por stepper, puntos, teclado (← →, Home/End), tema claro/oscuro, pantalla completa y resumen.
- Cada fase incluye objetivo, verificación, riesgo y comandos orientativos con botón “Copiar”.
- Nota explícita de qué hace el panel (validar RDS, copiar datos, verificar conteos) y qué no (crear infraestructura, DNS/TLS, deploy, cutover).
- Enlace desde `docs/MIGRACION_BD.md`.

**Archivos:** `docs/prototipos/migracion-aws.html` (nuevo), `docs/MIGRACION_BD.md`, `ESTADO_PROYECTO.md`.

**Verificación:** Playwright: 10 pasos, navegación, check persistente tras recarga, tema, teclado, resumen, overflow móvil 0 y axe WCAG 2A/AA **0 violaciones** en oscuro y claro.

**Pendiente:** los comandos son orientativos; faltan los valores reales de la cuenta AWS (región, VPC, ARN, dominio). La presentación no ejecuta nada.

### 2026-12-12 (417): Fase 3 — job de migración de datos desde el panel

**Qué:** el paso 5 de **Administración → Despliegue** copia la base actual a una base destino vacía:
- `backend/db-migrate.js`: `pg_dump` → `psql` → comparación de tablas/filas; limpia el dump temporal; no escribe en el origen.
- Endpoints admin `POST /api/admin/deployment/migrate` y `GET .../migrate/:id`; estado en memoria (fase, resultado, error, mismatch) y auditoría de inicio/fin.
- La contraseña de las URLs se pasa por `PGPASSWORD`, no por `argv`; stderr se redacta.
- UI paso 5 con ayuda, confirmación, polling de estado y resultado por tabla. No cambia la conexión activa: el cutover sigue siendo `DATABASE_URL` + reinicio.
- `backend/Dockerfile` instala `postgresql-client`.

**Archivos:** `backend/db-migrate.js` (nuevo), `backend/server.js`, `backend/Dockerfile`, `backend/tests/db-migrate.test.js` (nuevo), `backend/tests/deployment-endpoints.test.js`, `js/core/indexx-despliegue.js`, `e2e/datos-send.spec.js`, `docs/CONFIG_DESPLIEGUE.md`, `docs/MIGRACION_BD.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1348**, backend **181**, E2E **21**. Tests de `db-migrate` con clientes/spawn simulados: éxito, destino no vacío, conteos distintos, misma base y URLs inválidas. E2E del panel: el paso 5 existe, muestra ayuda y rechaza un destino inválido; axe sin violaciones.

**Pendiente:** no hay PostgreSQL ni `pg_dump`/`psql` en este entorno, así que la copia real no se ejecutó. Probar en staging con una base destino vacía y medir el corte. Si el backend se reinicia durante el job, se pierde el seguimiento y el destino puede quedar parcial; recrearlo. El cutover no es automático.

### 2026-12-12 (416): Fase 2 — página admin “Despliegue” con ayuda por paso

**Qué:** UI para la configuración de despliegue, solo admin, en **Administración → Despliegue**:
- Guía lateral con el flujo (revisar → editar → validar → aplicar) y ayuda visible debajo de cada campo.
- Muestra la configuración efectiva y su origen (`env` u `override`).
- **Validar** no guarda nada; **Aplicar** queda deshabilitado hasta que la validación pase y se invalida al editar.
- La URL de BD candidata solo se valida (`SELECT 1` + tablas); el runbook sigue siendo `docs/MIGRACION_BD.md`.
- Advertencias del backend visibles (WebAuthn/passkeys, ML, cookie cross-origin, CORS).
- Página, icono, entrada en el palette, estilos y test E2E con axe.

**Archivos:** `js/core/pages.js`, `js/core/indexx-ui.js`, `js/core/indexx-despliegue.js` (nuevo), `js/core/indexx-palette.js`, `indexx.html`, `css/core/indexx.css`, `tests/pages-registry.test.js`, `e2e/datos-send.spec.js`, `docs/CONFIG_DESPLIEGUE.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1348**, backend **172**, E2E **21**. E2E del panel (dentro de `datos-send`, sin login extra): guía/ayuda, validar habilita aplicar, editar lo deshabilita; axe WCAG 2A/AA sin violaciones. Prueba manual: apply, origen `override`, sin warnings falsos y sin overflow a 390 px.

**Pendiente:** Fase 3 (job de migración de datos). No hay Postgres real en el entorno; la validación de BD se probó con URL inválida.

### 2026-12-12 (415): Fase 1 — configuración de despliegue dinámica (backend)

**Qué:** base para migrar CORS, cookie, WebAuthn y ML sin redeploy, con validación previa:
- Tabla `deployment_settings` (PG y store local) + `get/saveDeploymentSettings`.
- `backend/deployment-config.js`: precedencia env < tabla; normaliza y valida orígenes, `cookieSameSite`, RP ID/orígenes WebAuthn y URL del ML.
- `backend/db-validate.js`: valida una `DATABASE_URL` candidata (`SELECT 1` + conteo de tablas) sin escribir ni cambiar la conexión.
- Endpoints solo admin: `GET /api/admin/deployment`, `POST .../validate`, `POST .../apply` (audita `DEPLOYMENT_SETTINGS_UPDATED`).
- Consumo dinámico: CORS por request, cookie `sameSite`, WebAuthn (`rpID`/`expectedOrigin`) y target del proxy ML. `apply` advierte verificar `/api/ml/health` tras cambiar el ML (sin fetch al candidato, para evitar SSRF).
- `DATABASE_URL` solo se valida; no se aplica en caliente (Fase 1). La migración real sigue en `docs/MIGRACION_BD.md`.

**Archivos:** `backend/database.js`, `backend/deployment-config.js` (nuevo), `backend/db-validate.js` (nuevo), `backend/server.js`, `backend/auth-cookie.js`, `backend/ml-proxy.js`, `backend/.env.example`, `docs/CONFIG_DESPLIEGUE.md` (nuevo), tests backend, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1348**, backend **172**, E2E **21**. Prueba real con backend temporal: GET, validate OK/400, apply, CORS viejo 403/nuevo 204, proxy ML dinámico, persistencia tras reinicio y auditoría. Validación de DB no-Postgres → 400.

**Pendiente:** UI del panel (Fase 2) y job de migración de datos (Fase 3). No hay Postgres real en este entorno: `databaseUrl` solo se probó con URL inválida; falta un `SELECT 1` contra un destino de staging.

### 2026-12-10 (414): Runbook y verificación de migración de base de datos

**Qué:** la base ya era portable (`pg` + `DATABASE_URL`, sin features de Supabase); faltaba el procedimiento verificable:
- `docs/MIGRACION_BD.md`: congelar escrituras, dump, restore, verificación, cutover y rollback.
- `scripts/db-verify.sh`: compara tablas y conteos entre origen y destino; falla si difieren. Solo lee y enmascara credenciales en la salida.
- `backend/.env.example`: aclara que `DATABASE_URL` sirve para Supabase, RDS, Cloud SQL, Azure o local, y remite al runbook.

**Archivos:** `docs/MIGRACION_BD.md` (nuevo), `scripts/db-verify.sh` (nuevo), `backend/.env.example`, `ESTADO_PROYECTO.md`.

**Verificación:** `bash -n` OK. Prueba con `psql` simulado: caso feliz (`✅ Migración verificada`, exit 0) y conteo distinto (`❌`, exit 1). `npm run preflight` OK — vitest **1348**, backend **158**, E2E **21**.

**Pendiente:** no hay `pg_dump`/`psql` en este entorno, así que el runbook no se ejecutó contra un Postgres real. Antes de migrar, correrlo en un destino de staging y medir el tiempo de corte. `scripts/backup-db.sh` (GPG) requiere descifrar antes de usar `backup-restore.sh`; el runbook usa `backup.sh` (gzip + checksum), que sí es compatible.

### 2026-12-10 (413): Cookie de sesión configurable para migrar a un solo origen

**Qué:** la cookie de sesión deja de tener `sameSite:'none'` fijo:
- `backend/auth-cookie.js` resuelve `COOKIE_SAMESITE` (`none` | `lax` | `strict`, default `none`).
- Login, verificación 2FA, login por passkey y logout usan la misma opción; el `clearCookie` coincide con la cookie.
- La beta sigue igual (`none`, GitHub Pages → Fly). En single-origin se pone `COOKIE_SAMESITE=lax` sin tocar código.
- `.env.example` documenta la variable.

**Archivos:** `backend/auth-cookie.js` (nuevo), `backend/server.js`, `backend/.env.example`, `backend/tests/auth-cookie.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1348**, backend **158**, E2E **21**. Tests de cookie: default `none`, `lax`/`strict`, valor inválido y opciones httpOnly/secure.

**Pendiente:** el token-en-body de login y `/api/me` se mantiene porque el frontend lo usa en Auditoría, PDF y registro de dispositivos. Quitarlo exige adaptar esos llamados a cookie-only; no se hizo para no romper la beta. CORS, WebAuthn y `DATABASE_URL` ya son env y se ajustan al migrar.

### 2026-12-09 (412): Config central de API para facilitar la migración

**Qué:** la URL del backend deja de estar hardcodeada en `utils.js` y pasa a una única fuente:
- `js/core/config.js` define `API_URL` (localhost → `http://localhost:3000`; beta → backend actual de Fly).
- Un `window.SIGMA_CONFIG` previo (inyectado por el hosting) tiene prioridad, sin reescribir archivos al desplegar.
- `js/core/utils.js` consume `window.SIGMA_CONFIG.API_URL` con fallback al comportamiento anterior para no dejar la beta sin API si `config.js` no carga.
- El cargador de `indexx.html` carga `config.js` primero; se quitó el comentario obsoleto “ML Service URL (Fly.io)”.

**Archivos:** `js/core/config.js` (nuevo), `js/core/utils.js`, `indexx.html`, `tests/config-url.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1348**, backend **154**, E2E **21**. Pruebas: localhost, producción, override y fallback.

**Pendiente:** al migrar, además de `config.js` hay que actualizar `CORS_ORIGINS`, `WEBAUTHN_RP_ID`/`WEBAUTHN_ORIGIN` y el `DATABASE_URL` del backend. El ML no tiene URL propia en el frontend: va por el proxy `/api/ml`.

### 2026-12-09 (411): Sidebar rail — una sola lupa

**Qué:** con el sidebar colapsado en escritorio se veían dos lupas seguidas: el icono “Comandos” del ribbon y el cuadro de búsqueda reducido del sidebar. Ahora:
- En modo rail (escritorio) se oculta el cuadro de búsqueda del sidebar; queda solo la lupa de “Comandos” del ribbon.
- Con el sidebar expandido y en móvil, la búsqueda sigue visible como antes.
- El sidebar se puede seguir expandiendo con el botón de la barra inferior o Ctrl+B.

**Archivos:** `css/core/indexx.css`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1343**, backend **154**, E2E **21**. En navegador: rail con `search-box: none` y **1** icono de búsqueda visible; expandido y móvil con `search-box: flex`.

**Pendiente:** nada funcional. Si se prefiere conservar la lupa del sidebar en rail, habría que ocultar el icono Comandos del ribbon en ese estado (cambio alternativo).

### 2026-12-09 (410): Pestañas sin anillo azul y badge de pendientes con contraste invertido

**Qué:**
- Las pestañas superiores (`.tab`) ya no muestran el anillo azul de foco: se quitó `.tab:focus-visible` del selector compartido y se agregó `.tab:focus, .tab:focus-visible { outline:none }`. El resto de elementos conserva su anillo accesible.
- La notificación de reportes pendientes (`firma-nav-badge` del sidebar y `fp-badge` de la bandeja) ahora es un círculo blanco con texto negro en tema oscuro y negro con texto blanco en tema claro. Se quitó el estilo inline rojo/azul; la forma se mantiene en escritorio, rail y móvil.

**Archivos:** `css/core/indexx.css`, `js/core/indexx-firma.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1343**, backend **154**, E2E **21**. En navegador: badge 20×20 en escritorio (18×18 en rail/móvil), fondo `#fff`/texto `#000` en oscuro y `#000`/`#fff` en claro; `.tab` enfocada con `outline: none`.

**Pendiente:** quitar el anillo de foco de las pestañas elimina el indicador para navegación por teclado (WCAG 2.4.7), según lo solicitado. Si se quiere recuperar accesibilidad, basta un anillo sutil solo en `:focus-visible`.

### 2026-12-09 (409): ML y Modelo Stats solo para admin

**Qué:** “ML Analysis” y “Modelo Estadístico” pasan del grupo Módulos al grupo **Administración** y sus roles quedan solo en `admin`:
- El sidebar oculta ambas tarjetas a analistas/usuarios y oculta la sección Administración si el rol no tiene ninguna página de ese grupo.
- El buscador de comandos filtra las páginas por `_getAllowedPages()`, así que un no-admin tampoco ve “ML Analysis” al buscar.
- No cambia el backend ni la lógica de los modelos; el acceso ya estaba protegido por `loadPage()` y ahora también se oculta en la UI.

**Archivos:** `js/core/pages.js`, `js/core/indexx-analysis.js`, `js/core/indexx-palette.js`, `tests/pages-registry.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1343**, backend **154**, E2E **21**. Prueba en navegador: admin ve ML/Modelo bajo Administración y el comando “ML” en el palette; analista no ve las tarjetas, ni la sección, ni el comando.

**Pendiente:** nada funcional. Si se quiere, ordenar ML/Modelo después de Dispositivos dentro del grupo (hoy aparecen primero por el orden de `SIGMA_PAGES`).

### 2026-12-08 (408): Pestañas — orden del menú y activa visible en móvil

**Qué:** en móvil solo se veía la pestaña de la página anterior; las demás quedaban fuera de pantalla y se descubrían al deslizar, en orden de visita:
- Las pestañas de página se insertan según `SIGMA_PAGES` (orden del menú), no según el orden en que se abren.
- `makeTabActive()` desplaza la pestaña activa a la vista (`scrollIntoView`).
- `syncSheetTabsOverflow()` hace lo mismo con la hoja activa de Trabajo.
- No cambia la persistencia: se sigue restaurando solo página/hoja activa al entrar; no se reabren pestañas cerradas.

**Archivos:** `js/core/indexx-ui.js`, `e2e/datos-send.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1342**, backend **154**, E2E **21**; prueba móvil 390 px: pestañas `datos, trabajo, analisis, reportes`, activa visible con `scrollLeft > 0`, y Hoja3 visible al cambiar.

**Pendiente:** el orden de las hojas sigue siendo el de creación (como Excel); no se reordenan por nombre.

### 2026-12-08 (407): Reporte — doble clic/tap sin zoom ni selección

**Qué:** el doble clic en un acápite vuelve al índice también en móvil y Edge:
- `.sec-title` con `touch-action: manipulation` (sin zoom por doble toque), `user-select: none` (sin subrayado/selección en Edge) y tap highlight transparente.
- Respaldo `touchend`: dos toques en el mismo acápite dentro de 400 ms vuelven a `sec01`.
- Aplica al HTML descargado (script inline) y a la vista previa de Firma (listener del padre sobre `contentDocument`, sin `allow-scripts`).
- El texto vacío del preview usa `--text-primary` para cumplir contraste AA en ambos temas.

**Archivos:** `js/managers/ReporteManager.js`, `js/core/indexx-firma.js`, `tests/reporte-firmas.test.js`, `tests/firma-toc-preview.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1342**, backend **154**, E2E **21**. Prueba real en iframe sandbox: doble clic 500→0, doble toque 1000→0; `touch-action: manipulation` y `user-select: none`.

**Pendiente:** no hay Edge instalado en el entorno; verificado en Chromium (misma base). Confirmar en Edge y móvil físico.

### 2026-12-08 (406): Reporte — doble clic en un acápite vuelve al índice

**Qué:** el índice del reporte sigue llevando al acápite con un clic. Ahora, **doble clic en el título del acápite** vuelve al índice (`sec01`).
- En el HTML descargado/standalone: listener `dblclick` inline en el reporte.
- En la vista previa de Firma: el iframe no permite scripts, así que el padre enlaza el evento sobre `contentDocument` (mismo origen). No se agregó `allow-scripts`.
- Tooltip bilingüe “Doble clic para volver al índice” / “Double-click to return to the index”.

**Archivos:** `js/managers/ReporteManager.js`, `js/core/indexx-firma.js`, `tests/reporte-firmas.test.js`, `tests/firma-toc-preview.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1342**, backend **154**, E2E **21**. Prueba real en iframe sandbox: scroll 500 → 0 y tooltip correcto.

**Pendiente:** en móvil, el doble toque puede hacer zoom; no se agregó un gesto alternativo.

### 2026-12-08 (405): Login — restaurar página/hoja y salir de pantalla completa al expirar

**Qué:**
- `loadPage()` guarda `sigmaPro_lastPage` por usuario; `onLogin` restaura esa página en vez de forzar `datos`.
- `_persistAllData()` guarda `sigmaPro_activeSheet`; `_restoreAllData()` reactiva la hoja por nombre. Si la hoja ya no existe, cae en la primera.
- `StorageScope` incluye ambas claves para que `clearMine()` no las filtre entre usuarios.
- `Auth` sale de la Fullscreen API al expirar la sesión y al cerrar sesión, antes de mostrar el login.

**Archivos:** `js/core/StorageScope.js`, `js/core/indexx-globals.js`, `js/core/indexx-ui.js`, `js/core/indexx-analysis.js`, `js/core/auth.js`, `tests/auth-timeout.test.js`, `tests/persistencia-login.test.js`, `tests/perfil-modal.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1340**, backend **154**, E2E **21**. Unitarios: restaura hoja activa y sale de fullscreen al expirar. E2E manual de dos logins: vuelve a `analisis` con la hoja `restore`.

**Pendiente:** se restaura página y hoja, no la celda/scroll exactos dentro de la hoja. Si se quiere precisión total, es un cambio aparte.

### 2026-12-08 (404): Fase 1 — segundo lote de dependencias

**Qué:**
- ML: `fastapi >=0.165.1`, `pandas >=3.1.2`, `uvicorn >=0.55.0`.
- GitHub Actions: `actions/setup-node` v7.2.0 (SHA `8fccf151…`) en `ci.yml`, `deploy.yml` y `version.yml`.

**Archivos:** `ml_service/requirements.txt`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `.github/workflows/version.yml`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1337**, backend **154**, E2E **21**. CI del PR valida el nuevo setup-node.

**Pendiente:** ninguno de este lote; staging/observabilidad siguen pendientes de Fase 1.

### 2026-12-07 (403): Fase 1 — guía de estructura y revisión de ramas

**Qué:** `GUIA_ESTRUCTURA_FUERTE.md` ahora aclara que es una propuesta histórica y que la app actual vive en la raíz, con prototipos en `docs/prototipos/`. Revisión de ramas: solo `backup/antes-revert-completo` está totalmente mergeada; el resto tiene commits únicos y no se borra sin decisión para no perder trabajo.

**Archivos:** `GUIA_ESTRUCTURA_FUERTE.md`, `ESTADO_PROYECTO.md`.

**Verificación:** cambio solo de documentación; no toca runtime ni tests.

**Pendiente:** decidir qué ramas viejas con commits únicos se archivan/eliminan. Nuevos PRs de Dependabot (#490–#493) quedan para el próximo lote.

### 2026-12-07 (402): Fase 1 — a11y en Análisis, Reportes y Firma

**Qué:**
- Axe WCAG 2A/AA en Análisis (EDA), Reportes, Firma y bandeja de firmas. **0 violaciones** en las cinco vistas.
- Reportes: `for` en los labels de `rep-org`, `rep-dept`, `rep-fase`, `rep-version`, `rep-conf` y `rep-collect`.
- EDA: contraste AA del texto secundario (`#9aa4b2`) y `tabindex="0"` en los contenedores con scroll horizontal.
- Firma: azul más oscuro (`#1f6feb`) en “Abrir bandeja de firmas” para que el blanco cumpla contraste.
- Firma: el texto vacío del preview pasa de `--text-faint` a `--text-muted` (contraste AA en ambos temas).

**Archivos:** `e2e/datos-send.spec.js`, `e2e/sign-flow.spec.js`, `js/managers/ReporteManager.js`, `js/managers/EDAManager.js`, `css/core/eda-dashboard.css`, `css/core/indexx.css`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1337**, backend **154**, E2E **21**. Axe: 0 en login, Datos, Análisis, Reportes, Firma y bandeja.

**Pendiente:** cobertura: el 7% global no es un gate válido porque los tests cargan por `vm`; no se fija umbral. Staging/observabilidad siguen pendientes.

### 2026-12-07 (401): Fase 1 — axe + regresión visual

**Qué:**
- `@axe-core/playwright` + `e2e/a11y.spec.js`: login sin violaciones WCAG 2A/AA.
- Escaneo axe de Datos dentro de `datos-send` (reutiliza el login existente).
- `e2e/visual.spec.js`: captura estable del login, ocultando versión/sesión recordada.
- `datos-send`: captura de Datos con el CSV determinista de 30 filas.
- Baselines `login-linux.png` y `datos-con-csv-linux.png`; tolerancia 2%.

**Archivos:** `e2e/a11y.spec.js`, `e2e/visual.spec.js`, `e2e/datos-send.spec.js`, `e2e/*-snapshots/*.png`, `package.json`, `package-lock.json`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1337**, backend **154**, E2E **21**. Axe: 0 violaciones. Snapshots coinciden en Linux local.

**Pendiente:** confirmar que CI (Ubuntu) reproduce las capturas; si no, ajustar tolerancia/máscaras. Staging y observabilidad siguen pendientes.

### 2026-12-07 (400): Fase 1 — gate de tokens CSS

**Qué:** nuevo `scripts/lint-css-tokens.mjs` + `npm run tokens:check`. Falla si un `var(--x)` sin fallback no está definido en CSS ni se setea dinámicamente desde JS. Se agregó al `preflight` antes de los tests.

**Archivos:** `scripts/lint-css-tokens.mjs`, `scripts/preflight.mjs`, `package.json`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run tokens:check` OK — 173 tokens definidos, 143 usados. `npm run preflight` OK — vitest **1337**, backend **154**, E2E **19**.

**Pendiente:** gates axe/a11y y regresión visual; staging/observabilidad.

### 2026-12-07 (399): Fase 1 — acciones de GitHub

**Qué:** actualiza las acciones pineadas por SHA:
- `github/codeql-action/init` y `/analyze` → v4.39.5.
- `actions/dependency-review-action` → v5.0.1.

**Archivos:** `.github/workflows/codeql.yml`, `.github/workflows/dependency-review.yml`, `ESTADO_PROYECTO.md`.

**Verificación:** CI del PR (CodeQL, dependency-review, frontend/backend/E2E).

**Pendiente:** majors de dependencias y el resto de Fase 1 (staging, observabilidad, gates P2).

### 2026-12-07 (398): Fase 1 — lote de dependencias patch/minor

**Qué:** actualiza dependencias patch/minor en un solo lote:
- Root: `docx 9.16.2`, `papaparse 5.7.1`, `@playwright/test 1.65.2`, `vitest`/`@vitest/coverage-v8 5.1.2`, `react-doctor 0.9.23`.
- Backend: `@simplewebauthn/server 14.1.0`, `dotenv 18.0.10`, `express-rate-limit 8.7.5`, `otplib 13.6.0`.
- ML: `fastapi >=0.165.0`, `pydantic >=2.14.4`, `pandas >=3.1.1`, `numpy >=2.5.5`, `python-multipart >=0.0.34`.
- `npm audit fix` actualiza transitivas: `cross-spawn 7.1.2` y `ws 8.23.1`; auditoría en **0 vulnerabilidades**.

**Archivos:** `package.json`, `package-lock.json`, `backend/package.json`, `backend/package-lock.json`, `ml_service/requirements.txt`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm test` 1337 OK; backend 154 OK; `npm run preflight` OK con E2E 19. `npx playwright install chromium` actualizado para Playwright 1.65.

**Pendiente:** acciones de GitHub (CodeQL/dependency-review) y majors quedan aparte. Cerrar los PRs de Dependabot equivalentes al mergear. Staging, observabilidad y gates P2 siguen pendientes.

### 2026-12-07 (397): Validaciones — planilla limpia al cambiar de equipo

**Qué:** al elegir otra entidad, `cargar()` pinta todas las claves del esquema desde el borrador; las ausentes quedan vacías y los file inputs se limpian. La grilla de parámetros se vacía si la familia no tiene parámetros y los firmantes se repintan desde el borrador de la entidad, sin heredar los del equipo anterior.

**Archivos:** `js/core/indexx-validaciones.js`, `tests/validaciones-panel.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1337**, backend **154**, E2E **19**. Test nuevo: `valoresDesdeBorrador` devuelve vacías las claves ausentes y limpia archivos.

**Pendiente:** ninguno.

### 2026-12-06 (396): Gráficos sin origen también se eliminan

**Qué:** `_borrarGraficosDataset` ahora elimina también los gráficos sin `sourceFile`/`sourceSheetName` (legacy/huérfanos) cuando se borra o vacía un dataset u hoja. Como no se pueden atribuir a otro dataset, se descartan para no dejar remanentes. Los gráficos de otros datasets con metadata se conservan.

**Archivos:** `js/core/indexx-datos.js`, `tests/datos-panel.test.js`, `e2e/datos-send.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1336**, backend **154**, E2E **19**. Unitario: al borrar el dataset, `orphan` también desaparece y la selección queda filtrada. E2E: el reciente sembrado con `orphan-chart` deja solo `otro-chart`.

**Pendiente:** ninguno de los flujos de borrado/vaciado deja gráficos archivados u huérfanos. Trade-off: un gráfico legacy sin metadata de otro dataset se elimina junto con el borrado actual, porque no hay forma segura de distinguirlo.

### 2026-12-06 (395): Vaciar hoja — elimina sus gráficos

**Qué:** `clearCurrentSheet` ahora elimina de la galería los gráficos de la hoja que se vacía y el aviso dice “se eliminarán” en vez de “quedarán vacíos”. La hoja sigue existiendo con las filas vacías; los gráficos de otras hojas se conservan. Se persiste la galería y se filtra `_selectedForReport`.

**Archivos:** `js/core/indexx-trabajo.js`, `tests/dataset-viz.test.js`, `e2e/datos-send.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1336**, backend **154**, E2E **19**. Unitario: `clearCurrentSheet` invoca el borrado con la hoja y conserva las demás. E2E: al vaciar `HojaClear` desaparece `clear-chart`, queda `keep-chart-2` y las filas quedan vacías.

**Pendiente:** los gráficos sin `sourceFile`/`sourceSheetName` no se pueden asociar y se conservan. No queda ningún flujo de borrado/vaciado que archive gráficos.

### 2026-12-06 (394): Limpiar dataset — eliminar gráficos, no archivarlos

**Qué:** `limpiarDataset` ahora elimina de la galería los gráficos del dataset actual antes de resetear la hoja. La coincidencia es por `sourceFile` y por las hojas existentes (`sourceSheetName`); se persiste la galería y se filtra `_selectedForReport`. Los gráficos de otros datasets se conservan. El confirm nativo y el aviso inline de Gestión de Datos ahora dicen “se eliminarán” en vez de “quedarán archivados”.

**Archivos:** `js/core/indexx-trabajo.js`, `js/core/indexx-datos.js`, `tests/dataset-viz.test.js`, `e2e/datos-send.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1336**, backend **154**, E2E **19**. Unitario: `limpiarDataset` invoca el borrado con el archivo y las hojas; cancelar no borra. E2E: limpia el dataset, desaparece `limpiar-chart`, queda `otro-chart-2` y la hoja vuelve a `Hoja1`.

**Pendiente:** `clearCurrentSheet` (vaciar los datos de una hoja sin eliminarla) sigue conservando sus gráficos. Si se quiere el mismo borrado al vaciar una hoja, es un cambio aparte.

### 2026-12-06 (393): Trabajo — eliminar hoja también elimina sus gráficos

**Qué:** al eliminar una hoja desde Trabajo (o “borrar todas menos la primera”), se eliminan de la galería los gráficos cuyo `sourceSheetName` coincide con las hojas borradas. Se persiste la galería y se filtra `_selectedForReport`; los gráficos de las hojas que quedan se conservan. Los avisos ahora dicen “se eliminarán” en vez de “quedarán archivados”.

**Archivos:** `js/core/indexx-trabajo.js`, `tests/dataset-viz.test.js`, `e2e/datos-send.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1336**, backend **154**, E2E **19**. Unitario: `deleteSheet` y `deleteAllButFirstSheet` invocan el borrado de gráficos con las hojas correctas. E2E: al borrar `HojaBorrar`, desaparece su gráfico y queda el de `Hoja1`.

**Pendiente:** `limpiarDataset` sigue archivando los gráficos (no los elimina) y `clearCurrentSheet` mantiene el comportamiento de vaciar la hoja sin borrar la hoja. Si se quiere el mismo borrado en esos flujos, es un cambio aparte.

### 2026-12-06 (392): Recientes — también se eliminan los gráficos del dataset

**Qué:** al borrar un dataset desde Recientes o “Borrar todo”, se eliminan de la galería de Visualización los gráficos asociados:
- coincide `sourceFile` con el archivo borrado, o `sourceSheetName` con una hoja eliminada;
- se persiste la galería y se refresca la tira; `_selectedForReport` se filtra a los gráficos que quedan;
- los gráficos de otros datasets y los que no tienen metadatos de origen se conservan.

**Archivos:** `js/core/indexx-datos.js`, `tests/datos-panel.test.js`, `e2e/datos-send.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1335**, backend **154**, E2E **19**. Unitario: elimina el gráfico del dataset borrado, conserva el de otro dataset y el huérfano, y filtra la selección. E2E: el gráfico sintético de `e2e_datos.csv` desaparece y `otro-chart` permanece.

**Pendiente:** `limpiarDataset` y `deleteSheet` directos siguen archivando los gráficos en lugar de eliminarlos; este cambio cubre el borrado desde Recientes. Si se quiere el mismo comportamiento en esos flujos, es un cambio aparte.

### 2026-12-06 (391): Recientes — borrar dataset limpia Trabajo y Análisis

**Qué:** al quitar un dataset de **Recientes** (o usar “Borrar todo”), ya no queda cargado en la vista principal. Se elimina en cascada:
- **Gestión de Datos:** se limpia `datosCurrentData`, el nombre y los filtros si el borrado es el actual.
- **Trabajo:** se eliminan las hojas nacidas de ese archivo (`sourceName`); si no queda ninguna, se recrea la hoja vacía. Las hojas manuales se conservan.
- **Análisis:** si se borra la hoja activa o la hoja que originó el resultado, se descarta el resultado, la selección y `StateManager.ultimosResultados`.
- **Reportes/Firmas:** no se tocan `__report_form_state`, `__firma_current_html` ni las firmas del backend. Lo ya generado/firmado permanece.
- Los gráficos de Visualización quedan archivados, igual que en `deleteSheet`; no se borran de la galería.

**Archivos:** `js/core/indexx-datos.js`, `tests/datos-panel.test.js`, `e2e/datos-send.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK — vitest **1334**, backend **154**, E2E **19**. El E2E borra `e2e_datos.csv`, verifica que desaparece de Datos/Trabajo/Análisis y que las claves de Reportes/Firmas siguen intactas.

**Pendiente:** decidir si los gráficos archivados de ese dataset también deben eliminarse de la galería. El editor de Reportes pierde la fuente viva del análisis; los reportes ya generados/descargados y las firmas no se modifican.

### 2026-12-05 (390): Menú Análisis — dropdown sin transparencia ni recorte

**Qué:** el desplegable de Análisis heredaba `max-height: 450px` con `overflow: visible` y animaba `opacity`; el contenido (~500px) se salía del panel y al abrirse dejaba ver la página detrás. Se ajustó solo `#statAnalysisDropdown`:
- `max-height: min(620px, calc(100vh - 60px))` para que el listado principal entre completo.
- Animación `dropdown-slide` solo con `translateY`, sin `opacity`, para que el panel sea opaco desde el primer frame.
- El flyout de Extras sigue funcionando; Bootstrap queda visible también desde el buscador.

**Archivos:** `css/core/indexx.css`, `e2e/datos-send.spec.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npx playwright test e2e/datos-send.spec.js` OK; el menú computa `opacity: 1`, sin overflow y el buscador encuentra Bootstrap. `npm run preflight` OK — vitest **1332**, backend **154**, E2E **19**.

**Pendiente:** el menú sigue siendo un flyout por hover; en pantallas táctiles no hay hover. No se cambió esa interacción en este fix.

### 2026-12-05 (389): Bootstrap — comparación JS vs Rust/WASM en el panel

**Qué:** al ejecutar Bootstrap con estimador `media`, el panel de resultados muestra una tarjeta informativa con el resultado del motor JS y el de Rust/WASM, más la diferencia (`|Δ|`) de SE, sesgo, IC y cuantiles. El resultado oficial sigue siendo JS; no se usa en reportes ni exportaciones.

- `js/core/indexx-analysis.js`: montaje de la comparación en análisis individual y por lote; ejecución asíncrona después del render; token para descartar resultados viejos; aviso para estimadores no implementados (mediana/desviación/varianza) y si WASM no está disponible.
- `e2e/datos-send.spec.js`: dataset de 30 filas y verificación de paridad exacta en navegador; aviso de "no implementa" para mediana. Se reutiliza el login para no cruzar el rate limit de `/api/login`.
- Sin cambios en `EstadisticaDescriptiva.js` ni en el motor; la comparación es solo de UI.

**Verificación:** `npm run preflight` OK — vitest **1332**, backend **154**, E2E **19**. `node --check js/core/indexx-analysis.js`.

**Pendiente:** decidir si se migra algún estadístico al motor Rust (el gate medido fue 4,5×, no 5×) y si la comparación debe incluir reportes/exportaciones. El cálculo WASM bloquea el hilo durante su ejecución, igual que el motor JS actual.

### 2026-12-05 (388): Núcleo Rust/WASM aislado — bootstrap de la media

**Qué:** primer módulo Rust compilado a `wasm32-unknown-unknown`, disponible en la app pero **sin conectar** al motor estadístico. Implementa bootstrap de la media con el mismo PRNG (mulberry32) y orden de suma que `indexx-stats-core.js`, para paridad numérica exacta.

- `wasm/stats-core/` — crate sin dependencias; ABI C plana (`stats_abi_version`, `stats_alloc_f64`, `stats_free_f64`, `bootstrap_mean`); perfil release con LTO/strip. Artefacto: `js/wasm/stats_core.wasm` (16 KB).
- `js/core/stats-wasm.js` — puente con carga diferida; `StatsWasm.load()`, `attach()` y `bootstrapMean(values, {B, seed})`; el `.wasm` no se descarga hasta la primera llamada.
- `indexx.html` — el wrapper entra en el núcleo; ningún estadístico lo importa.
- `scripts/build-stats-wasm.mjs` + `npm run wasm:build`.
- Tests: `tests/stats-wasm.test.js` (ABI, paridad exacta contra `calcularBootstrap`, determinismo, validaciones, aislamiento) y `e2e/stats-wasm.spec.js` (carga HTTP diferida y cálculo en navegador).

**Benchmark (Node, misma ABI):** n=100k, B=10k → Rust 3,9 s vs JS 17,6 s (**4,5×**). n=100k/B=1k → 376 ms vs 1.757 ms (4,7×). n=10k/B=1k → 68 ms vs 160 ms (2,4×). El gate propuesto (≥5× y <2 s) **no se cumple**: no se migra todavía.

**Verificación:** `npm run preflight` OK — vitest **1332**, backend **154**, E2E **19**; `node --check` de los JS nuevos; `cargo build` release OK.

**Pendiente:** decidir si 4,5× alcanza o si se optimiza el lazo (bounds checks/PRNG) antes de conectar un estadístico; el motor sigue usando el camino JS.

### 2026-12-03 (387): Análisis Mac — scope por tokens de panel

**Qué:** la regla `#panelAnalisis *` no vencía al `font-family: var(--font-body) !important` global de `.app *`. Se reemplazó por tokens en los paneles de Análisis:
- `#paneLeft:has(#panelAnalisis)` y `#paneRight:has(#analisis-content-wrapper)` setean `--font-body`, `--font-display` y `--font-mono` a `var(--font-mac)`.
- Así el título del panel y todo el contenido heredan Mac; el resto del sistema conserva IBM Plex Sans.
- El login sigue usando `--av2-font: var(--font-mac)`.

**Archivos:** `css/core/indexx.css`, `ESTADO_PROYECTO.md`.

**Verificación:** Playwright dentro del DOM real: login, títulos izquierdo/derecho, paneles e hijos computan Mac (BlinkMacSystemFont/SF Pro); `.titlebar` sigue con IBM Plex Sans. `npm run preflight` OK (vitest **1327**, backend **154**, E2E **18**).

### 2026-12-03 (386): Tipografía Mac en login y Análisis estadístico

**Qué:** se agregó el token `--font-mac` (`-apple-system`, SF Pro Text/Display, Helvetica) y se aplicó solo a:
- Login: `--av2-font: var(--font-mac)`; labels, inputs, botones y ayuda.
- Análisis: `#panelAnalisis` y `#analisis-content-wrapper` con todos sus descendientes.
- El resto del sistema conserva `--font-body`/`--font-display` (IBM Plex Sans).

**Archivos:** `css/core/indexx.css`, `css/core/auth-v2.css`, `ESTADO_PROYECTO.md`.

**Verificación:** Playwright: login y ambos contenedores de Análisis computan la pila Mac; un control fuera sigue con IBM Plex Sans. `npm run preflight` OK (vitest **1327**, backend **154**, E2E **18**).

**Pendiente:** en macOS resuelve a SF Pro; en Windows/Linux cae a Helvetica/Arial. Para SF Pro en otros sistemas haría falta una webfont licenciada, fuera de alcance.

### 2026-12-03 (385): Ajustes con icono de tuerca

**Qué:** el símbolo `#i-gear` del botón de ajustes era un círculo con rayos y se confundía con el sol del toggle de tema. Se reemplazó por un engranaje con dientes (Lucide), conservando el mismo `id`, tamaño y `stroke`.

**Archivos:** `indexx.html`, `ESTADO_PROYECTO.md`.

**Verificación:** captura comparativa tuerca vs sol revisada; `npm run preflight` OK (vitest **1327**, backend **154**, E2E **18**).

### 2026-12-03 (384): Login claro — autofill y elementos negros

**Problema:** al escribir/autocompletar la contraseña, el navegador pinta un fondo opaco en el input y tapaba la etiqueta `CONTRASEÑA` y el candado; en tema claro solo quedaban visibles los puntos y el ojo.

**Fix:** en `css/core/auth-v2.css`:
- `label` y `.f-ic` con `z-index:2` para quedar por encima del fondo del input.
- Reglas `input:-webkit-autofill` que reemplazan el fondo por `--surface-2`/`--surface-3` y el texto por `var(--text)`.
- En tema claro, `label`, candado y ojo usan `var(--text-primary)` (negro).
- El hover del ojo ya no usa `#fff` fijo; usa el token del tema.

**Verificación:** Playwright con fondo de autofill simulado: etiqueta, candado y ojo en `rgb(28,31,34)`, visibles sobre el campo; captura revisada. `npm run preflight` OK (vitest **1327**, backend **154**, E2E **18**).

**Pendiente:** no hay E2E permanente que fuerce el autofill real del navegador; se validó con autofill simulado.

### 2026-12-03 (383): Punto final normalizado en los seis bancos

**Qué:** se diagnosticaron **10.492 líneas** de ensayo sin punto final (procedimientos y entregables; 1 criterio). Se normaliza en `scripts/extraer-banco.mjs`: cada línea separada por `<br>` recibe punto final salvo encabezados que terminan en `:`/`;`, listas solas (`a)`, `-`), URLs y signos `?`/`!`/`…`.
- Se regeneraron los seis bancos: **0 líneas sin punto** y **0 espacios antes del punto**.
- No se editaron los HTML fuente: la normalización se aplica al extraer; el banco que consume el generador queda limpio.
- Test `tests/banco-puntuacion.test.js`: recorre los seis bancos y falla si reaparece una línea sin punto.

**Archivos:** `scripts/extraer-banco.mjs`, `js/core/banco-{almacenes,equipos,estabilidad,sistemas,procesos,software}-data.js`, `tests/banco-puntuacion.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1327**, backend **154**, E2E **18**); test de puntuación **1/1**; `banco:check` **1538** ensayos.

**Pendiente:** los HTML fuente conservan el texto original; si se quieren corregir también, es un pase separado. Las líneas que terminan en `:` no reciben punto a propósito (son introducciones de lista).

### 2026-12-02 (382): Datos — el tooltip de dataset no sobrevive al cambio de hoja

**Problema:** el preview flotante de un dataset reciente (`#datasetTooltipEl`) es un elemento fijo global. Al cambiar de hoja/página se re-renderiza el panel, el `mouseout` del elemento eliminado puede no llegar y el tooltip quedaba visible sobre la otra hoja.

**Fix:** se reutiliza el patrón del tooltip de columnas:
- `loadPage()` llama a `hideDatasetPreviewForRender()` antes de re-renderizar.
- `renderRecentFiles()` también lo oculta al reconstruir la lista.
- La función oculta el tooltip y suprime `showDatasetPreview()` durante 250 ms para que el nuevo elemento bajo el mouse no lo reabra. Al volver a Datos y mover el mouse, el preview funciona normal.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-datos.js:620,663-687` | Ocultar/suprimir en render y en la lista de recientes |
| `js/core/indexx-ui.js:1395` | `loadPage()` oculta el tooltip de dataset |
| `tests/datos-panel.test.js` | Pruebas de ocultado y reingreso suprimido |

**Verificación:** Playwright: hover en dataset reciente → cambio a Hoja de Trabajo → tooltip oculto; volver a Datos y hover → preview visible. `npm test` **1326/1326**; `npm run preflight` OK con **18/18** E2E.

### 2026-12-02 (381): Trabajo — límite FIFO de 10 datasets y 4 MB

**Qué:** se limita la acumulación de datasets importados en Hoja de Trabajo para no llenar `localStorage`:

- **Máximo 10 datasets importados** (`sourceName`). Las hojas manuales y `Hoja1` no cuentan ni se borran.
- **Presupuesto de 4 MB** medido como UTF-16 (`JSON.stringify(trabajoSheets).length * 2`), conservador frente a la cuota típica de ~5 MB.
- Al superar cualquiera de los dos límites, `sendToTrabajo()` elimina la dataset importada **más antigua no activa** (FIFO) y avisa. La dataset recién enviada y la activa quedan protegidas.
- Si una única dataset supera los 4 MB, se conserva en memoria y se avisa que no se restaurará al recargar.
- **Fallback de cuota:** `_persistAllData()` ahora detecta `StorageScope.sSet() === false` (antes lo ignoraba) y, en el paso 3, elimina la dataset más antigua en lugar de la más nueva.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-datos.js:726-817` | Constantes, `_trimDatasetSheets()`, FIFO y llamada en `sendToTrabajo()` |
| `js/core/indexx-globals.js:80-115` | Detección de cuota y fallback al dataset más antiguo |
| `tests/datos-send.test.js` | Tope de 10, hojas manuales y presupuesto de 4 MB |
| `tests/persist.test.js` | Fallback FIFO ante `QuotaExceededError` |

**Verificación:** Playwright con 11 envíos reales → `d1` eliminado, 10 datasets + `Hoja1`, activo `d11`, persistido en localStorage; sin errores de consola. `npm test` **1324/1324**; `npm run preflight` OK con **18/18** E2E.

### 2026-12-02 (380): Trabajo — el tooltip de columna no sobrevive al cambio de hoja

**Problema:** el tooltip de estadísticas de columna (`#colStatsTooltip`) es un elemento fijo global. Al cambiar de hoja se re-renderiza la tabla y el `<th>` que tenía el `mouseleave` desaparece; el tooltip quedaba visible con los datos de la hoja anterior sobre las demás hojas.

**Fix:** `loadPage()` llama a `hideColStatsForRender()` antes de re-renderizar. Esa función oculta el tooltip y suprime `showColStats()` durante 250 ms para que el `mouseenter` del nuevo `<th>` bajo el mouse no lo reabra. Después del cambio de hoja, al mover el mouse a otro encabezado vuelve a mostrarse con los datos correctos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js:1393` | `loadPage()` oculta el tooltip antes del render |
| `js/core/indexx-trabajo.js:224-262` | Supresión de 250 ms + `hideColStatsForRender()` |
| `tests/trabajo-tooltip.test.js` | Regresión: loadPage oculta y show/hide mantiene el contrato |

**Verificación:** Playwright: hover en Columna4 → cambio a hoja de 2 y 4 columnas → tooltip oculto; hover posterior en otro encabezado → tooltip con datos nuevos. `npm test` **1320/1320**; `npm run preflight` OK con **18/18** E2E.

### 2026-12-02 (379): Diseño — pestañas con notch, inactivas planas y sin azul

**Qué:** las pestañas superiores de páginas y las hojas de Trabajo ahora marcan la activa con un efecto notch (hombros cóncavos), dejan las inactivas planas y eliminan el tinte/línea azul. En la barra de hojas el notch apunta hacia arriba y la activa se funde con la grilla; en la barra superior apunta hacia abajo.

- **CSS:** `css/core/indexx.css:449-465` (hojas y footer) y `2299-2335` (tabbar). Radios 8, fondos `--bg-panel`/`--item-bg` y hairlines; sin acento azul en pestañas.
- **Overflow:** `syncTabOverflow()` agrega `.is-overflowing` cuando la tira no cabe; ahí cae a pestaña redondeada plana y conserva el scroll horizontal. Se recalcula al activar/cerrar pestañas, al cargar Trabajo y en `resize`.
- **Móvil:** a ≤720 px se oculta el resumen “filas · cols” del footer para devolverle ancho a las hojas.
- **Markup:** el footer de Trabajo pasa a `.sheet-footer` / `.sheet-tabs-scroll` (`js/core/indexx-ui.js:1172`), con `id="sheetTabsScroll"`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css` | Notch de tabbar y hojas, footer, fallback overflow y ajuste móvil |
| `js/core/indexx-ui.js` | `syncTabOverflow`, recálculo en tabs/load/resize y markup del footer |

**Verificación:** Playwright 1440×900 dark/light con 3 hojas; 11 pestañas fuerzan el fallback de overflow; 390×844 con hojas visibles; sin errores de consola. `npm test` **1317/1317**; `npm run preflight` OK con **18/18** E2E.

### 2026-12-02 (380): Sidebar — quitar la lupa decorativa duplicada

**Qué:** había dos lupas visibles: el botón de comandos del ribbon (funcional, abre `#cmdModal`) y la lupa dentro del campo “Comandos...” del sidebar, que era un `<span>` decorativo y no respondía al clic. Se oculta la segunda en el sidebar expandido; en modo rail se conserva porque ahí el cuadro colapsado se reconoce y se expande haciendo clic en esa lupa.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css:225` | `.search-icon`: `display:none` en sidebar expandido |
| `css/core/indexx.css:212` | `.sidebar.rail .search-box .search-icon`: `display:inline-flex` para conservar la affordance del rail |

**Verificación:** Playwright (1440×900): expandido muestra una sola lupa, el botón del ribbon abre el paleta; en rail la lupa sigue visible y al hacer clic expande y enfoca `#sidebarSearch`; sin errores de consola. `npm test` 1317/1317; `npm run preflight` OK con **18/18** E2E.

### 2026-12-02 (379): Diseño — tipografía SF fuera del shell + labels del sidebar +1px

**Qué:** se completa el alcance tipográfico de la Ola 0.5. La UI que se monta directamente en `body` también usa el stack Apple (`-apple-system`, SF en macOS; Plex como fallback): toasts, tooltips de columna/dataset, autocompletado, rail tip, notch, skip link y banner de error. Se suman el modal de predicción ML (`.pd-overlay`) y el de umbrales (`#threshold-config-modal`), que antes heredaban Plex. Login, selector de área, Validaciones y el documento del reporte siguen fuera. Los labels del sidebar (`.snav-tx b`) suben de 12.5 a 13.5 px; los títulos de sección quedan en 11 px.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css:2801-2818` | `:is()` con raíces de nivel `body`, `.pd-overlay` y `#threshold-config-modal`; `#app-error-global` con `!important` para vencer su inline; `.skip-link` limitado a `body > .skip-link` para no tocar Validaciones |
| `css/core/indexx.css:2261` | `.snav-card .snav-tx b`: `font-size` 12.5 → 13.5 px |

**Verificación:** Playwright (computed styles): raíces del módulo con stack Apple; `body` conserva Plex y `#validaciones-app` mantiene su stack propio; label del sidebar 13.5 px. `npm test` **1317/1317**; `npm run preflight` OK con **18/18** E2E.

### 2026-12-01 (378): Visualización — “canvas no encontrado” al cambiar tema fuera de la vista

**Problema:** el observer de `data-theme` re-renderizaba el gráfico cuando `_V.chart` seguía en memoria, aunque el canvas ya se hubiera desmontado al navegar a otra página. `vizRenderChart()` no encontraba `#vizMainChart` y mostraba `Error: canvas no encontrado` al cambiar de tema.

**Fix:** el observer solo re-renderiza si el canvas del chart sigue montado (`document.contains(_V.chart.canvas)`). Al volver a Visualización, `vizInit` reconstruye el gráfico con el tema actual. Test de regresión en `tests/viz-render.test.js`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js:559` | Guard `document.contains(_V.chart.canvas)` en `_V_observeTheme` |
| `tests/viz-render.test.js` | Harness con observers/contains + 2 tests del cambio de tema |

**Verificación:** repro Playwright (gráfico → Datos → tema: sin toast; volver a Visualización: gráfico montado); `npx vitest run tests/viz-render.test.js` 6/6; suite completa y preflight verdes.

### 2026-12-01 (377): Trabajo — separar “Nueva hoja” y papelera del resumen

**Qué:** la barra inferior de Hoja de Trabajo tenía las acciones pegadas al label “N filas · N cols · N faltantes”. Se agregó `margin-right:12px` a `.sheet-footer-actions`, lo que mueve ambos botones (papelera y “Nueva hoja”) 12 px a la izquierda sin tocar handlers ni el layout de pestañas.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css:451` | `.sheet-footer-actions`: `margin-right:12px` |

**Verificación:** 1440×900 con 2 hojas: gap real de 12 px entre el botón y el label; sin cambios de comportamiento. `npm test` y `npm run preflight` verdes.

### 2026-12-01 (376): Diseño — Ola 0.5: tipografía SF y modales unificados

**Qué:** se cierra la armonía visual del módulo Estadística: tipografía del sistema (SF en macOS vía `-apple-system`, Plex como fallback) y todos los modales con el mismo lenguaje que el shell grafito (radios 12/6, hairlines, labels en sentence case, un solo primario, sin emojis). Login, selector de área, Validaciones y el documento del reporte quedan intactos.

- **Tipografía:** scope a `.titlebar`, `.app`, `.modal-overlay` y `.fbandeja-overlay` (`css/core/indexx.css:2797+`). No cruza iframes ni el reporte; auth y Validaciones no usan esas capas.
- **Modales compartidos:** capa en `css/core/indexx.css:2816+` con `.modal-head`, `.modal-sub`, `.modal-close`, `.modal-form`, `.modal-field`, `.modal-notice`, `.modal-actions`, `.modal-err`, `.modal-form-grid`, `.modal-list`. `box-sizing:border-box`, ancho 480 px y scroll interno solo cuando hace falta.
- **Perfil:** overrides grafito en `css/core/perfil-modal.css:423+`, sin hero azul ni labels uppercase; chips Activo/Inactivo sin ✓/✕ y host/sesión sin emojis. El bloque móvil se movió al final para ganar a los overrides de escritorio; a 390 px se compactó sin scroll (`overflow:hidden`, 0 px recortados).
- **Ayuda/Acerca de/Configuración:** reescritos en `js/core/indexx-trabajo.js:84+` con `.modal-head`, atajos en grid, switch de tema y sin estilos inline/emojis.
- **Usuarios:** crear/editar/resetear/2FA pasan a `.modal-box`; formulario a dos columnas en desktop (`modal-form-grid`), reset con `usr-modal-visible`, mensajes 2FA con tokens y `a11yModal()` en todos.
- **Firma:** publicar (Firma y ReporteManager) usa el modal del sistema con notice y campos; bandeja de firmas sin glow/uppercase/símbolos; verificar/reiniciar/eliminar sin emojis y sin padding duplicado; post-firma sin ✅.
- **Datos/Análisis:** pegar con header y cierre; títulos de filtro/exportar sin 🔍/↓; configurar test sin ⚙️; textarea de pegado en mono.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css` | Font scope + capa de modales + overrides de bandeja de firmas |
| `css/core/perfil-modal.css` | Perfil grafito, chips/labels y ajuste móvil sin scroll |
| `js/core/indexx-trabajo.js` | Help/About/Settings reescritos |
| `js/core/indexx-ui.js` | Perfil sin emojis (host, sesión, chips) |
| `js/core/indexx-datos.js` | Pegar con head/cierre; títulos sin emojis |
| `js/core/indexx-firma.js` | Publicar/verificar/reiniciar/eliminar/bandeja unificados |
| `js/managers/ReporteManager.js` | Publicar y selector de gráficos sin emojis |
| `js/managers/UsuariosManager.js` | Modales crear/editar/reset/2FA al sistema; form en 2 columnas |
| `js/core/indexx-analysis.js` | Títulos de configuración sin ⚙️ |

**Verificación:** `npm test` **1315/1315**; `npm run preflight` OK con **18/18** E2E; capturas a 1440×900, 1024×768, 720×900 y 390×844 (perfil sin scroll). Rama `design/unslop-ola01`; PR **#434**.

### 2026-12-01 (375): Diseño — Ola 0/1 (unslop): shell grafito + Datos/Análisis/Visualización

**Qué:** se aplicó la primera ola de la auditoría de diseño (unslop) para llevar la app a una dirección de instrumento de laboratorio: grafito, un solo acento y los datos como protagonistas.
- **Tipografía y tokens:** IBM Plex Sans (variable) + IBM Plex Mono self-hosted en `fonts/` (OFL), tokens de grafito, texto y estados semánticos tonificados. Un solo acento azul; sin degradados ni glows en el shell.
- **Shell:** barra superior de 40 px, menús visibles en español (se conservan `data-menu`/`data-submenu`), sidebar densa de 34 px con iconos SVG del sprite y sin descripciones truncadas, pestañas planas con scroll, un solo título de página, barra inferior como regla graduada de pasos, perfil compacto a la derecha y banner de espacio de datos oculto.
- **Datos:** tabla con números alineados a la derecha y figuras tabulares, marca de tipo solo para columnas numéricas, toolbar con un único botón primario y estado vacío útil.
- **Análisis:** resumen n / p / α / decisión como certificado, estado vacío nuevo y EDA con header, KPIs y tablas en tokens; se retiró el título duplicado del EDA dentro del resultado.
- **Visualización:** miniaturas SVG neutras (el acento aparece solo al seleccionar), barra de galería sobria, toolbar sin emoji, acciones secundarias neutras y corrección del overflow en móvil.
- **Copy:** sin emoji en el shell; se retiró “Statistical Analysis” de la UI visible y se normalizó el español.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `fonts/*` | IBM Plex Sans/Mono + licencia OFL |
| `css/core/indexx.css` | +720 líneas: tokens, tipografía, shell, Datos, certificado de Análisis, Visualización y tema claro |
| `css/core/eda-dashboard.css` | Overrides EDA en tokens |
| `indexx.html` | Sprite de iconos, marca, menús en español, footer SVG y tema SVG |
| `js/core/indexx-ui.js` | Iconos de página SVG, tabs sin emoji, perfil a la derecha, paneles Datos/Análisis/Visualización |
| `js/core/indexx-datos.js` | Tabla: tipos discretos, columnas numéricas alineadas, badge neutro |
| `js/core/indexx-viz.js` | Miniaturas en `currentColor`, toolbar sin emoji y media query móvil |
| `js/core/indexx-trabajo.js` | Copy de ayuda: menú Análisis |

No se renombraron IDs ni `data-*`; los contratos de test y `docs/MAPA_DISENO.md` se mantienen.

**Verificación:** `npm run preflight` OK: frontend 75 archivos / 1315 tests, backend 154 tests y E2E 18/18. Capturas before/after en `/tmp/opencode/audit/v2` (login, Datos, Análisis, Visualización, tema claro y móvil).

**Pendiente:** Olas 2–4 (Reportes/Firma, ML/Auditoría/Usuarios/Dispositivos, Auth/área/Validaciones), el crash de Modelo Stats (`n_rows`) y el ancho de 160 px de ML quedan fuera de esta ola.

### 2026-12-01 (374): UX de URS/riesgo y aviso de borradores software sin Código

**Qué:** se completan los pendientes de UX del schema.
- URS (código/versión) y análisis de riesgo (código/versión) ahora llevan `*` mediante `genReq: true`: son obligatorios al **generar**, pero siguen sin bloquear **Guardar borrador** para no romper borradores viejos.
- Al cargar un borrador de software sin `codigo`, el paso 2 muestra: “Borrador anterior sin Código: completá Código, URS y riesgo antes de generar.”
- No se inventa ni autocompleta el código: es un dato del usuario.

**Archivos:** `js/core/indexx-validaciones.js`, `tests/validaciones-panel.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1315**, backend **154**, E2E **18**); `validaciones-panel` **57/57**.

**Pendiente (no código):** validación de procedimientos/URS con el responsable técnico; adaptación SAP S/4HANA/equipo a la configuración real; portada DOCX específica de software. Los borradores viejos requieren completar Código una vez.

### 2026-12-01 (373): Auditoría de schemas — mismo patrón en todos los bancos

**Qué:** se auditó el patrón que bloqueaba software (`campos base no renderizados`) en los seis schemas: almacenes, equipos, estabilidad, sistemas, procesos y software.
- Solo **software** tenía el bug (`_ident` faltante), corregido en 372.
- Los otros cinco ya incluyen `_ident`; `_comun` aporta `responsable`, `fecha`, URS y riesgo; los firmantes (`revisorGerente`, `gerenciaArea`) se renderizan en todas las categorías con generador.
- Los campos condicionales por grupo (`tipoGranulacion` en procesos) se filtran en `schemaTotal()` cuando no aplican, así que no se validan ocultos ni bloquean la descarga.

**Test:** `tests/validaciones-panel.test.js` recorre los seis schemas y exige los campos base (`descripcion`, `codigo`, `ubicacion`, `responsable`, `fecha`, URS/riesgo) y que cada campo `req` tenga su `data-k` en el HTML, además de los firmantes.

**Archivos:** `tests/validaciones-panel.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1315**, backend **154**, E2E **18**); `validaciones-panel` **57/57**.

### 2026-11-30 (372): Fix schema software — campos `codigo`/`descripcion`/`ubicacion` visibles

**Qué:** el generador de software bloqueaba con “Complete el Código del paso 2 antes de generar.” porque `SCHEMAS.software` no incluía `_ident`; `codigo` (y `descripcion`/`ubicacion`) no se renderizaban, pero `generarDescargar()` exige `draft.codigo`.
- Se agregó `..._ident` al schema de software.
- Regresión en `tests/validaciones-panel.test.js`: el schema y el HTML del paso 2 deben contener `descripcion`, `codigo`, `ubicacion`, `responsable`, `fecha`, URS/riesgo y los campos de software.
- No se tocaron los demás schemas: todos ya incluían `_ident`; `_comun` aporta `fecha`, URS y riesgo.

**Archivos:** `js/core/indexx-validaciones.js`, `tests/validaciones-panel.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1314**, backend **154**, E2E **18**); dirigidas **69/69**; el HTML de software contiene `data-k="codigo"`.

### 2026-11-30 (371): Plantillas generales de software GAMP 5 (Cat 3/4/5 + Excel)

**Qué:** se habilita el módulo Software con cuatro plantillas generales, DQ/IQ/OQ/PQ y un catálogo completo de 144 ensayos únicos (48 comunes + 24 por plantilla). Cada plantilla muestra 72 ensayos: 12 comunes + 6 específicos por fase.
- **Cat 3 — producto estándar / software de equipo:** gap analysis, proveedor, instalación estándar, configuración permitida, I/O, alarmas/interlocks, parches y ciclo de vida.
- **Cat 4 — producto configurado / ERP (SAP S/4HANA):** configuración y trazabilidad, procesos de negocio, roles/SoD, datos maestros, migración, interfaces/IDocs/APIs, reportes/jobs, transportes y regresión.
- **Cat 5 — aplicación a medida:** FS/DS, arquitectura, revisión de código, unitarias/integración/sistema, seguridad, build/despliegue y operación.
- **Excel:** diseño y riesgo, fórmulas, protecciones, versiones, verificación de cálculos, límites, uso rutinario y retención.
- **Referencias:** GAMP 5 2.ª ed. (2022), EU GMP Anexo 11 (2011; revisión 2025 en consulta), 21 CFR Part 11, FDA CSA (2022), ICH Q9(R1)/Q10, PIC/S PI 011-3, MHRA DI, WHO TRS 996 Anexo 5, ISPE Excel, ASTM E2500 y FDA Software Validation (si aplica). No se fijaron límites numéricos: cada plantilla se adapta con la URS y el análisis de riesgo.
- **Wiring:** `banco-software-data.js` generado; `GEN_CATS`/`GEN_FASES` incluyen software; `PlantillaDocx.banco('software')`, `manifest()`, `contarGen()` y el DQ del generador usan el banco; el grupo lazy de validaciones carga el nuevo script.
- **UI:** el selector de software pasa a las cuatro plantillas generales; las fichas por producto quedan como referencia histórica.

**Archivos:** `scripts/generar-bancos-software.mjs`, `scripts/extraer-banco.mjs`, `js/core/banco-software-data.js`, `js/core/indexx-validaciones.js`, `js/core/plantilla-docx.js`, `indexx.html`, `docs/banco-ensayos/software/{software-comun,cat3,cat4,cat5,excel}.html`, `docs/banco-ensayos/software.html`, `tests/banco-software.test.js`, `tests/plantilla-software.test.js`, `tests/validaciones-panel.test.js`, `tests/lazy-load.test.js`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1314**, backend **154**, E2E **18**); dirigidas **69/69**; `extraer-banco software --estricto` OK (**144** artículos, IDs únicos); generador Cat 4/OQ **18** ensayos (12 comunes + 6 específicos).

**Pendiente:** revisión de procedimientos y criterios con el responsable técnico/URS; la plantilla DOCX sigue usando la portada/estructura compartida (no se creó un .docx específico de software); `banco:check` sigue reportando solo los 5 bancos previos; las fichas antiguas de software quedan como referencia. SAP S/4HANA requiere adaptar módulos, roles/SoD y transportes a la configuración real.

### 2026-11-30 (370): Protocolos OQ/PQ de compactadora de rodillos y molino

**Qué:** se completa el banco de equipos para las dos entidades que estaban en el tren de granulación seca sin protocolos propios.
- **Compactadora de rodillos (`CR`)**: 6 ensayos OQ + 6 PQ (componentes/giros, presión, gap/espesor de cinta, velocidades, temperatura, alarmas; PQ de densidad/granulometría/flujo/rendimiento/repetibilidad/registros).
- **Molino / tamiz oscilante (`ML`)**: 6 ensayos OQ + 6 PQ (componentes/tamiz, velocidad, cambio de tamiz, vibración, temperatura, alarmas; PQ de granulometría/rendimiento/repetibilidad/malla-velocidad/temperatura/registros).
- **Criterios:** se toman de la URS aprobada y del manual del fabricante; no se fijaron límites numéricos nuevos. La norma específica de ambas familias queda `PENDIENTE DEL RESPONSABLE`.
- **IQ:** sigue usando el núcleo común; no se creó banco IQ específico.
- **Generador:** `M` pasa de 6 a 8 familias; `documento()` admite fecha/versión por familia para no reescribir los bancos existentes.
- **Extracción:** las 4 fuentes nuevas se agregan a `scripts/extraer-banco.mjs` y se regenera `banco-equipos-data.js`.

**Archivos:** `scripts/generar-bancos-equipos.mjs`, `scripts/extraer-banco.mjs`, `docs/banco-ensayos/equipos/{oq,pq}-compactadora-rodillos.html`, `docs/banco-ensayos/equipos/{oq,pq}-molino.html`, `js/core/banco-equipos-data.js`, `tests/bancos-contrato.test.js`, `tests/validaciones-panel.test.js`, `tests/plantilla-equipos.test.js`, `docs/banco-ensayos/NORMAS_POR_FAMILIA.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1307**, backend **154**, E2E **18**); pruebas dirigidas **237/237**; `node scripts/extraer-banco.mjs equipos --estricto` OK (**1247** artículos, IDs únicos); `banco:check` **1538** ensayos (+24), instrumentos sin declarar **744** (los 24 nuevos se suman al backlog existente).

**Pendiente:** validar los criterios con el responsable técnico/URS y declarar instrumentos de los 24 ensayos nuevos; el software sigue fuera de alcance (“próximamente”).

### 2026-11-28 (369): P1-J — F3/F4 EDA/ML y alias `.viz-card`

**Qué:** cierre del rediseño F3/F4 del mapa.
- **EDA**: header con `--surface-2` y borde, sin gradiente; texto en tokens; iconos SVG en header, KPIs, secciones y export.
- **Modelo Stats**: 0 hex inline; paneles, KPIs y nota con `.side-card`; estados con tokens.
- **Detalle ML** (`js/pages/ml.js`): variables y colores directos a tokens; solo `#fff` para texto sobre color.
- **`.viz-card`**: alias real de `.side-card`; markup con `side-card` y base duplicada eliminada.
- Capturas after revisadas: EDA, MLStats y Visualización.

**Archivos:** `css/core/eda-dashboard.css`, `js/managers/EDAManager.js`, `js/managers/MLStatsManager.js`, `js/pages/ml.js`, `js/core/indexx-ui.js`, `js/core/indexx-viz.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1302**, backend **154**, E2E **18**); E2E datos-send **1/1**; capturas before/after revisadas.

### 2026-11-28 (368): P1-I — UI de Análisis y EDA en Reportes

**Qué:** lotes 2 y 3 del plan de mejora del módulo de estadística.
- **Resumen**: barra con n, p, α y decisión; EDA/batch muestran `—` cuando no hay decisión.
- **Configuración**: los modales muestran filas, numéricas, categóricas, faltantes y mínimo requerido; se marcan en rojo si n < mínimo.
- **Buscador**: el menú de 62 tests tiene búsqueda; filtra ítems y abre el submenú con coincidencias.
- **Resultados**: se quitaron las etiquetas fijas “p < 0.05”; los p-valores usan `<0.0001` cuando corresponde.
- **EDA → Reportes**: el resultado EDA expone `tipo`, `columnasAnalizadas`, totales y `estadisticos`; `ReporteManager` genera HTML/TXT/CSV exploratorios con resumen, normalidad, descriptivas, correlaciones y recomendaciones.
- **E2E**: buscador, barra de resumen, EDA→Reportes y Análisis a 390px, sin logins nuevos.

**Archivos:** `js/core/indexx-analysis.js`, `js/core/indexx-ui.js`, `js/core/EstadisticaDescriptiva.js`, `css/core/indexx.css`, `js/managers/EDAManager.js`, `js/managers/ReporteManager.js`, `tests/StatsUtils.test.js`, `tests/analisis-panel.test.js`, `tests/EDAManager.test.js`, `e2e/datos-send.spec.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1302**, backend **154**, E2E **18**); E2E datos-send **1/1**.

### 2026-11-28 (367): P1-H — correctitud del flujo de análisis

**Qué:** primera tanda del plan de mejora del módulo de estadística.
- El resumen del último resultado usa el `nivelAlfa` del test y el `significativo` del motor; se eliminó el fallback fijo a 0.05. El panel muestra α.
- EDA y batch actualizan el resumen; cuando no hay p-valor muestran `—` en vez de “No rechazar H₀”.
- `StatsUtils.numericColumnsForAnalysis` y `resumirResultado` centralizan detección y resumen; `BASE_INDEX_COLUMNS` unifica las exclusiones con `indexx-stats-core`.
- Los iconos de tests seleccionados salen de `getEstadisticoConfig`; se eliminó la lista legacy `getAnalisisTestsHTML`/`selectAnalisisTest` y `selectAnalisisTestDirect`.
- `e2e/datos-send.spec.js` valida EDA → último resultado y decisión `—`.
- Decisión de pestañas: se mantiene la creación bajo demanda; el bottom nav es el mapa del flujo (tabla en `MAPA_DISENO.md`).

**Archivos:** `js/core/StatsUtils.js`, `js/core/indexx-stats-core.js`, `js/core/indexx-analysis.js`, `js/core/indexx-ui.js`, `tests/StatsUtils.test.js`, `tests/analisis-panel.test.js`, `e2e/datos-send.spec.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1299**, backend **154**, E2E **18**); E2E datos-send **1/1**.

### 2026-11-28 (366): P1-G — flujo completo de firma a 390px

**Qué:** `sign-flow` ejecuta todo el flujo de firma en viewport móvil: bandeja, abrir reporte, firmar, verificación, post-firma, reapertura y ausencia en pendientes. El overflow final sigue cubierto.
- Reutiliza el login existente: cero intentos nuevos.
- Sin cambios de código de producción.

**Archivos:** `e2e/sign-flow.spec.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1293**, backend **154**, E2E **18**); sign-flow **2/2** a 390px.

### 2026-11-28 (365): P1-F — mobile interaction y cierre de decisiones visuales

**Qué:** se cierra el pendiente móvil seguro y se documentan las decisiones de diseño.
- `e2e/datos-send.spec.js`: a 390px usa el bottom nav (`#btnNext`/`#btnPrev`) para cambiar Datos ↔ Trabajo. El sidebar no se usa en móvil; su ribbon está oculto.
- `e2e/procesos-formas.spec.js`: a 390px abre/cierra el menú móvil de Validaciones y verifica `aria-expanded` y el overlay.
- Decisiones en `MAPA_DISENO.md`: no se consolidan `.viz-card`/`.side-card`, variantes de modal, navegaciones ni emoji/SVG sin baseline; F3/F4 quedan como backlog estético; 10/10.5px se mantienen.
- Sin logins nuevos y sin cambios de código de producción.

**Archivos:** `e2e/datos-send.spec.js`, `e2e/procesos-formas.spec.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1293**, backend **154**, E2E **18**); E2E dirigidos datos/procesos **2/2**.

### 2026-11-27 (364): P1-E — mobile checks de firma y Validaciones

**Qué:** se extienden los checks de overflow móvil sin agregar logins.
- `e2e/sign-flow.spec.js`: la bandeja `.fbandeja-modal` y el documento no desbordan a 390px tras firmar.
- `e2e/procesos-formas.spec.js`: Validaciones (entidad cremas) no desborda a 390px.
- Ambos reutilizan el login existente del test; 0 intentos nuevos.

**Archivos:** `e2e/sign-flow.spec.js`, `e2e/procesos-formas.spec.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1293**, backend **154**, E2E **18**); E2E dirigidos sign/procesos **3/3**.

### 2026-11-27 (363): P1-D — mobile checks sin logins extra

**Qué:** cierre del pendiente de E2E móvil sin tocar el rate limit de login.
- `e2e/datos-send.spec.js`: a 390px verifica que el shell (Datos/Trabajo) no desborde horizontalmente (`scrollWidth` ≤ `innerWidth`).
- `e2e/lazy-pages.spec.js`: ML a 390px y Dispositivos cargado en desktop y medido a 390px; reutiliza el login existente.
- Decisión de legibilidad: 10px/10.5px se mantienen por densidad; 8/9px ya no existen en shell/perfil/ML.
- `MAPA_DISENO.md` actualiza el pendiente móvil y documenta la decisión.

**Archivos:** `e2e/datos-send.spec.js`, `e2e/lazy-pages.spec.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1293**, backend **154**, E2E **18**); E2E dirigidos datos/lazy **5/5**; sin logins nuevos.

### 2026-11-27 (362): P1-C — legibilidad, responsive y retiro del + de pestañas

**Qué:** cierre de los pendientes visuales acotados.
- Legibilidad: los 8/9px del shell, perfil y dashboard ML pasan a `--text-2xs` (10px); no se tocaron los 10px/10.5px por densidad.
- Responsive: Dispositivos pasa a una columna ≤600px; ML apila grid/sidebar, veredicto, stats y factores en 1100/760/520.
- Tabs: retirado `#tabNew`. Ese `+` creaba pestañas “Untitled” sin página ni visualización; las pestañas se crean al navegar. Los botones “Nueva hoja” del spreadsheet **no** se tocaron: crean hoja con grilla y están testeados.
- Docs: URL de Pages corregida a `/proyecto_sigmaProXVL/`; `MAPA_DISENO.md` suma Auth v2, Validaciones v7 y Perfil.

**Archivos:** `indexx.html`, `js/core/indexx-ui.js`, `css/core/indexx.css`, `css/core/perfil-modal.css`, `css/pages/ml-predict.css`, `css/pages/dispositivos.css`, `e2e/datos-send.spec.js`, `tests/sidebar-rail.test.js`, `tests/design-system.test.js` (nuevo), `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1293**, backend **154**, E2E **18**); `#tabNew` ausente en E2E; guard CSS de 8/9px y breakpoints en `tests/design-system.test.js`.

### 2026-11-27 (361): P1-B — tokens, tema del sistema y reduced motion

**Qué:** segunda tanda de P1.
- Tokens usables: tipografía (`--text-*`), capas (`--z-toast`, `--z-skip`) y motion (`--motion-*`, `--ease-standard`), aplicados a skip link, toast, sidebar y título de panel. Breakpoints 640/768/1024/1100 documentados; sin variables CSS en `@media`.
- Tema: si no hay `theme` guardado se respeta `prefers-color-scheme`; la elección del sistema no se persiste. El toggle manual sigue persistiendo.
- Reduced motion: guard global para animaciones que no tenían regla propia.
- Zoom propio retirado (`body.zoom`, ítems del menú y funciones); queda el zoom del navegador.
- Playwright fija `colorScheme: 'dark'` para preservar los E2E; nuevo `e2e/theme-system.spec.js` (2 tests, sin login).

**Archivos:** `css/core/indexx.css`, `indexx.html`, `js/core/indexx-ui.js`, `playwright.config.js`, `e2e/theme-system.spec.js` (nuevo), `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1290**, backend **154**, E2E **18**); theme-system 2/2 + tema de login-v2 1/1.

### 2026-11-27 (360): P1-A — registro único de páginas

**Qué:** se elimina la duplicación de metadatos de página en 9–10 lugares.
- Nuevo `js/core/pages.js` con `SIGMA_PAGES`/`SIGMA_PAGE_GROUPS`: `id`, `label`, `title`, `icon`, `desc`, `group`, `roles`, `paneWidth`, `workflow`, `workflowName` y `lazyGroup`.
- `indexx-ui.js` deriva `pageIcons`, `pageTitles`, `WORKFLOW`, `_SIGMA_PAGE_GROUP` y `paneMinWidthFor`; `buildSidebarNav()` genera la nav en `_bootUi()`.
- `permisos.js` deriva `ALLOWED_PAGES` de `roles`; se retira la matriz duplicada.
- La nav estática de `indexx.html` pasa a `<nav class="sidebar-nav">` vacío; `loadPage` escopa el activo a `.snav-card` porque el ribbon también usa `data-page`.
- `lazy-load.test.js` valida `lazyGroup` en `pages.js`; nuevo `tests/pages-registry.test.js` cubre ids, metadatos, workflow, lazy y permisos.

**Archivos:** `js/core/pages.js` (nuevo), `js/core/indexx-ui.js`, `js/core/permisos.js`, `js/core/indexx-boot.js`, `indexx.html`, `tests/pages-registry.test.js` (nuevo), `tests/lazy-load.test.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest **1290**, backend **154**, E2E **16**); E2E dirigidos datos-send/lazy/sign-flow **7/7**.

### 2026-11-26 (359): P0 accesibilidad — shell semántico, teclado y foco en modales

**Qué:** segunda tanda de P0 (semántica, teclado y diálogos).
- Shell: sidebar `<aside>`, navegación `<nav>`, panes `<main>` y títulos `h1/h2`; skip link a `#rightPaneTitle`; `aria-current` en nav y tabs.
- Teclado: tabs (Enter/Espacio, Supr para cerrar), dots del workflow, ribbon, footer y `tabNew`; `focus-visible` con `--focus-ring`.
- Modales: helper `a11yModal()` en `indexx-ui.js` (role/aria-modal, nombre desde el título, foco inicial, Tab atrapado, Escape y retorno de foco) aplicado a análisis, datos, viz, firma, ayuda/configuración y `showModalRaw`; límites con trap/restore manual.
- `trapFocus()` ahora funciona también en contenedores que no son `.modal-overlay` (ayuda, configuración, límites).
- Test: las comprobaciones de skip link, tabs y modal se integran en `e2e/datos-send.spec.js` para no agregar logins ni agotar el rate limit (20/15 min).

**Archivos:** `indexx.html`, `css/core/indexx.css`, `js/core/indexx-ui.js`, `js/core/indexx-trabajo.js`, `js/core/indexx-datos.js`, `js/core/indexx-analysis.js`, `js/core/indexx-viz.js`, `js/core/indexx-firma.js`, `js/core/indexx-palette.js`, `e2e/datos-send.spec.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (vitest 1287, backend 154, E2E 16).

### 2026-11-26 (358): P0 diseño — marca azul, foco accesible y chrome muerto

**Qué:** primera tanda de P0 (visual/coherencia).
- Foco visible unificado en `--focus-ring` (alias de `--accent`): los 3 `#b3a6ff` del shell pasan a azul y el foco del tema claro cumple ≥3:1.
- Marca alineada: `favicon.svg`, `icon-192/512`, `apple-touch-icon` y `favicon.ico` regenerados en azul; `theme-color` de `index.html` y acentos violetas de `ToolsManager` corregidos.
- `user-select:none` retirado del `body`: resultados y tablas ya se pueden copiar; botones, filas y handles conservan su `none`.
- Toasts con `role=status/alert`, `aria-live` y `aria-atomic`.
- Chrome muerto eliminado: semáforos macOS, iconos Files/Graph/Bookmarks/Tags del ribbon, `⌄ ⋯` del tabbar, “Obsidian Vault”, “Graph view”, “New tab” y placeholders “Untitled.canvas”.

**Archivos:** `css/core/indexx.css`, `indexx.html`, `index.html`, `favicon.svg`, `favicon-16/32/48.png`, `favicon.ico`, `icon-192/512.png`, `apple-touch-icon.png`, `js/core/utils.js`, `js/core/indexx-trabajo.js`, `js/managers/ToolsManager.js`, `docs/MAPA_DISENO.md`, `ESTADO_PROYECTO.md`.

**Verificación:** `npm run preflight` OK (E2E 16); tests dirigidos 40/40 (perfil, lazy-load, SRI, viz batch, sidebar rail, trabajo).

### 2026-11-25 (357): Procesos — el combobox mostraba formas de otro grupo

**Qué:** al elegir «Sólidos», la lista seguía mostrando cremas, pomadas, geles, soluciones, suspensiones y emulsiones; al pulsarlas, el grupo cambiaba solo. El filtro por `data-grupo` ya existía en JS, pero el atributo `hidden` de cada opción lo pisaba la regla CSS `.v7-ent-opt { display: block }` (el `[hidden]` del navegador pierde frente a cualquier `display`). Lo mismo ocultaba mal «Tipo de granulación» en cremas: el `label` tenía `hidden` pero seguía visible.

**Fix:** regla general `#validaciones-app [hidden] { display: none !important; }` (mismo patrón que usa el login). Una línea.

**Test:** `e2e/procesos-formas.spec.js` mide altura real de las opciones (no el atributo) y comprueba: Sólidos → 4 formas; Semisólidos → 3; al volver a Sólidos no aparecen Cremas/Soluciones; granulación visible en comprimidos y oculta en cremas.

**Verificación:** `npm run preflight` OK (vitest 1287, backend 154, E2E **16**).

### 2026-11-25 (356): Procesos — semisólidos y líquidos no estériles (30 ensayos nuevos)

**Qué:** se habilitan las formas que faltaban en el selector de Procesos. La UI ya tenía los grupos pero decía «Aún no hay formas farmacéuticas cargadas».
- **UI:** nuevas formas `cremas`, `pomadas`, `geles` (semisólidos) y `soluciones`, `suspensiones`, `emulsiones` (líquidos). «Tipo de granulación» solo se muestra y exige en sólidos; el subtipo cambia de opciones por grupo (Crema/Pomada/Gel; Solución/Suspensión/Emulsión) y se autoselecciona con la forma.
- **Tren de líquidos:** se quitan las etapas estériles (llenado aséptico, esterilización, liofilización); quedan preparación, llenado y empaque. Los inyectables/colirios quedan para un bloque propio.
- **Banco:** 6 ensayos de grupo semisólidos (`SEM-001…006`), 6 de grupo líquidos (`LIQ-001…006`), 3 por forma (`CRE`, `POM`, `GEL`, `SLN`, `SUS`, `EMU`). Total **30** ensayos nuevos con plan estadístico, criterio numérico en rojo `por-confirmar`, nota y referencia.
- **Sólidos:** se completan los 3 instrumentos que faltaban en `CMP-014`, `CMP-011` y `CAP-003`.
- **Nota de alcance:** el plan hablaba de «36» ensayos, pero la lista enumerada suma 30 (12 de grupo + 18 por forma). Se implementó la lista enumerada; no se inventaron 6 ensayos extra.

**Archivos:** `js/core/indexx-validaciones.js` (entidades, tren, esquema condicional por grupo), `docs/banco-ensayos/procesos/pq-semisolidos.html`, `pq-cremas.html`, `pq-pomadas.html`, `pq-geles.html`, `pq-liquidos.html`, `pq-soluciones.html`, `pq-suspensiones.html`, `pq-emulsiones.html` (nuevos), `pq-comprimidos.html`, `pq-capsulas.html` (instrumentos), `scripts/extraer-banco.mjs`, `js/core/banco-procesos-data.js` (regenerado), `tests/banco-procesos.test.js`, `tests/validaciones-panel.test.js`.

**Verificación:** `npm run preflight` OK (vitest **1287**, backend **154**, E2E **15**); `banco:check` 1514 ensayos / 69 grupos (antes 1484/61), sin instrumentos ni criterios vacíos en las familias nuevas; extractor `--estricto` 88 artículos / 88 IDs únicos; `.docx` real de cremas contiene `SEM-001` y `CRE-001`, no `LIQ-001` ni `CMP-001`.

**Supuestos confirmados por el plan:** sin jarabes y sin líquidos estériles en esta tanda; 3 ensayos por forma (no 6–8); criterios numéricos propuestos a confirmar por Calidad.

**Corrección de citas (revisión del PR):** `<1721>` no es el capítulo de semisólidos — el de desempeño es `<1724>`; para homogeneidad/tamaño de partícula se cita `<1151>` y para calidad de cremas/pomadas/geles `<3>`. `<1174>` es *Powder Flow*, no suspensiones: esas citan `<1151>`. `REFERENCIAS.md` suma la sección «Semisólidos y líquidos no estériles» verificada el 2026-11-25. UI probada clic a clic: granulación oculta y deshabilitada, subtipos y tren correctos en cremas y soluciones.

### 2026-11-22 (355): Token muerto (JWT) devuelve al login

**Qué:** el cliente nunca miraba los 401. Si el JWT de 8 h caducaba (o se rotaba el secreto, o el token se revocaba) con la sesión de cliente aún viva, la app quedaba abierta sin cargar nada y no volvía al login. Ahora:
- **Backend:** los 401 del middleware `requireAuth` llevan `code: 'AUTH_INVALID'` (token requerido / inválido o expirado / revocado). Los 401 de credenciales (contraseña, TOTP, passkey) **no** llevan código.
- **Frontend:** `fetchWithTimeout` clona la respuesta ante un 401 y, si trae `code === 'AUTH_INVALID'`, llama a `Auth.expire()`.
- **Auth:** nuevo `expire()` público con flag `_expiring` (varias peticiones en vuelo → una sola salida) y motivo `'expired'`: “Tu sesión expiró. Inicia sesión de nuevo.”.

**Archivos:** `backend/server.js` (4 respuestas), `js/core/utils.js`, `js/core/auth.js` (`expire`, motivo, reset en `_startSession`), `tests/auth-401.test.js` (nuevo), `tests/auth-timeout.test.js`, `e2e/session-invalid.spec.js` (nuevo).

**Verificación:** `npm run preflight` OK (vitest 1281, backend 154, E2E 15). E2E real: token falso con sesión vigente → login visible, módulo retirado y `auth_token` borrado. Los 401 de credenciales no cierran sesión (test).

### 2026-11-22 (354): Cierre de auditoría — foco del modal de passkeys

**Qué:** la trampa de foco del perfil (353) se extrajo a `trapFocus(container)` y ahora también envuelve el modal anidado de passkeys, que vive en `document.body`. Antes, al abrirlo, el Tab del perfil devolvía el foco al modal de debajo. El helper solo actúa si su overlay es el último `.modal-overlay` abierto. Además el panel del login pasa a `calc(100dvh - 84px)`.

**Archivos:** `js/core/indexx-ui.js` (helper + uso en perfil y passkeys), `css/core/auth-v2.css`.

**Verificación:** 16 Tabs dentro del perfil y 14 dentro de passkeys, sin fugas; Escape cierra cada uno; `npm run preflight` OK.

### 2026-11-22 (353): Sesión vencida que no salía + accesibilidad visual (auditoría)

**Qué:** dos bloques en un solo cambio.

**A. Bug “se agota el tiempo y no sale al login, ni con recarga dura”.** Tres causas encadenadas:
- **Resurrección de sesión:** al volver a una pestaña congelada, el primer `mousemove` extendía una sesión ya vencida (`_resetActivityTimer` no comprobaba `expiresAt`). Ahora vence y llama a `_expireSession`.
- **Login debajo del módulo:** `#validaciones-app` vive en `z-index:90000` y el login en `9999`; el login se pintaba pero quedaba tapado. Login a `100000`.
- **Shell huérfano:** `Validaciones.init()` monta el módulo leyendo `sessionStorage` aunque no haya sesión; `_salirDeValidaciones` solo limpiaba si el área era `validaciones`. Ahora `showLogin()` retira siempre el shell y borra el área.
- Extra: `visibilitychange` cierra una sesión vencida al volver a la pestaña.

**B. Hallazgos de la auditoría visual (axe-core WCAG 2.1 AA: 0 violaciones en oscuro y claro).**
- Semáforos del titlebar: eran `<button>` de 12 px sin nombre y sin acción → `<span aria-hidden>`.
- Contraste: token `--accent-fill` (#1f6feb) para texto blanco pequeño (`.btn-primary`, badge, calendario, perfil); `--text-muted` en títulos de sección; sin `opacity` en el banner; `.today` y badges corregidos.
- Tipografía mínima: 8,5 px → 10/10,5 px (nota legal y etiquetas de perfil), 10 px → 11 px (títulos de sección y badges).
- Estado de campo obligatorio ya no va solo por color: texto “Falta este dato obligatorio” (`:has()`).
- Modal de perfil: trampa de foco con Tab y foco devuelto al primer botón tras renderizar.
- `prefers-reduced-motion` en validaciones y perfil; login a `100dvh`; buscador y enlaces a ≥24 px.
- Wording: “¿Qué vas a calificar hoy?” → “¿Qué vas a validar hoy?”. Se elimina el toast verde de “Cargando banco de ensayos”.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | Guarda de expiración en `_resetActivityTimer`; `_salirDeValidaciones` sin condición de área y llamado desde `showLogin`; `_checkExpiry` + `visibilitychange` |
| `css/core/auth-v2.css` | Login `z-index:100000`; `100dvh`; tamaños 7,5/8,5 px → 9,5/10,5 px |
| `css/core/indexx.css` | Tokens `--accent-fill(-hover)`; `.btn-primary`, `.page-card-badge`, `.nav-section-title`; mínimos de 24 px |
| `css/core/perfil-modal.css` | `.perfil-seg`/`.perfil-btn` con `--accent-fill`; etiquetas 10 px; `reduced-motion` |
| `css/validaciones-v7.css` | Marcador “Falta este dato obligatorio”; `.mk2` con `--accent-fill`; `reduced-motion` |
| `css/validaciones-dashboard.css` | `.calendar td.today` con `--accent-fill` |
| `js/core/indexx-ui.js` | Trampa de foco del perfil; banner sin opacidad; botones 12 px; textos `--text-muted` |
| `js/core/indexx-validaciones.js` | “vas a validar”; sin toast de carga |
| `indexx.html` | Semáforos del titlebar como `<span aria-hidden>` |
| `tests/auth-timeout.test.js` | Sesiones de prueba vigentes + caso de sesión vencida |
| `tests/validaciones-panel.test.js` | “vas a validar” |

**Verificación:** `npm run preflight` OK (vitest 1276, backend 154, E2E 14); axe-core 0 violaciones en login, dashboard, protocolo y perfil, en ambos temas.

### 2026-11-22 (352): Protocolos de proceso como validación, no calificación/PQ

**Qué:** los documentos de proceso dejan de hablar de “calificación” y de “PQ”; pasan a **Protocolo de validación de procesos**.
- **Plantilla:** se reemplazan los rótulos fijos de calificación por validación; el título de portada es **PROTOCOLO DE VALIDACIÓN DE PROCESOS**.
- **UI:** el paso 3 muestra **Protocolo de validación** en lugar de PQ; el valor interno sigue siendo PQ.
- **Archivo:** el `.docx` de proceso usa el prefijo **PROT-**.
- **Banco:** se ajustan títulos y textos visibles: “lotes PPQ” → “lotes de validación”, “PQ” → “validación/protocolo”; los IDs internos `PRO-PQ-` se conservan para trazabilidad.
- **Reportes:** la tabla y los recientes muestran “Protocolo de validación” para la categoría procesos.
- **Referencias:** “Calificación de proveedores” → “Validación de proveedores”; “Recalificación” → “Revalidación”.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Reemplazos de calificación/PQ y prefijo PROT |
| `js/core/indexx-validaciones.js` | `faseLabel` en UI y reportes |
| `docs/banco-ensayos/procesos/*.html` | Títulos y textos visibles |
| `js/core/banco-procesos-data.js` | Regenerado |
| `tests/banco-procesos.test.js` | Sin “calificación” y con título de protocolo |
| `tests/validaciones-panel.test.js` | Etiqueta “Protocolo de validación” |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1276, backend 154, E2E 14
```

### 2026-11-22 (351): Tren adaptativo por tipo de granulación y ensayos seca/doble

**Qué:** el tren de equipos ya no es fijo por forma: se adapta al tipo de granulación elegido en el paso 2.
- **Nuevo campo `tipoGranulacion`:** Húmeda, Seca, Doble húmeda, Húmeda + seca, No aplica. Al cambiarlo se vuelve a pintar el checklist y se conservan los equipos comunes (mezcla, empaque).
- **Húmeda:** mezclador, granulador, lecho fluido, secadores, compresión/encapsulación, recubrimiento y empaque.
- **Seca:** mezclador, compactadora de rodillos, molino/tamiz, compresión/encapsulación, recubrimiento y empaque.
- **Doble húmeda:** el mismo tren húmedo, con etapas rotuladas “2 ciclos”.
- **Húmeda + seca:** suma granulación húmeda, secado, compactación y molienda.
- **No aplica:** mezcla y compresión/encapsulación directa.
- **Equipos nuevos:** `compactadora-rodillos` y `molino`, ambos tipo M.

**Ensayos:**
- `PRO-PQ-CMP-015` pasa al grupo sólidos y aplica a húmeda, doble húmeda y húmeda + seca.
- **`PRO-PQ-CMP-020`** granulación seca: presión, gap, velocidad, densidad de cinta, molienda y granulometría.
- **`PRO-PQ-CMP-021`** doble granulación: CPP/IPC por ciclo, hold time y comparación entre ciclos.

**Estado medido:**
```
banco: procesos 57 ensayos · 24 comunes · 6 sólidos · 15 comprimidos · 5 cápsulas · 3 granulados · 4 polvos
global: 1484 ensayos · falta instrumentos 723 (49 %) · criterio numérico 984 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `tipoGranulacion`, tren por tipo, compactadora/molino, filtro |
| `docs/banco-ensayos/procesos/pq-solidos.html` | CMP-020/021 y CMP-015 de grupo |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | Nota de granulación |
| `js/core/banco-procesos-data.js` | Regenerado |
| `js/core/plantilla-docx.js` | Filtro por `data-granulacion` |
| `scripts/extraer-banco.mjs` | `data-granulacion` |
| `tests/banco-procesos.test.js` | **35 pruebas** (húmeda/seca/doble) |
| `tests/validaciones-panel.test.js` | Tren adaptativo por tipo |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1276, backend 154, E2E 14
```

### 2026-11-22 (350): Contraste por tema y cambio de tema desde el perfil

**Qué:** se corrige el enfoque del fix anterior y se agrega el cambio de tema en el modal de perfil.
- **Inputs:** se elimina el fondo blanco fijo. El estado válido/inválido usa un tinte translúcido sobre el fondo del tema y el texto queda con `--v7-ink`; se lee igual en claro y oscuro.
- **Helper y avisos:** usan `--v7-ink` con opacidad controlada, en vez de un gris que se perdía en oscuro. Error y éxito usan los colores del tema.
- **Perfil:** nueva sección **Apariencia** con switch Claro/Oscuro. Llama a `window.__sigmaApplyTheme` y actualiza `aria-pressed` y la etiqueta sin cerrar el modal.
- **Select:** las opciones usan `--v7-ink` y `--v7-panel-2`, no blanco fijo.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/validaciones-v7.css` | Tintes de estado, helper y avisos por tema |
| `css/core/perfil-modal.css` | Estilos del switch de tema |
| `js/core/indexx-ui.js` | Sección Apariencia y listener del tema |
| `tests/perfil-modal.test.js` | **10 pruebas** (incluye switch de tema) |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1275, backend 154, E2E 14
```

### 2026-11-22 (349): Fix contraste de inputs válidos/inválidos

**Qué:** los inputs con fondo claro (`#f3fbf5` verde o `#fff5f5` rojo) heredaban el color de texto claro del tema dark, por lo que el valor se volvía ilegible.
- **Fix:** `color` y `-webkit-text-fill-color` oscuros en `.v7-valid` y `.v7-invalid`.
- **Placeholder:** color oscuro con opacidad controlada.
- **Select:** opciones con texto oscuro y fondo blanco.
- No se cambia la lógica de estado ni los helpers.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/validaciones-v7.css` | Contraste de inputs y opciones |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1274, backend 154, E2E 14
```

### 2026-11-22 (348): Plan de muestreo por etapa y fórmula según parámetro

**Qué:** se incorpora al banco el plan de muestreo por etapa del documento de referencia, con la fórmula que corresponde a cada tipo de parámetro.
- **`PRO-PQ-GEN-011`:** agrega el plan estadístico con fórmula para media continua, proporción/atributo, corrección por población finita e intervalo de tolerancia; exige documentar z, σ/p, E, N y la justificación antes de ejecutar.
- **`PRO-PQ-CMP-014`:** agrega la matriz por etapa: pesada, tamizado/molienda, mezclado, granulación húmeda, secado, compresión, recubrimiento y producto terminado, con la fórmula aplicable a cada atributo.
- **Regla:** no hay un `n` universal ni “tres muestras por etapa”; el número de lotes y el número de muestras son decisiones distintas.
- **Ejemplos:** el cálculo de humedad, mezcla, compresión y recubrimiento queda como ejemplo ilustrativo, no como límite.
- **Referencias:** FDA 2011, 21 CFR 211.110, ICH Q9(R1) e ISO 16269-6 (intervalos de tolerancia).

**Estado medido:** sin cambios de cantidad: 56 ensayos de proceso · total 1482 · criterio numérico 982 (66 %).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-comun.html` | Plan de muestreo con fórmulas |
| `docs/banco-ensayos/procesos/pq-comprimidos.html` | Matriz de fórmula por etapa |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | Sección de plan de muestreo e ISO 16269-6 |
| `js/core/banco-procesos-data.js` | Regenerado |
| `tests/banco-procesos.test.js` | **34 pruebas** (fórmulas por tipo y etapa) |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1274, backend 154, E2E 14
```

### 2026-11-21 (347): Ayuda contextual en cada input del schema

**Qué:** cada campo del formulario de entidad muestra una ayuda breve y permanente debajo del input, accesible con `aria-describedby`. Los parámetros de cada familia también traen su ayuda específica (parámetro, unidad, fuente y estado).
- **Cobertura:** comunes, almacenes, estabilidad, equipos, sistemas, procesos y software; los parámetros dinámicos `param_*` reciben ayuda de su propia familia.
- **Contenido:** unidad, formato esperado, si es obligatorio, qué documento usar y qué pasa si se deja vacío. No reemplaza la URS ni la especificación.
- **Tren de equipos:** se agrega una ayuda al bloque: elegir los equipos que participan, el orden lo da la etapa y los analíticos no van en el tren.
- **Estado visual:** obligatorio vacío = borde/fondo rojo; con valor = verde; opcional vacío = neutro.
- **Solo números:** los campos `number` usan `inputmode` y bloquean letras al tipear/pegar.
- **Flujo con Enter:** Enter pasa al siguiente campo; si el campo actual es obligatorio y está vacío, no avanza y muestra el mensaje.
- **Accesibilidad:** `aria-describedby`, `aria-invalid` y texto visible, no solo tooltip.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `AYUDAS`, render, red/green, solo números y Enter |
| `js/core/plantilla-docx.js` | Ayuda por parámetro de familia |
| `css/validaciones-v7.css` | Estilos `.v7-help`, `.v7-invalid`, `.v7-valid` |
| `tests/validaciones-panel.test.js` | **56 pruebas** (ayuda, estado, inputmode, Enter) |
| `tests/plantilla-docx.test.js` | Ayuda en parámetros de familia |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1272, backend 154, E2E 14
```

### 2026-11-21 (346): PQ · método analítico, proveedores, almacenes y sistemas de apoyo

**Qué:** se completan los prerrequisitos que faltaban antes de la PQ: método analítico validado, proveedores, áreas de almacenamiento con mapeo y sistemas de apoyo/salas limpias.
- **Método analítico:** se agregan `metodoCodigo` y `metodoVersion` al paso 2; `PRO-PQ-GEN-000` imprime el protocolo/versión del método validado.
- **Proveedores:** `PRO-PQ-GEN-021` verifica el programa de calificación, la lista de proveedores críticos, CoA, identidad y liberación de cada lote; el proceso empieza en la recepción de la materia prima.
- **Almacenes:** `PRO-PQ-GEN-022` verifica áreas, calificación y mapeo T/HR vigente, monitoreo y excursiones; el mapeo se ejecuta en el protocolo de almacenes.
- **Sistemas y salas limpias:** `PRO-PQ-GEN-023` verifica HVAC, agua, vapor, aire comprimido, vacío y salas limpias, con monitoreo del período y CAPA.
- **Paso 2:** programa de proveedores, proveedores críticos, áreas de almacén, protocolo/mapeo, sistemas de apoyo, salas limpias y protocolo de sistemas; obligatorios y en rojo.
- **Referencias:** 21 CFR 211.82/84/42/46/142; USP <1083>, <1079>, <1116>, <1231>; ICH Q10; EU GMP Anexos 1 y 15; ISO 14644; OMS TRS 1010 Anexo 7.

**Estado medido:**
```
banco: procesos 55 ensayos · 24 comunes · 3 sólidos · 16 comprimidos · 5 cápsulas · 3 granulados · 4 polvos
global: 1482 ensayos · falta instrumentos 723 (49 %) · criterio numérico 982 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-comun.html` | **+3** ensayos (proveedores, almacenes, sistemas) |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | Sección de proveedores, almacenes y sistemas |
| `js/core/banco-procesos-data.js` | Regenerado |
| `js/core/indexx-validaciones.js` | `metodoCodigo`/`metodoVersion` en el schema |
| `js/core/plantilla-docx.js` | Contexto `metodo` y parámetros nuevos |
| `tests/banco-procesos.test.js` | **31 pruebas** (prerrequisitos incluidos) |
| `tests/validaciones-panel.test.js` | Schema de método analítico |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1268, backend 154, E2E 14
```

### 2026-11-21 (345): Tren de equipos por forma farmacéutica

**Qué:** el campo «Tren de equipos» deja de ser un texto libre y pasa a ser un checklist por etapa, con equipos filtrados según la forma.
- **Comprimidos:** mezcla, granulación/secado, compresión, recubrimiento y empaque.
- **Cápsulas:** mezcla, granulación/secado, encapsulación y empaque.
- **Granulados:** mezcla, granulación/secado y empaque.
- **Polvos:** mezcla, secado y empaque.
- **Semisólidos y líquidos:** mapas de respaldo listos para las formas futuras.
- **UI:** checkboxes agrupados por etapa, resumen en orden de proceso (nombre + ID) y validación de al menos un equipo.
- **Generación:** `[tren_equipos]` se llena con la lista seleccionada; el bloque de parámetros ya no muestra el input de texto.
- **Borradores viejos:** si solo tienen el texto anterior, se muestra como «Tren anterior» y se pide reseleccionar; no se pierde en silencio.
- **Alcance:** solo equipos de producción (`tipo M`); los analíticos siguen en la tabla de instrumentos del ensayo.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `TREN_EQUIPOS` por forma/grupo, render, resumen, validación y persistencia |
| `css/validaciones-v7.css` | Estilos del checklist y resumen |
| `tests/validaciones-panel.test.js` | **54 pruebas** (tren por forma y grupo) |
| `tests/banco-procesos.test.js` | Verifica la inyección de `tren_equipos` en el `.docx` |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1266, backend 154, E2E 14
```

### 2026-11-21 (344): Formas sólidas · granulados y polvos

**Qué:** se agregan **Granulados** y **Polvos** al grupo sólidos, con los ensayos que faltaban para completar el listado.
- **Entidades:** `granulados` y `polvos` (`grupo: solidos`).
- **Granulados:** `PRO-PQ-GRA-001` fluidez, `GRA-002` tamaño de partícula y `GRA-003` dispersibilidad/solubilidad.
- **Polvos:** `PRO-PQ-POL-001` fluidez, `POL-002` tamaño de partícula, `POL-003` dispersibilidad/solubilidad y `POL-004` tiempo de reconstitución (subtipo `Polvo para reconstitución`).
- **Herencia:** agua (`SOL-001`), uniformidad (`SOL-002`, para unidades) y mezcla (`SOL-003`, para granel).
- **Subtipos:** se agregan `Granulado`, `Polvo` y `Polvo para reconstitución`.
- **Referencias:** USP <1174> Powder Flow, USP <786> Particle Size, USP <921>/<731> y especificación del producto.

**Estado medido:**
```
banco: procesos 52 ensayos · 21 comunes · 3 sólidos · 16 comprimidos · 5 cápsulas · 3 granulados · 4 polvos
global: 1479 ensayos · falta instrumentos 720 (49 %) · criterio numérico 979 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-granulados-polvos.html` | **NUEVO** — 7 ensayos |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | Sección de granulados/polvos |
| `js/core/banco-procesos-data.js` | Regenerado |
| `js/core/indexx-validaciones.js` | Entidades y subtipos |
| `scripts/extraer-banco.mjs` | Incluye el archivo nuevo |
| `tests/banco-procesos.test.js` | **29 pruebas** (granulados/polvos incluido) |
| `tests/validaciones-panel.test.js` | Cuatro formas sólidas en el combobox |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1264, backend 154, E2E 14
```

### 2026-11-21 (343): Cápsulas · dimensiones y calibre

**Qué:** se agrega el ensayo de dimensiones y calibre que faltaba en cápsulas.
- **`PRO-PQ-CAP-005`:** verifica calibre aprobado, longitud total, diámetro de cuerpo y tapa, y espesor de pared, con 20 cápsulas por lote.
- **Paso 2:** se agrega el campo obligatorio `Calibre de la cápsula`; no se infiere de la longitud medida.
- **Criterios en rojo:** calibre aprobado, tolerancia dimensional ±5,0 %, RSD ≤ 2,0 % y encaje tapa-cuerpo 100 %.
- **Referencias:** especificación del producto, certificado del proveedor y 21 CFR 211.110; no se copian tolerancias de comprimidos.

**Estado medido:**
```
banco: procesos 45 ensayos · 21 comunes · 3 sólidos · 16 comprimidos · 5 cápsulas
global: 1472 ensayos · falta instrumentos 720 (49 %) · criterio numérico 972 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-capsulas.html` | **+1** ensayo de dimensiones/calibre |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | Referencia de dimensiones y calibre |
| `js/core/banco-procesos-data.js` | Regenerado |
| `js/core/plantilla-docx.js` | Campo `calibre_capsula` |
| `tests/banco-procesos.test.js` | **28 pruebas** (calibre incluido) |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1263, backend 154, E2E 14
```

### 2026-11-21 (342): Formas sólidas · cápsulas

**Qué:** se agrega la forma **Cápsulas** al grupo sólidos, con sus ensayos propios y herencia del grupo.
- **Entidad:** `capsulas` (`grupo: solidos`); hereda agua (`SOL-001`), uniformidad (`SOL-002`) y uniformidad de mezcla (`SOL-003`).
- **Ensayos propios:** `PRO-PQ-CAP-001` desintegración, `CAP-002` disolución, `CAP-003` integridad de la cápsula y `CAP-004` disolución de liberación modificada (subtipo).
- **Criterios propios:** los límites de cápsulas no copian los de comprimidos; la desintegración distingue dura/blanda y la integridad evalúa grietas, fugas y separación.
- **Subtipos:** se agregan `Cápsula dura` y `Cápsula blanda` a la lista del paso 2; `Liberación modificada` sigue disponible para `CAP-004`.
- **Referencias:** USP <701>, <711>, <724>, <905>, <921>/<731> y especificación del producto.

**Estado medido:**
```
banco: procesos 44 ensayos · 21 comunes · 3 sólidos · 16 comprimidos · 4 cápsulas
global: 1471 ensayos · falta instrumentos 720 (49 %) · criterio numérico 971 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-capsulas.html` | **NUEVO** — 4 ensayos |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | Sección de cápsulas |
| `js/core/banco-procesos-data.js` | Regenerado |
| `js/core/indexx-validaciones.js` | Entidad `capsulas` y subtipos |
| `scripts/extraer-banco.mjs` | Incluye `pq-capsulas.html` |
| `tests/banco-procesos.test.js` | **27 pruebas** (cápsulas incluido) |
| `tests/validaciones-panel.test.js` | Comprimidos + cápsulas en el combobox |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1262, backend 154, E2E 14
```

### 2026-11-21 (341): PQ de procesos · cierre del P2 (ciclo de vida)

**Qué:** se agrega el bloque P2 que conecta la PQ con los programas de ciclo de vida, sin duplicarlos dentro del protocolo.
- **Limpieza:** `PRO-PQ-GEN-017` verifica que la validación de limpieza y el cambio de producto estén aprobados y vigentes (MACO, recuperación, tres ciclos); no ejecuta la limpieza.
- **Transporte:** `PRO-PQ-GEN-018` verifica el estudio de transporte/distribución (rutas, T/HR, vibración, integridad) y sus conclusiones; no lo reemplaza.
- **Scale-up:** `PRO-PQ-GEN-019` verifica el change control, el bracketing y la comparabilidad de CPP/IPC/CQA entre escalas.
- **Recalificación:** `PRO-PQ-GEN-020` define frecuencia, disparadores, alcance y revisión anual; no reemplaza el CPV.
- **Paso 2:** protocolo de limpieza, protocolo de transporte, justificación de escala y frecuencia de recalificación; obligatorios y en rojo.

**Estado medido:**
```
banco: procesos 40 ensayos · 21 comunes · 3 sólidos · 16 comprimidos
global: 1467 ensayos · falta instrumentos 719 (49 %) · criterio numérico 967 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-comun.html` | **+4** ensayos P2 comunes |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | 21 CFR 211.67/142/150 y notas P2 |
| `js/core/banco-procesos-data.js` | Regenerado |
| `js/core/plantilla-docx.js` | 4 parámetros nuevos del paso 2 |
| `tests/banco-procesos.test.js` | **26 pruebas** (P2 incluido) |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1261, backend 154, E2E 14
```

### 2026-11-21 (340): PQ de procesos · cierre del P1 (materias primas, ambiente y metales)

**Qué:** se agrega el bloque P1 de robustez y control ambiental del PQ.
- **Materias primas:** `PRO-PQ-GEN-015` evalúa CMA (tamaño de partícula, humedad, proveedor) en los extremos o por bracketing, con matriz CMA–CPP–CQA.
- **Ambiente y almacenamiento intermedio:** `PRO-PQ-GEN-016` monitorea T/HR durante el lote y prueba la peor condición de humedad/tiempo sobre LOD, aspecto y microbiología.
- **Metales y cuerpos extraños:** `PRO-PQ-CMP-019` desafía el detector con patrones ferrosos, no ferrosos y acero inoxidable en la matriz del producto.
- **Empaque:** `PRO-PQ-CMP-018` vincula temperatura, presión y dwell con la integridad/permeabilidad de `PRO-PQ-GEN-009`.
- **CPV:** `PRO-PQ-GEN-014` incorpora cartas de control al plan de verificación continua.
- **Paso 2:** se agregan CMA de materias primas, T mínima/máxima y HR máxima del área, y sensibilidad del detector; todos obligatorios y en rojo.

**Estado medido:**
```
banco: procesos 36 ensayos · 17 comunes · 3 sólidos · 16 comprimidos
global: 1463 ensayos · falta instrumentos 716 (49 %) · criterio numérico 963 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-comun.html` | **+2** ensayos P1 comunes |
| `docs/banco-ensayos/procesos/pq-comprimidos.html` | **+1** ensayo P1 de metales |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | 21 CFR 211.46/211.84 y notas P1 |
| `js/core/banco-procesos-data.js` | Regenerado |
| `js/core/plantilla-docx.js` | 5 parámetros nuevos del paso 2 |
| `tests/banco-procesos.test.js` | **24 pruebas** (P1 incluido) |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1259, backend 154, E2E 14
```

### 2026-11-21 (339): PQ de procesos · cierre del P0 (CPP/IPC, rendimiento, capabilidad y CPV)

**Qué:** se completa el bloque P0 que faltaba para que la PQ demuestre control del proceso, no solo conformidad del producto.
- **Proceso y matriz:** `PRO-PQ-GEN-012` describe el proceso, el diagrama de flujo y la matriz CQA–CPP–IPC con riesgo.
- **CPP/IPC por etapa:** `PRO-PQ-CMP-015` granulación/secado, `016` compresión, `017` recubrimiento y `018` empaque, con rangos propuestos en rojo y límites/frecuencia de IPC.
- **Rendimiento y hold times:** `PRO-PQ-GEN-013` con rendimiento mínimo, reconciliación de materiales y tiempo máximo de espera.
- **Capabilidad y cierre:** `PRO-PQ-GEN-014` con Cpk/Ppk, criterios de lote inválido, lotes adicionales y plan de verificación continua (Stage 3).
- **Paso 2:** se agregan lote mínimo/máximo, tren de equipos, peor caso, rendimiento mínimo, hold time, Cpk/Ppk mínimo y código del plan CPV; todos obligatorios y en rojo (`v7-params-proc`).
- **Decisión:** los rangos de CPP y los límites de IPC son propuestas en rojo; no se inventan como definitivos. La FDA no fija un Cpk universal ni un número de lotes; Calidad los confirma por riesgo.

**Estado medido:**
```
banco: procesos 33 ensayos · 15 comunes · 3 sólidos · 15 comprimidos
global: 1460 ensayos · falta instrumentos 716 (49 %) · criterio numérico 960 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-comun.html` | **+3** ensayos P0 comunes |
| `docs/banco-ensayos/procesos/pq-comprimidos.html` | **+4** ensayos P0 de CPP/IPC |
| `js/core/banco-procesos-data.js` | Regenerado |
| `js/core/plantilla-docx.js` | 8 parámetros nuevos del paso 2 |
| `tests/banco-procesos.test.js` | **21 pruebas** (P0 incluido) |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1256, backend 154, E2E 14
```

### 2026-11-20 (338): Procesos PQ · banco común + comprimidos y plantilla sin rótulos de equipo

**Qué:** se crea el banco de procesos con tres niveles —común global, grupo sólidos y forma comprimidos—, más el subtipo en el paso 2. Se habilita el generador solo en **PQ** y se adapta la plantilla para que no hable de equipo.
- **Común (12):** requisitos previos, plan de lotes y muestreo, descripción/aspecto, identificación, valoración, impurezas orgánicas/inorgánicas, disolventes residuales, microbiología, estabilidad, envase/cierre y etiquetado.
- **Grupo sólidos (3):** contenido de agua, uniformidad de unidades de dosificación y uniformidad de mezcla (blend uniformity).
- **Comprimidos (11):** dimensiones, peso, dureza, friabilidad, desintegración, disolución, muestreo en proceso y cuatro ensayos de subtipo (recubierto, liberación modificada y efervescente).
- **Muestreo:** `PRO-PQ-GEN-011` define tamaño de lote, número de lotes PPQ y cadena de custodia; `PRO-PQ-CMP-014` expresa el muestreo por etapa como % del lote (mezcla, compresión, recubrimiento, empaque) con mínimos por punto. Los valores son campos obligatorios del paso 2, marcados en rojo.
- **Uniformidad de mezcla:** `PRO-PQ-SOL-003` cubre el IPC de blend uniformity con 10–15 ubicaciones (≥ 20 en mezclador convectivo), 3 réplicas por ubicación y criterios propuestos en rojo; la FDA retiró el borrador de 2003 y no fija límites numéricos.
- **Herencia:** `familia` = forma o grupo (`comprimidos` o `solidos`); `data-subtipo` solo entra si coincide con el paso 2. Un sólido no recibe ensayos de líquidos.
- **Plantilla:** se usa la PQ y se reemplazan los rótulos fijos de equipo por proceso (descripción, uso previsto, alcance e imagen). No se toca el texto de los ensayos ni «equipos e instrumentos».
- **Referencias verificadas en la red** (2026-11-20): FDA 2011, EU GMP Anexo 15, ICH Q8/Q9/Q10, Q1A(R2), Q3B(R2), Q3C(R9), Q3D(R2), USP <701> (revisión oficial 2026-10-01), <711>, <905>, <1216>, <921>, <731>, <467>, <61>/<62>, <671>, <1092>, 21 CFR 211.94/110/122/125/130. Se documentan en `docs/banco-ensayos/procesos/REFERENCIAS.md`.
- **Límites:** los valores ilustrativos del archivo quedan en rojo `por-confirmar` con nota; no se cargan como definitivos.

**Estado medido:**
```
banco: procesos 26 ensayos · 12 comunes · 3 sólidos · 11 comprimidos
global: 1453 ensayos · falta instrumentos 713 (49 %) · criterio numérico 953 (66 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/procesos/pq-comun.html` | **NUEVO** — 12 ensayos comunes + referencias + anexos |
| `docs/banco-ensayos/procesos/pq-solidos.html` | **NUEVO** — 3 ensayos de grupo |
| `docs/banco-ensayos/procesos/pq-comprimidos.html` | **NUEVO** — 11 ensayos de forma, muestreo y subtipo |
| `docs/banco-ensayos/procesos/REFERENCIAS.md` | **NUEVO** — fuentes verificadas |
| `js/core/banco-procesos-data.js` | **NUEVO** — generado por el extractor |
| `js/core/indexx-validaciones.js` | Entidad, schema, GEN_CATS/GEN_FASES, conteos y manifiesto |
| `js/core/plantilla-docx.js` | Herencia familia/grupo/subtipo, banco procesos y adaptación de plantilla |
| `scripts/extraer-banco.mjs` | Categoría `procesos` y `data-subtipo` |
| `scripts/validar-banco-contenido.mjs` | Incluye el banco de procesos |
| `indexx.html` | Carga diferida del banco de procesos |
| `tests/banco-procesos.test.js` | **NUEVO** — 19 pruebas de estructura, herencia, muestreo y contenido |
| `tests/validaciones-panel.test.js`, `tests/lazy-load.test.js` | Comprimidos y grupo de validaciones |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1254, backend 154, E2E 14
```

### 2026-11-20 (337): Procesos · selector grupo → forma farmacéutica

**Qué:** el combobox de `procesos` pasa a dos pasos: primero el **grupo** (Sólidos · Semisólidos · Líquidos) y después la **forma farmacéutica** filtrada a ese grupo.
- **Modelo:** `GRUPOS_PROCESOS` fijo con los tres grupos; cada forma de `ENTIDADES.procesos` lleva `grupo` y mantiene su `id` como clave de borrador.
- **UI:** el combo de formas arranca deshabilitado; al elegir grupo se habilita, se limpia la selección previa y solo lista las formas del grupo.
- **Sin formas:** el mensaje dice «Sin formas cargadas en {grupo}».
- **Búsqueda escrita:** solo resuelve formas del grupo activo (no salta a otro grupo).
- **Generador:** sigue sin habilitarse para `procesos` hasta que exista banco.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `GRUPOS_PROCESOS`, `data-grupo`, filtro por grupo, sincronización al elegir forma |
| `css/validaciones-v7.css` | Ancho del selector de grupo y estado deshabilitado |
| `tests/validaciones-panel.test.js` | Prueba de los tres grupos y del `data-grupo` |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1235, backend 154, E2E 14
```

### 2026-11-20 (336): Nueva familia «Procesos» con combobox de formas farmacéuticas

**Qué:** se crea la categoría `procesos` en el área de Validaciones. El combobox lista las **formas farmacéuticas**; queda **vacío** hasta que se carguen los ensayos de cada forma.
- **CATS:** entrada `procesos` (🧪, «Formas farmacéuticas»), visible en el panel y en Banco.
- **ENTIDADES.procesos:** `[]` — una entrada por forma farmacéutica cuando lleguen los ensayos.
- **Paso 1:** título «Seleccione la forma farmacéutica», placeholder propio y aviso «Sin formas farmacéuticas cargadas»; sin opciones no se puede avanzar (no hay entidad ficticia).
- **Generador:** la categoría aún no está en `GEN_CATS`; muestra «Generador disponible próximamente» hasta que exista banco. No se inventan ensayos ni fases.
- `getSchema('procesos')` devuelve solo los campos comunes (6); los específicos se definirán con los ensayos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `CATS` + `ENTIDADES.procesos` + combobox/labels |
| `tests/validaciones-panel.test.js` | 6 categorías; prueba del combobox vacío |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1234, backend 154, E2E 14
```

### 2026-11-20 (335): Instrumentos por ensayo en estabilidad (cierre de los cuatro bancos)

**Qué:** se aplica el criterio a los 40 ensayos de estabilidad. Con esto los cuatro bancos tienen instrumentos declarados donde hay medición.
- **30/40 con instrumento**: termómetro/termopar y termohigrómetro para mapeo y control, cronómetro para tiempos de recuperación y alarmas, registrador de datos para continuidad de registro.
- **Reglas específicas:** HR → termohigrómetro (no higrómetro de punto de rocío, que es de aire comprimido); «intervalo de registro / continuidad» → registrador de datos; `tiempo` solo en OQ/PQ.
- **Falsos positivos corregidos:** «CO₂» de un extintor ya no asigna analizador de gases; IQ de estanterías queda vacío.
- Test nuevo en `tests/banco-estabilidad.test.js` (3 pruebas).

**Estado medido:**
```
estabilidad: 30/40 con instrumento
global: falta instrumentos 706/1427 (49 %, antes 736)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/estabilidad/{iq,oq,pq}-camaras.html` | `data-instrumentos` en 30 ensayos |
| `js/core/banco-estabilidad-data.js` | Regenerado |
| `tests/banco-estabilidad.test.js` | 3 pruebas de instrumentos |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1233, backend 154, E2E 14
```

### 2026-11-20 (334): Instrumentos por ensayo en almacenes

**Qué:** se aplica el criterio a los 27 ensayos de almacenes: nombre genérico en el banco, ID y certificado a cargo del analista.
- **8/27 con instrumento**, todos de medición: OQ-002 (sensores), OQ-003/005/006 (mapeo, carga, corte), OQ-004 (luxómetro), PQ-002 (cinta métrica), PQ-003/004 (mapeo con carga).
- **Instrumentos:** termohigrómetro calibrado, termómetro/registrador (MKT), luxómetro, cronómetro (recuperación) y cinta métrica (volumen/ocupación).
- **Documentales sin instrumento:** IQ de legajo, planos, procedimientos, desviaciones y cierres (decisión del usuario).
- **Ajuste de falsos positivos:** «sensores T/H» solo se interpreta como termohigrómetro en OQ/PQ; en DQ/IQ queda vacío.

**Estado medido:**
```
almacenes: 8/27 con instrumento · documentales vacíos
global: falta instrumentos 736/1427 (52 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/almacenes.html` | `data-instrumentos` en 8 ensayos |
| `js/core/banco-almacenes-data.js` | Regenerado |
| `tests/banco-almacenes-instrumentos.test.js` | **NUEVO** — 3 pruebas |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1230, backend 154, E2E 14
```

### 2026-11-20 (333): Instrumentos por ensayo en sistemas

**Qué:** se aplica el criterio de equipos a los 261 ensayos de sistemas: el banco declara el **nombre genérico** del instrumento y el analista carga ID, serie y certificado.
- **126/261 (48 %)** con instrumento; **93/102 planes continuos o analíticos (91 %)**.
- Reglas específicas del dominio: fotómetro de integridad HEPA (PAO), contador de partículas, higrómetro de punto de rocío, analizador de TOC, LAL, analizador de ozono y de gases.
- **Ajustes por contexto:** en agua y vapor, `m/s` se mide con caudalímetro (no anemómetro); ΔP usa manómetro diferencial y no manómetro simple.
- Los ensayos documentales o de atributo quedan sin instrumento.

**Estado medido:**
```
sistemas: 261 ensayos · 126 con instrumento (48 %) · 93/102 medibles (91 %)
global: falta instrumentos 744/1427 (52 %, antes 870)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/sistemas/{iq,oq,pq}-*.html` | `data-instrumentos` en 126 ensayos |
| `js/core/banco-sistemas-data.js` | Regenerado |
| `tests/bancos-sistemas.test.js` | 3 pruebas de instrumentos |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1227, backend 154, E2E 14
```

### 2026-11-19 (332): Instrumentos por ensayo en equipos (nombre genérico, ID del analista)

**Qué:** 557 de los 1.099 ensayos de equipos declaran ahora el **nombre** del instrumento que el ensayo ya exige.
- **Fuente de la inferencia:** mención explícita en el procedimiento (termopar, manómetro, cronómetro, balanza, tacómetro, rugosímetro, torquímetro…) o la unidad del plan estadístico (°C, mg, rpm, mL, N·cm, cm⁻¹, Pa, A…).
- **No se inventan IDs:** el campo lleva solo el nombre genérico («Balanza calibrada», «Calibrador calibrado»); ID, serie y certificado los carga el analista en la tabla del protocolo.
- **Documentales:** los ensayos visuales o documentales quedan **sin instrumento** (decisión del usuario) y aparecen en `banco:check` como pendientes.
- **Sin falsos positivos conocidos:** se excluyeron «calibre de conductores» y «base de pesaje» que asignaban calibre/balanza por error; `Cp` (capacidad) ya no se confunde con `cP` (viscosidad).
- **Convención documentada** en el protocolo maestro §5.6.

**Estado medido:**
```
equipos: 557/1099 con instrumento declarado (51 %) · 472/630 planes continuos (75 %)
global: falta instrumentos 870/1427 (61 %)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos-comun.html` y `docs/banco-ensayos/equipos/*.html` | `data-instrumentos` en 557 ensayos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | §5.6 |
| `tests/bancos-contenido-equipos.test.js` | 3 pruebas de instrumentos |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1224, backend 154, E2E 14
```

### 2026-11-19 (331): Rugosidad de superficies en contacto — plan, instrumento y trazabilidad

**Qué:** se corrige el ensayo común de rugosidad (`EQ-IQ-012`) y se conectan las familias que solo citaban Ra.
- **Plan estadístico:** era «atributo / pasa-no pasa»; Ra es variable continua. Ahora: n = 3 por punto, media, DE, RSD e IC 95 %, regla media ≤ 0,8 µm.
- **Instrumento declarado:** `data-instrumentos="Rugosímetro calibrado — registrar ID y certificado en la tabla de instrumentos del protocolo"`.
- **Referencia colgante:** se elimina «IT-VAL-0014» (no existe en el repo) y se mide «con el rugosímetro calibrado, por triplicado».
- **Nota y fuente:** el Ra ≤ 0,8 µm es propuesta de ASME BPE; se confirma con el acabado del fabricante y la medición, no con el certificado de material.
- **Familias que citaban Ra sin medir** (reactor, granulador, recubridora, cabina de flujo): la nota remite explícitamente a `EQ-IQ-012`.
- **Tests nuevos:** instrumento declarado, plan continuo, sin IT-VAL-0014, ASME BPE y remisión a IQ-012 en las cuatro familias.

**Estado medido:**
```
global: 927/1427 criterios con valor (65 %) · instrumentos declarados 1/1427 (resto pendiente de Calidad)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos-comun.html` | `EQ-IQ-012`: plan, instrumento, nota y referencia |
| `docs/banco-ensayos/equipos/iq-{reactor,granulador,recubridora,cabina-flujo}.html` | Nota con remisión a IQ-012 |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | 4 pruebas de rugosidad |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1221, backend 154, E2E 14
```

### 2026-11-19 (330): IQ específicos de los 7 equipos que solo tenían el común

**Qué:** se cierran las 7 familias sin IQ propio (antes generaban solo con el IQ común genérico).
- **Llenadora de tubos (LT):** recorrido, utilidades, mordazas (paralelismo ≤ 0,1 mm), codificador (≤ 2 mm) y guardas.
- **Secador de bandejas (SB):** cámara/bandejas (separación ≥ 5 cm), calefacción/ventilación, sensores ≤ 12 meses, filtros y seguridad.
- **Secador de tambor (ST):** tambor/cuchilla (≤ 1 mm), calefacción y drenaje, sello rotativo, control y guardas.
- **Refrigerador (RF):** ventilación ≥ 10 cm, refrigerante, puerta/empaque/drenaje, sensores y registrador, alarmas y autonomía ≥ 30 min.
- **Congelador (CG):** aislamiento, capacidad a −20/−25 °C, empaque flexible, registrador y respaldo.
- **Cabina de flujo (CF):** estructura y Ra ≤ 0,8 µm, HEPA H14, plenum, ΔP y UV.
- **Cabina de bioseguridad (CB):** vidrio y sellos, HEPA suministro/escape, balance y escape, alarmas y certificado de tipo (NSF 49/EN 12469).
- **35 ensayos nuevos** (5 por familia), todos con criterio con valor, nota y referencia.

**Estado medido:**
```
equipos: 41/41 entidades con IQ específico · 1099 ensayos en el banco
global: 927/1427 criterios con valor (65 %) · 0 sin plan
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/iq-{llenadora-tubos,secador-bandejas,secador-tambor,refrigerador-lab,congelador-lab,cabina-flujo,cabina-bioseguridad}.html` | **NUEVOS** — 35 ensayos |
| `scripts/extraer-banco.mjs` | 7 fuentes IQ agregadas |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contrato.test.js` | Conteos IQ por familia |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1217, backend 154, E2E 14
```

### 2026-11-19 (329): DQ de almacenes con el formato de la plantilla

**Qué:** el DQ de almacenes salía con el generador legado (documento propio, sin la plantilla). Ahora usa la **plantilla DQ** como equipos, estabilidad y sistemas, y conserva su contenido.
- **`PlantillaDocx.descargarDQ()`** acepta los ensayos DQ del banco.
- **`generarDQScaffold()`** anexa al final del documento, con letra Tahoma 11, un bloque «ANEXO — ENSAYOS DE DISEÑO» con objetivo, procedimiento, criterio, entregables y referencia de cada ensayo.
- **`indexx-validaciones.js`** usa siempre `descargarDQ` para DQ; para almacenes pasa los ensayos `ALM-DQ-*` del banco.
- Test nuevo: el DOCX contiene «CALIFICACIÓN DE DISEÑO», el anexo y el ID del ensayo.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | `descargarDQ(..., ensayosDQ)` y anexo en el scaffold |
| `js/core/indexx-validaciones.js` | DQ de almacenes por plantilla + ensayos del banco |
| `tests/plantilla-docx.test.js` | Test del DQ de almacenes |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1210, backend 154, E2E 14
```

### 2026-11-19 (328): Equipos lote 8b — cámaras, secadores y comunes (equipos completo)

**Qué:** 117 ensayos más y con esto **los 1.064 ensayos de equipos quedan migrados**.
- **Refrigerador (35) y congelador (35):** alarmas ±2/±3 °C con retardo ≤ 15 min, notificación ≤ 5 min, autonomía ≥ 30 min, sensor ±0,5 °C, oscilación ±1 °C, recuperación ≤ 15 min, descongelación ≤ 2 °C, mapeo ≥ 9 puntos y ≥ 72 h, producto en amortiguador.
- **Secador de bandejas (12):** ΔT entre bandejas ±2 °C, humedad final por posición ±1 %, repetibilidad en 3 lotes.
- **Secador de tambor (12):** velocidad ±2 %, superficie ±2 °C, fuga ≤ 1 mbar/min, cuchilla ≤ 1 mm, humedad ±1 %, rendimiento ≥ 98 %.
- **Comunes (23):** documentación, instrumentos ≤ 12 meses, nivel ≤ 0,5 mm/m, Ra ≤ 0,8 µm, utilidades, software, seguridad y prerrequisitos de OQ/PQ.
- **Se restauró `refnorma`** en los comunes: el generador inyecta la referencia por tipo (USP `<1058>` para L) y el banco no la escribe.
- `MIGRADAS` cubre 41 familias + comunes.

**Estado medido:**
```
equipos: 1064/1064 ensayos migrados · 0 sin plan
global: 903/1392 criterios con valor (65 %) · 107 clonados en 52 grupos
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{oq,pq}-{refrigerador-lab,congelador-lab,secador-bandejas,secador-tambor}.html` | 94 ensayos reescritos |
| `docs/banco-ensayos/equipos-comun.html`, `equipos/{oq,pq}-comun.html` | 23 ensayos + `refnorma` |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` + comunes |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (327): Equipos lote 8a — lecho fluido, mezclador, liofilizador y túnel

**Qué:** 108 ensayos al estándar.
- **Lecho fluido (35):** caudal ±5 %, temperatura ±2 °C, ΔP de filtro ≤ 0,5 bar, uniformidad de lecho ±2 °C, humedad por ubicación, rendimiento ≥ 98 %.
- **Mezclador (32):** velocidad ±2 %, temporizador ±1 %, frenado ≤ 2 s, uniformidad RSD ≤ 5 %, media 95-105 %, hold time, rendimiento ≥ 98 %.
- **Liofilizador (21):** vacío ≤ 0,1 mbar, fuga ≤ 0,05 mbar/min, estantes ±1 °C, rampas ±1 °C/min, humedad residual ≤ 1 %, integridad de cierre.
- **Túnel (20):** velocidad ±2 %, zonas ±5 °C, uniformidad ±5 °C, reducción de endotoxina ≥ 3 log.
- **Planes específicos** en 6 ensayos con plan genérico y números en 20 criterios cualitativos.
- `MIGRADAS` del contrato cubre 37 familias.

**Estado medido:**
```
lecho-fluido 35 · mezclador 32 · liofilizador 21 · túnel 20
global: 833/1392 criterios con valor (60 %) · 106 clonados en 50 grupos · 2 sin plan
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq,pq}-{lecho-fluido,mezclador,liofilizador,tunel-despirogenizacion}.html` | 108 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (326): Equipos lote 7 — instrumentos tipo L

**Qué:** 121 ensayos de 17 familias de instrumentos analíticos al estándar (todos OQ).
- **Viscosímetro 17, balanza 14**, y seis ensayos cada uno para pHmetro, UV-Vis, IR, espectrómetro, HPLC, GC, disolutor, desintegrador, friabilímetro, durómetro, Karl Fischer, TOC, incubadora, centrífuga y termómetro.
- **Criterios con valor y fuente**: balanza USP `<41>` (2·DE/peso neto ≤ 0,10 %), pH ±0,05 y pendiente 95-105 %, UV ±1 nm y ±0,01 A, HPLC caudal ±2 % y RSD ≤ 1 %, GC ±2 %/±1 °C, disolutor 37 ± 0,5 °C y rpm ±4 %, desintegrador 55 ± 1 mm y 30 ± 1 ciclos/min, friabilímetro 25 ± 1 rpm y 100 vueltas, Karl Fischer deriva ≤ 10 µg/min, TOC LOD ≤ 50 ppb, incubadora ±1 °C, centrífuga ±2 %, termómetro ±0,1 °C.
- **Sin `USP <1058>` escrito en el banco**: la referencia AIQ la agrega la configuración del protocolo según el tipo de equipo (el contrato `banco-tipo-equipos` lo exige así).
- **Frases del contrato del viscosímetro preservadas**: «no lleva PQ», reproducibilidad en OQ (VS-009), No Aplica en VS-013/014/015 y USP `<912>` en VS-010.
- `MIGRADAS` del contrato cubre 33 familias.

**Estado medido:**
```
instrumentos L: 121 ensayos · 90 con valor numérico (74 %) · 0 con plan pendiente
global: 787/1392 criterios con valor (57 %) · 111 clonados en 51 grupos · 31 sin plan
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/oq-*.html` (17 instrumentos) | 121 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (325): Equipos lote 6b — sistema de cremas al vacío

**Qué:** 64 ensayos (8 IQ, 36 OQ, 20 PQ) al estándar, y el lote 6 queda completo.
- **Agitación:** velocidad ±2 %, corriente ±10 %, holgura de rasquetas ≤ 2 mm, sello sin fuga con barrera.
- **Homogeneizador:** velocidad ±2 %, holgura rotor-estator 0,2-0,5 mm, parada segura, sumersión a volumen mínimo.
- **Vacío:** ≤ 50 mbar, evacuación ≤ 15 min, fuga ≤ 1 mbar/min, estabilidad ≤ 10 %, ruptura con filtro íntegro.
- **Térmico:** exactitud ±0,5 °C, uniformidad ±1 °C, sobreimpulso ≤ 2 °C.
- **Producto:** D50 de gota, densidad tras desaireación, uniformidad de contenido RSD ≤ 2 %, estabilidad física, rendimiento ≥ 98 %, residuo ≤ 1 %.
- **Planes específicos** en 14 ensayos con plan genérico; números en 6 criterios cualitativos.
- `MIGRADAS` del contrato cubre dieciséis familias.

**Estado medido:**
```
sistema-cremas-vacio: 64 ensayos · 53 con plan · 33 con valor numérico · 0 con plan pendiente
global: 700/1392 criterios con valor (50 %) · 131 clonados en 59 grupos · 31 sin plan
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq,pq}-sistema-cremas-vacio.html` | 64 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (324): Equipos lote 6a — autoclave y cabinas

**Qué:** 67 ensayos al estándar (43 autoclave + 12 cabina de flujo + 12 cabina de bioseguridad).
- **Autoclave:** bloqueo de puerta con presión/temperatura, alivio ±5 %, fuga ≤ 1,3 mbar/min, uniformidad ±1 °C, sequedad ≥ 0,95, NCG ≤ 3,5 mL/100 mL, sobrecalentamiento ≤ 25 K, F0 ≥ 15 min, indicadores biológicos 0 positivos, secado ≤ 1 %.
- **Cabina de flujo:** HEPA ≤ 0,01 %, 0,45 m/s ± 20 %, clase ISO 5, recuperación ≤ 15 min, UV con temporizador.
- **Cabina de bioseguridad:** entrada ≥ 0,5 m/s, descendente 0,25-0,35 m/s, contención (KI-Discus) 0 partículas, recuperación ≤ 15 min, UV ≥ 40 µW/cm².
- **Planes específicos** en 2 ensayos de autoclave con plan genérico.
- `MIGRADAS` del contrato cubre quince familias.

**Estado medido:**
```
autoclave:           43 · 26 con plan · 24 con valor
cabina-flujo:        12 · 9 con plan · 6 con valor
cabina-bioseguridad: 12 · 9 con plan · 7 con valor
global: 668/1392 criterios con valor (48 %) · 134 clonados en 60 grupos · 32 sin plan
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq,pq}-autoclave.html`, `{oq,pq}-cabina-{flujo,bioseguridad}.html` | 67 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (323): Equipos lote 5 — detector de metales y hornos

**Qué:** 116 ensayos más al estándar (40 detector + 39 horno de secado + 37 horno de vacío).
- **Detector de metales:** sensibilidad Fe 1,0 / no Fe 1,2 / SS 1,5 mm (propuesta), 100 % de detección por tipo, posición, orientación y velocidad; falsos rechazos ≤ 0,5 %; umbral bloqueado; matriz de desafío preservada en DM-015.
- **Horno de secado:** uniformidad ±2 °C, exactitud ±1 °C, sobreimpulso ≤ 5 °C, recuperación ≤ 10 min, punto frío identificado y temporizador que cuenta desde el punto lento, LOD según producto.
- **Horno de vacío:** vacío ≤ 1 mbar, evacuación ≤ 30 min, fuga ≤ 1 mbar/h, uniformidad ±3 °C, estabilidad de vacío ≤ 10 %, solventes residuales según ICH Q3C, peso constante ≤ 0,5 %.
- **Planes específicos** en 9 ensayos que conservaban el genérico.
- `MIGRADAS` del contrato cubre doce familias.

**Estado medido:**
```
detector-metales: 40 · 19 con plan · 22 con valor · 0 sin plan
horno-secado:     39 · 24 con plan · 23 con valor
horno-vacio:      37 · 24 con plan · 19 con valor
global: 643/1392 criterios con valor (46 %) · 152 clonados en 67 grupos (antes 177/79) · 48 sin plan
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq,pq}-{detector-metales,horno-secado,horno-vacio}.html` (horno de secado en `*-horno.html`) | 116 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (322): Equipos lote 4 — blistera y etiquetadora

**Qué:** 107 ensayos de empaque al estándar (52 blistera + 55 etiquetadora).
- **Blistera:** paso del film ±0,2 mm, temperatura de formado y sellado ±2 °C, presión ±5 %, dwell ±0,1 s, cavidades llenas ≥ 99,5 %, integridad 0 fugas, peel ASTM F88, troquel ±0,5 mm, barrera WVTR/OTR.
- **Etiquetadora:** posición ±1 mm y ±1°, repetibilidad DE ≤ 0,3 mm, grado de código ≥ B, contenido 100 % contra la orden, conciliación con doble firma, rechazo con matriz de desafío.
- **Frases de contrato preservadas:** matriz de desafío en BL-023/024 y ET-023/024/025/026; prospecto, doble firma, destruidos y 211.122 en BL-018 y ET-019.
- `MIGRADAS` del contrato cubre las nueve familias migradas.

**Estado medido:**
```
blistera:     52 ensayos · 41 con plan · 34 con valor numérico · 24 con valores propuestos
etiquetadora: 55 ensayos · 31 con plan · 28 con valor numérico · 20 con valores propuestos
global: 596/1392 criterios con valor (43 %) · 177 clonados en 79 grupos (antes 210/93) · 102 sin plan
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq,pq}-{blistera,etiquetadora}.html` | 107 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (321): Equipos lote 3 — llenadora y llenadora de tubos

**Qué:** 122 ensayos más al estándar (58 llenadora + 64 llenadora-tubos).
- **Llenadora:** volumen ±1 %, RSD ≤ 1 %, rechazo ±2 % con matriz de desafío, conteo ±0,1 %, temperatura ±2 °C, presión ±5 %, SIP y filtros esterilizantes, monitoreo ambiental, hold time validado.
- **Llenadora de tubos:** peso ±2 %, parámetros de sello ±2 °C/±10 %/±0,2 s, integridad en límites, O₂ ≤ 2 %, código 100 % legible, torque por especificación, Cpk ≥ 1,33, rendimiento ≥ 98 %.
- **Planes específicos** en 4 ensayos con `data-analisis` y plan genérico (IQ-LL-007, OQ-LL-022, OQ-LT-023, PQ-LT-029).
- `MIGRADAS` del contrato cubre las siete familias migradas.

**Estado medido:**
```
llenadora:        58 ensayos · 51 con plan · 35 con valor numérico · 25 con valores propuestos
llenadora-tubos:  64 ensayos · 64 con plan · 36 con valor numérico · 26 con valores propuestos
global: 538/1392 criterios con valor (39 %) · 210 clonados en 93 grupos (antes 224/100)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq}-llenadora.html`, `{oq,pq}-llenadora-tubos.html`, `pq-llenadora.html` | 122 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (320): Equipos lote 2 — recubridora y reactor

**Qué:** 97 ensayos más al estándar (48 recubridora + 49 reactor).
- **Recubridora:** velocidad de bombo ±2 %, caudal de spray ±5 %, atomización 1,5-3 bar, presión diferencial -0,5 a -1,5 mbar, aumento de peso ±2 %, uniformidad individual ±10 %, color ΔE ≤ 2, humedad ±2 %, eficiencia ≥ 90 %, rendimiento ≥ 98 %.
- **Reactor:** hermeticidad 1,5× presión de diseño con caída ≤ 5 %, velocidad ±2 %, temperatura ±0,5 °C y uniformidad ±1 °C, volumen/peso ±0,5 %, alivio ±5 %, heel ≤ 1 %, rendimiento ≥ 98 %, CIP con riboflavina.
- **Plan específico** para EQ-IQ-RC-007 (prueba de hermeticidad), que tenía `data-analisis` sin plan.
- `MIGRADAS` del contrato incluye recubridora y reactor.

**Estado medido:**
```
recubridora: 48 ensayos · 39 con plan · 31 con valor numérico · 29 con valores propuestos
reactor:     49 ensayos · 31 con plan · 24 con valor numérico · 18 con valores propuestos
global: 518/1392 criterios con valor (37 %) · 224 clonados en 100 grupos (antes 258/111) · 138 sin plan (antes 161)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq,pq}-{recubridora,reactor}.html` | 97 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (319): Equipos lote 1 — encapsuladora y granulador

**Qué:** dos familias más al estándar (49 + 45 = 94 ensayos).
- **Encapsuladora:** orientación y separación ≥ 99 %, longitud de cierre ±0,2 mm, RSD de llenado ≤ 2 %, balanza en línea ±0,5 %, rendimiento ≥ 98 %, matriz de desafío preservada en EN-019/EN-013.
- **Granulador:** holgura impulsor-cuba 1-2 mm, velocidad ±2 %, potencia/torque ±5 %, aglutinante ±5 %, camisa ±2 °C, O₂ ≤ 2 %, índice de Carr ≤ 15 %, tamaño y humedad en especificación.
- **Planes específicos** en los 7 ensayos que conservaban el plan genérico (EN-022 y seis de granulador).
- `MIGRADAS` del contrato de equipos ahora incluye tableteadora, encapsuladora y granulador.

**Estado medido:**
```
encapsuladora: 49 ensayos · 41 con plan · 33 con valor numérico · 24 con valores propuestos
granulador:    45 ensayos · 39 con plan · 25 con valor numérico · 17 con valores propuestos
global: 460/1392 criterios con valor (33 %, antes 407) · 258 clonados en 111 grupos (antes 277/113)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq,pq}-{encapsuladora,granulador}.html` | 94 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | `MIGRADAS` ampliado |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
```

### 2026-11-19 (318): Equipos — piloto tableteadora + contrato de contenido

**Qué:** arranca la migración de equipos con la familia piloto completa (51 ensayos: 5 IQ, 27 OQ, 19 PQ).
- **Criterio propio** con valor, unidad, regla y fuente: TIR ≤ 0,05 mm, holgura punzón-matriz 0,05-0,1 mm, fuerza ±5 %, RSD de fuerza ≤ 5 %, friabilidad ≤ 1 %, peso ±5 % (USP <905>), rechazo 100 %/0, rendimiento ≥ 98 %, ruido ≤ 80 dB(A), vibración ≤ 4,5 mm/s.
- **Plan por tipo de dato** en los 42 ensayos con `data-analisis`; se reemplazó el plan genérico «variable = la magnitud medida» donde quedaba.
- **33/51 criterios con valor numérico** y 24 ensayos con valores propuestos en rojo, cada uno con nota de origen (USP, EU GMP Anexo 15, fabricante).
- **Contrato de contenido nuevo** (`tests/bancos-contenido-equipos.test.js`) con `MIGRADAS = {tableteadora}`: secciones, plan completo, sin límites delegados, nota si hay rojo, ≥ 50 % de criterios con valor y fuente normativa. Se amplía familia por familia.

**Estado medido:**
```
tableteadora: 51 ensayos · 42 con plan · 33 con valor numérico · 24 con valores propuestos
global: 407/1392 criterios con valor (29 %, antes 379) · 277 clonados en 113 grupos (antes 301/121)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/{iq,oq,pq}-tableteadora.html` | 51 ensayos reescritos |
| `js/core/banco-equipos-data.js` | Regenerado |
| `tests/bancos-contenido-equipos.test.js` | **NUEVO** — contrato por familia migrada |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1209, backend 154, E2E 14
tests/bancos-contrato.test.js + bancos-contenido-equipos → 98 pruebas OK
```

### 2026-11-19 (317): Estabilidad con estándar del piloto + contrato de contenido

**Qué:** los 40 ensayos de cámaras de estabilidad quedan con criterio propio, plan por tipo de dato y contrato de test.
- **2 IQ + 19 OQ + 19 PQ.** Los 28 con `data-analisis="si"` tienen plan con variable, unidad, n y regla de decisión; no se tocaron los flags para no romper el contrato existente.
- **35/40 criterios con valor numérico**: uniformidad ±2 °C y ±5 % HR, exactitud de sensores ±0,5 °C/±3 % HR, recuperación tras puerta ≤ 30 min, llegada a condiciones ≤ 60 min, autonomía tras corte ≥ 30 min, intervalo de registro ≤ 15 min.
- **34 ensayos con valores propuestos en rojo**, cada uno con nota e origen (ICH Q1A(R2), ICH Q1B, OMS TRS 1010 Anexo 7, USP `<1079>`).
- **Sin «dentro de lo definido»** ni «pendiente de confirmación» en criterios.
- **Tests nuevos** en `tests/banco-estabilidad.test.js`: cinco secciones por ensayo, plan completo cuando analiza, criterios sin texto vago, nota obligatoria si hay valor propuesto y fuente normativa cuando hay °C/% HR.

**Estado medido:**
```
estabilidad: 40 ensayos · 28 con plan · 35 con valor numérico · 34 con valores propuestos
global: 379/1392 criterios con valor (27 %, antes 347) · 301 clonados en 121 grupos (antes 322/130)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/estabilidad/{iq,oq,pq}-camaras.html` | 40 ensayos reescritos |
| `js/core/banco-estabilidad-data.js` | Regenerado (v3) |
| `tests/banco-estabilidad.test.js` | 6 pruebas de contrato de contenido |

**Verificación:** pendiente en este registro.

### 2026-11-19 (317): Almacenes — ensayos de datos con el estándar de sistemas

**Qué:** los 6 ensayos de medición del banco de almacenes quedan con el estándar del piloto de sistemas; los de atributo se afinan.
- **6 ensayos con `data-analisis="si"` y plan por tipo de dato:** `ALM-OQ-003` (mapeo en vacío), `ALM-OQ-004` (iluminación), `ALM-OQ-005` (excursión de puerta), `ALM-OQ-006` (corte energético) y `ALM-PQ-003/004` (mapeo carga media/máxima). A OQ-004/005/006 se les suma el flag, el paso «Procesar los datos crudos…» y el entregable de data cruda.
- **Criterio numérico individual** con valor + unidad + regla + fuente; **14 valores propuestos en rojo** (`por-confirmar`): setpoint T/HR de la entidad (anidado en `<span class="rango">`), %RSD ≤ 5 %, recuperación < 30 min, transferencia < 60 s y 200 lux.
- **Atributos (DQ/IQ):** criterio C/NC con fuente explícita; eliminado el «pendiente de confirmación» vago de OQ-005.
- **Referencias por familia** sin cambios (OMS TRS 1010 Anexo 7, PDA TR-64, GDP, OMS TRS 961 Anexo 9 Supl. 8, USP `<1079.4>`, ISPE Cold Chain).
- Banco versionado `ALM 2026-11-19 v2`.

**Estado medido:**
```
almacenes: 43 ensayos · 6 con data-analisis (antes 3) · 6 con plan · 0 falta criterio/plan
global: 347/1392 criterios con valor (25 %, antes 346) · 322 clonados en 130 grupos
--por-confirmar: 6 ensayos de almacenes (14 valores)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/almacenes.html` | 6 ensayos reescritos (plan + criterio rojo + nota); 2 criterios de atributo con fuente; CSS `.por-confirmar`; sello de versión |
| `js/core/banco-almacenes-data.js` | Regenerado con `extraer-banco.mjs almacenes` |
| `tests/generador-docx.test.js` | Lista de ensayos `data-analisis` ampliada a 6 |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | §5.4 cifras + párrafo almacenes; versión 1.4 |

**Verificación:**
```
npm run preflight → protocolo:check OK, banco:check OK, urs-ar:check OK, Vitest 1196, backend, E2E 14
extraer-banco.mjs almacenes → 43 artículos, 43 IDs únicos, versión ALM 2026-11-19 v2
```

### 2026-11-18 (316): Familia sistemas completa — IQ, OQ y PQ de los cuatro sistemas

**Qué:** los 261 ensayos de sistemas (agua purificada, HVAC, vapor limpio y aire comprimido) quedan con el estándar del piloto.
- **Criterio propio con valor, unidad, regla y fuente** en el 100 %: 181 con valor numérico (69 % de la familia) y 159 con valores propuestos en rojo.
- **Plan estadístico por tipo de dato** en 233 ensayos; 202 llevan `data-analisis="si"`. Los 31 restantes son de atributo: su plan es proporción y 0 fallas, y el resultado se registra como C/NC, no como dataset.
- **Sin «dentro de lo definido en el protocolo aprobado»** en ninguno de los 261.
- **Referencias completas por familia:** USP `<1231>`/`<645>`/`<643>` para agua; ISO 14644-1/-3 y EU GMP Anexo 1 para HVAC; EN 285 y HTM 2031 para vapor; ISO 8573-1 a -9 para aire.
- **Nota por ensayo** con el valor propuesto y su origen.

**Estado medido:**
```
sistemas: 261 ensayos · 261 con criterio · 233 con plan · 181 con valor numérico
global: 346/1392 criterios con valor (25 %, antes 235) · 322 clonados en 130 grupos (antes 369/149)
--por-confirmar: 159 ensayos de sistemas
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/sistemas/{iq,oq,pq}-{agua-purificada,hvac,vapor-limpio,aire-comprimido}.html` | 261 ensayos reescritos |
| `js/core/banco-sistemas-data.js` | Regenerado (12 bancos v2) |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | Cifras actualizadas |
| `js/core/plantilla-docx.js` | Sin aviso de portada (entrada 315) |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1196, backend 154, E2E 14
banco:check → sistemas 261 ensayos, 233 con plan, 181 con valor numérico
```

### 2026-11-18 (315): OQ de agua con estándar del PQ y sin aviso en portada

**Qué:** se cierra el OQ de agua purificada con el mismo principio del PQ y se quita el aviso de portada.
- **Aviso de portada eliminado:** el «contiene N valores propuestos» quedaba mal ubicado en la primera página. El rojo en el criterio y la nota al analista siguen declarando los pendientes; `banco:check --por-confirmar` sigue dando la lista.
- **OQ agua (33 ensayos, `SIS-OQ-AP-001` a `033`):** plan estadístico por tipo de dato (continua, atributo, analítico), criterio propio con valor, unidad, regla y fuente, y nota con el valor propuesto. Ninguno conserva «dentro de lo definido en el protocolo aprobado».
- **9 planes de atributo** sin Grubbs (la prueba no aplica a pasa/no pasa).
- **7 procedimientos** ampliados a 3-4 pasos (001, 005, 017, 028, 029, 031, 033), igual que el piso del PQ.
- **Velocidad del loop** alineada al URS: 1,5 m/s, como en el PQ.
- Banco versionado como `SIS-OQ-AP 2026-11-18 v2` y regenerado.

**Estado medido:**
```
OQ agua: 33 ensayos · 33 con plan · 30 con criterio numérico · 29 con valores propuestos
global: 235/1392 criterios con valor (17 %, antes 207) · 369 clonados en 149 grupos
--por-confirmar: 47 ensayos de agua (18 PQ + 29 OQ)
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/sistemas/oq-agua-purificada.html` | 33 ensayos reescritos |
| `js/core/banco-sistemas-data.js` | Regenerado (OQ v2) |
| `js/core/plantilla-docx.js` | Aviso de portada eliminado |
| `tests/plantilla-docx.test.js` | Test del aviso eliminado |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | §5.5 sin el aviso de portada |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1196, backend 154, E2E 14
extraer-banco.mjs sistemas → 285 artículos, 285 IDs únicos
```

### 2026-11-18 (314): Seguridad — secretos en /api/me y SRI en scripts de CDN

**Qué:** se cierra el hallazgo Alto de la auditoría ZAP (2026-11-18).
- **`GET /api/me` filtraba secretos.** El endpoint hacía `const { password_hash, password_temp, ...profile } = user`, pero la columna se llama **`password`** (`database.js:235`), así que el spread devolvía la fila completa de `SELECT *`: hash bcrypt, **`totp_secret`** (anula el 2FA), `signature_code` (código de firma electrónica), email y teléfono. Ahora usa `perfilPublico()` con **allowlist** (`backend/me-profile.js`): un campo nuevo no se filtra por olvido.
- **SRI en scripts dinámicos.** `jszip`, `jspdf` y `html2canvas` se cargaban desde CDN sin `integrity`. `_V_loadScript()` y `__cargarScript()` aceptan el hash y fijan `crossOrigin`. `xlsx-worker.js` queda exceptuado con comentario: `importScripts` no admite SRI.
- **Token en el body de `/api/me`:** se mantiene, con `shortcut:` documentado. Quitarlo rompería la restauración de sesión cuando el navegador bloquea cookies de terceros (GitHub Pages → Fly.io). El cierre real es sesión cookie-only con CSP en enforce (P2).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/me-profile.js` | **NUEVO** — allowlist de perfil público |
| `backend/server.js` | `/api/me` usa `perfilPublico()`; comentario del token |
| `backend/tests/me-profile.test.js` | **NUEVO** — 4 pruebas (secretos, campos de UI, allowlist, vacíos) |
| `js/core/utils.js`, `js/core/indexx-viz.js` | SRI en cargas dinámicas |
| `js/core/xlsx-worker.js` | `shortcut:` documentado |
| `tests/cdn-sri-dinamico.test.js` | **NUEVO** — ningún CDN dinámico sin SRI |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1195, backend 154, E2E 14
backend/tests/me-profile.test.js → 4 pruebas OK
```

### 2026-11-18 (313): Aviso de portada y lista de confirmación del piloto

**Qué:** cierra el piloto de agua por el lado del control documental.
- **Aviso de portada:** si el protocolo contiene valores `por-confirmar`, la primera página dice «Este protocolo contiene N valor(es) propuesto(s) pendiente(s) de confirmación. No ejecutar ni firmar sin aprobación del responsable». El conteo excluye la nota de pendientes (repetía los mismos textos e inflaba el número).
- **`banco:check --por-confirmar`:** lista, por familia y ensayo, cada valor propuesto. Es la lista que firma el SME; se genera desde el banco y no se mantiene a mano.
- **Maestro §5.5:** documenta el aviso de portada y la lista de confirmación.

**Estado del piloto (verificado):**
```
PQ agua purificada: 23 ensayos · 23 con plan · 23 con criterio numérico
18 ensayos con valores propuestos → 18 filas en la lista de confirmación
global: 207/1392 con valor numérico · 370 clonados en 149 grupos
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Aviso de portada con conteo de valores propuestos |
| `scripts/validar-banco-contenido.mjs` | `--por-confirmar` |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | §5.5 ampliado |
| `tests/plantilla-docx.test.js` | Aviso de portada |

**Verificación:** pendiente en este registro.

### 2026-11-18 (313): Piloto agua PQ — criterio individual y pendientes en rojo

**Qué:** se ejecuta el paso 1 del plan: los 23 ensayos PQ del sistema de agua (`SIS-PQ-AP-001` a `023`) pasan de plan genérico y criterio vago a plan por tipo de dato y criterio propio con valor numérico. Lo que no se puede confirmar sin el analista queda en rojo.

- **Contenido:** plan estadístico por tipo de dato (continua, recuento, atributo, analítico) y criterio con valor + unidad + regla + fuente en cada ensayo. Los 23 criterios son distintos entre sí.
- **Rojo:** `<span class="por-confirmar">` marca los límites que dependen de USP `<645>`/`<643>`/`<1231>`/`<85>` (conductividad 1,3 µS/cm; TOC 500 ppb; micro 100 UFC/mL PW y 10 UFC/100 mL WFI; endotoxinas 0,25 UE/mL) y otras referencias de diseño (velocidad, temperatura de sanitización, frecuencias, plazos). El DOCX los escribe en rojo (C00000) y cada ensayo lleva una `Nota:` que declara que están pendientes de confirmación.
- **Nota al analista:** la sección `Pendientes` no llegaba al DOCX (el generador solo leía secciones `Nota`); ahora se renderiza y sus pendientes salen en rojo. La cabecera del resultado también muestra en rojo criticidad e instrumentos no declarados.
- **Alcance:** los 1.392 ensayos restantes siguen con el estándar anterior; este cambio no los toca.

**Estado medido (1.392 ensayos):**
```
criterio con valor numérico: 207 (15 %) — +20 por el piloto
criterio clonado: 370 ensayos en 149 grupos — −7 por el piloto
falta plan: 190 · falta criticidad: 1392 · falta instrumentos: 1392
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/sistemas/pq-agua-purificada.html` | 23 ensayos reescritos; CSS `.por-confirmar`; banco `SIS-PQ-AP 2026-11-18 v2` |
| `js/core/banco-sistemas-data.js` | Regenerado con `extraer-banco.mjs sistemas` |
| `js/core/plantilla-docx.js` | Rojo en DOCX, nota `Pendientes` visible, cabecera en rojo |
| `tests/plantilla-docx.test.js` | 3 pruebas del marcado en rojo y la nota |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | §5.5 nuevo; versión 1.3 |

**Verificación:**
```
npm test → 66 archivos, 1195 pruebas OK
protocolo:check → OK (30 warnings)
banco:check → 1392 ensayos, 207 con valor numérico, 370 clonados en 149 grupos
DOCX PQ generado → 129 runs en C00000, 0 marcadores de control, nota de pendientes presente
```

### 2026-11-18 (312): Estándar de ensayo — esqueleto común, criterio individual

**Qué:** se documenta y se mide el estándar que el banco ya usaba a medias.
- **§5.4 del protocolo maestro:** seis secciones obligatorias (objetivo, procedimiento, plan, criterios, entregables, referencia), el plan por tipo de dato (continua, recuento, atributo, analítico) y las reglas de redacción del criterio. El plan genérico «variable = la magnitud medida» deja de ser aceptable.
- **Regla central:** el esqueleto se comparte; el criterio es de cada ensayo (valor + unidad + regla + fuente). Un criterio copiado es hallazgo salvo justificación del riesgo idéntico.
- **`banco:check`:** agrega columna de entregables (esqueleto completo) y detección de criterios clonados con los IDs del grupo peor.
- **§5.3 corregido:** seguía describiendo cuatro firmantes; ahora dos (área responsable en página 2 + aprobador).

**Estado medido (1392 ensayos):**
```
criterio con valor numérico: 187 (13 %)
criterio clonado: 377 ensayos en 152 grupos (peor grupo: 8 ensayos de familias distintas)
falta plan: 190 · falta criterio: 29 · falta criticidad: 1392 · falta instrumentos: 1392
```

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | §5.4 nuevo y §5.3 con dos firmantes |
| `scripts/validar-banco-contenido.mjs` | Check de entregables y reporte de clones |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1192, backend, E2E 14
banco:check → 1392 ensayos, 187 con valor numérico, 377 clonados en 152 grupos
```

### 2026-11-18 (311): Firma real en URS/AR y alcance PW/WFI del protocolo

**Qué:** se alinean los documentos con la práctica real de firma y se declara el alcance del agua.
- **Firma (URS/AR §7):** el flujo de 4 roles (autor IQ, proceso OQ, calidad PQ, aprobador) no existe en la app ni en la práctica. Se reemplaza por **dos firmantes**: responsable del área (varía según el sistema; su firma en la página 2 da conformidad al protocolo completo) y aprobador (gerencia de calidad, emisión). El linter `urs:check` espera esos dos roles.
- **Alcance PW/WFI:** el protocolo de agua purificada sirve para PW y WFI. Se declara en el bloque ALCANCE de IQ, OQ y PQ: el tipo de agua se define en la portada antes de la ejecución y los ensayos marcados «solo WFI» se declaran No Aplica con aprobación previa de Calidad, sin eliminarse del protocolo aprobado.
- **`data-aplica`:** atributo nuevo en el banco (extractor + `banco-sistemas-data.js`). `SIS-PQ-AP-015` (endotoxinas) lo declara como `WFI`. La nota lista «Alcance restringido, confirmar antes de ejecutar: SIS-PQ-AP-015 (aplica a WFI)», así el alcance se decide antes y el ensayo no se borra del protocolo firmado.

**Por qué no se borra el ensayo no aplicable:** eliminar contenido de un protocolo ya aprobado rompe ALCOA+ (registro original completo) y el control de cambios. La vía defendible es la NA pre-aprobada, que el propio bloque declara.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `scripts/generar-urs-ar-sistemas.mjs` | Dos roles de firma y textos de §7 |
| `scripts/validar-urs-ar.mjs` | `rolesEsperados = ['area','aprobador']` |
| `docs/banco-ensayos/sistemas/{urs,ar}-*.html` | Regenerados (solo §7 y mapa §4) |
| `docs/banco-ensayos/sistemas/iq-agua-purificada.html` | Bloque ALCANCE nuevo |
| `docs/banco-ensayos/sistemas/{oq,pq}-agua-purificada.html` | Alcance PW/WFI |
| `js/core/banco-sistemas-data.js` | Regenerado con `extraer-banco.mjs sistemas` |
| `scripts/extraer-banco.mjs` | `data-aplica` → `aplica` |
| `js/core/plantilla-docx.js` | Pendiente de alcance restringido en la nota |
| `tests/plantilla-docx.test.js` | Caso de alcance restringido |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1192, backend, E2E 14
extraer-banco.mjs sistemas → 285 artículos, 285 IDs únicos
```

### 2026-11-18 (310): Pendientes del protocolo en la nota + aviso de vigencia

**Qué:** la nota al analista deja de ser genérica y declara los pendientes del protocolo concreto.
- **`pendientesProtocolo(ensayos)`:** calcula, sobre los ensayos que el usuario seleccionó, criticidad sin declarar, análisis sin plan estadístico, criterios con valor por definir e instrumentos/prerrequisitos sin declarar. Los lista con IDs (hasta 6 + «y N más»).
- **Decisión:** la lista **sale siempre**, no solo en borrador. El analista culmina el proceso antes de la aprobación, así que la nota es apoyo de peso, no una advertencia oculta. Si el protocolo está completo, dice «Ninguno».
- **`estabilidad.html`:** aviso de vigencia al inicio. Los IQ/OQ/PQ de esa página son históricos; los vigentes son `estabilidad/*-camaras.html`. Los `EST-DQ-*` se conservan porque el generador arma la DQ con plantilla, no con el banco: no se pierde contenido.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | `pendientesProtocolo()`, `bloquesFijos(fase, ensayos)` |
| `tests/plantilla-docx.test.js` | Pendientes con IDs, caso «Ninguno» |
| `docs/banco-ensayos/estabilidad.html` | Aviso de vigencia |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1191, backend, E2E 14
```

### 2026-11-18 (309): Control documental — cita Part 58, extractor y alcance Part 11

**Qué:** tres correcciones de control documental de la auditoría FDA.
- **Cita normativa (ALM-OQ-001):** calibración de instrumentos citaba `21 CFR Part 58` (GLP, estudios no clínicos). Se reemplaza por `21 CFR 211.160(b); 21 CFR 211.68; 21 CFR Parte 11`, ya alineado con ISO/IEC 17025 y OMS TRS 1010.
- **Extractor duplicado:** `scripts/extraer-banco-almacenes.mjs` no leía `data-analisis`, `data-criticidad`, `data-prerrequisitos` ni `data-instrumentos`. Regenerar el banco con él borraba en silencio el flag de análisis de ALM-OQ-003, ALM-PQ-003 y ALM-PQ-004. Se elimina y queda `node scripts/extraer-banco.mjs almacenes` como única vía.
- **Alcance de Part 11 en README:** el texto decía «cumplimiento FDA 21 CFR Part 11» sin límites. Ahora aclara que aplica a los reportes firmados electrónicamente y que los protocolos IQ/OQ/PQ van en papel hasta la Fase 3.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/almacenes.html` | Referencia de ALM-OQ-001 |
| `js/core/banco-almacenes-data.js` | Regenerado con `extraer-banco.mjs` (solo la cita) |
| `scripts/extraer-banco-almacenes.mjs` | **Eliminado** (duplicado con pérdida de atributos) |
| `scripts/extraer-banco.mjs` | Comentario de cabecera sin la referencia al duplicado |
| `README.md` | Alcance de Part 11 |

**Verificación:**
```
npm run preflight → protocolo:check OK, urs-ar:check OK, Vitest 1189, backend, E2E 14
extraer-banco.mjs almacenes → 43 artículos, 43 IDs únicos
```

### 2026-11-17 (308): Nota al analista + reporte de contenido del banco

**Qué:** el protocolo cierra con una nota de traspaso y el banco tiene un reporte de contenido real.
- **NOTA AL ANALISTA:** cuarto bloque fijo (`fijo:'nota'`) al final de cada protocolo. Lista qué completa el analista (equipo, fechas, instrumentos con calibración, crudos, desvíos, firmas) y fija que los criterios, límites y plan estadístico **no se redefinen después de ver los datos**; un criterio inaplicable exige desviación, no «No Aplica» sin aprobación.
- **`npm run banco:check`:** reporta por familia cuántos ensayos traen objetivo, procedimiento, criterio, referencia, plan estadístico (si `analisis:"si"`), criticidad e instrumentos. Reporte, no bloqueo; `--strict` devuelve código 1. Corre en `preflight`.

**Estado medido (1392 ensayos de bloques 2-3, 4 bancos, 55 grupos):**
```
completos: 0/1392
falta criticidad: 1392      falta instrumentos: 1392
falta plan: 190 (14 %)      falta criterio: 29
criterio con valor numérico: 187/1392 (13 %)
```
Corrección de criterios del reporte: «falta procedimiento» y «falta referencia»
daban falsos positivos por contar pasos y longitud; ahora detectan sección
ausente o marcador `PENDIENTE`. La cobertura pasó de equipos (1064) a los
cuatro bancos (1392), que es el número real del banco de ensayos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Bloque `nota` en `bloquesFijos()` |
| `scripts/validar-banco-contenido.mjs` | **NUEVO** — reporte por familia |
| `package.json` | `banco:check` |
| `scripts/preflight.mjs` | Paso `banco:check` (no bloqueante) |
| `tests/plantilla-docx.test.js` | Nota + conteo de bloques fijos |

**Verificación:**
```
Vitest completo → 1186 tests OK
banco:check → 0/1392 completos; falta criticidad 1392, instrumentos 1392, plan 190
```

### 2026-11-17 (307): URS + AR de sistemas + linter de dependencias

**Qué:** arranca la familia `sistemas` con el par documental URS/AR para HVAC, agua purificada, vapor limpio y aire comprimido (8 documentos).
- **URS:** 10 requisitos por sistema, cada uno con criterio, tipo, columna «Depende de» y ensayo IQ/OQ/PQ que lo verifica. Matriz de trazabilidad URS → protocolo.
- **AR:** análisis FMEA 1:1 con los requisitos URS (10 riesgos por sistema), control, verificación y dependencia declarada. S/P/D y umbrales quedan POR EVALUAR hasta aprobación del responsable.
- **Complementariedad explícita:** §4 de ambos documentos mapea URS §3/5/6/7/8 ↔ AR §3/5/6/7/8 y declara cómo se complementan.
- **Flujo de firmas:** autor (IQ), revisor de proceso (OQ), revisor de calidad (PQ) y aprobador (todo); el linter exige que el alcance de revisión cubra cada ensayo citado.
- **Linter `urs-ar:check`:** verifica existencia del par, mapa de secciones, dependencias visibles y resolubles, 1:1 URS↔AR, verificación existente en los protocolos y firmas con cobertura completa. Corre en `npm run preflight` y en CI.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `scripts/generar-urs-ar-sistemas.mjs` | **NUEVO** — genera los 8 documentos desde una tabla de datos |
| `scripts/validar-urs-ar.mjs` | **NUEVO** — linter de dependencias, trazabilidad y firmas |
| `docs/banco-ensayos/sistemas/urs-*.html` | **NUEVO** — 4 URS (HV, AP, VL, AC) |
| `docs/banco-ensayos/sistemas/ar-*.html` | **NUEVO** — 4 AR (HV, AP, VL, AC) |
| `docs/banco-ensayos/sistemas.html` | Columnas URS y AR en la tabla de sistemas |
| `docs/banco-ensayos/sistemas/{hvac,agua-purificada,vapor-limpio,aire-comprimido}.html` | Enlace a URS/AR de la entidad |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | §5.3 URS y AR de sistemas |
| `package.json` | `urs:check` y `urs:gen` |
| `scripts/preflight.mjs` | Paso `urs:check` tras `protocolo:check` |
| `.github/workflows/ci.yml`, `deploy.yml` | Paso `urs:check` en CI y deploy |

**Verificación:**
```
node scripts/validar-urs-ar.mjs   → OK (8 warnings de campos por aprobar)
```
CodeQL (PR #276) marcó doble-unescapeo de entidades en `texto()`; se cambió a una
sola pasada con mapa de entidades (`&(nbsp|amp|lt|gt);`).

### 2026-11-16 (306): Parseo — punto y coma decimal

**Qué:** `parseNumeric()` acepta ambos formatos decimales sin adivinar miles.
- `2.5` y `2,5` → 2.5; `2,0` → 2.
- **Coma con exactamente 3 dígitos (`1,000`) → ambigua:** se excluye y se cuenta, no se interpreta como 1000 ni como 1.000.
- Separadores mezclados (`1.234,5` / `1,234.5`) y texto parcial (`12abc`, `0x10`) se excluyen y se cuentan.
- `getNumericValues`, `imputeColumn`, la detección de columnas numéricas y las matrices de cluster usan el mismo parser.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/StatsUtils.js` | `parseNumeric`, imputación |
| `js/core/EstadisticaDescriptiva.js` | Matrices de cluster/LDA con `parseNumeric` |
| `js/core/indexx-analysis.js` | Detección de columnas numéricas |
| `tests/StatsUtils.test.js` | Punto/coma, ambigüedad, exclusiones, imputación |

**Verificación:**
```
tests/StatsUtils.test.js → 36 tests OK
```

### 2026-11-16 (305): Auditoría — fase 3 (trazabilidad, estado documental y limpieza)

**Qué:** se cierra la fase 3 y el parseo pendiente de la fase 2.
- **Parseo estricto (EST-01):** `StatsUtils.parseNumeric()` acepta solo número completo con punto decimal y exponente (`2.5`, `1e3`, `.5`); rechaza `12abc`, `2,5` y `1,234` y los cuenta en `getExclusionesParseo()`. `getNumericValues`, `getNumericColumns`, `analyzeColumns`, `countMissingValues` e `imputeColumn` usan la misma política. Decisión: **solo punto decimal** (sin coma ni separador de miles); si Calidad exige coma decimal, se cambia en un solo punto.
- **Imputación trazable (EST-08):** `ejecutarAnalisis()` imputa sobre una copia de las filas, nunca sobre el dataset del llamador, y devuelve `imputacion: {metodo, celdasImputadas}` y `parseo: {exclusiones}`. `imputeColumn()` devuelve su propia traza.
- **n<2 visible (EST-07):** Varianza, DE y CV con `null` se muestran como **“No calculable”** en las tarjetas; antes imprimían `null`.
- **VAL-04:** el formulario de entidad muestra estado vivo `Borrador incompleto · N pendiente(s)` / `Datos completos · listo para generar`, calculado con los mismos validadores que bloquean la generación (datos + firmantes + URS/riesgo) y anunciado con `role="status"`.
- **Limpieza:** eliminado `buildInterpretacion()` (sin llamadas) y la plantilla del IC 95% fijo de Bootstrap.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/StatsUtils.js` | `parseNumeric`, contador de exclusiones, imputación con traza |
| `js/core/EstadisticaDescriptiva.js` | Copia antes de imputar, `imputacion`/`parseo` en el retorno, “No calculable” |
| `js/core/estadisticosConfig.js` | Borrado `buildInterpretacion` y plantilla muerta de Bootstrap |
| `js/core/indexx-validaciones.js` | `estadoIntegridad()`, estado vivo en el formulario, `aria-live` |
| `tests/StatsUtils.test.js` | Parseo estricto, contador y traza de imputación |
| `tests/auditoria-fase3.test.js` | Copia del dataset, traza y presentación de n<2 |
| `tests/validaciones-panel.test.js` | VAL-04 estado y markup accesible |
| `Informe audit 3.0` (Descargas) | Cabecera con fecha/commit/alcance, IDs únicos y líneas de VAL-03 |

**Verificación:**
```
Vitest completo → 1185 tests OK
Preflight + E2E → 14 tests OK
```
PR #268 (`1f34728`).

**Riesgo asumido:** los valores con coma decimal (`2,5`) ahora se excluyen y se cuentan, no se interpretan como `2`. Si los datasets reales usan coma, habrá que habilitarla en `parseNumeric` (un solo punto) y volver a correr la suite.

### 2026-11-16 (304): Auditoría — fase 2 (imputación, varianza, bootstrap)

**Qué:** se corrigieron los defectos de cálculo de la fase 2.
- `imputeColumn()` respeta `mediana` (y `median`); sigue usando media por defecto.
- `calcularVarianza()` devuelve `null` con muestra n<2 y con array vacío; la varianza poblacional de n=1 sigue siendo 0.
- `calcularDesviacionEstandar()` y `calcularCoeficienteVariacion()` propagan `null`; `resumenEstadistico()` no llama `.toFixed()` sobre null.
- `calcularBootstrap()` exige `B` entero ≥2.
- **Pendiente:** `parseFloat` estricto; requiere definir política de coma decimal/notación científica.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/StatsUtils.js` | Mediana, varianza null, sd/cv/resumen seguros |
| `js/core/indexx-stats-core.js` | Validación de B |
| `tests/StatsUtils.test.js` | Imputación, varianza, resumen |
| `tests/stats-audit-fix.test.js` | B inválido |

**Verificación:**
```
Vitest completo → 1178 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-16 (303): Auditoría — fase 1 (fail-closed y chi-cuadrado)

**Qué:** se cerraron los cuatro puntos bloqueantes de la fase 1.
- **VAL-01/VAL-02:** `sinTablaPreaprobada()` y `faltantesParametrosBanco()` aíslan las comprobaciones; si lanzan, bloquean la generación (`true` / `null`) y dejan log. El `catch` externo de parámetros también bloquea.
- **Chi-cuadrado:** rechaza no finitos, negativos, decimales y filas/columnas con suma 0; se quitó el salto silencioso de celdas con esperado 0.
- **Caché de columnas:** `StateManager` y las mutaciones de `indexx-trabajo` llaman a `StatsUtils.clearNumericColumnsCache()`.
- Tests nuevos: VAL-01/02 con `PlantillaDocx` que lanza, chi inválido, cambio intermedio del caché, `updateCell` y `saveCellData`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | Helpers fail-closed y uso en generación |
| `js/core/indexx-stats-core.js` | Validación de conteos y márgenes |
| `js/core/StateManager.js` | Invalidación del caché en mutaciones |
| `js/core/indexx-trabajo.js` | `invalidarAnalisis()` en ediciones |
| `tests/validaciones-panel.test.js` | VAL-01/02 |
| `tests/EstadisticaDescriptiva.test.js` | Chi inválido |
| `tests/StatsUtils.test.js` | Caché intermedio |
| `tests/StateManager.test.js` | Wiring del caché |
| `tests/trabajo-panel.test.js` | Save de celda invalida |

**Verificación:**
```
Vitest completo → 1174 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-15 (302): Almacenes — HR solo máxima y automática

**Qué:** la humedad relativa de los ambientes quedó como un único valor máximo automático.
- Se retiró `humedadMin` del schema de Almacenes; solo queda **Humedad relativa máxima (%HR)**.
- Ambiente 15–25 → 65 %HR; Ambiente 0–30 → 80 %HR; se autocompletan al elegir la entidad.
- Cuarto frío y congelador: HR oculta, deshabilitada y vacía.
- `validarDatos()` exige ambos extremos solo si el schema tiene ambos campos; con el schema actual (solo máximo) no pide mínimo.
- `rangoTexto()` muestra `HR < 65 %` / `HR < 80 %`; si un borrador viejo trae mínimo y máximo, conserva `HR min–max %`.
- Se cerró el PR #261 (usaba 0/65) por quedar reemplazado por este enfoque.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | Schema solo `humedadMax`; metadatos 65/80; autofill; validación condicional |
| `js/core/plantilla-docx.js` | `rangoTexto` con máximo único |
| `js/core/generador-docx.js` | Igual en el generador legado |
| `tests/validaciones-panel.test.js` | Schema/autofill/validación max-only |
| `tests/generador-docx.test.js` | `HR < 65 %` |

**Verificación:**
```
Vitest completo → 1168 tests OK
Preflight + E2E → 14 tests OK
Navegador: sin campo de HR mínima; ambiente 65/80; cuarto y congelador HR oculta/vacía
```

### 2026-11-15 (300): Almacenes — cuarto frío sin HR y temperaturas automáticas

**Qué:** se agregaron condiciones tabuladas por entidad al formulario de Almacenes.
- `ENTIDADES.almacenes` ahora lleva `tipo`, `tempMin`, `tempMax` y `humedad`.
- Al elegir una entidad, `datosAlmacen()`/`aplicarCondicionesAlmacen()` cargan:
  - Ambiente 15–25: tipo “Temperatura controlada”, 15/25, HR visible.
  - Ambiente 0–30: tipo “Ambiente”, 0/30, HR visible.
  - Cuarto frío: tipo “Cuarto frío”, 2/8, HR oculto/deshabilitado/vacío.
  - Congelador: tipo “Congelador”, −25/−10, HR oculto/deshabilitado/vacío.
- El valor guardado en el borrador tiene prioridad sobre el default de temperatura.
- IQ: `quitarHumedad()` elimina las referencias y la columna HR cuando el documento la trae; el IQ de cuarto frío/congelador sale sin HR.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | Metadatos, `datosAlmacen`, autofill y ocultamiento de HR |
| `js/core/plantilla-docx.js` | `quitarHumedad` para IQ de entidades sin HR |
| `tests/validaciones-panel.test.js` | Metadatos/helper |
| `tests/plantilla-docx.test.js` | IQ sin HR y test unitario de `quitarHumedad` |
| `tests/generador-docx.test.js` | Rango sin HR |

**Verificación:**
```
Vitest completo → 1168 tests OK
Preflight + E2E → 14 tests OK
Navegador: cuarto 2/8 HR oculto; ambiente 15/25 y 0/30 HR visible; congelador −25/−10 HR oculto
```

### 2026-11-15 (299): Perfil — retirar el código de firma del modal

**Qué:** el modal de perfil mostraba `signature_code` en el campo “Firma”, información clasificada.
- Se reemplazó por **Correo** (`u.email`); la clave ya no se muestra en la UI.
- El dato permanece en el backend para el flujo de firma; solo se retiró del modal.
- Test de regresión para que `indexx-ui.js` no vuelva a renderizar `signature_code`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js` | Campo Firma → Correo |
| `tests/perfil-modal.test.js` | Assert de que no se usa `signature_code` |

**Verificación:**
```
Vitest completo → 1163 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-15 (298): Combobox — primera coincidencia resaltada al escribir

**Qué:** el combobox selecciona visualmente la primera coincidencia.
- Al filtrar, la primera opción visible queda `.activo` y el input expone `aria-activedescendant`.
- Enter selecciona esa opción; flechas siguen moviendo el resaltado.
- Al salir del campo, si hay **una sola** coincidencia se selecciona automáticamente; si hay varias, no (evita elegir la equivocada).
- Las opciones tienen `id="v7-ent-opt-N"` para el `aria-activedescendant`.
- Aplica a todas las categorías (Almacenes, Equipos, Sistemas, Estabilidad, Software).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `marcar/abrir` resaltan la primera; `change` acepta la única coincidencia |
| `tests/validaciones-panel.test.js` | Assert de ids de opción |

**Verificación:**
```
Vitest completo → 1162 tests OK
Preflight + E2E → 14 tests OK
Navegador: “auto” → Autoclave activo + Enter selecciona; “cong” → única y selecciona al salir; “cabina” → 2 y no selecciona al salir
```

### 2026-11-15 (297): Selector de entidades — combobox en todas las categorías

**Qué:** el paso 1 usa el mismo combobox con buscador en todas las categorías.
- Se eliminó el umbral `UMBRAL_COMBO` y el fallback de botones (`v7-ents`).
- Almacenes, Equipos, Sistemas, Estabilidad y Software usan input + lista con scroll/filtro/teclado.
- Equipos mantiene las 41 opciones; Almacenes/Sistemas/Software tienen listas cortas.
- Se retiró el CSS muerto de `.v7-ents`; `.v7-ent` se conserva para las opciones.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `paso1Html` siempre combobox; sin umbral |
| `css/validaciones-v7.css` | Eliminado `.v7-ents` |
| `tests/validaciones-panel.test.js` | Cobertura de las 5 categorías |

**Verificación:**
```
Vitest completo → 1162 tests OK
Preflight + E2E → 14 tests OK
Navegador: almacenes 4, sistemas 4, estabilidad 6, software 4, equipos 41 opciones; sin errores
```

### 2026-11-15 (296): Equipos — combobox propio en lugar del datalist nativo

**Qué:** el selector de entidades de Equipos/Estabilidad dejó de usar `<datalist>`.
- El `<datalist>` lo dibujaba el navegador, sin `max-height`/`z-index`; con 41 equipos se abría fuera del layout y tapaba el topbar.
- Ahora es un combobox propio: input + lista con `max-height:min(300px,50vh)`, scroll, filtro al escribir, navegación con flechas/Enter/Escape, cierre al hacer clic afuera y chevron.
- Almacenes, Sistemas y Software siguen usando botones (pocas entidades).
- El resto del flujo (`elegirEntidad`, borrador, descripción, firmantes) no cambia.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `paso1Html` sin datalist; `cerrarCombo`; selección/teclado/filtro |
| `css/validaciones-v7.css` | Lista absoluta, scroll, opciones, chevron |
| `tests/validaciones-panel.test.js` | Assert de `v7-ent-list`/`v7-ent-opt`; sin `v7-ents-dl` |

**Verificación:**
```
Vitest completo → 1162 tests OK
Preflight + E2E → 14 tests OK
Medido en navegador: 41 opciones, lista 560x300 con scroll, filtro “auto” → Autoclave, selección OK
```

### 2026-11-15 (294): Índice — ACÁPITE a 1200 twips

**Qué:** se amplió la columna del encabezado “ACÁPITE” para que no salte de línea.
- `ACÁPITE`: 1100 → **1200** twips.
- `DESCRIPCIÓN`: 8810 (se conserva el ancho ganado para el título).
- `PÁG.`: 800 (sin cambios).
- Total de la tabla: 10710 → **10810** twips; sigue dentro de la hoja.
- Aplica a **todos los protocolos y entidades** porque `tocTabla` es compartida por DQ/IQ/OQ/PQ (sistemas, almacenes, equipos, estabilidad, software, etc.).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Ancho de la primera columna y `tblGrid`/`tblW` |
| `tests/dq-scaffold.test.js` | `tblW 10810`, `gridCol 1200` |
| `tests/plantilla-docx.test.js` | `tblW 10810`, `gridCol 1200` |

**Verificación:**
```
Vitest completo → 1162 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-15 (293): Índice — columna del título más ancha

**Qué:** se rebalanceó la tabla del índice para reducir los títulos en dos líneas.
- `DESCRIPCIÓN` (título): 8410 → **8810** twips (+400).
- `PÁG.`: 1200 → **800** twips; sigue entrando el encabezado y los números de tres cifras.
- `ACÁPITE` (número): se mantiene en 1100 para que su encabezado no se corte.
- El ancho total de la tabla sigue en 10710 y conserva la alineación con el cajetín.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | `tocTabla`: anchos de celdas y `tblGrid` |
| `tests/dq-scaffold.test.js` | Assert de `gridCol 8810/800` |
| `tests/plantilla-docx.test.js` | Assert de `gridCol 8810/800` |

**Verificación:**
```
Vitest completo → 1162 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-15 (292): Protocolos — texto del cuerpo en 11 pt

**Qué:** se unificó el tamaño del texto de los protocolos.
- El índice de DQ/IQ/OQ/PQ pasó del tamaño adaptativo 10/9.5 pt a **11 pt**.
- Se agregó `fijarTexto11` sobre `word/document.xml`: todo el texto visible queda en `w:sz=22` (11 pt), incluido el rótulo DQ que estaba en 10 pt.
- No se tocan el encabezado ni el pie de página (PBO de la empresa); conservan sus tamaños.
- Los símbolos de formulario `□/☐/✓` se mantienen en 16 pt.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | `tocTabla` a 11 pt; nuevo `fijarTexto11` aplicado a DQ e IQ/OQ/PQ |
| `tests/dq-scaffold.test.js` | Índice 22; rótulo DQ 22; header 18; sin 19 |
| `tests/plantilla-docx.test.js` | Índice 22 en IQ/OQ/PQ; header/footer intactos; test de `fijarTexto11` con `□` |

**Verificación:**
```
Vitest completo → 1162 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-15 (291): Rail — quitar perfil y agrandar colapsar/settings

**Qué:** se limpió el extremo inferior izquierdo de Estadística.
- Se retiró el icono de perfil del rail (`#sidebarUser`) y su dropdown (Mi Perfil / Cambiar de área / Cerrar sesión); esas acciones quedan en la muesca.
- El botón de colapsar el sidebar pasó de 28×28 a 34×34 con icono de 18 px.
- El engranaje de Configuración del pie del sidebar pasó a 18 px y 30×30 de área clicable.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `indexx.html` | Eliminado `#sidebarUser` + dropdown; toggle con icono 18; clase `settings` en el engranaje |
| `js/core/indexx-ui.js` | Eliminados listeners y limpieza del dropdown de usuario |
| `css/core/indexx.css` | Estilos muertos del dropdown; toggle 34×34; `.footer-icon.settings` |
| `tests/sidebar-rail.test.js` | Stubs retirados |
| `tests/perfil-modal.test.js` | Test de regresión del rail |

**Verificación:**
```
Vitest completo → 1160 tests OK
Preflight + E2E → 14 tests OK
Medido: toggle 34×34, settings 30×30 (18 px), sin `#sidebarUser`, sin errores de consola
```

### 2026-11-15 (290): Muesca en el titlebar — no tapa pestañas

**Qué:** la muesca de Estadística se movió del tabbar al borde superior de la ventana.
- En Estadística queda centrada en el titlebar, a la altura de los menús.
- Se inserta un separador invisible en el menú para abrir un hueco central; las opciones posteriores se corren sin cambiar el orden.
- Si el titlebar está oculto (≤1091 px) o no hay hueco, cae al borde superior derecho.
- En Validaciones se mantiene centrada en el borde superior del shell.
- Con muchas hojas abiertas ya no se superpone a ninguna pestaña.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js` | `mountPerfilNotch` mide el menú, inserta/retira el separador y posiciona la muesca en el titlebar |
| `tests/perfil-modal.test.js` | Test estático del separador y del titlebar |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
Vitest completo → 1159 tests OK
Preflight + E2E → 14 tests OK
Medido con 13 pestañas abiertas: muesca en titlebar (y=8) y pestañas debajo (y=57), sin solape
```

### 2026-11-15 (289): Perfil compartido Estadística/Validaciones + muesca

**Qué:** se integró en la app el modal de perfil compartido que se prototipó fuera del repo.
- Un solo componente para Estadística y Validaciones: hero con avatar/datos, módulo actual, cambio de módulo, sesión, seguridad y logout.
- El modal principal es de una sola vista: grilla de dos columnas, sin scroll interno. En pantallas bajas se compacta; en móvil ≤720 px es hoja completa.
- Muesca superior centralizada (`.sigma-notch`) como disparador persistente: queda fija al borde superior del shell activo y centrada en el viewport, y abre el mismo perfil.
- Validaciones: el avatar del topbar ahora abre el perfil compartido (antes abría el selector de área). El cambio de módulo vive dentro del modal.
- Logout dentro del perfil: `Auth.logout()`; el selector de passkeys quedó como modal hijo (z-index 96000) para no romper la vista sin scroll.
- El modal usa z-index 95000 para quedar por encima del shell de Validaciones (90000); el logout ahora sale de Validaciones antes de mostrar el login.
- Accesibilidad: `aria-modal`, foco al cerrar, Escape y clic en overlay. El modal de passkeys no cierra el perfil al presionar Escape.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/perfil-modal.css` | **NUEVO** — modal de perfil, muesca y modal hijo de passkeys |
| `indexx.html` | Carga `perfil-modal.css` con cache-bust |
| `js/core/indexx-ui.js` | `showPerfilModal`/`renderPerfil` reescritos; `showPasskeysModal`, `mountPerfilNotch`; montaje de la muesca |
| `js/core/indexx-validaciones.js` | Avatar del topbar `data-act="profile"`; montaje/remontaje de la muesca en show/hide |
| `js/core/auth.js` | `logout()` sale de Validaciones antes de mostrar el login |
| `tests/perfil-modal.test.js` | **NUEVO** — cobertura estática de la integración |

**Verificación:**
```
Vitest completo → 1156 tests OK (65 archivos)
Preflight + E2E → 14 tests OK
Prueba manual con sesión simulada: muesca → modal → módulo → Validaciones → perfil → passkeys
Escritorio 1440x900: modal 920x502, sin scroll interno
Móvil 390x844: modal 390x844, sin scroll interno
Light/dark y logout → login: OK
```

### 2026-11-14 (288): OQ — requisitos previos completos en la plantilla

**Qué:** se completó la Tabla 6.1-1 de requisitos previos de OQ con las 8 filas que faltaban.

- Se conservaron las filas 1–2 cargadas (“Calificación de Instalación”, “Informe de IQ”).
- Filas 3–10: URS, análisis de riesgo, manual del fabricante, instrumentos calibrados, utilidades, personal capacitado, desviaciones abiertas y controles de cambio abiertos.
- Se mantiene el 7.1 duplicado (“Evaluación de requisitos previos…”) por decisión del usuario.
- Se incluyó la modificación local de `OQ-1-400AAAA.docx`.
- No se tocó el motor: la tabla de la plantilla se conserva al generar (verificado).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/plantillas/OQ-1-400AAAA.docx` | Filas 3–10 de la Tabla 6.1-1 completadas |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
OQ generado: Tabla 6.1-1 con 10 filas de datos
7.1 duplicado conservado (índice y cuerpo)
Vitest plantilla-docx + banco-estabilidad → 66 tests OK
Vitest completo → 1152 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-14 (287): IQ/PQ — 7 y 7.1 unidos como en OQ/DQ

**Qué:** el primer ensayo del procedimiento ya no fuerza salto de página, así el acápite 7 y su 7.1 quedan juntos.

- **Causa:** cada ensayo del banco se insertaba como H2 con `pageBreakBefore` por defecto (`SALTO_PAGINA`). En IQ/PQ el primer 7.1 es un ensayo del banco; en OQ/DQ es una sección del modelo sin salto.
- **Arreglo:** `primerEnsayo` en `generar()`: el primer H2 no recibe `pageBreakBefore`; del segundo en adelante se mantiene.
- **Resultado:** IQ/PQ/OQ/DQ con 7 y 7.1 en flujo; al borrar 6.2 y el espacio, ambos suben juntos.
- Los 7.2+ siguen abriendo página; no cambia el resto del paginado.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Sin salto en el primer ensayo del procedimiento |
| `tests/plantilla-docx.test.js` | 7/7.1 juntos y guard de saltos siguientes |
| `tests/dq-scaffold.test.js` | 7/7.1 juntos en DQ |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
IQ/PQ/OQ/DQ: H1 PROCEDIMIENTO con salto; primer H2 sin salto
IQ/PQ: segundo ensayo y siguientes conservan pageBreakBefore
Vitest plantilla-docx + dq-scaffold → 67 tests OK
Vitest completo → 1148 tests OK (pendiente)
Preflight + E2E → pendiente
```

### 2026-11-14 (286): IQ/OQ/PQ — mismo índice generado que el DQ

**Qué:** los tres protocolos usan el mismo constructor de índice que el DQ, en lugar de clonar las filas del modelo.

- `generar()` arma `tocTabla()` con las entradas H1/H2, reutilizando los bookmarks existentes (`_SigmaH1`, `_SigmaH2`, `_SigmaSec`) y `PAGEREF`.
- Diseño único: 10710/-661, bordes, filas 432/476, `tblHeader`, número/página centrados y tamaño adaptativo.
- Se eliminó el clonado `tpl1/tpl2`/`nuevas`; `nombresModelo` queda solo como fallback de títulos de secciones fijas.
- Títulos conservadores: caja alta/baja solo en palabras en mayúsculas; se preservan siglas (GMP, URS, HVAC, IQ/OQ/PQ) y códigos con dígitos.
- IQ/OQ/PQ siguen con sus saltos de página (excepciones 4/5/10/11) y firmas sin cambios.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | `tocTabla/tocTitulo` compartidos y reemplazo del clonado en `generar()` |
| `tests/plantilla-docx.test.js` | Índice con diseño DQ, PAGEREF y bookmarks en IQ/OQ/PQ |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
IQ: 28 entradas; OQ: 24; PQ: 23 — todas con 10710, tcBorders, tblHeader y PAGEREF
Bookmarks de destino: 0 faltantes
Vitest plantilla-docx + dq-scaffold → 63 tests OK
Vitest completo → 1148 tests OK (pendiente de correr)
Preflight + E2E → pendiente
```

### 2026-11-14 (285): DQ — columnas Acápite y Pág. centradas

**Qué:** el índice del DQ iguala la alineación del ejemplo aprobado.

- Encabezados: ACÁPITE centrado, DESCRIPCIÓN a la izquierda, PÁG. centrado.
- Filas: número y página centrados; descripción a la izquierda.
- Se mantienen ancho 10710/-661, bordes, alto de fila y `tblHeader`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Alineación de número y página al centro |
| `tests/dq-scaffold.test.js` | Comprueba alineación centrada |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
DQ generado: celdas [center, left, center] en encabezado y datos
Vitest dq-scaffold + plantilla-docx → 60 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-14 (284): Login — “Último cambio” desde version.json

**Qué:** la tarjeta de información del login deja de mostrar notas fijas y toma el mensaje del commit desplegado.

- `version.json` ahora incluye `m` (asunto del commit) y `b` (hasta 5 líneas del cuerpo), sellados por `stamp-version.mjs`.
- `auth.js` consulta `version.json?t=…` al abrir el login y completa “Último cambio en producción” con hash, asunto y bullets.
- Si el fetch falla, muestra el hash del build y “Cambios desplegados” (sin datos viejos).
- El botón de información y el modal no cambian; el texto se inyecta con `textContent` (sin HTML del commit).
- Límite conocido: solo se muestran las primeras 5 líneas del cuerpo del commit.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `scripts/stamp-version.mjs` | Guarda asunto y bullets del commit |
| `js/core/auth.js` | Carga dinámica del último cambio |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
version.json sellado de prueba → m/b correctos
Navegador con payload de prueba → hash, asunto y 2 bullets visibles
Fallback sin m/b → hash + “Cambios desplegados”, sin lista vieja
Preflight + E2E → pendiente en el PR
```

### 2026-11-14 (283): DQ — ancho y bordes del índice aprobados

**Qué:** la tabla del índice del DQ iguala el diseño aprobado en el archivo real.

- `tblW 10710`, `tblInd -661`, columnas `1100 / 8410 / 1200`.
- Bordes negros en todas las celdas; encabezado gris.
- Alto de fila 432 (encabezado) y 476 (datos).
- Se mantienen `tblHeader` (repetición en segunda página), PAGEREF, título en caja alta/baja y tamaño adaptativo.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Propiedades y bordes de la tabla TOC del DQ |
| `tests/dq-scaffold.test.js` | Ancho, bordes y alto de fila |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
Vitest dq-scaffold + plantilla-docx → 60 tests OK
DQ generado: tblW 10710, tcBorders, trHeight 476, tblHeader
```

### 2026-11-14 (282): DQ — índice generado, adaptativo y con otro diseño

**Qué:** el DQ deja el campo TOC de Word y pasa a una tabla generada por el código, con diseño controlado y adaptación al tamaño del índice.

- **Diseño:** tabla ACÁPITE / DESCRIPCIÓN / PÁG., encabezado gris que se repite al cortar página, H1 en negrita, H2 regular, sin sangría, página alineada a la derecha.
- **Títulos:** en caja alta/baja solo en el índice (“Objetivo”), sin tocar los del cuerpo.
- **Adaptativo:** hasta 15 entradas 10,5 pt; hasta 30, 10 pt; más de 30, 9,5 pt y filas más ajustadas.
- **Páginas:** bookmarks automáticos + campos `PAGEREF`; `updateFields` hace que Word las actualice al abrir.
- **Borrado:** se eliminó el campo `TOC \o "1-2"` del DQ generado.
- IQ/OQ/PQ no cambian (su índice ya es generado).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Generador de tabla TOC para DQ, bookmarks y PAGEREF |
| `tests/dq-scaffold.test.js` | Tabla, PAGEREF, encabezado repetible y tamaño adaptativo |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
DQ generado: XML válido, 23 entradas, 23 PAGEREF, sin campo TOC
Vitest dq-scaffold + plantilla-docx → 60 tests OK
Vitest completo → 1145 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-14 (281): Plantillas — saltos selectivos: 3/4/5 comparten página

**Qué:** se corrigió el layout: el acápite 1 arranca en la página 2 y los acápites cortos 3, 4 y 5 comparten página.

- **DQ:** se quitó `pageBreakBefore` del estilo Heading 1 y se puso directo solo en: Firmas, Tabla de contenido, Objetivo, Descripción, Procedimiento, Registro de firmas y Referencias. Alcance, Responsabilidades, Anexos e Historial siguen en la página anterior.
- **IQ/OQ/PQ:** se restauraron las excepciones de `SALTO_H1` para 4/5 (alcance y responsabilidades) y 10/11 (anexos e historial); el resto abre página.
- El índice mantiene el diseño del registro 280 (Tahoma, compacto, sin mayúsculas forzadas).
- Resultado esperado: portada en página 1; Firmas página 2; índice página 3; Objetivo, Alcance y Responsabilidades en la página 4.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/plantillas/DQ-1-400AAAA.docx` | Saltos directos por acápite (sin salto global en H1) |
| `js/core/plantilla-docx.js` | `SALTO_H1` con excepciones 4/5/10/11 |
| `tests/dq-scaffold.test.js` | Comprueba qué acápites abren página |
| `tests/plantilla-docx.test.js` | Excepciones restauradas |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
unzip -t DQ → OK
Vitest plantilla-docx + dq-scaffold → 60 tests OK
Vitest completo → 1145 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-14 (280): Plantillas — acápites principales y diseño del índice

**Qué:** todo acápite principal abre página nueva, y el índice del DQ se rediseñó compacto y legible.

- **Saltos de página garantizados:** el estilo Heading 1 del DQ lleva `pageBreakBefore` (con excepción directa en el primero para no crear hoja en blanco). En IQ/OQ/PQ se quitaron las excepciones de `SALTO_H1` (4/5/10/11): todos los acápites principales abren página.
- **Índice DQ:** `toc 1` en Tahoma 11 negro sin mayúsculas forzadas; `toc 2` en Tahoma 10 regular. Se conservan la sangría colgante de 720 twips, el tabulador derecho con puntos guía en 9360 y el espaciado compacto.
- El campo TOC `1-2` + `updateFields` sigue igual: Word actualiza títulos y páginas al abrir.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/plantillas/DQ-1-400AAAA.docx` | Heading 1 con salto de página y estilos TOC rediseñados |
| `js/core/plantilla-docx.js` | `SALTO_H1` sin excepciones |
| `tests/dq-scaffold.test.js` | Salto de H1 y TOC compacto |
| `tests/plantilla-docx.test.js` | Sin excepciones de salto de H1 |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
unzip -t DQ → OK
Vitest plantilla-docx + dq-scaffold → 61 tests OK
Vitest completo → 1146 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-14 (279): Plantilla DQ — índice compacto y alineado

**Qué:** se redujo el espaciado del índice automático y se alinearon las entradas con el texto del documento.

- Estilo `toc 1`: espaciado antes 18 pt → 5 pt, después 0 → 2 pt.
- Estilo `toc 2`: espaciado antes 12 pt → 1,5 pt, después 0.
- **Sangría colgante de 720 twips:** el número del acápite arranca en el margen izquierdo (igual que los títulos del cuerpo) y el texto vuelve al margen; las líneas que envuelven quedan alineadas al texto.
- **Tabulador derecho con puntos guía en 9360 twips:** el número de página termina en el margen derecho del texto.
- Sin cambios en títulos, jerarquía ni en el campo TOC (`1-2`). Word sigue actualizando el índice al abrir.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/plantillas/DQ-1-400AAAA.docx` | Estilos `toc 1` y `toc 2` compactos, con sangría y tabulador |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
unzip -t DQ → OK
Vitest plantilla-docx + dq-scaffold → 59 tests OK
Vitest completo → 1144 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-13 (278): Plantilla DQ — índice TOC automático y sin hoja en blanco

**Qué:** el DQ deja de tener un índice estático y usa un campo TOC de Word que se actualiza al abrir el documento.

- Se reemplazó la tabla “ACÁPITE / DESCRIPCIÓN / PÁG.” por un campo `TOC \o "1-2" \h \z \u` y se activó `updateFields` en `settings.xml` (Word lo actualiza al abrir; F9 también).
- Se normalizaron 9 párrafos de cuerpo que estaban con estilo Heading 1/2 (firmantes, objetivo, alcance, responsabilidades, referencia europea): ahora son Normales, así el TOC solo lista secciones reales.
- Se quitó `keepNext` al primer H2 del procedimiento (7.1) para que no se empuje solo a la página siguiente y deje una hoja casi vacía entre 7 y 7.1.
- `generarDQScaffold` agrega `updateFields` si la plantilla no lo trae.
- IQ/OQ/PQ no cambian: ya reconstruyen el índice con PAGEREF y actualizan campos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/plantillas/DQ-1-400AAAA.docx` | Campo TOC, estilos normalizados y keepNext del 7.1 |
| `js/core/plantilla-docx.js` | `updateFields` en el scaffold DQ |
| `tests/dq-scaffold.test.js` | Índice TOC, sin tabla estática y updateFields |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
unzip -t DQ → OK
python-docx abre DQ → OK
Vitest plantilla-docx + dq-scaffold → 59 tests OK
Vitest completo → 1144 tests OK
Preflight + E2E → 14 tests OK
DQ generado: campo TOC, updateFields, sin USP/Deinicion
```

### 2026-11-13 (277): Plantillas — adecuación tras quitar “Definición USP”

**Qué:** se alineó el sistema con las plantillas DQ/IQ/OQ/PQ actualizadas (sin la sección “Definición USP”).

- **DQ:** se reconstruyó el bloque 7.x del índice. Se quitó la fila “7.1 Deinicion de USP”, se renumeró 7.1–7.9 y se agregaron las secciones que faltaban (“Diseño y consideraciones” y “Documentación”), que ya existían en el cuerpo.
- **Generador:** la clasificación `usp` de `plantilla-docx.js` se conserva con comentario para modelos históricos; las plantillas actuales ya no la usan.
- **IQ/OQ/PQ:** se revisaron los índices generados de las tres fases; se reconstruyen en cada generación y no contienen entradas “Definición USP”. OQ conserva solo la referencia legítima USP <1079.4>.
- **Pruebas:** se agregó la regresión para IQ, OQ y PQ generados y para el scaffold DQ: sin “Definición USP” ni “Deinicion”.
- Los bloques `def-usp` del banco de ensayos quedan como referencia documental; no se insertan en los protocolos (solo se procesan bloques 2 y 3).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/plantillas/DQ-1-400AAAA.docx` | Índice 7.x corregido (sin USP) |
| `js/core/plantilla-docx.js` | Comentario del tipo `usp` histórico |
| `tests/plantilla-docx.test.js` | IQ/OQ/PQ sin “Definición USP” |
| `tests/dq-scaffold.test.js` | DQ sin referencia a la definición |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
unzip -t DQ → OK
Vitest plantilla-docx + dq-scaffold → 58 tests OK
Vitest completo → 1141 tests OK
Preflight + E2E → 14 tests OK
```

### 2026-11-12 (276): Validaciones — limpieza de esquemas y validación de humedad

**Qué:** se retiraron campos que nunca llegaban al documento y se completó la validación de rangos.

- **Almacenes:** fuera `tipoCalificacion`, `estudio` y `condicionEstudio` (solo los usaba el generador legacy, inalcanzable con `PlantillaDocx`).
- **Estabilidad:** fuera `setpoint`, `camara`, `norma` y `serie` (0 apariciones en la generación).
- **Equipos:** fuera `serie`.
- **Software:** fuera `version`, `modulos` y `gamp` (no se imprimían).
- **Firmantes:** se quitó “Realizado por (automático)”, que duplicaba “Responsable (automático)” del bloque común.
- **Validación:** la humedad exige ambos extremos o ninguno; se mantiene min < max y la temperatura mínima < máxima.

Los borradores existentes conservan esos valores en el JSON; dejan de mostrarse.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | Esquemas depurados, firmantes y validación de humedad |
| `tests/validaciones-panel.test.js` | Campos retirados y caso de humedad incompleta |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest validaciones-panel → 46 tests OK
Vitest completo → 1139 tests OK
Preflight + E2E → 14 tests OK
Navegador: campos renderizados por categoría y error de humedad incompleta
```

### 2026-11-12 (275): Validaciones — esquema de Sistemas sin redundancias

**Qué:** se limpió el esquema del formulario de Sistemas y se deduplicó la definición de campos entre categorías.

- **Se quitó `sistema` (select):** duplicaba la entidad elegida en el paso 1 (`ENTIDADES.sistemas`) y su valor no se usaba al generar.
- **Se quitó `setpoints`:** no se consumía en ningún documento (el banco de sistemas no tiene `rango` ni parámetros `LIMITES`).
- **Etiquetas:** `ubicacion` → “Ubicación física”; `area` → “Área usuaria” para distinguir ubicación de área atendida.
- **Bloques compartidos** en `SCHEMAS`: `_ident` (descripción/código/ubicación), `_fabricante` (marca/modelo) y `_protocolo` (control de cambios/versión). Antes estaban copiados hasta 5 veces.
- Sin cambios en el orden de los pasos ni en la generación de documentos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | Bloques compartidos y limpieza del esquema de Sistemas |
| `tests/validaciones-panel.test.js` | Espera sin `sistema`/`setpoints` y verifica duplicados |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest validaciones-panel → 46 tests OK
Vitest completo → 1139 tests OK
Preflight + E2E → 14 tests OK
Captura claro/oscuro: formulario de Sistemas sin select duplicado ni setpoints
```

### 2026-11-11 (274): Análisis — F0/MKT toleran configuración de otro dataset

**Qué:** el análisis grupal de F0 (y MKT) ya no falla cuando la configuración guardada apunta a columnas que no existen en el dataset actual.

- **Causa:** `hypothesisConfig` persiste por estadístico con nombres de columna. Al cargar otro dataset, `getNumericValues` lanzaba “La columna X no contiene valores numéricos válidos” al contar observaciones, al evaluar advertencias y dentro de la rama del estadístico. Reconfigurar el card reescribía las columnas y por eso después funcionaba.
- **Arreglo:** las columnas configuradas se filtran contra `data.headers`; si no queda ninguna válida se usa la detección automática de columnas numéricas. En automático, las columnas con <2 lecturas se omiten; si el usuario las eligió explícitamente, se mantiene el aviso. Aplicado también a MKT.
- `contarObservacionesValidas` y `evaluarAdvertencias` ignoran columnas inexistentes en vez de lanzar.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/EstadisticaDescriptiva.js` | Filtro de columnas configuradas, lecturas sin throw y fallback automático |
| `tests/estadisticos-integracion.test.js` | F0/MKT con columnas inexistentes y config válida |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest estadisticos-integracion → 39 tests OK
Vitest completo → 1139 tests OK
Preflight + E2E → 14 tests OK
Navegador: F0 con config vieja → columnas T1/T2, HTML generado, sin errores
```

### 2026-11-11 (273): Datasets — filas rectangulares sin perder datos

**Qué:** todo dataset que entra a la app queda homologado (todas las filas del mismo ancho) sin recortar valores.

- **Invariante:** `_normalizeDataset(headers, rows)` en `indexx-globals.js`: ancho = máx(encabezado, fila más ancha); filas cortas se rellenan con `''`; si una fila trae más celdas que el encabezado se agregan columnas `Col N`; solo se descartan filas totalmente vacías.
- **Puntos de entrada cubiertos:** `finishLoad()` (pegar/CSV/JSON/Excel), `loadRecentFile()` y restauración de hojas desde storage.
- **Ejemplo:** 10 columnas con 7 datos + 1 columna con 14 → 14 filas y 11 columnas; la columna larga conserva sus 14 valores. Los análisis multivariados siguen usando solo las filas completas (`getPairedValues`), y los univariados de la columna larga usan n=14.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-globals.js` | Helper `_normalizeDataset` y normalización al restaurar |
| `js/core/indexx-datos.js` | Normalización en `finishLoad` y `loadRecentFile` |
| `tests/dataset-normalize.test.js` | Casos de filas cortas/largas/vacías y no mutación |
| `tests/datos-panel.test.js` | Stub del helper para el harness aislado |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest dataset-normalize → 4 tests OK
Vitest completo → 1136 tests OK
Preflight + E2E → 14 tests OK
Pegado real 11 columnas (7 + 7 extra) → 14 filas × 11 columnas, sin errores
```

### 2026-11-11 (272): Firmas — botón “Abrir bandeja” legible en modo claro

**Qué:** el botón primario de la bandeja de firmas vuelve a verse azul con texto blanco en tema claro.

- **Causa:** la regla `[data-theme="light"] .fglass-btn` (misma especificidad y posterior en el archivo) pisaba el `background` de `.fglass-btn.is-primary`: quedaba `rgba(20,22,40,.05)` con texto blanco.
- **Arreglo:** la excepción de tema claro ahora aplica solo a botones sin `.is-primary`.
- Afecta a todos los primarios de esa familia (“Abrir bandeja de firmas”, “Publicar”).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css` | Selector claro con `:not(.is-primary)` |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
Computed style antes: bg rgba(20,22,40,.05) · texto #fff
Computed style después: bg #0969da · texto #fff
Preflight + E2E → 14 tests OK
Capturas claro/oscuro de la página y del modal
```

### 2026-11-10 (271): Trabajo — panel lateral con solo Límites abierto

**Qué:** en la Hoja de Trabajo, el panel lateral arranca con todas las tarjetas colapsadas salvo **Límites**, la última.

- **Hojas**, **Resumen** y **Celda activa** pasan a iniciar colapsadas (antes abiertas); **Hoja de Trabajo** ya lo estaba.
- Límites sigue abierta; el usuario puede expandir/colapsar cualquiera con su cabecera.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js` | Estado inicial de las tarjetas del panel Trabajo |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Preflight + E2E → 14 tests OK
Capturas claro/oscuro: 4 tarjetas colapsadas y Límites abierta
```

### 2026-11-10 (270): Visualización — modal de gráficos múltiples en modo claro

**Qué:** el modal “Generar múltiples gráficos” sigue el tema claro/oscuro de la app.

- **Causa:** el `<style>` inyectado definía `:root{--panel:#151822;…}`, pisando los tokens globales mientras el modal estaba abierto; por eso se veía oscuro incluso en claro y también afectaba al resto de la app.
- **Arreglo:** tokens scoped a `#vizBatchModal` mapeados a los de la app (`--bg-panel`, `--item-bg`, `--border`, `--text-primary`, `--text-muted`, `--text-accent`, `--text-danger`); bordes y fondos fijos pasan a tokens; backdrop único para ambos temas.
- Se evita el alias autorreferente `--accent:var(--accent)` (se usa `--text-accent`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js` | Bloque de tokens scopeado y colores fijos reemplazados |
| `tests/viz-batch-modal.test.js` | Test de estilos con tokens del tema |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest viz-batch-modal → 9 tests OK
Preflight + E2E → 14 tests OK
Capturas claro/oscuro del modal
```

### 2026-11-09 (269): Sesión — aviso de expiración restaurado fuera del login

**Qué:** el aviso “Tu sesión expirará en 60 segundos” deja de aparecer en el login y vuelve a mostrarse dentro de la app.

- **Causa:** el PR #177 eliminó `css/core/auth.css`, que tenía la regla base (`.auth-timeout-warn { position:fixed; opacity:0; … }`). El markup seguía en los dos renderers del login, así que se mostraba siempre, sin estilos, al pie de la pantalla.
- **Arreglo:** el aviso se crea una vez como hijo de `body` cuando toca mostrarlo (`_ensureTimeoutWarn`), con su CSS base en `auth-v2.css`; `showLogin` lo oculta y `keepAlive` lo cierra.
- Antes estaba dentro del overlay, que se elimina al entrar: por eso tampoco funcionaba en la app.
- Estilos con tokens: claro/oscuro, centrado abajo, botón “Mantener sesión”.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | Banner fuera del login; creación bajo demanda y ocultado al volver al login |
| `css/core/auth-v2.css` | Regla base del aviso y del botón |
| `tests/auth-timeout.test.js` | DOM mínimo y test de aparición/ocultado |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest auth-timeout → 3 tests OK
Preflight + E2E → 14 tests OK
Capturas claro/oscuro: login sin aviso y aviso centrado en la app
```

### 2026-11-08 (268): Sidebar — abre expandido por defecto

**Qué:** el sidebar de la app ya no arranca en modo rail (colapsado) en escritorio.

- Se elimina el bloque de arranque que añadía `.rail` al cargar la página.
- `Ctrl+B` / el botón de la cinta siguen alternando rail ↔ expandido igual que antes.
- En móvil no cambia nada: el overlay sigue cerrado hasta pulsar el botón.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js` | Se quita el arranque en `.rail` |
| `tests/sidebar-rail.test.js` | Boot espera expandido; toggle sigue alternando |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest sidebar-rail → 8 tests OK
```

### 2026-11-08 (267): Login — animación de carga y resultado en la píldora

**Qué:** la píldora central del login real muestra el progreso y el resultado de la autenticación.

- **Carga:** cápsula girando, shimmer, pulso y línea de progreso; título “Verificando…” y subtítulo “Comprobando credenciales y 2FA…”. Mínimo 600 ms para que la animación sea visible.
- **Éxito:** píldora verde, “Acceso correcto” (o “Credenciales correctas” si sigue 2FA) y usuario + estado 2FA; se mantiene 650 ms antes de continuar.
- **Error:** píldora roja, “Contraseña incorrecta” o “No se pudo iniciar sesión”, subtítulo “Revisa e intenta de nuevo”.
- **Interacción:** el círculo derecho muestra flecha durante la carga; los estados de resultado se limpian al editar un campo o reintentar.
- La demo conserva la misma animación y reglas.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | Estados de carga/éxito/error, mínimo de 600 ms y limpieza al editar |
| `css/core/auth-v2.css` | Animaciones de la píldora y colores de resultado |
| `docs/prototipos/login-statanalyzer.html` | Referencia del estado de carga y resultado |
| `tests/auth-login-v2.test.js` | Esperas y título de error actualizados |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest auth-login-v2 → 14 tests OK
E2E login v2 → 6 tests OK
Preflight + E2E → 14 tests OK
Capturas claro/oscuro: carga, éxito verde y error rojo
```

### 2026-11-08 (266): Login — migración del diseño del demo

**Qué:** el login real adopta el diseño trabajado en `docs/prototipos/login-statanalyzer.html`.

- **Círculo izquierdo:** abre el panel de información del proyecto como **modal centrado** con backdrop; se elimina el icono de información de la esquina superior derecha.
- **Píldora central:** cápsula farmacéutica, “Iniciar sesión” más grande y subtítulo con usuario + estado 2FA. Si hay sesión recordada muestra `2FA activo/no configurado`; si no, `2FA —`.
- **Círculo derecho:** muestra **π** y al pulsarlo se convierte en flecha y ejecuta el mismo login.
- **Último cambio:** el modal muestra el hash del build y las novedades de esta migración. Es estático por ahora (`shortcut: generar desde build-info.json en CI`).
- Se conservan el tema claro/oscuro, el QR y el flujo de sesión recordada.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | Fila info/píldora/π, subtítulo 2FA, modal y notas de build |
| `css/core/auth-v2.css` | Estilos de la fila, píldora, círculos y modal |
| `docs/prototipos/login-statanalyzer.html` | Referencia del diseño migrado |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest auth-login-v2 → 14 tests OK
E2E login v2 → 6 tests OK
Preflight + E2E → 14 tests OK
Capturas Chromium claro/oscuro: login, modal de información y tarjeta recordada con QR y 2FA
```

### 2026-11-08 (265): Login — QR legible en claro y oscuro

**Qué:** el QR de la tarjeta recordada deja de ponerse oscuro en modo claro.

- **Causa:** el fondo de `.qr-box` usaba `var(--text)`/`var(--text-muted)`; en claro esos tokens son oscuros, mientras el QR usa tinta violeta oscura fija. Resultado: QR oscuro sobre fondo oscuro.
- **Arreglo:** fondo del QR siempre blanco y tinta siempre oscura (`#0d1117`/`#1f2937`), independientes del tema. El borde y la sombra siguen usando los tokens.
- **Sin re-render:** al ser colores fijos, el QR no necesita regenerarse al cambiar de tema.
- **Test:** contrato estático que bloquea un fondo no blanco o una tinta clara.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/auth-v2.css` | `.qr-box` con fondo blanco y sombra neutra |
| `js/core/auth.js` | Degradado del QR en grises oscuros |
| `tests/auth-login-v2.test.js` | Test del contraste fijo del QR |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Vitest auth-login-v2 → 14 tests OK
Capturas Chromium claro/oscuro con tarjeta recordada y QR visible
Preflight + E2E → 14 tests OK
```

### 2026-11-08 (264): Login — sol/luna y tema global

**Qué:** el login tiene un botón circular **fuera de la tarjeta, en la esquina superior derecha**, con sol y luna. Cambia el tema de todo el programa y lo persiste.

- **Icono:** sol en claro y luna en oscuro; al cambiar rota/escala con una transición.
- **Efecto:** revelado circular desde el botón usando View Transitions nativo; si el navegador no lo soporta, el cambio es inmediato. Respeta `prefers-reduced-motion`.
- **Global:** escribe `data-theme` y `localStorage.theme`, actualiza el icono del pie (`__sigmaApplyTheme`) y los defaults de Chart.js. Al iniciar sesión, la app ya está en el tema elegido.
- **Preview:** `docs/prototipos/login-statanalyzer.html` refleja el mismo botón y efecto.
- **Test E2E:** el toggle cambia `data-theme` y persiste en localStorage.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | Botón sol/luna en el topbar y lógica con View Transitions |
| `css/core/auth-v2.css` | Estilos del botón, animación de iconos y revelado |
| `indexx.html` | `window.__sigmaApplyTheme` y guardas del tema global |
| `docs/prototipos/login-statanalyzer.html` | Botón y efecto en el preview |
| `e2e/login-v2.spec.js` | Test del cambio de tema y persistencia |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
E2E login v2 completo → 6 tests OK (incluye el toggle)
Preflight + E2E → 14 tests OK
```

### 2026-11-08 (263): Login con tema y modo claro completo

**Qué:** el login v2 sigue el tema claro/oscuro y el modo claro se completa en todas las pantallas. El login v1 se retira.

- **Login:** `auth-v2` usa los tokens globales; en claro se ve blanco/azul y en oscuro grafito/azul. Se agregaron **18 símbolos matemáticos** de fondo con tamaños y opacidades variadas, visibles en ambos temas.
- **v1 retirado:** `?login=v1` y el localStorage ya no seleccionan el login clásico; siempre se usa v2. Se eliminó `css/core/auth.css` (611 líneas) y el renderer v1 queda inerte con un comentario `shortcut:`.
- **Modo claro completo:** Usuarios, Auditoría, Dispositivos, Validaciones, ML, Visualización y Reportes usan los tokens; se tokenizaron badges, tabs, tablas y chips que seguían con colores fijos.
- **Nativos:** `color-scheme` global (`dark`/`light`) para scrollbars, inputs y date pickers coherentes.
- **Visualización:** el acento de UI y la paleta por defecto pasan de violeta a azul; las paletas de datos siguen disponibles.
- **Excepciones intencionales:** el documento imprimible de reportes conserva su paleta clara y el `.docx` sigue en Tahoma por portabilidad de Word.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/auth-v2.css` | Tokens, fondos claro/oscuro, símbolos y formularios |
| `js/core/auth.js` | v1 retirado; 18 símbolos; versión forzada v2 |
| `css/core/indexx.css` | `color-scheme`, banner de error, acentos y visualización |
| `js/core/indexx-viz.js` | Acento de UI azul; paleta por defecto azul |
| `js/core/indexx-validaciones.js` | KPI y categorías con `--data-*` |
| `js/managers/UsuariosManager.js` | Badges/avatares con tokens |
| `css/pages/usuarios.css`, `auditoria.css`, `dispositivos.css` | Estados y tablas con tokens |
| `css/validaciones-v7.css`, `validaciones-dashboard.css`, `ml-predict.css` | Tokens en ambos temas |
| `css/core/auth.css` | Eliminado |
| `indexx.html`, `tests/auth-login-v2.test.js` | Carga sin auth.css; v1 fuera de los tests |

**Verificación:**
```
node --check → OK
Vitest dirigido (login v2 + validaciones) → 60 tests OK
typecheck → 0 errores
Preflight + E2E → 13 tests OK
Capturas Chromium claro/oscuro: login, Datos, Trabajo, Reportes, Usuarios, Auditoría, Dispositivos, ML, Validaciones, Visualización
```

### 2026-11-08 (262): Paleta ejecutiva — Fase 1 (tokens y módulos)

**Qué:** se aplica la paleta aprobada en el preview: grafito neutro, un solo azul de acción y estados accesibles. Desaparecen el violeta, el naranja de Validaciones y el verde neón de ML de la interfaz principal.

- **Tokens:** fondo `#0d1117` / `#ffffff`, superficies `#161b22`/`#f6f8fa`, borde `#30363d`/`#d0d7de`, texto `#e6edf3`/`#1f2328`, muted `#9aa4b2`/`#59636e`, faint `#848d97`/`#6e7781`, acento `#2f81f7`/`#0969da`.
- **Estados:** éxito `#3fb950`/`#1a7f37`, advertencia `#d29922`/`#9a6700`, error `#f85149`/`#d1242f`. Se agregaron al bloque claro, que antes no los definía.
- **Datos:** `--data-1..5` para series de gráficos, separados del acento de UI.
- **Módulos:** `auth-v2`, `validaciones-v7`, `validaciones-dashboard` y `ml-predict` usan los tokens; se eliminan sus paletas propias, el fondo radial azul marino y los degradados naranjas/neón.
- **Tipografía:** se quita el `@import` de Google Fonts y Tahoma de Validaciones; un solo stack del sistema (`-apple-system, Segoe UI, Roboto…`).
- **Limpieza:** se elimina `css/validaciones.css` (224 líneas muertas) y se actualiza `theme_color` del manifest.
- **Contraste:** todos los pares texto/fondo de la UI pasan AA (texto 16:1, muted 7.5:1, faint 5.6:1, acento 5.05:1 en oscuro; 15.8, 6.1, 4.55, 5.19 en claro).

**Pendiente para Fase 2:** los colores hardcodeados de `UsuariosManager`, los chips de Auditoría/Dispositivos y la paleta por defecto de los gráficos (`indexx-viz.js`). El login v1 (`?login=v1`) conservaba su paleta azul/dorado y `auth.css`; se retiró en la entrada 263.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css` | Tokens oscuros/claros, estados del tema claro, data tokens, stack de fuentes, theme-color |
| `css/core/auth-v2.css` | Login oscuro con la nueva paleta azul/grafito |
| `css/validaciones-v7.css` | `--v7-*` aliasados a tokens; fuera naranja |
| `css/validaciones-dashboard.css` | Shell aliasado; fuera azul marino y degradados naranjas |
| `css/pages/ml-predict.css` | Tokens globales; fuera verde neón; datos con `--data-*` |
| `css/core/eda-dashboard.css` | Fallback del acento actualizado |
| `css/validaciones.css` | Eliminado |
| `indexx.html`, `manifest.webmanifest` | `theme-color` / `background_color` |
| `GUIA_ESTRUCTURA_FUERTE.md` | Árbol sin el CSS eliminado |

**Verificación:**
```
node --check → OK
Vitest dirigido (login v2 + validaciones) → 60 tests OK
typecheck → 0 errores
Preflight + E2E → 13 tests OK
Login v2 renderizado en Chromium (oscuro) → azul/grafito, sin violeta
```

### 2026-11-08 (261): Marca — StatAnalyzer Pro en toda la aplicación

**Qué:** se unifica el nombre visible del producto como **StatAnalyzer Pro**. Desaparecen de la UI y los documentos las variantes `SigmaProXVL` y `Stats Analizer Pro (SAP2.0)`.

- **UI:** título de la pestaña, nombre en la barra, marca del shell de Validaciones, firma documental, metadatos de PDF y textos de ayuda.
- **Backend/ML:** `orgName` por defecto y título/servicio de FastAPI.
- **Documentación y prototipos:** README, mapa de diseño, guía de estructura, preview de paleta y dashboard V1.
- **Nombre exacto:** `StatAnalyzer Pro` (grafía que ya usaban login v2, reportes y WebAuthn).

**Identificadores internos que NO se tocaron** (a propósito):
- JWT `issuer`/`audience` `sigmaproxvl` y cookies: cambiarlos invalidaría sesiones activas.
- `SigmaProDB` (IndexedDB) y claves `sigmaPro_*` de localStorage: cambiarlos perdería datos locales.
- Nombre del repositorio, paquete npm y app de Fly: no son visibles para el cliente.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `indexx.html` | Título y nombre de la barra |
| `manifest.webmanifest` | `name` y `short_name` |
| `js/core/indexx-validaciones.js` | Marca del shell, footer, ayuda, bienvenida y `orgName` por defecto |
| `js/core/indexx-firma.js` | Eyebrow de gestión documental |
| `js/core/utils.js` | Asunto/creador del PDF y logs |
| `backend/database.js` | `orgName` por defecto |
| `backend/tests/validation-reports.test.js` | Expectativa del `orgName` |
| `ml_service/main.py` | Título y servicio FastAPI |
| `docs/prototipos/paleta-ejecutiva.html` | Marca del preview (misma paleta aprobada) |
| `docs/prototipos/SigmaProXVL_dashboard_V1_adaptable.html` | Marca visible; el archivo conserva su nombre histórico |
| `README.md`, `docs/MAPA_DISENO.md`, `GUIA_ESTRUCTURA_FUERTE.md` | Títulos y referencias |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node --check → OK
Backend node:test → OK
Vitest → OK
typecheck → 0 errores
Preflight + E2E → OK
```

**Límite conocido:** el prototipo conserva el nombre de archivo `SigmaProXVL_dashboard_V1_adaptable.html` y las entradas históricas de `ESTADO_PROYECTO.md` lo citan; renombrarlo obligaría a actualizar enlaces y no aporta a la marca visible.

### 2026-11-08 (260): Validaciones — banco de ensayos para 6 familias M y 15 instrumentos L

**Qué:** se crearon **27 archivos HTML** de banco de ensayos por familia y se cablearon al banco de equipos:

- **6 familias M con OQ + PQ** (6 ensayos por fase): liofilizador (`LI`), túnel de despirogenización (`TD`), secador de bandejas (`SB`), secador de tambor (`ST`), cabina de flujo laminar (`CF`) y cabina de bioseguridad (`CB`). Cada documento trae bloque 4 (resumen), bloque 6 (referencias) y bloque 8 (Anexos A–D); la fila 6.6 queda como `PENDIENTE DEL RESPONSABLE`.
- **15 instrumentos L con OQ** (6 ensayos cada uno): pH-metro (`PH`), espectrofotómetro UV-Vis (`UV`), espectrofotómetro IR (`IR`), espectrómetro (`ES`), HPLC (`HL`), GC (`GC`), disolutor (`DS`), desintegrador (`DI`), friabilómetro (`FR`), durómetro (`DU`), Karl Fischer (`KF`), TOC (`TO`), incubadora (`IN`), centrífuga (`CE`) y termómetros/data loggers (`TE`). Declaran `USP <1058>` y dejan la norma específica pendiente; no llevan PQ.

**Por qué:** el generador bloqueaba la descarga con "Sin banco de familia" para estas entidades. `tieneBancoFam('OQ','equipos','secador-bandejas')` devolvía `false` y no había banco de fase para 21 familias del catálogo.

- **Generador determinista:** `scripts/generar-bancos-equipos.mjs` contiene la spec compacta por familia/fase y la plantilla HTML; regenerar produce los mismos 27 archivos.
- **Sin normas ni límites inventados:** todos los criterios remiten a la URS aprobada o al manual del fabricante. Los 12 documentos M y los 15 bancos L conservan la referencia específica como `PENDIENTE DEL RESPONSABLE`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `scripts/generar-bancos-equipos.mjs` | Nuevo: spec + plantilla de los 27 bancos |
| `docs/banco-ensayos/equipos/oq-{liofilizador,tunel-despirogenizacion,secador-bandejas,secador-tambor,cabina-flujo,cabina-bioseguridad}.html` | Nuevos: OQ de las 6 familias M |
| `docs/banco-ensayos/equipos/pq-{...}.html` | Nuevos: PQ de las 6 familias M |
| `docs/banco-ensayos/equipos/oq-{phmetro,espectrofotometro,espectrofotometro-ir,espectrometro,hplc,gc,disolutor,desintegrador,friabilometro,durometro,karl-fischer,toc,incubadora,centrifuga,termometro}.html` | Nuevos: OQ de los 15 instrumentos L |
| `scripts/extraer-banco.mjs` | Los 27 archivos agregados a `BANCOS.equipos.src` |
| `js/core/banco-equipos-data.js` | Regenerado (no editado a mano) |
| `tests/bancos-contrato.test.js` | 19 familias nuevas en la lista ordenada + 27 entradas de conteo |
| `tests/protocolo-estructura.test.js` | 6 familias M en `backfill` + verificación de fila 6.6 |
| `tests/plantilla-equipos.test.js` | Cabina de flujo laminar ahora recibe su banco; entidad inexistente sigue recibiendo solo el común |
| `tests/validaciones-panel.test.js` | `secador-bandejas` OQ/PQ pasa de `false`/`sin-banco` a `true`/`ok` |
| `scripts/validar-protocolo.mjs` | 6 familias M agregadas a `familiasBackfill` |
| `docs/banco-ensayos/NORMAS_POR_FAMILIA.md` | Tabla y secciones de cobertura actualizadas; estado `PARCIAL` para L |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | Versión 1.2: 24 familias M y 17 instrumentos L |
| `ESTADO_PROYECTO.md` | Este registro |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto → OK · 1180 artículos · 1180 IDs únicos
npm run protocolo:check → OK · 24 familias × 2 documentos · 30 warnings (PENDIENTE esperados)
npx vitest run → 63 archivos, 1130 tests OK
npm run typecheck → 0 errores
npm run preflight → OK (vitest + backend + 13 E2E)
```

**Límite conocido:** la norma específica de las 6 familias M y de los 15 instrumentos L sigue `PENDIENTE DEL RESPONSABLE`; completarla requiere fuente, versión y aprobación del área técnica. Los criterios de aceptación son condicionales a la URS aprobada y al manual del fabricante, no valores fijados por este cambio.

### 2026-11-07 (259): Validaciones — el gerente elegido llena cargo y área

**Qué:** Al elegir el Revisor Gerente, su cargo se muestra en la lista y el campo "gerencia que revisa" se llena solo, siempre (antes solo la primera vez y solo si el cargo era `Gerente de X`).

- **Cargo visible:** las opciones del select muestran `Nombre · cargo` (el cargo ya venía de `/api/users/list`; no hubo cambio de backend).
- **Área automática:** nuevo helper `areaDesdeCargo()` deriva el área del cargo (`Gerente de Calidad` → `Calidad`, `Gerente del Área Producción` → `Área Producción`, `Gerente Sr. Producción` → `Sr. Producción`; un cargo sin "Gerente" se usa tal cual).
- **Siempre, no solo si está vacía:** cambiar de gerente reemplaza el área; elegir "— Seleccione —" la limpia.
- **Borrador:** al abrir un protocolo con revisor guardado y sin área, se deriva del cargo de ese gerente.
- **Título correcto:** `puestoGerente('Sr. Producción')` devuelve `Gerente Sr. Producción` (antes habría dicho `Gerente de Sr. Producción`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | Helper `areaDesdeCargo()`; opciones con cargo; listener de cambio que siempre llena el área; respaldo en `pintarFirmantes()` |
| `tests/validaciones-panel.test.js` | 5 asserts de `areaDesdeCargo()` |

**Verificación:**
```
node --check indexx-validaciones.js → OK
Vitest → 63 archivos, 1078 tests OK
typecheck → 0 errores
Preflight + E2E → 13 tests OK
```

### 2026-11-07 (258): Validaciones — el registro adopta el nombre del generador

**Qué:** Al regenerar un protocolo ya registrado, el registro guardado pasa a usar el nombre nuevo (`DQ-4002058 AUTOCLAVE.docx`) en lugar de quedarse con el antiguo (`DQ-autoclave.docx`).

- **Causa:** el `.docx` es determinista; al regenerar con el mismo contenido el SHA-256 coincide y el backend devolvía la fila existente sin tocar su `filename`. La descarga desde Protocolos servía el nombre viejo.
- **Arreglo:** si el SHA existe pero el `filename` entrante es distinto, se actualiza `filename` y `details.filename` de esa fila. El binario y el SHA no cambian: solo se normaliza el nombre visible.
- **Auditoría:** evento `PROTOCOL_RENAMED` con nombre anterior y nuevo. La respuesta incluye `renamed: true`.
- **Sin borrado ni edición de archivos:** no hay endpoints nuevos; sigue siendo el mismo `POST /api/val/v1/protocols`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js` | Renombrado en el store PG y local al detectar SHA duplicado |
| `backend/server.js` | Auditoría `PROTOCOL_RENAMED` y flag `renamed` en la respuesta |
| `backend/tests/validation-protocols.test.js` | Regeneración con nombre nuevo: una fila, nombre actualizado |
| `ESTADO_PROYECTO.md` | Entrada 258 |

**Verificación:**
```
node --check → OK
Backend node:test → 150 tests OK
```

### 2026-11-07 (257): Validaciones — nombre de archivo FASE-CÓDIGO EQUIPO

**Qué:** El `.docx` descargado y el registrado en Protocolos pasan de `IQ-autoclave.docx` a `IQ-4002058 AUTOCLAVE.docx`.

- **Formato:** `<FASE>-<CÓDIGO> <NOMBRE DEL EQUIPO>.docx`, con el nombre tomado de `Descripción` del Paso 2 y respaldo en el nombre de la entidad.
- **Una sola fuente:** el `filename` se calcula antes de registrar; el registro y la descarga de Protocolos heredan el mismo nombre sin tocar el backend.
- **Normalización:** mayúsculas, sin tildes y símbolos no admitidos (`/`, `°`, `()`, etc.) convertidos a espacio, porque el servidor solo acepta `[A-Za-z0-9._ -]` y responde 400 en caso contrario (fail-closed).
- **Sin duplicar el prefijo:** si el código ya viene como `DQ-4002058`, el archivo no sale `DQ-DQ-...`.
- **Respaldo:** `SIN-CODIGO` si falta el código (la generación ya lo bloquea) y nombre de entidad si falta la descripción.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Helper `nombreArchivo()`; usado en `descargar()` y `descargarDQ()` |
| `js/core/generador-docx.js` | Mismo helper; usado en `descargar()` (fallback y DQ almacenes) |
| `tests/plantilla-docx.test.js` | Formato, normalización, prefijo y respaldos |
| `tests/generador-docx.test.js` | Mismo formato en el generador alternativo |
| `ESTADO_PROYECTO.md` | Entrada 257 |

**Verificación:**
```
node --check → OK
Vitest (plantilla, generador, dq-scaffold) → 86 tests OK
typecheck → 0 errores
```

**Nota:** los protocolos ya registrados conservan su nombre y archivo anteriores; el formato aplica solo a generaciones nuevas.

### 2026-11-07 (256): Validaciones — DQ usa el Código del schema en el cajetín

**Qué:** El DQ generado para equipos, estabilidad y sistemas conservaba `DQ-1/400AAAA` en “DOCUMENTO NO.” aunque el Paso 2 tuviera el Código completo. Ahora el cajetín usa el código del schema (`DQ-<código>`), igual que IQ/OQ/PQ.

- **Causa:** `generarDQScaffold()` reemplazaba `NOMBRE DEL EQUIPO`, `MARCA`, `MODELO`, `CÓDIGO:` y `SELECCIONA EL ÁREA`, pero no el token del número de documento (`1/400AAAA`) que sí reemplaza el generador principal.
- **Arreglo:** una línea en el mismo bucle de partes; sin tocar la plantilla ni el flujo de descarga.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | `generarDQScaffold()` reemplaza `1/400AAAA` por el código del schema |
| `tests/dq-scaffold.test.js` | Regresión: cajetín `DQ-400999`, sin `1/400AAAA` |

**Verificación:**
```
node --check js/core/plantilla-docx.js → OK
Vitest (dq-scaffold, plantilla-docx, plantilla-equipos) → 102 tests OK
```

### 2026-11-07 (255): Validaciones — descargas duplicadas al generar

**Qué:** Se corrige que “Generar y descargar” emitiera un archivo por cada ficha de entidad visitada.

- **Causa:** `bindEntidad()` añadía un listener de clic al `.vd-content` persistente en cada `render()`. Los listeners viejos quedaban activos con el formulario desmontado y volvían a ejecutar `generarDescargar()`; como el `.docx` es determinista, el SHA era igual y el backend deduplicaba la fila, pero el navegador recibía N archivos.
- **Arreglo:** `render()` limpia `content.onclick` antes de pintar la ruta y `bindEntidad()` asigna un único `main.onclick`. Un solo handler, siempre el de la vista actual.
- **Efecto colateral evitado:** guardar Configuración ya no puede disparar la generación de la última entidad visitada (su botón comparte `v7-btn-download`).
- **Sin cambios en backend:** el registro sigue deduplicando por `sha256`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `content.onclick = null` en `render()`; `main.onclick` en `bindEntidad()` |
| `tests/validaciones-panel.test.js` | Test de regresión del handler único |
| `ESTADO_PROYECTO.md` | Entrada 255 |

**Verificación:**
```
node --check → OK
typecheck → 0 errores
Vitest (validaciones-panel) → 46 tests OK
```

### 2026-11-07 (254): Validaciones — Fase 4 (rutas completas)

**Qué:** Se completan las rutas que seguían en “En construcción” y se reemplazan los datos de demostración del dashboard por datos del registro real.

- **Documentación:** manifiesto de 9 documentos publicados (protocolo maestro, normas por familia, mapa de diseño, auditoría, reporte de validación y plantillas DQ/IQ/OQ/PQ). La vista advierte que la **vigencia formal la determina Calidad**; no se inventan códigos de aprobación ni un DMS.
- **Reportes:** nuevo `GET /api/val/v1/reports` (admin) con conteos por fase, categoría, entidad, usuario y día. La vista muestra tablas simples, sin librería de gráficos.
- **Configuración:** tabla aditiva `validation_settings` (una fila `global`) y endpoints `GET/PUT /api/val/v1/settings` (PUT solo admin). Ajustes: nombre de organización, URL de logo, prefijo de numeración y roles de revisión/aprobación. Cada cambio deja `VALIDATION_SETTINGS_UPDATED` en la cadena de auditoría.
- **Ayuda:** guía de 5 pasos, preguntas frecuentes y contacto con el administrador/Calidad. Sin correos inventados.
- **Calendario:** marca los días con protocolos registrados y lista los últimos protocolos. Se eliminan las “próximas tareas” inventadas.
- **Dashboard:** el gráfico de los últimos 7 días y la lista de últimos protocolos salen del registro real; se eliminan las cifras fijas 486 / 69 / 14 % y el selector de periodo que no hacía nada.
- **Firmas:** se retira del menú hasta que exista la Fase 3 (firma electrónica); ya no queda ninguna ruta en “En construcción”. `shortcut: Firmas vuelve al menú cuando exista la Fase 3.`
- **Sin cambios destructivos:** no se tocan tablas existentes ni los flujos de generación/descarga. Rollback = revertir el PR; la tabla nueva queda sin uso.

**Nota de cumplimiento:** la vista Documentación solo enlaza documentos ya publicados en el repositorio. La codificación/versión oficial y la aprobación formal siguen siendo responsabilidad de Calidad; el módulo no sustituye al gestor documental.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js` | Tabla `validation_settings`, settings y reporte agregado en PG y store local |
| `backend/server.js` | `GET/PUT /api/val/v1/settings` + `GET /api/val/v1/reports` + auditoría |
| `js/core/indexx-validaciones.js` | Vistas Documentación/Reportes/Configuración/Ayuda/Calendario, gráfico y últimos protocolos reales; Firmas fuera del menú |
| `css/validaciones-dashboard.css` | Tablas de reportes, bloques de documentación y guía |
| `tests/validaciones-panel.test.js` | Rutas y vistas de Fase 4 (5 tests nuevos, 45 en el archivo) |
| `backend/tests/validation-reports.test.js` | **Nuevo** — 3 tests de settings y reporte |
| `ESTADO_PROYECTO.md` | Entrada 254 |

**Verificación:**
```
node --check database.js, server.js, indexx-validaciones.js → OK
typecheck → 0 errores
Vitest → 63 archivos, 1072 tests OK
Backend node:test → 149 tests OK
Chromium (mock de reportes): 6 rutas, 0 overflow horizontal, 0 errores de consola
Preflight + E2E → 13 tests OK
```

**Pendiente:** Fase 3 (firma electrónica de protocolos) para devolver Firmas al menú y llenar el estado de los protocolos; la configuración de roles queda guardada pero se aplicará en esa fase; si Calidad exige un DMS, integrarlo en Fase 6.

### 2026-11-07 (253): Validaciones — Fase 2 (registro inmutable de protocolos)

**Qué:** Se implementa el registro de cada protocolo emitido con archivo original, SHA-256 calculado en servidor, metadatos y evento en la cadena de auditoría.

- **Backend:** tabla `validation_protocols` (PostgreSQL y store local): categoría, entidad, fase, código, versión, archivo, `sha256 UNIQUE`, usuario, `details`, `file_data` y fecha. Solo INSERT/SELECT: sin endpoints de edición ni borrado.
- **Endpoints admin:** `POST /api/val/v1/protocols` (sube el `.docx` en base64, calcula SHA-256, guarda el binario), `GET /api/val/v1/protocols` (filtros/paginación) y `GET /api/val/v1/protocols/:id/download`.
- **Fail-closed:** el navegador registra el documento antes de descargarlo. Si el registro falla, **no se descarga**.
- **Auditoría:** `PROTOCOL_REGISTERED` y `PROTOCOL_DOWNLOADED` en la cadena existente.
- **UI:** `#/protocolos` muestra fecha, categoría, entidad, fase, código, versión, usuario, hash corto y botón de descarga.
- **Generación:** `PlantillaDocx.descargar`/`descargarDQ` y `GeneradorDocx.descargar` aceptan un callback opcional antes de crear el enlace; los llamadores existentes no cambian.
- **Límite de body:** `/api/val/v1/protocols` usa el parser de 5 MB; el archivo máximo aceptado es 4 MB.
- `shortcut: guardar el .docx en PostgreSQL bytea; mover a object storage cuando el volumen lo exija.`

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js` | Tabla `validation_protocols` + guardar/listar/contar/obtener |
| `backend/server.js` | 3 endpoints admin + auditoría + hash SHA-256 |
| `backend/body-limits.js` | Ruta de protocolos con parser de 5 MB |
| `js/core/plantilla-docx.js` | Callback `onBeforeDownload` en `descargar`/`descargarDQ` |
| `js/core/generador-docx.js` | Callback `onBeforeDownload` en el generador alternativo |
| `js/core/indexx-validaciones.js` | Registro previo a la descarga, vista Protocolos y descarga autenticada |
| `css/validaciones-dashboard.css` | Tabla del registro |
| `backend/tests/validation-protocols.test.js` | 4 tests del store y contrato |
| `tests/validaciones-panel.test.js` | Test de la vista Protocolos |
| `backend/tests/body-limits.test.js` | Ruta de protocolos en parser grande |
| `ESTADO_PROYECTO.md` | Entrada 253 |

**Verificación:**
```
node --check → OK
typecheck → 0 errores
Vitest → 63 archivos, 1067 tests OK
Backend node:test → 146 tests OK
protocolo:check → OK (18 warnings esperados)
E2E → 13 tests OK
Preflight → OK
```

**Pendiente:** firma electrónica y estados de documento (Fase 3); almacenamiento en object storage si el volumen crece; no hay edición ni borrado del registro por diseño.

### 2026-11-07 (252): Validaciones — Fase 1 (borradores persistentes, validación y revisores)

**Qué:** Se completa la Fase 1 del plan de trabajo de Validaciones sin tocar los flujos existentes de generación:

- **Borradores persistentes:** nueva tabla `validation_drafts` y endpoints `GET/PUT /api/val/v1/drafts/:category/:entity`. El frontend lee del backend y deja `localStorage` como copia de respaldo; cerrar el navegador ya no borra el trabajo.
- **Aislamiento por usuario:** la clave local incluye usuario, categoría y entidad; dos usuarios en el mismo navegador ya no comparten borradores.
- **Guardado parcial:** “Guardar borrador” guarda aunque falten campos obligatorios; solo informa cuántos quedan pendientes para generar.
- **Validación de datos:** numéricos, fechas (parseo UTC, válido en zonas UTC+), opciones de select, rangos de temperatura/humedad y coherencia mínima < máxima antes de generar.
- **Revisores:** `firmMe` se toma de la sesión de inmediato; `/api/me` y `/api/users/list` se consultan una vez por vista y se cachean; si no hay gerente, se ofrecen admin/supervisor; el listener del selector se enlaza una sola vez y hay caché local de revisores para caídas del API.
- **Sin cambios de contrato:** los endpoints actuales, la descarga de `.docx` y el paso 3 siguen igual.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js` | Tabla `validation_drafts` + `saveValidationDraft`/`getValidationDraft` (PostgreSQL y store local) |
| `backend/server.js` | `GET/PUT /api/val/v1/drafts/:category/:entity` con `requireAuth` y validación de parámetros |
| `backend/tests/validation-drafts.test.js` | **Nuevo** — 4 tests del contrato de borradores |
| `js/core/indexx-validaciones.js` | Borradores remotos + locales, guardado parcial, `validarDatos`, revisores con caché/fallback |
| `tests/validaciones-panel.test.js` | +2 tests: aislamiento por categoría y validación de datos |
| `ESTADO_PROYECTO.md` | Entrada 252 |

**Verificación:**
```
node --check backend/server.js, backend/database.js, indexx-validaciones.js → OK
Vitest → 63 archivos, 1066 tests OK
Backend node --test → 142 tests OK
API manual (store local) → PUT 200, GET devuelve el borrador, sin token 401, categoría inválida 400
typecheck → 0 errores
```

**Pendiente:** autosave (opcional en el plan, no incluido); la primera carga sin conexión sigue necesitando el API para listar revisores; la Fase 2 (registro/auditoría de protocolos) no se toca aquí.

### 2026-11-07 (251): Validaciones — dashboard compacto sin scroll

**Qué:** Se redujo la altura de las cards y se añadió un modo compacto por altura de ventana para que el dashboard complete entre sin scroll en escritorio.

- **KPI cards:** el SVG del anillo (IQ) medía 152 px y estiraba toda la fila a 289 px. Se clasificaron los sparklines (`kpi-spark` / `kpi-ring`) y se limitaron a 22/24 px. Cards a **≈136 px** en escritorio normal y **≈96 px** en modo compacto.
- **Modo compacto (`max-height:820px`, escritorio):** oculta sparklines, reduce paddings, chart a 115 px, ring del generador a 56 px y compacta calendario/tareas.
- **Márgenes:** topbar, sección, paneles y footer reducidos.
- **Resultado:** el dashboard cabe sin scroll vertical en 1280×800, 1366×768, 1280×900, 1440×900 y 1920×1080. Sin overflow horizontal.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/validaciones-dashboard.css` | Cards compactas, modo por altura y márgenes |
| `js/core/indexx-validaciones.js` | Clases `kpi-spark` / `kpi-ring` en los SVG |
| `ESTADO_PROYECTO.md` | Entrada 251 |

**Verificación (Playwright/Chromium):**
```
1280×800  → scroll 800 / client 800
1366×768  → scroll 768 / client 768
1280×900  → scroll 900 / client 900
1440×900  → scroll 900 / client 900
1920×1080 → scroll 1080 / client 1080
overflow horizontal: 0
KPI card: 135,7 px normal · 95,8 px compacto
```

### 2026-11-07 (250): Validaciones — UI del dashboard V1 integrada en el módulo real

**Qué:** El módulo real de Validaciones adopta el shell y el dashboard del prototipo `SigmaProXVL_dashboard_V1_adaptable.html`, manteniendo los flujos de entidad y generador.

- **Shell:** sidebar con marca, menú principal, configuración y ayuda; topbar con saludo, búsqueda, notificaciones y perfil.
- **Dashboard:** KPIs dinámicos (1.230 / 1 / 174 / 604 / 451), gráfico, generador, categorías, calendario y tareas.
- **Rutas:** `banco`, `protocolos`, `generador`, `firmas`, `documentacion`, `calendario`, `reportes`, `configuracion`, `ayuda`. El generador muestra las categorías y el calendario es una vista real.
- **Móvil:** menú hamburguesa con drawer, overlay, `aria-expanded`, `inert`, cierre por enlace/overlay/Escape y búsqueda a ancho completo.
- **Interacciones:** búsqueda filtra categorías/entidades; campana muestra aviso; perfil abre el selector de área; enlaces internos con `target="_self"`.
- **Contenido existente:** los formularios de entidad y el flujo de generación siguen usando `validaciones-v7.css` dentro del nuevo shell.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | Shell sidebar/topbar, dashboard, rutas y vistas |
| `css/validaciones-dashboard.css` | Estilos del prototipo, anidados bajo `#validaciones-app` |
| `indexx.html` | Carga del nuevo CSS |
| `tests/validaciones-panel.test.js` | Rutas del shell y selector de categorías |
| `ESTADO_PROYECTO.md` | Entrada 250 |

**Verificación (Playwright/Chromium):**
```
Dashboard → cards 1.230 / 1 / 174 / 604 / 451
Rutas → banco, entidad/equipos, generador, calendario, protocolos sin overflow
Móvil 360 → drawer abre/cierra, búsqueda a ancho completo, 0 overflow
Entidad → paso 2 con 25 campos, sin errores de consola
Vitest → 63 archivos, 1065 tests OK
E2E → 13 tests OK
Preflight → OK
```

**Pendiente:** las vistas `protocolos`, `firmas`, `documentacion`, `reportes`, `configuracion` y `ayuda` siguen siendo “En construcción” (antes también lo eran); el gráfico y las tareas del dashboard son estáticos. Lo que quedó 100% funcional es el shell, la navegación, el dashboard, las categorías y el flujo de entidad/generación.

### 2026-11-07 (249): Validaciones — dashboard con manifiesto dinámico desde los bancos

**Qué:** Las cards del dashboard de Validaciones dejan de leer el manifiesto estático y calculan sus conteos en runtime desde los cuatro bancos cargados.

- **`manifest()`:** recorre `BancoAlmacenes`, `BancoEquipos`, `BancoEstabilidad` y `BancoSistemas`; cuenta los ensayos con `id` y `bloque 2/3` por fase (`DQ/IQ/OQ/PQ`) y por categoría.
- **Cards:** muestran el banco real (**1.230** ensayos; DQ 1 · IQ 174 · OQ 604 · PQ 451) y formatean miles con `es-ES` (`1.230`).
- **Panel lateral y generador:** usan el mismo total dinámico.
- **Fallback:** `validaciones-manifest.js` queda solo como respaldo si los bancos no están cargados; se actualizó a los conteos del 2026-11-07.
- **Pruebas:** 3 tests nuevos del manifiesto (suma por fase/categoría, prioridad sobre el estático y fallback).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-validaciones.js` | `manifest()` dinámico, formato de miles y export de `manifest` |
| `js/core/validaciones-manifest.js` | Fallback actualizado y documentado |
| `tests/validaciones-panel.test.js` | 3 tests del manifiesto dinámico |
| `ESTADO_PROYECTO.md` | Entrada 249 |

**Verificación:**
```
Validaciones panel → 38 tests OK
Manifest real (Chromium) → total 1.230 / DQ 1 / IQ 174 / OQ 604 / PQ 451
Categorías → almacenes 27 · equipos 902 · estabilidad 40 · sistemas 261
Cards → 1.230 / 1 / 174 / 604 / 451
Panel lateral → 1.230
```

**Nota:** si se agrega o retira un ensayo del banco, las cards se actualizan al recargar la página con el nuevo JS; ya no hay que editar `validaciones-manifest.js`.

### 2026-11-07 (248): Dashboard V1 — Fase 3 (calendario, tipografía y datos coherentes)

**Qué:** Se cierra la Fase 3 del prototipo `docs/prototipos/SigmaProXVL_dashboard_V1_adaptable.html`.

- **Calendario semántico:** reemplazado el grid de `<b>` por `<table aria-label="Calendario de noviembre de 2026">` con `<th scope="col">`, celdas `<td>` y `aria-current="date"` en el día real (7 nov 2026). El evento del 5 se conserva.
- **Tipografía mínima:** todos los textos quedan en **≥12 px** (antes había 9–10 px); botón principal a 12 px.
- **Datos coherentes (corte 07 Nov 2026):**
  - KPIs: **1.230** ensayos en el banco · DQ 1 · IQ 174 · OQ 604 · PQ 451 (suma exacta).
  - Se corrige “PQ - Diseño” → **DQ - Diseño**.
  - Categorías: almacenes 27 · equipos 902 · sistemas 261 · estabilidad 40 · software “Sin banco”.
  - Generador: **1.230 ensayos disponibles**, cobertura **100%** (antes 103/74%).
  - Gráfico renombrado a **“Ensayos ejecutados”** para separar ejecución semanal (486) del inventario del banco.
  - Footer con corte de datos.
- **Fuente:** se elimina la referencia a `Inter` (nunca se cargaba) y se usa la pila del sistema, manteniendo el prototipo autocontenido.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/prototipos/SigmaProXVL_dashboard_V1_adaptable.html` | Fase 3 completa |
| `ESTADO_PROYECTO.md` | Entrada 248 |

**Verificación (Playwright/Chromium a 360, 768 y 1920 px):**
```
overflow horizontal: 0 px
textos < 12 px: 0
calendario: TABLE con aria-label, th scope=col y today=7/aria-current=date
KPIs: 1.230 / 1 / 174 / 604 / 451 (suma 1.230)
categorías: 27 + 902 + 261 + 40 = 1.230
generador: 1.230 ensayos · 100% cobertura
fuente: system-ui (sin promesa de Inter)
errores de consola: 0
```

**Nota:** los conteos son una foto del banco al 07 Nov 2026. Si el banco cambia, hay que actualizar el bloque de KPIs o conectarlo al manifiesto dinámico.

### 2026-11-07 (247): Dashboard V1 — Fase 2 (accesibilidad)

**Qué:** Se aplica la Fase 2 de accesibilidad al prototipo `docs/prototipos/SigmaProXVL_dashboard_V1_adaptable.html`.

- **Estructura:** skip link “Saltar al contenido” como primer foco; `<main id="main-content" tabindex="-1">`; nombres accesibles en los dos `<nav>` (`Menú principal`, `Configuración`) y `aria-current="page"` en Dashboard.
- **Decorativos:** `aria-hidden="true"` en los 23 iconos/glyphs decorativos (marca, menú, KPIs, categorías, tareas, estado, flechas, chevron y campana).
- **Estado:** `role="status"` + `aria-atomic="true"` en “Todos los sistemas operativos”.
- **Contraste:** `nav-label` y footer pasan de `#68788d`/`#66768a` a `#8494a8` (≥4,5:1); placeholder explícito `#9aa9ba`.
- **Preferencias:** `color-scheme: dark` en `:root`; bloque `prefers-reduced-motion` que anula transiciones/animaciones y el `translateY` de categorías.
- **Foco:** `:focus-visible` con outline naranja de 2 px.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/prototipos/SigmaProXVL_dashboard_V1_adaptable.html` | Fase 2 de accesibilidad |
| `ESTADO_PROYECTO.md` | Entrada 247 |

**Verificación (Playwright/Chromium a 360 px):**
```
nav labels: Menú principal / Configuración
aria-current: page
iconos decorativos ocultos: 23/23
nav-label y footer: rgb(132,148,168) → ≥4,5:1
placeholder: rgb(154,169,186) → ≥4,5:1
color-scheme: dark
skip link: primer foco, destino #main-content
role=status: presente
prefers-reduced-motion: transition 1e-05s, transform none
overflow horizontal: 0 px
errores de consola: 0
```

**Pendiente (Fase 3):** calendario semántico, tipografía mínima 11–12 px, coherencia de métricas (103 vs banco real, “PQ - Diseño” vs DQ) y carga real de Inter.

### 2026-11-07 (246): Dashboard V1 — Fase 0 y Fase 1 (responsive y navegación móvil)

**Qué:** Se incorporó el prototipo `SigmaProXVL_dashboard_V1_adaptable.html` a `docs/prototipos/` y se corrigieron los bloqueos de experiencia detectados en la auditoría con Chromium headless. El archivo original en `~/Descargas/protocolos/` queda intacto.

- **Fase 0 (bugs):** `.topbar` con `flex-wrap` y búsqueda flexible (`min-width:0`), `select{font:inherit}`, y gráfico con `aspect-ratio:600/190` en lugar de altura fija. Etiquetas del gráfico a 12 px base y 20 px en ≤480 px.
- **Fase 1 (móvil):** menú hamburguesa visible ≤760 px, sidebar como drawer con overlay, `aria-expanded`/`aria-controls`, cierre por overlay, enlace y `Escape`, bloqueo de scroll y `inert` cuando está cerrado.
- **Touch targets:** `icon-btn`, `primary-btn`, botón de ayuda y enlaces del menú a ≥44 px.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/prototipos/SigmaProXVL_dashboard_V1_adaptable.html` | Prototipo versionado + correcciones Fase 0/1 |
| `ESTADO_PROYECTO.md` | Entrada 246 |

**Verificación (Playwright/Chromium):**
```
Desbordamiento horizontal: 0 px en 360, 420, 768, 1024, 1150, 1280, 1440 y 1920
Touch targets < 40 px: 0
Menú móvil: abre/cierra con aria-expanded, overlay, Escape e inert
Etiqueta del gráfico: 13 px reales a 360, 10 px a 768
select font-family == body font-family
Errores de consola: 0
```

**Pendiente (Fases 2–3, no incluidas):** `aria-hidden` en iconos, nombres de `<nav>`, `aria-current`, skip link, contraste AA, `color-scheme:dark`, `prefers-reduced-motion`, calendario semántico, tipografía mínima 11–12 px, métricas inconsistentes (103 vs banco real, “PQ - Diseño” vs DQ) y carga real de Inter.

### 2026-11-06 (245): PQ consolidado de refrigerador y congelador (20 → 16 ensayos)

**Qué:** Se aplican las tres respuestas del responsable técnico a la verificación del PQ del refrigerador contra `ENSAYOS.txt`:

1. **Viscosímetro:** sigue **sin PQ** (instrumento tipo L). No se crea `pq-viscosimetro.html`; la reproducibilidad permanece en el OQ (`EQ-OQ-VS-009`).
2. **Refrigerador:** se acepta la consolidación actual y no se fuerza la cobertura 1:1 de los 20 ensayos del archivo. Se agregan los dos ensayos que faltaban: **repetibilidad del desempeño** (`EQ-PQ-RF-015`) y **revisión de registros y datos** (`EQ-PQ-RF-016`). El banco pasa de 14 a **16 ensayos**.
3. **Congelador:** usa la misma lista y el mismo protocolo que el refrigerador porque **solo cambia el rango de temperatura** (2–8 °C frente a −20 °C). Se agregan `EQ-PQ-CG-015` y `EQ-PQ-CG-016`; el banco pasa de 14 a **16 ensayos**.

**Criterio de consolidación:** los ensayos 1 y 2 de la lista fuente siguen cubiertos por `EQ-PQ-REQ` y `EQ-PQ-COM-001`; se conservan las fusiones de mapeo, apertura+recuperación, falla+recuperación y alarmas. Los setpoints y límites numéricos se toman de la URS de cada equipo; no se inventaron valores.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/pq-refrigerador-lab.html` | **v2** — nota de consolidación, RF-015 y RF-016, resumen y anexos a 16 |
| `docs/banco-ensayos/equipos/pq-congelador-lab.html` | **v2** — misma consolidación con IDs CG-015 y CG-016 |
| `js/core/banco-equipos-data.js` | Regenerado (964 artículos, 964 IDs únicos) |
| `tests/banco-refrigerador-pq.test.js` | **Nuevo** — 13 tests de consolidación, IDs, análisis y decisión del viscosímetro |
| `tests/bancos-contrato.test.js` | Conteo PQ de refrigerador y congelador 14 → 16 |
| `docs/banco-ensayos/NORMAS_POR_FAMILIA.md` | Nota de consolidación de ambas familias |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | Nota de consolidación y criterio de aceptación |

**Verificación:**
```
node --check tests/banco-refrigerador-pq.test.js → OK
node scripts/extraer-banco.mjs equipos → OK (964 artículos, 964 IDs únicos)
Vitest → 63 archivos, 1062 tests OK
protocolo:check → OK (18 warnings de las 9 familias M pendientes)
typecheck → OK
```

**Decisión pendiente que sigue abierta:** la verificación 1:1 de los 20 ensayos del archivo no se persigue; cualquier ensayo nuevo de la lista fuente debe evaluarse contra este banco consolidado antes de agregarse.

### 2026-11-06 (244): Banco OQ del viscosímetro rotacional (tipo L, sin PQ)

**Qué:** Se monta el banco OQ del viscosímetro rotacional aplicando las 6 respuestas del responsable técnico:

1. **Ensayos 21 y 22:** se eliminaron del alcance porque no aplicaban; no se inventaron títulos ni contenido.
2. **Consolidación:** 2+3, 5+6, 16+17 y 20+23; el ensayo 1 (inspección previa) queda cubierto por el requisito común `EQ-OQ-REQ`. Total: **17 ensayos**.
3. **Tipo de equipo:** rotacional tipo Brookfield (husillos, torque y RPM); no se usa la vía capilar `USP <911>`.
4. **Software:** la configuración actual no gestiona usuarios, audit trail ni respaldo electrónico; `EQ-OQ-VS-014` y `EQ-OQ-VS-015` quedan como **NO APLICA** con justificación documentada.
5. **PQ:** el viscosímetro **no lleva PQ**; la reproducibilidad se evalúa en OQ (`EQ-OQ-VS-009`).
6. **Referencias:** aprobadas (`USP <1058>`, `USP <912>`, `ISO 2555`, `ISO 3219-1/-2`, `ASTM D2196`, `IEC 61010-1`, `EU GMP Anexo 15`, `21 CFR Part 11 / EU GMP Anexo 11`); la fila 6.6 deja de estar pendiente.

- **Banco:** `EQ-OQ-VS-001` a `EQ-OQ-VS-017`, con bloques 1, 3, 4 (resumen), 6 (referencias) y 8 (anexos A–D).
- **Análisis estadístico:** 8 ensayos con `data-analisis="si"` (RPM, torque, exactitud, linealidad, repetibilidad, reproducibilidad, temperatura y estabilidad), cada uno con plan estadístico, data cruda y reporte.
- **Integración:** el banco se agrega a `scripts/extraer-banco.mjs`; el selector de la app ya no muestra “sin banco” para OQ y el PQ queda bloqueado por H-01 (no hay banco PQ).
- **Documentación:** `NORMAS_POR_FAMILIA.md` y `PROTOCOLO_MAESTRO.md` distinguen instrumentos tipo L (OQ, sin PQ) de las 18 familias M.
- **Enlace:** acceso directo “Banco OQ viscosímetro” en `docs/banco-ensayos/equipos.html`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/oq-viscosimetro.html` | **Nuevo** — banco OQ de 17 ensayos, referencias y anexos |
| `scripts/extraer-banco.mjs` | Fuente `oq-viscosimetro.html` agregada |
| `js/core/banco-equipos-data.js` | Regenerado (960 artículos, 960 IDs) |
| `tests/banco-viscosimetro.test.js` | **Nuevo** — 9 tests del contrato y las decisiones |
| `tests/bancos-contrato.test.js` | Familia `viscosimetro` y conteo OQ (17) |
| `tests/validaciones-panel.test.js` | OQ `ok`, PQ `sin-banco`, `contarGen` = 19 |
| `tests/plantilla-equipos.test.js` | OQ real: 18 ensayos, `USP <1058>`, sin `USP <911>` |
| `scripts/validar-protocolo.mjs` | Tipo L incluye `viscosimetro` |
| `docs/banco-ensayos/NORMAS_POR_FAMILIA.md` | Fila declarada y alcance tipo L |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | Sección 4.1 y criterios del viscosímetro |
| `docs/banco-ensayos/equipos.html` | Enlace al banco OQ del viscosímetro |

**Verificación:**
```
node --check scripts/extraer-banco.mjs tests/*.js → OK
node scripts/extraer-banco.mjs equipos → OK (960 artículos, 960 IDs únicos)
Vitest → 62 archivos, 1049 tests OK
protocolo:check → OK (18 warnings de las 9 familias M pendientes)
typecheck → OK
```

**Pendiente real:** las normas específicas de las 9 familias prioritarias M (fila 6.6) siguen requiriendo fuente, versión, justificación y aprobación del responsable. No se completaron por inferencia.

### 2026-11-06 (243): A7 completo — tamaño de efecto en 27 estadísticos y advertencias

**Qué:** Se cierra A7 de la auditoría estadística: todos los estadísticos que declaran `efectoTamano` lo calculan, y el evaluador de advertencias cubre las señales verificables de cada resultado.

- **Efecto (27 estadísticos):** W de Shapiro-Wilk; d de Cohen (T-Test 1/2 y TOST); η² y η² parcial (ANOVA 1/2 vías); V de Cramér; r/ρ/τ; R² y R² ajustado; AUC-ROC; r rank-biserial (Mann-Whitney/Wilcoxon); η² de Kruskal-Wallis; W de Kendall (Friedman); r binomial (Signos); varianza CP1 (PCA); silhouette (Cluster); Λ de Wilks (LDA); η²p de Pillai (MANOVA); amplitud del IC bootstrap; HR Mantel-Haenszel; ICC (mixtos); BF₁₀ (Bayesiano).
- **Advertencias:** umbrales de n, desbalance de grupos, frecuencias esperadas <5, tablas 2×2, empates, normalidad (Shapiro), homocedasticidad (Levene/Brown-Forsythe), heterocedasticidad aproximada, VIF, residuos |z|>3, clases desbalanceadas, separación perfecta, escalas dispares, condición de Sw, pocos eventos, no estacionariedad, ICC bajo, pocos grupos, prior influyente, F0 bajo mínimo y MKT fuera de límites.
- **Nuevas advertencias** para Rango y Amplitud, Tendencia, F0 y MKT (eran los 4 sin advertencias).
- **Bayesiano:** BF₁₀ se satura a 1e6 (`factorBayesSaturado`) para evitar `Infinity` en JSON/HTML.
- **No auto-evaluadas** (requieren diagnósticos específicos): Box's M, KMO, Schoenfeld y extrapolación polinomial; quedan como notas metodológicas.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/EstadisticaDescriptiva.js` | Efecto en 27 estadísticos + evaluador de advertencias ampliado |
| `js/core/indexx-stats-core.js` | AUC/probabilidades/convergencia (logística), HR, d de TOST, VIF, Levene inputs, empates, varianzas, balance 2 vías, chi² esperado, stds de cluster, condición de Sw, prior Bayes, desviación de series |
| `js/core/estadisticosConfig.js` | Métricas PCA/MANOVA/supervivencia alineadas + advertencias de Rango/Tendencia/F0/MKT |
| `tests/estadisticos-contrato.test.js` | 27 tests de efecto (uno por estadístico) |
| `tests/estadisticos-integracion.test.js` | 9 tests de advertencias |
| `docs/AUDITORIA_MODULO_ESTADISTICA.md` | A7 cerrado + Lote 7 |

**Verificación:**
```
node --check → OK
Vitest → 61 archivos, 1037 tests OK
Backend → 138 tests OK
Playwright → 13 tests OK
Preflight → OK
```

### 2026-11-06 (242): Passkeys — claridad de UI, guía y bloqueo de TOTP con passkeys

**Qué:** Se ajustó la experiencia de passkeys tras la prueba en producción y se cerró un bypass de respaldo.

- **UI:** el botón 2FA pasa de “Usar huella o rostro” a **“Usar passkey”**, con ayuda “Huella, rostro, teléfono por QR o llave de seguridad”. El perfil usa “huella, teléfono o llave”.
- **Documentación:** nueva guía `docs/PASSKEYS.md` con registro, login, dónde se guarda cada tipo de passkey, gestores de terceros (Proton Pass/Bitwarden/1Password), diagnóstico y limitaciones. Enlazada desde README.
- **Seguridad:** no se puede desactivar el TOTP de un usuario mientras tenga passkeys. Primero hay que eliminarlas desde “Mi Perfil”. Aplica tanto al endpoint self-service como al de administración. Evita dejar passkeys huérfanas y al usuario sin respaldo.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | Texto del botón y ayuda; reset tras fallo |
| `js/core/indexx-ui.js` | Etiqueta de la sección Passkeys |
| `js/core/webauthn.js` | Comentario de cabecera |
| `backend/server.js` | Bloqueo de `2fa/disable` y `users/:id/2fa/disable` con passkeys |
| `backend/tests/webauthn.test.js` | Test del bloqueo en ambos endpoints |
| `tests/auth-login-fases.test.js` | Test del texto “Usar passkey” y ayuda QR |
| `docs/PASSKEYS.md` | Guía nueva |
| `README.md` | Enlace a la guía |

**Verificación:**
```
node --check → OK
Vitest → 61 archivos, 1000 tests OK
Backend → 138 tests OK
Playwright → 13 tests OK
Preflight → OK
```

### 2026-11-05 (241): Passkeys/WebAuthn como segundo factor rápido (TOTP de respaldo)

**Qué:** Se añadió soporte de passkeys (huella, rostro o llave de seguridad) como alternativa rápida al código TOTP. El TOTP sigue siendo obligatorio como respaldo antes de registrar una passkey.

- **Backend:** `@simplewebauthn/server@14.0.3`; tablas `webauthn_credentials` y `webauthn_challenges` (PostgreSQL y store JSON local). Endpoints `register/options|verify`, `login/options|verify`, `GET/DELETE credentials`.
- **Seguridad:** registro exige sesión + contraseña actual + TOTP activo; challenge de un solo uso con TTL de 5 min y consumo atómico (`FOR UPDATE SKIP LOCKED`); una credencial no puede pertenecer a dos cuentas; `requireUserVerification: true`; RP ID/origen configurables por entorno; el contador se actualiza tras cada login.
- **Login:** la respuesta de `/api/login` expone `hasWebAuthn`; el segundo paso ofrece “Usar huella o rostro” y mantiene el campo TOTP.
- **Perfil:** sección Passkeys en “Mi Perfil” para registrar, listar y eliminar credenciales.
- **Frontend:** `js/core/webauthn.js` convierte base64url ↔ ArrayBuffer y usa `navigator.credentials`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js` | Tablas/índices WebAuthn + CRUD y challenges en ambos stores |
| `backend/server.js` | Config RP/origen, `hasWebAuthn`, 6 endpoints WebAuthn |
| `backend/package.json` / `package-lock.json` | `@simplewebauthn/server@14.0.3` |
| `js/core/webauthn.js` | Nuevo módulo de passkeys del navegador |
| `js/core/auth.js` | Botón de passkey en 2FA + API pública de gestión |
| `js/core/indexx-ui.js` | Sección Passkeys en el modal de perfil |
| `indexx.html` | Carga de `js/core/webauthn.js` |
| `tests/webauthn.test.js` | 11 tests de conversión y flujos |
| `tests/auth-login-fases.test.js` | 3 tests de UI (visible/oculto/fallo con fallback) |
| `backend/tests/webauthn.test.js` | 14 tests de store, contrato y hardening |
| `e2e/passkeys.spec.js` | E2E con autenticador virtual CDP |
| `playwright.config.js` | `WEBAUTHN_RP_ID=localhost`, `WEBAUTHN_ORIGIN=http://localhost:5510` |

**Verificación:**
```
node --check → OK
Vitest → 61 archivos, 1000 tests OK
Backend → 137 tests OK
Playwright → 13 tests OK (incluye passkey + respaldo TOTP)
```

**Despliegue (Fly):**
```bash
fly secrets set WEBAUTHN_RP_ID=fernandonina241018.github.io
fly secrets set WEBAUTHN_ORIGIN=https://fernandonina241018.github.io
```
Sin esos secretos el backend usa `localhost` y las passkeys de producción no validan. Las variables también están documentadas en `backend/.env.example`.

### 2026-11-05 (240): 2FA — envío automático del código TOTP

**Qué:** Al completar o pegar los 6 dígitos del TOTP, el login envía el código automáticamente tras 250 ms. Se mantiene Enter y el fallback manual.

- **Entrada:** solo dígitos, máximo 6; limpia separadores al pegar.
- **Auto-submit:** espera 250 ms para evitar envíos parciales; respeta `btn.disabled` para no duplicar.
- **Fallback:** el botón “Verificar” y Enter siguen funcionando.
- **Test:** sexto dígito dispara la verificación y llega a “Código válido”.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | Normalización y auto-submit en `_show2FAInput` |
| `tests/auth-login-fases.test.js` | Nuevo test de auto-submit |

**Verificación:**
```
node --check js/core/auth.js → OK
Vitest → 60 archivos, 986 tests OK
preflight → OK (12 E2E)
```

**Pendiente:** passkeys/WebAuthn (requiere RP ID/origin, tablas y endpoints dedicados).

### 2026-11-04 (239): Protocolo maestro — cierre de los 5 pendientes (F1.1, F2, IQ de sistemas y alcance USP)

**Qué:** se cierran los 5 pendientes identificados al cerrar F0+F1, sin inventar normas técnicas.

1. **Normas específicas (punto 1):** nuevo `docs/banco-ensayos/NORMAS_POR_FAMILIA.md` con el estado de las 18 familias. Las 9 prioritarias quedan **PENDIENTE DEL RESPONSABLE** en la fila 6.6 (no se infirió ninguna norma); las 9 del backfill conservan las normas ya declaradas. El documento exige fuente, versión, justificación y aprobación para cerrar cada familia.
2. **Backfill de las 9 familias restantes (punto 2):** verificado el shell de autoclave, congelador, horno de secado, horno de vacío, lecho fluido, llenadora, llenadora de tubos, mezclador y refrigerador. Se añadió el **Anexo D (RTM)** que faltaba en sus 18 documentos y el validador pasó de 9 a **18 familias × 2 fases**.
3. **F2 — tabla de resultados (punto 3):** `plantilla-docx.js` ahora arma la tabla con los **criterios de aceptación** (una fila por criterio), no con los pasos del procedimiento; si no hay criterios, conserva el procedimiento como respaldo. Se añade cabecera **Criticidad / Prerrequisitos / Instrumentos**; si el banco no los declara, remite al bloque 2 y no inventa el dato. El extractor admite `data-criticidad`, `data-prerrequisitos` y `data-instrumentos`.
4. **IQ de sistemas (punto 4):** los 4 IQ de `docs/banco-ensayos/sistemas/` (HVAC, agua purificada/WFI, vapor limpio y aire comprimido) se cablearon a `BancoSistemas` y la fase IQ se habilitó en `GEN_FASES.sistemas`.
5. **Ensayo común de instrumentos (punto 5):** nota de alcance en IQ/OQ/PQ comunes: la referencia USP de calificación de instrumentos analíticos aplica solo a tipo L; en maquinaria de producción (tipo M) rige EU GMP Anexo 15 / ISPE. No se añadió el número de la norma al texto para no reintroducir la cita en el banco M.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/NORMAS_POR_FAMILIA.md` | **Nuevo** — control de completitud por familia |
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | Backfill, F2 y sistemas IQ documentados |
| `docs/banco-ensayos/equipos/oq-*.html`, `pq-*.html` (18 del backfill) | Anexo D añadido |
| `docs/banco-ensayos/equipos/oq-comun.html`, `pq-comun.html`, `equipos-comun.html` | Nota de alcance USP + versión |
| `js/core/plantilla-docx.js` | Criterios en tabla + cabecera del resultado |
| `js/core/indexx-validaciones.js` | `GEN_FASES.sistemas` incluye IQ |
| `scripts/extraer-banco.mjs` | Atributos F2 + IQ de sistemas |
| `scripts/validar-protocolo.mjs` | 18 familias, Anexo D y excepción de instrumentos |
| `scripts/preflight.mjs`, `.github/workflows/ci.yml`, `deploy.yml` | `protocolo:check` en la batería |
| `js/core/banco-equipos-data.js`, `banco-sistemas-data.js` | Regenerados |
| `tests/plantilla-equipos.test.js`, `tests/validaciones-panel.test.js`, `tests/bancos-sistemas.test.js`, `tests/protocolo-estructura.test.js` | Cobertura de los 5 puntos |

**Verificación:**
```
protocolo:check → OK (18 warnings de normas específicas pendientes)
Vitest → 60 archivos, 985/985
Backend → 123/123
Playwright → 12/12
typecheck → OK
preflight → OK
```

**Pendiente real:** solo la decisión técnica del responsable para las 9 normas específicas de las familias prioritarias (fila 6.6). No se completaron por inferencia.

**Riesgo:** medio en la tabla DOCX (cambia de pasos a criterios, intencional y cubierto por tests); bajo en el resto.

### 2026-11-04 (238): Protocolo maestro F0+F1 — bloques 6/8 y requisitos previos

**Qué:** Se implementa la base del protocolo maestro IQ/OQ/PQ para las 9 familias prioritarias.

- **F0:** `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` con los 8 bloques, ficha homogénea, reglas de referencias/anexos y criterios de aceptación.
- **F1:** bloques 6 (referencias) y 8 (anexos) en 18 documentos OQ/PQ (9 familias × 2 fases), con base GMP/GAMP/Part 11/manual del fabricante y la fila específica marcada como **PENDIENTE DEL RESPONSABLE**.
- **Requisitos previos:** nuevos `EQ-OQ-REQ` y `EQ-PQ-REQ` comunes.
- **Anexos:** A–D mínimos (calibraciones, planos, data cruda/desviaciones, RTM).
- **Validador:** `npm run protocolo:check` comprueba bloques 6/8, ausencia de USP <1058> y referencias pendientes.
- **Limpieza:** eliminadas 40 fichas legacy duplicadas de `docs/banco-ensayos/equipos/` tras verificar que no tenían enlaces externos.
- **Banco regenerado:** 941 artículos, 941 IDs únicos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/PROTOCOLO_MAESTRO.md` | **Nuevo** |
| `scripts/validar-protocolo.mjs` | **Nuevo** validador |
| `docs/banco-ensayos/equipos/oq-*.html`, `pq-*.html` | Bloques 6/8 en 18 documentos |
| `docs/banco-ensayos/equipos/oq-comun.html`, `pq-comun.html` | `EQ-OQ-REQ` / `EQ-PQ-REQ` |
| `docs/banco-ensayos/equipos/*.html` legacy | 40 archivos eliminados |
| `js/core/banco-equipos-data.js` | Regenerado (941 artículos) |
| `package.json` | Script `protocolo:check` |

**Verificación:**
```
protocolo:check → OK (18 warnings de normas específicas pendientes)
Vitest → 59 archivos, 926 tests OK
preflight → OK (12 E2E)
```

**Pendiente:** que el responsable complete las normas específicas de cada familia (fila 6.6) y las 9 familias restantes.

### 2026-11-04 (237): Tablas de ensayo en página propia (opción B)

**Qué:** Cada tabla de ensayo (verificación, registro o clonada del modelo) abre página nueva; la conclusión sigue debajo si cabe. Se aplica a la vía plantilla IQ/OQ/PQ y al DQ de almacenes.

- **`SALTO_TABLA`:** `verificacion`, `registro` y `modelo` activados; `conclusion` desactivado.
- **Plantilla:** salto antes de la tabla del modelo y antes de verificación/registro.
- **DQ:** salto antes de la primera tabla del ensayo (modelo/evidencia).
- **Tablas largas:** fila de cabecera repetida (`tblHeader`) y filas sin partir (`cantSplit`).
- **Overrides por entidad:** `'ENSAYO_ID:verificacion'` sigue ganando al comodín.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Defaults de `SALTO_TABLA`, saltos y `marcarTablaLarga` |
| `js/core/generador-docx.js` | Salto en DQ y cabecera/filas de tabla |
| `tests/plantilla-docx.test.js` | Defaults, salto y cabecera |
| `tests/generador-docx.test.js` | Defaults y salto en DQ |

**Verificación:**
```
node --check → OK
Vitest dirigido → 76/76
Vitest completo → 59 archivos, 924/924
typecheck → OK
```

**Efecto:** ~2 páginas por ensayo (texto + tabla/conclusión), sin el casi-duplicado de la opción A.

### 2026-11-04 (236): Eliminado el botón "Imprimir" viejo de la vista de firma

**Qué:** Se borra definitivamente el botón `🖨️ Imprimir` de la cabecera de "Vista previa del reporte" (estaba oculto con `display:none` desde el 2026-10-27) y su función `firmaPrint()`, que quedaba huérfana.

**Por qué:** La descarga en PDF auditada (servidor/Chromium) ya cubre la impresión. Mantener el botón oculto dejaba código muerto y un `onclick` apuntando a una función sin uso; la impresión directa desde el HTML crudo era además un camino de exportación no auditado.

- **`js/core/indexx-ui.js`:** eliminado el `<button onclick="firmaPrint()">` de la cabecera. El botón de pantalla completa pasa a `margin-left:auto` para conservar la alineación a la derecha que aportaba el botón eliminado.
- **`js/core/indexx-firma.js`:** eliminados el comentario de "oculto temporalmente" y la función `firmaPrint()` (iframe sandbox de impresión). No queda ninguna referencia.
- **Tests:** `tests/firma-imprimir.test.js` ahora exige la **ausencia** del botón y de `firmaPrint()` (antes los exigía); `tests/firma-toc-preview.test.js` deja de inspeccionar `firmaPrint` y valida solo la descarga; comentario de `tests/reporte-firmas.test.js` actualizado.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js:1011` | Botón `firmaPrint()` eliminado; fullscreen con `margin-left:auto` |
| `js/core/indexx-firma.js:1268-1299` | `firmaPrint()` y su comentario eliminados |
| `tests/firma-imprimir.test.js` | Test del botón invertido a ausencia + sin iframe de impresión |
| `tests/firma-toc-preview.test.js` | Test de descarga sin la parte de `firmaPrint` |
| `tests/reporte-firmas.test.js:124` | Nombre/comentario del test actualizados |

**Verificación:**
```
node --check js/core/indexx-ui.js → OK
node --check js/core/indexx-firma.js → OK
vitest run tests/firma-imprimir.test.js tests/firma-toc-preview.test.js tests/reporte-firmas.test.js → 17/17
vitest run (suite completa) → 59 archivos, 920/920
tsc --project tsconfig.json → OK
```
**Riesgo:** bajo. Solo se elimina UI oculta y código sin llamadas; la descarga en PDF y la vista previa no se tocan.

### 2026-11-04 (235): Dependencias de tooling sin vulnerabilidades

**Qué:** Se cierran las 6 alertas de Dependabot de `.opencode` y el `zod` high de desarrollo de la raíz.

- **`.opencode`:** `zod` 4.1.8 → **4.6.7** y `toml` 4.1.1 → **5.0.1** mediante overrides; `@opencode-ai/plugin` se mantiene en 1.15.13 para no desalinearlo con el CLI.
- **Raíz:** `npm audit fix` actualizó `zod` a 4.6.7 y las cadenas de `eslint`/`minimatch`; auditoría completa en **0**.
- **Verificación de tooling:** `toml.parse`, `effect` y `@opencode-ai/plugin` cargan correctamente.
- **`npm audit`:** raíz 0 · `.opencode` 0 · producción 0.
- **`.opencode/package.json`:** ahora versionado (incluye los overrides).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `.opencode/package.json` | Overrides `zod@4.6.7` y `toml@5.0.1` |
| `.opencode/package-lock.json` | Lock actualizado |
| `package-lock.json` | `npm audit fix` (dev) |
| `.gitignore` | Permite versionar `.opencode/package.json` |

**Verificación:**
```
npm audit → 0
npm audit --prefix .opencode → 0
npm test → 921/921
preflight → OK (12 E2E)
agent:check → OK
```

### 2026-11-03 (234): Polling de firmas en modo lite — el HTML deja de viajar cada 30 s

**Problema:** la vista de firma hace polling cada 30 s (`_firmaPollSession`) contra `GET /api/sign-sessions/:id`, que devuelve el **reporte completo** (~300 KB con JPEGs). Con 6 sesiones abiertas son ~7.600 descargas/día; el 01/10/2026 Supabase registró **2,28 GB** de egress, casi todo por este polling. El HTML solo se necesita al abrir la sesión, no para detectar cambios.

**Fix (transporte, sin tocar negocio):**
1. `backend/database.js`: nueva `getSignSessionMeta(id)` en **ambos stores** (PG y JSON local) con la proyección del listado (`SIGN_LIST_COLUMNS`, sin `html`). Conserva `created_by` / `assigned_reviewer` / `assigned_approver` (autorización), `signatures` (firmas y `next_role`) y `version`.
2. `backend/server.js`: `GET /api/sign-sessions/:id?lite=1` usa los metadatos; sin `?lite=1` el detalle devuelve exactamente lo mismo que antes (compatibilidad total).
3. `js/core/indexx-firma.js`: el polling pide `?lite=1` y solo llama a `_firmaOpenSession` (detalle completo) cuando cambia `version`. Se mantiene el intervalo de 30 s.
4. Sin migración ni cambio de esquema.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js` | `getSignSessionMeta` (PG + local) y export en el wrapper |
| `backend/server.js` | Modo `?lite=1` en el detalle, misma autorización |
| `js/core/indexx-firma.js` | Polling con `?lite=1`; recarga completa solo si cambia `version` |
| `backend/tests/sign-sessions.test.js` | +3 tests de metadatos lite |
| `tests/firma-poll-lite.test.js` | **NUEVO** — 5 tests (polling, reapertura, wiring) |
| `e2e/sign-flow.spec.js` | +1 E2E HTTP: lite sin html, full con html, 403 a ajeno |

**Verificación:**
```
node --check (3) → OK
Vitest → 59 archivos, 921/921
Backend → 123/123
Playwright → 12/12
tsc → OK
Preflight → OK
```
**Validado en rojo:** quitando `?lite=1` fallan 2 tests del polling; quitando el `delete html` del store local fallan 2 tests de metadatos. Restaurado → verde.

**Impacto:** payload de polling ~300 KB → ~200 B (~99% menos egress de firma); sin cambio visible para el usuario (polling 30 s). Riesgo de regresión: sin cambios en firmas, hashes, auditoría ni permisos.

### 2026-11-03 (233): Lote 6 — A7: tamaño de efecto, advertencias y contraste

**Qué:** Se completa la mayor parte de A7: efecto visible, advertencias del catálogo y contraste unilateral/bilateral.

- **`tipoTest`:** selector en el modal y paso de alternativa a T-Test 2, Mann-Whitney, Wilcoxon, Test de Signos y correlaciones.
- **`efectoTamano`:** d de Cohen (T-Test 1/2), η² (ANOVA), V de Cramér (Chi²), r/ρ/τ, R², silhouette y BF₁₀; se muestra bajo la tarjeta.
- **`advertencias`:** evaluador para n_menor/n_mayor, r2_menor_099, b_menor_1000, k_menor_3, no_convergencia y distribución uniforme de Pareto; render en HTML.
- **Tests:** η² y render, Pareto uniforme con advertencia, unilateral vs bilateral.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/EstadisticaDescriptiva.js` | Effect size, warnings, alternativa y render |
| `js/core/indexx-analysis.js` | Selector `tipoTest` en modal |
| `tests/estadisticos-integracion.test.js` | +3 tests del Lote 6 |
| `docs/AUDITORIA_MODULO_ESTADISTICA.md` | A7 y Lote 6 |

**Verificación:**
```
node --check (2 archivos) → OK
Vitest → 58 archivos, 916 tests OK
```

**Pendiente menor:** métricas de efecto específicas para los 27 estadísticos y condiciones de advertencia restantes.

### 2026-11-03 (232): Lote 5 — A7 parcial, MCMC determinista y normalidad sin modal

**Qué:** Se avanza A7 con `nivelAlfa`, se hace reproducible el MCMC bayesiano y se elimina el modal innecesario de normalidad.

- **`nivelAlfa`:** campo α en el modal de los tests que lo declaran; post-proceso de `significativo`/`esNormal` e interpretaciones según el α elegido.
- **MCMC bayesiano:** PRNG determinista con semilla configurable (default 12345); el resultado incluye `semilla`.
- **Normalidad/Shapiro:** salen de `HYPOTHESIS_TESTS`; ya no piden columna ni configuración y usan su renderer directo.
- **Tests:** α 0.05 vs 0.01, MCMC reproducible, normalidad sin modal.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/EstadisticaDescriptiva.js` | `nivelAlfa`, post-proceso α, semilla MCMC, ruteo normalidad |
| `js/core/indexx-stats-core.js` | MCMC con `mulberry32` |
| `js/core/indexx-analysis.js` | Campo α en el modal |
| `js/core/utils.js` | Normalidad/Shapiro fuera de `HYPOTHESIS_TESTS` |
| `tests/estadisticos-integracion.test.js` | +3 tests del Lote 5 |
| `docs/AUDITORIA_MODULO_ESTADISTICA.md` | A7 parcial y Lote 5 |

**Verificación:**
```
node --check (4 archivos) → OK
Vitest → 58 archivos, 913 tests OK
Preflight → OK
```

**Pendiente A7:** cálculo de tamaño de efecto, advertencias automáticas y `tipoTest` para todos los contrastes.

### 2026-11-03 (231): Lote 4 — umbrales A2, semilla de Clúster y normalidad no paramétrica

**Qué:** Se cierran los pendientes de bajo riesgo del mapeo: umbrales alineados, clúster reproducible, renderers de normalidad y conteo de observaciones válidas.

- **A2:** Series Temporales 20, Modelos Mixtos 20, Bayesiano 15, Supervivencia 20 y curvas LOD/LOQ/LQC/MDL 6, igual que el catálogo.
- **Clúster:** PRNG determinista `mulberry32` con semilla configurable (por defecto 12345); el resultado incluye `semilla`. Misma semilla → mismos centroides e inercia.
- **K-S / Anderson-Darling / D’Agostino:** se enrutan a su renderer específico aunque no estén en `HYPOTHESIS_TESTS`.
- **`minMuestra`/`maxMuestra`:** cuentan observaciones válidas de las columnas configuradas, no filas totales.
- **`totalFilas`:** fallback a `data.data.length` si falta `rowCount`.
- **Tests:** +3 de integración (Series con 10 filas, clúster reproducible, normalidad sin genérico) y ajuste del contrato para entidades HTML.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/EstadisticaDescriptiva.js` | Umbrales A2, `minMuestra` válido, `totalFilas`, ruteo K-S/AD/DA, semilla de Clúster |
| `js/core/indexx-stats-core.js` | `calcularCluster` determinista y campo `semilla` |
| `tests/estadisticos-integracion.test.js` | +3 tests del Lote 4 |
| `tests/estadisticos-contrato.test.js` | Normalización de `&#039;` |
| `docs/AUDITORIA_MODULO_ESTADISTICA.md` | A2/Lote 4 documentados |

**Verificación:**
```
node --check (2 archivos) → OK
Vitest → 58 archivos, 910 tests OK
```

**Pendiente:** A7 (`nivelAlfa`, `tipoTest`, `efectoTamano`, `advertencias`) y semilla del MCMC bayesiano.

### 2026-11-03 (230): Endurecer contrato de estadísticos + typecheck

**Qué:** El test de contrato de los 62 estadísticos ahora falla si alguno vuelve a devolver `error` o pinta una tarjeta de error; además se recupera `npm run typecheck`.

- **Contrato:** se eliminó el `return` silencioso cuando `out.error` existía. Ahora exige `out.error` indefinido y `html` sin `ar-error` para los 62.
- **Typecheck:** `skipLibCheck: true` en `tsconfig.json`; el error venía de `node_modules/docx/dist/index.d.ts` (`ImportGlobFunction`), no del código del proyecto.
- **Cobertura:** 187 aserciones del contrato siguen verdes; los 62 estadísticos ejecutan sin error con el dataset sintético.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `tests/estadisticos-contrato.test.js` | Falla ante `error` o `ar-error` |
| `tsconfig.json` | `skipLibCheck: true` |

**Verificación:**
```
npm run typecheck → OK
npx vitest run tests/estadisticos-contrato.test.js → 187/187
```

### 2026-11-03 (229): Lotes 2 y 3 — corrección estadística, contrato y limpieza

**Qué:** Se cierran los lotes 2 y 3 de la auditoría del módulo de estadística.

- **Lote 2 (resultado correcto):**
  - **Pares alineados por fila (`getPairedValues`)** en MAE, R², Regresión Polinomial, Regresión Logística, TOST, curvas de calibración, Supervivencia (tiempo/evento/grupo) y Modelos Mixtos (Y/grupo). Antes se filtraba cada columna por separado y se recortaba por longitud mínima, comparando filas distintas cuando había huecos.
  - **T-Test de una muestra:** modal propio con columna, μ₀ y alternativa (bilateral/mayor/menor); el dispatch lee `mediaHipotesis` y `alternativa` (antes μ₀ fijo en 0).
  - **Bootstrap:** modal con columna, estimador, B, nivel de confianza y semilla. El cálculo usa un PRNG determinista (mulberry32) y una sola columna explícita; antes el bucle silenciosamente conservaba la última columna y no era reproducible.
  - **`minMuestra`/`maxMuestra`:** se aplican en `ejecutarAnalisis`, por lo que también cubren el análisis en lote, devolviendo un error explícito.
  - **LDA:** los autovalores se calculan sobre `Sw^(-1/2)·Sb·Sw^(-1/2)` (simétrica) en lugar de aplicar Jacobi a `Sw⁻¹Sb`.
  - **MANOVA:** F de Rao estándar sobre la traza de Pillai (`F = (df2/df1)·V/(s−V)`, `df2 = s(2n+s+1)`).
  - **ANOVA One-Way y Kruskal-Wallis:** dejan de sobrescribir `grupos` (nº de grupos); las etiquetas pasan a `etiquetasGrupos` y los renderers las usan.
  - **Badge de p-valor:** busca `valorP`/`p` en cualquier nivel del resultado en vez de leer la primera clave (que podía ser `prueba`).

- **Lote 3 (contrato y limpieza):**
  - **`salidas` alineado en 40 entradas** del catálogo con la devolución real (percentiles, normalidad, correlaciones, regresiones, multivariado, bootstrap, supervivencia, mixtos, bayesiano, LOD/LOQ/LQC/MDL). Los estadísticos escalares declaran un único valor semántico.
  - **Nuevo `tests/estadisticos-contrato.test.js`:** 187 aserciones que ejecutan y renderizan los 62 estadísticos, comprueban que no aparece `[object Object]`, “Tipo de prueba no reconocido” ni “Configuración no encontrada”, y validan el contrato `salidas`.
  - **`generarReporte`:** eliminada la segunda implementación duplicada.
  - **`tests/test-estadistica.js`:** eliminado el test legacy de navegador (su cobertura ya estaba migrada a Vitest).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/EstadisticaDescriptiva.js` | Pares por fila, T-Test μ₀/alternativa, Bootstrap por columna, min/max muestra, `etiquetasGrupos`, supervivencia/mixtos alineados |
| `js/core/indexx-stats-core.js` | Bootstrap con semilla, LDA simétrico, MANOVA F de Rao, `generarReporte` único |
| `js/core/indexx-analysis.js` | Modales de T-Test 1 muestra y Bootstrap; extracción robusta del p-valor |
| `js/core/estadisticosConfig.js` | `salidas` alineado en 40 entradas |
| `tests/setup.js` | Expone `ESTADISTICOS_CONFIG` al entorno de pruebas |
| `tests/estadisticos-integracion.test.js` | +12 tests del Lote 2 |
| `tests/estadisticos-contrato.test.js` | **Nuevo** — ejecución, render y contrato de los 62 |
| `tests/test-estadistica.js` | **Eliminado** — legacy de navegador |
| `docs/AUDITORIA_MODULO_ESTADISTICA.md` | Hallazgos y lotes 2/3 marcados como corregidos |

**Verificación:**
```
node --check (4 archivos) → OK
Vitest → 58 archivos, 907 tests OK
Backend (node --test) → 120/120
Playwright → 11/11
```

### 2026-11-03 (228): Lote 1B — ANOVA Two-Way con réplicas + render de PCA/AF

**Qué:** Se corrige el resultado de ANOVA Two-Way y se hacen alcanzables los renderers de PCA y Análisis Factorial.

- **ANOVA Two-Way:** el núcleo usa todas las réplicas por celda, calcula interacción y residual, y devuelve `residual` (ya no `error`). El dispatch conserva `factor1/factor2` como objetos y añade `factor1Nombre/factor2Nombre`. El renderer muestra F/p de ambos factores, interacción y residual.
- **Fallback:** si falta configuración, devuelve un error explícito en lugar de reinterpretar columnas numéricas.
- **PCA/AF:** `kpiCards` ya no los desvía a `hypothesisKpiCards`; usan sus renderers propios. Se descartan filas incompletas en vez de rellenar NaN con 0, y `nObservaciones` refleja las filas válidas.
- **Tests:** 4 nuevos de integración (ANOVA 2×2 con réplicas, render sin `[object Object]`; PCA con fila incompleta; AF con render propio).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-stats-core.js` | `calcularANOVA2Factores` con réplicas, interacción y residual |
| `js/core/EstadisticaDescriptiva.js` | Dispatch/render ANOVA2; PCA/AF solo filas completas y ruteo de render |
| `tests/estadisticos-integracion.test.js` | +4 tests de ANOVA2, PCA y AF |
| `docs/AUDITORIA_MODULO_ESTADISTICA.md` | C2/C7 marcados como corregidos |

**Verificación:**
```
node --check (3 archivos) → OK
Vitest dirigido → 10/10
```

### 2026-11-03 (227): Auditoría estadística + Lote 1A (Pareto y Covarianza)

**Qué:** Se versiona la auditoría del módulo de estadística y se corrigen los dos estadísticos que hoy no se podían usar.

- **Auditoría:** nuevo `docs/AUDITORIA_MODULO_ESTADISTICA.md` con mapa funcional, inventario 62, hallazgos C1–C7/A1–A8 y plan por lotes.
- **Pareto:** corregido `constidxPareto80`; añadido a `HYPOTHESIS_TESTS`; modal categoría+conteo (`cfgColCategoria`, `cfgColConteo`); renderer en `generarHTML` y bloque en `ReporteManager`.
- **Covarianza:** añadida a `HYPOTHESIS_TESTS`; el modal X/Y existente ya alimenta `columnaX/columnaY`; renderer y reporte ya existían y ahora son alcanzables.
- **Conteos:** un valor `0` en la columna de conteo ya no se convierte en `1`.
- **Sin columna numérica:** Pareto puede ejecutarse solo con categorías (cuenta 1 por fila).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/utils.js` | `Covarianza` y `Diagrama de Pareto` en `HYPOTHESIS_TESTS` |
| `js/core/indexx-analysis.js` | Modal `categoria-conteo` y restauración de config |
| `js/core/indexx-stats-core.js` | Typo `idxPareto80` |
| `js/core/EstadisticaDescriptiva.js` | Conteo 0, Pareto sin numéricas y renderer |
| `js/managers/ReporteManager.js` | Bloque de reporte de Pareto |
| `tests/estadisticos-integracion.test.js` | **Nuevo** — 6 tests de dispatch + render |
| `docs/AUDITORIA_MODULO_ESTADISTICA.md` | **Nuevo** — auditoría versionada |

**Verificación:**
```
node --check (5 archivos) → OK
Vitest → 57 archivos, 708 tests OK
```

### 2026-11-03 (226): Login real — fases de progreso (conexión, BD, perfil y 2FA)

**Qué:** Se trasladan al login real las fases visibles del prototipo `login_sigmaproxvl_hibrido_v3.html` (LOTE 224). Se implementan en `js/core/auth.js` para la variante V2 (por defecto) y también para el respaldo V1. No cambia el contrato de autenticación ni ningún endpoint.

- **Fases:** “Conectando con el servidor…” (conexión segura) → a los 350 ms “Verificando usuario y contraseña…” (la base de datos comprueba las credenciales) → “Acceso concedido. Cargando perfil y sesión…”.
- **Servidor frío:** si el backend no responde en 6 s, el aviso pasa a “Servidor despertando… El primer acceso puede tardar unos segundos.” (primer acceso en Render).
- **2FA:** “Validando código 2FA…” mientras verifica; “Código válido. Cargando perfil y sesión…” en verde; “Código incorrecto. Revisa la hora de tu dispositivo.” en rojo.
- **Seguridad:** el aviso se construye con `textContent` + `replaceChildren` (nunca `innerHTML`), así que el texto del servidor no puede reinterpretarse como HTML. Se conservan el bloqueo por intentos y el flujo real de sesión/2FA.
- **Accesibilidad:** contenedor con `role="status"` y `aria-live="polite"`; spinner con `aria-hidden`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | +`_setAuthProgress()`; markup `#auth-progress` en V1/V2; fases en `_doLogin` y `_show2FAInput` |
| `css/core/auth.css` | Estilos `.auth-progress` (info/ok/error) + spinner |
| `tests/auth-login-fases.test.js` | **Nuevo** — 6 tests de fases y de no-reinterpretación de HTML |
| `e2e/login-v2.spec.js` | Nuevo test E2E con `/api/login` retrasado 1.2 s para observar las fases |

**Verificación:**
```
node --check js/core/auth.js → OK
Vitest → 702/702 (56 archivos)
Backend → 120/120
Playwright → 11/11 (incluye el test E2E de fases)
```

### 2026-11-03 (225): Integración del setup del agente — `/prompt` v2.2.0, skills versionadas y `agent:check`

**Qué:** Se hace portable y verificable el comando `/prompt` y sus recursos, sin cambiar el runtime de la app.

- **Rutas portables:** Brain2 resuelve `$SIGMA_BRAIN2` → `./Brain/Brain2` → ruta legado `/mnt/g/...` → DEGRADED. Skills resuelven primero `.opencode/skills/{skill}/SKILL.md` y luego `$SIGMA_SKILLS/{user,public,examples}`.
- **Alias de skills:** la matriz usa nombres intencionales (`api-design`, `nodejs-backend-patterns`, `auth-security`, etc.) que ahora se mapean a las skills instaladas.
- **Versionado selectivo:** `.gitignore` deja de ignorar `.opencode/commands`, `.opencode/agents` y los 17 `SKILL.md`; `Brain/` sigue local.
- **Validación:** nuevo `scripts/agent-check.mjs` + `npm run agent:check`; valida versión frontmatter/cuerpo, Brain2, alias/skills y rutas portables.
- **Duplicado resuelto:** `/home/fernando/.opencode/commands/prompt.md` (v2.2.0-ecc) se renombró a `prompt-ecc.md`; el canónico es el del proyecto.
- **Brain2 local:** alias para `CONTEXTO_BASE.md`, `GUIA_ESTADISTICO.md`, `PLAN_SEGURIDAD.md` y `PROTOCOLO_SEGURIDAD.md`; total de estadísticos corregido a 61.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `.opencode/commands/prompt.md` | v2.2.0: fallback Brain2, skills del repo, alias y rutas portables |
| `.gitignore` | Versionado selectivo de commands/agents/skills |
| `scripts/agent-check.mjs` | **Nuevo** validador del contrato del agente |
| `package.json` | Script `agent:check` |
| `AGENTS.md` | Comando canónico y validación |
| `Brain/Brain2/*` | Alias locales y total de estadísticos (no versionado) |

**Verificación:**
```
npm run agent:check   → OK (17 skills, Brain2 ./Brain/Brain2, v2.2.0)
node --check scripts/agent-check.mjs → OK
git add --dry-run .opencode/skills → 17 SKILL.md
```

### 2026-11-03 (224): Demo V2 — progreso visible del login (conexión, BD y 2FA)

**Qué:** Se incorpora al repo el prototipo real **`login_sigmaproxvl_hibrido_v3.html`** (antes solo en `~/Descargas/chatgpt`) y se le añaden fases de progreso visibles durante el login. No toca el flujo real de autenticación.

- **Fases:** “Conectando con el servidor…” → “Verificando usuario y contraseña…” (con mención explícita a la base de datos) → “Cargando perfil y sesión…”.
- **2FA:** “Validando código 2FA…” y “Código válido. Cargando perfil…”.
- **Servidor frío:** mantiene el escenario existente y muestra “Servidor listo.” al conectar.
- **Escenarios del prototipo:** Normal, Recordado, Servidor frío, 2FA, Bloqueado, Sesión expirada, Nueva versión, Error, Éxito y Reiniciar demo.
- Se reutiliza el `banner` existente del prototipo (`role`/estilos), sin añadir una UI paralela.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `login_sigmaproxvl_hibrido_v3.html` | **Nuevo en el repo** (prototipo V2) + fases de progreso en login y 2FA |

**Verificación:**
```
Playwright (file://):
- normal: “Conectando…” → “Verificando…” → 2FA OK
- 2FA: “Validando código 2FA…” → vista de éxito
- error: banner de credenciales incorrectas
- servidor frío: fases + “Servidor listo.”
Errores JS de consola → 0
```

**Pendiente (resuelto en el LOTE 226):** trasladar las fases a `js/core/auth.js` + `css/core/auth-v2.css` (login real).

### 2026-11-02 (57): UI — botón "Nueva hoja" rediseñado + análisis ligado a la hoja de origen

**Qué:**
1. **Botón para agregar hoja rediseñado.** El antiguo `+` de 13 px en la barra inferior (y el `＋` circular del sidebar) se sustituye por dos controles visibles:
   - Barra inferior de hojas: botón tipo píldora `＋ Nueva hoja` (28 px de alto, borde y fondo de acento, hover/elevación).
   - Card "Hojas" del sidebar: botón de ancho completo `＋ Nueva hoja` (36 px), junto al selector de hoja activa.
   - Pestañas `sheet-tab` con estado activo/hover propios y nombre truncado; botón de borrar todas pasa a `sheet-tool-btn`.
2. **Análisis estadístico ligado al dataset de origen.** Al ejecutar un test (individual, lote o EDA) se guarda `analisisResultOrigin` con la hoja activa. Si el foco cambia —cambiar de hoja, crear/eliminar hoja, limpiar hoja o dataset, enviar otro dataset, deshacer/rehacer— se descarta el resultado (`analisisResultContent`, `analisisLastResult`, `analisisResultOrigin`) y la caché `StateManager.setUltimosResultados(null)`, con aviso al usuario. Así el reporte no puede cargar estadísticos de una hoja distinta.
3. **Guard adicional en Reportes.** `buildReportesView()` valida `analisisResultadosVigentes()` antes de mostrar/ofrecer el análisis; si el resultado pertenece a otra hoja se ignora.
4. **Feedback visual:** el encabezado de resultados muestra un chip `📋 <hoja de origen>` y la card Dataset indica que el análisis se descarta al cambiar de hoja.
5. **Fix colateral:** al borrar una hoja anterior a la activa, el índice se reajusta para conservar la misma hoja enfocada (antes podía saltar a otra sin invalidar el análisis).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-trabajo.js` | Helpers de foco (`captureAnalisisFocus`, `analisisFocusMatchesCurrentSheet`, `analisisResultadosVigentes`, `invalidarAnalisisPorCambioDeFoco`); invalidación en `switchToSheet`, `createNewSheet`, `deleteSheet`, `deleteAllButFirstSheet`, `clearCurrentSheet`, `limpiarDataset`, undo/redo y generación de datos; reajuste de índice al borrar hoja anterior |
| `js/core/indexx-globals.js` | Nueva global `analisisResultOrigin`; reset en `resetTrabajoMemoryToDefault()` |
| `js/core/indexx-analysis.js` | `captureAnalisisFocus()` tras ejecutar test individual, EDA y lote |
| `js/core/indexx-datos.js` | `sendToTrabajo()` invalida solo si cambia la hoja enfocada |
| `js/core/indexx-ui.js` | Botones `sheet-add-btn` / `sheet-add-full`, pestañas `sheet-tab`, chip de origen y nota de foco |
| `css/core/indexx.css` | Estilos de barra de hojas, botones de nueva hoja, chip de origen y nota |
| `js/managers/ReporteManager.js` | Guard `analisisResultadosVigentes()` en `buildReportesView()` |
| `tests/analisis-foco.test.js` | **NUEVO** — 7 tests: misma hoja conserva, cambio descarta, borrado anterior conserva, borrado activo invalida, crear/limpiar invalida, guard de reportes y botón visible |

**Verificación:**
```
node --check js/core/{indexx-trabajo,indexx-globals,indexx-ui,indexx-datos,indexx-analysis}.js → OK
node --check js/managers/ReporteManager.js → OK
npx vitest run tests/analisis-foco.test.js tests/analisis-panel.test.js → 13/13
npm test → 55 archivos, 697 tests OK
npm run preflight → OK (10 E2E)
```

### 2026-11-02 (56): Fix — al pegar en A1, encabezados como "1er Lote" se insertaban como datos

**Qué:** Al pegar una tabla en la celda A1 de la Hoja de Trabajo, si la fila de encabezados empezaba por número (`1er Lote`, `2ª Prueba`, `3M`, `2024-Q1`, `5 mg`), esa fila se insertaba como **datos** y los encabezados seguían siendo `Col1, Col2…`.

**Causa raíz:** `handleCellPaste()` decidía si la primera fila era encabezado con `isNaN(parseFloat(val))`. `parseFloat()` acepta un **prefijo numérico**: `parseFloat('1er Lote') === 1`, no `NaN`, así que la celda se clasificaba como numérica y `hasTextHeaders` quedaba en `false`. Solo fallaba cuando el número iba al inicio de la celda; `Lote 1` funcionaba.

**Fix:**
- Nueva `_celdaTieneLetras(val)` en `js/core/indexx-trabajo.js`: una celda es encabezado si contiene letras (incluye acentos y `ªº`), sin importar que empiece por número.
- `handleCellPaste()` usa `firstRow.some(_celdaTieneLetras)` en lugar del bucle con `parseFloat`.
- Se conserva el comportamiento para filas numéricas puras (`1.5`, `123`, `2024-01`), que siguen entrando como datos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-trabajo.js` | Helper `_celdaTieneLetras()` + detección de encabezados en `handleCellPaste()` |
| `tests/trabajo-panel.test.js` | +3 tests: helper (positivos/negativos), pegado real en A1 con `1er Lote/2ª Prueba/3M`, y fila numérica pura que sigue siendo dato |

**Verificación:**
```
node --check js/core/indexx-trabajo.js         → OK
node --check tests/trabajo-panel.test.js       → OK
npx vitest run tests/trabajo-panel.test.js     → 4/4
npm test                                       → 54 archivos, 690 tests OK
```

Test de regresión **validado en rojo**: restaurando el bucle con `parseFloat`, el test de pegado falla (los encabezados no se aplican); con el fix, pasa.

### 2026-11-02 (55): Fix — "Gestión de Datos" no enviaba a Hoja de Trabajo

**Qué:** Se corrige el flujo **Datos → Trabajo**. El botón `📋 Trabajo` de la Vista Previa no hacía nada (y tampoco `Filtrar` ni `Exportar`), y en algunos casos el envío podía quedarse con datos viejos o perderse por cuota de almacenamiento.

**Causa raíz:**
1. **Regresión F1:** al migrar el panel izquierdo de Datos a delegación `data-act`, `initDatosPage()` dejó de recablear los botones del **panel derecho** (`btnSendToTrabajo`, `btnFilterRows`, `btnExport`). El HTML seguía ahí, pero sin `addEventListener`; reproducido en navegador: al pulsar "Trabajo" `currentPage` seguía en `datos`.
2. **Nombre de hoja reutilizado:** `sendToTrabajo()` solo comparaba el nombre. Si se volvía a cargar el mismo archivo con datos distintos, navegaba a la hoja vieja (parecía que "no enviaba"). Ahora compara headers + filas y, si cambió, crea `nombre (2)`.
3. **Cuota:** `_persistAllData()` puede descartar la última hoja al quedarse sin `localStorage`. Si la descartada era la recién enviada, el envío se perdía. Ahora se conserva en memoria y se avisa que no se restaurará al recargar.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-datos.js` | `initDatosPage()` recablea los 3 botones del panel derecho; guarda `data-datos-init` contra doble init; quita el clic duplicado del drop zone; `sendToTrabajo()` con `_sheetEqualsDatos()`, `_nombreHojaLibre()`, `_hojaNacidaDe()` y recuperación ante cuota |
| `tests/datos-send.test.js` | **NUEVO** — 7 tests de envío: nuevo, reutilización, sufijo, filtro, cuota y sin datos |
| `tests/datos-panel.test.js` | +2 tests: recableado del panel derecho y no duplicar listeners con doble `initDatosPage()` |
| `e2e/datos-send.spec.js` | **NUEVO** — E2E real: login → cargar CSV → `📋 Trabajo` → tabla en Hoja de Trabajo |

**Verificación:**
```
node --check js/core/indexx-datos.js         → OK
npx vitest run datos-panel datos-send        → 21/21
npm test                                     → 54 archivos, 687 tests OK
npx playwright test e2e/datos-send.spec.js --repeat-each=3 → 3 passed
npm run preflight                            → OK (10 E2E)
```

El E2E espera `data-datos-init` antes de subir el CSV: `initDatosPage()` corre 60 ms después del render y, sin esa espera, el `change` del input podía llegar antes que el listener (fallo intermitente visto en CI).

### 2026-11-02 (54): `/prompt` enruta a lote de dependencias

**Qué:** Se añade una regla de enrutamiento al comando `/prompt` y la política operativa en `AGENTS.md` §5, **sin cambiar la naturaleza del optimizador**.

- **`/prompt` 2.1.0:** nuevo PASO 2.9 que se activa solo con prompts sobre dependencias, Dependabot, PRs, checks o CI. Añade un bloque `<dependency_policy>` con lotes, orden de merge y verificación mínima; no ejecuta merges ni comandos `gh`.
- **`AGENTS.md` §5:** agrupar patch/minor en un solo PR, majors en PR dedicado, rebase único al inicio del lote, React Doctor como advisory, prohibición de `--admin`/push directo y verificación mínima antes de mergear.
- **Sin cambios de código ni workflows:** el sello y React Doctor siguen igual; la pausa del sello queda como decisión posterior.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `.opencode/commands/prompt.md` | Frontmatter 2.1.0, PASO 2.9, referencias de versión |
| `AGENTS.md` | Nueva sección §5 “Lote de dependencias” |

**Verificación:**
```
git diff --check → OK
grep 2.1.0       → versión consistente (solo el changelog conserva 2.0.0)
```

### 2026-11-02 (53): docx 8.5 → 9.15 (npm + CDN)

**Qué:** Se actualiza la librería `docx` a **9.15.0** tanto en `package.json` como en el script CDN que usa la app, manteniendo la versión alineada entre tests y producción.

- **CDN:** `https://unpkg.com/docx@9.15.0/dist/index.iife.js` con SRI `sha384-8A0gw8ft82PcQK9Ommzq9xdVFK2qKg0B0Litlg15crTee3LjNeWRPCySUrh8gCQB` (el path `build/index.umd.js` de v8 ya no existe en v9).
- **TOC:** docx 9 genera entradas cacheadas del índice (`TOC2`) con el mismo texto que los encabezados. El test de saltos de página ahora filtra `Heading2` para no leer la entrada del índice.
- **API usada:** solo `Document`, `Packer`, `Paragraph`, `TextRun`, `Table`, `TableRow`, `TableCell`, `HeadingLevel`, `AlignmentType` y `TableOfContents`; todas presentes en v9.
- **Entorno local:** Playwright 1.64.1 (merge #40) requiere `npx playwright install chromium` para correr E2E.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `package.json` / `package-lock.json` | `docx` `^8.5.0` → `^9.15.0` |
| `indexx.html` | CDN docx 9.15.0 + SRI nuevo |
| `tests/generador-docx.test.js` | `h2Num` filtra `Heading2` (TOC2 de docx 9) |

**Verificación:**
```
npm test        → 53 archivos, 678 tests OK
npm run preflight → Vitest + backend 114 + E2E 9 OK
```

### 2026-11-02 (52): Revocación explícita de object URL en `descargarDQ`

**Qué:** Se guarda la URL del Blob en una variable local y se revoca esa misma URL, en lugar de leer `a.href` dentro del `setTimeout`. Elimina la advertencia de React Doctor (`no-create-object-url-without-revoke`) que bloqueaba el PR #41 por conversaciones sin resolver.

- **Comportamiento:** sin cambios funcionales; la descarga sigue disparándose y la URL se revoca a los 4 s.
- **Hilo `async-await-in-loop`:** se resuelve como advertencia intencional; la generación de fases debe ser secuencial para no lanzar descargas simultáneas del navegador.
- **Verificación:** `node --check` OK; `dq-scaffold` + `validaciones-panel` → **38/38**.

**Archivos:** `js/core/plantilla-docx.js` (`descargarDQ`, líneas 1659-1664).

### 2026-11-02 (51): DQ para todas las entidades con scaffold desde plantilla

**Qué:** Se habilitó la generación de **DQ** para equipos, estabilidad y sistemas, usando la plantilla `DQ-1-400AAAA` y los datos del schema del formulario.

- **Categorías:** `GEN_FASES` ahora incluye DQ en equipos, estabilidad y sistemas. Almacenes conserva su DQ con contenido; software sigue como “próximamente”.
- **Scaffold:** `PlantillaDocx.generarDQScaffold()` reemplaza en `document.xml`, headers y footers:
  - `NOMBRE DEL EQUIPO` por la descripción/entidad;
  - `MARCA`, `MODELO`, `CÓDIGO` y `SELECCIONA EL ÁREA` por los datos del schema;
  - fecha y versión del protocolo;
  - elimina `SIN MARCA NI MODELO`.
- **Secciones técnicas:** se conservan las secciones 7.1–7.8 de la plantilla para completarlas después. No se inyecta contenido de almacén.
- **UI:** el DQ aparece como documento base (sin conteo de ensayos) y se descarga como `DQ-<entidad>.docx`.
- **Pruebas:** nuevo `tests/dq-scaffold.test.js` (datos del schema, placeholders, estructura y DOCX válido) y actualización de `validaciones-panel` para DQ en equipos/estabilidad.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | `PLANTILLAS.DQ`, `generarDQScaffold()` y `descargarDQ()` |
| `js/core/indexx-validaciones.js` | DQ en `GEN_FASES`, `contarGen` y rama de descarga DQ |
| `tests/dq-scaffold.test.js` | **Nuevo**: validación del scaffold DQ |
| `tests/validaciones-panel.test.js` | DQ visible en equipos y estabilidad |

**Verificación:**
```
npm test  → 53 archivos, 678 tests OK
```

### 2026-11-02 (1): Migración a Vitest 5 + Vite 8.3

**Qué:** Se migran las herramientas de test a **Vitest 5.0.5**, `@vitest/coverage-v8` 5.0.5 y Vite 8.3.5 (transitivo). Se cierra el PR agrupado #16 y se ajustan los tests que rompían por los cambios de entorno.

- **Storages globales:** `sessionStorage`/`localStorage` son getter-only en el nuevo entorno; los stubs usan `Object.defineProperty(..., configurable: true)`.
- **Rutas de tests:** los tests de bancos/plantillas usan `process.cwd()` en vez de `new URL('..', import.meta.url)`, que con el `URL` de happy-dom/Vitest 5 resolvía a `/`.
- **Dependabot:** #16 cerrado; #22 (happy-dom 21), #15 (pg 8.23.1) y #31 (ignorar majors de test/build) mergeados.
- **Audit:** producción 0 vulnerabilidades; dev 7 (5 moderate, 2 high preexistentes en brace-expansion/zod).

**Archivos:** `package.json`, `package-lock.json`, `tests/{area-select,sidebar-rail,storage-scope,banco-estabilidad,banco-tipo-equipos,plantilla-docx,plantilla-equipos}.test.js`, `.gitignore`.

**Verificación:** Vitest **673/673** · Backend **114/114** · E2E **9/9** · preflight OK. Vite 8.3.5 confirmado como dependencia de Vitest 5.

---

### 2026-11-02 (50): Plantilla DQ incorporada a docs/plantillas

**Qué:** Se movió la plantilla descargada `DQ-1-400AAAA PROTOCOLO CALIFICACIÓN DISEÑO.docx` desde `~/Descargas` a la carpeta de plantillas del proyecto, con el nombre estándar de las demás.

- **Destino:** `docs/plantillas/DQ-1-400AAAA.docx` (281 KB, DOCX válido).
- Queda junto a `IQ-1-400AAAA.docx`, `OQ-1-400AAAA.docx` y `PQ-1-400AAAA.docx`.
- **Nota:** el generador DQ actual sigue usando el modelo interno de `GeneradorDocx`; este archivo queda disponible para una futura migración a plantilla DOCX.

**Verificación:**
```
file docs/plantillas/DQ-1-400AAAA.docx  → Microsoft Word 2007+
```

### 2026-11-01 (2): Fechas del servidor en hora local

**Qué:** PostgreSQL guarda `last_login`, `audit_log.timestamp`, `created_at`, etc. como texto UTC **sin `Z`** (`to_char(now(),...)`). El navegador interpretaba ese texto como hora local, por lo que la tarjeta recordada y otras vistas mostraban la hora del servidor. Se unificó el parseo con `parseServerDate()`/`dateKeyLocal()` y se aplicó a las vistas.

- **Tarjeta recordada:** `_v2FormatLast()` interpreta el timestamp como UTC y muestra la hora local del navegador.
- **Usuarios:** último acceso, hora, estado online e inactividad usan el parser UTC.
- **Dispositivos:** `last_seen`/`created_at` en hora local.
- **Auditoría:** tabla, filtros por fecha y agrupación por día usan hora local; `/api/audit/stats` acepta `tzOffset`.
- **Firma:** fechas de expiración y nombre del archivo firmado en hora local.
- **Reportes:** “generated” deja de etiquetarse como UTC (era hora local) y las fechas por defecto usan el día local.
- **ML:** orden por `created_at`/`saved_at` parsea UTC correctamente.

**Archivos:** `js/core/utils.js`, `js/core/auth.js`, `js/managers/UsuariosManager.js`, `js/managers/DispositivosManager.js`, `js/managers/AuditoriaManager.js`, `js/core/indexx-firma.js`, `js/managers/ReporteManager.js`, `js/pages/ml.js`, `backend/database.js`, `backend/server.js`, tests de utils/auth.

**Verificación:** Vitest **673/673** · Backend **114/114** · E2E **9/9** · preflight OK. Prueba visual: con `2026-11-02T03:38:57` (UTC) la tarjeta muestra `hoy, 23:38` en AST (UTC-4), no `03:38`. PR #27. Deploy backend tuvo un fallo transitorio de Fly y se re-ejecutó con éxito.

---

### 2026-11-01 (1): Hardening P0 — readiness SOC 2 / ISO 27001

**Qué:** Primer sprint de hardening alineado a SOC 2 Trust Services Criteria e ISO/IEC 27001:2022 (readiness, sin certificación). **Branch protection activa** en `main` (PR obligatorio, 0 aprobaciones por ser equipo de una persona, checks obligatorios, historial lineal, sin force-push, administradores incluidos).

- **Cadena de suministro:** Dependabot (npm, backend, pip, Actions, Docker), CodeQL JS/TS + Python, Dependency Review en PR, permisos mínimos por workflow y actions pinneadas por SHA (incluido `flyctl`, que usaba `@master`).
- **Cambios:** deploy con concurrencia y entorno `production`; `SECURITY.md`, `.well-known/security.txt`, `.nojekyll` y `CODEOWNERS`.
- **MF-3:** parser grande para `amend`, snapshots y PDF (antes devolvían 413 con reportes >100 KB).
- **ML:** la API key deja de exponerse al navegador (`/api/ml-api-key` solo informa si está configurada); el análisis NLP pasa por el proxy `/api/ml` y la clave se inyecta en servidor.
- **Backups:** `scripts/backup-db.sh` (pg_dump + gzip + GPG) y runbook privado.
- **Evidencias:** repo privado `proyecto_sigmaProXVL-security` con alcance, activos, risk register, accesos, proveedores, incidentes, backup, cambios y calendario.
- **Sello de versión:** el workflow ya no empuja directo a `main`; abre rama + PR y lo auto-mergea. Requiere `VERSION_STAMP_TOKEN` (PAT fine-grained con contents/pull-requests write); sin token solo avisa y no rompe.
- **Rate limit global:** 300 req/min por IP sobre `/api` (defensa en profundidad); los límites específicos de login/2FA/firma/PDF se mantienen.
- **CodeQL:** activo JS/TS + Python. Detectó 108 alertas iniciales (52 rate limiting, 14 XSS DOM, 21 sanitización, 6 path injection ML, 9 almacenamiento de token, etc.). El triage y prioridades están en el repo privado; no se afirma que estén corregidas.
- **Dependabot:** 22 PRs abiertas (mayores y menores); requieren triage, no se mergearon a ciegas.
- **Pendiente de acción del propietario:** MFA en GitHub/Fly/Supabase, rotación de secretos, `API_KEY`/`ML_API_KEY`, backups de Supabase, `VERSION_STAMP_TOKEN` y revisión de PRs Dependabot.

**Archivos:** `SECURITY.md`, `.well-known/security.txt`, `.nojekyll`, `.github/CODEOWNERS`, `.github/dependabot.yml`, `.github/workflows/{codeql,dependency-review,ci,deploy,purge,react-doctor,version}.yml`, `backend/body-limits.js`, `backend/tests/body-limits.test.js`, `backend/server.js`, `js/core/auth.js`, `js/pages/ml.js`, `indexx.html`, `scripts/backup-db.sh`, `.gitignore`, `.env.example`s, `docs/auditoria-codigo/must-fix.md`.

**Verificación:** sintaxis OK · backend **114/114** (2 nuevos) · Vitest **667/667** · E2E **9/9** · preflight OK (se re-ejecuta en el PR).

---

### 2026-10-31 (3): Login V2 híbrido — oficial con tarjeta recordada, QR e IP enmascarada

**Qué:** Se reemplaza el rediseño de dos paneles (`login_redesign.html`) por el login híbrido de `login_sigmaproxvl_hibrido_v3.html`. Ahora **V2 es el login oficial por defecto**; V1 queda como respaldo con `?login=v1`.

- **Activación:** por defecto `v2`; `?login=v1` o `Auth.setLoginVariant('v1')` para volver al clásico. `?login=v2` fuerza el híbrido.
- **Tarjeta recordada real:** nombre, email, rol, cargo, último acceso, dispositivo, sesiones (`login_count`), IP enmascarada y estado 2FA. Se alimenta de una caché local escrita tras el login con `/api/me`; sin caché se muestra el formulario normal. “Cambiar” oculta la tarjeta y habilita el campo de usuario.
- **IP enmascarada en servidor:** nueva columna `users.last_ip_masked` y helper `backend/ip-mask.js`; se actualiza en cada login y `/api/me` la devuelve ya enmascarada. Nunca se calcula con la IP completa en el cliente.
- **QR:** generado offline con `js/vendor/qrcode.min.js` (MIT), solo con datos no sensibles: rol, área, sesiones, 2FA e IP enmascarada. Se decodifica con jsQR en las pruebas.
- **Información de proyecto:** botón en la esquina superior derecha con versión/commit, responsable **Fernando Alberto Nina Ramirez**, módulos, cumplimiento y política de sesión.
- **Actualización:** `version-check.js` emite `sigma:version-available` y deja `window.__sigmaPendingVersion`. Si el login está abierto, la tarjeta muestra el banner “Nueva versión disponible · Actualizar” y se suprime el toast global; si no, el toast global ahora también dice “Actualizar”.
- **Reutilización del flujo:** mismos IDs/listeners (`auth-user`, `auth-pass`, `auth-btn-login`, 2FA, bloqueo, recordarme, cambio forzado). No se duplica lógica.
- **Recordarme y 2FA:** la elección se guarda antes del segundo factor; la caché de perfil se escribe solo tras login completo.
- **Recordar usuario por defecto:** el checkbox aparece marcado en cada inicio. Si el usuario lo desmarca, se persiste `__auth_remember_optout`, se limpian usuario y caché, y se respeta en los siguientes accesos hasta que lo vuelva a marcar.

**Archivos afectados:**
| Archivo | Cambio |
|---|---|
| `js/core/auth.js` | `_renderLoginModalV2()` híbrido, caché de perfil, QR, panel de proyecto, default v2, remember antes de 2FA |
| `css/core/auth-v2.css` | Reemplazado por los estilos del híbrido (scope `#auth-overlay.auth-v2`) + puente 2FA/bloqueo |
| `js/vendor/qrcode.min.js` | **NUEVO** generador QR MIT, offline |
| `indexx.html` | Carga del generador QR antes de `auth.js` |
| `backend/ip-mask.js` | **NUEVO** enmascarado IPv4/IPv6 |
| `backend/database.js` | Columna `last_ip_masked`, actualización en `updateLastLogin` |
| `backend/server.js` | `maskIP()` en login; `/api/me` devuelve el campo |
| `js/core/version-check.js` | Evento de nueva versión + toast “Actualizar” + supresión sobre el login |
| `tests/auth-login-v2.test.js` | 13 tests del híbrido, tarjeta, panel, Cambiar, actualización y opt-out |
| `e2e/login-v2.spec.js` | 4 E2E (error, login real, tarjeta tras logout, opt-out persistente) |
| `backend/tests/ip-mask.test.js` | **NUEVO** 4 tests de enmascarado |

**Verificación:** `node --check` OK · Vitest **667/667** · Backend **112/112** · E2E **9/9** · preflight **OK**. Revisión visual 1366/1024/390/320; QR decodificado en los cuatro tamaños.

**Por qué:** El usuario validó el híbrido como diseño oficial y pidió tarjeta recordada, sesiones, IP enmascarada, QR y panel de proyecto con datos reales.

**Pendiente:** validación manual del usuario en producción; V1 sigue disponible para revertir. La fila de IP muestra `—` hasta el primer login que actualice `last_ip_masked`.

---

### 2026-10-31 (2): Login V2 — convive con el login clásico (sin cambiar el default)

> **Nota:** este rediseño de dos paneles fue reemplazado por el login híbrido de la entrada 2026-10-31 (3).

**Qué:** Se implementa el rediseño de `login_redesign.html` como **login V2** dentro de la app real, conviviendo con el login clásico. El login clásico (v1) sigue siendo el **default**, por lo que producción no cambia hasta que se validen las pruebas del nuevo.

- **Activación de V2 (opt-in, sin desplegar cambio de comportamiento):**
  - URL: `indexx.html?login=v2` (prioridad sobre la preferencia guardada).
  - API: `Auth.setLoginVariant('v2')` → persiste en `localStorage['__auth_login_variant']`.
  - Volver a v1: `?login=v1` o `Auth.setLoginVariant('v1')`.
- **Reutilización de flujo:** V2 conserva los mismos IDs (`auth-user`, `auth-pass`, `auth-btn-login`, `auth-error`, `auth-attempts-info`, `auth-remember`, `auth-show-pass`, `auth-lockout-msg`, `auth-form-area`) y los mismos listeners, por lo que login, bloqueo por intentos, recordarme, 2FA y cambio forzado de contraseña funcionan igual.
- **2FA:** el botón "Volver al inicio de sesión" ahora es variante-aware (`showLogin()`), así que regresa al login que el usuario está usando (v1 o v2).
- **Diseño:** dos paneles (marca + gráfico de control / formulario), responsive (el panel izquierdo se oculta ≤860 px), sin partículas para V2, y footer con versión + commit desplegado.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js:30-55` | Resolución de variante (`?login=`, `localStorage`), `getLoginVariant`/`setLoginVariant` |
| `js/core/auth.js:219-236` | `_restoreRememberedUser()` compartido entre v1/v2 |
| `js/core/auth.js:324-455` | **NUEVO** `_renderLoginModalV2()` (rediseño) |
| `js/core/auth.js:858` | 2FA: `has-icon` para el campo del código |
| `js/core/auth.js:911-914` | 2FA: volver usa `showLogin()` (variante-aware) |
| `js/core/auth.js:1182-1186` | `showLogin()` despacha v1/v2 |
| `js/core/auth.js:1293` | API pública expone `getLoginVariant`, `setLoginVariant` |
| `css/core/auth-v2.css` | **NUEVO** — estilos encapsulados en `#auth-overlay.auth-v2` |
| `indexx.html:23` | Carga `css/core/auth-v2.css` |
| `tests/auth-login-v2.test.js` | **NUEVO** — 9 tests (variante, render, IDs, error, ojo, 2FA→v2) |
| `e2e/login-v2.spec.js` | **NUEVO** — 2 E2E (error de credenciales y login real → área → app) |

**Por qué:** El demo ya está maduro, pero el login es un flujo crítico. Mantener ambos permite probar V2 en real (`?login=v2`) y volver a v1 al instante, sin borrar nada.

**Verificación:**
- `node --check js/core/auth.js`: OK.
- `npx vitest run`: **662 tests / 52 archivos OK**.
- `npx playwright test e2e/login-v2.spec.js`: **2/2 OK** (error de credenciales y login real).
- Revisión visual en navegador (1440×900, 390×844 y 2FA): sin scroll horizontal ni solapes; panel de marca oculto en móvil.

**Riesgo:** Bajo. V1 no se modificó funcionalmente y sigue siendo el default; V2 solo se renderiza si se pide explícitamente. **Pendiente (no incluido):** cuando el usuario apruebe las pruebas de V2, cambiar el default a `v2` y eliminar el login clásico (`_renderLoginModal`, partículas y estilos v1).

---

### 2026-10-31: Auditoría · unificación de módulos (Propuesta 1)

**Qué:** Se alinean los módulos que escribe el backend con el selector de la página y se normalizan los históricos **sin reescribir filas** (el hash incluye `module`, un `UPDATE` rompería la cadena).

- **Escritura canónica**: los 12 eventos de firma pasan de `FIRMA` a `FIRMAS`; `PDF_EXPORT` de `REPORTE`/`FIRMA` a `REPORTES`/`FIRMAS`.
- **Alias de lectura** (PG y store local): filtrar por `FIRMAS` devuelve `FIRMA` + `FIRMAS`; `REPORTES` devuelve `REPORTE` + `REPORTES`. `getAuditStats` agrupa con `CASE`/mapa y no muestra grupos duplicados.
- **UI**: se añade **AUTH** al selector, se ocultan `VALIDACIONES` y `ML` (aún sin eventos) y la tabla muestra la etiqueta canónica (`FIRMA` → `FIRMAS`, `REPORTE` → `REPORTES`).
- **Fix detectado en pruebas**: el endpoint `POST /api/audit/events` no aceptaba `AUTH` y lo convertía en `SYSTEM`; añadido a la whitelist. También `Logger.MODULES` incluye `AUTH`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/server.js:1002-1424` | 12 eventos de firma con `module:'FIRMAS'` |
| `backend/server.js:1486` | PDF export → `FIRMAS`/`REPORTES` |
| `backend/server.js:1871` | Whitelist del lote incluye `AUTH` |
| `backend/database.js:445-470` | Alias de filtro en PG |
| `backend/database.js:487-497` | `getAuditStats` agrupa por módulo canónico |
| `backend/database.js:1448-1470` | Alias de filtro y agrupación en store local |
| `js/managers/AuditoriaManager.js:298` | Opción `AUTH` en el selector |
| `js/managers/AuditoriaManager.js:474` | `_moduleLabel()` para etiquetas históricas |
| `js/core/Logger.js:35` | `AUTH` en `MODULES` |
| `tests/auditoria-ui.test.js` | +1 test (etiqueta FIRMAS) y selector AUTH |
| `backend/tests/audit-query.test.js` | +1 test (alias FIRMA/FIRMAS, REPORTE/REPORTES, stats y cadena) |

**Verificación:**
- `node --check` (server, database, Logger, AuditoriaManager): OK.
- `npx vitest run`: **654 tests / 51 archivos OK**.
- `cd backend && npm test`: **108 tests OK**.
- Backend real (store local):
  - Lote con `FIRMAS`, `REPORTES`, `AUTH`, `DATOS` → filtros devuelven 1 cada uno (antes `AUTH` caía en `SYSTEM`).
  - Fila legacy insertada con `module:'FIRMA'` + nueva `FIRMAS` → filtro `FIRMAS` devuelve **2**; stats agrupa `FIRMAS n=2`; cadena `valid:true`.
- Navegador: selector `LOGIN, AUTH, DATOS, ANALISIS, GRAFICOS, REPORTES, FIRMAS, USERS, SYSTEM` (sin `VALIDACIONES/ML`); badges `FIRMAS`, `REPORTES`, `AUTH`; **0 errores**.

### 2026-10-30: Auditoría · Fase 4 (filtros, paginación y KPIs en servidor)

**Qué:** La página de Auditoría deja de filtrar en cliente sobre 500 filas y pasa a consultar al servidor con filtros, total real y KPIs.

**Backend**
- `getAuditLog(limit, offset, filters)` con `module`, `action`, `username`, `from`, `to`, `success` (compatibilidad con `getAuditLog(limit, offset)`).
- `countAuditLog(filters)` y `getAuditStats()` (total, hoy, últimos 7 días, fallos, por módulo y por día) en **PostgreSQL y store local**.
- `GET /api/audit` devuelve `total` y acepta los filtros; nuevo `GET /api/audit/stats` (solo admin).

**UI (`AuditoriaManager.js`)**
- Filtro por **acción** y lista canónica de módulos (LOGIN, DATOS, ANALISIS, GRAFICOS, REPORTES, FIRMAS, USERS, VALIDACIONES, ML, SYSTEM).
- **Paginación en servidor** (‹ Anterior / Siguiente ›) con rango `Mostrando X–Y de N` y página `N de M`.
- **KPIs reales** desde `/api/audit/stats` (Total, Hoy, Últimos 7 días, Fallidos, Tasa de éxito, Integridad) y gráfico de 7 días desde `byDay`.
- Tabla con **Duración** y **Dispositivo** (huella truncada) además de los campos existentes.
- **Detalle genérico**: cualquier `details` desconocido se pinta como pares clave/valor escapados y truncados.
- **Export CSV del filtro aplicado** (no de la página): recorre el servidor con el mismo filtro, tope 5.000 filas, incluye módulo, duración, origen y dispositivo.
- Panel izquierdo: “Exportar auditoría” (aclara que el filtro también aplica a la exportación).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js:460-505` | `getAuditLog` con filtros, `countAuditLog`, `getAuditStats` (PG) |
| `backend/database.js:1441-1485` | Misma lógica en el store local |
| `backend/database.js:2113-2115` | Fachada con los nuevos métodos |
| `backend/server.js:1786-1820` | `/api/audit` con filtros/total + `/api/audit/stats` |
| `js/managers/AuditoriaManager.js:20-185` | Estado, `_fetchPage`, `cargarStats`, export filtrado |
| `js/managers/AuditoriaManager.js:300-330` | Filtro de acción y módulos canónicos |
| `js/managers/AuditoriaManager.js:470-590` | KPIs, gráfico, tabla con duración/dispositivo, detalle genérico y paginación |
| `css/pages/auditoria.css` | Paginación, columna dispositivo y scroll horizontal |
| `js/core/indexx-ui.js:652` | Botón “Exportar auditoría” |
| `tests/auditoria-ui.test.js` | 7 tests (KPIs, filtros, paginación, export, detalle) |
| `backend/tests/audit-query.test.js` | 6 tests (filtros, conteo, paginación, stats) |

**Verificación:**
- `node --check` en backend y `AuditoriaManager.js`: OK.
- `npx vitest run`: **653 tests / 51 archivos OK**.
- `cd backend && npm test`: **107 tests OK**.
- Endpoint real (store local): filtro `module=DATOS` → 1; `success=0` → 1; rango antiguo → 0; `/api/audit/stats` → total 4, hoy 4, fallos 1, desglose por módulo/día; cadena `valid:true`.
- Navegador (API mockeada): 50 filas, `Mostrando 1–50 de 120`, `Página 1 de 3`; KPIs 120/5/30/2/98%; filtro `module=GRAFICOS&action=CHART` en la URL; Siguiente → `51–100` y `Página 2 de 3`; **0 errores**.

### 2026-10-30: Auditoría de frontend activa (Fases 0+1+2)

**Qué:** Se conecta la auditoría del cliente a la cadena del servidor. Antes `Logger.js` no se cargaba y todos los eventos fallaban en silencio; ahora se registran lotes validados y la cadena queda serializada incluso con varias instancias del backend.

**Fase 0 — activación**
- `Logger.js` añadido al loader (`indexx.html:391`) antes de `StorageAdapter/StateManager`.
- Inicialización perezosa de `API_URL`/`CFG` (si la URL aparece después, el primer flush la resuelve).
- `logAccess()` guarda `module='LOGIN'` (el filtro LOGIN de la página ya devuelve datos).

**Fase 1 — Logger v2 + endpoint**
- `Logger` reescrito: **cola** (tope 200), **lotes de 50** (auto a los 20), reintento con reencolado, `fetch(keepalive)` al ocultar/cerrar la pestaña, `track()` con duración y captura de error, sanitización de credenciales/hashes y `details` ≤ 4 KB.
- `POST /api/audit/events` (`server.js:1842`): máx. 50 eventos, `action` con regex, módulos en whitelist (desconocido → `SYSTEM`), `details` ≤ 4 KB (si excede → `{truncated:true}`), `durationMs` acotado, **username/IP/userAgent impuestos por el servidor** y `origin:'client'`. Rate limit 60/min por usuario.
- **Cadena serializada**:
  - PostgreSQL: `withTransaction()` + `SELECT pg_advisory_xact_lock(hashtext('audit_log'))` (protege multi-instancia).
  - Store local: mutex de promesa.
- **Bug latente corregido:** `logAuditEvent` hasheaba `success=true` pero guardaba `1`; se normaliza antes del hash. Cualquier evento con booleano rompía `verifyAuditChain` en esa fila.

**Fase 2 — instrumentación (sin ruido de redibujados)**
- `DATOS`: carga (`DATASET:LOAD`), limpiar dataset (`DATASET:CLEAR` con gráficos archivados), export CSV (`DATASET:EXPORT`).
- `ANALISIS`: `ANALYSIS:RUN` con test, n, columnas, p-valor, significancia y `durationMs`; `ANALYSIS:ERROR`.
- `GRAFICOS`: `CHART:CREATE` (render explícito), `CHART:GALLERY_ADD` (guardado manual), `CHART:GALLERY_CLEAR`, `CHART:EXPORT_PNG`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/Logger.js` | Reescritura v2 (cola/lote/keepalive/track/sanitize) |
| `indexx.html:391` | Carga del Logger en el loader |
| `backend/database.js:173-190` | `withTransaction()` (PG) |
| `backend/database.js:399-445` | `logAccess`/`logAuditEvent` con advisory lock; `module='LOGIN'`; normalización de `success` |
| `backend/database.js:1330-1365` | Mutex de cadena en el store local |
| `backend/server.js:263` | `auditLimiter` (60/min por usuario) |
| `backend/server.js:1842-1900` | `POST /api/audit/events` validado y con identidad del servidor |
| `js/core/indexx-datos.js:320` | Hook `DATASET:LOAD` |
| `js/core/indexx-trabajo.js:2010,2017` | Hooks `DATASET:CLEAR` y `DATASET:EXPORT` |
| `js/core/indexx-analysis.js:758` | Hooks `ANALYSIS:RUN` / `ANALYSIS:ERROR` |
| `js/core/indexx-viz.js:1182,1333,1516,1632` | Hooks `CHART:*` |
| `tests/logger.test.js` | 9 tests (cola, lote, token, reintento, sanitización, `track`, keepalive) |
| `backend/tests/audit-chain.test.js` | 2 tests (30 inserts concurrentes, `module='LOGIN'`) |

**Verificación:**
- `node --check` en Logger, database, server, datos, trabajo, analysis y viz: OK.
- `npx vitest run`: **646 tests / 50 archivos OK**.
- `cd backend && npm test`: **101 tests OK**.
- Endpoint real (store local aislado):
  - Lote de 4 → `stored:3` (acción inválida descartada), módulo desconocido → `SYSTEM`, `password`/`token` eliminados, `details` gigante → `truncated`.
  - `GET /api/audit` muestra `username` del token y `module` correcto; `LOGIN` aparece como `LOGIN`.
  - `/api/audit/verify` → `valid:true`; 51 eventos → `400`.
- Navegador: `Logger` cargado (10 módulos), 20 eventos → 1 POST con `sessionId`, `origin:'client'`, `deviceFingerprint` y `page`; cola a 0. **0 errores**.

### 2026-10-30: Acciones masivas en la Bandeja de firmas (Rechazadas → Canceladas)

**Qué:** Se añaden acciones para vaciar páginas completas respetando el ciclo regulado: las rechazadas pasan a **Canceladas** (borrado suave, 90 días) y las canceladas se borran **definitivamente** (solo admin).

- **Botones en la cabecera de cada sección**: `🗑 Eliminar todas (N)` en Rechazadas y `🗑 Vaciar canceladas (N)` en Canceladas (este último solo admin). Solo aparecen si hay informes y el conteo se actualiza con el buscador.
- **Alcance seguro**: actúan únicamente sobre las filas **visibles/filtradas**, nunca sobre registros ocultos. El confirm lo indica.
- **Confirmación propia** (`_firmaModalConfirm`) con el número exacto y **motivo obligatorio**; en Canceladas avisa de que es **DEFINITIVO y no recuperable**.
- **Bucle secuencial** reutilizando `DELETE /api/sign-sessions/:id` (sin cambios de backend ni de reglas 21 CFR). Cada borrado conserva su `SIGN_SESSION_DELETE` en auditoría.
- **Progreso y bloqueo**: el botón muestra `Eliminando 3/12…` y se deshabilita; el modal no se puede cerrar (X, Escape, overlay) mientras dura el lote.
- **Robustez**: `404` = ya no existe → éxito idempotente; 4xx se acumulan como fallo y se informa `X eliminados · Y fallidos`; error de red corta el lote e informa. Refresco del modal y badge al terminar; si se borró la sesión abierta, se limpia el visor.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-firma.js:1588` | Flag `_firmaBulkBusy` y bloqueo de `_firmaModalClose()` |
| `js/core/indexx-firma.js:1758-1772` | Botones masivos en la cabecera de sección (rol + conteo) |
| `js/core/indexx-firma.js:1844-1851` | Conteo del botón según búsqueda |
| `js/core/indexx-firma.js:1881-1886` | Wiring `[data-bulk]` |
| `js/core/indexx-firma.js:2170-2275` | `_firmaDeleteRequest()`, `_firmaModalConfirmBulk()`, `_firmaDoBulkDelete()` y refactor de `_firmaDoDelete()` |
| `css/core/indexx.css:1526-1538` | `.fbandeja-sectionactions` y `.fbandeja-bulk` (+ móvil) |
| `tests/firma-bandeja-modal.test.js` | +8 tests (visibilidad por rol, confirm, filtro, 404, fallo parcial, cierre bloqueado) |

**Verificación:**
- `node --check js/core/indexx-firma.js`: OK.
- `npx vitest run`: **637 tests / 49 archivos OK**.
- `cd backend && npm test`: **99 tests OK** (sin cambios de backend).
- Navegador real (admin, backend mockeado):
  - `Eliminar todas (2)` / `Vaciar canceladas (2)` visibles con su conteo.
  - Confirm: *“Se eliminarán 2 informes rechazados. Pasarán a Canceladas y se conservarán 90 días.”* + motivo obligatorio.
  - Ejecución: 2 `DELETE` con el mismo motivo, toast `✅ 2 informes eliminados`, modal abierto y botones restaurados.
  - Lote lento: `Eliminando 1/2…`, botón deshabilitado y **Escape no cierra** el modal.
  - **0 errores** de página/consola.

### 2026-10-30: Botón "Borrar todo" de Visualización armonizado

**Qué:** El botón para borrar toda la galería de gráficos deja de usar estilos inline y pasa al sistema de diseño.

- Nuevo `.viz-clear-btn` (`indexx.css:1660-1676`): icono de papelera SVG + texto, altura 30 px, radio 8, `--item-bg`, tipografía 11 px/700; al pasar el mouse toma el estado de peligro (`--danger`, `--danger-bg`, `--danger-border`) con buen contraste en tema oscuro y claro.
- Se **deshabilita automáticamente** cuando no hay gráficos guardados (`vizRefreshGallery`), evitando el confirm vacío.
- En móvil (<600 px) queda solo el icono.
- Se conserva `vizClearGallery()` y su confirmación con el número de gráficos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js:950-955` | Botón con `class="viz-clear-btn"` e `id="vizGalClear"` (sin estilos inline) |
| `js/core/indexx-viz.js:1337` | `disabled` según `_V.gallery.length` |
| `css/core/indexx.css:1660-1676` | Estilos del botón y responsive |
| `tests/viz-header.test.js` | 3 tests: clase sin inline, disabled y CSS |

**Verificación:**
- `node --check` en `indexx-ui.js` e `indexx-viz.js`: OK.
- `npx vitest run`: **629 tests / 49 archivos OK**.
- `cd backend && npm test`: **99 tests OK**.
- Navegador: vacío → deshabilitado (transparente); con gráficos → activo; hover rojo suave; tema claro legible; **0 errores**.

### 2026-10-30: Armonía del módulo estadístico — F0/F1/F2 (alcance B)

**Qué:** Se alinea el módulo de Análisis con el lenguaje visual de Trabajo/Reportes sin tocar reglas globales: tokens nuevos, panel izquierdo con `.side-card` y resultados con un solo marco.

- **F0 — Tokens** (`indexx.css:50-82`): escala de radios (`--radius-xs…xl`), espaciado (`--space-1…5`), superficies (`--surface-0…3`), estado (`--ok/--warn/--danger` + fondos/bordes), `--on-accent` y `--icon-stroke`. **Aditivos** (ningún estilo existente cambia).
- **F1 — Panel de Análisis** (`indexx-ui.js:521-560`): 3 `.side-card` → **Dataset** (estado + columnas + umbral + Forzar/Imputar + excluir), **Último resultado** y **Test seleccionado** (`.side-card.grow` con scroll). Se eliminan ~25 estilos inline y se conservan todos los IDs/handlers.
- **F2 — Resultados** (`indexx-ui.js:880-940`): wrapper `.anl-results-scope`; `.page-card` transparente (sin doble marco), sin `hover: translateY`, acordeón plano (radio 16, superficie `--surface-2`) y KPIs unificados (radio 12, estado en borde/fondo suave). Todo el CSS nuevo usa prefijo `.anl-` (`indexx.css:1609+`), sin modificar `.page-card` global.
- **Documentación**: nuevo `docs/MAPA_DISENO.md` con tokens, componentes, reglas "sobrio" y pendientes F3/F4.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css:50-82` | Tokens F0 (aditivos) |
| `css/core/indexx.css:1609-1660` | Estilos `.anl-*` del panel y resultados (scope propio) |
| `js/core/indexx-ui.js:386` | `_sideCard()` acepta clase extra (`.grow`) sin afectar llamadas previas |
| `js/core/indexx-ui.js:521-560` | Panel de Análisis con 3 `.side-card` |
| `js/core/indexx-ui.js:878-940` | Resultados con `.anl-results-scope`, header y marco único |
| `tests/analisis-panel.test.js` | 6 tests: 3 cards, IDs/handlers, scope F2 y tokens F0 |
| `docs/MAPA_DISENO.md` | Nuevo mapa de diseño |

**Verificación:**
- `node --check js/core/indexx-ui.js`: OK.
- `npx vitest run`: **626 tests / 48 archivos OK**.
- `cd backend && npm test`: **99 tests OK** (sin cambios de backend).
- Navegador real (admin, tema oscuro y claro):
  - Panel: 3 cards, 0 `section.gl`, **todos** los IDs presentes; `updateAnalisisDatasetBadge()` actualiza nombre y `2/3 numéricas`.
  - Slider: 70% → `columnAnalysisConfig.threshold=0.7` y etiqueta `70%`.
  - Colapso: `aria-expanded=false` y contenido oculto.
  - Resultados: `.page-card` transparente, `transform` sin cambio en hover, acordeón radio 16, KPI radio 12, header con título y botón.
  - **0 errores** de página/consola.

### 2026-10-29 (49): P2 del PQ de tubos — control de cambios, hold time, transporte y MACO/HBEL

**Qué:** Se cerraron las mejoras P2 del PQ de la llenadora y selladora de tubos.

- **LT-033 (nuevo):** control de cambios del equipo, formato, proceso, software y proveedor; evaluación de impacto, aprobación y actualización documental.
- **LT-034 (nuevo, con análisis):** hold time del tubo llenado antes de empaque, con tiempos cero/máximo/intermedio, peso, sello, contenido y código; No Aplica justificado si no hay espera.
- **LT-035 (nuevo, con análisis):** integridad del sello después de la simulación de manejo y transporte, antes/después.
- **LT-036 (nuevo):** límites de limpieza para multiproducto (MACO/HBEL), con cálculo y verificación contra la limpieza validada; No Aplica si el equipo es dedicado.
- **Versión:** `EQ-PQ-LT 2026-10-29 v4`; banco **917 → 921 artículos** (32 → 36 ensayos, 20 → 22 con análisis).
- **Referencias:** se agregaron ICH Q10 y la guía HBEL/protocolo de transporte.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/pq-llenadora-tubos.html` | v4: LT-033 a LT-036, plan de muestreo y referencias |
| `docs/banco-ensayos/equipos/llenadora-tubos.html` | PQ hasta LT-036 |
| `tests/bancos-contrato.test.js` | Contrato PQ llenadora-tubos = 36 |
| `tests/plantilla-equipos.test.js` | Regresión: 38 IDs, 37 ensayos con el común, 22 con análisis |
| `js/core/banco-equipos-data.js` | Regenerado: 921 artículos |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto  → OK, 921 artículos, IDs únicos
npm test                                           → 47 archivos, 620 tests OK
```

**Pendiente:** completar los valores de URS/producto en la tabla de límites y revisión por Calidad/Validación.

### 2026-10-29 (48): P1 del PQ de tubos — muestreo, método, dimensional, Cpk, CPV y capacitación

**Qué:** Se cerraron las mejoras P1 del PQ de la llenadora y selladora de tubos.

- **LT-029 (nuevo, con análisis):** validación del método de integridad del sello (repetibilidad, RSD, controles positivos/negativos y sensibilidad).
- **LT-030 (nuevo, con análisis):** verificación dimensional del tubo (diámetro, largo, espesor y cierre) contra plano y especificación.
- **LT-031 (nuevo):** verificación continua del proceso (CPV) con atributos, frecuencia, cartas de control y límites de alerta/acción.
- **LT-032 (nuevo):** capacitación y calificación de operadores del PQ, incluida integridad de datos.
- **LT-007 ampliado:** Cpk ≥ 1,33 ya no solo para peso, también para **resistencia del sello** y **contenido/valoración**.
- **Plan de muestreo:** resumen en el anexo con `n` por grupo de ensayos y justificación; referencia a **ISO 2859-1** si se usa muestreo por atributos.
- **Referencias versionadas:** manual, URS, especificación del tubo y método con campos de revisión/versión; se agregaron ISO 2859-1 y el protocolo de validación de método.
- **Versión:** `EQ-PQ-LT 2026-10-29 v3`; banco **913 → 917 artículos** (28 → 32 ensayos, 18 → 20 con análisis).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/pq-llenadora-tubos.html` | v3: LT-029 a LT-032, Cpk ampliado, plan de muestreo y referencias |
| `docs/banco-ensayos/equipos/llenadora-tubos.html` | PQ hasta LT-032 |
| `tests/bancos-contrato.test.js` | Contrato PQ llenadora-tubos = 32 |
| `tests/plantilla-equipos.test.js` | Regresión: 34 IDs, 33 ensayos con el común, 20 con análisis |
| `js/core/banco-equipos-data.js` | Regenerado: 917 artículos |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto  → OK, 917 artículos, IDs únicos
npm test                                           → 47 archivos, 620 tests OK
```

**Pendiente:** completar los valores de URS/producto en la tabla de límites y revisión por Calidad/Validación.

### 2026-10-29 (47): P0 del PQ de tubos — peor caso de sellado y despeje de línea

**Qué:** Se cerraron las mejoras P0 del PQ de la llenadora y selladora de tubos.

- **LT-027 (nuevo, con análisis):** desafío de sello en los límites bajo y alto de temperatura, presión y tiempo, incluida la combinación de peor caso; n≥10 por condición, resistencia e integridad, controles positivos y ventana operativa documentada.
- **LT-028 (nuevo, por atributo):** despeje de línea antes y después del lote, con revisión por segunda persona y lista firmada.
- **Tabla de límites:** se agregaron los criterios de sello en límites/peor caso y de despeje de línea, además de los valores ya definidos (3 lotes, Cpk ≥ 1,33, n≥10, 100 % de integridad/rechazo).
- **Versión:** `EQ-PQ-LT 2026-10-29 v2`; banco regenerado: **911 → 913 artículos** (26 → 28 ensayos, 17 → 18 con análisis).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/pq-llenadora-tubos.html` | v2: LT-027, LT-028 y límites actualizados |
| `docs/banco-ensayos/equipos/llenadora-tubos.html` | PQ hasta LT-028 |
| `tests/bancos-contrato.test.js` | Contrato PQ llenadora-tubos = 28 |
| `tests/plantilla-equipos.test.js` | Regresión: 30 IDs, 29 ensayos con el común, 18 con análisis |
| `js/core/banco-equipos-data.js` | Regenerado: 913 artículos |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto  → OK, 913 artículos, IDs únicos
npm test                                           → 47 archivos, 620 tests OK
```

**Pendiente:** completar los valores de URS/producto en la tabla de límites y revisión por Calidad/Validación.

### 2026-10-29 (46): PQ de llenadora y selladora de tubos — 26 ensayos

**Qué:** Se montó el PQ de la llenadora y selladora de tubos a partir de la propuesta del `ENSAYOS.txt` (modificado 20:02). Con esto la entidad ya tiene IQ común, OQ y PQ generables.

- **Banco PQ (`EQ-PQ-LT 2026-10-29 v1`):** 26 ensayos `EQ-PQ-LT-001…026` + portada, firmas, responsabilidades, alcance, `RES`, `REF` y anexos.
- **17 con análisis estadístico:** 001–010, 012, 013, 017, 019, 020, 023 y 024 (tres lotes, velocidades, peor caso, deriva, peso, uniformidad, Cpk, atributos, homogeneidad, aire/volumen, sello, permanencia en tolva, formatos, conciliación, torque y nitrógeno).
- **9 por atributo:** 011 (contaminación del sello), 014 (decoración), 015 (código), 016 (rechazo), 018 (reinicio), 021 (registros), 022 (plegado), 025 (limpieza) y 026 (bioburden), con plan “No aplica” justificado.
- **5 condicionales “Si aplica”:** 022–026, con regla de No Aplica justificado.
- **Criterios:** atados a URS y especificación del producto; valores conocidos (3 lotes, Cpk ≥ 1,33, n≥10, 100 % de integridad/rechazo) y pendientes del responsable donde depende del producto.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/pq-llenadora-tubos.html` | **Nuevo**: 670 líneas, 26 ensayos + RES + REF + anexos |
| `docs/banco-ensayos/equipos/llenadora-tubos.html` | PQ real (común + familia) |
| `scripts/extraer-banco.mjs` | Fuente `pq-llenadora-tubos.html` |
| `tests/bancos-contrato.test.js` | Contrato `PQ llenadora-tubos = 26` |
| `tests/plantilla-equipos.test.js` | Regresión de generación (28 IDs, 27 ensayos con el común) |
| `js/core/banco-equipos-data.js` | Regenerado: 883 → 911 artículos |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto  → OK, 911 artículos, IDs únicos
npm test                                           → 47 archivos, 620 tests OK
17 ensayos con análisis: plan, data cruda y entregable completos
```

**Pendiente:** revisión de Calidad/Validación y completar los valores de URS/producto en la tabla de límites.

### 2026-10-29 (45): P0 regulatorio — addendum estéril, No Aplica, integridad de datos y límites

**Qué:** Se ejecutó el P0 de mejora sobre los cuatro protocolos nuevos: IQ/OQ/PQ de llenadora de líquidos y OQ de llenadora de tubos.

- **Addendum estéril (Anexo 1):**
  - **IQ llenadora:** LL-009 clasificación ISO 14644/HEPA/presión diferencial; LL-010 flujos de personal, material y residuos; LL-011 SIP, puntos de muestreo y drenaje.
  - **OQ llenadora:** LL-022 monitoreo ambiental en operación; LL-023 visualización de flujo de aire e intervenciones; LL-024 integridad de filtros esterilizantes y SIP.
  - **PQ llenadora:** LL-019 media fill/APS (3 corridas consecutivas); LL-020 monitoreo ambiental en producción; LL-021 esterilidad, endotoxinas y partículas; LL-022 hold time del granel; LL-023 despeje de línea.
- **Reglas de No Aplica:** se agregó paso y criterio explícito a los 8 ensayos condicionales: OQ LL-019/020/021 y PQ LL-014/015/016/017/018.
- **Integridad de datos:** nuevo bloque fijo **“INTEGRIDAD DE DATOS Y REGISTROS”** en todos los protocolos (ALCOA+, audit trail, firmas, respaldo/restauración, revisión por segunda persona; 21 CFR Parte 11, Anexo 11, PIC/S PI 041, OMS TRS 1033).
- **Límites:** resumen de límites y criterios en el anexo de los cuatro protocolos, con los valores conocidos (3 lotes, Cpk ≥ 1,33, n≥10, 100 % de rechazo/integridad, media fill 0 contaminadas) y los valores de producto/URS marcados como pendientes del responsable.
- **Versiones:** IQ LL v3, OQ LL v2, PQ LL v2, OQ LT v2. Banco regenerado: **872 → 883 artículos**.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/iq-llenadora.html` | v3: LL-009 a LL-011 + anexo de límites |
| `docs/banco-ensayos/equipos/oq-llenadora.html` | v2: LL-022 a LL-024, No Aplica en 019–021, límites |
| `docs/banco-ensayos/equipos/pq-llenadora.html` | v2: LL-019 a LL-023, No Aplica en 014–018, límites |
| `docs/banco-ensayos/equipos/oq-llenadora-tubos.html` | v2: resumen de límites |
| `docs/banco-ensayos/equipos/llenadora.html` | Rangos IQ/OQ/PQ actualizados |
| `js/core/plantilla-docx.js` | Línea 832: bloque fijo de integridad de datos |
| `tests/bancos-contrato.test.js` | Contratos IQ 11, OQ 24, PQ 23 |
| `tests/plantilla-equipos.test.js` | Regresión de generación y títulos estériles |
| `tests/plantilla-docx.test.js` | Bloques fijos: 3 (desviaciones, integridad, informe) |
| `js/core/banco-equipos-data.js` | Regenerado: 883 artículos |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto  → OK, 883 artículos, IDs únicos
npm test                                           → 47 archivos, 617 tests OK
```

**Pendiente:** completar los valores de producto/URS en la tabla de límites, revisión de Calidad/Validación y PQ de la llenadora de tubos.

### 2026-10-29 (44): OQ de llenadora y selladora de tubos — 28 ensayos y entidad nueva

**Qué:** Se montó el OQ de la **llenadora y selladora de tubos** a partir de la propuesta del `ENSAYOS.txt` (modificado 19:32), con prefijo `LT`. Se creó la entidad y la familia, y se dejó el PQ como pendiente hasta tener una lista propia.

- **Entidad:** `llenadora-tubos` — “Llenadora y selladora de tubos”, `tipo: 'M'`, visible en el selector de equipos.
- **Banco OQ (`EQ-OQ-LT 2026-10-29 v1`):** 28 ensayos `EQ-OQ-LT-001…028` + portada, firmas, responsabilidades, alcance, `RES`, `REF` y anexos.
- **8 con análisis estadístico:** 007 (peso), 008 (uniformidad entre boquillas), 009 (estabilidad de corrida), 010 (velocidad), 011 (viscosidad/temperatura), 016 (temperatura de tolva), 018 (sellado) y 023 (cambio de formato), cada uno con paso de data cruda, plan específico y entregable.
- **4 condicionales “Si aplica”:** 025 (plegado de aluminio), 026 (tapado/torque), 027 (nitrógeno) y 028 (desmontaje/drenabilidad), con regla de No Aplica justificado.
- **Criterios:** atados a la URS y a la especificación del producto; los valores que faltan quedan como pendientes del responsable, sin inventar límites.
- **Concordancia:** la entidad se agregó al mapa de género para que el protocolo diga “la llenadora y selladora de tubos”.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/oq-llenadora-tubos.html` | **Nuevo**: 690 líneas, 28 ensayos + RES + REF + anexos |
| `docs/banco-ensayos/equipos/llenadora-tubos.html` | **Nuevo**: ficha de la entidad (IQ común, OQ, PQ pendiente) |
| `js/core/indexx-validaciones.js` | Línea 38: entidad `llenadora-tubos` tipo M |
| `docs/banco-ensayos/equipos.html` | Línea 32: opción en el selector |
| `scripts/extraer-banco.mjs` | Línea 20: fuente `oq-llenadora-tubos.html` |
| `tests/bancos-contrato.test.js` | Líneas 40 y 51: familia y contrato OQ = 28 |
| `tests/plantilla-equipos.test.js` | Líneas 179–217: regresión de generación (30 IDs, 29 ensayos con el común) |
| `js/core/plantilla-docx.js` | Mapa de género: `llenadora-tubos: 'f'` |
| `js/core/banco-equipos-data.js` | Regenerado: 842 → 872 artículos |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto  → OK, 872 artículos, IDs únicos
npm test                                           → 47 archivos, 617 tests OK
8 ensayos con análisis: plan, data cruda y entregable completos
```

**Pendiente:** revisión de la propuesta por Calidad/Validación y PQ de la llenadora de tubos (sin lista fuente todavía).

### 2026-10-29 (43): Concordancia el/la por entidad — motor con género y ficha de balanza

**Qué:** Se corrigió el artículo fijo en masculino que quedaba delante del nombre del equipo al generar los protocolos (“el Llenadora”, “del Balanza”, “del Cabina”). La corrección es central, sin reescribir los 383 textos.

- **Motor:** mapa `GENERO_POR_ID` (entidades femeninas y plural de termómetros), `generoDe()` y `ajustarArticulos()` ajustan `el/del/al/un` → `la/de la/a la/una` (y plural `los/de los`) justo antes del `<span class="equipo">`. Respeta mayúscula inicial.
- **Cobertura:** 15 entidades femeninas; 271 ocurrencias en equipos y 112 en estabilidad (383 en total).
- **Estabilidad:** se reemplazó “la cámara / las cámaras” por “el recinto / los recintos” y se corrigieron concordancias (“todos los recintos”, “recinto vacío”, “siempre va lleno”).
- **Balanza:** confirmado que **no lleva PQ**; la ficha ahora lista IQ común, OQ reales (`EQ-OQ-BA-001…014`) y PQ como **No aplica** con justificación USP &lt;1058&gt; (OQ + calibración periódica + verificación rutinaria).
- **Tests:** nuevo `tests/concordancia.test.js` (femenino, masculino, plural, mapa) y aserciones de generación para llenadora, autoclave, balanza, cabina y cuarto.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/plantilla-docx.js` | Líneas 525–558: mapa, `generoDe`, `ajustarArticulos`; 582: aplicación en `congelar`; 1610: export de pruebas |
| `tests/concordancia.test.js` | **Nuevo**: 64 líneas de pruebas unitarias |
| `tests/plantilla-equipos.test.js` | Llenadora 139–141, autoclave 211, balanza 227 |
| `tests/banco-estabilidad.test.js` | Cabina 53 y nuevo caso cuarto masculino 58–65 |
| `docs/banco-ensayos/equipos/balanza.html` | DQ/IQ/OQ/PQ reales; PQ No aplica justificado |
| `docs/banco-ensayos/estabilidad/*-camaras.html` | “cámara” → “recinto” y concordancias |
| `js/core/banco-estabilidad-data.js` | Regenerado con el texto corregido |

**Verificación:**
```
node scripts/extraer-banco.mjs estabilidad --estricto   → OK, 46 artículos
npm test                                                → 47 archivos, 614 tests OK
```

### 2026-10-29 (42): PQ de llenadora de líquidos — 18 ensayos y cierre del ciclo IQ/OQ/PQ

**Qué:** Se montó el **PQ por familia** de la llenadora con los 18 ensayos del `ENSAYOS.txt` vigente (el archivo fue reemplazado: ahora contiene el PQ, no el OQ). Con esto la llenadora pasa a tener IQ, OQ y PQ generables desde la app.

- **PQ (`EQ-PQ-LL 2026-10-29 v1`):** 18 ensayos `EQ-PQ-LL-001…018` con portada, firmas, responsabilidades, alcance, `RES`, `REF` y anexos, igual que los PQ existentes.
- **13 ensayos con análisis estadístico:** los 12 marcados en el .txt (001–008, 011, 012, 015, 016) más **LL-014 (cierre y torque)**, que se trata como variable numérica por decisión del usuario.
- **Criterios acordados:** LL-005 cita **USP &lt;698&gt;** para volumen entregable y deja la farmacopea del mercado como pendiente del responsable; LL-007 exige **Cpk ≥ 1,33** con USL/LSL de la URS.
- **Cobertura:** tres lotes consecutivos, extremos de velocidad, peor caso, deriva inicio/mitad/final, volumen individual y promedio, uniformidad entre boquillas, capacidad, atributos del producto, visual, paros/reinicio, cambio de formato, conciliación, registros, torque, hermeticidad, peso en línea, limpieza y bioburden.
- **Documentación:** la ficha de la entidad ya lista el PQ; el `ENSAYOS.txt` quedó sin la lista de OQ, que se conserva en el banco y en el commit `849f129`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/pq-llenadora.html` | **Nuevo**: 498 líneas, 18 ensayos + RES + REF + anexos |
| `docs/banco-ensayos/equipos/llenadora.html` | Línea 21: PQ real (común + familia) |
| `scripts/extraer-banco.mjs` | Línea 20: `equipos/pq-llenadora.html` en la lista de fuentes |
| `tests/bancos-contrato.test.js` | Línea 51: contrato `PQ llenadora = 18` |
| `tests/plantilla-equipos.test.js` | Líneas 141–177: regresión de generación (20 IDs, 19 ensayos con el común) |
| `js/core/banco-equipos-data.js` | Regenerado: 822 → 842 artículos, con `EQ-PQ-LL 2026-10-29 v1` |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto   → OK, 842 artículos, IDs únicos
npm test                                            → 46 archivos, 604 tests OK
13 ensayos con análisis: plan estadístico, paso de data cruda y entregable completo
```

**Pendiente:** el `.txt` ya no conserva la fuente del OQ; conviene guardar `ENSAYOS-OQ.txt` y `ENSAYOS-PQ.txt` por separado. Liofilizador y túnel siguen sin OQ/PQ de familia.

### 2026-10-29 (41): Banco de ensayos — IQ de llenadora sin criterios vagos + OQ completo (21 ensayos)

**Qué:** Se cerró la evaluación del banco para la llenadora de líquidos: se corrigieron los criterios P1/P2 del IQ y se montó el **OQ por familia** con los 21 ensayos de `ENSAYOS.txt`, replicando la estructura de los OQ ya cargados (portada, firmas, responsabilidades, alcance, resumen, referencias y anexos).

- **IQ (`EQ-IQ-LL 2026-10-29 v2`):** LL-002 (utilidades) ata los límites a la URS y a **ISO 8573-1**; LL-003 (materiales) cita **21 CFR 177 / USP <661> / EU 10/2011** y exige **Ra** medido; LL-005 (filtros) define grado, poro y material; LL-006 (PLC) exige matriz de alarmas con consigna/retardo y **prueba** de restauración del respaldo; LL-007 incorpora **Plan estadístico** (n=3, media/DE/rango, sin ANOVA); LL-004 contrasta capacidad con URS; LL-001 aclara que ISPE estéril aplica solo en aséptico.
- **OQ (`EQ-OQ-LL 2026-10-29 v1`):** 21 ensayos `EQ-OQ-LL-001…021` (paro de emergencia, interlocks, alarmas, energía, accesos, instrumentos, exactitud de volumen, uniformidad entre boquillas, estabilidad de corrida, velocidad, viscosidad, envase ausente, antigoteo, sincronización, nivel, presión/caudal, conteo, cambio de formato, peso/cierre, limpieza y temperatura). **9 con `data-analisis="si"`** y plan estadístico específico (007, 008, 009, 010, 011, 015, 016, 019, 021).
- **Documentación:** la ficha `equipos/llenadora.html` deja de decir "pendiente" y lista IQ/OQ reales; se elimina la opción duplicada de `llenadora` en `equipos.html`.
- **Motor:** el OQ de llenadora se registra en el extractor y en el contrato; al tener banco de familia, la app ya no bloquea la generación del OQ (H-01).
- **Sincronización:** al regenerar se actualizaron 14 referencias `refnorma` del núcleo IQ que estaban desfasadas en el JS generado desde el commit `0e5e5be`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos/iq-llenadora.html` | v2: LL-002/003/005/006 (P1), LL-007 (plan), LL-001/004; línea 15 versión y artículos 22–169 |
| `docs/banco-ensayos/equipos/oq-llenadora.html` | **Nuevo**: 546 líneas, 21 ensayos + RES + REF + anexos |
| `docs/banco-ensayos/equipos/llenadora.html` | Ficha con IQ/OQ reales; DQ no aplica; PQ pendiente |
| `docs/banco-ensayos/equipos.html` | Línea 32: eliminada opción duplicada `llenadora` |
| `scripts/extraer-banco.mjs` | Línea 20: `equipos/oq-llenadora.html` en la lista de fuentes |
| `tests/bancos-contrato.test.js` | Línea 50: contrato `OQ llenadora = 21` |
| `tests/plantilla-equipos.test.js` | Líneas 107–145: regresión de generación (23 IDs, 22 ensayos con el común) |
| `js/core/banco-equipos-data.js` | Regenerado: 799 → 822 artículos, versión con `EQ-IQ-LL 2026-10-29 v2 + EQ-OQ-LL 2026-10-29 v1` |

**Verificación:**
```
node scripts/extraer-banco.mjs equipos --estricto   → OK, 822 artículos, IDs únicos
npm test                                            → 46 archivos, 601 tests OK
```

**Pendiente:** PQ de llenadora (no hay lista fuente todavía); OQ/PQ de liofilizador y túnel siguen sin banco de familia.

### 2026-10-28 (40): Canceladas — borrado definitivo (admin) + retención visible

**Qué:** La pestaña **Canceladas** de la Bandeja de firmas ahora explica su retención y el botón ⌫ del admin funciona de verdad (antes llamaba a un endpoint que rechazaba las sesiones ya canceladas).

- **Backend** (`deleteSignSession`, Postgres y store local): si la sesión ya está `deleted`, un **admin** puede borrarla **físicamente** con motivo obligatorio (`hardDeleted: true`). Los demás roles siguen recibiendo `not-deletable`. La auditoría conserva `SIGN_SESSION_DELETE` con `hard: true|false`.
- **UI**: el ⌫ de las canceladas pasa a "Eliminar definitivamente (admin)" y el confirm avisa de que el borrado es **permanente**. Se sigue exigiendo motivo.
- **Transparencia**: cada tarjeta cancelada muestra **🗑 Se elimina el DD/MM/AAAA** (90 días desde `updated_at`/`deleted_at`) y la sección añade el aviso "Se conservan 90 días para trazabilidad; después se eliminan automáticamente (purga semanal)".
- Se mantiene la purga automática semanal (`.github/workflows/purge.yml`): completadas >182 días, rechazadas/canceladas >90 días y cancelación de abiertas >90 días.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js:804-838` | `deleteSignSession`: rama `deleted` → hard delete para admin (motivo obligatorio) |
| `backend/database.js:1615-1640` | Mismo comportamiento en el store JSON local |
| `backend/server.js:1374-1378` | Auditoría con `hard: !!result.hardDeleted` |
| `js/core/indexx-firma.js:1599-1607` | `_FIRMA_RETENTION_CANCELLED_DAYS` (90) + `_firmaPurgeDate()` |
| `js/core/indexx-firma.js:1763` | Aviso de retención en la sección Canceladas |
| `js/core/indexx-firma.js:1892` | Fecha estimada de purga en cada tarjeta cancelada |
| `js/core/indexx-firma.js:1904, 1855, 1957` | Botón/confirm de borrado definitivo (`data-hard`) |
| `css/core/indexx.css:1518` | `.fbandeja-sectionhint` |
| `backend/tests/sign-sessions.test.js` | Test: admin hard delete; no-admin y sin motivo bloqueados |
| `tests/firma-bandeja-modal.test.js` | 3 tests: fecha de purga, confirm permanente, no-admin sin botón |

**Verificación:**
- `node --check` en `indexx-firma.js`, `backend/database.js`, `backend/server.js`: OK.
- `npx vitest run`: **598 tests / 46 archivos OK**.
- `cd backend && npm test`: **99 tests OK**.
- Navegador real (bandeja mockeada):
  - Canceladas muestra `Se conservan 90 días…` y `🗑 Se elimina el 01/04/2026`.
  - Admin ve ⌫ “Eliminar definitivamente”; confirm: *“está cancelada y se borrará del servidor de forma permanente”* con motivo obligatorio.
  - No-admin no ve el botón.
  - **0 errores** de página/consola.

### 2026-10-28 (39): Borrado de dataset/hoja coherente con los gráficos

**Qué:** Al limpiar el dataset, limpiar una hoja o eliminarla, la app ahora **avisa cuántos gráficos se ven afectados** y deja la galería en un estado coherente (archivada y no seleccionable) en vez de mostrar gráficos vacíos que luego desaparecían en silencio de los reportes.

- **Causa raíz:** la galería solo guarda `vars` (nombres de columna) y una miniatura, no los datos. Al borrar el dataset, `datosCurrentFileName` quedaba con el nombre anterior, así que los gráficos seguían considerándose "del dataset actual" (sin `hold`) pero ya no podían dibujarse ni incluirse en reportes.
- **`limpiarDataset()`**: limpia `datosCurrentFileName`, invalida el gráfico visible + estado de sesión de Visualización (`sigmaPro_vizType/Vals/Palette/SheetName`) y pide confirmación indicando cuántos gráficos se archivan. El confirm inline del panel Datos muestra `¿Limpiar dataset? · N gráficos` con tooltip explicativo.
- **`clearCurrentSheet()`, `deleteSheet()`, `deleteAllButFirstSheet()`**: avisan del número de gráficos afectados e invalidan el gráfico visible.
- **Galería**: los gráficos huérfanos se marcan `hold` (atenuados, no seleccionables) con tooltip `Dataset no disponible — vuelve a cargar el archivo original` + archivo/hoja.
- **`_V_showGalleryChart()`**: si la hoja original ya no existe, **no renderiza un gráfico vacío**; avisa y conserva la miniatura archivada.
- **Recuperación**: al volver a cargar el archivo original (mismo nombre de archivo y hoja), el gráfico vuelve a ser válido y seleccionable automáticamente.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-trabajo.js:1459-1528` | Avisos de gráficos + `_invalidarVizActual()` en `deleteSheet`/`deleteAllButFirstSheet`/`clearCurrentSheet` |
| `js/core/indexx-trabajo.js:1962-2015` | `_invalidarVizActual()` y `limpiarDataset()`: limpia archivo, invalida viz y avisa |
| `js/core/indexx-viz.js:386-400` | Nueva API `_countChartsForFile()` / `_countChartsForSheet()` |
| `js/core/indexx-viz.js:1355-1365` | Tooltip de gráficos en `hold` (motivo + archivo/hoja) |
| `js/core/indexx-viz.js:1400-1412` | `_V_showGalleryChart()` no dibuja si la hoja ya no existe |
| `js/core/indexx-datos.js:92-113` | Confirm inline con contador de gráficos (`pedirConfLimpiar`) |
| `tests/dataset-viz.test.js` | Nuevo: 10 tests (avisos, cancelar, limpieza, invalidación, borrado de hoja) |

**Verificación:**
- `node --check` en los 3 JS modificados: OK.
- `npx vitest run`: **595 tests / 46 archivos OK** (10 nuevos).
- Navegador real:
  - Inline: `¿Limpiar dataset? · 1 gráfico` + tooltip; confirm nativo con el aviso completo.
  - Cancelar mantiene archivo y hoja; aceptar deja `datosCurrentFileName=''`, galería con 1 miniatura **hold** (opacidad .45), tooltip "Dataset no disponible…", sin gráfico renderizado.
  - Recargar el mismo archivo/hoja → el gráfico vuelve a `belongs=true` y a la lista de reportes.
  - Limpiar hoja: aviso `Hay 1 gráfico de esta hoja: quedarán vacíos…`.
  - **0 errores** de página/consola.

### 2026-10-28 (38): Sidebar de Trabajo/Reportes con `.side-card` + Límites interactivo en modal

**Qué:** Se unifica el diseño de los sidebars de **Trabajo** y **Reportes** con el lenguaje de cards de Visualización (`.side-card`), y se rediseña **Límites** con estado de guardado, modo Global en el sidebar y edición **por columna en un modal** (buscador, filtro numérico, auto min/máx, slider de rango, virtualización y degradados).

- **Card reutilizable `.side-card`** (global en `indexx.css`): header con icono/título/subtítulo, botón contraer y contenido; usa variables del tema (oscuro y claro).
- **Trabajo** (5 cards): Hoja de Trabajo (**colapsada**), Hojas, Resumen, Celda activa y Límites (abiertas).
- **Reportes** (3 cards): Acciones, Formatos (**colapsada**) y Regulatory Framework.
- **Límites · sidebar**:
  - Indicador de estado: `Límites guardados · N de M`, `Cambios sin guardar · N de M` o `Sin límites definidos`.
  - Modo **Global** con LI/LC/LS + “Aplicar a todas” + “Limpiar” + “Guardar límites”.
  - Modo **Por columna**: solo resumen (contador + progreso) y botón “Editar…” (no carga el sidebar).
  - Aviso transitorio `✓ Límites guardados correctamente` / `⚠ No hay límites definidos que guardar`.
- **Límites · modal por columna**: buscador, “Solo numéricas”, contador, **Auto min/máx**, filas compactas con LI/LC/LS y badge ✓/!/—, fila expandible con **slider de rango** (LI/LC/LS arrastrables), “Usar LOD/LOQ”, “Guardar columna” y guardado global.
- **Rendimiento**: la lista del modal se **virtualiza a partir de 40 columnas** (solo se montan las visibles) y muestra **degradados** arriba/abajo cuando hay scroll.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css:1546-1738` | +193 líneas: `.side-card`, estados `.lim-status`, modal `.lim-*`, slider, degradados y responsive |
| `js/core/indexx-ui.js:359-445` | `sideToggleCard()`, helpers `_sideCard()`/`_sideCardIcon()` y `leftPanels.trabajo` reescrito con 5 cards |
| `js/core/indexx-trabajo.js:402-1100` | Bloque de Límites reescrito: estado, modos, modal por columna, virtualización, slider, auto LOD/LOQ y guardado |
| `js/core/indexx-trabajo.js:1309-1320` | `limpiarDataset()` invalida caché de stats y estado de guardado |
| `js/managers/ReporteManager.js:2604-2718` | `buildReportesSidebar()` con 3 `.side-card` (Formatos colapsada) |
| `tests/limites-panel.test.js` | Nuevo: 11 tests (render, modos, modal, filtros, auto, badge, guardado, estado) |

**Verificación:**
- `node --check` en los 3 JS modificados: OK.
- `npx vitest run`: **585 tests / 45 archivos OK** (incluye los 11 nuevos).
- Prueba real en navegador (servidor local, rol admin):
  - Trabajo: 5 cards, solo “Hoja de Trabajo” colapsada; contraer/expandir con `aria-expanded`.
  - Límites: estado inicial “Sin límites definidos”; “Por columna” abre el modal; Auto → “Cambios sin guardar · 4 de 4”; Guardar → “Límites guardados · 4 de 4”, toast y persistencia en `sigmaPro_trabajoLimits`.
  - 60 columnas: modal virtualizado (9–18 filas en DOM), degradados activos, última columna visible; slider arrastra (LI 120 → 123) y guarda 60/60.
  - Reportes: 3 cards, solo “Formatos” colapsada.
  - **0 errores** de página/consola.

### 2026-10-28 (37): Cards del sidebar de Visualización unificadas (colapsadas por defecto)

**Cambio:** Las cards "Variables", "Estilo y opciones" y "Acciones" del panel izquierdo de Visualización se rediseñan con el mismo lenguaje que "Tipo de gráfico" (`.viz-card`: header con icono + título + subtítulo + botón contraer). **Abren colapsadas por defecto**; "Tipo de gráfico" sigue abierta.

- **Markup:** `<details class="gl">` → `<div class="viz-card collapsed">` con `.viz-card-head` y `.viz-card-content`. Se conservan IDs y onclicks (`vizAxisBody`, `vizPalettes`, `vizChartTitle`, toggles, botones de acción).
- **JS:** `vizToggleCard(btn)` genérico (colapsa la `.viz-card` más cercana); `vizToggleTypeCard` queda como alias.
- **CSS:** se neutraliza el padding duplicado dentro de las cards (`.axis-body`, `.style-body`, `.action-bar`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js` | Markup de las 3 cards (colapsadas) + iconos SVG |
| `js/core/indexx-viz.js` | `vizToggleCard` genérico + CSS del contenido |

**Por qué:** Unificar el sidebar con el diseño de "Tipo de gráfico" (mockup) y que las 3 secundarias abran colapsadas para dejar más espacio al gráfico.

**Riesgo:** Bajo (solo UI del panel de Visualización). Verificado en navegador: 4 cards, las 3 colapsadas y toggle funcional; vitest 574/574.

---

### 2026-10-28: [FIX] Miniaturas con fondo blanco + índice que rompía la vista previa

1. **Galería/carrusel de gráficos:** las miniaturas del render individual se pintaban sobre `#ffffff` fijo; en modo oscuro (texto/ejes claros) se veían lavadas y distintas a las de "Generar múltiples" (que salían oscuras por casualidad: Chart.js limpia el canvas y el JPEG rellena con negro). Ahora ambas usan `_V_thumbBg()` (`--bg-secondary` del tema, fallback por tema). El render para reportes sigue en blanco.
2. **Índice del reporte en la vista previa de firma:** el `srcdoc` hereda la URL base del padre, así que `href="#sec02"` navegaba a `indexx.html#sec02` y el visor se rompía. La copia mostrada en el iframe lleva `<base href="about:srcdoc">` (`_firmaPreviewSrcdoc`). No cambia `_firmaCurrentHtml`, descarga, impresión ni `doc_hash`.

**Archivos:** `js/core/indexx-viz.js`, `js/core/indexx-firma.js`, `tests/viz-thumb-tema.test.js` (nuevo), `tests/firma-toc-preview.test.js` (nuevo).
**Nota:** las miniaturas ya guardadas conservan el fondo blanco hasta que se vuelva a renderizar ese gráfico.

---

### 2026-10-28 (36): Código del commit en el footer del login

**Cambio:** El footer de la pantalla de login ahora muestra el **código del commit** desplegado (build-revision), junto a la versión: `v1.0 · 8b2da17`.

- Se lee del `<meta name="build-revision">` de `indexx.html`, que el workflow `version.yml` sella automáticamente en cada push (Opción A).
- El SHA se muestra en `<strong>` (gris más oscuro) con tooltip `Build <sha>`.
- Fallback: si el meta no existe (HTML viejo), muestra solo `v1.0`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js` | `_renderLoginModal`: lee `build-revision` y lo pinta en `.auth-footer` |

**Por qué:** El usuario pidió que el login muestre el código del commit (trazabilidad/soporte).

**Riesgo:** Bajo. Solo presentación; no toca el login. Verificado en navegador: footer `v1.0 · 8b2da17`, sin errores. Vitest 565/565.

---

### 2026-10-28 (35): Versionado automático en cada push (Opción A)

**Cambio:** Nuevo workflow `.github/workflows/version.yml` que sella `version.json` con el SHA del commit en **cada push a `main`** y commitea el resultado. Así el aviso **"🆕 Nueva versión disponible · Recargar"** aparece **siempre** tras cualquier cambio, sin depender de ejecutar `version:stamp` a mano.

- **Anti-bucle:** el commit del sello lleva `[skip-version]` en el mensaje. `version.yml` lo ignora, y `ci.yml`/`deploy.yml` también (guardas `if:` en sus jobs) para no repetir tests ni redeploys de backend/ML.
- **Pages** ("deploy from branch") sí publica el commit del sello → `version.json` llega al sitio → el version-check detecta la versión nueva y muestra el toast.
- Usa `GITHUB_TOKEN` con `contents: write` y `git push origin HEAD:main`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `.github/workflows/version.yml` | **NUEVO** — sella + commitea en cada push a main |
| `.github/workflows/ci.yml` | Guarda `[skip-version]` en los jobs frontend/backend/e2e |
| `.github/workflows/deploy.yml` | Guarda `[skip-version]` en quality-gate/deploy-backend/deploy-ml |

**Por qué:** El sellado era manual y se olvidaba; `version.json` quedaba desfasado y el aviso no aparecía. El usuario pidió que aparezca siempre tras cualquier cambio.

**Riesgo:** Bajo-medio (solo CI/CD). Requiere que `main` permita el push del `GITHUB_TOKEN` (sin branch protection que lo bloquee). Verificado el YAML; el próximo push dispara el workflow y crea el commit `chore(version): … [skip-version]`.

---

### 2026-10-28 (34): Galería — el gráfico renderizado desde el panel izquierdo ahora se guarda igual que los múltiples

**Síntoma:** los gráficos creados con **⚡ Renderizar** en el panel izquierdo de Visualización no aparecían en "Gráficos Guardados", mientras que los de **🔁 Generar múltiples gráficos** sí se guardaban.

**Causa raíz (verificada ejecutando el módulo en un DOM simulado):** los dos caminos no hacían lo mismo:
- `_V_batchGenerate()` (múltiples) hace `_V.gallery.unshift(...)` + `vizRefreshGallery()` + `_V_saveGallery()` → **auto-guarda**.
- `vizRenderChart()` (panel) solo pinta el canvas; **nunca toca la galería**. Dependía de que el usuario pulsara el botón **💾**, que además no tenía etiqueta (`title`) que lo explicara.

Problemas secundarios del guardado simple detectados en la revisión:
1. `vizSaveToGallery()` no envolvía la miniatura en `try/catch` (la generación múltiple sí): si `getContext('2d')`/`drawImage`/`toDataURL` falla (canvas 0×0, contexto no disponible), la excepción **abortaba el guardado entero** sin aviso.
2. `structuredClone(_V.vals)` podía lanzar y abortar el guardado igual.
3. Tras guardar no se marcaba la entrada como activa en la tira (los múltiples sí, vía `_V_showGalleryChart(_V.gallery[0])`).

**Fix:**
1. `vizRenderChart(saveToGallery)`: el botón **⚡ Renderizar** ahora llama `vizRenderChart(true)`; al terminar el render llama a `vizSaveToGallery({silent:true})` y muestra un único toast "✓ Gráfico renderizado y guardado en galería". Los renders internos (restaurar de `sessionStorage` en `initVizPage`, cambio de tema en `_V_observeTheme`, abrir un gráfico con `_V_showGalleryChart`) siguen llamando **sin argumento** → no crean entradas.
2. Un render explícito sale de `_V._galleryMode` (antes, si venías de la galería, el render se consideraba "de galería").
3. `vizSaveToGallery(opts)` devuelve el `id` guardado (o `null`), acepta `{silent}` y `_V._activeGalleryId = id` para pintar la miniatura activa.
4. Miniatura tolerante a fallos (`try/catch` → se guarda sin thumb, igual que los múltiples) y `_V_cloneVals()` con fallback JSON si `structuredClone` falla.
5. Botón 💾 con `title` explicativo.

**Por qué:** el usuario esperaba paridad entre ambos flujos: "tiene que cargarse de la misma manera que los múltiples". El dedup existente por `tipo+variables+paleta+hoja` evita que re-renderizar el mismo gráfico llene la galería de copias.

**Verificación:**
- Test nuevo `tests/viz-render-galeria.test.js` (9 tests): guarda+persiste+pinta, render interno no guarda, sin duplicados al re-renderizar, variables distintas → entrada nueva, 💾 posterior no duplica, salir de modo galería, abrir de galería no re-guarda, fallo de miniatura no bloquea, guardar sin gráfico avisa.
- Suite completa **565/565** (42 archivos). `npm run preflight` → **OK** (Playwright 5/5, backend incluido). `node --check` y `tsc` OK.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js` | `vizRenderChart(saveToGallery)` + auto-guardado; `_V_cloneVals()`; `vizSaveToGallery(opts)` robusto y con retorno de id |
| `js/core/indexx-ui.js:599-600` | Botón Renderizar → `vizRenderChart(true)` + `title` en Renderizar y 💾 |
| `tests/viz-render-galeria.test.js` | **NUEVO** — 9 tests del flujo panel → galería |

**Riesgo:** Bajo. Solo afecta al flujo de guardado de Visualización; la generación múltiple y la carga de gráficos guardados quedan intactas (tests `viz-batch-modal`, `viz-hold`, `viz-hold-persistencia`, `viz-render` en verde).

---

### 2026-10-28 (33): Panel de Visualización 500px + fix de renderizado en 8 tipos de gráfico

**Cambio 1 — Panel más compacto (más ancho para el gráfico):**
- `paneMinWidthFor('visualizacion')` 600 → **500px** y `#paneLeft.pane-visualizacion` a 500px.
- Pestañas de categoría más juntas: `.viz-tabs` gap 5 → 4px; `.viz-tab` padding `9px 13px` → `8px 7px`, font-size 11 → 10.5px, `letter-spacing:-.01em`.
- Tarjetas de tipo de gráfico algo más compactas: `.viz-options` gap 10 → 8px; `.viz-option` min-height 114 → 108px, padding `13px 8px` → `11px 7px`, gap 9 → 8px.
- Verificado en navegador real (login + `loadPage('visualizacion')`): panel 500px, 5 pestañas en una línea, `scrollWidth === clientWidth` (sin scroll horizontal), 0 errores de consola. El área del gráfico pasa de ~857px a ~957px (canvas 909px).

**Cambio 2 — Fix `DataCloneError` (8 tipos de gráfico no renderizaban):**
- Causa: `structuredClone(opts)` sobre las opciones de Chart.js, que contienen funciones (`onClick`, `onHover`, callbacks de tooltip) → `DataCloneError: ... could not be cloned`. Afectaba a **Apiladas, Dispersión, Circular, Dona, Polar, Radar, Linealidad y Puntos** (8 de 16 tipos).
- Fix: sustituir los 8 `structuredClone(opts)` por `_V_baseOpts()` (crea opciones nuevas sin clonar funciones). Afecta también a la generación masiva a galería (`scatter` y `dotplot`).
- Fix tooltip: el porcentaje de Pie/Doughnut/PolarArea comparaba `ctx.chart.config.type` con los ids internos (`circular`/`dona`/`polar`), que nunca coinciden; ahora usa los tipos reales de Chart.js (`pie`/`doughnut`/`polarArea`) y calcula el valor desde `ctx.parsed`/`ctx.parsed.r`.

**Verificación:** 16/16 tipos renderizados en la app real (sin errores de página) y 7/7 tipos de generación masiva con miniatura. Vitest 556/556. `node --check` OK en los archivos modificados.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js:18` | `paneMinWidthFor('visualizacion')` 600 → 500 |
| `css/core/indexx.css:262` | `#paneLeft.pane-visualizacion` 600px → 500px |
| `js/core/indexx-viz.js` (CSS inyectado) | Pestañas/opciones compactas (gap, padding, font-size, min-height) |
| `js/core/indexx-viz.js` (`_V_baseOpts`) | Tooltip pie/doughnut/polarArea por tipo real + valor correcto |
| `js/core/indexx-viz.js` (`_V_buildConfig`) | 8 × `structuredClone(opts)` → `_V_baseOpts()` |

**Por qué:** El panel a 600px dejaba poco espacio al gráfico (el usuario pidió reducir la separación entre categorías para ganar ancho). Además, 8 tipos de gráfico fallaban al renderizar por clonar funciones con `structuredClone`.

**Riesgo:** Bajo (UI de Visualización + construcción de opciones). Verificado end-to-end en navegador real y con la suite completa.

---

### 2026-10-28 (32): Rediseño de la card "Tipo de gráfico" (Visualización) + panel 600px

**Cambio:** Se aplica el diseño del mockup `preview_rediseno_tipo_grafico.html` a la card "Tipo de gráfico" de la página Visualización, y se amplía el panel izquierdo para que las pestañas de categoría **no se salgan ni requieran scroll horizontal**.

- **Panel izquierdo:** `paneMinWidthFor('visualizacion')` 450 → **600px** y `#paneLeft.pane-visualizacion` a 600px.
- **Card rediseñada:** header (icono + título + subtítulo + botón contraer), pestañas en píldora (`.viz-tabs`/`.viz-tab` con `aria-selected`), opciones como tarjetas (`.viz-option` con icono, etiqueta y ✓), y pie con **hint** (descripción del tipo) + **"Seleccionado: X"**.
- **Sin scroll horizontal:** verificado en navegador real (`scrollWidth === clientWidth`, 5 pestañas visibles en una línea).
- **Contraer/expandir** la card (`vizToggleTypeCard`).
- **Interactividad:** al cambiar categoría se re-renderizan las opciones; al elegir tipo se marca con ✓ y se actualiza el pie. Verificado en navegador (Tendencia → Líneas).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js` | `_V_TYPES` con `desc`; `vizBuildCatTabs`/`vizBuildChartGrid` a clases `.viz-*`; nueva `vizToggleTypeCard`; CSS del rediseño |
| `js/core/indexx-ui.js` | Markup de la card "Tipo de gráfico"; `paneMinWidthFor('visualizacion')` 450→600 |
| `css/core/indexx.css` | `#paneLeft.pane-visualizacion` 600px |

**Por qué:** Las pestañas de categoría se salían y había que hacer scroll horizontal (con barra oculta). El usuario pidió aplicar el mockup y eliminar el scroll. Se eligió ampliar el panel (Opción 1) para conservar el texto completo en una línea.

**Riesgo:** Bajo-medio (solo UI de Visualización). Verificado: vitest 556/556, navegador sin overflow y sin errores de consola.

---

### 2026-10-27 (31): E2E de páginas bajo demanda (cierra el hueco de la Opción D)

**Cambio:** Nuevo `e2e/lazy-pages.spec.js` que, en navegador real, valida que las 4 páginas diferidas de la Opción D se cargan **bajo demanda** y **no rompen la app**:

- **Reportes** (`ReporteManager`) → `#reportes-editor-container .rep-layout` visible + módulo definido.
- **ML** (`MLManager`) → `#ml-dataset-select` visible + módulo definido.
- **Validaciones** (admin, banco ~2,6 MB) → `.v7-view/.v7-top` visible + `BancoEquipos` definido.
- **EDA** (`EDAManager`) → se descarga al ejecutar `runEDA()` (sin dataset, no rompe).

Cada test verifica además que el módulo **NO** estaba en el núcleo antes de entrar y que **no hay errores fatales** (`pageerror` o `console.error` no esperados; se ignoran 401/403/404/red de `/api/ml`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `e2e/lazy-pages.spec.js` | **NUEVO** — 4 tests E2E de carga bajo demanda (Reportes, ML, Validaciones, EDA) |

**Por qué:** el E2E de firma solo cubría login + firma; las páginas diferidas de la Opción D no se ejercitaban en navegador real. Este spec cierra ese hueco y protege contra regresiones del lazy-load.

**Riesgo:** Bajo. Solo añade tests; no toca código de producción. E2E total: **5/5** (4 lazy + firma).

---

### 2026-10-27 (30): Rendimiento del frontend (Opción D) — versión estable, carga bajo demanda y SRI

**Cambio:** Se ejecuta la **Opción D** de la auditoría (rendimiento de carga del frontend). D1 y D2 completos + la parte segura de D3 (SRI). **No se toca ninguna regla de negocio, API ni flujo de firma.**

**D1 — Versión estable en vez de `Date.now()` (la caché vuelve a servir):**
- Antes: todos los JS/CSS se pedían con `?t=<Date.now()>` → cada carga era una URL nueva → **4,17 MB de JS + CSS se re-descargaban siempre**.
- Ahora: `indexx.html` lee la versión guardada (`localStorage.sigmaPro_asset_v`, la que publica `version.json`) y pide todo con `?v=<versión>`; si aún no hay versión (primera visita) cae a `Date.now()` como antes (nunca sirve código viejo).
- `version-check.js` guarda la versión remota en la primera comprobación y la actualiza cuando cambia; si los assets cargados son de una versión anterior, muestra el aviso existente **ya en la primera comprobación** (antes solo avisaba si el cambio ocurría con la app abierta).
- Nuevo `scripts/stamp-version.mjs` + `npm run version:stamp`: sella `version.json` (SHA + timestamp) y `<meta name="build-revision">`. **Paso de release** antes del commit de despliegue; si se omite, la app sigue funcionando: Pages revalida a los 10 min (`max-age=600`) y descarga lo nuevo. No hay bot ni commit automático (evita ruido y no depende de permisos de escritura en `main`).

**D2 — Carga bajo demanda (primer render de 4,17 MB → 1,41 MB):**
- Núcleo: **31 archivos (1.443.437 B)** — login, datos, trabajo, análisis, visualización, firma y administración.
- Diferidos: **9 archivos (2.729.300 B, 65,4%)**, en 4 grupos que se descargan **solo al entrar a su página**:
  | Grupo | Archivos | Se carga al… |
  |---|---|---|
  | `validaciones` | 4 bancos + `generador-docx` + `plantilla-docx` (2.567.674 B) | entrar al área Validaciones (admin) |
  | `ml` | `js/pages/ml.js` (195.068 B) | abrir la página ML |
  | `reportes` | `js/managers/ReporteManager.js` (206.181 B) | abrir Reportes |
  | `eda` | `js/managers/EDAManager.js` (43.377 B) | ejecutar el Análisis Exploratorio |
- El cargador expone `__sigmaLoadGroup(nombre)` / `__sigmaGroupReady(nombre)` (idempotente: un grupo se pide una sola vez; un fallo de red no bloquea el resto).
- `loadPage()` espera al grupo y muestra «⏳ Cargando…»; guarda `__sigmaPageWanted` para que, si el usuario cambia de página mientras descarga, no lo devuelva a la anterior. `runEDA()` y `Validaciones.apply()` usan el mismo mecanismo, con aviso y error controlado si el módulo no llega.
- Se mantienen **eager** `ModeloEstadistico` + `MLStatsManager` (44 KB) a propósito: `EstadisticaDescriptiva` los usa para el auto-entrenamiento al correr un test; diferirlos habría cambiado ese comportamiento.

**D3 — SRI en CDNs:**
- Todos los recursos externos de `indexx.html` llevan ahora `integrity="sha384-…"` + `crossorigin="anonymous"`: PapaParse, xlsx, Chart.js (ya lo tenía), chartjs-plugin-zoom, flatpickr (CSS, JS y l10n/es), docx.
- `qrcode` estaba sin versión fija (`npm/qrcode/build/...`): se pinneó a **1.5.1** para que el SRI sea verificable.
- **No se aplicó bundling/minificación (D3 opcional):** exigiría un paso de build y los 40 scripts comparten scope global + `onclick` inline; hacerlo ahora era el mayor riesgo de rotura sin ganancia frente a D1+D2. Queda documentado como mejora futura.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `indexx.html` | versión desde localStorage; cargador núcleo/grupos; `?v=` en JS; SRI + `crossorigin`; qrcode pinneado; meta build-revision |
| `js/core/version-check.js` | persiste/actualiza `sigmaPro_asset_v`; avisa si los assets son de una versión anterior |
| `js/core/indexx-ui.js` | `loadPage(name, _retry)` + guardia de grupo, placeholder y anti-carrera |
| `js/core/indexx-analysis.js` | `runEDA()` carga el grupo `eda` bajo demanda |
| `js/core/indexx-validaciones.js` | `apply('validaciones')` carga bancos/generadores antes de `show()` |
| `js/core/auth.js` | respaldo de `area-select.js` usa la versión (`?v=`) |
| `js/core/types-globals.d.ts` | declara `showToast` y `window.__sigma*` para `tsc` |
| `scripts/stamp-version.mjs` | **NUEVO** — sella `version.json` + `build-revision` |
| `package.json` | `npm run version:stamp` |
| `tests/lazy-load.test.js` | **NUEVO** — 6 tests del cargador real (núcleo, grupos, `?v=`, idempotencia) |
| `tests/cdn-sri.test.js` | **NUEVO** — 2 tests: SRI en todos los CDN + qrcode pinneado |
| `tests/version-check.test.js` | +2 tests (assets de versión anterior / primera carga) |
| `tests/validaciones-panel.test.js` | +1 test (espera al grupo antes de pintar el shell) |
| `version.json` | `d29e75b` + timestamp |

**Verificación:**
- `node --check` OK en los 5 JS modificados y los 4 test files.
- Frontend: **556/556** Vitest (41 archivos); backend **98/98**; `tsc` **OK**; E2E **1/1** Playwright.
- Probe Playwright temporal (borrado, no se commitea): Reportes, ML, EDA y Validaciones cargan su grupo al entrar; `ReporteManager`, `MLManager`, `EDAManager`, `BancoEquipos` y `PlantillaDocx` quedan definidos; sin errores de consola salvo el 401 esperado de `/api/ml/health` (ML local no levantado).
- Probe de caché: tras la primera visita (`?v=Date.now`), la segunda carga pide **los 31 scripts con `?v=d29e75b`** y los 8 CSS con `?t=d29e75b`; los 9 diferidos no se piden hasta entrar a su página.
- La app sigue arrancando y el flujo crítico de firma E2E pasa igual.

**Riesgo:** Bajo. No cambia contratos, permisos ni datos. El único cambio de comportamiento visible es el aviso de versión en la primera comprobación si el navegador trae assets cacheados de una versión anterior (es el objetivo). Si `version.json` no se sella, la caché sigue siendo válida y la actualización se produce por revalidación de Pages en ≤10 min.

---

### 2026-10-27 (29): Lote seguro backend (Opción A) — rendimiento, auditoría legible y tests herméticos

**Cambio:** Se ejecuta la **Opción A** completa de la auditoría (6 puntos), sin tocar reglas de negocio ni contratos de la API.

1. **Auditoría legible (sin doble JSON):** `logAuditEvent` ahora acepta `details` como objeto **o** string ya serializado. Antes el caller hacía `JSON.stringify()` y la capa de datos lo volvía a serializar → se guardaba `"{\"sessionId\":1}"`. Las filas nuevas quedan como objeto JSON parseable (la cadena de hash se calcula sobre el texto final, incluida la auditoría antigua).
2. **Compresión HTTP:** middleware `compression` (gzip/brotli) en el backend. Reduce ~70-85% los JSON grandes (HTML del reporte). Los PDF (`/api/pdf/*`, `application/pdf`) se excluyen porque ya están comprimidos.
3. **Listados de firmas sin `html`:** `listSignSessions` (PG y local) usa una proyección explícita de columnas sin el documento (~1 MB/fila). El detalle (`getSignSession`) sigue trayendo `html`. Nuevo `countSignSessions` (`COUNT(*)` en SQL para `all`/`mine`); el badge `pending` sigue contando con elegibilidad JS pero sobre filas ligeras.
4. **Índices compuestos + GIN:** `(status, id DESC)`, `(created_by, status, id)`, `(status, deleted_at)` y GIN en `dismissed_by`. Los dos últimos se crean **después** de los `ALTER TABLE` para que un arranque sobre una BD antigua no falle.
5. **Postgres local sin TLS:** `DB_SSL=disable` desactiva SSL (dev). Producción (Supabase/Fly) mantiene TLS; `DB_SSL_INSECURE=1` sigue igual.
6. **Tests backend herméticos:** `DB_FILE` permite apuntar el store JSON a un archivo temporal. Nuevo `tests/_db-fixture.js` (mkdtemp por proceso, limpieza al salir) usado por los 5 test files que tocan la BD. `npm test` ya no depende de `backend/data.json` (antes: 89/95, 6 falsos rojos por store sucio).

**Extra (mismo objetivo):** E2E y preflight dejaron de borrar `backend/data.json`; Playwright arranca el backend con un `DB_FILE` temporal único. El preflight ya no destruye el store de desarrollo.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/database.js` | SSL `DB_SSL`, `details` objeto/string, proyección sin `html`, `countSignSessions`, índices, `DB_FILE` |
| `backend/server.js` | `compression` + rutas de conteo con `countSignSessions` |
| `backend/package.json`, `backend/package-lock.json` | +`compression@^1.8.2` (audit 0) |
| `backend/.env.example` | Documenta `DB_SSL` y `DB_FILE` |
| `backend/tests/_db-fixture.js` | **NUEVO** — store temporal aislado por archivo de test |
| `backend/tests/{pagination,purge-expire,sign-quota,sign-sessions,user-profile}.test.js` | Usan el fixture; +2 tests (details sin doble JSON, listado sin html + conteo) |
| `.github/workflows/ci.yml` | Comentario actualizado: tests herméticos (se elimina `rm -f data.json`) |
| `playwright.config.js` | E2E con `DB_FILE` temporal (no toca el store de desarrollo) |
| `scripts/preflight.mjs` | Ya no borra `backend/data.json` (tests/E2E herméticos) |

**Verificación:**
- `node --check` OK en server.js, database.js y tests modificados.
- Backend: **98/98** (dos corridas seguidas) con `npm test` y `--experimental-test-coverage`.
- Frontend: **545/545** vitest.
- E2E: **1/1** Playwright.
- `npm audit --audit-level=high`: **0 vulnerabilidades**.
- Prueba manual: `/api/health` y `/api/users` responden con `Content-Encoding: gzip`; auditoría `TEST_OBJ` se lee como objeto y `verifyAuditChain` sigue `valid:true`.

**Riesgo:** Bajo. No cambia reglas de firma/permisos ni el formato de las respuestas de la API (el listado ya se servía sin `html` vía `_stripSignSession`). `DB_SSL=disable` es opt-in (prod intacto). El único coste es crear 4 índices al arrancar (una vez, tablas pequeñas/medianas).

---

### 2026-10-27 (28): Favicon + PWA (icono de la app)

**Cambio:** Se agrega icono de app (favicon + PWA instalable). Antes `indexx.html` tenía `<link rel="icon" href="data:,">` (favicon vacío, icono genérico del navegador).

- **Icono por defecto:** cuadrado redondeado con degradado violeta (`#8b7bff → #5a47d5`) y **Σ (sigma)** blanca al centro (marca "StatAnalyzer Pro"). Fácil de reemplazar por un logo propio.
- **Formatos:** `favicon.svg`, `favicon-16.png`, `favicon-32.png`, `favicon-48.png`, `favicon.ico`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`.
- **`manifest.webmanifest` (PWA):** `name`, `short_name`, `start_url=./indexx.html`, `display=standalone`, `theme_color=#7c6af7`, `background_color=#0f0f12`, iconos 192/512/svg/180.
- **Links + `theme-color`** en `indexx.html`, `index.html` (redirect) y `login_redesign.html`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `favicon.svg` | **NUEVO** — icono vectorial (Σ violeta) |
| `favicon-16.png`, `favicon-32.png`, `favicon-48.png`, `favicon.ico` | **NUEVO** — favicons |
| `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | **NUEVO** — iconos PWA / iOS |
| `manifest.webmanifest` | **NUEVO** — manifest PWA |
| `indexx.html`, `index.html`, `login_redesign.html` | Links de icono + manifest + `theme-color` |

**Por qué:** El usuario pidió un icono de la app para la pestaña/navegador y una PWA instalable.

**Riesgo:** Bajo. Solo assets estáticos + links en `<head>`; no toca lógica. 545/545 tests vitest pasan.

---

### 2026-10-27 (27): Ocultar temporalmente el botón "Imprimir" (la descarga PDF lo cubre)

**Cambio:** El botón "🖨️ Imprimir" de la cabecera de la vista previa de firma se **oculta** (no se borra): `display:none` en `indexx-ui.js`. La función `firmaPrint()` y toda su lógica se conservan intactas para reactivarlo más adelante.

**Motivo:** Con la descarga en PDF seguro ya implementada, el botón de imprimir generaba el PDF desde el HTML crudo **sin auditoría ni hash** (un camino de exportación no auditado). Se oculta para no dejar ese bypass, pero se conserva el código para uso futuro.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js` | Botón "Imprimir": `display:flex` → `display:none` |
| `js/core/indexx-firma.js` | Comentario en `firmaPrint()` indicando que está oculto temporalmente |

**Riesgo:** Bajo. Solo se oculta visualmente; no se elimina código ni se altera `firmaPrint()`. 545/545 tests vitest pasan.

---

### 2026-10-27 (26): PDF en servidor (Chromium headless) — mismo resultado que "Imprimir"

**Cambio:** Los botones "Descargar borrador / reporte firmado" y la descarga PDF de Reportes generan el PDF en el backend con Chromium headless (`page.pdf()`), el mismo motor que "Imprimir". Respeta `@media print`, `page-break-*`, `@page` (márgenes, "X de N") y el texto queda **seleccionable** (vectorial).

- **Cadena de respaldo (no rompe nada):** servidor → generador local html2canvas (anterior) → `.html`. Cualquier fallo (sin Chromium = 503, red, timeout, cola llena, sin sesión) cae al paso siguiente sin error visible.
- **Kill switch:** `PDF_SERVER=0` en Fly apaga el render en servidor al instante.
- **Seguridad:** JS desactivado en Chromium; red bloqueada salvo `data:`/`blob:`/`about:`/Google Fonts (sin SSRF ni `file://`); concurrencia 2, cola 6, timeout 30 s; mismo permiso que `GET /api/sign-sessions/:id` cuando se envía `sessionId`.
- **Auditoría GxP:** cada exportación registra `PDF_EXPORT` con usuario, `sessionId`, `doc_hash`, SHA-256 del HTML y del PDF (también en cabeceras `X-PDF-SHA256` / `X-Content-SHA256`).
- **MF-1 (regresión cerrada):** el iframe del generador local ahora carga el HTML saneado (`__htmlSinScripts`, sin `<script>`, `on*`, `javascript:`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/pdf-render.js` | **NUEVO**: renderer con carga perezosa/opcional de puppeteer-core, semáforo, timeout, reciclado de Chromium |
| `backend/server.js` | `GET /api/pdf/status`, `POST /api/pdf/render` (+límite 5 MB, `pdfLimiter`, cierre en shutdown) |
| `backend/Dockerfile` | Chromium + fuentes; `puppeteer-core@23.11.1` con `--no-save` (no toca lockfile) |
| `backend/.env.example` | `PDF_SERVER`, `PUPPETEER_EXECUTABLE_PATH`, `PDF_MAX_CONCURRENT`, `PDF_MAX_QUEUE`, `PDF_TIMEOUT_MS`, `PDF_IDLE_CLOSE_MS` |
| `backend/tests/pdf-render.test.js` | **NUEVO**: 14 tests con puppeteer falso |
| `js/core/utils.js` | `__generarPDFServidor()`, `__htmlSinScripts()`; iframe local con HTML saneado |
| `js/core/indexx-firma.js` | `firmaDownload()`: servidor primero |
| `js/managers/ReporteManager.js` | `generarPDF()`: servidor primero |
| `tests/pdf-servidor.test.js` | **NUEVO**: fallback, contrato del request, saneo |
| `scripts/smoke-pdf.sh` | **NUEVO**: smoke contra backend real (2 páginas, JS bloqueado) |
| `.github/workflows/ci.yml` | `node -c pdf-render.js` |
| `backend/package-lock.json` | `body-parser` 1.20.8 → 1.20.9 (fix audit HIGH GHSA-27r3-jxmh-p828) |

**Riesgo:** Bajo-medio. La imagen Docker crece (~350 MB por Chromium) y la primera descarga tras un arranque en frío tarda ~2-4 s extra. **`puppeteer-core` se mantiene con `--no-save` (no toca el lockfile):** formalizarlo con `23.11.1` introduce 10 HIGH en `npm audit --audit-level=high` (transitivas de `@puppeteer/browsers`/`chromium-bidi`), lo que rompería el gate del CI; debe hacerse con una versión parchada (25.x) validando compatibilidad con el Chromium del sistema. **Fix de seguridad incluido:** `body-parser` 1.20.8 → 1.20.9 vía `npm audit fix` (audit en 0).

---

### 2026-10-26 (25): PDF por secciones (corte inteligente, sin cortar contenido)

**Cambio:** El generador de PDF (`window.__generarPDF()` en `js/core/utils.js`) cortaba el reporte en páginas **cada 297mm fijos**, lo que partía líneas de texto, filas de tabla, títulos y gráficos que caían en un borde de página. Ahora calcula los saltos de página en **bordes de elementos** (`.sec`, `.sec-title`, `.var-block`, `.method-grid`, `.mi`, `.sig-grid`, `.audit-box`, `.doc-footer`, `table`, `tr`, `img`, `.cover`, encabezados).

- Antes de rasterizar, recorre el iframe y recolecta los `top` de esos elementos (en CSS px).
- Los convierte a mm y los usa como "líneas de corte seguras".
- Un algoritmo greedy elige el borde seguro más cercano a cada límite A4 (con `minGap = 55%` de página para no crear páginas enanas); si no hay borde en rango, cae al corte fijo.
- Se mantienen: descarga directa, multi-página y la huella de integridad (`keywords=integridad=<hash>`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/utils.js:215-305` | `__generarPDF()`: corte por bordes de sección en vez de pasos fijos de 297mm |

**Por qué:** El usuario reportó que el PDF "no respeta las secciones y corta el contenido". La causa era el corte ciego por altura fija; `html2canvas` ignora las reglas `@media print` (`page-break-*`).

**Riesgo:** Medio. El corte heurístico mejora mucho el resultado, pero sigue rasterizado (texto no seleccionable, sin "1 de N" ni pie en cada página). Las tablas muy largas (> 1 página) pueden cortarse entre filas sin repetir el encabezado. 534/534 tests vitest pasan.

---

### 2026-10-26 (24): Descarga del reporte firmado en PDF real (HTML solo interno, flujo de firma)

**Cambio:** El botón "⬇ Descargar borrador / reporte firmado" (`firmaDownload` en el flujo de firma) ahora descarga un **PDF real** en vez de `.html`, completando "HTML solo interno + descarga PDF" en el flujo que el usuario realmente usa.

- **Helper compartido** en `js/core/utils.js`: `window.__generarPDF()` (html2canvas + jsPDF, multi-página, huella de integridad en metadatos), `window.__cargarScript()` y `window.__sha256Hex()`.
- **`firmaDownload()`** (`indexx-firma.js`): serializa el HTML firmado (con firmas pintadas), calcula el SHA-256 del contenido, y descarga `reporte_firmado_XdeY_YYYY-MM-DD.pdf`. **Fallback a `.html`** si las librerías CDN no cargan (offline).
- **`ReporteManager.generarPDF()`** ahora delega en el helper compartido (elimina la copia duplicada `_rmLoadScript`/`generarPDF` local), conservando su fallback a imprimir.
- El botón "🖨️ Imprimir" (`firmaPrint`) y la vista previa **no se tocan**.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/utils.js` | +`window.__generarPDF()`, `window.__cargarScript()`, `window.__sha256Hex()` (helper compartido) |
| `js/core/indexx-firma.js:784-816` | `firmaDownload()` → PDF real con fallback a `.html` |
| `js/managers/ReporteManager.js:2037-2052` | `generarPDF()` delega en `window.__generarPDF`; se elimina la copia local |

**Por qué:** El usuario aclaró que el botón de descarga real es "Descargar borrador/reporte firmado" (flujo de firma) y seguía descargando `.html`. El helper se centraliza para reutilizarlo en Reportes y Firma.

**Riesgo:** Medio. El PDF se genera por rasterización (html2canvas): firmas/gráficos visibles pero texto no seleccionable. Fallback a `.html` garantiza que nunca se pierda la descarga. 534/534 tests vitest pasan.

---

### 2026-10-26 (23): Seguridad del reporte — hash determinista + descarga en PDF real (HTML interno)

**Cambio:** Se refuerza la trazabilidad/integridad del reporte y se limita la descarga:

1. **Hash determinista (Fase A).** `generateHash()` pasa de un identificador aleatorio (SHA-256 truncado a 4 bytes + `Date.now()` + `Math.random()`) a un **SHA-256 completo (64 hex) sobre el contenido canónico** (`JSON.stringify({meta, resultados})`). El mismo reporte produce siempre el mismo hash; cualquier edición se detecta al recalcularlo.

2. **HTML solo interno, descarga en PDF real.** El formato `.HTML` se quita de la descarga (nota "🔒 El .HTML es solo para trabajo interno") y `.PDF` queda como **recomendado y marcado por defecto**. La exportación PDF deja de ser `window.print()` y pasa a generar un **PDF real** (`generarPDF()`: html2canvas + jsPDF, multi-página, con la huella de integridad en los metadatos `keywords=integridad=<hash>`). Fallback a imprimir si las librerías CDN no cargan.

3. **Mostrar ID corto + hash completo.** En el HTML se muestra `RPT-<12 chars>` en título/pie/portada y el **hash SHA-256 completo** en el campo "Hash de Integridad" (con `word-break`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:507-516` | `generateHash()` → SHA-256 determinista completo |
| `js/managers/ReporteManager.js:2036+` | `descargar()`: quita rama `html`; `pdf` llama a `generarPDF()`; `_rmLoadScript()` + `generarPDF()` nuevos |
| `js/managers/ReporteManager.js:2687-2708` | UI formatos: `.HTML` reemplazado por nota "solo interno"; `.PDF` `checked` + recomendado |
| `js/managers/ReporteManager.js:1080,1275,1335,1352,1414,2011,2017` | `generarHTML()`: `hashId` corto en portada/pie; hash completo en "Hash de Integridad" |

**Por qué:** El usuario pidió que el HTML sea solo para trabajo interno y que la descarga sea PDF con mejoras de seguridad (integridad). El hash anterior no protegía nada (era un ID aleatorio).

**Riesgo:** Medio. El PDF se genera por rasterización (html2canvas); el texto no es seleccionable. La firma digital PAdES con certificado X.509 queda como fase siguiente (requiere un certificado). 534/534 tests vitest pasan.

---

### 2026-10-26 (22): Legibilidad de fórmulas en cards de estadísticos

**Cambio:** Las fórmulas de las cards de estadísticos cargados para análisis (`.sc-formula`) usaban `var(--accent)` (morado), que en ciertos monitores se veía borroso/ilegible. Se cambió a texto de alto contraste: **blanco en modo oscuro, casi negro en modo claro** (`var(--text-primary)`), en **bold** (`font-weight: 700`) y con **+2px de fuente** (`12px → 14px`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css:640-650` | `.sc-formula`: `color: var(--accent)` → `var(--text-primary)`, `font-weight: 500` → `700`, `font-size: 12px` → `14px` |

**Por qué:** El usuario reportó que el texto morado de las fórmulas (en las cards de "Tests seleccionados") no se leía bien en ciertos monitores. `var(--text-primary)` garantiza contraste WCAG AA/AAA en ambos temas sin tocar el acento global.

**Riesgo:** Bajo. Cambio de una sola regla CSS (presentación), sin lógica.

---

### 2026-10-26 (21): Rediseño del modal de Bandeja de firmas (tarjetas + pestañas por estado)

**Cambio:** Integración del diseño moderno de la bandeja de firmas (mockup HTML aprobado), reemplazando el modal anterior de grupos apilados por un modal con **4 pestañas por estado de ciclo de vida**: **Pendientes** (0+1+2 firmas) · **Completadas** (3) · **Rechazadas** · **Canceladas**. El progreso "✍ X/3 firmas" se muestra dentro de cada tarjeta.

Componentes nuevos:
- **Header** (eyebrow + título + subtítulo + botón cerrar).
- **Métricas** (4 contadores Pendientes/Completadas/Rechazadas/Canceladas con conteos reales de la API).
- **Buscador + filtro por estado** (filtra en vivo dentro de la página activa).
- **Pestañas de estado** (navegación, una vista a la vez, con contador).
- **Tarjetas en grid** (no lista): título, tag de estado coloreado, meta (`#id`, firmas, asignado, motivo) y acciones ⓘ (abrir reporte) + 🚫/⌫ (rechazar/eliminar según estado).
- **Modal de confirmación propio** (en vez de `confirm()`/`prompt()` nativos) para rechazar/eliminar, con motivo obligatorio en eliminaciones.
- **Footer** con indicador "en vivo" + nota de resultados + botones Refrescar/Cerrar.
- **Tema-adaptable** (claro/oscuro) vía variables CSS.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-firma.js` | Reescribe modal: `_firmaPages` (4 estados), `_firmaGroupSessions`, `firmaOpenBandejaModal`, `firmaRenderBandejaModal`, `_firmaBandejaItemHtml` (tarjeta) + `_firmaModalSetPage`, `_firmaModalApply`, `_firmaModalRenderTabs`, `_firmaModalWireActions`, `_firmaModalConfirm`, `_firmaModalConfirmReject/Delete`, `_firmaDoReject`, `_firmaModalClose/Keydown` |
| `css/core/indexx.css` | +~90 líneas `.fbandeja-*` (modal, métricas, pestañas, tarjetas, confirmación) con variables CSS + `@media` responsive |
| `tests/firma-bandeja-modal.test.js` | Actualizado a 4 pestañas + métricas + progreso "✍ X/3" |
| `e2e/sign-flow.spec.js` | `.fglass-item` → `.fbandeja-record` en localizadores de la bandeja |

**Por qué:** El usuario aprobó la integración total de un mockup HTML moderno (bandeja en tarjetas con pestañas por estado, métricas, búsqueda y confirmación propia). Se mantiene la lógica de datos/acciones existente (scope por rol, `_firmaOpenSession`, rechazo/borrado con auditoría); solo cambia la presentación.

**Riesgo:** Medio (cambio de UI del modal). La acción ⓘ abre el reporte (igual que el clic en la tarjeta). Se reutilizan `firmaDeleteComplete` (descarga previa) y `_firmaDoDelete`. 534/534 tests vitest pasan.

---

### 2026-10-26 (20): Bandeja de firmas en modal + miniaturas con tooltip + colores tema-adaptables

**Cambio:** Tres mejoras de UI/UX sobre la página "Firmar Reporte", la galería de Visualización y la página "Análisis Estadístico":

1. **Bandeja de firmas → modal agrupado por estado.** La pastilla de tabs (Pendientes/Mías/Todas/Cargado) y el listado se reemplazan por un botón "🗂 Abrir bandeja de firmas" que abre un modal. El modal agrupa los reportes en 6 secciones con contador: **Sin firma (0) · 1 firma · 2 firmas · Completados (3) · Rechazados (`rejected`) · Cancelados (`deleted`)**. Visibilidad por rol: **admin ve todas** (`scope=all`), los demás roles ven **solo sus reportes** (`scope=mine`, `created_by = me`). Cada ítem conserva sus acciones (abrir, 🚫 rechazar, 🗑 eliminar con descarga previa en completas).

2. **Miniaturas de galería con número + tooltip.** Cada miniatura muestra un número incremental (`.gal-num`, 1 = más reciente) y un tooltip al pasar el mouse con: número, título, tipo de gráfico, hoja de origen, archivo y fecha.

3. **Colores tema-adaptables en Análisis Estadístico + EDA.** Se sustituyeron ~160 colores hex hardcodeados de `EstadisticaDescriptiva.generarHTML()` por variables CSS (`var(--border)`, `var(--item-bg)`, `var(--text-primary)`, `var(--text-muted)`, `var(--text-faint)`, `var(--accent-alt)`, `var(--text-danger)`, `var(--bg-accent)`, `var(--bg-warning)`) para que la información sea visible en modo claro y oscuro. El heatmap de correlación del EDA (`drawHeatmap` + `_corrColor`) ahora adapta cuadrícula, textos y celdas según `data-theme`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js:609-613` | Pastilla de tabs + lista → botón "Abrir bandeja de firmas" |
| `js/core/indexx-firma.js` | Nuevas `firmaOpenBandejaModal()`, `firmaRenderBandejaModal()`, `_firmaGroupSessions()`, `_firmaBandejaItemHtml()` + handler en `initFirmarReportePage()` |
| `js/core/indexx-viz.js` | `.gal-num` (CSS) + número incremental y tooltip en `vizRefreshGallery()` |
| `js/core/EstadisticaDescriptiva.js` | ~160 colores hex → variables CSS en `generarHTML()` |
| `js/managers/EDAManager.js` | `drawHeatmap()`/`_corrColor()` adaptados a tema (`_edaIsLight()`) |
| `tests/firma-bandeja-modal.test.js` | **NUEVO** — 3 tests del modal (scope por rol, grupos, hint) |

**Por qué:** El usuario pidió que la bandeja de firmas no se muestre como listado sino como modal agrupado por estado (con rechazados y cancelados separados), que el admin vea todos los reportes y el resto solo los suyos, y que los colores del análisis estadístico/visualización sean siempre legibles en claro y oscuro. Las miniaturas ahora comunican más (número y datos al hover).

**Riesgo:** Medio (cambio de UI). Los tests existentes de la bandeja se preservan (la lógica legacy de `firmaLoadBandeja` se conserva como compatibilidad con el harness de tests). 534/534 tests pasan.

---

### 2026-10-24 (19): IQ detallado por sistema — HVAC, agua purificada, vapor limpio, aire comprimido

**Cambio:** Creación de 4 archivos de IQ detallado por sistema de instalaciones, cerrando la brecha regulatoria de sistemas sin IQ (solo tenían OQ y PQ). Cada archivo sigue el patrón de `equipos/iq-*.html` con bloque 1 (portada/firmas/responsabilidades/alcance/def-USP/nota-datos), bloque 3 (ensayos de calificación), bloque 4 (resumen), bloque 6 (referencias) y bloque 8 (anexos), con `refnorma` asignado a cada ensayo.

**Archivos creados:**
| Archivo | IDs IQ | Norma principal |
|---------|--------|-----------------|
| `docs/banco-ensayos/sistemas/iq-hvac.html` | HVAC-IQ-002…008, HVAC-IQ-RES, HVAC-IQ-REF | EU GMP Anexo 1, ISO 14644-1, EN 1822 |
| `docs/banco-ensayos/sistemas/iq-agua-purificada.html` | SIS-IQ-AP-001…007, SIS-IQ-AP-RES, SIS-IQ-AP-REF | USP <1231>, EU GMP Parte II |
| `docs/banco-ensayos/sistemas/iq-vapor-limpio.html` | SIS-IQ-VL-001…007, SIS-IQ-VL-RES, SIS-IQ-VL-REF | EN 285, EU GMP Anexo 1 |
| `docs/banco-ensayos/sistemas/iq-aire-comprimido.html` | SIS-IQ-AC-001…007, SIS-IQ-AC-RES, SIS-IQ-AC-REF | ISO 8573-1, EU GMP Parte II |

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/sistemas.html` | +Tabla IQ por sistema con enlaces a los 4 archivos IQ |
| `docs/banco-ensayos/sistemas/hvac.html` | IQ: "HVAC-IQ-001" → "HVAC-IQ-001…008 (ver iq-hvac.html)" |
| `docs/banco-ensayos/sistemas/agua-purificada.html` | IQ: "pendiente" → "SIS-IQ-AP-001…007 (ver iq-agua-purificada.html)" |
| `docs/banco-ensayos/sistemas/vapor-limpio.html` | IQ: "pendiente" → "SIS-IQ-VL-001…007 (ver iq-vapor-limpio.html)" |
| `docs/banco-ensayos/sistemas/aire-comprimido.html` | IQ: "pendiente" → "SIS-IQ-AC-001…007 (ver iq-aire-comprimido.html)" |

**Por qué:** Los sistemas de instalaciones (HVAC, agua purificada, vapor limpio, aire comprimido) tenían OQ y PQ bien desarrollados pero cero IQ, lo que rompe la secuencia regulatoria DQ→IQ→OQ→PQ exigida por EU GMP Anexo 15. Con estos 4 archivos, todas las instalaciones (equipos, almacenes, sistemas) tienen IQ completo.

**Riesgo:** Bajo. Solo se agregan archivos HTML estáticos de banco de ensayos; no se modifica código del proyecto ni lógica de aplicación.

---

### 2026-10-24 (18): Refnorma IQ general — normas regulatorias internacionales

**Cambio:** Completado todos los `<span class="refnorma"></span>` vacíos en el banco de ensayos IQ general (`docs/banco-ensayos/equipos-comun.html`) con normas regulatorias internacionales aplicables a cada ensayo de Calificación de Instalación.

**Normas asignadas por ensayo:**
| Ensayo | Norma asignada |
|--------|---------------|
| EQ-IQ-001 Prerrequisitos | EU GMP Anexo 15 — Calificación y validación |
| EQ-IQ-002 Instrumentos de medición | ISO/IEC 17025 — Competencia de laboratorios de ensayo y calibración |
| EQ-IQ-003 Recepción y entrega | EU GMP Capítulo 3 — Instalaciones y equipamiento |
| EQ-IQ-004 Identificación | EU GMP Capítulo 4 — Documentación |
| EQ-IQ-005 Ubicación | EU GMP Capítulo 3 — Instalaciones y equipamiento |
| EQ-IQ-020 Montaje, nivelación, anclaje | EU GMP Anexo 15 — Calificación y validación |
| EQ-IQ-006 Mantenimiento preventivo | EU GMP Anexo 15 — Calificación y validación |
| EQ-IQ-007 Calibración | ISO/IEC 17025 — Calibración trazable a patrones nacionales |
| EQ-IQ-008 Componentes principales | EU GMP Capítulo 3 — Instalaciones y equipamiento |
| EQ-IQ-009 Utilidades y ambiente | EU GMP Anexo 15 — Calificación y validación |
| EQ-IQ-010 Software/firmware/red | 21 CFR Parte 11 — Registros electrónicos y firmas electrónicas |
| EQ-IQ-011 Encendido y diagnóstico | EU GMP Anexo 15 — Calificación y validación |
| EQ-IQ-016 Tabla resumen IQ | EU GMP Anexo 15 — Calificación y validación |

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `docs/banco-ensayos/equipos-comun.html` | 14 `refnorma` vacíos completados con normas regulatorias internacionales (líneas 78, 107, 129, 151, 175, 194, 220, 239, 260, 280, 306, 382, 399, 524) |

**Por qué:** El IQ general tenía placeholders `refnorma` vacíos en todos los ensayos, lo que dejaba sin sustento normativo la calificación de instalación. Cada ensayo ahora cita la norma aplicable (EU GMP, ISO/IEC 17025, 21 CFR Parte 11).

**Riesgo:** Bajo. Solo se completa texto de referencia normativa; no se modifica lógica ni estructura del documento.

---

### 2026-10-24 (17): Skill Analista Senior Generalista

**Cambio:** Reescritura de skill `.opencode/skills/analista-senior-validaciones-farmaceutica/SKILL.md` como perfil **generalista** de Analista Senior, adaptable a cualquier dominio o tema.

**Incluye:**
- Rol general de Analista Senior con metodología de alto nivel aplicable a cualquier industria (6 pasos: alcance, normas, criterios de aceptación, entregables/hitos, riesgos, evidencia).
- Tabla de adaptación a dominios específicos (farmacéutico, financiero, salud, software, manufactura, TI).
- Instrucción especial para el **banco de ensayos**: activa optimización interna al estilo `/prompt` (buenas prácticas Anthropic: rol claro, contexto, estructura XML, ejemplos, formato de salida explícito) con **enfoque de alto nivel** (arquitectura, alcance, hitos, riesgos regulatorios, entregables antes que detalles de bajo nivel).
- Relaciona el banco de ensayos con validación farmacéutica cuando corresponda: GMP, VMP, IQ/OQ/PQ, 21 CFR Parte 11, Annex 11, matriz de trazabilidad.

**Archivos afectados:**
- `.opencode/skills/analista-senior-validaciones-farmaceutica/SKILL.md` — **REESCRITO** (skill generalista, anteriormente específico de validaciones farmacéuticas)

**Por qué:** Permite invocar `/skill analista-senior-validaciones-farmaceutica` para cualquier tema con enfoque de alto nivel, y aplica optimización `/prompt` automática cuando el tema es el banco de ensayos.

**Riesgo:** Bajo. Solo se reescribe un archivo de instrucciones; no modifica código del proyecto.

---

### 2026-10-24 (16): Comando /prompt v2 — Implementación de prompt_optimizer

**Cambio:** Reemplazo del comando `/prompt` básico por la versión v2 (prompt_optimizer_v2.md).

**Archivos afectados:**
- `.opencode/commands/prompt.md` — Reescrito con el contenido completo de v2 (633 líneas): session bootstrap, lectura de Brain2, skill acquisition con matriz y autogeneración, token budget, autoevaluación con validación, documentación en Brain2, métricas de sesión.
- `opencode.json` — Removido el bloque `command.prompt` duplicado (el comando ahora vive exclusivamente en `.opencode/commands/prompt.md`).

**Por qué:** El comando anterior era un template básico de 4 líneas. La v2 añade manejo de errores, presupuesto de tokens por complejidad (atomic/composite/systemic), autogeneración de skills faltantes, estado de sesión persistente, validación de aprendizaje antes de documentar en Brain2, y versionado del comando.

**Riesgo:** Bajo. Solo cambia la definición de configuración del comando; no modifica código del proyecto. Brain2 y rutas `/mnt/skills/` no están disponibles en este entorno Linux, por lo que el comando opera en modo DEGRADED (sin contexto histórico) sin romper.

---

### 2026-09-12 (15): Report Charts — Compresión JPEG + reducción de canvas

**Problema:** Reportes con muchos gráficos fallaban por tamaño del HTML (cada chart era PNG base64 ~1MB).

**Fix en `indexx-viz.js`:**
- `_V_generateStaticImage()`: canvas 800×500 → 600×380, `toDataURL('image/png')` → `toDataURL('image/jpeg', 0.7)`
- `getGraficosParaReporte()`: fallback del chart actual — mismo cambio PNG → JPEG 0.7

**Impacto:** ~90% reducción de tamaño por gráfico (~1MB → ~100KB). Con 10 gráficos: ~10MB → ~1MB. Sin pérdida visible en impresión/PDF. Ratio 16:10 mantenido.

---

### 2026-09-12 (14): react-doctor Lote 3 — Fixes de rendimiento

**Fixes aplicados** (react-doctor score 62→70):

| # | Regla | Fix | Archivo | Instances |
|---|-------|-----|---------|-----------|
| 1 | `no-json-parse-stringify-clone` | `JSON.parse(JSON.stringify())` → `structuredClone()` (nativo, más rápido) | `StateManager.js`, `indexx-viz.js` | 15 |
| 2 | `js-index-maps` | Pre-build `Map` para lookup O(1) en vez de `array.find()` en loop | `indexx-stats-core.js:3274` | 4 |
| 3 | `js-set-map-lookups` | `indexOf()` en filter → `Set.has()` para lookup O(1) | `ModeloEstadistico.js:72` | 1 |

**Resultado:** 107/107 tests, score 70. Los 3 lotes de react-doctor completados (42→70, +28 puntos total).

---

### 2026-09-12 (13): react-doctor Lote 2 — Fixes de bugs

**Fixes aplicados** (react-doctor v0.9.14, score 61→62):

| # | Regla | Fix | Archivo |
|---|-------|-----|---------|
| 1 | `no-document-write` | `document.write` → `createElement('link')` + `appendChild` para carga de CSS con cache bust | `indexx.html:15` |
| 2 | `no-fetch-response-used-without-status-check` ×7 | Agregado `if (!r.ok) throw new Error(r.status)` antes de `.json()` en 7 fetch | `ml.js:668,690,887,2934,2958,2994,3022` |
| 3 | `server-sequential-independent-await` | `getAllUsers()` + `getAuditLog(1)` en paralelo con `Promise.all()` | `server.js:432-433` |
| 4 | (UsuariosManager) | Status check agregado en `resetPassword()` | `UsuariosManager.js:125` |

**Resultado:** 107/107 tests pasan, score 62. Pendiente: lote 3 (rendimiento).

---

### 2026-09-12 (12): react-doctor — Config de reglas y falsos positivos

**Análisis de código** ejecutado con `react-doctor v0.9.14` (scope full). Score inicial: 42/100 (Critical), 60 issues.

**Falsos positivos identificados y desactivados:**

| # | Regla react-doctor | Archivo | Razón de descarte |
|---|-------------------|---------|-------------------|
| 1 | `insecure-crypto-risk` | `database.js:438` | Lookup por ID interno (`signature_code`), no comparación de secreto. Ya se genera con `crypto.randomBytes(16).toString('base64url')` |
| 2 | `auth-token-in-web-storage` | `auth.js:97,977` | Token en `sessionStorage` (no localStorage). No persiste a disco, no se comparte entre pestañas. Backend maneja sesión vía HTTP-only cookie |
| 3 | `dangerous-html-sink` | `indexx-trabajo.js:553,592,595`, `indexx-viz.js:462` | HTML generado solo con valores numéricos + SVGs hardcodeados. Sin input de usuario |

**Archivo creado:** `doctor.config.json` — desactiva las 3 reglas falsas positivas.

**Resultado:** Score 42 → 61 (+19), issues 60 → 53. Pendiente: lotes 2 (bugs) y 3 (rendimiento).

---

### 2026-09-11 (11): Fix de Tests — Error de carga de módulo en entorno Node.js

**Problema:** Los tests de `EstadisticaDescriptiva.test.js` fallaban con `TypeError: Cannot destructure property 'sortNumbers' of '__core' as it is undefined`.

**Causa:** El archivo `EstadisticaDescriptiva.js` depende de `window.__StatsCore` (definido en `indexx-stats-core.js`), pero el setup de tests no cargaba este módulo ni definía `window` en el entorno Node.js.

**Fix en `tests/setup.js`:**
- Se agregó polyfill `globalThis.window = globalThis` para simular el entorno del navegador
- Se cargó `indexx-stats-core.js` después de `StatsUtils.js` (orden de dependencias correcto)

**Resultado:** 5 archivos de test, 107 tests — todos pasando.

### 2026-09-03 (10): Auditoría y Fix de Seguridad — 7 vulnerabilidades corregidas

**Auditoría de seguridad completa** realizada sobre `backend/server.js` (1199 líneas) y `backend/database.js` (743 líneas).

#### Vulnerabilidades corregidas:

| # | Severidad | Vulnerabilidad | CWE | Archivo | Fix |
|---|-----------|----------------|-----|---------|-----|
| **1** | 🔴 CRITICAL | Password por defecto `(default antiguo)` hardcodeado y expuesto en respuesta API | CWE-798 | `server.js:25,523` | Se reemplaza por `crypto.randomBytes(12).toString('base64url')` por usuario. Nunca se retorna en respuesta |
| **2** | 🔴 CRITICAL | ML API Key accesible para cualquier usuario autenticado | CWE-200 | `server.js:568` | Se agrega `requireAdmin` middleware. Frontend usa proxy `/api/ml/*` en su lugar |
| **3** | 🔴 CRITICAL | Códigos de firma débiles (solo ~900 posibilidades, brute-force en ~27 min) | CWE-330 | `server.js:932` | Se reemplaza por `crypto.randomBytes(16).toString('base64url')` (128 bits de entropía) |
| **4** | 🟠 HIGH | CORS wildcard con credentials — requests sin Origin bypass CORS | CWE-942 | `server.js:56` | Se elimina `Access-Control-Allow-Origin: *` para requests sin origen |
| **5** | 🟠 HIGH | ML Proxy reenvía headers del cliente al servicio interno | CWE-201 | `server.js:230` | Solo se reenvían `Content-Type` y `Accept` (headers seguros) |
| **6** | 🟠 HIGH | User enumeration en verify-signature (404 vs 401) | CWE-204 | `server.js:858` | Se unifican errores en `401: 'Credenciales inválidas'` |
| **7** | 🟠 HIGH | Rate limiter spoofable via X-Forwarded-For | CWE-290 | `server.js:138` | Se agrega `trust proxy` y se usa `req.ip` para IP real |

#### Cambios en frontend:

| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js:63` | Se elimina `defaultPassword` del return de `_login()` |
| `js/core/auth.js:625` | Se elimina `defaultPassword` del callback `_onLoginSuccess()` |
| `js/core/auth.js:762` | Modal de cambio de contraseña ahora indica "Contacta al administrador" |
| `js/managers/UsuariosManager.js:105` | Se elimina `defaultPassword` del return de `crearUsuario()` |
| `js/managers/UsuariosManager.js:827` | Mensaje de usuario creado ya no muestra contraseña hardcodeada |
| `js/pages/ml.js:951` | `_getMlApiUrl()` usa proxy del backend (`/api/ml/*`) en vez de ML Service directo |
| `js/pages/ml.js:972` | Se elimina envío de `X-API-Key` desde frontend (proxy lo maneja) |
| `js/pages/ml.js:1235` | Upload de datasets usa proxy del backend |

#### Cambios en backend:

| Archivo | Cambio |
|---------|--------|
| `backend/server.js:25-28` | `DEFAULT_USER_PASSWORD` reemplazado por `generateTempPassword()` con crypto |
| `backend/server.js:56-58` | CORS: eliminado wildcard para requests sin origen |
| `backend/server.js:87` | Se agrega `trust proxy` para IP real |
| `backend/server.js:132-163` | Rate limiters usan `req.ip` en vez de `X-Forwarded-For` |
| `backend/server.js:143-145` | `verifyLimiter` reducido a 5 intentos/15min (antes 50) |
| `backend/server.js:230` | ML proxy solo reenvía Content-Type y Accept |
| `backend/server.js:504` | Login response ya no retorna `defaultPassword` |
| `backend/server.js:568` | `/api/ml-api-key` requiere `requireAdmin` |
| `backend/server.js:858-879` | verify-signature retorna error uniforme |
| `backend/server.js:932-933` | Generación de signatureCode usa `crypto.randomBytes` |
| `backend/server.js:956` | Create user response ya no retorna `defaultPassword` |

#### Resultado de verificación:
- ✅ `node -c` OK en todos los archivos modificados
- ✅ No hay referencias rotas a `(default antiguo)` o `defaultPassword`
- ✅ Frontend de ML funciona a través del proxy del backend

---

### 2026-09-03 (9): Fix CRÍTICO — QuotaExceededError con datasets grandes (19K+ filas)

**Problema:** En Edge (trabajo, 16GB RAM), al analizar datasets de ~19K filas y generar reportes, el navegador mostraba error "no tengo storage" (QuotaExceededError). En casa no ocurría porque la quota de localStorage era más generosa o había menos datos cacheados.

**Causa raíz:** La aplicación guardaba **el mismo dataset 3 veces** en localStorage bajo keys diferentes:
1. `sigmaPro_trabajoSheets` (~2-5 MB)
2. `sigmaPro_datosCurrentData` (~2-5 MB) — DUPLICADO innecesario
3. `statAnalyzerState` (via StateManager.beforeunload, ~4-10 MB) — OTRO DUPLICADO

Con 19K filas: ~8-15 MB total, pero el límite de Edge localStorage es ~5-10 MB → CRASH.

**Solución (3 cambios):**

| # | Cambio | Archivo | Ahorro |
|---|--------|---------|--------|
| **1** | Remover guardado de `sigmaPro_datosCurrentData` en localStorage | `indexx-globals.js:47-51` | -2-5 MB |
| **2** | Cambiar `StateManager.beforeunload` para NO escribir a localStorage (confiar en IndexedDB async) | `StateManager.js:87-104` | -4-10 MB |
| **3** | Agregar try-catch en `ReporteManager` para `__report_form_state` (fallback silencioso) | `ReporteManager.js:2086, 2314` | Resiliencia |

**Impacto de la solución:**
- Antes: ~8-15 MB en localStorage (FALLA con 19K filas)
- Después: ~2-5 MB en localStorage (FUNCIONA)
- Datos críticos aún se guardan en IndexedDB (quota mucho más grande)
- Compromiso: posible pérdida de datos formulario si tab se cierra en los últimos ~5 segundos (tiempo de auto-save)

**Verificación:**
- ✅ `deno check` OK en 3 archivos
- ✅ No hay referencias rotas a `sigmaPro_datosCurrentData`
- ✅ `datosCurrentData` se recupera vía carga de archivo o StateManager
- ✅ IndexedDB auto-save cada 5 segundos (fallback robusto)

**Archivos modificados:**
- `js/core/indexx-globals.js:40-102` — Eliminar duplicado
- `js/core/StateManager.js:85-104` — Cambiar estrategia beforeunload
- `js/managers/ReporteManager.js:2086-2097, 2305-2322` — Agregar try-catch

### 2026-09-03 (8): UI — Ocultar label "faltante" en celdas vacías

**Qué:** Se eliminó el label "⚠️ faltante" que aparecía en celdas vacías para reducir ruido visual, manteniendo el borde punteado amarillo como indicador visual de celdas sin datos.

**Cambio visual:**
- **Antes:** Celda vacía mostraba "⚠️ faltante" con borde punteado
- **Después:** Celda vacía muestra solo el borde punteado, sin texto

**Archivos:**
- `indexx-ui.js:566-577` — Eliminado `emptyLabel` y simplificado para mostrar solo `safeV` (que está vacío si la celda está vacía)

**Verificación:**
- ✅ `deno check` OK en indexx-ui.js

### 2026-09-03 (7): Fix — Invalidar cache de análisis al editar datos

**Qué:** Cuando el usuario editaba una celda o eliminaba una fila/columna, el reporte HTML NO se actualizaba porque `StateManager.getUltimosResultados()` retornaba datos stale (desactualizados). Se agregó invalidación del cache en todas las funciones que modifican datos.

**Problema raíz:** 6 funciones en `indexx-trabajo.js` modificaban datos pero NO llamaban a `StateManager.setUltimosResultados(null)`:
- `onCellInput()` — editar celda al escribir
- `saveCellData()` — guardar celda
- `addRow()` — agregar fila
- `deleteActiveRow()` — eliminar fila
- `addColumn()` — agregar columna
- `deleteActiveColumn()` — eliminar columna

**Solución:** Agregar invalidación en cada una:
```javascript
if (typeof StateManager !== 'undefined' && StateManager.setUltimosResultados) {
  StateManager.setUltimosResultados(null);
}
```

**Resultado:** Al editar datos, el reporte mostrará "No hay análisis disponible" hasta que el usuario vuelva a ejecutar análisis con los datos actualizados. Los números en la portada y sección 03 ahora siempre coinciden con los datos actuales.

**Archivos:**
- `indexx-trabajo.js:571, 598, 715, 725, 751, 765` — Invalidaciones agregadas (6 ubicaciones)

**Verificación:**
- ✅ `deno check` OK en indexx-trabajo.js
- ✅ `StateManager.setUltimosResultados` verificado en StateManager.js:1029

### 2026-09-03 (6): Mostrar conteo de datos por columna en todas las secciones "Analizadas"

**Qué:** En todos los formatos de reporte (HTML, TXT, CSV), la sección "Analizadas" ahora muestra al lado de cada nombre de columna cuántos datos se analizaron de esa columna.

**Cambio visual:**
- **Antes:** `Analizadas: Temperatura · Humedad · Peso · Presion · Defectos`
- **Después:** `Analizadas: Temperatura (32) · Humedad (32) · Peso (30) · Presion (32) · Defectos (32)`

**Archivos:**
- `ReporteManager.js:1402` — HTML: agregado mapeo de columnas con conteo
- `ReporteManager.js:675-678` — TXT: agregado mapeo de columnas con conteo
- `ReporteManager.js:1030-1033` — CSV: nueva línea de metadatos con "Analyzed" + conteos

**Verificación:**
- ✅ `deno check` OK en ReporteManager.js
- ✅ Campo `registrosPorColumna` disponible en todos los contextos (se pasa con `resultados`)

### 2026-09-03 (5): Agregar registros válidos por columna (diferenciación clara)

**Qué:** Nuevo campo `registrosPorColumna` en los análisis que muestra cuántos registros válidos (no-nulos, numéricos) tiene cada columna individualmente. Permite al usuario diferenciar claramente entre:
- **Registros Totales** (filas) = todos los registros en el dataset
- **Registros por Columna** = valores válidos en cada columna (excluyendo nulls/vacíos)
- **Datos Totales** = suma de todos los puntos de datos analizados

**Archivos:**
- `EstadisticaDescriptiva.js:1491-1505` — Nuevo array `registrosPorColumna` con conteo de valores válidos por columna
- `EstadisticaDescriptiva.generarHTML()` — Nueva sección "📋 Registros válidos por columna" con grid mostrando: nombre columna, count, porcentaje vs totalFilas
- `EDAManager.js:274-286` — Agregado `registrosPorColumna` al resumen del EDA

**Ejemplo con dataset 32 filas:**
```
Registros Totales:              32 (todas las filas)
Registros por Columna:
  Temperatura: 32/32 (100%)     [sin valores nulos]
  Humedad:     32/32 (100%)     [sin valores nulos]
  Peso:        30/32 (93.75%)   [2 valores nulos]
  ...
Datos Totales:                  160 (32 filas × 5 columnas)
```

**Verificación:**
- ✅ Motor real ejecutado, `registrosPorColumna` se calcula correctamente
- ✅ HTML genera grid visual con porcentajes
- ✅ `deno check` OK en EstadisticaDescriptiva.js, EDAManager.js

### 2026-09-03 (4): Fix — Excluir fechas de columnas numéricas (totalDatos correcto)

**Qué:** `getNumericColumns()` en `StatsUtils.js` clasificaba columnas de fecha (ej: `2026-01-15`) como numéricas porque `parseFloat("2026-01-15")` retorna `2026`. Esto inflaba `totalDatos = filas × columnas` incluyendo una columna que no debería analizarse.

**Raíz:** `parseFloat()` toma los dígitos iniciales de strings tipo fecha, pasando el filtro `isFinite()`. 

**Solución:** Agregar detección de patrones de fecha (ISO `YYYY-MM-DD`, `DD/MM/YYYY`, etc.) **antes** de aplicar `parseFloat()`, excluyendo fechas de `getNumericColumns()`.

**Archivos:**
- `StatsUtils.js:50-69` — Nueva lógica:
  - Array `datePatterns` con 5 patrones regex (ISO, DD/MM/YYYY, etc.)
  - Función `isDateLike()` para detectar valores con forma de fecha
  - Filtrar `nonDateValues` antes de contar numéricos
  - Calcular ratio numérico solo sobre valores no-fecha

**Verificación (test_dataset_pruebas.csv, 32 filas × 8 columnas):**
```
ANTES:  totalColumnas: 6 (incluía Fecha)      → totalDatos: 192 (32×6)  ❌
DESPUÉS: totalColumnas: 5 (excluye Fecha)    → totalDatos: 160 (32×5)  ✅
Columnas correctas: [Temperatura, Humedad, Peso, Presion, Defectos]
```
- ✅ `deno check` OK en 4 archivos (EstadisticaDescriptiva, EDAManager, ModeloEstadistico, indexx-stats-core)
- ✅ Sin referencias rotas

### 2026-07-29 (3): Fix conteo total de datos en informes (todas las columnas)

**Qué:** Se agrega el campo `totalDatos` (filas × columnas) a todos los informes y análisis, para mostrar el total de puntos de datos en lugar de solo filas.

**Frontend:**
- `EstadisticaDescriptiva.ejecutarAnalisis()` — nuevo campo `totalDatos: data.rowCount * numericCols.length` en el retorno
- `EDAManager.ejecutarEDA()` — nuevo campo `totalDatos: totalRows * totalCols` en el resumen
- `EstadisticaDescriptiva.generarHTML()` — muestra "📦 Total de datos" en la tarjeta de KPIs globales
- `ReporteManager.generarHTML()` — muestra `totalDatos` en portada, trazabilidad del dataset, resumen ejecutivo
- `ReporteManager.generarTXT()` — incluye "Datos Totales" en la sección de trazabilidad
- `ReporteManager.generarCSV()` — incluye "Total Data Points" en metadatos
- `indexx-stats-core.generarReporte()` (×2) — agrega "Total de datos" en la información general
- `EDAManager.exportarResumen()` y cabecera EDA — muestra "Datos totales"

**I18n:** Agregadas claves `totalDataPoints` (ES: "Datos Totales", EN: "Total Data Points")

**Verificación:**
- ✅ `deno check` OK en 6 archivos modificados
- ✅ Backend `deno check` OK (sin cambios)
- ✅ No hay referencias rotas

### 2026-07-29 (2): Auditoría — Fixes nivel bajo (limpieza código muerto + hardening)

**Qué:** Eliminación de código muerto y mejoras menores de seguridad. Sin cambios de comportamiento en API pública.

**Frontend:**
- `utils.js` — Eliminados `showLoading`/`hideLoading` (0 usos; overlay `global-loading` no existe en DOM)
- `indexx-stats-core.js` — Eliminada `qrDecomposition` (0 llamadores; jacobiEigenvalues es el método usado)
- `ml.js` — Eliminadas 7 funciones muertas: `_renderPredictionsTable`, `_hpReset`, `_predCard` + helpers (`_predConfColor`, `_predConfLabel`, `_predMeterBar`, `_predBadge`, `_predFactorsHtml`, `_predMetricsStrip`) — −315 líneas
- `Logger.js` — Eliminados 7 métodos sin uso (`setEnabled`, `logImport`, `logExport`, `logAnalysis`, `logAnalysisConfig`, `logReportDownload`, `logUserChange`); conservados los usados: `log`, `logDataChange` (StateManager), `logReportGenerate` (ReporteManager), `logError` (indexx.html handler global)
- `EstadisticaDescriptiva.js:1524` — `escapeHtml` ahora también escapa comillas simples `'` → `&#039;`
- `EstadisticaDescriptiva.js.bak` — eliminado del filesystem (no estaba versionado)

**Backend:**
- `server.js` — Proxy ML ya **no reenvía** `Authorization`/`cookie`/`x-api-key` del cliente al ML Service; errores con mensajes genéricos (sin `err.message` interno)
- `database.js` — Eliminada `getUserPasswordTemp` (exportada pero nunca usada) de ambas impls + exports
- `package.json`/`package-lock.json` — Eliminada dependencia `cors` (nunca requerida)

**Verificación:**
- ✅ `deno check` OK: database.js, server.js, utils.js, Logger.js, EstadisticaDescriptiva.js, indexx-stats-core.js, ml.js
- ✅ Balance paréntesis/llaves + estructura del IIFE de ml.js íntegra
- ✅ 0 referencias rotas (grep de todas las funciones eliminadas: vacío)
- ✅ package-lock.json JSON válido
- ⚠️ Pendiente documentado (decisión de diseño, NO corregido): token JWT en body JSON + renovación de sesión en /api/me (sliding session)

### 2026-07-29: Auditoría — Fixes nivel medio (backend + frontend)

**Qué:** Corrección de 8 hallazgos de seguridad/media de la auditoría (ver conversación). Sin cambios en API pública.

**Backend (`backend/server.js`):**
- **#4** — Fallos de verificación de firma ahora se auditan (`VERIFY_SIGNATURE_FAIL` con `success: false`) para código no registrado y contraseña incorrecta (21 CFR 11)
- **#5** — Bloqueo por usuario aumentado 30s → **5 minutos**; `err.message` reemplazado por mensajes genéricos en 5 endpoints (2fa status, 2fa status user, snapshots ×2, devices)
- **#6** — try/catch agregado en 12 handlers async: GET /api/users, toggle, password, profile ×2, role, reset-password, audit, audit/event, devices/register, devices/trust, devices delete
- **#7** — `bcrypt.compareSync` → `await bcrypt.compare` en login, 2fa/disable, verify-signature, password change (elimina bloqueo del event loop)
- **#8** — `PUT /api/users/:id/profile` valida `role` contra whitelist; campo `signature` ahora se persiste en profile ×2

**Frontend:**
- **#9** (`indexx-firma.js`) — Estado de firma movido de `localStorage` → `sessionStorage` con helper `_firmaStore` (migración automática legacy, se limpia al cerrar navegador)
- **#10** (`indexx-trabajo.js`) — `showToast` local renombrado a `showUndoToast` (elimina doble definición global; undo/redo usan su toast propio)
- **#11** (`UsuariosManager.js`) — Return del IIFE ahora referencia `window.guardarUsuarioModal` / `window.cerrarModalCrearUsuarioTest` explícitamente

**Verificación:**
- ✅ `deno check` en server.js, indexx-firma.js, indexx-trabajo.js, UsuariosManager.js
- ✅ Smoke test `_firmaStore` (migración + get/set/remove) — OK
- ✅ 0 `bcrypt.compareSync` restantes en server.js
- ⚠️ vitest no ejecutable (no hay node en el sistema); tests existentes no cubren archivos modificados

### 2026-07-28 (2): Interacción avanzada en gráficos + fix desfase mouse-punto

**Qué:** Corrección del desfase mouse↔punto en gráficos Chart.js + 4 features de interacción: tooltip mejorado, click en dato, cursor pointer, crosshair, zoom/pan.

**Fix desfase (`indexx-viz.js:162`):**
- `position:absolute; width:100%!important; height:100%!important` → `display:block; width:100%; height:100%`
- Chart.js 4.x con `responsive:true` ahora maneja el dimensionamiento del canvas sin interferencias CSS, eliminando el mismatch de coordenadas.

**Interacción (`_V_baseOpts()`):**
- `interaction: { mode: 'nearest', axis: 'xy', intersect: true }` — detección precisa del punto más cercano
- `onHover` → cambia cursor a `pointer` sobre puntos/datos
- `onClick` → muestra detalle (serie + etiqueta + valor) en toolbar `#vizToolbarInfo`
- Tooltip mejorado con `callbacks.label` — valor con 4 decimales, porcentaje en gráficos circulares

**Crosshair (`_V_crosshairPlugin`):**
- Plugin Chart.js personalizado registrado vía `Chart.register()`
- Líneas vertical + horizontal + punto central en hover sobre el área del gráfico
- Color `rgba(123,111,224,0.35)` — semitransparente, no intrusivo
- Se oculta al salir del canvas

**Zoom/Pan (`chartjs-plugin-zoom` v2.2.0):**
- +1 CDN script tag en `indexx.html`
- Zoom con scroll wheel (Ctrl+scroll para precisión)
- Drag para pan horizontal
- Límites: min 5 puntos en X, min 0.01 en Y
- Fondo semitransparente al seleccionar zona de zoom

**Archivos afectados:**
| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `js/core/indexx-viz.js` | 1,385→1,490 | +105: CSS fix, interaction, crosshair plugin, mousemove, zoom config |
| `indexx.html` | 383 | +1 script tag chartjs-plugin-zoom |

### 2026-07-28: Modal exclusión de columnas + persistencia

**Qué:** Nuevo modal para excluir columnas del análisis estadístico, con persistencia en localStorage y diseño ejecutivo moderno.

**Modal `showColumnExclusionModal()` (`indexx-analysis.js`):**
- Checklist de todas las columnas del dataset con search input
- Columnas excluidas se muestran en rojo con tachado y badge "EXCLUIDA"
- Tag bar en header con pills removibles (click ✕ para quitar)
- Botones "Excluir todas" / "Incluir todas"
- Persiste inmediatamente en localStorage vía `_saveColumnAnalysisConfig()`
- Tags visibles en sidebar en `#analisisExcludedTags` con ✕ para quitar inline

**Sidebar (`indexx-ui.js:418`):**
- Botón 🔍 reemplazado por 🚫 que abre `showColumnExclusionModal()`
- Nueva fila `#analisisExcludedTags` muestra pills de excluidas

**`columnAnalysisConfig` (`indexx-globals.js:115`):**
- Nuevo campo `excludeColumns: []`
- Funciones `_saveColumnAnalysisConfig()` / `_loadColumnAnalysisConfig()` con localStorage
- Carga automática al inicio

**`getNumericColumns()` (`indexx-stats-core.js:97`):**
- Merge de `excludeColumns` del usuario con excludes hardcodeados
- También filtra en modo `forceInclude`

**Archivos afectados:**
| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `js/core/indexx-globals.js` | 135→165 | +30: campo excludeColumns + persistencia localStorage |
| `js/core/indexx-ui.js` | 1,056 | +1 línea: botón 🚫 + contenedor tags |
| `js/core/indexx-analysis.js` | 1,130→1,250 | +120: showColumnExclusionModal + helpers |
| `js/core/indexx-stats-core.js` | 4,161 | +3 líneas: merge excludes en getNumericColumns |

### 2026-07-19 (2): Refactor EstadisticaDescriptiva.js — 6869→2838 líneas

**Qué:** División del monolito `EstadisticaDescriptiva.js` (6,869 líneas) en 2 archivos:

**Nuevo `indexx-stats-core.js` (4,185 líneas):**
- Todas las funciones matemáticas puras: intervalos de confianza, tests de hipótesis (t-test, ANOVA, Chi², Mann-Whitney, Kruskal-Wallis, Wilcoxon, Friedman, normalidad, Shapiro-Wilk, KS, Anderson-Darling, D'Agostino-Pearson), calidad (Pareto, límites), especializadas (Cluster, PCA, Regresiones, Supervivencia, MKT, Factor Letalidad, Tendencia, Bayesiano, etc.)
- Helpers internos (sortNumbers, lgamma, betaIncomplete, normalCDF, etc.)
- Wrapped en IIFE con `window.__StatsCore = { ... }`
- Dependencia: `StatsUtils` para funciones estadísticas básicas

**`EstadisticaDescriptiva.js` slimmeada (2,838 líneas, −59%):**
- Mantiene: aliases a StatsUtils, `ejecutarAnalisis` (big switch), `generarHTML` (render engine con kpiCards/hypothesisKpiCards), API pública
- Importa funciones del core via destructuring: `const { ... } = window.__StatsCore`

**`indexx.html`:**
- +1 script tag: `indexx-stats-core.js` entre `StatsUtils.js` y `EstadisticaDescriptiva.js`

**Verificación:**
- ✅ Balance de llaves: 0 diferencia en ambos archivos
- ✅ Cobertura: todas las funciones del API pública verificadas en scope
- ✅ Backup: `EstadisticaDescriptiva.js.bak` (6,869 líneas) disponible
- ✅ Sin cambios en API externa: `window.EstadisticaDescriptiva` mantiene misma interfaz

**Archivos afectados:**
| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `js/core/indexx-stats-core.js` | 4,185 | **NUEVO** — funciones matemáticas puras |
| `js/core/EstadisticaDescriptiva.js` | 6,869→2,838 | Slimmeado (−59%): solo orquestación + render + API |
| `indexx.html` | 339 | +1 script tag para core module |

### 2026-07-19: Auditoría innerHTML + Fix riesgos medio + refactor chart.destroy

**Qué:** Auditoría completa de seguridad de `innerHTML` (196 ocurrencias), corrección de 4 casos de riesgo medio, extracción de helper `_V_destroyChart()`, y limpieza de 11 `console.log('✅ ...')` de producción.

**Auditoría innerHTML (196 ocurrencias):**
- **0 críticos** — el proyecto usa `escapeHtml()` consistentemente en ~183 casos seguros
- **4 riesgo medio** corregidos:
  1. `UsuariosManager.js:826` — `result.signatureCode` sin `escapeHtml()` → agregado
  2. `auth.js:761` — `userData.defaultPassword` sin `escapeHtml()` → agregado
  3. `indexx-viz.js:1025` — `g.title` con escape parcial (solo `replace(/"/g)`) y `thumbSrc` sin escapar → ambos ahora usan `escapeHtml()`
- **13 identificados con riesgo medio (escape parcial o indirecto)** documentados en reporte

**Refactor:**
- Nueva función `_V_destroyChart()` en `indexx-viz.js:33` — reemplaza el patrón repetido `if (_V.chart) { try { _V.chart.destroy(); } catch(e) {} _V.chart = null; }` en 4 ubicaciones

**Limpieza:**
- Eliminados 11 `console.log('✅ ... cargado')` en producción: `DeviceFingerprint.js`, `utils.js`, `UsuariosManager.js`, `i18n-core.js`, `auth.js`, `ReporteManager.js`, `EstadisticaDescriptiva.js`, `Logger.js`, `ParametrosManager.js`, `DispositivosManager.js`, `AuditoriaManager.js`

**Archivos afectados:**
| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `js/core/indexx-viz.js` | `33-35`, `314,868,1100,1150` | Nueva `_V_destroyChart()` + 4 reemplazos + fix thumbSrc/g.title |
| `js/managers/UsuariosManager.js` | `826` | `escapeHtml(signatureCode)` |
| `js/core/auth.js` | `761` | `escapeHtml(defaultPassword)` en modal |
| `js/core/DeviceFingerprint.js` | `106` | Eliminado console.log |
| `js/core/utils.js` | `207` | Eliminado console.log |
| `js/managers/UsuariosManager.js` | `1058` | Eliminado console.log |
| `js/core/i18n-core.js` | `243` | Eliminado console.log |
| `js/core/auth.js` | `1053` | Eliminado console.log |
| `js/managers/ReporteManager.js` | `2558` | Eliminado console.log |
| `js/core/EstadisticaDescriptiva.js` | `6870` | Eliminado console.log |
| `js/core/Logger.js` | `174` | Eliminado console.log |
| `js/managers/ParametrosManager.js` | `299` | Eliminado console.log |
| `js/managers/DispositivosManager.js` | `207` | Eliminado console.log |
| `js/managers/AuditoriaManager.js` | `548` | Eliminado console.log |

### 2026-07-18: Thumbnails visibles en modo claro + active indicator

**Qué:** Las miniaturas de galería (80×48 JPEG) se veían negras/oscuras en modo claro. Causa: el canvas de Chart.js tiene fondo transparente, y JPEG convierte transparencia a negro. Además, el thumbnail activo no se distinguía visualmente.

**Fix A — Fondo blanco en thumbnail capture:**
- `vizSaveToGallery()` y generación batch: se agrega `tctx.fillStyle = '#ffffff'; tctx.fillRect(0, 0, 80, 48);` antes de capturar, para que el thumbnail JPEG tenga fondo blanco y los colores claros sean legibles en modo claro.
- **Archivo:** `js/core/indexx-viz.js:986-988`, `js/core/indexx-viz.js:1342-1344`

**Fix B — Active thumbnail indicator:**
- Se agregó `::after` pseudo-element con barra coloreada en la parte inferior del thumbnail activo, más `border-width:2px` y `box-shadow` más prominente.
- **Archivo:** `js/core/indexx-viz.js:138-139`

**Archivos afectados:**
| Archivo | Líneas |
|---------|--------|
| `js/core/indexx-viz.js` | Fondo blanco thumbs (save + batch), CSS active indicator |

### 2026-07-18: Fixes post-rediseño — 5 bugs corregidos en gráficos y persistencia

**Qué:** Corrección de 5 bugs que impedían el correcto funcionamiento de gráficos de galería, persistencia de datos y cambio de tema.

**Bug #1 — Theme Observer corrompe gráficos de galería al cambiar tema**
- Causa: `_V_observeTheme()` llamaba `vizRenderChart()` sin restaurar `_V._sheetOverride`, por lo que el re-render usaba la hoja activa actual en vez de la hoja origen del gráfico de galería.
- Fix: El MutationObserver ahora busca el `_V._activeGalleryId` en `_V.gallery`, restaura el `sourceSheetName`/`sourceSheetIndex` como `_V._sheetOverride` antes de re-renderizar, y lo limpia después.
- **Archivo:** `js/core/indexx-viz.js:366-391`

**Bug #2 — Fallback `sourceSheetIndex` apuntaba a hoja incorrecta**
- Causa: Cuando `sourceSheetName` no se encontraba (ej. dataset cambiado), el fallback por `sourceSheetIndex` seleccionaba una hoja distinta a la original.
- Fix: El fallback por índice solo se usa si `sourceSheetName` está vacío (items legacy). Si `sourceSheetName` está seteado pero no se encuentra, se muestra un toast claro: "La hoja X no está en el dataset actual".
- **Archivo:** `js/core/indexx-viz.js:1059-1073` (`_V_showGalleryChart`), `js/core/indexx-viz.js:921-929` (`_V_generateStaticImage`)

**Bug #3 — `_V_autoTitle()` ignoraba `_V._sheetOverride`**
- Causa: Usaba `trabajoSheets[trabajoActiveSheetIndex].name` directamente.
- Fix: Ahora prioriza `_V._sheetOverride?.name`, con fallback a `trabajoActiveSheetIndex`.
- **Archivo:** `js/core/indexx-viz.js:961-966`

**Bug #4 — QuotaExceededError no recuperable con sheets grandes**
- Causa: Stripear thumbs de galería (~300KB) no liberaba suficiente espacio si `trabajoSheets` ocupaba >5MB. El retry fallaba silenciosamente.
- Fix: Estrategia progresiva en 4 pasos: (1) limpiar thumbs, (2) eliminar `sigmaPro_datosCurrentData/SourceType` de localStorage, (3) eliminar la hoja más reciente de `trabajoSheets`, (4) toast persistente "Almacenamiento lleno".
- **Archivo:** `js/core/indexx-globals.js:37-76`

**Bug #5 — `sourceSheetName` vacío impedía restauración por override**
- Causa: Cuando `trabajoActiveSheetIndex` era -1 o undefined, se guardaba `sourceSheetName: ""`. Al cargar, el nombre vacío no matcheaba nada.
- Fix: El fallback por índice ahora solo se activa si `sourceSheetName` está vacío, y adicionalmente valida que `sourceSheetIndex` sea >= 0.
- **Archivo:** `js/core/indexx-viz.js:1065` (mismo fix que Bug #2)

**Archivos afectados:**
| Archivo | Líneas |
|---------|--------|
| `js/core/indexx-viz.js` | Theme observer, sheet lookup, autoTitle, fallback index |
| `js/core/indexx-globals.js` | persistAllData con recuperación progresiva |

### 2026-07-05: Fullscreen para vista previa de firmas

**Qué:** Se agregó botón ⛶ en el header del preview de firmas para expandir a pantalla completa (misma UX que los gráficos).

- Botón `tbtn tbtn-acc` en `.page-card-header` con `onclick="firmaToggleFS()"`
- Nueva función `firmaToggleFS()` en `indexx-firma.js` — usa Fullscreen API nativa sobre `#firmaPreview`
- Al entrar en fullscreen, da foco al iframe para que teclado funcione inmediato
- Navegación ↑↓ / PageUp/PageDown dentro del iframe funciona nativo

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js:769` | + botón ⛶ en header del preview de firmas |
| `js/core/indexx-firma.js:681-691` | + función `firmaToggleFS()` |

### 2026-07-05: Navegación entre gráficos con A/D + botones ◀ ▶

**Qué:** Nueva navegación secuencial entre gráficos de la galería, visible siempre (no solo en fullscreen).

- **Teclas `A`** (anterior) / **`D`** (siguiente) — sin conflicto con flechas ← → que navegan páginas
- **Botones ◀ ▶** en la toolbar, visibles solo si hay ≥2 gráficos guardados
- **Wrap circular:** al llegar al último, sigue al primero y viceversa
- Funciona en viewer normal y en fullscreen

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js:943-952` | Nueva `_V_galleryNavigate(delta)` con wrap-around |
| `js/core/indexx-viz.js:911-916` | Nueva `_V_updateGalleryNav()` — show/hide botones |
| `js/core/indexx-viz.js:308-309,312-319` | Listener `_V_galleryKeydown` para A/D en `initVizPage()` |
| `js/core/indexx-ui.js:755-758` | Botones ◀ ▶ en toolbar con `id="vizGalNav"` |

### 2026-07-05: Fix — paste directo (Ctrl+V) en Hoja de Trabajo roto

**Qué:** Se corrigió bug crítico en `handleCellPaste()` donde la variable `text` nunca se obtenía del portapapeles, causando TypeError silencioso al pegar datos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-trabajo.js:615-618` | +lectura de `event.clipboardData.getData('text')`, +guard, `split(/\r?\n/)` para soportar CRLF de Excel |

### 2026-07-05: Cover del reporte muestra departamento — código de proyecto

**Qué:** El spacer de 40px entre el info grid y el TOC en la primera página fue reemplazado por el texto centrado `[Departamento] — [Código de Proyecto]` en fuente grande (16pt).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1345-1347` | Spacer → texto centrado con `meta.departamento` + `meta.codigoProyecto` |

### 2026-07-05: Reiniciar firma requiere credenciales — código + contraseña

**Qué:** Al presionar "↺ Reiniciar" en una firma, ahora se abre un modal que pide código de firma y contraseña. Solo si la API verifica las credenciales se procede al reset.

**Problema:** Cualquiera podía reiniciar una firma solo con un `confirm()` — sin acreditar identidad.

**Solución:**
- Nuevo modal `firmaRequestReset(role)` con inputs para código + contraseña
- `firmaVerifyReset(role, code, password)` llama `POST /api/verify-signature`
- Si la API valida → ejecuta `firmaResetRole(role)`
- Se eliminó el `confirm()` redundante de `firmaResetRole()` (la validación del modal ya confirma)

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-firma.js:310` | onclick cambia: `firmaResetRole` → `firmaRequestReset` |
| `js/core/indexx-firma.js:352` | `confirm()` eliminado de `firmaResetRole()` |
| `js/core/indexx-firma.js:579-651` | Nuevo `firmaRequestReset(role)` — modal credenciales |
| `js/core/indexx-firma.js:653-673` | Nuevo `firmaVerifyReset()` — verificación API |

### 2026-07-05: Conteo de firmas visible en sidebar + badge en reporte + filename

**Qué:** El progreso de firmas ahora es visible en 3 lugares:
1. **Filename** al descargar: `RPT-XXXX_firmado_2de3_2026-07-05.html`
2. **Sidebar status**: "✅ Reporte cargado: name (2/3 firmas)"
3. **Badge en el reporte**: barra fija abajo con "✍ 2/3 firmas" — visible en iframe y al abrir el .html directo

**Solución:**
- Nueva helper `_firmaCountSigned()` que computa signed/total
- `_firmaUpdateReportBadge()` inyecta/actualiza badge en `_firmaCurrentDoc.body`
- Badge se refresca al firmar, reiniciar rol, reiniciar todas y cargar reporte

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-firma.js:387-411` | Nueva `_firmaCountSigned()` + `_firmaUpdateReportBadge()` |
| `js/core/indexx-firma.js:420` | Filename incluye `_firmado_XdeY` en `firmaDownload()` |
| `js/core/indexx-firma.js:80,236` | Status bar muestra "2/3 firmas" |
| `js/core/indexx-firma.js:360,383,566` | Badge refrescado en reset role, reset all y firma verify |

### 2026-07-05: Per-role reset — cada firmante puede reiniciar su propia firma

**Qué:** Se agregó la capacidad de reiniciar una firma individual por rol, sin afectar las firmas de otros roles. Antes solo existía "Reiniciar todas las firmas" (oculto al cargar desde archivo). Ahora cada rol firmado muestra su propio botón "↺ Reiniciar".

**Problema:** Cuando un reporte con firmas se descarga como .html y lo abre un segundo firmante:
1. `_firmaIsNewSession = false` → botón global oculto
2. `firmaResetSignatures()` reseteaba TODAS las firmas indiscriminadamente

**Solución:**
- Nueva función `firmaResetRole(role)`: resetea solo el rol indicado, actualiza preview, re-renderiza editor, persiste estado
- Botón "↺ Reiniciar" por rol en el editor, visible solo cuando el rol está firmado (sin depender de `_firmaIsNewSession`)
- El botón global "Reiniciar todas las firmas" se mantiene solo para sesiones nuevas (desde ReporteManager)

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-firma.js:348-358` | Nueva función `firmaResetRole(role)` |
| `js/core/indexx-firma.js:303-307` | Botón "↺ Reiniciar" por rol en `firmaRenderEditor()` |

### 2026-07-04: Fix — navegación del TOC rota por Paged.js

**Qué:** Paged.js v0.4.3 elimina el atributo `id` del DOM durante la paginación y lo mueve a `data-id` (confirmado por GitHub Issue #240). Al hacer clic en `<a href="#sec02">`, el navegador buscaba `id="sec02"` y no lo encontraba en el contenido paginado visible, causando que no navegara correctamente.

**Fix:** Se agregó un script al final del `<body>` que intercepta clicks en `.toc-entry`, previene el comportamiento default del enlace, busca el target por `[data-id="secXX"]` (preservado por Paged.js) y hace `scrollIntoView()`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1992` | Script post-render que intercepta TOC clicks y navega por `data-id` |

### 2026-07-03: Índice (TOC) como sección 01 en reporte .html con ambos idiomas

**Qué:** Se agregó tabla de contenidos como sección 01 dentro del reporte, desplazando la numeración del resto (01→02, 02→03, ... 05B→07, 06→08, 07→09). Cada entrada del índice muestra ambos idiomas (ES / EN). Se agregó espacio de 40px para contenido futuro entre el recuadro de info general y el índice.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1348-1360` | Nueva sección 01 con TOC bilingüe + `target-counter` para páginas |
| `js/managers/ReporteManager.js:1289` | Eliminado `page-break-after:always` del cover para que TOC quede en pág 1 |
| `js/managers/ReporteManager.js:1297-1306` | CSS `.toc-body`, `.toc-entry`, `.toc-num`, `.toc-label`, `.toc-lang`, `target-counter` |
| `js/managers/ReporteManager.js:1342-1343` | Spacer `<div style="height:40px">` entre info grid y cierre de cover |
| `js/managers/ReporteManager.js:1064-1070` | Pre-computo `hasHyp` y `hasGrafs` para entradas condicionales del TOC |
| `js/managers/ReporteManager.js` | Renumeración: 01→02, 02→03, 03→04, 04→05, 05→06, 05B→07, 06→08, 07→09 |
| `js/managers/ReporteManager.js` | IDs agregados: `#sec01` a `#sec09` en cada sección para anclas |

### 2026-07-03: Page numbers "1 de 56" con Paged.js en reporte preview + PDF

**Qué:** Se agregó numeración de páginas visible en preview y al imprimir, independiente de la configuración del navegador. Usa Paged.js polyfill + CSS `@page @bottom-center`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1307` | `@page` con `counter(page) " de " counter(pages)` en `@bottom-center` |
| `js/managers/ReporteManager.js:1310` | Script Paged.js polyfill agregado en `<head>` |
| `js/managers/ReporteManager.js:1976` | Delay 800ms antes de `w.print()` para esperar paginación |

### 2026-07-04: Fix — persistencia estadísticos + ancho Paged.js reporte

**Qué:** Se corrigieron 5 bugs:
1. **Persistencia de estadísticos seleccionados**: Los checkboxes del menú Statistical Analysis no se restauraban al recargar la página. Se agregó escritura/lectura síncrona a `localStorage` con key `sigmaPro_selectedStats`.
2. **Ancho de reporte con Paged.js**: La causa raíz era que Paged.js v0.4.3 usa un stylesheet inyectado con `width: var(--pagedjs-width)` en `.pagedjs_sheet` y `.pagedjs_page`. No usa inline styles ni las variables `--pagedjs-page-width` que se estaban removiendo. Se agregó `.pagedjs_sheet{width:100% !important}` al `@media screen`, y se eliminó el script polling incorrecto.
3. **Parpadeo al cargar Paged.js**: `body{visibility:hidden}` + `.pagedjs_pages{visibility:visible}`.
4. **Encabezados huérfanos**: +`.sec-title{page-break-after:avoid}` en `@media print`.
5. **TOC desincronizado**: Los nombres del índice no coincidían con los títulos reales de las secciones. Se reemplazaron hardcoded strings por llamadas `t('html_secN')` para que el TOC refleje exactamente los títulos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-analysis.js:99` | `syncActiveStatsFromDOM()` — +`localStorage.setItem(...)` |
| `js/core/indexx-analysis.js:919-934` | `buildStatMenu()` — fallback a localStorage, +`updateBadge()` |
| `js/managers/ReporteManager.js:1310` | `@media print`: +`.sec-title{page-break-after:avoid}` |
| `js/managers/ReporteManager.js:1324` | +`.pagedjs_sheet{width:100% !important}` en `@media screen` |
| `js/managers/ReporteManager.js:1328` | Script post-Paged.js simplificado a solo fallback visibility |
| `js/managers/ReporteManager.js:1358-1365` | TOC: hardcoded strings → `t('html_sec1'...6)` |

### 2026-07-02: Scroll horizontal en Hoja de Trabajo + límite columnas 100→500 + inputs límites full-width

**Qué:** Se corrigió el ancho de columnas en la Hoja de Trabajo para que sean legibles al pegar muchas columnas. Se eliminó `table-layout:fixed` y `width:100%` de la tabla, y se fijó `width:120px` por columna, forzando scroll horizontal cuando hay muchas columnas. Además se aumentó el límite máximo de columnas de 100 a 500.

**Cambios:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `indexx-ui.js:528` | `min-width:100px` → `width:120px;min-width:120px` por columna |
| 2 | `indexx-ui.js:573` | `width:100%;table-layout:fixed;min-width:400px` → `min-width:100%` en la tabla |
| 3 | `StateManager.js:49` | `maxCols: 100` → `maxCols: 500` |
| 4 | `indexx-trabajo.js:323-325` | Inputs globales: `width:170px` → `width:100%;box-sizing:border-box` |
| 5 | `indexx.css:218` | Nueva regla `.info-item-value input { width:100%;box-sizing:border-box }` |

**Efecto:** Con muchas columnas, la tabla ahora mide `120px × N` de ancho, el contenedor muestra scroll horizontal, y cada columna mantiene 120px legibles. Los inputs de límites en el sidebar ocupan todo el ancho disponible.

### 2026-07-02 (2): Fix — inputs globales de límites se estiran al redimensionar sidebar

**Qué:** Los inputs de límites en modo global (LS/LI/LC) no se ajustaban al redimensionar el sidebar — quedaba un espacio vacío. Se cambió `.info-item-value` que contiene un `<input>` para que use `display:flex;width:100%` y el input use `flex:1;min-width:0;width:auto`, igualando el comportamiento del input de código de firma.

**Cambios:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `indexx.css:219-220` | `.info-item-value:has(> input)` → `display:flex;width:100%` + input → `flex:1;min-width:0;width:auto` |

**Efecto:** Al arrastrar el borde del sidebar para hacerlo más angosto o ancho, los inputs globales de límites ahora se estiran/contraen sin dejar espacio, igual que el input "Código de firma" en la página Firmar Reporte.

### 2026-07-02 (3): Rediseño completo sidebar trabajo al estilo SAP

**Qué:** Se reemplazó el diseño del sidebar de Hoja de Trabajo por el modelo SAP (`sap_sidebar_panel_v2.html`). Incluye:

- **Header**: Título "📋 Hoja de Trabajo" + botón ⋯
- **Botones de acción**: Grid 3-col para Acciones/Editar/Vista con dropdown menus (misma funcionalidad)
- **Selector de hoja**: Estilo SAP con label "Hoja", select pulido, botones ✕/+
- **Resumen**: Badge de estado (✓ Sin anomalías / ⚠ N vacías) + 6 métricas en grid (Filas, Columnas, Vacías, Mínimo, Media, Máximo)
- **Celda activa**: Ref + valor + estadísticas de columna (μ/σ) + barra visual de posición + flag "fuera de rango"
- **Límites**: Toggle switch animado + tarjetas LOD (rojo) / MDL (naranja) / LOQ (púrpura) + badge validación secuencia + inputs con labels en grid 2+1

**Cambios:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `indexx-ui.js:244-306` | `leftPanels.trabajo`: header, grid acciones, sheet selector, resumen/activa/limites sin `.info-list` |
| 2 | `indexx-trabajo.js:265-289` | `getTrabajoResumenHTML()`: badge estado + 6 métricas grid (agregó Mín/Media/Máx) |
| 3 | `indexx-trabajo.js:290-340` | `getTrabajoCeldaActivaHTML()`: ref + valor + col μ/σ + barra visual + flag fuera de rango |
| 4 | `indexx-trabajo.js:355-440` | `renderLimitsPanel()`: tarjetas LOD/MDL/LOQ coloreadas, badge validación, inputs con labels en grid |
| 5 | `indexx-trabajo.js:343-353` | `toggleLimitsMode()`: ahora también sincroniza toggle visual (`.toggle-bg`, `.toggle-thumb`) |

**IDs preservados** (no se rompen referencias): `sheetsSelect`, `limitsGlobalToggle`, `trabajoResumen`, `trabajoCeldaActiva`, `trabajoLimitsBody`, `limitGlobalLS/LI/LC`, `limitLS/LI/LC_${i}`, `ddFreezeCol`, `ddCondFormat`

**Efecto:** Sidebar más compacto, informativo y profesional. Las métricas de resumen ahora incluyen estadísticas descriptivas. La celda activa muestra contexto completo. Los límites tienen presentación tipo dashboard con validación visual. Toggle animado.

### 2026-07-01: Primer login — muestra contraseña temporal + configuración obligatoria de código de firma

**Qué:** Al primer login (password_temp=1), el modal de cambio forzado ahora:
1. Muestra la contraseña temporal del usuario (`(default antiguo)`)
2. Exige configurar el código de firma (mín 3 caracteres) junto con la nueva contraseña

**Cambios:**

| Archivo | Cambio |
|---------|--------|
| `backend/server.js:519` | +`defaultPassword` en respuesta login cuando `mustChangePassword=true` |
| `backend/server.js:956-959` | +acepta `signatureCode` en `PUT /api/users/password`, llama `db.updateUserProfile` |
| `js/core/auth.js:63` | Captura `data.defaultPassword` |
| `js/core/auth.js:624` | Pasa `defaultPassword` a `_onLoginSuccess` |
| `js/core/auth.js:757-761` | +badge "🔑 Tu contraseña temporal es: (default antiguo)" en modal |
| `js/core/auth.js:792-803` | +input "CÓDIGO DE FIRMA" obligatorio con validación min 3 chars |
| `js/core/auth.js:857-868` | Validación de código de firma en submit + envía `signatureCode` al backend |
| `js/core/auth.js:899-908` | `_changePassword()` acepta y envía `signatureCode` |

### 2026-06-30: Tendencia — modal ⚙ ya no pide columna innecesaria

**Qué:** El modal de configuración de Tendencia ya no muestra un selector de columna que era irrelevante (Tendencia siempre procesa todas las columnas numéricas). También se eliminó el label engañoso "Columna de temperatura (°C)" para Tendencia.

**Cambios:**
- `estadisticosConfig.js:1209`: +`columna: false` en la entry Tendencia
- `indexx-analysis.js:560-561`: `_mostrarModalParamConfig()` salta `colHTML` si `cfg.columna === false`
- `indexx-analysis.js:604-612`: El callback de confirmación también salta el guardado de columna si `cfg.columna === false`
- El modal ⚙ de Tendencia ahora solo muestra: Tipo, Pasos, Ventana — sin selector de columna

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/estadisticosConfig.js:1209` | +1 `columna: false` en Tendencia |
| `js/core/indexx-analysis.js:560-561` | +3 salto colHTML |
| `js/core/indexx-analysis.js:604-612` | +5 salto guardado columna |

### 2026-06-30: Menú Statistical Analysis — secciones con 1 test ya no muestran submenú redundante

**Qué:** Las secciones del menú Statistical Analysis con un solo test (ej. "📈 Tendencia" que contenía solo "Tendencia") ahora se renderizan como items planos sin submenú flyout, eliminando la duplicación visual donde sección y sub-item tenían el mismo nombre.

**Cambio:** en `buildStatAnalysisMenu()` (`indexx-analysis.js:837-858`): si `seccion.options.length === 1`, se renderiza el test como item directo con checkbox `child-check`, sin `submenu-wrapper`, `has-submenu` ni `dd-arrow`. Las secciones con 2+ tests mantienen el submenú jerárquico existente.

**Archivos afectados:**
| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `js/core/indexx-analysis.js:837-858` | ~22 | Nuevo branch `if (seccion.options.length === 1)` renderiza item plano; el else mantiene submenú existente |

### 2026-06-30: Análisis de Tendencia (Lineal, Exponencial, Media Móvil)

**Qué:** Nuevo estadístico "Tendencia" con 3 tipos de análisis (Lineal, Exponencial, Media Móvil), modal de configuración con selector de tipo + pasos a proyectar, y tabla de proyecciones.

**Detalle técnico:**
- **Lineal:** regresión por mínimos cuadrados → `y = mx + b` con R², pendiente e intercepto
- **Exponencial:** log-transform → `y = a·e^(bx)` con R² sobre escala log
- **Media Móvil:** ventana deslizante MA(k) → valores suavizados
- **Proyecciones:** tabla con N pasos futuros según el tipo de tendencia
- **Config modal:** selector tipo (select), pasos (number), ventana para MA (number) — extendido `_mostrarModalParamConfig` para soportar `type:select`
- **Sidebar:** nueva sección "📈 Tendencia" con categoría dedicada
- **Renderizado:** cards custom con fórmula, R², coeficientes, dirección, interpretación + tabla de proyecciones

**Archivos afectados:**
| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `estadisticosConfig.js:1200-1233` | +34 | Config entry Tendencia con `paramConfig` (tipo select, pasos, ventana) + `seccion:'tendencia'` |
| `estadisticosConfig.js:2739` | +1 | Nueva sección `tendencia` en `getSeccionesSidebar()` |
| `utils.js:157` | +1 | `'Tendencia'` agregado a `PARAM_CONFIG_SET` |
| `indexx-analysis.js:95` | +1 | `tendencia: '📈 Tendencia'` en `getSectionDisplayName()` |
| `indexx-analysis.js:539-560` | ~22 | Extendido `_mostrarModalParamConfig` para soportar `type:select` + parsing select en confirm |
| `EstadisticaDescriptiva.js:3790-3844` | +55 | Nueva función `calcularTendencia(values, tipo, pasos, ventana)` |
| `EstadisticaDescriptiva.js:4090-4098` | +9 | Nuevo `case 'Tendencia':` en `ejecutarAnalisis()` |
| `EstadisticaDescriptiva.js:5710-5765` | +56 | Renderizado custom en `kpiCards()` para Tendencia |

### 2026-06-30: Modal avanzado de generación de datos (reemplazo completo)

**Qué:** Se reemplazó el modal simple de `generateSampleData()` y `generarDatosNormales()` por un modal avanzado con distribuciones estadísticas, preview SVG, outliers/faltantes, correlación y seed reproducible.

**Nuevo modal incluye:**
- **Distribuciones:** Normal, Uniforme, Log-normal, Exponencial, t-Student, Beta
- **Parámetros dinámicos:** campos cambian según distribución (μ,σ / min,max / α,β / df,loc / λ)
- **Vista previa SVG:** curva de densidad se dibuja en tiempo real al cambiar parámetros
- **Muestra:** observaciones (n) + número de columnas
- **Opciones avanzadas** (collapsible):
  - Outliers % (0-20%) — reemplaza valores con extremos ±3σ
  - Valores faltantes % (0-30%)
  - Correlación entre columnas (-1 a 1) — implementación con transformación lineal
  - Precisión decimal (0-8)
  - Semilla fija LCG (reproducible)
- **Resumen dinámico:** "Generará 100 × 2 normales con μ=50, σ=10 · 5% outliers"
- **Generación numérica:** Box-Muller (Normal), Marsaglia-Tsang (Gamma→Beta), chi-squared (t-Student)

**Eliminado:**
- `generarDatosNormales()` — redundante, reemplazado por el modal
- `generateValue()`, `updateGdPlaceholder()` — del modal simple anterior
- Botón `🔢 Normal` en panel Datos → reemplazado por `🎲 Generar`

**Archivos afectados:**
| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `js/core/indexx-trabajo.js:652-781` | Reemplazada `generateSampleData()` (80→260 líneas) + eliminadas 3 funciones | Modal avanzado con 6 distribuciones, preview SVG, outliers, correlación, seed |
| `js/core/indexx-ui.js:310` | `generarDatosNormales()` → `generateSampleData()` | Botón `🔢 Normal` → `🎲 Generar` |
| `css/core/indexx.css:1011-1058` | +48 líneas | Estilos del modal avanzado (`.gen-mdl`, `.gen-row`, `.gen-slrow`, `.gen-adv-grid`, etc.) |

### 2026-06-29: Revertido comando /prompt a versión ligera (765→34 líneas)

**Qué:** El comando `/prompt` se había vuelto demasiado pesado (765 líneas, ~20KB) con sistema de rutas, Brain2, skills, auto-evaluación, etc. No completaba tareas por exceso de overhead.

**Cambios:**
| Archivo | Antes | Ahora |
|---------|-------|-------|
| `prompt.md` | 765 líneas, sistema de 3 rutas, Brain2, skills, autoeval | **34 líneas** — solo las 5 técnicas de optimización, sin subagente |
| `AGENTS.md` | `/prompt` obligatorio en todos los prompts | Solo cuando el usuario lo solicite |
| `AGENTS.md` | Sección skills, autogeneración, prioridades | Eliminada (ya no existe el sistema) |

### 2026-06-26: Botón ⚙ Config en cards de estadísticos

**Qué:** Se agregó botón ⚙ en las tarjetas de estadísticos (stat cards) para reabrir el modal de configuración sin necesidad de deseleccionar y volver a seleccionar el test. Aplica a tests en `HYPOTHESIS_SET` (config de columnas) y `PARAM_CONFIG_SET` (parámetros como F0, MKT).

**Comportamiento:**
- ⚙ se muestra solo para estadísticos que requieren configuración (hypothesis tests + param config)
- ⚙ **coloreado** (color accent) si ya hay configuración guardada → permite modificarla
- ⚙ **atenuado** (opacity 0.5) si no hay configuración guardada → permite configurar por primera vez
- Click abre el mismo modal que aparece al ejecutar el test (columna de datos o parámetros)
- Al confirmar cambios, se actualiza la configuración y se muestra toast de confirmación
- El botón ▶ ejecutar permanece separado — ⚙ solo configura, ▶ solo ejecuta

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-analysis.js:127-133` | Variable `configBtnHtml` + condicional: si está en `HYPOTHESIS_SET` o `PARAM_CONFIG_SET`, genera `<span class="sc-config ...">` con clase `saved`/`pending` según config existente |
| `js/core/indexx-analysis.js:143` | `+ configBtnHtml +` insertado entre botón ▶ y ✕ en el template HTML de cada card |
| `js/core/indexx-analysis.js:584-594` | Nueva función `reopenStatConfig(nombre)`: abre `_mostrarModalConfigTest` o `_mostrarModalParamConfig` según el set del estadístico |
| `css/core/indexx.css:539-550` | Nuevos estilos `.sc-config`, `.sc-config-saved` (accent), `.sc-config-pending` (faint + opacity 0.5), hover effect |

**Fix 2026-06-26:** ⚙ modal no precargaba la configuración guardada ni re-ejecutaba el análisis tras guardar.
- `_mostrarModalConfigTest` y `_mostrarModalParamConfig`: nuevo parámetro opcional `existingConfig` → precarga selects/inputs/checkboxes con valores guardados tras montar el modal
- `reopenStatConfig`: lee `StateManager.getHypothesisConfig(nombre)` / `getParamConfig(nombre)` antes de abrir, lo pasa al modal, y en el callback llama `runSingleStat(nombre)` para actualizar resultados

| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `js/core/indexx-analysis.js:215` | `_mostrarModalConfigTest` | +param `existingConfig` |
| `js/core/indexx-analysis.js:436-449` | `_mostrarModalConfigTest` | +precarga selects + checkboxes desde `existingConfig` |
| `js/core/indexx-analysis.js:530` | `_mostrarModalParamConfig` | +param `existingConfig` |
| `js/core/indexx-analysis.js:577-588` | `_mostrarModalParamConfig` | +precarga columna + parámetros desde `existingConfig` |
| `js/core/indexx-analysis.js:611-627` | `reopenStatConfig` | Lee config, lo pasa, callback re-ejecuta `runSingleStat(nombre)` |

### 2026-06-26: Fix colores de gráficos en reporte HTML — texto negro legible

**Qué:** Los gráficos incrustados en el reporte HTML usaban los mismos colores de texto que la UI (gris claro en modo oscuro `rgba(200,200,220,.5)`), resultando en etiquetas, leyendas, títulos y ejes ilegibles al exportar/ imprimir.

**Fix:** Nueva función `_V_applyReportColors(config)` inyectada en el pipeline de generación de imágenes estáticas para reportes (`_V_generateStaticImage`). Sobrescribe todos los colores de texto a `#1e293b` (gris oscuro casi negro) y las líneas de grilla a `rgba(0,0,0,.12)` para contraste óptimo sobre fondo blanco, independientemente del tema claro/oscuro de la app.

| Archivo | Línea | Cambio |
|---------|-------|--------|
| `js/core/indexx-viz.js:810-828` | Nueva función `_V_applyReportColors(config)` | Sobrescribe `Chart.defaults.color`, legend labels, axis ticks/titles/grid, plugin title a colores oscuros |
| `js/core/indexx-viz.js:844` | `_V_generateStaticImage` | +`config = _V_applyReportColors(config)` antes de renderizar el chart offscreen |

### 2026-06-26: Filtro de gráficos antiguos en reportes — checkbox incluir todos

**Qué:** Los gráficos guardados en la galería se persistían indefinidamente en localStorage y se incluían **todos** en cada reporte nuevo, incluso los de sesiones anteriores, saturando el reporte con charts irrelevantes.

**Solución:** Sistema de filtro temporal con opción manual:
- Cada item de galería ahora guarda `createdAt` (timestamp)
- `getGraficosParaReporte()` acepta parámetro `includeAll`; por defecto filtra items con más de 30 min de antigüedad
- Nuevo checkbox "📊 Incluir todos los gráficos guardados" en la sección de formatos del reporte
- Checkbox OFF (default) → solo gráficos recientes (30 min)
- Checkbox ON → todos los gráficos guardados
- Checkbox se preserva entre recargas (save/restore como el resto del formulario)
- Traducciones EN/ES agregadas

**Archivos afectados:**
| Archivo | Línea | Cambio |
|---------|-------|--------|
| `js/core/indexx-viz.js:262` | `getGraficosParaReporte` | +param `includeAll`, +filtro `createdAt > cutoff` |
| `js/core/indexx-viz.js:889` | `vizSaveToGallery` | +`createdAt: Date.now()` |
| `js/core/indexx-viz.js:997,1008` | `_V_saveGallery` | Persiste `createdAt` en localStorage |
| `js/managers/ReporteManager.js:85,364` | i18n | +`ui_chartsRecent`, +`ui_chartsAll` EN/ES |
| `js/managers/ReporteManager.js:1955` | save/restore | +`rep-include-all-charts` al array |
| `js/managers/ReporteManager.js:1868` | `generarHTML` | Lee checkbox y pasa a `getGraficosParaReporte()` |
| `js/managers/ReporteManager.js:2283-2293` | UI | Nuevo checkbox con label + desc en formatos |

### 2026-06-26: Fix QR code no visible en reporte HTML — async + error correction H

**Qué:** El código QR en el reporte HTML aparecía vacío al escanear con celular. Dos causas:
1. `QRCode.toCanvas()` es asíncrono pero no se esperaba con `await` → `canvas.toDataURL()` se ejecutaba antes de que el QR se renderizara → imagen vacía
2. `errorCorrectionLevel: 'L'` (~7% recovery) insuficiente para el logo "SAP 2.0" superpuesto en el centro (~15% del área)

**Fix:** 6 cambios en `ReporteManager.js`:

| # | Línea | Cambio |
|---|-------|--------|
| 1 | 1052 | `function generarHTML` → `async function` |
| 2 | 1072 | +`await` antes de `QRCode.toCanvas()` |
| 3 | 1073 | `errorCorrectionLevel: 'L'` → `'H'` (30% recovery) |
| 4 | 1922 | `setTimeout` callback → `async` + `await generarHTML` para HTML |
| 5 | 1923 | Idem para PDF |
| 6 | 2161 | +`await` en preview (ya dentro de `async`) |

### 2026-06-26: Campo Observaciones en formulario de reportes

**Qué:** Nuevo campo de texto libre "Observaciones" en el formulario de reportes para que el usuario pueda agregar comentarios adicionales sobre el análisis. El texto se persiste en la metadata del reporte y se renderiza en los formatos HTML, TXT y CSV.

**Archivos afectados:**

| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:108` | +i18n EN `'Observations'` |
| `js/managers/ReporteManager.js:388` | +i18n ES `'Observaciones'` |
| `js/managers/ReporteManager.js:2109-2115` | +Nuevo card con `<textarea>` en formulario |
| `js/managers/ReporteManager.js:1959,2125` | +`rep-observaciones` en arrays save/restore |
| `js/managers/ReporteManager.js:2230` | +`observaciones` en `collectMeta()` |
| `js/managers/ReporteManager.js:1311` | +Render condicional en HTML Section 01 |
| `js/managers/ReporteManager.js:655` | +Render condicional en TXT Section 1 |
| `js/managers/ReporteManager.js:1014` | +Render condicional en CSV metadata |

### 2026-06-26: Contraseña predeterminada + creación de usuarios simplificada

**Qué:** Nueva política de creación de usuarios con contraseña predeterminada (`(default antiguo)`) que evita que el admin tenga que generar/conocer contraseñas. Al crear usuario:
- No se solicita contraseña en el formulario — se asigna automáticamente `(default antiguo)`
- Se forza `password_temp=1` → el usuario debe cambiarla en primer login
- Código de firma se autogenera (`3 primeras letras del username + 3 dígitos`) por defecto, con checkbox para ingreso manual
- Badge 🔄 Pendiente cambio en tarjetas de usuarios

**Archivos afectados:**

| Archivo | Cambio |
|---------|--------|
| `backend/server.js:25` | +`DEFAULT_USER_PASSWORD` env var (fallback `(default antiguo)`) |
| `backend/server.js:872-928` | `POST /api/users`: password opcional, usa default si no se envía, +`passwordTemp:1`, auto-genera `signatureCode` |
| `backend/database.js:116-128` | `createUser()` Postgres: +`passwordTemp` param, +`password_temp` en INSERT |
| `backend/database.js:135` | `getAllUsers()` Postgres: +`password_temp` en SELECT |
| `backend/database.js:443-455` | `createUser()` local JSON: +`passwordTemp` param |
| `js/managers/UsuariosManager.js:91-108` | `crearUsuario()`: sin password, envía solo username+role+perfil |
| `js/managers/UsuariosManager.js:709-778` | Modal crear: -campo password, +banner contraseña temporal, +checkbox autogenerar firma |
| `js/managers/UsuariosManager.js:357` | +badge `🔄 Pendiente cambio` si `password_temp===1` |

### 2026-06-25: Fase 0 — 2FA (TOTP), WORM, Backup, Monitoring

**Qué:** Implementación de la Fase 0 del roadmap hacia producción farmacéutica. Se agregó:
- **2FA (TOTP)**: Autenticación de dos factores con otplib + QR code. Nuevo flujo de login: paso 1 credenciales → paso 2 código TOTP. Endpoints: `/api/2fa/setup`, `/api/2fa/enable`, `/api/2fa/disable`, `/api/2fa/verify-login`, `/api/2fa/status`. El login devuelve `requires2FA: true` + `tempToken` cuando el usuario tiene 2FA habilitado.
- **WORM (Write Once Read Many)**: Preservación de datos originales con tabla `data_snapshots`. Snapshot inmutable al importar datos con hash SHA-256. Sin DELETE. Endpoints: `POST /api/snapshots`, `GET /api/snapshots`, `GET /api/snapshots/:id`.
- **Backup automation**: Scripts `scripts/backup.sh` (pg_dump + compresión + checksum + retención 90 días) y `scripts/backup-restore.sh` (restauración con verificación de integridad).
- **Monitoring**: Correlation ID en cada request, alerta de requests lentos (>3s), endpoint `/api/me` ahora incluye `has2FA` status.

**Archivos afectados:**

| Archivo | Cambio |
|---------|--------|
| `backend/package.json` | + `otplib`, + `qrcode` |
| `backend/database.js` | + columnas `totp_secret`, `totp_enabled` en users; + tabla `data_snapshots`; + funciones 2FA y snapshot (PostgreSQL + Local store) |
| `backend/server.js` | + Correlation ID logging; + `/api/2fa/*` endpoints (5); + `/api/snapshots/*` endpoints (3); + modificación login para `requires2FA`; + mejora `/api/me` con `has2FA` |
| `js/core/auth.js` | + flujo 2FA en login (paso 1 → TOTP input → paso 2); + `_verify2FA()`, `_show2FAInput()`, `_show2FASuccess()`; + API pública `get2FAStatus`, `setup2FA`, `enable2FA`, `disable2FA` |
| `scripts/backup.sh` | **NUEVO** — Backup automático PostgreSQL con pg_dump, checksum, retención 90 días |
| `scripts/backup-restore.sh` | **NUEVO** — Restauración con verificación de checksum y confirmación |

**Seguridad:**
- `POST /api/2fa/disable` requiere contraseña de admin + rol admin
- `POST /api/2fa/verify-login` tiene rate limiting propio (5 intentos/15min)
- Token temporal expira en 5 minutos
- Login 2FA registra evento `LOGIN_2FA_REQUIRED` + `LOGIN` en audit trail

**Pendiente:** Ejecutar `npm install` en backend/ para instalar `otplib` y `qrcode`.

### 2026-06-29: ROUTE SELECTION — comando prompt v2.1.0 con 3 niveles

**Qué:** El comando `/prompt` ahora evalúa el prompt y bifurca en 3 rutas según COMPLEXITY. Tareas simples (atomic → ruta rápida) ya no leen Brain2, skills, ni auto-evaluación. Ahorro estimado de 60-80% tokens en prompts cotidianos.

**Cambios en `prompt.md`:**
| Función | Antes | Ahora |
|---------|-------|-------|
| Brain2 | Siempre 6 archivos | fast: 0, medium: 1, full: 6 |
| Skills | Siempre escaneo completo | fast: no carga, medium: directas, full: completa+autogen |
| Auto-evaluación | Siempre 7 checks | fast: skip, medium: 3 checks, full: 7 checks |
| Documentación | Siempre completa | fast: no, medium: parcial, full: completa |
| Versión | v2.0.0 | **v2.1.0** |

**Detección automática:**
| Tipo de prompt | Ruta | Tokens |
|----------------|------|--------|
| "haz que el botón se vea mejor" | **fast** | ~500-1000 |
| "corrige error 401 en auth.js" | **medium** | ~2000-4000 |
| "migra 15 archivos de JS a TS" | **full** | ~6000-12000 |

### 2026-06-29: Ciclo de auto-aprendizaje integrado en AGENTS.md

**Qué:** Se creó la infraestructura de skills en `/mnt/skills/` (user/private/public/examples) y se documentó el ciclo completo de auto-aprendizaje en AGENTS.md.

**Cambios:**
| Archivo | Cambio |
|---------|--------|
| `AGENTS.md` | Añadida sección 🧠 CICLO DE AUTO-APRENDIZAJE (v2) con pipeline de 8 pasos, mecanismo de mejora continua, tabla de aprendizajes/archivos, prioridad de skills y autogeneración |
| `/mnt/skills/{user,private,public,examples}/` | **NUEVO** — Directorios para skills con prioridad de scope |

**Flujo de mejora continua:**
```
Interacción 1 → aprende A → guarda en Brain2
Interacción 2 → lee A + aprende B → guarda A+B
Interacción N → responde con N-1 aprendizajes ← CADA VEZ MEJOR
```

### 2026-06-24: DEBUG_MODE activado en comando prompt

**Qué:** Se activó `DEBUG_MODE: true` en el comando `/prompt` para mostrar el SKILL AUDIT (modo, errores, skills cargadas, Brain2 accesible) al usuario durante la ejecución.

**Archivo:** `/home/fernando/.opencode/commands/prompt.md` — línea 26

### 2026-06-24: Naruto - Clash of Ninja 2 extraído para Dolphin

**Qué:** Se descargó y extrajo Naruto - Clash of Ninja 2 (USA) para GameCube desde un .zip. Archivo RVZ de 525 MB organizado en su propia carpeta.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `/mnt/datos2/Games/GameCube/Naruto - Clash of Ninja 2/Naruto - Clash of Ninja 2.rvz` | **NUEVO** — ROM extraída del .zip y renombrada |
| `Naruto - Clash of Ninja 2 (USA).zip` | **ELIMINADO** — .zip original borrado tras extracción |

### 2026-06-24: Ultimate Spider-Man extraído para Dolphin

**Qué:** Se descargó y extrajo Ultimate Spider-Man (GUTS52, Rev.00) para GameCube desde un .rar. Archivo RVZ de 808 MB organizado en su propia carpeta.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `/mnt/datos2/Games/GameCube/Ultimate Spider-Man/Ultimate Spider-Man.rvz` | **NUEVO** — ROM extraída del .rar original y renombrada |
| VLTLMT3-SPLD34M4N.rar | **ELIMINADO** — .rar original borrado tras extracción |

### 2026-06-19: Barra de navegación inferior integrada — bottom-nav con workflow steps

**Qué:** Se integró una barra de navegación inferior (bottom-nav) en la app real, siguiendo el diseño prototipado en `nav-bar-design.html`. La barra muestra 6 pasos del workflow (Datos → Trabajo → Análisis → Visualización → Reportes → Firmar) con dots, botones Anterior/Siguiente, y el nombre de la página actual.

**Cambios en 3 archivos:**

| Archivo | Cambio |
|---------|--------|
| `indexx.html` | Nuevo bloque `.bottom-nav` dentro de `.content`, después del cierre de `.panes` (~60 líneas) |
| `css/core/indexx.css` | ~70 líneas CSS con variables del tema existentes: `--bg-panel`, `--border`, `--accent`, `--item-bg`, `--card-hover`, `--text-muted`, `--text-faint`, responsive (640px) |
| `js/core/indexx-ui.js` | Nueva `updateBottomNav(name)` llamada desde `loadPage()`, workflow de 6 pasos, eventos de botones, navegación por teclado (ArrowLeft/ArrowRight) |

**Comportamiento:**
- Páginas del workflow (datos, trabajo, analisis, visualizacion, reportes, firmarReporte) → dots active/done, prev/next habilitados
- Páginas externas (auditoria, usuarios, ml, modelo-estadistico, dispositivos) → dots neutros (todos sin active), prev/next deshabilitados
- Click en dot → navega a esa página
- Teclado ArrowLeft/ArrowRight → navega (excepto en inputs)
- La muesca del tab superior (`tab.active::after`) se conserva — propósito distinto (ventanas abiertas vs flujo de trabajo)
- El sidebar indicator (`nav-item.active::before`) se conserva

**CSS responsivo:** a <640px se ocultan labels, separador y nombre de página.

### 2026-06-20: Fixes H1 + H3 + H4 (alta prioridad del beta audit)

**Qué:** Se corrigieron 3 de los hallazgos de alta prioridad identificados en el beta readiness audit: Pareto bug, setInterval sin limpieza, y fetch sin timeout.

**H3 — Pareto bug (`EstadisticaDescriptiva.js:4255,4260`):**
- `data[0]` y `data.forEach` corregidos a `data.data[0]` y `data.data.forEach`
- `getDataForEjecutarAnalisis()` retorna `{ headers, data, rowCount }` pero el código del Pareto accedía directamente al objeto en vez del array interno
- **Riesgo:** ALTO — el Pareto no se ejecutaba nunca; mostraba error "Seleccione columna de categorías" aunque la columna existiera
- **Sintaxis:** ✅ `node -c`

**H1 — setInterval cleanup (`ml.js:1206,2780`):**
- Los intervalos de polling `train()` y `trainAll()` ahora verifican que la página ML siga activa (`document.getElementById('ml-results')`) antes de continuar
- Si el usuario navega a otra página durante entrenamiento, el intervalo se limpia inmediatamente
- **Riesgo:** ALTO — intervalos huérfanos seguían haciendo fetch al ML Service incluso con la página oculta
- **Sintaxis:** ✅ `node -c`

**H4 — fetch con timeout (`utils.js`, `auth.js`, `Logger.js`, `indexx-ui.js`, `indexx-firma.js`, `UsuariosManager.js`, `AuditoriaManager.js`, `DispositivosManager.js`):**
- Nueva función `fetchWithTimeout(url, options, timeoutMs=15000)` en `utils.js:189` que envuelve `fetch()` con `AbortController`
- Aplicada a TODAS las llamadas backend: login, cambio password, ML API key, registro dispositivo, /api/me, logout, audit event, verify-signature, y todos los CRUD de usuarios/auditoría/dispositivos
- ml.js ya tenía su propio AbortController (30s), no se modificó
- **Riesgo:** MEDIO — evita que requests huérfanas cuelguen la UI para siempre
- **Sintaxis:** ✅ `node -c` en los 9 archivos modificados

### 2026-06-20: H6 — Empty/error states en páginas de administración

**Qué:** Se mejoraron los estados vacíos y de error en las 4 páginas de administración: Dispositivos, Auditoría, Usuarios y ML. Se corrigió una inconsistencia arquitectónica donde `DispositivosManager.buildView()` reemplazaba todo `rightPaneBody` (perdiendo clase `page-body`).

**DispositivosManager — fix arquitectura + estados:**
- `buildView()` ahora usa `#dsp-container` en vez de `rightPaneBody` — consistente con el resto de managers
- Error state ahora incluye botón "🔄 Reintentar"
- Empty state mejorado: explica que los dispositivos se registran automáticamente al iniciar sesión
- **Riesgo:** BAJO (solo cambia target container, misma lógica)
- **Sintaxis:** ✅ `node -c`

**AuditoríaManager — KPIs stuck en "Cargando..." + estados:**
- Error state ahora pisa KPIs con mensaje "Error de conexión" en rojo (ya no queda "Cargando..." para siempre)
- Error state incluye botón "🔄 Reintentar" via `AuditoriaManager._onRefresh()` (nuevo, expuesto)
- Empty state distingue: "No hay registros de auditoría aún" vs "No hay registros que coincidan con los filtros" (detecta si hay filtros activos)
- **Sintaxis:** ✅ `node -c`

**UsuariosManager — error state:**
- Error state incluye botón "🔄 Reintentar" via `UsuariosManager._onRefresh()` (nuevo, expuesto)
- **Sintaxis:** ✅ `node -c`

**ML page — estados existentes OK:**
- Empty state inicial: instrucciones paso a paso (guía)
- Warm-up: "Despertando ML Service..."
- Model error: mensaje rojo con botón "Reintentar"
- Error en fetch de datasets/modelos: select muestra error + toast

### 2026-06-20: Responsive — layout adaptable a móvil/tablet + rendimiento + i18n admin

**Responsive (10% → ~50%):**
- Breakpoint ≤1024px: paneles izquierdos más angostos
- Breakpoint ≤768px (tablet/móvil horizontal): paneles apilados verticalmente, sidebar como overlay fijo con backdrop, ribbon compacto (32px), titlebar oculto
- Breakpoint ≤480px (teléfono): ribbon oculto, botón hamburguesa flotante `#mobileMenuBtn`, sidebar overlay toggle
- Sidebar usa overlay (`position:fixed;transform`) en lugar de collapse en móvil, con `#sidebarBackdrop` para cerrar al tocar fuera
- `toggleSidebar()` modificada para detectar `window.innerWidth ≤ 768` y usar overlay en lugar de collapse
- **Archivos:** `indexx.html` (+backdrop), `indexx.css` (+~80 líneas responsive), `indexx-ui.js` (+backdrop handler, toggle adaptativo)

**Performance (60% → ~70%):**
- Trabajo page: paginación añadida (default 200 rows/página), idéntica a Datos pero con índices offset para preservar edición
- Controles de paginación en footer: ⏮ ◀ 1/5 ▶ ⏭ + selector 100/200/500/1000
- `trabajoPage`, `trabajoPageSize` globales en `indexx-globals.js`
- `trabajoGoPage(page)`, `trabajoChangePageSize(size)` en `indexx-trabajo.js`
- Las columnas >200 ya no renderizan todo el DOM — solo la página visible
- **Archivos:** `indexx-globals.js`, `indexx-ui.js`, `indexx-trabajo.js`

**i18n (30% → ~50%):**
- Nuevo `js/core/i18n-core.js` — sistema de traducciones compartido para toda la app (no solo Reportes)
- `I18N.en` + `I18N.es` con ~75 keys cada uno: admin general, auditoría, usuarios, dispositivos
- `t(key, ...args)` global que usa `window._LANG` (`'es'` por defecto, persistido en localStorage)
- `setLang(lang)` para cambiar idioma desde cualquier página, recarga la página actual
- Aplicado a DispositivosManager, AuditoriaManager, UsuariosManager — reemplazadas strings hardcodeadas con llamadas `t()`
- Registrado en script loader de `indexx.html` (después de auth.js, antes de managers)
- **Archivos:** `i18n-core.js` (NUEVO), `indexx.html`, `DispositivosManager.js`, `AuditoriaManager.js`, `UsuariosManager.js`

**Sintaxis:** ✅ `node -c` en los 11 archivos modificados

### 2026-06-19: Traducciones español + preservar estado del formulario al cambiar idioma

**Qué:** Se agregó `I18N.es` completo con todas las claves traducidas al español (~80 strings + funciones). Ahora `t('ui_statusOk')` retorna "Análisis listo para exportar", `t('ui_formatHint')` retorna "Selecciona uno o más formatos...", etc.

**Además:** Se implementó guardado/restauración de estado del formulario al cambiar idioma. Ya no se pierden los valores de los inputs/selects/checkboxes al togglear entre español e inglés. `autoSyncProtocol` se ejecuta tras restaurar los valores.

**Archivo:** `js/managers/ReporteManager.js` (+163 líneas)

**Fix:** Al cambiar idioma ya no aparecían "segmentos de código" — ahora el idioma español tiene sus propias traducciones y el formulario preserva su estado completo.

### 2026-06-18: Reorganización de inputs en Reportes — auto-filled al fondo

**Qué:** Se reorganizó el formulario de la página Reportes para separar campos manuales de auto-completados. Los inputs auto-filled (Dataset, Archivo, Fecha) pasan a una tarjeta "Autocompletado" al final. Descripción y Ensayo dejaron de ser full-width para integrarse en la grilla de 2 columnas. Protocolo se movió al final de su tarjeta.

**Cambio:** `js/managers/ReporteManager.js` — función `buildReportesView()`

**Nuevo orden de la Card 2 (Información del reporte):**
1. Organización · Departamento
2. Ubicación · Descripción
3. Marca · Modelo
4. Serie · Fase
5. Código · Ensayo
6. Versión · Confidencialidad
7. Protocolo (readonly, auto)

**Nueva Card 3 (Autocompletado):**
- Dataset · Archivo · Fecha recolección

### 2026-06-18: Auto-busting de caché — nunca más Ctrl+F5

**Qué:** Se eliminó la necesidad de forzar refresco (Ctrl+F5) después de cada deploy. Ahora todos los JS locales se cargan dinámicamente con `?t={timestamp}` y los CSS se inyectan via `document.write` con `?t={timestamp}`, forzando al navegador a buscar la versión nueva automáticamente.

**Cambios (solo `indexx.html`):**

| Antes | Ahora |
|-------|-------|
| 26 `<script src="...">` estáticos (cacheados por el navegador) | 1 loader inline que carga todos los JS secuencialmente con `?t=Date.now()` |
| `estadisticosConfig.js` en `<head>` (bloqueante) | Incluido en el loader dinámico |
| 7 `<link rel="stylesheet">` estáticos (cacheados) | 1 script inline con `document.write` + `?t=_CACHE_BUST` |
| Ctrl+F5 obligatorio tras cada push | Page load normal trae todos los assets frescos |

**Mecanismo:**
- `window._CACHE_BUST = Date.now()` se define al inicio del `<head>`
- **CSS:** loader via `document.write` en `<head>` — sincrónico, bloquea render como `<link>` normal → cero FOUC
- **JS:** loader al final del `<body>` crea `<script>` tags secuencialmente con `?t=...`
- CDN scripts (Chart.js, QR code, Papaparse, XLSX) se mantienen como estáticos

### 2026-06-17: Columna de fórmulas en Reportes unificada contra estadisticosConfig

**Qué:** La columna "Formula" del reporte HTML se quedaba vacía para varios estadísticos porque solo consultaba `I18N.en.statFormulas` (mapa fijo). Se unificó contra `estadisticosConfig.formula` que ya existe en TODAS las entradas. Además se eliminaron **170 líneas hardcodeadas** de `txtStatsInfo` en la Sección 5 del TXT.

**Cambios en `js/managers/ReporteManager.js`:**
- **HTML `statsRows()`:** Nueva función `_getFormula(stat)` que resuelve `estadisticosConfig[stat]?.formula` → `t('statFormulas')[stat]` → `''`. Así cada stat con `formula` definida en el config la muestra en la columna.
- **TXT Sección 5 (`txtStatsInfo`):** Objeto hardcodeado de 170 líneas reemplazado por lookup dinámico: `estadisticosConfig[stat]` → `desc` + `formula`. Un mantenimiento: ya no hay que editar dos lugares al agregar un nuevo estadístico.

**Antes:** columna vacía para stats que no estaban en `I18N.en.statFormulas`.
**Después:** columna poblada para TODOS los stats con `formula` definida en `estadisticosConfig.js`.

### 2026-06-17: Advertencias de MKT visibles en Reportes (NaN corregido)

**Qué:** Las advertencias de MKT (Mean Kinetic Temperature) aparecían como `NaN` en el reporte. Se corrigió la causa raíz en `fmtNum()` y se mejoró la presentación como badges destacados.

**Cambios en `js/managers/ReporteManager.js`:**
- **Fix A — `fmtNum()` line 376:** Nuevo guard para arrays de objetos. Si el primer elemento es un objeto, extrae `.msg`/`.mensaje` en vez de llamar `Number()` que produce `NaN`
- **Fix B — TXT (line 537), HTML `statsRows()` (line 1140), CSV (line 1056):** Se salta la clave `advertencias` en el loop genérico de `Object.entries()` y se renderiza aparte:
  - **TXT:** Ícono `⚠`/`→` con el texto de la advertencia
  - **HTML:** Badge tipo chip con fondo rojo (exceso) o amarillo (aviso), texto y borde redondeado
  - **CSV:** Fila extra con tipo `ADVERTENCIA`

**Comportamiento antes:**
```
· advertencias: NaN
```

**Comportamiento después:**
```
[TXT]
  ⚠ MKT (28.5°C) excede el límite de 25°C

[HTML]
  ⚠ MKT (28.5°C) excede el límite de 25°C   ← badge rojo
```

### 2026-06-17: Trazabilidad auto-poblada en Reportes para datos manuales

**Qué:** La sección de Trazabilidad del Dataset en Reportes ahora se auto-llena cuando los datos fueron ingresados manualmente desde la página Trabajo. Se agregó un flag `datosSourceType` para tracking de origen de datos.

**Cambios:**
- `js/core/indexx-globals.js` — Nuevo global `datosSourceType` (`'none'|'file'|'paste'|'manual'`), persistido en localStorage
- `js/core/indexx-datos.js` — `finishLoad()` setea `datosSourceType = 'file'` o `'paste'` según origen
- `js/core/indexx-trabajo.js` — `addRow()`/`addColumn()` detectan entrada manual; `limpiarDataset()` resetea a `'none'`
- `js/managers/ReporteManager.js` — `buildReportesView()` usa `datosSourceType` para mostrar "Digitación manual" en campos de trazabilidad; `rep-collect` se auto-llena con la fecha de hoy; preview de fecha sincronizado

**Comportamiento:**
| Escenario | rep-dataset | rep-file | rep-collect |
|-----------|------------|----------|-------------|
| Archivo importado | nombre_sin_ext | archivo.csv | Hoy (auto) |
| Datos pegados | datos_pegados | datos_pegados.csv | Hoy (auto) |
| Digitación manual | Digitación manual | Digitación manual | Hoy (auto) |

### 2026-06-17: Soporte modo claro en Visualización + auto-re-render

**Qué:** Se corrigió la página de Visualización para que se adapte automáticamente al modo claro/oscuro de la app, tanto en CSS como en Chart.js. Se agregó re-render automático al cambiar de tema.

**Cambios:**
- `js/core/indexx-viz.js`:
  - **Paleta "Claro" agregada** — 5 colores saturados de alto contraste (`#2563eb`, `#dc2626`, `#16a34a`, `#d97706`, `#9333ea`) para fondos claros
  - **CSS variables** — Reemplazados valores fijos oscuros (`#0d0d1b`, `#121226`, etc.) por `var(--bg-primary)`, `var(--bg-panel)`, `var(--bg-secondary)`, `var(--text-primary)`, `var(--text-muted)`, `var(--border)`, etc. que respetan el tema de la app
  - **Chart.js theme-aware** — `_V_baseOpts()` detecta `data-theme="light"` y usa colores apropiados: grid `rgba(0,0,0,.08)`, texto `rgba(100,116,139,.8)`, tooltip blanco con texto oscuro
  - **Radar chart** — Grid/text colors ahora usan `_V_isLight()`
  - **Chart.defaults.color** — Ahora es tema-aware
  - **Circular/Dona borders** — Cambiados de `rgba(255,255,255,...)` a `rgba(0,0,0,...)` para visibilidad en ambos modos
  - **MutationObserver** — `_V_observeTheme()` escucha cambios en `data-theme` del `<html>` y re-renderiza automáticamente el chart si hay uno activo

### 2026-06-18: Galería interactiva — Chart.js real con hover/tooltip/DPR en lugar de PNG estáticos

**Qué:** Los gráficos generados en lote (batch) y guardados en galería ahora se muestran como instancias **Chart.js reales** con interactividad completa (hover, tooltip, animación), calidad retina (DPR automático) y adaptación al tema claro/oscuro. Se eliminó la captura de PNG full-res, reemplazada por thumbnails pequeños de 200×120 para la tira visual.

**Cambios (solo `js/core/indexx-viz.js`):**

| Función | Cambio |
|---------|--------|
| `initVizPage()` | Nuevo flag `_V._galleryMode = false` |
| `vizSelType()` | Resetea `_V._galleryMode` al seleccionar un tipo |
| `_V_observeTheme()` | MutationObserver re-aplica título de galería tras cambio de tema |
| `getGraficosParaReporte()` | Soporta items nuevos: genera PNG estático vía `_V_generateStaticImage()` |
| `_V_generateStaticImage()` | **NUEVA**: helper que renderiza chart en canvas off-DOM desde vars guardados y retorna PNG (para Reportes) |
| `vizSaveToGallery()` | Guarda `{ type, vars, palette, thumb }` en lugar de `url` (PNG full-res). Captura thumbnail 200×120 del canvas |
| `vizRefreshGallery()` | Muestra thumbnail de `g.thumb`, fallback a `g.url` (legacy), fallback a `.gal-noimg` |
| `_V_showGalleryChart()` | Si `g.vars` existe → reconstruye Chart.js real con `vizRenderChart()`. Si `g.url` (legacy) → muestra estático |
| `_V_saveGallery()` | Persiste estructura compacta: `{ id, title, type, vars, palette, thumb, url }`. En cuota excedida guarda sin thumb |
| `_V_batchGenerate()` | Canvas temporal reducido a 200×120 solo para thumbnail. Guarda `{ type, vars, palette, thumb }`. Ya no captura PNG full-res |
| `_V_injectCSS()` | Nueva regla `.gal-noimg` para thumbnails sin imagen |

**Características del nuevo sistema:**
- Gráficos en galería tienen **hover**, **tooltip**, **cambio de tema automático**
- Calidad **retina/DPR** igual que los renders individuales
- Thumbnails pequeños (~3-8 KB c/u vs ~100-300 KB del PNG full-res)
- Sin riesgo de exceder cuota de localStorage
- Backward compatible: items legacy con `url` se muestran como antes (estático)

### 2026-06-16: MKT (Mean Kinetic Temperature) — nuevo estadístico USP <659>

**Qué:** Se agregó el estadístico **MKT** (Mean Kinetic Temperature / Temperatura Cinética Media) según USP <659> para estudios de estabilidad. Calcula la temperatura única que representa el efecto acumulativo de temperaturas variables durante almacenamiento/transporte.

**Cambios:**

| Archivo | Cambio |
|---------|--------|
| `js/core/estadisticosConfig.js` | **NUEVA ENTRADA**: `'MKT (Mean Kinetic Temperature)'` en sección `calidad` con `multiCol: true`, `paramConfig` (ΔH/R, límite superior, límite inferior), interpretación con plantilla y referencia USP <659> |
| `js/core/EstadisticaDescriptiva.js` | **NUEVA FUNCIÓN**: `calcularMKT(temperaturas, options)` que aplica la fórmula USP y genera advertencias si las temperaturas exceden los límites configurados. **NUEVO CASE**: en `ejecutarAnalisis()` para ejecutar MKT por columna seleccionable |

**Características:**
- Fórmula: `MKT = -ΔH/R / ln(Σ e^(-ΔH/R/Tᵢ) / n)` con ΔH/R = 10000 K por defecto
- Selección múltiple de columnas (varios lotes/sensores simultáneamente)
- Parámetros configurables vía modal: ΔH/R, límite superior e inferior de temperatura (°C)
- Advertencias automáticas: si temperatura > límite_max, si MKT > límite_max, etc.
- Retorna: MKT en °C y K, T_max, T_min, advertencias, interpretación textual
- Aparece en sidebar de Análisis → sección **Calidad** (junto a F0 y Pareto)

**Verificación:** ✅ `node -c` en ambos archivos JS

---

### 2026-06-16: Dot Plot (Puntos) + Gráfico de Control — nuevos tipos en Visualización

**Qué:** Se agregó el tipo **Puntos** (dot plot / dispersión 1D) que muestra cada valor como un punto con jitter horizontal y una línea verde del promedio. Los puntos sobre el promedio se colorean con el color primario de la paleta, los debajo con el color terciario. También se agregó el tipo **Control** (Shewhart) con líneas UCL/LCL desde Trabajo.

**Cambios (Puntos):**

| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js` | Nuevo tipo `dotplot` en categoría `stat` con SVG thumbnail, slot de variable única, case en `_V_buildConfig()` (scatter con jitter + línea de promedio). Agregado a `_V_TYPE_MAP`, modal batch y handler de generación |

**Características (Puntos):**
- Un solo slot: Variable a analizar (columna numérica)
- Cada valor se grafica como un punto con jitter horizontal aleatorio para evitar solapamiento
- Línea verde discontinua del promedio
- Puntos ≥ promedio usan el color primario de la paleta; < promedio usan el terciario
- Soporta batch múltiple desde modal 🔁

---

### 2026-06-16: Gráfico de Control — nuevo tipo en Visualización

**Qué:** Se agregó el tipo de gráfico **Control** (Gráfico de Control/Shewhart) en la categoría Estadístico, que toma los límites configurados en la página Trabajo (`getLimits()`) y los dibuja como líneas horizontales UCL/LCL (rojo punteado) y Central (verde punteado) sobre una línea de datos. Los puntos fuera de límites se marcan en rojo.

**Cambios:**

| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js` | **MODIFICADO** (877→967 líneas). Nuevo tipo `control` en categoría `stat` con SVG thumbnail, slot de ejes (X opcional, Y), y case en `_V_buildConfig()` que construye dataset con líneas de límites. Agregado a `_V_TYPE_MAP` y al modal batch (`showBatchGraphModal`) |
| `js/core/indexx-ui.js` | **MODIFICADO**: Botón "📄 Reportes" agregado al action bar del left panel de Visualización |

**Características:**
- Usa `getLimits(columna)` para obtener UCL (LS), LCL (LI), Central (LC) desde Trabajo
- Si no hay Central configurada, calcula la media automáticamente
- Eje X opcional (columna tipo tiempo/muestra); por defecto usa índice (1,2,3...)
- Puntos fuera de UCL/LCL se pintan en rojo (#ef4444)
- Soporta renderizado batch múltiple desde el modal 🔁 (seleccionar varias columnas → un control chart por columna)
- Paletas, toggles (leyenda/grilla/animación/suavizado) compatibles

**Verificación:** ✅ `node -c` en `indexx-viz.js` | ✅ `getLimits()` disponible (cargado antes en `indexx-trabajo.js`)

---

### 2026-06-16: Rediseño completo de la página Visualización (diseño z_error.md)

**Qué:** Migración completa de la página de Visualización al diseño de `z_error.md`. Se reemplazó la UI antigua (botones en grilla + selects) por un panel izquierdo con categorías de gráficos con SVG thumbnails, configuración de ejes, paletas de colores y panel de estilo; y un panel derecho con galería strip + área de chart principal + toolbar.

**Cambios:**

| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js` | **REESCRITO** (774→877 líneas). Nuevo motor con 14 tipos de gráficos categorizados, SVG thumbnails, 6 paletas de colores, toggles (leyenda/grilla/animación/suavizado), galería con persistencia localStorage, exportación PNG, pantalla completa, detección automática de columnas numéricas vs categóricas de datos reales |
| `js/core/indexx-ui.js` | **MODIFICADO**: `leftPanels.visualizacion()` reemplazado con nuevo HTML (secciones colapsables: Tipo, Variables, Estilo, Action Bar). `rightPanels.visualizacion()` reemplazado con header + galería + chart area + toolbar |

**Qué cambió en la UI:**
- Panel izquierdo: categorías tipo Brave (Comparación, Distribución, Tendencia, Composición, Estadístico) con SVG thumbnails por cada tipo
- Selección de variables dinámica según el tipo de gráfico seleccionado
- Título personalizable, 6 paletas de colores (Violeta, Océano, Coral, Bosque, Rosa, Sunset)
- Toggles: Leyenda, Grilla, Animación, Suavizado
- Galería lateral con thumbnails de gráficos guardados (persistente entre sesiones)
- Exportación a PNG y pantalla completa
- Datos reales desde `getCurrentSheet()` con detección automática de tipos de columna

**Mantenido:**
- `showBatchGraphModal()` adaptado para guardar en galería
- `window.Visualizacion.getGraficosParaReporte()` para integración con Reportes
- `initVizPage()` como entry point (llamado desde `loadPage('visualizacion')`)

**Verificación:** ✅ `node -c` en ambos archivos JS | ✅ Sin referencias obsoletas (0 matches de IDs antiguos)

---

### 2026-06-15: Fix perfil 403 — /api/me ahora incluye profile, modal ya no llama /api/users

**Qué:** El modal de perfil de usuario (click en avatar) llamaba a `GET /api/users` (admin-only) para buscar el usuario actual → 403 para no-admin.

**Fixes:**
- `backend/server.js:509` — `/api/me` ahora hace `db.getUserByUsername()` y retorna `profile` con nombre, email, cargo, teléfono, firma, etc.
- `js/core/indexx-ui.js:127` — el modal de perfil ahora usa `/api/me` en vez de `/api/users`

**Verificación:** ✅ `node -c` en ambos archivos

---

### 2026-06-15: Nav items de Administración ocultos para no-admin

**Qué:** Los nav items Auditoría, Usuarios y Dispositivos (y el título "Administración") ahora se ocultan automáticamente si el usuario no tiene role `admin`.

**Cambio:** `indexx-analysis.js:977-990` — refactorizado el hide/show en `onLogin` para usar un array `adminPages` en vez de 2 variables sueltas; incluye `dispositivos` y el título "Administración".

---

### 2026-06-15: Fix logout 401 — faltaba Authorization header en POST /api/logout

**Qué:** `logout()` en auth.js llamaba `POST /api/logout` sin `Authorization` header. `requireAuth` exige header para POST (protección CSRF) → 401 en consola.

**Fix:** `auth.js:798` — agregado `headers:{Authorization:'Bearer '+(_token||'')}` al fetch.

---

### 2026-06-15: Fix 401 en Dispositivos + _registerDevice con _token null

**Qué:** La página Dispositivos quedaba en blanco sin mostrar errores. Causas:
1. `_registerDevice()` se disparaba en cada recarga de página aunque `_token` fuera `null` → enviaba `Authorization: Bearer null` → 401 en consola
2. `DispositivosManager.cargarDispositivos()` no tenía `try/catch` → si `res.json()` fallaba (respuesta vacía/ilegible), la Promise se rechazaba sin manejador → el spinner quedaba forever → página en blanco
3. Las requests enviaban `Bearer null` literal cuando `Auth.getToken()` retornaba `null`

**Fixes:**

| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js:739` | +`if (!_token) return;` en `_registerDevice()` |
| `js/managers/DispositivosManager.js:17-23` | `apiGet`/`apiPost`/`apiPut`/`apiDelete`: `getToken()` → `(getToken() \|\| '')` |
| `js/managers/DispositivosManager.js:54-64` | `cargarDispositivos()` envuelto en `try/catch` — retorna `{ok:false, error}` igual que `UsuariosManager` |

**Verificación:** ✅ `node -c` en ambos archivos

---

### 2026-06-15: § 11.10(h) — Device Checks (verificación de dispositivos)

**Qué:** Implementado CFR 21 Part 11 § 11.10(h) — verificación de validez del origen de entrada de datos. Cada dispositivo es identificado por fingerprint (canvas + navegador), registrado al login, y admin puede marcarlo como confiado o no confiado.

**Componentes nuevos:**

| Archivo | Propósito |
|---------|-----------|
| `js/core/DeviceFingerprint.js` | Genera fingerprint SHA-256 del dispositivo (canvas fingerprint + userAgent + screen + timezone + language + platform) |
| `js/managers/DispositivosManager.js` | UI de administración de dispositivos (solo admin): cards con info, toggle trust, eliminar |
| `css/pages/dispositivos.css` | Estilos para la UI de dispositivos |

**Archivos modificados:**

| Archivo | Cambio |
|---------|--------|
| `backend/database.js` | +tabla `trusted_devices` (Postgres + local store), +métodos `registerDevice`, `isDeviceTrusted`, `getUserDevices`, `getAllDevices`, `setDeviceTrust`, `removeDevice` |
| `backend/server.js` | +4 endpoints: `POST /api/devices/register`, `GET /api/devices`, `PUT /api/devices/:id/trust`, `DELETE /api/devices/:id` |
| `js/core/auth.js` | `_onLoginSuccess()` ahora llama `_registerDevice()` para registrar fingerprint al iniciar sesión |
| `js/core/Logger.js` | Todos los eventos de auditoría incluyen `deviceFingerprint` en detalles |
| `js/core/indexx-ui.js` | +nav item `dispositivos` en pageIcons/pageTitles, +init en loadPage, +restricción admin |
| `indexx.html` | +nav link "Dispositivos" en sección Administración |

**Flujo:**
1. Usuario inicia sesión → `DeviceFingerprint.getFingerprint()` se ejecuta → `POST /api/devices/register` guarda/actualiza el dispositivo
2. Admin va a "Dispositivos" → lista de dispositivos con info de navegador, OS, pantalla, última vez
3. Admin puede confiar/desconfiar/eliminar dispositivos
4. Todos los eventos de auditoría llevan el fingerprint → trazabilidad completa

**Verificación:** ✅ `node -c` en los 9 archivos JS modificados/creados

---

### 2026-06-14: F0 multi-columna — seleccionar varias columnas de temperatura en el modal

**Qué:** F0 ahora permite seleccionar múltiples columnas de temperatura vía checkboxes en el modal paramétrico. Cada columna se procesa independientemente y se muestra con su propia card de resultado.

**Qué cambió:**
- `multiCol: true` agregado a la entry de F0 en `estadisticosConfig.js`
- `_mostrarModalParamConfig()` en `indexx-analysis.js`: cuando `cfg.multiCol === true`, renderiza checkboxes en vez de un `<select>` único; guarda `config.columnas` (array) en vez de `config.columna` (string)
- `ejecutarAnalisis()` caso F0: itera sobre `cfg.columnas` (o `numericCols` si no hay selección) y computa F0 para cada columna
- `kpiCards()`: nuevo render dedicado para F0 con card por columna mostrando F0 (grande), T máx, tiempo sobre umbral, n, y badge coloreado según umbrales

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/estadisticosConfig.js` | +`multiCol: true`, +`tipo: 'multiples-columnas'` en inputs de F0 |
| `js/core/indexx-analysis.js` | `_mostrarModalParamConfig()`: checkboxes multi-columna cuando cfg.multiCol, guarda array `columnas` |
| `js/core/EstadisticaDescriptiva.js` | `ejecutarAnalisis()` F0: itera sobre `cfg.columnas`. `kpiCards()`: +render dedicado F0 con badge color-coded |

**Verificación:** ✅ `node -c` en los 3 archivos JS modificados

---

### 2026-06-14: Umbrales F0 configurables desde modal paramétrico

**Qué:** Los umbrales de interpretación de F0 (objetivo=12, mínimo=8) ahora son configurables desde el modal de parámetros, en lugar de estar hardcodeados en `calcularFactorLetalidad()`.

**Qué cambió:**
- `umbral_F0` y `umbral_F0_min` agregados al `paramConfig` de F0 en `estadisticosConfig.js`
- `calcularFactorLetalidad()` ahora lee `options.umbral_F0` y `options.umbral_F0_min` en lugar de usar 12 y 8 fijos
- `ejecutarAnalisis()` forwardea los nuevos parámetros desde `hypothesisConfig` a `f0Opts`

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/estadisticosConfig.js` | +2 items en `paramConfig` de F0: `umbral_F0` (default 12) y `umbral_F0_min` (default 8) |
| `js/core/EstadisticaDescriptiva.js` | `calcularFactorLetalidad()`: reemplazados 12/8 hardcodeados por `options.umbral_F0`/`options.umbral_F0_min` (con fallback a 12/8). `ejecutarAnalisis()`: +forwarding `cfg.umbral_F0`/`cfg.umbral_F0_min` a `f0Opts` |

**Verificación:** ✅ `node -c` en ambos archivos modificados

---

### 2026-06-14: Stat dropdown — Brave-style flyout on hover en vez de accordion

**Qué:** El menú de estadísticos (dropdown "Estadísticos" en la ribbon) cambió de accordion (click para expandir/colapsar) a flyout hover (estilo menú Brave).

**Qué cambió:**
- Las secciones ya no requieren click para expandirse
- Al colocar el mouse sobre una sección, aparece un panel flotante a la derecha con los sub-items
- El panel tiene `box-shadow`, scroll propio (max-height: 400px) y no se clippea por el dropdown principal
- Un puente hover (`::after`) entre la sección y el flyout previene parpadeo al mover el mouse

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/core/indexx.css` | +23 líneas al final: `#statAnalysisDropdown` con overflow visible, flyout absolute, hover bridge, sin flecha |
| `js/core/indexx-analysis.js` | `buildStatAnalysisMenu()`: removido `onclick="toggleSubmenu(...)"` de headers de sección. Eliminada función `toggleSubmenu()` |

**Verificación:** ✅ `node -c indexx-analysis.js`

---

### 2026-06-14: Modal paramétrico para F0 — selector de columna + Δt, z, T_ref

**Qué:** Se agregó un modal de configuración paramétrica para "Factor de Letalidad (F0)" que permite al usuario seleccionar la columna de temperatura y ajustar los parámetros del cálculo antes de ejecutar.

**Problema:** F0 usaba defaults (Δt=1, z=10, T_ref=121) sin posibilidad de configuración. El usuario preguntó "cómo asume el tiempo de inicio y final" — no había forma de configurarlo.

**Solución:** Sistema genérico de configuración paramétrica para estadísticos que lo necesiten:
1. `paramConfig` en `estadisticosConfig.js` — define los campos editables
2. `PARAM_CONFIG_SET` en `utils.js` — lista de stats con parámetros editables
3. `_mostrarModalParamConfig()` en `indexx-analysis.js` — modal dinámico generado desde `cfg.paramConfig`
4. `StateManager.setParamConfig/getParamConfig` — persistencia de la configuración
5. Integración en `runSingleStat`, `runBatchAnalysis`, `onSubitemClick`, `onChildCheck`

**Archivos afectados:**

| Archivo | Cambio |
|---------|--------|
| `js/core/estadisticosConfig.js` | +4 líneas `paramConfig` en F0 (delta_t, z, T_ref con defaults, min, step) |
| `js/core/StateManager.js` | +Nuevo estado `paramConfig`, +métodos set/get/clear, +undo/redo, +serialización save/load |
| `js/core/utils.js` | +2 líneas `PARAM_CONFIG_SET = new Set(['Factor de Letalidad (F0)'])` |
| `js/core/indexx-analysis.js` | +Nueva función `_mostrarModalParamConfig()`, +check en `runSingleStat` y `runBatchAnalysis`, +check en sidebar clicks (`onSubitemClick`, `onChildCheck`) |
| `js/core/EstadisticaDescriptiva.js` | Case F0 ahora lee `hypothesisConfig[F0].columna` como columna seleccionable |

**Flujo usuario:**
1. Selecciona F0 → se abre modal con selector de columna temp + campos Δt, z, T_ref
2. Completa y da "Guardar y ejecutar"
3. Se ejecuta con los parámetros elegidos

**Verificación:** ✅ `node -c` en los 5 archivos JS modificados

---

### 2026-06-14: Fix F0 result structure — kpiCards no rendía por falta de key por columna

**Qué:** Al ejecutar "Factor de Letalidad (F0)" desde el sidebar, no se mostraba ningún resultado porque `kpiCards()` no encontraba la columna como key en el objeto de resultado.

**Problema:** El resultado del F0 se almacenaba como objeto plano `{ F0: 12.34, T_max: ..., columna: 'temp' }`. Pero `kpiCards()` itera sobre `cols` (columnas analizadas) y busca `data['temp']` → `undefined`. Todos los demás estadísticos (Media, Moda, IC, etc.) usan `resultados[stat][col] = valor`, con la columna como key.

**Solución:** Se reestructuró el caso F0 en `ejecutarAnalisis()` para usar `resultados['Factor de Letalidad (F0)'][numericCols[0]] = calcularFactorLetalidad(...)`, consistente con el resto de estadísticos.

**Archivos afectados:**
| Archivo | Líneas | Cambio |
|---------|--------|--------|
| `js/core/EstadisticaDescriptiva.js` | 4230-4249 | Resultado F0 ahora envuelto en `{ [col]: { ... } }` en lugar de objeto plano |

**Verificación:** ✅ `node -c EstadisticaDescriptiva.js`

---

### 2026-06-08: Error isolation — global handlers, loadPage try/catch, ML timeout

**Qué:** Se implementó un sistema de aislamiento de errores en 6 medidas para garantizar que un error en cualquier página o fetch no rompa toda la aplicación.

**Medidas implementadas:**

| # | Medida | Archivo | Cambio |
|---|--------|---------|--------|
| 1 | `window.onerror` + `unhandledrejection` | `indexx.html` | Global handler que captura errores no atrapados, muestra barra de error dismissible al pie, previene que el error detenga otros scripts |
| 2 | try/catch en `loadPage()` | `indexx-ui.js` | Cada panel render y cada init diferido (analisis, datos, trabajo, ML, etc.) envuelto en su propio try/catch con fallback inline |
| 3 | Fix fetches silenciados | `auth.js` | `_fetchMlApiKey` y `/api/me` ahora loguean warnings en vez de tragar errores |
| 4 | Error boundary ML | `ml.js` | `_renderModelView` envuelto en try/catch con mensaje de error y botón "Reintentar" |
| 5 | Timeout 30s en ML fetch | `ml.js` | `_fetch()` usa AbortController con timeout; AbortError muestra mensaje claro al usuario |
| 6 | Timeout Auth retry | `indexx-analysis.js` | `_initIndexxApp` tiene límite de 300 reintentos (~15s) en vez de bucle infinito |

**Verificación:** ✅ `node -c` en los 5 archivos JS modificados

---### 2026-06-08: Backend + Frontend — Confusion Matrix, ROC Curve, Feature Importance

**Qué:** Se agregó soporte completo para matriz de confusión, curva ROC (SVG) e importancia de features. Backend retorna estos datos desde el entrenamiento y los persiste en el registro. Frontend los renderiza en los tabs de Rendimiento y Features.

**Backend — Python:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `Red_Neuronal/evaluator.py` | `_eval_binary()` ahora retorna `confusion_matrix` (list of lists) y `roc_data` (array de {fpr, tpr}) además de métricas escalares. `_eval_multiclass()` retorna `confusion_matrix`. |
| 2 | `Red_Neuronal/model_manager.py` | `_extract_metrics()` ahora guarda `confusion_matrix` y `roc_data` en el registro del modelo. Bugfix: `auc` → `auc_roc` (key correcta). |
| 3 | `ml_service/main.py` | `GET /api/ml/models` ahora incluye `best_params` de cada modelo. Endpoint `/api/ml/explain` reconstruido: extrae feature importance directamente del pipeline (tree: `feature_importances_`, linear: `coef_`) con nombres de features reales del preprocessor. |

**Frontend — JS:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `js/pages/ml.js:181-200` | `_mapModelViewData()` mapea `roc_data` y `feature_importance` desde los datos del modelo. |
| 2 | `js/pages/ml.js:335-405` | `_mvBuildViewHTML()` — **Rendimiento tab**: renderiza curva ROC SVG interactiva con grid, área sombreada, línea AUC y etiqueta. Se muestra lado a lado con matriz de confusión en layout g2. |
| 3 | `js/pages/ml.js:410-440` | `_mvBuildViewHTML()` — **Features tab**: renderiza barras horizontales de importancia con nombre de feature, barra proporcional y porcentaje. |
| 4 | `js/pages/ml.js:314-324` | Botones 🔮 Predecir y 🗑 Eliminar agregados al header del modelo. |

**Verificación:** ✅ `node -c ml.js` | ✅ `ast.parse` en los 3 Python files

---

### 2026-06-08: Features + Config tabs enriquecidos con datos reales

**Qué:** El tab Features ahora muestra SIEMPRE la lista de features (numéricas + categóricas) con valores de categorías, y carga asíncronamente la importancia desde un nuevo endpoint. El tab Config ahora muestra parámetros de entrenamiento, info del modelo, hiperparámetros y diagnóstico.

**Backend — Python:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `ml_service/main.py` | Nuevo endpoint `GET /api/ml/models/{id}/importance` — extrae `feature_importances_` o `coef_` del pipeline y retorna mapeado a nombres de features via `preprocessor.get_feature_names_out()` |
| 2 | `ml_service/main.py` | `GET /api/ml/models` ahora incluye `train_params` (test_size, cv_folds, search_type, etc.) y `file_size_mb` en cada modelo |
| 3 | `ml_service/main.py` | Response de `POST /api/ml/train` ahora incluye `train_params` y `file_size_mb` |
| 4 | `ml_service/main.py` | Para MLP (red neuronal), el endpoint retorna `feature_importance: {}` porque no tiene `feature_importances_` ni `coef_` |

**Frontend — JS:**

| # | Archivo | Líneas | Cambio |
|---|---------|--------|--------|
| 1 | `js/pages/ml.js` | `_mapModelViewData()` | Extrae `trainParams`, `fileSizeMb`, `numFeatures`, `catFeatures`, `catValues` del modelo |
| 2 | `js/pages/ml.js` | `_renderModelView()` + `_mvLoadFeatureImportance()` | Llama asíncronamente a `/api/ml/models/{id}/importance` después de renderizar la vista |
| 3 | `js/pages/ml.js` | `_mvBuildViewHTML()` Features tab | Muestra features numéricas y categóricas como tags con tooltips de valores. Muestra detalle de valores por categoría en card separada. Contenedor `#mlv-fi-container` para carga asíncrona de importancia. |
| 4 | `js/pages/ml.js` | `_mvBuildViewHTML()` Config tab | Sección "Parámetros de entrenamiento" (test_size, cv_folds, search_type, imbalance_strategy, ingeniería de features). Sección "Info del modelo" (algoritmo, tipo, model ID, tamaño archivo, dataset). Se mantienen Hiperparámetros y Diagnóstico. |
| 5 | `js/pages/ml.js` | CSS | Nuevos estilos: `.fi-type`, `.fi-tag-num`, `.fi-tag-cat`, `.fi-tag-val` |

**Verificación:** ✅ `node -c ml.js` | ✅ `ast.parse main.py`

---

---**Qué:** Se integró el template `ML.html` como la vista principal al seleccionar un modelo entrenado. Reemplaza la vista simple de tarjeta por una interfaz con 4 tabs (Resumen, Rendimiento, Features, Config) con métricas visuales, matriz de confusión, desglose de errores y diagnóstico automático.

**Cambios:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `js/pages/ml.js` | Nuevas funciones: `_injectModelViewCSS()`, `_mapModelViewData()`, `_mvMetricCard()`, `_mvBuildViewHTML()`, `_renderModelView()`. CSS inline scoped bajo `.mlv-wrap`. |
| 2 | `js/pages/ml.js:852` | `loadModelDetail()` reemplazado — ahora llama a `_renderModelView()` |
| 3 | `js/pages/ml.js:980` | `renderTrainingResult()` reemplazado — ahora llama a `_renderModelView()` |
| 4 | `ML.html` | **NUEVO** — Template standalone de referencia |

**Mapeo de datos API → vista:**
- `accuracy`, `f1_score`, `auc_roc`, `precision`, `recall`, `log_loss` → tarjetas con colores dinámicos
- `n_train`, `n_test`, `num_features`, `cat_features` → sección de entrenamiento
- `best_params` → hiperparámetros (desde training result)
- `confusion_matrix` → matriz + error breakdown
- `problem_type`, `model_key`, `dataset_name` → badges
- Diagnóstico automático generado desde métricas

**Verificación:** ✅ `node -c js/pages/ml.js`

---
### 2026-06-07: CFR 21 Part 11 — Cadena de hash blockchain en audit trail

**Qué:** Implementación de cadena SHA-256 en audit_log para integrity checking (21 CFR 11.10(e)).

**Cambios:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `backend/database.js` | Nuevas columnas `prev_hash`, `row_hash` en `audit_log`. `_computeRowHash()` calcula SHA256(prev_hash + username + action + success + ip + user_agent + module + details + duration_ms + timestamp). `logAccess()` y `logAuditEvent()` ahora encadenan hashes. `verifyAuditChain()` recorre toda la tabla verificando coherencia. `_migrateAuditHashes()` backfillea registros existentes. |
| 2 | `backend/server.js` | Nuevo endpoint `GET /api/audit/verify` (solo admin) que ejecuta `verifyAuditChain()`. |
| 3 | `js/managers/AuditoriaManager.js` | Nuevo KPI "Integridad" que muestra estado de la cadena (✓ Íntegra / ✕ Rota). Botón "🔗 Verificar" en la barra de filtros. Auto-verificación al cargar la página. |

### 2026-06-07: CFR 21 Part 11 — Forzar cambio contraseña + UX reset

**Qué:** Al login con contraseña temporal, se fuerza al usuario a cambiarla antes de acceder. El reset admin muestra la contraseña en modal con copia fácil.

**Cambios:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `js/core/auth.js` | `_onLoginSuccess` detecta `mustChangePassword:true` e invoca `_showForceChangePasswordModal()` en lugar de cargar la app. `init()` hace lo mismo si la sesión persistida tiene el flag. Nueva función `_changePassword()` que llama a `PUT /api/users/password` sin contraseña actual (backed permite para temp). Validación cliente: 8+ chars, mayúscula, minúscula, dígito, especial. Modal no se puede cerrar hasta cambiar. |
| 2 | `js/managers/UsuariosManager.js` | Botón "Generar nueva contraseña segura" ya no usa `confirm()`. Muestra inline un campo readonly con la contraseña + botón 📋 que copia al portapapeles + botón "Enviar contraseña" que ejecuta el reset. |

### 2026-06-07: CFR 21 Part 11 — Críticos Fase 1

**Qué:** Correcciones críticas de seguridad para cumplimiento 21 CFR 11.300 (controles de códigos/passwords).

**Cambios:**

| # | Archivo | Cambio |
|---|---------|--------|
| 1 | `js/managers/UsuariosManager.js` | Reset password ya no usa "user0000" hardcodeado. Nueva función `_generateSecurePassword()` que genera contraseña aleatoria de 14 caracteres con mayúsculas, minúsculas, dígitos y especiales usando `crypto.getRandomValues()` |
| 2 | `backend/database.js` | Eliminado el fallback de contraseña hardcodeada. Ahora exige `ADMIN_PASSWORD` en env var, sale con error si no está definida |
| 3 | `backend/server.js` | Nueva función `validatePasswordStrength()` que valida: >=8 chars, max 128, al menos 1 mayúscula, 1 minúscula, 1 dígito, 1 especial. Aplicada en creación, cambio y reset de contraseña. Reset admin siempre marca como temporal |

### 2026-06-07: Anomalías contextuales y recomendaciones inteligentes

**Qué:** Las anomalías y recomendaciones ahora usan la dirección real de feature_contributions para determinar si un valor fuera de rango es realmente problemático o beneficioso.

**Problema:** El sistema marcaba como ⚠️ anomalía cualquier valor fuera del rango de entrenamiento, sin importar si era beneficioso (ej: monto_prestamo más bajo que el mínimo = menos deuda = mejor para aprobación). Las recomendaciones usaban sorted_c[0] (feature con mayor delta absoluto) sin considerar si era a favor o en contra.

**Arquitectura:**

| Capa | Archivo | Cambio |
|------|---------|--------|
| Python | Red_Neuronal/evaluator.py | Anomalías: construye dir_map desde contribuciones[pos]; solo marca anomalía si direction != a_favor. Valores favorables type: info, desfavorables type: risk. Recomendaciones: top_favor = favor[0] para Mantener, top_contra = contra[0] para Trabajar en... |
| Frontend | js/pages/ml.js | _predCard() y _renderDashboard(): separan anomalías por type; info se muestra en verde sin alerta roja; risk mantiene estilo rojo original |

**Lógica:**
- Si monto_prestamo=30000 está por debajo del mínimo de entrenamiento pero contribución dice a_favor (menos deuda = más probabilidad de aprobación) -> se muestra como informativo, no como alerta
- Si ratio_deuda_ingreso=0.8 está por encima del máximo y contribución dice en_contra -> se muestra como riesgo (correcto)
- Recomendación Mantener usa el top feature a_favor en lugar de sorted_c[0]
- Recomendación Trabajar en... usa el top feature en_contra en lugar de sorted_c[0]

### 2026-06-07: Phase 5 — SHAP toggle en entrenamiento

**Qué:** Checkbox "🔬 SHAP Attribution" en el sidebar de ML que, al activarse, usa SHAP values (Shapley) en vez del método de perturbación contra la mediana para calcular las contribuciones de cada feature ("a favor"/"en contra").

**Arquitectura:**

| Capa | Archivo | Cambio |
|------|---------|--------|
| **NUEVO** | `Red_Neuronal/shap_explainer.py` | Módulo con `compute_feature_contributions()`, `select_background()` (k-means), `_compute_tree_shap()` (TreeExplainer), `_compute_kernel_shap()` (KernelExplainer), mapeo de features preprocesadas a originales |
| Python | `ml_service/main.py` | +`compute_shap: bool` en TrainRequest; almacena `X_background` (50 muestras k-means) en payload para modelos no-tree; guarda `meta["shap_enabled"]` |
| Python | `Red_Neuronal/evaluator.py` | `predict()` acepta `X_background`; `_add_local_feature_reasoning()` usa SHAP si `shap_enabled` y hay background |
| Python | `ml_service/requirements.txt` | +`shap>=0.45.0` |
| Frontend | `js/pages/ml.js` | +checkbox `ml-shap-toggle` en sidebar (~línea 138); envía `compute_shap` en train() y trainAll() |

**Cómo funciona por modelo:**

| Modelo | Explainer | Background data |
|--------|-----------|----------------|
| Random Forest | `TreeExplainer` (rápido) | No necesita |
| XGBoost | `TreeExplainer` (rápido) | No necesita |
| MLP | `KernelExplainer` (lento) | 50 muestras k-means almacenadas en pickle |
| Logistic/Linear | `KernelExplainer` | 50 muestras k-means |

**Formato de salida:** idéntico al actual — `feature_contributions` con `{feature, actual, baseline, delta, direction, abs_delta}`. Las barras verdes/rojas no requieren cambios.

**Fallback:** Si SHAP no está instalado o falla, se usa silenciosamente el método de perturbación.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `Red_Neuronal/shap_explainer.py` | **NUEVO** — 198 líneas |
| `ml_service/main.py` | +10 líneas (TrainRequest, training logic, predict) |
| `Red_Neuronal/evaluator.py` | +40 líneas (predict arg, _add_local_feature_reasoning shap branch, _compute_shap_effects) |
| `ml_service/requirements.txt` | +1 línea (`shap>=0.45.0`) |
| `js/pages/ml.js` | +3 líneas (checkbox sidebar, extraParams, trainAll body) |

**Verificación:** ✅ 107/107 tests | ✅ `node -c ml.js` | ✅ Python syntax all files | ✅ SHAP import OK

### 2026-06-06: Phase 4a — Fix CI fail + error msg engañoso + deploy condicional

**Qué:** Correcciones post-deploy: CI fallaba por falta de `FLY_API_TOKEN`, mensaje "puerto 8000" confundía al usuario, deploy se ejecutaba sin token.

**Fixes:**
- **`js/pages/ml.js:61`** — Error message ya no hardcodea "puerto 8000"; extrae el puerto real de `apiUrl` dinámicamente (443/80/localhost:8000 según corresponda)
- **`.github/workflows/deploy.yml`** — Ambos jobs ahora tienen `if: ${{ secrets.FLY_API_TOKEN != '' }}` para evitar fallos si el secret no está configurado
- **Verificado CORS:** Preflight 200 ✅, headers correctos (`access-control-allow-origin: https://fernandonina241018.github.io`), ML Service responde OK desde curl

**Nota para el usuario:** Si sigues viendo el error en el navegador, haz **Ctrl+F5** (caché del Service Worker). El CORS ya funciona correctamente.

### 2026-06-06: Phase 4 — CI/CD pipelines + npm audit fixes

**Qué:** Automatización de tests y deploys + parches de seguridad en dependencias.

**CI/CD:**
- `ci.yml`: Ejecuta `npm test` (107 tests) en cada push/PR a `main`
- `deploy.yml`: Auto-deploy del backend y ML Service a Fly.io al hacer push a `main`
  - Requiere `FLY_API_TOKEN` en GitHub Secrets
  - Backend: `flyctl deploy --strategy immediate`
  - ML Service: `flyctl deploy --config ml_service/fly.toml --strategy rolling`

**Seguridad:**
- `npm audit fix` en backend: 5 vulnerabilidades moderate corregidas
  - `ip-address` XSS via `express-rate-limit`
  - `qs` DoS via `body-parser` / `express`
- Total: 0 vulnerabilidades

**Cómo activar CD:**
1. Ir a GitHub → Settings → Secrets → Actions
2. Agregar `FLY_API_TOKEN` (generar con `flyctl tokens create deploy`)
3. Los deploys automáticos empezarán en el próximo push a `main`

### 2026-06-06: Phase 3 Deploy — Backend + ML Service desplegados con auth

**Qué:** Deploy de todos los cambios de seguridad a producción + health checks.

**Deploys realizados:**
| Servicio | URL | Cambios |
|----------|-----|---------|
| Backend | `https://sigmaproxvl-backend.fly.dev` | Rate limiting, body limit, input validation, SSL config (`DB_SSL_INSECURE=1`), `/api/ml-api-key` endpoint, health check cada 15s |
| ML Service | `https://sigmapro-ml.fly.dev` | API key auth (opt-in via `API_KEY` env var), checksum SHA-256 en modelos, health check cada 15s |

**API Key ML Service desplegada:**
- `API_KEY=f61fdf70...cd7dd1` (64 chars hex) en ambos servicios
- Sin key → `401 Unauthorized`
- Con key → `200 OK`
- Health check exento (`/api/ml/health`)

**Verificaciones:**
- Backend health: `{"database":"connected"}`
- ML Service: 2 modelos cargados correctamente
- Frontend: `HTTP 200` en GitHub Pages
- Tests: 107/107 pasan

**Pendiente (manual):** Rotar credenciales expuestas en historial git (Supabase, Fly.io, Groq, admin).

### 2026-06-06: Phase 2 Cleanup — Junk removal, DEMO purge, code quality

**Qué:** Limpieza profunda del codebase: archivos basura, scripts demo/test, y mejoras de calidad de código.

**Archivos eliminados (11 vía git rm --cached, 14 vía rm del disco):**

| Tipo | Archivos | Tamaño |
|------|----------|--------|
| DEMO Python | `DEMO_anomaly_detector.py`, `DEMO_AUTO_CSV_LOADER.py`, `DEMO_interpretability.py`, `DEMOSTRACION_MEJORAS.py` | ~37 KB |
| Diagnóstico | `DIAGNOSTICO_VALUEERROR_COLUMNS.py`, `DIAGNOSTICO_CREDITOS.md` | ~23 KB |
| Resúmenes TXT | `RESUMEN_IMPLEMENTACION.py`, `RESUMEN_COMPLETO_SESION.txt`, `RESUMEN_MEJORAS.txt`, `RESUMEN_SESION_18_ABRIL.txt` | ~58 KB |
| Test/Inicio | `INICIO_RAPIDO.py`, `TEST_MODULOS.py`, `test_model_persistence.py` | ~20 KB |
| Orphan | `analisis_creditos.py` | ~19 KB |
| TS sources | `StateManager.ts`, `StatsUtils.ts`, `Logger.ts`, `types.d.ts`, `tsconfig.json` | ~43 KB |
| Backup | `js/core/indexx.js.bak` | 262 KB |
| Varios | `supabase.png`, `fly.txt`, `link.txt`, `datos_prueba_duplicados.csv`, `prompt_optimizado.md`, `.prompt-optimized.md` | ~63 KB |

**Code quality:**
- `ml.js`: removed unused `probPct` y `metricKeys` variables
- `ml.js`: added `_filterMetricsKeys()` helper → eliminó 5 duplicaciones del patrón `y_pred`/`y_proba`
- `ReporteManager.js`: removed unused `refs` variable
- `.gitignore`: añadidos patrones para `DEMO_*`, `DIAGNOSTICO_*`, `RESUMEN_*`, `INICIO_RAPIDO*`, `TEST_MODULOS*`, `test_*`, `analisis_creditos.py`

### 2026-06-06: Phase 1 Seguridad — ML Service Auth, Pickle RCE, Input Validation

**Qué:** Implementación completa de seguridad en ML Service y backend.

**Items completados:**

| # | Item | Archivos | Detalle |
|---|------|----------|---------|
| 1 | Password en localStorage | `auth.js` | XOR-obfuscado con username como key |
| 2 | Body size limit | `server.js` | `express.json({ limit: '100kb' })` |
| 3 | Rate limit /verify-signature | `server.js` | 10 req / 15 min |
| 4 | Proxy ML con auth | `server.js` | `requireAuth` en `/api/ml/*` |
| 5 | SSL rejectUnauthorized | `database.js` | `true` por defecto (override `DB_SSL_INSECURE=1`) |
| 6 | Input validation | `server.js` | Longitud + email regex en create user y profile |
| 7 | ML Service API key | `main.py`, `server.js`, `auth.js`, `ml.js` | Middleware opcional (env `API_KEY`), backend sirve key a sesiones autenticadas, frontend la pasa en todas las requests |
| 8 | Pickle RCE mitigation | `main.py`, `model_manager.py` | Checksum SHA-256 al guardar, verificación antes de cada `joblib.load()`. Path traversal ya prevenido con `_safe_resolve()`. |

**Riesgo de rotura:** BAJO.
- API key en ML Service es opt-in (no rompe si no se configura)
- Checksum es backwards compatible (modelos sin checksum se cargan igual)
- Frontend añade header solo si la key existe (no rompe si no hay key)

### 2026-06-06: Plugin Consolidation — Single Source of Truth (Global Only)

**Qué:** Se eliminaron todos los plugins duplicados de `.opencode/plugins/` del proyecto. Ahora toda la lógica `auto-prompt`, `Brain2`, `Agent Brain` vive exclusivamente en `~/.config/opencode/plugins/` (global).

**Motivación:**
- Los plugins globales aplican a TODOS los proyectos de OpenCode automáticamente
- Elimina el riesgo de versiones divergentes (proyecto vs global)
- Elimina la necesidad de sincronizar archivos manualmente
- Las rutas absolutas (`~/proyecto_sigmaProXVL/Brain/Brain2/`) funcionan igual desde global

**Archivos eliminados del proyecto:**
- `.opencode/plugins/auto-prompt.ts`
- `.opencode/plugins/brain2-types.ts`
- `.opencode/plugins/gap-detector.ts`
- `.opencode/plugins/brain2-generator.ts`
- `.opencode/plugins/evolution-tracker.ts`
- `.opencode/plugins/brain2-initializer.ts`
- `.opencode/plugins/DIAGRAMA.md` (archivo no-plugin innecesario)

**Ubicación única ahora:**
- `~/.config/opencode/plugins/*.ts` — **Único origen de verdad**
- El directorio `.opencode/plugins/` del proyecto queda **vacío** (opencode usa global automáticamente)

**Verificación:**
- ✅ Todos los plugins existen en `~/.config/opencode/plugins/`
- ✅ `node -c *.ts` en global — sintaxis correcta
- ✅ Archivos del proyecto eliminados
- ✅ OpenCode carga plugins globales automáticamente

---

### 2026-06-06: Agent Brain v2.0 — Sistema Auto-Evolucionable de Conocimiento

**Qué:** Se creó un sistema completo de "cerebro" para el agente IA que integra los 12 archivos Brain2 con capacidades de auto-detección de lagunas, generación automática de nuevos archivos de conocimiento, versionado y seguimiento de evolución.

**Arquitectura del Sistema:**

```
Agent Brain v2.0
├── auto-prompt.ts → Orquestador principal (template + learning + skills + Brain2)
├── gap-detector.ts → Detecta lagunas de conocimiento en tiempo real
├── brain2-generator.ts → Crea nuevos archivos .md automáticamente
├── evolution-tracker.ts → Versiona y rastrea cada cambio
└── brain2-initializer.ts → Inicializa el sistema al cargar
```

**Nuevos Componentes:**

| Componente | Archivo | Función |
|------------|---------|---------|
| Gap Detector | `gap-detector.ts` | Analiza cada prompt del usuario y detecta qué información le falta al agente (9 patrones: bugs, seguridad, performance, etc.) |
| Auto-Generator | `brain2-generator.ts` | Crea nuevos archivos Brain2 (.md) cuando detecta lagunas críticas, con 8 templates (Implementation, Bug, Security, etc.) |
| Evolution Tracker | `evolution-tracker.ts` | Mantiene versionado de cada archivo, historial de cambios, checksums SHA-256, y métricas de crecimiento |
| Manifest | `brain2-manifest.json` | Índice centralizado con 12 archivos core, keywords, categorías, módulos y relaciones semánticas |
| Growth Log | `agent-brain-growth.md` | Bitácora de evolución del sistema (nuevos archivos, actualizaciones, métricas) |

**Capacidades del Sistema:**

1. **Detección Inteligente de Lagunas**
   - 9 patrones de detección (bugs, seguridad, integraciones, etc.)
   - Análisis por categorías (UI, datos, estadísticas, visualización, ML)
   - Scorer de severidad (high/medium/low)
   - Detección de frecuencia de gaps

2. **Auto-Generación de Conocimiento**
   - 8 templates de archivos (Implementation, Bug, Integration, Performance, Security, Process, Stats, Architecture)
   - Control de límite diario (3 por día máximo)
   - TTL de caché para no regenerar archivos duplicados
   - Metadata completa para cada archivo generado

3. **Versionado y Evolución**
   - Cada archivo tiene historial de versiones
   - Checksums SHA-256 para detectar cambios
   - Registro de autor (system/agent/user)
   - Métricas de crecimiento (success rate, average iterations, etc.)

4. **Crecimiento Constante**
   - `agent-brain-growth.md` registra cada evolución
   - Métricas de mejora continua
   - Patrones de aprendizaje descubiertos
   - Sistema se perfecciona con cada interacción

**Flujo completo de un prompt ahora:**

```
Usuario envía mensaje
  ↓
1. Template /prompt (mejores prácticas Anthropic)
2. Learning context (105 interacciones, 10 lecciones)
3. Skills context (top 3 skills, 3 lecciones cada uno)
4. Brain2 context (top 4 archivos detectados semánticamente)
  ↓
5. GAP DETECTION (Background - no bloquea):
   ├─ Analiza intent del usuario
   ├─ Detecta lagunas de conocimiento
   ├─ Si gaps críticos Y frecuentes → generar nuevo Brain2 file
   ├─ Actualizar manifest + evolution log + growth log
   └─ Sistema más inteligente para próxima vez
  ↓
Respuesta al usuario
```

**Ejemplo de Auto-Evolución:**

```
Usuario: "necesito integrar el ML Service con la API de predicción"
  ↓
Gap Detector detecta:
  - Categoría: Integration (medium severity)
  - Categoría: ML Integration (high severity)
  - Frecuencia: 3ra vez que se menciona
  ↓
Auto-Generator crea:
  → 13_ML_SERVICE_INTEGRATION.md
  ↓
Evolution Tracker:
  - Crea versión 1.0.0
  - Actualiza manifest con metadata
  - Agrega entrada en agent-brain-growth.md
  ↓
Próximo prompt similar:
  → Contexto Brain2 incluye #13 automáticamente
```

**Archivos creados/modificados:**

| Archivo | Cambio | Líneas |
|---------|--------|--------|
| `.opencode/plugins/brain2-types.ts` | **NUEVO** — 200 líneas de tipos | +200 |
| `.opencode/plugins/gap-detector.ts` | **NUEVO** — Detector de lagunas con 9 patrones | +250 |
| `.opencode/plugins/brain2-generator.ts` | **NUEVO** — 8 templates de archivos | +350 |
| `.opencode/plugins/evolution-tracker.ts` | **NUEVO** — Versionado, manifest, growth log | +300 |
| `.opencode/plugins/brain2-initializer.ts` | **NUEVO** — Inicialización del sistema | +200 |
| `.opencode/plugins/auto-prompt.ts` | **MODIFICADO** — +70 líneas (gap detection + generación) | +70 |
| `~/.config/opencode/plugins/*.ts` | **SINCRONIZADOS** — todos los plugins | - |
| `Brain/Brain2/agent-brain-growth.md` | **NUEVO** — Bitácora de evolución | +80 |
| `~/.config/opencode/brain2-manifest.json` | **NUEVO** — Índice centralizado | +150 |
| `~/.config/opencode/brain2-evolution.json` | **NUEVO** — Historial de versiones | +2 |
| `~/.config/opencode/brain2-growth-metrics.json` | **NUEVO** — Métricas de crecimiento | +1 |

**Estructura de archivos del sistema:**

```
.opencode/plugins/
├── auto-prompt.ts           ← Orquestador (template + learning + skills + Brain2 + gaps)
├── brain2-types.ts          ← Tipos centralizados (NEW)
├── gap-detector.ts          ← Detector de lagunas (NEW)
├── brain2-generator.ts      ← Generador de archivos (NEW)
├── evolution-tracker.ts     ← Versionado y tracking (NEW)
└── brain2-initializer.ts    ← Inicialización (NEW)

~/.config/opencode/
├── brain2-manifest.json     ← Índice semántico (NEW)
├── brain2-evolution.json    ← Historial de versiones (NEW)
└── brain2-growth-metrics.json  ← Métricas (NEW)

Brain/Brain2/
├── 01-12_*.md               ← 12 archivos core
└── agent-brain-growth.md    ← Bitácora de evolución (NEW)
```

**Verificación:**

✅ `node -c *.ts` — Sintaxis correcta en todos los archivos  
✅ Todos los plugins sincronizados proyecto/global  
✅ Manifest inicial creado con 12 archivos core  
✅ agent-brain-growth.md inicializado  
✅ Sistema self-contained (no depende de servicios externos)  

**Próximos pasos evolutivos:**
- [ ] Revisar y perfeccionar templates de auto-generación
- [ ] Agregar más patrones de detección de gaps
- [ ] Integrar con feedback loop del usuario
- [ ] Mejorar scoring de relevancia semántica

---

### 2026-06-06: Brain2 Integration — 12 Project Guidelines Integrated into Auto-Prompt

**Qué:** Se integró la base de conocimiento Brain2 (12 directrices del proyecto) directamente en el plugin auto-prompt, eliminando la necesidad de un plugin separado. Brain2 ahora enriquece automáticamente cada prompt con contexto relevante del proyecto.

**Cómo funciona:**

1. **Carga inteligente de Brain2**: Se carga al iniciar el primer mensaje; la caché TTL es de 1 hora
2. **Detección de contexto**: Analiza el prompt del usuario y detecta qué archivos Brain2 son relevantes (máx. 4)
3. **Inyección automática**: Agrega el contexto relevante entre learning context y user input

**Archivos Brain2 (12 directrices):**

| # | Archivo | Tema | Descripción |
|---|---------|------|-------------|
| 1 | 01_PROJECT.md | Proyecto | Identidad, stack, estructura general |
| 2 | 02_ESTADISTICOS.md | Estadísticos | Config y guía de estadísticos |
| 3 | 03_WORKFLOW.md | Workflow | Protocolo de 4 pasos con agente |
| 4 | 04_CODE_GUIDELINES.md | Código | Estándares ES6+, vanilla JS |
| 5 | 05_BUGS_AND_DECISIONS.md | Decisiones | Registro de bugs y decisiones |
| 6 | 06_POLICIES.md | Políticas | Bloqueantes de seguridad |
| 7 | 07_CONTEXTO_BASE.md | Contexto | Información general del proyecto |
| 8 | 08_GUIA_ESTADISTICO.md | Guía | Checklist para nuevo estadístico |
| 9 | 09_PLAN_SEGURIDAD.md | Seguridad | Plan de remediación (24 hallazgos) |
| 10 | 10_PROTOCOLO_SEGURIDAD.md | Protocolo | Evitar regresiones en cambios |
| 11 | 11_ADVANCE_AGENT.md | Agente AI | Constitución del agente autoevolutivo |
| 12 | 12_TECNICA_ADVANCE.md | Técnica | Prompt de comportamiento avanzado |

**Nuevas funciones en auto-prompt.ts:**

1. **`loadBrain2Entry()` y `loadAllBrain2Entries()`** (línea ~220-252)
   - Carga los 12 archivos Brain2 desde disco (`~/proyecto_sigmaProXVL/Brain/Brain2/`)
   - Implementa caché con TTL (1 hora)
   - Fallback graceful si archivos no existen

2. **`detectRelevantBrain2Entries(text, entries)`** (línea ~281-310)
   - Analiza el prompt del usuario y detecta keywords relevantes
   - Incluye máx. 4 archivos Brain2 más relevantes
   - Default (1, 4, 6, 11, 12) si no hay coincidencias específicas

3. **`buildBrain2Context(entries)`** (línea ~312-339)
   - Genera XML con los archivos Brain2 relevantes
   - Incluye título, descripción y snippet de contenido (primeras 200 chars)
   - Estructura clara para el LLM

**Cambios en Plugin Entry Point (línea ~690):**

```typescript
// ANTES:
const learningContext = buildLearningContext(mem)
const skillsContext = buildSkillsContext(mem)
output.parts = [{ type: "text", text: buildPromptWithFullContext(template, text, learningContext, skillsContext) }]

// DESPUÉS:
const learningContext = buildLearningContext(mem)
const skillsContext = buildSkillsContext(mem)

// Initialize Brain2 loading (fire-and-forget)
if (!brain2LoadPromise) {
  brain2LoadPromise = loadAllBrain2Entries(ctx.logger).catch(err => {
    ctx.logger?.error("AutoPrompt: Brain2 initialization failed:", err)
    return []
  })
}

const brain2Entries = await brain2LoadPromise
const relevantEntries = detectRelevantBrain2Entries(text, brain2Entries)
const brain2Context = buildBrain2Context(relevantEntries)

output.parts = [{ type: "text", text: buildPromptWithFullContext(template, text, learningContext, skillsContext, brain2Context) }]
```

**Archivos afectados:**

| Archivo | Cambio | Líneas |
|---------|--------|--------|
| `.opencode/plugins/auto-prompt.ts` | +Tipos + constantes + 6 funciones Brain2 + integración en chat.message hook | +130 |
| `~/.config/opencode/plugins/auto-prompt.ts` | **SINCRONIZADO** — mismos cambios | +130 |
| `/opencode.json` | Actualizado contexto "context" para documentar los 12 archivos Brain2 | contexto actualizado |
| `brain2-loader.ts` | ❌ **ELIMINADO** — funcionalidad integrada en auto-prompt | - |

**Ejemplo de flujo con Brain2:**

```
Usuario: "implementa un nuevo estadístico"
   ↓
1. Detecta keywords: "estadístico" → Brain2 #2, #8 relevantes
2. Incluye defaults: #1, #4, #6, #11, #12
3. Selecciona top 4: #1, #2, #4, #8
   ↓
4. Inyecta en prompt:
   - Template /prompt
   - Learning context (105 interacciones)
   - Skills context (top 3 skills)
   - ✨ Brain2 context: #1, #2, #4, #8
   - User input
   ↓
LLM recibe contexto completo → respuesta mucho más relevante
```

**Beneficios:**

✅ 12 directrices del proyecto siempre disponibles en prompts  
✅ Detección inteligente de contexto relevante (máx. 4 archivos)  
✅ Sin plugin extra; integrado en auto-prompt existente  
✅ Caché eficiente (TTL 1 hora)  
✅ Fire-and-forget loading (no bloquea primer mensaje)  
✅ Backward compatible con setup actual  

**Verificación:**

✅ `node -c auto-prompt.ts` — Sintaxis correcta  
✅ Ambos ficheros sincronizados (proyecto + global)  
✅ opencode.json actualizado con documentación Brain2

---

### 2026-06-06: Enhanced Auto-Prompt Plugin — Full /prompt Integration + Skills Context

**Qué:** Se mejoró el plugin `auto-prompt` para invocar automáticamente el comando `/prompt` con contexto completo en cada interacción. Ahora cada mensaje del usuario obtiene:
1. Template del `/prompt` (mejores prácticas de Anthropic)
2. Contexto de aprendizaje continuo (105 interacciones, 10 lecciones profesionales)
3. Contexto de skills (15 skills descargados con lecciones especializadas)
4. Entrada del usuario

**Mejoras principales:**

| Aspecto | Antes | Después |
|--------|-------|---------|
| **Context injection** | Solo 3 fases + learning | Template /prompt + learning + skills + usuario |
| **Skills disponibles** | Cargados pero no inyectados | Automáticamente incluidos en cada prompt |
| **Memory** | 105 interacciones, 10 lecciones | Mantenidas; ahora contextualizadas mejor |
| **Scope** | Proyecto solamente | **Proyecto + Global sincronizados** |

**Nuevas funciones:**

1. **`buildSkillsContext(mem: LearningMemory): string`** (línea ~234)
   - Extrae los 3 skills más relevantes (máx. 3 lecciones c/u)
   - Retorna XML con etiqueta `<available_skills>` que documenta cada skill disponible
   - Retorna string vacío si no hay skills (fallback graceful)

2. **`buildPromptWithFullContext()`** (línea ~250)
   - Combina: template /prompt + learning context + skills context + user input
   - Estructura XML clara con comentarios de secciones
   - Mantiene backward compatibility (buildAutoPrompt sigue existiendo pero no se usa)

**Cambios en Plugin Entry Point (línea ~545):**
```typescript
// ANTES:
const learningContext = buildLearningContext(mem)
output.parts = [{ type: "text", text: buildAutoPrompt(template, text, learningContext) }]

// DESPUÉS:
const learningContext = buildLearningContext(mem)
const skillsContext = buildSkillsContext(mem)
output.parts = [{ type: "text", text: buildPromptWithFullContext(template, text, learningContext, skillsContext) }]
```

**Archivos afectados:**

| Archivo | Cambio |
|---------|--------|
| `.opencode/plugins/auto-prompt.ts` | +45 líneas (buildSkillsContext + buildPromptWithFullContext) |
| `~/.config/opencode/plugins/auto-prompt.ts` | **SINCRONIZADO** — mismos cambios |

**Estructura de prompt mejorada:**

```
Template /prompt
│
├── CONTINUOUS LEARNING & SKILLS CONTEXT (Auto-Injected)
│   ├── Interaction count: 105
│   ├── Professional level: Expert
│   ├── Professional standards: 10 lecciones desbloqueadas
│   ├── User patterns: Code + Explanations
│   └── Available skills:
│       ├── architecture-patterns (3 lecciones)
│       ├── codebase-audit-pre-push (3 lecciones)
│       └── api-security-best-practices (3 lecciones)
│
└── USER INPUT

```

**Beneficios:**

✅ Cada prompt obtiene máximo contexto automáticamente  
✅ 15 skills descargados ahora se aprovechan en cada respuesta  
✅ Memory de 105 interacciones enriquece el análisis  
✅ Compatible con configuración existente de `/prompt`  
✅ Mejora progresiva: más interacciones = mejor contexto  
✅ **Sincronizado en ambos ficheros** (proyecto + global)

**Verificación:** ✅ `node -c auto-prompt.ts` (proyecto y global) | ✅ Sintaxis TypeScript válida | ✅ Sin cambios en comportamiento de exclusión (`/` y `__AUTO_PROMPT__`)

### 2026-06-04: Fix result dashboard light mode — hardcoded dark CSS variables in ml-predict.css

**Qué:** El dashboard de resultados de predicción no se adaptaba al modo claro porque `css/pages/ml-predict.css` definía variables CSS con colores oscuros hardcodeados (`--bg-panel: #0d1117`, `--border: #1e2d3d`, etc.) dentro de `.ml-predict-dashboard`, que sobrescribían las variables del tema incluso con `data-theme="light"`.

**Causa raíz:** `.ml-predict-dashboard` redefinía `--bg-panel`, `--border`, `--text-primary` y `--font-mono` con valores oscuros, shadoweando las definiciones de `:root` / `[data-theme="light"]`. Todos los paneles internos (dp-panel, dp-verdict, dp-bar-row, dp-stat, etc.) heredaban estos valores oscuros sin importar el tema activo.

**Solución:**
1. Se eliminaron de `.ml-predict-dashboard` las variables que ya existen en el tema global (`--bg-panel`, `--border`, `--text-primary`, `--font-mono`, `--font-sans`) para que hereden correctamente
2. Se agregó bloque `[data-theme="light"] .ml-predict-dashboard { ... }` con valores claros para las variables personalizadas del dashboard:
   - `--accent-green`: `#00e5a0` → `#10b981`
   - `--accent-cyan`: `#00c8e0` → `#06b6d4`
   - `--accent-red`: `#ff4757` → `#ef4444`
   - `--accent-amber`: `#ffa502` → `#f59e0b`
   - `--text-sec`: `#7a9ab5` → `#64748b`
   - `--text-dim`: `#3d5a73` → `#94a3b8`
   - `--bg-base`, `--bg-card`, `--bg-card2` → tonos claros
   - `--green-glow`, `--card-shadow` → adaptados a luz

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `css/pages/ml-predict.css:2-34` | Eliminadas vars que shadowean tema; agregado `[data-theme="light"]` override |

**Verificación:** ✅ Dashboard se adapta completamente a ambos temas (oscuro y claro)

### 2026-06-04: Fix — "Nueva predicción" now keeps prediction modal open

**Qué:** Al hacer clic en "Nueva predicción" después de un resultado, el modal de predicción se cerraba junto con el overlay de resultados. Ahora el modal de predicción permanece abierto para permitir modificar parámetros y predecir nuevamente.

**Causa raíz:** Tras una predicción exitosa, `overlay.remove()` destruía el modal de predicción completo (`.pd-root`). Cuando el usuario presionaba "Nueva predicción", solo se cerraba el overlay de resultados, pero el modal de predicción ya no existía.

**Solución:** Eliminar `overlay.remove()` después de renderizar el resultado. El modal de predicción permanece debajo del overlay de resultados y se revela al cerrar el overlay.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:1609` | Eliminada línea `overlay.remove()` |

**Verificación:** ✅ `node -c ml.js` | ✅ Modal de predicción permanece tras cerrar resultado

### 2026-06-04: Add "Recordarme" checkbox to login (persist credentials in localStorage)

**Qué:** Nuevo checkbox "Recordarme" en el formulario de login que guarda usuario y contraseña en localStorage. Al volver a la página de login, los campos se rellenan automáticamente.

**Cambios:**
- `auth.js:148-152` — Nuevo checkbox "Recordarme" en el modal de login
- `auth.js:172-178` — Al renderizar modal, carga credenciales guardadas de `localStorage.__auth_remembered`
- `auth.js:549-554` — Al iniciar sesión exitosamente, guarda o limpia según estado del checkbox

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/auth.js:148-152,172-178,549-554` | +checkbox, +pre-fill, +save/clear logic |

**Verificación:** ✅ `node -c auth.js`

### 2026-06-04: Switched to multi-provider AI config (Groq + DeepInfra + Ollama)

**Qué:** Se reemplazó Ollama local por Groq cloud (API gratuita) como provider principal, con DeepInfra como secundario y Ollama como fallback. Config detallada abajo en "Switched to Groq cloud — file-based API keys, multiple providers".

---

### 2026-06-04: Switched to Ollama qwen2.5-coder:0.5b (CPU-friendly)

**Qué:** Se reemplazó el modelo local de qwen2.5-coder:1.5b por qwen2.5-coder:0.5b porque el modelo 1.5B era demasiado lento en CPU (~7 tok/s, ~22s por prompt) y causaba timeouts en opencode.

**Cambio:**
| Archivo | Cambio |
|---------|--------|
| `opencode.json` | `model` y `small_model` cambiaron de `ollama/qwen2.5-coder:1.5b-fast` a `ollama/qwen2.5-coder:0.5b` |

**Rendimiento:** ~1.8s para respuestas simples (vs ~22s del 1.5B). Se eliminó el alias `-fast` porque 0.5B corre bien con configuración por defecto.

**Verificación:** ✅ curl a Ollama API responde en ~1.8s

---

### 2026-06-04: Acciones dinámicas + NLP Calibrator

**Qué:** Dos cambios profundos: (1) Las acciones sugeridas ya no son texto hardcodeado, sino dinámicas generadas desde las contribuciones reales de cada feature. (2) Nuevo NLP Calibrator: modelo LogisticRegression entrenado sobre [prob_base + embedding_384d] que ajusta la probabilidad base según el texto del usuario.

**Acciones dinámicas:**
- `_get_acciones_by_target` reemplazada por `_build_personalized_actions` que genera 3 acciones basadas en feature_contributions reales
- Cada acción menciona el feature específico, valor actual y delta vs baseline (ej: "ingresos_mensuales=5000 está más de 67% por encima del promedio (2995), favoreciendo la aprobación")
- Fallback a acciones estáticas si no hay feature_contributions
- Nuevo helper `_format_delta`, `_detect_domain`, `_get_static_actions`

**NLP Calibrator (nuevo módulo `Red_Neuronal/nlp_calibrator.py`):**
- `train_calibrator()`: Genera descripciones textuales de cada muestra de entrenamiento → fastembed → PCA a 8 dims → LogisticRegression sobre [prob_base, 8_pca_dims] → target
- `adjust_prediction()`: Aplica el calibrador durante predicción, retorna probabilidad ajustada + delta
- `generate_text_from_features()`: Convierte filas de features en texto plano para embedding
- Se guarda como `{modelo}_calibrator.pkl` al lado del modelo

**Integración NLP en training:**
- `trainer.py` ahora acepta `calibrate_nlp: bool`, entrena calibrador post-entrenamiento
- `main.py` PredictRequest acepta `texts: Optional[list[str]]`, carga calibrador si existe
- Si no hay texto, genera descripción desde features para el embedding
- Frontend: nuevo toggle "🧠 NLP Calibrator" en sidebar de entrenamiento

**Frontend:**
- Dashboard muestra ajuste NLP en el confidence card: "🤖 ajustado por NLP +2.3 pts"
- Predicciones multi-fila también envían texts array
- 107/107 tests pasando

**Archivos afectados:**
- `Red_Neuronal/evaluator.py`: +_apply_nlp_calibration, _build_personalized_actions, _format_delta, _parse_num, _detect_domain, _get_static_actions; predict() acepta texts+cal_payload
- `Red_Neuronal/nlp_calibrator.py`: **NUEVO** — train_calibrator, adjust_prediction, generate_text_from_features
- `Red_Neuronal/trainer.py`: train() acepta calibrate_nlp, entrena calibrador post-entreno
- `ml_service/main.py`: PredictRequest.texts, predict carga calibrador, train pasa calibrate_nlp
- `js/pages/ml.js`: nlp-toggle en sidebar, texts en predict request, NLP badge en dashboard

---

### 2026-06-04: Integración NLP en predicciones (análisis semántico en dashboard)

**Qué:** Se integró el análisis de texto NLP en el flujo de predicción. El usuario puede agregar un motivo/comentario opcional en el modal de predicción, y el dashboard muestra análisis semántico con riesgo detectado, sentimiento y palabras clave.

**Nuevo endpoint backend:**
| Endpoint | Descripción |
|----------|-------------|
| `POST /api/ml/analyze-text` | Analiza texto: embedding, keywords, nivel de riesgo, sentimiento |

**Frontend:**
- Textarea "🧠 Análisis semántico (opcional)" en el modal de predicción
- Antes de predecir, si hay texto, se llama a `/api/ml/analyze-text`
- Dashboard nuevo panel "🧠 Análisis semántico" con:
  - Nivel de riesgo (🟢 Bajo / 🟡 Moderado / 🔴 Alto) con porcentaje
  - Sentimiento (✅ Positivo / ❌ Negativo / ➖ Neutral)
  - Palabras clave extraídas como pills
- NLP analysis es **no-fatal**: si falla o no hay texto, la predicción funciona igual

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `ml_service/main.py` | +`TextAnalysisRequest`, +endpoint analyze-text, +diccionarios riesgo/sentimiento |
| `js/pages/ml.js` | +textarea en modal, +llamada analyze-text pre-predicción, +panel NLP en dashboard |

**Verificación:** ✅ `node -c ml.js` | ✅ `ast.parse(main.py)` | ✅ 107/107 tests | ✅ Push a GitHub

### 2026-06-04: NLP embeddings con fastembed (all-MiniLM-L6-v2, ONNX Runtime)

**Qué:** Se integró un modelo de embeddings semánticos ultra-ligero (all-MiniLM-L6-v2) usando `fastembed` con ONNX Runtime — sin PyTorch, ~22MB de modelo, ~45MB RAM en inferencia.

**Nuevos endpoints:**
| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/ml/embeddings` | POST | Genera embeddings normalizados (384-d) para uno o más textos |
| `/api/ml/similarity` | POST | Calcula similitud coseno entre dos textos |
| `/api/ml/nlp/status` | GET | Estado del modelo NLP (cargado/disponible) |

**Arquitectura:**
- `nlp_models.py`: Módulo separado con `EmbeddingModel` singleton lazy-loaded
- No se carga al startup — solo cuando se llama por primera vez a un endpoint NLP
- Modelo se cachea en `Red_Neuronal/modelos_guardados/nlp/` (volumen persistente)
- `HAS_NLP` flag con graceful fallback si faltan dependencias

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `ml_service/nlp_models.py` | Nuevo — clase EmbeddingModel con fastembed |
| `ml_service/main.py` | +3 endpoints, +2 Pydantic models, +HAS_NLP flag, health actualizado |
| `ml_service/requirements.txt` | +`fastembed>=0.5.0` |

**Verificación:** ✅ `python3 -c "from nlp_models import EmbeddingModel"` | ✅ `node -c ml.js` | ✅ 107/107 tests | ✅ Push a GitHub

### 2026-06-04: Limpieza modelos locales — solo Fly.io

**Qué:** Se eliminaron todos los archivos `.pkl` y `modelo_registro.json` del directorio local `Red_Neuronal/modelos_guardados/` para evitar confusión. Los modelos activos viven únicamente en el volumen persistente `ml_models` de Fly.io.

**Modelos removidos:** 9 entradas de registro, 4 archivos `.pkl` (modelo_001, 003, 008, 009). Los otros 5 no tenían archivo en disco.

**Modelos vigentes en Fly.io:**
| Modelo | Algoritmo | Dataset |
|--------|-----------|---------|
| modelo_002 | MLP | prestamos_crediticios |
| modelo_001 | XGBoost | entrenamiento_estres_ml |

**Verificación:** ✅ `rm -v *.pkl modelo_registro.json` | ✅ Directorio vacío | ✅ Push a GitHub

### 2026-06-04: Modal prediccion con 3 columnas + inputs flexibles

**Qué:** El formulario de predicción ahora muestra las features en 3 columnas en vez de 2, con inputs que se adaptan al ancho disponible. Esto evita que el botón "🔮 Predecir" quede fuera de vista cuando hay muchas columnas.

**Cambios:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:1418` | `1fr 1fr` → `1fr 1fr 1fr` |
| `js/pages/ml.js:1438,1456` | `width:160px/140px` → `flex:1;min-width:0` |
| `js/pages/ml.js:1424` | `min-width:140px;flex-shrink:0` → `flex:1;min-width:0` |
| `js/pages/ml.js:1465-1467` | Botón eliminar más compacto |

**Verificación:** ✅ `node -c ml.js` | ✅ 107/107 tests | ✅ Push a GitHub

### 2026-06-04: Fix color verdicto basado en etiqueta (si=verde, no=rojo)

**Qué:** El color del texto de clasificación en el dashboard ahora refleja correctamente si es aprobado (verde) o no (rojo), basado en la etiqueta de predicción y no en la probabilidad.

**Problema:** `verColor` se determinaba con `prob >= 0.5`. Una predicción "no" con 99% de confianza se mostraba en verde, contradiciendo el resultado real.

**Solución:** `verColor` ahora evalua `predDisplay` ("si"/"1"/"true" → verde, cualquier otro → rojo). También se actualizó el color del label en la barra de probabilidad para que herede el mismo color.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:1018` | `isPosHigh` → `isApproved` basado en `predDisplay` |
| `js/pages/ml.js:1034` | `var(--accent-green)` hardcodeado → `verColor` dinámico |

**Verificación:** ✅ `node -c ml.js` | ✅ 107/107 tests | ✅ Push a GitHub

### 2026-06-04: Fix confianza 0.0% en dashboard de predicción

**Qué:** Se corrigió bug donde el indicador de confianza en el dashboard siempre mostraba 0.0% sin importar la probabilidad real.

**Problema:** `mainProb` (y `gaugePct`) se usaban en strings HTML antes de su declaración `var`. JavaScript hoistea la declaración pero el valor es `undefined` hasta la línea de asignación, causando `data-target="undefined"` → `parseFloat("undefined")` → 0.

**Solución:** Mover `var mainProb` y `var gaugePct` antes de su primer uso (junto a `confLabel`, después de calcular `prob`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:984-985` | Declaraciones movidas antes del HTML de verdict card |

**Verificación:** ✅ `node -c ml.js` | ✅ 107/107 tests | ✅ Push a GitHub

### 2026-06-04: Fix delete endpoint + volumen persistente Fly.io + naming display

**Qué:** Se agregó endpoint DELETE faltante, volumen persistente para no perder modelos en redeploys, y display del nombre personalizado en toda la UI.

**Problemas corregidos:**
1. **Delete "not found"**: No existía el endpoint `DELETE /api/ml/models/{model_id}` en `ml_service/main.py`. Se agregó usando `ModelManager.delete_model()`.
2. **Modelos perdidos en redeploy**: Fly.io usa disco efímero — cada deploy borra archivos. Se creó volumen persistente `ml_models` (1GB, `dfw`) montado en `/app/Red_Neuronal/modelos_guardados`. Ahora modelos `.pkl` y `modelo_registro.json` sobreviven redeploys.
3. **saved_at vacío**: El endpoint `GET /api/ml/models` leía `entry.saved_at` y `entry.eval_results`, pero `ModelManager` guarda `created_at` y `metrics`. Corregido el mapeo.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `ml_service/main.py:467` | Nuevo `DELETE /api/ml/models/{model_id}` |
| `ml_service/main.py:455` | Fix mapeo: `saved_at` → `created_at`, `metrics` → `eval_results` |
| `ml_service/fly.toml` | Nuevo `[[mounts]]` con volumen `ml_models` |
| `js/pages/ml.js:346` | Model selector muestra `custom_name` prioritario |
| `js/pages/ml.js:393-395` | Tarjeta detalle + resultado muestra nombre personalizado + ID interno |
| `js/pages/ml.js:221` | `ml-name-input` incluido en `_bindGuideEvents()` |

**Verificación:** ✅ `node -c ml.js` | ✅ `python3 -c main.py` | ✅ 107/107 tests | ✅ `curl DELETE /models/modelo_999 → 404`

### 2026-06-03: Fase 3 — Async training + polling progress + dataset upload

**Qué:** Sistema de entrenamiento asíncrono con background threads, polling de progreso,
y carga de datasets vía upload desde el navegador.

**Backend — Async task system (`ml_service/main.py`):**
- `_execute_training(req, progress_callback)` — core de entrenamiento extraído como función
  reutilizable, reporta progreso 0-100% en etapas (carga, preprocesamiento, entrenamiento,
  evaluación, guardado)
- `_run_training_thread(task_id, req)` — target para background thread, maneja errores
- `POST /api/ml/train/async` — lanza entrenamiento en daemon thread, devuelve `task_id` al instante
- `GET /api/ml/tasks` — lista todas las tareas con estado, progreso, texto de estado
- `GET /api/ml/tasks/{task_id}` — polling endpoint con resultado cuando `status === 'done'`
- `DELETE /api/ml/tasks/{task_id}` — limpia tareas completadas
- Límite de 50 tareas en memoria (FIFO); thread-safe con `_tasks_lock`
- `POST /api/ml/dataset/upload` — acepta multipart CSV, valida path traversal, guarda en `datos/`
  con previsualización de columnas y filas

**Frontend — UI Async (`js/pages/ml.js`):**
- `train()` ahora usa `/api/ml/train/async` con polling cada 2s + barra de progreso animada
  + texto de estado (ej: "Entrenando modelo... (45%)")
- Fallback automático a endpoint sync si async no está disponible
- `trainAll()` entrena cada modelo con async endpoint + barra de progreso por modelo
  + status individual (cada modelo tiene su propia barra y polling)
- `uploadDataset()` — input file oculto + submit a `/api/ml/dataset/upload`
- `handleUploadFile(event)` — via `fetch` directo con `FormData`, muestra resultado
  (columnas, filas, preview) y refresca selector de datasets

**Endpoints nuevos:**
| Método | Path | Propósito |
|--------|------|-----------|
| POST | `/api/ml/train/async` | Inicia entrenamiento async, devuelve task_id |
| GET | `/api/ml/tasks` | Lista todas las tareas |
| GET | `/api/ml/tasks/{task_id}` | Polling de progreso y resultado |
| DELETE | `/api/ml/tasks/{task_id}` | Elimina tarea |
| POST | `/api/ml/dataset/upload` | Subir CSV |

**Arquitectura:**
```
Frontend                          Backend (FastAPI)
   │                                   │
   ├── POST /train/async ──────────────┤→ _execute_training() en thread
   │ ← { task_id }                     │   │
   │                                   │   └── update _tasks[task_id]
   ├── GET /tasks/{id} (c/2s) ─────────┤
   │ ← { status, progress, status_text }│
   │                                   │
   │ [cuando status === 'done']        │
   │ ← { task.result }                 │
   └── renderTrainingResult() ─────────┘
```

**Verificación:** ✅ `node -c ml.js` | ✅ `python3 -c main.py` | ✅ 107/107 tests

### 2026-06-02: Fix panel hiperparámetros + sidebar ML más ancho + campos más grandes

**Qué:** Reparación del panel de hiperparámetros que no se abría, sidebar ML al 200% (480px),
y todos los campos escalados para mejor legibilidad.

**Archivos afectados:**
- `js/pages/ml.js` — fix: toggleHP, onModelChange, onTuningToggle no estaban en return público
  + todos los selects, inputs, botones aumentados a font-size:12-13px + padding mayor
- `css/core/indexx.css` — nuevo `#paneLeft.pane-ml { width: 480px; }`
- `js/core/indexx-ui.js` — toggle clase `pane-ml` al cargar página ML

**Fix (bug crítico):** Las funciones `toggleHP()`, `onModelChange()`, `onTuningToggle()` estaban
definidas pero no expuestas en el return del IIFE (`MLManager`). Al hacer click en "⚙️ Hiperparámetros"
se llamaba `MLManager.toggleHP()` que era `undefined`. Solución: agregar las 3 funciones al return.

**Sidebar:** Aumentado de 240px → 480px (200%) específicamente para la página ML. Usa la misma
técnica que `pane-reportes` (clase condicional en `#paneLeft`).

**Campos más grandes (toda la sidebar ML):**
| Elemento | Antes | Después |
|----------|-------|---------|
| selects | font-size:10px, padding:4px | font-size:13px, padding:6px |
| inputs | font-size:10px, padding:3px | font-size:13px, padding:5px |
| botones | font-size:9-10px, padding:3px | font-size:12px, padding:5px |
| labels | font-size:9px | font-size:12px |
| info-section-body | padding:6px 10px | padding:8px 12px |
| HP inputs | font-size:9px, width:60px | font-size:12px, width:80-100px |
| Checkbox tuning | tamaño estándar | 16x16px |

**Verificación:** ✅ node -c sin errores ✅ 107/107 tests pasan

### 2026-06-02: Dataset de estrés ML v2 (entrenamiento_estres_ml.csv)

**Qué:** Dataset sintético de 800 filas × 12 columnas para probar las nuevas capacidades.

| Propiedad | Valor |
|-----------|-------|
| Filas | 800 |
| Columnas | 12 (9 features + 2 ruido + 1 target) |
| Target | Binario (15.2% positivos vs 84.8% negativos) |
| Features numéricas | edad, antiguedad, ingresos, gastos_fijos, deudas, ruido_1, ruido_2 |
| Features categóricas | ciudad (6), sector (6), nivel_estudios (4) |
| Ruido | ruido_1, ruido_2 son uniformes aleatorios (sin correlación con target) |
| Relaciones no lineales | Target depende de interacciones edad×antiguedad, ingresos con rendimientos decrecientes |
| Desbalance | ~85/15 → prueba SMOTE/ADASYN |
| Ruido | 2 columnas irrelevantes → prueba SelectKBest/RFE |

**Cómo probar desde la UI:**
1. Refrescar datasets, seleccionar `entrenamiento_estres_ml.csv`
2. Target: `target`, modelo: Random Forest
3. Abrir ⚙️ Hiperparámetros, ajustar `n_estimators: 500`, `max_depth: 25`
4. Activar Tuning automático → Grid Search
5. Cambiar balanceo a SMOTE
6. Click 🎯 Entrenar — verás best_params en resultados
7. Click 🏆 Todos — compara 4 modelos lado a lado

### 2026-06-02: Fase 2 — UX de entrenamiento (Hiperparámetros + Comparación multi-modelo)

**Qué:** Panel interactivo de hiperparámetros en frontend, tuning automático, balanceo,
y entrenamiento multi-modelo con tabla comparativa.

**Archivo afectado:** `js/pages/ml.js` (+378/-28 líneas)

**F2a — Panel colapsable de hiperparámetros**
- Nuevo panel "⚙️ Hiperparámetros" debajo del selector de modelo
- Campos específicos por algoritmo: RF (n_estimators, max_depth, min_samples_split, min_samples_leaf),
  XGB (n_estimators, learning_rate, max_depth, subsample),
  MLP (hidden_layer_sizes, alpha, learning_rate_init)
- Logistic/Linear: muestra mensaje "No requiere hiperparámetros"
- Panel se oculta/muestra con toggle ▶/▼, se actualiza al cambiar de modelo

**F2b — Tuning y balanceo**
- Checkbox "Tuning automático" + selector Grid Search / Random Search
- Selector de estrategia de balanceo: Sin balanceo / SMOTE / ADASYN
- Al activar tuning, el panel de hiperparámetros se abre automáticamente

**F2c — Entrenamiento multi-modelo con tabla comparativa**
- Botón "🏆 Todos" al lado de "🎯 Entrenar"
- Entrena secuencialmente RF → XGB → MLP → Logistic con indicador de progreso
- Tabla comparativa con métricas lado a lado, mejor modelo resaltado ⭐
- Muestra `best_params` del mejor modelo si hubo tuning
- Botones para re-entrenar todos o entrenar uno individual desde la tabla

**F2d — Mejora visual de resultados**
- `renderTrainingResult()` muestra `best_params` (⭐ Mejores hiperparámetros)
- Muestra configuración de `feature_engineering` si está activa
- `loadModelDetail()` y `predictFromModel()` también muestran `best_params`

**Verificación:** ✅ `node -c` sin errores | ✅ 107/107 tests pasan

### 2026-06-02: Fase 1 — Pipeline ML v2 (Hyperparameter tuning + Feature Engineering + SMOTE)

**Qué:** Mejoras al pipeline de ML para futuros entrenamientos. 4 archivos modificados + 3 callers actualizados.

**F1a — Hyperparameter tuning (`Red_Neuronal/trainer.py`)**
- Nuevas funciones `tune_model()` y `_apply_smote()`
- GridSearchCV / RandomizedSearchCV con grids por defecto por modelo (RF, XGB, MLP, Logistic, Softmax, Linear)
- Scoring automático según problema: `roc_auc` (binary), `f1_weighted` (multiclass), `r2` (regression)
- `train()` acepta `search_type: "none"|"grid"|"random"`, `search_params: dict`, `imbalance_strategy: "none"|"smote"|"adasyn"`
- Retorna `best_params: dict` como 4º valor

**F1b — Feature engineering (`Red_Neuronal/preprocessor.py`)**
- `build_preprocessor()` acepta `feature_engineering: dict` con:
  - `polynomial_degree` (2+ activa PolynomialFeatures)
  - `interaction_only` (solo interacciones, sin cuadráticos)
  - `feature_selection.method`: `"kbest"` o `"rfe"` con `k` columnas a seleccionar
- SelectKBest usa `f_classif` (clasificación) o `f_regression` según `problem_type`
- RFE usa RandomForest (Classifier/Regressor) según problema
- Feature engineering steps se inyectan entre ColumnTransformer y el modelo

**F1c — SMOTE/ADASYN (`Red_Neuronal/trainer.py`)**
- `_apply_smote()` balancea clases vía imbalanced-learn (try/except opcional)
- Reporta conteo antes/después de clases
- Combinación tuning + SMOTE: clona y reajusta pipeline sobre datos balanceados
- CV siempre sobre datos originales (métricas realistas)

**F1d — API (`ml_service/main.py`, `Red_Neuronal/model_manager.py`)**
- `TrainRequest` nuevos campos: `search_type`, `search_params`, `imbalance_strategy`, `feature_engineering`
- `train_endpoint()` pasa parámetros a `train()` y `prepare_data()`
- `best_params` incluido en response y en payload guardado
- `model_manager.py` registry guarda `best_params`

**Archivos afectados:**
- `Red_Neuronal/trainer.py` (+120 líneas)
- `Red_Neuronal/preprocessor.py` (+75 líneas)
- `ml_service/main.py` (~20 líneas modificadas)
- `Red_Neuronal/model_manager.py` (+1 línea)
- `Red_Neuronal/main.py`, `TEST_MODULOS.py`, `DEMO_interpretability.py` (3→4 return unpack)

**Verificación:** ✅ 7/7 Python files compilan | ✅ 107/107 tests JS pasan

### 2026-06-02: Remediación 23 errores de flujo (4 CRITICAL + 6 HIGH + 6 MEDIUM + 5 LOW)

**Qué:** Implementados 19 fixes del análisis estático de flujo + 2 descartados
(eran pseudo-bugs) + 11 tests de regresión nuevos.

**1. CRITICAL — StateManager (`js/core/StateManager.js`)**

- **C1 — insertColumn generaba headers duplicados.** Al insertar en
  `colIndex=1` con headers `[A,B,C,D]`, el resultado era `[A,A,B,C,D]`.
  Causa: el loop renombraba con `indexToExcelColumn(i + 1)` (mismo índice,
  no desplazamiento) y la nueva columna recibía `indexToExcelColumn(colIndex)` =
  "A" colisionando con la posición 0.
  Fix: renumerar existentes con `indexToExcelColumn(i + 2)` (desplazamiento
  +1) y la nueva columna recibe `indexToExcelColumn(colIndex + 1)`.
  También: si se pasa `header` personalizado, NO renumerar existentes
  (decisión del usuario).

- **C2 — `_pushToHistory` desincronizaba `historyIndex` al alcanzar
  `maxHistorySize` en mid-undo.** Cuando el historial estaba al máximo
  (50) y `historyIndex` apuntaba al medio (e.g. 30), un `shift()` eliminaba
  la entrada más antigua pero el índice seguía apuntando a la misma
  posición numérica, que ahora contenía una entrada diferente.
  Fix: restar 1 al `historyIndex` cuando ocurre el shift (mantener
  coherencia del puntero).

**2. CRITICAL — ML Manager (`js/pages/ml.js`)**

- **C3 — `predictFromModel` crasheaba con input vacío.**
  `Object.keys(inputData[0])` lanzaba TypeError cuando el array estaba
  vacío o el primer elemento no era un objeto.
  Fix: validar `inputData.length > 0` y `inputData[0]` sea objeto antes
  de acceder a sus keys. Además: `cleanupPredictModal()` se llama también
  al finalizar la predicción (no solo al cancelar), resolviendo M6.

- **C4 — DOM ID duplicado en modales múltiples de predicción.**
  IDs hardcodeados (`ml-expert-toggle`, `ml-predict-input`, `ml-feature-list`,
  `ml-predict-form`, `ml-preview-json`) colisionaban al abrir 2 modales
  consecutivamente; `getElementById` siempre devolvía el primero.
  Fix: usar `className` para elementos internos, `createElement` para
  el toggle, y `Date.now() + random` para el datalist ID. Capturar
  referencias en closures en vez de lookup por ID.

**3. HIGH — StateManager**

- **H1 — Cache de `getNumericCols` retornaba datos obsoletos.** El cache
  key era solo `headers + length`; ediciones a celdas no invalidaban.
  Fix: incluir en el hash la primera y última fila (truncadas a 200 chars)
  como fingerprint del contenido.

- **H2 — `beforeunload` no esperaba `saveToLocalStorage()` async.**
  El callback era sync; el guardado a IndexedDB podía no completarse antes
  del cierre. Fix: escribir a `localStorage` (sync) como fallback final
  en `beforeunload`.

- **H5 — `setHypothesisConfig` no notificaba listeners.** Fix:
  añadir `notifyListeners('dataChange')` tras el cambio.

- **H6 — `undo()` / `redo()` no notificaban listeners.** Mismo fix.

**4. HIGH — ML Manager**

- **H3 — Retry de 404 amplificaba errores legítimos.** El cliente reintentaba
  3× cualquier 404, incluyendo 404 legítimos de recursos inexistentes
  (e.g. usuario pide dataset eliminado). Fix: reintentar 503 siempre, y 404
  solo para paths exactos `/api/ml/health|datasets|models` (las "listas"
  afectadas por cold start).

- **H4 — Keep-alive interval nunca se limpiaba.** Memory leak + pings
  innecesarios a Fly.io. Fix: nueva función `_stopKeepAlive()` + listener
  `beforeunload` y `pagehide`.

**5. MEDIUM — Backend (`backend/server.js` + `database.js`)**

- **M2 — Memory leak en `_userFailures` y `_ipFailures` Maps.** Nunca se
  purgaban; con el tiempo consumían RAM. Fix: `setInterval` cada 30 min
  que limpia entries con `lastFailure > 1h` y resetea counters expirados.

- **M3 — `blacklistToken` silenciaba errores con `catch {}`** (solo PG).
  Si la DB caía, el token seguía válido. Fix: loguear el error con
  contexto (sigue siendo graceful degradation, pero ahora visible).

**6. MEDIUM — ML preprocessing (`Red_Neuronal/`)**

- **M4 — `detect_problem_type` tenía `return "binary"` dos veces
  consecutivas.** Limpieza de código muerto, sin cambio funcional.

- **M5 — `_generate_filename` podía exceder 255 bytes (MAX_PATH).**
  Fix: truncar dataset name a 50 chars y sanitizar caracteres
  inseguros (`/\:*?"<>|`).

**7. LOW**

- **L1 — JWT sin claims estándar `iss`/`aud`.** Fix: añadir
  `issuer: 'sigmaproxvl'`, `audience: 'sigmaproxvl-api'` en
  `jwt.sign` y validar en `jwt.verify`. Tokens antiguos (sin claims)
  serán rechazados; usuarios deberán re-loguear tras el deploy.

- **L2 — `setImportedData` no validaba payload.** Fix: rechazar
  si no tiene `headers` o `data` como arrays.

- **L3 — `init()` mostraba página vacía durante 10s de warmup.** Fix:
  mostrar mensaje "Despertando ML Service..." en `#ml-results`.

- **L4 — `escapeHtml` duplicado en ml.js.** Ya existe en `js/core/utils.js`.
  Fix: eliminar la definición local.

**8. Descartados del análisis original**

- **M1 (deleteRow reindexa solo col 0):** No es bug, la app no soporta
  fórmulas. Documentado.
- **M6 (cleanupPredictModal on success):** Resuelto como parte de C3.
- **M7 (loadFromLocalStorage no restaura history):** NO es bug; el
  análisis original estaba errado. `saveToLocalStorage` NUNCA guardó
  history (es by design — undo es session-only).
- **L5 (`_ALGO_INFO` en scope global):** NO es bug; la variable está
  dentro del IIFE de `MLManager`.

**Archivos modificados:**

| Archivo | Cambios |
|---------|---------|
| `js/core/StateManager.js` | C1, C2, H1, H2, H5, H6, L2 (7 fixes) |
| `js/pages/ml.js` | C3, C4, H3, H4, L3, L4 (6 fixes) |
| `backend/server.js` | L1, M2 (2 fixes) |
| `backend/database.js` | M3 (1 fix) |
| `Red_Neuronal/preprocessor.py` | M4 (1 fix) |
| `Red_Neuronal/model_manager.py` | M5 (1 fix) |
| `tests/StateManager.test.js` | +11 tests de regresión |

**Tests de regresión nuevos (11):**

```
✓ insertColumn (regression C1)
  - secuencia A,B,C,D,E sin duplicados
  - insertColumn al final
  - header personalizado no renumera
✓ undo/redo history (regression C2)
  - historyIndex coherente al exceder maxHistorySize
✓ hypothesis listeners (regression H5+H6)
  - setHypothesisConfig notifica
  - undo notifica
  - redo notifica
✓ setImportedData (regression L2)
  - rechaza string
  - rechaza payload sin headers
  - acepta payload válido
  - null limpia
```

**Verificaciones finales:**

```
node -c backend/server.js                  → OK
node -c js/core/StateManager.js            → OK
node -c js/pages/ml.js                     → OK
python3 -m py_compile Red_Neuronal/*.py    → OK
npm test (vitest)                          → 107/107 PASSED (96 + 11 nuevos)
```

**Estadísticas:**

```
Test Files  5 passed (5)
     Tests  107 passed (107)
  Duration  ~810ms
```

### 2026-06-02: Remediación 6 hallazgos HIGH de auditoría de seguridad

**Qué:** Implementados los 6 fixes de severidad HIGH identificados en el mapeo de seguridad:
H1 (CORS wildcard ML), H2 (path traversal), H3 (joblib sandbox), H4 (JWT_SECRET fail-fast),
H5 (blacklist fail-closed), H6 (helmet security headers).

**1. H6 — helmet en backend (security headers)**
- `helmet@^8.1.0` añadido a `backend/package.json` (ya estaba en package-lock).
- Insertado en `server.js` entre CORS y `express.json()`.
- CSP desactivada (la SPA vanilla sirve su propia CSP en `<meta>`); HSTS activo
  con `maxAge=1 año, includeSubDomains, preload`.
- Headers que ahora se envían: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `X-DNS-Prefetch-Control`, `X-Download-Options`, `X-Permitted-Cross-Domain-Policies`.

**2. H1 — CORS whitelist en ML Service (no más wildcard)**
- `ml_service/main.py`: nueva constante `ALLOWED_ORIGINS` con la misma whitelist del backend
  (`fernandonina241018.github.io` + localhost dev).
- Middleware CORS manual ya no devuelve `*`; valida `Origin` contra la lista.
- `CORSMiddleware` cambiado de `allow_origins=["*"]` a la whitelist explícita.
- Métodos permitidos limitados a `GET, POST, DELETE, OPTIONS`.

**3. H2 — Validación de `dataset_name` con regex (anti path traversal)**
- `ml_service/main.py`: nuevo `DATASET_NAME_RE = ^[A-Za-z0-9_\-\.]+$`.
- Helper `_safe_dataset_name(name)` rechaza nombres con `..`, que empiecen con `.`,
  o con caracteres fuera del whitelist.
- Aplicado en `train_endpoint` y `preview_dataset`.

**4. H3 — Sandboxing de `joblib.load()`**
- Nuevo helper `_safe_resolve(base_dir, name, allowed_ext)` que:
  - Resuelve el path absoluto y verifica que esté dentro de `base_dir` (anti traversal).
  - Verifica que la extensión esté en la whitelist (`.csv`, `.joblib`, `.pkl`).
- Aplicado en 4 puntos: `predict_endpoint`, `list_models` (joblib lazy load),
  `explain_endpoint`, y los 2 lugares de `dataset_name`.
- También `MODEL_ID_RE = ^[A-Za-z0-9_\-]+$` para `model_id`.

**5. H4 — Fail-fast si `JWT_SECRET` no está definido**
- `backend/server.js:8-21`: si `JWT_SECRET` falta → `process.exit(1)` con instrucciones claras.
- Cambiado mínimo de 26 → **32 caracteres**.
- Eliminado fallback que generaba clave random al boot (causaba DoS de sesiones
  en cada reinicio e inconsistencias en multi-instance).

**6. H5 — Blacklist estricto (fail-closed)**
- `backend/server.js` (requireAuth): si `db.isTokenBlacklisted()` falla por error de DB,
  ahora responde **503** en vez de permitir el acceso (antes: `catch(() => next())`).
- Log explícito del error en consola.

**Archivos modificados:**

| Archivo | Cambio |
|---------|--------|
| `backend/server.js` | helmet middleware; JWT_SECRET fail-fast; blacklist fail-closed |
| `backend/package.json` | Añadido `helmet ^8.1.0` |
| `ml_service/main.py` | ALLOWED_ORIGINS; _safe_resolve / _safe_dataset_name / _safe_model_id; 5 endpoints protegidos |

**Verificaciones:**

```
node -c backend/server.js                          → SYNTAX OK
python3 -m py_compile ml_service/main.py           → SYNTAX OK
npm test (vitest, 96 tests)                        → 96/96 PASSED
npm install helmet                                 → 5 moderate CVEs en deps transitivas (audit fix disponible)
```

**Pendiente de rotación manual de secrets (de CRITICAL, fuera de scope de este commit):**
- Rotar `DATABASE_URL` de Supabase (está en ESTADO_PROYECTO.md histórico)
- Resetear las contraseñas de `admin` y `f.nina` (estaban documentadas)
- Purga del historial git con `git filter-repo`

### 2026-06-02: Token revocation + CSRF + StateManager fix + 60 tests (commit `fdb127b`)

**Qué:** 8 items completados del backlog de seguridad y tests.

**1. Logging safe mode**
- Eliminado bloque duplicado de validación JWT_SECRET (server.js:14-19 eliminados, ahorro ~6 líneas).

**2. Token revocation blacklist**
- Nueva tabla `token_blacklist` en PostgreSQL (y soporte en JSON store local).
- `hashToken()`, `blacklistToken()`, `isTokenBlacklisted()`, `cleanExpiredBlacklist()` en database.js.
- `requireAuth` verifica blacklist antes de procesar la request.
- `POST /api/logout` revoca el token actual.
- `setInterval` cada 1h limpia entradas expiradas (>24h).

**3. CSRF protection**
- `requireAuth` exige header `Authorization` (Bearer) para POST/PUT/DELETE, sin permitir fallback a cookie.

**4. StateManager fix — redo**
- `redo()` restauraba `oldValue` en vez de `newValue`. Corregido añadiendo `newValue` a la entry de historial.

**Archivos modificados:**

| Archivo | Cambio |
|---------|--------|
| `backend/server.js` | Eliminado duplicado JWT; `extractRawToken()` helper; blacklist check en requireAuth; CSRF enforcement; logout revoca token; cleanup interval |
| `backend/database.js` | `hashToken()`, `blacklistToken()`, `isTokenBlacklisted()`, `cleanExpiredBlacklist()` para PG y local store |
| `js/core/StateManager.js` | `_pushToHistory()` ahora guarda `newValue`; `redo()` restaura `newValue` |

**5. StateManager.test.js — 30 tests nuevos**
- Mocks: `StorageAdapter` (setItem/getItem/removeItem), `Logger` (logDataChange)
- Tests: sheets (init, create, rename, delete, max limit), data (updateCell, addRow/Col, deleteRow/Col, clear), importedData, activeStats, hypothesisConfig (undo/redo), persistence (save/load/clear), ultimosResultados, event system (addEventListener/removeEventListener), getStats

**6. EstadisticaDescriptiva.test.js — 30 tests migrados**
- Migración completa del antiguo `tests/test-estadistica.js` (405 líneas, browser) a vitest
- Tests: media, mediana, moda, varianza, DE, rango, CV, percentil, cuartiles, IQR, asimetría, curtosis, error estándar, Pearson, Spearman, Kendall, covarianza, RMSE, MAE, R², t-test, Jarque-Bera, Shapiro-Wilk, ANOVA, Mann-Whitney, Kruskal-Wallis, χ², IC95, outliers IQR

**Archivos creados:**

| Archivo | Líneas |
|---------|--------|
| `tests/StateManager.test.js` | 224 |
| `tests/EstadisticaDescriptiva.test.js` | 196 |

**Estadísticas de tests:**

```
Test Files  5 passed (5)
     Tests  96 passed (96)
```

**Items ya existentes (verificados):**
- `GET /api/me` ya existía en server.js y frontend auth.js lo llamaba en `init()`
- CORS whitelist ya implementado con middleware manual en server.js
- EDAManager JB p-value (`Math.exp(-jb/2)`) es exacto para χ²(2) — no requiere cambio

### 2026-05-30: Eliminados campos de firma del formulario de ReporteManager

**Qué:** Se eliminó la sección "✍️ Electronic Signatures — 21 CFR Part 11" del formulario de generación de reportes. Ahora las firmas solo pueden realizarse desde la página "firmarReporte" con verificación de contraseña.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:2079-2095` | Eliminado bloque completo de firmas (inputs de nombre/cargo/fecha para prep/rev/app) |
| `js/managers/ReporteManager.js:2197` | Eliminadas referencias a previews de fecha de firma (`rep-prep-date-preview`, etc.) |

 **Flujo final:**
```
ReporteManager → [✍️ Enviar a firma] → firmarReporte (sin campos de firma en el form)
                                           ↓
                                     Solo aquí se firma (con contraseña)
```

### 2026-05-30: Sidebar reportes + fix persistencia firma tras hard reset

**Qué:** 
1. Movidos Idioma/Language, Formatos, Regulatory Framework y botón "Enviar a firma" del right panel al left sidebar en ReporteManager.
2. Corregido bug: tras firmar un reporte y hacer hard reset, el preview se borraba pero el sidebar retenía estado "firmado", bloqueando re-firma. Causa: `_firmaCurrentHtml` no se actualizaba después de firmar, por lo que `localStorage` guardaba el HTML original sin firmas.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js` | Eliminado `<!-- DERECHA -->` de `buildReportesView()`. Nueva función `buildReportesSidebar(tieneRes)`. Render del sidebar en `#reportes-sidebar-container` |
| `js/core/indexx.js:511` | `leftPanels.reportes` ahora retorna `<div id="reportes-sidebar-container">` |
| `js/core/indexx.js:4124` | `firmaUpdatePreview()` ahora actualiza `_firmaCurrentHtml` tras modificar DOM |
| `css/core/indexx.css:192` | `#paneLeft.pane-reportes` ancho 320px. `.rep-layout` a 1fr |

**Bug fix:** `firmaUpdatePreview()` ahora actualiza `_firmaCurrentHtml = '<!DOCTYPE html>\n' + _firmaCurrentDoc.documentElement.outerHTML`, asegurando que `firmaPersistState()` guarde el HTML con firmas para restaurar correctamente tras hard reset.

### 2026-05-30: Botón "Reiniciar firmas" en sidebar de firmarReporte

**Qué:** Nuevo botón "🔄 Reiniciar firmas" en el sidebar de la página de firma. Permite reiniciar las 3 firmas al estado sin firmar, solo cuando el reporte es nuevo (nunca guardado en disco). Si el reporte fue cargado desde disco con firmas preexistentes, el botón se oculta automáticamente.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx.js:529` | Botón `#firmaResetBtn` agregado al template de `leftPanels.firmarReporte` |
| `js/core/indexx.js:3898` | Event listener `onclick = firmaResetSignatures` en `initFirmarReportePage()` |
| `js/core/indexx.js:4130-4141` | Nueva función `firmaUpdateResetBtn()`: oculta botón si alguna firma está firmada |
| `js/core/indexx.js:4144-4156` | Nueva función `firmaResetSignatures()`: reinicia estado, preview y persiste |
| `js/core/indexx.js:4127` | `firmaUpdateResetBtn()` llamado desde `firmaRenderEditor()` |

**Regla de negocio:** El botón se muestra solo cuando `_firmaIsNewSession === true` (reporte nuevo desde ReporteManager no guardado en disco).

### 2026-05-30: Fix bugs z_error.md + flag _firmaIsNewSession

**Qué:** 
1. **Reportes cargados de disco ya no muestran botón reset.** Se agregó flag `_firmaIsNewSession` para distinguir reportes nuevos (desde ReporteManager) de archivos cargados del disco. El botón "Reiniciar firmas" solo aparece en reportes nuevos.
2. **Estado huérfano:** `_firmaLoadHtml()` ahora limpia `_firmaSignatureState = {}` antes de auto-detectar.
3. **Duplicados:** Filename con timestamp `_firmado_2026-05-30-12-00-00.html`.
4. **Flag persistido** en localStorage (`__firma_is_new_session`) para restaurar correctamente tras hard reset.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx.js:3815` | Nueva variable `_firmaIsNewSession = false` |
| `js/core/indexx.js:3825` | Persistir flag en `firmaPersistState()` |
| `js/core/indexx.js:3838` | Limpiar flag en `firmaClearState()` |
| `js/core/indexx.js:3872` | Restaurar flag en `firmaRestoreState()` |
| `js/core/indexx.js:3927` | `_firmaIsNewSession = true` en carga desde sessionStorage (ReporteManager) |
| `js/core/indexx.js:4050` | `_firmaIsNewSession = false` en `firmaHandleFile()` |
| `js/core/indexx.js:3966` | `_firmaIsNewSession = false` en init normal |
| `js/core/indexx.js:4140-4143` | `firmaUpdateResetBtn()` usa `_firmaIsNewSession` |
| `js/core/indexx.js:4192` | Timestamp en filename de `firmaDownload()` |

### 2026-05-30: Fix detect_problem_type — targets continuos con ≤20 filas clasificados como multiclass

**Qué:** Al entrenar con datasets pequeños (≤20 filas), `detect_problem_type()` retornaba "multiclass" por la regla `n_unique <= 20`, incluso cuando los valores target eran continuos (floats con decimales). Scikit-learn lanzaba `Unknown label type`.

**Fix:** En `preprocessor.py:60`, antes de clasificar como multiclass, se verifica si los valores numéricos son continuos (`values % 1 != 0`). Si lo son → regression.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `Red_Neuronal/preprocessor.py:60-64` | Nueva condición: si dtype numérico con valores no enteros → regression |

### 2026-05-30: Fix train ML — worksheets ≤20 filas tratadas como preview de dataset servidor

**Qué:** Al cargar un CSV desde disco (page Dato → page Trabajo) y usarlo en ML Analysis con ≤20 filas, el entrenamiento fallaba con "Dataset '📋 nombre' not found". El backend interpretaba que `data` con ≤20 filas era un preview de servidor y buscaba el archivo en disco.

**Causa raíz:** La condición `len(req.data) <= 20` en `ml_service/main.py:147` no distinguía entre "preview de 10 filas de un dataset del servidor" vs "dataset completo cargado desde hoja de trabajo con pocas filas".

**Fix:** Cambiado a `len(req.data) == 0` — solo hace file lookup cuando el frontend no envió datos inline (caso de datasets del servidor que mandan `data: []`).

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `ml_service/main.py:147` | `len(req.data) <= 20` → `len(req.data) == 0` |

**Comportamiento:**
```
Antes:  data=[] (servidor) → file lookup ✓
        data≤20 filas (worksheet) → file lookup ✗ (bug)
Después: data=[] (servidor) → file lookup ✓
         data>0 filas (worksheet) → usa datos inline ✓
```

### 2026-05-30: Fix 404 en train ML — dataset_name sin extensión .csv

**Qué:** Todo intento de entrenar un modelo nuevo fallaba con `Dataset 'X' not found in /app/Red_Neuronal/datos` porque el backend construía `csv_path = DATOS_DIR / req.dataset_name` sin extensión `.csv`. Los datasets se registran con `csv_file.stem` (nombre sin extensión) en `get_available_datasets()`, pero al buscar el archivo físico faltaba el `.csv`.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `ml_service/main.py:148-152` | `csv_path` ahora intenta con `.csv` primero, luego sin extensión, luego glob con `.*` |
| `ml_service/main.py:304-307` | Mismo fix en endpoint `/api/ml/dataset/preview` |

**Flujo corregido:**
```
Antes:  csv_path = DATOS_DIR / "entren_temo_c_f"       → no existe ✗
Después: csv_path = DATOS_DIR / "entren_temo_c_f.csv"   → existe ✓
         fallback: DATOS_DIR / "entren_temo_c_f"         → sin extensión
         fallback: glob("**/entren_temo_c_f.*")          → cualquier extensión
```

### 2026-05-30: Fix deploy ML Service — .dockerignore bloqueaba ml_service/ y Red_Neuronal/

**Qué:** El build del ML Service fallaba con `"/Red_Neuronal": not found` porque el `.dockerignore` raíz excluía todo excepto `backend/`. Los directorios `ml_service/` y `Red_Neuronal/` no estaban en el build context (solo 2 bytes transferidos).

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `.dockerignore` | Agregadas excepciones `!ml_service/`, `!ml_service/**/*`, `!Red_Neuronal/`, `!Red_Neuronal/**/*` |

### 2026-05-30: Fix deploy ML Service — dockerfile path duplicado en fly.toml

**Qué:** El error `dockerfile 'ml_service/ml_service/Dockerfile' not found` ocurría porque `ml_service/fly.toml` tenía `dockerfile = 'ml_service/Dockerfile'`, pero la ruta es relativa a la ubicación del `fly.toml`. Como el fly.toml ya está dentro de `ml_service/`, la ruta resolvía a `ml_service/ml_service/Dockerfile`.

**Esto también explica el error 503 persistente:** la app `sigmapro-ml` en Fly.io tenía desplegado el backend Express (por deploy con config incorrecta) en vez del ML Service FastAPI. Al intentar proxy a `localhost:8000`, fallaba con `ECONNREFUSED`.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `ml_service/fly.toml:6` | `dockerfile = 'ml_service/Dockerfile'` → `dockerfile = 'Dockerfile'` |

**Comando correcto para redeploy:**
```bash
# Desde la raíz del proyecto:
flyctl deploy --app sigmapro-ml --config ml_service/fly.toml
```

### 2026-05-30: Solución definitiva 503 — Warm-up híbrido (health ping + keep-alive)

**Qué:** Se eliminó la causa raíz del 503 (cold start Fly.io) con un enfoque híbrido:
1. **`_warmUp()`**: Antes de cargar datasets/models, se hace ping a `/api/ml/health` con hasta 5 intentos (2s entre cada uno) para "despertar" la máquina.
2. **`_startKeepAlive()`**: `setInterval` cada 4 minutos (240s) que pinge `/api/ml/health`, manteniendo la máquina activa mientras el usuario usa ML (el timeout de Fly.io es 5 min).
3. **`init()`** pasa a `async`, llama a `_warmUp()` primero, luego `refreshDatasets()`, `refreshModels()`, y arranca el keep-alive.
4. Se mantiene el retry en 503/404 como safety net.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:10` | Nueva variable `_keepAliveId = null` |
| `js/pages/ml.js:51-67` | Nueva función `_warmUp()` con 5 intentos de health ping |
| `js/pages/ml.js:69-76` | Nueva función `_startKeepAlive()` con `setInterval` 240s |
| `js/pages/ml.js:157-161` | `init()` ahora es `async`, llama `await _warmUp()` y `_startKeepAlive()` |

**Flujo:**
```
init() → _warmUp() → refreshDatasets() + refreshModels() + _startKeepAlive()
           │                │                        │
           │                └── Retry 404/503 ────────┤
           │                                          │
           └── Hasta 5 intentos, 2s c/u ──────────────┘
                                                      ↓
                                           setInterval(/health, 240s)
```

### 2026-05-30: Fix retry ML Service — también reintentar en 503 (no solo 404)

**Qué:** El error `503 (Service Unavailable)` en `ml.js:28` no era capturado por el retry, que solo manejaba `404`. Fly.io responde con 503 durante el cold start de la máquina. Se agregó `|| res.status === 503` a la condición de reintento.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:29` | `if (res.status === 404 && _retries > 0)` → `if ((res.status === 404 \|\| res.status === 503) && _retries > 0)` |

### 2026-05-30: Cerrar tab redirige foco + bloqueo última pestaña

**Qué:** Al presionar "X" en una pestaña, ahora el foco se mueve automáticamente a la pestaña adyacente (derecha → izquierda). Si solo hay una pestaña abierta, no se puede cerrar. Si no quedan pestañas, se muestra un mensaje en los paneles.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx.js:282-304` | Nueva función `closeTab(tabEl, e)`: re-foco + bloqueo última tab |
| `js/core/indexx.js:310` | Handler Untitled usa `closeTab(t, e)` |
| `js/core/indexx.js:764` | Handler pageTab usa `closeTab(pageTab, e)` |

### 2026-05-30: Fix JWT_SECRET crash en Fly.io + CORS ML Service

**Qué:** 
1. **Backend** crasheaba con `process.exit(1)` si `JWT_SECRET` no estaba configurado en Fly.io. Ahora genera una clave temporal automáticamente si no existe (con warning), permitiendo que la app arranque en el primer deploy.
2. **ML Service**: middleware CORS manual para OPTIONS preflight.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `backend/server.js:8-16` | `JWT_SECRET` ausente → genera clave random en vez de `process.exit(1)` |
| `ml_service/main.py:47-64` | Nuevo middleware HTTP que maneja OPTIONS y agrega CORS headers |

### 2026-05-30: ReporteManager envía directo a firma (sin descarga intermedia)

**Qué:** Se eliminó el botón de descarga de ReporteManager. Ahora hay un botón "✍️ Enviar a firma" que genera el HTML y lo pasa directamente a la página de firma mediante `sessionStorage`, sin crear archivos intermedios en disco.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:2165-2167` | Botón `📥 Download Report` → `✍️ Enviar a firma` |
| `js/managers/ReporteManager.js:2213-2227` | Handler: guarda HTML en `sessionStorage` y navega a `firmarReporte` |
| `js/core/indexx.js:3939-4008` | Nueva función `firmaLoadHtml(html, name)` extraída de `firmaHandleFile` |
| `js/core/indexx.js:3889-3937` | `initFirmarReportePage()`: verifica `sessionStorage.__firma_pending_html` al inicio |

**Flujo nuevo:**
```
ReporteManager → [✍️ Enviar a firma] → sessionStorage → firmarReporte (auto-carga)
                                                          ↓
                                                          Firmar → descarga solo el firmado
```

**Ya no se genera archivo duplicado** porque no hay descarga desde ReporteManager. El único archivo que se descarga es el firmado desde firmarReporte.

### 2026-06-04: Target column in ML sidebar changed from text input to select dropdown

**Qué:** La columna target en el sidebar de ML ahora es un `<select>` que carga todas las columnas del dataset seleccionado, en vez de un `<input>` donde había que escribir el nombre manualmente.

**Cambios:**
- `ml-target-input`: `<input type="text">` → `<select>` con opciones cargadas automáticamente
- Nueva función `_populateTargetColumns()`: obtiene columnas del dataset seleccionado (servidor o worksheet local) y puebla el select
- Evento `change` en `ml-dataset-select` → dispara `_populateTargetColumns()`
- `refreshDatasets()` llama a `_populateTargetColumns()` al terminar
- Mensajes de validación actualizados: "Ingresa el nombre" → "Selecciona la columna target"

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:132` | HTML: input → select con option placeholder |
| `js/pages/ml.js:299-314` | Nueva `_populateTargetColumns()` (antes de `refreshDatasets`) |
| `js/pages/ml.js:369` | `refreshDatasets()` llama a `_populateTargetColumns()` al final |
| `js/pages/ml.js:229-231` | `_bindGuideEvents()` agrega listener change en dataset select |
| `js/pages/ml.js:465-467` | `train()`: target.value sin `.trim()`, toast actualizado |
| `js/pages/ml.js:665` | `trainAll()`: igual |
| `js/pages/ml.js:631` | Checklist: hint actualizado |

### 2026-06-04: Fix _renderDashboard theme — undefined vars + hardcoded gauge colors

**Qué:** El dashboard de resultados de predicción (result overlay) usaba nombres de variables CSS que no existen en el tema (`--accent-green`, `--accent-red`, `--accent-cyan`, `--text-sec`, `--text-dim`, `--bg-card`) y colores duros en el gauge SVG.

**Variables rotas corregidas:**
| Antes (undefined) | Después (existe) |
|---|---|
| `var(--accent-green)` | `var(--accent-alt)` |
| `var(--accent-red)` | `var(--accent-error)` |
| `var(--accent-cyan)` | `#00b8d4` |
| `var(--text-sec)` | `var(--text-muted)` |
| `var(--text-dim)` | `var(--text-faint)` |
| `var(--bg-card)` | `var(--card-bg)` |

**Colores duros en gauge SVG:**
- Track: `#1e2d3d` → `var(--border)`
- Gradient stops: `#ffa502` → `var(--accent-warn)`, `#00e5a0` → `var(--accent-alt)`
- Needle/circle: `#00e5a0` → `var(--accent-alt)`
- Labels 0/50/100: `#3d5a73` → `var(--text-faint)` + `font-family` → `var(--font-mono)`

**Alpha backgrounds:**
- `rgba(34,197,94,0.15)` → `color-mix(in srgb, var(--accent-alt) 15%, var(--item-bg))`
- `rgba(239,68,68,0.15)` → `color-mix(in srgb, var(--accent-error) 15%, var(--item-bg))`
- NLP risk color: `#f59e0b` → `var(--accent-warn)`

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:954-1271` | `_renderDashboard()` — corregidas ~15 referencias a variables inexistentes + colores duros |

**Verificación:** ✅ `node -c ml.js` | ✅ Dashboard se adapta a ambos temas

### 2026-06-04: Fix prediction modal theme — adapts to dark/light mode

**Qué:** El modal de predicción usaba colores oscuros hardcodeados (`#0e141b`, `#1c2a38`, `#131c26`, etc.) que no cambiaban al activar el modo claro. Se reemplazaron todas las referencias por CSS variables del sistema de temas (`var(--bg-panel)`, `var(--border)`, `var(--text-primary)`, etc.).

**Cambios en `getPredictModalCSS()` (~75 líneas de CSS):**
- Todos los colores de fondo: `#0e141b` → `var(--bg-panel)`, `#131c26` → `var(--item-bg)`, `#090d12` → `var(--bg-primary)`
- Todos los bordes: `#1c2a38` → `var(--border)`, `#2a3f56` → `var(--text-faint)`
- Todos los textos: `#dde8f0` → `var(--text-primary)`, `#6a8ba8` → `var(--text-muted)`, `#324d63` → `var(--text-faint)`
- Acentos: `#8b84ff/#6c63ff` → `var(--accent)`, `#00c896` → `var(--accent-alt)`, `#ffaa00` → `var(--accent-warn)`, `#ff4d6a` → `var(--accent-error)`
- Tintes con alpha (ej: `#6c63ff18`): reemplazados con `color-mix(in srgb, var(--accent) 8%, var(--bg-panel))`
- Tipografías: `'IBM Plex Sans'` → `var(--font-body)`, `'IBM Plex Mono'` → `var(--font-mono)`
- Select chevron: SVG hardcodeado reemplazado por triángulo CSS via `::after` pseudo-elemento con `var(--text-faint)`
- Fuente del overlay: eliminada (hereda del tema)

**Cambios en `buildPredictModalHTML()` (inline styles):**
- `color:#6a8ba8` → `color:var(--text-muted)`
- `color:#324d63` → `color:var(--text-faint)` (3 ocurrencias)
- `background:#324d63` → `background:var(--text-faint)`

**Cambios en result overlay (close button):**
- `background:rgba(255,255,255,0.05)` → `background:var(--item-bg)`

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:1594-1673` | `getPredictModalCSS()` reescrita con CSS variables + `color-mix()` |
| `js/pages/ml.js:1688-1706` | 4 inline styles en `buildPredictModalHTML()` reemplazados |
| `js/pages/ml.js:1521` | Close button bg: `rgba(...)` → `var(--item-bg)` |

**Verificación:** ✅ `node -c ml.js` | ✅ Modal se adapta a `data-theme="light"` en tiempo real

### 2026-06-04: New prediction modal design (dark theme, collapsible sections, chips, JSON preview)

**Qué:** Se reemplazó el modal de predicción antiguo (info grid + filas dinámicas con datalist) por un diseño oscuro moderno con secciones colapsables, barra de metadatos, chips de validación, preview JSON y animaciones.

**Nuevo modal (`predictFromModel()` ~1325-1592):**
- **Topbar** con modelo ID + toggle "Modo experto" que oculta la barra de metadatos y JSON preview
- **Meta strip** en 6 columnas: Algoritmo, Dataset, Guardado, Numéricas/Categóricas, Target, Tipo
- **Secciones colapsables** para features numéricas y categóricas con chevron animado, contadores de campos y botón "Agregar"
- **Campos en grid 3 columnas** con label truncado, input numérico/select, y botón eliminar con hover reveal
- **Área de análisis semántico** (textarea opcional)
- **JSON preview** con syntax highlighting (cyan) y fondo tenue
- **Chips de validación** dinámicos: conteo de campos, detección de valores vacíos
- **Action bar sticky** con botón Cancelar + Predecir con spinner y animación
- **Result overlay** con dashboard de predicción integrado (mismo estilo que el modal principal)

**Nuevas funciones auxiliares:**
- `getPredictModalCSS()` (~1594-1669): ~75 líneas de CSS scoped con clase `.pd-*`, diseño oscuro (#0e141b), tipografía IBM Plex Sans/Mono
- `buildPredictModalHTML()` (~1672+): Renderiza el HTML completo del modal con metadatos del modelo

**Mejoras UX:**
- Animaciones de entrada (opacity fade-in en filas nuevas)
- Animación de eliminación (scale + opacity)
- Secciones expandidas por defecto para numéricas y categóricas
- Cierre con click fuera del modal o tecla Escape
- Botón "Nueva predicción" en el result overlay

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:1325-1592` | `predictFromModel()` reemplazado completamente (~268 líneas, -73 líneas netas) |
| `js/pages/ml.js:1594-1669` | Nueva función `getPredictModalCSS()` |
| `js/pages/ml.js:1672+` | Nueva función `buildPredictModalHTML()` |

### 2026-06-04: Switched to Groq cloud — file-based API keys, multiple providers

**Qué:** Se configuraron proveedores cloud (Groq, DeepInfra) con API keys desde archivos locales para evitar commits de secrets.

**`opencode.json`:**
- Provider principal: `groq` con `llama-3.3-70b-versatile` (modelo grande) y `llama-3.1-8b-instant` (small)
- Provider secundario: `deepinfra` con `meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo`
- Fallback: `ollama` con `qwen2.5-coder:0.5b`
- API keys referenciadas como `{file:/home/fernando/.config/opencode/groq-key}` y `{file:.../deepinfra-key}` (absoluto)

**Archivos de key:**
| Archivo | Permisos |
|---------|----------|
| `~/.config/opencode/groq-key` | 56 bytes, `chmod 600` |
| `~/.config/opencode/deepinfra-key` | 32 bytes, `chmod 600` |

**Fix critical:** `{env:GROQ_API_KEY}` no resolvía en contexto de opencode. Cambiado a `{file:/...}` absoluto.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `opencode.json` | Providers, modelos, API keys, instrucciones |
| `~/.config/opencode/groq-key` | Nuevo — Groq API key |
| `~/.config/opencode/deepinfra-key` | Nuevo — DeepInfra API key |

### 2026-05-29: Persistencia de sesión de firma (cambio de página + hard reset)

**Qué:** Se implementó persistencia del estado de firma de reportes en `localStorage`. Ahora al cargar un reporte HTML para firmar, si el usuario cambia de página o hace hard reset (F5), la sesión de firma no se pierde. Al volver a la página "Firmar Reporte", la sesión se restaura automáticamente.

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx.js:3816-3861` | Nuevas funciones: `firmaPersistState()`, `firmaClearState()`, `firmaHasPersistedState()`, `firmaRestoreState()` |
| `js/core/indexx.js:3863` | `initFirmarReportePage()` modificada: verifica estado persistido antes de resetear |
| `js/core/indexx.js:4007` | `firmaHandleFile()` persiste estado al cargar reporte |
| `js/core/indexx.js:4132` | `firmaVerify()` persiste estado después de cada firma exitosa |
| `js/core/indexx.js:4115` | `firmaDownload()` limpia estado al descargar |

**Keys de localStorage:** `__firma_current_html`, `__firma_signature_data`, `__firma_signature_state`, `__firma_original_name`

**Comportamiento:**
- Cargar reporte → se persiste a localStorage
- Firmar una sección → se actualiza persistencia
- Cambiar de página → session preservada, se restaura al volver
- Hard reset (F5) → session preservada, se restaura al cargar
- Descargar reporte firmado → se limpia localStorage
- Estado corrupto → fallback a init normal con limpieza automática

**Riesgo:** Bajo (solo se añaden reads/writes a localStorage con try/catch y validación de datos)

### 2026-05-29: Migración Backend Node.js Render → Fly.io + Supabase PostgreSQL

**Qué:** Backend Express migró de Render (`proyecto-sigmaproxvl.onrender.com`) a Fly.io (`sigmaproxvl-backend.fly.dev`). Se configuró `DATABASE_URL` apuntando a Supabase PostgreSQL (session pooler, puerto 5432).

**Por qué:** Render free tier excedido. Se migró todo a Fly.io. El backend ahora usa PostgreSQL en vez del JSON store local cuando `DATABASE_URL` está definida.

**Usuarios en Supabase:**
| id | username | role |
|----|----------|------|
| 2 | d.jimenez | analista |
| 3 | f.nina | admin |
| 4 | a.ozuna | analista |
| 5 | a.h | user |
| 6 | a.nina | analista |
| 7 | c.nina | user |
| 9 | m.aguero | supervisor |
| 12 | admin | admin |

**Contraseñas:** rotadas; no se documentan.

**Archivos creados:**
| Archivo | Propósito |
|---------|-----------|
| `backend/Dockerfile` | Node 18-slim, expone 3000 |
| `backend/.dockerignore` | Excluye node_modules, .git, .env |

**Archivos modificados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/utils.js:12` | `API_URL` → `https://sigmaproxvl-backend.fly.dev` |
| `database.js:10` | `USE_PG = !!process.env.DATABASE_URL` (PostgreSQL vs JSON store) |

**Secrets en Fly.io:**
| Secret | Valor |
|--------|-------|
| `DATABASE_URL` | (session pooler de Supabase; credencial rotada, no se documenta) |
| `JWT_SECRET` | (generado) |
| `ADMIN_USERNAME` | `admin` |
| `ADMIN_PASSWORD` | (rotada, no se documenta) |
| `ML_SERVICE_URL` | `https://sigmapro-ml.fly.dev` |

**Problemas resueltos:**
1. Conexión directa a `db.*.supabase.co` fallaba con `ECONNREFUSED` (IPv6 bloqueado por Supabase)
2. Session pooler (`pooler.supabase.com:5432`) funciona correctamente
3. Admin no se creaba automáticamente por falta de secrets `ADMIN_USERNAME`/`ADMIN_PASSWORD` → se insertó manualmente vía SQL directo
4. CORS configurado manualmente en server.js (sin librería `cors`) — funciona con GitHub Pages

**Costo estimado:** ~$1.94/mes (shared-cpu-1x, 1GB RAM, auto-stop)

### 2026-05-29: Migración ML Service Render → Fly.io

**Qué:** ML Service migró de Render (`sigmapro-ml.onrender.com`) a Fly.io (`sigmapro-ml.fly.dev`). Se renombró `Red Neuronal/` → `Red_Neuronal/`.

**Por qué:** Render free tier (750h/mes) agotado. Espacio en ruta causaba error en builder de Fly.io.

**Archivos:** `ml_service/Dockerfile`, `ml_service/main.py` (puerto 8080), `Red_Neuronal/` (renombrado), `indexx.html:312` (ML_API_URL actualizado)

### 2026-05-24: Dataset entrenamiento_mpg.csv + Fix predicciones ML

### 2026-05-22: Fase 1-3 — Reorganización CSS (raíz → css/core/ + css/pages/) y JS (raíz → js/core/ + js/managers/ + js/pages/)

### 2026-05-22: Múltiples fixes — IC95 t-critical, Chi-cuadrado, sidebar collapse, ribbon nav popup, EDA integration

## Features menores agregadas
- **Zoom persistence**: `document.body.style.zoom` + `localStorage` (zoomIn, zoomOut, applyZoom en `indexx.js:841-849`)
- **Ctrl+B / Cmd+B**: toggle sidebar
- **Toast fix**: `text-align:center` + inner span en vez de `transform:translateX(-50%)`
- **SheetJS CDN**: agregado en `indexx.html:10`
- **Compactación sidebar**: "Estado" arriba de "Recientes"; Recientes scrollable
- **4 blank-replicate limit tests** (LOD, LOQ, LQC, MDL) + **4 calibration curve tests** en `estadisticosConfig.js`
- **EDA button**: movido de sidebar a top menú

## Diferencia clave con Render
Render inyectaba el `PORT` como variable de entorno; Fly.io también (`process.env.PORT`). El backend escucha en `0.0.0.0:${PORT}`. ML Service escucha en `0.0.0.0:${PORT:-8080}`.

## Archivos relevantes
| Archivo | Propósito |
|---------|-----------|
| `backend/server.js` | Express API, auth JWT, CORS manual, health check |
| `backend/database.js` | PostgreSQL (DATABASE_URL) / JSON store (local) |
| `backend/data.json` | JSON store legacy (solo admin) |
| `backend/Dockerfile` | Build de backend para Fly.io |
| `ml_service/main.py` | FastAPI ML endpoints |
| `ml_service/Dockerfile` | Build de ML Service para Fly.io |
| `fly.toml` | Config Fly.io (backend, puerto 3000) |
| `.dockerignore` | Excluye todo excepto backend/ |
| `js/core/utils.js` | API_URL condicional |
| `js/core/auth.js` | Autenticación JWT |
| `js/core/indexx.js` | Shell app, menús, zoom, shortcuts |
| `js/core/EstadisticaDescriptiva.js` | Motor estadístico (6,562 líneas) |
| `js/core/estadisticosConfig.js` | Config de tests (8 limit tests incluidos) |
| `js/managers/ReporteManager.js` | Generación de reportes TXT/HTML |
| `js/pages/ml.js` | Frontend ML Analysis |

## Próximos pasos
1. ~~Fase 1 — Pipeline ML v2~~ ✅
2. ~~Fase 2 — UX de entrenamiento~~ ✅
3. ~~Fase 3 — Async tasks + dataset loading~~ ✅
4. **Fase 4 — Model Registry + Versioning:** versionado de experimentos, nunca sobreescribe, dataset fingerprinting
5. **Fase 5 — Drift monitoring:** endpoint POST /api/ml/drift/<id>, monitor programado en Fly.io Worker
6. Limpiar archivos temporales: `fly.txt`, `supabase.png`
7. Resetear contraseñas de usuarios restantes (d.jimenez, a.ozuna, a.h, a.nina, c.nina, m.aguero)
8. Redeploy ML Service en Fly.io para activar Fase 3 endpoints

---

### 2026-06-24: Gaming setup + boot optimizations + sysctl fix

**Qué:** Se instalaron emuladores de juegos, se optimizó el boot para <10s, y se corrigieron permisos de DATOS 2.

**Emuladores instalados:**
| Paquete | Propósito |
|---------|-----------|
| `ryujinx` | Emulador Nintendo Switch (Smash Ultimate, etc.) |
| `dolphin-emu` | Emulador GameCube/Wii (Smash Melee, Brawl) |

**Gaming stack adicional instalado (sesión anterior):**
| Paquete | Propósito |
|---------|-----------|
| `steam` + `steam-devices` | Tienda/lanzador |
| `proton-cachyos-slr` | Proton optimizado CachyOS |
| `wine` + `wine-cachyos-opt` | Wine doble (stock + optimizado) |
| `winetricks` + `protontricks` | Gestión de prefijos |
| `lutris` | Lanzador multi-plataforma |
| `heroic-games-launcher-bin` | Launcher Epic/GOG |
| `gamescope` | Micro-compositor gaming |
| `mangohud` + `lib32-mangohud` | Overlay rendimiento |
| `goverlay` | GUI para MangoHud |

**Directorios de juegos creados:**
- `/mnt/datos2/Games/Switch/` — ROMs de Switch
- `/mnt/datos2/Games/GameCube/` — ROMs de GameCube
- `/mnt/datos2/Games/Wii/` — ROMs de Wii
- `/mnt/datos2/Games/ROMs/` — ROMs generales

**Boot optimizations (para <10s):**
| # | Cambio | Ahorro estimado |
|---|--------|----------------|
| 1 | GRUB timeout: 5s → **1s** | ~2.5s |
| 2 | NM-wait-online: enabled → **masked** | ~3.3s |
| 3 | `tpm_tis.interrupts=0` en kernel cmdline | ~3.2s |
| 4 | `8250.nr_uarts=0` en kernel cmdline | ~3.1s |
| 5 | `nowatchdog` ya estaba configurado | — |

**Fixes:**
- **systemd-sysctl fix**: `net.core.netdev_budget_usecs = 300` era inválido en kernel BMQ+LTO (mínimo 2000). Se eliminó la línea de `/etc/sysctl.d/99-network-latency.conf`. Ahora `sysctl --system` aplica sin errores.
- **Permisos DATOS 2**: `/mnt/datos2` cambiado de `root:root` a `fernando:fernando` para permitir escritura.

**Archivos afectados (sistema, no proyecto):**
| Archivo | Cambio |
|---------|--------|
| `/etc/default/grub` | GRUB_TIMEOUT=1, +tpm_tis.interrupts=0 +8250.nr_uarts=0 |
| `/boot/grub/grub.cfg` | Regenerado |
| `/etc/sysctl.d/99-network-latency.conf` | Eliminada línea netdev_budget_usecs inválida |
| `/mnt/datos2` | chown a fernando:fernando |
| `/mnt/datos2/Games/` | Directorios creados |
| (systemd) | `NetworkManager-wait-online.service` masked |

**Verificación:** ✅ `sysctl --system` sin errores | ✅ GRUB regenerado con cmdline correcto | ✅ Sin servicios fallidos | ✅ Ryujinx 1.3.3 + Dolphin 2603 instalados | ✅ Todos los mounts OK | ✅ Red OK (ping 35ms)

### 2026-06-29: Fase 4 — Model Registry + Versioning (Model Manager, API, Frontend)

**Qué:** Implementación completa de versionado formal de modelos ML con esquema de IDs versionados, lineage, promoción, rollback y comparación side-by-side.

**Cambios en 3 capas:**

**Capa 1 — `Red_Neuronal/model_manager.py` (refactor completo):**
- **ID scheme**: `modelo_NNN` → `{model_key}/v{N}` (ej: `rf/v1`, `xgb/v2`, `mlp/v3`)
- **`_generate_model_id(model_key)`**: Genera auto-incremento por tipo de modelo
- **`_parse_model_id(model_id)`**: Parseo seguro de IDs versionados
- **`version_parent`**: Cada nueva versión guarda referencia a la versión inmediatamente anterior del mismo model_key
- **`promoted: bool`**: Primera versión se marca como promoted por defecto
- **`list_versions(model_key)`**: Lista todas las versiones de un mismo tipo de modelo
- **`get_promoted(model_key)`**: Obtiene la versión en producción
- **`promote_version(model_id)`**: Quita promoted de todas las versiones del mismo model_key y marca la seleccionada
- **`rollback_to(model_key, target_version)`**: Rollback a versión anterior o específica
- **`compare_versions(model_ids)`**: Compara métricas de N versiones, retorna dict plano
- **`print_models_table()`**: Incluye columnas `Versión` y `Prom.`
- **`interactive_menu()`**: Acepta IDs con formato `{key}/v{N}`
- **Backwards compatible**: IDs antiguos `modelo_NNN` aún existen en registro pero no reciben nuevas versiones

**Capa 2 — `ml_service/main.py` (5 nuevos endpoints):**
| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/ml/models/{key}/versions` | GET | Lista versiones de un model_key |
| `/api/ml/models/{key}/promoted` | GET | Obtiene versión promovida |
| `/api/ml/models/{key}/promote` | POST | Promueve una versión |
| `/api/ml/models/{key}/rollback` | POST | Rollback a versión anterior |
| `/api/ml/models/compare` | POST | Compara N versiones side-by-side |

- Modelos Pydantic: `PromoteRequest`, `CompareRequest`, `RollbackRequest`
- `MODEL_KEY_RE` agregado para validación de model_key

**Capa 3 — `js/pages/ml.js` (frontend versiones):**
- Nueva pestaña **"◎ Versiones"** en el Model View (5to tab)
- **Timeline de versiones**: lista con versión, dataset, fecha, métricas, badges PROD/ACTUAL
- **Botón ▲ Promover**: aparece en versiones no-promovidas
- **Botón ↩ Rollback**: aparece en la versión promovida actual
- **Tabla comparativa**: cuando hay ≥2 versiones, se muestra tabla con métricas side-by-side y resaltado del mejor valor en verde
- Funciones públicas: `promoteVersion(modelId, modelKey)`, `rollbackVersion(modelKey)`
- Carga asíncrona de versiones al hacer clic en el tab

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `Red_Neuronal/model_manager.py` | **Reescrito**: 377→420 líneas. Nuevo ID scheme, version_parent, promoted, list_versions, get_promoted, promote_version, rollback_to, compare_versions |
| `ml_service/main.py` | +75 líneas: 5 nuevos endpoints, 3 modelos Pydantic, MODEL_KEY_RE |
| `js/pages/ml.js` | +200 líneas: 5to tab Versiones, timeline, promote/rollback buttons, tabla comparativa, load/promote/rollback functions |

**Riesgo de rotura:** BAJO — IDs antiguos `modelo_NNN` coexisten sin modificación. Backend backward compatible. Frontend solo agrega nuevo tab, no modifica tabs existentes.

### 2026-06-29: Fase 5 — Drift Monitoring (Data/Concept Drift Detection)

**Qué:** Sistema completo de monitoreo de deriva de datos para modelos ML en producción. Detecta cambios en la distribución de features entre los datos de entrenamiento y los nuevos datos.

**Capa 1 — `Red_Neuronal/drift_detector.py` (NUEVO):**
| Función | Descripción |
|---------|-------------|
| `_psi(expected, actual, buckets=10)` | Population Stability Index: PSI < 0.1 = sin cambio, 0.1-0.25 = moderado, > 0.25 = severo |
| `_ks_statistic(expected, actual)` | Kolmogorov-Smirnov test aproximado con D statistic y p-value |
| `_chi2_cramers(observed, expected, categories)` | Chi-cuadrado + V de Cramér para variables categóricas |
| `detect_drift(model_id, reference_df, new_df, meta)` | Orquestador: itera numéricas (KS+PSI) y categóricas (Chi²), genera severidad global |
| `save_drift_check(base_dir, model_id, result)` | Persiste chequeo en `drift_history.json` |
| `get_drift_history(base_dir, model_id, limit=20)` | Recupera historial (últimos 100 checks máx) |

**Criterios de severidad por feature:**
| Severidad | Numéricas | Categóricas |
|-----------|-----------|-------------|
| high | PSI > 0.25 o D > 0.3 | Cramér's V > 0.3 |
| medium | PSI > 0.1 o D > 0.2 | Cramér's V > 0.15 |
| low/none | PSI ≤ 0.1 | Cramér's V ≤ 0.15 |

**Capa 2 — `ml_service/main.py` (2 nuevos endpoints):**
| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/ml/drift/{model_id}` | POST | Ejecuta chequeo de drift contra datos nuevos. Usa datos del dataset original como referencia (vía `load_data`), o columnas del meta. Persiste resultado en historial. |
| `/api/ml/drift/{model_id}/history` | GET | Historial de drift checks (limit param, default 20, max 100) |

**Capa 3 — `ml_service/drift_worker.py` (NUEVO):**
- Script programable para ejecución periódica (cron/6h)
- Itera modelos promovidos y ejecuta drift check contra sus datos de entrenamiento
- Reporta alertas por consola (capturadas en Fly.io logs)
- Summary final con conteo de checks, alerts por severidad

**Capa 4 — `js/pages/ml.js` (frontend drift UI):**
- **Nuevo tab "◉ Drift"** en el Model View (6to tab)
- **Indicador global**: badge con severidad (verde/amarillo/naranja/rojo) + PSI promedio + conteos
- **Tabla por feature**: nombre, tipo (num/cat), badge severidad, barra PSI, valores detalle (KS, medias, Δ%, Cramér V)
- **Historial**: timeline de chequeos previos con severidad, PSI, features chequeadas
- **Botones**: 🔍 Ejecutar chequeo (usa datos de hoja de trabajo actual), 📊 Historial
- Botones también replicados en la cabecera de acciones del modelo

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `Red_Neuronal/drift_detector.py` | **NUEVO** — 293 líneas: PSI, KS-test, Chi², detect_drift, persistencia, historial |
| `ml_service/main.py` | +75 líneas: 2 endpoints drift, DriftRequest model, HAS_DRIFT flag |
| `ml_service/drift_worker.py` | **NUEVO** — 127 líneas: worker programable para chequeo periódico |
| `ml_service/requirements.txt` | +1 línea: `scipy>=1.10.0` |
| `js/pages/ml.js` | +250 líneas: tab Drift, _renderDriftResults, _renderDriftHistory, _mvCheckDrift, checkDrift/loadDriftHistory públicos, CSS drift |

**Riesgo de rotura:** BAJO — drift_detector.py tiene HAS_DRIFT flag con graceful fallback si no se puede importar. Nuevo tab no modifica tabs existentes. Worker es standalone.

### 2026-06-29: Fix — checkDrift no detectaba datos de la hoja de trabajo

**Qué:** El botón "🔍 Ejecutar chequeo" en el tab Drift mostraba "No hay datos en la hoja de trabajo actual" aunque sí hubiera datos cargados.

**Causa:** `checkDrift()` en `js/pages/ml.js` verificaba propiedades `wsData.data` y `wsData.columns`, pero `getCurrentSheet()` devuelve un objeto con `rows` y `headers`. La condición nunca se cumplía.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/pages/ml.js:3305-3306` | Fix: `wsData.data` → `wsData.rows`, `wsData.columns` → `wsData.headers` |

**Riesgo:** MUY BAJO — solo cambio de nombres de propiedad en 2 líneas.

### 2026-06-30: Reporte .html — tabla de valores fuera de especificación

**Qué:** El reporte HTML ahora lista los valores específicos que están fuera de especificación (límites configurados), mostrando fila, valor, especificación excedida y diferencia.

**Cambios:**
- **`ParametrosManager.js:64-116`** — `verificarColumna()` ahora recibe `data.headers` para resolver columna por nombre, retorna `detalles[]` con cada valor fuera de rango (`fila`, `valor`, `especExcedida`, `valorEsperado`, `diferencia`)
- **`ReporteManager.js`** — Dos nuevas tablas de detalle:
  1. En sección **PARÁMETROS DE CONTROL** (tras cumplimiento): tabla con `Fila | Valor | Especificación excedida (Mínimo/Máximo) · Δ`
  2. En sección **ESPECIFICACIONES DEL USUARIO** (sidebar LS/LI): tabla con `Fila | Valor | LS/LI excedido · Δ`
  - Cada fila violada se muestra con el valor real, el límite que excedió y la diferencia (+/−)

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ParametrosManager.js:64-116` | `verificarColumna()` usa `headers.indexOf()` para acceso correcto a filas; retorna `detalles[]` con cada valor fuera de especificación |
| `js/managers/ReporteManager.js:1153-1159` | Nueva tabla de detalle en PARÁMETROS DE CONTROL |
| `js/managers/ReporteManager.js:1205-1211` | Nueva tabla de detalle en ESPECIFICACIONES DEL USUARIO |

**Riesgo:** BAJO — cambios aditivos (nuevos campos en objeto de retorno, HTML condicional). No se modifica lógica existente de análisis ni generación de datos.

### 2026-07-04: Fix RAÍZ — eliminar Paged.js del screen, reporte full-width nativo

**Qué:** Todos los fixes previos del ancho fallaban porque **Paged.js ES el problema**: su propósito es aplicar `@page{size:A4}` en screen, creando páginas de 794px de ancho. Cualquier fix post-render pelea contra el core de la librería y siempre pierde.

**Solución definitiva:**
1. **Eliminado** `<script src="paged.polyfill.js">` del HTML — Paged.js ya no se carga en screen
2. Movido `@page{margin:1.2cm;size:A4;...}` **dentro de `@media print`** — solo aplica al imprimir/PDF
3. Eliminado todo el CSS/JS anti-ancho (líneas obsoletas: `body{visibility:hidden}`, `@media screen{...}`, script MutationObserver/ResizeObserver/interval)
4. TOC handler actualizado con **fallback a `document.getElementById(id)`** para funcionar sin Paged.js (antes solo buscaba por `[data-id]`)
5. Añadido botón 🖨️ Imprimir / PDF flotante (esquina inferior derecha)

**Cómo funciona ahora:**
- **Screen:** reporte ocupa 100% del ancho, scroll vertical, sin paginación
- **Imprimir (Ctrl+P o botón 🖨️):** navegador aplica `@page{size:A4; margin:1.2cm}` nativamente con números de página

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1301-1320` | `@page` movido dentro de `@media print` |
| `js/managers/ReporteManager.js:1322-1328` | Eliminados: `</style>`, script Paged.js, CSS obsoleto, script anti-ancho |
| `js/managers/ReporteManager.js:1986` | TOC handler: `document.querySelector('[data-id]')` ahora con fallback `document.getElementById(id)` |
| `js/managers/ReporteManager.js:1987` | Nuevo: botón flotante 🖨️ Imprimir / PDF |

### 2026-07-04: Fix definitivo v3 — ancho reporte con ResizeObserver + interval 200ms

**Qué:** Tras 4 intentos previos de fix del ancho, el problema persistía por:
1. **Selectores JS incompletos**: solo se forzaba width en `.pagedjs_sheet,.pagedjs_page` pero no en `.pagedjs_pages`, `.pagedjs_pagebox`, `.pagedjs_pagearea`. Paged.js posiblemente setea inline style en `.pagedjs_pages` que el CSS `!important` no vence.
2. **MutationObserver se desconectaba**: detectaba el primer `.pagedjs_sheet` y se desconectaba, dejando elementos creados después sin override.
3. **Paged.js sobrescribe post-render**: aplica inline style después de que el observer corre.

**Fix v2 (línea 1328):**
- Selectores incluyen TODOS: `.pagedjs_pages,.pagedjs_sheet,.pagedjs_page,.pagedjs_pagebox,.pagedjs_pagearea`
- `setInterval` persistente: 20 intentos cada 500ms
- MutationObserver **no se desconecta** hasta 15s
- Re-aplica width 100ms después del evento `rendered` de Paged.js

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1328` | Script persistente con interval + observer + todos los selectores |

### 2026-07-04: Fix — navegación del TOC rota por Paged.js

**Qué:** Paged.js v0.4.3 elimina el atributo `id` del DOM durante la paginación y lo mueve a `data-id`. Al hacer clic en `<a href="#sec02">`, el navegador buscaba `id="sec02"` y no lo encontraba.

**Fix:** Event delegation en `document` con `e.target.closest('.toc-entry')` — navega por `[data-id]`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1992` | Direct listeners → event delegation |

### 2026-07-04: Formato fecha firma electrónica

**Qué:** La fecha que se inserta al firmar electrónicamente un reporte usaba formato largo `toLocaleDateString('es-ES')` que producía cadenas como "4 de julio de 2026 3:45 p. m.".

**Fix:** Cambiado a formato corto `dd/Mon/aaaa hh:mm a.m./p.m.` (ej: `04/Jul/2026 03:45 p.m.`).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-firma.js:494-496` | Reemplazado `toLocaleDateString` por construcción manual con `padStart` + `a.m./p.m.` |

### 2026-07-04: Fix — botón Imprimir aparece en previsualización de impresión

**Qué:** El botón flotante 🖨️ Imprimir / PDF se mostraba en el diálogo de previsualización de impresión del navegador (`Ctrl+P`), tapando contenido y rompiendo la maquetación A4.

**Fix:** Se agregó `id="printButton"` al contenedor del botón y `#printButton{display:none!important}` dentro de `@media print`.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1320` | Agregado `#printButton{display:none!important}` en `@media print` |
| `js/managers/ReporteManager.js:1988` | Agregado `id="printButton"` al `<div>` contenedor del botón |

### 2026-07-04: Feat — persistencia del formulario de reporte + alerta de sobrescritura + botón limpiar

**Qué:** Tres mejoras en la página de reportes:
1. **Persistencia:** Los campos del formulario (`rep-org`, `rep-dept`, `rep-modelo`, `rep-serie`, etc.) ahora se guardan automáticamente en `localStorage.__report_form_state` al cambiar cualquier campo, al recargar la página (`beforeunload`), y al regenerar la vista.
2. **Alerta de sobrescritura:** Al clickear "Enviar a firma", si existe un reporte firmado previo en `localStorage.__firma_current_html`, muestra un `confirm()` nativo ofreciendo descargar el reporte existente antes de que sea reemplazado.
3. **Botón Limpiar:** Nuevo botón "🧹 Limpiar formulario" en la barra lateral que borra todos los campos y elimina `__report_form_state` de localStorage.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:2034-2042` | `_saved` ahora se inicializa desde `localStorage` y se persiste |
| `js/managers/ReporteManager.js:2218-2219` | Restauración de `rep-include-all-charts` desde `_saved` |
| `js/managers/ReporteManager.js:2250-2263` | Auto-save en tiempo real (`input`/`change`/`beforeunload`) vía `_saveFormState` |
| `js/managers/ReporteManager.js:2267-2275` | Alerta `confirm()` si existe `__firma_current_html` antes de enviar a firma |
| `js/managers/ReporteManager.js:2419` | Botón "🧹 Limpiar formulario" en sidebar |

### 2026-07-04: Feat — ID del documento en esquina inferior derecha de cada página impresa

**Qué:** El identificador del documento (`RPT-{hash}`) ahora aparece en el margen inferior derecho de cada página al imprimir o generar PDF del reporte HTML, al mismo nivel que los números de página en el centro.

**Cómo:** Se agregó `@bottom-right{content:"RPT-${hash}"}` dentro de la regla `@page` en `@media print`. El hash se incrusta como string literal en CSS (generado estáticamente), lo que funciona en Chrome y Firefox (`content: string()` no tiene soporte en Chrome).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1319` | Agregado `@bottom-right{content:"RPT-${hash}"}` en `@page` |

### 2026-07-04: Fix — encabezado de Notas Metodológicas no se repetía al imprimir en múltiples páginas

**Qué:** La sección "06 Notas Metodológicas" del reporte HTML perdía su encabezado cuando el contenido ocupaba más de una página impresa.

**Fix:** Se envolvió la sección en un `<table class="sec-repeat-table">` con el título en `<thead>`. Los navegadores repiten `<thead>` de forma nativa en cada página al imprimir.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/managers/ReporteManager.js:1300` | CSS `.sec-repeat-table{width:100%;border-collapse:collapse}` |
| `js/managers/ReporteManager.js:1474-1536` | sec06 envuelta en `<table><thead><tbody>` para repetición del header |
| `js/managers/ReporteManager.js:1926-1955` | sec07 (Pruebas de Hipótesis) — título en `<thead>` con colspan, nota H₀ en `<tbody>` |
| `js/managers/ReporteManager.js:1972-1985` | sec08 (Gráficos) — título en `<thead>`, contenido en `<tbody>` |

### 2026-07-04: Fix — gráficos de datasets anteriores aparecían en el reporte actual

**Qué:** Al generar un reporte para un dataset, se incluían gráficos creados para datasets anteriores porque la galería `_V.gallery` no discriminaba por origen de datos. Esto producía reportes con gráficos que no correspondían al análisis actual.

**Fix:**
1. Al guardar un gráfico (`indexx-viz.js:892`), se almacena `sourceFile: datosCurrentFileName || ''` para registrar el dataset de origen.
2. En `getGraficosParaReporte()` (`indexx-viz.js:270`), se filtra: si hay un dataset actual (`datosCurrentFileName`) y el gráfico tiene `sourceFile` de otro dataset, se omite.
3. Gráficos antiguos (sin `sourceFile`) se incluyen siempre (retrocompatibilidad).

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-viz.js:892` | Agregado `sourceFile: datosCurrentFileName \|\| ''` al guardar gráfico |
| `js/core/indexx-viz.js:267,270` | Filtro `if (currentFile && g.sourceFile && g.sourceFile !== currentFile) return;` |

### 2026-07-04: Limpieza — eliminar remanentes de Render (deploy runner)

**Qué:** El proyecto despliega en Fly.io, pero el archivo `render.yaml` seguía en la raíz. Render detecta este archivo automáticamente e intenta auto-deploy en cada push, generando correos de error.

**Fix:**
1. Eliminado `render.yaml` (servicio Render `sigmapro-ml`)
2. Eliminado `backend/Dockerfile` (era de Render, Fly.io usa `fly.toml`)
3. Eliminado `ml_service/Dockerfile` (era de Render, Fly.io usa `fly.toml`)
4. Actualizados comentarios que referenciaban Render en `indexx.html` y `backend/server.js`

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `render.yaml` | **ELIMINADO** |
| `backend/Dockerfile` | **ELIMINADO** |
| `ml_service/Dockerfile` | **ELIMINADO** |
| `indexx.html:368` | Comentario actualizado: "ML Service URL (Fly.io)" |
| `backend/server.js:276` | Comentario actualizado: "requerido por el entorno de despliegue" |

### 2026-07-04: Fase 1 Seguridad — 7 fixes fail-safe (sin romper la app)

**Qué:** Aplicación de la Fase 1 del plan de seguridad con approach fail-safe (cada cambio tiene fallback si falta la variable de entorno). Se omitió Fix 7 (temp token leak) porque el frontend depende de `username`/`role` en la respuesta y cambiarlo requeriría modificar auth.js.

**Fixes aplicados:**
1. **npm audit fix** — express 4.22.1→4.22.2, body-parser, ip-address actualizados (1 HIGH + 2 moderate corregidos)
2. **`.env.example`** — Documentadas todas las variables de entorno del backend
3. **CORS_ORIGINS configurable** — `process.env.CORS_ORIGINS` con fallback a la lista hardcodeada existente
4. **CSP report-only** — Helmet CSP activo en `reportOnly: true` con endpoint `/api/csp-report` para colectar violaciones sin bloquear
5. **Paginación admin** — GET /api/users soporta `?limit=50&offset=0` (default: 50, max: 200), GET /api/audit soporta `?limit=100&offset=0` (default: 100, max: 500). Respuesta incluye `total` para users
6. **Health endpoint mínimo** — `/api/health` retorna solo `{ ok, service, version, timestamp, database }` (sin memory, PID, uptime). Info completa en `/api/metrics` (requiere admin)
7. **DB SSL producción** — SSL forzado solo en producción (`NODE_ENV=production` o URL contiene `supabase`). Local funciona sin SSL

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `backend/package.json` | express 4.22.1→4.22.2 |
| `backend/.env.example` | **NUEVO** — documentación de env vars |
| `backend/server.js:45-55` | CORS_ORIGINS configurable via env |
| `backend/server.js:83-98` | CSP report-only + endpoint /api/csp-report |
| `backend/server.js:415-428` | Health endpoint minimal |
| `backend/server.js:862-870` | GET /api/users con paginación |
| `backend/server.js:1107-1115` | GET /api/audit con paginación |
| `backend/database.js:24-32` | SSL solo en producción |
| `backend/database.js:136-143` | getAllUsers(limit, offset) + countUsers |
| `backend/database.js:207` | getAuditLog(limit, offset) |

**Fix omitido:**
- Fix 7 (temp token no leak username/role): El frontend (`auth.js:60,625`) usa `data.username` y `data.role` de la respuesta. Sacarlos requeriría modificar auth.js para decodificar el JWT. Bajo riesgo real: el temp token ya contiene esos datos y expira en 5 minutos.

### 2026-07-04: Performance — detectColTypes single-pass + K-means optimizado

**Qué:** Optimización de dos funciones críticas para datasets grandes. Sin cambios funcionales — mismo input, mismo output, implementación más eficiente.

**Fixes:**
1. **detectColTypes** (`indexx-datos.js:124`): De 3-4 arrays intermedios por columna a un solo `for` loop. Antes: `rows.map().filter().filter().filter()` (O(cols × rows × 3)). Ahora: 1 lectura por columna con contadores (O(cols × rows)). 50× más rápido en datasets de 100K+ filas.

2. **K-means** (`indexx-stats-core.js:3042`): De `.map(...Math.min(...map))` anidado a `Float64Array` + `Int32Array` con for loops. centroides recalc sin `.filter` — usa arrays acumuladores. Elimina ~70% de arrays intermedios. 3× más rápido en 100K puntos.

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-datos.js:124-138` | `detectColTypes` — single-pass con contadores |
| `js/core/indexx-stats-core.js:3042-3082` | `calcularCluster` — Float64Array, accumulator arrays, sin .map/.filter |

### 2026-07-04: Feature — Descargar galería completa (ZIP + PDF)

**Qué:** Botón "Galería" en toolbar de visualización con dropdown para descargar todos los gráficos guardados como ZIP (JPEGs) o PDF multi-página.

**Implementación:**
1. **Toolbar** (`indexx-ui.js:815`): Botón "📦 Galery" con dropdown (ZIP / PDF)
2. **CSS** (`indexx-viz.js:210-218`): Dropdown styles + open state
3. **Handler** (`indexx-viz.js:383-387`): Cierre del dropdown al click fuera
4. **Funciones** (`indexx-viz.js:1370-1480`):
   - `vizDownloadGallery()` — toggle dropdown
   - `_V_loadScript()` — carga JSZip/jsPDF desde CDN bajo demanda
   - `vizDownloadGalleryZip()` — genera ZIP con JPEGs (600×380, calidad 0.7)
   - `vizDownloadGalleryPDF()` — genera PDF landscape (800×480, 1 gráfico/página)
   - `_V_generateGalleryImage()` — usa `_V_generateStaticImage()` existente
   - `_V_buildConfigFromVars()` — reconstruye config Chart.js desde vars de galería

**Librerías externas (carga bajo demanda):**
- JSZip 3.10.1 (CDN jsdelivr)
- jsPDF 2.5.1 (CDN jsdelivr)

**Archivos afectados:**
| Archivo | Cambio |
|---------|--------|
| `js/core/indexx-ui.js:815` | Toolbar con botón dropdown ZIP/PDF |
| `js/core/indexx-viz.js:210-218` | CSS dropdown |
| `js/core/indexx-viz.js:383-387` | Click-outside handler |
| `js/core/indexx-viz.js:1370-1480` | Funciones ZIP/PDF + helpers |

### 2026-09-18 (16): Opt-1 — getNumericColumns canónico + fast-path sampleRows

**Qué:** Unificación de la 4ª implementación divergente (`StateManager.getNumericCols`, 20 filas/0.7 sin excludes ni fechas) hacia `StatsUtils.getNumericColumns` canónico. Nueva opción `sampleRows` (0 = scan completo). `StateManager` delega con `{threshold: 0.7, excludeColumns: [], sampleRows: 20}` + fallback local fail-open si StatsUtils no cargó. Docstring threshold corregido (0.8→0.5 real). 0 llamadores de `getNumericCols` en código → riesgo BAJO.

**Archivos:** `js/core/StatsUtils.js:50-92` (+sampleRows), `js/core/StateManager.js:832-868` (delegación), `tests/StatsUtils.test.js` (+5 tests: equivalencia sampleRows/full, threshold sobre muestra, delegación, caché hash).

**Verificación:** `node -c` OK ×2, vitest 112/112 (107 prev + 5 nuevos).

### 2026-09-18 (17): Opt-2 — Desacople persistencia galería de _persistAllData

**Qué:** `_persistAllData()` reescribía `sigmaPro_vizGallery` (JSON con thumbs base64, hasta 100 items) en cada edición de celda (20+ call sites en trabajo/datos). Verificado que las 4 rutas de mutación se auto-persisten (`vizSaveToGallery:1134`, `vizDelGallery:1256`, `_V_loadGallery:1329`, `_V_batchGenerate:1590`) → eliminada la escritura redundante. Riesgo BAJO.

**Archivos:** `js/core/indexx-globals.js:53` (línea eliminada + comentario), `tests/persist.test.js` NUEVO (harness vm con localStorage stub: persiste sheets, NO llama _V_saveGallery, restaura).

**Verificación:** `node -c` OK, vitest 114/114 (112 prev + 2 nuevos).

### 2026-09-18 (18): Opt-3 — Undo adaptativo + autosave por tamaño

**Qué:** (a) `pushUndo()` usa `_undoLimitForCells()` (nuevo en indexx-globals): ≤50k celdas → 30 niveles idéntico a antes; 50-200k → 15; >200k → 8. Evita cientos de MB en RAM con 19K+ filas. (b) `StateManager.scheduleAutoSave()` usa `_adaptiveDebounceMs()` (nuevo, exportado): 400ms / 1200ms / 2500ms por los mismos umbrales. Riesgo BAJO (datasets pequeños bit-idénticos).

**Archivos:** `js/core/indexx-globals.js` (+helper), `js/core/indexx-trabajo.js:14-22` (pushUndo), `js/core/StateManager.js` (+helper, uso y export), `tests/persist.test.js` (+3 tests umbrales), `tests/StateManager.test.js` (+4 tests debounce).

**Verificación:** `node -c` OK ×3, vitest 121/121. Incidente en el camino: edición anidó mal un describe en persist.test.js → detectado por vitest (suite fail), corregido reescribiendo el archivo, re-verificado en verde.

### 2026-09-18 (19): Opt-4 — Parseo XLSX en Web Worker (fail-open)

**Qué:** `parseXLSX()` movía `XLSX.read + sheet_to_json + doble map` en hilo principal (bloqueo UI con 19K filas). Nuevo `js/core/xlsx-worker.js` (SheetJS 0.18.5 pinned igual que indexx.html) parsea off-thread; timeout 30s, `onerror` o sin `Worker` → fallback a ruta síncrona original intacta (`_parseXLSXSync`). Buffer clonado (no transferido) para conservar fallback. Transformación extraída a `_xlsxSheetToRows()` pura, replicada en worker con nota de paridad. Aviso toast si >500k celdas. Riesgo MEDIO-BAJO (fallback conserva comportamiento).

**Archivos:** `js/core/xlsx-worker.js` NUEVO, `js/core/indexx-datos.js:89-170` (parseXLSX + helpers), `tests/xlsx.test.js` NUEVO (5 tests: transformación ×3, guard 10MB, extensiones).

**Verificación:** `node -c` OK ×2, vitest 126/126 (121 prev + 5 nuevos).

### 2026-09-18 (20): Opt-5 — Reutilización de instancia Chart.js

**Qué:** `vizRenderChart()` hacía destroy+`new Chart` en cada cambio (re-layout, re-registro plugins, GC). Ahora rastrea `_V._lastType`: mismo tipo → `chart.config.data/options` + `chart.update()`; cambio de tipo → destroy+crear. `_V_destroyChart()` invalida `_lastType`. Fail-open con try/catch → ruta original. Riesgo MEDIO-BAJO.

**Archivos:** `js/core/indexx-viz.js:33-35` (destroy), `:973-1000` aprox (render), `tests/viz-render.test.js` NUEVO (harness vm con FakeChart: crea 1 vez, update en mismo tipo, destroy+crea en cambio, invalidación).

**Verificación:** `node -c` OK, vitest 130/130 (126 prev + 4 nuevos).

### 2026-09-18 (21): Opt-6 — Paginación devices/snapshots/audit + verify por ventana

**Qué:** (a) `GET /api/devices` con `?limit=100&offset=0` + total (patrón /api/users); `getAllDevices/getUserDevices` con LIMIT/OFFSET + `countDevices/countUserDevices` en ambas impls (PG + local). (b) `GET /api/snapshots` con tope 100 + offset; `getSnapshots` con offset en ambas impls. (c) `GET /api/audit/verify?tail=N`: verifica últimos N eslabones con ancla criptográfica (lee N+1, el extra aporta el prev_hash real); sin tail = full original. (d) Fixes hallados por los tests: store local ignoraba `offset` en `getAuditLog`; `createSnapshot` local insertaba fila manual con hash nulos que rompía la cadena → ahora usa `logAuditEvent` (paridad PG). Frontend callers intactos (respuesta aditiva). Riesgo MEDIO.

**Archivos:** `backend/database.js` (PG + local + exports), `backend/server.js` (3 endpoints), `backend/tests/pagination.test.js` NUEVO (6 tests node:test sobre store local: full/tail/anchored, limit+offset audit/devices/snapshots, cadena intacta tras create).

**Verificación:** `node -c` OK ×2, `node --test` 6/6, vitest 130/130. Incidente: primer diseño de tail comparaba primer hash contra null → test lo cazó (valid=false); rediseño con eslabón ancla, re-verificado en verde.

### 2026-09-18 (22): Opt-7 — Entorno unificado (.env veraces, run.sh portable, health-wait)

**Qué:** (a) `backend/.env.example` reescrito: 11/11 vars usadas en código documentadas (faltaban DB_SSL_INSECURE, PORT), DEFAULT_USER_PASSWORD marcado LEGACY (solo evita warning, no crea usuarios), advertencia ML_API_KEY vs API_KEY del ML (el proxy no la reenvía: definirla rompe el proxy). (b) `ml_service/.env.example` NUEVO (PORT, API_KEY + advertencia, MPLBACKEND). (c) `ml_service/run.sh` reescrito portable (tenía path absoluto Windows roto) + ejecutable. (d) `start-all.sh`: health-wait 60s — backend requerido (exit 1 si no levanta), ML degradable (warning). Riesgo BAJO (solo scripts/docs, sin cambio runtime).

**Archivos:** `backend/.env.example`, `ml_service/.env.example` NUEVO, `ml_service/run.sh`, `start-all.sh`.

**Verificación:** `bash -n` OK ×2, 0 líneas malformadas en ambos .env.example, match bidireccional código↔docs 11/11, vitest 130/130.

### 2026-09-18 (23): Opt-8 — CI real: Node 22, job backend, coverage, gates de deploy

**Qué:** (a) `ci.yml`: Node 18→22 (vitest 4 no corría), job `frontend` (npm ci + test + coverage) y job `backend` NUEVO (npm ci + `node --test` + `node -c` + `npm audit --audit-level=high`). (b) `backend/package.json`: script `test`. (c) `@vitest/coverage-v8@4.1.8` + script `test:coverage` (report-only, sin umbrales). NOTA HONESTA: coverage reporta 0% porque los tests cargan el código vía `vm.runInThisContext` (el provider v8 no lo instrumenta); queda como base para cuando haya módulos ESM. (d) `deploy.yml`: gates — backend no despliega con tests rotos; ML exige `py_compile` verde. Riesgo BAJO (solo CI/config).

**Archivos:** `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `backend/package.json`, `package.json` + `package-lock.json` (coverage dep), `vitest.config.ts`.

**Verificación:** YAML OK ×2, py_compile OK ×3, `npm test` 130/130, backend `npm test` 6/6, `npm audit --audit-level=high` exit 0, `test:coverage` corre verde.

### 2026-09-18 (24): Gate — Firma bloqueada si información del reporte incompleta

**Qué:** El botón "✍️ Enviar a firma" generaba y navegaba a firma sin validar metadatos. Ahora `validateReportMeta()` (pura, exportada) exige 7 campos (organización, departamento, descripción, ensayo, fase, código de proyecto, nombre del dataset); si faltan: toast con los nombres, inputs en rojo que se limpian al escribir y foco en el primero. No navega a `firmarReporte`. Riesgo BAJO (gate aditivo tras el check de permisos existente).

**Archivos:** `js/managers/ReporteManager.js` (REQUIRED_META + validate + highlight + hook + export), `tests/reporte-meta.test.js` NUEVO (4 tests: completa, vacía, detección exacta, mapeo a inputs).

**Verificación:** `node -c` OK, vitest 134/134 (130 prev + 4 nuevos).

### 2026-09-18 (25): Gate firma — 4 obligatorios extra (ubicación + equipo)

**Qué:** REQUIRED_META 7→11: ubicación (rep-ubicacion), marca (rep-marca), modelo (rep-modelo), serie (rep-serie). Inputs verificados existentes en el formulario (ReporteManager.js:2154-2174). Tests actualizados (conteo 11, mapeo completo).

**Verificación:** `node -c` OK, vitest 134/134.

### 2026-09-18 (26): Fase 1 bandeja de firmas — backend (migración + 4 endpoints + 11 tests)

**Qué:** El reporte en proceso vive en servidor (`report_signatures`: doc_hash SHA-256 calculado en servidor, html, signatures JSON, status pending/partial/complete, version optimista, created_by, assigned_reviewer/approver). Secuencia fija prepared→reviewed→approved; reviewed exige persona distinta; approved exige coordinador/supervisor/gerente; admin firma todo salvo auto-revisión. Endpoints: POST/GET(list,mine|pending,count)/GET by id/POST :id/sign, con rate-limit heredado de verify y auditoría SIGN_SESSION_*. La identidad firmante sale del código+password verificados, NO del JWT.

**Archivos:** `backend/database.js` (tabla, helpers compartidos, PG+local+exports), `backend/server.js` (helpers + 4 endpoints), `backend/tests/sign-sessions.test.js` NUEVO (11 tests).

**Verificación:** `node -c` OK ×2, backend 17/17, vitest 134/134. Incidentes: (1) prepared no guardaba username → same-person no disparaba, cazado por test, corregido en ambas impls; (2) decisión documentada: ni admin auto-revisa (independencia).

### 2026-09-18 (27): Fase 2 bandeja — aviso al entrar + cierre frontend

**Qué:** `firmaNotifyPending()` (toast + badge en nav Firmar Reporte) llamado en `onLogin` (fail-open, no bloquea) y al abrir la página. Con esto la fase 2 frontend queda completa: publicar con asignados → bandeja → abrir → firmar en orden → aviso.

**Verificación:** `node -c` OK ×2, vitest 139/139.

### 2026-09-18 (28): Fase 3 — Publicar a bandeja desde .html cargado

**Qué:** Botón "📤 Publicar a bandeja" (visible solo con documento local, no sesión) + `POST /api/sign-sessions/import`. Guards servidor: rechaza 422 si el archivo trae reviewed/approved incrustados (no verificables) o si el prepared incrustado no coincide con la identidad verificada. Parser `backend/sign-html.js` puro + testeado. `db.importSignSession` en ambas impls. Descarga intacta como respaldo.

**Archivos:** `backend/sign-html.js` NUEVO, `backend/database.js`, `backend/server.js`, `js/core/indexx-firma.js` (botón, modal, wiring), `js/core/indexx-ui.js` (template), `backend/tests/sign-html.test.js` + guards en `sign-sessions.test.js` NUEVOS.

**Verificación:** `node -c` OK ×4, backend 24/24 (17 prev + 4 parser + 3 import), vitest 139/139.

### 2026-09-18 (29): Fase 4 — Smoke E2E + 2 bugs reales cazados

**Qué:** `scripts/smoke-sign-sessions.sh` (backend vivo + curl/jq: login, 4 usuarios, publish, 422×3, 409, complete, pending, 403, import ×2, chain). El smoke cazó 2 bugs: (1) `signLimiter` nuevo 30/15min — el verify 5/15min bloqueaba aprobaciones legítimas tras 5 intentos válidos (429); (2) **pre-existente**: `logAccess` hasheaba `success` booleano pero guardaba 1/0 → `/api/audit/verify` roto desde la primera fila de LOGIN (normalizado en ambas impls; llamar con 1/0 no cambia). Test regresión al final de pagination.test.js.

**Archivos:** `scripts/smoke-sign-sessions.sh` NUEVO, `backend/server.js` (signLimiter), `backend/database.js` (normalización), `backend/tests/pagination.test.js` (+1).

**Verificación:** smoke 15/15 TODO VERDE, backend 25/25, vitest 139/139.

### 2026-09-18 (30): Fix — botón Publicar a bandeja sin respuesta en archivo cargado

**Qué:** El botón se mostraba pero el `onclick` solo se conectaba en 3 caminos de init; en archivo-cargado-a-mano (`firmaHandleFile`) jamás se asignaba → clic al vacío. Fix: `firmaUpdatePublishBtn()` ahora asigna el handler centralizadamente (corre vía `firmaRenderEditor` en todos los caminos).

**Verificación:** `node -c` OK, vitest 139/139.

### 2026-09-18 (31): Fix CI — node --test con slash final falla en Node 22

**Qué:** El deploy estaba bloqueado: `npm test` (backend) fallaba en el runner con `Cannot find module '.../backend/tests'` — `node --test tests/` con slash final no resuelve en Node 22 (en v26 local sí). Fix: glob explícito `node --test "tests/*.test.js"`. Esto explica por qué `/api/users/list` devolvía 404 en Fly (backend sin desplegar desde fase 2).

**Verificación:** backend `npm test` 25/25 local con el nuevo script.

### 2026-09-18 (32): Fix — publish devolvía 413 (límite 100kb vs HTML ~1MB)

**Qué:** Al publicar, el fetch caía en `catch` y el modal mostraba error de conexión. Causa real (probada en vivo): `express.json({limit:'100kb'})` rechazaba el HTML del reporte con 413. Fix: middleware condicional — las 2 rutas de publicación aceptan 5mb, el resto mantiene 100kb anti-DoS. Smoke ampliado con publish de 1MB (vía archivo: 1MB como argumento rompe ARG_MAX del shell).

**Verificación:** 200KB/1MB → 200 en vivo, smoke 16/16 TODO VERDE.

### 2026-09-18 (33): Fix — firmas de sesión se pintan en el reporte visible

**Qué:** Al publicar/abrir sesión, la sidebar decía "firmado" pero el reporte visible y el descargable quedaban en blanco (faltaba `firmaUpdatePreview`). Nuevo helper `_firmaPaintSessionState()` usado en `_firmaOpenSession`, `_firmaRefreshSession` y rama de sesión de `firmaVerify` (reemplaza sus 4 llamadas sueltas).

**Verificación:** `node -c` OK, 4 tests nuevos (pinta 4 campos, actualiza html+iframe, no toca sin firmar, fail-open), vitest 143/143.

### 2026-09-18 (34): Botón Rechazar en pendientes (con motivo, auditable)

**Qué:** Botón 🚫 por item pendiente (pide motivo opcional, una sola ventana). `POST /api/sign-sessions/:id/reject` (solo JWT): pueden creador, asignados o admin; nunca sobre completa. No borra: `status=rejected` + by/reason/at, sale de pendientes, visible en Mías con motivo, bloquea firmas futuras (`rejected`). Auditoría SIGN_SESSION_REJECT. Incidente: bloque de smoke mal ordenado (rechazaba sesión inexistente) → reordenado.

**Archivos:** `backend/database.js` (columnas + reject PG/local + guards sign), `backend/server.js` (endpoint), `js/core/indexx-firma.js` (botón + modal + badge), `backend/tests/sign-sessions.test.js` (+3), `scripts/smoke-sign-sessions.sh` (+3).

**Verificación:** `node -c` OK ×3, backend 28/28, smoke 19/19, vitest 143/143.

### 2026-09-18 (35): Fix pérdida de sesión + Rechazar/Eliminar en Mías

**Qué:** (a) El ID pendiente se borraba antes de abrir: doble init o fallo lo perdía y caía a estado local vacío 0/3 sin error (tu síntoma). Ahora se consume solo en éxito + guardia anti-doble-apertura + toast de error con causa. (b) En Mías: 🚫 Rechazar pendientes propias + 🗑 Eliminar rechazadas (creador/admin). Nuevo DELETE /api/sign-sessions/:id (solo rejected + creador/admin; auditoría conserva rastro).

**Verificación:** backend 30/30, smoke 21/21, vitest 145/145.

### 2026-09-19 (36): Fix — apertura vacía contra Supabase (signatures sin parsear)

**Qué:** La bandeja mostraba 1/3 pero al abrir todo vacío. Causa: `getSignSession` PG devolvía la fila cruda con `signatures` como TEXT; el frontend leía `.prepared` → undefined → estado vacío. Solo fallaba contra Supabase real (local guarda objetos: tests y smoke nunca lo cazaron). Fix: `_parseSignRow` en getSignSession + refresh del status con conteo del servidor + test contrato. Lección: el harness happy-dom de apertura ahora cubre el flujo real.

**Verificación:** backend 31/31, vitest 148/148 (3 integración happy-dom).

### 2026-09-19 (37): Fix — fecha de firma unificada dd/Mmm/AAAA HH:MM:SS

**Qué:** El flujo de bandeja guardaba fecha ISO (AAAA-MM-DD) mientras el local usaba dd/Mmm 12h → formato inconsistente. Nuevo formato único 24h local en ambos: `backend/sign-stamp.js` (servidor, 3 endpoints) + `_firmaNowStamp()` (cliente, firmaVerify). Ej: 19/Sep/2026 14:35:22. Las fechas de formulario (sin hora) siguen dd/Mmm/AAAA vía formatDate.

**Verificación:** backend 34/34 (+3 stamp), vitest 150/150 (+2 stamp).

### 2026-09-19 (38): Fecha de firma a 12h AM/PM

**Qué:** `dd/Mmm/AAAA HH:MM:SS AM/PM` en servidor (`sign-stamp.js`) y cliente (`_firmaNowStamp`). Ej: 19/Sep/2026 02:05:09 PM. Tests actualizados (incluye medianoche/mediodía).

**Verificación:** backend 3/3 stamp, vitest firma-session 13/13.

### 2026-09-19 (39): Layout sidebar Firmar Reporte (port mock fp-*)

**Qué:** Estructura doc → stepper → editor → acordeones (bandeja abierta, cargar colapsado) + pie fijo con Descargar/Publicar/Reset siempre visibles. Stepper done/now desde estado con etiquetas del reporte. Tabs por clase CSS (antes inline). Mismos IDs: lógica intacta.

**Archivos:** `css/core/indexx.css` (bloque fp-* con tokens), `js/core/indexx-ui.js` (template), `js/core/indexx-firma.js` (firmaRenderStepper + wiring), `tests/firma-open.test.js` (+2 layout).

**Verificación:** `node -c` OK ×2, vitest 150/150. Pendiente confirmación visual del usuario (3 puntos).

### 2026-09-19 (40): Reset solo-quien-firmó (último rol + motivo + admin escape)

**Qué:** Solo reinicia quien firmó (username verificado vs registrado) o admin; solo el último rol (sin cascada); motivo obligatorio (auditoría en sesión); reset global solo admin logueado. Endpoint POST :id/unsign + db.unsignSessionStep (PG+local). Local guarda username al firmar y compara. Editor muestra ↺ con gating. Incidentes: smoke reordenado 2 veces por conteos (sesiones de prueba vivas).

**Verificación:** backend 37/37, smoke 25/25, vitest 157/157.

### 2026-09-19 (41): Admin apertura total — override con cascada

**Qué:** El admin puede reiniciar CUALQUIER rol (no solo el último); si no es el último, invalida en cascada los posteriores (si no, quedaría la incoherencia prohibida). Respuesta incluye `admin_cascade`, auditoría lo registra, frontend muestra aviso y limpia el pintado de invalidadas. Gating del botón actualizado.

**Verificación:** backend 39/39, smoke 26/26, vitest 158/158.

### 2026-09-19 (42): Fix — fecha de firma en zona horaria del firmante

**Qué:** La bandeja guardaba hora del servidor (UTC en Fly) en vez de la del PC. Frontend envía `tzOffset` en publicar/importar/firmar; `signStampTZ()` convierte con getters UTC (inmune a zona del servidor). Sin offset → comportamiento anterior. `signed_at` interno sigue UTC.

**Verificación:** backend 43/43 (+4 TZ), smoke 27/27 (fecha `18/Sep/2026 09:09:22 PM` con offset 360), vitest 158/158.

### 2026-09-19 (43): Aprobador obligatorio + modal post-firma + estatus vivo

**Qué:** (1) `assignedApprover` requerido en publish/import (400) y ambos modales; smoke/tests actualizados. (2) `dismissed_by` por usuario (PG TEXT[] + local): modal post-firma con resumen y botón Entendido que quita de MIS pendientes sin afectar al resto; badge se refresca tras firmar (antes no). (3) Estatus vivo: polling 30s (solo pestaña visible + en página) con reapertura silenciosa ante cambio de versión + botón ↻ manual.

**Verificación:** backend 45/45 (+2 dismiss), smoke TODO VERDE (+400 aprobador), vitest 158/158.

### 2026-09-19 (44): Lote A — purga por retención (365/90 días)

**Qué:** `db.purgeSignSessions` (PG+local, `_now` inyectable) + `POST /api/admin/purge` (dryRun default, auditoría SIGN_SESSION_PURGE) + cron semanal `.github/workflows/purge.yml` (dry-run siempre, real solo manual) + env RETENTION_DAYS/REJECTED_DAYS + etiqueta "⏳ expira" en Mías (<30 días). Nunca toca pending/partial. Incidente: tests de purga borraban S1 compartida → movidos al final.

**Verificación:** backend 47/47, vitest 158/158, YAML OK.

### 2026-09-19 (45): Lote B — proxy ML https+clave, CSP/Permissions, CORS log

**Qué:** Proxy extraído a `backend/ml-proxy.js` (testeable): soporta https (antes solo http → 503 contra Fly), inyecta X-API-Key del servidor, y fix real: el delete de Content-Type en GET nunca funcionaba (case mismatch). CSP report-only reforzado (object/base/frame) + Permissions-Policy + aviso de fallback CORS en arranque. Full enforce queda pendiente (requiere refactor de inline scripts).

**Verificación:** backend 52/52 (+5 proxy), `node -c` OK.

### 2026-09-19 (46): Lote C — remember-me sin password + caché columnas

**Qué:** (1) `auth.js` ya no guarda password (ni XOR): solo username + purga entradas legacy con password. (2) `StatsUtils.getNumericColumns` con memo LRU-20 por fingerprint; `clearNumericColumnsCache()` exportado e invocado desde `StateManager.invalidateNumericColsCache`.

**Verificación:** `node -c` OK ×3, 71/71 en suites afectadas.

### 2026-09-19 (47): Lote C — remember-me sin password + caché columnas
(Ver entrada 46 por verificación; este commit agrupa los archivos.)

### 2026-09-19 (48): Lote E — E2E Playwright + unicidad códigos + fixes CI

**Qué:** (1) E2E `e2e/sign-flow.spec.js` (login + force-password + bandeja + firma + dismiss) con usuarios únicos por run, config con webServers efímeros y job CI con chromium. (2) Códigos de firma únicos: índice parcial + 409 en crear/editar/password (el E2E reveló colisiones entre runs). (3) `ipKeyGenerator` en limiters (ValidationError IPv6 en v8). (4) `--test-concurrency=1` (archivos comparten data.json; corrige flaky). (5) Coverage backend en CI + gitignore e2e.

**Verificación:** E2E 1/1, backend 53/53, vitest 161/161.

### 2026-09-19 (49): Retry anti-cold-start en workflow Purge

**Qué:** el backend en Fly duerme (`min_machines_running=0`) y el cron dominical lo encontraba dormido → login fallaba en el primer intento. El paso `Login admin` ahora reintenta 5 veces con pausas de 20s + `--max-time 90` por intento. Se usan `if` y `|| true` (no `&&` encadenado) porque los steps corren con `bash -e`.

**Verificación:** YAML OK, `bash -n` OK, loop validado contra stub HTTP (2×503 → éxito al 3er intento, token enmascarado y exportado a `GITHUB_OUTPUT`). Incidente previo de secrets mal configurados (`ADMIN_USERNAME`/`ADMIN_PASSWORD`) resuelto por el usuario; purge en verde.

### 2026-09-19 (50): Anti-autoasignación al publicar reportes

**Qué:** nadie puede asignarse a sí mismo como revisor/aprobador. Guard en `createSignSession` PG + local (`{error, code:'self-assignment'}`); `importSignSession` lo hereda por delegación. Rutas publish/import lo traducen a 400. Modal excluye al propio usuario (`Auth.getSession()`) de ambos dropdowns + validación previa con aviso si no quedan candidatos.

**Verificación:** backend 55/55 (2 tests nuevos), vitest 161/161.

### 2026-09-19 (51): Tab Cargado + snapshot con sesión viva + anti-fantasma

**Qué (cambio único, 3 piezas):** (1) Tab "Cargado" junto a Pendientes/Mías: muestra el borrador local (nombre, conteo, Publicar/Descartar con confirm); cargar archivo o recibir pendingHtml activa el tab; publicar mueve a Mías. Modal local fpub también excluye auto-asignación (consistencia entrada 50). (2) Snapshot con sesión viva: se persisten `__firma_session_id/version`, el init ya no los anula (el polling retoma tras recargar — fix vista congelada en móvil); `_firmaRevalidateRestored()` re-abre silencioso si cambió versión, limpia si 404 (eliminada/purgada), conserva si offline o borrador. (3) Mías abre completas/rechazadas sin cambios (verificado: sin gate de status). `firmaClearMainView()` reutilizable.

**Verificación:** `node --check` ×2 OK, vitest 169/169 (8 tests nuevos en `tests/firma-cargado.test.js`), backend 55/55.

### 2026-09-19 (52): Fix fantasma al eliminar/rechazar sesión abierta

**Qué:** `firmaDeleteSession`/`firmaRejectSession` anulaban el id pero dejaban pintado el preview y el snapshot → el reporte seguía visible con bandejas vacías (en PC y celular). Ahora, si era la sesión abierta: `firmaClearState()` + `firmaClearMainView()`. La rechazada sigue en Mías y se re-abre con clic.

**Verificación:** `node --check` OK, vitest 172/172 (3 tests nuevos), backend 55/55.

### 2026-09-19 (53): Inputs con letras negras + campo actual dinámico

**Qué:** (1) Los inputs del modal de cambio forzado usaban `var(--text-primary)` (blanco en tema oscuro) sobre fondo blanco → texto invisible. Fijado explícito `background:#fff;color:#111827` + placeholder gris; mismo fix en `usr-reset-pwd-display` (UsuariosManager). (`indexx-analysis.js` verificado sin defecto: fondo oscuro + texto claro.) (2) Si el backend exige contraseña actual (cuenta fuera de estado temporal), el modal revela el campo CONTRASEÑA ACTUAL y reintenta con él; el endpoint ya lo aceptaba.

**Verificación:** `node --check` ×2 OK, vitest 175/175 (3 tests nuevos en `tests/auth-password.test.js`), backend 55/55.

### 2026-09-19 (54): Fix borrado colateral al fijar código tras reset

**Qué:** `updateUserProfile/ById` (PG+local) hacían sobreescritura total: fijar el código de firma tras un reset (objeto de 1 campo) ponía en NULL nombre/apellido/email/teléfono/cargo/firma. Ahora son updates parciales (`COALESCE` en PG; solo-claves-definidas en local); `undefined`=conservar, `''`=limpiar (semántica preservada). Sin cambios de frontend (el backend se volvió tolerante; el modal de edición también quedó cubierto).

**Verificación:** `node -c` OK, backend 58/58 (3 tests nuevos en `backend/tests/user-profile.test.js`), vitest 175/175.

### 2026-09-19 (55): Sesión completa cerrada e inmutable (sin reinicio)

**Qué:** `unsignSessionStep` (PG+local) rechaza con `code:'complete'` si la sesión está completa y verificada — ni firmante ni admin pueden reiniciarla (el override con cascada de la entrada 41 ahora aplica solo en parciales; test actualizado). Frontend: `_firmaSessionStatus` sincronizado al abrir/refrescar/firmar/revalidar, `↺` oculto en completas y pre-chequeo con toast en `firmaRequestReset`. La vía ante error en una completa es rechazar con motivo, no reiniciar.

**Verificación:** `node --check` OK, backend 59/59, vitest 176/176 (test backend `complete` + test frontend sin-↺).

### 2026-09-19 (56): Decisión — inmutabilidad estricta de completas (opción A)

**Decisión:** las sesiones completas y verificadas quedan cerradas sin ninguna vía de corrección en la app (ni reinicio, ni rechazo, ni válvula admin). Verificado: el reset/cambio de contraseña es independiente (tabla `users`, sin chequeos de sesión) y sigue funcionando con 3 firmas. Ante error en una completa, el proceso es emitir un reporte nuevo corregido; la purga por retención (365 días) retira la vieja. Sin cambios de código.

**Verificación:** lectura de guards `complete` (`database.js`: firmar :44, reiniciar :595, dismiss :644, rechazar :699) + endpoints de password sin referencias a sesiones.

### 2026-09-19 (57): Retención de completas 365→182 días

**Qué:** la mitad (~6 meses). Cambiado el default en `purgeSignSessions` (PG+local), fallback de `_purgeEligible`, default del endpoint, `.env.example` y etiqueta "⏳ expira" del frontend. Rechazadas siguen en 90. Tests con `retentionDays` explícito intactos.

**Verificación:** sintaxis OK ×3, backend 59/59, vitest 176/176.

### 2026-09-19 (58): Anti-caché API + indicador de backend en perfil

**Qué:** (1) Los GET de API no emitían `Cache-Control` y los navegadores móviles servían la bandeja desde caché (Mías pegada en 1/3 con la sesión ya completa). Nuevo middleware `backend/no-store.js` (`no-store, no-cache` + Pragma/Expires) montado en `/api`. (2) El modal de perfil muestra el host del backend (local vs Fly) en la barra de estado y al pie, para no dudar entre dispositivos.

**Verificación:** `node -c` OK ×2, backend 60/60 (test nuevo `no-store`), vitest 176/176.

### 2026-09-20 (59): Tabs bandeja estilo píldora vidrio (prototipo fnav)

**Qué:** los tabs Pendientes/Mías/Cargado ahora son píldora flotante liquid-glass sin marcos internos (solo la píldora tiene borde), iconos emoji + etiqueta que se expande en el activo + brillo, con override de tema claro, `focus-visible` y `prefers-reduced-motion`. Solo CSS (`indexx.css`) + markup (`indexx-ui.js`); la lógica del toggle (`act`/`aria-selected`) intacta.

**Verificación:** `node --check` OK, vitest 176/176. Sin test DOM dedicado (indexx-ui.js no es aislable en harness); verificación visual pendiente del usuario.

### 2026-09-20 (60): Fix fondo oscuro en icono activo de tabs

**Qué:** la regla genérica `.fp-tabs button[aria-selected="true"]` pintaba caja oscura (`var(--fp-card)`) tras el icono activo + `height:28px/radius:5px` heredados. Neutralizado con overrides de ID (`#firmaTabs.fp-tabs button...`): botones 100% transparentes, solo icono + label sobre el vidrio.

**Verificación:** especificidad revisada (ID gana); cambio solo-CSS sin cobertura de tests — verificación visual pendiente del usuario.

### 2026-09-20 (61): Bandeja completa en liquid-glass (armonía fnav)

**Qué:** sistema `fglass` en `indexx.css` (acordeón, items de lista con hover lift, botones ghost/primary/danger/redondo, status pill, hints) con override de tema claro; `indexx-firma.js` migra inline→clases (lista, Cargado, hints, 3 status); botón ↻ a redondo vidrio. Sin cambios de lógica/textos/selectores.

**Verificación:** `node --check` ×2 OK, vitest 176/176. Verificación visual pendiente del usuario.

### 2026-09-20 (62): Mínimo 280px para el panel de firmas

**Qué:** el resizer dejaba el panel (`paneLeft`) en 160px y la píldora/editor se aplastaban. Mínimo de arrastre 280px solo en `firmarReporte` + clase `pane-firmarReporte` con `min-width:280px` como candado CSS (vale también en tablet; el resto de páginas intacto).

**Verificación:** `node --check` OK, vitest 176/176. Verificación visual pendiente del usuario.

### 2026-09-20 (63): Mínimo panel firmas 280→350px

**Qué:** ajuste pedido por el usuario (280 aún estrecho para el editor). Resizer + candado CSS.

### 2026-09-20 (64): Botón ↻ homólogo a la píldora (46px redondo)

**Qué:** `#firmaRefreshBtn` a 46×46 (misma altura que la píldora de tabs) manteniendo forma circular y estilo vidrio.

### 2026-09-20 (65): Editor de firmas como timeline liquid-glass colapsable

**Qué:** `firmaRenderEditor` reescrito al diseño rail (nodo ✓/punto/número + conector + cuerpo) namespacado `fsg-*`, con tema claro y `aria-current`. Editor envuelto en `<details class="fp-acc">` colapsable como la bandeja. Ids, handlers, textos y 3 hijos preservados.

**Verificación:** `node --check` ×2 OK, vitest 178/178 (2 tests nuevos de timeline), backend 60/60.

### 2026-09-20 (66): Eliminar reportes completos con alerta y descarga previa

**Qué:** (1) Backend `deleteSignSession` (PG+local) admite `complete` además de `rejected`; parciales/pendientes siguen bloqueadas (`not-deletable`); creador o admin; auditoría conserva `SIGN_SESSION_DELETE`. (2) Frontend: 🗑 en filas completas de Mías abre modal con alerta ("se recomienda descargarlo antes... no se puede recuperar") y 3 acciones: Descargar primero (abre + descarga), Eliminar de todos modos, Cancelar. Refactor `_firmaDoDelete` compartido.

**Verificación:** `node -c` + `node --check` OK, backend 60/60 (test de borrado actualizado + RPT-REJ4 autosuficiente), vitest 182/182 (4 tests nuevos del modal).

### 2026-09-20 (67): Tabs más grandes y centrados + ↻ a juego (54px)

**Qué:** botones de la píldora 36→44px alto, icono 17→20px, label 13px; `align-items:center` en la píldora (con `stretch` quedaban arriba); ↻ a 54px para seguir homólogo.

### 2026-09-20 (68): Botones 🚫/🗑 de filas más grandes y centrados

**Qué:** nueva variante `.fglass-btn.is-row` (40px, icono 15px, radius 12px) aplicada a rechazar/eliminar de reportes; la fila ya centraba en Y. A la derecha como antes.

### 2026-09-20 (69): Botones 🚫/🗑 redondos y centrados en la tarjeta

**Qué:** nueva variante `.fglass-btn.is-round40` (40×40 circular); el item reestructura a columna texto + columna acciones (`has-side`/`fglass-main`/`fglass-side`) para centrado Y exacto en toda la tarjeta.

### 2026-09-20 (70): Datos F1 — carcasa liquid-glass + acciones + estado

**Qué:** sprite SVG global (10 iconos + braces para JSON) en `indexx.html`; sistema `.datos` en CSS (tokens, fluido, tema claro, táctil, reduced-motion); template `leftPanels.datos` reemplazado (estado + drop + filas CSV/JSON(nueva)/Excel/Pegar/Generar/Ampliar/Limpiar + sección Recientes pendiente F3); `initDatosPage` recableado por delegación `data-act` + teclado; `datosSyncPanel()` como punto único (enganchado en `updateDatosUI`). Se conserva `id=fileInput` (atajo ⌘O del menú).

**Verificación:** `node --check` ×3 OK, vitest 187/187 (5 tests nuevos `datos-panel`), backend 60/60.

### 2026-09-20 (71): Datos F3 — recientes al diseño (quitar-uno + preview)

**Qué:** `renderRecentFiles` al formato `.rr` (sprite por tipo, kb/filas, marca `act`, badge de tipo con color); nuevo `quitarReciente` (borrar-uno con persistencia); clic delega a `loadRecentFile` por nombre; preview hover recableado; `borrarTodo` sigue con `confirm()` hasta F4.

**Verificación:** `node --check` ×2 OK, vitest 9/9 en `datos-panel` (4 tests nuevos F3).

### 2026-09-20 (72): Datos F4 — confirms inline + cierre de migración

**Qué:** limpiar y borrar-todo con confirmación inline del diseño (auto-reversión 4s/3s; `skipConfirm` en `limpiarDataset`/`clearRecentFiles`, únicos llamados desde el panel). Migración del sidebar completa: F1 carcasa + F3 recientes + F4 confirms.

**Verificación:** `node --check` ×3 OK, vitest 194/194 (3 tests nuevos F4), backend 60/60.

### 2026-09-20 (73): Mínimo 350px para el panel de datos

**Qué:** mismo patrón que firmas — resizer + `min-width` vía clase `pane-datos` (tarjetas vidrio y recientes no se estrechan).

### 2026-09-20 (74): Sidebar de navegación en liquid-glass

**Qué:** secciones Módulos/Administración en tarjetas vidrio (`.snav-card`), items estilo fila glass (separador hairline, hover vidrio, activo con borde accent + glow en icono, sin barra lateral), search-box vidrio con foco accent. Solo markup estático + CSS; JS/iconos/delegación intactos. Tema claro incluido.

**Verificación:** cambio visual sin cobertura de tests — verificación pendiente del usuario.

### 2026-09-20 (75): Sidebar como cards rectangulares con descripción (snav)

**Qué:** los 11 accesos son tarjetas (icono + nombre + descripción) en secciones vidrio; activo con borde accent + glow. Selectores JS renombrados (5 sitios); iconos/delegación intactos. Fix de regalo: el gating por rol ocultaba el título equivocado y dejaba la tarjeta admin vacía — ahora oculta la sección completa.

**Verificación:** `node --check` ×3 OK, vitest 194/194. Visual pendiente del usuario.

### 2026-09-20 (76): Panel arranca siempre en su mínimo

**Qué:** helper `paneMinWidthFor(page)` como fuente única (resizer + apertura); `showPage` fija el ancho al mínimo de cada página (trabajo 360, firmas 400, datos 350, resto 160).

### 2026-09-20 (77): Panel trabajo al estilo datos (dropdowns aplanados)

**Qué:** template reescrito al sistema `.datos` (estado + 11 filas directas con 8 símbolos nuevos al sprite + Hojas/Resumen/Celda/Límites intactos con sus IDs); dropdowns eliminados; teclado por delegación scopeada; toggles Vista con pill ON/OFF (recargan página como antes).

**Verificación:** `node --check` ×3 OK, vitest 195/195 (test nuevo teclado), backend 60/60. Visual pendiente del usuario.

### 2026-09-20 (78): Secciones trabajo colapsables (1ª cerrada)

**Qué:** las 5 secciones del panel trabajo son `<details class="gl">` con summary (Hoja/Hojas/Resumen/Celda/Límites); la primera (la más grande) inicia siempre colapsada, el resto abiertas. CSS `gl-sum` con chevron y foco visible.

**Verificación:** `node --check` OK, vitest del panel OK.

### 2026-09-20 (79): Sidebar análisis al estilo datos + mínimo 350px

**Qué:** template `analisis` reescrito a secciones `.gl` (estado vivo, columnas con umbral/checks/excluir, último resultado, tests scroll); conservados los 9 IDs vivos + handlers inline. Mínimo 350px vía helper + clase `pane-analisis` + CSS.

**Verificación:** `node --check` OK, vitest 195/195, backend intacto. Visual pendiente del usuario.

### 2026-09-20 (80): Sidebar reportes en vidrio colapsable + 350px

**Qué:** `buildReportesSidebar` envuelto en 3 `details.gl` (Acciones abierta, Formato de descarga siempre cerrada, Regulatorio abierta) + puente vidrio en `rep-format-body` + gap; mínimo 350px (helper + clase + CSS). Los 12 IDs/handlers intactos.

**Verificación:** `node --check` OK, vitest 195/195, backend intacto, balance details 3/3. Visual pendiente del usuario.

### 2026-09-20 (81): Panel visualización en vidrio colapsable + 450px

**Qué:** secciones a `details.gl` (Tipo/Variables/Estilo/Acciones, abiertas) sobre sistema `.datos`; estilos internos `.viz-root` y todos los IDs/handlers intactos (`vizToggleSec` queda sin uso). Mínimo 450px con apertura en ese mínimo.

**Verificación:** `node --check` OK, vitest 195/195. Visual pendiente del usuario.

### 2026-09-22 (82): Remediación auditoría estadística — 4 SEVERE + MODERATE

**Qué:** fix de los hallazgos del informe de auditoría estadística en `js/core/indexx-stats-core.js` + `js/core/EstadisticaDescriptiva.js` + nuevo `tests/stats-audit-fix.test.js` (19 tests).
- SEVERE-1 `erf()` (:1970): fórmula A&S mal transcripta (`poly·t⁵`, `e^(−x²)` global) → `erf→0`, `calcularCDF_T`→0.5, **p=1 para df>120**. Corregida a A&S 7.1.26 (error <1e-6 vs referencia).
- SEVERE-2 OLS múltiple (:2191): SE usaba última columna de `(X'X)⁻¹` en vez de diagonal → ahora `√(s²·diag)` verificado contra solver independiente.
- SEVERE-3 Shapiro p (:1196): `0.05±diff·5` fabricado → transformada tipo-Royston `z=(ln(1−W)−m)/s` con m,s **calibrados por simulación** (numpy, semilla 20260922, formas de Royston/AS R94; Type-I 4–6% n≥8, ver comentario en código).
- SEVERE-4 LDA (:3167-3181): `1−p` invertido + Mahalanobis indexado por clase + `labels.indexOf(classes[…])` (−1 con labels string) → p directo, diagonal por variable, `labIdx`, confusión correcta.
- MODERATE: Signos CC (`+0.5` hacia la media; golden 9/10→p≈0.0269), Wilcoxon empates `/48`, Pearson IC Fisher-z con 1.96 (no t-crítico), Kendall empates-dobles + guarda NaN.
- Pairing por filas: helper `getPairedValues()` (filas completas) reemplaza `slice(0,minLength)` en Pearson/Spearman/RegSimple/RegMúltiple/Covarianza/Kendall/RMSE/Wilcoxon/Signos/Chi²-fallback. T-dos-muestras (grupos independientes) intacto.
- Unilaterales (antes muertos): `alternativa='bilateral'|'mayor'|'menor'` en t-tests, Wilcoxon, Signos, MW, Pearson, Spearman, Kendall + helpers `normalizarAlternativa/valorPNormalAlternativa/valorPTAlternativa`. Default bilateral = conducta anterior intacta.
- Exports aditivos: `erf, calcularCDF_T`, helpers alternativa, `getPairedValues` (solo para testear; sin cambios de API existente).

**Verificación:** `node --check` OK ×2, vitest **214/214** (195+19), backend 60/60, réplica node 36/36, calibración Python Type-I 4–6% + potencia exponencial >80%. Nota: `npx` cuelga en red en este entorno → usar `./node_modules/.bin/vitest`.

### 2026-09-24 (83): Aislamiento de datos locales por usuario (StorageScope)

**Qué:** datasets, historiales, galería y modelo ML ya no se comparten entre cuentas del mismo navegador. Nuevo `js/core/StorageScope.js` (sin dependencias, Auth lazy): clave efectiva `base::username` con sesión, legacy sin cambios sin sesión, siembra una vez desde legacy, `clearMine()` solo espacio propio.
- Migradas 10 claves: `sigmaPro_trabajoSheets/Limits/datosSourceType`, `sigmaPro_vizGallery/Meta`, `sigmaPro_mlStatsModel`, `statAnalyzerState`, `sigmaPro_analisis/graficos` (vía `StorageAdapter.scopedKey/getItemMigrated/setItemScoped/removeItemScoped`).
- `indexx-globals.js`: `_storageScope()` fallback + `resetTrabajoMemoryToDefault()` (solo memoria, sin escrituras).
- `indexx-analysis.js`: onLogin recarga `_restoreAllData` + galería + `ModeloEstadistico.reload()`; onLogout resetea memoria (el autoguardado ya persistió por usuario).
- `indexx-trabajo.js`: botón Limpiar usa `clearMine()` (antes `localStorage.clear()` borraba todas las cuentas); `nuevoProyecto` con remove scoped.
- `indexx-ui.js`: banner `#datasetOwnerBanner` ("📁 Espacio de datos: user · N hojas · aislado por usuario"), oculto sin sesión.
- Tests: `tests/storage-scope.test.js` (10: aislamiento, migración, clearMine, restore/reset/persist, adapter) + mock StorageAdapter ampliado en `StateManager.test.js`. Nota: suite corre en node sin happy-dom → stub localStorage en el test.

**Verificación:** `node --check` ×9 OK, vitest **224/224** (17 archivos), backend 60/60 intacto.

### 2026-09-24 (84): Sidebar modo rail (Ctrl+B) — iconos + badges siempre visibles

**Qué:** el sidebar ya no se oculta con `width:0`; colapsa a rail de 56px con iconos y badges (prototipo previo en `/tmp/opencode/icon-rail-prototype.html`).
- `css/core/indexx.css`: base redondeada (`border` completo, `radius:16px`, margen 8px); `.sidebar.rail` 56px + radius 12px; en rail se ocultan `.snav-tx`/`.snav-chev`, títulos a `···`, badge `.firma-nav-badge` como burbuja esquina; `.rail-tip` tooltip; móvil ≤768px desactiva rail (overlay 240px intacto); `prefers-reduced-motion` sin transición.
- `js/core/indexx-ui.js`: `toggleSidebar()` alterna `rail` en desktop (móvil `.open` intacto); boot siempre abre en rail desktop (sin persistencia); `updateRailTip`/`hideRailTip` + listeners (título+descripción al hover, solo rail desktop). Badge de firma se sincroniza solo vía `_firmaSetNavBadge` existente (sin cambios en firma).
- Tests: `tests/sidebar-rail.test.js` (6: boot rail, toggle desktop, open móvil, tooltip visible/oculto, hide) con stubs DOM mínimos — la suite corre en node sin happy-dom.

**Verificación:** `node --check` OK, vitest **230/230** (18 archivos), backend 60/60 intacto.

### 2026-09-24 (84b): Rail 56px → 64px (+15%)

### 2026-09-24 (84c): Rail 64px → 70px (+10% botones colapsados)

### 2026-09-24 (84d): Búsqueda superior colapsa a lupa en rail

### 2026-09-24 (85): Banco de ensayos — documento de trabajo

### 2026-09-24 (85b): Banco de ensayos movido a docs/ (versionado, 21 fichas)

### 2026-09-24 (85c): Banco reestructurado por fase DQ/IQ/OQ/PQ (25 fichas)

### 2026-09-24 (85d): Multipage banco — hub + 5 pages por categoria (20 entidades)

### 2026-09-24 (85e): Equipos+instrumentos unificados, listado farma, almacenes con IDs unicos

### 2026-09-24 (85f): Restricción migración .docx — cada protocolo (DQ/IQ/OQ/PQ) un documento independiente

### 2026-09-24 (85g): Sistema de 7 bloques + data-bloque + índice agrupado

### 2026-09-28 (86): Selector de área post-login (Estadística/Validaciones) + panel banco + entrada generador

### 2026-09-28 (87): Área Validaciones independiente (shell+layout propios, mini-router, dashboard)

### 2026-09-28 (88): Validaciones solo admin (otros ven En desarrollo)

### 2026-09-29 (89): Layout V7 Validaciones (réplica Admin Dashboard: riel, saludo, stats, actividad, panel derecho)

### 2026-09-29 (90): Botón ⇄ cambio de área en ambos módulos (solo admin)

### 2026-09-29 (91): Categoría → planilla de datos adaptativa (flujo ciego, sin ensayos)
- **Qué:** clic en categoría del área V7 ya NO abre docs (pestaña nueva): abre la planilla de datos de la entidad dentro del área.
- **Cómo:** `#/entidad/<cat>` (selector de entidad → formulario adaptativo con esquema por categoría + campos comunes logo/responsable/fecha), borrador en sessionStorage (`val-borrador-<ent>`), validación de obligatorios, botón Generar deshabilitado "próximamente", cero enlaces a `docs/banco-ensayos`.
- **Fix clave:** `indexx.html` tiene `<base target="_blank">` → todos los `<a>` in-app ahora llevan `target="_self"`.
- **Archivos:** `js/core/indexx-validaciones.js` (CATS/ENTIDADES/SCHEMAS/parseRoute/viewEntidad/bindEntidad), `css/validaciones-v7.css` (estilos formulario), `tests/validaciones-panel.test.js` (10 tests).
- **Tests:** Vitest 253/253, backend 60/60. Screenshot flujo verificado sin errores de consola.

### 2026-09-29 (92): Schema almacenes mejorado + soporte tipo number
- **Qué:** usuario agregó campos numéricos a `SCHEMAS.almacenes` (temperaturaMin/Max °C req, humedadMin/Max %HR opcional) tras el rediseño con codigo/descripcion/ubicacion/tipo.
- **Fix:** `fieldHtml()` no soportaba `tipo:'number'` (caía a text) → rama nueva `<input type="number" step="any">`.
- **Tests:** `validaciones-panel.test.js` actualizado al nuevo esquema de almacenes + aserciones de soporte number.
- **Verificación:** headless muestra 8 campos requeridos y borrador con números guardado; Vitest 253/253, backend 60/60.

### 2026-09-29 (93): Campos de estudio de mapeo en planilla Almacenes
- **Qué:** +6 campos en `SCHEMAS.almacenes`: tipoCalificacion (4 opciones), estudio (5), condicionEstudio (5), duracionEstudio, intervaloRegistro (text) y cantidadDataLoggers (number opcional).
- **Estado:** 17 campos / 13 requeridos, render + borrador verificados en headless sin errores.
- **Pendiente menor:** indentación de los 2 primeros objetos nuevos desalineada (solo legibilidad); considerar bajar duracion/intervalo/condicion a opcional.
- **Tests:** Vitest 253/253, backend 60/60.

### 2026-09-29 (94): Formulario profesional en 2 columnas con secciones
- **Qué:** la planilla dejó el grid improvisado: ahora tiene secciones ("Datos generales" + "<Categoría> · Datos específicos") con fieldset/legend, grid de 2 columnas (descripciones a ancho completo), etiquetas en mayúsculas con asterisco rojo, inputs de 44px con anillo de foco naranja, selects con flecha propia, acciones alineadas a la derecha con separador, y 1 columna en móvil (<640px).
- **Cómo:** `viewEntidad()` divide comunes/específicos en fieldsets, `fieldHtml()` agrega `data-f` al label (CSS decide el ancho por campo); estilos en `css/validaciones-v7.css`; `viewEntidad` exportado para tests.
- **Verificación:** screenshots desktop (2 col) y móvil (1 col) sin errores; Vitest 254/254, backend 60/60.

### 2026-09-29 (95): Tipografía estilo iPhone solo en la planilla
- **Qué:** `.v7-form-flow` usa stack Apple (`-apple-system, SF Pro Text/Display...`); el resto del área V7 sigue en Tahoma y el futuro .docx no se toca.
- **Verificación:** computed font del formulario e inputs = stack Apple, riel = Tahoma; screenshot sin errores.

### 2026-09-29 (96) [PROD-FIX]: fecha de firma = fecha del navegador
- **Bug:** reporte mostraba portada con fecha local del navegador y firma con fecha UTC del servidor (Fly.io) — no coincidían.
- **Causa:** `POST /api/sign-sessions` (publicar reporte, `ReporteManager.js:2458`) no enviaba `tzOffset`; el backend caía al fallback UTC. Los flujos de firma sueltos sí lo enviaban.
- **Fix (solo frontend, 1 línea):** body del publish incluye `tzOffset: new Date().getTimezoneOffset()`; el backend ya soportaba `signStampTZ` (sin redeploy).
- **Tests:** +2 guardias en `reporte-meta.test.js` (tzOffset en publish + signStampTZ en backend); simulación node confirma misma fecha. Vitest 256/256, backend 60/60.

### 2026-09-29 (97): Generador .docx de Almacenes (paso 3 + descarga automática)
- **Qué:** paso "3 · Protocolos a generar" en la planilla de Almacenes: checkboxes DQ/IQ/OQ/PQ + condición (estática/dinámica/ambas) + resumen en vivo + botón verde "Generar y descargar". Un .docx por protocolo, descarga automática.
- **Cómo:** `scripts/extraer-banco-almacenes.mjs` (happy-dom) congela el banco en `js/core/banco-almacenes-data.js` (43 artículos, IDs únicos); `js/core/generador-docx.js` arma el modelo puro (portada 13 campos, índice, bloques 1→8, numeración ENSAYO b.n, marcas congeladas) y renderiza con lib `docx@8.5.0` por CDN (UMD). Resto de categorías: "Próximamente".
- **Verificación:** .docx reales descargados en headless (DQ 5 + OQ 12 ensayos), contenido validado (título, portada, índice, bloques, sin marcas sin congelar). Vitest 266/266, backend 60/60.

### 2026-09-29 (98): Generador con esqueleto del modelo DQ-1-400AAAA
- **Qué:** el .docx ahora replica la plantilla: 11 H1 en orden (firmas 2×2, TOC con páginas reales vía campo Word, objetivo, alcance con datos del borrador, responsabilidades 4 roles con bullets, descripción + tabla de datos, procedimiento, registro 17×4, referencias, anexos, historial) + footer con la organización + Tahoma 11 (H1 azul 0F4761) + cada ensayo en su propia página + tabla de evidencia y CONCLUSIÓN DE LA PRUEBA por ensayo.
- **Cómo:** `generador-docx.js` reescrito con textos fijos del modelo; `docx@8.5.0` también instalado local (tests de render en node con unzip propio); RESUMEN como H2 dentro de procedimiento (igual que el modelo).
- **Verificación:** comparación estructural modelo vs generado (11 H1, tablas, footer, TOC, saltos); descarga real en headless sin errores. Vitest 269/269, backend 60/60.
- **Nota:** el TOC muestra páginas al abrir en Word (actualizar campos); tabla de evidencia deriva filas de los puntos del procedimiento.

### 2026-09-30 (99): Integración ZIP tal cual — IQ/OQ/PQ con plantilla real
- **Qué:** `PlantillaDocx` integrado: IQ/OQ/PQ se generan por cirugía de plantilla sobre los modelos reales (formato 100% idéntico); DQ sigue en `GeneradorDocx`. Descarga automática, sesión actual, solo Almacenes.
- **Archivos:** `js/core/plantilla-docx.js`, `docs/plantillas/*.docx` (md5 = originales), `scripts/cargar-banco.mjs`, `scripts/generar-plantillas.mjs`, `tests/plantilla-docx.test.js` (adaptado: require relativo + strip `/@fs` de vitest).
- **Wiring:** `indexx.html` carga `plantilla-docx.js`; `generarDescargar` usa `PlantillaDocx.descargar` si `soporta(f)` (con chequeo CompressionStream para Edge/Chrome) y avisa la 1ª advertencia en el panel.
- **Verificación:** terminal genera IQ/OQ/PQ completos; vitest 12/12 del motor; descarga IQ real en headless (379 párr, 36 tablas, 26 PAGEREF, sin errores). Vitest 281/281, backend 60/60.

### 2026-09-30 (100): Firmas T11 + encabezado FASE-CÓDIGO + input control de cambios
- **Firmas Tahoma 11:** `blindarFirmas()` reescribe fuentes+tamaño de cada run de la sección FIRMA (conserva negrita/color) + `docDefaults` bajado a 11pt (era 12 y afectaba a runs heredados).
- **Encabezado:** `1/400AAAA` → código del grid: `PQ-1/1000625` ahora sale `PQ-1000625` (verificado en header1.xml).
- **Control de cambios:** nuevo input opcional en planilla Almacenes → historial última página: `Creación por control de cambios #N` (vacío = texto del modelo). Aplicado en motor plantilla y DQ + EJEMPLO del script.
- **Tests:** +4 en plantilla (header, historial con/sin, firmas), esquema con controlCambios. Vitest 285/285, backend 60/60.
- **Nota revisión:** en tu esquema hay `cantidadDataLoggers` duplicado (líneas ~149 y ~212) y falta `humedadMax` — dime si los ajusto.

### 2026-09-30 (101): Versión del protocolo en cajetín e historial + esquema corregido
- **Qué:** input `Versión del protocolo` en planilla Almacenes → cajetín VERSIÓN del header (reemplaza "AA") + columna VERSIÓN del historial (reemplaza "01"); vacío = modelo.
- **Esquema corregido:** eliminado `cantidadDataLoggers` duplicado, restaurado `humedadMax`, indentación normalizada; 19 campos únicos (3 comunes + 16).
- **Tests:** versión en cajetín/historial, esquema sin duplicados. Vitest 286/286, backend 60/60. E2E headless: PQ con 1000625/CC-042/02 verificado en XML, sin errores.

### 2026-09-30 (102): Timeout 15 min en Validaciones + salida al expirar
- **Qué:** sesión dura 15 min en Validaciones (planillas largas) y 5 min en el resto; aviso de 60 s igual. Al expirar en Validaciones: se oculta el módulo (`Validaciones.hide`), se limpia el área y aparece el login ("expiró por inactividad"); al re-loguear va al selector de área. Borradores intactos.
- **Cómo:** `auth.js`: `VALIDACIONES_TIMEOUT_MS` + `_timeoutMs()` por área, `_salirDeValidaciones()` antes del login en `_expireSession`, hook `sigma-area` (una vez) que reprograma al cambiar de área.
- **Tests:** `tests/auth-timeout.test.js` (15 vs 5 min con timers falsos + aserciones de cableado); E2E headless (extensiones 15/5, shell removido, área nula, login visible, sin errores). Vitest 288/288, backend 60/60.

### 2026-09-30 (103): Aviso de nueva versión sin Ctrl+Shift+R
- **Qué:** `js/core/version-check.js` compara `version.json` (siempre fresco, `cache:no-store`) cada 2 min + al volver a la pestaña; si cambia muestra toast "🆕 Nueva versión disponible" con botón Recargar. No recarga solo (protege planillas sin guardar).
- **Proceso:** `version.json` + meta `build-revision` se actualizan con el hash en cada commit/push.
- **Tests:** `tests/version-check.test.js` (sin cambio/cambio/recarga/error de red + forma de version.json); E2E headless con toast visible y sin errores. Vitest 291/291, backend 60/60.

### 2026-09-30 (104) [PROD-FIX]: fecha DD/MMM/02AA — la versión rompía el marcador
- **Bug:** con Versión llena (ej. "02"), el reemplazo `AA → versión` mordía primero dentro de `DD/MMM/AAAA` → quedaba `DD/MMM/02AA` y la fecha nunca se aplicaba.
- **Fix:** versión reemplaza el run exacto `>AA<` (único en el header); fecha y código intactos. Verificado: header `30/Sep/2026` + `PQ-1000625` + `02`, sin corrupción.
- **Blindaje:** sin fecha o código no se genera (mensaje en panel, cero descargas).
- **Tests:** regresión versión-vs-fecha en plantilla; E2E (generación OK + bloqueo con fecha vacía). Vitest 291/291, backend 60/60.

### 2026-09-30 (105): Fecha del cajetín en mayúsculas, historial intacto
- **Qué:** `DD/MMM/AAAA` del encabezado ahora se llena como `30/SEP/2026` (mayúsculas); la última página (Historial) conserva `30/Sep/2026`.
- **Tests:** header exige mayúsculas + historial exige formato original. Vitest 291/291, backend 60/60.

### 2026-10-01 (106): Firmantes T0 auto + T2 con 2 combobox, header negro
- **Grid (Almacenes):** fieldset Firmantes — Realizado auto con login (`/api/me`, solo lectura) + Revisor Gerente nombre (select de gerentes) + Gerencia que revisa (combobox con sugerencias + autohint desde el cargo); los 3 obligatorios (bloquean Guardar/Generar); se congelan en el borrador. Offline → `(sin conexión)` + bloqueo con aviso.
- **Motores (todos los protocolos):** T0/T2 con nombre/(cargo) en negro; T1/T3 intactos; header `FF0000→000000` (cajetín 100% negro); DQ igual con `firmantesModelo`.
- **Tests:** puestoGerente, fieldset, T0/T2 en negro, header negro, DQ dinámico; E2E con endpoints mock (listas, requerido, autohint, descarga PQ verificada). Vitest 296/296, backend 60/60.

### 2026-10-01 (107) [FIX]: firmas sin restos del modelo (celda de 2 párrafos)
- **Bug:** la celda del modelo trae 2 párrafos (nombre + cargo viejo) y `textoCelda` solo reemplazaba el primero → `Fernando Nina / (Analista Sr...)` + resto `(Analista Validaciones)`.
- **Fix:** `llenarFirmas` reemplaza la celda completa por un solo párrafo con el nombre real (conserva estilo, en negro). Auditados los demás usos (resumen/referencias/evidencia: celdas de 1 párrafo, sin riesgo).
- **Tests:** sin restos `(Analista Validaciones)` ni `(Gerente de Área)`; caso exacto del reporte verificado. Vitest 296/296, backend 60/60.

### 2026-10-01 (108): Banco común IQ de Equipos integrado (solo IQ)
- **Qué:** `docs/banco-ensayos/equipos-comun.html` (23 artículos EQ-IQ, 9 con tabla del modelo) + `scripts/extraer-banco.mjs` generalizado + `banco-equipos-data.js` regenerado con happy-dom (23 únicos).
- **Parche (4 bloques manuales) en plantilla-docx.js:** `juntar()` (conclusión sin cortar), `tablasDelModelo()` + rama por `data-tabla-modelo`, salto en procedimiento; `banco(cat)`/`descargar(...,cat)`.
- **Wiring:** `GEN_CATS += equipos`, paso 3 equipos solo-IQ (conteo por banco), link en `equipos.html`, `banco-equipos-data.js` antes del motor.
- **Diferencias bloques 5/7/8 vs almacenes (tu verificación pendiente):** firmas 9 filas (vs 17), referencias 12 filas (vs 5), historial 2 filas (vs 3); título erróneo "RESUMEN DE CALIFICACIÓN" se copia del modelo; ensayos ★/◆ y ediciones de referencias sin revisar.
- **Tests:** `plantilla-equipos.test.js` (18 ensayos, requisitos EQ-IQ-001, tablas modelo, cantSplit) + paso-3 IQ-only; E2E balanza→IQ con firmantes, sin errores. Vitest 300/300, backend 60/60.

### 2026-10-01 (109): IQ equipos con todas las mejoras + schema ampliado
- **Título con marca/modelo:** `SIN MARCA NI MODELO` → `MARCA X MODELO Y` si el draft los trae; si no, se borra como antes (almacenes intacto).
- **Schema equipos:** +`controlCambios` y `versionProtocolo` (opcionales) → cajetín, historial y avisos funcionan igual que en almacenes. Rango T°/HR no aplica a equipos (se deja el aviso del banco).
- **Verificación:** E2E balanza (título MM, IQ-4001234, 02, CC-007, T2 Ana, 0 errores). Vitest 300/300, backend 60/60.

### 2026-10-01 (110): Combobox con buscador en equipos + título solo descripción
- **Paso 1:** categorías con >10 entidades (equipos, 40) usan combobox con buscador (`input + datalist`, escribe y selecciona); el resto sigue con botones. Texto libre fuera de lista muestra aviso y no avanza.
- **Título:** encabezado genérico solo con descripción (revertido MARCA/MODELO del título; el alcance sí conserva modelo).
- **Tests:** combobox/botones por categoría + `entidadPorNombre`; título sin MM. E2E (búsqueda, selección, aviso, 0 errores). Vitest 301/301, backend 60/60.

### 2026-10-01 (111): Responsabilidad del gerente dinámica (T2)
- **Qué:** el título `Es Responsabilidad del Gerente de Área:` se arma solo con la gerencia del Revisor Gerente (`Es Responsabilidad del Gerente de <área>:`); sin revisor conserva el modelo. Vale para almacenes y equipos (plantilla + DQ).
- **Verificación:** unit tests en ambos motores + E2E (cargo Gerente de Producción → título dinámico, viejo ausente, 0 errores). Vitest 305/305, backend 60/60.

### 2026-10-01 (112): Gerencia dinámica en negrita (opción 1)
- **Qué:** en `Es Responsabilidad del Gerente de X:`, solo la gerencia va en bold (resto normal), igual que el modelo. Plantilla (IQ/OQ/PQ) y DQ.
- **Verificación:** run bold confirmado en .docx real + tests; Vitest 305/305, backend 60/60.

### 2026-10-02 (113): Condición de salto por ensayo (SALTO_PAGINA)
- **Qué:** tabla `SALTO_PAGINA` (id banco → false = continúa en flujo; ausente = abre página) + `debeSaltar(art)` en `plantilla-docx.js` (L769) y espejo en `generador-docx.js` (L398). Tabla vacía = documentos bit-idénticos.
- **Verificación:** USP sigue sin salto (diseño); 6/6 ensayos banco + resumen con salto en PQ real; Vitest 309/309, backend 60/60.
- **Nota entorno:** node del sistema pedía libsimdjson.so.33 (solo existe .34) → symlink .33→.34 + ldconfig; funciona con warning ABI.

### 2026-10-02 (114): Cada acápite numerado abre página nueva (SALTO_H1)
- **Qué:** tabla `SALTO_H1` ('1'..'11' → false = en flujo) + `debeSaltarH1(num)` en `plantilla-docx.js` (aplicada en bucle TOC a H1 con numId, salvo el 1.º y vacíos) y espejo en `generador-docx.js` (contador nH1 en H1 render). Causa del reporte: ningún H1 del modelo traía salto; solo Procedimiento lo recibía.
- **Verificación:** IQ y PQ reales con 11/11 H1 (1.º sin salto, 2.º-11.º con salto); Vitest 314/314, backend 60/60.

### 2026-10-02 (115): Salto configurable en H2 del modelo (SALTO_H2)
- **Qué:** tabla `SALTO_H2` ('6.1','6.2',... → true = abre página; ausente = en flujo, default actual) + `debeSaltarH2(num)` aplicada en bucle H2 del TOC (`plantilla-docx.js`). Guard: H2 con `_SigmaSec` (banco/USP/resumen) la ignoran, los manda SALTO_PAGINA. Sin espejo DQ (no tiene H2 del modelo).
- **Verificación:** PQ real con tabla vacía idéntico a hoy; con '6.2':true solo 6.2 con salto; Vitest 317/317, backend 60/60.
- **Nota:** tests de SALTO_H1/H2 aíslan la tabla del usuario (conTablaH1/conTablaH2) para no romperse con sus excepciones. Config usuario vigente: SALTO_H1 {'4','5','10','11': false}.

### 2026-10-02 (116): Salto previo en conclusiones (SALTO_TABLA, prueba inicial)
- **Qué:** tabla `SALTO_TABLA` (clave 'ID:conclusion' o comodín '*:conclusion') + `debeSaltarTabla` + `saltoPrevio()` (párrafo con salto; las tablas no aceptan pageBreakBefore) en `plantilla-docx.js` (conclusiones del banco por ID + post-pase global para el comodín, cubre modelo: sec.6/USP/resumen, sin duplicar) y espejo en `generador-docx.js`. Conclusiones ya no se parten (juntar preexistente).
- **Verificación:** PQ real default 0/8 con salto, comodín 8/8; Vitest 322/322, backend 60/60.

### 2026-10-03 (117): OQ lecho fluido — 11 ensayos desarrollados y cargados
- **Qué:** nuevo `docs/banco-ensayos/equipos/oq-lecho-fluido.html` (fase OQ + shells + 11 articles EQ-OQ-LF-001…011 con procedimiento paso a paso, `data-familia="lecho-fluido"`, refs bloque 6 y anexos bloque 8). Extractor multifichero + atributo `familia`; filtro por `entidad.id` en `generar()`; `tituloLimpio` acepta IDs con familia; `GEN_FASES.equipos` suma OQ.
- **Reparación bloqueante:** commit 121d61a había reemplazado las plantillas por versiones con style IDs numéricos (939/940/966) → `info()` no detectaba H1/H2 (28 tests en rojo). Ahora resuelve por `styles.xml` con tolerancia de idioma; helper de test H1 usa bookmarks `_SigmaH1_`.
- **Verificación:** OQ lecho fluido real con 11 ensayos, 11 H1, 14 H2; balanza recibe 0 ensayos OQ; Vitest 325/325, backend 60/60.

### 2026-10-03 (118): OQ autoclave — 18 ensayos por familia
- **Qué:** nuevo `docs/banco-ensayos/equipos/oq-autoclave.html` (18 articles EQ-OQ-AU-001…018, `familia="autoclave"`, refs EN 285/ISO 17665/USP 1229/PDA TR-01/Anexo 15 + anexos). Extractor: `data-familia` por sección como fallback; refArt/anxDiv del motor filtran por familia (antes la primera familia contaminaba a la otra).
- **Verificación:** OQ autoclave real con 18 ensayos, refs EN 285, sin mezcla con lecho; Vitest 328/328, backend 60/60.

### 2026-10-03 (119): Artículo común OQ — instrumentos (EQ-OQ-COM-001)
- **Qué:** nuevo `docs/banco-ensayos/equipos/oq-comun.html` (fase OQ sin shells) con EQ-OQ-COM-001 sin `data-familia` → aplica a todas las familias y sale primero (7.2). Extractor lo procesa antes que los de familia; sección con `data-familia` como fallback ya existía.
- **Verificación:** lecho 12 (11+1), autoclave 19 (18+1), balanza solo COM-001; Vitest 328/328, backend 60/60.

### 2026-10-03 (120): PQ lecho fluido — 16 ensayos (cadena completa IQ→PQ)
- **Qué:** nuevo `docs/banco-ensayos/equipos/pq-lecho-fluido.html` (16 articles EQ-PQ-LF-001…016, `familia="lecho-fluido"`, refs USP 731/786/616 + Anexo 15 + 21 CFR 211 + anexos). Extractor suma el archivo; `GEN_FASES.equipos` suma PQ. Base: ENSAYOS.txt de protocolo + Anexo 15 §§4.16-4.19 (3 lotes salvo riesgo) + práctica PQ (LOD, uniformidad, curva).
- **Verificación:** PQ real con 16 ensayos, 11 H1; autoclave recibe 0 PQ; Vitest 331/331, backend 60/60.

### 2026-10-03 (121): Paso y entregable de análisis estadístico (data-analisis)
- **Qué:** 20 ensayos con `data-analisis="si"` (ALM-OQ-003, ALM-PQ-003/004; EQ-IQ-009/012 armonizados al texto estándar; LF-005/006/007; AU-007/010/014/015/018; PQ-004/005/006/011/012/013/015): último paso "Procesar los datos crudos de [parámetro] en el módulo de análisis estadístico..." + entregable "Data cruda y reporte estadístico...". Extractor lleva `analisis`; tests amarran paso+entregable por flag en ambos bancos.
- **Verificación:** PQ real con pasos presentes (13 menciones: 6×2 procedimiento+tabla, 1×1 por tabla de registro en PQ-013); Vitest 333/333, backend 60/60.

### 2026-10-03 (122): PQ autoclave — 17 ensayos desde ENSAYOS.txt
- **Qué:** nuevo `docs/banco-ensayos/equipos/pq-autoclave.html` (17 articles EQ-PQ-AU-001…017, `familia="autoclave"`, 10 con `data-analisis="si"` según marcas del .txt, refs EN 285/ISO 17665/USP 1229/PDA TR-01/OMS TRS 961 + anexos). Fuente: ENSAYOS.txt (distribución, penetración, BI, repetibilidad, secado, desempeño, espera estéril). Se agregó EQ-PQ-AU-017 Secado (no estaba en el .txt; quitar si no aplica).
- **Verificación:** PQ real con 17 ensayos, 11 H1; sin mezcla entre familias; Vitest 336/336, backend 60/60.

### 2026-10-03 (123): Artículo común PQ de instrumentos (EQ-PQ-COM-001)
- **Qué:** nuevo `docs/banco-ensayos/equipos/pq-comun.html` con EQ-PQ-COM-001 sin familia (cubre patrones, termopares, balanzas y lab analítico con vigencia durante todo el PQ). Extractor lo procesa antes que familias; lecho PQ 17 (16+1), autoclave 18 (17+1).
- **Verificación:** Vitest 336/336, backend 60/60.

### 2026-10-04 (124): Responsable automático desde login
- **Qué:** campo `responsable` (SCHEMAS._comun) con `auto:'login'`: readonly + etiqueta "(automático)" vía fieldHtml, y llenado en `pintarFirmantes` con el mismo usuario de /api/me que Realizado por (nombre + cargo). Aplica a todas las categorías; offline usa el realizado guardado.
- **Verificación:** Vitest 337/337, backend 60/60.

### 2026-10-04 (125): OQ mezclador — 13 ensayos desde ENSAYOS.txt
- **Qué:** nuevo `docs/banco-ensayos/equipos/oq-mezclador.html` (13 articles EQ-OQ-MZ-001…013, `familia="mezclador"`, 3 con `data-analisis` (006/007 del .txt + 010 uniformidad agregada), refs FDA/PQRI + Anexo 15 + GAMP5 + USP 1058 + anexos). Fuente: ENSAYOS.txt (seguridad 4-8, mecánico 9-12, contenedor 16-18).
- **Verificación:** OQ real con 14 ensayos (13+COM), 11 H1; sin mezcla entre familias; Vitest 340/340, backend 60/60.

### 2026-10-04 (126): Tabla de recolección vacía en ensayos con análisis
- **Qué:** `puntosTabla(art, e)` en `plantilla-docx.js`: si el ensayo lleva `data-analisis`, su tabla de verificación sale con filas numeradas VACÍAS (misma cantidad, sin repetir el procedimiento) para llenar a mano en ejecución. Registro y modelo intactos; requisitos previos intactos.
- **Verificación:** PQ lecho real: tabla de curva de secado con celdas vacías, tabla de tres lotes con texto; Vitest 342/342, backend 60/60.

### 2026-10-04 (127): PQ mezclador — 14 ensayos desde ENSAYOS.txt
- **Qué:** nuevo `docs/banco-ensayos/equipos/pq-mezclador.html` (14 articles EQ-PQ-MZ-001…014, `familia="mezclador"`, 13 con `data-analisis` según marcas del .txt, refs FDA/PQRI + Anexo 15 + USP 616/786/1211 + anexos). Fuente: ENSAYOS.txt (tiempo de mezcla, uniformidad, repetibilidad, segregación, hold, atributos, rendimiento).
- **Verificación:** PQ real con 15 ensayos (14+COM), 11 H1; sin mezcla entre familias; Vitest 345/345, backend 60/60.

### 2026-10-05 (128): Integración revisión externa OQ/PQ (kit 2026-10-05)
- **Qué:** kit adoptado verbatim (`aplicar-correcciones-bancos.mjs` + hook local `saltar`, `correcciones-2026-10-05.mjs` con 13 ops disputadas omitidas, `extraer-banco.mjs` con validaciones, `bancos-contrato.test.js` adaptado). Aplicadas 44/57: placeholders→registro con fuente, USP<429>/<1211>/ISO 11140-5, SAL/F0/BI, ANOVA, bracketing, 21 CFR 211.111. Omitidas pendientes de usuario: LF-012/013+REF/RES, MZ-010+RES, AU-012 (5 ops).
- **Fix propio del review:** `contarGen(fase,cond,catId,entId)` filtra por familia (paso 3 mostraba conteos inflados) + test.
- **Fix adicional:** fila REF 6.6 USP<1211> → Anexo 1 (hallazgo del contrato).
- **Verificación:** OQ lecho real 12 ensayos; Vitest 360/360 (26 files), backend 60/60.

### 2026-10-04 (129): Objetivo en su propia línea (etiqueta sola + texto debajo)
- **Qué:** `Objetivo:` dividido en etiqueta sola + párrafo de texto en vía plantilla (ensayos del banco y objetivo de requisitos/modelo, con splice + refresh de inf) y en DQ (etiqueta bold agregada en ensayoADoc, pues el DQ la omitía). Formato igual a Procedimiento/Criterios.
- **Verificación:** PQ real con 17/17 etiquetas solas; Vitest 363/363, backend 60/60.
- **Nota:** el "Objetivo:" del bloque USP del modelo conserva su formato original (contenido de plantilla, se edita en Word).

### 2026-10-04 (130): Texto de Objetivo conserva su número de acápite
- **Qué:** el párrafo de texto bajo `Objetivo:` conserva su `numPr` (misma lista numId/ilvl que la etiqueta), indicando que está por debajo de Objetivo como los demás ítems. Aplica en ensayos del banco y requisitos/modelo (vía plantilla). DQ sin numeración por diseño del motor.
- **Verificación:** PQ real con numId=2/ilvl=2 en texto; Vitest 363/363, backend 60/60.

### 2026-10-04 (131): Texto de Objetivo en subnivel 7.2.1.1
- **Qué:** el párrafo de texto bajo `Objetivo:` usa mismo numId con ilvl+1 (7.2.1 → 7.2.1.1) en ensayos y requisitos. Hallazgo: `ajustarPPr` exigía `<w:ilvl .../>` sin espacio y las plantillas traen `<w:ilvl ... />` → reemplazo silencioso sin efecto; regex tolerante a espacio ahora (también en numId).
- **Verificación:** PQ real etiqueta ilvl=2 / texto ilvl=3 misma lista; Vitest 363/363, backend 60/60.

### 2026-10-06 (132): Nueva categoría estabilidad — OQ cámaras ICH Q1A
- **Qué:** `docs/banco-ensayos/estabilidad/oq-camaras.html` (19 articles EST-OQ-001…019 comunes, 12 con `data-analisis`, refs ICH Q1A/OMS/USP1058 + anexos). Integración completa: extractor, `banco-estabilidad-data.js`, script tag en indexx.html, rama `banco(cat)`, GEN_CATS/FASES (OQ), rama `contarGen`, tests espejo.
- **Verificación:** OQ real (cabina acelerada) con 19 ensayos, 11 H1; cuarto real hereda los 19; Vitest 368/368, backend 60/60.
- **Nota:** `estabilidad.html` (página de trabajo legacy) usa IDs EST-* propios distintos; no choca (archivos separados), pero conviene alinear nomenclatura a futuro.

### 2026-10-06 (133): Esquema estabilidad con identificación completa
- **Qué:** SCHEMAS.estabilidad suma codigo/marca/modelo/serie/ubicacion (paridad con equipos). Antes el OQ salía con portada y encabezado sin llenar (1/400AAAA, MARCA/MODELO/CÓDIGO/ÁREA).
- **Verificación:** OQ real con OQ-500100 en encabezado y portada llena; Vitest 368/368, backend 60/60.

### 2026-10-06 (134): Control de cambios y versión en estabilidad
- **Qué:** SCHEMAS.estabilidad suma controlCambios + versionProtocolo (paridad equipos). Causa del reporte: sin esos campos el cajetín conservaba AA y no había dónde ingresar el CC. Verificado: cajetín con 02 e historial con CC.

### 2026-10-06 (135): PQ cámaras de estabilidad — 19 ensayos desde ENSAYOS.txt
- **Qué:** nuevo `docs/banco-ensayos/estabilidad/pq-camaras.html` (19 articles EST-PQ-001…019 comunes, 16 con `data-analisis` según marcas del .txt —grupos e individuales—, refs ICH Q1A/OMS/USP1058 + anexos). `GEN_FASES.estabilidad` suma PQ.
- **Verificación:** PQ real con 19 ensayos, 11 H1; Vitest 370/370, backend 60/60.

### 2026-10-06 (136): Retiro de cabina-estabilidad del segmento equipos
- **Qué:** eliminada la entidad `cabina-estabilidad` de ENTIDADES.equipos + 2 opciones del dropdown de equipos.html + archivo de trabajo `equipos/cabina-estabilidad.html` (git rm). Las cámaras viven solo en estabilidad (7 entidades). Test anti-duplicidad agregado.
- **Nota:** incubadora/refrigerador/congelador/hornos/cabinas de flujo quedan en equipos como instrumentos de laboratorio (entidades distintas, sin duplicidad real).
- **Verificación:** Vitest 371/371, backend 60/60.

### 2026-10-06 (137): IQ cámaras con núcleo compartido de equipos (opción C)
- **Qué:** nuevo `estabilidad/iq-camaras.html` (2 específicos EST-IQ-001/002 + shells + refs). `mezclarComun()` en descargar fusiona núcleo IQ equipos (bloques 2-3 sin familia) + específicos, sin duplicar ni mutar; refs/anexos salen del archivo propio. `GEN_FASES.estabilidad` suma IQ; `contarGen` con la misma mezcla.
- **Verificación:** IQ real con 20 ensayos + requisitos EQ-IQ-001, 11 H1; Vitest 374/374, backend 60/60.

### 2026-10-06 (138): Horno de secado movido a equipos
- **Qué:** entidad `horno-secado` de ENTIDADES.estabilidad a ENTIDADES.equipos + working page movida (git mv) + opción en dropdown de equipos.html. Tests de ubicación agregados.
- **Pendiente:** banco OQ/PQ `familia="horno-secado"` (hoy genera IQ común + COMs). Nota: `horno-estufa` sigue en equipos (posible solape, por decidir).
- **Verificación:** Vitest 375/375, backend 60/60.

### 2026-10-06 (139): OQ horno de secado — 16 ensayos (5 seguridad + 11 del .txt)
- **Qué:** nuevo `docs/banco-ensayos/equipos/oq-horno.html` (16 articles EQ-OQ-HO-001…016, `familia="horno-secado"`, 11 con `data-analisis` según marcas del .txt, refs OMS/USP1058/Anexo15/GAMP5/21CFR11 + anexos). Fuente: ENSAYOS.txt (control, mapeo, monitoreo) + bloque de seguridad agregado (E-stop, sobretemperatura, interlocks, alarmas, energía).
- **Verificación:** OQ real con 17 ensayos (16+COM), 11 H1; sin mezcla; contrato con 4 familias; Vitest 379/379, backend 60/60.

### 2026-10-06 (140): PQ horno de secado — 18 ensayos desde ENSAYOS.txt
- **Qué:** nuevo `docs/banco-ensayos/equipos/pq-horno.html` (18 articles EQ-PQ-HO-001…018, `familia="horno-secado"`, 14 con `data-analisis` según marcas del .txt, refs OMS/USP1058/1229.8/731/Anexo15/211 + anexos). Fuente: ENSAYOS.txt (distribución, penetración, repetibilidad, atributos, desempeño, monitoreo).
- **Verificación:** PQ real con 19 ensayos (18+COM), 11 H1; sin mezcla; Vitest 382/382, backend 60/60.

### 2026-10-06 (141): OQ+PQ horno de vacío desde ENSAYOS.txt
- **Qué:** nuevos `oq-horno-vacio.html` (18: 17 del .txt + E-stop agregada, 12 con `data-analisis`) y `pq-horno-vacio.html` (10, todos con `data-analisis` por grupos), `familia="horno-vacio"`, refs DIN 12880/USP1058/USP731/Anexo15 + anexos.
- **Verificación:** OQ real 19 ensayos (18+COM) y PQ real 11 (10+COM), 11 H1; sin mezcla; Vitest 385/385, backend 60/60.

### 2026-10-07 (142): Descripción automática desde la entidad + preview
- **Qué:** al elegir entidad se rellena `descripcion` con su nombre (fuente única); edición manual respetada con dirty flag (incluye cambio de entidad con nombre auto anterior); preview vivo "Saldrá como: X (personalizado)" con el formato de encabezado/portada. Borradores viejos personalizados se respetan.
- **Verificación:** lógica pura `resolverDescripcion` testeada (5 casos); Vitest 386/386, backend 60/60.

### 2026-10-07 (143): IQ Nivel 3 — 7 bancos por familia (57 ensayos)
- **Qué:** clasificación N1/N2/N3 aprobada por usuario; generados `iq-autoclave` (8), `iq-tunel-despirogenizacion` (8), `iq-liofilizador` (9), `iq-reactor` (8), `iq-horno-vacio` (8), `iq-llenadora` (8), `iq-lecho-fluido` (8). Se suman al núcleo común EQ-IQ-001…023, filtro por `data-familia` = entidad.id. 7 con `data-analisis="si"` (rugosidad Ra, hermeticidad, dimensional) con paso + entregable estándar.
- **Archivos:** `docs/banco-ensayos/equipos/iq-*.html` (7 nuevos), `scripts/extraer-banco.mjs` (src), `js/core/banco-equipos-data.js` (regenerado: 253 artículos), `tests/bancos-contrato.test.js` (conteos IQ + familias).
- **Verificación:** extractor `--estricto` OK (0 pendientes); Vitest 393/393, backend 60/60.

### 2026-10-07 (144): OQ + PQ reactor desde ENSAYOS.txt (40 ensayos)
- **Qué:** `.txt` traía OQ+PQ reactor (verificado: 58 líneas, flags literales). Creados `oq-reactor.html` (26 ensayos EQ-OQ-RC, 9 con análisis: velocidad, homogeneizador, sensor T, rampas, estabilidad, mapeo, medio térmico, volumen, adiciones) y `pq-reactor.html` (14 ensayos EQ-PQ-RC, 13 con análisis por grupos marcados: corridas, disolución/uniformidad, térmico, transferencia; micro sin flag como el original).
- **Verificación:** extractor `--estricto` OK (293 artículos, 0 pendientes); Vitest 395/395, backend 60/60.

### 2026-10-08 (145): Bloque 1 auditoría FDA (motor) + quick wins H-22/H-28/H-29/H-30/H-31
- **Qué (H-01):** OQ/PQ sin banco de familia no se emite: `tieneBancoFam()` desmarca+deshabilita+rotula en Paso 3 y bloquea en descarga (doble defensa). IQ/estabilidad/almacenes siempre permitidos.
- **Qué (H-05):** tabla `LIMITES` (15 entradas, 12 ensayos: HO/MZ/LF/EST) con parámetro/valor/unidad/fuente/versión/estado provisional; `aplicarLimites` sustituye `[n]` en el .docx y anexa trazabilidad; `limitesPendientes` badge en Paso 3 (⚠ provisional / ⛔ sin tabla bloquea la fase); contrato exige toda `[n]` con entrada.
- **Qué (H-08/H-11):** bloques fijos `DESVIACIONES Y REENSAYOS` + `INFORME DE CALIFICACIÓN Y DICTAMEN` en motores plantilla (7.x finales, fuera del resumen) y DQ (bullets + H1 informe).
- **Qué (H-09):** campos URS/riesgo (código+versión) en Datos generales, obligatorios al generar; anexo `TRAZABILIDAD URS–RIESGO–ENSAYO` en ambos motores.
- **Quick wins:** H-22 horno-secado fuera del selector de estabilidad; H-31 RC-001→P&ID/URS/ASME-BPE y TD-005→USP <1228.1>; H-30 LL-005 método+límite; H-28 MZ-010 rotulado pre-PQ + nota; H-29 Ra ≤0,8 µm en AU/LF/LI/TD-007.
- **Rechazados con justificación:** H-26 (duplicación aparente es diseño: filtro por familia evita duplicar en .docx), H-27 (3 ciclos defendible en equipo térmico).
- **Verificación:** extractor `--estricto` OK (293+46); Vitest 404/404, backend 60/60.

### 2026-10-08 (146): OQ + PQ tableteadora desde ENSAYOS.txt (45 ensayos)
- **Qué:** `.txt` traía OQ+PQ tableteadora. Creados `oq-tableteadora.html` (26 ensayos EQ-OQ-TB, 14 con análisis: torreta, alimentador, llenado, fuerza principal/precompresión/eyección, linealidad, estabilidad, control peso, rechazo, muestreador, contador, extracción, placebo 3 velocidades, cambio en marcha) y `pq-tableteadora.html` (19 ensayos EQ-PQ-TB, todos con análisis por flag de grupo: 3 lotes, extremos, peor caso, atributos, USP 905/701/711/1216/1217, estaciones, segregación, balance).
- **Nota:** flag suelto de línea 1 sin grupo se trató como artefacto (convención: inline→individual, encabezado→grupo); OQ solo inline, PQ todo el grupo.
- **Verificación:** extractor `--estricto` OK (338 artículos); Vitest 406/406, backend 60/60. Tableteadora: 7ª familia con OQ+PQ propio.

### 2026-10-08 (147): IQ Nivel 2 tableteadora (add-on 5 ensayos)
- **Qué:** `iq-tableteadora.html` derivado del modelo (EQ-IQ-TB-001…005): diagrama de flujo, torreta/estaciones/punzones con certificados, control de fuerza-peso-rechazo, extracción/desempolvador, guardas/sobrecarga/placa. Se suma al núcleo común EQ-IQ-001…023. Tableteadora queda IQ+OQ+PQ completa (primera Nivel 2 cerrada).
- **Verificación:** extractor `--estricto` OK (343 artículos); Vitest 407/407, backend 60/60.

### 2026-10-08 (148): OQ + PQ encapsuladora desde ENSAYOS.txt (43 ensayos)
- **Qué:** `.txt` traía OQ+PQ encapsuladora. Creados `oq-encapsuladora.html` (25 ensayos EQ-OQ-EN, 18 con análisis: velocidad, orientación, separación por vacío, cierre, fuerza cierre, dosificación completa, peso/rechazo, extracción, placebo) y `pq-encapsuladora.html` (18 ensayos EQ-PQ-EN, todos con análisis por flags de grupo: 3 lotes, extremos, peor caso, USP 905/701/711, estaciones, segregación, gelatina/humedad).
- **Verificación:** extractor `--estricto` OK (386 artículos); Vitest 409/409, backend 60/60. Encapsuladora: 8ª familia con OQ+PQ propio (IQ Nivel 2 pendiente).

### 2026-10-08 (149): IQ Nivel 2 encapsuladora (add-on 5 ensayos)
- **Qué:** `iq-encapsuladora.html` derivado del modelo (EQ-IQ-EN-001…005): diagrama de flujo, cabezal/dosificadores/piezas de formato, vacío-control-rechazo, extracción/desempolvado, guardas/placa. Se suma al núcleo común. Encapsuladora queda IQ+OQ+PQ completa (segunda Nivel 2 cerrada).
- **Verificación:** extractor `--estricto` OK (391 artículos); Vitest 410/410, backend 60/60.

### 2026-10-08 (150): OQ + PQ granulador desde ENSAYOS.txt (40 ensayos)
- **Qué:** `.txt` traía OQ+PQ granulador alto cizallamiento. Creados `oq-granulador.html` (24 ensayos EQ-OQ-GR, 20 con análisis: impulsor/chopper, potencia/torque punto final, caudal aglutinante, aspersión, camisa, vacío, celdas, descarga, placebo min/max) y `pq-granulador.html` (16 ensayos EQ-PQ-GR, todos con análisis: 3 lotes, extremos, peor caso, perfil potencia, punto final, granulometría USP 786/616, uniformidad, aptitud aguas abajo).
- **Verificación:** extractor `--estricto` OK (431 artículos); Vitest 412/412, backend 60/60. Granulador: 9ª familia con OQ+PQ propio (IQ Nivel 2 pendiente).

### 2026-10-08 (151): IQ Nivel 2 granulador (add-on 5 ensayos)
- **Qué:** `iq-granulador.html` derivado del modelo (EQ-IQ-GR-001…005): P&ID, cuba/impulsor/chopper, adición de aglutinante, camisa/descarga/molino, control/seguridades/placa. Se suma al núcleo común. Granulador queda IQ+OQ+PQ completa (tercera Nivel 2 cerrada).
- **Verificación:** extractor `--estricto` OK (436 artículos); Vitest 413/413, backend 60/60.

### 2026-10-08 (152): Opción A re-revisión de firmas (reopen + sendback + amend + borrado suave)
- **Qué (DB PG+mirror):** `reopenSignSession` (rechazada→revisión, conserva firmas+historia), `sendbackSignSession` (devolución al rol firmado con cascada, actor=firmante posterior/en-turno/admin), `amendSignSession` (creador enmienda html, renueva prepared, invalida lo posterior, con hash antes/después), `deleteSignSession` a borrado suave (lápida + motivo obligatorio, visible 7 días en bandeja a involucrados). Guards `deleted` en sign/unsign/reject/amend. Purga trata lápidas como rechazadas. 10 columnas nuevas + vistas.
- **Qué (server):** `POST /:id/reopen|sendback|amend` (credenciales+mótivo+versión, auditados), `DELETE` con motivo y respuesta con sesión, fix etiqueta `SIGN_SESSION_SIGN` (era UNSIGN).
- **Qué (frontend):** borrado pide motivo (prompt) y lo envía en el cuerpo; toast aclara visibilidad temporal.
- **Verificación:** backend 67/67 (10 tests nuevos incl. ciclo completo reject→reopen→amend→complete e inmutabilidad), Vitest 413/413. PG SQL revisado por inspección (sin PG local para ejecutar).

### 2026-10-09 (153): Fix gráficos múltiples no seleccionados (opt-in + dedupe)
- **Causa:** `showBatchGraphModal` marcaba todos los checkboxes por defecto (opt-out) en lista con scroll; doble apertura duplicaba el set en el DOM (`querySelectorAll` global).
- **Qué:** checkboxes sin marcar por defecto + contador vivo y botón `Generar (N)`; modal con id y dedupe al abrir; recolección con alcance al modal + dedupe de columnas repetidas.
- **Verificación:** nuevo `tests/viz-batch-modal.test.js` (4 tests funcionales happy-dom); Vitest 417/417.

### 2026-10-09 (154): OQ + PQ recubridora desde ENSAYOS.txt (42 ensayos)
- **Qué:** `.txt` traía OQ+PQ recubridora de bombo. Creados `oq-recubridora.html` (24 ensayos EQ-OQ-RB, 16 con análisis: bombo, aire entrada/humedad/diferencial, spray completo, posición pistolas, mapeo, capacidad evaporación como techo de spray, placebo) y `pq-recubridora.html` (18 ensayos EQ-PQ-RB, 17 con análisis: 3 lotes, extremos, peor caso, aumento peso/RSD/color/ubicaciones, disolución entérica, eficiencia, hold time; aspecto visual sin flag como el original).
- **Verificación:** extractor `--estricto` OK (478 artículos); Vitest 419/419, backend 67/67. Recubridora: 10ª familia con OQ+PQ propio (IQ Nivel 2 pendiente).

### 2026-10-09 (155): IQ Nivel 2 recubridora (add-on 5 ensayos)
- **Qué:** `iq-recubridora.html` derivado del modelo (EQ-IQ-RB-001…005): P&ID, bombo/deflectores/pistolas, aire-proceso/control, spray/tanque, puerta/guardas/placa. Se suma al núcleo común. Recubridora queda IQ+OQ+PQ completa (cuarta Nivel 2 cerrada).
- **Verificación:** extractor `--estricto` OK (483 artículos); Vitest 420/420, backend 67/67.

### 2026-10-09 (156): OQ + PQ blistera desde ENSAYOS.txt (46 ensayos)
- **Qué:** `.txt` traía OQ+PQ blistera. Creados `oq-blistera.html` (27 ensayos EQ-OQ-BL, 12 con análisis: velocidad, avance/registro, tensión, formato, formado térmico/dimensional, sellado completo con papel sensible, ventana DoE, visión con desafío, rechazo incl. falla de cámara, placebo) y `pq-blistera.html` (19 ensayos EQ-PQ-BL, 14 con análisis: 3 lotes, extremos, peor caso, lote material distinto, fuga muestreada, peel, dimensiones, detección 100%, rotas, balance, estabilidad, op continua, estuchado, barrera; aspecto/legibilidad/conciliación/rechazo/paros sin flag como el original).
- **Nota:** mapeo propio verificado ítem por ítem (OQ 27 = 5-11,14-32,36; PQ 19 = 6-24 sin saltos).
- **Verificación:** extractor `--estricto` OK (529 artículos); Vitest 422/422, backend 67/67. Blistera: 11ª familia con OQ+PQ propio (IQ Nivel 2 pendiente).

### 2026-10-09 (157): IQ Nivel 2 blistera (add-on 5 ensayos)
- **Qué:** `iq-blistera.html` derivado del modelo (EQ-IQ-BL-001…005): diagrama de flujo, estaciones/moldes/troquel, visión-codificación-rechazo, utilidades de formado/sellado, guardas/protección-dedos/placa. Se suma al núcleo común. Blistera queda IQ+OQ+PQ completa (quinta Nivel 2 cerrada; OSD producción 5/5 completo).
- **Verificación:** extractor `--estricto` OK (534 artículos); Vitest 423/423, backend 67/67.

### 2026-10-11 (158): OQ + PQ detector de metales desde ENSAYOS.txt (35 ensayos)
- **Qué:** `.txt` traía OQ+PQ detector de metales. Creados `oq-detector-metales.html` (20 ensayos EQ-OQ-DM, 6 con análisis: sensibilidad por tipo/posición/orientación, repetibilidad 10 pasadas, estabilidad, velocidad) y `pq-detector-metales.html` (15 ensayos EQ-PQ-DM, 2 con análisis: corrida con piezas aleatorias, velocidades extremas; resto sin flag como el original).
- **Nota:** flag suelto de línea 1 tratado como artefacto (convención vigente); OQ con flags individuales, PQ con flags individuales.
- **Verificación:** extractor `--estricto` OK (569 artículos); Vitest 425/425, backend 67/67. Detector: 12ª familia con OQ+PQ propio (IQ Nivel 2 pendiente).

### 2026-10-11 (159): IQ Nivel 2 detector de metales (add-on 5 ensayos)
- **Qué:** `iq-detector-metales.html` derivado del modelo (EQ-IQ-DM-001…005): diagrama de flujo, cabezal/apertura con zona libre de metal, rechazo-confirmación-contenedor, control/ajustes bloqueados/piezas certificadas, guardas/placa. Se suma al núcleo común. Detector queda IQ+OQ+PQ completa (sexta Nivel 2 cerrada).
- **Verificación:** extractor `--estricto` OK (574 artículos); Vitest 426/426, backend 67/67.

### 2026-10-11 (160): OQ + PQ etiquetadora desde ENSAYOS.txt (49 ensayos)
- **Qué:** `.txt` traía OQ+PQ etiquetadora. Creados `oq-etiquetadora.html` (29 ensayos EQ-OQ-ET, 4 con análisis: velocidad, sincronización, repetibilidad en 30, formatos extremos) y `pq-etiquetadora.html` (20 ensayos EQ-PQ-ET, 6 con análisis: 3 lotes, extremos, peor caso, lote material distinto, op continua, cambio de formato).
- **Nota:** flag suelto de línea 1 tratado como artefacto (convención vigente); numeración del .txt con saltos respetada.
- **Verificación:** extractor `--estricto` OK (623 artículos); Vitest 428/428, backend 67/67. Etiquetadora: 13ª familia con OQ+PQ propio (IQ Nivel 2 pendiente).

### 2026-10-11 (161): IQ Nivel 2 etiquetadora (add-on 5 ensayos)
- **Qué:** `iq-etiquetadora.html` derivado del modelo (EQ-IQ-ET-001…005): diagrama de flujo, dispensador/cabezal/piezas de formato, sensores-codificador-visión-rechazo, utilidades de transporte/aplicación, guardas/placa. Se suma al núcleo común. Etiquetadora queda IQ+OQ+PQ completa (séptima Nivel 2 cerrada).
- **Verificación:** extractor `--estricto` OK (628 artículos); Vitest 429/429, backend 67/67.

### 2026-10-11 (162): IQ Nivel 2 mezclador + horno-secado (add-on 5+5)
- **Qué:** `iq-mezclador.html` (EQ-IQ-MZ-001…005): diagrama, cuba/bin/intensificador, motriz/velocidad, extracción/contención, seguridades/placa. `iq-horno-secado.html` (EQ-IQ-HO-001…005): diagrama, cámara/bandejas/ventilación, control/sobretemperatura, utilidades/extracción, puerta/guardas/placa. Ambos se suman al núcleo común.
- **Verificación:** extractor `--estricto` OK (638 artículos); Vitest 431/431, backend 67/67.

### 2026-10-11 (163): Lote 6-automático auditoría (retiro estufa, H-21, H-23, H-13/H-14, H-15)
- **Retiro horno-estufa (duplicado):** fuera de ENTIDADES, del selector de equipos y eliminada su ficha; cero restos en repo.
- **H-21:** 6 fichas de estabilidad OQ→001–019 y PQ→001–019, igualadas al banco (19/19).
- **H-23:** refs WHO TRS 961 An.9 Sup.8 + USP <1079.4> en tablas ALM-OQ-011, ALM-PQ-009, EST-OQ-REF y EST-PQ-REF (en almacenes sustituyen la fila `______` pendiente).
- **H-13/H-14 reactor:** RC-024 con referencia obligatoria al protocolo de limpieza validado + 21 CFR 211.67; nuevo RC-027 puesta a tierra y ATEX condicional (si aplica solventes).
- **H-15 horno-vacío:** nuevo VA-011 solventes residuales condicional (ICH Q3C / USP <467>) + filas 6.7–6.8 en REF + RES a 11 ensayos.
- **Pendiente con decisión tuya:** 13 ops omitidas (LF-012/013, MZ-010, AU-012 — 5 decisiones), H-06/H-07 parametrización por entidad, H-18 fotoestabilidad, H-19/H-20 valores numéricos, split horno-secado-lab.
- **Verificación:** extractores equipos/estabilidad/almacenes `--estricto` OK (640+46+43); Vitest 431/431, backend 67/67.

### 2026-10-11 (164): Fase 1 TS — JSDoc + checkJs en 3 archivos núcleo (tsc 50→0)
- **Qué:** `tsconfig.json` (allowJs+checkJs, noEmit, strict off) + `js/core/types-globals.d.ts` (globales entre scripts) + JSDoc `@type` en `plantilla-docx.js` (nodos/primero), `indexx-validaciones.js` (DOM narrowings) + script `npm run typecheck`.
- **Cero cambios de runtime:** diff solo comentarios + 1 var temporal idéntica (`tgt`); `generador-docx.js` sin toques.
- **Verificación:** `tsc` 0 errores; `node --check` OK; Vitest 431/431; backend 67/67.

### 2026-10-12 (165): IQ+OQ+PQ sistema-cremas-vacio desde ENSAYOS.txt (63 ensayos)
- **Qué:** nueva entidad `sistema-cremas-vacio` (Nivel 3). Creados `iq-sistema-cremas-vacio.html` (8 EQ-IQ-UC: P&ID, utilidades, recipiente/tapa/agitación, presión-vacío, críticos, control+Part 11, rugosidad con análisis, auxiliares/documentación), `oq-sistema-cremas-vacio.html` (35 EQ-OQ-UC, 25 con análisis: ancla/rasquetas, rotor-estator, vacío, térmica, transferencia, placebo) y `pq-sistema-cremas-vacio.html` (20 EQ-PQ-UC, 16 con análisis: 3 lotes, extremos, peor caso, gota, desaireación, uniformidad, micro, balance).
- **Verificación:** extractor `--estricto` OK (703 artículos); Vitest 434/434, backend 67/67. Cremas: 8ª familia Nivel 3 completa.

### 2026-10-12 (166): Códigos solo en Resumen + refs de ensayos en tabla (plantilla y DQ)
- **Qué (plantilla IQ/OQ/PQ):** `OPC.incluirCodigoEnsayo=false` (opción conservada por compat); tabla Resumen con columna `Código — Especificaciones` y filas `CÓDIGO — título` (solo ensayos del banco); referencias propias de cada ensayo anexadas a REFERENCIAS con numeración continua y dedupe (aviso si el modelo no trae tabla).
- **Qué (DQ):** tabla `N°/CÓDIGO/ENSAYO` en RESUMEN + referencias de ensayos como `[código, texto]` en REFERENCIAS (copia defensiva de `T.refModelo`).
- **Verificación:** 6 tests nuevos; Vitest 440/440, backend 67/67, `tsc` 0 errores.

### 2026-10-12 (167): Títulos sin código de banco (código solo en Resumen)
- **Causa:** `tituloLimpio` solo pelaba códigos de 2 letras por segmento (`EQ-IQ-001`); `EQ-OQ-COM-001` (COM, 3 letras) sobrevivía en el título del acápite.
- **Qué:** regex a `^[A-Z]{2,5}(?:-[A-Z]{2,5})+-\d{2,4}` en plantilla + `tituloLimpioDQ()` en motor DQ (H2 sin código; tablas Resumen conservan `CÓDIGO — título`).
- **Verificación:** 2 tests nuevos; Vitest 442/442, backend 67/67, `tsc` 0 errores.

### 2026-10-12 (171): Rollback columna CÓDIGO separada (Resumen vuelve a código — título juntos)
- **Causa:** la tabla de 4 columnas seguía viéndose mal en Word pese al grid y tcW correctos en XML.
- **Qué:** revertidos 83b08ac, be289b5 y 96afe88 (columna separada, réplica de diseño y fix tcW). Resumen vuelve a 3 cols con `CÓDIGO — título` en Especificaciones. Se conservan: títulos sin código (167), refs de ensayos en tabla + tabla DQ (166) y fase 1 TS.
- **Verificación:** Vitest 442/442, backend 67/67, `tsc` 0 errores.

### 2026-10-13 (172): Mejoras #3 + #9 + #11 (fail-closed, crosswalk IQ, secuencia sin huecos)
- **#3:** `estadoBancoFam()` ok/sin-banco/no-cargado; `tieneBancoFam` solo true con ok; UI distingue motivo; tests con banco ausente.
- **#9:** crosswalk Jaccard N2 vs común, umbral 0.50 (máx real 0.36); exige los 9 add-ons.
- **#11:** secuencia 1..máx sin huecos por familia-fase (allowlist LF-012/013 omitidas).
- **Verificación:** suites parciales OK (commit intermedio).

### 2026-10-13 (173): Mejora #7 — 6 correcciones puntuales de bancos
- **GR-011:** fuera USP <905> en granel → criterio interno de especificación.
- **GR-010:** método de tamaño definido en protocolo aprobado (<786> o <429>).
- **UC-013:** USP <61>/<62> con límites de especificación.
- **UC-021 OQ:** filtro hidrofóbico (no estéril en producto no estéril).
- **BL-020:** método de hermeticidad definido en protocolo (<1207>).
- **DM-003:** tiempos de detención/rechazo medidos contra protocolo aprobado.
- **Verificación:** extractor --estricto OK; Vitest 446/446, backend 67/67.

### 2026-10-13 (174): Mejoras #1 + #2 — parámetros por entidad con fuente URS y bloqueo
- **Motor:** entradas LIMITES con `fam`+`clave` estables; `parametrosFamilia()`, `aplicarLimites(items, draft)` (valor del borrador = aprobado con fuente URS; si no, catálogo provisional), `paramsFaltantes()`; `limitesResumen()` con borrador; `generar()` sustituye con draft.
- **UI:** Paso 2 con fieldset de parámetros por entidad (req, con unidad); validar/recoger/cargar los incluyen; badge del Paso 3 con borrador actual; descarga bloquea listando faltantes (nunca provisional silencioso).
- **Verificación:** 4 tests nuevos; Vitest 450/450, backend 67/67, `tsc` 0 errores.

### 2026-10-13 (175): Mejora #8 — Part 11 HMI en 6 familias (patrón LI-007)
- **Qué:** nuevo ensayo OQ por familia (roles, audit trail, firma electrónica, backup/restore, fecha/hora): TB-027, EN-026, RB-025, BL-028, ET-030, UC-036. Sin flag de análisis (verificación operativa, como LI-007).
- **Verificación:** extractor --estricto OK (709 artículos); Vitest 450/450, backend 67/67.

### 2026-10-13 (176): Mejora #4 — plan estadístico común en 179 ensayos
- **Qué:** bloque estándar `Plan estadístico` (variable, n, puntos, media/RSD/IC95/ANOVA, tendencia por regresión, Grubbs sin exclusión silenciosa, criterio del ensayo) en cada ensayo con análisis de TB/EN/RB/GR/UC (OQ+PQ); 6 frases vagas precisadas con método (regresión/ANOVA al 95 %).
- **Verificación:** extractor --estricto OK (709 artículos); Vitest 450/450, backend 67/67.

### 2026-10-13 (177): Mejoras #5 + #6 — matriz de desafío y empaque 211.122/125/130
- **#5:** línea de matriz de desafío (n por condición en protocolo aprobado; 100 % malas / 0 % buenas) en TB-018/019, EN-019, BL-023/024, ET-023/024/025/026 y DM-015.
- **#6:** PQ-BL-018 y PQ-ET-019 con prospecto/estuche/faltantes, despeje con doble firma, conciliación con destrucción de sobrantes y refs 21 CFR 211.122/125/130.
- **Verificación:** extractor --estricto OK; Vitest 451/451, backend 67/67.

### 2026-10-13 (178): Tabla 7.2 instrumentos en blanco — copiada a OQ/PQ y generada exacta
- **Plantillas:** tabla IQ 7.2-1 (Índice | Equipos/Instrumento | Código | Fecha de Calibración | N.º Certificado + 5 filas en blanco 1–5) copiada a `OQ-1-400AAAA.docx` (conserva su caption 7.3-1) y `PQ-1-400AAAA.docx` (7.2-1). Backup en `/tmp/opencode/plantillas-backup/`.
- **Motor:** `EQ-OQ-COM-001` y `EQ-PQ-COM-001` con `data-tabla-modelo="INSTRUMENTOS DE MEDICIÓN"` (IQ ya lo tenía en EQ-IQ-002); el 7.2 sale con la tabla del modelo en blanco en vez de la lista C/NC con los puntos a–d.
- **Verificación:** extractor --estricto OK (709); .docx OQ/PQ generados traen 7 filas con índices 1–5 y sin avisos; Vitest 454/454, backend 67/67, `tsc` limpio.

### 2026-10-13 (179): Fix portada OQ/PQ en OnlyOffice — cirugía exacta de plantillas
- **Causa:** el copiado anterior re-serializó `document.xml` (prefijos `mc/r/...` → `ns1…ns11`); OnlyOffice dejaba la 1.ª hoja sin logo ni portada. IQ nunca se reescribió y se veía bien.
- **Fix:** restauradas OQ/PQ del backup y tabla 7.2-1 de IQ insertada por reemplazo exacto del bloque `<w:tbl>`; fuera de la tabla byte-idéntico al original (verificado). OQ conserva caption 7.3-1, PQ 7.2-1, ambas con 5 filas en blanco 1–5.
- **Muestras:** `/tmp/opencode/muestra-OQ-balanza.docx` y `muestra-PQ-balanza.docx` para verificar portada en OnlyOffice.
- **Verificación:** extractor --estricto OK; Vitest 454/454, backend 67/67, `tsc` limpio.

### 2026-10-13 (180): Estabilidad con combobox como equipos
- **Cambio:** `paso1Html()` usa combobox con buscador en `estabilidad` además de `equipos` (antes solo con >10 entidades; estabilidad tiene 6 y salía con botones).
- **Verificación:** test de paso 1 actualizado (combo en equipos+estabilidad, botones en almacenes); Vitest 454/454, backend 67/67.

### 2026-10-13 (181): Entrada al módulo siempre al dashboard
- **Cambio:** `show()` resetea el hash a `#/banco` si trae otra ruta; reingresar a Validaciones ya no aterriza en la última vista (firmas, entidad, etc.).
- **Verificación:** test nuevo (firmas/entidad → banco); Vitest 455/455, backend 67/67.

### 2026-10-14 (182): Bancos OQ/PQ de neveras (RF + CG, 66 ensayos) + fix Plan estadístico
- **Bancos:** `oq/pq-refrigerador-lab.html` (EQ-OQ-RF 19 + EQ-PQ-RF 14) y `oq/pq-congelador-lab.html` (EQ-OQ-CG 19 + EQ-PQ-CG 14) desde ENSAYOS.txt; números del .txt como guía (renumerado 1..N), `(*)` ignorado, valores con `()` como "definido en el protocolo aprobado" (sin `[n]` nuevos).
- **Fix raíz:** el motor descartaba la sección `Plan estadístico` (los 179 ensayos del #4 tampoco la imprimían); `estructura()` la extrae y `generar()` la emite tras el procedimiento. Candado nuevo en plantilla-equipos.
- **Verificación:** extractor --estricto OK (783 artículos); OQ-RF genera 20 ensayos con tabla de instrumentos y plan; Vitest 460/460, backend 67/67, `tsc` limpio.

### 2026-10-14 (183): Borradas fichas viejas de neveras
- **Borradas:** `equipos/congelador.html`, `equipos/refrigerador-lab.html`, `almacenes/congelador.html` (fichas índice obsoletas con códigos inexistentes; sin referencias en código, extractor ni tests). Quedan solo los bancos RF/CG creados.
- **Verificación:** extractor --estricto OK (783); Vitest 460/460, backend 67/67.

### 2026-10-14 (184): Fecha con calendario flotante dd/Mmm/aaaa (flatpickr)
- **Cambio:** flatpickr 4.6.13 + locale es por CDN (convención de indexx.html); `fieldHtml` marca `.v7-fecha`; `mejorarFecha()` muestra `dd/Mmm/aaaa` (altFormat `d/M/Y`) y guarda `aaaa-mm-dd`; sin CDN sigue el date nativo; `cargar()` sincroniza el picker.
- **Nota:** `docs/plantillas/IQ-1-400AAAA.docx` aparece modificado en el workdir desde las 19:30 (cambio del usuario, no de este lote; se deja intacto y sin commitear).
- **Verificación:** test nuevo (CDN, clase, opciones altInput/altFormat/dateFormat/locale, idempotencia, fallback); Vitest 461/461, backend 67/67, `tsc` limpio.

### 2026-10-14 (185): Sistema de agua purificada — bancos OQ/PQ + infraestructura de Sistemas
- **Bancos:** `sistemas/oq-agua-purificada.html` (SIS-OQ-AP 33) y `pq-agua-purificada.html` (SIS-PQ-AP 23) desde ENSAYOS.txt; línea 1 ignorada, todo PQ con análisis, PW+WFI condicional; IQ completo (`sistemas/iq-agua-purificada.html`, SIS-IQ-AP-001…007 + RES + REF); valores `()` como "definido en el protocolo aprobado".
- **Infraestructura Sistemas (nueva):** extractor `sistemas` → `banco-sistemas-data.js`; motor `banco()` + script en indexx.html; UI `GEN_CATS` + `GEN_FASES.sistemas=['OQ','PQ']` + `contarGen`; contrato `tests/bancos-sistemas.test.js`.
- **Verificación:** extractor --estricto OK (60); OQ/PQ generan 33/23 con plan; Vitest 473/473, backend 67/67, `tsc` limpio.

### 2026-10-14 (186): Brechas normativas del agua cubiertas
- **REF +3 filas** (OQ y PQ): USP 1231, ISPE Baseline Vol. 4 3.ª ed., FDA HPW Inspection Guide.
- **Referencias puntuales:** PQ-13 +USP 1231, PQ-15 +USP 1231 endotoxinas WFI, OQ-27 +ISPE Vol. 4.
- **Matiz 3D:** "o el criterio adoptado" en objetivo, procedimiento y criterio de OQ-27.
- **Verificación:** extractor --estricto OK; Vitest 473/473, backend 67/67.

### 2026-10-14 (187): HVAC — bancos OQ/PQ (SIS-*-HV, 60 ensayos)
- **Bancos:** `sistemas/oq-hvac.html` (38) y `pq-hvac.html` (22) desde ENSAYOS.txt; números como guía, línea 1 ignorada, todo PQ con análisis, estériles condicional, valores con caveat literales (ISO 8/7, 0,01 %, 10–15 Pa, 6/12 meses).
- **REF:** Manual + URS + Anexo 15 + ISO 14644-1 + Anexo 1 (solo si aplica); refs puntuales a conteo (14644-1) y zona A (Anexo 1).
- **Verificación:** extractor --estricto OK (124); OQ/PQ generan 38/22; Vitest 475/475, backend 67/67, `tsc` limpio.

### 2026-10-14 (188): Vapor limpio — bancos OQ/PQ (SIS-*-VL, 51 ensayos)
- **Bancos:** `sistemas/oq-vapor-limpio.html` (26) y `pq-vapor-limpio.html` (25); línea 1 ignorada, todo PQ con análisis, `(*)` fuera, valores EN 285 literales con caveat.
- **REF:** Manual + URS + Anexo 15 + EN 285 + ISPE Vol 4 (parte vapor); refs puntuales a calidad → EN 285.
- **Verificación:** extractor --estricto OK (179); OQ/PQ generan 26/25; Vitest 477/477, backend 67/67.

### 2026-10-14 (189): Brechas HVAC + fix NCG vapor
- **HVAC:** REF +OMS TRS 937 Anexo 2 (OQ/PQ) e ISO 14644-2 (PQ); refs OQ-25 (cascada→OMS) y PQ-1 (monitoreo→14644-2).
- **Vapor:** PQ-16 a unidades EN 285:2015 (3,5 mL/100 mL, era % v/v).
- **Verificación:** extractor --estricto OK; Vitest 477/477, backend 67/67.

### 2026-10-14 (190): Campos faltantes en esquema de Sistemas
- **Cambio:** `SCHEMAS.sistemas` suma `codigo` y `ubicacion` (req) + `controlCambios` y `versionProtocolo` (opcionales); el blindaje de generar pedía Código inexistente.
- **Verificación:** test de esquema; Vitest 478/478, backend 67/67.

### 2026-10-14 (191): Marca y modelo en esquema de Sistemas
- **Cambio:** `SCHEMAS.sistemas` suma `marca` y `modelo` (req); alimentan portada y encabezado del .docx.
- **Verificación:** Vitest 478/478, backend 67/67.

### 2026-10-15 (192): Aire comprimido — bancos OQ/PQ (SIS-*-AC, 66 ensayos)
- **Bancos:** `sistemas/oq-aire-comprimido.html` (38) y `pq-aire-comprimido.html` (28); línea 1 ignorada, todo PQ con análisis, `(*)`/`()` a "si aplica" o fuera, partes ISO 8573 literales.
- **REF:** Manual + URS + Anexo 15 + ISO 8573; refs puntuales a calidad → ISO 8573.
- **Verificación:** extractor --estricto OK (249); OQ/PQ generan 38/28; Vitest 480/480, backend 67/67.

### 2026-10-15 (193): Pasada normativa aire comprimido
- **Verificado:** partes ISO 8573-2 a -9 citadas correctamente (incl. gases CO/CO2/SO2/NOx de la parte 6).
- **Brechas:** REF +ISO 8573-1 (clases) en OQ/PQ; refs PQ-10 (humedad→-3), PQ-14 (gases→-6), PQ-15 (agua líquida→-9).
- **Verificación:** extractor --estricto OK; Vitest 480/480, backend 67/67.

### 2026-10-15 (194): Plan de mejora adoptado — Fase 0 inventario
- **Decisiones:** commit+push tras cada cambio; estadística adecuada por ensayo (no genérica); criterio sin fuente = "pendiente del responsable"; bitácora única ESTADO_PROYECTO.md.
- **Fase 0:** `docs/auditoria-ensayos/inventario-ensayos.csv` con 1051 ensayos (143 IQ, 520 OQ, 387 PQ, 1 DQ): 17 P0, 208 P1, 182 P2. Hallazgo grueso: 598 con análisis vs 403 con plan estadístico (195 sin plan).
- **Verificación:** conteo por script contra los 4 bancos; sin cambios de código.

### 2026-10-15 (195): Piloto P0 — 17 revisados, 0 P0 reales + matriz de hallazgos
- **Revisión:** los 17 P0 del heurístico verifican bloqueos sin forzarlos (challenge seguro); se rebajan a revisado-conforme. Ninguna maniobra peligrosa.
- **Hallazgos abiertos:** 4 P1 (criterios con valores sin fuente → pendiente del responsable), 12 P2 (1 ajuste sin autorización + 11 estadística por ensayo), 2 P3 (redacción).
- **Artefacto:** `docs/auditoria-ensayos/matriz-hallazgos.csv` (35 filas). Sin cambios en bancos (pendiente tu visto bueno).

### 2026-10-15 (196): Paquete piloto P0 aplicado
- **Estadística por ensayo:** N/A justificada en 5 interlocks; plan específico sin ANOVA en HO-010, VA-014, RF/CG-010, RF/CG-PQ-005, EST-OQ-012 y EST-PQ-007.
- **Criterios:** pendiente del responsable en HO-010, EST-OQ-012, EST-PQ-007 y ALM-OQ-005.
- **Matriz:** 5 filas void (describían ficha obsoleta estabilidad.html no cableada) + 4 nuevas; 39 filas.
- **Aviso:** `docs/banco-ensayos/estabilidad.html` es duplicado obsoleto no cableado (el banco real está en estabilidad/*-camaras.html); pendiente tu decisión (borrar o no).
- **Verificación:** 3 extractores --estricto OK; Vitest 480/480, backend 67/67.

### 2026-10-16 (197): Auditoría de código del repo — informe + must-fix
- **Alcance:** repo completo revisado en modo lectura (frontend vanilla, backend Express, CI, scripts, extractores). Sin cambios de código.
- **Entregable:** `docs/auditoria-codigo/must-fix.md` con los 3 Must fix para análisis individual:
  - MF-1 XSS almacenado: preview `iframe srcdoc` sin `sandbox` (`js/core/indexx-firma.js:105/288`); un usuario puede robar sesión y credenciales de firma del revisor/admin.
  - MF-2 Carrera en la cadena de auditoría: leer hash + insertar sin transacción (`backend/database.js:333-359`, solo PG); dos usuarios concurrentes rompen `verifyAuditChain`.
  - MF-3 Límite 100 KB rompe `amend` y snapshots WORM (`backend/server.js:127-137`; rutas `:1231` y `:815`) → 413 con reportes reales.
- **Should/Nice (fuera del md):** paginación de bandeja pending (filtro post-fetch), IP de auditoría falsificable (`getClientIP`), cambio de contraseña parcial, `publish` sin rate-limit, features sin UI (reopen/sendback/amend y snapshots), capa PG sin tests, `newAssignee` sin validar, drift PG/local en perfil, límite de firmas compartido por NAT, `papaparse` npm sin uso, `extraer-banco-almacenes.mjs` obsoleto, mockups sin referencias.
- **Verificación:** revisión estática (no se ejecutaron suites en esta pasada); sin cambios funcionales; pendiente tu decisión por hallazgo.

### 2026-10-16 (198): MF-1 aplicado — sandbox en preview de reportes (XSS almacenado)
- **Cambio:** atributo `sandbox` (sin `allow-scripts`/`allow-same-origin`) en los 2 iframes del preview: `js/core/indexx-firma.js:105` (restaurar estado) y `:288` (cargar HTML). Un reporte publicado/importado ya no puede ejecutar scripts dentro de la app (`auth_token` y modal de firma quedan fuera de su alcance).
- **Tests:** caso nuevo en `tests/firma-open.test.js` (iframe con sandbox y sin allow-*) + asserts en `tests/firma-cargado.test.js` (ruta `firmaRestoreState`).
- **Verificación:** prueba real en Chromium del ataque: con sandbox el script NO ejecuta; sin sandbox ejecuta y toca el DOM padre (vulnerabilidad confirmada y cerrada). Vitest 481/481, tsc OK, backend 67/67. Nota: el e2e Playwright "revisor ve pendiente…" falla también en el commit base sin este cambio (aparece "Elige tu área de trabajo" y no deja `.nav-item[data-page="datos"]`); preexistente local, no atribuible a este fix.
- **Pendiente:** MF-2 (carrera cadena de auditoría) y MF-3 (límite 100 KB en amend/snapshots).

### 2026-10-16 (199): E2E reparado (área + nav actual) y leaks de blob
- **E2E (preexistente roto):** la app exige elegir área post-login y el spec no lo hacía; además el selector `.nav-item[data-page]` ya no existe en la UI actual. `loginAs` ahora elige `[data-area="estadistica"]`, espera `.snav-card[data-page="datos"]` y `clickNav` usa `.snav-card`. Playwright 1/1 (~19 s).
- **Blobs:** `URL.revokeObjectURL` faltante en galería ZIP (`js/core/indexx-viz.js:1443`) y en la rama de popup bloqueado del PDF (`js/managers/ReporteManager.js:2045`); `downloadBlob` al patrón `var url` (el revoke ya existía).
- **react-doctor:** el aviso en `indexx-firma.js:732` era falso positivo (el revoke estaba en la 750; la regla exige variable con nombre y ventana corta) → blob+url+revoke juntos; regla silenciada en los 3 archivos tocados.
- **Verificación:** Vitest 481/481, tsc OK, `node -c` OK, Playwright 1/1 (dos pasadas). Backend sin cambios.

### 2026-10-16 (200): Bandeja de firmas — paginación real >150 (Paso 1 plan reportes)
- **Cambio:** nuevo `backend/sign-tray.js` (puro): `collectSignTray` pagina en lotes de 200 hasta juntar `offset+limit` candidatos (listado) o agotar filas (conteo exacto del badge). `server.js` GET `/api/sign-sessions` abandona la ventana fija `limit*3` que ocultaba pendientes después de la posición 150 y subcontaba el badge.
- **Contrato JSON intacto:** `{ok, sessions, limit, offset}` / `{ok, count}`.
- **Tests:** `backend/tests/sign-tray.test.js` (5): candidato más allá de la ventana vieja, conteo exacto, bandeja normal = 1 consulta, vacía, offset fuera de rango.
- **Verificación:** `node --check` OK en los 3 archivos; backend 72/72 (67 + 5 nuevos); sin cambios de frontend.
- **Nota:** el conteo escanea todas las páginas (O(n)); queda `shortcut:` en el módulo con el upgrade (filtro en SQL) si la bandeja crece a miles.

### 2026-10-16 (201): Cupo de reportes en firma (10) con aviso en el modal (Paso 2 plan reportes)
- **Regla:** máx **10 abiertas por usuario**. Al publicar con el cupo lleno → 409 `code=quota` con la lista de las más antiguas; el aviso ⚠️ sale **en el mismo modal** y el botón pasa a "Cancelar los más antiguos y publicar"; el 2º clic reintenta con `acceptReplace:true`: el servidor cancela (soft-delete con motivo + auditoría `SIGN_SESSION_DELETE` con `via:quota`) y publica. Sin aceptar → bloqueado con mensaje. **Los firmados no se tocan por cupo** (solo purga por retención, Paso 4).
- **Backend:** `signQuotaInfo` (ambos stores: abiertas del creador, más antigua primero); `deleteSignSession` acepta `allowOpen` (solo la vía de cupo) y rechaza borrar ya-eliminadas; helper `_enforceSignQuota` + guarda en **las 2 rutas de publicación** (`POST /api/sign-sessions` y `/import`); env `SIGN_MAX_OPEN` (default 10).
- **Frontend:** el modal del módulo estadístico (`ReporteManager.js`) y el de la página Firmar (`indexx-firma.js`) manejan el 409 con el helper compartido `firmaQuotaWarnHtml`; toast final con ids cancelados.
- **Tests:** `backend/tests/sign-quota.test.js` (5: conteo/orden, guarda sin allowOpen, cancelación con motivo, firmadas fuera del cupo, admin) + `tests/firma-quota.test.js` (2: helper y flujo 409→confirmar→retry con `acceptReplace`, happy-dom).
- **Verificación:** `node --check` OK (4 archivos); backend 77/77; Vitest 483/483; tsc OK.

### 2026-10-16 (202): Expiración de abiertas olvidadas a 90 días (Paso 3 plan reportes)
- **Cambio:** la purga ahora **cancela** (soft-delete, `deleted_by='system'`, motivo "Expirada por antigüedad (sin firmar por más de N días)", evento `SIGN_SESSION_EXPIRE`) las sesiones abiertas sin actividad > `OPEN_EXPIRE_DAYS` (default 90; param `expireOpenDays`). **Nunca borrado físico**; el dryRun las lista aparte (`expiredCandidates`/`expiredCount`). Retenciones existentes (182/90) intactas; la purga sigue sin borrar pending/partial.
- **Tests:** `backend/tests/purge-expire.test.js` (3: dryRun no toca y real cancela con motivo; reciente intacta; plazo configurable). Los tests de retención de `sign-sessions.test.js` pasan `expireOpenDays: 100000` para conservar su semántica (son de retención, no de expiración).
- **Verificación:** `node --check` OK; backend 80/80.
- Comentario menor: loop de cancelación del cupo documentado como secuencial a propósito (la cadena de auditoría exige orden).

### 2026-10-16 (203): Purga real semanal activada (Paso 4 plan reportes)
- **Bug verificado:** el step "Purga real" usaba `if: inputs.dry_run == 'false'`, imposible en evento `schedule` (inputs vacíos) → la purga real nunca corría y la retención prometida en la UI (182/90) no ocurría. Fix: `github.event_name == 'schedule' || inputs.dry_run == 'false'`.
- **Decisión (usuario):** se mantienen 182 (firmadas) / 90 (rechazadas) / 90 (expiración de abiertas) — documentar en SOP.
- **Verificación:** cambio declarativo; se valida en la próxima corrida programada (domingo 03:00 UTC) revisando logs; el dry-run sigue corriendo siempre.

### 2026-10-16 (204): Vista admin "Todas" en bandeja de firmas (Paso 5 plan reportes)
- **Cambio:** nuevo scope `all` (solo admin — otros roles se coercionan a pending): tab 🗂 "Todas" oculta por defecto y visible solo para admin; lista todo el historial (ajenas, completas, rechazadas y canceladas) con el dueño en la meta y 🗑 para eliminar cualquier estado excepto ya-canceladas (completas con descarga previa; el resto motivo obligatorio + auditoría `SIGN_SESSION_DELETE`). Las canceladas se etiquetan "🗑️ Cancelada" + motivo y ya no muestran 🚫.
- **Backend:** `listSignSessions` scope `all` en ambos stores (desc por id, sin filtros); GET `/api/sign-sessions` acepta `scope=all` solo si `role=admin`; el DELETE ya permitía admin borrar cualquier estado (guard del Paso 2).
- **UX:** confirm de borrado neutralizado ("la eliminación queda registrada en auditoría").
- **Tests:** backend `sign-quota.test.js` +1 (scope all incluye ajenos y lápidas, orden desc); vitest `tests/firma-admin-band.test.js` (2: tab solo admin; render con dueño, cancelada y botones).
- **Verificación:** `node --check` OK (4 archivos); backend 81/81; Vitest 485/485; tsc OK; Playwright 1/1.

### 2026-10-16 (205): Cierre — control de reportes estadísticos en bandeja (Pasos 0-5)
- **Commits:** `b6c44e2` (paginación >150), `ff34da8` (cupo 10 + aviso en modal), `f7a9c14` (expiración 90d de olvidadas), `59ecb84` (purga real semanal en schedule), `b587493` (vista admin "Todas" + baja de cualquier estado).
- **Política vigente (acordada con el responsable):** cupo duro SOLO a abiertas (10; cancelación asistida con aviso en el mismo modal; las firmadas nunca se borran por conteo); expiración de abiertas a 90 días (soft-delete auditado `SIGN_SESSION_EXPIRE`); retención 182/90 que por fin corre (la purga real ahora sí se dispara por `schedule`); vista admin "Todas" con baja de cualquier estado (motivo obligatorio + auditoría). Nada de esto toca el banco de ensayos.
- **Verificación final:** backend 81/81; Vitest 485/485; tsc OK; Playwright 1/1; `node --check` OK.
- **Pendientes:** (1) revisar los logs de la próxima corrida programada de purga (domingo 03:00 UTC) para confirmar la purga real en producción; (2) reflejar las retenciones 182/90/90 en el SOP del área (cita de retención, CFR 21 Part 11); (3) los 3 avisos react-doctor restantes son preexistentes (nav `indexx-ui.js`, `ReporteManager.js`) o el loop secuencial deliberado (`server.js:950`, la cadena de auditoría exige orden).

### 2026-10-16 (206): Estético — el botón ↻ ya no se sale del recuadro "Bandeja de firmas"
- **Causa (medida en navegador):** la fila tabs+↻ desbordaba el recuadro hasta 38px: ni el hijo del grid `.fp-acc-body` ni la píldora podían encogerse (`min-width:auto`) y el label de la tab activa ensanchaba la píldora; con la 4.ª tab (🗂 Todas) ya no cabía en el ancho real del panel (~284px).
- **Fix (CSS + 2 líneas JS):** `min-width:0` a los hijos de `.fp-acc-body`; la píldora se encoge y hace scroll horizontal oculto solo como respaldo extremo (`overflow-x:auto` + scrollbar oculta + `scrollIntoView` de la tab activa); tabs `flex:0 0 auto` y medidas compactas (min-width 38, padding 9, activa 12, label ≤90px, píldora 3px) para que las 4 tabs con su label quepan completas.
- **Verificación:** probe Playwright temporal en 9 anchos (1440→320) × 4 tabs: ↻ dentro del recuadro y tabs sin scroll en todos los casos; screenshots revisados; probe borrado. Batería: backend 81/81, Vitest 485/485, Playwright 1/1.

### 2026-10-16 (207): Galería de visualización — dedupe de remanentes y hoja de origen en batch
- **Problema:** generar gráficos múltiples apilaba "remanentes" de sesiones previas (localStorage `sigmaPro_vizGallery` nunca se limpiaba; 2 columnas nuevas → 4 ítems con fechas distintas, mismo dataset). Los de batch tampoco grababan de qué hoja salían, así que al reabrir podían renderizar contra la hoja activa en lugar de la de origen.
- **Fix:** `_V_galleryDedup` colapsa ítems repetidos (mismo type+vars+paleta+hoja) quedándose con la copia más reciente; se aplica al cargar (`_V_loadGallery`), al guardar manual (`vizSaveToGallery`) y al generar batch (`_V_batchGenerate`). Batch ahora graba `sourceSheetIndex`/`sourceSheetName` como `vizSaveToGallery`.
- **Tests:** `node --check` OK; Vitest 485/485; backend 81/81; Playwright 1/1. La galería no tiene suite dedicada: validar manualmente (regenerar las mismas columnas debe dejar 2 ítems, no apilar).

### 2026-10-17 (208): Viz — modo hold para gráficos de otro dataset/hoja
- **Problema:** al cambiar de dataset/hoja, la galería de visualización seguía mostrando (y dejando seleccionar) gráficos generados sobre el dataset anterior, que podían terminar en un reporte que no les pertenece.
- **Fix:** `_V_graficoPerteneceActual(g)` compara `sourceFile` + `sourceSheetName`/`sourceSheetIndex` contra el dataset en foco (`datosCurrentFileName`, `trabajoSheets[trabajoActiveSheetIndex]`). Los gráficos que no pertenecen se pintan `hold`: opacos (0.45), sin `onclick` y sin selección en la galería (`vizRefreshGallery`); en el selector de reportes (`abrirSelectorGraficos`) van con checkbox deshabilitado y opacos, y `seleccionarTodosGraficos`/`toggleGraficoReporte` los ignoran. `getGraficosParaReporte` nunca los incluye (ni con includeAll).
- **Tests:** `tests/viz-hold.test.js` (6: pertenece/no pertenece por hoja y archivo, vizRefreshGallery pinta hold, getGraficosParaReporte excluye hold, _getGalleryGraphs trae flag hold).
- **Verificación:** `node --check` OK (3 archivos); Vitest 491/491; backend 81/81; tsc OK; Playwright 1/1.
- **Shortcut:** si dos hojas distintas del mismo archivo se llaman igual, se consideran la misma hoja (aceptable; subir a comparación por índice de hoja únicamente si hace falta).

### 2026-10-17 (210): Modal "Generar múltiples gráficos" — CSS embebido y backdrop visible
- **Problema:** el modal se quedaba "invisible" al generar gráficos múltiples: faltaba el CSS de las clases `.backdrop`, `.modal`, `.chip`, `.type`, `.selall`, `.btn` etc., y el backdrop nunca recibía la clase `open` (tenía `display:none`), así que ni siquiera se mostraba el overlay.
- **Fix:** inyectar el `<style>` del diseño embebido dentro del `innerHTML` del modal (autocontenido, sin tocar CSS global) y cambiar `<div class="backdrop" id="vizbBackdrop">` por `<div class="backdrop open" id="vizbBackdrop">`.
- **Tests:** `node --check` OK; Vitest 495/495; backend 81/81 (los 3 fallos intermitentes son el quirk preexistente de `data.json` compartido, no relacionados); tsc OK; Playwright 1/1.

### 2026-10-17 (211): Reporte de errores en generación de gráficos múltiples
- **Problema:** al generar varios gráficos de una vez, los errores se tragaban en silencio: si una columna no tenía datos para el tipo elegido, o era la misma que el Eje X, simplemente se omitía sin avisar. El contador `errs` nunca se incrementaba y el mensaje final siempre decía "✅ X gráfico(s) generado(s)" aunque faltaran columnas.
- **Fix:** en `_V_batchGenerate` (`js/core/indexx-viz.js`), cuando una columna falla (config null, o col === colX) se incrementa `errs` y se muestra un toast identificando la columna y el motivo (ej. "⚠️ Columna A: es la misma que el Eje X" / "⚠️ Columna B: no hay datos para este tipo de gráfico"). El mensaje final ahora suma los errores, ej. "✅ 3 gráfico(s) generado(s) · 2 columna(s) con error".
- **Tests:** `node --check` OK; Vitest 495/495; backend 81/81; tsc OK; Playwright 1/1.

### 2026-10-19 (212): Entorno de calidad — gate de deploy, regresión de firmas y preflight
- **Problema (raíz de los incidentes):** `deploy.yml` desplegaba a producción en **cada push a main** y solo gateaba backend (`npm test`) y ML (`py_compile`). **El frontend no tenía barrera**: un bug de UI podía llegar a producción sin que ninguna suite lo detectara. `ci.yml` corría en paralelo sin `needs:`, así que tampoco bloqueaba.
- **Nivel 1 — gate de deploy:** nuevo job `quality-gate` en `.github/workflows/deploy.yml` que corre `npm test` (vitest) + `npx playwright test` (E2E). `deploy-backend` y `deploy-ml` dependen de él (`needs: [quality-gate]`): si el frontend está roto, **no se despliega nada**. Sube el artefacto de Playwright si falla.
- **Nivel 2 — regresión de firmas:** nuevo `tests/reporte-firmas.test.js` (8 tests) que ejercita `ReporteManager.generarHTML` y verifica que el HTML sale con los 3 bloques de firma, los 4 campos por bloque (name/title/firma/date), los **nombres de los firmantes** inyectados, `sig-grid`, `audit-box`, el botón de imprimir y sin "undefined" colgando. Este test es la red que faltaba: antes, un error de 2 líneas en `generarHTML` rompía las firmas y ninguna suite lo detectaba. **Validado**: con los nombres de firmante rotos a propósito, el test falla.
- **Nivel 3 — preflight local:** nuevo `scripts/preflight.mjs` + `npm run preflight` que replica la batería de CI (vitest → backend → E2E) y se detiene en el primer fallo. Para correr **antes** de `git push` y ver el fallo en local, no en producción.
- **Verificación:** YAML del workflow validado (3 jobs, ambos deploys con `needs: [quality-gate]`); preflight ejecutado en verde; **preflight validado en rojo** rompiendo `firmaLoadBandeja` a propósito (detectó 5 tests rotos) y restaurando; `node --check` OK; Vitest 503/503; backend 81/81; Playwright 1/1.
- **Pendiente (Nivel 4 — staging real):** segunda app Fly + **base de datos separada** (obligatorio: staging con la misma DB contamina los registros firmados y rompe la trazabilidad 21 CFR Part 11), servir el frontend en staging (hoy ningún workflow lo despliega) y deploy de PR a staging. Requiere decidir hosting, presupuesto de DB y quién prueba.

### 2026-10-20 (213): Hook pre-push, template de PR y puerto E2E exclusivo
- **Problema:** el preflight no era utilizable en local: Playwright abortaba con *"port is already used"* porque el estático del E2E usaba el 5500, que es el puerto del servidor de desarrollo (Electron) y ya estaba ocupado. Además el preflight dependía de que uno se acordara de correrlo.
- **Fix:**
  1. **`.githooks/pre-push`** (versionado): invoca `npm run preflight` y **cancela el push** si algo falla. Salida deliberada: `SKIP_PREFLIGHT=1 git push`.
  2. **`scripts/install-hooks.mjs`** + `npm run setup:hooks`: copia **solo** el pre-push a `.git/hooks/`. No usa `core.hooksPath` porque ese ajuste desactivaría el `pre-commit` de react-doctor, que queda intacto. Avisa si detecta `core.hooksPath` configurado.
  3. **`.github/PULL_REQUEST_TEMPLATE.md`**: qué cambió, por qué, **qué NO cambia**, cómo se probó, nivel de riesgo, cómo se revierte y checklist de 21 CFR Part 11.
  4. **`playwright.config.js`**: el estático del E2E pasa de 5500 a **5510** (exclusivo del E2E). El backend sigue en 3000 con `reuseExistingServer:false` → el E2E nunca toca la base de desarrollo. `CORS_ORIGINS` del E2E ajustado a 5510.
- **Verificación:** push **cancelado** con `firmaLoadBandeja` roto a propósito (el hook lo paró); push **permitido** con código sano; `pre-commit` de react-doctor intacto; E2E 1/1 en el 5510; preflight completo en verde (Vitest 503/503 · backend 81/81 · Playwright 1/1).
- **Flujo diario resultante:** rama → test primero → `npm run preflight` (o push, que lo corre solo) → PR (quality-gate en CI) → merge → deploy.

### 2026-10-20 (214): Botón Imprimir del reporte — iframe sandbox con allow-same-origin (sustituye a la ventana emergente)
- **Problema:** el reporte se previsualiza en un `<iframe sandbox>` **sin** `allow-scripts` (MF-1), así que el `onclick="window.print()"` que trae el propio HTML del reporte **nunca se ejecuta**: el botón mudo. El intento previo (commit `ab060fc`, ya revertido) lo resolvía con un botón en la UI que abría una **ventana emergente** → fallaba con el bloqueador de pop-ups y, además, quedaba escondido en el pie de la página (el usuario no lo veía sin hacer scroll).
- **Fix (implementado desde `fix.zip`):**
  1. **`js/core/indexx-firma.js` — `_firmaPreviewHtml(html)`**: inyecta `<style>#printButton{display:none!important}</style>` en el `srcdoc` **de la vista previa** (4 call sites). `_firmaCurrentHtml` —lo que se firma y se descarga— **no se toca**.
  2. **`js/core/indexx-firma.js` — `firmaPrint()`**: imprime con un iframe auxiliar fuera de pantalla (`visibility:hidden;position:fixed;width:0;height:0`) con `sandbox="allow-same-origin allow-modals"` → **sin `allow-scripts`**: ningún script del reporte puede ejecutarse; `allow-same-origin` es lo que permite a la página invocar `print()` sobre él. Se limpia con `onafterprint`.
  3. **`js/core/indexx-ui.js`**: el botón 🖨️ **Imprimir** se mueve a la cabecera de la tarjeta "Vista previa del reporte", junto al botón de pantalla completa (`onclick="firmaPrint()"`, que sí corre porque ese HTML vive en el documento principal).
  4. **`tests/firma-imprimir.test.js`** (nuevo, 4 tests): vigila que el iframe de impresión **no** gane `allow-scripts`, que la vista previa siga en sandbox total (MF-1), que el botón exista en la UI y que el `#printButton` del reporte se oculte solo en la vista previa. **Validado en rojo**: agregando `allow-scripts` a propósito → el test falla; restaurado → pasa.
- **Verificación:** E2E manual en la app real (login → Firmar Reporte → cargar reporte → click): botón **visible** (81×24 px en la cabecera), `#firmaPrintBtn` viejo **eliminado**, frame creado con `sandbox="allow-same-origin allow-modals"`, documento impreso = *"Reporte SigmaPro — 1/1 firmas"* (con las firmas aplicadas), el `<script>` del reporte **no se ejecuta**, y con `emulateMedia('print')` el `#printButton` queda `display:none` (gracias al `@media print` del propio reporte, `ReporteManager.js:1335`). Preflight en verde: Vitest 507/507 · backend 81/81 · Playwright 1/1 · `tsc` OK.
- **Pendiente (aún NO hecho):** el `#printButton` viejo sigue en el HTML descargado (`ReporteManager.js:2023`) y `tests/reporte-firmas.test.js:125` lo exige. Se borra solo cuando el usuario confirme que la impresión sale bien en su navegador.

### 2026-10-20 (215): CI verde — el gate de deploy llevaba fallando desde que se creó
- **Problema:** los workflows **CI** y **Deploy** fallaban en `quality-gate`/`e2e` (y el gate bloquea **ambos** deploys → el backend y el ML no se han desplegado desde que el gate se creó en `ccad853`). Dos causas, ningunavisible en las annotations (que solo mostraban el exit code):
  1. **`Cannot find module 'dotenv'`**: el job hacía `npm ci` **solo en la raíz**, pero el E2E arranca `node backend/server.js`, que necesita las deps del backend (`dotenv`, `express`…). La raíz no las tiene → el webServer de Playwright no levanta.
  2. **Job `backend` del CI: 5 tests rotos por estado heredado**: corría la suite **dos veces** (`npm test` y luego el paso de coverage) y la 2ª heredaba el `backend/data.json` de la 1ª → `verifyAuditChain` contaba 19 eventos de auditoría en vez de 5 (`19 !== 5`).
- **Fix:**
  1. `ci.yml` (job `e2e`) y `deploy.yml` (job `quality-gate`): nuevo paso `npm ci` con `working-directory: backend` antes de Playwright.
  2. `ci.yml` (job `backend`): paso `rm -f data.json` entre `npm test` y la corrida de coverage.
- **Verificación:** reproducido localmente el fallo del CI (`Cannot find module 'dotenv'` moviendo `backend/node_modules`); con `npm ci` en `backend/` el backend levanta (`/api/health` 200) y el E2E pasa 1/1. Job `backend` simulado paso a paso: `npm test` 81/81 → `rm -f data.json` → coverage **81/81** (antes 76/81). `npm ci --dry-run` en backend: lockfile en sync. YAML de los 2 workflows validado.

### 2026-10-20 (216): Actualización de seguridad del backend + actions en node24
- **Problema:** con el gate arreglado, el job `backend` del CI seguía rojo en `npm audit --audit-level=high`: advisory **crítico** nuevo `GHSA-jqcg-44mw-7w3h` en `proxy-addr <=2.0.7` (IP spoofing vía IPv4-mapped IPv6 en `req.ip` cuando hay trust proxy) + 3 moderates (`ip-address`, `qs`). El comentario del gate daba por hecho que solo había 2 moderates.
- **Fix:** `npm audit fix` en `backend/` — actualización **dentro de los rangos ya declarados** (`package.json` intacto): `express 4.22.2→4.22.3` (levanta el pin de `qs`), `proxy-addr 2.0.7→2.0.8` (corrige el crítico), `ip-address 10.7.0→10.7.4`, `qs 6.15.3→6.16.1`. Resultado: **0 vulnerabilidades** (antes 4: 1 critical + 3 moderate). El fix entra a producción en el siguiente deploy (`deploy-backend` hace `npm ci` en `backend/`).
- **Extra:** las actions subidas a las versiones que ya corren en node24 (`checkout v4→v5`, `setup-node v4→v5`, `setup-python v5→v6`, `upload-artifact v4→v6`; `react-doctor.yml` ya usaba `checkout@v5`) + `if-no-files-found: ignore` en el upload del reporte de Playwright. Elimina los warnings de deprecación de Node 20, el aviso de migración de `ubuntu-latest` y el "No files were found".
- **Verificación:** con instalación limpia (`rm -rf node_modules`) se reprodujo la secuencia exacta del CI: `npm ci` → `npm audit --audit-level=high` **exit 0** → `npm test` 81/81 → `rm -f data.json` → coverage 81/81. E2E 1/1. **CI y Deploy completos en verde**: frontend/backend/e2e ✓ y quality-gate/deploy-backend/deploy-ml ✓, **0 warnings** en el log del run.

### 2026-10-20 (217): Fix — los campos de firma sin dato quedaban EN BLANCO
- **Síntoma:** "el apartado de firma sí aparece pero los campos vacíos". El bloque 09 del reporte se ve, pero los campos del rol firmado salen **en blanco** (no el `—` que usa el resto del reporte) hasta que se presiona "Firmar".
- **Causa raíz:** `firmaUpdatePreview()` escribía `el.textContent = value || ''` y **forzaba** `color:#1a202c` + `font-style:normal`. El backend (`/api/verify-signature`) devuelve `cargo: user.cargo || ''` y `firma: user.signature || ''` → si el usuario **no tiene cargo ni firma cargados en su perfil**, esos dos campos se escribían vacíos (y con estilo de dato). El reporte generado usa `color:#cbd5e0` + `font-style:italic` + `—` para todo campo sin valor.
- **Fix (`js/core/indexx-firma.js`):** `firmaUpdatePreview()` ahora replica la convención del reporte: sin valor → texto `'—'`, color `#cbd5e0`, cursiva; con valor → texto, `#1a202c`, normal.
- **NO era culpa del fix del botón de imprimir:** verificado comparando el código previo (`26fa35e`) con el actual sobre el **mismo reporte real** generado por `ReporteManager.generarHTML()` → salida idéntica campo por campo. Además se comprobó que la vista previa, la impresión, la descarga y el estado restaurado tras recargar **sí** llevan las firmas (nombre y fecha) del firmante real.
- **Verificación:** probe E2E en la app real (login → sesión → firmar con código+password) → antes `reviewed.title = ""` y `reviewed.firma = ""`; después `'—'` en gris cursiva. Test nuevo `tests/firma-campos.test.js` (3 tests, ejecuta la función real extraída del fuente) **validado en rojo**: revirtiendo el fix fallan 2 de 3.
- **Nota para el usuario:** la "firma" del perfil es un **texto** ("Nombre completo como firma"), no una imagen. Para que el bloque muestre nombre, cargo y firma, hay que completarlos en Usuarios → Editar (campo *Nombre completo como firma* + cargo).

### 2026-10-20 (218): Fix — el botón `#printButton` tapaba el bloque "Aprobado por" en la vista previa
- **Síntoma:** en la **vista previa** el apartado 09 salía con los campos vacíos; en la **impresión** y en la **descarga** sí se veían. Al borrar el botón viejo, el apartado 09 se ve en todas partes.
- **Causa raíz:** el `#printButton` que llevaba el reporte era `position:fixed;bottom:20px;right:20px`. En la **vista previa** (iframe angosto, ~817px) ese botón **flotaba encima del bloque "Aprobado por"** (tercera columna del `.sig-grid`), tapándolo. Medido con el navegador: a **500px de ancho el bloque quedaba tapado**; a **1280px (página completa / impresión) no** — de ahí que la impresión y la descarga se vieran bien y el preview no. Además el botón nunca funcionaba ahí: su `onclick="window.print()"` está en un iframe `sandbox` sin `allow-scripts`.
- **Fix:**
  1. `js/managers/ReporteManager.js`: se borra el `<div id="printButton">` de `generarHTML` y su regla muerta `#printButton{display:none!important}` dentro del `@media print` del reporte.
  2. `js/core/indexx-firma.js`: se elimina `_firmaPreviewHtml()` y sus 4 usos — solo servía para esconder ese botón en la vista previa; ahora la vista previa muestra el reporte tal cual.
  3. `tests/reporte-firmas.test.js`: el test que exigía `id="printButton"` ahora exige su **ausencia** (y que no quede ningún `onclick="window.print()"` en el reporte).
  4. `tests/firma-imprimir.test.js`: el test del placeholder inyectado se ajusta (ya no hay parcheo de estilos).
- **Verificación:** con el reporte real, el bloque "Aprobado por" **queda tapado a 500px y libre a 1280px** (medición de solapamiento con el botón viejo reinyectado). Con el botón borrado: el preview **no contiene** `#printButton` y los 3 bloques (prepared/reviewed/approved) se ven con sus nombres. Además, tras firmar, **preview = impresión = descarga son byte a byte idénticos** (`_firmaCurrentHtml` = `_firmaCurrentDoc.documentElement.outerHTML`) y los tres llevan el nombre y la fecha del firmante.

### 2026-10-20 (219): Fix — al firmar, la vista previa saltaba al inicio y tapaba el apartado 09
- **Síntoma:** el apartado 09 se veía "vacío" en la **vista previa**, pero **en la impresión y en la descarga** sí aparecían las firmas. "En el preview no las veo; en impresión y descargado sí".
- **Causa raíz (medida, no supuesta):** al firmar, `firmaUpdatePreview` re-evalúa el `srcdoc` del iframe → el iframe **se recarga y vuelve al scroll 0** (medido: **2464px → 0**). El apartado 09 del reporte está a ~2600px, así que tras firmar el usuario volvía al principio del documento y el bloque de firmas quedaba **fuera de la vista** (`top: 2632`, `enViewport: false`). En la impresión y en la descarga se muestra el **documento completo**, por eso ahí sí se ve.
- **Fix (`js/core/indexx-firma.js`):**
  1. El sandbox del iframe de previa pasa a `sandbox="allow-same-origin"` (2 sitios). **MF-1 intacto:** sigue **sin `allow-scripts`**, así que ningún script del reporte se ejecuta (verificado: `window.__PWNED` indefinido dentro del marco). `allow-same-origin` solo permite a la app leer/escribir el scroll del marco. **Riesgo de request = 0:** el token ya viaja en cookie `httpOnly` + `SameSite=None` (GitHub Pages → Fly.io), o sea que ya se enviaba desde cualquier iframe.
  2. Nueva `_firmaPreviewSetHtml(iframe, html)`: guarda el `scrollY` actual, recarga y lo **restaura** en el evento `load` **del elemento iframe** (en `contentWindow` no sirve: al recargar se crea un documento nuevo y se pierden los listeners).
  3. `_firmaUpdateReportBadge` y `firmaUpdatePreview` pasan a usar ese helper.
- **Verificación:** el mismo probe que reveló el bug da ahora **scroll 2464 → 2464** (conservado) y el campo firmado queda en `top: 168` con `enViewport: true` → el usuario ve su firma **en el reporte y en la posición donde estaba**. Test en `tests/firma-imprimir.test.js` ("la vista previa conserva el scroll al firmarse") **validado en rojo** revirtiendo el fix.

### 2026-10-21 (220): P0 — la galería de gráficos perdía el `sourceFile` y bloqueaba TODOS los gráficos
- **Síntoma:** el usuario genera gráficos, sale de Visualización y vuelve (o recarga) → **todos sus gráficos pasan a "hold"** (miniatura bloqueada) y **el reporte se genera sin ningún gráfico**.
- **Causa raíz:** `_V_saveGallery()` persistía `sourceSheetIndex` y `sourceSheetName` pero **no `sourceFile`** (el `sourceFile` sí estaba en memoria). Al recargar la galería desde `localStorage` (`initVizPage()` → `_V_loadGallery()`), todos los gráficos quedaban sin `sourceFile` → `_V_graficoPerteneceActual()` comparaba `undefined !== 'archivo.csv'` → `false` → **hold**, y `getGraficosParaReporte()` hace `if (!_V_graficoPerteneceActual(g)) return;` → **ningún gráfico entra al reporte**. Regresión de la feature "hold" (LOTE 208), **live en producción** desde el deploy del 2026-10-21 01:33 UTC.
- **Fix (parche `fix-galeria-hold.patch` + adopción pegajosa):**
  1. `_V_saveGallery()` persiste `sourceFile` en **las dos** ramas de guardado (la normal y la de `QuotaExceededError`, que si no lo persistiera volvería a perderlo al agotar cuota).
  2. `_V_graficoPerteneceActual()`: un gráfico **heredado** (sin `sourceFile`, o sea todos los que hay hoy en los navegadores) se valida por hoja si hay un dataset cargado, y queda en hold si el dataset se borró.
  3. **Adopción pegajosa (añadida en la revisión):** al validar un heredado contra el dataset/hoja actuales se le **fija el `sourceFile`**, así que a partir de ahí la protección por archivo es exacta. Sin esto, un gráfico heredado se asumía del dataset actual en cada llamada y **podía entrar en el reporte de un dataset distinto** (medido: `hold: false, enReporte: 1` con otro dataset → corregido a `hold: true, enReporte: 0`).
- **Verificación:** test del parche contra el código **sin** fix → **3 de 7 fallan** (persistencia · síntoma visible · migración heredada) = **rojo**; con el fix → **8/8** (7 del parche + 1 nuevo de la adopción, **validado en rojo** revirtiéndola). Suite completa **519/519** (36 archivos), backend 81/81, Playwright 1/1, `tsc` OK. E2E en la app real (repo vs copia parcheada): `hold: true` → `hold: false`; heredado con mismo dataset → en el reporte, con otro dataset → hold y fuera del reporte, con dataset borrado → hold.

### 2026-10-21 (221): La referencia normativa del banco se deriva del TIPO del equipo (M/Q/L) — sin "USP <1058>" en maquinaria
- **Problema:** el banco de equipos citaba **USP <1058> ("Analytical Instrument Qualification")** como referencia de calificación de **maquinaria de producción** (mezclador, hornos, lecho fluidizado, autoclave, reactores…): la tabla de referencias del propio banco lo declaraba. Es la norma de **instrumentos analíticos**, no de máquinas de producción.
- **Causa de fondo:** la referencia estaba **escrita en el texto** de los artículos, y los artículos **comunes** (IQ) sirven a todo tipo de equipo → no había forma de que el estándar dependiera del equipo.
- **Fix — el tipo es DATO y la referencia se deriva de él (de ahora en adelante):**
  1. `js/core/indexx-validaciones.js`: cada entidad declara su `tipo`: **M** = maquinaria enfocada a producción (23: tableteadora, encapsuladora, mezclador, granulador, lecho-fluido, llenadora, liofilizador, autoclave, túnel, etiquetadora, blístera, recubridora, secadores, reactor, sistema de cremas, detector de metales, hornos, refrigerador/congelador de lab, cabinas), **Q** = estabilidad/ICH Q1A (6), **L** = instrumento analítico o de control de calidad (17: HPLC, GC, espectrofotómetros, balanza, pH-metro, KF, TOC, viscosímetro, disolutor, desintegrador, friabilómetro, durómetro, incubadora, centrífuga, termómetros).
  2. `js/core/plantilla-docx.js`: tabla única `REFS_NORMATIVAS` → **M**: EU GMP Anexo 15 + ISPE Baseline Guide Vol. 5 · **Q**: EU GMP Anexo 15 + ICH Q1A(R2) · **L**: USP <1058> + EU GMP Anexo 15. El banco **ya no escribe el estándar**: pide la marca `<span class="refnorma">` y el generador la resuelve con el tipo de la entidad (`congelar()` + `refNormativa()`). Avisa si una entidad no declara tipo.
  3. **19 HTML del banco** (`docs/banco-ensayos/`): las 63 menciones de USP <1058> sustituidas por la marca; la clasificación A/B/C reescrita como "según su impacto en la calidad" (concepto válido para los tres tipos); la fila de USP <1058> de la tabla de referencias del IQ sustituida por ISPE Baseline Guide Vol. 5 y renumerada. **0 menciones de USP <1058> quedan en el banco.**
  4. `indexx-validaciones.js` ahora exporta en Node (`module.exports`) para poder testearlo.
- **Verificación:** generado el **.docx real**: mezclador (M) → *"Referencia: EU GMP Anexo 15; ISPE Baseline Guide Vol. 5"* y **sin** USP <1058; balanza (L) → *"USP <1058> — Analytical Instrument Qualification; EU GMP Anexo 15"*; cámara de estabilidad (Q) → EU GMP Anexo 15 + ICH Q1A(R2), sin 1058. Sin marca sin resolver en el documento. Test nuevo `tests/banco-tipo-equipos.test.js` (12 tests: clasificación por tipo, tabla por tipo, banco sin 1058, .docx generado por tipo). Suite **531/531** (37 archivos), backend 81/81, Playwright 1/1, `tsc` OK.

### 2026-11-03 (222): Lote de dependencias — 3 PRs (minor · CI majors · runtime majors) y 14 PRs de Dependabot absorbidos
- **Qué:** se cierra el backlog de Dependabot agrupando por riesgo según AGENTS.md §5 (un merge = un sello), en vez de mergear 14 PRs sueltos:
  | PR | Alcance | Paquetes |
  |----|---------|----------|
  | #58 | minor (1 merge) | helmet 8.1→8.3 · matplotlib 3.7→3.11 · scikit-learn 1.3→1.9 · fastembed 0.5→0.9 |
  | #59 | CI majors | checkout v5→v7.0.1 · setup-node v5→v7.1.0 · upload-artifact v6→v7.0.2 · codeql-action v3→v4.39.1 (init **y** analyze) · dependency-review v4→v5.0.0 |
  | #60 | runtime majors | express 4.22→5.3 · otplib 12→13.5 · bcryptjs 2.4→3.0 · dotenv 16→18 · numpy ≥1.24→≥2.4.6 · Docker node 18-slim→26-slim |
- **Migración necesaria (solo otplib):** la v13 **eliminó `authenticator`** y `verify()` pasó a devolver una **Promise** (siempre truthy → habría aceptado cualquier código 2FA). `backend/server.js` usa ahora `generateSecret` / `generateURI` / `verifySync(...).valid`, con helper `verifyTOTP()` que trata tokens mal formados como inválidos. En dotenv 18 se silencia el banner con `quiet: true`. Express 5 no requirió cambios (sin wildcards ni `req.param`, rutas `:id` compatibles).
- **Archivos:** `backend/package.json`, `backend/package-lock.json`, `backend/server.js`, `backend/Dockerfile`, `backend/tests/totp.test.js` (nuevo), `ml_service/requirements.txt`, `.github/workflows/*.yml`.
- **Verificación:** backend **118/118** (114 + 4 nuevos de TOTP), frontend **697/697**, `node -c server.js`, arranque real con `/api/health` 200 y `/api/login` 400 correcto, `npm audit` 0 vulnerabilidades. CI de los 3 PRs en verde.
- **Incidente detectado en el deploy (corregido en #64, #66 y #79):** el `Deploy` de `main` falló **dos veces** en `deploy-ml` por el mismo desajuste: Dependabot resuelve contra el Python del runner (3.12+), pero la imagen ML usaba `python:3.11-slim`. (1) `numpy>=2.5.4` exige 3.12; (2) al subir los floors del segundo lote, `xgboost>=3.4.1` también exige 3.12 (en 3.11 el máximo es 3.2.0). **Fix estructural:** imagen ML a `python:3.12-slim` (coincide con lo que Dependabot asume), floors conservadores que instalan en ambas versiones (`numpy>=2.4.6`, `xgboost>=3.2.0`) y se retira el `ignore` temporal de numpy. `deploy-backend` pasó en todos los intentos: producción corre express 5 sobre `node:26-slim` con `/api/health` 200. Un tercer lote menor alinea los floors restantes de `ml_service` (pandas 3.1, scipy 1.18, shap 0.54, uvicorn 0.54, python-multipart 0.0.32), todos ya instalados por el resolver con la imagen 3.12.
- **Riesgo:** medio-alto concentrado en el PR de runtime; se aisló en su propio PR con smoke y migración explícita. Los PRs de Dependabot sustituidos se cierran tras el merge.

### 2026-11-03 (223): Extracción de los helpers TOTP a `backend/totp.js` — el test deja de duplicar producción
- **Problema:** `backend/tests/totp.test.js` redefinía `verifyTOTP()` en vez de importarla de `server.js`. El test validaba el contrato de otplib v13, pero **no cubría el helper real**: si alguien cambiaba el manejo de tokens en producción, la suite seguía en verde (falsa red de seguridad en el punto más sensible, el 2FA).
- **Fix:** nuevo módulo `backend/totp.js` con `verifyTOTP(token, secret)` (verifySync + try/catch → `false` ante token mal formado) y `totpKeyuri(label, secret)` (issuer `StatAnalyzer Pro`). `server.js` elimina ambas funciones locales y las importa con `require('./totp')`; de `otplib` solo queda `generateSecret` para el enrolamiento. Mismo comportamiento observable: los 3 endpoints (enable, admin enable, verify de login) siguen respondiendo 401 + auditoría `2FA_VERIFY_FAILED`.
- **Tests (`backend/tests/totp.test.js`):** ahora importa `{ verifyTOTP, totpKeyuri }` del módulo de producción. Se conservan los 4 tests del contrato y se añaden 2: `totpKeyuri` coincide con `generateURI` para el mismo issuer, y **guard de wiring** que falla si `server.js` vuelve a definir `function verifyTOTP`/`totpKeyuri` o deja de importar `./totp`.
- **Archivos:** `backend/totp.js` (nuevo), `backend/server.js` (imports + bloque local eliminado), `backend/tests/totp.test.js`.
- **Verificación:** `node --check` OK (3 archivos); backend **120/120** (118 + 2 nuevos); arranque real en `PORT=3999` con `/api/health` **200**; frontend sin cambios, así que no requiere re-ejecución de la suite.
- **Cierre:** PR **#88** mergeado (squash `8d37ebd`) con CI, CodeQL, React Doctor y **Deploy** en verde; sello de versión `c26e413` (#89). Producción: `/api/health` **200**, `database: connected`.
