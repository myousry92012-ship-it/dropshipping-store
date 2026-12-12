import test from "node:test";
import assert from "node:assert/strict";
import { checkOrderSafeguards } from "../api/_lib/order-guards.js";

const fresh = new Date().toISOString();
const baseControls = {
  emergency_stop: false,
  new_orders_enabled: true,
  parent_approval_confirmed: true,
  payments_enabled: true,
  max_supplier_order_cad: 100,
  minimum_margin_percent: 30,
  require_manual_review: false
};
const valid = {
  controls: baseControls,
  supplierTotalCad: 30,
  retailTotalCad: 60,
  stockVerified: true,
  stockCheckedAt: fresh,
  shippingCheckedAt: fresh
};

test("fails closed when controls are missing", () => {
  assert.equal(checkOrderSafeguards({ ...valid, controls: null }).decision, "REJECTED");
});

test("emergency stop blocks order approval", () => {
  const result = checkOrderSafeguards({ ...valid, controls: { ...baseControls, emergency_stop: true } });
  assert.equal(result.decision, "REJECTED");
  assert.match(result.reasons.join(" "), /Emergency stop/);
});

test("parent approval is required", () => {
  const result = checkOrderSafeguards({ ...valid, controls: { ...baseControls, parent_approval_confirmed: false } });
  assert.equal(result.decision, "REJECTED");
});

test("unverified stock requires review", () => {
  assert.equal(checkOrderSafeguards({ ...valid, stockVerified: false }).decision, "NEEDS_REVIEW");
});

test("stale stock data requires review", () => {
  const old = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
  assert.equal(checkOrderSafeguards({ ...valid, stockCheckedAt: old }).decision, "NEEDS_REVIEW");
});

test("manual review policy prevents automatic approval", () => {
  assert.equal(checkOrderSafeguards({ ...valid, controls: { ...baseControls, require_manual_review: true } }).decision, "NEEDS_REVIEW");
});

test("fresh, verified, within-limit order can pass only after all gates are enabled", () => {
  assert.equal(checkOrderSafeguards(valid).decision, "APPROVED");
});


test("malformed timestamps require review", () => {
  assert.equal(checkOrderSafeguards({ ...valid, stockCheckedAt: "not-a-date" }).decision, "NEEDS_REVIEW");
});

test("future shipping timestamps require review", () => {
  const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  assert.equal(checkOrderSafeguards({ ...valid, shippingCheckedAt: future }).decision, "NEEDS_REVIEW");
});
