export default function LoadingState({ label = "Loading data…" }) {
  return (
    <div className="studio-card space-y-3 p-6" role="status" aria-live="polite">
      <div className="h-4 w-40 animate-pulse rounded bg-hairline" />
      <div className="h-3 w-full animate-pulse rounded bg-sidebar" />
      <div className="h-3 w-5/6 animate-pulse rounded bg-sidebar" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
