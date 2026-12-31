// Configuración compartida de los DOCX de Validaciones.
// Cambiar `fuente` en este único lugar aplica a todos los protocolos generados
// (IQ/OQ/PQ/DQ y el generador legacy de almacenes).
var DOCX_CONFIG = {
  fuente: 'Tahoma',
};

if (typeof module !== 'undefined' && module.exports) module.exports = DOCX_CONFIG;
