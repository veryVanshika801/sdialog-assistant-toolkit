import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import ChartPanel from "../components/ChartPanel";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import MetricCard from "../components/MetricCard";
import { useApi } from "../hooks/useApi";
import { getAnalytics } from "../services/api";

export default function Analytics() {
  const { data, loading, error, reload } = useApi(() => getAnalytics(), []);

  if (loading) return <LoadingState label="Loading analytics…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const summary = data?.summary || {};
  const metricBreakdown = data?.metricBreakdown || [];
  const turnsByConversation = data?.turnsByConversation || [];
  const modeBreakdown = data?.modeBreakdown || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Analytics</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Explore useful statistics about your simulations and results.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Saved conversations"
          value={summary.conversations ?? 0}
          caption="Total chats stored in this workspace"
        />
        <MetricCard
          label="Total messages"
          value={summary.totalTurns ?? 0}
          caption="Back-and-forth lines spoken by agents"
        />
        <MetricCard
          label="Quality checks run"
          value={summary.evaluations ?? 0}
          caption="Individual evaluation scores recorded"
        />
        <MetricCard
          label="Checks passed"
          value={`${summary.passRate ?? 0}%`}
          caption={`${summary.passedEvaluations ?? 0} of ${summary.evaluations ?? 0} met their minimum goal`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartPanel
          title="Turns & events per conversation"
          subtitle="Comparing dialogue length with recorded orchestration/tool events"
        >
          {turnsByConversation.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={turnsByConversation} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E3F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#4C4962" }} />
                <YAxis tick={{ fontSize: 12, fill: "#4C4962" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="turns" name="Turns" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="events" name="Events" fill="#0891B2" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-ink-subtle">
              No conversations recorded yet.
            </div>
          )}
        </ChartPanel>

        <ChartPanel
          title="Conversations by data source"
          subtitle="Separating deterministic demo outputs from live SDialog runs"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={modeBreakdown} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E3F0" vertical={false} />
              <XAxis dataKey="mode" tick={{ fontSize: 12, fill: "#4C4962" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#4C4962" }} />
              <Tooltip />
              <Bar dataKey="count" name="Conversations" fill="#E07A5F" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>

      <div className="studio-card overflow-x-auto">
        <div className="border-b border-hairline px-5 py-4">
          <h3 className="font-display text-base font-semibold text-ink">
            Metric breakdown
          </h3>
        </div>
        {metricBreakdown.length ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-hairline text-xs font-medium text-ink-subtle">
                <th className="px-5 py-3">Check name</th>
                <th className="px-5 py-3 text-right">Runs</th>
                <th className="px-5 py-3 text-right">Average score</th>
                <th className="px-5 py-3 text-right">Passed minimum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {metricBreakdown.map((row) => (
                <tr key={row.metric} className="hover:bg-canvas/70">
                  <td className="px-5 py-3 font-medium text-ink">{row.metric}</td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">{row.runs}</td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">
                    {row.isRatio && row.scorePercent !== null
                      ? `${row.scorePercent.toFixed(0)}% (${row.avgScore.toFixed(2)})`
                      : row.avgScore.toFixed(2)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs tabular-nums">
                    {row.passed ?? 0}/{row.runs} ({row.passRate.toFixed(1)}%)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="px-5 py-6 text-sm text-ink-subtle">
            Run evaluations to populate metric statistics.
          </p>
        )}
      </div>
    </div>
  );
}
