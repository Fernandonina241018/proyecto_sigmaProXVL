// ════════════════════════════════════════════════════════════════
// config.js — Configuración de despliegue.
//
// Único lugar donde se define la URL del backend. Al migrar de
// proveedor, cambia API_URL aquí; el resto de la app la consume
// como `API_URL` (js/core/utils.js).
//
// Un `window.SIGMA_CONFIG` previo (inyectado por el hosting) tiene
// prioridad, para no reescribir este archivo al desplegar.
// ════════════════════════════════════════════════════════════════
(function () {
  var cfg = window.SIGMA_CONFIG || {};
  var local = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  cfg.API_URL = cfg.API_URL || (local ? 'http://localhost:3000' : 'https://sigmaproxvl-backend.fly.dev');
  window.SIGMA_CONFIG = cfg;
})();
