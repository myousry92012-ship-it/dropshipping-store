const { runAutomationDemo } = require("../../lib/demo-workflow");

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");

  if (request.method !== "POST" && request.method !== "GET") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ ok: false, error: "Method not allowed." });
  }

  try {
    let body = request.method === "GET" ? { scenario: (request.query && request.query.scenario) || "success" } : request.body;
    if (typeof body === "string") body = JSON.parse(body);
    else if (Buffer.isBuffer(body)) body = JSON.parse(body.toString("utf8"));
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return response.status(400).json({ ok: false, error: "A JSON object is required." });
    }

    const result = runAutomationDemo({ scenario: body.scenario });
    return response.status(200).json(result);
  } catch (error) {
    const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    return response.status(status).json({
      ok: false,
      error: status === 500 ? "Demo workflow failed safely." : error.message
    });
  }
};
