import { PRODUCTS } from "./store.js";

const root = document.getElementById("product-detail");
const id = new URLSearchParams(window.location.search).get("id") || "controller-cover";
const product = PRODUCTS.find((item) => item.id === id);

function artMarkup(art) {
  if (art === "controller") return '<div class="controller"><div class="controller-top"><span class="stick left"></span><span class="dpad">✣</span><span class="stick right"></span><span class="buttons">＋<br>●</span></div><div class="controller-grip"></div></div>';
  if (art === "desk") return '<div class="deskmat"><div class="mat-lines"></div><span>YOUR<br>SPACE.</span></div>';
  if (art === "cable") return '<div class="cable-loop"></div><div class="cable-tip"></div>';
  if (art === "phone") return '<span class="concept-symbol">▯</span>';
  if (art === "light") return '<span class="concept-symbol">✧</span>';
  return '<span class="concept-symbol">⌂</span>';
}

if (!product) {
  root.innerHTML = '<div class="product-not-found"><h1>We could not find that product.</h1><a class="primary-button" href="shop.html">Back to the shop</a></div>';
} else {
  document.title = product.name + " — PLAYFORM";
  root.innerHTML = '<div class="product-visual product-detail-art ' + product.art + '">' +
    artMarkup(product.art) + '<span class="visual-label">' + product.type + '</span></div>' +
    '<div class="product-detail-copy"><p class="eyebrow">PLAYFORM / PRODUCT PREVIEW</p>' +
    '<span class="status">PRE-LAUNCH RESEARCH</span><h1>' + product.name + '</h1>' +
    '<p class="product-copy">' + product.description + '</p>' +
    '<div class="product-stage"><span>RESEARCH STATUS</span><strong>' + product.stage + '</strong></div>' +
    '<h2>What we are checking</h2><p>' + product.detail + '</p>' +
    '<div class="note-panel">Preview cart only. This item is not currently for sale. We have not confirmed a retail price, exact variant, stock or delivery date. No payment or order will be taken.</div>' +
    '<div class="product-actions"><button class="store-button store-button-dark" type="button" data-add-to-cart="' + product.id + '">Add to cart</button>' +
    '<button class="store-button store-button-outline" type="button" data-buy-now="' + product.id + '">Buy now</button></div>' +
    '<a class="text-link" href="shop.html">← Back to the collection</a></div>';
}
