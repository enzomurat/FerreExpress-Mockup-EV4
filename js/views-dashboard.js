/* ==========================================================================
   FerreExpress | Vista Panel Operativo (Adaptado por Perfil y Mínimo Privilegio)
   ========================================================================== */

window.FerreViews = window.FerreViews || {};

window.FerreViews.renderDashboard = function () {
  const C = window.FerreCore;
  const state = C.getState();
  const user = C.getCurrentUser();
  const role = C.getCurrentRole();
  const activeBranch = state.activeBranchId;

  const totalSalesAmount = state.sales.reduce((s, x) => s + x.total, 0);
  const totalOnlineAmount = state.orders.reduce((s, x) => s + x.total, 0);
  const lowStockProducts = state.products.filter((p) => p.totalStock <= p.minStock);
  const pendingPickups = state.orders.filter((o) => o.deliveryType === "retiro" && o.status !== "Entregado");
  const pendingDeliveries = state.orders.filter((o) => o.deliveryType === "despacho" && o.status !== "Entregado");
  const qrAuthorizedCount = C.getQrAuthorizedOrders().length;
  const deliveredHomeCount = C.getDeliveredHomeOrders().length;
  const myOrders = C.getOrdersForUser(user);
  const myCredit = state.creditAccounts.find((c) => c.contactEmail === user.email || c.rut === user.rut) || state.creditAccounts[0];

  // Stock total por sucursal (12 sucursales)
  const branchTotals = state.branches.map((b) => {
    const qty = state.products.reduce((acc, p) => acc + (p.branchStock[b.id] || 0), 0);
    return { id: b.id, name: b.name.replace(/^Sucursal \d+ - /, ""), fullName: b.name, qty };
  });
  const maxBranchQty = Math.max(1, ...branchTotals.map((b) => b.qty));

  // KPIs adaptados al rol
  let kpis = [];
  if (role.id === "cliente") {
    const availCredit = myCredit ? Math.max(0, myCredit.creditLimit - myCredit.usedCredit) : 0;
    kpis = [
      { label: "Mis Pedidos Activos", value: myOrders.length, meta: "Retiro en tienda y despacho", accent: "accent-orange" },
      { label: "Cupo Crédito Disponible", value: C.formatCLP(availCredit), meta: myCredit ? myCredit.tier : "Sin línea", accent: "accent-success" },
      { label: "Puntos Fidelización B2B", value: myCredit ? `${myCredit.points.toLocaleString("es-CL")} pts` : "0 pts", meta: "Canjeables en cotizaciones", accent: "" },
      { label: "Sucursales Disponibles", value: "12 tiendas", meta: "Retiro rápido con código QR", accent: "accent-warning" }
    ];
  } else if (role.id === "cajero") {
    kpis = [
      { label: "Ventas POS Registradas", value: state.sales.length, meta: `Sucursal activa: ${activeBranch}`, accent: "accent-orange" },
      { label: "Recaudación POS Total", value: C.formatCLP(totalSalesAmount), meta: "IVA 19% desglosado en DTE", accent: "accent-success" },
      { label: "Documentos Emitidos SII", value: state.sales.length, meta: "Boletas 39 y Facturas 33", accent: "" },
      { label: "Promociones Vigentes", value: state.promotions.filter((p) => p.active).length, meta: "Aplicables como descuento POS", accent: "accent-warning" }
    ];
  } else if (role.id === "vendedor") {
    kpis = [
      { label: "Cotizaciones Emitidas", value: state.quotes.length, meta: "Vigencia comercial 15 días", accent: "accent-orange" },
      { label: "Ventas POS Asistidas", value: C.formatCLP(totalSalesAmount), meta: `${state.sales.length} operaciones`, accent: "accent-success" },
      { label: "Stock Red 12 Sucursales", value: `${state.products.reduce((a, p) => a + p.totalStock, 0)} uds`, meta: "Consulta multitienda activa", accent: "" },
      { label: "Cuentas B2B Activas", value: state.creditAccounts.length, meta: "Crédito constructor y puntos", accent: "accent-warning" }
    ];
  } else if (role.id === "abastecimiento") {
    kpis = [
      { label: "Unidades en 12 Sucursales", value: state.products.reduce((a, p) => a + p.totalStock, 0).toLocaleString("es-CL"), meta: `Últ. sync: ${C.formatDateTime(state.lastSyncAt)}`, accent: "" },
      { label: "Productos Bajo Stock", value: lowStockProducts.length, meta: "Requieren reposición inmediata", accent: "accent-danger" },
      { label: "Proveedores Activos", value: state.suppliers.filter((s) => s.status === "Activo").length, meta: "Catálogo verificado", accent: "accent-success" },
      { label: "Órdenes Abastecimiento", value: state.supplyOrders.length, meta: `${state.supplyOrders.filter((o) => o.status !== "Recibida").length} en curso`, accent: "accent-orange" }
    ];
  } else if (role.id === "despacho") {
    kpis = [
      { label: "Retiros Pendientes", value: pendingPickups.length, meta: "Validación obligatoria por QR", accent: "accent-orange" },
      { label: "Despachos a Domicilio", value: pendingDeliveries.length, meta: `Pendientes · ${deliveredHomeCount} entregados a domicilio`, accent: "accent-warning" },
      { label: "Entregas Validadas QR", value: qrAuthorizedCount, meta: "Solo retiros autorizados con QR en patio", accent: "accent-success" },
      { label: "Total Pedidos Logísticos", value: state.orders.length, meta: "Cobertura 12 sucursales", accent: "" }
    ];
  } else {
    kpis = [
      { label: "Facturación Omnicanal", value: C.formatCLP(totalSalesAmount + totalOnlineAmount), meta: "POS + Compra Online (CLP)", accent: "accent-orange" },
      { label: "Usuarios Registrados", value: state.users.length, meta: `${state.users.filter((u) => u.status === "Activo").length} cuentas activas`, accent: "accent-success" },
      { label: "Promociones Activas", value: state.promotions.filter((p) => p.active).length, meta: "Impacto en vivo POS y Web", accent: "" },
      { label: "Eventos de Auditoría", value: state.auditLogs.length, meta: `${state.auditLogs.filter((l) => l.result === "Denegado").length} bloqueos preventivos`, accent: "accent-danger" }
    ];
  }

  const quickActionsMap = {
    ecommerce: { label: "Ir a Compra Online", desc: "Explorar catálogo, carrito y retiro o despacho" },
    pos: { label: "Abrir Terminal POS", desc: "Registrar venta, pago y emitir DTE simulado" },
    quotes: { label: "Generar Cotización", desc: "Armar propuesta formal con IVA 19%" },
    credit_b2b: { label: "Crédito y Fidelización B2B", desc: "Validar cupo constructor y canjear puntos" },
    orders: { label: "Seguimiento de Pedidos", desc: "Ver estado logístico y código QR de retiro" },
    stock_lookup: { label: "Stock entre 12 Sucursales", desc: "Consultar existencias por tienda en tiempo real" },
    inventory: { label: "Inventario y Sincronización", desc: "Sincronizar 12 sucursales y revisar bajo stock" },
    suppliers: { label: "Proveedores y Órdenes", desc: "Emitir y recibir órdenes de abastecimiento" },
    logistics: { label: "Gestión Retiros y Despachos", desc: "Administrar estados y rutas de entrega" },
    qr_validation: { label: "Validar Retiro con QR", desc: "Escanear token QR y autorizar salida de materiales" },
    pricing: { label: "Precios y Promociones", desc: "Actualizar tarifas CLP y cupones vigentes" },
    users: { label: "Usuarios y Autorización", desc: "Registrar cuentas con verificación de rol" },
    audit: { label: "Auditoría y Matriz RBAC", desc: "Revisar bitácora y principio de mínimo privilegio" }
  };

  const quickActionButtons = role.modules
    .filter((m) => m !== "dashboard" && quickActionsMap[m])
    .map((m) => `
      <button type="button" class="demo-profile-btn" data-nav-target="${m}">
        <strong>${C.escapeHtml(quickActionsMap[m].label)}</strong>
        <span>${C.escapeHtml(quickActionsMap[m].desc)}</span>
      </button>
    `).join("");

  const html = `
    <div class="alert alert-info mb-3" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
      <div>
        <strong>Sesión activa:</strong> ${C.escapeHtml(user.name)} &mdash;
        <span class="badge badge-navy">${C.escapeHtml(role.name)}</span>
        ${role.inherits ? `<span class="badge badge-orange">Hereda de: ${C.escapeHtml(role.inherits)}</span>` : `<span class="badge badge-info">Actor Externo Comercial</span>`}
        <div class="text-xs mt-1">Principio de mínimo privilegio aplicado: solo visualizas los ${role.modules.length} módulos y ${role.permissions.length} permisos asignados a tu responsabilidad.</div>
      </div>
      <span class="badge badge-success">Sucursal activa: ${C.escapeHtml(activeBranch)}</span>
    </div>

    <div class="kpi-grid">
      ${kpis.map((k) => `
        <div class="kpi-card ${k.accent}">
          <div class="kpi-label">${C.escapeHtml(k.label)}</div>
          <div class="kpi-value">${C.escapeHtml(String(k.value))}</div>
          <div class="kpi-meta">${C.escapeHtml(k.meta)}</div>
        </div>
      `).join("")}
    </div>

    <div class="grid-asymmetric mb-3">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Distribución de Inventario en las 12 Sucursales</h2>
            <p class="card-subtitle">Existencias consolidadas en tiempo real (unidades disponibles por tienda)</p>
          </div>
          <span class="badge badge-navy">Red Nacional 12 Tiendas</span>
        </div>
        <div class="bar-chart">
          ${branchTotals.map((b) => {
            const pct = Math.round((b.qty / maxBranchQty) * 100);
            return `
              <div class="bar-row">
                <span class="fw-600" title="${C.escapeHtml(b.fullName)}">${C.escapeHtml(b.id)} &middot; ${C.escapeHtml(b.name)}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
                <span class="text-right mono fw-700 ${b.qty === 0 ? "text-danger" : ""}">${b.qty} uds</span>
              </div>
            `;
          }).join("")}
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Accesos Autorizados para tu Perfil</h2>
            <p class="card-subtitle">Navegación directa a tus módulos operativos</p>
          </div>
        </div>
        <div class="demo-profiles-grid" style="grid-template-columns:1fr;">
          ${quickActionButtons}
        </div>

        <div class="mt-3" style="padding-top:14px;border-top:1px solid var(--border);">
          <div class="fw-700 text-sm mb-1" style="color:var(--navy-900);">Estado de Servicios Integrados (Simulados)</div>
          <div class="flow-trace-strip">
            <span class="flow-chip active-ok">Transbank Webpay: En línea</span>
            <span class="flow-chip active-ok">SII DTE Chile: En línea</span>
            <span class="flow-chip active-ok">Motor QR Patio: Activo</span>
          </div>
        </div>
      </section>
    </div>

    <div class="grid-2">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${role.id === "cliente" ? "Mis Últimos Pedidos" : "Últimas Operaciones Comerciales"}</h2>
            <p class="card-subtitle">${role.id === "cliente" ? "Historial privado de tus compras online recientes" : "Ventas POS (DTE) y pedidos omnicanal recientes"}</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Documento / Pedido</th>
                <th>Canal</th>
                <th>Sucursal</th>
                <th class="text-right">Total CLP</th>
              </tr>
            </thead>
            <tbody>
              ${role.id === "cliente" ? (
                myOrders.length ? myOrders.slice(0, 5).map((o) => `
                  <tr>
                    <td class="mono fw-600">${C.escapeHtml(o.id)}</td>
                    <td><span class="badge badge-orange">${o.deliveryType === "retiro" ? "Retiro Tienda" : "Despacho"}</span></td>
                    <td>${C.escapeHtml(o.branchId)}</td>
                    <td class="text-right currency">${C.formatCLP(o.total)}</td>
                  </tr>
                `).join("") : `<tr><td colspan="4" class="text-center text-muted">Aún no registras pedidos propios.</td></tr>`
              ) : `
                ${state.sales.slice(0, 3).map((s) => `
                  <tr>
                    <td class="mono fw-600">${C.escapeHtml(s.folio)}</td>
                    <td><span class="badge badge-navy">Venta POS</span></td>
                    <td>${C.escapeHtml(s.branchId)}</td>
                    <td class="text-right currency">${C.formatCLP(s.total)}</td>
                  </tr>
                `).join("")}
                ${state.orders.slice(0, 3).map((o) => `
                  <tr>
                    <td class="mono fw-600">${C.escapeHtml(o.id)}</td>
                    <td><span class="badge badge-orange">${o.deliveryType === "retiro" ? "Retiro Tienda" : "Despacho"}</span></td>
                    <td>${C.escapeHtml(o.branchId)}</td>
                    <td class="text-right currency">${C.formatCLP(o.total)}</td>
                  </tr>
                `).join("")}
              `}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Alertas Operativas de la Red</h2>
            <p class="card-subtitle">Productos con stock bajo umbral y retiros pendientes</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock Total</th>
                <th>Mínimo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              ${lowStockProducts.length ? lowStockProducts.map((p) => `
                <tr>
                  <td class="fw-600">${C.escapeHtml(p.name)}</td>
                  <td class="mono fw-700 text-danger">${p.totalStock}</td>
                  <td class="mono">${p.minStock}</td>
                  <td><span class="badge badge-danger">Bajo stock</span></td>
                </tr>
              `).join("") : `<tr><td colspan="4" class="text-center text-muted">Sin alertas críticas de inventario.</td></tr>`}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  window.FerreApp.mount(html, (root) => {
    root.querySelectorAll("[data-nav-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.FerreApp.navigate(btn.dataset.navTarget);
      });
    });
  });
};
