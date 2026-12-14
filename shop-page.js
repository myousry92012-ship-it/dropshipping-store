import { getPublishedProducts } from "./store.js";
import { CATEGORY_GROUPS, CATEGORIES, findCategory } from "./categories.js";
const grid=document.getElementById("product-grid"),heading=document.getElementById("shop-heading"),count=document.getElementById("shop-count");
const searchBox=document.getElementById("catalogue-search"),sortBox=document.getElementById("catalogue-sort");
const params=new URLSearchParams(location.search),initialQuery=params.get("q")||"",initialCategory=params.get("category")||"",initialDepartment=params.get("department")||"";
const selectedCategory=findCategory(initialCategory);
function esc(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function money(value){return new Intl.NumberFormat("en-CA",{style:"currency",currency:"CAD"}).format(value);}
function renderNavigation(){
 const root=document.getElementById("shop-category-groups");if(!root)return;
 root.innerHTML=CATEGORY_GROUPS.map(group=>'<details class="shop-department"'+(group.id===initialDepartment||group.id===(selectedCategory||{}).group?" open":"")+'><summary>'+group.icon+" "+esc(group.name)+"</summary>"+group.items.map(([id,name])=>'<a class="shop-category-link'+(id===initialCategory?" active":"")+'" href="shop.html?category='+encodeURIComponent(id)+'">'+esc(name)+"</a>").join("")+"</details>").join("");
}
function createCard(product){
 const card=document.createElement("article");card.className="market-product-card";
 const art=document.createElement("a");art.className="market-product-art";art.href="product.html?id="+encodeURIComponent(product.id);
 if(product.image_url&&/^https:\/\//i.test(product.image_url)){const image=document.createElement("img");image.src=product.image_url;image.alt=product.name;image.loading="lazy";art.appendChild(image);}
 else{const placeholder=document.createElement("span");placeholder.className="product-placeholder";placeholder.textContent=product.name.slice(0,1).toUpperCase();art.appendChild(placeholder);}
 const body=document.createElement("div");body.className="market-product-body";
 const label=document.createElement("small");label.textContent=product.type;
 const title=document.createElement("h3"),titleLink=document.createElement("a");titleLink.href=art.href;titleLink.textContent=product.name;title.appendChild(titleLink);
 const description=document.createElement("p");description.textContent=product.description;
 const price=document.createElement("strong");price.className="market-price";price.textContent=money(product.retailPriceCad)+" CAD";
 const actions=document.createElement("div");actions.className="market-product-actions";
 const details=document.createElement("a");details.href=art.href;details.textContent="View details";
 const add=document.createElement("button");add.type="button";add.dataset.addToCart=product.id;add.textContent="Add to cart";
 actions.append(details,add);body.append(label,title,description,price,actions);card.append(art,body);return card;
}
function matchesCategory(product){
 if(initialCategory){const c=findCategory(initialCategory);return product.category===initialCategory||String(product.type+" "+product.category).toLowerCase().includes((c&&c.name||"").toLowerCase());}
 if(initialDepartment){const group=CATEGORY_GROUPS.find(item=>item.id===initialDepartment);if(!group)return false;const keys=group.items.map(item=>item[0]);const names=group.items.map(item=>item[1].toLowerCase());return keys.includes(product.category)||names.some(name=>String(product.type+" "+product.category).toLowerCase().includes(name))||String(product.type).toLowerCase().includes(group.name.toLowerCase());}
 return true;
}
function render(){
 const query=searchBox.value.trim().toLowerCase();let products=getPublishedProducts().filter(matchesCategory);
 if(query)products=products.filter(p=>[p.name,p.description,p.type,p.category].join(" ").toLowerCase().includes(query));
 if(sortBox.value==="name")products.sort((a,b)=>a.name.localeCompare(b.name));
 if(sortBox.value==="price-low")products.sort((a,b)=>a.retailPriceCad-b.retailPriceCad);
 if(sortBox.value==="price-high")products.sort((a,b)=>b.retailPriceCad-a.retailPriceCad);
 heading.textContent=selectedCategory?selectedCategory.name:initialDepartment?(CATEGORY_GROUPS.find(g=>g.id===initialDepartment)||{}).name||"Department":"All products";
 count.textContent=products.length+(products.length===1?" verified product":" verified products");grid.replaceChildren();
 if(products.length)products.forEach(p=>grid.appendChild(createCard(p)));
 else{
  const empty=document.createElement("div");empty.className="shop-empty";
  const title=document.createElement("h2");title.textContent=getPublishedProducts().length?"No matching products yet":"The first verified products are being selected";
  const copy=document.createElement("p");copy.textContent=getPublishedProducts().length?"Try another search or browse a different department. You can also ask the PLAYFORM assistant to help narrow down what you need.":"This marketplace has 100 categories ready to browse, but no unverified products are shown as available. The Product Research Agent is designed to find supplier candidates and prepare them for owner review.";
  const ask=document.createElement("a");ask.href="#";ask.textContent="Ask PLAYFORM Assistant ↗";ask.addEventListener("click",event=>{event.preventDefault();document.getElementById("pf-assistant-toggle")?.click();});
  empty.append(title,copy,ask);grid.appendChild(empty);
 }
}
renderNavigation();searchBox.value=initialQuery;searchBox.addEventListener("input",render);sortBox.addEventListener("change",render);render();
