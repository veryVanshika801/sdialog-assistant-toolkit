import { Pencil, Trash2 } from "lucide-react";

export default function PersonaCard({ persona, onEdit, onDelete }) {
  const details = [
    persona.age ? `${persona.age} yrs` : null,
    persona.gender || null,
    persona.language || "English",
    persona.is_demo ? "Demo" : null,
  ].filter(Boolean);

  return (
    <article className="studio-card flex flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-semibold text-ink">
              {persona.name}
            </h3>
            <p className="mt-1 text-xs text-ink-subtle">
              {persona.role}
              {details.length ? ` · ${details.join(" · ")}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(persona)}
              aria-label={`Edit ${persona.name}`}
              className="rounded-md p-1.5 text-ink-muted hover:bg-sidebar hover:text-ink"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(persona)}
              aria-label={`Delete ${persona.name}`}
              className="rounded-md p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {persona.background || "No background notes provided."}
        </p>
      </div>

      <dl className="mt-5 space-y-2 border-t border-hairline pt-4 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-subtle">Style</dt>
          <dd className="text-right text-ink">{persona.communication_style || "Standard"}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-subtle">Politeness</dt>
          <dd className="text-right text-ink">{persona.politeness || "Balanced"}</dd>
        </div>
        {persona.rules ? (
          <div className="pt-1">
            <dt className="text-ink-subtle">Rules</dt>
            <dd className="mt-0.5 text-ink-muted">{persona.rules}</dd>
          </div>
        ) : null}
      </dl>
    </article>
  );
}
