import { sendJson, requireMethod } from "../../_lib/http.js";
import { requireAdmin } from "../../_lib/supabase.js";
import { cjGet, summarizeCjProducts } from "../../_lib/cj.js";

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    await requireAdmin(req);
    const keyword = String(req.query?.keyword || "").trim().slice(0, 120);
    if (keyword.length < 2) return sendJson(res, 400, { error: "Enter at least 2 characters to search CJ." });
    const page = Math.max(1, Math.min(20, Number.parseInt(req.query?.page || "1", 10) || 1));
    const countryCode = String(req.query?.countryCode || "").toUpperCase();
    if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) return sendJson(res, 400, { error: "Country code must be a two-letter code." });

    const data = await cjGet("/product/listV2", {
      page, size: 20, keyWord: keyword, countryCode: countryCode || undefined,
      verifiedWarehouse: 1, features: "enable_description"
    });
    return sendJson(res, 200, {
      configured: true,
      products: summarizeCjProducts(data),
      page,
      note: "Supplier prices and stock are snapshots in USD / supplier units. Re-check each exact variant and Canadian delivery before approval."
    });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "CJ catalogue search failed." });
  }
}
