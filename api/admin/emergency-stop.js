import { sendJson, requireMethod, readBody } from "../_lib/http.js";
import { requireAdmin } from "../_lib/supabase.js";

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["POST"])) return;
  try {
    const { user, service } = await requireAdmin(req);
    const body = readBody(req);
    if (body?.confirm !== true) {
      return sendJson(res, 400, { error: "Send { confirm: true } to confirm the emergency stop." });
    }

    const changes = {
      emergency_stop: true,
      new_orders_enabled: false,
      payments_enabled: false,
      auto_supplier_payment_enabled: false,
      chatbot_mode: "read_only",
      require_manual_review: true,
      updated_by: user.id,
      updated_at: new Date().toISOString()
    };
    const { error } = await service.from("store_controls").update(changes).eq("id", 1);
    if (error) throw error;

    await service.from("audit_logs").insert({
      actor_id: user.id,
      action: "emergency_stop_activated",
      target_type: "store_controls",
      target_id: "1",
      details: { reason: String(body.reason || "Admin activated emergency stop.").slice(0, 300) }
    });

    await service.from("system_alerts").insert({
      alert_type: "emergency_stop",
      severity: "critical",
      message: "Emergency stop activated. New orders, payments and supplier auto-pay are disabled."
    });

    return sendJson(res, 200, {
      ok: true,
      message: "Emergency stop is active. New orders and automated money movement are disabled."
    });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Emergency stop could not be activated." });
  }
}
