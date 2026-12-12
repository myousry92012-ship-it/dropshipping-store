import { sendJson, requireMethod, readBody } from "../_lib/http.js";
import { requireAdmin } from "../_lib/supabase.js";

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["PATCH"])) return;
  try {
    const { user, service } = await requireAdmin(req);
    const body = readBody(req) || {};
    const id = String(body.id || "").trim();
    if (!id) return sendJson(res, 400, { error: "Alert ID is required." });
    const { data, error } = await service.from("system_alerts").update({
      acknowledged_at: new Date().toISOString(), acknowledged_by: user.id
    }).eq("id", id).is("acknowledged_at", null).select("id").maybeSingle();
    if (error) throw error;
    await service.from("audit_logs").insert({
      actor_id: user.id, action: "system_alert_acknowledged", target_type: "system_alert", target_id: id, details: {}
    });
    return sendJson(res, 200, { ok: true, acknowledged: Boolean(data) });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Alert could not be acknowledged." });
  }
}
