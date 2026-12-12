import { sendJson, requireMethod } from "../../_lib/http.js";
import { requireAdmin } from "../../_lib/supabase.js";
import { cjGet, summarizeCjProducts } from "../../_lib/cj.js";

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    await requireAdmin(req);
    const keyword = String(req.query?.keyword || "").trim().slice(0, 120);
    if (keyword.length < 2) return sendJson(res, 400, { error: "Enter at least 2 characters to search CJ." });
    const page = Math.max(1, Math.min(1000, Number.parseInt(req.query?.page || "1", 10) || 1));
    const countryCode = String(req.query?.countryCode || "").toUpperCase();
    if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) return sendJson(res, 400, { error: "Country code must be a two-letter code." });

    const data = await cjGet("/product/listV2", {
      page, size: 20, keyWord: keyword, countryCode: countryCode || undefined,
      verifiedWarehouse: 1, features: "enable_description,enable_category"
    });
    const products = summarizeCjProducts(data);
    return sendJson(res, 200, {
      configured: true,
      products,
      page,
      totalPages: Number(data?.totalPages || 0),
      note: "Supplier prices are USD snapshots. Inventory counts are supplier data and vary by exact variant/warehouse. Confirm Canadian shipping separately before approval."
    });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "CJ catalogue search failed." });
  }
}
