(() => {
  "use strict";
  NovaStore.renderShell("admin");

  const gateBox = document.getElementById("admin-gate");
  const gateForm = document.getElementById("admin-gate-form");
  const gateError = document.getElementById("admin-gate-error");
  const dashboard = document.getElementById("admin-dashboard");
  const productsTbody = document.getElementById("admin-products-tbody");
  const ordersTbody = document.getElementById("admin-orders-tbody");
  const usersTbody = document.getElementById("admin-users-tbody");
  const imageSelect = document.getElementById("adm-image");

  function populatePhotoSelect() {
    const seen = new Set();
    const allItems = [...window.NOVAMART_DEFAULTS.products, ...NovaStore.getProducts()];
    const options = [];
    allItems.forEach((p) => {
      if (p.image && !seen.has(p.image)) {
        seen.add(p.image);
        options.push(`<option value="${NovaStore.escapeHtml(p.image)}">${NovaStore.escapeHtml(p.image)}</option>`);
      }
    });
    imageSelect.innerHTML = options.join("");
  }

  function syncAdminView() {
    if (NovaStore.isAdmin()) {
      gateBox.hidden = true;
      dashboard.hidden = false;
      populatePhotoSelect();
      renderAdminData();
    } else {
      gateBox.hidden = false;
      dashboard.hidden = true;
    }
  }

  gateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    gateError.hidden = true;
    const adminId = document.getElementById("admin-id-input").value;
    const password = document.getElementById("admin-pass-input").value;
    const res = NovaStore.loginAdmin(adminId, password);
    if (!res.ok) {
      gateError.textContent = res.error;
      gateError.hidden = false;
      return;
    }
    gateForm.reset();
    NovaStore.showToast("Admin session unlocked");
    NovaStore.renderShell("admin");
    syncAdminView();
  });

  document.getElementById("admin-lock-btn").addEventListener("click", () => {
    NovaStore.logoutAdmin();
    NovaStore.showToast("Admin panel locked");
    NovaStore.renderShell("admin");
    syncAdminView();
  });

  function renderAdminData() {
    const products = NovaStore.getProducts();
    const orders = NovaStore.getOrders();
    const users = NovaStore.getUsers();
    const revenue = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);

    document.getElementById("kpi-revenue").textContent = NovaStore.formatMoney(revenue);
    document.getElementById("kpi-orders").textContent = String(orders.length);
    document.getElementById("kpi-products").textContent = String(products.length);
    document.getElementById("kpi-users").textContent = String(users.length);

    productsTbody.innerHTML = products
      .map(
        (p) => `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:0.5rem;">
              <img src="${NovaStore.escapeHtml(p.image)}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:4px;background:#f4f5f6;flex-shrink:0;" />
              <strong>${NovaStore.escapeHtml(p.name)}</strong>
            </div>
          </td>
          <td>${NovaStore.escapeHtml(p.category)}</td>
          <td>${NovaStore.formatMoney(p.price)}</td>
          <td>${p.stock}</td>
          <td>
            <button type="button" class="btn btn-sm btn-danger" data-del-prod="${NovaStore.escapeHtml(p.id)}">Delete</button>
          </td>
        </tr>
      `
      )
      .join("");

    ordersTbody.innerHTML = orders
      .map(
        (o) => `
        <tr>
          <td><strong>${NovaStore.escapeHtml(o.id)}</strong><br /><span style="font-size:0.75rem;color:var(--ink-muted);">${NovaStore.escapeHtml(o.date)}</span></td>
          <td>${NovaStore.escapeHtml(o.customerName)}<br /><span style="font-size:0.75rem;color:var(--ink-muted);">${NovaStore.escapeHtml(o.email)}</span></td>
          <td>${NovaStore.escapeHtml(o.location)}</td>
          <td>${NovaStore.escapeHtml(o.paymentMethod)}</td>
          <td><strong>${NovaStore.formatMoney(o.total)}</strong></td>
          <td>
            <select data-order-status="${NovaStore.escapeHtml(o.id)}" style="padding:0.25rem 0.45rem;border:1px solid var(--border);border-radius:4px;">
              ${["Processing", "Shipped", "Delivered", "Cancelled"]
                .map(
                  (st) =>
                    `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`
                )
                .join("")}
            </select>
          </td>
        </tr>
      `
      )
      .join("");

    usersTbody.innerHTML = users
      .map(
        (u) => `
        <tr>
          <td>${NovaStore.escapeHtml(u.name)}</td>
          <td>${NovaStore.escapeHtml(u.email)}</td>
          <td><span class="status-pill">${NovaStore.escapeHtml(u.role)}</span></td>
        </tr>
      `
      )
      .join("");
  }

  document.getElementById("admin-add-product-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const prod = {
      name: document.getElementById("adm-name").value,
      category: document.getElementById("adm-category").value,
      price: document.getElementById("adm-price").value,
      mrp: document.getElementById("adm-mrp").value,
      stock: document.getElementById("adm-stock").value,
      badge: document.getElementById("adm-badge").value,
      image: document.getElementById("adm-image-custom").value.trim() || imageSelect.value,
      description: document.getElementById("adm-desc").value,
    };
    NovaStore.addProduct(prod);
    e.target.reset();
    NovaStore.showToast("Product added to live catalog");
    renderAdminData();
  });

  productsTbody.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del-prod]");
    if (!btn) return;
    NovaStore.deleteProduct(btn.dataset.delProd);
    NovaStore.showToast("Product removed");
    renderAdminData();
  });

  ordersTbody.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-order-status]");
    if (!sel) return;
    NovaStore.updateOrderStatus(sel.dataset.orderStatus, sel.value);
    NovaStore.showToast(`Order ${sel.dataset.orderStatus} marked ${sel.value}`);
  });

  syncAdminView();
})();
