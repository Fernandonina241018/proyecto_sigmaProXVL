// Generado por scripts/extraer-banco.mjs software — NO EDITAR A MANO.
// Fuente: docs/banco-ensayos/software/software-comun.html + docs/banco-ensayos/software/cat3.html + docs/banco-ensayos/software/cat4.html + docs/banco-ensayos/software/cat5.html + docs/banco-ensayos/software/excel.html (versión: SW 2026-11-30 v1 + SW 2026-11-30 v1 + SW 2026-11-30 v1 + SW 2026-11-30 v1 + SW 2026-11-30 v1).
var BancoSoftware = {
 "version": "SW 2026-11-30 v1 + SW 2026-11-30 v1 + SW 2026-11-30 v1 + SW 2026-11-30 v1 + SW 2026-11-30 v1",
 "fases": {
  "DQ": [
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-001 — Inventario, clasificación GAMP y criticidad del sistema",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Identificar el sistema y sus componentes, clasificarlos según GAMP 5 y determinar su impacto GxP antes de definir el enfoque de validación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Inventariar el sistema, sus componentes, interfaces y proveedores.<br>\n  2) Clasificar cada componente como Cat 1, 3, 4 o 5 y registrar la justificación.<br>\n  3) Evaluar el impacto en seguridad del paciente, calidad del producto y integridad de datos.<br>\n  4) Definir la criticidad y el nivel de rigor de validación proporcional al riesgo.<br>\n  5) Aprobar el inventario y la clasificación con el responsable técnico."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El inventario cubre el 100 % de los componentes e interfaces del sistema.<br>\n  Cada componente tiene categoría GAMP y justificación documentada.<br>\n  La criticidad y el rigor de validación están aprobados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario y clasificación GAMP.<br>\n  - Matriz de criticidad y justificación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ICH Q9(R1) — Quality Risk Management. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-002 — URS y criterios de aceptación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir los requisitos de usuario y los criterios de aceptación verificables que gobiernan la validación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Relevar los requisitos funcionales, de datos, seguridad, interfaces y desempeño.<br>\n  2) Asignar identificador único y prioridad a cada requisito.<br>\n  3) Definir criterios de aceptación medibles y verificables para cada requisito.<br>\n  4) Identificar requisitos regulados y su impacto en Part 11/Annex 11.<br>\n  5) Aprobar la URS con el process owner y calidad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Cada requisito tiene identificador, prioridad y criterio de aceptación verificable.<br>\n  Los requisitos regulados están identificados y aprobados.<br>\n  La URS está aprobada antes de diseñar o configurar."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - URS aprobada.<br>\n  - Matriz de criterios de aceptación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-003 — Evaluación de riesgo y controles",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Aplicar gestión de riesgo durante el ciclo de vida para identificar funciones y datos críticos y definir controles proporcionales."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar funciones, datos e interfaces que impactan en GxP.<br>\n  2) Evaluar severidad, probabilidad y detectabilidad con el método aprobado.<br>\n  3) Definir controles técnicos y de proceso para cada riesgo.<br>\n  4) Trazar cada control a una prueba o evidencia.<br>\n  5) Aprobar el riesgo residual y su aceptación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las funciones y datos críticos está evaluado.<br>\n  Cada control tiene prueba o evidencia asociada.<br>\n  El riesgo residual está aceptado y aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Evaluación de riesgo.<br>\n  - Matriz de controles y pruebas."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>ICH Q9(R1) — Quality Risk Management. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-004 — Evaluación del proveedor o del proceso de desarrollo",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que el proveedor o el proceso interno de desarrollo tiene capacidad, calidad y soporte para el uso previsto."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar el sistema de calidad, certificaciones y proceso de desarrollo.<br>\n  2) Revisar seguridad, soporte, SLA, gestión de versiones y avisos.<br>\n  3) Para desarrollo interno, revisar el SDLC, revisión de código y pruebas.<br>\n  4) Registrar brechas y controles compensatorios.<br>\n  5) Aprobar la evaluación y el nivel de auditoría."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El proveedor o proceso cumple los requisitos aprobados.<br>\n  Las brechas tienen control, responsable y plazo.<br>\n  La evaluación está aprobada y es trazable."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Cuestionario o auditoría de proveedor.<br>\n  - Evidencia del proceso de desarrollo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. PIC/S PI 011-3 — Good Practices for Computerised Systems in Regulated GxP Environments (2007)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-005 — Especificación funcional y de diseño",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Documentar cómo el sistema implementa cada requisito de usuario, incluyendo datos, interfaces, seguridad y controles."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Elaborar la especificación funcional a partir de la URS.<br>\n  2) Elaborar la especificación de diseño para componentes Cat 4/5.<br>\n  3) Documentar reglas de negocio, cálculos, datos e interfaces.<br>\n  4) Revisar y aprobar con los responsables funcionales y técnicos.<br>\n  5) Registrar decisiones de diseño y desviaciones."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La especificación cubre el 100 % de los requisitos críticos.<br>\n  Las reglas de negocio, cálculos e interfaces están documentados.<br>\n  Las decisiones y desviaciones están aprobadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Especificación funcional.<br>\n  - Especificación de diseño."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ASTM E2500 — Specification, Design, and Verification of Pharmaceutical and Biomanufacturing Systems (si aplica)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-006 — Trazabilidad URS → especificación → prueba",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Asegurar que cada requisito de usuario tiene especificación, control y prueba asociada, sin requisitos huérfanos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Construir la matriz URS → FS → DS → prueba.<br>\n  2) Identificar requisitos sin especificación o pruebas sin requisito.<br>\n  3) Registrar brechas y cerrarlas antes de configurar o desarrollar.<br>\n  4) Verificar la cobertura de requisitos regulados y críticos.<br>\n  5) Aprobar la matriz con el responsable técnico."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  0 requisitos URS sin trazabilidad.<br>\n  0 especificaciones o pruebas sin requisito de origen.<br>\n  Las brechas están cerradas o aprobadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Matriz de trazabilidad.<br>\n  - Lista de brechas y cierre."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-007",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-007 — Plan de validación y estrategia de pruebas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir alcance, fases, roles, entregables, estrategia de pruebas y manejo de desviaciones antes de ejecutar."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir alcance, fases y criterios de entrada/salida.<br>\n  2) Definir estrategia de pruebas por riesgo y categoría.<br>\n  3) Asignar roles, responsabilidades y aprobadores.<br>\n  4) Definir manejo de desviaciones, cambios y evidencia.<br>\n  5) Aprobar el plan antes de la ejecución."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El plan cubre todas las fases aplicables y requisitos críticos.<br>\n  Roles, entregables y criterios están aprobados.<br>\n  El manejo de desviaciones y cambios está definido."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de validación.<br>\n  - Matriz de roles y entregables."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-008",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-008 — Requisitos de datos e integridad (ALCOA+)",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir los requisitos de datos, metadatos, integridad, retención y archivo para el sistema."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar datos GxP, metadatos y registros requeridos.<br>\n  2) Definir reglas ALCOA+ y controles de integridad.<br>\n  3) Definir retención, archivo, recuperación y disposición.<br>\n  4) Definir revisión de datos y audit trail.<br>\n  5) Aprobar los requisitos con calidad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los datos GxP está inventariado.<br>\n  Las reglas ALCOA+ y retención están aprobadas.<br>\n  Los controles de integridad están trazados a pruebas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario de datos.<br>\n  - Requisitos de integridad y retención."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>MHRA — GxP Data Integrity Guidance and Definitions (2018). WHO TRS 996 Anexo 5 — Guidance on good data and record management practices (2016). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-009",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-009 — Requisitos de seguridad, accesos y firmas electrónicas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir autenticación, autorización, segregación de funciones, firmas electrónicas y controles de seguridad."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir roles, permisos y segregación de funciones.<br>\n  2) Definir autenticación, sesión, bloqueo y gestión de secretos.<br>\n  3) Definir firmas electrónicas y su ligadura a registros.<br>\n  4) Definir requisitos de seguridad de la plataforma y monitoreo.<br>\n  5) Aprobar la matriz de accesos y los requisitos."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La matriz de roles y SoD está aprobada.<br>\n  Los requisitos de firmas cumplen Part 11/Annex 11.<br>\n  Los controles de seguridad están trazados a pruebas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Matriz de roles y SoD.<br>\n  - Requisitos de seguridad y firmas."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-010",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-010 — Requisitos de interfaces, migración y reportes",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir interfaces, migración de datos, reportes y salidas, con criterios de integridad y reconciliación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Inventariar interfaces, formatos, frecuencia y responsables.<br>\n  2) Definir estrategia de migración, corte y reconciliación.<br>\n  3) Definir reportes, consultas y salidas reguladas.<br>\n  4) Definir manejo de errores y reproceso.<br>\n  5) Aprobar los requisitos y criterios de aceptación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las interfaces y reportes críticos está inventariado.<br>\n  La migración y reconciliación están definidas.<br>\n  Los criterios de aceptación son verificables."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario de interfaces.<br>\n  - Plan de migración y reconciliación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-011",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-011 — Requisitos de infraestructura, backup y continuidad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir la infraestructura, el respaldo, la restauración y la continuidad necesarios para el uso previsto."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir servidores, almacenamiento, red y servicios.<br>\n  2) Definir backup, retención y restauración.<br>\n  3) Definir RTO/RPO y plan de continuidad.<br>\n  4) Definir monitoreo, alarmas y sincronización horaria.<br>\n  5) Aprobar los requisitos de infraestructura."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La infraestructura cumple los requisitos del sistema.<br>\n  Backup, restauración y continuidad están definidos.<br>\n  RTO/RPO y monitoreo están aprobados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Requisitos de infraestructura.<br>\n  - Plan de backup y continuidad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-COM-012",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-COM-012 — Plan de cambio, revisión periódica y retiro",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir cómo se mantendrá el estado validado y cómo se retirará o transferirá el sistema."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir control de cambios y evaluación de impacto.<br>\n  2) Definir revisión periódica y criterios de revalidación.<br>\n  3) Definir gestión de parches y actualizaciones.<br>\n  4) Definir retiro, archivo y transferencia de datos.<br>\n  5) Aprobar el plan con calidad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El control de cambios y la revisión periódica están definidos.<br>\n  Los criterios de revalidación son proporcionales al riesgo.<br>\n  El retiro y la retención de datos están aprobados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de cambio y revisión.<br>\n  - Plan de retiro y archivo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. ICH Q10 — Pharmaceutical Quality System."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C3-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C3-001 — Gap analysis URS vs producto estándar",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Comparar los requisitos de usuario con las funciones estándar del producto y documentar las brechas."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Cotejar la URS contra la documentación y las funciones estándar.<br>\n  2) Identificar funciones no cubiertas y workarounds.<br>\n  3) Evaluar el impacto de cada brecha en GxP.<br>\n  4) Definir controles o cambios de proceso.<br>\n  5) Aprobar la adecuación del producto."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los requisitos críticos está cubierto o con control aprobado.<br>\n  Las brechas tienen justificación y aprobación."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Gap analysis URS vs producto.<br>\n  - Lista de brechas y controles."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C3-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C3-002 — Documentación, certificaciones y avisos del proveedor",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que el proveedor entrega documentación, certificaciones y avisos de seguridad para el uso previsto."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar manuales, release notes y documentación de validación.<br>\n  2) Verificar certificaciones y sistema de calidad del proveedor.<br>\n  3) Verificar el canal de avisos de seguridad y parches.<br>\n  4) Registrar el SLA y los contactos de soporte.<br>\n  5) Aprobar el expediente del proveedor."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La documentación cubre instalación, operación y soporte.<br>\n  Los avisos de seguridad y parches tienen canal definido.<br>\n  El SLA y los contactos están aprobados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Expediente del proveedor.<br>\n  - SLA y contactos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C3-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C3-003 — Ciclo de vida y soporte del producto estándar",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Evaluar la vigencia, el soporte y el ciclo de vida del producto estándar."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la versión y la fecha de fin de soporte.<br>\n  2) Revisar la política de actualizaciones y compatibilidad.<br>\n  3) Evaluar el riesgo de obsolescencia.<br>\n  4) Definir el plan de actualización o reemplazo.<br>\n  5) Aprobar el ciclo de vida."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La versión es soportada por el proveedor.<br>\n  El riesgo de obsolescencia está evaluado.<br>\n  El plan de actualización o reemplazo está aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Evaluación de ciclo de vida.<br>\n  - Plan de actualización."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C3-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C3-004 — Requisitos de software de equipo/embebido",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir los requisitos del software embebido, firmware, PLC/HMI y su integración con el equipo."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar firmware, PLC, HMI y controladores.<br>\n  2) Definir requisitos de I/O, sensores, actuadores y lazos.<br>\n  3) Definir requisitos de alarmas, interlocks y seguridad.<br>\n  4) Definir requisitos de datos, hora y comunicaciones.<br>\n  5) Aprobar los requisitos del software de equipo."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los componentes embebidos está inventariado.<br>\n  Los requisitos de I/O, alarmas e interlocks están definidos.<br>\n  Los requisitos de datos y comunicaciones están aprobados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario embebido.<br>\n  - Requisitos de software de equipo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C3-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C3-005 — Matriz de funciones estándar y uso previsto",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Trazar las funciones estándar del producto a los requisitos y al uso previsto."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar las funciones estándar relevantes.<br>\n  2) Trazar cada función a la URS y al proceso.<br>\n  3) Identificar funciones no usadas y su justificación.<br>\n  4) Definir las pruebas de aceptación.<br>\n  5) Aprobar la matriz."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las funciones críticas están trazadas a la URS.<br>\n  Las funciones no usadas están justificadas.<br>\n  Las pruebas de aceptación están definidas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Matriz función-requisito.<br>\n  - Plan de pruebas de aceptación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C3-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C3-006 — Plan de actualizaciones, parches y reinstalación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir cómo se evaluarán, probarán y aplicarán las actualizaciones y parches del proveedor."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el canal de recepción de parches y avisos.<br>\n  2) Definir la evaluación de impacto y la regresión.<br>\n  3) Definir el respaldo y la reinstalación.<br>\n  4) Definir la aprobación y la comunicación.<br>\n  5) Aprobar el plan."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Todo parche tiene evaluación de impacto.<br>\n  La regresión y el rollback están definidos.<br>\n  La aprobación y comunicación están asignadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de parches.<br>\n  - Matriz de impacto y regresión."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C4-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C4-001 — Especificación de configuración y trazabilidad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Documentar la configuración que implementa cada requisito y su trazabilidad."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar los ítems de configuración (customizing, parámetros, reglas).<br>\n  2) Trazar URS → configuración → prueba.<br>\n  3) Documentar valores, tablas y dependencias.<br>\n  4) Registrar decisiones y desviaciones.<br>\n  5) Aprobar la especificación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los requisitos críticos tiene configuración trazada.<br>\n  Los valores y dependencias están documentados.<br>\n  Las desviaciones están aprobadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Especificación de configuración.<br>\n  - Matriz de trazabilidad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C4-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C4-002 — Diseño de procesos de negocio (SAP S/4HANA)",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Diseñar los procesos de negocio que el ERP soporta y sus controles GxP."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar los procesos y módulos afectados (FI/CO, MM, SD, PP, QM, etc.).<br>\n  2) Documentar el flujo actual y el flujo en el sistema.<br>\n  3) Definir controles, aprobaciones y puntos críticos.<br>\n  4) Definir los casos de prueba end-to-end.<br>\n  5) Aprobar el diseño de procesos."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los procesos críticos están documentados y aprobados.<br>\n  Los controles y aprobaciones están definidos.<br>\n  Los casos end-to-end están trazados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Diseño de procesos.<br>\n  - Matriz de controles."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ICH Q9(R1) — Quality Risk Management. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C4-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C4-003 — Diseño de roles, autorizaciones y SoD",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Diseñar roles y autorizaciones con segregación de funciones para evitar conflictos de interés."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar funciones y transacciones críticas.<br>\n  2) Diseñar roles y autorizaciones por puesto.<br>\n  3) Detectar conflictos de segregación de funciones.<br>\n  4) Definir controles compensatorios.<br>\n  5) Aprobar la matriz de roles."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La matriz de roles cubre el 100 % de los puestos.<br>\n  Los conflictos de SoD están resueltos o controlados.<br>\n  La matriz está aprobada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Matriz de roles y autorizaciones.<br>\n  - Análisis de SoD."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C4-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C4-004 — Diseño de datos maestros y migración",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir los datos maestros, su origen, calidad, migración y reconciliación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Inventariar datos maestros y tablas.<br>\n  2) Definir reglas de calidad y valores permitidos.<br>\n  3) Definir la estrategia de migración y corte.<br>\n  4) Definir la reconciliación y los criterios de aceptación.<br>\n  5) Aprobar los datos y la migración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los datos maestros críticos está inventariado.<br>\n  Las reglas de calidad y reconciliación están definidas.<br>\n  El plan de migración está aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario de datos maestros.<br>\n  - Plan de migración y reconciliación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018). GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C4-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C4-005 — Diseño de interfaces, IDocs/APIs y reportes",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir las interfaces, IDocs/APIs, reportes y salidas del ERP."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Inventariar interfaces, IDocs, APIs y archivos.<br>\n  2) Definir formatos, frecuencia y responsables.<br>\n  3) Definir reportes y salidas reguladas.<br>\n  4) Definir manejo de errores y reproceso.<br>\n  5) Aprobar el diseño."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las interfaces y reportes críticos está inventariado.<br>\n  Los formatos y criterios están definidos.<br>\n  El manejo de errores está aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario de interfaces.<br>\n  - Especificación de reportes."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C4-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C4-006 — Plan de transportes y control de cambios",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir el control de transportes, cambios y regresión de la configuración."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el flujo de transportes y ambientes.<br>\n  2) Definir la evaluación de impacto y aprobación.<br>\n  3) Definir la regresión por cambio.<br>\n  4) Definir el rollback y la evidencia.<br>\n  5) Aprobar el plan."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Todo cambio tiene evaluación y aprobación.<br>\n  La regresión y el rollback están definidos.<br>\n  El flujo de transportes está controlado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de transportes.<br>\n  - Matriz de cambios y regresión."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C5-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C5-001 — Especificación funcional y de diseño",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Documentar la especificación funcional y de diseño y su trazabilidad con la URS."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Elaborar la especificación funcional (FS).<br>\n  2) Elaborar la especificación de diseño (DS) y arquitectura.<br>\n  3) Trazar URS → FS → DS.<br>\n  4) Registrar decisiones de diseño.<br>\n  5) Aprobar las especificaciones."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los requisitos críticos está trazado.<br>\n  La arquitectura y las decisiones están documentadas.<br>\n  Las especificaciones están aprobadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - FS/DS.<br>\n  - Matriz de trazabilidad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ASTM E2500 — Specification, Design, and Verification of Pharmaceutical and Biomanufacturing Systems (si aplica). FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C5-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C5-002 — Arquitectura, componentes y dependencias",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Documentar la arquitectura, los componentes y las dependencias del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir la arquitectura y los componentes.<br>\n  2) Inventariar librerías, servicios y dependencias.<br>\n  3) Evaluar el impacto de las dependencias en GxP y seguridad.<br>\n  4) Definir los controles de versiones y licencias.<br>\n  5) Aprobar la arquitectura."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La arquitectura cubre los requisitos críticos.<br>\n  Las dependencias están inventariadas y evaluadas.<br>\n  Los controles de versión y licencia están definidos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Documento de arquitectura.<br>\n  - Inventario de dependencias."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C5-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C5-003 — Revisión de código y análisis estático",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir y ejecutar la revisión de código y el análisis estático de las funciones críticas."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el alcance y los criterios de revisión.<br>\n  2) Ejecutar la revisión de código.<br>\n  3) Ejecutar el análisis estático.<br>\n  4) Registrar hallazgos y correcciones.<br>\n  5) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las funciones críticas tienen revisión de código.<br>\n  Los hallazgos críticos están cerrados.<br>\n  El análisis estático no tiene hallazgos críticos abiertos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de revisión de código.<br>\n  - Resultados de análisis estático."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C5-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C5-004 — Plan de pruebas unitarias, integración y sistema",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir la estrategia y los casos de prueba para el software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir la estrategia por nivel de prueba.<br>\n  2) Definir los casos unitarios, de integración y de sistema.<br>\n  3) Definir los datos y criterios de aceptación.<br>\n  4) Definir la cobertura de funciones críticas.<br>\n  5) Aprobar el plan de pruebas."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La estrategia cubre las funciones críticas.<br>\n  Los casos y criterios están definidos.<br>\n  La cobertura es proporcional al riesgo."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de pruebas.<br>\n  - Matriz de cobertura."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022). FDA — General Principles of Software Validation (2002), si aplica."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C5-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C5-005 — Diseño de seguridad y gestión de secretos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir los controles de seguridad, autenticación, autorización y gestión de secretos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir autenticación, autorización y sesión.<br>\n  2) Definir la gestión de secretos y credenciales.<br>\n  3) Definir el cifrado y la protección de datos.<br>\n  4) Definir el registro y monitoreo de seguridad.<br>\n  5) Aprobar el diseño de seguridad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los controles de seguridad cubren los requisitos.<br>\n  Los secretos y credenciales están gestionados.<br>\n  El cifrado y el monitoreo están definidos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Diseño de seguridad.<br>\n  - Matriz de controles."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). ISO/IEC 27001 — Information security management (si aplica). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-C5-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-C5-006 — Plan de build, despliegue y reproducibilidad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir el build, el despliegue y la reproducibilidad del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el pipeline de build y sus dependencias.<br>\n  2) Definir el versionado y los artefactos.<br>\n  3) Definir el despliegue y la configuración.<br>\n  4) Definir la reproducibilidad y la firma de artefactos.<br>\n  5) Aprobar el plan."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El build es reproducible y versionado.<br>\n  Los artefactos y el despliegue están definidos.<br>\n  La firma o verificación de artefactos está prevista."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de build y despliegue.<br>\n  - Inventario de artefactos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022). ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-EX-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-EX-001 — Propósito, alcance y análisis de riesgo de la hoja",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Documentar el propósito, alcance y riesgos de la hoja de cálculo."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el propósito y el alcance.<br>\n  2) Identificar usuarios, datos y decisiones afectadas.<br>\n  3) Evaluar el riesgo de error e impacto GxP.<br>\n  4) Definir controles y criterios de aceptación.<br>\n  5) Aprobar el diseño."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El propósito y el alcance están definidos.<br>\n  Los riesgos y controles están evaluados.<br>\n  Los criterios de aceptación están aprobados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Diseño de la hoja.<br>\n  - Análisis de riesgo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications. ICH Q9(R1) — Quality Risk Management."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-EX-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-EX-002 — Entradas, salidas y fórmulas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Documentar las entradas, salidas y fórmulas de la hoja."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar entradas y salidas.<br>\n  2) Documentar cada fórmula y su fuente.<br>\n  3) Identificar celdas críticas y dependencias.<br>\n  4) Definir los datos de prueba.<br>\n  5) Aprobar el diseño."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las fórmulas críticas está documentado.<br>\n  Las entradas, salidas y dependencias están claras.<br>\n  Los datos de prueba están definidos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Especificación de entradas/salidas.<br>\n  - Inventario de fórmulas."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-EX-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-EX-003 — Especificación de cálculos y fuente de datos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Especificar los cálculos, unidades, redondeos y fuentes de datos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Documentar cada cálculo y su base.<br>\n  2) Definir unidades, redondeos y tolerancias.<br>\n  3) Definir la fuente y vigencia de los datos.<br>\n  4) Definir la reconciliación con el cálculo independiente.<br>\n  5) Aprobar la especificación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los cálculos y unidades están definidos.<br>\n  Las fuentes y la vigencia son trazables.<br>\n  La reconciliación está prevista."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Especificación de cálculos.<br>\n  - Matriz de fuentes."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>MHRA — GxP Data Integrity Guidance and Definitions (2018). ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-EX-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-EX-004 — Protecciones y validaciones",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir las protecciones de celdas/hojas y las validaciones de entrada."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar celdas de entrada y cálculo.<br>\n  2) Definir protecciones y contraseñas.<br>\n  3) Definir validaciones, listas y rangos.<br>\n  4) Definir el control de cambios de la hoja.<br>\n  5) Aprobar las protecciones."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las celdas críticas están protegidas.<br>\n  Las validaciones cubren las entradas críticas.<br>\n  El control de cambios está definido."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Matriz de protecciones.<br>\n  - Especificación de validaciones."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-EX-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-EX-005 — Versiones, almacenamiento y acceso",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir el versionado, almacenamiento, acceso y distribución de la hoja."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el esquema de versiones.<br>\n  2) Definir la ubicación y el respaldo.<br>\n  3) Definir los permisos de acceso.<br>\n  4) Definir el canal de distribución.<br>\n  5) Aprobar el control."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El versionado y la ubicación están definidos.<br>\n  Los permisos y el respaldo están definidos.<br>\n  La distribución está controlada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Esquema de versiones.<br>\n  - Matriz de accesos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-DQ-EX-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-DQ-EX-006 — Plan de verificación y criterios",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Definir el plan de verificación, los casos y los criterios de aceptación de la hoja."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir los casos de verificación.<br>\n  2) Definir datos de entrada y resultados esperados.<br>\n  3) Definir el cálculo independiente.<br>\n  4) Definir los criterios y la evidencia.<br>\n  5) Aprobar el plan."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los casos cubren las fórmulas y entradas críticas.<br>\n  Los resultados esperados están definidos.<br>\n  Los criterios y la evidencia están aprobados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de verificación.<br>\n  - Casos y criterios."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   }
  ],
  "IQ": [
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-001 — Infraestructura y entorno",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la infraestructura instalada coincide con la especificación aprobada y soporta el sistema."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Inventariar servidores, almacenamiento, red y servicios.<br>\n  2) Verificar capacidad, redundancia y aislamiento.<br>\n  3) Verificar sistema operativo, base de datos y middleware.<br>\n  4) Registrar versiones y configuración.<br>\n  5) Aprobar el entorno instalado."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La infraestructura coincide con la especificación.<br>\n  Las versiones y configuración están registradas.<br>\n  La capacidad y redundancia son suficientes."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario de infraestructura.<br>\n  - Registro de configuración."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-002 — Instalación, versión y build",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Confirmar que la versión, build, instalador y hash corresponden a la versión aprobada."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Registrar versión, build, instalador y hash.<br>\n  2) Cotejar contra la especificación aprobada.<br>\n  3) Verificar el procedimiento de instalación.<br>\n  4) Registrar el entorno y los componentes instalados.<br>\n  5) Aprobar la instalación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La versión y el build coinciden con la aprobada.<br>\n  El hash o instalador coincide cuando aplica.<br>\n  La instalación siguió el procedimiento aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de instalación y versión.<br>\n  - Evidencia de hash o instalador."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-003 — Línea base de configuración",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la configuración instalada coincide con la línea base aprobada y está bajo control."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Exportar o registrar la configuración.<br>\n  2) Comparar con la línea base aprobada.<br>\n  3) Registrar diferencias y su disposición.<br>\n  4) Verificar el control de versiones de configuración.<br>\n  5) Aprobar la línea base."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La configuración coincide con la línea base.<br>\n  Las diferencias están justificadas y aprobadas.<br>\n  La configuración está bajo control de cambios."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Línea base de configuración.<br>\n  - Comparación y diferencias."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-004 — Identidades, roles y mínimo privilegio",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la gestión de identidades, roles, permisos y segregación de funciones instalada."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar usuarios, roles y permisos.<br>\n  2) Verificar la matriz de accesos aprobada.<br>\n  3) Verificar autenticación, sesión y bloqueo.<br>\n  4) Verificar la segregación de funciones.<br>\n  5) Aprobar la configuración de accesos."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los roles y permisos coinciden con la matriz aprobada.<br>\n  La autenticación, sesión y bloqueo están configurados.<br>\n  La segregación de funciones se aplica."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Matriz de accesos.<br>\n  - Configuración de autenticación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-005 — Audit trail y sincronización horaria",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que el audit trail está activo, es inmutable y usa una hora confiable."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la configuración del audit trail.<br>\n  2) Verificar usuario, fecha/hora, valor anterior y nuevo.<br>\n  3) Verificar la inmutabilidad y la retención.<br>\n  4) Verificar la sincronización horaria y zona horaria.<br>\n  5) Aprobar la configuración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El audit trail está activo y registra los atributos requeridos.<br>\n  El registro es inmutable y tiene retención definida.<br>\n  La hora es confiable y sincronizada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Configuración del audit trail.<br>\n  - Evidencia de sincronización horaria."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-006 — Firmas electrónicas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las firmas electrónicas están configuradas con los atributos y la ligadura requeridos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar usuarios y roles autorizados para firmar.<br>\n  2) Verificar nombre, fecha/hora y significado de la firma.<br>\n  3) Verificar la ligadura al registro firmado.<br>\n  4) Verificar que no se puede reutilizar ni transferir.<br>\n  5) Aprobar la configuración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las firmas incluyen nombre, fecha/hora y significado.<br>\n  La firma está ligada al registro.<br>\n  No se puede reutilizar ni transferir."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Configuración de firmas.<br>\n  - Evidencia de ligadura."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-007",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-007 — Interfaces y conectividad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las interfaces y la conectividad instaladas coinciden con la especificación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar cada interfaz, protocolo y credencial.<br>\n  2) Verificar conectividad y manejo de errores.<br>\n  3) Verificar logs y monitoreo de interfaces.<br>\n  4) Registrar parámetros y versiones.<br>\n  5) Aprobar las interfaces."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las interfaces coinciden con la especificación.<br>\n  La conectividad y el manejo de errores funcionan.<br>\n  Los logs y el monitoreo están activos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de interfaces.<br>\n  - Prueba de conectividad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-008",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-008 — Migración y carga de datos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la carga o migración de datos, su reconciliación y la integridad de los datos migrados."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar el plan de migración y el corte.<br>\n  2) Cargar o migrar los datos.<br>\n  3) Reconciliar conteos, totales y valores críticos.<br>\n  4) Verificar la integridad y el audit trail de la migración.<br>\n  5) Aprobar la migración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos migrados están completos y reconciliados.<br>\n  La integridad se mantiene en valor y significado.<br>\n  La migración está documentada y aprobada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de migración.<br>\n  - Reconciliación de datos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018). GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-009",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-009 — Backup, restauración y continuidad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el respaldo, la restauración y la continuidad instalados."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la programación y retención de respaldos.<br>\n  2) Ejecutar una restauración de prueba.<br>\n  3) Verificar la integridad de los datos restaurados.<br>\n  4) Verificar el plan de continuidad y las alarmas.<br>\n  5) Aprobar el backup y la restauración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La restauración de prueba es exitosa.<br>\n  Los datos restaurados son íntegros.<br>\n  La continuidad y las alarmas están configuradas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de backup y restauración.<br>\n  - Plan de continuidad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-010",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-010 — Hardening, parches y seguridad de la plataforma",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el endurecimiento, los parches y los controles de seguridad de la plataforma."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar el hardening del sistema operativo y servicios.<br>\n  2) Verificar parches y versiones de seguridad.<br>\n  3) Verificar antivirus, firewall y monitoreo.<br>\n  4) Verificar la gestión de secretos y cuentas de servicio.<br>\n  5) Aprobar la configuración de seguridad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La plataforma está endurecida según la especificación.<br>\n  Los parches de seguridad están aplicados o evaluados.<br>\n  Los controles de seguridad están activos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de hardening.<br>\n  - Evidencia de parches y monitoreo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>ISO/IEC 27001 — Information security management (si aplica). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-011",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-011 — Documentación, SOPs y capacitación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la documentación, los procedimientos y la capacitación están disponibles antes de la operación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar manuales, guías y documentación técnica.<br>\n  2) Verificar SOPs de operación, backup, incidentes y cambio.<br>\n  3) Verificar la capacitación de usuarios y administradores.<br>\n  4) Verificar el registro de lectura y competencia.<br>\n  5) Aprobar la documentación y la capacitación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La documentación cubre instalación, operación y soporte.<br>\n  Los SOPs están aprobados y disponibles.<br>\n  La capacitación está registrada y es competente."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Expediente de documentación.<br>\n  - Registro de capacitación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-COM-012",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-COM-012 — Registros de instalación y trazabilidad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Consolidar la evidencia de instalación, configuración y verificación con trazabilidad completa."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Reunir registros de instalación, versión y configuración.<br>\n  2) Verificar la firma y fecha de cada registro.<br>\n  3) Verificar la trazabilidad a la URS y al plan.<br>\n  4) Verificar la gestión de desviaciones de IQ.<br>\n  5) Aprobar el cierre de IQ."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los registros está completo y firmado.<br>\n  La trazabilidad a URS y plan está completa.<br>\n  Las desviaciones de IQ están cerradas o aprobadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Legajo de IQ.<br>\n  - Matriz de trazabilidad de IQ."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C3-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C3-001 — Instalación estándar y verificación de versión/hash",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la instalación se ejecutó según el procedimiento estándar y que la versión/hash coinciden."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar o revisar la instalación estándar.<br>\n  2) Registrar versión, build y hash.<br>\n  3) Verificar que no hay personalizaciones.<br>\n  4) Registrar el entorno y los componentes.<br>\n  5) Aprobar la instalación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La instalación coincide con el procedimiento del proveedor.<br>\n  La versión y el hash coinciden con la aprobada.<br>\n  No hay personalizaciones no aprobadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de instalación estándar.<br>\n  - Evidencia de versión/hash."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C3-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C3-002 — Configuración permitida y desviaciones",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que solo se aplicaron configuraciones estándar permitidas y que las desviaciones están controladas."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar la configuración aplicada.<br>\n  2) Comparar con la configuración estándar aprobada.<br>\n  3) Registrar desviaciones y justificación.<br>\n  4) Verificar el control de cambios.<br>\n  5) Aprobar la configuración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La configuración está dentro de lo permitido.<br>\n  Toda desviación está justificada y aprobada.<br>\n  El control de cambios está aplicado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de configuración.<br>\n  - Desviaciones aprobadas."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C3-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C3-003 — Inventario de hardware y firmware del equipo",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el hardware, firmware y versiones del equipo y su compatibilidad."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Inventariar hardware, firmware y versiones.<br>\n  2) Verificar compatibilidad con el software.<br>\n  3) Registrar números de serie y ubicación.<br>\n  4) Verificar la documentación del fabricante.<br>\n  5) Aprobar el inventario."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El inventario está completo y actualizado.<br>\n  Las versiones son compatibles.<br>\n  La documentación del fabricante está disponible."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario de hardware/firmware."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C3-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C3-004 — Verificación de I/O, sensores y actuadores",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la conexión y respuesta de entradas, salidas, sensores y actuadores del equipo."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar cada entrada y salida contra el plano.<br>\n  2) Verificar sensores y su calibración.<br>\n  3) Verificar actuadores y su respuesta.<br>\n  4) Registrar puntos no conformes.<br>\n  5) Aprobar la verificación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los puntos críticos está verificado.<br>\n  Los sensores y actuadores responden según la especificación.<br>\n  Los no conformes están resueltos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de I/O y sensores."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C3-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C3-005 — Verificación de alarmas e interlocks del equipo",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las alarmas, interlocks y paradas de seguridad están configurados y activos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar alarmas e interlocks críticos.<br>\n  2) Provocar cada alarma e interlock.<br>\n  3) Verificar la acción de seguridad y el registro.<br>\n  4) Verificar la recuperación.<br>\n  5) Aprobar la verificación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las alarmas e interlocks críticos actúa.<br>\n  La acción de seguridad es la especificada.<br>\n  Las alarmas quedan registradas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de alarmas e interlocks."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C3-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C3-006 — Licencias, garantía y soporte",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar licencias, garantía, soporte y acceso a actualizaciones del producto."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Registrar licencias y vencimientos.<br>\n  2) Verificar la garantía y el SLA.<br>\n  3) Verificar el acceso al portal de soporte.<br>\n  4) Registrar contactos y escalamiento.<br>\n  5) Aprobar el soporte."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las licencias están vigentes y registradas.<br>\n  La garantía y el SLA están documentados.<br>\n  El soporte y el escalamiento están disponibles."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de licencias.<br>\n  - SLA y contactos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C4-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C4-001 — Línea base de configuración",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la configuración instalada coincide con la línea base aprobada."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Exportar o registrar la configuración.<br>\n  2) Comparar con la línea base aprobada.<br>\n  3) Registrar diferencias y su disposición.<br>\n  4) Verificar el control de versiones.<br>\n  5) Aprobar la línea base."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La configuración coincide con la línea base.<br>\n  Las diferencias están justificadas y aprobadas.<br>\n  El control de versiones está aplicado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Línea base de configuración.<br>\n  - Comparación y diferencias."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C4-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C4-002 — Roles, autorizaciones y SoD",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la configuración de roles, autorizaciones y segregación de funciones."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar roles y autorizaciones instaladas.<br>\n  2) Comparar con la matriz aprobada.<br>\n  3) Verificar conflictos de SoD.<br>\n  4) Verificar usuarios y cuentas técnicas.<br>\n  5) Aprobar la configuración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los roles coinciden con la matriz aprobada.<br>\n  Los conflictos de SoD están controlados.<br>\n  Las cuentas técnicas están justificadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Matriz de roles instalada.<br>\n  - Reporte de SoD."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C4-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C4-003 — Carga de datos maestros y reconciliación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la carga de datos maestros y su reconciliación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Cargar los datos maestros según el plan.<br>\n  2) Reconciliar conteos, totales y valores críticos.<br>\n  3) Verificar duplicados, nulos y truncamientos.<br>\n  4) Verificar el audit trail de la carga.<br>\n  5) Aprobar la carga."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos están completos y reconciliados.<br>\n  No hay duplicados ni valores inválidos.<br>\n  La carga está documentada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de carga.<br>\n  - Reconciliación de datos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C4-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C4-004 — Interfaces, IDocs y APIs",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la configuración y conectividad de interfaces, IDocs y APIs."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar cada interfaz y sus parámetros.<br>\n  2) Verificar conectividad y credenciales.<br>\n  3) Probar envío/recepción y errores.<br>\n  4) Verificar logs y monitoreo.<br>\n  5) Aprobar las interfaces."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las interfaces coinciden con la especificación.<br>\n  La conectividad y el manejo de errores funcionan.<br>\n  Los logs están activos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de interfaces.<br>\n  - Prueba de conectividad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C4-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C4-005 — Reportes, salidas y jobs",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la configuración de reportes, salidas y jobs programados."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar reportes, salidas y jobs críticos.<br>\n  2) Verificar parámetros, filtros y formatos.<br>\n  3) Verificar la programación y el monitoreo.<br>\n  4) Verificar la gestión de errores.<br>\n  5) Aprobar la configuración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los reportes y jobs críticos están configurados.<br>\n  Los parámetros y formatos son los aprobados.<br>\n  El monitoreo y los errores están cubiertos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Configuración de reportes y jobs."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C4-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C4-006 — Audit trail, firmas y seguridad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el audit trail, las firmas electrónicas y la seguridad del ERP."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la configuración del audit trail.<br>\n  2) Verificar las firmas electrónicas y su ligadura.<br>\n  3) Verificar autenticación, sesión y bloqueo.<br>\n  4) Verificar la sincronización horaria.<br>\n  5) Aprobar la configuración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El audit trail y las firmas cumplen Part 11/Annex 11.<br>\n  La autenticación y el bloqueo están configurados.<br>\n  La hora es confiable."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Configuración de audit trail y firmas."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C5-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C5-001 — Build, artefactos y versionado",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que el build y los artefactos corresponden a la versión aprobada."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar o revisar el build.<br>\n  2) Registrar versión y hash de los artefactos.<br>\n  3) Verificar la reproducibilidad.<br>\n  4) Cotejar con la versión aprobada.<br>\n  5) Aprobar el build."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El build corresponde a la versión aprobada.<br>\n  Los hashes coinciden.<br>\n  El build es reproducible."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de build.<br>\n  - Evidencia de hashes."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C5-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C5-002 — Despliegue y configuración del entorno",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el despliegue y la configuración del entorno del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar o revisar el despliegue.<br>\n  2) Verificar la configuración del entorno.<br>\n  3) Verificar variables, secretos y permisos.<br>\n  4) Registrar la versión desplegada.<br>\n  5) Aprobar el despliegue."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El despliegue coincide con la versión aprobada.<br>\n  La configuración y los secretos son correctos.<br>\n  Los permisos son los definidos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de despliegue.<br>\n  - Configuración del entorno."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C5-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C5-003 — Dependencias, librerías y licencias",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar las dependencias, librerías y licencias del software desplegado."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Inventariar dependencias y versiones.<br>\n  2) Verificar licencias y restricciones.<br>\n  3) Verificar vulnerabilidades conocidas.<br>\n  4) Registrar excepciones y controles.<br>\n  5) Aprobar las dependencias."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las dependencias están inventariadas y aprobadas.<br>\n  Las licencias son compatibles.<br>\n  Las vulnerabilidades críticas están resueltas o controladas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario de dependencias.<br>\n  - Reporte de vulnerabilidades."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>ISO/IEC 27001 — Information security management (si aplica). GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C5-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C5-004 — Integración de componentes y servicios",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la integración de componentes, servicios y APIs del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar cada componente y servicio.<br>\n  2) Verificar APIs, contratos y credenciales.<br>\n  3) Probar la integración y los errores.<br>\n  4) Verificar logs y monitoreo.<br>\n  5) Aprobar la integración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los componentes y servicios funcionan.<br>\n  Las APIs y contratos se cumplen.<br>\n  Los errores y logs están cubiertos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de integración.<br>\n  - Prueba de APIs."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C5-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C5-005 — Seguridad del build y despliegue",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la seguridad del pipeline, los artefactos y el despliegue."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar permisos del pipeline y repositorio.<br>\n  2) Verificar la firma o integridad de artefactos.<br>\n  3) Verificar la gestión de secretos.<br>\n  4) Verificar el hardening del entorno.<br>\n  5) Aprobar la seguridad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El pipeline y repositorio están controlados.<br>\n  Los artefactos son íntegros y verificables.<br>\n  Los secretos y el entorno están protegidos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Evidencia de seguridad del pipeline."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>ISO/IEC 27001 — Information security management (si aplica). GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-C5-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-C5-006 — Documentación técnica y runbook",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la documentación técnica, el runbook y el soporte del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar documentación de arquitectura y APIs.<br>\n  2) Verificar el runbook de operación y recuperación.<br>\n  3) Verificar el plan de soporte y escalamiento.<br>\n  4) Verificar la capacitación.<br>\n  5) Aprobar la documentación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La documentación cubre operación y recuperación.<br>\n  El runbook y el soporte están disponibles.<br>\n  La capacitación está registrada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Documentación técnica.<br>\n  - Runbook y plan de soporte."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-EX-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-EX-001 — Versión, ubicación y hash",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la versión, ubicación y hash del archivo de la hoja."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Registrar versión y ubicación.<br>\n  2) Calcular y registrar el hash.<br>\n  3) Cotejar con la versión aprobada.<br>\n  4) Verificar que no hay copias no controladas.<br>\n  5) Aprobar la instalación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La versión y el hash coinciden con la aprobada.<br>\n  La ubicación es la controlada.<br>\n  No hay copias no controladas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de versión y hash.<br>\n  - Evidencia de ubicación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-EX-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-EX-002 — Protecciones y permisos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar las protecciones de celdas/hojas y los permisos de acceso."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la protección de celdas y hojas.<br>\n  2) Verificar contraseñas y permisos.<br>\n  3) Verificar la segregación de funciones.<br>\n  4) Registrar la configuración.<br>\n  5) Aprobar las protecciones."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las celdas críticas están protegidas.<br>\n  Los permisos coinciden con la matriz.<br>\n  La segregación de funciones se aplica."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Configuración de protecciones.<br>\n  - Matriz de permisos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-EX-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-EX-003 — Validaciones y listas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar las validaciones de entrada, listas y rangos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar cada validación y lista.<br>\n  2) Probar entradas válidas e inválidas.<br>\n  3) Verificar mensajes y bloqueos.<br>\n  4) Registrar la configuración.<br>\n  5) Aprobar las validaciones."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las validaciones cubren las entradas críticas.<br>\n  Las entradas inválidas se rechazan o señalizan.<br>\n  Los mensajes son claros."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de validaciones."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-EX-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-EX-004 — Fórmulas, nombres y macros",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar las fórmulas, nombres definidos y macros instaladas."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar las fórmulas críticas.<br>\n  2) Verificar los nombres definidos.<br>\n  3) Verificar las macros y su firma.<br>\n  4) Verificar que no hay fórmulas ocultas no documentadas.<br>\n  5) Aprobar la configuración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las fórmulas coinciden con la especificación.<br>\n  Los nombres y macros están documentados.<br>\n  No hay fórmulas ocultas no aprobadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Inventario de fórmulas y macros."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-EX-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-EX-005 — Backup y distribución",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el respaldo y la distribución controlada de la hoja."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la programación de respaldo.<br>\n  2) Ejecutar una restauración de prueba.<br>\n  3) Verificar la distribución y las copias.<br>\n  4) Registrar la evidencia.<br>\n  5) Aprobar el backup."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El respaldo y la restauración funcionan.<br>\n  La distribución está controlada.<br>\n  No hay copias no autorizadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de backup.<br>\n  - Control de distribución."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-IQ-EX-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-IQ-EX-006 — Registro de cambios y aprobación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el registro de cambios y la aprobación de la versión instalada."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar el historial de versiones.<br>\n  2) Verificar la aprobación de cada cambio.<br>\n  3) Verificar la justificación y el impacto.<br>\n  4) Verificar la comunicación a usuarios.<br>\n  5) Aprobar el historial."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Cada cambio tiene aprobación y justificación.<br>\n  El historial está completo.<br>\n  Los usuarios fueron comunicados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Historial de cambios.<br>\n  - Evidencia de aprobación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   }
  ],
  "OQ": [
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-001 — Pruebas funcionales críticas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las funciones críticas del sistema cumplen la URS y la especificación funcional."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar los casos de prueba trazados a los requisitos críticos.<br>\n  2) Registrar datos de entrada, resultado esperado y obtenido.<br>\n  3) Verificar cálculos, reglas de negocio y validaciones.<br>\n  4) Registrar desviaciones y su disposición.<br>\n  5) Aprobar los resultados."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los casos críticos pasa.<br>\n  Los cálculos y reglas de negocio coinciden con la especificación.<br>\n  Las desviaciones tienen evaluación y disposición."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Casos y resultados de prueba.<br>\n  - Evidencia de ejecución."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-002 — Segregación de funciones y roles",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que cada rol solo accede a las funciones autorizadas y que la segregación de funciones se cumple."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar pruebas por cada rol definido.<br>\n  2) Intentar acciones no autorizadas.<br>\n  3) Verificar la segregación de funciones en procesos críticos.<br>\n  4) Verificar la auto-asignación y aprobaciones.<br>\n  5) Registrar resultados y desviaciones."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los accesos no autorizados se bloquea.<br>\n  La segregación de funciones se cumple.<br>\n  Las aprobaciones y auto-asignaciones se controlan."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Matriz de pruebas por rol.<br>\n  - Evidencia de bloqueos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-003 — Audit trail: completitud e inmutabilidad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Demostrar que toda acción regulada queda registrada y no puede alterarse."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar crear, modificar, eliminar y firmar.<br>\n  2) Revisar usuario, fecha/hora, valor anterior y nuevo.<br>\n  3) Intentar editar o borrar el registro.<br>\n  4) Verificar la verificación criptográfica si existe.<br>\n  5) Aprobar el audit trail."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las acciones reguladas queda registrado.<br>\n  La edición y el borrado son imposibles.<br>\n  La integridad es verificable cuando aplica."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de prueba del audit trail."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). MHRA — GxP Data Integrity Guidance and Definitions (2018). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-004 — Firmas electrónicas: atributos y ligadura",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las firmas electrónicas cumplen Part 11/Annex 11 y quedan ligadas al registro."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Firmar registros con usuarios autorizados.<br>\n  2) Verificar nombre, fecha/hora y significado.<br>\n  3) Intentar reutilizar o transferir la firma.<br>\n  4) Verificar la ligadura y la invalidación por cambio.<br>\n  5) Aprobar las firmas."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las firmas incluyen nombre, fecha/hora y significado.<br>\n  La firma está ligada al registro y se invalida si cambia.<br>\n  No se puede reutilizar ni transferir."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de prueba de firmas."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-005 — Integridad de datos y cálculos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la integridad de los datos (ALCOA+) y que los cálculos coinciden con la especificación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Probar alta, edición, cálculo y borrado lógico.<br>\n  2) Comparar los cálculos con un cálculo independiente.<br>\n  3) Probar entradas inválidas y límites.<br>\n  4) Revisar el audit trail de las operaciones.<br>\n  5) Aprobar la integridad y los cálculos."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los cálculos coinciden con el resultado independiente.<br>\n  Las entradas inválidas se rechazan o señalizan.<br>\n  Los datos cumplen ALCOA+."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Verificación de cálculos.<br>\n  - Reporte de integridad de datos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>MHRA — GxP Data Integrity Guidance and Definitions (2018). WHO TRS 996 Anexo 5 — Guidance on good data and record management practices (2016). 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-006 — Interfaces e intercambio de datos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las interfaces intercambian datos completos, íntegros y en el formato esperado."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar pruebas de cada interfaz.<br>\n  2) Verificar formato, contenido y frecuencia.<br>\n  3) Probar errores, reintentos y reproceso.<br>\n  4) Reconciliar datos de origen y destino.<br>\n  5) Aprobar las interfaces."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las interfaces críticas funciona.<br>\n  Los datos llegan completos e íntegros.<br>\n  Los errores se manejan y reprocesan."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de pruebas de interfaz.<br>\n  - Reconciliación origen-destino."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-007",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-007 — Migración y reconciliación de datos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la migración conserva valor, significado y completitud de los datos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar la migración con el volumen definido.<br>\n  2) Reconciliar conteos, totales y campos críticos.<br>\n  3) Verificar valores nulos, duplicados y truncamientos.<br>\n  4) Revisar el audit trail de la migración.<br>\n  5) Aprobar la migración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos migrados están completos y reconciliados.<br>\n  No hay pérdida ni alteración de valor o significado.<br>\n  La migración está documentada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de migración.<br>\n  - Reconciliación y evidencia."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-008",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-008 — Reportes, consultas y salidas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los reportes, consultas y salidas reguladas son completos, correctos y reproducibles."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar cada reporte y salida crítica.<br>\n  2) Verificar filtros, orden, totales y formato.<br>\n  3) Comparar con la fuente o cálculo independiente.<br>\n  4) Verificar la fecha/hora y la versión del reporte.<br>\n  5) Aprobar los reportes."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los reportes coinciden con la fuente.<br>\n  Los filtros y totales son correctos.<br>\n  La salida es reproducible y trazable."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reportes de prueba.<br>\n  - Comparación con la fuente."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-009",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-009 — Errores, límites y recuperación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el manejo de errores, límites y recuperación ante fallas."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Probar entradas inválidas, nulas y fuera de rango.<br>\n  2) Probar límites y volúmenes definidos.<br>\n  3) Provocar fallas de interfaz, red o servicio.<br>\n  4) Verificar la recuperación y la integridad de los datos.<br>\n  5) Aprobar el manejo de errores."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las entradas inválidas se rechazan o señalizan.<br>\n  El sistema se recupera sin pérdida de datos.<br>\n  Los errores quedan registrados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de pruebas de error.<br>\n  - Evidencia de recuperación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-010",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-010 — Seguridad, sesión y bloqueo",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar los controles de seguridad de acceso, sesión, bloqueo y protección de datos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Probar autenticación y política de contraseñas.<br>\n  2) Probar sesión, expiración y bloqueo.<br>\n  3) Intentar accesos no autorizados y elevación de privilegios.<br>\n  4) Verificar el cifrado y la protección de datos en tránsito/reposo.<br>\n  5) Aprobar la seguridad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los controles de acceso y sesión funcionan.<br>\n  Los intentos no autorizados se bloquean.<br>\n  Los datos están protegidos según la especificación."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de pruebas de seguridad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-011",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-011 — Desempeño, carga y estabilidad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que el sistema cumple los requisitos de desempeño y estabilidad con la carga esperada."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar pruebas con el volumen y concurrencia definidos.<br>\n  2) Medir tiempos de respuesta y throughput.<br>\n  3) Verificar estabilidad y uso de recursos.<br>\n  4) Probar la degradación y recuperación.<br>\n  5) Aprobar el desempeño."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los tiempos y el throughput cumplen la URS.<br>\n  El sistema es estable con la carga esperada.<br>\n  La degradación y recuperación son aceptables."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de performance.<br>\n  - Evidencia de estabilidad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-COM-012",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-COM-012 — Regresión y pruebas negativas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los cambios no rompen funciones existentes y que los casos negativos se manejan."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar las funciones afectadas por el cambio.<br>\n  2) Ejecutar la regresión definida.<br>\n  3) Ejecutar casos negativos y de abuso.<br>\n  4) Registrar resultados y desviaciones.<br>\n  5) Aprobar la regresión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La regresión cubre las funciones afectadas.<br>\n  No hay regresiones no justificadas.<br>\n  Los casos negativos se manejan según la especificación."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan y resultados de regresión."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C3-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C3-001 — Pruebas de funciones estándar críticas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar las funciones estándar críticas para el uso previsto, sin configuración adicional."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar los casos de las funciones estándar.<br>\n  2) Verificar los resultados contra la documentación.<br>\n  3) Registrar desviaciones.<br>\n  4) Aprobar la verificación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las funciones críticas estándar pasa.<br>\n  Las desviaciones tienen disposición."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Casos y resultados de funciones estándar."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C3-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C3-002 — Alarmas, interlocks y fallas del equipo",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la respuesta del software de equipo ante alarmas, interlocks y fallas."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Provocar alarmas e interlocks.<br>\n  2) Provocar fallas de sensores y comunicaciones.<br>\n  3) Verificar la acción de seguridad y el registro.<br>\n  4) Verificar la recuperación.<br>\n  5) Aprobar las pruebas."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las alarmas e interlocks actúan según la especificación.<br>\n  Las fallas se registran y recuperan.<br>\n  No hay pérdida de datos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de alarmas e interlocks."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C3-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C3-003 — Lazo de control y respuesta del equipo",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el lazo de control, la respuesta y la estabilidad del software de equipo."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar el lazo en los setpoints definidos.<br>\n  2) Medir la respuesta y el tiempo de estabilización.<br>\n  3) Verificar la acción ante perturbaciones.<br>\n  4) Registrar desviaciones.<br>\n  5) Aprobar el lazo."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La respuesta cumple la especificación.<br>\n  La estabilidad es la aprobada.<br>\n  Las perturbaciones se manejan."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro del lazo de control."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C3-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C3-004 — Actualización o parche del proveedor",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la actualización o parche se evalúa, prueba y aplica sin romper el uso previsto."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar el aviso y la evaluación de impacto.<br>\n  2) Ejecutar la regresión definida.<br>\n  3) Aplicar el parche en el entorno de prueba.<br>\n  4) Verificar la versión y el rollback.<br>\n  5) Aprobar la aplicación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La actualización tiene evaluación y regresión.<br>\n  La versión aplicada es la aprobada.<br>\n  El rollback funciona."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Evaluación de impacto.<br>\n  - Registro de regresión."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C3-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C3-005 — Interfaces estándar",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar las interfaces estándar del producto y del equipo."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar pruebas de cada interfaz.<br>\n  2) Verificar formato y contenido.<br>\n  3) Probar errores y reintentos.<br>\n  4) Reconciliar origen y destino.<br>\n  5) Aprobar las interfaces."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las interfaces críticas funcionan.<br>\n  Los datos llegan completos e íntegros.<br>\n  Los errores se manejan."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de interfaces."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C3-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C3-006 — Desempeño del producto estándar",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el desempeño del producto estándar con la carga y el uso previstos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar con el volumen definido.<br>\n  2) Medir tiempos y estabilidad.<br>\n  3) Verificar la recuperación.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar el desempeño."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El desempeño cumple la URS.<br>\n  El sistema es estable con la carga.<br>\n  La recuperación es aceptable."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de desempeño."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C4-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C4-001 — Procesos de negocio end-to-end",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar los procesos de negocio configurados de extremo a extremo."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar los casos end-to-end por proceso.<br>\n  2) Verificar entradas, aprobaciones y salidas.<br>\n  3) Verificar cálculos y documentos generados.<br>\n  4) Registrar desviaciones.<br>\n  5) Aprobar los procesos."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los procesos críticos pasa.<br>\n  Las aprobaciones y salidas son correctas.<br>\n  Las desviaciones tienen disposición."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Casos y resultados end-to-end."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C4-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C4-002 — Roles, autorizaciones y SoD en operación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los roles y la segregación de funciones se cumplen en la operación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar pruebas por rol y transacción.<br>\n  2) Intentar accesos y aprobaciones no autorizadas.<br>\n  3) Verificar conflictos de SoD.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar la operación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los accesos no autorizados se bloquean.<br>\n  La segregación de funciones se cumple.<br>\n  Los conflictos están controlados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados por rol.<br>\n  - Evidencia de SoD."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C4-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C4-003 — Datos maestros y migración",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la integridad de los datos maestros y la migración en operación."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Consultar y validar datos críticos.<br>\n  2) Reconciliar con la fuente.<br>\n  3) Verificar históricos y cambios.<br>\n  4) Registrar desviaciones.<br>\n  5) Aprobar los datos."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos críticos son correctos y completos.<br>\n  La reconciliación es exitosa.<br>\n  Los históricos son trazables."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Validación de datos maestros."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C4-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C4-004 — Interfaces, IDocs y APIs",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el intercambio de datos y el manejo de errores de las interfaces."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar pruebas de cada interfaz.<br>\n  2) Verificar contenido, formato y secuencia.<br>\n  3) Probar errores, reintentos y reproceso.<br>\n  4) Reconciliar origen y destino.<br>\n  5) Aprobar las interfaces."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las interfaces críticas funcionan.<br>\n  Los datos llegan completos e íntegros.<br>\n  Los errores se manejan."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de interfaces.<br>\n  - Reconciliación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C4-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C4-005 — Reportes, salidas y jobs",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la exactitud y reproducibilidad de reportes, salidas y jobs."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar reportes y jobs críticos.<br>\n  2) Verificar filtros, totales y formatos.<br>\n  3) Comparar con la fuente.<br>\n  4) Verificar la programación y el reproceso.<br>\n  5) Aprobar las salidas."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los reportes coinciden con la fuente.<br>\n  Los jobs se ejecutan y monitorean.<br>\n  El reproceso funciona."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reportes de prueba.<br>\n  - Registro de jobs."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C4-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C4-006 — Regresión de configuración y transportes",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los cambios y transportes no rompen funciones existentes."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar las funciones afectadas.<br>\n  2) Ejecutar la regresión definida.<br>\n  3) Verificar el transporte y el orden de aplicación.<br>\n  4) Probar el rollback.<br>\n  5) Aprobar la regresión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La regresión cubre las funciones afectadas.<br>\n  El transporte se aplicó correctamente.<br>\n  El rollback funciona."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan y resultados de regresión.<br>\n  - Evidencia de transporte."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C5-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C5-001 — Pruebas unitarias y cobertura de funciones críticas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las pruebas unitarias cubren las funciones críticas y pasan."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar las pruebas unitarias.<br>\n  2) Verificar la cobertura de funciones críticas.<br>\n  3) Registrar fallas y correcciones.<br>\n  4) Aprobar los resultados."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de las pruebas unitarias críticas pasa.<br>\n  La cobertura es la definida.<br>\n  Las fallas están corregidas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de pruebas unitarias.<br>\n  - Reporte de cobertura."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C5-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C5-002 — Pruebas de integración",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la integración de componentes, servicios y APIs."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar los casos de integración.<br>\n  2) Verificar contratos y datos.<br>\n  3) Probar errores y reintentos.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar la integración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los casos críticos pasa.<br>\n  Los contratos y datos se cumplen.<br>\n  Los errores se manejan."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de integración."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C5-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C5-003 — Pruebas de sistema y end-to-end",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el sistema completo de extremo a extremo."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar los casos end-to-end.<br>\n  2) Verificar entradas, procesos y salidas.<br>\n  3) Probar escenarios alternativos y errores.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar el sistema."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los casos críticos pasa.<br>\n  Los escenarios alternativos se manejan.<br>\n  Las salidas son correctas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de sistema."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C5-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C5-004 — Seguridad y vulnerabilidades",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar los controles de seguridad y la ausencia de vulnerabilidades críticas."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar pruebas de autenticación y autorización.<br>\n  2) Probar inyección, sesión y exposición de datos.<br>\n  3) Ejecutar análisis de vulnerabilidades.<br>\n  4) Registrar hallazgos y correcciones.<br>\n  5) Aprobar la seguridad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los controles de seguridad funcionan.<br>\n  No hay vulnerabilidades críticas abiertas.<br>\n  Los hallazgos están corregidos o controlados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de pruebas de seguridad.<br>\n  - Análisis de vulnerabilidades."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>ISO/IEC 27001 — Information security management (si aplica). 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C5-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C5-005 — Errores, recuperación y límites",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el manejo de errores, la recuperación y los límites del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Probar entradas inválidas y límites.<br>\n  2) Provocar fallas de servicios y red.<br>\n  3) Verificar la recuperación y la integridad.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar la recuperación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las entradas inválidas se rechazan.<br>\n  El sistema se recupera sin pérdida de datos.<br>\n  Los errores quedan registrados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de errores y recuperación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-C5-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-C5-006 — Regresión y desempeño",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la regresión y el desempeño del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Identificar las funciones afectadas.<br>\n  2) Ejecutar la regresión.<br>\n  3) Ejecutar pruebas de desempeño.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar la regresión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La regresión cubre las funciones afectadas.<br>\n  El desempeño cumple la URS.<br>\n  No hay regresiones no justificadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de regresión y desempeño."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-EX-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-EX-001 — Verificación de fórmulas con datos conocidos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las fórmulas producen los resultados esperados para datos conocidos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Seleccionar casos con resultado conocido.<br>\n  2) Ingresar los datos y registrar el resultado.<br>\n  3) Comparar con el resultado esperado.<br>\n  4) Registrar desviaciones.<br>\n  5) Aprobar la verificación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los cálculos críticos coincide.<br>\n  Las desviaciones tienen disposición."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Casos y resultados de cálculo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-EX-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-EX-002 — Cálculo independiente y reconciliación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Comparar los resultados de la hoja con un cálculo independiente."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Calcular los mismos casos por un método independiente.<br>\n  2) Comparar resultados y diferencias.<br>\n  3) Investigar diferencias fuera de tolerancia.<br>\n  4) Documentar la reconciliación.<br>\n  5) Aprobar la reconciliación."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los resultados coinciden dentro de la tolerancia.<br>\n  Las diferencias están investigadas.<br>\n  La reconciliación está documentada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Cálculo independiente.<br>\n  - Reconciliación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>MHRA — GxP Data Integrity Guidance and Definitions (2018). ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-EX-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-EX-003 — Límites y entradas inválidas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el comportamiento ante límites y entradas inválidas."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Probar entradas vacías, texto y fuera de rango.<br>\n  2) Probar los límites definidos.<br>\n  3) Verificar mensajes y bloqueos.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar las pruebas."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las entradas inválidas se rechazan o señalizan.<br>\n  Los límites se comportan según la especificación.<br>\n  No hay cálculos silenciosos con datos inválidos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de límites."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-EX-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-EX-004 — Protecciones y bloqueos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que las protecciones impiden cambios no autorizados."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Intentar editar celdas protegidas.<br>\n  2) Intentar desproteger sin autorización.<br>\n  3) Verificar la segregación de funciones.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar las protecciones."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las celdas críticas no se pueden editar.<br>\n  La desprotección requiere autorización.<br>\n  La segregación se cumple."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de protecciones."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-EX-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-EX-005 — Macros y automatización",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar las macros y automatizaciones de la hoja."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar cada macro crítica.<br>\n  2) Verificar entradas, salidas y errores.<br>\n  3) Verificar la firma y el control de versiones.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar las macros."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las macros funcionan según la especificación.<br>\n  Los errores se manejan.<br>\n  La firma y versión están controladas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Resultados de macros."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-OQ-EX-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-OQ-EX-006 — Reportes y salidas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar los reportes y salidas generados por la hoja."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Generar cada reporte crítico.<br>\n  2) Verificar filtros, totales y formato.<br>\n  3) Comparar con la fuente.<br>\n  4) Registrar resultados.<br>\n  5) Aprobar las salidas."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los reportes coinciden con la fuente.<br>\n  Los filtros y totales son correctos.<br>\n  La salida es reproducible."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reportes de prueba."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null,
    "familia": "excel"
   }
  ],
  "PQ": [
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-001 — Uso rutinario con usuarios reales",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el desempeño del sistema con usuarios, datos y procesos reales durante el período definido."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Operar con usuarios entrenados y datos reales.<br>\n  2) Registrar incidentes, tiempos y capacidad.<br>\n  3) Verificar la integridad de los datos y las firmas.<br>\n  4) Revisar la satisfacción y las desviaciones.<br>\n  5) Concluir el PQ."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El desempeño cumple la URS.<br>\n  No hay pérdida de datos.<br>\n  Los incidentes tienen evaluación y disposición."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de PQ.<br>\n  - Registro de incidentes."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-002 — Integridad de datos en producción",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los datos de producción mantienen ALCOA+ y que el audit trail se revisa."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Muestrear registros de producción.<br>\n  2) Verificar atributos ALCOA+ y audit trail.<br>\n  3) Revisar cambios, borrados y firmas.<br>\n  4) Verificar la retención y la recuperación.<br>\n  5) Aprobar la integridad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los registros cumplen ALCOA+.<br>\n  El audit trail se revisa y está completo.<br>\n  La retención y recuperación funcionan."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de datos de producción.<br>\n  - Reporte de audit trail."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>MHRA — GxP Data Integrity Guidance and Definitions (2018). WHO TRS 996 Anexo 5 — Guidance on good data and record management practices (2016). 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-003 — Backup y restauración en producción",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el respaldo, la restauración y la recuperación con datos de producción."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar el respaldo según el procedimiento.<br>\n  2) Restaurar en un entorno de prueba.<br>\n  3) Verificar la integridad de los datos restaurados.<br>\n  4) Registrar RTO/RPO y el resultado.<br>\n  5) Aprobar el backup y la restauración."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La restauración es exitosa.<br>\n  Los datos restaurados son íntegros.<br>\n  El RTO/RPO cumple la URS."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de backup y restauración.<br>\n  - Evidencia de recuperación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-004 — Desempeño y capacidad en producción",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que el desempeño y la capacidad se mantienen durante el uso rutinario."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Monitorear tiempos de respuesta y capacidad.<br>\n  2) Registrar picos y periodos críticos.<br>\n  3) Verificar la estabilidad y los recursos.<br>\n  4) Evaluar tendencias y capacidad futura.<br>\n  5) Aprobar el desempeño."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El desempeño cumple la URS.<br>\n  No hay degradación no justificada.<br>\n  La capacidad es suficiente para el uso previsto."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de performance de producción."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-005 — Revisión periódica",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la revisión periódica mantiene el sistema validado y actualizado."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar desempeño, incidentes y cambios del período.<br>\n  2) Revisar accesos, audit trail y backups.<br>\n  3) Revisar versiones, parches y avisos del proveedor.<br>\n  4) Definir acciones y revalidación.<br>\n  5) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La revisión cubre todos los aspectos requeridos.<br>\n  Las acciones tienen responsable y plazo.<br>\n  La necesidad de revalidación está evaluada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión periódica.<br>\n  - Plan de acciones."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ICH Q10 — Pharmaceutical Quality System."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-006 — Control de cambios y regresión",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los cambios se controlan, prueban y aprueban sin romper el estado validado."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Registrar y evaluar el cambio.<br>\n  2) Definir el impacto y la regresión.<br>\n  3) Ejecutar la regresión.<br>\n  4) Actualizar la documentación y la trazabilidad.<br>\n  5) Aprobar el cambio."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los cambios tiene evaluación y aprobación.<br>\n  La regresión se ejecutó y pasó.<br>\n  La documentación está actualizada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de cambios.<br>\n  - Resultados de regresión."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-007",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-007 — Incidentes, desviaciones y CAPA",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los incidentes y desviaciones se registran, evalúan y cierran con CAPA."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar el registro de incidentes y desviaciones.<br>\n  2) Evaluar el impacto en calidad y datos.<br>\n  3) Verificar la CAPA y su eficacia.<br>\n  4) Registrar la conclusión.<br>\n  5) Aprobar el cierre."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los incidentes tiene evaluación de impacto.<br>\n  Las CAPA están cerradas y son eficaces.<br>\n  La conclusión está aprobada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de incidentes y CAPA.<br>\n  - Verificación de eficacia."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>ICH Q10 — Pharmaceutical Quality System. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-008",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-008 — Revisión de accesos y usuarios",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los accesos y usuarios se revisan periódicamente y que los roles siguen vigentes."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar usuarios y roles activos.<br>\n  2) Verificar altas, bajas y cambios.<br>\n  3) Revisar privilegios y segregación de funciones.<br>\n  4) Retirar accesos innecesarios.<br>\n  5) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los usuarios activos están justificados.<br>\n  Los privilegios y SoD son correctos.<br>\n  Los accesos innecesarios se retiraron."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de accesos.<br>\n  - Registro de cambios de usuarios."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-009",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-009 — Revisión de audit trail y firmas",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que el audit trail y las firmas electrónicas se revisan y son completos en producción."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Muestrear registros y firmas.<br>\n  2) Verificar atributos y ligadura.<br>\n  3) Revisar acciones sensibles y cambios.<br>\n  4) Verificar la retención y la inmutabilidad.<br>\n  5) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El audit trail y las firmas están completos.<br>\n  Las acciones sensibles están revisadas.<br>\n  La retención e inmutabilidad se cumplen."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de audit trail y firmas."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). MHRA — GxP Data Integrity Guidance and Definitions (2018). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-010",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-010 — Continuidad y recuperación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la continuidad del negocio y la recuperación ante fallas en producción."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Ejecutar el plan de continuidad.<br>\n  2) Probar la recuperación ante fallas.<br>\n  3) Verificar la integridad y disponibilidad.<br>\n  4) Registrar tiempos y resultados.<br>\n  5) Aprobar la continuidad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La continuidad funciona según el plan.<br>\n  La recuperación es exitosa y sin pérdida de datos.<br>\n  Los tiempos cumplen el RTO/RPO."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de continuidad.<br>\n  - Evidencia de recuperación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. ISO/IEC 27001 — Information security management (si aplica)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-011",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-011 — Retención, archivo y recuperación de datos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los datos se retienen, archivan y recuperan durante el período requerido."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la política y el período de retención.<br>\n  2) Archivar datos y metadatos.<br>\n  3) Recuperar y verificar la legibilidad e integridad.<br>\n  4) Verificar el acceso y la trazabilidad.<br>\n  5) Aprobar la retención."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La retención cumple la política.<br>\n  Los datos archivados son legibles e íntegros.<br>\n  La recuperación es posible y trazable."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Evidencia de retención.<br>\n  - Prueba de recuperación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018). WHO TRS 996 Anexo 5 — Guidance on good data and record management practices (2016)."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-COM-012",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-COM-012 — Retiro o transferencia del sistema",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que el retiro o la transferencia conserva los datos y el estado validado."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el plan de retiro o transferencia.<br>\n  2) Migrar o archivar los datos.<br>\n  3) Verificar la integridad y la recuperación.<br>\n  4) Actualizar la documentación y los accesos.<br>\n  5) Aprobar el retiro."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos se conservan y son recuperables.<br>\n  La documentación y los accesos están actualizados.<br>\n  El retiro está aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de retiro.<br>\n  - Evidencia de archivo y recuperación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C3-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C3-001 — Uso rutinario del producto estándar",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el desempeño del producto estándar con usuarios y datos reales."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Operar durante el período definido.<br>\n  2) Registrar incidentes y tiempos.<br>\n  3) Revisar la integridad de los datos.<br>\n  4) Concluir el PQ."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El desempeño cumple la URS.<br>\n  No hay pérdida de datos.<br>\n  Los incidentes tienen evaluación."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de PQ del producto estándar."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C3-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C3-002 — Avisos de seguridad y nuevas versiones",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la revisión periódica incorpora avisos de seguridad y nuevas versiones del proveedor."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar avisos y versiones del período.<br>\n  2) Evaluar el impacto en el uso previsto.<br>\n  3) Definir acciones y regresión.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los avisos fueron evaluados.<br>\n  Las acciones tienen responsable y plazo.<br>\n  La regresión está definida."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de avisos.<br>\n  - Plan de acciones."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C3-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C3-003 — Alarmas e interlocks en producción",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el comportamiento de alarmas e interlocks durante el uso rutinario."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar el registro de alarmas.<br>\n  2) Verificar la respuesta y la recuperación.<br>\n  3) Evaluar alarmas repetitivas o falsas.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las alarmas críticas se registran y atienden.<br>\n  No hay alarmas repetitivas sin evaluación.<br>\n  La recuperación es correcta."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de alarmas."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C3-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C3-004 — Incidentes del equipo",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los incidentes del software de equipo se registran, evalúan y cierran."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar el registro de incidentes.<br>\n  2) Evaluar el impacto en calidad y datos.<br>\n  3) Verificar la CAPA.<br>\n  4) Aprobar el cierre."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El 100 % de los incidentes tiene evaluación.<br>\n  Las CAPA están cerradas.<br>\n  La conclusión está aprobada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de incidentes y CAPA."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>ICH Q10 — Pharmaceutical Quality System. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C3-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C3-005 — Revisión periódica del producto estándar",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que la revisión periódica mantiene el producto estándar en estado validado."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar desempeño, incidentes y cambios.<br>\n  2) Revisar licencias, soporte y versiones.<br>\n  3) Revisar accesos y audit trail.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La revisión cubre todos los aspectos.<br>\n  Las acciones están asignadas.<br>\n  La revalidación está evaluada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión periódica."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C3-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C3-006 — Retiro o actualización mayor",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el retiro o la actualización mayor del producto estándar."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el plan de retiro o actualización.<br>\n  2) Archivar o migrar los datos.<br>\n  3) Verificar la integridad y la recuperación.<br>\n  4) Aprobar el cierre."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos se conservan y recuperan.<br>\n  La documentación está actualizada.<br>\n  El retiro está aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de retiro/actualización.<br>\n  - Evidencia de archivo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat3"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C4-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C4-001 — Desempeño de procesos de negocio en producción",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el desempeño de los procesos de negocio con usuarios y datos reales."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Operar durante el período definido.<br>\n  2) Registrar incidentes y tiempos.<br>\n  3) Revisar la integridad de los datos.<br>\n  4) Concluir el PQ."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El desempeño cumple la URS.<br>\n  No hay pérdida de datos.<br>\n  Los incidentes tienen evaluación."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de PQ de procesos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C4-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C4-002 — Revisión de roles y SoD en producción",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los roles y la segregación de funciones siguen vigentes."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar usuarios y roles activos.<br>\n  2) Verificar conflictos de SoD.<br>\n  3) Revisar altas, bajas y cambios.<br>\n  4) Retirar accesos innecesarios.<br>\n  5) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los usuarios activos están justificados.<br>\n  Los conflictos de SoD están controlados.<br>\n  Los accesos innecesarios se retiraron."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de roles y SoD."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C4-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C4-003 — Revisión de datos maestros",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la calidad y vigencia de los datos maestros en producción."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Muestrear datos maestros críticos.<br>\n  2) Verificar valores, duplicados y vigencia.<br>\n  3) Reconciliar con la fuente.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos críticos son correctos y vigentes.<br>\n  No hay duplicados ni valores inválidos.<br>\n  La revisión está documentada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de datos maestros."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>MHRA — GxP Data Integrity Guidance and Definitions (2018). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C4-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C4-004 — Revisión de interfaces, jobs y reportes",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el desempeño y los errores de interfaces, jobs y reportes."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar logs y errores.<br>\n  2) Verificar jobs y reportes críticos.<br>\n  3) Reconciliar datos.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las interfaces y jobs funcionan.<br>\n  Los errores se atienden.<br>\n  Los reportes son correctos."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de interfaces y jobs."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C4-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C4-005 — Control de transportes y cambios",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el control de transportes y cambios en producción."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar los transportes aplicados.<br>\n  2) Verificar la aprobación y la regresión.<br>\n  3) Verificar la documentación y la trazabilidad.<br>\n  4) Aprobar el control."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Todo transporte tiene aprobación y evidencia.<br>\n  La regresión se ejecutó.<br>\n  La trazabilidad está actualizada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de transportes.<br>\n  - Evidencia de regresión."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C4-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C4-006 — Revisión periódica y actualizaciones SAP",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la revisión periódica y la gestión de actualizaciones del ERP."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar desempeño, incidentes y cambios.<br>\n  2) Revisar versiones, parches y avisos del proveedor.<br>\n  3) Evaluar el impacto y la regresión.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La revisión cubre todos los aspectos.<br>\n  Las actualizaciones tienen evaluación y regresión.<br>\n  La revalidación está evaluada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión periódica.<br>\n  - Plan de actualizaciones."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ICH Q10 — Pharmaceutical Quality System."
     }
    ],
    "tabla": null,
    "familia": "cat4"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C5-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C5-001 — Desempeño en producción",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el desempeño del software a medida con usuarios y datos reales."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Operar durante el período definido.<br>\n  2) Registrar incidentes y tiempos.<br>\n  3) Revisar la integridad de los datos.<br>\n  4) Concluir el PQ."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El desempeño cumple la URS.<br>\n  No hay pérdida de datos.<br>\n  Los incidentes tienen evaluación."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de PQ."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. FDA — Computer Software Assurance for Production and Quality System Software (2022)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C5-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C5-002 — Estabilidad y errores en producción",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la estabilidad y el comportamiento ante errores en producción."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar logs y errores.<br>\n  2) Verificar la recuperación.<br>\n  3) Evaluar tendencias.<br>\n  4) Aprobar la estabilidad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  El sistema es estable.<br>\n  Los errores se recuperan.<br>\n  Las tendencias están evaluadas."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Reporte de estabilidad."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C5-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C5-003 — Logs y observabilidad",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar que los logs y la observabilidad permiten investigar incidentes y auditorías."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la cobertura de logs.<br>\n  2) Verificar retención y acceso.<br>\n  3) Probar la búsqueda y correlación.<br>\n  4) Aprobar la observabilidad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los eventos críticos quedan registrados.<br>\n  La retención y el acceso son correctos.<br>\n  La investigación es posible."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Configuración de logs.<br>\n  - Prueba de investigación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>MHRA — GxP Data Integrity Guidance and Definitions (2018). EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C5-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C5-004 — Seguridad post-despliegue",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la seguridad del software en producción."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar accesos y secretos.<br>\n  2) Revisar parches y vulnerabilidades.<br>\n  3) Revisar monitoreo y alertas.<br>\n  4) Aprobar la seguridad."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los accesos y secretos están controlados.<br>\n  Los parches están al día o evaluados.<br>\n  El monitoreo está activo."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de seguridad en producción."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>ISO/IEC 27001 — Information security management (si aplica). 21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003)."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C5-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C5-005 — Versiones y control de cambios",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el control de versiones y cambios del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar las versiones desplegadas.<br>\n  2) Verificar la aprobación y regresión.<br>\n  3) Verificar la documentación y trazabilidad.<br>\n  4) Aprobar el control."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Las versiones están controladas.<br>\n  La regresión se ejecutó.<br>\n  La trazabilidad está actualizada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de versiones.<br>\n  - Evidencia de cambios."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-C5-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-C5-006 — Retiro o transferencia",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el retiro o la transferencia del software a medida."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el plan de retiro o transferencia.<br>\n  2) Archivar o migrar los datos.<br>\n  3) Verificar la recuperación y la integridad.<br>\n  4) Aprobar el cierre."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos se conservan y recuperan.<br>\n  La documentación está actualizada.<br>\n  El retiro está aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de retiro.<br>\n  - Evidencia de archivo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "cat5"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-EX-001",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-EX-001 — Uso rutinario y revisión de errores",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el uso rutinario de la hoja y la revisión de errores."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Usar la hoja con datos reales.<br>\n  2) Registrar errores e incidentes.<br>\n  3) Revisar la integridad de los resultados.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  No hay errores de cálculo no investigados.<br>\n  Los incidentes están registrados.<br>\n  Los resultados son íntegros."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Registro de uso.<br>\n  - Revisión de errores."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications. MHRA — GxP Data Integrity Guidance and Definitions (2018)."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-EX-002",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-EX-002 — Revisión periódica de fórmulas y datos",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la revisión periódica de fórmulas, datos y vigencia."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar las fórmulas y su vigencia.<br>\n  2) Revisar las fuentes de datos.<br>\n  3) Revisar los cambios y versiones.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La revisión cubre fórmulas y datos.<br>\n  Las fuentes están vigentes.<br>\n  Los cambios están controlados."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión periódica."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-EX-003",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-EX-003 — Control de cambios y versiones",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el control de cambios y versiones de la hoja en uso."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Revisar el historial de versiones.<br>\n  2) Verificar la aprobación de cambios.<br>\n  3) Verificar la distribución de la versión vigente.<br>\n  4) Aprobar el control."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La versión vigente es la aprobada.<br>\n  Los cambios están aprobados.<br>\n  La distribución está controlada."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Historial de versiones."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-EX-004",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-EX-004 — Accesos y protecciones en uso",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar los accesos y protecciones de la hoja en uso."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Listar usuarios y permisos.<br>\n  2) Verificar protecciones y contraseñas.<br>\n  3) Revisar altas, bajas y cambios.<br>\n  4) Aprobar la revisión."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los accesos están justificados.<br>\n  Las protecciones se mantienen.<br>\n  Los accesos innecesarios se retiraron."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Revisión de accesos."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>21 CFR Part 11 §§11.10, 11.50 y 11.70; FDA — Part 11 Scope and Application (2003). ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-EX-005",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-EX-005 — Retención, archivo y recuperación",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar la retención, el archivo y la recuperación de la hoja."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Verificar la política de retención.<br>\n  2) Archivar la versión vigente.<br>\n  3) Recuperar y verificar la integridad.<br>\n  4) Aprobar la retención."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  La retención cumple la política.<br>\n  La hoja archivada es legible e íntegra.<br>\n  La recuperación es posible."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Evidencia de retención.<br>\n  - Prueba de recuperación."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17. MHRA — GxP Data Integrity Guidance and Definitions (2018). ISPE GAMP Good Practice Guide — Validation of Spreadsheet Applications."
     }
    ],
    "tabla": null,
    "familia": "excel"
   },
   {
    "kind": "ensayo",
    "id": "SW-PQ-EX-006",
    "bloque": 3,
    "cond": "ambas",
    "titulo": "SW-PQ-EX-006 — Retiro de la hoja",
    "secciones": [
     {
      "et": "Objetivo",
      "html": "<strong>Objetivo:</strong><br>Verificar el retiro de la hoja y la conservación de los datos."
     },
     {
      "et": "Procedimiento",
      "html": "<strong>Procedimiento:</strong><br>\n  1) Definir el plan de retiro.<br>\n  2) Archivar los datos y la documentación.<br>\n  3) Verificar la recuperación.<br>\n  4) Aprobar el retiro."
     },
     {
      "et": "Criterio de aceptación",
      "html": "<strong>Criterio de aceptación:</strong><br>\n  Los datos se conservan.<br>\n  La documentación está archivada.<br>\n  El retiro está aprobado."
     },
     {
      "et": "Documentos entregables",
      "html": "<strong>Documentos entregables:</strong><br>\n  - Plan de retiro.<br>\n  - Evidencia de archivo."
     },
     {
      "et": "Referencia",
      "html": "<strong>Referencia:</strong><br>GAMP 5 (2.ª ed., 2022), secciones 6-7 y Apéndice M4; ISPE. EU GMP Anexo 11 — Computerised Systems (2011; revisión 2025 en consulta), secciones 4-17."
     }
    ],
    "tabla": null,
    "familia": "excel"
   }
  ]
 }
};
if (typeof module !== "undefined" && module.exports) module.exports = BancoSoftware;
