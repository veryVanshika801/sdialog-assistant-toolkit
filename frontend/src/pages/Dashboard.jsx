import { Link } from "react-router-dom";
import { ArrowRight, Compass } from "lucide-react";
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
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import MetricCard from "../components/MetricCard";
import WelcomeWalkthrough from "../components/WelcomeWalkthrough";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { getAnalytics } from "../services/api";
import { formatDate } from "../utils/formatters";

function CustomScoreTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-hairline bg-white px-3.5 py-2.5 text-xs shadow-soft">
      <div className="font-semibold text-ink">{row.metric}</div>
      <div className="mt-1 tabular-nums text-ink-muted">
        Average score: <span className="font-semibold text-accent">{row.scorePercent}%</span> (raw {row.avgScore.toFixed(2)} / 1.00)
      </div>
      <div className="mt-0.5 tabular-nums text-ink-subtle">
        Checks passed: {row.passed} of {row.runs} ({row.passRate}% pass rate)
      </div>
    </div>
  );
}

export default function Dashboard({ showGuide = true, onDismissGuide, onOpenGuide }) {
  const { health } = useAppContext();
  const { user, isDemo } = useAuth();
  const { data, loading, error, reload } = useApi(() => getAnalytics(), [user?.id]);

  if (loading) return <LoadingState label="Loading your workspace…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const summary = data?.summary || {};
  const metricBreakdown = data?.metricBreakdown || [];
  // Plot actual average scores (0-100%) for ratio checks so 0.67 shows as 67%, not 100%
  const ratioChartData = metricBreakdown.filter((m) => m.isRatio && m.scorePercent !== null);
  const recentActivity = data?.recentActivity || [];
  const pythonReachable = Boolean(health?.pythonService?.reachable);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Your workspace gives you an overview of your AI agents, conversations, and evaluation results.
          </p>
        </div>
        {!showGuide && onOpenGuide ? (
          <button
            type="button"
            onClick={onOpenGuide}
            className="btn-secondary text-xs"
          >
            <Compass className="h-3.5 w-3.5" />
            Show getting started guide
          </button>
        ) : null}
      </div>

      {!pythonReachable ? (
        <div className="rounded-2xl border border-violet-200 bg-accent-soft px-5 py-3.5 text-sm text-violet-950">
          Live SDialog execution is currently unavailable. You can still explore the interface using demo data.
          {isDemo ? " Sample conversations and scores shown here are built-in examples, not real AI outputs." : ""}
        </div>
      ) : null}

      {showGuide && onDismissGuide ? (
        <WelcomeWalkthrough onDismiss={onDismissGuide} />
      ) : null}

      <section className="studio-card-soft grid items-stretch overflow-hidden lg:grid-cols-12">
        <div className="flex flex-col justify-center p-7 lg:col-span-7 lg:p-9">
          <p className="text-xs font-medium text-accent">
            {isDemo
              ? "Demo Account · Using sample data (no API key needed)"
              : pythonReachable
              ? "Personal Workspace · Connected to live SDialog"
              : "Personal Workspace · Saved locally"}
          </p>
          <h2
            className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
            style={{ textWrap: "balance" }}
          >
            Welcome back, {user?.displayName || "Explorer"}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
            Build AI characters with different personalities, let them talk through real-world
            situations, and review simple checks to see how well each conversation went.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/app/simulation" className="btn-primary">
              Start a Conversation
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/app/agents" className="btn-secondary">
              View AI Agents
            </Link>
            <Link to="/app/conversations" className="btn-secondary">
              Read Saved Chats
            </Link>
          </div>
        </div>

        <div className="relative min-h-[220px] border-t border-hairline bg-[#F4F0FD] lg:col-span-5 lg:border-l lg:border-t-0">
          <img
            src="/assets/studio_hero_agents.jpg"
            alt="People arranging simple AI conversation building blocks on a board"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="AI agents"
          value={summary.agents ?? 0}
          caption={`Characters ready to chat (${summary.personas ?? 0} personalities created)`}
          helpText="Each agent is an AI character that can take part in a conversation, such as a customer or support helper."
        />
        <MetricCard
          label="Saved conversations"
          value={summary.conversations ?? 0}
          caption={`${summary.totalTurns ?? 0} total messages recorded`}
          helpText="Every conversation generated in Simulation is saved here so you can read or download it later."
        />
        <MetricCard
          label="Checks passed"
          value={`${summary.passRate ?? 0}%`}
          caption={`${summary.passedEvaluations ?? 0} of ${summary.evaluations ?? 0} checks met their minimum goal`}
          helpText="Shows how many checks passed their minimum rule. See the chart below for each check's exact average score."
        />
        <MetricCard
          label="Average chat length"
          value={`${summary.avgTurns ?? 0} msgs`}
          caption={`Across ${summary.simulations ?? 0} conversation runs`}
          helpText="The average number of back-and-forth messages exchanged in each saved conversation."
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ChartPanel
            title="Average evaluation score (0–100%)"
            subtitle="Shows the actual average score for each saved check (for example, 0.67 appears as 67%, not 100%). Hover over any bar for the raw score and pass count."
          >
            {ratioChartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratioChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E3F0" vertical={false} />
                  <XAxis dataKey="metric" tick={{ fontSize: 12, fill: "#4C4962" }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: "#4C4962" }} />
                  <Tooltip content={<CustomScoreTooltip />} />
                  <Bar dataKey="scorePercent" name="Average score (%)" fill="#6D28D9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-ink-subtle">
                Run an evaluation check to see scores here.
              </div>
            )}
          </ChartPanel>
        </div>

        <div className="studio-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h3 className="font-display text-base font-semibold text-ink">
              Recent activity
            </h3>
            <p className="mt-1 text-xs text-ink-subtle">
              Your latest saved chats and quality checks.
            </p>
            {recentActivity.length ? (
              <ul className="mt-4 divide-y divide-hairline text-sm">
                {recentActivity.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-ink">{item.title}</div>
                      <div className="mt-0.5 text-xs text-ink-subtle">{item.subtitle}</div>
                    </div>
                    <span className="shrink-0 text-xs text-ink-subtle tabular-nums">
                      {formatDate(item.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-ink-muted">
                No activity yet. Follow the getting started steps above to create your first character and conversation.
              </p>
            )}
          </div>

          <dl className="mt-5 space-y-2 border-t border-hairline pt-4 text-xs">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-subtle">Live Python connection</dt>
              <dd className={`font-medium ${pythonReachable ? "text-emerald-700" : "text-amber-700"}`}>
                {pythonReachable ? "Connected" : "Offline (using demo data)"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-subtle">Default AI model</dt>
              <dd className="font-mono text-ink">{health?.config?.modelName || "openai:gpt-4.1"}</dd>
            </div>
          </dl>
          <div className="mt-4">
            <Link to="/app/settings" className="text-sm font-medium text-accent hover:underline">
              Open workspace settings
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
