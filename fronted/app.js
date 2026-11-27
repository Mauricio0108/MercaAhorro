const API_BASE = "http://localhost:8081/api";

const alertBox = document.getElementById("alertBox");
const apiStatus = document.getElementById("apiStatus");
const productsTableBody = document.getElementById("productsTableBody");
const usersTableBody = document.getElementById("usersTableBody");
const breakdownForm = document.getElementById("breakdownForm");
const saleForm = document.getElementById("saleForm");
const userForm = document.getElementById("userForm");
const roleFilter = document.getElementById("roleFilter");
const refreshBtn = document.getElementById("refreshBtn");
const refreshUsersBtn = document.getElementById("refreshUsersBtn");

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
    apiStatus.className = "badge text-bg-success";
    apiStatus.textContent = "API conectada (:8081)";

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
            <td>$${Number(p.salePrice).toLocaleString("es-CO")}</td>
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

  const payload = {
    customerId: Number(document.getElementById("customerId").value),
    employeeId: Number(document.getElementById("saleEmployeeId").value),
    items: [
      {
        productId: Number(document.getElementById("saleProductId").value),
        quantity: Number(document.getElementById("saleQuantity").value)
      }
    ]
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

    showAlert(`Venta #${data.id} registrada por un total de $${Number(data.total).toLocaleString("es-CO")}.`);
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