(() => {
  const products = Array.isArray(window.PLAYFORM_PRODUCTS) ? window.PLAYFORM_PRODUCTS : [];
  const grid = document.getElementById("store-product-grid");
  if (!grid) return;

  const money = value => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(value);
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
  const statusLabel = status => status === "reject" ? "Parked for now" : status === "shortlist" ? "Final review" : "In research";
  const cartKey = "playform-preview-cart-v1";
  let selectedCategory = "all";
  let query = "";
  let cart = readCart();
  let toastTimer;

  function readCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(cartKey) || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(item => item && typeof item.id === "string" && products.some(p => p.id === item.id))
        .map(item => ({ id: item.id, qty: Math.max(1, Math.min(99, Number(item.qty) || 1)) }));
    } catch (_) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem(cartKey, JSON.stringify(cart)); } catch (_) { /* cart still works for this visit */ }
  }
  function getProduct(id) { return products.find(p => p.id === id); }
  function renderProducts() {
    const visible = products.filter(p =>
      (selectedCategory === "all" || p.category === selectedCategory) &&
      (!query || (p.name + " " + p.category + " " + p.variant).toLowerCase().includes(query))
    );
    document.getElementById("result-count").textContent = visible.length === products.length
      ? "Showing all " + products.length + " preview items"
      : "Showing " + visible.length + " of " + products.length + " items";
    grid.innerHTML = visible.length ? visible.map((p, index) => {
      const statusClass = p.status === "reject" ? "parked" : "research";
      return '<article class="store-product-card">' +
        '<div class="store-card-image"><span class="store-card-index">' + String(index + 1).padStart(2, "0") + ' / PF</span>' +
        '<span class="store-card-status ' + statusClass + '">' + escapeHtml(statusLabel(p.status)) + '</span>' +
        '<img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.name) + '" loading="lazy" onerror="this.style.display=\'none\'"></div>' +
        '<div class="store-card-content"><div class="store-card-meta"><span>' + escapeHtml(p.category) + '</span><span>PREVIEW ITEM</span></div>' +
        '<h3 class="store-card-title">' + escapeHtml(p.name) + '</h3><p class="store-card-variant">' + escapeHtml(p.variant) + '</p>' +
        '<div class="store-card-price"><div><span>Preview price</span><strong>' + money(p.targetPriceCAD) + '</strong></div></div>' +
        '<p class="store-card-delivery">Estimated delivery window: ' + escapeHtml(p.shippingDays) + '</p>' +
        '<div class="store-card-actions"><button class="store-add-button" type="button" data-add-cart="' + escapeHtml(p.id) + '">Add to Cart</button>' +
        '<button class="store-buy-button" type="button" data-buy-now="' + escapeHtml(p.id) + '">Buy Now</button></div></div></article>';
    }).join("") : '<div class="store-empty-results"><strong>No matches found.</strong><p>Try another search or category.</p></div>';
    document.getElementById("all-count").textContent = String(products.length);
  }
  function cartTotals() {
    const quantity = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => {
      const p = getProduct(item.id);
      return sum + (p ? p.targetPriceCAD * item.qty : 0);
    }, 0);
    return { quantity, subtotal };
  }
  function renderCart() {
    const { quantity, subtotal } = cartTotals();
    document.getElementById("cart-count").textContent = String(quantity);
    document.getElementById("cart-header-count").textContent = "(" + quantity + ")";
    document.getElementById("cart-subtotal").textContent = money(subtotal);
    document.getElementById("order-now").disabled = quantity === 0;
    const root = document.getElementById("cart-items");
    if (!cart.length) {
      root.innerHTML = '<div class="cart-empty"><span>◇</span><h3>Your cart is waiting.</h3><p>Find something useful in the collection and add it here.</p><button type="button" class="text-link" id="continue-shopping">Continue shopping ↗</button></div>';
      const continueButton = document.getElementById("continue-shopping");
      if (continueButton) continueButton.addEventListener("click", closeCart);
      return;
    }
    root.innerHTML = cart.map(item => {
      const p = getProduct(item.id);
      if (!p) return "";
      return '<article class="cart-item"><div class="cart-item-image"><img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.name) + '" onerror="this.style.display=\'none\'"></div>' +
        '<div class="cart-item-info"><strong>' + escapeHtml(p.name) + '</strong><small>' + escapeHtml(p.category) + ' · Preview item</small>' +
        '<div class="cart-quantity"><button type="button" data-qty="' + escapeHtml(p.id) + '" data-change="-1" aria-label="Decrease quantity">−</button><span>' + item.qty + '</span>' +
        '<button type="button" data-qty="' + escapeHtml(p.id) + '" data-change="1" aria-label="Increase quantity">+</button></div></div>' +
        '<div class="cart-item-side"><strong>' + money(p.targetPriceCAD * item.qty) + '</strong><button type="button" class="cart-remove" data-remove="' + escapeHtml(p.id) + '">Remove</button></div></article>';
    }).join("");
  }
  function showToast(message) {
    const toast = document.getElementById("store-toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2100);
  }
  function addItem(id, openAfter = false) {
    const p = getProduct(id);
    if (!p) return;
    const existing = cart.find(item => item.id === id);
    if (existing) existing.qty = Math.min(99, existing.qty + 1);
    else cart.push({ id, qty: 1 });
    saveCart();
    renderCart();
    showToast(p.name + " added to your preview cart");
    if (openAfter) openCart();
  }
  function openCart() {
    document.getElementById("cart-backdrop").hidden = false;
    document.getElementById("cart-drawer").hidden = false;
    document.body.classList.add("cart-open");
    document.getElementById("close-cart").focus();
  }
  function closeCart() {
    document.getElementById("cart-backdrop").hidden = true;
    document.getElementById("cart-drawer").hidden = true;
    document.body.classList.remove("cart-open");
    document.getElementById("open-cart").focus();
  }
  function openFinalStep() {
    if (!cart.length) return;
    document.getElementById("checkout-backdrop").hidden = false;
    document.getElementById("close-checkout").focus();
  }
  function closeFinalStep() {
    document.getElementById("checkout-backdrop").hidden = true;
  }

  document.getElementById("store-filters").addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    selectedCategory = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    renderProducts();
  });
  document.getElementById("product-search").addEventListener("input", event => {
    query = event.target.value.trim().toLowerCase();
    renderProducts();
  });
  document.querySelectorAll("[data-category-jump]").forEach(button => {
    button.addEventListener("click", () => {
      const category = button.dataset.categoryJump;
      selectedCategory = category;
      document.querySelectorAll("[data-filter]").forEach(item => {
        const active = item.dataset.filter === category;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      renderProducts();
      document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
    });
  });
  grid.addEventListener("click", event => {
    const add = event.target.closest("[data-add-cart]");
    const buy = event.target.closest("[data-buy-now]");
    if (add) addItem(add.dataset.addCart, false);
    if (buy) addItem(buy.dataset.buyNow, true);
  });
  document.getElementById("cart-items").addEventListener("click", event => {
    const qtyButton = event.target.closest("[data-qty]");
    const removeButton = event.target.closest("[data-remove]");
    if (qtyButton) {
      const item = cart.find(entry => entry.id === qtyButton.dataset.qty);
      if (!item) return;
      item.qty = Math.max(0, Math.min(99, item.qty + Number(qtyButton.dataset.change)));
      cart = cart.filter(entry => entry.qty > 0);
      saveCart();
      renderCart();
    }
    if (removeButton) {
      cart = cart.filter(entry => entry.id !== removeButton.dataset.remove);
      saveCart();
      renderCart();
    }
  });
  document.getElementById("open-cart").addEventListener("click", openCart);
  document.getElementById("close-cart").addEventListener("click", closeCart);
  document.getElementById("cart-backdrop").addEventListener("click", closeCart);
  document.getElementById("order-now").addEventListener("click", openFinalStep);
  document.getElementById("close-checkout").addEventListener("click", closeFinalStep);
  document.getElementById("done-checkout").addEventListener("click", closeFinalStep);
  document.getElementById("checkout-backdrop").addEventListener("click", event => {
    if (event.target.id === "checkout-backdrop") closeFinalStep();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeFinalStep();
      if (!document.getElementById("cart-drawer").hidden) closeCart();
    }
  });
  renderProducts();
  renderCart();
})();