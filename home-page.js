import { CATEGORY_GROUPS, findCategory } from "./categories.js";
import { getPublishedProducts } from "./store.js";

const categoryRoot = document.getElementById("category-universe");
const trendingRoot = document.getElementById("trending-collections");
const featuredRoot = document.getElementById("featured-products");

function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function renderDepartments() {
  if (!categoryRoot) return;
  const descriptions = {
    gaming: "Gear for your play space, setup and sessions.",
    computing: "Small upgrades for a cleaner, smarter workspace.",
    mobile: "Everyday accessories for the devices you carry.",
    "audio-video": "Sound, cameras and screens for work or play.",
    "smart-home": "Simple additions for a more connected space.",
    "home-living": "Practical ideas to organize and improve your space.",
    kitchen: "Useful tools and smarter everyday organization.",
    "fitness-outdoor": "Accessories for training, movement and outside.",
    travel: "Keep the essentials organized wherever you go.",
    creator: "Tools for making, streaming and getting work done."
  };

  categoryRoot.innerHTML = CATEGORY_GROUPS.map((group, index) => {
    const quickLinks = group.items.slice(0, 3).map(([id, name]) =>
      '<a href="shop.html?category=' + encodeURIComponent(id) + '">' + esc(name) + '</a>'
    ).join("");
    return '<article class="department-card department-tone-' + (index + 1) + '">' +
      '<div class="department-card-heading">' +
        '<a class="department-heading-link" href="shop.html?department=' + encodeURIComponent(group.id) + '">' +
          '<span class="department-icon">' + group.icon + '</span>' +
          '<span class="department-title-wrap"><strong>' + esc(group.name) + '</strong><small>' + group.items.length + ' categories</small></span>' +
          '<span class="department-arrow">↗</span>' +
        '</a>' +
      '</div>' +
      '<p class="department-description">' + esc(descriptions[group.id] || "Explore useful finds and accessories.") + '</p>' +
      '<div class="department-shortcuts" aria-label="' + esc(group.name) + ' quick categories">' + quickLinks + '</div>' +
      '<a class="department-more" href="shop.html?department=' + encodeURIComponent(group.id) + '">Explore department <span>↗</span></a>' +
    '</article>';
  }).join("");
}

function renderTrending() {
  if (!trendingRoot) return;

  const picks = [
    { group: "gaming", category: "gaming-headsets", label: "Gaming essentials", detail: "Gear for your next session", icon: "🎮", tag: "PLAY / IMMERSION" },
    { group: "computing", category: "monitor-arms", label: "A better desk setup", detail: "Make your workspace work harder", icon: "⌘", tag: "WORK / SETUP" },
    { group: "mobile", category: "wireless-charging", label: "Mobile must-haves", detail: "Useful add-ons for everyday carry", icon: "▣", tag: "GO / CONNECT" },
    { group: "fitness-outdoor", category: "running-accessories", label: "Move your way", detail: "Training and outdoor accessories", icon: "↗", tag: "MOVE / OUTSIDE" }
  ];

  trendingRoot.innerHTML = picks.map((pick, index) => {
    const group = CATEGORY_GROUPS.find(item => item.id === pick.group);
    const category = findCategory(pick.category);
    return '<a class="trending-card trending-tone-' + (index + 1) + '" href="shop.html?category=' + encodeURIComponent(pick.category) + '">' +
      '<div class="trending-art"><span class="trending-tag">' + esc(pick.tag) + '</span><span class="trending-icon">' + pick.icon + '</span><span class="trending-number">0' + (index + 1) + '</span></div>' +
      '<div class="trending-copy"><small>' + esc(group ? group.name : "PLAYFORM PICKS") + '</small><strong>' + esc(pick.label) + '</strong><span>' + esc(pick.detail) + '</span><em>Explore ' + esc(category ? category.name : "category") + ' ↗</em></div>' +
    '</a>';
  }).join("");
}

function renderFeatured() {
  if (!featuredRoot) return;
  const products = getPublishedProducts();

  if (!products.length) {
    featuredRoot.innerHTML = '<div class="catalogue-empty"><span class="empty-symbol">✳</span><div><strong>The first approved finds are on the way.</strong><p>We’re checking real supplier listings, variants, stock, Canadian delivery and pricing before products go live. Browse the departments while the catalogue is being prepared.</p><a href="shop.html">Explore all departments ↗</a></div></div>';
    return;
  }

  featuredRoot.innerHTML = products.slice(0, 4).map(product => {
    const image = product.image_url && /^https:\/\//i.test(product.image_url)
      ? '<img src="' + esc(product.image_url) + '" alt="' + esc(product.name) + '" loading="lazy">'
      : '<span class="product-placeholder">' + esc(product.name.slice(0, 1).toUpperCase()) + '</span>';
    const price = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(product.retailPriceCad);

    return '<article class="market-product-card">' +
      '<a class="market-product-art" href="product.html?id=' + encodeURIComponent(product.id) + '">' + image + '</a>' +
      '<div class="market-product-body"><small>' + esc(product.type) + '</small>' +
      '<h3><a href="product.html?id=' + encodeURIComponent(product.id) + '">' + esc(product.name) + '</a></h3>' +
      '<p>' + esc(product.description) + '</p><strong class="market-price">' + price + ' CAD</strong>' +
      '<div class="market-product-actions"><a href="product.html?id=' + encodeURIComponent(product.id) + '">View details</a><button type="button" data-add-to-cart="' + esc(product.id) + '">Add to cart</button></div></div></article>';
  }).join("");
}

renderDepartments();
renderTrending();
renderFeatured();

document.getElementById("open-playform-assistant")?.addEventListener("click", () => {
  document.getElementById("pf-assistant-toggle")?.click();
});
