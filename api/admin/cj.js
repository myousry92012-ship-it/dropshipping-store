import { sendJson, requireMethod } from "../_lib/http.js";
import { requireAdmin } from "../_lib/supabase.js";
import { cjGet, summarizeCjProducts } from "../_lib/cj.js";

async function searchProducts(req) {
  const keyword = String(req.query?.keyword || "").trim().slice(0, 120);
  if (keyword.length < 2) {
    const error = new Error("Enter at least 2 characters to search CJ.");
    error.status = 400;
    throw error;
  }
  const page = Math.max(1, Math.min(1000, Number.parseInt(req.query?.page || "1", 10) || 1));
  const countryCode = String(req.query?.countryCode || "").toUpperCase();
  if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
    const error = new Error("Country code must be a two-letter code.");
    error.status = 400;
    throw error;
  }

  const data = await cjGet("/product/listV2", {
    page,
    size: 20,
    keyWord: keyword,
    countryCode: countryCode || undefined,
    verifiedWarehouse: 1,
    features: "enable_description,enable_category"
  });
  return {
    configured: true,
    products: summarizeCjProducts(data),
    page,
    totalPages: Number(data?.totalPages || 0),
    note: "Supplier prices are USD snapshots. Inventory counts are supplier data and vary by exact variant/warehouse. Confirm Canadian shipping separately before approval."
  };
}

async function inspectProduct(req) {
  const pid = String(req.query?.pid || "").trim();
  if (!pid || !/^[A-Za-z0-9_-]{5,100}$/.test(pid)) {
    const error = new Error("A valid CJ product ID is required.");
    error.status = 400;
    throw error;
  }
  const detail = await cjGet("/product/query", { pid });
  const inventory = await cjGet("/product/stock/getInventoryByPid", { pid });
  return {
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
        supplierCostUsd: Number(variant.variantSellPrice ?? 0) || null,
        inventories: variant.inventories || []
      }))
    },
    inventory,
    note: "Inventory varies by variant and warehouse. Supplier/factory stock is not the same as guaranteed CJ-held stock."
  };
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    await requireAdmin(req);
    const action = String(req.query?.action || "");
    if (action === "search") return sendJson(res, 200, await searchProducts(req));
    if (action === "detail") return sendJson(res, 200, await inspectProduct(req));
    return sendJson(res, 400, { error: "Choose action=search or action=detail." });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "CJ catalogue request failed." });
  }
}
