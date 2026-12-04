/* ==========================================================================
   FerreExpress | Módulo de Usuarios, Control de Acceso RBAC y Auditoría
   - Registrar nuevos usuarios <<include>> Verificar autorización según rol
   - Principio de mínimo privilegio y separación de responsabilidades
   - Herencia / Generalización UML: Personal de FerreExpress
   - Auditoría simulada filtrable
   ========================================================================== */

window.FerreViews = window.FerreViews || {};

/* ==========================================================================
   1. GESTIÓN Y REGISTRO DE USUARIOS (ADMINISTRADOR)
   ========================================================================== */
window.FerreViews.renderUsers = function () {
  const C = window.FerreCore;
  // <<include>> Verificar autorización según rol
  const auth = C.verifyRoleAuthorization("REGISTER_USERS", "Registrar y administrar usuarios", "Usuarios y Seguridad");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();

  function render() {
    const rolesList = Object.values(window.FerreData.ROLES);

    const html = `
      <div class="flow-trace-strip">
        <span class="flow-chip active-ok">Autorización verificada: Rol Administrador habilitado para registro de cuentas</span>
        <span class="flow-chip">Validación de formato, política de contraseñas y registro en auditoría</span>
      </div>

      <div class="grid-asymmetric-rev mb-3">
        <!-- Formulario Registrar Nuevo Usuario -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Registrar Nuevo Usuario</h2>
              <p class="card-subtitle">Crea cuentas ficticias asignando perfil de mínimo privilegio</p>
            </div>
            <span class="badge badge-navy">RBAC Activo</span>
          </div>

          <form id="register-user-form" novalidate>
            <div class="form-group">
              <label for="u-name">Nombre completo</label>
              <input type="text" id="u-name" placeholder="Ej: Francisca Reyes Castro" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="u-email">Correo electrónico</label>
                <input type="email" id="u-email" placeholder="nombre@ferreexpress.cl" required>
              </div>
              <div class="form-group">
                <label for="u-rut">RUT (ficticio)</label>
                <input type="text" id="u-rut" placeholder="19.555.444-3" required>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="u-role">Rol / Perfil asignado</label>
                <select id="u-role" required>
                  ${rolesList.map((r) => `<option value="${r.id}">${C.escapeHtml(r.name)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label for="u-branch">Sucursal asignada</label>
                <select id="u-branch" required>
                  ${state.branches.map((b) => `<option value="${b.id}">${C.escapeHtml(b.name)}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="u-password">Contraseña inicial (mín. 10 caracteres, mayúscula, minúscula, número y símbolo)</label>
              <div style="display:flex;gap:8px;">
                <input type="text" id="u-password" placeholder="Ej: Ferre#2026!Demo" required>
                <button type="button" id="u-gen-pwd" class="btn btn-secondary btn-sm">Generar</button>
              </div>
            </div>
            <div id="u-form-feedback" class="alert hidden"></div>
            <button type="submit" class="btn btn-primary btn-block">Verificar Autorización y Registrar Usuario</button>
          </form>
        </section>

        <!-- Directorio de Usuarios -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Directorio de Cuentas Ficticias</h2>
              <p class="card-subtitle">Control de estado y sucursal asignada (sin exponer contraseñas en auditoría)</p>
            </div>
            <span class="badge badge-orange">${state.users.length} usuarios</span>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Rol y Herencia</th>
                  <th>Sucursal</th>
                  <th class="text-center">Estado</th>
                  <th class="text-center">Acción</th>
                </tr>
              </thead>
              <tbody>
                ${state.users.map((u) => {
                  const roleInfo = window.FerreData.ROLES[u.role];
                  const isCurrent = u.id === C.getCurrentUser().id;
                  return `
                    <tr>
                      <td>
                        <div class="fw-700">${C.escapeHtml(u.name)}</div>
                        <div class="text-xs text-muted">${C.escapeHtml(u.email)}</div>
                      </td>
                      <td>
                        <span class="badge badge-navy">${C.escapeHtml(roleInfo.name)}</span>
                        ${roleInfo.inherits ? `<div class="text-xs text-muted mt-1">Hereda: ${C.escapeHtml(roleInfo.inherits)}</div>` : `<div class="text-xs text-muted mt-1">Actor externo</div>`}
                      </td>
                      <td class="mono text-xs">${C.escapeHtml(u.branchId)}</td>
                      <td class="text-center">
                        <span class="badge ${u.status === "Activo" ? "badge-success" : "badge-danger"}">${C.escapeHtml(u.status)}</span>
                      </td>
                      <td class="text-center">
                        ${isCurrent
                          ? `<span class="text-xs text-muted">Sesión actual</span>`
                          : `<button type="button" class="btn btn-secondary btn-xs" data-toggle-user="${u.id}">${u.status === "Activo" ? "Suspender" : "Reactivar"}</button>`
                        }
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#u-gen-pwd").addEventListener("click", () => {
        const charsU = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        const charsL = "abcdefghijkmnopqrstuvwxyz";
        const charsN = "23456789";
        const charsS = "#@$%&*!";
        const pick = (s) => s[Math.floor(Math.random() * s.length)];
        const pwd = [
          pick(charsU), pick(charsU), pick(charsL), pick(charsL), pick(charsL),
          pick(charsN), pick(charsN), pick(charsS), pick(charsU), pick(charsL),
          pick(charsN), pick(charsS)
        ].join("");
        root.querySelector("#u-password").value = pwd;
      });

      root.querySelector("#register-user-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const fb = root.querySelector("#u-form-feedback");
        // <<include>> Verificar autorización según rol
        const checkAuth = C.verifyRoleAuthorization("REGISTER_USERS", "Registrar nuevo usuario", "Usuarios y Seguridad");
        if (!checkAuth.ok) {
          fb.className = "alert alert-danger";
          fb.textContent = checkAuth.message;
          return;
        }

        const name = root.querySelector("#u-name").value.trim();
        const email = root.querySelector("#u-email").value.trim().toLowerCase();
        const rut = root.querySelector("#u-rut").value.trim().toUpperCase();
        const role = root.querySelector("#u-role").value;
        const branchId = root.querySelector("#u-branch").value;
        const password = root.querySelector("#u-password").value;

        if (name.length < 3) {
          fb.className = "alert alert-danger";
          fb.textContent = "El nombre completo debe tener al menos 3 caracteres.";
          return;
        }
        if (!C.validateEmail(email)) {
          fb.className = "alert alert-danger";
          fb.textContent = "Formato de correo electrónico inválido.";
          return;
        }
        if (state.users.some((u) => u.email.toLowerCase() === email)) {
          fb.className = "alert alert-danger";
          fb.textContent = "Ya existe una cuenta registrada con ese correo electrónico.";
          return;
        }
        if (!C.validateRut(rut)) {
          fb.className = "alert alert-danger";
          fb.textContent = "Formato de RUT inválido. Utiliza formato 12.345.678-9 o 12345678-K.";
          return;
        }
        const pwdCheck = C.validatePasswordStrength(password);
        if (!pwdCheck.valid) {
          fb.className = "alert alert-danger";
          fb.textContent = "La contraseña debe tener al menos 10 caracteres, incluir mayúscula, minúscula, número y símbolo.";
          return;
        }

        const id = `USR-${String(state.counters.userNum++).padStart(3, "0")}`;
        state.users.push({
          id,
          name,
          email,
          passwordDemo: password,
          role,
          branchId,
          company: role === "cliente" ? "Cliente Registrado Demo" : `FerreExpress ${branchId}`,
          rut,
          status: "Activo",
          createdAt: C.nowIso()
        });
        C.saveState();
        C.addAuditLog(
          "Usuarios y Seguridad",
          `Usuario ${id} registrado`,
          `Cuenta ${email} creada con rol ${window.FerreData.ROLES[role].name} en ${branchId}. Autorización de rol verificada.`,
          "Permitido"
        );
        window.FerreApp.showToast(`Usuario ${name} registrado exitosamente. Ya puede iniciar sesión.`, "success");
        render();
      });

      root.querySelectorAll("[data-toggle-user]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const u = state.users.find((item) => item.id === btn.dataset.toggleUser);
          if (u) {
            u.status = u.status === "Activo" ? "Suspendido" : "Activo";
            C.saveState();
            C.addAuditLog("Usuarios y Seguridad", `Estado de cuenta actualizado`, `${u.email} cambiado a ${u.status}.`, "Permitido");
            window.FerreApp.showToast(`Cuenta ${u.email} marcada como ${u.status}.`, "info");
            render();
          }
        });
      });
    });
  }

  render();
};

/* ==========================================================================
   2. AUDITORÍA SIMULADA Y MATRIZ DE MÍNIMO PRIVILEGIO
   ========================================================================== */
window.FerreViews.renderAudit = function () {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("VIEW_AUDIT_LOGS", "Consultar auditoría de seguridad y matriz RBAC", "Seguridad");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();
  let filterResult = "TODOS";
  let searchQuery = "";

  const matrixRows = [
    { label: "Iniciar sesión (incluye Autenticar credenciales)", perm: "AUTH_LOGIN" },
    { label: "Comprar productos online (incluye Stock y Transbank)", perm: "ONLINE_BUY" },
    { label: "Gestionar ventas en POS (incluye Stock y DTE SII)", perm: "POS_SELL" },
    { label: "Generar cotizaciones", perm: "CREATE_QUOTE" },
    { label: "Consultar stock entre las 12 sucursales", perm: "VIEW_MULTIBRANCH_STOCK" },
    { label: "Sincronizar inventario y detectar bajo stock", perm: "SYNC_INVENTORY" },
    { label: "Gestionar proveedores y órdenes de abastecimiento", perm: "MANAGE_SUPPLY_ORDERS" },
    { label: "Gestionar precios y promociones", perm: "MANAGE_PRICING_PROMOS" },
    { label: "Gestionar crédito constructor y fidelización B2B", perm: "MANAGE_B2B_LOYALTY" },
    { label: "Gestionar retiro en tienda y despacho a domicilio", perm: "MANAGE_PICKUP" },
    { label: "Validar retiro de materiales (incluye Autorizar QR)", perm: "AUTHORIZE_QR_DELIVERY" },
    { label: "Registrar nuevos usuarios (incluye Verificar rol)", perm: "REGISTER_USERS" }
  ];

  function render() {
    const rolesArr = Object.values(window.FerreData.ROLES);
    const logs = state.auditLogs.filter((l) => {
      const matchRes = filterResult === "TODOS" || l.result === filterResult;
      const q = searchQuery.trim().toLowerCase();
      const matchQ = !q || l.actor.toLowerCase().includes(q) || l.action.toLowerCase().includes(q) || l.detail.toLowerCase().includes(q) || l.module.toLowerCase().includes(q);
      return matchRes && matchQ;
    });

    const html = `
      <!-- Matriz RBAC y Herencia -->
      <section class="card mb-3">
        <div class="card-header">
          <div>
            <h2 class="card-title">Matriz de Control de Acceso (Mínimo Privilegio y Separación de Responsabilidades)</h2>
            <p class="card-subtitle">Los 5 perfiles internos heredan la autenticación base de <strong>Personal de FerreExpress</strong></p>
          </div>
          <span class="badge badge-navy">6 Actores del Sistema</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Operación / Caso de Uso</th>
                ${rolesArr.map((r) => `<th class="text-center">${C.escapeHtml(r.shortName)}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${matrixRows.map((row) => `
                <tr>
                  <td class="fw-600">${C.escapeHtml(row.label)}</td>
                  ${rolesArr.map((r) => {
                    const has = r.permissions.includes(row.perm);
                    return `<td class="${has ? "matrix-cell-yes" : "matrix-cell-no"}">${has ? "SI" : "—"}</td>`;
                  }).join("")}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Bitácora de Auditoría Simulada -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Bitácora de Auditoría de Seguridad (Simulada)</h2>
            <p class="card-subtitle">Trazabilidad inmutable de accesos, operaciones críticas y bloqueos por mínimo privilegio</p>
          </div>
          <button type="button" id="audit-export-btn" class="btn btn-secondary btn-sm">Exportar CSV</button>
        </div>

        <div class="toolbar">
          <input type="search" id="audit-search" class="toolbar-grow" placeholder="Filtrar por usuario, acción, módulo o detalle..." value="${C.escapeHtml(searchQuery)}">
          <select id="audit-result-filter" style="width:auto;min-width:170px;">
            <option value="TODOS" ${filterResult === "TODOS" ? "selected" : ""}>Todos los eventos</option>
            <option value="Permitido" ${filterResult === "Permitido" ? "selected" : ""}>Solo Permitidos</option>
            <option value="Denegado" ${filterResult === "Denegado" ? "selected" : ""}>Solo Denegados</option>
          </select>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha y Hora</th>
                <th>Actor</th>
                <th>Rol</th>
                <th>Módulo</th>
                <th>Evento y Detalle</th>
                <th class="text-center">Resultado</th>
              </tr>
            </thead>
            <tbody>
              ${logs.map((l) => `
                <tr>
                  <td class="mono text-xs">${C.escapeHtml(l.id)}</td>
                  <td class="text-xs mono">${C.formatDateTime(l.timestamp)}</td>
                  <td class="fw-600">${C.escapeHtml(l.actor)}</td>
                  <td class="text-xs">${C.escapeHtml(l.role)}</td>
                  <td><span class="badge badge-navy">${C.escapeHtml(l.module)}</span></td>
                  <td>
                    <div class="fw-600 text-xs">${C.escapeHtml(l.action)}</div>
                    <div class="text-xs text-muted">${C.escapeHtml(l.detail)}</div>
                  </td>
                  <td class="text-center"><span class="badge ${l.result === "Permitido" ? "badge-success" : "badge-danger"}">${C.escapeHtml(l.result)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#audit-search").addEventListener("input", (e) => { searchQuery = e.target.value; render(); });
      root.querySelector("#audit-result-filter").addEventListener("change", (e) => { filterResult = e.target.value; render(); });

      root.querySelector("#audit-export-btn").addEventListener("click", () => {
        const header = "ID,Fecha,Actor,Rol,Modulo,Accion,Detalle,Resultado";
        const rows = logs.map((l) => [l.id, l.timestamp, l.actor, l.role, l.module, l.action, l.detail, l.result]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
        const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "ferreexpress_auditoria_simulada.csv";
        a.click();
        URL.revokeObjectURL(url);
        window.FerreApp.showToast("Bitácora exportada en formato CSV.", "success");
      });
    });
  }

  render();
};
