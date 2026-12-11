module.exports = async function handler(_request, response) {
  response.setHeader("Cache-Control", "no-store");
  const hasCJ = Boolean(process.env.CJ_ACCESS_TOKEN);
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
  const hasDatabase = Boolean(process.env.DATABASE_URL);
  const liveRequested = process.env.LIVE_FULFILLMENT_ENABLED === "true";
  const sandbox = process.env.CJ_SANDBOX !== "false";

  response.status(200).json({
    ok: true,
    storeMode: "prelaunch",
    automationDemoEnabled: true,
    checkoutEnabled: false,
    connections: {
      cjCredentialsConfigured: hasCJ,
      paymentCredentialsConfigured: hasStripe,
      databaseConfigured: hasDatabase
    },
    liveFulfillmentEnabled: liveRequested && hasCJ && hasStripe && hasDatabase && !sandbox
  });
};
