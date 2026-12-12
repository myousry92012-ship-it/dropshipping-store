export const PRODUCTS = [
  { id: "controller-cover", name: "Controller covers", category: "gaming", type: "GAMING ACCESSORIES", description: "Protective covers designed to add grip and personal style to a compatible gaming controller.", detail: "We are checking exact controller compatibility, fit, material feel, durability and supplier quality before selecting a version.", art: "controller", stage: "Compatibility review" },
  { id: "desk-mat", name: "Desk mats", category: "gaming", type: "GAMING / DESK", description: "A large surface for your keyboard, mouse and everyday desk essentials.", detail: "We are checking dimensions, material, edge stitching, surface feel, packaging and the full delivered cost.", art: "desk", stage: "Supplier review" },
  { id: "cable-organizer", name: "Magnetic cable organizers", category: "gaming", type: "DESK ORGANIZATION", description: "Small cable clips intended to keep charging and desk cables neat and easy to reach.", detail: "This is the first sample candidate. The exact pack, stock, magnet strength, adhesive quality and Canadian shipping still need to be checked in person.", art: "cable", stage: "Sample candidate — not approved for sale" },
  { id: "phone-stand", name: "Adjustable phone stand", category: "phone", type: "PHONE ACCESSORIES", description: "A compact stand concept for keeping a phone upright on a desk or table.", detail: "We are checking stability, adjustment range, device fit, material quality and shipping.", art: "phone", stage: "Supplier review" },
  { id: "led-night-light", name: "Acrylic LED night light", category: "room", type: "ROOM ACCESSORIES", description: "A small room-lighting concept for a desk or bedroom.", detail: "Electrical safety, power source, plug type, certification, battery shipping and returns must be verified before this can be considered.", art: "light", stage: "Safety review required" },
  { id: "kitchen-organizer", name: "Kitchen storage organizer", category: "kitchen", type: "HOME ORGANIZATION", description: "A storage concept intended to help organize everyday kitchen items.", detail: "We are checking dimensions, materials, stability, cleaning instructions and supplier consistency.", art: "kitchen", stage: "Supplier review" }
];

const CART_KEY = "playform-preview-cart-v1";

export function findProduct(id) {
  return PRODUCTS.find((product) => product.id === id) || null;
}

export function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((line) => line && findProduct(line.id))
      .map((line) => ({ id: line.id, quantity: Math.max(1, Math.min(99, Number.parseInt(line.quantity, 10) || 1)) }));
  } catch {
    return [];
  }
}

function writeCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    return true;
  } catch {
    showToast("Your browser could not save the preview cart.");
    return false;
  }
}

export function cartCount() {
  return readCart().reduce((total, line) => total + line.quantity, 0);
}

export function addToCart(id, quantity = 1) {
  if (!findProduct(id)) return false;
  const cart = readCart();
  const existing = cart.find((line) => line.id === id);
  if (existing) existing.quantity = Math.min(99, existing.quantity + quantity);
  else cart.push({ id, quantity: Math.max(1, Math.min(99, quantity)) });
  writeCart(cart);
  refreshCartBadges();
  return true;
}

export function setCartQuantity(id, quantity) {
  const cart = readCart();
  const line = cart.find((item) => item.id === id);
  if (!line) return;
  if (quantity <= 0) writeCart(cart.filter((item) => item.id !== id));
  else {
    line.quantity = Math.min(99, Math.max(1, quantity));
    writeCart(cart);
  }
  refreshCartBadges();
}

export function removeFromCart(id) {
  writeCart(readCart().filter((line) => line.id !== id));
  refreshCartBadges();
}

export function clearCart() {
  writeCart([]);
  refreshCartBadges();
}

export function refreshCartBadges() {
  const count = cartCount();
  document.querySelectorAll("[data-cart-count]").forEach((node) => {
    node.textContent = String(count);
    node.setAttribute("aria-label", count + " items in cart");
  });
}

function showToast(message) {
  let toast = document.getElementById("store-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "store-toast";
    toast.className = "store-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add-to-cart], [data-buy-now]");
  if (!button) return;
  const id = button.dataset.addToCart || button.dataset.buyNow;
  if (!addToCart(id)) return;
  if (button.hasAttribute("data-buy-now")) {
    window.location.href = "cart.html";
    return;
  }
  const original = button.dataset.originalLabel || button.textContent.trim();
  button.dataset.originalLabel = original;
  button.textContent = "Added ✓";
  button.classList.add("is-added");
  showToast("Added to your preview cart. Checkout is not active yet.");
  window.setTimeout(() => {
    button.textContent = original;
    button.classList.remove("is-added");
  }, 1500);
});

refreshCartBadges();
window.addEventListener("storage", refreshCartBadges);
