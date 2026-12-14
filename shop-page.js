import { getPublishedProducts } from "./store.js";
import { CATEGORY_GROUPS, findCategory } from "./categories.js";
import { CANDIDATE_PRODUCTS, candidateMatches } from "./catalogue-candidates.js";

const grid = document.getElementById("product-grid");
const heading = document.getElementById("shop-heading");
const count = document.getElementById("shop-count");
const searchBox = document.getElementById("catalogue-search");
const sortBox = document.getElementById("catalogue-sort");
const headerSearch = document.getElementById("shop-search");
const sidebar = document.getElementById("shop-sidebar");
const filterToggle = document.getElementById("mobile-filter-toggle");
const activeFilters = document.getElementById("active-filter-row");
const params = new URLSearchParams(location.search);
const initialQuery = params.get("q") || "";
const initialCategory = params.get("category") || "";
const initialDepartment = params.get("department") || "";
const selectedCategory = findCategory(initialCategory);
const selectedDepartment = CATEGORY_GROUPS.find(group => group.id === initialDepartment);

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
function money(value) {
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(value);
}
function renderNavigation() {
  const root = document.getElementById("shop-category-groups");
  if (!root) return;
  root.innerHTML = CATEGORY_GROUPS.map(group => {
    const isOpen = group.id === initialDepartment || group.id === (selectedCategory || {}).group;
    return '<details class="shop-department"' + (isOpen ? " open" : "") + '><summary><span class="sidebar-dept-icon">' + group.icon + '</span>' + esc(group.name) + '<small>' + group.items.length + '</small></summary>' +
      '<div class="shop-category-list">' + group.items.map(([id, name]) =>
        '<a class="shop-category-link' + (id === initialCategory ? " active" : "") + '" href="shop.html?category=' + encodeURIComponent(id) + '">' + esc(name) + '</a>'
      ).join("") + '</div></details>';
  }).join("");
}
function approvedCard(product) {
  const card = document.createElement("article");
  card.className = "market-product-card";
  const link = document.createElement("a");
  link.className = "market-product-art";
  link.href = "product.html?id=" + encodeURIComponent(product.id);
  if (product.image_url && /^https:\/\//i.test(product.image_url)) {
    const image = document.createElement("img");
    image.src = product.image_url; image.alt = product.name; image.loading = "lazy";
    link.appendChild(image);
  } else {
    const placeholder = document.createElement("span");
    placeholder.className = "product-placeholder"; placeholder.textContent = product.name.slice(0, 1).toUpperCase();
    link.appendChild(placeholder);
  }
  const body = document.createElement("div"); body.className = "market-product-body";
  const label = document.createElement("small"); label.textContent = product.type;
  const title = document.createElement("h3");
  const titleLink = document.createElement("a"); titleLink.href = link.href; titleLink.textContent = product.name; title.appendChild(titleLink);
  const description = document.createElement("p"); description.textContent = product.description;
  const price = document.createElement("strong"); price.className = "market-price"; price.textContent = money(product.retailPriceCad);
  const actions = document.createElement("div"); actions.className = "market-product-actions";
  const details = document.createElement("a"); details.href = link.href; details.textContent = "View details";
  const add = document.createElement("button"); add.type = "button"; add.dataset.addToCart = product.id; add.textContent = "Add to cart";
  actions.append(details, add); body.append(label, title, description, price, actions); card.append(link, body);
  return card;
}
function candidateCard(product) {
  const card = document.createElement("article");
  card.className = "research-product-card";
  const art = document.createElement("div"); art.className = "research-product-image";
  const image = document.createElement("img"); image.src = product.image_url; image.alt = product.name; image.loading = "lazy";
  const badge = document.createElement("span"); badge.className = "review-badge"; badge.textContent = "UNDER REVIEW";
  art.append(image, badge);
  const body = document.createElement("div"); body.className = "research-product-body";
  const label = document.createElement("small"); label.textContent = "SUPPLIER CANDIDATE";
  const title = document.createElement("h3"); title.textContent = product.name;
  const description = document.createElement("p"); description.textContent = product.description;
  const link = document.createElement("a"); link.href = "shop.html?category=" + encodeURIComponent(product.category); link.textContent = "Explore category ↗";
  body.append(label, title, description, link); card.append(art, body);
  return card;
}
function candidateMatchesFilters(product, query) {
  if (!candidateMatches(product, query)) return false;
  if (initialCategory) return product.category === initialCategory;
  if (initialDepartment) return product.department === initialDepartment;
  return true;
}
function productMatchesFilters(product, query) {
  if (query && ![product.name, product.description, product.type, product.category].join(" ").toLowerCase().includes(query)) return false;
  if (initialCategory) return product.category === initialCategory;
  if (initialDepartment) {
    const group = selectedDepartment;
    if (!group) return false;
    const categoryIds = group.items.map(item => item[0]);
    const categoryNames = group.items.map(item => item[1].toLowerCase());
    return categoryIds.includes(product.category) || categoryNames.some(name => (product.type + " " + product.category).toLowerCase().includes(name));
  }
  return true;
}
function renderActiveFilter() {
  if (!activeFilters) return;
  const label = selectedCategory ? selectedCategory.name : selectedDepartment ? selectedDepartment.name : "";
  activeFilters.innerHTML = label
    ? '<span class="active-filter-chip">' + esc(label) + '<a href="shop.html" aria-label="Clear category filter">×</a></span>'
    : '<span class="active-filter-hint">Browse a department on the left, or search the whole store.</span>';
}
function render() {
  const query = (searchBox?.value || headerSearch?.value || "").trim().toLowerCase();
  let approved = getPublishedProducts().filter(product => productMatchesFilters(product, query));
  let candidates = CANDIDATE_PRODUCTS.filter(product => candidateMatchesFilters(product, query));

  if (sortBox?.value === "name") {
    approved.sort((a, b) => a.name.localeCompare(b.name));
    candidates.sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sortBox?.value === "price-low") approved.sort((a, b) => a.retailPriceCad - b.retailPriceCad);
  if (sortBox?.value === "price-high") approved.sort((a, b) => b.retailPriceCad - a.retailPriceCad);

  const title = selectedCategory ? selectedCategory.name : selectedDepartment ? selectedDepartment.name : "All products";
  if (heading) heading.textContent = title;
  if (count) count.textContent = approved.length + " approved · " + candidates.length + " under review";
  if (grid) {
    grid.replaceChildren();
    approved.forEach(product => grid.appendChild(approvedCard(product)));
    candidates.forEach(product => grid.appendChild(candidateCard(product)));
    if (!approved.length && !candidates.length) {
      const empty = document.createElement("div"); empty.className = "shop-empty";
      const h = document.createElement("h2"); h.textContent = "No matching products in this category yet";
      const p = document.createElement("p"); p.textContent = "Try another search or select a different department. You can also ask ARVANT AI to help find the right category.";
      const ai = document.createElement("button"); ai.type = "button"; ai.className = "market-button"; ai.dataset.openAssistant = ""; ai.textContent = "Ask ARVANT AI";
      empty.append(h, p, ai); grid.appendChild(empty);
    }
  }
  renderActiveFilter();
}
if (headerSearch) headerSearch.value = initialQuery;
if (searchBox) {
  searchBox.value = initialQuery;
  searchBox.addEventListener("input", () => { if (headerSearch) headerSearch.value = searchBox.value; render(); });
}
if (headerSearch) headerSearch.addEventListener("input", () => { if (searchBox) searchBox.value = headerSearch.value; render(); });
sortBox?.addEventListener("change", render);
filterToggle?.addEventListener("click", () => {
  const open = sidebar.classList.toggle("is-open");
  filterToggle.setAttribute("aria-expanded", String(open));
});
renderNavigation();
render();

