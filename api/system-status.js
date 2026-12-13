import { sendJson, requireMethod } from "./_lib/http.js";
import { getServiceClient } from "./_lib/supabase.js";

const failClosed = {
  emergency_stop: true,
  new_orders_enabled: false,
  payments_enabled: false,
  auto_supplier_payment_enabled: false,
  chatbot_mode: "read_only"
};

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    const db = getServiceClient();
    const { data, error } = await db.from("store_controls").select(
      "emergency_stop,new_orders_enabled,payments_enabled,auto_supplier_payment_enabled,chatbot_mode"
    ).eq("id", 1).single();
    if (error || !data) return sendJson(res, 200, failClosed);
    sendJson(res, 200, data);
  } catch {
    sendJson(res, 200, failClosed);
  }
}
