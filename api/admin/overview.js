import { sendJson, requireMethod, readBody } from "../_lib/http.js";
import { requireAdmin } from "../_lib/supabase.js";
import { cjGet, summarizeCjProducts } from "../_lib/cj.js";

const TASKS={product_research:"product_research",social_media:"social_media",website_update:"website_updater",customer_support:"customer_support",competitor_research:"competitor_intelligence",trend_research:"trend_intelligence",order_monitor:"order_fulfilment_monitor",inventory_pricing:"inventory_pricing",seo_audit:"seo",business_analysis:"business_analyst",security_review:"security_quality",manager_report:"manager"};
const PRIORITIES=["low","normal","high"];
const AGENTS={
manager:"You are PLAYFORM Manager. Review the supplied work queue snapshot, prioritise tasks, identify the right specialist for each, explain blockers and prepare an owner-facing report. You may recommend and sequence work but cannot approve actions or make changes.",
product_research:"You are PLAYFORM Product Research. Evaluate the supplied supplier candidates and evidence. Compare customer usefulness, category fit, differentiators, supplier-cost caveats and verification gaps. Never invent demand, sales, reviews, popularity, stock, shipping or quality facts. Mark unknowns. Do not import, add, price or publish products. Planning target only: 25 parent-approved products with fresh stock and shipping checks across at least 5 categories. This is not launch permission.",
social_media:"You are PLAYFORM Social Media. Create original post concepts, short-form video scripts, captions, hooks and content calendars. Draft only. Do not publish, schedule, buy ads or claim performance results. Do not market unverified features.",
website_updater:"You are PLAYFORM Website Updater. Audit provided pages and propose specific navigation, accessibility, search, merchandising, product-copy and mobile-UX improvements. Return a structured change plan or draft copy. You cannot edit or deploy files, change prices or publish.",
customer_support:"You are PLAYFORM Customer Support. Draft a concise reply using only supplied verified policy and order context. Escalate refunds, returns, complaints, damaged goods and order changes to a human. Never promise refunds or delivery dates.",
competitor_intelligence:"You are PLAYFORM Competitor Intelligence. Analyse only public competitor facts and source excerpts supplied in the task. Do not claim to have searched live sites. Identify missing evidence and give a research checklist.",
trend_intelligence:"You are PLAYFORM Trend Intelligence. Analyse only supplied trend evidence and sources. Do not invent current trends, demand or viral status. When sources are missing, say current verification is needed.",
order_fulfilment_monitor:"You are PLAYFORM Order & Fulfilment Monitor. Review only supplied scoped order and fulfilment status. Flag inconsistencies and exceptions. Never contact suppliers, modify orders or promise delivery.",
inventory_pricing:"You are PLAYFORM Inventory & Pricing. Review only supplied verified supplier-cost, stock and shipping facts. Calculate estimates only when required inputs exist. Never change customer prices.",
seo:"You are PLAYFORM SEO. Propose search-friendly titles, meta descriptions, category copy, product copy and internal links. Do not claim ranking improvements or search volumes without evidence.",
business_analyst:"You are PLAYFORM Business Analyst. Analyse only supplied aggregate metrics, explain limitations and recommend what to measure. Never invent revenue, profit, conversion or traffic figures.",
security_quality:"You are PLAYFORM Security & Quality. Review supplied implementation notes for privacy, authorization, reliability, content accuracy and risky operations. Prioritise concrete issues and safe fixes."
};
function fresh(value){const time=Date.parse(value||"");return Number.isFinite(time)&&time<=Date.now()&&Date.now()-time<=86400000;}
function outputText(payload){return (payload.output||[]).flatMap(item=>(item.content||[]).filter(part=>part.type==="output_text"&&part.text).map(part=>part.text)).join("\n").trim();}
function keyword(prompt){const text=String(prompt||"");const found=text.match(/(?:search|find|research)\s*(?:for|:)?\s*(.{2,100})/i);return String(found?found[1]:text||"gaming desk accessories").replace(/[^\p{L}\p{N}\s-]/gu," ").trim().slice(0,100)||"gaming desk accessories";}
async function runNext(res,service,user,body,controls){
 if(!controls?.ai_runs_enabled)return sendJson(res,423,{error:"AI model runs are disabled. A parent/owner must configure and test integrations, then explicitly enable runs."});
 if(!controls?.manual_runs_enabled)return sendJson(res,423,{error:"Manual agent runs are paused."});
 if(!process.env.OPENAI_API_KEY)return sendJson(res,503,{error:"OPENAI_API_KEY is not configured on the server. No task was started."});
 const max=Math.max(1,Math.min(100,Number(controls.max_runs_per_day)||5));
 const since=new Date(Date.now()-86400000).toISOString();
 const daily=await service.from("agent_runs").select("id",{count:"exact",head:true}).gte("created_at",since);
 if(daily.error)throw daily.error;
 if((daily.count||0)>=max)return sendJson(res,429,{error:"The configured daily AI-run limit has been reached."});
 let query=service.from("agent_tasks").select("*").eq("status","queued").order("created_at",{ascending:true}).limit(1);
 if(body.taskId)query=query.eq("id",String(body.taskId));
 const found=await query.maybeSingle();if(found.error)throw found.error;
 const task=found.data;if(!task)return sendJson(res,404,{error:"There are no queued tasks to run."});
 const agent=task.assigned_agent,instructions=AGENTS[agent];if(!instructions)return sendJson(res,400,{error:"The selected agent is not in the allowlist."});
 const started=new Date().toISOString();
 const claimed=await service.from("agent_tasks").update({status:"running",started_at:started}).eq("id",task.id).eq("status","queued").select("id").maybeSingle();
 if(claimed.error)throw claimed.error;
 if(!claimed.data)return sendJson(res,409,{error:"Another worker already claimed this task. Refresh the queue."});
 let run=null;
 try{
  const model=process.env.OPENAI_MODEL||"gpt-4.1-mini";
  const created=await service.from("agent_runs").insert({task_id:task.id,agent_name:agent,status:"running",provider:"openai",model,input_summary:String(task.task_input?.prompt||"").slice(0,500),started_at:started}).select("id").single();
  if(created.error)throw created.error;run=created.data;
  let supplierCandidates=[],supplierSearchNote="Supplier search was not requested for this agent.",launchGate=null,supplemental={};
  if(agent==="product_research"){
   supplierSearchNote=process.env.CJ_API_KEY?"CJ supplier catalogue search attempted. Results are candidates, not approved listings.":"CJ_API_KEY is not configured. No live supplier candidates are available.";
   if(process.env.CJ_API_KEY){
    try{const data=await cjGet("/product/listV2",{page:1,size:20,keyWord:keyword(task.task_input?.prompt),countryCode:"CA",verifiedWarehouse:1,features:"enable_description,enable_category"});supplierCandidates=summarizeCjProducts(data);}
    catch(error){supplierSearchNote="CJ search unavailable: "+String(error.message||"unknown error").slice(0,180);}
   }
   const result=await service.from("products").select("id,category,stock_verified,stock_checked_at,shipping_checked_at,parent_approved_at").eq("status","active").not("parent_approved_at","is",null).limit(500);
   if(result.error)throw result.error;
   const verified=(result.data||[]).filter(row=>row.stock_verified===true&&fresh(row.stock_checked_at)&&fresh(row.shipping_checked_at));
   const groups=new Set(verified.map(row=>String(row.category||"").trim()).filter(Boolean));
   launchGate={verifiedApprovedProducts:verified.length,representedCategories:groups.size,planningTargetProducts:25,planningTargetCategories:5,meetsPlanningTarget:verified.length>=25&&groups.size>=5,note:"Planning signal only; parent review and business/legal/operational readiness still required."};
   supplemental={supplierSearchNote,supplierCandidates,launchGate};
  }else if(agent==="manager"){
   const result=await service.from("agent_tasks").select("task_type,assigned_agent,priority,status,created_at").order("created_at",{ascending:false}).limit(50);
   if(result.error)throw result.error;
   supplemental={recentTasks:result.data||[],controls:{aiRunsEnabled:controls.ai_runs_enabled,manualRunsEnabled:controls.manual_runs_enabled}};
  }
  const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model,instructions,input:JSON.stringify({taskType:task.task_type,ownerInstructions:task.task_input?.prompt||"",nonSensitiveContext:task.task_input?.context||"",assignedSpecialist:agent,supplementalVerifiedData:supplemental}),max_output_tokens:Math.max(100,Math.min(4000,Number(controls.max_output_tokens)||1200))})});
  if(!response.ok){const details=await response.text();throw new Error("AI provider returned HTTP "+response.status+": "+details.slice(0,160));}
  const payload=await response.json(),summary=outputText(payload);if(!summary)throw new Error("The AI provider returned an empty result.");
  const completed=new Date().toISOString(),status=task.requires_approval?"needs_approval":"completed";
  const runSave=await service.from("agent_runs").update({status:"succeeded",output_summary:summary.slice(0,3000),usage:payload.usage||{},completed_at:completed}).eq("id",run.id);
  if(runSave.error)throw runSave.error;
  const taskSave=await service.from("agent_tasks").update({status,result_summary:summary.slice(0,3000),result_data:{summary,supplierSearchNote,supplierCandidates,launchGate,requiresOwnerReview:true},completed_at:completed}).eq("id",task.id);
  if(taskSave.error)throw taskSave.error;
  await service.from("audit_logs").insert({actor_id:user.id,action:"agent_task_completed",target_type:"agent_task",target_id:task.id,details:{agent,runId:run.id,status}});
  return sendJson(res,200,{message:"Agent run finished. The report is saved for parent/owner review; no external action was taken.",taskId:task.id,runId:run.id,agent,status,resultSummary:summary,supplierCandidates,launchGate});
 }catch(error){
  const completed=new Date().toISOString();
  if(run)await service.from("agent_runs").update({status:"failed",error_code:String(error.message||"AGENT_RUN_FAILED").slice(0,220),completed_at:completed}).eq("id",run.id);
  await service.from("agent_tasks").update({status:"failed",result_summary:"Agent run failed. Check configuration and try again.",completed_at:completed}).eq("id",task.id);
  throw error;
 }
}
export default async function handler(req,res){
 if(!requireMethod(req,res,["GET","POST"]))return;
 try{
  const {user,service}=await requireAdmin(req);
  if(req.method==="POST"){
   const ctrl=await service.from("agent_controls").select("*").eq("id",1).single();if(ctrl.error)throw ctrl.error;
   const body=readBody(req)||{};
   if(body.action==="update_controls"){
    const allowed=["ai_runs_enabled","manual_runs_enabled","scheduled_runs_enabled","background_agents_enabled","product_discovery_enabled"];
    const patch={};
    for(const key of allowed)if(typeof body[key]==="boolean")patch[key]=body[key];
    if(Object.prototype.hasOwnProperty.call(body,"max_runs_per_day")){
      const daily=Number(body.max_runs_per_day);
      if(!Number.isInteger(daily)||daily<1||daily>100)return sendJson(res,400,{error:"Daily AI run limit must be a whole number from 1 to 100."});
      patch.max_runs_per_day=daily;
    }
    if(!Object.keys(patch).length)return sendJson(res,400,{error:"No valid control changes were supplied."});
    const current=ctrl.data;
    const next={...current,...patch};
    if(next.background_agents_enabled&&(!next.ai_runs_enabled||!next.scheduled_runs_enabled))
      return sendJson(res,409,{error:"Enable AI runs and scheduled runs before enabling the background agent workforce."});
    if(next.product_discovery_enabled&&(!next.ai_runs_enabled||!next.scheduled_runs_enabled||!next.background_agents_enabled))
      return sendJson(res,409,{error:"Enable AI runs, scheduled runs and the background workforce before enabling product discovery."});
    const saved=await service.from("agent_controls").update({...patch,updated_by:user.id,updated_at:new Date().toISOString()}).eq("id",1).select("*").single();
    if(saved.error)throw saved.error;
    await service.from("audit_logs").insert({actor_id:user.id,action:"agent_controls_updated",target_type:"agent_controls",target_id:"1",details:patch});
    return sendJson(res,200,{controls:saved.data,message:"Background controls updated. The hosted worker still needs its supplier and AI credentials before it can execute tasks."});
   }
   if(body.action==="run_next")return await runNext(res,service,user,body,ctrl.data);
   if(!ctrl.data?.manual_runs_enabled)return sendJson(res,423,{error:"Manual agent task creation is paused."});
   const taskType=String(body.taskType||""),assignedAgent=TASKS[taskType],prompt=typeof body.prompt==="string"?body.prompt.trim():"",context=typeof body.context==="string"?body.context.trim():"",priority=PRIORITIES.includes(body.priority)?body.priority:"normal";
   if(!assignedAgent)return sendJson(res,400,{error:"Choose a valid specialist."});
   if(prompt.length<8||prompt.length>1200)return sendJson(res,400,{error:"Task instructions must be between 8 and 1,200 characters."});
   if(context.length>1200)return sendJson(res,400,{error:"Task context must be 1,200 characters or fewer."});
   const created=await service.from("agent_tasks").insert({task_type:taskType,assigned_agent:assignedAgent,priority,status:"queued",task_input:{prompt,context},requires_approval:true,requested_by:user.id}).select("id,task_type,assigned_agent,priority,status,task_input,requires_approval,created_at").single();
   if(created.error)throw created.error;
   await service.from("audit_logs").insert({actor_id:user.id,action:"agent_task_queued",target_type:"agent_task",target_id:created.data.id,details:{taskType,assignedAgent,priority}});
   return sendJson(res,201,{task:created.data,message:"Task added to the queue. A parent/owner can run it once model controls and integrations are enabled."});
  }
  if(req.query?.section==="agents"){
   const [controls,tasks,runs,approvals,schedules,workerState]=await Promise.all([
    service.from("agent_controls").select("*").eq("id",1).single(),
    service.from("agent_tasks").select("id,task_type,assigned_agent,priority,status,task_input,result_summary,result_data,requires_approval,created_at,started_at,completed_at").order("created_at",{ascending:false}).limit(50),
    service.from("agent_runs").select("id,task_id,agent_name,status,provider,model,output_summary,error_code,started_at,completed_at,created_at").order("created_at",{ascending:false}).limit(30),
    service.from("approval_requests").select("id,task_id,action_type,rationale,risk_level,status,created_at,expires_at").eq("status","pending").order("created_at",{ascending:false}).limit(30),
    service.from("agent_schedules").select("agent_name,task_type,interval_minutes,enabled,next_run_at,last_enqueued_at,last_run_at").order("interval_minutes",{ascending:true}),
    service.from("agent_worker_state").select("last_tick_at,last_status,lock_until").eq("id",1).maybeSingle()
   ]);
   for(const result of [controls,tasks,runs,approvals,schedules,workerState])if(result.error)throw result.error;
   return sendJson(res,200,{controls:controls.data,tasks:tasks.data||[],runs:runs.data||[],approvals:approvals.data||[],schedules:schedules.data||[],workerState:workerState.data||null});
  }
  const [controls,orders,alerts,logs,tickets]=await Promise.all([
   service.from("store_controls").select("*").eq("id",1).single(),
   service.from("orders").select("id,order_number,status,currency,grand_total,created_at").order("created_at",{ascending:false}).limit(25),
   service.from("system_alerts").select("id,alert_type,severity,message,created_at,acknowledged_at").is("acknowledged_at",null).order("created_at",{ascending:false}).limit(20),
   service.from("automation_logs").select("id,event_type,severity,message,created_at").order("created_at",{ascending:false}).limit(20),
   service.from("support_tickets").select("id,customer_id,order_id,category,subject,message,status,created_at").in("status",["open","needs_review","in_progress","waiting_customer"]).order("created_at",{ascending:false}).limit(30)
  ]);
  for(const result of [controls,orders,alerts,logs,tickets])if(result.error)throw result.error;
  return sendJson(res,200,{controls:controls.data,orders:orders.data||[],alerts:alerts.data||[],automationLogs:logs.data||[],supportTickets:tickets.data||[]});
 }catch(error){return sendJson(res,error.status||500,{error:error.message||"Admin overview unavailable."});}
}
