const API_BASE = "http://localhost:8081/api";

const alertBox = document.getElementById("alertBox");
const apiStatus = document.getElementById("apiStatus");
const productsTableBody = document.getElementById("productsTableBody");
const breakdownForm = document.getElementById("breakdownForm");
const saleForm = document.getElementById("saleForm");
const refreshBtn = document.getElementById("refreshBtn");

function showAlert(message, type = "success") {
  alertBox.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    </div>
  `;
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

refreshBtn.addEventListener("click", loadProducts);

loadProducts();