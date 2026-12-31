import { useState } from "react";
import { formatSourceMode } from "../utils/formatters";

export default function ConversationPanel({ conversation, showEventsToggle = true }) {
  const [showEvents, setShowEvents] = useState(true);

  if (!conversation) {
    return null;
  }

  const turns = conversation.turns || [];
  const events = conversation.events || [];
  const firstSpeaker = turns[0]?.speaker;

  return (
    <div className="studio-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold text-ink">{conversation.title}</h3>
          <p className="mt-1 text-xs text-ink-subtle">
            <span>{formatSourceMode(conversation.source_mode || conversation.mode)}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="tabular-nums">{turns.length} turns</span>
            {events.length ? (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="tabular-nums">{events.length} events</span>
              </>
            ) : null}
          </p>
        </div>
        {showEventsToggle && events.length > 0 ? (
          <button
            type="button"
            onClick={() => setShowEvents((prev) => !prev)}
            className="btn-secondary text-xs"
          >
            {showEvents ? "Hide events" : "Show events"}
          </button>
        ) : null}
      </div>

      {(conversation.notes || conversation.disclaimer) &&
      (conversation.source_mode === "demo" || conversation.mode === "demo") ? (
        <div className="mt-4 rounded-xl border border-violet-200 bg-accent-soft px-4 py-2.5 text-xs text-violet-950">
          {conversation.notes || conversation.disclaimer}
        </div>
      ) : null}

      <div className="mt-5 space-y-4">
        {turns.map((turn, index) => {
          const isFirst = turn.speaker === firstSpeaker;
          return (
            <div
              key={`${turn.speaker}-${index}`}
              className={`flex flex-col ${isFirst ? "items-start" : "items-end"}`}
            >
              <span className="mb-1 text-xs font-medium text-ink-subtle">
                {turn.speaker}
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Turn {index + 1}</span>
              </span>
              <div
                className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  isFirst
                    ? "bg-sidebar text-ink"
                    : "bg-accent text-white"
                }`}
              >
                {turn.text}
              </div>
            </div>
          );
        })}
      </div>

      {showEvents && events.length > 0 ? (
        <div className="mt-6 border-t border-hairline pt-5">
          <h4 className="font-display text-sm font-semibold text-ink">
            Behind the scenes (rules &amp; tools used)
          </h4>
          <p className="mt-0.5 text-xs text-ink-subtle">
            Shows which tools were called and which instructions guided the agents during this chat.
          </p>
          <div className="mt-3 space-y-2">
            {events
              .filter((ev) => ev.action !== "utter")
              .map((ev, i) => (
                <details
                  key={`${ev.action}-${i}`}
                  className="rounded-lg border border-hairline bg-canvas px-4 py-2.5 text-xs"
                >
                  <summary className="cursor-pointer font-medium text-ink">
                    {ev.agent} · {ev.action}
                    {ev.actionLabel ? ` (${ev.actionLabel})` : ""}
                  </summary>
                  <pre className="mt-2 overflow-x-auto font-mono text-xs text-ink-muted">
                    {typeof ev.content === "string"
                      ? ev.content
                      : JSON.stringify(ev.content, null, 2)}
                  </pre>
                </details>
              ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
