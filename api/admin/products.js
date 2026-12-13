import { sendJson, requireMethod, readBody } from "../_lib/http.js";
import { requireAdmin } from "../_lib/supabase.js";

const FIELDS = ["title","description","category","image_url","supplier_product_id","supplier_sku","supplier_cost_usd","shipping_cost_usd","retail_price_cad","stock_verified","stock_checked_at","shipping_checked_at"];

function slugify(value) {
  return String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}
function nullableNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : NaN;
}
function pickFields(body) {
  const result = {};
  for (const key of FIELDS) if (Object.prototype.hasOwnProperty.call(body, key)) result[key] = body[key];
  for (const key of ["supplier_cost_usd","shipping_cost_usd","retail_price_cad"]) {
    if (Object.prototype.hasOwnProperty.call(result, key)) {
      const number = nullableNumber(result[key]);
      if (Number.isNaN(number)) throw new Error(key + " must be a non-negative number.");
      result[key] = number;
    }
  }
  if (result.title !== undefined) result.title = String(result.title).trim().slice(0, 180);
  if (result.description !== undefined) result.description = String(result.description).trim().slice(0, 5000);
  if (result.category !== undefined) result.category = String(result.category).trim().slice(0, 80);
  if (result.image_url !== undefined) {
    const value = String(result.image_url || "").trim();
    if (value && !/^https:\/\/[^\s]+$/i.test(value)) throw new Error("Product image must be a secure HTTPS URL.");
    result.image_url = value || null;
  }
  if (result.stock_verified !== undefined) result.stock_verified = result.stock_verified === true;
  return result;
}
function isFresh(value) {
  const time = Date.parse(value || "");
  return Number.isFinite(time) && time <= Date.now() && Date.now() - time <= 24 * 60 * 60 * 1000;
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET","POST","PATCH"])) return;
  try {
    const { user, service } = await requireAdmin(req);
    if (req.method === "GET") {
      const { data, error } = await service.from("products").select("*").order("updated_at", { ascending: false }).limit(200);
      if (error) throw error;
      return sendJson(res, 200, { products: data || [] });
    }

    const body = readBody(req) || {};
    if (req.method === "POST") {
      const title = String(body.title || "").trim().slice(0, 180);
      if (title.length < 3) return sendJson(res, 400, { error: "Product title must be at least 3 characters." });
      const fields = pickFields(body);
      const slug = slugify(body.slug || title);
      if (!slug) return sendJson(res, 400, { error: "A valid product name is required." });
      const payload = {
        ...fields,
        slug,
        title,
        status: "draft",
        supplier: "CJdropshipping",
        parent_approved_at: null
      };
      const { data, error } = await service.from("products").insert(payload).select("*").single();
      if (error) throw error;
      await service.from("audit_logs").insert({
        actor_id: user.id, action: "product_draft_created", target_type: "product", target_id: data.id,
        details: { slug: data.slug, title: data.title }
      });
      return sendJson(res, 201, { product: data, message: "Saved as a draft. It is not visible to customers yet." });
    }

    const id = String(body.id || "").trim();
    if (!id) return sendJson(res, 400, { error: "Product ID is required." });
    const fields = pickFields(body);
    const status = body.status ? String(body.status) : undefined;
    if (status && !["draft","review","active","paused","retired"].includes(status)) {
      return sendJson(res, 400, { error: "Invalid product status." });
    }
    if (status === "active") {
      const parentApprove = body.parentApprove === true;
      const { data: current, error: currentError } = await service.from("products").select("*").eq("id", id).single();
      if (currentError) throw currentError;
      const proposed = { ...current, ...fields };
      if (!parentApprove || !proposed.stock_verified || !isFresh(proposed.stock_checked_at) ||
          !isFresh(proposed.shipping_checked_at) || !proposed.supplier_product_id || !proposed.supplier_sku ||
          !(Number(proposed.retail_price_cad) > 0)) {
        return sendJson(res, 409, { error: "Publishing is blocked. The parent must approve, the exact CJ SKU must be set, price must be set, and verified stock and a current shipping check (within 24 hours) must be recorded." });
      }
      fields.parent_approved_at = new Date().toISOString();
    } else if (status && status !== "active") {
      fields.parent_approved_at = null;
    }
    const payload = { ...fields, ...(status ? { status } : {}), updated_at: new Date().toISOString() };
    const { data, error } = await service.from("products").update(payload).eq("id", id).select("*").single();
    if (error) throw error;
    await service.from("audit_logs").insert({
      actor_id: user.id, action: status === "active" ? "product_published" : "product_updated",
      target_type: "product", target_id: id, details: { status: data.status }
    });
    return sendJson(res, 200, { product: data, message: "Product updated." });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Product management failed." });
  }
}
