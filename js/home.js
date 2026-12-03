(() => {
  "use strict";
  NovaStore.renderShell("home");

  function renderHomeGrids() {
    const products = NovaStore.getProducts();
    const featuredEl = document.getElementById("home-featured-grid");
    const bestEl = document.getElementById("home-bestsellers-grid");

    if (featuredEl) {
      featuredEl.innerHTML = products
        .slice(0, 4)
        .map((p) => NovaStore.renderProductCard(p))
        .join("");
    }

    if (bestEl) {
      const sorted = [...products].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      bestEl.innerHTML = sorted
        .slice(0, 4)
        .map((p) => NovaStore.renderProductCard(p))
        .join("");
    }
  }

  renderHomeGrids();
  window.addEventListener("novamart:location-changed", renderHomeGrids);
})();
