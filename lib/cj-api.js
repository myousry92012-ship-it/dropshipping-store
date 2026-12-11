const CJ_API_BASE = "https://developers.cjdropshipping.com/api2.0/v1";

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

async function cjRequest(path, { method = "GET", body } = {}) {
  const headers = {
    "Content-Type": "application/json",
    "CJ-Access-Token": required("CJ_ACCESS_TOKEN")
  };

  const response = await fetch(`${CJ_API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || payload.result === false || payload.success === false) {
    const error = new Error(payload?.message || `CJ request failed (HTTP ${response.status})`);
    error.requestId = payload?.requestId || null;
    error.statusCode = response.status;
    throw error;
  }
  return payload.data;
}

function requireLiveMode() {
  if (process.env.LIVE_FULFILLMENT_ENABLED !== "true") {
    throw new Error("Live fulfilment is disabled. No supplier order/payment was made.");
  }
  if (process.env.CJ_SANDBOX !== "false") {
    throw new Error("CJ sandbox mode is on. Live supplier payment is blocked.");
  }
}

function buildDropshipOrderPayload({ orderNumber, shipping, items, logisticName, startCountryCode, isSandbox }) {
  if (!orderNumber || orderNumber.length > 50 || !logisticName || !startCountryCode || !shipping ||
      !Array.isArray(items) || items.length === 0) {
    throw new Error("A unique order number, selected logistics, shipping address and items are required.");
  }

  const requiredShipping = [
    "name", "address", "city", "province", "postalCode", "country", "countryCode", "phone"
  ];
  for (const field of requiredShipping) {
    if (!shipping[field]) throw new Error(`Missing shipping field: ${field}`);
  }

  const products = items.map((item) => {
    if (!item.vid || !Number.isInteger(item.quantity) || item.quantity < 1 || !item.shippingName) {
      throw new Error("Each order line needs a CJ variant ID, product shipping name and positive integer quantity.");
    }
    return {
      vid: item.vid,
      quantity: item.quantity,
      shippingName: item.shippingName
    };
  });

  return {
    orderNumber,
    shippingZip: shipping.postalCode,
    shippingCountryCode: shipping.countryCode,
    shippingCountry: shipping.country,
    shippingProvince: shipping.province,
    shippingCity: shipping.city,
    shippingAddress: shipping.address,
    shippingAddress2: shipping.address2 || "",
    shippingCustomerName: shipping.name,
    shippingPhone: shipping.phone,
    remark: "PLAYFORM order",
    fromCountryCode: startCountryCode,
    logisticName,
    houseNumber: shipping.houseNumber || "",
    isSandbox,
    products
  };
}

/**
 * Estimate current dropshipping freight for exact CJ variant IDs.
 * Freight is a quote, not a purchase or order. Recalculate at checkout using
 * the customer's real postal code and choose an exact logisticName returned.
 */
async function calculateFreight({ items, startCountryCode, countryCode = "CA", postalCode, houseNumber }) {
  if (!startCountryCode) throw new Error("Select the ship-from country from current CJ inventory before quoting freight.");
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one CJ variant is required.");
  }
  const products = items.map((item) => {
    if (!item.vid || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Each freight item needs a CJ variant ID and positive integer quantity.");
    }
    return { vid: item.vid, quantity: item.quantity };
  });

  return cjRequest("/logistic/freightCalculate", {
    method: "POST",
    body: {
      startCountryCode,
      endCountryCode: countryCode,
      zip: postalCode || undefined,
      houseNumber: houseNumber || undefined,
      products
    }
  });
}

/**
 * Create and confirm one standard CJ dropshipping order after the payment
 * provider has sent a verified paid event. This does not pay the CJ wallet yet.
 *
 * The caller must persist the returned orderId before calling
 * payDropshipOrderFromBalance. Database uniqueness/locks must prevent retrying
 * this creation after an uncertain network result.
 */
async function createConfirmedDropshipOrder({
  paymentVerified,
  idempotencyConfirmed,
  orderNumber,
  shipping,
  items,
  logisticName,
  startCountryCode
}) {
  requireLiveMode();
  if (paymentVerified !== true || idempotencyConfirmed !== true) {
    throw new Error("A signed, server-verified customer payment and database idempotency lock are required.");
  }

  const payload = buildDropshipOrderPayload({
    orderNumber, shipping, items, logisticName, startCountryCode, isSandbox: 0
  });

  const created = await cjRequest("/shopping/order/createOrder", {
    method: "POST",
    body: payload
  });

  const orderId = typeof created === "string"
    ? created
    : created?.orderId || created?.id;
  if (!orderId) {
    const error = new Error("CJ create-order response did not include an order ID. Stop and reconcile before retrying.");
    error.uncertain = true;
    throw error;
  }

  // CREATED -> UNPAID. This only confirms the order; CJ balance is not yet paid.
  await cjRequest("/shopping/order/confirmOrder", {
    method: "PATCH",
    body: { orderId: String(orderId) }
  });

  return { orderId: String(orderId), created };
}

/**
 * Pay a previously created standard dropshipping order from the CJ wallet.
 * Must be called exactly once per stored CJ order after payment and order
 * state have been reconciled. Do not automatically retry an ambiguous result.
 */
async function payDropshipOrderFromBalance({
  paymentVerified,
  idempotencyConfirmed,
  cjOrderId
}) {
  requireLiveMode();
  if (paymentVerified !== true || idempotencyConfirmed !== true || !cjOrderId) {
    throw new Error("Verified customer payment, a one-time database payment lock and a CJ order ID are required.");
  }
  return cjRequest("/shopping/pay/payBalanceV2", {
    method: "POST",
    body: { shipmentOrderId: String(cjOrderId) }
  });
}

/**
 * Create a CJ sandbox dropshipping order only. It uses simulated payment and
 * never generates real charges, labels, logistics or supplier fulfillment.
 */
async function createSandboxOrder({ orderNumber, shipping, items, logisticName, startCountryCode }) {
  if (process.env.CJ_SANDBOX !== "true") {
    throw new Error("CJ_SANDBOX must be true to create a sandbox order.");
  }
  const payload = buildDropshipOrderPayload({
    orderNumber, shipping, items, logisticName, startCountryCode, isSandbox: 1
  });
  return cjRequest("/shopping/order/createOrder", {
    method: "POST",
    body: payload
  });
}

async function confirmSandboxOrder({ cjOrderId }) {
  if (process.env.CJ_SANDBOX !== "true" || !cjOrderId) {
    throw new Error("Sandbox mode and a sandbox CJ order ID are required.");
  }
  return cjRequest("/shopping/order/confirmOrder", {
    method: "PATCH",
    body: { orderId: String(cjOrderId) }
  });
}

async function simulateSandboxPay({ cjOrderId }) {
  if (process.env.CJ_SANDBOX !== "true" || !cjOrderId) {
    throw new Error("Sandbox mode and a sandbox CJ order ID are required.");
  }
  return cjRequest("/shopping/sandbox/simulatePay", {
    method: "POST",
    body: { orderId: String(cjOrderId) }
  });
}

async function updateSandboxTracking({ cjOrderId, trackNumber }) {
  if (process.env.CJ_SANDBOX !== "true" || !cjOrderId || !trackNumber) {
    throw new Error("Sandbox mode, CJ order ID and test tracking number are required.");
  }
  return cjRequest("/shopping/sandbox/updateTrackNumber", {
    method: "POST",
    body: { orderId: String(cjOrderId), trackNumber: String(trackNumber) }
  });
}

module.exports = {
  cjRequest,
  calculateFreight,
  createConfirmedDropshipOrder,
  payDropshipOrderFromBalance,
  createSandboxOrder,
  confirmSandboxOrder,
  simulateSandboxPay,
  updateSandboxTracking
};
