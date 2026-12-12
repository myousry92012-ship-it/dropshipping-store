import { sendJson, requireMethod } from "./_lib/http.js";
import { getAuthClient } from "./_lib/supabase.js";

function isFresh(value) {
  const time = Date.parse(value || "");
  return Number.isFinite(time) && time <= Date.now() && Date.now() - time <= 24 * 60 * 60 * 1000;
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    const db = getAuthClient();
    const { data, error } = await db.from("products")
      .select("id,slug,title,description,category,image_url,retail_price_cad,currency,stock_checked_at,shipping_checked_at,created_at")
      .eq("status", "active")
      .not("parent_approved_at", "is", null)
      .eq("stock_verified", true)
      .not("shipping_checked_at", "is", null)
      .not("stock_checked_at", "is", null)
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) throw error;
    const products = (data || []).filter((product) =>
      Number(product.retail_price_cad) > 0 &&
      isFresh(product.stock_checked_at) &&
      isFresh(product.shipping_checked_at)
    );
    return sendJson(res, 200, { products });
  } catch {
    return sendJson(res, 503, { error: "The approved product catalogue is not available right now." });
  }
}
