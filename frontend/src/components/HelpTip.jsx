import { useState } from "react";
import { Info } from "lucide-react";

/**
 * Small, accessible contextual help icon showing a plain-English explanation
 * on hover, focus, or click without crowding the interface.
 */
export default function HelpTip({ text, label = "More info" }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          setOpen((v) => !v);
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-ink-subtle transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-30 mb-2 w-60 -translate-x-1/2 rounded-xl border border-hairline bg-ink px-3 py-2 text-left text-xs font-normal leading-relaxed text-white shadow-soft"
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}
