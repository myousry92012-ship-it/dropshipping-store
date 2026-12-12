export function checkOrderSafeguards({ controls, supplierTotalCad, retailTotalCad, stockVerified, stockCheckedAt, shippingCheckedAt, now = Date.now() }) {
  const reasons = [];
  if (!controls) reasons.push("System controls unavailable.");
  if (!controls || controls.emergency_stop) reasons.push("Emergency stop is active.");
  if (!controls || !controls.new_orders_enabled) reasons.push("New orders are disabled.");
  if (!controls || !controls.parent_approval_confirmed) reasons.push("Parent/owner approval has not been confirmed.");
  if (!controls || !controls.payments_enabled) reasons.push("Payments are not enabled.");
  if (reasons.length) return { decision: "REJECTED", reasons };

  const maximum = Number(controls.max_supplier_order_cad || 0);
  if (!Number.isFinite(supplierTotalCad) || supplierTotalCad <= 0) {
    reasons.push("Supplier total is missing or invalid.");
  } else if (maximum <= 0 || supplierTotalCad > maximum) {
    reasons.push("Supplier total exceeds the configured per-order limit.");
  }

  if (!stockVerified || !stockCheckedAt) reasons.push("Stock is not verified.");
  if (!shippingCheckedAt) reasons.push("Shipping cost has not been checked.");
  const maxAge = 24 * 60 * 60 * 1000;
  if (stockCheckedAt && now - Date.parse(stockCheckedAt) > maxAge) reasons.push("Stock check is older than 24 hours.");
  if (shippingCheckedAt && now - Date.parse(shippingCheckedAt) > maxAge) reasons.push("Shipping quote is older than 24 hours.");

  const minimumMargin = Number(controls.minimum_margin_percent ?? 35);
  const margin = Number.isFinite(retailTotalCad) && retailTotalCad > 0 && Number.isFinite(supplierTotalCad)
    ? ((retailTotalCad - supplierTotalCad) / retailTotalCad) * 100
    : -Infinity;
  if (!Number.isFinite(margin) || margin < minimumMargin) {
    reasons.push("Calculated gross margin is below the configured minimum.");
  }

  if (reasons.length) return { decision: "NEEDS_REVIEW", reasons, marginPercent: Number.isFinite(margin) ? Number(margin.toFixed(2)) : null };
  if (controls.require_manual_review) {
    return { decision: "NEEDS_REVIEW", reasons: ["Manual review is required by store policy."], marginPercent: Number(margin.toFixed(2)) };
  }
  return { decision: "APPROVED", reasons: [], marginPercent: Number(margin.toFixed(2)) };
}
