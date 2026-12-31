import { useEffect, useState } from "react";

import ConfirmDialog from "../components/ConfirmDialog";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import { settingsService } from "../services/settingsService";

const PROVIDERS = ["openai", "anthropic", "google", "azure", "aws", "ollama", "huggingface"];

export default function Settings() {
  const { refreshAll } = useAppContext();
  const { isDemo } = useAuth();
  const [data, setData] = useState(null);
  const [form, setForm] = useState({
    defaultProvider: "openai",
    defaultModel: "openai:gpt-4.1",
    defaultTemperature: 0.7,
    defaultMaxTokens: 512,
    demoModeFallback: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await settingsService.get();
      setData(res);
      setForm({
        defaultProvider: res.settings?.defaultProvider || "openai",
        defaultModel: res.settings?.defaultModel || "openai:gpt-4.1",
        defaultTemperature: res.settings?.defaultTemperature ?? 0.7,
        defaultMaxTokens: res.settings?.defaultMaxTokens ?? 512,
        demoModeFallback: Boolean(res.settings?.demoModeFallback),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await settingsService.update({
        ...form,
        defaultTemperature: Number(form.defaultTemperature),
        defaultMaxTokens: Number(form.defaultMaxTokens),
      });
      setData((prev) => ({ ...prev, settings: res.settings, config: res.config }));
      setMessage("Workspace defaults saved to persistent storage.");
      await refreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    setConfirmReset(false);
    setMessage(null);
    setError(null);
    try {
      await authService.resetDemo();
      await refreshAll();
      setMessage("Demo workspace data restored to default sample records.");
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState label="Loading workspace settings…" />;
  if (error && !data) return <ErrorState message={error} onRetry={loadSettings} />;

  const cfg = data?.config || {};
  const py = data?.pythonService || {};
  const creds = cfg.credentialsConfigured || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Settings</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage your workspace preferences. API keys stay safely on the server and are never shown in your browser.
          </p>
        </div>
        <button type="button" onClick={loadSettings} className="btn-secondary">
          Refresh Status
        </button>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {message}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="studio-card p-6">
          <h2 className="font-display text-base font-semibold text-ink">
            Python SDialog bridge
          </h2>
          {!py.reachable ? (
            <p className="mt-2 rounded-xl border border-violet-200 bg-accent-soft px-3.5 py-2 text-xs leading-relaxed text-violet-950">
              Live SDialog execution is currently unavailable. You can still explore the interface using demo data.
            </p>
          ) : null}
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4 border-b border-hairline pb-2.5">
              <dt className="text-ink-subtle">Target URL</dt>
              <dd className="font-mono text-xs text-ink">{py.url || cfg.pythonServiceUrl}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-b border-hairline pb-2.5">
              <dt className="text-ink-subtle">Connection</dt>
              <dd className={`font-medium ${py.reachable ? "text-emerald-700" : "text-amber-700"}`}>
                {py.reachable ? "Reachable" : "Unavailable"}
              </dd>
            </div>
            {py.error ? (
              <div className="flex items-center justify-between gap-4 border-b border-hairline pb-2.5">
                <dt className="text-ink-subtle">Last probe error</dt>
                <dd className="text-right text-xs text-red-700">{py.error}</dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-4 border-b border-hairline pb-2.5">
              <dt className="text-ink-subtle">Storage engine</dt>
              <dd className="font-mono text-xs text-ink">{cfg.storageEngine || "json-file-persistent"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-subtle">Authentication mode</dt>
              <dd className="font-mono text-xs text-ink">{cfg.authMode || "local-claim-or-demo"}</dd>
            </div>
          </dl>
        </section>

        <form onSubmit={handleSave} className="studio-card space-y-4 p-6">
          <h2 className="font-display text-base font-semibold text-ink">
            Default model configuration
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-provider" className="mb-1 block text-xs font-medium text-ink">
                Provider
              </label>
              <select
                id="set-provider"
                className="studio-input"
                value={form.defaultProvider}
                onChange={(e) => setForm({ ...form, defaultProvider: e.target.value })}
              >
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="set-model" className="mb-1 block text-xs font-medium text-ink">
                Default model
              </label>
              <input
                id="set-model"
                className="studio-input font-mono text-xs"
                value={form.defaultModel}
                onChange={(e) => setForm({ ...form, defaultModel: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-temp" className="mb-1 block text-xs font-medium text-ink">
                Temperature (0–2)
              </label>
              <input
                id="set-temp"
                type="number"
                step="0.1"
                min="0"
                max="2"
                className="studio-input tabular-nums"
                value={form.defaultTemperature}
                onChange={(e) => setForm({ ...form, defaultTemperature: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="set-tokens" className="mb-1 block text-xs font-medium text-ink">
                Max tokens
              </label>
              <input
                id="set-tokens"
                type="number"
                min="16"
                max="32768"
                className="studio-input tabular-nums"
                value={form.defaultMaxTokens}
                onChange={(e) => setForm({ ...form, defaultMaxTokens: e.target.value })}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-ink-muted">
            <input
              type="checkbox"
              checked={form.demoModeFallback}
              onChange={(e) => setForm({ ...form, demoModeFallback: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-accent focus:ring-accent"
            />
            Allow labelled Demo Mode fallback when Python service is offline
          </label>

          <div className="pt-1">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving…" : "Save Preferences"}
            </button>
          </div>
        </form>
      </div>

      <section className="studio-card p-6">
        <h2 className="font-display text-base font-semibold text-ink">
          Server-side provider credentials
        </h2>
        <p className="mt-1 text-xs text-ink-muted">
          Presence indicator only. Configure secrets via server environment variables matching{" "}
          <code className="font-mono">.env.example</code>.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(creds).map(([provider, configured]) => (
            <div
              key={provider}
              className="flex items-center justify-between rounded-xl border border-hairline px-4 py-2.5 text-sm"
            >
              <span className="capitalize text-ink">{provider}</span>
              <span className={`text-xs font-medium ${configured ? "text-emerald-700" : "text-ink-subtle"}`}>
                {configured ? "Configured" : "Not set"}
              </span>
            </div>
          ))}
        </div>
      </section>

      {isDemo ? (
        <section className="studio-card flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Reset demo workspace
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Restore the default seeded sample personas, agents, conversation, and evaluations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="btn-secondary text-red-700 hover:bg-red-50"
          >
            Reset Demo Data
          </button>
        </section>
      ) : null}

      <ConfirmDialog
        open={confirmReset}
        title="Reset demo workspace data?"
        description="Any custom agents, personas, or simulations created in the Demo Account will be replaced with the original sample dataset."
        onConfirm={handleResetDemo}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
