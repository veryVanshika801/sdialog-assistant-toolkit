export default function EmptyState({ title, description, action }) {
  return (
    <div className="studio-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
