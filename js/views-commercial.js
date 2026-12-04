/* ==========================================================================
   FerreExpress | Módulo de Gestión Comercial
   - Generar cotizaciones (Cliente final + Vendedor de salón)
   - Gestionar precios y promociones (Administrador)
   - Gestionar crédito constructor + <<include>> Validar cupo de crédito
   - Gestionar fidelización B2B
   ========================================================================== */

window.FerreViews = window.FerreViews || {};

/* ==========================================================================
   1. GENERAR COTIZACIONES
   ========================================================================== */
window.FerreViews.renderQuotes = function () {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("CREATE_QUOTE", "Generar cotizaciones", "Gestión Comercial");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();
  const user = C.getCurrentUser();
  let draftItems = [];

  function render() {
    const gross = draftItems.reduce((a, i) => a + i.unitPrice * i.qty, 0);
    const { neto, iva, total } = C.calcChileanTotals(gross);

    const html = `
      <div class="grid-asymmetric mb-3">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Generador de Cotizaciones Formales</h2>
              <p class="card-subtitle">Propuesta comercial en pesos chilenos con desglose de IVA 19% y vigencia de 15 días</p>
            </div>
            <span class="badge badge-orange">Cotización Comercial</span>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="q-client-name">Cliente / Empresa</label>
              <input type="text" id="q-client-name" value="${C.escapeHtml(user.role === "cliente" ? user.company : "Constructora Andes Sur Ltda. (Ficticia)")}">
            </div>
            <div class="form-group">
              <label for="q-client-rut">RUT Cliente</label>
              <input type="text" id="q-client-rut" value="${C.escapeHtml(user.role === "cliente" ? user.rut : "76.543.210-K")}">
            </div>
          </div>

          <div class="form-row-3">
            <div class="form-group" style="grid-column: span 2;">
              <label for="q-prod-select">Agregar producto a la cotización</label>
              <select id="q-prod-select">
                ${state.products.map((p) => `<option value="${p.code}">${p.code} - ${C.escapeHtml(p.name)} (${C.formatCLP(p.price)})</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label for="q-prod-qty">Cantidad</label>
              <div style="display:flex;gap:6px;">
                <input type="number" id="q-prod-qty" min="1" max="500" value="2">
                <button type="button" id="q-add-item-btn" class="btn btn-navy">Añadir</button>
              </div>
            </div>
          </div>

          <div class="table-wrap mb-2">
            <table>
              <thead>
                <tr><th>Código</th><th>Producto</th><th class="text-center">Cant.</th><th class="text-right">Unitario</th><th class="text-right">Subtotal</th><th></th></tr>
              </thead>
              <tbody>
                ${draftItems.length ? draftItems.map((it, idx) => `
                  <tr>
                    <td class="mono">${C.escapeHtml(it.code)}</td>
                    <td>${C.escapeHtml(it.name)}</td>
                    <td class="text-center mono fw-700">${it.qty}</td>
                    <td class="text-right mono">${C.formatCLP(it.unitPrice)}</td>
                    <td class="text-right currency">${C.formatCLP(it.unitPrice * it.qty)}</td>
                    <td class="text-center"><button type="button" class="btn btn-ghost btn-xs text-danger" data-q-remove="${idx}">Quitar</button></td>
                  </tr>
                `).join("") : `<tr><td colspan="6" class="text-center text-muted">Añade uno o más productos para generar la cotización.</td></tr>`}
              </tbody>
            </table>
          </div>

          <div class="totals-box">
            <div class="totals-line"><span>Neto</span><span class="mono">${C.formatCLP(neto)}</span></div>
            <div class="totals-line"><span>IVA (19%)</span><span class="mono">${C.formatCLP(iva)}</span></div>
            <div class="totals-line grand-total"><span>TOTAL COTIZACIÓN CLP</span><span class="mono">${C.formatCLP(total)}</span></div>
          </div>

          <button type="button" id="q-save-btn" class="btn btn-primary btn-lg" ${draftItems.length === 0 ? "disabled" : ""}>Emitir Cotización Formal</button>
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Cotizaciones Emitidas</h2>
              <p class="card-subtitle">Historial de propuestas vigentes</p>
            </div>
            <span class="badge badge-navy">${state.quotes.length}</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            ${state.quotes.map((q) => `
              <div class="cart-item-row" style="flex-direction:column;align-items:stretch;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong class="mono">${C.escapeHtml(q.id)}</strong>
                  <span class="badge badge-success">${C.escapeHtml(q.status)}</span>
                </div>
                <div class="text-sm fw-600">${C.escapeHtml(q.clientName)}</div>
                <div class="text-xs text-muted">RUT: ${C.escapeHtml(q.clientRut)} &middot; Válida hasta: ${C.escapeHtml(q.validUntil)}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
                  <span class="currency">${C.formatCLP(q.total)}</span>
                  <button type="button" class="btn btn-secondary btn-xs" data-q-view="${C.escapeHtml(q.id)}">Ver / Imprimir</button>
                </div>
              </div>
            `).join("")}
          </div>
        </section>
      </div>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#q-add-item-btn").addEventListener("click", () => {
        const code = root.querySelector("#q-prod-select").value;
        const qty = Math.max(1, parseInt(root.querySelector("#q-prod-qty").value, 10) || 1);
        const p = state.products.find((pr) => pr.code === code);
        if (!p) return;
        const existing = draftItems.find((i) => i.code === code);
        if (existing) existing.qty += qty;
        else draftItems.push({ code: p.code, name: p.name, qty, unitPrice: p.price });
        render();
      });

      root.querySelectorAll("[data-q-remove]").forEach((btn) => {
        btn.addEventListener("click", () => {
          draftItems.splice(Number(btn.dataset.qRemove), 1);
          render();
        });
      });

      root.querySelector("#q-save-btn").addEventListener("click", () => {
        const clientName = root.querySelector("#q-client-name").value.trim();
        const clientRut = root.querySelector("#q-client-rut").value.trim();
        if (clientName.length < 3 || !C.validateRut(clientRut)) {
          window.FerreApp.showToast("Ingresa un nombre de cliente y RUT válidos (ej: 76.543.210-K).", "danger");
          return;
        }
        const qId = `COT-2026-${String(state.counters.quoteNum++).padStart(3, "0")}`;
        const validDate = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
        const quote = {
          id: qId,
          clientName,
          clientRut,
          branchId: state.activeBranchId,
          createdBy: user.name,
          createdAt: C.nowIso(),
          validUntil: validDate,
          status: "Vigente",
          discountPercent: 0,
          items: JSON.parse(JSON.stringify(draftItems)),
          subtotalNeto: neto,
          iva,
          total
        };
        state.quotes.unshift(quote);
        C.saveState();
        C.addAuditLog("Gestión Comercial", `Cotización ${qId} emitida`, `Para ${clientName} por ${C.formatCLP(total)}.`, "Permitido");
        draftItems = [];
        window.FerreApp.showToast(`Cotización ${qId} emitida correctamente.`, "success");
        openQuoteModal(quote);
        render();
      });

      root.querySelectorAll("[data-q-view]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const q = state.quotes.find((item) => item.id === btn.dataset.qView);
          if (q) openQuoteModal(q);
        });
      });
    });
  }

  function openQuoteModal(q) {
    window.FerreApp.openModal(`
      <div class="modal-header">
        <h3>Cotización Formal &mdash; ${C.escapeHtml(q.id)}</h3>
        <button type="button" class="btn-ghost-light" data-close-modal>&times;</button>
      </div>
      <div class="modal-body">
        <div class="dte-document">
          <div class="dte-top">
            <div>
              <strong style="font-size:17px;color:var(--navy-900);">FERREEXPRESS &middot; COTIZACIÓN COMERCIAL</strong>
              <div class="text-xs text-muted">Sucursal emisora: ${C.escapeHtml(C.getBranchName(q.branchId))}</div>
              <div class="text-xs text-muted">Emitida por: ${C.escapeHtml(q.createdBy)}</div>
            </div>
            <div class="badge badge-orange" style="font-size:13px;padding:6px 12px;">${C.escapeHtml(q.id)}</div>
          </div>
          <div class="form-row text-xs mb-2">
            <div><strong>Cliente:</strong> ${C.escapeHtml(q.clientName)}</div>
            <div><strong>RUT:</strong> ${C.escapeHtml(q.clientRut)}</div>
            <div><strong>Emisión:</strong> ${C.formatDateTime(q.createdAt)}</div>
            <div><strong>Vigencia hasta:</strong> ${C.escapeHtml(q.validUntil)}</div>
          </div>
          <div class="table-wrap mb-2">
            <table>
              <thead><tr><th>Código</th><th>Descripción</th><th class="text-center">Cant.</th><th class="text-right">Unitario</th><th class="text-right">Subtotal</th></tr></thead>
              <tbody>
                ${q.items.map((it) => `
                  <tr>
                    <td class="mono">${C.escapeHtml(it.code)}</td>
                    <td>${C.escapeHtml(it.name)}</td>
                    <td class="text-center mono">${it.qty}</td>
                    <td class="text-right mono">${C.formatCLP(it.unitPrice)}</td>
                    <td class="text-right currency">${C.formatCLP(it.unitPrice * it.qty)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div class="totals-box" style="margin-bottom:0;">
            <div class="totals-line"><span>Neto</span><span class="mono">${C.formatCLP(q.subtotalNeto)}</span></div>
            <div class="totals-line"><span>IVA (19%)</span><span class="mono">${C.formatCLP(q.iva)}</span></div>
            <div class="totals-line grand-total"><span>TOTAL COTIZACIÓN CLP</span><span class="mono">${C.formatCLP(q.total)}</span></div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" onclick="window.print()">Imprimir / PDF</button>
        <button type="button" class="btn btn-primary" data-close-modal>Cerrar</button>
      </div>
    `);
  }

  render();
};

/* ==========================================================================
   2. GESTIONAR PRECIOS Y PROMOCIONES (ADMINISTRADOR)
   ========================================================================== */
window.FerreViews.renderPricing = function () {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("MANAGE_PRICING_PROMOS", "Gestionar precios y promociones", "Gestión Comercial");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();

  function render() {
    const html = `
      <div class="grid-asymmetric mb-3">
        <!-- Promociones y Cupones -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Promociones y Cupones Vigentes</h2>
              <p class="card-subtitle">Los cambios impactan de inmediato en Ventas POS y Compra Online</p>
            </div>
            <span class="badge badge-orange">${state.promotions.filter((p) => p.active).length} activas</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Cupón</th><th>Campaña</th><th>Beneficio</th><th>Mínimo</th><th class="text-center">Estado</th><th class="text-center">Acción</th></tr>
              </thead>
              <tbody>
                ${state.promotions.map((pr) => `
                  <tr>
                    <td class="mono fw-700">${C.escapeHtml(pr.code)}</td>
                    <td>
                      <div class="fw-600">${C.escapeHtml(pr.title)}</div>
                      <div class="text-xs text-muted">Hasta ${C.escapeHtml(pr.validUntil)}</div>
                    </td>
                    <td class="fw-700 text-orange">${pr.type === "percent" ? `${pr.value}%` : C.formatCLP(pr.value)}</td>
                    <td class="mono">${C.formatCLP(pr.minAmount)}</td>
                    <td class="text-center"><span class="badge ${pr.active ? "badge-success" : "badge-danger"}">${pr.active ? "Activa" : "Inactiva"}</span></td>
                    <td class="text-center">
                      <button type="button" class="btn btn-secondary btn-xs" data-toggle-promo="${pr.id}">${pr.active ? "Desactivar" : "Activar"}</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <!-- Nueva Promoción -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Crear Nueva Promoción</h2>
              <p class="card-subtitle">Define campañas comerciales por porcentaje o monto fijo</p>
            </div>
          </div>
          <form id="new-promo-form">
            <div class="form-row">
              <div class="form-group">
                <label for="pr-code">Código cupón</label>
                <input type="text" id="pr-code" placeholder="Ej: FERRE20" required>
              </div>
              <div class="form-group">
                <label for="pr-type">Tipo beneficio</label>
                <select id="pr-type">
                  <option value="percent">Porcentaje (%)</option>
                  <option value="fixed">Monto Fijo (CLP)</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="pr-title">Nombre de la promoción</label>
              <input type="text" id="pr-title" placeholder="Ej: Especial Maestros Constructores" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="pr-value">Valor (% o CLP)</label>
                <input type="number" id="pr-value" min="1" value="10" required>
              </div>
              <div class="form-group">
                <label for="pr-min">Compra mínima (CLP)</label>
                <input type="number" id="pr-min" min="0" value="20000" required>
              </div>
            </div>
            <div class="form-group">
              <label for="pr-until">Válida hasta</label>
              <input type="date" id="pr-until" value="2026-12-31" required>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Publicar Promoción</button>
          </form>
        </section>
      </div>

      <!-- Editor de Precios en CLP -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Tarifario Maestro de Productos (Pesos Chilenos CLP, IVA 19% incluido)</h2>
            <p class="card-subtitle">Actualiza precios unitarios con validación inmediata en todos los canales</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Código</th><th>Producto</th><th>Categoría</th><th class="text-right">Neto</th><th class="text-right">IVA 19%</th><th class="text-right">Precio CLP</th><th class="text-center">Actualizar Precio</th></tr>
            </thead>
            <tbody>
              ${state.products.map((p) => {
                const t = C.calcChileanTotals(p.price);
                return `
                  <tr>
                    <td class="mono fw-700">${C.escapeHtml(p.code)}</td>
                    <td class="fw-600">${C.escapeHtml(p.name)}</td>
                    <td class="text-xs text-muted">${C.escapeHtml(p.category)}</td>
                    <td class="text-right mono">${C.formatCLP(t.neto)}</td>
                    <td class="text-right mono">${C.formatCLP(t.iva)}</td>
                    <td class="text-right currency">${C.formatCLP(p.price)}</td>
                    <td class="text-center">
                      <div style="display:inline-flex;gap:6px;align-items:center;">
                        <input type="number" min="100" step="10" value="${p.price}" style="width:105px;padding:5px 8px;" data-price-input="${p.code}">
                        <button type="button" class="btn btn-navy btn-xs" data-save-price="${p.code}">Guardar</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#new-promo-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const code = root.querySelector("#pr-code").value.trim().toUpperCase().replace(/\s+/g, "");
        const type = root.querySelector("#pr-type").value;
        const title = root.querySelector("#pr-title").value.trim();
        const value = parseInt(root.querySelector("#pr-value").value, 10) || 0;
        const minAmount = Math.max(0, parseInt(root.querySelector("#pr-min").value, 10) || 0);
        const validUntil = root.querySelector("#pr-until").value;

        if (code.length < 3 || title.length < 3 || value <= 0) {
          window.FerreApp.showToast("Completa correctamente código, nombre y valor positivo.", "danger");
          return;
        }
        if (type === "percent" && value > 50) {
          window.FerreApp.showToast("El porcentaje promocional no puede superar el 50%.", "warning");
          return;
        }
        const id = `PROMO-${String(state.counters.promoNum++).padStart(2, "0")}`;
        state.promotions.unshift({ id, code, title, type, value, minAmount, scope: "Omnicanal", active: true, validUntil });
        C.saveState();
        C.addAuditLog("Precios y Promociones", `Promoción ${code} creada`, `${title} (${type === "percent" ? value + "%" : C.formatCLP(value)}).`, "Permitido");
        window.FerreApp.showToast(`Cupón ${code} publicado en POS y Tienda Online.`, "success");
        render();
      });

      root.querySelectorAll("[data-toggle-promo]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pr = state.promotions.find((p) => p.id === btn.dataset.togglePromo);
          if (pr) {
            pr.active = !pr.active;
            C.saveState();
            C.addAuditLog("Precios y Promociones", `Promoción ${pr.code} ${pr.active ? "activada" : "desactivada"}`, "Actualización de vigencia comercial.", "Permitido");
            window.FerreApp.showToast(`Promoción ${pr.code} ${pr.active ? "activada" : "desactivada"}.`, "info");
            render();
          }
        });
      });

      root.querySelectorAll("[data-save-price]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const code = btn.dataset.savePrice;
          const input = root.querySelector(`[data-price-input="${code}"]`);
          const nextPrice = Math.round(Number(input.value) || 0);
          if (nextPrice < 100) {
            window.FerreApp.showToast("El precio unitario debe ser al menos $ 100 CLP.", "danger");
            return;
          }
          const prod = state.products.find((p) => p.code === code);
          if (prod) {
            const oldPrice = prod.price;
            prod.price = nextPrice;
            C.saveState();
            C.addAuditLog("Precios y Promociones", `Cambio precio ${code}`, `${C.formatCLP(oldPrice)} -> ${C.formatCLP(nextPrice)}.`, "Permitido");
            window.FerreApp.showToast(`Precio de ${code} actualizado a ${C.formatCLP(nextPrice)}.`, "success");
            render();
          }
        });
      });
    });
  }

  render();
};

/* ==========================================================================
   3. CRÉDITO CONSTRUCTOR (<<include>> VALIDAR CUPO) Y FIDELIZACIÓN B2B
   ========================================================================== */
window.FerreViews.renderCreditB2B = function () {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("MANAGE_B2B_LOYALTY", "Gestionar crédito constructor y fidelización B2B", "Gestión Comercial");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();
  const user = C.getCurrentUser();
  let validationResult = null;
  let selectedAccountId = "";
  let evaluatedAmountInput = "250000";

  function render() {
    const accounts = user.role === "cliente"
      ? state.creditAccounts.filter((a) => a.contactEmail === user.email || a.rut === user.rut)
      : state.creditAccounts;

    if (!selectedAccountId || !accounts.some((a) => a.id === selectedAccountId)) {
      selectedAccountId = accounts[0] ? accounts[0].id : "";
    }

    const rewards = [
      { id: "REW-1", title: "Cupón $ 10.000 en Materiales", cost: 1000, desc: "Aplicable en compras sobre $ 40.000 CLP" },
      { id: "REW-2", title: "Despacho a Obra Sin Costo", cost: 600, desc: "Cobertura en zona urbana de las 12 sucursales" },
      { id: "REW-3", title: "Kit Seguridad Industrial (Guantes + Lentes)", cost: 1500, desc: "Retiro inmediato en Patio Constructor" }
    ];

    const html = `
      <div class="flow-trace-strip">
        <span class="flow-chip active-ok">Obligatorio en Crédito Constructor: Validar cupo de crédito disponible</span>
        <span class="flow-chip extend">Programa Fidelización B2B: Acumulación y canje de puntos</span>
      </div>

      <div class="grid-asymmetric mb-3">
        <!-- Cuentas Crédito Constructor -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Líneas de Crédito Constructor</h2>
              <p class="card-subtitle">Control de cupo asignado, utilizado y disponible en pesos chilenos</p>
            </div>
            <span class="badge badge-navy">${accounts.length} cuenta(s)</span>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Empresa / RUT</th>
                  <th class="text-right">Cupo Total</th>
                  <th class="text-right">Utilizado</th>
                  <th class="text-right">Disponible</th>
                  <th class="text-center">Nivel B2B</th>
                  <th class="text-center">Estado</th>
                  <th class="text-center">Abono</th>
                </tr>
              </thead>
              <tbody>
                ${accounts.map((acc) => {
                  const avail = Math.max(0, acc.creditLimit - acc.usedCredit);
                  const pct = Math.min(100, Math.round((acc.usedCredit / acc.creditLimit) * 100));
                  return `
                    <tr>
                      <td>
                        <div class="fw-700">${C.escapeHtml(acc.clientName)}</div>
                        <div class="text-xs mono text-muted">${C.escapeHtml(acc.rut)} &middot; Plazo ${acc.dueDays} días</div>
                        <div class="bar-track mt-1" style="height:6px;"><div class="bar-fill" style="width:${pct}%"></div></div>
                      </td>
                      <td class="text-right mono">${C.formatCLP(acc.creditLimit)}</td>
                      <td class="text-right mono text-warning">${C.formatCLP(acc.usedCredit)}</td>
                      <td class="text-right currency ${avail === 0 ? "text-danger" : "text-success"}">${C.formatCLP(avail)}</td>
                      <td class="text-center"><span class="badge badge-orange">${C.escapeHtml(acc.tier)}</span></td>
                      <td class="text-center"><span class="badge ${avail > 0 ? "badge-success" : "badge-danger"}">${C.escapeHtml(acc.status)}</span></td>
                      <td class="text-center">
                        <button type="button" class="btn btn-secondary btn-xs" data-pay-credit="${acc.id}" ${acc.usedCredit === 0 ? "disabled" : ""}>Abonar $100k</button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <!-- Simulador <<include>> Validar Cupo de Crédito -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Validador de Cupo de Crédito</h2>
              <p class="card-subtitle">Simula autorización previa a compra en obra o POS</p>
            </div>
          </div>

          <form id="credit-validator-form">
            <div class="form-group">
              <label for="cv-account">Cuenta Crédito Constructor</label>
              <select id="cv-account">
                ${accounts.map((a) => `<option value="${a.id}" ${a.id === selectedAccountId ? "selected" : ""}>${C.escapeHtml(a.rut)} - ${C.escapeHtml(a.clientName)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label for="cv-amount">Monto de compra a evaluar (CLP)</label>
              <input type="number" id="cv-amount" min="1000" step="1000" value="${C.escapeHtml(evaluatedAmountInput)}" required>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Validar Cupo de Crédito</button>
          </form>

          ${validationResult ? `
            <div class="alert ${validationResult.ok ? "alert-success" : "alert-danger"} mt-2" style="margin-bottom:0;">
              <strong>${validationResult.ok ? "Cupo Aprobado" : "Cupo Rechazado"} (${C.formatCLP(validationResult.evaluatedAmount)}):</strong><br>
              ${validationResult.account ? `<span class="text-xs">${C.escapeHtml(validationResult.account.clientName)} (${C.escapeHtml(validationResult.account.rut)})</span><br>` : ""}
              ${C.escapeHtml(validationResult.message)}
            </div>
          ` : ""}
        </section>
      </div>

      <!-- Fidelización B2B -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Programa de Fidelización B2B FerreExpress</h2>
            <p class="card-subtitle">Acumulación de puntos por compras y canje instantáneo de beneficios constructores</p>
          </div>
          <span class="badge badge-orange">Saldo principal: ${accounts[0] ? accounts[0].points.toLocaleString("es-CL") : 0} puntos</span>
        </div>

        <div class="grid-3">
          ${rewards.map((rw) => `
            <div class="product-card">
              <div>
                <div class="product-card-top">
                  <span class="badge badge-navy">${rw.cost.toLocaleString("es-CL")} pts</span>
                  <span class="badge badge-orange">Beneficio B2B</span>
                </div>
                <h3 class="product-name">${C.escapeHtml(rw.title)}</h3>
                <p class="text-xs text-muted">${C.escapeHtml(rw.desc)}</p>
              </div>
              <button type="button" class="btn btn-navy btn-sm btn-block" data-redeem-reward="${rw.id}" data-cost="${rw.cost}" data-title="${C.escapeHtml(rw.title)}">
                Canjear Beneficio
              </button>
            </div>
          `).join("")}
        </div>
      </section>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#cv-account").addEventListener("change", (e) => {
        selectedAccountId = e.target.value;
      });

      root.querySelector("#cv-amount").addEventListener("input", (e) => {
        evaluatedAmountInput = e.target.value;
      });

      root.querySelector("#credit-validator-form").addEventListener("submit", (e) => {
        e.preventDefault();
        selectedAccountId = root.querySelector("#cv-account").value;
        const rawAmount = root.querySelector("#cv-amount").value.trim();
        evaluatedAmountInput = rawAmount;
        const amount = Number(rawAmount) || 0;
        const res = C.validateCreditLimit(selectedAccountId, amount);
        validationResult = { ...res, evaluatedAmount: amount };
        C.addAuditLog("Crédito Constructor", "Validación de cupo", `${selectedAccountId} por ${C.formatCLP(amount)}: ${validationResult.message}`, validationResult.ok ? "Permitido" : "Denegado");
        render();
      });

      root.querySelectorAll("[data-pay-credit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const acc = state.creditAccounts.find((a) => a.id === btn.dataset.payCredit);
          if (!acc) return;
          const payment = Math.min(100000, acc.usedCredit);
          acc.usedCredit -= payment;
          acc.status = "Vigente";
          acc.history.unshift({
            date: new Date().toISOString().slice(0, 10),
            ref: `ABO-${Math.floor(1000 + Math.random() * 8999)}`,
            amount: payment,
            type: "Abono",
            note: "Abono simulado a línea constructor"
          });
          C.saveState();
          C.addAuditLog("Crédito Constructor", "Abono registrado", `Abono de ${C.formatCLP(payment)} a ${acc.clientName}.`, "Permitido");
          window.FerreApp.showToast(`Abono de ${C.formatCLP(payment)} aplicado a ${acc.clientName}.`, "success");
          render();
        });
      });

      root.querySelectorAll("[data-redeem-reward]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const acc = accounts[0];
          const cost = Number(btn.dataset.cost);
          const title = btn.dataset.title;
          if (!acc || acc.points < cost) {
            window.FerreApp.showToast("Puntos B2B insuficientes para este beneficio.", "warning");
            return;
          }
          acc.points -= cost;
          C.saveState();
          C.addAuditLog("Fidelización B2B", "Canje de beneficio", `${acc.clientName} canjeó "${title}" (-${cost} pts).`, "Permitido");
          window.FerreApp.showToast(`Canje exitoso: ${title}. Código enviado a tu cuenta.`, "success");
          render();
        });
      });
    });
  }

  render();
};
