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
function addCell(row, value) {
  const td = document.createElement("td");
  td.textContent = String(value ?? "—");
  row.appendChild(td);
  return td;
}
async function loadProducts() {
  try {
    const result = await api("/api/admin/products");
    const root = $("products-list");
    root.replaceChildren();
    for (const product of result.products || []) {
      const card = document.createElement("article");
      card.className = "panel";
      const heading = document.createElement("h3");
      heading.textContent = product.title;
      const meta = document.createElement("p");
      meta.className = "muted";
      meta.textContent = "Status: " + product.status + " · SKU: " + (product.supplier_sku || "not set");
      const cost = document.createElement("p");
      cost.className = "muted";
      cost.textContent = "Supplier USD: " + (product.supplier_cost_usd ?? "—") +
        " · Retail CAD: " + (product.retail_price_cad ?? "—") +
        " · Stock verified: " + (product.stock_verified ? "yes" : "no");
      const select = document.createElement("select");
      select.dataset.productStatus = product.id;
      for (const status of ["draft","review","active","paused","retired"]) {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status.replace("_", " ");
        option.selected = status === product.status;
        select.appendChild(option);
      }
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "Edit details";
      edit.dataset.productEdit = product.id;
      const update = document.createElement("button");
      update.type = "button";
      update.textContent = "Save status";
      update.dataset.productSave = product.id;
      card.append(heading, meta, cost, edit, select, update);
      root.appendChild(card);
    }
    if (!root.children.length) root.textContent = "No database products yet. Add a verified CJ candidate as a draft.";
  } catch (error) { message("product-message", error.message); }
}
async function renderOverview(data) {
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
    addCell(tr, ticket.id);
    addCell(tr, ticket.category);
    addCell(tr, ticket.status);
    addCell(tr, (ticket.subject || "") + " — " + (ticket.message || ""));
    addCell(tr, safeDate(ticket.created_at));
    const action = document.createElement("td");
    const select = document.createElement("select");
    select.dataset.ticketStatus = ticket.id;
    for (const status of ["open","needs_review","in_progress","waiting_customer","resolved","closed"]) {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status.replaceAll("_", " ");
      option.selected = status === ticket.status;
      select.appendChild(option);
    }
    const button = document.createElement("button");
    button.type = "button"; button.textContent = "Update"; button.dataset.ticketSave = ticket.id;
    action.append(select, button);
    tr.appendChild(action);
    ticketsBody.appendChild(tr);
  }
  if (!ticketsBody.children.length) {
    const tr = document.createElement("tr"), td = document.createElement("td");
    td.colSpan = 6; td.textContent = "No open support tickets."; tr.appendChild(td); ticketsBody.appendChild(tr);
  }

  const ordersBody = $("orders-body");
  ordersBody.replaceChildren();
  for (const order of data.orders || []) {
    const tr = document.createElement("tr");
    addCell(tr, order.order_number || order.id);
    addCell(tr, order.status);
    addCell(tr, Number(order.grand_total || 0).toFixed(2) + " " + order.currency);
    addCell(tr, safeDate(order.created_at));
    ordersBody.appendChild(tr);
  }
  if (!ordersBody.children.length) {
    const tr = document.createElement("tr"), td = document.createElement("td");
    td.colSpan = 4; td.textContent = "No orders yet."; tr.appendChild(td); ordersBody.appendChild(tr);
  }

  const alertsBody = $("alerts-body");
  alertsBody.replaceChildren();
  for (const alert of data.alerts || []) {
    const item = document.createElement("div");
    item.className = "topline";
    const text = document.createElement("p");
    text.textContent = "[" + alert.severity + "] " + alert.message + " · " + safeDate(alert.created_at);
    const button = document.createElement("button");
    button.type = "button"; button.textContent = "Acknowledge"; button.dataset.alertAck = alert.id;
    item.append(text, button);
    alertsBody.appendChild(item);
  }
  if (!alertsBody.children.length) alertsBody.textContent = "No open alerts.";

  const logsBody = $("logs-body");
  logsBody.replaceChildren();
  for (const log of data.automationLogs || []) {
    const line = document.createElement("p");
    line.textContent = "[" + log.severity + "] " + log.event_type + ": " + log.message + " · " + safeDate(log.created_at);
    logsBody.appendChild(line);
  }
  if (!logsBody.children.length) logsBody.textContent = "No automation activity yet.";
}
async function loadOverview() {
  try {
    const data = await api("/api/admin/overview");
    await renderOverview(data);
    await loadProducts();
  } catch (error) {
    message("action-message", error.message);
  }
}
function dateToIso(value) {
  if (!value) return null;
  const date = new Date(value + "T12:00:00");
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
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
$("product-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  message("product-message", "Saving draft…");
  const payload = {
    title: $("product-title").value.trim(),
    category: $("product-category").value.trim(),
    description: $("product-description").value.trim(),
    supplier_product_id: $("product-cj-id").value.trim() || null,
    supplier_sku: $("product-sku").value.trim() || null,
    image_url: $("product-image").value.trim() || null,
    supplier_cost_usd: $("product-cost").value || null,
    shipping_cost_usd: $("product-shipping-cost").value || null,
    retail_price_cad: $("product-price").value || null,
    stock_verified: $("product-stock-verified").checked,
    stock_checked_at: dateToIso($("product-stock-date").value),
    shipping_checked_at: dateToIso($("product-shipping-date").value)
  };
  try {
    const id = $("product-id").value;
    const result = id
      ? await api("/api/admin/products", { method: "PATCH", body: JSON.stringify({ ...payload, id }) })
      : await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
    message("product-message", result.message);
    resetProductForm();
    await loadProducts();
  } catch (error) { message("product-message", error.message); }
});
function resetProductForm() {
  $("product-form").reset();
  $("product-id").value = "";
  $("product-category").value = "Gaming / desk";
  $("save-product-button").textContent = "Save product as draft";
  $("cancel-product-edit").classList.add("hidden");
}
function dateForInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}
$("cancel-product-edit").addEventListener("click", resetProductForm);
$("products-list").addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-product-edit]");
  if (editButton) {
    try {
      const result = await api("/api/admin/products");
      const product = result.products.find((item) => item.id === editButton.dataset.productEdit);
      if (!product) throw new Error("Product no longer exists. Refresh and try again.");
      $("product-id").value = product.id;
      $("product-title").value = product.title || "";
      $("product-category").value = product.category || "Gaming / desk";
      $("product-cj-id").value = product.supplier_product_id || "";
      $("product-sku").value = product.supplier_sku || "";
      $("product-image").value = product.image_url || "";
      $("product-price").value = product.retail_price_cad ?? "";
      $("product-cost").value = product.supplier_cost_usd ?? "";
      $("product-shipping-cost").value = product.shipping_cost_usd ?? "";
      $("product-stock-date").value = dateForInput(product.stock_checked_at);
      $("product-shipping-date").value = dateForInput(product.shipping_checked_at);
      $("product-stock-verified").checked = Boolean(product.stock_verified);
      $("product-description").value = product.description || "";
      $("save-product-button").textContent = "Save product changes";
      $("cancel-product-edit").classList.remove("hidden");
      $("product-form").scrollIntoView({ behavior: "smooth", block: "start" });
      message("product-message", "Editing " + product.title + ". Saving keeps its current publication status.");
    } catch (error) { message("product-message", error.message); }
    return;
  }
  const button = event.target.closest("[data-product-save]");
  if (!button) return;
  const id = button.dataset.productSave;
  const status = document.querySelector('[data-product-status="' + id + '"]')?.value;
  const parentApprove = status === "active" && window.confirm("Confirm you have personally verified the exact SKU, sample quality, stock, Canadian shipping, retail price and product compliance?");
  if (status === "active" && !parentApprove) return;
  try {
    const result = await api("/api/admin/products", {
      method: "PATCH", body: JSON.stringify({ id, status, parentApprove })
    });
    message("product-message", result.message);
    await loadProducts();
  } catch (error) {
    message("product-message", error.message);
    await loadProducts();
  }
});
$("cj-search-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  message("cj-message", "Searching CJ catalogue…");
  $("cj-results").replaceChildren();
  $("cj-detail").textContent = "";
  try {
    const keyword = encodeURIComponent($("cj-keyword").value.trim());
    const country = encodeURIComponent($("cj-country").value);
    const result = await api("/api/admin/cj?action=search&keyword=" + keyword + "&countryCode=" + country);
    message("cj-message", result.products.length + " supplier results. These are not approved for sale.");
    for (const product of result.products) {
      const card = document.createElement("article");
      card.className = "panel";
      if (product.image && /^https:\/\//i.test(product.image)) {
        const image = document.createElement("img");
        image.src = product.image; image.alt = ""; image.loading = "lazy";
        image.style.cssText = "width:100%;max-height:150px;object-fit:contain;background:#fff;border-radius:8px";
        card.appendChild(image);
      }
      const name = document.createElement("strong"); name.textContent = product.name;
      const meta = document.createElement("p"); meta.className = "muted";
      meta.textContent = "CJ PID: " + product.pid + " · SKU: " + (product.sku || "not returned") +
        " · Supplier price: " + (product.supplierCostUsd ?? "—") + " USD";
      const details = document.createElement("button");
      details.type = "button"; details.textContent = "Inspect variants / inventory";
      details.dataset.cjDetail = product.pid;
      const save = document.createElement("button");
      save.type = "button"; save.textContent = "Save as draft";
      save.dataset.cjImport = product.pid;
      save.dataset.name = product.name;
      save.dataset.sku = product.sku || "";
      save.dataset.image = product.image || "";
      save.dataset.cost = product.supplierCostUsd ?? "";
      card.append(name, meta, details, save);
      $("cj-results").appendChild(card);
    }
  } catch (error) { message("cj-message", error.message); }
});
$("cj-results").addEventListener("click", async (event) => {
  const inspect = event.target.closest("[data-cj-detail]");
  const save = event.target.closest("[data-cj-import]");
  if (inspect) {
    message("cj-message", "Checking CJ product details and warehouse stock…");
    try {
      const result = await api("/api/admin/cj?action=detail&pid=" + encodeURIComponent(inspect.dataset.cjDetail));
      $("cj-detail").textContent = JSON.stringify(result, null, 2);
      message("cj-message", "Detail and inventory snapshot loaded. Verify the selected variant, not just product-level stock.");
    } catch (error) { message("cj-message", error.message); }
  }
  if (save) {
    try {
      const result = await api("/api/admin/products", {
        method: "POST",
        body: JSON.stringify({
          title: save.dataset.name,
          category: "Gaming / desk",
          supplier_product_id: save.dataset.cjImport,
          supplier_sku: save.dataset.sku,
          image_url: save.dataset.image,
          supplier_cost_usd: save.dataset.cost || null,
          description: "Imported from the CJ catalogue for parent/owner review. Exact variant, sample quality, verified stock and Canadian shipping must be confirmed before publication."
        })
      });
      message("product-message", result.message);
      await loadProducts();
    } catch (error) { message("product-message", error.message); }
  }
});
$("tickets-body").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-ticket-save]");
  if (!button) return;
  const id = button.dataset.ticketSave;
  const status = document.querySelector('[data-ticket-status="' + id + '"]')?.value;
  const reply = window.prompt("Optional reply to send into the customer's support history (leave blank to only update status):") || "";
  try {
    await api("/api/admin/tickets", {
      method: "PATCH", body: JSON.stringify({ id, status, reply })
    });
    message("action-message", "Support ticket updated.");
    await loadOverview();
  } catch (error) { message("action-message", error.message); }
});
$("alerts-body").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-alert-ack]");
  if (!button) return;
  try {
    await api("/api/admin/alerts", {
      method: "PATCH", body: JSON.stringify({ id: button.dataset.alertAck })
    });
    await loadOverview();
  } catch (error) { message("action-message", error.message); }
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
        showDashboard(true);
        await loadOverview();
      } else {
        await supabase.auth.signOut();
        message("login-message", "This account is not an approved parent/owner admin.");
      }
    }
  } catch (error) {
    message("login-message", error.message || "Admin dashboard setup is incomplete.");
  }
})();
