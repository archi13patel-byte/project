(() => {
  "use strict";
  NovaStore.renderShell("contact");

  const form = document.getElementById("contact-form");
  const alertBox = document.getElementById("contact-alert");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("contact-name").value.trim();
    const email = document.getElementById("contact-email").value.trim();
    const topic = document.getElementById("contact-topic").value;
    const message = document.getElementById("contact-message").value.trim();

    if (!name || !email || !message) {
      NovaStore.showToast("Please complete all fields.");
      return;
    }

    const ticketId = "TKT-" + Math.floor(1000 + Math.random() * 9000);
    alertBox.hidden = false;
    alertBox.textContent = `Ticket ${ticketId} received for "${topic}". Our support team will reply to ${email} within 24 hours.`;
    form.reset();
  });

  // Google Map Hub Switcher
  const hubTabs = document.getElementById("hub-map-tabs");
  const mapFrame = document.getElementById("google-map-iframe");
  const hubAddress = document.getElementById("map-hub-address");
  const mapExternalLink = document.getElementById("map-external-link");

  if (hubTabs && mapFrame) {
    hubTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hub-query]");
      if (!btn) return;
      hubTabs.querySelectorAll(".hub-tab").forEach((t) => t.classList.remove("is-active"));
      btn.classList.add("is-active");
      const query = encodeURIComponent(btn.dataset.hubQuery);
      mapFrame.src = `https://maps.google.com/maps?q=${query}&z=12&output=embed`;
      hubAddress.textContent = btn.dataset.hubLabel;
      mapExternalLink.href = `https://www.google.com/maps/search/?api=1&query=${query}`;
    });
  }
})();
