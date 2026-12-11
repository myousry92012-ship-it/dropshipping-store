const crypto = require("node:crypto");

function verifyCjWebhookSignature(rawBody, signature, openId) {
  if (!rawBody || !signature || !openId) return false;
  const expected = crypto
    .createHmac("sha256", openId)
    .update(Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody))
    .digest("base64");

  const actualBuffer = Buffer.from(String(signature));
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

function parseVerifiedCjWebhook(rawBody, signature, openId) {
  if (!verifyCjWebhookSignature(rawBody, signature, openId)) {
    throw new Error("Invalid CJ webhook signature.");
  }
  const payload = JSON.parse(Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : rawBody);
  if (!payload.messageId || !payload.type || !payload.params) {
    throw new Error("CJ webhook payload is missing required fields.");
  }
  return payload;
}

module.exports = { verifyCjWebhookSignature, parseVerifiedCjWebhook };
