import HelpTip from "./HelpTip";

export default function SimulationControls({
  values,
  errors,
  agents,
  running,
  onChange,
  onSubmit,
  onReset,
}) {
  return (
    <form onSubmit={onSubmit} className="studio-card space-y-5 p-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">Set up a conversation</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Pick two AI agents, describe the situation, and start the chat. You can use Demo Mode anytime without an API key.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="sim-title" className="mb-1.5 block text-xs font-medium text-ink">
            Conversation title
          </label>
          <input
            id="sim-title"
            type="text"
            className="studio-input"
            value={values.title}
            onChange={(e) => onChange("title", e.target.value)}
            placeholder="e.g., Billing Refund Verification"
          />
          {errors.title ? <p className="mt-1 text-xs text-red-700">{errors.title}</p> : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sim-agent-a" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Agent A (speaks first)
              <HelpTip text="The AI character that starts the conversation (for example, a customer asking a question)." />
            </label>
            <select
              id="sim-agent-a"
              className="studio-input"
              value={values.agent_a_id}
              onChange={(e) => onChange("agent_a_id", e.target.value)}
            >
              <option value="">Select agent…</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.model_name})
                </option>
              ))}
            </select>
            {errors.agent_a_id ? (
              <p className="mt-1 text-xs text-red-700">{errors.agent_a_id}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="sim-agent-b" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Agent B (responds)
              <HelpTip text="The AI character that replies (for example, a polite customer support helper)." />
            </label>
            <select
              id="sim-agent-b"
              className="studio-input"
              value={values.agent_b_id}
              onChange={(e) => onChange("agent_b_id", e.target.value)}
            >
              <option value="">Select agent…</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.model_name})
                </option>
              ))}
            </select>
            {errors.agent_b_id ? (
              <p className="mt-1 text-xs text-red-700">{errors.agent_b_id}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sim-objective" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Goal (objective)
              <HelpTip text="What the agents should accomplish by the end of the chat, such as resolving a refund." />
            </label>
            <input
              id="sim-objective"
              type="text"
              className="studio-input"
              value={values.objective || ""}
              onChange={(e) => onChange("objective", e.target.value)}
              placeholder="e.g., Verify identity before refund"
            />
          </div>
          <div>
            <label htmlFor="sim-orchestration" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Flow rule (orchestration)
              <HelpTip text="Controls how agents interact with each other, like reminding a helper to check an account ID first." />
            </label>
            <input
              id="sim-orchestration"
              type="text"
              className="studio-input"
              value={values.orchestration || ""}
              onChange={(e) => onChange("orchestration", e.target.value)}
              placeholder="SimpleReflexOrchestrator"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sim-location" className="mb-1.5 block text-xs font-medium text-ink">
              Where it takes place
            </label>
            <input
              id="sim-location"
              type="text"
              className="studio-input"
              value={values.context_location}
              onChange={(e) => onChange("context_location", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="sim-environment" className="mb-1.5 block text-xs font-medium text-ink">
              Setting / channel
            </label>
            <input
              id="sim-environment"
              type="text"
              className="studio-input"
              value={values.context_environment}
              onChange={(e) => onChange("context_environment", e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="sim-circumstances" className="mb-1.5 block text-xs font-medium text-ink">
            Situation (what is happening?)
          </label>
          <textarea
            id="sim-circumstances"
            rows={2}
            className="studio-input"
            value={values.context_circumstances}
            onChange={(e) => onChange("context_circumstances", e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="sim-turns" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Max messages
              <HelpTip text="Stops the conversation after this many back-and-forth messages (between 2 and 30)." />
            </label>
            <input
              id="sim-turns"
              type="number"
              min={2}
              max={30}
              className="studio-input tabular-nums"
              value={values.max_turns}
              onChange={(e) => onChange("max_turns", e.target.value)}
            />
            {errors.max_turns ? (
              <p className="mt-1 text-xs text-red-700">{errors.max_turns}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="sim-seed" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Random seed
              <HelpTip text="A number that helps repeat the same setup consistently when testing live models." />
            </label>
            <input
              id="sim-seed"
              type="number"
              className="studio-input tabular-nums"
              value={values.seed}
              onChange={(e) => onChange("seed", e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="sim-mode" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Run mode
              <HelpTip text="Demo Mode uses sample data immediately. SDialog Live requires the external Python service." />
            </label>
            <select
              id="sim-mode"
              className="studio-input"
              value={values.mode}
              onChange={(e) => onChange("mode", e.target.value)}
            >
              <option value="auto">Auto (Live if online, else Demo)</option>
              <option value="demo">Demo Mode (sample data)</option>
              <option value="sdialog">SDialog Live (requires Python)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button type="submit" disabled={running} className="btn-primary">
          {running ? "Running conversation…" : "Run Conversation"}
        </button>
        <button type="button" onClick={onReset} className="btn-secondary">
          Reset
        </button>
      </div>
    </form>
  );
}
