const $ = (id) => document.getElementById(id);
let supabase = null;

function showDashboard(visible) {
  $("login-panel").classList.toggle("hidden", visible);
  $("dashboard").classList.toggle("hidden", !visible);
  $("signout").classList.toggle("hidden", !visible);
}
function setMessage(id, value) { $(id).textContent = value || ""; }
function safeDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}
function cell(row, value) {
  const td = document.createElement("td");
  td.textContent = String(value ?? "—");
  row.appendChild(td);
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
function renderRows(id, rows, columns, emptyText) {
  const root = $(id);
  root.replaceChildren();
  if (!rows?.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = columns.length;
    td.textContent = emptyText;
    tr.appendChild(td);
    root.appendChild(tr);
    return;
  }
  for (const item of rows) {
    const tr = document.createElement("tr");
    for (const column of columns) cell(tr, column(item));
    root.appendChild(tr);
  }
}
async function loadControlCentre() {
  try {
    const data = await api("/api/admin/overview?section=agents");
    const controls = data.controls || {};
    $("ai-status").textContent = controls.ai_runs_enabled ? "ENABLED" : "OFF";
    $("ai-status").className = "metric " + (controls.ai_runs_enabled ? "ok" : "warn");
    $("ai-status-note").textContent = controls.scheduled_runs_enabled
      ? "Scheduled runs are enabled."
      : "No AI execution is active from this page.";
    $("manual-status").textContent = controls.manual_runs_enabled ? "OPEN" : "PAUSED";
    $("manual-status").className = "metric " + (controls.manual_runs_enabled ? "ok" : "warn");
    $("approval-count").textContent = String(data.approvals?.length || 0);

    renderRows("tasks-body", data.tasks, [
      (x) => x.task_type,
      (x) => x.assigned_agent,
      (x) => x.priority,
      (x) => x.status,
      (x) => safeDate(x.created_at),
      (x) => x.result_summary || "Awaiting manager / agent execution"
    ], "No tasks queued yet.");

    renderRows("runs-body", data.runs, [
      (x) => x.agent_name,
      (x) => x.status,
      (x) => x.model || "—",
      (x) => safeDate(x.started_at || x.created_at),
      (x) => x.output_summary || x.error_code || "—"
    ], "No agent runs yet. The execution workers have not been enabled.");

    renderRows("approvals-body", data.approvals, [
      (x) => x.action_type,
      (x) => x.risk_level,
      (x) => x.rationale,
      (x) => safeDate(x.created_at)
    ], "No pending approvals.");
    setMessage("refresh-message", "");
  } catch (error) {
    setMessage("refresh-message", error.message + " If this is the first setup, the parent/owner must apply the AI workforce migration and configure the server-only Supabase key in Vercel Preview.");
  }
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("login-message", "Signing in…");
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
    await loadControlCentre();
  } catch (error) {
    setMessage("login-message", error.message || "Sign-in failed.");
  }
});

$("task-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("task-message", "Adding task to queue…");
  try {
    const result = await api("/api/admin/overview?section=agents", {
      method: "POST",
      body: JSON.stringify({
        taskType: $("task-type").value,
        priority: $("task-priority").value,
        prompt: $("task-prompt").value.trim(),
        context: $("task-context").value.trim()
      })
    });
    setMessage("task-message", result.message);
    $("task-form").reset();
    await loadControlCentre();
  } catch (error) {
    setMessage("task-message", error.message);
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
        showDashboard(true);
        await loadControlCentre();
      } else {
        await supabase.auth.signOut();
        setMessage("login-message", "This account is not an approved parent/owner admin.");
      }
    }
  } catch (error) {
    setMessage("login-message", error.message || "AI Control Centre setup is incomplete.");
  }
})();
