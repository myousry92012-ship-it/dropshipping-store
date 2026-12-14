import { sendJson, requireMethod, readBody } from "../_lib/http.js";
import { requireAdmin } from "../_lib/supabase.js";

const TASKS = {
  product_research: "product_research", social_media: "social_media", website_update: "website_updater",
  customer_support: "customer_support", competitor_research: "competitor_intelligence",
  trend_research: "trend_intelligence", order_monitor: "order_fulfilment_monitor",
  inventory_pricing: "inventory_pricing", seo_audit: "seo", business_analysis: "business_analyst",
  security_review: "security_quality", manager_report: "manager"
};
const PRIORITIES = ["low", "normal", "high"];

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET", "POST"])) return;
  try {
    const { user, service } = await requireAdmin(req);

    if (req.method === "POST") {
      const controlsResult = await service.from("agent_controls").select("manual_runs_enabled").eq("id", 1).single();
      if (controlsResult.error) throw controlsResult.error;
      if (!controlsResult.data?.manual_runs_enabled) {
        return sendJson(res, 423, { error: "Manual agent task creation is paused by the AI control switch." });
      }
      const body = readBody(req) || {};
      const taskType = String(body.taskType || "");
      const assignedAgent = TASKS[taskType];
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const context = typeof body.context === "string" ? body.context.trim() : "";
      const priority = PRIORITIES.includes(body.priority) ? body.priority : "normal";
      if (!assignedAgent) return sendJson(res, 400, { error: "Choose a valid agent task type." });
      if (prompt.length < 8 || prompt.length > 1200) {
        return sendJson(res, 400, { error: "Task instructions must be between 8 and 1,200 characters." });
      }
      if (context.length > 1200) return sendJson(res, 400, { error: "Task context must be 1,200 characters or fewer." });
      const { data, error } = await service.from("agent_tasks").insert({
        task_type: taskType, assigned_agent: assignedAgent, priority, status: "queued",
        task_input: { prompt, context }, result_summary: null, result_data: null,
        requires_approval: true, requested_by: user.id
      }).select("id,task_type,assigned_agent,priority,status,task_input,requires_approval,created_at").single();
      if (error) throw error;
      await service.from("audit_logs").insert({
        actor_id: user.id, action: "agent_task_queued", target_type: "agent_task", target_id: data.id,
        details: { taskType, assignedAgent, priority }
      });
      return sendJson(res, 201, {
        task: data,
        message: "Task added to the queue. No AI agent has run yet and no external action was taken."
      });
    }

    if (req.query?.section === "agents") {
      const [controls, tasks, runs, approvals] = await Promise.all([
        service.from("agent_controls").select("*").eq("id", 1).single(),
        service.from("agent_tasks").select("id,task_type,assigned_agent,priority,status,task_input,result_summary,requires_approval,created_at,started_at,completed_at").order("created_at", { ascending: false }).limit(50),
        service.from("agent_runs").select("id,task_id,agent_name,status,provider,model,output_summary,error_code,started_at,completed_at,created_at").order("created_at", { ascending: false }).limit(30),
        service.from("approval_requests").select("id,task_id,action_type,rationale,risk_level,status,created_at,expires_at").eq("status", "pending").order("created_at", { ascending: false }).limit(30)
      ]);
      for (const result of [controls, tasks, runs, approvals]) if (result.error) throw result.error;
      return sendJson(res, 200, { controls: controls.data, tasks: tasks.data || [], runs: runs.data || [], approvals: approvals.data || [] });
    }
    const [controls, orders, alerts, logs, tickets] = await Promise.all([
      service.from("store_controls").select("*").eq("id", 1).single(),
      service.from("orders").select("id,order_number,status,currency,grand_total,created_at").order("created_at", { ascending: false }).limit(25),
      service.from("system_alerts").select("id,alert_type,severity,message,created_at,acknowledged_at").is("acknowledged_at", null).order("created_at", { ascending: false }).limit(20),
      service.from("automation_logs").select("id,event_type,severity,message,created_at").order("created_at", { ascending: false }).limit(20),
      service.from("support_tickets").select("id,customer_id,order_id,category,subject,message,status,created_at").in("status", ["open","needs_review","in_progress","waiting_customer"]).order("created_at", { ascending: false }).limit(30)
    ]);
    for (const result of [controls, orders, alerts, logs, tickets]) {
      if (result.error) throw result.error;
    }
    return sendJson(res, 200, {
      controls: controls.data,
      orders: orders.data || [],
      alerts: alerts.data || [],
      automationLogs: logs.data || [],
      supportTickets: tickets.data || []
    });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Admin overview unavailable." });
  }
}
