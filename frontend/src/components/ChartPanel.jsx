export default function ChartPanel({ title, subtitle, children }) {
  return (
    <section className="studio-card p-5">
      <div className="mb-4">
        <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-xs text-ink-subtle">{subtitle}</p> : null}
      </div>
      <div className="h-64 w-full">{children}</div>
    </section>
  );
}
