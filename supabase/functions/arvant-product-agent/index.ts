import { createClient } from "npm:@supabase/supabase-js@2";

const SEARCH_TERMS = [
  "gaming desk accessories",
  "desk cable management",
  "non charging phone desk stand",
  "laptop stand organizer",
  "car seat gap organizer",
  "closet storage organizer",
  "travel packing organizer pouch",
  "home wall hooks organizer",
  "drawer dividers organizer",
  "controller desk stand",
  "headphone desk holder",
  "monitor desk accessories"
];
const BLOCKED = /weapon|knife|blade|medical|medicine|supplement|drug|cosmetic|skin care|food|drink|baby|infant|toy|charger|power bank|battery|laser|magnet therapy|firearm|vape|tobacco|chemical|pesticide|electrical|heating|heaters|pet medicine/i;
const TASKS: Record<string,string> = {
  manager:"manager_report", product_research:"product_research", social_media:"social_media",
  website_updater:"website_update", customer_support:"customer_support",
  competitor_intelligence:"competitor_research", trend_intelligence:"trend_research",
  order_fulfilment_monitor:"order_monitor", inventory_pricing:"inventory_pricing",
  seo:"seo_audit", business_analyst:"business_analysis", security_quality:"security_review"
};
const INSTRUCTIONS: Record<string,string> = {
 manager:"You are ARVANT Manager. Review the supplied queue and operations snapshot. Prioritise work, identify blockers, and delegate through recommendations only. Do not approve high-impact changes or claim a task is complete unless the supplied evidence shows it.",
 product_research:"You are ARVANT Product Research. Evaluate only the supplied CJ catalogue facts. Prefer useful, easy-to-demonstrate products. Never invent demand, sales, popularity, reviews, exact variant stock, quality, compatibility, shipping, certifications or profit. Mark all unknowns. You may recommend adding a candidate to the internal draft catalogue; you may not publish it or set a retail price.",
 social_media:"You are ARVANT Social Media. Create original content concepts, short-form video scripts, captions and a sensible content calendar. Draft only. Never publish, schedule, spend ad money or claim results.",
 website_updater:"You are ARVANT Website Updater. Analyse the supplied storefront structure and operational context. Return concrete UX, accessibility, search, merchandising and mobile improvements as a change plan. You cannot edit or deploy production files.",
 customer_support:"You are ARVANT Customer Support. Review only the supplied aggregate support backlog and draft safe response guidance. Do not invent order details, promise refunds or delivery dates, reveal customer data or modify tickets.",
 competitor_intelligence:"You are ARVANT Competitor Intelligence. Analyse only source evidence explicitly supplied. No live sources were supplied in this scheduled run, so do not invent competitor facts, prices or claims. Return a precise evidence collection plan.",
 trend_intelligence:"You are ARVANT Trend Intelligence. Analyse only source evidence explicitly supplied. No live trend sources were supplied in this scheduled run, so do not claim an item is trending or viral. Return a precise trend validation plan.",
 order_fulfilment_monitor:"You are ARVANT Order & Fulfilment Monitor. Analyse only aggregate order status counts supplied. Flag patterns and exceptions without identifying customers or changing orders.",
 inventory_pricing:"You are ARVANT Inventory & Pricing. Analyse only supplied product and verified inventory/cost data. Identify missing information and suggest checks. Do not set or change customer prices.",
 seo:"You are ARVANT SEO. Create evidence-based category and product metadata recommendations. Do not claim search volumes, rankings or traffic outcomes without evidence.",
 business_analyst:"You are ARVANT Business Analyst. Analyse only supplied aggregate metrics. Explain missing data and avoid inventing revenue, profit, conversion or traffic.",
 security_quality:"You are ARVANT Security & Quality. Review supplied system controls, job health and failure counts. Prioritise concrete security, privacy, reliability and release risks."
};
const DEFAULT_PROMPTS: Record<string,string> = {
 manager:"Review the latest system and task queue snapshot. Prioritise operational blockers and propose next actions.",
 product_research:"Search the next scheduled CJ product category for Canada-relevant, low-risk candidates. Score relevance and add strong new candidates as internal product drafts only. Do not publish or price them.",
 social_media:"Prepare original social content ideas for ARVANT's next content cycle. Use only established store categories; do not claim product features that have not been verified.",
 website_updater:"Review ARVANT's current storefront areas and suggest the highest-value usability and accessibility improvements for the next update.",
 customer_support:"Review the aggregate support backlog and prepare response guidance or identify escalation needs. Do not access unnecessary customer details.",
 competitor_intelligence:"Prepare a competitor research plan. Clearly state that no fresh public-source evidence is supplied to this scheduled job.",
 trend_intelligence:"Prepare a trend validation plan. Clearly state that no fresh trend evidence is supplied to this scheduled job.",
 order_fulfilment_monitor:"Review aggregate order statuses for delays, stuck steps and fulfilment exceptions. Do not change an order.",
 inventory_pricing:"Review product catalogue completeness and verified stock/cost freshness. Do not change prices.",
 seo:"Audit the available category and product catalogue metadata and prepare a short prioritized SEO improvement report.",
 business_analyst:"Review aggregate store metrics and identify which metrics are missing for a useful performance report.",
 security_quality:"Review system controls and recent agent failures. Identify security and reliability risks."
};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
function outputText(payload:any){return(payload.output||[]).flatMap((item:any)=>(item.content||[]).filter((part:any)=>part.type==="output_text"&&part.text).map((part:any)=>part.text)).join(String.fromCharCode(10)).trim();}
function slugify(value:string){return value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,55);}
function productCategory(term:string){
 if(/car|vehicle/i.test(term))return "Automotive Accessories";
 if(/closet|drawer|home|wall|storage/i.test(term))return "Home Organization";
 if(/phone|laptop|monitor|controller|headphone|desk|gaming/i.test(term))return "Tech & Desk Accessories";
 if(/travel|packing/i.test(term))return "Travel Accessories";
 return "Accessories";
}
async function searchCJ(apiKey:string,keyword:string){
 const auth=await fetch("https://developers.cjdropshipping.com/api2.0/v1/authentication/getAccessToken",{
  method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({apiKey})
 });
 const a=await auth.json(),token=a?.data?.accessToken;
 if(!auth.ok||a?.result!==true||!token)throw new Error("CJ authentication failed.");
 const url=new URL("https://developers.cjdropshipping.com/api2.0/v1/product/listV2");
 for(const [k,v] of Object.entries({page:"1",size:"30",keyWord:keyword,countryCode:"CA",verifiedWarehouse:"1",features:"enable_description,enable_category"}))url.searchParams.set(k,v);
 const response=await fetch(url,{headers:{"CJ-Access-Token":token}}),payload=await response.json();
 if(!response.ok||payload?.result===false)throw new Error("CJ catalogue request failed.");
 const d=payload?.data??{},rows=Array.isArray(d)?d:Array.isArray(d?.content)?d.content.flatMap((g:any)=>Array.isArray(g?.productList)?g.productList:[]):d?.list||d?.products||[];
 return rows.slice(0,30).map((item:any)=>{
  const pid=String(item.id||item.pid||"").trim(),sku=String(item.sku||item.productSku||"").trim();
  const title=String(item.nameEn||item.productNameEn||item.productName||"").trim().slice(0,180);
  const image=String(item.bigImage||item.productImage||item.image||"").trim();
  const cost=Number(item.sellPrice??item.nowPrice??item.discountPrice??0);
  const stock=Number(item.totalVerifiedInventory??item.warehouseInventoryNum??0);
  const category=String(item.threeCategoryName||item.categoryName||"").slice(0,80);
   if(!pid||!sku||title.length<4||!image.startsWith("https://")||image.includes(" ")||!Number.isFinite(cost)||cost<=0||cost>150||!Number.isFinite(stock)||stock<3||BLOCKED.test(title)||BLOCKED.test(category))return null;
  return{pid,sku,title,image,supplierCostUsd:Number(cost.toFixed(2)),verifiedInventory:Math.floor(stock),category};
 }).filter(Boolean);
}
async function aiResponse(openaiKey:string,agent:string,prompt:string,context:any,maxTokens=1500){
 const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",
  headers:{authorization:"Bearer "+openaiKey,"content-type":"application/json"},
  body:JSON.stringify({model:Deno.env.get("OPENAI_MODEL")||"gpt-4.1-mini",instructions:INSTRUCTIONS[agent],input:JSON.stringify({task:prompt,verifiedContext:context,outputRules:"Separate verified facts, estimates and unknowns. Keep output concise and actionable. Do not perform external actions."}),max_output_tokens:maxTokens})
 });
 if(!response.ok)throw new Error("AI provider returned HTTP "+response.status+".");
 const payload=await response.json(),text=outputText(payload);
 if(!text)throw new Error("AI provider returned an empty result.");
 return {text,usage:payload.usage||{}};
}
async function operationalContext(db:any,agent:string){
 const out:any={agent,generatedAt:new Date().toISOString()};
 if(["manager","security_quality"].includes(agent)){
  const [tasks,runs,controls]=await Promise.all([
   db.from("agent_tasks").select("task_type,assigned_agent,priority,status,created_at").order("created_at",{ascending:false}).limit(30),
   db.from("agent_runs").select("agent_name,status,error_code,created_at").order("created_at",{ascending:false}).limit(30),
   db.from("agent_controls").select("ai_runs_enabled,scheduled_runs_enabled,background_agents_enabled,product_discovery_enabled,max_runs_per_day").eq("id",1).single()
  ]);
  out.tasks=tasks.data||[];out.runs=runs.data||[];out.controls=controls.data||{};
 }
 if(["order_fulfilment_monitor","business_analyst","manager"].includes(agent)){
  const result=await db.from("orders").select("status,grand_total,currency,created_at").order("created_at",{ascending:false}).limit(500);
  const rows=result.data||[],counts:any={};
  for(const row of rows)counts[row.status]=(counts[row.status]||0)+1;
  out.orders={sampledRows:rows.length,statusCounts:counts};
  if(agent==="business_analyst")out.orderTotalsByCurrency=rows.reduce((acc:any,row:any)=>{const c=String(row.currency||"unknown");acc[c]=(acc[c]||0)+Number(row.grand_total||0);return acc;},{});
 }
 if(["customer_support","manager"].includes(agent)){
  const result=await db.from("support_tickets").select("category,status,created_at").in("status",["open","needs_review","in_progress","waiting_customer"]).limit(200);
  const rows=result.data||[],counts:any={};
  for(const row of rows){const key=String(row.status||"unknown")+" / "+String(row.category||"uncategorized");counts[key]=(counts[key]||0)+1;}
  out.support={openTicketCount:rows.length,counts};
 }
 if(["inventory_pricing","seo","business_analyst","manager"].includes(agent)){
  const result=await db.from("products").select("title,category,status,supplier_cost_usd,shipping_cost_usd,retail_price_cad,stock_verified,stock_checked_at,shipping_checked_at").limit(500);
  const rows=result.data||[];
  out.catalogue={total:rows.length,statusCounts:rows.reduce((acc:any,row:any)=>{const key=String(row.status||"unknown");acc[key]=(acc[key]||0)+1;return acc;},{}),
   products:rows.slice(0,80).map((p:any)=>({title:p.title,category:p.category,status:p.status,supplierCostUsd:p.supplier_cost_usd,shippingCostUsd:p.shipping_cost_usd,retailPriceCad:p.retail_price_cad,stockVerified:p.stock_verified,stockCheckedAt:p.stock_checked_at,shippingCheckedAt:p.shipping_checked_at}))};
 }
 if(["website_updater","seo","social_media","competitor_intelligence","trend_intelligence"].includes(agent)){
  out.storefront={brand:"ARVANT",knownPages:["Home","Shop","Product detail","Cart preview","Account","Support","FAQ","Returns","Privacy","Terms","Admin","AI Control Centre"],departments:10,browseableCategories:100,
   mode:"pre-launch preview; no live card payments or supplier fulfilment"};
 }
 if(["competitor_intelligence","trend_intelligence"].includes(agent)){
  out.externalEvidence={provided:false,note:"No fresh competitor or trend source material is connected to this scheduled worker. Do not invent current market findings."};
 }
 return out;
}
async function runProductResearch(db:any,openaiKey:string,cjKey:string,task:any,run:any){
 const idx=await db.from("product_agent_state").select("query_index").eq("id",1).single();
 const queryIndex=Number(idx.data?.query_index)||0,keyword=SEARCH_TERMS[queryIndex%SEARCH_TERMS.length];
 const candidates=await searchCJ(cjKey,keyword);
 let selected:any[]=[];
 if(candidates.length){
  const scored=await aiResponse(openaiKey,"product_research","Rank these supplier candidates by usefulness and ARVANT category fit. Respond as JSON with a products array, each item containing pid, score 0-100, rationale. Only select clearly relevant products.",candidates.map((p:any)=>({pid:p.pid,title:p.title,category:p.category,supplierCostUsd:p.supplierCostUsd,verifiedInventory:p.verifiedInventory})),1800);
  const clean=scored.text.trim().replace("```json","").replace("```","").trim();
  const parsed=JSON.parse(clean);
  if(!Array.isArray(parsed.products))throw new Error("Product ranking returned no product list.");
  selected=parsed.products.filter((p:any)=>p&&typeof p.pid==="string"&&Number(p.score)>=70)
   .map((p:any)=>({pid:p.pid,score:Math.max(0,Math.min(100,Number(p.score)||0)),rationale:String(p.rationale||"").slice(0,400)}));
 }
 const ids=selected.map((p:any)=>p.pid);
 let existing:string[]=[];
 if(ids.length){
  const found=await db.from("products").select("supplier_product_id").in("supplier_product_id",ids);
  if(found.error)throw found.error;
  existing=(found.data||[]).map((p:any)=>p.supplier_product_id);
 }
 const existingSet=new Set(existing);
 const drafts=candidates.filter((p:any)=>ids.includes(p.pid)&&!existingSet.has(p.pid)).map((p:any)=>{
  const chosen=selected.find((x:any)=>x.pid===p.pid);
  return{slug:(slugify(p.title)||"product")+"-"+p.pid.toLowerCase().replace(/[^a-z0-9]/g,"").slice(-10),
   title:p.title,category:productCategory(keyword),
   description:"Automatically researched candidate. AI relevance score "+chosen.score+"/100. "+chosen.rationale+
    " Internal draft only: exact variant, sample quality, destination-specific shipping, compliance, landed cost and final price must be verified before listing.",
   image_url:p.image,supplier:"CJdropshipping",supplier_product_id:p.pid,supplier_sku:p.sku,
   supplier_cost_usd:p.supplierCostUsd,status:"draft",stock_verified:false,parent_approved_at:null};
 });
 let inserted:any[]=[];
 if(drafts.length){
  const saved=await db.from("products").insert(drafts).select("id,title,supplier_product_id");
  if(saved.error)throw saved.error;inserted=saved.data||[];
 }
 const summary="Product Agent searched '"+keyword+"'. "+candidates.length+" candidates passed basic filters; "+selected.length+" scored 70+; "+inserted.length+" new private product drafts were added.";
 await db.from("product_agent_state").update({query_index:(queryIndex+1)%SEARCH_TERMS.length,last_run_at:new Date().toISOString(),last_result:summary}).eq("id",1);
 return {summary,data:{keyword,candidatesFound:candidates.length,selected,createdProducts:inserted,existingSkipped:existing.length,publication:"owner approval required"}};
}
async function finishTask(db:any,task:any,run:any,agent:string,summary:string,data:any,usage:any){
 const finished=new Date().toISOString();
 const a=await db.from("agent_runs").update({status:"succeeded",output_summary:summary.slice(0,3000),usage,completed_at:finished}).eq("id",run.id);
 if(a.error)throw a.error;
 const b=await db.from("agent_tasks").update({status:"needs_approval",result_summary:summary.slice(0,3000),result_data:{summary,...data,requiresOwnerReview:true},completed_at:finished}).eq("id",task.id);
 if(b.error)throw b.error;
 const scheduleAgent=task.task_input?.scheduleAgent;
 if(scheduleAgent)await db.from("agent_schedules").update({last_run_at:finished}).eq("agent_name",scheduleAgent);
}
async function processNext(db:any,controls:any){
 const since=new Date(Date.now()-86400000).toISOString();
 const daily=await db.from("agent_runs").select("id",{count:"exact",head:true}).gte("created_at",since);
 if(daily.error)throw daily.error;
 const max=Math.max(1,Math.min(100,Number(controls.max_runs_per_day)||5));
 if((daily.count||0)>=max)return {status:"daily_limit",message:"Daily AI run limit reached; queued tasks remain stored."};

 let queue=db.from("agent_tasks").select("*").eq("status","queued");
 if(!Deno.env.get("CJ_API_KEY"))queue=queue.neq("assigned_agent","product_research");
 const queued=await queue.order("priority",{ascending:false}).order("created_at",{ascending:true}).limit(1).maybeSingle();
 if(queued.error)throw queued.error;
 const task=queued.data;if(!task)return {status:"idle",message:"No queued agent tasks."};
 const claimed=await db.from("agent_tasks").update({status:"running",started_at:new Date().toISOString()}).eq("id",task.id).eq("status","queued").select("id").maybeSingle();
 if(claimed.error)throw claimed.error;if(!claimed.data)return {status:"busy",message:"Another worker claimed the task."};
 const agent=task.assigned_agent;if(!INSTRUCTIONS[agent])throw new Error("Agent is not allowlisted.");
 const created=await db.from("agent_runs").insert({task_id:task.id,agent_name:agent,status:"running",provider:"openai",model:Deno.env.get("OPENAI_MODEL")||"gpt-4.1-mini",input_summary:String(task.task_input?.prompt||"").slice(0,500),started_at:new Date().toISOString()}).select("id").single();
 if(created.error)throw created.error;const run=created.data;
 try{
  if(agent==="product_research"){
   const result=await runProductResearch(db,Deno.env.get("OPENAI_API_KEY")||"",Deno.env.get("CJ_API_KEY")||"",task,run);
   await finishTask(db,task,run,agent,result.summary,result.data,{});
   return {status:"completed",agent,summary:result.summary};
  }
  const context=await operationalContext(db,agent);
  const ai=await aiResponse(Deno.env.get("OPENAI_API_KEY")||"",agent,String(task.task_input?.prompt||DEFAULT_PROMPTS[agent]),{...context,extraContext:task.task_input?.context||""});
  await finishTask(db,task,run,agent,ai.text,{contextSummary:context,scheduled:!!task.dedupe_key},ai.usage);
  return {status:"completed",agent,summary:ai.text.slice(0,700)};
 }catch(error){
  const finished=new Date().toISOString();
  await db.from("agent_runs").update({status:"failed",error_code:String(error?.message||"AGENT_RUN_FAILED").slice(0,220),completed_at:finished}).eq("id",run.id);
  await db.from("agent_tasks").update({status:"failed",result_summary:"Agent failed; inspect server logs and retry after configuration is corrected.",completed_at:finished}).eq("id",task.id);
  throw error;
 }
}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return json({error:"POST required."},405);
 const received=req.headers.get("x-arvant-cron-secret")||"";
 const supabaseUrl=Deno.env.get("SUPABASE_URL")||"";
 const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||Deno.env.get("SUPABASE_SECRET_KEY")||"";
 if(!supabaseUrl||!serviceKey)return json({error:"Supabase worker credentials are unavailable."},503);
 const db=createClient(supabaseUrl,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
 const auth=await db.rpc("arvant_cron_is_authorized",{candidate:received});
 if(auth.error||auth.data!==true)return json({error:"Unauthorized scheduled agent worker."},401);
 let locked=false;
 try{
  const current=await db.from("agent_controls").select("ai_runs_enabled,scheduled_runs_enabled,background_agents_enabled,product_discovery_enabled,max_runs_per_day").eq("id",1).single();
  if(current.error)throw current.error;
  const controls=current.data;
  if(!controls.ai_runs_enabled||!controls.scheduled_runs_enabled||!controls.background_agents_enabled){
   await db.from("agent_worker_state").update({last_tick_at:new Date().toISOString(),last_status:"paused"}).eq("id",1);
   return json({status:"paused",message:"Hosted agent workforce is paused in owner controls."},202);
  }

  // Do not enqueue jobs until the parent/owner has configured the AI provider.
  const openai = Deno.env.get("OPENAI_API_KEY") || "";
  if(!openai){
   await db.from("agent_worker_state").update({last_tick_at:new Date().toISOString(),last_status:"waiting_for_openai_key"}).eq("id",1);
   return json({status:"waiting_for_credentials",message:"OPENAI_API_KEY must be configured by the owner. No scheduled tasks were enqueued."},202);
  }

  // Stop schedule generation at the daily spend/run cap so paused work cannot
  // accumulate into an unbounded queue while the worker continues waking.
  const since = new Date(Date.now()-86400000).toISOString();
  const daily = await db.from("agent_runs").select("id",{count:"exact",head:true}).gte("created_at",since);
  if(daily.error)throw daily.error;
  const maxRuns = Math.max(1,Math.min(100,Number(controls.max_runs_per_day)||5));
  if((daily.count||0)>=maxRuns){
   await db.from("agent_worker_state").update({last_tick_at:new Date().toISOString(),last_status:"daily_limit"}).eq("id",1);
   return json({status:"daily_limit",message:"Daily AI run limit reached; no new scheduled tasks were enqueued."},202);
  }

  const now=new Date(),lock=await db.from("agent_worker_state").update({lock_until:new Date(now.getTime()+55000).toISOString(),last_tick_at:now.toISOString()}).eq("id",1).lt("lock_until",now.toISOString()).select("id").maybeSingle();
  if(lock.error)throw lock.error;if(!lock.data)return json({status:"busy"},202);locked=true;

  const due=await db.rpc("claim_due_arvant_agent_schedules",{p_limit:12});
  if(due.error)throw due.error;
  const rows=due.data||[];
  for(const schedule of rows){
   if(schedule.agent_name==="product_research"&&!controls.product_discovery_enabled)continue;
   const prompt=DEFAULT_PROMPTS[schedule.agent_name]||"Complete your scheduled review.";
   const bucket=Math.floor(Date.now()/(Math.max(1,Number(schedule.interval_minutes))*60000));
   const task=await db.from("agent_tasks").insert({
    task_type:schedule.task_type,assigned_agent:schedule.agent_name,priority:"normal",status:"queued",
    task_input:{prompt,context:"Scheduled hosted background job. Computer/browser may be offline.",scheduleAgent:schedule.agent_name},
    requires_approval:true,dedupe_key:"schedule:"+schedule.agent_name+":"+bucket
   }).select("id").maybeSingle();
   if(task.error&&task.error.code!=="23505")throw task.error;
  }

  const next=await processNext(db,controls);
  await db.from("agent_worker_state").update({last_status:next.status}).eq("id",1);
  return json({status:next.status,agent:next.agent,summary:next.summary||next.message});
 }catch(error){
  await db.from("agent_worker_state").update({last_status:"error"}).eq("id",1);
  return json({error:String(error?.message||"Agent workforce worker failed.")},500);
 }finally{
  if(locked)await db.from("agent_worker_state").update({lock_until:new Date(0).toISOString()}).eq("id",1);
 }
});
