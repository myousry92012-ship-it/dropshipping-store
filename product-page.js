import { PRODUCTS } from "./store.js";

const root = document.getElementById("product-detail");
const id = new URLSearchParams(window.location.search).get("id") || "controller-cover";
const product = PRODUCTS.find((item) => item.id === id);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
function artMarkup(product) {
  if (product.image_url && /^https:\/\//i.test(product.image_url)) {
    return '<img src="' + escapeHtml(product.image_url) + '" alt="' + escapeHtml(product.name) + '" loading="lazy">';
  }
  if (product.art === "controller") return '<div class="controller"><div class="controller-top"><span class="stick left"></span><span class="dpad">✣</span><span class="stick right"></span><span class="buttons">＋<br>●</span></div><div class="controller-grip"></div></div>';
  if (product.art === "desk") return '<div class="deskmat"><div class="mat-lines"></div><span>YOUR<br>SPACE.</span></div>';
  if (product.art === "cable") return '<div class="cable-loop"></div><div class="cable-tip"></div>';
  if (product.art === "phone") return '<span class="concept-symbol">▯</span>';
  if (product.art === "light") return '<span class="concept-symbol">✧</span>';
  return '<span class="concept-symbol">⌂</span>';
}
if (!product) {
  root.innerHTML = '<div class="product-not-found"><h1>We could not find that product.</h1><a class="primary-button" href="shop.html">Back to the shop</a></div>';
} else {
  document.title = product.name + " — PLAYFORM";
  const published = product.isPublished === true;
  const price = published && product.retailPriceCad > 0
    ? '<p class="product-retail-price">' + new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(product.retailPriceCad) + ' CAD</p>'
    : '<p class="price-pending">Retail price being researched</p>';
  const stage = published ? "PARENT-APPROVED CATALOGUE" : "PRE-LAUNCH RESEARCH";
  root.innerHTML =
    '<div class="product-visual product-detail-art ' + escapeHtml(product.art) + '">' +
    artMarkup(product) + '<span class="visual-label">' + escapeHtml(product.type) + '</span></div>' +
    '<div class="product-detail-copy"><p class="eyebrow">PLAYFORM / PRODUCT PREVIEW</p>' +
    '<span class="status">' + stage + '</span><h1>' + escapeHtml(product.name) + '</h1>' +
    price +
    '<p class="product-copy">' + escapeHtml(product.description) + '</p>' +
    '<div class="product-stage"><span>CATALOGUE STATUS</span><strong>' + escapeHtml(product.stage) + '</strong></div>' +
    (!published ? '<h2>What we are checking</h2><p>' + escapeHtml(product.detail) + '</p>' : '') +
    '<div class="note-panel">' + (published
      ? 'This is the approved catalogue preview. Checkout is not enabled yet, so this page cannot accept an order or payment.'
      : 'Preview cart only. This idea is not currently for sale. We have not confirmed a retail price, exact variant, stock or delivery date. No payment or order will be taken.') + '</div>' +
    '<div class="product-actions"><button class="store-button store-button-dark" type="button" data-add-to-cart="' + escapeHtml(product.id) + '">Add to cart</button>' +
    '<button class="store-button store-button-outline" type="button" data-buy-now="' + escapeHtml(product.id) + '">Buy now</button></div>' +
    '<a class="text-link" href="shop.html">← Back to the collection</a></div>';
}
