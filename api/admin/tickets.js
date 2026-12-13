import { sendJson, requireMethod, readBody } from "../_lib/http.js";
import { requireAdmin } from "../_lib/supabase.js";

const STATUSES = ["open","needs_review","in_progress","waiting_customer","resolved","closed"];

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["PATCH"])) return;
  try {
    const { user, service } = await requireAdmin(req);
    const body = readBody(req) || {};
    const id = String(body.id || "").trim();
    const status = String(body.status || "").trim();
    if (!id || !STATUSES.includes(status)) return sendJson(res, 400, { error: "A ticket ID and valid status are required." });

    const { data: ticket, error: ticketError } = await service.from("support_tickets")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id).select("id,customer_id,category,status,subject").single();
    if (ticketError) throw ticketError;

    const reply = String(body.reply || "").trim().slice(0, 3000);
    if (reply) {
      const { error: messageError } = await service.from("chat_messages").insert({
        customer_id: ticket.customer_id,
        sender_role: "assistant",
        body: reply,
        ticket_id: id
      });
      if (messageError) throw messageError;
    }
    await service.from("audit_logs").insert({
      actor_id: user.id, action: "support_ticket_updated", target_type: "support_ticket", target_id: id,
      details: { status, replySent: Boolean(reply) }
    });
    return sendJson(res, 200, { ticket, replySent: Boolean(reply) });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Ticket update failed." });
  }
}
