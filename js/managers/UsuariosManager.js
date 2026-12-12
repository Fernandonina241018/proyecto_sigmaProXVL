// ========================================
// UsuariosManager.js — StatAnalyzer Pro
// Gestión de usuarios — Solo Admin
// ========================================

const UsuariosManager = (() => {


function _generateSecurePassword(length) {
    length = length || 14;
    var upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    var lower = "abcdefghijklmnopqrstuvwxyz";
    var digits = "0123456789";
    var special = "!@#$%^&*()_+-=[]{}|;:,.<>?";
    var all = upper + lower + digits + special;
    var randArr = new Uint32Array(1);
    var pwd = "";
    // Ensure at least one of each type
    crypto.getRandomValues(randArr); pwd += upper[randArr[0] % upper.length];
    crypto.getRandomValues(randArr); pwd += lower[randArr[0] % lower.length];
    crypto.getRandomValues(randArr); pwd += digits[randArr[0] % digits.length];
    crypto.getRandomValues(randArr); pwd += special[randArr[0] % special.length];
    // Fill remaining
    for (var i = pwd.length; i < length; i++) {
        crypto.getRandomValues(randArr); pwd += all[randArr[0] % all.length];
    }
    // Fisher-Yates shuffle
    var arr = pwd.split("");
    for (var i = arr.length - 1; i > 0; i--) {
        crypto.getRandomValues(randArr);
        var j = randArr[0] % (i + 1);
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr.join("");
}

    let _apiUrl  = '';
    let _usuarios = [];

    function init(apiUrl) {
        _apiUrl = apiUrl;
    }

    // ── Utilidades ────────────────────────
    function getToken() { return Auth.getToken(); }

    // fmtDate() y escapeHtml() ahora están en utils.js

    // ── API calls ─────────────────────────
    async function apiGet(path) {
        const res = await fetchWithTimeout(`${_apiUrl}${path}`, {
            headers: { Authorization: `Bearer ${getToken()}` },
            credentials: 'include'
        });
        return res.json();
    }

    async function apiPost(path, body) {
        const res = await fetchWithTimeout(`${_apiUrl}${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
            body: JSON.stringify(body),
            credentials: 'include'
        });
        return res.json();
    }

    async function apiPut(path, body) {
        const res = await fetchWithTimeout(`${_apiUrl}${path}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
            body: JSON.stringify(body),
            credentials: 'include'
        });
        return res.json();
    }

    // ── Cargar usuarios ───────────────────
    async function cargarUsuarios() {
        try {
            const data = await apiGet('/api/users');
            if (!data.ok) throw new Error(data.error);
            _usuarios = data.users || [];
            return { ok: true };
        } catch (err) {
            return { ok: false, error: err.message };
        }
    }

    // ── Crear usuario ─────────────────────
    async function crearUsuario(username, role, perfil = {}) {
        try {
            const data = await apiPost('/api/users', { 
                username, 
                role,
                empresa: perfil.empresa,
                nombre: perfil.nombre,
                apellido: perfil.apellido,
                email: perfil.email,
                telefono: perfil.telefono,
                signatureCode: perfil.signatureCode,
                signature: perfil.signature,
                cargo: perfil.cargo
            });
            if (!data.ok) return { ok: false, error: data.error };
            return { ok: true, signatureCode: data.signatureCode };
        } catch {
            return { ok: false, error: t('error_conn') };
        }
    }

    // ── Toggle activo/inactivo ────────────
    async function toggleUsuario(id, active) {
        try {
            const data = await apiPut(`/api/users/${id}/toggle`, { active });
            if (!data.ok) return { ok: false, error: data.error };
            return { ok: true };
        } catch {
            return { ok: false, error: t('error_conn') };
        }
    }

// ── Cambiar contraseña (admin reset) ──
    async function resetPassword(username, newPassword) {
        try {
            const res = await fetch(`${_apiUrl}/api/users/reset-password`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
                body: JSON.stringify({ username, newPassword })
            });
            if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
            const data = await res.json();
            if (!data.ok) return { ok: false, error: data.error };
            return { ok: true };
        } catch {
            return { ok: false, error: t('error_conn') };
        }
    }

    // ── Cambiar rol ───────────────────────
    async function cambiarRol(id, role) {
        try {
            const data = await apiPut(`/api/users/${id}/role`, { role });
            if (!data.ok) return { ok: false, error: data.error };
            return { ok: true };
        } catch {
            return { ok: false, error: t('error_conn') };
        }
    }

    // ── Construir vista ───────────────────
    function buildView() {
        // Agregar estilos si no existen
        if (!document.getElementById('usr-card-styles')) {
            const styles = `
                .usr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px}
                .uc{background:var(--bg-panel);border-radius:12px;border:.5px solid var(--border);position:relative;overflow:hidden;transition:border-color .15s ease}
                .uc::before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;z-index:1}
                .uc.rd::before{background:var(--danger)}.uc.rw::before{background:var(--warn)}.uc.ra::before{background:var(--accent)}.uc.ts::before{background:var(--ok)}
                .uc.rd:hover{border-color:var(--danger-border)}.uc.rw:hover{border-color:var(--warn-border)}.uc.ra:hover{border-color:var(--border)}
                .uc.me{border-color:var(--accent)}
                .uc-inactive{opacity:.65}
                .ch{padding:1rem 1rem .875rem 1.375rem;display:flex;gap:11px}
                .avw{position:relative;flex-shrink:0}
                .av{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:500;color:#fff}
                .av.rd{background:var(--danger-bg);color:var(--danger)}.av.rw{background:var(--warn-bg);color:var(--warn)}.av.ra{background:var(--bg-accent);color:var(--accent)}
                @keyframes pr{0%{transform:scale(1);opacity:.6}70%{opacity:0;transform:scale(1.65)}100%{opacity:0}}
                .avw.on::after{content:'';position:absolute;inset:-4px;border-radius:50%;animation:pr 3s ease-out infinite;pointer-events:none}
                .avw.on.rd::after{border:1.5px solid var(--danger)}
                .avw.on.rw::after{border:1.5px solid var(--warn)}
                .avw.on.ra::after{border:1.5px solid var(--accent)}
                .sdot{position:absolute;bottom:1px;right:1px;width:10px;height:10px;border-radius:50%;background:var(--ok);border:2px solid var(--bg-panel)}
                .um{flex:1;min-width:0}
                .unr{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
                .un{font-size:14px;font-weight:500;color:var(--text-primary)}
                .mebg{font-size:10px;padding:1px 5px;border-radius:4px;background:var(--bg-accent);color:var(--accent);border:.5px solid var(--border);letter-spacing:.05em;text-transform:uppercase}
                .ue{margin-top:2px;font-size:11px;color:var(--text-muted);font-family:var(--font-mono,monospace);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
                .uph{margin-top:2px;font-size:11px;display:flex;align-items:center;gap:4px;color:var(--text-muted)}
                .tags{display:flex;gap:4px;margin-top:7px;flex-wrap:wrap}
                .tag{font-size:11px;padding:2px 6px;border-radius:4px;display:flex;align-items:center;gap:3px;line-height:1.4}
                .td{background:var(--danger-bg);color:var(--danger);border:.5px solid var(--danger-border)}
                .tw{background:var(--warn-bg);color:var(--warn);border:.5px solid var(--warn-border)}
                .ta{background:var(--bg-accent);color:var(--accent);border:.5px solid var(--border)}
                .ts{background:var(--ok-bg);color:var(--ok);border:.5px solid var(--ok-border)}
                .tp{background:var(--bg-accent);color:var(--data-2);border:.5px solid var(--border)}
                .cs{margin:0 1.375rem;padding:.725rem 0;border-top:.5px solid var(--border);display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
                .sl{font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:.065em;color:var(--text-muted)}
                .sv{font-size:13px;font-weight:500;color:var(--text-primary);margin-top:2px;font-variant-numeric:tabular-nums}
                .sv.ac{color:var(--accent)}.sv.sc{color:var(--ok)}.sv.wc{color:var(--warn)}.sv.dc{color:var(--danger)}
                .ssb{font-size:10px;color:var(--text-muted);margin-top:1px}
                .ca{margin:0 1rem 0 1.375rem;padding:.6rem 0 .725rem;border-top:.5px solid var(--border);display:flex;gap:5px;align-items:center;flex-wrap:wrap}
                .ca button,.ca select{height:28px;font-size:12px;border-radius:6px;border:.5px solid var(--border);background:var(--bg-panel);color:var(--text-primary);cursor:pointer;display:flex;align-items:center;gap:4px}
                .ca select{flex:1;min-width:0;padding:0 7px;border-radius:6px}
                .ca .sep{width:.5px;height:16px;background:var(--border);margin:0 1px;flex-shrink:0}
                .usr-btn-2fa-on{background:var(--bg-accent);color:var(--data-2);border-color:var(--border);padding:0 7px}
                .usr-btn-2fa-off{color:var(--text-faint);padding:0 7px}
                .usr-btn-2fa-off:hover{background:var(--bg-accent);color:var(--data-2);border-color:var(--border)}
                .usr-btn-act{color:var(--text-muted);padding:0 9px}
                .usr-btn-act:hover{background:var(--border)}
                .usr-btn-deact{color:var(--danger);padding:0}
                .usr-btn-deact:hover{background:var(--danger-bg)}
                .usr-btn-react{color:var(--ok);padding:0}
                .usr-btn-react:hover{background:var(--ok-bg)}
                .usr-2fa-modal-qr{text-align:center;padding:16px 0}
                .usr-2fa-modal-qr img{max-width:200px;border-radius:8px}
                .usr-2fa-modal-secret{font-family:monospace;font-size:.9rem;background:var(--bg-panel);padding:8px;border-radius:6px;text-align:center;letter-spacing:2px;margin:8px 0}
                .usr-summary{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:1.25rem}
                .usr-sum-item{background:var(--bg-panel);border-radius:10px;padding:.7rem 1rem;border:.5px solid var(--border)}
                .usr-sum-val{font-size:20px;font-weight:500;color:var(--text-primary);line-height:1.2}
                .usr-sum-lbl{font-size:11px;color:var(--text-muted);margin-top:2px}
                .usr-search-wrap{margin-bottom:10px;display:flex;gap:8px;align-items:center}
                .usr-search-wrap input{flex:1;padding:8px 12px;border:.5px solid var(--border);border-radius:8px;font-size:12px;background:var(--bg-panel);color:var(--text-primary)}
                .usr-search-wrap button{padding:8px 12px;border:.5px solid var(--border);border-radius:8px;background:var(--bg-panel);color:var(--text-muted);cursor:pointer;font-size:12px}
            `;
            const styleEl = document.createElement('style');
            styleEl.id = 'usr-card-styles';
            styleEl.textContent = styles;
            document.head.appendChild(styleEl);
        }

        const container = document.getElementById('usuarios-container');
        if (!container) return;

        const session = Auth.getSession();
        if (!session || session.role !== 'admin') {
            container.innerHTML = `
                <div class="usr-no-access">
                    <div class="usr-no-access-icon">🔒</div>
                    <h3>Acceso restringido</h3>
                    <p>Esta sección es exclusiva para administradores.</p>
                </div>`;
            return;
        }

        container.innerHTML = `
        <div class="usr-layout">

            <!-- Tabla de usuarios -->
            <div class="usr-table-wrap" id="usr-table-wrap">
                <div class="usr-loading">
                    <div class="usr-spinner"></div>
                    <p>Cargando usuarios...</p>
                </div>
            </div>
        </div>`;

        _attachListeners();
        _loadAndRender();
    }

    async function _loadAndRender() {
        const result = await cargarUsuarios();
        if (!result.ok) {
            document.getElementById('usr-table-wrap').innerHTML =
                `<div class="usr-error">❌ ${escapeHtml(result.error)}</div>` +
                `<div style="text-align:center;padding:8px"><button class="btn btn-sm btn-primary" onclick="UsuariosManager._onRefresh()">🔄 Reintentar</button></div>`;
            return;
        }
        _renderTabla(_usuarios);
    }

    function _parseDate(value) {
        if (typeof parseServerDate === 'function') return parseServerDate(value);
        const s = String(value || '').trim();
        if (!s) return null;
        const withZ = /([zZ]|[+-]\d{2}:?\d{2})$/.test(s) ? s : s + 'Z';
        const d = new Date(withZ);
        return isNaN(d.getTime()) ? null : d;
    }

    function _calcInactivityRisk(lastLogin) {
        if (!lastLogin) return { label: 'Nunca', days: 999, cls: 'dc', risk: 'riesgo alto' };
        const now = new Date();
        const then = _parseDate(lastLogin);
        if (!then) return { label: 'Nunca', days: 999, cls: 'dc', risk: 'riesgo alto' };
        const diffDays = Math.floor((now - then) / (1000 * 60 * 60 * 24));
        if (diffDays === 0) return { label: 'Hoy', days: 0, cls: 'sc', risk: 'sin riesgo' };
        if (diffDays === 1) return { label: '1 día', days: 1, cls: 'sc', risk: 'sin riesgo' };
        if (diffDays <= 3) return { label: diffDays + ' días', days: diffDays, cls: 'sc', risk: 'sin riesgo' };
        if (diffDays <= 7) return { label: diffDays + ' días', days: diffDays, cls: 'wc', risk: 'precaución' };
        return { label: diffDays + ' días', days: diffDays, cls: 'dc', risk: 'riesgo alto' };
    }

    function _formatDate(d) {
        if (!d) return '—';
        const dt = _parseDate(d);
        if (!dt) return '—';
        const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
        return dt.getDate() + ' ' + months[dt.getMonth()];
    }

    function _formatTime(d) {
        if (!d) return '';
        const dt = _parseDate(d);
        if (!dt) return '';
        var h = dt.getHours();
        return ('0' + (h % 12 || 12)).slice(-2) + ':' + ('0' + dt.getMinutes()).slice(-2) + ' ' + (h >= 12 ? 'PM' : 'AM');
    }

    function _isOnline(lastLogin) {
        if (!lastLogin) return false;
        const dt = _parseDate(lastLogin);
        if (!dt) return false;
        return (Date.now() - dt.getTime()) < 5 * 60 * 1000;
    }

    function _roleToUcClass(role) {
        return { admin: 'rd', gerente: 'rw', supervisor: 'rw', analista: 'ra', coordinador: 'rw', user: 'ra', readonly: 'ts' }[role] || 'ra';
    }

    function _roleToTagClass(role) {
        return { admin: 'td', gerente: 'tw', supervisor: 'tw', analista: 'ta', coordinador: 'tw', user: 'ts', readonly: 'ta' }[role] || 'ta';
    }

    function _roleIcon(role) {
        return { admin: '🛡️', gerente: '⭐', supervisor: '👁️', analista: '👤', coordinador: '📋', user: '👤', readonly: '👁️' }[role] || '👤';
    }

    function _roleLabel(role) {
        return { admin: 'Admin', user: 'Usuario', supervisor: 'Supervisor', analista: 'Analista', gerente: 'Gerente', coordinador: 'Coordinador', readonly: 'Solo lectura' }[role] || role;
    }

    function _renderTabla(usuarios) {
        const wrap    = document.getElementById('usr-table-wrap');
        const countEl = document.getElementById('usr-count');
        if (!wrap) return;

        if (countEl) countEl.textContent = `${usuarios.length} usuario${usuarios.length !== 1 ? 's' : ''}`;

        if (!usuarios.length) {
            wrap.innerHTML = '<div class="usr-empty">No hay usuarios que coincidan.</div>';
            return;
        }

        const currentUser = Auth.getSession()?.username;
        const nActive = usuarios.filter(u => u.active === 1).length;
        const n2FA = usuarios.filter(u => u.totp_enabled === 1).length;
        const nTotalSessions = usuarios.reduce((s, u) => s + (u.login_count || 0), 0);

        const cards = usuarios.map(u => {
            const isMe    = u.username === currentUser;
            const activo  = u.active === 1;
            const online  = _isOnline(u.last_login);
            
            const nombreCompleto = [u.nombre, u.apellido].filter(Boolean).join(' ') || u.username;
            const iniciales = nombreCompleto.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
            
            const ucClass = _roleToUcClass(u.role);
            const tagRoleClass = _roleToTagClass(u.role);
            const rolLabel = _roleLabel(u.role);
            const roleIcon = _roleIcon(u.role);
            
            const lastLoginFormatted = u.last_login ? _formatDate(u.last_login) : '—';
            const lastTimeFormatted = u.last_login ? _formatTime(u.last_login) : '';
            const inactivity = _calcInactivityRisk(u.last_login);
            
            return `
            <div class="uc ${ucClass}${isMe ? ' me' : ''}${!activo ? ' uc-inactive' : ''}">
                <div class="ch">
                    <div class="avw${online ? ' on' : ''} ${ucClass}"><div class="av ${ucClass}">${iniciales}</div>${online ? '<div class="sdot"></div>' : ''}</div>
                    <div class="um">
                        <div class="unr"><span class="un">${escapeHtml(nombreCompleto)}</span>${isMe ? '<span class="mebg">tú</span>' : ''}</div>
                        <div class="ue">${escapeHtml(u.email || u.username)}</div>
                        <div class="uph">${u.telefono ? '📱 ' + escapeHtml(u.telefono) : '📵 ' + t('users_not_registered')}</div>
                        <div class="tags">
                            <span class="tag ${tagRoleClass}">${roleIcon} ${rolLabel}</span>
                            <span class="tag ${activo ? 'ts' : 'td'}">${activo ? '✅ Activo' : '🔴 Inactivo'}</span>
                            ${u.totp_enabled === 1 ? '<span class="tag tp">🔐 2FA</span>' : '<span class="tag">🔓 Sin 2FA</span>'}
                            ${u.password_temp === 1 ? '<span class="tag tw">🔄 Pendiente cambio</span>' : ''}
                            <span class="tag">🏢 ${escapeHtml(u.empresa || 'general')}</span>
                        </div>
                    </div>
                </div>
                <div class="cs">
                    <div><div class="sl">Último acceso</div><div class="sv">${escapeHtml(lastLoginFormatted)}</div><div class="ssb">${escapeHtml(lastTimeFormatted)}</div></div>
                    <div><div class="sl">Sesiones</div><div class="sv ac">${u.login_count || 0}</div><div class="ssb">acumuladas</div></div>
                    <div><div class="sl">Inactividad</div><div class="sv ${inactivity.cls}">${inactivity.label}</div><div class="ssb">${inactivity.risk}</div></div>
                </div>
                <div class="ca">
                    <button class="usr-btn-act usr-btn-edit" data-id="${u.id}" data-username="${escapeHtml(u.username)}" data-nombre="${escapeHtml(u.nombre || '')}" data-apellido="${escapeHtml(u.apellido || '')}" data-email="${escapeHtml(u.email || '')}" data-telefono="${escapeHtml(u.telefono || '')}" data-cargo="${escapeHtml(u.cargo || '')}" data-signaturecode="${escapeHtml(u.signature_code || '')}" data-signature="${escapeHtml(u.signature || '')}" data-empresa="${escapeHtml(u.empresa || 'general')}" data-rol="${escapeHtml(u.role)}" title="Editar usuario">✏️ Editar</button>
                    <select class="usr-role-select" data-id="${u.id}" data-current="${escapeHtml(u.role)}" ${isMe ? 'disabled' : ''} title="Cambiar rol">
                        <option value="user"        ${u.role==='user'        ?'selected':''}>👤 Usuario</option>
                        <option value="admin"       ${u.role==='admin'       ?'selected':''}>🛡️ Admin</option>
                        <option value="supervisor"  ${u.role==='supervisor'  ?'selected':''}>👁️ Supervisor</option>
                        <option value="analista"    ${u.role==='analista'    ?'selected':''}>👤 Analista</option>
                        <option value="gerente"     ${u.role==='gerente'     ?'selected':''}>⭐ Gerente</option>
                        <option value="coordinador" ${u.role==='coordinador' ?'selected':''}>📋 Coordinador</option>
                        <option value="readonly"    ${u.role==='readonly'    ?'selected':''}>👁️ Solo lectura</option>
                    </select>
                    <div class="sep"></div>
                    <button class="usr-btn-act" data-username="${escapeHtml(u.username)}" title="Resetear contraseña" ${isMe ? 'disabled' : ''} style="width:28px;justify-content:center">🔑</button>
                    <button class="${u.totp_enabled === 1 ? 'usr-btn-2fa-on' : 'usr-btn-2fa-off'}"
                            data-id="${u.id}" data-username="${escapeHtml(u.username)}" data-enabled="${u.totp_enabled === 1 ? 1 : 0}"
                            title="${u.totp_enabled === 1 ? 'Desactivar 2FA' : 'Activar 2FA'}" ${isMe ? 'disabled' : ''}
                            style="height:28px;border-radius:6px;border:.5px solid;display:flex;align-items:center;gap:3px;cursor:pointer;font-size:11px">
                        ${u.totp_enabled === 1 ? '🔐' : '🔑'}
                    </button>
                    <button class="${activo ? 'usr-btn-deact' : 'usr-btn-react'}"
                            data-id="${u.id}" data-active="${activo ? 0 : 1}"
                            title="${activo ? 'Desactivar' : 'Activar'} usuario"
                            ${isMe ? 'disabled' : ''}
                            style="width:28px;height:28px;border-radius:6px;border:.5px solid;display:flex;align-items:center;justify-content:center;cursor:pointer">
                        ${activo ? '🔒' : '🔓'}
                    </button>
                </div>
            </div>`;
        }).join('');

        wrap.innerHTML = `
            <div class="usr-summary">
                <div class="usr-sum-item"><div class="usr-sum-val">${usuarios.length}</div><div class="usr-sum-lbl">Usuarios totales</div></div>
                <div class="usr-sum-item"><div class="usr-sum-val" style="color:var(--ok)">${nActive}</div><div class="usr-sum-lbl">Cuentas activas</div></div>
                <div class="usr-sum-item"><div class="usr-sum-val" style="color:var(--data-2)">${n2FA}</div><div class="usr-sum-lbl">Con 2FA activo</div></div>
                <div class="usr-sum-item"><div class="usr-sum-val">${nTotalSessions}</div><div class="usr-sum-lbl">Sesiones totales</div></div>
            </div>
            <div class="usr-grid">${cards}</div>`;

        // Listeners de acciones
        wrap.querySelectorAll('.usr-role-select').forEach(sel => {
            sel.addEventListener('change', async () => {
                const id      = sel.dataset.id;
                const newRole = sel.value;
                const old     = sel.dataset.current;
                if (newRole === old) return;
                const result = await cambiarRol(id, newRole);
                if (result.ok) {
                    showToast('✅ Rol actualizado correctamente');
                    await _loadAndRender();
                } else {
                    showToast(`❌ ${result.error}`, true);
                    sel.value = old;
                }
            });
        });

        wrap.querySelectorAll('[data-username]').forEach(btn => {
            if (btn.classList.contains('usr-btn-2fa-on') || btn.classList.contains('usr-btn-2fa-off')) return;
            if (btn.classList.contains('usr-btn-deact') || btn.classList.contains('usr-btn-react')) return;
            if (btn.title === 'Resetear contraseña') {
                btn.addEventListener('click', () => {
                    _showResetPasswordModal(btn.dataset.username);
                });
            }
        });

        wrap.querySelectorAll('.usr-btn-deact, .usr-btn-react').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id     = btn.dataset.id;
                const active = parseInt(btn.dataset.active);
                const action = active === 1 ? 'activar' : 'desactivar';
                if (!confirm(`¿Deseas ${action} este usuario?`)) return;
                const result = await toggleUsuario(id, active);
                if (result.ok) {
                    showToast(`✅ Usuario ${action === 'activar' ? 'activado' : 'desactivado'} correctamente`);
                    await _loadAndRender();
                } else {
                    showToast(`❌ ${result.error}`, true);
                }
            });
        });

        wrap.querySelectorAll('[data-enabled]').forEach(btn => {
            const enabled = parseInt(btn.dataset.enabled);
            btn.addEventListener('click', () => {
                if (enabled === 1) _show2faDisableConfirm(btn.dataset.id, btn.dataset.username);
                else _show2faSetupModal(btn.dataset.id, btn.dataset.username);
            });
        });

        wrap.querySelectorAll('.usr-btn-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                _showEditModal({
                    id: btn.dataset.id, username: btn.dataset.username,
                    nombre: btn.dataset.nombre, apellido: btn.dataset.apellido,
                    email: btn.dataset.email, telefono: btn.dataset.telefono,
                    cargo: btn.dataset.cargo, signatureCode: btn.dataset.signaturecode, signature: btn.dataset.signature,
                    empresa: btn.dataset.empresa,
                    role: btn.dataset.rol
                });
            });
        });
    }

    function _showResetPasswordModal(username) {
        // Eliminar modal previo
        document.getElementById('usr-reset-modal')?.remove();

        const modal = document.createElement('div');
        modal.id = 'usr-reset-modal';
        modal.innerHTML = `
            <div class="modal-overlay" id="usr-reset-overlay">
              <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="usr-reset-title" onclick="event.stopPropagation()">
                <div class="modal-head">
                  <div><h2 class="modal-title" id="usr-reset-title">Resetear contraseña</h2><p class="modal-sub">Usuario: <strong>${escapeHtml(username)}</strong></p></div>
                  <button type="button" class="modal-close" id="usr-reset-close" aria-label="Cerrar">×</button>
                </div>
                <button type="button" id="usr-reset-quick" class="btn btn-primary" style="width:100%">Generar nueva contraseña segura</button>
                <p class="modal-hint" style="margin:0">El usuario podrá iniciar sesión con esta contraseña y deberá cambiarla en el primer acceso.</p>
                <div id="usr-reset-msg" style="display:none"></div>
                <div class="modal-actions"><button type="button" id="usr-reset-cancel" class="btn btn-secondary">Cancelar</button></div>
              </div>
            </div>`;
        
        document.body.appendChild(modal);
        modal.classList.add('usr-modal-visible');
        if (typeof a11yModal === 'function') a11yModal(modal);

        const close = () => document.getElementById('usr-reset-modal')?.remove();

        document.getElementById('usr-reset-close').addEventListener('click', close);
        document.getElementById('usr-reset-cancel').addEventListener('click', close);
        document.getElementById('usr-reset-overlay').addEventListener('click', close);

        document.getElementById('usr-reset-quick').addEventListener('click', async () => {
            var newPwd = _generateSecurePassword();
            const msgEl = document.getElementById('usr-reset-msg');
            const genBtn = document.getElementById('usr-reset-quick');
            const infoP = genBtn.nextElementSibling;

            genBtn.style.display = 'none';
            if (infoP && infoP.tagName === 'P') infoP.style.display = 'none';

            msgEl.style.cssText = 'display:block;margin-top:2px;';
            msgEl.innerHTML = `
                <div style="background:var(--bg-primary);border:1px solid var(--border);border-radius:6px;padding:10px;margin-bottom:10px;">
                    <div style="font-size:10.5px;color:var(--text-faint);margin-bottom:5px;">Contraseña generada</div>
                    <div style="display:flex;gap:8px;align-items:center;">
                        <input type="text" readonly value="${escapeHtml(newPwd)}" id="usr-reset-pwd-display" style="flex:1;font-family:var(--font-mono);font-size:12px;">
                        <button id="usr-reset-copy-btn" class="btn btn-secondary" title="Copiar">Copiar</button>
                    </div>
                </div>
                <button id="usr-reset-send" class="btn btn-primary" style="width:100%">Enviar contraseña</button>
            `;

            document.getElementById('usr-reset-copy-btn').addEventListener('click', () => {
                const input = document.getElementById('usr-reset-pwd-display');
                input.select();
                navigator.clipboard.writeText(input.value).then(() => {
                    showToast('✅ Contraseña copiada');
                }).catch(() => {
                    document.execCommand('copy');
                    showToast('✅ Contraseña copiada');
                });
            });

            document.getElementById('usr-reset-send').addEventListener('click', async () => {
                const result = await resetPassword(username, newPwd);
                if (result.ok) {
                    close();
                    showToast('✅ Contraseña de "' + username + '" reseteada');
                } else {
                    msgEl.innerHTML = '<div class="modal-err" style="margin-bottom:8px">' + escapeHtml(result.error) + '</div>' + msgEl.innerHTML;
                }
            });
        });
    }

    // ── Modal de edición de usuario ────────
    function _showEditModal(usuario) {
        document.getElementById('usr-edit-modal')?.remove();

        const modal = document.createElement('div');
        modal.id = 'usr-edit-modal';
        modal.innerHTML = `
            <div class="modal-overlay" id="usr-edit-overlay">
              <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="usr-edit-title" onclick="event.stopPropagation()">
                <div class="modal-head">
                  <div><h2 class="modal-title" id="usr-edit-title">Editar usuario</h2><p class="modal-sub">Cuenta, contacto y firma electrónica</p></div>
                  <button type="button" class="modal-close" id="usr-edit-close" aria-label="Cerrar">×</button>
                </div>
                <form id="usr-edit-form">
                  <div class="modal-form modal-form-grid">
                    <p class="modal-section-title">Cuenta</p>
                    <div class="modal-field"><label for="usr-edit-username">Usuario</label><input type="text" id="usr-edit-username" value="${escapeHtml(usuario.username)}" disabled></div>
                    <div class="modal-field"><label for="usr-edit-role">Rol</label><select id="usr-edit-role">
                      <option value="user"        ${usuario.role==='user'        ?'selected':''}>Usuario</option>
                      <option value="admin"       ${usuario.role==='admin'       ?'selected':''}>Administrador</option>
                      <option value="supervisor"  ${usuario.role==='supervisor'  ?'selected':''}>Supervisor</option>
                      <option value="analista"    ${usuario.role==='analista'    ?'selected':''}>Analista</option>
                      <option value="gerente"     ${usuario.role==='gerente'     ?'selected':''}>Gerente</option>
                      <option value="coordinador" ${usuario.role==='coordinador' ?'selected':''}>Coordinador</option>
                      <option value="readonly"    ${usuario.role==='readonly'    ?'selected':''}>Solo lectura</option>
                    </select></div>
                    <div class="modal-field"><label for="usr-edit-empresa">Empresa</label><input type="text" id="usr-edit-empresa" value="${escapeHtml(usuario.empresa || 'general')}" placeholder="laboratorio-x"><span class="modal-hint">Clave corta de la empresa (a-z, 0-9, guion).</span></div>
                    <p class="modal-section-title" style="margin-top:4px">Datos</p>
                    <div class="modal-field"><label for="usr-edit-nombre">Nombre</label><input type="text" id="usr-edit-nombre" value="${escapeHtml(usuario.nombre || '')}" readonly title="El nombre no puede ser modificado"></div>
                    <div class="modal-field"><label for="usr-edit-apellido">Apellido</label><input type="text" id="usr-edit-apellido" value="${escapeHtml(usuario.apellido || '')}" readonly title="El apellido no puede ser modificado"></div>
                    <div class="modal-field"><label for="usr-edit-email">Email</label><input type="email" id="usr-edit-email" value="${escapeHtml(usuario.email || '')}" placeholder="juan@empresa.com"></div>
                    <div class="modal-field"><label for="usr-edit-telefono">Teléfono</label><input type="tel" id="usr-edit-telefono" value="${escapeHtml(usuario.telefono || '')}" placeholder="+1234567890"></div>
                    <p class="modal-section-title" style="margin-top:4px">Firma y cargo</p>
                    <div class="modal-field"><label for="usr-edit-cargo">Cargo</label><input type="text" id="usr-edit-cargo" value="${escapeHtml(usuario.cargo || '')}" placeholder="Director de Laboratorio"></div>
                    <div class="modal-field"><label for="usr-edit-signature">Firma</label><input type="text" id="usr-edit-signature" value="${escapeHtml(usuario.signature || '')}" placeholder="Nombre completo como firma"><span class="modal-hint">Firma electrónica que aparecerá en los reportes</span></div>
                    <div class="modal-field modal-field-full"><label for="usr-edit-signaturecode">Código de firma</label><input type="text" id="usr-edit-signaturecode" value="${escapeHtml(usuario.signatureCode || '')}" placeholder="Ej: ABC-123"><span class="modal-hint">Código único para firmar reportes electrónicos</span></div>
                  </div>
                  <div class="modal-actions" style="margin-top:16px">
                    <button type="button" class="btn btn-secondary" id="usr-edit-cancel">Cancelar</button>
                    <button type="submit" class="btn btn-primary" id="usr-edit-save">Guardar cambios</button>
                  </div>
                  <div id="usr-edit-msg" style="margin-top:10px;display:none"></div>
                </form>
              </div>
            </div>`;

        document.body.appendChild(modal);
        if (typeof a11yModal === 'function') a11yModal(modal);

        const close = () => document.getElementById('usr-edit-modal')?.remove();

        document.getElementById('usr-edit-close').addEventListener('click', close);
        document.getElementById('usr-edit-cancel').addEventListener('click', close);
        document.getElementById('usr-edit-overlay').addEventListener('click', close);

        document.getElementById('usr-edit-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('usr-edit-save');
            btn.textContent = t('loading');
            btn.disabled = true;

            const perfil = {
                email: document.getElementById('usr-edit-email').value.trim(),
                telefono: document.getElementById('usr-edit-telefono').value.trim(),
                cargo: document.getElementById('usr-edit-cargo').value.trim(),
                signatureCode: document.getElementById('usr-edit-signaturecode').value.trim(),
                signature: document.getElementById('usr-edit-signature').value.trim(),
                empresa: document.getElementById('usr-edit-empresa').value.trim()
            };
            const role = document.getElementById('usr-edit-role').value;

            try {
                const result = await apiPut(`/api/users/${usuario.id}/profile`, { ...perfil, role });
                const msgEl = document.getElementById('usr-edit-msg');

                if (result.ok) {
                    msgEl.textContent = '✅ Usuario actualizado correctamente';
                    msgEl.style.color = '#10b981';
                    msgEl.style.background = '#f0fdf4';
                    msgEl.style.padding = '12px';
                    msgEl.style.borderRadius = '8px';
                    msgEl.style.display = 'block';

                    setTimeout(() => {
                        close();
                        _loadAndRender();
                    }, 1500);
                } else {
                    msgEl.textContent = '❌ ' + (result.error || 'Error al actualizar');
                    msgEl.style.color = '#c53030';
                    msgEl.style.background = '#fff5f5';
                    msgEl.style.padding = '12px';
                    msgEl.style.borderRadius = '8px';
                    msgEl.style.display = 'block';
                    btn.textContent = '✓ Guardar Cambios';
                    btn.disabled = false;
                }
            } catch (err) {
                const msgEl = document.getElementById('usr-edit-msg');
                msgEl.textContent = '❌ Error de conexión';
                msgEl.style.color = '#c53030';
                msgEl.style.display = 'block';
                btn.textContent = '✓ Guardar Cambios';
                btn.disabled = false;
            }
        });
    }

    // ── Función para editar usuario (externa) ───
    async function editarUsuario(id, perfil, role) {
        try {
            const data = await apiPut(`/api/users/${id}/profile`, { ...perfil, role });
            if (!data.ok) return { ok: false, error: data.error };
            return { ok: true };
        } catch {
            return { ok: false, error: t('error_conn') };
        }
    }

    function _attachListeners() {
        // Buscar usuario
        document.getElementById('usr-search')?.addEventListener('input', (e) => {
            const q       = e.target.value.toLowerCase();
            const filtred = _usuarios.filter(u => u.username.toLowerCase().includes(q));
            _renderTabla(filtred);
        });

        // Recargar
        document.getElementById('usr-btn-refresh')?.addEventListener('click', async () => {
            const btn = document.getElementById('usr-btn-refresh');
            if (btn) btn.textContent = '⏳';
            await _loadAndRender();
            if (btn) btn.textContent = '🔄';
        });
    }

    // ========================================
    // MODAL DE CREAR USUARIO (TESTING)
    // ========================================
    async function abrirModalCrearUsuario() {
        document.getElementById('usr-test-modal')?.remove();
        
        const modal = document.createElement('div');
        modal.id = 'usr-test-modal';
        modal.innerHTML = `
            <div class="modal-overlay" onclick="cerrarModalCrearUsuarioTest()">
              <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="usr-modal-title" onclick="event.stopPropagation()">
                <div class="modal-head">
                  <div><h2 class="modal-title" id="usr-modal-title">Crear usuario</h2><p class="modal-sub">Alta de cuenta y firma electrónica</p></div>
                  <button type="button" class="modal-close" aria-label="Cerrar" onclick="cerrarModalCrearUsuarioTest()">×</button>
                </div>
                <form id="usr-form-modal" onsubmit="guardarUsuarioModal(event)">
                  <div class="modal-notice">Se asignará una contraseña temporal. El usuario deberá cambiarla en su primer inicio de sesión.</div>
                  <div class="modal-form modal-form-grid">
                    <p class="modal-section-title">Cuenta</p>
                    <div class="modal-field"><label for="usr-modal-username">Usuario *</label><input type="text" id="usr-modal-username" required placeholder="usuario123"></div>
                    <div class="modal-field"><label for="usr-modal-role">Rol *</label><select id="usr-modal-role">
                      <option value="user">Usuario</option>
                      <option value="admin">Administrador</option>
                      <option value="supervisor">Supervisor</option>
                      <option value="analista">Analista</option>
                      <option value="gerente">Gerente</option>
                      <option value="coordinador">Coordinador</option>
                      <option value="readonly">Solo lectura</option>
                    </select></div>
                    <div class="modal-field"><label for="usr-modal-empresa">Empresa *</label><input type="text" id="usr-modal-empresa" required placeholder="laboratorio-x"><span class="modal-hint">Clave corta (a-z, 0-9, guion). Será la base para separar datos por empresa.</span></div>
                    <p class="modal-section-title" style="margin-top:4px">Datos</p>
                    <div class="modal-field"><label for="usr-modal-nombre">Nombre</label><input type="text" id="usr-modal-nombre" placeholder="Juan"></div>
                    <div class="modal-field"><label for="usr-modal-apellido">Apellido</label><input type="text" id="usr-modal-apellido" placeholder="Pérez"></div>
                    <div class="modal-field"><label for="usr-modal-email">Email</label><input type="email" id="usr-modal-email" placeholder="juan@empresa.com"></div>
                    <div class="modal-field"><label for="usr-modal-telefono">Teléfono</label><input type="tel" id="usr-modal-telefono" placeholder="+1234567890"></div>
                    <p class="modal-section-title" style="margin-top:4px">Firma y cargo</p>
                    <div class="modal-field"><label for="usr-modal-cargo">Cargo</label><input type="text" id="usr-modal-cargo" placeholder="Director de Laboratorio"></div>
                    <div class="modal-field"><label for="usr-modal-signature">Firma</label><input type="text" id="usr-modal-signature" placeholder="Nombre completo como firma"><span class="modal-hint">Firma electrónica que aparecerá en los reportes</span></div>
                    <label class="modal-check"><input type="checkbox" id="usr-modal-auto-signature" checked onchange="document.getElementById('usr-modal-signaturecode-wrap').style.display=this.checked?'none':'block'"> Autogenerar código de firma</label>
                    <div id="usr-modal-signaturecode-wrap" class="modal-field-full" style="display:none">
                      <div class="modal-field"><label for="usr-modal-signaturecode">Código de firma</label><input type="text" id="usr-modal-signaturecode" placeholder="Ej: ABC-123"><span class="modal-hint">Código único para firmar reportes electrónicos</span></div>
                    </div>
                  </div>
                  <div class="modal-actions" style="margin-top:16px">
                    <button type="button" class="btn btn-secondary" onclick="cerrarModalCrearUsuarioTest()">Cancelar</button>
                    <button type="submit" class="btn btn-primary">Crear usuario</button>
                  </div>
                  <div id="usr-modal-msg" style="margin-top:10px;display:none"></div>
                </form>
              </div>
            </div>`;
        
        document.body.appendChild(modal);
        if (typeof a11yModal === 'function') a11yModal(modal);
    }
    
    window.cerrarModalCrearUsuarioTest = function() {
        document.getElementById('usr-test-modal')?.remove();
    };
    
    window.guardarUsuarioModal = async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('usr-modal-username').value.trim();
        const role = document.getElementById('usr-modal-role').value;
        const empresa = document.getElementById('usr-modal-empresa').value.trim();
        const nombre = document.getElementById('usr-modal-nombre').value.trim();
        const apellido = document.getElementById('usr-modal-apellido').value.trim();
        const email = document.getElementById('usr-modal-email').value.trim();
        const telefono = document.getElementById('usr-modal-telefono').value.trim();
        const cargo = document.getElementById('usr-modal-cargo').value.trim();
        const signature = document.getElementById('usr-modal-signature').value.trim();
        const autoSig = document.getElementById('usr-modal-auto-signature').checked;
        const signatureCode = autoSig ? '' : document.getElementById('usr-modal-signaturecode')?.value.trim() || '';
        
        if (!username) {
            const msg = document.getElementById('usr-modal-msg');
            msg.textContent = '❌ Usuario es requerido';
            msg.style.display = 'block';
            msg.style.color = '#c53030';
            return;
        }
        if (!empresa) {
            const msg = document.getElementById('usr-modal-msg');
            msg.textContent = '❌ Empresa es requerida (clave corta, ej. laboratorio-x)';
            msg.style.display = 'block';
            msg.style.color = '#c53030';
            return;
        }
        
        try {
            const result = await crearUsuario(username, role, { empresa, nombre, apellido, email, telefono, cargo, signature, signatureCode });
            
            const msg = document.getElementById('usr-modal-msg');
            if (result.ok) {
                var sigText = result.signatureCode ? ' | Código firma: <strong>' + escapeHtml(result.signatureCode) + '</strong>' : '';
                // FIX SEGURIDAD #1: Contraseña ya no se retorna del backend (generada aleatoriamente)
                msg.innerHTML = '✅ Usuario creado.<br><span style="font-size:0.75rem">🔐 Contraseña temporal generada por el servidor. El usuario debe cambiarla en el primer login.' + sigText + '</span>';
                msg.style.color = '#10b981';
                msg.style.background = '#f0fdf4';
                msg.style.padding = '12px';
                msg.style.borderRadius = '8px';
                msg.style.display = 'block';
                
                setTimeout(() => {
                    cerrarModalCrearUsuarioTest();
                    _loadAndRender();
                }, 1500);
            } else {
                msg.textContent = '❌ ' + (result.error || 'Error al crear');
                msg.style.color = '#c53030';
                msg.style.background = '#fff5f5';
                msg.style.padding = '12px';
                msg.style.borderRadius = '8px';
                msg.style.display = 'block';
            }
        } catch (err) {
            const msg = document.getElementById('usr-modal-msg');
            msg.textContent = '❌ Error de conexión';
            msg.style.color = '#c53030';
            msg.style.display = 'block';
        }
    };

    // ── Modal de activación 2FA ────────────────
    function _show2faSetupModal(userId, username) {
        document.getElementById('usr-2fa-modal')?.remove();

        const modal = document.createElement('div');
        modal.id = 'usr-2fa-modal';
        modal.innerHTML = `
            <div class="modal-overlay" id="usr-2fa-overlay">
              <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="usr-2fa-title" onclick="event.stopPropagation()">
                <div class="modal-head">
                  <div><h2 class="modal-title" id="usr-2fa-title">Activar 2FA</h2><p class="modal-sub">Usuario: <strong>${escapeHtml(username)}</strong></p></div>
                  <button type="button" class="modal-close" id="usr-2fa-close" aria-label="Cerrar">×</button>
                </div>
                <div id="usr-2fa-loading" style="padding:16px;text-align:center;color:var(--text-muted);font-size:12px;">Generando código QR…</div>
                <div id="usr-2fa-content" style="display:none;">
                  <div class="usr-2fa-modal-qr" id="usr-2fa-qr" style="text-align:center"></div>
                  <p style="font-size:11.5px;color:var(--text-muted);text-align:center;margin:8px 0;">O ingresa este secreto manualmente en tu app autenticadora:</p>
                  <div class="usr-2fa-modal-secret" id="usr-2fa-secret" style="font-family:var(--font-mono);font-size:12px;text-align:center;color:var(--text-primary);padding:8px;border:1px solid var(--border);border-radius:6px;background:var(--bg-primary);overflow-wrap:anywhere"></div>
                  <div class="modal-form" style="margin-top:14px">
                    <div class="modal-field"><label for="usr-2fa-totp">Código de verificación</label><input type="text" id="usr-2fa-totp" maxlength="6" placeholder="000000" inputmode="numeric" style="text-align:center;letter-spacing:6px;font-weight:500"></div>
                  </div>
                  <div id="usr-2fa-msg" style="margin-top:8px;display:none"></div>
                  <div class="modal-actions" style="margin-top:14px">
                    <button type="button" id="usr-2fa-cancel" class="btn btn-secondary">Cancelar</button>
                    <button type="button" id="usr-2fa-activate" class="btn btn-primary">Activar 2FA</button>
                  </div>
                </div>
              </div>
            </div>`;
        
        document.body.appendChild(modal);
        if (typeof a11yModal === 'function') a11yModal(modal);

        const close = () => document.getElementById('usr-2fa-modal')?.remove();
        document.getElementById('usr-2fa-close').addEventListener('click', close);
        document.getElementById('usr-2fa-cancel').addEventListener('click', close);
        document.getElementById('usr-2fa-overlay').addEventListener('click', close);

        // Cargar QR
        (async () => {
            try {
                const data = await apiPost(`/api/users/${userId}/2fa/setup`, {});
                if (!data.ok) throw new Error(data.error || 'Error al generar QR');
                document.getElementById('usr-2fa-loading').style.display = 'none';
                const content = document.getElementById('usr-2fa-content');
                content.style.display = 'block';
                document.getElementById('usr-2fa-qr').innerHTML = `<img src="${data.qr}" alt="QR 2FA">`;
                document.getElementById('usr-2fa-secret').textContent = data.secret;
            } catch (err) {
                document.getElementById('usr-2fa-loading').innerHTML =
                    `<div class="modal-err">${escapeHtml(err.message)}</div>`;
            }
        })();

        document.getElementById('usr-2fa-activate').addEventListener('click', async () => {
            const totp = document.getElementById('usr-2fa-totp').value.trim();
            if (!totp || totp.length !== 6) {
                const msg = document.getElementById('usr-2fa-msg');
                msg.textContent = 'Ingresa el código de 6 dígitos';
                msg.style.display = 'block';
                msg.style.color = 'var(--danger)';
                return;
            }
            const btn = document.getElementById('usr-2fa-activate');
            btn.disabled = true;
            btn.textContent = 'Verificando…';
            try {
                const result = await apiPost(`/api/users/${userId}/2fa/enable`, { token: totp });
                const msg = document.getElementById('usr-2fa-msg');
                if (result.ok) {
                    msg.textContent = '2FA activado correctamente';
                    msg.style.color = 'var(--ok)';
                    msg.style.background = 'var(--ok-bg)';
                    msg.style.border = '1px solid var(--ok-border)';
                    msg.style.padding = '8px';
                    msg.style.borderRadius = '6px';
                    msg.style.display = 'block';
                    setTimeout(() => { close(); _loadAndRender(); }, 1500);
                } else {
                    msg.textContent = (result.error || 'Error');
                    msg.style.color = 'var(--danger)';
                    msg.style.display = 'block';
                    btn.disabled = false;
                    btn.textContent = 'Activar 2FA';
                }
            } catch (err) {
                const msg = document.getElementById('usr-2fa-msg');
                msg.textContent = 'Error de conexión';
                msg.style.color = 'var(--danger)';
                msg.style.display = 'block';
                btn.disabled = false;
                btn.textContent = 'Activar 2FA';
            }
        });
    }

    // ── Confirmación para desactivar 2FA ────────
    function _show2faDisableConfirm(userId, username) {
        document.getElementById('usr-2fa-modal')?.remove();

        const modal = document.createElement('div');
        modal.id = 'usr-2fa-modal';
        modal.innerHTML = `
            <div class="modal-overlay" id="usr-2fa-overlay">
              <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="usr-2fa-title" onclick="event.stopPropagation()">
                <div class="modal-head">
                  <div><h2 class="modal-title" id="usr-2fa-title">Desactivar 2FA</h2><p class="modal-sub">Usuario: <strong>${escapeHtml(username)}</strong></p></div>
                  <button type="button" class="modal-close" id="usr-2fa-close" aria-label="Cerrar">×</button>
                </div>
                <p class="modal-hint" style="margin:0">¿Seguro que querés desactivar la autenticación de dos factores? El usuario podrá iniciar sesión solo con contraseña.</p>
                <div id="usr-2fa-msg" style="display:none"></div>
                <div class="modal-actions">
                  <button type="button" id="usr-2fa-cancel" class="btn btn-secondary">Cancelar</button>
                  <button type="button" id="usr-2fa-disable-btn" class="btn btn-danger">Desactivar</button>
                </div>
              </div>
            </div>`;
        
        document.body.appendChild(modal);
        if (typeof a11yModal === 'function') a11yModal(modal);

        const close = () => document.getElementById('usr-2fa-modal')?.remove();
        document.getElementById('usr-2fa-close').addEventListener('click', close);
        document.getElementById('usr-2fa-cancel').addEventListener('click', close);
        document.getElementById('usr-2fa-overlay').addEventListener('click', close);

        document.getElementById('usr-2fa-disable-btn').addEventListener('click', async () => {
            const btn = document.getElementById('usr-2fa-disable-btn');
            btn.disabled = true;
            btn.textContent = 'Desactivando…';
            try {
                const result = await apiPost(`/api/users/${userId}/2fa/disable`, {});
                const msg = document.getElementById('usr-2fa-msg');
                if (result.ok) {
                    msg.textContent = '2FA desactivado correctamente';
                    msg.style.color = 'var(--ok)';
                    msg.style.background = 'var(--ok-bg)';
                    msg.style.border = '1px solid var(--ok-border)';
                    msg.style.padding = '8px';
                    msg.style.borderRadius = '6px';
                    msg.style.display = 'block';
                    setTimeout(() => { close(); _loadAndRender(); }, 1500);
                } else {
                    msg.textContent = (result.error || 'Error');
                    msg.style.color = 'var(--danger)';
                    msg.style.display = 'block';
                    btn.disabled = false;
                    btn.textContent = 'Desactivar';
                }
            } catch (err) {
                const msg = document.getElementById('usr-2fa-msg');
                msg.textContent = 'Error de conexión';
                msg.style.color = 'var(--danger)';
                msg.style.display = 'block';
                btn.disabled = false;
                btn.textContent = 'Desactivar';
            }
        });
    }

    function _onRefresh() {
        _loadAndRender();
    }

return { init, buildView, abrirModalCrearUsuario, guardarUsuarioModal: window.guardarUsuarioModal, cerrarModalCrearUsuarioTest: window.cerrarModalCrearUsuarioTest, _onRefresh };
})();

// ========================================
// HELPER: Color de avatar basado en nombre
// ========================================
function _getAvatarColor(nombre) {
    if (!nombre) return 'linear-gradient(135deg, #3046ac, var(--accent))';
    const firstChar = nombre[0].toUpperCase();
    const colors = {
        'A': 'linear-gradient(135deg, #dc2626, var(--danger))',  // Rojo
        'B': 'linear-gradient(135deg, #ea580c, #f97316)', // Naranja
        'C': 'linear-gradient(135deg, #ca8a04, #eab308)', // Amarillo
        'D': 'linear-gradient(135deg, #16a34a, var(--ok))', // Verde
        'E': 'linear-gradient(135deg, #059669, #10b981)', // Verde esmeralda
        'F': 'linear-gradient(135deg, #0891b2, #06b6d4)', // Cyan
        'G': 'linear-gradient(135deg, #2563eb, #3b82f6)', // Azul
        'H': 'linear-gradient(135deg, #4338ca, var(--accent))', // Indigo
        'I': 'linear-gradient(135deg, #7c3aed, #8b5cf6)', // Violeta
        'J': 'linear-gradient(135deg, #db2777, #ec4899)', // Rosa
        'K': 'linear-gradient(135deg, #be185d, #db2777)', // Rosa oscuro
        'L': 'linear-gradient(135deg, #9333ea, #a855f7)', // Púrpura
        'M': 'linear-gradient(135deg, #dc2626, var(--danger))', // Rojo
        'N': 'linear-gradient(135deg, #ea580c, #f97316)', // Naranja
        'O': 'linear-gradient(135deg, #ca8a04, #eab308)', // Amarillo
        'P': 'linear-gradient(135deg, #16a34a, var(--ok))', // Verde
        'Q': 'linear-gradient(135deg, #0891b2, #06b6d4)', // Cyan
        'R': 'linear-gradient(135deg, #2563eb, #3b82f6)', // Azul
        'S': 'linear-gradient(135deg, #4338ca, var(--accent))', // Indigo
        'T': 'linear-gradient(135deg, #7c3aed, #8b5cf6)', // Violeta
        'U': 'linear-gradient(135deg, #059669, #10b981)', // Verde
        'V': 'linear-gradient(135deg, #be185d, #db2777)', // Rosa
        'W': 'linear-gradient(135deg, #9333ea, #a855f7)', // Púrpura
        'X': 'linear-gradient(135deg, #dc2626, var(--danger))', // Rojo
        'Y': 'linear-gradient(135deg, #ea580c, #f97316)', // Naranja
        'Z': 'linear-gradient(135deg, #9333ea, #a855f7)'  // Púrpura
    };
    return colors[firstChar] || 'linear-gradient(135deg, #3046ac, var(--accent))';
}

// Exponer funciones al window para que funcionen los onclick
window.abrirModalCrearUsuario = UsuariosManager.abrirModalCrearUsuario;
window.guardarUsuarioModal = UsuariosManager.guardarUsuarioModal;
window.cerrarModalCrearUsuarioTest = UsuariosManager.cerrarModalCrearUsuarioTest;

