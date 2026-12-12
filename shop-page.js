import { PRODUCTS, getPublishedProducts } from "./store.js";

const grid = document.getElementById("product-grid");
const heading = document.getElementById("shop-heading");
const count = document.getElementById("shop-count");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
function money(value) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(value);
}
function renderPublished() {
  const products = getPublishedProducts();
  if (!products.length) return;
  grid.replaceChildren();
  const countNumber = document.querySelector(".shop-count strong");
  const countLabel = document.querySelector(".shop-count span");
  if (countNumber) countNumber.textContent = String(products.length).padStart(2, "0");
  if (countLabel) countLabel.textContent = products.length === 1 ? "APPROVED PRODUCT" : "APPROVED PRODUCTS";
  for (const product of products) {
    const card = document.createElement("article");
    card.className = "clean-product-card";
    card.dataset.category = product.category;
    const art = document.createElement("a");
    art.className = "clean-product-image published-image";
    art.href = "product.html?id=" + encodeURIComponent(product.id);
    art.setAttribute("aria-label", "View " + product.name);
    if (product.image_url && /^https:\/\//i.test(product.image_url)) {
      const image = document.createElement("img");
      image.src = product.image_url;
      image.alt = product.name;
      image.loading = "lazy";
      art.appendChild(image);
    } else {
      const symbol = document.createElement("span");
      symbol.className = "concept-symbol"; symbol.textContent = "✳"; art.appendChild(symbol);
    }
    const meta = document.createElement("div");
    meta.className = "clean-product-meta";
    const category = document.createElement("span"); category.textContent = product.type;
    const status = document.createElement("span"); status.className = "status"; status.textContent = "APPROVED CATALOGUE";
    meta.append(category, status);
    const title = document.createElement("h2"); title.textContent = product.name;
    const description = document.createElement("p"); description.textContent = product.description;
    const price = document.createElement("p"); price.className = "published-price"; price.textContent = money(product.retailPriceCad) + " CAD";
    const actions = document.createElement("div"); actions.className = "card-actions";
    const details = document.createElement("a"); details.className = "clean-details-link";
    details.href = "product.html?id=" + encodeURIComponent(product.id); details.textContent = "View details ↗";
    const add = document.createElement("button"); add.className = "store-button"; add.type = "button";
    add.textContent = "Add to cart"; add.dataset.addToCart = product.id;
    actions.append(details, add);
    const buy = document.createElement("button"); buy.type = "button"; buy.className = "buy-now-link";
    buy.textContent = "Buy now"; buy.dataset.buyNow = product.id;
    card.append(art, meta, title, description, price, actions, buy);
    grid.appendChild(card);
  }
  heading.textContent = "Approved products";
  count.textContent = products.length + (products.length === 1 ? " product" : " products");
}
document.querySelectorAll(".category-filter").forEach((button) => {
  button.addEventListener("click", () => {
    const selected = button.dataset.filter;
    let visible = 0;
    grid.querySelectorAll(".clean-product-card[data-category]").forEach((card) => {
      const show = selected === "all" || card.dataset.category === selected;
      card.hidden = !show;
      if (show) visible++;
    });
    document.querySelectorAll(".category-filter").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    heading.textContent = selected === "all" ? "All products" : selected.charAt(0).toUpperCase() + selected.slice(1);
    count.textContent = visible + (visible === 1 ? " product" : " products");
  });
});
renderPublished();
