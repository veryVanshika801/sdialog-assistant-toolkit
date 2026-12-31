export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatScore(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return "—";
  return Number(score).toFixed(2);
}

export function formatSourceMode(mode) {
  if (mode === "sdialog") return "SDialog Live";
  if (mode === "demo") return "Demo Data";
  if (mode === "imported") return "Imported";
  return String(mode || "Unknown");
}

export function truncate(text, max = 96) {
  const str = String(text || "");
  if (str.length <= max) return str;
  return `${str.slice(0, max - 1).trim()}…`;
}
