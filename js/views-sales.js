/* ==========================================================================
   FerreExpress | Módulos de Ventas POS y Compra Online
   Incluye relaciones UML:
   - POS <<include>> Validar disponibilidad de stock, Emitir DTE (SII)
   - POS <<extend>> Aplicar descuento, Procesar pago electrónico (Transbank),
     Validar cupo de crédito
   - Compra Online <<include>> Validar stock, Procesar pago electrónico
   - Compra Online <<extend>> Retiro en tienda (12 sucursales) o Despacho a domicilio
   ========================================================================== */

window.FerreViews = window.FerreViews || {};

// Estado temporal en memoria de carritos
window.FerreCarts = {
  pos: [],
  posDiscountPct: 0,
  posPromoCode: "",
  posPaymentMethod: "Transbank Débito",
  posDteType: "Boleta Electrónica (Tipo 39)",
  posClientRut: "76.543.210-K",
  posClientName: "Cliente Presencial",
  posCashReceived: "",
  posCreditValidation: null,

  online: [],
  onlineDeliveryType: "retiro",
  onlineBranchId: "SUC-01",
  onlineAddress: "Av. Proyecto Constructor 780, Depto 402 (Ficticia)",
  onlineWindow: "Mañana 09:00 - 13:00",
  onlinePromoCode: ""
};

/* ==========================================================================
   1. MÓDULO VENTAS POS
   ========================================================================== */
window.FerreViews.renderPOS = function () {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("POS_SELL", "Acceder a Terminal de Ventas POS", "Ventas POS");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();
  const cartState = window.FerreCarts;
  const branchId = state.activeBranchId;

  let searchTerm = "";
  let categoryFilter = "Todas";

  function computePosTotals() {
    const gross = cartState.pos.reduce((acc, item) => acc + item.price * item.qty, 0);
    let discountAmount = 0;

    // Descuento por código promocional si aplica
    const activePromo = state.promotions.find(
      (p) => p.active && p.code.toUpperCase() === cartState.posPromoCode.trim().toUpperCase()
    );
    if (activePromo && gross >= activePromo.minAmount) {
      discountAmount = activePromo.type === "percent"
        ? Math.round(gross * (activePromo.value / 100))
        : Math.min(gross, activePromo.value);
    } else if (cartState.posDiscountPct > 0) {
      discountAmount = Math.round(gross * (cartState.posDiscountPct / 100));
    }

    const finalTotal = Math.max(0, gross - discountAmount);
    const breakdown = C.calcChileanTotals(finalTotal);
    return { gross, discountAmount, activePromo, ...breakdown };
  }

  function render() {
    const categories = ["Todas", ...new Set(state.products.map((p) => p.category))];
    const filteredProducts = state.products.filter((p) => {
      const q = searchTerm.trim().toLowerCase();
      const matchText = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
      const matchCat = categoryFilter === "Todas" || p.category === categoryFilter;
      return matchText && matchCat;
    });

    const totals = computePosTotals();
    const cashVal = Number(cartState.posCashReceived) || 0;
    const changeVal = cartState.posPaymentMethod === "Efectivo" && cashVal >= totals.total ? cashVal - totals.total : 0;

    const html = `
      <div class="flow-trace-strip">
        <span class="flow-chip active-ok">Obligatorio: Validar disponibilidad de stock (${C.escapeHtml(branchId)})</span>
        <span class="flow-chip active-ok">Obligatorio: Emitir DTE ante SII (Simulado)</span>
        <span class="flow-chip extend">Opcional: Aplicar descuento</span>
        <span class="flow-chip extend">Opcional: Pago electrónico Transbank</span>
        <span class="flow-chip extend">Opcional: Validar cupo Crédito Constructor</span>
      </div>

      <div class="grid-asymmetric">
        <!-- Catálogo POS -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Catálogo POS &mdash; ${C.escapeHtml(C.getBranchName(branchId))}</h2>
              <p class="card-subtitle">Valida stock en sucursal activa antes de agregar al carro</p>
            </div>
            <span class="badge badge-navy">${filteredProducts.length} productos</span>
          </div>

          <div class="toolbar">
            <input type="search" id="pos-search" class="toolbar-grow" placeholder="Buscar por código (FER-001) o nombre..." value="${C.escapeHtml(searchTerm)}">
            <select id="pos-cat" style="width:auto;min-width:190px;">
              ${categories.map((cat) => `<option value="${C.escapeHtml(cat)}" ${cat === categoryFilter ? "selected" : ""}>${C.escapeHtml(cat)}</option>`).join("")}
            </select>
          </div>

          <div class="pos-product-grid">
            ${filteredProducts.map((p) => {
              const st = C.getBranchStock(p.code, branchId);
              const inCart = cartState.pos.find((i) => i.code === p.code);
              const remaining = Math.max(0, st - (inCart ? inCart.qty : 0));
              const badgeClass = st === 0 ? "badge-danger" : st <= 3 ? "badge-warning" : "badge-success";
              return `
                <article class="product-card">
                  <div>
                    <div class="product-card-top">
                      <span class="product-sku">${C.escapeHtml(p.code)}</span>
                      <span class="badge ${badgeClass}">${st === 0 ? "Agotado" : `${st} en tienda`}</span>
                    </div>
                    <h3 class="product-name">${C.escapeHtml(p.name)}</h3>
                    <div class="product-cat">${C.escapeHtml(p.category)}</div>
                  </div>
                  <div>
                    <div class="product-price-row mb-1">
                      <span class="product-price">${C.formatCLP(p.price)}</span>
                      <span class="text-xs text-muted">IVA incl.</span>
                    </div>
                    <button type="button" class="btn btn-navy btn-sm btn-block" data-pos-add="${C.escapeHtml(p.code)}" ${remaining <= 0 ? "disabled" : ""}>
                      ${remaining <= 0 ? "Sin stock disponible" : "+ Agregar a venta"}
                    </button>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        </section>

        <!-- Panel Liquidación POS -->
        <aside class="card cart-panel">
          <div class="card-header">
            <div>
              <h2 class="card-title">Ticket de Venta POS</h2>
              <p class="card-subtitle">Cálculo automático Neto + IVA 19% en CLP</p>
            </div>
            ${cartState.pos.length ? `<button type="button" id="pos-clear-btn" class="btn btn-ghost btn-xs">Vaciar</button>` : ""}
          </div>

          <div class="cart-items-list">
            ${cartState.pos.length ? cartState.pos.map((item) => `
              <div class="cart-item-row">
                <div class="cart-item-info">
                  <div class="cart-item-name" title="${C.escapeHtml(item.name)}">${C.escapeHtml(item.name)}</div>
                  <div class="text-xs text-muted">${C.formatCLP(item.price)} c/u &middot; Subtotal: <strong>${C.formatCLP(item.price * item.qty)}</strong></div>
                </div>
                <div class="qty-stepper">
                  <button type="button" data-pos-dec="${C.escapeHtml(item.code)}">-</button>
                  <span>${item.qty}</span>
                  <button type="button" data-pos-inc="${C.escapeHtml(item.code)}">+</button>
                </div>
              </div>
            `).join("") : `<div class="empty-state">Agrega productos del catálogo para iniciar la venta.</div>`}
          </div>

          <!-- Extensión: Aplicar Descuento -->
          <div class="form-row mb-2">
            <div class="form-group" style="margin-bottom:0;">
              <label for="pos-discount-pct">Descuento manual (0% - 15%)</label>
              <input type="number" id="pos-discount-pct" min="0" max="15" value="${cartState.posDiscountPct}">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label for="pos-promo-code">Cupón promocional</label>
              <input type="text" id="pos-promo-code" placeholder="Ej: OBRA10" value="${C.escapeHtml(cartState.posPromoCode)}">
            </div>
          </div>

          <!-- Tipo DTE y Medio de Pago -->
          <div class="form-row mb-2">
            <div class="form-group" style="margin-bottom:0;">
              <label for="pos-dte-type">Documento SII</label>
              <select id="pos-dte-type">
                <option value="Boleta Electrónica (Tipo 39)" ${cartState.posDteType.includes("39") ? "selected" : ""}>Boleta Electrónica (39)</option>
                <option value="Factura Electrónica (Tipo 33)" ${cartState.posDteType.includes("33") ? "selected" : ""}>Factura Electrónica (33)</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label for="pos-payment-method">Medio de pago</label>
              <select id="pos-payment-method">
                <option value="Transbank Débito" ${cartState.posPaymentMethod === "Transbank Débito" ? "selected" : ""}>Transbank Débito</option>
                <option value="Transbank Crédito" ${cartState.posPaymentMethod === "Transbank Crédito" ? "selected" : ""}>Transbank Crédito</option>
                <option value="Efectivo" ${cartState.posPaymentMethod === "Efectivo" ? "selected" : ""}>Efectivo (con vuelto)</option>
                <option value="Crédito Constructor" ${cartState.posPaymentMethod === "Crédito Constructor" ? "selected" : ""}>Crédito Constructor B2B</option>
              </select>
            </div>
          </div>

          ${cartState.posDteType.includes("33") || cartState.posPaymentMethod === "Crédito Constructor" ? `
            <div class="form-row mb-2">
              <div class="form-group" style="margin-bottom:0;">
                <label for="pos-client-rut">RUT Cliente / Empresa</label>
                <input type="text" id="pos-client-rut" placeholder="76.543.210-K" value="${C.escapeHtml(cartState.posClientRut)}">
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label for="pos-client-name">Razón Social / Nombre</label>
                <input type="text" id="pos-client-name" value="${C.escapeHtml(cartState.posClientName)}">
              </div>
            </div>
          ` : ""}

          ${cartState.posPaymentMethod === "Crédito Constructor" ? `
            <div class="mb-2">
              <button type="button" id="pos-validate-credit-btn" class="btn btn-secondary btn-sm btn-block">
                Validar cupo de Crédito Constructor
              </button>
              ${cartState.posCreditValidation ? `
                <div class="alert ${cartState.posCreditValidation.ok ? "alert-success" : "alert-danger"} mt-1" style="margin-bottom:0;">
                  ${C.escapeHtml(cartState.posCreditValidation.message)}
                </div>
              ` : ""}
            </div>
          ` : ""}

          ${cartState.posPaymentMethod === "Efectivo" ? `
            <div class="form-group mb-2">
              <label for="pos-cash-received">Efectivo recibido (CLP)</label>
              <input type="number" id="pos-cash-received" min="0" step="100" placeholder="Ej: 50000" value="${C.escapeHtml(cartState.posCashReceived)}">
              <div class="text-xs mt-1 ${cashVal >= totals.total && totals.total > 0 ? "text-success fw-700" : "text-muted"}">
                Vuelto calculado: ${C.formatCLP(changeVal)}
              </div>
            </div>
          ` : ""}

          <div class="totals-box">
            <div class="totals-line"><span>Subtotal Bruto</span><span class="mono">${C.formatCLP(totals.gross)}</span></div>
            ${totals.discountAmount > 0 ? `<div class="totals-line text-success"><span>Descuento aplicado</span><span class="mono">-${C.formatCLP(totals.discountAmount)}</span></div>` : ""}
            <div class="totals-line"><span>Monto Neto</span><span class="mono">${C.formatCLP(totals.neto)}</span></div>
            <div class="totals-line"><span>IVA (19%)</span><span class="mono">${C.formatCLP(totals.iva)}</span></div>
            <div class="totals-line grand-total"><span>TOTAL A PAGAR</span><span class="mono">${C.formatCLP(totals.total)}</span></div>
          </div>

          <button type="button" id="pos-checkout-btn" class="btn btn-primary btn-lg btn-block" ${cartState.pos.length === 0 ? "disabled" : ""}>
            Procesar Pago y Emitir DTE
          </button>
        </aside>
      </div>

      <!-- Historial de DTE Emitidos -->
      <section class="card mt-3">
        <div class="card-header">
          <div>
            <h2 class="card-title">Documentos Tributarios Electrónicos Emitidos (SII Simulado)</h2>
            <p class="card-subtitle">Haz clic en "Ver DTE" para visualizar o imprimir el comprobante tributario</p>
          </div>
          <span class="badge badge-info">${state.sales.length} documentos</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Folio DTE</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>Sucursal</th>
                <th>Medio de Pago</th>
                <th class="text-right">Neto</th>
                <th class="text-right">IVA 19%</th>
                <th class="text-right">Total CLP</th>
                <th class="text-center">Acción</th>
              </tr>
            </thead>
            <tbody>
              ${state.sales.map((s) => `
                <tr>
                  <td class="mono fw-700">${C.escapeHtml(s.folio)}</td>
                  <td>${C.escapeHtml(s.dteType)}</td>
                  <td class="text-xs">${C.formatDateTime(s.timestamp)}</td>
                  <td>${C.escapeHtml(s.branchId)}</td>
                  <td><span class="badge badge-navy">${C.escapeHtml(s.paymentMethod)}</span></td>
                  <td class="text-right mono">${C.formatCLP(s.neto)}</td>
                  <td class="text-right mono">${C.formatCLP(s.iva)}</td>
                  <td class="text-right currency">${C.formatCLP(s.total)}</td>
                  <td class="text-center"><button type="button" class="btn btn-secondary btn-xs" data-view-dte="${C.escapeHtml(s.folio)}">Ver DTE</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    window.FerreApp.mount(html, bindEvents);
  }

  function bindEvents(root) {
    const searchEl = root.querySelector("#pos-search");
    searchEl.addEventListener("input", (e) => { searchTerm = e.target.value; render(); });
    root.querySelector("#pos-cat").addEventListener("change", (e) => { categoryFilter = e.target.value; render(); });

    root.querySelectorAll("[data-pos-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.posAdd;
        const prod = state.products.find((p) => p.code === code);
        const avail = C.getBranchStock(code, branchId);
        const existing = cartState.pos.find((i) => i.code === code);
        const nextQty = (existing ? existing.qty : 0) + 1;
        if (nextQty > avail) {
          window.FerreApp.showToast(`Stock insuficiente en ${branchId} (máximo ${avail}).`, "danger");
          return;
        }
        if (existing) existing.qty = nextQty;
        else cartState.pos.push({ code: prod.code, name: prod.name, price: prod.price, qty: 1 });
        cartState.posCreditValidation = null;
        render();
      });
    });

    root.querySelectorAll("[data-pos-inc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = cartState.pos.find((i) => i.code === btn.dataset.posInc);
        const avail = C.getBranchStock(item.code, branchId);
        if (item.qty + 1 > avail) {
          window.FerreApp.showToast(`Límite de stock alcanzado en ${branchId} (${avail} disponibles).`, "warning");
          return;
        }
        item.qty += 1;
        cartState.posCreditValidation = null;
        render();
      });
    });

    root.querySelectorAll("[data-pos-dec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = cartState.pos.findIndex((i) => i.code === btn.dataset.posDec);
        if (idx >= 0) {
          cartState.pos[idx].qty -= 1;
          if (cartState.pos[idx].qty <= 0) cartState.pos.splice(idx, 1);
          cartState.posCreditValidation = null;
          render();
        }
      });
    });

    const clearBtn = root.querySelector("#pos-clear-btn");
    if (clearBtn) clearBtn.addEventListener("click", () => { cartState.pos = []; cartState.posCreditValidation = null; render(); });

    root.querySelector("#pos-discount-pct").addEventListener("change", (e) => {
      const val = Math.min(15, Math.max(0, Number(e.target.value) || 0));
      cartState.posDiscountPct = val;
      if (val > 0) C.addAuditLog("Ventas POS", "Descuento aplicado", `Descuento manual del ${val}% configurado en caja.`, "Permitido");
      render();
    });

    root.querySelector("#pos-promo-code").addEventListener("change", (e) => {
      cartState.posPromoCode = e.target.value.trim().toUpperCase();
      render();
    });

    root.querySelector("#pos-dte-type").addEventListener("change", (e) => {
      cartState.posDteType = e.target.value;
      render();
    });

    root.querySelector("#pos-payment-method").addEventListener("change", (e) => {
      cartState.posPaymentMethod = e.target.value;
      cartState.posCreditValidation = null;
      render();
    });

    const rutInput = root.querySelector("#pos-client-rut");
    if (rutInput) rutInput.addEventListener("input", (e) => { cartState.posClientRut = e.target.value; });
    const nameInput = root.querySelector("#pos-client-name");
    if (nameInput) nameInput.addEventListener("input", (e) => { cartState.posClientName = e.target.value; });
    const cashInput = root.querySelector("#pos-cash-received");
    if (cashInput) cashInput.addEventListener("input", (e) => { cartState.posCashReceived = e.target.value; render(); });

    const valCreditBtn = root.querySelector("#pos-validate-credit-btn");
    if (valCreditBtn) {
      valCreditBtn.addEventListener("click", () => {
        const totals = computePosTotals();
        const res = C.validateCreditLimit(cartState.posClientRut, totals.total);
        cartState.posCreditValidation = res;
        if (res.ok && res.account) cartState.posClientName = res.account.clientName;
        C.addAuditLog("Ventas POS", "Validación cupo crédito", `${cartState.posClientRut}: ${res.message}`, res.ok ? "Permitido" : "Denegado");
        render();
      });
    }

    root.querySelector("#pos-checkout-btn").addEventListener("click", () => {
      const totals = computePosTotals();
      // 1. <<include>> Validar disponibilidad de stock
      const stockCheck = C.validateStockAvailability(cartState.pos, branchId);
      if (!stockCheck.ok) {
        window.FerreApp.showToast(stockCheck.errors[0], "danger");
        return;
      }

      // 2. Validar factura si aplica
      if (cartState.posDteType.includes("33") && !C.validateRut(cartState.posClientRut)) {
        window.FerreApp.showToast("Para Factura Electrónica debes ingresar un RUT válido (ej: 76.543.210-K).", "danger");
        return;
      }

      // 3. Validaciones por medio de pago
      let amountPaid = totals.total;
      let change = 0;
      let authCode = "EFECTIVO";

      if (cartState.posPaymentMethod === "Efectivo") {
        amountPaid = Number(cartState.posCashReceived) || 0;
        if (amountPaid < totals.total) {
          window.FerreApp.showToast(`El monto en efectivo debe ser al menos ${C.formatCLP(totals.total)}.`, "danger");
          return;
        }
        change = amountPaid - totals.total;
      } else if (cartState.posPaymentMethod === "Crédito Constructor") {
        const creditRes = C.validateCreditLimit(cartState.posClientRut, totals.total);
        cartState.posCreditValidation = creditRes;
        if (!creditRes.ok) {
          window.FerreApp.showToast(creditRes.message, "danger");
          render();
          return;
        }
        creditRes.account.usedCredit += totals.total;
        creditRes.account.points += Math.floor(totals.total / 1000);
        if (creditRes.account.usedCredit >= creditRes.account.creditLimit) {
          creditRes.account.status = "Cupo Agotado";
        }
        authCode = `CRED-OK-${Math.floor(1000 + Math.random() * 9000)}`;
        creditRes.account.history.unshift({
          date: new Date().toISOString().slice(0, 10),
          ref: authCode,
          amount: totals.total,
          type: "Cargo",
          note: `Venta POS en ${branchId}`
        });
      } else {
        // <<extend>> Procesar pago electrónico (Transbank simulado)
        authCode = `TBK-${Math.floor(100000 + Math.random() * 899999)}`;
      }

      // 4. Descontar inventario en sucursal
      const deducted = C.deductBranchStock(cartState.pos, branchId);
      if (!deducted.ok) {
        window.FerreApp.showToast(deducted.errors[0], "danger");
        return;
      }

      // 5. <<include>> Emitir DTE simulado (SII)
      const typePrefix = cartState.posDteType.includes("33") ? "33" : "39";
      const folioNum = String(state.counters.saleFolio++).padStart(6, "0");
      const sale = {
        folio: `DTE-${typePrefix}-${folioNum}`,
        dteType: cartState.posDteType,
        branchId,
        cashier: C.getCurrentUser().name,
        clientName: cartState.posDteType.includes("33") || cartState.posPaymentMethod === "Crédito Constructor" ? cartState.posClientName : "Cliente Presencial",
        clientRut: cartState.posDteType.includes("33") || cartState.posPaymentMethod === "Crédito Constructor" ? cartState.posClientRut : "Consumidor Final",
        timestamp: C.nowIso(),
        paymentMethod: cartState.posPaymentMethod,
        authCode,
        discountApplied: totals.discountAmount,
        neto: totals.neto,
        iva: totals.iva,
        total: totals.total,
        amountPaid,
        change,
        items: cartState.pos.map((i) => ({ code: i.code, name: i.name, qty: i.qty, unitPrice: i.price }))
      };
      state.sales.unshift(sale);
      C.saveState();
      C.addAuditLog("Ventas POS", `Venta y DTE ${sale.folio}`, `Total ${C.formatCLP(sale.total)} (${sale.paymentMethod}, ${authCode}) en ${branchId}.`, "Permitido");

      // Limpiar carrito
      cartState.pos = [];
      cartState.posDiscountPct = 0;
      cartState.posPromoCode = "";
      cartState.posCashReceived = "";
      cartState.posCreditValidation = null;

      window.FerreApp.showToast(`Venta procesada y ${sale.folio} emitido correctamente.`, "success");
      showDteModal(sale);
      render();
    });

    root.querySelectorAll("[data-view-dte]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sale = state.sales.find((s) => s.folio === btn.dataset.viewDte);
        if (sale) showDteModal(sale);
      });
    });
  }

  function showDteModal(sale) {
    const html = `
      <div class="modal-header">
        <h3>Documento Tributario Electrónico (SII Simulado)</h3>
        <button type="button" class="btn-ghost-light" data-close-modal>&times;</button>
      </div>
      <div class="modal-body">
        <div class="dte-document">
          <div class="dte-top">
            <div>
              <strong style="font-size:17px;color:var(--navy-900);">FERREEXPRESS COMERCIAL SPA (FICTICIA)</strong>
              <div class="text-xs text-muted">Giro: Ferretería y Materiales de Construcción &middot; Red 12 Sucursales</div>
              <div class="text-xs text-muted">Sucursal emisora: ${C.escapeHtml(C.getBranchName(sale.branchId))}</div>
              <div class="text-xs text-muted">Atendido por: ${C.escapeHtml(sale.cashier)}</div>
            </div>
            <div class="dte-sii-box">
              <div>R.U.T.: 76.999.888-0</div>
              <div>${C.escapeHtml(sale.dteType.toUpperCase())}</div>
              <div>N° ${C.escapeHtml(sale.folio)}</div>
              <div style="font-size:10px;margin-top:2px;">S.I.I. - SIMULACIÓN ACADÉMICA</div>
            </div>
          </div>

          <div class="form-row text-xs mb-2">
            <div><strong>Fecha emisión:</strong> ${C.formatDateTime(sale.timestamp)}</div>
            <div><strong>Medio de pago:</strong> ${C.escapeHtml(sale.paymentMethod)} (${C.escapeHtml(sale.authCode)})</div>
            <div><strong>Cliente:</strong> ${C.escapeHtml(sale.clientName)}</div>
            <div><strong>RUT Receptor:</strong> ${C.escapeHtml(sale.clientRut)}</div>
          </div>

          <div class="table-wrap mb-2">
            <table>
              <thead>
                <tr><th>Código</th><th>Descripción</th><th class="text-center">Cant.</th><th class="text-right">Unitario</th><th class="text-right">Subtotal</th></tr>
              </thead>
              <tbody>
                ${sale.items.map((it) => `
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
            ${sale.discountApplied > 0 ? `<div class="totals-line text-success"><span>Descuento comercial</span><span class="mono">-${C.formatCLP(sale.discountApplied)}</span></div>` : ""}
            <div class="totals-line"><span>Monto Neto</span><span class="mono">${C.formatCLP(sale.neto)}</span></div>
            <div class="totals-line"><span>I.V.A. (19%)</span><span class="mono">${C.formatCLP(sale.iva)}</span></div>
            <div class="totals-line grand-total"><span>TOTAL DOCUMENTO CLP</span><span class="mono">${C.formatCLP(sale.total)}</span></div>
            ${sale.change > 0 ? `<div class="totals-line mt-1"><span>Efectivo entregado / Vuelto</span><span class="mono">${C.formatCLP(sale.amountPaid)} / ${C.formatCLP(sale.change)}</span></div>` : ""}
          </div>

          <div class="dte-ted-box">
            <strong>Timbre Electrónico SII Simulado (TED)</strong><br>
            Documento generado por FerreOmni Engine para fines demostrativos &middot; Código verificación: <span class="mono">${C.escapeHtml(sale.folio)}-${C.escapeHtml(sale.authCode)}</span>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" onclick="window.print()">Imprimir / Guardar PDF</button>
        <button type="button" class="btn btn-primary" data-close-modal>Cerrar comprobante</button>
      </div>
    `;
    window.FerreApp.openModal(html);
  }

  render();
};

/* ==========================================================================
   2. MÓDULO COMPRA ONLINE (CLIENTE FINAL)
   ========================================================================== */
window.FerreViews.renderEcommerce = function () {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("ONLINE_BUY", "Acceder a Compra Online", "Compra Online");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();
  const cartState = window.FerreCarts;
  const user = C.getCurrentUser();

  let searchTerm = "";
  let categoryFilter = "Todas";
  let onlyInStock = false;

  function computeOnlineTotals() {
    const gross = cartState.online.reduce((acc, i) => acc + i.price * i.qty, 0);
    const promo = state.promotions.find(
      (p) => p.active && p.code.toUpperCase() === cartState.onlinePromoCode.trim().toUpperCase()
    );
    let discount = 0;
    if (promo && gross >= promo.minAmount) {
      discount = promo.type === "percent" ? Math.round(gross * (promo.value / 100)) : Math.min(gross, promo.value);
    }
    const shippingCost = cartState.online.length > 0 && cartState.onlineDeliveryType === "despacho" ? 4990 : 0;
    const total = Math.max(0, gross - discount + shippingCost);
    const { neto, iva } = C.calcChileanTotals(total);
    return { gross, discount, shippingCost, neto, iva, total, promo };
  }

  function render() {
    const categories = ["Todas", ...new Set(state.products.map((p) => p.category))];
    const targetBranch = cartState.onlineDeliveryType === "retiro" ? cartState.onlineBranchId : "SUC-01";
    const filtered = state.products.filter((p) => {
      const q = searchTerm.trim().toLowerCase();
      const matchText = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
      const matchCat = categoryFilter === "Todas" || p.category === categoryFilter;
      const st = C.getBranchStock(p.code, targetBranch);
      const matchStock = !onlyInStock || st > 0;
      return matchText && matchCat && matchStock;
    });

    const totals = computeOnlineTotals();

    const html = `
      <div class="flow-trace-strip">
        <span class="flow-chip active-ok">Obligatorio: Validar disponibilidad de stock</span>
        <span class="flow-chip active-ok">Obligatorio: Procesar pago electrónico Transbank</span>
        <span class="flow-chip extend">Modalidad elegida: ${cartState.onlineDeliveryType === "retiro" ? "Retiro en tienda (12 sucursales)" : "Despacho a domicilio"}</span>
      </div>

      <div class="grid-asymmetric">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Catálogo FerreExpress Online</h2>
              <p class="card-subtitle">Mostrando disponibilidad para <strong>${C.escapeHtml(C.getBranchName(targetBranch))}</strong></p>
            </div>
            <span class="badge badge-orange">${filtered.length} artículos</span>
          </div>

          <div class="toolbar">
            <input type="search" id="eco-search" class="toolbar-grow" placeholder="Buscar herramientas, fijaciones, abrasivos..." value="${C.escapeHtml(searchTerm)}">
            <select id="eco-cat" style="width:auto;min-width:180px;">
              ${categories.map((cat) => `<option value="${C.escapeHtml(cat)}" ${cat === categoryFilter ? "selected" : ""}>${C.escapeHtml(cat)}</option>`).join("")}
            </select>
            <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer;">
              <input type="checkbox" id="eco-only-stock" ${onlyInStock ? "checked" : ""}> Solo con stock
            </label>
          </div>

          <div class="catalog-grid">
            ${filtered.map((p) => {
              const st = C.getBranchStock(p.code, targetBranch);
              const badgeCls = st === 0 ? "badge-danger" : st <= 3 ? "badge-warning" : "badge-success";
              return `
                <article class="product-card">
                  <div>
                    <div class="product-card-top">
                      <span class="product-sku">${C.escapeHtml(p.code)}</span>
                      <span class="badge ${badgeCls}">${st === 0 ? "Sin stock aquí" : `${st} disp.`}</span>
                    </div>
                    <h3 class="product-name">${C.escapeHtml(p.name)}</h3>
                    <div class="product-cat">${C.escapeHtml(p.category)} &middot; ${C.escapeHtml(p.unit)}</div>
                  </div>
                  <div>
                    <div class="product-price-row mb-1">
                      <span class="product-price">${C.formatCLP(p.price)}</span>
                      <span class="text-xs text-muted">Total red: ${p.totalStock}</span>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm btn-block" data-eco-add="${C.escapeHtml(p.code)}" ${st === 0 ? "disabled" : ""}>
                      ${st === 0 ? "Agotado en sucursal" : "Añadir al carrito"}
                    </button>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        </section>

        <!-- Carrito y Checkout Online -->
        <aside class="card cart-panel">
          <div class="card-header">
            <div>
              <h2 class="card-title">Mi Carrito de Compras</h2>
              <p class="card-subtitle">${cartState.online.reduce((a, i) => a + i.qty, 0)} unidades seleccionadas</p>
            </div>
            ${cartState.online.length ? `<button type="button" id="eco-clear" class="btn btn-ghost btn-xs">Vaciar</button>` : ""}
          </div>

          <div class="cart-items-list">
            ${cartState.online.length ? cartState.online.map((item) => `
              <div class="cart-item-row">
                <div class="cart-item-info">
                  <div class="cart-item-name">${C.escapeHtml(item.name)}</div>
                  <div class="text-xs text-muted">${C.formatCLP(item.price)} c/u &middot; <strong>${C.formatCLP(item.price * item.qty)}</strong></div>
                </div>
                <div class="qty-stepper">
                  <button type="button" data-eco-dec="${C.escapeHtml(item.code)}">-</button>
                  <span>${item.qty}</span>
                  <button type="button" data-eco-inc="${C.escapeHtml(item.code)}">+</button>
                </div>
              </div>
            `).join("") : `<div class="empty-state">Tu carrito está vacío. Selecciona productos del catálogo.</div>`}
          </div>

          <!-- Modalidad de Entrega (<<extend>>) -->
          <div class="form-group">
            <label>Modalidad de entrega</label>
            <div class="delivery-option-grid">
              <div class="delivery-option ${cartState.onlineDeliveryType === "retiro" ? "selected" : ""}" data-delivery-mode="retiro">
                <strong>Retiro en Tienda</strong>
                <span>Gratis &middot; 12 sucursales + QR</span>
              </div>
              <div class="delivery-option ${cartState.onlineDeliveryType === "despacho" ? "selected" : ""}" data-delivery-mode="despacho">
                <strong>Despacho a Domicilio</strong>
                <span>$ 4.990 &middot; Ventana horaria</span>
              </div>
            </div>
          </div>

          ${cartState.onlineDeliveryType === "retiro" ? `
            <div class="form-group">
              <label for="eco-branch-select">Sucursal de retiro (12 tiendas)</label>
              <select id="eco-branch-select">
                ${state.branches.map((b) => `<option value="${b.id}" ${b.id === cartState.onlineBranchId ? "selected" : ""}>${C.escapeHtml(b.name)}</option>`).join("")}
              </select>
            </div>
          ` : `
            <div class="form-group">
              <label for="eco-address">Dirección de despacho (ficticia)</label>
              <input type="text" id="eco-address" value="${C.escapeHtml(cartState.onlineAddress)}">
            </div>
            <div class="form-group">
              <label for="eco-window">Ventana horaria de entrega</label>
              <select id="eco-window">
                <option value="Mañana 09:00 - 13:00" ${cartState.onlineWindow === "Mañana 09:00 - 13:00" ? "selected" : ""}>Mañana 09:00 - 13:00</option>
                <option value="Mañana 14:00 - 19:00" ${cartState.onlineWindow === "Mañana 14:00 - 19:00" ? "selected" : ""}>Mañana 14:00 - 19:00</option>
                <option value="Próximo día hábil 09:00 - 18:00" ${cartState.onlineWindow === "Próximo día hábil 09:00 - 18:00" ? "selected" : ""}>Próximo día hábil 09:00 - 18:00</option>
              </select>
            </div>
          `}

          <div class="form-group">
            <label for="eco-promo">Cupón promocional (opcional)</label>
            <input type="text" id="eco-promo" placeholder="Ej: OBRA10 o DESPACHO5K" value="${C.escapeHtml(cartState.onlinePromoCode)}">
          </div>

          <div class="totals-box">
            <div class="totals-line"><span>Productos</span><span class="mono">${C.formatCLP(totals.gross)}</span></div>
            ${totals.discount > 0 ? `<div class="totals-line text-success"><span>Descuento cupón</span><span class="mono">-${C.formatCLP(totals.discount)}</span></div>` : ""}
            <div class="totals-line"><span>Costo de envío</span><span class="mono">${totals.shippingCost === 0 ? "Gratis" : C.formatCLP(totals.shippingCost)}</span></div>
            <div class="totals-line"><span>Neto</span><span class="mono">${C.formatCLP(totals.neto)}</span></div>
            <div class="totals-line"><span>IVA (19%)</span><span class="mono">${C.formatCLP(totals.iva)}</span></div>
            <div class="totals-line grand-total"><span>TOTAL CLP</span><span class="mono">${C.formatCLP(totals.total)}</span></div>
          </div>

          <button type="button" id="eco-confirm-btn" class="btn btn-primary btn-lg btn-block" ${cartState.online.length === 0 ? "disabled" : ""}>
            Confirmar Compra y Pagar (Transbank)
          </button>
        </aside>
      </div>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#eco-search").addEventListener("input", (e) => { searchTerm = e.target.value; render(); });
      root.querySelector("#eco-cat").addEventListener("change", (e) => { categoryFilter = e.target.value; render(); });
      root.querySelector("#eco-only-stock").addEventListener("change", (e) => { onlyInStock = e.target.checked; render(); });

      root.querySelectorAll("[data-delivery-mode]").forEach((el) => {
        el.addEventListener("click", () => {
          cartState.onlineDeliveryType = el.dataset.deliveryMode;
          render();
        });
      });

      const brSelect = root.querySelector("#eco-branch-select");
      if (brSelect) brSelect.addEventListener("change", (e) => { cartState.onlineBranchId = e.target.value; render(); });
      const addrEl = root.querySelector("#eco-address");
      if (addrEl) addrEl.addEventListener("input", (e) => { cartState.onlineAddress = e.target.value; });
      const winEl = root.querySelector("#eco-window");
      if (winEl) winEl.addEventListener("change", (e) => { cartState.onlineWindow = e.target.value; });
      root.querySelector("#eco-promo").addEventListener("change", (e) => { cartState.onlinePromoCode = e.target.value.trim().toUpperCase(); render(); });

      root.querySelectorAll("[data-eco-add]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const code = btn.dataset.ecoAdd;
          const prod = state.products.find((p) => p.code === code);
          const avail = C.getBranchStock(code, targetBranch);
          const existing = cartState.online.find((i) => i.code === code);
          const nextQty = (existing ? existing.qty : 0) + 1;
          if (nextQty > avail) {
            window.FerreApp.showToast(`Stock disponible superado en ${targetBranch} (${avail} uds).`, "danger");
            return;
          }
          if (existing) existing.qty = nextQty;
          else cartState.online.push({ code: prod.code, name: prod.name, price: prod.price, qty: 1 });
          render();
        });
      });

      root.querySelectorAll("[data-eco-inc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = cartState.online.find((i) => i.code === btn.dataset.ecoInc);
          const avail = C.getBranchStock(item.code, targetBranch);
          if (item.qty + 1 > avail) {
            window.FerreApp.showToast(`Solo hay ${avail} unidades en ${targetBranch}.`, "warning");
            return;
          }
          item.qty += 1;
          render();
        });
      });

      root.querySelectorAll("[data-eco-dec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = cartState.online.findIndex((i) => i.code === btn.dataset.ecoDec);
          if (idx >= 0) {
            cartState.online[idx].qty -= 1;
            if (cartState.online[idx].qty <= 0) cartState.online.splice(idx, 1);
            render();
          }
        });
      });

      const clr = root.querySelector("#eco-clear");
      if (clr) clr.addEventListener("click", () => { cartState.online = []; render(); });

      root.querySelector("#eco-confirm-btn").addEventListener("click", () => {
        if (cartState.onlineDeliveryType === "despacho" && cartState.onlineAddress.trim().length < 6) {
          window.FerreApp.showToast("Ingresa una dirección de despacho válida.", "danger");
          return;
        }
        // <<include>> Validar disponibilidad de stock
        const stockCheck = C.validateStockAvailability(cartState.online, targetBranch);
        if (!stockCheck.ok) {
          window.FerreApp.showToast(stockCheck.errors[0], "danger");
          return;
        }

        const totalsNow = computeOnlineTotals();
        // Modal pasarela Transbank simulada (<<include>> Procesar pago electrónico)
        window.FerreApp.openModal(`
          <div class="modal-header">
            <h3>Pasarela Electrónica Transbank Webpay (Simulada)</h3>
            <button type="button" class="btn-ghost-light" data-close-modal>&times;</button>
          </div>
          <div class="modal-body">
            <div class="alert alert-info">
              <strong>Comercio:</strong> FerreExpress Chile S.A. &middot; <strong>Monto autorizado:</strong> ${C.formatCLP(totalsNow.total)}
            </div>
            <div class="form-group">
              <label for="tbk-card-type">Instrumento de pago simulado</label>
              <select id="tbk-card-type">
                <option value="Transbank Webpay Débito">Tarjeta Débito Redcompra (Simulada)</option>
                <option value="Transbank Webpay Crédito">Tarjeta Crédito 3 cuotas sin interés (Simulada)</option>
              </select>
            </div>
            <div class="form-group">
              <label for="tbk-last4">Últimos 4 dígitos ficticios</label>
              <input type="text" id="tbk-last4" value="4829" maxlength="4">
            </div>
            <p class="text-xs text-muted">Entorno de prueba sin cobros reales. Al autorizar se descuenta inventario en ${C.escapeHtml(targetBranch)} y se genera el pedido con código QR.</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-close-modal>Cancelar</button>
            <button type="button" class="btn btn-primary" id="tbk-approve-btn">Autorizar Pago Simulado</button>
          </div>
        `, (modalEl) => {
          modalEl.querySelector("#tbk-approve-btn").addEventListener("click", () => {
            const cardType = modalEl.querySelector("#tbk-card-type").value;
            const deducted = C.deductBranchStock(cartState.online, targetBranch);
            if (!deducted.ok) {
              window.FerreApp.showToast(deducted.errors[0], "danger");
              window.FerreApp.closeModal();
              return;
            }

            const orderNum = state.counters.orderNum++;
            const orderId = `PED-2026-${orderNum}`;
            const authCode = `TBK-${Math.floor(100000 + Math.random() * 899999)}`;
            const qrToken = `FE-QR-${targetBranch.replace("-", "")}-${orderNum}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

            const newOrder = {
              id: orderId,
              userId: user.id,
              channel: "Compra Online",
              deliveryType: cartState.onlineDeliveryType,
              branchId: targetBranch,
              branchName: C.getBranchName(targetBranch),
              clientName: user.name,
              clientEmail: user.email,
              clientRut: user.rut,
              address: cartState.onlineDeliveryType === "retiro"
                ? `Retiro en Patio Constructor - ${C.getBranchName(targetBranch)}`
                : cartState.onlineAddress.trim(),
              deliveryWindow: cartState.onlineDeliveryType === "retiro" ? "Disponible desde hoy (2 horas)" : cartState.onlineWindow,
              carrier: cartState.onlineDeliveryType === "retiro" ? "Patio Constructor Interno" : "Flota Despacho FerreExpress (Por asignar)",
              paymentMethod: cardType,
              authCode,
              qrToken,
              qrValidated: false,
              qrValidatedAt: null,
              qrValidatedBy: null,
              deliveredAt: null,
              deliveredBy: null,
              status: cartState.onlineDeliveryType === "retiro" ? "Listo para retiro" : "Programado",
              createdAt: C.nowIso(),
              items: cartState.online.map((i) => ({ code: i.code, name: i.name, qty: i.qty, unitPrice: i.price })),
              neto: totalsNow.neto,
              iva: totalsNow.iva,
              shippingCost: totalsNow.shippingCost,
              total: totalsNow.total
            };

            state.orders.unshift(newOrder);
            // Acumular puntos B2B si tiene cuenta
            const acc = state.creditAccounts.find((a) => a.contactEmail === user.email || a.rut === user.rut);
            if (acc) acc.points += Math.floor(totalsNow.total / 500);
            C.saveState();
            C.addAuditLog("Compra Online", `Pedido ${orderId} confirmado`, `Pago ${authCode} (${C.formatCLP(totalsNow.total)}). Modalidad: ${newOrder.deliveryType} en ${targetBranch}.`, "Permitido");

            cartState.online = [];
            cartState.onlinePromoCode = "";
            window.FerreApp.closeModal();
            window.FerreApp.showToast(`Compra ${orderId} confirmada exitosamente.`, "success");

            // Mostrar comprobante según modalidad (Retiro en Tienda con QR vs Despacho a Domicilio)
            const isPickupOrder = newOrder.deliveryType === "retiro";
            window.FerreApp.openModal(`
              <div class="modal-header">
                <h3>Comprobante de Compra Online &mdash; ${C.escapeHtml(orderId)}</h3>
                <button type="button" class="btn-ghost-light" data-close-modal>&times;</button>
              </div>
              <div class="modal-body">
                <div class="alert alert-success">Pago electrónico aprobado (<strong>${C.escapeHtml(authCode)}</strong>) y stock reservado en <strong>${C.escapeHtml(newOrder.branchName)}</strong>.</div>
                ${isPickupOrder ? `
                  <div class="qr-card">
                    ${C.renderQrSvg(qrToken, 154)}
                    <div class="qr-code-tag">${C.escapeHtml(qrToken)}</div>
                    <p class="text-xs text-muted mt-1">Presenta este código QR al Supervisor de Despacho y Patio Constructor para validar el retiro de tus materiales.</p>
                  </div>
                ` : `
                  <div class="alert alert-info">
                    <strong>Despacho a domicilio programado</strong><br>
                    Ventana horaria: ${C.escapeHtml(newOrder.deliveryWindow)} &middot; Puedes consultar el avance en <strong>Mis Pedidos y QR</strong>.
                  </div>
                `}
                <div class="totals-box mt-2" style="margin-bottom:0;">
                  <div class="totals-line"><span>Modalidad</span><strong>${isPickupOrder ? "Retiro en tienda" : "Despacho a domicilio"}</strong></div>
                  <div class="totals-line"><span>Destino</span><span>${C.escapeHtml(newOrder.address)}</span></div>
                  <div class="totals-line"><span>Estado actual</span><span class="badge badge-info">${C.escapeHtml(newOrder.status)}</span></div>
                  <div class="totals-line grand-total"><span>Total Pagado CLP</span><span class="mono">${C.formatCLP(newOrder.total)}</span></div>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="window.print()">Imprimir Comprobante</button>
                <button type="button" class="btn btn-primary" data-close-modal>Aceptar</button>
              </div>
            `);
            render();
          });
        });
      });
    });
  }

  render();
};
