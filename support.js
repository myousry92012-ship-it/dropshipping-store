const $ = (id) => document.getElementById(id);
let supabase = null;
function setText(id, text) { $(id).textContent = text || ""; }
function showChat(yes) {
  $("auth-panel").classList.toggle("hidden", yes);
  $("chat-panel").classList.toggle("hidden", !yes);
}
function addBubble(text, who) {
  const div = document.createElement("div");
  div.className = "msg " + (who === "assistant" ? "reply" : "");
  div.textContent = text;
  $("messages").appendChild(div);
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
  await supabase.auth.signOut(); showChat(false);
});
$("chat-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = $("message").value.trim();
  if (!message) return;
  addBubble(message, "customer");
  $("message").value = "";
  setText("chat-message", "Sending…");
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("Please sign in again.");
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ message })
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Support assistant unavailable.");
    addBubble(payload.reply, "assistant");
    if (payload.ticketOpened) addBubble("A support request has been sent for human review. No refund or order change has been made.", "assistant");
    setText("chat-message", "");
  } catch (error) { setText("chat-message", error.message || "Could not send message."); }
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
    if (data.session) showChat(true);
  } catch (error) { setText("auth-message", error.message || "Support setup is incomplete."); }
})();
