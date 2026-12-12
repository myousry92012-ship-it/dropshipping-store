import { sendJson, requireMethod, readBody } from "./_lib/http.js";
import { getServiceClient, requireUser } from "./_lib/supabase.js";

const SUPPORT_KEYWORDS = [
  { category: "refund_request", words: ["refund", "money back"] },
  { category: "return_request", words: ["return", "send it back"] },
  { category: "damaged_item", words: ["damaged", "broken", "arrived cracked"] },
  { category: "wrong_item", words: ["wrong item", "not what i ordered"] },
  { category: "shipping", words: ["tracking", "late", "delivery", "where is my order"] }
];

function findTicketCategory(message) {
  const normalized = message.toLowerCase();
  for (const item of SUPPORT_KEYWORDS) {
    if (item.words.some(word => normalized.includes(word))) return item.category;
  }
  return null;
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

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["POST"])) return;
  try {
    const user = await requireUser(req);
    const body = readBody(req);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 800) {
      return sendJson(res, 400, { error: "Enter a message between 1 and 800 characters." });
    }
    if (!process.env.OPENAI_API_KEY) {
      return sendJson(res, 503, { error: "The support assistant is not configured yet. Please use the contact page." });
    }

    const service = getServiceClient();
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const rate = await service.from("chat_messages").select("id", { count: "exact", head: true })
      .eq("customer_id", user.id).gte("created_at", since);
    if (rate.error) throw rate.error;
    if ((rate.count || 0) >= 20) {
      return sendJson(res, 429, { error: "You've reached the hourly chat limit. Please contact support." });
    }

    const { data: orders, error: orderError } = await service.from("orders")
      .select("order_number,status,currency,grand_total,created_at")
      .eq("customer_id", user.id).order("created_at", { ascending: false }).limit(5);
    if (orderError) throw orderError;

    const ticketCategory = findTicketCategory(message);
    let ticketId = null;
    if (ticketCategory) {
      const { data: ticket, error: ticketError } = await service.from("support_tickets").insert({
        customer_id: user.id,
        category: ticketCategory,
        subject: "Customer support request: " + ticketCategory.replaceAll("_", " "),
        message: message.slice(0, 1500),
        status: "needs_review"
      }).select("id").single();
      if (!ticketError) ticketId = ticket?.id || null;
    }

    const { error: messageLogError } = await service.from("chat_messages").insert({
      customer_id: user.id, sender_role: "customer", body: message, ticket_id: ticketId
    });
    if (messageLogError) throw messageLogError;

    const instructions = [
      "You are PLAYFORM customer support.",
      "Use only the verified order context included below. Never invent stock, order status, tracking events, shipping dates, policies, refunds, or completed actions.",
      "You may explain a status but cannot change orders, cancel orders, issue refunds, change addresses, take payment, or submit supplier orders.",
      "Refund, return, damaged-item, wrong-item and other fulfilment requests require human review. Tell the customer a support request was opened only if ticketOpened is true.",
      "Do not expose internal supplier cost, admin notes, other customers, secrets, or account data.",
      "If no matching order appears, ask the customer to provide their order number through the secure signed-in support channel. Never ask for card numbers or passwords.",
      "Be concise, helpful and transparent. Do not guarantee arrival dates."
    ].join(" ");

    const aiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + process.env.OPENAI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions,
        input: JSON.stringify({
          customerMessage: message,
          ownRecentOrders: orders || [],
          ticketOpened: Boolean(ticketId)
        }),
        max_output_tokens: 350
      })
    });

    if (!aiResponse.ok) {
      const responseText = await aiResponse.text();
      console.error("OpenAI request failed:", aiResponse.status, responseText.slice(0, 300));
      return sendJson(res, 502, { error: "The support assistant is temporarily unavailable. Your message was not treated as a completed action." });
    }

    const payload = await aiResponse.json();
    const reply = extractResponseText(payload) || "I couldn't prepare a reply just now. A support team member will need to review your message.";
    await service.from("chat_messages").insert({
      customer_id: user.id, sender_role: "assistant", body: reply, ticket_id: ticketId
    });

    return sendJson(res, 200, { reply, ticketOpened: Boolean(ticketId) });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Support request failed." });
  }
}
