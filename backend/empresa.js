'use strict';

// Clave de empresa (tenant) para usuarios. No aísla datos todavía:
// solo normaliza y valida la clave que se usará más adelante.
function normalizeEmpresa(value) {
    if (value == null || String(value).trim() === '') return 'general';
    const raw = String(value).trim();
    const base = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let slug = '';
    for (const ch of base) {
        const ok = (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch === '_' || ch === '-';
        slug += ok ? ch : '-';
    }
    let start = 0;
    let end = slug.length;
    while (start < end && slug[start] === '-') start++;
    while (end > start && slug[end - 1] === '-') end--;
    slug = slug.slice(start, end).slice(0, 64);
    return slug || null;
}

module.exports = { normalizeEmpresa };
