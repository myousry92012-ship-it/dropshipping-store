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
  // The current API may require a separate platform token for specific accounts.
  if (process.env.CJ_PLATFORM_TOKEN) {
    headers.platformToken = process.env.CJ_PLATFORM_TOKEN;
  }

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

/**
 * Recalculate freight for exact CJ variants and the delivery postal code.
 * Use the returned logisticName in createOrderV2; do not guess route names.
 */
async function calculateFreight({ items, countryCode = "CA", postalCode }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one CJ variant is required.");
  }
  const products = items.map((item) => {
    if (!item.vid || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Each freight item needs a CJ variant ID and positive quantity.");
    }
    return { vid: item.vid, quantity: item.quantity };
  });

  return cjRequest("/logistic/freightCalculate", {
    method: "POST",
    body: {
      startCountryCode: "CN",
      endCountryCode: countryCode,
      zip: postalCode || undefined,
      products
    }
  });
}

function buildOrderPayload({ orderNumber, shipping, items, logisticName, isSandbox, payType }) {
  if (!orderNumber || !logisticName || !shipping || !Array.isArray(items) || items.length === 0) {
    throw new Error("Order number, destination address, logisticName and items are required.");
  }

  const requiredShipping = [
    "name", "address", "city", "province", "postalCode", "country", "countryCode"
  ];
  for (const field of requiredShipping) {
    if (!shipping[field]) throw new Error(`Missing shipping field: ${field}`);
  }

  const products = items.map((item, index) => {
    if (!item.vid || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Each order item needs a CJ variant ID and positive integer quantity.");
    }
    return {
      vid: item.vid,
      quantity: item.quantity,
      storeLineItemId: item.storeLineItemId || `${orderNumber}-${index + 1}`
    };
  });

  return {
    orderNumber,
    shippingZip: shipping.postalCode,
    shippingCountryCode: shipping.countryCode,
    shippingCountry: shipping.country,
    shippingProvince: shipping.province,
    shippingCity: shipping.city,
    shippingCounty: shipping.county || "",
    shippingCustomerName: shipping.name,
    shippingAddress: shipping.address,
    shippingAddress2: shipping.address2 || "",
    shippingPhone: shipping.phone || "",
    email: shipping.email || "",
    houseNumber: shipping.houseNumber || "",
    payType,
    isSandbox,
    logisticName,
    fromCountryCode: "CN",
    platform: "Api",
    shopLogisticsType: 2,
    orderFlow: 1,
    products
  };
}

/**
 * Create a real supplier order paid from CJ balance.
 * This can spend real money. Call ONLY from a server handler after:
 * - a signed payment-provider webhook was verified;
 * - the paid store order was stored with a unique payment/event ID;
 * - the exact final freight quote and logistics name were confirmed;
 * - the database has locked/deduplicated this store order;
 * - an adult account owner has approved live activation and the CJ wallet float.
 */
async function createPaidOrder({ paymentVerified, idempotencyConfirmed, orderNumber, shipping, items, logisticName }) {
  if (process.env.LIVE_FULFILLMENT_ENABLED !== "true") {
    throw new Error("Live fulfilment is disabled. No supplier order was created.");
  }
  if (process.env.CJ_SANDBOX !== "false") {
    throw new Error("CJ sandbox mode is on. Live supplier payment is blocked.");
  }
  if (paymentVerified !== true || idempotencyConfirmed !== true) {
    throw new Error("A verified payment and database idempotency lock are required.");
  }

  const payload = buildOrderPayload({
    orderNumber, shipping, items, logisticName, isSandbox: 0, payType: 2
  });
  return cjRequest("/shopping/order/createOrderV2", { method: "POST", body: payload });
}

/**
 * Create a simulated CJ sandbox order for technical testing only.
 * Sandbox orders do not generate real supplier charges, logistics or delivery.
 */
async function createSandboxOrder({ orderNumber, shipping, items, logisticName }) {
  if (process.env.CJ_SANDBOX !== "true") {
    throw new Error("CJ_SANDBOX must be true to create a sandbox order.");
  }
  const payload = buildOrderPayload({
    orderNumber, shipping, items, logisticName, isSandbox: 1, payType: 2
  });
  return cjRequest("/shopping/order/createOrderV2", { method: "POST", body: payload });
}

module.exports = { cjRequest, calculateFreight, createPaidOrder, createSandboxOrder };
