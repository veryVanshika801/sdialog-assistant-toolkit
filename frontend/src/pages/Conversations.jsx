import { useMemo, useState } from "react";
import { Download, Trash2 } from "lucide-react";

import ConfirmDialog from "../components/ConfirmDialog";
import ConversationPanel from "../components/ConversationPanel";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import { useApi } from "../hooks/useApi";
import { conversationService } from "../services/conversationService";
import { formatDate, formatSourceMode } from "../utils/formatters";

export default function Conversations() {
  const { data, loading, error, reload } = useApi(() => conversationService.list(), []);
  const [selectedId, setSelectedId] = useState(null);
  const [modeFilter, setModeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionError, setActionError] = useState(null);

  const items = data?.items || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((conv) => {
      if (modeFilter !== "all" && conv.source_mode !== modeFilter) return false;
      if (!q) return true;
      return conv.title.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortBy === "oldest") return String(a.created_at || "").localeCompare(String(b.created_at || ""));
      if (sortBy === "turns") return (b.turn_count || b.turns?.length || 0) - (a.turn_count || a.turns?.length || 0);
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    });
  }, [items, modeFilter, search, sortBy]);

  const selected = useMemo(() => {
    if (!filtered.length) return null;
    return filtered.find((c) => c.id === selectedId) || filtered[0];
  }, [filtered, selectedId]);

  const handleExport = async (conv, format) => {
    setActionError(null);
    try {
      const content = await conversationService.exportContent(conv.id, format);
      const blob = new Blob([content], {
        type: format === "txt" ? "text/plain;charset=utf-8" : "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${conv.id}.${format}`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await conversationService.remove(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setActionError(err.message);
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingState label="Loading conversations…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Conversations</h1>
          <p className="mt-1 text-sm text-ink-muted">
            View and explore conversations created during simulations.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-sidebar p-1">
          {[
            { key: "all", label: "All" },
            { key: "demo", label: "Demo Data" },
            { key: "sdialog", label: "SDialog Live" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setModeFilter(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                modeFilter === tab.key
                  ? "bg-white text-ink shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {actionError ? <ErrorState message={actionError} /> : null}

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search conversations"
          placeholder="Search conversations by title…"
          className="studio-input max-w-md flex-1"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Sort conversations"
          className="studio-input w-44"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="turns">Most turns</option>
        </select>
      </div>

      {!filtered.length ? (
        <EmptyState
          title="No stored conversations"
          description="Run a simulation to store your first transcript here."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="studio-card divide-y divide-hairline overflow-hidden lg:col-span-4">
            {filtered.map((conv) => {
              const active = selected?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedId(conv.id)}
                  className={`block w-full px-4 py-3.5 text-left transition-colors ${
                    active ? "bg-accent-soft" : "bg-white hover:bg-canvas"
                  }`}
                >
                  <div className="truncate text-sm font-semibold text-ink">{conv.title}</div>
                  <div className="mt-1 text-xs text-ink-subtle tabular-nums">
                    {formatSourceMode(conv.source_mode)} · {conv.turn_count || conv.turns?.length || 0} turns ·{" "}
                    {formatDate(conv.created_at)}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-4 lg:col-span-8">
            {selected ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExport(selected, "json")}
                    className="btn-secondary text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport(selected, "txt")}
                    className="btn-secondary text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selected)}
                    className="btn-secondary text-xs text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
                <ConversationPanel conversation={selected} />
              </>
            ) : null}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete conversation "${deleteTarget?.title || ""}"?`}
        description="This permanently removes the transcript and any linked evaluations from this workspace."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
