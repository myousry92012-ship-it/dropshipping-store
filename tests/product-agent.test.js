import test from "node:test";
import assert from "node:assert/strict";
import { keywordForMinute, normalizeSupplierCandidate, parseProductAgentSelection } from "../api/_lib/product-agent.js";

test("product search keywords rotate and wrap", () => {
  assert.equal(keywordForMinute(0), "gaming desk accessories");
  assert.equal(keywordForMinute(8), "gaming desk accessories");
  assert.equal(keywordForMinute(-1), "gaming desk accessories");
});

test("candidate filter requires supplier identity, SKU, safe HTTPS image, price and stock", () => {
  const valid = {
    pid: "cj-123", sku: "SKU-123", name: "Adjustable headphone desk stand",
    image: "https://example.com/item.jpg", supplierCostUsd: 4.25,
    verifiedInventory: 15, category: "Desk accessories"
  };
  assert.equal(normalizeSupplierCandidate(valid).pid, "cj-123");
  assert.equal(normalizeSupplierCandidate({ ...valid, image: "http://example.com/item.jpg" }), null);
  assert.equal(normalizeSupplierCandidate({ ...valid, sku: "" }), null);
  assert.equal(normalizeSupplierCandidate({ ...valid, verifiedInventory: 0 }), null);
  assert.equal(normalizeSupplierCandidate({ ...valid, name: "USB wall charger" }), null);
});

test("AI selection parser clamps scores and ignores malformed entries", () => {
  const parsed = parseProductAgentSelection(JSON.stringify({
    products: [
      { pid: "cj-123", score: 120, rationale: "Relevant desk accessory" },
      { pid: "cj-456", score: -5 },
      { score: 99 }
    ]
  }));
  assert.deepEqual(parsed, [
    { pid: "cj-123", score: 100, rationale: "Relevant desk accessory" },
    { pid: "cj-456", score: 0, rationale: "" }
  ]);
});

test("AI selection parser rejects invalid shape", () => {
  assert.throws(() => parseProductAgentSelection("{}"), /invalid selection/i);
});
