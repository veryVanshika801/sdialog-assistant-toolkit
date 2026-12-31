import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

import { createApp } from "../index.js";
import { setStoreFilePath } from "../storage/persistentStore.js";

let server;
let baseUrl;
let tmpDir;
let storeFile;
let demoToken;
let adminToken;

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sdialog-studio-test-"));
  storeFile = path.join(tmpDir, "studio_state.json");
  setStoreFilePath(storeFile);

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (tmpDir && fs.existsSync(tmpDir)) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

const authHeaders = (token) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
});

test("GET /api/health is public and reports python bridge status without secrets", async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, "ok");
  assert.equal(data.service, "sdialog-studio-server");
  assert.equal(typeof data.pythonService.reachable, "boolean");
  assert.equal(data.config.credentialsConfigured.openai, Boolean(process.env.OPENAI_API_KEY));
  assert.equal(data.config.OPENAI_API_KEY, undefined);
});

test("Protected API routes reject unauthenticated requests with 401", async () => {
  for (const endpoint of ["/api/agents", "/api/personas", "/api/conversations", "/api/evaluations", "/api/analytics", "/api/settings"]) {
    const res = await fetch(`${baseUrl}${endpoint}`);
    assert.equal(res.status, 401, `${endpoint} should require auth`);
  }
});

test("First-run setup creates scrypt-hashed local admin and locks setup afterwards", async () => {
  const statusRes = await fetch(`${baseUrl}/api/auth/status`);
  const statusData = await statusRes.json();
  assert.equal(statusData.setupRequired, true);

  const setupRes = await fetch(`${baseUrl}/api/auth/setup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "researcher@example.org",
      password: "secure-test-password-123",
      displayName: "Dr. Ada",
    }),
  });
  assert.equal(setupRes.status, 201);
  const setupData = await setupRes.json();
  assert.ok(setupData.token);
  assert.equal(setupData.user.workspaceKey, "workspace");
  adminToken = setupData.token;

  // Verify raw password is never stored on disk
  const rawDisk = fs.readFileSync(storeFile, "utf8");
  assert.equal(rawDisk.includes("secure-test-password-123"), false);
  assert.equal(rawDisk.includes(adminToken), false);

  // Setup must now reject duplicate attempts
  const retryRes = await fetch(`${baseUrl}/api/auth/setup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "other@example.org", password: "another-password" }),
  });
  assert.equal(retryRes.status, 409);

  // Login works with correct password and rejects wrong password
  const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "researcher@example.org", password: "wrong-password" }),
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "researcher@example.org", password: "secure-test-password-123" }),
  });
  assert.equal(goodLogin.status, 200);
});

test("Demo session is separated from authenticated workspace namespace", async () => {
  const demoRes = await fetch(`${baseUrl}/api/auth/demo`, { method: "POST" });
  assert.equal(demoRes.status, 200);
  const demoData = await demoRes.json();
  demoToken = demoData.token;
  assert.equal(demoData.user.accountType, "demo");
  assert.equal(demoData.user.workspaceKey, "demo");

  const demoAgents = await (await fetch(`${baseUrl}/api/agents`, { headers: { Authorization: `Bearer ${demoToken}` } })).json();
  const adminAgents = await (await fetch(`${baseUrl}/api/agents`, { headers: { Authorization: `Bearer ${adminToken}` } })).json();
  assert.ok(demoAgents.items.length >= 2);
  assert.equal(adminAgents.items.length, 0);

  // Verify analytics scorePercent matches underlying demo score (0.67 -> 67%, not 100%)
  const analytics = await (await fetch(`${baseUrl}/api/analytics`, { headers: { Authorization: `Bearer ${demoToken}` } })).json();
  const politeness = analytics.metricBreakdown.find((m) => m.metric === "Politeness Cue Ratio");
  assert.ok(politeness);
  assert.equal(politeness.avgScore, 0.67);
  assert.equal(politeness.scorePercent, 67);
  assert.equal(politeness.passRate, 100);
});

test("Agent and persona validation, GET /:id, persistence, and unlink-on-delete", async () => {
  const invalidAgent = await fetch(`${baseUrl}/api/agents`, {
    method: "POST",
    headers: authHeaders(adminToken),
    body: JSON.stringify({ name: "" }),
  });
  assert.equal(invalidAgent.status, 400);

  const personaRes = await fetch(`${baseUrl}/api/personas`, {
    method: "POST",
    headers: authHeaders(adminToken),
    body: JSON.stringify({ name: "Test Persona", role: "QA Analyst", age: 30 }),
  });
  assert.equal(personaRes.status, 201);
  const persona = (await personaRes.json()).item;

  const getPersonaRes = await fetch(`${baseUrl}/api/personas/${persona.id}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(getPersonaRes.status, 200);

  const badRefRes = await fetch(`${baseUrl}/api/agents`, {
    method: "POST",
    headers: authHeaders(adminToken),
    body: JSON.stringify({ name: "Orphan", model_name: "openai:gpt-4.1", persona_id: "missing_id" }),
  });
  assert.equal(badRefRes.status, 400);

  const agentRes = await fetch(`${baseUrl}/api/agents`, {
    method: "POST",
    headers: authHeaders(adminToken),
    body: JSON.stringify({
      name: "AnalystAgent",
      model_name: "openai:gpt-4.1",
      persona_id: persona.id,
      tools: "search, summarize",
    }),
  });
  assert.equal(agentRes.status, 201);
  const agent = (await agentRes.json()).item;

  // Duplicate name rejected
  const dupRes = await fetch(`${baseUrl}/api/agents`, {
    method: "POST",
    headers: authHeaders(adminToken),
    body: JSON.stringify({ name: "analystagent", model_name: "openai:gpt-4.1" }),
  });
  assert.equal(dupRes.status, 409);

  // Deleting persona unlinks referencing agent
  await fetch(`${baseUrl}/api/personas/${persona.id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const refreshedAgent = await (
    await fetch(`${baseUrl}/api/agents/${agent.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
  ).json();
  assert.equal(refreshedAgent.item.persona_id, null);

  // Force reload from disk to prove persistence
  setStoreFilePath(storeFile);
  const afterReload = await (
    await fetch(`${baseUrl}/api/agents/${agent.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
  ).json();
  assert.equal(afterReload.item.name, "AnalystAgent");
});

test("POST /api/simulations validates distinct agents and rejects unavailable live mode with 503", async () => {
  const sameAgentRes = await fetch(`${baseUrl}/api/simulations`, {
    method: "POST",
    headers: authHeaders(demoToken),
    body: JSON.stringify({
      title: "Self talk",
      agent_a_id: "agent_support",
      agent_b_id: "agent_support",
      mode: "demo",
    }),
  });
  assert.equal(sameAgentRes.status, 400);

  const liveRes = await fetch(`${baseUrl}/api/simulations`, {
    method: "POST",
    headers: authHeaders(demoToken),
    body: JSON.stringify({
      title: "Live check",
      agent_a_id: "agent_customer",
      agent_b_id: "agent_support",
      mode: "sdialog",
    }),
  });
  assert.equal(liveRes.status, 503);
});

test("End-to-end demo workflow: simulate, fetch sim/conv, evaluate, export, settings, cascade delete, logout", async () => {
  const simRes = await fetch(`${baseUrl}/api/simulations`, {
    method: "POST",
    headers: authHeaders(demoToken),
    body: JSON.stringify({
      title: "E2E Billing Check",
      agent_a_id: "agent_customer",
      agent_b_id: "agent_support",
      objective: "Verify before refund",
      orchestration: "SimpleReflexOrchestrator",
      max_turns: 4,
      mode: "demo",
    }),
  });
  assert.equal(simRes.status, 201);
  const sim = (await simRes.json()).item;
  assert.equal(sim.mode, "demo");
  assert.equal(sim.turns.length, 4);

  const getSimRes = await fetch(`${baseUrl}/api/simulations/${sim.id}`, {
    headers: { Authorization: `Bearer ${demoToken}` },
  });
  assert.equal(getSimRes.status, 200);

  const evalRes = await fetch(`${baseUrl}/api/evaluations`, {
    method: "POST",
    headers: authHeaders(demoToken),
    body: JSON.stringify({
      conversation_id: sim.conversation_id,
      metrics: ["lexical_stats", "turn_balance", "context_consistency"],
      mode: "demo",
    }),
  });
  assert.equal(evalRes.status, 201);
  const evalItems = (await evalRes.json()).items;
  assert.equal(evalItems.length, 3);
  assert.equal(evalItems[0].evaluation_kind, "computed");

  const getEvalRes = await fetch(`${baseUrl}/api/evaluations/${evalItems[0].id}`, {
    headers: { Authorization: `Bearer ${demoToken}` },
  });
  assert.equal(getEvalRes.status, 200);

  const exportRes = await fetch(`${baseUrl}/api/conversations/${sim.conversation_id}/export?format=json`, {
    headers: { Authorization: `Bearer ${demoToken}` },
  });
  assert.equal(exportRes.status, 200);
  const exported = await exportRes.json();
  assert.equal(exported.source_mode, "demo");

  const settingsRes = await fetch(`${baseUrl}/api/settings`, {
    method: "PUT",
    headers: authHeaders(demoToken),
    body: JSON.stringify({ defaultModel: "openai:gpt-4.1-mini", defaultTemperature: 0.5 }),
  });
  assert.equal(settingsRes.status, 200);
  const settingsData = await settingsRes.json();
  assert.equal(settingsData.settings.defaultModel, "openai:gpt-4.1-mini");

  // Delete conversation cascades evaluations
  const delConvRes = await fetch(`${baseUrl}/api/conversations/${sim.conversation_id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${demoToken}` },
  });
  assert.equal(delConvRes.status, 200);

  const remainingEvals = await (
    await fetch(`${baseUrl}/api/evaluations?conversation_id=${sim.conversation_id}`, {
      headers: { Authorization: `Bearer ${demoToken}` },
    })
  ).json();
  assert.equal(remainingEvals.items.length, 0);

  // Logout invalidates token
  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: "POST",
    headers: { Authorization: `Bearer ${demoToken}` },
  });
  assert.equal(logoutRes.status, 200);

  const afterLogout = await fetch(`${baseUrl}/api/agents`, {
    headers: { Authorization: `Bearer ${demoToken}` },
  });
  assert.equal(afterLogout.status, 401);
});
