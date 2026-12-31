import fs from "node:fs";
import path from "node:path";

import { config } from "../config.js";
import { createSeededDemoData } from "../services/studioStore.js";

let activeFilePath = config.dataFile;
let cachedState = null;

function createEmptyWorkspace() {
  return {
    personas: [],
    agents: [],
    simulations: [],
    conversations: [],
    evaluations: [],
  };
}

function createInitialState() {
  return {
    version: 2,
    auth: {
      admin: null,
      sessions: {},
    },
    settings: {
      defaultProvider: config.modelProvider,
      defaultModel: config.modelName,
      defaultTemperature: config.modelTemperature,
      defaultMaxTokens: config.modelMaxTokens,
      demoModeFallback: config.demoMode,
      updatedAt: new Date().toISOString(),
    },
    workspaces: {
      demo: createSeededDemoData(),
      workspace: createEmptyWorkspace(),
    },
  };
}

function normalizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== "object") return base;
  return {
    version: 2,
    auth: {
      admin: raw.auth?.admin || null,
      sessions: raw.auth?.sessions && typeof raw.auth.sessions === "object" ? raw.auth.sessions : {},
    },
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === "object" ? raw.settings : {}),
    },
    workspaces: {
      demo: {
        personas: Array.isArray(raw.workspaces?.demo?.personas)
          ? raw.workspaces.demo.personas
          : base.workspaces.demo.personas,
        agents: Array.isArray(raw.workspaces?.demo?.agents)
          ? raw.workspaces.demo.agents
          : base.workspaces.demo.agents,
        simulations: Array.isArray(raw.workspaces?.demo?.simulations)
          ? raw.workspaces.demo.simulations
          : base.workspaces.demo.simulations,
        conversations: Array.isArray(raw.workspaces?.demo?.conversations)
          ? raw.workspaces.demo.conversations
          : base.workspaces.demo.conversations,
        evaluations: Array.isArray(raw.workspaces?.demo?.evaluations)
          ? raw.workspaces.demo.evaluations
          : base.workspaces.demo.evaluations,
      },
      workspace: {
        personas: Array.isArray(raw.workspaces?.workspace?.personas)
          ? raw.workspaces.workspace.personas
          : [],
        agents: Array.isArray(raw.workspaces?.workspace?.agents)
          ? raw.workspaces.workspace.agents
          : [],
        simulations: Array.isArray(raw.workspaces?.workspace?.simulations)
          ? raw.workspaces.workspace.simulations
          : [],
        conversations: Array.isArray(raw.workspaces?.workspace?.conversations)
          ? raw.workspaces.workspace.conversations
          : [],
        evaluations: Array.isArray(raw.workspaces?.workspace?.evaluations)
          ? raw.workspaces.workspace.evaluations
          : [],
      },
    },
  };
}

export function setStoreFilePath(nextPath) {
  activeFilePath = path.resolve(nextPath);
  cachedState = null;
}

export function getStoreState() {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(activeFilePath)) {
      const content = fs.readFileSync(activeFilePath, "utf8");
      cachedState = normalizeState(JSON.parse(content));
      return cachedState;
    }
  } catch (err) {
    console.warn(`[SDialog Studio] Could not load state file ${activeFilePath}; initializing fresh state:`, err.message);
  }
  cachedState = createInitialState();
  saveStoreState();
  return cachedState;
}

export function saveStoreState() {
  if (!cachedState) return;
  const dir = path.dirname(activeFilePath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${activeFilePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(cachedState, null, 2), "utf8");
  fs.renameSync(tempPath, activeFilePath);
}

export function getWorkspace(workspaceKey = "demo") {
  const state = getStoreState();
  const safeKey = workspaceKey === "workspace" ? "workspace" : "demo";
  return state.workspaces[safeKey];
}

export function resetDemoWorkspace() {
  const state = getStoreState();
  state.workspaces.demo = createSeededDemoData();
  saveStoreState();
  return state.workspaces.demo;
}
