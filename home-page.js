import { CATEGORY_GROUPS } from "./categories.js";
import { getPublishedProducts } from "./store.js";
import { CANDIDATE_PRODUCTS } from "./catalogue-candidates.js";

const departmentsRoot = document.getElementById("home-departments");
const researchRoot = document.getElementById("research-products");
const featuredRoot = document.getElementById("featured-products");
const approvedSection = document.getElementById("approved-section");

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function renderDepartments() {
  if (!departmentsRoot) return;
  departmentsRoot.innerHTML = CATEGORY_GROUPS.map((group, index) =>
    '<a class="home-department-item department-tone-' + (index + 1) + '" href="shop.html?department=' + encodeURIComponent(group.id) + '">' +
      '<span class="home-department-icon">' + group.icon + '</span>' +
      '<span><strong>' + esc(group.name) + '</strong><small>' + group.items.length + ' categories</small></span>' +
      '<span class="department-arrow">↗</span>' +
    '</a>'
  ).join("");
}

function candidateCard(product) {
  return '<article class="research-product-card">' +
    '<div class="research-product-image"><img src="' + esc(product.image_url) + '" alt="' + esc(product.name) + '" loading="lazy"><span class="review-badge">UNDER REVIEW</span></div>' +
    '<div class="research-product-body"><small>' + esc(product.department.toUpperCase()) + ' / CANDIDATE</small>' +
      '<h3>' + esc(product.name) + '</h3><p>' + esc(product.description) + '</p>' +
      '<a href="shop.html?category=' + encodeURIComponent(product.category) + '">Explore category <span>↗</span></a>' +
    '</div></article>';
}

function approvedCard(product) {
  const image = product.image_url && /^https:\/\//i.test(product.image_url)
    ? '<img src="' + esc(product.image_url) + '" alt="' + esc(product.name) + '" loading="lazy">'
    : '<span class="product-placeholder">' + esc(product.name.slice(0, 1).toUpperCase()) + '</span>';
  const price = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(product.retailPriceCad);
  return '<article class="market-product-card"><a class="market-product-art" href="product.html?id=' + encodeURIComponent(product.id) + '">' + image + '</a>' +
    '<div class="market-product-body"><small>' + esc(product.type) + '</small><h3><a href="product.html?id=' + encodeURIComponent(product.id) + '">' + esc(product.name) + '</a></h3>' +
    '<p>' + esc(product.description) + '</p><strong class="market-price">' + price + '</strong>' +
    '<div class="market-product-actions"><a href="product.html?id=' + encodeURIComponent(product.id) + '">View details</a><button type="button" data-add-to-cart="' + esc(product.id) + '">Add to cart</button></div></div></article>';
}

if (departmentsRoot) renderDepartments();
if (researchRoot) researchRoot.innerHTML = CANDIDATE_PRODUCTS.map(candidateCard).join("");

const approvedProducts = getPublishedProducts();
if (approvedProducts.length && featuredRoot && approvedSection) {
  approvedSection.hidden = false;
  featuredRoot.innerHTML = approvedProducts.slice(0, 8).map(approvedCard).join("");
}
