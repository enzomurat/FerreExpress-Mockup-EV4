/* ==========================================================================
   FerreExpress | Motor de Estado, Seguridad, RBAC, Validación y Auditoría
   Implementa: Autenticar credenciales, Verificar autorización según rol,
   principio de mínimo privilegio, sanitización de entradas y QR SVG.
   ========================================================================== */

window.FerreCore = (function () {
  const STORAGE_KEY = "ferreexpress_ev4_state_v1";
  const SESSION_KEY = "ferreexpress_ev4_session_v1";

  let state = null;
  state = loadState();
  let currentUser = loadSession();
  const failedAttempts = {}; // { email: { count, lockedUntil } }

  function normalizeLoadedState(parsed) {
    let changed = false;
    if (Array.isArray(parsed.orders)) {
      parsed.orders.forEach((o) => {
        // Corrección no destructiva de datos existentes: separar pedido de otra empresa
        if (
          o.id === "PED-2026-1003" &&
          o.clientName === "Constructora Andes Sur Ltda. (Ficticia)" &&
          o.clientEmail === "cliente.demo@ferreexpress.cl"
        ) {
          o.userId = "USR-EXT-002";
          o.clientName = "Ingeniería y Obras Valle Verde SpA (Ficticia)";
          o.clientEmail = "obras@valleverde.demo";
          o.clientRut = "77.309.812-4";
          changed = true;
        }

        // Asociar userId a pedidos existentes sin restablecer datos de prueba
        if (!o.userId && o.clientEmail && Array.isArray(parsed.users)) {
          const owner = parsed.users.find(
            (u) => u.email.toLowerCase() === String(o.clientEmail).toLowerCase()
          );
          if (owner) {
            o.userId = owner.id;
            changed = true;
          }
        }

        // Separar confirmación de despacho a domicilio de autorizaciones QR en patio
        if (o.deliveryType === "despacho" && o.qrValidated) {
          o.deliveredAt = o.deliveredAt || o.qrValidatedAt || nowIso();
          o.deliveredBy = o.deliveredBy || o.qrValidatedBy || null;
          o.qrValidated = false;
          o.qrValidatedAt = null;
          o.qrValidatedBy = null;
          changed = true;
        }
      });
    }
    return changed;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.products && parsed.branches && parsed.users) {
          const migrated = normalizeLoadedState(parsed);
          if (migrated) {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed)); } catch (e) {}
          }
          return parsed;
        }
      }
    } catch (err) {
      // Fallback limpio a estado inicial
    }
    const fresh = window.FerreData.createFreshState();
    saveState(fresh);
    return fresh;
  }

  function saveState(nextState) {
    if (nextState) state = nextState;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Ignorar si almacenamiento está restringido en navegador privado
    }
  }

  function loadSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const found = state.users.find((u) => u.id === parsed.id && u.status === "Activo");
        if (found) return found;
      }
    } catch (err) {
      // Sin sesión activa
    }
    return null;
  }

  function saveSession(user) {
    currentUser = user;
    try {
      if (user) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, role: user.role }));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch (err) {
      // Continuar en memoria
    }
  }

  function resetDemoState() {
    state = window.FerreData.createFreshState();
    saveState(state);
    if (currentUser) {
      const refreshed = state.users.find((u) => u.email === currentUser.email) || state.users[0];
      saveSession(refreshed);
    }
    addAuditLog("Sistema", "Restauración de datos demo", "Se restableció el catálogo, las 12 sucursales y los registros ficticios.", "Permitido");
    return state;
  }

  function getState() { return state; }
  function getCurrentUser() { return currentUser; }
  function getCurrentRole() {
    return currentUser ? window.FerreData.ROLES[currentUser.role] : null;
  }

  // ---- Sanitización y Validación ----
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function validateEmail(email) {
    const clean = String(email || "").trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
  }

  function validateRut(rut) {
    const clean = String(rut || "").trim().toUpperCase().replace(/\./g, "");
    return /^\d{7,8}-[\dK]$/.test(clean);
  }

  function validatePasswordStrength(password) {
    const pwd = String(password || "");
    const checks = {
      length: pwd.length >= 10,
      upper: /[A-Z]/.test(pwd),
      lower: /[a-z]/.test(pwd),
      number: /\d/.test(pwd),
      symbol: /[^A-Za-z0-9]/.test(pwd)
    };
    const valid = Object.values(checks).every(Boolean);
    return { valid, checks };
  }

  // ---- Formato Moneda CLP e IVA 19% ----
  function formatCLP(amount) {
    const n = Math.round(Number(amount) || 0);
    const sign = n < 0 ? "-" : "";
    const absStr = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${sign}$ ${absStr}`;
  }

  function calcChileanTotals(grossTotal) {
    const total = Math.max(0, Math.round(Number(grossTotal) || 0));
    const neto = Math.round(total / 1.19);
    const iva = total - neto;
    return { neto, iva, total };
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return "—";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString("es-CL", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  }

  function nowIso() {
    return new Date().toISOString();
  }

  // ---- Inventario 12 Sucursales ----
  function recalculateProductTotal(product) {
    product.totalStock = Object.values(product.branchStock).reduce((acc, v) => acc + Math.max(0, Number(v) || 0), 0);
    return product.totalStock;
  }

  function getBranchStock(productCode, branchId) {
    const p = state.products.find((item) => item.code === productCode);
    if (!p) return 0;
    return Math.max(0, Number(p.branchStock[branchId]) || 0);
  }

  function validateStockAvailability(items, branchId) {
    const errors = [];
    for (const item of items) {
      const available = getBranchStock(item.code, branchId);
      if (item.qty <= 0) {
        errors.push(`Cantidad inválida para ${item.name}.`);
      } else if (item.qty > available) {
        errors.push(`Stock insuficiente para ${item.name} en ${branchId}: solicitado ${item.qty}, disponible ${available}.`);
      }
    }
    return { ok: errors.length === 0, errors };
  }

  function deductBranchStock(items, branchId) {
    const check = validateStockAvailability(items, branchId);
    if (!check.ok) return check;
    for (const item of items) {
      const p = state.products.find((prod) => prod.code === item.code);
      if (p) {
        p.branchStock[branchId] = Math.max(0, (p.branchStock[branchId] || 0) - item.qty);
        recalculateProductTotal(p);
      }
    }
    saveState();
    return { ok: true, errors: [] };
  }

  function addBranchStock(productCode, branchId, qty) {
    const p = state.products.find((prod) => prod.code === productCode);
    if (!p || qty <= 0) return false;
    p.branchStock[branchId] = (p.branchStock[branchId] || 0) + Number(qty);
    recalculateProductTotal(p);
    saveState();
    return true;
  }

  function getBranchName(branchId) {
    const b = state.branches.find((br) => br.id === branchId);
    return b ? b.name : branchId;
  }

  // ---- Auditoría Simulada (sin almacenar contraseñas) ----
  function addAuditLog(module, action, detail, result = "Permitido", actorOverride = null, roleOverride = null) {
    const actorName = actorOverride || (currentUser ? currentUser.name : "Usuario no autenticado");
    const roleName = roleOverride || (currentUser ? window.FerreData.ROLES[currentUser.role].name : "Visitante");
    const entry = {
      id: `AUD-${state.counters.auditNum++}`,
      timestamp: nowIso(),
      actor: actorName,
      role: roleName,
      module,
      action,
      detail,
      result
    };
    state.auditLogs.unshift(entry);
    if (state.auditLogs.length > 200) state.auditLogs.pop();
    saveState();
    return entry;
  }

  // ---- Autenticación (Iniciar sesión <<include>> Autenticar credenciales) ----
  function authenticate(emailRaw, passwordRaw) {
    const email = String(emailRaw || "").trim().toLowerCase();
    const password = String(passwordRaw || "");

    if (!validateEmail(email)) {
      return { ok: false, message: "Ingresa un correo electrónico válido." };
    }
    if (!password) {
      return { ok: false, message: "Ingresa tu contraseña para autenticar." };
    }

    const now = Date.now();
    const tracker = failedAttempts[email] || { count: 0, lockedUntil: 0 };
    if (tracker.lockedUntil > now) {
      const secs = Math.ceil((tracker.lockedUntil - now) / 1000);
      addAuditLog("Seguridad", "Bloqueo temporal activo", `Acceso retenido para ${email} (${secs}s restantes).`, "Denegado", email, "No autenticado");
      return { ok: false, message: `Cuenta temporalmente bloqueada por seguridad. Reintenta en ${secs} segundos.` };
    }

    const user = state.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.passwordDemo !== password) {
      tracker.count += 1;
      if (tracker.count >= 3) {
        tracker.lockedUntil = now + 30000;
        tracker.count = 0;
        failedAttempts[email] = tracker;
        addAuditLog("Seguridad", "Bloqueo por intentos fallidos", `3 intentos fallidos detectados para ${email}. Bloqueo preventivo de 30s.`, "Denegado", email, "No autenticado");
        return { ok: false, message: "Credenciales inválidas. Se activó bloqueo preventivo por 30 segundos." };
      }
      failedAttempts[email] = tracker;
      addAuditLog("Seguridad", "Fallo de autenticación", `Credenciales inválidas para ${email} (intento ${tracker.count}/3).`, "Denegado", email, "No autenticado");
      return { ok: false, message: `Credenciales inválidas. Verifica correo y contraseña (intento ${tracker.count} de 3).` };
    }

    if (user.status !== "Activo") {
      addAuditLog("Seguridad", "Acceso denegado (cuenta suspendida)", `Intento de ingreso con cuenta suspendida: ${email}.`, "Denegado", user.name, window.FerreData.ROLES[user.role].name);
      return { ok: false, message: "Esta cuenta se encuentra suspendida por el Administrador." };
    }

    delete failedAttempts[email];
    state.activeBranchId = user.branchId || "SUC-01";
    saveSession(user);
    saveState();

    const roleObj = window.FerreData.ROLES[user.role];
    const inheritText = roleObj.inherits ? ` (hereda de ${roleObj.inherits})` : "";
    addAuditLog("Seguridad", "Inicio de sesión verificado", `Autenticación de credenciales aprobada para ${roleObj.name}${inheritText}.`, "Permitido");

    return { ok: true, user, role: roleObj };
  }

  function logout() {
    if (currentUser) {
      addAuditLog("Seguridad", "Cierre de sesión", `Sesión cerrada correctamente por ${currentUser.email}.`, "Permitido");
    }
    saveSession(null);
  }

  // ---- Autorización por Rol (Verificar autorización según rol) ----
  function hasPermission(permission) {
    const role = getCurrentRole();
    if (!role) return false;
    return role.permissions.includes(permission);
  }

  function hasModuleAccess(moduleId) {
    const role = getCurrentRole();
    if (!role) return false;
    return role.modules.includes(moduleId);
  }

  function verifyRoleAuthorization(permission, actionDescription, moduleName = "Seguridad") {
    const allowed = hasPermission(permission);
    if (!allowed) {
      addAuditLog(moduleName, "Autorización denegada", `Bloqueo por mínimo privilegio al intentar: ${actionDescription}.`, "Denegado");
      return {
        ok: false,
        message: "Acceso denegado: tu perfil no cuenta con autorización para esta operación."
      };
    }
    return { ok: true };
  }

  // ---- Validación de Cupo de Crédito Constructor ----
  function validateCreditLimit(rutOrId, amount) {
    const account = state.creditAccounts.find(
      (acc) => acc.id === rutOrId || acc.rut.toUpperCase() === String(rutOrId || "").trim().toUpperCase()
    );
    if (!account) {
      return { ok: false, message: "No existe cuenta de Crédito Constructor asociada al RUT ingresado." };
    }
    const available = Math.max(0, account.creditLimit - account.usedCredit);
    if (amount <= 0) {
      return { ok: false, account, available, message: "El monto a validar debe ser mayor a $ 0." };
    }
    if (amount > available) {
      return {
        ok: false,
        account,
        available,
        message: `Cupo insuficiente. Disponible: ${formatCLP(available)} | Requerido: ${formatCLP(amount)}.`
      };
    }
    return {
      ok: true,
      account,
      available,
      remainingAfter: available - amount,
      message: `Cupo aprobado. Disponible restante tras operación: ${formatCLP(available - amount)}.`
    };
  }

  // ---- Generador QR SVG Determinista ----
  function renderQrSvg(token, size = 152) {
    const cells = 21;
    const pad = 2;
    const totalCells = cells + pad * 2;
    const cellSize = size / totalCells;

    // Hash simple determinista a partir del token
    let seed = 2166136261;
    const text = String(token || "FERREEXPRESS");
    for (let i = 0; i < text.length; i++) {
      seed ^= text.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    function isFinder(r, c) {
      const inTL = r < 7 && c < 7;
      const inTR = r < 7 && c >= cells - 7;
      const inBL = r >= cells - 7 && c < 7;
      if (!inTL && !inTR && !inBL) return null;
      const lr = inBL ? r - (cells - 7) : r;
      const lc = inTR ? c - (cells - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    }

    let rects = `<rect width="${size}" height="${size}" fill="#FFFFFF" rx="6"/>`;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const finder = isFinder(r, c);
        let dark = false;
        if (finder !== null) {
          dark = finder;
        } else if (r === 6 || c === 6) {
          dark = (r + c) % 2 === 0;
        } else {
          seed ^= (r * 31 + c * 17 + 13);
          seed = Math.imul(seed, 16777619);
          dark = ((seed >>> 0) % 100) < 48;
        }
        if (dark) {
          const x = ((c + pad) * cellSize).toFixed(2);
          const y = ((r + pad) * cellSize).toFixed(2);
          const s = (cellSize + 0.15).toFixed(2);
          rects += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#0B1F3A"/>`;
        }
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Código QR ${escapeHtml(token)}">${rects}</svg>`;
  }

  // ---- Privacidad de Pedidos y Métricas Logísticas ----
  function isOrderOwnedByUser(order, user) {
    if (!order || !user) return false;
    if (order.userId) {
      return order.userId === user.id;
    }
    return String(order.clientEmail || "").trim().toLowerCase() === String(user.email || "").trim().toLowerCase();
  }

  function getOrdersForUser(user) {
    if (!user) return [];
    return state.orders.filter((o) => isOrderOwnedByUser(o, user));
  }

  function getQrAuthorizedOrders() {
    return state.orders.filter((o) => o.deliveryType === "retiro" && o.qrValidated === true);
  }

  function getDeliveredHomeOrders() {
    return state.orders.filter((o) => o.deliveryType === "despacho" && o.status === "Entregado");
  }

  return {
    getState,
    saveState,
    resetDemoState,
    getCurrentUser,
    getCurrentRole,
    escapeHtml,
    validateEmail,
    validateRut,
    validatePasswordStrength,
    formatCLP,
    calcChileanTotals,
    formatDateTime,
    nowIso,
    recalculateProductTotal,
    getBranchStock,
    validateStockAvailability,
    deductBranchStock,
    addBranchStock,
    getBranchName,
    addAuditLog,
    authenticate,
    logout,
    hasPermission,
    hasModuleAccess,
    verifyRoleAuthorization,
    validateCreditLimit,
    renderQrSvg,
    isOrderOwnedByUser,
    getOrdersForUser,
    getQrAuthorizedOrders,
    getDeliveredHomeOrders
  };
})();
