import { PERIOD } from "../data/seed";

/** Sidebar / drawer brand: luron.ai wave mark + Fellowship Ops. */
export function BrandMark({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <span className={`brand-mark-wrap ${compact ? "compact" : ""}`}>
      <span className="brand-flame brand-luron-mark" aria-hidden="true">
        <svg viewBox="0 0 28 28" className="brand-flame-svg" focusable="false">
          <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 20c2.2-3.6 4.2-5.4 8-5.4s5.8 1.8 8 5.4" />
            <path d="M8 14.5c1.6-2.6 3.1-3.9 6-3.9s4.4 1.3 6 3.9" />
            <path d="M10 9c1.1-1.8 2.2-2.7 4-2.7s2.9.9 4 2.7" />
          </g>
        </svg>
      </span>
      <span className="brand-copy">
        <span className="brand-lead" aria-label="luron.ai">
          <span className="brand-lead-text">luron.ai</span>
        </span>
        <span className="brand-org">Fellowship Ops</span>
        {!compact ? <span className="brand-sub">{PERIOD.name}</span> : null}
      </span>
    </span>
  );
}
