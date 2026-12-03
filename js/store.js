(() => {
  "use strict";

  const KEYS = {
    products: "nm_in_products_v5",
    users: "nm_in_users_v2",
    session: "nm_in_session_v2",
    adminSession: "nm_in_admin_session_v2",
    cart: "nm_in_cart_v2",
    location: "nm_in_location_v2",
    orders: "nm_in_orders_v2",
    promo: "nm_in_promo_v2",
  };

  const PROMOS = {
    SAVE10: { rate: 0.1, label: "SAVE10 (10% off)" },
    INDIA20: { rate: 0.2, label: "INDIA20 (20% off)" },
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage failures
    }
  }

  function seedIfNeeded() {
    if (!localStorage.getItem(KEYS.products)) {
      write(KEYS.products, window.NOVAMART_DEFAULTS.products);
    }
    if (!localStorage.getItem(KEYS.users)) {
      write(KEYS.users, window.NOVAMART_DEFAULTS.users);
    }
    if (!localStorage.getItem(KEYS.orders)) {
      write(KEYS.orders, window.NOVAMART_DEFAULTS.orders);
    }
    if (!localStorage.getItem(KEYS.location)) {
      write(KEYS.location, window.NOVAMART_DEFAULTS.defaultLocation);
    }
  }

  seedIfNeeded();

  function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = String(value ?? "");
    return div.innerHTML;
  }

  function formatMoney(amount) {
    const num = Math.round(Number(amount || 0));
    return `\u20B9${num.toLocaleString("en-IN")}`;
  }

  function showToast(message) {
    let toast = document.getElementById("nm-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "nm-toast";
      toast.className = "nm-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  // Auth
  function getUsers() {
    return read(KEYS.users, window.NOVAMART_DEFAULTS.users);
  }

  function getCurrentUser() {
    return read(KEYS.session, null);
  }

  function isAdmin() {
    try {
      const raw = sessionStorage.getItem(KEYS.adminSession);
      const admin = raw ? JSON.parse(raw) : null;
      return Boolean(admin && admin.role === "admin");
    } catch {
      return false;
    }
  }

  function loginAdmin(adminIdInput, password) {
    const cleanId = String(adminIdInput || "").trim().toLowerCase();
    const adminUser = getUsers().find(
      (u) =>
        u.role === "admin" &&
        ((u.adminId && u.adminId.toLowerCase() === cleanId) ||
          u.email.toLowerCase() === cleanId) &&
        u.password === password
    );
    if (!adminUser) {
      return { ok: false, error: "Invalid Admin ID or Password." };
    }
    const adminSession = {
      id: adminUser.id,
      adminId: adminUser.adminId || "ADMIN01",
      name: adminUser.name,
      role: "admin",
    };
    try {
      sessionStorage.setItem(KEYS.adminSession, JSON.stringify(adminSession));
    } catch {
      // Ignore storage error
    }
    return { ok: true, admin: adminSession };
  }

  function logoutAdmin() {
    try {
      sessionStorage.removeItem(KEYS.adminSession);
    } catch {
      // Ignore storage error
    }
  }

  function login(email, password) {
    const normalized = String(email).trim().toLowerCase();
    const user = getUsers().find(
      (u) => u.role !== "admin" && u.email.toLowerCase() === normalized && u.password === password
    );
    if (!user) {
      return { ok: false, error: "Invalid customer email or password." };
    }
    const session = { id: user.id, name: user.name, email: user.email, role: user.role };
    write(KEYS.session, session);
    return { ok: true, user: session };
  }

  function signup(name, email, password) {
    const users = getUsers();
    const normalized = String(email).trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: "An account with this email already exists." };
    }
    const newUser = {
      id: "u-" + Date.now(),
      name: name.trim(),
      email: normalized,
      password,
      role: "customer",
    };
    users.push(newUser);
    write(KEYS.users, users);
    const session = { id: newUser.id, name: newUser.name, email: newUser.email, role: "customer" };
    write(KEYS.session, session);
    return { ok: true, user: session };
  }

  function logout() {
    localStorage.removeItem(KEYS.session);
  }

  // Location (India cities & 6-digit PIN codes)
  function getLocation() {
    return read(KEYS.location, window.NOVAMART_DEFAULTS.defaultLocation);
  }

  function setLocation(city, zip) {
    const loc = {
      city: String(city || "Mumbai").trim(),
      zip: String(zip || "400001").trim(),
    };
    write(KEYS.location, loc);
    return loc;
  }

  // Products
  function getProducts() {
    return read(KEYS.products, window.NOVAMART_DEFAULTS.products);
  }

  function addProduct(prod) {
    const list = getProducts();
    const newProd = {
      id: "nm-" + Date.now(),
      name: prod.name.trim(),
      category: prod.category,
      price: Number(prod.price),
      mrp: Number(prod.mrp || Math.round(Number(prod.price) * 1.25)),
      rating: Number(prod.rating || 4.7),
      reviews: Number(prod.reviews || 45),
      stock: Number(prod.stock || 20),
      badge: prod.badge || "New",
      image: prod.image || "photos/headphones.jpg",
      description: prod.description.trim(),
    };
    list.unshift(newProd);
    write(KEYS.products, list);
    return newProd;
  }

  function updateProduct(id, patch) {
    const list = getProducts();
    const target = list.find((p) => p.id === id);
    if (!target) return null;
    Object.assign(target, patch);
    write(KEYS.products, list);
    return target;
  }

  function deleteProduct(id) {
    const list = getProducts().filter((p) => p.id !== id);
    write(KEYS.products, list);
  }

  // Cart
  function getCart() {
    return read(KEYS.cart, []);
  }

  function saveCart(cart) {
    write(KEYS.cart, cart);
    updateCartBadge();
  }

  function addToCart(productId, qty = 1) {
    const products = getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const cart = getCart();
    const existing = cart.find((item) => item.productId === productId);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ productId, qty });
    }
    saveCart(cart);
    showToast(`Added "${product.name}" to Cart`);
  }

  function updateCartQty(productId, delta) {
    const cart = getCart();
    const idx = cart.findIndex((item) => item.productId === productId);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) {
      cart.splice(idx, 1);
    }
    saveCart(cart);
  }

  function removeFromCart(productId) {
    saveCart(getCart().filter((item) => item.productId !== productId));
  }

  function clearCart() {
    saveCart([]);
    localStorage.removeItem(KEYS.promo);
  }

  function getPromoCode() {
    return read(KEYS.promo, "");
  }

  function applyPromoCode(code) {
    const clean = String(code || "").trim().toUpperCase();
    if (!clean) {
      localStorage.removeItem(KEYS.promo);
      return { ok: true, cleared: true };
    }
    if (!PROMOS[clean]) {
      return { ok: false, error: "Invalid promo code. Try SAVE10 or INDIA20." };
    }
    write(KEYS.promo, clean);
    return { ok: true, code: clean, rule: PROMOS[clean] };
  }

  function getCartTotals() {
    const products = getProducts();
    const cart = getCart();
    const items = cart
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        return product ? { product, qty: entry.qty, lineTotal: product.price * entry.qty } : null;
      })
      .filter(Boolean);

    const itemCount = items.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const promoCode = getPromoCode();
    const promoRule = promoCode && PROMOS[promoCode] ? PROMOS[promoCode] : null;
    const discount = promoRule ? Math.round(subtotal * promoRule.rate) : 0;
    const afterDiscount = Math.max(0, subtotal - discount);
    const shipping = subtotal === 0 || afterDiscount >= 499 ? 0 : 49;
    const total = afterDiscount + shipping;

    return { items, itemCount, subtotal, promoCode, promoRule, discount, shipping, total };
  }

  // Orders
  function getOrders() {
    return read(KEYS.orders, window.NOVAMART_DEFAULTS.orders);
  }

  function placeOrder({ customerName, email, address, city, zip, paymentMethod }) {
    const totals = getCartTotals();
    if (totals.items.length === 0) {
      return { ok: false, error: "Your cart is empty." };
    }
    const orders = getOrders();
    const order = {
      id: "NM-" + Math.floor(10000 + Math.random() * 90000),
      customerName,
      email,
      address,
      location: `${city}, ${zip}`,
      paymentMethod,
      total: Math.round(totals.total),
      status: "Processing",
      date: new Date().toISOString().slice(0, 10),
      items: totals.items.map((i) => ({
        name: i.product.name,
        qty: i.qty,
        price: i.product.price,
      })),
    };
    orders.unshift(order);
    write(KEYS.orders, orders);
    clearCart();
    return { ok: true, order };
  }

  function updateOrderStatus(orderId, status) {
    const orders = getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    order.status = status;
    write(KEYS.orders, orders);
  }

  function updateCartBadge() {
    const el = document.getElementById("nm-cart-count");
    if (el) {
      el.textContent = String(getCartTotals().itemCount);
    }
  }

  function renderProductCard(product) {
    const discountPct =
      product.mrp > product.price
        ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
        : 0;
    const loc = getLocation();
    return `
      <article class="product-card">
        <div class="product-img-box">
          ${product.badge ? `<span class="deal-badge">${escapeHtml(product.badge)}</span>` : ""}
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
        </div>
        <div class="product-body">
          <span class="product-cat">${escapeHtml(product.category)}</span>
          <h3 class="product-title">${escapeHtml(product.name)}</h3>
          <div class="product-rating">
            &#9733; ${Number(product.rating).toFixed(1)}
            <span>(${Number(product.reviews).toLocaleString("en-IN")})</span>
          </div>
          <div class="product-price-row">
            <span class="product-price">${formatMoney(product.price)}</span>
            ${
              discountPct > 0
                ? `<span class="product-mrp">${formatMoney(product.mrp)}</span>
                   <span style="font-size:0.78rem;color:var(--price-red);font-weight:700;">(${discountPct}% off)</span>`
                : ""
            }
          </div>
          <div class="delivery-note">FREE delivery in ${escapeHtml(loc.city)} (${escapeHtml(loc.zip)})</div>
          <p class="product-desc">${escapeHtml(product.description)}</p>
          <div class="product-actions">
            <button type="button" class="btn btn-yellow btn-sm btn-full" data-add-cart="${escapeHtml(product.id)}">
              Add to Cart
            </button>
            <button type="button" class="btn btn-orange btn-sm btn-full" data-buy-now="${escapeHtml(product.id)}">
              Buy Now
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderShell(activePage) {
    const user = getCurrentUser();
    const loc = getLocation();
    const cartCount = getCartTotals().itemCount;
    const adminUser = isAdmin();

    const headerHost = document.getElementById("nm-header-host");
    if (headerHost) {
      headerHost.innerHTML = `
        <header class="nm-header">
          <div class="nm-top-bar">
            <a href="index.html" class="nm-brand" aria-label="NovaMart India Home">
              <span>NovaMart</span><span class="nm-brand-dot">.</span><span class="nm-brand-sub">in</span>
            </a>

            <button type="button" class="nm-nav-box" id="nm-location-btn" title="Choose delivery PIN code in India">
              <span class="nm-nav-small">Delivering to India</span>
              <span class="nm-nav-bold">&#128205; <span id="nm-loc-label">${escapeHtml(loc.city)} ${escapeHtml(loc.zip)}</span></span>
            </button>

            <form class="nm-search-form" id="nm-global-search">
              <select class="nm-search-cat" id="nm-search-cat" aria-label="Search category">
                <option value="all">All</option>
                <option value="Electronics">Electronics</option>
                <option value="Computers">Computers</option>
                <option value="Home & Kitchen">Home &amp; Kitchen</option>
                <option value="Fashion & Ethnic">Fashion &amp; Ethnic</option>
              </select>
              <input type="search" class="nm-search-input" id="nm-search-input" placeholder="Search NovaMart.in (Kurta, Chai, boAt, Laptop)..." aria-label="Search products" />
              <button type="submit" class="nm-search-btn" aria-label="Search">&#128269;</button>
            </form>

            <div class="nm-header-right">
              ${
                user
                  ? `<div class="nm-nav-box">
                       <span class="nm-nav-small">Namaste, ${escapeHtml(user.name)} (${escapeHtml(user.role)})</span>
                       <span class="nm-nav-bold">
                         <button type="button" id="nm-logout-btn" style="background:none;border:0;color:#febd69;padding:0;font-weight:700;">Sign Out</button>
                       </span>
                     </div>`
                  : `<a href="login.html" class="nm-nav-box">
                       <span class="nm-nav-small">Hello, Sign in</span>
                       <span class="nm-nav-bold">Account &amp; Lists</span>
                     </a>`
              }

              <a href="payment.html" class="nm-nav-box">
                <span class="nm-nav-small">UPI / Card / COD</span>
                <span class="nm-nav-bold">Checkout</span>
              </a>

              <a href="cart.html" class="nm-cart-btn" aria-label="Shopping Cart">
                <span class="nm-cart-count" id="nm-cart-count">${cartCount}</span>
                <span class="nm-nav-bold">Cart</span>
              </a>
            </div>
          </div>

          <nav class="nm-sub-bar" aria-label="Main navigation">
            <div class="nm-sub-links">
              <a href="index.html" class="nm-sub-link ${activePage === "home" ? "is-active" : ""}">Home</a>
              <a href="products.html" class="nm-sub-link ${activePage === "products" ? "is-active" : ""}">Products</a>
              <a href="about.html" class="nm-sub-link ${activePage === "about" ? "is-active" : ""}">About Us</a>
              <a href="contact.html" class="nm-sub-link ${activePage === "contact" ? "is-active" : ""}">Contact</a>
              <a href="cart.html" class="nm-sub-link ${activePage === "cart" ? "is-active" : ""}">Cart</a>
              <a href="payment.html" class="nm-sub-link ${activePage === "payment" ? "is-active" : ""}">Payment</a>
              ${
                !user
                  ? `<a href="login.html" class="nm-sub-link ${activePage === "login" ? "is-active" : ""}">Login</a>
                     <a href="signup.html" class="nm-sub-link ${activePage === "signup" ? "is-active" : ""}">Sign Up</a>`
                  : ""
              }
              ${
                adminUser
                  ? `<a href="admin.html" class="nm-sub-link is-admin ${activePage === "admin" ? "is-active" : ""}">Admin Panel</a>`
                  : ""
              }
            </div>
            <span class="nm-promo-tag">Free Delivery Across India &#8377;499+ · Codes: SAVE10 / INDIA20</span>
          </nav>
        </header>
      `;

      const searchForm = document.getElementById("nm-global-search");
      searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = document.getElementById("nm-search-input").value.trim();
        const cat = document.getElementById("nm-search-cat").value;
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (cat && cat !== "all") params.set("cat", cat);
        window.location.href = `products.html${params.toString() ? "?" + params.toString() : ""}`;
      });

      const logoutBtn = document.getElementById("nm-logout-btn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
          logout();
          showToast("Signed out");
          setTimeout(() => {
            window.location.href = "index.html";
          }, 350);
        });
      }
    }

    // India Location Modal
    if (!document.getElementById("nm-location-modal")) {
      const modal = document.createElement("div");
      modal.id = "nm-location-modal";
      modal.className = "modal-backdrop";
      modal.hidden = true;
      modal.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="loc-modal-title">
          <div class="modal-head">
            <h3 id="loc-modal-title">Choose your delivery location (India)</h3>
            <button type="button" id="nm-loc-close" class="btn btn-sm">&times;</button>
          </div>
          <div class="modal-body">
            <p style="margin:0;font-size:0.86rem;color:var(--ink-muted);">
              Select an Indian city or enter any 6-digit PIN code for delivery availability.
            </p>
            <div class="city-presets">
              <button type="button" class="btn btn-sm" data-preset-city="Mumbai" data-preset-zip="400001">Mumbai 400001</button>
              <button type="button" class="btn btn-sm" data-preset-city="New Delhi" data-preset-zip="110001">Delhi 110001</button>
              <button type="button" class="btn btn-sm" data-preset-city="Bengaluru" data-preset-zip="560001">Bengaluru 560001</button>
              <button type="button" class="btn btn-sm" data-preset-city="Hyderabad" data-preset-zip="500001">Hyderabad 500001</button>
              <button type="button" class="btn btn-sm" data-preset-city="Chennai" data-preset-zip="600001">Chennai 600001</button>
              <button type="button" class="btn btn-sm" data-preset-city="Pune" data-preset-zip="411001">Pune 411001</button>
              <button type="button" class="btn btn-sm" data-preset-city="Ahmedabad" data-preset-zip="380001">Ahmedabad 380001</button>
              <button type="button" class="btn btn-sm" data-preset-city="Kolkata" data-preset-zip="700001">Kolkata 700001</button>
            </div>
            <form id="nm-loc-form" class="form-stack">
              <label class="field">
                <span>City / Town (India)</span>
                <input type="text" id="nm-loc-city" required value="${escapeHtml(loc.city)}" />
              </label>
              <label class="field">
                <span>PIN Code (6 digits)</span>
                <input type="text" id="nm-loc-zip" required pattern="[0-9]{6}" maxlength="6" value="${escapeHtml(loc.zip)}" />
              </label>
              <button type="submit" class="btn btn-yellow btn-full">Apply Indian PIN Code</button>
            </form>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const openLocBtn = document.getElementById("nm-location-btn");
      const closeLocBtn = document.getElementById("nm-loc-close");
      if (openLocBtn) {
        openLocBtn.addEventListener("click", () => {
          modal.hidden = false;
        });
      }
      closeLocBtn.addEventListener("click", () => {
        modal.hidden = true;
      });
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.hidden = true;
      });

      modal.querySelectorAll("[data-preset-city]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.getElementById("nm-loc-city").value = btn.dataset.presetCity;
          document.getElementById("nm-loc-zip").value = btn.dataset.presetZip;
        });
      });

      document.getElementById("nm-loc-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const city = document.getElementById("nm-loc-city").value;
        const zip = document.getElementById("nm-loc-zip").value;
        const updated = setLocation(city, zip);
        const label = document.getElementById("nm-loc-label");
        if (label) label.textContent = `${updated.city} ${updated.zip}`;
        modal.hidden = true;
        showToast(`Delivery updated to ${updated.city} (${updated.zip})`);
        window.dispatchEvent(new CustomEvent("novamart:location-changed", { detail: updated }));
      });
    }

    // Footer
    const footerHost = document.getElementById("nm-footer-host");
    if (footerHost) {
      footerHost.innerHTML = `
        <footer class="nm-footer">
          <button type="button" class="nm-back-top" id="nm-back-top">Back to top</button>
          <div class="container nm-footer-grid">
            <div>
              <h4>Get to Know NovaMart.in</h4>
              <ul>
                <li><a href="about.html">About NovaMart India</a></li>
                <li><a href="products.html">All Indian Products</a></li>
                <li><a href="contact.html">Customer Support (India)</a></li>
              </ul>
            </div>
            <div>
              <h4>Shop Categories</h4>
              <ul>
                <li><a href="products.html?cat=Electronics">Electronics</a></li>
                <li><a href="products.html?cat=Computers">Computers</a></li>
                <li><a href="products.html?cat=Home+%26+Kitchen">Home &amp; Kitchen</a></li>
                <li><a href="products.html?cat=Fashion+%26+Ethnic">Fashion &amp; Ethnic</a></li>
              </ul>
            </div>
            <div>
              <h4>Your Account</h4>
              <ul>
                <li><a href="login.html">Sign In</a></li>
                <li><a href="signup.html">Create Account</a></li>
                <li><a href="cart.html">Shopping Cart</a></li>
                <li><a href="payment.html">Payment (UPI / Card / COD)</a></li>
              </ul>
            </div>
            <div>
              <h4>Store Management</h4>
              <ul>
                <li><a href="admin.html">Admin Dashboard (Admin Only)</a></li>
                <li><span>Delivering in India: ${escapeHtml(loc.city)} (${escapeHtml(loc.zip)})</span></li>
              </ul>
            </div>
          </div>
          <div class="nm-footer-bottom">
            &copy; 2026 NovaMart India (.in). Multi-page HTML, CSS &amp; JavaScript Marketplace.
          </div>
        </footer>
      `;
      document.getElementById("nm-back-top").addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    document.addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-add-cart]");
      if (addBtn) {
        addToCart(addBtn.dataset.addCart, 1);
        return;
      }
      const buyBtn = e.target.closest("[data-buy-now]");
      if (buyBtn) {
        addToCart(buyBtn.dataset.buyNow, 1);
        window.location.href = "payment.html";
      }
    });
  }

  window.NovaStore = {
    escapeHtml,
    formatMoney,
    showToast,
    getUsers,
    getCurrentUser,
    isAdmin,
    loginAdmin,
    logoutAdmin,
    login,
    signup,
    logout,
    getLocation,
    setLocation,
    getProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    getCart,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    getPromoCode,
    applyPromoCode,
    getCartTotals,
    getOrders,
    placeOrder,
    updateOrderStatus,
    renderProductCard,
    renderShell,
  };
})();
