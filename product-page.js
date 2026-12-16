import { getPublishedProducts } from "./store.js";
const root=document.getElementById("product-detail");
const id=new URLSearchParams(window.location.search).get("id")||"";
const product=getPublishedProducts().find(item=>item.id===id);
function escapeHtml(value){return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
if(!product){
 root.innerHTML='<div class="product-not-found"><h1>That product is not in the verified catalogue.</h1><p>PLAYFORM only shows product pages after owner approval and recent stock and delivery checks.</p><a class="market-button" href="shop.html">Back to the marketplace</a></div>';
}else{
 document.title=product.name+" — PLAYFORM";
 const image=product.image_url&&/^https:\/\//i.test(product.image_url)?'<img src="'+escapeHtml(product.image_url)+'" alt="'+escapeHtml(product.name)+'" loading="eager">':'<span class="product-placeholder">'+escapeHtml(product.name.slice(0,1).toUpperCase())+'</span>';
 const price=new Intl.NumberFormat("en-CA",{style:"currency",currency:"CAD"}).format(product.retailPriceCad);
 root.innerHTML='<div class="product-visual product-detail-art">'+image+'</div><div class="product-detail-copy"><p class="market-eyebrow">PLAYFORM / VERIFIED CATALOGUE</p><span class="status">OWNER-APPROVED LISTING</span><h1>'+escapeHtml(product.name)+'</h1><p class="product-retail-price">'+price+' CAD</p><p>'+escapeHtml(product.description)+'</p><div class="note-panel">This is a verified catalogue listing. Checkout is currently disabled in this pre-launch preview.</div><div class="product-actions"><button class="store-button store-button-dark" type="button" data-add-to-cart="'+escapeHtml(product.id)+'">Add to preview cart</button></div><a class="text-link" href="shop.html">← Back to the marketplace</a></div>';
}
