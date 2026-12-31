import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import AgentCard from "../components/AgentCard";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import HelpTip from "../components/HelpTip";
import LoadingState from "../components/LoadingState";
import { useAppContext } from "../context/AppContext";
import { agentService } from "../services/agentService";
import { validateAgentForm } from "../utils/validators";

const EMPTY_FORM = {
  name: "",
  persona_id: "",
  model_name: "openai:gpt-4.1",
  system_prompt: "",
  first_utterance: "",
  temperature: 0.7,
  max_tokens: 512,
  tools: "",
  orchestrators: "",
};

export default function Agents() {
  const { agents, personas, loading, bootError, refreshAll } = useAppContext();
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const personaMap = useMemo(
    () => new Map(personas.map((p) => [p.id, p.name])),
    [personas]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.model_name.toLowerCase().includes(q) ||
        (a.system_prompt || "").toLowerCase().includes(q)
    );
  }, [agents, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setSubmitError(null);
    setShowForm(true);
  };

  const openEdit = (agent) => {
    setEditingId(agent.id);
    setForm({
      name: agent.name || "",
      persona_id: agent.persona_id || "",
      model_name: agent.model_name || "openai:gpt-4.1",
      system_prompt: agent.system_prompt || "",
      first_utterance: agent.first_utterance || "",
      temperature: agent.temperature ?? 0.7,
      max_tokens: agent.max_tokens ?? 512,
      tools: (agent.tools || []).join(", "),
      orchestrators: (agent.orchestrators || []).join(", "),
    });
    setFormErrors({});
    setSubmitError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateAgentForm(form);
    if (Object.keys(errs).length) {
      setFormErrors(errs);
      return;
    }
    setSaving(true);
    setSubmitError(null);
    try {
      const payload = {
        ...form,
        temperature: Number(form.temperature),
        max_tokens: Number(form.max_tokens),
        persona_id: form.persona_id || null,
      };
      if (editingId) {
        await agentService.updateAgent(editingId, payload);
      } else {
        await agentService.createAgent(payload);
      }
      setShowForm(false);
      await refreshAll();
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await agentService.deleteAgent(deleteTarget.id);
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      setSubmitError(err.message);
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingState label="Loading agents…" />;
  if (bootError) return <ErrorState message={bootError} onRetry={refreshAll} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Agents</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Create and manage the AI characters that take part in conversations.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Agent
        </button>
      </div>

      {submitError ? <ErrorState message={submitError} /> : null}

      {showForm ? (
        <form onSubmit={handleSubmit} className="studio-card space-y-4 p-6">
          <h2 className="font-display text-lg font-semibold text-ink">
            {editingId ? "Edit Agent" : "Create Agent"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="agent-name" className="mb-1 block text-xs font-medium text-ink">
                Name
              </label>
              <input
                id="agent-name"
                className="studio-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              {formErrors.name ? <p className="mt-1 text-xs text-red-700">{formErrors.name}</p> : null}
            </div>

            <div>
              <label htmlFor="agent-model" className="mb-1 flex items-center text-xs font-medium text-ink">
                Model identifier
                <HelpTip text="Tells live SDialog which AI model to use (for example openai:gpt-4.1). Not needed in Demo Mode." />
              </label>
              <input
                id="agent-model"
                className="studio-input font-mono text-xs"
                placeholder="openai:gpt-4.1"
                value={form.model_name}
                onChange={(e) => setForm({ ...form, model_name: e.target.value })}
              />
              {formErrors.model_name ? (
                <p className="mt-1 text-xs text-red-700">{formErrors.model_name}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="agent-persona" className="mb-1 flex items-center text-xs font-medium text-ink">
                Personality (persona)
                <HelpTip text="Choose a persona to give this AI character a consistent role, tone, and set of rules." />
              </label>
              <select
                id="agent-persona"
                className="studio-input"
                value={form.persona_id}
                onChange={(e) => setForm({ ...form, persona_id: e.target.value })}
              >
                <option value="">None</option>
                {personas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="agent-temp" className="mb-1 flex items-center text-xs font-medium text-ink">
                Temperature (0–2)
                <HelpTip text="Controls creativity. Lower values (0.2) give steady, focused answers; higher values (1.0+) sound more varied." />
              </label>
              <input
                id="agent-temp"
                type="number"
                step="0.1"
                min="0"
                max="2"
                className="studio-input tabular-nums"
                value={form.temperature}
                onChange={(e) => setForm({ ...form, temperature: e.target.value })}
              />
              {formErrors.temperature ? (
                <p className="mt-1 text-xs text-red-700">{formErrors.temperature}</p>
              ) : null}
            </div>
            <div>
              <label htmlFor="agent-tokens" className="mb-1 flex items-center text-xs font-medium text-ink">
                Max tokens
                <HelpTip text="Limits how long one reply can be. Roughly 100 tokens equals about 75 English words." />
              </label>
              <input
                id="agent-tokens"
                type="number"
                className="studio-input tabular-nums"
                value={form.max_tokens}
                onChange={(e) => setForm({ ...form, max_tokens: e.target.value })}
              />
              {formErrors.max_tokens ? (
                <p className="mt-1 text-xs text-red-700">{formErrors.max_tokens}</p>
              ) : null}
            </div>
          </div>

          <div>
            <label htmlFor="agent-prompt" className="mb-1 flex items-center text-xs font-medium text-ink">
              Instructions (what this agent should do)
              <HelpTip text="Plain-English directions describing the agent's job, such as helping customers politely." />
            </label>
            <textarea
              id="agent-prompt"
              rows={2}
              className="studio-input"
              placeholder="e.g., Help customers with billing questions politely and check their account ID first."
              value={form.system_prompt}
              onChange={(e) => setForm({ ...form, system_prompt: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="agent-tools" className="mb-1 flex items-center text-xs font-medium text-ink">
                Tools (optional, comma-separated)
                <HelpTip text="Names of helper actions this agent can call during a chat, like verify_account or refund." />
              </label>
              <input
                id="agent-tools"
                className="studio-input"
                placeholder="verify_account, refund"
                value={form.tools}
                onChange={(e) => setForm({ ...form, tools: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="agent-orch" className="mb-1 flex items-center text-xs font-medium text-ink">
                Flow rules / orchestrators (optional)
                <HelpTip text="Rules that control how this agent behaves or responds at specific moments in the chat." />
              </label>
              <input
                id="agent-orch"
                className="studio-input"
                placeholder="SimpleReflexOrchestrator"
                value={form.orchestrators}
                onChange={(e) => setForm({ ...form, orchestrators: e.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving…" : editingId ? "Save Changes" : "Create Agent"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <div>
        <input
          type="search"
          aria-label="Filter agents"
          placeholder="Search agents by name, model, or instruction…"
          className="studio-input max-w-md"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              personaName={personaMap.get(agent.persona_id)}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No agents match your search"
          description="Adjust the filter or create a new conversational agent."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              New Agent
            </button>
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete agent "${deleteTarget?.name || ""}"?`}
        description="This removes the agent configuration from the active store."
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
