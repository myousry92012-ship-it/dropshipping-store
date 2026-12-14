const privatePages=["/admin.html","/ai-control.html","/support.html"];
if(!privatePages.includes(window.location.pathname)){
 const css=document.createElement("link");css.rel="stylesheet";css.href="/assistant.css";document.head.appendChild(css);
 const root=document.createElement("div");root.id="pf-assistant-root";
 root.innerHTML='<button class="pf-assistant-launcher" id="pf-assistant-toggle" type="button" aria-expanded="false" aria-controls="pf-assistant-panel"><span class="pf-assistant-mark">✦</span><span>Ask ARVANT AI</span></button><section class="pf-assistant-panel" id="pf-assistant-panel" aria-label="ARVANT AI shopping assistant" hidden><header class="pf-assistant-head"><div class="pf-assistant-brand"><span class="pf-assistant-logo">A.</span><div><strong>ARVANT AI</strong><small>Product finder · Shopping help</small></div></div><button class="pf-assistant-close" id="pf-assistant-close" type="button" aria-label="Close assistant">×</button></header><div class="pf-assistant-messages" id="pf-assistant-messages" aria-live="polite"><div class="pf-chat-bubble bot">Hi! Tell me what you need, what it should do or what kind of product you’re trying to find. I’ll help you narrow down the store catalogue.</div></div><form class="pf-assistant-form" id="pf-assistant-form"><input id="pf-assistant-input" maxlength="500" autocomplete="off" placeholder="Describe what you’re looking for…" aria-label="Message ARVANT AI" required><button type="submit" aria-label="Send message">➜</button></form><div class="pf-assistant-foot">Product suggestions depend on the approved catalogue. Supplier candidates are not available to buy.</div></section>';
 document.body.appendChild(root);
 const panel=root.querySelector("#pf-assistant-panel"),toggle=root.querySelector("#pf-assistant-toggle"),input=root.querySelector("#pf-assistant-input"),messages=root.querySelector("#pf-assistant-messages"),form=root.querySelector("#pf-assistant-form");
 function openPanel(open){panel.hidden=!open;toggle.setAttribute("aria-expanded",String(open));if(open)input.focus();}
 function bubble(text,role){const node=document.createElement("div");node.className="pf-chat-bubble "+role;node.textContent=text;messages.appendChild(node);messages.scrollTop=messages.scrollHeight;return node;}
 function suggestions(items){if(!Array.isArray(items)||!items.length)return;const group=document.createElement("div");group.className="pf-chat-suggestions";items.slice(0,4).forEach(item=>{if(!item||typeof item.id!=="string"||typeof item.title!=="string")return;const link=document.createElement("a");link.className="pf-chat-suggestion";link.href="/product.html?id="+encodeURIComponent(item.id);const name=document.createElement("span");name.textContent=item.title;const label=document.createElement("small");label.textContent="View product ↗";link.append(name,label);group.appendChild(link);});if(group.childElementCount){messages.appendChild(group);messages.scrollTop=messages.scrollHeight;}}
 toggle.addEventListener("click",()=>openPanel(panel.hidden));
 root.querySelector("#pf-assistant-close").addEventListener("click",()=>openPanel(false));
 document.addEventListener("click",event=>{const opener=event.target.closest("[data-open-assistant]");if(opener){event.preventDefault();openPanel(true);}});
 document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden)openPanel(false);});
 form.addEventListener("submit",async event=>{
  event.preventDefault();const message=input.value.trim();if(!message)return;
  bubble(message,"user");input.value="";const loading=bubble("Looking through the catalogue…","bot");const submit=form.querySelector("button");submit.disabled=true;
  try{
   const response=await fetch("/api/chat?mode=storefront",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message})});
   const payload=await response.json().catch(()=>({}));
   loading.textContent=response.ok?(payload.reply||"I couldn't find an answer just now."):(payload.error||"The assistant is temporarily unavailable. Try the store search for now.");
   if(response.ok)suggestions(payload.suggestions);
  }catch{loading.textContent="I couldn't connect just now. Please try the store search again in a moment.";}
  finally{submit.disabled=false;messages.scrollTop=messages.scrollHeight;}
 });
}