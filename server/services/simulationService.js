import { config } from "../config.js";
import { HttpError } from "../middleware/errorHandler.js";
import { getStoreState, getWorkspace, saveStoreState } from "../storage/persistentStore.js";
import { callPythonService } from "./pythonBridge.js";
import { DEMO_DISCLAIMER, makeId, timestamp } from "./studioStore.js";

function demoFallbackAllowed(err) {
  const settings = getStoreState().settings;
  const enabled = settings?.demoModeFallback ?? config.demoMode;
  return Boolean(enabled && err?.unavailable);
}

export async function listSimulations(workspaceKey = "demo") {
  try {
    return { items: await callPythonService("/simulations"), source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    return { items: getWorkspace(workspaceKey).simulations, source_mode: "demo" };
  }
}

export async function getSimulation(id, workspaceKey = "demo") {
  try {
    const item = await callPythonService(`/simulations/${encodeURIComponent(id)}`);
    return { item, source_mode: "sdialog" };
  } catch (err) {
    if (!demoFallbackAllowed(err)) throw err;
    const ws = getWorkspace(workspaceKey);
    const sim = ws.simulations.find((s) => s.id === id);
    if (!sim) throw new HttpError(404, `Simulation '${id}' not found.`);
    const conv = ws.conversations.find((c) => c.simulation_id === id);
    return {
      item: {
        ...sim,
        conversation_id: conv?.id || null,
        turns: conv?.turns || [],
        events: conv?.events || [],
      },
      source_mode: "demo",
    };
  }
}

export async function runSimulation(payload, workspaceKey = "demo") {
  const requestedMode = payload.mode || "auto";

  if (payload.agent_a_id === payload.agent_b_id) {
    throw new HttpError(400, "Agent A and Agent B must be distinct agents.");
  }

  // Explicit live mode NEVER falls back to demo data
  if (requestedMode === "sdialog") {
    const data = await callPythonService("/simulations", { method: "POST", body: payload });
    return { item: data, source_mode: data.mode || "sdialog" };
  }

  if (requestedMode === "auto") {
    try {
      const data = await callPythonService("/simulations", { method: "POST", body: payload });
      return { item: data, source_mode: data.mode || "sdialog" };
    } catch (err) {
      if (!demoFallbackAllowed(err)) throw err;
    }
  }

  const ws = getWorkspace(workspaceKey);
  const agentA = ws.agents.find((a) => a.id === payload.agent_a_id);
  const agentB = ws.agents.find((a) => a.id === payload.agent_b_id);
  if (!agentA || !agentB) {
    throw new HttpError(400, "Both agent_a_id and agent_b_id must reference existing agents.");
  }

  const personaA = ws.personas.find((p) => p.id === (payload.persona_a_id || agentA.persona_id)) || null;
  const personaB = ws.personas.find((p) => p.id === (payload.persona_b_id || agentB.persona_id)) || null;
  const maxTurns = Math.max(2, Math.min(Number(payload.max_turns || 6), 12));
  const circumstances = String(payload.context_circumstances || "General assistance inquiry").trim();
  const objective = String(payload.objective || "").trim();
  const orchestration = String(payload.orchestration || agentB.orchestrators?.[0] || "SimpleReflexOrchestrator").trim();
  const baseTs = Math.floor(Date.now() / 1000);

  const script = [
    { speaker: agentA.name, text: agentA.first_utterance || `Hi! I'm reaching out regarding: ${circumstances}.` },
    {
      speaker: agentB.name,
      text: `Hello! I'm ${personaB ? personaB.name : agentB.name}. Let's walk through "${circumstances}" step by step. Could you share your reference or account ID?`,
    },
    { speaker: agentA.name, text: "Sure, my reference ID is ACC-1042 and I'd like confirmation before we close this out." },
    {
      speaker: agentB.name,
      text: `Thank you for verifying ACC-1042. I have checked the record${objective ? ` toward "${objective}"` : ""}, applied the policy action, and logged a confirmation summary.`,
    },
    { speaker: agentA.name, text: "That resolves my question clearly. Could you summarize any next steps?" },
    { speaker: agentB.name, text: "You'll see the update within 3-5 business days. Feel free to reach out if anything else comes up." },
    { speaker: agentA.name, text: "Thanks for the clear timeline and help!" },
    { speaker: agentB.name, text: "You're welcome. Have a great rest of your day!" },
    { speaker: agentA.name, text: "One quick follow-up: is the confirmation ID saved in my history?" },
    { speaker: agentB.name, text: "Yes, ACC-1042 is recorded under your conversation history." },
    { speaker: agentA.name, text: "Perfect. Goodbye!" },
    { speaker: agentB.name, text: "Goodbye!" },
  ];

  const turns = script.slice(0, maxTurns);
  const callId = makeId("call");
  const events = [];
  turns.forEach((turn, idx) => {
    const ts = baseTs + idx * 4;
    if (idx === 3) {
      events.push({
        agent: agentB.name,
        action: "instruct",
        actionLabel: orchestration,
        content: `Confirm account verification before performing the requested action (demo rule).${objective ? ` Objective: ${objective}` : ""}`,
        timestamp: ts - 1,
      });
      events.push({
        agent: agentB.name,
        action: "tool",
        actionLabel: "call",
        content: {
          id: callId,
          name: agentB.tools?.[0] || "verify_account",
          args: { user_id: "ACC-1042" },
        },
        timestamp: ts - 1,
      });
      events.push({
        agent: agentB.name,
        action: "tool",
        actionLabel: "output",
        content: {
          call_id: callId,
          name: agentB.tools?.[0] || "verify_account",
          output: { user_id: "ACC-1042", verified: true },
        },
        timestamp: ts - 1,
      });
    }
    events.push({
      agent: turn.speaker,
      action: "utter",
      actionLabel: null,
      content: turn.text,
      timestamp: ts,
    });
  });

  const now = timestamp();
  const simId = makeId("sim");
  const convId = makeId("conv");

  const simulation = {
    id: simId,
    title: payload.title.trim(),
    agent_a_id: agentA.id,
    agent_b_id: agentB.id,
    persona_a_id: personaA?.id || null,
    persona_b_id: personaB?.id || null,
    model_provider: String(payload.model_provider || getStoreState().settings.defaultProvider || config.modelProvider),
    objective,
    orchestration,
    context_location: String(payload.context_location || "Web chat").trim(),
    context_environment: String(payload.context_environment || "Studio workspace").trim(),
    context_circumstances: circumstances,
    max_turns: maxTurns,
    seed: payload.seed !== undefined && payload.seed !== "" && payload.seed !== null ? Number(payload.seed) : 13,
    mode: "demo",
    status: "completed",
    error_message: null,
    created_at: now,
    completed_at: now,
  };
  ws.simulations.unshift(simulation);

  const conversation = {
    id: convId,
    simulation_id: simId,
    title: simulation.title,
    source_mode: "demo",
    personas: {
      [agentA.name]: personaA ? { name: personaA.name, role: personaA.role } : { name: agentA.name, role: "Simulated User" },
      [agentB.name]: personaB ? { name: personaB.name, role: personaB.role } : { name: agentB.name, role: "Assistant Agent" },
    },
    context: {
      location: simulation.context_location,
      environment: simulation.context_environment,
      circumstances: simulation.context_circumstances,
      objective: simulation.objective,
      orchestration: simulation.orchestration,
      seed: simulation.seed,
    },
    turns,
    events,
    notes: DEMO_DISCLAIMER,
    turn_count: turns.length,
    created_at: now,
    updated_at: now,
  };
  ws.conversations.unshift(conversation);
  saveStoreState();

  return {
    item: {
      ...simulation,
      conversation_id: convId,
      turns,
      events,
      personas: conversation.personas,
      context: conversation.context,
      disclaimer: DEMO_DISCLAIMER,
    },
    source_mode: "demo",
  };
}
