const API_BASE = "http://localhost:8081/api";
const TAX_RATE = 0.19;

const alertBox = document.getElementById("alertBox");
const apiStatus = document.getElementById("apiStatus");
const productsTableBody = document.getElementById("productsTableBody");
const usersTableBody = document.getElementById("usersTableBody");
const saleItemsBody = document.getElementById("saleItemsBody");
const addSaleItemBtn = document.getElementById("addSaleItemBtn");
const breakdownForm = document.getElementById("breakdownForm");
const saleForm = document.getElementById("saleForm");
const userForm = document.getElementById("userForm");
const roleFilter = document.getElementById("roleFilter");
const refreshBtn = document.getElementById("refreshBtn");
const refreshUsersBtn = document.getElementById("refreshUsersBtn");

let cachedProducts = [];

function formatCOP(value) {
  return `$${Number(value || 0).toLocaleString("es-CO")}`;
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

function buildProductOptions(selectedId = null) {
  if (cachedProducts.length === 0) {
    return `<option value="">Sin productos disponibles</option>`;
  }
  return cachedProducts
    .map((p) => {
      const selected = Number(selectedId) === Number(p.id) ? "selected" : "";
      return `<option value="${p.id}" data-price="${p.salePrice}" ${selected}>#${p.id} - ${p.name} (Stock: ${p.stock} | ${formatCOP(p.salePrice)})</option>`;
    })
    .join("");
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

    if (saleItemsBody.children.length === 0) {
      addSaleRow(2, 5);
    } else {
      refreshExistingSaleSelects();
    }

    if (products.length === 0) {
      productsTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4">No hay productos registrados.</td></tr>`;
      return;
    }

    productsTableBody.innerHTML = products
      .map((p) => {
        const isLowStock = p.stock <= p.minStock;
        const stockBadge = isLowStock
          ? `<span class="badge text-bg-danger">${p.stock}</span>`
          : `<span class="badge text-bg-secondary">${p.stock}</span>`;

        return `
          <tr>
            <td>${p.id}</td>
            <td><strong>${p.name}</strong></td>
            <td>${p.brand}</td>
            <td>${p.category}</td>
            <td>${p.unitOfMeasure}</td>
            <td>${stockBadge}</td>
            <td>${p.minStock}</td>
            <td>${formatCOP(p.salePrice)}</td>
          </tr>
        `;
      })
      .join("");
  } catch (error) {
    apiStatus.className = "badge text-bg-danger";
    apiStatus.textContent = "API sin conexión";
    productsTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-danger py-4">
          No se pudo conectar con ${API_BASE}/products (${error.message}). Verifica que BackendApplication esté corriendo.
        </td>
      </tr>
    `;
  }
}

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
    await loadProducts();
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
    await loadProducts();
  } catch (error) {
    showAlert(`Error al registrar venta: ${error.message}`, "danger");
  }
});

roleFilter.addEventListener("change", loadUsers);
refreshUsersBtn.addEventListener("click", loadUsers);
refreshBtn.addEventListener("click", loadProducts);

loadUsers();
loadProducts();