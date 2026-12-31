import { config } from "../config.js";
import { HttpError } from "../middleware/errorHandler.js";
import { getStoreState, getWorkspace, saveStoreState } from "../storage/persistentStore.js";
import { callPythonService } from "./pythonBridge.js";
import { makeId, timestamp } from "./studioStore.js";

function demoFallbackAllowed(err) {
  const settings = getStoreState().settings;
  const enabled = settings?.demoModeFallback ?? config.demoMode;
  return Boolean(enabled && err?.unavailable);
}

export async function listEvaluations(conversationId = null, workspaceKey = "demo") {
  try {
    const qs = conversationId ? `?conversation_id=${encodeURIComponent(conversationId)}` : "";
    return { items: await callPythonService(`/evaluations${qs}`), source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const items = conversationId
      ? ws.evaluations.filter((e) => e.conversation_id === conversationId)
      : ws.evaluations;
    return { items, source_mode: "demo" };
  }
}

export async function getEvaluation(id, workspaceKey = "demo") {
  try {
    const item = await callPythonService(`/evaluations/${encodeURIComponent(id)}`);
    return { item, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const found = ws.evaluations.find((e) => e.id === id);
    if (!found) throw new HttpError(404, `Evaluation '${id}' not found.`);
    return { item: found, source_mode: "demo" };
  }
}

export async function deleteEvaluation(id, workspaceKey = "demo") {
  try {
    await callPythonService(`/evaluations/${encodeURIComponent(id)}`, { method: "DELETE" });
    return { deleted: true, id, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const idx = ws.evaluations.findIndex((e) => e.id === id);
    if (idx === -1) throw new HttpError(404, `Evaluation '${id}' not found.`);
    ws.evaluations.splice(idx, 1);
    saveStoreState();
    return { deleted: true, id, source_mode: "demo" };
  }
}

export async function runEvaluation(payload, workspaceKey = "demo") {
  const requestedMode = payload.mode || "auto";

  if (requestedMode === "sdialog") {
    const items = await callPythonService("/evaluations", { method: "POST", body: payload });
    return { items, source_mode: "sdialog" };
  }

  if (requestedMode === "auto") {
    try {
      const items = await callPythonService("/evaluations", { method: "POST", body: payload });
      return { items, source_mode: "sdialog" };
    } catch (err) {
      if (!demoFallbackAllowed(err)) throw err;
    }
  }

  const ws = getWorkspace(workspaceKey);
  const conv = ws.conversations.find((c) => c.id === payload.conversation_id);
  if (!conv) {
    throw new HttpError(404, `Conversation '${payload.conversation_id}' not found.`);
  }

  const metrics =
    Array.isArray(payload.metrics) && payload.metrics.length
      ? payload.metrics
      : ["lexical_stats", "turn_balance", "politeness_check", "tool_sequence", "context_consistency"];
  const expectedTools = Array.isArray(payload.expected_tools) ? payload.expected_tools : [];
  const turns = conv.turns || [];
  const events = conv.events || [];
  const now = timestamp();
  const created = [];

  if (metrics.includes("lexical_stats")) {
    const totalWords = turns.reduce(
      (acc, t) => acc + String(t.text || "").trim().split(/\s+/).filter(Boolean).length,
      0
    );
    const avgWords = turns.length ? Number((totalWords / turns.length).toFixed(2)) : 0;
    created.push({
      id: makeId("eval"),
      conversation_id: conv.id,
      metric_name: "Average Words per Turn",
      metric_type: "lexical",
      evaluation_kind: "computed",
      score: avgWords,
      passed: avgWords >= 4,
      reason: `Computed ${totalWords} words across ${turns.length} turns (deterministic calculation).`,
      source_mode: "demo",
      details: { total_words: totalWords, turn_count: turns.length },
      created_at: now,
    });
  }

  if (metrics.includes("turn_balance")) {
    const counts = {};
    for (const t of turns) {
      counts[t.speaker] = (counts[t.speaker] || 0) + 1;
    }
    const vals = Object.values(counts);
    const ratio = vals.length >= 2 ? Number((Math.min(...vals) / Math.max(...vals)).toFixed(2)) : 1;
    created.push({
      id: makeId("eval"),
      conversation_id: conv.id,
      metric_name: "Speaker Turn Balance",
      metric_type: "lexical",
      evaluation_kind: "computed",
      score: ratio,
      passed: ratio >= 0.6,
      reason: `Turn counts by speaker: ${Object.entries(counts)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ")} (deterministic calculation).`,
      source_mode: "demo",
      details: { speaker_counts: counts },
      created_at: now,
    });
  }

  if (metrics.includes("politeness_check")) {
    const politeRegex = /\b(please|thank|thanks|sorry|glad|happy to help|welcome|appreciate)\b/i;
    const politeTurns = turns.filter((t) => politeRegex.test(String(t.text || ""))).length;
    const score = turns.length ? Number((politeTurns / turns.length).toFixed(2)) : 0;
    created.push({
      id: makeId("eval"),
      conversation_id: conv.id,
      metric_name: "Politeness Cue Ratio",
      metric_type: "heuristic",
      evaluation_kind: "computed",
      score,
      passed: score >= 0.3,
      reason: `${politeTurns}/${turns.length} turns contained courteous phrasing (deterministic heuristic; not an LLM judge).`,
      source_mode: "demo",
      details: { polite_turns: politeTurns },
      created_at: now,
    });
  }

  if (metrics.includes("tool_sequence")) {
    const observed = events
      .filter((e) => e.action === "tool" && e.actionLabel === "call" && e.content?.name)
      .map((e) => e.content.name);
    const matched = expectedTools.length === 0 || expectedTools.every((tool) => observed.includes(tool));
    created.push({
      id: makeId("eval"),
      conversation_id: conv.id,
      metric_name: "Tool Sequence Check",
      metric_type: "tool_sequence",
      evaluation_kind: "computed",
      score: matched ? 1.0 : 0.0,
      passed: matched,
      reason: `Observed tools [${observed.join(", ") || "none"}] vs expected [${expectedTools.join(", ") || "none"}] (deterministic trace check).`,
      source_mode: "demo",
      details: { observed_tools: observed, expected_tools: expectedTools },
      created_at: now,
    });
  }

  if (metrics.includes("context_consistency")) {
    const terms = String(conv.context?.circumstances || "")
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length >= 4);
    const corpus = turns.map((t) => String(t.text || "").toLowerCase()).join(" ");
    const hits = terms.length ? terms.filter((t) => corpus.includes(t)) : [];
    const score = terms.length ? Number((hits.length / terms.length).toFixed(2)) : 1;
    created.push({
      id: makeId("eval"),
      conversation_id: conv.id,
      metric_name: "Context Keyword Coverage",
      metric_type: "context_consistency",
      evaluation_kind: "computed",
      score,
      passed: score >= 0.25,
      reason: terms.length
        ? `Matched ${hits.length}/${terms.length} scenario keywords in the transcript (deterministic overlap).`
        : "No scenario keywords provided; skipped overlap penalty.",
      source_mode: "demo",
      details: { matched_terms: hits, total_terms: terms.length },
      created_at: now,
    });
  }

  ws.evaluations.unshift(...created);
  saveStoreState();
  return { items: created, source_mode: "demo" };
}
