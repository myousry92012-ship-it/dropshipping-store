import { CATEGORY_GROUPS } from "./categories.js";
import { getPublishedProducts } from "./store.js";
import { CANDIDATE_PRODUCTS } from "./catalogue-candidates.js";

const productsRoot = document.getElementById("home-products-grid");
const departmentsRoot = document.getElementById("home-department-grid");
const countRoot = document.getElementById("home-review-count");

const FEATURED_IDS = [
  "cj-1739209765584121856",
  "cj-7BE889B5-A49D-40E1-9492-C811628BE18E",
  "cj-1922968184442175489",
  "cj-1699631651921334272",
  "cj-2607060829181613800",
  "cj-1426752472969515008",
  "cj-1382592991235018752",
  "cj-1363045794600587264"
];

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function categoryName(product) {
  for (const group of CATEGORY_GROUPS) {
    const match = group.items.find(([id]) => id === product.category);
    if (match) return match[1];
  }
  return product.department.replace(/-/g, " ");
}

function productCard(product) {
  const category = categoryName(product);
  return '<article class="home-product-card">' +
    '<a class="home-product-image" href="shop.html?category=' + encodeURIComponent(product.category) + '" aria-label="Explore ' + esc(product.name) + '">' +
      '<img src="' + esc(product.image_url) + '" alt="' + esc(product.name) + '" loading="lazy" decoding="async" onerror="this.hidden=true">' +
      '<span class="home-product-status">UNDER REVIEW</span>' +
    '</a>' +
    '<div class="home-product-details">' +
      '<small>' + esc(category.toUpperCase()) + '</small>' +
      '<h3>' + esc(product.name) + '</h3>' +
      '<a class="home-product-link" href="shop.html?category=' + encodeURIComponent(product.category) + '">Explore category <span>↗</span></a>' +
    '</div>' +
  '</article>';
}

function renderProducts() {
  if (!productsRoot) return;
  const featured = FEATURED_IDS.map(id => CANDIDATE_PRODUCTS.find(product => product.id === id)).filter(Boolean);
  const previews = featured.length ? featured : CANDIDATE_PRODUCTS.slice(0, 8);
  productsRoot.innerHTML = previews.map(productCard).join("");
  if (countRoot) countRoot.textContent = CANDIDATE_PRODUCTS.length + " supplier options being reviewed";
}

function renderDepartments() {
  if (!departmentsRoot) return;
  const activeDepartments = CATEGORY_GROUPS.map(group => {
    const products = CANDIDATE_PRODUCTS.filter(product => product.department === group.id);
    return { ...group, candidateCount: products.length };
  }).filter(group => group.candidateCount > 0);

  departmentsRoot.innerHTML = activeDepartments.map((group, index) =>
    '<a class="home-department-item department-tone-' + (index + 1) + '" href="shop.html?department=' + encodeURIComponent(group.id) + '">' +
      '<span class="home-department-icon">' + group.icon + '</span>' +
      '<span><strong>' + esc(group.name) + '</strong><small>' + group.candidateCount + ' product options</small></span>' +
      '<span class="department-arrow">↗</span>' +
    '</a>'
  ).join("");
}

if (productsRoot) renderProducts();
if (departmentsRoot) renderDepartments();

// Approved products take priority here once products receive owner approval.
const approvedProducts = getPublishedProducts();
if (approvedProducts.length && productsRoot) {
  const approved = approvedProducts.slice(0, 4).map(product => {
    const image = product.image_url && /^https:\/\//i.test(product.image_url)
      ? '<img src="' + esc(product.image_url) + '" alt="' + esc(product.name) + '" loading="lazy">'
      : '<span class="product-placeholder">' + esc(product.name.slice(0, 1).toUpperCase()) + '</span>';
    const price = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(product.retailPriceCad);
    return '<article class="home-product-card approved-home-product"><a class="home-product-image" href="product.html?id=' + encodeURIComponent(product.id) + '">' + image + '</a><div class="home-product-details"><small>' + esc(product.type) + '</small><h3>' + esc(product.name) + '</h3><strong>' + price + '</strong><a class="home-product-link" href="product.html?id=' + encodeURIComponent(product.id) + '">View product ↗</a></div></article>';
  }).join("");
  productsRoot.insertAdjacentHTML("afterbegin", approved);
}
