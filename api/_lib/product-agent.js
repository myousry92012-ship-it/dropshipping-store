export const PRODUCT_SEARCH_TERMS = [
  "gaming desk accessories",
  "desk cable management",
  "controller desk stand",
  "headphone desk holder",
  "gaming mouse cable holder",
  "desk organization accessories",
  "monitor desk accessories",
  "gaming setup accessories"
];

const BLOCKED_TERMS = /\b(weapon|knife|blade|medical|medicine|supplement|drug|cosmetic|skin care|food|drink|baby|infant|toy|charger|power bank|battery|laser|magnet therapy|firearm|vape|tobacco)\b/i;

export function keywordForMinute(index) {
  const safeIndex = Number.isInteger(index) && index >= 0 ? index : 0;
  return PRODUCT_SEARCH_TERMS[safeIndex % PRODUCT_SEARCH_TERMS.length];
}

export function normalizeSupplierCandidate(item) {
  const pid = String(item?.pid || "").trim();
  const sku = String(item?.sku || "").trim();
  const title = String(item?.name || "").trim().slice(0, 180);
  const image = String(item?.image || "").trim();
  const cost = Number(item?.supplierCostUsd);
  const inventory = Number(item?.verifiedInventory || 0);
  const category = String(item?.category || "").trim().slice(0, 80);

  if (!pid || !sku || title.length < 4) return null;
  if (!/^https:\/\/[^\s]+$/i.test(image)) return null;
  if (!Number.isFinite(cost) || cost <= 0 || cost > 150) return null;
  if (!Number.isFinite(inventory) || inventory < 3) return null;
  if (BLOCKED_TERMS.test(title) || BLOCKED_TERMS.test(category)) return null;

  return {
    pid, sku, title, image, supplierCostUsd: Number(cost.toFixed(2)),
    verifiedInventory: Math.floor(inventory), category
  };
}

export function parseProductAgentSelection(text) {
  const parsed = JSON.parse(String(text || ""));
  if (!parsed || !Array.isArray(parsed.products)) {
    throw new Error("Product agent returned an invalid selection.");
  }
  return parsed.products
    .filter((item) => item && typeof item.pid === "string")
    .map((item) => ({
      pid: item.pid.slice(0, 100),
      score: Math.max(0, Math.min(100, Number(item.score) || 0)),
      rationale: String(item.rationale || "").slice(0, 500)
    }));
}
