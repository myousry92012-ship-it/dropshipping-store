const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

const filterButtons = document.querySelectorAll(".category-filter");
const productCards = document.querySelectorAll(".clean-product-card[data-category]");
const shopHeading = document.getElementById("shop-heading");
const shopCount = document.getElementById("shop-count");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selected = button.dataset.filter;
    let visible = 0;

    productCards.forEach((card) => {
      const show = selected === "all" || card.dataset.category === selected;
      card.hidden = !show;
      if (show) visible++;
    });

    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });

    const label = selected === "all" ? "All products" : selected.charAt(0).toUpperCase() + selected.slice(1);
    if (shopHeading) shopHeading.textContent = label;
    if (shopCount) shopCount.textContent = visible + (visible === 1 ? " idea" : " ideas");
  });
});
