import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import ChartPanel from "../components/ChartPanel";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import HelpTip from "../components/HelpTip";
import LoadingState from "../components/LoadingState";
import { useApi } from "../hooks/useApi";
import { apiRequest } from "../services/api";
import { conversationService } from "../services/conversationService";
import { evaluationService } from "../services/evaluationService";
import { formatDate, formatScore, formatSourceMode } from "../utils/formatters";

const METRIC_OPTIONS = [
  {
    id: "lexical_stats",
    label: "Average words per message",
    hint: "Counts how long messages are on average.",
  },
  {
    id: "turn_balance",
    label: "Fair chance to speak",
    hint: "Checks whether each agent gets a fair number of turns (speaker turn balance).",
  },
  {
    id: "politeness_check",
    label: "Polite wording check",
    hint: "Counts how many messages include polite phrases like please, thanks, or sorry.",
  },
  {
    id: "tool_sequence",
    label: "Tools used in order",
    hint: "See which tools were used and check if the expected ones ran (tool sequence trace).",
  },
  {
    id: "context_consistency",
    label: "Remembered the situation",
    hint: "Checks whether the conversation uses key words from the scenario (context consistency).",
  },
];

function EvalTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-xs shadow-soft">
      <div className="font-semibold text-ink">{row.fullName}</div>
      <div className="mt-1 tabular-nums text-ink-muted">
        Average score: <span className="font-semibold text-cyanBrand">{row.scorePercent}%</span> (raw {row.avgScore.toFixed(2)} / 1.00)
      </div>
      <div className="mt-0.5 tabular-nums text-ink-subtle">
        Passed minimum rule: {row.passed} of {row.total}
      </div>
    </div>
  );
}

export default function Evaluation() {
  const convApi = useApi(() => conversationService.list(), []);
  const evalApi = useApi(() => evaluationService.list(), []);

  const [conversationId, setConversationId] = useState("");
  const [selectedMetrics, setSelectedMetrics] = useState(METRIC_OPTIONS.map((m) => m.id));
  const [expectedTools, setExpectedTools] = useState("verify_account, refund");
  const [mode, setMode] = useState("auto");
  const [filterConv, setFilterConv] = useState("all");
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState(null);

  const conversations = convApi.data?.items || [];
  const allResults = evalApi.data?.items || [];

  useEffect(() => {
    if (conversations.length && !conversationId) {
      setConversationId(conversations[0].id);
    }
  }, [conversations, conversationId]);

  const results = useMemo(() => {
    if (filterConv === "all") return allResults;
    return allResults.filter((item) => item.conversation_id === filterConv);
  }, [allResults, filterConv]);

  // Plot real average score (0-100%) for 0..1 metrics so 0.67 shows as 67%, not 100%
  const chartData = useMemo(() => {
    const map = new Map();
    for (const r of results) {
      const score = Number(r.score || 0);
      const isRatio = !String(r.metric_name).toLowerCase().includes("words") && score >= 0 && score <= 1;
      if (!isRatio) continue;
      const entry = map.get(r.metric_name) || { metric: r.metric_name, total: 0, passed: 0, sum: 0 };
      entry.total += 1;
      entry.sum += score;
      if (r.passed) entry.passed += 1;
      map.set(r.metric_name, entry);
    }
    return Array.from(map.values()).map((e) => {
      const avgScore = e.sum / e.total;
      return {
        fullName: e.metric,
        metric: e.metric.length > 20 ? `${e.metric.slice(0, 19)}…` : e.metric,
        avgScore: Number(avgScore.toFixed(2)),
        scorePercent: Number((avgScore * 100).toFixed(1)),
        passed: e.passed,
        total: e.total,
      };
    });
  }, [results]);

  const toggleMetric = (id) => {
    setSelectedMetrics((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleRunEvaluation = async (e) => {
    e.preventDefault();
    if (!conversationId) {
      setRunError("Select a conversation to check.");
      return;
    }
    if (!selectedMetrics.length) {
      setRunError("Choose at least one check to run.");
      return;
    }
    setRunning(true);
    setRunError(null);
    try {
      await evaluationService.run({
        conversation_id: conversationId,
        metrics: selectedMetrics,
        expected_tools: expectedTools
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        mode,
      });
      await evalApi.reload();
    } catch (err) {
      setRunError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleDeleteEval = async (id) => {
    setRunError(null);
    try {
      await apiRequest(`/evaluations/${encodeURIComponent(id)}`, { method: "DELETE" });
      await evalApi.reload();
    } catch (err) {
      setRunError(err.message);
    }
  };

  if (convApi.loading || evalApi.loading) return <LoadingState label="Loading evaluation…" />;
  if (convApi.error) return <ErrorState message={convApi.error} onRetry={convApi.reload} />;
  if (evalApi.error) return <ErrorState message={evalApi.error} onRetry={evalApi.reload} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Evaluation</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Check how well your conversations performed. These checks help you see if agents stayed polite, balanced, and followed your rules.
        </p>
      </div>

      <form onSubmit={handleRunEvaluation} className="studio-card space-y-5 p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="eval-conv" className="mb-1.5 block text-xs font-medium text-ink">
              Conversation to check
            </label>
            <select
              id="eval-conv"
              className="studio-input"
              value={conversationId}
              onChange={(e) => setConversationId(e.target.value)}
            >
              <option value="">Select conversation…</option>
              {conversations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="eval-tools" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Expected tools (comma-separated)
              <HelpTip text="Optional tool names you expected the agent to use during the chat, such as verify_account and refund." />
            </label>
            <input
              id="eval-tools"
              className="studio-input font-mono text-xs"
              value={expectedTools}
              onChange={(e) => setExpectedTools(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="eval-mode" className="mb-1.5 flex items-center text-xs font-medium text-ink">
              Run mode
              <HelpTip text="Demo checks run simple local calculations with no AI API needed. Live SDialog evaluators require the Python service." />
            </label>
            <select
              id="eval-mode"
              className="studio-input"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="auto">Auto (Live if online, else Demo)</option>
              <option value="demo">Demo checks (local sample rules)</option>
              <option value="sdialog">SDialog evaluators (Python)</option>
            </select>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-medium text-ink">Choose which checks to run</legend>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {METRIC_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-hairline px-3.5 py-2.5 text-xs text-ink hover:bg-canvas"
              >
                <input
                  type="checkbox"
                  checked={selectedMetrics.includes(opt.id)}
                  onChange={() => toggleMetric(opt.id)}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-accent focus:ring-accent"
                />
                <span>
                  <span className="block font-medium text-ink">{opt.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-subtle">
                    {opt.hint}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {runError ? <ErrorState message={runError} /> : null}

        <button type="submit" disabled={running} className="btn-primary">
          {running ? "Running checks…" : "Run Checks"}
        </button>
      </form>

      {chartData.length ? (
        <ChartPanel
          title="Average score per check (0–100%)"
          subtitle="Matches the stored check scores directly (for example, 0.67 is shown as 67%, not 100%). Word-count averages appear in the table below."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E3F0" vertical={false} />
              <XAxis dataKey="metric" tick={{ fontSize: 12, fill: "#4C4962" }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: "#4C4962" }} />
              <Tooltip content={<EvalTooltip />} />
              <Bar dataKey="scorePercent" name="Average score (%)" fill="#0891B2" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-ink">Saved check results</h2>
        <select
          aria-label="Filter evaluations by conversation"
          className="studio-input w-64"
          value={filterConv}
          onChange={(e) => setFilterConv(e.target.value)}
        >
          <option value="all">All conversations</option>
          {conversations.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {results.length ? (
        <div className="studio-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-hairline text-xs font-medium text-ink-subtle">
                <th className="px-5 py-3">Check name</th>
                <th className="px-5 py-3">Data source</th>
                <th className="px-5 py-3 text-right">Score</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">What we found</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {results.map((item) => (
                <tr key={item.id} className="hover:bg-canvas/70">
                  <td className="px-5 py-3 font-medium text-ink whitespace-nowrap">
                    {item.metric_name}
                  </td>
                  <td className="px-5 py-3 text-xs text-ink-muted whitespace-nowrap">
                    {formatSourceMode(item.source_mode)} · {item.evaluation_kind === "llm_judge" ? "AI judge" : "Local calculation"}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs text-ink tabular-nums whitespace-nowrap">
                    {formatScore(item.score)}
                  </td>
                  <td className="px-5 py-3 text-xs font-medium whitespace-nowrap">
                    <span className={item.passed ? "text-emerald-700" : "text-red-700"}>
                      {item.passed ? "Passed" : "Needs attention"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-ink-muted max-w-sm">
                    {item.reason}
                  </td>
                  <td className="px-5 py-3 text-xs text-ink-subtle whitespace-nowrap tabular-nums">
                    {formatDate(item.created_at)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteEval(item.id)}
                      aria-label={`Delete evaluation ${item.metric_name}`}
                      className="rounded-lg p-1.5 text-ink-subtle hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="No evaluation results yet"
          description="Pick a conversation above and click Run Checks to see how well it went."
        />
      )}
    </div>
  );
}
