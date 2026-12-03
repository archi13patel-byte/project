(() => {
  "use strict";
  NovaStore.renderShell("products");

  const params = new URLSearchParams(window.location.search);
  const state = {
    category: params.get("cat") || "all",
    query: params.get("q") || "",
    maxPrice: 60000,
    minRating: 0,
    sort: params.get("sort") || "featured",
  };

  const gridEl = document.getElementById("catalog-grid");
  const emptyEl = document.getElementById("catalog-empty");
  const countLabel = document.getElementById("catalog-count-label");
  const queryLabel = document.getElementById("active-query-label");
  const priceRange = document.getElementById("max-price-range");
  const priceLabel = document.getElementById("max-price-label");
  const sortSelect = document.getElementById("catalog-sort");

  const searchInput = document.getElementById("nm-search-input");
  if (searchInput && state.query) searchInput.value = state.query;
  const searchCat = document.getElementById("nm-search-cat");
  if (searchCat && state.category !== "all") searchCat.value = state.category;
  sortSelect.value = state.sort;

  function syncSidebarButtons() {
    document.querySelectorAll("#cat-filter-list [data-cat]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.cat === state.category);
    });
    document.querySelectorAll("#rating-filter-list [data-rating]").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.rating) === state.minRating);
    });
  }

  function renderCatalog() {
    const q = state.query.trim().toLowerCase();
    const list = NovaStore.getProducts().filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (p.price > state.maxPrice) return false;
      if (p.rating < state.minRating) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "price-asc") list.sort((a, b) => a.price - b.price);
    else if (state.sort === "price-desc") list.sort((a, b) => b.price - a.price);
    else if (state.sort === "rating") list.sort((a, b) => b.rating - a.rating);

    countLabel.textContent = `${list.length} ${list.length === 1 ? "result" : "results"}`;
    queryLabel.textContent = state.query ? `for "${state.query}"` : "";

    if (list.length === 0) {
      gridEl.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    gridEl.innerHTML = list.map((p) => NovaStore.renderProductCard(p)).join("");
  }

  document.getElementById("cat-filter-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    state.category = btn.dataset.cat;
    syncSidebarButtons();
    renderCatalog();
  });

  document.getElementById("rating-filter-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rating]");
    if (!btn) return;
    state.minRating = Number(btn.dataset.rating);
    syncSidebarButtons();
    renderCatalog();
  });

  priceRange.addEventListener("input", () => {
    state.maxPrice = Number(priceRange.value);
    priceLabel.textContent = NovaStore.formatMoney(state.maxPrice);
    renderCatalog();
  });

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    renderCatalog();
  });

  function resetFilters() {
    state.category = "all";
    state.query = "";
    state.maxPrice = 60000;
    state.minRating = 0;
    state.sort = "featured";
    priceRange.value = "60000";
    priceLabel.textContent = NovaStore.formatMoney(60000);
    sortSelect.value = "featured";
    if (searchInput) searchInput.value = "";
    syncSidebarButtons();
    renderCatalog();
  }

  document.getElementById("reset-catalog-btn").addEventListener("click", resetFilters);
  document.getElementById("empty-reset-btn").addEventListener("click", resetFilters);

  syncSidebarButtons();
  renderCatalog();
  window.addEventListener("novamart:location-changed", renderCatalog);
})();
