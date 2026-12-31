import { config } from "../config.js";
import { HttpError } from "../middleware/errorHandler.js";
import { getStoreState, getWorkspace, saveStoreState } from "../storage/persistentStore.js";
import { callPythonService } from "./pythonBridge.js";

function demoFallbackAllowed(err) {
  const settings = getStoreState().settings;
  const enabled = settings?.demoModeFallback ?? config.demoMode;
  return Boolean(enabled && err?.unavailable);
}

function sanitizeFilename(name) {
  return String(name || "conversation").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
}

export async function listConversations(workspaceKey = "demo") {
  try {
    return { items: await callPythonService("/conversations"), source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    return { items: getWorkspace(workspaceKey).conversations, source_mode: "demo" };
  }
}

export async function getConversation(id, workspaceKey = "demo") {
  try {
    return { item: await callPythonService(`/conversations/${encodeURIComponent(id)}`), source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const conv = getWorkspace(workspaceKey).conversations.find((c) => c.id === id);
    if (!conv) throw new HttpError(404, `Conversation '${id}' not found.`);
    return { item: conv, source_mode: "demo" };
  }
}

export async function deleteConversation(id, workspaceKey = "demo") {
  try {
    await callPythonService(`/conversations/${encodeURIComponent(id)}`, { method: "DELETE" });
    return { deleted: true, id, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const idx = ws.conversations.findIndex((c) => c.id === id);
    if (idx === -1) throw new HttpError(404, `Conversation '${id}' not found.`);
    ws.conversations.splice(idx, 1);
    // Cascade delete associated evaluations to maintain referential integrity
    ws.evaluations = ws.evaluations.filter((e) => e.conversation_id !== id);
    saveStoreState();
    return { deleted: true, id, source_mode: "demo" };
  }
}

export async function exportConversation(id, format = "json", workspaceKey = "demo") {
  const { item } = await getConversation(id, workspaceKey);
  const safeId = sanitizeFilename(item.id);
  if (format === "txt") {
    const lines = [
      `# ${item.title} (source_mode: ${item.source_mode})`,
      item.notes ? `Note: ${item.notes}` : "",
      "",
      ...(item.turns || []).map((t) => `[${t.speaker}] ${t.text}`),
    ].filter((line, i) => !(i === 1 && line === ""));
    return { contentType: "text/plain; charset=utf-8", filename: `${safeId}.txt`, body: lines.join("\n") };
  }
  return {
    contentType: "application/json; charset=utf-8",
    filename: `${safeId}.json`,
    body: JSON.stringify(item, null, 2),
  };
}
