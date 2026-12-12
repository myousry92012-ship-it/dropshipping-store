import { sendJson, requireMethod } from "../_lib/http.js";
import { requireAdmin } from "../_lib/supabase.js";

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    const { service } = await requireAdmin(req);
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
