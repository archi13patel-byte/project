(() => {
  "use strict";
  NovaStore.renderShell("cart");

  const listEl = document.getElementById("cart-items-list");
  const summaryPanel = document.getElementById("cart-summary-panel");
  const locTextEl = document.getElementById("cart-loc-text");
  const promoForm = document.getElementById("cart-promo-form");
  const promoInput = document.getElementById("cart-promo-input");
  const promoMsg = document.getElementById("cart-promo-msg");

  function renderCartPage() {
    const loc = NovaStore.getLocation();
    locTextEl.textContent = `${loc.city}, ${loc.zip}`;

    const totals = NovaStore.getCartTotals();
    document.getElementById("sum-count").textContent = String(totals.itemCount);
    document.getElementById("sum-subtotal").textContent = NovaStore.formatMoney(totals.subtotal);
    document.getElementById("sum-shipping").textContent =
      totals.shipping === 0 ? "FREE" : NovaStore.formatMoney(totals.shipping);
    document.getElementById("sum-total").textContent = NovaStore.formatMoney(totals.total);

    const discountRow = document.getElementById("sum-discount-row");
    if (totals.discount > 0) {
      discountRow.hidden = false;
      document.getElementById("sum-discount").textContent = `-${NovaStore.formatMoney(totals.discount)}`;
    } else {
      discountRow.hidden = true;
    }

    if (totals.promoCode) {
      promoInput.value = totals.promoCode;
      promoMsg.style.color = "var(--success)";
      promoMsg.textContent = totals.promoRule ? `Applied: ${totals.promoRule.label}` : "";
    }

    if (totals.items.length === 0) {
      listEl.innerHTML = `
        <div style="text-align:center;padding:2.5rem 1rem;">
          <h3>Your NovaMart Cart is empty.</h3>
          <p style="color:var(--ink-muted);margin-bottom:1rem;">Explore deals and add products to get started.</p>
          <a href="products.html" class="btn btn-yellow">Shop Products</a>
        </div>
      `;
      summaryPanel.style.opacity = "0.6";
      document.getElementById("proceed-payment-btn").setAttribute("aria-disabled", "true");
      return;
    }

    summaryPanel.style.opacity = "1";
    listEl.innerHTML = totals.items
      .map(
        ({ product, qty, lineTotal }) => `
        <div class="cart-row">
          <img src="${NovaStore.escapeHtml(product.image)}" alt="${NovaStore.escapeHtml(product.name)}" />
          <div>
            <h3 style="margin:0 0 0.25rem;font-size:1rem;">${NovaStore.escapeHtml(product.name)}</h3>
            <div style="font-size:0.8rem;color:var(--success);font-weight:600;margin-bottom:0.5rem;">
              In Stock · Eligible for FREE Shipping to ${NovaStore.escapeHtml(loc.city)}
            </div>
            <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;">
              <div class="qty-box">
                <button type="button" data-qty-id="${NovaStore.escapeHtml(product.id)}" data-delta="-1" aria-label="Decrease quantity">-</button>
                <span>${qty}</span>
                <button type="button" data-qty-id="${NovaStore.escapeHtml(product.id)}" data-delta="1" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="btn btn-sm btn-danger" data-remove-id="${NovaStore.escapeHtml(product.id)}">Remove</button>
            </div>
          </div>
          <div style="font-weight:700;font-size:1.08rem;">${NovaStore.formatMoney(lineTotal)}</div>
        </div>
      `
      )
      .join("");
  }

  listEl.addEventListener("click", (e) => {
    const qtyBtn = e.target.closest("[data-qty-id]");
    if (qtyBtn) {
      NovaStore.updateCartQty(qtyBtn.dataset.qtyId, Number(qtyBtn.dataset.delta));
      renderCartPage();
      return;
    }
    const remBtn = e.target.closest("[data-remove-id]");
    if (remBtn) {
      NovaStore.removeFromCart(remBtn.dataset.removeId);
      renderCartPage();
    }
  });

  promoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = NovaStore.applyPromoCode(promoInput.value);
    if (!res.ok) {
      promoMsg.style.color = "var(--danger)";
      promoMsg.textContent = res.error;
      return;
    }
    if (res.cleared) promoMsg.textContent = "";
    renderCartPage();
  });

  document.getElementById("clear-bag-btn").addEventListener("click", () => {
    NovaStore.clearCart();
    promoInput.value = "";
    promoMsg.textContent = "";
    renderCartPage();
  });

  document.getElementById("cart-change-loc-btn").addEventListener("click", () => {
    const locModal = document.getElementById("nm-location-modal");
    if (locModal) locModal.hidden = false;
  });

  renderCartPage();
  window.addEventListener("novamart:location-changed", renderCartPage);
})();
