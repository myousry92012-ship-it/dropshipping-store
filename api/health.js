import { sendJson, requireMethod } from "./_lib/http.js";

export default function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  sendJson(res, 200, {
    app: "PLAYFORM",
    status: "safe_setup",
    stage: "pre_stripe",
    checkoutImplemented: false,
    supplierOrderPlacementImplemented: false,
    configured: {
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)),
      chatbot: Boolean(process.env.OPENAI_API_KEY),
      cj: Boolean(process.env.CJ_API_KEY),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET)
    },
    livePayments: false,
    supplierAutoPay: false,
    note: "Configuration checks do not mean integrations are tested or enabled."
  });
}
