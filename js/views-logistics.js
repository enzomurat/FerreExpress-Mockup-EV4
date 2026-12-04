/* ==========================================================================
   FerreExpress | Módulo de Logística, Despacho y Patio Constructor
   - Gestionar retiro en tienda (12 sucursales)
   - Gestionar despacho a domicilio
   - Validar retiro de materiales <<include>> Autorizar entrega mediante QR
   - Consultar estados de pedidos (Cliente final y Supervisor)
   ========================================================================== */

window.FerreViews = window.FerreViews || {};

/* ==========================================================================
   1. GESTIÓN LOGÍSTICA (SUPERVISOR DE DESPACHO Y PATIO CONSTRUCTOR)
   ========================================================================== */
window.FerreViews.renderLogistics = function () {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("MANAGE_PICKUP", "Gestionar retiro en tienda y despacho a domicilio", "Logística");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();
  let activeTab = "retiros"; // "retiros" | "despachos"

  function render() {
    const pickups = state.orders.filter((o) => o.deliveryType === "retiro");
    const deliveries = state.orders.filter((o) => o.deliveryType === "despacho");
    const qrAuthorizedCount = C.getQrAuthorizedOrders().length;
    const deliveredHomeCount = C.getDeliveredHomeOrders().length;

    const html = `
      <div class="kpi-grid">
        <div class="kpi-card accent-orange">
          <div class="kpi-label">Retiros en Tienda</div>
          <div class="kpi-value">${pickups.length}</div>
          <div class="kpi-meta">${pickups.filter((o) => o.status !== "Entregado").length} pendientes de entrega</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Despachos a Domicilio</div>
          <div class="kpi-value">${deliveries.length}</div>
          <div class="kpi-meta">${deliveries.filter((o) => o.status === "En ruta").length} en ruta &middot; ${deliveredHomeCount} entregados</div>
        </div>
        <div class="kpi-card accent-success">
          <div class="kpi-label">Autorizaciones QR</div>
          <div class="kpi-value">${qrAuthorizedCount}</div>
          <div class="kpi-meta">Solo retiros validados con QR en patio</div>
        </div>
        <div class="kpi-card accent-warning">
          <div class="kpi-label">Cobertura Operativa</div>
          <div class="kpi-value">12 tiendas</div>
          <div class="kpi-meta">SUC-01 a SUC-12 sincronizadas</div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Centro de Logística, Retiros en Tienda y Despachos</h2>
            <p class="card-subtitle">Actualiza preparación, asigna transporte o deriva al escáner QR de Patio Constructor</p>
          </div>
          <button type="button" id="log-go-qr-btn" class="btn btn-primary btn-sm">Ir a Validación QR de Materiales</button>
        </div>

        <div class="tabs">
          <button type="button" class="tab-btn ${activeTab === "retiros" ? "active" : ""}" data-log-tab="retiros">Retiro en Tienda (${pickups.length})</button>
          <button type="button" class="tab-btn ${activeTab === "despachos" ? "active" : ""}" data-log-tab="despachos">Despacho a Domicilio (${deliveries.length})</button>
        </div>

        ${activeTab === "retiros" ? `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Sucursal Retiro</th>
                  <th>Artículos</th>
                  <th>Token QR</th>
                  <th class="text-center">Estado</th>
                  <th class="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                ${pickups.length ? pickups.map((o) => {
                  const badgeCls = o.status === "Entregado" ? "badge-success" : o.status === "Listo para retiro" ? "badge-info" : "badge-warning";
                  return `
                    <tr>
                      <td class="mono fw-700">${C.escapeHtml(o.id)}</td>
                      <td>
                        <div class="fw-600">${C.escapeHtml(o.clientName)}</div>
                        <div class="text-xs text-muted">${C.escapeHtml(o.clientRut)}</div>
                      </td>
                      <td><span class="badge badge-navy">${C.escapeHtml(o.branchId)}</span></td>
                      <td class="text-xs">${o.items.map((i) => `${i.qty}x ${C.escapeHtml(i.code)}`).join(", ")}</td>
                      <td class="mono text-xs fw-600">${C.escapeHtml(o.qrToken)}</td>
                      <td class="text-center"><span class="badge ${badgeCls}">${C.escapeHtml(o.status)}</span></td>
                      <td class="text-center">
                        ${o.status !== "Entregado" ? `
                          <button type="button" class="btn btn-secondary btn-xs" data-mark-ready="${o.id}">Listo para retiro</button>
                          <button type="button" class="btn btn-primary btn-xs" data-open-qr-val="${C.escapeHtml(o.qrToken)}">Validar QR</button>
                        ` : `<span class="badge badge-success">Validado QR</span>`}
                      </td>
                    </tr>
                  `;
                }).join("") : `<tr><td colspan="7" class="text-center text-muted">No hay retiros en tienda registrados.</td></tr>`}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente y Dirección</th>
                  <th>Ventana Horaria</th>
                  <th>Transporte Asignado</th>
                  <th class="text-right">Total</th>
                  <th class="text-center">Estado</th>
                  <th class="text-center">Gestión</th>
                </tr>
              </thead>
              <tbody>
                ${deliveries.length ? deliveries.map((o) => {
                  const badgeCls = o.status === "Entregado" ? "badge-success" : o.status === "En ruta" ? "badge-orange" : "badge-warning";
                  return `
                    <tr>
                      <td class="mono fw-700">${C.escapeHtml(o.id)}</td>
                      <td>
                        <div class="fw-600">${C.escapeHtml(o.clientName)}</div>
                        <div class="text-xs text-muted">${C.escapeHtml(o.address)}</div>
                      </td>
                      <td class="text-xs">${C.escapeHtml(o.deliveryWindow)}</td>
                      <td class="text-xs">${C.escapeHtml(o.carrier)}</td>
                      <td class="text-right currency">${C.formatCLP(o.total)}</td>
                      <td class="text-center"><span class="badge ${badgeCls}">${C.escapeHtml(o.status)}</span></td>
                      <td class="text-center">
                        ${o.status === "Programado" ? `<button type="button" class="btn btn-navy btn-xs" data-deliv-route="${o.id}">Despachar a Ruta</button>` : ""}
                        ${o.status === "En ruta" ? `<button type="button" class="btn btn-success btn-xs" data-deliv-done="${o.id}">Confirmar Entrega</button>` : ""}
                        ${o.status === "Entregado" ? `<span class="badge badge-success">Entrega domiciliaria</span>` : ""}
                      </td>
                    </tr>
                  `;
                }).join("") : `<tr><td colspan="7" class="text-center text-muted">No hay despachos a domicilio registrados.</td></tr>`}
              </tbody>
            </table>
          </div>
        `}
      </section>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelectorAll("[data-log-tab]").forEach((btn) => {
        btn.addEventListener("click", () => { activeTab = btn.dataset.logTab; render(); });
      });

      root.querySelector("#log-go-qr-btn").addEventListener("click", () => window.FerreApp.navigate("qr_validation"));

      root.querySelectorAll("[data-mark-ready]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ord = state.orders.find((o) => o.id === btn.dataset.markReady);
          if (ord) {
            ord.status = "Listo para retiro";
            C.saveState();
            C.addAuditLog("Logística", `Pedido ${ord.id} listo para retiro`, `Notificación preparada en ${ord.branchId}.`, "Permitido");
            window.FerreApp.showToast(`Pedido ${ord.id} marcado como Listo para retiro.`, "info");
            render();
          }
        });
      });

      root.querySelectorAll("[data-open-qr-val]").forEach((btn) => {
        btn.addEventListener("click", () => {
          window.FerreApp.navigate("qr_validation", btn.dataset.openQrVal);
        });
      });

      root.querySelectorAll("[data-deliv-route]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ord = state.orders.find((o) => o.id === btn.dataset.delivRoute);
          if (ord) {
            ord.status = "En ruta";
            ord.carrier = "Camión FerreExpress #07 - Chofer Carlos Bravo (Ficticio)";
            C.saveState();
            C.addAuditLog("Logística", `Despacho ${ord.id} en ruta`, `Asignado a ${ord.carrier}.`, "Permitido");
            window.FerreApp.showToast(`Pedido ${ord.id} despachado a ruta.`, "info");
            render();
          }
        });
      });

      root.querySelectorAll("[data-deliv-done]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ord = state.orders.find((o) => o.id === btn.dataset.delivDone);
          if (ord) {
            ord.status = "Entregado";
            ord.deliveredAt = C.nowIso();
            ord.deliveredBy = C.getCurrentUser().name;
            C.saveState();
            C.addAuditLog("Logística", `Despacho ${ord.id} entregado`, `Entrega domiciliaria confirmada en ${ord.address} (sin QR de patio).`, "Permitido");
            window.FerreApp.showToast(`Entrega a domicilio de ${ord.id} confirmada.`, "success");
            render();
          }
        });
      });
    });
  }

  render();
};

/* ==========================================================================
   2. VALIDAR RETIRO DE MATERIALES <<include>> AUTORIZAR ENTREGA MEDIANTE QR
   ========================================================================== */
window.FerreViews.renderQrValidation = function (initialToken = "") {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("AUTHORIZE_QR_DELIVERY", "Validar retiro de materiales y autorizar entrega QR", "Patio Constructor");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const state = C.getState();
  let scannedToken = initialToken;
  let foundOrder = initialToken ? state.orders.find((o) => o.deliveryType === "retiro" && o.qrToken === initialToken) || null : null;
  let errorMsg = "";

  function render() {
    const pendingPickups = state.orders.filter((o) => o.deliveryType === "retiro" && !o.qrValidated);

    const html = `
      <div class="flow-trace-strip">
        <span class="flow-chip active-ok">Operación Patio Constructor: Validar retiro de materiales</span>
        <span class="flow-chip active-ok">Obligatorio incluido: Autorizar entrega mediante código QR</span>
      </div>

      <div class="grid-asymmetric-rev">
        <!-- Escáner QR Simulado -->
        <section class="scanner-box">
          <h2 style="margin:0 0 6px;font-size:17px;">Lector QR &mdash; Patio Constructor</h2>
          <p class="text-xs" style="color:#CBD5E1;margin:0 0 14px;">
            Escanea el código QR del comprobante del cliente o selecciona un pedido pendiente de la cola para simular la lectura.
          </p>

          <form id="qr-scan-form">
            <div class="form-group">
              <label for="qr-token-input">Código / Token QR del pedido</label>
              <input type="text" id="qr-token-input" placeholder="Ej: FE-QR-SUC01-1001-A7F2" value="${C.escapeHtml(scannedToken)}" required>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Escanear y Verificar QR</button>
          </form>

          ${errorMsg ? `<div class="alert alert-danger mt-2" style="margin-bottom:0;">${C.escapeHtml(errorMsg)}</div>` : ""}

          <div class="mt-3" style="padding-top:14px;border-top:1px solid rgba(255,255,255,0.14);">
            <div class="text-xs fw-700 mb-1" style="color:#FDBA74;">Pedidos pendientes disponibles para simular lectura QR:</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${pendingPickups.length ? pendingPickups.map((o) => `
                <button type="button" class="btn btn-outline-light btn-xs" style="justify-content:space-between;" data-sim-scan="${C.escapeHtml(o.qrToken)}">
                  <span>${C.escapeHtml(o.id)} (${C.escapeHtml(o.branchId)})</span>
                  <span class="mono">${C.escapeHtml(o.qrToken)}</span>
                </button>
              `).join("") : `<span class="text-xs" style="color:#94A3B8;">Todos los pedidos actuales ya fueron validados.</span>`}
            </div>
          </div>
        </section>

        <!-- Resultado de Validación y Autorización de Salida -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Verificación de Materiales y Autorización de Salida</h2>
              <p class="card-subtitle">Confirma bultos y autoriza el retiro físico en patio</p>
            </div>
          </div>

          ${foundOrder ? `
            <div class="grid-2 mb-2" style="align-items:center;">
              <div class="qr-card">
                ${C.renderQrSvg(foundOrder.qrToken, 140)}
                <div class="qr-code-tag">${C.escapeHtml(foundOrder.qrToken)}</div>
              </div>
              <div>
                <div class="mb-1"><span class="badge ${foundOrder.qrValidated ? "badge-success" : "badge-orange"}">${foundOrder.qrValidated ? "ENTREGA YA AUTORIZADA" : "QR VÁLIDO - PENDIENTE DE ENTREGA"}</span></div>
                <div class="fw-700" style="font-size:16px;color:var(--navy-900);">${C.escapeHtml(foundOrder.id)}</div>
                <div class="text-sm"><strong>Cliente:</strong> ${C.escapeHtml(foundOrder.clientName)}</div>
                <div class="text-xs text-muted"><strong>RUT:</strong> ${C.escapeHtml(foundOrder.clientRut)}</div>
                <div class="text-xs text-muted"><strong>Sucursal:</strong> ${C.escapeHtml(foundOrder.branchName)}</div>
                <div class="text-xs text-muted"><strong>Pago verificado:</strong> ${C.escapeHtml(foundOrder.paymentMethod)} (${C.escapeHtml(foundOrder.authCode)})</div>
                <div class="mt-1 currency">${C.formatCLP(foundOrder.total)}</div>
              </div>
            </div>

            <div class="table-wrap mb-2">
              <table>
                <thead><tr><th>Código</th><th>Material a Entregar</th><th class="text-center">Cantidad</th><th class="text-center">Control</th></tr></thead>
                <tbody>
                  ${foundOrder.items.map((it) => `
                    <tr>
                      <td class="mono fw-700">${C.escapeHtml(it.code)}</td>
                      <td>${C.escapeHtml(it.name)}</td>
                      <td class="text-center mono fw-700">${it.qty}</td>
                      <td class="text-center"><span class="badge badge-success">Verificado</span></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            ${!foundOrder.qrValidated ? `
              <div class="form-group">
                <label for="qr-receiver-rut">RUT de quien retira en patio (validación presencial)</label>
                <input type="text" id="qr-receiver-rut" value="${C.escapeHtml(foundOrder.clientRut)}">
              </div>
              <button type="button" id="qr-authorize-release-btn" class="btn btn-success btn-lg btn-block">
                Autorizar Entrega de Materiales mediante QR
              </button>
            ` : `
              <div class="alert alert-success" style="margin-bottom:0;">
                <strong>Entrega autorizada</strong> el ${C.formatDateTime(foundOrder.qrValidatedAt)} por ${C.escapeHtml(foundOrder.qrValidatedBy)}.
              </div>
            `}
          ` : `
            <div class="empty-state">
              <p class="fw-600" style="color:var(--navy-900);">Ningún código QR cargado aún</p>
              <p class="text-xs">Ingresa un código QR o haz clic en uno de los pedidos pendientes a la izquierda para simular el escaneo en Patio Constructor.</p>
            </div>
          `}
        </section>
      </div>
    `;

    window.FerreApp.mount(html, (root) => {
      root.querySelector("#qr-scan-form").addEventListener("submit", (e) => {
        e.preventDefault();
        scannedToken = root.querySelector("#qr-token-input").value.trim().toUpperCase();
        const match = state.orders.find((o) => o.qrToken.toUpperCase() === scannedToken);
        if (!match) {
          foundOrder = null;
          errorMsg = `El token QR "${scannedToken}" no corresponde a ningún pedido registrado.`;
          C.addAuditLog("Patio Constructor", "Lectura QR inválida", `Token no reconocido: ${scannedToken}.`, "Denegado");
        } else if (match.deliveryType !== "retiro") {
          foundOrder = null;
          errorMsg = `El pedido ${match.id} corresponde a Despacho a Domicilio. Debe gestionarse desde el módulo Retiros y Despachos (pestaña Despacho a Domicilio).`;
          C.addAuditLog("Patio Constructor", "Intento de validación QR en despacho", `Pedido ${match.id} es despacho a domicilio, no retiro en patio.`, "Denegado");
        } else {
          foundOrder = match;
          errorMsg = "";
        }
        render();
      });

      root.querySelectorAll("[data-sim-scan]").forEach((btn) => {
        btn.addEventListener("click", () => {
          scannedToken = btn.dataset.simScan;
          foundOrder = state.orders.find((o) => o.deliveryType === "retiro" && o.qrToken === scannedToken) || null;
          errorMsg = "";
          render();
        });
      });

      const authBtn = root.querySelector("#qr-authorize-release-btn");
      if (authBtn && foundOrder) {
        authBtn.addEventListener("click", () => {
          const receiverRut = root.querySelector("#qr-receiver-rut").value.trim();
          if (!C.validateRut(receiverRut)) {
            window.FerreApp.showToast("Ingresa un RUT válido de quien retira los materiales.", "danger");
            return;
          }
          foundOrder.qrValidated = true;
          foundOrder.qrValidatedAt = C.nowIso();
          foundOrder.qrValidatedBy = C.getCurrentUser().name;
          foundOrder.status = "Entregado";
          C.saveState();
          C.addAuditLog("Patio Constructor", `Entrega QR autorizada (${foundOrder.id})`, `Token ${foundOrder.qrToken} validado para retiro por RUT ${receiverRut}.`, "Permitido");
          window.FerreApp.showToast(`Salida de materiales autorizada para ${foundOrder.id}.`, "success");
          render();
        });
      }
    });
  }

  render();
};

/* ==========================================================================
   3. CONSULTA DE ESTADOS DE PEDIDOS (CLIENTE FINAL)
   ========================================================================== */
window.FerreViews.renderOrders = function () {
  const C = window.FerreCore;
  const auth = C.verifyRoleAuthorization("TRACK_OWN_ORDERS", "Consultar estados de pedidos", "Pedidos");
  if (!auth.ok) {
    window.FerreApp.showToast(auth.message, "danger");
    window.FerreApp.navigate("dashboard");
    return;
  }

  const user = C.getCurrentUser();
  const orders = C.getOrdersForUser(user);

  const html = `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Mis Pedidos y Seguimiento en Tiempo Real</h2>
          <p class="card-subtitle">Consulta exclusivamente tus retiros en tienda, despachos a domicilio y códigos QR personales</p>
        </div>
        <span class="badge badge-orange">${orders.length} pedido(s)</span>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Fecha</th>
              <th>Modalidad</th>
              <th>Sucursal / Destino</th>
              <th class="text-right">Total CLP</th>
              <th class="text-center">Estado</th>
              <th class="text-center">Comprobante</th>
            </tr>
          </thead>
          <tbody>
            ${orders.length ? orders.map((o) => {
              const badgeCls = o.status === "Entregado" ? "badge-success" : o.status === "En ruta" ? "badge-orange" : "badge-info";
              return `
                <tr>
                  <td class="mono fw-700">${C.escapeHtml(o.id)}</td>
                  <td class="text-xs">${C.formatDateTime(o.createdAt)}</td>
                  <td><span class="badge badge-navy">${o.deliveryType === "retiro" ? "Retiro en Tienda" : "Despacho"}</span></td>
                  <td>
                    <div class="fw-600 text-xs">${C.escapeHtml(o.branchName)}</div>
                    <div class="text-xs text-muted">${C.escapeHtml(o.address)}</div>
                  </td>
                  <td class="text-right currency">${C.formatCLP(o.total)}</td>
                  <td class="text-center"><span class="badge ${badgeCls}">${C.escapeHtml(o.status)}</span></td>
                  <td class="text-center">
                    <button type="button" class="btn btn-secondary btn-xs" data-show-order-qr="${C.escapeHtml(o.id)}">${o.deliveryType === "retiro" ? "Ver QR / Detalle" : "Ver Seguimiento"}</button>
                  </td>
                </tr>
              `;
            }).join("") : `<tr><td colspan="7" class="text-center text-muted">Aún no registras pedidos online.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>
  `;

  window.FerreApp.mount(html, (root) => {
    root.querySelectorAll("[data-show-order-qr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ord = orders.find((o) => o.id === btn.dataset.showOrderQr);
        if (!ord) return;
        const isPickup = ord.deliveryType === "retiro";
        window.FerreApp.openModal(`
          <div class="modal-header">
            <h3>${isPickup ? "Detalle y QR de Retiro" : "Seguimiento de Despacho a Domicilio"} &mdash; ${C.escapeHtml(ord.id)}</h3>
            <button type="button" class="btn-ghost-light" data-close-modal>&times;</button>
          </div>
          <div class="modal-body">
            ${isPickup ? `
              <div class="qr-card mb-2">
                ${C.renderQrSvg(ord.qrToken, 152)}
                <div class="qr-code-tag">${C.escapeHtml(ord.qrToken)}</div>
                <div class="mt-1"><span class="badge ${ord.qrValidated ? "badge-success" : "badge-info"}">${ord.qrValidated ? "Entrega autorizada mediante QR en Patio Constructor" : "Presenta este QR al retirar en Patio Constructor"}</span></div>
              </div>
            ` : `
              <div class="alert ${ord.status === "Entregado" ? "alert-success" : "alert-info"} mb-2">
                <strong>${ord.status === "Entregado" ? "Entrega a domicilio confirmada" : "Despacho a domicilio en seguimiento"}</strong><br>
                Dirección: ${C.escapeHtml(ord.address)}<br>
                Transporte: ${C.escapeHtml(ord.carrier)}
                ${ord.deliveredAt ? `<br>Entregado el: ${C.formatDateTime(ord.deliveredAt)}` : ""}
              </div>
            `}
            <div class="totals-box" style="margin-bottom:0;">
              <div class="totals-line"><span>Estado actual</span><strong>${C.escapeHtml(ord.status)}</strong></div>
              <div class="totals-line"><span>Modalidad</span><span>${isPickup ? "Retiro en tienda" : "Despacho a domicilio"}</span></div>
              <div class="totals-line"><span>Ventana / Horario</span><span>${C.escapeHtml(ord.deliveryWindow)}</span></div>
              <div class="totals-line"><span>Pago</span><span>${C.escapeHtml(ord.paymentMethod)} (${C.escapeHtml(ord.authCode)})</span></div>
              <div class="totals-line grand-total"><span>Total CLP</span><span class="mono">${C.formatCLP(ord.total)}</span></div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary" data-close-modal>Cerrar</button>
          </div>
        `);
      });
    });
  });
};
