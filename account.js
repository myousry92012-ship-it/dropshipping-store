const $ = (id) => document.getElementById(id);
let supabase = null;

function setMessage(message) { $("account-message").textContent = message || ""; }
function showOrders(yes) {
  $("account-login").hidden = yes;
  $("account-orders").hidden = !yes;
}
function money(value, currency) {
  const code = currency || "CAD";
  return new Intl.NumberFormat("en-CA", { style: "currency", currency: code }).format(Number(value || 0));
}
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
async function token() {
  const { data } = await supabase.auth.getSession();
  if (!data.session?.access_token) throw new Error("Please sign in again.");
  return data.session.access_token;
}
async function loadOrders() {
  const list = $("account-order-list");
  list.replaceChildren();
  const response = await fetch("/api/account/orders", { headers: { Authorization: "Bearer " + await token() } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Could not load orders.");
  const orders = payload.orders || [];
  if (!orders.length) {
    list.appendChild(make("div", "account-empty", "You do not have any orders yet. Once checkout is added and an order is paid, your order history will appear here."));
    return;
  }
  for (const order of orders) {
    const card = make("article", "account-order-card");
    const heading = make("div", "account-order-top");
    heading.append(make("strong", "", order.order_number || "PLAYFORM order"), make("span", "account-status", String(order.status).replaceAll("_", " ")));
    card.appendChild(heading);
    card.appendChild(make("p", "muted", "Placed " + new Date(order.created_at).toLocaleString()));
    for (const item of order.items || []) {
      card.appendChild(make("p", "account-order-item", (item.quantity || 1) + " × " + item.product_title + (item.variant_title ? " — " + item.variant_title : "")));
    }
    card.appendChild(make("p", "account-order-total", "Order total: " + money(order.grand_total, order.currency)));
    if (order.shipment) {
      const shipment = order.shipment;
      card.appendChild(make("p", "muted", "Delivery: " + (shipment.status || "update pending") + (shipment.carrier ? " · " + shipment.carrier : "")));
      if (shipment.tracking_url && /^https:\/\//i.test(shipment.tracking_url)) {
        const link = make("a", "text-link", "Track shipment ↗");
        link.href = shipment.tracking_url; link.target = "_blank"; link.rel = "noopener noreferrer";
        card.appendChild(link);
      }
    }
    list.appendChild(card);
  }
}
$("account-login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("Signing in…");
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: $("account-email").value.trim(),
      password: $("account-password").value
    });
    if (error) throw error;
    await showAndLoad();
  } catch (error) { setMessage(error.message || "Sign in failed."); }
});
$("account-signup").addEventListener("click", async () => {
  setMessage("Creating your account…");
  try {
    const { data, error } = await supabase.auth.signUp({
      email: $("account-email").value.trim(),
      password: $("account-password").value,
      options: { emailRedirectTo: window.location.origin + "/account.html" }
    });
    if (error) throw error;
    setMessage(data.session ? "Account created. You can sign in." : "Check your email for the verification link, then sign in.");
  } catch (error) { setMessage(error.message || "Account creation failed."); }
});
async function showAndLoad() {
  const { data } = await supabase.auth.getUser();
  $("account-email-label").textContent = data.user?.email || "";
  showOrders(true);
  await loadOrders();
}
$("account-refresh").addEventListener("click", async () => {
  try { await loadOrders(); } catch (error) { setMessage(error.message); }
});
$("account-signout").addEventListener("click", async () => {
  await supabase.auth.signOut(); showOrders(false);
});
(async function init() {
  try {
    const response = await fetch("/api/public-config", { cache: "no-store" });
    const config = await response.json();
    if (!response.ok) throw new Error(config.error || "Customer accounts are not configured.");
    supabase = window.supabase.createClient(config.url, config.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const { data } = await supabase.auth.getSession();
    if (data.session) await showAndLoad();
  } catch (error) { setMessage(error.message || "Account setup is incomplete."); }
})();
