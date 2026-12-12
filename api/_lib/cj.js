const CJ_BASE = "https://developers.cjdropshipping.com/api2.0/v1";
let tokenCache = null;
let refreshInFlight = null;

function safeMessage(payload) {
  const message = typeof payload?.message === "string" ? payload.message : "CJ API request failed.";
  return message.slice(0, 240);
}

async function readJson(response) {
  const text = await response.text();
  try { return JSON.parse(text); }
  catch { throw new Error("CJ returned an unreadable response (HTTP " + response.status + ")."); }
}

async function getToken(force = false) {
  const now = Date.now();
  if (!force && tokenCache?.accessToken && tokenCache.expiresAt > now + 10 * 60 * 1000) {
    return tokenCache.accessToken;
  }
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const apiKey = process.env.CJ_API_KEY;
    if (!apiKey) {
      const error = new Error("CJ API is not configured. A parent/owner must add CJ_API_KEY to Vercel Preview environment variables.");
      error.status = 503;
      throw error;
    }

    if (tokenCache?.refreshToken && tokenCache.refreshExpiresAt > now + 60 * 60 * 1000) {
      const refreshed = await fetch(CJ_BASE + "/authentication/refreshAccessToken", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: tokenCache.refreshToken })
      });
      const payload = await readJson(refreshed);
      if (refreshed.ok && payload?.result === true && payload?.data?.accessToken) {
        tokenCache = {
          accessToken: payload.data.accessToken,
          refreshToken: payload.data.refreshToken || tokenCache.refreshToken,
          expiresAt: Date.parse(payload.data.accessTokenExpiryDate) || now + 170 * 24 * 60 * 60 * 1000,
          refreshExpiresAt: Date.parse(payload.data.refreshTokenExpiryDate) || tokenCache.refreshExpiresAt
        };
        return tokenCache.accessToken;
      }
      tokenCache = null;
    }

    const response = await fetch(CJ_BASE + "/authentication/getAccessToken", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey })
    });
    const payload = await readJson(response);
    if (!response.ok || payload?.result !== true || !payload?.data?.accessToken) {
      const error = new Error("CJ authentication failed: " + safeMessage(payload));
      error.status = 502;
      throw error;
    }
    tokenCache = {
      accessToken: payload.data.accessToken,
      refreshToken: payload.data.refreshToken || null,
      expiresAt: Date.parse(payload.data.accessTokenExpiryDate) || now + 170 * 24 * 60 * 60 * 1000,
      refreshExpiresAt: Date.parse(payload.data.refreshTokenExpiryDate) || now + 170 * 24 * 60 * 60 * 1000
    };
    return tokenCache.accessToken;
  })();

  try { return await refreshInFlight; }
  finally { refreshInFlight = null; }
}

export async function cjGet(path, params = {}) {
  const url = new URL(CJ_BASE + path);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).length) url.searchParams.set(key, String(value));
  }

  let accessToken = await getToken();
  let response = await fetch(url, { headers: { "CJ-Access-Token": accessToken } });
  let payload = await readJson(response);

  if (response.status === 401 || payload?.code === 1600001 || payload?.code === 1600003) {
    tokenCache = null;
    accessToken = await getToken(true);
    response = await fetch(url, { headers: { "CJ-Access-Token": accessToken } });
    payload = await readJson(response);
  }

  if (!response.ok || payload?.result === false || (payload?.code !== undefined && ![0, 200].includes(Number(payload.code)))) {
    const error = new Error("CJ request failed: " + safeMessage(payload));
    error.status = 502;
    throw error;
  }
  return payload?.data ?? null;
}

export function summarizeCjProducts(data) {
  const rows = Array.isArray(data) ? data : (data?.content || data?.list || data?.products || []);
  return rows.slice(0, 30).map((item) => ({
    pid: String(item.pid || item.id || ""),
    name: String(item.productNameEn || item.nameEn || item.productName || "CJ product").slice(0, 180),
    sku: String(item.productSku || item.sku || ""),
    image: String(item.productImage || item.bigImage || item.image || ""),
    supplierCostUsd: Number(item.sellPrice ?? item.sellprice ?? item.nowPrice ?? 0) || null,
    category: String(item.categoryName || ""),
    verifiedWarehouse: Number(item.verifiedWarehouse ?? 0) || 0,
    isFreeShipping: Boolean(item.isFreeShipping ?? item.addMarkStatus === 1),
    listedCount: Number(item.listedNum ?? item.listedNum ?? 0) || 0
  }));
}
