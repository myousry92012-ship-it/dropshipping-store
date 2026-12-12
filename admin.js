const $ = (id) => document.getElementById(id);
const loginPanel = $("login-panel");
const dashboard = $("dashboard");
let supabase = null;

function message(id, text) { $(id).textContent = text || ""; }
function showDashboard(yes) {
  loginPanel.classList.toggle("hidden", yes);
  dashboard.classList.toggle("hidden", !yes);
  $("signout").classList.toggle("hidden", !yes);
}
function safeDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}
async function api(path, options = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again.");
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + token,
      ...(options.headers || {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Request failed.");
  return payload;
}
function addTextList(container, items, emptyText, getLine) {
  container.replaceChildren();
  if (!items?.length) { container.textContent = emptyText; return; }
  for (const item of items) {
    const p = document.createElement("p");
    p.textContent = getLine(item);
    container.appendChild(p);
  }
}
async function loadOverview() {
  try {
    const data = await api("/api/admin/overview");
    const c = data.controls;
    const paused = c.emergency_stop || !c.new_orders_enabled;
    $("system-status").textContent = paused ? "STOPPED / ORDERS DISABLED" : "ORDERS ENABLED";
    $("system-status").className = "status " + (paused ? "stopped" : "running");
    $("control-details").textContent =
      "Payments: " + (c.payments_enabled ? "ON" : "OFF") +
      " · Supplier auto-pay: " + (c.auto_supplier_payment_enabled ? "ON" : "OFF") +
      " · Chatbot: " + c.chatbot_mode +
      " · Parent approval: " + (c.parent_approval_confirmed ? "confirmed" : "not confirmed") +
      " · Manual review: " + (c.require_manual_review ? "required" : "not required");
    $("orders-count").textContent = String(data.orders?.length || 0);
    $("alerts-count").textContent = String(data.alerts?.length || 0);
    $("logs-count").textContent = String(data.automationLogs?.length || 0);
    const ticketsBody = $("tickets-body");
    ticketsBody.replaceChildren();
    for (const ticket of data.supportTickets || []) {
      const tr = document.createElement("tr");
      for (const value of [ticket.id, ticket.category, ticket.status, (ticket.subject || "") + " — " + (ticket.message || ""), safeDate(ticket.created_at)]) {
        const td = document.createElement("td");
        td.textContent = String(value ?? "—");
        tr.appendChild(td);
      }
      ticketsBody.appendChild(tr);
    }
    if (!ticketsBody.children.length) {
      const tr = document.createElement("tr"), td = document.createElement("td");
      td.colSpan = 5; td.textContent = "No open support tickets."; tr.appendChild(td); ticketsBody.appendChild(tr);
    }

    const body = $("orders-body");
    body.replaceChildren();
    for (const order of data.orders || []) {
      const tr = document.createElement("tr");
      for (const value of [
        order.order_number || order.id,
        order.status,
        Number(order.grand_total || 0).toFixed(2) + " " + order.currency,
        safeDate(order.created_at)
      ]) {
        const td = document.createElement("td");
        td.textContent = String(value ?? "—");
        tr.appendChild(td);
      }
      body.appendChild(tr);
    }
    if (!body.children.length) {
      const tr = document.createElement("tr"), td = document.createElement("td");
      td.colSpan = 4; td.textContent = "No orders yet."; tr.appendChild(td); body.appendChild(tr);
    }
    addTextList($("alerts-body"), data.alerts, "No open alerts.", item => "[" + item.severity + "] " + item.message + " · " + safeDate(item.created_at));
    addTextList($("logs-body"), data.automationLogs, "No automation activity yet.", item => "[" + item.severity + "] " + item.event_type + ": " + item.message + " · " + safeDate(item.created_at));
  } catch (error) {
    message("action-message", error.message);
  }
}
$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  message("login-message", "Signing in…");
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: $("email").value.trim(),
      password: $("password").value
    });
    if (error) throw error;
    const profile = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
    if (profile.error || profile.data?.role !== "owner_admin") {
      await supabase.auth.signOut();
      throw new Error("This account is not an approved parent/owner admin.");
    }
    showDashboard(true);
    await loadOverview();
  } catch (error) {
    message("login-message", error.message || "Sign in failed.");
  }
});
$("refresh").addEventListener("click", loadOverview);
$("emergency-stop").addEventListener("click", async () => {
  if (!window.confirm("Activate emergency stop now? This disables new orders, payments and supplier auto-pay.")) return;
  message("action-message", "Activating emergency stop…");
  try {
    const result = await api("/api/admin/emergency-stop", {
      method: "POST",
      body: JSON.stringify({ confirm: true, reason: "Activated from PLAYFORM admin dashboard." })
    });
    message("action-message", result.message);
    await loadOverview();
  } catch (error) {
    message("action-message", error.message);
  }
});
$("signout").addEventListener("click", async () => {
  await supabase.auth.signOut();
  showDashboard(false);
});
(async function init() {
  try {
    if (!window.supabase?.createClient) throw new Error("The authentication library could not load.");
    const response = await fetch("/api/public-config", { cache: "no-store" });
    const config = await response.json();
    if (!response.ok) throw new Error(config.error || "Supabase public settings are not configured.");
    supabase = window.supabase.createClient(config.url, config.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      const profile = await supabase.from("profiles").select("role").eq("id", data.session.user.id).single();
      if (!profile.error && profile.data?.role === "owner_admin") {
        showDashboard(true); await loadOverview();
      } else {
        await supabase.auth.signOut();
        message("login-message", "This account is not an approved parent/owner admin.");
      }
    }
  } catch (error) {
    message("login-message", error.message || "Admin dashboard setup is incomplete.");
  }
})();
