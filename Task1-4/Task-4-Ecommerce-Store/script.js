(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const API = "https://fakestoreapi.com/products";
  const CART_KEY = "forma.cart.v1";
  let products = [],
    cart = loadCart(),
    activeCategory = "all";
  const money = (amount) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  function loadCart() {
    try {
      const value = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }
  function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }
  function safeText(value) {
    return String(value).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  }
  async function loadProducts() {
    $("#status").textContent = "Loading the collection…";
    try {
      const response = await fetch(API);
      if (!response.ok)
        throw new Error("Could not load products. Please refresh the page.");
      products = await response.json();
      renderProducts();
      $("#status").textContent = "";
    } catch (error) {
      $("#status").textContent = error.message;
    }
  }
  function renderProducts() {
    const query = $("#searchInput").value.trim().toLowerCase();
    const sort = $("#sortSelect").value;
    let list = products.filter(
      (p) =>
        (activeCategory === "all" || p.category === activeCategory) &&
        p.title.toLowerCase().includes(query),
    );
    if (sort === "price-low") list.sort((a, b) => a.price - b.price);
    if (sort === "price-high") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating.rate - a.rating.rate);
    $("#resultCount").textContent = `${list.length} products`;
    $("#productGrid").innerHTML = list
      .map(
        (p) => `
      <article class="product-card"><div class="product-image"><img src="${safeText(p.image)}" alt="${safeText(p.title)}" loading="lazy"></div>
      <p class="product-category">${safeText(p.category)}</p><h3>${safeText(p.title)}</h3>
      <div class="product-bottom"><span class="price">${money(p.price)}</span><span class="rating">★ ${Number(p.rating.rate).toFixed(1)} (${p.rating.count})</span></div>
      <button class="add-btn" data-add="${p.id}" type="button">ADD TO BAG +</button></article>`,
      )
      .join("");
    if (!list.length)
      $("#productGrid").innerHTML =
        '<p class="status">No matching products. Try another search.</p>';
  }
  function addToCart(id) {
    const item = cart.find((row) => row.id === id);
    if (item) item.quantity++;
    else cart.push({ id, quantity: 1 });
    saveCart();
    renderCart();
  }
  function changeQuantity(id, delta) {
    const item = cart.find((row) => row.id === id);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) cart = cart.filter((row) => row.id !== id);
    saveCart();
    renderCart();
  }
  function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    $("#cartCount").textContent = count;
    $("#drawerCount").textContent = count;
    const rows = cart
      .map((item) => ({
        ...item,
        product: products.find((p) => p.id === item.id),
      }))
      .filter((item) => item.product);
    $("#cartItems").innerHTML = rows
      .map(
        ({ id, quantity, product }) => `
      <div class="cart-row"><img src="${safeText(product.image)}" alt=""><div><h3>${safeText(product.title)}</h3><small>${money(product.price)} each</small>
      <div class="quantity"><button data-qty="${id}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${quantity}</span><button data-qty="${id}" data-delta="1" aria-label="Increase quantity">+</button></div></div>
      <button class="remove-btn" data-remove="${id}">Remove</button></div>`,
      )
      .join("");
    $("#emptyCart").style.display = rows.length ? "none" : "block";
    const subtotal = rows.reduce(
      (sum, row) => sum + row.product.price * row.quantity,
      0,
    );
    const shipping = subtotal === 0 || subtotal >= 75 ? 0 : 6.99,
      tax = subtotal * 0.08;
    $("#subtotal").textContent = money(subtotal);
    $("#shipping").textContent = money(shipping);
    $("#tax").textContent = money(tax);
    $("#total").textContent = money(subtotal + shipping + tax);
    $("#checkoutBtn").disabled = rows.length === 0;
    $("#checkoutBtn").style.opacity = rows.length ? 1 : 0.5;
  }
  function openCart(open) {
    $("#cartDrawer").classList.toggle("open", open);
    $("#overlay").classList.toggle("open", open);
    $("#cartDrawer").setAttribute("aria-hidden", String(!open));
  }
  $("#productGrid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-add]");
    if (button) addToCart(Number(button.dataset.add));
  });
  $("#categoryFilters").addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    document
      .querySelectorAll("[data-category]")
      .forEach((b) => b.classList.toggle("active", b === button));
    renderProducts();
  });
  $("#searchInput").addEventListener("input", renderProducts);
  $("#sortSelect").addEventListener("change", renderProducts);
  $("#cartItems").addEventListener("click", (event) => {
    const qty = event.target.closest("[data-qty]"),
      remove = event.target.closest("[data-remove]");
    if (qty) changeQuantity(Number(qty.dataset.qty), Number(qty.dataset.delta));
    if (remove) {
      cart = cart.filter((item) => item.id !== Number(remove.dataset.remove));
      saveCart();
      renderCart();
    }
  });
  $("#cartToggle").addEventListener("click", () => openCart(true));
  $("#closeCart").addEventListener("click", () => openCart(false));
  $("#overlay").addEventListener("click", () => openCart(false));
  $("#checkoutBtn").addEventListener("click", () => {
    if (!cart.length) return;
    $("#checkoutModal").hidden = false;
  });
  function closeModal() {
    $("#checkoutModal").hidden = true;
    cart = [];
    saveCart();
    renderCart();
    openCart(false);
  }
  $("#closeModal").addEventListener("click", () => {
    $("#checkoutModal").hidden = true;
  });
  $("#doneBtn").addEventListener("click", closeModal);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      openCart(false);
      $("#checkoutModal").hidden = true;
    }
  });
  loadProducts().then(renderCart);
})();
