// ========================================
// server.js — StatAnalyzer Pro Backend
// Express + SQLite (sqlite3) + JWT
// ========================================

// dotenv v18: banner de carga silenciado (los logs de Fly solo muestran lo útil)
require('dotenv').config({ quiet: true });

// ── Validación de variables de entorno críticas ──
if (!process.env.JWT_SECRET) {
    console.error('❌ ERROR: JWT_SECRET no está definido.');
    console.error('   Configúralo antes de arrancar el servidor:');
    console.error('     flyctl secrets set JWT_SECRET=<clave-de-al-menos-32-bytes>');
    console.error('   O localmente:  export JWT_SECRET=$(node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))")');
    process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
    console.error('❌ ERROR: JWT_SECRET debe tener al menos 32 caracteres.');
    console.error(`   Actual: ${process.env.JWT_SECRET.length} caracteres.`);
    console.error('   Genera una clave segura:');
    console.error('     node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
    process.exit(1);
}

// FIX SEGURIDAD #1: Nunca hardcodear password por defecto
// Se genera una contraseña temporal aleatoria por usuario si no se proporciona
if (!process.env.DEFAULT_USER_PASSWORD) {
    console.warn('⚠️  DEFAULT_USER_PASSWORD no está definido. Se generarán contraseñas temporales aleatorias por usuario.');
}
const generateTempPassword = () => crypto.randomBytes(12).toString('base64url');

const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = rateLimit;
const { perfilPublico } = require('./me-profile');
const { normalizeEmpresa } = require('./empresa');
const { cookieBase, cookieOptions } = require('./auth-cookie');
const deploymentConfig = require('./deployment-config');
const { checkDatabase } = require('./db-validate');
const dbMigrate = require('./db-migrate');
const helmet  = require('helmet');
const compression = require('compression');
// otplib v13 eliminó `authenticator`: API funcional + verificación explícita.
// generateSecret se usa al enrolar; verifyTOTP/totpKeyuri viven en ./totp
// para que los tests ejerciten el mismo código de producción.
const { generateSecret } = require('otplib');
const { verifyTOTP, totpKeyuri } = require('./totp');
const {
    generateRegistrationOptions,
    verifyRegistrationResponse,
    generateAuthenticationOptions,
    verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const QRCode  = require('qrcode');
const { maskIP } = require('./ip-mask');
const db      = require('./database');
const { extractEmbeddedSignatures } = require('./sign-html'); // FASE 3
const { signStampTZ } = require('./sign-stamp');
const { collectSignTray } = require('./sign-tray');
// PDF en servidor (Chromium headless). Opcional: sin puppeteer-core/Chromium
// el endpoint responde 503 y el frontend usa el generador anterior.
const { createPdfRenderer, safePdfFilename } = require('./pdf-render');
const pdfRenderer = createPdfRenderer();

// ── WebAuthn / passkeys ──────────────────────────
// En producción el frontend está en GitHub Pages y el backend en Fly:
// el RP ID pertenece al dominio del frontend, no al backend.
// Valores efectivos: deployment_settings > env (deployment-config.js).
const WEBAUTHN_RP_NAME = process.env.WEBAUTHN_RP_NAME || 'StatAnalyzer Pro';
function webauthnRpId() { return deploymentConfig.get().webauthnRpId; }
function webauthnOrigins() { return deploymentConfig.get().webauthnOrigins; }
const b64url = {
    encode: (buf) => Buffer.from(buf).toString('base64url'),
    decode: (s) => new Uint8Array(Buffer.from(String(s || ''), 'base64url')),
};
const _transports = (v) => {
    try { const t = JSON.parse(v || '[]'); return Array.isArray(t) ? t : []; } catch { return []; }
};
// tzOffset: minutos de Date.getTimezoneOffset() del firmante (UTC-local).
function _signFecha(req) { return signStampTZ(new Date(), req.body && req.body.tzOffset); }

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Compresión de respuestas (gzip/brotli) ──
// El HTML del reporte viaja como JSON: comprimirlo reduce ~85% el payload.
// Los PDF ya están comprimidos por dentro: no se recomprimen.
app.use(compression({
    filter: (req, res) => {
        if (req.path && req.path.indexOf('/api/pdf/') === 0) return false;
        const type = String(res.getHeader('Content-Type') || '');
        if (type.indexOf('application/pdf') !== -1) return false;
        return compression.filter(req, res);
    },
}));

// ── CORS manual — primero que todo ────
// Orígenes efectivos: deployment_settings > env (deployment-config.js).
app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowed = deploymentConfig.get().corsOrigins;

    // Verificar origen permitido
    if (origin && allowed.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
    } else if (!origin) {
        // FIX SEGURIDAD #4: No establecer CORS wildcard para requests sin origen
        // Browsers sin Origin no enforce CORS, así que no headers necesarios
    } else {
        // Rechazar orígenes no permitidos
        return res.status(403).json({ error: 'Origen no permitido' });
    }
    
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }
    next();
});

// ── Security headers (HSTS, X-Frame-Options, CSP, etc.) ──
// Desactivamos CSP por defecto para no romper la SPA vanilla que sirve
// su propio CSP en <meta>. HSTS queda activo (1 año, includeSubDomains).
app.use(helmet({
    contentSecurityPolicy: {
        // LOTE B: sigue reportOnly (enforce total rompería los onclick/inline
        // de la SPA; requiere refactor con nonces — pendiente). Se endurecen
        // las directivas sin impacto: object/base/frame + Permissions-Policy.
        reportOnly: true,
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            imgSrc: ["'self'", "data:", "blob:"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            frameAncestors: ["'self'"],
            reportUri: '/api/csp-report',
        }
    },
    crossOriginEmbedderPolicy: false,
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
// LOTE B: sin impacto en inline — bloquea sensores no usados por la app
app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    next();
});

// Anti-caché de API: sin esto los GET de bandeja se sirven de caché HTTP
// (típico en móvil) y Mías muestra conteos viejos. Ver backend/no-store.js.
app.use('/api', require('./no-store').apiNoStore);

// FIX: el HTML del reporte (~1MB con JPEGs) superaba el límite global y el
// publish devolvía 413 (detectado en vivo). Solo las 2 rutas de publicación
// aceptan cuerpos grandes; el resto mantiene 100kb anti-DoS.
const _jsonSmall = express.json({ limit: '100kb' });
const _jsonReport = express.json({ limit: '5mb' });
const _jsonAudit = express.json({ limit: '256kb' }); // lotes de auditoría (50 × 4KB máx)
app.use((req, res, next) => {
    if (req.method === 'POST' && req.path === '/api/audit/events') {
        return _jsonAudit(req, res, next);
    }
    if (isLargeBodyRoute(req)) {
        return _jsonReport(req, res, next);
    }
    return _jsonSmall(req, res, next);
});
app.use(cookieParser());

// FIX SEGURIDAD #7: Configurar trust proxy para IP real detrás de proxy (Fly.io, Railway)
app.set('trust proxy', 1); // Confiar en el primer hop del proxy

// Límite global de API (defensa en profundidad). Los límites específicos
// de login/2FA/firma/PDF siguen aplicando por encima de este.
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    message: { error: 'Demasiadas solicitudes. Intente de nuevo en un minuto.' },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || req.socket.remoteAddress),
});
app.use('/api', apiLimiter);

// ── Password Strength Validation (21 CFR 11.300) ──
function validatePasswordStrength(password) {
    if (!password || password.length < 8) {
        return 'La contraseña debe tener al menos 8 caracteres';
    }
    if (password.length > 128) {
        return 'La contraseña no puede exceder 128 caracteres';
    }
    if (!/[A-Z]/.test(password)) {
        return 'La contraseña debe contener al menos una letra mayúscula';
    }
    if (!/[a-z]/.test(password)) {
        return 'La contraseña debe contener al menos una letra minúscula';
    }
    if (!/[0-9]/.test(password)) {
        return 'La contraseña debe contener al menos un número';
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
        return 'La contraseña debe contener al menos un carácter especial (!@#$%^&* etc.)';
    }
    return null; // null = válida
}

// ── Request Logging con Correlation ID ──
app.use((req, res, next) => {
    const start = Date.now();
    req.correlationId = crypto.randomBytes(8).toString('hex');
    res.setHeader('X-Correlation-ID', req.correlationId);
    res.on('finish', () => {
        const duration = Date.now() - start;
        const log = `[${req.correlationId}] ${req.method} ${res.statusCode} ${req.path} - ${duration}ms`;
        if (res.statusCode >= 400) {
            console.warn(`⚠️ ${log}`);
        } else if (req.path.startsWith('/api/')) {
            console.log(`📋 ${log}`);
        }
        // Log lento si supera 3s
        if (duration > 3000) {
            console.warn(`🐢 [${req.correlationId}] SLOW: ${req.method} ${req.path} - ${duration}ms`);
        }
    });
    next();
});

// ── Rate Limiting y Tracking de fallos ──
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,  // 15 minutos
    // 20 en producción. El E2E sube el tope por env: todos los tests salen
    // de la misma IP y agotaban el cupo antes del último archivo.
    max: Number(process.env.LOGIN_RATE_LIMIT_MAX || 20),  // máximo 20 intentos por IP
    message: { error: 'Demasiados intentos de login. Intente de nuevo en 15 minutos.' },
    standardHeaders: true,
    legacyHeaders: false,
    // FIX SEGURIDAD #7: Usar req.ip con trust proxy para IP real
    keyGenerator: (req) => ipKeyGenerator(req.ip || req.socket.remoteAddress),
});

const verifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,  // FIX SEGURIDAD: Reducido de 50 a 5 para prevenir brute-force de códigos de firma
    message: { error: 'Demasiados intentos de verificación. Intente de nuevo en 15 minutos.' },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || req.socket.remoteAddress),
});

// FASE 4 — limiter propio para firmar en sesión: el flujo legítimo genera
// varios intentos con credenciales VÁLIDAS (orden, versión) y el verify
// estricto (5/15min) los bloquearía (detectado por smoke E2E: 429 en la
// aprobación). 30/15min + bcrypt (~300ms/intento) sigue haciendo el
// brute-force online inviable (códigos de 128 bits).
const signLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: { error: 'Demasiados intentos de firma. Intente de nuevo en 15 minutos.' },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || req.socket.remoteAddress),
});

const tfaLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { error: 'Demasiados intentos de verificación 2FA. Intente de nuevo en 15 minutos.' },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || req.socket.remoteAddress),
});

// Passkeys: contador propio para no consumir el cupo del login/2FA clásico.
const webauthnLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { error: 'Demasiados intentos con passkey. Intente de nuevo en 15 minutos.' },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || req.socket.remoteAddress),
});

// PDF en servidor: render costoso (Chromium) → límite propio por IP.
const pdfLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    message: { error: 'Demasiadas descargas de PDF. Intente de nuevo en unos minutos.' },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || req.socket.remoteAddress),
});

// Auditoría de cliente: lotes pequeños y frecuentes (60 req/min por usuario).
const auditLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    message: { error: 'Demasiados eventos de auditoría. Intente de nuevo en un minuto.' },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => (req.user && req.user.username) ? 'u:' + req.user.username : ipKeyGenerator(req.ip || req.socket.remoteAddress),
});

// Track de fallos por usuario (en memoria)
const _userFailures = new Map(); // username -> { count, lockedUntil }

function checkUserBlock(username) {
    const userData = _userFailures.get(username);
    if (userData && userData.lockedUntil > Date.now()) {
        const waitSec = Math.ceil((userData.lockedUntil - Date.now()) / 1000);
        return { blocked: true, waitSeconds: waitSec };
    }
    return { blocked: false };
}

function recordFailedAttempt(username) {
    let userData = _userFailures.get(username) || { count: 0, lockedUntil: 0 };
    userData.count++;
    if (userData.count >= 5 && !userData.lockedUntil) {
        userData.lockedUntil = Date.now() + 5 * 60 * 1000; // 5 minutos
    }
    if (userData.lockedUntil < Date.now()) {
        userData.count = 1;
        userData.lockedUntil = 0;
    }
    _userFailures.set(username, userData);
}

function clearUserFailure(username) {
    _userFailures.delete(username);
}

// Track de fallos por IP para alertas
const _ipFailures = new Map(); // ip -> { count, lastFailure }

function checkAndAlertIP(ip, username) {
    let ipData = _ipFailures.get(ip) || { count: 0, lastFailure: 0 };
    const now = Date.now();
    
    if (now - ipData.lastFailure < 5 * 60 * 1000) { // 5 minutos
        ipData.count++;
    } else {
        ipData.count = 1;
    }
    ipData.lastFailure = now;
    _ipFailures.set(ip, ipData);
    
    // Alerta si +3 fallos en 5 minutos
    if (ipData.count >= 3) {
        console.warn(`⚠️ ALERTA DE SEGURIDAD: ${ipData.count} intentos fallidos desde IP ${ip} para usuario ${username}`);
    }
}


// ── Proxy /api/ml/* → Python ML Service (ver ml-proxy.js) ──
const crypto = require('crypto');

// LOTE B: proxy extraído a ml-proxy.js (https + X-API-Key del servidor)
const { createMlProxy } = require('./ml-proxy');
const { isLargeBodyRoute } = require('./body-limits');
app.use('/api/ml', requireAuth, createMlProxy({
    target: () => deploymentConfig.get().mlServiceUrl,
    apiKey: process.env.ML_API_KEY || '',
}));

// ── Inicializar BD al arrancar ────────
const startTime = Date.now();
let server;

(async () => {
    await db.initDatabase();
    try {
        await deploymentConfig.load(db);
    } catch (err) {
        console.error('⚠️ No se pudo cargar deployment_settings — usando env:', err.message);
    }
    await db.createInitialAdmin();

    // '0.0.0.0' es requerido por el entorno de despliegue para detectar el puerto
    server = app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 Servidor corriendo en http://0.0.0.0:${PORT}`);
        console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
    });

    // ── Graceful shutdown (solo para producción) ──
    const shutdown = (signal) => {
        console.log(`🛑 ${signal} recibido, cerrando servidor...`);
        pdfRenderer.close().catch(() => {});
        if (server) {
            server.close(() => {
                console.log('✅ Servidor cerrado correctamente');
                process.exit(0);
            });
            // Forzar cierre después de 10s
            setTimeout(() => process.exit(1), 10000);
        }
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    
    // Capturar errores no manejados
    process.on('uncaughtException', (err) => {
        console.error('❌ Error no capturado:', err.message);
        process.exit(1);
    });
    
    process.on('unhandledRejection', (reason) => {
        console.error('⚠️ Promesa rechazada:', String(reason));
    });

    // Limpiar blacklist expirada cada hora
    setInterval(() => db.cleanExpiredBlacklist().catch(() => {}), 3600000);

    // Limpiar Maps de tracking de fallos cada 30 minutos para evitar memory leak
    setInterval(() => {
        const now = Date.now();
        const ONE_HOUR = 60 * 60 * 1000;
        for (const [u, d] of _userFailures) {
            if (now - (d.lockedUntil || 0) > ONE_HOUR && (d.count || 0) === 0) {
                _userFailures.delete(u);
            } else if (d.lockedUntil && d.lockedUntil < now && (d.count || 0) > 0) {
                _userFailures.set(u, { count: 0, lockedUntil: 0 });
            }
        }
        for (const [ip, d] of _ipFailures) {
            if (now - (d.lastFailure || 0) > ONE_HOUR) {
                _ipFailures.delete(ip);
            }
        }
    }, 30 * 60 * 1000);
})();

// ── Extraer token crudo ───────────────
function extractRawToken(req) {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) return header.split(' ')[1];
    if (req.cookies?.token) return req.cookies.token;
    return null;
}

// ── Middleware JWT ────────────────────
function requireAuth(req, res, next) {
    const token = extractRawToken(req);
    if (!token) {
        return res.status(401).json({ error: 'Token requerido', code: 'AUTH_INVALID' });
    }

    // CSRF: no-GET debe usar Authorization header (no cookie)
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
        const header = req.headers.authorization;
        if (!header?.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Se requiere autenticación por header para esta operación', code: 'AUTH_INVALID' });
        }
    }
    
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' });
    } catch {
        return res.status(401).json({ error: 'Token inválido o expirado', code: 'AUTH_INVALID' });
    }

    // Verificar si el token fue revocado
    db.isTokenBlacklisted(token).then(revoked => {
        if (revoked) return res.status(401).json({ error: 'Token revocado — inicie sesión nuevamente', code: 'AUTH_INVALID' });
        req.rawToken = token;
        next();
    }).catch((err) => {
        console.error('❌ Error al verificar blacklist — denegando acceso (fail-closed):', err.message);
        return res.status(503).json({ error: 'Servicio temporalmente no disponible. Intente nuevamente.' });
    });
}

function requireAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Se requieren privilegios de administrador' });
    }
    next();
}

function getClientIP(req) {
    return req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
}

// ========================================
// RUTAS
// ========================================

// Raíz - información del servicio
app.get('/', (req, res) => {
    res.json({ 
        ok: true, 
        service: 'StatAnalyzer Pro API',
        version: '2.1.0',
        status: 'running',
        endpoints: [
            '/api/health',
            '/api/login', 
            '/api/me',
            '/api/audit',
            '/api/audit/event'
        ]
    });
});

// Health check — info básica (sin exponer memoria, PID, uptime)
app.get('/api/health', async (req, res) => {
    let dbStatus = 'unknown';
    try {
        await db.run('SELECT 1');
        dbStatus = 'connected';
    } catch {
        dbStatus = 'disconnected';
    }
    
    res.json({
        ok: true,
        service: 'StatAnalyzer Pro API',
        version: '2.1.0',
        timestamp: new Date().toISOString(),
        database: dbStatus,
    });
});

// CSP violation reports (report-only mode — collect violations)
app.post('/api/csp-report', express.json({ type: 'application/csp-report' }), (req, res) => {
    console.warn('CSP violation:', JSON.stringify(req.body, null, 2));
    res.status(204).end();
});

// Métricas del servidor (solo admin)
app.get('/api/metrics', requireAuth, requireAdmin, async (req, res) => {
    const [users, auditLogs] = await Promise.all([db.getAllUsers(), db.getAuditLog(1)]);
    
    res.json({
        ok: true,
        metrics: {
            totalUsers: users?.length || 0,
            activeUsers: users?.filter(u => u.active === 1)?.length || 0,
            totalAuditLogs: auditLogs?.length > 0 ? 'available' : 'empty',
            uptime: `${Math.floor((Date.now() - startTime) / 1000)}s`,
            nodeVersion: process.version,
            platform: process.platform,
            memoryUsage: {
                rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`,
                heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
            },
        },
    });
});



// POST /api/login
app.post('/api/login', loginLimiter, async (req, res) => {
    const { username, password } = req.body;
    const ip        = getClientIP(req);
    const userAgent = req.headers['user-agent'];

    if (!username?.trim() || !password?.trim()) {
        return res.status(400).json({ error: 'Usuario y contraseña son requeridos' });
    }

    // Verificar bloqueo temporal por usuario
    const userBlock = checkUserBlock(username.trim());
    if (userBlock.blocked) {
        return res.status(429).json({ 
            error: `Usuario bloqueado temporalmente. Espere ${userBlock.waitSeconds} segundos.` 
        });
    }

    try {
        const user = await db.getUserByUsername(username.trim());

        if (!user) {
            recordFailedAttempt(username.trim());
            checkAndAlertIP(ip, username.trim());
            await db.logAccess({ username, action: 'LOGIN', success: false, ip, userAgent });
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        const passwordOk = await bcrypt.compare(password, user.password);
        if (!passwordOk) {
            recordFailedAttempt(username.trim());
            checkAndAlertIP(ip, username.trim());
            await db.logAccess({ username, action: 'LOGIN', success: false, ip, userAgent });
            return res.status(401).json({ error: 'Credenciales incorrectas' });
        }

        // Login exitoso: limpiar bloqueos
        clearUserFailure(username.trim());
        await db.updateLastLogin(username, maskIP(ip));

        // Verificar si debe cambiar contraseña temporal
        const mustChangePassword = user.password_temp === 1;

        // Verificar 2FA
        const tfaEnabled = await db.has2FAEnabled(user.username);
        if (tfaEnabled) {
            const webauthnCreds = await db.getWebAuthnCredentials(user.username);
            // Generar token temporal (5 min, solo para verificar 2FA)
            const tempToken = jwt.sign(
                { id: user.id, username: user.username, role: user.role, empresa: user.empresa || 'general', tfaPending: true },
                process.env.JWT_SECRET,
                { expiresIn: '5m', issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' }
            );
            await db.logAccess({ username, action: 'LOGIN_2FA_REQUIRED', success: true, ip, userAgent });
            return res.json({
                ok: true, requires2FA: true, hasWebAuthn: webauthnCreds.length > 0,
                tempToken, username: user.username, role: user.role, empresa: user.empresa || 'general',
            });
        }

        await db.logAccess({ username, action: 'LOGIN', success: true, ip, userAgent });

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role, empresa: user.empresa || 'general' },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '8h', issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' }
        );

        // Enviar token como cookie httpOnly (cross-origen: GitHub Pages → Fly.io)
        res.cookie('token', token, cookieOptions(process.env, deploymentConfig.get().cookieSameSite));

        // FIX SEGURIDAD #1: Nunca retornar password en la respuesta
        return res.json({ ok: true, token, username: user.username, role: user.role, empresa: user.empresa || 'general', mustChangePassword });

    } catch (err) {
        console.error('Error en login:', err);
        return res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST /api/logout
app.post('/api/logout', requireAuth, async (req, res) => {
    await db.logAccess({
        username:  req.user.username,
        action:    'LOGOUT',
        success:   true,
        ip:        getClientIP(req),
        userAgent: req.headers['user-agent'],
    });
    // Revocar el token actual
    if (req.rawToken) {
        await db.blacklistToken(req.rawToken);
    }
    res.clearCookie('token', cookieBase(process.env, deploymentConfig.get().cookieSameSite));
    res.json({ ok: true });
});

// ── FASE 1 — Borradores de Validaciones ─────────────────────────
// Aditivo y por usuario: el borrador no es un registro GMP todavía, pero
// sobrevive al cierre del navegador. Los endpoints existentes no cambian.
function _draftParam(v, max) {
    const s = String(v || '').trim();
    if (!s || s.length > (max || 80)) return null;
    return /^[a-z0-9-]+$/.test(s) ? s : null;
}

app.get('/api/val/v1/drafts/:category/:entity', requireAuth, async (req, res) => {
    const category = _draftParam(req.params.category);
    const entity = _draftParam(req.params.entity);
    if (!category || !entity) return res.status(400).json({ error: 'Categoría o entidad no válida' });
    try {
        const row = await db.getValidationDraft({ username: req.user.username, category, entity });
        res.json({ ok: true, draft: row ? { data: row.data, updated_at: row.updated_at } : null });
    } catch (err) {
        console.error('Error reading validation draft:', err);
        res.status(500).json({ error: 'Error al leer el borrador' });
    }
});

app.put('/api/val/v1/drafts/:category/:entity', requireAuth, async (req, res) => {
    const category = _draftParam(req.params.category);
    const entity = _draftParam(req.params.entity);
    if (!category || !entity) return res.status(400).json({ error: 'Categoría o entidad no válida' });
    const data = req.body && req.body.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return res.status(400).json({ error: 'Los datos del borrador deben ser un objeto' });
    }
    try {
        const row = await db.saveValidationDraft({ username: req.user.username, category, entity, data });
        res.json({ ok: true, updated_at: row && row.updated_at });
    } catch (err) {
        console.error('Error saving validation draft:', err);
        res.status(500).json({ error: 'Error al guardar el borrador' });
    }
});

// ── FASE 2 — Registro inmutable de protocolos ────────────────────
const _VAL_PROTOCOL_PHASES = ['DQ', 'IQ', 'OQ', 'PQ'];
function _protocolText(v, max) {
    const s = String(v || '').trim();
    if (!s || s.length > (max || 120)) return null;
    return s;
}

app.post('/api/val/v1/protocols', requireAuth, requireAdmin, async (req, res) => {
    try {
        const body = req.body || {};
        const category = _draftParam(body.category);
        const entity = _draftParam(body.entity);
        const phase = String(body.phase || '').trim().toUpperCase();
        const code = _protocolText(body.code, 120);
        const version = _protocolText(body.version, 40);
        const filename = _protocolText(body.filename, 160);
        if (!category || !entity) return res.status(400).json({ error: 'Categoría o entidad no válida' });
        if (_VAL_PROTOCOL_PHASES.indexOf(phase) < 0) return res.status(400).json({ error: 'Fase no válida' });
        if (!code || !version) return res.status(400).json({ error: 'Código y versión son obligatorios' });
        if (!filename || !/^[A-Za-z0-9._ -]+\.docx$/.test(filename)) {
            return res.status(400).json({ error: 'Nombre de archivo no válido' });
        }
        const raw = String(body.fileBase64 || '').replace(/^data:[^;]+;base64,/, '');
        if (!raw || raw.length > 6 * 1024 * 1024) return res.status(400).json({ error: 'Archivo ausente o demasiado grande' });
        let fileData;
        try { fileData = Buffer.from(raw, 'base64'); } catch (e) { return res.status(400).json({ error: 'Archivo no válido' }); }
        if (!fileData.length || fileData.length > 4 * 1024 * 1024) {
            return res.status(400).json({ error: 'El archivo debe pesar entre 1 byte y 4 MB' });
        }
        const sha256 = crypto.createHash('sha256').update(fileData).digest('hex');
        const row = await db.saveValidationProtocol({
            category, entity, phase, code, version, filename, sha256,
            username: req.user.username,
            details: { code, version, filename },
            fileData,
        });
        if (!row) return res.status(500).json({ error: 'No se pudo registrar el protocolo' });
        if (row.created !== false) {
            await db.logAuditEvent({
                username: req.user.username, action: 'PROTOCOL_REGISTERED', success: 1,
                ip: getClientIP(req), userAgent: req.headers['user-agent'], module: 'VALIDACIONES',
                details: JSON.stringify({ protocolId: row.id, category, entity, phase, code, version, filename }),
            });
        } else if (row.renamed) {
            await db.logAuditEvent({
                username: req.user.username, action: 'PROTOCOL_RENAMED', success: 1,
                ip: getClientIP(req), userAgent: req.headers['user-agent'], module: 'VALIDACIONES',
                details: JSON.stringify({ protocolId: row.id, previousFilename: row.previousFilename, filename: row.filename }),
            });
        }
        res.status(row.created === false ? 200 : 201).json({
            ok: true, duplicate: row.created === false, renamed: row.renamed === true,
            protocol: {
                id: row.id, category: row.category, entity: row.entity, phase: row.phase,
                code: row.code, version: row.version, filename: row.filename,
                sha256: row.sha256, username: row.username, created_at: row.created_at,
            },
        });
    } catch (err) {
        console.error('Error registering validation protocol:', err);
        res.status(500).json({ error: 'Error al registrar el protocolo' });
    }
});

app.get('/api/val/v1/protocols', requireAuth, requireAdmin, async (req, res) => {
    try {
        const category = req.query.category ? _draftParam(req.query.category) : null;
        const entity = req.query.entity ? _draftParam(req.query.entity) : null;
        const phase = req.query.phase ? String(req.query.phase).toUpperCase() : null;
        if ((req.query.category && !category) || (req.query.entity && !entity) || (phase && _VAL_PROTOCOL_PHASES.indexOf(phase) < 0)) {
            return res.status(400).json({ error: 'Filtro no válido' });
        }
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 50));
        const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
        const filtros = { category, entity, phase };
        const protocols = await db.listValidationProtocols(Object.assign({}, filtros, { limit, offset }));
        const total = await db.countValidationProtocols(filtros);
        res.json({ ok: true, protocols, total });
    } catch (err) {
        console.error('Error listing validation protocols:', err);
        res.status(500).json({ error: 'Error al listar los protocolos' });
    }
});

app.get('/api/val/v1/protocols/:id/download', requireAuth, requireAdmin, async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID no válido' });
        const row = await db.getValidationProtocol(id);
        if (!row) return res.status(404).json({ error: 'Protocolo no encontrado' });
        const buf = Buffer.isBuffer(row.file_data) ? row.file_data : Buffer.from(String(row.file_data || ''), 'base64');
        if (!buf.length) return res.status(404).json({ error: 'Archivo no disponible' });
        const safeName = String(row.filename || ('protocolo-' + id + '.docx')).replace(/["\\\r\n]/g, '_');
        await db.logAuditEvent({
            username: req.user.username, action: 'PROTOCOL_DOWNLOADED', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'], module: 'VALIDACIONES',
            details: JSON.stringify({ protocolId: row.id, filename: row.filename }),
        });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', 'attachment; filename="' + safeName + '"');
        res.setHeader('Content-Length', String(buf.length));
        res.send(buf);
    } catch (err) {
        console.error('Error downloading validation protocol:', err);
        res.status(500).json({ error: 'Error al descargar el protocolo' });
    }
});

// ── FASE 4 — Ajustes y reportes de Validaciones ──────────────────
const _VAL_ROLES = ['admin', 'supervisor', 'analista', 'gerente', 'coordinador', 'user', 'readonly'];

function _cleanValSettings(body) {
    const src = body || {};
    const out = {};
    if (src.orgName !== undefined) {
        const s = String(src.orgName || '').trim();
        if (!s || s.length > 120) return { error: 'El nombre de la organización es obligatorio (máx. 120)' };
        out.orgName = s;
    }
    if (src.logoUrl !== undefined) {
        const s = String(src.logoUrl || '').trim();
        if (s && (!/^https?:\/\//i.test(s) || s.length > 500)) return { error: 'El logo debe ser una URL http(s) de hasta 500 caracteres' };
        out.logoUrl = s;
    }
    for (const key of ['logoHeader', 'logoPortada']) {
        if (src[key] === undefined) continue;
        const s = String(src[key] || '').trim();
        if (s && (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s) || s.length > 800000)) {
            return { error: 'El logo debe ser PNG en base64 de hasta ~600 KB' };
        }
        out[key] = s;
    }
    if (src.numberingPrefix !== undefined) {
        const s = String(src.numberingPrefix || '').trim().toUpperCase();
        if (!/^[A-Z0-9-]{1,20}$/.test(s)) return { error: 'El prefijo de numeración admite A-Z, 0-9 y guion (1-20)' };
        out.numberingPrefix = s;
    }
    for (const key of ['reviewRoles', 'approveRoles']) {
        if (src[key] === undefined) continue;
        if (!Array.isArray(src[key])) return { error: 'Los roles deben ser una lista' };
        const roles = Array.from(new Set(src[key].map((r) => String(r || '').trim().toLowerCase()).filter((r) => _VAL_ROLES.indexOf(r) >= 0)));
        if (!roles.length) return { error: 'Debe indicar al menos un rol' };
        out[key] = roles.slice(0, 10);
    }
    return { value: out };
}

app.get('/api/val/v1/settings', requireAuth, async (req, res) => {
    try {
        res.json({ ok: true, settings: await db.getValidationSettings(req.user.empresa || 'general') });
    } catch (err) {
        console.error('Error reading validation settings:', err);
        res.status(500).json({ error: 'Error al leer la configuración' });
    }
});

app.put('/api/val/v1/settings', requireAuth, requireAdmin, async (req, res) => {
    const clean = _cleanValSettings(req.body);
    if (clean.error) return res.status(400).json({ error: clean.error });
    try {
        const empresa = req.user.empresa || 'general';
        const current = await db.getValidationSettings(empresa);
        const next = await db.saveValidationSettings(empresa, Object.assign({}, current, clean.value));
        await db.logAuditEvent({
            username: req.user.username, action: 'VALIDATION_SETTINGS_UPDATED', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'], module: 'VALIDACIONES',
            details: JSON.stringify({ keys: Object.keys(clean.value), empresa }),
        });
        res.json({ ok: true, settings: next });
    } catch (err) {
        console.error('Error saving validation settings:', err);
        res.status(500).json({ error: 'Error al guardar la configuración' });
    }
});

// ── FASE 1 — Configuración de despliegue (solo admin) ──
app.get('/api/admin/deployment', requireAuth, requireAdmin, (req, res) => {
    res.json({ ok: true, settings: deploymentConfig.get(), defaults: deploymentConfig.envDefaults() });
});

app.post('/api/admin/deployment/validate', requireAuth, requireAdmin, async (req, res) => {
    try {
        const input = req.body || {};
        const { value, errors } = deploymentConfig.normalizeConfig(input, deploymentConfig.get());
        const checks = [{ name: 'config', ok: errors.length === 0, errors }];

        if (input.databaseUrl) {
            const dbCheck = await checkDatabase(input.databaseUrl);
            checks.push(Object.assign({ name: 'databaseUrl' }, dbCheck));
        }

        const ok = checks.every((c) => c.ok);
        res.status(ok ? 200 : 400).json({ ok, checks, settings: value });
    } catch (err) {
        console.error('Error validando deployment settings:', err);
        res.status(500).json({ error: 'Error al validar la configuración' });
    }
});

app.post('/api/admin/deployment/apply', requireAuth, requireAdmin, async (req, res) => {
    try {
        const input = req.body || {};
        if (input.databaseUrl) {
            return res.status(400).json({
                error: 'databaseUrl no se aplica en Fase 1: se valida y se migra con los scripts; requiere reinicio/deploy',
                restartRequired: true,
            });
        }
        const { value, errors } = deploymentConfig.normalizeConfig(input, deploymentConfig.get());
        if (errors.length) return res.status(400).json({ error: 'Configuración inválida', errors });
        if (!Object.keys(value).length) return res.status(400).json({ error: 'Nada que aplicar' });

        const stored = deploymentConfig.pick(await db.getDeploymentSettings());
        const before = deploymentConfig.get();
        const saved = await deploymentConfig.save(db, Object.assign({}, stored, value));
        await db.logAuditEvent({
            username: req.user.username, action: 'DEPLOYMENT_SETTINGS_UPDATED', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'], module: 'ADMIN',
            details: { keys: Object.keys(value) },
        });

        const warnings = [];
        const waChanged = (value.webauthnRpId && value.webauthnRpId !== before.webauthnRpId) ||
            (value.webauthnOrigins && JSON.stringify(value.webauthnOrigins) !== JSON.stringify(before.webauthnOrigins));
        if (waChanged) {
            warnings.push('Cambiar WebAuthn puede invalidar las passkeys existentes; hay que re-enrolarlas.');
        }
        if (value.mlServiceUrl && value.mlServiceUrl !== before.mlServiceUrl) {
            warnings.push('Verifica /api/ml/health después de aplicar; el apply no hace health-check del ML.');
        }
        if (value.cookieSameSite && value.cookieSameSite !== before.cookieSameSite && value.cookieSameSite !== 'none') {
            const origin = req.headers.origin;
            try {
                if (origin && new URL(origin).hostname !== req.hostname) {
                    warnings.push('sameSite=' + value.cookieSameSite + ' con frontend y backend en dominios distintos puede impedir el envío de la cookie.');
                }
            } catch (e) { /* origen inválido: lo valida CORS */ }
        }
        const corsChanged = value.corsOrigins && JSON.stringify(value.corsOrigins) !== JSON.stringify(before.corsOrigins);
        if (corsChanged && req.headers.origin && !value.corsOrigins.includes(req.headers.origin)) {
            warnings.push('El origen actual (' + req.headers.origin + ') ya no está permitido; la UI podría dejar de funcionar.');
        }
        res.json({ ok: true, settings: saved, warnings });
    } catch (err) {
        console.error('Error aplicando deployment settings:', err);
        res.status(500).json({ error: 'Error al aplicar la configuración' });
    }
});

// ── FASE 3 — Migración de datos (solo admin) ──
const _migrationJobs = new Map();

function _publicMigrationJob(job) {
    return {
        id: job.id,
        status: job.status,
        phase: job.phase,
        detail: job.detail,
        targetHost: job.targetHost,
        startedAt: job.startedAt,
        finishedAt: job.finishedAt,
        result: job.result,
        error: job.error,
        mismatches: job.mismatches || null,
        log: job.log.slice(-10),
    };
}

function _pruneMigrationJobs() {
    const cutoff = Date.now() - 60 * 60 * 1000;
    for (const [id, job] of _migrationJobs) {
        const t = Date.parse(job.finishedAt || job.startedAt);
        if (job.status !== 'running' && job.status !== 'queued' && (!t || t < cutoff)) _migrationJobs.delete(id);
    }
    while (_migrationJobs.size > 20) {
        const oldest = Array.from(_migrationJobs.entries()).sort((a, b) => String(a[1].startedAt).localeCompare(String(b[1].startedAt)))[0];
        if (!oldest) break;
        _migrationJobs.delete(oldest[0]);
    }
}

app.post('/api/admin/deployment/migrate', requireAuth, requireAdmin, async (req, res) => {
    const target = String((req.body && req.body.targetDatabaseUrl) || '').trim();
    const source = String(process.env.DATABASE_URL || '').trim();
    if (!target) return res.status(400).json({ error: 'Falta targetDatabaseUrl' });
    if (!dbMigrate.isPostgresUrl(target)) return res.status(400).json({ error: 'El destino debe ser postgres:// o postgresql://' });
    if (!source) return res.status(400).json({ error: 'El backend no usa PostgreSQL (DATABASE_URL no definido); no hay origen que migrar' });
    if (dbMigrate.sameDatabase(source, target)) return res.status(400).json({ error: 'El destino no puede ser la misma base que el origen' });

    const tools = dbMigrate.checkTools();
    if (!tools.ok) {
        return res.status(400).json({
            error: 'Faltan herramientas en el servidor: ' + tools.missing.join(', ') + '. Instala postgresql-client en la imagen.',
            missing: tools.missing,
        });
    }
    if (Array.from(_migrationJobs.values()).some((j) => j.status === 'running' || j.status === 'queued')) {
        return res.status(409).json({ error: 'Ya hay una migración en curso' });
    }

    let targetHost = '';
    try { targetHost = new URL(target).host; } catch (e) { /* ya validado */ }
    _pruneMigrationJobs();
    const job = {
        id: crypto.randomBytes(8).toString('hex'),
        status: 'queued',
        phase: 'queued',
        detail: 'En cola',
        targetHost,
        startedAt: new Date().toISOString(),
        finishedAt: null,
        result: null,
        error: null,
        mismatches: null,
        log: [],
    };
    _migrationJobs.set(job.id, job);

    await db.logAuditEvent({
        username: req.user.username, action: 'DEPLOYMENT_MIGRATION_STARTED', success: 1,
        ip: getClientIP(req), userAgent: req.headers['user-agent'], module: 'ADMIN',
        details: { jobId: job.id, targetHost },
    });

    dbMigrate.migrate({
        sourceUrl: source,
        targetUrl: target,
        onProgress: (phase, detail) => {
            job.phase = phase;
            job.detail = detail || '';
            job.log.push({ at: new Date().toISOString(), phase, detail: detail || '' });
            if (job.log.length > 20) job.log.shift();
        },
    }).then((result) => {
        job.status = 'success';
        job.phase = 'done';
        job.detail = 'Migración completada y verificada';
        job.result = result;
        job.finishedAt = new Date().toISOString();
        db.logAuditEvent({
            username: req.user.username, action: 'DEPLOYMENT_MIGRATION_FINISHED', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'], module: 'ADMIN',
            details: { jobId: job.id, targetHost, tables: Object.keys(result.tables || {}).length, rows: result.rows },
        }).catch(() => {});
    }).catch((err) => {
        job.status = 'error';
        job.phase = 'error';
        job.detail = 'Migración fallida';
        job.error = err && err.message ? err.message : 'Error desconocido';
        job.mismatches = err && err.mismatches ? err.mismatches : null;
        job.finishedAt = new Date().toISOString();
        db.logAuditEvent({
            username: req.user.username, action: 'DEPLOYMENT_MIGRATION_FINISHED', success: 0,
            ip: getClientIP(req), userAgent: req.headers['user-agent'], module: 'ADMIN',
            details: { jobId: job.id, targetHost, error: job.error },
        }).catch(() => {});
    });

    res.status(202).json({ ok: true, job: _publicMigrationJob(job) });
});

app.get('/api/admin/deployment/migrate', requireAuth, requireAdmin, (req, res) => {
    const jobs = Array.from(_migrationJobs.values())
        .sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)))
        .slice(0, 10)
        .map(_publicMigrationJob);
    res.json({ ok: true, jobs });
});

app.get('/api/admin/deployment/migrate/:id', requireAuth, requireAdmin, (req, res) => {
    const job = _migrationJobs.get(String(req.params.id || ''));
    if (!job) return res.status(404).json({ error: 'Migración no encontrada' });
    res.json({ ok: true, job: _publicMigrationJob(job) });
});

app.get('/api/val/v1/reports', requireAuth, requireAdmin, async (req, res) => {
    try {
        const report = await db.getValidationReport();
        const recent = await db.listValidationProtocols({ limit: 5 });
        res.json({ ok: true, report, recent });
    } catch (err) {
        console.error('Error building validation report:', err);
        res.status(500).json({ error: 'Error al generar el reporte' });
    }
});

// GET /api/me — restaura sesión desde cookie httpOnly
app.get('/api/me', requireAuth, async (req, res) => {
    // shortcut: el token también viaja en el body porque el frontend lo guarda
    // para el header Authorization cuando el navegador bloquea cookies de
    // terceros (GitHub Pages → Fly.io). Quitarlo exige sesión cookie-only con
    // CSP en enforce; mientras tanto el httpOnly de la cookie no alcanza.
    const token = jwt.sign(
        { id: req.user.id, username: req.user.username, role: req.user.role, empresa: req.user.empresa || 'general' },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '8h', issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' }
    );
    try {
        const user = await db.getUserByUsername(req.user.username);
        if (user) {
            const profile = perfilPublico(user);
            const has2FA = await db.has2FAEnabled(req.user.username);
            return res.json({ ok: true, username: req.user.username, role: req.user.role, empresa: req.user.empresa || 'general', token, profile, has2FA, mustChangePassword: !!(user.password_temp === 1) });
        }
    } catch (_) { /* fallback: omitir perfil */ }
    const [has2FA, current] = await Promise.all([
        db.has2FAEnabled(req.user.username).catch(() => false),
        db.getUserByUsername(req.user.username).catch(() => null),
    ]);
    res.json({ ok: true, username: req.user.username, role: req.user.role, empresa: req.user.empresa || 'general', token, has2FA, mustChangePassword: !!(current && current.password_temp === 1) });
});

// FIX SEGURIDAD #2: Solo admin puede ver la ML API Key
app.get('/api/ml-api-key', requireAuth, requireAdmin, (req, res) => {
    // La clave se queda en el servidor: el proxy /api/ml la inyecta.
    // Se conserva el endpoint solo para diagnóstico de configuración.
    res.json({ ok: true, configured: !!process.env.ML_API_KEY });
});

// ── 2FA (TOTP) Endpoints ──────────────────────────
// POST /api/2fa/setup — genera secreto TOTP + QR (usuario autenticado)
app.post('/api/2fa/setup', requireAuth, async (req, res) => {
    try {
        const username = req.user.username;
        // Verificar que no esté ya habilitado
        const already = await db.has2FAEnabled(username);
        if (already) {
            return res.status(400).json({ error: '2FA ya está habilitado. Desactívalo primero para regenerar.' });
        }
        const secret = generateSecret();
        await db.save2FASecret(username, secret);
        const otpauth = totpKeyuri(username, secret);
        const qrDataUrl = await QRCode.toDataURL(otpauth);
        await db.logAuditEvent({
            username, action: '2FA_SETUP', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: null
        });
        res.json({ ok: true, secret, qr: qrDataUrl });
    } catch (err) {
        console.error('Error 2FA setup:', err);
        res.status(500).json({ error: 'Error al generar código 2FA' });
    }
});

// POST /api/2fa/enable — activa 2FA tras verificar código
app.post('/api/2fa/enable', requireAuth, async (req, res) => {
    try {
        const { token } = req.body;
        if (!token) return res.status(400).json({ error: 'Código TOTP requerido' });
        const username = req.user.username;
        const secret = await db.get2FASecret(username);
        if (!secret) return res.status(400).json({ error: 'No hay secreto 2FA pendiente. Ejecuta /api/2fa/setup primero.' });
        const isValid = verifyTOTP(token, secret);
        if (!isValid) return res.status(401).json({ error: 'Código TOTP inválido' });
        await db.enable2FA(username);
        await db.logAuditEvent({
            username, action: '2FA_ENABLED', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: null
        });
        res.json({ ok: true, message: '2FA activado correctamente' });
    } catch (err) {
        console.error('Error 2FA enable:', err);
        res.status(500).json({ error: 'Error al activar 2FA' });
    }
});

// POST /api/2fa/disable — desactiva 2FA (requiere contraseña actual + admin)
app.post('/api/2fa/disable', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username?.trim() || !password?.trim()) {
            return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
        }
        // Verificar contraseña del admin que ejecuta
        const adminUser = await db.getUserByUsername(req.user.username);
        if (!adminUser || !await bcrypt.compare(password, adminUser.password)) {
            return res.status(401).json({ error: 'Contraseña de administrador incorrecta' });
        }
        // Una passkey sin TOTP deja al usuario sin método de respaldo.
        const passkeys = await db.getWebAuthnCredentials(username.trim());
        if (passkeys.length) {
            return res.status(400).json({
                error: `Elimina las ${passkeys.length} passkey(s) de ${username.trim()} antes de desactivar el 2FA. El TOTP es el método de respaldo.`,
            });
        }
        await db.disable2FA(username.trim());
        await db.logAuditEvent({
            username: req.user.username, action: `2FA_DISABLED:${username.trim()}`, success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: { targetUser: username.trim() }
        });
        res.json({ ok: true, message: '2FA desactivado para ' + username.trim() });
    } catch (err) {
        console.error('Error 2FA disable:', err);
        res.status(500).json({ error: 'Error al desactivar 2FA' });
    }
});

// ── Admin 2FA management for any user ────────────
// GET /api/users/:id/2fa — obtener estado 2FA de un usuario
app.get('/api/users/:id/2fa', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const user = await db.getUserById(id);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
        const enabled = await db.has2FAEnabled(user.username);
        res.json({ ok: true, username: user.username, enabled });
    } catch (err) {
        console.error('Error getting 2FA status:', err);
        res.status(500).json({ error: 'Error al consultar estado 2FA' });
    }
});

// POST /api/users/:id/2fa/setup — admin genera secreto TOTP + QR para un usuario
app.post('/api/users/:id/2fa/setup', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const user = await db.getUserById(id);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
        const already = await db.has2FAEnabled(user.username);
        if (already) {
            return res.status(400).json({ error: '2FA ya está habilitado para este usuario' });
        }
        const secret = generateSecret();
        await db.save2FASecret(user.username, secret);
        const otpauth = totpKeyuri(user.username, secret);
        const qrDataUrl = await QRCode.toDataURL(otpauth);
        await db.logAuditEvent({
            username: req.user.username, action: `2FA_SETUP:${user.username}`, success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: { targetUser: user.username }
        });
        res.json({ ok: true, username: user.username, secret, qr: qrDataUrl });
    } catch (err) {
        console.error('Error admin 2FA setup:', err);
        res.status(500).json({ error: 'Error al generar código 2FA' });
    }
});

// POST /api/users/:id/2fa/enable — admin activa 2FA para un usuario
app.post('/api/users/:id/2fa/enable', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { token } = req.body;
        if (!token) return res.status(400).json({ error: 'Código TOTP requerido' });
        const user = await db.getUserById(id);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
        const secret = await db.get2FASecret(user.username);
        if (!secret) return res.status(400).json({ error: 'No hay secreto 2FA pendiente. Ejecuta setup primero.' });
        const isValid = verifyTOTP(token, secret);
        if (!isValid) return res.status(401).json({ error: 'Código TOTP inválido' });
        await db.enable2FA(user.username);
        await db.logAuditEvent({
            username: req.user.username, action: `2FA_ENABLED:${user.username}`, success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: { targetUser: user.username }
        });
        res.json({ ok: true, message: `2FA activado para ${user.username}` });
    } catch (err) {
        console.error('Error admin 2FA enable:', err);
        res.status(500).json({ error: 'Error al activar 2FA' });
    }
});

// POST /api/users/:id/2fa/disable — admin desactiva 2FA para un usuario
app.post('/api/users/:id/2fa/disable', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const user = await db.getUserById(id);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
        const passkeys = await db.getWebAuthnCredentials(user.username);
        if (passkeys.length) {
            return res.status(400).json({
                error: `Elimina las ${passkeys.length} passkey(s) de ${user.username} antes de desactivar el 2FA. El TOTP es el método de respaldo.`,
            });
        }
        await db.disable2FA(user.username);
        await db.logAuditEvent({
            username: req.user.username, action: `2FA_DISABLED:${user.username}`, success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: { targetUser: user.username }
        });
        res.json({ ok: true, message: `2FA desactivado para ${user.username}` });
    } catch (err) {
        console.error('Error admin 2FA disable:', err);
        res.status(500).json({ error: 'Error al desactivar 2FA' });
    }
});

// POST /api/2fa/verify-login — segundo paso: verificar TOTP con tempToken
app.post('/api/2fa/verify-login', tfaLimiter, async (req, res) => {
    try {
        const { tempToken, token } = req.body;
        if (!tempToken || !token) {
            return res.status(400).json({ error: 'tempToken y código TOTP requeridos' });
        }
        let payload;
        try {
            payload = jwt.verify(tempToken, process.env.JWT_SECRET, { issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' });
        } catch {
            return res.status(401).json({ error: 'Token temporal inválido o expirado. Inicie sesión nuevamente.' });
        }
        if (!payload.tfaPending) {
            return res.status(401).json({ error: 'Token no es de verificación 2FA' });
        }
        const secret = await db.get2FASecret(payload.username);
        if (!secret) return res.status(400).json({ error: '2FA no configurado para este usuario' });
        const isValid = verifyTOTP(token, secret);
        if (!isValid) {
            await db.logAuditEvent({
                username: payload.username, action: '2FA_VERIFY_FAILED', success: 0,
                ip: getClientIP(req), userAgent: req.headers['user-agent'],
                module: 'AUTH', details: null
            });
            return res.status(401).json({ error: 'Código TOTP inválido' });
        }
        // Generar token real
        const realToken = jwt.sign(
            { id: payload.id, username: payload.username, role: payload.role, empresa: payload.empresa || 'general' },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '8h', issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' }
        );
        res.cookie('token', realToken, cookieOptions(process.env, deploymentConfig.get().cookieSameSite));
        await db.logAccess({ username: payload.username, action: 'LOGIN', success: true, ip: getClientIP(req), userAgent: req.headers['user-agent'] });
        res.json({ ok: true, token: realToken, username: payload.username, role: payload.role, empresa: payload.empresa || 'general' });
    } catch (err) {
        console.error('Error 2FA verify-login:', err);
        res.status(500).json({ error: 'Error al verificar 2FA' });
    }
});

// GET /api/2fa/status — consulta si el usuario tiene 2FA habilitado
app.get('/api/2fa/status', requireAuth, async (req, res) => {
    try {
        const enabled = await db.has2FAEnabled(req.user.username);
        res.json({ ok: true, enabled });
    } catch (err) {
        console.error('Error checking 2FA status:', err);
        res.status(500).json({ error: 'Error al consultar estado 2FA' });
    }
});

// ── WebAuthn / passkeys ───────────────────────────
// Registro: requiere sesión y contraseña actual (no basta una sesión robada).
app.post('/api/webauthn/register/options', requireAuth, webauthnLimiter, async (req, res) => {
    try {
        const { password } = req.body || {};
        const account = await db.getUserByUsername(req.user.username);
        if (!account || !await bcrypt.compare(String(password || ''), account.password)) {
            return res.status(401).json({ error: 'Contraseña actual incorrecta' });
        }
        // La passkey es el segundo factor rápido, pero el TOTP debe seguir
        // activo como respaldo: sin él, perder el dispositivo = perder la cuenta.
        if (!await db.has2FAEnabled(account.username)) {
            return res.status(400).json({ error: 'Activa el código 2FA (TOTP) antes de registrar una passkey, para conservar un método de respaldo.' });
        }
        const creds = await db.getWebAuthnCredentials(account.username);
        const options = await generateRegistrationOptions({
            rpName: WEBAUTHN_RP_NAME,
            rpID: webauthnRpId(),
            userName: account.username,
            userID: new TextEncoder().encode(String(account.id)),
            timeout: 60000,
            attestationType: 'none',
            excludeCredentials: creds.map((c) => ({ id: c.credential_id, transports: _transports(c.transports) })),
            authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
        });
        // Uint8Array no viaja como base64url en JSON sin convertir.
        options.user.id = b64url.encode(options.user.id);
        await db.saveWebAuthnChallenge(account.username, options.challenge, 'registration');
        res.json({ ok: true, options });
    } catch (err) {
        console.error('Error WebAuthn register options:', err);
        res.status(500).json({ error: 'Error al preparar el registro de la passkey' });
    }
});

app.post('/api/webauthn/register/verify', requireAuth, webauthnLimiter, async (req, res) => {
    try {
        const { response, password, deviceName } = req.body || {};
        const account = await db.getUserByUsername(req.user.username);
        if (!account || !await bcrypt.compare(String(password || ''), account.password)) {
            return res.status(401).json({ error: 'Contraseña actual incorrecta' });
        }
        if (!await db.has2FAEnabled(account.username)) {
            return res.status(400).json({ error: 'Activa el código 2FA (TOTP) antes de registrar una passkey.' });
        }
        const challenge = await db.consumeWebAuthnChallenge(account.username, 'registration');
        if (!challenge) return res.status(400).json({ error: 'Challenge expirado o ya usado. Reintenta.' });
        const verification = await verifyRegistrationResponse({
            response,
            expectedChallenge: challenge,
            expectedOrigin: webauthnOrigins(),
            expectedRPID: webauthnRpId(),
            requireUserVerification: true,
        });
        if (!verification.verified || !verification.registrationInfo) {
            return res.status(400).json({ error: 'No se pudo verificar la passkey' });
        }
        const cred = verification.registrationInfo.credential;
        // Una credencial pertenece a una sola cuenta. Si el ID ya existe en
        // otra, se rechaza en lugar de sobrescribir su clave pública.
        const existente = await db.getWebAuthnCredential(cred.id);
        if (existente && existente.username !== account.username) {
            return res.status(409).json({ error: 'Esta passkey ya está registrada en otra cuenta' });
        }
        await db.addWebAuthnCredential({
            username: account.username,
            credentialId: cred.id,
            publicKey: b64url.encode(cred.publicKey),
            counter: cred.counter || 0,
            transports: JSON.stringify(cred.transports || []),
            deviceName: String(deviceName || 'Passkey').slice(0, 100),
        });
        await db.logAuditEvent({
            username: account.username, action: 'WEBAUTHN_REGISTER', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: JSON.stringify({ credentialId: cred.id, deviceName: deviceName || 'Passkey' }),
        });
        res.json({ ok: true, message: 'Passkey registrada correctamente' });
    } catch (err) {
        console.error('Error WebAuthn register verify:', err);
        res.status(400).json({ error: 'No se pudo registrar la passkey' });
    }
});

app.get('/api/webauthn/credentials', requireAuth, async (req, res) => {
    try {
        const creds = await db.getWebAuthnCredentials(req.user.username);
        res.json({
            ok: true,
            credentials: creds.map((c) => ({
                id: c.credential_id, deviceName: c.device_name,
                createdAt: c.created_at, lastUsedAt: c.last_used_at,
            })),
        });
    } catch (err) {
        console.error('Error WebAuthn list:', err);
        res.status(500).json({ error: 'Error al listar passkeys' });
    }
});

app.delete('/api/webauthn/credentials/:id', requireAuth, async (req, res) => {
    try {
        await db.removeWebAuthnCredential(req.user.username, req.params.id);
        await db.logAuditEvent({
            username: req.user.username, action: 'WEBAUTHN_REMOVE', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: JSON.stringify({ credentialId: req.params.id }),
        });
        res.json({ ok: true });
    } catch (err) {
        console.error('Error WebAuthn remove:', err);
        res.status(500).json({ error: 'Error al eliminar la passkey' });
    }
});

// Login con passkey: usa el tempToken del primer paso (password ya validada).
app.post('/api/webauthn/login/options', webauthnLimiter, async (req, res) => {
    try {
        const { tempToken } = req.body || {};
        let payload;
        try {
            payload = jwt.verify(tempToken, process.env.JWT_SECRET, { issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' });
        } catch {
            return res.status(401).json({ error: 'Token temporal inválido o expirado' });
        }
        if (!payload.tfaPending) return res.status(401).json({ error: 'Token no es de verificación 2FA' });
        const creds = await db.getWebAuthnCredentials(payload.username);
        if (!creds.length) return res.status(400).json({ error: 'No hay passkeys registradas' });
        const options = await generateAuthenticationOptions({
            rpID: webauthnRpId(),
            timeout: 60000,
            userVerification: 'required',
            allowCredentials: creds.map((c) => ({ id: c.credential_id, transports: _transports(c.transports) })),
        });
        await db.saveWebAuthnChallenge(payload.username, options.challenge, 'authentication');
        res.json({ ok: true, options });
    } catch (err) {
        console.error('Error WebAuthn login options:', err);
        res.status(500).json({ error: 'Error al preparar el login con passkey' });
    }
});

app.post('/api/webauthn/login/verify', tfaLimiter, async (req, res) => {
    try {
        const { tempToken, response } = req.body || {};
        let payload;
        try {
            payload = jwt.verify(tempToken, process.env.JWT_SECRET, { issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' });
        } catch {
            return res.status(401).json({ error: 'Token temporal inválido o expirado' });
        }
        if (!payload.tfaPending) return res.status(401).json({ error: 'Token no es de verificación 2FA' });
        const challenge = await db.consumeWebAuthnChallenge(payload.username, 'authentication');
        if (!challenge) return res.status(400).json({ error: 'Challenge expirado o ya usado' });
        const credentialId = String(response && response.id || '');
        const row = await db.getWebAuthnCredential(credentialId);
        if (!row || row.username !== payload.username) {
            return res.status(401).json({ error: 'Passkey no reconocida' });
        }
        const verification = await verifyAuthenticationResponse({
            response,
            expectedChallenge: challenge,
            expectedOrigin: webauthnOrigins(),
            expectedRPID: webauthnRpId(),
            credential: {
                id: row.credential_id,
                publicKey: b64url.decode(row.public_key),
                counter: Number(row.counter) || 0,
                transports: _transports(row.transports),
            },
            requireUserVerification: true,
        });
        if (!verification.verified) return res.status(401).json({ error: 'Passkey inválida' });
        await db.updateWebAuthnCounter(row.credential_id, verification.authenticationInfo.newCounter);
        const realToken = jwt.sign(
            { id: payload.id, username: payload.username, role: payload.role, empresa: payload.empresa || 'general' },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '8h', issuer: 'sigmaproxvl', audience: 'sigmaproxvl-api' }
        );
        res.cookie('token', realToken, cookieOptions(process.env, deploymentConfig.get().cookieSameSite));
        await db.logAccess({ username: payload.username, action: 'LOGIN_WEBAUTHN', success: true, ip: getClientIP(req), userAgent: req.headers['user-agent'] });
        await db.logAuditEvent({
            username: payload.username, action: 'WEBAUTHN_LOGIN_OK', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'AUTH', details: JSON.stringify({ credentialId: row.credential_id }),
        });
        res.json({ ok: true, token: realToken, username: payload.username, role: payload.role, empresa: payload.empresa || 'general' });
    } catch (err) {
        console.error('Error WebAuthn login verify:', err);
        try {
            await db.logAuditEvent({
                username: 'unknown', action: 'WEBAUTHN_LOGIN_FAILED', success: 0,
                ip: getClientIP(req), userAgent: req.headers['user-agent'],
                module: 'AUTH', details: null,
            });
        } catch { /* best effort */ }
        res.status(401).json({ error: 'No se pudo verificar la passkey' });
    }
});

// ── WORM - Data Snapshots ──────────────────────────
// POST /api/snapshots — guarda un snapshot de datos (inmutable)
app.post('/api/snapshots', requireAuth, async (req, res) => {
    try {
        const { sheetId, dataHash, snapshotJson, sourceFile, rowCount, colCount, checksum } = req.body;
        if (!dataHash || !snapshotJson) {
            return res.status(400).json({ error: 'dataHash y snapshotJson son requeridos' });
        }
        const result = await db.createSnapshot({
            username: req.user.username, sheetId: sheetId || null,
            dataHash, snapshotJson: JSON.stringify(snapshotJson),
            sourceFile: sourceFile || null, rowCount: rowCount || null,
            colCount: colCount || null, checksum: checksum || null,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
        });
        res.json({ ok: true, id: result.id });
    } catch (err) {
        console.error('Error creating snapshot:', err);
        res.status(500).json({ error: 'Error al guardar snapshot' });
    }
});

// GET /api/snapshots — lista snapshots del usuario o todos (admin)
app.get('/api/snapshots', requireAuth, async (req, res) => {
    try {
        const isAdmin = req.user.role === 'admin';
        const username = isAdmin && req.query.username ? req.query.username : (isAdmin ? null : req.user.username);
        // OPT-6: limit con tope + offset (antes: limit sin tope ni offset)
        const limit = Math.min(parseInt(req.query.limit) || 20, 100);
        const offset = parseInt(req.query.offset) || 0;
        const snapshots = await db.getSnapshots(username, limit, offset);
        res.json({ ok: true, snapshots, limit, offset });
    } catch (err) {
        console.error('Error listing snapshots:', err);
        res.status(500).json({ error: 'Error al listar snapshots' });
    }
});

// GET /api/snapshots/:id — obtiene snapshot por ID
app.get('/api/snapshots/:id', requireAuth, async (req, res) => {
    try {
        const snapshot = await db.getSnapshotById(parseInt(req.params.id));
        if (!snapshot) return res.status(404).json({ error: 'Snapshot no encontrado' });
        // Solo admin o propietario pueden leer
        if (req.user.role !== 'admin' && snapshot.username !== req.user.username) {
            return res.status(403).json({ error: 'No autorizado' });
        }
        res.json({ ok: true, snapshot });
    } catch (err) {
        console.error('Error getting snapshot:', err);
        res.status(500).json({ error: 'Error al obtener snapshot' });
    }
});

// ── FASE 1 — Bandeja de firmas secuenciales ─────────────
// El reporte en proceso vive en servidor: nadie descarga para pasarlo.
// prepared lo firma el creador al publicar; reviewed exige persona
// distinta; approved exige coordinador/supervisor/gerente o admin.
// La identidad del firmante sale del código+password verificados
// (NO del JWT: el firmante puede no ser el logueado).

// Verifica credenciales de firma (misma lógica que /api/verify-signature).
// Retorna el usuario verificado o null (ya respondió 401).
async function _checkSignCredentials(req, res) {
    const { signatureCode, password } = req.body;
    if (!signatureCode?.trim() || !password?.trim()) {
        res.status(400).json({ error: 'Código de firma y contraseña son requeridos' });
        return null;
    }
    try {
        const user = await db.getUserBySignatureCode(signatureCode.trim());
        if (!user || !await bcrypt.compare(password, user.password)) {
            await db.logAccess({
                username: user ? user.username : '(desconocido)',
                action: 'VERIFY_SIGNATURE_FAIL', success: false,
                ip: getClientIP(req), userAgent: req.headers['user-agent'],
            });
            res.status(401).json({ error: 'Credenciales inválidas' });
            return null;
        }
        return user;
    } catch (err) {
        console.error('Error en _checkSignCredentials:', err);
        res.status(500).json({ error: 'Error interno del servidor' });
        return null;
    }
}

function _stripSignSession(s) {
    if (!s) return s;
    const { html, ...rest } = s;
    const sigs = s.signatures || {};
    rest.signed_count = ['prepared', 'reviewed', 'approved'].filter((r) => sigs[r] && sigs[r].signed).length;
    return rest;
}

// ¿Puede este usuario ver/firmar el siguiente paso? (para scope=pending)
function _isSignCandidate(session, user) {
    const next = session.next_role;
    if (!next) return false;
    if (user.role === 'admin') return true;
    if (next === 'reviewed') {
        const prep = (session.signatures || {}).prepared;
        if (prep && prep.username && prep.username === user.username) return false;
        if (session.assigned_reviewer) return session.assigned_reviewer === user.username;
        return true;
    }
    if (next === 'approved') {
        if (['coordinador', 'supervisor', 'gerente'].indexOf(user.role) === -1) return false;
        if (session.assigned_approver) return session.assigned_approver === user.username;
        return true;
    }
    return false; // prepared solo lo firma el creador al publicar
}

// ── Cupo de reportes EN FIRMA por usuario (plan control reportes) ──
// Al publicar con N abiertas: sin acceptReplace → 409 con la lista de las más
// antiguas; con acceptReplace → las cancela (soft-delete auditado) y sigue.
// Nunca toca reportes firmados (esos solo salen por purga de retención).
const SIGN_MAX_OPEN = Math.max(parseInt(process.env.SIGN_MAX_OPEN) || 10, 1);

async function _enforceSignQuota(req, signer, acceptReplace) {
    const open = await db.signQuotaInfo(signer.username);
    if (open.length < SIGN_MAX_OPEN) return { ok: true };
    const needed = open.length - (SIGN_MAX_OPEN - 1); // deja hueco para la nueva
    const victims = open.slice(0, needed);
    if (!acceptReplace) {
        return {
            ok: false, code: 'quota', total: open.length, max: SIGN_MAX_OPEN,
            error: 'Tienes ' + open.length + ' reportes en firma (máximo ' + SIGN_MAX_OPEN + '). Confirma la cancelación de los más antiguos para publicar otro.',
            items: victims.map((v) => ({ id: v.id, name: v.name, created_at: v.created_at || '' })),
        };
    }
    const cancelled = [];
    // Secuencial a propósito: la cadena de auditoría exige orden de inserción.
    for (const v of victims) {
        const r = await db.deleteSignSession({
            id: v.id, username: signer.username, userRole: signer.role,
            reason: 'Cancelada por cupo (' + SIGN_MAX_OPEN + ' en firma) — autorizada al publicar otro reporte',
            allowOpen: true,
        });
        if (r && !r.error) {
            cancelled.push(r.id);
            await db.logAuditEvent({
                username: signer.username, action: 'SIGN_SESSION_DELETE', success: 1,
                ip: getClientIP(req), userAgent: req.headers['user-agent'],
                module: 'FIRMAS', details: JSON.stringify({ sessionId: r.id, reason: r.deleted_reason, via: 'quota' }),
            });
        }
    }
    return { ok: true, cancelled };
}

// POST /api/sign-sessions — publicar reporte a bandeja (firma prepared incluida)
app.post('/api/sign-sessions', requireAuth, async (req, res) => {
    try {
        const { name, html, assignedReviewer, assignedApprover } = req.body;
        if (!name?.trim() || !html?.trim()) {
            return res.status(400).json({ error: 'name y html son requeridos' });
        }
        if (!assignedReviewer?.trim()) {
            return res.status(400).json({ error: 'Debes asignar un revisor' });
        }
        if (!assignedApprover?.trim()) {
            return res.status(400).json({ error: 'Debes asignar un aprobador' });
        }
        const signer = await _checkSignCredentials(req, res);
        if (!signer) return; // respuesta ya enviada
        const quota = await _enforceSignQuota(req, signer, req.body.acceptReplace === true);
        if (!quota.ok) return res.status(409).json(quota);
        const nombreCompleto = [signer.nombre, signer.apellido].filter(Boolean).join(' ') || signer.username;
        const session = await db.createSignSession({
            name: name.trim(), html,
            createdBy: signer.username,
            assignedReviewer: assignedReviewer.trim(),
            assignedApprover: assignedApprover?.trim() || null,
            preparedSignature: {
                nombre: nombreCompleto, cargo: signer.cargo || '',
                firma: signer.signature || '',
                fecha: _signFecha(req),
            },
        });
        if (session.error) {
            return res.status(session.code === 'self-assignment' ? 400 : 500).json({ error: session.error });
        }
        await db.logAuditEvent({
            username: signer.username, action: 'SIGN_SESSION_CREATE', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: session.id, docHash: session.doc_hash }),
        });
        res.json({ ok: true, session: _stripSignSession(session), cancelled: quota.cancelled || [] });
    } catch (err) {
        console.error('Error creating sign session:', err);
        res.status(500).json({ error: 'Error al publicar reporte a firma' });
    }
});

// POST /api/sign-sessions/import — publicar un .html cargado a mano.
// Guards: sin reviewed/approved incrustados; prepared incrustado debe
// coincidir con la identidad verificada. Con limiter (lleva credenciales).
app.post('/api/sign-sessions/import', requireAuth, verifyLimiter, async (req, res) => {
    try {
        const { name, html, assignedReviewer, assignedApprover } = req.body;
        if (!name?.trim() || !html?.trim()) {
            return res.status(400).json({ error: 'name y html son requeridos' });
        }
        if (!assignedReviewer?.trim()) {
            return res.status(400).json({ error: 'Debes asignar un revisor' });
        }
        if (!assignedApprover?.trim()) {
            return res.status(400).json({ error: 'Debes asignar un aprobador' });
        }
        const signer = await _checkSignCredentials(req, res);
        if (!signer) return; // respuesta ya enviada
        const quota = await _enforceSignQuota(req, signer, req.body.acceptReplace === true);
        if (!quota.ok) return res.status(409).json(quota);
        const nombreCompleto = [signer.nombre, signer.apellido].filter(Boolean).join(' ') || signer.username;
        const embedded = extractEmbeddedSignatures(html);
        const session = await db.importSignSession({
            name: name.trim(), html,
            createdBy: signer.username,
            assignedReviewer: assignedReviewer.trim(),
            assignedApprover: assignedApprover?.trim() || null,
            preparedSignature: {
                nombre: nombreCompleto, cargo: signer.cargo || '',
                firma: signer.signature || '',
                fecha: _signFecha(req),
            },
            embedded,
        });
        if (session.error) {
            const status = session.code === 'self-assignment' ? 400 : 422;
            return res.status(status).json({ error: session.error, code: session.code });
        }
        await db.logAuditEvent({
            username: signer.username, action: 'SIGN_SESSION_IMPORT', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: session.id, docHash: session.doc_hash }),
        });
        res.json({ ok: true, session: _stripSignSession(session), cancelled: quota.cancelled || [] });
    } catch (err) {
        console.error('Error importing sign session:', err);
        res.status(500).json({ error: 'Error al publicar reporte a bandeja' });
    }
});

// GET /api/sign-sessions — bandeja (?scope=mine|pending, scope=all solo admin, ?count=1)
app.get('/api/sign-sessions', requireAuth, async (req, res) => {
    try {
        const scope = req.query.scope === 'mine' ? 'mine'
            : (req.query.scope === 'all' && req.user.role === 'admin') ? 'all'
            : 'pending';
        const limit = Math.min(parseInt(req.query.limit) || 50, 200);
        const offset = parseInt(req.query.offset) || 0;
        const me = { username: req.user.username, role: req.user.role };
        let sessions;
        const isCand = (s) => _isSignCandidate(s, me);
        if (scope === 'all') {
            if (req.query.count === '1') return res.json({ ok: true, count: await db.countSignSessions({ scope: 'all' }) });
            sessions = await db.listSignSessions({ scope: 'all', limit, offset });
        } else if (scope === 'mine') {
            if (req.query.count === '1') return res.json({ ok: true, count: await db.countSignSessions({ scope: 'mine', username: me.username }) });
            sessions = await db.listSignSessions({ scope: 'mine', username: me.username, limit, offset });
        } else {
            const fetchPage = (lim, off) => db.listSignSessions({ scope: 'pending', limit: lim, offset: off });
            if (req.query.count === '1') {
                return res.json({ ok: true, count: await collectSignTray({ fetchPage, isCandidate: isCand, scope: 'count' }) });
            }
            sessions = await collectSignTray({ fetchPage, isCandidate: isCand, offset, limit });
        }
        res.json({ ok: true, sessions: sessions.map(_stripSignSession), limit, offset });
    } catch (err) {
        console.error('Error listing sign sessions:', err);
        res.status(500).json({ error: 'Error al listar bandeja de firmas' });
    }
});

// GET /api/sign-sessions/:id — detalle con HTML (creador, asignados o admin)
// ?lite=1 → solo metadatos (sin html): lo usa el polling de 30 s de la vista
// de firma, que únicamente necesita comparar `version`. Misma autorización.
app.get('/api/sign-sessions/:id', requireAuth, async (req, res) => {
    try {
        const lite = req.query.lite === '1';
        const session = lite
            ? await db.getSignSessionMeta(parseInt(req.params.id))
            : await db.getSignSession(parseInt(req.params.id));
        if (!session) return res.status(404).json({ error: 'Sesión no encontrada' });
        const me = req.user.username;
        const allowed = req.user.role === 'admin' || session.created_by === me ||
            session.assigned_reviewer === me || session.assigned_approver === me;
        if (!allowed) return res.status(403).json({ error: 'No autorizado' });
        res.json({ ok: true, session });
    } catch (err) {
        console.error('Error getting sign session:', err);
        res.status(500).json({ error: 'Error al obtener sesión de firma' });
    }
});

// POST /api/sign-sessions/:id/sign — firmar un paso (limiter propio, ver arriba)
app.post('/api/sign-sessions/:id/sign', requireAuth, signLimiter, async (req, res) => {
    try {
        const { role, expectedVersion, newAssignee } = req.body;
        if (['prepared', 'reviewed', 'approved'].indexOf(role) === -1) {
            return res.status(400).json({ error: 'Rol inválido' });
        }
        if (expectedVersion === undefined || expectedVersion === null) {
            return res.status(400).json({ error: 'expectedVersion es requerido' });
        }
        const signer = await _checkSignCredentials(req, res);
        if (!signer) return; // respuesta ya enviada
        const nombreCompleto = [signer.nombre, signer.apellido].filter(Boolean).join(' ') || signer.username;
        const result = await db.signSessionStep({
            id: parseInt(req.params.id), role,
            username: signer.username, userRole: signer.role,
            signature: {
                nombre: nombreCompleto, cargo: signer.cargo || '',
                firma: signer.signature || '',
                fecha: _signFecha(req),
            },
            expectedVersion: parseInt(expectedVersion),
            newAssignee: newAssignee?.trim() || undefined,
        });
        if (result.error) {
            const status = result.code === 'not-found' ? 404 : result.code === 'stale-version' ? 409 : 422;
            await db.logAccess({
                username: signer.username, action: 'SIGN_SESSION_FAIL', success: false,
                ip: getClientIP(req), userAgent: req.headers['user-agent'],
            });
            return res.status(status).json({ error: result.error, code: result.code });
        }
        await db.logAuditEvent({
            username: signer.username, action: 'SIGN_SESSION_SIGN', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: result.id, role, version: result.version, adminCascade: result.admin_cascade || [] }),
        });
        res.json({ ok: true, session: result });
    } catch (err) {
        console.error('Error signing session step:', err);
        res.status(500).json({ error: 'Error al firmar' });
    }
});

// POST /api/sign-sessions/:id/reject — rechazar (creador, asignados o admin).
// No borra: marca rejected con motivo y sale de pendientes. Solo JWT
// (es gestión de bandeja, no una firma: no pide código+password).
app.post('/api/sign-sessions/:id/reject', requireAuth, async (req, res) => {
    try {
        const result = await db.rejectSignSession({
            id: parseInt(req.params.id),
            username: req.user.username, userRole: req.user.role,
            reason: req.body && req.body.reason,
        });
        if (result.error) {
            const status = result.code === 'not-found' ? 404 : result.code === 'forbidden' ? 403 : 422;
            return res.status(status).json({ error: result.error, code: result.code });
        }
        await db.logAuditEvent({
            username: req.user.username, action: 'SIGN_SESSION_REJECT', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: result.id, reason: result.rejected_reason }),
        });
        res.json({ ok: true, session: _stripSignSession(result) });
    } catch (err) {
        console.error('Error rejecting sign session:', err);
        res.status(500).json({ error: 'Error al rechazar' });
    }
});

// POST /api/sign-sessions/:id/unsign — reiniciar última firma.
// Solo quien la firmó (o admin), solo el último rol, con motivo obligatorio.
app.post('/api/sign-sessions/:id/unsign', requireAuth, signLimiter, async (req, res) => {
    try {
        const { role, expectedVersion, reason } = req.body;
        if (['prepared', 'reviewed', 'approved'].indexOf(role) === -1) {
            return res.status(400).json({ error: 'Rol inválido' });
        }
        if (expectedVersion === undefined || expectedVersion === null) {
            return res.status(400).json({ error: 'expectedVersion es requerido' });
        }
        if (!reason?.trim()) {
            return res.status(400).json({ error: 'El motivo es obligatorio' });
        }
        const signer = await _checkSignCredentials(req, res);
        if (!signer) return; // respuesta ya enviada
        const result = await db.unsignSessionStep({
            id: parseInt(req.params.id), role,
            username: signer.username, userRole: signer.role,
            expectedVersion: parseInt(expectedVersion),
        });
        if (result.error) {
            const status = result.code === 'not-found' ? 404 : 422;
            return res.status(status).json({ error: result.error, code: result.code });
        }
        await db.logAuditEvent({
            username: signer.username, action: 'SIGN_SESSION_UNSIGN', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: result.id, role, reason: reason.trim().slice(0, 500), version: result.version }),
        });
        res.json({ ok: true, session: result });
    } catch (err) {
        console.error('Error unsigning session step:', err);
        res.status(500).json({ error: 'Error al reiniciar firma' });
    }
});

// POST /api/sign-sessions/:id/reopen — reabrir rechazada (Opción A).
// Requiere credenciales de firma + motivo + expectedVersion. Solo involucrados.
app.post('/api/sign-sessions/:id/reopen', requireAuth, signLimiter, async (req, res) => {
    try {
        const { reason, expectedVersion } = req.body;
        if (expectedVersion === undefined || expectedVersion === null) {
            return res.status(400).json({ error: 'expectedVersion es requerido' });
        }
        const signer = await _checkSignCredentials(req, res);
        if (!signer) return; // respuesta ya enviada
        const result = await db.reopenSignSession({
            id: parseInt(req.params.id),
            username: signer.username, userRole: signer.role,
            reason, expectedVersion: parseInt(expectedVersion),
        });
        if (result.error) {
            const status = result.code === 'not-found' ? 404 : result.code === 'stale-version' ? 409 : result.code === 'forbidden' ? 403 : 422;
            return res.status(status).json({ error: result.error, code: result.code });
        }
        await db.logAuditEvent({
            username: signer.username, action: 'SIGN_SESSION_REOPEN', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: result.id, version: result.version, reason: result.reopened_reason }),
        });
        res.json({ ok: true, session: _stripSignSession(result) });
    } catch (err) {
        console.error('Error reopening sign session:', err);
        res.status(500).json({ error: 'Error al reabrir' });
    }
});

// POST /api/sign-sessions/:id/sendback — devolver al rol anterior (Opción A).
// Requiere credenciales de firma + comentario + expectedVersion.
app.post('/api/sign-sessions/:id/sendback', requireAuth, signLimiter, async (req, res) => {
    try {
        const { toRole, reason, expectedVersion } = req.body;
        if (['prepared', 'reviewed', 'approved'].indexOf(toRole) === -1) {
            return res.status(400).json({ error: 'Rol destino inválido' });
        }
        if (expectedVersion === undefined || expectedVersion === null) {
            return res.status(400).json({ error: 'expectedVersion es requerido' });
        }
        const signer = await _checkSignCredentials(req, res);
        if (!signer) return; // respuesta ya enviada
        const result = await db.sendbackSignSession({
            id: parseInt(req.params.id), toRole,
            username: signer.username, userRole: signer.role,
            reason, expectedVersion: parseInt(expectedVersion),
        });
        if (result.error) {
            const status = result.code === 'not-found' ? 404 : result.code === 'stale-version' ? 409 : result.code === 'forbidden' ? 403 : 422;
            return res.status(status).json({ error: result.error, code: result.code });
        }
        await db.logAuditEvent({
            username: signer.username, action: 'SIGN_SESSION_SENDBACK', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: result.id, toRole, invalidated: result.invalidated || [], version: result.version, reason: result.sentback_reason }),
        });
        res.json({ ok: true, session: _stripSignSession(result) });
    } catch (err) {
        console.error('Error sending back sign session:', err);
        res.status(500).json({ error: 'Error al devolver' });
    }
});

// POST /api/sign-sessions/:id/amend — enmendar contenido (Opción A).
// Solo creador (o admin), en pending/partial. Renueva prepared e invalida lo posterior.
app.post('/api/sign-sessions/:id/amend', requireAuth, signLimiter, async (req, res) => {
    try {
        const { html, expectedVersion } = req.body;
        if (!String(html || '').trim()) {
            return res.status(400).json({ error: 'Contenido vacío' });
        }
        if (expectedVersion === undefined || expectedVersion === null) {
            return res.status(400).json({ error: 'expectedVersion es requerido' });
        }
        const signer = await _checkSignCredentials(req, res);
        if (!signer) return; // respuesta ya enviada
        const result = await db.amendSignSession({
            id: parseInt(req.params.id), html: String(html),
            username: signer.username, userRole: signer.role,
            expectedVersion: parseInt(expectedVersion),
        });
        if (result.error) {
            const status = result.code === 'not-found' ? 404 : result.code === 'stale-version' ? 409 : result.code === 'forbidden' ? 403 : 422;
            return res.status(status).json({ error: result.error, code: result.code });
        }
        await db.logAuditEvent({
            username: signer.username, action: 'SIGN_SESSION_AMEND', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: result.id, version: result.version, prevHash: result.prev_hash, newHash: result.doc_hash }),
        });
        res.json({ ok: true, session: _stripSignSession(result) });
    } catch (err) {
        console.error('Error amending sign session:', err);
        res.status(500).json({ error: 'Error al enmendar' });
    }
});

// POST /api/sign-sessions/:id/dismiss — quitar de MIS pendientes.
// Preferencia de vista por usuario: no afecta al resto ni audita contenido.
app.post('/api/sign-sessions/:id/dismiss', requireAuth, async (req, res) => {
    try {
        const result = await db.dismissSignSession({
            id: parseInt(req.params.id), username: req.user.username,
        });
        if (result.error) {
            const status = result.code === 'not-found' ? 404 : 422;
            return res.status(status).json({ error: result.error, code: result.code });
        }
        res.json({ ok: true, id: result.id });
    } catch (err) {
        console.error('Error dismissing sign session:', err);
        res.status(500).json({ error: 'Error al quitar de pendientes' });
    }
});

// DELETE /api/sign-sessions/:id — borrado suave de rechazada o completa (creador o admin).
// La fila queda como lápida visible N días en bandeja (aviso al revisor). Motivo obligatorio.
app.delete('/api/sign-sessions/:id', requireAuth, async (req, res) => {
    try {
        const result = await db.deleteSignSession({
            id: parseInt(req.params.id),
            username: req.user.username, userRole: req.user.role,
            reason: req.body && req.body.reason,
        });
        if (result.error) {
            const status = result.code === 'not-found' ? 404 : result.code === 'forbidden' ? 403 : 422;
            return res.status(status).json({ error: result.error, code: result.code });
        }
        await db.logAuditEvent({
            username: req.user.username, action: 'SIGN_SESSION_DELETE', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'FIRMAS', details: JSON.stringify({ sessionId: result.id, reason: result.deleted_reason, hard: !!result.hardDeleted }),
        });
        res.json({ ok: true, id: result.id, session: _stripSignSession(result) });
    } catch (err) {
        console.error('Error deleting sign session:', err);
        res.status(500).json({ error: 'Error al eliminar' });
    }
});

// POST /api/admin/purge — purga por retención (solo admin).
// Borra complete/rejected viejas (nunca pending/partial físicamente) y
// CANCELA abiertas olvidadas > expireOpenDays (soft-delete auditado).
// Defaults por env RETENTION_DAYS (182), REJECTED_DAYS (90), OPEN_EXPIRE_DAYS (90).
app.post('/api/admin/purge', requireAuth, requireAdmin, async (req, res) => {
    try {
        const retentionDays = parseInt((req.body && req.body.retentionDays) ?? process.env.RETENTION_DAYS ?? 182);
        const rejectedDays = parseInt((req.body && req.body.rejectedDays) ?? process.env.REJECTED_DAYS ?? 90);
        const expireOpenDays = parseInt((req.body && req.body.expireOpenDays) ?? process.env.OPEN_EXPIRE_DAYS ?? 90);
        const dryRun = !req.body || req.body.dryRun !== false;
        const result = await db.purgeSignSessions({ retentionDays, rejectedDays, expireOpenDays, dryRun });
        if (!dryRun && result.count > 0) {
            await db.logAuditEvent({
                username: req.user.username, action: 'SIGN_SESSION_PURGE', success: 1,
                ip: getClientIP(req), userAgent: req.headers['user-agent'],
                module: 'FIRMAS', details: JSON.stringify({
                    count: result.count,
                    ids: result.deleted.map(function(d) { return d.id; }),
                    retentionDays, rejectedDays,
                }),
            });
        }
        if (!dryRun && result.expiredCount > 0) {
            await db.logAuditEvent({
                username: req.user.username, action: 'SIGN_SESSION_EXPIRE', success: 1,
                ip: getClientIP(req), userAgent: req.headers['user-agent'],
                module: 'FIRMAS', details: JSON.stringify({
                    count: result.expiredCount,
                    ids: result.expired.map(function(d) { return d.id; }),
                    expireOpenDays,
                }),
            });
        }
        res.json({ ok: true, ...result, retentionDays, rejectedDays, expireOpenDays });
    } catch (err) {
        console.error('Error purging sign sessions:', err);
        res.status(500).json({ error: 'Error en purga' });
    }
});

// ── PDF en servidor ──────────────────────────────────────────
// GET /api/pdf/status — ¿está disponible el generador? (para diagnóstico)
app.get('/api/pdf/status', requireAuth, (req, res) => {
    res.json({ ok: true, available: pdfRenderer.isAvailable() });
});

// POST /api/pdf/render — HTML del reporte → PDF (mismo motor que Imprimir).
// Body: { html, filename?, sessionId?, kind? }. Si trae sessionId se exige
// el mismo permiso que GET /api/sign-sessions/:id y se registra su doc_hash.
// Cada exportación queda en la auditoría con SHA-256 del HTML y del PDF.
app.post('/api/pdf/render', requireAuth, pdfLimiter, async (req, res) => {
    try {
        const body = req.body || {};
        const html = body.html;
        if (typeof html !== 'string' || !html.trim()) {
            return res.status(400).json({ error: 'html es requerido', code: 'bad-input' });
        }
        if (!pdfRenderer.isAvailable()) {
            return res.status(503).json({ error: 'Generación de PDF en servidor no disponible', code: 'pdf-unavailable' });
        }
        const kind = ['firma', 'reporte'].indexOf(body.kind) !== -1 ? body.kind : 'reporte';
        let session = null;
        if (body.sessionId !== undefined && body.sessionId !== null && body.sessionId !== '') {
            const sid = parseInt(body.sessionId);
            if (isNaN(sid)) return res.status(400).json({ error: 'sessionId inválido', code: 'bad-input' });
            session = await db.getSignSession(sid);
            if (!session) return res.status(404).json({ error: 'Sesión no encontrada', code: 'not-found' });
            const me = req.user.username;
            const allowed = req.user.role === 'admin' || session.created_by === me ||
                session.assigned_reviewer === me || session.assigned_approver === me;
            if (!allowed) return res.status(403).json({ error: 'No autorizado', code: 'forbidden' });
        }
        const filename = safePdfFilename(body.filename);

        let out;
        try {
            out = await pdfRenderer.render(html);
        } catch (e) {
            const map = { busy: 503, unavailable: 503, timeout: 504, 'too-large': 413, 'bad-input': 400 };
            const status = map[e.code] || 500;
            console.warn(`⚠️ [${req.correlationId}] PDF render falló (${e.code}): ${e.message}`);
            return res.status(status).json({ error: 'No se pudo generar el PDF', code: 'pdf-' + (e.code || 'error') });
        }

        // Auditoría ANTES de entregar (si no se puede auditar, no se entrega).
        await db.logAuditEvent({
            username: req.user.username, action: 'PDF_EXPORT', success: 1,
            ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: kind === 'firma' ? 'FIRMAS' : 'REPORTES',
            details: JSON.stringify({
                sessionId: session ? session.id : null,
                docHash: session ? session.doc_hash || null : null,
                filename, htmlSha256: out.htmlSha256, pdfSha256: out.pdfSha256,
                bytes: out.bytes, ms: out.ms,
            }),
            durationMs: out.ms,
        });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
        res.setHeader('Content-Length', String(out.pdf.length));
        res.setHeader('X-PDF-SHA256', out.pdfSha256);
        res.setHeader('X-Content-SHA256', out.htmlSha256);
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, X-PDF-SHA256, X-Content-SHA256, X-Correlation-ID');
        return res.end(out.pdf);
    } catch (err) {
        console.error('Error en /api/pdf/render:', err);
        return res.status(500).json({ error: 'Error al generar el PDF', code: 'pdf-error' });
    }
});

// GET /api/users (solo admin) — con paginación
app.get('/api/users', requireAuth, requireAdmin, async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 50, 200);
        const offset = parseInt(req.query.offset) || 0;
        const [users, total] = await Promise.all([db.getAllUsers(limit, offset), db.countUsers()]);
        res.json({ ok: true, users, total, limit, offset });
    } catch (err) {
        console.error('Error listing users:', err);
        res.status(500).json({ error: 'Error al listar usuarios' });
    }
});

// GET /api/users/list — lista para selects de asignación (autenticados).
// Solo campos no sensibles: sin password, totp ni signature_code.
app.get('/api/users/list', requireAuth, async (req, res) => {
    try {
        const users = await db.getUsersList();
        res.json({ ok: true, users });
    } catch (err) {
        console.error('Error listing users:', err);
        res.status(500).json({ error: 'Error al listar usuarios' });
    }
});

// POST /api/verify-signature — validar código de firma + contraseña
// No requiere autenticación previa; el código de firma es la credencial
app.post('/api/verify-signature', verifyLimiter, async (req, res) => {
    const { signatureCode, password } = req.body;
    if (!signatureCode?.trim() || !password?.trim()) {
        return res.status(400).json({ error: 'Código de firma y contraseña son requeridos' });
    }
    try {
        const user = await db.getUserBySignatureCode(signatureCode.trim());
        // FIX SEGURIDAD #6: Error genérico para prevenir user enumeration
        if (!user || !await bcrypt.compare(password, user.password)) {
            await db.logAccess({
                username: user ? user.username : '(desconocido)',
                action:    'VERIFY_SIGNATURE_FAIL',
                success:   false,
                ip:        getClientIP(req),
                userAgent: req.headers['user-agent'],
            });
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }
        await db.logAccess({
            username:  user.username,
            action:    'VERIFY_SIGNATURE',
            success:   true,
            ip:        getClientIP(req),
            userAgent: req.headers['user-agent'],
        });
        const nombreCompleto = [user.nombre, user.apellido].filter(Boolean).join(' ') || user.username;
        return res.json({
            ok: true,
            nombre: nombreCompleto,
            cargo: user.cargo || '',
            firma: user.signature || '',
            username: user.username,
            role: user.role || 'user',
        });
    } catch (err) {
        console.error('Error en verify-signature:', err);
        return res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST /api/users (solo admin)
app.post('/api/users', requireAuth, requireAdmin, async (req, res) => {
    const { username, password, role = 'user', nombre, apellido, email, telefono, signatureCode, signature, cargo, empresa } = req.body;

    if (!username?.trim()) {
        return res.status(400).json({ error: 'Usuario es requerido' });
    }
    if (username.trim().length > 50) {
        return res.status(400).json({ error: 'El usuario no puede exceder 50 caracteres' });
    }
    if (!['admin', 'user', 'readonly', 'supervisor', 'analista', 'gerente', 'coordinador'].includes(role)) {
        return res.status(400).json({ error: 'Rol inválido' });
    }
    const empresaKey = normalizeEmpresa(empresa);
    if (empresaKey === null) {
        return res.status(400).json({ error: 'Empresa inválida: usa una clave corta (a-z, 0-9, guion o guion bajo)' });
    }
    var useDefault = !password?.trim();
    // FIX SEGURIDAD #1: Generar contraseña temporal aleatoria si no se proporciona
    var pw = useDefault ? generateTempPassword() : password.trim();
    if (!useDefault) {
        var pwErr = validatePasswordStrength(pw);
        if (pwErr) return res.status(400).json({ error: pwErr });
    }
    if (nombre && nombre.length > 100) {
        return res.status(400).json({ error: 'El nombre no puede exceder 100 caracteres' });
    }
    if (apellido && apellido.length > 100) {
        return res.status(400).json({ error: 'El apellido no puede exceder 100 caracteres' });
    }
    if (email && email.length > 200) {
        return res.status(400).json({ error: 'El email no puede exceder 200 caracteres' });
    }

    var sigCode = signatureCode?.trim();
    if (!sigCode) {
        // FIX SEGURIDAD #3: Usar crypto.randomBytes para códigos seguros (128 bits de entropía)
        sigCode = crypto.randomBytes(16).toString('base64url');
    }
    // LOTE E: códigos únicos (duplicados = el primero siempre gana al verificar)
    if (await db.isSignatureCodeTaken(sigCode, username.trim())) {
        return res.status(409).json({ error: 'Ese código de firma ya está en uso' });
    }

    const result = await db.createUser({
        username: username.trim(), password: pw, role,
        nombre: nombre?.trim(),
        apellido: apellido?.trim(),
        email: email?.trim() || username.trim(),
        telefono: telefono?.trim(),
        signatureCode: sigCode,
        signature: signature?.trim(),
        cargo: cargo?.trim(),
        empresa: empresaKey,
        createdBy: req.user.username,
        passwordTemp: 1,
    });

    if (!result.ok) return res.status(400).json({ error: result.error });

    await db.logAccess({
        username: req.user.username, action: `CREATE_USER:${username}`,
        success: true, ip: getClientIP(req), userAgent: req.headers['user-agent'],
    });

    // FIX SEGURIDAD #1: No retornar password en la respuesta de creación
    res.json({ ok: true, id: result.id, signatureCode: sigCode, signature: signature?.trim() || null, empresa: empresaKey });
});

// PUT /api/users/:id/toggle (solo admin)
app.put('/api/users/:id/toggle', requireAuth, requireAdmin, async (req, res) => {
    try {
        await db.toggleUserActive(req.params.id, req.body.active ? 1 : 0);
        res.json({ ok: true });
    } catch (err) {
        console.error('Error toggling user:', err);
        res.status(500).json({ error: 'Error al actualizar usuario' });
    }
});

// PUT /api/users/password
app.put('/api/users/password', requireAuth, async (req, res) => {
    try {
        const { currentPassword, newPassword, signatureCode } = req.body;
        var pwErr = validatePasswordStrength(newPassword);
        if (pwErr) {
            return res.status(400).json({ error: pwErr });
        }
        const user = await db.getUserByUsername(req.user.username);
        
        // Si tiene contraseña temporal, no requiere contraseña actual
        const isTempPassword = user.password_temp === 1;
        if (!isTempPassword) {
            if (!currentPassword) {
                return res.status(400).json({ error: 'Debe proporcionar la contraseña actual' });
            }
            if (!await bcrypt.compare(currentPassword, user.password)) {
                return res.status(401).json({ error: 'Contraseña actual incorrecta' });
            }
        }
        
        await db.changePassword(req.user.username, newPassword);

        // Guardar código de firma si se proporcionó
        if (signatureCode && signatureCode.trim()) {
            // LOTE E: códigos únicos
            if (await db.isSignatureCodeTaken(signatureCode, req.user.username)) {
                return res.status(409).json({ error: 'Ese código de firma ya está en uso' });
            }
            await db.updateUserProfile(req.user.username, { signatureCode: signatureCode.trim() });
        }
        
        res.json({ ok: true, signatureCode: signatureCode ? signatureCode.trim() : undefined });
    } catch (err) {
        console.error('Error changing password:', err);
        res.status(500).json({ error: 'Error al cambiar la contraseña' });
    }
});

// PUT /api/users/profile (usuario actual)
app.put('/api/users/profile', requireAuth, async (req, res) => {
    try {
        const { nombre, apellido, email, telefono, cargo, signatureCode, signature } = req.body;
        if (nombre && nombre.length > 100) return res.status(400).json({ error: 'El nombre no puede exceder 100 caracteres' });
        if (apellido && apellido.length > 100) return res.status(400).json({ error: 'El apellido no puede exceder 100 caracteres' });
        if (email && email.length > 200) return res.status(400).json({ error: 'El email no puede exceder 200 caracteres' });
        if (email) {
            const parts = String(email).split('@');
            const ok = parts.length === 2 && parts[0].length > 0 && parts[1].includes('.') && !/\s/.test(email);
            if (!ok) return res.status(400).json({ error: 'Email inválido' });
        }
        if (signatureCode && signatureCode.length > 50) return res.status(400).json({ error: 'El código de firma no puede exceder 50 caracteres' });
        // LOTE E: códigos únicos
        if (signatureCode && signatureCode.trim() && await db.isSignatureCodeTaken(signatureCode, req.user.username)) {
            return res.status(409).json({ error: 'Ese código de firma ya está en uso' });
        }
        await db.updateUserProfile(req.user.username, { nombre, apellido, email, telefono, cargo, signatureCode, signature });
        res.json({ ok: true });
    } catch (err) {
        console.error('Error updating profile:', err);
        res.status(500).json({ error: 'Error al actualizar el perfil' });
    }
});

// PUT /api/users/:id/profile (admin puede editar cualquier usuario)
app.put('/api/users/:id/profile', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { nombre, apellido, email, telefono, cargo, signatureCode, signature, role, empresa } = req.body;
        if (role && !['admin', 'user', 'readonly', 'supervisor', 'analista', 'gerente', 'coordinador'].includes(role)) {
            return res.status(400).json({ error: 'Rol inválido' });
        }
        let empresaKey;
        if (empresa !== undefined) {
            empresaKey = normalizeEmpresa(empresa);
            if (!empresaKey) return res.status(400).json({ error: 'Empresa inválida: usa una clave corta (a-z, 0-9, guion o guion bajo)' });
        }
        // LOTE E: códigos únicos (excluyendo al propio usuario editado)
        if (signatureCode && signatureCode.trim()) {
            const target = await db.getUserById(req.params.id);
            if (target && await db.isSignatureCodeTaken(signatureCode, target.username)) {
                return res.status(409).json({ error: 'Ese código de firma ya está en uso' });
            }
        }
        await db.updateUserProfileById(req.params.id, { nombre, apellido, email, telefono, cargo, signatureCode, signature, empresa: empresaKey });
        if (role) {
            await db.changeRole(req.params.id, role);
        }
        res.json({ ok: true });
    } catch (err) {
        console.error('Error updating user profile:', err);
        res.status(500).json({ error: 'Error al actualizar el perfil' });
    }
});

// PUT /api/users/:id/role (solo admin)
app.put('/api/users/:id/role', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { role } = req.body;
        if (!['admin', 'user', 'readonly', 'supervisor', 'analista', 'gerente', 'coordinador'].includes(role)) {
            return res.status(400).json({ error: 'Rol inválido' });
        }
        await db.changeRole(req.params.id, role);
        res.json({ ok: true });
    } catch (err) {
        console.error('Error changing role:', err);
        res.status(500).json({ error: 'Error al cambiar el rol' });
    }
});

// PUT /api/users/reset-password (solo admin — resetea contraseña de otro usuario)
app.put('/api/users/reset-password', requireAuth, requireAdmin, async (req, res) => {
    try {
        const { username, newPassword } = req.body;
        if (!username?.trim()) {
            return res.status(400).json({ error: 'Usuario requerido' });
        }
        var pwErr = validatePasswordStrength(newPassword);
        if (pwErr) {
            return res.status(400).json({ error: pwErr });
        }
        const user = await db.getUserByUsername(username);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

        await db.changePassword(username, newPassword);

        // Siempre marcar como temporal cuando admin resetea
        await db.setPasswordTemp(username, true);

        await db.logAccess({
            username:  req.user.username,
            action:    `RESET_PASSWORD:${username}`,
            success:   true,
            ip:        getClientIP(req),
            userAgent: req.headers['user-agent'],
        });

        res.json({ ok: true });
    } catch (err) {
        console.error('Error resetting password:', err);
        res.status(500).json({ error: 'Error al resetear la contraseña' });
    }
});

// GET /api/audit (solo admin) — filtros y paginación en servidor
app.get('/api/audit', requireAuth, requireAdmin, async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 100, 500);
        const offset = Math.max(parseInt(req.query.offset) || 0, 0);
        const filters = {
            module: req.query.module || undefined,
            action: req.query.action || undefined,
            username: req.query.username || undefined,
            from: req.query.from || undefined,
            to: req.query.to || undefined,
            success: (req.query.success === '0' || req.query.success === '1') ? req.query.success : undefined,
        };
        const logs = await db.getAuditLog(limit, offset, filters);
        const total = await db.countAuditLog(filters);
        res.json({ ok: true, logs, limit, offset, total });
    } catch (err) {
        console.error('Error getting audit log:', err);
        res.status(500).json({ error: 'Error al obtener auditoría' });
    }
});

// GET /api/audit/stats (solo admin) — KPIs reales sin descargar la tabla
app.get('/api/audit/stats', requireAuth, requireAdmin, async (req, res) => {
    try {
        const tzOffset = Math.max(-840, Math.min(840, parseInt(req.query.tzOffset) || 0));
        const stats = await db.getAuditStats(tzOffset);
        res.json({ ok: true, ...stats });
    } catch (err) {
        console.error('Error getting audit stats:', err);
        res.status(500).json({ error: 'Error al obtener estadísticas de auditoría' });
    }
});

// GET /api/audit/verify - verifica la cadena de hash blockchain (solo admin)
// OPT-6: ?tail=N verifica solo los últimos N eslabones (partial:true).
// Sin tail = cadena completa (comportamiento original).
app.get('/api/audit/verify', requireAuth, requireAdmin, async (req, res) => {
    try {
        const tail = req.query.tail ? Math.min(Math.max(parseInt(req.query.tail) || 0, 0), 5000) : 0;
        const result = await db.verifyAuditChain(tail ? { tail } : {});
        res.json({ ok: true, ...result });
    } catch (err) {
        console.error('Error verifying audit chain:', err);
        res.status(500).json({ error: 'Error al verificar cadena de auditoría' });
    }
});

// POST /api/audit/event - registra eventos del frontend (usuario autenticado)
app.post('/api/audit/event', requireAuth, async (req, res) => {
    try {
        const { action, module, details, durationMs } = req.body;
        if (!action) {
            return res.status(400).json({ error: 'action es requerido' });
        }
        
        await db.logAuditEvent({
            username: req.user.username,
            action,
            success: 1,
            ip: getClientIP(req),
            userAgent: req.headers['user-agent'],
            module: module || null,
            details: details || null,
            durationMs: durationMs || null,
        });

        res.json({ ok: true });
    } catch (err) {
        console.error('Error logging audit event:', err);
        res.status(500).json({ error: 'Error al registrar evento' });
    }
});

// POST /api/audit/events — lote de eventos del frontend (máx. 50).
// Seguridad: el servidor impone username/IP/userAgent desde el token; el
// cliente solo aporta acción, módulo, detalles y resultado. Los eventos se
// insertan en serie para no bifurcar la cadena de hash.
app.post('/api/audit/events', requireAuth, auditLimiter, async (req, res) => {
    try {
        const events = req.body && req.body.events;
        if (!Array.isArray(events) || !events.length) {
            return res.status(400).json({ error: 'events es requerido' });
        }
        if (events.length > 50) {
            return res.status(400).json({ error: 'Máximo 50 eventos por lote' });
        }
        const ALLOWED_MODULES = new Set(['LOGIN', 'AUTH', 'DATOS', 'ANALISIS', 'GRAFICOS', 'REPORTES', 'FIRMAS', 'USERS', 'VALIDACIONES', 'ML', 'SYSTEM']);
        const ACTION_RE = /^[A-Z0-9_:\-]{3,80}$/;
        let stored = 0;
        for (const ev of events) {
            if (!ev || typeof ev !== 'object') continue;
            const action = String(ev.action || '');
            if (!ACTION_RE.test(action)) continue;
            const module = ALLOWED_MODULES.has(String(ev.module)) ? String(ev.module) : 'SYSTEM';
            let details = ev.details;
            if (details != null) {
                if (typeof details !== 'object') details = null;
                else {
                    try {
                        if (JSON.stringify(details).length > 4096) details = { truncated: true };
                    } catch (_e) { details = null; }
                }
            }
            if (details && typeof details === 'object') {
                // Defensa en profundidad: aunque el cliente sanitiza, el
                // servidor no debe almacenar credenciales ni hashes.
                const clean = {};
                Object.keys(details).forEach((k) => {
                    if (/pass(word)?|token|secret|hash|signature/i.test(k)) return;
                    clean[k] = details[k];
                });
                details = clean;
                details.origin = 'client';
            }
            const durationMs = (typeof ev.durationMs === 'number' && isFinite(ev.durationMs) && ev.durationMs >= 0 && ev.durationMs <= 3600000)
                ? Math.round(ev.durationMs) : null;
            await db.logAuditEvent({
                username: req.user.username,
                action,
                success: ev.success !== false,
                ip: getClientIP(req),
                userAgent: req.headers['user-agent'],
                module,
                details,
                durationMs,
            });
            stored++;
        }
        res.json({ ok: true, stored, received: events.length });
    } catch (err) {
        console.error('Error logging audit batch:', err);
        res.status(500).json({ error: 'Error al registrar eventos' });
    }
});

// ── Device Checks (§ 11.10(h)) ─────────────
// POST /api/devices/register - registrar/actualizar dispositivo actual
app.post('/api/devices/register', requireAuth, async (req, res) => {
    try {
        const { fingerprint, device_name, browser, os, screen_res, timezone } = req.body;
        if (!fingerprint) return res.status(400).json({ error: 'fingerprint requerido' });

        await db.registerDevice(req.user.username, fingerprint, {
            device_name, browser, os, screen_res, timezone
        });

        const trusted = await db.isDeviceTrusted(req.user.username, fingerprint);
        res.json({ ok: true, trusted });
    } catch (err) {
        console.error('Error registering device:', err);
        res.status(500).json({ error: 'Error al registrar dispositivo' });
    }
});

// GET /api/devices - listar todos los dispositivos (admin) o del usuario
// OPT-6: con paginación ?limit=100&offset=0 (mismo patrón que /api/users)
app.get('/api/devices', requireAuth, async (req, res) => {
    const isAdmin = req.user.role === 'admin';
    try {
        const limit = Math.min(parseInt(req.query.limit) || 100, 500);
        const offset = parseInt(req.query.offset) || 0;
        const [devices, total] = isAdmin
            ? await Promise.all([db.getAllDevices(limit, offset), db.countDevices()])
            : await Promise.all([db.getUserDevices(req.user.username, limit, offset), db.countUserDevices(req.user.username)]);
        res.json({ ok: true, devices, total, limit, offset });
    } catch (err) {
        console.error('Error listing devices:', err);
        res.status(500).json({ error: 'Error al listar dispositivos' });
    }
});

// PUT /api/devices/:id/trust - toggle trust (admin only)
app.put('/api/devices/:id/trust', requireAuth, requireAdmin, async (req, res) => {
    try {
        const trusted = req.body.trusted === 1 || req.body.trusted === true ? 1 : 0;
        await db.setDeviceTrust(req.params.id, trusted);
        await db.logAuditEvent({
            username: req.user.username, action: 'DEVICE_TRUST:' + (trusted ? 'ON' : 'OFF'),
            success: 1, ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'SYSTEM', details: { deviceId: req.params.id, trusted },
        });
        res.json({ ok: true });
    } catch (err) {
        console.error('Error toggling device trust:', err);
        res.status(500).json({ error: 'Error al actualizar dispositivo' });
    }
});

// DELETE /api/devices/:id - eliminar dispositivo (admin only)
app.delete('/api/devices/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
        await db.removeDevice(req.params.id);
        await db.logAuditEvent({
            username: req.user.username, action: 'DEVICE_DELETE',
            success: 1, ip: getClientIP(req), userAgent: req.headers['user-agent'],
            module: 'SYSTEM', details: { deviceId: req.params.id },
        });
        res.json({ ok: true });
    } catch (err) {
        console.error('Error deleting device:', err);
        res.status(500).json({ error: 'Error al eliminar dispositivo' });
    }
});