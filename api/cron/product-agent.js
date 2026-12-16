import { timingSafeEqual } from "node:crypto";
import { sendJson, requireMethod } from "../_lib/http.js";
import { getServiceClient } from "../_lib/supabase.js";
import { cjGet, summarizeCjProducts } from "../_lib/cj.js";
import { keywordForMinute, normalizeSupplierCandidate, parseProductAgentSelection } from "../_lib/product-agent.js";

function secretMatches(received, expected) {
  if (!received || !expected) return false;
  const a = Buffer.from(String(received));
  const b = Buffer.from(String(expected));
  return a.length === b.length && timingSafeEqual(a, b);
}

function outputText(payload) {
  return (payload.output || []).flatMap((item) =>
    (item.content || []).filter((part) => part.type === "output_text" && part.text).map((part) => part.text)
  ).join("\n").trim();
}

async function rankCandidates(candidates) {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.OPENAI_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      instructions: "You are ARVANT's cautious product research specialist. Evaluate only the supplied CJ catalogue facts. Prefer useful, easy-to-demonstrate gaming and desk accessories. Reject anything electrical, battery-powered, medical, cosmetic, food-related, age-restricted, safety-critical, or with unclear purpose. Do not infer quality, compatibility, shipping, demand, popularity, reviews or certifications. Return JSON only with shape {products:[{pid:string,score:number,rationale:string}]}. Score 0-100 for relevance and clarity only, not launch readiness. Select only strong relevant matches. Never recommend publishing.",
      input: JSON.stringify(candidates.map((item) => ({
        pid: item.pid, title: item.title, category: item.category,
        supplierCostUsd: item.supplierCostUsd, verifiedInventory: item.verifiedInventory
      }))),
      text: { format: { type: "json_object" } },
      max_output_tokens: 1200
    })
  });
  if (!response.ok) throw new Error("AI product scoring failed (HTTP " + response.status + ").");
  const payload = await response.json();
  return parseProductAgentSelection(outputText(payload));
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ["POST"])) return;
  const received = req.headers["x-arvant-cron-secret"] ||
    String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!secretMatches(received, process.env.ARVANT_CRON_SECRET)) {
    return sendJson(res, 401, { error: "Unauthorized scheduled worker." });
  }

  let service;
  let lockClaimed = false;
  let taskId = null;
  let runId = null;
  try {
    if (!process.env.CJ_API_KEY || !process.env.OPENAI_API_KEY) {
      return sendJson(res, 503, { error: "Product discovery needs server-side CJ_API_KEY and OPENAI_API_KEY." });
    }
    service = getServiceClient();
    const { data: controls, error: controlsError } = await service
      .from("agent_controls")
      .select("ai_runs_enabled,scheduled_runs_enabled,product_discovery_enabled,max_runs_per_day,max_output_tokens")
      .eq("id", 1).single();
    if (controlsError) throw controlsError;
    if (!controls?.ai_runs_enabled || !controls?.scheduled_runs_enabled || !controls?.product_discovery_enabled) {
      return sendJson(res, 202, { status: "paused", message: "Scheduled product discovery is safely paused in owner controls." });
    }

    const now = new Date();
    const lock = await service.from("product_agent_state")
      .update({ lock_until: new Date(now.getTime() + 55_000).toISOString() })
      .eq("id", 1).lt("lock_until", now.toISOString())
      .select("query_index").maybeSingle();
    if (lock.error) throw lock.error;
    if (!lock.data) return sendJson(res, 202, { status: "busy", message: "A product discovery run is already active." });
    lockClaimed = true;

    const since = new Date(Date.now() - 86400000).toISOString();
    const daily = await service.from("agent_runs").select("id", { count: "exact", head: true }).gte("created_at", since);
    if (daily.error) throw daily.error;
    const maxRuns = Math.max(1, Math.min(100, Number(controls.max_runs_per_day) || 5));
    if ((daily.count || 0) >= maxRuns) {
      return sendJson(res, 429, { error: "The daily AI-run limit has been reached." });
    }

    const keyword = keywordForMinute(Number(lock.data.query_index) || 0);
    const createdTask = await service.from("agent_tasks").insert({
      task_type: "product_research", assigned_agent: "product_research", priority: "normal",
      status: "running", task_input: { prompt: "Scheduled supplier discovery: " + keyword },
      requires_approval: true
    }).select("id").single();
    if (createdTask.error) throw createdTask.error;
    taskId = createdTask.data.id;

    const createdRun = await service.from("agent_runs").insert({
      task_id: taskId, agent_name: "product_research", status: "running",
      provider: "openai", model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input_summary: "Scheduled CJ catalogue scan: " + keyword, started_at: now.toISOString()
    }).select("id").single();
    if (createdRun.error) throw createdRun.error;
    runId = createdRun.data.id;

    const supplierData = await cjGet("/product/listV2", {
      page: 1, size: 30, keyWord: keyword, countryCode: "CA",
      verifiedWarehouse: 1, features: "enable_description,enable_category"
    });
    const candidates = summarizeCjProducts(supplierData)
      .map(normalizeSupplierCandidate).filter(Boolean).slice(0, 20);
    const ranked = candidates.length ? await rankCandidates(candidates) : [];
    const selected = ranked.filter((item) => item.score >= 70);
    const selectedIds = new Set(selected.map((item) => item.pid));
    const existingIds = candidates.filter((item) => selectedIds.has(item.pid)).map((item) => item.pid);
    let existing = [];
    if (existingIds.length) {
      const result = await service.from("products").select("supplier_product_id").in("supplier_product_id", existingIds);
      if (result.error) throw result.error;
      existing = (result.data || []).map((row) => row.supplier_product_id);
    }
    const existingSet = new Set(existing);
    const toInsert = candidates.filter((item) => selectedIds.has(item.pid) && !existingSet.has(item.pid))
      .map((item) => {
        const rating = selected.find((entry) => entry.pid === item.pid);
        const slugBase = item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55);
        return {
          slug: (slugBase || "desk-accessory") + "-" + item.pid.toLowerCase().replace(/[^a-z0-9]/g, "").slice(-10),
          title: item.title, category: "Gaming / desk",
          description: "Supplier research draft. AI relevance score: " + rating.score + "/100. Research note: " + rating.rationale +
            " Exact variant, sample quality, Canadian shipping, landed cost and product claims still require parent/owner verification.",
          image_url: item.image, supplier: "CJdropshipping",
          supplier_product_id: item.pid, supplier_sku: item.sku,
          supplier_cost_usd: item.supplierCostUsd, status: "draft",
          stock_verified: false, parent_approved_at: null
        };
      });

    let inserted = [];
    if (toInsert.length) {
      const saved = await service.from("products").insert(toInsert).select("id,title,supplier_product_id");
      if (saved.error) throw saved.error;
      inserted = saved.data || [];
    }

    const summary = "Scanned CJ for '" + keyword + "'. " + candidates.length +
      " candidates passed basic filters; " + selected.length + " scored 70+ for relevance; " +
      inserted.length + " new product drafts saved. Nothing was published or priced.";
    const resultData = {
      keyword, supplierCandidatesFound: candidates.length, aiSelected: selected.length,
      draftsCreated: inserted.length, existingSkipped: existing.length,
      candidates: selected.map((item) => ({ pid: item.pid, score: item.score, rationale: item.rationale })),
      createdProducts: inserted, publicPublishing: "blocked_pending_parent_review"
    };
    const finishedAt = new Date().toISOString();
    const runSave = await service.from("agent_runs").update({
      status: "succeeded", output_summary: summary, completed_at: finishedAt,
      usage: { supplierCandidates: candidates.length, aiSelected: selected.length, draftsCreated: inserted.length }
    }).eq("id", runId);
    if (runSave.error) throw runSave.error;
    const taskSave = await service.from("agent_tasks").update({
      status: "needs_approval", result_summary: summary, result_data: resultData, completed_at: finishedAt
    }).eq("id", taskId);
    if (taskSave.error) throw taskSave.error;

    await service.from("product_agent_state").update({
      query_index: (Number(lock.data.query_index) + 1) % 8,
      last_run_at: finishedAt, last_result: summary,
      lock_until: new Date(0).toISOString()
    }).eq("id", 1);
    lockClaimed = false;
    return sendJson(res, 200, { status: "completed", summary, draftsCreated: inserted.length, taskId, runId });
  } catch (error) {
    if (service && taskId) {
      const finishedAt = new Date().toISOString();
      if (runId) await service.from("agent_runs").update({
        status: "failed", error_code: String(error.message || "PRODUCT_AGENT_FAILED").slice(0, 220),
        completed_at: finishedAt
      }).eq("id", runId);
      await service.from("agent_tasks").update({
        status: "failed", result_summary: "Scheduled product discovery failed. Check the owner logs.",
        completed_at: finishedAt
      }).eq("id", taskId);
    }
    return sendJson(res, error.status || 500, { error: error.message || "Product discovery failed." });
  } finally {
    if (service && lockClaimed) {
      await service.from("product_agent_state").update({ lock_until: new Date(0).toISOString() }).eq("id", 1);
    }
  }
}
