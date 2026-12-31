import { Pencil, Trash2 } from "lucide-react";

export default function AgentCard({ agent, personaName, onEdit, onDelete }) {
  return (
    <article className="studio-card flex flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-semibold text-ink">
              {agent.name}
            </h3>
            <p className="mt-1 text-xs text-ink-subtle">
              <span>{agent.model_name}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{personaName || "No persona linked"}</span>
              {agent.is_demo ? (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>Demo</span>
                </>
              ) : null}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(agent)}
              aria-label={`Edit ${agent.name}`}
              className="rounded-md p-1.5 text-ink-muted hover:bg-sidebar hover:text-ink"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(agent)}
              aria-label={`Delete ${agent.name}`}
              className="rounded-md p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {agent.system_prompt || "No custom system instruction configured."}
        </p>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-hairline pt-4 text-xs">
        <div>
          <dt className="text-ink-subtle">Temperature</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink tabular-nums">
            {Number(agent.temperature ?? 0.7).toFixed(2)}
          </dd>
        </div>
        <div>
          <dt className="text-ink-subtle">Max tokens</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink tabular-nums">
            {agent.max_tokens ?? 512}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-ink-subtle">Tools</dt>
          <dd className="mt-0.5 text-ink-muted">
            {agent.tools?.length ? agent.tools.join(", ") : "None attached"}
          </dd>
        </div>
        {agent.orchestrators?.length ? (
          <div className="col-span-2">
            <dt className="text-ink-subtle">Orchestrators</dt>
            <dd className="mt-0.5 text-ink-muted">{agent.orchestrators.join(", ")}</dd>
          </div>
        ) : null}
      </dl>
    </article>
  );
}
