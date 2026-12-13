import { sendJson, requireMethod } from "./_lib/http.js";
import { getPublicConfig } from "./_lib/supabase.js";

export default function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    const config = getPublicConfig();
    sendJson(res, 200, config);
  } catch {
    sendJson(res, 503, { error: "Supabase public configuration is not set yet." });
  }
}
