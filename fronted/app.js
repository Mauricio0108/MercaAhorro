const API_BASE = "http://localhost:8081/api";
const TAX_RATE = 0.19;

const productSearchInput = document.getElementById("productSearchInput");
const clearProductSearchBtn = document.getElementById("clearProductSearchBtn");
const alertBox = document.getElementById("alertBox");
const apiStatus = document.getElementById("apiStatus");
const productsTableBody = document.getElementById("productsTableBody");
const movementsTableBody = document.getElementById("movementsTableBody");
const usersTableBody = document.getElementById("usersTableBody");
const salesHistoryBody = document.getElementById("salesHistoryBody");
const breakdownsHistoryBody = document.getElementById("breakdownsHistoryBody");
const saleDetailsBox = document.getElementById("saleDetailsBox");
const saleDetailsBody = document.getElementById("saleDetailsBody");
const saleDetailsTitle = document.getElementById("saleDetailsTitle");
const closeSaleDetailsBtn = document.getElementById("closeSaleDetailsBtn");
const saleItemsBody = document.getElementById("saleItemsBody");
const addSaleItemBtn = document.getElementById("addSaleItemBtn");
const onlyLowStockToggle = document.getElementById("onlyLowStockToggle");
const entryProductIdSelect = document.getElementById("entryProductId");
const editProductCard = document.getElementById("editProductCard");
const editProductForm = document.getElementById("editProductForm");
const editProductTitle = document.getElementById("editProductTitle");
const editProductIdInput = document.getElementById("editProductId");
const editProductNameDisplay = document.getElementById("editProductNameDisplay");
const editSalePriceInput = document.getElementById("editSalePrice");
const editMinStockInput = document.getElementById("editMinStock");
const cancelEditProductBtn = document.getElementById("cancelEditProductBtn");
const createProductForm = document.getElementById("createProductForm");
const stockEntryForm = document.getElementById("stockEntryForm");
const breakdownForm = document.getElementById("breakdownForm");
const saleForm = document.getElementById("saleForm");
const userForm = document.getElementById("userForm");
const movementTypeFilter = document.getElementById("movementTypeFilter");
const roleFilter = document.getElementById("roleFilter");
const refreshBtn = document.getElementById("refreshBtn");
const refreshMovementsBtn = document.getElementById("refreshMovementsBtn");
const refreshSalesBtn = document.getElementById("refreshSalesBtn");
const refreshBreakdownsBtn = document.getElementById("refreshBreakdownsBtn");
const refreshUsersBtn = document.getElementById("refreshUsersBtn");

let cachedProducts = [];

function formatCOP(value) {
  return `$${Number(value || 0).toLocaleString("es-CO")}`;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("es-CO");
}

function showAlert(message, type = "success") {
  alertBox.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    </div>
  `;
}

function getRoleBadge(role) {
  if (role === "ADMIN") return `<span class="badge text-bg-danger">${role}</span>`;
  if (role === "EMPLOYEE") return `<span class="badge text-bg-primary">${role}</span>`;
  return `<span class="badge text-bg-secondary">${role}</span>`;
}

function getMovementBadge(type) {
  if (type === "ENTRY") return `<span class="badge text-bg-warning text-dark">${type}</span>`;
  if (type === "EXIT") return `<span class="badge text-bg-danger">${type}</span>`;
  if (type === "BREAKDOWN_IN") return `<span class="badge text-bg-success">${type}</span>`;
  if (type === "BREAKDOWN_OUT") return `<span class="badge text-bg-primary">${type}</span>`;
  return `<span class="badge text-bg-secondary">${type}</span>`;
}

function buildProductOptions(selectedId = null) {
  if (cachedProducts.length === 0) {
    return `<option value="">Sin productos disponibles</option>`;
  }
  return cachedProducts
    .map((p) => {
      const selected = Number(selectedId) === Number(p.id) ? "selected" : "";
      return `<option value="${p.id}" data-price="${p.salePrice}" ${selected}>#${p.id} - ${p.name} (Stock: ${p.stock} | Mín: ${p.minStock} | ${formatCOP(p.salePrice)})</option>`;
    })
    .join("");
}

function syncEntryProductSelect(selectedId = null) {
  const targetId = selectedId ?? (entryProductIdSelect.value || cachedProducts[0]?.id || "");
  entryProductIdSelect.innerHTML = buildProductOptions(targetId);
}

function openEditProductForm(productId) {
  const product = cachedProducts.find((p) => Number(p.id) === Number(productId));
  if (!product) return;

  const inventoryTabBtn = document.getElementById("tab-inventory-btn");
  if (inventoryTabBtn && !inventoryTabBtn.classList.contains("active")) {
    bootstrap.Tab.getOrCreateInstance(inventoryTabBtn).show();
  }

  editProductIdInput.value = product.id;
  editProductNameDisplay.value = `#${product.id} - ${product.name}`;
  editProductTitle.textContent = `Editar Producto #${product.id} (PUT /api/products/${product.id})`;
  editSalePriceInput.value = Number(product.salePrice ?? 0);
  editMinStockInput.value = Number(product.minStock ?? 0);
  editProductCard.classList.remove("d-none");
  editProductCard.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function toggleProductActive(productId) {
  const product = cachedProducts.find((p) => Number(p.id) === Number(productId));
  if (!product) return;

  const nextActive = !(product.active !== false);
  const payload = {
    ...product,
    active: nextActive
  };

  try {
    const response = await fetch(`${API_BASE}/products/${productId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `Error HTTP ${response.status}`);
    }

    showAlert(
      `Producto #${data.id} (${data.name}) ahora está ${data.active ? "Activo" : "Inactivo"}.`
    );
    await loadProducts();
  } catch (error) {
    showAlert(`Error al cambiar estado del producto: ${error.message}`, "danger");
  }
}

function addSaleRow(defaultProductId = null, defaultQty = 1) {
  const row = document.createElement("tr");
  const initialId = defaultProductId ?? (cachedProducts[0]?.id || "");
  row.innerHTML = `
    <td>
      <select class="form-select form-select-sm sale-product-select" required>
        ${buildProductOptions(initialId)}
      </select>
    </td>
    <td>
      <input type="number" class="form-control form-control-sm sale-qty-input" value="${defaultQty}" min="1" required />
    </td>
    <td class="sale-line-subtotal fw-semibold">$0</td>
    <td class="text-center">
      <button type="button" class="btn btn-sm btn-outline-danger remove-row-btn" title="Quitar">×</button>
    </td>
  `;
  saleItemsBody.appendChild(row);
  recalculateSaleEstimate();
}

function refreshExistingSaleSelects() {
  const selects = saleItemsBody.querySelectorAll(".sale-product-select");
  selects.forEach((select) => {
    const currentVal = select.value;
    select.innerHTML = buildProductOptions(currentVal);
  });
  recalculateSaleEstimate();
}

function recalculateSaleEstimate() {
  let subtotal = 0;
  const rows = saleItemsBody.querySelectorAll("tr");

  rows.forEach((row) => {
    const select = row.querySelector(".sale-product-select");
    const qtyInput = row.querySelector(".sale-qty-input");
    const lineCell = row.querySelector(".sale-line-subtotal");

    const selectedOption = select?.selectedOptions?.[0];
    const unitPrice = Number(selectedOption?.dataset?.price || 0);
    const qty = Math.max(0, Number(qtyInput?.value || 0));
    const lineTotal = unitPrice * qty;

    subtotal += lineTotal;
    if (lineCell) {
      lineCell.textContent = formatCOP(lineTotal);
    }
  });

  const tax = Math.round(subtotal * TAX_RATE);
  const total = subtotal + tax;

  document.getElementById("estimatedSubtotal").textContent = formatCOP(subtotal);
  document.getElementById("estimatedTax").textContent = formatCOP(tax);
  document.getElementById("estimatedTotal").textContent = formatCOP(total);
}

function updateStockKpisAndTable(products) {
  let totalStock = 0;
  let lowStockCount = 0;
  let missingUnits = 0;

  products.forEach((p) => {
    const stock = Number(p.stock || 0);
    const minStock = Number(p.minStock || 0);
    totalStock += stock;
    if (stock < minStock) {
      lowStockCount += 1;
      missingUnits += (minStock - stock);
    }
  });

  document.getElementById("kpiTotalStock").textContent = totalStock.toLocaleString("es-CO");
  document.getElementById("kpiLowStockCount").textContent = lowStockCount.toLocaleString("es-CO");
  document.getElementById("kpiMissingUnits").textContent = missingUnits.toLocaleString("es-CO");

  const query = (productSearchInput?.value || "").trim().toLowerCase();

  const filtered = products.filter((p) => {
    const stock = Number(p.stock || 0);
    const minStock = Number(p.minStock || 0);
    const matchesLowStock = !onlyLowStockToggle.checked || stock < minStock;

    if (!matchesLowStock) return false;
    if (!query) return true;

    const name = String(p.name || "").toLowerCase();
    const brand = String(p.brand || "").toLowerCase();
    const category = String(p.category || "").toLowerCase();

    return name.includes(query) || brand.includes(query) || category.includes(query);
  });

  if (filtered.length === 0) {
    productsTableBody.innerHTML = `
      <tr>
        <td colspan="11" class="text-center py-4">
          ${query || onlyLowStockToggle.checked
            ? "No hay productos que coincidan con el filtro actual."
            : "No hay productos registrados."}
        </td>
      </tr>
    `;
    return;
  }

  productsTableBody.innerHTML = filtered
    .map((p) => {
      const stock = Number(p.stock || 0);
      const minStock = Number(p.minStock || 0);
      const isActive = p.active !== false;
      const needsRestock = stock < minStock;
      const missingForMin = needsRestock ? (minStock - stock) : 0;

      const stockBadge = needsRestock
        ? `<span class="badge text-bg-danger">${stock}</span>`
        : `<span class="badge text-bg-secondary">${stock}</span>`;

      const restockBadge = needsRestock
        ? `<span class="badge text-bg-danger">Falta suplir (${missingForMin})</span>`
        : `<span class="badge text-bg-success">Cubierto</span>`;

      const activeBadge = isActive
        ? `<span class="badge text-bg-success">Activo</span>`
        : `<span class="badge text-bg-secondary">Inactivo</span>`;

      const toggleBtn = isActive
        ? `<button type="button" class="btn btn-sm btn-outline-danger toggle-active-btn" data-product-id="${p.id}">Desactivar</button>`
        : `<button type="button" class="btn btn-sm btn-outline-success toggle-active-btn" data-product-id="${p.id}">Activar</button>`;

      const restockBtn = needsRestock
        ? `<button type="button" class="btn btn-sm btn-warning restock-fill-btn" data-product-id="${p.id}" data-missing="${missingForMin}">Reponer tope</button>`
        : "";

      const editBtn = `<button type="button" class="btn btn-sm btn-outline-dark edit-product-btn" data-product-id="${p.id}">Editar</button>`;

      return `
        <tr>
          <td>${p.id}</td>
          <td><strong>${p.name}</strong></td>
          <td>${p.brand}</td>
          <td>${p.category}</td>
          <td>${stockBadge}</td>
          <td>${minStock}</td>
          <td><strong>${missingForMin}</strong></td>
          <td>${restockBadge}</td>
          <td>${formatCOP(p.salePrice)}</td>
          <td>${activeBadge}</td>
          <td class="d-flex flex-wrap gap-1">${editBtn}${toggleBtn}${restockBtn}</td>
        </tr>
      `;
    })
    .join("");
}

async function loadProducts() {
  try {
    const response = await fetch(`${API_BASE}/products`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const products = await response.json();
    cachedProducts = products;

    apiStatus.className = "badge text-bg-success";
    apiStatus.textContent = "API conectada (:8081)";

    syncEntryProductSelect();

    if (saleItemsBody.children.length === 0) {
      addSaleRow(2, 5);
    } else {
      refreshExistingSaleSelects();
    }

    updateStockKpisAndTable(products);
  } catch (error) {
    apiStatus.className = "badge text-bg-danger";
    apiStatus.textContent = "API sin conexión";
    productsTableBody.innerHTML = `
      <tr>
        <td colspan="11" class="text-center text-danger py-4">
          No se pudo conectar con ${API_BASE}/products (${error.message}). Verifica que BackendApplication esté corriendo.
        </td>
      </tr>
    `;
  }
}

async function loadMovements() {
  const selectedType = movementTypeFilter.value;
  const endpoint = selectedType
    ? `${API_BASE}/movements?movementType=${encodeURIComponent(selectedType)}`
    : `${API_BASE}/movements`;

  try {
    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const movements = await response.json();

    if (movements.length === 0) {
      movementsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-3">No hay movimientos para mostrar.</td></tr>`;
      return;
    }

    const sorted = [...movements].sort((a, b) => Number(b.id) - Number(a.id));
    movementsTableBody.innerHTML = sorted
      .map((m) => `
        <tr>
          <td>#${m.id}</td>
          <td>${formatDate(m.createdAt)}</td>
          <td>${getMovementBadge(m.movementType)}</td>
          <td>${m.product?.name || `Producto #${m.product?.id ?? "-"}`}</td>
          <td><strong>${m.quantity}</strong></td>
          <td>${m.employee?.fullName || `ID ${m.employee?.id ?? "-"}`}</td>
          <td>${m.notes || "-"}</td>
        </tr>
      `)
      .join("");
  } catch (error) {
    movementsTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-danger py-3">
          Error cargando movimientos: ${error.message}
        </td>
      </tr>
    `;
  }
}

async function loadSalesHistory() {
  try {
    const response = await fetch(`${API_BASE}/sales`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const sales = await response.json();

    if (sales.length === 0) {
      salesHistoryBody.innerHTML = `<tr><td colspan="9" class="text-center py-3">No hay ventas registradas.</td></tr>`;
      return;
    }

    const sorted = [...sales].sort((a, b) => Number(b.id) - Number(a.id));
    salesHistoryBody.innerHTML = sorted
      .map((s) => `
        <tr>
          <td>#${s.id}</td>
          <td>${formatDate(s.saleDate)}</td>
          <td>${s.customer?.fullName || `ID ${s.customer?.id ?? "-"}`}</td>
          <td>${s.employee?.fullName || `ID ${s.employee?.id ?? "-"}`}</td>
          <td>${formatCOP(s.subtotal)}</td>
          <td>${formatCOP(s.tax)}</td>
          <td><strong>${formatCOP(s.total)}</strong></td>
          <td><span class="badge text-bg-success">${s.status || "COMPLETED"}</span></td>
          <td>
            <button type="button" class="btn btn-sm btn-outline-success view-sale-details-btn" data-sale-id="${s.id}">
              Ver ítems
            </button>
          </td>
        </tr>
      `)
      .join("");
  } catch (error) {
    salesHistoryBody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center text-danger py-3">
          Error cargando historial de ventas: ${error.message}
        </td>
      </tr>
    `;
  }
}

async function openSaleDetails(saleId) {
  try {
    const response = await fetch(`${API_BASE}/sales/${saleId}/details`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const details = await response.json();
    saleDetailsTitle.textContent = `Detalle de Venta #${saleId}`;

    if (details.length === 0) {
      saleDetailsBody.innerHTML = `<tr><td colspan="4" class="text-center py-2">Sin ítems registrados.</td></tr>`;
    } else {
      saleDetailsBody.innerHTML = details
        .map((d) => `
          <tr>
            <td>${d.product?.name || `Producto #${d.product?.id ?? "-"}`}</td>
            <td>${d.quantity}</td>
            <td>${formatCOP(d.unitPrice)}</td>
            <td><strong>${formatCOP(d.lineTotal)}</strong></td>
          </tr>
        `)
        .join("");
    }
    saleDetailsBox.classList.remove("d-none");
  } catch (error) {
    showAlert(`Error al cargar detalle de venta #${saleId}: ${error.message}`, "danger");
  }
}

async function loadBreakdownsHistory() {
  try {
    const response = await fetch(`${API_BASE}/breakdowns/orders`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const orders = await response.json();

    if (orders.length === 0) {
      breakdownsHistoryBody.innerHTML = `<tr><td colspan="8" class="text-center py-3">No hay órdenes de despiece registradas.</td></tr>`;
      return;
    }

    const sorted = [...orders].sort((a, b) => Number(b.id) - Number(a.id));
    breakdownsHistoryBody.innerHTML = sorted
      .map((o) => `
        <tr>
          <td>#${o.id}</td>
          <td>${formatDate(o.createdAt)}</td>
          <td>${o.rule?.sourceProduct?.name || `Producto #${o.rule?.sourceProduct?.id ?? "-"}`}</td>
          <td><span class="badge text-bg-secondary">-${o.sourceQuantity}</span></td>
          <td>${o.rule?.targetProduct?.name || `Producto #${o.rule?.targetProduct?.id ?? "-"}`}</td>
          <td><span class="badge text-bg-primary">+${o.generatedQuantity}</span></td>
          <td>${o.employee?.fullName || `ID ${o.employee?.id ?? "-"}`}</td>
          <td>${o.notes || "-"}</td>
        </tr>
      `)
      .join("");
  } catch (error) {
    breakdownsHistoryBody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-danger py-3">
          Error cargando órdenes de despiece: ${error.message}
        </td>
      </tr>
    `;
  }
}

async function loadUsers() {
  const selectedRole = roleFilter.value;
  const endpoint = selectedRole
    ? `${API_BASE}/users?role=${encodeURIComponent(selectedRole)}`
    : `${API_BASE}/users`;

  try {
    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const users = await response.json();

    if (users.length === 0) {
      usersTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-3">No hay usuarios para mostrar.</td></tr>`;
      return;
    }

    usersTableBody.innerHTML = users
      .map((u) => `
        <tr>
          <td>${u.id}</td>
          <td><strong>${u.fullName}</strong></td>
          <td>${u.documentNumber}</td>
          <td>${u.email}</td>
          <td>${u.phone || "-"}</td>
          <td>${getRoleBadge(u.role)}</td>
          <td>${u.active ? `<span class="badge text-bg-success">Activo</span>` : `<span class="badge text-bg-light">Inactivo</span>`}</td>
        </tr>
      `)
      .join("");
  } catch (error) {
    usersTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-danger py-3">
          Error cargando usuarios: ${error.message}
        </td>
      </tr>
    `;
  }
}

editProductForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const productId = Number(editProductIdInput.value);
  const existing = cachedProducts.find((p) => Number(p.id) === productId);
  if (!existing) return;

  const payload = {
    ...existing,
    salePrice: Number(editSalePriceInput.value),
    minStock: Number(editMinStockInput.value)
  };

  try {
    const response = await fetch(`${API_BASE}/products/${productId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    document.getElementById("editProductResult").textContent = JSON.stringify(data, null, 2);

    if (!response.ok) {
      throw new Error(data.message || `Error HTTP ${response.status}`);
    }

    showAlert(`Producto #${data.id} (${data.name}) actualizado: precio ${formatCOP(data.salePrice)} y tope mínimo ${data.minStock}.`);
    await loadProducts();
  } catch (error) {
    showAlert(`Error al actualizar producto: ${error.message}`, "danger");
  }
});

cancelEditProductBtn.addEventListener("click", () => {
  editProductCard.classList.add("d-none");
});

createProductForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const expirationValue = document.getElementById("prodExpirationDate").value;
  const payload = {
    name: document.getElementById("prodName").value.trim(),
    brand: document.getElementById("prodBrand").value.trim(),
    category: document.getElementById("prodCategory").value.trim(),
    unitOfMeasure: document.getElementById("prodUnit").value,
    stock: Number(document.getElementById("prodStock").value),
    minStock: Number(document.getElementById("prodMinStock").value),
    maxStock: Number(document.getElementById("prodMaxStock").value),
    purchasePrice: Number(document.getElementById("prodPurchasePrice").value),
    salePrice: Number(document.getElementById("prodSalePrice").value),
    expirationDate: expirationValue || null,
    active: true
  };

  try {
    const response = await fetch(`${API_BASE}/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    document.getElementById("createProductResult").textContent = JSON.stringify(data, null, 2);

    if (!response.ok) {
      throw new Error(data.message || `Error HTTP ${response.status}`);
    }

    showAlert(`Producto "${data.name}" creado con ID #${data.id}.`);
    createProductForm.reset();
    document.getElementById("prodStock").value = "0";
    document.getElementById("prodMinStock").value = "5";
    document.getElementById("prodMaxStock").value = "50";
    await loadProducts();
  } catch (error) {
    showAlert(`Error al crear producto: ${error.message}`, "danger");
  }
});

stockEntryForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const productId = Number(entryProductIdSelect.value);
  const payload = {
    employeeId: Number(document.getElementById("entryEmployeeId").value),
    movementType: "ENTRY",
    quantity: Number(document.getElementById("entryQuantity").value),
    notes: document.getElementById("entryNotes").value.trim() || "Entrada de mercancía (ENTRY)"
  };

  try {
    const response = await fetch(`${API_BASE}/products/${productId}/stock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    document.getElementById("stockEntryResult").textContent = JSON.stringify(data, null, 2);

    if (!response.ok) {
      throw new Error(data.message || `Error HTTP ${response.status}`);
    }

    showAlert(`Entrada registrada para "${data.name}": nuevo stock ${data.stock}.`);
    await Promise.all([loadProducts(), loadMovements()]);
  } catch (error) {
    showAlert(`Error al registrar entrada: ${error.message}`, "danger");
  }
});

productsTableBody.addEventListener("click", (event) => {
  const toggleBtn = event.target.closest(".toggle-active-btn");
  if (toggleBtn) {
    toggleProductActive(toggleBtn.dataset.productId);
    return;
  }

  const editBtn = event.target.closest(".edit-product-btn");
  if (editBtn) {
    openEditProductForm(editBtn.dataset.productId);
    return;
  }

  const restockBtn = event.target.closest(".restock-fill-btn");
  if (!restockBtn) return;
  const productId = restockBtn.dataset.productId;
  const missing = Number(restockBtn.dataset.missing || 1);

  const inventoryTabBtn = document.getElementById("tab-inventory-btn");
  if (inventoryTabBtn && !inventoryTabBtn.classList.contains("active")) {
    bootstrap.Tab.getOrCreateInstance(inventoryTabBtn).show();
  }

  syncEntryProductSelect(productId);
  document.getElementById("entryQuantity").value = Math.max(1, missing);
  document.getElementById("entryNotes").value = `Reposición para cubrir tope mínimo (+${missing})`;
  stockEntryForm.scrollIntoView({ behavior: "smooth", block: "center" });
});

onlyLowStockToggle.addEventListener("change", () => updateStockKpisAndTable(cachedProducts));
closeSaleDetailsBtn.addEventListener("click", () => saleDetailsBox.classList.add("d-none"));

salesHistoryBody.addEventListener("click", (event) => {
  const btn = event.target.closest(".view-sale-details-btn");
  if (btn) {
    openSaleDetails(btn.dataset.saleId);
  }
});

addSaleItemBtn.addEventListener("click", () => addSaleRow());

saleItemsBody.addEventListener("change", recalculateSaleEstimate);
saleItemsBody.addEventListener("input", recalculateSaleEstimate);
saleItemsBody.addEventListener("click", (event) => {
  if (event.target.classList.contains("remove-row-btn")) {
    if (saleItemsBody.children.length <= 1) {
      showAlert("La venta debe tener al menos un producto.", "warning");
      return;
    }
    event.target.closest("tr").remove();
    recalculateSaleEstimate();
  }
});

userForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    fullName: document.getElementById("fullName").value.trim(),
    documentNumber: document.getElementById("documentNumber").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim() || null,
    role: document.getElementById("userRole").value,
    password: document.getElementById("userPassword").value
  };

  try {
    const response = await fetch(`${API_BASE}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    document.getElementById("userResult").textContent = JSON.stringify(data, null, 2);

    if (!response.ok) {
      throw new Error(data.message || `Error HTTP ${response.status}`);
    }

    showAlert(`Usuario "${data.fullName}" (${data.role}) registrado con ID #${data.id}.`);
    userForm.reset();
    await loadUsers();
  } catch (error) {
    showAlert(`Error al registrar usuario: ${error.message}`, "danger");
  }
});

breakdownForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    ruleId: Number(document.getElementById("ruleId").value),
    employeeId: Number(document.getElementById("breakdownEmployeeId").value),
    sourceQuantity: Number(document.getElementById("sourceQuantity").value),
    notes: document.getElementById("breakdownNotes").value.trim()
  };

  try {
    const response = await fetch(`${API_BASE}/breakdowns/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    document.getElementById("breakdownResult").textContent = JSON.stringify(data, null, 2);

    if (!response.ok) {
      throw new Error(data.message || `Error HTTP ${response.status}`);
    }

    showAlert(`Despiece #${data.id} ejecutado: generó ${data.generatedQuantity} unidades.`);
    await Promise.all([loadProducts(), loadBreakdownsHistory(), loadMovements()]);
  } catch (error) {
    showAlert(`Error al ejecutar despiece: ${error.message}`, "danger");
  }
});

saleForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const items = Array.from(saleItemsBody.querySelectorAll("tr")).map((row) => ({
    productId: Number(row.querySelector(".sale-product-select").value),
    quantity: Number(row.querySelector(".sale-qty-input").value)
  }));

  const payload = {
    customerId: Number(document.getElementById("customerId").value),
    employeeId: Number(document.getElementById("saleEmployeeId").value),
    items
  };

  try {
    const response = await fetch(`${API_BASE}/sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    document.getElementById("saleResult").textContent = JSON.stringify(data, null, 2);

    if (!response.ok) {
      throw new Error(data.message || `Error HTTP ${response.status}`);
    }

    showAlert(`Venta #${data.id} registrada (${items.length} producto(s)) por un total de ${formatCOP(data.total)}.`);
    await Promise.all([loadProducts(), loadSalesHistory(), loadMovements()]);
  } catch (error) {
    showAlert(`Error al registrar venta: ${error.message}`, "danger");
  }
});

movementTypeFilter.addEventListener("change", loadMovements);
refreshMovementsBtn.addEventListener("click", loadMovements);
roleFilter.addEventListener("change", loadUsers);
refreshUsersBtn.addEventListener("click", loadUsers);
refreshBtn.addEventListener("click", loadProducts);
refreshSalesBtn.addEventListener("click", loadSalesHistory);
refreshBreakdownsBtn.addEventListener("click", loadBreakdownsHistory);

productSearchInput.addEventListener("input", () => updateStockKpisAndTable(cachedProducts));
clearProductSearchBtn.addEventListener("click", () => {
  productSearchInput.value = "";
  updateStockKpisAndTable(cachedProducts);
  productSearchInput.focus();
});

loadUsers();
loadProducts();
loadMovements();
loadSalesHistory();
loadBreakdownsHistory();