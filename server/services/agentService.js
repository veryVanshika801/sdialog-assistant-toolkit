import { config } from "../config.js";
import { HttpError } from "../middleware/errorHandler.js";
import { getStoreState, getWorkspace, saveStoreState } from "../storage/persistentStore.js";
import { callPythonService } from "./pythonBridge.js";
import { makeId, timestamp } from "./studioStore.js";

function normalizeList(input) {
  if (Array.isArray(input)) return input.map((v) => String(v).trim()).filter(Boolean).slice(0, 24);
  if (typeof input === "string") return input.split(",").map((v) => v.trim()).filter(Boolean).slice(0, 24);
  return [];
}

function demoFallbackAllowed(err) {
  const settings = getStoreState().settings;
  const enabled = settings?.demoModeFallback ?? config.demoMode;
  return Boolean(enabled && err?.unavailable);
}

export async function listPersonas(workspaceKey = "demo") {
  try {
    return { items: await callPythonService("/personas"), source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    return { items: ws.personas, source_mode: "demo" };
  }
}

export async function getPersona(id, workspaceKey = "demo") {
  try {
    const item = await callPythonService(`/personas/${encodeURIComponent(id)}`);
    return { item, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const persona = ws.personas.find((p) => p.id === id);
    if (!persona) throw new HttpError(404, `Persona '${id}' not found.`);
    return { item: persona, source_mode: "demo" };
  }
}

export async function createPersona(payload, workspaceKey = "demo") {
  try {
    const data = await callPythonService("/personas", { method: "POST", body: payload });
    return { item: data, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const trimmedName = payload.name.trim();
    const duplicate = ws.personas.find((p) => p.name.toLowerCase() === trimmedName.toLowerCase());
    if (duplicate) {
      throw new HttpError(409, `A persona named '${trimmedName}' already exists.`);
    }
    const now = timestamp();
    const record = {
      id: makeId("persona"),
      name: trimmedName,
      role: payload.role.trim(),
      age: payload.age !== undefined && payload.age !== "" && payload.age !== null ? Number(payload.age) : null,
      gender: payload.gender ? String(payload.gender).trim() : null,
      language: payload.language ? String(payload.language).trim() : "English",
      communication_style: String(payload.communication_style || "").trim(),
      politeness: String(payload.politeness || "").trim(),
      background: String(payload.background || "").trim(),
      personality: String(payload.personality || "").trim(),
      circumstances: String(payload.circumstances || "").trim(),
      rules: String(payload.rules || "").trim(),
      is_demo: workspaceKey === "demo",
      created_at: now,
      updated_at: now,
    };
    ws.personas.unshift(record);
    saveStoreState();
    return { item: record, source_mode: "demo" };
  }
}

export async function updatePersona(id, updates, workspaceKey = "demo") {
  try {
    const data = await callPythonService(`/personas/${encodeURIComponent(id)}`, { method: "PUT", body: updates });
    return { item: data, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const idx = ws.personas.findIndex((p) => p.id === id);
    if (idx === -1) throw new HttpError(404, `Persona '${id}' not found.`);
    if (updates.name !== undefined) {
      const nextName = String(updates.name).trim();
      if (!nextName) throw new HttpError(400, "Persona name cannot be empty.");
      const conflict = ws.personas.find((p) => p.id !== id && p.name.toLowerCase() === nextName.toLowerCase());
      if (conflict) throw new HttpError(409, `A persona named '${nextName}' already exists.`);
    }
    const existing = ws.personas[idx];
    ws.personas[idx] = {
      ...existing,
      name: updates.name !== undefined ? String(updates.name).trim() : existing.name,
      role: updates.role !== undefined ? String(updates.role).trim() : existing.role,
      age:
        updates.age !== undefined
          ? updates.age === "" || updates.age === null
            ? null
            : Number(updates.age)
          : existing.age,
      gender: updates.gender !== undefined ? (updates.gender ? String(updates.gender).trim() : null) : existing.gender,
      language: updates.language !== undefined ? String(updates.language).trim() : existing.language,
      communication_style:
        updates.communication_style !== undefined
          ? String(updates.communication_style).trim()
          : existing.communication_style,
      politeness: updates.politeness !== undefined ? String(updates.politeness).trim() : existing.politeness,
      background: updates.background !== undefined ? String(updates.background).trim() : existing.background,
      personality: updates.personality !== undefined ? String(updates.personality).trim() : existing.personality,
      circumstances: updates.circumstances !== undefined ? String(updates.circumstances).trim() : existing.circumstances,
      rules: updates.rules !== undefined ? String(updates.rules).trim() : existing.rules,
      id,
      updated_at: timestamp(),
    };
    saveStoreState();
    return { item: ws.personas[idx], source_mode: "demo" };
  }
}

export async function deletePersona(id, workspaceKey = "demo") {
  try {
    await callPythonService(`/personas/${encodeURIComponent(id)}`, { method: "DELETE" });
    return { deleted: true, id, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const idx = ws.personas.findIndex((p) => p.id === id);
    if (idx === -1) throw new HttpError(404, `Persona '${id}' not found.`);
    ws.personas.splice(idx, 1);
    // Cleanly unlink agents pointing to the deleted persona
    for (const agent of ws.agents) {
      if (agent.persona_id === id) {
        agent.persona_id = null;
        agent.updated_at = timestamp();
      }
    }
    saveStoreState();
    return { deleted: true, id, source_mode: "demo" };
  }
}

export async function listAgents(workspaceKey = "demo") {
  try {
    return { items: await callPythonService("/agents"), source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    return { items: ws.agents, source_mode: "demo" };
  }
}

export async function getAgent(id, workspaceKey = "demo") {
  try {
    const item = await callPythonService(`/agents/${encodeURIComponent(id)}`);
    return { item, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const agent = ws.agents.find((a) => a.id === id);
    if (!agent) throw new HttpError(404, `Agent '${id}' not found.`);
    return { item: agent, source_mode: "demo" };
  }
}

export async function createAgent(payload, workspaceKey = "demo") {
  const normalized = {
    ...payload,
    tools: normalizeList(payload.tools),
    orchestrators: normalizeList(payload.orchestrators),
  };
  try {
    const data = await callPythonService("/agents", { method: "POST", body: normalized });
    return { item: data, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const trimmedName = normalized.name.trim();
    if (ws.agents.find((a) => a.name.toLowerCase() === trimmedName.toLowerCase())) {
      throw new HttpError(409, `An agent named '${trimmedName}' already exists.`);
    }
    if (normalized.persona_id && !ws.personas.some((p) => p.id === normalized.persona_id)) {
      throw new HttpError(400, `Referenced persona '${normalized.persona_id}' does not exist.`);
    }
    const settings = getStoreState().settings;
    const now = timestamp();
    const record = {
      id: makeId("agent"),
      name: trimmedName,
      persona_id: normalized.persona_id || null,
      model_name: String(normalized.model_name || settings.defaultModel || config.modelName).trim(),
      system_prompt: String(normalized.system_prompt || "").trim(),
      first_utterance: String(normalized.first_utterance || "").trim(),
      context: String(normalized.context || "").trim(),
      temperature:
        normalized.temperature !== undefined && normalized.temperature !== ""
          ? Number(normalized.temperature)
          : settings.defaultTemperature ?? config.modelTemperature,
      max_tokens:
        normalized.max_tokens !== undefined && normalized.max_tokens !== ""
          ? Number(normalized.max_tokens)
          : settings.defaultMaxTokens ?? config.modelMaxTokens,
      tools: normalized.tools,
      orchestrators: normalized.orchestrators,
      is_demo: workspaceKey === "demo",
      created_at: now,
      updated_at: now,
    };
    ws.agents.unshift(record);
    saveStoreState();
    return { item: record, source_mode: "demo" };
  }
}

export async function updateAgent(id, updates, workspaceKey = "demo") {
  const normalized = {
    ...updates,
    ...(updates.tools !== undefined ? { tools: normalizeList(updates.tools) } : {}),
    ...(updates.orchestrators !== undefined ? { orchestrators: normalizeList(updates.orchestrators) } : {}),
  };
  try {
    const data = await callPythonService(`/agents/${encodeURIComponent(id)}`, { method: "PUT", body: normalized });
    return { item: data, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const idx = ws.agents.findIndex((a) => a.id === id);
    if (idx === -1) throw new HttpError(404, `Agent '${id}' not found.`);
    if (normalized.name !== undefined) {
      const nextName = String(normalized.name).trim();
      if (!nextName) throw new HttpError(400, "Agent name cannot be empty.");
      if (ws.agents.some((a) => a.id !== id && a.name.toLowerCase() === nextName.toLowerCase())) {
        throw new HttpError(409, `An agent named '${nextName}' already exists.`);
      }
    }
    if (normalized.persona_id && !ws.personas.some((p) => p.id === normalized.persona_id)) {
      throw new HttpError(400, `Referenced persona '${normalized.persona_id}' does not exist.`);
    }
    const existing = ws.agents[idx];
    ws.agents[idx] = {
      ...existing,
      name: normalized.name !== undefined ? String(normalized.name).trim() : existing.name,
      persona_id: normalized.persona_id !== undefined ? normalized.persona_id || null : existing.persona_id,
      model_name: normalized.model_name !== undefined ? String(normalized.model_name).trim() : existing.model_name,
      system_prompt:
        normalized.system_prompt !== undefined ? String(normalized.system_prompt).trim() : existing.system_prompt,
      first_utterance:
        normalized.first_utterance !== undefined ? String(normalized.first_utterance).trim() : existing.first_utterance,
      context: normalized.context !== undefined ? String(normalized.context).trim() : existing.context,
      temperature:
        normalized.temperature !== undefined && normalized.temperature !== ""
          ? Number(normalized.temperature)
          : existing.temperature,
      max_tokens:
        normalized.max_tokens !== undefined && normalized.max_tokens !== ""
          ? Number(normalized.max_tokens)
          : existing.max_tokens,
      tools: normalized.tools !== undefined ? normalized.tools : existing.tools,
      orchestrators: normalized.orchestrators !== undefined ? normalized.orchestrators : existing.orchestrators,
      id,
      updated_at: timestamp(),
    };
    saveStoreState();
    return { item: ws.agents[idx], source_mode: "demo" };
  }
}

export async function deleteAgent(id, workspaceKey = "demo") {
  try {
    await callPythonService(`/agents/${encodeURIComponent(id)}`, { method: "DELETE" });
    return { deleted: true, id, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const idx = ws.agents.findIndex((a) => a.id === id);
    if (idx === -1) throw new HttpError(404, `Agent '${id}' not found.`);
    ws.agents.splice(idx, 1);
    saveStoreState();
    return { deleted: true, id, source_mode: "demo" };
  }
}
