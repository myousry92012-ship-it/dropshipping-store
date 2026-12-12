import { sendJson, requireMethod } from "../../_lib/http.js";
import { requireAdmin } from "../../_lib/supabase.js";
import { cjGet } from "../../_lib/cj.js";

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    await requireAdmin(req);
    const pid = String(req.query?.pid || "").trim();
    if (!pid || !/^[A-Za-z0-9_-]{5,100}$/.test(pid)) {
      return sendJson(res, 400, { error: "A valid CJ product ID is required." });
    }
    const [detail, inventory] = await Promise.all([
      cjGet("/product/query", { pid }),
      cjGet("/product/stock/getInventoryByPid", { pid })
    ]);
    return sendJson(res, 200, {
      product: {
        pid: String(detail?.pid || pid),
        name: String(detail?.productNameEn || detail?.productName || "CJ product").slice(0, 180),
        sku: String(detail?.productSku || ""),
        image: String(detail?.bigImage || detail?.productImage || ""),
        supplierCostUsd: Number(detail?.sellPrice ?? 0) || null,
        description: String(detail?.description || "").slice(0, 3000),
        category: String(detail?.categoryName || ""),
        material: String(detail?.materialNameEn || ""),
        logisticsProperties: detail?.productProEnSet || [],
        variants: (detail?.variants || []).slice(0, 100).map((variant) => ({
          vid: String(variant.vid || ""),
          sku: String(variant.variantSku || ""),
          name: String(variant.variantNameEn || "Variant").slice(0, 160),
          image: String(variant.variantImage || ""),
          supplierCostUsd: Number(variant.sellPrice ?? variant.variantSellPrice ?? 0) || null
        }))
      },
      inventory,
      note: "Inventory varies by variant and warehouse. Supplier/factory stock is not the same as guaranteed CJ-held stock."
    });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "CJ product detail could not be loaded." });
  }
}
