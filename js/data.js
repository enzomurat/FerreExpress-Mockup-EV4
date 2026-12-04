/* ==========================================================================
   FerreExpress | Datos Ficticios Semilla para Prototipo Interactivo
   Precios en Pesos Chilenos (CLP, IVA 19% incluido) y 12 Sucursales.
   ========================================================================== */

window.FerreData = (function () {
  const BRANCHES = [
    { id: "SUC-01", name: "Sucursal 01 - Casa Matriz Central", zone: "Zona Centro", address: "Av. Central Ficticia 1010", status: "Activa" },
    { id: "SUC-02", name: "Sucursal 02 - Sector Norte", zone: "Zona Norte", address: "Av. Norte Industrial 2040", status: "Activa" },
    { id: "SUC-03", name: "Sucursal 03 - Sector Sur", zone: "Zona Sur", address: "Av. Sur Comercial 3150", status: "Activa" },
    { id: "SUC-04", name: "Sucursal 04 - Sector Oriente", zone: "Zona Oriente", address: "Av. Oriente Plaza 4220", status: "Activa" },
    { id: "SUC-05", name: "Sucursal 05 - Sector Poniente", zone: "Zona Poniente", address: "Av. Poniente Parque 5090", status: "Activa" },
    { id: "SUC-06", name: "Sucursal 06 - Parque Industrial", zone: "Zona Industrial", address: "Camino Logístico 6100", status: "Activa" },
    { id: "SUC-07", name: "Sucursal 07 - Puerto Comercial", zone: "Zona Costera", address: "Av. Puerto Mercante 7300", status: "Activa" },
    { id: "SUC-08", name: "Sucursal 08 - Valle Central", zone: "Zona Valle", address: "Ruta del Valle 8450", status: "Activa" },
    { id: "SUC-09", name: "Sucursal 09 - Cordillera", zone: "Zona Precordillera", address: "Av. Cumbre 9120", status: "Activa" },
    { id: "SUC-10", name: "Sucursal 10 - Costanera", zone: "Zona Litoral", address: "Paseo Costanera 1040", status: "Activa" },
    { id: "SUC-11", name: "Sucursal 11 - Estación Central", zone: "Zona Ferroviaria", address: "Av. Ferrocarril 1180", status: "Activa" },
    { id: "SUC-12", name: "Sucursal 12 - Terminal Austral", zone: "Zona Austral", address: "Av. Austral 1290", status: "Activa" }
  ];

  const INITIAL_PRODUCTS = [
    { code: "FER-001", name: "Martillo Carpintero Uña Curva 16oz Stanley", category: "Herramientas Manuales", price: 8990, baseStock: 42, minStock: 15, unit: "Unidad" },
    { code: "FER-002", name: "Taladro Percutor 650W 13mm Bauker", category: "Herramientas Eléctricas", price: 39990, baseStock: 26, minStock: 12, unit: "Unidad" },
    { code: "FER-003", name: "Clavos Corrientes 2-1/2 Pulgadas (Bolsa 1 kg)", category: "Fijaciones", price: 3490, baseStock: 95, minStock: 30, unit: "Bolsa" },
    { code: "FER-004", name: "Tornillo Yeso Cartón Volcanita 6x1\" (Caja 100u)", category: "Fijaciones", price: 2990, baseStock: 110, minStock: 35, unit: "Caja" },
    { code: "FER-005", name: "Huincha de Medir 5 Metros Cinta Acero Komelon", category: "Medición y Trazado", price: 4590, baseStock: 55, minStock: 20, unit: "Unidad" },
    { code: "FER-006", name: "Sierra Circular 7-1/4\" 1400W Bosch GKS 140", category: "Herramientas Eléctricas", price: 89990, baseStock: 10, minStock: 14, unit: "Unidad" },
    { code: "FER-007", name: "Juego Destornilladores 6 Piezas Ph/Pl Ubermann", category: "Herramientas Manuales", price: 12990, baseStock: 48, minStock: 18, unit: "Set" },
    { code: "FER-008", name: "Llave Ajustable Francesa 10 Pulgadas Cr-V", category: "Herramientas Manuales", price: 9490, baseStock: 34, minStock: 15, unit: "Unidad" },
    { code: "FER-009", name: "Disco Corte Fino Metal 4-1/2\" DeWalt DWA4511", category: "Abrasivos", price: 1890, baseStock: 160, minStock: 50, unit: "Unidad" },
    { code: "FER-010", name: "Cinta Aisladora Negra 20m Temflex 1700 3M", category: "Electricidad", price: 1490, baseStock: 120, minStock: 40, unit: "Rollo" },
    { code: "FER-011", name: "Nivel de Aluminio Torpedo Magnético 9\"", category: "Medición y Trazado", price: 5990, baseStock: 28, minStock: 15, unit: "Unidad" },
    { code: "FER-012", name: "Silicona Acética Transparente Multiuso 280ml", category: "Adhesivos y Sellantes", price: 4290, baseStock: 72, minStock: 25, unit: "Tubo" },
    { code: "FER-013", name: "Brocha Profesional Esmalte y Látex 3\" Condor", category: "Pintura y Accesorios", price: 3190, baseStock: 78, minStock: 25, unit: "Unidad" },
    { code: "FER-014", name: "Cerradura de Embutir Puerta Acceso Scanavini", category: "Cerrajería", price: 24990, baseStock: 12, minStock: 16, unit: "Unidad" },
    { code: "FER-015", name: "Carretilla Construcción Tolva Metálica 90L", category: "Construcción", price: 44990, baseStock: 9, minStock: 15, unit: "Unidad" },
    { code: "FER-016", name: "Alicate Universal 8 Pulgadas Aislado 1000V", category: "Herramientas Manuales", price: 7890, baseStock: 44, minStock: 18, unit: "Unidad" },
    { code: "FER-017", name: "Guantes de Seguridad Cabritilla Talla L", category: "Seguridad Industrial", price: 2790, baseStock: 88, minStock: 30, unit: "Par" },
    { code: "FER-018", name: "Lentes de Seguridad Transparentes Anti-rayadura", category: "Seguridad Industrial", price: 1990, baseStock: 105, minStock: 35, unit: "Unidad" },
    { code: "FER-019", name: "Lija para Madera y Pintura Grano 120 (Pliego)", category: "Abrasivos", price: 490, baseStock: 220, minStock: 60, unit: "Pliego" },
    { code: "FER-020", name: "Tubo Adhesivo de Montaje Agarre Inmediato 300g", category: "Adhesivos y Sellantes", price: 5490, baseStock: 50, minStock: 20, unit: "Tubo" }
  ];

  // Distribución determinista por las 12 sucursales (SUC-12 queda en 0 inicialmente para probar alertas de quiebre)
  function distributeStock(totalStock) {
    const weights = [0.28, 0.16, 0.11, 0.09, 0.08, 0.07, 0.06, 0.05, 0.04, 0.03, 0.03, 0.00];
    const map = {};
    let assigned = 0;
    BRANCHES.forEach((b, idx) => {
      const qty = Math.floor(totalStock * weights[idx]);
      map[b.id] = qty;
      assigned += qty;
    });
    let remainder = totalStock - assigned;
    let i = 0;
    while (remainder > 0) {
      const bid = BRANCHES[i % (BRANCHES.length - 1)].id;
      map[bid] += 1;
      remainder -= 1;
      i += 1;
    }
    return map;
  }

  // Perfiles y Matriz RBAC alineada a Mínimo Privilegio y Generalización UML
  const ROLES = {
    cliente: {
      id: "cliente",
      name: "Cliente final",
      shortName: "Cliente",
      inherits: null,
      description: "Compra online, cotizaciones, retiro o despacho, crédito constructor y fidelización B2B.",
      modules: ["dashboard", "ecommerce", "quotes", "credit_b2b", "orders"],
      permissions: [
        "AUTH_LOGIN",
        "ONLINE_BUY",
        "VALIDATE_STOCK",
        "PAY_ELECTRONIC",
        "CHOOSE_PICKUP",
        "CHOOSE_DELIVERY",
        "CREATE_QUOTE",
        "MANAGE_CREDIT_CLIENT",
        "VALIDATE_CREDIT_LIMIT",
        "MANAGE_B2B_LOYALTY",
        "TRACK_OWN_ORDERS"
      ]
    },
    cajero: {
      id: "cajero",
      name: "Cajero",
      shortName: "Cajero",
      inherits: "Personal de FerreExpress",
      description: "Operación de punto de venta (POS), cobros, descuentos autorizados, pagos electrónicos y emisión de DTE.",
      modules: ["dashboard", "pos"],
      permissions: [
        "AUTH_LOGIN",
        "POS_SELL",
        "VALIDATE_STOCK",
        "APPLY_DISCOUNT",
        "VALIDATE_CREDIT_LIMIT",
        "PAY_ELECTRONIC",
        "EMIT_DTE"
      ]
    },
    vendedor: {
      id: "vendedor",
      name: "Vendedor de salón",
      shortName: "Vendedor",
      inherits: "Personal de FerreExpress",
      description: "Atención en mesón, ventas POS asistidas, cotizaciones, consulta de stock entre las 12 sucursales y fidelización B2B.",
      modules: ["dashboard", "pos", "stock_lookup", "quotes", "credit_b2b"],
      permissions: [
        "AUTH_LOGIN",
        "POS_SELL",
        "VALIDATE_STOCK",
        "APPLY_DISCOUNT",
        "VALIDATE_CREDIT_LIMIT",
        "PAY_ELECTRONIC",
        "EMIT_DTE",
        "VIEW_MULTIBRANCH_STOCK",
        "CREATE_QUOTE",
        "MANAGE_B2B_LOYALTY",
        "VIEW_CREDIT_LIMIT"
      ]
    },
    abastecimiento: {
      id: "abastecimiento",
      name: "Encargado de abastecimiento y compras",
      shortName: "Abastecimiento",
      inherits: "Personal de FerreExpress",
      description: "Stock de las 12 sucursales, sincronización omnicanal, alertas de bajo stock, proveedores y órdenes de abastecimiento.",
      modules: ["dashboard", "inventory", "suppliers"],
      permissions: [
        "AUTH_LOGIN",
        "VIEW_MULTIBRANCH_STOCK",
        "SYNC_INVENTORY",
        "VIEW_LOW_STOCK",
        "MANAGE_SUPPLIERS",
        "MANAGE_SUPPLY_ORDERS"
      ]
    },
    despacho: {
      id: "despacho",
      name: "Supervisor de despacho y patio constructor",
      shortName: "Despacho y Patio",
      inherits: "Personal de FerreExpress",
      description: "Gestión de retiros en tienda, programación de despachos a domicilio y validación de retiro de materiales mediante QR.",
      modules: ["dashboard", "logistics", "qr_validation"],
      permissions: [
        "AUTH_LOGIN",
        "MANAGE_PICKUP",
        "MANAGE_DELIVERY",
        "VALIDATE_MATERIAL_PICKUP",
        "AUTHORIZE_QR_DELIVERY",
        "TRACK_ALL_ORDERS"
      ]
    },
    admin: {
      id: "admin",
      name: "Administrador",
      shortName: "Administrador",
      inherits: "Personal de FerreExpress",
      description: "Gobierno comercial de precios y promociones, registro de usuarios con control de autorización, matriz RBAC y auditoría.",
      modules: ["dashboard", "pricing", "users", "audit"],
      permissions: [
        "AUTH_LOGIN",
        "MANAGE_PRICING_PROMOS",
        "REGISTER_USERS",
        "VERIFY_ROLE_AUTH",
        "VIEW_AUDIT_LOGS",
        "VIEW_RBAC_MATRIX"
      ]
    }
  };

  // Credenciales 100% ficticias exclusivas para demostración académica
  const INITIAL_USERS = [
    {
      id: "USR-001",
      name: "Camila Rojas Morales",
      email: "cliente.demo@ferreexpress.cl",
      passwordDemo: "Cliente#2026!",
      role: "cliente",
      branchId: "SUC-01",
      company: "Constructora Andes Sur Ltda. (Ficticia)",
      rut: "76.543.210-K",
      status: "Activo",
      createdAt: "2026-10-15T09:15:00"
    },
    {
      id: "USR-002",
      name: "Diego Paredes Fuentes",
      email: "cajero.demo@ferreexpress.cl",
      passwordDemo: "Cajero#2026!",
      role: "cajero",
      branchId: "SUC-01",
      company: "FerreExpress Sucursal 01",
      rut: "18.412.330-5",
      status: "Activo",
      createdAt: "2026-10-15T09:20:00"
    },
    {
      id: "USR-003",
      name: "Valentina Soto Herrera",
      email: "vendedor.demo@ferreexpress.cl",
      passwordDemo: "Vendedor#2026!",
      role: "vendedor",
      branchId: "SUC-02",
      company: "FerreExpress Sucursal 02",
      rut: "19.205.844-1",
      status: "Activo",
      createdAt: "2026-10-16T10:00:00"
    },
    {
      id: "USR-004",
      name: "Matías Vega Contreras",
      email: "abastecimiento.demo@ferreexpress.cl",
      passwordDemo: "Compras#2026!",
      role: "abastecimiento",
      branchId: "SUC-06",
      company: "FerreExpress Centro Distribución",
      rut: "17.654.992-8",
      status: "Activo",
      createdAt: "2026-10-16T11:30:00"
    },
    {
      id: "USR-005",
      name: "Rodrigo Muñoz Lagos",
      email: "despacho.demo@ferreexpress.cl",
      passwordDemo: "Patio#2026!",
      role: "despacho",
      branchId: "SUC-01",
      company: "FerreExpress Patio Constructor",
      rut: "16.883.120-3",
      status: "Activo",
      createdAt: "2026-10-17T08:45:00"
    },
    {
      id: "USR-006",
      name: "Fernanda Alarcón Díaz",
      email: "admin.demo@ferreexpress.cl",
      passwordDemo: "Admin#2026!",
      role: "admin",
      branchId: "SUC-01",
      company: "FerreExpress Casa Matriz",
      rut: "15.920.411-9",
      status: "Activo",
      createdAt: "2026-10-14T08:00:00"
    }
  ];

  const INITIAL_SUPPLIERS = [
    { id: "PRV-01", name: "Distribuidora Aceros del Pacífico SpA", rut: "77.120.450-2", category: "Herramientas Manuales y Construcción", leadTimeDays: 2, contact: "ventas@acerospacifico.demo", status: "Activo" },
    { id: "PRV-02", name: "ElectroHerramientas Cordillera S.A.", rut: "76.890.311-4", category: "Herramientas Eléctricas y Electricidad", leadTimeDays: 3, contact: "pedidos@ehcordillera.demo", status: "Activo" },
    { id: "PRV-03", name: "Fijaciones y Abrasivos del Sur Ltda.", rut: "78.441.209-K", category: "Fijaciones y Abrasivos", leadTimeDays: 1, contact: "contacto@fijacionessur.demo", status: "Activo" },
    { id: "PRV-04", name: "Seguridad Industrial BioBío SpA", rut: "77.654.100-7", category: "Seguridad Industrial y Sellantes", leadTimeDays: 2, contact: "abastecimiento@seguridadbiobio.demo", status: "Activo" }
  ];

  const INITIAL_SUPPLY_ORDERS = [
    {
      id: "OC-2026-001",
      supplierId: "PRV-02",
      supplierName: "ElectroHerramientas Cordillera S.A.",
      branchId: "SUC-01",
      productCode: "FER-006",
      productName: "Sierra Circular 7-1/4\" 1400W Bosch GKS 140",
      quantity: 12,
      unitCost: 62000,
      totalCost: 744000,
      status: "En tránsito",
      createdAt: "2026-11-30T10:15:00",
      createdBy: "Matías Vega Contreras"
    },
    {
      id: "OC-2026-002",
      supplierId: "PRV-01",
      supplierName: "Distribuidora Aceros del Pacífico SpA",
      branchId: "SUC-12",
      productCode: "FER-015",
      productName: "Carretilla Construcción Tolva Metálica 90L",
      quantity: 10,
      unitCost: 31500,
      totalCost: 315000,
      status: "Pendiente",
      createdAt: "2026-12-01T14:40:00",
      createdBy: "Matías Vega Contreras"
    }
  ];

  const INITIAL_PROMOTIONS = [
    { id: "PROMO-01", code: "OBRA10", title: "Descuento Constructor 10%", type: "percent", value: 10, minAmount: 25000, scope: "Toda la tienda", active: true, validUntil: "2026-12-31" },
    { id: "PROMO-02", code: "HERRA15", title: "Semana Herramientas Eléctricas", type: "percent", value: 15, minAmount: 35000, scope: "Herramientas Eléctricas", active: true, validUntil: "2026-12-20" },
    { id: "PROMO-03", code: "DESPACHO5K", title: "Bono $5.000 sobre $60.000", type: "fixed", value: 5000, minAmount: 60000, scope: "Compras sobre $60.000", active: true, validUntil: "2026-12-31" }
  ];

  const INITIAL_CREDIT_ACCOUNTS = [
    {
      id: "CRED-001",
      rut: "76.543.210-K",
      clientName: "Constructora Andes Sur Ltda. (Ficticia)",
      contactEmail: "cliente.demo@ferreexpress.cl",
      creditLimit: 2500000,
      usedCredit: 680000,
      dueDays: 30,
      tier: "Oro B2B",
      status: "Vigente",
      points: 4850,
      history: [
        { date: "2026-11-22", ref: "DTE-33-001014", amount: 420000, type: "Cargo", note: "Compra materiales obra norte" },
        { date: "2026-11-28", ref: "DTE-33-001021", amount: 260000, type: "Cargo", note: "Fijaciones y herramientas" }
      ]
    },
    {
      id: "CRED-002",
      rut: "77.309.812-4",
      clientName: "Ingeniería y Obras Valle Verde SpA (Ficticia)",
      contactEmail: "obras@valleverde.demo",
      creditLimit: 1200000,
      usedCredit: 1050000,
      dueDays: 30,
      tier: "Plata B2B",
      status: "Vigente",
      points: 2140,
      history: [
        { date: "2026-11-25", ref: "DTE-33-001019", amount: 1050000, type: "Cargo", note: "Pedido estructural patio" }
      ]
    },
    {
      id: "CRED-003",
      rut: "78.110.504-9",
      clientName: "Maestranza Austral Hermanos Ltda. (Ficticia)",
      contactEmail: "finanzas@maestranzaaustral.demo",
      creditLimit: 800000,
      usedCredit: 800000,
      dueDays: 30,
      tier: "Bronce B2B",
      status: "Cupo Agotado",
      points: 890,
      history: [
        { date: "2026-11-18", ref: "DTE-33-001009", amount: 800000, type: "Cargo", note: "Equipamiento industrial" }
      ]
    }
  ];

  const INITIAL_QUOTES = [
    {
      id: "COT-2026-001",
      clientName: "Constructora Andes Sur Ltda. (Ficticia)",
      clientRut: "76.543.210-K",
      branchId: "SUC-01",
      createdBy: "Valentina Soto Herrera",
      createdAt: "2026-11-29T11:20:00",
      validUntil: "2026-12-14",
      status: "Vigente",
      discountPercent: 5,
      items: [
        { code: "FER-002", name: "Taladro Percutor 650W 13mm Bauker", qty: 2, unitPrice: 39990 },
        { code: "FER-009", name: "Disco Corte Fino Metal 4-1/2\" DeWalt DWA4511", qty: 10, unitPrice: 1890 }
      ],
      subtotalNeto: 78924,
      iva: 14996,
      total: 93920
    }
  ];

  const INITIAL_ORDERS = [
    {
      id: "PED-2026-1001",
      userId: "USR-001",
      channel: "Compra Online",
      deliveryType: "retiro",
      branchId: "SUC-01",
      branchName: "Sucursal 01 - Casa Matriz Central",
      clientName: "Camila Rojas Morales",
      clientEmail: "cliente.demo@ferreexpress.cl",
      clientRut: "76.543.210-K",
      address: "Retiro en Patio Constructor - Sucursal 01",
      deliveryWindow: "Hoy 14:00 - 18:00",
      carrier: "Patio Constructor Interno",
      paymentMethod: "Transbank Webpay Débito",
      authCode: "TBK-849201",
      qrToken: "FE-QR-SUC01-1001-A7F2",
      qrValidated: false,
      qrValidatedAt: null,
      qrValidatedBy: null,
      deliveredAt: null,
      deliveredBy: null,
      status: "Listo para retiro",
      createdAt: "2026-12-01T16:10:00",
      items: [
        { code: "FER-001", name: "Martillo Carpintero Uña Curva 16oz Stanley", qty: 2, unitPrice: 8990 },
        { code: "FER-004", name: "Tornillo Yeso Cartón Volcanita 6x1\" (Caja 100u)", qty: 4, unitPrice: 2990 }
      ],
      neto: 25160,
      iva: 4780,
      shippingCost: 0,
      total: 29940
    },
    {
      id: "PED-2026-1002",
      userId: "USR-001",
      channel: "Compra Online",
      deliveryType: "despacho",
      branchId: "SUC-02",
      branchName: "Sucursal 02 - Sector Norte",
      clientName: "Camila Rojas Morales",
      clientEmail: "cliente.demo@ferreexpress.cl",
      clientRut: "76.543.210-K",
      address: "Obra Edificio Norte 450, Bodega 2 (Dirección Ficticia)",
      deliveryWindow: "Mañana 09:00 - 13:00",
      carrier: "Camión FerreExpress #04 - Chofer Luis Tapia (Ficticio)",
      paymentMethod: "Transbank Webpay Crédito",
      authCode: "TBK-902318",
      qrToken: "FE-QR-SUC02-1002-C9B4",
      qrValidated: false,
      qrValidatedAt: null,
      qrValidatedBy: null,
      deliveredAt: null,
      deliveredBy: null,
      status: "En ruta",
      createdAt: "2026-12-01T18:30:00",
      items: [
        { code: "FER-015", name: "Carretilla Construcción Tolva Metálica 90L", qty: 1, unitPrice: 44990 },
        { code: "FER-017", name: "Guantes de Seguridad Cabritilla Talla L", qty: 5, unitPrice: 2790 }
      ],
      neto: 53723,
      iva: 10207,
      shippingCost: 4990,
      total: 63930
    },
    {
      id: "PED-2026-1003",
      userId: "USR-EXT-002",
      channel: "Compra Online",
      deliveryType: "retiro",
      branchId: "SUC-01",
      branchName: "Sucursal 01 - Casa Matriz Central",
      clientName: "Ingeniería y Obras Valle Verde SpA (Ficticia)",
      clientEmail: "obras@valleverde.demo",
      clientRut: "77.309.812-4",
      address: "Retiro en Patio Constructor - Sucursal 01",
      deliveryWindow: "Hoy 11:00 - 15:00",
      carrier: "Patio Constructor Interno",
      paymentMethod: "Transbank Webpay Débito",
      authCode: "TBK-771402",
      qrToken: "FE-QR-SUC01-1003-D4E8",
      qrValidated: false,
      qrValidatedAt: null,
      qrValidatedBy: null,
      deliveredAt: null,
      deliveredBy: null,
      status: "Listo para retiro",
      createdAt: "2026-12-02T09:05:00",
      items: [
        { code: "FER-002", name: "Taladro Percutor 650W 13mm Bauker", qty: 1, unitPrice: 39990 },
        { code: "FER-018", name: "Lentes de Seguridad Transparentes Anti-rayadura", qty: 3, unitPrice: 1990 }
      ],
      neto: 38622,
      iva: 7338,
      shippingCost: 0,
      total: 45960
    }
  ];

  const INITIAL_SALES = [
    {
      folio: "DTE-39-001041",
      dteType: "Boleta Electrónica (Tipo 39)",
      branchId: "SUC-01",
      cashier: "Diego Paredes Fuentes",
      clientName: "Cliente Presencial",
      clientRut: "Sin RUT (Consumidor Final)",
      timestamp: "2026-12-02T09:32:00",
      paymentMethod: "Transbank Débito",
      authCode: "TBK-551290",
      discountApplied: 0,
      neto: 18042,
      iva: 3428,
      total: 21470,
      amountPaid: 21470,
      change: 0,
      items: [
        { code: "FER-001", name: "Martillo Carpintero Uña Curva 16oz Stanley", qty: 1, unitPrice: 8990 },
        { code: "FER-007", name: "Juego Destornilladores 6 Piezas Ph/Pl Ubermann", qty: 1, unitPrice: 12480 }
      ]
    },
    {
      folio: "DTE-33-001042",
      dteType: "Factura Electrónica (Tipo 33)",
      branchId: "SUC-02",
      cashier: "Valentina Soto Herrera",
      clientName: "Constructora Andes Sur Ltda. (Ficticia)",
      clientRut: "76.543.210-K",
      timestamp: "2026-12-02T10:15:00",
      paymentMethod: "Crédito Constructor",
      authCode: "CRED-OK-3041",
      discountApplied: 8999,
      neto: 68059,
      iva: 12932,
      total: 80991,
      amountPaid: 80991,
      change: 0,
      items: [
        { code: "FER-006", name: "Sierra Circular 7-1/4\" 1400W Bosch GKS 140", qty: 1, unitPrice: 89990 }
      ]
    }
  ];

  const INITIAL_AUDIT_LOGS = [
    { id: "AUD-1001", timestamp: "2026-12-02T08:45:00", actor: "Fernanda Alarcón Díaz", role: "Administrador", module: "Seguridad", action: "Inicio de sesión verificado", detail: "Autenticación de credenciales aprobada en SUC-01.", result: "Permitido" },
    { id: "AUD-1002", timestamp: "2026-12-02T09:10:00", actor: "Matías Vega Contreras", role: "Encargado de abastecimiento y compras", module: "Inventario", action: "Sincronización multitienda", detail: "Inventario consolidado entre las 12 sucursales.", result: "Permitido" },
    { id: "AUD-1003", timestamp: "2026-12-02T09:32:00", actor: "Diego Paredes Fuentes", role: "Cajero", module: "Ventas POS", action: "Emisión DTE-39-001041", detail: "Pago aprobado vía Transbank y boleta emitida en SII simulado.", result: "Permitido" },
    { id: "AUD-1004", timestamp: "2026-12-02T10:02:00", actor: "Diego Paredes Fuentes", role: "Cajero", module: "Seguridad", action: "Intento de acceso restringido", detail: "Bloqueo preventivo por mínimo privilegio al módulo de registro de usuarios.", result: "Denegado" }
  ];

  function createFreshState() {
    const products = INITIAL_PRODUCTS.map((p) => {
      const branchStock = distributeStock(p.baseStock);
      const totalStock = Object.values(branchStock).reduce((a, b) => a + b, 0);
      return {
        code: p.code,
        name: p.name,
        category: p.category,
        price: p.price,
        minStock: p.minStock,
        unit: p.unit,
        branchStock,
        totalStock
      };
    });

    return {
      version: "1.0.0",
      lastSyncAt: "2026-12-02T10:30:00",
      activeBranchId: "SUC-01",
      branches: JSON.parse(JSON.stringify(BRANCHES)),
      products,
      users: JSON.parse(JSON.stringify(INITIAL_USERS)),
      suppliers: JSON.parse(JSON.stringify(INITIAL_SUPPLIERS)),
      supplyOrders: JSON.parse(JSON.stringify(INITIAL_SUPPLY_ORDERS)),
      promotions: JSON.parse(JSON.stringify(INITIAL_PROMOTIONS)),
      creditAccounts: JSON.parse(JSON.stringify(INITIAL_CREDIT_ACCOUNTS)),
      quotes: JSON.parse(JSON.stringify(INITIAL_QUOTES)),
      orders: JSON.parse(JSON.stringify(INITIAL_ORDERS)),
      sales: JSON.parse(JSON.stringify(INITIAL_SALES)),
      auditLogs: JSON.parse(JSON.stringify(INITIAL_AUDIT_LOGS)),
      counters: {
        saleFolio: 1043,
        orderNum: 1004,
        quoteNum: 2,
        supplyOrderNum: 3,
        auditNum: 1005,
        userNum: 7,
        promoNum: 4,
        supplierNum: 5
      }
    };
  }

  return {
    BRANCHES,
    ROLES,
    createFreshState
  };
})();
