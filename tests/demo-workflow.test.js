const test = require("node:test");
const assert = require("node:assert/strict");
const { runAutomationDemo, signDemoEvent, verifyDemoEvent } = require("../lib/demo-workflow");

test("valid demo signature verifies and altered payload does not", () => {
  const payload = JSON.stringify({ id: "evt_test", paid: true });
  const signature = signDemoEvent(payload);
  assert.equal(verifyDemoEvent(payload, signature), true);
  assert.equal(verifyDemoEvent(payload + " ", signature), false);
  assert.equal(verifyDemoEvent(payload, "not-a-signature"), false);
});

test("successful run completes the full simulated order pipeline", () => {
  const result = runAutomationDemo({ scenario: "success" });
  assert.equal(result.ok, true);
  assert.equal(result.completed, true);
  assert.equal(result.finalStatus, "tracking_notification_prepared");
  assert.deepEqual(
    result.trace.map((step) => step.id),
    ["checkout", "payment", "signature", "dedupe", "stock", "freight",
      "cj-create", "cj-confirm", "cj-pay", "tracking", "email", "complete"]
  );
  assert.ok(result.trace.every((step) => step.status !== "blocked"));
  assert.match(result.safety, /Simulation only/);
});

test("duplicate payment webhook is ignored", () => {
  const result = runAutomationDemo({ scenario: "duplicate" });
  assert.equal(result.completed, true);
  assert.equal(result.duplicateIgnored, true);
  assert.ok(result.trace.some((step) => step.id === "duplicate" && step.status === "success"));
});

test("invalid payment signature blocks all fulfilment", () => {
  const result = runAutomationDemo({ scenario: "invalid-signature" });
  assert.equal(result.completed, false);
  assert.equal(result.finalStatus, "payment_rejected");
  assert.ok(result.trace.some((step) => step.id === "signature" && step.status === "blocked"));
  assert.equal(result.trace.some((step) => step.id === "fulfilment"), true);
});

test("supplier payment failure stops tracking and customer dispatch notice", () => {
  const result = runAutomationDemo({ scenario: "supplier-failure" });
  assert.equal(result.completed, false);
  assert.equal(result.finalStatus, "supplier_payment_review");
  assert.ok(result.trace.some((step) => step.id === "cj-pay" && step.status === "blocked"));
  assert.ok(result.trace.some((step) => step.id === "tracking" && step.status === "skipped"));
  assert.ok(result.trace.some((step) => step.id === "email" && step.status === "skipped"));
});

test("unknown scenario is rejected", () => {
  assert.throws(() => runAutomationDemo({ scenario: "live-order" }), /Unknown demo scenario/);
});
