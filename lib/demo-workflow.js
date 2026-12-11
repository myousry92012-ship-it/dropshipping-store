const crypto = require("node:crypto");

const DEMO_SECRET =
  process.env.PLAYFORM_DEMO_SIGNING_SECRET ||
  "PLAYFORM_DEMO_ONLY_STATIC_SECRET_DO_NOT_USE_FOR_REAL_PAYMENTS";

function signDemoEvent(rawBody) {
  return crypto.createHmac("sha256", DEMO_SECRET).update(rawBody).digest("hex");
}

function verifyDemoEvent(rawBody, signature) {
  if (typeof rawBody !== "string" || typeof signature !== "string") return false;
  const expected = Buffer.from(signDemoEvent(rawBody), "hex");
  let actual;
  try {
    actual = Buffer.from(signature, "hex");
  } catch (_error) {
    return false;
  }
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function runAutomationDemo({ scenario = "success" } = {}) {
  const allowed = new Set(["success", "duplicate", "invalid-signature", "supplier-failure"]);
  if (!allowed.has(scenario)) {
    const error = new Error("Unknown demo scenario.");
    error.statusCode = 400;
    throw error;
  }

  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const orderRef = "PF-DEMO-" + Date.now() + "-" + suffix;
  const paymentEventId = "evt_demo_" + suffix.toLowerCase();
  const cjOrderId = "CJ-SANDBOX-DEMO-" + suffix;
  const trace = [];

  const add = (id, title, status, detail) => {
    trace.push({ id, title, status, detail, at: new Date().toISOString() });
  };

  add("checkout", "Customer checkout started", "simulated",
    "A test customer selects one sample item. No card details are collected.");
  add("payment", "Payment provider reports success", "simulated",
    "A synthetic CAD 24.99 payment event is created for this demo order.");

  const paymentEvent = {
    id: paymentEventId,
    type: "checkout.session.completed",
    order: orderRef,
    amount_total: 2499,
    currency: "cad",
    payment_status: "paid"
  };
  const rawEvent = JSON.stringify(paymentEvent);
  const signature = signDemoEvent(rawEvent);
  const validSignature = scenario !== "invalid-signature" &&
    verifyDemoEvent(rawEvent, signature);

  if (!validSignature) {
    add("signature", "Verify payment webhook signature", "blocked",
      "Signature verification failed. The event is rejected and fulfilment is not started.");
    add("fulfilment", "Create supplier order", "skipped",
      "Skipped because payment was not verified.");
    return {
      ok: true, mode: "DEMO ONLY", scenario, orderRef, paymentEventId,
      completed: false, finalStatus: "payment_rejected", trace,
      safety: "Simulation only. No Stripe, CJ, bank, email or customer systems were contacted."
    };
  }

  add("signature", "Verify payment webhook signature", "success",
    "The synthetic event's HMAC signature matches. The demo proceeds only after verification.");

  const seenEventIds = new Set();
  const firstDelivery = !seenEventIds.has(paymentEvent.id);
  if (firstDelivery) seenEventIds.add(paymentEvent.id);
  add("dedupe", "Check webhook idempotency", "success",
    "First delivery accepted and recorded for this run. Duplicate events must not create a second supplier order.");

  let duplicateIgnored = false;
  if (scenario === "duplicate") {
    const replayAccepted = !seenEventIds.has(paymentEvent.id);
    if (!replayAccepted) {
      duplicateIgnored = true;
      add("duplicate", "Replay the same payment event", "success",
        "Duplicate event ID detected. It is ignored; no second CJ order or wallet payment is triggered.");
    }
  }

  add("stock", "Recheck exact supplier variant", "simulated",
    "Demo stock check: 12 units available. A real order must query the exact CJ variant again.");
  add("freight", "Calculate shipping to customer", "simulated",
    "Demo freight quote: CA$6.40. Real checkout must calculate freight using the customer's postal code and current origin warehouse.");
  add("cj-create", "Create supplier order", "simulated",
    "A simulated CJ order " + cjOrderId + " is created for " + orderRef + ". No CJ API request is sent.");
  add("cj-confirm", "Confirm supplier order", "simulated",
    "The demo moves the simulated supplier order to an unpaid/awaiting supplier-balance state.");

  if (scenario === "supplier-failure") {
    add("cj-pay", "Pay supplier from CJ wallet", "blocked",
      "Injected test failure: supplier balance payment is unavailable. The order is flagged for reconciliation; no automatic blind retry is allowed.");
    add("tracking", "Receive supplier tracking", "skipped",
      "Skipped because supplier payment did not complete.");
    add("email", "Notify customer", "skipped",
      "No dispatch notification is sent for an unpaid supplier order.");
    return {
      ok: true, mode: "DEMO ONLY", scenario, orderRef, paymentEventId, cjOrderId,
      completed: false, finalStatus: "supplier_payment_review", duplicateIgnored, trace,
      safety: "Simulation only. No real payment or supplier order was attempted."
    };
  }

  add("cj-pay", "Pay supplier from CJ wallet", "simulated",
    "The demo marks the supplier balance step as paid. This does not debit a CJ wallet.");
  add("tracking", "Receive tracking update", "simulated",
    "A sample tracking reference DEMO-" + suffix + " is attached to the order. It is not a real carrier tracking number.");
  add("email", "Send customer tracking notification", "simulated",
    "A preview notification is prepared for buyer@example.test. No email is sent.");
  add("complete", "Order workflow completed", "success",
    "The simulated order reaches the tracked/notified state. Every external action above was simulated.");

  return {
    ok: true, mode: "DEMO ONLY", scenario, orderRef, paymentEventId, cjOrderId,
    completed: true, finalStatus: "tracking_notification_prepared",
    duplicateIgnored, trace,
    safety: "Simulation only. No Stripe, CJ, bank, email, carrier or customer systems were contacted."
  };
}

module.exports = { runAutomationDemo, signDemoEvent, verifyDemoEvent };
