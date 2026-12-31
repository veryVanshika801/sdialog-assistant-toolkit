import HelpTip from "./HelpTip";

export default function MetricCard({ label, value, caption, helpText }) {
  return (
    <div className="studio-card p-5">
      <div className="flex items-center text-xs font-medium text-ink-subtle">
        <span>{label}</span>
        {helpText ? <HelpTip text={helpText} label={`About ${label}`} /> : null}
      </div>
      <div className="mt-2 font-display text-2xl font-semibold text-ink tabular-nums">
        {value}
      </div>
      {caption ? <div className="mt-1 text-xs leading-relaxed text-ink-muted">{caption}</div> : null}
    </div>
  );
}
