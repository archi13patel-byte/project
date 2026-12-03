(() => {
  "use strict";
  NovaStore.renderShell("payment");

  const emptyNotice = document.getElementById("payment-empty-notice");
  const mainGrid = document.getElementById("payment-main-grid");
  const successPanel = document.getElementById("payment-success-panel");
  const form = document.getElementById("payment-form");
  const errBox = document.getElementById("payment-error");
  const cardBox = document.getElementById("card-fields-box");
  const upiBox = document.getElementById("upi-fields-box");

  const totals = NovaStore.getCartTotals();
  if (totals.items.length === 0) {
    emptyNotice.hidden = false;
    mainGrid.hidden = true;
    return;
  }

  // Prefill user & location
  const user = NovaStore.getCurrentUser();
  const loc = NovaStore.getLocation();
  if (user) {
    document.getElementById("pay-name").value = user.name;
    document.getElementById("pay-email").value = user.email;
  }
  document.getElementById("pay-city").value = loc.city;
  document.getElementById("pay-zip").value = loc.zip;

  // Render preview
  document.getElementById("pay-items-preview").innerHTML = totals.items
    .map(
      ({ product, qty, lineTotal }) => `
      <div style="display:flex;justify-content:space-between;gap:0.5rem;">
        <span>${qty} &times; ${NovaStore.escapeHtml(product.name)}</span>
        <strong>${NovaStore.formatMoney(lineTotal)}</strong>
      </div>
    `
    )
    .join("");

  document.getElementById("pay-subtotal").textContent = NovaStore.formatMoney(totals.subtotal);
  document.getElementById("pay-shipping").textContent =
    totals.shipping === 0 ? "FREE" : NovaStore.formatMoney(totals.shipping);
  document.getElementById("pay-total").textContent = NovaStore.formatMoney(totals.total);

  if (totals.discount > 0) {
    document.getElementById("pay-discount-row").hidden = false;
    document.getElementById("pay-discount").textContent = `-${NovaStore.formatMoney(totals.discount)}`;
  }

  // Toggle payment method inputs
  form.querySelectorAll('input[name="payMethod"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      cardBox.hidden = radio.value !== "Credit / Debit Card";
      upiBox.hidden = radio.value !== "UPI / Instant Pay";
    });
  });

  window.addEventListener("novamart:location-changed", (e) => {
    document.getElementById("pay-city").value = e.detail.city;
    document.getElementById("pay-zip").value = e.detail.zip;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    errBox.hidden = true;

    const customerName = document.getElementById("pay-name").value.trim();
    const email = document.getElementById("pay-email").value.trim();
    const address = document.getElementById("pay-address").value.trim();
    const city = document.getElementById("pay-city").value.trim();
    const zip = document.getElementById("pay-zip").value.trim();
    const paymentMethod = form.querySelector('input[name="payMethod"]:checked').value;

    if (!customerName || !email || !address || !city || !/^[0-9]{6}$/.test(zip)) {
      errBox.textContent = "Please complete all fields and enter a valid 6-digit Indian PIN code.";
      errBox.hidden = false;
      return;
    }

    if (paymentMethod === "Credit / Debit Card") {
      const card = document.getElementById("pay-card").value.replace(/\s+/g, "");
      if (card.length < 12) {
        errBox.textContent = "Please enter a valid 12–16 digit demo card number.";
        errBox.hidden = false;
        return;
      }
    } else if (paymentMethod === "UPI / Instant Pay") {
      const upi = document.getElementById("pay-upi").value.trim();
      if (!upi.includes("@")) {
        errBox.textContent = "Please enter a valid UPI ID (e.g. name@upi).";
        errBox.hidden = false;
        return;
      }
    }

    NovaStore.setLocation(city, zip);
    const res = NovaStore.placeOrder({
      customerName,
      email,
      address,
      city,
      zip,
      paymentMethod,
    });

    if (!res.ok) {
      errBox.textContent = res.error;
      errBox.hidden = false;
      return;
    }

    mainGrid.hidden = true;
    successPanel.hidden = false;
    document.getElementById("pay-success-sub").textContent =
      `Confirmation sent to ${res.order.email} · Delivering to ${res.order.location}`;
    document.getElementById("pay-receipt-box").innerHTML = `
      <div><strong>Order ID:</strong> ${NovaStore.escapeHtml(res.order.id)}</div>
      <div><strong>Payment Method:</strong> ${NovaStore.escapeHtml(res.order.paymentMethod)}</div>
      <div><strong>Status:</strong> ${NovaStore.escapeHtml(res.order.status)}</div>
      <div><strong>Amount Paid:</strong> ${NovaStore.formatMoney(res.order.total)}</div>
    `;
  });
})();
