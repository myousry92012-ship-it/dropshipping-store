const FALLBACK_PRODUCTS=[
{id:"controller-cover",name:"Controller covers",category:"controller-accessories",type:"GAMING ACCESSORIES",description:"Protective covers designed to add grip and personal style to a compatible gaming controller.",detail:"Compatibility and quality research only.",art:"controller",stage:"Research only",isPublished:false},
{id:"desk-mat",name:"Desk mats",category:"desk-organization",type:"GAMING / DESK",description:"A large surface for your keyboard, mouse and everyday desk essentials.",detail:"Dimensions, materials and supplier quality research only.",art:"desk",stage:"Research only",isPublished:false},
{id:"cable-organizer",name:"Magnetic cable organizers",category:"desk-organization",type:"DESK ORGANIZATION",description:"Small cable clips intended to keep charging and desk cables neat and easy to reach.",detail:"Sample, exact variant and Canadian shipping require review.",art:"cable",stage:"Sample candidate — not approved for sale",isPublished:false},
{id:"phone-stand",name:"Adjustable phone stand",category:"phone-stands",type:"PHONE ACCESSORIES",description:"A compact stand concept for keeping a phone upright on a desk or table.",detail:"Stability and quality research only.",art:"phone",stage:"Research only",isPublished:false},
{id:"led-night-light",name:"Acrylic LED night light",category:"night-lights",type:"ROOM ACCESSORIES",description:"A small room-lighting concept for a desk or bedroom.",detail:"Electrical safety and certification review required.",art:"light",stage:"Safety review required",isPublished:false},
{id:"kitchen-organizer",name:"Kitchen storage organizer",category:"kitchen-storage",type:"HOME ORGANIZATION",description:"A storage concept intended to help organize everyday kitchen items.",detail:"Dimensions, materials and supplier checks required.",art:"kitchen",stage:"Research only",isPublished:false}
];
export let PRODUCTS=[];
let publishedProducts=[];const CART_KEY="playform-preview-cart-v1";
function normalizeCategory(value){return String(value||"uncategorized").toLowerCase().trim().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
export async function loadProducts(){
 try{
  const response=await fetch("/api/products",{cache:"no-store"});if(!response.ok)throw new Error("Catalogue unavailable");
  const payload=await response.json();const rows=Array.isArray(payload.products)?payload.products:[];
  publishedProducts=rows.map(row=>({id:String(row.id),slug:String(row.slug||""),name:String(row.title||"PLAYFORM product"),category:normalizeCategory(row.category),type:String(row.category||"PLAYFORM ACCESSORY").toUpperCase(),description:String(row.description||""),detail:String(row.description||""),image_url:String(row.image_url||""),art:"image",stage:"Parent-approved catalogue listing",retailPriceCad:Number(row.retail_price_cad),currency:"CAD",isPublished:true})).filter(p=>p.id&&Number.isFinite(p.retailPriceCad)&&p.retailPriceCad>0);
 }catch{publishedProducts=[];}
 PRODUCTS=[...publishedProducts,...FALLBACK_PRODUCTS];refreshCartBadges();return PRODUCTS;
}
export function getPublishedProducts(){return publishedProducts.slice();}
export function findProduct(id){return PRODUCTS.find(p=>p.id===id)||null;}
export function readCart(){
 try{const raw=JSON.parse(localStorage.getItem(CART_KEY)||"[]");if(!Array.isArray(raw))return[];return raw.filter(line=>line&&typeof line.id==="string"&&findProduct(line.id)?.isPublished===true).map(line=>({id:line.id,quantity:Math.max(1,Math.min(99,Number.parseInt(line.quantity,10)||1))}));}catch{return[];}
}
function showToast(message){let toast=document.getElementById("store-toast");if(!toast){toast=document.createElement("div");toast.id="store-toast";toast.className="store-toast";toast.setAttribute("role","status");toast.setAttribute("aria-live","polite");document.body.appendChild(toast);}toast.textContent=message;toast.classList.add("visible");window.clearTimeout(showToast.timer);showToast.timer=window.setTimeout(()=>toast.classList.remove("visible"),2600);}
function writeCart(cart){try{localStorage.setItem(CART_KEY,JSON.stringify(cart));return true;}catch{showToast("Your browser could not save the preview cart.");return false;}}
export function cartCount(){return readCart().reduce((total,line)=>total+line.quantity,0);}
export function addToCart(id,quantity=1){const product=findProduct(id);if(!product||!product.isPublished){showToast("This product is not approved for sale yet.");return false;}const cart=readCart(),existing=cart.find(line=>line.id===id);if(existing)existing.quantity=Math.min(99,existing.quantity+quantity);else cart.push({id,quantity:Math.max(1,Math.min(99,quantity))});if(!writeCart(cart))return false;refreshCartBadges();return true;}
export function setCartQuantity(id,quantity){const cart=readCart(),line=cart.find(item=>item.id===id);if(!line)return;if(quantity<=0)writeCart(cart.filter(item=>item.id!==id));else{line.quantity=Math.min(99,Math.max(1,quantity));writeCart(cart);}refreshCartBadges();}
export function removeFromCart(id){writeCart(readCart().filter(line=>line.id!==id));refreshCartBadges();}
export function clearCart(){writeCart([]);refreshCartBadges();}
export function refreshCartBadges(){const count=cartCount();document.querySelectorAll("[data-cart-count]").forEach(node=>{node.textContent=String(count);node.setAttribute("aria-label",count+" items in cart");});}
document.addEventListener("click",event=>{const button=event.target.closest("[data-add-to-cart], [data-buy-now]");if(!button)return;const id=button.dataset.addToCart||button.dataset.buyNow;if(!addToCart(id))return;if(button.hasAttribute("data-buy-now")){location.href="cart.html";return;}const original=button.dataset.originalLabel||button.textContent.trim();button.dataset.originalLabel=original;button.textContent="Added ✓";button.classList.add("is-added");showToast("Added to your preview cart. Checkout is still disabled.");window.setTimeout(()=>{button.textContent=original;button.classList.remove("is-added");},1500);});
await loadProducts();refreshCartBadges();window.addEventListener("storage",refreshCartBadges);
