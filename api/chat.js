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

async function makeSafeReply({ message, orders, ticketOpened }) {
  if (!process.env.OPENAI_API_KEY) {
    return {
      reply: "Thanks — your message has been saved for the PLAYFORM support team to review. The AI assistant is not enabled yet, and no order, refund or payment has been changed.",
      aiEnabled: false
    };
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
    method: "POST",
    headers: {
      "Authorization": "Bearer " + process.env.OPENAI_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      instructions,
      input: JSON.stringify({ customerMessage: message, ownRecentOrders: orders || [], ticketOpened }),
      max_output_tokens: 350
    })
  });

  if (!response.ok) {
    const details = await response.text();
    console.error("PLAYFORM support AI error:", response.status, details.slice(0, 250));
    return {
      reply: "Your message has been saved for the support team. The automated assistant is temporarily unavailable, and no order or payment has been changed.",
      aiEnabled: false
    };
  }

  const payload = await response.json();
  return {
    reply: extractResponseText(payload) || "Your message has been saved for the support team to review.",
    aiEnabled: true
  };
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["GET", "POST"])) return;
  try {
    const user = await requireUser(req);
    const service = getServiceClient();

    if (req.method === "GET") {
      const { data, error } = await service.from("chat_messages")
        .select("id,sender_role,body,ticket_id,created_at")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: true })
        .limit(60);
      if (error) throw error;
      return sendJson(res, 200, { messages: data || [] });
    }

    const body = readBody(req) || {};
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 800) {
      return sendJson(res, 400, { error: "Enter a message between 1 and 800 characters." });
    }

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const rate = await service.from("chat_messages")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", user.id)
      .gte("created_at", since);
    if (rate.error) throw rate.error;
    if ((rate.count || 0) >= 20) {
      return sendJson(res, 429, { error: "You've reached the hourly support-message limit. Please try again later." });
    }

    const { data: orders, error: orderError } = await service.from("orders")
      .select("order_number,status,currency,grand_total,created_at")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);
    if (orderError) throw orderError;

    const category = findTicketCategory(message);
    const { data: ticket, error: ticketError } = await service.from("support_tickets").insert({
      customer_id: user.id,
      category,
      subject: "Customer support: " + category.replaceAll("_", " "),
      message: message.slice(0, 1500),
      status: "needs_review"
    }).select("id").single();
    if (ticketError) throw ticketError;

    const { error: customerMessageError } = await service.from("chat_messages").insert({
      customer_id: user.id,
      sender_role: "customer",
      body: message,
      ticket_id: ticket.id
    });
    if (customerMessageError) throw customerMessageError;

    const generated = await makeSafeReply({
      message,
      orders: orders || [],
      ticketOpened: true
    });
    const { error: replyError } = await service.from("chat_messages").insert({
      customer_id: user.id,
      sender_role: "assistant",
      body: generated.reply,
      ticket_id: ticket.id
    });
    if (replyError) throw replyError;

    return sendJson(res, 200, {
      reply: generated.reply,
      ticketOpened: true,
      aiEnabled: generated.aiEnabled
    });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.message || "Support request failed." });
  }
}
