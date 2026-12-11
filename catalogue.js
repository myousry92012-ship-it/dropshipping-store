(() => {
  const products = window.PLAYFORM_PRODUCTS || [];
  const fxRate = 1.4378;
  const cardFeeRate = 0.029;
  const cardFixedFee = 0.30;
  const money = (value) => new Intl.NumberFormat("en-CA", {style:"currency",currency:"CAD"}).format(value);
  const safe = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const labels = {shortlist:"Shortlist",hold:"Needs more checks",reject:"Do not list yet"};
  const grid=document.getElementById("product-grid");
  const count=document.getElementById("catalogue-count");
  const summary=document.getElementById("status-summary");
  if(!grid)return;
  function render(category="all"){
    const visible=products.filter(p=>category==="all"||p.category===category);
    grid.innerHTML=visible.map(p=>{
      const landed=(p.supplierCostUSD+p.shippingEstimateUSD)*fxRate;
      const fee=p.targetPriceCAD*cardFeeRate+cardFixedFee;
      const contribution=p.targetPriceCAD-landed-fee;
      const percent=contribution/p.targetPriceCAD*100;
      return `<article class="catalogue-card status-${safe(p.status)}">
        <a class="catalogue-image" href="${safe(p.supplierUrl)}" target="_blank" rel="noopener noreferrer">
          <img src="${safe(p.image)}" alt="${safe(p.name)}" loading="lazy">
          <span class="catalogue-status">${safe(labels[p.status])}</span>
        </a>
        <div class="catalogue-meta"><span>${safe(p.category)}</span><span>${safe(p.shippingDays)}</span></div>
        <h2>${safe(p.name)}</h2><p class="catalogue-variant">${safe(p.variant)}</p>
        <div class="catalogue-prices">
          <div><span>Proposed price</span><strong>${money(p.targetPriceCAD)}</strong></div>
          <div><span>Estimated landed cost</span><strong>${money(landed)}</strong></div>
        </div>
        <p class="catalogue-contribution">Approx. ${money(contribution)} after estimated domestic card fee (${percent.toFixed(0)}%)</p>
        <p class="catalogue-risk">${safe(p.risk)}</p>
        <div class="catalogue-links"><a href="${safe(p.supplierUrl)}" target="_blank" rel="noopener noreferrer">Supplier listing ↗</a><span>Product ID: ${safe(p.pid)}</span></div>
      </article>`;
    }).join("");
    if(count)count.textContent=`${visible.length} of ${products.length} products`;
    if(summary){
      const n=key=>visible.filter(p=>p.status===key).length;
      summary.textContent=`${n("shortlist")} shortlisted · ${n("hold")} need more checks · ${n("reject")} rejected/parked`;
    }
  }
  document.querySelectorAll("[data-catalogue-filter]").forEach(button=>{
    button.addEventListener("click",()=>{
      document.querySelectorAll("[data-catalogue-filter]").forEach(other=>{
        const active=other===button;
        other.classList.toggle("active",active);
        other.setAttribute("aria-pressed",String(active));
      });
      render(button.dataset.catalogueFilter);
    });
  });
  render();
})();