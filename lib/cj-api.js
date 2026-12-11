const CJ_API_BASE = "https://developers.cjdropshipping.com/api2.0/v1";

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server environment variable: ${name}`);
  return value;
}

async function cjRequest(path, { method = "GET", body } = {}) {
  const token = required("CJ_ACCESS_TOKEN");
  const response = await fetch(`${CJ_API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "CJ-Access-Token": token
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || payload.success === false || payload.result === false) {
    const message = payload?.message || `CJ request failed with HTTP ${response.status}`;
    const error = new Error(message);
    error.requestId = payload?.requestId || null;
    error.statusCode = response.status;
    throw error;
  }
  return payload.data;
}

/**
 * Recalculate freight for the exact CJ variants and destination postal code.
 * The caller must choose a returned logisticName and show the final quote
 * before any order is submitted. Rates vary by stock origin and destination.
 */
async function calculateFreight({ items, countryCode = "CA", postalCode }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one product variant is required.");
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
      startCountryCode: "CN",
      endCountryCode: countryCode,
      zip: postalCode || undefined,
      products
    }
  });
}

/**
 * Create a CJ supplier order only after a signed payment webhook has been
 * verified server-side and an idempotent order record has been committed.
 *
 * This function is deliberately locked behind LIVE_FULFILLMENT_ENABLED.
 * CJ payType=2 deducts from the CJ account balance; it can spend real money.
 * CJ_SANDBOX defaults to true and must remain true throughout testing.
 */
async function createPaidOrder({ paymentVerified, orderNumber, shipping, items, logisticName }) {
  if (process.env.LIVE_FULFILLMENT_ENABLED !== "true") {
    throw new Error("Live fulfilment is disabled. No supplier order was created.");
  }
  if (process.env.CJ_SANDBOX !== "false") {
    throw new Error("CJ sandbox mode is on. Live supplier payment is blocked.");
  }
  if (paymentVerified !== true) {
    throw new Error("A server-verified successful customer payment is required.");
  }
  if (!orderNumber || !logisticName || !shipping || !Array.isArray(items) || !items.length) {
    throw new Error("Order number, selected logistics, recipient address and items are required.");
  }

  const requiredShipping = [
    "name", "address", "city", "province", "postalCode", "country", "countryCode"
  ];
  for (const field of requiredShipping) {
    if (!shipping[field]) throw new Error(`Missing shipping field: ${field}`);
  }

  const products = items.map((item) => {
    if (!item.vid || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Each order item needs a CJ variant ID and positive integer quantity.");
    }
    return {
      vid: item.vid,
      quantity: item.quantity,
      storeLineItemId: item.storeLineItemId || `${orderNumber}-${item.vid}`
    };
  });

  return cjRequest("/shopping/order/createOrderV2", {
    method: "POST",
    body: {
      orderNumber,
      shippingZip: shipping.postalCode,
      shippingCountryCode: shipping.countryCode,
      shippingCountry: shipping.country,
      shippingProvince: shipping.province,
      shippingCity: shipping.city,
      shippingCustomerName: shipping.name,
      shippingAddress: shipping.address,
      shippingAddress2: shipping.address2 || "",
      shippingPhone: shipping.phone || "",
      email: shipping.email || "",
      payType: 2,
      isSandbox: 0,
      logisticName,
      fromCountryCode: "CN",
      platform: "Api",
      orderFlow: 1,
      shopLogisticsType: 2,
      products
    }
  });
}

module.exports = { cjRequest, calculateFreight, createPaidOrder };
