/* ==========================================================================
   FerreExpress | Módulo de Inventario Multitienda y Abastecimiento
   - Consultar stock entre las 12 sucursales (Vendedor + Abastecimiento)
   - Sincronizar inventario (Abastecimiento)
   - Identificar productos con bajo stock (Abastecimiento)
   - Gestionar proveedores y órdenes de abastecimiento (Abastecimiento)
   ========================================================================== */

window.FerreViews = window.FerreViews || {};

window.FerreViews.renderInventory = function (readOnlyLookup = false) {
  const C = window.FerreCore;
  const reqPerm = readOnlyLookup ? "VIEW_MULTIBRANCH_STOCK" : "SYNC_INVENTORY";
  const auth = C.verifyRoleAuthorization(reqPerm, "Consultar o gestionar inventario multitienda", "Inventario");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();
  let searchTerm = "";
  let selectedBranch = "TODAS";
  let onlyLowStock = false;

  function render() {
    const filtered = state.products.filter((p) => {
      const q = searchTerm.trim().toLowerCase();
      const matchText = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      const branchQty = selectedBranch === "TODAS" ? p.totalStock : (p.branchStock[selectedBranch] || 0);
      const isLow = selectedBranch === "TODAS" ? p.totalStock <= p.minStock : branchQty <= 2;
      return matchText && (!onlyLowStock || isLow);
    });

    const lowCount = state.products.filter((p) => p.totalStock <= p.minStock).length;
    const zeroBranchCount = state.products.reduce((acc, p) => {
      return acc + state.branches.filter((b) => (p.branchStock[b.id] || 0) === 0).length;
    }, 0);

    const html = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Sucursales Conectadas</div>
          <div class="kpi-value">12 tiendas</div>
          <div class="kpi-meta">SUC-01 a SUC-12 operativas</div>
        </div>
        <div class="kpi-card accent-orange">
          <div class="kpi-label">Unidades en Red</div>
          <div class="kpi-value">${state.products.reduce((s, p) => s + p.totalStock, 0).toLocaleString("es-CL")}</div>
          <div class="kpi-meta">20 productos activos</div>
        </div>
        <div class="kpi-card accent-danger">
          <div class="kpi-label">Alertas Bajo Stock</div>
          <div class="kpi-value">${lowCount}</div>
          <div class="kpi-meta">${zeroBranchCount} quiebres puntuales en sucursales</div>
        </div>
        <div class="kpi-card accent-success">
          <div class="kpi-label">Última Sincronización</div>
          <div class="kpi-value" style="font-size:16px;margin-top:10px;">${C.formatDateTime(state.lastSyncAt)}</div>
          <div class="kpi-meta">Consistencia omnicanal verificada</div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${readOnlyLookup ? "Consulta de Stock entre las 12 Sucursales (Solo Lectura)" : "Inventario Multitienda, Sincronización y Bajo Stock"}</h2>
            <p class="card-subtitle">Disponibilidad en tiempo real por código de sucursal (SUC-01 a SUC-12)</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${!readOnlyLookup ? `<button type="button" id="inv-sync-btn" class="btn btn-primary btn-sm">Sincronizar Inventario (12 Sucursales)</button>` : `<span class="badge badge-info">Modo Consulta Comercial</span>`}
            ${!readOnlyLookup ? `<button type="button" id="inv-go-suppliers-btn" class="btn btn-navy btn-sm">Ir a Proveedores y Órdenes</button>` : ""}
          </div>
        </div>

        <div class="toolbar">
          <input type="search" id="inv-search" class="toolbar-grow" placeholder="Buscar por código, nombre o categoría..." value="${C.escapeHtml(searchTerm)}">
          <select id="inv-branch-filter" style="width:auto;min-width:210px;">
            <option value="TODAS" ${selectedBranch === "TODAS" ? "selected" : ""}>Todas las 12 sucursales</option>
            ${state.branches.map((b) => `<option value="${b.id}" ${selectedBranch === b.id ? "selected" : ""}>${C.escapeHtml(b.name)}</option>`).join("")}
          </select>
          <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;">
            <input type="checkbox" id="inv-low-only" ${onlyLowStock ? "checked" : ""}> Solo bajo stock / quiebres
          </label>
        </div>

        <div class="table-wrap">
          <table class="compact-matrix">
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                <th class="text-right">Precio CLP</th>
                <th class="text-center">Total Red</th>
                <th class="text-center">Mínimo</th>
                ${selectedBranch === "TODAS"
                  ? state.branches.map((b) => `<th class="text-center" title="${C.escapeHtml(b.name)}">${b.id.replace("SUC-", "S")}</th>`).join("")
                  : `<th class="text-center">${C.escapeHtml(selectedBranch)}</th>`
                }
                <th class="text-center">Estado</th>
                ${!readOnlyLookup ? `<th class="text-center">Reponer</th>` : ""}
              </tr>
            </thead>
            <tbody>
              ${filtered.map((p) => {
                const isLow = p.totalStock <= p.minStock;
                return `
                  <tr>
                    <td class="mono fw-700">${C.escapeHtml(p.code)}</td>
                    <td>
                      <div class="fw-600">${C.escapeHtml(p.name)}</div>
                      <div class="text-xs text-muted">${C.escapeHtml(p.category)}</div>
                    </td>
                    <td class="text-right currency">${C.formatCLP(p.price)}</td>
                    <td class="text-center mono fw-700 ${isLow ? "text-danger" : ""}">${p.totalStock}</td>
                    <td class="text-center mono text-muted">${p.minStock}</td>
                    ${selectedBranch === "TODAS"
                      ? state.branches.map((b) => {
                          const q = p.branchStock[b.id] || 0;
                          const cls = q === 0 ? "text-danger fw-700" : q <= 2 ? "text-warning fw-600" : "";
                          return `<td class="text-center mono ${cls}">${q}</td>`;
                        }).join("")
                      : `<td class="text-center mono fw-700 ${(p.branchStock[selectedBranch] || 0) === 0 ? "text-danger" : ""}">${p.branchStock[selectedBranch] || 0}</td>`
                    }
                    <td class="text-center">
                      <span class="badge ${isLow ? "badge-danger" : "badge-success"}">${isLow ? "Bajo stock" : "Óptimo"}</span>
                    </td>
                    ${!readOnlyLookup ? `
                      <td class="text-center">
                        <button type="button" class="btn btn-secondary btn-xs" data-quick-order="${C.escapeHtml(p.code)}">Ordenar</button>
                      </td>
                    ` : ""}
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#inv-search").addEventListener("input", (e) => { searchTerm = e.target.value; render(); });
      root.querySelector("#inv-branch-filter").addEventListener("change", (e) => { selectedBranch = e.target.value; render(); });
      root.querySelector("#inv-low-only").addEventListener("change", (e) => { onlyLowStock = e.target.checked; render(); });

      const syncBtn = root.querySelector("#inv-sync-btn");
      if (syncBtn) {
        syncBtn.addEventListener("click", () => {
          state.products.forEach((p) => C.recalculateProductTotal(p));
          state.lastSyncAt = C.nowIso();
          C.saveState();
          C.addAuditLog("Inventario", "Sincronización de inventario", "Se sincronizó stock entre las 12 sucursales (SUC-01 a SUC-12) sin inconsistencias.", "Permitido");
          window.FerreApp.showToast("Inventario sincronizado en tiempo real entre las 12 sucursales.", "success");
          render();
        });
      }

      const goSupBtn = root.querySelector("#inv-go-suppliers-btn");
      if (goSupBtn) goSupBtn.addEventListener("click", () => window.FerreApp.navigate("suppliers"));

      root.querySelectorAll("[data-quick-order]").forEach((btn) => {
        btn.addEventListener("click", () => {
          window.FerreApp.navigate("suppliers", btn.dataset.quickOrder);
        });
      });
    });
  }

  render();
};

/* ==========================================================================
   GESTIÓN DE PROVEEDORES Y ÓRDENES DE ABASTECIMIENTO
   ========================================================================== */
window.FerreViews.renderSuppliers = function (preselectProductCode = null) {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("MANAGE_SUPPLY_ORDERS", "Gestionar proveedores y órdenes de abastecimiento", "Abastecimiento");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();

  function render() {
    const selectedProd = preselectProductCode || state.products[5].code;
    const html = `
      <div class="grid-asymmetric mb-3">
        <!-- Crear Orden de Abastecimiento -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Nueva Orden de Abastecimiento</h2>
              <p class="card-subtitle">Genera reposición dirigida a cualquiera de las 12 sucursales</p>
            </div>
            <span class="badge badge-orange">Reposición Multitienda</span>
          </div>

          <form id="supply-order-form">
            <div class="form-row">
              <div class="form-group">
                <label for="so-supplier">Proveedor</label>
                <select id="so-supplier" required>
                  ${state.suppliers.filter((s) => s.status === "Activo").map((s) => `<option value="${s.id}">${C.escapeHtml(s.name)} (${s.leadTimeDays}d)</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label for="so-branch">Sucursal destino</label>
                <select id="so-branch" required>
                  ${state.branches.map((b) => `<option value="${b.id}" ${b.id === "SUC-12" ? "selected" : ""}>${C.escapeHtml(b.name)}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="form-row-3">
              <div class="form-group" style="grid-column: span 2;">
                <label for="so-product">Producto a reponer</label>
                <select id="so-product" required>
                  ${state.products.map((p) => `<option value="${p.code}" ${p.code === selectedProd ? "selected" : ""}>${p.code} - ${C.escapeHtml(p.name)} (Red: ${p.totalStock})</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label for="so-qty">Cantidad (uds)</label>
                <input type="number" id="so-qty" min="1" max="500" value="15" required>
              </div>
            </div>

            <button type="submit" class="btn btn-primary">Emitir Orden de Abastecimiento</button>
          </form>
        </section>

        <!-- Registrar Nuevo Proveedor -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Registrar Proveedor</h2>
              <p class="card-subtitle">Alta de proveedor ficticio en catálogo</p>
            </div>
          </div>

          <form id="new-supplier-form">
            <div class="form-group">
              <label for="sup-name">Razón Social</label>
              <input type="text" id="sup-name" placeholder="Ej: Ferretería Mayorista Norte SpA" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="sup-rut">RUT Proveedor</label>
                <input type="text" id="sup-rut" placeholder="77.222.333-4" required>
              </div>
              <div class="form-group">
                <label for="sup-lead">Plazo entrega (días)</label>
                <input type="number" id="sup-lead" min="1" max="30" value="2" required>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="sup-cat">Rubro principal</label>
                <input type="text" id="sup-cat" placeholder="Ej: Construcción y Fijaciones" required>
              </div>
              <div class="form-group">
                <label for="sup-email">Correo contacto</label>
                <input type="email" id="sup-email" placeholder="ventas@proveedor.demo" required>
              </div>
            </div>
            <button type="submit" class="btn btn-navy btn-block">Guardar Proveedor</button>
          </form>
        </section>
      </div>

      <!-- Listado Órdenes de Abastecimiento -->
      <section class="card mb-3">
        <div class="card-header">
          <div>
            <h2 class="card-title">Órdenes de Abastecimiento Emitidas</h2>
            <p class="card-subtitle">Al marcar una orden como "Recibida", el stock se suma automáticamente en la sucursal destino</p>
          </div>
          <span class="badge badge-navy">${state.supplyOrders.length} órdenes</span>
        </div>
        <div class="table-wrap">
          <table class="compact-matrix">
            <thead>
              <tr>
                <th>N° Orden</th>
                <th>Proveedor</th>
                <th>Sucursal</th>
                <th>Producto</th>
                <th class="text-center">Cant.</th>
                <th class="text-right">Costo Estimado</th>
                <th class="text-center">Estado</th>
                <th class="text-center">Acción</th>
              </tr>
            </thead>
            <tbody>
              ${state.supplyOrders.map((o) => {
                const badgeCls = o.status === "Recibida" ? "badge-success" : o.status === "En tránsito" ? "badge-info" : "badge-warning";
                return `
                  <tr>
                    <td class="mono fw-700">${C.escapeHtml(o.id)}</td>
                    <td>${C.escapeHtml(o.supplierName)}</td>
                    <td><span class="badge badge-navy">${C.escapeHtml(o.branchId)}</span></td>
                    <td>${C.escapeHtml(o.productCode)} &middot; ${C.escapeHtml(o.productName)}</td>
                    <td class="text-center mono fw-700">${o.quantity}</td>
                    <td class="text-right currency">${C.formatCLP(o.totalCost)}</td>
                    <td class="text-center"><span class="badge ${badgeCls}">${C.escapeHtml(o.status)}</span></td>
                    <td class="text-center">
                      ${o.status === "Pendiente" ? `<button type="button" class="btn btn-secondary btn-xs" data-so-transit="${o.id}">Despachar</button>` : ""}
                      ${o.status !== "Recibida" ? `<button type="button" class="btn btn-success btn-xs" data-so-receive="${o.id}">Recibir en Bodega</button>` : `<span class="text-xs text-muted">Ingresada</span>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Directorio de Proveedores -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Directorio de Proveedores</h2>
            <p class="card-subtitle">Empresas ficticias habilitadas para abastecimiento</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="compact-matrix">
            <thead>
              <tr><th>ID</th><th>Razón Social</th><th>RUT</th><th>Rubro</th><th class="text-center">Plazo</th><th>Contacto</th><th class="text-center">Estado</th></tr>
            </thead>
            <tbody>
              ${state.suppliers.map((s) => `
                <tr>
                  <td class="mono fw-700">${C.escapeHtml(s.id)}</td>
                  <td class="fw-600">${C.escapeHtml(s.name)}</td>
                  <td class="mono">${C.escapeHtml(s.rut)}</td>
                  <td>${C.escapeHtml(s.category)}</td>
                  <td class="text-center">${s.leadTimeDays} días</td>
                  <td>${C.escapeHtml(s.contact)}</td>
                  <td class="text-center"><span class="badge badge-success">${C.escapeHtml(s.status)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#supply-order-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const supId = root.querySelector("#so-supplier").value;
        const branchId = root.querySelector("#so-branch").value;
        const prodCode = root.querySelector("#so-product").value;
        const qty = Math.max(1, parseInt(root.querySelector("#so-qty").value, 10) || 0);

        const sup = state.suppliers.find((s) => s.id === supId);
        const prod = state.products.find((p) => p.code === prodCode);
        if (!sup || !prod) return;

        const unitCost = Math.round(prod.price * 0.68);
        const id = `OC-2026-${String(state.counters.supplyOrderNum++).padStart(3, "0")}`;
        state.supplyOrders.unshift({
          id,
          supplierId: sup.id,
          supplierName: sup.name,
          branchId,
          productCode: prod.code,
          productName: prod.name,
          quantity: qty,
          unitCost,
          totalCost: unitCost * qty,
          status: "Pendiente",
          createdAt: C.nowIso(),
          createdBy: C.getCurrentUser().name
        });
        C.saveState();
        C.addAuditLog("Abastecimiento", `Orden ${id} emitida`, `${qty} uds de ${prod.code} hacia ${branchId} con ${sup.name}.`, "Permitido");
        window.FerreApp.showToast(`Orden de abastecimiento ${id} generada correctamente.`, "success");
        preselectProductCode = null;
        render();
      });

      root.querySelector("#new-supplier-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const name = root.querySelector("#sup-name").value.trim();
        const rut = root.querySelector("#sup-rut").value.trim();
        const lead = parseInt(root.querySelector("#sup-lead").value, 10) || 2;
        const cat = root.querySelector("#sup-cat").value.trim();
        const email = root.querySelector("#sup-email").value.trim();

        if (name.length < 3 || !C.validateRut(rut) || !C.validateEmail(email)) {
          window.FerreApp.showToast("Verifica Razón Social, formato de RUT (ej: 77.222.333-4) y correo electrónico.", "danger");
          return;
        }
        const id = `PRV-${String(state.counters.supplierNum++).padStart(2, "0")}`;
        state.suppliers.push({ id, name, rut, category: cat || "Ferretería General", leadTimeDays: lead, contact: email, status: "Activo" });
        C.saveState();
        C.addAuditLog("Abastecimiento", `Proveedor ${id} registrado`, `${name} (${rut}) incorporado al directorio.`, "Permitido");
        window.FerreApp.showToast(`Proveedor ${name} registrado.`, "success");
        render();
      });

      root.querySelectorAll("[data-so-transit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ord = state.supplyOrders.find((o) => o.id === btn.dataset.soTransit);
          if (ord) {
            ord.status = "En tránsito";
            C.saveState();
            window.FerreApp.showToast(`Orden ${ord.id} actualizada a En tránsito.`, "info");
            render();
          }
        });
      });

      root.querySelectorAll("[data-so-receive]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ord = state.supplyOrders.find((o) => o.id === btn.dataset.soReceive);
          if (ord && ord.status !== "Recibida") {
            ord.status = "Recibida";
            C.addBranchStock(ord.productCode, ord.branchId, ord.quantity);
            C.addAuditLog("Abastecimiento", `Recepción ${ord.id}`, `Se ingresaron +${ord.quantity} uds de ${ord.productCode} en ${ord.branchId}.`, "Permitido");
            window.FerreApp.showToast(`Mercadería recibida: +${ord.quantity} uds de ${ord.productCode} en ${ord.branchId}.`, "success");
            render();
          }
        });
      });
    });
  }

  render();
};
