import { sendJson, requireMethod } from "../_lib/http.js";
import { getServiceClient, requireUser } from "../_lib/supabase.js";

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET"])) return;
  try {
    const user = await requireUser(req);
    const service = getServiceClient();
    const { data: orders, error } = await service.from("orders")
      .select("id,order_number,status,currency,subtotal,shipping_total,tax_total,grand_total,created_at,updated_at")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    const ids = (orders || []).map((order) => order.id);
    if (!ids.length) return sendJson(res, 200, { orders: [] });

    const [items, shipments] = await Promise.all([
      service.from("order_items").select("id,order_id,product_title,variant_title,sku,quantity,unit_price").in("order_id", ids),
      service.from("shipments").select("order_id,carrier,tracking_number,tracking_url,status,shipped_at,delivered_at,last_checked_at").in("order_id", ids)
    ]);
    if (items.error) throw items.error;
    if (shipments.error) throw shipments.error;
    const result = orders.map((order) => ({
      ...order,
      items: (items.data || []).filter((item) => item.order_id === order.id),
      shipment: (shipments.data || []).find((shipment) => shipment.order_id === order.id) || null
    }));
    return sendJson(res, 200, { orders: result });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Your orders could not be loaded." });
  }
}
