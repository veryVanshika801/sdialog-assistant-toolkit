import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { formatDate, formatScore, formatSourceMode } from "../src/utils/formatters.js";
import {
  validateAgentForm,
  validatePersonaForm,
  validateSimulationForm,
} from "../src/utils/validators.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_ROOT = path.resolve(__dirname, "..");

test("Agent form validator enforces required name, model, temperature, and max_tokens", () => {
  const empty = validateAgentForm({ name: "", model_name: "", temperature: 5, max_tokens: 4 });
  assert.ok(empty.name);
  assert.ok(empty.model_name);
  assert.ok(empty.temperature);
  assert.ok(empty.max_tokens);

  const valid = validateAgentForm({
    name: "SupportAgent",
    model_name: "openai:gpt-4.1",
    temperature: 0.7,
    max_tokens: 512,
  });
  assert.deepEqual(valid, {});
});

test("Persona form validator enforces required fields and integer age range", () => {
  const invalid = validatePersonaForm({ name: "", role: "", age: 200 });
  assert.ok(invalid.name);
  assert.ok(invalid.role);
  assert.ok(invalid.age);

  const valid = validatePersonaForm({ name: "Ava", role: "Support", age: 31 });
  assert.deepEqual(valid, {});
});

test("Simulation form validator rejects identical agents and invalid turn counts", () => {
  const same = validateSimulationForm({
    title: "Run",
    agent_a_id: "a1",
    agent_b_id: "a1",
    max_turns: 1,
  });
  assert.ok(same.agent_b_id);
  assert.ok(same.max_turns);

  const valid = validateSimulationForm({
    title: "Billing Run",
    agent_a_id: "a1",
    agent_b_id: "a2",
    max_turns: 6,
  });
  assert.deepEqual(valid, {});
});

test("Formatters display honest source modes, scores, and dates", () => {
  assert.equal(formatSourceMode("demo"), "Demo Data");
  assert.equal(formatSourceMode("sdialog"), "SDialog Live");
  assert.equal(formatScore(0.6666), "0.67");
  assert.equal(formatDate(""), "—");
});

test("Frontend routes protect /app behind RequireAuth and expose public homepage and login", () => {
  const appSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/App.jsx"), "utf8");
  assert.match(appSrc, /path="\/"\s+element=\{<HomePage \/>\}/);
  assert.match(appSrc, /path="\/login"\s+element=\{<LoginPage \/>\}/);
  assert.match(appSrc, /<RequireAuth>/);
  assert.match(appSrc, /path="\/app\/\*"/);

  const homeSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/pages/HomePage.jsx"), "utf8");
  assert.match(homeSrc, /Conversations,/);
  assert.match(homeSrc, /Try Demo/);
  assert.match(homeSrc, /Explore Studio/);
  assert.match(homeSrc, /Agent Builder/);
  assert.match(homeSrc, /Persona Management/);
  assert.match(homeSrc, /Multi-Agent Simulation/);
  assert.match(homeSrc, /Dialogue Orchestration/);
  assert.match(homeSrc, /Conversation Library/);
  assert.match(homeSrc, /Evaluation Engine/);
  assert.match(homeSrc, /Analytics/);
  assert.match(homeSrc, /Model Integration/);

  const loginSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/pages/LoginPage.jsx"), "utf8");
  assert.match(loginSrc, /Continue with Demo Account/);
  assert.match(loginSrc, /Back to homepage/);
  assert.match(loginSrc, /showPassword/);
});

test("API client stores Bearer token strictly in memory (never localStorage/sessionStorage)", () => {
  const apiSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/services/api.js"), "utf8");
  const codeOnly = apiSrc.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.equal(codeOnly.includes("localStorage"), false);
  assert.equal(codeOnly.includes("sessionStorage"), false);
  assert.match(codeOnly, /Authorization.*Bearer/);
  assert.match(codeOnly, /response\.status === 401/);
});

test("All referenced homepage and login image assets exist in frontend/public/assets", () => {
  const requiredAssets = [
    "studio_hero_agents.jpg",
    "login_workspace_visual.jpg",
    "workflow_orchestration_art.jpg",
    "simulation_blocks_banner.jpg",
  ];
  for (const file of requiredAssets) {
    assert.ok(
      fs.existsSync(path.join(FRONTEND_ROOT, "public/assets", file)),
      `Missing asset: ${file}`
    );
  }
});
