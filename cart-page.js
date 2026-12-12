import { PRODUCTS, readCart, setCartQuantity, removeFromCart, clearCart, refreshCartBadges } from "./store.js";

const list = document.getElementById("cart-items");
const empty = document.getElementById("cart-empty");
const content = document.getElementById("cart-content");
const countLabel = document.getElementById("cart-item-count");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function artMarkup(art) {
  if (art === "controller") return '<div class="controller"><div class="controller-top"><span class="stick left"></span><span class="dpad">✣</span><span class="stick right"></span><span class="buttons">＋<br>●</span></div><div class="controller-grip"></div></div>';
  if (art === "desk") return '<div class="deskmat"><div class="mat-lines"></div><span>YOUR<br>SPACE.</span></div>';
  if (art === "cable") return '<div class="cable-loop"></div><div class="cable-tip"></div>';
  if (art === "phone") return '<span class="concept-symbol">▯</span>';
  if (art === "light") return '<span class="concept-symbol">✧</span>';
  return '<span class="concept-symbol">⌂</span>';
}

function render() {
  const cart = readCart();
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  countLabel.textContent = count + (count === 1 ? " item" : " items");
  refreshCartBadges();

  if (!cart.length) {
    empty.hidden = false;
    content.hidden = true;
    return;
  }
  empty.hidden = true;
  content.hidden = false;

  list.innerHTML = cart.map((line) => {
    const product = PRODUCTS.find((item) => item.id === line.id);
    return '<article class="cart-line">' +
      '<div class="cart-line-art ' + escapeHtml(product.art) + '" aria-hidden="true">' + artMarkup(product.art) + '</div>' +
      '<div class="cart-line-info"><span class="cart-line-type">' + escapeHtml(product.type) + '</span>' +
      '<h2>' + escapeHtml(product.name) + '</h2><p>' + escapeHtml(product.stage) + '</p>' +
      '<span class="cart-price-note">Price and delivery confirmed after product checks</span></div>' +
      '<div class="cart-line-controls"><div class="quantity-control" aria-label="Quantity controls for ' + escapeHtml(product.name) + '">' +
      '<button type="button" data-qty="' + product.id + '" data-step="-1" aria-label="Decrease quantity">−</button>' +
      '<span>' + line.quantity + '</span>' +
      '<button type="button" data-qty="' + product.id + '" data-step="1" aria-label="Increase quantity">+</button></div>' +
      '<button type="button" class="remove-link" data-remove="' + product.id + '">Remove</button></div></article>';
  }).join("");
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
