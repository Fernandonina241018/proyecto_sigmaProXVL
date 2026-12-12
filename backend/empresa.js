'use strict';

// Clave de empresa (tenant) para usuarios. No aísla datos todavía:
// solo normaliza y valida la clave que se usará más adelante.
function normalizeEmpresa(value) {
    if (value == null || String(value).trim() === '') return 'general';
    const raw = String(value).trim();
    const slug = raw
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64);
    return slug || null;
}

module.exports = { normalizeEmpresa };
