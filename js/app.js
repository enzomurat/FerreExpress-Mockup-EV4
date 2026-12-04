/* ==========================================================================
   FerreExpress | Controlador Principal SPA, Enrutador RBAC, Modales y Toasts
   ========================================================================== */

window.FerreApp = (function () {
  const C = window.FerreCore;
  let activeModule = "dashboard";

  const MODULE_META = {
    dashboard: {
      section: "Operación",
      label: "Panel Operativo",
      title: "Panel Operativo",
      subtitle: "Indicadores en tiempo real de las 12 sucursales FerreExpress",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>`,
      render: () => window.FerreViews.renderDashboard()
    },
    pos: {
      section: "Ventas",
      label: "Ventas POS",
      title: "Terminal de Ventas POS",
      subtitle: "Validación de stock, IVA 19%, descuentos, Transbank y emisión DTE SII",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><rect x="2" y="4" width="20" height="16" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>`,
      render: () => window.FerreViews.renderPOS()
    },
    ecommerce: {
      section: "Tienda Online",
      label: "Compra Online",
      title: "Tienda Online FerreExpress",
      subtitle: "Catálogo omnicanal, carrito, retiro en 12 sucursales o despacho a domicilio",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>`,
      render: () => window.FerreViews.renderEcommerce()
    },
    stock_lookup: {
      section: "Inventario",
      label: "Stock 12 Sucursales",
      title: "Consulta de Stock entre Tiendas",
      subtitle: "Disponibilidad multitienda en tiempo real (modo solo consulta)",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>`,
      render: () => window.FerreViews.renderInventory(true)
    },
    inventory: {
      section: "Inventario y Abastecimiento",
      label: "Inventario 12 Sucursales",
      title: "Inventario Multitienda y Sincronización",
      subtitle: "Control de existencias, sincronización y alertas de bajo stock",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>`,
      render: () => window.FerreViews.renderInventory(false)
    },
    suppliers: {
      section: "Inventario y Abastecimiento",
      label: "Proveedores y Órdenes",
      title: "Proveedores y Órdenes de Abastecimiento",
      subtitle: "Gestión de proveedores ficticios y reposición de bodega por sucursal",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>`,
      render: (preselectCode) => window.FerreViews.renderSuppliers(preselectCode)
    },
    quotes: {
      section: "Gestión Comercial",
      label: "Cotizaciones",
      title: "Generación de Cotizaciones",
      subtitle: "Emisión de propuestas comerciales en pesos chilenos con IVA 19%",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>`,
      render: () => window.FerreViews.renderQuotes()
    },
    pricing: {
      section: "Gestión Comercial",
      label: "Precios y Promociones",
      title: "Gestión de Precios y Promociones",
      subtitle: "Tarifario maestro CLP y campañas promocionales omnicanal",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>`,
      render: () => window.FerreViews.renderPricing()
    },
    credit_b2b: {
      section: "Gestión Comercial",
      label: "Crédito y Fidelización B2B",
      title: "Crédito Constructor y Fidelización B2B",
      subtitle: "Validación de cupo disponible, abonos y canje de puntos constructores",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
      render: () => window.FerreViews.renderCreditB2B()
    },
    logistics: {
      section: "Logística y Despacho",
      label: "Retiros y Despachos",
      title: "Logística, Retiro en Tienda y Despacho",
      subtitle: "Administración de entregas en las 12 sucursales y flota a domicilio",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>`,
      render: () => window.FerreViews.renderLogistics()
    },
    qr_validation: {
      section: "Logística y Despacho",
      label: "Validación QR Patio",
      title: "Validación de Retiro de Materiales (QR)",
      subtitle: "Verificación de bultos y autorización digital de salida mediante código QR",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect><rect x="14" y="14" width="3" height="3"></rect><rect x="19" y="19" width="2" height="2"></rect></svg>`,
      render: (initialToken) => window.FerreViews.renderQrValidation(initialToken)
    },
    orders: {
      section: "Logística y Pedidos",
      label: "Mis Pedidos y QR",
      title: "Estado de Pedidos y Códigos QR",
      subtitle: "Seguimiento en línea de retiros en sucursal y despachos a domicilio",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>`,
      render: () => window.FerreViews.renderOrders()
    },
    users: {
      section: "Usuarios y Seguridad",
      label: "Usuarios y Roles",
      title: "Registro de Usuarios y Control de Acceso",
      subtitle: "Alta de cuentas con verificación estricta de autorización por rol",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
      render: () => window.FerreViews.renderUsers()
    },
    audit: {
      section: "Usuarios y Seguridad",
      label: "Auditoría y Matriz RBAC",
      title: "Auditoría Simulada y Matriz de Mínimo Privilegio",
      subtitle: "Trazabilidad de seguridad, herencia de personal y separación de funciones",
      icon: `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
      render: () => window.FerreViews.renderAudit()
    }
  };

  // ---- Modales y Toasts ----
  function openModal(html, onMount) {
    const root = document.getElementById("modal-root");
    const dialog = document.getElementById("modal-dialog");
    dialog.innerHTML = html;
    root.classList.remove("hidden");
    dialog.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closeModal);
    });
    if (typeof onMount === "function") onMount(dialog);
  }

  function closeModal() {
    document.getElementById("modal-root").classList.add("hidden");
    document.getElementById("modal-dialog").innerHTML = "";
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function mount(html, onBind) {
    const main = document.getElementById("main-content");
    const activeEl = document.activeElement;
    let focusSnap = null;
    if (activeEl && main.contains(activeEl) && activeEl.id) {
      focusSnap = {
        id: activeEl.id,
        start: typeof activeEl.selectionStart === "number" ? activeEl.selectionStart : null,
        end: typeof activeEl.selectionEnd === "number" ? activeEl.selectionEnd : null
      };
    }

    main.innerHTML = html;
    if (typeof onBind === "function") onBind(main);

    if (focusSnap) {
      const restored = main.querySelector(`#${CSS.escape(focusSnap.id)}`);
      if (restored) {
        restored.focus();
        if (focusSnap.start !== null && focusSnap.end !== null) {
          try { restored.setSelectionRange(focusSnap.start, focusSnap.end); } catch (e) {}
        }
      }
    }
  }

  // ---- Login Screen ----
  function renderDemoProfileButtons() {
    const grid = document.getElementById("demo-profiles-grid");
    const state = C.getState();
    const demoUsers = state.users.slice(0, 6);
    grid.innerHTML = demoUsers.map((u) => {
      const role = window.FerreData.ROLES[u.role];
      return `
        <button type="button" class="demo-profile-btn" data-demo-email="${C.escapeHtml(u.email)}" data-demo-pwd="${C.escapeHtml(u.passwordDemo)}">
          <strong>${C.escapeHtml(role.name)}</strong>
          <span>${C.escapeHtml(u.email)}</span>
        </button>
      `;
    }).join("");

    grid.querySelectorAll("[data-demo-email]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("login-email").value = btn.dataset.demoEmail;
        document.getElementById("login-password").value = btn.dataset.demoPwd;
        handleLoginSubmit();
      });
    });
  }

  function showLoginAlert(message, type = "danger") {
    const el = document.getElementById("login-alert");
    el.className = `alert alert-${type}`;
    el.textContent = message;
  }

  function handleLoginSubmit(e) {
    if (e) e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    const result = C.authenticate(email, password);
    if (!result.ok) {
      showLoginAlert(result.message, "danger");
      return;
    }
    document.getElementById("login-alert").classList.add("hidden");
    enterApp();
    showToast(`Bienvenido/a ${result.user.name} (${result.role.name}).`, "success");
  }

  // ---- App Shell ----
  function enterApp() {
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    renderChrome();
    navigate("dashboard");
  }

  function exitToLogin() {
    C.logout();
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("login-screen").classList.remove("hidden");
    document.getElementById("login-password").value = "";
    renderDemoProfileButtons();
  }

  function renderChrome() {
    const state = C.getState();
    const user = C.getCurrentUser();
    const role = C.getCurrentRole();
    if (!user || !role) return;

    // Role card en sidebar
    document.getElementById("sidebar-role-card").innerHTML = `
      <span class="role-label">Perfil Autorizado</span>
      <span class="role-name">${C.escapeHtml(role.name)}</span>
      <span class="role-inherit">${role.inherits ? `Hereda: ${C.escapeHtml(role.inherits)}` : "Portal de Cliente Externo"}</span>
    `;

    // Selector global de 12 sucursales
    const branchSelect = document.getElementById("global-branch-select");
    branchSelect.innerHTML = state.branches
      .map((b) => `<option value="${b.id}" ${b.id === state.activeBranchId ? "selected" : ""}>${C.escapeHtml(b.name)}</option>`)
      .join("");

    // User pill
    const initials = user.name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    document.getElementById("topbar-user-pill").innerHTML = `
      <div class="user-avatar">${C.escapeHtml(initials)}</div>
      <div class="user-pill-info">
        <span class="user-pill-name">${C.escapeHtml(user.name)}</span>
        <span class="user-pill-role">${C.escapeHtml(role.shortName)}</span>
      </div>
    `;

    renderSidebarNav();
  }

  function renderSidebarNav() {
    const role = C.getCurrentRole();
    const nav = document.getElementById("sidebar-nav");
    if (!role) return;

    let html = "";
    let lastSection = "";
    role.modules.forEach((modId) => {
      const meta = MODULE_META[modId];
      if (!meta) return;
      if (meta.section !== lastSection) {
        html += `<div class="nav-section-label">${C.escapeHtml(meta.section)}</div>`;
        lastSection = meta.section;
      }
      html += `
        <button type="button" class="nav-item ${activeModule === modId ? "active" : ""}" data-module="${modId}">
          ${meta.icon}
          <span>${C.escapeHtml(meta.label)}</span>
        </button>
      `;
    });

    nav.innerHTML = html;
    nav.querySelectorAll("[data-module]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeMobileSidebar();
        navigate(btn.dataset.module);
      });
    });
  }

  function navigate(moduleId, param) {
    if (!C.hasModuleAccess(moduleId)) {
      C.addAuditLog("Navegación", "Acceso denegado a módulo", `Intento de abrir módulo "${moduleId}" sin permiso.`, "Denegado");
      showToast("Acceso restringido por mínimo privilegio.", "danger");
      moduleId = "dashboard";
    }
    activeModule = moduleId;
    const meta = MODULE_META[moduleId] || MODULE_META.dashboard;
    document.getElementById("topbar-title").textContent = meta.title;
    document.getElementById("topbar-subtitle").textContent = meta.subtitle;
    renderSidebarNav();
    meta.render(param);
  }

  function openSwitchProfileModal() {
    const state = C.getState();
    const current = C.getCurrentUser();
    openModal(`
      <div class="modal-header">
        <h3>Cambiar Perfil de Demostración (Control de Acceso RBAC)</h3>
        <button type="button" class="btn-ghost-light" data-close-modal>&times;</button>
      </div>
      <div class="modal-body">
        <p class="text-sm text-secondary mb-2">
          Al cambiar de perfil se ejecuta el cierre de sesión actual y una nueva autenticación de credenciales para verificar el principio de mínimo privilegio en cada rol.
        </p>
        <div class="demo-profiles-grid">
          ${state.users.filter((u) => u.status === "Activo").map((u) => {
            const r = window.FerreData.ROLES[u.role];
            const activeTag = current && current.id === u.id ? " (Actual)" : "";
            return `
              <button type="button" class="demo-profile-btn" data-switch-email="${C.escapeHtml(u.email)}" data-switch-pwd="${C.escapeHtml(u.passwordDemo)}">
                <strong>${C.escapeHtml(r.name)}${activeTag}</strong>
                <span>${C.escapeHtml(u.name)} &middot; ${C.escapeHtml(u.email)}</span>
              </button>
            `;
          }).join("")}
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-close-modal>Cancelar</button>
      </div>
    `, (modalEl) => {
      modalEl.querySelectorAll("[data-switch-email]").forEach((btn) => {
        btn.addEventListener("click", () => {
          C.logout();
          const res = C.authenticate(btn.dataset.switchEmail, btn.dataset.switchPwd);
          closeModal();
          if (res.ok) {
            renderChrome();
            navigate("dashboard");
            showToast(`Perfil cambiado a ${res.role.name} (${res.user.name}).`, "success");
          }
        });
      });
    });
  }

  function openMobileSidebar() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-backdrop").classList.remove("hidden");
  }
  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.add("hidden");
  }

  function init() {
    // Eventos Login
    document.getElementById("login-form").addEventListener("submit", handleLoginSubmit);
    document.getElementById("toggle-password-btn").addEventListener("click", () => {
      const inp = document.getElementById("login-password");
      const btn = document.getElementById("toggle-password-btn");
      const show = inp.type === "password";
      inp.type = show ? "text" : "password";
      btn.textContent = show ? "Ocultar" : "Ver";
    });
    renderDemoProfileButtons();

    // Eventos Shell
    document.getElementById("open-sidebar-btn").addEventListener("click", openMobileSidebar);
    document.getElementById("close-sidebar-btn").addEventListener("click", closeMobileSidebar);
    document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);
    document.getElementById("modal-backdrop").addEventListener("click", closeModal);
    document.getElementById("sidebar-logout-btn").addEventListener("click", () => {
      exitToLogin();
      showToast("Sesión cerrada de forma segura.", "info");
    });
    document.getElementById("switch-profile-btn").addEventListener("click", openSwitchProfileModal);

    document.getElementById("global-branch-select").addEventListener("change", (e) => {
      const state = C.getState();
      state.activeBranchId = e.target.value;
      C.saveState();
      showToast(`Sucursal activa cambiada a ${C.getBranchName(state.activeBranchId)}.`, "info");
      navigate(activeModule);
    });

    document.getElementById("reset-demo-btn").addEventListener("click", () => {
      C.resetDemoState();
      window.FerreCarts.pos = [];
      window.FerreCarts.online = [];
      renderChrome();
      navigate(activeModule);
      showToast("Datos de demostración restaurados al estado inicial.", "success");
    });

    // Atajo ESC para cerrar modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });

    // Restaurar sesión si existía
    if (C.getCurrentUser()) {
      enterApp();
    }
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    navigate,
    mount,
    openModal,
    closeModal,
    showToast
  };
})();
