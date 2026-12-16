const year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();
if(!["/admin.html","/ai-control.html","/support.html"].includes(window.location.pathname)&&!document.querySelector('script[src="/assistant.js"]')){
 const assistant=document.createElement("script");assistant.type="module";assistant.src="/assistant.js";document.body.appendChild(assistant);
}
