import { sendJson, requireMethod, readBody } from "./_lib/http.js";
import { getAuthClient, getServiceClient, requireUser } from "./_lib/supabase.js";

const SUPPORT_KEYWORDS = [
  { category: "refund_request", words: ["refund", "money back"] },
  { category: "return_request", words: ["return", "send it back"] },
  { category: "damaged_item", words: ["damaged", "broken", "arrived cracked"] },
  { category: "wrong_item", words: ["wrong item", "not what i ordered"] },
  { category: "shipping", words: ["tracking", "late", "delivery", "where is my order"] }
];
const storefrontRate = new Map();

function findTicketCategory(message) {
  const normalized = message.toLowerCase();
  for (const item of SUPPORT_KEYWORDS) {
    if (item.words.some((word) => normalized.includes(word))) return item.category;
  }
  return "general";
}
function extractResponseText(payload) {
  const pieces = [];
  for (const item of payload.output || []) {
    for (const part of item.content || []) {
      if (part.type === "output_text" && part.text) pieces.push(part.text);
    }
  }
  return pieces.join("\n").trim();
}
function isFresh(value) {
  const time = Date.parse(value || "");
  return Number.isFinite(time) && time <= Date.now() && Date.now() - time <= 24 * 60 * 60 * 1000;
}
function storefrontAllowed(req) {
  const address = String(req.headers?.["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  const recent = (storefrontRate.get(address) || []).filter((time) => now - time < 60 * 60 * 1000);
  if (recent.length >= 20) return false;
  recent.push(now);
  storefrontRate.set(address, recent);
  if (storefrontRate.size > 3000) {
    for (const [key, entries] of storefrontRate) {
      if (!entries.length || now - entries[entries.length - 1] > 60 * 60 * 1000) storefrontRate.delete(key);
    }
  }
  return true;
}
function rankProducts(products, message) {
  const terms = message.toLowerCase().split(/[^a-z0-9]+/).filter((term) => term.length > 2);
  return products.map((product) => {
    const content = [product.title, product.category, product.description].join(" ").toLowerCase();
    return { product, score: terms.reduce((score, term) => score + (content.includes(term) ? 1 : 0), 0) };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 4)
    .map(({ product }) => ({ id: String(product.id), title: String(product.title), category: String(product.category || "PLAYFORM") }));
}
async function handleStorefrontAssistant(req, res) {
  const body = readBody(req) || {};
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
  if (!message) return sendJson(res, 400, { error: "Type a question or describe what you are looking for." });
  if (!storefrontAllowed(req)) return sendJson(res, 429, { error: "That is a lot of messages for one hour. Please try again later." });

  const db = getAuthClient();
  const { data, error } = await db.from("products")
    .select("id,title,description,category,image_url,retail_price_cad,stock_checked_at,shipping_checked_at")
    .eq("status", "active").not("parent_approved_at", "is", null).eq("stock_verified", true)
    .not("shipping_checked_at", "is", null).not("stock_checked_at", "is", null)
    .order("created_at", { ascending: false }).limit(60);
  if (error) throw error;
  const products = (data || []).filter((product) => Number(product.retail_price_cad) > 0 &&
    isFresh(product.stock_checked_at) && isFresh(product.shipping_checked_at));
  const suggestions = rankProducts(products, message);
  if (!products.length) return sendJson(res, 200, {
    reply: "I can help you search PLAYFORM, but the verified catalogue is still being prepared. There are 100 categories to explore; we only show products after supplier, stock and delivery checks are complete. Try browsing the categories while the first products are reviewed.",
    suggestions: [], aiEnabled: false
  });

  let reply = suggestions.length
    ? "I found a few verified catalogue matches below. Open a product to check the details, or tell me the features, device or budget you have in mind so I can narrow it down."
    : "I could not find a close match in the verified catalogue yet. Tell me the features or category you have in mind, or try a shorter search.";
  let aiEnabled = false;
  if (process.env.OPENAI_API_KEY) {
    try {
      const catalogue = products.map((product) => ({
        id: String(product.id), title: String(product.title), category: String(product.category || ""),
        description: String(product.description || ""), priceCad: Number(product.retail_price_cad)
      }));
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Authorization": "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
          instructions: [
            "You are the PLAYFORM shopping assistant.",
            "Use only the verified catalogue supplied in the input. Never invent products, prices, ratings, stock, shipping, certifications, warranties, discounts or policies.",
            "If no product fits, say so and ask one useful follow-up about features, compatibility or budget.",
            "You cannot place orders, take payments, change orders or issue refunds. Never request passwords, card numbers or sensitive information.",
            "Keep replies friendly, concise and useful. Prices are CAD."
          ].join(" "),
          input: JSON.stringify({ customerMessage: message, verifiedCatalogue: catalogue }),
          max_output_tokens: 350
        })
      });
      if (response.ok) {
        const output = extractResponseText(await response.json());
        if (output) { reply = output; aiEnabled = true; }
      } else console.error("PLAYFORM storefront assistant HTTP", response.status);
    } catch (error) { console.error("PLAYFORM storefront assistant error:", error.message); }
  }
  return sendJson(res, 200, { reply, suggestions, aiEnabled });
}
async function makeSafeReply({ message, orders, ticketOpened }) {
  if (!process.env.OPENAI_API_KEY) {
    return { reply: "Thanks — your message has been saved for the PLAYFORM support team to review. The AI assistant is not enabled yet, and no order, refund or payment has been changed.", aiEnabled: false };
  }
  const instructions = [
    "You are PLAYFORM customer support.",
    "Use only the verified order context included below. Never invent stock, order status, tracking events, shipping dates, policies, refunds, or completed actions.",
    "You may explain a status but cannot change orders, cancel orders, issue refunds, change addresses, take payment, or submit supplier orders.",
    "Refund, return, damaged-item, wrong-item and other fulfilment requests require human review. Say a support request was opened only if ticketOpened is true.",
    "Do not expose supplier costs, admin notes, other customers, secrets, or account data.",
    "If no matching order appears, ask the customer to use their signed-in order page. Never ask for card numbers or passwords.",
    "Be concise, helpful and transparent. Do not guarantee arrival dates."
  ].join(" ");
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST", headers: { "Authorization": "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4.1-mini", instructions,
      input: JSON.stringify({ customerMessage: message, ownRecentOrders: orders || [], ticketOpened }), max_output_tokens: 350 })
  });
  if (!response.ok) {
    const details = await response.text();
    console.error("PLAYFORM support AI error:", response.status, details.slice(0, 250));
    return { reply: "Your message has been saved for the support team. The automated assistant is temporarily unavailable, and no order or payment has been changed.", aiEnabled: false };
  }
  const payload = await response.json();
  return { reply: extractResponseText(payload) || "Your message has been saved for the support team to review.", aiEnabled: true };
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET", "POST"])) return;
  if (req.method === "POST" && req.query?.mode === "storefront") {
    try { return await handleStorefrontAssistant(req, res); }
    catch (error) {
      console.error("PLAYFORM public assistant unavailable:", error.message);
      return sendJson(res, error.status || 503, { error: "The product assistant is temporarily unavailable. Please use the shop search." });
    }
  }
  try {
    const user = await requireUser(req);
    const service = getServiceClient();
    if (req.method === "GET") {
      const { data, error } = await service.from("chat_messages")
        .select("id,sender_role,body,ticket_id,created_at").eq("customer_id", user.id)
        .order("created_at", { ascending: true }).limit(60);
      if (error) throw error;
      return sendJson(res, 200, { messages: data || [] });
    }
    const body = readBody(req) || {};
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 800) return sendJson(res, 400, { error: "Enter a message between 1 and 800 characters." });
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const rate = await service.from("chat_messages").select("id", { count: "exact", head: true })
      .eq("customer_id", user.id).gte("created_at", since);
    if (rate.error) throw rate.error;
    if ((rate.count || 0) >= 20) return sendJson(res, 429, { error: "You've reached the hourly support-message limit. Please try again later." });
    const { data: orders, error: orderError } = await service.from("orders")
      .select("order_number,status,currency,grand_total,created_at").eq("customer_id", user.id)
      .order("created_at", { ascending: false }).limit(5);
    if (orderError) throw orderError;
    const category = findTicketCategory(message);
    const { data: ticket, error: ticketError } = await service.from("support_tickets").insert({
      customer_id: user.id, category, subject: "Customer support: " + category.replaceAll("_", " "),
      message: message.slice(0, 1500), status: "needs_review"
    }).select("id").single();
    if (ticketError) throw ticketError;
    const { error: customerMessageError } = await service.from("chat_messages").insert({
      customer_id: user.id, sender_role: "customer", body: message, ticket_id: ticket.id
    });
    if (customerMessageError) throw customerMessageError;
    const generated = await makeSafeReply({ message, orders: orders || [], ticketOpened: true });
    const { error: replyError } = await service.from("chat_messages").insert({
      customer_id: user.id, sender_role: "assistant", body: generated.reply, ticket_id: ticket.id
    });
    if (replyError) throw replyError;
    return sendJson(res, 200, { reply: generated.reply, ticketOpened: true, aiEnabled: generated.aiEnabled });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Support request failed." });
  }
}
