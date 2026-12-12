import { sendJson, requireMethod } from "./_lib/http.js";
import { getAuthClient } from "./_lib/supabase.js";

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    const db = getAuthClient();
    const { data, error } = await db.from("products")
      .select("id,slug,title,description,category,image_url,retail_price_cad,currency,created_at")
      .eq("status", "active")
      .not("parent_approved_at", "is", null)
      .eq("stock_verified", true)
      .not("shipping_checked_at", "is", null)
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) throw error;
    return sendJson(res, 200, { products: data || [] });
  } catch {
    return sendJson(res, 503, { error: "The approved product catalogue is not available right now." });
  }
}
