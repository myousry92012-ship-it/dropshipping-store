const $ = (id) => document.getElementById(id);
let supabase = null;

function setText(id, text) { $(id).textContent = text || ""; }
function showChat(yes) {
  $("auth-panel").classList.toggle("hidden", yes);
  $("chat-panel").classList.toggle("hidden", !yes);
}
function addBubble(text, who, timestamp) {
  const wrapper = document.createElement("div");
  wrapper.className = "message-wrap";
  const div = document.createElement("div");
  div.className = "msg " + (who === "assistant" ? "reply" : "");
  div.textContent = text;
  wrapper.appendChild(div);
  if (timestamp) {
    const time = document.createElement("small");
    const parsed = new Date(timestamp);
    time.textContent = Number.isNaN(parsed.getTime()) ? "" : parsed.toLocaleString();
    wrapper.appendChild(time);
  }
  $("messages").appendChild(wrapper);
}
async function getToken() {
  const { data } = await supabase.auth.getSession();
  if (!data.session?.access_token) throw new Error("Please sign in again.");
  return data.session.access_token;
}
async function loadHistory() {
  $("messages").replaceChildren();
  const token = await getToken();
  const response = await fetch("/api/chat", { headers: { Authorization: "Bearer " + token } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "Could not load your support history.");
  if (!payload.messages?.length) {
    addBubble("Welcome to PLAYFORM support. Send a message and the support team will review it.", "assistant");
    return;
  }
  for (const item of payload.messages) addBubble(item.body, item.sender_role, item.created_at);
}
$("auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  setText("auth-message", "Signing in…");
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: $("email").value.trim(), password: $("password").value
    });
    if (error) throw error;
    showChat(true);
    setText("auth-message", "");
    await loadHistory();
  } catch (error) { setText("auth-message", error.message || "Sign in failed."); }
});
$("signup").addEventListener("click", async () => {
  setText("auth-message", "Creating account…");
  try {
    const { data, error } = await supabase.auth.signUp({
      email: $("email").value.trim(),
      password: $("password").value,
      options: { emailRedirectTo: window.location.origin + "/support.html" }
    });
    if (error) throw error;
    setText("auth-message", data.session ? "Account created. You can sign in." : "Check your email for the verification link, then sign in.");
  } catch (error) { setText("auth-message", error.message || "Account creation failed."); }
});
$("logout").addEventListener("click", async () => {
  await supabase.auth.signOut();
  showChat(false);
});
$("chat-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = $("message").value.trim();
  if (!message) return;
  $("send-message").disabled = true;
  $("message").value = "";
  setText("chat-message", "Sending to the support queue…");
  try {
    const token = await getToken();
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ message })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Support assistant unavailable.");
    await loadHistory();
    setText("chat-message", payload.aiEnabled
      ? "Your support request was saved. The assistant is using verified order context only."
      : "Your support request was saved for a human to review.");
  } catch (error) {
    setText("chat-message", error.message || "Could not send message.");
    $("message").value = message;
  } finally {
    $("send-message").disabled = false;
  }
});
(async function init() {
  try {
    if (!window.supabase?.createClient) throw new Error("Authentication library could not load.");
    const response = await fetch("/api/public-config", { cache: "no-store" });
    const config = await response.json();
    if (!response.ok) throw new Error(config.error || "Support sign-in is not configured yet.");
    supabase = window.supabase.createClient(config.url, config.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      showChat(true);
      await loadHistory();
    }
  } catch (error) { setText("auth-message", error.message || "Support setup is incomplete."); }
})();
