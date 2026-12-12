import { PRODUCTS, readCart, setCartQuantity, removeFromCart, clearCart, refreshCartBadges } from "./store.js";

const list = document.getElementById("cart-items");
const empty = document.getElementById("cart-empty");
const content = document.getElementById("cart-content");
const countLabel = document.getElementById("cart-item-count");
const subtotalLabel = document.getElementById("summary-subtotal");
const itemCountSummary = document.getElementById("summary-count");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
function money(value) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(value);
}
function artMarkup(product) {
  if (product.image_url && /^https:\/\//i.test(product.image_url)) {
    return '<img src="' + escapeHtml(product.image_url) + '" alt="" loading="lazy">';
  }
  if (product.art === "controller") return '<div class="controller"><div class="controller-top"><span class="stick left"></span><span class="dpad">✣</span><span class="stick right"></span><span class="buttons">＋<br>●</span></div><div class="controller-grip"></div></div>';
  if (product.art === "desk") return '<div class="deskmat"><div class="mat-lines"></div><span>YOUR<br>SPACE.</span></div>';
  if (product.art === "cable") return '<div class="cable-loop"></div><div class="cable-tip"></div>';
  if (product.art === "phone") return '<span class="concept-symbol">▯</span>';
  if (product.art === "light") return '<span class="concept-symbol">✧</span>';
  return '<span class="concept-symbol">⌂</span>';
}
function render() {
  const cart = readCart();
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const products = cart.map((line) => ({ line, product: PRODUCTS.find((item) => item.id === line.id) })).filter((item) => item.product);
  countLabel.textContent = count + (count === 1 ? " item" : " items");
  itemCountSummary.textContent = String(count) + (count === 1 ? " item" : " items");
  refreshCartBadges();

  if (!products.length) {
    empty.hidden = false;
    content.hidden = true;
    return;
  }
  empty.hidden = true;
  content.hidden = false;
  let subtotal = 0;
  let allPriced = true;

  list.innerHTML = products.map(({ line, product }) => {
    const hasPrice = Number.isFinite(product.retailPriceCad) && product.retailPriceCad > 0;
    if (hasPrice) subtotal += product.retailPriceCad * line.quantity;
    else allPriced = false;
    const priceText = hasPrice ? money(product.retailPriceCad) + " each" : "Retail price being researched";
    const lineTotal = hasPrice ? '<strong>' + money(product.retailPriceCad * line.quantity) + '</strong>' : "";
    const safeName = escapeHtml(product.name);
    return '<article class="cart-line">' +
      '<div class="cart-line-art ' + escapeHtml(product.art) + '" aria-hidden="true">' + artMarkup(product) + '</div>' +
      '<div class="cart-line-info"><span class="cart-line-type">' + escapeHtml(product.type) + '</span>' +
      '<h2>' + safeName + '</h2><p>' + escapeHtml(product.stage) + '</p>' +
      '<span class="cart-price-note">' + escapeHtml(priceText) + '</span><div class="cart-line-total">' + lineTotal + '</div></div>' +
      '<div class="cart-line-controls"><div class="quantity-control" aria-label="Quantity controls for ' + safeName + '">' +
      '<button type="button" data-qty="' + escapeHtml(product.id) + '" data-step="-1" aria-label="Decrease quantity">−</button>' +
      '<span>' + line.quantity + '</span>' +
      '<button type="button" data-qty="' + escapeHtml(product.id) + '" data-step="1" aria-label="Increase quantity">+</button></div>' +
      '<button type="button" class="remove-link" data-remove="' + escapeHtml(product.id) + '">Remove</button></div></article>';
  }).join("");

  subtotalLabel.textContent = allPriced ? money(subtotal) + " CAD" : "Some prices not confirmed";
}
list.addEventListener("click", (event) => {
  const qtyButton = event.target.closest("[data-qty]");
  const removeButton = event.target.closest("[data-remove]");
  if (qtyButton) {
    const line = readCart().find((item) => item.id === qtyButton.dataset.qty);
    if (line) setCartQuantity(line.id, line.quantity + Number(qtyButton.dataset.step));
    render();
  } else if (removeButton) {
    removeFromCart(removeButton.dataset.remove);
    render();
  }
});
document.getElementById("clear-cart").addEventListener("click", () => {
  clearCart();
  render();
});
render();
