import { createClient } from "npm:@supabase/supabase-js@2";

const SEARCH_TERMS = ["gaming desk accessories","desk cable management","controller desk stand","headphone desk holder","gaming mouse cable holder","desk organization accessories","monitor desk accessories","gaming setup accessories"];
const BLOCKED = /\b(weapon|knife|blade|medical|medicine|supplement|drug|cosmetic|skin care|food|drink|baby|infant|toy|charger|power bank|battery|laser|magnet therapy|firearm|vape|tobacco)\b/i;
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
function secureEqual(a:string,b:string){if(!a||!b||a.length!==b.length)return false;let out=0;for(let i=0;i<a.length;i++)out|=a.charCodeAt(i)^b.charCodeAt(i);return out===0;}
function extractText(p:any){return(p.output||[]).flatMap((i:any)=>(i.content||[]).filter((c:any)=>c.type==="output_text"&&c.text).map((c:any)=>c.text)).join("\n").trim();}
async function cjProducts(apiKey:string,keyword:string){
 const auth=await fetch("https://developers.cjdropshipping.com/api2.0/v1/authentication/getAccessToken",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({apiKey})});
 const a=await auth.json(),token=a?.data?.accessToken;if(!auth.ok||a?.result!==true||!token)throw new Error("CJ authentication failed.");
 const url=new URL("https://developers.cjdropshipping.com/api2.0/v1/product/listV2");
 for(const [k,v] of Object.entries({page:"1",size:"30",keyWord:keyword,countryCode:"CA",verifiedWarehouse:"1",features:"enable_description,enable_category"}))url.searchParams.set(k,v);
 const response=await fetch(url,{headers:{"CJ-Access-Token":token}}),payload=await response.json();
 if(!response.ok||payload?.result===false)throw new Error("CJ catalogue request failed.");
 const d=payload?.data??{},rows=Array.isArray(d)?d:Array.isArray(d?.content)?d.content.flatMap((g:any)=>Array.isArray(g?.productList)?g.productList:[]):d?.list||d?.products||[];
 return rows.slice(0,30).map((i:any)=>{
  const pid=String(i.id||i.pid||"").trim(),sku=String(i.sku||i.productSku||"").trim(),title=String(i.nameEn||i.productNameEn||i.productName||"").trim().slice(0,180),image=String(i.bigImage||i.productImage||i.image||"").trim(),cost=Number(i.sellPrice??i.nowPrice??i.discountPrice??0),stock=Number(i.totalVerifiedInventory??i.warehouseInventoryNum??0),category=String(i.threeCategoryName||i.categoryName||"").slice(0,80);
  if(!pid||!sku||title.length<4||!/^https:\/\/[^\s]+$/i.test(image)||!Number.isFinite(cost)||cost<=0||cost>150||!Number.isFinite(stock)||stock<3||BLOCKED.test(title)||BLOCKED.test(category))return null;
  return{pid,sku,title,image,supplierCostUsd:Number(cost.toFixed(2)),verifiedInventory:Math.floor(stock),category};
 }).filter(Boolean);
}
async function scoreProducts(apiKey:string,candidates:any[]){
 if(!candidates.length)return[];
 const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{authorization:"Bearer "+apiKey,"content-type":"application/json"},body:JSON.stringify({
  model:Deno.env.get("OPENAI_MODEL")||"gpt-4.1-mini",
  instructions:"You are ARVANT's cautious product research specialist. Evaluate only supplied CJ catalogue facts. Prefer useful, easy-to-demonstrate gaming and desk accessories. Reject electrical, battery-powered, medical, cosmetic, food-related, age-restricted, safety-critical or unclear products. Never infer quality, compatibility, shipping, demand, popularity, reviews or certifications. Return JSON only with {products:[{pid:string,score:number,rationale:string}]}. Score relevance only, not launch readiness. Never recommend publishing.",
  input:JSON.stringify(candidates.map(p=>({pid:p.pid,title:p.title,category:p.category,supplierCostUsd:p.supplierCostUsd,verifiedInventory:p.verifiedInventory}))),
  text:{format:{type:"json_object"}},max_output_tokens:1200
 })});
 if(!r.ok)throw new Error("AI product scoring failed (HTTP "+r.status+").");
 const parsed=JSON.parse(extractText(await r.json()));if(!Array.isArray(parsed?.products))throw new Error("AI returned an invalid product selection.");
 return parsed.products.filter((p:any)=>p&&typeof p.pid==="string").map((p:any)=>({pid:p.pid.slice(0,100),score:Math.max(0,Math.min(100,Number(p.score)||0)),rationale:String(p.rationale||"").slice(0,500)}));
}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return json({error:"POST required."},405);
 const received=req.headers.get("x-arvant-cron-secret")||req.headers.get("authorization")?.replace(/^Bearer\s+/i,"")||"",cronSecret=Deno.env.get("ARVANT_CRON_SECRET")||"";
 if(!secureEqual(received,cronSecret))return json({error:"Unauthorized scheduled worker."},401);
 const url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SECRET_KEY")||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"",cjKey=Deno.env.get("CJ_API_KEY")||"",openaiKey=Deno.env.get("OPENAI_API_KEY")||"";
 if(!url||!key||!cjKey||!openaiKey)return json({error:"Required server-side integrations are not configured."},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 let taskId:string|null=null,runId:string|null=null,lockClaimed=false;
 try{
  const c=await db.from("agent_controls").select("ai_runs_enabled,scheduled_runs_enabled,product_discovery_enabled,max_runs_per_day").eq("id",1).single();if(c.error)throw c.error;
  if(!c.data?.ai_runs_enabled||!c.data?.scheduled_runs_enabled||!c.data?.product_discovery_enabled)return json({status:"paused",message:"Background product discovery is paused in owner controls."},202);
  const now=new Date(),lock=await db.from("product_agent_state").update({lock_until:new Date(now.getTime()+55000).toISOString()}).eq("id",1).lt("lock_until",now.toISOString()).select("query_index").maybeSingle();
  if(lock.error)throw lock.error;if(!lock.data)return json({status:"busy",message:"Another discovery run is active."},202);lockClaimed=true;
  const since=new Date(Date.now()-86400000).toISOString(),daily=await db.from("agent_runs").select("id",{count:"exact",head:true}).eq("agent_name","product_research").gte("created_at",since);
  if(daily.error)throw daily.error;const max=Math.max(1,Math.min(100,Number(c.data.max_runs_per_day)||5));if((daily.count||0)>=max)return json({status:"daily_limit",message:"Daily product research run limit reached."},429);
  const keyword=SEARCH_TERMS[(Number(lock.data.query_index)||0)%SEARCH_TERMS.length];
  const task=await db.from("agent_tasks").insert({task_type:"product_research",assigned_agent:"product_research",priority:"normal",status:"running",task_input:{prompt:"Scheduled supplier discovery: "+keyword},requires_approval:true}).select("id").single();if(task.error)throw task.error;taskId=task.data.id;
  const run=await db.from("agent_runs").insert({task_id:taskId,agent_name:"product_research",status:"running",provider:"openai",model:Deno.env.get("OPENAI_MODEL")||"gpt-4.1-mini",input_summary:"Scheduled CJ scan: "+keyword,started_at:now.toISOString()}).select("id").single();if(run.error)throw run.error;runId=run.data.id;
  const candidates=await cjProducts(cjKey,keyword),ranked=await scoreProducts(openaiKey,candidates),selected=ranked.filter((p:any)=>p.score>=70),ids=selected.map((p:any)=>p.pid);
  let existing:string[]=[];if(ids.length){const rows=await db.from("products").select("supplier_product_id").in("supplier_product_id",ids);if(rows.error)throw rows.error;existing=(rows.data||[]).map((p:any)=>p.supplier_product_id);}
  const existingSet=new Set(existing),drafts=candidates.filter((p:any)=>ids.includes(p.pid)&&!existingSet.has(p.pid)).map((p:any)=>{
   const rank=selected.find((x:any)=>x.pid===p.pid),slug=(p.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,55)||"desk-accessory")+"-"+p.pid.toLowerCase().replace(/[^a-z0-9]/g,"").slice(-10);
   return{slug,title:p.title,category:"Gaming / desk",description:"Supplier research draft. AI relevance score: "+rank.score+"/100. Research note: "+rank.rationale+" Exact variant, sample quality, Canadian shipping, landed cost and claims still require owner verification.",image_url:p.image,supplier:"CJdropshipping",supplier_product_id:p.pid,supplier_sku:p.sku,supplier_cost_usd:p.supplierCostUsd,status:"draft",stock_verified:false,parent_approved_at:null};
  });
  let inserted:any[]=[];if(drafts.length){const saved=await db.from("products").insert(drafts).select("id,title,supplier_product_id");if(saved.error)throw saved.error;inserted=saved.data||[];}
  const summary="Scanned CJ for '"+keyword+"'. "+candidates.length+" candidates passed basic filters; "+selected.length+" scored 70+ for relevance; "+inserted.length+" new product drafts saved. Nothing was published or priced.",finished=new Date().toISOString();
  const rs=await db.from("agent_runs").update({status:"succeeded",output_summary:summary,completed_at:finished,usage:{supplierCandidates:candidates.length,aiSelected:selected.length,draftsCreated:inserted.length}}).eq("id",runId);if(rs.error)throw rs.error;
  const ts=await db.from("agent_tasks").update({status:"needs_approval",result_summary:summary,result_data:{keyword,supplierCandidatesFound:candidates.length,aiSelected:selected.length,draftsCreated:inserted.length,existingSkipped:existing.length,selected,createdProducts:inserted,publicPublishing:"blocked_pending_parent_review"},completed_at:finished}).eq("id",taskId);if(ts.error)throw ts.error;
  await db.from("product_agent_state").update({query_index:((Number(lock.data.query_index)||0)+1)%SEARCH_TERMS.length,last_run_at:finished,last_result:summary,lock_until:new Date(0).toISOString()}).eq("id",1);lockClaimed=false;
  return json({status:"completed",summary,draftsCreated:inserted.length,taskId,runId});
 }catch(e){
  const finished=new Date().toISOString();if(taskId){if(runId)await db.from("agent_runs").update({status:"failed",error_code:String(e?.message||"PRODUCT_AGENT_FAILED").slice(0,220),completed_at:finished}).eq("id",runId);await db.from("agent_tasks").update({status:"failed",result_summary:"Scheduled discovery failed. Check owner logs.",completed_at:finished}).eq("id",taskId);}
  return json({error:String(e?.message||"Product discovery failed.")},500);
 }finally{if(lockClaimed)await db.from("product_agent_state").update({lock_until:new Date(0).toISOString()}).eq("id",1);}
});
