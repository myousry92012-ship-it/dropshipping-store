import { CATEGORY_GROUPS } from "./categories.js";
import { getPublishedProducts } from "./store.js";
const categoryRoot=document.getElementById("category-universe");
const featuredRoot=document.getElementById("featured-products");
function esc(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
if(categoryRoot) categoryRoot.innerHTML=CATEGORY_GROUPS.map(group=>'<a class="department-card" href="shop.html?department='+encodeURIComponent(group.id)+'"><span class="department-icon">'+group.icon+'</span><span class="department-copy"><strong>'+esc(group.name)+'</strong><small>'+group.items.length+' categories</small></span><span class="department-arrow">↗</span></a>').join("");
if(featuredRoot){
 const products=getPublishedProducts();
 if(products.length){
  featuredRoot.innerHTML=products.slice(0,4).map(p=>{
   const image=p.image_url&&/^https:\/\//i.test(p.image_url)?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':'<span class="product-placeholder">'+esc(p.name.slice(0,1).toUpperCase())+'</span>';
   const price=new Intl.NumberFormat("en-CA",{style:"currency",currency:"CAD"}).format(p.retailPriceCad);
   return '<article class="market-product-card"><a class="market-product-art" href="product.html?id='+encodeURIComponent(p.id)+'">'+image+'</a><div class="market-product-body"><small>'+esc(p.type)+'</small><h3><a href="product.html?id='+encodeURIComponent(p.id)+'">'+esc(p.name)+'</a></h3><p>'+esc(p.description)+'</p><strong class="market-price">'+price+' CAD</strong><div class="market-product-actions"><a href="product.html?id='+encodeURIComponent(p.id)+'">View details</a><button type="button" data-add-to-cart="'+esc(p.id)+'">Add to cart</button></div></div></article>';
  }).join("");
 }else featuredRoot.innerHTML='<div class="catalogue-empty"><span class="empty-symbol">✳</span><div><strong>The catalogue is being built properly.</strong><p>Our product research process checks real supplier listings, exact variants, stock, shipping and delivered cost before a product appears here. No fake listings or made-up prices.</p><a href="shop.html">Explore all 100 categories ↗</a></div></div>';
}
